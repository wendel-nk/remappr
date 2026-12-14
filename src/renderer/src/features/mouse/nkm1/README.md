# NK-M1 mouse code

These five files are copied unchanged from the NK-M1 configurator's `js/`
folder:

| File          | What it does                                                        |
| ------------- | ------------------------------------------------------------------- |
| `config.js`   | The mouse's name, USB IDs, device IDs, DPI limits and button layout |
| `protocol.js` | The mouse's HID command set, ported from the manufacturer's driver  |
| `firmware.js` | The firmware update sequence (update mode, sending, checking)       |
| `keys.js`     | Key codes and the actions a button can be given                     |
| `mock.js`     | The simulated mouse and receiver behind the demo and the tests      |

Don't edit them here. The NK-M1 configurator's checks run the manufacturer's
own code next to these files and compare every byte they send (settings, DPI,
button maps, macros, the wireless relay and firmware updates), so a change
made here would go unchecked. Change them there, run its checks, then copy
them over again.

The `.d.ts` files beside them are their types. Prettier and ESLint skip the
`.js` files so they stay byte-for-byte the same as the originals.

`config.js` keeps the connected model in live bindings (`DEVICE`, `BUTTONS`,
…) that `useDevice()` switches, so the app must load one copy of it only.

The configurator's mouse screens are in `features/mouse/`.
