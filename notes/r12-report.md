# Round 12: the report

The round's brief was `prompts/round-12-say-less-feel-more.md`, a designer's review of the whole game against the
owner's read of round 11, about an 8.5 of 10. It named five places to gain the most, and asked for them with no new
mechanic, mountain, mode, currency or menu. Say less: one voice at a time in the first three runs. The ride in the
hands: each of the sled's verbs worth doing, and felt the moment it is earned. A reason, a climax and a verdict: one
goal a run, a finish worth the ride, and results that judge what the player did. Set pieces as the peaks: fair odds,
part credit and a win that is felt. Frames to spare: room on the GPU, spent on a sharper picture, and no hitch in a
session. The round had one stop, at the end of milestone 0. At it the owner said "merge and then keep going" (DECISIONS
454), and then rode milestone 0's feel build, with no picks given yet (456). Milestone 0, waves A and B, the measuring
lanes and the fix lanes after them are merged on `round-12` (454, 461 to 493), and `round-12` is merged to `main`,
pushed (494) and published at https://urbantorque.github.io/ghost-sled/ (495), each on the owner's word. Offered the
merged build to ride (F5), the owner answered "Keep today's handling" (493): no handling change is in the game, and none
is owed. On the owner's "keep going and finish", the pools, The Twelve, the slow riders and the stage medals were made
again on the window with no handling switch, as 454 item 2 rules; with no pick to come they stand as made (479, 481,
493). The second readings of the count and the readers (`m1b`, 482) and of the frames (`m2b`, 483) are in. The faults
they found on the screen are fixed, read again by a fresh critic and merged (`q4`, 484), and the candidate's frames show
no cost from them (485). QA as CrazyGames runs it passes on the candidate (the console, the SDK, every round 11 save and
record, the sound and the stickers), and the family test holds round 11's 8 of 10, not over it (486). The arch row it
found cut off at 907x510, and all but one of its smaller faults, are mended by `q5`, read twice by a fresh critic and
merged (487). The quiet sitting met the room bar at 1280x720 on round 12, and on round 11 as well, eight of eight each
(488, 490). Its other four bars, taken the next day as the machine came free, are met on round 12 for Low at 6x (round
11 short), and short on both builds for the ride at 4x within 2.5 s, a session with no hitch and garbage; round 12 is
ahead on the ride at every pass (489). Every figure below is a script's or a critic's: the owner's one word on the
merged round is on its handling (493). Three blue screens in one night on 15 December put the lanes one at a time from
then on (480). The decisions are DECISIONS 450 onward (454 is the owner's word after the stop, and how the round took
it). The look and the voice are ART.md 8, 9, 10, 14 and 15.

## What changed for a player

### A. Say less

- **One voice for everything that speaks** (DECISIONS 458, 462, 465). Every speaker in a run now asks one scheduler,
  the Voice, for its turn. Beside the HUD's four things (the place, the time, the lantern and pause), at most two
  things with words stand: a card at the top and a lesson under the rider, say. A second new thing waits 1.5 s behind
  the first. Things asked within 0.15 s of each other go by rank, the highest first. Your own fall or save, a hazard's
  warning and the avalanche under 20 m go at once and are never dropped (454, 462).
  - Read again after `q3` (`m1b`, 482): still short both ways, far nearer the bar than round 11. On runs 1 to 3,
    3 to 4 things stand at once as written. As read it is 3 on every run, each time one thing fading out over 0.03
    to 0.07 s while two stand. New things in 1.5 s: 3 to 4 as written, 2 to 3 as read. Round 11 stood at 7 to 9 and
    5 to 8. On run 11 by keys, as read, "at once" is met (2); its new things are 2, a bank's two voices.
  - Read again on `q4`'s build (484), as read with the gate's row as one: by keys every bar is met on runs 1 to 3,
    2 at once at most. By touch, one sitting met every bar run by run; another missed "at once" in run 3 by a
    one-frame handover of 0.08 s, none of it `q4`'s. As written, each gate tag a thing, it is still short where the
    rows stand. A paid chip beside its own line, 2 to 8 times a run before, is now a frame's handover at most.
- **Run 1 opens on the ride** (458, 462, 474, 481). For its first 20 s there is no race: no pill, no riders' names, no
  pass words and no race cards, and the riders are dots. Then the race comes in, with one rider named. On Pinecrest
  the first run's opener, Nessa Lumen, now answers you from then until 40 s, so its pass is raced, not lost in the
  quiet (481). Run 2's race comes at 6 s, and run 3 has it from the start. A graveyard ahead warns with the race.
  Crash markers, "Your best", riders' chatter, "1 km" and "Survived" wait for run 3's quiet moments. From run 4 every
  rider has its name again.
- **The place is calm** (458, 465). It steps only on a change held a second, at most once in 2 s, and is never out of
  date for more than 2 s. A pass is said once, as the step's reason. A pass undone inside its second is not said. A
  gained place keeps its colour, where round 11 flashed it mint, the ghosts' colour.
  - Met on every counted run, runs 1 to 3 and run 11, both ways (`m1b`, 482). Round 11 stepped 2 to 5 times in 2 s.
- **Race words true to the place** (465, 477, 478). A step of two or more places says "2 riders passed you" or "You
  passed 2 riders" only when that many went by; with fewer, the place says it. A step's words wait out one 1.5 s gap
  for their turn. At the next step, words still waiting are withdrawn, and words still standing change in place to the
  new step's words, so a step's words never stand beside a later place. The race to the pillars ends "You took the
  pillars" or "Juno Vale took the pillars", never "got there first" beside a place of 1st (465).
  - On the owner's ride: does a change in place read as a flicker (472; `notes/r12-f5.md` item 11).
- **Your crash is yours** (458, 462, 465). Your fall's or save's line goes first and is never dropped, and for its
  1.5 s no rider's name comes up. A rider who passes your wreck is said under the crash's own line, as one line
  ("Combo lost" over "Juno Vale passed you"), before the results open. Later than that, the results name them.
  - **"The crash slowed you"** (484). After a save, the first step down whose passes all came within 6 s of it says
    why in place of the pass words; the place's tick says how many, and a screen reader hears who or how many with
    it. A pass made before the save is named as before.
- **Cards wait their turn** (458, 462, 467). A card that cannot go up yet waits for the top. One that never gets room
  goes where its fact is kept: Details, the pill, How to Ride or the results. A card cut short comes back with its time
  left, and a first-time card cleared unshown is asked again. An event's finale that never got the top is a row in
  Details' Your Run (467).
- **The charm gate reads three seconds out** (454, 465, 472, 477). From a save's second run, the gate's row stands
  whole from three seconds out at the sled's speed: over each arch, its charm's glyph on a disc in its family's colour
  and its arch's outline, then its gist in a few words. The row is never hushed, and the callout line stays empty while
  it stands. On a held start it now stands three seconds before the gate too (472). On an upright phone it stands on as
  few lines as fit inside the screen (472). Slipstream Lantern's tag says "lantern fills behind ghosts", where "follow
  for light" was misread (477). On a 320 px phone, where a tag meets the combo's chip, the row hushes the chip (477).
  The gate's tip, "Ride through one charm", comes before the boost's and stands until the gate is ridden (472).
  - Ten fresh readers, three frames each, said what every arch gives: 10 of 10 as written, 9 as read (one struck: its
    first frame had no tags). `m1` had 7. All three shown Slipstream's new words read them (`m1b`, 482). A far gate's
    row stands only 2.66 to 2.95 s out at 1,550 m, and at 390 wide it stacks in reverse: both go to `q4`.
  - Since `q4` (484): the row stands from 3.3 s out, and up to about 4.5 s with a dash ready or a flight to come, so a
    far gate's row is no longer late. On the narrowest phone the stair of tags reads down in the arches' order. The
    cost: the callout line stays empty about a second longer (Lanternfall's first gate on a phone rises 4.05 s out,
    where it rose 3.12 s out).
  - Since `q5` (487): on a screen held sideways every tag of a one-line row stays whole inside the edges, at
    CrazyGames' 907x510 too, until 24 m before the gate, where each follows its arch out. Nothing new comes under
    the row from its reserve to its rise, a race pill's change of rider included, and while you are down there is
    no reserve. A row that rises with you in the air can still stand under three seconds (2.75 to 2.83 s).
  - On the owner's ride: does Gullhaven's beacon smoke stand over the arches as you come in (474; `notes/r12-f5.md`
    item 10).
- **The first charm gate's place** (461, 470, 471). Run 1 keeps its gate at 110 m, with no tags. From a save's second
  run, Lanternfall's first gate stands at 575 m, on the brow above the Cloud Sea, where the field has spread. Its
  arches are now drawn over the sea, where the sea's sheet had painted over them (471). Every other mountain keeps
  110 m: no place on them was both fair ground and clear of the start's pack (461, 470). A Daily and a Cup keep 110 m
  everywhere (471).
  - Lanternfall's ghosts now steer for the arches that are drawn: on the pools made again, every record's first gate
    is at 575 m, and the three arches' lanes read 4, 26 and 20 where they read 0, 43 and 7 (471, 481).
- **The lessons in their order** (472, 477). "Gold lights fill it" is asked only while the first cell fills. The
  boost's tip carries its cost before the press: "Press to boost / Costs one save". A fall over a part-gold cell says
  "Wipeout: no cell full". The boost's tip waits a second into its moment, never starts within 3 s of a fall or a save,
  and goes as soon as you boost (477).
  - On the owner's ride: does the boost's tip still come when you need it (`notes/r12-f5.md` item 12).
- **One figure to a pay** (462, 465, 477). On every run a paid combo's chip leaves holding its figure ("+4,284") for
  1.75 s. A later pay retires the last pay's line and never folds into it, and the paid figure is written on every
  frame it stands. A live chip that gives way to a pass line or a card keeps its clock until it has the top again.
  While its own paid line stands, the chip gives way to it, so one pay shows one figure; a combo paid while its chip
  is out of sight says its pay by name when the top frees (484).
  - On the owner's ride: the paid chip's bare figure, a bank's figure said more than once on run 11, and a chip that
    comes a few seconds after its bank (465, 472, 477).
- **A jump named by what it cleared** (454, 472). From run 1's 20 s, the first jump of each kind in a run says what it
  cleared, "Jumped a log" or "Jumped a spire", on the chip of the combo that holds its points or on its own line. The
  rest stay "Jumped over it".
  - Seen: "Jumped a spire", once in seven runs (`m1b`, 482).
- **How to Ride lists the charms held** (465), from pause in a run: each with its arch's disc and glyph, its name and
  what it does.
  - Looked at: it names the charm held (`m1b`, 482).

### B. The ride in the hands

- **No handling change** (454, 456, 493). The sled steers, tucks, drifts, pops, boosts, falls and gets up as it did in
  round 11. Offered each candidate by switch on the merged build, the owner kept today's handling (493). F0's seven
  switches and the `sens=` line stay in the dev server's lab and out of the game (454). The carve's pay (457) and the
  ward's two other timings (463) are deleted, and the ward keeps round 11's time.
- **The sim opened once, behind one bit** (454, 457, 461). Every run now rides the window, behind the record's bit
  30. Old records replay as they were ridden, and a window run replays to its own hash. Beside part credit, the odds
  and the first gates (D and A above), a player meets three things:
  - Points stop at the line. The results show what the finish banked, not the metres coasted past it, and a showdown
    decided on the line is still paid (454, 457).
  - A save turns the sled back down the course, with 2 s of grace (457).
  - A save's first run starts no showdown, so its lessons are not raced (454).
  - The save's heading and grace stand as built: the owner's answer named neither (457, 463, 493).
- **Rewards with a body** (454, 463; ART.md 8). Time bends only at the edges, never in the sim, and never takes the
  world from a rider who is steering. Reduced motion drops every kick, hold and pulse.
  - A cell lit: a small kick of the lens, a marigold light round the sled for half a second, and a tick on the pad
    and the phone.
  - A lamplit line lit: the picture holds 50 ms, the lens kicks and lifts, a wide marigold light and a ring of sparks,
    and pulses on the pad and the phone.
  - A fall: the hit stops the world for 0.1 s, as a tumbling rider has nothing to steer. The get-up kicks the lens,
    throws powder and pulses the pad.
  - A ward: its time is round 11's. The lens shakes, a marigold light blooms, and the phone pulses.
  - On a phone whose browser can vibrate, the rewards tick the phone too, under the "Vibration" setting (463).
  - The chase lens follows the sled at the sim's pace through every slow of the picture alone, so it no longer falls
    metres behind (457, 463).
  - The camera's follow stands as built: the owner's answer did not name it (493). One line in `b1`'s notes gives round
    11's lens back (463).
- **A landing by a step on Gablefall's street stays on the street** (470). Inside the window, a sled that lands a few
  centimetres from a house front or a step no longer reads the wall as ground and is thrown up; once, a pool run was
  thrown 6.8 km. It is kept as a fault fix, not a handling change: no ground a sled rides by feel slopes enough for it
  to act.
  - It stands: the owner's answer named no difference (493). Bit 30 has shipped with it (495), so taking it out now
    needs a record bit of its own (470).

### C. A reason, a climax and a verdict

- **Ride names the run's one goal** (454, 460, 467). One rule picks it on the title and again at the press, always a
  thing to beat: a friend's challenge, a duel with one of The Twelve, the rival you called, a rematch the last results
  promised, your grudge, the rung above you on the mountain's ladder, a mission in reach from the save's fourth run,
  the next mountain's ghosts ("Beat 4 ghosts to open Frostfang"), your best ("Beat your best: 1:58.3"), or a first
  time here. The rider Ride names always rides.
- **The goal on the snow, once** (472). From a save's second run, after the start call, a race card says the goal in
  four words or fewer ("Beat 2 more ghosts / Frostfang opens"). It is the one place a mission or an unlock shows in a
  run. If it is dropped, the results name it.
- **Call your rival** (454, 467). From level 7, Details' race list has a "Make Rival" button by each rider who beat
  you and your best. The rider you call is the next run's goal on that mountain, and races you each run there until
  you beat them. It is not offered where the next run is a duel, the final or a friend's challenge.
- **Space races after Details** (484). Details, or a room over the title, opened by a mouse, a tap or a screen
  reader's click, gives focus to the screen's own default when it closes (the results' story, or Run Again by keys;
  the title's Race), so Space and Enter stay the game's, as the main button's key cap says. Opened by a key or the
  pad, focus goes back to the button that opened it. Before, focus went back to Details, so Space opened it again.
  - Since `q5` (487): on touch, Details and a room give focus back to the button that opened them, as a screen
    reader's double tap arrives as a press. Settings opened by a click give focus to Ride when they close on a desk,
    and to the Settings door on touch; before, focus was left on the page.
- **The title on a short frame** (487). At CrazyGames' 907x510, at 800x450 and 960x540, and on a phone held
  sideways, the four doors keep one row and the mountain chips stand clear of the logo, a round 11 save's title too,
  where the chips had stood over "SLED". There a door's "New" is a marigold dot on its corner, clear of its words; a
  screen reader hears "with something new" in the door's name.
- **The last 300 m** (472). The race pill gives the gap in seconds. The goal's rider holds the pill while within 3 s,
  unless a rider just ahead of you, within 1 s, is the race for the next place.
- **A close finish has its own beat** (454, 463, 465, 472). On every finish the ghosts now slow with the sled, so a
  rider who crossed after you crosses after you in the picture (454). Within 0.5 s of a rider, either way, the picture
  eases to a quarter speed and holds, and the lens frames you with the nearest rider beside or ahead. A white flash
  comes at the line and another as they cross, a held note and then the verdict's notes, and pulses on the pad and the
  phone (463). The finish card gains a row: "Juno Vale 0.2 s behind", or "Juno Vale just behind" under a tenth (472).
  The results wait 4.5 s, not 3 (465). Under reduced motion there is no ease, photo or flash; the note and the verdict
  still sound (463).
- **The verdict** (467, 472, 477). The results set the run against the last run on its mountain, then the best: "4.1
  s quicker than last time · best 1:58.3", "9.2 s slower than last time", "A new best time, 2.4 s quicker". Under it,
  one thing to try, from the stage lost by most: "7.2 s to find in Mirror Lake: 2 falls there". The results name the
  mountain just ridden ("Across the line 2:09.6 on Frostfang", 472). A mountain the ghosts opened counts the ghosts
  you have beaten over your runs, not the mark: "Now open · 6 ghosts beaten over your runs" (477). Run 1's results no
  longer point to a garage that has no button yet (477).
  - Since `q5` (487): in a wide frame the finish takes the rider down as far as the results' words ask, so the
    tallest hat in the garage stands clear under them, by at most 0.4 of the half frame; at 800x450 the verdict ran
    over the hat. On the narrowest phone, 320x568, the moment still stands over it, as before.
- **A new best pays for the time it takes off** (464, 467). 2 gifts a second, from the bronze time down to the gold,
  so a mountain pays at most its window however the bests are spread, and slow first runs cannot farm it. Never on a
  Daily, a Cup, a Trial or a night's leg. Details says "A new best time: 24 of those gifts".
- **Points leave the headline** (454, 458, 465). In the first ten runs there is no running score, no "Finish +N" and
  no "New best score": the place and the time say how you did, and Details says the points. From run 11 "Finish +N"
  comes with the finish card, and the score under the time rides it and a paid combo's line. A points Trial or a score
  mission keeps the score on. The style medal is not built (454).
- **A best from before the update says so** (467, 472). It is marked until beaten: Ride says "Beat your best from
  before the update: 1:58.3", and Details "5,000 · your best from before the update: 9,000".
- **Medal times read one way** (467). The grading, the Climb, the boards and the pay read one helper, and a kept bot's
  crash no longer counts as a finish. Pinecrest's medals move from 150.8, 123.1 and 110.5 s to 153.8, 124.6 and
  112.2 s, so a returning player may find a Pinecrest time now earns a medal it did not.
- **The pools made again, and three rules for them** (479, 481). The pools, The Twelve, the slow riders and the stage
  medals are made on the window with no handling switch. Medals move by up to 4.8 s (Lanternfall's bronze harder,
  Pinecrest's gold 2.7 s kinder), and The Twelve's first rung is Bram Oakhollow at 2:16.4.
  - One name rides once: a grudge or a called rider saved before keeps its old record, and the pool's rider of that
    name sits out. When the goal promises the new record, the promised rider rides and the grudge waits, unchanged.
  - A slow rider saved as a grudge or a call keeps the pace it beat you at.
  - A Climb from another board, or from before the update, is lifted once to where your best ranks now, so a run that
    betters nothing pays nothing, where it paid up to 120 gifts.
  - The economy holds 464's bar: the nearest cells read +7.9% to +9.2% against 10% (481).

### D. Set pieces as the peaks

- **Part credit** (454, 461, 472). A set piece lost close pays part of a lantern, and says how it went in four words
  or fewer: "One roof short", "Two bells short". Its line names the lantern only when one lit ("One roof short ·
  Lantern lit"), and a win into a full lantern names none ("All three rings"). A fall inside the piece pays nothing.
- **Fairer odds** (454, 461, 470). S0's tunes ride in the window. The Crevasse's cars and the Cinder Gate are harder
  to beat. The Serac's span falls as fast as the sled rides onto it. The First Flame burns shorter, and the Labyrinth
  gives less time for its split. The Lighthouse's and the Sea Stacks' first marks are wider. The Serac's first try is
  still easy, and is left for the people pass (461, 470).
- **The bots ride the pieces** (454, 470). In the Daily's, the Cup's and the Trial's fields, inside the window, the
  bots thread the Lighthouse's beam and the Sea Stacks, get up at once from a fall in the air, go for the lamplit
  lines, and pop to the next awning down Market Day (470). The bundled pools on the eight mountains are made again
  with them: 406 records, each in the window and each replaying to its own ride (481). Market Day's pool bar reads 12
  of 53 riders, where it read 3. The Serac and the Horseshoe stand at 85% and 52%.
- **A win is felt** (463; ART.md 8). Every win now strikes at the rider as a perfect landing does, and more: the gold
  crater round the sled, a fountain of white-gold stars, a white-gold flash and light, and the picture eased to half
  speed for a quarter second while the sim runs on. Each family has its own sting: bells for a count, swells for a
  hold, brass calls for a race, and a whoosh and a bell in the air. Ash Market's win is quiet, with no crater, star ring
  or light at the rider, as round 11 took rings off that street. The critics ranked it level with round 11's win for
  weight, 10 of 18 each, so S2's bar is not counted met (463).
- **Every piece says its result** (454, 461, 477). A loss says how it went in words, never a last count. "The Great
  Leap / Missed" names the piece once (477). While a count piece's count shows, a miss says no line of its own: its
  loss line says it once, and a piece the run never asked is never marked missed in Details (484).
- **Three pieces drawn to read apart** (457, 463). Ash Market's gates hang a curtain of fire between their baskets:
  threaded, it parts; missed, it drops to embers on the snow. The First Drop's lip masts carry a beacon's star at their
  heads, where round 11's lights read as rings. The Caldera Leap and Petal Steps stay as round 11 drew them: their new
  dressing was taken back after the critics.
- **Lamplit lines where riders go** (470, 471). Gablefall's street has a lamp line from a save's run 6, five lamps
  between Market Day and the Washing Lines. The Old Run's glaze lamps hang where its riders go, not along the wall's
  lip. On Gablefall a line's card goes up only for a rider on its ground: the street line's for a rider on the street,
  the roof line's for one on the roofs. A rider on the left roofs gets no card for the first roof line, which hangs on
  the right roofs (471).
  - On the owner's ride: once on the street and once on the roofs (474; `notes/r12-f5.md` item 9).

### E. Frames to spare

- **The far things are drawn late on every tier** (454, 459, 468). The sky's dome, the far ranges, Gullhaven's sea and
  the flanks now draw after the nearer world on Medium, High and Ultra, as Low has since round 10, so what the world
  covers of them is never shaded. The picture is the same: the blind pairs met the look bar (468).
- **No floor rises at 1920x1080** (454, 459, 468). Room comes first, and not enough was won to raise the scaler's
  floors, so the scaler still steps the picture down where it must, as in round 11.
  - The sharp bar is met both ways on Frostfang, Pinecrest and the Old Run (Medium, 1920x1080, pinned at 0.85): the
    frame's p95 16.8 ms at 60 fps, the GPU's p95 14.2 to 14.4 ms, 1.1 to 2.0 ms under round 11's build in the same
    minutes (483). The screensaver's process ran beside every page, so it is not the quiet machine's reading.
- **Thin gold stays gold at every scale** (459, 468, 469). The gold arcs and the best run's band hold a drawn pixel's
  width at the scaler's 0.72 and 0.6, so they no longer break into crawling dots. The "Your best" ghost's runner rails
  keep their gold at 0.6, where round 11 drew them grey (469).
- **The bots' fields in one kept worker** (468, 475). The Daily's, the Cup's and the Trial's riders are made in one
  worker, kept while it idles, from the results' first frame, so the results no longer start a worker for each job. A
  job past half its work now finishes across Run Again (475). On this laptop on mains, the first results can offer
  "Today's Daily", and run 2 rides it. On a slow machine (4x and 6x) the Daily comes by the second or third results
  with a 6 s stay, where it never came in six runs (475).
  - On the owner's ride: where the first results send you (468, 472; `notes/r12-f5.md` item 7).
  - On the merged build at full speed, the Daily is on the first results and run 2 rides it. At 6x with 6 s stays, the
    jobs past half are kept and the rest end, so the Daily came by the third results, one later than on `j1`'s page:
    the edge `j1` named. A kept job beside run 2 costs no frame that shows (483).
- **The charm arches cost the GPU less** (473, 476). Every charm gate re-sent its buffers to the GPU each frame it
  stood, and on this laptop that cost the frame at Low. The arches now reach the shader as uniforms. The draw order,
  the fade and the burst are as they were.
  - Through the turns, and at 60, 45 and 25 m from the 1,550 m gate, the arches cost nothing measurable at 1x (before
    the fix: 1.8 ms at 60 and 45 m) (483).
  - Every buffer re-sent each frame, together, still costs 2.3 to 2.7 ms of the GPU's frame at Low on this laptop,
    about a third of it, and no one of them shows over 0.3 ms alone (483). Two sent whole for nothing are trimmed
    (`q4`, 484): held on Pinecrest at 600 m the frame sends 25.5 to 29.2 KB, where it sent 91.1 KB, and the draw
    reads the same, item for item. The GPU's level did not move with it (485). The rest is a finding for round 13.
- **The new stays inside its budget on the cruise** (473). Milestones 1 to 4 together stay within 0.3 ms a frame at
  Low on the cruise of all eight mountains.
  - The session's results and finish, on Pinecrest and Frostfang, are under 0.3 ms by the mean and not yet by the
    interval: the results +0.16 ± 0.14 ms on the GPU, the finish +0.13 ± 0.35, the stretch past the line +0.11 ± 0.23.
    The script is met on all three. The lean an earlier head showed on the results (+0.77 ms) is gone (483).
  - On the candidate, one more round read the results +1.25 ± 0.57 against round 11. That was this laptop's GPU,
    which sits at one of two levels and that afternoon gave round 11's results the faster one more often: held on the
    results in one take, the candidate reads −0.48 ± 0.40 against the head before `q4`, cheaper, on either level
    (485). The results' first 3 s leaned one way in one round and read level in the other; with the GPU's two
    levels, they go to round 13 as a finding.
- **Low is as round 11 left it** (468). A page opened on Low keeps the canvas's anti-aliasing; a Low reached from
  Medium or above has none. Keeping it could not be shown to cost under 0.3 ms.
- **`?fps` shows a report card** (454, 459, 468). A tester's tool in any build: after a run, one card with the tier,
  the scale, the frame's median and p95, the longest frame and the GPU's name, and a button that copies it. Nothing
  leaves the page unless you paste it somewhere. It never covers Ride.
  - In `qa`'s matrix it covered the results' top-left block at 1920x1080 and 1080x607 on a mirrored run and at
    844x390 the plain way round, and Backspace did not close the mirrored one (486). Now it stands clear of the
    results' moment, beside the column under it, and Escape or Backspace closes it wherever focus is; on a mirrored
    run at 1080x607 and 1920x1080 it still covers the rider (487).

## What was measured

Every figure here is a script's, a lab's or a fresh critic's, on the commit named; what each change measured is under it
above. The bars are the brief's section 2 and milestone 6. Where 454 reads a bar more loosely than the brief writes it,
both readings are given.

- **The suite** on the merge `3d871fe9` (22:48 to 22:54): tsc clean; 189 files, 3,283 passed, and 4 expected to fail,
  `r8bars`' marked bars (481, 487). Each earlier merge's suite is in its own entry.

**Say less**

- **Counted** (runs 1 to 3, keys at 907x510 and touch at 800x450). The place steps at most once in 2 s on every count
  since `m1`: met (474, 482, 484, 487). At most two at once and one new in 1.5 s: as written, each gate tag a thing,
  short wherever a row stands; as read, the row as one:
  - `m1b` on `f7c12c07`: 3 at once on every run, one thing fading out over 0.03 to 0.07 s; 2 to 3 new in 1.5 s; as
    written 3 to 4 and 3 to 4 (482).
  - `q4` on `11b02c05`: met by keys; by touch met in one sitting, and short in the other by one frame's handover of
    0.08 s, none of it `q4`'s (484).
  - `q5` on `77c9cbf1`, both forms, against its base `3cd1620f`: within 454's and 465's readings, at most 3 at once and
    0.1 s or less over two, no race word against the place, every row's lead 3.11 to 4.10 s. Each time 3 came new in
    1.5 s it was a combo, a card or Frostfang's first gate taken, away from the rows, as in the base (487).
  - On `q5`'s head `7f63e52e`, the candidate's code, taken clean both ways on 19 December: as read, 3 at once in run 1
    for 3 frames by keys and 7 by touch (the base 4 and 8), 2 in runs 2 and 3; 2 to 3 new in 1.5 s, as in the base; the
    place at most once in 2 s, no race word against it, every row's lead 3.11 to 4.26 s (492). It stands in place of 17
    December's stalled keys takes (487).
- **The charm gate reads** (9 of 10): 10 of 10 as written, 9 as read, on `f7c12c07` (482; `m1` 7, round 11 8). Met. Not
  read again since `q4` raised the row to 3.3 s and `q5` kept it inside the edges.
- **The new-player critic** (at least 8): 6 and 6 on `f7c12c07` (482; `m1` 7 and 7, round 11 6.5). Short.
- **The sheet** (9 of 10): keys 9 and 9 on `f7c12c07` (482); touch 9 and 9 on `43bdad90` (474). Met.
- **Blind HUD pairs** (round 12 in 2 of 3): 2 and 3 of 12 on `f7c12c07` (482; `m1` 3 and 2). Short. Neither the pairs
  nor the critic were read again after `q4` mended the faults they named (484).
- **Nothing lost:** met on `f7c12c07`. How to Ride names the charm held, Details says "Survived", the title's Trial card
  names its rule, and "Jumped a spire" came once in seven runs (482).

**Feel more** (the owner kept today's handling, 493, so this is round 11's handling on the window)

- **The owner's hands choose:** kept. "Keep today's handling" (493): no change was picked, so none ships. The answer
  does not say which switches were ridden, so it is recorded as the owner's choice, not as a ride of each.
- **The worth table** on the remade pools (481; `notes/r12-p1.md`), the middling pilot: the boost 11.39 s, the draft
  5.95, the perfect landing 4.28 and the pop 2.71 clear 0.3 s; the tuck 0.99 and the drift 0.48 clear it on the mean,
  with intervals that reach zero; the carve (0.14) is judged on its candidate and the wall ride is too rare to count
  (454). Met on the means, short by the intervals. At the stop a boost at the cap kept 54% of its worth at cruise: met,
  just (`notes/r12-stop.md`).
- **Paid on the tick:** not taken again, as no handling moved. At the stop a drift paid 1 to 2.5 s after its release,
  and a boost in the air 77 ticks after the press, on the landing (`notes/r12-stop.md`). Short.
- **Room above cruise** (461; `notes/r12-f2.md`): the middling pilot is cut off at the cap for 2.5% of a run, 6.5% at
  worst: met. The best 8% quicker than the middling pilot on Pinecrest at 16 seeds: short both ways (the expert 0.4%
  slower, the bot at 0.8 6.0% quicker than the bot at 0.45).
- **Still kind:** met. The clumsy pilot finishes 60 of 64 against round 11's 62, every mountain's spread within 10%
  (461), and the same on the remade pools (481).
- **Rewards have a body:** a cell lit, a line lit, a piece won and a close finish each have their own (463). A critic
  ranks a won piece over a perfect landing in 10 of 18 pairs, as it ranks round 11's: short (463).

**A reason, a climax and a verdict** (`m1` on `43bdad90` against round 11's `6cf26432`, release builds; 474)

- **The goal is known:** 10 of 10 (round 11 30 of 50). Met.
- **The finish:** every finish within 0.5 s of a rider gets its beat (463, 472). The critic names the close ones 4 of 4,
  with no false alarm, on strips that reach the card's words at 2.4 s; 2 of 4 on R0's strips, which end 2.2 s after the
  line. Met as read.
- **The verdict:** 10 of 10 on both questions. Met. **A personal best always pays more:** short both ways, 21 to 69% of
  the bests with a run to beat as written and 20 to 75% as read (95% intervals); no pay that cannot be farmed meets it
  (464, 467).
- **Points have a job:** out of the headline by run 5, 10 of 10. Met.

**Set pieces as the peaks**

- **Fair odds:** a first try won in 35 to 75% on 11 of 24 as written and 17 of 24 as read, every first gate at 110 m
  (461); the Serac Gate's first try 85% (481). Short. None at 0 or 100% for the pool: met on the remade pools, the
  Lighthouse 26 of 53 (was 0) and the Serac Gate 31 of 50 (was 50) (481).
- **Part credit:** a near miss pays part of a lantern and says so, 0.17 to 0.21 of a lantern a ride, a little over the
  stop's band (461); every piece says its result (477, 484). Met.
- **Read apart:** the verbs at a mean of 91.7% in motion (round 11 88.9%), one critic of three at 87.5%, and Ash Market,
  the Caldera Leap and Petal Steps read right in 5 of 9 (474). Counted short.

**Frames to spare** (this laptop and headless Chrome; `g1`'s pages ran beside other lanes' work and the owner's
screensaver ran beside every page from 15 December, so no lane's figure is a quiet machine's: 468, 473, 483. The
sitting's room bar is (488); its other bars were taken mostly beside the screensaver, where frame and time figures stand
and GPU levels do not: 473, 489)

- **Room at 1280x720:** met on round 12 in the quiet sitting, on release builds: eight of eight at 13.5 ms or less, 8.40
  to 13.09 (Pinecrest the highest). Round 11 met it there too, eight of eight at 9.06 to 12.78: seven clean pages that
  night, and Gablefall, whose two tries stalled, clean at 12.73 when taken alone the next night (488, 490). The brief's
  15 to 17 ms for round 11 came from dev-server pages beside a busy CPU, as did `g1`'s five of eight (Pinecrest 0.1 ms
  over, Frostfang 1.1, the Old Run 2.1; 468). So the round claims no win here; its room shows at 1920x1080, the next
  bar.
- **Sharp at 1920x1080:** met both ways on `5f4286fa` (Medium, pinned at 0.85): the frame's p95 16.8 ms at 60 fps and
  the GPU's p95 14.2 to 14.4 ms, on Frostfang, Pinecrest and the Old Run (483).
- **No hitch in a session:** short on both builds in the sitting, five runs from a first visit: round 12 3 and 4 frames
  over 50 ms once the first title is up (the longest 100 and 117 ms), round 11 3 and 3 (100 ms), two or three of each at
  a Ride press (489). `g1`'s pages beside other work read 9 to 12 on both (468).
- **Garbage:** short on both builds in the sitting, warmed: round 12 14.1 and 16.2 MB a second, round 11 14.9 and 12.4,
  against 8. Two profiles of one build differ by 2.1 to 2.5, so the builds are not ranked (489); `g1` read 12.5 to 13.9
  on both (468).
- **Low at 6x, as a player reaches it:** met on round 12 in the sitting, eight of eight on both passes, every p95 33.4
  or 33.5 ms. Round 11 is short, 5 of 7 and 7 of 8 (its Frostfang on pass 1 set aside: another project's browser started
  beside it). Round 12 drew 9% more frames on both passes (489). `g1`'s pages beside other work met the median on all
  eight and the p95 on none (468).
- **Ride at 4x within 2.5 s:** short on round 12, 2.45 s on pass 1 (quiet) and 2.62 on pass 2 (beside the screensaver;
  its two tries stalled and the second is kept). Round 11 is short, 2.65 and 2.92. Round 12 is ahead on every pass, desk
  and phone, by 0.20 to 0.99 s (489).
- **The look holds:** round 11's draw order picked in 0 of 20 held pairs, round 11's build in 1 of 6 (468;
  `notes/r12-g1.md`); the rails' gold at 0.6 met blind (469). Met.
- **G6, the new within 0.3 ms a frame at Low:** the cruise of all eight, met on `407353ce` (473). The session on
  `5f4286fa`: the ride and the results' script met; the results' GPU +0.16 ± 0.14, the finish +0.13 ± 0.35 and the line
  +0.11 ± 0.23, under by the mean, not yet by the interval (483). On the candidate `c42f4959` one afternoon's round read
  the results +1.25 ± 0.57, the GPU's fast level falling to round 11's pages; held on the results in one take, `q4`'s
  build is −0.48 ± 0.40 against the head before it (485).
- **The buffers sent each frame:** together 2.3 to 2.7 ms of Low's GPU frame on 15 December (483), 2.9 to 3.0 ms on 17
  December; `q4` cut the bytes to about a quarter and the level did not move (485).

**Milestone 6**

- **The people pass:** not ridden (`notes/r12-people.md`).
- **QA as CrazyGames runs it:** passes, on `8c04eb90`, whose `src` and `tests` are `c42f4959`'s (486). Nine sessions,
  Chrome at five sizes and Edge at four: CrazyGames' checks pass, nothing in the console, 12 starts and 12 stops to the
  SDK in pairs. Round 11's 405 pool riders, 42 fixtures and 5 old bests replay byte-exact, `p1`'s 406 ride as their
  pools say, and a round 11 save is read whole. The sound's context is made under the veil in 42 ms; the first sound
  comes 587 ms after the press in Chrome and 585 in Edge, read from the output. The stickers' worker writes 14 in a
  framed page. Safari: not run.
- **D6:** the family test 8 of 10, level with round 11's, not over it (486). The guidelines sweep: no fault a sighted
  player meets, and its points mended by `q5` (486, 487). `q5`'s blind critic picked the new arch row in 8 of 9 pairs
  (487). The pairs, the sheet and the count are above.
- **The quiet sitting** (`notes/r12-sit.md`; round 11 at `6cf26432` against the candidate `84ce6fa4`, release builds, a
  fresh browser a page in turn; 488 to 490). The room bar on 17 December 23:11 to 23:35, on mains, the CPU 1 to 29%, no
  screensaver, no Ableton Live, its browser alone: met on both builds, as above. Round 11's GPU stalled on Gullhaven and
  Gablefall (frames of 379 to 846 ms) where round 12's pages minutes apart did not: an observation, not a claim, without
  a GPU trace. After 23:35 the machine was not free (the stall rule's half hour, mains lost, another project's two
  browsers, the owner's screensaver), so the rest waited, and ran on 18 December, 10:39 to 22:08 in five chains: on
  mains as each probe began, no Ableton Live, and the owner's screensaver beside every probe from 14:41, so labelled
  (489). Its bars are above. The table's other rows hold on both builds: no frame over 100 ms in three minutes from a
  first run, a switch or the modes; Medium at 59.9 to 60.0 frames a second on all eight; and forty runs' heap after GC
  level from run 21 (28.8 to 46.3 MB on round 12, 28.9 to 45.2 on round 11). Round 11's Gablefall room page, not retaken
  when the four hours ran out, was taken alone at 23:31 on a fit machine and ran clean at 12.73 ms (490).
- **The release** (`npm run release` on `84ce6fa4`, 22:55 to 23:00: the suite again, the build and the zip): passes
  every cap. `dist/ghost-sled.zip` is 90.22 MB (round 11: 90.15); the whole build 94.93 MB of 110, 108 files of 1,500,
  and the initial download 11.95 MB of 20 (94.75, 103 and 11.78). The log is `shots/r12/main/release-r12-487.log`. Built
  and packed again on `a18feb90`, with the refused candidates out of the code: the same sizes and files, the suite green
  at 3,279 tests (493).

## What needs a person

Every ride so far was a pilot's, a bot's or a script's, every screen was seen in headless Chrome and Edge on Windows,
and every reader, marker and critic was a fresh model. These need a person:

- **F5's looks** (`notes/r12-f5.md` items 3 to 13). The handling is settled (493). What the answer did not name stands
  as built and is still unseen by a person, as far as the round knows: the save's heading and grace (457, 463); the
  camera's follow (463); the landing fix (470); the chip's bare figure and its wait (465, 477), the run-2 Daily (468,
  475), Lanternfall's first gate (471), Gablefall's line cards (471), the first gate's tags and Gullhaven's beacon smoke
  (472, 474), the race words (477, 478), the boost's tip (477) and run 1's opener on Pinecrest (481). The people pass
  meets most of them.
- **The people pass** (`notes/r12-people.md`; 454): you and up to three others, fifteen minutes each on the candidate,
  by the route below. It also reads what the lab could not: the Serac Gate's first try, left easy (461, 470, 481); Ash
  Market, the Caldera Leap and Petal Steps, which the critics still misread (474); the ghosts' dots on the middle arch's
  sign (471).
- **Ears.** The first press: the game's output has its sound 587 ms after the press (486); does it land on it? The wins'
  stings by family, and the close finish's held note, which may be masked under the finish's own cue (463). No one has
  heard them.
- **Safari** (454, 486). WebKit is not installed and nothing was downloaded: a real iPhone or iPad, or your word to
  download it. What it should look at first: `?fps`'s card with no GPU timing, the sound's start under the veil, the
  stickers' fallback encoder, How to Ride's scroll and the touch controls (`notes/r12-qa.md` 7).
- **A real screen reader**, on a desk and on a phone (484, 486, 487): focus after Details, the rooms and Settings, by
  touch and by keys; a card heard once; the dropped cards not heard; "with something new" in a door's name. The focus
  was read from the page, never heard.
- **A real phone**, held sideways and upright, by thumb: the insets for real, and the stair of tags at 390 and 320 wide,
  read only on Lanternfall's first gate carried at 30 m/s (486); a touch screen with a keyboard (487).
- **A crash that costs places**, ridden, to see "The crash slowed you": no session met one (486).
- **Your eye on three looks** (486, 487): the combo's clock bar standing alone at the top centre (F5 items 5 and 6); the
  callout's rider name upright in an italic line and faint on bright sky, a look since round 10; a race pill that keeps
  its old rider's name and gap for up to about 3.2 s on a gate's approach.
- **A cheap device.** Low at 6x is this laptop's GPU with its CPU slowed. The `?fps` card is how a cheap device gets
  measured (459, 468).
- **CrazyGames' QA tool.** The SDK and the ads ran on the mock platform only; the upload is yours (450, 486).

## What is still short, and round 13

**The first three runs** (482, 484, 486, 487):

- The count as written, each gate tag a thing: short wherever a row stands. As read: met by keys on `q4`'s build and on
  `q5`'s before its critic; by touch a one-frame handover can still make three. On the candidate's code run 1 stands
  three for 3 frames by keys and 7 by touch, no more than the base (492).
- The new-player critic (6 and 6) and the blind HUD pairs (2 and 3 of 12) are short, and not read again since `q4`
  mended what they named (482, 484). What the pairs took round 11 for, and no lane has mended: a bare figure ("Air +70",
  "+2,440"), the landing ring with no words, and no race on screen where round 11 named a rider (482). The bare figure
  is your F5 items 5 and 6.
- A row that rises with the rider in the air stands 2.75 to 2.83 s; holding it to 3 s needs the landing foreseen (where,
  its slope, clean or perfect). One row on the ground stood 1.73 s, not explained (487).
- Under a row's reserve a pill keeps its old rider and gap for up to about 3.2 s, and `force()` and news with right of
  way still move the Voice's clock. A tag that follows its arch out slides from 24 m to about 19 m (487).
- "The crash slowed you" does not say how many places (484), and its step logs a pass as dropped and as shown (487).
- Space after a key-opened Details opens it again (484); a touch screen with a keyboard gets that back from Settings
  (487).
- On a save's run 2 at 320x568 the lantern's first card stands over the row's upper tags 1 s before the gate (484).
- Small, from `m1b` (482): a step's words relabelled in place after 0.37 to 1.08 s; a save spent just after "falls never
  end runs"; "Gold lights fill it" waiting on the ride.

**The screens** (484, 486, 487):

- The title at 1000x560 and 1024x576 still takes two rows of doors, the chips over the logo; the short-frame rule would
  need about 1030 by 580 (487).
- At 320x568 the results' moment stands over the hat. Reduced motion's results and the results' hero shot keep the old
  framing (487).
- `?fps`'s card covers the rider on a mirrored results at 1080x607 and 1920x1080 (487).
- The family test's two looks: the clock bar alone at the top centre, and the callout in two styles, faint on bright sky
  (486).
- A 404 for one resource on the release build's first load, on both builds (484).

**The feel and the window** (454, 461, 463, 464, 467, 470, 481):

- The worth bar is short by its intervals (the tuck, the drift), the pay on the tick is short (a drift 1 to 2.5 s, a
  boost in the air 77 ticks), and the best pilot is not 8% quicker than the middling one. The switches aimed at them
  were not picked (493), and nothing else in the window was meant to make them, so they close the round short. Round 12
  has shipped (495), so a handling change needs a record bit of its own.
- A won piece ranks over a perfect landing no more often than round 11's does, 10 of 18 (463).
- A personal best always pays more: short both ways, and no pay that cannot be farmed can meet it (464, 467).
- Fair odds 11 of 24 as written and 17 as read: Petal Steps and six split pieces (the First Drop, Mirror Lake, Ash
  Market, the Blossom Leap, the Lamp Road and the Great Geo) are out of the band on both stand-ins, and the Serac Gate's
  first try is at 85% (461, 481; `notes/r12-f2.md`). Part credit pays a little over the stop's band (461).
- The first gate stays at 110 m on seven mountains: no place there passed the fair-ground rule, and 110 m fails it on
  five of the six tested (461, 470).
- `r8bars` marks four bars, each with today's figure held beside it as a floor: Frostfang's and Sakura's podium floor,
  Gullhaven's steering pace, "the opener gives nothing to a run that does nothing" and "always one run away" (27 of
  30). A link's run 1 keeps round 8's opener (481).
- The economy's worst cell holds under 10% at its bound, though single careers reach +10.7% (467, 470); three cells
  were priced again on the remade pools, the worst +9.2% (481).
- A screen turned mid-photo moves the close finish's lens up to 5.2 m in that frame (463).

**Frames, for round 13** (468, 483, 485):

- The results' first 3 s read +0.55 ± 1.27 by pair: one round leaned, the other read level. `m2b` names from the code
  what those seconds touch, the moment kit's ranged sends (`src/render/momentkit.ts` `sendFirst`), and the smallest
  thing to try, the whole arrays while a moment draws. Not measured, not mended (485).
- This laptop's GPU sits at one of two levels and keeps it for 100 to 200 frames, so one round can read the results
  +1.25 ± 0.57 where the morning's read +0.16 ± 0.14 (483, 485). A figure that needs the level wants a quiet machine.
- The buffers sent each frame cost 2.3 to 3.0 ms of Low's GPU frame together, none over 0.3 ms alone. Lowering it means
  nearly every per-frame send gone, and the scarf and the ribbons have no small mend (483, 485).
- The finish and the line hold 0.3 ms by the mean only (483, 485).
- Room at 1280x720 on Pinecrest, Frostfang and the Old Run: what would close it is the run's snow's own shading or the
  composite, one draw of 1.8 to 2.6 ms. The lighter snow saves 0.8 to 1.4 ms but lost its blind pair 6 to 1, and a
  first visit rides it until the full snow compiles (459, 468).
- No hitch: 3 to 4 frames over 50 ms a session on both builds in the sitting, most at a Ride press (489), and 9 to 12 in
  `g1`'s busier pages; the eight hitches left are named in `notes/r12-g1.md` (468).
- Garbage, 12.4 to 16.2 MB a second warmed on both builds (468, 489): the largest parts are `noise2` under
  `Course.ground` (1.3), three's uniform setters (1.1) and the terrain's row builder (1.0) (`notes/r12-g1.md`).
- Low at 6x is met on round 12 as a player reaches it (489). In `g1`'s pages the app's frame callback took 23 to 31 ms
  of a 33 ms frame, and the p95 wanted about a fifth of it back (`notes/r12-g1.md`).
- The sharp bar's stricter reading, the GPU's own p95, can fail by the scaler's own rule (468, 473), and its GPU level
  has not been taken on a quiet machine (483).
- The ride at 4x within 2.5 s: round 12 met it on one pass of two (2.45 and 2.62 s), and is ahead of round 11 on every
  pass (489). The sitting's stall check trips on that probe's own frame at the Ride click at 4x (0.88 to 1.0 s on clean
  tries, against a 1 s rule); a later sitting reads the probe without that frame (489).
- A lead, not a finding: round 12 at 144 and 165 Hz in real time, beside the screensaver and not paired, had 9 and 17
  frames over 100 ms and the sim at 58.1 and 57.5 ticks a second, where round 11 had none and 60.0 and 59.7 on 5
  December. It wants a paired take on a quiet machine before anything is said of high refresh; the sim's sameness at
  those rates is held by the suite either way (488, 489).

**The Trials, for round 13** (496): on the eight's turn each mountain keeps one measure for good, as eight mountains and
four measures turn in step: Gablefall and Frostfang perfect landings, Pinecrest and Lanternfall no get-up, Sakura Ridge
and Gullhaven style points, the Old Run and Ember Peak the clock. The sky, the mirror and the charms still change. It
shows from the ninth week, 15 February 2027; a measure that steps on once every eight weeks would mend it.

**The machine** (480, 487 to 492): the two takes that waited for a free machine are in: round 11's Gablefall room page
on 18 December (490), and the clean count by keys and by touch on 19 December, after a try the night before was voided
by another project's browser (491, 492). No take the round owed is left; the high-refresh lead above is round 13's.

The blue screens are decision 12 below.

## Decisions for the owner

**What section 8 defaulted to, and what the round did** (the owner's word after the stop was "merge and then keep
going"; the round took section 8 in three kinds, DECISIONS 454):

1. **Open the sim for feel.** The default was one window behind a new record bit, each change picked by hand at the
   stop. The window is open (bit 30), with round 11's sim list, part credit, the odds, the bot's fixes and the first
   gates. It opened without waiting on a handling pick, a call taken for now (454). No handling change is in it: the
   owner kept today's (493).
2. **Saved bests.** As the default: a best from before the update is kept, and marked until beaten (467, 472). The
   pools, The Twelve, the slow riders and the stage medals were made again under the new rules with no handling switch,
   as 454 item 2 rules when no pick is in by the end of wave B (479, 481). "None" was then the owner's answer, so they
   stand (493).
3. **The first charm gate.** Run 1 keeps 110 m with no tags (454). From run 2 every gate is readable three seconds out
   (465, 472). "Where the field has spread" holds on Lanternfall alone, at 575 m (471). The other seven keep 110 m, as
   no place there was both fair ground and clear of the start's pack (461, 470). Today's 110 m fails the fair-ground
   rule too, on five of the six mountains tested (461).
4. **What points are for.** Not the default style medal. Points come off the results' headline into Details, a call
   taken for now; the style medal waits for readers and is not built (454).
5. **"Call your rival".** As the default: built, as the way a player picks the run's goal (454, 467).
6. **The close finish.** As the default: a beat of its own within 0.5 s of a ghost. "Off under reduced motion" is read
   as the motion: the ease, the photo and the flashes are off, and the note and the verdict still sound (463, 465).
7. **Part credit.** As the default, in S0's form B, the result said in four words or fewer (454, 461).
8. **Sharpness against frame rate at 1920x1080.** As the default: room first. No floor rose (459, 468).
9. **The report card.** As the default: behind `?fps`, which stays reachable in a release as a tester's tool (459).
10. **The people pass.** As the default: you and up to three others, with the set pieces' first tries on the tuned
    build (454). Not yet ridden; its page is `notes/r12-people.md`.
11. **Carried from round 11.** EIGHT_FROM: not the release week but the week after it, with EIGHT_START chosen with
    it (454), set on the owner's word (496). Safari: WebKit is not downloaded; your word is asked at milestone 6 (454).

**What still needs your word:**

1. **The handling: answered, "Keep today's handling"** (493). F1 has nothing to build.
   - Anything else F5's page asks stands as built, and changes on your word, most of it in a line or two: the save's
     heading and grace (457, 463); the camera's follow through the picture's slows (463); the combo chip's bare figure
     and its wait (465, 477); the run-2 Daily (468, 475); Lanternfall's first gate (471); the line cards on Gablefall's
     street and roofs (471, 474); the first gate's tags and Gullhaven's beacon smoke (472, 474); the race words (477,
     478); the boost's tip (477); run 1's opener on Pinecrest, 40 s or 20 (481).
   - What is in the sim is fixed since round 12 was published (495): the landing fix on Gablefall's street (470), the
     save's heading and grace, and Lanternfall's first gate. A change to one needs a record bit of its own.
2. **The pools stand as made** (454, 479, 481, 493): on the window, with no handling switch. No pick is coming, so they
   are not made again and the best's pay is not priced again.
3. **The people pass** (454; `notes/r12-people.md`). You and up to three others, fifteen minutes each on the
   candidate, by the brief's route: a private window, the screen held sideways, keys or touch, the answers on one
   page. No critic stands in for it. It also reads what the lab could not: the Serac's first try, left easy for it
   (461, 470); the three pieces the critics still misread (474); the ghosts' dots on the middle arch's sign (471).
   And from `qa` (486): whether the first press's sound lands on the press (the output has it 0.59 s after), a real
   screen reader on a phone, and a crash that costs places, to see "The crash slowed you".
4. **Safari** (454). Download Playwright's WebKit for a check at milestone 6, or no Safari check this round.
   - Playwright's WebKit is not installed on this machine and nothing was downloaded, so no Safari check ran this
     round (486). A real iPhone or iPad would do as well.
5. **EIGHT_FROM's week: answered, "Yes, next week"** (496). The Trials turn over all eight from 2026-W52, which begins
   on Monday 21 December, opening on Gablefall; a Trial ridden in the release week, 2026-W51, keeps its mountain. The
   weeks are fixed now that they are published.
6. **The CrazyGames upload** (450, 454). The merge, the push and the public site are done on your word (494, 495). The
   upload is yours: the release zip is built and checked here, and sent nowhere.
7. **The calls taken for now** (454). Each changes on your word:
   - the speaking order, Q0's, with the charm gate's row;
   - points off the results' headline, not a style medal;
   - the working readings that loosen a bar (a gate's row counts as one thing; words that change in place are not
     new; your own fall or save and the avalanche under 20 m are exempt from the 1.5 s rule; and the rest in 454).
     Every lane reports each such bar both ways.
8. **How the sharp bar is judged** (468, 473). The brief's bar at 1920x1080 reads the frame's p95; the round's
   stricter reading takes the GPU's own. The scaler holds full size until 30% of frames pass 17.5 ms, so the stricter
   reading can fail by the scaler's own design.
   - Met both ways on three mountains: the frame's p95 16.8 ms, the GPU's 14.2 to 14.4 ms at 0.85 (483). Taken beside
     the screensaver's process, not on a quiet machine, so the question stays yours for a later round.
9. **"A personal best always pays more"** (460, 464, 467). The brief's bar cannot be met by a pay that cannot be
   farmed: a bounded pay cannot outrun a slower run's passes, missions and levels. It is reported short, not
   redefined. The brief is yours (454): keep the bar, or change it.
10. **The machine for the quiet sitting** (451, 473, 488 to 490). Milestone 6's before-and-after sitting is taken alone
    on the machine (451). Your OLED Care screensaver played a video on the GPU from 00:41 to about 09:00 on 15 December,
    beside every lane's pages. It is yours and was not stopped, and a GPU level taken beside it does not stand (473).
    Its process ran beside every frame page of 17 December too (483). From about 20:36 that evening your Ableton session
    ran too, and every timed take after it stalled, a control on the old build among them (487). The sitting began at
    23:01, once Ableton Live had closed, and took the room bar clean by 23:35; from 00:03 another project's Playwright
    browsers (two from 00:47) stood beside the machine, and the rest was not taken that night (488). It ran the next day
    as the machine came free, 10:39 to 22:08 in five chains, with your screensaver beside every probe from 14:41
    (labelled: frame and time figures stand beside it, GPU levels do not), and stopped four times for a stall on both
    builds or an unfit machine (489). Its one page left, round 11's Gablefall room page, was taken alone at 23:31 that
    night on a fit machine, clean (490).
11. **The short bars.** Whether to release with what is left short, three of the sitting's five frames bars among them
    (488, 489).
    - The count: as read, met by keys on `q4`'s build, and by touch in one sitting of two; as written, short where
      the gate rows stand; far nearer the bar than round 11 either way (482, 484). The gate readers and the sheet by
      keys: met. The new-player critic: 6 and 6 against 8. The blind HUD pairs: round 12 picked in 2 and 3 of 12
      against 8. The faults the critics named are fixed (`q4`, 484).
    - Left as built (484): "The crash slowed you" does not say how many places (the place's tick does); a critic's
      "The crash cost you 2 places" is five words, over the four. After a key-opened Details closes, Space opens it
      again (standard key focus). No screen reader or iOS device has tried the new focus.
    - The frames: the sharp bar met both ways; the cruise within 0.3 ms; the results and the finish under 0.3 by the
      mean, not yet by the interval; this laptop's GPU sits at one of two levels, which one round can tip by a
      millisecond (485); the buffers re-sent each frame cost a third of Low's GPU frame on this laptop, a finding for
      round 13 (473, 483).
    - QA as CrazyGames runs it: passed in Chrome and Edge at 907x510, 1920x1080, 800x450 and 1080x607 and on a phone
      held sideways, with nothing in the console (486). The family test: 8 of 10, level with round 11's bar, not
      over it. Its worst three: the combo's clock bar standing alone at the top centre when the chip gives way (your
      F5 items 5 and 6); the arch row cut at 907x510, mended since (487); and the callout's rider name set upright
      inside an italic line, faint on bright sky (a look since round 10, yours to call).
    - `qa`'s faults (487): mended but one. A row that rises with the rider in the air can stand 2.75 to 2.83 s, under
      the three seconds; no flight allowance holds every air row between 3 and 5 s, as a landing's pay is not yet
      foreseen. On CrazyGames' usual frame a door's "New" is now a dot on its corner, not the word.
    - The sitting (488 to 490): the room at 1280x720 is met on round 12 and on round 11 alike, eight of eight each, so
      no win is claimed there. Low at 6x as a player reaches it is met on round 12, 8 of 8 on both passes, where round
      11 is short. The ride at 4x within 2.5 s is short on round 12 by 0.12 s on one pass of two (2.45 and 2.62 s),
      though ahead of round 11's 2.65 and 2.92. No hitch in a session (3 and 4 frames over 50 ms) and garbage (14.1 and
      16.2 MB a second) are short on both builds alike. A lead to settle before any claim for high refresh: round 12 at
      144 and 165 Hz in real time, beside the screensaver and not paired, lost frames where round 11 had not on 5
      December (489).
12. **This laptop's blue screens** (480). Three in one night on 15 December, two of them with nothing of ours
    running: 0xD1 and 0x1E, every one at the same offset in one driver, as with every crash since November. The
    minidumps need an administrator to read, so the driver is not named here. Updating the graphics, network and
    chipset drivers is advised, and reading the minidumps (WinDbg's `!analyze -v`, or the Event Viewer's 1001 entry)
    would name it. Since 480 the lanes run one at a time. One more came on 17 December at 19:36 (0xD1), with one
    headless browser at 18% CPU and nothing else of ours running, after two days clean: the guards lower the odds,
    and only the driver can end it.

## The fifteen-minute route

The brief's "Before the release", on the release build, which is live at https://urbantorque.github.io/ghost-sled/
(495): the addresses below go on the end of that one, on any device. To ride it from this computer instead, build it
with no browser open, as the lanes do (480): `npm run build` (tsc, then Vite into `dist/game`), then `npx vite preview`,
and open the address it prints in Chrome; `npx vite preview --host` also prints an address a phone on the same network
can open. Or upload `dist/ghost-sled.zip` (from `npm run release`) to the CrazyGames developer portal and open it in
their QA tool. Keep the sound on. A private window is a first visit, and keeps its save until it is closed.

On the release build `?debug&m=N` picks a mountain, open or not (0 Pinecrest, 1 Frostfang, 2 Ember, 3 Sakura, 4
Lanternfall, 5 the Old Run, 6 Gullhaven, 7 Gablefall), and `&tier=low` forces Low. `?fps`, with or without `debug`, puts
a readout in the corner and a report card on each run's results, with a Copy button. The test saves (`save=`), `roll=`,
the feel switches (`feel=`, `sens=`), `gate1=` and `gifts=` work only on the dev server (`npm run dev`), as F5's page
uses them. A Pinecrest run takes about 2.5 minutes; the Old Run is the shortest, 78 to 106 s for its pool's riders
(`notes/r12-p1.md`).

1. **Runs 1 to 3 as a new player (8 minutes): a private window at 907x510 in Chrome's device toolbar, by keys, no
   switches. Ride, then Run Again twice.** Run 1 opens on the ride: for 20 s no race, no names and the riders dots; then
   the race comes in with one rider named, who answers you until 40 s. The place steps calmly, a pass said once as its
   reason, and your own fall or save is said first. On the title Ride names the run's goal; from run 2 a card on the
   snow says it after the start call, and the charm gate's row stands whole three seconds out: over each arch its glyph
   on a disc in its family's colour, then its gist. In the last 300 m the pill gives the gap in seconds. Cross within
   half a second of a rider and the finish has its own beat: a quarter speed, a white flash, a held note, then "Juno
   Vale 0.2 s behind" on the finish card. From run 2 the results give the verdict against your last run ("4.1 s quicker
   than last time") and one thing to try ("7.2 s to find in Mirror Lake: 2 falls there"). Answer: did the screen ever
   say more than you could read? Did you know what each charm arch gave before you chose? After each run: did you know
   what you were riding for? Did the end feel like an end? Did the results tell you how you did?
2. **A set piece on three mountains (3 minutes): the same window at 800x450 held sideways, by touch, `?debug&m=1`, then
   `?debug&m=2`, then `?debug&m=6`.** Each one's first piece is in stage 1: Frostfang's Serac Gate ("Outrun the span as
   it falls"), its first try left easy for this pass; Ember's Cinder Gate ("Beat the ore train through the mountain"),
   made harder, with the Caldera Leap next; Gullhaven's Lighthouse ("Ride in the lighthouse beam at every mark"), its
   first marks wider. Ride each through its piece, then go to the next address. A win strikes at the rider: a gold
   crater, a fountain of white-gold stars, a flash and the picture at half speed for a quarter second, with its
   family's sting. A loss says how it went in four words or fewer ("One roof short"), and a close one pays part of a
   lantern; a fall inside the piece pays nothing. Answer: when you won one, did you feel it? When you lost one, did you
   know why? On Gullhaven, does the beacon smoke stand over the first gate's arches as you come in?
3. **Full screen at 1920x1080 (2 minutes): `?debug&m=5&fps` on a 1920x1080 screen in the browser's full screen (F11), by
   keys.** The Old Run is one of the sharp bar's three mountains. Ride it to the line; the card on the results gives the
   tier, the scale, the frame's median and p95, the longest frame and the GPU's name. Answer: is the picture sharp, and
   smooth?
4. **Low on the cheapest device you have (2 minutes): `?debug&m=5&fps` at the public address; Settings, Quality, Low;
   Ride.** On the results press Copy and paste the card into `notes/r12-people.md`. Copy works over the network's plain
   http too, by the page's own copy (`src/ui/fpscard.ts` `copyText`). The card's tier line says "picked in Settings",
   "set by the link" or "guessed for this device"; `&tier=low` would force it, but the bar is the Low a player reaches.
   Does it look made, and does it run smoothly?

`notes/r12-f5.md` has an address on the dev server for each look F5 asked about, with its answer at the top.

## Where things are

- **The decisions:** DECISIONS 450 to 495. 454 is the owner's word after the stop and how the round took it, 479 starts
  milestone 6 before F5, 480 puts the lanes one at a time, and 493 is the owner's answer on the handling. **The look and
  the voice:** ART.md 8 (time bent at the edges, the rewards' body, the finish), 9 (the tiers' anti-aliasing), 10 (the
  Voice, the HUD and its words, the gate's row, the title on a short frame, the results' focus), 14 (a set piece's line
  and its lantern) and 15 ("Tiers, designed": Low's anti-aliasing).
- **Each lane's notes**, `notes/r12-*.md`. Milestone 0: `r12-q0.md`, `r12-g0.md` (its frame bars in `r12-perf.md`),
  `r12-f0.md` (the feel build's route in `r12-feel-route.md`), `r12-r0.md` and `r12-s0.md`; the stop, `r12-stop.md`, and
  its checks, `r12-checks.md`. Wave A: `r12-q1.md`, `r12-g1.md`, `r12-f2.md`, `r12-r1.md` (with `r12-r1-art10.patch`)
  and `r12-b1.md`. Wave B: `r12-q2.md`, `r12-f3.md`, and the rails in `r12-g1.md`. The measuring lanes, `r12-m1.md` and
  `r12-m2.md`, and the fix lanes after them, `r12-f4.md`, `r12-j1.md` and `r12-q3.md`. F3 with no switch: `r12-p1.md`.
  Milestone 6: `r12-m1b.md`, `r12-m2b.md`, `r12-q4.md`, `r12-qa.md`, `r12-q5.md` and `r12-sit.md`. Your pages:
  `r12-f5.md` (F5) and `r12-people.md` (the people pass). The briefs are in `notes/r12-briefs/`, the lane rules in
  `notes/r12-lanes.md`.
- **Say less:** `src/game/voice.ts` (the Voice: who speaks in a run, its two places, the gaps, the gate row's reserve);
  `src/render/archtags.ts` (the gate's row: each arch's disc, glyph and gist, kept inside the edges, a stair on an
  upright phone); `src/ui/hud.ts`, `src/ui/notices.ts` (cards that wait their turn, what a screen reader hears) and
  `src/ui/fx.ts` (the paid line).
- **The window:** `src/game/windowrules.ts` (the rules a run is handed, bit 30), `src/sim/partcredit.ts`,
  `src/sim/charms.ts` (`FIRST_GATE_Z`, Lanternfall's 575 m), `src/sim/moments.ts` (S0's odds) and `src/bot/bot.ts`. On
  the dev server only: F0's candidates in `src/sim/feel.ts` and `src/game/feeldev.ts`.
- **Rewards and the finish:** `src/render/rewards.ts` (the rewards' light), `src/game/winbeat.ts` (a win by its verb's
  family), `src/game/timescale.ts`, `src/render/camera.ts` and `src/game/director.ts`.
- **The goal and the verdict:** `src/game/goals.ts` (`runGoal`, the called rival), `src/game/verdict.ts`,
  `src/ui/results.ts`, `src/game/progress.ts` (`BEST_PAY_PER_S`) and `src/game/settle.ts` (`medalsFor`); the remade
  pools' rules in `src/game/field.ts`, `src/game/ladder.ts`, `src/game/slowriders.ts` and `src/game/pacer.ts`.
- **Frames:** `src/render/lowcuts.ts` (the far things drawn late, every tier), `src/render/charmgates.ts` (the arches as
  uniforms, and drawn over the Cloud Sea), `src/render/trails.ts` (the rails' gold at 0.6), `src/game/ghosts.ts` (the
  bots' jobs in one kept worker), `src/ui/fpscard.ts` with `src/game/framereport.ts` (`?fps`), and G0's probe on the dev
  server, `src/render/postfx/passprobe.ts`.
- **Captures** (git-ignored) under `shots/r12/`: each lane's folder, the critics' replies in `shots/r12/critics/`, and
  the main lane's suites, merges and release log in `shots/r12/main/`. The sitting's builds, log and pages are in
  `shots/r12/sit/`.
- **New tools:** `scripts/r12/`, each lane's probes, labs and captures under its name: the feel lab (`feel-lab.ts`,
  `feel-worth.ts`, `feellib.ts`), S0's odds (`s0-odds.ts`, `s0-pool.ts`), the best's pay (`r1-bestpay.ts`), the count
  (`q0-count.js`, `m1-count.sh`, `m1b-race.mjs`, `q5-simtime.mjs`), the gate row's lab (`q5-rowlab.ts`), qa's matrix
  (`qa-session.js`, `qa-digest.mjs`) and the sitting (`sit.sh`, `sit-run.sh`, `sit-digest.mjs`). In `scripts/playtest/`:
  `g0/` (where the GPU's time goes), `g1/` (g1's batches and stills), `g6/` (G6's yardstick), and `r12-b1-*` and
  `r12-r0-*` (the close finish's and the run's arc's captures). The slot scripts, `browser-slot.sh` and `slot-take.sh`,
  count live browsers and take under one lock (451, 452, 466).
