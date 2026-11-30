// Round 11, milestone 0, the course0 lane (notes/r11-course0.md section 7): the plan's sketches, for before-and-after
// stills judged blind. Dev only: `?debug&c11=brazier,beam,...` turns a sketch on; without it every sketch is off and
// the game draws exactly what it drew before. Milestone 4 builds what wins from the plan, not from this file.

const ON: ReadonlySet<string> = (() => {
  if (typeof location === 'undefined') return new Set<string>();
  const q = new URLSearchParams(location.search);
  const v = q.get('c11');
  return (import.meta.env.DEV || q.has('debug')) && v ? new Set(v.split(',')) : new Set<string>();
})();

/** Whether a sketch is on (dev only). */
export function sketch(name: string): boolean {
  return ON.has(name);
}
