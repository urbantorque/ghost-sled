import type { MomentVerb } from '../game/marquee';
import { machineWords } from './deck/names';
import { tp } from './deck/pieces';

// The words a set piece's chip says while its verb plays and when it is decided (round 6; round 7's verbs; round 10: a
// stomp is a landing on screen, the word list's). The words are the deck's (deck/pieces.ts), four words or fewer, so a
// chip fits a phone held upright at 390 px; this picks one by the verb's phase and count.

/** The race's machine, by set piece: the names deck's id for what the chip calls it. */
const MACHINE: Record<string, string> = {
  mirror: 'cablecar',
  crevasse: 'ropeway',
  cindergate: 'oretrain',
};

export function machineName(key: string): string {
  return machineWords(MACHINE[key] ?? 'cablecar');
}

export type MomentPhase = 'start' | 'step' | 'miss' | 'lead' | 'trail' | 'close' | 'won' | 'lost';

/** Round 12 (the sim's window): what a decision paid and lit, as the sim's moment event carries it (sim.ts MomentResult). */
export interface MomentPaid {
  /** Charge units it put in the lantern (0 when the lantern was full). */
  paid: number;
  /** What it was due, a share of a lantern: 1 a win, 0.5 or 0.25 part credit, 0 nothing. */
  due: number;
  /** A lantern cell filled by this pay. */
  lit: boolean;
  /** A counted verb: how many short of the count (0 a full count); -1 for a verb that counts nothing. */
  short: number;
}

/** The counted verbs' deck ids for a loss said as a result (round 12): `chip.<id>.short`, `.none`, and the plain `.lost`. */
const SHORT: Partial<Record<MomentVerb, string>> = {
  rings: 'rings',
  gates: 'gates',
  beam: 'beam',
  steps: 'steps',
  shatter: 'bells',
  peal: 'bells',
  stacks: 'stacks',
  kindle: 'kindle',
  chain: 'chain',
  awnings: 'awnings',
  washing: 'washing',
};

/** Round 12 (q4, m1b's eighth finding): the verbs whose miss only says "Missed a ring" (a bell, a gap, a line). Their
 *  count does not move on a miss and goes on counting true, and a loss's result says how far short, so the miss said
 *  as well was the one loss said twice ("Missed a ring", then "No ring flown" a second on). Its note and the thing
 *  missed tell it. A miss that says why (a rough landing, "That lit nothing") or why the count went back (a gate, a row
 *  of stomps) is said as before. */
const MISS_IN_COUNT = new Set<MomentVerb>(['rings', 'shatter', 'peal', 'stacks', 'washing']);

/** Whether a set piece's miss is said on its chip: `n` the miss's count, `shown` the count the chip says (round 12, q4). */
export function missSaid(verb: MomentVerb, n: number, shown: number): boolean {
  return !MISS_IN_COUNT.has(verb) || n < shown;
}

/** Gates and the beam count again from 0 after a miss, so only the sim's own shortfall says how far short they came. */
const RECOUNTED = new Set<MomentVerb>(['gates', 'beam']);

/** A counted verb lost, said as a result in four words or fewer: how far short, in words, or none at all (round 12,
 *  DECISIONS 454 item 7). Null where the count cannot say it (the verb's plain line then stands). */
function shortLine(verb: MomentVerb, n: number, of: number, short: number | undefined): string | null {
  const id = SHORT[verb];
  if (!id) return null;
  const k = short !== undefined && short >= 0 ? short : RECOUNTED.has(verb) ? -1 : Math.max(0, of - n);
  if (k < 0) return null;
  const got = of - k;
  if (k === 0) return verb === 'kindle' ? tp('chip.kindle.row') : null;
  if (got <= 0) return tp(`chip.${id}.none` as Parameters<typeof tp>[0]);
  const word = k >= 2 && k <= 9 ? tp(`chip.k.${k}` as Parameters<typeof tp>[0]) : String(k);
  return tp(`chip.${id}.short` as Parameters<typeof tp>[0], { n: k, k: word });
}

/** The chip's line for a set piece's beat, or null when the beat changes nothing it says. A loss of a counted verb says how
 *  far short it came (round 12). `paid` (the sim's window, on 'won' and 'lost'): given, the line is the whole result, the
 *  lantern's part included (" · Lantern lit" when one lit, nothing when none did: round 12, q2, the critics' recheck s2);
 *  absent, the result alone, as beatsui.ts adds its own lantern words until wave B wires this. */
export function momentLine(verb: MomentVerb, key: string, phase: MomentPhase, n: number, of: number, paid?: MomentPaid): string | null {
  const line = verbLine(verb, key, phase, n, of, paid);
  if (!line || !paid || (phase !== 'won' && phase !== 'lost')) return line;
  if (paid.lit) return tp('chip.out.lantern', { line });
  // (Round 12, q2, the critics' recheck s2: a win into a full lantern names none: "Lanterns full" named a lantern none lit,
  // in a plural the HUD never says.)
  return line;
}

function verbLine(verb: MomentVerb, key: string, phase: MomentPhase, n: number, of: number, paid?: MomentPaid): string | null {
  // (Round 12: a counted verb's loss, said as a result.)
  if (phase === 'lost') {
    const s = shortLine(verb, n, of, paid?.short);
    if (s) return s;
  }
  const m = machineName(key);
  const c = { m, n, of };
  const zero = { n: 0, of };
  switch (verb) {
    case 'race':
      // (A chase counts the cars it passes; a sprint only leads and trails.)
      if (phase === 'start') return tp('chip.race.start', c);
      if (phase === 'lead') return tp('chip.race.lead', c);
      if (phase === 'trail') return tp('chip.race.trail', c);
      if (phase === 'step') return n < of ? tp('chip.race.step', c) : null;
      if (phase === 'won') return tp(n > 0 ? 'chip.race.caught' : 'chip.race.beat', c);
      if (phase === 'lost') return tp(n > 0 || of > 1 ? 'chip.race.home' : 'chip.race.won', c);
      return null;
    case 'gates':
      if (phase === 'start') return tp('chip.gates.step', zero);
      if (phase === 'step') return tp('chip.gates.step', c);
      if (phase === 'miss') return tp('chip.gates.miss');
      if (phase === 'won') return tp('chip.gates.won', c);
      if (phase === 'lost') return tp('chip.gates.lost');
      return null;
    case 'rings':
      if (phase === 'start') return tp('chip.rings.step', zero);
      if (phase === 'step') return tp('chip.rings.step', c);
      if (phase === 'miss') return tp('chip.rings.miss');
      if (phase === 'won') return tp('chip.rings.won');
      if (phase === 'lost') return tp('chip.rings.lost', c);
      return null;
    case 'collapse':
      // (n is 1 when the span falls from its far end.)
      if (phase === 'start') return tp(n === 1 ? 'chip.collapse.startFar' : 'chip.collapse.start');
      if (phase === 'close') return tp(n === 1 ? 'chip.collapse.closeFar' : 'chip.collapse.close');
      if (phase === 'won') return tp(n === 1 ? 'chip.collapse.wonFar' : 'chip.collapse.won');
      if (phase === 'lost') return tp('chip.collapse.lost');
      return null;
    case 'steps':
      if (phase === 'start') return tp('chip.steps.step', zero);
      if (phase === 'step') return tp('chip.steps.step', c);
      if (phase === 'miss') return tp(n === 0 ? 'chip.steps.broken' : 'chip.steps.miss');
      if (phase === 'won') return tp('chip.steps.won', c);
      if (phase === 'lost') return tp('chip.steps.lost', c);
      return null;
    case 'slide':
      // (One long slide counts quarters; a slide each way counts its two.)
      if (phase === 'start') return of === 2 ? tp('chip.slide.count', { n: 0 }) : tp('chip.slide.start');
      if (phase === 'step') return of === 2 ? tp('chip.slide.count', { n }) : tp(n >= 3 ? 'chip.slide.nearly' : 'chip.slide.hold');
      if (phase === 'miss') return tp('chip.slide.miss');
      if (phase === 'won') return tp(of === 2 ? 'chip.slide.wonBoth' : 'chip.slide.won');
      if (phase === 'lost') return tp('chip.slide.lost');
      return null;
    case 'shatter':
    case 'peal':
      // (Round 9: the Old Run's bend bells ring as the temple's do.)
      if (phase === 'start') return tp('chip.bells.step', zero);
      if (phase === 'step') return tp('chip.bells.step', c);
      if (phase === 'miss') return tp('chip.bells.miss');
      if (phase === 'won') return tp('chip.bells.won', c);
      if (phase === 'lost') return tp('chip.bells.lost', c);
      return null;
    case 'surge':
      // (`of` is the speed the far shelf wants; a step is the speed off the lip.)
      if (phase === 'start') return tp('chip.surge.start', c);
      if (phase === 'step') return tp('chip.surge.step', c);
      if (phase === 'won') return tp('chip.surge.won');
      if (phase === 'lost') return tp('chip.surge.lost');
      return null;
    case 'flourish':
      if (phase === 'start') return tp('chip.flourish.start');
      if (phase === 'won') return tp('chip.flourish.won');
      if (phase === 'lost') return tp('chip.flourish.lost');
      return null;
    case 'follow':
      if (phase === 'start') return tp('chip.follow.start');
      if (phase === 'lead') return tp('chip.follow.lead');
      if (phase === 'trail') return tp('chip.follow.trail');
      if (phase === 'step') return tp('chip.follow.step', c);
      if (phase === 'won') return tp('chip.follow.won');
      if (phase === 'lost') return tp('chip.follow.lost');
      return null;
    case 'kindle':
      if (phase === 'start') return tp('chip.kindle.step', zero);
      if (phase === 'step') return n >= of ? tp('chip.kindle.other') : tp('chip.kindle.step', c);
      if (phase === 'miss') return tp('chip.kindle.miss');
      if (phase === 'won') return tp('chip.kindle.won');
      if (phase === 'lost') return tp('chip.kindle.lost', c);
      return null;
    case 'carry':
      // (n is the flame, in tenths.)
      if (phase === 'start') return tp(n < 10 ? 'chip.carry.low' : 'chip.carry.start');
      if (phase === 'step') return n <= 3 ? tp('chip.carry.fading') : null;
      if (phase === 'close') return tp('chip.carry.close');
      // (A fall or a lantern's save lowers it, 'trail'; ridden back up to its pace it catches, 'lead'.)
      if (phase === 'trail') return tp('chip.carry.trail');
      if (phase === 'lead') return tp('chip.carry.lead');
      if (phase === 'won') return tp('chip.carry.won');
      if (phase === 'lost') return tp('chip.carry.lost');
      return null;
    // Round 9, the Old Run.
    case 'split':
      if (phase === 'start') return tp('chip.split.start');
      if (phase === 'lead') return tp('chip.split.lead');
      if (phase === 'trail') return tp('chip.split.trail');
      if (phase === 'miss') return tp('chip.split.miss');
      if (phase === 'won') return tp('chip.split.won');
      if (phase === 'lost') return tp('chip.split.lost');
      return null;
    // Round 9, Gullhaven.
    case 'beam':
      if (phase === 'start') return tp('chip.beam.start', zero);
      if (phase === 'step') return tp('chip.beam.step', c);
      if (phase === 'miss') return tp('chip.beam.miss');
      if (phase === 'won') return tp('chip.beam.won', c);
      if (phase === 'lost') return tp('chip.beam.lost');
      return null;
    case 'soar':
      if (phase === 'start') return tp('chip.soar.start');
      if (phase === 'step') return tp('chip.soar.step');
      if (phase === 'miss') return tp('chip.soar.miss');
      if (phase === 'won') return tp('chip.soar.won');
      if (phase === 'lost') return tp('chip.soar.lost');
      return null;
    case 'stacks':
      if (phase === 'start') return tp('chip.stacks.step', zero);
      if (phase === 'step') return tp('chip.stacks.step', c);
      if (phase === 'miss') return tp('chip.stacks.miss');
      if (phase === 'won') return tp('chip.stacks.won', c);
      if (phase === 'lost') return tp('chip.stacks.lost', c);
      return null;
    // Round 9, Gablefall.
    case 'chain':
      if (phase === 'start') return tp('chip.chain.step', zero);
      if (phase === 'step') return tp('chip.chain.step', c);
      if (phase === 'miss') return tp('chip.chain.miss');
      if (phase === 'won') return tp('chip.chain.won', c);
      if (phase === 'lost') return tp('chip.chain.lost', c);
      return null;
    case 'awnings':
      if (phase === 'start') return tp('chip.awnings.step', zero);
      if (phase === 'step') return tp('chip.awnings.step', c);
      if (phase === 'miss') return tp('chip.awnings.miss');
      if (phase === 'won') return tp('chip.awnings.won', c);
      if (phase === 'lost') return tp('chip.awnings.lost', c);
      return null;
    case 'washing':
      if (phase === 'start') return tp('chip.washing.step', zero);
      if (phase === 'step') return tp('chip.washing.rang', c);
      if (phase === 'miss') return tp('chip.washing.miss');
      if (phase === 'won') return tp('chip.washing.won', c);
      if (phase === 'lost') return tp('chip.washing.lost', c);
      return null;
    case 'glaze':
      // (n is quarters of the hold.)
      if (phase === 'start') return tp('chip.glaze.start');
      if (phase === 'step') return tp(n >= 3 ? 'chip.glaze.nearly' : 'chip.glaze.hold');
      if (phase === 'miss') return tp('chip.glaze.miss');
      if (phase === 'won') return tp('chip.glaze.won');
      if (phase === 'lost') return tp('chip.glaze.lost');
      return null;
  }
}
