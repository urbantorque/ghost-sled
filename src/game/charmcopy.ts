import { CHARMS } from '../sim/charms';
import { charmName, charmWords, nm } from '../ui/deck/names';

// Round 8, G2: what a charm does, in a few words, for the callout as it is taken ("Owl's Breath: near misses"). The
// books' line is the long one; the offers line as a gate comes up says each arch's gist, left to right. Round 10: the
// words are the names deck's (`charm.<key>`, `charm.<key>.gist`), by the charm's key: the boost is the act and the
// lantern the meter, never a dash or a ward.
//
// Pure: no DOM, render or audio imports.

const keyOf = (id: number): string => CHARMS[id]?.key ?? '';

/** Its gist, two or three words, for the offers line as a gate comes up ("faster drifts") and the take's callout: a
 *  choice the player cannot read is not a decision. */
export function charmGist(id: number): string {
  return charmWords(keyOf(id), 'gist');
}

/** The offers line as a gate comes up, left to right as its arches stand: what they are and how to take one, then each
 *  charm's name and gist ("Ride through a charm. Drift Drum (faster drifts) · ..."). */
export function offersGistLine(offers: readonly number[]): string {
  const list = offers
    .filter((id) => id >= 0 && CHARMS[id])
    // (A gist's words are joined by non-breaking spaces, so a phone's three lines never break inside its brackets:
    // "Guardian Wisp (a" over "free hit)" in round 7's frames.)
    .map((id) => nm('charm.offer', { name: charmName(keyOf(id)), gist: charmGist(id).replace(/ /g, ' ') }))
    .join('  ·  ');
  return list ? nm('charm.offers', { list }) : '';
}

/** The take's callout: the charm's name and its gist (four words or so: the callout line's). */
export function charmTakeLine(id: number): string {
  if (!CHARMS[id]) return '';
  const gist = charmGist(id);
  return gist ? nm('charm.take', { name: charmName(keyOf(id)), gist }) : charmName(keyOf(id));
}
