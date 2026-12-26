import { type Deck, deckOf } from './index';

// Today's Race in words (DECISIONS 520): its place on the title, the three tries, the times to beat beside the button, its
// results, and the picture and message a friend gets. The voice is ART.md 10's: plain words, every figure with its word.

export const TODAY = {
  'today.title': 'Today’s Race',
  'today.back': 'Mountains',
  'today.backAria': 'Back to the mountains',
  // ---- the way in, on a mountain's title
  'today.pill': 'Today’s Race: {hill}',
  'today.pill.new': 'New hill today: {hill}',
  'today.pill.left': { one: 'Today’s Race: 1\u00A0try left', other: 'Today’s Race: {n}\u00A0tries left' },
  'today.pill.done': { one: 'New hill in 1\u00A0hour', other: 'New hill in {n}\u00A0hours' },
  'today.pill.beaten': 'Today’s Race: {name} beat you by {gap}',
  'today.pill.aria': '{text}. Everyone rides {hill} on the {sled}.',
  'today.pill.beatenAria': '{name} beat you by {gap} in Today’s Race on {hill}',
  // ---- the one line under the hill's name
  'today.line': { one: 'Everyone rides the {sled} today. New hill in 1\u00A0hour.', other: 'Everyone rides the {sled} today. New hill in {n}\u00A0hours.' },
  'today.line.before': 'Yesterday you beat {beat}\u00A0of\u00A0{of}\u00A0ghosts. Today everyone rides the {sled}.',
  'today.line.done': { one: 'You have ridden all three tries. New hill in 1\u00A0hour.', other: 'You have ridden all three tries. New hill in {n}\u00A0hours.' },
  'today.veil': 'Everyone rides the {sled} today',
  // ---- the three tries
  'today.tries.aria': 'Your three tries',
  'today.try.1': 'First try',
  'today.try.2': 'Second try',
  'today.try.3': 'Last try',
  'today.try.ready': 'Ready',
  'today.try.none': 'No finish',
  'today.try.later': 'Not ridden yet',
  'today.try.bestAria': '{time}, your best today',
  // ---- the times to beat
  'today.rows.aria': 'Times to beat today',
  'today.row.friend': 'sent you this',
  'today.row.you': 'You',
  'today.row.youWhat': 'best today',
  'today.row.half': 'Top half',
  // (The day's riders are the game's own ghosts, stored with it: said so, never as other players.)
  'today.row.halfWhat': 'of the {n}\u00A0ghosts',
  // ---- the one button, on the title and on the results
  'today.go.ride': 'Ride',
  'today.go.again': 'Ride Again',
  'today.go.second': 'Second Try',
  'today.go.last': 'Last Try',
  'today.go.share': 'Share',
  'today.go.home': 'Mountains',
  'today.why.friend': '{gap} to beat {name}',
  'today.why.friendTime': 'Beat {name}’s {time}',
  'today.why.friendBare': 'Beat {name}',
  'today.why.half': '{gap} to the top half',
  'today.why.halfTime': 'The top half starts at {time}',
  'today.why.best': 'Beat your {time}',
  'today.why.first': 'You have three tries',
  'today.why.share': 'A link to race your ghost',
  'today.why.home': { one: 'There is a new hill in 1\u00A0hour', other: 'There is a new hill in {n}\u00A0hours' },
  'today.go.aria': '{verb}. {why}',
  // ---- three, two, one
  'today.count.go': 'Go',
  // ---- the results
  'today.left': { one: 'Best today {time}, 1\u00A0try left', other: 'Best today {time}, {n}\u00A0tries left' },
  'today.leftNone': { one: 'No finish yet, 1\u00A0try left', other: 'No finish yet, {n}\u00A0tries left' },
  'today.card.best': 'Best today',
  'today.card.beat': 'You beat {beat}\u00A0of the {of}\u00A0ghosts here.',
  'today.save': 'Save Picture',
  'today.save.aria': 'Save the picture of your best ride today',
  // ---- the picture and the message
  'today.pic.head': 'Ghost Sled, {date}',
  'today.pic.who': '{name} on {hill}, on the {sled}',
  'today.pic.key': 'Green for the narrow track, pale for the wide one, red for a fall.',
  'today.pic.alt': 'Your best ride today: {time} on {hill}, in ten squares',
  'today.share.title': 'Race me on {hill}: {time}',
  'today.share.text': 'Ghost Sled, {date}\n{hill} on the {sled}: {time}',
  'today.toast.copied': 'Copied. Paste it to a friend.',
  'today.toast.copiedWhat': 'Your time, your ten squares and a link to race you',
  'today.toast.saved': 'Picture saved',
} as const satisfies Deck;

export const ty = deckOf(TODAY);
