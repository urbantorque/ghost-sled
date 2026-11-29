import type { Reach } from '../../game/reached';
import { type Deck, deckOf } from './index';

// The garage's words (round 10, W1 and W2): its shelves and their notes, each piece's one line (game/garage.ts,
// paints.ts, audio/sledsounds.ts read them here by id), each sled's line and its five parts in five words or fewer
// (game/tracks.ts), where a piece comes from, the buttons, and the town lanterns. A piece's name stays its own.

export const GARAGE = {
  'garage.title': 'Garage',
  'garage.close': 'Close',
  'garage.rafters': 'Town Lanterns',
  'garage.tabs': 'Shelves',
  'garage.strip': 'Pieces on this shelf',
  'garage.shelf.sled': 'Sled',
  'garage.shelf.hat': 'Hats',
  'garage.shelf.scarf': 'Scarves',
  'garage.shelf.trail': 'Trails',
  'garage.shelf.finish': 'Finishes',
  'garage.shelf.sound': 'Sounds',
  'garage.note.sled': 'Each sled rides its own way. Its parts only change how it looks.',
  'garage.note.hat': 'You see it from behind first, as on the run. Pick it again to see its front.',
  'garage.note.scarf': 'Your scarf stays vermillion, so you always know which rider is you.',
  'garage.note.trail': 'What your sled leaves behind it. It only changes how you look.',
  'garage.note.finish': 'Every sled rides the same in any finish.',
  'garage.note.sound': 'How your runners sound. Sounds that tell you something never change.',
  'garage.state.on': 'Wearing',
  'garage.state.owned': 'Yours',
  'garage.state.found': 'Earned in play',
  'garage.state.later': 'In its month',
  'garage.gifts': { one: '1 gift', other: '{n} gifts' },
  'garage.toSpend': ' to spend',
  'garage.moreToGo': ', {n} more to go',
  'garage.yourSled': 'Your sled',
  'garage.onSled': 'On your sled',
  'garage.wearing': 'Wearing it',
  'garage.button.ride': 'Ride This Sled',
  'garage.wear': 'Wear It',
  'garage.buy': 'Buy: {n} gifts',
  'garage.confirm': 'Confirm {n} gifts',
  'garage.onSale': 'On sale in its month',
  'garage.neverSold': 'Never sold: earned in play',
  'garage.listen': 'Listen',
  'garage.tried': '{name}, tried on',
  'garage.new': 'New',
  // ---- a sled: its line, its move, and its five parts
  'garage.fitted': 'Fitted',
  'garage.after': 'Opens after the {part}',
  'garage.afterFirst': 'Opens after the one before',
  'garage.once': 'Once the sled is yours',
  'garage.rideMore': { one: 'Ride 1 more stage on it', other: 'Ride {n} more stages on it' },
  'garage.fit': 'Fit: {n} gifts',
  'garage.post.head': 'On the Stern Post',
  'garage.postLater': '{name}, on sale in its month',
  'garage.watch': 'Watch',
  'garage.parts': 'Its Parts',
  'garage.partsHow': { one: 'Ride this sled to open its parts. Then buy each one with gifts. You have ridden 1 stage on it.', other: 'Ride this sled to open its parts. Then buy each one with gifts. You have ridden {n} stages on it.' },
  'garage.part.0': 'Runners',
  'garage.part.1': 'Deck',
  'garage.part.2': 'Crest',
  'garage.part.3': 'Stern post',
  'garage.part.4': 'Patterns',
  'garage.sled.flyer': 'Good at everything',
  'garage.sled.whirl': 'Spins 20% faster and fills your lantern faster. Grips 8% less.',
  'garage.sled.lodge': 'Lands softer and forgives more. Turns 8% slower.',
  'garage.sled.comet': 'Cruises 3% faster. Drifts charge 15% slower.',
  'garage.sled.wisp': 'Gains 30% more riding behind a ghost. Pulls in lights less.',
  'garage.sled.crumpet': 'Boosts last 25% longer. Jumps 8% lower.',
  'garage.how.flyer': 'Stand up and bow with both arms out',
  'garage.how.whirl': 'Sit still while the saucer spins',
  'garage.how.lodge': 'Lie back, hands behind your head',
  'garage.how.comet': 'Let go and trail from one runner',
  'garage.how.wisp': 'Float above the sled, hands off',
  'garage.how.crumpet': 'Sit cross-legged and turn the tray',
  'garage.tier.flyer.0': 'Two tall curled handles',
  'garage.tier.flyer.1': 'A quilted pad and blanket',
  'garage.tier.flyer.2': 'A tall carved crest',
  'garage.tier.flyer.3': 'A lit lamp on a post',
  'garage.tier.flyer.4': 'Red patterns that glow',
  'garage.tier.whirl.0': 'A steel ring round the rim',
  'garage.tier.whirl.1': 'A quilted cushion',
  'garage.tier.whirl.2': 'A curved wooden backrest',
  'garage.tier.whirl.3': 'A lit lamp on a mast',
  'garage.tier.whirl.4': 'A spiral that glows',
  'garage.tier.lodge.0': 'Steel strips on the runners',
  'garage.tier.lodge.1': 'A blanket roll on the deck',
  'garage.tier.lodge.2': 'A crest board at the tail',
  'garage.tier.lodge.3': 'A hoop with a lantern',
  'garage.tier.lodge.4': 'Slat patterns that glow',
  'garage.tier.comet.0': 'Raised steel runner tails',
  'garage.tier.comet.1': 'A quilted backrest',
  'garage.tier.comet.2': 'Two fins with comets',
  'garage.tier.comet.3': 'A lit lamp on a post',
  'garage.tier.comet.4': 'A comet that glows',
  'garage.tier.wisp.0': 'Long curled runner tails',
  'garage.tier.wisp.1': 'A pad with cream cords',
  'garage.tier.wisp.2': 'Two swept wings',
  'garage.tier.wisp.3': 'A lamp on a long stalk',
  'garage.tier.wisp.4': 'Wing patterns that glow',
  'garage.tier.crumpet.0': 'A raised rail round the rim',
  'garage.tier.crumpet.1': 'A cream cloth in the tray',
  'garage.tier.crumpet.2': 'Two tall curled handles',
  'garage.tier.crumpet.3': 'A small lit lamp',
  'garage.tier.crumpet.4': 'A ring that glows',
  // ---- where a piece comes from (game/garage.ts sourceLine): a mountain's set is named with its stars (run 13)
  'garage.from.level': 'A reward for level {n}',
  'garage.from.setThird': '{mountain} set: win a third of its stars',
  'garage.from.setTwo': '{mountain} set: win two thirds of its stars',
  'garage.from.setAll': '{mountain} set: win all of its stars',
  'garage.from.ride': 'Ride {mountain} well to earn it',
  'garage.from.month': 'From the {name} month',
  'garage.from.kept': 'No longer sold. It stays yours.',
  // ---- the town lanterns (the Lantern Row)
  'garage.towns.head': 'Town Lanterns',
  'garage.towns.line': 'Light a lantern in each town with gifts. It hangs over the finish.',
  'garage.towns.light': 'Light: {n} gifts',
  'garage.towns.next': 'Next: ',
  'garage.towns.all': 'All lit',
  'garage.towns.lit': '{lit} of {of} lit',
  'garage.towns.none': 'Open a mountain to light its finish town.',
  // ---- the moment a piece is yours (app.ts garageMoment: the words, then the name in bold after the bar)
  'garage.moment.yours': 'Yours: |{name}',
  'garage.moment.fitted': 'Your {sled}: |{part} fitted',
  'garage.moment.lit': 'A lantern lit in |{town}',
  'garage.moment.town': 'the town',
  // ---- each piece's one line, by shelf and id
  'garage.item.scarf.classic': 'Two tails with a deeper stripe near each tip',
  'garage.item.scarf.creambar': 'Two cream bars across each tail',
  'garage.item.scarf.chunky': 'Short and twice as broad, with a deep rib',
  'garage.item.scarf.tassel': 'A long ink fringe at each tip',
  'garage.item.scarf.inkband': 'Broad ink bands all down its length',
  'garage.item.scarf.snowtip': 'Each tail dipped in cream, with a cream tassel',
  'garage.item.scarf.streamer': 'One slim tail, twice as long as any other',
  'garage.item.scarf.pomtails': 'A big cream pom on each tail',
  'garage.item.scarf.rope': 'One thick rope braided with a cream strand',
  'garage.item.scarf.almanacknot': 'A big bow at the throat and two short tails',
  'garage.item.scarf.almanacveil': 'Long fine tails, each with a little paper lamp',
  'garage.item.scarf.firchevron': 'Cream chevrons down each tail',
  'garage.item.scarf.fangedge': 'Tails cut to a fang, with ink teeth',
  'garage.item.scarf.ashmarket': 'Flame-cut ink tips under a cream band',
  'garage.item.scarf.petalhem': 'Cream petals down both edges',
  'garage.item.scarf.lamproad': 'One long streamer barred in cream',
  'garage.item.scarf.belltails': 'A red bell swinging at each tip',
  'garage.item.scarf.pennants': 'Four slim ribbons with cream swallowtails',
  'garage.item.scarf.awning': 'Broad tails with a scalloped cream edge',
  'garage.item.scarf.ch1scarf': 'Cream bars that widen toward the tips',
  'garage.item.scarf.ch2scarf': 'A fringe of stiff cream points',
  'garage.item.scarf.ch3scarf': 'Tails that end in round drops',
  'garage.item.scarf.ch4scarf': 'Cream blossoms knitted down the middle',
  'garage.item.scarf.ch5scarf': 'Ink tips under a cream flame band',
  'garage.item.scarf.ch6scarf': 'Four slim ribbons',
  'garage.item.scarf.ch7scarf': 'Short tails with heavy cream tassels',
  'garage.item.scarf.ch8scarf': 'Pleated folds that open as they stream',
  'garage.item.scarf.ch9scarf': 'Ink crescents down the tails',
  'garage.item.scarf.ch10scarf': 'Knitted through with open holes',
  'garage.item.scarf.ch11scarf': 'A round cream snowball on each tail',
  'garage.item.scarf.ch12scarf': 'Cream stars knitted down the tails',
  'garage.item.hat.beanie': 'A round crown with one big cream pom',
  'garage.item.hat.watch': 'A short cap with a thick rolled cuff',
  'garage.item.hat.twinpom': 'Two big cream poms low over the ears',
  'garage.item.hat.trapper': 'A cream fur band and two long flaps',
  'garage.item.hat.bobbles': 'Ink bobbles round the back of the cuff',
  'garage.item.hat.chullo': 'A short point and two long braids',
  'garage.item.hat.longcap': 'A long tail past one shoulder, with a pom',
  'garage.item.hat.muffs': 'A knit band and two big fur muffs',
  'garage.item.hat.downcap': 'A big puffed dome with a real brim',
  'garage.item.hat.twintails': 'Two long knit tails with poms',
  'garage.item.trail.powder': 'Snow, and only snow',
  'garage.item.trail.honey': 'A tall plume of honey-coloured snow',
  'garage.item.trail.sparks': 'Marigold sparks off the runners',
  'garage.item.trail.glints': 'Gold leaf that spirals up and flashes',
  'garage.item.trail.stardust': 'Paper snowflakes that flutter as they fall',
  'garage.item.trail.comet': 'Two ribbons of light that follow your carve',
  'garage.item.trail.petals': 'Cream and gold petals that sail out sideways',
  'garage.item.trail.streamers': 'Strips of festival paper that flap behind',
  'garage.item.trail.kitetails': 'Two strings of paper bows behind you',
  'garage.item.trail.almanacmoth': 'Three soft lights that loop round you',
  'garage.item.trail.almanacember': 'A glowing column of embers off the runners',
  'garage.item.trail.staglights': 'Little lights that leap alongside you',
  'garage.item.trail.frostfeathers': 'Cream frost that drifts up and melts',
  'garage.item.trail.lavadrops': 'Glowing drops that arc off the runners',
  'garage.item.trail.papercranes': 'Folded paper cranes that climb in pairs',
  'garage.item.trail.skylanterns': 'Little paper lanterns that rise behind you',
  'garage.item.trail.pealrings': 'Cream paper rings that spread out from the sled',
  'garage.item.trail.gulls': 'Cream gulls that fly beside you, then peel away',
  'garage.item.trail.pinwheels': 'Paper pinwheels that spin and drift',
  'garage.item.trail.ch1trail': 'Fans of light off each carve',
  'garage.item.trail.ch2trail': 'Icicles that drop off the runners and burst',
  'garage.item.trail.ch3trail': 'Drops of light falling from the sled',
  'garage.item.trail.ch4trail': 'Cream blossoms that pop out and drift',
  'garage.item.trail.ch5trail': 'Little flames off the runners',
  'garage.item.trail.ch6trail': 'Small suns that roll beside you and fade',
  'garage.item.trail.ch7trail': 'Cream paper bows that tumble off',
  'garage.item.trail.ch8trail': 'Paper fans that flutter as they fall',
  'garage.item.trail.ch9trail': 'Thin crescents of light that tumble',
  'garage.item.trail.ch10trail': 'Round paper lanterns that bob and go out',
  'garage.item.trail.ch11trail': 'Little snowballs that roll off and burst',
  'garage.item.trail.ch12trail': 'Strings of paper stars off the sled',
  'garage.item.ornament.lamp': 'A cream paper lamp, lit',
  'garage.item.ornament.cowbell': 'A big cream and ink bell that swings',
  'garage.item.ornament.icefang': 'A curved cream tooth of frost',
  'garage.item.ornament.basaltcrown': 'Three warm stone columns, lit inside',
  'garage.item.ornament.papercrane': 'A folded cream paper crane',
  'garage.item.ornament.greatlantern': 'A tall lantern of lit paper',
  'garage.item.ornament.timingclock': 'A lit clock in a small wooden tower',
  'garage.item.ornament.lighthouse': 'A striped tower with its lamp lit',
  'garage.item.ornament.gablehouse': 'A snowy roof with a lit window',
  'garage.item.ornament.ch1orn': 'A cream sun disc',
  'garage.item.ornament.ch2orn': 'A ring of hanging icicles',
  'garage.item.ornament.ch3orn': 'A tall blue paper lantern with icicles',
  'garage.item.ornament.ch4orn': 'A sprig of three cream blossoms',
  'garage.item.ornament.ch5orn': 'A small iron brazier, lit',
  'garage.item.ornament.ch6orn': 'A wooden wheel with six spokes',
  'garage.item.ornament.ch7orn': 'Five little lanterns on a string',
  'garage.item.ornament.ch8orn': 'An open paper fan',
  'garage.item.ornament.ch9orn': 'A cream crescent moon',
  'garage.item.ornament.ch10orn': 'A round plum paper lantern, lit',
  'garage.item.ornament.ch11orn': 'A little snowman',
  'garage.item.ornament.ch12orn': 'A paper star lantern, lit',
  'garage.item.paint.natural': 'Oiled wood with its grain',
  'garage.item.paint.pine': 'Forest green, with a cream pinstripe',
  'garage.item.paint.glacier': 'Steel blue, with an ink pinstripe',
  'garage.item.paint.midnight': 'Night black, with cream stars on the tail',
  'garage.item.paint.plum': 'Deep plum slats in a cream frame',
  'garage.item.paint.cocoa': 'Walnut, with scrolls burnt into the ends',
  'garage.item.paint.snow': 'Snow-white slats in a walnut frame',
  'garage.item.paint.ash': 'Dark slate with a fine cream pattern',
  'garage.item.paint.almanacdusk': 'An old cream deck, ruled in ink',
  'garage.item.sound.runners': 'The hiss of steel on packed snow',
  'garage.item.sound.bells': 'Sleigh bells that ring on every turn',
  'garage.item.sound.timber': 'Creaking boards and a knock on every landing',
  'garage.item.sound.glass': 'Runners that ring like a glass',
  'garage.item.paint.kept': 'An old month’s paint, kept for you',
  'garage.item.sound.lantern': 'A warm hum that grows as your lantern fills',
} as const satisfies Deck;

export const tg = deckOf(GARAGE);

type Id = keyof typeof GARAGE;
const has = (k: string): k is Id => k in GARAGE;

/** A piece's one line by shelf and id ("scarf", "classic"); the data's own for a piece the deck does not hold. */
export function itemLine(shelf: string, id: string, fallback = ''): string {
  const k = `garage.item.${shelf}.${id}`;
  return has(k) ? tg(k) : fallback;
}

/** A sled's line, its move and its five parts, by its key (game/tracks.ts SLED_SHOP). */
export function sledLine(key: string, fallback: string): string {
  const k = `garage.sled.${key}`;
  return has(k) ? tg(k) : fallback;
}
export function sledHow(key: string, fallback: string): string {
  const k = `garage.how.${key}`;
  return has(k) ? tg(k) : fallback;
}
export function sledParts(key: string, fallback: readonly string[]): [string, string, string, string, string] {
  return [0, 1, 2, 3, 4].map((i) => {
    const k = `garage.tier.${key}.${i}`;
    return has(k) ? tg(k) : (fallback[i] ?? '');
  }) as [string, string, string, string, string];
}

/** Where a piece that is not the shop's comes from, in words a player knows yet (game/reached.ts): a mountain's set is
 *  said with its stars once they are named. */
export type From = { kind: 'almanac'; page: number } | { kind: 'set'; mountain: string; piece: number } | { kind: 'chapter'; name: string } | { kind: 'kept' };
export function fromWords(src: From, r: Reach | undefined): string {
  switch (src.kind) {
    case 'almanac':
      // (Page n comes with level n + 1: a fresh save is level 1.)
      return tg('garage.from.level', { n: src.page + 1 });
    case 'set':
      return r && !r.stars ? tg('garage.from.ride', { mountain: src.mountain }) : tg(src.piece >= 2 ? 'garage.from.setAll' : src.piece === 1 ? 'garage.from.setTwo' : 'garage.from.setThird', { mountain: src.mountain });
    case 'chapter':
      return tg('garage.from.month', { name: src.name });
    case 'kept':
      return tg('garage.from.kept');
  }
}
