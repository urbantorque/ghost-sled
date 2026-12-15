// Round 12, the m2b lane: the trace pages of scripts/r12/m2b-sends.js, by set (notes/r12-m2b.md, "The buffers sent each
// frame"). Prints a jobs file for f4-pages.sh: one page a line, `<name> scripts/r12/m2b-sends.js <cfg JSON>`.
//   node scripts/r12/m2b-sets.cjs <set> <base URL>
// Every page: Low (reached), 1280x720, 1x, the sled held still at each hold, the states taken ABBA, 8 frames each.
// A state's code sets F.noUpload, the prefixes of the buffers not sent while it holds (m2b-sends.js names them).
const [set, base] = process.argv.slice(2);
if (!set || !base) {
  console.error('usage: m2b-sets.cjs <set> <base URL>');
  process.exit(1);
}
const st = (name, keys) => ({ name, code: keys ? `F.noUpload = ${JSON.stringify(keys)}` : 'F.noUpload = null' });
// The senders the census found sending in every frame at Low (or most), by the world's own names.
const ALL = ['rider.scarf', 'ghosts.batch', 'particles.', 'trailForms.', 'ghosts.trails', 'ghosts.wisp', 'ghosts.shadow', 'ghosts.aura', 'marquee.kit', 'lamplit.', 'lantern.'];
const page = (name, cfg) => `${name} scripts/r12/m2b-sends.js ${JSON.stringify({ name, base, path: 'b/', mode: 'trace', ...cfg })}`;
// (The current lamplit line's first lamp, less 20 m: the line shown, its lamps waiting.)
const LINE = 'g.run.sim.mx && g.run.sim.mx.lines[g.run.sim.mx.lineAt] ? g.run.sim.mx.lines[g.run.sim.mx.lineAt].lamps[0].z - 20 : 600';
// (The avalanche held chasing 20 m behind the held sled: phase 2, so the wall, its flank and its slabs are drawn.)
const CHASE = 'const a = g.run.sim.dyn.avalanche; a.phase = 2; a.z = g.run.sim.s.z - 20; a.speed = 30;';
const sets = {
  // The every-frame senders, each held alone and all together, on Pinecrest where the census found them.
  always: [
    page('always-m0', {
      m: 0,
      from: 560,
      holds: [600, 1000],
      holdMs: 45000,
      states: [st('sent'), st('scarf', ['rider.scarf']), st('labels', ['ghosts.batch']), st('particles', ['particles.']), st('ribbons', ['trailForms.']), st('gtrails', ['ghosts.trails']), st('all', ALL)],
    }),
  ],
  // The controls (the first always page read every single sender at about -1.3 ms and all of them at -1.8): a state that
  // holds nothing (F.noUpload set, matching no buffer: the census off, nothing put back), a second sent state in the
  // middle of the round, and one tiny sender (the ghosts' trails, a few dozen bytes), with every frame kept (raw).
  control: [
    page('control-m0', {
      m: 0,
      holds: [600],
      holdMs: 45000,
      raw: true,
      states: [st('sent'), st('none', ['zz-no-buffer']), st('sent2'), st('gtrails', ['ghosts.trails']), st('all', ALL)],
    }),
  ],
  // Each sender alone: every other per-frame sender held, this one sent, against all held (its own cost, with nothing
  // else sent beside it); and the rest of the census's senders held one at a time (the glow layer, sent whole while it is
  // empty; the powder; the ghosts' wisps, shadows and halos; the moment kit at 600 m; the lamplit line at 1000 m).
  only: [
    page('only-m0', {
      m: 0,
      holds: [600, 1000],
      holdMs: 45000,
      states: [st('all', ALL), ...['rider.scarf', 'ghosts.batch', 'particles.', 'trailForms.', 'ghosts.trails'].map((k) => st('only ' + k, ALL.filter((x) => x !== k))), st('sent')],
    }),
    page('singles-m0', {
      m: 0,
      holds: [600, 1000],
      holdMs: 45000,
      states: [st('sent'), st('glow', ['particles.glow']), st('powder', ['particles.powder']), st('wisps', ['ghosts.wisp', 'ghosts.shadow', 'ghosts.aura']), st('kit', ['marquee.kit']), st('lamplit', ['lamplit.']), st('all', ALL)],
    }),
  ],
  // The regime (the control's frames split by the state before them: a state holding one sender read as the sent one
  // after a sent state and as the all-held one after it, 8 frames each). Here 3 s a state, in a plain order, so one
  // hold-one state always follows the sent state and its twin always follows all held: does each settle where it starts?
  regime: [
    page('regime-gtrails-m0', { m: 0, holds: [600], holdMs: 75000, period: 180, skip: 0, abba: false, raw: true, states: [st('sent'), st('gtrails', ['ghosts.trails']), st('all', ALL), st('gtrails after all', ['ghosts.trails'])] }),
    page('regime-glow-m0', { m: 0, holds: [600], holdMs: 75000, period: 180, skip: 0, abba: false, raw: true, states: [st('sent'), st('glow', ['particles.glow']), st('all', ALL), st('glow after all', ['particles.glow'])] }),
    page('regime-scarf-m0', { m: 0, holds: [600], holdMs: 75000, period: 180, skip: 0, abba: false, raw: true, states: [st('sent'), st('scarf', ['rider.scarf']), st('all', ALL), st('scarf after all', ['rider.scarf'])] }),
  ],
  // The instanced senders (the moment kit's glows and decals at 600 m, the lamplit line's lamps): the same 3 s blocks; and
  // each sender sent alone after all held, an all-held block between each (so each starts from the same place).
  regime2: [
    page('regime-kit-m0', { m: 0, holds: [600], holdMs: 75000, period: 180, skip: 0, abba: false, raw: true, states: [st('sent'), st('kit', ['marquee.kit']), st('all', ALL), st('kit after all', ['marquee.kit'])] }),
    page('regime-lamplit-m0', { m: 0, holds: [LINE], holdMs: 75000, period: 180, skip: 0, abba: false, raw: true, states: [st('sent'), st('lamplit', ['lamplit.']), st('all', ALL), st('lamplit after all', ['lamplit.'])] }),
    page('regime-only-m0', {
      m: 0,
      holds: [600],
      holdMs: 90000,
      period: 180,
      skip: 0,
      abba: false,
      raw: true,
      states: [st('all', ALL), st('only kit', ALL.filter((x) => x !== 'marquee.kit')), st('all 2', ALL), st('only scarf', ALL.filter((x) => x !== 'rider.scarf')), st('all 3', ALL), st('only particles', ALL.filter((x) => x !== 'particles.'))],
    }),
  ],
  // Long blocks (15 s a state, three rounds): a sender held for long, after everything sent; does the frame come down?
  // The empty glow layer (sent whole, particles.ts:600), the scarf, the moment kit, the ghosts' trails, and those four
  // with the lamplit line together (the senders a mend could stop: all but the labels, the powder and the ribbons).
  long: [
    ['glow', ['particles.glow']],
    ['scarf', ['rider.scarf']],
    ['kit', ['marquee.kit']],
    ['four', ['particles.glow', 'rider.scarf', 'marquee.kit', 'ghosts.trails', 'lamplit.', 'ghosts.wisp', 'ghosts.shadow', 'ghosts.aura']],
  ].map(([n, k]) => page(`long-${n}-m0`, { m: 0, holds: [600], holdMs: 90000, period: 900, skip: 0, abba: false, raw: true, states: [st('sent'), st(n, k)] })),
  // Lanternfall's own: its sprites, puffs and pools, beside the five.
  lantern: [
    page('regime-lantern-m4', { m: 4, holds: [245], holdMs: 75000, period: 180, skip: 0, abba: false, raw: true, states: [st('sent'), st('lantern', ['lantern.']), st('all', ALL), st('lantern after all', ['lantern.'])] }),
  ],
  // What sends only when something happens, made to happen again and again where the sled is held.
  events: [
    // A ward: the lantern cracks open round the rider (wardfx.ts), every 2 s (it plays about 1.5 s).
    page('ward-m0', { m: 0, from: 560, holds: [600], holdMs: 40000, fire: 'w.spirit.onEvent({ type: "ward" }, g.run.sim.s)', fireMs: 2000, states: [st('sent'), st('ward', ['spirit.ward']), st('wardfx', ['spirit.ward', 'particles.'])] }),
    // A break: a snowman burst 2 m ahead (breaks.ts), every 1.5 s.
    page('break-m0', { m: 0, from: 560, holds: [600], holdMs: 40000, fire: 'const s = g.run.sim.s; w.spirit.onEvent({ type: "smash", x: s.x, y: s.y, z: s.z + 2 }, s)', fireMs: 1500, states: [st('sent'), st('breaks', ['spirit.breaks'])] }),
    // A street's show of fireworks (fireworks.ts), queued every 5 s.
    page('fireworks-m0', { m: 0, from: 560, holds: [600], holdMs: 40000, fire: 'w.spirit.schedule(false)', fireMs: 5000, states: [st('sent'), st('fireworks', ['spirit.fireworks'])] }),
    // A lamplit line, held 20 m before its first lamp (lamplit.ts).
    page('lamplit-m0', { m: 0, from: 560, holds: [LINE], holdMs: 40000, states: [st('sent'), st('lamplit', ['lamplit.'])] }),
    // Chaos's avalanche (the run rolled with it: &event=1), held chasing 20 m behind (chaos.ts).
    page('avalanche-m0', { m: 0, from: 560, q: '&event=1', holds: [600], holdMs: 40000, pinCode: CHASE, states: [st('sent'), st('chaos', ['chaos.'])] }),
  ],
  // The census of the other mountains' runs (ride and held), for their own senders.
  census: [1, 2, 3, 5, 6, 7].flatMap((m) => [
    `census-m${m}-ride scripts/r12/m2b-sends.js ${JSON.stringify({ name: `census-m${m}-ride`, base, path: 'b/', m, mode: 'census', from: 600, seconds: 20, top: 120 })}`,
  ]),
};
if (!sets[set]) {
  console.error(`no set ${set}: ${Object.keys(sets).join(', ')}`);
  process.exit(1);
}
process.stdout.write(sets[set].join('\n') + '\n');
