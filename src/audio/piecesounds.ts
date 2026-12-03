import { pieceMaterial } from './cues';
import { fmBell, ping, pluck, puff, thump, whoosh, crumble } from './instruments';
import { mtof } from './theory';
import { PRIO, type Voice, bandComp, swell } from './voices';

// Round 11 (the course1 lane, notes/r11-course1.md): a sound of its own for each set piece. Round 7 gave every verb one
// miss, one win and one loss, and ten pieces played silent; nothing heard the machines. Here:
//  - steps for the silent ten, each from its own world: the Bend Bells' small brass bell, the Horseshoe's hum on the
//    ice, the Lighthouse's horn at each mark, the Great Geo's wind off the lip, the Sea Stacks' surf through each gap,
//    the Roof Run's slates, Market Day's canvas, the Washing Lines' twang, a car passed on the Crevasse Fields' cable,
//    and the Labyrinth's timing clock (ahead, behind);
//  - a sting at each win and each loss in the piece's own material, laid over the shared win and loss, so the motif
//    still says "won" and the sting says what was won;
//  - the machines heard from the card to the decision: the gondola's cable, the ore skip, the span groaning, the
//    lighthouse's horn, the guide light singing, the forge masts' fire, the pinwheels' whirr.
// Audio only: nothing here touches the sim or a frame.

/** What the set pieces' sounds are built with (Sfx hands its own helpers over). */
export interface PieceKit {
  readonly ctx: BaseAudioContext;
  voice(t: number, send: number, pan?: number, level?: number, prio?: number): Voice;
  at(v: Voice, t: number, fn: (t: number) => void): void;
  /** A pentatonic ladder step of the key, and the nearest step that is a chord tone. */
  note(i: number): number;
  chordNote(i: number): number;
  /** The key's bright root at or above a MIDI floor. */
  root(floor: number): number;
  onGrid(t: number, every: number, wait: number): number;
  runGap(dflt: number): number;
  brass(v: Voice, t: number, notes: readonly number[], dur: number, amp: number): void;
  knock(v: Voice, t: number, f: number, amp: number): void;
  shimmer(t: number, count: number, from: number, amp: number): void;
  cued(name: string): void;
}

/** A held machine: its voice, its level's gain and its sources, until the decision lets it go. */
interface Machine {
  key: string;
  v: Voice;
  g: GainNode;
  src: AudioScheduledSourceNode[];
  end: number;
}

/** The longest a machine is held without a decision (s): a set piece is over well inside this. */
const MACHINE_MAX = 40;

/** The set pieces whose machine is heard while they play, by key. */
export const MACHINES: Readonly<Record<string, string>> = {
  crevasse: 'gondola',
  cindergate: 'skip',
  seracgate: 'span',
  lighthouse: 'horn',
  cloudsea: 'guide',
  caldera: 'forge',
  blossomleap: 'whirr',
};

export class PieceSounds {
  private machine: Machine | null = null;

  constructor(private readonly k: PieceKit) {}

  // ---------------------------------------------------------------- steps

  /** A step of one of the pieces round 7's chain left silent. Returns false where the verb has none of its own. */
  step(verb: string, key: string, n: number, t0: number): boolean {
    const k = this.k;
    const pan = n % 2 === 0 ? 0.28 : -0.28;
    switch (verb) {
      case 'peal': {
        // A small brass bell, higher and drier than Temple Town's bronze: a bright strike and a short ring.
        k.cued('peal.step');
        const t = k.onGrid(t0, 1, 0.12);
        const f = mtof(k.root(72) + [0, 2, 4, 7, 9, 12][Math.max(0, Math.min(5, n - 1))]);
        const v = k.voice(t0, 0.35, pan, 1.1, PRIO.payoff);
        k.knock(v, t0, 2600, 0.1);
        fmBell(v, t, f, 0.07, 0.55, 3.9, 1.6);
        fmBell(v, t, f * 2.01, 0.018, 0.22, 1.4, 0.6);
        return true;
      }
      case 'glaze': {
        // The runners singing on the glaze: a hum that rises into its note, higher each quarter held, and the ice's hiss.
        k.cued('glaze.step');
        const f = k.chordNote(5 + 2 * Math.max(0, Math.min(3, n - 1)));
        const v = k.voice(t0, 0.45, 0, 1, PRIO.normal);
        const g = v.gain(0, v.out);
        const end = swell(g.gain, t0, 0.05, 0.12, 0.35, 0.4);
        const o = v.osc('sine', f * 0.94, t0, end, g);
        o.frequency.setValueAtTime(f * 0.94, t0);
        o.frequency.exponentialRampToValueAtTime(f, t0 + 0.3);
        ping(v, t0 + 0.06, Math.min(f * 2, 9000), 0.012, 0.5);
        whoosh(v, t0, 0.6, 3000, 6400, 0.022, 2);
        return true;
      }
      case 'beam': {
        // The lighthouse's horn at each mark ridden in its beam: a low brass fifth with a slow breath under it.
        k.cued('beam.step');
        const t = k.onGrid(t0, 2, 0.25);
        const r = k.root(43);
        const v = k.voice(t, 0.5, 0.2, 1, PRIO.payoff);
        k.brass(v, t, [r, r + 7], 0.42, 0.03);
        horn(v, t, mtof(r), 0.07, 0.7);
        return true;
      }
      case 'soar': {
        // Off the lip of the Great Geo: the sea wind takes the sled, a swell of air and a thin whistle climbing a fifth.
        k.cued('soar.step');
        const v = k.voice(t0, 0.6, 0.15, 1, PRIO.payoff);
        whoosh(v, t0, 1.8, 380, 2600, 0.09, 0.6, v.bank.pink);
        const f = k.chordNote(9);
        const g = v.gain(0, v.out);
        const end = swell(g.gain, t0 + 0.1, 0.022, 0.4, 0.6, 0.35);
        const o = v.osc('sine', f, t0 + 0.1, end, g);
        o.frequency.setValueAtTime(f, t0 + 0.1);
        o.frequency.exponentialRampToValueAtTime(f * 1.5, t0 + 1.1);
        return true;
      }
      case 'stacks': {
        // Through a gap between the stacks: the surf's hiss thrown up through it, a thud of sea under it.
        k.cued('stacks.step');
        const v = k.voice(t0, 0.5, pan, 1, PRIO.normal);
        // (The course2 lane: 2.5 dB over the shared steps; brought under them.)
        whoosh(v, t0, 0.9, 5200, 1400, 0.055, 0.5);
        thump(v, t0, 72, 40, 0.1, 0.16);
        fmBell(v, k.onGrid(t0, 1, 0.12), k.chordNote(4 + Math.min(6, n)), 0.035, 0.5, 2, 0.8);
        return true;
      }
      case 'chain': {
        // A roof landed in the chain: a slate's clack, a step higher a roof.
        k.cued('chain.step');
        const t = k.onGrid(t0, 1, 0.1);
        const v = k.voice(t0, 0.3, pan, 1, PRIO.normal);
        // (The course2 lane: its knock 2.3 dB over the shared steps' peak; under it now.)
        k.knock(v, t0, 1700 + 160 * Math.min(8, n), 0.09);
        fmBell(v, t, k.note(3 + Math.min(8, n)), 0.05, 0.18, 5, 0.8);
        return true;
      }
      case 'awnings': {
        // An awning flattened by the stomp: the canvas's thump and flap, its snow sliding off.
        k.cued('awnings.step');
        const v = k.voice(t0, 0.3, pan, 1, PRIO.normal);
        // (The course2 lane: the sound check rendered this step 7 dB over a gate's or a ring's; the thump at a third.)
        thump(v, t0, 130, 62, 0.11, 0.08);
        flap(v, t0, 0.05, 700, 22);
        puff(v, t0 + 0.12, 0.09, 2200, 500, 0.3);
        fmBell(v, k.onGrid(t0, 1, 0.12), k.note(2 + Math.min(8, n)), 0.035, 0.3, 2, 0.8);
        return true;
      }
      case 'washing': {
        // A line rung from the air: its twang, a pluck bent down into tune, and the sheet's flap.
        k.cued('washing.step');
        const t = k.onGrid(t0, 1, 0.1);
        const v = k.voice(t0, 0.4, pan, 1, PRIO.normal);
        pluck(v, t, k.note(4 + Math.min(8, n)), 0.1, 0.55, 4, v.out, 0.08);
        flap(v, t0, 0.035, 1100, 16);
        return true;
      }
      case 'race': {
        if (key !== 'crevasse') return false;
        // A car passed on the cable: the clank of its hanger as it swings, and a bell up the chord.
        k.cued('race.pass');
        const t = k.onGrid(t0, 1, 0.12);
        const v = k.voice(t0, 0.4, 0.3, 1, PRIO.payoff);
        k.knock(v, t0, 1400, 0.13);
        fmBell(v, t, k.chordNote(6 + Math.min(4, n)), 0.05, 0.7, 1.41, 2);
        return true;
      }
      default:
        return false;
    }
  }

  /** The Labyrinth's timing clock as the rider goes ahead of the split or falls behind it: two quick ticks and a
   *  bell up, or a tock and a low note. Its own, not the race's brass. */
  clock(ahead: boolean, t0: number): void {
    const k = this.k;
    k.cued(ahead ? 'split.lead' : 'split.trail');
    const t = k.onGrid(t0, 2, 0.25);
    const v = k.voice(t0, 0.35, -0.2, 1, PRIO.normal);
    if (ahead) {
      k.knock(v, t0, 3200, 0.08);
      k.at(v, t0 + 0.12, (tn) => k.knock(v, tn, 3600, 0.07));
      fmBell(v, t + 0.1, k.chordNote(7), 0.045, 0.45, 2, 1);
    } else {
      k.knock(v, t0, 900, 0.1);
      fmBell(v, t, k.note(1), 0.04, 0.5, 2.4, 0.8);
    }
  }

  // ---------------------------------------------------------------- the win and the loss

  /** A set piece won or lost: a short gesture in its own material, over the shared win or loss. */
  sting(verb: string, key: string, won: boolean, t0: number): void {
    const k = this.k;
    const mat = pieceMaterial(verb, key);
    k.cued(`sting.${mat}.${won ? 'won' : 'lost'}`);
    const t = k.onGrid(t0, 2, 0.3) + (won ? 0.05 : 0);
    const v = k.voice(t, 0.5, 0, won ? 1 : 0.8, won ? PRIO.payoff : PRIO.normal);
    const gap = k.runGap(0.07);
    if (!won) {
      this.lost(v, mat, t, gap);
      return;
    }
    switch (mat) {
      case 'rings': {
        // Three rings ring together and fly off: a chord struck and a glint climbing away.
        const r = k.root(64);
        [0, 4, 7].forEach((x) => fmBell(v, t, mtof(r + x), 0.04, 1.2, 2, 1));
        glide(v, t + 0.15, mtof(r + 19), mtof(r + 31), 0.02, 0.7);
        break;
      }
      case 'glass': {
        // The scribe flares: a run of glass up the chord.
        for (let i = 0; i < 6; i++) k.at(v, t + i * gap, (tn) => fmBell(v, tn, k.chordNote(7 + i), 0.035, 0.6, 4, 0.7));
        break;
      }
      case 'clogs': {
        // Old Town's street: two stamps on the boards and the handbells answering, down and up.
        thump(v, t, 110, 60, 0.22, 0.07);
        k.at(v, t + 2 * gap, (tn) => thump(v, tn, 120, 64, 0.22, 0.07));
        [4, 2, 5, 7].forEach((i, j) => k.at(v, t + (3 + j) * gap, (tn) => fmBell(v, tn, k.note(5 + i), 0.04, 0.6, 2.4, 1.1)));
        break;
      }
      case 'taiko': {
        // Petal Steps: a roll on the taiko that quickens, and the petals going up the steps.
        for (let i = 0; i < 4; i++) k.at(v, t + i * gap * (1.6 - i * 0.25), (tn) => thump(v, tn, 92 + i * 8, 52, 0.2, 0.1));
        whoosh(v, t + 0.1, 1.1, 900, 4200, 0.04, 0.8, v.bank.pink);
        break;
      }
      case 'icebells': {
        // The Ice Cavern's lanterns let go: high ice chimes falling over each other, up into the mouth.
        for (let i = 0; i < 5; i++) k.at(v, t + i * gap * 1.3, (tn) => fmBell(v, tn, k.chordNote(10 + ((i * 3) % 5)), 0.03, 0.9, 4.6, 1.1));
        k.shimmer(t + 0.2, 10, 11, 0.025);
        break;
      }
      case 'braziers': {
        // Ash Market's fire baskets roar down the street, and the anvil rings.
        fire(v, t, 0.06, 0.9);
        fmBell(v, t + gap * 2, 880, 0.04, 0.8, 1.41, 2.4);
        break;
      }
      case 'gondola': {
        // The Crevasse Fields: the station's bell, ding-ding.
        fmBell(v, t, 1320, 0.05, 0.7, 2, 1.2);
        k.at(v, t + gap * 3, (tn) => fmBell(v, tn, 1320, 0.045, 0.9, 2, 1.2));
        break;
      }
      case 'skip': {
        // Cinder Gate: the ore train's whistle, two notes a third apart, and the anvil.
        whistle(v, t, k.chordNote(9), 0.03, 0.6);
        whistle(v, t, k.chordNote(11), 0.022, 0.6);
        fmBell(v, t + 0.05, 700, 0.03, 0.6, 1.41, 2.4);
        break;
      }
      case 'span': {
        // The Serac Gate: outrun, the span goes behind: a crack, the deep fall, and a clear bell over it.
        // (Round 11, the course2 lane: the sound check rendered it 8 dB over the shared win, -3.4 dBFS: a third of the level.)
        k.knock(v, t, 2400, 0.04);
        rumble(v, t + 0.05, 0.032, 1.6);
        fmBell(v, t + gap * 3, k.chordNote(9), 0.04, 0.9, 2, 1);
        break;
      }
      case 'forge': {
        // The Caldera: the far braziers flare with a roar, the anvil twice.
        fire(v, t, 0.07, 1.1);
        fmBell(v, t + gap, 990, 0.035, 0.6, 1.41, 2.4);
        k.at(v, t + gap * 4, (tn) => fmBell(v, tn, 1320, 0.03, 0.6, 1.41, 2.4));
        break;
      }
      case 'whirr': {
        // The Blossom Leap: the pinwheels whirr up to a blur, and three paper bells.
        flap(v, t, 0.05, 1500, 38);
        [5, 7, 9].forEach((i, j) => k.at(v, t + (1 + j) * gap * 1.5, (tn) => fmBell(v, tn, k.chordNote(i), 0.04, 0.5, 2, 1)));
        break;
      }
      case 'bronze': {
        // Temple Town: every bell at once, and the chimes' glass falling.
        const r = k.root(48);
        [0, 7, 12].forEach((x, j) => fmBell(v, t + j * 0.03, mtof(r + x), 0.05, 2, 2.76, 1.2));
        crumble(v, t + 0.05, 0.05, 6000, 1.5, 4, 0.5);
        break;
      }
      case 'guide': {
        // The Cloud Sea: the guide light climbs away, a music box running up.
        for (let i = 0; i < 5; i++) k.at(v, t + i * gap, (tn) => fmBell(v, tn, k.chordNote(9 + i), 0.03, 0.6, 5, 0.8));
        break;
      }
      case 'lamps': {
        // The Lamp Road: the lamps catch down the road, a breath of flame each and a pluck.
        for (let i = 0; i < 3; i++) k.at(v, t + i * gap * 2, (tn) => {
          puff(v, tn, 0.06, 2600, 700, 0.1);
          pluck(v, tn, k.chordNote(7 + i * 2), 0.06, 0.25, 3);
        });
        break;
      }
      case 'flame': {
        // The First Flame: the great lantern takes, a gong under the brazier's rush.
        whoosh(v, t, 0.7, 300, 2600, 0.08, 0.8, v.bank.pink);
        fmBell(v, t + 0.04, mtof(k.root(40)), 0.06, 2.4, 1.4, 1.2);
        break;
      }
      case 'brass': {
        // The Bend Bells: a peal, six small bells rung down the scale in a round.
        for (let i = 0; i < 6; i++) k.at(v, t + i * gap * 1.2, (tn) => fmBell(v, tn, mtof(k.root(72) + [12, 9, 7, 4, 2, 0][i]), 0.04, 0.45, 3.9, 1.5));
        break;
      }
      case 'clock': {
        // The Labyrinth: the timing board's bell, clear, and the stopwatch's click.
        k.knock(v, t, 3400, 0.09);
        fmBell(v, t + 0.04, mtof(k.root(76)), 0.06, 1.4, 2, 0.6);
        break;
      }
      case 'icesing': {
        // The Horseshoe: the glaze sings all the way up an octave.
        glide(v, t, k.chordNote(5), k.chordNote(12), 0.045, 1.2);
        k.shimmer(t + 0.4, 8, 9, 0.025);
        break;
      }
      case 'horn': {
        // The Lighthouse: the horn's long fifth, and the lamp's flash in bells.
        const r = k.root(43);
        horn(v, t, mtof(r), 0.08, 1.4);
        horn(v, t, mtof(r + 7), 0.05, 1.4);
        k.shimmer(t + 0.5, 8, 10, 0.02);
        break;
      }
      case 'wind': {
        // The Great Geo: the gust lets you down, and a whistle climbing over the far shelf.
        whoosh(v, t, 1.2, 2400, 500, 0.06, 0.6, v.bank.pink);
        glide(v, t + 0.1, k.chordNote(9), k.chordNote(14), 0.025, 0.8);
        break;
      }
      case 'surf': {
        // The Sea Stacks: the surf breaks behind you, a crash of spray and the sea's thud.
        whoosh(v, t, 1.3, 2600, 300, 0.1, 0.5, v.bank.pink);
        thump(v, t + 0.08, 64, 36, 0.24, 0.3);
        break;
      }
      case 'slates': {
        // The Roof Run: the slates run down like a xylophone.
        for (let i = 0; i < 7; i++) k.at(v, t + i * gap * 0.8, (tn) => fmBell(v, tn, k.note(12 - i), 0.04, 0.16, 5, 0.8));
        break;
      }
      case 'canvas': {
        // Market Day: the awnings snap one after another down the street, the bunting with them.
        for (let i = 0; i < 3; i++) k.at(v, t + i * gap * 2.2, (tn) => {
          thump(v, tn, 140 - i * 10, 64, 0.2, 0.06);
          flap(v, tn, 0.04, 800, 24);
        });
        fmBell(v, t + gap * 7, k.chordNote(9), 0.035, 0.6, 2, 0.8);
        break;
      }
      case 'lines': {
        // The Washing Lines: every line twangs at once, a chord, and the sheets fly.
        [4, 6, 9].forEach((i, j) => pluck(v, t + j * 0.025, k.note(i), 0.08, 0.7, 4, v.out, 0.06));
        flap(v, t + 0.1, 0.045, 1200, 14);
        break;
      }
      default: {
        const r = k.root(60);
        fmBell(v, t, mtof(r + 12), 0.04, 0.8, 2, 1);
      }
    }
  }

  /** A loss in the piece's own material: quiet, it only tells. */
  private lost(v: Voice, mat: string, t: number, gap: number): void {
    const k = this.k;
    switch (mat) {
      case 'bronze':
      case 'brass':
      case 'clock':
        // A bell struck dead: a short muted clunk.
        // (The course2 lane: a dB or two over the shared loss: under it now.)
        k.knock(v, t, mat === 'brass' ? 2000 : 1100, mat === 'brass' ? 0.055 : 0.07);
        fmBell(v, t, k.note(mat === 'bronze' ? 0 : 3), 0.03, 0.18, 2.76, 0.6);
        break;
      case 'icebells':
      case 'glass':
      case 'icesing':
        // The ice cracks: a fine crackle and a note that falls.
        crumble(v, t, 0.04, 5200, 1.4, 5, 0.25);
        sag(v, t + 0.03, k.chordNote(9), 0.03, 0.5, 0.84);
        break;
      case 'braziers':
      case 'forge':
      case 'lamps':
      case 'flame':
      case 'guide':
        // A light snuffed: a breath out and a low note sagging.
        // (The course2 lane: the Lamp Road's at the shared loss's peak; a step under it now.)
        puff(v, t, 0.085, 1800, 280, 0.22);
        sag(v, t + 0.05, k.note(1), 0.034, 0.5, 0.86);
        break;
      case 'gondola':
      case 'skip':
        // The machine away down the cable: its bell or whistle, falling as it goes.
        sag(v, t, mat === 'gondola' ? 1320 : k.chordNote(9), 0.03, 0.8, 0.8);
        break;
      case 'span':
        // The snow gives under the sled: a dull thud and the rumble going down.
        // (The course2 lane: 13 dB over the shared loss; a fifth of the level.)
        thump(v, t, 80, 34, 0.04, 0.2);
        rumble(v, t + 0.04, 0.011, 1);
        break;
      case 'horn':
      case 'wind':
      case 'surf':
        // The sea wind drops: air falling away, and the horn's note sagging under it.
        // (The course2 lane: within a dB of the shared loss's peak; two under it now.)
        whoosh(v, t, 0.9, 1400, 260, 0.04, 0.6, v.bank.pink);
        sag(v, t + 0.05, mtof(k.root(43)), 0.032, 0.7, 0.88);
        break;
      case 'slates':
      case 'canvas':
      case 'lines':
        // A slate slips, the snow slides: a knock that sags and a soft fall of powder.
        // (The course2 lane: within a dB of the shared loss's peak; two under it now.)
        k.knock(v, t, 1300, 0.07);
        puff(v, t + 0.05, 0.065, 1600, 400, 0.25);
        break;
      case 'whirr':
        // The pinwheels slow to nothing.
        flap(v, t, 0.03, 900, 9);
        break;
      default:
        // Rings, steps: a dull stamp with no ring in it.
        // (The course2 lane: 5 dB over the shared loss; half the level.)
        thump(v, t, 96, 52, 0.09, 0.08);
        sag(v, t + gap, k.note(2), 0.02, 0.4, 0.9);
    }
  }

  // ---------------------------------------------------------------- the machines

  /** A set piece's card: its machine (if it has one) is heard from now until the decision. */
  machineOn(key: string, side: number, t: number): void {
    const kind = MACHINES[key];
    if (!kind) return;
    this.machineOff(t);
    const k = this.k;
    k.cued(`machine.${kind}`);
    const sr = k.ctx.sampleRate;
    const v = k.voice(t, 0.3, 0.35 * Math.sign(side || 1), 1, PRIO.normal);
    v.keep = true;
    const end = t + MACHINE_MAX;
    const g = v.gain(0, v.out);
    g.gain.setValueAtTime(0, t);
    g.gain.setTargetAtTime(1, t, 0.6);
    const src: AudioScheduledSourceNode[] = [];
    switch (kind) {
      case 'gondola': {
        // The cable's hum and its sing in the wind.
        const h = v.gain(0.022, g);
        src.push(v.osc('sine', 55, t, end, h), v.osc('sine', 110.6, t, end, v.gain(0.4, h)));
        const sing = v.gain(0, g);
        v.lfo(0.35, 0.006 * bandComp(900, 6, sr), sing.gain, t, end);
        src.push(v.buffer(v.bank.pink, t, end, v.filter('bandpass', 900, 6, sing)));
        break;
      }
      case 'skip': {
        // The ore skip's rumble and its chain's rattle.
        const r = v.gain(0.05 * bandComp(140, 0.8, sr), g);
        const am = v.gain(0.75, v.filter('bandpass', 140, 0.8, r));
        v.lfo(7, 0.25, am.gain, t, end);
        src.push(v.buffer(v.bank.brown, t, end, am));
        const lvl = 0.004 * bandComp(1300, 3, sr);
        const ch = v.gain(lvl, g);
        v.lfo(11, lvl, ch.gain, t, end, 'square');
        src.push(v.buffer(v.bank.pink, t, end, v.filter('bandpass', 1300, 3, ch)));
        break;
      }
      case 'span': {
        // The span groaning under the snow: a deep rumble that breathes.
        const d = 0.045 * bandComp(90, 0.7, sr);
        const r = v.gain(d, g);
        v.lfo(0.4, d * 0.8, r.gain, t, end);
        src.push(v.buffer(v.bank.brown, t, end, v.filter('lowpass', 120, 0.7, r)));
        break;
      }
      case 'horn': {
        // The lighthouse's horn every few seconds out over the sea.
        const f = mtof(k.root(38));
        for (let i = 0; i < 8; i++) {
          const ti = t + 0.6 + i * 4.2;
          k.at(v, ti, (tn) => horn(v, tn, f, 0.045, 1.6, g));
        }
        break;
      }
      case 'guide': {
        // The guide light singing in the cloud: a high pair of tones, slow vibrato, very soft.
        const f = k.chordNote(12);
        const s = v.gain(0.008, g);
        const o1 = v.osc('sine', f, t, end, s);
        const o2 = v.osc('sine', f * 1.5, t, end, v.gain(0.5, s));
        v.lfo(4.5, f * 0.004, o1.frequency, t, end);
        src.push(o1, o2);
        break;
      }
      case 'forge': {
        // The forge masts' fire: a low roar with a flutter in it.
        const r = v.gain(0.03 * bandComp(380, 0.7, sr), g);
        const am = v.gain(0.8, v.filter('bandpass', 380, 0.7, r));
        v.lfo(9, 0.2, am.gain, t, end);
        src.push(v.buffer(v.bank.brown, t, end, am));
        break;
      }
      case 'whirr': {
        // The pinwheels at the lip, whirring louder as the rider comes.
        const w = v.gain(0, g);
        const am = v.gain(0.5, v.filter('bandpass', 1500, 2, w));
        v.lfo(14, 0.5, am.gain, t, end, 'triangle');
        w.gain.setValueAtTime(0.006 * bandComp(1500, 2, sr), t);
        w.gain.linearRampToValueAtTime(0.014 * bandComp(1500, 2, sr), t + 4);
        src.push(v.buffer(v.bank.pink, t, end, am));
        break;
      }
      default:
        break;
    }
    v.hold(end);
    this.machine = { key, v, g, src, end };
  }

  /** The decision (or the card's end, a finish, a new run): the machine goes quiet over half a second. */
  machineOff(t: number, key?: string): void {
    const m = this.machine;
    if (!m || (key !== undefined && m.key !== key)) return;
    this.machine = null;
    if (m.v.dead) return;
    m.g.gain.cancelScheduledValues(t);
    m.g.gain.setTargetAtTime(0, t, 0.18);
    for (const s of m.src) {
      try {
        s.stop(t + 1.4);
      } catch {
        // (Already stopped.)
      }
    }
    m.v.end = Math.min(m.v.end, t + 1.4);
  }

  /** Probe: which machine is held now (its key), or null. */
  machineKey(): string | null {
    return this.machine && !this.machine.v.dead ? this.machine.key : null;
  }
}

// ---------------------------------------------------------------- the pieces' own instruments

/** A horn: a sawtooth's body through a closed lowpass, a slow swell in and a long fall, a fifth's beat in it. */
function horn(v: Voice, t: number, f: number, amp: number, hold: number, dest: AudioNode = v.out): void {
  const g = v.gain(0, dest);
  const end = swell(g.gain, t, amp, 0.18, hold, 0.35);
  const lp = v.filter('lowpass', f * 3, 0.8, g);
  v.osc('sawtooth', f, t, end, lp, -4);
  v.osc('sawtooth', f, t, end, lp, 4);
}

/** Canvas or a sheet flapping: band-passed noise chopped at `rate`, dying away. */
function flap(v: Voice, t: number, amp: number, f: number, rate: number): void {
  const g = v.gain(0, v.out);
  const end = swell(g.gain, t, amp * bandComp(f, 1.6, v.ctx.sampleRate), 0.01, 0.12, 0.18);
  const am = v.gain(0.5, v.filter('bandpass', f, 1.6, g));
  v.lfo(rate, 0.5, am.gain, t, end, 'square');
  v.buffer(v.bank.pink, t, end, am);
}

/** Fire roaring up and away: brown noise through a band that opens and falls back. */
function fire(v: Voice, t: number, amp: number, dur: number): void {
  const g = v.gain(0, v.out);
  const end = swell(g.gain, t, amp * bandComp(320, 0.6, v.ctx.sampleRate), 0.06, dur * 0.4, dur * 0.3);
  const bp = v.filter('bandpass', 200, 0.6, g);
  bp.frequency.setValueAtTime(200, t);
  bp.frequency.exponentialRampToValueAtTime(700, t + dur * 0.3);
  bp.frequency.exponentialRampToValueAtTime(240, t + dur);
  v.buffer(v.bank.brown, t, end, bp);
}

/** A deep rumble falling away: brown noise under a lowpass that closes. */
function rumble(v: Voice, t: number, amp: number, dur: number): void {
  const g = v.gain(0, v.out);
  const end = swell(g.gain, t, amp * bandComp(160, 0.7, v.ctx.sampleRate), 0.03, dur * 0.3, dur * 0.3);
  const lp = v.filter('lowpass', 320, 0.7, g);
  lp.frequency.setValueAtTime(320, t);
  lp.frequency.exponentialRampToValueAtTime(60, t + dur);
  v.buffer(v.bank.brown, t, end, lp);
}

/** A sine gliding from one note to another (the glaze's sing, a glint flying off). */
function glide(v: Voice, t: number, f0: number, f1: number, amp: number, dur: number): void {
  const g = v.gain(0, v.out);
  const end = swell(g.gain, t, amp, 0.03, dur * 0.6, dur * 0.25);
  const o = v.osc('sine', f0, t, end, g);
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
}

/** A triangle note that sags as it dies: something let go. */
function sag(v: Voice, t: number, f: number, amp: number, tau: number, to: number): void {
  const g = v.gain(0, v.out);
  const end = swell(g.gain, t, amp, 0.005, 0.04, tau * 0.4);
  const o = v.osc('triangle', f, t, end, v.filter('lowpass', Math.min(4000, f * 3), 0.7, g));
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f * to, t + tau);
}

/** A steam whistle: a sine with a breath of noise, bending up into its note. */
function whistle(v: Voice, t: number, f: number, amp: number, dur: number): void {
  const g = v.gain(0, v.out);
  const end = swell(g.gain, t, amp, 0.04, dur * 0.6, dur * 0.2);
  const o = v.osc('sine', f * 0.97, t, end, g);
  o.frequency.setValueAtTime(f * 0.97, t);
  o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
  whoosh(v, t, dur, f * 0.9, f * 1.1, amp * 0.6, 8);
}
