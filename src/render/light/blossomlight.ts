// Round 10, the load3 lane (notes/r10-load3.md): Sakura's own light, moved here from palette.ts as it stood, a chunk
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
    p.skyZenith = c('#3A5BA8');
    p.skyHorizon = c('#FFC4D6');
    p.skyMid = c('#C49CCC');
    p.skyBelow = c('#D9C6E8');
    p.sunColor = c('#FFE6E0');
    p.sunDir = sunDir(-22, 14);
    p.snowLit = c('#FFF6F8');
    p.snowShade = c('#8792D4');
    p.snowDeep = c('#5662B2');
    p.rim = c('#FFD0DE');
    p.fog = c('#EEC6D6');
    p.hemiSky = c('#A8B6EE');
    p.tall = c('#FF9EC0');
    p.tallDark = c('#C9668E');
    p.low = c('#7B7090');
    p.lowLit = c('#A79CBB');
    p.accentProp = c('#E8473F');
    p.ridge = [c('#DEC6E6'), c('#B29BD0'), c('#8070B4')];
    p.massif.peak = 'cone';
    p.massif.rock = c('#6A5A86');
    p.massif.glow = c('#FFA0B8');
    // (Round 8's review: the air was confetti, flat pink discs over every sky. Fewer, so they read as petals on the
    // wind in depth: about two thirds of the round 7 count down the run.)
    p.petals = 0.45;
    p.clouds = { low: 0.8, high: 0.6, top: 0.3, lit: c('#FFEAF0'), shade: c('#B49CCC'), rim: c('#FFB4C6'), shadow: 0.28 };
    p.atmo.valleyColor = c('#F0CCDA');
  },
  /** The run's first light, which is also the title's (clearSkies). */
  clear(p) {
    // A soft spring morning: a pale celadon sky over cream, peach mist, low contrast, and the blossom
    // the one saturated thing against the pale air. The mist hides the cone at first.
    setSun(p, -24, 19, 29, 17);
    p.sunColor = c('#FFF4E2');
    p.sunCore = new Color(2.6, 2.4, 2.1);
    p.sunTint = 0.7;
    p.sunSize = 1.2;
    p.sunGlow = 0.6;
    p.sunDisc = 0.75;
    p.sunSoft = 0.55;
    p.skyZenith = c('#9CCFC2');
    p.skyMid = c('#D6E8D4');
    p.skyHorizon = c('#FFF1DA');
    p.skyBelow = c('#FBE6D4');
    p.skySpread = 0.8;
    p.skyCurve = 0.95;
    p.snowLit = c('#FFFBF4');
    p.snowShade = c('#A5ACDC');
    p.snowDeep = c('#9674BC');
    p.rim = c('#FFE2D0');
    p.fog = c('#FFE6D2');
    p.fogNear = 85;
    p.fogFar = 520;
    p.hemiSky = c('#D2E2DC');
    p.tall = c('#F88CBC');
    p.tallDark = c('#D65290');
    p.low = c('#454159');
    p.lowLit = c('#76728E');
    p.ridge = [c('#F2E8DC'), c('#DCE0D2'), c('#BCCDC6')];
    p.massif.rock = c('#8492A8');
    p.massif.glow = c('#FFC8B4');
    p.massif.heroAz = 27;
    p.massif.veil = 0.3;
    p.clouds = { low: 0.3, high: 0.35, top: 0.16, lit: c('#FFF8EE'), shade: c('#E4DCCF'), rim: c('#FFDCC4'), shadow: 0.1 };
    p.shadowK = 0.7;
    p.grade = { lift: c('#22282E'), gain: c('#FFFDF8'), saturation: 1.06, contrast: 1.03, grain: 0.5, foot: 0.14, shafts: 0.7, lens: 0.3, focal: 0.5, gust: 0, glitter: 0.1 };
    // (Low's poster: the calm mountain, low contrast on purpose: three soft steps of peach sky, a light foot, the snow
    // in its smooth light: in flat steps its banks read as camouflage.)
    Object.assign(p.poster, { bands: 3, stripe: 0, steps: 0, foot: 0.2, vignette: 0.14, shadow: c('#7A6CC0'), shadowK: 0.3 });
    p.atmo = { rays: 0.8, halo: 0, meteors: 0, banner: 0.3, slide: 0, sweep: 0.2, valley: 1, valleyColor: c('#FFE4D2'), drift: 0.7 };
    p.bloom = 0.22;
    p.sparkle = 0.6;
    p.snowfall = 0;
    p.giftGlow = 0.2;
    p.ghostGlow = 1.5;
  },
  /** Round 7's pass over it (round7). */
  round7(p) {
    // A peach morning, not a yellow one: the light leans to rose, and the shafts are thin until the
    // orchards (a full fan of them over white snow washed the frame custard).
    p.sunColor = c('#FFF0E6');
    p.grade.shafts = 0.35;
    // (The lit snow takes the peach light, so it is not one lilac with the shade; Low's poster keeps only a
    // third of that colour, where with no film to roll it off it read as sand.)
    p.snowLit = c('#FFF2EA');
    p.posterSnowSat = 0.5;
    // (Round 8's review: a cast shadow in the deep periwinkle lay on the snow as a flat puddle of paint. The shade a
    // step lighter and greyer here and down the run, still a full step under the lit snow.)
    p.snowShade = c('#8692D6');
    p.snowDeep = c('#6452AC');
    p.fog = c('#F4DAD8');
    p.low = c('#2E2A44');
    p.lowLit = c('#5E5878');
    p.tall = c('#FF8EBC');
    p.tallDark = c('#96306A');
    p.air = { far: c('#9AB0DE'), cool: c('#E8EEFF'), low: 0.8, scatter: 1.3 };
    p.lamps = 0.3;
    // (The blossom is the light from the first metre: at 0.5 the canopies against the sun were lit pink
    // polyhedra, not light coming through them.)
    p.leaf = 0.9;
    p.grade.lift = c('#1A1E2A');
    // (Round 8's review: at 1.1 the run-in was a peach veil with no darks at all; low contrast, but the few darks
    // exact, ART.md 15.)
    p.grade.contrast = 1.15;
    p.grade.saturation = 1.12;
    p.grade.exposure = 0.96;
    p.grade.hi = c('#FFF5EE');
    p.grade.lo = c('#E2E0FF');
    // (A neutral gain and a pale blue sky light: the warm gain and the old celadon sky light took the lit
    // snow to tan on Low, where nothing rolls it off, and the shade toward green.)
    p.grade.gain = c('#FFFFFF');
    p.hemiSky = c('#D4DCF0');
    // Round 7's review. Peach mist, not cream (ART.md 15): the horizon, the air under it and the sea of
    // cloud were three creams, and with a celadon zenith over them the run-in read yellow-green. The
    // horizon is peach, the zenith a pale morning blue, and the cloud's shade is rose-lavender, so the
    // mist has a lit side and a shade side. The cone stands nearer the fall line (it was cut by the
    // frame's edge, and off a phone's altogether) and is a pale ghost from the first metre.
    p.skyZenith = c('#A4C4DC');
    p.skyMid = c('#EEDCDC');
    p.skyHorizon = c('#FFD8C6');
    p.skyBelow = c('#F4CFC6');
    p.fog = c('#F4D4D4');
    p.ridge = [c('#F2DAD6'), c('#D8CEDC'), c('#B4BAD8')];
    // (The cloud's shadows lie on the snow as big soft cool shapes, a middle value between the lit snow
    // and the shade: at 0.1 the slopes were one white sheet from the lens to the far bank. The frame's
    // foot holds a value frame round the rider.)
    p.clouds = { low: 0.3, high: 0.35, top: 0.16, lit: c('#FFEEE6'), shade: c('#D6BCCC'), rim: c('#FFC4AE'), shadow: 0.22 };
    p.grade.foot = 0.24;
    p.atmo.valleyColor = c('#FAD2C8');
    p.massif.heroAz = 17;
    // (A thin veil only: the bands below carry the mist, and the cone stands sunlit over them.)
    p.massif.veil = 0.05;
    // The mist lies on the cone's lower slopes in layers and its summit stands clear over them.
    p.massif.bands = 0.85;
    p.massif.glow = c('#FFBCA8');
    p.massif.glowK = 0.35;
    p.tallDark = c('#7E2459');
  },
  /** The visual lift's pass (visualLift). */
  lift(p) {
    // (The critic: at a sky of 0.46 and a peach bounce the spine's darks softened and the torii's plum went
    // toward crimson. A softer fill, and a bounce with no warmth of its own.)
    p.lift = { bounce: 0.32, sun: 0.8, tint: c('#F6F4F6'), sky: 0.3, through: 1, sheen: 0.7 };
  },
  journey: [
    {
      // The mist lifts off the cone in layers and the sun climbs out of it.
      from: 400, at: 1100, dusk: 0,
      edit: (p) => {
        setSun(p, -27, 22, 33, 18);
        p.sunDisc = 1;
        p.sunSoft = 0.2;
        p.skyZenith = c('#7EB4E0');
        p.skyMid = c('#CFE0EC');
        p.skyHorizon = c('#FFE4D6');
        p.skyBelow = c('#EED6D8');
        p.fog = c('#EED8DA');
        p.clouds.shade = c('#C4BCD8');
        p.atmo.valleyColor = c('#F0D8DC');
        p.fogNear = 120;
        p.fogFar = 720;
        p.massif.veil = 0;
        p.massif.bands = 0.4;
        // (Round 8's review: at 0.95 a tree's or a lantern's shadow lay on the snow as a flat, hard-edged lavender
        // puddle, "spilled paint", in nine frames. Under 1 the shadow is a middle value and its penumbra widens
        // (materials.ts snowShadow), so the calm mountain's shadows are soft and the bars of the torii keep theirs.)
        p.shadowK = 0.74;
        p.atmo.valley = 0.7;
        p.atmo.drift = 0.15;
        p.grade.contrast = 1.16;
        p.air.low = 0.65;
      },
    },
    {
      // The orchards: sun through blossom. The canopies glow from behind and shafts fall between the rows.
      from: 1100, at: 1700, dusk: 0.2,
      edit: (p) => {
        p.sunColor = c('#FFF2E4');
        p.leaf = 1.6;
        // (The visual lift: the canopies are lit through most here.)
        p.lift.through = 1.25;
        p.atmo.rays = 1;
        p.grade.shafts = 0.75;
        p.snowShade = c('#7C88D2');
        p.fog = c('#EEDADE');
        p.grade.saturation = 1.18;
        p.petals = 0.6;
        p.massif.bands = 0;
        p.clouds.shadow = 0.26;
      },
    },
    {
      // A clear, high frame: the cone sharp at last, the air blue behind it, a river of petals on the wind.
      // (Round 8: the thresholds moved the Blossom Leap 200 m down the run, its lip to 2560; the clear frame follows.)
      from: 2260, at: 2580, dusk: 0.5,
      edit: (p) => {
        setSun(p, -28, 27, 36, 19);
        p.sunColor = c('#FFF8F2');
        // The sky comes down a full step under the snow, so the snow is the light and the cone stands
        // on blue: at one value with the snow the frame was paper.
        p.skyZenith = c('#4E94DC');
        p.skyMid = c('#94C4EA');
        p.skyHorizon = c('#D6DAF2');
        p.skyBelow = c('#B4C0EA');
        p.fog = c('#C0CAEE');
        p.fogFar = 1000;
        p.air.far = c('#7694DE');
        p.air.low = 0.6;
        p.snowShade = c('#5466CC');
        p.snowDeep = c('#43389E');
        p.grade.lift = c('#0C1020');
        p.tall = c('#FF7EB2');
        p.tallDark = c('#862660');
        // (The far range and the openings in the sea of cloud under it are the air's blue, not cobalt: a
        // saturated blue there read as camouflage blotches on the valley floor.)
        p.ridge = [c('#C6D0F0'), c('#A2B2E2'), c('#8E9ED6')];
        p.atmo.rays = 0.45;
        p.atmo.valleyColor = c('#C4CEF0');
        p.grade.shafts = 0.3;
        p.grade.contrast = 1.24;
        p.grade.hi = c('#FFF8F4');
        p.clouds.low = 0.5;
        p.clouds.high = 0.5;
        // (The sea of cloud and the valley's haze are lit white and shaded blue here: cream, they filled
        // the valley floor with custard under a blue sky. The sun's scatter and glow come down with them,
        // so the lit snow is white and only the shade carries colour.)
        p.clouds.lit = c('#F8F4FC');
        p.clouds.shade = c('#A4B2E4');
        p.clouds.rim = c('#FFE0DC');
        p.sunGlow = 0.4;
        p.air.scatter = 0.8;
        p.bloom = 0.17;
        p.massif.veil = 0;
        p.petals = 0.75;
        p.grade.exposure = 0.9;
        // (The valley under the Leap opens: the sea of cloud thins so the far plane is flat blue openings
        // between white, not one white floor, and the cloud's shadows break the slopes either side.)
        // (Round 8's review: at 0.8 the gaps were flat blue cut-outs on a white floor, read as lakes with no shore. A
        // fuller sea keeps a few, small, so the valley is cloud with the far plane's blue beyond it.)
        p.massif.sea = 1;
        p.clouds.shadow = 0.22;
        // Late morning's light on the snow is a warm cream (white, the Leap's slopes were one pale sheet).
        p.snowLit = c('#FFF2E6');
      },
    },
    {
      // Late morning, the clearest light on the mountain, over Temple Town.
      from: 3300, at: 3900, dusk: 0.6,
      edit: (p) => {
        p.skyZenith = c('#4A90DC');
        p.snowShade = c('#7684D2');
        p.snowDeep = c('#5448AC');
        p.grade.contrast = 1.16;
        p.petals = 0.85;
        p.lamps = 0.45;
        // (The clearest light on the mountain: the air thins so the town under the last leap and the pagoda
        // over the square stand in it, not a pale ghost of them.)
        p.fogFar = 1350;
        p.air.low = 0.4;
      },
    },
  ],
  // Sakura in the evening: a low warm sun through the orchards, the blue hour over the Blossom Leap and the
  // paper lanterns of Temple Town lit under a night sky, the blossom pale against it.
  alt: {
    name: 'Evening',
    phrase: 'in the Evening',
    start: (p) => {
      setSun(p, -30, 6, 24, 11);
      p.sunColor = c('#FFD6B0');
      p.sunCore.setRGB(2.9, 2.2, 1.5);
      p.sunDisc = 1;
      p.sunSoft = 0.3;
      p.sunGlow = 1;
      p.skyZenith = c('#5C70B8');
      p.skyMid = c('#C8A4C4');
      p.skyHorizon = c('#FFC49C');
      p.skyBelow = c('#E8B4B0');
      p.snowLit = c('#FFF0E2');
      p.snowShade = c('#6A70C4');
      p.snowDeep = c('#4A3C9C');
      p.fog = c('#F0C4BC');
      p.air.far = c('#8A84C8');
      p.clouds.lit = c('#FFD0B4');
      p.clouds.shade = c('#B496C0');
      p.clouds.rim = c('#FFB08C');
      p.massif.glowK = 0.6;
      p.atmo.rays = 1;
      p.grade.shafts = 0.8;
      p.grade.hi = c('#FFEEDC');
      p.grade.lo = c('#E4DCFF');
      p.lamps = 0.5;
    },
    journey: [
      {
        // The blue hour: the sun gone under the far hills, a rose band, the lit snow cooling, the first lamps.
        from: 1500, at: 2500, dusk: 0.8,
        edit: (p) => {
          setSun(p, -32, 2.9, 22, 10);
          p.sunDisc = 0.2;
          p.sunGlow = 0.5;
          p.sunColor = c('#C8BCE8');
          p.skyZenith = c('#2A3478');
          p.skyMid = c('#7A6CB0');
          p.skyHorizon = c('#E8A08E');
          p.skyBelow = c('#8A6C9C');
          p.snowLit = c('#C8C2EA');
          p.snowShade = c('#484AA8');
          p.snowDeep = c('#2A2478');
          p.fog = c('#8A78B4');
          p.air.far = c('#4A4890');
          p.hemiSky = c('#6C70C4');
          p.clouds.lit = c('#C8A0B8');
          p.clouds.shade = c('#5A5494');
          p.hazardDim = 0.85;
          p.stars = 0.35;
          p.lamps = 1.1;
          p.lampAir = 0.12;
          p.lanternGlow = 0.5;
          p.grade.shafts = 0.2;
          p.atmo.rays = 0.3;
          p.bloom = 0.4;
          p.grade.hi = c('#FFF0E4');
          p.grade.lo = c('#DCDCFF');
        },
      },
      {
        // Night over Temple Town: indigo, stars, the blossom pale, the lanterns under the eaves the light.
        from: 3200, at: 3900, dusk: 1,
        edit: (p) => {
          p.sunDisc = 0;
          p.sunGlow = 0.3;
          p.sunColor = c('#A4A8DC');
          p.skyZenith = c('#10163E');
          p.skyMid = c('#2C2C6C');
          p.skyHorizon = c('#5A4C8C');
          p.skyBelow = c('#3C3470');
          p.snowLit = c('#A8A6DA');
          p.snowShade = c('#2E3080');
          p.snowDeep = c('#181650');
          p.fog = c('#3C3878');
          p.air.far = c('#262460');
          p.hemiSky = c('#4C4CA8');
          p.clouds.lit = c('#5A5698');
          p.clouds.shade = c('#262458');
          p.clouds.shadow = 0;
          p.hazardDim = 0.72;
          p.stars = 0.8;
          p.lamps = 1.5;
          p.lampAir = 0.18;
          p.lanternGlow = 0.8;
          p.giftGlow = 0.5;
          p.ghostGlow = 1.4;
          p.bloom = 0.6;
          p.grade.exposure = 1.04;
          p.grade.contrast = 1.14;
          p.grade.hi = c('#FFEEDC');
        },
      },
    ],
  },
  places: [
    {
      // Petal Steps: the flooded terraces are mirrors of the sky, and the grade goes clear to let them.
      kind: 'terraces',
      edit: (p) => {
        // (The lit snow keeps the morning's peach here: with a cold split tone the steps were one lavender.)
        p.grade.hi = c('#FFF4EA');
        p.grade.contrast += 0.05;
        p.snowShade = c('#7482D0');
        p.air.low = 0.9;
      },
    },
    {
      // The Thousand Torii: dark lacquer and bars of light.
      kind: 'tunnel',
      edit: (p) => {
        p.grade.exposure! *= 0.93;
        p.grade.contrast = 1.18;
        p.grade.lo = c('#F0D6E0');
        p.grade.shafts = 1;
        // (A deep plum-blue between the bars, so each bar of sun lands on the snow as a hard band.)
        p.snowShade = c('#5C56A8');
        // (The posts' shadows are the dark between the bars: they keep their depth here, where the rest of the
        // mountain's shadows are soft.)
        p.shadowK = 0.95;
        lamps(p, 0.7);
      },
    },
    {
      // The Blossom Leap: orchard rows combed across a valley floor that lies in its own mist.
      kind: 'leap',
      edit: (p) => {
        // (Clear, not misted: a floor in its own mist was a floor nobody could see, and the town under
        // the last leap a ghost.)
        p.fogFar *= 1.45;
        p.air.low = 0.4;
        p.atmo.valley = Math.min(p.atmo.valley, 0.35);
        p.snowShade = c('#4A5CC4');
        p.snowDeep = c('#3C3096');
        p.grade.contrast += 0.04;
      },
    },
    {
      kind: 'street',
      edit: (p) => {
        lamps(p, 0.65);
        p.lampAir = Math.max(p.lampAir, 0.06);
        p.grade.hi = c('#FFEED8');
      },
    },
    {
      kind: 'finish',
      edit: (p) => {
        lamps(p, 0.65);
        p.grade.hi = c('#FFEED8');
      },
    },
  ],
};
