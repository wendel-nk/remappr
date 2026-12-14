// The keyboard Try Demo opens: an NK65v2 instead of the stock Corne, so the
// NovelKeys configurator demos the board it ships for. The keymap is example
// data (see data/nk65v2-demo.keymap.json), parsed like an imported config.
import { connectMockWithConfig, type KeyboardService } from '@firmware'
import { parseKeymap } from '@firmware/config'
import NK65V2_DEMO from '@/data/nk65v2-demo.keymap.json?raw'

export function connectNk65Demo(): KeyboardService {
    return connectMockWithConfig(parseKeymap(NK65V2_DEMO))
}
