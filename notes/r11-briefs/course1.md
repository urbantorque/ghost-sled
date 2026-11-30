You are the `course1` lane of round 11 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job is milestone 4, C1 to C3: **make each set piece and each stage read as its own,
in course0's ranked order (DECISIONS 435), and prove it with the blind re-sort.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r11-course1` on branch
`r11-course1`, cut from `round-11`. Read `notes/r11-lanes.md` first (all of it, the build lanes' section above all; one
browser on the machine through the slot, shared, so batch your stills; the heavy slot for builds; CRLF; the trailer;
output under `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/course1/`; your port 4950). Then DECISIONS 434 and
435, `notes/r11-course0.md` (all; section 5, the plan with its code locations, is your spec), course0's contact sheets
and blind sets in `shots/r11/course0/`, its sketches on the `r11-course0` branch (`?debug&c11`; the beam by day was the
one picked), ART.md 15 and the mountains' sections, and the brief `prompts/round-11-learn-by-riding.md` (section 2's
marquee and course bars, section 4 C1 to C3).

## What you own

`src/audio/sfx.ts`'s set-piece cues and `cues.ts`, `src/render/verbworld.ts`, `momentkit.ts`, `legendworld.ts`,
`climaxworld.ts`, `marqueeworld.ts`, `spirit.ts`, the new mountains' pieces files (`gullhavenpieces.ts`,
`oldrunpieces.ts`, Gablefall's), and the stages' landmarks and dressing wherever they live (say which files). Shared
(your own lines only): `world.ts`, `director.ts`, `marquee.ts`, `finales.ts`. The smooth1 lane owns `world.ts`'s warm,
prime and `beginRun`, the terrain and the snow; the mech1 lane adds the lamplit line's render in a new file and its
sounds beside your cues. The sim is closed to you: nothing here changes a ride.

## The items, in course0's order

1. **A sound of its own for each verb:** the ten silent pieces voiced while they play, a sting of its own at each verb's
   win and loss, and the machines heard. No frame cost.
2. **A win and a loss in each set piece's own objects** (particles and pooled props, at most one draw).
3. **The alike clusters split:** each verb its own hanging thing instead of the shared lantern on a wire (gates, steps,
   shatter and the climax strings); the lighthouse's beam by day; the Labyrinth a split ghost to beat; Gablefall's
   roofs apart from the Washing Lines; the Lighthouse, Sea Stacks and the Great Geo three approaches.
4. **Each stage line marked:** each stage opens on its own place, in sight from its threshold.
5. **The three newer mountains' stages dressed:** hotel, Labyrinth and lake; lighthouse, squall and the Great Geo's
   column; church, market and river.
6. **Tells before the card** for the 16 of 24 set pieces that show none.
7. **The five's finishes as five places.**
8. **C3 the re-sort:** course0's method (the 3x2 sheet with the frame before the peak; a critic that has not seen the
   strips for "same stage or not") against section 2's 90% bars, on your branch's frames. Iterate until they pass or
   you can say what stands in the way. Gullhaven's stage 2 shape opens only if the re-sort still cannot tell its Cape
   from its Geos, and then as the main lane's call.

No new draw per set piece on Low (measure each); blind pairs for each look you change (the old picked in at most 1 of
3); the console clean.

## Deliver

Commits on `r11-course1` (green at each; the full suite in the heavy slot before your last); `notes/r11-course1.md`
with what changed for each verb and stage, the draws at Low, every hunk in a shared file, the re-sort's scores, the
blind pairs, ART.md 15 text for the main lane, and what is still short. Stop your server and close your browser at the
end. Your final message: the re-sort's scores against the bars, what a player now sees and hears, and what the main
lane must decide.
