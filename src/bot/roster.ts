// The signature riders: twelve ghosts with a face, a hat, a sled and a way of riding that shows in their
// recorded runs. The pool generator gives each of them a run on every mountain at their own level, ridden
// by the bot with their style's traits, so a rider who dashes every lantern, or never leaves the safe
// line, really did that on the run you race. The rest of a pool is the crowd: generated handles.
//
// Pure data and pure functions: the bot reads it in a worker and in node, so nothing here touches the DOM.

/** The silhouette a ghost's head carries. Read from behind at 30 m, so each one is a different outline. */
export type HatKind =
  | 'hood' // a tall pointed felt hood
  | 'antlers' // a round hood with two stubby antlers
  | 'topknot' // a tied topknot of hair with a band
  | 'brim' // a wide flat brim
  | 'stovepipe' // a tall narrow top hat
  | 'bobble' // a beanie with a huge pom
  | 'beak' // a hood with a long beak-like peak
  | 'lantern' // a headband carrying a small lantern on a hook
  | 'horns' // a helm with two curled horns
  | 'aviator' // an earflap cap with goggles on top
  | 'foxears' // a hood with two tall pointed ears
  | 'crown'; // a jagged crown

/** A small glyph on the rider's name tag and its tail ribbon. */
export type Emblem = 'snowflake' | 'leaf' | 'flame' | 'petal' | 'bell' | 'star' | 'feather' | 'moon' | 'fang' | 'bolt' | 'wave' | 'crown';

/** How a rider rides, which the bot's traits carry into the record (see `styleTraits`). */
export type RideStyle =
  | 'master' // everything, cleanly: every lantern spent where it pays, every line taken
  | 'racer' // the clock and nothing else: tucked on every straight, every set piece tried, every lantern a dash (the pools' fast end)
  | 'liner' // the cleanest line on the mountain, few tricks, rarely falls, spends only spare lanterns on straights
  | 'dasher' // spends every lantern the moment it lights
  | 'stunt' // spins and flips everything with air under it
  | 'hoarder' // keeps its lanterns as wards and rides through what would floor anyone else
  | 'collector' // chases every light, wide and greedy
  | 'sky' // pops every kicker for the lights up high and the sky gates
  | 'drafter' // sits in slipstreams and slingshots past (no pool rider yet: a pool is ridden alone)
  | 'grinder' // takes every rail (no pool rider yet: the bot leaves rails alone)
  | 'bold' // the fork's risk route, the squeezes, the long way round
  | 'wild'; // very fast and falls a lot

export interface Rider {
  /** Stable id: never shown, used in saves (grudges, mastery). */
  key: string;
  /** The name on the tag and in the race (fits the run record's 16-character rule). */
  name: string;
  hat: HatKind;
  emblem: Emblem;
  /** The rider's own colour: its emblem, its tail ribbon and the edge of its tag. The body stays spectral. */
  accent: string;
  /** The sled it rides (sleds.ts id). */
  sled: number;
  style: RideStyle;
  /** 0..1, where the bot's skill sits for this rider's runs. */
  skill: number;
  /** Mountain index it calls home: it rides there a touch better. */
  home: number;
  /** One line for the rider's card. */
  bio: string;
  /** Short lines in the race: when it passes you, when you pass it, when it beats you, when you beat it. */
  says: { pass: readonly string[]; passed: readonly string[]; won: readonly string[]; lost: readonly string[] };
}

export const ROSTER: readonly Rider[] = [
  {
    key: 'crown', name: 'The Hollow King', hat: 'crown', emblem: 'crown', accent: '#E8D9FF', sled: 3, style: 'master', skill: 1, home: 4,
    bio: 'Holds the top of every ladder and has never been seen to fall.',
    says: { pass: ['Kneel, little sled.', 'Make way.'], passed: ['Bold.', 'Enjoy the view.'], won: ['As it always is.'], lost: ['Again. Tomorrow.'] },
  },
  {
    key: 'mila', name: 'Mila Frost', hat: 'hood', emblem: 'snowflake', accent: '#BFE6FF', sled: 0, style: 'liner', skill: 0.92, home: 1,
    bio: 'Rides Frostfang like she drew it. Never wastes a metre.',
    says: { pass: ['Mind the ice.', 'Too wide.'], passed: ['Enjoy it while it lasts.', 'Hm.'], won: ['Cold as ever.'], lost: ['Well ridden.'] },
  },
  {
    key: 'suki', name: 'Suki Ember', hat: 'topknot', emblem: 'flame', accent: '#FFB38A', sled: 3, style: 'dasher', skill: 0.86, home: 2,
    bio: 'Lights a lantern, spends it. Lights another. Spends it.',
    says: { pass: ['Burn bright!', 'Keep up!'], passed: ['I was saving that.', 'Not for long.'], won: ['Too slow, cinder.'], lost: ['Rematch. Now.'] },
  },
  {
    key: 'ivo', name: 'Ivo Crag', hat: 'horns', emblem: 'fang', accent: '#F2C18D', sled: 1, style: 'bold', skill: 0.82, home: 2,
    bio: 'Takes the fork’s ice and the narrowest squeeze. Every time.',
    says: { pass: ['Long way round!', 'Up here!'], passed: ['Lucky line.', 'Grr.'], won: ['Fortune and the brave.'], lost: ['Next time the ice.'] },
  },
  {
    key: 'kaito', name: 'Kaito Mori', hat: 'brim', emblem: 'petal', accent: '#FFC9DA', sled: 1, style: 'stunt', skill: 0.8, home: 3,
    bio: 'Spins everything with air under it, and lands most of it.',
    says: { pass: ['Watch this.', 'Spin it!'], passed: ['Style points, though.'], won: ['Clean landing.'], lost: ['You flew well.'] },
  },
  {
    key: 'wren', name: 'Old Wren', hat: 'stovepipe', emblem: 'bell', accent: '#E6E0C8', sled: 2, style: 'hoarder', skill: 0.72, home: 0,
    bio: 'Keeps every lantern lit. Hit a tree? Wren rides on.',
    says: { pass: ['Slow and lit.', 'Steady now.'], passed: ['Go on then.'], won: ['Patience, child.'], lost: ['Ha. Well done.'] },
  },
  {
    key: 'tavi', name: 'Tavi Rook', hat: 'beak', emblem: 'feather', accent: '#C7D0FF', sled: 4, style: 'sky', skill: 0.7, home: 1,
    bio: 'Pops every kicker for the lights up high. Knows every sky gate.',
    says: { pass: ['Up here!', 'Caw.'], passed: ['Ground’s overrated.'], won: ['Sky line wins.'], lost: ['Should have flown.'] },
  },
  {
    key: 'nessa', name: 'Nessa Lumen', hat: 'lantern', emblem: 'moon', accent: '#FFE7A8', sled: 5, style: 'bold', skill: 0.64, home: 3,
    bio: 'Carries her own lantern, and takes the ice, the squeeze and the long way round.',
    says: { pass: ['This way’s brighter!', 'Through here!'], passed: ['Light the way.'], won: ['Followed the lights home.'], lost: ['Bright run.'] },
  },
  {
    key: 'juno', name: 'Juno Vale', hat: 'bobble', emblem: 'star', accent: '#FFD1F0', sled: 0, style: 'collector', skill: 0.56, home: 0,
    bio: 'Every light on the mountain is hers. She will go a long way for one.',
    says: { pass: ['Mine!', 'Shiny!'], passed: ['You missed some.'], won: ['Got them all.'], lost: ['Fair. Shiny run.'] },
  },
  {
    key: 'pip', name: 'Pip Thistle', hat: 'aviator', emblem: 'bolt', accent: '#D9F2A6', sled: 3, style: 'wild', skill: 0.5, home: 1,
    bio: 'Fastest thing on two runners for thirty seconds at a time.',
    says: { pass: ['Wheee!', 'Coming through!'], passed: ['Oops.'], won: ['Didn’t even fall!'], lost: ['Fell. Twice.'] },
  },
  {
    key: 'bram', name: 'Bram Oakhollow', hat: 'antlers', emblem: 'leaf', accent: '#CFE8B8', sled: 2, style: 'liner', skill: 0.4, home: 0,
    bio: 'Pinecrest born. Rides it slow, rides it all.',
    // (Round 8: lines for any hour. "Afternoon." and "Lovely day." were said on Lanternfall's night and every other hour.)
    says: { pass: ['Steady on.', 'Nice and easy.'], passed: ['After you.'], won: ['Steady wins.'], lost: ['Good on you.'] },
  },
  {
    key: 'rosa', name: 'Rosa Quill', hat: 'foxears', emblem: 'wave', accent: '#FFC4B3', sled: 1, style: 'stunt', skill: 0.3, home: 3,
    bio: 'Learning everything at once, mostly upside down.',
    says: { pass: ['Hi!', 'Look, I’m winning!'], passed: ['Aw.'], won: ['I won? I won!'], lost: ['Teach me that.'] },
  },
];

/** Round 9: a new mountain's home riders (the brief's decision 7: The Twelve stays twelve, with homes 0 to 4). Named,
 *  with looks, a style and a skill, riding their own mountain's pool alone (`home` its index in MOUNTAINS); never a
 *  duel, so no showdown, page or ladder of The Twelve's knows them. The mastery board has a star for each. */
export const HOME_RIDERS: readonly Rider[] = [
  // The Old Run (index 5): the hotel's own.
  {
    key: 'orsolo', name: 'Count Orsolo', hat: 'stovepipe', emblem: 'moon', accent: '#E9DCC4', sled: 4, style: 'racer', skill: 0.86, home: 5,
    bio: 'Rode the first race on the Old Run in a borrowed coat. Still wears it.',
    says: { pass: ['After you. No, after me.', 'Mind the glaze.'], passed: ['Splendid.', 'Hm. Bold.'], won: ['As in the old days.'], lost: ['Well taken, well taken.'] },
  },
  {
    key: 'fennick', name: 'Gus Fennick', hat: 'aviator', emblem: 'star', accent: '#D8E6F2', sled: 2, style: 'liner', skill: 0.76, home: 5,
    bio: 'Kept the Old Run’s ice for forty winters. Knows where every bend wants him.',
    says: { pass: ['High on the wall.', 'Too low.'], passed: ['Ice remembers.', 'Fair.'], won: ['Forty winters.'], lost: ['You rode it right.'] },
  },
  {
    key: 'lotte', name: 'Lotte Bell', hat: 'bobble', emblem: 'bell', accent: '#F2E2FF', sled: 0, style: 'collector', skill: 0.58, home: 5,
    bio: 'The bellringer’s daughter. Rings every bell on the way down, and counts them.',
    says: { pass: ['Ding!', 'Six bells!'], passed: ['Oh!', 'You missed one.'], won: ['Every bell!'], lost: ['Again? Again!'] },
  },
  // Gullhaven (index 6): the cape's own.
  {
    key: 'ina', name: 'Ina Corrie', hat: 'aviator', emblem: 'feather', accent: '#DCE8EE', sled: 3, style: 'sky', skill: 0.87, home: 6,
    bio: 'Learned to fly the geos before she could ride the path. Has never ridden the path.',
    says: { pass: ['The wind has me.', 'Up you come.'], passed: ['Nice lift.', 'Hm.'], won: ['Nine gullies, nine flights.'], lost: ['You read the wind.'] },
  },
  {
    key: 'tam', name: 'Tam Skerry', hat: 'brim', emblem: 'wave', accent: '#E6DCC8', sled: 1, style: 'liner', skill: 0.74, home: 6,
    bio: 'Lights the beacon every storm night. Rides the clifftop path the way he walks it.',
    says: { pass: ['Mind the fence.', 'Steady on.'], passed: ['Fair wind.', 'Go on, then.'], won: ['The path knows me.'], lost: ['Well flown.'] },
  },
  {
    key: 'grizel', name: 'Grizel Ness', hat: 'bobble', emblem: 'moon', accent: '#F0E6F6', sled: 0, style: 'collector', skill: 0.6, home: 6,
    bio: 'Mends nets in the sheds all winter. Counts the gulls in every gully on the way down.',
    says: { pass: ['Gulls!', 'Hold on!'], passed: ['Oh, the wind!', 'Watch the lip.'], won: ['Every gull counted.'], lost: ['Next storm.'] },
  },
  // Gablefall (index 7): the town's own.
  {
    key: 'wren', name: 'Wren Slater', hat: 'brim', emblem: 'bell', accent: '#E4DCD0', sled: 2, style: 'stunt', skill: 0.86, home: 7,
    bio: 'Mends the slates she rides. Has not set a runner in the street since she was seven.',
    says: { pass: ['Roof to roof!', 'Up here!'], passed: ['Good hop.', 'Hm, the street.'], won: ['Never touched the cobbles.'], lost: ['You stomped them all.'] },
  },
  {
    key: 'abel', name: 'Abel Thorne', hat: 'hood', emblem: 'star', accent: '#DDE4EC', sled: 4, style: 'liner', skill: 0.73, home: 7,
    bio: 'Rings the noon bells and sleds down for his dinner. Never misses an alley, never hurries one.',
    says: { pass: ['Mind the chimneys.', 'Steady.'], passed: ['Well rung.', 'After you.'], won: ['The bells keep time.'], lost: ['A fair ride.'] },
  },
  {
    key: 'hettie', name: 'Hettie Lamb', hat: 'bobble', emblem: 'snowflake', accent: '#F2E2D8', sled: 0, style: 'collector', skill: 0.58, home: 7,
    bio: 'Takes the bread round by sled before it is light. Knows every lit window on the way to the river.',
    says: { pass: ['Fresh loaves!', 'Coming through!'], passed: ['Oh, the market!', 'Mind the barrows.'], won: ['Every window counted.'], lost: ['Back for the second batch.'] },
  },
];

const BY_NAME = new Map([...ROSTER, ...HOME_RIDERS].map((r) => [r.name, r]));
// (Two riders share the key 'wren': Old Wren of The Twelve, and Gablefall's Wren Slater. A key asked for is The Twelve's.)
const BY_KEY = new Map([...HOME_RIDERS, ...ROSTER].map((r) => [r.key, r]));

/** The signature rider behind a ghost's name (one of The Twelve, or a mountain's home rider), or null for the crowd. */
export function riderByName(name: string | null | undefined): Rider | null {
  return (name && BY_NAME.get(name)) || null;
}

export function riderByKey(key: string | null | undefined): Rider | null {
  return (key && BY_KEY.get(key)) || null;
}

/** A rider's skill on one mountain: a touch better at home. */
export function riderSkill(r: Rider, mountain: number): number {
  const s = r.skill + (r.home === mountain ? 0.05 : 0);
  return s > 1 ? 1 : s;
}
