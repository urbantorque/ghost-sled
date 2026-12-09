import { type Deck, deckOf } from './index';

// Round 12 (the g1 lane, G5): the words of `?fps`, its corner readout and the report card a run's results bring, the
// figures a tester copies and pastes. A tool reached by the page's address alone, so scripts/playtest/r10-words.ts
// leaves it out of a player's words (DEV_FILES), as it does the tools behind ?debug.

export const FPS = {
  'fps.corner': '{fps} fps · median {p50} ms · 95% {p95} ms · {tier} at {size}%',
  'fps.head': 'Frame Report',
  'fps.aria': 'Frame report for this run',
  'fps.tier.guess': '{tier}, guessed for this device',
  'fps.tier.step': '{tier}, stepped from {from}',
  'fps.tier.pick': '{tier}, picked in Settings',
  'fps.tier.link': '{tier}, set by the link',
  'fps.frames': { one: '{n} frame over {s} s', other: '{n} frames over {s} s' },
  'fps.dropped': '{n} more not held',
  'fps.col.median': 'Median',
  'fps.col.p95': '95%',
  'fps.col.longest': 'Longest',
  'fps.row.frame': 'Frame',
  'fps.row.gpu': 'GPU',
  'fps.ms': '{ms} ms',
  'fps.noGpu': 'This browser does not time the GPU.',
  'fps.sizes': 'Frames at each size',
  'fps.size': '{size}%',
  'fps.share': '{pct}%',
  'fps.canvas': 'Canvas',
  'fps.canvas.v': '{w} × {h}, pixel ratio {r}',
  'fps.gpu': 'Graphics',
  'fps.browser': 'Browser',
  'fps.browser.v': '{name} on {os}',
  'fps.build': 'Build',
  'fps.copy': 'Copy',
  'fps.copied': 'Copied',
  'fps.copyFail': 'Select and copy',
  'fps.close': 'Close',
} as const satisfies Deck;

export const tf = deckOf(FPS);
