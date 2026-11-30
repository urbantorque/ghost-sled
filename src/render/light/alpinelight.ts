// Round 10, the load3 lane (notes/r10-load3.md): Pinecrest's own light, moved here from palette.ts as it stood, a chunk
// of its own: its base for the chaos moods, its Clear Skies and the passes over them, its journey, its other hour and
// its places. palette.ts loadLight fetches it before the world is built on this mountain (the App's boot, a switch
// under the veil, a Ride), and getPalette reads it from there. Only the move is new: every value is as it was.
import { Color } from 'three';
import { type MountainLight, c, setSun, lamps, JOURNEY } from '../palette';
import { chaosMood } from './moods';

export const LIGHT: MountainLight = {
  /** The chaos moods, which every mountain's light carries (light/moods.ts). */
  mood: chaosMood,
  /** The run's first light, which is also the title's (clearSkies). */
  clear(p) {
    // A bright ski day: a high white sun off to the right, deep cobalt over pale blue, teal pines and
    // short, sharp blue shadows.
    setSun(p, 31, 24, 44, 24);
    p.sunColor = c('#FFF7EA');
    p.sunCore = new Color(3, 2.95, 2.8);
    p.sunTint = 0.9;
    p.sunSize = 0.82;
    p.sunGlow = 0.75;
    p.skyZenith = c('#123F9E');
    p.skyMid = c('#3E86DC');
    p.skyHorizon = c('#CBE8F8');
    p.skyBelow = c('#BAD7EF');
    p.skySpread = 0.62;
    p.skyCurve = 0.72;
    p.snowLit = c('#FFFFFF');
    p.snowShade = c('#7CA6EC');
    p.snowDeep = c('#2F62C8');
    p.rim = c('#DCEEFF');
    p.fog = c('#CDE3F6');
    p.fogNear = 70;
    p.fogFar = 640;
    p.hemiSky = c('#86B6F2');
    p.tall = c('#0E5A5C');
    p.tallDark = c('#07343C');
    p.low = c('#3C4864');
    p.lowLit = c('#6C7C9C');
    p.ridge = [c('#CFE3F7'), c('#94BCE8'), c('#5A8AD0')];
    p.massif.rock = c('#46587E');
    p.massif.glow = c('#FFD9A0');
    p.massif.heroAz = -21;
    p.massif.sea = 0.7;
    // The valley floor's white is snow on Pinecrest's Clear Skies, and its openings frozen lakes.
    p.massif.seaIce = 1;
    p.grade = { lift: c('#040E28'), gain: c('#FFFFFF'), saturation: 1.12, contrast: 1.08, grain: 0.7, foot: 0.26, shafts: 0, lens: 0.25, focal: 0.45, gust: 0, glitter: 0.55 };
    p.clouds = { low: 0.5, high: 0.4, top: 0.2, lit: c('#FFFFFF'), shade: c('#A8C4EA'), rim: c('#FFFFFF'), shadow: 0.22 };
    p.atmo = { rays: 0, halo: 0, meteors: 0, banner: 1, slide: 1, sweep: 1, valley: 0.5, valleyColor: c('#E8F3FC'), drift: 0 };
    p.bloom = 0.3;
    p.snowfall = 0.02;
    p.sparkle = 1.25;
  },
  /** Round 7's pass over it (round7). */
  round7(p) {
    p.air = { far: c('#6E9AE2'), cool: c('#E4ECFF'), low: 0.5, scatter: 1.1 };
    p.lamps = 0.2;
    p.leaf = 0.05;
    p.grade.exposure = 1.06;
    p.grade.hi = c('#FFFDF4');
    p.grade.lo = c('#E6EEFF');
    p.grade.shafts = 0.8;
    p.atmo.rays = 0.6;
    // The review's first pass: no frame of the morning showed where its light came from. The disc
    // sits lower and nearer the fall line (the key light keeps its height), so it stands just over the
    // frame's top right and its shafts fan down into the picture. The powder's glints are fewer: at
    // 1.25 the whole foreground was confetti.
    setSun(p, 24, 11, 44, 24);
    p.sparkle = 0.7;
    p.grade.glitter = 0.35;
    p.grade.lens = 0.15;
    // (Third pass: the lower half of a morning frame was one pale field with nothing painted in it, and
    // on Low paper white from the start to the lake. The exposure comes down a step, the cloud's
    // shadows cross the open slopes from the start line, and Low's lit snow stops short of paper.)
    p.grade.exposure = 1.0;
    p.grade.contrast = 1.12;
    // (Round 8's review loop: the run-in and the First Drop still read milky and high-key, no darks and the shade
    // a pale wash. A step down and a step more contrast, the shade a clean blue rather than a grey-lilac.)
    // (0.97: the chute's place takes 0.88 of it and the places' floor is 0.85, tests/palette.test.ts.)
    p.grade.exposure = 0.97;
    p.grade.contrast = 1.17;
    p.snowShade = c('#6E9CEA');
    p.snowDeep = c('#2856C0');
    p.clouds.shadow = 0.34;
    p.grade.posterKey = 0.92;
    p.grade.posterCool = 0.16;
    // (Round 8's review loop, pass 4: from a lens in the air, over the opening and the First Drop, the valley went to
    // one white haze, its floor's white the same value as the near snow. The valley's haze is the morning's blue
    // and thinner, so the floor, its lakes and the far range keep their planes.)
    p.atmo.valleyColor = c('#A6C6EE');
    p.atmo.valley = 0.38;
    p.air.low = 0.36;
    // (Round 8's review loop: the phone's lower half and Low's foreground read as blank white snow under the
    // rider, frame after frame. The frame's foot takes a deeper step of the periwinkle, painted on Low.)
    // (Pass 3: still the phone's lower half empty: 0.44 and 0.5.)
    p.grade.foot = 0.44;
    p.poster.foot = 0.5;
    // (And Low's shaft cards stood over the opening's crest as hard glass panes: fewer of them.)
    p.poster.shafts = 0.6;
  },
  /** The visual lift's pass (visualLift). */
  lift(p) {
    p.lift = { bounce: 0.42, sun: 0.75, tint: c('#FFFFFF'), sky: 0.48, through: 0.6, sheen: 0.8 };
  },
  journey: [
    {
      // The cloud builds through the afternoon. The grade holds cool, so the gold later is a change.
      from: 500, at: 1700, dusk: 0,
      edit: (p) => {
        // (The disc comes down over the valley's far side, inside the frame from the First Drop's lip on:
        // the cloud's shafts fall from it onto the lake.)
        setSun(p, 23, 9.5, 36, 18);
        p.sunColor = c('#FFF0D8');
        p.sunGlow = 1;
        p.skyZenith = c('#184A9E');
        p.skyMid = c('#6FA2D8');
        p.skyHorizon = c('#EDE8DC');
        p.fogFar = 600;
        p.clouds.low = 0.95;
        p.clouds.high = 0.8;
        p.clouds.top = 0.3;
        p.clouds.shadow = 0.44;
        p.clouds.lit = c('#FFF8EC');
        p.clouds.shade = c('#8FA6CE');
        p.atmo.rays = 0.75;
        p.grade.shafts = 1;
        p.grade.lens = 0.15;
      },
    },
    {
      // The gold comes: the sun drops under the cloud, honey light, long violet-blue shadows, the peaks
      // glowing, and the saturation rises. Gold against blue, never the old lilac.
      // (Full by the benches under the second leap: at 3250 the leap's own frames, 2430 to 2700, were
      // a quarter of the way there and read as beige. The disc stays inside the frame. Round 8: the thresholds
      // moved the second leap to 2567 m and Mirror Lake to 1785 to 2095, so the gold comes in past the lake's shore
      // and is full at the leap's lip.)
      from: 2110, at: 2560, dusk: 0.55,
      edit: (p) => {
        setSun(p, 29, 8, 28, 13);
        // (Second pass: honey, not orange. At #FFDCA8 on cream snow under a 1.22 saturation the slopes
        // were peach dunes against electric ultramarine; the light pales, the shade goes to a quieter
        // violet-blue and the saturation rises less.)
        p.sunColor = c('#FFE2BA');
        p.sunCore.setRGB(3, 2.5, 1.7);
        p.sunTint = 0.6;
        p.sunSize = 1.1;
        p.sunGlow = 0.9;
        p.skyZenith = c('#1E4A96');
        p.skyMid = c('#A8BCCB');
        p.skyHorizon = c('#FFC98A');
        p.skyBelow = c('#E8C8A8');
        p.snowLit = c('#FFFAF0');
        // (Third pass: the second pass's quieter shade and a cream fog left the whole stretch one milky
        // cream with nothing in long shadow. The shade takes back a step of violet, and the air is a
        // deeper honey that holds its value, so the far planes and the shadows read against the light.)
        // (Round 8's review loop: the gold's snow read as the old lilac, ART.md 15's one thing it must not be: the
        // shade a step bluer, violet-blue rather than violet, and the split tone's low end with it.)
        p.snowShade = c('#5E76CA');
        p.snowDeep = c('#3048A8');
        p.rim = c('#FFD2A0');
        p.fog = c('#DDB494');
        p.fogFar = 760;
        p.hemiSky = c('#8AA8E0');
        p.air.far = c('#7C80CA');
        p.air.scatter = 1.0;
        p.clouds.lit = c('#FFE0B4');
        p.clouds.shade = c('#7E8CB8');
        p.clouds.rim = c('#FFB86C');
        // (Round 8's review loop: with the sun low under them the cumulus banks stood over the vanishing point as one
        // smooth orange crown, their rim colour from foot to top, in every frame of the gold and the dusk. They sink
        // to shoulders on the ridges, so the faceted peaks hold the sky's middle; the high wisps stay.)
        // (Pass 4: at 0.42 what was left of them was a translucent peach mound behind the peaks, a ghost mountain on
        // Low and the phone. The gold keeps its high wisps and no banks: the sun has dropped under the cloud.)
        p.clouds.low = 0;
        p.massif.glowK = 0.7;
        p.massif.glowLine = -60;
        p.atmo.rays = 0.8;
        p.grade.gain = c('#FFF9F0');
        p.grade.shafts = 1;
        p.grade.saturation = 1.16;
        p.grade.contrast = 1.17;
        p.grade.exposure = 0.97;
        p.grade.hi = c('#FFF4DE');
        p.grade.lo = c('#D8E0FF');
        p.grade.lens = 0.1;
        p.grade.posterSnow = 0.7;
        p.grade.posterMute = 0.3;
        p.sparkle = 0.6;
        p.giftGlow = 0.2;
        p.lamps = 0.7;
        p.bloom = 0.4;
      },
    },
    {
      // Dusk at the line: the finish town in a pool of gold, everything else in long shadow, the sky
      // deepening behind the fireworks.
      from: 3700, at: 4250, dusk: 0.85,
      edit: (p) => {
        setSun(p, 31, 5, 22, 11);
        p.sunColor = c('#FFDAB0');
        p.sunCore.setRGB(3, 2.1, 1.2);
        p.sunGlow = 0.8;
        p.grade.shafts = 0.7;
        p.grade.saturation = 1.1;
        p.skyZenith = c('#16306E');
        p.skyMid = c('#7A7CB8');
        p.skyHorizon = c('#FFB07A');
        p.skyBelow = c('#C89C98');
        p.snowLit = c('#FBEEE2');
        p.snowShade = c('#5A6EBE');
        p.snowDeep = c('#2A3CA0');
        p.fog = c('#D8B4B0');
        p.hemiSky = c('#7888D8');
        p.air.far = c('#6A6CB8');
        p.clouds.lit = c('#FFC89C');
        p.clouds.shade = c('#5E64A8');
        p.massif.glowK = 0.9;
        p.massif.glowLine = 120;
        p.grade.hi = c('#FFEED6');
        p.grade.lo = c('#D8E0FF');
        p.grade.posterSnow = 0.75;
        p.hazardDim = 0.9;
        p.stars = 0.2;
        p.giftGlow = 0.4;
        p.ghostGlow = 1.5;
        p.lanternGlow = 0.3;
        p.lamps = 1;
        p.bloom = 0.5;
      },
    },
  ],
  // Pinecrest at dusk (the Almanac's page 8): the run starts in the gold the day ends in, the town below is lit
  // by the Valley Leap and the line is crossed in the blue of the first night, its windows and lamps the light.
  alt: {
    name: 'Dusk',
    phrase: 'at Dusk',
    // (It starts in the day's gold, whose stop has 0.55 of the day gone.)
    dusk: 0.55,
    start: (p) => {
      JOURNEY.alpine[1].edit(p);
      p.lamps = 0.8;
      p.lampAir = 0.06;
    },
    journey: [
      { from: 700, at: 1900, dusk: 0.85, edit: (p) => JOURNEY.alpine[2].edit(p) },
      {
        // The first night: the sun under the far range, the sky a deep blue over a last rose band, stars, the
        // snow in the sky's cold light, and every lamp, window and lantern gate lit against it.
        from: 2500, at: 3300, dusk: 1,
        edit: (p) => {
          setSun(p, 33, 2.9, 24, 10);
          p.sunDisc = 0;
          p.sunGlow = 0.35;
          p.sunColor = c('#A8B8E8');
          p.skyZenith = c('#0A1848');
          p.skyMid = c('#2A3C88');
          p.skyHorizon = c('#6A6CB0');
          p.skyBand = { color: c('#E89C8C'), fade: 26, k: 0.45 };
          p.skyBelow = c('#3A4682');
          p.snowLit = c('#A4B4E2');
          p.snowShade = c('#343E92');
          p.snowDeep = c('#18205E');
          p.rim = c('#C8D4FF');
          p.fog = c('#3A4A8E');
          p.hemiSky = c('#4A5CB4');
          p.air.far = c('#24306E');
          p.clouds.lit = c('#6A74B8');
          p.clouds.shade = c('#2E3478');
          p.clouds.rim = c('#E8A08C');
          p.clouds.shadow = 0;
          p.massif.glowK = 0.25;
          p.massif.glowLine = 600;
          p.hazardDim = 0.82;
          p.stars = 0.85;
          p.lamps = 1.5;
          p.lampAir = 0.16;
          p.lanternGlow = 0.8;
          p.giftGlow = 0.5;
          p.ghostGlow = 1.5;
          p.bloom = 0.6;
          p.grade.shafts = 0;
          p.grade.saturation = 1.04;
          p.grade.contrast = 1.12;
          p.grade.exposure = 1.04;
          p.grade.hi = c('#FFF0DC');
          p.grade.lo = c('#DCE0FF');
          p.grade.glitter = 0.2;
          p.sparkle = 1.1;
        },
      },
    ],
  },
  places: [
    {
      // The gold's own leap (the second): honey on the lit snow, violet in the long shadows, the valley's
      // haze lit from the sun's side.
      kind: 'leap',
      nth: 1,
      edit: (p) => {
        // (Third pass: at 0.85 the valley's haze was a cream plate under the leap. Thinner, and honey
        // rather than cream, so the valley floor keeps its forms in the light.)
        p.fogFar *= 1.3;
        p.air.low = 0.5;
        p.atmo.valley = 0.55;
        p.atmo.valleyColor = c('#F2B878');
        p.atmo.rays = 1;
        p.grade.shafts = 1;
        p.grade.contrast += 0.04;
        p.grade.exposure! *= 0.95;
      },
    },
    {
      // The Valley Leap: the finish town in a pool of gold, everything else in long shadow.
      kind: 'leap',
      nth: 2,
      edit: (p) => {
        // (Third pass: the haze at 0.8 bleached the town to cream boxes with no spires. It thins and
        // deepens to amber, so the town's roofs and lit windows hold their darks inside the gold.)
        p.fogFar *= 1.4;
        p.air.low = 0.45;
        p.atmo.valley = 0.45;
        p.atmo.valleyColor = c('#EE9C5C');
        p.atmo.rays = 1;
        p.grade.shafts = 1;
        p.grade.contrast += 0.07;
        p.snowShade = c('#5A60B4');
        // (1.6 after the third pass; 1.3 after the fourth: on Low the lamps' pools on the open slope
        // under the leap were hard pale ovals.)
        lamps(p, 1.3);
        // (Round 8's review loop: still a hard white oval ahead of the sled on Low. Low paints the pools as a paler,
        // warmer step of the snow, kept under white, as Ember's.)
        p.poolSoft = 1;
      },
    },
    {
      // The First Drop (and any leap a shuffled course adds): the valley opens, haze in layers below,
      // shafts through the cloud.
      kind: 'leap',
      edit: (p) => {
        // (Second pass: at 0.85 the valley's haze lay over the lake as milk on High, and Low, which draws
        // less of it, showed the lake better. The haze thins and the frame takes more contrast.)
        p.fogFar *= 1.35;
        p.air.low = 0.5;
        p.atmo.valley = 0.5;
        p.grade.contrast += 0.05;
        p.grade.exposure! *= 0.95;
        p.atmo.rays = 1;
        p.grade.shafts = 1;
        // (Third pass: the valley floor was one white-cyan plate. Its snowfield opens into more frozen
        // lake, and the haze over it is blue, so the floor reads as lake and haze in layers.)
        p.massif.sea = 0.5;
        p.atmo.valleyColor = c('#9CC0EC');
        p.atmo.valley = 0.4;
        p.air.low = 0.25;
        p.fog = c('#B4D0F2');
      },
    },
    {
      // Timberline Glades: dappled, teal-green anchors the frame.
      kind: 'treerun',
      edit: (p) => {
        p.grade.exposure! *= 0.95;
        p.grade.contrast = 1.12;
        p.grade.saturation += 0.06;
        p.grade.lo = c('#D8F0EC');
        p.clouds.shadow = Math.max(p.clouds.shadow, 0.4);
        p.grade.shafts = 1;
        p.atmo.rays = Math.max(p.atmo.rays, 0.8);
      },
    },
    {
      // The glades run on through the fork and the chute to the lake's shore (ART.md 15: 700 to 1700):
      // the same dappled, teal-anchored grade, held a little under the morning's exposure so the open
      // slopes above the lake keep their blue shade instead of bleaching.
      kind: 'fork',
      nth: 0,
      edit: (p) => {
        p.grade.exposure! *= 0.94;
        p.grade.contrast = 1.13;
        p.grade.saturation += 0.06;
        p.grade.lo = c('#D8F0EC');
        p.clouds.shadow = Math.max(p.clouds.shadow, 0.42);
        p.grade.shafts = 1;
        p.atmo.rays = Math.max(p.atmo.rays, 0.8);
      },
    },
    {
      kind: 'chute',
      nth: 0,
      edit: (p) => {
        p.grade.exposure! *= 0.88;
        p.grade.contrast = 1.17;
        p.grade.saturation += 0.08;
        p.grade.lo = c('#D4ECF0');
        p.snowShade = c('#6690E4');
        // (The air clears toward the lake: the shore, the lodge and the ice ahead keep their darks.)
        p.fog = c('#B4D0F4');
        p.fogFar *= 1.3;
        p.air.low = 0.3;
        p.clouds.shadow = Math.max(p.clouds.shadow, 0.45);
        // (Fourth pass: with the sun ahead down the chute, full shafts fanned white rays across the lake's
        // first ice and blew it out to a grey road.)
        p.grade.shafts = 0.5;
        p.atmo.rays = 0.45;
      },
    },
    {
      // The benches under the second leap and the fork after them: the gold has come. Long violet-blue
      // shadows, the saturation up, the shafts full.
      kind: 'benches',
      edit: (p) => {
        p.grade.contrast += 0.04;
        p.grade.shafts = 1;
        p.atmo.rays = 1;
      },
    },
    {
      kind: 'fork',
      nth: 1,
      edit: (p) => {
        p.grade.contrast += 0.04;
        p.grade.shafts = 1;
        p.atmo.rays = 1;
      },
    },
    {
      // The second stage line's cruise, in the full gold. (Round 8's review loop: the bank that faces the low sun
      // was an empty cream page at 3000 to 3100 m; a step down, so its relief and the cloud's shadows read.)
      kind: 'cruise',
      nth: 2,
      edit: (p) => {
        p.grade.exposure! *= 0.95;
        p.grade.contrast += 0.03;
      },
    },
    {
      // Mirror Lake: high-key and wide, the one place the grade goes almost monochrome blue.
      kind: 'lake',
      edit: (p) => {
        p.grade.saturation = 0.92;
        p.grade.contrast = 1.14;
        p.snowDeep = c('#123A8C');
        // (Third pass: the ice read mid-blue because at a rider's angle it mirrors the horizon, which the
        // cloud stop had made cream. Over the lake the low sky is a clear pale blue, so the mirror holds
        // the black-cyan body under a blue sky.)
        // (Fourth pass: still mid-blue. A step deeper.)
        p.skyHorizon = c('#8CB0E2');
        p.skyMid = c('#3E78C8');
        // (Round 8's review loop: with the sun ahead down the lake the shafts fanned white over the ice and milked
        // it under the lens. They keep to the air over the far shore; the sun's path on the ice is the glaze's own.)
        p.grade.shafts = 0.35;
        p.atmo.rays = 0.35;
        p.grade.hi = c('#EEF6FF');
        p.grade.lo = c('#D4E4FF');
        p.fog = c('#BCD8F8');
        p.air.far = c('#6498E8');
      },
    },
    {
      // The covered bridge: the lamps come on against blue shade.
      kind: 'bridge',
      edit: (p) => {
        // (Round 8's review loop: at 1.2 the deck's snow under the lanterns was plain lilac, no pool under any of them.
        // Low paints them as a soft step, never a white oval.)
        lamps(p, 1.8);
        p.poolSoft = 1;
        p.grade.lo = c('#D8DEFF');
      },
    },
    {
      // Old Town: lamplight against blue shade, the warmest grade on the mountain.
      // (Third pass: at 1 the street's snow was flat lavender, with no amber under the lanterns.)
      kind: 'street',
      edit: (p) => {
        // (Round 8's review loop: at 1.6 the street's floor was still a flat lilac sheet by day, the fronts' shade with
        // no amber in it. Pools of amber with blue between, ART.md 15; Low's a soft step.)
        lamps(p, 2.3);
        p.poolSoft = 1;
        // (Round 8: the lanterns' light hangs in the street's evening air.)
        p.lampAir = Math.max(p.lampAir, 0.12);
        p.snowShade = c('#5064C8');
        // (The visual lift: half the street's snow is in the fronts' shade and the rest in lamplight, so
        // what it throws up under the eaves and balconies is cooler and a little amber.)
        p.lift.sun = 0.45;
        p.lift.tint = c('#FFF0DC');
        p.grade.gain = c('#FFF4E0');
        p.grade.hi = c('#FFEAC4');
        p.grade.lo = c('#D4D8FF');
        p.grade.saturation += 0.05;
        p.bloom += 0.1;
      },
    },
    {
      kind: 'finish',
      edit: (p) => {
        lamps(p, 1.1);
        // (Round 8's review loop: Low's pools on the square's floor read as two white spotlight ovals.)
        p.poolSoft = 1;
        p.grade.hi = c('#FFEED2');
        p.bloom += 0.04;
        // (The sun stands in the street's mouth at the line: at full shafts it flooded the frame orange
        // and bleached the coat.)
        p.grade.shafts = 0.35;
        p.sunGlow = 0.6;
      },
    },
  ],
};
