import type { RevealModel } from './contract';
import { ChaosEvent, eventInfo, Mood, moodInfo } from '../sim/chaos';
import { h } from './dom';
import type { Hud } from './hud';
import { icon, type IconName } from './icons';
import { EASE_IN, play, reduced, SPRING } from './motion';
import { EVENT_ICON, type Notices } from './notices';
import { REVEAL_TIMING } from './timing';
import { moodWords } from './deck/names';
import { tr } from './deck/hud';

// Chaos reveal: a slot-machine card at top centre, under the race row (your place stays up, so the run reads as a race
// from its first frame), in the combo tier's place. The reel spins through the mood names and the rolled one is
// slammed onto a mood-tinted glow at about 1.6x the old size, in the mood's own UI accent (Lantern Night moon blue,
// Comet Night lilac), then held. Under it, the one gameplay modifier with its icon and its key number in the accent,
// and the event chip. No eyebrow and no slab: glowing type on a soft ink halo, so the sky (an aurora, a comet) keeps
// its band. The card then leaves the way it came (round 10: the HUD has no mood chip for it to collapse into). A
// first ride has none (app.ts).
// Timeline (about 2.2 s, collapse included): card in 0.2 s, reel spins 0.08 to 0.74 s, slam, modifier
// punched in with it at 0.77 s (opaque within two frames), event chip at 0.94 s, hold to 1.94 s,
// collapse 1.94 to 2.22 s. The clock starts on the first animation frame after the card goes in (the
// run's first frame is often long), the frame the game cues the reveal's sound in.

// (Round 10, the load2 lane: the timeline's figures are in timing.ts, so the game's sound cues read them without this
// screen in the first script.)
const { T_REEL, REEL_MS, T_STAMP, T_RULE, T_EVENT, T_LEAVE, LEAVE_MS } = REVEAL_TIMING;
/** The event's goal line lands this long after its chip. */
const GOAL_LAG = REVEAL_TIMING.T_GOAL - T_EVENT;

/**
 * Each mood's gameplay modifier as an icon and one short line, on the reveal card. `key` is the part of the line the
 * reveal sets in the mood's accent (the number that changes play).
 */
// (Round 10: each line is the names deck's `mood.<key>.mod`.)
const mod = (m: Mood): string => moodWords(moodInfo(m).key).mod;
export const MOOD_MOD: Record<Mood, { icon: IconName; text: string; key: string }> = {
  [Mood.None]: { icon: 'snowflake', text: mod(Mood.None), key: '' },
  [Mood.Blizzard]: { icon: 'slip', text: mod(Mood.Blizzard), key: '60%' },
  [Mood.Lantern]: { icon: 'lantern', text: mod(Mood.Lantern), key: '50%' },
  [Mood.GlassIce]: { icon: 'bolt', text: mod(Mood.GlassIce), key: '60%' },
  [Mood.Comet]: { icon: 'feather', text: mod(Mood.Comet), key: 'huge air' },
  [Mood.Haunted]: { icon: 'ghostPlus', text: mod(Mood.Haunted), key: 'double' },
  [Mood.Powder]: { icon: 'gift', text: mod(Mood.Powder), key: 'double' },
};

/** "Outrun it: +2,000 style" as text with its figure ("+2,000", "48") in bold. */
function goalParts(goal: string): Array<string | HTMLElement> {
  const at = /[+]?\d[\d,]*/.exec(goal);
  if (!at) return [goal];
  return [goal.slice(0, at.index), h('b', 'gs-num', at[0]), goal.slice(at.index + at[0].length)];
}

/** The reveal's timeline (ms from the card's start), for sound sync (engine.ui delays) and the count-in (timing.ts). */
export { REVEAL_TIMING };

export class Reveal {
  private timers: number[] = [];
  /** The first animation frame after the card goes in, which starts the timeline (0: none pending). */
  private raf = 0;
  private card: HTMLElement | null = null;
  private resolve: (() => void) | null = null;

  constructor(
    /** Its slot, and told when its timeline starts (the Voice's tail, the critics' second recheck k3). */
    private readonly notices: Pick<Notices, 'revealSlot' | 'revealStart'>,
    private readonly hud: Hud,
  ) {}

  run(m: RevealModel): Promise<void> {
    this.finish();
    return new Promise<void>((resolve) => {
      this.resolve = resolve;
      this.start(m);
    });
  }

  private at(ms: number, fn: () => void): void {
    this.timers.push(window.setTimeout(fn, ms));
  }

  private start(m: RevealModel): void {
    const rm = reduced();

    // Reel strip: a shuffled run of names that always ends on the rolled mood.
    const pool = m.reel.length > 0 ? m.reel.filter((n) => n !== m.mood.name) : [];
    const names: string[] = [];
    // (Round 11, first2: a reveal held for the first gate lands at once: mid-run, frames of its reel read as the weather
    // changing, "CLEAR SKIES" then "GLASS ICE" on a Powder Day.)
    const spins = rm || m.late ? 0 : 11;
    for (let i = 0; i < spins && pool.length > 0; i++) names.push(pool[(i * 5 + m.mood.id * 3) % pool.length]);
    names.push(m.mood.name);

    const strip = h('div', 'gs-reel-strip');
    for (const n of names) strip.append(h('span', 'gs-reel-item', n));
    const reel = h('div', 'gs-reel', strip);
    const stamp = h('span', 'gs-reel-stamp');
    const reelWrap = h('div', 'gs-reel-wrap', stamp, reel);
    const mod = MOOD_MOD[m.mood.id] ?? MOOD_MOD[Mood.None];
    // The number that changes play ("50%") is set in the mood's accent, like the landed name, so each
    // mood's card reads by its colour before it is read.
    const at = mod.key ? mod.text.indexOf(mod.key) : -1;
    const txt =
      at < 0
        ? h('span', 'gs-reveal-mod-txt', mod.text)
        : h('span', 'gs-reveal-mod-txt', mod.text.slice(0, at), h('b', 'gs-reveal-key', mod.key), mod.text.slice(at + mod.key.length));
    const rule = h('p', 'gs-reveal-mod', icon(mod.icon, 'gs-reveal-mod-ico'), txt);
    const card = h('div', 'gs-reveal', reelWrap, rule);
    card.dataset.mood = moodInfo(m.mood.id).key;
    // (Round 11, first2: a reveal held for the run's first gate comes at speed: smaller, over the sky, not the snow.)
    if (m.late) card.classList.add('is-late');
    // The reel of up to 12 names is decoration; the result is announced once through the HUD's live
    // region (a freshly inserted status node is not announced reliably).
    card.setAttribute('aria-hidden', 'true');
    const ev = m.event && m.event.id !== ChaosEvent.None ? m.event : null;
    this.hud.say(ev ? tr(ev.goal ? 'card.mood.srGoal' : 'card.mood.srEvent', { name: m.mood.name, rule: m.mood.rule, event: ev.name, goal: ev.goal ?? '' }) : tr('card.mood.sr', { name: m.mood.name, rule: m.mood.rule }));

    let chip: HTMLElement | null = null;
    let goal: HTMLElement | null = null;
    if (ev) {
      chip = h('span', `gs-reveal-ev gs-pill e-${eventInfo(ev.id).key}`, icon(EVENT_ICON[ev.id] ?? 'alert'), tr('card.mood.watch', { event: ev.name }));
      card.append(chip);
      // What the event pays and how ("Outrun it: +2,000 style"), the figure at full weight.
      if (ev.goal) {
        goal = h('p', 'gs-reveal-goal', ...goalParts(ev.goal));
        card.append(goal);
      }
    }
    // (Round 12, q2, the critics' recheck v4: when its last line lands, for the Voice's tail (notices.ts): under reduced
    // motion every line is in by 0.3 s; a mood alone ends on its rule, an event on its chip or the goal line under it.)
    const tail = rm ? 300 : goal ? T_EVENT + GOAL_LAG : chip ? T_EVENT : T_RULE;
    card.dataset.tail = String(tail);
    this.notices.revealSlot.append(card);
    this.card = card;
    // Hidden parts wait at their start state from the first paint (the card itself until its entry).
    card.style.opacity = '0';
    rule.style.opacity = '0';
    if (chip) chip.style.opacity = '0';
    if (goal) goal.style.opacity = '0';
    const travel = names.length > 1 ? ((names.length - 1) / names.length) * 100 : 0;
    if (!rm && travel > 0) strip.style.transform = 'translateY(0)';

    // The timeline starts on the first animation frame after the card goes in, not at this call: the
    // run's first frame is often a long one, and the reveal's sound (cued in that same first frame)
    // then keeps time with the reel instead of ticking over a frozen card.
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      if (this.card !== card) return;
      // (Round 12, q2, the critics' second recheck k3: the tail runs from here, where the lines' clock starts, not from
      // the append: a long first frame cut the 1.5 s after the last line by its length.)
      this.notices.revealStart(tail);
      this.timeline(card, { rm, travel, strip, reel, stamp, rule, chip, goal });
    });
  }

  /** The reveal's beats, timed from its first frame (REVEAL_TIMING). */
  private timeline(card: HTMLElement, p: { rm: boolean; travel: number; strip: HTMLElement; reel: HTMLElement; stamp: HTMLElement; rule: HTMLElement; chip: HTMLElement | null; goal: HTMLElement | null }): void {
    const { rm, travel, strip, reel, stamp, rule, chip, goal } = p;
    card.style.opacity = '';
    play(card,[{ opacity: 0, transform: 'translateY(-10px) scale(0.92)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: SPRING });

    // Spin. The strip travels by a fraction of its own height (equal rows), so nothing reads layout.
    if (!rm && travel > 0) {
      this.at(T_REEL, () => {
        play(strip, [{ transform: 'translateY(0)' }, { transform: `translateY(${-travel.toFixed(4)}%)` }], {
          duration: REEL_MS,
          easing: 'cubic-bezier(0.18, 0.62, 0.22, 1)',
          fill: 'forwards',
        });
      });
    }

    // The slam: the tinted pill lands hard behind the name, the name punches in, the card dips.
    this.at(rm ? 200 : T_STAMP, () => {
      reel.classList.add('is-landed');
      stamp.classList.add('is-on');
      play(stamp, [{ opacity: 0, transform: 'scale(1.5, 1.9)' }, { opacity: 1, transform: 'scale(0.96, 0.94)', offset: 0.55 }, { opacity: 1, transform: 'scale(1)' }], { duration: 260, easing: 'ease-out', fill: 'forwards' });
      play(reel, [{ transform: 'scale(1.28)' }, { transform: 'scale(0.97)', offset: 0.55 }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
      play(card, [{ transform: 'translateY(0)' }, { transform: 'translateY(5px)', offset: 0.3 }, { transform: 'translateY(0)' }], { duration: 260, delay: 90, easing: 'ease-out' });
    });

    this.at(rm ? 260 : T_RULE, () => {
      rule.style.opacity = '';
      play(rule, [{ opacity: 0, transform: 'scale(1.18)' }, { opacity: 1, transform: 'scale(1.1)', offset: 0.12 }, { opacity: 1, transform: 'scale(0.98)', offset: 0.6 }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
    });
    if (chip) {
      const c = chip;
      this.at(rm ? 300 : T_EVENT, () => {
        c.style.opacity = '';
        play(c, [{ opacity: 0, transform: 'scale(0.8)' }, { opacity: 1, transform: 'scale(1.06)', offset: 0.6 }, { opacity: 1, transform: 'scale(1)' }], { duration: 240, easing: 'ease-out' });
      });
    }
    if (goal) {
      const g = goal;
      // Just behind the chip it explains: a short rise, no scale (it is a line of text, not a stamp).
      this.at(rm ? 300 : T_EVENT + GOAL_LAG, () => {
        g.style.opacity = '';
        play(g, [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'ease-out' });
      });
    }

    this.at(T_LEAVE, () => this.leave(card));
  }

  /** The card leaves the way it came: up and out. */
  private leave(card: HTMLElement): void {
    const a = play(card, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: LEAVE_MS, easing: EASE_IN, fill: 'forwards' });
    const done = () => this.finish();
    if (a) a.onfinish = done;
    else this.at(LEAVE_MS, done);
  }

  /** Ends any running reveal immediately and resolves its promise. */
  finish(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    for (const t of this.timers) window.clearTimeout(t);
    this.timers = [];
    this.card?.remove();
    this.card = null;
    const r = this.resolve;
    this.resolve = null;
    if (r) r();
  }
}
