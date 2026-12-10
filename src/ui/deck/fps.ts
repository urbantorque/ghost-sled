import { type Deck, deckOf } from './index';

// Round 12 (the g1 lane, G5): the words of `?fps`, its corner readout and the report card a run's results bring, the
// figures a tester copies and pastes. A tester's tool: any build answers `?fps`, a release too, but only the page's
// address opens it, never a screen a player reaches; so scripts/playtest/r10-words.ts leaves its words out of a
// player's (DEV_FILES), as it does the tools behind ?debug. Every word the card shows or copies is here, the copied lines
// too, each a whole line with its slots (ui/fpscard.ts cardText); a brand's or a system's name is the user agent's.

export const FPS = {
  'fps.corner': '{fps} fps, median {p50} ms, 95% {p95} ms · {tier} at {size}%',
  'fps.head': 'Frame Report',
  'fps.aria': 'Frame report for this run',
  'fps.arrived': 'Frame report ready',
  'fps.tier.guess': '{tier}, guessed for this device',
  'fps.tier.step': '{tier}, stepped from {from}',
  'fps.tier.pick': '{tier}, picked in Settings',
  'fps.tier.link': '{tier}, set by the link',
  'fps.ride': 'Mountain',
  'fps.ride.finish': '{mountain}, to the finish',
  'fps.ride.wreck': '{mountain}, {m} down',
  'fps.frames': { one: '{n} frame over {s} s', other: '{n} frames over {s} s' },
  'fps.frames.over': { one: '{n} frame over {s} s, {extra} more not held', other: '{n} frames over {s} s, {extra} more not held' },
  'fps.noFrames': 'No frames were timed.',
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
  'fps.atSize': '{pct}% of frames at {size}%',
  'fps.canvas': 'Canvas',
  'fps.canvas.v': '{w} × {h} at the start, pixel ratio {r}',
  'fps.view': 'Window',
  'fps.view.v': '{w} × {h}, device pixel ratio {r}',
  'fps.gpu': 'Graphics',
  'fps.browser': 'Browser',
  'fps.browser.v': '{name} on {os}',
  'fps.browser.unknown': 'Unknown browser',
  'fps.os.unknown': 'an unknown system',
  'fps.build': 'Build',
  'fps.line': '{label}: {value}',
  'fps.line.frame': 'Frame: median {p50}, 95% {p95}, longest {longest}',
  'fps.line.gpu': 'GPU: median {p50}, 95% {p95}',
  'fps.copy': 'Copy',
  'fps.copied': 'Copied',
  'fps.copyFail': 'Select and copy',
  'fps.close': 'Close',
} as const satisfies Deck;

export const tf = deckOf(FPS);
