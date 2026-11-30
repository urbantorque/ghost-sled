// Round 10, the load3 lane (notes/r10-load3.md): Frostfang's own light, moved here from palette.ts as it stood, a chunk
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
    p.skyZenith = c('#2B5FA8');
    p.skyHorizon = c('#FFD9C4');
    p.skyMid = c('#A9A8D8');
    p.skyBelow = c('#BFD3F0');
    p.sunColor = c('#FFEFE0');
    p.sunDir = sunDir(24, 15);
    p.snowLit = c('#F6FBFF');
    p.snowShade = c('#6A98D4');
    p.snowDeep = c('#3A62AA');
    p.rim = c('#FFE3D6');
    p.fog = c('#E6DCE6');
    p.hemiSky = c('#9CC2F2');
    p.tall = c('#7FD8F0');
    p.tallDark = c('#3E8FC0');
    p.low = c('#9FD6EE');
    p.lowLit = c('#D8F6FF');
    p.ridge = [c('#D0DAF0'), c('#9CB2DE'), c('#6886C4')];
    p.massif.peak = 'fang';
    p.massif.rock = c('#34508E');
    p.ice = 0.6;
    p.clouds = { low: 0.75, high: 0.6, top: 0.3, lit: c('#FFF2E8'), shade: c('#A8B2DA'), rim: c('#FFC6AE'), shadow: 0.28 };
    p.atmo.valleyColor = c('#DCDCEC');
  },
  /** The run's first light, which is also the title's (clearSkies). */
  clear(p) {
    // Polar blue hour: deep cobalt down to a thin lemon band, a low cold sun off to the left, long
    // steel-blue light and glazed snow. Hazards are a deep ice blue so they stay darker than the snow.
    // (Round 7's review: the disc sits low over the band, a blue hour's sun and not a day's. The run-in
    // read as a bright noon: the snow is now two blues, a pale steel lit side and a cobalt shade, with
    // the lemon only on its rim and in the band; the sky is a step deeper and the low sun throws no
    // starburst, so the Fang and the far ranges stand dark against the band. At the merge its horizon went
    // a step paler and its lit snow a step bluer, so its start stays its own beside Lanternfall's darker
    // night.)
    setSun(p, -35, 3.9, 19, 9);
    p.sunColor = c('#FFE9AE');
    p.sunCore = new Color(2.5, 2.3, 1.3);
    p.sunTint = 0.85;
    p.sunSize = 0.75;
    p.sunGlow = 0.45;
    p.skyZenith = c('#0A2266');
    p.skyMid = c('#2856A8');
    p.skyHorizon = c('#A2C4EC');
    p.skyBand = { color: c('#FFE98C'), fade: 30, k: 0.95 };
    p.skyBelow = c('#5E80C0');
    p.skySpread = 0.62;
    p.skyCurve = 0.44;
    p.snowLit = c('#B2CAF0');
    p.snowShade = c('#4268B8');
    p.snowDeep = c('#183584');
    p.rim = c('#FFEB9E');
    p.fog = c('#7094D2');
    p.fogNear = 50;
    p.fogFar = 470;
    p.hemiSky = c('#5C88D8');
    p.tall = c('#2C8CCC');
    p.tallDark = c('#114A8A');
    p.low = c('#1E3A6E');
    p.lowLit = c('#3E6AA4');
    // (The ice spires along the banks are the frame's darks in the blue hour, not pale shapes in the sun:
    // they go down a step and the air pales their crowns less.)
    p.hazardDim = 0.78;
    p.hazardFog = 0.65;
    p.sunDisc = 0.55;
    p.ridge = [c('#5E80C6'), c('#33529E'), c('#162E72')];
    p.massif.rock = c('#0E1A4A');
    p.massif.glow = c('#FFEFB0');
    p.massif.heroAz = 17;
    p.massif.sea = 0.8;
    p.massif.flow = 0.35;
    // (Round 7's review: the ranges are in the blue hour's shade below the summits, so the Fang stands
    // dark against the band with only its crown still in the last lemon light.)
    p.massif.glowLine = 1450;
    p.massif.glowK = 0.55;
    p.ice = 0.6;
    p.grade = { lift: c('#030A26'), gain: c('#F0F5FF'), saturation: 1.1, contrast: 1.12, grain: 0.7, foot: 0.3, shafts: 0.3, lens: 0.25, focal: 1, gust: 0, glitter: 0.25 };
    // (Low's poster: the blue hour in printed steps of cobalt over the thin lemon band, a line of it printed
    // over its glow, ART.md 15.)
    // (Round 8's review: Low's painted shafts fanned over the near snow as white cards; half of them.)
    Object.assign(p.poster, { steps: 2, bands: 6, stripe: 0.6, rim: 0.6, shadow: c('#3A2E9A'), shadowK: 0.35, shafts: 0.5 });
    p.clouds = { low: 0.3, high: 0.35, top: 0.13, lit: c('#AFC6EC'), shade: c('#34559E'), rim: c('#FFEFAE'), shadow: 0.08 };
    p.atmo = { rays: 0.25, halo: 0, meteors: 0.2, banner: 1, slide: 1, sweep: 0.3, valley: 0.6, valleyColor: c('#6084C8'), drift: 0.1 };
    p.stars = 0.7;
    p.bloom = 0.5;
    // (Fewer, finer glints: a field of them read as noise on the blue snow.)
    p.sparkle = 0.65;
    p.snowfall = 0.03;
    p.giftGlow = 0.2;
    p.ghostGlow = 1.35;
    p.lanternGlow = 0.2;
  },
  /** Round 7's pass over it (round7). */
  round7(p) {
    p.air = { far: c('#27469C'), cool: c('#D8E2FF'), low: 0.5, scatter: 1.25 };
    p.lamps = 0.6;
    // (Round 8's review: Low's pools in Fang Town and Station Street read as hard white ovals on the pale snow; the
    // pool is a paler, warmer step of the snow it lies on, kept under white. Low only.)
    p.poolSoft = 0.8;
    p.grade.exposure = 1.05;
    p.grade.hi = c('#FFF8E4');
    p.grade.lo = c('#DCE4FF');
  },
  /** The visual lift's pass (visualLift). */
  lift(p) {
    p.lift = { bounce: 0.38, sun: 0.65, tint: c('#FFFFFF'), sky: 0.5, through: 0.9, sheen: 0.7 };
  },
  journey: [
    {
      // The sun sinks onto the band and is gone by Serac Gate: the stars are out over the span.
      from: 480, at: 1340, dusk: 0.5,
      edit: (p) => {
        setSun(p, -40, 2.9, 19, 8);
        p.sunDisc = 0.3;
        p.sunGlow = 0.45;
        p.massif.rock = c('#0A1440');
        // (The light leaves the Fang's crown too: by the span it is one dark shape in the band.)
        p.massif.glowLine = 2400;
        p.grade.shafts = 0.2;
        p.sunColor = c('#FFE9B8');
        p.skyZenith = c('#071C5C');
        p.skyMid = c('#2553A8');
        p.skyHorizon = c('#8CAEE0');
        p.skyBand.color = c('#FFD97A');
        // Two blues and a lemon rim: the lit snow pales, the shade and the air go down a step under it.
        p.snowLit = c('#B2C4EA');
        p.snowShade = c('#3A58B0');
        p.snowDeep = c('#16297C');
        p.fog = c('#5A80CC');
        p.rim = c('#FFF0A0');
        p.grade.contrast = 1.13;
        p.stars = 0.9;
        p.giftGlow = 0.35;
        p.ghostGlow = 1.5;
        p.lanternGlow = 0.35;
        p.lamps = 0.9;
        p.air.far = c('#1E3A8C');
      },
    },
    {
      // Polar night comes on, and it is not one blue: the aurora is the key light over the Crevasse
      // Fields, green on the snow that faces it with violet in the shade, moving.
      // (It has come by the Crevasse Fields' leap: night falls over Station Street, whose lamps hold it off.)
      from: 1480, at: 1820, dusk: 1,
      edit: (p) => {
        setSun(p, -44, 3, 18, 8);
        p.sunColor = c('#B8C4EC');
        p.sunDisc = 0.25;
        p.hazardDim = 0.78;
        p.skyZenith = c('#040E3C');
        p.skyMid = c('#143A8A');
        p.skyHorizon = c('#4A7EC0');
        p.skyBand.color = c('#7FC4D0');
        p.skyBand.k = 0.6;
        p.skyBelow = c('#2E4E94');
        // The night's three hues: moon-pale steel where the snow is lit, violet (not cobalt) in the shade,
        // and the aurora's green over both. The ice walls keep the cobalt to themselves.
        p.snowLit = c('#A6BAE8');
        p.snowShade = c('#3A3296');
        p.snowDeep = c('#181050');
        p.fog = c('#1E2268');
        p.hemiSky = c('#4A5CC0');
        p.rim = c('#9CF0D0');
        p.air.far = c('#101A58');
        p.key2 = { color: c('#44D8A2'), k: 1, shade: c('#5C3CC4') };
        p.grade.saturation = 1.0;
        // (Over 1: the curtains in the sky are bright enough to be what lights the snow.)
        p.aurora = 1.7;
        p.stars = 1;
        p.massif.flow = 1;
        // (Round 8's review: at 0.7 a dash's glow and a landing's veil bloomed to a milky haze over the lower frame and
        // the rider in the night's frames; the aurora and the lights still bloom at 0.5.)
        p.bloom = 0.5;
        p.giftGlow = 0.6;
        p.ghostGlow = 1.7;
        // (Round 8's review: at 0.55 a landing's veil of powder inside the sled lantern's light went to one milky
        // sheet over the lower frame, the rider's feet lost in it.)
        p.lanternGlow = 0.4;
        p.lamps = 1;
        p.grade.exposure = 1.1;
        p.grade.contrast = 1.14;
        p.grade.lo = c('#E8E0FF');
      },
    },
    {
      // The deep of the night on the way to the Fang: the aurora past its crest, the band gone, the
      // glacier holding what light there is. It is darkest at the Ice Cavern's mouth.
      // (Round 8: the thresholds moved the Ice Cavern 106 m down the run, to 3300; the night and the dawn moved
      // with it, so the night is deepest at its mouth and the dawn still turns in its first hundred metres.)
      from: 2700, at: 3286, dusk: 1,
      edit: (p) => {
        p.sunDisc = 0.1;
        p.skyZenith = c('#030A30');
        p.skyMid = c('#102E74');
        p.skyHorizon = c('#3A68AC');
        p.skyBand.k = 0.35;
        p.snowLit = c('#93ACE2');
        p.aurora = 1.3;
        p.key2.k = 0.7;
        p.lanternGlow = 0.42;
      },
    },
    {
      // Out of the cavern into the dawn: the sun comes up beside the Fang (it crosses the sky ahead while
      // the rider is under the ice, so the far mouth opens onto it), rose gold on the snow and the peaks,
      // the stars and the aurora fading out of a lightening sky.
      // (It turns in the cavern's first hundred metres, so the far mouth is the dawn from the moment it shows.)
      from: 3291, at: 3451, dusk: 1,
      edit: (p) => {
        // (Round 8's review: the light that shades the snow stands at 25 degrees, was 20: at 20 most of the slope
        // facing down the run sat on the shade's side and read mauve-grey; the disc and the long shadows keep their
        // height.)
        setSun(p, 30, 3.6, 25, 9);
        // (Round 8's review: the dawn's snow still read lilac-grey with one warm patch, never rose-gold. The light is
        // a step more gold, the lit snow and the rim with it, and the air a touch rosier. A warm bounce under the coat
        // went to the grudge's rose, tests/lift.test.ts.)
        p.sunColor = c('#FFBE90');
        p.sunCore.setRGB(2.9, 2.1, 1.5);
        p.sunDisc = 1;
        p.sunGlow = 1.2;
        p.sunSize = 1.05;
        p.hazardDim = 0.88;
        p.hazardFog = 0.9;
        p.skyZenith = c('#1A3A86');
        p.skyMid = c('#7678C4');
        p.skyHorizon = c('#F2B49A');
        p.skyBand.color = c('#FFB884');
        p.skyBand.k = 1;
        p.skyBelow = c('#B88EB4');
        // (Round 7's review: rose-gold, not lilac: the lit snow takes the sun's warmth.)
        p.snowLit = c('#FFD2B2');
        // (Round 7's review: Fang Town sank into a lilac haze, the middle plane and the Fang lost in it. The
        // shade is a deeper violet and the air clearer, so the lit snow, the long shadows and the far range
        // stand in three planes.)
        p.snowShade = c('#4E54B2');
        p.snowDeep = c('#242C88');
        p.rim = c('#FFC89C');
        p.fog = c('#9A86BE');
        p.fogFar = 620;
        p.hemiSky = c('#8A98DC');
        p.air.far = c('#7064B6');
        p.air.scatter = 1.15;
        p.key2.k = 0.06;
        p.clouds.lit = c('#FFD8C4');
        p.clouds.shade = c('#6A6AB4');
        p.clouds.rim = c('#FFBC8C');
        p.massif.rock = c('#222C70');
        p.massif.glow = c('#FFB4A4');
        p.massif.glowK = 0.85;
        p.massif.glowLine = -40;
        p.aurora = 0.12;
        p.stars = 0.15;
        // (Round 8's review: at full strength the sun's shafts laid radial streaks over the whole lower third, on the
        // near snow, where ART.md 12 keeps them in the air.)
        p.atmo.rays = 0.8;
        p.grade.shafts = 0.7;
        // (And the lens's ghosts strung from the sun lay an orange disc on the near snow.)
        p.grade.lens = 0.1;
        p.grade.gain = c('#FFF4EE');
        p.grade.exposure = 1.04;
        p.grade.contrast = 1.08;
        p.grade.hi = c('#FFE0C2');
        p.grade.lo = c('#E0D8FF');
        p.bloom = 0.6;
        p.giftGlow = 0.3;
        p.ghostGlow = 1.45;
        p.lanternGlow = 0.25;
        p.lamps = 0.6;
      },
    },
  ],
  // Round 8, the hours lane. Frostfang at noon (the Almanac's page 12): the day's mountain is a blue hour that goes to
  // night and breaks into dawn; its other hour is the glacier's glare, the same awe in the opposite light. A polar
  // noon: the sun as high as it climbs here, still low, left of the run in a ring of sun dogs, diamond dust glittering
  // in the air, a deep cobalt sky down to a white-hot horizon the Fang stands dark against, the snow white and the
  // shadows long and a hard blue, the ice lit from inside. (A high, plain midday read to the first critic as any
  // mountain's day.) The fields go to a silver afternoon, and out of
  // the cavern the glare is ahead, over the Fang.
  alt: {
    name: 'Noon',
    phrase: 'at Noon',
    start: (p) => {
      setSun(p, -30, 8, 36, 12);
      p.sunColor = c('#FFF8E8');
      p.sunCore.setRGB(3, 3, 2.85);
      p.sunTint = 0.6;
      p.sunSize = 0.8;
      p.sunGlow = 1.1;
      p.sunDisc = 1;
      p.sunSoft = 0;
      p.skyZenith = c('#061E70');
      p.skyMid = c('#2458BC');
      p.skyHorizon = c('#E4F0FF');
      p.skyBand = { color: c('#FFFFFF'), fade: 26, k: 0.85 };
      p.skyBelow = c('#A8C8EC');
      p.skySpread = 0.6;
      p.skyCurve = 0.55;
      // (White-hot, under the film's paper white; the shade a hard cobalt-blue, the noon's long-lens contrast.)
      p.snowLit = c('#F2F6FF');
      p.snowShade = c('#3A64C8');
      p.snowDeep = c('#173C9C');
      p.rim = c('#FFF8E0');
      p.fog = c('#A2C0EC');
      p.fogNear = 70;
      p.fogFar = 620;
      p.hemiSky = c('#7AA6E8');
      p.hazardFog = 0.7;
      // (The far needles and the Fang a step darker than the haze, so they stand against the white-hot horizon.)
      p.ridge = [c('#A8C4EC'), c('#5E86CC'), c('#2A4C98')];
      p.massif.rock = c('#14285E');
      p.massif.glowK = 0;
      p.massif.flow = 0.8;
      p.massif.sea = 0.8;
      p.ice = 0.9;
      p.grade = { lift: c('#04102E'), gain: c('#FFFFFF'), saturation: 1.1, contrast: 1.14, grain: 0.6, foot: 0.26, shafts: 0.5, lens: 0.25, focal: 0.6, gust: 0, glitter: 0.8, exposure: 0.97, hi: c('#FFFCF4'), lo: c('#DCE6FF') };
      p.clouds = { low: 0.35, high: 0.5, top: 0.2, lit: c('#FFFFFF'), shade: c('#A6BEE8'), rim: c('#FFFFFF'), shadow: 0.26 };
      p.atmo = { rays: 0.7, halo: 0.75, meteors: 0, banner: 1, slide: 1, sweep: 1, valley: 0.5, valleyColor: c('#DCEAFA'), drift: 0.1 };
      p.air = { far: c('#4A7ACC'), cool: c('#E0EAFF'), low: 0.45, scatter: 1.1 };
      p.lift.sun = 0.8;
      p.lift.bounce = 0.45;
      Object.assign(p.poster, { bands: 5, stripe: 0.3, shadow: c('#4A5CC8'), shadowK: 0.4 });
      p.stars = 0;
      p.aurora = 0;
      // (The glare is the disc and the glints: more bloom laid a milky veil over the near snow.)
      p.bloom = 0.3;
      // (Diamond dust: fine flakes in the air that catch the low sun, and the snow's glitter turned up toward it.)
      p.sparkle = 1.3;
      p.snowfall = 0.06;
      p.giftGlow = 0;
      p.ghostGlow = 1.25;
      p.lanternGlow = 0;
      p.lamps = 0.3;
    },
    journey: [
      {
        // The afternoon over the Crevasse Fields: the sun swings round behind the run's left and lowers, the glare
        // goes to a silver light, the shadows lie long and blue across the fields, and the ice glows from inside.
        from: 1400, at: 2200, dusk: 0.15,
        edit: (p) => {
          setSun(p, -46, 6, 30, 10);
          p.sunColor = c('#F4F2FF');
          p.skyZenith = c('#0A2C80');
          p.skyMid = c('#3A70C8');
          p.skyHorizon = c('#D8E2F6');
          p.snowLit = c('#E6EEFF');
          p.snowShade = c('#4068C4');
          p.massif.flow = 0.9;
          p.clouds.low = 0.6;
          p.clouds.shadow = 0.3;
          p.atmo.halo = 0.3;
          p.grade.shafts = 0.6;
          p.ice = 0.8;
        },
      },
      {
        // Cloud comes over the glacier as the run nears the cavern: the sun goes behind it, the light flattens and
        // cools, so the cavern is a dark mouth in a grey-blue afternoon and the glare past it is a change.
        // (In full glare to the mouth, the step from the cavern's dark to the light outside was too wide to blend.)
        from: 2700, at: 3286, dusk: 0.25,
        edit: (p) => {
          p.sunDisc = 0.3;
          p.sunGlow = 0.5;
          p.sunColor = c('#D8E0F4');
          p.skyZenith = c('#1C3A84');
          p.skyMid = c('#5A7CC0');
          p.skyHorizon = c('#C4D2EC');
          p.snowLit = c('#C4D0EC');
          p.snowShade = c('#3C5AAE');
          p.clouds.low = 0.85;
          p.clouds.high = 0.7;
          p.clouds.lit = c('#E4ECFA');
          p.clouds.shade = c('#8CA0CC');
          p.clouds.shadow = 0.2;
          p.atmo.rays = 0.2;
          p.grade.shafts = 0.2;
          p.bloom = 0.36;
        },
      },
      {
        // Out of the cavern into the glare: the sun ahead over the Fang, the snow white-hot, the station's hulls
        // bright, the Fang lit on its face.
        from: 3330, at: 3560, dusk: 0.3,
        edit: (p) => {
          setSun(p, 22, 12, 36, 14);
          p.sunColor = c('#FFF6E6');
          p.sunCore.setRGB(3, 2.9, 2.6);
          p.sunGlow = 1.1;
          p.skyZenith = c('#0C3492');
          p.skyMid = c('#3A7AD6');
          p.skyHorizon = c('#DCEEFF');
          p.snowLit = c('#F6F8FF');
          p.snowShade = c('#4A72CC');
          p.massif.glow = c('#FFF4DC');
          p.massif.glowK = 0.2;
          p.massif.glowLine = 600;
          p.atmo.rays = 0.8;
          p.grade.shafts = 0.9;
          p.grade.exposure = 1.02;
          p.bloom = 0.5;
        },
      },
    ],
  },
  places: [
    {
      // Serac Gate and the Crevasse Fields: the walls go down into the dark and the abyss holds the air.
      kind: 'ravine',
      edit: (p) => {
        // A slot in the ice is the dark of the frame: its floor drops to violet-black and its air closes,
        // so the walls' cobalt, the glow at their feet and the lit valley at the far end are the picture.
        p.grade.contrast += 0.08;
        p.grade.exposure! *= 0.94;
        // (Round 7's review: the walls were the brightest, flattest thing in the slot. Under 0.75 the ice
        // goes down, cubed (materials.ts), so the walls are its dark frame; at night the aurora still finds
        // their crests.)
        p.hazardDim = 0.66;
        p.snowShade = c('#2C2A84');
        p.snowDeep = c('#120C44');
        p.fog.lerp(c('#141A58'), 0.6);
        p.air.low = 0.9;
        p.under = { color: c('#38C8FF'), k: 0.2 };
        // (The visual lift: the slot's floor is shade, so it bounces its own cold blue.)
        p.lift.sun = 0.25;
      },
    },
    {
      // A span over an abyss that glows cyan from below.
      kind: 'bridge',
      edit: (p) => {
        p.under = { color: c('#38C8FF'), k: 0.3 };
        p.air.low = 1;
      },
    },
    {
      // Station Street: hot hulls and amber windows against cobalt. The only warm place before the dawn.
      kind: 'street',
      edit: (p) => {
        lamps(p, 1);
        p.lampAir = Math.max(p.lampAir, 0.14);
        p.snowShade = c('#2E4AA6');
        // (The visual lift: the windows' amber lies on the street's snow and comes back up the hulls.)
        p.lift.tint = c('#FFE2B8');
        p.grade.hi = c('#FFEED6');
        p.bloom += 0.12;
      },
    },
    {
      // The Ice Cavern: near-black cobalt. The only light is what the cavern holds.
      kind: 'tunnel',
      // (Night to full dawn is the widest step in the game: it takes ten metres more than a roof's 75.)
      // (Round 8's review: over 85 m the cavern's violet still lay on the bridge out of its mouth, 26 m past it, and
      // the dawn's snow read mauve-grey there in every pass; it lets go over 62, the fastest the places' blend test
      // allows, under two seconds at speed.)
      fall: 62,
      edit: (p) => {
        // (Round 7's review: the hour outside is the dawn by the cavern's middle, so the far mouth is a
        // blade of rose gold in the dark. Inside, the sun's own light is held down to a dim violet and
        // the walls drop a step, so the mouth, the lanterns and the rider's rim are the brightest things.)
        p.sunColor = c('#4E5098');
        p.snowLit = c('#546CC0');
        p.snowShade = c('#16226A');
        p.snowDeep = c('#080E3C');
        p.fog = c('#0E1A52');
        p.air.far = c('#1A1650');
        p.air.scatter = 1;
        p.sunGlow = 0.8;
        p.fogNear = 24;
        p.fogFar = 260;
        p.hemiSky = c('#22408E');
        p.key2.k = 0;
        p.under = { color: c('#38C8FF'), k: 0.22 };
        p.hazardDim = 0.45;
        // (No sky under a roof: the floor's glaze mirrors little, and the ice's crowns do not pale to
        // white-cyan, so the vault stays a dark shape round the mouth.)
        p.ice = 0.15;
        p.hazardFog = 0.4;
        p.grade.exposure = 0.86;
        p.grade.contrast = 1.22;
        p.grade.gain = c('#F2F6FF');
        p.grade.hi = c('#FFE8D8');
        p.grade.lo = c('#D6DCFF');
        p.lanternGlow = 0.7;
        p.bloom = 0.9;
        // (Round 8's review: at 1.35 the gates' lanterns laid one amber floor down the cavern, a gold floor with no
        // cobalt between; at 1 it still was, the gates' pools running into each other: at 0.7 each is a pool in the
        // dark.)
        lamps(p, 0.7);
        // (Round 8: the cavern's lanterns stand in a glow of their own light; the ice holds it.)
        p.lampAir = 0.2;
        // (The visual lift: the floor under the roof is dark, so it bounces little, and that cold.)
        p.lift.sun = 0.15;
        p.lift.bounce = 0.2;
        p.lift.sky = 0.12;
      },
    },
    {
      kind: 'finish',
      edit: (p) => {
        lamps(p, 0.9);
        p.bloom += 0.06;
      },
    },
  ],
};
