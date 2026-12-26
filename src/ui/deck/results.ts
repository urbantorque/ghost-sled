import { deckOf, type Deck } from './index';

// Round 10 (D1, W2): the results' first view, and the one button's words (game/goals.ts, ui/sequence.ts). A first
// finish names only what the run showed: the place, the time, the ghosts passed toward the next mountain, the gifts.
// The level joins from the second run, and the other systems as the player reaches them (notes/r10-words.md 1).
// The level is shown from 1 (a fresh save is level 1, so a first finish says level 2); the save's rank is unchanged.

export const RESULTS = {
  // The one button and its reason.
  'results.button.again': 'Again',
  'results.button.rideIt': 'Ride It',
  'results.button.rideItAria': 'Ride it. {why}',
  'results.button.ride': 'Ride {mountain}',
  'results.button.race': 'Race {rider}',
  'results.button.raceAgain': 'Race Again',
  'results.button.rematch': 'Rematch {rider}',
  'results.button.rematchShort': 'Rematch',
  'results.button.raceShort': 'Race',
  'results.button.nameWhy': '{name}, {why}',
  'results.button.daily': 'Today’s Race',
  'results.reason.finish': 'Beat {from} to open {mountain}',
  // (A save's short first run, over its line: the next run is the whole mountain, game/shortrun.ts.)
  'results.button.full': 'Ride It All',
  'results.reason.full': 'All the way to the town',
  // (A race with one of The Twelve lost: they stand at the gate.)
  'results.reason.waiting': '{name} is waiting at the top',
  'results.reason.rideIt': 'On {mountain}',
  'results.reason.rideItHere': 'From the top',
  // How you did against one rider: the headline, and where it was lost.
  'results.duel.lost': '{name} won by {gap}',
  'results.duel.lostSaid': '{figure} seconds',
  'results.duel.won': 'You beat {name}',
  'results.duel.wonBy': 'By {gap}, in {time}',
  'results.duel.wonIn': 'In {time}',
  'results.lost': 'You lost the most at {place}',
  'results.lost.fall': 'You lost the most at {place}, when you fell',
  'results.lost.wall': 'You lost the most on the big wall at {place}',
  'results.lost.tracks': 'You lost the most at {place}, off the tracks',
  // The gap to them, drawn (gapchart.ts), and the row under it.
  'results.gap.aria': 'Your run. {gap}',
  'results.gap.ariaBad': 'Your run: {gap}, {bad}',
  'results.gap.title': 'Your gap to {name}, top to bottom',
  'results.gap.bad': '{place}, {s} s',
  'results.row.open': 'Beat {name} to open {mountain}',
  'results.row.openAll': 'Beat {name} all the way to open {mountain}',
  'results.row.win': 'Beat {name} to win the {sled}',
  'results.card.sled': 'You won the {sled}',
  'results.card.sledOpen': '{mountain} is open too.',
  'results.aria.full': 'The full run of {mountain}, down to the town',
  'results.reason.daily': 'A new mountain every day',
  'results.reason.duel': 'On {mountain}',
  'results.reason.beat': '{time} to beat',
  'results.aria.again': 'Ride again',
  'results.aria.againWhy': 'Ride again. {why}',
  'results.aria.ride': 'Ride {mountain}, just opened',
  'results.aria.home': '{ride}. {why}',
  'results.aria.race': 'Race {rider} on {mountain}',
  'results.aria.daily': 'Ride today’s race',
  // Beside the place, one sentence: "Silver in 2:51.4, 0.4 s behind Suki Ember".
  'results.line.medal': '{medal} in {time}',
  'results.line.join': '{a}, {b}',
  // The one card: what the run opened or won, and what the next medals open.
  'results.card.open': '{name} is Open',
  // (An hour of the day opened: "Gablefall at day's end" alone did not say what had come.)
  'results.card.hour': 'New Sky for {mountain}',
  'results.card.runMedal': '{medal} on {mountain}',
  'results.card.stageMedal': '{medal} in Stage {n}',
  'results.card.dayMedal': '{medal} in Today’s Race',
  'results.card.duelMedal': 'A Rider of The Twelve',
  'results.card.newMedals': '{n} New Medals',
  'results.card.medalsOpen': { one: '1 more medal opens {prize}', other: '{n} more medals open {prize}' },
  'results.card.medalsPay': { one: '1 more medal pays {prize}', other: '{n} more medals pay {prize}' },
  // The round buttons, and "your run".
  'results.foot.home': 'Mountains',
  'results.foot.share': 'Share This Run',
  'results.foot.send': 'Send It Back',
  'results.icons.aria': 'Where to next',
  'results.run.title': 'Your Run',
  'results.run.back': 'Back',
  'results.run.paid': { one: '1 gift', other: '{n} gifts' },
  'results.run.whole': 'Whole run',
  'results.run.wreck': '{what} after {m}',
  'results.run.best': 'Your best',
  'results.run.off': '{gap} off your best',
  'results.run.level': 'Level with your best',
  'results.run.watch': 'Watch It',
  'results.run.clip': 'Save a Clip',
  'results.run.photo': 'Take a Photo',
  'results.run.challenge': 'Challenge a Friend',
  'results.run.home': 'Ride Home',
  // The Daily's board of real riders, where a build has one: said before it is sent, what is sent.
  'results.post': 'Post My Run',
  'results.post.aria': 'Post My Run to today’s board, without your name',
  'results.post.placed': '{place} of {of} Today',
  'results.post.failed': 'The board did not answer',
  'results.post.again': 'Your run is safe. Try again.',
  'results.aria.send': 'Send your run back to your friend',
  'results.aria.challenge': 'Challenge a friend with a link that races your ghost',
  // What a reader hears.
  'results.sr.moment': '{a}. {b}.',
  'results.sr.gifts': { one: '1 gift this run', other: '{n} gifts this run' },
  'results.sr.label': 'Run results',
  // The sentence's second half, after the time.
  'results.fact.first': 'your first finish here',
  'results.fact.firstEver': 'your first finish',
  'results.moment.fromLine': '{m} from the line',
  'results.moment.trial': 'This week’s Trial',
  'results.moment.deepest': 'Your deepest: {deepest}',
  'results.moment.deepestNight': 'Your deepest night',
  'results.moment.night': 'Through the Long Night',
  'results.moment.legs': { one: 'leg', other: 'legs' },
  'results.moment.across': 'Across the line',
  'results.fact.beaten': ' beaten',
  'results.fact.crowned': 'all twelve beaten',
  'results.fact.newBest': 'your best by {gap}',
  'results.fact.newBestBare': 'your best yet',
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
  'results.fact.behind': '{gap} behind ',
  'results.fact.ahead': '{gap} ahead of ',
  'results.fact.onlyFinisher': 'the only finisher',
  /** The one button's key, beside it on a desk or a pad. */
  'results.key.go': 'Space',
  'results.pad.go': 'A',
  // (Round 10, wave B: a goal as the one button's reason says it, game/goals.ts goalWords.)
  'results.goal.medalStage': '{medal} in stage {n}',
  'results.goal.medalTime': '{what} is {time}',
  'results.goal.medalGap': '{what} is {gap} away',
  'results.goal.rung': 'Beat {name} for {place}',
  'results.goal.ahead': '{name} is {gap} ahead',
  /** A small gap in words: under a tenth of a second, a little (no metaphor); else its seconds. */
  'results.goal.little': 'a little',
  'results.goal.secs': '{s} s',
  'results.goal.default': '{text}: {short}',
  /** How far the ghost to rematch beat you, under its button. */
  'results.goal.behindS': '{s} s behind',
  'results.goal.behindM': '{m} m behind',
  'results.aria.rematch': '{text}, {short}, ride again',
  'results.aria.rematchRun': 'Rematch {rider}, ride again',
  'results.aria.raceRun': 'Race {rider}, ride again',
  /** The last hook on the race line: today's Daily, still open. */
  'results.hook.streak': 'Ride today’s race to keep your {n} days in a row.',
  'results.hook.daily': 'Today’s race is still open.',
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
  'results.says.trials': 'A new rule each week, with its own medal',
  // (Round 10, wave B: the game layer's lines on the results, app.ts.)
  'results.button.lastRace': 'The Last Race',
  'results.aria.lastRace': 'The last race against all twelve, ride again',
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

/** A name at the head of a line: "The King won by 2.1". (A handle keeps its own case: "ida_runs won by 0.4".) */
export const cap = (text: string): string => text.replace(/^the /, 'The ');
