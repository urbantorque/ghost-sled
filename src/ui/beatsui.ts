import type { Beat, Say, StampPart } from '../game/beats';
import { clock, margin, splitGap } from '../game/standing';
import { fmt, NBSP } from './fmt';
import type { Fx } from './fx';
import type { GhostKind } from './contract';
import type { RunGoal } from '../game/goals';
import { callName, type Hud } from './hud';
import { COMBO_CARD, FINISH_CARD, type FinishClose, type Notices } from './notices';
import { momentLine, missSaid, type MomentPaid } from './momentcopy';
import { tr } from './deck/hud';
import { tp } from './deck/pieces';
import { medalWord, overWords, styleWords } from './deck/names';
import { lineOutWords, tm } from './deck/mech';
import { LANDING_RUN, pieceAsked, scoreSaid } from '../game/reached';
import { finishWaitMs } from '../game/beats';
import { reduced } from './motion';
import { DEST, RACE_WAIT_MS, RANK, voice } from '../game/voice';

/** Round 11 (clear3): the set pieces whose order names a thing that comes into sight only as the piece starts (a race's
 *  machine, a bridge that falls): their card waits for its first beat. */
const TELL_VERBS: ReadonlySet<string> = new Set(['race', 'collapse']);

/** Round 11 (clear3): the score stays up from the finish to the results: the finish's wait and 1 s more, round 11's
 *  margin. (Round 12, the main lane at q1's merge, DECISIONS 465: the wait is b1's finishWaitMs, 3 s, or 4.5 s for a close
 *  finish's beat, which reduced motion does not play.) */
const FINISH_SCORE_MARGIN_MS = 1000;

/** Round 12 (q1): your own fall or save on the line, right of way with the Voice (game/voice.ts). While it stands no
 *  rider's name comes up (the second critic met "Pip Thistle" drawn on its own crashing sled), and one standing goes. */
const FALL_TAG = { rank: RANK.fall, right: true, wait: 600, dest: DEST.results, hush: 'name' };
/** Round 12 (q1): a friend's challenge beaten ("BEAT Mila's 640 M") is a race's result: it waits out a 1.5 s gap, and if
 *  it never has the top the results say it. */
const FRIEND_TAG = { rank: RANK.raceWord, wait: RACE_WAIT_MS, dest: DEST.results };
/** Round 12 (q1): "1 km" and "Survived Tumbler's Gate", from run 3 in quiet moments (game/voice.ts arrived). */
const KM_TAG = { rank: RANK.world, sys: 'world' as const, wait: 500, dest: DEST.none };
const SURVIVED_TAG = { rank: RANK.world, sys: 'world' as const, wait: 500, dest: DEST.detailsRun };
/** A finale said on the line (a stamp, "Yeti hop +1,500", or a callout, "Dodged the yeti"): a landing line's rank and
 *  wait, as an untagged line's (fx.ts lineTag), dropped to its row in Details' Your Run (DECISIONS 467). */
const FINALE_TAG = { rank: RANK.landing, wait: 400, dest: DEST.detailsRun };
/** Round 12 (q2): a clear named by what it jumped ("Jumped a log"), the first of its kind a run, with no chip to ride: over
 *  the landing's word in the same landing (which goes to the combo), under anything a race or a set piece says. With the
 *  live combo's chip, which its points went into, it rides the chip's line instead (Hud.chipSay, decision 7 at the
 *  critics' recheck; a paid figure standing alone was banked before it, the second recheck's k1). */
export const JUMP_TAG = { rank: RANK.jump, wait: 600, dest: DEST.combo };

// The beat router: the overlay's half of the beats contract (src/game/beats.ts). The game hands the
// UI every run-time named moment once per frame, in the order the director made them, and this turns
// each one into its callout line, card or HUD state. The list is the director's reused array: nothing
// here keeps it.
//
// Where each beat lands (round 10, D2 and D3):
// - the one callout line (fx.pop, fx.side), four words or fewer: callouts, and the `say` of any beat
//   that has no picture of its own (Whisker, Max drift, 1 km...); passes and being passed ("You passed
//   Old Wren"; the place's arrow and count say how many); race news; duel results ("You left Mila behind");
//   the lead; a perfect landing (fx.stomp); a finale with stamp:true ("Yeti hop +1,500"); a combo paid
//   (fx.cashIn: "Combo +4,296", the score under the time for 2 s) or lost (fx.lost); a fall
//   ("Wipeout", then "2 falls left"). A crash, a lost combo, a broken streak, a sketchy landing or
//   'Flow broken' retires a perfect landing's line still up (fx.retireStamp), so the loss owns its
//   beat. 'In the flow' is its own line from run 11 (fx.flowIn).
// - the flow state on the multiplier chip (hud.flowState), from run 11.
// - the race pill (hud): a race to a line of light keeps its rider on the pill, with how far it has to go.
// - the one card slot (notices), one at a time by priority: a danger, a set piece (its card, its chip,
//   its result), an event's finale, a legend and the finish; a race starting (a rider named at the
//   start, a race to a line of light); a stage line's split. Missions, rewards and unlocks wait for
//   the results. From the crash to the results the slot is the pack's: only a finale or an event's
//   warning still goes up.
// Muted passes show nothing at all.

/** Beats that draw their own picture: a `say` on them would print the same moment twice. */
const OWN_PICTURE = new Set<Beat['type']>(['charmGate', 'showdown', 'callout', 'stomp', 'bank', 'comboLost', 'pass', 'passedBy', 'lead', 'raceNews', 'duel', 'raceCall', 'grudgeSettled', 'finale', 'missionPop', 'unlockPop', 'streakBroken', 'bestComboPace', 'newBest', 'friendBeaten']);

/** A duel lost and its "pulled away" news arrive together: the news is the same line, shown once. */
const SAME_LINE_MS = 500;

/** Round 11 (first2): a race to a line of light's result on the side line tells its own story (Fx.side's key). */
const LIGHT_KEY = '\u0000light';

/** Race news names your own best "Your best", never your name (contract C7). */
function newsText(b: Extract<Beat, { type: 'raceNews' }>): string {
  const t = b.text.trim();
  const name = b.ghost.name;
  if (b.ghost.kind !== 'you' || name === '' || !t.startsWith(name)) return t;
  const rest = t.slice(name.length);
  return rest === '' || rest[0] === ' ' || rest[0] === "'" ? `${tr('hud.pill.best')}${rest}` : t;
}

/** Round 11 (first2): a race to a line of light said with less than this left to it (m), as a start held for the run's
 *  first gate can be, has no card: its line under the pill counts it down, and its result says it. */
const LIGHT_CARD_MIN_M = 100;
/** Round 11 (clear5): a race's rider less than this far ahead of you at its start (m, the pill's "side by side") is held
 *  off: its card says "Stay ahead of Juno". */
const RACE_LEVEL_M = 1.5;
/** Round 11 (clear5): how long (ms) after a stage card whose split put you ahead of a rider that rider's pass on you is
 *  not said: the card's two seconds and a little. */
const SPLIT_HOLD_MS = 2500;
/** Round 11 (clear5): how long (ms) after a race to the pillars is decided a duel with its rider says nothing. */
const RACE_AFTER_MS = 10000;
/** Round 11 (clear5): how long (ms) after "Juno passed you" her "Juno pulled ahead" says nothing: one overtake, said once. */
const PASSED_NEWS_MS = 5000;

/** Round 11: how long a ghost's gift waits for its pass before it says itself (the pass comes a few ticks after it). */
const GIFT_WAIT_MS = 600;

/**
 * Round 11 (clear4): a crash's burst. From a save or a fall, for BURST_MS (each new one in it starts it again), the line
 * says fewer things, the worst news kept: the saves, the wipeouts, the falls, a combo lost, a combo of BURST_BANK_MIN or
 * more and the first rider past you. A smaller combo pays to the score alone; the kilometres, the landings, the close
 * calls, "Survived", the news of others and the later riders past you are left to the HUD (the place says them). Three
 * crashes in 5 s of run 1 said about nine lines in 6 s.
 */
const BURST_MS = 3500;
const BURST_BANK_MIN = 1500;

/** A beat this many ticks before the latest seen is a new run's (2 s at the sim's 60 Hz; a frame's beats differ by a few). */
const NEW_RUN_TICKS = 120;

export class BeatRouter {
  /** The ghost whose duel was just lost, and when: its "pulled away" news is the same line. */
  private lostDuel = { id: -1, at: -1e9 };
  /** The set piece being ridden (its card's name), and whether its verb's result has been shown. (Round 11, first2:
   *  quiet, one not asked on this run, game/reached.ts pieceAsked: nothing of it is said.) */
  /** The set piece being ridden. Round 11 (clear3): `held`, its order waiting for the thing it names to be in sight;
   *  `missed`, a gate missed, after which its count (the sim's, from 0 again) is not said. Round 12 (q4): `n`, the count
   *  its chip says, so a miss that leaves it standing is not said (momentcopy.ts missSaid). */
  private mq: { key: string; name: string; decided: boolean; quiet: boolean; held?: string; missed?: boolean; n?: number } | null = null;
  /**
   * The riders passed this run and not passed back (ids), so a start-line call never names a rider already behind you
   * ("Catch Old Wren" with Old Wren 11 m back, after the start-line jostle). A run's ticks start again from 0: a beat
   * well before the latest seen is a new run's, and the set starts again.
   */
  private behind = new Set<number>();
  private tickSeen = -1;
  /**
   * Round 11: a ghost's gift waiting for its pass (its 'steal' beat with gift comes a few ticks before the pass's own,
   * which waits for the rider to be 0.8 m past). The pass's line then says the gift in its place ("Light from Mila"):
   * both are the one moment, and a minor line would only stay out under the race word. A pass that never comes (muted,
   * or none called) leaves the gift to say itself after GIFT_WAIT_MS.
   */
  private gift: { id: number; name: string; shown: string; who: string | undefined; at: number; timer: number } | null = null;
  /** Round 11 (first2): the rider a race to a line of light is on with (-1 none): a duel with it says nothing of its own. */
  private raceId = -1;
  /** Round 12 (q2, the critics' recheck v3): the names a jump has shown this run ("Jumped a pine"), marked once on the
   *  screen; by its words, not its kind, as two kinds may share a name (pine, charpine: the second recheck's k5). */
  private readonly overShown = new Set<string>();
  /** Round 11 (clear4): a crash's burst runs to here (performance.now()); a rider past you has been said in it. */
  private burstUntil = -1e9;
  private burstBy = false;
  /** Round 11 (clear5): a stage card's split that put you ahead of a rider, and when (performance.now()): that rider
   *  passing you while the card is up is not said on the line. */
  private splitBy: { name: string; at: number } | null = null;
  /** Round 11 (clear5): the rider of the race to the pillars last decided, and when (performance.now()). */
  private raceDone = { id: -1, at: -1e9 };
  /** The rider last said passing you, and when (performance.now()). */
  private passedBy = { id: -1, at: -1e9 };
  /** Round 11 (clear5): the lamplit line whose card went up (its index, -1 none): its end is said even with no lamp. */
  private lineCard = -1;

  /** Round 11 (clear4): a save or a fall starts a burst (or starts the one running again). */
  private burst(): void {
    const now = performance.now();
    if (now >= this.burstUntil) this.burstBy = false;
    this.burstUntil = now + BURST_MS;
  }

  constructor(
    private readonly hud: Hud,
    private readonly fx: Fx,
    private readonly notices: Notices,
  ) {}

  handle(list: readonly Beat[]): void {
    for (const b of list) {
      if (b.tick + NEW_RUN_TICKS < this.tickSeen) {
        this.behind.clear();
        this.overShown.clear();
        this.raceId = -1;
        this.burstUntil = -1e9;
        this.splitBy = null;
        this.lineCard = -1;
        this.raceDone.id = -1;
        this.passedBy.id = -1;
        // (Round 11: a gift still waiting for its pass was the last run's.)
        this.dropGift();
        this.tickSeen = b.tick;
      } else this.tickSeen = Math.max(this.tickSeen, b.tick);
      switch (b.type) {
        case 'charmGate':
          // Round 8: the offers line may take two lines on a phone; the take is said as any callout is. (Round 11, teach1:
          // the director no longer says the offers: the arches wear them as tags.)
          // (Round 11, clear5, DECISIONS 441: the take holds its whole life, fx.take: a race word stepped back by it came
          // back 0.6 s later over it, and passes held the line until a take was never said.)
          if (b.say) {
            if (b.phase === 'near') this.fx.gate(b.say.label);
            else this.fx.take(b.say.label);
          }
          break;
        case 'showdown':
          this.showdown(b);
          break;
        case 'callout':
          // Round 11 (teach1): a ward's line never loses the slot (fx.ward); the save's first is its card, said once.
          // (Round 11, first2: a charm's save on the same line, never a card.)
          // (Round 12, q4: either save leaves the sled slower: the next step down says so, Hud.slowedNow.)
          if (b.source === 'charmWard' || b.source === 'ward') this.hud.slowedNow?.();
          if (b.source === 'charmWard') {
            this.burst();
            this.fx.ward(b.say.label);
            this.hud.say(b.say.label);
            break;
          }
          if (b.source === 'ward') {
            this.burst();
            if (!this.notices.hasFirst('ward')) {
              this.fx.ward(b.say.label);
              // (The callout layer is hidden from readers: the save is said politely, as a lead is.)
              this.hud.say(b.say.label);
            }
            break;
          }
          // A sketchy landing is a loss of the landing: a PERFECT LANDING stamp still up retires first.
          if (b.source === 'sketchy') this.fx.retireStamp();
          // (Round 11, clear4: in a crash's burst, a landing's or a close call's line is left out.)
          if (this.inBurst()) break;
          // (Round 11, clear3: no style word before its time. A wake and a drift wait for their lessons, the points still
          // counted; and before run 3, when landings are named, a clean landing is "Landed", a step under "Good landing".)
          // (A wake's boost waits with the wake: "Wake boost" on run 1 named a thing never shown.)
          if (((b.source === 'draft' || b.source === 'slingshot') && this.hud.wakeTaught === false) || (b.source === 'drift' && this.hud.driftTaught === false)) break;
          if (b.source === 'clean' && this.hud.runNo < LANDING_RUN) {
            this.say({ ...b.say, label: tr('hud.call.landed') });
            break;
          }
          // (Round 12, q2: a clear named by what it jumped, the first kind of its flight not yet shown this run, marked
          // once it is on the screen (the critics' recheck v3). Decision 7 at the recheck: no wait of its own; it rides
          // what the landing already brings, the live combo's chip, on the chip's line, its points in the chip's figure:
          // one thing, named. A paid figure standing as it lands was banked before it, without its points (the second
          // recheck's k1): then, as with no chip, it is the landing's line with its points, over the landing's word. A
          // flight whose kinds were all said is "Jumped over it", as any clear.)
          if (b.over !== undefined) {
            const kind = b.over.find((k) => {
              const w = overWords(k);
              return w !== null && !this.overShown.has(w);
            });
            const words = kind !== undefined ? overWords(kind) : null;
            if (kind === undefined || words === null) {
              this.say({ ...b.say, label: styleWords('cleared') });
              break;
            }
            const shown = (): void => {
              this.overShown.add(words);
            };
            const points = b.say.points;
            const line = (): void => this.fx.as({ ...JUMP_TAG, shown }).pop(words, points, 'normal');
            if (this.hud.chipNear) this.hud.chipSay(words, shown, line);
            else line();
            break;
          }
          this.say(b.say);
          break;
        case 'stomp':
          // The stamp heads its beat (decision 52): its title, its lead parts ("2 IN A ROW" or
          // "PERFECT +250"), then the tricks this landing already put in the slot.
          // (A yeti hop is its own line, its title and its points.)
          if (b.yetiHop) this.fx.stamp(b.title, b.lead);
          else this.fx.stomp(b.title, b.lead, b.streak);
          break;
        case 'streakBroken':
          // The loss owns its beat: the streak's line retires before the line says so.
          this.fx.retireStamp();
          this.say({ label: tr('hud.call.streakBroken'), points: 0, tone: 'lost' });
          break;
        case 'bank':
          // "Combo +4,296" on the line; the score shows under the time for 2 s. (Round 11, teach1: the save's first paid
          // combo is its card instead, "Combo +4,296 / Moves fill your lantern".)
          // (Round 11, clear3: and before the combo is taught, only the score: "Combo +840" came 20 s before the card that
          // says what a combo is.)
          // (Round 11, clear4: and in a crash's burst a small one: the worst news has the line.)
          // (Round 12, q1: whichever, the chip leaves holding what it paid, DECISIONS 462: Fx.cashIn's line carries it under.)
          if (this.notices.hasFirst('combo') || this.hud.comboTaught === false || (this.inBurst() && b.points < BURST_BANK_MIN)) {
            // (The combo's card is its paid line: from run 11 the score rides it, and the chip, as they ride the line. Seen
            // on run 11 of a save that had not met the card: the score was refused beside the card and the chip.)
            const host = voice.on && this.notices.hasFirst('combo') ? COMBO_CARD : undefined;
            this.hud.showScore(false, undefined, host, true);
            // (Round 12, q4, the critic's M6: the card says the first pay's figure; a later pay under it keeps its chip.)
            this.hud.paid?.(b.points, host, host === undefined || this.notices.comboCardSays(b.points));
          } else this.fx.cashIn(b);
          // The combo is over: its flow goes with it (the next combo earns its own 'In the flow').
          this.hud.flowState('off');
          break;
        case 'crash':
          // (Round 11: a gift waiting for its pass goes with the run.)
          this.dropGift();
          // No picture of its own here (the world stages it), but a stamp still up retires at once, and
          // a mission, unlock or grudge toast hands the race row back for the pack riding past the
          // wreck (and none goes up over it until the results).
          this.fx.retireStamp();
          this.notices.yieldToCrash();
          this.hud.flowState('off');
          break;
        case 'flow':
          if (b.phase === 'in') {
            // Its own line, and the ring and "Flow" tag on the multiplier chip until the flow goes out.
            this.fx.flowIn(b.say?.label ?? tr('hud.call.flow'));
            this.hud.flowState('on');
            break;
          }
          // 'Flow broken' is a loss line (a sketchy landing's, in place of its 'Sketchy', or a bump's):
          // a stamp still up retires first. A wordless snuff leaves that to the crash or the streak.
          if (b.say) this.fx.retireStamp();
          this.hud.flowState('snuff');
          if (b.say && !this.inBurst()) this.say(b.say);
          break;
        case 'comboLost':
          // fx.lost retires any stamp too, then cracks the figure (or prints the line). (Round 11, clear3: not before the
          // combo is taught: its figure just goes.)
          if (this.hud.comboTaught !== false) this.fx.lost(b.points, b.stake, b.best, b.crack);
          this.hud.flowState('off');
          break;
        case 'bestComboPace':
          this.say({ label: tr('hud.call.paceBest'), points: 0, tone: 'best' });
          this.hud.paceHit();
          break;
        case 'pass':
          // Behind you now, muted or not: a "Catch" card naming them goes.
          this.behind.add(b.ghost.id);
          this.notices.passed(b.ghost.name);
          if (b.muted) break;
          // "You passed Mika" on the callout line; the place's arrow and count say how many.
          // (Round 11, clear4: and the place steps on the line's frame, with no settle: "Old Wren passed you" stood 0.2 s
          // beside the place it had not yet taken.)
          this.hud.rankNow();
          this.hud.flashPass(b.ghost.name, b.ghost.kind, true, b.text, b.word);
          // (Round 11: a gift from this ghost just now: its pass's line says the light, in place.)
          if (this.gift && this.gift.id === b.ghost.id) this.sayGift();
          break;
        case 'steal': {
          // (Round 11, first2: with no lantern on the HUD yet, the light has nothing to point at: the pass says itself.
          // "Light from Juno Vale" was run 1's first callout, before any lantern.)
          if (!this.hud.lanternShown) break;
          // (Round 11, clear5: nor before the gift's tip has shown: "Light from avalanche29" in run 2 with "Pass close for
          // light" never met, and a reader asked "what light?". The light still fills the lantern.)
          if (this.hud.giftTaught === false) break;
          // Round 11: a ghost's gift waits a moment for its pass (above). (Round 11, first2: a wisp taken on a run without
          // the new rules, a round 10 record replayed, is the same light from the same ghost and is said the same way:
          // "Light stolen" was round 8's word for it.)
          if (this.gift) this.sayGift();
          const shown = b.ghost.kind === 'you' ? tm('gift.fromBest') : tm('gift.from', { name: b.ghost.name });
          this.gift = { id: b.ghost.id, name: b.ghost.name, shown, who: b.ghost.kind === 'you' ? undefined : b.ghost.name, at: performance.now(), timer: window.setTimeout(() => this.sayGift(), GIFT_WAIT_MS) };
          break;
        }
        case 'passedBy':
          this.behind.delete(b.ghost.id);
          if (b.muted) break;
          // A ghost riding past your wreck: the standings crossed before the director's wreck pass, so
          // the place steps now, on the line's frame, with no settle (one picture, never two). (Round 11, clear4: and any
          // pass said, the sim's pass and the standings crossing on one tick.)
          this.hud.rankNow();
          // (Round 12, q1: a rider past your wreck steps the calm place without its hold; any other pass waits it.)
          if (b.wreck === true) this.hud.wreckNow?.();
          // (Round 11, clear4: in a crash's burst only the first rider past you is said; the place says the rest.)
          if (this.inBurst()) {
            if (this.burstBy) break;
            this.burstBy = true;
          }
          // (Round 11, clear5: nor the rider the stage card has just put you ahead of: "0.1 s ahead of Old Wren" on the
          // card, "Old Wren passed you" under it 0.9 s later, read as the game contradicting itself. The place says it.)
          if (this.splitBy?.name === b.ghost.name && performance.now() - this.splitBy.at < SPLIT_HOLD_MS) break;
          this.hud.flashPass(b.ghost.name, b.ghost.kind, false);
          this.passedBy.id = b.ghost.id;
          this.passedBy.at = performance.now();
          break;
        case 'lead':
          this.hud.lead();
          break;
        case 'raceNews':
          // (Round 11, clear4: not in a crash's burst.)
          if (!this.inBurst()) this.news(b);
          break;
        case 'duel':
          this.duel(b);
          break;
        case 'raceCall': {
          // A race starting: the rider named at the start, on a small card ("Catch Old Wren"). Never a rider already
          // behind you; the card goes if you pass them while it is up or waiting.
          if (this.behind.has(b.ghost.id)) {
            // (Round 12, q2, the critics' recheck v12: a call that was the goal's card, for a rider already passed: logged
            // as a drop to the results, never a silent one.)
            if (b.goal) voice.dropped({ id: 'goal', words: tr('card.goal.rider', { name: b.ghost.name }), dest: DEST.results }, 'arrival');
            break;
          }
          const name = b.ghost.kind === 'you' ? tr('hud.pill.best') : b.ghost.name;
          // (Round 12, q2, R1: a call naming the run's goal is the goal's card: "Beat Bram Oakhollow" over the time to beat.)
          if (b.goal) {
            const title = b.ghost.kind === 'you' ? tr('card.goal.best') : tr('card.goal.rider', { name });
            const sub = b.goal.time === null ? undefined : b.goal.old ? tr('card.goal.bestOld', { time: clock(b.goal.time) }) : clock(b.goal.time);
            this.notices.race(title, b.ghost.kind, sub, b.ghost.name, true);
            this.hud.say(sub ? `${title}: ${sub}.` : `${title}.`);
            break;
          }
          this.notices.race(tr('card.race.catch', { name }), b.ghost.kind, undefined, b.ghost.name);
          this.hud.say(b.sr.trim() || tr('card.race.catch', { name }));
          break;
        }
        case 'goal': {
          // (Round 12, q2, R1: the run's goal, once, a card after the call's: what to beat over what it takes.)
          const w = goalCard(b.goal);
          if (!w) break;
          this.notices.race(w.title, b.kind, w.sub ?? undefined, w.chase, true);
          this.hud.say(w.sub ? `${w.title}: ${w.sub}.` : `${w.title}.`);
          break;
        }
        case 'grudgeSettled':
          // Its reward waits for the results; on the line, the race's side of it, in its pass's place.
          this.grudge(b);
          break;
        case 'newBest': {
          // (Round 12, q1: not in the first ten runs, reached.ts SCORE_RUN, unless a points Trial or a score mission is in
          // force: the score it names is hidden there, and the results' verdict says it.)
          if (!scoreSaid(this.hud.runNo, voice.points)) break;
          // The run's goal markers are spoken too: the callout layer is hidden from screen readers.
          const s = { label: tr('hud.call.newBest'), points: 0, tone: 'best' as const };
          this.say(s);
          this.hud.say(s.label);
          this.hud.showScore(true);
          break;
        }
        case 'friendBeaten': {
          const s = b.say ?? { label: tr('say.friendBeaten', { name: b.name, figure: `${fmt(b.distance)}${NBSP}m` }), points: 0, tone: 'big' };
          // The friend's handle keeps its own case on the line, possessive and all ("BEAT Mila’s 640 M").
          const poss = `${b.name}’s`;
          this.fx.as?.(FRIEND_TAG);
          this.fx.pop(s.label, s.points, s.tone, s.label.includes(poss) ? poss : b.name);
          this.hud.say(s.label);
          break;
        }
        case 'finale':
          this.finale(b);
          break;
        case 'tumble': {
          // Down in the snow: a perfect landing's line still up retires (the loss owns its beat), then "Wipeout"; back
          // up, how many falls are left (the get-up pips said it before). A free fall costs none, so says no more.
          const falls = tr('hud.call.falls', { n: Math.max(0, b.left) });
          if (b.phase === 'end') {
            // (Round 11, clear3: not over its first-time card, which says the count with what it means.)
            if (!b.free && !this.notices.hasFirst('falls')) {
              this.fx.as?.(FALL_TAG);
              this.say({ label: falls, points: 0, tone: 'normal' });
            }
            break;
          }
          this.burst();
          this.fx.retireStamp();
          this.hud.flowState('off');
          // (Round 11, first2: with the lantern on the HUD and no cell lit, the fall says why the lantern did not take it,
          // and its empty cells flicker: a ward two seconds before had spent the light, and read as the lantern lying.)
          // (Round 11, clear3: and with a cell lit under Comet's Tail, that its trade is why: "Comet’s Tail: no saves".)
          const empty = this.hud.lanternEmpty;
          // (Round 12, q2: over a part-filled cell, "no cell full": "not lit" over a cell half gold read as the lantern lying.)
          const w = tr(b.noSave ? 'hud.call.wipeoutComet' : empty ? (this.hud.lanternPart ? 'hud.call.wipeoutPart' : 'hud.call.wipeoutEmpty') : 'hud.call.wipeout');
          if (empty) this.hud.lanternSpent();
          // (A save's first run: the snow says it. The card at the get-up says what a fall costs.)
          if (this.hud.runNo !== 1) {
            this.fx.as?.(FALL_TAG);
            this.say({ label: w, points: 0, tone: 'lost' });
          }
          this.hud.say(b.free ? w : `${w}. ${falls}`);
          break;
        }
        case 'marquee': {
          if (b.phase === 'enter') {
            const quiet = !pieceAsked(b.verb, this.hud.runNo);
            // (Round 11, clear3: a race's and a falling bridge's order waits for its first beat, when the machine is moving or
            // the bridge is underfoot: "Catch both cars" came 3 s before either was in sight.)
            const held = !quiet && TELL_VERBS.has(b.verb) ? b.line : undefined;
            this.mq = { key: b.key, name: b.name, decided: false, quiet, held };
            if (!quiet && held === undefined) this.notices.marquee(b.name, b.line, null, false);
          } else {
            // Its verb's result has had its card: a clean sweep of its lights is said under the combo.
            const decided = this.mq?.key === b.key && this.mq.decided;
            const quiet = this.mq?.key === b.key && this.mq.quiet;
            this.mq = null;
            if (quiet) break;
            if (decided) {
              if (b.clean && b.total > 0 && b.took >= b.total) this.hud.say(tp('chip.out.allClean', { name: b.name }));
            } else if (b.total > 0 || !b.clean) {
              const lit = b.total > 0 ? tp('chip.out.lights', { n: b.took, of: b.total }) : '';
              this.notices.marquee(b.name, '', b.clean ? (lit ? tp('chip.out.litClean', { lit }) : tp('chip.out.clean')) : lit || tp('chip.out.ridden'), b.clean);
            }
          }
          break;
        }
        case 'lamplit':
          this.lamplit(b);
          break;
        case 'legend':
          // A legend is announced once, as it comes up: its name and its line on the band's rarest card.
          // What it does after is for the eye (and, for a ribbon, the lantern's own fill says the rest).
          if (b.phase === 'warn') this.notices.legend(b.name, b.line);
          break;
        case 'moment': {
          // The set piece's verb as it plays: its card becomes a chip that counts, then says the result.
          const mq = this.mq;
          if (!mq || mq.key !== b.key || mq.quiet) break;
          if (mq.held !== undefined && b.phase !== 'won' && b.phase !== 'lost') {
            // (Its order, now the thing it names is in sight; its start chip says no more than the order.)
            this.notices.marquee(mq.name, mq.held, null, false);
            mq.held = undefined;
            if (b.phase === 'start') break;
          }
          mq.held = undefined;
          // (Round 11, clear3: after a gate missed the sim counts from 0 again; "Gate 1 of 7" after "Gate 5 of 7" read as
          // the count going back. The miss stands until the result.)
          // (Round 12, q4: a miss is said once. "Missed a ring", then "No ring flown" a second on, was the one loss said
          // twice: a miss that only says so, its count standing, is told by its note and the ring, and the result says
          // how far short. A miss that says why, or why the count went back, is said as before: momentcopy.ts missSaid.)
          if (b.phase === 'miss' && !missSaid(b.verb, b.n, mq.n ?? 0)) break;
          if (b.verb === 'gates' && b.phase === 'miss') mq.missed = true;
          else if (b.verb === 'gates' && b.phase === 'step' && mq.missed) break;
          if (b.phase === 'start' || b.phase === 'step' || b.phase === 'miss') mq.n = b.n;
          // (Round 12, q2: a decision on a window run carries what it paid. The lantern is named only when a cell lit, a
          // part credit's on a loss too, and from run 2 as before; "Lantern lit" on every win, lit or not, is retired.)
          const paid = momentPaid(b, this.hud.runNo);
          const line = momentLine(b.verb, b.key, b.phase, b.n, b.of, paid);
          if (!line) break;
          if (b.phase === 'won' || b.phase === 'lost') {
            mq.decided = true;
            this.notices.momentDone(mq.name, line, b.phase === 'won');
            this.hud.say(tp('chip.out.said', { name: mq.name, line }));
          } else this.notices.momentLive(mq.name, line);
          break;
        }
        case 'stage': {
          // The last line's moment is the finish, a frame later.
          if (b.last) break;
          // (Round 11, clear4: with the name and the gap's side, so the card colours them apart.)
          const vg = b.vsGhost;
          const ghost = vg ? { text: splitWords(b.seconds, vg.delta, vg.name), kind: vg.kind, name: vg.name, tone: splitGap(b.seconds, vg.delta) === null ? ('level' as const) : vg.delta > 0 ? ('behind' as const) : ('ahead' as const) } : null;
          this.splitBy = vg && ghost?.tone === 'ahead' ? { name: vg.name, at: performance.now() } : null;
          const best = b.vsBest === null ? null : splitWords(b.seconds, b.vsBest, tr('say.yourBest'));
          this.notices.stageLine(b.name, clock(b.seconds), ghost, best, tr('card.stage.k', { n: b.index + 1 }));
          break;
        }
        case 'finish': {
          // (Round 12, the main lane: the results open after b1's wait, longer for a close finish's beat; the card, the
          // finish's points and the score hold to it. The beat's `close` is set under reduced motion too, for the sound.)
          const wait = finishWaitMs(!!b.close && !reduced());
          this.dropGift();
          this.fx.retireStamp();
          // (The banner band is a polite live region: this says itself.)
          this.notices.finish(clock(b.seconds), b.rank, b.of, wait, closeOf(b, performance.now(), reduced()));
          // (Round 11, clear3: and its points, with the score shown to the run's total until the results: the HUD's last
          // score was 12,000 to 17,000 short of the results', the finish's bonus never said.)
          // (Round 12, q1: not in the first ten runs, reached.ts SCORE_RUN, unless a points Trial or a score mission is in
          // force: the results say the points.)
          if (!scoreSaid(this.hud.runNo, voice.points)) break;
          // (Round 12, q1: under the finish's card, riding with it: alone it lost the top to the card, every time.)
          // (Its own tag always, joined to the finish card by the card's one id whether it has asked yet or not: the critics'
          // recheck n17, n19. It waits for the card up to the results.)
          if (b.bonus > 0) {
            this.fx.as?.({ rank: RANK.fall, right: true, wait, dest: DEST.results, joins: FINISH_CARD });
            this.fx.pop(tr('say.finish'), b.bonus, 'big');
          }
          // (The score rides the card too, uncounted, its figure the run's with the bonus in: DECISIONS 462.)
          this.hud.showScore(false, wait + FINISH_SCORE_MARGIN_MS, voice.on ? FINISH_CARD : undefined);
          // (Round 11, clear4: and holds it there, the bonus in: the coast past the line counted on under the card.)
          this.hud.holdScore(wait + FINISH_SCORE_MARGIN_MS);
          break;
        }
        case 'missionPop':
        case 'unlockPop':
          // Missions and unlocks wait for the results, which say them.
          break;
        default:
          // (Round 11, clear4: in a crash's burst the kilometres and "Survived" are left out: "Survived Tumbler's Gate" came
          // just after a crash there.)
          if (b.say && !OWN_PICTURE.has(b.type) && !this.inBurst()) {
            if (b.type === 'km') this.fx.as?.(KM_TAG);
            else if (b.type === 'graveyard') this.fx.as?.(SURVIVED_TAG);
            this.say(b.say);
          }
          break;
      }
    }
  }

  /** Round 11 (clear4): a crash's burst is running. */
  private inBurst(): boolean {
    // (Round 12, q1: with the Voice on, what a fall's moment leaves out is its rank's to say: the fall holds the top and
    // the rest wait their time or are dropped to their places.)
    return !voice.on && performance.now() < this.burstUntil;
  }

  private say(s: Say): void {
    this.fx.pop(s.label, s.points, s.tone);
  }

  /** Round 11: a gift waiting for its pass goes unsaid (a new run, or the run is over: Fx clears with the HUD). */
  dropGift(): void {
    if (this.gift) window.clearTimeout(this.gift.timer);
    this.gift = null;
  }

  /** Round 11: the gift said, once, as a race word about its ghost (it replaces that ghost's pass line in place). */
  private sayGift(): void {
    const g = this.gift;
    if (!g) return;
    this.gift = null;
    window.clearTimeout(g.timer);
    this.fx.side({ text: g.shown, tone: 'big', key: g.name, name: g.who });
    this.hud.say(g.shown);
  }

  /**
   * Round 11: a lamplit line on the one card slot, as a set piece's card goes: its name and its rule as it comes into
   * sight, then the chip counting its lamps, then its result, a break named by what put it out. A line passed by with
   * no lamp taken says nothing more, unless its card went up. (A lit line also says itself once on the callout line,
   * with its points.)
   */
  private lamplit(b: Extract<Beat, { type: 'lamplit' }>): void {
    const name = tm('line.card.name');
    if (b.phase === 'near') {
      this.lineCard = b.line;
      this.notices.marquee(name, tm('line.card.rule'), null, false);
    } else if (b.phase === 'lamp') {
      // (The fifth lamp's tick is the line's lit one: its result says it.)
      if (b.n < b.of) this.notices.momentLive(name, tm('line.chip.count', { n: b.n, of: b.of }));
    } else if (b.phase === 'lit') {
      this.notices.momentDone(name, tm('line.chip.lit'), true);
      this.hud.say(tm('line.said.lit'));
    } else if (b.n > 0 || b.line === this.lineCard) {
      // (Round 11, clear5: a line whose card asked "Clean, no boost" says why it stayed dark, with no lamp taken too:
      // "Boosted: line dark". The touch sheet's reader saw a line count nothing after a boost and could not say why.)
      const w = lineOutWords(b.why ?? 'miss');
      this.notices.momentDone(name, w, false);
      this.hud.say(tm('line.said.out', { why: w }));
    }
  }

  /**
   * Race news on the callout line. A duel lost already said "Mila pulled away" from the same beat, so its news says
   * nothing more. The unlock tease ("1 more ghost opens Frostfang") is a reward to come: the results say it.
   */
  private news(b: Extract<Beat, { type: 'raceNews' }>): void {
    if (b.news === 'pulledAway' && b.ghost.id === this.lostDuel.id && performance.now() - this.lostDuel.at < SAME_LINE_MS) return;
    // (Round 11, first2: the duel lost with the rider a race to a line of light is on with was kept quiet; so is its news.)
    if (b.news === 'pulledAway' && b.ghost.id === this.raceId) return;
    if (b.news === 'unlockTease') return;
    // (Round 11, clear5: nor just after the same rider was said passing you: "thabo.swoosh passed you", then "thabo.swoosh
    // pulled ahead" 1.5 s later, read as two overtakes. The pill counts the gap.)
    if (b.news === 'pulledAway' && this.justPassedBy(b.ghost.id)) return;
    // (Round 12, q1: race news is the line's one rider rule: of the pill's rider it is a race word, waiting out a 1.5 s gap,
    // and its fact is the pill's; of any other rider, news (rank 33, under the pill), the first thing dropped.)
    // (News with no words asks nothing: its tag would ride the next line, the critics' recheck n33.)
    const text = newsText(b);
    if (text === '') return;
    // (A rider brought in beside you at a stage line is who you race next: said as a race word whoever the pill has.)
    const mine = b.news === 'joined' || (b.ghost.name !== '' && b.ghost.name === this.hud.pillName);
    this.fx.as?.(mine ? { rank: RANK.raceWord, sys: 'race', wait: RACE_WAIT_MS, dest: DEST.pill } : { rank: RANK.news, sys: 'race', wait: 1000, dest: DEST.none });
    this.hud.news(b.ghost.name, b.ghost.kind, text);
  }

  private justPassedBy(id: number): boolean {
    return id === this.passedBy.id && performance.now() - this.passedBy.at < PASSED_NEWS_MS;
  }

  /**
   * A race to a line of light (the showdown): it starts as a race card ("Beat Juno in 300 m") and the pill keeps its
   * rider with how far it has to go; it ends as a line ("First to the banner +1,000", "Juno got there first").
   */
  private showdown(b: Extract<Beat, { type: 'showdown' }>): void {
    const name = b.ghost.kind === 'you' ? tr('hud.pill.best') : b.ghost.name;
    if (b.phase === 'start') {
      this.raceId = b.ghost.id;
      const z = this.hud.distanceNow;
      // (Round 11, first2: down to the 10 m, never more than the line under the pill says: "in 110 m" after "in 100 m".)
      const left = Math.max(10, Math.floor((b.markerZ - z) / 10) * 10);
      this.hud.raceStart(b.ghost.name, b.markerZ, z);
      // (Your own best mid-line is "your best": "Beat Your best in 120 m" read as a name.)
      const called = b.ghost.kind === 'you' ? tr('say.yourBest') : callName(b.ghost.name, b.ghost.kind);
      // (Round 11, clear5: a race starts level, its rider within 3 m for 2 s: one not ahead of you by more than the pill's
      // "side by side" is to be held off, "Stay ahead of Juno". "Beat Juno in 300 m" came up as you passed her.)
      const stay = b.ahead !== undefined && b.ahead < RACE_LEVEL_M;
      if (left >= LIGHT_CARD_MIN_M) this.notices.race(stay ? tr('card.race.stay', { name: called }) : tr('card.race.beat', { name: called, m: `${left}${NBSP}m` }), b.ghost.kind, tr('card.race.line'));
      this.hud.say(stay ? tr('card.race.stay', { name: b.ghost.kind === 'you' ? tr('say.yourBest') : name }) : tr('card.race.beat', { name: b.ghost.kind === 'you' ? tr('say.yourBest') : name, m: tr('say.metres', { n: left }) }));
      return;
    }
    this.hud.raceEnd();
    this.raceDone.id = this.raceId;
    this.raceDone.at = performance.now();
    this.raceId = -1;
    // (Round 11, first2: its own words, never the finish's: won, "You got there first", as a race word, since its points'
    // line, "First to the banner +1,000", folds into a running combo's figure and a reader met the win in silence; lost,
    // who got there.)
    if (b.phase === 'won') {
      const w = tr('hud.call.lightWon');
      this.fx.side({ text: w, tone: 'big', key: LIGHT_KEY });
      this.hud.say(w);
      return;
    }
    const t = tr('hud.call.lightLost', { name });
    // (Its own key: a pass of the same rider in the same moment waits behind it rather than replacing it.)
    this.fx.side({ text: t, tone: 'normal', key: LIGHT_KEY, name });
    this.hud.say(t);
  }

  /**
   * Round 11 (first2): the grudge settled, said as the moment that settled it, in its pass's place: beaten to the line
   * is the finish ("You beat Mila"); a duel's result is the duel's words; a wipeout behind you is that news; any other is
   * a pass. (A still of run 1 read "You beat Juno Vale" twice and then "Juno Vale beat you", the race still on.)
   */
  private grudge(b: Extract<Beat, { type: 'grudgeSettled' }>): void {
    const g = b.ghost;
    const sub = b.say?.label ?? '';
    if (sub !== '' && sub === tr('say.wipedBehind')) {
      this.hud.news(g.name, g.kind, tr('say.wipeoutBehind', { name: g.kind === 'you' ? tr('hud.pill.best') : g.name }));
      return;
    }
    const word = sub === tr('say.beatenToLine') ? 'lineWon' : sub === tr('say.wonRace') ? 'duelWon' : sub === tr('say.heldOff') ? 'heldOff' : 'passed';
    this.hud.flashPass(g.name, g.kind, true, '', word);
  }

  /** Duel phases: the open duel shows in the pill itself (the model's duel flag); its result is a line. */
  private duel(b: Extract<Beat, { type: 'duel' }>): void {
    const g = b.ghost;
    // (Round 11, first2: a race to a line of light with this rider is on; its result is the one to say. "You left Juno
    // behind" and then "Juno got there first" read as the race said won and then lost.)
    // (Round 11, clear5: and for RACE_AFTER_MS after it is decided: "You got there first", then "Old Wren passed you", then
    // "You held off Old Wren" and the place stepping down 0.1 s later; the race's result stands.)
    const after = g.id === this.raceDone.id && performance.now() - this.raceDone.at < RACE_AFTER_MS;
    if ((g.id === this.raceId || after) && b.phase !== 'open') {
      // (Its "pulled away" news, said by the same beat, is the same line: kept quiet too.)
      if (b.phase === 'lost') {
        this.lostDuel.id = g.id;
        this.lostDuel.at = performance.now();
      }
      return;
    }
    switch (b.phase) {
      case 'open':
        this.hud.say(tr('say.raceWith', { name: g.kind === 'you' ? tr('say.yourBest') : g.name }));
        break;
      case 'won':
        this.hud.flashPass(g.name, g.kind, true, tr('say.wonRace'), 'duelWon');
        break;
      case 'heldOff':
        this.hud.flashPass(g.name, g.kind, true, tr('say.heldOff'), 'heldOff');
        break;
      case 'lost':
        this.lostDuel.id = g.id;
        this.lostDuel.at = performance.now();
        // The duel's result, on the line. (Not just after the rider was said passing you: see news().)
        if (!b.over && this.justPassedBy(g.id)) break;
        this.hud.news(g.name, g.kind, tr(b.over ? 'hud.call.finishedFirst' : 'hud.call.pulledAway', { name: g.kind === 'you' ? tr('hud.pill.best') : g.name }));
        break;
      default:
        break;
    }
  }

  /**
   * A finale: a stamp (stamp:true, "YETI HOP" with its payoff on the sub-line), a banner in the
   * event's colour, or a callout line.
   */
  private finale(b: Extract<Beat, { type: 'finale' }>): void {
    if (b.stamp) {
      this.fx.as?.(FINALE_TAG);
      this.fx.stamp(b.text, stampParts(b.text, b.sub));
    } else if (b.banner) {
      this.notices.finale(b.text, b.sub, b.event);
    } else {
      this.fx.as?.(FINALE_TAG);
      this.say(b.say ?? { label: b.text, points: 0, tone: 'big' });
    }
  }
}

/** Round 12 (q2, R3): a close finish's words wait out b1's beat: its hold is over, and every rider within 0.5 s has
 *  crossed in the picture, by about 2.3 s of real time (timescale.ts CLOSE_HOLD_S on the eased clock); under reduced
 *  motion, with no hold, once a rider 0.5 s behind has crossed. The results open at 4.5 s, or 3 s reduced. */
export const CLOSE_WORDS_MS = 2400;
export const CLOSE_WORDS_REDUCED_MS = 600;

/** Round 12 (q2, R3): a close finish's words for its card, from the finish beat's `close` (b1), or undefined. The gap is
 *  the clocks' tenths, as the results count it (standing.ts margin): "less than 0.1 s" under a tenth. A dead heat (the
 *  same tick) is neither won nor lost: no words. */
export function closeOf(b: { seconds: number; close?: { name: string; kind: GhostKind; gap: number } | null }, now: number, calm: boolean): FinishClose | undefined {
  const c = b.close;
  if (!c || c.gap === 0) return undefined;
  const gap = (margin({ time: b.seconds, distance: 0 }, { time: b.seconds + c.gap, distance: 0 }) ?? '').replace(/ s$/, `${NBSP}s`);
  // (Under a tenth the clocks read the same: "Juno Vale just ahead", where "less than 0.1 s ahead of" was six words.)
  const hair = /^less/.test(gap);
  return { won: c.gap > 0, name: c.name, kind: c.kind, gap: hair ? '' : gap, ...(hair ? { hair } : {}), at: now + (calm ? CLOSE_WORDS_REDUCED_MS : CLOSE_WORDS_MS) };
}

/** Round 12 (q2, R1): the run's goal's card, as Ride named it (goals.ts runGoalWords): its title, the line under it, and
 *  the rider it names (a pass of them takes a waiting card away, as a "Catch" card's). Null for a goal not said here. */
export function goalCard(g: RunGoal): { title: string; sub: string | null; chase?: string } | null {
  switch (g.kind) {
    case 'rider':
    case 'grudge':
      return g.name ? { title: tr('card.goal.rider', { name: g.name }), sub: g.time ? clock(g.time) : null, chase: g.name } : null;
    case 'best':
      return g.time ? { title: tr('card.goal.best'), sub: g.old ? tr('card.goal.bestOld', { time: clock(g.time) }) : clock(g.time) } : null;
    case 'unlock': {
      return g.text ? { title: tr('card.goal.finish'), sub: tr('card.goal.opens', { mountain: g.text }) } : null;
    }
    case 'medal':
      return g.time ? { title: tr('card.goal.medal', { medal: medalWord(g.medal ?? 2).toLowerCase() }), sub: clock(g.time) } : null;
    default:
      return null;
  }
}

/**
 * Round 12 (q2): what a set piece's decision paid, for its chip's line (momentcopy.ts momentLine), or undefined for a
 * beat that carries none (no window, or not a decision). Run 1 never names the lantern: its words are stripped, its
 * count kept ("One ring short").
 */
export function momentPaid(b: { phase: string; paid?: number; due?: number; lit?: boolean; short?: number }, runNo: number): MomentPaid | undefined {
  if (typeof b.paid !== 'number' || (b.phase !== 'won' && b.phase !== 'lost')) return undefined;
  const p = { paid: b.paid, due: b.due ?? 0, lit: b.lit === true, short: b.short ?? -1 };
  return runNo >= 2 ? p : { ...p, lit: false, due: 0 };
}

/**
 * A split in the race-gap grammar (contract C12): a positive number with a word, never a bare sign.
 * `seconds` is your clock at the line, `delta` how far it is from theirs (+ = you are behind): "1.2 s
 * behind Mila", "0.8 s ahead of your best", "Level with Mila" under a tenth.
 */
export function splitWords(seconds: number, delta: number, who: string): string {
  const g = splitGap(seconds, delta)?.replace(' ', NBSP) ?? null;
  return g === null ? tr('say.split.level', { who }) : tr(delta > 0 ? 'say.split.behind' : 'say.split.ahead', { gap: g, who });
}

/**
 * A finale stamp's sub-line from its sub text: "Yeti hop +1,500" or "+1,500" becomes one labelled part
 * (the title names it when the sub has no words); anything else is one part with no number.
 */
function stampParts(title: string, sub: string | null): StampPart[] {
  const s = sub?.trim() ?? '';
  if (s === '') return [];
  const m = /^(.*?)\s*\+([\d,]+)(?:\s+(\w+))?$/.exec(s);
  if (!m) return [{ label: s, points: 0 }];
  const points = Number(m[2].replace(/,/g, ''));
  const label = (m[1] || m[3] || title).trim();
  return [{ label, points }];
}
