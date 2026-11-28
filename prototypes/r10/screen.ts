// Round 10, the sketch lane: one screen at the size it is opened at. ?page=hud&s=<state>, ?page=teach&s=<beat> or
// ?page=results&s=<run>[&details], and ?input=keys|touch|pad. The viewer pages open this in a frame at each size.
import { drawHud, STATES } from './hud';
import { q } from './kit';
import { drawResults, RUNS } from './results';
import { BEATS } from './teach';

const root = document.getElementById('screen')!;
const page = q.get('page') ?? document.body.dataset.page ?? 'hud';
const id = q.get('s') ?? '';

const draw = (): void => {
  if (page === 'results') {
    const r = RUNS[id] ?? RUNS.first;
    document.title = `Results, ${r.label}: Ghost Sled round 10 sketch`;
    drawResults(root, r.s, q.has('details'));
  } else {
    const all = page === 'teach' ? BEATS : STATES;
    const st = all[id] ?? Object.values(all)[0];
    document.title = `${page === 'teach' ? 'First minute' : 'HUD'}, ${st.label}: Ghost Sled round 10 sketch`;
    drawHud(root, st.s);
  }
};
draw();
// The form follows the window (a frame resized between a desk and a phone redraws once).
let was = innerWidth < innerHeight;
addEventListener('resize', () => {
  const now = innerWidth < innerHeight;
  if (now !== was) {
    was = now;
    draw();
  }
});
