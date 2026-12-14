// Product and brand settings. Edit this file to rebrand or adjust a device definition.
// Values marked "from vendor" were taken from the manufacturer's driver (NK Driver 3.2.21).

export const BRAND = {
  name: "NK",
  supportUrl: "", // e.g. "https://example.com/support" — shown on error screens when set
};

// Remappable inputs. `slot` is the 4-byte position in the mouse's key matrix.
// Positions on the illustration use a 310 × 466 canvas.
const SEVEN_BUTTONS = [
  { id: "left", name: "Left button", slot: 0, x: 106, y: 129 },
  { id: "right", name: "Right button", slot: 1, x: 204, y: 129 },
  { id: "middle", name: "Wheel click", slot: 2, x: 155, y: 100 },
  { id: "forward", name: "Forward side button", slot: 3, x: 49, y: 181 },
  { id: "back", name: "Back side button", slot: 4, x: 49, y: 247 },
  { id: "scrollUp", name: "Scroll up", slot: 14, x: 155, y: 51 },
  { id: "scrollDown", name: "Scroll down", slot: 15, x: 155, y: 151 },
];

// Factory key matrix: 16 inputs × 4 bytes (from vendor "defaultMatrix").
const SEVEN_BUTTON_MATRIX = [
  1, 0, 240, 0, 1, 0, 241, 0, 1, 0, 242, 0, 1, 0, 244, 0, 1, 0, 243, 0, 20, 0, 0, 0, 10, 5, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  1, 0, 249, 1, 1, 0, 249, 255, 1, 0, 245, 1, 1, 0, 245, 255,
];

const NK_M1 = {
  id: "nk-m1",
  product: "NK-M1",
  vendorId: 0x3151, // 12625, from vendor
  productId: 0x503a, // 20538, from vendor
  usagePage: 0xffff, // vendor configuration interface, from vendor
  usage: 2,
  receivers: [], // any receiver in DONGLES works; the mouse behind it is identified by ID
  // Device IDs reported by the mouse (command 0x8F). Both are NK-M1 hardware variants.
  deviceIds: [4033, 3783],
  sensor: "PAW3950",
  profiles: 8, // "layer: 8", from vendor
  dpi: { stages: 6, min: 50, max: 30000, step: 50, doubleStepFrom: 15000 },
  defaultDpi: [800, 1600, 2400, 4800, 10000, 16000],
  defaultDpiIndex: 1,
  pollingRates: [125, 250, 500, 1000, 2000, 4000, 8000],
  liftOff: ["0.7", "1", "2"], // mm, PAW3950 options from vendor
  buttons: SEVEN_BUTTONS,
  defaultKeyMatrix: SEVEN_BUTTON_MATRIX,
  art: { logo: true },
  // Firmware images start with a 20 KB header that is not sent to the mouse (from vendor).
  firmware: { manifestUrl: "firmware/manifest.json", headerBytes: 20480, chunkDelayMs: 10 },
};

export const DEVICES = [NK_M1];

// The device in use. These are live bindings: useDevice() switches them after the page has
// identified the connected mouse, and every module that imports them sees the change.
export let DEVICE = NK_M1;
export let BUTTONS = NK_M1.buttons;
export let DEFAULT_KEY_MATRIX = NK_M1.defaultKeyMatrix;
export let FIRMWARE = NK_M1.firmware;

export function useDevice(d) {
  DEVICE = d;
  BUTTONS = d.buttons;
  DEFAULT_KEY_MATRIX = d.defaultKeyMatrix;
  FIRMWARE = d.firmware;
}

export const deviceById = (deviceId) => DEVICES.find((d) => d.deviceIds.includes(deviceId));

// 2.4 GHz receivers (dongles) that relay configuration commands to a paired mouse.
// [vendorId, productId] pairs from the vendor driver's dongle list. All use the same vendor
// interface (usage page 0xFFFF, usage 2). Which mouse sits behind a dongle is confirmed by asking it for its device ID, so receivers for other products
// are rejected.
export const DONGLE_IDS = [[12625,16401],[12625,16404],[12625,16407],[12625,16417],[12625,16423],[12625,16429],[12625,16440],[12625,20486],[12625,20487],[12625,20488],[12625,20512],[12625,20518],[12625,20523],[12625,20529],[12625,20535],[12625,20536],[12625,20541],[12625,20543],[12625,20544],[12625,20546],[12625,20549],[12625,20555],[12625,20558],[12625,20560],[12625,20565],[12625,20562],[12625,20570],[9642,8200],[9642,16392],[9642,16408],[13357,58336],[13357,58337],[13357,58338],[13357,58342],[13357,58343],[13357,58344],[13357,58357],[13357,58358],[13357,58359],[13357,58363],[13357,58364],[13357,58365],[14154,41477],[14154,41495],[14154,41504],[14154,41507],[14154,41510],[14154,41513],[14154,41524],[14154,41527],[14154,41553],[14154,41571],[14154,41576],[14154,41745],[14154,41748],[14154,41753],[14154,41762],[14154,41769],[13434,41730],[13434,41733],[3504,6526],[14234,6148],[14234,6151],[14505,2],[5215,886],[5215,909],[14574,0],[14574,2],[14621,6660],[14621,6670],[14621,6664],[14621,6675],[14621,6693],[14621,6699],[3504,36506],[14621,10757],[5285,49221],[14574,57]];
export const DONGLES = DONGLE_IDS.map(([vendorId, productId]) => ({ vendorId, productId, usagePage: 0xffff, usage: 2 }));

// Bootloader (firmware update mode) of the NK-M1. The mouse re-enumerates with this ID while updating.
export const BOOTLOADER = [
  { vendorId: 0x3151, productId: 0x503b, usagePage: 0xff01, usage: 1 },
  { vendorId: 0x3151, productId: 0x5044, usagePage: 0xff01, usage: 1 },
];
