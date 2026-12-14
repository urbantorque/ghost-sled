import { deckOf, type Deck } from './index';

// Round 10 (D1, W2): Details, one level down from the results (ui/results.ts), and the stage line that names what
// decided a race (game/ladder.ts decidedLine). "What it paid" is a sum and one line, not ten rows: the gifts and the
// XP, then what most of the XP was for. A first finish says the gifts and their one line only. Systems the player has
// not reached keep their rows out of sight until they are (the word list, notes/r10-words.md 1).

export const DETAILS = {
  'details.title': 'Details',
  'details.back': 'Back',
  // Sections.
  'details.sec.race': 'The Race',
  'details.sec.run': 'Your Run',
  'details.sec.paid': 'What It Paid',
  'details.sec.missions': 'Missions',
  'details.sec.keep': 'Keep This Run',
  // The race.
  'details.race.you': 'You',
  'details.race.best': 'Your best',
  // (Round 12: your best kept from before the window's rules, until beaten. Not "Old best", a best cleared.)
  'details.race.bestOld': 'Your best, before the update',
  'details.race.order': 'Finishing order',
  'details.race.won': 'You were {gap} faster than {name} in Stage {stage}.',
  // (Round 12, r1: "alone", so the stage lost by most reads as one stage's figure beside the race's whole gap, which can
  // be smaller: a reader read "You lost 9.9 s" beside "6.5 s behind" as a contradiction.)
  'details.race.lost': 'You lost {gap} to {name} in Stage {stage} alone.',
  // (Round 11, first2: the stage by the name its card said in the run, "Timberline Glades", not a number the run never
  // used: a reader asked where "Stage 3" was.)
  'details.race.wonIn': 'You were {gap} faster than {name} in {place}.',
  'details.race.lostIn': 'You lost {gap} to {name} in {place} alone.',
  // (Round 11, first2: the last stage's card is the finish's, so its name was never on screen: "Old Town Run, a stage I
  // never saw named".)
  'details.stage.last': 'the last stretch',
  // (Round 10, wave B, the sixth reader round: a mountain opened by ghosts overtaken, with nothing saying how many.)
  // (Round 11, clear3: the ghosts behind you at the line, as the results say it.)
  'details.race.overtook': { one: 'You beat 1 ghost to the line.', other: 'You beat {n} ghosts to the line.' },
  // Round 12 (R1): each race to the pillars, said here whether or not the run said it (q1's "Where the drops go").
  // (r1, the recheck's n33: in the run's own words, q1's since the merge, "You took the pillars", "Mila took the
  // pillars"; ART.md 10 keeps "You beat Mila" and "Mila beat you" for the finish alone.)
  'details.race.pillarsWon': 'You took the pillars ahead of {name}.',
  'details.race.pillarsLost': '{name} took the pillars.',
  // (Round 12, r1, n58: a race to the pillars against your own best.)
  'details.race.pillarsWonBest': 'You took the pillars ahead of your best.',
  'details.race.pillarsLostBest': 'Your best took the pillars.',
  // Round 12 (R1, R2): "Call your rival", from level 7: a rider of this race to race each run here, until beaten.
  // (Round 12, r1, n53: "Make Rival", which says what it does; "Race" read as starting one. Title Case, as Details'
  // other buttons: ART.md 10.)
  'details.race.call': 'Make Rival',
  'details.race.called': 'Your Rival',
  // (11 Dec, the LOOK: the name a screen reader hears ends as the line above the list does, "until you beat them";
  // "each run here" alone promised more than the call does, n39, n54. The recheck's n12: the name starts with the
  // label a speech user says, WCAG 2.5.3.)
  'details.race.callAria': 'Make Rival: {name}. They race you here until you beat them',
  'details.race.calledAria': 'Your Rival: {name}. Press to stop',
  // (The recheck's n13: the rule as built. A button stands on a ghost ahead of this run and of your best: faster than
  // your best as it stands after this run.)
  'details.race.callHow': 'Make a ghost faster than your best your rival. They race you here until you beat them.',
  // (The recheck's n10: a rival called here who did not ride this race, as when a duel took the place: named with a
  // stop, so the call can always be stopped.)
  'details.race.heldAway': '{name} is your rival here. They did not ride this race.',
  // (Round 12, r1, n10: said aloud as the pick is made or stopped.)
  'details.race.calledSay': '{name} is your rival here now.',
  'details.race.stoppedSay': '{name} is no longer your rival here.',
  // (The recheck's n15, n25: a press the game refused is said, never silent.)
  'details.race.refusedSay': '{name} cannot be your rival here. Only a ghost faster than your best can.',
  // Your run.
  'details.run.wreck': '{m} down',
  'details.run.wiped': 'Wiped out',
  'details.run.medal': 'Medal for your time',
  'details.run.medalName': ' {medal}',
  'details.run.points': 'Points',
  // Round 12 (R1, R5): the points left the results' moment for this line, with what the trick chains paid: the run's
  // combo called in the run is said here once a busy moment dropped it.
  'details.run.pointsChains': '{n} · {chains} from trick chains',
  'details.run.pointsBest': '{n}, your best here',
  'details.run.pointsChainsBest': '{n}, your best here · {chains} from trick chains',
  // (r1, q1's notes item 14: a mountain's first run, where no best can be named.)
  'details.run.pointsFirst': '{n}, your first run here',
  'details.run.pointsChainsFirst': '{n}, your first run here · {chains} from trick chains',
  // (Round 12, q2, the critics' recheck s1: your best score here, set before the update and not yet beaten, is the bar;
  // it says so, as an old best time does: title.ride.goalBestOld.)
  'details.run.pointsOld': '{n} · your best from before the update: {best}',
  'details.run.pointsChainsOld': '{n} · your best from before the update: {best} · {chains} from trick chains',
  // (Round 12, R1: each stage against the last run, under the clock its card said: where the time went.)
  'details.stage.quicker': '{gap} quicker than last time',
  'details.stage.slower': '{gap} slower than last time',
  'details.stage.same': 'Same as last time',
  'details.stage.falls': { one: '1 fall', other: '{n} falls' },
  // (As the run's own chips say a piece not made: "Great Leap missed", "Missed the split".)
  'details.stage.lost': '{piece} missed',
  'details.run.falls': 'Falls',
  'details.run.saves': 'Saved by the lantern',
  'details.run.survived': 'Survived',
  'details.run.charms': 'Charms taken',
  'details.run.and': '{list} and {last}',
  'details.run.chain': 'Best trick chain',
  'details.run.chainPoints': '{n} points',
  'details.run.perfects': 'Perfect landings',
  'details.run.inARow': 'Perfect landings in a row',
  // (Before run 3 the HUD says "Good landing", perfect landings being taught on run 3: Details says the same. The sixth
  // reader round read "Perfect landings 6" beside a ride that never said perfect.)
  'details.run.good': 'Good landings',
  'details.run.goodRow': 'Good landings in a row',
  'details.run.air': 'Longest air',
  'details.run.record': '{v}, a record',
  'details.run.ladder': 'The {mountain} ladder',
  'details.run.top': 'Top of the ladder',
  'details.run.place': '{place} of {of}',
  'details.run.placeUp': '{place} of {of}, up {up}',
  'details.run.notYet': 'Not on it yet',
  // (Round 10, wave B, the fifth reader round: "Medals held here" under "Medal for your time: Bronze" read as this
  // run's; they are the best held on the mountain.)
  'details.run.medals': 'Your best medals here',
  'details.run.none': 'None yet',
  'details.run.stars': 'Stars',
  'details.run.starsOf': '{got} of {of} stars',
  'details.run.starsNew': '{got} of {of} stars, {fresh} new',
  // What it paid: the sum, then one line.
  // (Round 10, wave B: the run's own pay; what a page opened, gifts too, is listed under it, and the results add both.)
  'details.paid.gifts': '+{n} gifts from the run',
  'details.paid.doubled': '+{n} gifts from the run, doubled',
  // (Round 12, r1 item 8: a new best time pays more, inside the run's own gifts; the ad doubles only the rest.)
  'details.paid.best': 'A new best time: {gifts} of those gifts.',
  // (Round 12, r1, n31 and n48: the ad doubled the rest of the run's gifts, not this.)
  'details.paid.bestKept': '+{gifts} gifts for a new best time, not doubled',
  'details.paid.xp': '+{n} XP',
  'details.paid.first': 'Gifts buy sleds and hats in the garage.',
  // (Round 10, wave B, DECISIONS 425: every other gift the run paid, a line each, in plain words, so Details and the
  // Garage door add up: the ladder's prizes are said as what they are for before the ladder is named. ui/paid.ts.)
  'details.paid.level': '+{gifts} gifts from level {n}',
  // (As level rewards name it: "This Month: First Snow ... 8 of its 10 rewards"; "chapter" was read as a new thing.)
  'details.paid.month': '+{gifts} gifts from this month’s rewards',
  'details.paid.missions': { one: '+{gifts} gifts from a mission', other: '+{gifts} gifts from {n} missions' },
  'details.paid.top': '+{gifts} gifts for the fastest time here',
  // (Round 11, clear3: a medal is the ladder's, named at run 11; before it, "for your medals here" named a thing no
  // screen had shown. The times they are for.)
  'details.paid.medalsPlace': { one: '+{gifts} gifts for your times and place here', other: '+{gifts} gifts for your times and place here' },
  'details.paid.medals': { one: '+{gifts} gifts for your times here', other: '+{gifts} gifts for your times here' },
  'details.paid.place': '+{gifts} gifts for your place here',
  'details.paid.stars': { one: '+{gifts} gifts for a new star', other: '+{gifts} gifts for {n} new stars' },
  // (Before stars are named, run 13: what a star is, the word list's own line.)
  'details.paid.goals': { one: '+{gifts} gifts for a goal on {mountain}', other: '+{gifts} gifts for {n} goals on {mountain}' },
  'details.paid.duel': '+{gifts} gifts for beating {name}',
  'details.paid.crown': '+{gifts} gifts for the last race',
  'details.paid.day': '+{gifts} gifts for day {n} of riding',
  // (Round 11, clear3: the run's, not the wallet: "233 gifts in all" read as everything the player had.)
  'details.paid.all': '{gifts} gifts this run in all',
  'details.paid.most': 'Most of it for {what}.',
  // ...what most of the XP was for, by its source (game/rank.ts xpTicks and settleSpine).
  'details.for.finish': 'finishing the run',
  'details.for.stages': 'the stages you rode',
  'details.for.place': 'the riders you beat',
  'details.for.pass': 'the ghosts you overtook',
  'details.for.tricks': 'your tricks',
  'details.for.setPiece': 'the challenges on the course',
  'details.for.showdown': 'your races',
  'details.for.charm': 'a new charm',
  'details.for.mission': 'your missions',
  'details.for.rung': 'climbing the ladder',
  'details.for.medal': 'your medals',
  'details.for.star': 'your stars',
  'details.for.duel': 'your race with one of The Twelve',
  'details.for.crown': 'the last race',
  'details.for.best': 'your new best',
  'details.for.contract': 'today’s goals',
  'details.for.calendar': 'riding today',
  'details.for.league': 'your league place',
  'details.for.firstOfDay': 'your first run today',
  // What opened, and what is next.
  'details.opened': 'Opened: {list}.',
  'details.stickers': { one: '1 sticker for the album.', other: '{n} stickers for the album.' },
  'details.goals': { one: 'You met 1 of today’s goals.', other: 'You met {n} of today’s goals.' },
  'details.goals.all': 'You met all three of today’s goals.',
  'details.league': 'Your league place: {place}.',
  'details.streak': '{n} days in a row.',
  'details.spare': 'You earned a spare day. It saves your streak if you miss one.',
  // (Round 11, clear3: beaten to the line, as the results count it.)
  'details.next.mountain': { one: 'Beat 1 more ghost to the line to open {mountain}.', other: 'Beat {n} more ghosts to the line to open {mountain}.' },
  'details.next.sled': 'The {sled} costs {price} gifts. {left} more to go.',
  'details.next.sledLeft': 'The {sled}: {left} gifts to go.',
  // (Round 10, wave B: "ready in the garage" read as given; three reader rounds asked.)
  'details.next.ready': 'You can buy the {sled} now.',
  'details.next.open': 'Open the Garage',
  'details.next.openAria': 'Open the garage at the {sled}',
  // Missions.
  'details.mission.doneNow': 'Done this run, ',
  'details.mission.done': 'Done',
  'details.mission.of': '{v} of {t}',
  // (Round 12, R1, R5: a score mission says this run's points beside its best, as the run no longer counts them.)
  'details.mission.ofRun': '{v} of {t} · {run} this run',
  'details.mission.swap': 'Swap Mission',
  'details.mission.swapAria': 'Swap the mission: {text}',
  'details.mission.swapped': 'Mission swapped.',
  // The game layer's lines, by what they count (game/rank.ts): what each part of a run paid, and what it gave.
  // ("Level" for a page: a page is the level after it, a fresh save being level 1.)
  'details.tick.finished': 'Finished',
  'details.tick.stages': { one: '1 stage line', other: '{n} stage lines' },
  'details.tick.behind': '{n} behind you',
  'details.tick.passed': '{n} passed',
  'details.tick.tricks': { one: '1 trick', other: '{n} tricks' },
  'details.tick.challenges': { one: '1 challenge', other: '{n} challenges' },
  'details.tick.races': { one: '1 race won', other: '{n} races won' },
  'details.tick.charm': 'A new charm',
  'details.tick.missions': { one: '1 mission', other: '{n} missions' },
  'details.tick.rungs': { one: '1 place up the ladder', other: '{n} places up the ladder' },
  'details.tick.medals': 'Medals',
  'details.tick.stars': { one: '1 star', other: '{n} stars' },
  'details.tick.crown': 'The last race',
  'details.tick.duelWon': 'A race with The Twelve, won',
  'details.tick.duel': 'A race with The Twelve',
  'details.tick.best': 'A new best time',
  'details.tick.page': 'Level {n}',
  'details.tick.goals': 'Today’s goals',
  'details.tick.day': 'Day {n} of riding',
  'details.tick.league': 'League: {place}',
  'details.tick.firstOfDay': 'Your first run today',
  'details.grant.fitted': 'Your {name}: runners and deck fitted',
  'details.grant.back': 'You had the {name} already: {n} gifts back',
  'details.gain.streak': { one: 'Day 1 of riding', other: '{n} days in a row' },
  'details.gain.saved': '{n} days in a row: your spare day saved it',
  'details.gain.spare': 'You earned a spare day',
  'details.gain.league': 'League: {place} in division {div}',
  'details.gain.month': '{name}: reward {n}',
  // The ladder and the medals, as the results' hooks and Details say them (game/ladder.ts). The ladder is named from
  // run 11 (game/reached.ts): these lines show only where the ladder is reached.
  'details.ladder.rank': '{place} of {of}',
  'details.ladder.next': 'Next: {name}, {figure}',
  'details.ladder.nextUp': '{head}, {gap} up',
  'details.climb.medalStage': '{medal} in stage {n}',
  'details.climb.medalRun': '{medal} on the whole run',
  'details.climb.medals': { one: '1 new medal', other: '{n} new medals' },
  'details.climb.top': 'Top of the {mountain} ladder. You beat all {n} riders.',
  'details.climb.beat': 'You beat {name}.',
  'details.climb.beatMore': 'You beat {name} and {n} more.',
  'details.climb.both': '{who} {one}.',
  'details.climb.one': '{one}.',
  'details.climb.rung': '{gap} from {name} and {place} place.',
  'details.climb.gold': '{gap} from gold in stage {n}.',
  // A split against your best, a row of medals, a gift figure (ui/results.ts).
  'details.split.level': ', level with your best',
  'details.split.ahead': ', {gap} ahead of your best',
  'details.split.behind': ', {gap} behind your best',
  'details.medal.stage': 'stage {n} {medal}',
  'details.medal.run': 'whole run {medal}',
  'details.gifts': '{n} gifts',
  'details.giftsTail': '{n} gifts {tail}',
  // Keep this run.
  'details.keep.challenge': 'Challenge a Friend',
  'details.keep.watch': 'Watch Your Run',
  'details.keep.clip': 'Save Clip',
  // (A wreck short of the town: the rest of the way, outside the race. Three words at most on a button.)
  'details.keep.home': 'Ride Home',
} as const satisfies Deck;

export const td = deckOf(DETAILS);
