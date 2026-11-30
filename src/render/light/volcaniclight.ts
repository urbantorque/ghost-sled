// Round 10, the load3 lane (notes/r10-load3.md): Ember's own light, moved here from palette.ts as it stood, a chunk
// of its own: its base for the chaos moods, its Clear Skies and the passes over them, its journey, its other hour and
// its places. palette.ts loadLight fetches it before the world is built on this mountain (the App's boot, a switch
// under the veil, a Ride), and getPalette reads it from there. Only the move is new: every value is as it was.
import { Color } from 'three';
import { type MountainLight, c, sunDir, setSun, lamps } from '../palette';
import { chaosMood } from './moods';

export const LIGHT: MountainLight = {
  /** The chaos moods, which every mountain's light carries (light/moods.ts). */
  mood: chaosMood,
  /** What the chaos moods stand on here (biomeBase). */
  base(p) {
    p.skyZenith = c('#2A1E3A');
    p.skyHorizon = c('#FF8A50');
    p.skyMid = c('#8C3C5C');
    p.skyBelow = c('#6B3A44');
    p.sunColor = c('#FFB37A');
    p.sunDir = sunDir(-20, 10);
    p.snowLit = c('#F7E7E0');
    p.snowShade = c('#7A6C98');
    p.snowDeep = c('#4C3C70');
    p.rim = c('#FF9A6A');
    p.fog = c('#B9787A');
    p.hemiSky = c('#7A6A9E');
    p.tall = c('#2B2830');
    p.tallDark = c('#18161C');
    p.low = c('#3A3138');
    p.lowLit = c('#6A4B52');
    p.accentProp = c('#FF6A2A');
    p.ridge = [c('#A06878'), c('#6E465E'), c('#40284A')];
    p.massif.peak = 'volcano';
    p.massif.rock = c('#3A2A3C');
    p.massif.lava = 0.45;
    p.embers = 0.6;
    p.grade.lift = c('#14081A');
    p.clouds = { low: 0.8, high: 0.5, top: 0.3, lit: c('#FFC4A0'), shade: c('#6E4662'), rim: c('#FF8A50'), shadow: 0.3 };
    // The volcano smokes instead of flying a snow banner; its valleys hold an ashen, ember-lit haze.
    p.atmo.banner = 0;
    p.atmo.slide = 0;
    p.atmo.valleyColor = c('#C08484');
  },
  /** The run's first light, which is also the title's (clearSkies). */
  clear(p) {
    // Under ash: a heavy overcast of smoke lit from below, a dim orange disc, ash-grey snow, and the
    // volcano dead ahead at the end of the valley. Warmth stays in the sky so the snow still sets off
    // the rider's vermillion and the gifts' marigold.
    // (The key well above the slope, decision 27: at 30 degrees every face turned downhill sat half lit,
    // where a warm lit side and a cold shade mixed to grey-mauve.)
    setSun(p, 34, 15, 44, 15);
    p.sunColor = c('#E8E0DC');
    p.sunCore = new Color(1.7, 0.62, 0.16);
    p.sunTint = 0.85;
    p.sunSize = 1.15;
    p.sunGlow = 0.5;
    p.sunDisc = 0.85;
    p.sunSoft = 0.25;
    p.skyZenith = c('#1C1316');
    p.skyMid = c('#4C2B2A');
    p.skyHorizon = c('#D8602C');
    p.skyBelow = c('#3C1E1E');
    p.skySpread = 0.5;
    p.skyCurve = 0.7;
    p.snowLit = c('#CFC8CC');
    p.snowShade = c('#54465E');
    p.snowDeep = c('#2A2038');
    p.rim = c('#FF8A50');
    p.fog = c('#54383C');
    p.fogNear = 40;
    p.fogFar = 420;
    p.hemiSky = c('#6E5866');
    p.low = c('#2E272E');
    p.lowLit = c('#5A4248');
    p.ridge = [c('#7A4638'), c('#4A2A2C'), c('#2A181E')];
    p.massif.rock = c('#1C1418');
    p.massif.glow = c('#FF7A3A');
    p.massif.heroAz = 7;
    // The valley below is a sea of smoke lit from beneath in pools. (At half cover its gaps were cold
    // navy lakes in peach billows: a camouflage that read as neither cloud nor lava.)
    p.massif.sea = 1.25;
    p.massif.seaWarm = 1.4;
    // (The crater glows and the flanks run from the start line: at 0.6 the cone read as a dull brown
    // triangle. Kept under the 0.75 that wakes the night moods' lightning.)
    p.massif.lava = 0.72;
    p.massif.flow = 0.75;
    p.deck = { k: 0.85, lit: c('#54403E'), shade: c('#241A20'), glow: c('#FF6A28') };
    // (Smoke, lit from below: pale billows over the valley read as a beige plain with black holes.)
    p.clouds = { low: 0.7, high: 0, top: 0.16, lit: c('#5A2A26'), shade: c('#24141A'), rim: c('#FF7A38'), shadow: 0 };
    p.shadowK = 0.7;
    p.grade = { lift: c('#120A10'), gain: c('#FFF4EA'), saturation: 1.06, contrast: 1.06, grain: 0.8, foot: 0.3, shafts: 0, lens: 0, focal: 0.8, gust: 0, glitter: 0 };
    // (Low's poster: the deck's glow in four steps, no rings round a dim coin. The frame's foot shallow: at
    // 0.34 the merge's critic saw Ember's warm snow turn to brown mud across the bottom of most Low frames;
    // for the same reason a cast shade leans most of the way to a light cold plum (ART.md 15's plum-teal):
    // toward a dark one the ravine's shade only went darker brown.)
    Object.assign(p.poster, { steps: 2, bands: 4, stripe: 0, foot: 0.16, shadow: c('#B496C4'), shadowK: 0.6 });
    p.atmo = { rays: 0.25, halo: 0, meteors: 0, banner: 0, slide: 0, sweep: 0.2, valley: 0.8, valleyColor: c('#8A4A38'), drift: 0.4 };
    // (Bloom kept for the fire: more washed the planes together and bleached the coat.)
    p.bloom = 0.42;
    p.sparkle = 0.35;
    p.snowfall = 0;
    p.giftGlow = 0.3;
    p.ghostGlow = 1.45;
  },
  /** Round 7's pass over it (round7). */
  round7(p) {
    // The deck is what lights the ground: its orange on the lit side, its complement in the shade.
    // The snow itself stays pale (a warm white): the light carries the orange, once. Tinted twice (a
    // pink-grey snow under an orange light) the slopes read as sand.
    p.sunColor = c('#FFDCC4');
    // (The lit side warm and bright, the shade a cold plum-slate: the pair is what reads as firelight
    // on snow. A near-white lit side read lilac-grey, and a saturated blue shade as a paint error.)
    // (Bright enough that the snow shader reads it as day and takes only a trace of the key's colour:
    // a warmer, darker lit snow took the key's orange as well, twice tinted, and Low read as dunes.)
    p.snowLit = c('#FFF0E6');
    // (Plum-slate: a bluer shade rendered as a saturated navy.)
    p.snowShade = c('#463E60');
    p.snowDeep = c('#2A2444');
    p.hemiSky = c('#5C5A78');
    p.fog = c('#5A3438');
    p.low = c('#1C181C');
    p.lowLit = c('#3A2C30');
    p.tall = c('#1E1A20');
    p.tallDark = c('#0E0C10');
    p.massif.rock = c('#140E12');
    p.air = { far: c('#3A1C24'), cool: c('#C4CCE4'), low: 0.6, scatter: 1.3 };
    // (Basalt and the rider take a hot edge from the deck and the lava from the first metre.)
    p.under = { color: c('#FF6A28'), k: 0.3 };
    p.lamps = 0.9;
    p.poolSoft = 1;
    // (Ice under the fire holds the cold of the deep sky: mirroring the red horizon, the fork's strip lay across
    // the snow as a band of the rider's vermillion, and hazards are never warm.)
    p.glazeCool = 0.8;
    // The smoke deck's own shadows drift over the slopes: the firelit snow lies in pools between
    // cold plum-teal shade, so a wide slope is never one even peach (which read as sand).
    p.clouds.shadow = 0.6;
    p.grade.exposure = 1.08;
    // (Round 8's review: at 1.18 and a warmer split the firelit snow turned sand-orange from the shield to the
    // halls; the light carries the orange once, ART.md 15, and the grade only a trace of it.)
    p.grade.saturation = 1.12;
    p.grade.contrast = 1.12;
    p.grade.hi = c('#FFEEDA');
    p.grade.lo = c('#CCE4F2');
    // (Glints: snow glitters in firelight, where sand would not.)
    p.sparkle = 0.9;
    // (Round 8's review: on Low, with no film to roll it off, the orange key turned the warm-white snow to sand, and
    // the graded snow itself was a tan: the poster keeps less of both, and its lit snow leans a little to the
    // cold shade's hue, so the slopes read as snow in firelight and not as desert dunes.)
    p.posterSunSat = 0.45;
    p.posterSnowSat = 0.5;
    p.grade.posterCool = 0.12;
  },
  /** The visual lift's pass (visualLift). */
  lift(p) {
    p.lift = { bounce: 0.36, sun: 0.6, tint: c('#FFE6D2'), sky: 0.34, through: 0.5, sheen: 0.55 };
  },
  /** The value pass (valuePass). */
  value(p) {
    // (The disc keeps its place, a dim coin right of the cone; the light that shades the snow comes from further
    // round and lower, the lava fields' side: from 44 degrees every face down the run sat in one even light.)
    p.sunDir = sunDir(64, 40);
    // (The snow and its light stay round 7's warm white: under the shader's day line, so that the light carried
    // its orange, the first critic read the lit snow as sand where the light was strong and as cold grey where it
    // was not. What turns from the light is a cold plum-teal a step under the lit snow, never a dark slab: at
    // round 7's deep plum-slate the far bank was a near-black wall, far more than the 30% a cloud's shadow may
    // take, ART.md 2, and the frame went murky.)
    p.snowShade = c('#6C6A92');
    p.snowDeep = c('#47476E');
    p.hemiSky = c('#5C6A8E');
    p.clouds.shadow = 0.45;
    // (What the firelit snow throws back up under a column or the coat is the lava's orange, never a pink: the
    // lit snow's orange over its plum shade mixed to the grudge's rose.)
    p.lift.tint = c('#FFF8B0');
  },
  journey: [
    {
      // The deck closes over the basalt slopes: the disc dims and the air draws in.
      from: 500, at: 1250, dusk: 0.4,
      edit: (p) => {
        setSun(p, 42, 11, 42, 14);
        // (Round 8: the light that shades the snow is the lava's, low from the valley's side. valuePass.)
        p.sunDir = sunDir(66, 37);
        p.sunDisc = 0.5;
        p.sunSoft = 0.6;
        // The deck closes: the top of the sky goes to smoke, the fire draws down to a band at the
        // horizon, and the slopes fall a stop, so the lava in the rock is what lights them.
        p.skyZenith = c('#0C080C');
        p.skyMid = c('#2E1618');
        p.skyHorizon = c('#C04A20');
        p.snowLit = c('#FAE8DE');
        // (Round 8: a cold plum-teal a step under the snow, not a dark slab; valuePass.)
        p.snowShade = c('#625E88');
        p.fogFar = 340;
        p.deck.k = 1;
        p.deck.lit = c('#3A2A2E');
        p.deck.shade = c('#160E14');
        p.grade.exposure = 1.02;
        p.grade.contrast = 1.15;
        p.embers = 1;
        p.under.k = 0.34;
      },
    },
    {
      // Out on the shield the deck is lit from below, and breathes.
      from: 1700, at: 2250, dusk: 0.7,
      edit: (p) => {
        setSun(p, 45, 8, 40, 13);
        p.sunDir = sunDir(68, 34);
        p.sunDisc = 0.35;
        // (Round 8: the shield is lit from below, a deeper orange than the deck's first light.)
        p.sunColor = c('#FFD4BC');
        p.skyHorizon = c('#E8521C');
        p.skyMid = c('#5A2018');
        p.deck.glow = c('#FF6A22');
        // (Lit from below: the deck's own body takes the fire, not only its far edge.)
        p.deck.lit = c('#8E3A1E');
        p.deck.shade = c('#3A1612');
        p.snowLit = c('#FFEEE2');
        p.grade.exposure = 1.08;
        p.grade.contrast = 1.12;
        p.under.k = 0.3;
        p.massif.lava = 0.68;
        p.massif.flow = 0.8;
        p.embers = 1.15;
        p.bloom = 0.48;
      },
    },
    {
      // A glowing dusk through the Basalt Halls: the sky goes dark, and the lava lights what is left of
      // it. The air is thick with ash and warm with light, never a grey fog with nothing in it.
      // (Round 8: the thresholds moved the halls' ravine to 2620 m and the market's bridge to 3358 m; the dusk and
      // the night moved with them.)
      from: 2600, at: 3300, dusk: 1,
      edit: (p) => {
        setSun(p, 48, 6, 40, 13);
        p.sunDir = sunDir(70, 30);
        p.sunDisc = 0.25;
        p.sunColor = c('#FFC8AC');
        p.skyZenith = c('#0E0A0E');
        p.skyMid = c('#36181C');
        p.skyHorizon = c('#E8481A');
        // As the day goes the light is the deck's and the lava's, and it is ember, not peach: a pale
        // light on a dusk snow gave a grey-mauve floor that nothing lit.
        // (Round 8's review: at #FFB490 on a #FCE6DA snow, under the shader's day line, the snow facing the light
        // was sand-orange from the halls' slot to the third stage; a step paler, and the snow bright enough to read
        // as day, so the light's orange is a tint on snow and the lava's pools the orange.)
        p.sunColor = c('#FFC4A4');
        p.snowLit = c('#FFEEE4');
        p.lift.tint = c('#FFF4B0');
        p.snowShade = c('#585484');
        // The ash stands off the lens: thick from the first metre it turned the shade under it brown.
        p.fogNear = 60;
        p.fogFar = 430;
        p.snowDeep = c('#1C183C');
        // Ash with the lava's light in it: a deep ember red near, hotter with distance, and no cooling
        // away from the disc (cooled, it went to the grey the review saw at 3450 m).
        p.fog = c('#6E2C1E');
        p.air.far = c('#521A10');
        p.air.cool = c('#F0E0E0');
        p.under.k = 0.38;
        // Under the 0.75 that wakes the night moods' lightning: nothing strobes on a Clear Skies run.
        p.massif.lava = 0.7;
        p.massif.flow = 1;
        p.deck.glow = c('#FF5A1E');
        p.embers = 1.3;
        p.bloom = 0.52;
        p.giftGlow = 0.6;
        p.ghostGlow = 1.75;
        p.lanternGlow = 0.5;
        p.lamps = 1.1;
        // (Round 8: the lava's light hangs in the ash beside the rivers, thinly: more lay over the halls as milk.)
        p.lampAir = 0.08;
      },
    },
    {
      // Night under a red deck over Ash Market and the forge town: lanterns, forge mouths and windows
      // light the snow, the cone runs with lava behind the roofs.
      // (It has come by the market's bridge: begun at 3500 m, the bridge was still the halls' dusk.)
      // (Full night by the bridge: half blended there, the bridge was still the afternoon's orange.)
      from: 3300, at: 3440, dusk: 1,
      edit: (p) => {
        p.sunDisc = 0.12;
        // (A dim key under the dark deck: a peach one on the night's lilac snow read as candy pink.)
        p.sunColor = c('#D8B0A8');
        p.skyZenith = c('#0A0608');
        p.skyMid = c('#2C1014');
        p.skyHorizon = c('#9E2A10');
        // Night snow under a red deck is a cold lilac over plum, and the lamps are what is orange (a rose
        // snow under orange lamps went to brown mud). The deck darkens to embers: the town is lit by its
        // own windows and forges now, not by the sky.
        // (Darker than the lamps' pools, so the slopes are the dark plane and the town is the light: a
        // mid lilac read as mud lit by nothing.)
        p.snowLit = c('#A8A2C8');
        p.snowShade = c('#22244C');
        p.fog = c('#3C1416');
        p.deck.lit = c('#3A1616');
        p.deck.shade = c('#120A0E');
        p.deck.glow = c('#B4341A');
        // The cone runs with lava behind the roofs (kept under the lightning's 0.75).
        p.massif.lava = 0.74;
        p.massif.flow = 1;
        p.hazardDim = 0.9;
        p.lamps = 1.3;
        p.lampAir = 0.1;
        // (What the night's lilac snow throws back up is the lamps' and forges' orange, never a pink.)
        p.lift.tint = c('#FFE8B0');
        p.bloom = 0.6;
        p.grade.exposure = 1.04;
        p.grade.hi = c('#FFE0C0');
      },
    },
  ],
  // Ember Peak at night (page 18): ART.md 15's one image, a ceiling of smoke lit from below. No coin in the sky:
  // the deck is the sky, lit red from under it, and the light that shades the snow is the lava's, low from the
  // valley's side, so one face of every slope is firelit and the other turns to a cold plum-teal night. The cone
  // runs with lava from the start line (under the 0.75 that wakes a night mood's lightning), and the town's windows
  // and forges are lit from the first metre.
  alt: {
    name: 'Night',
    phrase: 'at Night',
    dusk: 1,
    start: (p) => {
      setSun(p, 46, 4, 34, 14);
      p.sunDir = sunDir(66, 32);
      p.sunDisc = 0;
      p.sunGlow = 0.25;
      p.sunColor = c('#DCB0A4');
      p.sunCore.setRGB(1.6, 0.5, 0.14);
      p.skyZenith = c('#0A0608');
      p.skyMid = c('#36100E');
      p.skyHorizon = c('#C8401A');
      p.skyBelow = c('#2A0E0E');
      p.skyBand = { color: c('#FF7A3A'), fade: 22, k: 0.6 };
      // (Night snow under a red deck is a cold lilac and the lava and the lamps are what is orange, as the day's own
      // night over the market found: a pale ash under the lava's peach key read as a sand floor.)
      p.snowLit = c('#B4AED0');
      // (A cold plum-teal a step under the lit snow, never a dark slab: at #24264E the second critic read the far bank as a
      // navy slab, as the light lane's first Ember critic did, ART.md 15.)
      p.snowShade = c('#3E3C6C');
      p.snowDeep = c('#26244C');
      p.rim = c('#FF8A4C');
      p.fog = c('#3A1416');
      p.fogNear = 50;
      p.fogFar = 380;
      p.hemiSky = c('#3C3C6C');
      p.air = { far: c('#4A140E'), cool: c('#D8D4F0'), low: 0.7, scatter: 0.8 };
      // (A dark ceiling lit only low toward the fire: lit red all over, the first critic read the sky as one flat red.)
      p.deck = { k: 1, lit: c('#4A1C16'), shade: c('#120A0E'), glow: c('#FF5A1E') };
      p.clouds = { low: 0.7, high: 0, top: 0.16, lit: c('#4A1A14'), shade: c('#140A0C'), rim: c('#FF6A2A'), shadow: 0.35 };
      p.massif.lava = 0.74;
      p.massif.flow = 1;
      p.massif.glow = c('#FF6A2A');
      p.massif.glowK = 0.4;
      p.massif.glowLine = -200;
      p.massif.seaWarm = 2;
      p.under = { color: c('#FF6A28'), k: 0.42 };
      // (Fewer embers and glints: at 1.3 and 0.7 the snow read as covered in orange specks, noise.)
      p.embers = 0.85;
      p.lamps = 1.3;
      p.lampAir = 0.08;
      p.hazardDim = 0.86;
      p.shadowK = 0.6;
      p.lift.tint = c('#FFE4A8');
      p.lift.sun = 0.55;
      p.atmo.valley = 0.9;
      p.atmo.valleyColor = c('#8A2A14');
      p.atmo.rays = 0;
      p.grade.lift = c('#0C060C');
      p.grade.exposure = 1.06;
      p.grade.contrast = 1.16;
      p.grade.saturation = 1.14;
      p.grade.hi = c('#FFE2C4');
      p.grade.lo = c('#D4DAFF');
      p.grade.shafts = 0;
      p.grade.glitter = 0.15;
      p.posterSnowSat = 0.7;
      // (The night's own key and snow on Low, as its lane judged them: the day's paler poster is for the day.)
      p.posterSunSat = 1;
      p.grade.posterCool = 0;
      Object.assign(p.poster, { shadow: c('#7C6AA8'), shadowK: 0.5 });
      p.stars = 0;
      p.sparkle = 0.35;
      p.bloom = 0.6;
      p.giftGlow = 0.6;
      p.ghostGlow = 1.7;
      p.lanternGlow = 0.6;
    },
    journey: [
      {
        // Out on the shield the deck is lit hottest from under it, the cone's flanks run, the embers thicken.
        from: 1700, at: 2250, dusk: 1,
        edit: (p) => {
          p.deck.lit = c('#6A2618');
          p.deck.glow = c('#FF6A22');
          p.skyHorizon = c('#E0481A');
          p.under.k = 0.5;
          p.embers = 1;
        },
      },
      {
        // The Basalt Halls and the market: the ash thick with the lava's light, the deck burning down to embers over
        // the town, the windows and forges the light.
        from: 2600, at: 3300, dusk: 1,
        edit: (p) => {
          p.fog = c('#5A2016');
          p.air.far = c('#6A2010');
          p.deck.lit = c('#3A1612');
          p.deck.glow = c('#C8401A');
          p.snowShade = c('#38366A');
          p.lamps = 1.4;
          p.lampAir = 0.1;
          p.embers = 1.1;
        },
      },
    ],
  },
  places: [
    {
      // The basalt slots: lava in the joints lights the walls from their feet.
      kind: 'ravine',
      edit: (p) => {
        // (Round 8's review: "nothing lights the walls or the rider from below" in Cinder Gate's slot at 0.5.)
        p.under.k = Math.max(p.under.k, 0.65);
        p.fog = c('#5A1E18');
        p.air.far = c('#6A2010');
        // The slot's floor lies in the walls' shade: cold, so the lava's light on it is seen.
        p.snowShade = c('#383254');
        p.grade.contrast += 0.04;
        // (Round 8's review: the halls' floor stayed a cool lilac that took no lava light at 1.25; ART.md 15 asks for
        // lava "lighting the snow orange" beside the line.)
        lamps(p, 1.55);
        // (The visual lift: the floor's own shade, with the lava's light lying on it, comes back up orange.)
        p.lift.sun = 0.35;
        p.lift.tint = c('#FFDCA4');
        // (Round 8's review: Low's light in flat steps cut the slot's steep banks into long pink streaks that read
        // as smeared geometry; in a slot the snow's light is one smooth ramp.)
        p.poster.steps = 0;
      },
    },
    {
      // Cinder Gate and the Halls' roof: black, lit from below, the far mouth a hot disc. The roof stops
      // short of its section: held to the section's end, the hall's dark air and its bloom lay over the
      // open slope past the mouth as a grey veil.
      kind: 'tunnel',
      ends: 46,
      fall: 34,
      edit: (p) => {
        // A cold mauve floor, so the lava's pools on it are the only warm thing (a warm grey floor under
        // an orange light went to brown mud).
        p.snowLit = c('#949CBC');
        p.snowShade = c('#1C1E40');
        p.snowDeep = c('#120E26');
        // (The air thickens to the fire's colour with distance, so the far mouth is a hot disc and not a
        // pale slot of the slope beyond.)
        p.fog = c('#6A1E0A');
        p.air.far = c('#A0360E');
        p.fogNear = 24;
        p.fogFar = 280;
        p.under.k = 0.6;
        p.grade.exposure = 1;
        p.grade.contrast = 1.18;
        p.bloom = 0.7;
        lamps(p, 1.3);
        // (The visual lift: under the roof no sky fills the shade; the lava's pools on the floor bounce.)
        p.lift.sun = 0.3;
        p.lift.sky = 0.1;
        p.lift.tint = c('#FFECA0');
      },
    },
    {
      // A span over a lava river.
      kind: 'bridge',
      edit: (p) => {
        p.under.k = Math.max(p.under.k, 0.5);
        lamps(p, 1.1);
      },
    },
    {
      // The Caldera Leap: the whole frame is lit from underneath, the smoke over it glows.
      kind: 'leap',
      nth: 1,
      edit: (p) => {
        p.under.k = 0.85;
        // (The shade stays cold under the fire: a warm plum shade under an orange key made the landing one
        // orange mid-value.)
        p.snowShade = c('#423A5C');
        p.snowDeep = c('#2C2040');
        p.rim = c('#FF9A54');
        p.hemiSky = c('#C05A34');
        p.fog = c('#7A2A18');
        p.air.far = c('#A03A14');
        p.air.low = 1;
        p.fogFar *= 1.2;
        // The smoke over it is lit from below: the whole deck takes the lake's colour, darkest overhead.
        p.deck.k = 1;
        p.deck.lit = c('#C8501C');
        p.deck.shade = c('#5A1C12');
        p.deck.glow = c('#FF8A38');
        p.skyZenith = c('#2A0E0C');
        p.skyMid = c('#8A2C12');
        p.skyHorizon = c('#FF6A22');
        p.sunDisc = 0.2;
        p.snowLit = c('#FFE8D8');
        p.atmo.valleyColor = c('#E0541C');
        p.atmo.valley = 1;
        // (Round 8's review: the basin past the lip still read as a pale grey cloud sea, not lava: its pools, lit from
        // beneath at 2.2, went past the curve to cream. Its smoke is near black over the fire, and the pools glow
        // the fire's own orange-red, the only light in it.)
        p.clouds.lit = c('#3A1610');
        p.clouds.shade = c('#160808');
        p.massif.seaWarm = 1.1;
        // (Still read as grey-beige mud by the next critic: the valley under the flight is a lava lake, its crust
        // in rafts on cracks of the fire's colour, massif.ts uSeaLava.)
        p.massif.seaLava = 1;
        p.embers = 1.7;
        // (Round 8's review: with the landing now snow, a warmer split turned it to sand under the fire.)
        p.grade.hi = c('#FFE8D2');
        p.grade.exposure! *= 1.04;
        p.bloom += 0.15;
        lamps(p, 1.2);
        p.lift.tint = c('#FFD498');
      },
    },
    {
      kind: 'street',
      edit: (p) => {
        lamps(p, 1.15);
        p.bloom += 0.1;
      },
    },
    {
      kind: 'finish',
      edit: (p) => {
        lamps(p, 1.15);
        p.bloom += 0.1;
      },
    },
  ],
};
