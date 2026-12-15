// Round 12, m1: the readers' and critics' answers word for word, from each agent's own transcript (its SubagentHandback
// message), appended to an answers file under a heading per reader. No model reads or rewrites them on the way.
//   node scripts/r12/m1-handbacks.mjs <answers.md> <label>=<agentId> [...]
import { appendFileSync, readFileSync } from 'node:fs';

const DIR = 'C:/Users/roger/.claude/projects/C--Users-roger-OneDrive-Desktop-Ghost-Sled/86cf9666-9e51-4299-9865-856aa42a3f27/subagents/';
const [out, ...pairs] = process.argv.slice(2);
for (const p of pairs) {
  const [label, id] = p.split('=');
  const lines = readFileSync(`${DIR}agent-${id}.jsonl`, 'utf8').split('\n').filter(Boolean);
  let msg = null;
  for (const l of lines) {
    let j;
    try {
      j = JSON.parse(l);
    } catch {
      continue;
    }
    const c = j.message && Array.isArray(j.message.content) ? j.message.content : [];
    for (const b of c) if (b.type === 'tool_use' && b.name === 'SubagentHandback' && b.input && b.input.message) msg = b.input.message;
  }
  if (!msg) throw new Error(`no hand-back in ${id}`);
  appendFileSync(out, `\n## ${label} (agent ${id})\n\n${msg.trim()}\n`);
  console.log(`${label}: ${msg.length} chars`);
}
