// Round 10, the load3 lane (notes/r10-load3.md): Lanternfall's own light, moved here from palette.ts as it stood, a chunk
// of its own: its base for the chaos moods, its Clear Skies and the passes over them, its journey, its other hour and
// its places. palette.ts loadLight fetches it before the world is built on this mountain (the App's boot, a switch
// under the veil, a Ride), and getPalette reads it from there. Only the move is new: every value is as it was.
import { Color } from 'three';
import { type MountainLight, c, sunDir, setSun, lamps, cloudLetGo } from '../palette';
import { chaosMood } from './moods';

export const LIGHT: MountainLight = {
  /** The chaos moods, which every mountain's light carries (light/moods.ts). */
  mood: chaosMood,
  /** What the chaos moods stand on here (biomeBase). */
  base(p) {
    // What the chaos moods stand on at Lanternfall: lilac snow, ink stone and trees, violet ranges.
    p.skyZenith = c('#2A2C8C');
    p.skyHorizon = c('#E8B4C8');
    p.skyMid = c('#8C78C4');
    p.skyBelow = c('#B8A8DC');
    p.sunColor = c('#F4E8F4');
    p.sunDir = sunDir(18, 16);
    p.snowLit = c('#F4F0FC');
    p.snowShade = c('#8478CC');
    p.snowDeep = c('#4C3C9C');
    p.rim = c('#F0D8F0');
    p.fog = c('#D2C2E2');
    p.hemiSky = c('#A294E4');
    p.tall = c('#26223C');
    p.tallDark = c('#14122A');
    p.low = c('#2E2A4A');
    p.lowLit = c('#5A5484');
    p.ridge = [c('#C6BCE4'), c('#9486CC'), c('#5E52A4')];
    // (Core ride, DECISIONS 504: its own skyline, two horns over the valley of lanterns. It had Pinecrest's crown.)
    p.massif.peak = 'horns';
    p.massif.rock = c('#3A3470');
    p.massif.glow = c('#FFC0A8');
    p.clouds = { low: 0.8, high: 0.5, top: 0.3, lit: c('#F4E6F2'), shade: c('#A092CC'), rim: c('#FFC8B4'), shadow: 0.25 };
    p.atmo.valleyColor = c('#DCCCE8');
  },
  /** The run's first light, which is also the title's (clearSkies). */
  clear(p) {
    // The Crown, at the end of night above a sea of cloud (ART.md 15): an indigo zenith full of stars, a
    // great pale moon off to the right, silver on the snow's lit side and lilac in its shade, ink for
    // everything that stands. The cloud below is lit warm in patches by what is under it.
    // (The moon at 9.5 degrees, right of the run: at 15 it stood at the frame's top edge or under the
    // HUD in every frame down the Crown.)
    setSun(p, 17, 9.5, 42, 12);
    p.moon = true;
    // (The run's gates and marks are bronze here: the rider's vermillion is the one red on this mountain.)
    p.accentProp = c('#B88A4A');
    p.moonPhase = 0;
    p.sunColor = c('#E6EAFF');
    p.sunCore = new Color(1.9, 1.95, 2.3);
    p.sunTint = 0.9;
    p.sunSize = 1.75;
    p.sunGlow = 0.85;
    p.skyZenith = c('#0B0A3E');
    p.skyMid = c('#1C1868');
    p.skyHorizon = c('#5648B0');
    p.skyBand = { color: c('#A898E4'), fade: 26, k: 0.4 };
    p.skyBelow = c('#2E2674');
    p.skySpread = 0.6;
    p.skyCurve = 0.5;
    // (A value under white: at #E8EAFC the snow was the brightest thing in a night frame, brighter than the
    // lamps, and the moon's silver rim could not be read on it.)
    p.snowLit = c('#D4D6F4');
    p.snowShade = c('#5E52B8');
    p.snowDeep = c('#261C6C');
    p.rim = c('#EEF0FF');
    p.fog = c('#3A3096');
    p.fogNear = 60;
    p.fogFar = 560;
    p.hemiSky = c('#6C5ED0');
    p.tall = c('#1C1934');
    p.tallDark = c('#0E0C20');
    p.low = c('#242040');
    p.lowLit = c('#4C4678');
    p.hazardDim = 0.9;
    p.ridge = [c('#5A50AE'), c('#342C84'), c('#1C1858')];
    p.massif.rock = c('#191646');
    p.massif.glow = c('#FFC49C');
    p.massif.heroAz = -18;
    p.massif.sea = 1;
    // (Round 8, the review loop: at 0.75 the warm pools read from the Crown as salmon smears over the sea.)
    p.massif.seaWarm = 0.55;
    p.deck = { k: 0, lit: c('#8E82CE'), shade: c('#3C3284'), glow: c('#FFB24E') };
    p.grade = { lift: c('#08062A'), gain: c('#F4F2FF'), saturation: 1.1, contrast: 1.08, grain: 0.6, foot: 0.3, shafts: 0, lens: 0.1, focal: 0.9, gust: 0, glitter: 0.5 };
    // (Low's poster: the indigo night in six printed steps, a silver rim.)
    Object.assign(p.poster, { steps: 2, bands: 6, stripe: 0, rim: 0.6, vignette: 0.26, shadow: c('#2A2270'), shadowK: 0.35 });
    p.grade.saturation = 1.02;
    p.grade.contrast = 1.12;
    // (A night of point lights: at speed each lantern split into a red, a green and a blue one, and the
    // streaks drew every one as a dashed line. The glass stays out of this mountain's frames.)
    p.grade.glass = 0.15;
    // (A perfect landing's white flash, over a night frame, bleached the rider to cream.)
    p.grade.flash = 0.3;
    // (The sea's shade is a mid violet, not navy: at #352C84 its hollows were dark blots and the sea read as
    // a frozen lake under the moon.)
    p.clouds = { low: 0.25, high: 0.2, top: 0.12, lit: c('#A49CE0'), shade: c('#544A9E'), rim: c('#DCD6FF'), shadow: 0 };
    // (No 22 degree halo: with the moon in the frame it drew a ring across the whole sky.)
    p.atmo = { rays: 0, halo: 0, meteors: 0.35, banner: 0.6, slide: 0, sweep: 0.2, valley: 0.9, valleyColor: c('#8A78CC'), drift: 0.3 };
    p.stars = 1;
    p.bloom = 0.62;
    // (The moon's glints on the near snow: at 1.15 the near plane read as a featureless lilac wash.)
    p.sparkle = 1.7;
    p.snowfall = 0.02;
    p.giftGlow = 0.45;
    // (A night frame needs little of a ghost's glow to find it: at 1.6 to 2.6 a ghost near the lens was a mint blaze
    // over the rider and in the lantern sky, which belongs to marigold.)
    p.ghostGlow = 1.1;
    p.lanternGlow = 0.45;
    // (Round 8, the review loop: a navy coat under a low moon had no edge in half the frames.)
    p.heroRim = 1.4;
  },
  /** Round 7's pass over it (round7). */
  round7(p) {
    // The far plane is the night's own violet, the lit values lean silver and the shade lilac. Lamps are
    // the mountain's light from the first metre.
    p.air = { far: c('#221C6A'), cool: c('#DCD8FF'), low: 0.7, scatter: 1.1 };
    p.lamps = 1;
    p.grade.exposure = 1.0;
    p.grade.hi = c('#F4F6FF');
    p.grade.lo = c('#E6DCFF');
  },
  /** The visual lift's pass (visualLift). */
  lift(p) {
    p.lift = { bounce: 0.38, sun: 0.55, tint: c('#FFFFFF'), sky: 0.42, through: 0.6, sheen: 0.5 };
  },
  /** The value pass (valuePass). */
  value(p) {
    // (Round 8, the hours lane, the light lane's next attempt: a lamp's pool keeps the snow's own lilac and lifts
    // its value toward silver, the lamp's marigold only at its heart (materials.ts silverPool). Added in its hue,
    // a road of pools read to three critics as a peach or gold floor, ART.md 15; on Low as stains.)
    p.poolSilver = { color: c('#E6E4FA'), k: 0.85 };
  },
  journey: [
    {
      // Under the deck. The change of hour is ridden blind, inside the Cloud Sea (PLACES below), so the
      // break at its foot opens on a different night: the moon gone behind a ceiling of cloud lit marigold
      // from beneath, and the valley's lanterns the light of the frame, from below and ahead.
      from: 900, at: 1420, dusk: 1,
      edit: (p) => {
        p.sunColor = c('#C0B4EC');
        p.sunDisc = 0;
        p.sunGlow = 0.2;
        p.skyZenith = c('#120E44');
        p.skyMid = c('#34267E');
        p.skyHorizon = c('#5A3E8C');
        p.skyBand = { color: c('#C88466'), fade: 26, k: 0.24 };
        // (What lies under the horizon in the valley is the dome's own below: the lanterns' lit haze, not a
        // dark hole for them to float in.)
        p.skyBelow = c('#4A3268');
        p.deck.k = 0.92;
        p.deck.lit = c('#5C50A6');
        p.deck.shade = c('#221A60');
        p.deck.glow = c('#8E5C8C');
        p.snowLit = c('#DAD8F6');
        p.snowShade = c('#6656B2');
        p.snowDeep = c('#2A1A6E');
        p.rim = c('#FFD9A0');
        p.fog = c('#3A2C80');
        p.fogFar = 640;
        // (Less of the sky's light between the lamps, so the Lamp Road's snow is lilac in pools of marigold
        // and not lilac all over.)
        p.hemiSky = c('#5E4EBC');
        p.air.far = c('#3A2670');
        p.air.low = 0.9;
        p.under = { color: c('#FFB04A'), k: 0.14 };
        p.atmo.valley = 1;
        p.atmo.valleyColor = c('#B27C62');
        p.atmo.meteors = 0;
        p.massif.sea = 0;
        p.massif.seaWarm = 0;
        p.massif.veil = 0.6;
        p.ridge = [c('#4A3E96'), c('#2C2470'), c('#181446')];
        p.massif.glow = c('#FFB870');
        p.massif.glowK = 0.5;
        p.massif.glowLine = -900;
        p.stars = 0.15;
        p.shadowK = 0.6;
        p.bloom = 0.78;
        p.lamps = 1.3;
        p.giftGlow = 0.6;
        p.ghostGlow = 1.2;
        p.lanternGlow = 0.6;
        p.grade.exposure = 1.0;
        p.grade.saturation = 1.0;
        p.grade.hi = c('#FFF6E8');
        p.grade.lo = c('#E2D6FF');
      },
    },
    {
      // Down to Firstlight: the deck thins and lifts off the far range, and the east begins to pale. The
      // hour turns here, so the town is a different picture from the Lamp Road: the air lighter and bluer,
      // the shade a cold blue-violet, the lamps no longer the only light, the lit snow taking a rose edge.
      from: 2900, at: 3600, dusk: 1,
      edit: (p) => {
        p.deck.k = 0.62;
        p.skyZenith = c('#1A1A5C');
        p.skyMid = c('#5444A0');
        p.skyHorizon = c('#9A66A4');
        p.skyBand = { color: c('#F0A088'), fade: 22, k: 0.7 };
        p.snowLit = c('#D8D0F2');
        p.snowShade = c('#5658BE');
        p.rim = c('#FFD2C0');
        p.hemiSky = c('#7468CC');
        p.fog = c('#5C4A9C');
        p.air.far = c('#4A3480');
        p.under.k = 0.1;
        p.lamps = 1.05;
        p.stars = 0.35;
        p.massif.glowK = 0.45;
        p.grade.exposure = 1.02;
        p.grade.hi = c('#FFEEE6');
        p.grade.lo = c('#DCDEFF');
        p.grade.saturation = 0.97;
      },
    },
    {
      // The first rose of morning at the line, as the lanterns leave the valley. Not yet a sun: a band of
      // rose under an indigo that is letting go of its stars, and rose on the snow that faces it.
      // (It comes in from 3650 m, so the leap into Firstlight and the town are already under the rose: from
      // 3900 the run was at the line before a frame showed it.)
      from: 3650, at: 4300, dusk: 1,
      edit: (p) => {
        setSun(p, 24, 6, 26, 10);
        p.sunColor = c('#F4DCE4');
        p.deck.k = 0.3;
        p.deck.glow = c('#FFB48E');
        p.skyZenith = c('#22206C');
        p.skyMid = c('#8656A8');
        p.skyHorizon = c('#DC8CA0');
        p.skyBand = { color: c('#FFC09A'), fade: 24, k: 1.0 };
        p.skyBelow = c('#6A4A8C');
        p.snowLit = c('#E6DAF2');
        p.snowShade = c('#6650B8');
        p.rim = c('#FFC6B4');
        p.fog = c('#6A4E9C');
        p.hemiSky = c('#7A66CC');
        p.air.far = c('#5E3E88');
        p.air.scatter = 1.2;
        p.clouds.lit = c('#FFC4B8');
        p.clouds.rim = c('#FFB49A');
        p.massif.glow = c('#FFAA9C');
        p.massif.glowK = 0.8;
        p.massif.glowLine = -300;
        p.stars = 0.25;
        p.under.k = 0.08;
        p.grade.hi = c('#FFF2E6');
        p.grade.lo = c('#E6D8FF');
        p.grade.exposure = 1.02;
      },
    },
  ],
  alt: {
    name: 'First Light',
    phrase: 'at First Light',
    start: (p) => {
      setSun(p, 24, 3, 30, 10);
      p.moon = false;
      // (The sun not yet up: a glow under the far range, no disc and no rays. With a disc and shafts at the Crown the
      // first critic read the run's start as Firstlight's hour.)
      p.sunDisc = 0;
      p.sunColor = c('#F2D8E8');
      p.sunCore.setRGB(2.4, 1.8, 1.7);
      p.sunGlow = 1.1;
      p.sunSize = 1.3;
      p.skyZenith = c('#1C2470');
      p.skyMid = c('#5A5AAE');
      p.skyHorizon = c('#F0B4B4');
      p.skyBand = { color: c('#FFD0B0'), fade: 24, k: 0.9 };
      p.skyBelow = c('#8A78C0');
      p.snowLit = c('#DCDCF6');
      p.snowShade = c('#6A5CBC');
      p.snowDeep = c('#302678');
      p.rim = c('#FFD4CC');
      p.fog = c('#6A5AAE');
      p.hemiSky = c('#8478D4');
      p.air.far = c('#5848A0');
      p.air.scatter = 1.2;
      p.clouds = { low: 0.35, high: 0.35, top: 0.14, lit: c('#FFD2C8'), shade: c('#7E70C0'), rim: c('#FFE0C8'), shadow: 0 };
      p.massif.glow = c('#FFB8A8');
      p.massif.glowK = 0.6;
      p.massif.glowLine = -200;
      p.massif.seaWarm = 1.2;
      p.stars = 0.5;
      p.atmo.meteors = 0;
      p.atmo.rays = 0;
      p.grade.shafts = 0;
      p.lamps = 0.75;
      p.lanternGlow = 0.25;
      p.bloom = 0.55;
      p.sparkle = 1.4;
      p.grade.exposure = 1.02;
      p.grade.contrast = 1.1;
      p.grade.saturation = 1.04;
      p.grade.hi = c('#FFF0EA');
      p.grade.lo = c('#E2DCFF');
    },
    journey: [
      {
        // Under the deck at first light: its underside rose from the east, the valley's lanterns paler in a dove
        // violet, the light from ahead.
        from: 900, at: 1420, dusk: 1,
        edit: (p) => {
          p.sunDisc = 0;
          p.sunGlow = 0.3;
          p.sunColor = c('#D8CCEC');
          p.skyZenith = c('#241E66');
          p.skyMid = c('#4C3C94');
          p.skyHorizon = c('#B88AB4');
          p.skyBand = { color: c('#C898C0'), fade: 26, k: 0.35 };
          p.skyBelow = c('#6A5294');
          // (Rose-violet under the deck, never orange, ART.md 15: the lanterns are the brightest thing under it.)
          p.deck = { k: 0.9, lit: c('#6A5CB4'), shade: c('#2E2878'), glow: c('#C890B8') };
          p.snowLit = c('#D8D6F4');
          p.snowShade = c('#6252B4');
          p.snowDeep = c('#2C1E70');
          p.fog = c('#403488');
          p.fogFar = 640;
          p.hemiSky = c('#6E60C8');
          p.air.far = c('#4C3A88');
          p.air.low = 0.9;
          p.under = { color: c('#FFB04A'), k: 0.08 };
          p.atmo.valley = 1;
          // (A dusky rose the lanterns stand in: paler, the valley under the deck read as milk.)
          p.atmo.valleyColor = c('#A27CA8');
          p.massif.sea = 0;
          p.massif.seaWarm = 0;
          p.massif.veil = 0.5;
          p.ridge = [c('#6A5CB0'), c('#463A90'), c('#2A2266')];
          p.massif.glow = c('#FFB4A4');
          p.massif.glowK = 0.4;
          p.massif.glowLine = -900;
          p.stars = 0.05;
          p.shadowK = 0.6;
          p.lamps = 0.95;
          p.bloom = 0.6;
          p.giftGlow = 0.5;
          p.lanternGlow = 0.35;
          p.grade.hi = c('#FFF2EE');
          p.grade.lo = c('#E0D8FF');
        },
      },
      {
        // Sunrise over Firstlight: the deck breaks, the sun's rim comes up rose-gold over the far range, the snow
        // silver with a rose edge and long lilac shadows, the lanterns leaving the valley.
        // (From the town's own street on, and rose: begun on the Lamp Road its orange sky took the lanterns' place.)
        from: 3350, at: 3900, dusk: 1,
        edit: (p) => {
          setSun(p, 26, 4.5, 26, 10);
          p.sunDisc = 0.6;
          p.sunGlow = 0.8;
          p.sunColor = c('#FFE0DC');
          p.deck.k = 0.35;
          p.deck.glow = c('#FFB8A0');
          p.skyZenith = c('#2A3A8C');
          p.skyMid = c('#8478C4');
          p.skyHorizon = c('#F4B8C0');
          p.skyBand = { color: c('#FFD0C8'), fade: 22, k: 0.8 };
          p.skyBelow = c('#9A84C0');
          p.snowLit = c('#E4E0F6');
          p.snowShade = c('#6458BE');
          p.rim = c('#FFD8C8');
          p.fog = c('#7A6AB8');
          p.air.far = c('#6A5AAC');
          p.hemiSky = c('#8A80D8');
          p.clouds.lit = c('#FFD4C4');
          p.clouds.rim = c('#FFE4C8');
          p.massif.glow = c('#FFBCA8');
          p.massif.glowK = 0.9;
          p.massif.glowLine = -300;
          p.stars = 0;
          p.lamps = 0.7;
          p.atmo.rays = 0.4;
          p.grade.shafts = 0.3;
          p.under.k = 0.04;
        },
      },
      {
        // Morning at the line: the sun clear of the range, a violet-blue over a rose horizon, the snow silver-white, the
        // great lantern lit as the morning comes. (A pale blue day sky took the glow from the town's lanterns, the first
        // critic: the sky keeps a step of the night's violet so they still read as light.)
        from: 3950, at: 4400, dusk: 1,
        edit: (p) => {
          setSun(p, 28, 8, 30, 12);
          p.sunColor = c('#FFF0E8');
          p.skyZenith = c('#2C3890');
          p.skyMid = c('#7A78C4');
          p.skyHorizon = c('#F0C4CC');
          p.skyBand = { color: c('#FFDCD4'), fade: 26, k: 0.6 };
          p.deck.k = 0.15;
          p.snowLit = c('#E6E4F8');
          p.snowShade = c('#6A60C2');
          p.fog = c('#8A80C4');
          p.air.far = c('#6C64B4');
          p.lamps = 0.8;
          p.bloom = 0.45;
          p.grade.exposure = 1.0;
        },
      },
    ],
  },
  places: [
    {
      // The Cloud Sea: inside the cloud, white-violet, visibility closing to forty metres. It closes over
      // the dive off the Crown and lets go in under two seconds, a breath before the lip of the break, so
      // the valley opens while the sled is still on the ground and the leap flies into it.
      kind: 'ravine',
      span: (course) => {
        const cl = course.cloud;
        return cl ? { z0: cl.z0 + 55, z1: cloudLetGo(cl), rise: 150, fall: 50 } : null;
      },
      edit: (p) => {
        // (A value under the white it was: in a cloud as bright as its snow the lamps' halos had nothing to
        // loom out of, and the frame was one lilac wash.)
        // (Round 8, the review loop: a step deeper again, with the near walls kept out of it: every frame of the cloud
        // was read as one milky value.)
        p.fog = c('#8E86D2');
        p.air.far = c('#8A80CE');
        p.air.cool = c('#F2F0FF');
        p.air.low = 0.2;
        p.air.scatter = 0.4;
        // (The near plane keeps its whole palette for the first few metres, so the snow under the rider is
        // snow and the cloud is beyond it: from 2 m the near, the middle and the far were one violet.)
        // (Round 8, the review loop: from 7 m the slot's near walls were already in the cloud, a pale plane with nothing
        // on it, and every frame of the Cloud Sea was one milky value. The walls beside the rider keep their own.)
        p.fogNear = 12;
        p.fogFar = 49;
        p.skyZenith = c('#6A60BC');
        p.skyMid = c('#9A90DA');
        p.skyHorizon = c('#B6AEE6');
        p.skyBelow = c('#A49ADC');
        p.skyBand = { color: c('#C8C0F0'), fade: 8, k: 0.3 };
        p.deck = { k: 1, lit: c('#BCB4EA'), shade: c('#9086D0'), glow: c('#C8BEEE') };
        p.sunColor = c('#DCD8FF');
        p.sunDisc = 0;
        p.sunGlow = 0.35;
        p.sunSoft = 1;
        p.snowLit = c('#E0DEFA');
        p.snowShade = c('#6658BE');
        p.snowDeep = c('#46389A');
        p.rim = c('#F0EEFF');
        p.hemiSky = c('#A69CE0');
        p.ridge = [c('#B6AEE6'), c('#AEA6E2'), c('#A49ADC')];
        p.massif.veil = 1;
        p.massif.sea = 1;
        p.massif.seaWarm = 0;
        p.massif.glowK = 0;
        p.under = { color: c('#FFB04A'), k: 0 };
        p.atmo.valley = 0;
        p.atmo.meteors = 0;
        p.stars = 0;
        p.shadowK = 0.3;
        p.hazardFog = 0.5;
        p.hazardDim = 0.78;
        p.giftGlow = 1;
        p.ghostGlow = 1.6;
        p.lanternGlow = 0.8;
        p.sparkle = 0.5;
        // (Less bloom and more contrast than a white-out would have: at 0.85 and 1.02 the cloud was a milky
        // veil of one lilac value over everything, the rider bleached in it as it came out.)
        p.bloom = 0.5;
        p.grade.exposure = 1.0;
        p.grade.contrast = 1.16;
        p.grade.saturation = 1.04;
        p.grade.hi = c('#F8F6FF');
        p.grade.lo = c('#E4DCFF');
        p.grade.focal = 0.5;
        lamps(p, 1.3);
        // (In the cloud the light has no side: the rider had no rim in any frame of it, the review loop.)
        p.heroRim = 2.1;
      },
    },
    {
      // The break: the whole valley under the deck. The air opens as far as it ever does on this mountain,
      // so the far plane, the town and the lanterns between are all in the frame.
      kind: 'leap',
      nth: 1,
      edit: (p) => {
        p.fogFar *= 1.6;
        p.fogNear = 110;
        p.air.low = 0.5;
        // (The valley's air is lit from inside by its lanterns: a dusky rose-violet the dots stand in, where
        // the night's own violet made the valley under the lip a dark hole.)
        p.air.far = c('#6A4890');
        p.fog = c('#4C3A8C');
        p.skyBelow = c('#644678');
        p.under.k = 0.3;
        p.bloom += 0.12;
        p.grade.hi = c('#FFF4E2');
        p.grade.contrast += 0.04;
        lamps(p, 1.35);
      },
    },
    {
      // The Lamp Road's avenue and Firstlight's street: lilac snow in pools of marigold.
      kind: 'street',
      edit: (p) => {
        lamps(p, 1.15);
        p.snowShade = c('#5440AC');
        // (The visual lift: the pools of marigold on the snow come back up under the eaves and the lamps'
        // stone. Marigold is the world's own light here, and only here: ART.md 15.)
        p.lift.tint = c('#FFC878');
        p.lift.bounce = 0.46;
        p.grade.hi = c('#FFF2DC');
        p.grade.lo = c('#DCD0FF');
        p.grade.saturation += 0.05;
        p.bloom += 0.1;
      },
    },
    {
      // An arched bridge strung with lights, over the river that carries them.
      kind: 'bridge',
      edit: (p) => {
        lamps(p, 1.15);
        p.under.k = Math.max(p.under.k, 0.24);
        p.air.low = 1;
        p.grade.hi = c('#FFF2DC');
        p.lift.tint = c('#FFD08C');
      },
    },
    {
      // The lamp grove: ink trunks, and the light between them.
      kind: 'treerun',
      edit: (p) => {
        lamps(p, 1.4);
        p.grade.contrast += 0.06;
        p.grade.exposure! *= 0.96;
        p.grade.lo = c('#DCCCFF');
        p.lift.tint = c('#FFC878');
        p.lift.bounce = 0.46;
      },
    },
    {
      // The leap into Firstlight: the town below in its own light, the east paling behind it.
      kind: 'leap',
      nth: 2,
      edit: (p) => {
        p.fogFar *= 1.3;
        p.air.low = 0.8;
        p.grade.hi = c('#FFEAD0');
      },
    },
    {
      kind: 'finish',
      edit: (p) => {
        lamps(p, 1);
        p.lift.tint = c('#FFD08C');
        // (Warm light on pale paint and stands of people: at the journey's bloom the square bloomed into a
        // cream veil when the great lantern lit. The lantern is the brightest thing here, and the bloom its.)
        p.grade.hi = c('#FFE8CC');
        p.bloom -= 0.2;
        p.grade.exposure! *= 0.94;
      },
    },
  ],
};
