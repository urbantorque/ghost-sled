// Round 12, milestone 0, the s0 lane: lab-only changes to a run's set pieces, to see what each does to the odds
// (s0-odds.ts --tune). A change replaces the sim's plays, before its first step, with copies whose numbers are changed
// (moments.ts MomentPlay; the ring line's sky gates with them). Nothing in src changes, no record is made, and no Sim the
// game makes is touched: the plays moments.ts caches are copied, never written. Milestone 4 (S1) carries what is chosen
// into moments.ts's variants, inside the sim's window.
//
// A tune is keyed by a piece's key ('seracgate') or its key and variant ('seracgate:far'); the variant's entry is laid
// over the piece's. Each field is the MomentPlay number of the same name, except:
//   gateHw    every gate's (and the beam's marks') half-width, m
//   ringR     every ring's radius, m
//   bellH     every bell's height over the snow (shatter), m
//   targetHw  every target's reach across (bells, bend bells, stacks' gaps, washing lines), m
//   farBy     the far line moved, m (+ further, - nearer)
//   flameBy   the flame's life scaled
//   carLead, carPace   every car's lead and pace (a chase)
//   needBy    the need scaled and rounded (follow: metres in the wake; kindle: lamps)
//   firstHw   the first mark's half-width alone (a beam's first mark, the stacks' first gap), m
//   share     the collapse's fall at this share of the sled's speed onto the span (moments.ts COLLAPSE_SHARE, 0.86):
//             a constant no play holds, so it is laid on as the play's floor (fallPace takes the faster), set from the
//             sled's speed 2 m before the span on this lab sim's own step

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export interface PieceTune {
  pace?: number;
  lead?: number;
  v0?: number;
  need?: number;
  each?: number;
  speed?: number;
  half?: number;
  flips?: number;
  hit?: number;
  farBy?: number;
  gateHw?: number;
  ringR?: number;
  bellH?: number;
  targetHw?: number;
  flameBy?: number;
  carLead?: number;
  carPace?: number;
  needBy?: number;
  firstHw?: number;
  share?: number;
}
export type Tune = Readonly<Record<string, PieceTune>>;

/** The changes tried (notes/r12-s0.md section 5), by name. */
export const TUNES: Record<string, Tune> = {
  // Round 12, the first try: the six won by nearly every pilot and the bot alike made harder, the four the bot and the
  // pool's riders almost never win made easier. Each number is today's moved one step, to see which way and how far a
  // step moves the odds.
  s1: {
    // The fall starts 8 m behind the sled, not 18, and runs at 33 m/s at the least, not 30.
    seracgate: { lead: 8, pace: 33 },
    // Each car 2 m/s quicker (near 36.5, a long start 33.5, the pair's first 36).
    'crevasse:near': { carPace: 36.5 },
    'crevasse:far': { carPace: 33.5 },
    'crevasse:pair': { carPace: 36 },
    // The ore train 1 m/s quicker in each variant (36 + the variant's own).
    'cindergate:even': { pace: 37 },
    'cindergate:early': { pace: 34.8 },
    'cindergate:late': { pace: 38.2 },
    // A tenth less flame.
    firstflame: { flameBy: 0.9 },
    // The split 3% quicker.
    labyrinth: { needBy: 0.97 },
    // The beam's marks 0.8 m wider each side (3.0, and the narrow beam 2.6).
    lighthouse: { gateHw: 3.0 },
    'lighthouse:narrow': { gateHw: 2.6 },
    // The stacks' gaps 0.6 m wider each side (2.4).
    seastacks: { targetHw: 2.4 },
    // A roof fewer.
    'roofrun:five': { need: 4 },
    'roofrun:stomped': { need: 4 },
    'roofrun:six': { need: 5 },
    // Market Day's four awnings, three.
    'marketday:four': { need: 3 },
  },
  // The second step, from s1's figures (notes/r12-s0.md section 5): the steps that did too little taken further, the
  // ones that overshot taken back halfway. The fall's floor is what bites (it runs at 0.86 of the sled's speed onto the
  // span, or this, whichever is faster), so it is raised to a sled's own speed there.
  // The third, on Frostfang alone: the span's fall at 0.95 of the sled's speed (s1 and s2 showed the floor never
  // bites), and the cars between s1's step and s2's.
  s3: {
    seracgate: { share: 0.95 },
    'crevasse:near': { carPace: 37.25 },
    'crevasse:far': { carPace: 34.25 },
    'crevasse:pair': { carPace: 36.75 },
  },
  // Round 12, f2 (notes/r12-f2.md): one step past S1 inside the window, for the two S1 pieces still out of the band on
  // both stand-ins: the span's fall at the sled's own speed, and the flame a further 5% shorter (w2 two steps). Ridden
  // with --window on top of S1 as it then stood (share 0.95, flame 0.9); S1 has held w1 since, so ridden now they would
  // count it twice.
  w1: {
    seracgate: { share: 1.0 },
    firstflame: { flameBy: 0.95 },
  },
  w2: {
    seracgate: { share: 1.05 },
    firstflame: { flameBy: 0.9 },
  },
  // Round 12, f3 (notes/r12-f3.md, "The Serac at 85%"): half a step past S1 as it stands (share 1), for the Serac's
  // first try alone. A tune's share is the span's fall at that share of the sled's speed, over S1's.
  w15: {
    seracgate: { share: 1.025 },
  },
  s2: {
    seracgate: { lead: 6, pace: 37 },
    'crevasse:near': { carPace: 38 },
    'crevasse:far': { carPace: 35 },
    'crevasse:pair': { carPace: 37.5 },
    'cindergate:even': { pace: 37 },
    'cindergate:early': { pace: 34.3 },
    'cindergate:late': { pace: 38.2 },
    firstflame: { flameBy: 0.9 },
    labyrinth: { needBy: 0.94 },
    // (The first try loses the Lighthouse on its first mark in 51 of 52 losses, and the Sea Stacks on their first gap
    // in most: the first mark comes a second or two after the card. Only it is widened.)
    lighthouse: { firstHw: 3.0 },
    'lighthouse:narrow': { firstHw: 2.6 },
    seastacks: { firstHw: 2.6 },
    'marketday:four': { need: 3 },
  },
};

/** Lays the tunes over a fresh sim's plays (before its first step). */
export function applyTune(sim: Any, tunes: readonly (Tune | undefined)[]): void {
  const plays = (sim.plays as Any[]).map((p) => {
    const t: PieceTune = {};
    for (const tune of tunes) if (tune) Object.assign(t, tune[p.key] ?? {}, tune[`${p.key}:${p.variantKey}`] ?? {});
    if (Object.keys(t).length === 0) return p;
    const q = { ...p };
    for (const k of ['pace', 'lead', 'v0', 'need', 'each', 'speed', 'half', 'flips', 'hit'] as const) if (t[k] !== undefined) q[k] = t[k];
    if (t.farBy !== undefined) q.far = p.far + t.farBy;
    if (t.gateHw !== undefined) q.gates = p.gates.map((g: Any) => ({ ...g, hw: t.gateHw }));
    if (t.ringR !== undefined) q.rings = p.rings.map((r: Any) => ({ ...r, r: t.ringR }));
    if (t.bellH !== undefined) q.targets = q.targets.map((b: Any) => ({ ...b, h: t.bellH }));
    if (t.targetHw !== undefined) q.targets = q.targets.map((b: Any) => ({ ...b, hw: t.targetHw }));
    if (t.flameBy !== undefined) q.flameTicks = Math.round(p.flameTicks * t.flameBy);
    if (t.carLead !== undefined || t.carPace !== undefined) {
      q.cars = p.cars.map((c: Any, i: number) => ({ lead: (t.carLead ?? p.cars[0].lead) + (c.lead - p.cars[0].lead), pace: (t.carPace ?? p.cars[0].pace) + (c.pace - p.cars[0].pace) + 0 * i }));
      q.pace = q.cars[0].pace;
      q.lead = q.cars[0].lead;
    }
    if (t.needBy !== undefined) q.need = Math.max(1, Math.round(p.need * t.needBy));
    if (t.firstHw !== undefined && q.gates.length) q.gates = q.gates.map((g: Any, i: number) => (i === 0 ? { ...g, hw: t.firstHw } : g));
    if (t.firstHw !== undefined && q.targets.length) q.targets = q.targets.map((b: Any, i: number) => (i === 0 ? { ...b, hw: t.firstHw } : b));
    return q;
  });
  sim.plays = plays;
  // (The collapse's share: the play's floor set from the sled's speed just before the span, on this sim alone.)
  const shared = plays.filter((p) => p.verb === 'collapse').map((p) => ({ p, share: tunes.reduce((a, t) => t?.[p.key]?.share ?? t?.[`${p.key}:${p.variantKey}`]?.share ?? a, 0) })).filter((x) => x.share > 0);
  if (shared.length) {
    const step = sim.step.bind(sim);
    sim.step = (input: number) => {
      for (const x of shared) if (sim.s.z < x.p.z0 && sim.s.z >= x.p.z0 - 2) x.p.pace = Math.max(x.p.pace, x.share * sim.s.speed);
      step(input);
    };
  }
  // The ring lines' sky gates are the plays' rings: the changed ones in their place (the same ids and z).
  const rings = new Map<number, Any>();
  for (const p of plays) for (const r of p.rings) rings.set(r.id, r);
  const sky = (sim.skyGates as Any[]).map((g) => (g.moment !== undefined && rings.has(g.id) ? rings.get(g.id) : g));
  sim.skyGates = sky;
  sim.gates = sky;
}
