// NK-M1 configuration protocol over WebHID.
//
// Ported from the manufacturer's driver (class CommonMSCH585 and its base classes in
// NK Driver 3.2.21). Every command is a 64-byte HID feature report with report ID 0:
//
//   byte 0      command
//   bytes 1–6   arguments
//   byte 7      checksum: 255 − (sum of bytes 0–6 & 0xFF)   (most commands)
//   bytes 8–63  payload
//
// Reads are "send a GET command, then read the feature report back".

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const CMD = {
  SET_KEY: 0x00,
  SET_ALL_KEYS: 0x01,
  SET_PROFILE: 0x02,
  SET_MACRO: 0x03,
  SET_DEBOUNCE: 0x04,
  SET_REPORT_RATE: 0x08,
  RESET: 0x0e,
  SET_DPI: 0x10,
  SET_LIFT_OFF: 0x11,
  SET_ANGLE_SNAP: 0x12,
  SET_RIPPLE: 0x13,
  SET_MOTION_SYNC: 0x14,
  SET_HIGH_FPS: 0x15,
  SET_LIGHT: 0x17,
  ENTER_BOOTLOADER: 0x7f,
  GET_ALL_KEYS: 0x81,
  GET_PROFILE: 0x82,
  GET_MACRO: 0x83,
  GET_REPORT_RATE: 0x88,
  GET_INFO: 0x8f,
  GET_DPI: 0x90,
  GET_HIGH_FPS: 0x95,
  GET_LIGHT: 0x97,
  GET_ALL_PARAMS: 0x9f,
  UPGRADE: 0xba,
};

const LIGHT_MAX_SPEED = 4, LIGHT_NORMAL = 7, LIGHT_DAZZLE = 8;

const SEND_DELAY = 10; // ms before every send (vendor SEND_TIME)
const READ_DELAY = 10; // ms before every read (vendor READ_TIME)
const WRITE_SETTLE = 100; // ms after every setting change (vendor vendorSleep)

// Polling rate ⇄ byte value used by the firmware.
const RATE_TO_BYTE = { 8000: 0x81, 4000: 0x82, 2000: 0x84, 1000: 1, 500: 2, 250: 4, 125: 8 };
const BYTE_TO_RATE = Object.fromEntries(Object.entries(RATE_TO_BYTE).map(([k, v]) => [v, Number(k)]));
export const encodeRate = (hz) => RATE_TO_BYTE[hz];
export const decodeRate = (b) => BYTE_TO_RATE[b];

/** Build a 64-byte report. With `checksum`, byte 7 is overwritten with the checksum. */
export function encodeReport(bytes, checksum = true) {
  const r = new Uint8Array(64);
  r.set(Array.from(bytes).slice(0, 64));
  if (checksum) {
    let sum = 0;
    for (let i = 0; i < 7; i++) sum += r[i];
    r[7] = 255 - (sum & 255);
  }
  return r;
}

const u16 = (b, i) => b[i] | (b[i + 1] << 8);

// ---- 2.4 GHz relay --------------------------------------------------------------
//
// Through a dongle, the same commands reach the mouse, but each one is gated by the
// dongle (vendor class "hP"):
//   F7          status: is the mouse awake, can it take a command, is a reply ready
//   F6 05       route the following commands to the mouse (sent once)
//   FC          fetch the mouse's reply into the dongle's feature report
// These three are sent raw, with no checksum.

export const WirelessError = {
  ASLEEP: "The mouse didn't answer through the receiver. Move it to wake it up, then try again.",
};

const RELAY_POLL = 100; // ms between status checks
const RELAY_TRIES = 5;
const RELAY_GAP = 10; // ms between relay steps (vendor INTERVAL_24G_TIME)

/** Parses the dongle's F7 status reply. */
export function parseDongleStatus(r) {
  const mask = r[6];
  const hasMouse = mask === 2 || mask === 3;
  return {
    paired: hasMouse,
    canRead: hasMouse && r[0] === 1,
    canSend: hasMouse && r[5] === 1,
    online: hasMouse && r[4] === 0,
    battery: r[2],
    rfBoot: hasMouse && r[8] === 1,
  };
}

export class NKM1 {
  /**
   * @param {HIDDevice} hid an opened HIDDevice on the vendor interface (the mouse, or a dongle)
   * @param {{ wireless?: boolean }} opts set wireless when `hid` is a 2.4 GHz receiver
   */
  constructor(hid, { wireless = false } = {}) {
    this.hid = hid;
    this.wireless = wireless;
    this.routed = false;
    this.status = null;
    this._queue = Promise.resolve();
  }

  // All traffic goes through one queue so a read always gets the reply to its own command.
  _exclusive(fn) {
    const run = this._queue.then(fn, fn);
    this._queue = run.catch(() => {});
    return run;
  }

  async _raw(bytes) {
    await this.hid.sendFeatureReport(0, encodeReport(bytes, false));
  }

  async _dongleStatus() {
    await sleep(RELAY_GAP);
    await this._raw([0xf7]);
    await sleep(RELAY_GAP);
    const view = await this.hid.receiveFeatureReport(0);
    this.status = parseDongleStatus(new Uint8Array(view.buffer));
    return this.status;
  }

  async _dongleWait(flag) {
    for (let i = 0; i < RELAY_TRIES; i++) {
      await sleep(RELAY_POLL);
      if ((await this._dongleStatus())[flag]) return;
    }
    throw new Error(WirelessError.ASLEEP);
  }

  async _send(bytes, { checksum = true, delay = SEND_DELAY } = {}) {
    if (this.wireless) {
      await this._dongleWait("canSend");
      if (!this.routed) {
        await sleep(RELAY_GAP);
        await this._raw([0xf6, 0x05]);
        this.routed = true;
      }
      await sleep(RELAY_GAP);
    }
    if (delay > 0) await sleep(delay);
    await this.hid.sendFeatureReport(0, encodeReport(bytes, checksum));
  }

  async _read(delay = READ_DELAY) {
    if (delay > 0) await sleep(delay);
    if (this.wireless) {
      await this._dongleWait("canRead");
      await sleep(RELAY_GAP);
      await this._raw([0xfc]);
      await sleep(RELAY_GAP);
    }
    const view = await this.hid.receiveFeatureReport(0);
    return new Uint8Array(view.buffer);
  }

  /** Wireless only: the receiver's view of the mouse (awake, battery). */
  wirelessStatus() {
    return this._exclusive(() => this._dongleStatus());
  }

  query(bytes, opts = {}) {
    return this._exclusive(async () => {
      await this._send(bytes, opts);
      return this._read(opts.readDelay);
    });
  }

  write(bytes, { settle = WRITE_SETTLE, ...opts } = {}) {
    return this._exclusive(async () => {
      await this._send(bytes, opts);
      if (settle) await sleep(settle);
    });
  }

  // ---- Identity -------------------------------------------------------------

  async getInfo() {
    const r = await this.query([CMD.GET_INFO]);
    if (r[0] !== CMD.GET_INFO) throw new Error("The mouse didn't answer the identity request.");
    const id = new DataView(r.buffer, r.byteOffset).getUint32(1, true);
    return { deviceId: id === 0xffffffff ? -1 : id, firmware: u16(r, 5) };
  }

  // ---- Settings ---------------------------------------------------------------

  async getAllParams() {
    const r = await this.query([CMD.GET_ALL_PARAMS]);
    return {
      profile: r[8],
      debounce: r[9],
      scrollUpTime: r[10],
      sleep24: u16(r, 11),
      sleepBt: u16(r, 13),
      pollingRate: decodeRate(r[15]) ?? 1000,
      liftOff: r[16],
      angleSnap: r[17] === 1,
      ripple: r[18] === 1,
      motionSync: r[19] === 1,
      pollingRates: Array.from({ length: 8 }, (_, i) => decodeRate(r[20 + i]) ?? 1000),
      highFps: r[28] === 1,
    };
  }

  setProfile(p) { return this.write([CMD.SET_PROFILE, p]); }
  setPollingRate(hz) { return this.write([CMD.SET_REPORT_RATE, encodeRate(hz)]); }
  setLiftOff(index) { return this.write([CMD.SET_LIFT_OFF, index]); }
  setAngleSnap(on) { return this.write([CMD.SET_ANGLE_SNAP, on ? 1 : 0]); }
  setRipple(on) { return this.write([CMD.SET_RIPPLE, on ? 1 : 0]); }
  setMotionSync(on) { return this.write([CMD.SET_MOTION_SYNC, on ? 1 : 0]); }
  setHighFps(on) { return this.write([CMD.SET_HIGH_FPS, on ? 1 : 0]); }
  setDebounce(ms) { return this.write([CMD.SET_DEBOUNCE, ms]); }

  // ---- Lighting effect (vendor Get/Set_鼠标灯效参数) ------------------------------
  // The shared lighting command of this mouse family. The vendor app only offers it on RGB
  // mice, so whether the NK-M1's status light follows it is still to be confirmed.

  /** Reads the lighting effect. `answered` is false when the reply doesn't echo the command. */
  async getLight() {
    const r = await this.query([CMD.GET_LIGHT]);
    const rgb = (r[6] << 16) | (r[7] << 8) | r[8];
    // A mouse without this command hands the request straight back; that isn't an answer.
    const req = encodeReport([CMD.GET_LIGHT]);
    const echo = req.every((b, i) => r[i] === b);
    return {
      answered: r[0] === CMD.GET_LIGHT && !echo,
      raw: [...r.slice(0, 16)],
      on: r[1] === 0,
      mode: r[2],                  // 0 off, 1 solid, 2 breathing, 3 neon, 4 wave, 5 snake
      speed: LIGHT_MAX_SPEED - r[3],
      brightness: r[4],
      option: r[5] >> 4,
      colorful: (r[5] & 15) === LIGHT_DAZZLE,
      rgb: rgb === 0xfafffa ? 0xffffff : rgb,
    };
  }

  setLight({ on = true, mode = 1, speed = 2, brightness = 4, option = 0, colorful = false, rgb = 0xffffff }) {
    const c = rgb === 0xffffff ? 0xfafffa : rgb; // the vendor sends white this way
    return this.write([CMD.SET_LIGHT, 0, 0, 0, 0, 0, 0, 0,
      on ? 0 : 1, mode, LIGHT_MAX_SPEED - speed, brightness, (option << 4) | (colorful ? LIGHT_DAZZLE : LIGHT_NORMAL),
      (c >> 16) & 255, (c >> 8) & 255, c & 255]);
  }

  // ---- DPI --------------------------------------------------------------------

  /** Returns { current, stages: [{x, y, rgb}] × 8 }. A stage with x = 0 is switched off. */
  async getDpi(profile) {
    const r = await this.query([CMD.GET_DPI, profile > 7 ? 0 : profile]);
    const stages = [];
    for (let i = 0; i < 8; i++) {
      stages.push({
        x: u16(r, 8 + i * 2),
        y: u16(r, 24 + i * 2),
        rgb: (r[40 + i * 3] << 16) | (r[41 + i * 3] << 8) | r[42 + i * 3],
      });
    }
    return { current: r[2], stages };
  }

  static buildDpiReport(profile, current, stages) {
    const n = new Uint8Array(64);
    n[0] = CMD.SET_DPI;
    n[1] = profile > 7 ? 0 : profile;
    n[2] = current;
    n[3] = stages.length;
    stages.forEach((s, i) => {
      n[8 + i * 2] = s.x & 255; n[9 + i * 2] = s.x >> 8;
      n[24 + i * 2] = s.y & 255; n[25 + i * 2] = s.y >> 8;
      n[40 + i * 3] = (s.rgb >> 16) & 255; n[41 + i * 3] = (s.rgb >> 8) & 255; n[42 + i * 3] = s.rgb & 255;
    });
    return n;
  }

  setDpi(profile, current, stages) {
    return this.write(NKM1.buildDpiReport(profile, current, stages));
  }

  // ---- Buttons ----------------------------------------------------------------

  /** The key matrix: 4 bytes per input, 16 inputs (64 bytes). */
  async getKeyMatrix(profile) {
    const r = await this.query([CMD.GET_ALL_KEYS, profile, 1]);
    return Array.from(r.slice(0, 64));
  }

  static buildKeyMatrixReports(profile, matrix) {
    const reports = [];
    for (let page = 0; page < 2; page++) {
      const data = matrix.slice(page * 56, (page + 1) * 56);
      while (data.length < 56) data.push(0);
      reports.push([CMD.SET_ALL_KEYS, profile, page, 0, 0, 0, 0, 0, ...data]);
    }
    return reports;
  }

  setKeyMatrix(profile, matrix) {
    return this._exclusive(async () => {
      for (const rep of NKM1.buildKeyMatrixReports(profile, matrix)) await this._send(rep);
      await sleep(WRITE_SETTLE);
    });
  }

  // ---- Macros -----------------------------------------------------------------

  static buildMacroReports(index, data) {
    const blocks = [];
    for (let b = 0; b < 5; b++) {
      const chunk = data.slice(b * 56, (b + 1) * 56);
      if (chunk.some((v) => v !== 0)) blocks.push(b);
    }
    const count = blocks.length;
    const reports = [];
    for (let s = 0; s < count; s++) {
      const chunk = data.slice(s * 56, (s + 1) * 56);
      while (chunk.length < 56) chunk.push(0);
      reports.push([CMD.SET_MACRO, index, s, 56, s === count - 1 ? 1 : 0, 0, 0, 0, ...chunk]);
    }
    return reports;
  }

  /** @param {number[]} data 256 bytes from encodeMacro() */
  setMacro(index, data) {
    return this._exclusive(async () => {
      for (const rep of NKM1.buildMacroReports(index, data)) await this._send(rep);
      await sleep(WRITE_SETTLE);
    });
  }

  async getMacro(index) {
    let buf = [];
    for (let page = 0; page < 4; page++) {
      const r = await this.query([CMD.GET_MACRO, index, page]);
      buf = buf.concat(Array.from(r));
      let end = false;
      for (let i = 0; i <= r.length - 4; i++) {
        if (!r[i] && !r[i + 1] && !r[i + 2] && !r[i + 3]) { end = true; break; }
      }
      if (end) break;
    }
    return decodeMacro(buf);
  }

  // ---- Maintenance ------------------------------------------------------------

  /** Restores the mouse's factory settings. */
  reset() { return this.write([CMD.RESET], { settle: 300 }); }

  /** Reboots the mouse into update mode. It reconnects with the bootloader's ID. */
  enterBootloader() {
    return this.write([CMD.ENTER_BOOTLOADER, 0x55, 0xaa, 0x55, 0xaa, 0, 0, 0], { settle: 0 });
  }
}

// ---- Macro encoding -------------------------------------------------------------
//
// Layout: [repeat count, u16 LE] then events. Each event is a key or mouse button
// press/release followed by the delay before the next event:
//   delay ≤ 127 ms:  [code, (down ? 0x80 : 0) | delay]
//   delay > 127 ms:  [code, down ? 0x80 : 0, delay & 0xFF, delay >> 8]
// Codes 4–239 are HID keyboard usages; 240–244 are mouse buttons.

export const MACRO_MOUSE = { left: 240, right: 241, middle: 242, back: 243, forward: 244 };
export const MACRO_BYTES = 256;

/** events: [{ code, down: boolean, delay: ms }] → 256 bytes, or throws if too long. */
export function encodeMacro(events, repeatCount = 1) {
  const out = [repeatCount & 255, (repeatCount >> 8) & 255];
  for (const e of events) {
    const d = Math.max(1, Math.min(65535, Math.round(e.delay)));
    if (d <= 127) out.push(e.code, (e.down ? 128 : 0) + d);
    else out.push(e.code, e.down ? 128 : 0, d & 255, d >> 8);
  }
  // The firmware reads until four zero bytes, so leave room for the terminator.
  if (out.length > MACRO_BYTES - 4) throw new Error("This macro is too long for the mouse's memory. Remove a few steps.");
  while (out.length < MACRO_BYTES) out.push(0);
  return out;
}

export function macroSize(events) {
  return 2 + events.reduce((n, e) => n + (Math.round(e.delay) <= 127 ? 2 : 4), 0);
}

export function decodeMacro(bytes) {
  const repeatCount = bytes[0] | (bytes[1] << 8);
  const events = [];
  let i = 2;
  while (i + 1 < bytes.length) {
    const code = bytes[i], flags = bytes[i + 1];
    if (code === 0 && flags === 0) break;
    if (code === 249) { // pointer movement (not created by this app)
      const delay = flags !== 0 ? flags >> 1 : u16(bytes, i + 4);
      events.push({ code, down: true, delay, move: true });
      i += flags !== 0 ? 4 : 6;
      continue;
    }
    const down = (flags & 128) !== 0;
    let delay = flags & 127;
    if (delay === 0) { delay = u16(bytes, i + 2); i += 4; } else i += 2;
    events.push({ code, down, delay });
  }
  return { repeatCount, events };
}
