import { type Deck, deckOf } from './index';

// Photo mode's words (round 10, wave B, after the cg lane taught Backspace there): its controls, a button's verb first,
// and its help in the words of the input in use: the thing to press in bold, then what it does.

export const PHOTO = {
  'photo.aria': 'Photo mode',
  'photo.title': 'Photo',
  'photo.lens': 'Lens',
  'photo.tilt': 'Tilt',
  'photo.grid': 'Grid',
  'photo.gridAria': 'Grid: lines in thirds over the picture',
  'photo.focus': 'Focus',
  'photo.focusAria': 'Focus on the rider',
  'photo.reset': 'Reset View',
  'photo.done': 'Done',
  'photo.save': 'Save Photo',
  'photo.card': 'Save With Card',
  'photo.cardAria': 'Save the photo with a card of your run and your name',
  // ---- the help: what moves the view
  'photo.help.oneFinger': 'One finger',
  'photo.help.twoFingers': 'Two fingers',
  'photo.help.tap': 'A tap',
  'photo.help.leftStick': 'Left stick',
  'photo.help.rightStick': 'Right stick',
  'photo.help.triggers': 'Triggers',
  'photo.help.drag': 'Drag',
  'photo.help.rightDrag': 'Right-drag',
  'photo.help.wheel': 'Wheel',
  'photo.help.turns': ' turns',
  'photo.help.moveZoom': ' move and zoom',
  'photo.help.hides': ' hides this',
  'photo.help.moves': ' moves',
  'photo.help.zoom': ' zoom',
  'photo.help.zooms': ' zooms',
  'photo.help.saves': ' saves',
  'photo.help.leaves': ' leaves',
  // ---- the lens and the tilt as they read
  'photo.mm': '{n} mm',
  'photo.mmAria': '{n} millimetres',
  'photo.level': 'Level',
  'photo.tiltLeft': '{n}° left',
  'photo.tiltRight': '{n}° right',
  // ---- a photo saved, or not
  'photo.saved': 'Saved {name}',
  // (An error says the next step, as the reel's toasts do.)
  'photo.notSaved': 'The photo could not be saved. Try again.',
} as const satisfies Deck;

export const tph = deckOf(PHOTO);
