import { deckOf, type Deck } from './index';

// Round 10 (D1, W2): the results' first view, and the one button's words (game/goals.ts, ui/sequence.ts). A first
// finish names only what the run showed: the place, the time, the ghosts passed toward the next mountain, the gifts.
// The level joins from the second run, and the other systems as the player reaches them (notes/r10-words.md 1).
// The level is shown from 1 (a fresh save is level 1, so a first finish says level 2); the save's rank is unchanged.

export const RESULTS = {
  // The one button and its reason.
  'results.button.again': 'Run Again',
  'results.button.ride': 'Ride {mountain}',
  'results.button.race': 'Race {rider}',
  'results.button.raceAgain': 'Race Again',
  'results.button.rematch': 'Rematch {rider}',
  'results.button.rematchShort': 'Rematch',
  'results.button.daily': 'Today’s Daily',
  // ("Overtake", not "pass": a winner read "passed" as "beaten" and asked which ghost it had not passed. A ghost
  // overtaken is one that started ahead of you.)
  // (Round 11, clear3: "beat", as the count now is: the ghosts behind you at the line. Two readers took "You passed Old
  // Wren" on the callout line for the overtaking the results counted, and read "0 of 4" after 6th of 6 as the game lying.)
  'results.reason.ghosts': { one: 'Beat 1 more ghost to open {mountain}', other: 'Beat {n} more ghosts to open {mountain}' },
  'results.reason.daily': 'A new mountain every day',
  'results.reason.duel': 'On {mountain}',
  'results.reason.level': '{xp} XP to level {level}',
  // Round 11 (teach1): before run 11, when XP is not named yet (game/reached.ts XP_RUN).
  'results.reason.levelNext': 'Ride on for level {level}',
  'results.reason.beat': '{time} to beat',
  'results.aria.again': 'Run again',
  'results.aria.againWhy': 'Run again. {why}',
  'results.aria.ride': 'Ride {mountain}, just opened',
  'results.aria.race': 'Race {rider} on {mountain}',
  'results.aria.daily': 'Ride today’s Daily',
  'results.aria.dailyWhy': 'Ride today’s Daily. {why}',
  // The card: what the run opened, or on a first finish the next mountain.
  'results.card.next': 'Next mountain',
  // (Round 12, R1: "New mountain · Frostfang" read to three readers in ten as the mountain just ridden. It opens.)
  'results.card.new': 'Now open',
  // (Round 11, clear4: a mountain the ghosts opened says so: both readers of run 2's results asked why Frostfang opened,
  // where run 1's card had counted "1 of 4 ghosts beaten to open it".)
  // (Round 11, clear5: counted as run 1's card counts toward it, "4 of 4": "4 ghosts beaten" beside "You beat 5 ghosts to
  // the line", and beside a 6th of 9, read as a wrong count.)
  // (Round 12, R1: "4 of 4 ghosts beaten" beside "7th of 9" read as this race's ghosts. The count is over every run.)
  'results.card.newBy': { one: 'Now open · 1 ghost beaten over your runs', other: 'Now open · {n} ghosts beaten over your runs' },
  // (Counted over every race; a ghost that started behind you is not overtaken however far you beat it.)
  // (Round 10, wave B: the count is toward the next mountain, all runs together, so it says what it is for: two reader
  // tests read "3 of 4 ghosts overtaken" as this race's ghosts, of five.)
  // (Round 10, wave B, the fifth reader round: "it needs", who is it? The mountain named above.)
  // (Round 11, clear3: beaten to the line, as the reason line says it.)
  'results.card.passed': { one: '{have} of 1 ghost beaten to open it', other: '{have} of {n} ghosts beaten to open it' },
  'results.card.level': 'Level {n}',
  // (Round 10, wave B, DECISIONS 425: a reward from a level before the one the bar stands at, sequence.ts storyReward.)
  'results.card.levelReward': 'Level {n} reward',
  // (A reward new to a level the save had passed, told once on its next results: almanac.ts owedRewards. "Level 17
  // reward" read as "why now, I was already 17?")
  // (The sixth reader round: "New for level 17" at level 17 still read as "why now?". It was added to a level passed.)
  // (Round 12, R1: "Added to level 17" beside "Level 26" told R0's readers nothing. It is a reward new to the game.)
  'results.card.levelNew': 'A new reward',
  'results.card.levelWord': 'Level',
  'results.card.levelLead': 'Level ',
  /** Round 11 (clear4): after the level's figure, the first results that show it (run 2): what fills it. "Level 3" came
   *  from nowhere, and every reading asked when levels 1 and 2 had been. */
  'results.card.levelFrom': ', from your runs',
  /** Round 11 (clear4): under a new mountain, what else the run opened ("Gablefall" and a charm were said only in
   *  Details). */
  'results.card.also': 'Also opened: {list}',
  'results.card.chapter': 'This month’s chapter',
  'results.card.ready': 'Ready in the garage',
  'results.card.gifts': '+{n} gifts',
  // The foot.
  'results.foot.home': 'Home',
  'results.foot.garage': 'Garage',
  'results.foot.photo': 'Photo',
  'results.foot.details': 'Details',
  'results.foot.send': 'Send It Back',
  'results.aria.details': 'Details of the race and what it paid',
  'results.aria.send': 'Send your run back to your friend',
  'results.aria.garage': 'Open the garage',
  // What a reader hears for the card.
  'results.sr.level': 'Level {n}, {xp} XP this run.',
  'results.sr.levelBare': 'Level {n}.',
  'results.sr.gifts': { one: '1 gift.', other: '{n} gifts.' },
  'results.sr.levelGifts': '{level} {gifts}',
  'results.sr.label': 'Run results',
  // Beat one's fact on a first finish here.
  'results.fact.first': 'Your first finish here',
  // (A save's very first finish: there is no other place it could be the first at.)
  'results.fact.firstEver': 'Your first finish',
  // Round 11 (teach1, T2): where a paid combo's points went, once, under the fact (a figure with its word, a
  // non-breaking space between). Missions and Trials are named only from their runs (the word list).
  // (Round 11, first2: "best score", the HUD's own words, so the line never reads against a new best time on the same
  // screen: "A new best, 7.9 s quicker" beside "23,949 to your best".)
  'results.points.best': 'Points {n} · your best score here',
  // (Round 11, clear4: your best's figure, not the gap to it: "2,161 to your best score" beside a win read as the run
  // falling short.)
  'results.points.toBest': 'Points {n} · your best score {best}',
  // (Round 10, wave B, the sixth reader round: "You overtook 3 ghosts" beside a fall from 3rd to 4th read as wrong. A
  // pass counts when it is made, though the ghost may pass you back.)
  // (Round 11, clear3: the ghosts behind you at the line, the place's own count.)
  'results.fact.overtook': { one: 'You beat 1 ghost to the line', other: 'You beat {n} ghosts to the line' },
  // (Round 10, wave B: beat one, what the results lead with, ui/sequence.ts resultsMoment.)
  'results.moment.fromLine': '{m} from the line',
  'results.moment.wiped': 'Wiped out',
  'results.moment.trial': 'This week’s Trial',
  'results.moment.deepest': 'Your deepest: {deepest}',
  'results.moment.lastLeg': '{place} of {of} on the last leg',
  'results.moment.deepestNight': 'Your deepest night',
  'results.moment.night': 'Through the Long Night',
  'results.moment.legs': { one: 'leg', other: 'legs' },
  'results.moment.inRace': '{place} of {of} in the race',
  'results.moment.medalDaily': '{medal} on today’s Daily',
  'results.moment.medalCup': '{medal} in this week’s Cup',
  'results.moment.across': 'Across the line',
  'results.moment.on': 'on {mountain}',
  'results.moment.first': 'First down the mountain',
  'results.moment.podium': 'On the podium',
  'results.moment.of': 'of {n}',
  /** The fact under it (a name may sit between its two halves). */
  // (Round 12, R1: "You have beaten 1 of 12" beside "12 of 12 ghosts beaten" read as a contradiction. It names its set.)
  'results.fact.beaten': ' beaten: {n} of The Twelve so far.',
  'results.fact.crowned': 'All twelve beaten. The crown is yours.',
  'results.fact.heldOff': ' held you off',
  'results.fact.heldOffBy': ' held you off by {gap}',
  // (Round 11, clear3: "time": "A new best" over "11,020 to your best score" read as the game unsure which.)
  'results.fact.newBest': 'A new best time, {gap} quicker',
  'results.fact.newBestBare': 'A new best time',
  // Round 12 (R1, R4, DECISIONS 454): the verdict, in the points line's place (game/verdict.ts): against the last run
  // on this mountain first, then your best as a time when the best is not that run. R0's words, read right by 30 of 30.
  'results.verdict.slower': '{gap} slower than last time',
  'results.verdict.quicker': '{gap} quicker than last time',
  'results.verdict.level': 'The same time as last time',
  'results.verdict.slowerBest': '{gap} slower than your best',
  'results.verdict.levelBest': 'The same time as your best',
  'results.verdict.best': 'best {time}',
  'results.verdict.join': '{a} · {b}',
  'results.verdict.wreck': 'Last time you finished in {time}',
  // (Where the time went, and so what to try: the stage with the most to find, and what cost it there.)
  'results.find': '{gap} to find in {stage}',
  'results.find.still': '{gap} still to find in {stage}',
  'results.find.falls': { one: '{gap} to find in {stage}: 1 fall there', other: '{gap} to find in {stage}: {n} falls there' },
  // (Round 12, r1: "4.6 s to find in Ash Caldera: The Caldera Leap lost" read to two blind critics as a broken string;
  // the stage's piece says where in it.)
  'results.find.piece': '{gap} to find in {stage}, at {piece}',
  // (Under the gifts on a save's first results: R0's readers took gifts to fill the level. Details said it alone.)
  'results.card.giftsBuy': 'Gifts buy sleds and hats in the garage',
  'results.fact.behind': '{gap} behind ',
  'results.fact.ahead': '{gap} ahead of ',
  'results.fact.onlyFinisher': 'the only finisher',
  /** What a reader hears for beat one. */
  'results.sr.moment': '{figure}. {word}.',
  'results.sr.momentTime': '{figure}. {word}, {time}.',
  // Round 12 (q2, r1's n34): the mountain just ridden, after the word and the time.
  'results.sr.momentOn': '{figure}. {word} on {mountain}.',
  'results.sr.momentTimeOn': '{figure}. {word}, {time} on {mountain}.',
  'results.sr.withFact': '{head} {fact}.',
  /** The one button's key, beside it on a desk or a pad. */
  'results.key.go': 'Space',
  'results.pad.go': 'A',
  'results.goal.markGap': '{mark}, {s} s faster',
  'results.aria.mark': '{label}. {mark}',
  // (Round 10, wave B: a goal as the one button's reason says it, game/goals.ts goalWords.)
  'results.goal.shortM': '{n} m short',
  'results.goal.shortS': '{s} s short',
  'results.goal.shortDeg': '{n} degrees short',
  'results.goal.shortSpeed': '{n} m/s short',
  'results.goal.shortN': '{n} more to go',
  'results.goal.finish': 'Finish: {text}',
  'results.goal.mission': 'Mission: {text}.',
  'results.goal.missionShort': 'Mission: {text}. {short}.',
  'results.goal.rung': 'Beat {name} for {place}',
  'results.goal.gold': 'Gold in stage {n}',
  'results.goal.to': '{short} to {name}',
  'results.goal.ahead': '{name} is {gap} ahead',
  // (Round 10, wave B: what to do, first: "Gold in stage 1: a whisker faster" read as a gold won by a whisker.)
  'results.goal.find': 'Ride {gap} faster for {text}',
  /** A small gap in words: under a tenth of a second, a little (no metaphor); else its seconds. */
  'results.goal.little': 'a little',
  'results.goal.secs': '{s} s',
  'results.goal.contract': 'Today’s goal: {text}',
  // (Round 10, wave B: the Daily room's name for it.)
  'results.goal.form': 'Extra goal: {text}',
  'results.goal.default': '{text}: {short}',
  /** How far the ghost to rematch beat you, under its button. */
  'results.goal.behindS': '{s} s behind',
  'results.goal.behindM': '{m} m behind',
  'results.goal.page': '{level}: {rewards}',
  'results.goal.xp': '{n} XP',
  'results.aria.rematch': '{text}, {short}, run again',
  'results.aria.rematchRun': 'Rematch {rider}, run again',
  'results.aria.raceRun': 'Race {rider}, run again',
  /** The last hook on the race line: today's Daily, still open. */
  'results.hook.streak': 'Ride today’s Daily to keep your {n} days in a row.',
  'results.hook.daily': 'Today’s Daily is still open.',
  /** Where you stood when you crashed, and who rode past your wreck. */
  'results.crashLine': '{where} {who} rode past.',
  'results.crashLine.led': 'You led when you crashed.',
  'results.crashLine.at': '{place} when you crashed.',
  'results.crashLine.ghosts': { one: '1 ghost', other: '{n} ghosts' },
  'results.crashLine.more': { one: '1 more ghost', other: '{n} more ghosts' },
  'results.crashLine.and': ' and ',
  'results.crashLine.namedMore': '{names} and {more}',
  /** An event the run never reached, on the results. */
  'results.note.avalanche': 'The avalanche was {m} away.',
  'results.note.yeti': 'The yeti was {m} away.',
  'results.note.giftstorm': 'The light storm was {m} away.',
  'results.note.ghosttrain': 'The Spirit Train was {m} away.',
  /** The Daily's or the Cup's medal on the race line (game/settle.ts dailyLine; ui/sequence.ts eventMedal reads it). */
  'results.event.daily': 'Daily',
  'results.event.cup': 'Cup',
  'results.event.gold': '{name}: {medal}.',
  'results.event.none': '{name}: {next} at {time}.',
  'results.event.medal': '{name}: {medal}. {next} at {time}.',
  /** The ghost who beat you (the grudge, never named): its line on the results (game/settle.ts). */
  'results.grudge.runs': '{name} beat you {n} runs in a row.',
  'results.grudge.by': 'by {m}',
  'results.grudge.lessThan1': 'less than 1 m',
  /** A margin between two runs (game/standing.ts): under a tenth, in metres, or a finish against a fall. */
  'results.margin.underTenth': 'less than 0.1 s',
  'results.margin.m': '{n} m',
  'results.margin.finish': 'to the finish',
  'results.grudge.beat': '{name} beat you {how}. Race {name} again next run.',
  // (Round 10, wave B: a grudge settles on a pass, so the line says the pass, not a win: the reader test read "You beat
  // Mila back" beside Mila's better time.)
  'results.grudge.settled': 'You passed {name} on the way down.',
  'results.grudge.settledAfter': 'After {n} runs, you passed {name} on the way down.',
  // (Round 10, wave B, the fifth reader round: a pass settles it even when the rider passes you back, and "You passed
  // Bram on the way down" beside Bram's better finish read as wrong. The line says both.)
  'results.grudge.settledBack': 'You passed {name} on the way down, but they ended up ahead.',
  // ("Next to beat" read as The Twelve's next; this is the ghost the Rematch button names, ahead or behind.)
  // (Round 10, wave B, the third reader test: "You got past Bram this time" still read as a win beside Bram's better
  // time, and "Rematch Juno next" named a button not shown. The pass is "on the way down"; the next run's card says
  // "Catch Juno Vale", so the line says that.)
  'results.grudge.ahead': '{name} was {m} ahead when you fell.',
  'results.grudge.past': '{name} rode past your wreck.',
  /** A friend's challenge on this mountain: who won, and by how much. */
  'results.friend.won': 'You beat {name} {by}.',
  'results.friend.lost': '{name} beat you {by}.',
  'results.friend.level': 'You and {name} tied.',
  /** What a newly opened system is, in one line, under its reward card (ui/words.ts SAYS). */
  'results.says.contracts': 'Three goals each day',
  'results.says.album': 'A sticker for each thing you find',
  'results.says.longNight': 'Mountains back to back, in one run',
  // (Round 12, r1, n39 and n54: as built: per mountain, from Details, a rider who beat you, until you beat them. The
  // recheck's n13, n19: a ghost faster than your best, as Details offers; and the Details line only on results whose
  // Details offers one, else where to pick: a Daily, a Cup, a won run.)
  'results.says.rival': 'In Details, make a ghost faster than your best your rival here',
  'results.says.rivalLater': 'After a mountain run, make a faster ghost your rival in Details',
  'results.says.trials': 'A new rule each week, with its own medal',
  // (Round 10, wave B: the game layer's lines on the results, app.ts.)
  'results.button.lastRace': 'The Last Race',
  'results.aria.lastRace': 'The last race against all twelve, run again',
  'results.aria.raceAgain': 'Race {rider} again',
  'results.yourBest': 'your best',
  'results.yourBestCap': 'Your best',
  /** The photo's run card: the place in the race. */
  'results.card.place': '{place} of {of}',
  /** After a wreck, the ride home through the town. */
  'results.home': 'Riding home as a spirit',
  'results.home.sub': 'Out of the race. Ride back to town.',
  /** What ended a run, by its cause. */
  'results.crash.tree': 'Hit a tree',
  'results.crash.rock': 'Hit a rock',
  'results.crash.chimney': 'Hit a chimney',
  'results.crash.forest': 'Lost in the trees',
  'results.crash.landing': 'Bad landing',
  'results.crash.yeti': 'Hit by the yeti',
  'results.crash.avalanche': 'Caught by the avalanche',
  'results.crash.daylight': 'Out of daylight',
  'results.crash.other': 'Wipeout',
} as const satisfies Deck;

export const tr = deckOf(RESULTS);
