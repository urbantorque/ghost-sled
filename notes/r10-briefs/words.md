You are the `words` lane of round 10 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job is milestone 0's W0: **list every word a player can read, propose the word list
and the new voice, and write section 2's "Plain" bars as scripts and tests that fail today.** The owner approves your
word list and voice sample at the round's one stop, and milestone 2 rewrites the whole game from them, so make them
concrete and usable.

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r10-words` on branch
`r10-words`. Read `notes/r10-lanes.md` in your worktree first; its rules hold (one browser on the machine through the
slot, shared with two other lanes; CRLF; the trailer; no edits to DECISIONS, README or ART; output under
`C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/words/`; your port 4920). Then read the brief
`prompts/round-10-ready-for-crazygames.md` (all; section 1 "Words", section 2 "Plain", section 4 W0 and W1 to W4,
section 6's slop list, section 8 items 2, 6 and 7 closely), ART.md 10 and DECISIONS 396, 399, 404 and 406 (round 9's
screens and their words). The review texts in the main checkout's `shots/r10/review/desk-screens.json` and
`phone-screens.json`, and round 9's capture JSON in `shots/r9/truth/`, hold what screens rendered at each save stage.

## The items

1. **Every player-facing string, listed.** A script (`scripts/playtest/r10-words.ts`, node only, no browser) that
   finds every string a player can read in `src/` (the copy files `momentcopy.ts`, `reelcopy.ts`, `hint.ts`,
   `charmcopy.ts`, `hints.ts`, and the strings inline in every screen, HUD, card, toast, aria-label, title attribute,
   notice and the platform layer), with its file and line, the screen and moment it shows (say how you decide that,
   and mark the guesses), whether it is a template with figures, and its word count. Use the TypeScript compiler API
   (it is in `node_modules`) rather than a regex, so template literals and string concatenation are caught; list what
   the script cannot tell (strings built from parts, names from data such as The Twelve and mountains). Output a JSON
   and a table counted by screen. Check it against the rendered text in the capture JSON: what rendered that the
   script missed. Write how to re-run it.
2. **The named things.** Every named game term a player can meet (the brief lists about 35: Rider Rank, gifts, the
   flame and its ember, charms and charm gates, lanterns, flow, "at stake", stars, medals, mastery, stickers, the
   Almanac and its chapters, contracts, missions, form, The Twelve, duels, the grudge, the rival, showdowns, the Daily,
   the Cup, the league, Trials, the Long Night, mirrors, hours, stage lines, tracks, sets, the Lantern Row, wards,
   dashes, stomps and perfects; find any it missed). For each: which screens name it, and in which run it first
   reaches a mid and a novice player (from the fixtures' captures at runs 1, 5 and 20, and the code's gates; say
   which is measured and which read from code). Count the distinct terms on screen in a player's first 10 runs today.
3. **The word list (for the owner).** Propose the at most 12 terms a player learns in the first 10 runs: what each
   system is called (a plainer name where the current one is a riddle, keeping save keys and ids untouched), the one
   short line that introduces it, and the moment it first matters. For every later system: what it is called, when it
   is reached, and the one line that introduces it then. Name the systems that should never name themselves on a
   screen before they are reached, and what a screen says instead.
4. **The voice, and a sample of 20 (for the owner).** Write the voice rules (plain, short, second person, present
   tense; verbs first on buttons; numbers with their words; no jargon before it is taught; British spelling) in the
   form ART.md 10 would take them, with a do and a don't for each. Then rewrite 20 real strings, each shown as before
   and after with its screen and id: the HUD callouts, a reward card, a first finish's button, a mission (no bare
   numeral), a rival's bio from The Twelve, a garage tier (five words or fewer), the sled's track line, a first-run
   hint, "What it paid" as a sum and one line, the screen-reader line with the double full stop, and the other faults
   section 1 quotes. Then have a fresh critic (`model: "opus"`, `effort: "xhigh"`, given only the after strings with
   their screens, told to read as a 12-year-old CrazyGames player) say what each means and what to do next; report the
   score and fix what it got wrong before you hand the sample to the owner.
5. **The plain bars, failing today, with today's figures.** From section 2 "Plain":
   - one copy deck: a test that fails when a screen renders text that is not from the deck (write it against the
     harness, `ui-harness.html` and `src/ui/harness.ts`, or as a browser script over the captures; say which and why),
     with today's share of strings in a deck;
   - the word list: a counter over a mid-1, mid-5 and mid-20 save's rendered screens that reports the named terms
     shown, against the bar of 12 in the first 10 runs;
   - short lines: no sentence over 14 words on any screen, HUD callouts at most 4 words, buttons at most 3, every
     number with its word; a detector, today's hits listed;
   - no slop: a script for section 6's list (poetic fragments in instructions, triplets for rhythm, "not X, but Y",
     stacked possessives, comma chains over 14 words, metaphors where a plain word works, em dashes, exclamation marks,
     Title Case sentences, jargon before it is taught, a numeral with no word). Say for each rule what it catches and
     what it cannot; today's hits by screen.
   Make the pure checks vitest tests marked `it.fails` and the browser ones scripts that print today's figures.
6. **A plan for W1 and W2.** Where the deck should live (one module, ids by screen, how templates with figures and
   plurals work, how it stays ready for translation without adding a language), how strings move into it screen by
   screen without breaking round 9's screen bars and tests, and the rewrite's order with a size for each part.
7. **Check section 1 "Words" line by line:** what is right, what is wrong, what it missed, with the file and line.

## Deliver

Commits on `r10-words`; `notes/r10-words.md` with the string count by screen, the named terms table, the proposed word
list, the voice rules, the 20-string sample with the critic's score, the bars and today's figures, the W1 and W2
plan, the line-by-line check, and how to re-run everything. Write the word list and the sample into your notes as soon
as they exist: the sketch lane writes its prototype pages' copy from them. Your final message: the count, the word
list, the voice rules, the sample (before and after), today's figures on every bar, and what the owner must decide.
