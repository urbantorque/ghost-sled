You are the `sketch` lane of round 10 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js; the art direction is "Alpenglow Gouache", ART.md). Your job is the design half of
milestone 0's D0: **sketch, as working prototype pages, the new HUD, the first minute's teaching and the first
results**, for the owner to approve at the round's one stop. Milestone 3 builds the game's HUD, teaching and results
from your pages, so make them precise: real sizes, real states, real copy.

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r10-sketch` on branch
`r10-sketch`. Read `notes/r10-lanes.md` in your worktree first; its rules hold (one browser on the machine through the
slot, shared with two other lanes; CRLF; the trailer; no edits to DECISIONS, README or ART; output under
`C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/sketch/`; your port 4950). Then read the brief
`prompts/round-10-ready-for-crazygames.md` (all; section 1 "Design", section 2 "Clear" and "Plain", section 4 D0 and
D1 to D3, section 6, and section 8 items 3 and 8 closely), ART.md all of it (1 is locked; 10 is the UI), DECISIONS
391, 396, 399, 404 and 406 (round 9's title and results design and how its prototypes ran), `prototypes/r9/` (how
round 9's pages were built and served), and the review frames in the main checkout's `shots/r10/review/` (above all
`desk-02`, `desk-03`, `desk-04`, `desk-12`, `desk-14`, `desk-15` and the phone's). Read the HUD's code
(`src/ui/` and where `app.ts` drives it), the hint pills (`hint.ts`, `hints.ts`), the input layer
(`src/game/input.ts`, `pad.ts`, the touch controls) and the results' code before you design.

Two other lanes work beside you and write notes you should read as they land (in their worktrees,
`.claude/worktrees/r10-play/notes/r10-play.md` and `.claude/worktrees/r10-words/notes/r10-words.md`): the play lane
lists every HUD element and card and when it shows, at CrazyGames' sizes; the words lane proposes the word list and
the voice. Start from the code and the review frames; take their lists and voice in as they arrive, and say in your
notes which version of each you used.

## The items

1. **The HUD.** A prototype page under `prototypes/r10/hud/` over captured frames of the game (desk and phone, a first
   ride and a run-50 ride mid-carve; capture fresh ones if the review's are not enough, with your own session in the
   slot): position and time lead, the score secondary (section 8 item 3's default), at most four things always on
   screen, everything else shown when it matters and gone within 2 s, at most one card at a time, callouts in one
   place and one style, the lantern meter explained by its first use, combos and "at stake" only when they are about
   to matter and in words a player knows. The flow trail and rider should not hide the course ahead: say what the
   camera or the trail would change, as a note for milestone 1 (the HUD page does not change the scene). States to
   show: a first ride's quiet HUD, a duel, a combo about to pay, a set-piece card, a near-finish, and the phone. Lay it
   out at 1280x720, 907x510, 800x450 landscape (touch, with the touch controls drawn), 1080x607, 1920x1080 at DPR 1, and
   the 390x844 portrait phone.
2. **The first minute's teaching.** A prototype page under `prototypes/r10/first-minute/`: steer, pop and crouch taught
   on the snow, one prompt at a time, at the moment each is needed, with keyboard and touch glyphs (and the pad's if
   the game supports one), skippable and never blocking. A storyboard of the first 20 s by second (what the course
   offers, what prompt shows, what makes it go), what happens when the player does or does not do the thing, and what
   the second run teaches (the lantern) and the third. Glyphs drawn procedurally (no image or font files). The copy
   from the words lane's voice; three words or fewer a prompt.
3. **The first results.** A prototype page under `prototypes/r10/results/`: a first finish whose one button is Run
   Again (or the obvious next goal), its reward card naming only something the player already understands, the
   secondary buttons cut back, "What it paid" as a sum and one line. Also a run-5 and a run-50 results, to show the
   same screen grows as systems arrive. At the same sizes as the HUD.
4. **One card system, as a sheet.** A page under `prototypes/r10/cards/`: one size scale, one icon set, one motion
   for set pieces, rewards, notices and toasts, and the rule for at most one card at a time during a run. This feeds
   milestone 3's D3; keep it short.
5. **Judged.** Each page judged by fresh critics (`model: "opus"`, `effort: "xhigh"`, given only ART.md, your frames and
   today's matching frames from the review, unlabelled and in seeded order, and a neutral question: which reads more
   clearly to a new player, and what would they do next). Fix what they find, worst first, and run a second round.
   Then the web-design-guidelines check on the pages. Shoot every page at every size, and look at your own frames.

## Deliver

Commits on `r10-sketch`; the pages under `prototypes/r10/` (served by the dev server as round 9's were, with a short
index page), `notes/r10-sketch.md` with each design's rules (sizes, placements, timings, states, copy), what changed
after each critic round and the scores, the notes for milestone 1 and 3 (what the game must change to match, by file),
what you could not decide, and where the frames are. Stop your server and close your browser at the end. Your final
message: each design in a few lines, the critics' scores, the links (paths) to the pages, and what the owner must
decide.
