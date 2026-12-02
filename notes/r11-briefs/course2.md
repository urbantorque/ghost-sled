You are the `course2` lane of round 11 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job is wave B's set pieces and places: **frame the three set pieces a sort still
misreads, finish the newer mountains' places, give run 1's set pieces a tell before the card, check the new sounds'
levels, and re-sort by 436's measure against the 90% bars.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r11-course2` on branch
`r11-course2`, cut from `round-11`. Read `notes/r11-lanes.md` first (all of it: the machine's section and wave B's
lines above all; one browser on the machine through the slot, shared by three lanes, so batch your stills; the heavy
slot for builds; CRLF, so edit with the Edit tool or node, never `sed -i`; the trailer; output under
`C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/course2/`; your port 4951). Then DECISIONS 435 and 436,
`notes/r11-course1.md` (all; section 7 is your list, section 4 the re-sort's method, and its capture and scoring
scripts are yours to reuse, taking the slot as they now do), `notes/r11-course0.md` section 5 (S10 and C2 with their
code locations), ART.md 14 and 15 and the mountains' sections, and the brief `prompts/round-11-learn-by-riding.md`
(section 2's marquee and course bars).

## What you own

`src/render/camera.ts` (the set pieces' framing only), `verbworld.ts`, `momentkit.ts`, `marqueeworld.ts`,
`climaxworld.ts`, `stagedress.ts`, `places.ts`, `landmarks.ts`, the newer mountains' pieces files, and
`src/audio/piecesounds.ts`. Shared (your own lines only): `world.ts`, `director.ts`, `sfx.ts`. The first2 lane owns
every word and which set pieces run 1 and 2 meet; the perf2 lane owns the warm and the scaler and may touch your hot
paths with small listed hunks. The sim is closed (436).

## The items

1. **S10, the three misread verbs framed:** the Caldera Leap, Ash Market and Petal Steps show the sled's air or a
   plain street at their beats, not the set piece's object. Draw the lens toward the verb's object at those beats,
   with limits of its own (course0's sketch used the legend look's 0.14 rad and moved nothing), never fighting the
   player's steering view; and keep the pool rider's landing ring out of Ash Market's frame before the peak.
2. **C2's place pieces on the newer mountains:** the Old Run's hotel front in the first straight, Gullhaven's squall
   arriving in the Geos, Gablefall's church behind the first roofs (course0 5), in their mountain's palette.
3. **Tells before the card on run 1's set pieces:** each set piece run 1 meets shows its object before its card
   (first2 lists which; read its notes when they land, or ask the main lane).
4. **The new sounds checked:** render each of piecesounds' steps, stings and machines offline (an
   OfflineAudioContext in the page, or the jukebox), and check peaks (no clipping, under the shared cues' peaks),
   loudness beside the shared stings, and that every machine is let go at its decision, a finish, a crash and a quit.
   Note which a human ear must still judge (LISTENING.md's route).
5. **The re-sort by 436's measure:** course1's method, the mean of three fresh critics, the same-stage pairs drawn from
   each stage's whole length. The bars: verbs 90%, same stage or not 90%; stages by mountain held at 100%. Iterate
   until they pass or you can say what stands in the way.
6. If time is left: S8 (the aurora's and the dawn's light beats) or C4 (Frostfang's second ravine as its own).

No new draw per set piece on Low (measure each); blind pairs for each look you change (the old picked in at most 1 of
3); the console clean.

## Deliver

Commits on `r11-course2` (green at each; the full suite in the heavy slot before your last); `notes/r11-course2.md`
with what changed per piece and place, the framing's limits, the sound check's table, the draws at Low, every hunk in a
shared file, the re-sort's scores per critic and their mean, the blind pairs, ART.md 14/15 text for the main lane, and
what is still short. Stop your server and close your browser at the end. Your final message: the re-sort against the
bars, what a player now sees and hears, and what the main lane must decide (each with your recommendation).
