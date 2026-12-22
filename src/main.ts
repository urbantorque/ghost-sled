import { App } from './game/app';
import { localStore } from './game/sessionlog';

// Entry point. Everything in the game is generated in code; there are no asset fetches.

const style = document.createElement('style');
style.textContent = `
  #app { position: fixed; inset: 0; overflow: hidden; background: #121933; }
  .game-canvas { position: absolute; inset: 0; display: block; touch-action: none; outline: none; }
`;
document.head.appendChild(style);

const root = document.getElementById('app')!;
const asked = new URLSearchParams(location.search);
// The session log (?log): a page of its own to read, and no game under it (ui/logview.ts).
if (asked.has('log')) {
  void import('./ui/logview').then((m) => {
    m.openLog(root, localStore());
    document.getElementById('boot')?.remove();
  });
} else {
  const app = new App(root);
  (window as unknown as { __gs: App }).__gs = app;
  void app.start().finally(() => document.getElementById('boot')?.remove());
  // The jukebox (?debug&jukebox): the score on demand for the owner's ears; a dynamic import, so the shipped
  // game carries none of it.
  if (asked.has('jukebox') && (import.meta.env.DEV || asked.has('debug'))) void import('./audio/jukebox').then((m) => m.openJukebox(app));
  // (Round 10, the load3 lane: once the world and the title are built, which waits on the mountain's light when it is not
  // in yet: app.ts build.)
  void app.built.then(() => document.getElementById('boot')?.remove());
}
