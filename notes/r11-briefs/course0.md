You are the `course0` lane of round 11 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job is milestone 0's C0: **catalogue every set piece and every stage as a player sees
and hears them, find which feel alike, and plan small refinements that make each read as its own.** Milestone 4 (C1 to
C3) builds from your plan, so make each refinement concrete: what changes, where in the code, and what it costs.

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r11-course0` on branch
`r11-course0`. Read `notes/r11-lanes.md` in your worktree first; its rules hold (one browser on the machine through the
slot, shared with two other lanes, so batch; the heavy slot for builds and lab sweeps; CRLF; the trailer; no edits to
DECISIONS, README or ART; output under `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/course0/`; your port
4950). Then read the brief `prompts/round-11-learn-by-riding.md` (all; section 1 "Depth", section 2's marquee and
course bars, section 4 C0 and C1 to C3, section 8 item 6 closely), DECISIONS 433 (the owner has handed the calls to the
main lane), ART.md 15 and the mountains' sections, DECISIONS 405 (round 9's sort across all eight), and the code:
`src/sim/moments.ts` (the 21 verbs, their variants and legends), `src/game/marquee.ts`, `finales.ts` and `shots.ts`,
`src/render/momentkit.ts`, `verbworld.ts`, `legendworld.ts`, `climaxworld.ts` and `marqueeworld.ts`, the audio's set
piece cues (`src/audio/sfx.ts`, `cues.ts`, `music.ts`), and the courses: `src/sim/course.ts`, `courseparts.ts`,
`mountains.ts` and each new mountain's own file, with the lab `scripts/playtest/r9-courses.ts` and `r9-courselib.ts`.

## The items

1. **The set pieces, catalogued.** For each of the 21 verbs on every mountain it appears on: frames at its approach
   (the tell), its peak and its end (won and lost), and what the player hears (the cues the audio code plays, named and
   described from the code: you cannot listen). Stills on a virtual clock (round 10's qa stills or `stills.js`) on the
   release build or the dev server, High, 1280x720. A contact sheet per verb.
2. **The stages, catalogued.** For each mountain, every stage at its start, middle and end, with the stage's name and
   the course's shape there from the code (the parts in order). The lab's course measures per stage (turns, width,
   hazards, air, the parts used): which stages repeat a shape, and which repeat back to back.
3. **Sorted blind.** A fresh critic (opus, extra effort, given only the frames) sorts the set pieces by verb and names
   which two look most alike; another sorts stages by mountain and says which stages of one mountain it can't tell
   apart. These are today's scores against section 2's 90% bars.
4. **The plan.** For each set piece and stage that reads alike or doesn't read at all, a small refinement: its approach
   tell, its camera beat, its light, its sound sting, its win moment; a stage's landmark and dressing, a mountain's
   signature stretch; the order of stages so no shape repeats back to back. Each with where it lives in the code, its
   frame cost at Low (estimate, then measure the larger ones), and whether it touches the sim. Render-side first.
5. **Course shapes, argued on evidence.** The owner has handed the calls to the main lane (DECISIONS 433), so the
   five's courses may open if the gain is worth it. Say what a shape change on the five would give (the lab's measures,
   the critic's sort) and what it costs (every saved best and ghost on that course archived, `tests/five.test.ts`
   recaptured, the pools generated again). Recommend.
6. **Sketch the best three.** Before and after frames (an edit over a capture, or a debug-only change in your worktree)
   for the three refinements you rank highest, judged blind by a fresh critic: which reads as more its own.

## Deliver

Commits on `r11-course0`; `notes/r11-course0.md` with the contact sheets' index, the stage table, the critics' sorts and
scores, the plan ranked by gain against cost, the course shapes argument with your recommendation, and the sketches'
blind results. Keep frames under `shots/r11/course0/`. Stop your server and close your browser at the end. Your final
message: today's sort scores, the alike pairs, the plan's top items, your recommendation on course shapes, and what the
main lane must decide.
