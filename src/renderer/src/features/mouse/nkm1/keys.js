// HID keyboard usages and the button actions the NK-M1 understands.
// Action byte layouts are from the manufacturer's driver (tables "xn" and "mk").

// KeyboardEvent.code → [HID usage, label]
const KEYS = [
  ...Array.from({ length: 26 }, (_, i) => [`Key${String.fromCharCode(65 + i)}`, 4 + i, String.fromCharCode(65 + i)]),
  ...Array.from({ length: 9 }, (_, i) => [`Digit${i + 1}`, 30 + i, String(i + 1)]),
  ["Digit0", 39, "0"],
  ["Enter", 40, "Enter"], ["Escape", 41, "Esc"], ["Backspace", 42, "Backspace"], ["Tab", 43, "Tab"],
  ["Space", 44, "Space"], ["Minus", 45, "-"], ["Equal", 46, "="], ["BracketLeft", 47, "["],
  ["BracketRight", 48, "]"], ["Backslash", 49, "\\"], ["Semicolon", 51, ";"], ["Quote", 52, "'"],
  ["Backquote", 53, "`"], ["Comma", 54, ","], ["Period", 55, "."], ["Slash", 56, "/"],
  ["CapsLock", 57, "Caps Lock"],
  ...Array.from({ length: 12 }, (_, i) => [`F${i + 1}`, 58 + i, `F${i + 1}`]),
  ["PrintScreen", 70, "Print Screen"], ["ScrollLock", 71, "Scroll Lock"], ["Pause", 72, "Pause"],
  ["Insert", 73, "Insert"], ["Home", 74, "Home"], ["PageUp", 75, "Page Up"], ["Delete", 76, "Delete"],
  ["End", 77, "End"], ["PageDown", 78, "Page Down"], ["ArrowRight", 79, "→"], ["ArrowLeft", 80, "←"],
  ["ArrowDown", 81, "↓"], ["ArrowUp", 82, "↑"], ["NumLock", 83, "Num Lock"],
  ["NumpadDivide", 84, "Num /"], ["NumpadMultiply", 85, "Num *"], ["NumpadSubtract", 86, "Num -"],
  ["NumpadAdd", 87, "Num +"], ["NumpadEnter", 88, "Num Enter"],
  ...Array.from({ length: 9 }, (_, i) => [`Numpad${i + 1}`, 89 + i, `Num ${i + 1}`]),
  ["Numpad0", 98, "Num 0"], ["NumpadDecimal", 99, "Num ."], ["IntlBackslash", 100, "\\"],
  ["ContextMenu", 101, "Menu"],
  ...Array.from({ length: 12 }, (_, i) => [`F${i + 13}`, 104 + i, `F${i + 13}`]),
  ["ControlLeft", 224, "Ctrl"], ["ShiftLeft", 225, "Shift"], ["AltLeft", 226, "Alt"], ["MetaLeft", 227, "Win/Cmd"],
  ["ControlRight", 228, "Right Ctrl"], ["ShiftRight", 229, "Right Shift"], ["AltRight", 230, "Right Alt"], ["MetaRight", 231, "Right Win/Cmd"],
];

const CODE_TO_HID = new Map(KEYS.map(([code, hid]) => [code, hid]));
const HID_TO_LABEL = new Map(KEYS.map(([, hid, label]) => [hid, label]));

export const hidFromEvent = (e) => CODE_TO_HID.get(e.code);
export const keyLabel = (hid) => HID_TO_LABEL.get(hid) ?? `Key ${hid}`;
export const isModifier = (hid) => hid >= 224 && hid <= 231;

export const MOUSE_BUTTON_LABEL = { 240: "Left click", 241: "Right click", 242: "Middle click", 243: "Back", 244: "Forward" };

// Fixed actions, grouped for the picker. `bytes` is the 4-byte key-matrix entry.
export const ACTION_GROUPS = [
  {
    name: "Mouse",
    actions: [
      { id: "left", label: "Left click", bytes: [1, 0, 240, 0] },
      { id: "right", label: "Right click", bytes: [1, 0, 241, 0] },
      { id: "middle", label: "Middle click", bytes: [1, 0, 242, 0] },
      { id: "back", label: "Back", bytes: [1, 0, 243, 0] },
      { id: "forward", label: "Forward", bytes: [1, 0, 244, 0] },
      { id: "scrollUp", label: "Scroll up", bytes: [1, 0, 245, 1] },
      { id: "scrollDown", label: "Scroll down", bytes: [1, 0, 245, 255] },
    ],
  },
  {
    name: "DPI",
    actions: [
      { id: "dpiCycle", label: "Cycle DPI stages", bytes: [20, 0, 0, 0] },
      { id: "dpiUp", label: "DPI up", bytes: [20, 0, 1, 0] },
      { id: "dpiDown", label: "DPI down", bytes: [20, 0, 2, 0] },
    ],
  },
  {
    name: "Wireless",
    actions: [
      // Same value the vendor driver uses for its PAIR key; the NK-M1's default map has it on a hidden slot.
      { id: "pair", label: "Pair with receiver (2.4G)", bytes: [10, 5, 0, 0] },
    ],
  },
  {
    name: "Media",
    actions: [
      { id: "playPause", label: "Play / pause", bytes: [3, 0, 205, 0] },
      { id: "nextTrack", label: "Next track", bytes: [3, 0, 181, 0] },
      { id: "prevTrack", label: "Previous track", bytes: [3, 0, 182, 0] },
      { id: "volUp", label: "Volume up", bytes: [3, 0, 233, 0] },
      { id: "volDown", label: "Volume down", bytes: [3, 0, 234, 0] },
      { id: "mute", label: "Mute", bytes: [3, 0, 226, 0] },
    ],
  },
  {
    name: "Profiles",
    actions: [
      { id: "profileNext", label: "Next profile", bytes: [8, 0, 1, 0] },
      { id: "profilePrev", label: "Previous profile", bytes: [8, 0, 2, 0] },
      { id: "profileCycle", label: "Cycle profiles", bytes: [8, 0, 3, 0] },
    ],
  },
  {
    name: "System",
    actions: [
      { id: "browserBack", label: "Browser back", bytes: [3, 0, 36, 2] },
      { id: "browserRefresh", label: "Browser refresh", bytes: [3, 0, 39, 2] },
      { id: "calculator", label: "Calculator", bytes: [3, 0, 146, 1] },
      { id: "copy", label: "Copy (Ctrl+C)", bytes: [0, 0, 224, 6] },
      { id: "paste", label: "Paste (Ctrl+V)", bytes: [0, 0, 224, 25] },
    ],
  },
];

const FIXED = ACTION_GROUPS.flatMap((g) => g.actions);
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

export const MACRO_MODES = [
  { id: 0, label: "Play a set number of times" },
  { id: 2, label: "Repeat while held" },
  { id: 1, label: "Press to start, press again to stop" },
];

/** Keyboard shortcut (up to 3 keys, modifiers first) → 4 bytes. */
export function shortcutBytes(keys) {
  const k = [...keys].sort((a, b) => Number(isModifier(b)) - Number(isModifier(a))).slice(0, 3);
  if (k.length === 1) return [0, 0, k[0], 0];
  if (k.length === 2) return [0, 0, k[0], k[1]];
  return [0, k[0], k[1], k[2]];
}

export const macroBytes = (mode, index) => [9, mode, index, 0];

/** 4 bytes → a description the UI can show and edit. */
export function describe(bytes) {
  if (same(bytes, [0, 0, 0, 0])) return { kind: "disabled", label: "Disabled" };
  const fixed = FIXED.find((a) => same(a.bytes, bytes));
  if (fixed) return { kind: "action", id: fixed.id, label: fixed.label };
  if (bytes[0] === 9) {
    const mode = MACRO_MODES.find((m) => m.id === bytes[1]) ?? MACRO_MODES[0];
    return { kind: "macro", index: bytes[2], mode: mode.id, label: "Macro" };
  }
  if (bytes[0] === 0) {
    const keys = bytes.slice(1).filter((b) => b !== 0);
    return { kind: "keys", keys, label: keys.map(keyLabel).join(" + ") };
  }
  return { kind: "other", label: `Custom (${bytes.map((b) => b.toString(16).padStart(2, "0")).join(" ")})` };
}
