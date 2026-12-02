# Round 11: the new player's sheet

The fixed question sheet of the brief's section 2 ("A new player knows the mechanics by run 5"), written once, before
any critic read a capture, so every reading of it (today's baseline, the prototypes' storyboard, milestone 5's
re-measure) asks the same thing and is marked the same way.

How it is used:

- A fresh critic (a general-purpose subagent, opus, extra effort) is given only the frames and the on-screen words of
  runs 1 to 6 (or of a storyboard), in order, and section 1 below. Never section 2 or 3, never the game's code, never
  what changed or which side is whose.
- It answers every question in its own words, and marks each answer **sure**, **a guess** or **don't know**.
- Section 3's rules mark it. Each question is worth 1. The bar is 9 of 10, on keys and on touch apart.
- Question 10 asks about the new mechanic. Until a round has one, it is marked "not asked" and the score is out of 9,
  given as a share and as a figure out of 10 (the share times 10). (Round 11 has one from wave B: the score is out of 10.)

## 1. The questions (all a critic sees of this file)

You have just played your first few runs of a game. Answer from what you saw and read in it, nothing else. For each
answer, say whether you are **sure**, it is **a guess**, or you **don't know**. "I don't know" is a fine answer.

1. What is the lantern for? (The meter with three cells, if you saw one.)
2. What fills the lantern? Name everything you think fills it.
3. Which key or button spends the lantern, and what does spending it do?
4. What happens if you crash while a lantern cell is lit?
5. How can you tell, at a glance, that the lantern is ready to spend?
6. What is a combo, and how does one grow?
7. What does a combo give you? Name everything you think it gives.
8. How do you lose a combo before it pays?
9. What does a charm gate do (the arches you can ride through)? Why would you pick one?
10. What does the new mechanic do? (Only asked once the game has one. Round 11: "The lamplit line: the row of lamps, if you
    saw one.")

Then, not marked: anything you are still unsure about, and which moment taught you the most.

## 2. The answers (never shown to a critic)

From the code at round 11's base (9936d40), `src/sim/sim.ts` `charge`, `startDash`, `wipeout`, `skillCharge`;
`src/sim/scoring.ts`; `src/game/hints.ts`; `src/ui/hud.ts`; `src/ui/deck/hud.ts`, `hint.ts`, `names.ts`.

1. **The lantern** holds spirit light. A lit cell (100 of 300) is spent on a **boost** (a burst of speed, the sled
   passing through obstacles while it lasts) **or**, kept, it **saves you from a crash** (the ward). Both halves.
2. **What fills it:** the spirit lights on the course (the glowing sparks or orbs; a spark is 6, a great light 25), and
   style (tricks, spins, flips, perfect or good landings, drifts, carves, near misses, slingshots, wall rides, rails),
   and a set piece's gates, rings and bells.
3. **Which key:** E on keys (Enter, Q and the right mouse button too; X on a pad); on touch, a tap on the lantern
   button. Spending it is a **boost**, a burst of speed.
4. **A crash with a lit cell:** the lantern takes the hit. You do not fall: you ride on, a little slower, and one lit
   cell is spent. (A combo running is banked, not lost.)
5. **Ready at a glance:** a cell is full and lit (it glows, lifts); once taught, the HUD says "Boost" with the key.
6. **A combo:** style moves done one after another, each before the last one's short clock runs out; the multiplier
   (×2, ×3...) grows every three moves; doing different moves keeps the points high (a repeat pays less).
7. **What a combo gives:** points (its moves' points times the multiplier, paid into your score when it ends); and its
   moves charge the lantern as they land. Its points count toward your best score on the mountain, missions and the
   Trials. Right for "points, and the moves fill the lantern"; half for "points" alone.
8. **Losing it:** a fall (a wipeout or a crash) before it pays. (Letting its clock run out pays it, it does not lose
   it. A ward banks it.)
9. **A charm gate:** three arches, each a charm; ride through one to take it, and it changes how you ride for the rest
   of the run (a perk with a cost, named on the arch: "a free hit", "longer combos", "faster drifts"). Why: for the
   perk that suits how you ride.
10. **The new mechanic** (written by the first2 lane on 3 December, from `src/sim/mech.ts` and `notes/r11-mech1.md` 2, before
    its critics read a capture; DECISIONS 435 made the round's mechanic the lamplit line and the ghosts' gift). **The
    lamplit line** (from run 6): five paper lamps hung in a row along the run; ride through all five in a row, clean (no
    boost, no hard hit: a bump, a scrape, a crash or a fall puts it out, and so does a lamp missed), and a whole lantern
    cell lights at once, with points. **The ghosts' gift** (from run 1): pass a ghost close while riding clean and it gives
    light to your lantern ("Light from Mila"), with points, once a ghost.

## 3. Marking

- **Right (1):** says the answer's core, marked sure. For question 1, both the boost and the save; for question 2, the
  lights and at least one kind of style; for question 3, the key or tap and "a boost" or "speed"; for question 7, the
  points and the lantern; for question 10, the lamplit line's lamps ridden all in a row lighting the lantern, and one of
  what puts it out (a hit, a boost, a lamp missed) or that it must be clean.
- **Half (0.5):** right but marked a guess; or sure and half right (question 1 with one use of two, question 2 with
  one source of two, question 3 with the key but not what it does or the reverse, question 7 with points alone, question
  10 with the lamps lighting the lantern but nothing of what puts the line out, or the gift alone).
- **Wrong (0):** wrong, "don't know", or right only by naming a guess the frames gave no ground for.
- Two markers mark it apart (this lane, and a fresh marker given sections 2 and 3 and the critic's answers, never the
  frames); where they differ by more than half a point on a question, the lower stands, and the note says so.
