/// <reference lib="webworker" />
// Round 11, the main lane after the sitting (DECISIONS 447): the sound's samples (core.ts Samples: the bank's noise, room
// and bells, the band's drum kit) made off the page's thread. Made on the page a step an idle moment from the compile's
// end, a Ride clicked as it came up found them unfinished and its gesture made the rest: 0.58 s of the click's 2.2 s to
// the run at 4x (notes/r11-report.md). The page asks at a rate (engine.ts samplesOff); they come back whole, their
// buffers handed over, not copied.
import { bankSteps } from '../audio/buffers';
import type { Samples } from '../audio/core';
import { kitSteps } from '../audio/drums';

export interface SamplesIn {
  sr: number;
}

export interface SamplesOut {
  /** Null where making them failed: the page makes them itself. */
  samples: Samples | null;
}

const self_ = self as unknown as DedicatedWorkerGlobalScope;

function run<T>(g: Generator<void, T>): T {
  for (;;) {
    const r = g.next();
    if (r.done) return r.value;
  }
}

/** Every buffer under the samples, once each (a buffer listed twice cannot be handed over). */
function buffers(v: unknown, out: Set<ArrayBuffer>): Set<ArrayBuffer> {
  if (v instanceof Float32Array) {
    if (v.buffer instanceof ArrayBuffer) out.add(v.buffer);
  } else if (Array.isArray(v)) {
    for (const x of v) buffers(x, out);
  } else if (v && typeof v === 'object') {
    for (const x of Object.values(v)) buffers(x, out);
  }
  return out;
}

self_.onmessage = (e: MessageEvent<SamplesIn>) => {
  let samples: Samples | null = null;
  try {
    const bank = run(bankSteps(e.data.sr));
    const kit = run(kitSteps(e.data.sr));
    samples = { bank, kit };
  } catch {
    samples = null;
  }
  const out: SamplesOut = { samples };
  self_.postMessage(out, samples ? [...buffers(samples, new Set())] : []);
};
