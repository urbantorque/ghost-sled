import { ROSTER } from '../../bot/roster';
import { type Deck, deckOf } from './index';
import { MECH, type MechId, tm } from './mech';

// The closed data's display words, by key (round 10, wave B). The sim, the bot and the ghost pools keep their own names,
// lines and rules, and never change (the five ride byte for byte); no screen shows them any more. A screen asks here by
// the thing's key: a mountain's id, a set piece's key, a charm's key, a trick's key, a sled's key, a mood's or an
// event's key, a rider's key. A thing whose data has no key (a stage, a cairn, a title a save wears) is found by its
// name's slug (`slugOf`), which never changes either. scripts/playtest/r10-held.ts holds it: no file outside the closed
// data reads a display field of it (tests/decknames.test.ts).
//
// The voice is ART.md 10's: names keep their capitals, a line says what the thing does, the boost is the act and the
// lantern is the meter (never dash, never ward), a perfect landing is never a stomp, a fall is never a get-up.

export const NAMES = {
  // ---------------------------------------------------------------- the mountains: a name, a short name, its one line
  'mountain.pinecrest': 'Pinecrest',
  'mountain.pinecrest.short': 'Pinecrest',
  'mountain.pinecrest.line': 'Pine woods and big jumps',
  'mountain.frostfang': 'Frostfang Glacier',
  'mountain.frostfang.short': 'Frostfang',
  'mountain.frostfang.line': 'Glass ice and big drops',
  'mountain.ember': 'Ember Peak',
  'mountain.ember.short': 'Ember',
  'mountain.ember.line': 'Ash snow on a volcano',
  'mountain.sakura': 'Sakura Ridge',
  'mountain.sakura.short': 'Sakura',
  'mountain.sakura.line': 'Blossom slopes in spring',
  'mountain.lanternfall': 'Lanternfall',
  'mountain.lanternfall.short': 'Lanternfall',
  'mountain.lanternfall.line': 'The town of lanterns',
  'mountain.oldrun': 'The Old Run',
  'mountain.oldrun.short': 'Old Run',
  'mountain.oldrun.line': 'An old ice track',
  'mountain.gullhaven': 'Gullhaven',
  'mountain.gullhaven.short': 'Gullhaven',
  'mountain.gullhaven.line': 'A sea town on the wind',
  'mountain.gablefall': 'Gablefall',
  'mountain.gablefall.short': 'Gablefall',
  'mountain.gablefall.line': 'Ride the roofs of a town',
  'mountain.daily': 'Today’s Race',
  'mountain.daily.short': 'Today’s Race',
  'mountain.daily.line': 'A new mountain every day',
  'mountain.cup': 'Weekly Cup',
  'mountain.cup.short': 'Weekly Cup',
  'mountain.cup.line': 'One mountain all week',
  /** A named mountain ridden turned around (the word list's "mirrored"). */
  'mountain.mirrored': '{name}, mirrored',

  // ---------------------------------------------------------------- each mountain's other hour: its name, and how a line says it
  'hour.day': 'Day',
  'hour.day.phrase': 'by day',
  // (Round 10, wave B: a mountain whose day is no day says its own. Frostfang rides a blue hour into night and dawn, so
  // "Day" beside "Noon" read as one hour twice.)
  'hour.frostfang.base': 'Twilight',
  'hour.frostfang.basePhrase': 'at twilight',
  'hour.pinecrest': 'Dusk',
  'hour.pinecrest.phrase': 'at dusk',
  'hour.frostfang': 'Noon',
  'hour.frostfang.phrase': 'at noon',
  'hour.ember': 'Night',
  'hour.ember.phrase': 'at night',
  'hour.sakura': 'Evening',
  'hour.sakura.phrase': 'in the evening',
  'hour.lanternfall': 'First Light',
  'hour.lanternfall.phrase': 'at first light',
  'hour.oldrun': 'Lamplight',
  'hour.oldrun.phrase': 'by lamplight',
  'hour.gullhaven': 'Moonrise',
  'hour.gullhaven.phrase': 'at moonrise',
  // (Round 10, wave B: plain words for the hour, "Day's End", not "Evensong".)
  'hour.gablefall': 'Day’s End',
  'hour.gablefall.phrase': 'at day’s end',
  /** A mountain at its other hour, as a prize or a card says it: "Pinecrest at dusk". */
  'hour.at': '{name} {phrase}',

  // ---------------------------------------------------------------- the stages (each mountain's three acts), by the slug of their name
  'stage.timberline-glades': 'Timberline Glades',
  'stage.mirror-lake': 'Mirror Lake',
  'stage.old-town-run': 'Old Town Run',
  'stage.serac-gate': 'The Ice Gate',
  'stage.the-crevasse-fields': 'The Crevasse Fields',
  'stage.the-fang': 'The Fang',
  'stage.cinder-gate': 'Cinder Gate',
  'stage.ash-caldera': 'Ash Caldera',
  'stage.basalt-halls': 'Basalt Halls',
  'stage.petal-steps': 'Petal Steps',
  'stage.the-thousand-torii': 'The Thousand Torii',
  'stage.temple-town': 'Temple Town',
  'stage.the-cloud-sea': 'The Cloud Sea',
  'stage.the-lamp-road': 'The Lamp Road',
  'stage.firstlight': 'Firstlight',
  'stage.the-hotel-straights': 'The Hotel Straights',
  'stage.the-labyrinth': 'The Labyrinth',
  'stage.the-horseshoe': 'The Horseshoe',
  'stage.the-cape': 'The Cape',
  // (Round 10, wave B: "gap" was three things on one mountain, the jump, the stage and the stacks' gaps.)
  'stage.the-geos': 'The Sea Cliffs',
  'stage.the-harbour-road': 'The Harbour Road',
  'stage.church-hill': 'Church Hill',
  'stage.the-market': 'The Market',
  'stage.the-water-stairs': 'The Water Stairs',
  /** A stage the deck does not hold (none today): its number. */
  'stage.n': 'Stage {n}',

  // ---------------------------------------------------------------- the set pieces: a name, and its goal as the board says it
  'piece.firstdrop': 'The First Drop',
  'piece.firstdrop.goal': 'Fly all three rings',
  'piece.mirror': 'Mirror Lake',
  'piece.mirror.goal': 'Hold one long drift across the ice',
  'piece.oldtown': 'Old Town',
  'piece.oldtown.goal': 'Land each jump perfectly through the town',
  // (Round 11, clear3: a set piece's own name, never its stage's, so a stage card is not read as the piece's ("Serac Gate
  // 0:41.2"). And plain words: what a serac is was the readers' first question.)
  'piece.seracgate': 'The Ice Bridge',
  'piece.seracgate.goal': 'Outrun the bridge as it falls',
  'piece.crevasse': 'The Cable Cars',
  'piece.crevasse.goal': 'Catch the ropeway down the crevasse',
  'piece.cavern': 'The Ice Cavern',
  'piece.cavern.goal': 'Follow the lanterns out to the dawn',
  'piece.cindergate': 'Cinder Gate',
  'piece.cindergate.goal': 'Beat the ore train through the mountain',
  'piece.caldera': 'The Caldera Leap',
  'piece.caldera.goal': 'Jump the caldera to the far shelf',
  'piece.emberstreet': 'Ash Market',
  'piece.emberstreet.goal': 'Thread the swinging lanterns to the line',
  'piece.petals': 'Petal Steps',
  'piece.petals.goal': 'Land three steps perfectly',
  'piece.blossomleap': 'The Blossom Leap',
  'piece.blossomleap.goal': 'Land the trick over the orchards',
  'piece.temple': 'Temple Town',
  'piece.temple.goal': 'Ring every bell down to the square',
  'piece.cloudsea': 'The Cloud Sea',
  'piece.cloudsea.goal': 'Follow the guide light through the cloud',
  'piece.lamproad': 'The Lamp Road',
  'piece.lamproad.goal': 'Light the lamps on both sides of the road',
  'piece.firstflame': 'The First Flame',
  'piece.firstflame.goal': 'Carry the flame to the great lantern',
  'piece.bendbells': 'The Bend Bells',
  'piece.bendbells.goal': 'Ring every bell on the ice wall',
  'piece.labyrinth': 'The Labyrinth',
  'piece.labyrinth.goal': 'Beat the split time through the Labyrinth',
  'piece.horseshoe': 'The Horseshoe',
  'piece.horseshoe.goal': 'Ride the ice wall round the Horseshoe',
  'piece.lighthouse': 'The Lighthouse',
  'piece.lighthouse.goal': 'Stay in the lighthouse beam at every mark',
  'piece.greatgeo': 'The Great Leap',
  'piece.greatgeo.goal': 'Fly the Great Leap to the far cliff',
  'piece.seastacks': 'The Sea Stacks',
  'piece.seastacks.goal': 'Thread every gap between the sea stacks',
  'piece.roofrun': 'The Roof Run',
  'piece.roofrun.goal': 'Land five roofs in a row, never the street',
  'piece.marketday': 'Market Day',
  'piece.marketday.goal': 'Land three market awnings perfectly',
  'piece.washing': 'The Washing Lines',
  'piece.washing.goal': 'Ring four washing lines over the alleys',
  // (A Daily's or a Cup's set pieces: each stage's biggest place, by its kind, and the goal of the verb it hosts.)
  'piece.kind.street': 'The Lantern Street',
  'piece.kind.lake': 'The Frozen Lake',
  'piece.kind.leap': 'The Big Leap',
  'piece.kind.bridge': 'The Span',
  'piece.kind.tunnel': 'The Tunnel',
  'piece.kind.terraces': 'The Terraces',
  'piece.host.street.gates': 'Thread every lantern gate',
  'piece.host.street.shatter': 'Jump up and ring every bell',
  'piece.host.street.steps': 'Land each jump perfectly down the street',
  'piece.host.lake.slide': 'Hold one long drift across the ice',
  'piece.host.lake.race': 'Beat the cable car across the ice',
  'piece.host.leap.rings': 'Fly all three rings',
  'piece.host.leap.surge': 'Jump the leap to the far shelf',
  'piece.host.leap.flourish': 'Land the trick over the leap',
  'piece.host.bridge.collapse': 'Outrun the bridge as it falls',
  'piece.host.tunnel.gates': 'Follow the lanterns out to the light',
  'piece.host.tunnel.race': 'Beat the cable car through the mountain',
  'piece.host.terraces.steps': 'Land three steps perfectly',
  // (The machines a race is run against, as its lines call them.)
  // (Round 11, clear3: the crevasse's cars are cable cars, as Mirror Lake's are: "ropeway" was a word to look up.)
  'piece.machine.ropeway': 'cable car',
  'piece.machine.oretrain': 'ore train',
  'piece.machine.cablecar': 'cable car',

  // ---------------------------------------------------------------- the legends (about one run in ten): a name, and what its card says
  // (By the slug of the sim's name: two mountains' legends share a key.)
  'legend.the-white-stag': 'The White Stag',
  'legend.the-white-stag.line': 'Follow the stag’s lights',
  'legend.the-lantern-fleet': 'The Lantern Fleet',
  'legend.the-lantern-fleet.line': 'A thousand lanterns rise',
  'legend.the-aurora-comes-down': 'The Aurora Comes Down',
  'legend.the-aurora-comes-down.line': 'Ride in the aurora',
  'legend.the-ghost-herd': 'The Ghost Herd',
  'legend.the-ghost-herd.line': 'Ride with the herd',
  'legend.the-cone-wakes': 'The Cone Wakes',
  'legend.the-cone-wakes.line': 'The volcano is awake',
  'legend.the-cinder-wyrm': 'The Cinder Wyrm',
  'legend.the-cinder-wyrm.line': 'Follow the wyrm’s sparks',
  'legend.the-lantern-dragon': 'The Lantern Dragon',
  'legend.the-lantern-dragon.line': 'Follow the lantern dragon',
  'legend.the-thousand-cranes': 'The Thousand Cranes',
  'legend.the-thousand-cranes.line': 'Paper cranes take flight',
  'legend.the-great-rising': 'The Great Rising',
  'legend.the-great-rising.line': 'Every lantern is rising',
  'legend.the-tall-lamplighter': 'The Tall Lamplighter',
  'legend.the-tall-lamplighter.line': 'Ride in his light',
  'legend.the-ghost-bob': 'The Ghost Bob',
  'legend.the-ghost-bob.line': 'Follow the ghost bob',
  'legend.the-ballroom-night': 'The Ballroom Night',
  'legend.the-ballroom-night.line': 'The hotel lights up',
  'legend.the-beacon-keeper': 'The Beacon Keeper',
  'legend.the-beacon-keeper.line': 'Follow his lamp',
  'legend.the-herring-lights': 'The Herring Lights',
  'legend.the-herring-lights.line': 'The fleet comes home',
  'legend.the-lamplighter': 'The Lamplighter',
  'legend.the-lamplighter.line': 'Follow his lamp',
  'legend.candlemas': 'Candlemas',
  'legend.candlemas.line': 'Every window is lit',

  // ---------------------------------------------------------------- what a run's variant asks, on its card: four words or so
  // (By the variant's family, sim/moments.ts FAMILY: a verb, or a verb and its style; `{m}` is the race's machine.)
  'play.rings.low': 'Fly all three rings',
  'play.rings.far': 'Fly the far rings',
  // (Round 11, clear5: how to reach them. Over the rider's head at the lip, 'Fly the high rings' was failed in 4 s. And
  // not "high": the lip's two masts carry the highest rings in the frame, 22 m up, and readers took those for the ask.)
  'play.rings.high': 'Jump through the rings',
  'play.slide.long': 'Hold one long drift',
  'play.slide.both': 'Drift both ways',
  'play.shatter.even': 'Ring every bell',
  'play.shatter.rising': 'Ring the rising bells',
  'play.shatter.wall': 'Ring the wall bells',
  'play.collapse.chase': 'Outrun the falling bridge',
  'play.collapse.surges': 'Race the falling bridge',
  'play.collapse.far': 'Cross before it falls',
  'play.race:sprint.even': 'Beat the {m}',
  // (Round 11, clear3: "Run down" read as riding down it.)
  'play.race:sprint.early': 'Pass the {m} early',
  'play.race:sprint.late': 'Stay ahead of the {m}',
  'play.race:chase.near': 'Catch the {m}',
  'play.race:chase.far': 'Catch the far {m}',
  'play.race:chase.pair': 'Catch both cable cars',
  // (Round 11, clear3: "thread" was not a thing a new player knew how to do; ride through, as the charm gates say it.)
  'play.gates:sit.weave': 'Ride through every gate',
  'play.gates:sit.mirror': 'Ride the far-side gates',
  'play.gates:sit.doubles': 'Ride through each pair',
  'play.gates:swing.sway': 'Thread the swinging lanterns',
  'play.gates:swing.counter': 'Thread the crossing lanterns',
  'play.gates:swing.wide': 'Thread the wide lanterns',
  'play.surge.shelf': 'Jump at 44 m/s',
  'play.surge.far': 'Boost to 47 m/s',
  'play.steps:stair.three': 'Land 3 steps perfectly',
  'play.steps:stair.row': 'Land 3 perfectly in a row',
  'play.steps:hops.three': 'Land each jump perfectly',
  'play.steps:hops.row': 'Perfect landings in a row',
  'play.flourish.spinflip': 'Land a spin and flip',
  'play.flourish.spins': 'Land two full spins',
  'play.flourish.flips': 'Land two flips',
  'play.follow.wide': 'Follow the guide light',
  'play.follow.quick': 'Follow the quick light',
  'play.follow.darts': 'Follow the darting light',
  'play.kindle.both': 'Light every lamp',
  'play.kindle.row': 'Light the dark row',
  'play.kindle.halves': 'Light each row in turn',
  'play.peal.even': 'Ring every bell',
  'play.peal.high': 'Ring the high bells',
  'play.peal.rising': 'Ring the rising bells',
  'play.split.even': 'Beat the split time',
  'play.split.quick': 'Beat a quick split',
  'play.split.clean': 'Beat the split cleanly',
  'play.glaze.hold': 'Ride the wall round',
  'play.glaze.unbroken': 'Never leave the wall',
  'play.glaze.high': 'Ride high on the wall',
  'play.beam.sweep': 'Stay in the beam',
  'play.beam.quick': 'Stay in the quick beam',
  'play.beam.narrow': 'Stay in the narrow beam',
  'play.soar.over': 'Fly to the far cliff',
  'play.soar.long': 'Fly for 6 seconds',
  'play.soar.stomp': 'Fly it, land perfectly',
  'play.chain.five': 'Land 5 roofs in a row',
  'play.chain.six': 'Land 6 roofs in a row',
  'play.chain.stomped': 'Land 5 roofs perfectly',
  'play.awnings.three': 'Land 3 awnings perfectly',
  'play.awnings.four': 'Land 4 awnings perfectly',
  'play.awnings.row': 'Land 3 in a row perfectly',
  'play.washing.four': 'Ring 4 washing lines',
  'play.washing.five': 'Ring 5 washing lines',
  'play.washing.low': 'Ring 3 low lines',
  'play.stacks.weave': 'Thread the sea stacks',
  'play.stacks.tight': 'Thread the tight gaps',
  'play.stacks.wide': 'Thread the wide stacks',
  'play.carry.still': 'Carry the flame down',
  'play.carry.wind': 'Carry it, don’t slow',
  'play.carry.ember': 'Feed the low flame',

  // ---------------------------------------------------------------- the charms: a name, what it does, its short form and its gist
  // (`does` is the books' line; `gist` two to four words, for the arches' tags and the take's callout after the name.)
  'charm.slip': 'Slipstream Lantern',
  'charm.slip.does': 'Riding behind a ghost fills your lantern.',
  // (Round 11, clear3: "wakes fill it" on run 2's first arches named a wake before its tip, and "it" pointed at nothing.)
  // (Round 12, q3: "follow for light" was read by none of m1's three Slipstream readers nor q3's two: what to follow and
  // what the light is were guesses. The act and its gain, in the lantern's own word.)
  'charm.slip.gist': 'lantern fills behind ghosts',
  'charm.comet': 'Comet’s Tail',
  'charm.comet.does': 'Boosts last longer and go faster. Your lantern never saves you.',
  // (Round 11, clear3: its gist says the trade. A reader rode it and met two wipeouts with a cell lit and no save.)
  // (Round 11, clear4: "boosts, no saves" was read two opposite ways: what the boosts gain named.)
  'charm.comet.gist': 'faster boosts, no saves',
  'charm.kite': 'Ghost Grapple',
  'charm.kite.does': 'It hooks a ghost ahead and reels you in.',
  'charm.kite.gist': 'Grapple',
  'charm.frost': 'Frost Runners',
  'charm.frost.does': 'More grip and speed on ice. Drifts on snow charge slower.',
  'charm.frost.gist': 'grip on ice',
  'charm.star': 'Avalanche',
  'charm.star.does': 'It carries you down and smashes what is in the way.',
  'charm.star.gist': 'Avalanche',
  'charm.drum': 'Drift Drum',
  'charm.drum.does': 'Drifts charge faster and pay more, but only at speed.',
  'charm.drum.gist': 'faster drifts',
  'charm.step': 'Ember Step',
  'charm.step.does': 'A boost right after a perfect landing costs half.',
  'charm.step.gist': 'cheap boosts',
  'charm.stride': 'Long Stride',
  'charm.stride.does': 'A deeper crouch, but you can hardly steer in it.',
  // (Round 11, clear3: in the lesson's own words, "Crouching is faster"; "a deep crouch" said what, not why.)
  'charm.stride.gist': 'faster crouching',
  'charm.owl': 'Owl’s Breath',
  'charm.owl.does': 'Near misses keep your combo going longer.',
  'charm.owl.gist': 'longer combos',
  'charm.hearth': 'Hearthstone',
  'charm.hearth.does': 'Your first perfect landing after a boost gives some lantern back.',
  // (Round 11, clear3: "lantern back" read as anything at all.) (Round 11, clear4: "refill after boosts" did not say what
  // refills.)
  'charm.hearth.gist': 'lantern refills after boosts',
  'charm.paper': 'Spring Runners',
  'charm.paper.does': 'Every jump goes much higher.',
  'charm.paper.gist': 'Big jumps',
  'charm.whirl': 'Whirlwind',
  'charm.whirl.does': 'You spin faster and big spins pay more. Flips turn slower.',
  'charm.whirl.gist': 'spins pay',
  'charm.memory': 'Crane’s Memory',
  'charm.memory.does': 'A trick new to this run pays triple. A repeat pays half.',
  'charm.memory.gist': 'new tricks pay',
  'charm.festival': 'Festival Drum',
  'charm.festival.does': 'Your combo grows faster, but a bump loses it.',
  'charm.festival.gist': 'quick combos',
  'charm.bell': 'Wall Runners',
  'charm.bell.does': 'Ride one big wall without tiring.',
  'charm.bell.gist': 'Big walls',
  'charm.spirit': 'Spirit Drum',
  'charm.spirit.does': 'Flow builds faster. A bump costs more of it.',
  'charm.spirit.gist': 'faster flow',
  'charm.second': 'Second Wind',
  // (Round 11, clear3: "falls are free" beside the lantern taking a crash, and beside Guardian Wisp's "a free hit", read
  // as one thing. It is the fall limit's charm: said in the HUD's own words, "2 falls left".)
  'charm.second.does': 'Your falls left never run out, but a fall empties your lantern.',
  // (Round 11, clear3: "no fall limit" named a limit no card had said, on a run whose one fall was free.)
  'charm.second.gist': 'falls never end runs',
  'charm.feather': 'Glide Wings',
  'charm.feather.does': 'You lift off and fly over the snow.',
  'charm.feather.gist': 'Glide',
  'charm.stone': 'Stone Lantern',
  'charm.stone.does': 'Your lantern saves you for half a lantern. A boost costs more.',
  'charm.stone.gist': 'cheap saves',
  'charm.bark': 'Snowball',
  'charm.bark.does': 'It grows as you ride. Full size, it smashes whatever you hit.',
  'charm.bark.gist': 'Smash',
  'charm.lamp': 'Last Lamp',
  'charm.lamp.does': 'With no falls left, your lantern saves you once a stage, even empty.',
  'charm.lamp.gist': 'a last save',
  'charm.path': 'Lamplit Path',
  'charm.path.does': 'Sparks light the safe line. Lights off it fill your lantern less.',
  'charm.path.gist': 'a lit path',
  'charm.quick': 'Quick Feet',
  'charm.quick.does': 'You get up faster after a fall, but lose part of your lantern.',
  'charm.quick.gist': 'up faster',
  'charm.wisp': 'Guardian Wisp',
  // (Round 11, clear3: a crash, as the lantern's card says it, "It took the crash"; "a free hit" and "falls are free" read
  // as one thing.)
  'charm.wisp.does': 'Your first crash each stage does no harm. Lights fill your lantern slower.',
  // (Round 11, clear4, DECISIONS 439: "first crash free" read as the run's first crash only.) (After clear4's reading 2:
  // "a save each stage", in the lantern's word: both readers took "first crash each stage" for half a sentence.)
  'charm.wisp.gist': 'a save each stage',
  /** The take's callout. */
  // (Round 10, wave B: the take names the thing a charm is, so "a third charm each run" in Progress has something
  // to point at; every reader at run 3 asked what a charm was.)
  'charm.take': '{name}',
  // (Round 10, wave B, DECISIONS 425, had the offers line here, "Ride through a charm. {list}", each "{name} ({gist})".
  // Retired in round 11 (DECISIONS 441): the arches wear their gists as tags, render/archtags.ts, and nothing said it.)
  /** Two charms held together that add a rule: its name and what it adds. */
  'synergy.ghostRider': 'Ghost Rider',
  'synergy.ghostRider.adds': 'Every wake boost lights a whole lantern.',
  'synergy.cometChain': 'Comet Chain',
  'synergy.cometChain.adds': 'A perfect landing during a boost makes it last longer.',
  'synergy.phoenix': 'Phoenix',
  'synergy.phoenix.adds': 'After a fall you get up into a free boost.',
  'synergy.paperStorm': 'Paper Storm',
  'synergy.paperStorm.adds': 'Paper Wheels pay half as much again.',
  'synergy.nightChorus': 'Night Chorus',
  'synergy.nightChorus.adds': 'A near miss counts twice in a combo.',
  'synergy.shrineKeeper': 'Shrine Keeper',
  'synergy.shrineKeeper.adds': 'When your lantern saves you, you get some of it back.',
  'synergy.blackIce': 'Black Ice',
  'synergy.blackIce.adds': 'Drifts on ice charge twice as fast and never wobble.',

  // ---------------------------------------------------------------- the tricks: their names, and how a callout calls one
  'trick.spin': 'Spin',
  'trick.backflip': 'Backflip',
  'trick.railGrab': 'Rail Grab',
  'trick.lanternReach': 'Lantern Reach',
  'trick.spiritStretch': 'Spirit Stretch',
  'trick.paperWheel': 'Paper Wheel',
  'trick.craneFold': 'Crane Fold',
  'trick.emberTwist': 'Ember Twist',
  'trick.spiritKnot': 'Spirit Knot',
  'trick.crosswind': 'Crosswind',
  'trick.lamppost': 'Lamppost Swing',
  'trick.snowHare': 'Snow Hare',
  'trick.pineBow': 'Pine Bow',
  'trick.spinningTop': 'Spinning Top',
  'trick.fireside': 'Fireside',
  // (Round 10, wave B: "Windsock", not "Comet Tail": the charm is Comet's Tail, and one name means one thing.)
  'trick.cometTail': 'Windsock',
  'trick.willowisp': 'Will-o’-Wisp',
  'trick.teacup': 'Teacup',
  /** A spin by its size ("Spin 360"), a trick that spins by its size ("Paper Wheel 540"). */
  'trick.call.spin': 'Spin {deg}',
  'trick.call.sized': '{name} {deg}',
  'trick.call.flip': 'Backflip',
  'trick.call.flip2': 'Double Backflip',
  'trick.call.flip3': 'Triple Backflip',
  'trick.call.flips': '{n} Backflips',
  'trick.call.late': 'Late {name}',
  /** A trick the run has not landed before. */
  // (Round 10, wave B: "First", for the run's first: "New" read as never done before.)
  'trick.call.new': 'First {name}',

  // ---------------------------------------------------------------- style: the callout for each way of scoring
  'style.carve': 'Carve',
  'style.drift': 'Drift',
  'style.air': 'Air',
  'style.spin': 'Spin',
  'style.flip': 'Flip',
  'style.clean': 'Clean landing',
  'style.perfect': 'Perfect landing',
  // (Round 11, clear3: what was done, in plain words. "Near miss" and "Cleared" were never explained; a slingshot is a
  // boost out of a ghost's wake, two things the first runs teach.)
  // (Round 11, clear3's first reading: "Just missed it" read as a jump or a gate missed, not a tree passed close.)
  'style.nearMiss': 'Close call',
  'style.cleared': 'Jumped over it',
  // (Round 12, q2: a flight's clear said at its landing, by what it jumped, once a kind a run: director.ts sayOver. The
  // land event's `over`, sim/course.ts ObstacleKind. Three words, so with its figure the line is four: the critics'
  // recheck s6. No system word for scenery: a stone lantern is a stone, not the lantern; a pillar a column, not the
  // race's pillars.)
  'style.over.pine': 'Jumped a pine',
  'style.over.rock': 'Jumped a rock',
  'style.over.log': 'Jumped a log',
  'style.over.snowman': 'Jumped a snowman',
  'style.over.spire': 'Jumped a spire',
  'style.over.serac': 'Jumped a serac',
  'style.over.iceblock': 'Jumped a block',
  'style.over.basalt': 'Jumped the basalt',
  'style.over.lavarock': 'Jumped a boulder',
  'style.over.charpine': 'Jumped a pine',
  'style.over.blossom': 'Jumped a blossom',
  'style.over.lantern': 'Jumped a stone',
  'style.over.pillar': 'Jumped a column',
  'style.over.chimney': 'Jumped a chimney',
  'style.draft': 'Ghost wake',
  'style.slingshot': 'Wake boost',
  'style.smash': 'Smash',
  'style.gate': 'Gate',
  'style.geyser': 'Geyser',
  'style.yetiHop': 'Yeti hop',
  'style.avalanche': 'Outran the avalanche',
  'style.boostPop': 'Boosted jump',
  'style.wallRide': 'Wall ride',
  'style.grind': 'Rail grind',
  'style.phase': 'Through a ghost',
  'style.skyGate': 'Ring',
  'style.lanternGate': 'Lantern gate',
  'style.trick': 'Trick',
  // (Round 11, first2: a race to a line of light won, said by its own words, not the race's: "Race won" mid-run read as
  // the race over. A wisp taken from a ghost passed close is the ghosts' gift's light on every run, said by the pass's
  // line, "Light from Mila" (deck/mech.ts): "Light stolen" was round 8's steal, and a round 10 record replayed still
  // carries its token.)
  // (Round 11, clear4: the marker is seen as two tall posts of light; its banner was never seen.)
  'style.showdown': 'First to the pillars',
  'style.steal': 'Ghost light',
  'style.drift.big': 'Big drift',
  'style.drift.max': 'Max drift',

  // ---------------------------------------------------------------- the sleds and their own moves
  'sled.flyer': 'Pine Flyer',
  'sled.whirl': 'Whirl Saucer',
  'sled.lodge': 'Lodge Toboggan',
  'sled.comet': 'Comet Bob',
  'sled.wisp': 'Wisp',
  'sled.crumpet': 'Tea Tray',
  // (What its button does, in one sentence: sim/ghosttracks.ts RIDES.)
  'sled.does.flyer': 'Hold to crouch. No sled crouches faster.',
  'sled.does.whirl': 'Bounces off rocks instead of falling over.',
  'sled.does.lodge': 'Nothing knocks it over, not even a tree. It turns wide.',
  'sled.does.comet': 'Hold to smash through small trees and snow walls.',
  'sled.does.wisp': 'Slips through one solid thing, then rests nine seconds.',
  'sled.does.crumpet': 'Hold to stay on a big wall as long as you like.',

  // ---------------------------------------------------------------- moods and events: a name, its rule, and the card's short line
  'mood.plain': 'Clear Skies',
  'mood.plain.rule': 'The snow rides as it always does.',
  'mood.plain.mod': 'Normal snow',
  'mood.blizzard': 'Blizzard',
  'mood.blizzard.rule': 'Snow hides the course. Riding behind ghosts pays 60% more.',
  'mood.blizzard.mod': 'Ghost wakes 60% stronger',
  'mood.lantern': 'Lantern Night',
  'mood.lantern.rule': 'Lights glow brighter and fill your lantern 50% more.',
  'mood.lantern.mod': 'Lights fill your lantern 50% more',
  'mood.glassice': 'Glass Ice',
  'mood.glassice.rule': 'Fast ice with less grip. Drifts charge 60% faster.',
  'mood.glassice.mod': 'Drifts charge 60% faster',
  'mood.comet': 'Comet Night',
  'mood.comet.rule': 'Low gravity gives you huge air and soft landings.',
  'mood.comet.mod': 'Low gravity, huge air',
  'mood.haunted': 'Haunted Hollow',
  'mood.haunted.rule': 'Four extra ghosts ride. Each pass pays double gifts.',
  'mood.haunted.mod': 'Passes pay double',
  'mood.powder': 'Powder Day',
  'mood.powder.rule': 'Deep snow slows you down, but you jump higher and lights pay double.',
  'mood.powder.mod': 'Gifts worth double',
  'event.avalanche': 'Avalanche',
  'event.avalanche.warn': 'Avalanche: outrun it',
  'event.avalanche.goal': 'Outrun it',
  'event.yeti': 'Yeti Crossing',
  'event.yeti.warn': 'Yeti crossing ahead',
  'event.yeti.goal': 'Jump it',
  'event.giftstorm': 'Light Storm',
  'event.giftstorm.warn': 'A light storm is coming',
  'event.giftstorm.goal': 'Catch all 48 gifts',
  'event.ghosttrain': 'Spirit Train',
  'event.ghosttrain.warn': 'Spirit train: ride behind it',
  'event.ghosttrain.goal': 'Ride in its wake',
  /** An event the deck does not hold. */
  'event.unknown.warn': 'Something is coming',

  // ---------------------------------------------------------------- what the riders say: The Twelve and the home riders
  // (By the rider's key and kind: `pass` as it passes you, `passed` as you pass it, `won` when it beat you, `lost` when
  // you beat it. Short, plain, no exclamation marks.)
  'says.crown.pass.0': 'Make way, little sled.',
  'says.crown.pass.1': 'Too slow.',
  'says.crown.passed.0': 'Bold move.',
  'says.crown.passed.1': 'Enjoy the view.',
  'says.crown.won.0': 'As always.',
  'says.crown.lost.0': 'Again tomorrow.',
  'says.mila.pass.0': 'Mind the ice.',
  'says.mila.pass.1': 'Too wide.',
  'says.mila.passed.0': 'Enjoy it while it lasts.',
  'says.mila.passed.1': 'Hm.',
  'says.mila.won.0': 'Cold as ever.',
  'says.mila.lost.0': 'Well ridden.',
  'says.suki.pass.0': 'Keep up.',
  'says.suki.pass.1': 'Too slow, cinder.',
  'says.suki.passed.0': 'I was saving that.',
  'says.suki.passed.1': 'Not for long.',
  'says.suki.won.0': 'Too slow, cinder.',
  'says.suki.lost.0': 'Rematch, now.',
  'says.ivo.pass.0': 'Long way round.',
  'says.ivo.pass.1': 'Up here.',
  'says.ivo.passed.0': 'Lucky line.',
  'says.ivo.passed.1': 'Grr.',
  'says.ivo.won.0': 'Fortune favours the brave.',
  'says.ivo.lost.0': 'I’ll take the ice next time.',
  'says.kaito.pass.0': 'Watch this.',
  'says.kaito.pass.1': 'Spin it.',
  'says.kaito.passed.0': 'I still looked good.',
  'says.kaito.won.0': 'Clean landing.',
  'says.kaito.lost.0': 'You flew well.',
  'says.wren.pass.0': 'Slow and steady.',
  'says.wren.pass.1': 'Steady now.',
  'says.wren.passed.0': 'Go on then.',
  'says.wren.won.0': 'Patience, child.',
  'says.wren.lost.0': 'Well done, you.',
  'says.tavi.pass.0': 'Up here.',
  'says.tavi.pass.1': 'Caw.',
  'says.tavi.passed.0': 'The ground is overrated.',
  'says.tavi.won.0': 'The high line wins.',
  'says.tavi.lost.0': 'Should have flown.',
  'says.nessa.pass.0': 'This way is brighter.',
  'says.nessa.pass.1': 'Through here.',
  'says.nessa.passed.0': 'Light the way.',
  'says.nessa.won.0': 'I followed the lights home.',
  'says.nessa.lost.0': 'Bright run.',
  'says.juno.pass.0': 'Mine.',
  'says.juno.pass.1': 'Ooh, shiny.',
  'says.juno.passed.0': 'You missed some lights.',
  'says.juno.won.0': 'I got every light.',
  'says.juno.lost.0': 'Fair play, nice run.',
  'says.pip.pass.0': 'Wheee.',
  'says.pip.pass.1': 'Coming through.',
  'says.pip.passed.0': 'Oops.',
  'says.pip.won.0': 'I didn’t even fall.',
  'says.pip.lost.0': 'I fell twice.',
  'says.bram.pass.0': 'Steady on.',
  'says.bram.pass.1': 'Nice and easy.',
  'says.bram.passed.0': 'After you.',
  'says.bram.won.0': 'Steady wins.',
  'says.bram.lost.0': 'Good on you.',
  'says.rosa.pass.0': 'Hi there.',
  'says.rosa.pass.1': 'Look, I’m winning.',
  'says.rosa.passed.0': 'Aw.',
  'says.rosa.won.0': 'Wait, I won?',
  'says.rosa.lost.0': 'Teach me that.',
  'says.home.orsolo.pass.0': 'After you. No, after me.',
  'says.home.orsolo.pass.1': 'Mind the ice wall.',
  'says.home.orsolo.passed.0': 'Splendid.',
  'says.home.orsolo.passed.1': 'Hm, bold.',
  'says.home.orsolo.won.0': 'As in the old days.',
  'says.home.orsolo.lost.0': 'Well taken, my friend.',
  'says.home.fennick.pass.0': 'High on the wall.',
  'says.home.fennick.pass.1': 'Too low.',
  'says.home.fennick.passed.0': 'The ice remembers.',
  'says.home.fennick.passed.1': 'Fair.',
  'says.home.fennick.won.0': 'Forty winters.',
  'says.home.fennick.lost.0': 'You rode it right.',
  'says.home.lotte.pass.0': 'Ding.',
  'says.home.lotte.pass.1': 'Six bells.',
  'says.home.lotte.passed.0': 'Oh.',
  'says.home.lotte.passed.1': 'You missed a bell.',
  'says.home.lotte.won.0': 'I rang every bell.',
  'says.home.lotte.lost.0': 'Can we go again?',
  'says.home.ina.pass.0': 'The wind has me.',
  'says.home.ina.pass.1': 'Up you come.',
  'says.home.ina.passed.0': 'Nice lift.',
  'says.home.ina.passed.1': 'Hm.',
  'says.home.ina.won.0': 'I flew all nine gullies.',
  'says.home.ina.lost.0': 'You read the wind.',
  'says.home.tam.pass.0': 'Mind the fence.',
  'says.home.tam.pass.1': 'Steady on.',
  'says.home.tam.passed.0': 'Fair wind.',
  'says.home.tam.passed.1': 'Go on, then.',
  'says.home.tam.won.0': 'The path knows me.',
  'says.home.tam.lost.0': 'Well flown.',
  'says.home.grizel.pass.0': 'Gulls.',
  'says.home.grizel.pass.1': 'Hold on.',
  'says.home.grizel.passed.0': 'Oh, the wind.',
  'says.home.grizel.passed.1': 'Watch the lip.',
  'says.home.grizel.won.0': 'Every gull counted.',
  'says.home.grizel.lost.0': 'Next storm.',
  'says.home.wren.pass.0': 'Roof to roof.',
  'says.home.wren.pass.1': 'Up here.',
  'says.home.wren.passed.0': 'Good hop.',
  'says.home.wren.passed.1': 'Hm, the street.',
  'says.home.wren.won.0': 'I never touched the cobbles.',
  'says.home.wren.lost.0': 'You landed them all.',
  'says.home.abel.pass.0': 'Mind the chimneys.',
  'says.home.abel.pass.1': 'Steady.',
  'says.home.abel.passed.0': 'Well rung.',
  'says.home.abel.passed.1': 'After you.',
  'says.home.abel.won.0': 'The bells keep time.',
  'says.home.abel.lost.0': 'A fair ride.',
  'says.home.hettie.pass.0': 'Fresh loaves.',
  'says.home.hettie.pass.1': 'Coming through.',
  'says.home.hettie.passed.0': 'Oh, the market.',
  'says.home.hettie.passed.1': 'Mind the barrows.',
  'says.home.hettie.won.0': 'Every window counted.',
  'says.home.hettie.lost.0': 'Back for the second batch.',

  // ---------------------------------------------------------------- the titles a rider can wear (level rewards), by slug
  'title.rider': 'Rider',
  'title.night-rider': 'Night Rider',
  'title.glass-walker': 'Glass Walker',
  'title.ash-runner': 'Ash Runner',
  'title.petal-chaser': 'Petal Chaser',
  'title.mirror-walker': 'Mirror Walker',
  'title.trial-rider': 'Trial Rider',
  'title.pathfinder': 'Pathfinder',
  'title.old-hand': 'Old Hand',
  'title.lantern-keeper': 'Lantern Keeper',

  // ---------------------------------------------------------------- the graveyards' cairns, by slug (game/graveyards.ts keeps the lists it hashes)
  'grave.widows-bend': 'Widow’s Bend',
  'grave.lantern-rest': 'Lantern Rest',
  'grave.hush-hollow': 'Hush Hollow',
  'grave.bonepile-bend': 'Bonepile Bend',
  'grave.last-light': 'Last Light',
  'grave.tumblers-gate': 'Tumbler’s Gate',
  'grave.cold-comfort': 'Cold Comfort',
  'grave.grim-gully': 'Grim Gully',
  'grave.rattle-run': 'Rattle Run',
  'grave.sorrow-shelf': 'Sorrow Shelf',
  'grave.wreck-hollow': 'Wreck Hollow',
  'grave.quiet-drop': 'Quiet Drop',
  'grave.frost-mercy': 'Frost Mercy',
  'grave.broken-rein': 'Broken Rein',
  'grave.last-orders': 'Last Orders',
  'grave.thin-prayer': 'Thin Prayer',
  'grave.snuffed-wick': 'Snuffed Wick',
  'grave.candle-end': 'Candle End',
  'grave.long-sleep': 'Long Sleep',
  'grave.hollow-bell': 'Hollow Bell',
  'grave.still-water': 'Still Water',
  'grave.pale-rest': 'Pale Rest',
  'grave.glaze-bend': 'Glaze Bend',
  'grave.lip-turn': 'Lip Turn',
  'grave.hook-hollow': 'Hook Hollow',
  'grave.gull-rest': 'Gull Rest',
  'grave.salt-mercy': 'Salt Mercy',
  'grave.foam-gate': 'Foam Gate',
  'grave.eave-drop': 'Eave Drop',
  'grave.chimney-rest': 'Chimney Rest',
  'grave.cold-lane': 'Cold Lane',
  'grave.bell-corner': 'Bell Corner',
  'grave.slate-fall': 'Slate Fall',
  'grave.tide-hush': 'Tide Hush',

  // ---------------------------------------------------------------- the medals, by number
  'medal.1': 'Bronze',
  'medal.2': 'Silver',
  'medal.3': 'Gold',

  // ---------------------------------------------------------------- a real rider on the Daily's board, by the day's number
  'rider.board': 'Rider {n}',

  // ---------------------------------------------------------------- the towns whose lanterns the garage lights (game/lanterns.ts)
  'town.pinecrest': 'Old Town',
  'town.frostfang': 'the Ice Hall',
  'town.ember': 'the Ash Market',
  'town.sakura': 'Temple Town',
  'town.lanternfall': 'Firstlight',
} as const satisfies Deck;

export type NameId = keyof typeof NAMES;
export const nm = deckOf(NAMES);
const has = (k: string): k is NameId => k in NAMES;

/** A name's key: its words lower-case, apostrophes dropped, every other run of non-letters a hyphen. */
export function slugOf(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ---------------------------------------------------------------- lookups, by key

/** A mountain's name by its id ('pinecrest', 'daily', 'cup'); an id the deck does not hold reads as itself. */
export function mountainName(id: string): string {
  const k = `mountain.${id}`;
  return has(k) ? nm(k) : id;
}
export function mountainShort(id: string): string {
  const k = `mountain.${id}.short`;
  return has(k) ? nm(k) : mountainName(id);
}
/** Round 12 (q2, r1's n34): the mountain as the results' moment names it ("Across the line 2:09.6 on Frostfang"): its
 *  short name as Ride's button says it, a "The" kept ("The Old Run"), and mirrored said. Null on a Daily or a Cup,
 *  which their own words name. */
export function mountainOn(id: string, mirrored: boolean): string | null {
  if (id === 'daily' || id === 'cup') return null;
  const name = /^The /.test(mountainName(id)) ? mountainName(id) : mountainShort(id);
  return mirrored ? nm('mountain.mirrored', { name }) : name;
}
/** A mountain's one line: what it is like to ride. */
export function mountainLine(id: string): string {
  const k = `mountain.${id}.line`;
  return has(k) ? nm(k) : '';
}

/** A mountain's other hour: its name ("Dusk") and how a line says it ("at dusk"); null where it has none. */
export function hourWords(id: string): { name: string; phrase: string } | null {
  const k = `hour.${id}`;
  const p = `hour.${id}.phrase`;
  return has(k) && has(p) ? { name: nm(k), phrase: nm(p) } : null;
}

/** A mountain's own hour, the one it rides by default: "Day", or its own where its day is no day (Frostfang's
 *  twilight), beside its other hour on the title's pair. */
export function hourBase(id: string): { name: string; phrase: string } {
  const k = `hour.${id}.base`;
  const p = `hour.${id}.basePhrase`;
  return has(k) && has(p) ? { name: nm(k), phrase: nm(p) } : { name: nm('hour.day'), phrase: nm('hour.day.phrase') };
}

/** A stage's name, by the sim's name for it (sim/course.ts Stage: its slug is the key; the deck's mapper is the one
 *  reader of that name, scripts/playtest/r10-held.ts). */
export function stageName(stage: { readonly name: string; readonly index: number }): string {
  const k = `stage.${slugOf(stage.name)}`;
  return has(k) ? nm(k) : nm('stage.n', { n: stage.index + 1 });
}

/** A set piece's name: an authored one by its key, a Daily's by its place's kind (its key is the kind and an index). */
export function pieceName(key: string): string {
  const k = `piece.${key}`;
  if (has(k)) return nm(k);
  const kind = `piece.kind.${key.replace(/\d+$/, '')}`;
  return has(kind) ? nm(kind) : key;
}

/** A set piece's goal as the board says it: an authored one by its key, a Daily's by its place and the verb it hosts. */
export function pieceGoal(key: string, verb: string): string {
  const k = `piece.${key}.goal`;
  if (has(k)) return nm(k);
  const host = `piece.host.${key.replace(/\d+$/, '')}.${verb}`;
  return has(host) ? nm(host) : '';
}

/** A legend's name and its card's line, by the sim's name for it (sim/moments.ts LegendPlay: its slug is the key). */
export function legendWords(legend: { readonly name: string }): { name: string; line: string } {
  const k = `legend.${slugOf(legend.name)}`;
  return { name: has(k) ? nm(k) : '', line: has(`${k}.line`) ? nm(`${k}.line` as NameId) : '' };
}

/** The race's machine, by the sim's word for it ('ore train') or its id ('oretrain'). */
export function machineWords(machine: string): string {
  const k = `piece.machine.${machine.replace(/\s+/g, '')}`;
  return has(k) ? nm(k) : nm('piece.machine.cablecar');
}

/** What this run's variant asks, on its card: by its family (a verb, or a verb and its style) and its key; a race's by
 *  its machine (sim/moments.ts MomentPlay: the machine's word is the key of `piece.machine.*`). */
export function piecePlay(play: { readonly verb: string; readonly style: string; readonly variantKey: string; readonly machine: string }): string {
  const { verb, style, variantKey: variant } = play;
  const fam = style && has(`play.${verb}:${style}.${variant}`) ? `${verb}:${style}` : verb;
  const k = `play.${fam}.${variant}`;
  return has(k) ? nm(k, { m: machineWords(play.machine) }) : '';
}

/** A charm by its key ('slip', 'comet'): its name, what it does, its short form, its gist. */
export function charmName(key: string): string {
  const k = `charm.${key}`;
  return has(k) ? nm(k) : key;
}
export function charmWords(key: string, part: 'does' | 'gist'): string {
  const k = `charm.${key}.${part}`;
  return has(k) ? nm(k) : '';
}
export function synergyWords(key: string): { name: string; adds: string } {
  const k = `synergy.${key}`;
  const a = `synergy.${key}.adds`;
  return { name: has(k) ? nm(k) : key, adds: has(a) ? nm(a) : '' };
}

/** A trick's name by its key ('spin', 'pineBow'). */
export function trickName(key: string): string {
  const k = `trick.${key}`;
  return has(k) ? nm(k) : key;
}

/** A trick's call on screen, by its key: its name, a spin's size, a double flip, a late tweak (sim/tricks.ts trickCall's
 *  rules, said in the deck's words). */
export function trickCallWords(key: string, halfTurns = 0, flips = 0, late = false): string {
  if (key === 'none' || key === '') return '';
  const deg = halfTurns * 180;
  if (key === 'spin') return nm('trick.call.spin', { deg });
  if (key === 'backflip') return flipWords(flips);
  if (key === 'crosswind' && late) return nm('trick.call.late', { name: trickName(key) });
  if ((key === 'paperWheel' || key === 'emberTwist' || key === 'spiritKnot') && halfTurns > 1) return nm('trick.call.sized', { name: trickName(key), deg });
  return trickName(key);
}
/** A flip by how many: "Backflip", "Double Backflip", "Triple Backflip", "4 Backflips". */
export function flipWords(flips: number): string {
  return flips >= 4 ? nm('trick.call.flips', { n: flips }) : flips === 3 ? nm('trick.call.flip3') : flips === 2 ? nm('trick.call.flip2') : nm('trick.call.flip');
}

/** The callout for a way of scoring (sim/scoring.ts StyleKind). (Round 11: the lamplit line's and the gift's are the
 *  mech deck's, deck/mech.ts.) */
export function styleWords(kind: string): string {
  const k = `style.${kind}`;
  return has(k) ? nm(k) : k in MECH ? tm(k as MechId) : kind;
}

/** Round 12 (q2): a clear said by what was jumped ("Jumped a log"), or null for a kind with no words. */
export function overWords(kind: string): string | null {
  const k = `style.over.${kind}`;
  return has(k) ? nm(k) : null;
}

/** A sled's name by its key ('flyer', 'crumpet'). */
export function sledName(key: string): string {
  const k = `sled.${key}`;
  return has(k) ? nm(k) : key;
}
/** What a sled's button does, in one sentence. */
export function sledDoes(key: string): string {
  const k = `sled.does.${key}`;
  return has(k) ? nm(k) : '';
}
/** A sled's own move: its signature trick's name. */
const MOVE: Readonly<Record<string, string>> = { flyer: 'pineBow', whirl: 'spinningTop', lodge: 'fireside', comet: 'cometTail', wisp: 'willowisp', crumpet: 'teacup' };
export function sledMove(key: string): string {
  return MOVE[key] ? trickName(MOVE[key]) : '';
}

/** A mood by its key ('blizzard'): its name, its rule, the reveal's short line. */
export function moodWords(key: string): { name: string; rule: string; mod: string } {
  const k = `mood.${key}`;
  return { name: has(k) ? nm(k) : key, rule: has(`${k}.rule`) ? nm(`${k}.rule` as NameId) : '', mod: has(`${k}.mod`) ? nm(`${k}.mod` as NameId) : '' };
}
/** An event by its key ('avalanche'): its name, its warning, the reveal's goal line. */
export function eventWords(key: string): { name: string; warn: string; goal: string | null } {
  const k = `event.${key}`;
  return { name: has(k) ? nm(k) : key, warn: has(`${k}.warn`) ? nm(`${k}.warn` as NameId) : nm('event.unknown.warn'), goal: has(`${k}.goal`) ? nm(`${k}.goal` as NameId) : null };
}

export type SaysKind = 'pass' | 'passed' | 'won' | 'lost';
/** What a rider says, by its key and kind: The Twelve's (`home` false) or a mountain's home rider's. */
export function riderSays(key: string, home: boolean, kind: SaysKind): string[] {
  const out: string[] = [];
  for (let i = 0; i < 4; i++) {
    const k = `says.${home ? 'home.' : ''}${key}.${kind}.${i}`;
    if (!has(k)) break;
    out.push(nm(k));
  }
  return out;
}

/** What a signature rider says, by the rider (one of The Twelve, or a mountain's home rider: two share the key 'wren'). */
export function riderSaid(r: { readonly key: string }, kind: SaysKind): string[] {
  return riderSays(r.key, !ROSTER.some((x) => x === r), kind);
}

/** A title a rider wears, by its words as the save keeps them. */
export function titleName(saved: string): string {
  const k = `title.${slugOf(saved)}`;
  return has(k) ? nm(k) : saved;
}

/** A graveyard's cairn, by the name game/graveyards.ts gave it. */
export function graveName(saved: string): string {
  const k = `grave.${slugOf(saved)}`;
  return has(k) ? nm(k) : saved;
}

/** A medal by its number (1 bronze, 2 silver, 3 gold); '' for none. */
export function medalWord(n: number): string {
  return n >= 1 && n <= 3 ? nm(`medal.${n}` as 'medal.1') : '';
}

/** A town whose lanterns the garage lights, by its mountain. */
export function townName(mountain: string): string {
  const k = `town.${mountain}`;
  return has(k) ? nm(k) : mountain;
}

/** A real rider on the Daily's board (platform/online.ts): a number for the day, never a name of theirs. */
export function boardName(n: number): string {
  return nm('rider.board', { n: String(n) });
}
