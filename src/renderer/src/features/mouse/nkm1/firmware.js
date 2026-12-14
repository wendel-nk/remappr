// Firmware flashing for the NK-M1, ported from the manufacturer's driver (class "ic",
// method upgrade_usb / upgradeFirmware in NK Driver 3.2.21).
//
// Sequence:
//   1. Mouse (normal mode) gets command 0x7F 55 AA 55 AA and reboots into the bootloader.
//   2. Bootloader gets "start": BA C0 <chunk count u16> <length u32>, checksum in byte 7.
//   3. The image (minus its 20 KB header) is streamed as raw 64-byte feature reports.
//   4. Bootloader gets "verify": BA C2 <chunk count u16> <byte sum u32> <length u32>.
//      Byte 4 of its reply is 0x55 when the image was written correctly.

import { encodeReport, CMD } from "./protocol.js";
import { FIRMWARE } from "./config.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const FlashError = {
  FILE: "This file isn't an NK-M1 firmware image.",
  START: "The mouse didn't accept the update. Unplug it, plug it back in, and try again.",
  SEND: "The connection dropped while sending the update. Keep the mouse plugged in and try again; it stays in update mode until an update finishes.",
  VERIFY: "The mouse reported that the update didn't verify. Try again; it stays in update mode until an update finishes.",
};

/** Firmware version number → display string, e.g. 0x0105 → "1.05". */
export function formatVersion(v) {
  if (v === undefined || v === null || v <= 0) return "Unknown";
  const s = v.toString(16).padStart(3, "0");
  return `${parseInt(s.slice(0, -2), 16).toString(16)}.${s.slice(-2)}`;
}

/** Version string from the vendor's server (e.g. "v1.05") → number comparable to the mouse's. */
export function parseVersion(str) {
  const digits = String(str).match(/\d+/g)?.join("") || "";
  return digits ? parseInt(digits, 16) : 0;
}

export function payloadOf(image) {
  if (!(image instanceof Uint8Array) || image.length <= FIRMWARE.headerBytes) throw new Error(FlashError.FILE);
  return image.slice(FIRMWARE.headerBytes);
}

export function buildStartReport(payload) {
  const chunks = Math.ceil(payload.length / 64);
  const r = new Uint8Array(64);
  const v = new DataView(r.buffer);
  v.setUint8(0, CMD.UPGRADE);
  v.setUint8(1, 0xc0);
  v.setUint16(2, chunks, true);
  v.setUint32(4, payload.length, true);
  return encodeReport(r, true); // byte 7 becomes the checksum, as in the vendor driver
}

export function buildVerifyReport(payload) {
  const chunks = Math.ceil(payload.length / 64);
  let sum = 0;
  for (const b of payload) sum += b;
  const r = new Uint8Array(64);
  const v = new DataView(r.buffer);
  v.setUint8(0, CMD.UPGRADE);
  v.setUint8(1, 0xc2);
  v.setUint16(2, chunks, true);
  v.setUint32(4, sum >>> 0, true);
  v.setUint32(8, payload.length, true);
  return r;
}

/**
 * Flash an image to a mouse that is already in bootloader mode.
 * @param {HIDDevice} boot opened bootloader HIDDevice
 * @param {Uint8Array} image full firmware file (including the 20 KB header)
 * @param {(fraction:number)=>void} onProgress
 */
export async function flash(boot, image, onProgress = () => {}) {
  const payload = payloadOf(image);
  const chunks = Math.ceil(payload.length / 64);
  onProgress(0);

  const query = async (report, sendDelay = 10, readDelay = 10) => {
    await sleep(sendDelay);
    await boot.sendFeatureReport(0, report);
    await sleep(readDelay);
    return new Uint8Array((await boot.receiveFeatureReport(0)).buffer);
  };

  let started = false;
  for (let attempt = 0; attempt < 10 && !started; attempt++) {
    try { await query(buildStartReport(payload)); started = true; } catch { /* retry */ }
    await sleep(1000);
  }
  if (!started) throw new Error(FlashError.START);

  for (let i = 0; i < chunks; i++) {
    const chunk = payload.slice(i * 64, (i + 1) * 64);
    try {
      await sleep(FIRMWARE.chunkDelayMs);
      await boot.sendFeatureReport(0, encodeReport(chunk, false));
    } catch {
      throw new Error(FlashError.SEND);
    }
    onProgress((i + 1) / chunks);
  }

  let reply;
  try { reply = await query(buildVerifyReport(payload), 100, 100); } catch { /* handled below */ }
  if (!reply || reply[4] !== 0x55) throw new Error(FlashError.VERIFY);
  onProgress(1);
}

/** Loads the hosted firmware manifest and image. Returns null when none is published. */
export async function fetchLatest() {
  // Opened as a local file (the standalone build), there's no firmware list to fetch.
  if (location.protocol === "file:") return null;
  if (!FIRMWARE) return null; // no published updates for this mouse
  let manifest;
  try {
    const res = await fetch(FIRMWARE.manifestUrl, { cache: "no-store" });
    if (!res.ok) return null;
    manifest = await res.json();
  } catch {
    return null;
  }
  if (!manifest?.file) return null;
  return {
    version: parseVersion(manifest.version),
    versionLabel: manifest.version,
    notes: manifest.notes || "",
    date: manifest.date || "",
    async download() {
      const url = new URL(manifest.file, new URL(FIRMWARE.manifestUrl, location.href));
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error("The firmware file couldn't be downloaded. Check your connection and try again.");
      return new Uint8Array(await res.arrayBuffer());
    },
  };
}
