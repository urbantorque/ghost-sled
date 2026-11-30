You are the `teach1` lane of round 11 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job is milestone 1, T1 to T5: **build teach0's teaching map, as DECISIONS 435 has it,
so a new player learns the lantern, the boost, the ward, the combo and the charm gate while riding, and prove it on
the built game.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r11-teach1` on branch
`r11-teach1`, cut from `round-11`. Read `notes/r11-lanes.md` first (all of it, the build lanes' section above all; one
browser on the machine through the slot, shared, so batch; CRLF; the trailer; output under
`C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/teach1/`; your port 4910). Then DECISIONS 434 and 435,
`notes/r11-teach0.md` (section 7, the map, is your spec: its rules, triggers, words and "where each piece goes"),
`notes/r11-sheet.md`, the prototypes under `prototypes/r11/`, ART.md 10, and the brief `prompts/round-11-learn-by-riding.md`
(sections 2 "Learn it by riding" and 4 T1 to T5).

## What you own

`src/ui/hud.ts` and its CSS, `src/ui/hint.ts`, `src/game/hints.ts`, `src/game/reached.ts`, `src/game/charmpool.ts` (run
1's pool), the deck's `hint.ts`, `hud.ts` and `results.ts` (and a new deck file for "How to ride"), the results' points
line, the pause card's and settings' way into "How to ride", and the charm arches' tags (wherever the arch's label is
drawn; say which file). Shared with other lanes: `director.ts`, `beats.ts`, `app.ts`, `ui.ts`, `contract.ts` (your own
lines only). The mech1 lane adds the lamplit line and the ghosts' gift at the same time: it emits sim events
`{ type: 'mech', what: 'lamp' | 'lineOut' | 'lineLit' | 'gift', n, gain }` and writes its words in `src/ui/deck/mech.ts`.
Give your first-time tip system a slot for "the first lamplit line" and "the first gift" keyed on those events, with
placeholder words mech1 replaces; do not build the line's or the gift's look yourself.

## The items

1. **T1 The lantern made legible:** on the HUD from run 1 once steer, crouch and jump are done (or at its first lit
   cell), four things still; motes fly to it from lights taken and style moves landed; a cell lights with its own beat;
   the boost tip at the first quiet lit cell in the player's own key (keys, mouse, pad, touch); the first ward's card
   and a cracked cell; every later ward's callout never loses its slot (the 5-in-6 miss teach0 found).
2. **T2 The combo with a purpose:** the combo chip shows the charge its moves send; the first paid combo's card; the
   results' one points line saying where style points went.
3. **T3 First-time tips:** one system for every mechanic's first moment (the charm gate's "Ride through one" with arch
   tags replacing the 16-word offers line, drafting at the first wake from run 2, the line and the gift as above),
   one at a time, four words or fewer, never in a set piece's busiest second, a rider within 10 m or a danger card's
   second; a tip whose moment passed is dropped; each shown once a save (an optional save field).
4. **Run 1's arches** offer only charms that leave the lantern's rules alone (435).
5. **T4 "How to ride":** a sheet from the pause card and settings listing what has been taught, in the same words and
   glyphs; nothing new to the player.
6. **The word list:** "combo" and the lamplit line count; XP waits until reached (`reached.ts`); thirteen terms in the
   first ten runs. Update the plain test's term bar to 13 with a line saying why (435).
7. **T5 Proved on the built game:** capture runs 1 to 6 by keys and by touch on your branch, and have two fresh critics
   per form answer `notes/r11-sheet.md` from the captures alone, marked by two fresh markers. The bar: 9 of 10 on both
   forms. Blind pairs of your HUD frames against round 10's: the new picked in at least 2 of 3. A new-player critic
   scores the first five minutes: at least 8 of 10. Iterate until they pass or you can say what stands in the way.

## Deliver

Commits on `r11-teach1` (green at each: tsc and the tests you touched; the full suite in the heavy slot before your
last); `notes/r11-teach1.md` with what you built, each hunk in a shared file, the sheet's scores and the critics'
verdicts with their frames, ART.md 10 text for the main lane, and what is still short. Stop your server and close your
browser at the end. Your final message: the sheet's scores by form, the blind pairs, the critic's score, and what the
main lane must decide.
