// The Twelve's times on each mountain (seconds), their sled and home: who can guard which gate.
import { ROSTER } from '../../src/bot/roster';
import { MOUNTAINS } from '../../src/sim/mountains';
import { UNLOCK_ORDER } from '../../src/game/unlock';
import { riderTimeOn, TWELVE } from '../../src/game/twelve';
import INDEX from '../../src/game/poolindex.json';
import { fromRow } from '../../src/game/poolrows';

console.log('order', UNLOCK_ORDER.map((m) => `${m.id}:${m.unlockGhosts}`).join(' '), 'finale', MOUNTAINS.filter((m) => m.finale).map((m) => m.id).join());
console.log('ladder', TWELVE.map((r) => r.key).join(' '));
console.log('rider'.padEnd(24), MOUNTAINS.map((m) => m.id.slice(0, 7).padStart(8)).join(''));
for (const r of ROSTER) console.log(`${r.name} s${r.sled} h${r.home} k${r.skill}`.padEnd(34), MOUNTAINS.map((m) => (riderTimeOn(r, m.id)?.toFixed(0) ?? '-').padStart(7)).join(' '));
for (const m of MOUNTAINS) {
  const ts = ((INDEX as any).pools[m.id] ?? []).map(fromRow).map((g: any) => g.finishTick / 60).sort((a: number, b: number) => a - b);
  console.log(m.id.padEnd(12), 'pool', ts.length, 'best', ts[0]?.toFixed(0), 'mid', ts[ts.length >> 1]?.toFixed(0), 'last', ts[ts.length - 1]?.toFixed(0));
}
