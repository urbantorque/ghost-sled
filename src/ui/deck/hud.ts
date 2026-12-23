// Round 10 (D2, D3): the words of the run. The HUD's four corners, its race pill and combo, the one callout line, the
// in-run cards and the riders' tags in the canvas. Voice: notes/r10-words.md 2 and ART.md 10. A HUD line is four words or
// fewer, a figure keeps its word, and no term shows before its time (DECISIONS 413: perfect landings from run 3, the
// flow named from run 11; round 11, DECISIONS 435: the lantern from run 1, once its three lessons are done). The set pieces' names and asks still come from the closed data
// (wave B maps them here by key); everything the HUD says of its own is here.
import { type Deck, deckOf } from './index';

export const HUD = {
  // ---------------------------------------------------------------- the corners, always on
  /** After the place's numeral and its suffix ("2nd of 6"). */
  'hud.place.of': 'of {n}',
  'hud.clock.sr': 'Time',
  /** Under the time for 2 s after a combo pays into it. */
  'hud.score': { one: '{n} point', other: '{n} points' },
  /** The last 300 m, on an ink chip with the finish's flag; `m` is "120 m". */
  'hud.line': '{m} to the line',
  'hud.pause': 'Pause',
  'hud.key.pause': 'P',
  'hud.pad.pause': 'Start',
  /** The lantern's word beside its cells (under the touch button), on every run it shows. */
  'hud.lantern': 'Lantern',
  /** The key cap once the boost is taught: the player's key and what it does ("E Boost"). (Round 10, wave B, DECISIONS
   *  425: the meter keeps its name from run 3 on, so "your lantern" on a card or a charm has a thing to point at.) */
  // (A non-breaking space: the cap never wraps between its key and its word.)
  'hud.lantern.boost': '{key} Boost',
  // (The key's letter is the player's own layout's, keycaps.ts: E on most keyboards.)
  'hud.pad.boost': 'X',
  'hud.lantern.sr': { zero: 'Lantern: none lit', one: 'Lantern: 1 of 3 lit', other: 'Lantern: {n} of 3 lit' },
  'hud.lantern.srBoost': { zero: 'Lantern: none lit', one: 'Lantern: 1 of 3 lit. Press {key} to boost', other: 'Lantern: {n} of 3 lit. Press {key} to boost' },

  /** A distance's unit beside its figure; the line to the finish's figure ("120 m"). */
  'hud.unit.m': 'm',
  'hud.unit.mGap': ' m ',
  /** Round 12 (q2, R3): the pill's gap in the last 300 m, in seconds ("0.4 s ahead"), spaced as the metres are. */
  'hud.unit.sGap': ' s ',
  'hud.line.m': '{n} m',
  /** The avalanche's chase, read out. */
  'hud.danger.sr': 'Avalanche chasing, {n} metres behind',
  'hud.danger.close': 'Avalanche close behind',

  // ---------------------------------------------------------------- the race pill (a rider within 10 m, a race on, the last 300 m)
  /** Between two names on the pill. */
  'hud.pill.vs': 'vs',
  'hud.pill.ahead': 'ahead',
  'hud.pill.behind': 'behind you',
  'hud.pill.even': 'side by side',
  /** Your own best run is never named by your name (contract C7). */
  'hud.pill.best': 'Your best',
  /** Under the pill while a race to a line of light runs; `m` is "140 m". */
  'hud.pill.race': 'Beat {name} in {m}',
  // (Round 11, clear5: the race line with its rider, named in the pill above it, beside or behind you.)
  'hud.pill.raceStay': 'Stay ahead for {m}',

  // ---------------------------------------------------------------- the combo, once it is worth keeping
  'hud.combo.x': '×{x}',
  'hud.combo.points': 'points',
  /** The cash-in's figure as it rolls up, beside "Combo". */
  'hud.combo.plus': '+{n}',
  /** The fuse: a big combo's clock running out. A fall loses it. */
  'hud.combo.fuse': 'Don’t fall',
  /** The flow's tag on the multiplier, from run 11 (the word list names the flow there). */
  'hud.combo.flow': 'Flow',

  // ---------------------------------------------------------------- the callout line: four words or fewer, gone within 2 s
  // (Round 11, first2: each part of the race has its own words, so none can read as another's result. A pass, a duel (two
  // riders neck and neck until one pulls clear), a race to a line of light and the finish. "You beat" and "beat you" are
  // the finish's alone: a still of run 1 read "Juno Vale beat you" with Juno 13 m ahead and the race still on.)
  'hud.call.passed': 'You passed {name}',
  'hud.call.passedBy': '{name} passed you',
  'hud.call.lead': 'You took the lead',
  // (Round 12, q3: a place step of two or more is never one rider's; by how many, as the place's tick says it.)
  'hud.call.passedN': 'You passed {n} riders',
  'hud.call.passedByN': '{n} riders passed you',
  /** Round 12 (q4): the first step down soon after a save, in place of its words: the save kept you riding, slower. */
  'hud.call.slowed': 'The crash slowed you',
  /** The finish: you crossed the line before them (the grudge beaten to it). */
  'hud.call.beat': 'You beat {name}',
  /** A duel won: you pulled clear of them (or they fell while you fought it out). */
  'hud.call.leftBehind': 'You left {name} behind',
  'hud.call.heldOff': 'You held off {name}',
  // (Round 11, first2: "pulled away" with the rider 4 m off and in sight read as wrong.)
  'hud.call.pulledAway': '{name} pulled ahead',
  // (22 December 2026: a rider from the field takes up the stage in front of you, ghosts.ts relay.)
  // (22 December 2026: a power-up taken from a ghost's trail, core.ts CAUGHT. A boost fires it.)
  'hud.call.caught': '{name} caught',
  'hud.call.joined': '{name} joins you',
  'hud.call.finishedFirst': '{name} finished first',
  /** A race to the banner ("Reach the pillars first"): who got to it. (Round 12, q1, Q5: the pillars named, so the
   *  result is never read against the place: "Juno Vale got there first" came with the place at 1st. Four words with a
   *  one-word name, five with a two-word one, as ART.md 10 says.) */
  'hud.call.lightLost': '{name} took the pillars',
  'hud.call.lightWon': 'You took the pillars',
  'hud.call.combo': 'Combo',
  'hud.call.bestCombo': 'Best combo yet',
  'hud.call.comboLost': 'Combo lost',
  'hud.call.bestComboLost': 'Best combo lost',
  'hud.call.perfect': 'Perfect landing',
  /** A perfect landing before run 3, when perfect landings are taught. */
  'hud.call.goodLanding': 'Good landing',
  /** Round 11 (clear3): a clean landing before run 3, a step under "Good landing" ("Clean landing" beside it read as the
   *  better of the two). */
  'hud.call.landed': 'Landed',
  /** A streak of perfect landings, one after another. */
  'hud.call.perfectRow': '{n} perfect landings',
  'hud.call.wipeout': 'Wipeout',
  /** Round 11 (first2): a fall with no lit cell, the lantern on the HUD: why the lantern did not take it (a ward two
   *  seconds before read as the lantern lying). (Round 11, clear4: "empty" stood over a cell part gold; "not lit" is what
   *  the cell shows.) */
  'hud.call.wipeoutEmpty': 'Wipeout: lantern not lit',
  /** Round 12 (q2, q1's item 11): the same fall with the first cell part gold: what the gold is not yet. */
  'hud.call.wipeoutPart': 'Wipeout: no save left',
  /** Round 11 (clear3): a fall with a cell lit while Comet's Tail is held, which never lets the lantern save you. */
  'hud.call.wipeoutComet': 'Comet’s Tail: no saves',
  'hud.call.falls': { zero: 'No falls left', one: '1 fall left', other: '{n} falls left' },
  /** Your best distance here 100 m ahead (gold-white); `m` is "100 m". */
  'hud.call.bestIn': 'Your best in {m}',
  /** A lantern took a hit for you (the ward, unnamed). */
  'hud.call.saved': 'Your lantern saved you',
  /** Round 11 (first2): a hit a charm took with no cell spent (Guardian Wisp's free hit, Last Lamp's). */
  'hud.call.charmSaved': 'Your power-up saved you',
  /** Round 11 (clear3): the same, the charm named: the save beside a lantern's card a second later read as one crash
   *  saved twice. */
  'hud.call.charmSavedBy': '{charm} saved you',
  /** Riding in a ghost's slipstream, once a spell. */
  'hud.call.draft': 'In a ghost’s wake',
  'hud.call.flow': 'In the flow',
  'hud.call.newBest': 'New best score',
  'hud.call.paceBest': 'Best combo pace',
  'hud.call.streakBroken': 'Streak broken',

  // ---------------------------------------------------------------- the director's lines (game/director.ts, race.ts, streak.ts, finales.ts)
  // (What the game layer hands the callout line and the cards; four words or fewer. A rider's name is one slot.)
  'say.newGround': 'Past your best',
  'say.wonRace': 'You won the race',
  'say.heldOff': 'They held you off',
  'say.wipedBehind': 'Wiped out behind you',
  'say.beatenToLine': 'Beaten to the line',
  'say.wipeout': '{name} wiped out',
  'say.wipeoutBehind': '{name} crashed behind you',
  'say.bestWipeout': 'Your best wiped out',
  // (Round 11, clear3: what was done, in plain words: "Near miss" was never explained.)
  // (Round 11, clear3's first reading: "Only just missed it" read as something the rider had failed to reach.)
  // (Round 11, clear3's second reading: "Very close call +84" after "Close call +120" read as the closer one paying
  // less: one name for both.)
  'say.veryNear': 'Close call',
  'say.rough': 'Rough landing',
  // (Round 11, clear3: the finish's own points, on the callout line as the card says the time: the HUD's last score
  // was 12,000 to 17,000 short of the results', the finish's bonus never said.)
  'say.finish': 'Finish',
  'say.km': '{km} km',
  /** Your own best, inside a line ("0.8 s ahead of your best"); a distance read out. */
  'say.yourBest': 'your best',
  'say.metres': { one: '1 metre', other: '{n} metres' },
  // (Round 10, wave B: "Race with" read as one team.)
  'say.raceWith': 'Neck and neck: {name}',
  /** A stage line's split against a rider or your best. */
  'say.split.level': 'Level with {who}',
  'say.split.behind': '{gap} behind {who}',
  'say.split.ahead': '{gap} ahead of {who}',
  /** A friend's challenge beaten, mid-run. */
  'say.friendBeaten': 'Beat {name}’s {figure}',
  'say.survived': 'Survived {name}',
  'say.flowBroken': 'Double points lost',
  // (Round 11, clear4: the marker is seen as two tall posts of light in the rival's colour; its banner was never seen.)
  'say.raceToBanner': 'Race to the pillars',
  'say.tumble': 'Wipeout',
  'say.tumbleLeft': { zero: 'Wipeout. No falls left', one: 'Wipeout. 1 fall left', other: 'Wipeout. {n} falls left' },
  /** A pass that leaves one ghost to open a mountain (said after the run, never in it). */
  'say.tease': '1 more opens {mountain}',
  /** A pass's word (race.ts classifyPass); the callout line says "You passed {name}". */
  'say.pass.passed': 'Passed',
  'say.pass.beat': 'Beat',
  'say.pass.slung': 'Slung past',
  'say.pass.slungN': 'Slung past {n}',
  'say.pass.tookBack': 'Took back',
  'say.pass.double': 'Double pass',
  'say.pass.triple': 'Triple pass',
  'say.pass.streak': 'Pass streak {n}',
  /** The start's call, read out: who to race, and why. */
  'sr.call.racing': 'Race {name}.',
  'sr.call.nemesis': 'Beat {name}.',
  'sr.call.rematch': 'Rematch {name}.',
  'sr.call.chase': 'Catch {name}.',
  'sr.call.rival': 'You race {name} every run.',
  'sr.call.rode': '{name} rode {figure}.',
  'sr.call.beatRuns': '{name} beat you {n} runs in a row.',
  'sr.call.beatLast': '{name} beat you last time.',
  'sr.call.best': 'Your best: {figure}.',
  /** A perfect landing's stamp: its lead, and the title of a streak of them. */
  'say.perfect': 'Perfect',
  /** The finales: an event ridden to its end. */
  'say.finale.outran': 'Outran the avalanche',
  'say.finale.dodged': 'Yeti dodged',
  'say.finale.rode': 'Train ridden: {s} s',
  'say.finale.gifts': '+{n} gifts',
  'say.finale.passed': 'Spirit Train went by',
  // (Round 11, first2: a figure keeps its word. The new-player critic read a light storm's 'Caught 15 of 48' as the
  // lantern's lights: what is caught is gifts, as its goal says.)
  'say.finale.caught': '{n} of {of} gifts',
  'say.finale.sweep': 'Clean sweep: +{n} gifts',
  'say.finale.sweepBare': 'Clean sweep',
  'say.finale.haul': 'Big haul',

  // ---------------------------------------------------------------- the notices outside the run (ui/notices.ts)
  /** A mountain opened (in a run it waits for the results). */
  'notice.unlock': '{name} is open',
  'notice.unlock.how': 'Pick it under Ride',
  /** A legend's card: its kicker over its name. */
  'notice.legend': 'Legend',
  /** You beat the ghost who beat you (the grudge, never named): the kicker, the name, the runs it took, the gifts. */
  'notice.grudge.kicker': 'Payback',
  'notice.grudge.nemesis': 'Payback',
  'notice.grudge.beat': 'Beat {name}',
  'notice.grudge.after': { one: 'after 1 run', other: 'after {n} runs' },
  'notice.grudge.gifts': '+{n} gifts',
  'notice.grudge.line': '{who} {note}',
  'notice.grudge.why': '{line}. {why}',
  'notice.grudge.said': '{text}. {line}',
  'notice.grudge.saidGifts': '{text}. {line} · {sub}',

  // ---------------------------------------------------------------- the one card slot (D3)
  /** A thing met for the first time: the lantern, the moment it is first lit (round 11: on the save, from run 1). The
   *  boost's tip teaches its control 1.2 s after the card goes. (Round 11: its line names the gold lights; the first
   *  combo's card names the moves. "Tricks fill it up" left the lights a guess.) (Round 11, clear4: its job first. "Gold
   *  lights fill it" said how it fills and not why, and the lantern was learnt by losing it; what fills it is the lights'
   *  tip's, under the lantern, and the combo's card's.) */
  'card.lantern.title': 'Lantern lit',
  // ("It takes a crash for you", DECISIONS 439, in the HUD's four words: the save's own card answers it, "It took the
  // crash".) (After clear4's reading 2: "It saves you once". Both readers met "save" first in "Boosting spends a save" and
  // asked what it was; the gists say "no saves", "cheap saves", "a last save". A lit cell saves you once.) (DECISIONS 441,
  // clear5: "Each cell saves you". The card waits for a quiet moment and the meter had filled to three before it, and
  // "once" over three lit cells read as one save or three. A full cell is one save or one boost: sim.ts LANTERN.)
  'card.lantern.line': 'Each cell saves you',
  /** Round 11 (teach1, T1): the save's first ward, the first time a lit lantern takes a crash ("cell" is never taught). */
  'card.ward.title': 'Your lantern saved you',
  'card.ward.line': 'It took the crash',
  /** Round 11 (teach1, T2): the save's first combo paid, once run 1's lessons are done, in place of its callout. (DECISIONS
   *  436: "too", so this card and the lantern's, "Gold lights fill it", read as two sources, not two answers to one
   *  question. The card wears the lantern's glyph: "it" is the lantern.) (DECISIONS 437, clear3: "Moves fill it too" left
   *  readers asking "fill what?": the lantern by name.) */
  'card.combo.title': 'Combo +{n}',
  'card.combo.line': 'Moves fill your lantern',
  /** Round 11 (clear3): the save's first fall that counts, under its count ("2 falls left"): what running out means. "2
   *  falls left" was said from run 1 and never taught. (Round 11, clear4: "you're out" did not say out of what.) */
  'card.falls.line': 'Then your run ends',
  'card.falls.last': 'Another ends your run',
  /** A race starting: a rider named at the start, or a race to a line of light; `m` is "300 m". */
  'card.race.catch': 'Catch {name}',
  // Round 12 (q2, R1): the run's goal, once on the snow, as Ride named it (goals.ts runGoalWords): a thing to beat over
  // what it takes. The call's card is the goal's when it names the goal's rider.
  'card.goal.rider': 'Beat {name}',
  'card.goal.best': 'Beat your best',
  // (The critics' recheck s8: a best from before the update says so on the card, as Ride said it: title.ride.goalBestOld.)
  'card.goal.bestOld': '{time}, before the update',
  'card.goal.finish': 'Reach the finish',
  'card.goal.opens': '{mountain} opens',
  'card.goal.medal': 'Go for {medal}',
  'card.race.beat': 'Beat {name} in {m}',
  // (Round 11, clear5: a race started level with its rider, or ahead: "Beat Juno in 300 m" came up as you passed her.)
  'card.race.stay': 'Stay ahead of {name}',
  // (Round 11, first2: the marker is a chequered banner between two posts of light. "The light" was the fourth thing
  // called light on one screen, beside the gold lights, a ghost's light and a lantern lit, under a big sun.)
  // (Round 11, clear4: what is seen at its end is two tall posts of light in the rival's colour; no reader saw a banner.)
  'card.race.line': 'Reach the pillars first',
  /** Round 11 (clear4): a stage card's number, a small line over its name: "first crash each stage" (Guardian Wisp) met a
   *  reader who had never seen the word, and took the card for a checkpoint's. (Its own line: with the name and the
   *  clock, "Stage 2: The Hotel Straights 1:12.4" ran past the HUD's four words.) */
  'card.stage.k': 'Stage {n}',
  'card.finish': 'Finish',
  // Round 12 (q2, R3): a close finish (within 0.5 s of a rider, b1's beat), said on the finish card once the beat's hold
  // is over, never over it: who crossed first and by how much, by the clocks' tenths as the results count it. The name
  // in its kind's colour. (The critics' recheck s4: four words by ART.md 10's count, the name's words and the figure each
  // counted: the pill's own words, where that rider stood as you crossed. "0.2 s ahead of Juno Vale" was five.)
  'card.finish.won': '{name} {gap} behind',
  'card.finish.lost': '{name} {gap} ahead',
  // (Under a tenth, the clocks the same: who crossed first, no figure.)
  'card.finish.wonHair': '{name} just behind',
  'card.finish.lostHair': '{name} just ahead',
  /** Your best, as a close finish's rider (first on its line). */
  'card.finish.best': 'Your best',
  'card.finish.of': ' of {n}',
  /** The run's mood and event, on the reveal card (a run after the first): its event's chip, and the line read out. */
  'card.mood.watch': 'Watch for: {event}',
  'card.mood.sr': '{name}: {rule}',
  'card.mood.srEvent': '{name}: {rule} Watch for the {event}.',
  'card.mood.srGoal': '{name}: {rule} Watch for the {event}. {goal}.',

  // ---------------------------------------------------------------- the canvas: riders' tags and the edge chip
  /** Your own best run is never named by your name (contract C7). */
  'label.best': 'Your best',
  /** The tag over your best's or a friend's band on the snow; `m` is "1,240 m". */
  'label.band': '{name} · {m}',
  /** Where a rider fell this run. */
  'label.marker': '{name} wiped out here',
  /** A tag's kind word under the name: the ghost who beat you (the grudge, unnamed), three runs running, a friend's. */
  // Round 11 (clear3): last run: mid-race, "Old Wren BEAT YOU" read as the race already lost.
  'label.kind.grudge': 'beat you last run',
  'label.kind.nemesis': 'beat you 3 times',
  'label.kind.challenge': 'challenge',
  'label.kind.daily': 'Today',
  /** A graveyard's cairn on the bank: its name over how many fell there. */
  'label.grave': 'Graveyard',
  'label.grave.fell': { one: '1 ghost fell here', other: '{n} ghosts fell here' },
} as const satisfies Deck;

export const tr = deckOf(HUD);
