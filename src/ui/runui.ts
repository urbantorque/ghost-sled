import type { UIHandlers } from './contract';
import { BeatRouter } from './beatsui';
import { placed, type Ctx } from './dom';
import { Fx } from './fx';
import { Hint } from './hint';
import { Hud } from './hud';
import { Notices } from './notices';
import { Results, type ResultsHooks } from './results';
import { Reveal } from './reveal';
import { TouchViz } from './touch';

// Round 10, the load2 lane (notes/r10-load2.md): the run's UI and the results, a chunk of their own. The title never
// draws them, so they are built once it is up (ui.ts loadRun, asked for in app.ts's idle queue), and a Ride waits for
// them as it waits for the director. They are built in the order ui.ts built them, and each layer goes where it stood
// in the overlay: the run's layers before the title's, the results after it, the sheets on top.

export class RunUi {
  readonly touch: TouchViz;
  readonly hud: Hud;
  readonly fx: Fx;
  readonly hints: Hint;
  readonly notices: Notices;
  /** Turns the director's beats into fx, race-row and banner calls. */
  readonly router: BeatRouter;
  readonly revealer: Reveal;
  readonly results: Results;

  /** `runAt` and `resultsAt` are the places the run's layers and the results take in `root`. */
  constructor(root: HTMLElement, ctx: Ctx, hd: UIHandlers, hooks: ResultsHooks, runAt: Node, resultsAt: Node) {
    this.touch = placed(root, runAt, () => new TouchViz(root));
    this.hud = placed(root, runAt, () => new Hud(root, ctx, hd));
    this.fx = placed(root, runAt, () => new Fx(root, this.hud));
    this.hints = placed(root, runAt, () => new Hint(root));
    this.notices = placed(root, runAt, () => new Notices(root));
    this.router = new BeatRouter(this.hud, this.fx, this.notices);
    // (Round 12, q2, decision 8: what the reveal hid is not shown again.)
    this.notices.onRevealGone = () => this.hud.revealGone();
    this.revealer = new Reveal(this.notices.revealSlot, this.hud);
    this.results = placed(root, resultsAt, () => new Results(root, ctx, hd, hooks));
  }
}
