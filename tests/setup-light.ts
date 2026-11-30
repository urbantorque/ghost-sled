// Round 10, the load3 lane (notes/r10-load3.md): each mountain's light is a chunk of its own (palette.ts loadLight), which
// the game fetches before it builds anything on that mountain. Tests build worlds, props and palettes on any mountain at
// once, so every light is loaded before each test file runs.
import { loadLights } from '../src/render/palette';

await loadLights();
