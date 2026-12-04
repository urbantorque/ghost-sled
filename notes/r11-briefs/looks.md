You are the `looks` lane of round 11 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Two looks were left to be judged in motion before the round's quiet sitting (DECISIONS 436
and 437). You judge them, recommend, and change nothing a player sees.

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r11-looks` on branch
`r11-looks`, cut from `round-11` with qa merged (the main lane names the commit when it starts you); port 4937 for its
release build (`vite build` in the heavy slot, then `vite preview`). Read `notes/r11-lanes.md` first (all of it: its
machine rules are hard limits), then DECISIONS 436, 437 and 443 to the last, `notes/r11-smooth1.md` (the scaler's still
pairs), `notes/r11-perf2.md` sections 4 and 4b (the scaler's step), `notes/r11-course2.md` sections 1 and 5 (the three
misread set pieces and the re-sort's method), and ART.md 14. Your scratch files go under `shots/r11/looks/`.

## Yours

1. **The scaler's softer frame, in motion** (DECISIONS 436: "the quiet sitting judges the softer frame once more on
   moving captures"). smooth1's still pairs went to the full frame in 6 of 6 at both 0.85 and 0.72, and the scaler was
   kept on High and Ultra for the frame rate. Judge it as a player sees it: strips of four to six frames, 0.15 to 0.25 s
   apart, of the same stretch of a run ridden on the same seed and pilot, at High and at Ultra, 1280x720 and 1920x1080,
   on two mountains (one forest, one open). One side is the scale the game's scaler settles to on this laptop, the other
   held at full size (pin it from the page for the capture; do not change the game's code for it, and record how you
   pinned it). Three fresh critics with `scripts/playtest/blind-pairs.mjs --frames`, never told which side is which.
   Also record, for each case, the frame rate and the frames over 33 and 50 ms with and without the scaler, so the main
   lane sees what holding full size would cost.
2. **The three misread set pieces, in motion** (DECISIONS 437: Ash Market, the Caldera Leap and Petal Steps, misread
   by every sort since course0, "judged in motion at the quiet sitting"). Shoot each of the 21 set pieces as a motion
   strip (the card's moment through the peak to the win or the loss, six to eight frames) with course2's capture
   (`r11-course0-sp.js` through `r11-course2-ab.sh`, its plan), and run course2's sort (`r11-course2-sort.mjs`,
   `shots/r11/course2/sort-final/prompts/verbs.md` unchanged) with strips in place of the 3x2 stills: three fresh critics, scored by
   `r11-course1-score.mjs`. Report the verbs' score against 90% and course2's 83.3%, and whether the three are read
   right in motion.

Critics are fresh subagents (model opus, effort xhigh), given only the folder and a neutral question.

## Not yours

Any change to what a screen shows or when; the speed bars (the sitting follows you on the same machine: leave it
quiet); anything under `src/sim`, `src/bot` or `src/data/ghosts`; `npm run release` and publishing. If a capture needs a
debug hook, add it behind `?debug` only, in its own commit, with a test, and say so.

## Deliver

Commits on `r11-looks` (scripts, any debug hook), and `notes/r11-looks.md`: each check's method, its frames' folders, the
critics' picks and words, the frame-rate figures, and for each a recommendation: for the scaler, keep it as built, or
hold High (or Ultra) at full size, with the cost; for the set pieces, whether the 437 call stands. Stop your servers,
close your browser, hold no slot. Your final message: both results against their bars, and what the main lane must
decide, each with your recommendation.
