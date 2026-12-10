// Round 12, milestone 0, the s0 lane (notes/r12-s0.md): the sweeps' tables. Reads s0-odds.ts's rides (the lab's pilots and
// the bot) and s0-pool.ts's replays, and prints, as markdown:
//   odds       won of met for each of the 24 by pilot, all variants together, and the bar (the middling pilot's first
//              try in 35 to 75%, none at 0 or 100% for the pool)
//   variants   the same for each variant
//   near       how close the losses came, in each piece's own measure
//   part       what part credit (s0-lib.ts partCredit) would pay, by pilot and by piece
//   street     Gablefall's street, by pilot and for the pool
//   quiet      the longest stretch with nothing good scored, by mountain and pilot
// and writes the cells as JSON (digest[-tag].json) for the tunes to be laid against.
//   node scripts/r12/s0-digest.mjs [--tag <tune>] [--only odds,variants,near,part,street,quiet]
// With --tag the files read are odds-lab-<tag>.json, odds-bots-<tag>.json and pool-<tag>.json (any missing is left out).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const argv = process.argv.slice(2);
const opt = (k, d) => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
// (Round 12, f2: --dir reads and writes another lane's folder, the window's sweeps under shots/r12/f2/.)
const SH = opt('dir', 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/s0').replace(/\/?$/, '/');
const TAG = opt('tag', '');
const ONLY = opt('only', 'odds,variants,near,part,street,quiet').split(',');
const sfx = TAG ? `-${TAG}` : '';
const IDS = ['pinecrest', 'frostfang', 'ember', 'sakura', 'lanternfall', 'oldrun', 'gullhaven', 'gablefall'];
const NAMES = {
  firstdrop: 'The First Drop', mirror: 'Mirror Lake', oldtown: 'Old Town', seracgate: 'Serac Gate', crevasse: 'The Crevasse Fields', cavern: 'The Ice Cavern',
  cindergate: 'Cinder Gate', caldera: 'The Caldera Leap', emberstreet: 'Ash Market', petals: 'Petal Steps', blossomleap: 'The Blossom Leap', temple: 'Temple Town',
  cloudsea: 'The Cloud Sea', lamproad: 'The Lamp Road', firstflame: 'The First Flame', bendbells: 'The Bend Bells', labyrinth: 'The Labyrinth', horseshoe: 'The Horseshoe',
  lighthouse: 'The Lighthouse', greatgeo: 'The Great Geo', seastacks: 'The Sea Stacks', roofrun: 'Roof Run', marketday: 'Market Day', washing: 'Washing Lines',
};
const PILOTS = ['novice', 'mid', 'expert', 'first', 'bot15', 'bot45', 'bot80', 'pool'];

const rides = [];
for (const f of [`odds-lab${sfx}.json`, `odds-bots${sfx}.json`]) {
  if (!existsSync(SH + f)) continue;
  for (const r of JSON.parse(readFileSync(SH + f, 'utf8')).rides) rides.push(r);
}
if (existsSync(SH + `pool${sfx}.json`)) for (const r of JSON.parse(readFileSync(SH + `pool${sfx}.json`, 'utf8')).rides) rides.push({ ...r, pilot: 'pool', v: -1 });
const seen = new Set(rides.map((r) => r.pilot));
const COLS = PILOTS.filter((p) => seen.has(p));

// The pieces, in course order.
const pieces = [];
for (const id of IDS) {
  const r = rides.find((x) => x.id === id);
  if (r) for (const p of r.pieces) pieces.push({ id, index: p.index, key: p.key, verb: p.verb });
}

const median = (a) => {
  if (!a.length) return NaN;
  const s = [...a].sort((x, y) => x - y);
  return s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
const pct = (a, b) => (b ? Math.round((100 * a) / b) : NaN);

/** Cells: `${id}/${index}/${variant|*}/${pilot}`. */
const cells = new Map();
const cell = (k) => {
  let c = cells.get(k);
  if (!c) cells.set(k, (c = { met: 0, won: 0, lost: 0, none: 0, fell: 0, close: [], amount: [], labels: [], part: 0 }));
  return c;
};
for (const rd of rides)
  for (const p of rd.pieces) {
    if (!p.met) continue;
    for (const v of ['*', p.variant]) {
      const c = cell(`${rd.id}/${p.index}/${v}/${rd.pilot}`);
      c.met++;
      if (p.outcome === 'won') c.won++;
      else if (p.outcome === 'lost') {
        c.lost++;
        if (p.fell) c.fell++;
        c.close.push(p.close);
        c.amount.push(p.amount);
        c.labels.push(p.label);
        c.part += p.part;
      } else c.none++;
    }
  }
const rate = (id, i, v, pilot) => {
  const c = cells.get(`${id}/${i}/${v}/${pilot}`);
  return c && c.met ? c.won / c.met : NaN;
};
const fmt = (c) => (c && c.met ? `${pct(c.won, c.met)}%` : '-');

const counts = COLS.map((p) => {
  const rs = rides.filter((r) => r.pilot === p);
  return `${p} ${p === 'pool' ? `${rs.length} records` : `${rs.length} rides`}`;
});
console.log(`# s0 digest${TAG ? ` (tune ${TAG})` : ''}\n\nRides: ${counts.join(', ')}.\n`);

if (ONLY.includes('odds')) {
  console.log('## Odds: won of met, all variants\n');
  console.log(`| Piece | Verb | ${COLS.join(' | ')} |`);
  console.log(`|---|---|${COLS.map(() => '---:').join('|')}|`);
  for (const p of pieces) console.log(`| ${NAMES[p.key] ?? p.key} | ${p.verb} | ${COLS.map((c) => fmt(cells.get(`${p.id}/${p.index}/*/${c}`))).join(' | ')} |`);
  // The bar.
  const firstIn = pieces.filter((p) => {
    const r = rate(p.id, p.index, '*', 'first');
    return r >= 0.35 && r <= 0.75;
  });
  const firstOut = pieces.filter((p) => !firstIn.includes(p)).map((p) => `${NAMES[p.key]} ${Math.round(100 * rate(p.id, p.index, '*', 'first'))}%`);
  const poolEdge = pieces.filter((p) => {
    const r = rate(p.id, p.index, '*', 'pool');
    return r === 0 || r === 1;
  });
  console.log(`\nThe bar: the middling pilot's first try is in 35 to 75% on ${firstIn.length} of ${pieces.length}. Outside: ${firstOut.join(', ')}.`);
  console.log(`The pool: ${poolEdge.length} at 0 or 100%: ${poolEdge.map((p) => `${NAMES[p.key]} ${Math.round(100 * rate(p.id, p.index, '*', 'pool'))}% (${cells.get(`${p.id}/${p.index}/*/pool`).met})`).join(', ') || 'none'}.`);
  const met = COLS.map((c) => {
    const ms = pieces.map((p) => cells.get(`${p.id}/${p.index}/*/${c}`)?.met ?? 0);
    return `${c} ${Math.min(...ms)} to ${Math.max(...ms)}`;
  });
  console.log(`Met a cell (all variants): ${met.join(', ')}.\n`);
}

if (ONLY.includes('variants')) {
  console.log('## Odds by variant\n');
  console.log(`| Piece | Variant | ${COLS.join(' | ')} |`);
  console.log(`|---|---|${COLS.map(() => '---:').join('|')}|`);
  for (const p of pieces) {
    const vs = [...new Set(rides.flatMap((r) => r.pieces.filter((q) => q.index === p.index && r.id === p.id && q.met).map((q) => q.variant)))].sort();
    for (const v of vs) console.log(`| ${NAMES[p.key] ?? p.key} | ${v} | ${COLS.map((c) => {
      const x = cells.get(`${p.id}/${p.index}/${v}/${c}`);
      return x && x.met ? `${pct(x.won, x.met)}% (${x.met})` : '-';
    }).join(' | ')} |`);
  }
  console.log('');
}

if (ONLY.includes('near')) {
  console.log('## Near misses: the losses, in the piece\'s own measure\n');
  console.log('Close is the share of the way to the win (1 is the win): for a race or a split, 1 less the seconds behind over 3.\n');
  for (const group of [['first'], ['bot45'], ['pool']]) {
    if (!group.every((g) => seen.has(g))) continue;
    console.log(`### ${group.join(', ')}\n`);
    console.log('| Piece | Losses | Falls | Median close | Close 2/3 or more | 1/3 or more | The commonest losses |');
    console.log('|---|---:|---:|---:|---:|---:|---|');
    for (const p of pieces) {
      const cs = group.map((g) => cells.get(`${p.id}/${p.index}/*/${g}`)).filter(Boolean);
      const close = cs.flatMap((c) => c.close);
      const labels = cs.flatMap((c) => c.labels);
      const fell = cs.reduce((a, c) => a + c.fell, 0);
      const n = close.length;
      const tally = new Map();
      for (const l of labels) {
        // (Seconds are rounded to the half second and other figures to the whole, so like losses group.)
        const k = l.replace(/(-?\d+\.\d+) s\b/g, (_, x) => `${Math.abs(Math.round(+x * 2) / 2).toFixed(1)} s`).replace(/(-?\d+\.\d+)(?!\d| s\b)/g, (_, x) => String(Math.round(+x)));
        tally.set(k, (tally.get(k) ?? 0) + 1);
      }
      const top = [...tally.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} (${v})`).join('; ');
      console.log(`| ${NAMES[p.key]} | ${n} | ${fell} | ${n ? median(close).toFixed(2) : '-'} | ${n ? pct(close.filter((x) => x >= 2 / 3).length, n) + '%' : '-'} | ${n ? pct(close.filter((x) => x >= 1 / 3).length, n) + '%' : '-'} | ${top} |`);
    }
    console.log('');
  }
}

if (ONLY.includes('part')) {
  console.log('## Part credit, by the proposal (a loss two thirds of the way or more pays half a lantern, a third or more a quarter; a race or split lost by under 1 s half, under 2 s a quarter; never on a fall)\n');
  console.log('| Pilot | Rides | Lit by wins a ride (lanterns) | Paid by part credit a ride | Losses paid | of which a half |');
  console.log('|---|---:|---:|---:|---:|---:|');
  for (const c of COLS) {
    const rs = rides.filter((r) => r.pilot === c);
    let won = 0;
    let part = 0;
    let lost = 0;
    let paid = 0;
    let half = 0;
    for (const r of rs)
      for (const p of r.pieces) {
        if (p.outcome === 'won') won++;
        if (p.outcome !== 'lost') continue;
        lost++;
        part += p.part;
        if (p.part > 0) paid++;
        if (p.part >= 50) half++;
      }
    console.log(`| ${c} | ${rs.length} | ${(won / rs.length).toFixed(2)} | ${(part / 100 / rs.length).toFixed(2)} | ${pct(paid, lost)}% of ${lost} | ${pct(half, lost)}% |`);
  }
  // Proposal B (notes/r12-s0.md section 5): paid only for the verb's own act. A count one short and two thirds of the
  // way or more pays half a lantern, two thirds or more a quarter; a way (a slide, the wake, the glaze, the flame, the
  // span, the flight) nine tenths or more half, two thirds a quarter; a surge fast enough but short, or off at 95% of the
  // speed, a quarter; a trick landed with two thirds of it half, a third a quarter; a race and the split nothing (a plain
  // ride comes close by design); the flame and the span a quarter from nine tenths of the way; never on a fall.
  const COUNTED = new Set(['rings', 'gates', 'beam', 'steps', 'shatter', 'peal', 'stacks', 'kindle', 'chain', 'awnings', 'washing']);
  const partB = (p) => {
    if (p.outcome === 'won') return 100;
    if (p.outcome !== 'lost' || p.fell) return 0;
    const v = p.verb.split(':')[0];
    if (v === 'race' || v === 'split') return 0;
    if (COUNTED.has(v)) {
      const m = /^(\d+) of (\d+)/.exec(p.label);
      if (!m) return 0;
      const got = +m[1];
      const of = +m[2];
      if (got / of < 2 / 3) return 0;
      return got === of - 1 ? 50 : 25;
    }
    // (The flame and the span are ridden most of the way by a rider who tries nothing: only the last tenth counts.)
    if (v === 'carry' || v === 'collapse') return p.close >= 0.9 ? 25 : 0;
    if (v === 'surge') return /fast enough, -?\d+ m short/.test(p.label) || p.close >= 0.95 * 0.9 ? 25 : 0;
    if (v === 'flourish') return /clean|perfect/.test(p.label) ? (p.close >= 2 / 3 ? 50 : p.close >= 1 / 3 ? 25 : 0) : 0;
    return p.close >= 0.9 ? 50 : p.close >= 2 / 3 ? 25 : 0;
  };
  console.log('\nProposal B (paid only for the verb\'s own act; no race or split; never on a fall), lanterns a ride:\n');
  console.log('| Pilot | Lit by wins | Part credit A | Part credit B | Losses paid by B | of which a half |');
  console.log('|---|---:|---:|---:|---:|---:|');
  for (const c of COLS) {
    const rs = rides.filter((r) => r.pilot === c);
    const ps = rs.flatMap((r) => r.pieces);
    const lost = ps.filter((p) => p.outcome === 'lost');
    const b = lost.map(partB);
    console.log(`| ${c} | ${(ps.filter((p) => p.outcome === 'won').length / rs.length).toFixed(2)} | ${(lost.reduce((a, p) => a + p.part, 0) / 100 / rs.length).toFixed(2)} | ${(b.reduce((a, x) => a + x, 0) / 100 / rs.length).toFixed(2)} | ${pct(b.filter((x) => x > 0).length, lost.length)}% | ${pct(b.filter((x) => x >= 50).length, lost.length)}% |`);
  }
  console.log('\n| Piece | first: B pays | bot45: B pays | pool: B pays | novice: B pays |');
  console.log('|---|---:|---:|---:|---:|');
  for (const p of pieces) {
    const f = (who) => {
      const ls = rides.filter((r) => r.id === p.id && r.pilot === who).map((r) => r.pieces[p.index]).filter((x) => x.outcome === 'lost');
      if (!ls.length) return '-';
      const b = ls.map(partB);
      return `${pct(b.filter((x) => x > 0).length, ls.length)}% of ${ls.length} (${pct(b.filter((x) => x >= 50).length, ls.length)}% a half)`;
    };
    console.log(`| ${NAMES[p.key]} | ${f('first')} | ${f('bot45')} | ${f('pool')} | ${f('novice')} |`);
  }
  // What a loss already pays today: the steps the counted verbs charge as they go (sim.ts GATE_UNITS and the rest), at
  // their base rate (a sled's gain and the flow level scale them).
  const STEP = { rings: 12, gates: 6, beam: 6, shatter: 8, peal: 8, stacks: 8, awnings: 8, washing: 8, kindle: 4 };
  console.log('\nWhat a loss pays today in its steps (base units; a lantern is 100), and what a win paid (the lantern\'s room at the decision: a full lantern takes nothing):\n');
  console.log('| Pilot | Losses | Paid by steps: mean | Losses that paid nothing | Wins | Paid a whole lantern | Paid part | Paid nothing |');
  console.log('|---|---:|---:|---:|---:|---:|---:|---:|');
  for (const c of COLS) {
    const ps = rides.filter((r) => r.pilot === c).flatMap((r) => r.pieces);
    const lost = ps.filter((p) => p.outcome === 'lost');
    const paid = lost.map((p) => (STEP[p.verb.split(":")[0]] ?? 0) * p.amount);
    const wins = ps.filter((p) => p.outcome === 'won' && p.gain !== undefined);
    const w = (f) => (wins.length ? `${pct(wins.filter(f).length, wins.length)}%` : '-');
    console.log(`| ${c} | ${lost.length} | ${(paid.reduce((a, b) => a + b, 0) / Math.max(1, lost.length)).toFixed(1)} | ${pct(paid.filter((x) => x === 0).length, lost.length)}% | ${wins.length || '-'} | ${w((p) => p.gain >= 99.5)} | ${w((p) => p.gain > 0.5 && p.gain < 99.5)} | ${w((p) => p.gain <= 0.5)} |`);
  }
  console.log('\n| Piece | first: losses paid | first: a half | pool: losses paid | pool: a half |');
  console.log('|---|---:|---:|---:|---:|');
  for (const p of pieces) {
    const f = rides.filter((r) => r.id === p.id && r.pilot === 'first').map((r) => r.pieces[p.index]).filter((x) => x.outcome === 'lost');
    const q = rides.filter((r) => r.id === p.id && r.pilot === 'pool').map((r) => r.pieces[p.index]).filter((x) => x.outcome === 'lost');
    const s = (a, k) => (a.length ? `${pct(a.filter((x) => x.part >= k).length, a.length)}%` : '-');
    console.log(`| ${NAMES[p.key]} | ${s(f, 1)} of ${f.length} | ${s(f, 50)} | ${s(q, 1)} of ${q.length} | ${s(q, 50)} |`);
  }
  console.log('');
}

if (ONLY.includes('street')) {
  console.log("## Gablefall's street\n");
  console.log('A drop is the roofs, then grounded on the street\'s level; it counts here if the way back up took a second or more (a threshold square is shorter). Seconds are means a ride.\n');
  console.log('| Pilot | Rides | On the roofs | On the street | Drops a ride | Where (drops) | Back up: median | Never back up | Street in each piece (s) |');
  console.log('|---|---:|---:|---:|---:|---|---:|---:|---|');
  for (const c of COLS) {
    const rs = rides.filter((r) => r.pilot === c && r.id === 'gablefall' && r.street);
    if (!rs.length) continue;
    const drops = rs.flatMap((r) => r.street.drops.filter((d) => d.back < 0 || d.back >= 1));
    const where = new Map();
    for (const d of drops) where.set(d.place, (where.get(d.place) ?? 0) + 1);
    const back = drops.filter((d) => d.back >= 0).map((d) => d.back);
    const never = drops.filter((d) => d.back < 0).length;
    const inK = new Map();
    for (const r of rs) for (const [k, v] of Object.entries(r.street.streetIn)) inK.set(k, (inK.get(k) ?? 0) + v);
    const m = (f) => (rs.reduce((a, r) => a + f(r), 0) / rs.length).toFixed(1);
    console.log(`| ${c} | ${rs.length} | ${m((r) => r.street.roofS)} | ${m((r) => r.street.streetS)} | ${(drops.length / rs.length).toFixed(2)} | ${[...where.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')} | ${back.length ? median(back).toFixed(1) + ' s' : '-'} | ${never} of ${drops.length} | ${[...inK.entries()].map(([k, v]) => `${k} ${(v / rs.length).toFixed(1)}`).join(', ')} |`);
  }
  console.log('');
}

if (ONLY.includes('quiet')) {
  console.log('## The longest stretch with nothing good scored (median seconds a ride; rides with one over 20 s)\n');
  console.log(`| Mountain | ${COLS.join(' | ')} |`);
  console.log(`|---|${COLS.map(() => '---:').join('|')}|`);
  for (const id of IDS) {
    console.log(`| ${id} | ${COLS.map((c) => {
      const rs = rides.filter((r) => r.pilot === c && r.id === id);
      if (!rs.length) return '-';
      return `${median(rs.map((r) => r.quiet.s)).toFixed(1)} (${rs.filter((r) => r.quiet.s > 20).length})`;
    }).join(' | ')} |`);
  }
  const pool = rides.filter((r) => r.pilot === 'pool' && r.still);
  if (pool.length) {
    console.log('\nPool records with hands still on the ground for 10 s or more (the bot that made them stuck in its air mode):\n');
    for (const id of IDS) {
      const rs = pool.filter((r) => r.id === id);
      const still = rs.filter((r) => r.still.s >= 10);
      console.log(`- ${id}: ${still.length} of ${rs.length}${still.length ? `: ${still.map((r) => `${r.name} ${r.still.s.toFixed(0)} s from ${r.still.z} m`).join(', ')}` : ''}; tumbles begun in the air ${rs.reduce((a, r) => a + r.still.airTumbles, 0)}`);
    }
  }
  console.log('');
}

// The cells, for the tunes.
const out = {};
for (const [k, c] of cells) out[k] = { met: c.met, won: c.won, lost: c.lost, none: c.none, fell: c.fell, closeMedian: c.close.length ? +median(c.close).toFixed(3) : null, part: c.part };
writeFileSync(SH + `digest${sfx}.json`, JSON.stringify({ tag: TAG, pieces: pieces.map((p) => ({ ...p, name: NAMES[p.key] })), cells: out }));
