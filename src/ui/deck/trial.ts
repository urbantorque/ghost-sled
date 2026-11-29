import { ChaosEvent, Mood, eventInfo, moodInfo } from '../../sim/chaos';
import type { Trial } from '../../game/trial';
import { type Deck, deckOf } from './index';
import { hourWords, mountainName, mountainShort } from './names';

// The Trial's words (round 10, wave B): its rule by the week's measure, its name from the week's keys, and every line a
// screen says of it (its start on the HUD, its stage line, its results, its room and title rows). game/trial.ts trialFor()
// keeps the words it was digested with (tests/five.test.ts), and no screen shows them: the screens build the Trial's
// name and rule here, from the week's mountain, mirror, sky, measure and family.

export const TRIAL = {
  // ---- the rule, by the week's measure, and the family dealt
  'trial.rule.time': 'Fastest to the line',
  'trial.rule.clean': 'Fastest without a fall',
  'trial.rule.score': 'Most points',
  'trial.rule.perfects': 'Most perfect landings',
  'trial.only': '{rule}, {family} charms only',
  'trial.family.speed': 'speed',
  'trial.family.style': 'style',
  'trial.family.survival': 'survival',
  // ---- the name: where, turned around or haunted, and its sky
  'trial.mirrored': 'Mirrored {name}',
  'trial.haunted': 'Haunted {name}',
  'trial.sky': '{name} {sky}',
  'trial.mood.blizzard': 'in a blizzard',
  'trial.mood.lantern': 'on a Lantern Night',
  'trial.mood.glassice': 'on glass ice',
  'trial.mood.comet': 'under a comet',
  'trial.mood.powder': 'on a Powder Day',
  'trial.event.avalanche': 'with an avalanche',
  'trial.event.yeti': 'with a yeti crossing',
  'trial.event.giftstorm': 'in a light storm',
  'trial.event.ghosttrain': 'with the Spirit Train',

  // ---- figures in the week's measure
  'trial.medal.1': 'Bronze',
  'trial.medal.2': 'Silver',
  'trial.medal.3': 'Gold',
  'trial.points': { one: '1 point', other: '{n} points' },
  'trial.perfects': { one: '1 perfect landing', other: '{n} perfect landings' },
  /** The unit under the results' big figure. */
  'trial.unit.points': 'points',
  'trial.unit.perfect': 'perfect landing',
  'trial.unit.perfects': 'perfect landings',
  'trial.faster': '{s} s faster',
  'trial.more': '{n} more',
  'trial.with.time': 'in {figure}',
  'trial.with.count': 'with {figure}',

  // ---- the start, on the HUD's card: the rule, and the family dealt or the week's name
  'trial.start': 'Trial: {rule}',
  'trial.start.family': '{family} charms only',

  // ---- the stage line in a run: the next medal the run can still take
  'trial.stage.fell': 'You fell: no medal',
  'trial.stage.under': '{medal} under {time}',
  'trial.stage.past': 'Past the bronze time',
  'trial.stage.gold': 'Gold reached',
  'trial.stage.perfects': '{n} of {of} for {medal}',
  'trial.stage.at': '{medal} at {figure}',

  // ---- the results' line (Details and the race line), and what they lead with
  'trial.line.gold': 'Trial: Gold.',
  'trial.line.goldWith': 'Trial: Gold {with}.',
  'trial.line.at': '{medal} at {figure}',
  'trial.line.noFall': 'Trial: {at}. Ride it without a fall.',
  'trial.line.finish': 'Trial: {at}. Finish to take a medal.',
  'trial.line.medal': 'Trial: {medal} {with}. {at}',
  'trial.line.none': 'Trial: {figure}. {at}',
  'trial.line.short': '{head}, {short}.',
  'trial.line.end': '{head}.',
  'trial.moment.word': '{medal} in the Trial',
  'trial.moment.fell': 'You fell: no medal',
  'trial.moment.finish': 'Finish to take a medal',
  'trial.moment.inside': '{s} s inside gold',
  'trial.moment.off': '{s} s off {medal}',
  'trial.moment.short': '{n} short of {medal}',

  // ---- the results' one button after a Trial's run: ride it again, and the medal to take next
  'trial.again': 'Ride the Trial',
  'trial.again.held': 'Gold held',
  'trial.again.heldBest': 'Gold held. Your best: {figure}',
  'trial.again.at': '{medal} at {figure}',
  'trial.again.aria': 'Ride this week’s Trial again: {name}. {sub}.',
} as const satisfies Deck;

export const ttr = deckOf(TRIAL);

/** The week's Trial as a screen says it: its name ("Mirrored Ember Peak in a blizzard") and its rule ("Most points,
 *  style charms only"), from its keys. */
export function trialWords(t: Pick<Trial, 'mountain' | 'mirror' | 'sky' | 'chaos' | 'family' | 'measure'>): { name: string; rule: string } {
  // ("Mirrored Old Run", not "Mirrored The Old Run".)
  let name = /^The /.test(mountainName(t.mountain)) ? mountainShort(t.mountain) : mountainName(t.mountain);
  if (t.chaos.mood === Mood.Haunted) name = ttr('trial.haunted', { name });
  if (t.mirror) name = ttr('trial.mirrored', { name });
  const mood = `trial.mood.${moodInfo(t.chaos.mood).key}`;
  const event = `trial.event.${eventInfo(t.chaos.event).key}`;
  const sky =
    t.sky === 'mood' && mood in TRIAL
      ? ttr(mood as keyof typeof TRIAL)
      : t.sky === 'event' && t.chaos.event !== ChaosEvent.None && event in TRIAL
        ? ttr(event as keyof typeof TRIAL)
        : t.sky === 'hour'
          ? (hourWords(t.mountain)?.phrase ?? '')
          : '';
  if (sky) name = ttr('trial.sky', { name, sky });
  const rule = ttr(`trial.rule.${t.measure}`);
  return { name, rule: t.family ? ttr('trial.only', { rule, family: ttr(`trial.family.${t.family}`) }) : rule };
}

/** A medal by its number (1 bronze, 2 silver, 3 gold). */
export function medalWord(n: number): string {
  return n >= 1 && n <= 3 ? ttr(`trial.medal.${n}` as 'trial.medal.1') : '';
}
