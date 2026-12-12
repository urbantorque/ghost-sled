// Round 12, f3: lets a tsx script load the game's modules that read import.meta.env as they load (voice.ts, since q1),
// with the release build's values: DEV false, PROD true, MODE 'production'. Without it r1-bestpay's careers stop at
// voice.ts (hints.ts imports it), "Cannot read properties of undefined (reading 'DEV')". A Node load hook, run after
// tsx's compile, writes the values in for import.meta.env in the project's src/ only:
//   node --import tsx --import ./scripts/r12/f3-viteenv.mjs scripts/r12/r1-bestpay.ts --ride ...
import { register } from 'node:module';

register('./f3-viteenv-hook.mjs', import.meta.url);
