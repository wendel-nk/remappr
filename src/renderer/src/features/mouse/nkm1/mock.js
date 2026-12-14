// Simulated mice for demo mode and testing. They implement the parts of the HIDDevice
// interface the app uses and answer commands the way the real firmware does.

import { DEVICES } from "./config.js";
import { encodeRate } from "./protocol.js";

class MockHID extends EventTarget {
  constructor(name, collections, vendorId) {
    super();
    this.productName = name;
    this.vendorId = vendorId;
    this.collections = collections;
    this.opened = false;
    this.reply = new Uint8Array(64);
    this.mock = true;
  }
  async open() { this.opened = true; }
  async close() { this.opened = false; }
  async forget() {}
  async receiveFeatureReport() {
    if (!this.opened) throw new DOMException("Device closed", "InvalidStateError");
    return new DataView(this.reply.slice().buffer);
  }
}

function freshProfile(dev) {
  return {
    current: dev.defaultDpiIndex,
    stages: [...dev.defaultDpi, 0, 0].map((v, i) => ({ x: v, y: v, rgb: [0xff0000, 0x00ff00, 0x0000ff, 0xffff00, 0x00ffff, 0xff00ff, 0xff0000, 0xff0000][i] })),
    rate: 1000,
    matrix: [...dev.defaultKeyMatrix],
  };
}

export class MockMouse extends MockHID {
  /** @param dev a device definition from config.js (the NK-M1 by default) */
  constructor(dev = DEVICES[0]) {
    const collections = [{ usagePage: dev.usagePage, usage: dev.usage }];
    super(`${dev.product} (demo)`, collections, dev.vendorId);
    this.dev = dev;
    this.productId = dev.productId;
    this.firmware = 0x0102;
    this.log = []; // command bytes received, for tests
    this.resetState();
  }

  resetState() {
    this.profile = 0;
    this.profiles = Array.from({ length: 8 }, () => freshProfile(this.dev));
    this.liftOff = 1;
    this.angleSnap = false;
    this.ripple = true;
    this.motionSync = true;
    this.highFps = false;
    this.macros = new Map();
    this.light = [0, 1, 2, 4, 7, 0xfa, 0xff, 0xfa]; // on, solid, speed 2, brightness 4, white
  }

  // ---- Commands ----

  async sendFeatureReport(_id, data) {
    if (!this.opened) throw new DOMException("Device closed", "InvalidStateError");
    const d = new Uint8Array(data.buffer ?? data);
    this.log.push([...d.slice(0, 8)]);
    const p = this.profiles[this.profile];
    const r = new Uint8Array(64);
    r[0] = d[0];
    switch (d[0]) {
      case 0x8f: // identity
        new DataView(r.buffer).setUint32(1, this.dev.deviceIds[0], true);
        r[5] = this.firmware & 255; r[6] = this.firmware >> 8;
        break;
      case 0x9f: { // all params
        r[8] = this.profile; r[9] = 4; r[15] = encodeRate(p.rate); r[16] = this.liftOff;
        r[17] = +this.angleSnap; r[18] = +this.ripple; r[19] = +this.motionSync; r[28] = +this.highFps;
        this.profiles.forEach((q, i) => { r[20 + i] = encodeRate(q.rate); });
        break;
      }
      case 0x90: { // get DPI
        const q = this.profiles[d[1]];
        r[1] = d[1]; r[2] = q.current; r[3] = 6;
        q.stages.forEach((s, i) => {
          r[8 + i * 2] = s.x & 255; r[9 + i * 2] = s.x >> 8;
          r[24 + i * 2] = s.y & 255; r[25 + i * 2] = s.y >> 8;
          r[40 + i * 3] = s.rgb >> 16; r[41 + i * 3] = (s.rgb >> 8) & 255; r[42 + i * 3] = s.rgb & 255;
        });
        break;
      }
      case 0x10: { // set DPI
        const q = this.profiles[d[1]];
        q.current = d[2];
        for (let i = 0; i < d[3]; i++) {
          q.stages[i] = { x: d[8 + i * 2] | (d[9 + i * 2] << 8), y: d[24 + i * 2] | (d[25 + i * 2] << 8), rgb: (d[40 + i * 3] << 16) | (d[41 + i * 3] << 8) | d[42 + i * 3] };
        }
        break;
      }
      case 0x81: r.set(this.profiles[d[1]].matrix.slice(0, 64)); break;
      case 0x01: { // key matrix page
        const m = this.profiles[d[1]].matrix;
        for (let i = 0; i < 56; i++) { const at = d[2] * 56 + i; if (at < 64) m[at] = d[8 + i]; }
        break;
      }
      case 0x03: { // macro chunk
        const buf = this.macros.get(d[1]) ?? new Uint8Array(256);
        buf.set(d.slice(8, 8 + Math.min(56, 256 - d[2] * 56)), d[2] * 56);
        this.macros.set(d[1], buf);
        break;
      }
      case 0x83: { // macro page
        const buf = this.macros.get(d[1]) ?? new Uint8Array(256);
        r.set(buf.slice(d[2] * 64, d[2] * 64 + 64));
        break;
      }
      case 0x02: this.profile = Math.min(d[1], 7); break;
      case 0x08: p.rate = { 0x81: 8000, 0x82: 4000, 0x84: 2000, 1: 1000, 2: 500, 4: 250, 8: 125 }[d[1]] ?? 1000; break;
      case 0x11: this.liftOff = d[1]; break;
      case 0x12: this.angleSnap = !!d[1]; break;
      case 0x13: this.ripple = !!d[1]; break;
      case 0x14: this.motionSync = !!d[1]; break;
      case 0x15: this.highFps = !!d[1]; break;
      case 0x17: this.light = [...d.slice(8, 16)]; break;
      case 0x97: r.set(this.light, 1); break;
      case 0x0e: this.resetState(); break;
      case 0x7f: // reboot into bootloader
        setTimeout(() => {
          this.opened = false;
          this.dispatchEvent(new Event("demo-disconnect"));
          MockMouse.bootloader = new MockBootloader(this);
        }, 50);
        break;
    }
    // A command the firmware doesn't know is handed straight back (as the NK-M1 does).
    if (d[0] >= 0x40 && d[0] <= 0xcc && ![0x81, 0x83, 0x88, 0x8f, 0x90, 0x95, 0x97, 0x9f].includes(d[0])) r.set(d.slice(0, 64));
    this.reply = r;
  }
}

export class MockBootloader extends MockHID {
  constructor(mouse) {
    super("NK-M1 update mode (demo)", [{ usagePage: 0xff01, usage: 1 }], 0x3151);
    this.productId = 0x503b;
    this.mouse = mouse;
    this.received = [];
    this.expected = 0;
  }
  async sendFeatureReport(_id, data) {
    if (!this.opened) throw new DOMException("Device closed", "InvalidStateError");
    const d = new Uint8Array(data.buffer ?? data);
    const r = new Uint8Array(64);
    if (d[0] === 0xba && d[1] === 0xc0 && this.expected === 0) {
      this.expected = d[2] | (d[3] << 8);
      this.length = d[4] | (d[5] << 8) | (d[6] << 16);
      this.received = [];
    } else if (d[0] === 0xba && d[1] === 0xc2 && this.received.length === this.expected) {
      const v = new DataView(d.buffer, d.byteOffset);
      const bytes = this.received.flatMap((c) => Array.from(c)).slice(0, this.length);
      const sum = bytes.reduce((a, b) => a + b, 0) >>> 0;
      r[4] = sum === v.getUint32(4, true) && bytes.length === v.getUint32(8, true) ? 0x55 : 0;
      if (r[4] === 0x55) this.mouse.firmware = this.mouse.pendingVersion ?? this.mouse.firmware + 1;
    } else {
      this.received.push(d.slice());
    }
    this.reply = r;
  }
}

// A simulated 2.4 GHz receiver paired with a MockMouse. It answers the relay commands
// (F7 status, F6 route, FC fetch reply) and forwards everything else to the mouse.
export class MockDongle extends MockHID {
  constructor(mouse) {
    super(`${mouse.dev.product} receiver (demo)`, [{ usagePage: 0xffff, usage: 2 }], 0x3151);
    this.productId = 0x5040; // a receiver ID from the vendor list
    this.mouse = mouse;
    this.mouse.opened = true;
    this.awake = true;
    this.battery = 82;
    this.pending = false; // a mouse reply is waiting
    this.routed = false;
    this.log = [];
  }
  async sendFeatureReport(_id, data) {
    if (!this.opened) throw new DOMException("Device closed", "InvalidStateError");
    const d = new Uint8Array(data.buffer ?? data);
    this.log.push(d[0]);
    if (d[0] === 0xf7) {
      const r = new Uint8Array(64);
      r[0] = this.awake ? 1 : 0; r[2] = this.battery; r[4] = this.awake ? 0 : 1;
      r[5] = this.awake ? 1 : 0; r[6] = 2;
      this.reply = r;
    } else if (d[0] === 0xf6) {
      this.routed = d[1] === 5;
    } else if (d[0] === 0xfc) {
      this.reply = this.mouse.reply;
    } else {
      if (!this.awake || !this.routed) throw new DOMException("Mouse not reachable", "NetworkError");
      await this.mouse.sendFeatureReport(0, d);
    }
  }
}
