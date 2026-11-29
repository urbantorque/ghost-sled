# Round 10, the deck3 lane (W4's last rounds, and what DECISIONS 425 decided)

Status: in progress. The six changes DECISIONS 425 decided from deck2's section 9 are in (section 1). Reader round 5
runs on them (section 2). The brief is `notes/r10-briefs/deck3.md`; the method is deck2's (`notes/r10-deck2.md` 6).

## 1. What DECISIONS 425 decided, as built

Each in its own commit on `r10-deck3`, from `16e34f8`.

- **The lantern keeps its name on the HUD from run 3 on** (`118e209`). The word beside the cells (under the touch
  button) is "Lantern" on every run it shows (`hud.lantern`). Once the boost is taught, the key cap says what the key
  does: "E Boost" (`hud.lantern.boost`, `'{key} Boost'`). The letter is the player's own layout's: the lessons' layout
  map moved from `hint.ts` to a small `src/ui/keycaps.ts`, which both read (`hint.ts` imports `hud.ts`, so the HUD
  could not import the lessons). The pad's cap stays the round "X"; a round face cap has no room for a word. The layout
  is the hud and sizes lanes' as they left it: the pill is a word and a cap wider (section 6).
- **The charm offers line** (`58cef67`): "Ride through a charm: Drift Drum (faster drifts) · Guardian Wisp (a free
  hit) · Paper Kite (grabs pay)". Four words before the list say what the three are and how to take one. Each gist is
  in brackets, so the line holds one colon, not four. When it shows stays the first lane's (never on a first ride).
- **Lanternfall's two ways in, named together** (`57b4a8f`). Level 22 is the Almanac's page 21 and one
  (`twelve.ts LANTERNFALL_LEVEL`).
  - The quiet line: "Lanternfall: level 22 or 6 more of The Twelve" (nine words, the line's limit: "beat" is left to
    The Twelve's room, which teaches it).
  - The chip's lock (its title and read-out): "Reach level 22 or beat 6 more of The Twelve to unlock". The title reads
    both figures back from it (`title.ts lockOf`).
  - The Twelve's hook: "Beat 11 more or reach level 22 to open Lanternfall".
  - The level rewards row, until it is yours: "Lanternfall, open to ride (or beat 11 of The Twelve)".
  - Before run 3 the lock still says "Opens later in the game": neither way is named there.
- **Details names every gift the run paid** (`f9ba534`). Under the sum row ("+57 gifts from the run") and its XP line,
  a line each: "+70 gifts from level 17", "+80 gifts from a mission", "+40 gifts for your medals and place here" (the
  ladder's prizes; "for the fastest time here" for its top prize), "+20 gifts for 2 new stars" (before run 13, "for 2
  goals on Frostfang Glacier"), "+100 gifts for beating Bram Oakhollow", "+100 gifts for day 7 of riding", then
  "207 gifts in all". `src/ui/paid.ts` says only what the game already credited (app.ts, ladder.ts, rank.ts,
  settle.ts); a prize of gifts is said there, not under Opened. Nothing says "ladder" or "star" before its run.
- **The level reward card shows the level whose reward it is** (`f908af1`). The fault was the model's, in
  `src/ui/sequence.ts storyReward`: the kicker took the higher of the reward's page and the bar's page, so a reward
  listed under level 17 said "Level 18" when its page had waited a run (the one-a-run pace), and a new mountain's hour
  told late (`almanac.ts owedRewards`) said "A level reward" with no level gained. Now a reward of the level the bar
  stands at says "Level 18" alone, as before, and any other says "Level 17 reward" over the bar's own "Level 18". A
  mountain's set and the riders' mirror keep their own kicker.
- **The mid-2 and mid-10 fixtures** (`2714a52`): `r9-fixtures.ts --pilots mid --runs 10 --at 2,10`, byte for byte
  the deck2 lane's copies. `tests/devsave.test.ts` holds thirteen.

One fault found on the way, not this lane's: `tests/decknames.test.ts` failed on `round-10` at `16e34f8`. The boot
veil (the main lane's `7117960`, before deck2's merge) read `this.mountain.name`, a closed display field. It reads
`mountainName(id)` now (`b501873`).

## 2. The reader rounds

(Round 5 follows.)

## 7. Every hunk in a shared file

Line numbers are the base's (`16e34f8`).

### `src/game/app.ts`

| Line | Hunk |
|---:|---|
| 528 | The boot veil's name: `mountainName(this.mountain.id)`, not `this.mountain.name`. |

### `src/ui/hud.ts` (load2 is moving it behind a seam)

| Line | Hunk |
|---:|---|
| 7 | `import { keyOf } from './keycaps'` (after `./icons`, clear of load2's `./rects` import). |
| 241 | A field: `private readonly lanKey: Txt`. |
| 448 | The lantern's comment: "Lantern" and "E Boost". |
| 455-461 | The key cap is made from `hud.lantern.boost` with `keyOf('KeyE')`, kept as `lanKey`. |
| 585 | `show()`: the word is `hud.lantern` on every run, and the cap's letter is read again (the layout map answers late). |
| 617-622 | `setBoostTaught()`: its comment; the line that set the word to "Boost" is gone. |
| 1008 | The read-out's key: `keyOf('KeyE')`. |

### `src/ui/results.ts` (load2)

| Line | Hunk |
|---:|---|
| 8 | `import { paidLines } from './paid'`. |
| 486 | Details' paid section: `for (const l of paidLines(m, reach)) lines.push(notP(l))`. |
| 488 | Opened leaves out a prize of gifts (`r.kind !== 'gifts'`): paid.ts says it. |

### `src/ui/title.ts` (load2)

| Line | Hunk |
|---:|---|
| 589-596 | `lockOf` reads the new lock ("Reach level 22 or beat 6 more ...") and returns the level with the count. |
| 664 | A pressed chip's aim passes the level. |
| 673-677 | Lanternfall's aim: the locked chip found by its parsed lock, not by `/Twelve/`, and its level passed. |
| 692-697 | `twelveAim(n, level, name, r)` and its comment. |

### `src/ui/style.css` (the sizes lane's sheet)

| Line | Hunk |
|---:|---|
| 1699 | A comment only: the touch lantern's word is "Lantern" on every run. |

No hunk in `ui.ts`, `menus.ts`, `contract.ts`, `save.ts`, `spineview.ts` or `vite.config.ts`.

### Other files outside the deck

- `src/ui/keycaps.ts` (new), `src/ui/paid.ts` (new).
- `src/ui/hint.ts`: the layout map moved out to `keycaps.ts`, imported back.
- `src/game/charmcopy.ts`: the offers line wraps its list in `charm.offers`.
- `src/game/twelve.ts`: `LANTERNFALL_LEVEL`; the lock and the hook pass it.
- `src/ui/books.ts`: the level rewards row names The Twelve beside Lanternfall's level until it is yours.
- `src/ui/sequence.ts`: the reward card's kicker and its `own` flag.
- `src/ui/harness.ts` (dev): Lanternfall's lock in the new words.

## 8. Tests whose words changed

Each in the commit that changed the words, with why in a comment beside it:

- `58cef67`: `r8play` (the offers line, and its fit sum with the ask).
- `57b4a8f`: `r9words`, `reached`, `twelve` (Lanternfall's lock, aim and hook).
- `f908af1`: `r10first` (the reward card's own level).
- `2714a52`: `devsave` (thirteen fixtures).
- New: `tests/r10paid.test.ts` (Details' gifts).
