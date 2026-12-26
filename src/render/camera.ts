import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { cine, resetCine } from './cine';
import { WRECK_SLED } from './rider';
import { TOP_SPEED, blurK, breathFov, chaseBack, chaseFov, chaseRow, chaseUp, chatterK, chatterPitch, dashFov, edgeK, fastK, lookLead, lookReach, rumbleK, speedK, surgeFov } from './speedfeel';
import { CRASH_FREEZE_S, CRASH_PACK_NEAR_M, IDLE_FEEL, type Beat, type Feel, type GhostRef, type PassWord } from '../game/beats';
import type { GhostPose } from '../game/ghosts';
import type { Shot } from '../game/shots';
import { PLAIN_SHOT, type TitleLens } from '../game/keyart';
import type { SimEvent } from '../sim/sim';
import { winFamily } from '../game/winbeat';

// Chase camera (ART.md section 8): leads into turns, breathes FOV with speed, rolls into carves,
// shakes on impacts, punches on perfect landings, orbits on a crash (holding the ghost that rides past
// your wreck in the frame with it), frames portrait screens with a higher, wider view, eases a close
// rival into the frame, and on the results screen settles into a hero shot of the wreck.
//
// Weight (the fun pass): landings sink the lens and nod the horizon, a bump knocks it sideways and
// rolls it, a whisker flinches it away and tips the horizon, a max drift's release kicks harder than a
// stomp, throws it back and whips the horizon out of the lean and past level, a stomp streak shakes
// harder and knocks the horizon side to side, passes lean it toward the ghost, and a crash holds the
// lens still (and out of the snow) while the rider tumbles away from it before the orbit. Knocks are
// jolts: a stiff spring (omega 22, zeta 0.5) integrated exactly, so it settles alike at any frame
// rate. The shake runs on its own clock, slowed by hit-stops and held by a held frame or a pause.
// Every kick, shake, jolt, roll and freeze is off under reduced motion (Feel.reduced); the speed FOV
// breathing stays.
//
// Speed (speedfeel.ts): the lens climbs with speed rather than dropping into the snow. Height is read
// against the slope, not the sled: from 1.05 m over the sled on a falling slope the lens rode about
// 0.45 m over the snow, the road from 25 m on squeezed into a few rows of pixels behind the rider. At
// speed it stands clear of the slope, the rider sinks a little in the frame and the look reaches 1.5 s
// down the road, so what is coming is on the screen in time to steer round it.

//
// Directed shots (round 7, game/shots.ts): on the mountain's biggest leap the vista opens further into a
// held wide, with a slow hero frame at the top of the flight (the director's 'heroFrame' beat: the lens
// pushes in on a longer lens while render time slows); down the first street the lens drops low and steps
// aside into a tracking shot; and coming up on the mountain's reveal the look drifts a little off the road
// and whips back onto it as the place opens. None takes the steering: the sled, the look-ahead and the
// landing ring stay in the frame all through. Each writes the pipeline's cine state (cine.ts: depth of
// field, the focus distance, motion blur, the letterbox, the slow frame's scale), every field eased here.
// Under reduced motion the lens never moves for a shot and nothing slows; the letterbox and the depth of
// field still mark the beat.

/** Round 10 (DECISIONS 428): the finish shot's swing, kept across the reel (camera.ts finishState). */
export interface FinishState {
  t: number;
  az: number;
  r: number;
  up: number;
  side: number;
  res: number;
}

export interface CamTarget {
  pos: Vector3;
  /** Direction of travel in three.js space (unit, horizontal). */
  dir: Vector3;
  speed: number;
  steer: number;
  airborne: boolean;
  boost: number;
  /** Run only: the drift, which leans the horizon into it (absent reads as not drifting). */
  drifting?: boolean;
  /** The drift's locked direction (-1 or 1, the sign steer takes). */
  driftDir?: number;
  /** The drift's slip angle (radians). */
  slip?: number;
  /** Title only: the nearest ghost to share the hero shot with (three.js world position). */
  mate?: Vector3 | null;
  /** Run only: the chest of the ghost the HUD's rival pill names (three.js world position). */
  rival?: Vector3 | null;
  /** Run start, 1 easing to 0: the chase rides higher and further back while the mood card shows. */
  intro?: number;
  /** Crash only: the chest of the ghost riding past your wreck (crashPack, three.js world position),
   *  which the crash orbit frames with the wreck; absent or null when none rides by. */
  pack?: Vector3 | null;
  /** Crash only: where you fell (the sim's crash spot, three.js), the line the pack's passes are told
   *  at; absent or null outside a crash. */
  fell?: Vector3 | null;
  /** Run only: off the great ramp and still in the air (sim.ts greatAir): the flight the black bars are kept for. */
  great?: boolean;
  /** Run only: seconds in the air so far (0 on the snow), for the big-air vista. */
  airTime?: number;
  /** Run only: the landing aid's predicted seconds to touchdown (Infinity on the snow or unknown). */
  airLeft?: number;
  /** Run only: an overlook's open side and how fully it is open (overlook.ts): + toward three.js +x,
   *  - toward -x, 0 none (or a ridge, open both ways). The chase leans its look and roll toward it. */
  open?: number;
  /** Run only: a composed place's placement (compose.ts ComposePlan.place, at its weight there): metres up, back and
   *  aside (+ toward three.js +x), a turn of the look (radians, + toward +x), and what it adds to the horizon's cap
   *  and the rider's row. The chase eases toward it (CamPlacer). */
  place?: Readonly<PlaceSet> | null;
  /** Run only: a wipeout's tumble, 0 riding, 1 from the first frame of one to the last: the lens eases
   *  out and up and holds the rolling rider in the middle. */
  tumble?: number;
  /** Run only: a wall ride, + on the +x bank, - on the -x bank, 0 none: the horizon leans with it. */
  wall?: number;
  /** Run only: how far up a big wall the sled is (sim/pipes.ts), 0 to 1, signed as `wall`: the lens banks with it. */
  bigWall?: number;
  /** Finish only: the results card is up, so the held shot makes room for it. */
  results?: boolean;
  /** Run only: the legend in reach (MarqueeWorld.legendShot, LanternWorld.legendShot): where to look, in
   *  three.js space, and how near its peak it is (0 to 1). The chase turns and lifts a little toward it. */
  legend?: { x: number; y: number; z: number; peak: number } | null;
  /** Round 11 (the course2 lane, S10), run only: the set piece's object the lens draws toward (VerbWorld.focus, through
   *  MarqueeWorld.pieceShot): where, in three.js space, and how much (0 to 1). */
  piece?: { x: number; y: number; z: number; w: number } | null;
  /** Round 8 (speed), run only: a dash is running (the sim's dash): the lens surges with it. */
  dash?: boolean;
  /** Round 8 (speed), run only: how hard the snow under the runners is, 0 deep powder to 1 ice: the chatter. */
  hard?: number;
  /** Round 8 (speed), run only: Spirit Flow's picture, 0 to 1 (spiritflow.ts flowLook): the lens opens with it. */
  flow?: number;
}

/** The legend look: the most the lens turns toward a legend (radians, about 8 degrees: the rider stays in the
 *  middle third and the line ahead in frame), the most it lets the rider sink to lift the sky into frame
 *  (NDC), the elevation at which the lift is whole, and how fast it eases in and out (1/s). */
export const LEGEND_YAW_MAX = 0.14;
export const LEGEND_LIFT_NDC = 0.16;
const LEGEND_LIFT_FULL = 0.2;
const LEGEND_DEAD = 0.06;
/** The lowest the legend's lift may leave the rider in the frame (NDC: -0.4 is 70% of the way down). */
const LEGEND_RIDER_FLOOR = -0.4;
const LEGEND_EASE_IN = 1.3;
const LEGEND_EASE_OUT = 0.9;

/** Round 11 (the course2 lane, S10): a set piece's look, with limits of its own. Three set pieces showed the sled's air
 *  or a plain street at their beats, not their object (a blind sort, notes/r11-course1.md section 4): a swinging gate's
 *  fire baskets, a stair's next landing under its lip, a surge's forge gate and far line. While one plays the chase turns
 *  toward its object (at most PIECE_YAW_MAX, half again the legend look's) and tips (at most PIECE_TILT_MAX, up or down)
 *  until the object sits between PIECE_LOW and PIECE_TOP on the screen (NDC), never so far that the rider leaves
 *  LEGEND_RIDER_FLOOR to PIECE_RIDER_TOP. The object is always the next thing the player steers for, so the look leads
 *  the steering, never against it; it eases over about a second, and is off in a tumble, the run's reveal and reduced
 *  motion. (Course0's sketch at the legend look's 0.14 rad and 0.16 NDC moved the frame a few dozen pixels.) */
export const PIECE_YAW_MAX = 0.22;
export const PIECE_TILT_MAX = 0.16;
const PIECE_TOP = 0.42;
const PIECE_LOW = -0.3;
const PIECE_RIDER_TOP = 0.1;
const PIECE_DEAD = 0.04;
const PIECE_EASE_IN = 1.6;
const PIECE_EASE_OUT = 1.1;

const smooth01 = (x: number) => {
  const k = x < 0 ? 0 : x > 1 ? 1 : x;
  return k * k * (3 - 2 * k);
};

/** A place's placement of the chase lens (compose.ts LookSet). */
export interface PlaceSet {
  up: number;
  back: number;
  aside: number;
  yaw: number;
  horizon: number;
  row: number;
}

/** How a composed place moves the chase lens (round 8, the compose lane): eased toward the place's own set over
 *  about PLACE_EASE seconds, so the lens rises, steps aside and turns over the stretch's ramp and never jumps; a
 *  phone takes PLACE_TALL of it (its lens is high already); the big-air vista and the hero frame take over from it.
 *  It is a framing held over a place, as the speed's height is, so reduced motion keeps it (eased slower). It never
 *  takes the steering. Kept in its own object so the lens's other work (the speed lane's FOV and breath) is apart. */
const PLACE_EASE = 1.1;
const PLACE_TALL = 0.5;
export class CamPlacer {
  readonly now: PlaceSet = { up: 0, back: 0, aside: 0, yaw: 0, horizon: 0, row: 0 };
  step(want: Readonly<PlaceSet> | null | undefined, dt: number, on: boolean, portrait: boolean, reduced: boolean): void {
    const k = 1 - Math.exp(-dt / (PLACE_EASE * (reduced ? 2 : 1)));
    const m = on && want ? (portrait ? PLACE_TALL : 1) : 0;
    const n = this.now;
    n.up += ((want ? want.up : 0) * m - n.up) * k;
    n.back += ((want ? want.back : 0) * m - n.back) * k;
    n.aside += ((want ? want.aside : 0) * m - n.aside) * k;
    n.yaw += ((want ? want.yaw : 0) * m - n.yaw) * k;
    n.horizon += ((want ? want.horizon : 0) * m - n.horizon) * k;
    n.row += ((want ? want.row : 0) * m - n.row) * k;
  }
  reset(): void {
    const n = this.now;
    n.up = n.back = n.aside = n.yaw = n.horizon = n.row = 0;
  }
}

export type CamMode = 'chase' | 'crash' | 'orbit' | 'hero' | 'finish';

/** Compass angle of a horizontal direction: 0 straight down the course (-z), positive toward +x. */
function azimuth(x: number, z: number): number {
  return Math.atan2(x, -z);
}

function wrapAngle(a: number): number {
  return a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
}

/** Results hero shot fallbacks, tried in order: heights above the wreck, then turns off the set view.
 *  The first is low, under the seated rider's eye line, so the rider and its upturned sled stand as
 *  one silhouette against the sky rather than being looked down on against a snow wall. */
const HERO_UPS = [0.45, 1.1, 2.0, 3.2];
const HERO_YAWS = [0, 0.4, -0.4, 0.8, -0.8];
/** By the treeline the lens starts a little higher, on the bank looking across at the wreck in front
 *  of the forest wall; the last is a crane shot over the canopy, for when every lower spot is walled in. */
const HERO_UPS_TREES = [0.6, 1.0, 1.5, 2.2, 3.2, 8];
/** How far the lens may stand back from the set distance (multiples of it) before it gives up on a
 *  level shot: a wreck in the forest is framed from out on the open course through the treeline
 *  rather than from a crane straight above it. */
const HERO_BACKS = [1, 1.6, 2.2];
/** Metres past the corridor's edge where the forest wall begins (FOREST_LIMIT plus a little). */
const TREELINE = 10.3;
/** A hero framing that cannot see the wreck at all. */
const HERO_BLOCKED = 99;
/** Walled in on every framing above (a wreck at a ravine's foot, a tunnel's wall): every way round it,
 *  before the lens gives up on standing level with it. */
const HERO_ROUND = [Math.PI, 1.2, -1.2, 2, -2, 2.6, -2.6];
/** A lens keeps this far clear of a wall's drawn rock, and a sight line clears it by this much: the
 *  terrain's facets cut across the rock's jagged noise between vertices. */
const ROCK_CLEAR = 0.6;

// The jolt spring: omega 22 rad/s, zeta 0.5, integrated exactly (closed form per frame).
const J_OMEGA = 22;
const J_A = J_OMEGA * 0.5;
const J_WD = J_OMEGA * Math.sqrt(1 - 0.25);
/** Peak displacement of the spring after a unit velocity impulse: a jolt's amount is its peak. */
const J_PEAK = (() => {
  const tp = Math.atan(J_WD / J_A) / J_WD;
  return (Math.exp(-J_A * tp) * Math.sin(J_WD * tp)) / J_WD;
})();
/** The lens may roll this far either way (ART.md section 8: about 4 degrees). */
const ROLL_MAX = 0.07;
/** Pass words that lean the lens toward the ghost (race-news). */
const NUDGE_WORDS: ReadonlySet<PassWord> = new Set<PassWord>(['slung', 'double', 'triple', 'streak', 'duelWon', 'heldOff']);
/** Bank kicks by tier (none for tier 0, nor for a bump bank). */
const BANK_KICK = [0, 0.15, 0.25, 0.4];
/** Drift release kicks by tier: a max drift's outranks a single stomp's 0.9. */
const RELEASE_KICK = [0, 0.3, 0.5, 1];
/** A max drift's release knocks the horizon this far past level, the other way from the drift's lean
 *  (radians, the knock's peak over the lean it cancels). */
const RELEASE_KNOCK = 0.03;
/** The crash orbit: radius, height over the wreck, and drift (radians per second of scaled time). */
const ORBIT_R = 7.5;
const ORBIT_UP = 3.2;
const ORBIT_SPIN = 0.55;
/** The crash orbit's turn to face the pack: a start further than ORBIT_CUT (radians) from where the
 *  held lens stood is a cut, a nearer one a swing at ORBIT_EASE per second, at most ORBIT_SWING
 *  radians per second of scaled time. The orbit winds up over ORBIT_WIND seconds from the hold. */
const ORBIT_CUT = 0.6;
/** Facing the pack, the lens stays downhill of the wreck, at most this far (radians) off looking
 *  straight up the slope. */
const ORBIT_FACE = 0.9;
const ORBIT_EASE = 5;
const ORBIT_SWING = 3.6;
const ORBIT_WIND = 0.15;
/** The orbit rides along with a sliding wreck, winding in over this many seconds from the hold. */
const ORBIT_CARRY_WIND = 0.4;
/** Facing the pack, the lens sits low (this high over the wreck, about head height over the snow
 *  downhill of it) and looks a little over the wreck, so the slope it came down fills the frame with
 *  the ghosts riding down it. From the orbit's usual 3.2 m, the downhill lens stood 5 m over its own
 *  snow and looked down onto a sheet of white with the pack as specks at the top edge. */
const ORBIT_PACK_UP = 1.3;
const ORBIT_PACK_LOOK = 1.1;
/** The pack lens's search for a clear spot: radii (the orbit's, then closer), turns off the set
 *  facing (radians), and where along the line to the wreck a trunk would hide it. */
const PACK_RADII = [ORBIT_R, 5.5, 4];
const PACK_TURNS = [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9];
const PACK_SIGHT = [0.35, 0.65];
/** No prop's foot this close to the pack lens (metres): props dissolve inside about 3.6 m of a lens. */
const PACK_CLEAR = 3.4;
/** The drifting orbit's search for open air when it starts walled in, each way round from the lens
 *  (radians). */
const ORBIT_SCAN = 0.3;
/** The pack lens stays on the downhill side: at most this far (radians) off straight downhill. */
const PACK_DOWNHILL = 1.4;
/** The ghost that passes your wreck (CamTarget.pack) is looked for from CRASH_PACK_NEAR_M behind
 *  where you fell to this far past it (metres). */
const PACK_PAST_M = 6;
/** Framing it: the look eases toward the midpoint of the wreck and that ghost by up to PACK_LOOK, at
 *  PACK_LOOK_EASE per second (only once it is in front of the lens). */
const PACK_LOOK = 0.45;
const PACK_LOOK_EASE = 5;
/** While that ghost rides past, the orbit's drift holds, easing in and out at this rate per second (so
 *  when the pack clears the drift winds back up rather than restarting at full speed in one frame). */
const PACK_HOLD_EASE = 3;
/** ...and the lens narrows (eased in and out at PACK_ZOOM_EASE per second) until that ghost stands
 *  about PACK_TALL of the frame's height (of 1.6 widths on a phone, as the ghost layer measures
 *  size), as far as the wreck stays inside the middle 70% of the frame and the ghost inside 85%,
 *  never under PACK_FOV_MIN degrees. Feet to head, a seated ghost on its sled stands PACK_GHOST_H. */
const PACK_TALL = 0.1;
const PACK_FOV_MIN = 40;
const PACK_ZOOM_EASE = 4;
const PACK_GHOST_H = 1.55;
/** The wreck's extent over and under its middle (metres; the tumbling rider's limbs and its sled) and
 *  the share of the frame it stays in. */
const PACK_WRECK_UP = 0.9;
const PACK_WRECK_DOWN = 0.6;
const PACK_WRECK_IN = 0.7;
const PACK_GHOST_IN = 0.85;
/** The highest that ghost's chest sits in the frame (from the middle, 1 at the top edge: about 32% of
 *  the height from the top on a wide screen, 45% on a phone, whose race row hangs lower). */
const PACK_CHEST_TOP = [0.35, 0.1];
/** The pack tripod: when the ghost riding past will cross the line you fell on more than PACK_FORE_D
 *  metres from the wreck (the wreck slid on down the slope, or the ghost rides wide of it), the pack
 *  lens downhill of the wreck sees it only as a speck far up the slope as the HUD names it. The lens
 *  cuts instead to a tripod on the far side of that crossing from the wreck, TRIPOD_BACK metres out
 *  (the first clear of the trees) and TRIPOD_SIDE to one side (toward the course's middle first, so
 *  the ghost never hides the wreck), TRIPOD_UP over the snow: the ghost rides past the lens and on
 *  toward your wreck, the two lined up in the frame, and it is about 10 m out as it passes you. The
 *  lens stands over head height and looks down on it (from head height a ghost flying a kicker there
 *  rose into the HUD's race row), and only for a crossing within TRIPOD_REACH of the wreck (a pack
 *  riding 35 m wide of a wreck in the trees left the wreck a speck past the bottom of the frame). */
const PACK_FORE_D = 5;
/** Off for now: standing beyond a crossing up to TRIPOD_REACH out, the tripod drew the wreck 20 to 25
 *  px tall and the passer under 40 px (the fun panel's round 3), against 90 px for the wreck in the
 *  pack orbit's own framing. It needs a nearer stand before it comes back. */
const PACK_TRIPOD = false;
const TRIPOD_BACK = [9, 11, 7];
const TRIPOD_SIDE = 3;
const TRIPOD_UP = 2.6;
const TRIPOD_REACH = 24;

/** The big-air vista (camera and motion round): a flight predicted to last VISTA_FROM seconds or
 *  more starts to open the lens out, fully from VISTA_FULL. It eases out over the first half second
 *  of air and is back in VISTA_BACK seconds before the predicted touchdown, so the landing ring's
 *  stomp window is judged from the usual chase framing. At full weight the lens stands VISTA_OUT
 *  metres further back, VISTA_UP higher and VISTA_SIDE to one side (toward the course's middle),
 *  with VISTA_FOV degrees more lens, and lets the view look further down so the valley opens under
 *  the rider. */
const VISTA_FROM = 1.0;
const VISTA_FULL = 1.9;
const VISTA_BACK = 0.35;
// (The review loop, twice: at 2.6 m and then 2.1 m back with 6 and then 4 degrees more lens, the rider at
// a vista's apex was a tenth of the frame's height or less, against ART.md 15's rule 4. The lens keeps its
// height and its side step, so the valley still opens under the rider, and stands closer.)
const VISTA_OUT = 1.5;
const VISTA_UP = 2.1;
const VISTA_SIDE = 1.7;
const VISTA_FOV = 3;
/** The predicted landing spot is kept above this share of the frame's lower half (NDC). */
const VISTA_RING_NDC = -0.78;
/** The chase's follow: the lens trails its set point by speed / FOLLOW_RATE metres, so a boost surges
 *  away from it. Speed sensation lives in speedfeel.ts; from 22 m/s the lens rumbles over the snow
 *  (RUMBLE_Y metres at most, only at the cap), and from 36 m/s it trembles (EDGE_ROLL radians at most)
 *  on the edge of control. */
const FOLLOW_RATE = 9;
const RUMBLE_Y = 0.03;
/** Round 8 (speed): the chatter of hard snow at its fullest (on ice at the cap): the lens's lift (metres) and
 *  its look's pitch and yaw (radians), a fine high judder under the rumble's slower one. */
const CHATTER_Y = 0.012;
const CHATTER_PITCH = 0.0028;
const CHATTER_YAW = 0.0015;
/** The chatter's fastest beat (Hz): over half the frame rate it would alias into a slow wobble. */
const CHATTER_HZ_MAX = 26;
const EDGE_ROLL = 0.0035;
/** Looking down the slope, the lens stands chaseUp metres clear of the snow from about this speed. */
const CLEAR_FROM = 15;
const CLEAR_FULL = 28;
/** The widest the chase breathes, whatever piles up on top of the speed (degrees). */
const CHASE_FOV_MAX = 96;
/** The look's turn toward the road ahead, at most (radians). */
const LEAD_MAX = 0.28;
/** A wipeout's tumble: how far the lens eases back and up, and how high in the frame the rider rolls. */
const TUMBLE_OUT = 1.3;
const TUMBLE_UP = 0.8;
const TUMBLE_NDC = -0.08;
/** A wall ride's lean of the horizon (radians). */
const WALL_ROLL = 0.03;
/** And up a big wall (DECISIONS 507): how far the horizon banks at its top (rad), and how much wider the lens opens (deg). */
const BIG_ROLL = 0.62;
// (DECISIONS 524: 7 degrees made the rider a speck and the wall a road. The lens rides a third closer up there instead.)
const BIG_FOV = 2;
const BIG_CLOSE = 0.33;
/** DECISIONS 524: how far the chase lens keeps from whatever stands solid at the side (m: a house front, a canyon's rock, a
 *  big wall's top), and how far off the middle the rider may then stand (NDC). Hugging an edge, the lens rode a metre off
 *  the wall and the wall filled half the frame. */
const WALL_CLEAR = 4;
const WALL_RIDER_X = 0.36;
const WALL_EASE = 5;
/** DECISIONS 524, the swing: once a stage, over its leap, the lens goes out to the side for about three seconds, the sled
 *  small against the mountain's own peak, and is home before the landing. Metres from the rider and over it, the lens
 *  (deg), where the rider and the peak stand on the screen (NDC x), and the rider's row. */
const SWING_R = 14;
const SWING_R_TALL = 13;
/** How far round (1 the whole way to the side) and metres over the rider, best first: the first pair with the mountain clear
 *  of the lens is the flight's. Between a canyon's walls it stays more behind and stands higher. */
const SWING_TRY: readonly (readonly [round: number, rise: number])[] = [[1, 3], [0.75, 3], [1, 4.5], [0.5, 3], [0.75, 4.5], [0.3, 3], [0.5, 4.5], [0.3, 4.5], [1, 6.5], [0.5, 6.5]];
const SWING_ROOM = 0.8;
const SWING_FOV = 58;
const SWING_FOV_TALL = 76;
const SWING_RIDER_X = 0.32;
const SWING_PEAK_X = 0.42;
const SWING_ROW = -0.2;
/** The rider's row sinks this much for each metre the lens stands higher, so the peak's top stays in the picture. */
const SWING_ROW_UP = 0.06;
/** Seconds: least flight left to start one, its way out and back, the most it stays, and how long before touchdown the
 *  lens is the chase's again. */
export const SWING_NEED = 1.9;
const SWING_IN = 0.85;
const SWING_BACK = 0.7;
const SWING_HOLD = 3;
export const SWING_HOME = 0.5;
/** The peak may stand this far round from the way down (rad) and still be what the swing looks at. */
const SWING_PEAK_MAX = 0.4;
/**
 * Round 10 (the hud lane): the chase lens holds the horizontal distance it keeps on a straight through a carve or a
 * wall ride, never nearer than this share of it. The eased follow cuts the chord of a carve's arc, and stepped in by
 * up to 7% (the rider grew and the road ahead went behind its hat). The straight's distance is followed at HOLD_RATE.
 */
const HOLD_SHARE = 0.995;
const HOLD_RATE = 2.5;
/** Round 11 (clear4): metres past its set point and the follow's lag (speed / FOLLOW_RATE) at which the lens is still
 *  flying in (from the title's shot, the results' frame or the finish town), not chasing: the hold neither learns nor
 *  keeps such a distance. It learned the fly-in's hundreds of metres and, at the first steer, held the lens there: run 2
 *  rode 270 m from a lens that never came in (shots/r11/clear4/lens3). */
const HOLD_FLY_M = 4;
/** The finish: seconds of render time the lens takes swinging round to the rider's front, the angle it
 *  stops short of head-on (a three-quarter view), and where it comes to rest. */
const FINISH_SWING_S = 2.5;
/** Round 12 (b1, R3): a close finish's photo. While the close hold lasts (the eased clock's first PHOTO_S seconds) the
 *  finish lens frames the two riders together: it looks toward their middle and stands back to hold both (PHOTO_FILL of
 *  the frame's half width), then lets go into today's swing by PHOTO_S + PHOTO_OUT. You come first: the look goes toward
 *  the other rider only as far as the lens, where it stands, still holds you within PHOTO_FILL of the half width. */
const PHOTO_S = 0.95;
const PHOTO_OUT = 0.6;
const PHOTO_FILL = 0.7;
/** How fast the photo's weight comes and goes (1/s of the finish's eased clock, twice over: it starts and stops without a
 *  step). The finish lens copies its set point every frame, so a weight set at once cut the lens metres at the line and
 *  back again on a skip; eased twice, its steepest is about a twentieth of the way a frame. */
const CLOSE_PHOTO_EASE = 7;
/** The most the photo stands the lens back past today's finish lens (m), at every aspect. (The critics' recheck: framed by
 *  the screen's width alone, a phone held upright stood it 9 m back for a rider 7 m beside you and 22 m for one 14 m
 *  beside, stepping up to 1.2 m a frame; a wide screen 6.5 m for one 14 m beside. The second recheck: capped, the look
 *  is capped with it (above), so you stay within PHOTO_FILL of the half width, 0.66 at most on a wide screen and 0.28 on
 *  a phone held upright. There a rider beside you comes into the frame as the swing turns, a little before today's lens
 *  brings it in. The photo's own step is at most 0.2 m a frame on either aspect, 0.23 m on a skip. A turn of the screen
 *  mid-photo moves the photo's part of the lens 0.9 to 4.6 m in that frame (the lens, all told, up to 5.2 m), where the
 *  whole picture is laid out again; today's lens steps up to 0.8 m there.) */
const PHOTO_BACK = 3.5;
/** Round 12 (b1, S2): a set piece won's look, for the counted verbs back toward the last object taken and for the races
 *  toward the beaten machine: at most WIN_YAW (radians, about 6 degrees: under the set piece's own look, so the line
 *  ahead stays in the frame and the steering is never taken), for WIN_LOOK_S seconds. */
const WIN_YAW = 0.105;
const WIN_LOOK_S: Readonly<Record<'counted' | 'race', number>> = { counted: 0.8, race: 0.6 };
const FINISH_SHORT = 0.55;
const FINISH_R = 5.2;
// (The visual lift, poster lane: on a phone the standing, cheering rider at 6.6 m filled the open band and lost
// its head under the moment's line; from further back the whole figure stands in the band's lower part.)
const FINISH_R_PORTRAIT = 9.2;
/** Portrait results (contract C6): where in the open band the rider is centred, as a multiple of the band
 *  measured from the top (0.5 its middle): low enough that the moment's line over the band's top clears the
 *  head and the stars. (DECISIONS 528: 1.36 until the results lost their panel. The cards stand at the foot now, so there
 *  is snow to spare under the rider and the bobble of the hat was touching the second line.) */
const BAND_AIM = 1.7;
const FINISH_UP = 0.95;
/** Its lens, and where the rider sits (NDC): low in a wide frame, the sky over the slope above it, where
 *  the shells burst. A lens straight at the rider saw only the snow it came down. */
const FINISH_FOV = 60;
const FINISH_NDC = -0.38;
/** Held on the rider, it creeps on round this fast (radians per second), so the hold is never a still. */
const FINISH_CREEP = 0.035;
/** Round 12 (q5, qa's eighth fault): in a wide frame, the results' words over the rider's column (ChaseCamera.wordsBox)
 *  take the rider lower in the frame until the top of its hat (FINISH_HEAD_M over its feet, arms up beside it) stands
 *  FINISH_WORDS_PAD (NDC) under them, by at most FINISH_LOW_MAX (NDC: the sled stays on the screen, its runners about
 *  0.4 under the aim), eased at FINISH_LOW_EASE a second. At 800x450 "A new best time, 102.1 s quicker" ran over the hat.
 *  (The head's height read off the standing rider at 800x450: two metres over its feet is its face, its highest mesh's box
 *  2.68, the pompom's top about 2.5 in the picture.) The critic's m4: read with the Pom Beanie, the starting hat; the
 *  tallest in the garage, the Braided Chullo, stands 0.07 m over it (each hat's head as meshes.ts riderHeadGeometry builds
 *  it, 0.06 at the rider's 1.2 scale), every other one lower (the Long Knit Cap 0.05 under, the Pom Muffs 0.22): the
 *  tallest's, so whichever is worn stands clear. */
export const FINISH_HEAD_M = 2.67;
const FINISH_HEAD_HALF = 0.12;
const FINISH_WORDS_PAD = 0.04;
const FINISH_LOW_MAX = 0.4;
const FINISH_LOW_EASE = 3;
/** Section entrances: the kind of course RISE_AHEAD metres ahead changing (into anything but a
 *  cruise) lifts the lens RISE_UP metres and back RISE_OUT over RISE_S seconds, then settles. */
const RISE_AHEAD = 34;
const RISE_UP = 0.55;
const RISE_OUT = 0.5;
const RISE_S = 2.2;
/** The desktop title's crane: one cycle of TITLE_CYCLE seconds from a wide establishing shot high
 *  over the course (the panorama, the valley, the low sun) down into the close hero shot and back. */
const TITLE_CYCLE = 34;
/** Overlooks (overlook.ts): while one bank stands open the chase turns its look OPEN_YAW radians
 *  toward it (the rider moves about 5% of the width off centre, the run ahead stays in frame), leans
 *  the horizon OPEN_ROLL toward the drop and rises OPEN_UP metres to see over the lip, easing in and
 *  out over about OPEN_EASE seconds. A phone takes half. It gives way to the big-air vista, and is off
 *  under reduced motion. */
const OPEN_YAW = 0.12;
const OPEN_ROLL = 0.024;
const OPEN_UP = 0.35;
const OPEN_EASE = 1.4;
/** Round 9 (Gullhaven, notes/r9-gullhaven-world.md): a long flight beside a fall of hundreds of metres. Where the
 *  course says a fall opens beside the flight (fallSide), the vista steps out over it instead of toward the course's
 *  middle, and the look leans toward it by the overlook's own lean (OPEN_YAW, OPEN_ROLL), so the cleft and the sea far
 *  below come into the frame beside the rider: the vista's allowance and the overlook's, nothing past them, home before
 *  the stomp with the vista and off under reduced motion. */
const FALL_YAW = OPEN_YAW;
const FALL_ROLL = OPEN_ROLL;
/** The reveal: as an overlook opens the lens takes a breath for REVEAL_S seconds, rising REVEAL_UP
 *  metres and back REVEAL_OUT, turning a further REVEAL_YAW toward the drop and letting the rider sink
 *  a little in the frame, then settles to the lean. Once per overlook. */
const REVEAL_S = 3.2;
const REVEAL_UP = 0.9;
const REVEAL_OUT = 0.7;
const REVEAL_YAW = 0.07;

/** The held wide on the biggest leap: what it adds to the vista at full weight (metres back, up and aside,
 *  degrees of lens) and its letterbox. It rides the vista's own weight, so it is in as the flight opens
 *  and home before the stomp window, as the vista is. */
// (The review loop: at 3 m back and 4 degrees on top of the vista's own, the rider was a thirtieth of the
// frame at the apex of the game's one image. The wide keeps its height and its side step and gives back
// two fifths of its distance.)
// (And again after the third pass: 1.8 m and 2 degrees left the rider a twelfth of the frame at the apex
// of the game's one image. 0.9 m and 1 degree.)
const WIDE_OUT = 0.9;
const WIDE_UP = 1.5;
const WIDE_SIDE = 2.0;
const WIDE_FOV = 1;
/** The slow hero frame: from wherever the wide stood, the lens pushes in to HERO_BACK metres behind its
 *  set point and HERO_UP over the sled (half as far again on a phone, whose rider is already big),
 *  HERO_SIDE round to the vista's side, on a HERO_FOV degree lens: the rider three times the size it was
 *  in the wide, the valley soft behind it. */
const HERO_BACK = 0.6;
const HERO_UP = 1.5;
const HERO_SIDE = 2.4;
const HERO_FOV = 56;
const HERO_FOV_TALL = 78;
/** The tracking shot down a street: down toward the snow, aside toward the street's middle and a little
 *  further back (the longer lens brings the rider back to its size and stacks the street up behind it), under a thin letterbox with a little depth of field. */
const TRACK_DOWN = 0.75;
const TRACK_SIDE = 1.5;
const TRACK_CLOSE = -1.1;
const TRACK_FOV = 8;
const TRACK_DOF = 0.3;
/** Round 8's review (Frostfang's last leap): the hero frame's depth of field. At a beat's full blur the valley the
 *  flight is over (the town, the Fang) went to mush; at half it is soft and still read. */
const HERO_DOF = 0.5;
/** The whip-pan onto a reveal: over the last WHIP_LEAD_S seconds before the place the look drifts
 *  WHIP_PRE radians off the road (it stays in the frame: the lens sees over 50 degrees to each side), then
 *  whips back across in WHIP_S seconds, WHIP_OVER past dead ahead, and settles over WHIP_SETTLE. With
 *  an overlook's lean it never turns the look more than SHOT_YAW_MAX. A phone takes half. */
const WHIP_PRE = 0.2;
const WHIP_OVER = 0.07;
const WHIP_S = 0.22;
const WHIP_SETTLE = 0.6;
const WHIP_LEAD_S = 1.0;
const SHOT_YAW_MAX = 0.32;
/** The place shot (round 8): how fast it comes in and goes back (1/s), how far short of its end it hands back. */
const PLACE_IN_RATE = 2.4;
const PLACE_OUT_RATE = 1.8;
const PLACE_HANDBACK = 40;

/** Scratch for crashPack (Map.forEach with a module-level callback: no per-frame allocation). */
const packScan = { x: 0, z: 0, best: Infinity, p: null as GhostPose | null };
function scanPack(p: GhostPose | null): void {
  if (!p || p.done) return;
  const dz = p.z - packScan.z;
  if (dz < -CRASH_PACK_NEAR_M || dz > PACK_PAST_M) return;
  const dx = p.x - packScan.x;
  const d = dx * dx + dz * dz;
  if (d < packScan.best) {
    packScan.best = d;
    packScan.p = p;
  }
}

/** The crash orbit's pack (CamTarget.pack): the chest of the live ghost nearest where you fell (sim
 *  x and z), from CRASH_PACK_NEAR_M behind it to PACK_PAST_M past it, in three.js space into `out`;
 *  null when none rides there. */
export function crashPack(poses: ReadonlyMap<number, GhostPose | null>, x: number, z: number, out: Vector3): Vector3 | null {
  packScan.x = x;
  packScan.z = z;
  packScan.best = Infinity;
  packScan.p = null;
  poses.forEach(scanPack);
  // (Set by the callback, which the compiler's narrowing does not see.)
  const p = packScan.p as GhostPose | null;
  packScan.p = null;
  return p ? out.set(p.x, p.y + 0.8, -p.z) : null;
}

export class ChaseCamera {
  readonly camera: PerspectiveCamera;
  mode: CamMode = 'chase';
  private pos = new Vector3();
  private look = new Vector3();
  private dirS = new Vector3(0, 0, -1);
  private fov = 64;
  private roll = 0;
  private shakeAmp = 0;
  private punch = 0;
  private aspect = 16 / 9;
  private orbitAngle = 0;
  /** Desktop title: the eased sweep around the hero (it steers a sharing ghost clear of the logo). */
  private sweepS = 0;
  /** Phone title: the eased screen position of the hero (left of centre, or across from a ghost). */
  private heroXS = 0;
  /** Results hero shot: the clear framing in use (a turn off the set view, and a height). */
  private heroPicked = false;
  private heroYaw = 0;
  private heroUp = HERO_UPS[0];
  private heroBack = 1;
  /** Where the wreck was when the framing was picked: it is picked again once the wreck has slid on
   *  (a framing picked while it still tumbled could end up with a trunk across the settled rider). */
  private heroFrom = new Vector3();
  /** Scratch: the turns a hero pick tries (the culprit's first, when there is one). */
  private heroYawList: number[] = [];
  /** Compass direction the results hero shot looks along (the wreck turns its profile to it). */
  heroAz = 0;
  /** Portrait results (contract C6): the share of the height, from the top, that the card leaves
   *  open for the hero shot (the safe-area inset included); the wreck is centred in that band. */
  heroBand = 0.28;
  /** How much of speed's blur the mountain keeps (Sakura, the calm mountain, half; 1 elsewhere). world.ts sets it. */
  blurCalm = 1;
  /** The eased look-ahead point of the landscape chase, before the rival bias turns the view. */
  private lookS = new Vector3();
  /** Sell top fix 1: the eased turn (radians, + toward screen right) and extra FOV (degrees) that
   *  keep a close rival in the frame. */
  private rivalYaw = 0;
  private rivalFov = 0;
  /** The eased sideways step (metres, + to the right) that shows a drafted ghost beside the rider. */
  private slipX = 0;
  /** Eased 0 to 1: airborne, and a chaser close behind in your lane (the lens eases back for each). */
  private airK = 0;
  private chaseK = 0;
  /** The big-air vista's eased weight (0 to 1), the side it swings to (eased, + to the right of
   *  travel) and the side picked for this flight (0 until one is). */
  private vistaK = 0;
  private vistaS = 0;
  /** An overlook's eased lean (signed, + toward three.js +x; OPEN_YAW and friends), its reveal's
   *  seconds left and side, and whether the next overlook may start one. */
  private openK = 0;
  /** A composed place's placement, eased (compose.ts; CamPlacer). */
  readonly placer = new CamPlacer();
  private revealLeft = 0;
  private revealSide = 0;
  private revealArmed = true;
  private vistaPick = 0;
  /** Round 9: how fully this flight's vista is a fall's (eased, 0 to 1). */
  private fallK = 0;
  /** The vista's weight before reduced motion takes the swing out of it: the flight's shape (in over
   *  its first moments, out before touchdown), which the wide's letterbox still follows. */
  private flightK = 0;
  /** The run's directed shots (game/shots.ts planShots; null plays none). */
  shots: readonly Shot[] | null = null;
  /** Their eased weights: in the air off the biggest leap's lip, the slow hero frame (and the real
   *  seconds of it left), and the tracking shot with the side it stepped to. */
  private wideK = 0;
  /** The place shot (game/shots.ts 'place', round 8): the one in range, its eased weight, and the weight the lens
   *  moves by (none under reduced motion, whose letterbox still marks it). */
  private placeShot: Shot | null = null;
  private placeShotK = 0;
  private placeShotM = 0;
  private heroK = 0;
  private heroLeft = 0;
  private trackK = 0;
  private trackSide = 0;
  /** The whip-pan: the look's turn now (radians, + to the right), the way it pans, seconds into the snap
   *  (-1 before it), its motion blur, and whether this run has had it. */
  private whipYaw = 0;
  private whipSide = 0;
  private whipT = -1;
  private whipBlur = 0;
  private whipFired = false;
  /** The predicted landing spot (three.js), kept in the vista's frame. */
  private landAt = new Vector3();
  /** The rumble's own clock (scaled like the shake's) and its eased weight. */
  private rumbleT = 0;
  private rumbleK = 0;
  /** Round 8 (speed): the lens breathing with the speed's change (the last speed and the smoothed acceleration),
   *  a dash's surge (seconds into it, -1 none), Spirit Flow's breath (seconds into it, -1 none, and its signed
   *  size: + a level gained, - one lost), and the chatter's phases and eased weight. */
  private lastSpeed = NaN;
  private accelS = 0;
  private dashT = -1;
  private breathT = -1;
  private breathK = 0;
  private chatterPh = 0;
  private chatterPh2 = 0;
  private chatterS = 0;
  /** The slope's eased fall along the lens's line (metres per metre), the look's eased turn toward the
   *  road ahead (radians) and the eased weights of a tumble and a wall ride. */
  private fallS = 0;
  private leadYaw = 0;
  private tumbleK = 0;
  private wallK = 0;
  private bigK = 0;
  /** DECISIONS 524: the lens's eased step off a wall (m along x). */
  private wallStep = 0;
  /** The swing: its weight, seconds into it (-1 none), its side (+1 right of travel) and the last one played. */
  private swingK = 0;
  private swingT = -1;
  private swingSide = 1;
  private swingUp = SWING_TRY[0][1];
  private swingRound = 1;
  private swingLast: Shot | null = null;
  /** The chase lens's horizontal distance on the last straight (HOLD_SHARE), 0 until it has one. */
  private holdD = 0;
  /** The finish shot: render seconds into it, the swing's start (azimuth, radius, height), which way it
   *  goes round, and the eased weight of the room it makes for the results card. */
  private finT = 0;
  private finSeeded = false;
  private finAz = 0;
  private finR = 0;
  private finUp = 0;
  private finSide = 1;
  private finRes = 0;
  /** Round 12 (q5): how far the results' words have taken the rider down the frame (NDC), eased (finishLow). */
  private finLow = 0;
  private readonly headProbe = new Vector3();
  /** Round 12 (q5): the results' words (NDC, the lens's own way round), set by the world each frame, null with none. */
  wordsBox: Readonly<{ x0: number; x1: number; y1: number }> | null = null;
  /** Section entrances: the section ahead last seen (its start, sim z) and the rise's seconds left. */
  private riseFrom = NaN;
  private riseLeft = 0;
  /** The title's composition (round 7, game/keyart.ts): where the lens sits for the mountain picked, on a
   *  wide screen and on a tall one. The app sets it with the mountain; the defaults are the reel as it was. */
  titleLens: { desk: TitleLens; phone: TitleLens } = { desk: PLAIN_SHOT.desk, phone: PLAIN_SHOT.phone };
  /** The desktop title crane's clock (seconds) and its eased weight (1 is the wide shot). */
  private titleT = 0;
  private craneK = 1;
  private tmp = new Vector3();
  private tmp2 = new Vector3();
  private tmp3 = new Vector3();
  private tmp4 = new Vector3();
  private tmp5 = new Vector3();
  private mateV = new Vector3();
  private crowd = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  private crowdN = 0;
  private lastFocus = new Vector3();
  /** Round 11 (clear3): metres from the lens to the rider at the last update (riderGapNow). */
  private riderGap = Infinity;
  /** Round 11 (clear4): the last update's mode and run-start weight (a run's start is the weight rising from 0), and
   *  whether this run started from anything but the title's shot (run 2 on: a cut, with no high-back reveal). */
  private lastMode: CamMode = 'orbit';
  private lastIntro = 0;
  private introCut = false;
  private cutLag = false;
  private initialized = false;
  /** The jolt spring in camera space (metres right, up, back) plus a roll (radians): displacement
   *  and velocity per axis. */
  private jx = 0;
  private jy = 0;
  private jz = 0;
  private jr = 0;
  private jvx = 0;
  private jvy = 0;
  private jvz = 0;
  private jvr = 0;
  /** The shake's own clock: real seconds times Feel.shakeScale (a pause or a held frame stops it). */
  private shakeT = 0;
  /** Scaled seconds the crash lens still holds still (CRASH_FREEZE_S after the crash beat). */
  private freezeLeft = 0;
  /** The crash beat's bearing to the nearest live ghost behind (pack-orbit), or null. */
  private orbitFrom: number | null = null;
  /** The crash orbit has taken over from the held lens (its angle seeded from where the lens was). */
  private orbitSeeded = false;
  /** Scaled seconds since the orbit took over from the hold (the swing winds up over ORBIT_WIND). */
  private orbitT = 0;
  /** The orbit angle a short swing is easing to (facing the pack), or null. */
  private orbitAim: number | null = null;
  private orbitR = ORBIT_R;
  private orbitUp = ORBIT_UP;
  /** The height the orbit eases to, and the eased lift of its look point over the wreck (and its
   *  target): low and looking up the slope while it faces the pack. */
  private orbitUpT = ORBIT_UP;
  private orbitLook = 0;
  private orbitLookT = 0;
  /** The radius the orbit eases to, and the radius packLens picked. */
  private orbitRT = ORBIT_R;
  private packR = ORBIT_R;
  /** The crash orbit's drift (radians per second; its sign is the way the pack swing went). */
  private orbitSpin = ORBIT_SPIN;
  /** Framing the ghost that passes your wreck: the eased weight of the look toward the wreck and
   *  pack's midpoint, the last pack seen (eased out toward it), the eased share of the long lens and
   *  the narrowest FOV (vertical degrees) it last allowed. */
  private packK = 0;
  private packAt = new Vector3();
  private packZoom = 0;
  private packFov = 0;
  /** The eased share of the orbit's drift held while that ghost rides past (1 holds it still). */
  private packHold = 0;
  /** This frame's crash orbit cut to face the pack (the FOV stands at its framing at once). */
  private packCut = false;
  /** The crash lens stands on the pack tripod (at tripodAt) instead of orbiting. */
  private tripod = false;
  private tripodAt = new Vector3();
  /** Raw events this frame that a beat may take over: a perfect landing (the stomp beat kicks by
   *  streak) and a drift boost (the release beat kicks by tier). Settled in beats(). */
  private pendPerfect = false;
  private pendDriftKick = 0;
  /** Round 12 (b1, S2): the win's look: its side (+ toward three.js +x), seconds since it began, and how long it lasts
   *  (0: none). The last set piece's object looked toward (VerbWorld.focus) and the side of the race's machine. */
  private winSide = 0;
  private winT = 0;
  private winSpan = 0;
  private winYaw = 0;
  private pieceAt = new Vector3();
  private pieceSeen = false;
  private machineSide = 0;
  /** Round 12 (b1, R3): the rider a close finish was against (three.js, its chest), set by the world while it is in
   *  view (render/rewards.ts), and how much the finish lens frames it with you (0 to 1). */
  photo: Vector3 | null = null;
  private photoK = 0;
  /** The photo weight's first ease (photoK follows it), and the last rider point, which a photo let go (a skip, a new
   *  rider pose missing) eases out from. */
  private photoA = 0;
  private readonly photoLast = new Vector3();
  private photoMid = new Vector3();
  /** Ghosts the lens already leaned toward this frame (a duel result and its pass are one nudge). */
  private nudged: number[] = [];
  /** The applied roll this frame (eased roll plus the bump's impulse, clamped). */
  private rollOut = 0;
  private lens = new Vector3();
  private lookT = new Vector3();
  /** Terrain height at a three.js (x, z), so low title shots never sink into a bank. */
  ground: ((x: number, z: number) => number) | null = null;
  /** Height of what is drawn at a three.js (x, z), a wall's rock included (ground.ts visualGround).
   *  `ground` says what a sled rides, which stops short of the rock; this says what a lens can stand
   *  in or be hidden behind. The crash lenses read it, and only while they frame the wreck. */
  surface: ((x: number, z: number) => number) | null = null;
  /** The course corridor at a three.js z: its centre x and half width (the results shot of a wreck
   *  in the trees is taken from the open course side). */
  corridor: ((z: number) => { x: number; hw: number; limit?: number }) | null = null;
  /** The compass bearing of the mountain's own peak on the skyline (massif.ts), or null for a mountain with none. */
  peakAz: number | null = null;
  /** Round 9 (Gullhaven): the side a long fall opens on beside a flight at three.js z (+1 toward three.js +x, -1, 0 for
   *  none); null on every other course. */
  fallSide: ((z: number) => number) | null = null;
  /** Whether a prop stands within `r` metres of a three.js (x, z): the results shot keeps its lens
   *  clear of the trees. */
  blocked: ((x: number, z: number, r: number) => boolean) | null = null;
  /** Where the sun disc sits (unit, three.js space): the phone title turns toward it. */
  sun: Vector3 | null = null;
  /** The course section at a three.js z (Course.section: its start in sim z and its kind), for the
   *  section entrance's lift; null leaves it off. */
  section: ((z: number) => { readonly z0: number; readonly kind: string }) | null = null;

  constructor() {
    this.camera = new PerspectiveCamera(64, 16 / 9, 0.3, 5200);
  }

  setAspect(aspect: number): void {
    this.aspect = aspect;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /** A shake (off under reduced motion; the world's rumbles come through here too). */
  shake(amount: number): void {
    if (this.feel.reduced) return;
    this.shakeAmp = Math.min(1.2, this.shakeAmp + amount);
  }

  /** A FOV punch (off under reduced motion). */
  kick(amount: number): void {
    if (this.feel.reduced) return;
    this.punch = Math.min(1, this.punch + amount);
  }

  /** This frame's feel from the director (reduced motion, time scale, streak); set by beats(). */
  feel: Feel = IDLE_FEEL;

  /** The camera's reactions to raw sim events: shakes on impacts, a sink on clean and sketchy
   *  landings, and boost kicks. A perfect landing's kick and a drift boost's are left to their beats
   *  (the stomp kicks by streak, the release by tier), with today's numbers as the fallback when no
   *  beat names them. Called before beats() each frame, so it reads the last frame's feel. */
  onSimEvent(e: SimEvent): void {
    switch (e.type) {
      case 'land':
        if (e.quality === 'perfect') {
          this.pendPerfect = true;
        } else if (e.quality === 'clean' || e.quality === 'sketchy') {
          this.shake(e.quality === 'clean' ? Math.min(0.5, e.impact * 0.03) : 0.55);
          // The lens sinks with a hard landing and the horizon nods (a late stomp after it never dips
          // again: its stomp beat says late).
          const a = MathUtils.clamp((e.impact - 6) * 0.022, 0, 0.28);
          if (a > 0) this.jolt(0, -a, 0);
        }
        break;
      case 'crash':
        this.shake(1.1);
        break;
      case 'bump':
        this.shake(0.5);
        break;
      case 'boost':
        if (e.source === 'drift') this.pendDriftKick = 0.35;
        else this.kick(0.35);
        break;
      // Round 12 (b1, F4): a cell lit is a small kick (its flare is the world's: render/rewards.ts).
      case 'lantern':
        if (e.phase === 'lit') this.kick(0.2);
        break;
      // A ward: the hit knocks the lens in toward the rider and down as the lantern cracks (its time is today's).
      case 'ward':
        this.shake(0.45);
        this.jolt(0, -0.1, -0.22);
        this.kick(0.25);
        break;
      default:
        break;
    }
  }

  /** This frame's named moments and feel, every frame after the raw events. Never keeps the list. */
  beats(list: readonly Beat[], feel: Feel): void {
    this.feel = feel;
    // The slow hero frame: the beat is kept under reduced motion (its letterbox and depth of field);
    // update() leaves the lens where it is.
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.type === 'heroFrame') this.heroLeft = b.phase === 'apex' ? b.secs : b.phase === 'out' ? 0 : this.heroLeft;
    }
    if (feel.reduced) {
      // A calm screen: nothing kicks, shakes, knocks, rolls or holds.
      this.pendPerfect = false;
      this.pendDriftKick = 0;
      this.calm();
      this.freezeLeft = 0;
      return;
    }
    let stomped = false;
    let released = false;
    this.nudged.length = 0;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      switch (b.type) {
        case 'stomp': {
          const n = Math.max(1, b.streak);
          this.kick(n <= 1 ? 0.9 : n === 2 ? 0.95 : 1);
          // The shake builds with the streak (0.25 for one, up to 0.4), since the kick is near its cap.
          this.shake(Math.min(0.4, 0.25 + 0.03 * (n - 1)));
          // A late stomp follows a clean landing that already sank the lens.
          if (!b.late) this.jolt(0, -Math.min(0.28, 0.2 + 0.02 * (n - 1)), 0);
          // From the third in a row the horizon knocks too, the other way each stomp, growing to 0.02
          // rad by the fifth.
          if (n >= 3) this.jvr += (0.02 * (n % 2 ? 1 : -1) * Math.min(1, (n - 2) / 3)) / J_PEAK;
          stomped = true;
          break;
        }
        case 'tumble':
          if (b.phase === 'start') {
            // A heavy hit: the lens drops, the frame shakes, and it holds on the roll (tumbleK).
            this.shake(0.85);
            this.jolt(0, -0.26, 0.2);
            this.jvr += (0.05 * (b.x > 0 ? 1 : -1)) / J_PEAK;
          } else {
            this.jolt(0, 0.08, 0);
            // (Round 12, b1: the get-up's push-off is a small kick, the "go".)
            this.kick(0.2);
          }
          break;
        case 'scrape':
          // Turned back by the edge: the lens is knocked away from it and the horizon tips.
          this.shake(0.3);
          this.jolt(-0.24 * b.side, -0.04, 0);
          this.jvr += (-0.04 * b.side) / J_PEAK;
          break;
        case 'grind':
          if (b.phase === 'start') {
            this.shake(0.14);
            this.jolt(0, -0.08, 0);
          }
          break;
        case 'stage':
          if (!b.last) this.kick(0.3);
          break;
        case 'marquee':
          this.mqWant = b.phase === 'enter' ? b.cam : null;
          if (b.phase === 'enter') {
            // Racing a machine, the lens steps away from its cable, so it rides in the frame beside you.
            this.mqSide = b.verb === 'race' ? -b.side : b.key.length % 2 === 0 ? 1 : -1;
            this.kick(0.25);
            // (Round 12, b1: the race's machine rides on its side, where the win's look turns.)
            this.machineSide = b.side;
            this.pieceSeen = false;
          }
          break;
        case 'finish':
          this.kick(0.5);
          break;
        case 'bump':
          // Knocked away from the obstacle (side is the way away), and the horizon tips with it.
          this.jolt(0.22 * b.side, -0.05, 0);
          this.jvr += (0.035 * b.side) / J_PEAK;
          break;
        case 'nearMiss':
          // A whisker flinches the lens away from the obstacle's side (side is the obstacle's) and the
          // horizon tips away with it, as a bump's does.
          if (b.grade === 'whisker') {
            this.jolt(-0.16 * b.side, 0, 0);
            this.jvr += (-0.025 * b.side) / J_PEAK;
            this.kick(0.3);
          }
          break;
        case 'driftRelease':
          this.kick(RELEASE_KICK[b.tier] ?? 0.3);
          if (b.tier === 3) {
            // A max drift's release throws the lens back and whips the horizon out of the drift's lean
            // and past level (a drift leans it by -driftDir; the release shoves the sled toward
            // driftDir, and a shove to the right rolls positive, as a bump's knock does). The knock
            // carries the lean it cancels: 0.03 alone only levelled the horizon from a full lean.
            this.jolt(0, 0, 0.35);
            this.jvr += (RELEASE_KNOCK * Math.sign(b.driftDir) - this.roll) / J_PEAK;
            this.shake(0.2);
          }
          released = true;
          break;
        case 'flow':
          if (b.phase === 'in') {
            this.kick(0.2);
            this.jolt(0, -0.1, 0);
          }
          break;
        case 'pass':
          if (!b.muted && NUDGE_WORDS.has(b.word)) this.nudge(b.ghost);
          break;
        case 'duel':
          if (b.phase === 'won' || b.phase === 'heldOff') this.nudge(b.ghost);
          break;
        case 'lead':
          this.kick(0.15);
          break;
        case 'bank':
          if (!b.bump) this.kick(BANK_KICK[b.tier] ?? 0);
          break;
        case 'finale':
          if (b.stamp) this.kick(0.6);
          break;
        case 'moment':
          if (b.phase === 'won') this.winBeat(winFamily(b.verb), stomped || this.pendPerfect);
          break;
        // Round 12 (b1, F4): a lamplit line lit, a kick and the lens lifted a little.
        case 'lamplit':
          if (b.phase === 'lit') {
            this.kick(0.35);
            this.jolt(0, 0.06, 0);
          }
          break;
        case 'crash':
          // The lens holds still while the wreck tumbles away from it, then the orbit takes over. It
          // holds clear of the snow (once here, and the shaken lens each frame in update).
          this.freezeLeft = CRASH_FREEZE_S;
          this.orbitFrom = b.orbitFrom;
          this.orbitSeeded = false;
          if (this.initialized) this.holdFloor();
          break;
        default:
          break;
      }
    }
    if (this.pendPerfect && !stomped) {
      this.kick(0.9);
      this.shake(0.25);
    }
    if (this.pendDriftKick > 0 && !released) this.kick(this.pendDriftKick);
    this.pendPerfect = false;
    this.pendDriftKick = 0;
  }

  /** The crash hold's snow floor, once as the hold begins (update holds the shaken lens to it each
   *  frame). The look point rises with the lens, so the held frame keeps its aim. */
  private holdFloor(): void {
    if (!this.ground) return;
    const p = this.pos;
    const y = Math.max(p.y, this.heldFloor(p));
    this.look.y += y - p.y;
    p.y = y;
  }

  /** The lowest the held crash lens may stand at `p`: over the snow under it, halfway to the held look
   *  point (fixed, unlike the tumbling wreck), and with the near plane's lower corners (half a metre
   *  out to each side in landscape) over the snow too, with 5 cm to spare for the held roll. Held on
   *  the first two alone, the shake pushed a corner of the frame into a bank beside the wreck. */
  private heldFloor(p: Vector3): number {
    const g = this.ground!;
    const dx = this.look.x - p.x;
    const dz = this.look.z - p.z;
    const hl = Math.hypot(dx, dz) || 1e-6;
    const dl = Math.hypot(hl, this.look.y - p.y);
    const fx = dx / hl;
    const fz = dz / hl;
    // The near plane's lower edge, in from the lens along the view (pitched by sp) and down its up axis.
    const cp = hl / dl;
    const sp = (this.look.y - p.y) / dl;
    const near = this.camera.near;
    const nh = near * Math.tan(MathUtils.degToRad(this.fov) / 2);
    const nw = nh * this.aspect;
    const ahead = near * cp + nh * sp;
    const drop = nh * cp - near * sp + 0.05;
    const ax = p.x + fx * ahead;
    const az = p.z + fz * ahead;
    return Math.max(
      g(p.x, p.z) + 0.2,
      g((p.x + this.look.x) * 0.5, (p.z + this.look.z) * 0.5) + 0.3,
      g(ax - fz * nw, az + fx * nw) + drop,
      g(ax + fz * nw, az - fx * nw) + drop,
    );
  }

  /** Round 12 (b1, S2; game/winbeat.ts): a set piece won, by its verb's family. Air: the breath, and the stomp's kick or
   *  one of its own (a won landing kicks at least as hard as a stomp, and the breath comes on top). Held: the breath. Counted:
   *  a kick and a look back toward the last object taken. Races: a kick and a look to the beaten machine. Never a stop. */
  private winBeat(fam: 'air' | 'counted' | 'held' | 'race', landed: boolean): void {
    // (The set piece's own framing, wide or to the side, is done with: the lens comes home to the rider in about a third of
    // a second, not the second and more it took, so the win lands on the rider, not on a small figure in a wide frame.)
    this.mqWant = null;
    this.winHome = 0.9;
    if (fam === 'air') {
      if (!landed) this.kick(0.6);
      this.flowBreath(0.8);
      return;
    }
    if (fam === 'held') {
      this.flowBreath(1);
      return;
    }
    this.kick(0.4);
    // (The object's side as the lens last saw it; a race's machine is on its card's side.)
    let side = fam === 'race' ? this.machineSide : 0;
    if (fam === 'counted' && this.pieceSeen) {
      const yaw = azimuth(this.look.x - this.pos.x, this.look.z - this.pos.z);
      side = Math.sign((this.pieceAt.x - this.pos.x) * Math.cos(yaw) + (this.pieceAt.z - this.pos.z) * Math.sin(yaw));
    }
    if (side === 0) side = this.mqSide === 0 ? 1 : -this.mqSide;
    this.winSide = side;
    this.winT = 0;
    this.winSpan = WIN_LOOK_S[fam];
  }

  /** The win's look this frame (radians), eased in over 0.2 s and out over its last 0.35 s; none in a tumble, off the
   *  chase and under reduced motion. */
  private stepWin(t: CamTarget, dt: number, reduced: boolean): void {
    if (this.winSpan <= 0 || reduced || this.mode !== 'chase' || (t.tumble ?? 0) > 0) {
      this.winSpan = 0;
      this.winYaw = 0;
      return;
    }
    this.winT += dt;
    if (this.winT >= this.winSpan) {
      this.winSpan = 0;
      this.winYaw = 0;
      return;
    }
    const k = smooth01(this.winT / 0.2) * (1 - smooth01((this.winT - this.winSpan + 0.35) / 0.35));
    this.winYaw = this.winSide * WIN_YAW * k;
  }

  /** The win's look now (radians), the side it turns to (0: none yet) and the photo's weight (the world's light reads the
   *  side; the b1 lane's strips read all three). */
  get winLook(): { yaw: number; side: number; photo: number } {
    return { yaw: this.winYaw, side: this.winSpan > 0 ? this.winSide : 0, photo: this.photoK };
  }

  /** Leans the lens a few centimetres toward a ghost just passed (once per ghost per frame). */
  private nudge(g: GhostRef): void {
    if (this.nudged.includes(g.id) || g.dx === 0) return;
    this.nudged.push(g.id);
    this.jolt(0.06 * Math.sign(g.dx), 0, 0);
  }

  /** A positional knock in camera space (metres right, up and back), each amount its peak: a velocity
   *  impulse into a stiff spring, so it lands over about 55 ms and settles within about 0.25 s.
   *  Chase only, off under reduced motion. */
  jolt(right: number, up: number, back: number): void {
    if (this.feel.reduced || this.mode !== 'chase') return;
    this.jvx += right / J_PEAK;
    this.jvy += up / J_PEAK;
    this.jvz += back / J_PEAK;
  }

  /** Clears held feel on revive and at a run's start: the crash hold, jolts, the shake and the punch. */
  resetFeel(): void {
    this.calm();
    this.freezeLeft = 0;
    this.orbitFrom = null;
    this.orbitSeeded = false;
    this.orbitLook = this.orbitLookT = 0;
    this.packK = this.packZoom = this.packHold = 0;
    this.tripod = false;
    this.pendPerfect = false;
    this.pendDriftKick = 0;
    this.winSpan = this.winYaw = this.winSide = this.machineSide = this.winHome = 0;
    this.pieceSeen = false;
    this.photo = null;
    this.photoK = this.photoA = 0;
    this.vistaK = this.vistaS = this.vistaPick = 0;
    this.openK = this.revealLeft = this.revealSide = 0;
    this.legYaw = this.legLift = 0;
    this.revealArmed = true;
    this.riseFrom = NaN;
    this.riseLeft = 0;
    this.tumbleK = this.wallK = this.bigK = this.leadYaw = 0;
    this.wallStep = this.swingK = 0;
    this.swingT = -1;
    this.swingLast = null;
    this.finSeeded = false;
    this.finRes = 0;
    this.flightK = this.wideK = this.heroK = this.heroLeft = this.trackK = this.trackSide = 0;
    this.whipYaw = this.whipSide = this.whipBlur = 0;
    this.whipT = -1;
    this.whipFired = false;
    this.lastSpeed = NaN;
    this.accelS = this.chatterS = 0;
    this.dashT = this.breathT = -1;
    // (Round 11, clear3: not known until the lens has moved this run. Kept, the results' lens beside the rider read as
    // near on a run's first frame, and run 2's first lesson came up over the opening shot.)
    this.riderGap = Infinity;
    resetCine();
  }

  /** Round 8 (speed): a Spirit Flow level gained (k > 0: a breath in, the lens drawing in then opening out) or
   *  lost (k < 0: a gutter out, the lens sagging in), sized 0 to 1 by how far the level moved. Off under reduced
   *  motion, which keeps the flow's colour and drops the breath. */
  flowBreath(k: number): void {
    if (this.feel.reduced || k === 0) return;
    this.breathT = 0;
    this.breathK = Math.max(-1, Math.min(1, k));
  }

  /** Round 8 (speed): what the lens's breath adds to the FOV this frame (degrees): the speed's change, a dash's
   *  surge and Spirit Flow's breath. The chase only; none under reduced motion (the speed's own FOV stays). */
  private speedBreath(t: CamTarget, dt: number, reduced: boolean): number {
    const v = t.speed;
    if (this.mode !== 'chase' || reduced) {
      this.lastSpeed = v;
      this.accelS = 0;
      this.dashT = this.breathT = -1;
      return 0;
    }
    if (dt > 0) {
      const a = Number.isFinite(this.lastSpeed) ? (v - this.lastSpeed) / dt : 0;
      this.accelS += (MathUtils.clamp(a, -40, 40) - this.accelS) * (1 - Math.exp(-dt / 0.3));
      this.lastSpeed = v;
    }
    const on = t.dash === true;
    if (on && this.dashT < 0) this.dashT = 0;
    else if (this.dashT >= 0) {
      this.dashT += dt;
      if (!on && this.dashT > 2) this.dashT = -1;
    }
    let out = surgeFov(this.accelS) + (this.dashT >= 0 ? dashFov(this.dashT, on) : 0);
    if (this.breathT >= 0) {
      this.breathT += dt;
      out += breathFov(this.breathT, this.breathK);
      if (this.breathT > 1.6) this.breathT = -1;
    }
    return out;
  }

  /** Round 11 (clear3): metres from the lens to the rider now (hints.ts LENS_NEAR_M: no lesson over a run's opening
   *  shot until the lens has come in). */
  get riderGapNow(): number {
    return this.riderGap;
  }

  /** The chase's chatter on hard snow now (0 to 1), for probes. */
  get chatterNow(): number {
    return this.chatterS;
  }

  /** The lens's breath on the FOV now (degrees, the speed's change, a dash and the flow), for probes. */
  get breathNow(): number {
    return surgeFov(this.accelS) + (this.dashT >= 0 ? dashFov(this.dashT, true) : 0) + (this.breathT >= 0 ? breathFov(this.breathT, this.breathK) : 0);
  }

  /** The cine state as last written (cine.ts), for probes. */
  get cineNow(): Readonly<typeof cine> {
    return cine;
  }

  /** The held wide's current weight on the lens (0 to 1), for probes. */
  get wideNow(): number {
    return this.wideK * this.vistaK;
  }

  /** The slow hero frame's current weight (0 to 1), for probes. */
  get heroNow(): number {
    return this.heroK;
  }

  /** The tracking shot's current weight (0 to 1), for probes. */
  get trackNow(): number {
    return this.trackK;
  }

  /** The whip-pan's current turn of the look (radians, + to the right), for probes. */
  get whipNow(): number {
    return this.whipYaw;
  }

  /** The side of travel the course's middle lies on (+ right), or 0 when the sled is on it. */
  private middleSide(t: CamTarget): number {
    const cor = this.corridor?.(t.pos.z);
    const lat = cor ? cor.x - t.pos.x : 0;
    const rightX = -this.dirS.z;
    return Math.abs(lat) > 1 && Math.abs(rightX) > 0.05 ? Math.sign(lat * rightX) : 0;
  }

  /** The place shot's weight (0 to 1), for probes. */
  get placeNow(): number {
    return this.placeShotK;
  }

  /** Degrees the place shot adds to the lens. */
  private placeFov(): number {
    const L = this.placeShot?.lens;
    return L && this.mode === 'chase' ? L.fov * smooth01(this.placeShotM) : 0;
  }

  /** The swing's weight (0 to 1), for probes. */
  get swingNow(): number {
    return this.swingK;
  }

  /** Up a big wall the lens closes in along its line to the rider, which keeps its place in the frame; beside a wall it
   *  steps in off it, and turns just enough that the rider stays near the middle. */
  private clearLens(t: CamTarget, lens: Vector3, look: Vector3, dt: number): void {
    const big = Math.abs(this.bigK) * BIG_CLOSE;
    if (big > 1e-4) {
      const ox = (t.pos.x - lens.x) * big;
      const oy = (t.pos.y + 0.55 - lens.y) * big;
      const oz = (t.pos.z - lens.z) * big;
      lens.set(lens.x + ox, lens.y + oy, lens.z + oz);
      look.set(look.x + ox, look.y + oy, look.z + oz);
    }
    const cor = this.corridor?.(lens.z);
    let want = 0;
    if (cor?.limit !== undefined) {
      const lat = lens.x - cor.x;
      const most = Math.max(0, cor.hw + cor.limit - WALL_CLEAR);
      if (Math.abs(lat) > most) want = Math.sign(lat) * most - lat;
      // (A canyon's rock leans in well short of the limit: the wall is where the drawn ground stands as high as the lens.)
      // (Asked from 2.5 m off the middle: Gablefall's street is a 12 m one between its fronts, whatever the corridor's own
      // half width says, and there the lens rode in the house wall's shade.)
      if (this.surface && Math.abs(lat) > Math.min(2.5, cor.hw * 0.4)) {
        const side = Math.sign(lat);
        // (Beside the lens, halfway to the rider, and beside the rider, who may hug it a little closer.)
        const gap = Math.min(this.wallGap(lens, side, 0), this.wallGap(lens, side, 3), this.wallGap(lens, side, 5.5) + 1);
        if (gap < WALL_CLEAR) want = side > 0 ? Math.min(want, gap - WALL_CLEAR) : Math.max(want, WALL_CLEAR - gap);
      }
    }
    this.wallStep += (want - this.wallStep) * (1 - Math.exp(-dt * WALL_EASE));
    if (Math.abs(this.wallStep) < 1e-3) return;
    lens.x += this.wallStep;
    look.x += this.wallStep;
    const yaw = azimuth(look.x - lens.x, look.z - lens.z);
    const off = wrapAngle(azimuth(t.pos.x - lens.x, t.pos.z - lens.z) - yaw);
    const most = Math.atan(WALL_RIDER_X * Math.tan(MathUtils.degToRad(this.fov) / 2) * this.aspect);
    // (Only what the step itself put it off by: a carve's own look is left alone.)
    const own = Math.atan2(Math.abs(this.wallStep), Math.max(1, Math.hypot(t.pos.x - lens.x, t.pos.z - lens.z)));
    const turn = Math.sign(off) * Math.min(own, Math.max(0, Math.abs(off) - most));
    if (turn !== 0) this.aimLook(look, lens, yaw + turn, Math.atan2(look.y - lens.y, Math.hypot(look.x - lens.x, look.z - lens.z)));
  }

  /** Metres from the lens out to where the drawn ground stands as high as it does, `on` metres further down the run
   *  (WALL_CLEAR when it does not that near). */
  private wallGap(lens: Vector3, side: number, on: number): number {
    const x = lens.x + this.dirS.x * on;
    const z = lens.z + this.dirS.z * on;
    let h0 = this.surface!(x, z) - lens.y + 0.4;
    if (h0 >= 0) return 0;
    for (let d = 1; d <= WALL_CLEAR; d++) {
      const h = this.surface!(x + side * d, z) - lens.y + 0.4;
      if (h >= 0) return d - 1 + -h0 / (h - h0);
      h0 = h;
    }
    return WALL_CLEAR;
  }

  /** Puts a look point 10 m from `from` along a compass bearing and a pitch. */
  private aimLook(look: Vector3, from: Vector3, yaw: number, pitch: number): void {
    const c = Math.cos(pitch) * 10;
    look.set(from.x + Math.sin(yaw) * c, from.y + Math.sin(pitch) * 10, from.z - Math.cos(yaw) * c);
  }

  /** The rider's bearing from the swing's lens: the peak a little inside one edge of the frame, the rider inside the other. */
  private swingBearing(side: number, round: number): { rider: number; look: number } {
    const travel = azimuth(this.dirS.x, this.dirS.z);
    const peak = this.peakAz ?? (this.sun ? azimuth(this.sun.x, this.sun.z) : travel);
    const rel = wrapAngle(peak - travel);
    const at = travel + (Math.abs(rel) > 1.2 ? 0 : MathUtils.clamp(rel, -SWING_PEAK_MAX, SWING_PEAK_MAX));
    const tw = Math.tan(MathUtils.degToRad(this.aspect < 1 ? SWING_FOV_TALL : SWING_FOV) / 2) * this.aspect;
    // (Less far round, the rider keeps its place in the frame and the peak comes in toward the middle.)
    const aside = Math.atan(SWING_RIDER_X * tw);
    this.swingAim.rider = at - side * (Math.atan(SWING_PEAK_X * tw) + aside) * round;
    this.swingAim.look = this.swingAim.rider + side * aside;
    return this.swingAim;
  }
  private readonly swingAim = { rider: 0, look: 0 };

  /** How clear of the mountain the swing's lens would stand on a side, now and further down the flight (m, the least). */
  private swingRoom(t: CamTarget, side: number, round: number, rise: number, left: number): number {
    const up = this.surface ?? this.ground;
    if (!up) return Infinity;
    const b = this.swingBearing(side, round).rider;
    const r = this.aspect < 1 ? SWING_R_TALL : SWING_R;
    let least = Infinity;
    for (const u of [0, 0.35, 0.7]) {
      const px = t.pos.x + this.dirS.x * t.speed * left * u;
      const pz = t.pos.z + this.dirS.z * t.speed * left * u;
      // (The flight's own height there: straight from here to where it lands.)
      const py = MathUtils.lerp(t.pos.y, this.landAt.y, u);
      for (const k of [1, 0.55]) least = Math.min(least, py + rise * k - up(px - Math.sin(b) * r * k, pz + Math.cos(b) * r * k));
    }
    return least;
  }

  /** Picks the flight's swing: as far round as the mountain leaves room for, from the course's middle when both sides do. */
  private pickSwing(t: CamTarget, left: number): void {
    const first = this.middleSide(t) || 1;
    for (const [round, rise] of SWING_TRY)
      for (const side of [first, -first]) {
        if (this.swingRoom(t, side, round, rise, left) < SWING_ROOM) continue;
        this.swingSide = side;
        this.swingRound = round;
        this.swingUp = rise;
        return;
      }
    this.swingSide = first;
    this.swingRound = 0.3;
    this.swingUp = 4.5;
  }

  /** The swing's clock: it starts in the air over a stage's leap (game/shots.ts 'swing') with flight enough left, on the
   *  side with room, and eases home before the landing. None under reduced motion. */
  private stepSwing(t: CamTarget, dt: number, reduced: boolean): void {
    const air = t.airborne ? (t.airTime ?? 0) : 0;
    const left = !t.airborne || t.airLeft === undefined ? 0 : Number.isFinite(t.airLeft) ? t.airLeft : air > 0.2 ? 5 : 0;
    if (this.mode !== 'chase' || reduced) {
      this.swingK = 0;
      this.swingT = -1;
      return;
    }
    if (this.swingT < 0 && this.shots && left >= SWING_NEED && air > 0.12 && (t.tumble ?? 0) === 0 && (t.bigWall ?? 0) === 0) {
      const z = -t.pos.z;
      for (const s of this.shots) {
        if (s.kind !== 'swing' || s === this.swingLast || z < s.z0 || z > s.z1 || air + left < (s.need ?? 0)) continue;
        this.pickSwing(t, left);
        this.swingLast = s;
        this.swingT = 0;
        break;
      }
    }
    if (this.swingT >= 0) this.swingT += dt;
    const out = Math.min(smooth01((left - SWING_HOME) / SWING_BACK), 1 - smooth01((this.swingT - SWING_HOLD) / SWING_BACK));
    const want = this.swingT < 0 ? 0 : Math.min(smooth01(this.swingT / SWING_IN), out);
    // (The landing's time is a guess that moves with the steering: the way home never jumps.)
    const most = dt / (t.airborne ? 0.45 : 0.3);
    this.swingK = MathUtils.clamp(want, this.swingK - most, this.swingK + most);
    if (this.swingT > SWING_IN && want === 0 && this.swingK === 0) this.swingT = -1;
  }

  /** Takes the lens out to the swing's place, by its weight. */
  private swingLens(t: CamTarget, lens: Vector3, look: Vector3): void {
    const k = this.swingK;
    if (k < 1e-4) return;
    const r = this.aspect < 1 ? SWING_R_TALL : SWING_R;
    const b = this.swingBearing(this.swingSide, this.swingRound);
    const yaw0 = azimuth(look.x - lens.x, look.z - lens.z);
    const pitch0 = Math.atan2(look.y - lens.y, Math.hypot(look.x - lens.x, look.z - lens.z));
    const to = this.tmp5.set(t.pos.x - Math.sin(b.rider) * r, t.pos.y + 0.6 + this.swingUp, t.pos.z + Math.cos(b.rider) * r);
    const up = this.surface ?? this.ground;
    if (up) to.y = Math.max(to.y, up(to.x, to.z) + 1.2);
    const th = Math.tan(MathUtils.degToRad(this.aspect < 1 ? SWING_FOV_TALL : SWING_FOV) / 2);
    const pitch = -Math.atan2(to.y - t.pos.y - 0.6, r) - Math.atan((SWING_ROW - SWING_ROW_UP * (this.swingUp - 3)) * th);
    lens.lerp(to, k);
    this.aimLook(look, lens, yaw0 + wrapAngle(b.look - yaw0) * k, MathUtils.lerp(pitch0, pitch, k));
  }

  /** Takes the lens and its look point toward the place shot's own (game/shots.ts PLACE_LENS), by its weight: a
   *  lens set off the rider in its direction of travel, its sides the composed place's (+ toward three.js +x). */
  private placeLens(t: CamTarget, lens: Vector3, look: Vector3): void {
    const s = this.placeShot;
    const L = s?.lens;
    if (!s || !L || this.placeShotM < 1e-4) return;
    const k = smooth01(this.placeShotM);
    const fx = this.dirS.x;
    const fz = this.dirS.z;
    const rx = -fz;
    const rz = fx;
    const open = s.open ?? 0;
    const side = L.toOpen ? open || s.stand || 0 : s.stand || 0;
    // (The place's sides are along three.js x; the run's right is near it, as the course runs down -z.)
    const ax = L.aside * side * Math.sign(rx || 1);
    const lx = L.lookAside * open * Math.sign(rx || 1);
    this.tmp5.set(t.pos.x - fx * L.back + rx * ax, t.pos.y + L.up, t.pos.z - fz * L.back + rz * ax);
    if (this.ground) this.tmp5.y = Math.max(this.tmp5.y, this.ground(this.tmp5.x, this.tmp5.z) + 0.4);
    lens.lerp(this.tmp5, k);
    this.tmp5.set(t.pos.x + fx * L.ahead + rx * lx, t.pos.y + L.lookUp, t.pos.z + fz * L.ahead + rz * lx);
    look.lerp(this.tmp5, k);
  }

  /** The directed shots (chase only): eases each one's weight from where the sled is on the course.
   *  `realDt` is unscaled time: the hero frame's clock, since render time is what it slows. */
  private stepShots(t: CamTarget, dt: number, realDt: number, reduced: boolean): void {
    const chase = this.mode === 'chase';
    const z = -t.pos.z;
    let wide: Shot | null = null;
    let track: Shot | null = null;
    let whip: Shot | null = null;
    let place: Shot | null = null;
    if (this.shots && chase) {
      for (const s of this.shots) {
        if (z < s.z0 || z > s.z1) continue;
        if (s.kind === 'wide') wide = s;
        else if (s.kind === 'track') track = s;
        else if (s.kind === 'place') place = s;
        else whip = s;
      }
    }
    // The wide: in the air off that lip.
    const inWide = wide && t.airborne && z >= wide.at - 2 ? 1 : 0;
    this.wideK += (inWide - this.wideK) * (1 - Math.exp(-dt * (inWide ? 5 : 2.5)));
    // The hero frame: while the director's beat lasts, and only in the air.
    this.heroLeft = chase && t.airborne ? Math.max(0, this.heroLeft - realDt) : 0;
    const inHero = this.heroLeft > 0 ? 1 : 0;
    this.heroK += (inHero - this.heroK) * (1 - Math.exp(-realDt * (inHero ? 12 : t.airborne ? 6 : 20)));
    if (this.heroK < 1e-4 && !inHero) this.heroK = 0;
    // The tracking shot: on the snow down the street, toward its middle.
    const inTrack = track && !t.airborne && (t.tumble ?? 0) === 0 && (t.intro ?? 0) < 0.05 ? 1 : 0;
    if (inTrack && this.trackSide === 0) this.trackSide = this.middleSide(t) || 1;
    this.trackK += (inTrack - this.trackK) * (1 - Math.exp(-dt * (inTrack ? 1.6 : 1.2)));
    if (!inTrack && this.trackK < 0.02) this.trackSide = 0;
    // The place shot: in from its start, held, and handed back to the chase PLACE_HANDBACK metres short of its end, so
    // the chase has the road again before the next thing on it needs reading; it gives way in the air, in a tumble
    // and to the run's opening reveal. Its side and lens are the place's.
    const inPlace = place && place.lens && !t.airborne && (t.tumble ?? 0) === 0 && (t.intro ?? 0) < 0.05 && z < place.z1 - PLACE_HANDBACK ? 1 : 0;
    if (place) this.placeShot = place;
    this.placeShotK += (inPlace - this.placeShotK) * (1 - Math.exp(-dt * (inPlace ? PLACE_IN_RATE : PLACE_OUT_RATE)));
    if (this.placeShotK < 1e-4 && !inPlace) {
      this.placeShotK = 0;
      this.placeShot = null;
    }
    this.placeShotM = reduced ? 0 : this.placeShotK;
    // The whip: the drift off the road as the place comes up, the snap as it arrives, the settle.
    if (this.whipT < 0) {
      if (whip && !reduced && !this.whipFired && !t.airborne && (t.tumble ?? 0) === 0) {
        const lead = Math.max(12, t.speed * WHIP_LEAD_S);
        const p = smooth01((z - (whip.at - lead)) / lead);
        // It pans across the open middle of the course.
        if (this.whipSide === 0 && p > 0) this.whipSide = this.middleSide(t) || 1;
        this.whipYaw = -this.whipSide * WHIP_PRE * p;
        if (z >= whip.at) {
          this.whipT = 0;
          this.kick(0.3);
        }
      } else {
        this.whipYaw += (0 - this.whipYaw) * (1 - Math.exp(-dt * 4));
        if (Math.abs(this.whipYaw) < 1e-4) this.whipYaw = this.whipSide = 0;
      }
    }
    if (this.whipT >= 0) {
      this.whipT += dt;
      if (reduced || !chase) {
        this.whipT = -1;
        this.whipFired = true;
        this.whipBlur = 0;
      } else if (this.whipT < WHIP_S) {
        const u = smooth01(this.whipT / WHIP_S);
        this.whipYaw = this.whipSide * MathUtils.lerp(-WHIP_PRE, WHIP_OVER, u);
        this.whipBlur = Math.sin(Math.PI * this.whipT / WHIP_S);
      } else {
        const u = (this.whipT - WHIP_S) / WHIP_SETTLE;
        this.whipYaw = this.whipSide * WHIP_OVER * (1 - smooth01(u));
        this.whipBlur = 0;
        if (u >= 1) {
          this.whipT = -1;
          this.whipFired = true;
          this.whipYaw = this.whipSide = 0;
        }
      }
    }
  }

  /** Writes the pipeline's cine state for this frame (cine.ts), every field eased: the pipeline draws
   *  what it is given. `e` is unscaled seconds. */
  private writeCine(t: CamTarget, e: number, reduced: boolean): void {
    let dof = 0;
    let box = 0;
    let blur = 0;
    let edge = 1;
    let slow = 1;
    if (this.mode === 'chase') {
      // (The swing's picture is the mountain: sharp, and without speed's smear.)
      dof = Math.max(this.heroK * HERO_DOF, this.trackK * TRACK_DOF) * (1 - this.swingK);
      // (22 December 2026, DECISIONS 509: the bars are the great jump's alone. They came down on ordinary jumps too, and
      // meant nothing by the third.)
      box = t.great === true ? 1 : 0;
      // Speed's blur, held back in the hero frame (a slow frame is a sharp one) and halved under reduced
      // motion, as the streaks are; the whip smears the whole frame for its fifth of a second.
      const speedBlur = blurK(t.speed) * (reduced ? 0.5 : 1) * (1 - 0.7 * Math.max(this.heroK, this.swingK)) * this.blurCalm;
      blur = Math.max(speedBlur, this.whipBlur);
      // (Round 8: speed's blur keeps to the frame's edge; the whip's is the whole frame's.)
      edge = this.whipBlur > speedBlur * 0.5 ? 0 : 1;
      if (this.heroK > 0.01) slow = Math.min(1, this.feel.timeRender);
    } else if (this.mode === 'hero') dof = 0.6;
    else if (this.mode === 'finish') dof = 0.45 * smooth01(this.finT / FINISH_SWING_S);
    const k = 1 - Math.exp(-e * 8);
    cine.dof += (dof - cine.dof) * (1 - Math.exp(-e * 12));
    cine.letterbox += (box - cine.letterbox) * (1 - Math.exp(-e * 5));
    cine.motionBlur = Math.max(cine.motionBlur + (blur - cine.motionBlur) * k, this.whipBlur);
    cine.edge += (edge - cine.edge) * (1 - Math.exp(-e * 20));
    cine.focus += (this.camera.position.distanceTo(t.pos) - cine.focus) * (1 - Math.exp(-e * 16));
    cine.slow = slow;
    if (cine.dof < 1e-4) cine.dof = 0;
    if (cine.letterbox < 1e-4) cine.letterbox = 0;
    if (cine.motionBlur < 1e-4) cine.motionBlur = 0;
  }

  private calm(): void {
    this.jx = this.jy = this.jz = this.jr = 0;
    this.jvx = this.jvy = this.jvz = this.jvr = 0;
    this.shakeAmp = 0;
    this.punch = 0;
  }

  /** The current lens roll in radians (the eased lean plus a bump's knock, clamped), for probes. */
  get rollNow(): number {
    return this.rollOut;
  }

  /** The current jolt offset (metres right, up, back), for probes. */
  get joltNow(): { right: number; up: number; back: number } {
    return { right: this.jx, up: this.jy, back: this.jz };
  }

  /** Scaled seconds the crash lens still holds (0 once the orbit has it), for probes. */
  get holdNow(): number {
    return this.freezeLeft;
  }

  /** The shake's current amplitude (0 to 1.2; the lens moves by its square), for probes. */
  get shakeNow(): number {
    return this.shakeAmp;
  }

  /** The big-air vista's current weight (0 to 1), for probes. */
  get vistaNow(): number {
    return this.vistaK;
  }

  /** Render seconds into the finish shot (0 before it), for probes. */
  get finishNow(): number {
    return this.finSeeded ? this.finT : 0;
  }

  /** The overlook lean's current weight (signed, + toward three.js +x), for probes. */
  get openNow(): number {
    return this.openK;
  }

  /** The overlook reveal's current weight (0 to 1), for probes. */
  get revealNow(): number {
    return this.revealK();
  }

  /** The reveal's weight: a rise over its first 40% and a slow settle, as the section lift. */
  private revealK(): number {
    if (this.revealLeft <= 0) return 0;
    const p = 1 - this.revealLeft / REVEAL_S;
    return smooth01(p / 0.4) * (1 - smooth01((p - 0.45) / 0.55));
  }

  /** Eases the overlook lean toward the open side, and starts the reveal as one opens (chase only, off
   *  under reduced motion; the vista takes over in a long flight). */
  private stepOpen(t: CamTarget, dt: number, reduced: boolean): void {
    this.revealLeft = Math.max(0, this.revealLeft - dt);
    const want = !reduced && this.mode === 'chase' ? MathUtils.clamp(t.open ?? 0, -1, 1) : 0;
    this.openK = reduced ? 0 : this.openK + (want - this.openK) * (1 - Math.exp((-dt * 3) / OPEN_EASE));
    if (reduced || this.mode !== 'chase') {
      this.revealLeft = 0;
      return;
    }
    if (Math.abs(want) < 0.2) this.revealArmed = true;
    else if (this.revealArmed && Math.abs(want) > 0.6 && (t.intro ?? 0) < 0.05) {
      this.revealArmed = false;
      this.revealLeft = REVEAL_S;
      this.revealSide = Math.sign(want);
    }
  }

  /** The section entrance lift's current weight (0 to 1), for probes. */
  get riseNow(): number {
    return this.riseK();
  }

  /** The big-air vista (chase only, off under reduced motion): eases its weight toward what this
   *  flight earns (a long one, past its first moments and not yet near touchdown), picks the side it
   *  swings to once per flight, and notes the predicted landing spot it keeps in frame. */
  private stepVista(t: CamTarget, dt: number, reduced: boolean): void {
    const air = t.airborne ? (t.airTime ?? 0) : 0;
    // (The landing aid looks 5 s ahead at most: a flight past that reads as 5 s left, once under way.)
    const left = !t.airborne || t.airLeft === undefined ? 0 : Number.isFinite(t.airLeft) ? t.airLeft : air > 0.2 ? 5 : 0;
    let want = 0;
    if (this.mode === 'chase' && t.airborne && left > 0) {
      const big = smooth01((air + left - VISTA_FROM) / (VISTA_FULL - VISTA_FROM));
      const into = smooth01((air - 0.08) / 0.5);
      const out = smooth01((left - VISTA_BACK) / 0.75);
      want = big * Math.min(into, out);
    }
    // (Round 9: beside a fall, the vista steps out over it, FALL_YAW.)
    const fall = this.mode === 'chase' && t.airborne ? (this.fallSide?.(t.pos.z) ?? 0) : 0;
    this.fallK += ((fall !== 0 ? 1 : 0) - this.fallK) * (1 - Math.exp(-dt * 2.5));
    if (!reduced && want > 0.02 && this.vistaPick === 0 && fall !== 0) this.vistaPick = fall;
    if (!reduced && want > 0.02 && this.vistaPick === 0) {
      // Toward the course's middle (the open side, away from the treeline), else away from the steer.
      const cor = this.corridor?.(t.pos.z);
      const lat = cor ? cor.x - t.pos.x : 0;
      // The course's middle lies `lat` metres along +x; the right of travel is (-dir.z, dir.x).
      const rightX = -this.dirS.z;
      const toMid = lat * rightX;
      this.vistaPick = Math.abs(lat) > 2 && Math.abs(rightX) > 0.05 ? Math.sign(toMid) : -Math.sign(t.steer) || 1;
    }
    if (!t.airborne && this.vistaK < 0.02) this.vistaPick = 0;
    // In over about a third of a second, back out a little faster so it is home before the stomp.
    // (Faster off the biggest lip: its flight has a wide and a hero frame to fit in.)
    const rate = want > this.flightK ? (this.wideK > 0.5 ? 5 : 3.2) : 6;
    this.flightK += (want - this.flightK) * (1 - Math.exp(-dt * rate));
    this.vistaK = reduced ? 0 : this.flightK;
    this.vistaS += (this.vistaPick - this.vistaS) * (1 - Math.exp(-dt * 2.5));
    if (left > 0) {
      // Straight on along the flight (dir is level, speed nearly all of it is level in the air).
      this.landAt.copy(t.pos).addScaledVector(t.dir, t.speed * left);
      this.landAt.y = this.ground ? this.ground(this.landAt.x, this.landAt.z) : t.pos.y;
    }
  }

  /**
   * Round 10 (the hud lane): through a carve or a wall ride the chase lens keeps the horizontal distance it holds on a
   * straight (HOLD_SHARE of it at least), pushed back out along its own line to the rider, so the rider stays its size
   * and the course shows over its hat. On a straight, and whenever a shot of its own moves the lens (a flight's vista,
   * a hero frame, a tumble, a set piece's framing), it only learns the distance.
   */
  private holdDistance(t: CamTarget, dt: number, wantD: number): void {
    const hx = this.pos.x - t.pos.x;
    const hz = this.pos.z - t.pos.z;
    const d = Math.hypot(hx, hz);
    if (!(d > 0.01)) return;
    if (d > wantD + t.speed / FOLLOW_RATE + HOLD_FLY_M) {
      this.holdD = 0;
      return;
    }
    const shot = this.heroK > 0.01 || this.vistaK > 0.01 || this.tumbleK > 0.01 || this.mqK > 0.01 || t.airborne;
    const turning = Math.abs(t.steer) >= 0.25 || Math.abs(this.wallK) > 0.05 || t.drifting === true;
    if (this.holdD <= 0 || shot || !turning) {
      this.holdD += (d - this.holdD) * (this.holdD <= 0 ? 1 : 1 - Math.exp(-dt * HOLD_RATE));
      return;
    }
    const min = this.holdD * HOLD_SHARE;
    if (d >= min) return;
    const k = min / d;
    this.pos.x = t.pos.x + hx * k;
    this.pos.z = t.pos.z + hz * k;
  }

  /** The slope's eased fall along the lens's line: how much higher the snow stands at the lens than
   *  under the rider, per metre. Eased, so a mogul or a kicker's lip never bobs the lens. */
  private stepFall(t: CamTarget, dt: number): void {
    if (!this.ground) return;
    const fall = (this.ground(t.pos.x - this.dirS.x * 6, t.pos.z - this.dirS.z * 6) - this.ground(t.pos.x, t.pos.z)) / 6;
    this.fallS += (MathUtils.clamp(fall, 0, 0.6) - this.fallS) * (1 - Math.exp(-dt * 2.5));
  }

  /** Eases the look's turn toward the road 1.5 s ahead (lookReach): at speed the corner coming is on
   *  the screen before it arrives. Off in the air (the landing has the lens), under reduced motion and
   *  without a corridor. */
  private stepLead(t: CamTarget, yaw: number, dt: number, reduced: boolean): void {
    let want = 0;
    if (!reduced && this.corridor && !t.airborne && (t.intro ?? 0) < 0.05) {
      const reach = lookReach(t.speed);
      const z = this.pos.z + this.dirS.z * reach;
      const dx = this.corridor(z).x - this.pos.x;
      const dz = z - this.pos.z;
      want = MathUtils.clamp(wrapAngle(azimuth(dx, dz) - yaw) * lookLead(t.speed), -LEAD_MAX, LEAD_MAX);
    }
    this.leadYaw += (want - this.leadYaw) * (1 - Math.exp(-dt * 2.4));
  }

  /** The finish: from wherever the chase lens stood it swings round the coasting rider to a three-quarter
   *  front, down to chest height, then holds on it with its arms up and creeps on, so the results come
   *  up over a live shot. It goes round the side of the course's middle, unless a tree stands where it
   *  would stop. dt is the world's eased render time, so the swing keeps the ease's pace. Under reduced
   *  motion the world never asks for it: the chase follows the rider to a stop. */
  private finishShot(t: CamTarget, desired: Vector3, lookAt: Vector3, tanHalfW: number, dt: number): void {
    const portrait = this.aspect < 1;
    const end = portrait ? FINISH_R_PORTRAIT : FINISH_R;
    if (!this.finSeeded) {
      this.finSeeded = true;
      this.finT = 0;
      this.finLow = 0;
      this.photoK = this.photoA = 0;
      const dx = this.pos.x - t.pos.x;
      const dz = this.pos.z - t.pos.z;
      this.finAz = Math.atan2(dx, dz);
      this.finR = Math.max(1, Math.hypot(dx, dz));
      this.finUp = this.pos.y - t.pos.y;
      const cor = this.corridor?.(t.pos.z);
      // Round through the course's middle: the side the sled has room on.
      this.finSide = cor && t.pos.x > cor.x ? 1 : -1;
      if (this.blocked) {
        const stop = (side: number) => this.finAz + side * (Math.PI - FINISH_SHORT);
        const clear = (side: number) => !this.blocked!(t.pos.x + Math.sin(stop(side)) * end, t.pos.z + Math.cos(stop(side)) * end, 3.4);
        if (!clear(this.finSide) && clear(-this.finSide)) this.finSide = -this.finSide;
      }
    }
    this.finT += dt;
    const u = smooth01(this.finT / FINISH_SWING_S);
    const e = u * u * (3 - 2 * u);
    const az = this.finAz + this.finSide * ((Math.PI - FINISH_SHORT) * e + FINISH_CREEP * Math.max(0, this.finT - FINISH_SWING_S));
    let r = MathUtils.lerp(this.finR, end, e);
    // (Round 12, b1, R3: a close finish's photo. The lens looks at the two riders' middle and stands back to hold both,
    // through the close hold, then lets go into the swing.)
    // (Round 12, b1, the critics' review: its weight eased in and out twice over, never set at once, and a photo let go
    // eases out from the last point it framed. Set at once, it cut the lens metres in one frame at the line, and back on a
    // skip to the results.)
    if (this.photo) this.photoLast.copy(this.photo);
    const photoWant = !this.photo ? 0 : this.finT < PHOTO_S ? 1 : 1 - smooth01((this.finT - PHOTO_S) / PHOTO_OUT);
    const pe = 1 - Math.exp(-Math.max(0, dt) * CLOSE_PHOTO_EASE);
    this.photoA += (photoWant - this.photoA) * pe;
    this.photoK += (this.photoA - this.photoK) * pe;
    if (!this.photo && this.photoA < 1e-3 && this.photoK < 1e-3) this.photoA = this.photoK = 0;
    const ph = this.photo ?? (this.photoK > 0 ? this.photoLast : null);
    let focus = t.pos;
    if (ph && this.photoK > 0.001) {
      // (Round 12, b1's third cut: toward the other rider by half the way, at most 7 m, so a rider far back in the picture
      // never sets the lens 38 m off with the rider a speck in the frame. The fourth: only the part of the way across the
      // lens's view counts. A rider behind you, between you and the lens, stood the lens behind it, you small at the far
      // end of the frame and it cut by the bottom edge; now the lens holds you as today's does, and the other rider comes
      // into the frame beside you as the swing turns round. The critics' review: "across the view" is the view the lens had
      // at the line, finAz, not the swinging one. Read off the swinging view, a rider behind you came across it as the lens
      // went round, and in the photo's last half second the lens stood back up to 13 m and moved 0.7 m a frame.)
      let ox = ph.x - t.pos.x;
      let oz = ph.z - t.pos.z;
      const sa = Math.sin(this.finAz);
      const ca = Math.cos(this.finAz);
      const back = ox * sa + oz * ca;
      // (The recheck: and a rider behind you stands the lens back for nothing, the part of it beside you either: from a metre
      // behind to five the stand-back fades out. On a phone held upright, framing a rider 1.5 m to the side 12 m behind you
      // stood the lens 2 m back at the line.)
      const kBack = back > 1 ? 1 - smooth01((back - 1) / 4) : 1;
      if (back > 0) {
        ox -= back * sa;
        oz -= back * ca;
      }
      const d = Math.hypot(ox, oz);
      const w = Math.min(0.5, 7 / Math.max(d, 1e-3));
      // (The second recheck: one weight for the stand-back and the look, so a rider behind moves neither; and the look
      // toward the other rider no further than the lens, where it stands, can hold you within PHOTO_FILL of the half width
      // (you are 1.2 m across). Capped or faded, the stand-back had gone and the look had not: on a phone it panned you to
      // the frame's edge and past it.)
      const k = this.photoK * kBack;
      const half = w * d + 1.2;
      r = Math.max(r, MathUtils.lerp(r, Math.min(half / (PHOTO_FILL * tanHalfW), r + PHOTO_BACK), k));
      const pan = Math.min(w * d, Math.max(0, PHOTO_FILL * r * tanHalfW - 1.2));
      const pw = d > 1e-3 ? pan / d : 0;
      const mid = this.photoMid.set(t.pos.x + ox * pw, MathUtils.lerp(t.pos.y, ph.y, pw), t.pos.z + oz * pw);
      focus = mid.lerp(t.pos, 1 - k);
    }
    desired.set(focus.x + Math.sin(az) * r, t.pos.y + MathUtils.lerp(this.finUp, FINISH_UP, e), focus.z + Math.cos(az) * r);
    if (this.ground) desired.y = Math.max(desired.y, this.ground(desired.x, desired.z) + 0.45);
    // The results card takes the right of a wide screen (the rider moves to the left column, as the
    // results hero shot does) and the lower part of a phone's (the rider moves up into the open band).
    // (The review loop: moved only once the card was up, the rider was still mid-frame as it landed, and
    // the card's edge cut it in half. The move starts as the swing settles, so the rider is in its column
    // by the time the results open; a skip still snaps it there.)
    const resWant = t.results ? 1 : smooth01((this.finT - FINISH_SWING_S * 0.7) / 0.8);
    this.finRes += (resWant - this.finRes) * (1 - Math.exp(-dt * (t.results ? 3 : 4)));
    const toward = azimuth(focus.x - desired.x, focus.z - desired.z);
    const off = portrait ? 0 : Math.atan(0.5 * tanHalfW) * this.finRes;
    const elev = Math.atan2(t.pos.y + 0.7 - desired.y, Math.hypot(focus.x - desired.x, focus.z - desired.z));
    const ndc = portrait ? MathUtils.lerp(-0.2, 1 - this.heroBand * BAND_AIM, this.finRes) : MathUtils.lerp(FINISH_NDC, -0.14, this.finRes);
    this.aimAt(lookAt, desired, toward + off, elev, ndc - (portrait ? 0 : this.finishLow(t, dt)));
  }

  /** Round 12 (q5): how far down the frame the results' words take the rider (NDC), eased: the top of its hat, read off
   *  last frame's picture, under the words' foot wherever they stand over it. A wide frame only (a phone's results card
   *  leaves the rider its own band, heroBand). */
  private finishLow(t: CamTarget, dt: number): number {
    const b = this.wordsBox;
    let want = 0;
    if (b !== null && this.finRes > 0.5) {
      const p = this.headProbe.set(t.pos.x, t.pos.y + FINISH_HEAD_M, t.pos.z).project(this.camera);
      if (p.z < 1 && p.x > b.x0 - FINISH_HEAD_HALF && p.x < b.x1 + FINISH_HEAD_HALF) want = MathUtils.clamp(this.finLow + p.y - (b.y1 - FINISH_WORDS_PAD), 0, FINISH_LOW_MAX);
    }
    this.finLow += (want - this.finLow) * (1 - Math.exp(-Math.max(0, dt) * FINISH_LOW_EASE));
    return this.finLow;
  }

  /** The section entrance lift's weight: a quick rise and a slow settle over RISE_S seconds. */
  /** A marquee moment's framing (marquee.ts): which, and its eased weight. It never takes the steering:
   *  it moves the lens a little out and up over a drop, low and close down a street or a tube, or aside
   *  across a span, and eases back as the moment is ridden out. */
  private mqWant: 'wide' | 'low' | 'side' | null = null;
  private mqKind: 'wide' | 'low' | 'side' = 'wide';
  /** Round 12 (b1): seconds left of a win's quick release of the set piece's framing. */
  private winHome = 0;
  private mqK = 0;
  private mqSide = 1;

  /** The legend look (round 7): while a legend is in reach the chase turns a few degrees toward where it
   *  plays and, for one in the sky, lets the rider sink in the frame so the sky lifts into it. The eruption
   *  needs the lift most: the cone stands high and to one side, and the plain chase crops it at the top edge.
   *  It never takes the steering: the lens only looks, the turn is capped at LEGEND_YAW_MAX so the line ahead
   *  stays in frame, it eases over about a second so it never fights the player's own steering, and it gives
   *  way in the air (the landing has the lens), in a tumble and during the run's reveal. Chase only, and off
   *  under reduced motion, as every other move of the lens is: the card and the cue still say the legend. */
  private legYaw = 0;
  private legLift = 0;

  private stepLegend(t: CamTarget, yaw: number, dt: number, reduced: boolean): void {
    let yawT = 0;
    let liftT = 0;
    const g = t.legend;
    if (g && !reduced && this.mode === 'chase' && (t.tumble ?? 0) === 0 && (t.intro ?? 0) < 0.05) {
      const fx = Math.sin(yaw);
      const fz = -Math.cos(yaw);
      const gx = g.x - this.pos.x;
      const gz = g.z - this.pos.z;
      const depth = gx * fx + gz * fz;
      // (A focus level with the lens or behind it cannot be looked toward from a chase camera.)
      const w = smooth01(MathUtils.clamp(g.peak, 0, 1) / 0.35) * smooth01((depth - 4) / 10) * (t.airborne ? 0.4 : 1);
      if (w > 0.001) {
        const bearing = Math.atan2(gx * -fz + gz * fx, depth);
        // (A legend that keeps to the line, a stag weaving 18 m ahead, is in the frame already: within
        // LEGEND_DEAD of straight ahead the lens does not follow it from side to side.)
        const off = Math.max(0, Math.abs(bearing) - LEGEND_DEAD) * Math.sign(bearing);
        yawT = MathUtils.clamp(off * 0.8, -LEGEND_YAW_MAX, LEGEND_YAW_MAX) * w;
        const elev = Math.atan2(g.y - this.pos.y, Math.hypot(gx, gz));
        liftT = smooth01((elev - 0.06) / LEGEND_LIFT_FULL) * w;
      }
    }
    this.legYaw += (yawT - this.legYaw) * (1 - Math.exp(-dt * (Math.abs(yawT) > Math.abs(this.legYaw) ? LEGEND_EASE_IN : LEGEND_EASE_OUT)));
    this.legLift += (liftT - this.legLift) * (1 - Math.exp(-dt * (liftT > this.legLift ? LEGEND_EASE_IN : LEGEND_EASE_OUT)));
    if (reduced || this.mode !== 'chase') this.legYaw = this.legLift = 0;
  }

  /** Probe (tests, the wire lane's capture): the legend look's turn (radians) and lift (0 to 1) now. */
  get legendLook(): { yaw: number; lift: number } {
    return { yaw: this.legYaw, lift: this.legLift };
  }

  /** Round 11 (the course2 lane, S10): the set piece's look (PIECE_YAW_MAX), its turn and its tip (radians, + up). */
  private pcYaw = 0;
  private pcTilt = 0;

  /** Steps the set piece's look toward `t.piece` from a look at `yaw` whose pitch would be `pitch0`. */
  private stepPiece(t: CamTarget, yaw: number, pitch0: number, tanHalf: number, dt: number, reduced: boolean): void {
    let yawT = 0;
    let tiltT = 0;
    const g = t.piece;
    // (Round 12, b1: the last object the look was drawn toward, for the win's look back.)
    if (g && g.w > 0.001) {
      this.pieceAt.set(g.x, g.y, g.z);
      this.pieceSeen = true;
    }
    if (g && g.w > 0.001 && !reduced && this.mode === 'chase' && (t.tumble ?? 0) === 0 && (t.intro ?? 0) < 0.05) {
      const fx = Math.sin(yaw);
      const fz = -Math.cos(yaw);
      const gx = g.x - this.pos.x;
      const gz = g.z - this.pos.z;
      const depth = gx * fx + gz * fz;
      // (Nothing level with the lens or behind it is looked toward.)
      const w = MathUtils.clamp(g.w, 0, 1) * smooth01((depth - 6) / 10);
      if (w > 0.001) {
        const bearing = Math.atan2(gx * -fz + gz * fx, depth);
        const off = Math.max(0, Math.abs(bearing) - PIECE_DEAD) * Math.sign(bearing);
        yawT = MathUtils.clamp(off * 0.9, -PIECE_YAW_MAX, PIECE_YAW_MAX) * w;
        // Where the object stands on the screen under the plain pitch, and the tip that brings it into the band.
        const fy = Math.tan(Math.atan2(g.y - this.pos.y, Math.hypot(gx, gz)) - pitch0) / tanHalf;
        if (fy > PIECE_TOP) tiltT = Math.min(PIECE_TILT_MAX, Math.atan(fy * tanHalf) - Math.atan(PIECE_TOP * tanHalf)) * w;
        else if (fy < PIECE_LOW) tiltT = Math.max(-PIECE_TILT_MAX, Math.atan(fy * tanHalf) - Math.atan(PIECE_LOW * tanHalf)) * w;
      }
    }
    this.pcYaw += (yawT - this.pcYaw) * (1 - Math.exp(-dt * (Math.abs(yawT) > Math.abs(this.pcYaw) ? PIECE_EASE_IN : PIECE_EASE_OUT)));
    this.pcTilt += (tiltT - this.pcTilt) * (1 - Math.exp(-dt * (Math.abs(tiltT) > Math.abs(this.pcTilt) ? PIECE_EASE_IN : PIECE_EASE_OUT)));
    // (Settled out, it is nothing at all: the frame outside a set piece is the plain chase's to the bit.)
    if (yawT === 0 && Math.abs(this.pcYaw) < 1e-4) this.pcYaw = 0;
    if (tiltT === 0 && Math.abs(this.pcTilt) < 1e-4) this.pcTilt = 0;
    if (reduced || this.mode !== 'chase') this.pcYaw = this.pcTilt = 0;
  }

  /** Probe (tests, the course2 lane's capture): the set piece's look's turn and tip (radians) now. */
  get pieceLook(): { yaw: number; tilt: number } {
    return { yaw: this.pcYaw, tilt: this.pcTilt };
  }

  private stepMarquee(dt: number, reduced: boolean): void {
    if (this.mqWant) this.mqKind = this.mqWant;
    const want = this.mqWant && !reduced && this.mode === 'chase' ? 1 : 0;
    this.winHome = Math.max(0, this.winHome - dt);
    this.mqK += (want - this.mqK) * (1 - Math.exp(-dt * (want > this.mqK ? 1.4 : this.winHome > 0 ? 4 : 0.9)));
  }

  private mqBack(): number {
    return this.mqK * (this.mqKind === 'wide' ? 1.6 : this.mqKind === 'side' ? 0.4 : -0.35);
  }

  private mqUp(): number {
    return this.mqK * (this.mqKind === 'wide' ? 1.0 : this.mqKind === 'side' ? 0.3 : -0.4);
  }

  private mqLat(): number {
    return this.mqKind === 'side' ? this.mqK * 1.4 * this.mqSide : 0;
  }

  private riseK(): number {
    if (this.riseLeft <= 0) return 0;
    const p = 1 - this.riseLeft / RISE_S;
    return smooth01(p / 0.3) * (1 - smooth01((p - 0.4) / 0.6));
  }

  /** Watches the section RISE_AHEAD metres ahead: when a new one (not a cruise) comes into reach, the
   *  lens lifts to frame it (chase only, never in the air, off under reduced motion). */
  private stepRise(t: CamTarget, dt: number, reduced: boolean): void {
    this.riseLeft = Math.max(0, this.riseLeft - dt);
    if (!this.section || this.mode !== 'chase' || reduced) {
      this.riseFrom = NaN;
      this.riseLeft = 0;
      return;
    }
    const sec = this.section(t.pos.z - RISE_AHEAD);
    if (sec.z0 !== this.riseFrom) {
      // (The first section seen, at a run's start, is only noted.)
      if (!Number.isNaN(this.riseFrom) && sec.kind !== 'cruise' && !t.airborne && (t.intro ?? 0) < 0.05) this.riseLeft = RISE_S;
      this.riseFrom = sec.z0;
    }
  }

  /** Advances the jolt spring exactly over dt (clamped to 1/30 s). */
  private stepJolt(dt: number): void {
    const d = Math.min(Math.max(0, dt), 1 / 30);
    if (d === 0) return;
    const e = Math.exp(-J_A * d);
    const c = Math.cos(J_WD * d) * e;
    const s = Math.sin(J_WD * d) * e;
    // x' = e(x cos + (v + a x) / wd sin), v' = e(v cos - (a v + w^2 x) / wd sin), per axis.
    const p = s / J_WD;
    const w2 = J_OMEGA * J_OMEGA;
    let x = this.jx;
    let v = this.jvx;
    this.jx = x * c + (v + J_A * x) * p;
    this.jvx = v * c - (J_A * v + w2 * x) * p;
    x = this.jy;
    v = this.jvy;
    this.jy = x * c + (v + J_A * x) * p;
    this.jvy = v * c - (J_A * v + w2 * x) * p;
    x = this.jz;
    v = this.jvz;
    this.jz = x * c + (v + J_A * x) * p;
    this.jvz = v * c - (J_A * v + w2 * x) * p;
    x = this.jr;
    v = this.jvr;
    this.jr = x * c + (v + J_A * x) * p;
    this.jvr = v * c - (J_A * v + w2 * x) * p;
    // Settled: rest exactly (no denormal drift).
    if (Math.abs(this.jx) + Math.abs(this.jy) + Math.abs(this.jz) + Math.abs(this.jr) < 1e-5 && Math.abs(this.jvx) + Math.abs(this.jvy) + Math.abs(this.jvz) + Math.abs(this.jvr) < 1e-4) {
      this.jx = this.jy = this.jz = this.jr = 0;
      this.jvx = this.jvy = this.jvz = this.jvr = 0;
    }
  }

  /** Title: the nearest live ghost to the hero (sim coordinates in, three.js out), or null. Also
   *  notes up to four ghosts around the hero that are visible (not faded onto it), for the desktop
   *  shot to keep clear of the logo. */
  pickMate(hero: { x: number; y: number; z: number }, poses: Iterable<{ x: number; y: number; z: number; done: boolean } | null>): Vector3 | null {
    let best = 70 * 70;
    let found = false;
    this.crowdN = 0;
    for (const p of poses) {
      if (!p || p.done) continue;
      const dx = p.x - hero.x;
      const dz = p.z - hero.z;
      const d2 = dx * dx + dz * dz;
      // Within about 1.5 m of the hero the reel's ghost layer holds a ghost at a faint 15%: not worth
      // steering for. That rule measures in 3D, so a ghost flying high over the hero still counts.
      const dy = p.y - hero.y;
      if (d2 + dy * dy > 1.5 * 1.5 && d2 < 30 * 30 && this.crowdN < this.crowd.length) this.crowd[this.crowdN++].set(p.x, p.y, -p.z);
      // A ghost sitting on the hero fades out (DECISIONS #34), so it cannot share the shot.
      if (d2 < 1.6 * 1.6 || d2 >= best) continue;
      best = d2;
      found = true;
      this.mateV.set(p.x, p.y, -p.z);
    }
    return found ? this.mateV : null;
  }

  /** Round 10 (DECISIONS 428): the finish shot as it stands, to come back to after the reel (null before it starts). */
  /** Where the finish's swing comes to rest, as an angle round the rider (sin on x, cos on z); null before the line. What
   *  stands beside the rider in the results is set for that view (marks.ts). */
  finishRest(): number | null {
    return this.finSeeded ? this.finAz + this.finSide * (Math.PI - FINISH_SHORT) : null;
  }

  finishState(): FinishState | null {
    return this.finSeeded ? { t: this.finT, az: this.finAz, r: this.finR, up: this.finUp, side: this.finSide, res: this.finRes } : null;
  }

  /** Round 10 (DECISIONS 428): back from the reel. The finish shot takes up where it was, and the next update stands
   *  the lens there at once. The reel's chase cleared the swing's seed, so it seeded again from the reel's last lens,
   *  up the course, and flew the 2.5 s back across the valley with the rider out of sight, which two critics read as a
   *  crash. */
  resumeFinish(s: FinishState | null): void {
    this.initialized = false;
    this.lastSpeed = NaN;
    this.holdD = 0;
    // (Round 12, b1: the reel came after the results, so a close finish's photo is long over.)
    this.photoK = this.photoA = 0;
    if (!s) return;
    this.finSeeded = true;
    this.finT = s.t;
    this.finAz = s.az;
    this.finR = s.r;
    this.finUp = s.up;
    this.finSide = s.side;
    this.finRes = s.res;
  }

  snap(t: CamTarget): void {
    this.initialized = false;
    this.lastSpeed = NaN;
    this.holdD = 0;
    // (The title reel's cut: the lens faces the hero's way at once, where the eased travel direction would swing it
    // round from the end of the shot over a second. Round 9, the feelui lane.)
    if (this.mode === 'orbit') this.dirS.copy(t.dir);
    this.update(t, 1 / 60);
  }

  /** Look from `from` along compass `yaw`, pitched so a point at elevation angle `elev` (from the
   *  camera) lands `ndcY` above (+) or below (-) the middle of the screen. `horizonMin`, when given,
   *  caps the look-down so the horizon never climbs above that fraction of the height (from the top). */
  private aimAt(lookAt: Vector3, from: Vector3, yaw: number, elev: number, ndcY: number, horizonMin?: number, lowest?: number): void {
    const tanHalf = Math.tan(MathUtils.degToRad(this.fov) / 2);
    let pitch = elev - Math.atan(ndcY * tanHalf);
    if (horizonMin !== undefined) pitch = Math.max(pitch, -Math.atan((1 - 2 * horizonMin) * tanHalf));
    // ...but never so far that the aim point drops below `lowest` (NDC) and out of the bottom of the frame.
    if (lowest !== undefined) pitch = Math.min(pitch, elev - Math.atan(lowest * tanHalf));
    const c = Math.cos(pitch) * 10;
    lookAt.set(from.x + Math.sin(yaw) * c, from.y + Math.sin(pitch) * 10, from.z - Math.cos(yaw) * c);
  }

  update(t: CamTarget, dt: number): void {
    const portrait = this.aspect < 1;
    // Round 11 (clear4): a run's start (its reveal weight rising from 0) from anything but the title's shot is a cut:
    // the lens stands behind the rider on the run's first frame, its travel direction the rider's, the hold unlearned.
    // From the results' frame or the finish town it flew up the course low over the snow, and with a steer in its first
    // second stayed hundreds of metres out (the hold, HOLD_FLY_M); the rider was a speck while the first gate's tags came
    // up. Run 1 from the title keeps its fly-in.
    const introNow = t.intro ?? 0;
    if (this.mode === 'chase' && introNow > 0.999 && this.lastIntro < 0.5) {
      this.introCut = this.lastMode !== 'orbit';
      if (this.introCut) {
        this.initialized = false;
        this.lastSpeed = NaN;
        this.holdD = 0;
        this.dirS.copy(t.dir);
        this.cutLag = true;
      }
    }
    this.lastIntro = introNow;
    this.lastMode = this.mode;
    const spK = speedK(t.speed);
    // Smooth the travel direction so the camera leads gently.
    this.dirS.lerp(t.dir, 1 - Math.exp(-dt * 3.2)).normalize();
    const desired = this.tmp;
    const lookAt = this.tmp2;
    const tanHalf = Math.tan(MathUtils.degToRad(this.fov) / 2);
    const tanHalfW = tanHalf * this.aspect;
    const travelAz = azimuth(this.dirS.x, this.dirS.z);
    if (this.mode !== 'hero') this.heroPicked = false;
    const reduced = this.feel.reduced;
    this.packCut = false;
    // The crash hold lasts only while the crash orbit is the mode (a revive or the results end it).
    if (this.mode !== 'crash' || reduced || !this.initialized) this.freezeLeft = 0;
    const held = this.mode === 'crash' && this.freezeLeft > 0;
    if (this.mode !== 'crash') {
      this.orbitSeeded = false;
      this.packK = this.packZoom = this.packHold = 0;
    }
    // Jolts ride the chase only: elsewhere they die away at once.
    if (this.mode !== 'finish') this.finSeeded = false;
    if (this.mode === 'chase' && !reduced) this.stepJolt(dt);
    else if (this.jx || this.jy || this.jz || this.jr || this.jvx || this.jvy || this.jvz || this.jvr) {
      this.jx = this.jy = this.jz = this.jr = 0;
      this.jvx = this.jvy = this.jvz = this.jvr = 0;
    }
    // (dt arrives already scaled by the render channel: real time is what the shake's clock, the hero
    // frame and the cine state run on.)
    const tr = this.feel.timeRender;
    const realDt = tr > 1e-4 ? dt / tr : 0;
    this.stepVista(t, dt, reduced);
    this.stepShots(t, dt, realDt, reduced);
    this.stepSwing(t, dt, reduced);
    // What the shots move the lens by (none of it under reduced motion).
    const wideM = this.wideK * this.vistaK;
    const heroM = reduced ? 0 : this.heroK;
    const trackM = reduced ? 0 : this.trackK;
    this.stepRise(t, dt, reduced);
    this.stepMarquee(dt, reduced);
    this.stepOpen(t, dt, reduced);
    this.placer.step(t.place, dt, this.mode === 'chase', portrait, reduced);
    const vista = this.vistaK;
    const rise = this.riseK();
    // A composed place's lens, giving way to the vista and the hero frame.
    const pl = this.placer.now;
    const pk = (1 - vista) * (1 - heroM);
    // The overlook lean and its reveal, giving way to the vista (and the reveal to a section's lift).
    const open = this.openK * (1 - vista);
    const reveal = this.revealK() * (1 - vista) * (1 - rise);
    // (Round 9: over a fall, the vista leans toward it, FALL_YAW.)
    const fallLean = this.vistaS * vista * this.fallK;
    const openYaw = MathUtils.clamp(open * OPEN_YAW + fallLean * FALL_YAW + this.revealSide * reveal * REVEAL_YAW + this.whipYaw + pl.yaw * pk, -SHOT_YAW_MAX, SHOT_YAW_MAX);
    // How fast this feels: calm at 15 m/s, fast from 28, and still climbing at the cap (the FOV, the
    // carve's dutch, the rumble).
    const fast = fastK(t.speed);
    // A tumble and a wall ride, eased in and out (none under reduced motion).
    this.tumbleK += ((reduced ? 0 : (t.tumble ?? 0)) - this.tumbleK) * (1 - Math.exp(-dt * ((t.tumble ?? 0) > this.tumbleK ? 7 : 3)));
    this.wallK += ((reduced ? 0 : (t.wall ?? 0)) - this.wallK) * (1 - Math.exp(-dt * 5));
    this.bigK += ((reduced || this.mode !== 'chase' ? 0 : (t.bigWall ?? 0)) - this.bigK) * (1 - Math.exp(-dt * 5));

    if (this.mode === 'chase' && portrait) {
      // Portrait (contract C3): close behind and high, so the rider is big enough to read its pose
      // and scarf on a phone, pitched so the rider's middle always sits at 58% of the height (the
      // avalanche mirror hangs in the sky above it) and the horizon near 30%: most of the screen
      // goes to the corridor ahead rather than to sky.
      // The eased follow trails the set point by speed / 9 m; most of that is led back in, or at
      // speed the rider would shrink and the horizon climb back up the screen.
      // (The big-air vista and a section's lift open it out too, by half as much: the phone's frame
      // is already high and its rider must keep its size.)
      const back = 3.5 + spK * 0.4 - Math.min(t.speed, TOP_SPEED) * 0.083 + vista * VISTA_OUT * 0.5 + rise * RISE_OUT * 0.5 + reveal * REVEAL_OUT * 0.5 + this.mqBack() * 0.5 + (wideM * WIDE_OUT - trackM * TRACK_CLOSE) * 0.5 + pl.back * pk;
      // (Higher by 0.75 m, DECISIONS 526: on the falling ground the horizon stood at 38% of the height, and the sky took the
      // room of the snow beside the rider and the tracks ahead.)
      const up = 3.75 + spK * 0.2 + (t.airborne ? 0.4 : 0) + vista * VISTA_UP * 0.5 + rise * RISE_UP * 0.5 + (Math.abs(open) * OPEN_UP + reveal * REVEAL_UP) * 0.5 + this.mqUp() * 0.5 + (wideM * WIDE_UP - trackM * TRACK_DOWN) * 0.5 + pl.up * pk;
      // (The hero frame pushes in from wherever that left the lens.)
      desired.copy(t.pos).addScaledVector(this.dirS, -MathUtils.lerp(back, HERO_BACK + 2.2, heroM * 0.6));
      desired.y += MathUtils.lerp(up, HERO_UP + 1.2, heroM * 0.6);
      const aside = (this.vistaS * ((vista * VISTA_SIDE + wideM * WIDE_SIDE) * (1 - heroM) + heroM * HERO_SIDE) + this.trackSide * trackM * TRACK_SIDE) * 0.5 + pl.aside * pk;
      desired.x += -this.dirS.z * aside;
      desired.z += this.dirS.x * aside;
      this.aimAt(lookAt, desired, travelAz, Math.atan2(t.pos.y + 0.55 - desired.y, back), -0.16);
      // (Re-aimed from the eased position below.)
    } else if (this.mode === 'chase') {
      // Close and low, so the rider's lean, scarf and spray read at thumbnail size: about 1.35 times
      // the old framing at every speed. The eased follow trails the set point by speed / 9 m and a
      // quarter of that is led back in, so the rider still eases back a little as it gathers speed.
      // The look-ahead point leads the view into turns; the pitch is set below. For the first
      // seconds of a run (the mood card's reveal) the lens rides higher and further back, so the
      // rider's head sits below the far end of the corridor instead of covering it, then pushes in.
      // (Round 11, clear4: not from run 2 on, cut in at the chase's own framing. The mood's reveal waits for the first
      // gate since first2, so the high-back lens only pushed in as the gate's tags came up.)
      const intro = this.introCut ? 0 : (t.intro ?? 0);
      // In the air the lens eases back and stays lower than it used to climb, so the ghosts on the
      // snow below share the frame with the rider (high and close, the rider and sled filled the
      // middle while the pack was a few specks in a corner).
      this.airK += ((t.airborne ? 1 : 0) - this.airK) * (1 - Math.exp(-dt * 3));
      // While you lead, a chaser close behind in your lane eases the lens back and up (at most about
      // 0.6 m) so its head and wisp come into the bottom of the frame: with no ghost in view a
      // frame sold a mood but not the race. The rider's height on screen is solved below (C3).
      let chaseT = 0;
      const cg = t.rival;
      if (cg) {
        const ax = cg.x - t.pos.x;
        const az = cg.z - t.pos.z;
        const along = ax * this.dirS.x + az * this.dirS.z;
        const lat = ax * -this.dirS.z + az * this.dirS.x;
        chaseT = smooth01((-along - 0.4) / 1.2) * (1 - smooth01((-along - 5) / 3)) * (1 - smooth01((Math.abs(lat) - 2.4) / 1.2));
      }
      this.chaseK += (chaseT - this.chaseK) * (1 - Math.exp(-dt * 1.5));
      // A long flight opens out into the vista (out, up and a little aside, so the jump reads as big
      // and the valley opens under the rider), and a section coming into reach lifts the lens to
      // frame it. (Round 10: a hard carve no longer drops the lens toward the snow. Lower, the rider
      // grew and its hat covered the road ahead; the dutch roll below still says the carve.)
      const tumble = this.tumbleK;
      const back = chaseBack(t.speed) + intro * 1.1 + this.airK * 0.7 + this.chaseK * 0.6 + vista * VISTA_OUT + rise * RISE_OUT + reveal * REVEAL_OUT + tumble * TUMBLE_OUT + this.mqBack() + wideM * WIDE_OUT - trackM * TRACK_CLOSE + pl.back * pk;
      // Height is read against the slope, not the sled: the lens stands behind the rider, up the fall
      // line, where the snow is that much higher. From about 28 m/s all of that is made up.
      this.stepFall(t, dt);
      const clear = this.fallS * (back + t.speed / FOLLOW_RATE) * smooth01((t.speed - CLEAR_FROM) / (CLEAR_FULL - CLEAR_FROM));
      const up = chaseUp(t.speed) + clear + this.airK * 0.05 + intro * 1.0 + this.chaseK * 0.3 + vista * VISTA_UP + rise * RISE_UP + Math.abs(open) * OPEN_UP + reveal * REVEAL_UP + tumble * TUMBLE_UP + this.mqUp() + wideM * WIDE_UP - trackM * TRACK_DOWN * (this.mqKind === 'low' ? 1 - 0.6 * this.mqK : 1) + pl.up * pk;
      // (The hero frame pushes in from wherever all of that left the lens.)
      desired.copy(t.pos).addScaledVector(this.dirS, -MathUtils.lerp(back, HERO_BACK, heroM));
      desired.y += MathUtils.lerp(up, HERO_UP, heroM);
      // (The wide and the hero frame go the vista's way round; the tracking shot steps toward the street's
      // middle.)
      const aside = this.vistaS * ((vista * VISTA_SIDE + wideM * WIDE_SIDE) * (1 - heroM) + heroM * HERO_SIDE) + this.trackSide * trackM * TRACK_SIDE + pl.aside * pk;
      desired.x += -this.dirS.z * aside;
      desired.z += this.dirS.x * aside;
      // ...and a little to one side: from straight behind, the far end of the corridor sat right
      // behind the rider's back however high the lens rode.
      desired.x += -this.dirS.z * (intro * 1.0 + this.mqLat());
      desired.z += this.dirS.x * (intro * 1.0 + this.mqLat());
      // A ghost you are drafting rides squarely ahead, right behind the rider on screen: the lens
      // eases up to 0.8 m aside (toward the carve, else toward the ghost's own side), so the
      // slipstreamed ghost shows beside the rider rather than behind its back.
      let slipT = 0;
      const g = t.rival;
      if (g) {
        const ax = g.x - t.pos.x;
        const az = g.z - t.pos.z;
        const along = ax * this.dirS.x + az * this.dirS.z;
        const lat = ax * -this.dirS.z + az * this.dirS.x;
        const k = smooth01((along - 1.5) / 1) * (1 - smooth01((along - 9) / 3)) * (1 - smooth01((Math.abs(lat) - 0.7) / 0.5));
        slipT = k * 0.8 * (Math.abs(t.steer) > 0.2 ? Math.sign(t.steer) : Math.sign(lat) || 1);
      }
      this.slipX += (slipT - this.slipX) * (1 - Math.exp(-dt * 2));
      desired.x += -this.dirS.z * this.slipX;
      desired.z += this.dirS.x * this.slipX;
      // (Round 10: a wall ride no longer steps the lens off the bank: the horizon leans with it, the frame holds.)
      lookAt.copy(t.pos).addScaledVector(this.dirS, 6.5 + spK * 9);
      lookAt.y += 0.25;
    } else if (this.mode === 'crash') {
      if (held) {
        // The crash beat: the lens holds where it was, looking where it looked, while the rider
        // tumbles away from it (scaled time, so the held frame and the slow motion hold it longer).
        this.freezeLeft = Math.max(0, this.freezeLeft - dt);
        desired.copy(this.pos);
        lookAt.copy(this.look);
      } else {
        const cut = this.crashOrbit(t, dt, desired);
        lookAt.copy(t.pos);
        lookAt.y += this.orbitLook;
        if (cut) {
          // A cut to face the pack: the lens stands there at once (and its framing of the ghost riding
          // past, below, with it).
          this.pos.copy(desired);
          this.look.copy(lookAt);
        } else if (!reduced) {
          // The orbit rides along with a wreck still sliding down the slope (along the snow under it, so
          // its bounces never bob the lens), winding in over ORBIT_CARRY_WIND: eased after it, a fast
          // slide ran into the lens facing the pack and took the rider out of the bottom of the frame.
          // The tripod stands still and only its look rides along (eased, the slide left it at the
          // frame's edge).
          const sx = t.pos.x - this.lastFocus.x;
          const sz = t.pos.z - this.lastFocus.z;
          if (sx * sx + sz * sz < 4) {
            const k = this.tripod ? 1 : smooth01(this.orbitT / ORBIT_CARRY_WIND);
            const sy = this.ground ? this.ground(t.pos.x, t.pos.z) - this.ground(this.lastFocus.x, this.lastFocus.z) : 0;
            if (!this.tripod) {
              this.pos.x += sx * k;
              this.pos.y += sy * k;
              this.pos.z += sz * k;
            }
            this.look.x += sx * k;
            this.look.y += sy * k;
            this.look.z += sz * k;
          }
        }
        this.framePack(t, lookAt, dt, cut);
        if (cut) {
          this.look.copy(lookAt);
          this.lookS.copy(lookAt);
        }
        this.packCut = cut;
      }
    } else if (this.mode === 'hero') {
      this.heroShot(t, desired, lookAt, tanHalfW, travelAz);
    } else if (this.mode === 'finish') {
      this.finishShot(t, desired, lookAt, tanHalfW, dt);
    } else {
      this.orbitAngle += dt * 0.16;
      this.titleT += dt;
      if (portrait) this.phoneTitle(t, desired, lookAt, dt, tanHalfW, travelAz);
      else this.desktopTitle(t, desired, lookAt, dt, tanHalfW, travelAz);
    }

    if (!this.initialized) {
      this.pos.copy(desired);
      // (Round 11, clear4: a run's cut stands the lens where the follow will hold it, its lag of speed / FOLLOW_RATE
      // behind the set point, so the rider does not shrink by a metre and a half over the run's first quarter second.)
      if (this.cutLag) this.pos.addScaledVector(this.dirS, -t.speed / FOLLOW_RATE);
      this.cutLag = false;
      this.look.copy(lookAt);
      this.lookS.copy(lookAt);
      this.initialized = true;
    } else if (this.mode === 'orbit') {
      // Carry the shot along with the hero so the slow orbit easing frames it instead of trailing
      // a fast rider by several metres. A jump (the lead changing hands) is left to the easing.
      const step = this.tmp4.subVectors(t.pos, this.lastFocus);
      if (step.lengthSq() < (t.speed * dt * 1.5 + 0.2) ** 2) {
        this.pos.add(step);
        this.look.add(step);
      }
    }
    this.lastFocus.copy(t.pos);
    // (The finish swings exactly where it says: its path starts from wherever the chase lens stood.)
    // (Through the slow hero frame the sled still flies at full speed, so the chase follows it on real
    // time: on the slowed render clock the lens fell metres behind.)
    // (Round 12, b1, the critics' review: and so whenever the picture runs slower than the sim is fed, a win's half speed,
    // a lamplit line's hold, a stomp's or a fall's hold over its stop, a ward's picture half in the dev A/B: the chase
    // follows the sled at the pace it moves, the feed's, so it holds its distance and never drops metres behind. The
    // recheck: one rule, the hero frame's too: there the feed is 1 and the picture slowed, so it is real time as before;
    // a stomp landed as a hero frame fades is followed at the feed's pace like any other.)
    const feedNow = Math.min(1, this.feel.timeFeed);
    const fdt = this.mode !== 'chase' || !(realDt > 0) ? dt : feedNow > tr ? realDt * feedNow : dt;
    const kPos = this.mode === 'finish' ? 1 : 1 - Math.exp(-fdt * (this.mode === 'chase' ? FOLLOW_RATE : this.mode === 'orbit' ? 7 : 2.5));
    const kLook = 1 - Math.exp(-fdt * (this.mode === 'chase' ? 14 : this.mode === 'finish' ? 5 + 30 * smooth01(this.finT / 0.9) : 3));
    const y0 = this.pos.y;
    this.pos.lerp(desired, kPos);
    // The chase height follows faster than the trail: dropping out of a jump, the rider would
    // otherwise leave the lens high above it, staring down onto the landing.
    if (this.mode === 'chase') this.pos.y = y0 + (desired.y - y0) * (1 - Math.exp(-fdt * 16));
    if (this.mode === 'chase') this.holdDistance(t, fdt, Math.hypot(desired.x - t.pos.x, desired.z - t.pos.z));
    // Never dip below the snow just behind the sled (the title orbit keeps its own ground clearance).
    // (The hero shot keeps its own clearance: on a phone it lies low on the snow downhill of the wreck,
    // and held 0.8 m over the wreck it looked down onto blank snow.)
    // (Held still on the crash beat, whatever the tumbling wreck does.)
    if (this.pos.y < t.pos.y + 0.8 && this.mode !== 'orbit' && this.mode !== 'hero' && this.mode !== 'finish' && !held) this.pos.y = t.pos.y + 0.8;
    // Nor into the snow under the lens or halfway to the rider: just past a kicker or a bank lip the
    // mound behind the rider can stand higher than the rider itself, and the lens sank into it, the
    // lower frame a flat slab of terrain with its dark underside showing.
    if (this.mode === 'chase' && this.ground) {
      const mx = (this.pos.x + t.pos.x) * 0.5;
      const mz = (this.pos.z + t.pos.z) * 0.5;
      // (A floor, not a height: the low chase lens skims 0.3 to 0.6 m over the snow behind the rider
      // on the steeper mountains, and a higher floor would have lifted every frame there.)
      this.pos.y = Math.max(this.pos.y, this.ground(this.pos.x, this.pos.z) + 0.2, this.ground(mx, mz) + 0.3);
    }
    this.riderGap = this.pos.distanceTo(t.pos);
    if (this.mode === 'chase' && portrait) {
      // Aim from where the camera actually is (it trails the set distance by speed / 9 m), so the
      // rider holds its height on the screen at any speed; the eased position keeps it smooth.
      const hx = t.pos.x - this.pos.x;
      const hz = t.pos.z - this.pos.z;
      this.frameRival(t, travelAz, dt);
      this.stepLegend(t, travelAz, dt, reduced);
      // (A phone's frame is tall: the legend's turn is halved, its lift whole; round 11, S10: the set piece's turn halved
      // too, its tip whole.)
      this.stepWin(t, dt, reduced);
      const lookYaw = travelAz + this.rivalYaw + openYaw * 0.5 + this.legYaw * 0.5 + this.winYaw * 0.5;
      const elevP = Math.atan2(t.pos.y + 0.55 - this.pos.y, Math.hypot(hx, hz));
      const ndcP = -0.16 - LEGEND_LIFT_NDC * this.legLift;
      const tanH = Math.tan(MathUtils.degToRad(this.fov) / 2);
      const pitch0 = elevP - Math.atan(ndcP * tanH);
      this.stepPiece(t, lookYaw, pitch0, tanH, dt, reduced);
      if (this.pcYaw === 0 && this.pcTilt === 0) this.aimAt(this.look, this.pos, lookYaw, elevP, ndcP);
      else {
        const pitch = MathUtils.clamp(pitch0 + this.pcTilt, Math.min(pitch0, elevP - Math.atan(PIECE_RIDER_TOP * tanH)), Math.max(pitch0, elevP - Math.atan(LEGEND_RIDER_FLOOR * tanH)));
        this.aimAt(this.look, this.pos, lookYaw + this.pcYaw * 0.5, elevP, Math.tan(elevP - pitch) / tanH);
      }
    } else if (this.mode === 'chase') {
      // The eased look point leads into turns; the pitch is set from where the camera actually is,
      // so the rider's middle holds about 61% of the height (its base clear of the hint and chip
      // row at the bottom) at any speed, on any pitch of slope and in the air. Only a hard look down
      // (onto a landing far below) is capped, so the sky and the sun stay in the frame. During the
      // run-start reveal the cap gives a little, down to just under the mood card.
      this.lookS.lerp(lookAt, kLook);
      const hx = t.pos.x - this.pos.x;
      const hz = t.pos.z - this.pos.z;
      const yaw = azimuth(this.lookS.x - this.pos.x, this.lookS.z - this.pos.z);
      this.frameRival(t, yaw, dt);
      const intro = this.introCut ? 0 : (t.intro ?? 0);
      // During the reveal the view also pitches up about 4 degrees (the rider sits a little lower), so
      // the mood's sky signature (the moon, the aurora, the comet) frames the mood card instead of
      // being cropped by the top edge.
      const elev = Math.atan2(t.pos.y + 0.55 - this.pos.y, Math.hypot(hx, hz));
      // A section's lift lets the rider sink a little, so more of what is coming fills the frame, and
      // speed does the same: the road ahead comes clear of the rider. A tumble rolls higher in the frame.
      let ndc = MathUtils.lerp(chaseRow(t.speed) - 0.13 * intro - 0.06 * rise - 0.06 * reveal + this.placer.now.row * (1 - this.vistaK), TUMBLE_NDC, this.tumbleK);
      // The vista looks down further (the horizon may climb to 12% from the top), and never so little
      // that the predicted landing spot drops out of the bottom of the frame: the rider rises in the
      // frame instead, at most to a little over the middle.
      let horizon = 0.22 - 0.05 * intro - 0.1 * vista + this.placer.now.horizon * (1 - vista);
      if (vista > 0.001) {
        const lx = this.landAt.x - this.pos.x;
        const lz = this.landAt.z - this.pos.z;
        const ld = lx * Math.sin(yaw) - lz * Math.cos(yaw);
        if (ld > 1) {
          const tanHalfNow = Math.tan(MathUtils.degToRad(this.fov) / 2);
          const elevL = Math.atan2(this.landAt.y - this.pos.y, ld);
          const pitchMax = elevL - Math.atan(VISTA_RING_NDC * tanHalfNow);
          const need = Math.tan(elev - pitchMax) / tanHalfNow;
          if (need > ndc) {
            ndc += (Math.min(need, 0.12) - ndc) * vista;
            horizon = Math.max(0.04, horizon - 0.08 * vista);
          }
        }
      }
      this.stepLead(t, yaw, dt, reduced);
      this.stepLegend(t, yaw, dt, reduced);
      // The legend's lift lets the rider sink (never below where the vista would put it) and frees the horizon.
      // (On most slopes the horizon's cap is what holds the pitch, so the lift moves the cap too: the horizon
      // may sink to a little over a third of the way down.)
      const lift = this.legLift * (1 - vista);
      ndc -= LEGEND_LIFT_NDC * lift;
      // ...and never so far that the rider sinks behind the hint row: on a steep run-in the horizon's cap had
      // the rider low already, and the lift on top of it put the sled off the bottom of the frame. The floor
      // comes in with the lift, so nothing steps as a legend arrives.
      const floor = lift > 0.001 ? -1.5 + (1.5 + LEGEND_RIDER_FLOOR) * smooth01(lift / 0.25) : undefined;
      // (Round 11, S10: the set piece's look turns and tips from the pitch all of that gives.)
      this.stepWin(t, dt, reduced);
      const lookYaw = yaw + this.rivalYaw + openYaw + this.leadYaw + this.legYaw + this.winYaw;
      const tanH = Math.tan(MathUtils.degToRad(this.fov) / 2);
      let pitch0 = Math.max(elev - Math.atan(ndc * tanH), -Math.atan((1 - 2 * (horizon + LEGEND_LIFT_NDC * lift)) * tanH));
      if (floor !== undefined) pitch0 = Math.min(pitch0, elev - Math.atan(floor * tanH));
      this.stepPiece(t, lookYaw, pitch0, tanH, dt, reduced);
      if (this.pcYaw === 0 && this.pcTilt === 0) this.aimAt(this.look, this.pos, lookYaw, elev, ndc, horizon + LEGEND_LIFT_NDC * lift, floor);
      else {
        // (Never so far that the rider climbs past PIECE_RIDER_TOP or sinks under the legend's floor, unless the plain
        // pitch had it there already.)
        const lo = Math.min(pitch0, elev - Math.atan(PIECE_RIDER_TOP * tanH));
        const hi = Math.max(pitch0, elev - Math.atan(LEGEND_RIDER_FLOOR * tanH));
        const pitch = MathUtils.clamp(pitch0 + this.pcTilt, lo, hi);
        this.aimAt(this.look, this.pos, lookYaw + this.pcYaw, elev, Math.tan(elev - pitch) / tanH);
      }
    } else {
      this.look.lerp(lookAt, kLook);
      this.lookS.copy(this.look);
      this.frameRival(t, 0, dt);
    }

    // FOV: breathe with speed, kick on boosts and perfect landings, and open a little in earned flow
    // (the chase only; the kick and the flow are off under reduced motion, the breathing stays).
    this.punch = reduced ? 0 : Math.max(0, this.punch - dt * 2.4);
    // (Round 8: Spirit Flow is the sim's whole level now; the lens opens with its picture, up to 3.5 degrees at full
    // flow, or with the director's earned flow where that is more.)
    const flowFov = this.mode === 'chase' && !reduced ? Math.max(2.5 * MathUtils.clamp(this.feel.flow, 0, 1), 3.5 * MathUtils.clamp(t.flow ?? 0, 0, 1)) : 0;
    // Round 8 (speed): the lens breathes with the speed's change, a dash and the flow's levels (speedBreath).
    const breath = this.speedBreath(t, dt, reduced);
    // The breathing is mostly on fastK, so 15 m/s sits at the calm 62 degrees, 28 m/s has opened the lens
    // out and it goes on opening to the cap (speedfeel.ts chaseFov).
    // (The title crane widens a little for its establishing shot.)
    const chaseWide = this.mode === 'chase' && this.aspect >= 1;
    let baseFov = chaseFov(t.speed) + this.placeFov() + t.boost * 4 + this.punch * 8 + this.rivalFov + flowFov + breath + (chaseWide ? this.airK * 4 + vista * VISTA_FOV + wideM * WIDE_FOV - trackM * TRACK_FOV : 0) + (this.mode === 'orbit' ? this.craneK * 6 : 0);
    if (chaseWide) baseFov = Math.min(baseFov, CHASE_FOV_MAX);
    if (this.mode === 'chase' && !portrait) baseFov = MathUtils.lerp(baseFov, HERO_FOV, heroM);
    if (this.mode === 'finish') {
      // Into a longer lens as the swing comes round: the rider and the square behind it, undistorted.
      baseFov = portrait ? 74 : FINISH_FOV;
    } else if (this.mode === 'hero') {
      // A longer lens for the still hero shot: less distortion, a bigger sun. A phone's band is short
      // and narrow, so there the lens is wider: at 50 degrees it was a close-up of the rider alone.
      baseFov = portrait ? 72 : 50;
    } else if (portrait && this.mode === 'orbit') {
      // The phone title frames a rider and the sun, not a corridor to steer.
      baseFov = 78;
    } else if (portrait) {
      // Keep a usable horizontal field of view on tall screens.
      const hfov = 2 * Math.atan(Math.tan(MathUtils.degToRad(baseFov) / 2) * 1.6);
      baseFov = MathUtils.radToDeg(2 * Math.atan(Math.tan(hfov / 2) / Math.max(this.aspect, 0.4)));
      baseFov = Math.min(baseFov, 96);
      // (The hero frame's longer lens, on a tall screen's terms.)
      if (this.mode === 'chase') baseFov = MathUtils.lerp(baseFov, HERO_FOV_TALL, heroM);
    }
    // The crash orbit's long lens on the ghost that passes your wreck.
    if (this.mode === 'crash') baseFov = this.packZoomFov(t, baseFov, held, dt);
    baseFov += BIG_FOV * Math.abs(this.bigK);
    if (this.mode === 'chase') baseFov = MathUtils.lerp(baseFov, portrait ? SWING_FOV_TALL : SWING_FOV, this.swingK);
    if (this.packCut) this.fov = baseFov;
    else this.fov += (baseFov - this.fov) * (1 - Math.exp(-fdt * (heroM > 0.01 ? 9 : 5)));
    this.camera.fov = this.fov;
    this.camera.updateProjectionMatrix();

    // Roll: a drift leans the horizon into it, with its slip; otherwise the carve leans it with the
    // steer, more with speed; never past ROLL_MAX either way. The hero shot is level (a roll held
    // over from the last carve tilted the wreck's horizon), and so is the crash orbit, which eases
    // level from the roll the crash hold kept (the hand-off to the hero shot never tilts). Reduced
    // motion never rolls.
    let rollT = 0;
    if (this.mode === 'chase' && !reduced) {
      if (t.drifting) rollT = -(t.driftDir ?? 0) * (0.035 + 0.035 * Math.min(1, Math.abs(t.slip ?? 0) / 0.7));
      // A carve's dutch builds with speed: barely a tilt at a 15 m/s cruise, a low lean into a carve
      // from 30 m/s.
      else rollT = -t.steer * (0.026 + 0.026 * spK + 0.03 * fast);
      // An overlook leans the horizon down toward the drop (a carve toward it adds to that).
      rollT -= open * OPEN_ROLL * (portrait ? 0.5 : 1);
      // (Round 9: and a flight over a fall leans it down toward the fall, FALL_ROLL.)
      rollT -= this.vistaS * this.vistaK * this.fallK * FALL_ROLL * (portrait ? 0.5 : 1);
      rollT -= this.wallK * WALL_ROLL;
      // (A place shot's lens stands level.)
      rollT *= (1 - smooth01(this.placeShotM)) * (1 - this.swingK);
      rollT = MathUtils.clamp(rollT, -ROLL_MAX, ROLL_MAX);
    }
    if (reduced) this.roll = 0;
    else if (!held) this.roll += (rollT - this.roll) * (1 - Math.exp(-dt * 4));
    const bank = -this.bigK * BIG_ROLL;
    this.rollOut = reduced ? 0 : MathUtils.clamp(this.roll + this.jr, -ROLL_MAX, ROLL_MAX) + bank;

    // The shake runs on its own clock: real time scaled by the hit-stop (Feel.shakeScale), so a
    // stomp's shake thickens with it, a held frame or a pause freezes it, and nothing jitters while
    // time stands still. (dt arrives already scaled by the render channel.)
    this.shakeT += realDt * this.feel.shakeScale;
    this.shakeAmp = reduced ? 0 : Math.max(0, this.shakeAmp - dt * 2.2);
    const sh = this.shakeAmp * this.shakeAmp;
    const time = this.shakeT;
    let ox = Math.sin(time * 47) * sh * 0.25 + Math.sin(time * 23) * sh * 0.12;
    let oy = Math.cos(time * 41) * sh * 0.2;
    // The rumble over the snow at top speed: a fine, uneven judder on the chase lens (incommensurate
    // sines, mostly vertical, a couple of centimetres at most), on the shake's clock so a hit-stop
    // slows it and a held frame stills it. Never in the air (it eases out over a jump's take-off) and
    // off under reduced motion. It rides beside the shake, not in it: the beats' shakes keep their size.
    const rumbleT = this.mode === 'chase' && !reduced && !t.airborne ? rumbleK(t.speed) : 0;
    this.rumbleK += (rumbleT - this.rumbleK) * (1 - Math.exp(-dt * 6));
    if (reduced) this.rumbleK = 0;
    this.rumbleT += realDt * this.feel.shakeScale;
    if (this.rumbleK > 1e-3) {
      const r = this.rumbleT;
      const k = this.rumbleK * RUMBLE_Y;
      oy += (Math.sin(r * 61) * 0.55 + Math.sin(r * 97 + 1.3) * 0.3 + Math.sin(r * 23 + 0.4) * 0.35) * k;
      ox += (Math.sin(r * 73 + 2.1) * 0.4 + Math.sin(r * 31) * 0.25) * k;
      // On the edge of control the horizon trembles too: a fine, uneven shiver past 36 m/s.
      const edge = edgeK(t.speed) * this.rumbleK;
      if (edge > 1e-3) this.rollOut = MathUtils.clamp(this.rollOut + (Math.sin(r * 53 + 0.7) * 0.6 + Math.sin(r * 83) * 0.4) * EDGE_ROLL * edge, -ROLL_MAX - Math.abs(bank), ROLL_MAX + Math.abs(bank));
    }
    // Round 8 (speed): the chatter of hard snow, under the rumble: a fine judder of the lens and its look whose beat
    // rises with the speed (a washboard's, chatterPitch cycles a metre), strongest on ice, a little on groomed snow and
    // all but gone in deep powder. On the shake's clock, never in the air, off under reduced motion.
    const hard = t.hard ?? 0.4;
    const chatT = this.mode === 'chase' && !reduced && !t.airborne ? chatterK(t.speed, hard) : 0;
    this.chatterS += (chatT - this.chatterS) * (1 - Math.exp(-dt * 8));
    if (reduced) this.chatterS = 0;
    let jPitch = 0;
    let jYaw = 0;
    if (this.chatterS > 1e-3) {
      const hz = Math.min(CHATTER_HZ_MAX, t.speed * chatterPitch(hard));
      const step = realDt * this.feel.shakeScale * Math.PI * 2;
      this.chatterPh = (this.chatterPh + step * hz) % 6283.2;
      this.chatterPh2 = (this.chatterPh2 + step * Math.min(CHATTER_HZ_MAX, hz * 1.618)) % 6283.2;
      const k = this.chatterS;
      const a = this.chatterPh;
      const b = this.chatterPh2;
      oy += (Math.sin(a) * 0.6 + Math.sin(b + 0.7) * 0.4) * k * CHATTER_Y;
      jPitch = (Math.sin(a * 0.77 + 2.1) * 0.5 + Math.sin(b * 1.13) * 0.5) * k * CHATTER_PITCH;
      jYaw = Math.sin(b * 0.61 + 1.3) * k * CHATTER_YAW;
    }

    // The lens: the eased position plus the jolt and the shake in camera-local axes (right is level,
    // up is the world's, back is away from the look point), then held clear of the snow again, so a
    // landing's sink never takes the near plane into the slope behind the rider.
    let fx = this.look.x - this.pos.x;
    let fz = this.look.z - this.pos.z;
    const fl = Math.hypot(fx, fz);
    if (fl > 1e-6) {
      fx /= fl;
      fz /= fl;
    } else {
      fx = 0;
      fz = -1;
    }
    const rx = -fz;
    const rz = fx;
    const lens = this.lens.copy(this.pos);
    const look = this.lookT.copy(this.look);
    if (this.mode === 'chase') {
      this.clearLens(t, lens, look, fdt);
      this.placeLens(t, lens, look);
      this.swingLens(t, lens, look);
    }
    if (this.mode === 'chase') {
      const jr = this.jx;
      const jb = this.jz;
      lens.x += rx * jr - fx * jb;
      lens.z += rz * jr - fz * jb;
      lens.y += this.jy;
      // The look point moves with the lens sideways and back, and dips half as far: the horizon nods.
      look.x += rx * jr - fx * jb;
      look.z += rz * jr - fz * jb;
      look.y += this.jy * 0.5;
    }
    lens.x += rx * ox;
    lens.z += rz * ox;
    lens.y += oy;
    // The crash lens too: the crash's shake dipped the held lens into a mound behind the wreck, the
    // lower third of the held frame a flat slab of terrain. While held, the floor is taken toward the
    // held look point rather than the tumbling wreck (heldFloor), so it never moves the held lens.
    if (held && this.ground) lens.y = Math.max(lens.y, this.heldFloor(lens));
    else if ((this.mode === 'chase' || this.mode === 'crash') && this.ground) {
      const mx = (lens.x + t.pos.x) * 0.5;
      const mz = (lens.z + t.pos.z) * 0.5;
      lens.y = Math.max(lens.y, this.ground(lens.x, lens.z) + 0.2, this.ground(mx, mz) + 0.3);
    }
    if (jPitch !== 0 || jYaw !== 0) {
      // (The chatter's judder of the look: a pitch and a yaw of the line of sight, at the look point's distance.)
      look.y += jPitch * fl;
      look.x += rx * jYaw * fl;
      look.z += rz * jYaw * fl;
    }
    this.camera.position.copy(lens);
    if (this.mode === 'chase') {
      // A true roll about the view axis (the chase turns with the course).
      const sr = Math.sin(this.rollOut);
      this.camera.up.set(rx * sr, Math.cos(this.rollOut), rz * sr);
    } else this.camera.up.set(Math.sin(this.rollOut), Math.cos(this.rollOut), 0);
    this.camera.lookAt(look);
    this.writeCine(t, realDt > 0 ? realDt : dt, reduced);
  }

  /** The crash orbit: a slow drift round the wreck. With no ghost to watch it takes over from
   *  wherever the held lens stood (its angle, distance and height ease to the orbit's), so it never
   *  jumps. With the crash beat's bearing to the nearest live ghost behind or abreast (pack-orbit),
   *  it starts facing that ghost: the lens stands downhill of the wreck on the far side from it and
   *  looks past the wreck up the slope toward the ghost, so the pack streams down past your wreck
   *  through the frame (the race went on without you). From the chase lens behind the wreck that is a reverse angle, far
   *  too far to swing in the third of a second before the results, so after the held frame it is a
   *  cut; a start within ORBIT_CUT of the lens swings there instead. Then it drifts on slowly, so a
   *  narrow screen's panel never sits over a frozen frame. Reduced motion never cuts or swings: the
   *  orbit drifts on from the lens. Returns true on a cut (the caller snaps the lens there). */
  private crashOrbit(t: CamTarget, dt: number, desired: Vector3): boolean {
    let cut = false;
    if (!this.orbitSeeded) {
      this.orbitSeeded = true;
      const dx = this.pos.x - t.pos.x;
      const dz = this.pos.z - t.pos.z;
      this.orbitAngle = Math.atan2(dx, dz);
      this.orbitR = MathUtils.clamp(Math.hypot(dx, dz), 2, 12);
      this.orbitUp = MathUtils.clamp(this.pos.y - t.pos.y, 0.8, 6);
      this.orbitSpin = ORBIT_SPIN;
      this.orbitT = 0;
      this.orbitAim = null;
      this.orbitUpT = ORBIT_UP;
      this.orbitRT = ORBIT_R;
      this.orbitLook = this.orbitLookT = 0;
      this.packR = ORBIT_R;
      // (A ghost already riding past holds the drift from the orbit's first frame.)
      this.packHold = t.pack && !this.feel.reduced ? 1 : 0;
      const from = this.feel.reduced ? null : this.orbitFrom;
      // The ghost's bearing from the wreck is `from` (sim x and z: 0 down the course, + toward +x).
      // In three.js the ghost lies along (sin from, -cos from) and the orbit puts the lens along
      // (sin a, cos a), so the lens opposite the ghost, facing it, is at a = -from. It stays on the
      // downhill side (a = PI looks straight up the slope): a ghost abreast is watched across the
      // slope as it comes down, not from deeper in the trees beside a wreck. ...From a spot with no
      // tree at the lens or across the line to the wreck: in the treeline the low lens stood among
      // dissolving trunks, and where every spot is walled in there is no pack shot at all (the orbit
      // drifts on from the held lens, which rode in along the open course).
      // ...unless the ghost riding past will cross the line you fell on well clear of the wreck: then
      // the lens cuts to the pack tripod beside its line (packTripod), and stays there.
      this.tripod = PACK_TRIPOD && !this.feel.reduced && !!t.pack && !!t.fell && this.packTripod(t.pos, t.pack, t.fell);
      if (this.tripod) cut = true;
      const aim = from === null || this.tripod ? null : this.packLens(t.pos, Math.PI + MathUtils.clamp(wrapAngle(-from - Math.PI), -ORBIT_FACE, ORBIT_FACE));
      if (aim !== null) {
        this.orbitUpT = ORBIT_PACK_UP;
        this.orbitLookT = ORBIT_PACK_LOOK;
        this.orbitRT = this.packR;
        const gap = wrapAngle(aim - this.orbitAngle);
        this.orbitSpin = ORBIT_SPIN * 0.4 * (gap < 0 ? -1 : 1);
        if (Math.abs(gap) > ORBIT_CUT) {
          this.orbitAngle = aim;
          this.orbitR = this.packR;
          this.orbitUp = ORBIT_PACK_UP;
          this.orbitLook = ORBIT_PACK_LOOK;
          this.orbitT = ORBIT_WIND;
          cut = true;
        } else this.orbitAim = aim;
      } else if (!this.tripod && !this.orbitOpen(t.pos, this.orbitAngle, Math.max(this.orbitR, ORBIT_R), ORBIT_UP)) {
        // The way out from the held lens runs into a wall: the drift starts from the nearest open
        // angle, or, with none (or no swinging, under reduced motion), stays at the lens's own distance.
        const open = this.feel.reduced ? null : this.openAngle(t.pos, this.orbitAngle, ORBIT_R, ORBIT_UP);
        if (open !== null) this.orbitAim = open;
        else {
          this.orbitRT = this.orbitR;
          this.orbitUpT = this.orbitUp;
        }
      }
    }
    this.orbitT += dt;
    if (this.tripod) {
      desired.copy(this.tripodAt);
      return cut;
    }
    const wind = Math.min(1, this.orbitT / ORBIT_WIND);
    // While a ghost rides past the wreck (CamTarget.pack) the orbit holds its angle and comes no
    // further out than the pack lens's radius, so the wreck stays in frame as the look turns toward
    // the passer (framePack). The hold eases (PACK_HOLD_EASE): when the pack clears the drift winds
    // back up, where it restarted at full speed in one frame. Reduced motion drifts on as ever.
    const pack = !!t.pack && !this.feel.reduced;
    this.packHold += ((pack ? 1 : 0) - this.packHold) * (1 - Math.exp(-dt * PACK_HOLD_EASE));
    if (this.orbitAim !== null) {
      const gap = wrapAngle(this.orbitAim - this.orbitAngle);
      if (Math.abs(gap) < 0.02) this.orbitAim = null;
      else this.orbitAngle += MathUtils.clamp(gap * (1 - Math.exp(-dt * ORBIT_EASE)), -dt * ORBIT_SWING, dt * ORBIT_SWING) * wind;
    } else {
      // The drift turns back at a wall rather than carrying the lens into the rock.
      const was = this.orbitAngle;
      this.orbitAngle += dt * this.orbitSpin * wind * (1 - this.packHold);
      if (!this.orbitOpen(t.pos, this.orbitAngle, Math.max(this.orbitR, this.orbitRT), Math.min(this.orbitUp, this.orbitUpT))) {
        this.orbitAngle = was;
        this.orbitSpin = -this.orbitSpin;
      }
    }
    const k = 1 - Math.exp(-dt * 2.5);
    this.orbitR += ((pack ? Math.min(this.orbitRT, this.packR) : this.orbitRT) - this.orbitR) * k;
    this.orbitUp += (this.orbitUpT - this.orbitUp) * k;
    this.orbitLook += (this.orbitLookT - this.orbitLook) * k;
    desired.set(t.pos.x + Math.sin(this.orbitAngle) * this.orbitR, t.pos.y + this.orbitUp, t.pos.z + Math.cos(this.orbitAngle) * this.orbitR);
    // Facing the pack can put the lens over a bank or among the trees beside the course: never in
    // the snow.
    if (this.ground) desired.y = Math.max(desired.y, this.ground(desired.x, desired.z) + 1);
    return cut;
  }

  /** A lens at (x, y, z) would stand inside a wall's rock, or too near its face. A wall is not snow to
   *  be climbed: a lens lifted over it would look down from the crest, or see nothing past it. */
  private inRock(x: number, y: number, z: number): boolean {
    const s = this.surface;
    if (!s || !this.ground) return false;
    const top = s(x, z);
    return top - this.ground(x, z) > 0.02 && y < top + ROCK_CLEAR;
  }

  /** What is drawn stands across the line from (x, y, z) to (tx, ty, tz). The ends are left out: the
   *  snow a low lens or the wreck itself sits on is never in the way. */
  private rockBetween(x: number, y: number, z: number, tx: number, ty: number, tz: number): boolean {
    const s = this.surface;
    if (!s || !this.ground) return false;
    for (let k = 1; k < 12; k++) {
      const f = k / 12;
      const px = x + (tx - x) * f;
      const pz = z + (tz - z) * f;
      const top = s(px, pz);
      if (top - this.ground(px, pz) > 0.02 && top + ROCK_CLEAR > y + (ty - y) * f) return true;
    }
    return false;
  }

  /** The orbit's lens at this angle, radius and height stands in the open with the wreck in sight. */
  private orbitOpen(w: Vector3, a: number, r: number, up: number): boolean {
    if (!this.surface || !this.ground) return true;
    const x = w.x + Math.sin(a) * r;
    const z = w.z + Math.cos(a) * r;
    const y = Math.max(w.y + up, this.ground(x, z) + 1);
    return !this.inRock(x, y, z) && !this.rockBetween(x, y, z, w.x, w.y + 0.4, w.z);
  }

  /** The open angle nearest `from` round the wreck, or null with rock on every side. */
  private openAngle(w: Vector3, from: number, r: number, up: number): number | null {
    const n = Math.floor(Math.PI / ORBIT_SCAN);
    for (let i = 1; i <= n; i++) {
      for (const s of [1, -1]) {
        const a = from + s * i * ORBIT_SCAN;
        if (this.orbitOpen(w, a, r, up)) return a;
      }
    }
    return null;
  }

  /** The pack-facing lens's angle round the wreck (three.js position `w`), or null for no pack shot.
   *  The set facing when nothing stands by the lens or across its line to the wreck; else the clear
   *  spot nearest it, turning off the facing or round toward straight downhill (a wreck in the
   *  treeline is watched from the open course, not from deeper in the forest), at the orbit's radius
   *  or a step closer, never uphill of the wreck; null when every spot has a tree by the lens, or
   *  stands in or behind a wall's rock. Sets packR. Asked once per crash, so its prop scan never runs
   *  per frame. */
  private packLens(w: Vector3, face: number): number | null {
    this.packR = ORBIT_R;
    const blocked = this.blocked;
    let best = face;
    let bestCost = Infinity;
    for (const r of PACK_RADII) {
      for (let i = 0; i < PACK_TURNS.length * 2; i++) {
        // Turns off the facing first, then the same turns round straight downhill.
        const a = (i < PACK_TURNS.length ? face : Math.PI) + PACK_TURNS[i % PACK_TURNS.length];
        if (Math.abs(wrapAngle(a - Math.PI)) > PACK_DOWNHILL) continue;
        if (!this.orbitOpen(w, a, r, ORBIT_PACK_UP)) continue;
        const lx = w.x + Math.sin(a) * r;
        const lz = w.z + Math.cos(a) * r;
        // A tree by the lens is the worst (inside about 3.5 m it fills a side of the frame, dissolving);
        // one across the line hides the wreck.
        let cost = blocked?.(lx, lz, PACK_CLEAR) ? 3 : 0;
        if (blocked) for (const f of PACK_SIGHT) if (blocked(w.x + (lx - w.x) * f, w.z + (lz - w.z) * f, 1.4)) cost += 1;
        // (The set facing and the orbit's own radius win ties.)
        cost += Math.abs(wrapAngle(a - face)) * 0.4 + (ORBIT_R - r) * 0.05;
        if (cost === 0) return a;
        if (cost < bestCost) {
          bestCost = cost;
          best = a;
          this.packR = r;
        }
      }
      if (bestCost < 1) break;
    }
    return bestCost < 3 ? best : null;
  }

  /** The pack tripod's spot (into tripodAt) for the wreck at `w` and the ghost riding past with its
   *  chest at `g`, toward the line you fell on at `fell` (three.js): where it crosses that line (its
   *  lane taken as where it rides now), more than PACK_FORE_D and at most TRIPOD_REACH from the wreck,
   *  the lens stands on the far side of the crossing from the wreck, TRIPOD_BACK out and TRIPOD_SIDE
   *  aside, clear of the trees at the lens and halfway to the crossing. False for no tripod: the ghost
   *  has already crossed, it crosses near the wreck (the pack lens downhill frames that) or far wide
   *  of it, or every spot is walled in. Asked once per crash, so its prop scan never runs per frame. */
  private packTripod(w: Vector3, g: Vector3, fell: Vector3): boolean {
    // (Uphill is +z in three.js: a ghost still coming rides behind the line.)
    if (g.z < fell.z + 0.5) return false;
    const cx = g.x;
    const cz = fell.z;
    let ux = cx - w.x;
    let uz = cz - w.z;
    const d0 = Math.hypot(ux, uz);
    if (d0 <= PACK_FORE_D || d0 > TRIPOD_REACH) return false;
    ux /= d0;
    uz /= d0;
    const nx = -uz;
    const nz = ux;
    // Toward the course's middle first (open snow).
    const cor = this.corridor?.(cz);
    const side = cor ? Math.sign((cor.x - cx) * nx) || 1 : 1;
    const blocked = this.blocked;
    for (const back of TRIPOD_BACK) {
      for (let s = 0; s < 2; s++) {
        const sd = s === 0 ? side : -side;
        const lx = cx + ux * back + nx * sd * TRIPOD_SIDE;
        const lz = cz + uz * back + nz * sd * TRIPOD_SIDE;
        if (blocked && (blocked(lx, lz, PACK_CLEAR) || blocked((lx + cx) * 0.5, (lz + cz) * 0.5, 1.4))) continue;
        const gy = this.ground ? this.ground(lx, lz) : g.y - 0.8;
        // (Rock at its spot, or across the line to the wreck or to where the ghost will cross.)
        if (this.inRock(lx, gy + TRIPOD_UP, lz) || this.rockBetween(lx, gy + TRIPOD_UP, lz, w.x, w.y + 0.4, w.z) || this.rockBetween(lx, gy + TRIPOD_UP, lz, cx, g.y, cz)) continue;
        this.tripodAt.set(lx, gy + TRIPOD_UP, lz);
        return true;
      }
    }
    return false;
  }

  /** Frame the ghost that passes your wreck (CamTarget.pack): once it is in front of the lens, the
   *  look eases toward the midpoint of the wreck and that ghost, by up to PACK_LOOK, so the passer
   *  stays in frame as it goes by (and eases back to the wreck after it). Reduced motion skips it. */
  private framePack(t: CamTarget, lookAt: Vector3, dt: number, snap: boolean): void {
    if (this.feel.reduced) {
      this.packK = 0;
      return;
    }
    const g = t.pack ?? null;
    let w = 0;
    if (g) {
      this.packAt.copy(g);
      const fx = this.look.x - this.pos.x;
      const fz = this.look.z - this.pos.z;
      const fl = Math.hypot(fx, fz) || 1;
      const depth = ((g.x - this.pos.x) * fx + (g.z - this.pos.z) * fz) / fl;
      // ...as far as the wreck stays inside the middle of the frame: on a phone's narrow frame the
      // full turn toward a ghost riding wide put the wreck at its edge.
      w = Math.min(PACK_LOOK * smooth01((depth - 1) / 2), this.packReach(t.pos, g));
    }
    // (On a cut the framing stands there at once, with the lens.)
    if (snap) this.packK = w;
    else this.packK += (w - this.packK) * (1 - Math.exp(-dt * PACK_LOOK_EASE));
    if (this.packK < 1e-4 && w === 0) this.packK = 0;
    if (this.packK === 0) return;
    // The midpoint as the lens sees them: the view turns from the wreck toward the ghost by packK of
    // the angle between them (at the wreck's distance). Halfway along the line between them, the far
    // ghost pulled the view almost onto itself and the near wreck dropped to the foot of the frame;
    // 0.45 of the angle is also where the long lens fits both narrowest (packFit's 70% and 85%). The
    // pack lens's lift over the wreck gives way as it comes in: the ghost up the slope lifts the view.
    const p = this.pos;
    const wx = lookAt.x - p.x;
    const wy = lookAt.y - this.orbitLook * Math.min(1, this.packK / PACK_LOOK) - p.y;
    const wz = lookAt.z - p.z;
    const wl = Math.hypot(wx, wy, wz);
    const gx = this.packAt.x - p.x;
    const gy = this.packAt.y - p.y;
    const gz = this.packAt.z - p.z;
    const gl = Math.hypot(gx, gy, gz);
    if (wl < 1e-3 || gl < 1e-3) return;
    const k = this.packK;
    const bx = (wx / wl) * (1 - k) + (gx / gl) * k;
    const by = (wy / wl) * (1 - k) + (gy / gl) * k;
    const bz = (wz / wl) * (1 - k) + (gz / gl) * k;
    const bl = Math.hypot(bx, by, bz);
    if (bl < 1e-3) return;
    const fx = bx / bl;
    const fy = by / bl;
    const fz = bz / bl;
    // ...then tipped up until the ghost's chest sits no higher than PACK_CHEST_TOP (under the HUD's
    // race row, which on a phone hid its tag as a ghost flew over the lens), as far as the wreck's foot
    // stays inside the middle PACK_WRECK_IN of the frame.
    const rl = Math.hypot(fx, fz) || 1;
    const rx = -fz / rl;
    const rz = fx / rl;
    const ux = -rz * fy;
    const uy = rz * fx - rx * fz;
    const uz = rx * fy;
    const dg = gx * fx + gy * fy + gz * fz;
    const ex = t.pos.x - p.x;
    const ey = t.pos.y - PACK_WRECK_DOWN - p.y;
    const ez = t.pos.z - p.z;
    const de = ex * fx + ey * fy + ez * fz;
    let lift = 0;
    if (dg > 0.3 && de > 0.3) {
      const tanV = Math.tan(MathUtils.degToRad(this.fov) / 2);
      const top = (this.aspect < 1 ? PACK_CHEST_TOP[1] : PACK_CHEST_TOP[0]) * tanV;
      const yg = (gx * ux + gy * uy + gz * uz) / dg;
      const ye = (ex * ux + ey * uy + ez * uz) / de;
      lift = MathUtils.clamp(Math.min(yg - top, ye + PACK_WRECK_IN * tanV), 0, 1) * Math.min(1, k / PACK_LOOK);
    }
    const lx = fx + ux * lift;
    const ly = fy + uy * lift;
    const lz = fz + uz * lift;
    const ll = Math.hypot(lx, ly, lz);
    lookAt.set(p.x + (lx / ll) * wl, p.y + (ly / ll) * wl, p.z + (lz / ll) * wl);
  }

  /** The most of the turn toward the ghost (packK) that keeps the wreck, its middle at `w`, inside the
   *  middle PACK_WRECK_IN of the frame with the ghost's chest at `g`, as the lens stands and looks
   *  (measured on the view's tangent plane, where the turn moves the wreck by packK of the ghost's
   *  offset from it). */
  private packReach(w: Vector3, g: Vector3): number {
    const p = this.pos;
    let fx = this.look.x - p.x;
    let fy = this.look.y - p.y;
    let fz = this.look.z - p.z;
    const fl = Math.hypot(fx, fy, fz);
    if (fl < 1e-6) return PACK_LOOK;
    fx /= fl;
    fy /= fl;
    fz /= fl;
    // The view's right (level) and up axes.
    const rl = Math.hypot(fx, fz) || 1;
    const rx = -fz / rl;
    const rz = fx / rl;
    const ux = -rz * fy;
    const uy = rz * fx - rx * fz;
    const uz = rx * fy;
    const dw = (w.x - p.x) * fx + (w.y - p.y) * fy + (w.z - p.z) * fz;
    const dg = (g.x - p.x) * fx + (g.y - p.y) * fy + (g.z - p.z) * fz;
    if (dw < 0.3 || dg < 0.3) return 0;
    const sx = ((g.x - p.x) * rx + (g.z - p.z) * rz) / dg - ((w.x - p.x) * rx + (w.z - p.z) * rz) / dw;
    const sy = ((g.x - p.x) * ux + (g.y - p.y) * uy + (g.z - p.z) * uz) / dg - ((w.x - p.x) * ux + (w.y - p.y) * uy + (w.z - p.z) * uz) / dw;
    const tanV = Math.tan(MathUtils.degToRad(this.fov) / 2);
    // (Vertically the wreck's own height counts too.)
    const kx = Math.abs(sx) > 1e-6 ? (PACK_WRECK_IN * tanV * this.aspect) / Math.abs(sx) : Infinity;
    const ky = Math.abs(sy) > 1e-6 ? Math.max(0, PACK_WRECK_IN * tanV - PACK_WRECK_UP / dw) / Math.abs(sy) : Infinity;
    return Math.min(PACK_LOOK, kx, ky);
  }

  /** The crash orbit's long lens while a ghost rides past your wreck: the FOV eases (PACK_ZOOM_EASE)
   *  down to what packFit allows, never wider than `base`, and back out once it has gone by. Off
   *  while the crash lens holds and under reduced motion. */
  private packZoomFov(t: CamTarget, base: number, held: boolean, dt: number): number {
    const g = this.feel.reduced || held ? null : (t.pack ?? null);
    const fov = g ? this.packFit(t.pos, g) : 0;
    if (fov > 0) this.packFov = fov;
    if (this.packCut && fov > 0) this.packZoom = 1;
    else this.packZoom += ((fov > 0 ? 1 : 0) - this.packZoom) * (1 - Math.exp(-dt * PACK_ZOOM_EASE));
    if (fov <= 0 && this.packZoom < 1e-3) this.packZoom = 0;
    if (this.packZoom === 0) return base;
    return base + (Math.min(base, this.packFov) - base) * this.packZoom;
  }

  /** The vertical FOV (degrees) that shows the ghost whose chest is at `g` about PACK_TALL of the frame
   *  high, with the wreck (its middle at `w`) inside the middle PACK_WRECK_IN of the frame and the ghost
   *  inside PACK_GHOST_IN, from the lens as it stands and looks; never under PACK_FOV_MIN. 0 while the
   *  ghost is not in front of the lens (180 when the wreck is behind it: no long lens). */
  private packFit(w: Vector3, g: Vector3): number {
    const f = this.tmp3.subVectors(this.look, this.pos);
    if (f.lengthSq() < 1e-8) return 0;
    f.normalize();
    // The view's right (level) and up axes.
    const rl = Math.hypot(f.x, f.z) || 1;
    const rx = -f.z / rl;
    const rz = f.x / rl;
    const u = this.tmp4.set(-rz * f.y, rz * f.x - rx * f.z, rx * f.y);
    const gd = (g.x - this.pos.x) * f.x + (g.y - this.pos.y) * f.y + (g.z - this.pos.z) * f.z;
    if (gd < 1) return 0;
    const a = this.aspect;
    const need = Math.max(
      Math.tan(MathUtils.degToRad(PACK_FOV_MIN) / 2),
      this.tanNeed(f, rx, rz, u, w.x, w.y + PACK_WRECK_UP, w.z, PACK_WRECK_IN, a),
      this.tanNeed(f, rx, rz, u, w.x, w.y - PACK_WRECK_DOWN, w.z, PACK_WRECK_IN, a),
      this.tanNeed(f, rx, rz, u, g.x, g.y + PACK_GHOST_H - 0.8, g.z, PACK_GHOST_IN, a),
      this.tanNeed(f, rx, rz, u, g.x, g.y - 0.8, g.z, PACK_GHOST_IN, a),
    );
    // The size: the ghost PACK_TALL of the frame's height (of 1.6 widths on a phone).
    const frac = PACK_TALL * (a < 1 ? Math.min(1, 1.6 * a) : 1);
    const size = PACK_GHOST_H / (2 * frac * gd);
    return MathUtils.radToDeg(2 * Math.atan(Math.max(need, size)));
  }

  /** The half-height tangent of the frame that keeps a point within `share` of the half frame on both
   *  axes, seen from the lens along view axis `f` (right (rx, 0, rz), up `u`); Infinity behind it. */
  private tanNeed(f: Vector3, rx: number, rz: number, u: Vector3, x: number, y: number, z: number, share: number, aspect: number): number {
    const dx = x - this.pos.x;
    const dy = y - this.pos.y;
    const dz = z - this.pos.z;
    const depth = dx * f.x + dy * f.y + dz * f.z;
    if (depth < 0.3) return Infinity;
    const tx = Math.abs(dx * rx + dz * rz) / depth;
    const ty = Math.abs(dx * u.x + dy * u.y + dz * u.z) / depth;
    return Math.max(ty / share, tx / (share * aspect));
  }

  /** Sell top fix 1, put the rivals in the frame: the ghost the HUD's rival pill names used to sit
   *  just off the edge whenever it rode beside you. Within about 12 m the view eases round toward
   *  it, by the least turn that brings it inside the frame while the rider stays within the middle
   *  40% of the width (C3 and the desktop placement keep their heights: only the yaw moves), plus a
   *  few degrees of FOV when the turn alone is not enough. A ghost level with the lens or behind it
   *  cannot be framed from a chase camera and is left to the edge marker. The turn eases over about
   *  half a second, so it never snaps against the player's own steering. */
  private frameRival(t: CamTarget, yaw: number, dt: number): void {
    let yawT = 0;
    let fovT = 0;
    const g = t.rival;
    if (g && this.mode === 'chase') {
      const fx = Math.sin(yaw);
      const fz = -Math.cos(yaw);
      const gx = g.x - this.pos.x;
      const gz = g.z - this.pos.z;
      const depth = gx * fx + gz * fz;
      const dist = Math.hypot(g.x - t.pos.x, g.z - t.pos.z);
      const w = (1 - smooth01((dist - 11) / 4)) * smooth01((depth - 0.5) / 1.0);
      if (w > 0.001) {
        const tanHalfW = Math.tan(MathUtils.degToRad(this.fov) / 2) * this.aspect;
        // Bearings off the unturned view axis (+ to the right).
        const aG = Math.atan2(gx * -fz + gz * fx, depth);
        const rx = t.pos.x - this.pos.x;
        const rz = t.pos.z - this.pos.z;
        const aR = Math.atan2(rx * -fz + rz * fx, Math.max(0.3, rx * fx + rz * fz));
        // The rider may slide out to a third of the way across, the rival framed on the other third.
        const limR = Math.atan(0.4 * tanHalfW);
        const limG = Math.atan(0.75 * tanHalfW);
        const lo = Math.max(aR - limR, aG - limG);
        const hi = Math.min(aR + limR, aG + limG);
        let b: number;
        if (lo <= hi) b = MathUtils.clamp(0, lo, hi);
        else {
          // Too wide to frame both by turning: the rider goes to its band's edge and the lens widens.
          // A rival far beyond even that is left to the edge marker, rather than shoving the rider
          // aside for a ghost that stays out of frame anyway.
          const over = lo - hi;
          const reach = 1 - smooth01((over - 0.08) / 0.1);
          b = (aG > aR ? aR + limR : aR - limR) * reach;
          fovT = Math.min(8, MathUtils.radToDeg(over) * 2.4) * reach;
        }
        yawT = MathUtils.clamp(b, -0.42, 0.42) * w;
        fovT *= w;
      }
    }
    this.rivalYaw += (yawT - this.rivalYaw) * (1 - Math.exp(-dt * 3));
    this.rivalFov += (fovT - this.rivalFov) * (1 - Math.exp(-dt * 2.5));
  }

  /** Results hero shot. Wide screens (contract C4): the panel owns the right ~58%, so the wreck
   *  is framed in the middle of the left ~40% (its middle about a fifth of the way across and just
   *  under half way down: low in the corner it read as cropped) from a close, low lens beside it,
   *  looking down the course into the low sun with the ridges behind; the rider sits up facing the
   *  lens at three-quarters. Portrait (contract C6): the card leaves the top ~28% open, and the wreck
   *  is centred in that band from a lens lying low on the snow down the slope, looking back up at it:
   *  only from below does the band show sky over the rider's head (from above, or across the slope,
   *  it saw only snow), and the low sun ahead of the course lights the rider's front. The seated
   *  rider and its overturned sled are framed as a pair (rider.ts lays the sled beside the rider,
   *  toward the middle of the frame). A crash usually ends against a bank or in the trees, where the
   *  set framing can look into the snow or a trunk: then the shot swings round, climbs and stands
   *  back until it sees the wreck with no tree in its near frame and no rock around or before the
   *  lens, and holds that framing while it stays clear so it never hunts. */
  private heroShot(t: CamTarget, desired: Vector3, lookAt: Vector3, tanHalfW: number, travelAz: number): void {
    const portrait = this.aspect < 1;
    const cor = this.corridor?.(t.pos.z);
    // Wide: half way from the wreck's heading to straight down the course (a rider who crashed
    // across the slope would otherwise have the shot stare into a bank instead of at the sun).
    // Portrait: from down the slope, looking back up at the wreck, a little across.
    let base = MathUtils.clamp(travelAz * 0.5, -0.5, 0.5);
    if (portrait) base = Math.PI + (cor && t.pos.x > cor.x ? 0.4 : -0.4);
    let off = portrait ? 0 : Math.atan(0.58 * tanHalfW);
    // A wreck up the bank or in the treeline: the set view from behind would sit in the trees (every
    // trunk near the lens dissolving), so the lens moves round to the open course side, uphill of the
    // wreck, and looks down and out at it with the forest behind.
    let ups = HERO_UPS;
    let treeline = false;
    if (cor && Math.abs(t.pos.x - cor.x) - cor.hw > 1.5) {
      const s = Math.sign(cor.x - t.pos.x);
      // The pair a little in from the left edge (in the trees it read as jammed into the corner).
      off = Math.atan(0.5 * tanHalfW);
      // toward = yaw - off; a negative toward puts the lens on the +x side (see heroPlace).
      base = off - s * 0.85;
      ups = HERO_UPS_TREES;
      treeline = true;
    }
    // The rider and its upturned sled fill the left column on a wide screen (at 5.5 m they sat small
    // over blank snow; at 4.5 m with the old framing the rider was cut by the left edge), and about
    // half the open band on a phone, close enough that the beanie stays in the band. By the treeline
    // the lens stands further out and lower on the open slope, so the forest wall reads as a row of
    // trunks behind the wreck with sky between them rather than canopy over the lens.
    const r = portrait ? 6.4 : treeline ? 6.6 : 4.4;
    const aim = this.tmp4;
    if (!this.heroPicked || this.heroFrom.distanceToSquared(t.pos) > 0.36 || !this.heroPlace(t.pos, base + this.heroYaw, off, this.heroUp, r * this.heroBack, desired, aim)) {
      this.heroPicked = true;
      this.heroFrom.copy(t.pos);
      // The tree or rock the wreck hit, when there is one: the first turn tried looks past the wreck
      // at it, so the shot tells the story (as long as that keeps the low sun ahead of the lens).
      const yaws = this.heroYawList;
      yaws.length = 0;
      const cAz = portrait ? null : this.culprit(t.pos);
      if (cAz !== null) {
        const yc = wrapAngle(cAz + off - base);
        if (Math.abs(yc) < 0.9) yaws.push(yc);
      }
      for (const y of HERO_YAWS) yaws.push(y);
      // Every height and turn at the set distance first, then the same standing further back. The
      // first framing with nothing in the way wins; failing that, the one with the least foliage in
      // its near frame (a lens with a tree right by it is never taken). The crane over the canopy is
      // the last resort.
      let best = HERO_BLOCKED;
      for (let m = 0; m < HERO_BACKS.length && best > 0; m++) {
        for (let i = 0; i < ups.length && best > 0; i++) {
          if (ups[i] > 5) continue;
          for (let j = 0; j < yaws.length && best > 0; j++) {
            const cost = this.heroCost(t.pos, base + yaws[j], off, ups[i], r * HERO_BACKS[m], desired, aim, tanHalfW);
            if (cost < best) {
              best = cost;
              this.heroYaw = yaws[j];
              this.heroUp = ups[i];
              this.heroBack = HERO_BACKS[m];
            }
          }
        }
      }
      // Nothing from where the shot wants to stand: any way round the wreck, before the crane.
      for (let m = 0; m < HERO_BACKS.length && best >= HERO_BLOCKED; m++) {
        for (let i = 0; i < ups.length && best >= HERO_BLOCKED; i++) {
          if (ups[i] > 5) continue;
          for (let j = 0; j < HERO_ROUND.length && best >= HERO_BLOCKED; j++) {
            const cost = this.heroCost(t.pos, base + HERO_ROUND[j], off, ups[i], r * HERO_BACKS[m], desired, aim, tanHalfW);
            if (cost < best) {
              best = cost;
              this.heroYaw = HERO_ROUND[j];
              this.heroUp = ups[i];
              this.heroBack = HERO_BACKS[m];
            }
          }
        }
      }
      // Walled in on every side: the highest straight shot, looking down onto the wreck.
      if (best >= HERO_BLOCKED) {
        this.heroYaw = 0;
        this.heroUp = ups[ups.length - 1];
        this.heroBack = 1;
      }
      this.heroPlace(t.pos, base + this.heroYaw, off, this.heroUp, r * this.heroBack, desired, aim);
      // (That last one looks down from over whatever it stands above, rock too.)
      if (best >= HERO_BLOCKED && this.surface) desired.y = Math.max(desired.y, this.surface(desired.x, desired.z) + ROCK_CLEAR);
    }
    const yaw = base + this.heroYaw;
    this.heroAz = yaw;
    const elev = Math.atan2(aim.y - desired.y, Math.hypot(aim.x - desired.x, aim.z - desired.z));
    // Wide: the wreck's middle sits just under half way down. On a steep pitch the low lens sits
    // well above it (behind is uphill), so the look down is capped: the wreck drops a little lower
    // instead and the whole sun disc stays in the sky above it, though never below two thirds of the
    // way down: from a raised fallback lens (over a bump, by the treeline, the crane over the forest)
    // the shot looks down at the wreck instead, or it sank to the bottom corner. Portrait: the middle
    // of the open band.
    // (Portrait: a touch below the band's middle, so the beanie and the dazed stars clear the top.)
    if (portrait) this.aimAt(lookAt, desired, yaw, elev, 1 - this.heroBand * BAND_AIM);
    else this.aimAt(lookAt, desired, yaw, elev, treeline ? -0.02 : -0.1, this.heroUp > 1.4 ? undefined : 0.37, -0.32);
  }

  /** The compass direction from the wreck to the nearest tree or rock within about 3 m of it (the
   *  thing it hit, most likely), or null. Asked once per hero pick. */
  private culprit(focus: Vector3): number | null {
    const blocked = this.blocked;
    if (!blocked) return null;
    for (const d of [1.1, 1.9, 2.8]) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        if (blocked(focus.x + Math.sin(a) * d, focus.z - Math.cos(a) * d, 0.5)) return a;
      }
    }
    return null;
  }

  /** How much a candidate hero framing has in its way: HERO_BLOCKED when it cannot see the wreck
   *  (snow in the sight line, a lens deep in the forest wall or a tree right by it), else one for
   *  each spot in its near frame where a tree or rock stands: on the sight line to the wreck, and in
   *  a fan a few metres out across the view, where a trunk fills half the frame with dark cone (or,
   *  dissolving, with flat grey polygons that read as clipping). 0 is a clear view. */
  private heroCost(focus: Vector3, yaw: number, off: number, up: number, r: number, desired: Vector3, aim: Vector3, tanHalfW: number): number {
    if (!this.heroPlace(focus, yaw, off, up, r, desired, aim, true)) return HERO_BLOCKED;
    const blocked = this.blocked;
    if (!blocked || up >= 5) return 0;
    let cost = 0;
    for (let k = 1; k <= 3; k++) {
      // Out by the lens a canopy covers the frame; by the wreck a trunk stands across the rider.
      const f = 0.25 * k + 0.05;
      if (blocked(desired.x + (aim.x - desired.x) * f, desired.z + (aim.z - desired.z) * f, k === 3 ? 0.9 : 1.7)) cost++;
    }
    // A trunk right in front of the wreck hides the rider whole (a forest crash framed with a pine
    // between the lens and the rider showed only the dazed stars): that costs the most.
    for (const f of [0.88, 0.95]) {
      if (blocked(desired.x + (aim.x - desired.x) * f, desired.z + (aim.z - desired.z) * f, 0.7)) cost += 3;
    }
    const spread = Math.atan(0.7 * tanHalfW);
    const d = Math.min(4, r * 0.75);
    for (let k = -1; k <= 1; k++) {
      if (blocked(desired.x + Math.sin(yaw + k * spread) * d, desired.z - Math.cos(yaw + k * spread) * d, 2.2)) cost++;
    }
    return cost;
  }

  /** Puts the hero camera (into `desired`) looking along compass `yaw`, `r` metres from the wreck
   *  and `up` metres above it, with the pair (the seated rider and the sled laid beside it, whose
   *  middle goes into `aim`) `off` left of centre; true when nothing but air lies between the lens
   *  and `aim` (and, `strict`, no prop stands right by the lens). A wall's rock counts: it is drawn
   *  past where the sim's ground stops, so the lens may stand neither in it nor behind it. */
  private heroPlace(focus: Vector3, yaw: number, off: number, up: number, r: number, desired: Vector3, aim: Vector3, strict = false): boolean {
    const fx = Math.sin(yaw);
    const fz = -Math.cos(yaw);
    const sr = WRECK_SLED.right * WRECK_SLED.side * 0.5;
    const sa = WRECK_SLED.away * 0.5;
    aim.set(focus.x - fz * sr + fx * sa, focus.y + (this.aspect < 1 ? 0.5 : 0.4), focus.z + fx * sr + fz * sa);
    const toward = yaw - off;
    desired.set(aim.x - Math.sin(toward) * r, focus.y + up, aim.z + Math.cos(toward) * r);
    if (!this.ground) return true;
    // A portrait shot sits low on its own patch of snow, downhill of the wreck, looking back up at it
    // at about seat height: low enough that the rider's head and shoulders stand above the slope's
    // vanishing line, against the sky, high enough to see the face over the legs (lying on the snow
    // it saw two boot soles in the lens).
    if (this.aspect < 1) desired.y = this.ground(desired.x, desired.z) + 0.5 + up * 0.3;
    desired.y = Math.max(desired.y, this.ground(desired.x, desired.z) + (this.aspect < 1 ? 0.3 : 0.35));
    if (this.inRock(desired.x, desired.y, desired.z)) return false;
    // Below the canopy, a lens inside the forest wall sees only the trunks around it.
    const cor = up < 5 ? this.corridor?.(desired.z) : null;
    if (cor && Math.abs(desired.x - cor.x) - cor.hw > TREELINE) return false;
    // While picking, no tree or rock within a few metres of the lens either.
    if (strict && up < 5 && this.blocked?.(desired.x, desired.z, 3.8)) return false;
    // The snow must clear the sight lines to the pair's middle and to the rider's chest, with a
    // margin: a low lens over a rise saw only the dazed stars above a rider hidden behind the snow.
    const cy = focus.y + 0.45;
    for (let k = 1; k < 12; k++) {
      const f = k / 12;
      const x = desired.x + (aim.x - desired.x) * f;
      const z = desired.z + (aim.z - desired.z) * f;
      if (this.ground(x, z) + 0.15 > desired.y + (aim.y - desired.y) * f) return false;
      const rx = desired.x + (focus.x - desired.x) * f;
      const rz = desired.z + (focus.z - desired.z) * f;
      if (this.ground(rx, rz) + 0.15 > desired.y + (cy - desired.y) * f) return false;
    }
    return !this.rockBetween(desired.x, desired.y, desired.z, aim.x, aim.y, aim.z) && !this.rockBetween(desired.x, desired.y, desired.z, focus.x, cy, focus.z);
  }

  /** Phone title (contract C5): the logo owns the top fifth of a tall screen and the Ride button
   *  the bottom, so the hero gets the band from 45 to 60% of the height. The camera sits low behind
   *  it and looks down the course, turned toward the low sun, so the sun and the layered ridges hang
   *  in the sky above the rider and the lit snow and its long shadow fill the foreground. A ghost
   *  racing alongside shares the shot: the hero shifts to the other side to make room for it. */
  private phoneTitle(t: CamTarget, desired: Vector3, lookAt: Vector3, dt: number, tanHalfW: number, travelAz: number): void {
    const L = this.titleLens.phone;
    let yaw = travelAz;
    if (L.sweep !== null) {
      // A composed mountain: the lens rests where its shot puts it (keyart.ts).
      yaw = travelAz + L.sweep;
    } else if (this.sun) {
      // The sun just right of centre, under the tagline; never so far round that the course leaves the frame.
      const want = azimuth(this.sun.x, this.sun.z) - Math.atan(0.3 * tanHalfW);
      yaw = travelAz + MathUtils.clamp(wrapAngle(want - travelAz), -0.4, 0.4);
    }
    yaw += Math.sin(this.orbitAngle) * (this.feel.reduced ? 0 : L.drift);
    // Close and low: the hero and the ghost beside it stand larger in their band, and the lit snow and
    // the hero's groove fill the band down to the tagline (from 1.15 m up it was a fog gradient).
    const r = L.r;
    let heroX = L.hero[0];
    let near = Infinity;
    for (let i = 0; i < this.crowdN; i++) {
      const mx = this.crowd[i].x - t.pos.x;
      const mz = this.crowd[i].z - t.pos.z;
      const along = mx * Math.sin(yaw) - mz * Math.cos(yaw);
      const lat = mx * Math.cos(yaw) + mz * Math.sin(yaw);
      // Only a ghost roughly abreast fits: one further back sits behind the hero's sled from here.
      if (along < -0.8 || along > 8 || Math.abs(lat) > 4.5 || mx * mx + mz * mz > near) continue;
      near = mx * mx + mz * mz;
      heroX = lat > 0 ? -0.32 : 0.32;
    }
    // Shift across gently when the ghost alongside changes sides.
    this.heroXS = this.initialized ? this.heroXS + (heroX - this.heroXS) * (1 - Math.exp(-dt * 1.5)) : heroX;
    const toward = yaw + Math.atan(this.heroXS * tanHalfW);
    desired.set(t.pos.x - Math.sin(toward) * r, t.pos.y + L.up, t.pos.z + Math.cos(toward) * r);
    // Behind the hero is uphill: keep a little air under the lens, low enough that the slope
    // ahead and the hero's shadow fill the foreground.
    if (this.ground) desired.y = Math.max(desired.y, this.ground(desired.x, desired.z) + 0.5);
    // The hero's middle at about 43% of the height: round 7 gave the foot of the screen one more row (The
    // Twelve), so the cards start at half height and the open band is from the place line down to them.
    // (A shot that lifts its look sets the hero a little lower in the band, so its landmark clears the logo.)
    this.aimAt(lookAt, desired, yaw, Math.atan2(t.pos.y + 0.5 - desired.y, r), 0.14 - (L.lift - 0.5) * 0.1);
  }

  /** Desktop title hero shot: a slow sweep behind and beside the lead rider, looking down the
   *  course into the low sun so riders read as silhouettes against the sky, close enough that the
   *  rider is the hero of the frame rather than a figure in the distance. The logo owns the left
   *  of the screen, so a ghost sharing the shot must land right of the hero: the sweep leans to
   *  whichever side puts it there. */
  private desktopTitle(t: CamTarget, desired: Vector3, lookAt: Vector3, dt: number, tanHalfW: number, travelAz: number): void {
    const side = this.tmp3.set(-this.dirS.z, 0, this.dirS.x);
    // The crane (the camera and motion round): the attract loop opens on a wide establishing shot
    // high over the course, the low sun, the panorama and the valley laid out beyond the hero, then
    // cranes down over about eight seconds into the close hero shot, holds it, and rises again. Under
    // reduced motion it stays on the hero shot.
    const ph = (this.titleT / TITLE_CYCLE) * Math.PI * 2;
    const craneT = this.feel.reduced ? 0 : smooth01((0.5 + 0.5 * Math.cos(ph) - 0.45) / 0.45);
    this.craneK = this.initialized ? this.craneK + (craneT - this.craneK) * (1 - Math.exp(-dt * 1.2)) : craneT;
    const L = this.titleLens.desk;
    const crane = this.craneK * L.crane;
    // Far enough back (and low) that the hero and its streaming scarf stand against the open sky
    // right of the menu cards, with the ghost racing it in the same shot at about two thirds of its
    // size: at 3.2 m the hero filled the frame behind the cards and the ghost read as a bystander.
    const r = L.r + crane * 6.5;
    // Seen from sweep s the hero lies s radians left of the course, so the sweep rocks about the one
    // that puts the low sun a little right of the hero: the bloomed disc and the paling ridges hang
    // in the open sky over its shoulder (the frame ART.md section 11 asks for), not behind the
    // menu column and its scrim on the left. With the sun behind, the sweep opens on the hero's
    // left, where the field (which starts behind it) shows on the right.
    const sunRel = this.sun ? wrapAngle(azimuth(this.sun.x, this.sun.z) - travelAz) : Math.PI;
    // A composed mountain rests its sweep where its shot puts it (keyart.ts) and drifts a little either
    // side; it still steps aside for a ghost that would sit in the logo's corner, but not far.
    const composed = L.sweep !== null;
    const sway = this.feel.reduced ? 0 : Math.sin(this.orbitAngle);
    const natural = L.sweep !== null ? L.sweep + sway * L.drift : Math.abs(sunRel) < 1.2 ? MathUtils.clamp(0.25 - sunRel + Math.sin(this.orbitAngle) * 0.2, -1.1, 1.1) : -Math.sin(this.orbitAngle) * 0.9;
    let target = natural;
    if (this.crowdN > 0) {
      let best = Infinity;
      const reach = composed ? 3 : 8;
      for (let k = -reach; k <= reach; k++) {
        const s = MathUtils.clamp(natural + k * 0.15, -1.15, 1.15);
        let cost = Math.abs(k);
        for (let i = 0; i < this.crowdN; i++) cost += this.logoClash(t.pos, this.crowd[i], s, r, side, tanHalfW) * 100;
        if (t.mate && t.mate.distanceToSquared(t.pos) < 64) cost += this.mateCost(t.pos, t.mate, s, r, side);
        if (cost < best) {
          best = cost;
          target = s;
        }
      }
    }
    this.sweepS = this.initialized ? this.sweepS + (target - this.sweepS) * (1 - Math.exp(-dt * 0.9)) : target;
    const sweep = this.sweepS;
    desired
      .copy(t.pos)
      .addScaledVector(this.dirS, -Math.cos(sweep) * r)
      .addScaledVector(side, Math.sin(sweep) * r);
    desired.y = t.pos.y + L.up + crane * 4.4 + Math.sin(this.orbitAngle * 0.7) * 0.15;
    // Behind the hero is uphill: on a steep pitch that height alone would sink into the slope.
    if (this.ground) desired.y = Math.max(desired.y, this.ground(desired.x, desired.z) + 0.85);
    // The crane looks far down the course at about the hero's height, so the horizon, the ridges and
    // the low sun stand over the slope falling away below.
    lookAt.copy(t.pos).addScaledVector(this.dirS, L.ahead + crane * 40);
    lookAt.y += L.lift + crane * 0.5;
    // As the sweep swings, the hero drifts sideways in the frame. Turn just enough to keep it
    // between about 57 and 63% of the width: clear of the menu column on the left (the logo, and
    // for a returning player the mountain cards beside Ride, out to about 38%), its scarf included.
    const fx = lookAt.x - desired.x;
    const fz = lookAt.z - desired.z;
    const fl = Math.hypot(fx, fz) || 1;
    const hx = t.pos.x - desired.x;
    const hz = t.pos.z - desired.z;
    const heroAng = Math.atan2((hz * fx - hx * fz) / fl, (hx * fx + hz * fz) / fl);
    const turn = heroAng - MathUtils.clamp(heroAng, Math.atan(L.hero[0] * tanHalfW), Math.atan(L.hero[1] * tanHalfW));
    if (turn !== 0) {
      const c = Math.cos(turn);
      const s = Math.sin(turn);
      lookAt.x = desired.x + fx * c - fz * s;
      lookAt.z = desired.z + fz * c + fx * s;
    }
  }

  /** How far, from the title camera at sweep `s`, the ghost racing the hero is from reading as its
   *  rival: nearly the hero's size on screen (level with it, 2 to 3 m off its shoulder) and to its
   *  right. Seen from straight behind, a ghost a few metres ahead was a third of the hero's size and
   *  read as a bystander. In sweep steps (each step of the sweep costs 1). */
  private mateCost(hero: Vector3, m: Vector3, s: number, r: number, side: Vector3): number {
    const cx = hero.x - this.dirS.x * Math.cos(s) * r + side.x * Math.sin(s) * r;
    const cz = hero.z - this.dirS.z * Math.cos(s) * r + side.z * Math.sin(s) * r;
    let fx = hero.x + this.dirS.x * 5 - cx;
    let fz = hero.z + this.dirS.z * 5 - cz;
    const fl = Math.hypot(fx, fz) || 1;
    fx /= fl;
    fz /= fl;
    const dh = (hero.x - cx) * fx + (hero.z - cz) * fz;
    const dm = (m.x - cx) * fx + (m.z - cz) * fz;
    if (dm < 1) return 6;
    const right = ((m.x - cx) * -fz + (m.z - cz) * fx) / dm - ((hero.x - cx) * -fz + (hero.z - cz) * fx) / Math.max(dh, 0.5);
    return Math.min(6, Math.abs(dh / dm - 0.92) * 18) + (right < 0 ? 2 : 0);
  }

  /** About 1 when, from the title camera at sweep `s`, ghost `m` would sit in the logo's corner
   *  (the left 35% of the width), a little when it is merely left of the hero, else 0. Turning to
   *  hold the hero in place is left out: it only ever moves both of them right. */
  private logoClash(hero: Vector3, m: Vector3, s: number, r: number, side: Vector3, tanHalfW: number): number {
    const cx = hero.x - this.dirS.x * Math.cos(s) * r + side.x * Math.sin(s) * r;
    const cz = hero.z - this.dirS.z * Math.cos(s) * r + side.z * Math.sin(s) * r;
    // View axis toward the look point 5 m down the course.
    let fx = hero.x + this.dirS.x * 5 - cx;
    let fz = hero.z + this.dirS.z * 5 - cz;
    const fl = Math.hypot(fx, fz) || 1;
    fx /= fl;
    fz /= fl;
    const screenX = (x: number, z: number): number => {
      const ax = x - cx;
      const az = z - cz;
      const fwd = ax * fx + az * fz;
      return fwd < 0.5 ? NaN : (ax * -fz + az * fx) / fwd / tanHalfW;
    };
    const mx = screenX(m.x, m.z);
    if (Number.isNaN(mx)) return 0;
    // Right of the hero is better still (toward the sun and the open slope), but only a mild preference.
    return (mx < -0.3 ? 1 : 0) + (mx < screenX(hero.x, hero.z) ? 0.04 : 0);
  }
}

// ------------------------------------------------------------------ photo mode (round 8, the photo lane)
//
// Photo mode holds the run and frees the lens (World.lens, as the reel's lenses take it): the lens turns round a point
// on the rider's chest, carried up to PHOTO_REACH.pan metres off it, from PHOTO_REACH.near to PHOTO_REACH.far metres
// out, and never stands in the snow, a rock or a tree: its arm stops short of a rock or a trunk, and it rides up over
// the snow. Everything the controls set eases on the page's own clock (the run's is held at a standstill), and lands at
// once under reduced motion. It writes the cine state as a still camera: no letterbox, no motion blur, depth of field
// only when the player asks for it (High and Ultra draw it).

/** Photo mode's reach: how near and far the lens may stand (m), how far its pivot may be carried off the rider (m),
 *  how low and high it may look from (radians over the level), the lens's width (degrees) and the most it tilts. */
export const PHOTO_REACH = { near: 1.3, far: 32, pan: 12, pitchLo: -0.3, pitchHi: 1.45, fovLo: 16, fovHi: 90, roll: 0.35 } as const;
/** The lens keeps this far over the snow and off a rock's face (m). */
const PHOTO_CLEAR = 0.45;
/** A tree's trunk, as the lens's arm meets it: its reach round a trunk and the height a crown stands to (m). */
const PHOTO_TREE_R = 0.9;
const PHOTO_TREE_H = 11;
/** The arm is tested at this spacing (m), and stops this far short of what it meets. */
const PHOTO_STEP = 0.35;
const PHOTO_SHORT = 0.25;
/** How fast the lens follows the controls (1/s). */
const PHOTO_EASE = 14;
/** The pivot sits this far over the rider's feet (m): the chest. */
const PHOTO_CHEST = 0.9;

const pUp = new Vector3(0, 1, 0);
const pDir = new Vector3();
const pPivot = new Vector3();

const clampN = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

export class PhotoRig {
  /** What the controls set. */
  yaw = 0;
  pitch = 0.2;
  dist = 6;
  fov = 50;
  roll = 0;
  readonly pan = new Vector3();
  /** Depth of field on the rider (drawn on High and Ultra). */
  focus = false;
  reduced = false;
  /** The arm's length as drawn, after it was kept clear of rock and trees. */
  arm = 0;
  /** What the lens draws, eased toward the controls. */
  private readonly d = { yaw: 0, pitch: 0.2, dist: 6, fov: 50, roll: 0 };
  private readonly dPan = new Vector3();
  private readonly home = { yaw: 0, pitch: 0.2, dist: 6, fov: 50 };
  private started = false;
  private last = 0;
  /** The rider's feet as the run holds them (three.js space). */
  private readonly feet = new Vector3();

  constructor(private readonly chase: Pick<ChaseCamera, 'ground' | 'surface' | 'blocked'>) {}

  /** Starts from where the lens stands now, so photo mode opens on the frame the player paused on: never a cut and
   *  never a swoop. */
  begin(camera: PerspectiveCamera, focus: Vector3): void {
    this.feet.copy(focus);
    pPivot.copy(focus).addScaledVector(pUp, PHOTO_CHEST);
    pDir.copy(camera.position).sub(pPivot);
    const len = pDir.length() || 1;
    this.dist = clampN(len, PHOTO_REACH.near, PHOTO_REACH.far);
    this.yaw = Math.atan2(pDir.x, pDir.z);
    this.pitch = clampN(Math.asin(clampN(pDir.y / len, -1, 1)), PHOTO_REACH.pitchLo, PHOTO_REACH.pitchHi);
    this.fov = clampN(camera.fov, PHOTO_REACH.fovLo, PHOTO_REACH.fovHi);
    this.roll = 0;
    this.pan.set(0, 0, 0);
    this.focus = false;
    Object.assign(this.home, { yaw: this.yaw, pitch: this.pitch, dist: this.dist, fov: this.fov });
    Object.assign(this.d, { yaw: this.yaw, pitch: this.pitch, dist: this.dist, fov: this.fov, roll: 0 });
    this.dPan.set(0, 0, 0);
    this.started = false;
  }

  /** Back to the frame photo mode opened on. */
  reset(): void {
    this.yaw = this.home.yaw;
    this.pitch = this.home.pitch;
    this.dist = this.home.dist;
    this.fov = this.home.fov;
    this.roll = 0;
    this.pan.set(0, 0, 0);
  }

  /** Turns the lens round the pivot (radians across, radians up). */
  orbit(across: number, up: number): void {
    if (!Number.isFinite(across) || !Number.isFinite(up)) return;
    this.yaw += across;
    this.pitch = clampN(this.pitch + up, PHOTO_REACH.pitchLo, PHOTO_REACH.pitchHi);
  }

  /** Moves the lens in or out by a factor of its distance (under 1 is in). */
  dolly(k: number): void {
    if (Number.isFinite(k) && k > 0) this.dist = clampN(this.dist * k, PHOTO_REACH.near, PHOTO_REACH.far);
  }

  /** Carries the pivot across the frame and up it, in shares of the lens's distance (1 moves it about as far as the
   *  lens stands). It stays within PHOTO_REACH.pan of the rider, over the snow, and out of a rock or a tree. */
  move(right: number, up: number): void {
    if (!Number.isFinite(right) || !Number.isFinite(up)) return;
    const s = Math.max(1.5, this.dist);
    let x = this.pan.x + Math.cos(this.yaw) * right * s;
    let y = this.pan.y + up * s;
    let z = this.pan.z - Math.sin(this.yaw) * right * s;
    const len = Math.hypot(x, y, z);
    if (len > PHOTO_REACH.pan) {
      const k = PHOTO_REACH.pan / len;
      x *= k;
      y *= k;
      z *= k;
    }
    const px = this.feet.x + x;
    const pz = this.feet.z + z;
    const g = this.chase.ground ? this.chase.ground(px, pz) : -Infinity;
    // (The pivot never sinks under the snow: it rides along its top.)
    y = Math.max(y, g + PHOTO_CLEAR - this.feet.y - PHOTO_CHEST);
    if (this.solid(px, this.feet.y + PHOTO_CHEST + y, pz)) return;
    this.pan.set(x, y, z);
  }

  setFov(deg: number): void {
    if (Number.isFinite(deg)) this.fov = clampN(deg, PHOTO_REACH.fovLo, PHOTO_REACH.fovHi);
  }

  setRoll(rad: number): void {
    if (Number.isFinite(rad)) this.roll = clampN(rad, -PHOTO_REACH.roll, PHOTO_REACH.roll);
  }

  /** A lens standing at (x, y, z) would be in a rock or a tree. */
  solid(x: number, y: number, z: number): boolean {
    const c = this.chase;
    if (!c.ground) return false;
    const g = c.ground(x, z);
    const top = c.surface ? c.surface(x, z) : g;
    if (top - g > 0.02 && y < top + PHOTO_CLEAR) return true;
    return y - g < PHOTO_TREE_H && c.blocked !== null && c.blocked(x, z, PHOTO_TREE_R);
  }

  /** How far out from `p` along `dir` the lens can stand, up to `len`: short of the first rock or tree. */
  reach(p: Vector3, dir: Vector3, len: number): number {
    for (let t = PHOTO_STEP; t < len + PHOTO_STEP; t += PHOTO_STEP) {
      const u = Math.min(t, len);
      if (this.solid(p.x + dir.x * u, p.y + dir.y * u, p.z + dir.z * u)) return Math.max(PHOTO_REACH.near * 0.5, u - PHOTO_SHORT);
    }
    return len;
  }

  /** World.lens while photo mode is open. */
  frame = (camera: PerspectiveCamera, focus: Vector3): void => {
    const now = performance.now();
    const dt = this.started ? Math.min(0.1, Math.max(0, (now - this.last) / 1000)) : 0;
    this.last = now;
    const k = this.reduced || !this.started ? 1 : 1 - Math.exp(-dt * PHOTO_EASE);
    this.started = true;
    const d = this.d;
    let dy = this.yaw - d.yaw;
    dy -= Math.round(dy / (Math.PI * 2)) * Math.PI * 2;
    d.yaw += dy * k;
    d.pitch += (this.pitch - d.pitch) * k;
    d.dist += (this.dist - d.dist) * k;
    d.fov += (this.fov - d.fov) * k;
    d.roll += (this.roll - d.roll) * k;
    this.dPan.lerp(this.pan, k);
    this.feet.copy(focus);
    pPivot.copy(focus).addScaledVector(pUp, PHOTO_CHEST).add(this.dPan);
    const cp = Math.cos(d.pitch);
    pDir.set(Math.sin(d.yaw) * cp, Math.sin(d.pitch), Math.cos(d.yaw) * cp);
    this.arm = this.reach(pPivot, pDir, d.dist);
    camera.position.copy(pPivot).addScaledVector(pDir, this.arm);
    // Over the snow, never in it: the lens rides up the slope it would have gone under.
    const g = this.chase.ground ? this.chase.ground(camera.position.x, camera.position.z) : -Infinity;
    if (camera.position.y < g + PHOTO_CLEAR) camera.position.y = g + PHOTO_CLEAR;
    camera.up.copy(pUp);
    camera.lookAt(pPivot);
    camera.rotateZ(d.roll);
    camera.fov = d.fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    cine.letterbox = 0;
    cine.motionBlur = 0;
    cine.edge = 1;
    cine.slow = 1;
    cine.dof = this.focus ? 0.75 : 0;
    cine.focus = camera.position.distanceTo(pPivot);
  };
}
