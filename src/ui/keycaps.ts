// Round 10: the printed key for a code on the player's own keyboard layout (navigator.keyboard, Chromium; a refusal
// keeps the default), for the lessons' keycaps (hint.ts) and the HUD's boost cap (hud.ts) alike, so both print the
// same letter (KeyA is Q on an AZERTY keyboard). Moved here from hint.ts by the deck3 lane, so the HUD can read it
// without importing the lessons (hint.ts imports hud.ts).

export type KeyCode = 'KeyA' | 'KeyD' | 'KeyE';

const printed = new Map<string, string>();
{
  const kb = typeof navigator !== 'undefined' ? (navigator as Navigator & { keyboard?: { getLayoutMap?: () => Promise<Map<string, string>> } }).keyboard : undefined;
  try {
    void kb
      ?.getLayoutMap?.()
      .then((m) => {
        for (const code of ['KeyA', 'KeyD', 'KeyE']) {
          const v = m.get(code);
          if (v && v.length === 1 && /\p{L}/u.test(v)) printed.set(code, v.toUpperCase());
        }
      })
      .catch(() => undefined);
  } catch {
    // (An iframe without the keyboard-map permission throws: the defaults stand.)
  }
}

/** The key a code prints on the player's layout, or the code's own letter ("E"). */
export const keyOf = (code: KeyCode): string => printed.get(code) ?? code.slice(3);
