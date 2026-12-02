# Round 11, wave B: the course2 lane

The set pieces framed and the places finished (DECISIONS 436, `notes/r11-briefs/course2.md`): the lens drawn to the
three misread verbs' objects (S10), the newer mountains' place pieces (C2), tells before the card on run 1's set pieces,
the new sounds checked offline, and the re-sort by 436's measure. Written as the lane works; the newest findings are at
the end of each section.

Where the output is:

- Frames and raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/course2/` (git-ignored).
  - `plan-all.json` course1's plan (course0's catalogue with its pre-peak shots) and two frames a stage drawn from each
    stage's whole length (`st2-<mountain>-<stage>-p`, `-q`; seed 436), for "same stage or not" by 436's measure.
  - `base/` every frame at the round's base (42279cb, served from a checkout of its own on port 4952, so my edits never
    reach it); `v1/`, `v2/` ... each pass's frames, from a checkout of the pass's commit on 4953.
  - `look/` my own working sheets; `sort-*/` the re-sort's blind sets with their `keys/`, and `answers/` the critics'.
  - `sound-*.json` the offline renders of the pieces' sounds.
- Scripts: course0's capture (`r11-course0-sp.sh`, `.js`), run under this lane's names; `r11-course2-plan.mjs` (the
  plan), `r11-course2-sort.mjs` (the blind sets), `r11-course2-plays.ts` (a course's set pieces as the sim lays them),
  `r11-course2-sound.sh` (the sound check, through `render.js` and `probe.ts` `renderPieces`), `r11-course1-score.mjs`
  (scoring).

Nothing touches the sim. Every hook reads `sim.mo`, `sim.plays` and the director's beats, as the set pieces' worlds did.

A fault of mine to know: my first baseline capture ran against my own dev server while I edited, and Vite reloaded its
page (an aborted load, then a missing probe). I stopped it by the loop's own process id (no browser was left open), and
since then the old frames come from a checkout of the base and every pass's from a checkout of its commit.

## 1. The set pieces framed (S10)

A set piece's look (`camera.ts` `stepPiece`, fed by `VerbWorld.focus` through `MarqueeWorld.pieceShot` and one hunk in
`world.ts`). While one of three set pieces plays, the chase turns and tips toward its object:

- **Ash Market** (gates that swing): the next gate more than 12 m ahead, at its fire baskets' height, where the sway has
  it this tick. In from 85 m, whole from 60 m.
- **Petal Steps** (a stair): the next landing more than 8 m ahead, on the snow under its step's lip. In from 90 m, whole
  from 65 m.
- **The Caldera Leap** (surge): the forge gate at the lip until the last 30 m to it, then the far line to come down past,
  all through the flight.

The object is always the next thing the player steers for, so the look leads the steering and never pulls against it.

**Its limits** (its own, not the legend look's):

| Limit | Set piece look | Legend look (for comparison) |
| --- | --- | --- |
| Turn | at most 0.22 rad (12.6 degrees); none within 0.04 rad of straight ahead; 0.9 of the bearing past that | 0.14 rad, 0.06 dead, 0.8 |
| Tip | at most 0.16 rad up or down, only until the object sits between -0.30 and +0.42 of the screen's height (NDC) | a lift only, 0.16 NDC |
| The rider | never pushed above +0.10 NDC nor under -0.40 (the legend's floor), unless the plain chase had it there | -0.40 floor |
| Ease | in at 1.6/s, out at 1.1/s | 1.3 and 0.9 |
| Weight | the focus's own (0 to 1 by distance), and nothing level with the lens or behind it (in over 6 to 16 m of depth) | |
| Off | a tumble, the run's reveal, reduced motion, any lens but the chase; a phone takes half the turn and all the tip | the same, and in the air |

Unlike the legend look it holds in the air: a surge's object is the far line seen from the flight, and the vista already
looks down toward the landing, so the tip down agrees with it. Settled out (under 1e-4 rad) it is nothing: outside these
three set pieces the frame is the plain chase's to the bit.

**Ash Market's landing ring.** A perfect landing under a forge street's swinging gates (from 90 m before the set piece to
its end) throws a clean landing's snow, not the crater and its flat ring of powder: round the sled it lay as a stomp's
ripple, and two of course1's three critics read Ash Market as steps from it. The flash, the punch and the sound stay
(`world.ts`, the perfect landing; `VerbWorld.quiet`).

(Results below, as the passes land.)
