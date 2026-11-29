# Round 10, the first lane (D1 and the first results)

Status: started. The plan and the lane's edges are here first, so the other lanes can read them while this one works.

## What this lane builds

- **The teaching.** One lesson at a time, three words or fewer, by run: run 1 steer, "Hold to crouch" on the first
  straight, "Release to jump" from 1 s before a lip while held; run 2 the boost; run 3 the landing; run 4 on, one new
  lesson a run (drift, spin, flip, riding behind ghosts). Keys, mouse, touch and pad glyphs. The keycaps print the
  player's own layout where the browser says it. Skippable by today's Control Hints switch; nothing pauses.
- **Run 1's words.** The charm arch says nothing on run 1.
- **The first results.** One button, Run Again, its reason the next mountain's ghosts. The card names the next
  mountain, the ghosts passed and the gifts. Home and Details quiet. The Daily is never the button before run 3.
- **Details.** "What it paid" as a sum and one line; the faults `notes/r10-words.md` 7 lists for these screens.
- **The level from 1** on the results and Details (display only).

## Where this lane's edges are (for the hud and deck lanes)

- **The thumb rings on touch are this lane's.** They are drawn in the hint layer (`src/ui/hint.ts`, its CSS in
  `src/ui/hint.css`), as today's touch zones are: the two rings at their resting places, each wearing its word until
  its zone is used, and a lesson standing over its ring. The hud lane draws the lantern button; the touch boost
  lesson points at whatever `.gs-lantern` box is on screen, so it follows the button wherever the hud lane puts it.
- **The lesson lane** is the foot of the screen: keys and pad centred under the rider for steer, from 61% across for
  every other lesson. The hud lane's callout line and card slot should keep out of the bottom 16% on a desk.
- **The hint layer keeps its own CSS** (`hint.css`, new class names). Today's `.gs-hint` and `.gs-zone` rules in
  `style.css` are left in place, unused, so this lane makes no hunk in the hud lane's stylesheet. The main lane can
  delete them after the merge.
- **The director's charm lines** on run 1 are dropped in `src/game/director.ts` (the gate's offers line and the take
  line; the beats still fire, without words). Every other run 1 callout (stomps, the rival call, showdowns) is the
  hud lane's.

## Shared files: every hunk

(Filled in as they are made.)
