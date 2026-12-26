import type { MountainCard } from './contract';

// The pictures of the mountains: frames of the game itself (scripts/posters.js takes them), a small file a look. The
// rooms lead with one (posters.ts), and the title's loading card holds the one it is on its way to (title.ts).

const PICS = import.meta.glob('../assets/posters/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** A look's picture, or null where none was taken: the wide one, or the one taken for an upright screen. */
export function posterUrl(look: MountainCard['biome'], tall = false): string | null {
  return PICS[`../assets/posters/${look}${tall ? '-tall' : ''}.webp`] ?? null;
}
