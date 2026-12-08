// Round 12, the q0 lane (brief item 8): the charm gate's approach as sketched. Each arch says what it gives in two
// words beside its own glyph (render/charmglyphs.ts), in its family's colour (speed azure, style orchid, survival leaf
// green: FAMILY_HEX, none of ART.md 1's locked roles). Two words a charm, from its deck line (src/ui/deck/names.ts
// `charm.<key>.does`), the gain only: the cost is the charm's card's and How to Ride's. Words a new player has met
// by run 2 (boost, crouch, combo, lantern, fall, save, landing), no new term. Proposed deck entries
// (`charm.<key>.two`), not yet in the deck.
export const SKETCH_WORDS: Readonly<Record<string, string>> = {
  slip: 'Draft light',
  comet: 'Faster boosts',
  kite: 'Wake boosts',
  frost: 'Ice grip',
  star: 'Drop speed',
  drum: 'Faster drifts',
  step: 'Cheap boosts',
  stride: 'Deeper crouch',
  owl: 'Longer combos',
  hearth: 'Lantern refills',
  paper: 'Grabs pay',
  whirl: 'Spins pay',
  memory: 'New tricks',
  festival: 'Quick combos',
  bell: 'Rails pay',
  spirit: 'Faster flow',
  second: 'Falls forgiven',
  feather: 'Soft landings',
  stone: 'Cheap saves',
  bark: 'Tough bumps',
  lamp: 'Last save',
  path: 'Lit path',
  quick: 'Up faster',
  wisp: 'Free save',
};
