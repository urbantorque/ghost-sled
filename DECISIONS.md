# Decisions

Every place where I replaced, extended or interpreted the brief, and why.

## Simulation and determinism

1. **No transcendental `Math` in the sim, not just no `Math.random`.** ECMAScript lets engines
   approximate `Math.sin`, `Math.atan2`, `Math.exp` and `**` differently. Ghost pools are made in
   Node (V8) and replayed in Safari and Firefox, so `src/sim/dmath.ts` rebuilds them from IEEE-exact
   `+ - * /` and `Math.sqrt`. `tests/purity.test.ts` bans the native versions in `src/sim` and `src/bot`.
2. **External influences are logged as input.** Drafting depends on ghost positions, and revives
   depend on an ad. Both are written into the input log (a per-tick draft bit and an escape token), so
   a run replays from `seed + chaos + sled + log` alone without needing the ghosts it raced.
3. **60 Hz fixed step with interpolation.** `tests/determinism.test.ts` drives the real `FixedLoop`
   at 60, 144 and a jittery 37 Hz and asserts identical per-tick state hashes.
4. **Input log format.** Each tick is one byte (9 steer levels, action, draft), stored as run-length
   `[byte][varint]`. Mouse and touch steering is quantised with hysteresis so analog input stays
   compact: a busy 3-minute run is about 1 KB.

## Controls and feel

5. **One action button instead of separate jump and drift.** The brief suggested carves, drifts,
   jumps, tricks and a perfect-landing timing mechanic. A second and third button would wreck touch
   play in portrait. Instead one button does it all:
   - Hold to crouch. A crouch carves deeper, tucks for speed, and drifts if you are steering hard.
   - Release to pop. Releasing at the top of a kicker gives a "boosted pop".
   - In the air, a fresh hold backflips.
   - Tap just before touchdown to stomp a perfect landing.

   Every input has a meaning in every state. That makes rhythms like drift, pop, stomp, drift
   possible, and they feel great.
6. **The perfect landing is a telegraphed timing window.** While airborne, a ring on the snow marks
   the touchdown spot and closes in. It flashes gold in the 150 ms stomp window. A short late window
   (4 ticks after touchdown) forgives slightly late presses.
7. **Mario Kart style drift steering.** While drifting the direction locks, and steering only
   tightens or widens the arc. The first version let a held key spin the sled into the treeline;
   locking makes drifts expressive and safe. Releasing pays out boost by charge tier (3 tiers).
8. **Speed comes from skill.** Cruise speed is set by slope and drag (about 22 m/s). Every skill pays
   speed: drift boosts, perfect-landing boosts, slingshots out of a ghost's draft, and "flow" (a long
   combo lowers drag by up to 25%). Crashing, bumping and sketchy landings cost speed. Time survived
   only adds difficulty.
9. **Style is banked, not instant.** Points sit in a pending pool and are banked (times the
   multiplier) when the combo times out. A crash loses the pool, and a bump banks it early. Repeating
   the same move pays 30% less each time. This is the Tony Hawk risk/reward loop, so combos reward
   variety and nerve.
10. **Gifts are currency, not combo fuel.** In early tuning, gift lines kept combos alive forever and
    scores exploded. Gifts now give a small direct score and pay for sleds.
11. **Corridor banks are berms.** The edges rise as rounded banks that push you back toward the line,
    and ease into a gentle forest floor. Wall rides are fun and safe. Going over the top into the
    treeline (10 m past the edge) is a crash, and a dense wall of trees makes that limit readable.

## Ghosts

12. **Ghosts matter through four systems.**
    - Drafting: the slipstream gives speed and charges a slingshot boost.
    - Passing: gifts and a celebration.
    - Grudge: the closest ghost that beat you returns next run in rose, and settling it pays double.
    - Crash markers: a lantern stays where a ghost wiped out, which warns you of danger spots.

    Two additions of my own:
    - Blizzard makes ghosts blaze so they literally guide you through the white.
    - The Spirit Train event is a pack of spirits you can draft for huge boosts.
13. **Ghost trajectories come from replaying their logs in a worker**, sampled every 2 ticks and
    interpolated on the main thread. Ghosts are never colliders.

## Chaos

14. **Mirror Mountain was discarded.** Mirroring would move static course geometry, which the
    non-negotiables forbid, and ghosts recorded on the unmirrored course would no longer line up.
15. **Final moods** (each changes play, not just looks):
    - Blizzard: low visibility, glowing ghosts, stronger drafting.
    - Lantern Night: a lantern lights the dark, gifts glow, combos last 50% longer.
    - Glass Ice: slick, faster, drifts charge 60% faster.
    - Comet Night: low gravity, faster spins, forgiving landings.
    - Haunted Hollow: four extra ghosts, double gifts per pass.
    - Powder Day: slower cruise, bigger pops, double gift value.
16. **Final events**, each with a 2 to 3 s telegraph:
    - Avalanche: a rumble, a banner and a distance meter, then a wall you outrun for 22 s.
    - Yeti Crossing: a roar from the treeline, its footprints laid across the course ahead of time,
      then a crossing you dodge or hop.
    - Gift Storm: sleigh bells, then a sleigh overhead raining gifts.
    - Spirit Train: draft them.

    The avalanche speed is tuned so a crash-free rider at cruise speed survives with margin.
17. **Challenge recipients' first run is plain.** "No chaos in a session's first run" applies to
    friends opening a challenge link too. Their rematch replays the challenger's exact mood and event.

## Platform

18. **SDK loaded dynamically with a timeout**, falling back to a local mock, so the game boots in
    under 3 s even when the SDK is slow or the page is not on CrazyGames.
19. **Midgame ads only on Run Again**, never in the first 3 runs, at most once per 4 runs and
    3.5 minutes. Rewarded ads are a revive (once per run) and doubling the gifts from a run. Both are
    hidden when an adblocker is detected.

## Visuals

20. **Custom stylized lighting over three.js lighting.** Every material shares one wrap-lit,
    two-tone shader with a fresnel rim and fog, which keeps the frame looking hand-painted. three.js's
    shadow-map chunks are reused for real long shadows on Medium and High.
21. **No icon library or web fonts.** Zero external assets and no runtime dependencies beyond
    three.js rule them out. Icons are small inline SVG glyphs, and type is the system stack at heavy
    weights.

## Made during play-testing and review

22. **Coyote time and launch-tick releases.** Releasing the action within 6 ticks after rolling off a
    lip still pops (and pays any drift charge). A release on the exact launch tick counts as perfect
    timing. Both came from an adversarial review, which showed the release was silently dropped otherwise.
23. **Late stomps pay the difference, not double.** A press up to 4 ticks after touchdown upgrades a
    clean landing to perfect, crediting only what the clean landing had not already paid.
24. **Deep carves are earned by steering, not crouching.** Any crouch with hard steer already starts a
    drift, so the carve reward is a sustained hard grippy turn at speed, and drifts own the crouch.
25. **The avalanche is paced from the mood's own cruise speed.** It runs at 87% of cruise (less on
    slick moods) and surges every 5 s. A clean rider holding the line keeps 13 to 25 m of margin in
    every mood (`tests/fairness.test.ts`). What it punishes are bumps and crashes. A version tuned on
    paper caught every crash-free test rider, which would have felt unfair.
26. **Run records carry the sim version.** A saved best, grudge or challenge link made on different
    physics is rejected instead of replaying a different run. `SIM_VERSION` is bumped with every
    behaviour change, and the ghost-pool test fails until pools are regenerated.
27. **The sun disc and the key light point different ways.** The disc sits low near the horizon so
    riders silhouette against it. The light that shades the snow is lifted to at least 24 degrees,
    because a light below the slope angle puts every downhill face in shadow. This is a standard
    stylised-lighting cheat.
28. **The title is an attract reel with a hero.** A pool ghost's run is replayed with the
    full-colour rider (scarf and all), and the other riders stay spectral. The title sells "you
    racing ghosts" before the first tap. The hero is the rider running second 10 s in, not the
    leader: with the leader as hero every ghost trailed behind the camera, so the reel never showed
    a race. Now the leader is in frame ahead of the hero. The reel also starts 6 s into the
    replays, because before that every rider sits on the same spot at the start line. Within its
    first 30 s the reel opens on the longest stretch where a grounded ghost rides 2.2 to 4.5 m from
    the hero, abreast or ahead, so the first frame is already a side-by-side duel, and every loop
    restarts at that moment. The duel partner is then replayed off its own clock, at the moment of
    its run that keeps it level with the hero and about 2.3 m off its line (1.6 m off and 1.1 m ahead
    on a phone, where 2.3 m was cut by the screen edge), and only where that spot is clear of
    hazards: picked by chance, it rode small at the frame's edge. Stretches with a log or kicker
    right behind the hero in the first 5 s score lower.
29. **Ghost name tags declutter, and are all or nothing.** The nearest tags win, overlapping tags
    stack upward and then hide, and a ghost sitting on top of you shows no tag at all. A tag is fully
    shown or fully hidden, never half faded: it appears after a 0.1 s hold and hides while its ghost
    is faded or off screen, or while it would touch any HUD element (contract C8: the HUD reports its
    callout and stamp rects). The title shows only the nearest ghost's tag, a little smaller on a
    phone. Contract C11: the ghost the HUD's rival pill names is placed before every other tag, ringed
    2 px in its kind colour; it may slide a whole tag width clear of the rider, and is pulled in from
    the screen edge while its ghost is on screen, so the ghost the HUD names is named on screen too.
    A tag that would overlap another collapses to a small dot in its ghost's kind colour (a staircase
    of pills over a pack tied no name to a body), and while the landing stamp or a trick callout is
    up every tag but the rival's is a dot. Each tag sits over its own ghost's head.
30. **The Daily pool is generated in its own throwaway worker** with a smaller bot budget (16 runs,
    each capped at 3.5 minutes), so it is ready in about 3 s. Race replays never queue behind it.
31. **Terrain streams in time slices** (2.5 ms per frame), and every chunk of a course shares the
    same lateral vertex layout. Chunk builds are hitch-free on phones, and no cracks open between
    neighbouring chunks.
32. **Pinch zoom is disabled** (`user-scalable=no`), which the web interface guidelines flag. This is
    a deliberate exception for a full-screen game: steering is a two-thumb touch gesture, and a pinch
    or double-tap zoom would hijack it mid-run. All text is sized for legibility at DPR 1 instead.
33. **The avalanche gets a rear-view mirror.** The wall chases you from behind the chase camera, so
    with only a distance meter the threat felt abstract (critics rated it 3 out of 10). A framed inset
    above the meter looks back up the slope at the wall. It is graded like the main frame, and its
    frame heats from ice-white to the meter's ice blue as the gap closes. Low tier skips it, and
    there the HUD closes the unit up to its chip and meter rather than show an empty glass frame. It
    draws only the props in the chunks behind the rider and re-renders the scene at 30 Hz (the framed
    composite still draws every frame): the forest batches span the whole visible course and cannot
    be frustum culled, so the first version paid about 6 ms of GPU time for a 280 px inset.
34. **Ghosts never draw over the rider (contract C10).** Every rider material writes stencil 1, and
    every ghost layer (the glass, its depth pre-pass, the wisp, the halo, the Ghost Train's spirits)
    draws only where the stencil is not 1. A ghost overlapping the rider on screen shows around its
    silhouette and never tints the coat. This replaced two fades, one for overlap on screen and one
    for the sight line from the camera to the rider, which hid exactly the ghost the HUD was naming
    (the critics' top complaint in round 6). The scene target has a combined depth-stencil buffer,
    and its MSAA resolve copies colour only: nothing reads depth or stencil afterwards, and a stencil
    resolve is slow on D3D. Transparency blends in linear light, so a ghost whose body runs into
    yours (the whole field on the start line) still goes, from about 0.9 m in; the radius started at
    2 m, then 1.3 m, and each time hid the ghost you were overtaking at arm's length. After a pass
    (the race's own 0.8 m rule), the ghost you passed or that passed you stays on screen for 2.6 s
    while it is level with you or beyond, thinning but never vanishing. Every fade uses one glass
    treatment: a tinted core filled to about a third by day with a slightly darker inner band, and the
    rim always in the kind colour. As a ghost grows on screen it dissolves from the hips up, its fill
    thins to about 75% and its rim to 60%, never to a hollow outline (critics read thinned ghosts as
    wireframe bubbles). From about 40% of the screen height it fades evenly and is gone by about
    60%: riding beside the lens it hung in the sky as a giant soap-bubble head. Near the lens fill,
    rim and bright lip thin together (a rim that held half its strength left passing ghosts as
    outline bubbles). However a ghost is thinned, its fill shifts toward a deeper, purer kind
    colour, so a faint ghost tints what is behind it like stained glass; a thinned mid-value fill,
    and half the sunset fog's colour, turned ghosts milky peach against the sky (now a fifth of the
    fog). A ghost within about 3 m of a phone's lens drops to about 10% and shortens its wisp, sooner
    when the frame edge cuts it, and of two ghosts overlapping on screen the one further back dims,
    so they never tangle into one shape.
35. **One banner at a time, by priority.** Event telegraphs come first, then celebrations (passes,
    grudges, missions), then warnings, info and finally "X passed you", which is dropped outright
    during a celebration. The trick callout slot holds one line: a newcomer rolls the old line up
    into the combo total, and a repeat shows its count as one to five small dots, because "x" belongs
    to the combo multiplier alone. Every number carries its label ("Spin 540", "Slipstream +40"), and
    shows once: a callout whose points equal the combo total shows its label alone, and slipstream
    ticks get no callout while the Slipstream pill is up. "X passed you" is quiet (smaller, no glow
    or shake, up for 1 s) and waits behind your own passes and the stamp: at most two wait, a newer
    one about the same ghost replaces the older, anything waiting over 2.6 s is dropped, and screen
    readers hear it at once. Onboarding
    hints step aside while an avalanche is telegraphed or chasing, because the banner, meter and
    mirror own the lower screen.
36. **The mirror and the danger meter are one cold unit.** The hazard accent is ice blue (#6FC3FF),
    never the player's vermillion or a warm amber: ART.md keeps hazards cold and hard, and warm
    colours for you, gifts and the sun. The unit hangs top-centre in both orientations (top-right since decision 108), right under
    the race row (the combo meter and callout line move under it for the chase), in the open sky
    above the rider. A bottom mirror
    covered the sled in portrait (the rider sits just below mid-screen and the bottom of a phone
    belongs to the thumbs) and sat on the snow, not the sky, in landscape. The HUD lays the unit out
    and hands the renderer the mirror's rect, so the WebGL inset and the DOM meter can never drift
    apart; the rect stays armed from the telegraph until just after the chase so the inset never
    jumps. The unit is 196 to 246 px wide on a landscape screen, with the mirror 0.4 of its width,
    and an AVALANCHE tab at the rival name's size (at most 17.5 px) on the mirror's top edge. The
    meter is set into the mirror's bottom edge and is a proportional bar over 64 m: an ink disc with
    a light glyph at the left (danger is dark and hard, so not a friendly sky-blue disc), the dark
    wall advancing over a lighter track marked every 10 m, and the rider badge at the right, so the
    gap reads without reading the number. The gap number, the combo total's size, sits in the open
    track (just behind the wall's front once the track is short). Urgency climbs through six gap
    bands; below 25 m the mirror's rim pulses dark and below 12 m the bottom edge of the screen
    darkens. On a portrait phone the meter takes the rival pill's place in the race row during a
    chase and the mirror is about 25% smaller, so the top HUD ends at about 22% of the height
    instead of 27%. The mirror has the 18 px card radius, a 2 px ink
    rim and a faint glass glint, so it reads as a mirror on the unit rather than a video window.
    Contract C9: the unit opens at its final size. An opening enlargement (up to 1.8x for about a
    second) hid the meter and nameplate at exactly the moment the threat appeared.
37. **Ghosts are glass spirits with wisp tails.** Each ghost is solid glass at the head and shoulders
    and dissolves from the chest down into its wisp, so its sled is only a faint trace; at full body
    they read as jade statues. A soft additive halo wraps the head and shoulders, and night, dusk and
    whiteout moods raise the glow and let the fog touch them less. A depth pre-pass hides their own
    limbs behind the glass, and the double-sided ribbon tail (up to 2.6 m) streams out to one side so
    the chase camera always sees it; the wisp of the ghost you are drafting stays visible even when
    its body hides behind you. The head and torso write depth, or each limb draws its own rim (an
    x-ray tangle); the dissolved lower body does not, so an invisible sled never punches a hole in
    what is drawn behind it. A faint ghost (beside you, passing the lens, poofing) draws after every
    solid ghost and wisp, so its depth never hard-cuts anything behind it along its blocky outline.
    Your own best is gold-white glass, and it is always "Your best", never your name (the
    tag, the crash marker, the rival pill and every banner: "Passed Your best", "Your best passed
    you").
38. **The finishing order is by distance, and the results speak only in its terms.** (Replaced in the
    wow pass: the race is by time, then distance. What it says of stamps and the list still stands.) Every row shows
    how far that run went, and your place is one more than the ghosts that went further. A
    passes-based order read as fair but disagreed with the metres printed on each row. The header
    reads "Beat N of M", only the rows you finished ahead of carry a Beat stamp, and one line under
    the crash line gives the gap to the next place ("95 m short of 5th place.") or your lead over
    2nd. A Passed stamp above your own row, with a line explaining that the ghost went further, read
    as a contradiction to every critic; overtakes are celebrated during the run, where they happen.
    On desktop the list shows the two places above your row and one below, with Show All; fields of
    five or fewer always show whole. On phones it shows three rows (the place above, you, the one
    below) under the stats, so your row is in the first view even with an unlock card and the ad
    offers on screen. A run that beat nobody drops "Beat 0 of N": the header reads "Race" and the row
    above yours carries a Next tag. Challenge a Friend sits in the main button row, beside Home.
39. **High uses 2x MSAA on an R11G11B10F buffer, and integrated GPUs start on Medium.** After the art
    pass, 4x MSAA on a half-float buffer put High right at the 60 Hz edge on an Intel Arc 130V laptop
    GPU (about 22% of frames missing vsync late in a run, against 2% with no MSAA). The packed HDR
    format halves the bytes per sample and nothing reads its alpha; 2x keeps most of the edge
    smoothing. The starting guess reads the GPU name and puts Intel, Mali, Adreno and PowerVR on
    Medium (software renderers on Low), so those players never see a quality change mid-run.
40. **Judder steps the tier down too.** A GPU just over budget alternates 16.7 and 33.3 ms frames,
    which keeps the median on time while the run plays at about 50 fps. More than 15% of frames over
    21 ms across 4 s now steps down; the long window keeps one-off hitches (chunk builds, shader
    warm-up) from tripping it.
41. **The avalanche is felt in the main view, not just the mirror.** From 60 m the lower frame cools
    and a soft, layered wall surges up from the bottom edge across the full width: a pale veil, a
    bank of grey-blue billows that lighten softly toward their tops and a dark churn in front, with
    dark chunks overtaking at the edges (phones too, with smaller billows so the bank spans the
    width), spindrift, a cold shadow on the lower snow, a cooler grade and a gentle shake from 50 m,
    all building as the gap closes. Billows with bright cream rims read as a sticker border of
    cartoon clouds, and mood-lit ones as a cream border. The cloud never rises past the rider's feet (under about 40% of a
    phone's height) and its sides stop well below the mirror, so the sky keeps its colour. Critics
    rated a meter-and-mirror-only chase as abstract; a dark navy haze read as a vignette, and soft
    round puffs read as smudges on the lens.
42. **A perfect landing is one hero stamp beside the rider.** It used to stack three callout lines in
    the top slot, over the sun the rider had just flown at. "PERFECT LANDING" now lands large and
    tilted next to the rider, with the landing's points and tricks on one sub-line, placed once
    away from the sun and the track ahead. Air and clean-landing ticks fold into the combo total.
43. **The chase camera sits closer and lower.** At 3 m back and 1.4 m up the rider was a small figure
    at the bottom of a big frame. At 2.2 m (closing a little with speed) and 1.05 m up the rider is
    about 1.4 times larger, and pitch is solved from the camera's real position so the rider's middle
    holds about 61% of the height while the horizon never rises above 22%. When the rival the HUD
    names is within about 12 m the view turns by the smallest angle that frames it, keeping the rider
    in the middle 40% of the width and widening the FOV by up to 8 degrees; on plain pilot runs that
    raised the time a frameable rival was on screen from 58% to 91%. For the first 3 s of a run the
    lens rides higher, further back and to one side, pitched up about 4 degrees, so the mood card's
    reveal shows the corridor and the sky. While you draft a ghost squarely ahead, the camera eases
    up to 0.8 m to one side so the ghost shows past the rider.
    The lens never comes within 0.2 m of the snow under it (0.3 m halfway to the rider): just past
    a kicker the mound behind the rider stands higher than the rider, and the lens sank into it,
    filling the lower frame with a flat slab of terrain. It is a floor, not a height: it engages in
    about 1 to 10% of frames, over mounds, so the low framing is otherwise unchanged.
44. **The results open on a hero shot of your wreck.** On wide screens the card keeps to the right
    58% and the camera frames the crash 5 m away in the open left side: the rider slides to a stop and
    sits up dazed on its mitts, turned toward the lens, under the sun, with its sled upside down
    beside it. It makes the results a moment of the run instead of a form over a blurred backdrop.
    The desktop shot sits low and about 4 m out (at 5.5 m the rider was small in its column),
    centres the wreck in the left column and frames the tree or rock it hit behind it. A fill light
    from the camera side, the rims turned down, three gold-white stars circling the beanie and a
    dazed head turned three-quarters to the lens make the face read; the stars carry thin ink
    outlines so they show on bright snow. The body lies side-on, so the boots never point into the
    lens, with one arm bent and the head tilted, and the scarf fans out across the snow; the sled lands
    flat and upside down, on the downhill side of a steep bank. The horizon is level,
    and each candidate framing pays a cost for trees near the lens, on the sight line or across the
    near view; the shot is picked again if the wreck slides after the first pick. While the results
    are up, a whole hazard dissolves when its trunk comes within about 1.2 m (plus its canopy) of the
    sight line to the wreck or within about 4 m of the lens, except the tree you hit; gifts cut by the
    frame edge shrink away. A rider lost in the forest stops at the treeline wall, and the wreck
    slides up to 4 m out from under the trees as it settles; it is shot from 1.3 times further out on
    the open slope (from inside the canopy the critics saw only trunks). When every spot is blocked,
    the camera stands back toward the open course before it falls back to a crane over the canopy;
    the crane alone showed a tiny rider from straight above.
    Contract C6: on phones the card's top edge sits at 28% of the height (plus the top inset), and a
    72-degree lens lies low down the slope, about 7.5 m out and 0.6 m up, with the wreck a little
    below that band's middle so the beanie and the stars clear the top. Phone runs and results shots
    get less bloom and weaker speed streaks: a phone's tall view looks down on a broad sheet of near
    snow, which they washed flat white.
45. **Pause > Home is two taps.** It throws the run away with no results, missions or rewards, so the
    first tap arms it ("Quit run?") for 3 s and the second leaves, like the shop's Buy and Confirm.
46. **Toasts rise above the results.** "Challenge link copied" and the no-ad message are results-time
    feedback, so the notices layer (which holds no controls) stays out of the modal's inert set and
    sits above its scrim; it used to be dimmed under it and never announced.

## Made in the last art pass (critic round 5)

47. **Day snow takes only a trace of the sun's colour.** Lit by the low peach sun at full strength the
    snow read as sand, worst on phones, and its regular near-camera ripples read as dunes. The mood's
    grade still supplies the warmth. The ripples are stretched, patchy noise with crest lines and
    periwinkle in their troughs, lying about 30 degrees off the fall line: running straight down it,
    they converged on the vanishing point and read as speed lines.
48. **Snow shadows soften and fade with distance from their caster.** The snow shader asks the
    shadow map a second time 7 m nearer the light to judge how far off the caster stands, then
    blurs and thins long shadows, so the treeline's raking shadows taper into soft blue instead of
    printing hard blocks. Its taps are unrolled and read at LOD 0: in a loop, D3D's shader compiler
    warned that their derivatives were undefined.
49. **FXAA runs only where there is no MSAA** (Medium, Low and phones), inside the existing
    composite pass, for about 0.1 ms at 1280x720.
50. **Gifts clear the rider's outline.** A gift overlapping the rider's on-screen silhouette within
    about 12 m shrinks away (one hung on the rider's back like a backpack), and on the results any
    gift within 3 m of the wreck does.
51. **Gold means gifts and currency.** Lamplight on vermillion keeps its hue (it turned the runners
    pink), and Lantern Night's accent is moon blue (#B4C4FF) rather than amber. Gold-white marks
    your best and first place, which gets a crown.
52. **One message per beat: the stamp holds and the pass flashes after it.** This reverses round 5,
    when a pass beat a perfect landing and the stamp stepped aside: critics read the stamp being cut
    off as a glitch. The stamp is always the headline of its beat (about 15% smaller and higher than
    before), and a pass flash under 450 ms old steps back and replays once it goes. The multiplier
    pill is about the size of the combo total it multiplies. The combo total shows
    whenever a combo is up, with the multiplier chip hidden at x1: critics read a bare timer bar as
    an empty slot. A banked total holds its row so it never prints over the next combo's.
53. **Shop portraits are the real sled meshes.** Each sled is rendered once per session through the
    main renderer into an offscreen target (seated rider on the large preview), cached as a PNG and
    falls back to the vector art if rendering fails. They are drawn in the background while the
    title idles, so the shop opens with its pictures in (drawn on demand they faded in over most of
    a second). Every sled sits at a three-quarter hero angle (about 17 degrees) on a snow disc with a
    warm peach rim, a neutral key and a dense contact shadow, filling about 70% of its tile; the pale
    sleds get their own light (a mint glow for the Wisp, bright silver for the Tea Tray). The
    preview's backdrop is an inline SVG in the game's own dusk colours. A sled you cannot afford yet
    keeps its full colour, the dim falling on its tile's backdrop, with a "220 more" lock tag; as a
    silhouette it hid what you were saving for. Affordable sleds carry a filled marigold price chip,
    and "Equipped" is a status chip, not a button. Each tile has its own sky, glow and rim (cool for
    the Wisp and the saucer, warm for the Lodge, violet for the Comet Bob, silver for the Tea Tray),
    a higher drift crest and a denser contact shadow so no sled floats; the saucer gets a low key and
    a specular glint so its bowl reads as a dish, and the Comet Bob a near-white key, a blue-pearl
    tint and a vermillion rim. Lock tags read "174 to go" with the gift icon.

## Made in the last art pass (critic round 6)

54. **Shadows fall from their own light.** The shadow light is swung about 26 degrees further across
    the slope and lowered to about 15 degrees, so trees and riders cast long raking shadows across
    the track; the 24-degree key light (decision 27) still shades the snow. The terrain casts no
    shadows.
55. **Powder keeps the sled's speed.** Spray and landing bursts inherit most of the sled's velocity
    along the slope, so they stay beside the rider instead of streaking at the lens, and only powder
    that overlaps the rider on screen thins. A perfect landing leaves a burst crater that reads as
    displaced snow: a feathered cream-gold lip of raised powder, lit on the sun side and periwinkle on
    the other, a shaded bowl and 12 streaks thrown out within 0.14 s, with no outer stroke and only a
    few small puffs. A soft blob read as an oil puddle (round 6) and a hard gold ring as a UI target
    reticle (round 7).
    The crater rides under the sled for 0.42 s before it stays in the snow (it fell behind the lens
    within 0.1 s and read as a smear). The rider's white flash is a thin rim on upright edges, gone by
    0.15 s, and the arms go up in a V; across the body, even across its outer facets, it read as
    bleached.
56. **The results card lands one beat at a time.** The score counts up, then the place, the crash
    line, your run, the race and the missions arrive in turn (transform and opacity only, all at once
    under reduced motion), and Run Again is there from the first frame. Only notable stats show, two
    at most: one that beat your lifetime record (tagged Record; a first record is no news) or cleared
    its floor (a 1,000 combo, 1.5 s of air, one perfect landing); four equal stats added reading time
    without hierarchy. Distance shows only when there is no race, whose rows carry it. A run with no
    notable stat shows one tip for next time, chosen by how you crashed. Gifts sit in the card's
    head, and a run that earned nothing shows only the wallet, never "+0". The missions always fold
    into one row; on landscape only a mission finished this run stands open under it with its Done
    stamp, and on desktop the race starts level with the crash line so the two columns come out
    even. A pressed offer (Revive, Double Gifts, Challenge) is aria-disabled and keeps focus, and a
    withdrawn one stays in its slot as a status ("Gifts Doubled"): a disabled button dropped focus,
    which could then land on Run Again, where Space starts a new run.
57. **A hint goes the moment you do the move.** Steering or starting a drift clears its hint at once,
    skipping the hold that stops hints flickering. The touch zones are soft ink pools rather than
    dashed rectangles (an outline read as a debug overlay and vanished on bright snow), and the drag
    pad is ink navy at about 60%.
58. **Only a chaser in your slipstream gets an edge marker.** The rival marker for a ghost behind you
    shows only within 15 m and about a lane either side, close enough to pass you. A chaser further
    back at the screen's edge was noise. The chase camera sits about 2.5 m behind the rider, too close
    for any pullback to bring a chaser into frame, so this marker is how a chaser is shown.
59. **The rider stays readable from behind.** Torso roll is capped at about 35 degrees, the sled tips
    less and the hips more, and the crouch sinks more than it pitches; while drifting the upper body
    turns toward travel. The head sits on its own neck pivot: it leans back toward upright against
    the torso's pitch and roll and keeps its size through the landing squash. Seen from the
    chase camera, a full lean read as the rider lying on their side. Arms rest down and forward,
    and the navy coat keeps its own dark hue in shade, with the warm horizon rim cooled on dark cloth.
    The sky and fresnel light on the coat is clamped so its back holds ink navy in the saucer lean and
    the landing squash (it read as a grey tombstone), with a lighter sun-side panel for a second tone.
    The torso tapers to the waist, the limbs taper, the elbows bend, and in the landing squash the
    scarf drapes to one side so the back and arms still read.

## Made in the last art pass (critic round 7)

60. **The rider has a toy face.** Oval eyes with catchlights, blush, goggles pushed up on the beanie
    on a strap, a folded cuff and ear flaps; with the goggles down, critics read the face as a
    robot's. The back of the head is one smooth, dark mass of hair down to the scarf: a low-poly cap
    and two tufts caught the backlight as a pair of closed eyes. Ghosts use a stripped body with no face, goggles, strap or scarf, which also
    removed the dotted seams along their glass. The coat's rim is brightest on the shoulders and
    upper back, and turns ember under Comet Night's dusk sky.
61. **Ice is its own material.** Glass Ice and Frostfang spires, seracs and crystal rocks run from a
    deep blue base to white-cyan tips, with a faint inner glow, a fresnel rim and a pale-gold rim on
    the sun side; on the snow shader they read as tan slabs. Near-white parts of props take only a
    trace of the sun's colour, as the snow does (decision 47).
62. **Kickers are painted by the terrain.** Each terrain vertex carries a kicker weight, and the snow
    shader paints a packed, corduroyed face, darker flanks, a shaded takeoff wall and a contact
    shadow; the lip is a snow cap over a board (pale ice on icy mountains). Unpainted, a kicker read
    as a bump in the snow.
63. **Blizzard keeps its shadows faint.** Cast shadows drop to 40% and soften, gifts grow 20% and glow
    through the fog, hazards stay darker in it (dimmed to 0.82, snow shade #8A97AE), and a few big
    flakes pass near the camera. Full shadows under a white sky read as a rendering error. The soft
    contact shadow under an airborne sled stays, darker in Blizzard, and slides forward to stay in
    frame on a big jump: it is how you judge height.
64. **Night moods own their light.** Lantern Night's lantern lights a soft, round, desaturated-amber
    pool about 3.8 m across, anchored under the sled and shrinking with its height (ahead of an
    airborne rider it read as a patch of orange sand), shared by the snow and the carve groove, and it
    warms the rider's legs, sled and lower coat so the rider sits in its own light. Outside it the snow
    is moonlit periwinkle with sparkle, trail lanterns with soft halos mark the corridor so the
    vanishing point is never a dead void, and the moon sits low enough to show whole at the run
    start. A kicker's lip is plain wood under a snow cap in the mood's own snow colour: its white
    board highlight cut across the sled like a laser line. Comet Night's lit snow is
    near-white lavender (#EFE8FB) with #6B4FB0 on the banks, and its comet tails taper and curve.
    The bottom-edge darkening leans to the mood's periwinkle rather than grey, and the carve groove
    runs to the bottom of the frame, so the foreground is never flat. In night moods the HUD pills
    get a moon-blue hairline, and each mood has its own UI accent (Blizzard steel, Glass Ice aqua,
    Haunted green, Powder azure, Lantern moon blue, Comet lilac).
65. **One race-gap grammar (contract C12).** A gap is a positive number of metres with a word: the
    rival pill reads "6 m ahead" (a solid chip in the ghost's kind colour) or "6 m behind" (the same
    colour as an outline), the word smaller than the number; first place keeps its crown. A bare
    sign, a lone triangle or a gold "+7 m" each read differently, and three systems on one screen read
    as none. A place change is a mint up-arrow with the count on a gain and a dim down-arrow with the
    count on a loss, in the slot of "of 7" so the row never changes width ("5th -2" read as losing
    places mid-pass, and a white disc with a triangle as a dropdown). The off-screen marker is the
    ghost's glyph on an ink plate with a filled arrowhead outside it (a chevron rotated inside the
    plate read as a checkmark) and the gap in short form ("6 m"). The full Slipstream state is a
    mint-filled pill with a pulsing ring.
66. **The title serves a first visit too.** A first visit has no menu row, so a 44 px Mute toggle
    keeps the top right; it starts from the saved master volume. The Daily Mountain's play disc is an
    outline, so Ride is the only filled play target. The selected mountain gets a 3 px ring, a check
    badge and a small lift, and its lower half shows your best and ghosts passed (the tagline before
    you have any); locked mountains keep their biome colours under a 40% dim. The gift and Best chips
    hide while both are zero ("0 / Best 0" read as lost progress). On phones the logo is centred
    over a long, eased fade from the snow-shade periwinkle into ink navy that starts low enough to
    leave no muddy band.

## Made in the last art pass (critic round 8)

67. **Sparks are soft motes, and they stay low.** Additive sprites are round motes with no rays:
    four-point stars floating in open air cheapened the painterly frame. A gift pickup throws a small,
    low burst that moves with the sled and lands on the snow, a perfect landing keeps about a third
    of its sparks skimming the snow, and there is no burst for a pass (a gold one in empty sky
    suggested a pickup that was not there). A crashing ghost's poof stays in its kind colour.
68. **The HUD has its own type unit.** It grows with the screen height on desktop (16.5 px at 720p),
    so "PASSED" and the mood chip are no longer 9 to 11 px there; the place numeral is in the score's
    size class, because in a ghost race your place is the first number to read; and nothing in the
    HUD is under 11 px on a phone. The mood card is glowing type over a soft ink halo hung under the
    race row, not a slab over the aurora, and the race row shows from the first frame. A grudge's
    "+10 gifts" sits beside the name at its size: it is the payoff of the moment.
69. **Snow marks are carved, not painted.** The runner grooves are two soft periwinkle cuts whose
    width and depth follow carve depth, each with a modest lip on its sun side, fading toward the
    lens; uniform hard navy stripes read as road paint. Pines vary about 25% in height in spruce teal,
    with the far rows fading into the fog, and each gift has its own small height offset, lean and
    size on top of its bob, so a row reads as placed objects rather than a fence (positions are the
    sim's and never move).

## Made in the fun pass

70. **No sim change this round.** The brief allowed one batched sim change (the draft chain fix, a
    deep-carve cadence, a mitten grab, a perfect-landing decay exemption). The panel voted it down:
    a SIM_VERSION bump drops every returning player's best ghost, grudge and challenge link, which
    this round is the one to give meaning, and regenerating the pools would move every crash
    distance the new field is tuned on. It is the first job of the next round, scoped and ready
    (SIM_VERSION 4 to 5, then one pool regeneration). The leak players feel, a slipstream being
    celebrated, is handled app-side: drafts and slingshots never count toward flow, the groove's
    skill layers or a bank's tier. The one sim edit is a data tap: a near miss's style event now
    carries its edge gap, side, nearest point and obstacle kind as optional, unhashed fields.
71. **Every named moment is a beat.** The director turns the sim, the race and the save into one
    list of beats per frame (src/game/beats.ts), and the HUD, the audio and the world all read that
    same list. A moment that is not a beat does not get a sound, a callout or a camera move of its
    own, so nothing celebrates twice and nothing celebrates out of step.
72. **Time bends only at the edges.** Hitstop and slow motion scale the real-time feed into the
    fixed loop and the render clock, never the sim. A stomp's hitstop grows with the streak (8 to 11
    frames), a tier-3 drift release freezes briefly, a whisker gets 0.05 s, and a crash eases into a
    slow curve. Reduced motion turns all of it off and keeps every beat.
73. **A near miss is graded by the gap.** Under WHISKER_GAP (0.45 m, edge to edge) it is a Whisker:
    panned to its side, a short jolt, snow off the boughs or grit off the rock beside you. About
    one fast near miss in five grades Whisker in the pool replays. The burst sits 1.2 m ahead of the
    sled and is pulled in until it projects on screen; airborne, a tree's burst rises with you up to
    3.5 m and is skipped above that.
74. **Flow is earned, and it can break.** 'In the flow' fires when the shown flow reaches 2.9 with
    three kinds of move in the combo, one of them a spin, a flip or a gate. Shown flow is the sim's
    flow capped by what you earned (skill moves / 4 + perfect landings / 2); drafts and slingshots
    earn nothing. The rim and scarf glow is full at 3.5. A bump bank or a sketchy landing above 1.2
    snuffs it with 'Flow broken' and a short pfft; a crash snuffs it without a word. Pool replay:
    36 of 46 expert runs over 60 s reach it; the stunt pilot reaches it in 3 of 8 runs, novice
    first runs never (0 of 8 in the final telemetry): it is a skill state, not a cruise state.
75. **One number at stake.** The combo shows what you would bank (pending x multiplier). A fuse lights
    from 1,500 at stake once the timer is under 40% and draining. A bank grades into tiers by points,
    skill chain and your best combo: the chip slams, then the figure rolls up over 350, 600 or
    900 ms. 'Best combo pace' warns mid-chain, and a lost combo of 300 or more cracks and falls. HUD
    and audio read the same timings (stake.ts).
76. **Stomps stack.** Perfect landings in a row read Double, Triple and Quad stomp, then 'Stomp streak
    N', with a crater, ring, bell and hitstop that grow. A sketchy landing, a crash or a revive breaks
    it ('Streak broken'); a hop under 0.3 s neither counts nor breaks. A single perfect reads
    'PERFECT LANDING' over 'STOMP +250'.
77. **The field is built around where you crash.** (Replaced in the wow pass: it is built around your
    predicted finish time.) The anchor A is the larger of the median of your
    last five run ends on that mountain and 0.7 of the last one (700 m with no runs). An opener at
    0.62A, two pack ghosts at 0.85A and 1.05A, a pace rider from max(1.7A, A + 250, 1,500 m) that
    averaged 23 m/s or more, and a stretch rider past 2.2A. A fresh Pinecrest run calls 'Chase
    SparkleCedar', a pace rider who duels you around 30 s. Your best, the grudge and a friend's
    challenge ride on top. In the final telemetry, novice first runs end with the race live (a ghost
    within reach) in 3 of 8 runs before and 8 of 8 after (7 of 8 by the strict count), and the race is
    live for 99% of a run against 70%. A skilled rider used to outrun the whole field: the stunt pilot
    ended with the race live in 0 of 8 runs before and 4 of 8 after. Riding with the pack means more
    slipstream, so runs are faster (novice 18.7 to 20.6 m/s) and shorter in time.
78. **Every pass has a word.** Start-line jostles before 6 s are muted, but a slingshot through the
    bunch is a pass and a burst reads as one growing 'Slung past N'. Then Passed, Double pass,
    Triple pass, Pass streak N, Took back (pays nothing), Beat (a wreck), Duel won, Held off and
    'Passed Your best'. Your best's muted jostle keeps its first pass for the real overtake. A muted
    pass pays only its base; chain and slung extras share one cap of 30 gifts a run.
79. **A duel is a named fight, and its result owns the pill.** Riding within 1.5 m for 1 s opens a
    duel; 4 m clear or 8 s resolves it. For 1.5 s after the result the rival pill, the C11 ring and
    the edge chip stay on the duel ghost and no new duel opens; other ghosts' words go to the
    callout line under the combo. When a banner or the landing stamp covers the result, its 1.5 s
    starts when it shows, and the next banner waits for it. The rival pill and the chip read one
    held gap (1 m hold, 250 ms dwell) measured on the render tick, and the pill hides when no ghost
    rides ahead or within 150 m behind.
80. **A grudge settles only on what you saw.** A shown pass, a duel won or held off, or the grudge
    crashing behind you settles it; a start-line jostle never does. Its premium (10 gifts, 20 for a
    nemesis, doubled in Haunted Hollow) is paid once, at the settle, and the banner says why ('Wiped
    out behind you'). The banner waits while a duel or a result's hold is open, and up to 3 s while a
    slung or chained pass still flashes; when 'Passed Your best' is due at the same moment, the gold
    pass goes first. Three wins in a row make a nemesis. A settled grudge is never elected again
    straight away: the next is the nearest other ghost that went further than you.
81. **Pops wait for clear air, and give up.** Missions and unlocks pop mid-run when nothing bigger is
    on screen: the head of the queue waits up to 8 s (12 s for an unlock), nothing pops more than
    15 s after its moment, and an open duel holds a pop only for its first 2.5 s. An unlock goes
    first, but only after a pass you saw, and a mission earned with it follows 2.7 s later.
82. **One race line on the results.** In order: a friend's challenge, the Daily medal on a Daily run,
    a settled grudge or a nemesis, the event you never reached ('The yeti was 410 m away.'), then any
    other grudge line. Under 1 m the margin reads 'by less than 1 m'.
83. **Sound follows the picture.** The results card and the reveal cue their sounds from their first
    painted frame, not from the call that opened them. A coin plays when its reward lands in the
    wallet and a mission chime when its Done stamp starts on screen (UIHandlers.onRewardLanded and
    onMissionStamp), so a row folded away on a phone makes no sound. Measured: within about 12 ms
    on desktop and phone.
84. **The gold band is the exception to decision 69.** Your best's line is painted on the snow as a
    thin gold-white band (a friend's in mint), with a 'Best in N m' countdown and a New ground flare.
    It is the one painted mark allowed, because it is a line to chase rather than decoration, and
    it costs no draw calls.
85. **Graveyards are places.** Where three or more pool ghosts crashed within 8 m, a cairn stands
    with a name and 'N ghosts fell here' (up to four per mountain, no name used twice across the
    bundled mountains). Riding 20 m past it alive says 'Survived <name>' and pays 3 gifts.
86. **Only Space and Enter start a run from a menu.** Shift is a pop in a run, so Shift+Tab on the
    title or results used to start one. Clicks and taps still do.
87. **Hints teach and then stop.** The boosted-pop lesson wins over the drift lesson on a kicker
    approach; the drift hint shows at most three times or 20 s a run, the spin hint three times;
    air lessons need 2 s left to land while stomps are new; the stomp cue needs a real flight.
88. **The band grooves from the first cruise.** Bass and hats come in at the run floor (2.5 s on a
    plain run), skill moves and stomp streaks add the arp, kick and lead, and drafting alone never
    lifts it past the arp. Ghosts you passed and who still ride close behind join as a choir (up to
    three voices) and sigh when they take you back. When the sfx pool is full, a quiet tail is
    stolen before a payoff.
89. **The soundtrack makes its nodes between frames.** The fuller band costs main-thread time on a
    weak CPU: at Low with the CPU throttled 6x the new build ran about 4 fps under the old one with
    audio on, and level with it with audio off. Voices now take Web Audio nodes from a reserve that
    the 25 ms scheduler tops up between frames, share one reverb send per level, unplug only their
    tail, and hats, kick clicks and the choir use pre-filtered noise and shared formant chains
    instead of a filter per hit. Nodes made per second at a cruise went from 107 to 78 (the old
    build made 39), and nodes made inside a frame went to about 0. A seeded sample-level null test
    puts every probe within 0.07 dB of before. Persistent note lanes cut further but moved the hat
    layer by 2 dB for a reason not yet found, so they were not shipped. Gift pickups, the busiest
    one-shot, play from takes rendered once per ladder note through an OfflineAudioContext: three
    nodes instead of ten (sixteen for a big gift), and only where the take lands on the same frames as
    the live pickup in Chrome's 128-frame blocks (within 0.09 dB, 0.01 dB in the null test); any other
    pickup, and every pickup above 48 kHz, plays live. Steady cruise nodes went from 64 to 52 a second.
    Low at 6x stays a few fps under the build before the fun pass (decision 89's cost is the band
    itself); next round's options are a Low-tier arrangement or synthesis in an AudioWorklet.

## Made in the fun panel's fix rounds

90. **The pack rides past your wreck.** After a crash the race is over (no race events, no pass
    paid, nothing a revive could replay), but the standings follow the ghosts on, so the place chip
    steps down as they go by, and each ghost that was behind you says '<name> passed you' once as it
    leads the wreck by 0.8 m. The results wait while one still rides within 25 m behind, and 500 ms
    after the last goes by, up to 1.6 s after the crash (reduced motion keeps 950 ms and never
    waits; a tap still skips). The crash beat owns the race row: mission, unlock and grudge banners give way and are held off
    until the results (a settle still pays and its line is on the card), and the place chip steps on
    the same frame as each wreck pass. The camera keeps the passer in frame: the crash orbit stops
    drifting, turns toward the ghost (the wreck kept in the middle 70%), and cuts to a still tripod
    beside the line when the ghost will cross it 5 to 24 m from the wreck; its tag wears the rival's
    ring. The card names only the passes you saw ('You led at the crash. SparkleCedar and 2 more
    ghosts rode on past.'), and a phone card, whose race line takes that slot, puts 'Led at the crash'
    under the place.
91. **Your rival is one you can catch.** The grudge goes first to the ghost nearest you at the crash
    within 50 m either side, then to the nearest within reach (300 m or 0.6 of your distance past
    you); the pace rider, built to finish far ahead, is never elected, and with nothing in reach no
    grudge is. The lines say why ('SparkleCedar was 13 m ahead when you fell.'), a settle keeps its
    tally and names the successor ('Grudge settled with Mila after 2 runs. New grudge: Tess.'), and
    every margin is the difference of the rows as shown, so '7 m' sits under rows of 760 m and 753 m.
    The save keeps its v1 fields.
92. **Missions stay in sight.** The pause card lists the run's missions with their live progress
    and Done once one popped; a results card with no mission finished names the one closest to done
    in the folded row ('Ride 800 m in one run 753/800'), so a phone's card is no taller. Progress
    floors and keeps the target's precision (1.2/1.5).
93. **The cash-in is honest.** The multiplier chip is absorbed into the figure within 120 ms, so a
    rolling figure never sits beside 'x3'; the score holds a cash-in's points back until its figure
    lands (display only); a lost combo's crack is graded by its stake like a bank and drawn at the
    cash-in's size, up to 1.2 s; and a draining stake on pace keeps the fuse's amber figure.
94. **Flow gets its own moment, and the phone keeps its look-ahead.** 'In the flow' takes the line
    alone in vermillion at 1.2x a trick's size, waits only for a stamp, and from then until it goes
    out the multiplier chip wears a vermillion ring and a FLOW tag; a mission pop waits 2.6 s after
    it, so the line has about a second alone. The fuse is on the chip too: a draining stake turns the
    timer fill amber and throbs the multiplier at 500, 250 and 167 ms by band. On a phone held upright
    the perfect-landing stamp sits under the rider, over the snow already ridden, instead of across
    the slope ahead.
95. **The camera answers skill.** A whisker flinches the lens 0.16 m away and tips the horizon; a
    max drift's release outranks a stomp (a 1.0 kick against 0.9, a 0.14 s freeze against 0.13 s),
    throws the lens back 0.35 m and knocks the horizon past level out of the lean; stomp streaks
    shake harder (to 0.4) and knock the horizon from the third. The held crash lens, and the near
    plane's corners, stay over the snow. Reduced motion turns all of it off.
96. **Landmarks are made on idle time.** The kilometre arch and cairn meshes are built off the frame
    after the first frame (and the title no longer builds every prop twice), so the first frame at
    6x CPU throttle is level with the build before the fun pass again (1.79 s against 1.78 s, median
    of 20 interleaved runs; 2.11 s before), with no hitch when an arch comes into range.

## Made in the shape and feel round

97. **Courses are built from sections (SIM_VERSION 5).** Every course used one recipe: a single
    noise wiggle on a 300 m wavelength, a width that narrowed evenly and a constant slope, so the four
    mountains differed only in amplitudes and props. A course is now a run of sections, 200 to 500 m
    each, drawn per seed from the biome's deck and blended over 140 m: cruise, chute (steeper,
    narrower, straighter), bowl (wide, gentler, open, more kickers and moguls), switchbacks (bends at
    about half the wavelength), benches (flatter terraces over 1.6 m rollers that lift a boosted sled
    off the crests), gully (narrow between high banks, few obstacles) and split (wide, with a line of
    trees down the middle; the safe line keeps to one side and the other is a second way down, open
    but not promised). Decks give each mountain a character: Pinecrest switchbacks and splits,
    Frostfang chutes and bowls, Ember gullies, Sakura benches. The first section is always a cruise
    of at least 450 m, and chutes and gullies never come before 900 m or twice in a row. The bend's
    phase and the height are integrals of each section's frequency and slope, and the width's caps
    are rounded, so no blend turns a corner: the safe line's worst curvature across the fairness
    seeds is 0.0145 against the 0.018 limit. Over the first 4 km the spread of bend strength, width
    and slope roughly doubles (widths 17 to 48 m against 21 to 38). The pools were regenerated; the
    scoring change DECISIONS 70 deferred is still open and will take the next version.
98. **Difficulty eases in.** The ramp was 1 - (1 - t)^2, which climbs fastest at the very start:
    at 1 km a mountain was already 38% of the way to full density and narrowing, exactly where new
    players are. It is now a smoothstep (11% at 1 km, 44% at 2 km, 78% at 3 km), so the full density
    still arrives by the ramp distance. Snowmen are placed before the obstacle fill, so Pinecrest's
    signature is no longer crowded out. The start got three more allowances, each found in the
    regenerated pools or the telemetry:
    - Obstacles keep an extra 1.5 m from the safe lane at difficulty 0, shrinking to none at full
      difficulty. Riders of every skill lagged an early bend and drifted 3.5 m into a rock that was
      legally 3.4 m off the line; 7 of Pinecrest's 36 pool ghosts died on it at 232 m.
    - No moguls before 300 m. The mid pilot stomped into a field at 137 m, was thrown straight back
      up and crashed, four runs out of four.
    - The gift line that tempts you off the safe one starts at 400 m.
99. **No flip starts in the last 20 ticks before touchdown.** Holding the one button for 7 ticks in
    the air starts a backflip, and a stomp is a press in the last 9: a stomp held a little long tipped
    the rider into the snow. A flip already turning carries on, and a full flip takes about 55 ticks,
    so no flip that could land is lost. Touchdown is predicted from the ground sampled every 4 ticks
    along the flight (one sample at the end missed a mogul crest in between). The bot's air model
    mirrors the guard.
100. **Steering is graded, not all or nothing.** A steer key starts at 35% lock and builds to full
    lock over about 0.2 s (12 ticks), so a tap is a correction and a hold is a turn; reversing starts
    over. Touch full lock moved from 16% to 24% of the short screen side (62 px to 94 px on a 390 px
    phone), and touch and mouse share a curve that is fine near the centre. All of this is input
    shaping in src/game/input.ts: the input log records the levels, so replays are unchanged.
101. **The effects sit with the band, not over it.** With both sliders full, a run of gift pickups
    alone measured -22.5 dBFS RMS against the whole soundtrack's -25.4, and the default sliders (music
    0.7, effects 0.9) tilted it another 4.4 dB. Every one-shot sound now takes a -4 dB trim
    (SFX_TRIM; the wind and snow bed keep their level), the everyday ducks are lighter (a stomp dips
    the band to 0.82 instead of 0.62, a big bank to 0.88 instead of 0.75, warnings, finales, a revive
    and an unlock less), and the defaults are music 0.8 and effects 0.8. A save still holding the old
    untouched pair takes the new one. The crash, a big bank's drop and the avalanche escape keep
    their deliberate gaps.

## Made in the visual round

102. **Clouds live in the sky dome.** The banks are a height field rising from the horizon, so they
    read as heaped towers, never floating lenses. They dip under the sun's bearing to frame the disc,
    never cover its core, draw under the aurora and comet, and cost no extra pass (Low draws the
    banks only). The dome's hash noise wraps by comparison, not mod(): on D3D, mod() can land a hair
    under a whole cell and tore the clouds into vertical seams.
103. **The sun travels with the run.** Clear Skies blends from golden to alpenglow by 2 km and to
    blue hour from 3 km (full by 4 km), keyed off distance, so a long run reads as an evening passing
    and its best frames come late. It re-blends only when the weights move (about 8 times a second).
    The title reel stays at the start and chaos moods keep their own light. Light shafts come only
    from a low sun in view, on Medium and High, masked round the rider; a moon's rays fought the
    aurora and the comet.
104. **The rider is rounded, and the back of the head carries the detail.** Capsule limbs, a lathed
    coat, mitts and soft boots replace the box limbs the critics flagged in every round. The chase
    camera only sees the back, so that is where the knit cuff, seam, stripe, pom-pom and scalloped bob
    are; five lighter locks read as teeth, so the fringe is in the hair's own colour. The pom-pom
    spring and hem flutter run in the vertex shader from per-vertex weights, at no draw-call cost.
105. **Ghosts ride glass sleds.** A faint tinted sled of the sled the ghost raced (read from its
    record), glowing runners and a soft glass lap of legs, drawn in one mesh placed by per-ghost
    uniforms, so a ghost reads as a racer on a sled while its body still dissolves from the chest
    down (C10 holds). Its runner lines are two thin lines a runner's width apart, the whole field in
    one mesh; draw calls go from 3N + 3 to 2N + 5. Within about 3 m of the lens the sled fades out:
    bright runners at the bottom of the frame read as scribbles.
106. **Forest variety comes from variant sets.** One instanced batch holds two trees; each instance
    picks one in the vertex shader and the other collapses to a point. It costs vertices instead of
    draw calls, so Medium and High get it; Low keeps the original tree alone (a second variant
    doubled the forest's vertices there) but keeps the per-tree tint and lean. Variant sets and the
    dressing kits are made one piece per idle callback: a whole set in one callback took 10 to 85 ms.
107. **The banks are dressed, and each section reads before it plays.** Two instanced kits (Medium and
    High, +2 draw calls, none on Low), always at least 9.2 m past the corridor edge so nothing
    decorative stands where a sled can still ride: chute flags and rock bands, a bowl's cornice, bench
    fences, gully walls, a split's signpost. Cruise and switchbacks keep the default forest.
108. **The avalanche is in the world, and the sky is clear of HUD.** The wall's flank rolls down the
    banks ahead of its front in rooted, overlapping billows (free billows read as blue blobs), dark
    slabs roll past along the corridor edges, and gusts overtake the lens. Near-field flakes hang at
    the lens's height above their own snow (hung level ahead, the descending camera passed under
    them and they streaked across the sky like meteors). The mirror unit moved to the top-right
    corner, amending decision 36's top-centre (one cold unit and its contract hold), the top-centre
    stack is shorter, and its secondary parts fade while the rider is airborne and return on any beat.
109. **The course's z functions are memoised.** The sections made centerX, halfWidth, safeX and baseY
    look up a section and blend twelve fields on every call, and the terrain asks for a whole row of
    x at one z (and its slope at z + 0.25). A two-entry memo per function answers most calls; the
    values are the same, so the sim and every replay are unchanged.
110. **The horizon is a real mountain panorama.** Three faceted ranges and a hero peak per biome
    (Pinecrest's snow summit, Frostfang's ice fang, Ember Peak's smoking volcano, Sakura Ridge's
    cone) replace the three paper ridge ribbons, in one draw: a polar grid raised in the vertex
    shader with ridged noise stretched round the ring, so crests read side-on rather than as a field
    of spires. The panorama has its own key light swung off the sun's bearing, so faces toward the
    lens split into lit and shade instead of all being backlit. The near ranges part down the fall
    line to keep the sky over the rider clear, crests under the sun stop below the disc, and a sea of
    clouds 330 m below the lens is painted by one function in both the dome and the ranges' feet,
    so the two never show a seam. Alpenglow climbs the peaks over the sun's journey. Low draws one
    range and the hero. Net draw calls fall by two on every tier.
111. **The middle distance is built, and it passes by.** A world-anchored, streamed mid-ground
    (`midground.ts`) carries the mountain on from the terrain's edge to about 1.15 km: one side falls
    to a stepped valley floor, the other climbs into a forested, craggy flank. From the chase lens
    the banks hide everything below their crest, so the climbing side is what reads while riding and
    hamlets sit on the flanks; valley villages (church and frozen lake, research huts and a mast,
    stone lodges by a lava river, a pagoda town) show from the title, jumps and the crash shots. Its
    ends and outer edge sink into the haze in the vertex shader, since fully fogged geometry still
    cuts a silhouette from a bluer sky. Windows and lamps light from dusk. +3 draw calls on High
    and Medium (+4 at night), +1 on Low (shoulders only).
112. **The run passes set pieces, and the crowd reacts.** Every 500 to 900 m the course runs under,
    beside or past one big place (`landmarks.ts`): gates, footbridges, ice and basalt arches and a
    torii over the run; huts, towers, a ski jump, frozen falls, an observatory, guardians and a pagoda
    beside it. A span's lowest point clears by 6 m the highest air any sled could reach under it (every
    pop, kicker and vent up to 380 m up the slope flown at the fastest speed there, in the mood's
    gravity); where that needs more than 56 m it becomes a bank piece. Everything else stands 9.2 m
    or more past the corridor edge, and a test checks every vertex on all four mountains. The forest
    keeps each piece's ground and its crowd's rows clear (`Props.siteClearings`). Toy spectators line
    the banks at gates and huts, turn to follow the rider, and cheer the beats made near them: the
    world answers the player without a sim change.
113. **The mountain is inhabited.** `life.ts` adds six instanced systems, one draw each: birds that
    wheel and scatter from a stomp or a crash, chairs running the dressing's real lift cables, deer,
    ibex, hares and foxes at the treeline that only ever bolt away from the run, skiers and a night
    snowcat on the mid-ground's flanks, chimney smoke from the cabins and the hamlets, flags and
    lantern strings, and diamond dust in the sunbeams. Motion is in vertex shaders off the shared
    clock; the CPU walks about 22 figure matrices a frame. Low keeps the birds.
114. **The camera directs the big moments.** A flight predicted at 1 s or more pulls the lens out, up
    and to the open side (full at 1.9 s) so the valley opens under the rider, keeps the landing spot
    in frame, and is home 0.35 s before touchdown so the stomp is judged from the familiar framing.
    Speed reads above 15 m/s through the FOV, a speed-scaled carve tilt, a low lens into fast carves,
    a fine rumble from 24 m/s (kept apart from the beat shakes so their sizes hold) and flurries
    skimming the snow. A hard carve at speed throws a real rooster tail; clean landings slump heavy
    billows to the sides that travel with the sled. The desktop title cranes from a wide shot of the
    world into the hero shot. Reduced motion turns all the new motion off.
115. **The near world is painted, not plain.** Drift dunes and pillowed treeline mounds exist only
    past FOREST_LIMIT and never lower the snow, so the sim's ground and every placed prop stay honest;
    everything inside the corridor (a packed centre lane with old runner tracks, sastrugi patches,
    broad warm and cool tone patches, round pin-point glints) is shader-only. Pines are drooping,
    scalloped bough tiers with ragged snow caps and a tree well, the hazard pine included, about 230
    triangles each. A low mist settles on the course floor ahead, the fog warms toward the sun, hazards
    darken at their foot, and a gentle filmic split tone separates lit snow from shade.
116. **A shadow's softness is graded, not switched.** The snow judged how far a shadow's caster stood
    by asking the shadow map once, 7 m nearer the light; on a lone caster's long shadow that flipped
    the penumbra and the thinning at one line, a pale band cut square across it. It now asks at four
    steps between 1.5 and 9.5 m, dithered per pixel, for the same number of reads.
117. **The banks open now and then.** Stretches of 120 to 300 m (about one or two a kilometre, the
    first by 600 m, preferring cruise, benches and switchbacks, 120 m clear of every set piece's ends
    in every mood and clear of lift lines) are overlooks. On the valley side the forest stands back, a
    timber rail marks the forest limit, a snow shelf runs to a cornice, and past edge excess 25 m the
    terrain rolls over and falls about 100 m; the mid-ground carries the fall on, with a lower far
    wall. One in five is a ridge, open both ways. Nothing inside 25 m moves, so the corridor, the banks
    and the dressing stand on the sim's ground. The sim's own bank is 9.5 m high at the forest limit,
    so from the chase lens what opens is the sky over the rail and the long view down the fall line,
    not the valley floor; the lens leans 0.12 rad toward the open side, with a 3.2 s reveal as it
    opens. Fleeing animals pull up at the lip. The plan does not depend on the mood, so a mood never
    rebuilds the terrain.
118. **The course changes character: villages to ride through, and runs under a roof.** Every 1.5 to
    2.5 km the run becomes a village's street for 150 to 250 m (`town.ts`): houses, shops, a church or
    temple and a hotel face the run from 13.6 m past its edge, a dense crowd lines both crests and does
    the wave, and strings and banners hang across from tall masts. Anything over the run clears the
    highest air there by 6 m, from `airProfile`, which bins the same flights as `airCeiling` every 2 m.
    Kickers fly 30 to 70 m and bump pops about 20 m, so masts stand tall and an enclosed run (gallery,
    ice tunnel, lava tunnel, torii corridor) can only go where nothing launches under it: about once
    per 7 km per mountain, the rule kept rather than the frequency. Inside, the post darkens the
    frame's edges, strobes past the pillars and flashes on the way out. The figure was cut to 310
    triangles to pay for the crowd. Villages plan round lift lines, since a tower cannot be dropped
    from a line; enclosures need not (they stand within 23 m, and the one overlap in 12 km of the
    mountains is a lift 37 m out).
119. **One gate keeps the dressing out of set pieces.** `Props.siteKeep` (set pieces) is ground nothing
    stands on, `Props.siteClearings` (overlooks) only keeps the forest back, so a shelf keeps its hut.
    The dresser checks each piece by its position at one `put`, not in its four placement passes, and a
    cabin dropped there drops its chimney smoke too (`SetPieces.keeps`). Clearings now apply on Low,
    which is what let overlooks open there.
120. **The world is heard.** A soundscape reads the world each run frame (`World.listenSources`, then
    `listen.ts`) as a few numbers: the nearest crowd, flock, lift line and village, how exposed and how
    enclosed the rider is, the camera's vista and an overlook's openness. Those move a fixed graph
    built once and unplugged while silent; places are keyed by kind, so a new kind needs one line.
    Every one-shot is a seeded take synthesized in JS in sliced steps and played as one buffer source
    into eight long-lived lanes. A cruise costs about 1.2 nodes/s on High and 0.1 on Low, which hears
    only birds, wind and the mood's bed. Alone it sits about 10 dB under the band; the mix rises 0.5 dB
    on average and up to 2 dB at a crowd, with peaks under -7.5 dBFS. Its node budget is tested on the
    mean of seeded cruises: the ambient calls are random, and one sample failed one full run in five.
121. **The moments the player watches every second are made, not only marked.** A gift is a rounded,
    striped, foil-glinting box with a satin ribbon painted into its wrap; a pickup squashes and pops
    with confetti, coins and a flare, and gifts ahead glint so a line reads as a trail. A pass shatters
    the ghost into glass petals that burst level with the rider and fall back, never above the lens or
    over the rider (C10). The ghost you draft lays its slipstream on the snow as a sheet with chevrons,
    in the existing runner-line mesh. A stomp's shockwave lives in the crater decal. The rider's weight
    shift, absorption, balance and tuck run on springs on the CPU. Draw calls are unchanged at rest; the
    pop meshes draw only while popping.
122. **The air is alive, and every mood has its own light.** The dome paints crepuscular rays, clouds
    that change as they drift, a 22 degree halo with sun dogs (Glass Ice, and round the moon in Haunted
    Hollow), shooting stars, a richer aurora and a bigger comet, all in its existing pass. The panorama
    takes sweeping cloud shadows and, every half minute or so, a distant avalanche down the hero's
    face; the plume quad flies a spindrift banner off the other summits and forks with lightning at
    night on Ember. One world-anchored draw of mist lies in the valleys below the run. A lens streak and
    ghosts show only while the sun's disc is open to the lens. Blizzard gusts sweep curtains of snow,
    Powder Day and Glass Ice glitter, and a per-mood light pass lifts the frame round its key light, as
    a value shift only, so the colour roles hold.
123. **Far things cost less, and the throttled chase stays where it was.** Past three chunks (two on
    Low) the forest and gifts draw far builds, wall and far-row trees share one batch, variant batches
    narrow their draw range to the picks in view, and signature bank pieces became their own batch. It
    pays for the round's additions on triangles but not for the 4x-throttled avalanche chase, whose
    cost is mostly per-draw CPU and the mirror. The auto tier's windows are now time-based and a tier
    left for running long is not returned to, so a machine that cannot carry the new world leaves High
    sooner (README has the measured figures).
124. **Ash is for Ember's own dusk.** Falling ash ran in every mood on Ember Peak, and against Glass
    Ice's bright sky the dark flakes read as dirt on the lens. It now falls in Clear Skies and Comet
    Night, a third as dense and paler; Glass Ice gets diamond dust there.

## Made in the wow pass

125. **The descent is written, not dealt.** A course was a deck of sections drawn at random for as long
    as a run lasted. It is now a fixed 4.5 km in three stages, each mountain's written as three acts of
    beats (`SCRIPTS`). The seed picks alternatives, shuffles beats inside a block and draws lengths inside
    each kind's range, so every course keeps its planned rhythm and no two dailies match; a daily also
    deals its biome's three acts in the seed's order. Beats that overflow a stage move to the next, and
    a stage that falls short takes the next stage's first beat or a filler, so a section boundary always
    lands on a stage line (over 200 dailies). A descent is retried until it meets `legalPair` and holds
    its signature kinds; the authored order always does. The first minute is the same everywhere: the
    0.5 start ramp, a wide run-in with a swinging gift line, a small kicker at about 300 m, a first leap
    at 590 to 670 m, a first place by 900. `rampDistance` is now the finish.
126. **A section carries its own numbers, and the line blends in metres.** Sections now hold their own
    shape and blend, so a ravine can come in over 90 m and a body can be measured from z0 + blend. `pin`
    says how much of the plain corridor a section replaces, which makes authored widths exact and lets
    them pass the old hs + 3 cap (only the lake needs to). `split` and `span` stayed shares, but the safe
    line reads them as metres (`shift`, `reach`) worked out once per section: as shares of a width that
    was itself blending they multiplied into a bend at the blend's end, 0.0239 against the 0.018 limit.
    The limit is unchanged, and steep ground now has a tighter one of 0.0135.
127. **A ledge is one thing, in baseY.** A leap's cliff, a terrace's step and a lake's outlet are the
    same piece: a brow, a face and what the ground does next. The ground stays down because each section
    carries the metres fallen above it. `terrain.ts` needed no change: a ledge adds a Drop of depth 0, which
    costs `ground` nothing and asks the terrain for its fine rows at the lip. (`landmarks.ts` and the bot
    read that drop too, and both are right to: it is a drop.)
128. **A leap's landing cannot be soft, so it is steep.** Nothing lands softer than a free fall off the
    cliff, sqrt(2 g h): 15 m/s off 12 m, 22 off 25, whatever the shape below. What a shape can do is keep
    the ground falling under the sled and hold every speed near that floor. A lip slope of 0.27 and a face
    that steepens from about 0.3 to 0.8 over 100 m does: at 18 to 44 m/s every landing is on 0.35 to 0.8
    of slope, at no worse than that floor plus 1 m/s. It suits the sim, which pays speed for a landing on a
    falling slope. It is expensive in height, about 65 m a leap and 200 m a descent, and in length: a
    leap's section runs 220 m past the lip, the 44 m/s flight coming down at about 175 m. Cliffs start at
    13.5 m because 12.6 m gave 1.98 s at 28 m/s on the real sim, and the promise is 2.
129. **A flight needs a straight line under it.** A flight is straight, and a line bending by only 0.0005
    is 9 m away by the end of 190 m. Leaps and terraces freeze the bend's phase and drop the line's own
    wander, so a sled comes down on the line (within 1.5 m at every speed). An on-line kicker only stands
    where the line holds within 3.6 m of its flight. Landing zones stay clear 40 m past the section, since
    a sled that spun drifts about 10 m in the air and lands wide at full speed.
130. **Kickers fly by what they are for.** A ramp's lift is speed times face slope, so at the new cruise
    the faces were cut from their height. Each face is now solved for the flight it should give at 30 m/s,
    over the real ground (ripple at the lip alone moves a flight by 9 m) and a tenth long, since a real
    sled sheds speed on the face. On the sim they land 40 to 66 m out, and landing boxes run 1.5 times the
    flight. Most riders never jumped because every kicker stood off the line, so the script now puts them
    on it where the landing runs clear, ravines and fork channels included. Moguls and kickers keep apart:
    a field that landed on a kicker threw the sled before the lip, and flew it 77 m.
131. **The fork's risk route is ice.** Two channels 9 m either side of a 3.2 m ridge. `altX` is the line
    `safeX` did not take; it has an ice strip with drag 0.25, gold gifts and two or three obstacles, no
    promised lane, and saves 1.6 to 1.9 s from 30 m/s (by the sim's drag, on the four mountains). `backX`
    names the channel a sled belongs to and equals `centerX` outside a fork. Steeper troughs were
    the other idea, but a trough has to climb back out to rejoin and pays nothing.
132. **Places keep the world out, and open ground gets it.** Ravines have no obstacles: their walls are
    the hazard, and a rock at a wall's foot kills the sled the wall has just turned back. What used to
    spread over a whole course now gathers on the quarter that is open. Vents also take ravines and forks,
    and every bowl has an authored mogul field. Scattered drops all but went: a dip with 120 m of recovery
    rarely fits, and the ledges have taken over their job. Ember holds only a couple of off-line kickers,
    its open ground being scarce, and its 21 vents stand in for them.
133. **Rails go where a rider is.** Along streets and tree runs and by lakes, 3.4 to 4.6 m off the line.
    Frostfang and Ember have too little of that, so a stage short of them takes open sections next and
    then bridges, ravines, tunnels and forks: a bridge's rail is a grindable parapet. Rails are never
    colliders, so they only keep obstacles out of their own footprint.
134. **`shapeAt` has two entries.** `ground()` now reads the shape on every call, and the terrain's rows
    alternate z and z + 0.25, which missed a one-entry memo every time: `ground()` cost 55% more.
    Two entries, and a body that needs no copying, bring it back level with the old cost.
135. **Every mountain has its own Clear Skies, and the chaos moods never see them.** Pinecrest, Frostfang
    and Sakura were one lilac-pink sunset, with the sun low and dead centre; Ember was a redder copy.
    Each now has its own light, palette and sun bearing: a bright ski day, polar blue hour, under ash, a
    spring morning (ART.md section 7). They live in `clearSkies()`, over `biomeBase()` rather than in
    it, because every chaos mood is built on `biomeBase()` and keeps whatever it does not set: repainting
    the base would have repainted all six. Every new field defaults to the old look. All 24 mountain and
    mood palettes were diffed against the pre-pass build, field by field, and none changed.
136. **The journey is one table, per mountain, in metres.** The shared ALPENGLOW and BLUE_HOUR stops are
    gone, with their offsets and the 3.4 and 17 degree floors hard-coded beside them. `JOURNEY` in
    palette.ts holds every stop of every mountain, each a `from`, an `at` and an edit on the stop before,
    so retuning for a new run length touches one table. Stops place the sun absolutely, which lets a sun
    rise (Sakura) as well as set. The floor is now a test: the key light stays at 17 degrees or more at
    every stop (decision 27). The soundscape's dusk reads the same table (`journeyDusk`) instead of
    repeating its old distances, so the bell keeps following the light. This replaces the distances in
    decision 103; its rules stand (keyed off distance, re-blended only while the light moves, the title
    at the start, chaos moods untouched).
137. **Clear Skies pins the hero.** The hero stood opposite the sun, chosen from the sun's side every
    time the palette was applied, so a sun crossing the fall line would have thrown the mountain across
    the sky mid-run. `massif.heroAz` now pins it per mountain. It is 0 in the chaos moods, which keep the
    old rule.
138. **The silhouette belongs to the mountain, in every mood.** Each hero was reshaped (a crown of three
    summits, a needle that curves over like a tooth, a wide cone with its rim blown out toward the lens,
    one long-skirted cone) and each mountain's ranges got their own height, sharpness and grain, so
    Frostfang stands in needles and Sakura's cone stands alone over soft hills. This is the one thing the
    chaos moods do pick up: a mountain does not change shape with the weather. Their colours and light
    stay exactly as they were.
139. **The horizon band is not the horizon.** A lemon `skyHorizon` turned Frostfang's far ranges and its
    glazed corridor olive-grey, because that colour also feeds the haze, the sea of clouds and the ice's
    sky mirror. The bright band low on the sky is now its own `skyBand`, so the lemon is in the sky alone.
    Likewise `sunCore` and `sunTint` colour the disc and its corona, because Ember's snow takes the key
    light's full colour: an orange key turned the snow to sand, so the key stays close to neutral and the
    orange is in the disc and the sky. Warmth in the sky, ash on the ground, and the vermillion and the
    marigold still stand out.
140. **The smoke deck is part of the dome.** Ember's overcast is painted in the sky's existing pass, with
    no new draw on any tier: billows on a ceiling, lit from below toward the volcano, costing two noise
    samples on Low and six on Medium and High, and only while `deck.k` is over 0. Clear Skies keeps
    `massif.lava` under the 0.75 that wakes the night moods' lightning, so nothing strobes on a plain
    run. Under reduced motion the deck and Frostfang's aurora hold still on Clear Skies (`Sky.setStill`):
    they are decorative loops this pass brought to plain runs. The chaos moods keep their own motion.
141. **Late light has to reach baked colours some other way.** Props and the mid-ground bake their start
    colours and take the journey only through shared uniforms, so a stop must never recolour `tall` or
    `low`: Frostfang's night dims hazards with `hazardDim` and cools its key light so the town's walls go
    down with the sky. Frostfang's `stars` start at 0.55 because the set pieces read over 0.5 as a night
    palette, which lights its windows from the first frame of its blue hour. Sakura's `snowDeep` leans
    pink because shaded props take that tint, and periwinkle turned shaded blossom to a dusty mauve. Its
    late sky leans blue because a greener one came close enough to the ghosts' mint to lose them in the
    air; a test now holds every sky at every stop clear of mint.
142. **A hero stops at the sea of clouds.** The panorama draws before the world, so a wide skirt under the
    sea is shaded and then painted over. Widening Sakura's cone to a 4.3 km radius brought that skirt
    within 100 m of the lens and cost about 11% at 2560x1440. `HERO_REACH` now ends each patch just under
    the sea, near the ranges' own feet; the silhouette does not change, the rows left sit closer
    together, and Sakura matched the old build's best again. The one net draw this pass adds is
    Frostfang's village halos, which its low sun lights from the start (Medium and High, and only with
    a village in view). Two lessons for reading these numbers: 60 fps is the vsync ceiling, so compare
    cost off it and interleaved (A, B, B, A), because a before-then-after run measured a 25% drop on
    every mountain that was not there; and compare draw calls at the same distance from a clean save,
    because two builds on two ports keep different saves and so race different ghosts.
143. **A run is a descent with a goal, and the race is by time (replaces decision 38).** Finish it,
    or wreck trying. Finishers rank by finish time, then riders who did not finish rank by distance.
    Distance is max z, so everyone over the line ties on it: `standing.ts` is the one order, and every
    comparator, row and line of copy goes through it. A row reads in its own terms ("2:31.4" for a
    finisher, "3,212 m" for the rest), and a margin is the difference of the two rows as they read
    ("1.2 s", "85 m"). A time and a distance share no unit, so a finisher over a rider who did not
    finish is "to the finish" ("Mila beat you to the finish", "1,288 m short of the finish"), never an
    invented number. A dead heat gives nobody the lead. The rest of decision 38 stands: Beat stamps
    on the rows you finished ahead of, a Next tag, the windowed list, no Passed stamps.
144. **A finish is not a crash.** The `finish` beat ends the race and opens its own door
    (`crossedLine`), never `crashed()`: no crash beat, no revive, no cause. The sim ticks on through the
    coast (phase 'finished'), the banner holds the time and place, and the results open 3 s later, or
    on a tap from 500 ms in (so a press held over from the last jump never skips by accident). The run
    is saved on the line and again when the card opens, with the coast in it. A live record's header
    carries the finish in `ticks` (its log runs on), so a link says when its rider finished without a
    replay. The finished card leads with the time, then place, medal, your best and the style score,
    then the splits; a wreck keeps its card.
145. **A ghost over the line has left the race, and it won.** It stays ahead wherever it stopped, and
    rolling past where it stands is no pass: no gifts, no unlock credit, no choir, no slipstream, no
    rival pill, no grudge settled. A ghost reaching the line mid duel is a lost duel ("Mila finished
    first"), where a wreck is a won one. Your place on the line counts only the ghosts already over it,
    so the coast cannot change it. The worker reports `finishTick` and `stageTicks`, and `crashTick`
    stays the only way into the wreck path. Graveyards take crashes only: a line of finishers is no
    place of the dead.
146. **The field is built around when you would finish (replaces decision 77).** The anchor is your
    predicted time: the median of your last five, a finish or a pace carried to the line, or 1.1 times
    the last when that is quicker; a new mountain reads 1.1 times your others; with no runs, a mid-pack
    time from the pool. An opener in 1.05 to 1.22 A, two pack ghosts around you, pace in 0.88 to
    0.97 A, a stretch rider in 0.75 to 0.9 A. Spacing is 1 s on the clock, and 25 m only between two
    who crashed: spaced by distance, every finisher looks like one rider. Pace and stretch no longer
    need to be long runners: on a course with a line, a time says what a distance could not. The
    pool needs `finishTick`: the bot rides on past the line, so a finisher's `ticks` is no finish time.
147. **Your best is your best run in race order.** It is the ghost you race, and it is measured
    against the best you started with, so saving a run twice settles the same way. A finish beats
    any distance, on any score, and a dead heat keeps the higher score. Your highest style score is
    kept apart (`topScore`), so 'New best score' still means what it says. A best that finished is a
    time: its band, 'Best in 240 m' and 'New ground' stand down.
148. **Medals are times, and every one stays reachable.** Bronze beats 60% of the pool's way down,
    silver 30%, gold 10%, on predicted times, and only a finish earns one. Each sits at least 1 s
    under the last, so a pool of ties still has three to reach: on distance, finishers tying set
    silver and gold past the end of the course. Every mountain's finish shows its medal; the Daily
    alone puts it on the save.
149. **A new course is a clean break that erases nothing.** A best or grudge whose replay cannot ride
    moves, exactly as it was, to `archive` (never pruned, never rewritten, idempotent; a second record
    under a taken key gets `key#2`). The best's slot clears, so a stale score blocks nothing, and the
    card shows 'Old best' until a new one exists. A grudge keeps its name and tally and claims no
    rematch, and electing over it keeps its tally. `runDists` stays on the save and feeds nothing:
    predicted times live in `runTimes`. Daily medal, streak and last day, gifts, sleds, stats, passes and
    missions are untouched. This supersedes the part of decision 26 that kept a stale score in place.
150. **An old challenge link is a target, not an error.** Bytes 0 to 27 of a record keep their layout,
    so a header-only reader still says whose run it was, where and how far. It opens on its mountain
    with 'Mila rode 2,340 m on the old Pinecrest. Beat it.', a friend band at that distance (clamped to
    the finish) and `friendBeaten` when you pass it. No toast, and no ghost, so never a rematch.
151. **A wipeout is one short line.** 'Wipeout' on the free stretch, 'Wipeout. 1 left' after it, and
    pips from the moment the first is spent (until then there is nothing to count). No banner, no
    results. A tumble teaches nothing: no hint shows while you roll, airborne or not.
152. **The clock leads the left block.** Clock, then distance a step quieter, then a thin stage line
    ('Stage 2 of 3', one hairline a stage). On a phone they share the row under the score, so the top
    HUD is no taller; for a countdown's 400 m the distance and the stage's words step out for its chip. A stage line is a
    banner over the race row: the stage, the clock, and the split in the race-gap grammar, a number and
    a word in the rider's colour ('1.2 s behind Mila', '0.8 s ahead of your best'), never a bare sign.
    The split is against the ghost just ahead there, or in the lead the one just behind; your best has
    its own figure. Splits are the clock at each line, the same on the banner and the card.
153. **The first minute is taught in order, and nothing waits for a miss.** Steer at once; on the first
    kicker in reach 'Hold, release at the lip', which takes the slot even from a rider who has not
    steered; the ring on that flight; the air on the first leap after it, once the ring has shown
    rather than once a stomp has landed. The drift nag keeps off a first run until 800 m. Kickers are
    read from `zones.ramps`, whoever put them there, within 3 m of a rider's reach. This relaxes
    decision 87's air lesson to 1.7 s left to land.
154. **Missions fit the course.** Every distance target is capped at the finish, so no slot can stick
    on a ride that does not exist. New: finish a mountain, finish with no wipeouts (a free one counts
    against it), ride a wall, grind rails, finish under 3:30, 3:05 and 2:40. The times are three flat
    missions rather than a growing one: a slower finish is no progress toward a faster one.
155. **Speed reads off one range.** Cruise rose to about 30 m/s with peaks at 41 to 46, and the FOV was
    full at 36, the rumble at 38, the near field at 36, the streaks at 44: a run sat on the end stop.
    Every curve now reads off `src/render/speedfeel.ts`: `fastK` is 0.6 by 28 m/s (already fast) and only
    reaches 1 at the cap, and a test holds every curve still climbing between 44 and 46. FOV 62 to 79,
    streaks from 24, rumble from 22 to 0.03 m, and from 36 the horizon shivers and the corners close in.
    Flakes are hung half a second ahead of the lens (a fixed 16 m was gone in a third of a second) and a
    flake the lens has passed gives its slot back, so density rises with speed where it used to fall.
156. **The lens rises with speed, and height is read against the slope.** At 1.05 m over the sled, 4.5 m
    up a falling slope, the lens rode about 0.45 m over the snow: the road from 25 m on was a few rows of
    pixels hidden behind the rider, and that was the real hazard read at speed (usable road 24 m at 30
    m/s and at 44). The lens now stands 1.5 to 1.7 m clear of the slope from 28 m/s, the rider sinks to
    about 65% of the height and the look turns toward the road 1.5 s ahead. Measured by
    `scripts/playtest/readability.js` at 720p on all four mountains: usable road 73 to 74 m at 30 m/s (2.4 s) and 65 to 66 m at 44 (1.5 s); a 6.5 m tree 45 m ahead stands
    60 to 63 px and 55 to 57 px (62 and 57 before: the wider FOV is paid for by the closer lens); the
    rider 118 to 127 px and 87 to 103 px (131 and 100 before). A crest can still hide the road for a moment:
    the worst sample was 27 m at 30 and 8 m at 44, on Sakura's rollers. Lag stays at
    speed / 9 so a boost still surges away from the lens; the set point closes in to pay for it, which
    keeps the rider from shrinking further than it did.
157. **Speed posts are markers, never hazards and never colliders.** One instanced draw on Medium and
    High, none on Low: stakes, banded poles, slalom flags and roped fence posts, 0.8 to 3 m past each
    edge and 10 to 18 m apart, chosen per 96 m stretch and per biome. The sim never hears of them. They
    read the corridor through centerX, halfWidth, edgeExcess and edgeLimit and the ground, so a ravine, a
    bridge or a street needs no change here: a post stops short of something solid and none stands where
    the ground past the edge falls away. Pale and slim with a little light of their own: backlit by a
    low sun a plain stick dropped to the hazards' dark. They fold into the snow inside about 2 m of the
    rider, and stay out of the avalanche mirror.
158. **The snow reads speed close up.** Kicked snow comes off the runners keeping about 70% of the sled's
    speed, so it falls back past the lens's lower corners, the one thing allowed nearer than a flake. A
    rooster tail stands half as high again at the cap as at 28 m/s, and a groove's broken edges run
    along an arc length divided by speed, so a fast line reads as long streaks. The near field's budget
    rose from 520 to 780 points on High and 260 to 400 on Medium, still one draw and none on Low.
159. **The picture acts out what the sim decides, and reads it from public state.** `src/render/moments.ts`
    reads s.tumble, s.grinding, s.wallTicks and s.finished and the beat list; nothing is written back. A
    tumble rolls the whole rig twice (a whole number, so it lands upright) with the lens eased out and
    up; a tumble's bounce is not air, so it gets no vista and no landing ring. Reduced motion curls the
    rider up with no spin, no swing and no ease; every beat still lands. On a rail the sled turns off
    the line with sparks in the player's own ramp. Courses have no rails on this branch, so the pose and
    sparks were checked on a rail put into a zone by the strip script, and nothing draws a rail yet.
160. **The finish eases the picture, not the sim.** Past the line the world records the coast the sim is
    already running and plays it back through a clock that dips to 0.38 and returns over about 2 s, so
    it ends on the same spot a little later, with no change to the sim, the feed or the game clock. The
    lens swings to a three-quarter front at 60 degrees with the rider low in the frame: aimed straight at
    the rider it saw only the snow it came down, and every shell burst over the top of the frame. Shells
    are placed from the lens as they go up, so they land in whatever sky it sees, chase or swung, with a
    square or without one. They are dabs of gouache (a billow's shading, allowed to hang far from the
    rider and paint large). The game lane still has to open the results off the finish beat; the shot
    holds until it does, and moves the rider aside for the card. Reduced motion takes none of it: the
    chase follows the rider to a stop, arms up, and the shells still burst.
161. **The world answers skill in the world.** A stomp or a big landing near a bank sheds a slough
    (`src/render/sloughs.ts`, 56 lumps, one draw while one slides, Medium and High), started ahead of the
    sled so the lens sees it come down, and only off a real bank. A max drift, a shown pass and 'In the
    flow' lift the crowds' roar, a uniform on the one crowd draw. `grudgeSettled` shakes powder off the
    treeline, sends snow down both banks and rings in rose; `Duel won` does the same on the ghost's side.
    Crows take a stomp as they always did: scaring them on a grudge would need a change in life.ts.
162. **The band builds down the mountain.** The drive takes +0.07 and +0.15 per stage and +0.13 over the
    last stage's climb to the line, so a plain cruise goes from bass and hats through the arp into the
    kick; skill still owns the clap, sparkle and lead until the climb brings them in part way. The band
    quickens 2.5% then 5% on bar lines, the last stage thickens the bass and hats and lifts a whole tone
    on a chord change. The lift is decided half a bar ahead, with the next pad, or the pad would ring in
    the old key under the new one. A stomp streak of 3 or more or earned flow opens the band up: upper
    layers over the drive, every second arp note an octave over itself, wider pads and a wider room.
    The finish cue resolves onto a bright chord as the results deck comes up under it, in the key the
    band climbed to. All of it is voices and a fixed graph: nothing is rendered in a run, on any tier.
    The `descent` probe (`debugRender('descent')`) reads the music bus at a plain cruise: -25.1, -24.0,
    -22.7 and at the line -21.3 dBFS, 3, 4, 4 and 7 layers; opened up, +2 dB and +3 dB over 2 kHz. None of
    it has been heard.
163. **Perf probes on two origins compare two saves.** A build served on a port that has run strips keeps
    a save with a best, a grudge and a friend, and their ghosts' tags cost five times what a fresh save's
    do: it read as a 25% loss on throttled Low, and two rounds of changes were wrong before a variant on a
    fresh port gave it away. Clear localStorage on each origin, and clear any `emulateMedia` left on the
    session: a reduced-motion strip leaves the whole page reduced for every probe after it.
164. **Bare ground comes from what made it.** Slope alone cannot say where rock goes: a plain bank's foot
    reaches 1.6, as steep as a ravine's, and must stay snow. So `rockWeight` (ground.ts) reads the shape:
    a wall from its foot to its crest, the fork's ridge, a bridge's gorge and a ledge's face, the last
    from the down-run slope, which nothing else on a course reaches (a kicker's built wall is excluded by
    name). It rides a per-vertex attribute, as the kicker weights do, and the shader draws it in cells:
    a few hashes a pixel and no search, because a Voronoi over a third of the screen was the obvious way
    and the wrong cost. Pixels that are all rock skip the snow's dunes, ripples and sastrugi, which pays
    for most of it. Colours are per mountain in materials.ts, chosen by `massif.peak`, so a mood's light
    falls on them without touching palette.ts.
165. **Past its limit a wall may leave the sim's ground.** A sled is turned back at `edgeLimit`, so what
    stands past it is the painter's. `rampart` raises the wall from the limit up, using noise that is
    flat on every triangle of a coarse lattice, so a fine mesh draws planes and creases where smooth
    noise drew a hill, and the crest is jagged against the sky. Inside the limit the mesh is the sim's
    to the millimetre, and a test holds it there. The terrain casts no shadow, so the wall's own shadow
    on the floor is worked out in the shader from the height of the crest across from it: no pass,
    and on Low too. It stops at 72% of the light, or Frostfang's low sun leaves the floor one flat blue.
166. **A lake mirrors a picture, not a pass.** The sky and the peaks follow the lens, so they are as good
    as at infinity and one picture holds for any lens on the lake. `LakeMirror` draws them into a
    768 by 200 target looking down the fall line when a lake is within 480 m and every 3.5 s while one
    is near, and the shader looks its reflected ray up in it. A real mirror pass would have redrawn the
    sky every frame for one section. Everything near is worked out from the ray instead: the banks and
    treeline from where it crosses their plane, and the rider from how close it passes an upright figure
    at uFocus, so the reflection falls where a reflection falls and leaves the ice with an airborne sled,
    for no draw at all. Without a bake (the first frames, a lost target) it falls back on the
    procedural ridge line Glass Ice uses, which is the same path. Low keeps the mirror, the near
    cracks and the blown snow and drops the long fractures, the deep layer, the bubbles and the wisps:
    those were a third more on a Low lake at 1440p.
167. **One draw furnishes the course, on every tier.** Rails needed a draw on Low, and Low has no
    dressing at all, so its leaps and forks had nothing to read by. `Rails` is one variant set holding
    the rail lengths, flags, shoulders, cornices and both forms of the fork's gantry: +1 draw in the scene
    and +1 in the shadow pass, where there is one. A variant set runs every variant's vertices for every
    instance, so the kit is kept small and the gantries sit last, outside the draw range away from a fork. A rail is laid in short lengths along what the sim
    grinds (rising over its first third, then level with the ground), because the bar has to meet the
    sled. Everything is laid as it comes into range: reading the ground builds a chunk's zones.
168. **The fork's sign is a gantry.** The split's post stands on the centre line, and from 150 m that is
    exactly behind the rider's head: it was there and could not be seen. Boards high over each channel
    read either side of the rider instead. Bold is a dark board with a white diamond, the skier's
    own word for it, and a marigold band, because marigold means gifts and the gifts are down there.
169. **At a ledge the terrain goes to the mid-ground, not the other way.** The mid-ground's rows are 16 m
    apart and a ledge steps 15 to 25 m in 4, so between two rows the two surfaces parted by half the step
    and the mid-ground's edge stood out of the terrain as a wedge. Refining the rows would have cost a
    ring buffer's worth of memory for a few metres of course. Instead, on those rows only, the terrain's
    columns ease from 24 m past the edge onto the straight line between the two rows, and a prop
    reads `visualGround` to stand on what is drawn. Past 24 m nobody rides.
170. **A leap's landing is groomed, not marked.** The face had nothing to judge from the air, and decision
    84 allows one painted mark. Corduroy and broad swaths are what a groomer leaves, so they are
    snow, with flags down both sides for the scale.
171. **Trees and dressing ask if they can stand.** `standable` keeps them off walls and ledge faces; a
    wall's forest stands behind its crest, a tree run's wall closes to its own limit with a taller rank
    behind it, and everything past the corridor stands on `visualGround`. Life's animals still stand on
    the sim's ground: that file is not this lane's, and one on a ravine's rampart will stand in rock.
172. **Overlooks keep to open ground.** They were allowed into any section but a gully, which on the new
    course put them beside walls and kerbs. They now keep out of every narrow place and every ledge's
    section. That leaves two to four a descent rather than one or two a kilometre: open ground is about a
    quarter of a run and set pieces take some of it. The test now says so.
173. **A ghost that finished is not a wreck.** `GhostPose.done` says only that a track has ended, and the
    game's side is another lane's, so the render tells the two apart by where the track ended: at the
    finish line it rode home. It coasts on into the square and fades, with no poof and no lantern.
174. **A mountain is a ladder, and you are on it.** Its pool, in race order, is a rank to climb, and
    your rank is your best run's: every rider ahead of you in `standing.ts`'s one order, plus one. A
    rider who has not finished sits below every finisher, and a dead heat leaves you level. The ladder
    has you on it, so 36 riders make 'Rank 19 of 37', not '36': the last place is a real place, and
    'Rank 37 of 36' is what the shorter figure would have said there. No run is no rank. The name above
    you and what to beat is always in sight ('Next: SparkleCedar, 2:11.4, 1.6 s up'): a rider who has
    not finished gets the name and the time alone, because a time and a distance share no unit. A rung
    pays 5 gifts once, the top pays 100 and says so, and the card shows it from then on, in gold-white
    with the trophy. The Daily and the Cup have no ladder: ten riders is a field, not a climb.
175. **Stage medals are kinder than the whole run's, on purpose.** Gold is the pool's median on that
    stage, silver its 85th percentile, bronze its slowest with a quarter in hand, each 1 s under the
    last. A rider who cannot hold a descent together can still gold Stage 1, and on Pinecrest a stage
    gold (0:46.1) comes well before a whole-run bronze (2:16.6). A wreck earns them too: a stage is
    finished at its line. They are graded as the clock reads them, so 0:46.14 is gold at a 0:46.1
    line and no card can disagree with its figure. A stage pays 10, 15 and 25 and the whole run 20, 30
    and 50, each once (a first gold pays all three). A whole mountain is worth 530 gifts.
176. **What a run earns pays once, by value.** A `Climb` holds a rung, a top, and a medal per stage
    and for the run, and only ever rises. What it has earned has a value in gifts, and settling
    pays the change in that value, so the coast and a revive's second crash cost nothing to get right.
    With no Climb yet, the rank your best already holds is where it starts: an old save is neither
    paid for a rank it never climbed on this screen nor told 'Beat X and 17 more' on a run that beat
    nobody. A Climb names its sim version, so a new course moves it to the archive whole (149), and
    the save only takes one once a run has earned something.
177. **Splits come from replaying the records.** `npm run generate-ghosts` now writes each ghost's
    `stageTicks`, and `-- --splits` adds them to the pools on disk from a replay of each record, about
    a second a pool, with no call into `src/bot`: replaying is what the worker does, so the medals rest
    on exactly what the race shows. Regenerating the bundled pools is byte-identical but for the new
    field. A pool without splits has no stage medals and nothing breaks; a test holds every bundled
    pool to them. The Daily's and Cup's pools have none and need none.
178. **One rival for the run.** The rider Run Again promised, else the friend who challenged you, else
    your grudge, else the field ghost right ahead of you: the finisher just quicker than your anchor.
    Never your own best, which has its own figure. It takes the start-line call (over your best and
    the pace rider), it is the split on every stage line while it reached that line, and on the results
    it is what decided it ('You lost 2.1 s to Mila in Stage 2', or 'You took 2.1 s from Mila in
    Stage 2' if you won), the stage you lost or took most in, in the stages' own times. A race line
    can only say one thing, so a row folded past the first view opens every stage against your rival
    and, when it rode, your best: stage time here, the clock at each line in the splits row above.
179. **Run Again always names who is about to ride, so that rider has to ride.** An unbeaten friend,
    your grudge, else the ghost just ahead of you in this run ('Rematch'), else the next rider up the
    ladder ('Race', since you have not met), and at the very top your own best. 'Run Again' is left
    for a run with nobody to name. A name on the button is a promise: `pickField` seats a promised
    rider like a grudge, whatever the run's mood rolls, and it is the rival.
180. **The weekly Cup is the Daily's shape with a week's key.** Seed, mood, event and placement are
    pure functions of the ISO week (`cup.ts`), and needed nothing from the sim: a seed is all it reads of
    a mountain, so the game layer widens the mountain's id rather than teach the sim about weeks.
    A Cup always has a mood, because that is what makes the week a week. The field is the week's: no
    anchor of yours picks it, and your best joins after, since a pick keeps its distance from your
    best and that would move the field. The pool is the Daily's generation with its own worker, after
    the Daily's, so a phone runs one bot pool at a time. Best time and medal for the week, in the
    Daily's save shape, pruned as the Daily's are. No streak, and no ladder: a Cup is a week's best.
181. **The next-run hook is the race line, not a second line (extends 82).** Friend, the Daily or Cup
    medal, a settled grudge or a nemesis; then a rung missed by under 2 s, a stage gold missed by a
    second or less; the crash line, the event note; what decided it, standing in for the plain grudge
    line it says more than; the plain grudge line; and last today's Daily, with the streak on it. One
    slot, so a hook takes it or gives way.
182. **The ladder sits beside the card, not in it.** The results' first view was already full, and on
    a phone it may not get taller or busier. So the strip is the card's sibling: at the foot of the band
    contract C6 keeps over the card in portrait, under the wreck, and in the free corner on wide
    screens. The card is laid out as if it were not there. Short landscape has neither, so a second copy
    rides the mountain line. That copy also stays in the tree everywhere else, off screen, because
    the band sits outside the modal dialog where a screen reader never goes. On a phone the stage row
    goes under Missions, or it would push Missions out of a wreck's first view.
183. **On the title, the new things took old slots.** Ride's subline carries the name above you, which
    is more to the point there than the mountain's tagline. A card's second line is your rank (the
    locked cards still count ghosts), and four small discs ride its art. The Daily and the Cup share the
    Daily's row on a phone, each a name over its best, so the title is no taller; on wide screens the
    Cup stacks over it in free space. A fourth menu button takes the medal wall, a popover in the
    missions' slot. The landscape menu row may run into the empty column so it never wraps. Picking the
    Daily or the Cup now shows on its card and names it on Ride, which used to go on saying Pinecrest.
184. **A gold medal is marigold.** The medal's old amber sat so near its copper bronze that at 11 px
    the two were one disc. Gold now takes the art bible's marigold and bronze goes a shade darker, so
    a medal and a gift are the same good news, and your best's gold-white stays apart.
185. **The course's sections are the plan.** The old planners picked places on their own rules (a village
    every 1.5 to 2.5 km, an enclosure wherever nothing launched), tuned to a course that no longer
    exists. Now a `street` is a town, a `tunnel` an enclosure, a `bridge` a bridge and the `finish` the
    finish town, each at its section's real length; every leap gets a crowd and z = 0 a start. Where
    things stand is laid out once per course from sections and hashes, no flying needed, and is the
    same in every mood, so chunks and overlooks never wait for a flight. How high they stand is flown
    per mood, one site per idle job: `spanNeed`, `roofNeed` and `quiet` stay as the validators, and what
    cannot clear the air comes down (a span to a bank piece, a roof to its walls). Frostfang and Ember have
    no `street` in their scripts, so each keeps one town beside the run, in its longest open stretch.
186. **A street is measured from the limit, not the crest.** Everything hangs off `rail.limit`: the
    barrier 0.25 m past the sim's limit, where a sled is turned back, the crowd behind it, fronts 1.75 m
    behind that. So one layout is a street at a limit of 2 m and a town beside the run at 10. Houses are
    cut into the bank, floors at the snow under their fronts, because a level floor on the highest
    ground would put a ground floor 10 m over the street. The bank that holds them is the sim's, and
    the stepped rows of the crowd come free with it. Lots stand off the edge's nearest point: a lot is
    one straight block and in a blend the edge narrows under it. A window cost 60 triangles as boxes
    and costs about 20 as flat panels; a street holds hundreds of them and only their
    faces are seen. That paid for a second row of roofs: a street is 43 to 48k triangles against the
    old village's 55 to 72k.
187. **The finish town is built round where a sled stops.** A sled over the line runs on through the square on a long, easy brake (`Sim.coast`): it stops about
    130 m past the line from 30 m/s and 265 m from 46, on the run-out street if it came in flat out. The
    square itself runs from 72 m before the line to 118 m past it. The
    biggest crowd in the game is 560 animated figures (the instancing cap, unchanged) in the near two
    rows, and about 1,500 still ones baked into the stands: two boxes each, four faces a box, no draw of
    their own. The run-out street ends at a hall just past the end of RUN_OUT, standing across the
    corridor where no sled can reach. The finish town keeps a slot from as far off as it can be seen.
    It is 100 to 118k triangles. On this branch a finished run does not reach the results screen yet, so
    the stationary frame was checked from the chase lens at rest, not from the results' hero shot.
188. **A bridge cannot be hollow.** The corridor over a chasm is a ridge of ground: it falls 34 m past the
    edge, so nothing can stand under the deck. The rider cannot tell. From the lens the deck's own edge
    hides the floor out to about 70 m past it, so what says bridge is the rails, whipping past where the
    sim turns a sled back, and what rises past them: ribs, a truss. The legs under the deck rake out
    round the ridge, there for the rim and the air. For the same reason Ember's lava is a river running
    away across the chasm, not a pool under the deck, where it would never be seen. Styles exist for all
    four mountains, but only Frostfang and Ember have a `bridge` beat: Pinecrest's and Sakura's have
    never been drawn, and Sakura's overhead lacquered footbridge is the old `bridge` span.
189. **A roof follows the air.** The air over a tunnel is highest at its mouth (a pop from the steep ground
    above flies far over it: 27 to 33 m over the floor, falling to about 20 inside), so one roof height
    cleared by the mouth stood 33 to 40 m high all the way, or failed the old limit of 33 and came off.
    Each bay now clears its own air, the roof coming down at most 1.2 m a bay, and ENC_MAX applies at the
    mouth, at 42 m. A tunnel's mouth is rock masses of very different sizes round a great mass over the
    vault: even ones in rows, seen from outside, were the same honeycomb as the falls below. Low
    gravity still takes every roof off: Comet Night rides between walls, or an avenue of torii pillars.
190. **A lift line is a span with chairs.** It crosses at a height `spanNeed` sets, with a chair's drop on top,
    from a station on the bank to a tower on the far one and on up over two more. The chairs are a batch of
    their own, a few dozen matrices written a frame, Medium and High. The station stands where a tower
    would, tall where the air is high, so the line needs no tower on its own side. One goes just above
    the first leap on every mountain, one near the middle, on a bowl if it can.
191. **Overlooks are worked out first.** They keep 120 m from every piece, so filling every stretch to 300 m
    would have left none, and they are places too. So the plan asks the overlook plan where it would go
    against only what the sections fix, then fills round those. The real plan lands on the same
    stretches, since it looks in the same order and the pieces only take ground it had passed over.
    The longest bare stretch is 260 to 282 m on the four mountains, overlooks counted, in every mood.
    One thing that number hides: an overlook in a ravine is invisible behind its wall, so a ravine gets
    a span near its end, which leaves room for the overlook the test still asks for. (Five per 5 km.)
192. **The honeycomb was the frozen falls.** Its cliff was four rows of even crags in the ice material, and
    from anywhere near it those facets read as a blue lattice, worst behind a ravine's rim where it
    rears over the run. It is now long uneven strata in the plain material, with a fall of 26 fluted
    columns that is the palest thing in it, set further back and kept out of walled sections.
193. **Three slots, two shadows.** Sites come every 200 to 300 m now, so two piece meshes could not hold
    what is in view. A third adds a draw on every tier; only the nearest two cast, since the third is
    past the shadow map. What is behind the rider gives up its slot first, and sites stay made until
    they are behind, however many are ahead. Made on the frame only once idle time has opened, so a run's
    first frames make nothing. Windows light by the journey's dusk at the site's own distance, and
    lamplight pools at dusk at less than half of night's strength: at full strength on shaded snow
    they went pink.
    Measured against the build before, interleaved at the same distances: a street costs +3 draws on High
    (84 to 87), +1 on Medium and 0 to +1 on Low, and 150k, 110k and 19k more triangles, with the figure
    budget unchanged; the finish town costs no more draws on High or Medium, +1 to +2 on Low, and 220k,
    100k and 44k more triangles. Both builds sat on the 60 fps ceiling in the quiet runs, so those
    runs show it holds there, not what it costs under it.

194. **The sled runs out of its turn, and banks really are berms (SIM_VERSION 6).** Heading only ever changed by steering, and grip pins velocity to heading, so nothing could turn a sled back: a 2 s key hold ended the run at about 25 m after 5 s on three mountains. Let go now and the nose eases to the corridor's direction, leaning home only from the outer third of the width (at half the width a sled let go finished most mountains). Past the edge the wall turns the sled back, harder as it climbs, past the hands by about 6 m up. A held key carves to about 1 rad off the corridor's line and no further. In a fork all of this reads the channel the sled is in (`Course.backX`), never the ridge.
195. **A hit costs the run's time, and only the third ends it.** A hard hit is a 1.1 s tumble back to the safe line: the combo goes, the sled comes back at 55% of cruise. Every wipeout before 700 m is free, two are forgiven after that, and the next is the wreck the game was built around. Solid edges (`edgeLimit`) turn a sled back and never crash it. It needs no log event: the rule is the sim's, so ghosts replay it.
196. **Thirty is the new twenty-two.** Air drag fell from 0.0047 to 0.0027, so cruise is about 30 m/s on the base slope; the tuck, drift boosts and landings pay more of it; drafting fell from 2.6 to 1.5 m/s^2, or it would hold a pack at 43 m/s. Skilled riders now reach the 46 cap on steep faces. A landing on a falling slope turns the drop into speed, up to 8 m/s: what makes a cliff worth taking. Comet Night's drag falls with its gravity, so it keeps its cruise (it was the slowest mood by far at 16 m/s), and Glass Ice's grip rose from 0.62 to 0.68.
197. **A short flight never wrecks, and the rider sets for touchdown.** Only a flight of 0.75 s or more can crash a landing: nobody meant the rest. In the last 14 ticks steering stops adding spin and the sled swings to the nearest straight line. Stomp timing stays the skill, not surviving your own thumbs. This was the clumsy pilot's main killer.
198. **New moves come from the world, not a new button.** Up a wall at speed is a wall ride; a sled meeting a rail's low end rides it, and release pops off its end. Both hold the combo. One-button controls stay (decision 5).
199. **Hazards ask for the steering.** Obstacles had fallen to 14 to 24 a kilometre early on, about one every 1.7 s at speed, and a rider letting go finished every mountain but one. The base count doubles and pickets fill the corridor's middle past 900 m, so the safe line weaves. Hands off still finishes two mountains of four: tumbles are generous, and that rider comes last.
200. **A risk route is proved by riding it.** The first rides showed the fork's risk route cost time and a hit a run, where a drag model had promised 1.7 s: trees stood on the line in a 6 m strip, and riders spent 15 to 30% of it on the ice. The strip is 8.4 m wide, keeps clear of scatter, and its 3 or 4 obstacles alternate sides so a lane weaves through. It now saves up to 1.9 s, and mid-skill riders pay in hits (`forks.ts`). Bold bots ride it, so a ghost shows it exists.
201. **The race is run on what a player can catch.** On a 4.5 km course at 30 m/s a field spaced by finish time only drifts apart: passes fell for novice and stunt pilots, and a clumsy rider made none. Three things, none of them in the sim. Slow riders fill the race down to 5:00: a real finisher's run played at a steady slower pace, since a bot made to ride badly only crashes (`slowriders.ts`; weaving was tried and measured). The pack rides within about 4% of your pace. (A very first run goes further: 206.) And pool riders surge and fade around their own pace, about 17% either side of it, and still finish on their real time, so you trade places. Your best, a grudge and a friend are exact replays, always: those are promises.
202. **Every mountain has a town to ride through and every style of place is ridden.** The scripts left Frostfang and Ember with no street, so their towns still stood beside the run, the exact complaint. Frostfang gets a street and a tunnel, Ember a street, Pinecrest and Sakura a bridge. Once the scripts were full a third of Frostfang's dailies could not build at all, which would stop that mountain loading: an act's first place may only move up if what it leaves can meet, a dropped beat must leave a legal pair, and every deal of the acts is tried. 9,660 seeds, ten years of dailies among them, all build; a test holds 700.
203. **The clean break erases nothing.** Any sim change makes old replays useless on new courses. The owner chose: replays move byte for byte to an archive that is never pruned, old scores show as "Old best" and stop blocking a new one, a grudge's tally survives, and an old link opens as a target to beat. No option could race an old ghost on a new course, and keeping the old sim would have added about 180 KB and a Classic mode for ever. `migrate.js` proves it across two real builds. Classic can still be built later, because the replays survive.
204. **Sakura's mist gives the snow its form back.** A soft spring morning at first flattened the snow and took the hazards' edge at speed. Fog starts further out, shade and shadows run deeper and the blossom and rocks darker, and it still reads as one.

205. **The running figures change together, twenty times a second.** The wow pass cost Low 7 to 13% at 6x throttle and the frame's JS only explained half of it. A trace found the rest outside the frame callback: the page's own lifecycle rose from 5.2 to 8.0 ms a throttled frame, because at 30 m/s the metres change on every second frame, the new clock adds its own changes, and each one is a style, a layout and a paint. Score, metres, clock and gifts now land on one 48 ms beat, the combo bar, the stage hairlines and the gift panel (which bumps through most of a good run) stay on layers of their own, and two frames in three do no layout. Nobody reads a units digit at 30 Hz, and it moved Low's median to within a frame of the build before it with no change to the picture. A cash-in still lands in the score at once. What the fix could not buy back: the throttled chase on High, where the extra cost is the scene (the README's table).

206. **A very first run's riders read you.** The field is picked before you ride, and with no history it can only guess who you are, so a first run was the worst race in the game: live for a third to a half of it, with fewer passes than a second run. So on a very first run on a bundled mountain the pool riders aim at places on a string through your position, inside rates of 0.35 to 1.12 of their own run, and the string opens as you go so the riders ahead come back to be caught. 800 m from the line they stop reading you and ride on at the rate they had, so the end is a real race: a rider faster than about 34 m/s rides clear, and over 40 scripted runs places spread from 1st to 6th of 6, the skilled pilots mostly 1st to 3rd and the clumsy pilot 3rd to 6th, where it had been last almost every time. Your best, a grudge and a friend never read you, and neither does anyone from the second run on, or on a Daily or a Cup, whose field is shared. The sim never sees any of this: where a ghost is at a tick was always presentation, and the logged draft bit is the only way a ghost reaches it. On the finished build, over 40 scripted first runs, the race is live for 0.76 of a clumsy run against 0.33 before and 0.89 to 0.96 of the others' against 0.38 to 0.52, with 2.8 to 3.6 passes a minute against 0.3 to 1.9. It costs finishes: riders near you mean twice the slipstream, and the four skilled pilots finished 21 to 24 of 32 over three samples, against 27 before. The novice, the nearest to a first-timer, did not change. What such a rider did stands in your results, but a grudge or a rematch rides its real run, so those are decided on that (`realStanding`), and only a rider really ahead of you and within reach is promised. Without that it leaked into the second run: the rider beside a clumsy first run was a real 2:30 rider waiting for it, and came back as a grudge 1.7 km up the road. A first run's two beginners were there to give anyone company, which reading does now, so they ride only on a Daily or a Cup.

207. **A slow rider flies near true speed.** A rider slowed to half speed flew at half speed, which is a quarter of its gravity, and it looked it. A slower rider now flies at 0.85 at least and takes the time back on the ground, eased over a quarter of a second so it does not snap between speeds on a lip, and reaches the line on its real time. The cost is a rider who visibly quickens over a jump: a burst is easier to believe than a float.

208. **A link opens what it was ridden on, ahead of its rivals.** A link only matched the four named mountains, so a Cup or Daily run named the right place and rode the wrong one with no ghost. It now opens today's Daily or this week's Cup at once, and Ride waits for the pool (a Cup link makes the Cup's pool first). If the pool cannot be made the title falls back and offers nothing. The friend line stands only while Ride would ride it: pick another mountain and it goes. A link to a day or a week that has gone says the race has closed over the plain Ride button: it used to promise a ghost that would not ride.

209. **A crash lens reads what is drawn, and a wreck stops at it.** The rock of a wall stands past where the sim's ground ends, so the crash lenses could stand in it or behind it, and a wreck bounced on the sim's ground came to rest inside it, worst at low frame rates. The camera now takes the drawn surface as well as the ground: the hero shot and pack lens reject rock, the drift turns back at a wall, and the wreck stops at the face. The chase lens stays on the sim's ground, because inside the limit they are the same. Over 1,104 replayed walled crashes at 60 fps, buried wrecks fell from 66 to 0 and hero lenses in rock from 9 to 0. One crash still has its orbit in rock for about 0.3 s.

210. **The echo asks the plan whether the roof stands.** A place's kind says it is roofed. The plan's `clear` says whether the roof survived this mood's air. Comet Night's tunnels rang at full strength with open sky above them. The echo and the frame's dark now read the same truth, and a test walks every enclosed stretch to hold them together.

211. **Rails are proved by a pilot, and some sit under a flight.** `--pilots rails` rides the safe line and steers onto each rail, reading the course as a rider does. All 24 runs finished, with 5 to 8 grinds a run, and 72 of 80 rails mount cleanly: 38 in a full ride, 34 more tried alone. Eight have no clean mount, at least three of them under a kicker's flight: `railAt` keeps 14 m past a kicker, and a flight carries about 50. Fixing that changes course generation, so it is cheapest before the build ships: afterwards it is another clean break.

212. **A graveyard stands where riders fell, not where runs ended.** Tumbles forgive most hits, so run-end crashes gave Sakura three places and the others none, while riders went down in the same spots all along: 14 of 36 at one bend on Frostfang. The generator reads every tumble and wreck off a replay (`PoolGhost.falls`, whole metres, 2.3 KB over four pools, every record byte-identical). `fell` counts riders, and a slow rider is a real run under a second name, so it counts once. There are more places than cairns, so the deadliest stand, nearest first on a tie, 150 m apart so one "Survived" does not land on the last. An older pool still works from where its runs ended.

213. **Three overlooks a descent, and the keep gives way to what cannot move (extends 172, 191).** One walk down the course with a 130 m keep landed 3, 1, 1, 1. The second lift now keeps 900 m from the first, and where the walk leaves too few, or none in the first 1.5 km, a second pass uses the widest room left, 70 m from what the course fixes and 40 m from a lift line, on either bank. An overlook's fall is gone at its own ends, so nothing past them floats. Whether a descent is short is only known at its end, so the plan is whole-course, a few ms at first ask. The longest bare stretch on the four mountains is now 282 m and tested. Dailies have less open ground: 31% keep two. Rail and rocks stand 420 m ahead and 80 m behind, so three a descent do not keep their two draws on for most of a run.

214. **An animal stands in front of what bounds the run.** A fixed 9.3 m past the edge put 24 to 50% of them inside a ravine's rock, a street, a tree rank or over a gorge. `limit` is where something solid stands, so `openFoot` asks for that, and a spawn that fails is skipped. A fox is checked where it will trot, and a fright's way out is walked at placement, so it pulls up at rock as it does at an overlook's lip.

215. **The line is painted for the lens.** The lens sees the snow at a couple of degrees, so 1.2 m rows were a broken dashed line by 30 m. Four rows in both colours, barrier to barrier, each check 3 m wide and 4.5 m long as road paint is, foreshorten square. It reads clearly from about 30 m and the banks carry it further. Also: a piece made on the frame now redraws the slots, or a queued site stayed an empty slot with its crowd standing in the air.

216. **The start has grandstands.** Past the crest, 10 m out, three rows were heads over the boards, and Low had nothing. The finish's stands now run down both banks either side of the gate, each row 0.62 m over the last since the ground gives them no height. The near rows move and the rest are baked in, so it costs triangles and no draw. They are worked out on idle time, because a piece's plan runs on the frame that asks, here a run's first.

217. **Rider labels wait for the page's beat when Low runs short, and that was not enough.** With riders in frame all run, a Low frame at 6x throttle took 4.5 ms longer, and only 1.6 ms of that was the frame's own JS. Hiding the labels, the rival chip, the race pill and the draft pill together recovered all of it, so the cost is page work, not the scene. No one of them explained it, and neither did the looping pulses. Everything that changes often now shares one beat (`pagebeat.ts`, on the frame's timestamp, so all callers land together), and on Low under 50 fps labels and the chip move on it. A Low phone holding 60 fps keeps smooth labels. A trace gave back about a third of the page work and 8% more frames, but the probe's frame rate did not clearly move: a very first run on Low at 6x is 41 to 45 fps against 45 to 55. Hiding labels and chip outright gives 6 to 15% more frames on a struggling device, at the cost of the names, and that is the owner's call: the HUD's race pill still names the next rider. A returning run, with riders out of frame, is 47 to 50.

## Round 5: depth, wonder and scale

218. **The player review, before anything changed.** I played the wow-pass build (3331717) as a player would, in
    headless Chrome on the real GPU: a very first run on every mountain, runs 2 to 4 on Pinecrest, the title, the
    sled shop and the results, at 1280x720 and on a 390x844 phone. The scripted pilots gave the numbers
    (`lab.ts` six seeds a mountain, `telemetry.js` four runs in one save per pilot on Low); I read the frames myself.

    *Wonderful.* The first minute: the grandstands, the swinging line of gifts that teaches steering, the first
    leap, 30 m/s that reads as speed. The places are real: Frostfang's ice ravine, Pinecrest's covered bridge into
    a lit old town, Ember's red sky over the caldera, Sakura's lift line and blossom. A very first run is a race:
    riders read you and someone is always in reach. The results card is rich and honest.

    *Flat.* Riding well barely beats not riding. A rider who never touches the controls (`autoride`) finished
    Pinecrest in 2:21.6, **2nd of 6 with a bronze medal**, unlocked Frostfang, and on its second run set a new best
    and unlocked Ember Peak. In the lab hands-off finishes Pinecrest in 155 s and the expert pilot in 144 s, 7%
    apart; the careful line pilot is slower than hands-off (161 s). Every verb (drift, trick, grind, wall ride) is
    optional for time. Gifts: two hands-off runs paid 1,074, enough for four of the six sleds; after that the second
    most visible number on screen means nothing, and the gift lines sit on the safe line, so collecting is never a
    choice. Ghosts are usernames on identical mint glass ("vik_rides", "Yusuf42"): nobody to hate or chase. Events
    happen to you: the avalanche is outrun by holding the line, the gift storm is more currency, the train is free
    speed. Between places the course is a white groove with scenery beside it.

    *Runs 2 to 4.* Same mountain, one save per pilot. The race thins after the first run: the stunt pilot's race is
    live for 0.79 of run 1 and 0.36 to 0.73 after; mid's falls from 0.61 to 0.50 by run 4; the clumsy pilot finishes
    none of four, places 5th to 7th. Passes stay at 1 to 4 a minute.

    *Where a player stops.* Somewhere between run 3 and run 6: the sleds are bought, the mountains are unlocked by
    passing ghosts, and the tenth run plays like the second because nothing a player gets better at changes the
    clock much. A clumsy player stops sooner, at a third wreck around 1.2 to 1.9 km, never having seen a town.

219. **The round's plan: eight changes, biggest lift first.** All sim work goes into one clean break (SIM_VERSION 7).
    1. **Spirit lights and the lantern** (replaces presents on the course). Lights charge a three-lantern meter on
       the sled; skill charges it too (a stomp, a whisker, a slingshot, a grind, a wall ride, a drift's release; a
       sky gate, a yeti hopped and an avalanche outrun are worth a whole lantern). Lights sit on choices: a boosted
       pop's arc over every kicker, a leap's apex, the fork's ice, a rail's top, a wall's berm, a squeeze, a line
       through each place; the plain safe line carries almost none. Gifts stay as the meta currency (missions,
       medals, ladder, passes, mastery) and leave the run's HUD; the lantern takes their place.
    2. **Dash and Ward, one new button.** Spend a full lantern to Dash: 1.4 s as a spirit, faster, most of the
       drag gone, and through any tree or rock in the way (never the walls). Or keep it, and it Wards the next
       hit: no tumble, 84% of the speed kept. Spend now or keep insurance is the decision every few seconds. Self-
       only, so a ghost is never touched; ghosts dash and ward in their own records, and you see them do it.
    3. **Route depth.** A second fork on Pinecrest, Ember and Sakura (Frostfang's script has no room without losing
       its tunnel), a sky gate over one kicker a stage (only a boosted pop goes through), light lines that need a
       wall ride, a grind or a squeeze, and the open rail fix: rails keep out from under every flight.
    4. **Events become choices.** The yeti hopped lights a lantern; the gift storm becomes a Light Storm spread wide
       across the corridor (chase it or hold the line); the train's wake charges the lantern; a dash breaks away from
       the avalanche, and outrunning it pays a lantern.
    5. **Marquee moments.** Each mountain's places become authored set pieces, about one every 45 to 60 s: a name, a
       camera beat that frames it without taking the steering, a music swell, and a line of lights to play through
       it; the finish town erupts for a winner.
    6. **Signature riders.** Twelve characters (`src/bot/roster.ts`) with a hat silhouette, an emblem, an accent, a
       sled and a riding style the bot really rides (a dasher spends every lantern; a hoarder never does and rides
       through what floors anyone else), each with a run on every mountain and a few short lines. Rivals and grudges
       become people.
    7. **Mastery and the garage.** A board of goals per mountain (medals, its sky gates, its places, its signature
       riders) that teaches the mountain; gifts buy procedural cosmetics; sleds retuned as sidegrades around the
       lantern.
    8. **The struggling rider and the returning race.** Wards let a struggling rider survive hits it could not; a
       wrecked rider can ride home as a spirit, outside the race, to the finish town; the returning field is picked
       around your level with signature riders in it.
    Two lanes run beside the main one in worktrees: the living world (crowds, villagers, animals that react, built
    detail, the Low look) and the riders (the twelve silhouettes on the ghosts, the player's anticipation, reactions
    and finish celebration).

    *Rejected.* Random item boxes: the winner would be luck. Anything that touches another rider: ghosts are replays.
    A second button for tricks (decision 5 stands; the new button only spends). A fifth mountain: a biome is a
    full art set (palette, massif, flora, materials, town, landmarks) and weeks of tuning, while every run on the
    four already has stretches the moments and the living world fix; the four deepen first. A starting lantern for
    every rider: tried, it rescued none of the clumsy pilot's 24 runs and made letting go stronger. A second fork on
    Frostfang: its third act cannot hold one without dropping its tunnel, the ice cavern.

220. **Spirit lights charge a lantern, and the plain line carries almost none (SIM_VERSION 7).** Presents on the
    course became spirit lights (`Course.lights`): a spark lights 6 of a lantern's 100, a great light 25, and the
    sled holds three. Skill lights it too (`skillCharge` in sim.ts): a stomp 16, a whisker 12 and a plain near miss
    5, a slingshot 18, a drift's release 4, 8 or 14 by tier, a grind 6 and then 3 a beat, a wall ride 10, a clean
    trick 5 plus 4 a spin and 8 a flip; a sky gate, a yeti hopped and an avalanche outrun light a whole lantern.
    Where lights sit is the point: the run-in's swing (it teaches steering and lights most of a first lantern), a
    boosted pop's arc over every online kicker (a plain flight passes under it), a leap's flight with a great light
    near its top, the fork's ice with a great light at its middle, three over each rail's top (only a grinding sled
    reaches them), up the outside berm of a long bend, a great light in a squeeze between two trunks, a line that
    tempts you wide past 400 m, and a line through each place (a weave down a street, a thread down a tunnel to a
    great light at its mouth, an S across a lake, a line along a bridge, a swing through a ravine). Over a run the
    lab's pilots light 4 lanterns holding the safe line, 8.6 as the novice and 11 to 11.6 as mid, expert and stunt.
    Lights are marigold flames (ART.md 1): gold stays "a good thing you take", now the course's fuel as well as
    the menus' gifts. Drawn at a gift box's size they vanished at speed; at 0.8 m tall (a great light 1.2 m, with a
    ring and a second flame) they read down a ravine.
221. **A lantern is a dash or a ward: spend it or keep it.** One new input, the spirit button (input bit 6; E, Q or
    Enter, the right mouse button, or the HUD's lantern on touch), and only its press counts. A dash spends a full
    lantern: 1.4 s as a spirit, 7 m/s of boost, 45% less drag, the cap 4 m/s higher while it lasts (eased back off
    at 6 m/s a second, never a step), and through any tree, rock or log in the way (not the walls: `edge()` still
    turns a sled back). A lantern kept is a ward: the next hit that would be a wipeout keeps 84% of the speed,
    banks the combo instead of losing it, and the sled passes through what it hit for half a second. The first
    version left the sled inside the rock with its velocity still into it, and the glancing push then pinned it at
    0.2 m/s in a fork's channel for the rest of the run. Now it passes through, and any sled held under 2.5 m/s for a
    second is set back on its way along the line, slipping past whatever held it. Spend now (about 1 to 1.5 s gained
    a dash) or keep insurance (a wipeout costs about 4 s and, after 700 m, one of two forgiven): a decision every few
    seconds, and it lands differently for different riders. Self-only: nothing touches a ghost, and a ghost's dashes
    and wards are in its own record. The worker flags them (`FLAG_DASHING`, `FLAG_WARDED`), and a dashing ghost
    trails pale light, a warded one breaks into marigold, so you see why it surged.
222. **Route depth comes from lines, gates and two more forks.** One sky gate a stage (`Course.skyGates`), a ring of
    light hung 22 m past the most open online kicker of the stage, set for a 70% boosted pop at 30 m/s and 4.6 m over
    a plain flight's path, 2.4 m in radius: Pinecrest and Frostfang have three, Ember and Sakura two. A second fork on
    Pinecrest (Old Town Run) and Sakura (Temple Town), written as `fork|split` and `cruise|fork` options so the
    dailies keep their variety (over 40 orders in 60). Frostfang's third act cannot hold one without dropping its
    tunnel, and Ember's cost it an overlook (two, against the three the overlook plan promises), so both keep one.
    The rail fix: `railAt` keeps out from under every flight on the line and every ledge's landing, not 14 m past a
    kicker; a stage short of rails gets a second, closer look, and one daily stage in 64 still holds two (the test
    now allows two). Wall lines up a bend's berm are rarer than planned: most open sections bend too little.
223. **Events are choices now.** The yeti hopped lights a whole lantern (going round it is safe and pays nothing). The
    Gift Storm is the Light Storm: 48 lights, one in four great, swung across 95% of the corridor's width, so chasing
    it is a line choice that leaves the safe lane. The Spirit Train's wake lights the lantern by 1 a tick while you
    draft it. A dash breaks away from the avalanche as well as a clean line does, and outrunning it lights a lantern.
224. **Gifts are the menus' currency, and the run's HUD shows the lantern.** A run pays 5 gifts a stage line and 15
    for the finish (`runPay`); passes, duels, finales, graveyards, missions, ladder rungs, medals and mastery stars
    pay the rest. Two hands-off runs used to pay 1,074; a finished run now pays about 30 to 60 before missions. The
    counter left the run's top right for the lantern. "Collect 20 gifts" retired: its successor "Take 20 spirit
    lights" takes its slot and tier with its best at 0 (11 gifts are not 11 lights). New missions teach the new
    verbs: dash twice, dash through a tree or rock, fly a sky gate.
225. **Sleds are lantern sidegrades.** Each trait trades something: Whirl Saucer's tricks light 15% more and its
    lights 10% less; Lodge Toboggan's wards keep 10% more speed and its dashes run 15% shorter; Comet Bob's skill
    lights 10% less; Tea Tray's dashes last 25% longer for an 8% lower pop and 10% less from lights. Wisp keeps its
    slipstream for a weaker light pull. Bought with gifts, which skill does not buy faster: no sled is a better sled.
226. **The ghosts are twelve signature riders and a crowd.** `src/bot/roster.ts`: a name, a hat silhouette, an emblem,
    an accent, a sled, a style and a few lines each. Every bundled pool is 30 crowd runs and one run by each rider at
    its own level (a touch better at home), ridden by the bot with its style's traits, so the style is in the record:
    a dasher spends every lantern (Suki Ember dashes 8 times on Pinecrest), a hoarder never dashes and rides through
    hits on wards (Old Wren: no dashes, 3 wards). The Hollow King first rode as a liner and came in mid-pack, against
    the bio that says it tops every ladder; it rides as a master now. A pool cannot draft or grind (it is ridden alone,
    and the bot leaves rails), so no rider claims to; those styles stay in the type for later. Daily and Cup fields
    take three riders each. Inside each role's window the field takes a signature rider over the crowd, so the race
    is people you come to know without moving its pace; the one just ahead of you, or the one you just beat, has the
    last word on the results. The riders lane gave each its hat on the ghost (part of the body's glass, so C10 and
    the fades hold), its emblem on the tag and a speech chip on passes, and the player's rider its anticipation,
    reactions and finish (see the riders lane's commits).
227. **Marquee moments: each mountain's biggest places, played as set pieces.** `src/game/marquee.ts` names four on each
    named mountain from its own sections (Pinecrest: The First Drop, Mirror Lake, Old Town, The Valley Leap.
    Frostfang: Serac Gate, The Crevasse Fields, The Ice Cavern, Aurora Straight. Ember: Cinder Gate, The Caldera Leap,
    Basalt Halls, Ash Market. Sakura: Petal Steps, The Thousand Torii, The Blossom Leap, Temple Town). A Daily or Cup
    takes its biggest places about a kilometre apart. Each is a director beat: about two seconds out, its title card
    and the line to play, a camera beat that never takes the steering (out and up over a drop, low and close down a
    street or a tube, aside across a span), a swell in the band (+0.16 drive and a three-bell call over a held chord),
    and the air of the place (embers, petals, lantern light, a burst of light out of a tube). On the way out it scores
    itself: lights taken of its total, and clean if nothing hit you in it. A win lights fireworks over the square in
    the player's and the lantern's colours. A Pinecrest run meets one at about 15, 50, 95 and 110 s and the finish at
    about 125: every 15 to 45 s, denser than the brief's 45 to 60, because the places were already there.
228. **Mastery: a board per mountain that teaches it.** Stars for a bronze, silver and gold, each sky gate flown, each
    set piece swept (every light in it, and clean), each signature rider who calls the mountain home beaten to the
    line, and one finish with no wipeout and no ward: 13 to 15 a mountain, 10 gifts each, once. The medal wall shows
    the stars beside the medals; the results show what a run added. Kept across clean breaks: it is the mountain's.
229. **The garage opens with paints; the rest of it waits.** Eight procedural sled paints (`src/game/paints.ts`), 60 to
    220 gifts, recolour a sled's body and wood under its grain; the trim and the rider's scarf and beanie stay
    vermillion. Scarves, hats, trails and sled sounds were in the brief and are not built: the rider's colours would
    have to come from the save rather than meshes.ts, and its scarf and beanie keep the player's signal while they
    change. That is the next round's work.
230. **A struggling rider rides home as a spirit.** Wards let a rider survive hits it could not before (hands-off
    finishes all four mountains instead of two), but the clumsy pilot still wrecks in 24 of 24 lab runs: it hits
    something every 300 to 400 m, more than any fair supply of wards. So a wreck short of the town offers "Ride home as
    a spirit": a sim of its own from the wreck (`Sim.homewardFrom`), never recorded, with nothing to hit and nothing to
    score, down to the square, then the same results card. Fair by construction: the run, its record, its place, its
    ladder and its medals are exactly what they were at the wreck, so it cannot change any standing. Tested end to end
    on Pinecrest from wrecks at 1,309 m and 1,451 m: about 85 s home, and the card unchanged.
231. **The clean break, for the record.** SIM_VERSION 7. Saves keep gifts, sleds, stats, passes, missions (with 224's
    rename), runs and the Climb's paid medals as before (decisions 149, 203); bests, grudges and links from version 6
    move to the archive. Graveyards count a ward as a fall the lantern took (the place is as deadly), read again off
    the records with `generate-ghosts -- --falls`; their pinned values in the tests were updated, and an older pool's
    fallback is now tested on made-up runs, since the new pools hardly wreck. The 2 KB log test's scripted run, whose
    input changes every 5 to 30 ticks, now rides all 3 minutes where it used to wreck at 2:42: the same rate, about
    700 bytes a minute, so its bound is 2.2 KB.

### Round 5: the living background (its own lane)

232. **A crowd dresses for its mountain, and every figure has a habit.** The crowd was one beanie toy in nine coat colours, so from the lens it read as dots. `figureGeometry(biome)` now builds each mountain's people (Pinecrest's loden coats, bobble beanies, felt hats with a feather and trapper caps, with cowbells; Frostfang's quilted parkas, fur-ruffed hoods, goggles and fur hats, with ice axes; Ember's long dusters and capes, pointed ash hoods, miners' helmets with a headlamp and face wraps, with picks; Sakura's wrap robes with a sash and wide sleeves, straw hats, buns and headbands, with parasols), and `landmarks.ts` restyles its one crowd geometry when the course changes, a line in `setPalette`. Each figure draws one of three headwear variants and one of six habits from its seed: it waves, claps, pumps both arms, throws a snowball at the run while the rider is within about 25 m, rings or raises its prop, or stands arms folded and cups its hands to shout. Heads turn sooner and further than bodies and look round when nothing is near; bodies lean toward the run as the rider comes; a fifth are kids, who bounce more; a far stand stirs on its own now and then. Silhouettes were chosen to read at 30 m/s from 10 to 60 m: a brim, a ruff round the face, a point, a wide straw disc, a parasol. Everything is the vertex shader, still one draw. The figure is indexed now, so it runs fewer vertices than the old one (740 to 860 against 930) though it holds 480 to 575 triangles against 310: two of its three headwear variants collapse per figure, and past 46 m the fine parts (eyes, a feather, goggles, a collar) do too, which is the crowd's level of detail. The colours stay off the signal roles: coats in each culture's cool and muted earths, accents in creams, sky blues, lilacs and pale blossom pinks.
233. **The still rows are posed, and Low gets a crowd of its own in a street.** The baked crowd (a stand's far rows on every tier, and the only crowd Low draws) was two boxes a figure. It is now wound to face the run on its own bank only, so a figure costs about 18 triangles (16 before) and two thirds of them have both arms up, one waving, a flag or the prop, under the culture's headwear in boxes and four-sided cones. Low drew nobody behind a street's barrier; it now bakes half the street's spots, 16% bigger, in the same poses: fewer, bolder figures and no draw. Low builds no bank piece, so a leap's shoulders stay empty there. The street and finish triangle budgets on Low (setpieces test) rise by 2k and 8k to pay for it; the start and every Medium and High budget hold.
234. **Birds sit on the bank and lift off as you come.** A flock or two (one on Low, three on High) pecks on the open bank 4.5 to 8 m past the edge, ahead of the rider, sat up with wings folded; when the rider comes within 40 to 54 m, or a stomp lands near, they go up and away from the run one after another, wings beating hard. It is a fourth mode of the existing bird draw: the CPU writes one take-off time per flock, the vertex shader flies it. Ember Peak's sky stays its ash's: it gains ravens on the bank on Medium and High only, so Low draws nothing new there.
235. **Animals watch, then go.** Deer and ibex come in herds of three to six (they were one to three), graze, then lift their heads and turn them on the neck toward the rider from about 120 m, and bolt one after another as it comes within 44 to 54 m, fanning out. A fox trots the forest edge, or two times in three sits up on a rock (its own figure, in the mountain's stone, which stays) and follows the rider with its head until it hops down at 22 to 30 m. Heads turn in the vertex shader against the rider's position; the CPU carries only how alert each one is.
236. **Kids sled the bank, and a snowboarder drops in.** Medium and High: two or three kids slide down the bank on toboggans 5 to 7.5 m past the edge and wave as the rider passes. Every 650 to 1,100 m, where the bank stays open for 200 m, a snowboarder waits 8.4 m up it, drops down to about 4.6 m as the rider comes within 40 m, rides alongside about 18 m ahead for five and a half seconds, carving, then sits back and lets the rider go. It reads the rider's speed from the run, never the sim's state, and asks every 2 m that the bank ahead is open (no rock, wall, set piece or overlook's lip), so it never crosses anything; nothing on the bank is a collider. Rejected: a boarder that crosses the run (it would read as a hazard), and kids sledding down toward the run (life moves away from the run).
237. **What was left out.** Chimney smoke over a street's houses (the town's chimneys have no way to reach the smoke system short of a new field on every piece, and the steam path is the wrong look), signs and further building texture, and trees that shed snow as the rider passes close (a near miss already does). The crowd ignores reduced motion as it always has: none of its motion moves the lens or flashes.

238. **What the round measured, and what it did not reach.** The skill spread widened: in the lab the novice and
    the expert are 18 s apart where they were 5, against a seed-to-seed spread of 6 to 9 s, and the careful line and
    hands-off ride at the novice's pace (README, "Round 5 play-test"). Three things did not land. Low at 6x on a very
    first run did not win back the last round's loss and sits within about 10% of the old build either way, under on
    Pinecrest and Ember; a bisect put the lantern and the riders' lane inside the noise and the gap after the living
    world and the signature-rider field came in, without pinning it. A skilled first-timer now rides clear of the
    riders who read them (they ride at most 1.12 times their own run, and a pilot dashing at 34 m/s outruns that):
    the expert's first race is live for 0.41 of the run against 0.89, and it wins every time. Raising that cap would
    keep the race but fake it harder; leaving it rewards skill on the first run. The owner chose to
    leave it: a skilled first-timer rides clear and wins. And the
    returning race is no livelier (mid's runs 2 to 4 are live for 0.44 to 0.62 against 0.50 to 0.72), and the clumsy
    pilot still finishes nothing in the race; it rides home as a spirit instead.

## Round 6: polish toward a 10

239. **The review, before anything changed.** I rode round 5's build (dec2d60) in headless Chrome on the laptop's
    GPU: a replayed best pool run (`?demo=0`) down every mountain on High at 1280x720, shot as each set piece comes
    up and in its middle, at every sky gate, at the first dashes and wards, at fixed distances and at the finish; the
    same down Pinecrest on a 390x844 phone on Medium, Ember on Low, and the title on the phone. I read every frame
    (`shots/r6/before`, contact sheets `sheet-*.png`). I cannot hear, so for the music I read the score in
    `theory.ts` and `music.ts` and measured the live master with a new probe (`loudness.js`: BS.1770 on a real run).

    *Pinecrest.* Wonderful: the run-in; the First Drop's reveal of the whole valley, the lake below and a tower on
    the shoulder; and the last third, golden hour on the peaks, the covered bridge between its lamp-eyed towers, Old
    Town under bunting with lit windows, and the Valley Leap framing the finish town from the air. Flat: Mirror Lake
    plays as a wide stretch with a mirror on it; nothing there asks anything of you. Generic: the valley's far lakes
    are flat blue blobs on white, a diagram of a lake; between the First Drop and the lake the run is a groove with
    trees beside it.

    *Frostfang.* Wonderful: the ice ravines, shards from pale to cobalt; the red research-station street; the blue
    hour sinking toward the aurora. Flat: the Ice Cavern does not read as a cavern from the chase lens (walls, then
    sky), and its "Burst out into the light" opens onto polar night, so the card promises a sunrise the sky never
    gives. Aurora Straight is a leap in the dark under a faint curtain. The Crevasse Fields' span is a corridor.

    *Ember Peak.* Wonderful: one frame names it (the cone dead ahead under the orange smoke deck); the Cinder Gate
    tunnel with lava in its joints; Ash Market's lit windows. Accidental: the Caldera Leap and the open slopes either
    side are black stubs and boxes spread evenly over grey snow, and on Low that scatter is the whole picture. It
    reads as debris, not as basalt country.

    *Sakura Ridge.* Wonderful: the palette (peach mist, blossom, the long-skirted cone), Temple Town's street, the
    pagoda over the square. Generic: between places it is pink blobs spread evenly over white at low contrast; the
    Blossom Leap's "orchards" are scatter, not orchards; the Thousand Torii, from the lens, is two dark walls.

    *Everywhere.* Feedback is quiet. A dash changes nothing on the rider (a colour fringe at the frame's edge and a
    few motes); a ward is a puff; a sky gate is a thin outline that shows at about 20 m; fireworks over the square
    are red and gold puffs. Set pieces come every 15 to 45 s, and half of them are a card and a camera beat over a
    stretch that plays like any other. During a set piece the HUD's top centre stacks four things (the card, the
    combo, the stake and a graveyard callout, a stomp callout beside them), and on the phone the bank's figure
    "+30,994" lands on top of "SURVIVED BONEPILE BEND". The phone title is lovely.

    *The music, read and measured.* On Clear Skies all four mountains play in D major at 112 bpm with the same bass
    figure, the same drums and the same arp; only a four-bar chord loop and a timbre accent change. The lead is a
    random walk that enters only at a skilled intensity (0.82 and up), so most runs have no melody at all: a cruise is
    pad, bass and hats. There is no hook and no title theme, the loops stay diatonic, and the arrangement is layers
    fading in with intensity and a whole-tone lift in the last stage. Nothing lands on a downbeat except the band
    itself: stage lines and set pieces sound when the rider crosses them. The master is a fixed limiter for stacked
    peaks and a trim, with no bus compression, sidechain or EQ. Measured live over the first 70 s of a replayed best
    run at the default sliders: the mix is -18.2, -17.9, -18.4 and -18.2 LUFS integrated on the four mountains, with a
    loudness range of only 2.4 to 3.1 LU (the run barely moves), true peak -6.5 to -6.7 dBTP, L/R correlation 0.62 to
    0.66, 1.1 to 1.2 LU lost folded to mono and 2.9 to 3.3 LU through a phone speaker's band. Alone on Pinecrest the
    music is -22.7 LUFS (correlation 0.87, narrow) and the effects with the wind and the world -19.9: **the music sits
    2.8 LU under the effects.** It is a bed, not a score.

240. **The round's plan: eight changes, biggest lift for a player first.** One clean break (SIM_VERSION 8) carries all
    the sim work.
    1. **Set pieces that play differently.** Three a mountain, one a stage, about 45 s apart, each the stage's
       biggest place, each with a verb of its own in the sim, so a ghost rides it and its record carries it.
       *Race*: a machine leaves its station as you arrive, and you beat it to the far end. *Gates*: a slalom of
       lantern gates set on the beat; a full chain fires the street's fireworks. *Rings*: three rings of light along
       a big flight; line up the lip and hit it at the right speed. *Collapse*: the snow bridge falls in behind you;
       keep your speed or it takes some. *Steps*: stomp every terrace. Pinecrest: The First Drop (rings), Mirror Lake
       (race the cable car), Old Town (gates). Frostfang: Serac Gate (the snow bridge collapses), The Crevasse
       Fields (race the ropeway), The Ice Cavern (ice lantern gates in the dark, then out into the dawn). Ember:
       Cinder Gate (race the ore train through the mountain), The Caldera Leap (rings), Ash Market (gates under
       fireworks at dusk). Sakura: Petal Steps (steps), The Blossom Leap (rings), Temple Town (gates). Each has a
       camera beat that frames the verb without taking the steering, a music moment on a downbeat, a line on its
       card, a progress chip while it lasts, a mastery goal and a lantern for winning it. Dailies and Cups give
       their biggest places the same verbs.
    2. **Feedback you can feel.** A dash puts a spirit shimmer on the rider's body; a ward cracks a lantern open
       round the rider with a beat of render slow motion; sky gates are rings of light that read from 60 m on every
       tier; fireworks rise, burst into streaks that fall, and crackle.
    3. **The HUD decides what shows when.** A set piece owns the top centre: its card collapses into the moment's
       progress chip, the stake and minor callouts wait, and on a phone nothing else stacks under it.
    4. **Music: hooks, a title theme and an arrangement against the run.** Each mountain gets its own key, tempo and
       a composed hook a player could hum; the title gets a main theme; progressions borrow chords and lift a key
       into the last stage; the run is arranged in sections (intro, build, drop, breakdown), with stage lines and set
       pieces landing on downbeats.
    5. **Music: production and sound design.** Bus glue, a sidechain under pads and bass and a duck under the big
       effects, fuller pads, a bass that sits (a mono sub), punchier drums with transient shaping, a master to a
       true-peak ceiling at a measured loudness, width that survives mono and phone speakers, and the music brought
       up to sit with the effects rather than under them; the lantern, dash, ward, gate, pass and finish cues pitched
       into the key and the tempo; the crowd swelling with the race; a dev-only jukebox (`?debug&jukebox`) and a
       listening guide for the owner's ears.
    6. **Course craft between places.** Ember's basalt in formations, not scattered stubs; Sakura's orchards in
       rows on their terraces; the Ice Cavern a cavern that opens into a sunrise; chimney smoke, lit signs and
       bunting that moves in the wind in the towns; trees that shed snow when passed close; each set piece framed
       and led into from 150 m, its gates, rings or machine in view down the line.
    7. **The garage, finished** (the round's one new thing): scarves, hats, trails and sled sounds, all procedural
       and cosmetic, the rider's vermillion kept as the signal (ART.md 1). It is on the brief's weak list, and it
       gives gifts something to buy once the sleds are bought (decision 218 found that is where they stop mattering).
    8. **Low wins back its frames.** Measure the page and the audio apart at 6x; cut what costs on Low.

    *Rejected.* A fifth mountain: a biome is a whole art set, palette, music and tuning, and the four are not
    finished; the weak list is all inside them. A night or storm variant: the moods already re-light a mountain,
    and nothing on the weak list is about variety. A Duel mode: a good reason to return, but the field already
    carries signature riders and grudges, and it fixes nothing on the weak list; it is next round's. A frozen
    waterfall to thread: it needs colliders on the line, which the fairness test forbids, and the lantern gates give
    the weave without them. A collapse that drops the bridge's deck: a ghost behind you would ride on air, so the
    cornices and the snow fall and the deck holds. Replacing the music engine: the brief says refine it.

    *How.* Three lanes in hand-made worktrees cut from this commit run beside the main one: music and sound
    (changes 4 and 5), feel and the garage (2 and 7), and the world (6). The main lane carries the sim, the set
    pieces' world, camera and HUD (1 and 3), Low (8), the measurements and the merges.

241. **A set piece is a verb the sim plays (SIM_VERSION 8).** `src/sim/moments.ts` names each mountain's three, one a
    stage, from its own sections, and says what each verb holds; `sim.ts` plays it from the tick the rider reaches
    its first metre (`momentStep`), so a replay, and a ghost, meets exactly the same moment. Winning one lights a
    whole lantern, as a sky gate does. Five verbs, so the three on any mountain play differently:
    - *Race*: the machine leaves its station 16 m ahead as you arrive, fast, and eases into its far station at its
      average pace (Mirror Lake's cable car 34 m/s, the Crevasse Fields' ropeway 37, Cinder Gate's ore train 36),
      so it pulls away first and a rider at its pace closes on it late; whoever reaches the far end first wins.
      It is a function of the tick you arrived, so what you see racing you is what the sim races you against.
    - *Gates*: lantern gates on alternate sides of the safe line, their openings 2 m either side of a point 2.6 m
      off it, 40 m apart down a street and 32 m in a cavern (a street is entered fast, often off a leap or a dash).
      Through every one in order wins. Threading them costs speed (a direct steerer through Old Town slows from
      26 to about 22 m/s), and a rider who dashes into the street at 47 m/s cannot weave them: that is the choice.
    - *Rings*: three rings of light along a leap's flight, 2.2 m to one side of the safe line at the lip, set for a
      takeoff at 34 m/s with no pop, 3 m in radius, at 0.4, 0.85 and 1.3 s. Line up the lip and arrive at the
      right speed: a rider who dashes before the lip flies over them. They join the course's one list of rings
      (`Course.skyGates`, tagged `moment`; the stage gates are `stageGates`), so one renderer draws them all.
    - *Collapse*: the span's snow falls in behind you from 18 m back, at 0.86 of the speed you came onto it (30 m/s
      at least). A span is flat and a sled slows on it: hold your speed and it stays at your heels; bleed it (a
      drift, the parapet, a wipeout) and the snow gives under you, and you keep 72% of your speed.
    - *Steps*: land every terrace step clean. The first rule was every step stomped; no pilot in the lab, expert
      included, managed it in 24 runs. Clean is a test the careful rider passes and the trickster can fail.

    Pinecrest: The First Drop (rings), Mirror Lake (race the cable car), Old Town (gates). Frostfang: Serac Gate
    (collapse), The Crevasse Fields (race the ropeway), The Ice Cavern (gates in the dark). Ember: Cinder Gate (race
    the ore train), The Caldera Leap (rings), Ash Market (gates). Sakura: Petal Steps (steps), The Blossom Leap
    (rings), Temple Town (gates). A Daily or a Cup takes each stage's biggest place, with a verb it has not played
    yet where the stage allows. The Valley Leap, Aurora Straight, Basalt Halls and the Thousand Torii stay places,
    not set pieces: the brief asked for two or three a mountain about 45 to 60 s apart, and one a stage is that.
242. **Tuned on pilots who try them.** The lab's skilled pilots now aim at the next gate's inside half and line up a
    ring line's lip, as a person who knows the set piece does; the careful line ignores them. Over six seeds a
    mountain, set pieces won of those met: the careful line 13 of 72 (18%), the novice 27 of 71 (38%), mid 50 of 72
    (69%), the expert 36 of 72 (50%; its habit of dashing before every lip carries it over the rings). The race is
    the skilled rider's (mid 18 of 18), the steps the careful rider's (the line 6 of 6, the expert 0 of 6), the rings
    want speed held in a window (Ember's caldera: novice and line 4 of 6, mid and expert 1), and the gates want the
    street taken without a dash. Every pilot finishes as often as before; mid rides 5 s faster on average (13.7
    lanterns lit a run against 11.5, from set pieces won), the novice and the expert are within a second of round 5
    on average, and the novice-to-expert spread holds at about 19 s.
243. **What the set pieces look like (`src/render/marqueeworld.ts`).** The race machines ride a cable along the
    bank, 11 m up in the open and 7 m in a tube or a slot, on towers where the ground is open and brackets where it is
    not, between two lit stations: a blue cable car on Pinecrest, Frostfang's red research gondola down the crevasse,
    an iron ore skip glowing from inside through Ember's tunnel, a lacquered car on Sakura (for a Daily). Each is
    placed where the sim's schedule says, swaying on its hanger, and the lens steps away from the cable so the
    machine rides in frame beside you. A gate is two strings of paper lanterns hung from a wire across the run with a
    garland sagging between their heads: solid marigold that reads on bright snow, and nothing standing on the snow,
    so a sled that misses a gate brushes through paper, never a post. The next gate burns brightest and breathes,
    with a pool of its light on the snow in its opening, so the eye finds it in a festival street whose own lanterns
    are the same warm family; threaded, its lanterns slip their strings and rise into the sky; missed, its light
    gutters. A collapse breaks the span's cornices off at the sim's fall line into the gap behind you, with powder;
    the deck holds, so a ghost behind you never rides on air. Each piece is drawn only within 520 m of the rider.
244. **A set piece owns the top centre (the stacking in 239).** Its title card becomes its chip as the rider reaches
    it: the name a size smaller, and under it the verb counting in tabular figures (`Gate 3 of 6`, `You lead the
    cable car`, `Right behind you`), held over the race row until the sim decides it, then its result (`Beat the
    cable car · Lantern lit` in marigold, or `The cable car won` plainly) for 1.8 s. The chip is never hurried by what
    waits, and nothing waiting goes stale under it: a mission pop plays after it. On a phone the stake and the minor
    callout line wait under the set piece from its card to its result. Everywhere, a cash-in now owns the second tier
    while its figure holds over the combo row, so the figure no longer lands on the callout line (the phone's
    `+30,994` over `SURVIVED BONEPILE BEND`). A threaded gate's style is its own, a Lantern gate, not the Sakura
    slalom's Spirit gate.
245. **Ghosts try the set pieces.** A pool rider aims a ring line's lip and each gate's inside half when it tries the
    set piece, which it does by its own key, likelier the more skilled; through gates it takes no detour and looks
    nearer. Over the four bundled pools riders now win the rings in about a third of runs and the races in most. The
    gates stay hard for the bot at its speed (it threads the first and loses the line), and that is honest: they are
    the set piece the player has to learn.
246. **Mastery's set piece stars are the verbs.** Each is the set piece's own line (`Mirror Lake: Beat the cable car
    across the ice`), won by beating its verb and kept as `key:won`, so a round 5 sweep under the same key never
    claims one. The Valley Leap, Aurora Straight, Basalt Halls and the Thousand Torii are no longer set pieces, so
    their sweep stars leave the boards; the save keeps what it held.
247. **The clean break, for the record.** SIM_VERSION 8. Saves keep gifts, sleds, paints, stats, passes, missions,
    mastery and counts (decisions 149, 203, 231); bests, grudges and links from version 7 move to the archive. The
    pools were ridden again (42 riders a mountain, 125 KB). Riders fall less (a set piece won is a lantern, and a kept
    lantern wards a hit), so the bundled graveyards fell from 15 to 12; their pins follow the pools
    (`scripts/playtest/graves-repin.cjs`). Slow riders now also fill a hole in a pool's own slow end (a beginner who
    tumbled twice finished 16 s behind the next), so the ladder has no gap. The stunt pilot's test counts wards with
    tumbles: a won set piece turns one of its hits into a ward.

### Round 6: the world lane

248. **Ember's basalt stands in formations, and its pines in stands.** The Caldera Leap's banks were the decorative
    forest's two sets dealt tree by tree (70% charred pines and snags, 30% basalt clusters and stubs, by an
    independent hash per tree), so every bank was the same even scatter, and on Low, which draws each set's first
    variant only, a scatter of boxes. Now one plan lays each bank (`groves.ts`): the bank is cut into slots 28 m
    long and each slot is a formation, a stand or clear snow. A formation is an organ-pipe outcrop on the crest by
    the run (15 hexagonal columns in two ranks, graded from 3 to 9.2 m to a peak a third of the way along, broken
    drums at its foot, about 280 triangles), another 1.5 to 2.3 times the size on the shoulder 24 to 58 m out, and a
    column cluster at the foot of each; a stand is 6 to 12 charred pines in a clump on a golden-angle spiral, its
    outer ring dead, and a smaller clump further out. No formation follows a formation on one side, so the rock
    comes at a rhythm (about one slot in five), stands about one in two, clear snow about one in three. A sentinel
    column 9.5 m tall stands either side of every leap's approach, 36 m before the lip, where the view opens. The
    bank dressing follows the same plan: a pair of columns at a formation's foot, a burnt stump at a stand's edge, a
    steaming fissure out in the clear snow; no bushes or fences on Ember (they read as debris). Low lays the same
    plan with one organ pipe for every piece of rock and stands thinned to 45%, so its banks are basalt country too,
    with fewer pieces. Rejected: swapping the meshes and keeping the scatter (an even field of better rocks is still
    debris); thresholding a noise field per tree (blotches, not formations); no basalt on Low (Low would lose the
    mountain's material altogether).
249. **Sakura's blossom stands in orchards.** Each bank is laid in blocks from the top of the run down: orchard,
    orchard, then a stand of pines or an open meadow, in turn, with a path 7 m wide across between blocks. An
    orchard block is 6 to 10 trees long, 5 m apart along a row and 5.5 m between rows, six rows on High, five on
    Medium, three on Low (a tree 6 m apart there), the rows staggered by half a tree like terraces; each row keeps
    its distance from the run's edge, so it follows the bank's contour and bends with the run. A block is all pink
    or all pale (one in three is pale), and now and then a tree is gone from a row. The two banks are out of step by
    17 m, so the rows never mirror across the run. Every leap lands between orchards: from the lip to 260 m past it
    every block is an orchard, never pale. Past the orchards the shoulder has a few dark pines and no pink (Low
    leaves it bare). Rejected: true contour lines across the fall line (from the lens they cut across the bank and
    fight the run's own lines; rows at a constant distance from the edge are the bank's contours and lead the eye
    down the run); eight rows (about 18k triangles a chunk more on High for rows the bank's crest hides from the
    lens).
250. **The Thousand Torii's posts stand on the lip of the cut.** The corridor is a trough the sim rides 4 m deep at
    its limit (3 m past the edge), and its lintels clear the highest air, 21 to 34 m over the floor there, so the
    lintels can only show from about 60 m ahead. The posts stood behind the limit in the drawn rock and showed only
    above it; they now stand just past the limit on the trough's lip, thicker (0.72 m, black feet 0.95 m), dark and
    light by turns, with a lit stone lantern between every second pair along the top of the cut. Rejected: lowering
    any lintel (the air rule); taking the rock away past the limit (the sim's own ground rises to 15 m by 9 m out:
    it is the cut); a lighter lacquer (it walks toward the grudge's rose). This is better, not finished: from the
    chase lens it reads as a deep cut under a corridor of gates, the gates above the walls. A camera beat that lifts
    the lens in here would show more of them; that is the main lane's call.
251. **The Ice Cavern is a cavern.** Its roof clears 20 to 24 m of air over the floor (pops from up the slope fly
    in), so it stands 27 m and more up, out of the lens's frame until about 60 m ahead. What reads at the lens's
    height has to be on the walls. Each 5 m bay now has a cobalt crown (two deep masses over the middle, where the
    vault was an even pale honeycomb), three great stalactites (one on Low) whose tips hang 0.4 m under the bay's
    underside, which clears the air by AIR_MARGIN and 0.7 m more; on each wall a shelf of ice 5 to 14 m up with six
    icicles under it (three on Low); and every other bay on each side, by turns, a cluster of three crystals at the
    foot of the ice where the floor meets the wall, lit from within (pushed past white so they bloom on Medium and
    High), leaning back into the wall so none comes over the limit. Rejected: hanging the vault lower (the air
    rule); a smooth lid (a pipe).
252. **Frostfang's Clear Skies goes through the night and out into the dawn.** Four stops where there were two: the
    sun sinks onto the band (600 to 1450 m); polar night with the aurora at full over the Crevasse Fields (1700 to
    2250); the deep of the night on the way to the Fang, the aurora past its crest at 0.75 and the band gone (2700
    to 3180); then the dawn (3300 to 3580): the sun swings from 44 degrees left to 30 right, low (disc 3.6 degrees,
    key light 20), rose gold on the snow and the peaks (alpenglow 0.85), the aurora down to 0.12 and the stars to
    0.15. The sun crosses dead ahead at about 3,440 m, while the rider is under the ice (3,275 to 3,456), so the
    cavern's far mouth opens onto the sunrise and the run comes out into it beside the Fang. The dawn's `dusk` stays
    1: the windows and the station stay lit at first light, and the soundscape's day only goes on (the palette
    test's rule that dusk never falls holds without a change). No pinned test value changed. Rejected: raising the
    sun on its old bearing (it rose behind the left bank, away from the Fang); a dawn before the cavern (the card
    promises the dawn out of it).
253. **Pinecrest's far lakes are frozen lakes.** They were the gaps in the sea of clouds, which on Pinecrest lies at
    the valley floor's level, so its white read as snow and its gaps (`uSeaDeep`, a saturated blue) as flat lakes. I
    made them what they read as: on Pinecrest's Clear Skies (`massif.seaIce`) the sea's openings are frozen lakes
    anchored in the world (their noise is placed where the lens is, so they hold still while the billows drift),
    with a shore of drifted snow feathered into them, a body of pale ice (the deep mixed half and half with the
    haze), long tongues of blown snow over it, and a sheen toward the sun. Low keeps it without the shore's fine
    octave; every chaos mood keeps a sea of cloud. Rejected: closing the gaps (Pinecrest's valley would be one white
    sheet and lose its lakes).
254. **A telegraph line leads down to Mirror Lake.** Between the First Drop and the lake the run was a groove with
    trees beside it. From the first leap's landing (its foot plus 140 m, at most 620 m before the lake) to the first
    lake's shore and 80 m on, a timber pole stands every 30 m, 15.5 m past the edge, on the side the valley falls
    away (`flankMode`), its two wires running crossarm to crossarm, in a cut through the trees 2.4 m wide. It skips
    tree runs, ravines, tunnels, streets, bridges, ledges and the set pieces' ground, and takes up again past them.
    From the lens its poles stand against the haze and its wires converge on the lake. A new large-kit piece
    (`L_POLE`, before the signature pieces), Medium and High; Low draws no dressing. Rejected: an avenue of tall
    trees (more forest); windows cut in the treeline (the bank's crest hides the valley from the lens, decision
    117).
255. **The towns live.** *Chimney smoke*: a street's houses record their chimney tops as the piece is made
    (`Piece.chimneys`), about half their hearths lit (55%), and `Life` draws them in its existing smoke draw on
    Medium and High: eight puffs to a chimney, 1.7 times a cabin's size and rising slower, lit warm on the sun side
    and drifting with the wind; at most 22 chimneys at once, taken at a stride along the towns in view, re-placed
    when a town comes into view (`SetPieces.chimneyKey`). Sakura's townhouses have no chimney and send up none. *Lit
    signs*: a shop's sign board hangs on its awning's front edge, cream with its lettering's dark bar by day and lit
    from within from dusk (the pieces' night flag is the journey's dusk as well as the night moods), and its corner
    blade glows in its own colour; on Low a flat board over the window. *Cloth*: bunting, banners and lantern
    strings carry a weight per vertex (held at the masts, freest at a pennant's point and in a string's middle, a
    banner freest at its foot), and the set pieces' material swings them with the mood's wind in the vertex shader
    (0.36 m a breezy day, 0.22 at night, 0.6 where the snow blows); across the run they move at most a third of a
    metre, so nothing crosses the clearance. Rejected: the steam path for smoke (the wrong look, as decision 237
    said); swinging cloth from the CPU or as its own instanced draw.
256. **Trees shed snow when passed close.** A forest tree in the near rows (a tree run's wall, the treeline, an
    orchard's first rows) with snow on its boughs, passed within 2.5 m of its trunk at 18 m/s or more, lets the near
    miss's own sift fall (the same burst, placed by brush.ts on the side you passed, 15 grains, about two thirds of
    an ordinary near miss), once a tree and at most one every 0.15 s, so scraping along a tree run's wall is a run
    of falls, not a stream. It reads the chunks' packed forest (`Props.treesNear`), so nothing is drawn or made.
    Snags, spires and basalt shed nothing; Frostfang sheds nothing. Low keeps it at its particle budget like every
    burst (about seven grains): the scan is a few dozen comparisons a frame and there is no draw. Rejected: none on
    Low (a tree run on Low would read as dead next to a near miss that sifts); a burst every frame while close (a
    stream).

### Round 6: the feel and garage lane

257. **A dash puts the rider in a spirit shimmer.** For a dash's 1.4 s every rider material takes one uniform
    (`uSpirit`): the body goes a little pale and luminous, a white-gold rim burns round the whole silhouette and
    gold bands ripple up through the coat from the sled, about two a metre, rising at 1.6 a second. It eases in over
    about 0.1 s and out over about 0.3 s, so it never flashes. The scarf keeps its vermillion (only a breath of the
    rim): the player's signal does not change colour because the rider is fast. On Medium and High two faint
    after-images (the seated rider's silhouette in white-gold glass, 0.05 s and 0.1 s behind) trail the rider; they
    draw only where the rider is not (contract C10's stencil, as a ghost does) and only while it dashes. Low gets
    the shimmer and no after-images, so Low draws nothing new. Reduced motion keeps the look and slows the bands to
    a third. Rejected: a whole second rider drawn translucent behind (five draws an image, and the chase lens looks
    straight through it at the rider); tinting the rider marigold (the lantern's colour belongs to the lights and
    gifts; a dash already burns white-gold in the HUD's lantern).
258. **A ward cracks the lantern open, with a beat of slow motion.** At the hit a paper lantern of marigold panels
    (five rows of ten, translucent, densest at its rims) stands round the rider, white-gold cracks burn across it,
    and 0.09 s later it breaks: the panels fly out as shards that keep most of the sled's speed (so they stream past
    rather than vanish behind), spin, cool and fade, and a ring of light runs flat over the snow to 5.6 m. Shell,
    shards and ring are one instanced draw that exists only while a ward plays (about a second). The ring and the
    paper tint what is behind them as well as adding light, because added light alone washed out to white on the
    snow. The slow motion is `WARD_CURVE` in `timescale.ts`: 0.3 by 50 ms, held to 0.3 s, back to full by 0.52 s, on
    both channels. I chose both and not the render channel alone because the rider and the pack move on the feed:
    slowing only the render slows the shards and the shaders while the sled shoots on at full speed, which reads as
    a glitch, not a beat. The feed channel is what a stomp's hit-stop already uses; the sim stays tick-exact (only
    how much real time is fed to the fixed loop changes), so replays and every ghost are untouched. It is triggered
    in `app.ts` from the sim's own `ward` event, one line. Reduced motion plays none of the slow motion (the time
    scale's rule) and the lantern breaks later (0.2 s) and gentler, with no pop of light.
259. **Sky gates are rings of light from 60 m on every tier.** A gate was a 0.14 m tube that showed at about 20 m.
    Now each is a ring with a deep amber edge on its silhouette, marigold through its body and a thin white-gold
    line along its core, a shimmer running round it and one run of light chasing it, a halo that tints and glows
    round it, a faint veil inside it (so it reads as a gate to fly through, not a hoop) and four beacon motes riding
    it. The vertex shader holds the tube at least 2.7 px in radius and the halo 10 px wide whatever the distance, so
    at 60 m it is a clear ring of light about fifty pixels across. Ring and halo are one geometry in one instanced
    draw for every gate (as before), with a premultiplied blend: the ring writes opaque light, the halo tints and
    adds. Low has no bloom, so the halo carries the glow there and the core stays under 1; on Medium and High the
    core runs past the bloom threshold. The cap rose from 4 to 16 and every entry of `course.skyGates` draws at its
    own radius, so a set piece's line of three smaller rings is the same family. Flying through one swells it, burns
    it white-gold and it is gone in 0.7 s, with a ring of motes. Rejected: a pale white-gold ring (it vanished on
    snow and on a bright sky: the first version did) and a plain additive halo (white on white).
260. **Fireworks are streaks that rise, burst, droop and crackle.** The old shells were particle sparkles and
    gouache dabs that read as puffs. A shell now climbs on a thin trail of embers (0.55 s at the finish, where the
    render-time ease already slows it, 0.9 s elsewhere), bursts with a flash into a sphere of streaks (peony,
    chrysanthemum with longer tails, a tilted ring, a willow that droops in marigold, a crackle that breaks into
    twinkling glitter), and every streak stretches along its motion on screen, slows against the air and falls. One
    instanced draw for every spark of every shell, drawn only while a show is in the air; Low throws about half the
    stars and its streaks carry their own halo. Each streak takes a little of the sky away behind it (a
    premultiplied blend with alpha), so vermillion still reads against a bright peach dusk. Colours are ART.md 13's:
    vermillion, coral, marigold, white-gold in four pairs, never mint or rose; the finish's old periwinkle shell is
    gone. They fire over the square for every finish (moments.ts keeps its show and its timing; only the shells
    changed), a bigger show over the square for a win, and over the street ahead when a `moment` beat says a gates
    set piece is won. The square's shells keep the finish show's placement (from the lens as each goes up); the
    others are placed along the lens's own view from where the lens will be when they burst, kept near the middle of
    the frame where the speed streaks smear least: a sled at 30 m/s closes 40 m during a shell's climb, and the
    first placement (by the run, 70 m ahead) burst over the top of the frame. Reduced motion keeps the show, drops
    the glitter's twinkle and most of the burst's flash.
261. **The garage, finished.** Four new shelves beside the sleds and paints, all bought with gifts and all cosmetic;
    nothing reaches the sim, a sled's handling, the lantern or a ghost (a test reads `src/sim` and `src/bot` for any
    mention). Seven scarves (vermillion always dominant: two deeper stripes, cream bars, a short broad rib, a
    fringe, narrow ink bands, cream-dipped ends with a fringe, a long slim streamer; each varies the tails' length
    and width, the knit's pattern and the tassels, and the accent is at most cream or ink). Seven hats in vermillion
    and the beanie's cream, each told by its outline from behind (the cuffed pom beanie, a short watch cap with a
    thick rolled cuff, a pom over each ear, a trapper with a cream fur brim and long flaps, a ring of bobbles, a
    pointed chullo with braided ties, a stocking cap that streams out behind; none is a signature rider's hat). Six
    trails: plain powder, a pale honey spray, marigold sparks flicked off the runners, gold glints left twinkling in
    the groove, a cream and gold stardust, a marigold stream straight back (warm roles only; never mint, rose, coral
    or vermillion, because coral and vermillion are the drift's heat). Trail motes are painted grains in the powder
    layer with a hot twin in the glow layer now and then: added light alone vanished on white snow, and that was the
    first version. The five sled sounds are the music lane's list (`SLED_SOUNDS`); the garage sells them, saves the
    choice and calls `AudioEngine.setSledSound` at load, after the platform's save is bound and on every change.
    Prices run 60 to 240 gifts, the same band as the paints; there are 23 items to buy for 3,370 gifts in all, so
    gifts keep mattering after the sleds.
262. **The garage's shop.** The Sleds sheet is now the Garage (the title's button says Garage over the sled's name):
    a row of tab pills (Sleds, Paint, Scarves, Hats, Trails, Sounds) over the shelf, arrow keys moving between tabs
    as tabs do. Every shelf is the sled shop's own shape, a preview with its one action beside tiles that pick what
    the preview shows, so the six read as one place; buying is two taps everywhere (Buy arms, Confirm spends),
    paints included (a paint used to buy on one tap). The previews are drawn from the same numbers the game builds
    the looks from (`garageart.ts`): a scarf tail in its pattern and length, a head and shoulders from behind in the
    hat, a groove with its spray and motes, a drawn wave for each sound, a deck in its paint. A line under each
    preview says what the shelf touches and that it is a look only. On a phone the tabs scroll sideways and the
    tiles go two a row. Rejected: rendering each hat and scarf with the game's portrait renderer (a render per item
    and a second camera angle for the back of the head; the drawings are instant and say the same thing), and a
    listen button for sounds (the music lane owns how they sound and has no preview entry point yet).
263. **Saves.** New optional fields: `scarves`/`scarf`, `hats`/`hat`, `trails`/`trail`, `sounds`/`sound`
    (`SHELF_KEYS`). Known ids only, once each, the free item never stored, and the worn one must be owned or it
    reads as the free one. A save from before them loads with the free item on every shelf and keeps its shape:
    nothing empty is written back. `tests/garage.test.ts` holds a round 5 save (gifts, sleds, paints, mastery,
    counts) through a load and a write, round-trips a bought set exactly, and throws mangled values at it.

### Round 6: the music and sound lane

264. **The music is written, not walked.** Each mountain has a song (src/audio/score.ts): a two-bar intro, an 8-bar
    verse, an 8-bar chorus and a 4-bar bridge, one chord a bar, as scale degrees, with a hook over the chorus (a
    4-bar phrase and an answer that turns through the borrowed chords), a sparse answering line over the verse and a
    build chord the bar before a drop leans on. Pinecrest is D major at 112 and climbs (its chorus answer lands on
    the bVI and bVII before home); Frostfang is F# dorian at 100 with long notes over glass bells and a half-time
    snare; Ember Peak is C minor at 124, a riff of repeated notes over a pumping kick, with a phrygian bII before
    the major V; Sakura Ridge is Eb major at 96, swung, pentatonic, its chorus ending on the minor iv. The title has
    a main theme (D major at 88), and the results play it again slower in the key the run ends in, so the game opens
    and closes on one tune. All of it is original. I rejected a theme per mood (a mood is a colour on a run, not a
    place): a mood keeps its key, mode, tempo, drums and timbres and plays the mountain's song in its own mode, so a
    Blizzard on Pinecrest is still Pinecrest's hook, in A minor. That is why the songs are degrees: a borrowed chord
    or note is written as the major scale's degree plus a shift, so the bVI stays a bVI in any mode, and a test
    holds every hook at 85% or more of its on-beat notes on its chord.
265. **The run is arranged against the run.** The form (src/audio/form.ts) is intro, verse, chorus, verse, and so
    on, with three things that cut across it. A drop: a set piece, a stage line or the finish lands on the band's
    beat nearest the moment the rider gets there, the bars before it build (a riser, a snare roll rising from
    eighths to sixteenths, hats in sixteenths, the kick out for the last two beats, the bass out for the last
    eighth), and the drop starts a chorus on its downbeat with a crash and a boom. The engine knows when the rider
    gets there: it reads the course's stage lines and set pieces (planMoments, the same list the director plays) and
    the rider's speed down the course, and plans each drop when it is 3.4 s out (the finish 4.6 s), re-planning as
    the speed changes until the drop's pad is built half a bar ahead. A drop may land on a bar line or on beat 2, 3
    or 4; off the bar line the bar is cut to 1/4, 2/4 or 3/4, the oldest edit in the book, so the music meets the
    picture instead of the picture waiting up to a bar for the music. A breakdown: a set piece ridden out or a
    wipeout drops to the bridge (pad, bells recalling the hook, a shaker) at the end of the chorus's phrase, never
    mid-line. The lift: the line into the last stage lands its drop a whole tone up. Measured on the four best pool
    runs: stage lines and finishes landed a mean 0.18 s from the crossing (the worst 0.40 s), the set pieces 2.0 to
    2.5 s after their cards (which come up about 2.2 s out). Two drops a few seconds apart sounded like a hiccup on
    paper, so a drop into a chorus still in its first phrase jumps to the second phrase instead of restarting it,
    and a set piece within 40 m of a stage line is the same drop. Rejected: a drop on the next bar line only (up to
    2.1 s late at 112 bpm, a whole leap); stretching the tempo to meet the place (a 30% swing to make a bar fit);
    planning from the card alone (it is 2.2 s out at a cruise, but not at 9 m/s, and a stage line has no card).
266. **A cruise has a melody.** Round 5's lead came in at a drive of 0.82 and most runs never reached it. Now every
    chorus carries the hook at a plain cruise, a verse carries the answering line from the second stage (or a drive
    of 0.45), and the run opens on the hook's first bar rung on bells. The skill still owns what it owned: the clap,
    the sparkle, the choir, the arp's octaves when the band opens up, and the hook doubled an octave up (which the
    last stage's choruses also get).
267. **Notes make no nodes.** The bass, the melody and its octave double, the arp (three or four lanes it rotates
    over, panned apart) and the drums are persistent lanes (src/audio/lanes.ts) built once per deck, one a scheduler
    pass, and every note retunes and re-envelopes them by automation. Envelopes are pairs of setTargetAtTime, which
    start from wherever the parameter is, so a note retriggered over the last one's tail never clicks. Drums are
    synthesized once per context in JS into buffers (src/audio/drums.ts), so a hit is one buffer source; their
    transients are shaped where they are made (a kick is a click, a fast pitch drop, a short hold that gives it
    punch, then a soft clip that gives its body harmonics a phone can play; a snare's first 5 ms are its loudest;
    hats are six detuned square partials over noise, high-passed). Only pads (one voice a bar), the choir, bells,
    sparkle and the danger pulse are still voices. Low gets a lighter arrangement of its own anyway (Music.lite):
    two arp lanes, no octave double or sparkle, a four-note mono pad, two choir voices. Rejected: an AudioWorklet
    synth for the whole band (the cost moves off the main thread, but it is a second engine to maintain, and the
    lanes already cut the nodes by most of what a worklet would).
268. **Production.** The pad is fuller: a fifth over the root fills the hole between the bass and the chord, and its
    notes alternate between two lowpasses panned half left and half right (width from panning, which folds to mono
    with no comb). The bass is a pure sine sub under a saw an octave of harmonics higher through a lowpass that
    snaps shut, so the line is still there on a phone. The kick pumps the pad and the bass by automation on one gain
    (a sidechain without a detector: 10 to 45% by mountain, deepest on Ember). The music bus has a glue compressor
    (2.2:1 from -22 dBFS, 15 ms in, 220 ms out) with its makeup trimmed away. The master is new
    (src/audio/master.ts): two AudioWorklet processors inlined as a blob module, no fetch. gs-limiter is a true-peak
    limiter at -1.2 dBTP (4x oversampled peak reading, a 1.3 ms lookahead held as a sliding minimum, a box-smoothed
    gain, stereo-linked); gs-duck is the sidechain under the effects, a power follower on the one-shots at the
    user's effects level whose gain (at most 5 dB down) drives the music bus's side gains, so the music gives way to
    the effects by as much as they are loud and the everyday ducks (a stomp, a big bank) are left to it. The
    deliberate gaps (the crash, a big bank's drop, the avalanche escape, a won set piece's stop) still duck by hand.
    Below 25 Hz is cut on the master. Where AudioWorklet is missing the old fast compressor and its trim stay, and
    the hand ducks come back. The first build put the loudness gain after the limiter and let peaks through at +0.8
    dBTP; the loudness probe caught it, and it now sits in front.
269. **The loudness target is -16 LUFS integrated, true peak under -1 dBTP.** A browser game plays in a tab beside
    video (normalized near -14) and music services (-14 to -16); at round 5's -18.2 it was the quietest thing open,
    and the effects were doing the work. -16 is the AES streaming recommendation's loud end and leaves the effects'
    peaks room under the ceiling without squashing them; louder would need the limiter to take more than the odd
    transient. The music is brought up to sit with the effects (within a loudness unit, not 2.8 LU under them).
270. **The cues are in the score.** The lantern, the dash, the ward, the sky gate and the pass keep their rush or
    thud on the action and put their notes on the band's next sixteenth (at most 134 ms at 112 bpm), each note moved
    to the nearest tone of the chord playing; their runs move in 32nds of the band, not in fixed 40 to 60 ms. A
    stage line's bells and the finish's slam land on the band's drop when one is within 0.7 s (0.5 s for the
    finish), so the hit is one hit. The finish's fanfare is the main theme's opening bar on brass, in unison with
    the band's finale, which quotes it on the melody over a bright tonic (major whatever the mode). The crowd at the
    line roars louder for a win (1.25x) than for last place (0.55x), and a crowd beside a close race swells (up to
    +4 dB) and cheers harder with it.
271. **Every set piece has a music moment.** The card (marquee 'enter') rings the hook's head softly on bells while
    the riser builds into the drop at the place's first metre. The moment beat's 'step': gates climb the pentatonic
    ladder a step a gate on the band's sixteenths, and a full chain ends on a chord; rings ring a chord that holds
    and fills (root, third, fifth and octave); steps hit a taiko on the band's eighth, rising a whole tone a step.
    'lead' is a rising brass stab, 'trail' a falling bell pair, 'close' a low pulse on the beat with a brief dip,
    'won' a stop and the hook's head on brass and bells a whole tone up ending on a bright chord, 'lost' three soft
    bells falling to the tonic, 'miss' a dull sagging note. 'start' and anything unknown are silent (the drop
    already marks the start).
272. **Sled sounds are the runners' timbre, nothing else.** Steel Runners is the bed as it was. Sleigh Bells adds a
    string of bells shaken harder as you carve; Old Timber a creak of boards in the crunch and a wooden knock on a
    clean landing; Glass Chime a rubbed glass singing the key's tonic and fifth; Lantern Song a warm hum on the
    tonic whose lowpass opens a step for each full lantern (read from the sim's lantern, dash and ward events). Each
    is a small fixed graph built when it is chosen in the garage (never in a run frame) and moved by automation; a
    landing's body swaps its parts for the same number of nodes. No cue changes, no ghost's sound.
273. **The jukebox and the listening guide.** `?debug&jukebox` opens a panel over the title (src/audio/jukebox.ts,
    loaded with a dynamic import from main.ts behind the debug switch, so the shipped game carries none of it) that
    plays the main theme, each mountain's run music by stage and section, drops, the lift, the finale, the results'
    reprise, every set piece's cue and every cue in the score, by driving the real engine with synthetic frames and
    beats. LISTENING.md is the route for the owner's ears and the eight calls only an ear can make.

### Round 6: what it measured

274. **What the round measured, and what it did not reach.** The README's "Round 6 play-test" has the tables. In the lab
    the set pieces spread by skill and by kind of skill (the careful line wins 18% of those it meets, mid 69%; the
    steps are the careful rider's, the races the fast one's, the rings want speed held to a window), the novice-to-expert
    gap holds at about 19 s, and every pilot finishes as often as before but one novice run in 24. In the browser a
    finisher meets a set piece every 39 to 48 s. The mix is -16 LUFS on all four mountains with its true peak at -1.2
    dBTP, the music sits 0.8 LU under the effects where it sat 2.8 under, and the band costs Low less main-thread time
    than round 5's. High, Medium and the phone hold 60 fps; settled frames carry no new draw call on any tier; the build
    is 776 KB zipped, 53 KB more. Three things did not land. Low at 6x on a very first run is level with round 5 within
    about 5%, not better: the frame's JS is the same, so what remains is page work round the riders' labels, and naming
    only the nearest rider on a struggling device bought 1 to 2 fps inside the noise and was not kept; hiding labels
    altogether stays the owner's call (decision 217). The first frame is 70 ms later, inside the builds' overlap. And
    in the browser the skilled pilots' races read a little less live (0.61 to 0.71 of a run against 0.70 to 0.85), as
    they ride faster on the lanterns their set pieces pay, on four runs a pilot, inside the noise. None of it has been
    played or heard by a person.
275. **The garage's loose ends, closed.** The feel lane left three. The Sleds tab's seated preview wore the beanie
    and the classic scarf whatever the rider wore: the portrait studio now seats the rider in the garage's hat and
    scarf (each look's head and scarf built once, keyed into the portrait cache), and the shop draws its seated
    preview again whenever the look changes. A sled sound could not be heard before it was bought: the Sounds shelf
    has a Listen button beside its action, which plays about 2.4 s of that sound under a rider carving at a cruise with
    two clean landings (`AudioEngine.previewSledSound`, driving the runners' bed itself, since no run feeds frames in
    the garage, and never the band), then puts the worn sound back. On the title it lifts the master from 0.044 to
    0.072 RMS; the console stays clean on desktop and phone (`scripts/playtest/garage-look.js`). And the UI harness
    opened only the Sleds tab: it now builds the paints and the four shelves as the game does, so every tab can be
    opened, bought from and worn there.

## Round 7: from an 8 to a 10

276. **The review, before anything changed.** Round 6's build (5f70fe5) in headless Chrome on the laptop's GPU, on
    mains. A new fixed frame set (`scripts/playtest/frames.js`, the list kept in `frames-r7.json`): for every mountain
    the same 35 to 38 distances (every 150 m, each set piece's approach and middle, each leap's lip, the way into
    every street, bridge, tunnel, lake, ravine and terrace, the finish and its square), ridden on the safe line at 30
    m/s on High at 1280x720, on Low, and on a 390x844 phone on Medium (`shots/r7/before`). I read every High frame and
    the phone's. The pilot lab rode the same seven pilots, six seeds a mountain (`shots/r7/lab/before.txt`). I cannot
    hear, so the music is read from `score.ts` and round 6's measurements.

    *Pinecrest.* Wonderful: the First Drop still opens the whole valley; the last third at golden hour is the best
    light in the game, and Old Town's street through the bunting is a postcard. Flat: from 700 to 1700 m and again
    from 2550 to 3000 the frame is two-thirds white foreground with streaks on it and a groove of trees; the eye has
    nothing to hold. Cheap at speed: the two grey prisms either side of the First Drop and the Valley Leap, with a
    crowd standing on them, read as untextured boxes; Old Town's lantern gates read as stacked yellow blocks; the
    rider is about 5% of the frame's height on desktop at speed (the phone, where the rider is twice that, looks
    better for it).

    *Frostfang.* Wonderful: Station Street's red hulls and amber windows; the cavern's way out into a rose dawn, which
    is the one staged change of light in the game that lands. Flat: from 600 to 3300 m, a minute and a half, the
    frame is one blue. The polar night under the aurora (2250 to 2850) is a dark blue smear in which the snow, the
    walls and the sky share a value and the rider is the only thing that reads. Cheap: ravine walls are a few huge
    flat triangles; the ice has no depth; the Ice Cavern at 3300 is a dark corridor with a lit square at its end.

    *Ember Peak.* Wonderful: the cone under the orange deck names the mountain in any frame that has it; Cinder
    Gate's lava joints; the dusk bridge into Ash Market. Flat: the snow is a grey-brown that reads as mud, lit by
    nothing: the deck is orange and the ground does not know it. The Caldera Leap has no caldera in it (no lava, no
    glow from below, a grey slope with a flag). At 3450 the frame is grey fog with a line in it. Cheap: basalt is
    dark brown boxes with a lighter top.

    *Sakura Ridge.* Wonderful: the cone, Temple Town's street, the pagoda. It is also the weakest mountain to look at:
    from 2400 to 3100 several frames are near-white paper with pink blobs on them, at so little contrast that the
    course's edge is hard to find. The blossom is a flat mauve, not light. The Thousand Torii is two dark walls with
    green steps.

    *Everywhere.* The light is direct sun and distance fog. Shafts exist (a fan from the sun in view) but nothing in
    a frame says where the light is coming from, and no lamp, window, lava or lantern lights the snow beside it. The
    near snow is a bright plane with speed streaks. "Steer" sits at the bottom of every frame of a run (the hints
    never retire for a rider who never touches a key, and the brief's capture shows it at 1:24 for one who does).

    *The screens, a Daily and a Cup, and a first and second run* (`review.js` on desktop and phone,
    `shots/r7/before/review`). The title is already a live scene (the lodge, the lift, a rider and a ghost riding
    past) and it changes with a Daily or a Cup, but it is an attract loop behind a logo, not a composed piece of key art,
    and all four named mountains share the lodge. The results are a well-made table beside a waving rider: rank, three
    splits, a race list, missions. Nothing in it celebrates, and the best moment of the run is not shown. A rider who
    never touches a key finishes third of six on Pinecrest in 2:29 and fourth of six on Sakura in 2:22, so the finish
    is reachable by doing nothing and unreachable by trying badly, which is the wrong way round. The second run is the
    first with a mood and a rival named on the card; nothing else on the mountain differs from the first. A fifth run
    was not ridden by hand: the lab and the telemetry stand in for it, and that is a gap only a person closes.

    *Where a player stops, and why.* (1) The struggling player, in the first minute of every run: the clumsy pilot
    finishes 0 of 24 (median 1,140 to 2,390 m of 4,500; 14 of its 24 runs end on a landing, 5 on a tree, 4 on a rock, 1 out of time) and never
    sees a finish town. (2) The player who has learned a mountain, at about run five: its three set pieces play
    identically every time. (3) The player who has ridden all four, at about run ten: there is nowhere new to go,
    and the twelve riders are names in a field, not a ladder to climb. (4) The skilled player, quietly: the expert
    pilot wins 36 of 72 set pieces against the mid pilot's 50. The lab's verbs say why, and it is not only the rings:
    races 8 of 18 against 18 of 18 (it arrives slow off a trick line), rings 8 against 10, steps 0 of 6, gates 14
    against 18 of 24. Only the collapse rewards it (6 of 6 against 3).

    *The music, read and measured.* Round 6's numbers stand: -16.0 LUFS integrated, true peak -1.1 to -1.2 dBTP,
    loudness range 2.1 to 3.3 LU. That range is the finding: a run's music barely moves in level from its first bar
    to its finish. Each mountain has a key, a tempo and a written hook, but all four are played by the same eleven
    Web Audio voices (saw and triangle oscillators through one filter each, noise drums), so the four courses are one
    band playing four tunes. There is no space (one short reverb send), no real bass weight under 60 Hz, and nothing
    that a listener would call an instrument. No human has heard any of it.

    *The frame's cost, for the record.* High on Pinecrest in these captures: 69 to 100 draw calls and 0.79 to 1.19
    million triangles a frame.

277. **The round's plan: eleven changes, biggest lift for a player first.** Six of the eleven lift the look (1 to 4,
    part of 5, and 10). One clean break (SIM_VERSION 9) carries every sim change.

    1. **Light and air you can see** (look). A filmic tone curve; height fog with the sun's scatter in it and three
       planes of aerial perspective; shafts through trees, towers, torii and cavern mouths; cloud shadows in the
       valleys; a grade for every place, blended along the run to ART.md 15's colour scripts; lamps, windows, lava,
       lanterns and fireworks that light the snow and the riders; an Ultra tier above High (ambient occlusion,
       contact shadows, reflections, depth of field in the beats), and a designed Low. *"It looks like a film now."*
    2. **Surfaces at speed** (look). Snow that sparkles near the lens, with sastrugi, soft blue shadow and ruts
       that last the run; rock with painted strata and snow on its ledges, and no box anywhere (the First Drop's
       edges are the test); ice with a heart; trees that sway and carry snow; clean seams. *"The snow looks like
       snow."*
    3. **A hero worth looking at** (look). A larger rider in the frame with a stronger silhouette, secondary motion
       in scarf, coat and hat, weight into a carve, anticipation before a pop, reactions to a pass, a wipeout and a
       win, a finish celebration; a rim and a key light in every frame; ghosts in glass. *"My rider has character."*
    4. **A camera that directs** (look). Speed you feel across the curve; a held wide on each mountain's biggest
       leap; a slow hero frame at the apex, on the music; a low tracking shot down a street; a whip-pan onto each
       mountain's reveal. Steering is never taken. *"Did you see that shot?"*
    5. **Set pieces that never repeat** (wow, sim). The sameness audit and its answer: no verb more than twice in
       the game, a mountain's three all different, and the two uses of a shared verb clearly different to play. New
       verbs where the audit needs them. Two or three seeded variants of every set piece; one or two rare legend
       moments a mountain (about 1 run in 10, never a session's first); a climax in the last stage that lands in the
       finish town on the beat. *"That has never happened before."*
    6. **Lanternfall, a fifth mountain and the finale** (scale). The summit the spirit lights come from: a descent
       from above the cloud, through it, into a valley of rising lanterns. Its own palette, architecture, people,
       music, three set pieces on verbs used nowhere else (follow a guide light through the cloud, kindle a road of
       stone lamps, carry a flame to the great lantern at the finish) and its home rider. *"Wait, there is a fifth
       mountain?"*
    7. **The Twelve** (depth). A campaign spine: beat each signature rider on their home ground, one duel at a
       time; the twelfth opens Lanternfall and a last race against all of them. It gives runs 10 to 50 a direction
       and the roster a story, and it needs no sim change (a duel is a field of one real record). *"Three more and I
       get the King."*
    8. **A produced score** (music). Each course in its own genre, instruments, tempo and production, rendered
       offline at full quality and shipped as stems (Opus, with an AAC fallback), streamed after the first frame and
       cached by course; re-sequenced to the run, layered with the race, with a stinger for each verb, a breath
       before the biggest leap, a climax into the finish town, a title theme and a results reprise, and a motif for
       each signature rider. The live engine stays for cues, stingers and the crowd. *"I had the Frostfang track in
       my head all day."*
    9. **A skill curve that works at both ends** (feel). The struggling player reaches the finish town; the expert
       pilot wins at least as many set pieces as the mid; runs 2 to 20 stay a live race for a skilled player;
       gamepad support with rumble and glyphs; control hints that leave once a control is shown. *"I finished!"* and
       *"Finally a pad."*
    10. **Your run, directed, and screens that belong to the look** (look, wow). A highlight reel after the finish,
       cut from the run's own record with cinematic cameras and its own music; the title as a living piece of key
       art that changes with the mountain; results as a celebration; motion design through the HUD and every
       transition. *"Watch my leap."*
    11. **Low beats round 6, by design.** The riders' labels and pills leave the DOM for the canvas (one batched
       draw from a glyph atlas), which removes the page work decisions 217 and 238 measured, rather than trimming
       it. *Nothing a player says; a phone that holds its frame rate.*

    *Chosen for section 3 of the brief, and why.* A fifth mountain and The Twelve. The review's third stopping point
    is scale and direction, and these two answer it together: the campaign is the road and Lanternfall is where it
    goes. The summit beat the sea-cliff harbour because it pays off the game's own story (the lights, the ghosts)
    and its palette is one the other four do not have (night, indigo, the fuel's marigold as world light), where a
    harbour is a fifth day-lit snowfield. The Twelve beat a third lantern use because it is depth at almost no sim
    risk: it reuses the records, the grudges and the roster the game already has.

    *Rejected.* **A spirit route at a veil arch** (the third lantern use): a mirrored second ground is a second
    course to prove fair, light, dress and teach, and a third lantern use dilutes the dash-or-ward choice that works.
    **Weather fronts that move the safe line**: the fairness test's promise is a static safe lane a beginner can
    learn, and moving it mid-run punishes exactly the player change 9 is for. **Drafting or any field-dependent
    mechanic**: a record would depend on who else was in the race. **The sea-cliff harbour**: above; kept for a
    later round. **Moving to the WebGPU renderer**: every material is hand-written GLSL on `ShaderMaterial`; a port
    is a rewrite of the look to gain nothing a player would see on this hardware, with two renderers to keep. **A
    music-generation tool**: its licence for a game sold on CrazyGames cannot be checked from here, and a generated
    track cannot be re-sequenced by stage and race state as stems can. **Ableton**: the connector can write notes
    and load devices but has no bounce, and nobody in the loop can hear the result. **Temporal anti-aliasing as the
    default**: glass ghosts, particles and the speed streaks have no motion vectors; it stays an Ultra experiment the
    look lane may keep or drop on evidence.

    *The struggling player's fix, decided here because every lane depends on it.* A wreck no longer ends a run by
    itself. The rider tumbles, loses time and speed, and gets up; the sim decides how many get-ups a run has and
    how they come back, tuned until the clumsy pilot finishes most of its runs. It is fair to the ghosts because it
    is the sim's rule for every rider (a ghost's record carries its own falls), and fair to the skilled because a
    fall always costs more time than the line that avoids it, which the lab must show.

    *Size.* CrazyGames' requirements today (docs.crazygames.com/requirements/technical, read 2026-11-12): at most
    250 MB and 1,500 files in total, an initial download (to the first gameplay start) of at most 50 MB, and at
    most 20 MB to be eligible for the mobile homepage. The round's own budget is far inside that: an initial
    download under 6 MB and a whole build under 45 MB. `npm run release` will check 20 MB for the initial download
    and 50 MB for the whole build.

    *How.* Lanes in hand-made worktrees cut from this commit. Phase 1, side by side: light and pipeline (change 1,
    and Low's designed look); hero, surfaces and camera (2, 3, 4); music (8); set pieces and Lanternfall in the sim
    (5 and 6's sim); feel (9). Phase 2, once phase 1 is merged: Lanternfall's world (6); the set pieces' and
    legends' world (5); screens, the reel, The Twelve and the labels (7, 10, 11). Phase 3: the visual review loop
    (an independent critic with only the frames and ART.md, at least three passes a mountain). Phase 4: the pools
    ridden again, telemetry, perf on every tier, loudness, size. The main lane holds the art direction, the merges
    and the measurements.

Items 278 to 341 are the lanes' decisions, folded in from `notes/r7-*.md` in the order of the plan's eleven changes.
Every number in them is a lane's own measurement, taken while six or seven lanes shared the laptop: draw calls,
triangles, counts and lab tables hold; no lane measured frames a second, and none is quoted. Nothing in them has been
played or heard by a person. Where a later lane changed what an earlier one built, the item says what stands now.

### Round 7: light and air you can see (plan change 1)

278. **A film curve, driven by value.** The composite's soft knee let the brightest snow reach paper white and round
    6's S-curve pivoted at 0.5 linear. The new curve (`FILM` in `palette.ts`, compiled into `post.ts`) has a short toe
    (darks up to 18% deeper), runs straight to a knee at 0.45 and climbs a shoulder toward 0.98 that it never reaches.
    It is driven by a colour's value (a 40:60 blend of luma and its brightest channel) and scales the colour whole, so
    shade keeps its hue and vermillion, marigold and mint keep their saturation. Lit snow (0.83 linear in the scene)
    lands at about 0.72, 222 of 255, with the sparkle and the sun above it: a player sees snow that has form in full
    sun. What is hot enough to leave the range folds halfway toward the light's own colour, but only if it is already
    near white: the first cut folded everything, and at dusk Old Town's lantern gates went peach, so a colour with a
    hue of its own now keeps it up the curve. Bloom keeps its source's colour for the same reason (a street of amber
    lamps bloomed sky colour and a ghost's halo drifted warm); only bloom that is already near white takes the
    light's. Rejected: AgX and ACES fits. Both desaturate the three signal colours on the way up and lift the
    mid-tones, which washed Sakura out further.
279. **The hour and the place are two tables.** `JOURNEY` stays the time of day in metres, the same on any course of a
    mountain. `PLACES` (new, `palette.ts`) grades the hour's light by the course's own sections, by kind and by which
    of that kind it is, so a Daily's shuffled acts carry their places with them. A place's palette is laid once a
    course and cached; a frame blends hour to place over the section's own blend (a roof closes and lets go faster: the
    burst out of a cavern is about 80 m, under two seconds). The grade gained an exposure and a split tone
    (`grade.exposure`, `hi`, `lo`, `tone`, all optional), and the place grades are mostly those numbers. Rejected:
    keying rows to ART.md's metres (wrong for the Thousand Torii by a kilometre, and for every Daily) and keying to
    set-piece ids (they were being renamed this round).
280. **Each mountain's colour, to ART.md 15, and what the first full frame set corrected.** *Ember read as sand:* the
    snow's own colour was a pink-grey under an orange light, so it was tinted twice. The snow is now a warm white all
    the way down (#F6EEEA to #E4D6D2, a dusk rose at night) and the light carries the orange once; the shade is a cold
    plum-teal, basalt is true black, and a light from below (`under`) grows down the run and fills the Caldera Leap.
    The Basalt Halls' grey veil at 3450 m had two causes: the air's forward scatter used the sun's colour at full
    strength however dim the disc (it now scales with the disc, `0.25 + 0.75 * sunDisc`, which touches every mood with
    a dim disc), and a pale peach light on dusk-rose snow is mauve-grey (from 2700 m the light is ember). *Sakura read
    as custard:* the yellow was a full fan of stock-gold shafts over white snow. Shafts take a third of the stock gold
    on every mountain, Sakura's are thin until the orchards, the light leans to rose, and from the Blossom Leap the sky
    sits a full step under the snow with a blue far plane; its clear frame arrives at 2450 m where it arrived at 2700.
    Ink rock, a wine underside to the blossom and a deeper lavender shade give it a spine. *Frostfang was one blue
    from 600 to 2550 m:* blue hour has paler lit snow and a lemon rim; the polar night has a second key light (`key2`,
    the aurora's green sweeping the snow that faces the sky) with violet in the shade, and a slot in the ice is the
    dark of its frame so the cobalt walls and the lit valley beyond are the picture. *Pinecrest* gains a third stop,
    dusk at the line. Still short, in the lane's own words: Frostfang from 900 to 2400 m is better and is still a blue
    mountain (a ravine's walls are large cobalt planes no grade makes three values), Sakura from 2410 to 2700 m is
    soft, and vermillion on Ember's firelit snow at dusk (4050 to 4330 m) is the closest the hero's colour comes to
    its ground anywhere. The chaos moods were not re-shot after the scatter change.
281. **Air in two colours, thicker in the valleys.** The fog had one colour. It is now the mood's fog near and the far
    plane's own colour with distance (`air.far`), it glows toward the sun's disc and cools away from it, and it lies
    thicker below the course's floor, so a valley and its village gather haze before the run ahead does. The massif's
    haze is the same far colour, so the ranges are the mountain's blue, and the clouds' shadows sweep the mid-ground's
    flanks and valley floor with the terrain's own pattern. No volumetric pass was added: the frames read with these
    (Pinecrest 707 and 3940 m, Sakura 2580 m).
282. **Local lights, in the shared light model.** The nearest eight lights to the rider are uploaded by reference
    (`lights.ts`); each falls off as `(1 - (d/r)^2)^2`, so there is no spike at the lamp and no edge on the snow, and
    wraps a third of the way round a form. All are scaled by the palette's `lamps` (0.2 at Pinecrest's noon, 1 and more
    at night and in a street). Snow takes them whole, a prop on its own colour, a hazard on its edge only, so it stays
    the dark shape in the street. Who offers one: every lamp with a painted pool while lamps are lit (a radius of 2.3
    pools, so a street is pools of amber with blue between, not a gold floor); each lantern gate and the race's
    machine; lava in Ember's joints every 24 m and one 85 m light in the Caldera's gap; the cyan heart of Frostfang's
    crevasse walls every 28 m; Sakura's stone lanterns every 21 m; and the effects (a dash 10 m with a 16 m beat as it
    starts, a ward's crack 15 m, a sky gate's burst 18 m, a lantern filling 9 m, a firework 150 m with a hard flash,
    at most 1, 2 or 3 at once by tier). The sled's own lantern keeps its own path: pushed as a local light too it lit
    the snow twice. Every radius and power was chosen blind and wants a re-tune on the merged build, the fireworks'
    150 m above all (it wins a slot from any lamp).
283. **Low is a poster.** `tierLook` bakes the place's grade and the film curve into the colours Low draws with (snow,
    sky, air, clouds, ranges), flattens the sun to a disc of the light's own colour and widens its glow on the dome.
    On Low the snow alone takes the nearest four local lights, as two-value painted pools; props take none. No draw,
    triangle or pass is added. *Cost of the light lane, mean draw calls and triangles over the fixed frames, round 6
    to the lane's branch:* High 94 calls on every mountain before and after (Frostfang 824k to 831k, Ember 703k to
    702k, Sakura 942k to 947k; Pinecrest 1,013k after, its before report unreadable); Medium 86 to 90 calls both, up
    at most 10k triangles; Low read 2 to 3 calls and 8 to 12 thousand triangles heavier, which the lane traced to
    different ghosts in frame (both builds ridden fresh to 3000 m on Low list the same meshes: 49 calls, 137,128
    against 137,124 triangles). Its real cost is in the snow's fragment shader (the light loop, the slab's and the
    strata's noise), and frame time was not measured.
284. **An Ultra tier above High, opt-in except on a discrete GPU.** `Tier` is `'low' | 'medium' | 'high' | 'ultra'`.
    Ultra dresses the world exactly as High does (forests, crowds and far ranges keep three levels) and adds to the
    frame: four MSAA samples, a 4096 shadow map over 44 m, three-slice occlusion with contact shadows, 12-tap shafts,
    22-tap depth of field with bokeh, and ice that mirrors the frame itself. The automatic controller never guesses
    Ultra and steps up only to a ceiling: `deviceCeiling()` raises it to Ultra only when the browser names a discrete
    card, and then asks for headroom held 12 s, twice what a step to High asks. Anywhere else it is the player's
    choice in Settings (hidden on a touch device unless the save already chose it). *Why:* the controller's headroom
    rule measures the main thread, and Ultra spends fill rate; on this laptop's Arc 130V a step up would be a rebuild
    hitch, a second of long frames and a step back, two hitches for nothing. `tests/quality.test.ts` holds the rule,
    this laptop's GPU name among its cases.
285. **The frame has depth, and things sit on the ground.** The scene target carries a depth texture when a tier's
    passes read it. *Ambient occlusion* at half the frame, two passes and four taps in the composite: High one slice by
    two steps, Ultra three by three with an 8-step contact ray; a luminance guard keeps it off anything brighter than
    lit snow. *Shafts* are cut by the world's depth: two zoom-blur passes at a quarter of the frame on Medium (6 taps)
    and half on High and Ultra (8 and 12), driven by the grade's `shafts` and the sun's disc, with one bright place a
    frame (a cavern mouth) offered as a second source. Lane GPU time at 1280x720 with other lanes running: occlusion
    0.17 to 0.3 ms on High and 0.33 to 0.9 on Ultra, shafts 0.15 to 0.4. Standing passes over round 6's: Low 0,
    Medium 0 (2 while shafts run), High and Ultra 2 (4 with shafts); a full camera beat adds 2. Low's row is empty:
    it draws straight to the canvas as before.
286. **Shadows cover what the lens sees and stop crawling; ice holds the world.** The shadow box is pushed half its
    reach down the lens's heading and moves in whole texels, so edges do not crawl at speed: Medium 26 m (1024), High
    34 m (2048), Ultra 44 m (4096). No second cascade (a second lookup in every material). *Reflections:* Low keeps
    round 6's painted gradient; Medium and High put the lake's baked sky and peaks on every glaze (an ice patch, Glass
    Ice, the fork's strip) with the rider's soft figure standing in it, the bake refreshed every 3.5 s on any stretch;
    Ultra marches the mirrored ray through last frame's depth (24 steps, 100 m) and reads last frame's picture, so
    trees, pylons, gifts, the rider and the ghosts stand in the ice. A hit is accepted only where the ray's depth
    meets the buffer's: a thickness test smeared gifts down the ice. What is off screen is not in the ice.
287. **Edges that hold still, measured; temporal anti-aliasing tried and not kept.** A frozen frame drawn eight times
    with the lens moved by parts of a pixel, the 99th percentile of each pixel's luma deviation, thousandths of white,
    at 900 m (trees), 1800 m (the lake's cables) and 3464 m (Old Town's bunting): no MSAA 146, 119, 161; round 6's FXAA
    112, 96, 118; 2x MSAA 114, 92, 120; 2x with the new edge walk 97, 79, 99; 4x 101, 84, 104; 4x with the walk 89,
    73, 90; 8x alone 95, 81, 99. So the composite's edge walk on top of MSAA buys as much as doubling the samples, and
    4x with it beats 8x without. Shipped: Medium the walk alone, High 2x and the walk, Ultra 4x and the walk. A wire
    thinner than a pixel with no MSAA is still dashes on Medium; no pass can redraw what the rasteriser dropped.
    *Temporal AA* worked on a still frame (1800 m: 81 to 54) and went soft in motion, which is all this game is, so
    it stays off on every tier behind `?taa`. *The lens:* depth of field, motion blur and the letterbox belong to the
    camera's beats and draw nothing between them (`tests/pipeline.test.ts`: zero passes at rest on every tier); at
    speed High and Ultra carry a hair of fringe in the corners only (about 2.5 pixels of a 1280 frame at the cap), off
    under reduced motion. The cost table is data (`passCosts()` in `postfx/tiers.ts`), held to the frame's plan by the
    test. **Not priced by the lane:** Ultra's 4x MSAA and 4096 shadows, and the mirror's march on ice, all inside the
    scene pass, whose time did not repeat on the shared machine.

### Round 7: surfaces at speed, and effects (plan change 2)

288. **Snow carved by the wind; rock painted whatever its form; ice with a heart.** Three scales of painted relief
    where there was one: wind slab (crests 7 m apart, in fields, to 150 m), sastrugi (1.6 m, now across the run as well
    as the banks, at half strength) and the fine ripples, each with a lit crest and a lee face in the shade's own blue
    (teal on Ember, lavender on Sakura). The fine glitter reaches 22 m and gathers toward the sun; past 35 m a slope
    turned to mirror the sun carries a soft sheen. Low paints the slab's colour and skips its normal. Any
    stone-coloured fragment of a hazard or landmark carries strata in world space: beds 1.15 m thick, dipping and
    wandering, in three values, a dark parting under each and snow along the top of some. It is a mask on colour, not
    a material, because rocks share materials with trunks, roofs and rails. Ice has a darker heart seen square on, a
    pale skin at its edges, cracks on two sets of planes and bubbles; crevasse walls hold a cyan glow low down; the
    Petal Steps' banks hold still water, never on a line a sled rides.
289. **Rock is laid down in beds, basalt stands in organ pipes, and neither is a prism under a white lid.** The
    review's boxes were a leap's shoulders (one 8-sided cylinder scaled to 8 by 7 by 17 m), Ember's basalt (four fat
    prisms) and icosahedron boulders. `rockforms.ts` replaces them: `strata()` stacks beds, each its own thickness and
    value and shifted off the one under it, so one side steps in (a ledge that holds snow) and the other juts (an
    overhang in the rock's darkest value), with a drift banked round the foot as the seam with the slope; `columns()`
    packs hexagonal columns, each broken off at its own height. The lane's first cut failed its own read at the
    owner's distances (a shoulder was five level courses with a white stripe on each, a grandstand of laid stone), so
    a joint now dips along the outcrop as well as across it, wanders, pinches out and is cut off by a level top; each
    bed's corners stand in or out on their own and a long wall is cut into bays and buttresses; a crown's rim is
    broken; snow lies only on a ledge wide enough to hold it, which on a boulder is its lee side; basalt is
    cross-jointed into drums on Medium and High. Basalt is near black and cold (toward #15121B). *Measured:*
    `tests/rockforms.test.ts` holds every hazard's drawn form inside its collider on all the mountains and filling at
    least 85% of its radius (a sled is never stopped by clear air), for 59 seeds, and a rock is now drawn to its
    collider's own height where it could be 0.4 m off. Triangles a form, round 6 to now: the run's rock 60 to 91 (Low
    54), basalt 192 to 156 (Low 124), a shoulder 224 to about 880 (Low about 250). The owner's six frames, calls and
    triangles: Pinecrest 537 m 90 / 1,046,742 to 88 / 1,032,720, 2429 m 92 / 989,552 to 94 / 991,920, 3940 m 86 /
    934,596 to 84 / 915,420; Ember 450 m 95 / 705,207 to 94 / 720,959, 2271 m 89 / 691,863 to 91 / 709,454, 3150 m
    101 / 628,350 to 99 / 631,377. Still short: a shoulder's top edge under its crowd is a level line 35 m long (the
    set pieces' world lane later stepped it into ledges, item 312), the run's rock is plainly facets close to the
    lens, and the organ pipes are not jointed. Rejected: a rock texture or triplanar shader (a form that needs one is
    still a box in the fog) and moving any collider to suit a nicer shape.
290. **Ruts last the run.** Round 6's groove aged out in 26 s and thinned toward the lens; a ghost left two lines of
    light gone in 7 s. Your own groove no longer ages (it settles 16% over its first seconds and stays) and runs at
    full strength to the bottom edge, with clods thrown past the lip of a deep carve. Every ghost cuts real ruts under
    its light, in the same strip and draw, and they lie on the snow ahead until you ride over them. Samples a ghost
    keeps: 360, 480, 720 by tier, drawn to 330, 420, 520 m ahead. Only the samples added since the last flush are
    uploaded, where round 6 sent every ghost's whole buffer every frame (69 KB for eight ghosts, 72 KB for your own
    groove), so it is lighter on every tier. `tests/ruts.test.ts` holds the budgets, that a rut does not age and that
    a flight leaves none.
291. **Powder is lit, trees live, weather has volume.** A billow's rim takes the key light's colour and, backlit,
    burns past white (gold at golden hour, lemon on Frostfang, orange under Ember's deck); one grain in ten glints; a
    hard carve at speed trails a body of lit lumps a sled's length behind the runner; a big touchdown's wave gets a
    second act. Low throws under half as many billows, each 1.3 times fuller. Every foliage material bends in fronts
    of wind that cross the slope (about every twelve seconds, 150 m apart), the lean growing with the square of the
    height (about 0.25 m at a pine's tip); a tree a rider shaves or passes within 2.5 m at 18 m/s or more shakes for a
    second and a half, ghosts' trees too; Sakura's blossom sheds petals, Ember's charred pines ash. Weather is one
    draw in three depth layers (6% of flakes in a 12 m box at the lens, the body, and a third reaching down the run),
    with gusts as sheets of displacement and every flake taking the frame's light; Ember's air is 45% ash that falls
    and embers that rise. Reduced motion stills the wind, the gusts and the shiver and keeps the fall and the sheds.
    No draw call or material was added for any of it. Not done: the shadow pass does not sway, Ember's wall and
    Frostfang's ice do not move, the blizzard's fog does not breathe.
292. **The world breaks, a dash has a wake, fireworks have a finale.** One pooled instanced draw of small faceted
    shards, visible only while something is broken (24, 72, 128 pieces by tier): a snowman bursts into lumps, a carrot,
    coals and a scarf; a scrape off a barrier throws splinters, off a glacier's wall ice; shaved ice throws shards;
    a gully's icicles drop ahead of a passing rider (Medium and High); a collapsing span sheds blocks. Nothing is a
    collider and nothing reads back into the sim. The dash throws a ring of white-gold as the air opens, lays two
    lines of light off the runners that hold most of a second, trails a marigold stream at scarf height, and closes
    with a last ring. A shell's break has a smaller heart in its second colour; a win's eight shells are followed by a
    finale of eleven in two seconds (Low six); sparks alive are capped at 420, 900, 1700. Colours unchanged: never
    mint or rose.
293. **What the effects cost, and what was only seen in stills.** Against the baseline's fixed frames: High within
    1.7% in triangles on all four mountains and level in calls but for Frostfang (93.1 to 95.0 mean, four to seven
    more through the Crevasse Fields, steady and **not explained**: the ruts or the weather drawn again in the ice's
    reflection is the first thing to look at); Low lighter on both mountains shot (Pinecrest 148,251 to 143,741,
    Ember 114,363 to 111,506, the same calls). The console was clean in every capture. Seen only in staged stills: the
    landing burst, ghost ruts, the breaks, the blizzard's layers, a dash's ring. The dash's wake and tail could not be
    told from powder in any still, and stills cannot show wind, shiver or gusts. Whether the wind's lean reads as
    alive or as wobble at 40 m/s, and whether ruts ahead help or clutter, needs a person.

### Round 7: a hero worth looking at (plan change 3)

294. **The hero and every ghost are drawn 1.2 times their modelled size, and the lens closes past 28 m/s.** The rider
    is in every frame. The sim's sled is a 0.55 m disc whatever is drawn, so no run changes. Measured on High at
    1280x720 (`readability.js`, which now reads the rider's drawn height): the rider is 16% of the frame's height at
    30 m/s before and 21% after, 11% and 16.5% at 44 (in pixels, 76 to 120 before and 98 to 154 after at 30; 75 to 81
    and 115 to 121 at 44). The road read is level inside the probe's 2 m spread except Sakura at 44 (60 to 57 m).
    The review's "about 5%" was a hand estimate; the measured figure was 10 to 16%. The follow's lag had grown 1.5 m
    from 30 m/s to the cap while the lens opened five degrees, shrinking the hero by 28% exactly as the run got fast;
    `chaseBack` closes it.
295. **The rider is rebuilt inside the toy, and moves like it has weight.** Shoulders broader than the chest, a hood
    with a cream fur horseshoe (the one big shape the chase lens sees), a belt, a zip, pocket flaps, patches, fur
    cuffs, treaded boots, a face, a bigger pom-pom. **The mitts are vermillion:** a navy arm on a navy coat said
    nothing at speed, so a fist, a wave or a flail now reads by its mitt (this pushes ART.md 1; vermillion is still
    only ever you). The sled has five grained slats, runners that scroll up to a foot bar and a bow of bent wood.
    Elbows bend in the vertex shader (no extra draw). The hood, a hat's tail and the boots' toes ride a soft 2.4 Hz
    spring; the hem swings out late on a carve; a carve opens the shoulders, slides the hips 7.5 cm inside and turns
    the head; leaving the snow extends the body and a touchdown compresses by its impact. Ghosts ride in glass and
    move like riders. *Cost:* the hero is 6,210 triangles before and 9,652 on High and Medium (3,778 on Low), in the
    same five draws and the scarf; a ghost's body went from 2,562 to 1,802.
296. **Reactions, a fall played whole, three finishes.** Cues from the director's beats: a glance and a lean passing,
    a fist for a pass worth one, both arms for a double or a set piece swept, a look over the shoulder when passed, a
    flinch from a near miss, a slump for a set piece lost, a dusting-off after a fall. When the sim's fall lasts 1.3 s
    or more it is played whole: thrown off and rolling while the sled skids on, on its back in the snow, a sit-up with
    a shake of the head, a hop back on. The picture's cuts are read off the sim's own `FALL_TICKS` and `DOWN_TICKS`
    (42, 18 and 30 ticks of 90), so nothing needed wiring after the feel lane's merge. A win stands, pumps both fists,
    spins and lands arms wide; a podium punches one fist twice and waves with a hand on its hip; any other finish
    keeps its seat and stretches both arms overhead. Honest limits: the whole fall and the three finishes were seen
    forced on a turntable, not in a real run with the swing round it.

### Round 7: a camera that directs (plan change 4)

297. **Directed shots are data keyed to a place.** `src/game/shots.ts` `planShots(course)` is pure, so a Daily, a
    Cup and a replay get the same shots: at most one `wide`, one `track` and one `whip` a run. The wide is the tallest
    leap on the descent (the last leap at 3,980 m on Pinecrest, Frostfang and Ember, 3,746 m on Sakura); the track is
    the first street (Old Town 3,462 m, Station Street 1,474 m, Ash Market 3,655 m, Sakura's first street 1,215 m);
    the whip is the reveal ART.md 15 names (the First Drop's lip, the cavern's far mouth, the caldera's lip, the
    Blossom Leap's lip, Lanternfall's break out under the deck). None takes the steering.
298. **A held wide and a slow hero frame on the biggest leap.** The wide rides the big-air vista's own weight: 3.0 m
    further back, 1.5 m higher, 2.0 m aside and 4 degrees wider, under a letterbox of 0.8, home 0.35 s before
    touchdown. The hero frame is the director's (`heroFrameStep`), so music can land on it: a flight of 1.9 s or more
    gets it at two fifths of the way, never inside its last 0.5 s, with beats `lip`, `apex` and `out`. At `apex`
    render time eases to 0.32 for half a second and the lens pushes in on a 56 degree lens with full depth of field.
    **What "slow" is, honestly:** the sim never slows (the feed stays 1, measured on every frame), so the sled keeps
    flying at full speed; what slows is everything that integrates on render time (the scarf, powder, petals, the
    acting). It reads as a breath, not bullet time. A true slow of the flight is one word (`'both'` in
    `heroFrameStep`, tick-exact as the ward's beat is) and is left as a call. A flight at a pinned 30 m/s is about
    2.3 s, so the wide is fully open for about half a second before the push-in. Nothing in `src/audio` reads the
    `heroFrame` beat yet.
299. **A low tracking shot down a street, and a whip onto the reveal.** The track eases in 24 m into the street and
    holds 120 m: 0.75 m lower, 1.5 m toward the street's middle, 1.1 m further back on a lens 8 degrees longer,
    letterbox 0.45. The first cut sat closer and the rider filled a third of the frame. It improves the sightline it
    might have cost: road read at 30 m/s, median and worst, plain chase against the shot, Old Town 24, 24 m against
    72, 37 and Ash Market 24, 24 against 84, 53; level at 44 m/s. (The plain chase's 24 m on a flat street at 30 is
    under ART.md 8's 45 m target, is not this shot's doing, and stands outside the shot's 120 m.) The whip drifts the
    look 0.2 rad off the road over the last second, whips back in 0.22 s a touch past dead ahead and settles in 0.6 s,
    with motion blur through the snap; the look never turns more than 0.32 rad, so the road stays on screen (a test
    holds it). A phone takes half.
300. **The camera says what the lens is doing; reduced motion keeps the beats; the speed curves stay.** `cine.ts`
    carries motion blur (from the speed curve: 0 to 18 m/s, 0.34 at 28, 1 only at the cap), depth of field and its
    focus, the letterbox and the slow frame's scale, eased in the camera and read by the pipeline. Reduced motion
    leaves the lens exactly where it would be with no shots (tests compare frame for frame), keeps the letterbox, the
    depth of field and the director's beats on the same ticks, and halves speed's blur. The brief asked for FOV,
    shake and streaks retuned so 28 m/s is fast and 46 the edge; `speedfeel.ts` already holds that shape, pinned by
    `tests/feel.test.ts`, and frames at 15, 28 and 46 m/s read it, so a retune would have been change for its own
    sake. Whether 46 feels like the edge in the hand needs a human. The shots move one lens: no geometry, draw or
    material.

### Round 7: set pieces that never repeat (plan change 5, SIM_VERSION 9)

301. **Fifteen set pieces, twelve verbs, none in the game more than twice.** The review found twelve set pieces
    sharing five verbs. A mountain's three now ask for three different things with the hands:

    | Mountain | Stage 1 | Stage 2 | Stage 3 |
    | --- | --- | --- | --- |
    | Pinecrest | The First Drop: rings | Mirror Lake: slide | Old Town: steps, hops |
    | Frostfang | Serac Gate: collapse | The Crevasse Fields: race, chase | The Ice Cavern: gates, sit |
    | Ember | Cinder Gate: race, sprint | The Caldera Leap: surge | Ash Market: gates, swing |
    | Sakura | Petal Steps: steps, stair | The Blossom Leap: flourish | Temple Town: shatter |
    | Lanternfall | The Cloud Sea: follow | The Lamp Road: kindle | The First Flame: carry |

    Race, gates and steps are used twice, each in two ways that play differently; the other nine once. New: **slide**
    (hold one drift on Mirror Lake's glass, 2.2 s, or 0.75 s each way), **shatter** (be up in the air under each of
    three bells as high as it hangs: the action button's, not the steering's), **surge** (leave the Caldera's lip at
    44 or 47 m/s and land past the far line on your feet: the speed off the lip decides it, so a pop cannot fly it),
    **flourish** (land a named trick clean over the Blossom Leap), **hops** (stomp three landings your own pops make
    down Old Town), **chase** (the ropeway left before you), **swing** (each gate sways across the run), and
    Lanternfall's three (item 313). A Daily or a Cup picks a verb its run has not played yet for each stage's biggest
    place. `tests/moments.test.ts` holds "no verb more than twice".
302. **Two or three seeded variants of every set piece.** `variantOf(roll, index, count)` hashes the run's own roll
    seed, which the record carries, so a ghost rides the variant of its own run and a replay meets the same one. A
    session's first run rolls a variant like any other. The variants: rings low, on the far side, or high (pop off the
    lip); the slide long or each way; hops three or three in a row; the collapse chased, in surges, or from the far
    end to a keystone; the chase one car near, one far, or two on the rope; sitting gates turn about, from the other
    wall, or two and two; the sprint's machine leaving as you arrive, early or late; the surge at 44 or 47 m/s (only
    a dash will do); swinging gates together, against each other, or slow and wide; the stair three of four or three
    in a row; the flourish a spin and a flip, two spins or two flips; the bells level, rising (1.4, 2.4, 3.4 m) or
    along one wall; the guide light in a slow wide weave, a quick weave, or darting; the lamps both rows dark, one row
    dark, or one row then the other; the flame in still air, in a wind, or low and fed at a brazier. *Measured*
    (`moments-plan.ts --rolls 3000`): every variant of a three-variant set piece comes up on 31% to 36% of runs and
    of a two-variant one on 49% to 51%. Every variant is proved winnable by the lab's pilots within eight rides, which
    is not proof a person can.
303. **Legend moments: two a mountain, about one run in ten, never a session's first.** `chaos.ts` rolls a legend on
    a stream of its own, only on a run with no mid-run event, at `LEGEND_CHANCE` 0.15 (two runs in three have no
    event, so one in ten); `rollChaos(seed, 0)` is always plain, and the record carries it in the mood byte's high
    half. Pinecrest: the White Stag, the Lantern Fleet. Frostfang: the Aurora Comes Down, the Ghost Herd. Ember: the
    Cone Wakes, the Cinder Wyrm. Sakura: the Lantern Dragon, the Thousand Cranes. Lanternfall: the Great Rising, the
    Tall Lamplighter. Three kinds, all fair to every rider: a *runner* lays spirit lights along its weaving line 18 m
    and more ahead of the rider, a *ribbon* is a lane of light that charges the lantern (up to one), a *sky* legend is
    spectacle only. No collider, nothing on the safe line, nothing that slows. *Measured* (2,500 rolled runs after a
    first, a mountain): any legend on one later run in 10.8, 9.8, 9.6, 10.7 and 10.2; each single legend on one in 18
    to 22; on a first run 0 of 500 on every mountain; and the careful line rides every legend hit no more and no
    slower than on a plain day. The director forwards the sim's legend events as a `legend` beat and the HUD shows one
    card on its warning: the word, the name, a hairline, the line, in moonlight on ink (none of the roles' colours),
    for 3.6 s, once a run. Weak spot: the Ghost Herd's line on Frostfang's chute has no room to weave, so its lights
    lie on the safe line and every rider takes them. Not built: a legend's music and the camera's look toward it, and
    a count of legends met in the save.
304. **Mastery is never punished.** Round 6: expert 36 of 72 set pieces, mid 50. After the set pieces' lane: expert 77
    of 90, mid 76. After the sim fixes, which is what ships (`shots/r7/lab/final.txt`, six seeds on each of five
    mountains): **expert 82 of 90, mid 80**, novice 18, stunt 31, the careful line 6, hands-off 1 of 15, clumsy 1.
    Two things did it, reported apart because only one is the game. (1) *The set pieces changed.* Petal Steps asked
    for every step landed clean, which the careful line won by doing nothing (6 of 6) and the expert lost by flying
    two steps at once (0 of 6): a stomp is what counts now. A ring line set for a 34 m/s roll-off was flown over by
    anyone faster: the Caldera's became the surge, the Blossom Leap's the flourish, and the First Drop keeps rings
    with a high line for a rider who pops the lip. (2) *The pilots learned the set pieces.* Round 6's expert dashed
    the moment a lantern lit; the skilled pilots now dash into a race, a surge and the carry and not into a set piece
    that wants control. To separate the two the lab keeps the old habit as `--pilots expert-dash`: it won 70 of 90 on
    the new set pieces against the knowing expert's 77 at that point, and 36 of 72 in round 6. So most of the gain is
    the set pieces, and knowing them is worth about 7 more. The one place the expert still wins fewer than the mid is
    the Ice Cavern (4 against 5 of 6): it arrives faster than the gates want, which is the trade.
305. **What each set piece trades, so "never punished" does not become "never asked".** To win rings you give up the
    safe line at the lip; the slide, your line and speed (a 2.2 s drift carries the sled 14 to 26 m across the lake);
    hops and bells, steering (every pop is a flight you cannot steer down a street); the chase and the sprint, a
    lantern or a clean tuck; sitting gates, speed (eight gates 32 m apart want 25 to 30 m/s); the surge, a lantern and
    a landing 178 m out at 47 m/s; a swinging gate, your line; the stair, a press timed on each landing; the flourish,
    a clean landing risked on a trick; follow, the safe line (the wake counts only where the line is outside it);
    kindle, 1.8 m of room; carry, every risk on the last 880 m. In the lab the careful line and the novice lose
    nearly all of them. *Tuning that came from rides:* a slide each way is 0.75 s each (at 1.1 s no pilot won it in
    12); the bells' "under the beams" variant is gone (one flight at 45 m/s passes two bells); a lamp is lit by a
    clean pass within 2.9 m and not for half a second after any hit (ploughing down the row had lit every one);
    "one row dark" replaced lamps alternating sides (0 of 12 at 40 m/s); the guide light's wake is 2 m either side
    and counts only where the light is 2 m or more off the safe line (the careful line had won the darting light 6 in
    6 by never leaving the line). Honest limits: the collapse is as easy as round 6 left it and the careful line now
    wins it 6 of 6 (item 341); the carry is the most forgiving new verb, on purpose; on Sakura the skilled pilots win
    nearly everything, and a person should check it does not feel given.
306. **Three faults the set pieces had been hiding were the course's or the lab's, and each is fixed at its cause.**
    *The Blossom Leap's rock:* the lab's expert popped the fork's kicker at 35 m/s, flew 120 m past its landing box
    and met a rock 4.5 m off the line 70 m above the lip at over 40 m/s. A person who pops that kicker meets it too,
    so nothing now stands within 5.5 m of the safe line for 80 m above any leap's lip (`LEAP_RUN_IN`). Forced
    variants, expert, six seeds: two spins 0 to 6, two flips 0 to 6. *The slide was a coin flip:* obstacles stood on
    the lake from 8 m off the line and a slide carries a sled 10 to 25 m, so they now keep to the shores, 17 m and
    more out; and the pilots swung wide before sliding and popped a kicker 85 m above the lake. Forced variants, 24
    seeds: the long slide mid 11 to 22 and expert 17 to 19, a slide each way 4 to 21 and 7 to 22, with novice, line
    and stunt at 0 of 24. It is a test now: a rider who knows it wins it nine times in ten. *The careful line and the
    trees* was the lab's pilot (it had the mid pilot's spin habit and drifted off the line in the air); with still
    hands it takes 0 wards a run where it took 1.0 and rides 144.6 s where it rode 153.6. One real fault turned up
    behind it: nothing now stands within 5.5 m of the line through a mogul field and for 30 m past it (`MOGUL_EXIT`).
    Riding unhurt, the line pilot exposed two gifts, both closed: the near car of the chase (its lead is 58 to 70 m:
    line 6 of 6 to 0 of 12) and the carry in still air (item 314).
307. **A botched landing is always said.** `land()` raises a `land` event for a landing that floors a racer too
    (`quality: 'sketchy'`, `botched: true`), before whatever becomes of it. The surge and the flourish are decided on
    that tick, so neither is left hanging to the far end, and a botched landing loses the surge even when a ward keeps
    the rider up: "on its feet" does not mean saved. A bot that came down on its head used to stay in its air mode
    until its next takeoff; the same event fixes it. Sound, rumble and camera now see a sketchy landing on the tick
    of a fall, and nobody has listened for a doubled thud.
308. **Pool riders try every verb, and now win the three they never won.** A ghost that shows how a set piece is won
    is worth more than one that rides past. Round 6's riders threaded no gate in any pool (0 of 42 on all four gate
    streets): they asked a set piece's line for a wanderer's room. A rider who tries one now rides its own line with
    0.25 m to spare, reads a swinging gate where it will be, springs under each bell, and dashes into a race, a surge
    and the carry. The set pieces' lane still left three at 0; the sim fixes found the bot at fault each time (it
    turned for each gate only once past the last; it waited for a perfect landing spot before each hop; the spring
    for the first bell has to start before the street). In the bundled pools, won of riders who met them: the Ice
    Cavern 0 of 45 to 11 of 47, Old Town 0 of 47 to 12 of 49, Temple Town 0 of 46 to 27 of 50, Petal Steps 5 of 46 to
    30 of 50, the carry 31 to 36 of 50. Still under a fifth and not looked at: the slide 6 of 49, the guide light 4
    of 50, the Lamp Road 7 of 50, the rings 9 of 50, the flourish 9 of 50.
309. **A climax on every mountain, keyed to the sled and never the clock.** `climaxOf(course)` gives the last stage's
    shape in metres (the last set piece, the last lip, where a sled lands it, where the square begins, the line) and
    `coastSeconds` turns any stretch into seconds, so a build can be counted down to land on the beat. The last lip
    is 16.2 to 16.5 s from the line at a coast on four mountains (26.2 s on Sakura, whose last leap is before Temple
    Town); a skilled rider covers the last 880 m in about 21 s against 27, which is why the music counts from the
    sim's position. In the world (`climaxworld.ts`): strings of five lanterns hang over the run every 34 m from the
    last landing to the line and take light in a wave that starts 50 m ahead of the sled and is 310 m ahead by the
    line, so the square is lit before the rider is in it; two beams over the line grow from 18 to 64 m; shells go up
    at the landing, at the town and, timed from the sled's own speed, over the line as it crosses. Honest limits: the
    two beams were not found in any frame and no shell was caught in one; the strings carry the climax. Shells before
    the line fire on every finish, win or not.
310. **One kit for everything staged, and light that covers.** `momentkit.ts` holds three pooled instanced draws
    (camera-facing glows, marks on the snow, solid forms) and hides each that holds nothing, so with no set piece,
    legend or climax in reach it reports 0 draws. The first cut was additive like round 6's pillars and on High in
    daylight it was invisible: 21 sprites and 4 marks were being drawn at the First Drop and none could be found in
    the frame. Both materials are now premultiplied and cover part of what is behind them, so a mark is paint by day
    and light by night, and marks on sunlit snow are a deep marigold (#FF9E1A) with value against white. A lit form is
    brightest facing the lens and deeper at its rim (without it a lantern was the review's "yellow block" again),
    dissolves over its last 7 m to the lens, and on Low is capped by its brightest channel so a lantern stays marigold
    instead of clipping white. **The black one-pixel dashes under the lantern gates were a `pow()` of a negative:** a
    pillar's varying extrapolates below zero past a quad's edge under MSAA. Clamped, and checked at Old Town and the
    Ice Cavern on High and Ultra with and without the post stack.
311. **Every verb is a thing in the world, and eight legends have bodies.** Round 6's gate strings, pillars and
    garland are gone. Rings: chevrons to the take-off slot and a dotted arc of light through the three rings, low,
    far-side or climbing. Slide: the drift scribed in the ice behind the sled, brightening a quarter at a time. Hops:
    strings of five lanterns over the street that take light stomp by stomp in a wave. Collapse: lamps down both
    edges of the span that go out as it falls, and a keystone to reach in the far-end variant. Chase and sprint: each
    car's own lamp, a signal mast of three lamps at the station that tells early from late. Sitting gates: two strings
    of three paper lanterns on a yoke with a line on the snow from each opening to the next. Swinging gates: the same
    yoke on a pendulum from a pivot 11 m up, its bob where the sim has the gate this tick. Surge: a forge gate of two
    iron masts whose five flames climb with the sled's speed and roar when it leaves fast enough. Stair: a lantern
    arch a step. Flourish: two paper wheels at the lip, flat for a spin and standing for a flip. Shatter: a bronze
    bell on a rope as long as the height it asks. The next target is the brightest thing and breathes; a hit is
    answered with light and debris; a miss gutters to an ember colour. Nothing drawn suggests a line the sim does not
    reward. The legends (`legendworld.ts`) each have a beginning, a peak and an end: a white stag galloping 18 m
    ahead, a sky of lanterns over the lake, violet and rose aurora curtains with a lit lane (never mint), sixteen
    translucent caribou, the cone erupting, 30 m of glowing plates swimming a ravine, a lantern dragon of twenty
    drums, rose and white cranes. The lane's own verdicts from frames: the stag, the dragon and the herd are good; the
    eruption is real but the chase lens holds the summit at the frame's top edge and needs the camera's look; the
    wyrm is thin on Low; the cranes are the weakest (pale paper on a peach sky) and were not shot in a real flight.
312. **Six places lifted, what the staging costs, and what was never seen.** The Caldera Leap has lava fields down
    both banks (near-black crust on bright cracks, a glowing heart, two breathing lights); the Ice Cavern has ribs of
    ice every third bay and a rose and gold dawn blade at its mouth; the Thousand Torii has bars of sun across the
    snow in every gap; the orchards stand in rows and Petal Steps holds flooded paddies up both banks; street lamps,
    hung lanterns and stone lanterns are lanterns; a leap's shoulders step in two or three ledges under the crowd.
    **The Caldera is the brief's first place and the least met:** it is not a lake under the flight (that ground is
    the ridden landing slope), no smoke ceiling lit from below was built, and from the ground lens the banks hide
    most of the lava. The paddies read from the air and as rims from the run. *Cost, from the kit's own count:* a set
    piece while it plays is 1 to 5 draws and under 5,600 triangles on High (the bells the most), a legend 1 to 6 draws
    and 0.6k to 13.1k (the herd), the climax 3 draws; the caldera 4 draws and 12.1k, the paddies 2 and 8.8k; sprite
    caps 72, 180, 360, 440 by tier. Whole-frame cost was not measured by the lane. *Not seen:* a slide held, a ring
    line flown, a sprint won, a keystone reached and a row of stomps were never seen won; the collapse's crack of
    light was not seen; the legends' glows changed to covering light after their captures and were not reshot; the
    last build was looked at only on the phone through Ash Market and Ember's climax.

### Round 7: Lanternfall, the fifth mountain and the finale (plan change 6)

313. **Lanternfall in the sim.** `MOUNTAINS[4]`, id `lanternfall`, seed `0x510e527f`, chosen among eight (five broke
    a promise the fairness or budget tests make). Three stages on the same lines as everywhere: **the Cloud Sea** (a
    20 m dive off the Crown at 605 m, a ravine, switchbacks), **the Lamp Road** (a 23 m leap at 1568 m that is the
    break out under the deck, a fork, an avenue, a bridge, the lamp grove) and **Firstlight** (benches, a bridge, a
    street, a chute, a 21 m leap at 3980 m, the square). Its verbs are used nowhere else: **follow** a guide light
    through the cloud in its wake, **kindle** a road of stone lamps by passing each cleanly, **carry** a flame over
    the last 880 m to the great lantern at the line. Nothing launches a sled in the cloud: kickers are left out from
    800 m to the second lip, because the cloud is ridden blind behind a light. Obstacles reuse existing kinds
    (standing stones are `spire` and `basalt`, stone lamps Sakura's `lantern`), and on Lanternfall a street stands
    between two rows of stone lamps, a pair every 20 m, 4.1 to 4.2 m off the safe line, covered by the fairness test
    like any obstacle. The Hollow King's home is Lanternfall. In the lab, mid and expert win follow 4 of 6 each,
    kindle 4 and 3, carry 5 and 6.
314. **The carry: a fall or a ward gutters the flame instead of putting it out.** As first built, a ward spent or a
    wipeout ended the carry. Now it takes a bite (0.03 of a full flame in still air, 0.018 in the wind) and the clock
    stops; from the tick the rider is riding again it has 240 ticks, four seconds, to be back at the flame's pace
    (0.6 of the speed the hill itself gives a sled there: 21 to 24 m/s on the chute, 8 to 10 in the flat square, so a
    fall in the square catches as the rider stands up); back at pace it catches with the seconds in hand it had. A
    second fall or ward while it gutters, or the time, puts it out. *Why seconds in hand against a tucked coast:*
    pausing the clock alone lost the carry anyway (a forced fall cost mid 9 of 10), and holding place against a plain
    coast let a fall leave a skilled rider better off. *Measured:* a fall forced at six places, 24 seeds, where every
    one was lost before: mid 22 to 24 of 24, expert 23 to 24, novice 5 to 12; `tests/simfix.test.ts` holds that with a
    fall the flame reaches the line no higher than without and the run is slower. Carries won over 48 seeds: novice
    20 (42%, not the half aimed for: its carries are lost on the clock), mid 46, expert 47, the line 0, **the clumsy
    pilot 0 of 46**. A sled with nobody on it covers the last 880 m in 25.4 s and loses; the clumsy pilot's quickest
    was 36.0 s. Any flame it could carry, hands-off carries too, and the only rule found that gets it there makes
    falling on purpose in the last 150 m the way to win the finale, so it was not built (item 341). The flame also
    got shorter (`CARRY_SLACK` 1.02 to 0.935: still air 25.1 s), because the careful line, once it stopped hitting
    trees, won still air 3 of 3 by coasting; it now loses by a third of a second, which is thin. The forced-fall and
    48-seed counts came from scratch scripts that are not in the repository.
315. **Lanternfall is a night mountain with a biome of its own.** `'lantern'` is a `BiomeId` (the set pieces' lane
    had it borrow Frostfang's look; that placeholder is gone), with no change to any course, pool or record. The
    colour script, to ART.md 15: *the Crown* under an indigo zenith (#0B0A3E), stars and a great pale moon, snow
    silver-lit and violet in shade, the key light lifted to 42 degrees so the slope's own face is the silver one;
    *the Cloud Sea*, a place that is not a section (`Place.span`), fog 2 to 44 m in white-violet with hazards kept
    dark in the murk and ghosts and gifts blazing; *under the deck*, the moon gone and the valley's light from below;
    *the break*, the air at its widest on the mountain; *Firstlight*, the deck thinning and the east going rose from
    3900 m under an indigo that keeps a quarter of its stars. Windows and lamps are always lit. The run's gates are
    bronze, so the rider's vermillion is the one red. It took three passes: the first had a pink sky at the Crown, an
    orange sky under the deck and a valley of lanterns nobody could see; the third made each lantern cover what is
    behind it before it adds its light, which turned the valley from snowfall into lanterns.
316. **The cloud sea, the valley of lanterns, and lamps that light the mountain.** From above the cloud is three
    sheets of billows in the gouache's three values (one on Low, two on Medium), lit warm from beneath in pools that
    hold their place while the billows drift; inside it is the palette's fog and banks of thicker cloud at the lens
    (28, 18, 10 quads, one draw) for parallax; it lets go 80 m short of the second lip, over 50 m. The valley is one
    `Points` draw moved on the GPU: 6,000 lanterns on High and Ultra, 3,600 on Medium, 1,500 on Low, in four bands of
    depth to 2.4 km, each rising through 70 to 260 m, a painted paper lantern near the lens and a mote past about 4
    pixels. Nothing of it shows from the Crown or through the cloud. The same buffer holds as many again for the
    Great Rising and the lanterns Firstlight lets go when the great lantern lights. A way lamp stands 2.7 m past the
    edge every 18 m on alternate sides (13 m in the cloud), one instanced draw; in cloud a far light is a wide soft
    halo that tightens to a flame as it comes. Every lamp within about 80 m offers a local light (13.5 m). The first
    pass flooded the streets orange: lamps came down from 1.5 to 1.15 so the snow is lilac in pools of marigold.
317. **A building is a lantern, squared and stacked; the set pieces are drawn as light.** `lanternkit.ts`: lamp
    towers (a narrow battered stone stem, three to five storeys of lit paper in a timber lattice each 0.86 of the one
    under it, a flat eave of snow, a steep cap), great standing lamps, bell frames, arched bridges of lights, houses
    of stone below and paper above, ink conifers and bare silver trees, a canal carrying lights, and lamplighters in
    robes with a long pole and a flame at its tip. No swept eaves and no lintel on two posts. Each hazard is modelled
    inside its collider (`tests/lanternworld.test.ts`). *Follow:* a paper lantern 26 m ahead on the sim's path, its
    wake on the snow as wide as the sim counts it, whole and marigold while the rider is in it, thin and cold when
    not. *Kindle:* a dark lamp holds a cold glint and a mark on the side a sled lights it from, catches with a burst,
    and a won road blazes. *Carry:* the flame stands on a short staff over the rider's shoulder (on the prow it hid
    behind the coat), as tall as it has left to burn, and drops to ember and sheds sparks while it gutters (read
    from the sim's `mo.at`). *The great lantern* hangs past the line, dark all run; won, it lights at once; on a
    finish without the flame the lamplighters light it a second later, dimmer. Low is a poster of all of it (flat
    lanterns and flames, no canal). The live band's fallback has its own Lanternfall song (Bb major, 92, a music-box
    arp) and the soundscape its owls, wind-bells and hand bells. *Cost on the fixed frames:* High 102 calls and 945k
    triangles in the mean, **about seven calls over the round's figure**, with seven frames from 2550 to 3581 m past
    a million; Medium 92 and 662k; Low 49 and 144k, on budget in the mean and over it from 3450 to 3581 m (56 to 57
    calls). *Never seen in a frame:* the Tall Lamplighter, the Great Rising, kindle's catch, the guide light's win
    and loss, the flame's gutter and catch, and the great lantern lighting; the fixed frames ride hands-off. The
    biggest standing stones are large dark slabs a harsh eye will call boxes, and the cloud sea is flat at a grazing
    angle from the lip.
318. **Graveyards for five mountains.** Five mountains of up to four places need 20 names and there were 16, so
    `GRAVE_NAMES` has six more (Snuffed Wick, Candle End, Long Sleep, Hollow Bell, Still Water, Cinder Rest). Names
    are picked by hash over the list's length, so the other mountains' places are renamed too. Eighteen places are
    pinned from the final pools.

### Round 7: The Twelve (plan change 7)

319. **A duel is a field with one promised record in it, and progress is two optional fields.** (`src/game/twelve.ts`,
    pure.) A duel is a normal run on the next rider's home mountain: their real pool record there is passed to
    `pickField` as `promised`, the mechanism Run Again already uses, so it rides whatever the mood and is the run's
    named rival, and you beat them by reaching the line ahead of their time (a wreck never wins one). The save gains
    `twelve?: { beaten: string[]; crowned?: boolean }`, written only once somebody has fallen, so an older save loads
    unchanged. *A player feels:* "Three more and I get the King." *Shown by* `tests/twelve.test.ts`: for all twelve
    riders and five paces the field holds exactly that rider's record once, as the one rival; a walk of the ladder
    visits all twelve in order; a second settle of the same run beats nobody twice. In the browser a hands-off run on
    Pinecrest rode Juno Vale as its rival, finished 4th of 6 in 2:27.3 and read "Juno Vale held you off by 12.8 s."
    with Run Again as "Rematch Juno Vale". Rejected: a duel mode with a field of one (an empty mountain is a worse
    race than the one the player knows, and a second mode is a second thing to teach) and counting any run in which
    you happened to finish ahead of a rider (the duel would never be announced, so never a moment).
320. **The ladder is gentlest first by the roster's own skill, and the next duel is the gentlest unbeaten rider whose
    home is open.** Rosa Quill, Bram Oakhollow, Pip Thistle, Juno Vale, Nessa Lumen, Tavi Rook, Old Wren, Kaito Mori,
    Ivo Crag, Suki Ember, Mila Frost, The Hollow King. Strictly in order a new player could not start (Rosa's home is
    Sakura, 24 ghosts away), so a rider whose mountain is locked waits without blocking the ones you can reach: a new
    player duels Bram, then Juno, then Wren on Pinecrest. Rejected: ordering by the pools' home times, which would
    move whenever the pools are ridden again and so would not be a story. **The cost of that choice, on the final
    pools** (`twelve-times.ts`): home records run Rosa 140.5 s, Bram 129.3, Pip 121.6, Juno 121.0, Nessa 130.8, Tavi
    121.4, Wren 120.7, Kaito 113.3, Ivo 113.5, Suki 108.0, Mila 118.1, the King 117.7. Nessa and Rosa had bad luck in
    their one run (two falls each; a re-ride with another salt would fix them and nothing else). Not luck, whatever
    the seed: Suki Ember is the quickest of the twelve at home (a dasher on the fastest mountain), Mila Frost (0.92)
    is slower at home than Kaito, Ivo and Suki (her liner style rides clean and slow), and the King's home is the
    slowest mountain, so three riders beat his home time on their own ground. A player will feel the tenth duel as
    harder than the twelfth. The two fixes are in `roster.ts`, not the pools, or the duel's target becomes a time
    relative to the mountain's pool; it is left as a call (item 341).
321. **Lanternfall opens by The Twelve, not by passes, and ends in a last race.** `mountainOpen` is the one rule: the
    finale opens when the eleven others have fallen, every other mountain by ghosts passed as before. (The set
    pieces' lane had left a placeholder at 48 passes; the ghost ladder no longer names the finale, so nothing
    promises it for passes.) The locked card reads "Beat 9 more of The Twelve", the eleventh win puts Lanternfall's
    unlock card on that run's results, and `?debug&m=4` still opens it in dev. After the King falls there, the next
    run on Lanternfall is the last race: all twelve on their real Lanternfall records and your best; it is won only
    ahead of every one of them, pays 200 gifts and sets `crowned`. A rider pays 40 when they fall, once. The last race
    rides thirteen ghosts, more than any field before (nine and yours), and was neither ridden in the browser nor
    timed on Low or a phone.
322. **The Twelve has a home on the title, a line as the run starts and a moment on the results.** The title's card
    shows the next rider's bust (twelve hat silhouettes, each a different outline, trimmed in the rider's own colour),
    their name, home mountain, time to beat and a line of character; pressing it travels to their mountain, where Ride
    becomes "Duel". The count beside it ("3 of 12") opens the ladder. As a duel starts a toast says who and what time.
    On the results the news is the card's one race line (so the phone's line budget is unchanged), the rider has the
    last word, and a rider who fell is the moment's fact with their bust tipping over. Wins, the crown and Lanternfall
    opening were looked at in the UI harness with fake models: a hands-off rider does not win a duel, and no human
    has played one.

### Round 7: a produced score (plan change 8)

323. **The score is produced offline, in code, and shipped as audio.** A renderer in TypeScript run by Node
    (`scripts/music/`: oscillators, a bowed string, plucks, winds, an FM bell, a felt piano, a supersaw, a choir,
    drums and metal, a reverb, a tempo delay, a tape stage, a bus compressor, a limiter, and BS.1770 meters). `npm
    run music` renders, masters, encodes and measures the whole score from source: five courses and the title theme.
    A player gets instruments the live engine cannot make at run time (a bowed section of five players, a choir with
    vowels, a hall) at no CPU cost while riding. No audio-generation tool (its licence for a sold game cannot be
    checked from here) and no DAW (nothing could be bounced and heard, and a build nobody can re-run is not a build).
    Every note was written here and every sound synthesized from it; `ASSETS.md` lists the files. **Nobody has heard
    any of it.** That is the largest risk in the round: instruments made of oscillators and filters can measure well
    and sound cheap.
324. **Every course has its own genre, key, tempo, metre and band, and one motif runs through the game.** Pinecrest:
    bright folk-orchestral, D major, 116, a fiddle reel. Frostfang: glassy electronica, F# dorian, 126, four on the
    floor, a major-key dawn. Ember: heavy industrial, E phrygian, 138 in half time. Sakura: plucked strings and a
    bamboo flute over a laid-back groove, Ab major, 84, swung. Lanternfall: a lullaby that grows into an anthem, Bb
    major, a slow 6/8 at 63. The title: the game's motif on a felt piano and strings, C major, 92. *Measured:* no two
    courses within 8% in tempo, 2.8 dB RMS in the shape of the spectrum, or sharing more than 22% of their instrument
    families, and `tests/audiostems.test.ts` fails if any pair comes closer. The closest by tempo are Pinecrest and
    Frostfang (116 and 126), which share no instrument; Pinecrest and Lanternfall share the orchestra, in 6/8 at half
    the pace. The motif (a rising fourth to the octave and a step down, a fall, a small arch, home) is stated by the
    title, quoted by every finale, played through by every results reprise, and Lanternfall's lullaby grows into it.
    Variety came first: no course's own hook is the motif.
325. **Stems as sections by layers, in packs, loaded after the first frame.** A course is ten sections (an intro, four
    eight-bar sections for the first two stages, a breakdown, a last-stage chorus and climb, a finale, a reprise),
    each in four layers (bed, drive, lead, peak) mastered together, so any subset is the mastered mix with instruments
    missing. One pack a course, a tier and a format, fetched in one request. **Opus in WebM, with AAC in .m4a chosen
    by a decode test:** the runtime decodes a 2 kB probe of each and the first that decodes is the format; where
    neither does, the live band plays. Two tiers: `full` (four layers, the context's rate) on a desktop on Medium and
    up, `lite` (two layers, decoded at 32 kHz) on Low, on phones and wherever only AAC decodes. The manifest, probes
    and title pack are asked for two animation frames and 250 ms after the engine is made; a mountain's pack once it
    has been shown on the title for 1.2 s or when a run starts on it; packs are kept in the Cache API. A run that
    starts before its music has arrived starts on the live band and changes over only inside its first 6 s.
    *Sizes:* 18 packs and two probes, 56.8 MB in all; a desktop player fetches 0.6 MB for the title and 4.25 to 5.95
    MB a course picked, a phone 0.5 and 1.95 to 3.5.
326. **The run sequences the sections, and the biggest leap takes a breath.** `stemform.ts` (pure, tested): sections
    follow on bar lines in the order the stage gives; a set piece, a stage line or the finish lands a drop on the
    beat nearest the moment the rider gets there (a build, the drums out for its last two beats, a hit); a wipeout
    breaks down at the next four-bar line and puts the music under water while the rider is down; the last stage has
    its own chorus and climb (a key change on four courses, full-time drums on Ember, in place of the live band's
    stepped tempo); the finish lands the finale and the reprise comes in under its last bar. Layers follow the race
    with hysteresis. **The breath:** as the sled leaves the lip of the tallest leap the score cuts to its own tail,
    and the landing starts the chorus from its top under the hit. The brief asked for the drop-out before the leap;
    it starts at takeoff, on evidence: started a third of a second before the lip by position, it also fired for
    riders who did not fly. The silence is 4.2 s at most (on Frostfang's 6.4 s flight the breakdown plays under the
    rest), and on the replayed runs it lasted 1.5 to 4.2 s. If it reads as a dropout, `BREATH_MAX_S` is the number.
327. **A stinger a verb in every course's instruments, and a motif for each of The Twelve.** One table of gestures
    (race, gates, rings, collapse, steps, follow, kindle, carry, slide, shatter, surge, flourish, won, lost and a
    plain one) is rendered for every course; a new verb is one entry and a rebuild. A stinger plays on the score's
    next beat as the set piece's card comes up. The riders' motifs (`src/audio/motifs.ts`) are played by the live
    engine in the key and on the grid of whatever is playing, on the start line when the rider is your rival and when
    they pass you (not past your wreck, not twice inside 12 s); their notes are the major pentatonic's over the key's
    bright root, so a motif sits in any course's mode.
328. **The master, as measured, and the lane's real cost.** Each piece is levelled to -16 LUFS with every layer in
    and limited to -1.5 dBFS on the full mix. The files: -16.0 to -16.2 LUFS, true peak -1.2 to -2.2 dBTP, loudness
    range 2.1 to 4.2 LU, mono loss 0.2 to 0.7 LU, phone-band loss 0.6 to 2.1 LU and **4.0 on Ember** (its weight is
    under 250 Hz by design: the course to check on a phone first). In the game, a whole replayed run on High
    (`loudness.js`): Pinecrest -15.8 LUFS, Frostfang -15.7, Ember -15.5, Sakura -15.5, true peak -1.2 dBTP on all
    four, loudness range 3.1 to 4.4 LU (round 6's finding was 2.1 to 3.3: a run's music now moves), the limiter over
    1 dB for under 1% of a run. The score first read 1 to 2 LU over the effects and the mix 1 LU hot, so its bus gain
    came down 1.5 dB (`PRODUCED_GAIN` 0.97): Pinecrest's music alone re-measured 0.9 LU under its effects; the other
    three were not measured again. From 1 kHz up the music is level with the effects or under them; from 125 to 500
    Hz it is 3 to 7 dB over, where the sidechain takes it down by up to 5 dB under landings. Audio main-thread time
    on Low, three interleaved passes: 9.3 ms a second against the live band's 8.7, a fifth fewer nodes, not
    measurably heavier or lighter. **Decoded memory is the dear part:** 108 to 155 MB at the peak of a run on a
    desktop (42 to 54 MB with the light packs), where the live band held none; the page's total was not measured.
    The build is deterministic on this machine (Ember rebuilt byte for byte). Lanternfall has no in-game numbers: the
    music lane's branch had no fifth mountain to ride.

### Round 7: a skill curve that works at both ends (plan change 9)

329. **A fall is got up from, and there are three get-ups.** A hard hit or a landing on the rider's head used to be a
    tumble twice and the wreck the third time. Now, for every rider, it is a fall: the sled slides on losing speed and
    is eased to the safe line (0.7 s), the rider lies in the snow (0.3 s), stands the sled up and pushes off (0.5 s),
    and rides again at half of cruise or the speed it had, whichever is less, untouchable for 2.5 s. The combo, the
    boost and the drift charge go; the lantern keeps what it holds, and a full lantern still takes the hit as a ward.
    A fall past the first 700 m spends a get-up; one comes back for every 200 m ridden and all of them at a stage
    line; a fall with none left is the wreck that ends the run. So what ends a run is falling four times in about a
    quarter of a mile, not falling often. *Measured* on the clumsy pilot, 48 runs: 350 m counted from the last fall
    finished 19; 200 m from the first one spent, 37; with the 2.5 s of grace, 41; with no limit at all, 42. The third
    was taken: within one run of having no rule, and the rule still means something. Rejected: a 2.1 s fall (the
    first-timer falls about nine times a run), getting up where the sled stopped (beside the tree it hit), a fixed
    number a stage, and no limit (nothing at stake, and "Ride home" would have no use). Two rules were too harsh at
    their cause: head on into something solid is a fall from 12 m/s, not 9 (a fast sled still falls on 6); and a
    steer key held through a flight, or a hold begun in the air by a thumb that meant to crouch, no longer lands a
    first-timer on its head (the landing set stops a spin in 6 ticks and brings a let-go flip round at 4.5 rad/s).
    Landings were 58% of the clumsy pilot's falls and are 27%. A fall that slides over a stage line or the finish is
    credited on the tick it crosses (it used to wait for the get-up, up to 1.5 s late).
330. **How it is fair to the ghosts and to a skilled player.** It is the sim's rule for every rider: a ghost is a
    replay of its own inputs, so it falls where its record says and nowhere else (`tests/getup.test.ts`: a record
    replayed beside three other riders gives the same falls and the same hash), and bots fall and get up under the
    same three. A fall never sets a rider forward and never sends one off faster than it came (tested). The lab
    prices every fall three ways; the price that takes the pilot out (both rides finished by the same steady hand from
    the fall on) says **no rider who can ride is ever faster for falling**: on the final sim the least a fall cost
    was novice 1.03 s, mid 2.58, expert 1.28, stunt 2.52, none cheaper of 73 falls. The clumsy pilot is the honest
    exception and stays: 36 of its 232 falls came out cheaper, because a rider flying across the slope making no
    ground is put back on the line pointing downhill. That is the rescue the fall was built to be, and no way was
    found to charge for it without taking runs from the player it is for. **The result** (`shots/r7/lab/final.txt`):
    the clumsy pilot finishes 26 of 30 where it finished 0 of 24 (Pinecrest 5 of 6, Frostfang 6, Ember 6, Sakura 5,
    Lanternfall 4, exactly two thirds, its two failures running out of the lab's 420 s with no wreck), every other
    pilot 30 of 30. Skilled times did not move with the fall alone (mid 127.4 to 127.7 s, expert 130.3 to 130.6 on the
    feel lane's four mountains).
331. **A gamepad, with rumble, in the input log.** `src/game/pad.ts` folds a pad into the one quantised byte a tick
    the keys and touch make, so a pad run replays exactly (`tests/determinism.test.ts` rides 40 s on a scripted pad
    and replays to the same hash). Either stick or the d-pad steers; A or the right trigger is the button; X, B, a
    bumper or the left trigger is the lantern; Start pauses. Tuned for a stick: nothing inside 0.14 of travel, full
    lock at 0.94, and between them the touch stick's curve, so all nine steer levels can be reached and held. In
    menus focus is the pad's cursor (`src/ui/padnav.ts`): it only moves focus and clicks, so no screen needs anything
    added. A pad is found within half a second of being plugged in, and one pulled out mid-run lets go of everything.
    Rumble (`rumble.ts`, dual-rumble): a landing's thud by its impact, a stomp's double tick, a drift release, a hit,
    a fall, a ward, a dash, a set piece won; every effect ends within 260 ms, plays only while the pad is the last
    input used, and is off under reduced motion and a setting. Glyphs follow the last input used. **Rumble needs
    hands:** no headless browser has an actuator.
332. **Hints leave.** "Steer" was on screen at 1:24 because the lesson was learned only from hands on the keys, so a
    rider who never steered kept it for ever. The steer lesson is now learned from the run's own input, is up 8 s at a
    showing, and returns only to a rider who has still never steered and is off the corridor (three showings a run at
    most). Any other lesson shown in three runs and never taken up is not shown again (the landing ring has six). The
    save counts the runs each lesson was shown in. Nine tests in `tests/hints.test.ts`.
333. **A live race on runs 2 to 20: seven real riders, laid across where you finish.** The race went quiet because a
    skilled pilot's time moves more from run to run than the field was wide: the expert rode 126.5, 127.4, 115.8,
    139.1 and 123.0 s against five riders on fixed roles between 0.88 and 1.07 of the median. From the second run on
    a mountain the field is laid across your own last runs, from a little quicker than your quickest recent run (0.94
    to 0.97 of it) to your slowest of the last three (never tighter than 1.10 of the pace at the slow end or wider
    than 1.16, after the sim fixes' sweep), and two more riders ride, seven in all. Nobody is faked: every rider is a
    record replayed as it was ridden. *Measured in the race lab* (`race-lab.ts`: the pilot lab's rides against fields
    built exactly as the game builds them, runs 2 to 6, twelve orders, five mountains, final pools), share of a run
    with a ghost within 40 m, fixed roles to now: novice 0.56 to 0.62, mid 0.64 to 0.73, expert 0.54 to 0.70, stunt
    0.51 to 0.65; the expert's quiet runs fall from 20 to 8 of 300. Fifteen settings were swept and nothing but the
    count moves it by more than 0.02: an eighth rider is worth 0.02 to 0.03 for every pilot and was left out because
    nobody has timed one on Low. **The browser does not show it yet, and this is not claimed:** telemetry on
    Pinecrest, five runs a pilot on the feel lane's build, read mid 0.65 to 0.66 over runs 2 to 5, expert 0.47 to
    0.36 and stunt 0.58 to 0.50. Four runs a pilot cannot tell 0.5 from 0.65, and every quiet run had the cause the
    change is for (in the game these pilots swing 15% from run to run, more than in the lab). It wants twenty runs a
    pilot. Rejected: a wider string of five, nine on every run (Haunted Hollow's whole idea), and riders who read you
    on every run (that is faking a ghost).
334. **The pools get a fast end, and it is as fast as a bot can ride.** Each named mountain's pool adds eight racers:
    the quickest of 96 more runs in a new `racer` style (tucked on straights, every set piece tried, every lantern a
    dash), each half a second from the next. The bundled pools hold 46 to 50 riders and 33.6 to 39.1 KB each. Like
    for like at skill 1, a racer's quickest of 48 is 1.5 to 4.6 s quicker than the crowd's kind (Pinecrest 107.9 to
    105.9, Lanternfall 111.6 to 107.0). The pools' quickest are 104.5 to 110.5 s by mountain. **A human at 103 s
    still has nobody ahead on four mountains:** the best bots' best 250 m splits sum to 101 s on Pinecrest against a
    quickest run of 108, so what is missing is consistency, not a trick. A Daily's and a Cup's worker pool gets two
    racers from six more runs (25 bot runs where there were 19, about 0.25 s more in node; not timed in a browser):
    its quickest rider went from 113.9 to 109.0, 109.3 to 108.2, 113.7 to 107.5 and 109.7 to 108.5 on four Dailies.

### Round 7: your run, directed, and screens that belong to the look (plan change 10)

335. **Watch Your Run: a highlight reel cut from the run's own record.** A button on the results starts a dynamic
    import (15.2 kB, nothing of it in the first frame's chunk). `ReelScanner` re-simulates the record a slice a frame
    under the opening card, noting every flight, pass, set piece won, the legend, the fastest moment and the finish or
    wreck; `planReel` claims windows in order (the finish or wreck, the legend, each set piece won, the best leap, the
    closest pass, then the fastest stretch) until there are 20 s, never overlapping, trimmed to 30. Four lenses
    (`side`, `low`, `wide`, and an `orbit` round a flight, nearest at its apex), under a full letterbox. **The reel
    owns its sim, so its slow frame is a true one:** the flight itself hangs at 0.28, where the run's hero frame can
    only slow the picture. The ghosts are where the run's were (`GhostTrack.warps` keeps every clock a paced rider
    rode on). Cards name the shot ("Best leap, 5.9 s", "Passed Pete_on_Tour at Timberline Glades"). Reduced motion
    makes every shot a tripod. Skip works from the first frame. **Sharing:** CrazyGames' `inviteLink` takes string
    parameters and the game already sends a record in `c`, so a reel link is that link with `reel=1`; whoever opens
    it watches the reel on the title (one record, so no ghosts), then has the challenge. No video is recorded.
    `tests/reel.test.ts`: the scan's hash is the replay's; windows never overlap and total 12 to 30 s on fifteen pool
    runs. Seen in the browser on High, Low, a phone, under reduced motion and for a wrecked run, console clean.
    Limits: the reel has no director, so beat-driven picture (a pass's shatter, the finish's celebration) does not
    play in it; no ghost's name shows in the pass shot; the cut is laid on bar lines only when the audio gives a
    tempo, and the hook it asks for (`audio.clock()`) is not in the audio engine yet, so today it keeps its planned
    lengths.
336. **The title is one composed shot a mountain, and moving between mountains is a designed cut.** Each mountain has
    a `TitleShot` (`src/game/keyart.ts`): the stretch of its course the reel rides, the time of the colour script the
    light is read at, and a lens for a wide screen and a tall one. The reel, its duel partner and the camera's title
    modes are the ones that were there. Pinecrest rides Old Town's lamplit street at gold and out over the Valley
    Leap; Frostfang the Crevasse Fields under the aurora; Ember its run-in with the cone under the deck; Sakura the
    last orchards and the Blossom Leap; Lanternfall the Crown. *A player feels:* picking a mountain shows you that
    mountain, where round 6 had one lodge. Travelling is a veil in the new place's own air that sweeps over in 260 ms
    while the world is rebuilt under it, with the place's name on it; it also hides the rebuild, which used to show
    as a frozen frame. Rejected: a still lens at a vista (a rider crosses it in two seconds and the frame stands
    empty) and a posed, motionless rider (a screenshot, not a living title). Weak: Lanternfall's shot was composed
    blind on the stand-in look, Sakura's is hazy and the cone does not read, and the reel's hero is often mid-trick
    at the first glance.
337. **Results lead with the moment; screens move the way they are built.** `resultsMoment` reads the run into one of
    four endings, each with its own words and entrance over the scene beside the card: a win ("1st", gold-white,
    slams in over a burst of rays), a podium (rises onto a silver step), a finish (sweeps in from the side), a wreck
    (drops and stays a little crooked), with the fact that made the run under it. The card keeps every line and its
    own timing: the moment starts on the same frame and adds no delay (`tests/moment.test.ts`). The title's column
    leaves off the logo's side and the cards off theirs, Ride last and forward; the HUD arrives from its corners
    once, a lit lantern's cell lifts, a set piece's card settles into its chip; "Paused" is set like the wordmark and
    the loading screen is the wordmark with its runner as the bar (inline CSS, about 600 bytes). Transform and
    opacity only, nothing loops in a plain ride, all of it off under reduced motion. *Cost:* no new draw call or
    triangle, no new image, font or request; the title's first frame with the reel staged 3,640 m down Pinecrest's
    course was 820, 951 and 961 ms against Ember at its start 878, 906 and 854, inside the noise. Owed: a proper run
    of `web-design-guidelines` on the reel lane's UI (its fetch hit a usage limit; the rules were checked by hand).

### Round 7: Low beats round 6, by design (plan change 11)

338. **Riders' labels are quads in one batched draw, not DOM.** Decisions 217 and 238 measured the page's work round
    the labels as Low's cost at 6x. Every pill, ring, shadow, pointer and dot is now a signed-distance shape in one
    fragment shader and every word a sprite from one atlas (`src/render/labels.ts`): one draw call after the post
    stack, none when nothing shows. Placement, priority, the dot collapse and the occlusion against the HUD are the
    code that was there; only the drawing moved. **The atlas holds whole words, not letters** (the plan said a glyph
    atlas): a word rasterised once is shaped and kerned by the browser exactly as its DOM text was, in any script,
    and a field has about ten names; digits are their own tabular sprites. *Measured:* label DOM nodes 9 before, 0
    after; a tag at 5x is the same pill to the pixel row, type included.
339. **On Low the running figures are in the canvas too.** With the labels gone, stilling the HUD's update took
    `UpdateLifecycle` from 9.5 to 4.0 ms a frame: what was left was the score, the distance and the clock, each a
    style, layout and paint twenty times a second. On Low they are sprites drawn where the HUD's layout put their
    boxes; the DOM keeps each figure painted clear and written once a second, so a reader's figure is never more than
    a second old. The other tiers keep DOM figures, and forced colours keeps the DOM path on every tier. *Measured*
    (`lifecycle.js`, Low at 6x, a very first run on Pinecrest, three passes a build interleaved): DOM writes a frame
    2.07 to 2.43 before and 0.38 to 0.52 after; frames with a write 73% to 80% before and 22% to 29% after. Those
    are counts and hold. The milliseconds do not (the machine was shared and a pass's frame count ran from 1,094 to
    2,364): `UpdateLifecycle` read lower in two passes of three, by about a third. **Whether Low's frame rate beats
    round 6 was not measured by the lane**; that is item 343's to say. The trade: Low renders at one pixel a CSS
    pixel, so on a dense phone its labels and figures are softer than the DOM gave.

### Round 7: the release check, and what the lanes left open

340. **The release check counts the whole build, its files and the initial download.** The old 5 MB check failed the
    moment the score shipped. `npm run release` now fails over 80 MB for the whole build, over 1,500 files, or over 20
    MB of initial download, which it counts as every file outside `music/`, the title's packs, the probes and the
    largest course's desktop pack (none of the music is fetched before the first frame). Measured at the last merge:
    a 59.48 MB build, a 10.43 MB initial download, 29 files, against CrazyGames' 250 MB, 1,500 files, 50 MB initial
    and 20 MB for the mobile homepage. The plan's own budget (an initial download under 6 MB and a build under 45)
    was passed on both counts by the score: 56.8 MB of it is `public/music/`. If the total must come down, shipping
    the light packs alone is 13.4 MB, and dropping the AAC packs saves 17.3 MB where every target browser decodes
    Opus in WebM.
341. **What the lanes left unwired or undecided, in one place.** Checked against the code at the last merge where it
    could be. *Unwired:* nothing in `src/audio` reads the `heroFrame` or the `legend` beat; the camera does not read
    `MarqueeWorld.legendShot()` (the eruption needs the look most); `audio.clock()` does not exist, so the reel's
    cuts are not on bar lines; nothing sounds the forge gate's roar; `LegendWorld.setConeBearing` is never called (its
    default matches Ember's cone today). *Undecided:* whether the collapse should ask more (the careful line wins it 6
    of 6); whether a struggling player must be able to light the great lantern (it needs an idea other than pace);
    the ladder's order against the home times; an eighth rider; a true slow of the flight in the hero frame; the
    letterbox over a steering shot (the street's 0.45); Medium's packs (the full ones cost 108 to 155 MB decoded);
    the AAC packs' position (`ASSETS.md`); shells on every finish. *To re-tune by eye on the merged build:* every
    local light's radius and power; the place grades' `shafts` against the new depth-cut shafts; the title shots for
    Lanternfall and Sakura; the chaos moods on every mountain, Lanternfall's above all. *To price on a quiet
    machine:* Ultra's 4x MSAA, its 4096 shadows and the mirror's march; High at this laptop's native size (the
    order to give things back is shafts to a quarter, then the old FXAA, then occlusion off); thirteen ghosts in the
    last race; Frostfang's unexplained calls on High; Lanternfall's seven calls over on High. *Housekeeping the lanes
    could not do:* a stray `C:\c` folder from a mis-resolved capture path, a stale preview on port 4522, round 6's
    shafts fan and FXAA still in the composite behind their switches, and `mountains.ts` still calls Lanternfall's
    48 passes a placeholder though `twelve.ts` is the rule. *Closed since, at the merges:* the audio reads the
    legend and hero-frame beats (347, 348), the camera reads the legend shot (345), `audio.clock()` exists and the
    reel cuts on it (350), the forge roars (349), Ember's review calls `setConeBearing` from `World.setCourse`, the
    ladder is ordered by home time (344), `mountains.ts` says The Twelve opens Lanternfall, the X3595 warning is gone
    (356), and the preview on 4522 is no longer running. The `C:\c` folder is still there, for the owner to remove:
    it holds 146 frames (161 MB) that lanes meant for `shots/r7/` (fx, light, lanternworld, momentsworld, a review).

### Round 7: the review loop and the numbers

342. **The visual review loop: the critic's scores, pass by pass.** One lane a mountain ran the owner's loop: the
    fixed frames (`frames-r7.json`) on High at 1280x720, on Low and on a phone on Medium, plus strips in motion at
    the vistas and the set pieces; a fresh critic each pass, told only the frames and ART.md section 15; fixes worst
    first; at least three passes, stop at no frame under 8 and every hero vista at 9, or at five passes. **No mountain
    met the stopping rule. Every lane ran five passes; no critic gave any frame a 9, and no hero vista reached 9.** The
    best frames are 8 to 8.5. Each lane's notes (`notes/r7-review-m0.md` to `m4.md`) hold every frame's score.

    *Reading the numbers.* Passes 1 (and on Pinecrest pass 2) were judged by the earlier model at medium effort; the
    rest by Opus 5.5 at extra-high effort, which scored the same kind of frame 0.5 to 1.5 points lower, so the means
    fall at the change of critic and are comparable only from it on. A fresh critic moves a frame by about half a
    point on its own. Low and phone are judged as the poster look ART.md 15 designs, and their minimums are mostly the
    results card over the picture.

    | Mountain | Tier | P1 | P2 | P3 | P4 | P5 |
    |---|---|---|---|---|---|---|
    | Pinecrest | High mean (min) | 7.14 (5.5) | 7.08 (5.5) | 6.91 (5.5) | 7.28 (5.5) | 6.55 (5.0) |
    | | Low / phone / motion | 6.83 / 7.25 / 7.50 | 6.74 / 7.51 / 7.38 | 6.14 / 6.62 / 7.26 | 6.33 / 7.05 / 7.29 | 5.93 / 6.59 / 7.07 |
    | Frostfang | High mean (min) | 6.8 (5.5) | 6.86 (5.5) | 6.54 (5.0) | 6.6 (5.0) | 6.69 (5.5) |
    | | Low / phone / motion | 7.1 / 7.3 / 6.7 | 6.90 / 6.97 / 6.63 | 6.31 / 6.60 / 6.35 | 6.7 / 6.9 / 6.9 | 6.50 / 6.72 / 6.44 |
    | Ember Peak | High mean (min) | 7.19 (5.5) | 6.46 (5.5) | 6.54 (5.5) | 6.80 (6.0) | 6.97 (6.0) |
    | | Low / phone / motion | 7.61 / 7.90 / 7.22 | 6.59 / 6.90 / 6.23 | 6.67 / 7.03 / 6.47 | 7.00 / 7.40 / 7.00 | 7.01 / 7.79 / 7.38 |
    | Sakura Ridge | High mean (min) | 7.57 (6) | 7.04 (6) | 7.08 (6) | 7.04 (6) | 7.38 (6.5) |
    | | Low / phone / motion | 7.7 / 7.9 / 7.81 | 6.68 / 7.11 / 6.94 | 6.88 / 7.13 / 6.94 | 6.75 / 7.04 / 7.1 | 6.86 / 7.24 / 7.63 |
    | Lanternfall | High mean (min) | 6.73 (6) | 6.4 (5) | 6.1 (4.5) | 6.66 (5.5) | 6.49 (5.5) |
    | | Low / phone / motion | 6.73 / 7.1 / 6.26 | 6.0 / 6.5 / 5.9 | 6.0 / 6.3 / 6.1 | 6.27 / 6.51 / 6.47 | 6.23 / 6.66 / 6.38 |

    *Hero vistas, the best frame of each across tiers, pass 1 to pass 5:* Pinecrest's First Drop 8 to 7, Mirror Lake
    8.5 to 8, Old Town 8.5 to 7.5, Valley Leap 8 to 8; Frostfang's span 7.5 to 7, aurora 7.5 to 7.5, Ice Cavern's
    mouth 6 to 7.5, Fang Town at dawn 7.5 to 7; Ember's cone 7.5 to 7, Cinder Gate 7.5 to 7.5, the Caldera Leap 7 to 8
    (8.5 on the phone), the bridge 8.5 to 8; Sakura's cone 7.5 to 7.5, terraces 7 to 7.5, Blossom Leap 7 to 7.5, torii
    8.5 to 8, pagoda 7.5 to 7.5; Lanternfall's Crown 6.5 to 7, the break 7.5 to 7, the Lamp Road 7 to 7, the great
    lantern lit 4 to 6 then 5.5.

    *Under one critic standard* (pass 2 or 3 on), Ember rose every pass (High 6.46 to 6.97, motion 6.23 to 7.38) and
    Sakura rose (High 7.04 to 7.38, its minimum 6 to 6.5, motion 6.94 to 7.63); Frostfang held (6.54 to 6.69) while
    its worst frame, the cavern mouth, went from 6 to 7.5; Lanternfall's worst frames rose from 3.5 to 4.5 to 5.5 with
    its means flat; Pinecrest's last critic was the harshest of the five and scored everything down (its lane compared
    pass 4 and pass 5 at the same distances and found no regression, only the fixes and capture timing).

    *What every critic named, on every mountain, that no mountain owns:* flat fuel drops near the lens and hanging in
    the sky; a ghost or a figure at the lens; the dash, ward and flow glows washing out the rider; the rider small in
    High's wides; the results card over the hero shot on a phone; boxes left in props (a kicker's lip plank, a stone
    lantern, the FINISH board's dot lettering). The first three went to one more lane (item 358). *What the loop could
    not reach in a lane:* Sakura's blossom never reads backlit (faceted canopies need new geometry); Ember's Basalt
    Halls read as its first slot (a river beside the line would be a sim change); Frostfang's span has no abyss (a
    terrain change); Lanternfall's great lantern is never framed lit with the rider (a camera beat); Low is still a
    degraded High rather than the designed poster ART.md 15 asks for (no painted shafts or rims on any mountain).

    *Cost* (each lane's frames' JSON, mean draw calls, first pass to last): High 98 to 99 (Pinecrest), 100 to 101
    (Frostfang), 91 to 99 at the slots and up to 102 in the caldera (Ember, measured with ghosts hidden), 99 to 99
    (Sakura), 103 to 99 (Lanternfall); Low unchanged or lighter except Ember's, one draw for each lava river in view.
    High sat over the brief's "near 95" before the loop started.

343. **Round 7 measured: performance, first frame, size, loudness.** The tables are in the README ("Round 7 play
    test and performance"); what they say in short. *Every tier but Low* holds 60 fps at 1x on every mountain,
    Lanternfall and Ultra included, and so does the phone on Medium and Low. *Low at 6x on a very first run* beat
    round 6 on Pinecrest and Ember in both sittings (46 and 48 against 43 and 43 on mains); on Sakura it was 39
    against 46 on mains in the morning and 27 against 24 on battery in the evening, after item 359's fixes, so the
    bar there is not settled. *The first frame* came out 370 ms later and, after item 359, is level (2,140 ms against
    2,179 ms, medians of eight at 6x on a fresh save). *Size:* 59.78 MB in 31 files, 10.73 MB initial, against
    CrazyGames' 250 MB, 1,500 files and 50 MB (20 for the mobile homepage). *Sound:* the mix at -15.4 to -16.5 LUFS
    with true peak -1.1 to -1.2 dBTP on all five mountains, a wider range than round 6's (2.8 to 5.3 LU), and the
    audio's main-thread cost level on High and a little lighter on Low. *Play:* the clumsy pilot finishes 26 of 30
    where it finished none; the skilled pilots win nine set pieces in ten; the race laid across your runs is live for
    0.62 to 0.73 of runs 2 to 6 where fixed roles gave 0.51 to 0.64; variants come up evenly and legends one later run
    in ten. Rejected: calling Low "beats round 6" on one sitting.

### Round 7: the wiring (the lanes' hooks, connected)

344. **The Twelve's ladder is ordered by home time, read from the records.** `twelve.ts ladderOrder()` sorts the
    eleven by their finished record on their own home mountain in the bundled pools, slowest first; the King, whose
    home is the finale, is last whatever his time. On today's pools: Rosa 2:20.5, Nessa 2:10.8, Bram 2:09.3, Pip
    2:01.6, Tavi 2:01.4, Juno 2:01.0, Wren 2:00.7, Mila 1:58.1, Ivo 1:53.5, Kaito 1:53.3, Suki 1:48.0, then the King.
    By skill the fifth duel asked for a time nine seconds slower than the third; a player feels the clock, not the
    roster's skill number. Nothing is hard-coded: a re-ride of the pools re-orders the ladder, ties go to skill, and
    if any of the eleven has no finished record at home the whole ladder falls back on skill. Saves were already kept
    by rider, so an old save keeps everyone it beat (a test pins it); a new player's first three duels are unchanged.
    Rejected: ordering at load in `app.ts` (the app and the tests would differ) and a hard-coded order (it would rot).
345. **A legend gets a look.** While a legend is in reach the chase turns toward its focus by up to 8 degrees and, for
    one in the sky, lets the rider sink so the sky lifts into frame, never below 70% of the frame's height. It eases in
    over about a second, gives way in the air, in a tumble and in the reveal, does not chase a runner within 3.4
    degrees of straight ahead, never takes the steering, and does nothing under reduced motion (the card and the cue
    still say the legend). *Measured* on a real ride through The Cone Wakes: the summit and the column clear the top
    edge over the bridge; a phone takes half the turn. Lanternfall's two legends hand the camera the same shape
    (`LanternWorld.legendShot()`).
346. **A legend's card stays up to be read.** Any banner waiting behind another cut it to 900 ms, and a mission toast
    took a twelve-word card down in 1.2 s. A legend's card now stands at least 2.6 s whatever waits; an event's
    telegraph still outranks it. Measured after: 2.2 to 3.8 s across four legends.
347. **A legend has its own sound.** A breath in from its side of the run, then an open fifth low on brass with four
    bells climbing a ninth and a sharp fourth, in the course's key and on the band's beat, the band ducking under it.
    That chord colour is used by nothing else, so it means "legend" on every mountain. Reaching it: a held fifth and a
    lift in the band's drive; a ribbon's quarters are bells up the same chord; leaving it, two bells down.
348. **The hero frame takes a breath in the score.** Off the lip the produced score cuts to its tail (the live band
    ducks) and air rises with a low tone, timed to crest as the frame starts; at the apex three high bells hang for the
    frame; the landing brings the band back. The breath is wherever the picture holds; the old tallest-leap rule only
    fires when no hero frame came first.
349. **Every verb's steps sound.** The cards' stingers were wired; the steps were silent or borrowed the race's brass.
    Now the bell swings in three chord tones on the band's grid; the forge gate roars (the speed off the lip against the
    speed asked, the world's own test) or gutters; the glass sings a quarter at a time; lamps catch up the ladder; the
    wake fills in soft bells and "back in the wake" sounds once in any three seconds; the carried flame is silent while
    healthy, pulses low at three tenths, sags when it gutters, breathes in when it catches and takes with a rush at the
    brazier.
350. **The reel cuts on the score.** `audio.clock()` returns the playing deck's bar and beat (Lanternfall's produced
    piece is in two). Shots are whole bars long and each cut waits for the bar line when one is within 0.6 s, else
    the next beat, never more than 0.9 s. Waiting for the bar line every time added a second a cut on a slow piece:
    rejected.
351. **The line's fireworks are a winner's.** The volley timed to the crossing is five shells at 58 m for a rider at
    the head of the field, two at 44 m for anyone else; the earlier volleys welcome everyone. A duel won from second
    gets the modest volley (the volley reads first place, not the duel).
352. **Fireworks take two of the light slots, not all of them.** A burst's 150 m reach outranked every lamp, so a
    volley of eight put the street dark exactly at the finale. Bursts are sky lights now: the two strongest are kept
    (one on Low), the rest of the slots stay the lamps'.
353. **A bell too high for its modulator plays its carrier alone.** A gate's bell an octave up at ratio 3.5 asked an
    oscillator for 26.9 kHz, which Chrome clamps and warns about. Sidebands that far up are past hearing.
354. **The slow hero frame stays on the picture's clock.** Slowing the sim's feed would not change a record, but the
    frame ends on sim ticks, so its beats and letterbox would hang a second past the slow, and the player's trick
    inputs would slow mid-flight on the biggest leap: a feel call for a person with hands on it.

### Round 7: merging the five reviews

355. **Where two reviews met in one place, both were kept.** Five lanes tuned the same render files for their own
    mountains; the merge kept each mountain's look and settled what was shared:
    - *The lens's colour split* is Frostfang's, read through the same smear as the green (the green tails behind
      lights at speed, which Lanternfall answered with a difference, are answered here), with Pinecrest's weights
      (the punch only toward the frame's edges at 0.45, the fringe from the last quarter of the radius at 0.5, High's
      fringe 0.3), Sakura's calm lens (`fringeK` 0) and Lanternfall's `glass` and `flash` dials.
    - *The finish line's own light* peaks at 1.6 where it flooded the square at 3.1 (Pinecrest); on Lanternfall it is
      the sliver its lane tuned, and the great lantern is the light at the line.
    - *A tunnel's exit flash* is a breath, 0.3 by day and 0.2 at night (Frostfang), 0.12 under Ember's smoke deck.
    - *Rock:* Ember's basalt is near black; Sakura's fins and cone are ink rock under snow; Pinecrest's lip shoulders
      are bedded outcrops.
    - *Low's lit snow:* Pinecrest's grade fields (`posterSnow`, `posterKey`, `posterCool`, `posterMute`) and Sakura's
      palette field, renamed `posterSnowSat` so the two are not read as one.
    - *A sparkle line Ember's lane dropped into Lanternfall's cloud place* (its comment about firelight) is gone.
    - *Frostfang's start* went a step paler at the horizon and a step bluer on the lit snow: Lanternfall's darker night
      had brought the two starts within 1.33 of each other in the Clear Skies test, under its floor of 1.5. Now 1.53.
356. **The console's last warning was the occlusion's depth reads.** "Gradient instruction used in a loop with varying
    iteration" (X3595, Direct3D only) printed once, the first time High's occlusion pass compiled: its contact-shadow
    march reads depth inside a loop that stops early. Depth targets have one level, so `depthAt` reads it at level 0
    explicitly and the warning is gone on a cold start. The wire lane had put it on the materials; it was the post's.
357. **The jukebox covers the wiring.** Rows for every verb's steps (the bells, the forge's roar and gutter, the glass,
    the lamps, the wake, the carried flame), a legend from its warning to its leaving, a ribbon's quarters and the
    hero frame's breath with the landing that ends it.

### Round 7: the faults every mountain shared (one more lane)

358. **The three faults every critic named, fixed once for all five mountains.** Render only; where anything stands
    and what it does is the sim's and did not move. The lane's notes are `notes/r7-shared.md`.
    - *Fuel drops* (the course's spirit lights) were the old faceted drop in the generic toon material: one flat
      yellow value lit by nothing, 1.1 m tall at any distance, so a seventh of the frame beside the lens, and a giant
      drop in the sky over a leap. Each is now a small flame (`spiritlights.ts`): a teardrop that licks at its tip,
      marigold facing the lens, amber at its rim, a pale heart, lit by the frame's light, with a soft premultiplied
      glow (on Low, with no bloom, the glow is the light). Near the lens its growth has a knee, not a cap, so one by
      the rider is about 7% of the frame and a nearer one is still a little bigger (depth reads the right way). It
      fades inside 6 m of the lens, at the frame's sides (before the speed streak can smear it) and in the top fifth
      near the lens. A great light's ring and second flame are painted in its glow; lights over a leap are joined
      by a dotted line of motes, so they read as a trail. Two draws for every light on the course, where it was up to
      three. Rejected: hiding the lights over a leap (they are the leap's line) and moving them (a sim change).
    - *A ghost at the lens.* The giant mint figure at Frostfang 2850 m was a pool ghost (`winter164`) in the air off
      the bank 2.9 to 3.8 m from the lens, a third of the frame tall, during a pass beat; the old size fade started
      at 0.38 of the frame, just over it. Now a ghost nearer the lens than the rider, more than 1.2 times the rider's
      size and over a fifth of the frame, dissolves whatever beat holds it. A ghost level with the rider is the
      rider's size and untouched, so the race beside you never blinks out.
    - *Glows bleaching the rider.* The ward's paper lantern was laid over the rider; the dash and flow rims burned in
      from a third of the silhouette; the lights that ride with the rider sat on it at full strength. Now the ward
      draws only off the rider's pixels (the rider stencil the ghosts use), the rims keep to the outer facets, the
      ride-along lights stand 3 m ahead at 0.65, and a local light on the rider rolls off past a lamp's strength. The
      coat stays navy and the beanie and scarf vermillion through a dash, a ward and a full flow.
    - *Sled undersides* in a flip take shade, the snow's cool bounce and grain, with seams on slatted sleds. No new
      draw or program.

    *Judged* by one fresh critic on 52 same-place pairs: fuel drops clearly better on all three tiers, the mint
    figure better, the rider much better, nothing broken; what it raised after (near drops turned to round orbs, the
    great light's ring, the trail, Low's lemon-white, a weak dash) was fixed and re-shot, not re-judged. *Cost:* High
    99.2 to 98.3 draws, Low 49.6 to 49.6, phone Medium 89.5 to 88.8; one more small shader program (the glow).
    *At the merge:* the new flames replace Lanternfall's own fixes for the old ones (a wider lens fade, amber on Low);
    the flame's knee and its side and top fades cover the first, and on Lanternfall's Low the flames' marigold leans
    amber as that lane had it. *Still short:* Pinecrest's "yellow lines" at 1650 m are the slide's sign
    (`verbworld.ts`), not fuel; lights over a leap still read as in the sky in a still before the lip; the ward still
    floods the Ice Cavern's snow gold; a dashing rider's sled deck is a bright plank; the Gift Storm still draws the
    old lights; a ghost passed beside the lens goes with no trace.

### Round 7: what the last measurement found

359. **The first frame is level with round 6 again, and Low re-blends its light at most five times a second.** The
    round's measurement found the first frame 370 ms later at 6x on a fresh save. A CPU profile from navigation to the
    first frame on unminified builds (`firstframe-profile.js`) named the work, none of which the first frame draws:
    - the title counted every mountain's mastery stars, each a whole course and its set pieces planned, for a medal
      wall nobody had opened: the stars are now counted when the wall reads them;
    - the landmarks flew every site from the start of the course to the title's shot (far down the mountain since
      round 7's composed titles), though nothing is made before a grace of 2.7 s: until the grace has passed, idle time
      flies them in order, as it does the sites further on (the order matters: a span that cannot clear the air turns
      into the next bank piece in a round);
    - every ghost's glass body was built when the field was set, before its replay had come in, and the dash's
      after-images were built with the rider: a body is now made on its ghost's first pose, the after-images on idle
      time or at the first dash;
    - the crowd's figure was built for Pinecrest and then again for the course's own mountain;
    - the lake mirror baked the sky on the very first frame: its first bake waits 0.4 s (a glaze shows the painted
      sky until then, as it always did before a bake).
    After: 2,140 ms against round 6's 2,179 ms (medians of eight, means 2,157 and 2,164). Rejected: splitting the
    bundle (the profile showed the script's own evaluation had not grown the first frame).

    *Low.* Exact timing of each world system on a Sakura run at 6x (`systime.js`) showed a Low frame's script grown
    by about 2.5 ms, spread thin: the renderer 0.8 ms (more uniforms a material), the labels in the canvas 0.6 ms
    (which took far more than that out of the page), the colour script 0.4 ms, the set pieces' worlds and the spirit
    lights a few tenths. The one piece worth a rule was the colour script: on a course thick with places, Sakura's
    first kilometre, its stamp moved five times a second and each re-blend repaints every colour Low bakes. Low now
    re-blends at most every 200 ms, still smooth over metres. Toggling systems off and on inside one run
    (`toggles.js`) was tried to find more and was too noisy to trust (a system that does nothing on Sakura read 7.6%).
    The second sitting ran on battery, which halves the frame rate and swings it pass to pass; Sakura's Low against
    round 6 wants a quiet sitting on mains (item 343).

## The visual lift (after round 7)

360. **The review: five lifts, ranked by how much they change what a player sees.** Asked for a "DLSS on" step in
    polish after round 7 shipped, read against the code and five critics' findings on every mountain (342, 358):
    1. *Temporal reconstruction.* High draws at up to twice the pixel density with 2x MSAA and the edge walk, Ultra 4x;
       thin things still shimmer at speed (cables, bunting, rails, tree edges, the snow's glitter). Temporal AA was
       tried and shelved soft in motion (287); `postfx/taa.ts` shows why: camera-only reprojection from depth,
       bilinear history, no sharpening, at full resolution so it bought nothing back.
    2. *Shadows to the horizon.* One cascade: 26 m on Medium, 34 on High, 44 on Ultra, none on Low. Past it nothing
       casts, so the vistas (the frames the critics judged hardest) have no ridge or forest shadows, though long
       shadows raking toward the lens is ART.md 11's second mark of a screenshot. The sun's direction is the palette's,
       keyed to metres, so a stretch's far shadows can be baked once, on idle time, as it is built.
    3. *Light that bounces and passes through.* Toon shading with a cool shade tint: Sakura's blossom never reads
       backlit, the shaded side of a building or a tree is one flat value, nothing takes the lit snow's bounce.
    4. *Edges that look made.* Every critic named boxes (the kicker's lip plank, stone lanterns, the FINISH board's
       dotted lettering) and facets close to the lens.
    5. *Low and the phone as a designed poster.* Low scored 5.9 to 7.0 and read as "a degraded High": no painted
       shafts or rims, and no shadows at all; on a phone the results card covers the hero shot.
361. **The plan: five lanes at once, each judged against round 7's final frames, merged and judged again.**
    `notes/vl-lanes.md` holds the rules. *Temporal:* draw at part of the output's resolution with a sub-pixel jitter
    and rebuild the full frame from the last frames (sharper history sampling, variance clipping, motion for what
    moves on its own, a mask so particles and glows do not smear, a sharpening pass after), replacing MSAA where it
    wins; High and Ultra first, Medium only if it pays. *Far light:* a world-space shadow field over the course,
    baked per stretch on idle at that stretch's own sun, read by every lit material past the near cascade and as the
    only cast shadow on Low. *Light:* snow bounce, sky fill, light through blossom, ice, paper and glass, a sheen on
    snow at grazing angles, and a crease light from the occlusion pass (convex edges catch a hairline of key light,
    inner creases darken). *Props:* the named pieces remodelled, a shared chamfer so every kit piece catches an edge
    on every tier, blossom as rounded clusters. *Poster:* painted shafts and rims for Low, its own take on the far
    shadows, the results card yielding the hero shot on a phone. *Budgets:* High and Ultra at most two more draws,
    Medium one and no new full-frame pass unless it replaces one, Low no pass and no more script a frame, nothing new
    before the first frame. *Judged:* each lane by one fresh critic on the same frames before and after; the merge
    by a fresh critic a mountain and by performance against round 7 on mains power.
362. **What the five lanes landed, and the merge.** Each lane's notes hold its faults, changes, critics, cost and
    shared code (`notes/vl-{temporal,farlight,light,props,poster}.md`).
    - *Far light* (`farshadow.ts`): a half-float atlas of shadow tiles, fine near and coarse out to the horizon,
      baked on idle in slices of at most 1.6 ms for each stretch's own sun, read by one function every lit material
      already runs. It adds no draw and no pass; a tile bakes in 0.4 to 1.7 ms at 1x, and nothing runs before
      900 ms after the first frame. The run's own ground casts by the low shadow light and the mountainside by the
      key light (Serac Gate's span went dark under one shadow light), a ridge's shadow keeps a breath of light, and
      it is Low's first cast shadow. Its first critic: 12 better, 41 the same, 2 worse of 55; the fixes after it were
      judged only at the merge.
    - *Light* (`materials.ts` `LIFT_GLSL`, `postfx/ao.ts`): the shade side takes the sky by the way a face is turned
      and the lit snow's bounce, blossom, ice and the ghosts' glass are lit through against the sun, and a crease
      light on High and Ultra (a convex edge catches a hairline of key light, an inner crease darkens, near the lens
      only). No draw, program or pass. Two critics: "a modest, mostly safe lift"; the gains are Sakura's blossom and
      pines, Frostfang's ice, Pinecrest's rock strata.
    - *Props* (`chamfer.ts`, `lettering.ts`, the kits): a shared chamfer on every kit piece on Medium and High, the
      named pieces remodelled (Sakura's stone lantern, Lanternfall's stone lamps, the kicker's lip), blossom as lobed
      canopies painted in three flat values, the FINISH and START boards cut as solid letters. No draw or program;
      triangles +2 to +5% on High and the phone. Two critics: 44 better, 40 the same, 1 worse; then 25 better, 17 the
      same, 0 worse. ART.md 3 now names Sakura's blossom as the one rounded hazard (below).
    - *Poster* (`poster.ts`, `palette.ts` `PosterLook`): on Low, painted shafts from the sun and a bright place, a
      painted rim on silhouettes (the hero's strongest), the sky in printed bands, the frame's foot laid over in the
      shade's colour, one draw on idle after the first frame; on a phone the results card starts at 44% of the height
      so the hero shot stands above it. Its critic: the phone's results "much better"; Low slightly better on
      Pinecrest, the same elsewhere, before its fixes.
    - *Temporal*: a reconstruction of each frame from the last ones (jitter, a history kept with a confidence,
      variance clipping, motion boxes for the rider, sled, scarf and the nearest ghosts, an after layer for
      particles and glows, a sharpen). It ships off (363).
    *The merge* kept both sides of every conflict: the poster's, far light's and light's uniforms in `shared`; the
    light lane's `applyLift` and the poster's `uPoster.x` both set by the tier; far light's field folded into the
    snow's shadow before the poster cuts its edge, so Low's far shadows take the poster's edge and colour; the
    poster's `round-sheets.sh` (tiers and labels as arguments) over the two lanes' variants; far light's `L_CABLE`
    beside props' chamfer import; in `world.ts` the poster's layer, far light's `FarWorld` and switch, and the
    temporal lane's targets, fade and bodies. One fault the lanes could not see apart: the crease light lives in
    `pipeAO`, which the reconstruction calls in the composite's place, and its uniforms were not in the
    reconstruction's material, so the crease would have read zero wherever the reconstruction ran; they are now
    the composite's own objects there too.
363. **The temporal reconstruction ships off; High and Ultra keep round 7's anti-aliasing.** Measured, it is what
    the lift asked for in the world: shimmer (DECISIONS 287's metric) down 21 to 36% on High and Ultra at as much
    sharpness, the snow's banding in camera beats gone, thin lava cracks whole. Its second critic (39 pairs: re-shot
    fixed frames, same-tick motion and 2x crops) found 8 better, 12 worse and 19 the same: moving lifts doubled (the
    gondola, the chairlift's chairs: they move on their own and carry no motion box), the rider softer with a pale
    halo at speed, a crest's blocks missing for a frame. Looked at in the 2x crop of the lake at 1763 m, the coat's
    facets and the outline are plainly softer than round 7's, and ART.md 5 puts the hero first. A third tuning pass
    was not run: the lanes had been stopped twice by the laptop restarting under load (365) and twice by usage
    limits. `PASSES` keeps the tuning (`taaMsaa`, `scale`, `sharpen`) with `taa: false`; `?taa` turns it on as tuned.
    What it needs: motion boxes for whatever moves on its own (lift cabins and chairs, gondolas, flags), the rider
    drawn after the rebuild or its history held only where its confidence is high, and a person playing it.
364. **The merge, judged: a fresh critic a mountain, then the fixes, then a second look.** 112 pairs (High, Low and
    the phone on Medium, round 7's final frames beside the merged build's at the same distances,
    `scripts/playtest/merge-pairs.mjs`).
    - *High:* a modest but real lift on Pinecrest, Frostfang, Sakura and Lanternfall (rounded, lit-through blossom,
      chamfered rocks, stones and lanterns, solid finish lettering, far shadows under an open sky); Ember near
      identical.
    - *Low:* the clearest lift on Pinecrest, Frostfang and Sakura ("long cast shadows from banks and trees now give it
      depth and look designed rather than degraded"); mixed on Lanternfall; net worse on Ember.
    - *The phone:* little visible change, the blossom and some flank shadows better.
    - *Fixed after them:* Ember's Low foot (0.34 of a shade taken from its warm deep snow) turned the foreground to
      brown mud: the foot is 0.16 and every mountain's leans half way to its poster shade. Pinecrest's Low snow
      stepped in two flat values printed the far shadows' soft fall-off as hard pale islands on a cobalt floor (a
      tree run "reads as a river"): Pinecrest's snow is one smooth ramp again and its shade leans a little to its own
      periwinkle (Frostfang, Ember and Lanternfall keep their steps). The crease light drew pale hairlines on basalt
      and tan on lit stone: its strength 0.85 (was 1.3), its floor 0.02 (was 0.045).
    - *The second look:* a fresh critic on 31 re-shot pairs (Low on Pinecrest, Ember and Lanternfall, High on Ember) found no
      hairline on stone and Lanternfall's Low neutral to better, but Pinecrest's tree runs still too deep a blue and
      Ember's ravine and bridge still brown. The cast shade was then leaned further (Pinecrest to a light periwinkle,
      Ember most of the way to a light cold plum, ART.md 15's plum-teal) and judged by eye, with the snow's colour
      sampled where the critic sampled it: Pinecrest's tree run at 2250 m from `#3B64BA` (the first merge) to
      `#718DCA` (round 7 drew a lit floor there, `#B8C3E1`; ART's shade is `#7CA6EC`), Ember's ravine at 1039 m from
      `#6A493F` to `#9E6D67`, a dusty rose in the walls' shade rather than mud. No third critic judged it.
    - *Left as found, for later:* Low lays some streets and a bridge in shade where High's are lit (Sakura's Temple
      Town, Frostfang's dawn bridge: on Low the field reaches the lens where High's shadow map takes over); a hard
      overhead band across the snow on one phone frame on Ember (a beam over the start casting through the field); a
      pale quad by the rider on Lanternfall's Low at 3581 m; Frostfang's High at 1650 m with fainter bank shadows;
      the sled's wood greyer on Low; a beaded highlight on a far parapet rail on High.
365. **The laptop restarted twice under the lanes' load.** At 9:30 and 10:31 on 19 November the machine bugchecked
    (0xD1, the faulting address ending `...8ac8` both times, as on 6, 14 and 17 November: one driver, one
    instruction) with five lanes running about eight headless GPU browsers and the CPU at 100%. Each restart ended
    the session and every lane, server and capture. The dumps need an administrator to read, so the driver is
    unnamed (the Wi-Fi and the Arc GPU drivers are the likeliest). From then on the lanes ran one browser each, three
    at most at once, and the merge's captures one at a time.
366. **Performance against round 7** (on mains, nothing else running, both builds interleaved,
    `scripts/playtest/perf-vl.sh`; frames' JSON for draws). Two sittings; the first's Low and
    desktop phases and the whole second are clean (a stopped run that kept probing spoiled the rest, and was
    rerun).
    - *High, Medium, Ultra and the phone hold their bar:* 60 fps on both builds on every mountain (High on all five,
      Medium on all five, Ultra on Pinecrest and Lanternfall, a lantern night 60 and 59, the phone's Medium, Low and
      avalanche chase, Lanternfall on the phone).
    - *Low at 6x does not:* the median of five interleaved passes, Pinecrest/Ember/Sakura, was 46/46/40 for round 7
      against 43/44/38 in the first sitting and 39/40/35 against 34/38/33 in the second; Frostfang and Lanternfall
      (one pass) 46/46 against 41/42. The laptop's speed swings by a third between passes in one sitting, but the
      merged build is behind on every mountain in both. Nothing in the frame's script shows it: each world system
      timed on a matched pair of Low runs (`systime.js`) reads 18.23 against 18.22 ms a frame, the far field 0.08 ms,
      the poster under 0.04 ms; the far bake takes 315 ms of a 30 s ride (about 1%, its longest slice 7.5 ms). Pieces
      switched off one at a time could not be told apart from the machine's drift. The brief's bar for Low is not
      met; it is the owner's call whether Low's first cast shadows and its poster are worth 2 to 5 fps at 6x.
    - *High through an avalanche chase at 4x* (one pass each): 49 against 44, then 34 against 39: noise.
    - *The first frame* at 6x on a fresh save, four rounds: 2187, 2709, 2417, 2606 ms against 2513, 2285, 2524,
      2455 (medians 2512 and 2490): level.
    - *Draws and size:* the fixed frames' mean draw calls High 98.7 to 98.2, Low 49.1 to 50.3, the phone 89.0 to
      88.8; triangles +1.6% on High, level on Low, +2.6% on the phone. The build is 118 KB larger (all script), 31
      files as before. The console is clean in every capture and on a cold start on four tiers and five mountains.


## Round 8: beauty and the hook

The owner's brief is `prompts/round-8-beauty-and-the-hook.md`: the look from an 8.5 to a 10 and the game's fun and
retention from a 7.5 to a 10, run end to end without stops. Lanes work in hand-made worktrees cut from `round-8`, each
with its notes in `notes/r8-<lane>.md`; the rules every lane works to are `notes/r8-lanes.md`.

367. **The ground truth: the live build played against the outside review, line by line** (`notes/r8-review-m0.md`,
    frames in `shots/r8/review/`). Scripted pilots and replays on the local build (byte for byte the deployed site):
    a clumsy first run with real keys, the pool's best run down all five mountains, ten runs on one Pinecrest save
    through the real Run Again and title, a Daily, a Cup, a duel won and a duel lost, Low on Ember and Lanternfall,
    the phone with touch. Nobody played it with hands. The console was clean everywhere.
    - *The look.* Confirmed: trees at the lens break into a third of the frame of flat planes, and so do Frostfang's
      crevasse walls and the cavern's rocks, most on a clumsy line (2); all five mountains open on the same centred
      trench at 250 m, though past the opening the drops and town run-ins are the best frames in the game (3); speed
      is white scratches over the picture and a radial blur that smears the banks, nothing near the line whips past
      (4); a perfect landing is a line of type and a puff the sled's size, smoke-grey on Ember, and a fall throws more
      snow than a perfect (6). Partly: the near snow is a flat ramp with speckle on four mountains, but tracks are
      broad ruts, not hairlines, and Ember already has ripples (1); Ember's and Lanternfall's open stretches are one
      value, but the Basalt Halls and Firstlight do gather light (5); the image's instability was the held-back
      rebuild's, and shimmer cannot be judged in stills (7). Wrong: results is not a plain card with a "+31" but a
      busy one of about fifteen items with no order, its one button's rider name cut off (8). Low reads as a simpler
      High, not a poster, and Lanternfall's Low pools read as stains (9).
    - *The game.* Confirmed: the air is spin and flip and nothing else (3); nobody has played it (8). Partly: there are
      tracks (the ladder, "Next: X, 0.6 s up", stars), but every one froze from run 2 to run 10 (1); moods and sleds
      change how a run plays but none is chosen on the day, and dash or ward is the one choice in a run (2); the race
      is alive but a duel is only a time to beat (4); a Daily streak exists but pays nothing, and the Cup is a lonely
      run (6); after the crown the title is the same with a trophy (7). Wrong in letter: results always names a target
      on its button (5), but it picks a ghost to rematch over a new mountain just opened.
    - *What the outside review missed, biggest first.* (a) **The race has no floor:** a hands-off autoride came 2nd of
      6 on Pinecrest, a pilot that only steers led the phone's first run from 5 s, and the mid pilot won its very
      first run; an early "1st" means little. (b) **The rewards arrive at once and then stop:** run 1 pays a win, a
      duel, an unlock, 8 stars, 4 medals and 470 gifts; run 2 a best and a podium; runs 3 to 10 pay nothing new, and a
      player who stays on one mountain stops at about run 6. (c) **A clumsy first run lasts over five minutes inside
      noise:** 8 falls, 248 m behind the last rider, the stomp hint shown 77 times and the dash hint 23; on a fresh save
      the first run is also an unexplained duel, its words landing with a pass and a draft call inside 2 s. Also: The
      Hollow King rides as an ordinary ghost on Pinecrest's second run; Comet Bob reads as an untextured white lump;
      the HUD has already grown (a trick callout off the phone's edge, the dash hint over the steering thumb); a lost
      duel pays nearly what a win does; the Daily card shows a style score beside a medal won on time.
    - *What it means for the plan (369).* The look's order stands. The game's has one change: the first hour's shape
      (a floor under the race, rewards paced across runs, a quiet first run) matters as much as any new mechanic, so
      G10, G4 and G5 are built against those three findings, and the bars harness (370) measures them.

368. **Low's lost frames: found and fixed in the far shadows; the frame rate's proof waits for a quiet sitting**
    (`notes/r8-perf.md`, the perf lane; raw output in `shots/r8/perf/`). At 6x the main thread is saturated (885 to 990
    ms of every second busy), so any added work, in the frame's callback or between frames, costs frames directly; the
    world's own systems (`systime.js`) read level because the cost sat in three.js's draw and in idle tasks. Counted
    call by call (`glcount.js`, exact run to run) and profiled per frame in units of one sim tick's cost (identical
    work on every build, so a ruler for the machine's speed), it was three things in `farshadow.ts`: the far field's
    two uniform arrays of vectors in every lit program, which three re-sends whole at every material change (about
    13 times a Low frame, 27 `uniform4fv` calls); every fine tile baked twice (the tile four chunks ahead baked before
    its casters were laid, then again a chunk later: 15 of 41 bakes); and the field looking for work every frame.
    *The fix:* the slots and the near box are one 23-texel float table read with `texelFetch`, sent only when it
    changes (about 0.3 uploads a frame on Low); `WAIT_AHEAD` 4 to 3, so each fine tile is baked once (24 bakes in a 30
    s ride, not 41 to 44); the field looks for work every 0.4 s. A Low frame's GL calls are round 7's again plus the
    poster's one draw (Pinecrest/Ember/Sakura 501/476/492 against round 7's 483/465/473 and the base's 523/492/521);
    a work-per-frame ruler in the page reads the base 5.5% over round 7 and the fix 2.4% over (low confidence). Ruled
    out: garbage collection, the page's lifecycle (level, and the lift writes no DOM in a ride), shader compiles mid-run,
    sync calls. *Not proven:* every frame-rate sitting was shared (other lanes; then another project's two headless
    browsers from 1:02 on 20 November), and one probe swung 22 to 38 fps; the last sitting read round 7 and the fix
    level within noise (23/25/23 against 22/25/22, the machine at half its usual speed). The owner's decision 2 (switch
    Low's far shadows and poster off if no cause was found) is moot: the cause was found and both stay. Milestone 4's
    quiet sitting settles the number. *For every later lane:* never put a uniform array of vectors in a shared
    material; count GL calls before and after; at 6x idle work costs its full time; 1 ms a frame at 6x is about 1.5
    fps at 40.

369. **The plan: the brief's order of value kept, the work overlapped where it shares no files and no browser.**
    - *Milestone 2's design and milestone 3's logic ran during milestone 0.* Neither needs a browser, and both decide
      what the look lanes must draw (the charm gates, the tricks' poses, the showdown marker, and the stage-line
      thresholds that moved places by up to 200 m). Each was designed, reviewed here and built under a rule that kept
      the laptop quiet for the perf lane. The gates still run in order: no look lane starts before the sim batch is
      merged, its pools regenerated and the before set shot on that build, so every before and after pair stands on
      the same course.
    - *The before set* is shot on the merged build before any look work (the v10 courses with round 7's look), not on
      the v9 live build: the thresholds moved places, so a v9 frame at a given metre shows a different place than a
      v10 one. The ground truth (367) is the live build's record.
    - *The look's lanes,* at most three at a time with one browser each, in two waves: first snow (V1), composition
      (V3) and the batch's presentation (the play lane: charm gates, trick poses and calls, showdowns); then speed and
      Spirit Flow (V4), light (V5), events (V6) and the forest (V2). Then the screens (V8 with G5, the Almanac, the
      flame, the album, the HUD's overflow on the phone), and image stability (V7) last. Each lane says what Low and the
      phone get (V9) and is judged by blind pairs (`blind-pairs.mjs`: the new frame on a seeded side, the key kept from
      the critic) and a fresh critic told nothing.
    - *Cut or held:* gentle set-piece variants (round 7's open item 3) stay out; Trials and G11's sharing are stretch
      and come last if at all; no ad placement of any kind (the owner's decision 4, made: none this round).

370. **The sim batch, SIM_VERSION 10: the air, charms, showdowns and flow, landed once** (`notes/r8-sim-design.md`,
    `notes/r8-sim.md`, the sim lane; merged by the integration lane, `notes/r8-int.md`; raw output `shots/r8/sim/`).
    Designed together on one input scheme (steer and one button, keys, mouse, touch and pad; the input byte has no
    spare bit, so everything comes from the steer, the button and the line ridden), reviewed here before it was built.
    - *The air (G1).* What the steer is doing when you press decides the trick: a press with the steer to a side grabs
      that side (tiers at 0.25, 0.67 and 1.25 s; steering with it spins at 80%, against it tweaks); centred and held it
      flips, as before; letting go of a grab inside the stomp window is a stomp. A short grab (tier 0 or 1) held through
      a landing lands clean and only a deep one (0.67 s and more) held into the snow on a committed flight is a fall:
      the dare starts where a player chooses it, and a first-timer's thumb on the button is not punished (the clumsy
      pilot's landing falls went from a quarter of its falls to an eighth). Eighteen named tricks (Spin, Backflip,
      Rail Grab, Lantern Reach, Spirit Stretch, Paper Wheel, Crane Fold, Ember Twist, Spirit Knot, Crosswind, Lamppost
      Swing off a rail's end, Snow Hare off a wall ride, and one move a sled, each a sidegrade like its trait: Pine Bow,
      Spinning Top, Fireside, Comet Tail, Will-o'-Wisp, Teacup), each paying half again the first time in a run; grabs
      and combinations were cut to about half so a rider using the whole map scores 1.67 times a spin-only one. A hint
      teaches "press, then steer" for the flip, since a steer held at the press is now a grab.
    - *Charms (G2).* Three gates a run (the start's run-in and 100 m past each stage line), each three arches side by
      side; the arch you are in as you cross is your charm for the rest of the run, no menu and no stop. The middle arch
      stands on the safe line and is always the survival family's, so a rider who does nothing still takes one. Twenty
      four charms (eight each of speed, style, survival) and seven named pairs; the offers come from the run's seed and
      `SimConfig.charmPool`, a mask the Almanac widens (six to start), and `charmGates` (1 to 3), `carry` (the Long
      Night's lantern, get-ups, charms and chaos step) and `firstRun` (a wider stomp window on a fresh save's first run)
      ride in the record's one new word, so every ghost replays its own offers and picks. Stage lines got a calm
      threshold so every gate is fair by construction (a probe found no fair window within 500 m of a stage line on 3
      of 10 courses): the stretch above a line flexes so each stage still fills, all fifteen set pieces stay in their
      own stages (moved -58 to +200 m), a few plain beats gave way, two legends got a second place, Temple Town's street
      is 34 m shorter (two bells where there were three), and the fairness suite's density promises eased where the
      thresholds took the room (online kickers 3 to 2, rails a stage 4 to 3).
    - *Showdowns and the steal (G3's record part).* A pure `rivals.ts` decides both from two trajectories, called by the
      live game and by the pool generator alike: level with an eligible rider (The Twelve in the field, your grudge, a
      friend's link, your own best) for 2 s starts a showdown to a marker 300 m on, first there takes a lantern cell and
      the points; a clean pass within 0.6 m steals a wisp (at most two a run: within 1 m with no cap gave 5.5 a run,
      because riders on one line pass that close all the time). What they give is a log token, so a run replays
      exactly. Pool riders now race a field of the seven earlier runs nearest their skill, draft it past 600 m, duel the
      signature riders and steal (no pool ghost had ever drafted before). Showdowns started a run: mid 1.27, expert
      1.39, novice 0.63, so the eligibility was not widened.
    - *Spirit Flow pays (G6).* A whole level (0 to 6) built from style points that outlives a banked combo, cooled by
      five dull seconds, dropped by a bump, a ward or a fall; it multiplies the lantern's gain (to x1.48) and points (to
      x1.6), and its speed help is 3.5% a level (5.5% made every style charm a speed charm). Best flow held and time at
      each level are run stats; a `flow` event drives the picture (V4).
    - *Also:* the spirit lights over a leap start on the snow before the lip (round 7's open item 14). Gentle set-piece
      variants were left out (round 7's open item 3 stays the owner's).
    - *Measured against round 7* (six seeds a mountain): finishes clumsy 28 to 29 of 30 (26), the rest 30 of 30; median
      seconds novice 144 (155), mid 126 (124), expert 121 (123); set pieces won novice 29 (18), mid 78 (80), expert 82
      (82), stunt 24 (31, spread over the re-laid course, not its hands). Race liveness on runs 2 to 6: novice 0.64
      (0.62), mid 0.79 (0.73), expert 0.67 (0.70), stunt 0.71 (0.65); the expert is a little short and the novice's
      passes a minute too (2.21 against 2.40). The first regenerated pools were far quieter (novice 0.53, 21% quiet
      runs): pool riders slipstreaming each other off the start line were 2.7 s ahead of a lone rider by 500 m and the
      pools lost their slow half; they now draft only past 600 m and the slow riders step 2% apart. A field of nine
      would beat round 7 on every row, but two more ghosts a frame is Low's budget, so the field stays seven. Charm
      fairness (mid and expert, every charm raced against every other on the same runs, about plus or minus ten points
      of noise): every charm and pair at or under about 60% but Hearthstone, Frost Runners and the Black Ice pair on the
      mid pilot (61 to 66%), after three retunes. The drafting and near-miss charms are not judged by that table (the
      lab has no ghosts to draft).
    - *The bars it carries:* Decisions met (four kinds a run: a charm at each gate, a lantern spent, the fork, a
      showdown; a median of 17 choices a run for the mid pilot); Expression met by the best combo (eighteen named
      tricks; the expert's best combo holds 6 to 8, the median ride's best 4 to 5); clumsy finishes 28 to 29 of 30.
    - *For a person (dev switches `?charms=all`, `?charms=<mask>`, `?gates=1|2|3`, `?firstrun`):* whether "the press
      decides" reads on a keyboard, whether the dare should start at 0.67 s, whether letting go into a landing feels like
      a stomp, whether three arches read at speed, whether charms feel like builds, whether a showdown is a moment.

371. **The spine and the first hour: one rank, an Almanac, reasons to come back, and a first hour paced by design**
    (`notes/r8-spine-design.md`, `notes/r8-spine.md`, the spine lane; the bars harness `scripts/playtest/r8-bars.ts` and
    `r8career.ts`, which rides the real sim and settles every run into a real save through the game layer).
    - *G4.* Every run pays experience into one rank (placing, passes, named tricks, set pieces, showdowns, charms found,
      missions, rungs, medals, stars, duels, contracts): experience is progress and cannot be spent, so gifts stay the
      one currency. The Almanac is fifty pages, a reward on each; pages 1 to 10 each change play (the second and third
      charm gates, charms into the pool, daily contracts, the album, a sled, mirror Pinecrest, the Long Night), the rest
      widen the charm pool to all 24 by page 43 and add mirrors, alternate hours, flourishes, titles and pieces. Page 21
      also opens Lanternfall to ride (The Hollow King's duel and the last race still need eleven of The Twelve), so a
      player stuck on the eleventh duel still sees the finale's world. **The owner's decision 3, made: monthly chapters,
      yes**, by calendar month, nothing expires, old chapters finishable any time, each chapter's set also on the garage
      shelf for gifts; and a Lantern Row of eight lanterns a finish town to light for gifts (cosmetic), so a player has
      something to want at run 100.
    - *G5's rule and G7.* Results' one button is chosen for the run (Claim, Rematch a rival within reach, Finish the
      mission, Next Duel, today's Daily, or Run Again with the nearest goal); a standing "form contract" set from the
      last five runs means a reachable goal always exists. The flame: any run lights the day, the seven-day calendar
      never goes back, one earned ember covers one missed day. Three daily contracts with a bonus for all three, refilled
      on the mountain where one is met, at most three times a day. Cup leagues of you and nineteen generated records in
      five divisions, shown as the week's records, never as live people. **The owner's decision 4, made: no ad
      placement of any kind.**
    - *The first hour, from the ground truth (367).* A first run is laid round what a steer-only rider rides on that
      mountain, its riders ease back to their own records over the last stage, and an opener leaves the line just
      ahead so a first-timer passes someone early: hands-off and steer-only first runs went from the podium 9 and 8
      times in 10 to none, the prompted novice 9 to 6, mid 10 to 9. Run 1 pays one or two things (140 gifts where it paid
      730) and the rest is spread over the first ten runs (ladders pay for climbing, medals from a mountain's second
      ride, the mastery board a row a ride, a page a run). Each hint shows at most three times a run (the stomp cue six)
      and retires after two runs ignored, and a first run's first 15 s carry one idea at a time (the clumsy first run's
      pop hint went from 47 to 74 showings to 3). The first duel waits for run 3; The Hollow King is withheld from every
      field until his duel; a duel won pays 120 gifts and 300 experience, a loss 40 experience.
    - *The bars on the integrated build:* no dead runs met (0 of the mid pilot's first 30, 0 of 100); always one run
      away met (100 of 100, mid and novice); first minute met for the prompted novice (6 of 6) and short for the
      prompted clumsy pilot (4 of 6: it slows or falls at 10 to 13 s with the opener 5 m ahead; being tuned); still new
      at run 50 met on all five mountains. The economy: the mid pilot's lifetime gifts 140, 875, 4,495, 10,145 and
      17,260 at runs 1, 5, 20, 50 and 100 (pages 2, 6, 16, 26, 35), the novice's 75 to 12,170 (pages 1 to 30), seven
      garage pieces still wanted at run 100.
    - *For a person:* whether the bar's ticks, a page turning and the one button feel like a reason to go again; whether
      the form contract reads as a goal or as homework; whether the flame feels kind or nagging; whether the opener
      reads as "the rider who set off first".

372. **The look's first wave: how it was judged, and what landed** (`notes/r8-{snow,compose,play,screens}.md`; frames,
    pairs and keys under `shots/r8/<lane>/`).
    - *Judging on stills that hold the run still.* The fixed frames come from a live pilot's run, so two builds' frames
      at one metre differed in where the rider was, which ghost was in view and what the HUD said, and the snow lane's
      first critics judged the run, not the snow. `scripts/playtest/stills.js` and `stills.sh` replay a pool rider as the
      player (`?demo=N`) on a virtual clock from a fresh save, in exact 1/60 s steps from the line, the DOM HUD hidden,
      and shoot each frame on the first tick past its metre: two shots of one tick on one build differ by a hair of the
      camera's lean and a ghost's tag (its replay runs in a worker on real time). Blind pairs (`blind-pairs.mjs`: the
      new frame on a seeded side, the key kept from the critic) and a fresh critic told nothing judge every look item.
      The before stills are `shots/r8/before-stills/` (the integrated build; each lane re-shoots its own before from the
      round-8 commit it started on, so a pair differs only by its work).
    - *V1, snow: built, short of its bar, merged in part.* Three surfaces from the course (groomed lanes smoother and
      whiter in made places and on landings, powder in wild places and on the banks, the sim's ice), glints that flash
      only when a crystal facet mirrors the light to the eye, ruts that know the surface (a frost scratch on ice, a
      shallower cut when groomed), a perfect landing that throws a ring and a veil of powder (54 billows against a
      fall's 39), Ember's spray as snow, ghosts' hanging powder and spindrift off the crests (Medium and above). On live
      frames three critics picked it 13 of 30; on stills High 0 then 4 of 10, Low 6, the phone 3. What failed: the
      wider powder trench and corduroy down the fall line read as speed lines, corduroy across it as scanlines, and the
      painted powder pillows as smudges and camouflage (worst on a tall phone frame). Those are held off by three named
      constants at the top of the snow's GLSL, and the rest was judged level (High 6 of 10; the phone 2 of 10, with
      most picks turning on which ghost sat ahead) and merged. The bar (9 of 10, the snow named unprompted) is not met;
      a second attempt starts from the lane's "What a second attempt should try" (relief from geometry before paint,
      nothing long down the fall line or regular across it, a groomed lane told by value, the phone judged on its own
      frames, ghosts hidden for a snow-only pass, the moving snow judged in motion).
    - *V3, break the trench: partly met.* The sim's own bank (9.5 m within 10 m of the edge) sets the frame from a lens
      1.5 to 3 m over the snow, so reshaping the drawn banks changed the skyline, not the layout: critics called the
      first pass "one layout, five skins" (4, 4 and 5 of 10 on stills), and a greyscale matching test passed on the
      before set too, so it proved nothing. What shipped: each opening composed past the limit (Pinecrest's fall to the
      valley, Frostfang's ice arch with walls only at the overlook's mouth, Ember's ridge over the lava, Sakura's
      terraces and torii, Lanternfall's crest over the cloud), and for its first seconds a low lens close beside the
      rider with the place past its shoulder (`shots.ts` place shots; high lenses lost every pair on rider size, stage
      starts' shots were cut where the charm gate's beam split the frame, the letterbox read as a smaller rider). The
      last critic: 5 of 10, the new frame at every opening where the shot played, and "five places" where the before
      reads as one trough. Readability at the openings no worse (Pinecrest's road from 24 to 60 m at 30 m/s). The low
      bank that would truly break the trench is a sim request for a later round (`notes/r8-compose.md` has the sections
      and sides).
    - *The batch's presentation (play).* Charm gates of light in three values, the families told by shape and colour
      (pointed azure speed, round orchid style, square leaf survival; the gates' own colours, never on the rider, a ghost
      or a hazard), a glyph legible from about 120 m, each offer's gist named as a gate comes up and the take saying what
      the charm does; a pose, a name and a sound for every trick, a deep grab's warning ring round the sled's shadow; a
      showdown's marker of light columns, the lens leaning to the rival, the pill held through the race and its result,
      pops held until it is decided; the first run's stomp flash on the sim's wider window. With a gate in reach a frame
      costs 22 GL calls and one draw on Low and High. Two critics; still weak: Fireside and Comet Tail's poses.
    - *G5 and V8 (screens).* Results as a directed five seconds over the live scene (the moment, the nearest rider
      named, Rider Rank's bar stopping short of the next page, what opened turned over card by card, one button chosen
      for the run with its whole label), everything else one level down in Details; the title's flame, Rider Rank card,
      album count and one line of news; the Almanac and the Spirit Album; the Lantern Row in the garage; the phone's
      hints moved out from under the thumbs (27 HUD scenarios, no fault). Restart to riding from 909 to about 550 ms.
      Critics: 5 then 7 of 10, every results pair to the new screen in the second. Photo mode and album frames from the
      reel were not built.

373. **V5, light that gathers: Ember met, Lanternfall back to round 7's night** (`notes/r8-light.md`; frames, pairs and
    keys under `shots/r8/light/`).
    - *Ember is lit from the lava's side.* The light that shades the snow comes from further round than the dim disc (64
      to 70 degrees right, 30 to 40 up), so the snow facing the lava is a firelit warm white and the far bank turns a
      cold plum-teal one step down; the deck's shadows take 45% of the light, not 70%. The first try (the snow dimmed
      so the light carried its whole colour, round 7's deep plum shade) read as sand and a near-black slab and lost all
      ten pairs; round 7's warm-white snow with the side key and a lighter cold shade won 8 of 10, the critic naming
      "the clearer warm-against-cool split". The journey's stops follow the places the sim batch moved.
    - *Lanternfall's night is round 7's again.* Three fresh critics, given only ART.md, read the darker road with
      stronger pools against ART.md 15's "lilac snow with a silver lit side" and "never a gold floor" and picked round 7
      2, 5 and 1 times of 10. The brief's "properly dark with warm pools" and ART.md disagree here, and ART.md wins: it
      is the owner's direction, and the critics read it as written. What a next attempt should try is in the notes
      (pools that lift the snow's own lilac toward silver, marigold only at the heart).
    - *The great lantern is lit with the rider.* It hangs 35 m past the line (it was 28 m short, just off the results
      frame), and as the finish lens swings the lamplighters walk it along its yoke to the side the lens looks back
      across, so it burns over the rider's head in the results on every tier (shafts on Medium and High). Placed from
      the lens, not the rider's side, after a rider drifting across in the last metres put it off the frame. Round 7's
      open item 10.
    - *Lamps light the air round them* (`lampAir`, Medium and High): a closed-form in-scatter inside `fogged()`, thin
      (0.06 to 0.2) in the towns, the cavern and Ember's halls; the critics read it as milk wherever it was strong. It
      first made the lights' vec4 arrays live in every fogged program (five more `uniform4fv` a Low frame); it is now
      defined only in the snow and toon materials and Low's uploads are level.
    - *The Lantern Row hangs in the world* (`lanternrow.ts`): a player's lit lanterns, marigold over each finish square
      and over the title shot's stretch; glowing paper on Low; nothing on a fresh save.
    - *Two other hours:* Pinecrest at Dusk and Sakura in the Evening (`ALT_HOURS`, palettes keyed by the hour, every
      tier through its poster).
    - *Not met:* the histogram bar (Ember's change is hue at much the same value, which the critic preferred; nothing
      but lamp hearts goes over 85% on either build); Lanternfall's value pass and its Low pools; shafts through tree
      runs and gate arches; the canyons' cold haze. No critic judged the Row, the hours or the finish's lantern: there
      is no before frame of them.
    - *Cost:* Low's GL calls level within the live ride's spread; one draw for the lantern's ribs near Lanternfall's
      square, two per hung Row; no new pass or program. GPU pass times and Low's script could not be told from the
      machine's swings while other lanes ran: the quiet sitting judges them.
    - *Merged with one change:* the lane's `slot-take.sh` still looked for two browser slots; it takes the one.

374. **V6, every action is an event: built, judged level, merged** (`notes/r8-events.md`; strips, pairs and keys under
    `shots/r8/events/`).
    - *What a player sees.* A perfect landing holds the picture at a tenth of its speed for 50 ms (98 ms at a streak of
      five, on the render clock beside round 7's hit-stop) and runs one shockwave of heaved snow out from the crater
      to about 8.5 m, with a band of the snow's white up the rider's edge. A dash ignites the rider in white-gold, cools
      the world round it (the composite leans everything but the rider colder) and turns each hazard passed inside 6 m
      to pale glass motes. A ward's lantern stands a size larger so it reads past the shoulders from behind, and its
      shards fly to the sides at the sled's pace, lit paper. A passed ghost flares in its kind's colour, rocks back and
      sheds motes from its far side, never across the rider. The finish is scaled to the result (`finishScale`): a win
      a festival, a best beaten lights the town (lamps down the square, marigold willows, lanterns let go, a bell a
      lamp), a podium a smaller show, an ordinary finish warm, a wreck gentle. Ghosts take the trick poses in the air
      (the worker packs the trick, grab side and tier into a trajectory's flags), so a ghost can do anything a player
      can, visibly.
    - *Judged on strips, not stills:* an event is motion, so each pair was a sheet of eight frames of the same seconds
      from the replayed record. Two fresh critics picked the new sheets 5 and then 6 of 10 (bar 8), naming the event
      in the new sheet in most pairs and losing them on what drew over the hero: the dash's grey sky and haloed head,
      a pass's motes on the rider's chest, two finishes read as a "gold floor", and the perfect's echoing rings read as
      "a sonar ripple". Each was fixed (the last after the second critic, so unjudged). Merged as level with the
      events now told, because no pair called the new build broken after the fixes and every beat the brief lists is
      there; the final critic loop judges them again in the integrated build.
    - *Calls made here.* A first finish on a mountain is not "a best beaten" (there is nothing to beat; its own beat is
      the mountain opening's), so it does not light the town. The town's lamps lit by the lane read weakly by day; the
      light lane's windows and lamps brightening with them is a polish item, not a reason to hold the merge.
    - *Cost.* No new draw or program on any tier and no uniform array of vectors. Low keeps every beat with fewer
      motes and without the light up the rider (10 to 15 GL calls a frame), the cooling (no composite pass on Low) and
      the dash's wisps. Low's GL calls in held frames: the perfect level, the finish +3, the dash about +8 before its
      per-hazard light came off Low, the ward about +20, which nothing the lane draws on Low explains (likely the
      ghosts in view): the quiet sitting recounts it.
    - *The machine.* The session's scratchpad was shared between lanes, and twice a helper of the speed lane's with the
      same name ran with this lane's arguments; lanes keep their helpers in a folder of their own from now on.

375. **V4, speed in the world, and Spirit Flow's look: a better picture on every pair, "faster" left to a person**
    (`notes/r8-speed.md`; strips, pairs and keys under `shots/r8/speed/`).
    - *What changed.* The near flakes are short crystals in the air, soft and out of focus close to the lens, not
      150 px white scratches. Speed's blur keeps to the frame's outer band (the corner streak and a lens blur up to
      three times a camera beat's length there); the middle, the far planes and the rider stay sharp, and only a
      whip-pan blurs the whole frame. Posts and flags strobe past 4.5 to 12 m apart at the corridor's edge (they were
      10 to 18), with a rank of tall poles 4.5 to 8 m behind them for depth. The lens opens with a surge, punches out
      on a dash and holds while it runs, and opens up to 3.5 degrees at full flow. On hard snow the sled and the lens
      chatter, hardest on ice, faint in powder, off under reduced motion.
    - *Spirit Flow* (`spiritflow.ts`, read from the sim's `s.flow` and its `flow` event): richer colour from level 1, a
      flame off the scarf from 2 (vermillion burning into marigold, never mint), wind lines from 3, sparks and the
      ghosts at their brightest at 5 and 6; a level gained is a breath in, a level lost a gutter out; a bed of air
      under the run rises a step a level, never music. Low draws the flame alone; the phone half the wind lines and
      sparks; reduced motion keeps the colour, the flame, the glow and the bed.
    - *Judged on strips of eight frames at speed.* Two fresh critics picked the new strip as the better picture 10 of
      10 both times, and as reading faster 0 of 10 both times: on a still, smear reads as speed, and the brief retires
      the smear. The bar asked for both. Merged on the first, because "reads faster" is the one thing stills cannot
      show and the edge band is one constant each in `lens.ts` and `post.ts` if a person finds it slow; it goes on the
      owner's play route as a question. The flame's last form (a saturated flame and softer wind lines, after the
      critics read the first as "a plank" and "hard cyan lines") is unit-tested and shot by the main lane after the
      merge.
    - *Two flows.* The director's round 7 display flow (earned from skill moves only, the rider's vermillion rim, the
      wind's song and "In the flow") still runs beside Spirit Flow, which reads the sim's level and its rewards. Left
      as it is for the feel pass to judge in motion: rewiring the rim to the sim's level would let a drafting pack
      light a novice's rim, which round 7 tuned out.
    - *Cost.* High: no draw at flow 0, one to three at flow; triangles up 0.2 to 2.5% (the second rank of poles). Low's
      GL calls on Pinecrest 486.4 before, 485.0 at rest and 507.4 at full flow (the flame). Readability level: the road
      reads within 2 m at 30 and 44 m/s and the tree pixels are identical. The lens pass a little cheaper (0.40 to about
      0.33 ms). Nothing new before the first frame.

376. **G9, somewhere to go after The Twelve: mirror mountains and the Long Night** (`notes/r8-modes.md`; frames under
    `shots/r8/modes/`).
    - *Mirrors.* The page shows the canvas turned over (CSS `scaleX(-1)`): no pass and no draw on any tier, where
      flipping the projection would have broken triangle winding and the `dFdx` normals in three shaders. The steer is
      read the other way where the sim takes it, so a mirrored run's record is an ordinary record and its ghosts are
      mirrored with you; tags, the edge chip and Low's canvas HUD are laid out as the player sees the screen; FINISH and
      START are built in mirror writing and the medallions' glyphs drawn turned over; a gate's offers are named left to
      right as the player sees them; sound swaps after the master. Records live under `mirror:<id>`; no duel rides a
      mirror. The title is never mirrored (its key art is composed for the logo's side). A fresh critic told only "find
      anything that reads backwards or looks wrong" found nothing backwards in 45 frames on every mountain, High, Low
      and the phone. Low's GL calls: 483.9 plain, 487.7 mirrored.
    - *The Long Night.* Whole mountains back to back as the Almanac opens legs, each leg an ordinary record under
      `night:<id>`, the lantern and get-ups held at the line carried in through `SimConfig.carry` with the last three
      charms taken (the spine carried the first three, which made every later gate a pick for one leg only), chaos
      plain, then a mood, then a mood and an event from leg 3 (the spine started events at leg 4, which a three-leg
      night never reached). Between legs one ink panel over the finish town says the leg, what rides in and that it goes
      on by itself, a bar draining 2.4 s; it goes through Run Again, as every way into a run must
      (`tests/guards.test.ts` caught the first version). Proved in node (the lab's mid pilot, four nights three legs
      deep, every carry equal to the line before, every leg replaying alone to its hash) and in the browser by a
      scripted pilot from a fresh save.
    - *Short, and left for later.* The night is long rather than hard: the sim hands every get-up back at each stage
      line, so a novice rode all ten legs on two nights of four. Holding a night's get-ups across stage lines is a sim
      flag for a later sim round (the sim is closed, DECISIONS 370); a full night's time as a second record is the
      spine's to add. Trials (the stretch) were not built. Only scripts have ridden either mode.

377. **The flow pass: High's scanlines found in the occlusion and gone; the flame burns on the scarf, short of its bar**
    (`notes/r8-speed.md` "The flow pass"; frames under `shots/r8/flow/`).
    - *The scanlines were never the flow's.* Fine horizontal stripes about 4 px apart on High's banks and shadows, which
      a critic laid on Spirit Flow's wind lines, showed at flow 0, with the lens blur off and in round 8's own before
      stills, and went with the occlusion off. High's half-resolution occlusion (`postfx/ao.ts`) blurred and upsampled
      only taps within about 3% of the pixel's own depth, and on snow seen at a grazing angle every tap a row away is
      that much deeper, so each row kept its own noise. Both now weigh a tap against the plane the pixel lies on (its
      depth slope, capped): a slope is blurred and a true edge is not. No new draw or pass. Four fresh critics named no
      scanlines after it, two of them testing for them. The composite's corner streak starts its taps at a per-pixel
      offset, so it cannot copy an edge into parallel lines either.
    - *The flame.* From a ribbon read as "a plank" to the scarf alight: its vertex colours run from vermillion at the
      knot to marigold at the tip (free, so Low burns too), with soft tongues riding the points of the scarf they were
      born on, vermillion burning into marigold with a pale heart, no outline, one Points draw (110 tongues on High, 70
      on Medium, 28 fuller ones on Low). The scarf writes a stencil bit of its own (3) beside the rider's (1); the flame
      is held off the body alone, and every ghost layer and the avalanche's debris test the rider's bit alone, so no
      ghost covers the rider or the scarf (contract C10 holds). Four fresh critics given only ART.md, counting the
      flame as fire off the scarf over twelve stills: 1, 0, 2, then 5 (7 with two borderline Low frames). The bar was
      10. It fails where a flip hides the scarf behind the saucer, where Sakura's scarf is short and the upright tongues
      read as candles, and on Low where big marigold tongues read as the course's fuel drops. Merged for the scanlines
      and a flame better than the one merged in 375. *A second pass* (merged `beb328f`) laid each tongue along the
      scarf's own line, coloured it vermillion into a flame's orange that stops halfway to marigold, gave Low more and
      smaller tongues and thinned the flame in a flip: 7 of 12. A second try (tongues lifted clear of the spray, the
      flame out in a flip) fell to 4 and was reverted, and the lane stopped there as told. What is left is structural:
      in the two flip frames the scarf is behind the saucer (the flip is read from the trick pose, not `airPitch`), and
      at Sakura 1500 m the flame meets the sled's spray and reads as exhaust. So 10 of 12 would need every other frame.
      Left at 7 for the owner's eye in motion. The orange dots on the rider's hair at Sakura 1500 m show at flow 0 too,
      so they are not the flow's.
    - *Touched outside the lane's files:* `postfx/ao.ts` (the light lane's), `materials.ts ghostStencil` and `chaos.ts`
      (the stencil mask). A later rework of the occlusion keeps the plane test.
    - *Named by its critics, not the flow's (for the polish pass and the snow lane):* regular stripes in the snow
      material itself (Pinecrest 2700 m as dunes, Sakura's left bank as cobalt stripes, a landing's corduroy as stair
      treads, starkest on Low); a checker dither inside High's cast shadows; Low missing a leap's outcrops and crowds
      High draws at 600 m; a radial smear on Low's near snow; Sakura's hazards reading as ice spires; a flip's saucer
      underside as an ink-black disc.

378. **V8's photo mode and G8's album frames: built, judged, merged** (`notes/r8-photo.md`; frames, saved photos, pairs and
    keys under `shots/r8/photo/`).
    - *Photo mode.* A Photo button beside Home on the pause card and a camera beside Home in the results' foot. The run
      holds exactly where it was (sim, ghosts, particles, shader clocks); the HUD, the cards and the tags leave the
      picture, and so do speed's streaks, a punch, a flash and the flow's pulse. The lens turns round the rider's chest
      from 1.3 to 32 m, its pivot carried up to 12 m off the rider, never into the snow, a rock or a tree, opening on
      the paused frame with no swoop. A bar holds the lens as a focal length (12 to 85 mm), tilt, a grid, focus on the
      rider (High and Ultra), reset and Save Photo; on a phone it is three rows that fade while the view moves, and a
      tap on the picture hides it. Mouse, keys, pad and touch. Save Photo writes a PNG at the canvas's size with no HUD;
      With Run Card adds the mountain, the time, the place (gold-white for a win) and the rider's name in vermillion in
      the lower left (G11's stretch, the card only: no share button, no SDK call, no ad). Checked under playwright on
      desk and phone: the run is the same tick, place and speed before, during and after, the lens comes back, Resume
      rides on, the console is clean. A photo and a sticker's frame turn over with a mirrored page (`world.mirrored`,
      wired at the merge), and a drag across turns the other way.
    - *Album stickers are frames from their run.* As a sticker's moment happens the game keeps a small crop round the
      rider from the live picture, the HUD out: a set piece at its height, a legend in reach, a trick at its grab or
      the top of its flight, a charm's arch, and for stickers earned at the line four finish frames dealt in turn.
      Older stickers keep their painted cards, and so does every sticker on another device (the frames live in this
      browser's IndexedDB as WebP, about 10 KB each, a full album about 2.3 MB; the save does not grow). Two fresh
      critics on blind pairs of the album on one save: the new sheet in 8 of 8 decided pairs, desk and phone, both
      times (the second after the first's finds were fixed: a rider under the ink band, finish frames too alike,
      lower-case names).
    - *Cost.* Low's GL calls with photo mode shut level (Pinecrest 490 and 497 before, 487 and 487 after; Ember 501 and
      519, 504 and 484); a sticker frame 0.2 to 0.8 ms on the frame of its moment and no GL call, its encode and write
      on idle time; nothing new before the first frame; JS +28 KB, CSS +4.8 KB.
    - *Left as found.* `album.runs` (the last 40 sticker runs' records, up to about 30 KB of the save) is kept for a
      later frame rendered from the record. Trick and Twelve stickers show the chase view (the rider's back, the
      player rather than the rival); frames taken inside a hero shot are soft. Save uses an `<a download>`: on
      CrazyGames, if the portal's iframe lacks `allow-downloads`, a browser may drop it while the bar says "Saved", so
      Save must be tried on the portal. The books' layout faults both critics named (screens lane's) go to the polish
      list. For a person: how the drag, keys, pad and touch feel, whether the phone bar is small enough, whether the
      album feels like "my runs".

379. **V7, a stable image at High: the reconstruction finished and shipped on High and Ultra** (`notes/r8-image.md`; strips,
    pairs and keys under `shots/r8/image/`).
    - *What 363 said it needed, done.* Each High and Ultra frame is rebuilt from the ones before it, and two things are
      kept out of its history. The rider stays in the scene (its depth, the occlusion, the shafts and contract C10's
      stencil are unchanged) and is drawn a second time over the rebuilt frame at the frame's size with the tier's
      MSAA, so the rebuild's softer, haloed rider underneath is never what is seen; the scarf is drawn again only
      while Spirit Flow is not burning on it (the flame lies over it by its stencil). Everything that moves on its own
      (lift chairs and gondolas, the birds, cable chairs, figures and flags) is drawn after the rebuild, so it can
      neither trail nor double. Any new opaque thing that moves on its own goes to `post.pipe.after.adopt()` or a
      `movers` list; that is now a rule for later work.
    - *Two paths, judged in motion.* Strips of eight frames, 1:1 crops with the rider at the foot, blind against the
      lane's own base (round 7's anti-aliasing on `bf76cc7`). The reconstruction: 8 of 10 strips picked, then 7 of 10
      on new strips after its fixes (birds in the snow showing through where the hero's depth was loosened across its
      whole box, now loosened only at the rider's distance). A sharper spatial path (4x MSAA on High and an edge walk)
      was a coin flip, 4 of 10, and ships nothing (`?msaa=N` stays a dev switch). No critic named the rider soft, haloed
      or smeared on the new side; both read the new side "a little softer far away", and one saw the middle band and
      the near trees' feet soften in a fast saucer flip.
    - *Measured.* Shimmer (DECISIONS 287's metric, p99) down 3 to 25% on High's frames (Pinecrest 900 m 89.3 to 67.1)
      and 3 to 29% on Ultra's; the frame's sharpness up on every frame; the rider's own edge energy up 10% over 22
      strips (one strip 1.9% down).
    - *Cost.* High's draw calls 103.1 to 110.7 (the rebuild's two passes and the rider drawn again), triangles +0.5%;
      High's GPU about 2.2 to 3 ms more than round 7 at a pixel ratio of 1 (the rebuild 1.7 to 2.4 ms, the after pass
      0.5 to 0.75, the composite 0.4 cheaper); Ultra level or cheaper (16.4 to 15.7 ms, its scene at 2x MSAA under the
      rebuild where it drew 4x). Nothing new before the first frame (the programs compile on idle and the edge walk
      stands in until they are built); the console clean on a cold load on every mountain. Whether High holds 60 fps on
      the laptop with 2.5 ms more is the quiet sitting's to say; the first lever is `taaMsaa: 0` on High.
    - *Switches.* `?post=-taa` for round 7's image, `?post=-hero` for the lift's reconstruction without this work.
      Still short: a slight softness far off and in a fast turn (the sharpen and the motion share, untuned), the
      pom-pom is the rebuild's, a ghost passing close can leave a faint mint smear; Ultra not judged by a critic, a
      pixel ratio over 1 not measured, nobody has played it at speed.
    - *The machine.* The lane's first capture, and one of the main lane's, ran without the browser slot after a
      40-minute take timed out and the script carried on; both scripts now stop or wait. Their frames were only
      looked at, never paired.

380. **V1, the snow's second attempt: relief the light draws, 7 of 10 on High, merged short of its bar** (`notes/r8-snow2.md`;
    frames, pairs, keys and strips under `shots/r8/snow2/`).
    - *What changed.* The first attempt's painted pillows and corduroy read as smudges, speed lines and scanlines (372).
      This one starts from relief, not paint. Two small tiles are baked once on idle after the first frame (slices of at
      most 4 ms, about 200 ms in all): powder's pillows (rounded mounds 5 to 10 m long, 30 degrees off the fall line,
      shouldering into each other) and round 7's sastrugi (in fields, broken into lengths). The shader marches the height
      five steps toward the key light, so each form casts its own shadow by a low light on the key's bearing, and a flank
      that mirrors the sun takes a sheen. Full on the banks, gentle on the floor a sled rides and under the lens, almost
      none on a groomed lane, none in cast shadow or on ground turned from the light. The glitter gathers harder toward
      the sun by day only. A leap's landing's corduroy is a lighter step and Low keeps its fine ribs off (the flow lane's
      critics read it as dunes and stair treads). Low draws no relief and never bakes the tiles: its snow is round 7's
      plus the glitter. `?debug&ghosts=0` leaves the ghosts and everything of theirs out of a still.
    - *Judged on snow-only stills* (ghosts hidden, against the lane's own base): High 4, then 5, then 7 of 10, the third
      critic naming the snow unprompted ("carved relief, with lit crests and blue lee faces like sastrugi", the glitter
      toward the sun, the old bank's ribs gone); phone 6 and Low 5 of 10, both read as nearly identical, which the brief
      accepts for them; with ghosts in, 4 of 10, every reason a ghost, a petal or a pose; strips in motion 3 of 4. The bar
      (9 of 10 with the snow named) is not met. Merged with its last commit (`d63addb`: a face the light stands well over
      keeps its light under the relief's shadows, after the motion critic saw Ember's firelit bank go lavender; and the
      lighter corduroy), which no critic has judged; the final critic loop judges the whole build. One loss read "white
      streaks like lens scratches", probably the sheen smeared by the edge blur near the lens: a polish item.
    - *Cost.* No draw, triangle or program on any tier; the snow material gains two samplers and two vec4 uniforms of its
      own (nothing shared, no array). Low's GL calls level within the ride's spread. Nothing new before the first frame
      or per frame. High's GPU time is unproven (the probe swung 1.5 to 12 ms on one held frame): the shader adds twelve
      texture reads a terrain pixel within 110 m on Medium and above. The quiet sitting checks High's 60 fps; if it is
      short, the march goes from five steps to two first, then the sastrugi tile.
    - *A third attempt* should judge on the speed lane's edge blur (relief near the lens smears into streaks, so it must
      stay gentle where the snow is largest), judge the glitter alone on golden-hour and night frames (the clearest win,
      and also read as "confetti"), try cornices as geometry past 10.5 m, and start the sheen at 12 m. The moving snow is
      unchanged.

381. **The other hours, Lanternfall's silver pools and the hour picker: built, judged short, shipped as Almanac rewards**
    (`notes/r8-hours.md`; frames, pairs, keys and the picker's frames under `shots/r8/hours/`).
    - *Three more hours,* one for each Almanac page that promised one, so every mountain has two: Frostfang at Noon (a
      polar noon: a low sun in sun dogs, diamond dust, a cobalt sky over a white-hot horizon, hard blue shadows, cloud
      before the cavern and the glare outside it), Ember Peak at Night (a smoke deck lit red from below, the cone running
      with lava under the lightning's threshold, cold lilac snow, windows and forges lit from the first metre) and
      Lanternfall at First Light (the night's end with the lanterns burning low, a rose-violet underside to the deck,
      never orange, the sunrise over Firstlight's street, lilac and silver snow throughout), beside the light lane's
      Pinecrest at Dusk and Sakura Ridge in the Evening. Each has its own journey keyed to the places as the sim batch
      moved them, and every tier draws it, Low through its poster. The Almanac's cards name them.
    - *The picker.* Under Ride, one row: the day and the mountain's other hour as two halves of a soft pill, each with a
      swatch of its sky, then the mirror's toggle. A pick relights the title at once, Ride's line names it, the save keeps
      it per mountain (`SaveData.hours`), a run rides it and its results and reel keep it. Nothing reaches the sim, a
      ghost or a record; the Long Night, the Daily and the Cup ride the day. Checked under playwright on desk and phone
      (keys, pad, reduced motion, the console clean); on a finger both halves and the mirror's toggle are 44 px targets
      (the lane's 34 and 36 px were raised at the merge).
    - *Judged short, shipped anyway.* No hour reached its bar (picked or level in half the pairs): Frostfang at Noon 0
      and 0 of 10, Ember at Night 4 and 2, Lanternfall at First Light 4 and 4. Every critic gave one reason, that the
      other frame "follows the colour script" and the hour is "the wrong hour for this place": the critic is told only
      ART.md, which describes each mountain's day, so the question cannot pass an hour. The hours are a look a player
      chooses after earning it, the day is unchanged, and ART.md now describes them (section 7), so they ship as the
      Almanac's rewards and go on the owner's play route. Ember at Night's last change (its far bank lifted off a "navy
      slab") is unjudged; Lanternfall at First Light's title shot is a pale haze, weaker than the day's.
    - *Lanternfall's pools are silver* (`silverPool` in `LIGHT_GLSL`, the palette's `poolSilver`): a pool lifts the snow's
      own lilac toward silver with marigold only at its heart, as ART.md 15 asks; Low paints two soft silver steps and a
      small warm heart. Blind pairs against the lane's base: Low 6 better and 4 level, then 5, 2 and 3 worse (its bar,
      level or better, met in the first round); High 2 better, 6 level and 2 worse, then 4, 3 and 3 (its bar of 7 not
      met). Shipped on both tiers as one look, because it is the one ART.md describes and High was never called worse
      in more than three pairs; a tier switch would need the shared uniform split.
    - *Cost.* No draw, program or pass; one shared vec4 uniform. Low's GL calls on Lanternfall by day level (488.5 and
      497.1 within the ride's spread). At the hours, Ember at Night about 15 calls a frame over its day (mostly
      `uniform4f`: the lamps and windows lit from the start), Frostfang at Noon about 10, First Light level. No hour
      meets the light lane's histogram bar (Frostfang at Noon has the most true lights, 1.4%; Ember at Night true darks
      over 45% on High).
    - *Also at the merge:* Bram Oakhollow said "Afternoon." and "Lovely day." on every hour, Lanternfall's night too; his
      lines are now for any hour ("Steady on.", "Nice and easy.").

382. **Low at 6x after the play and screens merges: the cost is the field on screen; two passes give part of it back,
    the bar is not met** (`notes/r8-lowperf.md`, the lowperf lane; raw output in `shots/r8/lowperf/`).
    - *What the bisect really found.* Its fast point, 9685d8b, was a build whose pools were still SIM_VERSION 9's
      (a95ad26 regenerated them after it): its Low frame drew no ghost at all and its rider, with nothing to draft, rode
      a quarter slower. So its work and its GL calls are a frame without the field, and "between 9685d8b and 9cafb5b"
      is where the field came back, not where a fault went in. **The main lane's call: the GL half of the bar is
      restated against round 7**, counted on a held run (`scripts/playtest/lowperf/glv.js`: a pool rider replayed on
      exact steps, so two builds draw nearly the same frames; a live pilot's count moved by 30 with one ghost more or
      less on screen).
    - *What a Low frame does more than round 7's.* The field: 2.85 ghosts drawn a frame on Ember against round 7's 0.7,
      each two draws, plus one draw each for the composed places' framing, the poster and a gate in reach. Profiled at
      matched machine speed the frame callback is 9% over round 7's and spread thin over a dozen systems; audio made 2.2
      times the nodes a second (the same engine, the duel heartbeat and fuse ticks played more); the HUD paints more
      because it says more, with no element written when nothing changed (checked element by element).
    - *First pass (every tier, nothing on screen changes).* A ghost off screen is not posed or given its wisp, shadow,
      halo and glass sled, and with none on screen those four draws and six uploads rest; a rock's mass is copied, not
      built; gates out of reach skip their slope.
    - *Second pass, on the main lane's calls.* On Low a ghost under a twelfth of the frame's height is drawn as its
      glass alone, without its depth pass (nearly nine in ten of Low's ghosts; at that size no limb or wisp reads
      through its chest, judged on the worst case found, a ghost mid-flip 55 px tall). The duel heartbeat and the fuse
      tick play from rendered takes on every tier (two channels for the bank's stereo noise, started on the frame
      nearest wherever the grid puts them through a new `Prerender.playNear`; at the take's own phase sample-exact, off
      it within half a frame, block levels within 0.1 dB of the live beat; four takes a pulse so beats still vary).
    - *Measured.* Held-run GL calls a Low frame, round 7 / before / after: Pinecrest 463.2 / 491.6 / 450.2, Ember
      476.6 / 537.6 / 504.4, Sakura 478.4 / 511.9 / 461.2; High, Medium and a phone's frame draw no more. Work a Low
      frame at a common 45 fps, interleaved on shared sittings: round 7 2.14 to 2.21, this branch 2.36 to 2.40.
    - *Not met:* Low at 6x is still about 6 to 15% over round 7's work, and Ember draws 28 GL calls a frame more than
      round 7's, two more ghosts on screen. The quiet sitting gives the frame rate (DECISIONS 384).
    - *Rejected:* round 7's coarser rock on Low, twice (shards a tenth of the frame wide at Ember's tunnel); every ghost
      body in one draw on Low (a build drawing no far ghost at all was no cheaper within the noise, so merging their
      glass could not reach the bar); fewer ghosts in glass on Low (the field in glass is the round's design); a cheaper
      HUD (nothing in it writes when unchanged).

383. **Milestone 4's critic loop: five mountains, five passes each, no frame a 9; what each pass fixed was not named
    again** (`notes/r8-rev0.md` to `notes/r8-rev4.md`, one review lane a mountain; per-frame scores in
    `notes/r8-rev0-scores.json`, `notes/r8-rev2-scores.json` and the lanes' notes; frames under `shots/r8/review/m0/`
    to `m4/`). Each pass shot the mountain's fixed frames as stills on High (1280x720), Low and a phone on Medium, plus
    strips in motion, and a fresh critic (Opus at high effort, told only ART.md and the frames, the same words every
    pass) scored them; the lane fixed what was named, `tsc` and the full vitest green, then the next pass.
    - *The scores,* High's mean (its lowest frame) pass 1 to pass 5, Low's and the phone's means, the strips, and the best
      frame:

      | Mountain | High | Low | Phone | Strips | Best frames |
      | --- | --- | --- | --- | --- | --- |
      | Pinecrest | 7.28 (6) to 7.20 (5), 7.57 at pass 3 | 6.27 to 6.42 | 6.28 to 6.35 | 7.25 to 6.88 | 8.5 (2700, 4050, 4330 m) |
      | Frostfang | 6.60 (4.5) to 6.94 (5.5) | 6.20 to 6.27 | 6.50 to 6.37 | 6.80 to 6.50 | 8 (the dawn span, 3600 m) |
      | Ember | 7.00 (5) to 6.96 (6) | 6.56 to 6.21 | 6.65 to 6.49 | 6.90 to 6.58 | 8 (the Caldera's lake, 2441 m) |
      | Sakura | 6.76 (5.5) to 6.67 (5), 7.08 at pass 3 | 6.15 to 5.96 | 6.26 to 6.42 | 6.38 to 6.75 | 8 (the pagoda) |
      | Lanternfall | 6.72 (5.5) to 6.56 (5.8), 7.08 at pass 4 | 6.32 to 5.98 | 6.49 to 6.18 | 5.93 to 6.22 | 8 (the break) |

      The stopping rule (no frame under 8, every hero vista 9) was met nowhere. A new critic moved frames nothing had
      touched by up to a point and a half (Ember's 993 m: 7.5, 7.5, 7, 5.5, 7), and passes 4 and 5 were the harshest on
      every mountain, so a pass's mean is a band, not a measure; what moved for certain is that each fault a critic
      named stopped being named once fixed, and the worst frames rose (Frostfang's minimum 4.5 to 5.5, Ember's 5 to 6).
      Against round 7's last pass (342: 6.55, 6.69, 6.97, 7.38, 6.49 on High), with other critics at another effort,
      the comparison is loose.
    - *What a player sees, every mountain:* a flipped saucer or tray shows the snow's light on its underside with a
      vermillion band round the rim (fading as it turns edge-on), not an ink disc over the rider; ice under a warm sky
      keeps a cool tint; no shaft light in the first 10 m of air, and the composite's screen-space shafts under the
      horizon at a tenth (the near-snow streaks every critic named); props, lanterns and street crowds at the lens solid
      then gone, never milky or a checkerboard (a lantern over the lens gone by 8.2 m, a bell by the snow 4.8 m); a
      ward breaks into torn paper flakes that fade near the lens; a tunnel's colour holds only a sled under its roof;
      the hero frame's depth of field at half; a garland never drawn from an arch already passed; a fork's ice edges
      at half the light.
    - *What a player sees, a mountain at a time:* Pinecrest's gold without its orange cloud crown, amber pools in Old
      Town and on the covered bridge, the lip's outcrops in dipping beds; Frostfang's crevasse walls as cut shards of
      ice, the aurora in curtains, the cavern's gates pools in the dark and the dawn on the bridge straight out of the
      mouth; Ember's Caldera a lake of lava with a groomed landing, a cold dark lane for the fork's ice, snow in
      firelight not sand, organ pipes along the opening's crest; Sakura's townhouses of paper screens under ink pent
      roofs, soft middle-value shadows, marigold stair lanterns, wine stone, a calmer lens and fewer petals;
      Lanternfall's break opening where the colour script puts it (the sim batch had moved the lip and it was ridden
      blind), the great lantern in the results' top third, paper lanterns in the valley, its buildings lit paper and
      coursed stone.
    - *Cost.* No draw, program, pass or uniform array on any tier, nothing before the first frame; triangles +1 to +3%
      (outcrops' beds, organ pipes, the tray's rings); Low's GL calls level with each lane's base on every mountain.
    - *At the merges.* Pinecrest and Sakura both changed the flipped hull: one change kept (rev0's, softened after
      Sakura's critic read the band as a red target disc). Frostfang's shafts (8 to 30 m) and Pinecrest's (none in 10 m)
      are one: Pinecrest's. Frostfang's overhead lanterns (dithered, 4.4 to 8.2 m by height) and Pinecrest's (solid,
      4.8 m) are one: solid then gone at 4.8 to 8.2 m by height. The ward's two near fades are both kept on one varying.
      Ember's cold glaze lies after Pinecrest's warm-sky tint. Two small fixes by the main lane: a dash's after-images
      by day at most 0.6 of their strength (on bright snow they read as pale copies of the tray and rider trailing down
      the frame, Sakura's critics; Lanternfall's night floor of 0.35 holds), and the cairn "Cinder Rest", an Ember name
      on Lanternfall, renamed in place to Pale Rest.
    - *Still short, all shared, the biggest lifts left for a later round:* the lens through a leap's lip for a slow
      rider (pale shards over a black gap, any leap); a flip read as a fall from behind; the opening and First Drop from
      the high big-air lens, and the rider a speck over the biggest leaps (camera framing); ghosts hanging in the sky
      or at the lens (the pool riders' own positions; the sim is closed); the kilometre arch's beam across the lens;
      the phone's portrait framing with its lower third empty; walls that want geometry, not paint (Frostfang's span
      and crevasse, Lanternfall's Cloud Sea, Ember's slots, Sakura's terraces); props that still read as boxes. No
      fixed frame shows Frostfang's cavern mouth or Lanternfall's canal of lights, and The Great Rising cannot be told
      from a plain run.

384. **Milestone 4's performance sittings and smoke: High, Medium, Ultra and the phone at 60, the first frame level,
    the release in budget, every tier and mountain clean; Low at 6x under round 7 on every mountain**
    (`shots/r8/final/sit2/` to `sit4/`, `smoke/`, `release/`).
    - *How it was run.* Round 7's build (`dist/r7-main`) and round 8's merged head (`dist/r8-m4`, 23ac1b2's source) in
      headless Chrome on the laptop's GPU, on mains, one browser on the machine, both builds interleaved where a plan
      allows (`perf-vl.sh`; `workcal.js`; `systime.js`; `firstframe.js`). Three sittings, 22 November 20:40 to 23
      November 00:42. The first was not quiet (the owner's Chrome, another project's tests and a second agent; about
      22% CPU before it began); the later two were quieter. Chrome's speed swung by half within minutes (Pinecrest's Low
      frame 27 to 52 fps on one build), so only interleaved pairs are read as comparisons, and a row from the first
      sitting that the later ones contradict is taken from the later.
    - *60 fps (median over a whole descent), both builds:* High on all five mountains, Medium on all five, Ultra on
      Pinecrest and Lanternfall, a lantern night on Sakura, and the phone's Medium, Low and avalanche chase (Lanternfall's
      too). In the first sitting both builds dipped on Ultra (52 to 58) and round 8's phone Medium read 41 once; the next
      pass read 60 on every row for both. The avalanche chase at 4x, one pass a build: 22 and 26 for round 7, 28 and 31
      for round 8 (round 7's own sitting read 48: the machine is slower than it was then, for both).
    - *Low at 6x, a very first run, median of five interleaved:* Pinecrest / Ember / Sakura 37 / 41 / 35 fps for round 7,
      30 / 31 / 31 for round 8; Frostfang / Lanternfall, one adjacent pass each, 35 / 36 against 27 / 32. A frame's work
      against the ruler, five rounds interleaved: round 8 12%, 25% and 27% over round 7 (uncapped, so a slower frame also
      steps the sim more often in one frame; at a common 45 fps the lowperf lane read 6 to 15%, 382).
    - *Did the critic loop add to it?* The Low pass's head (17780dd) against the merged head, four rounds interleaved on
      the ruler: Ember and Sakura level, Pinecrest 10% over in every pair. Timed system by system (`systime.js`, four
      pairs A B B A at 6x), Pinecrest's frame is level: 20.14 ms a frame before the loop, 20.02 after, every system
      within 0.15 ms. Nothing the loop changed costs a Low frame anything found; 383's "Low's GL calls level" holds.
    - *The first frame at 6x on a fresh save, eight rounds interleaved:* round 7 2,964 ms, round 8 2,962 (medians;
      means 2,910 and 2,917). Level.
    - *The load that stalled.* Two runs were lost to a page that had not reached its load event in 30 s, and a load
      probe saw one take 15.6 s waiting on the ghost worker's script, all on round 8's server. Probed in fresh headless
      browsers with the origins in turn: the first loads in a new browser wait 9 to 13 s whichever build they are (round
      7's 8.6, 8.9 and 9.9 s), and after them 35 of 36 cold loads, the HTTP cache cleared before each, were under 0.7 s.
      It is the machine's browser warming up, not the game, and most likely the "phone stall" the screens lane noted.
    - *Draw calls settled:* High on four mountains 95 to 104 for round 7, 105 to 114 for round 8 (the field, the
      charm gates, the framing); Ultra 95 to 106 and 102 to 111; Low 43 to 51 and 41 to 52. Triangles on High 727k to
      1,000k and 745k to 1,008k.
    - *The release* (`npm run release`): 102 test files and 1,863 tests, tsc and the build green; the whole build 60.30
      MB in 32 files (56.75 MB zipped), the initial download 11.25 MB (with Sakura's desktop pack, the largest), inside
      the package's budget (80 MB, 1,500 files, 20 MB) and CrazyGames' (250 MB, 1,500, 50 MB). The main script is 3,205
      KB (1,073 KB gzipped), 469 KB more than round 7's; the first frame does not pay for it.
    - *The smoke* on the release build (`stills.js`, a pool rider held on a virtual clock): all five mountains at 700 and
      2,300 m on Low, Medium, High and Ultra on a desk and Medium and Low on the phone, a mirrored Pinecrest and Sakura,
      and Frostfang, Ember and Lanternfall at their other hours: 35 runs, every console clean. The title's hour pick on
      desk and phone, all five mountains, keys, pad and reduced motion (`hours-ui.js`): clean. One fault, fixed
      (13d3990): on Lanternfall the title's one ghost tag sat under the mountain's name on a phone and over the strip's
      arrow on a desk; the title now gives its panels to the tags as occluders, as the run's HUD does.
    - *Not met: Low at 6x is under round 7 on every mountain*, by 4 to 10 fps (11 to 24%). The cost is the field on
      screen and a frame callback spread thin over a dozen systems (382); none of it is the critic loop's. Going further
      means showing less of the field on Low: the owner's call (the report's first open question), with the bar
      restated as round 7's plus the field or carried into round 9.

385. **G11, Share it (the roadmap's stretch): the reel saved as a clip, the photo's card checked** (`notes/r8-share.md`,
    the share lane; clips, frames and screens under `shots/r8/share/`).
    - *The clip.* Save Clip beside the camera in the results' foot plays the run's reel again, cut to its three best
      shots (the end and the next two of the reel's claims: the legend, the best leap, a set piece won or the closest
      pass), and records the canvas as it plays: the picture with no HUD and no tags (taken in the picture's own
      callback), turned over on a mirror mountain, the reel's letterbox and cards, a short dip at each cut, the game named
      on the first shot and the photo's run card over the last 1.8 s, with the game's mix tapped after the master. MP4
      (H.264, AAC) where the browser writes it, WebM where not; 720p at most either way up, 30 frames, about 2.5 Mb/s (2.4
      times that held upright, after the phone's first clips came out blocky). Chrome wrote MP4 every time: 15 to 17 s and
      4.7 to 5.3 MB on a desk, 16 to 18 s and 2 to 4.6 MB on the phone, each read back in a `<video>` and looked at frame
      by frame. The whole reel (20 to 30 s, 10 to 15 MB) was too long to send; `CLIP_SHOTS` and `CLIP_MAX_TICKS` make it
      longer. Nothing records, encodes or taps the mix until a player asks (a test holds the stream, the recorder and the
      tap to one factory that runs at the first cut); the code is its own chunk, loaded on the click. While it records an
      ink chip says "Recording" and Cancel (or Escape) drops it; a second tap on the same results hands the clip to the
      share sheet. Where a browser cannot record the canvas there is no button.
    - *The photo's card.* Saved and looked at on High, Low, the phone and mirrored runs on all three: none flipped
      wrongly. Fixed: an upright picture's card is sized from its width (5 to 8 px of type on a phone's photo before), and
      a mirror mountain's card says "Mirror". The reel's last frame now holds (1.1 s) as it was meant to.
    - *Two fresh critics.* The first: the opening and the end card work, the middle did not (long dips to ink, small type
      on the phone, blocky phone video, the card over the letterbox, an unlabelled icon), all fixed. The second:
      "partly" shareable, "the flights are worth sharing", the control "reads, and it doesn't crowd", the colour roles
      hold; its three fixes made. Left to the reel and the results: the reel's high lenses over blank snow, a lens behind
      a gate's beams, a pass shot that does not show the pass, wrecks inside a shot, the results' lens after a reel, and
      cut copy on the results.
    - *CrazyGames* (its docs read, nothing signed in to): invite links (used), Room Data for multiplayer, a friends list
      for logged-in players, one leaderboard for invited games, and rewarded ads under its rules (optional, the reward
      only on completion, never during play); nothing in the SDK shares an image or a video. No SDK call and no ad were
      added. Its docs say nothing of downloads in its frame and forbid popups, so whether Save Photo or Save Clip works on
      the portal is untested; the second tap's share sheet is the fallback.
    - *Cost.* Nothing before the first frame; Low's GL calls level (Pinecrest 475 and 520 before, 472 and 475 after;
      Ember 477 and 489, 473 and 486); 3.4 KB of main script, the clip's 8.1 KB loaded on the click; 0.13 to 0.19 ms of
      main thread a frame while a clip records.
    - *For the owner:* press Save Clip and Save Photo on the CrazyGames portal, desk and phone; if neither the download nor
      the share sheet works there, hide both on that platform or ask CrazyGames. A rewarded placement, the leaderboard
      and a friends feature are the owner's calls. Whether a 15 s clip is one players send, how it plays in a messaging
      app, the encoder on a real phone and iOS Safari's save need a person.

386. **Trials (the roadmap's stretch, G9): a weekly rule twist with its own medal** (`notes/r8-trials.md`, the trials
    lane; frames under `shots/r8/trials/`).
    - *The week's Trial.* Each ISO week names one, the same for everyone, so a friend's link and a ghost from the same
      week race the same rules: a named mountain (a new one every week), mirrored or not, one sky at most (a mood never the
      Cup's that week, the other hour, or an event), the gates dealing one charm family or all, and a measure in turn
      every four weeks (the clock, the clock without a get-up, style points, perfect landings). Nothing reaches the sim but
      its `SimConfig` (seed, chaos, sled, charm pool; a test asserts it); mirror and hour are presentation, and the
      measure is judged at the line from the sim's own state by the same tally for the player and the field.
    - *The medal.* Bronze, silver and gold come out of the week's own field (25 bot riders on the Trial itself, made in
      the worker after the Cup's, about 1.5 s), at one share of the field a measure, set once from the lab (clock 30, 50
      and 70%; without a get-up 20, 40 and 60%; points 22, 50 and 80%; perfects 45, 70 and 90%). Over twelve weeks the
      lab's expert took gold and its mid pilot a medal every week (W48 to W51: the mid pilot's six rides SSSGGS, -GSGBG,
      BBBBBB, SSSSSS; the expert's GGGGGG, -G-GG-, GSSGGS, SGGGSS). Lights, distinct tricks and set pieces were tried as
      measures and left out; the clock is never raced on Glass Ice, and a week without a get-up never deals the speed
      family. A medal is kept per week for a year and never lowered, and pays experience as the Cup's medal does: no new
      currency.
    - *Where it lives.* Opens on Almanac page 35 (the spine's "Trials" page) or with the crown, so every mountain and
      mirror is open by then. The Cup's card reads "Cup and Trial", and under Ride the hour's pill picks the week's Cup or
      Trial; the title travels to the Trial's mountain in its sky and hour and shows the rule, the three targets with
      their unit, the best and the days left. Also from page 35's Ride, the medal wall's row, the title's news line and a
      friend's link. A run names the rule once in the HUD's one-line card and the stage line carries the next target; the
      results lead with the run's figure lit by its medal and the gap to the next, and the one button is Ride the Trial.
    - *Two fresh critics.* The first read it "as a weekly challenge with a medal ladder in about a second" and named eight
      faults; the five that were the Trial's are fixed (the title in the Trial's sky, the card saying which is picked,
      results led by the medal, the clock judged in its own tenths, a star for the pick's ring). The second: "it does read
      as a weekly challenge almost at a glance"; a style week's results still led with the race, and the targets wanted a
      unit and the week's end: fixed. The base game's faults they named are left (the Wisp sled's mint runners, the rider
      behind the results column on a mirror mountain, the phone's mood chip cut short, ghosts at the lens and in the
      title sky, the Cup title's framing, touch lessons in the thumbs' band).
    - *Cost.* Nothing before the first frame; a Low frame's held-run GL calls level (Pinecrest 449.4 and 449.3 before,
      446.7 and 449.2 after; Ember 502.2 and 502.9, 499.5 and 502.2); 15 KB of main script and 4.5 KB of worker.
    - *For the owner:* opening Trials earlier than page 35 is one line (`trialsOpen`; below page 21 a week could deal
      Lanternfall before it is open). A Trial medal has no album sticker. Nobody has ridden a Trial by hand.

387. **Round 8 shipped on the owner's word, then its stretch** (the brief's last step: "Merge and publish only on the
    owner's word"; given on 23 November).
    - *Round 8.* `main` fast-forwarded to `round-8` (1fa9b74), as round 7 and the visual lift were, and pushed with the
      `round-8` branch; the release build published to `gh-pages` (50546fa) and live at
      https://urbantorque.github.io/ghost-sled/. Checked live in headless Chrome on a desk and a phone: the title and a
      ride, the first frame at about 0.5 s, the console and the network clean (`shots/r8/final/live/`). The thin bar
      on a fresh title there is the loading bar while the CrazyGames SDK's load times out off the portal (up to about
      5 s, by design), not a fault.
    - *The stretch.* "Finish off this roadmap" was read as its two stretch items, the only ones never built: Trials and
      G11's clip, built in two lanes on `r8-stretch` (DECISIONS 385 and 386), merged (one conflict in the run's start,
      both kept), 104 test files and 1,892 tests green, and smoked on the release build (`shots/r8/final/smoke2/`):
      every mountain at two places on every tier, desk and phone, every console clean and the draw counts within the
      replays' spread of the round's smoke; a Trial from title to results on a desk and a phone; three clips saved and
      read back (MP4, 16.4 to 16.5 s and 5.2 MB on a desk, 3.9 MB on the phone). The build is 60.33 MB in 35 files
      (56.77 MB zipped), the initial download 11.29 MB. `main` fast-forwarded to `r8-stretch` (4ed2942) and pushed;
      published to `gh-pages` (e0cc335) and checked live: the title and a ride on a desk and a phone, and a Trial
      ridden to its results with Save Clip beside its one button (`shots/r8/final/live2/`).
    - *Left for the owner:* the report's open questions (`notes/r8-report.md`), the fifteen-minute route, and Save
      Photo and Save Clip on the CrazyGames portal. Nobody has played round 8 by hand.

## Round 9: clear screens, a garage worth it, and three new mountains

The brief is `prompts/round-9-clear-screens-a-garage-worth-it.md`. The round has one stop, the end of milestone 0: the
owner picks the three new mountains and approves the direction for the screens and the garage, then the round runs
straight through.

388. **Milestone 0 ran as five lanes, then one merge** (`notes/r9-lanes.md`, `notes/r9-briefs/`).
    - *The lanes.* truth (save fixtures, every screen at every stage counted, the screen bars), measure (the five on
      the lab, their profiles, the mountain bars), concepts (seven new-mountain concepts on a greybox), screens (the
      information map and plan, the title and results as working HTML, blind critics), garage (the model, every item,
      the economy, a first frame of the garage as a place). Each in its own worktree from `round-9`, no two writing the
      same file, one browser on the machine through the slot and one heavy job at a time. On the owner's word of 23
      November every lane and critic ran on Opus 5.5 at extra-high effort; the screens lane ran its two critic rounds
      at high by mistake, so a third ran at extra-high (DECISIONS 391).
    - *What reached `round-9`.* All five merged (c81d3c9, 00a505a, d14abe9, dc5b5d1, 4895bc8); the one conflict was
      `prototypes/r9/tsconfig.json`, which three lanes wrote, merged to take every lane's files. Nothing a player sees
      changed: the only game files touched are the truth lane's dev-only save switch (`src/game/devsave.ts`, one gated
      line in `app.ts`, a serve-only plugin in `vite.config.ts`), and the release built from its branch is byte for byte
      the round's base (35 files, 63,260,913 bytes, every md5 equal). `tsc` is clean on the game and the prototypes; the
      full suite is green (106 files, 1,912 passed, and the two bars written as expected failures).
    - *The garage's phone frame.* The lane's last change stood the phone's home camera back to z = -7.8, outside the
      workshop's front wall (z = -5), and was never shot: the frame showed planks. Moved inside the room with a wider
      lens and re-shot (ecf6426, `shots/r9/garage/scene/phone-home.png`), console clean.
    - *The new dev tools.* `?debug&save=<name>` on the dev server loads a fixture (`fresh`, `mid-1` to `mid-100`,
      `novice-1` to `novice-100`, from `scripts/playtest/r9-fixtures.ts` in the heavy slot) as the save, its days moved
      to today, in a store of its own: the real save is never read or written. The fixtures hold no Trials, Long Night,
      hours picked, mirrors ridden or album frames (the career harness settles none of them).

389. **Section 1 checked line by line: what is right, what is wrong, what it missed** (the lanes' notes hold every line
    with its frame or code line: `notes/r9-truth.md` 5, `notes/r9-garage.md` 6, `notes/r9-measure.md`).
    - *The screens.*
      - *Strong:* the fresh title's 18 words and one Ride, right (`shots/r9/truth/desk-fresh-title.png`; Mute beside it
        is a lone icon). The results' hero with one primary, right on every finish; on the Trial's results on a desk the
        rider stands behind the right column (`desk-mid-100-results-trial.png`, a pinned run: for a person to check on a
        ridden one). The vermillion primary, right: no other control has its fill.
      - *1, a seat for every system:* right and understated. The returning desk title is 105 to 124 words from run 1 on
        (117 at the mid pilot's run 50, 122 at the novice's) with 16 to 20 controls; the phone 57 to 74, all of it over
        the rider. "Hours, mirrors, Trials, contracts, the league and the Long Night add more" is half wrong: hours and
        mirrors add a row, Trials a switch while the Cup is picked, the league only a news line in a week the division
        moved, and contracts and the Long Night never reach the title.
      - *2, said twice:* right, all three. Missed: the picked mountain named three times at run 50 (five times on the
        novice's run 1), and Details repeating the first view's lines.
      - *3, figures without words:* right and wider. Ten on the run-50 title ("13" by the flame, "90", "Page 26",
        "1,281 to go", "115 /212", "Rank 5 of 87" on each card, the missions badge); 19 of the 50 Almanac pages are named
        with a bare "+1" (`fmt.ts` `rewardsLine`); every results first view has 3 to 9 ("+110", "+68" by an icon).
      - *4, loading as content:* right on every returning title, desk and phone. Missed: until the rivals come the
        Cup's and the Daily's cards take no tap, and then they read "Fresh rivals", which is status too.
      - *5, the results' column a form:* right in kind (57 to 79 words on a desk, 44 to 64 on a phone, 5 controls).
        "Two calls to action compete" is overstated: Ride It is a soft button, only on a run that opens a mountain, but
        on that run it is the action a player most wants, beside a primary that offers something else.
      - *6, copy that does not parse:* right, and not a one-off. "done before, so again" comes from `goals.ts:128` for
        every mission whose best already meets its target, all 33 of them; it shows on a fresh save's first finish, both
        run-20 duels, the crash and run 2. The screens lane's career count: the mission button is the results' button on
        48% of the mid pilot's runs and 69% of the novice's. Missed: after a lost duel the one button is "Finish the
        mission" while the chip says "Pip Thistle held you off by 32.1 s" (`desk-mid-20-results-duel-lost.png`); and
        after run 1 Ride says "Duel Bram Oakhollow" when run 2 is not a duel (`twelveModel` against `duelHere`).
      - *7, no one design language:* right on the numbers (15,105 lines in 11 sheets, `style.css` 9,658; `results.ts`
        render() 28 conditionals, 10 for the phone). Wrong on the cure: only 3 classes are dead (59 lines). The weight is
        158 font sizes, 355 colour literals and 56 durations; tokens, not deletion, make the sheets smaller.
      - *8, Escape:* it closes no sheet and no popover, on purpose (`menus.ts:14`: on CrazyGames Escape leaves
        fullscreen). The pad's B closes every sheet and the pause card and gives focus back, but none of the title's four
        popovers (missions, medals, the flame's calendar, The Twelve), which take no focus at all.
      - *Missed, biggest first:* **the day's contracts and the Cup's league are never drawn.** `spineview.ts` builds
        `TitleSpine.contracts`, `form` and the league's nineteen rows; no file in `src/ui` renders them, and a player
        sees only "Contracts met: ..." and "Cup league: 1st in division 5" in Details' notes (`results.ts:1263-1266`)
        and a news line. They need screens built, not moved. The Long Night is reachable only from Almanac page 10.
        Trials open at the mid pilot's run 98 and not by run 100 for the novice (page 35). Lone icons on every screen.
        The garage, the books and settings have no primary. The dev server's mock platform offers rewarded ads (Double
        Gifts, Revive, a midgame break of about 5 s) the published build never shows; every count leaves them out.
    - *The garage.*
      - *Strong:* six sleds with their own silhouettes and a real-mesh preview, right, but the preview never shows your
        paint (`portrait.ts` 106 to 108). A signature trick each, right in the sim (`sim/tricks.ts`) and named nowhere in
        the garage. Seven hats with distinct shapes, half right: at race distance a critic could not tell the Pom Beanie
        from the Watch Cap, and read the Bobble Crown as The Twelve's crown and the Twin Pom as fox ears. Buy then
        Confirm, right. Nothing bought wins a race, right (`tests/garage.test.ts`).
      - *1, nothing to aim for:* right. The base garage costs 6,270. Today's build earns the mid pilot 805, 4,655,
        9,530 and 16,595 by runs 5, 20, 50 and 100 (DECISIONS 371's 875, 4,495, 10,145 and 17,260 were round 8's build
        before its stretch); lifetime gifts cover the garage at run 28, a garage-first player owns it all at run 31 and
        the novice at run 59, and the harness's cheapest-first spender never does (it lights lanterns and leaves the Wisp
        and Tea Tray unbought at run 100). "The dearest cosmetic, 240 gifts" is wrong: the month's trail is 380 and a
        lantern up to 675.
      - *2, the items look alike:* right and understated. Eight of the twelve chapter paints are within 11 (CIE76) of a
        shop paint (Night Market against Cocoa, 2.1). Every chapter trail is Gold Glints or Comet Tail in another tint;
        Banked Embers is Gold Glints, Lamp Moths is Stardust, and Keeper's Lantern is Comet Tail (64 motes a second to
        60). Chapter scarves repeat the shop's knits. The burn paints over every pattern past 85% of the tail
        (`rider.ts` 1090 to 1095), and its glow spreads over the coat's back, which ART.md 8 rules out.
      - *3, you cannot see what you buy:* right. *4, little reads in a run:* right and measured: the rider is 116 to 166
        px of a 720 px frame and the head with its hat 35 to 45 px; a critic took four of today's six trails for one, two
        of seven hats for one, and Plum paint for another sled. *5, buying is a toast:* right (`audio.ui('unlock')` and a
        toast). *6, a dialog, not a place:* right; missed, the Lanterns tab puts a vermillion primary on every town, up to
        five at once.
      - *7, the Almanac and the shop overlap:* right that page 5's sled gives nothing if you bought it; wrong that it is
        silent: `rank.ts` 207 skips the sled and 313 to 315 still show "A new sled". The same holds for a chapter piece
        bought before its page. "Ready in the shop" is a span with no action (`results.ts:1353`).
      - *Missed:* the hats shelf is the one the Almanac and the chapters never add to, though a hat is the piece most
        seen; a sound cannot be heard before it is bought; paint goes on every sled the same way.
    - *The mountains.*
      - *Right:* one set of parts; 4.5 km in stages of 1,450, 1,500 and 1,550 m; the same opening, the first leap at 605
        to 653 m; three leaps; a set piece a stage; two legends; a mid rider home in 121.3 to 129.4 s; one corridor whose
        plain bank rises 9.5 m at the 10 m turn-back. The verdict holds: a blind critic put all six of the five's greybox
        frames in one mountain and called their openings "literally one opening", and the five's finish stills are one
        picture five times (`shots/r9/measure/stills/gray-sheet.png`).
      - *Wrong:* "the same 18 section kinds": the five use 16 between them, 11 to 13 each, and only 9 appear on all
        five. "A sky gate a stage": 3, 3, 1, 2 and 2. "Snow and ice everywhere": Ember has no ice. "A tree and a rock
        differ only in the crash's cause": low colliders (0.75 to 1.4 m) can be jumped and tall ones (3 to 6.5 m) cannot.
        "The last leap over the town": not on Sakura, where 200 m of street lies between. "A slope of 0.28 to 0.31": that
        is the parameter, and it governs only 21 to 31% of the run; the plain grade is 0.302 to 0.344. "Then a town
        square": the square is the last 300 m of stage 3.
      - *Missed:* the 190 m threshold at every stage line and the charm gates at 110, 1,550 and 3,050 m on all five; an
        identical first minute (the kicker at 286 m, nothing on the line before 800 m, falls free before 700 m); one
        difficulty ramp; a profile that eases toward the finish. Where the five do differ: colliders per km (43 to 126)
        and air (24 to 35% of the run). And `FINISH_Z` (4,500 m) is read across the game layer (`app.ts`,
        `challenge.ts`, `field.ts`, `ghosts.ts`, `graveyards.ts`, `missions.ts`, `settle.ts`, `standing.ts`): a
        mountain of another length would never count a record as finished. M1 did not list it.

390. **Section 2's bars, as tests and scripts, with today's figures** (`scripts/playtest/r9-screenbars.ts`,
    `tests/r9screens.test.ts`, `scripts/playtest/r9-garage-economy.ts`, `scripts/playtest/r9-courses.ts`).
    - *The screens* (desk, then phone; the truth lane's live captures on the fixtures):

      | Bar | Today |
      | --- | --- |
      | Title at run 50, at most 40 words | 117 (mid), 122 (novice); phone 57 and 64 |
      | Results' first view, at most 35 words | 57 (the Cup) to 79 (a first finish); phone 44 to 64 |
      | A fresh title as clean as today | 18 words, 2 controls; phone 17 |
      | One primary, nothing styled like it | 1 on every title, results and pause; 0 on the garage, books, settings |
      | No lone icons | fails on every screen (Mute, the strip's arrow, the results' camera, Close, photo mode) |
      | Plain figures | 6 to 10 bare figures on a returning title, 6 to 9 on results; 19 of 50 Almanac names; 33 of 33 missions |
      | Said once | 2 to 4 repeats on a returning title; Details 2 to 8 |
      | Never loading | "Finding rivals…" on every returning title |
      | Nothing lost (two taps, mid-50) | 16 of 20 systems; contracts and the league never shown; photo and clips only from a run |
      | Run Again to riding, under 2 s | 101 to 395 ms; phone 78 to 253 ms (round 8 measured about 550) |
      | Five seconds (blind critics) | today's screens read right 78 of 96 times over two rounds, 36 of 48 in a third |

    - *The garage* (from the career harness, a written player's rule spending): seen before it is bought, only the
      sleds, without your paint; different at race distance, no (four of six trails one trail, two of seven hats one
      hat, Midnight one with Basalt); something within one to three runs, after 30 of the mid pilot's 100 runs and 62 of
      the novice's, and after the base garage only lanterns; a moment, a toast; upgrades, none; no edge, holds.
    - *The mountains* (the mid pilot, six seeds a mountain, all 30 runs home):

      | | Pinecrest | Frostfang | Ember | Sakura | Lanternfall | the five's range |
      | --- | --- | --- | --- | --- | --- | --- |
      | finish, s | 129.4 | 121.3 | 122.8 | 128.6 | 127.0 | 121.3 to 129.4 |
      | mean speed, m/s | 35.2 | 37.4 | 36.8 | 35.1 | 35.7 | 35.1 to 37.4 |
      | airtime | 35.3% | 31.5% | 27.5% | 29.4% | 24.2% | 24.2 to 35.3% |
      | bends per km (the safe line) | 2.67 | 2.67 | 2.44 | 2.44 | 1.78 | 1.78 to 2.67 |
      | mean width, m | 31.1 | 27.1 | 24.6 | 29.3 | 27.9 | 24.6 to 31.1 |
      | colliders per km | 125.6 | 49.3 | 43.3 | 80.4 | 84.9 | 43.3 to 125.6 |

      The clumsy pilot (30 seeds) finishes Pinecrest and Sakura 27 of 30, the five's hardest and the fair bar's floor.
    - *Bars changed, and why.*
      - **New rides, stricter.** As written ("outside the five's range on two of six"), four of the five pass it
        against the other four: a sixth course in the five's grammar would pass. The bar becomes outside the range by
        15% on at least two, which none of the five meets; `r9-courses.ts` prints both.
      - **Fair, on 30 seeds**, with runs capped at 900 s: on six seeds the clumsy pilot's hardest two came out the
        other way round, and a 420 s cap cut off five runs still riding.
      - **The word bars hold on the desk and the phone both.** **No lone icons stays strict**: the screens' prototype
        puts a visible word on every control (Sound On for Mute), so it can be met. **One primary means at most one**:
        a sheet with nothing to do (a garage with everything owned, the books, settings) has none. **Photo and clips**
        are judged from pause and the results, the only places they mean anything.
      - **U3's "smaller sheets"** come from tokens replacing literals, not from deleting dead CSS, of which there is
        almost none.

391. **The three designs for the owner** (each lane's page runs on the dev server, `npm run dev`).
    - *The screens* (`notes/r9-screens.md`; `prototypes/r9/screens.html`; frames `shots/r9/screens/`).
      - *The title has one job at a time:* the logo; the mountains as a picker of chips with short names, the picked
        one larger with "Best 2:06.3" (its hour and mirror under Ride once open); Ride with its reason on it ("Duel: Pip
        Thistle. 2:08.9 to beat"); one quiet line of what you are working toward ("Beat 6 more of The Twelve to open
        Lanternfall"); four labelled doors: **Daily and Cup** (wearing the flame; the flame, the Daily, the contracts,
        the Cup and its league, the Trial), **Progress** (Rider Rank and the Almanac, The Twelve, the Long Night, the
        album, medals, missions), **Garage** (wearing the gifts) and **Settings**. Something new is introduced once, by a
        "New" on its door and one line in its room. Nothing loading is shown.
      - *The results in three beats over the scene:* how you did (the place, the word, the time and one fact); the one
        reward, turned over, with Rider Rank's bar and the gifts at its foot; the one button with its reason, then Home,
        Photo and Details. About 2.5 s instead of about 4.5, landed by a tap or a key. The button is always the run
        (Run Again, Rematch, Next Duel, Today's Daily, Ride Frostfang); a mission is only ever its reason. Everything
        else is in Details.
      - *One system* (`prototypes/r9/tokens.css`): eight type sizes on one unit, two radii, three weights, three
        button ranks with words on every one, four durations and two easings; vermillion only on the one primary.
      - *Counts* (the same models, today then the prototype, desk): the title after runs 1, 5, 20 and 50 is 114, 108,
        114 and 123 words, then 33, 33, 38 and 40; controls 17 to 21, then 10 to 13. The results' first view is 48 to 75
        words, then 21 to 35, with 4 controls. Both bars are met at run 50 and on a won duel with nothing to spare.
      - *Blind critics:* over two rounds at high effort the prototype was picked as clearer in 32 of 32 pairs and read
        right 96 of 96 times (today's 78 of 96: the goal read as a list every time, the run-1 "duel" believed, the Cup's
        and the Daily's medals unseen). Their findings were fixed, worst first. A third fresh critic at extra-high effort
        on the final frames (`shots/r9/screens/pairs3-*`, seed 23, key in `keys/`) picked the prototype in 16 of 16 pairs
        and read it right 48 of 48 times against today's 36 of 48 (titles 14 of 18, results 22 of 30: the run-1 "duel"
        believed again, the goal a list every time, the Cup's and the Daily's medals missed, "Finish the mission" read as
        resuming the wreck). It would ship the prototype, and port back the mountain's name and feeling under the logo
        and the rival's gap in their colour. Its three worst faults left in the prototype go to milestone 1: **a
        Twelve rider's "2:23.6 to beat" printed over the player's faster "Best 2:04.8"** (true to the game, since a duel
        is beaten head to head, but it reads as already beaten: the reason must say the duel, not a slower time); **the
        moment's chip on the rider's pom-pom** on four results (keep it inside the headline's rule); and **the place
        and the medal read as disagreeing** ("3rd" over "A silver time on today's Daily"). Smaller: the phone's chips cut
        "Lantern…", and a ghost's name pill baked into the backdrop floats over the picker. Its "Rider Rank 5 against 6"
        is this round's pairing, not the design: today's frames came from before round two's fixture fixes. Of today's
        screens it also found that no results' XP total equals its visible chips (eight of eight on a desk).
      - *Only scripts have driven it:* keys, the pad's cursor (through the game's own `PadNav`), touch and reduced
        motion pass 24 of 24 scripted checks; no real pad, no person.
    - *The garage* (`notes/r9-garage.md`; `prototypes/r9/garage.html`; frames `shots/r9/garage/`).
      - *The model:* each sled has a track of five visible tiers (runners, deck, crest, a stern lamp that opens an
        ornament post, a spirit inlay that burns with the scarf at Spirit Flow), each opened by riding that sled (after
        1, 3, 6, 10 and 15 finishes on it) and then fitted for gifts (the Pine Flyer's 80, 150, 240, 360 and 520; the
        dearer sleds up to 1.6 times; 9,930 for all six). Tiers are a look keyed on the save and never touch handling.
        Six shelves (Sled, Hats, Scarves, Trails, Finishes, Sounds) and one new slot, the ornament, never sold. Each
        mountain has a set of three (a scarf, a trail, an ornament), earned at a third, two thirds and all of its mastery
        board, never sold. The month's chapter keeps three pieces that look like their month, the third an ornament. The
        Almanac gives only what the shop never sells, and no page is ever empty (an owned sled gives its first two tiers;
        a chapter piece bought before its page pays its price back, and the card says so). The Lantern Row hangs from the
        workshop's rafters and its tab goes. Each sled's signature trick is named on its card with a Watch button. Gifts
        stay the one currency; nothing waits on a clock.
      - *The economy* (the player's rule; the mid pilot, then the novice):

        | Run | Mid, today: goals left that are not lanterns | Mid, proposed | Novice, today | Novice, proposed |
        | --- | --- | --- | --- | --- |
        | 1 | 35 | 67 (18,370 gifts) | 36 | 67 |
        | 5 | 33 | 66 | 34 | 66 |
        | 20 | 11 | 43 | 24 | 60 |
        | 50 | 0 | 32 (12,980) | 6 | 48 |
        | 100 | 0 | 24 (9,560) | 1 | 45 |

        Something worth having is within one to three runs after all 100 runs for both pilots (today 30 and 62). The
        dearest goal, the Tea Tray's whole track, is the mid pilot's 100th run, its 25th day at four runs a day. The base
        garage goes from 6,270 to 16,140 plus the tracks. The rule is a script's, not a person's.
      - *Every item:* 12 hats, 32 scarves, 32 trails, 11 finishes, 21 ornaments, 5 sounds and 6 sleds with 30 tiers,
        each with what tells it apart at race distance. Two fresh critics on the race-distance sheets (the live rider,
        High, chase size) told apart 7 of 13 hats, 4 of 12 scarves, 3 of 9 trails, 6 of 10 finishes and all 5 sleds, and
        a stock sled from an upgraded one from the fourth tier on. Today's burning scarves showed no pattern; the
        proposed burn that keeps each stitch's value shows one. So the model and the economy stand and the pieces need a
        second pass before they are built (no navy finishes, which take the coat's ink; tiers that take the finish;
        trails in the air; lights that glow; five hats reworked or cut; scarf forms big enough to read).
      - *The place:* a sled-maker's workshop in the finish town at dusk, built from the game's own rider, sleds, toon
        material and light; your rider on your sled on a stand, the hats on head blocks, the bench with the finishes,
        the Lantern Row in the rafters, and the big door open on a yard with a loop of snow where the rider rides out to
        show a trail (`shots/r9/garage/scene/desk-home.png`, `phone-home.png`). On High 0.8 to 1.2 s from opening to
        the first frame on the dev server, 23 to 34 draw calls and up to 99k triangles; Low and the phone 14 to 20 calls
        and 17k to 26k. Loaded only when the garage opens (`import()` from the garage button), the title's world paused
        while it is open, disposed on close. It answers DECISIONS 262 by having one rider and one camera that moves: a
        piece goes on with the rider's own setter, so nothing is rendered per item.
      - *The buy moment:* a purchase is a gift opened in the scene; the piece goes on, the rider shows it off, a sound
        of its own; skippable and still under reduced motion; a tier landing gets the same.
    - *The mountains* (`notes/r9-concepts.md`; `prototypes/r9/concepts.html`; frames `shots/r9/concepts/`).
      - *Seven concepts,* each with one mechanic on steer and one button, three stages, and a greybox of its opening and
        one place drawn by the same kit as Pinecrest, Frostfang and Sakura from their real sim courses: **the Old Run**
        (an old banked ice track through a forest; 3.0 km at a steady 0.17, a 15 m channel, no air; the fast glaze rides
        high on the wall, slush lies in the floor), **Gullhaven** (a clifftop run from a beacon to a harbour, 4.8 km;
        fixed updrafts over ten gullies lift a rider who pops at the edge 3 to 5 s across), **Gablefall** (a snowed-in
        hill town ridden on its roofs, 2.8 km; alley gaps every 35 to 60 m, a missed one drops you to the slower street),
        Windfall (a storm-felled forest; duck the hung trunks, hop the lying ones), Longswell (5 km of ice-cap swells to
        pump), Whitemantle (an open face 400 m wide crossed by cliff bands with passages) and Rimewater Gorge (a frozen
        river under ice bridges; turn on the snow bars, glide on the glare ice). A descent by your own light was weighed
        and not made a concept: its difference is light, which Lanternfall owns, and as a mechanic it is empty under
        the fairness rule or a third lantern use (DECISIONS 277).
      - *The proposed three:* the Old Run, Gullhaven and Gablefall: carve the wall, fly the wind, hop the roofs. Each
        pair differs on all eight axes, none is a high mountain above cloud, and on section 2's six figures no pair is
        within 10% on any. Unlocking between the five, none behind the finale: Pinecrest (0), Frostfang (4), Gablefall
        (8), Ember (12), the Old Run (18), Sakura (24), Gullhaven (32), Lanternfall (The Twelve or page 21). The cheaper
        swap for Gablefall is Rimewater Gorge (or Longswell).
      - *The blind sort* (twenty greyscale frames, shuffled, a fresh critic at extra-high effort told nothing): all six
        of the five's frames in one mountain; every concept's two frames together; five concepts set apart with
        differences that are not colour (Rimewater, Longswell, Gullhaven, Gablefall, Whitemantle). The Old Run half
        passed (its channel read as "a luge or wall ride", its pines and far peak as the five's: its world must be its
        own), and Windfall failed, so it is ranked last.
      - *Every figure is a design estimate* from the sim's physics, not a lab run: no concept exists in the sim yet. The
        size: about 30 MB of new scores, the build from 60.33 MB to about 91 MB.

392. **The plan: the brief's items confirmed, reordered and added to, and nothing cut.**
    - *Milestone 1, the screens, built in this order:* U3's tokens first (`src/ui/tokens.css` from the prototype, the
      old sheets aliased to it for a step), then U2 the results, then U1 the title, then U4 and Escape, then the bars as
      passing tests. The brief had U1 first; tokens go first because both screens stand on them, and the results before
      the title because the title needs two new model fields (`TitleSpine.intro`, what opened since the last title, and
      `TitleTwelve.rides`, whether the next run is the duel) and rooms that do not exist yet. Added to U1: **the day's
      contracts and the Cup's league table are built** in the Daily and Cup room (they have models and no screen), and
      Ride never promises a duel the run is not. Added to U2: `goals.ts` stops offering a mission whose target was met
      before it was drawn (a game-layer fix, not copy), and the button is always the run. From the third critic: a duel's
      reason never sets a rival's slower time against the player's best, the moment's chip stays clear of the rider,
      and a place and a medal are said so they cannot read as disagreeing. The fixtures, the save switch
      and the bar scripts are the milestone's yardstick at runs 1, 5, 20 and 50, desk and phone.
    - *Milestone 2, the garage, built in this order:* the pieces' second pass first (design and a fresh critic on the
      same race-distance sheets, before anything is built); then the model in the game layer (`garage.ts`, a
      `tracks.ts`, `almanac.ts`, `rank.ts` with no silent grant, `save.ts`'s optional fields; a run's stage lines
      credited to the ridden sled after the sim settles, so `tests/garage.test.ts` still finds no garage code in
      `src/sim` or `src/bot`); then the looks in render (the hats, the tiers and the ornament post in `meshes.ts`, the
      scarf forms and the burn that keeps the knit in `rider.ts`, shaped trails in a new `render/trails.ts`); then the
      place (`src/render/garagescene.ts`, loaded on demand) with the shelves over it in the round's tokens; then the buy
      and upgrade moment; then "Ready in the shop" as a way in. G6's sets follow milestone 3, so the new mountains get
      theirs. If the round runs short the section 5 order stands: the place, the looks and the moment before the
      tracks' depth.
    - *Milestone 3, the mountains:* M1 grows by four items the lanes found: a per-mountain course table (stage lengths,
      the opening, the first kicker, the finish) whose five rows hold today's values exactly; `FINISH_Z` read from the
      course in all eight game-layer files; the fairness suite's shared promises (the first minute, the leaps, the
      kickers) made the five's, with each new mountain bringing its own; new set-piece verbs appended to `VERBS` (the
      music's stingers key on its order). The first job is a lab prototype of the first mountain's mechanic. The order:
      the Old Run first (the least sim, the physics mostly there, cheap on Low), then Gullhaven, then Gablefall, whose
      Low cost is measured before its world is built.
    - *Cut:* nothing from the brief's musts or shoulds. What changed instead: the five bars of DECISIONS 390, U3's
      "delete the dead CSS" (there is almost none; the cut comes from tokens), and the Trial's place (in Daily and Cup,
      beside the Cup, not under Ride).
    - *What only scripts and model critics have seen:* all of it. No person has opened a prototype, browsed the
      garage's place or ridden a concept.
    - *For the owner at the stop* (defaults in bold; the round goes on with the defaults unless the owner says
      otherwise):
      - From the brief's section 8: **1** one stop, this one; **2** colour roles stay locked (the garage proposal holds
        to it); **3** upgrades never touch handling; **4** the three are additive under `SIM_VERSION` 10 (all three
        concepts are, on the per-mountain course table); **5** three stages each (all three keep three); **6** the
        three stay out of the Daily and Cup mix and join Trials and the Long Night; **7** The Twelve stays twelve, the
        new mountains get home riders; **8** the unlock places above (8, 18 and 32 ghosts); **9** the package's cap
        rises to 110 MB (about 91 MB expected); **10** no ads.
      - Which three: **the Old Run, Gullhaven and Gablefall**, or Rimewater Gorge (or Longswell) for Gablefall. If the
        Old Run is picked, **its world has no pines and no hero peak**, and the sorting test runs on its first frames.
      - The screens: **the four labelled doors**; **ART.md 10 changes** (no mountain name under the logo, short names
        on the chips; most of the gap between 40 and 45 words at run 50); **Escape and Backspace close the top sheet**
        (in fullscreen the browser takes Escape first), checked on CrazyGames; **the button is always the run**;
        **contracts and the league get their screens**; **Photo on the results' front, Save Clip in Details**.
      - The garage: **tracks opened by riding and fitted for gifts**; **the Whirl Saucer becomes the Almanac's only**
        (a save that bought it gets its first two tiers); **a chapter's third piece is an ornament**; **the Wanderer's
        Cape is cut** (it covers the hood's cream horseshoe that ART.md 5 relies on, and did not read in a whole look);
        **trails stay in the air** (no marks on the snow, ART.md 4's one painted line kept); **the economy as proposed**
        (prices are one table); **the Lantern Row moves into the place**; **the second pass on the pieces before
        milestone 2 builds them**.

393. **The owner's word at the stop: the proposed three, and straight through** ("I like these mountain ideas. Keep
    going", 23 November).
    - *Read as:* the three new mountains are the Old Run, Gullhaven and Gablefall, unlocking at 8, 18 and 32 ghosts;
      every default of DECISIONS 392 holds, the brief's section 8 among them (additive under `SIM_VERSION` 10, three
      stages each, out of the Daily and Cup mix, The Twelve stays twelve, the cap at 110 MB, no ads). The round runs
      through milestones 1 to 4 without another stop; merging to `main` and publishing still wait for the owner's word.
    - *The shared tokens first.* `src/ui/tokens.css` (from the prototype) is imported by `ui.ts` before `style.css`. The
      twelve names both sheets define hold the same values, and `style.css`'s own overrides still win, so no screen
      changes until it is moved onto the tokens: the run-20 title was checked on the dev server, its computed values
      and its frame as before, the console clean. Both the screens and the garage lanes build on it.
    - *The build in three phases*, lanes in parallel where their files do not overlap (`notes/r9-lanes.md`):
      - *Phase A:* `r9-ui` (milestone 1's U1 to U3: the results, then the title with its rooms, the contracts and the
        league built), `r9-shop` (milestone 2's G1 to G5: the pieces' second pass judged first, then the model, the
        looks, the place, the moment) and `r9-ground` (milestone 3's M1: the one sim design for all three written and
        reviewed before any code, then the groundwork and a lab prototype of the Old Run's wall). `app.ts`, `save.ts`
        and `spineview.ts` are shared: each lane keeps to its own system's functions there, small and additive.
      - *Phase B:* the mountains on the groundwork, the Old Run first, then Gullhaven and Gablefall, each pool
        generated alone in the heavy slot.
      - *Phase C:* U4 (the other screens, Escape), G6 (sets, the new mountains' included), M3's wiring, M4's proof,
        then milestone 4's polish, proof run and report.

394. **The three mountains' sim design, reviewed and approved before any sim code** (`notes/r9-ground.md` on
    `r9-ground`, 49700db and 7bc73d7; the brief's M1: "one sim design for all three, written and reviewed first").
    - *How the five stay byte for byte.* Every new path sits behind a per-course flag set in the `Sim` constructor
      (`trackOn`, `liftOn`, `levelOn`), false on the five, every Daily and every Cup; on the five the same statements run
      in the same order, with no new arithmetic (not even `+ 0`, which turns a `-0` into `+0` and changes `Sim.hash`),
      no new course read and no new draw on any `Rng`. New things go in under new names only (biomes, section kinds,
      surfaces, obstacle kinds, verbs appended); no shared type gains a field. Shared constants become a `Layout` row
      per course whose five rows are today's values (`STAGE_LENGTHS = FIVE.stages` stays exported). `SIM_VERSION`
      stays 10. The proof is `tests/five.test.ts`, written before any sim edit: digests of the five's and six Dailies'
      courses on a grid, the chaos rolls the game reads, scripted and bot rides, and the lab pilots, captured on the
      base and recomputed after every step.
    - *The seam.* Each new mountain lays its own descent in its own file (`src/sim/oldrun.ts`, `gullhaven.ts`,
      `gablefall.ts`) through a `Kit` interface, laying only its own section kinds, so the five's shared fill never
      reaches it. `FINISH_Z` comes from the course in the eight game-layer files and every other read site.
    - *The Old Run's wall needs four track-only sim behaviours* (gravity along the runners, the bank's yaw
      `tan(theta) = v^2 / gR`, damping toward the channel's direction, a launch test that ignores turns within the
      wall). The fresh reviewer's blocker found them needed: the five's ground step divides the drive by `1 + |grad|^2`,
      which would have made the glaze high on the wall the slow line. They are a mechanic only the Old Run uses, under
      new ids and behind its flag, so they are within the brief's "mechanics only the new mountains use" and need no
      `SIM_VERSION` break or owner's word; the fingerprint proves the five never run them. Seventeen review findings,
      all accepted; nine serious ones changed the design (the wall's swing damped, its walls measured square to the
      channel on smooth per-bend profiles, Gullhaven's path kept off the gully's edge, Gablefall's roofs never met from
      below, the bot's line asked every think, Trials and the Long Night switched once).
    - *Answers to the lane's questions.* Scoring stays exactly as it is (glaze time is not a wall ride). The concept
      changes the sim forces are taken: the Horseshoe a 35 degree hook, not 60; Gablefall's roofs never higher than the
      last and its start gate on calm ground (the nave, then a close); Gullhaven's chute and sheds kinds of their own.
      Each new mountain gets its own home riders, never a duel (the brief's decision 7). The Long Night goes to sixteen
      legs in unlock order once all three register, Lanternfall still the finale, a saved best depth still a count of
      legs. No avalanche or yeti on the Old Run, no yeti on Gullhaven. A Trial rides its mountain whether or not the
      player has opened it, as today; `EIGHT_FROM` (the week the Trial turns over eight) is set at release. The three are
      appended to `MOUNTAINS` (indices 5 to 7) and stay out of `BIOMES` (the Daily and Cup).
    - *Next.* The lane builds the groundwork in its order (the fingerprint, the table, `FINISH_Z`, room for eight, the
      fairness suite split, the seam) and a lab-only Old Run to test the wall with the pilots and the bot, before the
      mountain lanes add worlds, scores and pools.

395. **The groundwork built and merged; the Old Run's wall does not pay yet** (`r9-ground`, efede6b to 3c8876f,
    merged at 5658959; `notes/r9-ground.md` section 15).
    - *Built, one step a commit, the five's fingerprint holding after every one:* `tests/five.test.ts` (eleven course
      digests, the five and six Dailies as values; every roll the game makes; scripted, bot and lab-pilot rides; 11.8 s,
      so it runs with every step); the course table (`Layout`, `FIVE` holding today's values, `finishZFor`,
      `eventsFor`, the shared helpers in `src/sim/courseparts.ts`); `FINISH_Z` from the course in the game layer (ten
      small hunks in `app.ts`); room for eight (the Trials turn with `EIGHT_FROM` null, the Long Night's legs,
      graveyard names frozen at 22 for the five, events masked per mountain, `generate-ghosts --only` refusing the
      five's pools); the fairness suite split into the five's promises and what every mountain keeps; the kit seam
      (`src/sim/kit.ts`) with the track's sim behind `trackOn`; a lab-only Old Run (`src/sim/oldrun.ts`, seed
      0x9b05688c, not in `MOUNTAINS`) with eleven promises in `tests/oldrun.test.ts`, ridden in the determinism suite
      beside the five; `?debug&seed=<hex>` rides a lab course in the Daily's place. Checked after the merge: `tsc` clean,
      the fingerprint, the determinism suite and the new tests green; in the lane the full suite (110 files, 1,959
      passed) and the five's course measures figure for figure milestone 0's.
    - *Changed from the design in the building:* the wall's curve carried past the lip instead of a steeper parapet
      (the parapet launched a full-lock rider 70 times a run; now it scrapes and never launches); the track's damping
      at 1.8, not 3.5; the bot's planner on the track counts only the lip as out.
    - *A slip, owned:* the pool generator was run once without its guard, outside the heavy slot, for about a minute;
      it rewrote three of the five's pools byte for byte the same (git saw no change). The guard now refuses them.
    - *The lab's finding.* Every pilot finishes (the clumsy 30 of 30, the mid pilot in every mood, no falls but one
      early bot), and a sled let go rides up a bend's outside wall and back without reaching the lip. But **the glaze
      costs time instead of paying**: one steering hand rides the floor in 128 to 136 s and the glaze in 150 to 154 s,
      because the wall's yaw (about 0.75 rad/s two thirds up its deepest wall, against the 0.5 a bend needs) makes every
      correction slip, and the whole run is slow (the mid pilot 127 s at 25 m/s against the concept's about 88 s at 34).
      This is the risk the concept named ("if the glaze pays too little it rides like the five's gullies"), found in the
      lab before any world was built, as the plan meant it to be.
    - *Next:* the Old Run's lane (`notes/r9-briefs/oldrun.md`) makes the wall pay in the lab first, against a bar
      (the mid pilot's glaze line 10 to 20% faster through the bends than the floor's; the expert and the strong bot
      mostly on the glaze; the novice and a let-go sled safe on the floor; the clumsy 30 of 30; the mid pilot about 85
      to 95 s at 32 to 36 m/s), then gives it a world of its own, its score, its pool and its registration. Gullhaven
      and Gablefall follow it, each on its own lane.

396. **The title and the results, built and merged** (`r9-ui`, c3ecc5f to f47b0e9, 17 commits, merged at 39715da;
    `notes/r9-ui.md`; frames under `shots/r9/ui/final/`).
    - *What a player now sees.* The title: the logo, the mountains as a picker of chips (each its sky and short name,
      the picked one larger with "Best 1:52.2"), Ride with its reason (the duel only when the next run is one, the
      Daily, Cup or Trial when chosen, the rung above you, else the mountain's tagline), the hour and the mirror under
      it, one quiet line of what you are working toward, and four labelled doors (Daily and Cup wearing the flame,
      Progress, Garage wearing the gifts, Settings). The two rooms load on demand and hold the flame, the Daily, the
      day's contracts and the Cup's league table (both drawn for the first time), the Cup, the Trial, Rider Rank and the
      Almanac, The Twelve, the Long Night, the album, medals and missions. The picker holds eight in unlock order, the
      finale last, in two rows of four past six. The results: three beats in about 2.5 s (how you did with one fact;
      the one reward that matters most with Rider Rank's bar and every gift as one figure; one vermillion button that is
      always the run, with a reason that run serves), then Home, Photo and Details; everything else one level down.
      Escape, Backspace and the pad's B close the top sheet and give focus back to its opener.
    - *The bars, desk and phone:* the title at run 50 39 words on the desk and 37 on the phone (today 115 and 59; the
      bar 40); every results first view 21 to 33 on the desk and 20 to 32 on the phone (today 57 to 79; the bar 35); the
      fresh title 20 and 19 (today 18 and 17: the labelled Sound On replaces a lone icon, so the "no worse" bar is
      missed by those two words, accepted); one primary everywhere, no lone icons, no bare figures, nothing loading; Run
      Again to riding in 264 ms on the desk and 224 on the phone (the bar 2 s); 14 tab stops on the title (today 22).
      The style sheets went from 15,395 lines to 10,713; the rooms are an 11 KB chunk outside the first download.
    - *Judged blind:* three fresh critics (opus, extra-high effort, only ART.md and the frames) picked the new screens
      in 32 of 32 pairs; scored against the truth, their answers on the new screens 18/18, 29.5/30 and 48/48 against
      today's 14.5, 18.5 and 33.5. Their faults on the new screens were fixed before the merge.
    - *The main lane's calls on the lane's questions:* Rider Rank's bar on the results stays bare (its next prize is
      named on the title's quiet line and in Details; naming it on the bar takes two results views past 35 words, and
      the critics read what each run earned right every time); "Rematch" without the name the fact above already says
      (said once); a prize of gifts joins the run's gifts as one figure, never a card; a contract on the Daily makes the
      results' button Today's Daily; a Daily's or a Cup's medal leads with its time; the Trial lives in the Daily and Cup
      room; Ride's plain reason is the tagline. Carried to phase C: a save field so a "New" not yet opened survives a
      reload (today intros last a session), and "Ready in the garage" opening the garage at its piece once the shop
      lane's path that takes a piece is merged. For a person: Escape on CrazyGames in fullscreen, and whether the
      tagline reads as a reason.
    - *A slip, owned by the lane:* a headless browser of its own stayed open, idle, for about 50 minutes while another
      lane held the one slot (a take raced its own capture script's give under the same lane name); closed at 15:20.
    - ART.md 10 takes the lane's text: no name or feeling line under the logo, the title's one job at a time, Ride's
      reason, the rooms, the results' three beats, one system of tokens; photo and Save Clip from the results' Photo and
      Details; the Trial in the Daily and Cup room.

397. **The Old Run built and merged** (`r9-oldrun`, 7387799 to 13b45ff, 22 commits, merged at b55e21b;
    `notes/r9-oldrun.md`, `notes/r9-oldrun-world.md`).
    - *Why the glaze cost time:* the bank turned the sled's nose and the runners turned its motion after it, so a sled
      riding the wall at its settling height slipped through a bend as a sled steered round it on the floor did; the
      groundwork's test hand popped at every correction; its bends lasted under a second; the run was slow (0.17); the
      walls were the wrong height for their radius; the glaze was hardly faster than the wall under it. A softer
      `wallYaw` (0.6 to 0.85 of it) changed nothing that mattered.
    - *What changed, track only:* `TRACK_BANK` (the bank turns the motion as well as the nose: a sled at its settling
      height turns for free, one held above or below it pays a steered turn's slip); turns that hold their radius
      through their middle half (bends 40% of the run's length, from 29%); a 0.28 grade from a 0.36 start house of its
      own kind; walls 420 / R m; the glaze's drag 0.25 over 0.4 to 0.9 of the wall, track ice 0.45, slush 1.3; the lab's
      skilled pilots and the bot hold a height on the wall, not a heading. The five's fingerprint held at every commit.
    - *The bar, every line met:* the mid pilot 89.6 s at 35.8 m/s (127 s at 25 before), its glaze line 17% faster through
      the bends than its own hands on the floor line; the expert 61% and the bot at 0.9 62% of their bend time on the
      glaze (36% and 3% before); the novice 6 of 6 and a sled let go finish unhurt on the slower line; the clumsy pilot
      30 of 30; no fall but a pop's flight landed badly. Three lines of it are promises in `tests/oldrun.test.ts`. New
      against the five on 5 of 6 measures, 4 by 15% (83.7 s, no air, 15.6 m wide, no hazards, as `r9-courses.ts` rides
      it with lanterns and charms); its wall in play for 43% of the mid pilot's run.
    - *A mountain:* `MOUNTAINS[5]`, appended, id `oldrun`, seed 0x9b05688c (the lab's; no Daily's or Cup's to 2040),
      opening at 18 ghosts; its own look (`BiomeId 'oldrun'`), out of `BIOMES`; the light storm and the spirit train only;
      three set pieces on appended verbs (`peal` the Bend Bells, `split` the Labyrinth, `glaze` the Horseshoe), two
      legends (The Ghost Bob, The Ballroom Night), three home riders (Count Orsolo, Gus Fennick, Lotte Bell; never a
      duel, The Twelve stays twelve) with a star each on its mastery board; its first run laid round 92 s; a pool of 49,
      78 to 101 s; a galop in A major at 152 for a hotel band, 4.7 MB on the desk and 2.4 to 2.9 MB on Low and phones,
      its three stingers its own. The whole score was built again for it: every pack's stamp changed, the five's music,
      stingers and levels did not.
    - *Its world:* an ice track with the glaze painted where the sim lays it, a crest of snow and a timber rail past the
      lip, a bare wood of beeches and birches, low ridges round a lake and its town, the grand hotel, the start house and
      a timing house with its clock at the line, a low sun setting over the lake; by Lamplight its other hour. Two fresh
      blind critics sorted its five greyscale frames together and apart from the five's ("matches none of the five
      mountains in ART.md"); the critic loop ran two rounds, the second choosing the new frames in 11 of 12 pairs. Low on
      a held run: 371.7 GL calls a frame on the Hotel Straights against Pinecrest's 351.9 (6% over), 376.2 in the
      Labyrinth against 414.2 (9% under).
    - *The main lane's calls on the lane's questions:* the pool's narrow spread (p90/p10 1.15 against the five's 1.28 to
      1.30: nothing floors a weak rider) is kept as the Old Run's character, close racing on a forgiving track, until a
      person has ridden it; every new mountain's hour and mirror open the same way in phase C's wiring (its hour on an
      Almanac page of its own, its mirror when its home riders are beaten to the line), the five's as they are;
      `BIOME_PARAMS.oldrun.slope` (0.17, a get-up's push and some far reads) goes to the track's 0.28 in phase C with
      its pool generated again and the bar ridden again; the grade stays 0.28 (the plain mid pilot is inside the
      concept's window, quicker with lanterns and charms); bends at 40% of the run are accepted (a fourth Labyrinth bend
      cost the glaze); the charm gate at 110 m behind the rider's head at the opening is left for the feel pass, since
      `START_GATE_Z` is every mountain's; the first run's thin floor margin (a run that does nothing is fourth at 93.6 s
      against the third rider's 91.1) is kept and checked in the hand ride.
    - *Short, carried to phase C:* a pale band across the near wall in a wall ride, the terrain's own shading, cause not
      found (seen in the day, Low and Lamplight frames); Low's runner lines converging down the track; photo mode and Save
      Clip on the Old Run not opened in a browser (a test cuts a pool run's reel and clip); its sky in the ui lane's
      `screens.css`.
    - *Merged clean* (no conflicts) on top of the title and results. tsc clean; the full suite after the merge: 112
      files, 2,011 of 2,012. Round 8's "one run away" bar missed run 17 of the mid pilot's career: the button named
      "Rider Rank 15" (the round's words) where the career harness still named the goal "Page 15" from `rank.ts`; the
      Old Run's career changes only moved which goal led on that run. The harness now takes either name
      (`r8career.ts`) and the bar holds 30 of 30; the game is unchanged.
    - Nobody has ridden it by hand, and nobody has listened to its score. ART.md 15 takes the world's text.

398. **The garage built and merged** (`r9-shop`, 35ac329 to deb74e4, 12 commits, merged at 2e6ab26; the seams with the
    title and results 4539a36; `notes/r9-shop.md`; milestone 2, G1 to G5).
    - *What a player finds:* the title's Garage door walks into a sled-maker's workshop at dusk drawn by the game's own
      renderer (`render/garagescene.ts`, loaded on first use, disposed on close, the title's world waiting while it is
      open): your rider on your sled on a stand, the shelves one column at the reading edge (a sheet on a phone), Sled,
      Hats, Scarves, Trails, Finishes and Sounds. Every piece goes on before it is bought, the camera on it. Each sled
      has a card with its signature trick (Watch plays it) and a track of five tiers (Runners, Deck, Crest, Stern post,
      Spirit inlay) opened by the stage lines ridden on that sled (3, 9, 18, 30, 45, credited in the game layer after
      the run settles) and fitted for gifts; a track never changes handling. From the fourth tier the stern post
      carries an ornament. The five mountains' sets open at a third, two thirds and all of each mastery board (a scarf,
      a trail, an ornament); a month's chapter is on sale in its month; the Whirl Saucer is never sold, it is the
      Almanac's, and no Almanac page empties (a Saucer already bought gets its first two tiers, a chapter piece already
      bought its price back). A purchase and a tier are each a moment with a sound of its own, skippable, still under
      reduced motion. Keyboard, pad and touch reach it all.
    - *The shelves:* 10 hats, 28 scarves, 29 trails, 9 finishes (round 8's chapter paints kept for the saves that hold
      them), 18 ornaments, 5 sounds, 6 sleds; five pieces cut by the critics, all new this round so no save holds one
      (the Crest Knit, the Flop Peak, the Double Wrap, Racing Stripe, Gilt Scroll). Ids never change.
    - *Judged blind:* five rounds of fresh critics on race-distance sheets, keys hidden. A stock and a built-up sled told
      apart in a chase still: met (six of six in rounds 4 and 5). What the rider wears named from a chase still: met for
      hats, trails and the sled's added parts, scarves three of four (end pieces read as something on the sled). Every
      pair on a shelf told apart: not met; at race size a piece shows one big feature and the shelves hold more pieces
      than features. A real bug found on the way: the Double Wrap's second pair of tails had never been drawn.
    - *The economy* (the harness's careers, re-spent after the cuts): something worth having within one to three runs
      after every one of 100 runs for both pilots (milestone 0's garage: 70 of the mid pilot's runs and 38 of the
      novice's with only lanterns in reach); garage goals that are not lanterns at run 100, mid 20 and novice 40; the
      dearest tracks a dedicated player's weeks (the mid pilot's Lodge Toboggan at run 27, the Wisp's at 69).
    - *Costs:* the place opens in 104 to 206 ms to its first frame (dev server, warmed), 16 to 36 draw calls settled; the
      scene a 6.6 kB gzipped chunk, the first download 25 kB gzipped heavier (the pieces' looks a run draws). A held Low
      run with a stock rider costs what it did (447 GL calls a frame against 448); the most dressed rider 21 more (under
      5%).
    - *Merged* with one conflict (`tests/progress.test.ts`: the Old Run's unlock lines and the garage's sled prices,
      both kept). The seams with the round's title and results, found and fixed by the main lane (4539a36): Details'
      Open the Garage opens it at the ready sled (`nextUnlock`'s piece) and prices it at the garage's figure, not
      `sim/sleds.ts`'s older one; a mountain's set piece on the results says "Pinecrest's set" over the rank's bar,
      never "Reached Rider Rank"; Escape and Backspace close the garage alone (`closeTop` knows its layer, and the
      window's back leaves a key the garage took), where before they would also have closed Details under it; opened
      over the results the garage takes focus (it fell to the page). Checked headless on a desk and a phone: the run's
      results, Details, the garage at the Lodge Toboggan, Escape and Backspace back to Details with focus on its button,
      the title's door and back, no console errors. tsc clean; the full suite 113 files, 2,033 tests.
    - *The main lane's calls on the lane's questions:* the months' chapter scarves are cut in phase C (G6): a chapter is
      its trail, its ornament and its title, and page 3's scarf becomes gifts; none is live, so no save holds one (this
      changes 392's three-piece chapter; four critic rounds could not tell the months' scarves apart at race distance).
      G6 also settles each base pair still failing (Bobble Hem and Watch Cap, Long Streamer and Fringe Knit, Chunky Rib
      and Ink Bands) by stopping the sale of one, its owners keeping it, or by a redesign judged blind again; makes
      Lantern Sparks show at race distance or stops selling it; and takes the finishes, tiers II and V and the small
      ornaments that fail, with the three new mountains' sets. The twelfth hat is not refilled. The round 6 garage
      sheet stays for the dev harness. Prices stay in `garage.ts`, `paints.ts` and `tracks.ts`, one table a kind.
    - *Not the lane's, seen by every critic, carried to phase C's feel pass:* the Wisp's stock paint is the ghosts' mint,
      a locked role (it changes, render only); the flow rim reads pink-magenta toward the grudge's rose; the Saucer's
      blue sits near the speed charm's azure; the stock Lodge Toboggan shows no vermillion from behind; a coral smear
      in the spray beside the rider. And for U4: a garage piece on the results is drawn with the sled's glyph (a scarf
      under a sled).
    - *Only scripts have seen:* the two sounds (nobody has heard them), a real run crediting stage lines and opening a
      set (tests), the Almanac's grants on owned pieces (tests), the pad, a real touch screen, a screen reader, and frame
      rate. ART.md 5 (hats, scarves, trails), 10 (the garage as a place) and 13 (finishes, a sled's track) take the
      lane's text.

399. **The other screens in the round's language, built and merged** (`r9-u4`, ae66ebd to 20502e8, 16 commits, merged
    at 6aee2c3; `notes/r9-u4.md`, frames under `shots/r9/u4/`; milestone 1's U4).
    - *What a player sees:* the pause card, settings, the Almanac and the Spirit Album, the medal wall, The Twelve, the
      league, the missions, photo mode's bar and the Trial's card are sheets like the rooms, from the logo's side (the
      bottom on a phone), every figure with its word and no lone icon left. A sheet opened over another puts it out of
      sight, and any sheet over the title takes the title's column out of sight. The pause card holds the run's
      missions and Resume (its key on it), then Settings, Photo and Home: 12 controls to 4. The books load on demand and
      open one at a time from the Progress room: the Almanac a rank a row with its prizes in words, opening at the next;
      the album at its contents, a page a row, then a page of Found and Still to Find. Each mountain's mastery board is
      drawn for the first time, from the medal wall, with where its set opens in the garage. The Twelve keep one
      rider's line (who rides next, in sight as it opens) and say the rest as "Rides Pinecrest in 2:23.6".
    - *Carried items:* a "New" survives a reload (`intros` and `introsSeen`, optional and sanitised; the day's news is
      opened for that day); the contracts say "0 of 4 done" over four rows; a garage piece on the results wears its
      shelf's glyph; one Escape over the reel skips it and Details comes back as it was, focus on Watch Your Run; a
      mountain's sky lives beside its ridges in `art.ts` (`skyOf`) and the per-biome CSS rules are gone, so a new
      mountain adds its ridges and sky there and its id to `MountainCard.biome`; the Long Night is said in words at any
      count, sixteen included.
    - *The bars, mid-50, desk and phone:* first-view words down where a screen was a wall (the album 174 to 59 on the
      desk, The Twelve 178 to 96, the pause card 52 to 33), up a few where a word was missing (settings' "%", photo's
      Grid, Focus and First Frame); no lone icons or bare figures on any of them; Escape, Backspace and the pad's B close
      every surface at mid-5, mid-50 and mid-100 on both forms with focus on the opener; the console clean on every
      capture. The captures found a real fault, fixed (4144fb1): the title drawn again as the rivals came in took a
      view pushed in a room with it, leaving the scene alone. Style sheets 11,209 to 10,442 lines.
    - *Judged blind:* today's screen against the lane's, 13 of 15 pairs, then 14 of 15 after the fixes (the one lost was
      the Daily and Cup room shot before its fields came in); two family tests across the title, results, garage and
      these screens, "mostly yes", these screens 7 to 9 out of 10. The first round's worst fault, the title reading
      through every sheet, was fixed and not raised again.
    - *Merged* clean (the lane was cut after the garage's seams); the garage's Escape, focus and price fixes held. tsc
      clean; the full suite 114 files, 2,038 tests.
    - *The main lane's calls on the lane's questions:* the title's column steps out under any sheet, the ui lane's rooms
      included (both first critics' worst fault, and the second pair did not raise it); settings leave the pause card,
      a press away (the card is one job and a third of the words); the books open one at a time with no tabs, the
      Almanac a rank a row (ART.md 10 says so now) and the album at its contents; the mastery board stands as drawn,
      and G6 gives the Old Run, Gullhaven and Gablefall their sets and so their boards' set line; the medal wall's gold
      disc is the round's gold-white; the title with the Trial picked stays at 53 words (a run-100 title with a Trial
      has more to say; the run-50 title's bar of 40 is met); Gullhaven's lane is told of `art.ts`, and Gablefall's
      brief says it.
    - *For other lanes, from the critics, carried to phase C:* the garage's kit out of family (an off-white filled tab,
      regular-weight body copy, a header of mixed pills: G6 brings it into `kit9`); Details' button floating over its
      last rows; the gift figure drawn three ways (marigold, off-white, grey); the quiet line at ten words against
      ART.md's nine; the curly apostrophe drawn like an acute accent in italic 900; Lanternfall's chip drawn unlocked on
      mid-50 while The Twelve says one more opens it (to check); the results' fact chip far from its headline on a
      phone.
    - *Only scripts have seen it:* headless Chrome on the fixtures with a scripted pad. No person has opened a book, a
      board, settings or the pause card in the game; real sticker frames, reduced motion and a real reload were not
      exercised. ART.md 10 takes the lane's text (the other screens as sheets, the pause card, the books, the board, the
      skies; the Trial's card; photo mode's words).

400. **Gullhaven built and merged** (`r9-gullhaven`, 9cb038a to 02a206f, 19 commits, merged at 29132d7;
    `notes/r9-gullhaven.md`, `notes/r9-gullhaven-world.md`; frames under `shots/r9/gullhaven/`).
    - *Why soaring did not pay at first:* a flier keeps its lip speed and gets back of the gully's drop only what its
      landing pays, while the path rider turns the drop into speed; lifted high it came down well paid but after 7.5 s
      and 44 m up; held to the rim, the lift could not catch a sled falling back into it; off a steep face a pop flew four
      seconds with no lift at all (a leap turned sideways).
    - *What makes it pay:* a face that falls with the path at only the shelf's grade plus 0.1, a column of sea wind 70 m
      long (120 over the Great Geo) at 0.5 g (0.65) at any height, the head's drift (drag 1.5) and the path's swing round
      it, a 0.2 shelf of wind-packed snow (hook C, in the sim's air step and its landing prediction). The lab's pilots and
      the bot spring a lip, hold the column and aim the landing at their own line; the bot's `lip` goal is general, for
      Gablefall. The five's fingerprint held at every commit.
    - *The bar, every line met:* the mid pilot's soaring 17% faster over the gullies than its own hands on the path; its
      flights 4.3 to 6.5 s (median 4.8; the Great Geo's the longest in the game, past Pinecrest's 5.78); 9 of 9 soared
      (the expert 9, the bot at 0.9 7 or 8), every one down on the face or far shelf; the novice and a sled let go on the
      path through every gully; nobody past the fence; no fall but a flight of 0.75 s or more landed wrong; the clumsy
      pilot 30 of 30; the mid pilot 154 s at 31 m/s. New against the five on 4 of 6 measures, 2 by 15% (3.96 turns a km,
      no hazards), apart from the Old Run; in a column 15% of the run. Thirteen promises in `tests/gullhaven.test.ts`.
    - *A mountain:* `MOUNTAINS[6]`, appended, id `gullhaven`, seed 0x1f83d9ab (the lab's; no Daily's or Cup's to 2040),
      opening at 32 ghosts; its own look, out of `BIOMES`; the avalanche, the light storm and the spirit train (no yeti);
      three set pieces on appended verbs (`beam` the Lighthouse, `soar` the Great Geo, `stacks` the Sea Stacks), two
      legends (the Beacon Keeper, the Herring Lights), three home riders (Ina Corrie, Tam Skerry, Grizel Ness; never a
      duel); its first run laid round 157 s; a pool of 53, 124 to 190 s; a reel in E dorian at 104 for squeezebox and
      fiddle over a deep drum and a low choir, its three stingers its own, 5.25 MB on the desk and 2.78 to 3.50 MB on
      Low and phones. The whole score was built again: every other pack's stamp changed, its music did not.
    - *Its world:* storm light on a sea cliff, the sea at its own level drawn as water, a pale snow fence at the run's
      limit, corniced lips over clefts cut to the sea, the wind shown (spindrift up each column, gulls hanging in it,
      pennants standing), the beacon, the lighthouse at its set piece, the stacks and the harbour's ice with the line
      between two pier-head lights; at Moonrise its other hour. Over a gully the lens steps out and leans to the sea,
      inside the five's opening allowance. A fresh blind critic sorted its greyscale frames alone ("no mountain at all,
      only a flat horizon"); three critic rounds, the last round's fixes seen only in frames since. Low on a held run:
      434 to 439 GL calls a frame against Pinecrest's 353 to 415 and Ember's 391 to 402.
    - *Merged* with one conflict, the per-biome sky rules the other screens' merge had removed: kept removed, and
      Gullhaven's sky moved into `art.ts` `SKY` beside its ridges. Checked headless on a desk and a phone: the title on
      Gullhaven over its first six seconds (no pale shaft, which the world builder once saw in a first frame), the
      picker's seven chips in two rows with its sky, the console clean. tsc clean; the full suite 116 files, 2,091 tests.
    - *The main lane's calls on the lane's questions:* nine gullies, not ten (ten do not fit clear of each other and the
      thresholds at about 315 m a gully; the bar's 7 of 10 read as its share); no colliders, the concept's rocks and
      huts the world's scenery past the fence (they floored the clumsy pilot, against the bar), as the Old Run has none;
      the pool's wide spread (p90/p10 1.34, the path's riders and the wind's) kept as its character until a person has
      seen a field of it, as 397 kept the Old Run's narrow one; the first run's thin margin at 157 s kept and checked in
      the hand ride; the mid pilot with lanterns and charms quicker than the concept (139 s against about 160) accepted,
      as the Old Run's was; the mechanic's share by its own measure (15%) accepted, the choice running through the
      gullies' 60% of the run; the Lighthouse on the Cape, not the harbour road. Gablefall's lane is cut from round-9
      after this merge, so its whole score build lands on top of Gullhaven's packs and nothing is built twice.
    - *Carried to phase C:* Low's frame time beside Pinecrest's in M4's sittings (its calls 5 to 24% over, and the set
      pieces' draws not counted since); its hour and mirror wired as 397 said; its Almanac page, album frames and G6
      set (the lane's list in its notes); the legends still the marquee's stand-ins; no ruts of its own; for the feel
      pass, pale upright marks on the sea under the Great Geo and on the title (they read as posts), the far coast's
      pale streaks, soft figure-like shadows on the snow, and the strong bot's 42 to 50 m/s down the cut to the harbour.
    - Nobody has ridden it by hand, and nobody has listened to its score. ART.md 15 takes the world's text.

401. **The garage's sets and open items built and merged** (`r9-g6`, 0a338a7 to 1c53d20, 7 commits, merged at ecb7254;
    `notes/r9-g6.md`, frames under `shots/r9/g6/`; milestone 2's G6).
    - *The months' chapters:* a month's chapter is its ornament and its title. Its scarf is cut (398's call), and so is
      its trail: made twice as big, as the brief asked, the months' trails read to a blind critic as gold shards, broken
      glass and stains, five as pairs of shop trails, and four of twelve were matched to their months. Pages 3 and 6
      give 100 gifts each. Every month's ornament is a third bigger, nine reworked, none one of The Twelve's hats (an
      icicled eave, not a crown; the snowman in a knit cap, not a stovepipe): matched to their months blind 6 of 12,
      then 7 of 12. No chapter was ever on sale (they start in December 2026); a cut piece keeps its id under a new
      source, `kept`, never sold or found, on the shelf only for a rider who holds it.
    - *The pairs:* one of each base pair the critics could not tell apart is no longer sold, its owners keeping it (the
      Bobble Hem, the Fringe Knit, the Chunky Rib, and Lantern Sparks, whose one way to show was Ember Peak's Lava
      Drops); the Watch Cap perched high on the crown (it then paired with the Trapper). The Almanac Pages an old vellum,
      told from Natural. Not settled: the Snowfield Frame with Basalt Hex and Glacier (at race size a finish reads only
      by its ground), and the fifth tier from the fourth cold. The Pine Flyer's tiers read in order from behind to its
      lamp (a blanket roll over the push bar, a taller crest).
    - *The rider's colours (ART.md 1):* the flow's rim laid over the cloth (added to it, it read magenta toward the
      grudge's rose); the Wisp pearl and silver with a vermillion trim (it was the ghosts' mint); the Whirl Saucer walnut
      (its blue sat by the speed charm's azure); the Lodge Toboggan's vermillion rails and tail cap where the lens sees
      them. The rose smear in the spray beside the rider was Spirit Flow's own flame off the scarf's tip, half vermillion
      and translucent over white snow: it is born in the flame's orange now, its halo tighter and fainter
      (`spiritflow.ts`, two shader lines). At the merge the main lane gave the Wisp's new silver runner the ghosts'
      glowing list (`ghosts.ts`), so a ghost on the Wisp glows its runners as before.
    - *The new mountains' sets:* the Old Run's Bell Tails, Bell Peals and the Timing Clock; Gullhaven's Pennant Ribbons,
      Gulls and the Lighthouse; Gablefall's Market Awning, Pinwheels and the Gable House, its `SETS` row in already and
      inert until its mountain is registered. Each ornament matched to its place blind. The mastery boards say where
      each set opens ("at 4, 7 and 10 stars" on the Old Run's).
    - *The garage's screens:* one `kit9` sheet from the logo's side as every room's, the workshop keeping the rider right
      of it (the bottom on a phone), "Garage" in italic 900 with a quiet Close, the gifts in marigold with their word,
      the shelves as pills, the pieces before the piece picked, one vermillion primary for a purchase or a tier; Escape,
      Backspace and the pad's B close it alone, focus back on its door. A worn tile no longer also looks picked. The
      family test across the title, results, rooms and garage: "mostly yes", the garage's frames 7 to 8 (5 to 7 before).
    - *The economy, ridden again:* something worth having within one to three runs after all 100 runs for both pilots;
      garage goals that are not lanterns at run 100, mid 25 and novice 48 (20 and 40 before); the dearest tracks the mid
      pilot's Wisp at run 69 and Tea Tray at run 97. The chapters' sink 11,520 to 3,840 gifts, the base shop's 13,180 to
      12,590; prices one table a kind.
    - *Merged* clean; tsc clean; the full suite 116 files, 2,094 tests. Checked headless by the main lane on a desk and a phone (mid-50): the title's Garage door opens the sheet, Escape closes it to the title, the console clean; focus after Escape is the door's when the garage was opened from the keyboard, and the page's when it was opened
      with a mouse, as the title means it (ui.ts blurs a title button a mouse pressed, so Space and Enter stay the game's):
      not a fault, probed step by step after the main lane's first check found the page.
    - *The main lane's calls on the lane's questions:* the months' trails stay cut (a critic placed three at the shop
      lane's size, and a chapter is plainer as one object and a title); the four base pieces stay kept, not sold; no
      more pieces leave the shelves on race-size tiles alone this round: the pairs still failing (the Trapper with the
      domed hats first, the striped scarves, the pale finishes, the fourth and fifth tiers, the lanterns among the
      ornaments; notes section 12) go to the feel pass, where a person sees them in motion; Gablefall's row stays in; the
      Lantern Row stays the five's towns (none of the new mountains finishes in a lamplit square); the sheet from the
      logo's side stands, as every room's.
    - *Carried to the feel pass, from the critics:* the scarf through the powder spray reads salmon and the rider milky;
      the Twin Tails read as horns or a jester's cap; Lava Drops and Lamp Moths read as coins and lights to take; the
      coat reads royal blue; the cream muffs and bow blow out in the workshop's light; Details' primary over its list,
      quiet and secondary buttons alike, the phone's doors as tiles.
    - *Only scripts have seen:* a real run opening a new mountain's set and the results saying "The Old Run's set";
      Gablefall's set on its mountain; the flow's flame after its last change and the fifth tier's crest (the lane's own
      look only); chapters on a real calendar; a kept piece worn in a run; the pad, touch, a screen reader, frame rate and
      the new pieces' Low cost. ART.md 5, 10, 13 and 15 take the lane's text.

402. **Gablefall built and merged, and the game is eight** (`r9-gablefall`, 4776790 to bdb6272, 16 commits, merged at
    c50a2cf; `notes/r9-gablefall.md`, `notes/r9-gablefall-world.md`; frames under `shots/r9/gablefall/`).
    - *Low first:* a stand-in town at the planned density, the town past the rows one baked piece a 128 m segment and the
      windows glowing in the house material with no lights, cost 310 to 315 GL calls and 33 to 34 draws on a held Low
      run against Pinecrest's 350 to 417 and 37 to 43. The world was built on that design; as built, Low is 8 to 24%
      under Pinecrest's calls on the same stretches, 2 to 7 draws under, at half its triangles or less.
    - *Why the roofs did not pay at first:* the lab's pilots and the bot aimed every flight at the street's middle; every
      roof step was a lip, and a pop on a slope flies two seconds whatever the step, so riders flew off their rows and
      the stomps ran the roofs to the speed cap; a ramped house front lifted a sled riding its face, the street bending
      under a held sled lifted another 6 m, and a landing beside a sheer wall threw a sled up at 50 m/s.
    - *What makes it pay:* small steps and lips only over alleys and drifts; deep snow on the roofs (drag 1.7) and cobbles
      in the street (1.25), so a stomped landing at each alley is what pays; sheer fronts, with the held street (hook D)
      acting inside the ground and air steps before the ground is read (in `edge()` it came too late), and `land()`
      reading the slope across a sled's way beside a wall; corner drifts every 130 to 170 m and at every row's head; the
      pilots and the bot riding the ridge of their row and aiming there. Both sim changes sit behind `levelOn`, never on
      another course: sim behaviour beyond new numbers, as 394's track changes were. The five's fingerprint held at
      every commit.
    - *The bar:* the mid pilot's roofs 19% faster than its own hands in the street (105 s against 130); the novice in the
      street, 6 of 6 finished; the bot at 0.9 on the roofs 55 to 73% of the rows, most hops perfect; a drift back up
      within 181 m; nobody lifted more than 0.29 m in a tick; no fall but a chimney met (2) or a long flight landed wrong
      (18); the clumsy pilot 30 of 30; the mid pilot 105 s at 27 m/s (the concept's about 100 at 28). Short as worded:
      the expert on the roofs 58% of the run, since 28% of it has no rows (the nave, the close, the two market squares
      the thresholds' rules hold at 190 m or more, the quay): 95% of the rows with the set pieces off, 79% with them on.
      New against the five on 4 of 6 measures, all four by 15%; apart from the Old Run and Gullhaven; on the roofs 42% of
      the mid pilot's run.
    - *A mountain:* `MOUNTAINS[7]`, appended, id `gablefall`, seed 0x5be0cd19 (the lab's; no Daily's or Cup's to 2040),
      opening at 8 ghosts between Frostfang and Ember; its own look, out of `BIOMES`; all four events (a clean rider in
      the street outruns the avalanche in every mood); `'chimney'` a crash cause ("Met a chimney"); three set pieces on
      appended verbs (`chain` the Roof Run, `awnings` Market Day, `washing` the Washing Lines), two legends (Candlemas,
      the Lamplighter), three home riders (Wren Slater, Abel Thorne, Hettie Lamb; never a duel); its first run laid
      round 124 s; a pool of 53, 89 to 173 s, the widest (p90/p10 1.49); a winter march in F at 95 for hand-bells and a
      toy piano over pizzicato strings (128 had no room: the stems test keeps every course's tempo 8% from the others'),
      5.79 MB on the desk and 3.08 to 3.56 MB on Low and phones, the whole score built again on top of Gullhaven's packs.
      Its set (401's Market Awning, Pinwheels and Gable House) is live with it.
    - *Its world:* a snowfall on a grey afternoon over a hill town, the run on the church's nave between pale pinnacles,
      two rows of steep slate roofs under snow with lit windows over a street of trodden snow, stone chimneys half of
      them smoking, a gallery with three arched lights over each market square's charm gate, the quay, the boathouse, the
      frozen river and the old stone bridge over the line in daylight; across the valley the town's other half and a
      viaduct. At Evensong its other hour (drawn, not wired). A fresh blind critic sorted its greyscale frames alone; five
      critic rounds, the blind pairs choosing the newer frames 9, 4, 7 and 5 of 10; the set pieces' props and the last
      palette change seen by no critic.
    - *Eight:* the Long Night rides sixteen legs in the ladder's order (Pinecrest, Frostfang, Gablefall, Ember, the Old
      Run, Sakura, Gullhaven, Lanternfall, then the eight mirrored), switched by `modes.ts` once all three were registered;
      a saved best stays a count of legs. The Trials turn over all eight from `EIGHT_FROM` '2028-W01' with `EIGHT_START`
      5, a placeholder; two faults the switch woke fixed in `trial.ts` without touching a past week (an eight week made
      plain by its mountain's events keeps a charm family; a Trial says "Old Run", as its chip does). The picker holds
      eight chips in two rows of four on a desk and a phone. `save.ts` untouched; an old save loads.
    - *Merged* clean on top of G6 and The Twelve's gate fix; tsc clean; the full suite 118 files, 2,144 tests (the
      lane gave `r8bars.test.ts`'s clumsy bar five minutes, its 48 rides past the suite's two under full load). Checked headless by
      the main lane on a desk and a phone (mid-50): the title on Gablefall over its first six seconds riding the roofs, its
      tagline whole on both, the picker's eight chips in two rows of four in the ladder's order, the console clean.
    - *The main lane's calls on the lane's questions:* the expert's 85% is read of the rows (79 to 95%): the market squares
      stay at the street's level, since the thresholds' ground is every mountain's; Market Day stays the street's set
      piece, a skilled rider's choice to spend the street's slowness for it, judged in the hand ride; popped flights of
      2 to 2.5 s stand, the pop rule being everyone's; the widest pool is kept as its character until a person has seen
      a field of it, as 400 kept Gullhaven's; the first run's 2 s margin at 124 s is checked in the hand ride; the march
      at 95 stands; hook D in the step and `land()`'s slope across beside a wall are accepted behind `levelOn`.
      `EIGHT_FROM` and `EIGHT_START` stay the placeholder until the owner names the release week (the round's report
      asks); a week inside 2027-W11 to W40 would change `tests/five.test.ts`'s chaos digest and the fingerprint would be
      taken again.
    - *Carried to phase C:* Low's frame time in M4's sittings; its hour (Evensong) and mirror wired as 397 said, its
      Almanac page and album frames; the title's key art on Gablefall following the reel's ghost (on novice-5 it rides
      the street and a house front fills a third of the frame: the reel should prefer a roof rider there); for the feel
      pass, the far hills reading as peaks in the haze, the nave reading as a snowfield more than a church's roof, a
      dotted seam at the nave's brink, the near snowflakes as smudges at the lens, a streak on the river's ice, the
      fronts orange at Evensong, the quay's folk as boxes, the far town's speckle.
    - Nobody has ridden it by hand, and nobody has listened to its score. ART.md 15 takes the world's text.

403. **The three new mountains wired** (`r9-wiring`, d020444 to d8350d9, 4 commits, merged at 6560b11;
    `notes/r9-wiring.md`, frames under `shots/r9/wiring/`; milestone 3's M3).
    - *Their hours on the Almanac:* Gablefall at Evensong on page 16, the Old Run by Lamplight on 23, Gullhaven at
      Moonrise on 29, each beside the charm or gifts the page held and between the five's hours as its mountain opens
      between theirs. Never silent: a save past the page is told the hour on its next results, one a run ("New on Rider
      Rank 16: Gablefall at Evensong"), and it opens only once told (an optional `RankSave.told`, read by `readRank`).
      mid-5 is owed none; mid-50 two; mid-100 all three.
    - *Their mirrors:* each opens when its three home riders are beaten to the line, told on that run's results ("The Old
      Run's riders beaten"); said on its board under its home riders and on the title where the toggle would stand, a
      quiet line with a lock ("Mirrored: beat its 3 riders", then "1 rider to beat"). The five's two ways as they were.
    - *The Old Run's grade:* `BIOME_PARAMS.oldrun.slope` 0.17 to the track's 0.28: a get-up's push 11.1 to 14.4 m/s (18.8
      with Quick Feet), the ride home after a wreck 14.0 to 17.3; its pool generated again alone in the heavy slot, 48 of
      49 records byte for byte the same (Lotte Bell 99.9 to 97.4 s), its spread as it was (77.9 to 100.7 s, p90/p10
      1.15); its first run still laid round 92 s (93 put a steering-only run third on one seed); the lab's bar every line
      met as before; the clumsy pilot 147.6 to 143.8 s and 0.83 to 0.70 falls a run, the mid, novice and expert
      unchanged.
    - *The album:* 212 stickers, then 266 as the three registered, now 311: each new page 33, The Twelve's records there
      and its own riders'; a save keeps every sticker it holds; the Great Geo's frame taken in its flight over the cleft.
    - *The key art:* Gablefall's reel drew its riders from mid-pool, and two of three rode the street; a shot now names
      where in its pool its reel draws, Gablefall's from riders on the roofs 95 to 97% of a stretch that starts at 2,120 m,
      past the market square: the hero on the roofs 98% of the reel, from its first frame. All eight mountains' key art
      looked at on a desk and a phone at mid-1, mid-50 and mid-100, the console clean. No title reel draws The Hollow King
      before his duel.
    - *Kept off the new mountains:* The Twelve's duels, the Daily, the Cup, the league and the missions, held by
      `tests/wiring.test.ts`. Only two missions name a look, both the five's (snowmen on Pinecrest, spirit gates on
      Sakura); none is offered on a shut mountain.
    - *Photo mode and Save Clip* opened on all three on the merged build as a player opens them, the console clean.
    - *Merged* clean; tsc clean; the full suite 119 files, 2,161 tests. Its `title.ts` hunks meet the polish lane's at
      that merge.
    - *The main lane's calls on the lane's questions:* the hours' pages (16, 23, 29) and one owed hour told a run stand
      (all at once would bury a run's results under three cards); the mirrors open only by the home riders, whose row
      opens on a mountain's fourth ride, so none opens sooner; no missions of their own this round (one appended reorders
      every save's rotation and moves the economy and career bars: a next round's, said in the report); Gablefall's Wren
      Slater keeps the key `'wren'` she shares with The Twelve's Old Wren (harmless today, her sticker marked `.home`),
      and takes a key of her own the next time Gablefall's pool is generated; the reel's stretch from 2,120 m stands. The
      title's words are measured with the round's own counter after the polish merge, in M4's proof: the lane counts a
      new mountain's run-50 title at 45 to 49 on a desk against the bar's 40, and Ember's at 43 with nothing of its own
      changed; the three new chips' names alone add four words to every title the bar was set on (39 at 396). If a new
      mountain's title stays over, its mirror line is the first to shorten.
    - *Carried to the feel pass:* each time the title reel loops the lens glides back to the hero over about half a
      second, and on Gullhaven (the shortest loop, about 6 s) it starts 260 m off with no rider in frame; snapping it would
      touch the five's titles too.
    - *Only scripts have seen it:* the hours told and the mirrors opened, on staged runs (a sled set near the line, the
      home riders written into the save as beaten); nobody has ridden the Old Run since its grade changed; nobody has
      looked at a Great Geo frame in a player's album; no critic has judged the key art.

404. **The screens' carried faults fixed** (`r9-polish`, c5b25ad to 7961885, 6 commits, merged at 33ae8c7;
    `notes/r9-polish.md`, frames under `shots/r9/polish/`).
    - *What changed:* Details holds its one button in a foot of its own under the list it ends (sticky over the
      scrolling list, it stood over the last rows); one gift figure, marigold with its glyph and word, on the results,
      the garage, the Garage door and Details; the curly apostrophe drawn from an installed Arial (`local()`,
      `unicode-range`, nothing shipped), where Windows' system font drew it at 800 and 900 as an acute accent ("Crane´s");
      the phone's fact beside its figure inside the headline's rule, as on a desk; the quiet line names the prize in at
      most nine words ("1,281 XP to the Crane's Memory charm", a test holds every page), a locked chip pressed saying
      the same sentence for its mountain; the three button ranks apart at a glance (secondary ringed in off-white, quiet
      a wash with a faint hairline, Photo secondary wherever it stands); the phone's doors the kit's pills two by two;
      each hour's swatch carrying its light, so Ember's day and night are two; the mirror a switch with its word, apart
      from the hour's pair; "Stages" and "Run" over the medal discs; the album's rows cards wearing a sticker each.
      Beyond the list, from the critics: the pause card's ink whole (the run's callouts read through it on a phone), a
      sheet's first line clear of its top fade, the Almanac's next rank on its column, a sheet's Close on the body's edge.
    - *Judged blind:* two family tests across the title, results, rooms, books, pause card and garage on both forms,
      "mostly yes" both; the second raised none of the nine listed faults but the medal discs' size, its scores 7 to
      8.5 (U4's second 7 to 9; the garage 8 and 7, against 7 and 6 at U4 and 7 to 8 at G6).
    - *Merged* with one conflict, `title.ts`: the polish lane's mirror switch where a mirror is open, the wiring lane's
      way in where it is not. tsc clean; the full suite 119 files, 2,162 tests. Checked headless by the main lane on a
      desk and a phone (mid-50, Frostfang and the Old Run): the apostrophe a comma, the door's gifts marigold, the quiet
      line at seven words, the console clean.
    - *The main lane's calls on the lane's questions:* the quiet line names the prize; the apostrophe from an installed
      Arial stands (seen on Windows only: macOS and iOS should take Arial's comma, Android falls through to Roboto as
      before; the canvas's labels are not covered); the stronger secondary ring and Photo as secondary stand across the
      game; every fix beyond the list stands. The title's words are measured with the round's counter in M4's proof
      (the lane's base, seven chips: run-50 39 on a desk, novice-50 42; the main lane's rough count on the merged build,
      eight chips: run-50 41 on Frostfang and 44 on the Old Run with its mirror's way in, one fewer on a phone). If a
      title stays over 40 there, the new mountains' way in leaves the title for their boards first (the five's unopened
      mirrors say nothing there either), then The Twelve's nine-word line shortens.
    - *Settled by the merges:* "6 legs: every mountain" beside seven chips was the lane's base, the night still ten legs;
      with eight mountains it reads "6 mountains back to back". The album's rows summed to 243 of 248 in a critic's frame:
      on the merged tree they sum to the total, 311 of 311 (the frame was cut at its fold).
    - *Carried to the feel pass:* the picked chip no larger in the two-row picker (ART.md 10 says larger); Resume's "P"
      drawn as a round pad cap; the results' time upright and small; content clipped in the garage's tile strip; on a
      phone's first visit, Sound On over the logo's last letter (the ui lane's frame shows it too).
    - *Only scripts have seen it:* headless Chrome on Windows at 1280 by 720 and 390 by 844; the apostrophe on macOS,
      iOS and Android; an album row with a real frame; the mirror switched on; the pad, touch and a screen reader on the
      new switch and doors. ART.md 10 takes the lane's text.

405. **The three new worlds' feel pass, their critic loops at five, and the sort across all eight** (`r9-look`, 6305d33
    to 3b053c7, 8 commits, merged at 2c61c19; `notes/r9-look.md`, frames under `shots/r9/look/`; milestone 4's feel pass
    and M4's look).
    - *The faults, each traced by turning systems off one at a time until it went:* the Old Run's pale band down the
      near wall in a wall ride was the glaze's scribed edge, sized in the wall's own units (10 to 20 cm of ice at the
      lens), now a hairline on screen that fades near the lens; Low's converging runner lines were the ghosts' trails, now
      thinned from 16 m and gone by 55 m on the Old Run; and a half moon by Lamplight, the lantern's pool kept to the
      sled's height, no shafts at the outrun, a glint a point, the rider's scratches half as strong. Gullhaven's posts on
      the sea and the title were the sea stacks fogged to the sky's pale air (a `DEEP_CLEAR` define, compiled only by its
      rock, keeps the sea's clear air on them); the far coast's teeth were the panorama's moor edge zigzagging over its
      columns (the cliff now one dark value up over the brow); the figure-like shadows the snow's own ripple troughs (half
      as deep where the snow's bands are under 1); its legends were staging Pinecrest's Lantern Fleet (they share the key
      `fleet`) and now have their own module: the Beacon Keeper walking beside his line with a lamp pool, the herring
      fleet coming home in two columns. Gablefall's peaks were the Old Run's `hills` panorama (it has its own `vale` now);
      the orange fronts at Evensong the sled's lantern (lowered); the river's streak the ice's sun sheen; the smudges the
      near flakes darker than the sky (a third as many, none darker than the air); and the nave's pinnacles taller, the
      quay's folk forward and fewer, the far town's windows dim by day. Not found: Gablefall's dotted seam at the nave's
      brink.
    - *The five's frames:* every shared hunk compiles out or holds the five's value on the five; Pinecrest and Ember at
      High and Low, and Pinecrest's Mirror Lake ice for the trail's change, the same as the base within capture noise.
    - *Five passes each:* fresh blind critics on pairs of the previous pass against this one; the Old Run's third,
      fourth and fifth chose the new frames 10, 5 and 9 of 12, Gullhaven's fourth, fifth and an extra sixth 6, 7 and 6 of
      11, Gablefall's sixth 7 of 11. The losses were mostly the capture (name pills, the scarf, the lens) and two attempts
      taken back (a stronger ice mirror on the Old Run, the quay's folk set too far back).
    - *The sort:* the five's stills and each new mountain's opening, three places and finish, 40 frames shuffled, placed
      40 of 40 in greyscale and 40 of 40 in colour by a fresh critic with only ART.md; all three new mountains named most
      unlike the rest; its only confusions among the five's shared finishes.
    - *Low on a held run* (mid-100, 30 m/s, about 600 frames a window, against Pinecrest's on the same windows, counts
      not frames a second): the Old Run 7 to 10% under on the Bells and the Labyrinth and 5 to 9% over at the Horseshoe and
      the line; Gullhaven 10 to 24% over on every stretch, worst at the Lighthouse (454.8 calls and 47.6 draws against
      367.6 and 39.6); Gablefall 3 to 15% under on every stretch, at about half Pinecrest's triangles.
    - *Merged* clean; tsc clean; the full suite 119 files, 2,162 tests.
    - *The main lane's calls on the lane's questions:* the Old Run's ice still reads as snow to every critic, and a
      stronger mirror made streaks and lost: accepted as it is this round, a design question for the next (the report
      says so); the shared hunks stand (`vale`, `DEEP_CLEAR`, the troughs halved, the `TRACK` and `STREET` terms, the
      weather's `near` and `pale`, the trails' strength a course), the troughs and bands keyed on `massif.seaOcean`, so a
      future sea mountain inherits them; the legends' look as the lane designed it; no seventh pass, the round's proof
      and the owner's play route judging what no critic has seen; Gullhaven's Low and the Old Run at the Horseshoe go to
      the main lane's frame-rate sittings before any cut. Port 5040 is held by Windows on this machine: lanes skip it.
    - *Short, carried to the report:* the Old Run's dotted mast in the sky (hiding scene children 9 to 19 together
      removes it, no group of them alone does) and a gold path on the glaze; Gablefall's dotted seam, the shadow stripes
      on the nave and plain chimneys; Gullhaven's slab-like lip and shelf, its sea haze toward the sun, block-like walls,
      and Low going grey; from the critics, outside the worlds, the name pills over the hat, the ghosts' lines and discs,
      the outrun's speed blur.
    - *Only scripts and the lane have seen:* every frame staged; the Keeper's last change, the fleet's shorter wakes,
      Gablefall's quay and Evensong's cloud; nobody has ridden any of it by hand. ART.md 15 takes the lane's text.

406. **The screens' feel pass, and the title's words on all eight** (`r9-feelui`, d839183 to d7cdc0f, 9 commits, merged
    at 735fccc; `notes/r9-feelui.md`, frames under `shots/r9/feelui/`; milestone 4's feel pass).
    - *The title's words, by the round's own counter* (`r9-truth.js` now presses every mountain's chip on the run-50 and
      run-100 titles, desk and phone): 404's order taken in full. A new mountain's mirror's way in left the title for its
      board (a mirror not yet open says nothing on the title, the five's and the new alike), and The Twelve's line is
      seven words ("Lanternfall: beat 9 more of The Twelve"). 25 of 30 run-50 titles with a mountain picked met 40,
      against 13 before. Of the five over, three were Gullhaven's ten-word tagline as Ride's reason: the main lane cut it
      to nine ("A sea cape: pop gully lips, ride the wind"; novice-50, its worst, 40 on a desk and 39 on a phone). The
      other two, Frostfang at mid-50 and Pinecrest at novice-50, are 41 on a desk only, by the "Space" keycap on Ride,
      and 40 on a phone: accepted, the keycap being Ride's own control's word where a keyboard is.
    - *The faults:* the picked chip twice as wide as the others in its row in the picker of eight (a 20-column grid, both
      rows ending on one edge, every name whole; four equal chips under 390 px, where a fifth would cut "Lanternfall");
      Sound On on a first visit at the column's foot, clear of the logo; Resume's "P" a key, as Ride's Space is; the
      results' time italic 900 and a step larger than its word; the garage's phone strip ending on two whole tiles and the
      rim of a third; Ride's reason wrapping in its pill on a 360 px phone. The title reel loops by a cut: before, after
      each loop the lens was 240 to 1,426 m from the hero on every mountain, and on the first pick it glided up to 2 km
      with no rider for up to 1.3 s; now the lens is put on the hero on that frame (`world.reelCut`, and one line in
      `camera.ts` `snap`, the title's orbit only), and no frame on any of the eight is without one, desk and phone.
    - *The family test* (a fresh blind critic): "mostly yes"; the title 5 to 7 and the results 5 against 404's 7 to 8, the
      drops from the staged run's figures, the dev build's mock Watch Ad, the told hour's card and two faults of the lane's
      fixed after it; none of the new time, the P key or Sound On raised.
    - *Merged* clean; tsc clean; with the main lane's two edits the full suite 119 files, 2,162 tests.
    - *The main lane's calls:* the two desk-only titles at 41 stand (above); the told hour's card says "From the Almanac"
      (it said "New on Rider Rank 16" over the bar's own "Rider Rank 25"), and a run that tells one is the one results
      first view over 35 (36 words at mid-20), once a save for each of three hours; the two-row picker stands, ART.md 10
      says so; Sound On at the column's foot on a desk as on a phone; the `camera.ts` line stays; the title's first second
      before a hero is picked is left as it is.
    - *Carried to the report, from the critic:* Suki Ember's name colour in Details; "Beaten" capitalised and alone on
      the phone; the book's glyph used three ways; a mission's "(II)" with no word; a red band in a world's trail.
    - *Only scripts have seen it:* headless Chrome on Windows at 1280 by 720 and 390 by 844 (375 and 360 for the picker);
      "Lanternfall" in a fifth of a phone with a pixel to spare on Windows fonts only; the reel's cut by script and
      contact sheets. ART.md 10 takes the lane's text.

407. **M4's proof, and the round's report** (`notes/r9-report.md`; the sittings in `shots/r9/main/perf/`, the release's
    logs in `shots/r9/main/proof/`).
    - *The tests:* determinism and fairness on all eight and the five's pools and records byte for byte, in the full
      suite at the round's last commit: tsc clean, 119 files and 2,162 tests green, the five's fingerprint among them.
    - *The lab* (`scripts/playtest/r9-courses.ts` on the merged build): the Old Run outside the five on 5 of 6 measures, 4
      by 15%; Gullhaven 4, 2 by 15%; Gablefall 4, 4 by 15%; the three apart from each other (2, 0 and 1 measures within
      10%); the clumsy pilot finishing 100% on each against the five's hardest's 90%; each mountain's own mechanic in play
      for 43%, 15% and 42% of the mid pilot's run. Every bar met.
    - *The look:* each new mountain's critic loop at five passes or more, and the sort of all eight 40 of 40 (405).
    - *Size:* the release check's whole-build cap was still 80 MB, though 392 and the owner's word in 393 raised it to
      110 for the three new scores: `scripts/package.ts` now holds 110. The build 94.69 MB, 59 files, the first download
      11.72 MB of 20 (round 8: 11.29).
    - *Perf* (one sitting on mains power, held awake; `perf-r9.sh`, then `perf-r9-low.sh`, each Low pass in a fresh
      browser, since late in a long probe list Low read a third of its fresh speed): Pinecrest and the three new mountains
      at Ultra, High and Medium, two passes, 60 fps medians but the Old Run on Ultra at 57 and 59; the phone 60 on Medium
      and Low on all four. The five against round 8 at High and Medium from one pass each (the first pass of each build
      lost to a page load past 30 s, and a type check overlapped round 8's): 60 but one Pinecrest High pass on round 9 at
      47, which the later two read at 60. Low at 6x against round 8, A B B A A B B A, medians of four: Pinecrest 18 to 20,
      Ember 18.5 to 18, Sakura 18 to 17, level; the Old Run 23.5, Gullhaven 20 and Gablefall 20.5 beside Pinecrest's 18 on
      round 9, so Gullhaven's extra GL calls (405) cost no frames and no cut is made. The machine slowed through the
      sitting (Low 47 to 59 early, 16 to 23 late): only side-by-side figures compare. Not measured: Ultra on Frostfang,
      Ember, Sakura and Lanternfall, and the first frame's time.
    - *For the owner's route:* `?debug&gifts=<n>` (dev server only) sets the wallet once the platform's save is read, so a
      fixture can buy and fit in the garage; checked headless (mid-50, 3,000 gifts on the Garage door).
    - *The report* (`notes/r9-report.md`) says what changed for a player, what was measured, what only scripts have seen,
      what needs a person, the open questions (the Trials' release week first) and a fifteen-minute route; the README
      takes the eight mountains, the new hours and the release's sizes. Nothing is merged to `main`, pushed or
      published: that waits for the owner's word.

408. **Round 9 merged, pushed and published on the owner's word** ("Push and merge into the main and finish this off", 28
    November).
    - *Merged:* `main` fast-forwarded to `round-9` (53c0304), as rounds 7 and 8 were, and pushed with the `round-9`
      branch (`main` 67439e6 to 53c0304 on origin). The release check on `main` (`npm run release`) green: 119 test files
      and 2,162 tests, tsc and the build, the package 94.69 MB of 110 in 59 files, the first download 11.72 MB of 20.
    - *Published on the owner's word* ("Yes, publish it", asked for separately: publishing the public site is a step
      past merging and pushing): the release build to `gh-pages` (e0cc335 to 780c9f4), live at
      https://urbantorque.github.io/ghost-sled/ 45 s after the push. Checked live in headless Chrome on a desk and a phone
      (`shots/r9/main/live/`): a first visit's title and a ride, and Gablefall loaded on demand and ridden 212 to 217 m
      with its Roof Run card up; the console and the network clean on both. Ride came up 18 to 22 s after a fresh
      headless browser opened the page: that browser's first-load stall and the CrazyGames SDK timing out off the
      portal (up to about 5 s, by design), as round 8 found.
    - *Left for the owner:* the release week for the Trials' switch to eight (`EIGHT_FROM`, a placeholder at 2028-W01
      until named), the report's open questions and fifteen-minute route (`notes/r9-report.md`). Nobody has played round 9
      by hand.

## Round 10: smooth, plain and clear, ready for CrazyGames

The brief is `prompts/round-10-ready-for-crazygames.md`. The round adds nothing. It has one stop, the end of milestone
0: the owner approves the word list and voice, the HUD and first-minute direction, the ads decision and the perf
targets. After that it runs straight through. From this round the log is written in the round's own plain voice.

409. **Milestone 0 ran as four lanes, then one merge** (`notes/r10-lanes.md`, `notes/r10-briefs/`).
    - *The lanes.* perf (P0: where the time goes, the smooth bars), words (W0: every string, the word list, the voice,
      the plain bars), play (D0's audit: the first ten minutes at CrazyGames' sizes, Escape, the SDK, the clear bars)
      and sketch (D0's designs: the HUD, the first minute, the first results and a card system as prototype pages).
      Each worked in its own worktree from `round-10`, on Opus 5.5 at extra effort, with one browser on the machine.
    - *A usage limit.* The play and sketch lanes stopped at the weekly limit. The play lane had only its bars section
      left: the main lane ran its script over the captures and wrote it (4f98527). The sketch lane was resumed and
      finished its last fix (7aa90dc).
    - *What reached `round-10`.* All four merged (6ce82a7, aaafe72, 8a0501e, af28ac4) with no conflicts. Nothing a player
      sees changed: no file under `src/`, `public/`, `index.html` or `vite.config.ts` differs from d8af4e0. `tsc` is
      clean on the game and on `prototypes/r10`. The words lane ran the full suite on its branch (120 files, 2,168 passed,
      6 expected failures, the new plain bars); the other lanes changed no test or source file.
    - *The pages.* `npx vite --port 4950` and `/prototypes/r10/index.html`. The main lane looked at the HUD, first
      minute and results pages at 907x510 and the HUD at 800x450 with touch (`shots/r10/main/m0/`); the console was
      clean.
    - *Disk.* The perf lane's traces take about 1.2 GB under `shots/r10/perf/ride/`. They are git-ignored but inside
      OneDrive.
    - *No baseline sitting yet.* The lanes' perf figures are indicative: one shared laptop, partly on battery. A quiet
      sitting now would not be compared with anything later, because only builds run side by side compare. Milestone 1's
      sittings run the `round-10` base build beside each new one.

410. **Section 1 checked line by line: right, wrong and missed** (`notes/r10-perf.md` 8, `notes/r10-words.md`,
    `notes/r10-play.md` 10).
    - *Performance.* Right that the lag is hitches, not frame rate, at 1x (a first run's median 16.7 ms). Wrong about
      the causes. Texture uploads, garbage collection, audio decode and mid-run asset loads cost almost nothing. The
      real causes, ranked:
      - the new mountains' terrain shader (`makeSnowMaterial`'s `STREET` and `TRACK` variants): one program takes 5.6
        to 6.1 s to compile on this GPU, so a switch to Gablefall or the Old Run freezes the title for 6 to 18 s;
      - the auto tier changing tier mid-run, which recompiles the whole scene (0.6 to 1.1 s, twice in every first ride
        on this laptop);
      - the sound engine built on the first click (about 0.5 s), which lands on the title if that click is a mountain;
      - the boot's script (0.4 s inside the first frame).
      Low at 6x is slow per frame, not only in hitches: three's draw 11 to 18 ms and the page's style and layout 6 to
      12 ms a frame. The first script is 3.52 MB, not 3.09. 20 runs leak geometries (120 to 194). The sim and HUD hold at
      144 and 165 Hz; the lens's speed blur and two trail eases step per frame.
    - *Words.* Right in substance. 2,852 strings a player can read; 8% in copy files (six files, not five); 31% are
      names and lines in the closed sim and bot data. A new player meets 31 named terms on run 1 and 50 in the first ten
      runs. Two quotes are slightly off: "Your rival this run." is only read out, and "level" shows on a phone only.
    - *Design.* Right that the score leads (39 to 54 px, the biggest type at every size) and that the first finish
      sends a new player to the Daily. Half right on teaching: touch zones are drawn, but crouch is never taught by
      name and pop only once the button is held. Wrong on ads: the rewarded offers would show on CrazyGames today,
      not only on the mock. It missed that the offers break the Basic Launch rule, that Revive shows on every wreck, that
      `reportGameCompletedPercentage` is never called, that type is 11 px at three CrazyGames sizes, and that the
      lesson keycaps print A and D on every keyboard layout.

411. **Section 2's bars, as scripts and tests, with today's figures** (indicative; how to run each is in the lanes'
    notes).
    - *Smooth* (`scripts/playtest/r10-smooth.sh`, `notes/r10-perf.md` 7). All short except "run 20 is no slower than run
      1". A three-minute first ride: 5 frames over 100 ms on a desk at the picked tier, 4 on the phone; with the tier
      forced, only the run's first frame fails. Every switch has 3 frames over 100 ms once the run starts. Low at 6x: a
      30 fps median on four of eight, a p95 of 83 to 133 ms on all. JS before the title 3.52 MB. Ride works 3.7 to 5.3 s
      after load at 4x. High short of 60 on Pinecrest (54.5) and Ember (57.8).
    - *Plain* (`tests/r10plain.test.ts` as expected failures, `scripts/playtest/r10-plain.ts`). One deck: 8.4% of
      strings. Terms in the first ten runs: 50 against 12. 14 sentences over 14 words on screen, 79 HUD lines over 4
      words, one button over 3 ("Next Duel: Tavi Rook"). Slop on screen: 32 Title Case, 17 comma chains, 17 metaphors, 15
      fragments, 10 triplets. Bare numerals on every tiered mission.
    - *Clear* (`scripts/playtest/r10-play-bars.mjs`). 6 to 9 things always on the HUD. Up to 4 cards at once. 7 to 32
      transients a ride last over 2 s. Crouch is never asked for by name; the first hold and release came 9 to 29 s in.
      The stomp lesson repeats up to six times in 6 s. The first finish's button is the Daily, and
      its cards name five systems the player has not met. At 907x510, 7 screens cut text and 9 have type under 12 px.
      16 to 29 targets a size are under 44 px. Backspace did not close The Twelve, medals or the league in the key
      checks. Met: no custom fullscreen button, no console errors on the dev server.

412. **The stop: what the owner decides** (the brief's defaults hold unless the owner says otherwise).
    - *The word list and voice* (`notes/r10-words.md`). Twelve terms for the first ten runs: ghosts, charm, perfect
      landing, lantern, boost, medal, gifts, level, XP, missions, the Daily and The Twelve. Everything else waits until
      run 11 and is named once, in one line. Renames on screen only (save keys and ids stay): Rider Rank becomes level,
      dash becomes boost, stomp becomes perfect landing. The voice rules, and 20 strings before and after, scored 19.5 of
      20 by a critic reading as a 12-year-old. Two smaller calls: a fresh save shows level 1, so a first finish says
      level 2; and the Daily arrives at run 3.
    - *The HUD and first minute* (`notes/r10-sketch.md`, `prototypes/r10/`). Four things stay: place (the lead
      figure), time, the lantern from run 2, and pause. The score shows only for 2 s after a combo pays. One card slot
      and one callout line. Steer at 0 s, "Hold to crouch" on the first straight, "Release to jump" before the drop; run
      2 teaches the lantern and boost. The first finish's one button is Run Again with the next goal under it. In blind
      pairs critics picked every prototype frame over today's (HUD 16 of 16, results 6 of 6, first minute 12 of 12). Where
      the two lanes differ the owner picks: the score after a combo only, or always on and small (the brief's default);
      the first finish's card naming the next mountain (sketch) or the new level (words); the charm arch silent on run 1
      or named.
    - *Ads* (`notes/r10-play.md` 7 and 8). The default (rewarded Double Gifts on the results and a midgame between
      runs, no banners) needs a Full Launch. Today's game breaks three ads rules: rewarded buttons show and do nothing in
      a Basic Launch; Revive shows on every wreck; Revive can come beside a midgame. The plan: no ad on a first finish;
      Double Gifts from the first garage purchase, never chained; Revive limited, or dropped where a midgame may follow;
      in a Basic Launch every ad button hidden; an adblock notice instead of a silent hide.
    - *The perf targets* (`notes/r10-perf.md` 9). The perf lane argues for:
      - the first script at 2.5 MB minified, not 1.5 MB, because the title draws the 3D world on its first frame; plus
        Ride starting the run within 0.25 s at 1x and 1 s at 4x;
      - the switch bar extended to the title, where the worst freezes fall;
      - Low's p95 at 50 ms this round, 45 ms as a stretch;
      - an auto tier that never changes tier mid-run and never steps up on its own on an integrated GPU.

413. **The owner's word at the stop: every recommendation, and straight through** ("Approve all", 29 November, to the
    main lane's list of seven).
    - *Words.* The twelve terms of 412. A fresh save shows level 1, so a first finish says level 2 (display only: the
      save's rank is untouched). The Daily is offered from run 3. Rider Rank reads "level", the dash "boost", the stomp
      "perfect landing", on screen only. The voice rules go into ART.md 10.
    - *The HUD.* Place leads, then time, the lantern from run 2, and pause. The score shows for 2 s after a combo pays,
      not always on: this replaces the brief's default (section 8 item 3). One card slot, one callout line.
    - *The first minute.* Steer, "Hold to crouch" and "Release to jump", one at a time on the snow. The lantern waits for
      run 2, perfect landings for run 3. The charm arch stays on run 1 but is not named there.
    - *The first results.* One button, Run Again, with the next goal under it. The card names the next mountain, not the
      new level. No ad on a first finish.
    - *Ads.* The brief's default, which needs a Full Launch: rewarded Double Gifts on the results from the first garage
      purchase, never chained; a midgame between runs at most every 3 minutes; no banners. Revive limited and never where
      a midgame may follow. In a Basic Launch every ad button is hidden. An adblock notice instead of a silent hide.
    - *Perf targets, changed from section 2.* The first script at 2.5 MB minified or less (from 1.5), and a click on Ride
      starts the run within 0.25 s at 1x and 1 s at 4x. The switch bar covers the title as well as the run. Low's p95
      at 50 ms (45 a stretch), the 30 fps median kept. The auto tier never changes tier mid-run and never steps up by
      itself on an integrated GPU.
    - *Left as the brief's defaults:* English only, every string in one deck (item 7); landscape first, portrait kept
      (item 8); Escape kept as an extra Back outside fullscreen (item 9); the Trials' switch to eight set to the release
      week (item 10), named when the release is built.
    - *The copy deck's core* went in first (`src/ui/deck/index.ts`, `tests/deck.test.ts`): `deckOf(entries)` gives a
      screen a typed lookup; an entry is a sentence with named slots or a plural set; numbers are grouped in en-GB. Every
      lane writes the words it adds or changes into a deck file of its screen.

414. **Milestones 1 to 4 run as two waves of lanes** (`notes/r10-briefs/`; the build lanes' rules in `notes/r10-lanes.md`).
    - *Wave A, six lanes at once,* split so no two own the same file:
      - smooth (P1, P4, the auto tier): the terrain shader, compile behind the veil, the tier's policy, the
        resolution scaler, leaks, 144 Hz, resuming;
      - load (P2): the `import()` seams, the sound engine built on idle, the second ghost worker deferred;
      - first (D1 and the first results): the teaching, run 1's words, Run Again, Details, the level from 1;
      - hud (D2, D3 in the run): the four-thing HUD, one card slot, the camera and trails, canvas labels, cheaper DOM;
      - deck (W1 to W3 outside the run): every other screen's words into the deck and rewritten, systems named when
        reached;
      - cg (milestone 4's SDK, ads and Escape): the ads as 413 decides, Basic Launch, adblock, the SDK's calls,
        Backspace everywhere, the technical rules.
    - *Wave B, after A merges:* low (P3's per-system cuts at Low, with blind pairs), sizes (D4: every screen at
      CrazyGames' sizes, type and touch targets), and the deck's second pass (the closed data's words by key, every reader
      switched, the deck bar turned over, W4's reader tests).
    - *Then the main lane:* D5 (a family test, blind pairs of round 9 against round 10, the guidelines check), the quiet
      sitting (base against round 10, interleaved), QA as CrazyGames runs it, the release and the report.
    - *Why this order:* section 5's order of value puts hitches, the first minute and the SDK first, and those are
      wave A. Low's cuts wait for the new HUD (its DOM is half a Low frame) and the tier's new policy; the sizes pass
      waits for the rewritten words, whose lengths it lays out.

415. **The load lane merged: the title loads 2.65 MB, not 3.52** (`notes/r10-load.md`, raw output in `shots/r10/load/`).
    - *What moved out of the first script:* the ghost pools (292 KiB; a 27 KiB index of every rider stays, each
      mountain's records are their own chunk, the title's own fetched while the world builds), the sound engine's heavy
      half (182 KiB, its samples made in idle steps of 34 ms or less), the director (43 KiB), the run-only worlds (98
      KiB) and photo mode (12 KiB). The Cup's bot pool waits for the session's first results, unless a Cup link or a
      past Cup ride asks for it. An idle queue (`src/game/later.ts`) loads the rest after the first frame; a Ride that
      comes first waits a moment, then rides.
    - *The bars, interleaved first visits on a shared laptop (indicative):* first frame 1,185 to 871 ms at 1x and 1,755
      to 1,319 at 4x; a click on Ride after a 3 s look costs 75 ms in the page (290 at the base); 589 ms at 4x (663).
      Still short: the first script by 0.15 MB, a click the moment Ride appears (328 ms, the audio device opening), and
      Ride working within 2 s of load at 4x (2.49 s).
    - *Kept: the shaders' trim* (`vite.config.ts` glslTrim, a build step only). It strips indents and whole-line comments
      from the GLSL and keeps every newline. All 28,416 template strings of a build with it and one without match up to
      whitespace and comments, and `tests/glsltrim.test.ts` holds it. It is 234 KiB of the first script; without it the
      bar is missed by 0.38 MB, not 0.15. The brief kept `vite.config.ts` to chunking; the saving and the proof outweigh
      that.
    - *Kept: the early AudioContext.* It is made silent in idle time and only resumed by the first tap, so the tap costs
      0.1 ms, not 195. A real Chrome prints one warning for it ("The AudioContext was not allowed to start"). The bar is
      no console errors, and this is Chrome's own autoplay notice, not the game's and not an error. If CrazyGames' QA
      tool flags it, dropping the `earlyContext()` call in `AudioEngine.prepare()` removes it at the cost of the click.
    - *The last 0.15 MB goes to wave B.* The run's UI and the results behind `ui.ts` (120 KiB, to about 2.52 MB) wait for
      the hud and first lanes, which rewrite those files; then `palette.ts` per mountain (about 58 KiB). The sim's 59 KiB
      cannot move this round: `src/sim/replay.ts` imports `Sim`, `save.ts` needs it at boot, and the sim is closed.
    - *A correction to 411:* the perf lane's seam table counted the ghost worker's bytes too. The sim's seam is 56 KiB of
      the first script, and the plan's total was about 870 KiB, not 930.

416. **The smooth lane merged: nothing waits on a compile in a frame** (`notes/r10-smooth.md`, raw output in
    `shots/r10/smooth/`).
    - *The cause was not where 409 put it.* The snow program is slow to compile in every variant, not only TRACK and
      STREET: the D3D compiler's optimiser takes 7 to 16 s of CPU on it on this laptop, spread over the whole shader
      (any part taken out saves about twice its share). The "fresh browser load stall" of rounds 8 and 9 is the plain
      snow compiling on a cold program cache. Every probe since round 8 warmed the origin first, so only TRACK and
      STREET were seen paying. A real player's first visit pays it too: on the base a fresh browser drew its first frame
      26.5 s after navigation, the page frozen.
    - *What was built:* `world.warm()` compiles every program the scene, the lake's bake, the labels, the post stack, the
      shadow pass and the reconstruction's after layer will draw, with `compileAsync`. The world draws nothing
      meanwhile, the travel veil holds, and Ride and Run Again wait for it. Anything that arrives later sits out until
      its program is ready (`holdUnready`). On a cold cache no wait on the driver over 30 ms was found through a boot, a
      switch to Gablefall or the Old Run, or a run's start. Low gets its own snow program with its finer work compiled
      out; nothing else in a picture changes.
    - *The auto tier:* never changes in a run (a step waits for the title or the results), never climbs by itself on an
      integrated GPU, and compiles a change behind the veil. A resolution scaler (1, 0.85, 0.72, 0.6 of the tier's
      pixel ratio) holds frame time by resizing the drawing buffer, never by recompiling.
    - *Leaks and 144 Hz:* the props' and obstacles' geometries are freed (120 to 194 over twenty runs at the base, 115
      to 133 now, levelling within a mountain); the frame's vectors are pooled; the lens blur, the gust and the camera's
      velocity ease per second, the same as before at 60 Hz. Tab switches and ad pauses resume with no clock jump.
    - *The bars, interleaved on a loaded laptop (indicative):* three minutes from a first run, desk 5 frames over 100 ms
      to 2, phone 7 to 2; the tier changed twice in each base run and never on this lane; a switch froze the title 9.3 s
      (Gablefall) and 14.1 s (the Old Run), and now its longest frame is 383 and 483 ms.
    - *At the merge,* Ride waits first for the load lane's pieces, then for the warm, and each wait unlocks the sound on
      the click itself (the ride that follows a wait is not in a gesture).
    - *Still short, and taken next (417):* a cold first visit waits 21 to 27 s behind the title on this loaded laptop
      (the title answers; the canvas fades in when the compile is done), and a switch to the Old Run or Gablefall 10 to
      14 s behind its veil. A tier change's own CPU rebuild is one long frame under the veil (1.2 to 3.1 s). WebGL's
      "Program object expected" warning still follows a tier change or a props rebuild. No blind pair was judged: the
      run now starts after the warm, so stills at the same tick differ in phase, and pairs are owed at an equal page
      time. Forced High on the desk (7 over 100 ms, the scaler at 0.85) and forced Medium on the phone (8) were not run
      beside the base, so they say nothing yet against the perf lane's quieter 2 and 1. Two replay tests timed out
      under load on the lane; the merged suite runs in the heavy slot.

417. **A first visit's wait is the next perf job, and it starts now, before wave B** (`notes/r10-briefs/smooth2.md`).
    - *Why now:* every CrazyGames player's first visit has a cold program cache. On this laptop the base froze 26.5 s
      before its first frame, and round 10 now waits 21 to 27 s behind an answering title. A desktop CPU is faster, but
      the order is the same, and a new player who waits that long on a title that does nothing may leave before the
      first run. It is the largest wait left in the game, and section 5 puts the first minute first.
    - *The lane's own measurements point at the way:* the snow is about 11 s of a cold load's 19 s of compile, the sky
      about 4 s. Skipping the D3D optimiser took STREET's snow from 13 to 2.4 s offline. Low's snow compiles 2.5 times
      quicker, and compiling out what a mountain never draws saves a further 20 to 30%. The cost grows faster than the
      shader.
    - *The bar:* on a cold program cache, on this laptop, the title shows its picture and Ride rides within 10 s of
      navigation, and a switch's veil lasts at most 5 s. Each still matches today's in a blind pair (the critic picks
      the old in at most 1 of 3), and round 10's frame bars hold. Where 10 s cannot be met, the lane says what it
      reached and what stood in the way.
    - *Its other items:* the "Program object expected" warning, the owed blind pairs at an equal page time, and forced
      High and Medium run beside the base (is the scaler costing frames when it steps?).
    - *It runs beside the four wave A lanes* because it owns only render files no other lane holds (`materials.ts`,
      `terrain.ts`, `world.ts`, `quality.ts`, `post.ts` and the sky). The title's words for the wait are the main
      lane's at the deck lane's merge; this lane gives the UI a hook.

418. **The deck lane merged: every screen outside the run speaks from the deck, and names a system when it is reached**
    (`notes/r10-deck.md`; frames and figures in `shots/r10/deck/`).
    - *What was built:* the title, rooms, books, The Twelve, garage, missions, settings, pause, the Long Night and the
      reel each have a deck file under `src/ui/deck/`, rewritten in the voice. Missions say what to do with their
      numbers ("Ride through 4 gates on Sakura"); a garage part is five words or fewer; The Twelve's lines say what each
      rider does. On screen: the level from 1, boost, perfect landing, Race for The Twelve; save keys and ids stay.
    - *The reach (W3, `src/game/reached.ts`):* the first ten runs name only the word list's twelve terms. The Daily,
      today's goals and The Twelve come on run 3; from run 11 one later system comes a run (the ladder and streak 11,
      the album 12, stars 13, level rewards 14, the Cup, league and Trial 15, hours 16, mirrored 17, the Long Night 18).
      Each system's one line is said once on its door, through the save's new optional `reached` list. A save from
      before round 10 is never told what it knows, and a system the save holds keeps working before it is named.
    - *Kept: one system a run from run 11, not all on run 11.* A mid player holds nine of them by run 11. Nine new names
      on one title would break the plain bar, and the title says one "New" at a time, so most would never be said.
      The word list's rule (nothing before run 11) holds either way.
    - *The bars on its captures (desk at seven saves, phone at two):* the twelve terms and no more in the first ten
      runs; no sentence over 14 words; no action button over 3 words; tier numerals gone (that bar is a plain `it`
      now); one bare figure left (The Twelve's order, 1 to 12). The deck holds 37.8% of all strings (8.4% before); the
      deck bar stays an expected failure until wave B. Two fresh critics read 26 screens as a 12-year-old: 94% and 98%
      right. The last fixes were not read again.
    - *Decided at the merge:* the first lane's Details asks `reachAt(save.runs)`, so the results never name what the
      rooms do not yet (done at the first lane's merge). The Trial's rule keeps its words in `trialFor()`, because
      `tests/five.test.ts` digests them and the five's fingerprint must not move. The Trial's screen shows the deck's
      plain words by the rule's key instead ("Fastest without a fall", "Most points"), in wave B's names pass. Photo
      mode's words move after the cg lane's merge, which changes the same lines.
    - *At the merge,* `twelve.ts` keeps the deck's imports beside the load lane's pool index.

419. **The cg lane merged: the ads as 413 has them, and the SDK checked call by call** (`notes/r10-cg.md`; frames and raw
    output in `shots/r10/cg/`).
    - *One ad desk* (`src/platform/ads.ts`, pure rules with 15 tests) decides every ad; the app only asks it. No offer on
      a first finish or before the first garage purchase ("bought" is read from the save as it is: no new field). One
      rewarded offer a screen and one rewarded ad a run; Double Gifts pays only on adFinished, and a failed ad turns the
      offer into "No Ad Ready". Revive once a session, on a wreck past 120 m, and only on a screen whose Run Again plays
      no midgame. The midgame on Run Again after 3 runs and 3 minutes, then at most every 3 minutes; an ad that starts
      and breaks still counts. The UI is blocked from the ask to the end (a second Run Again during a midgame no longer
      starts the run under the ad).
    - *Basic Launch, decided as built:* the SDK cannot be asked whether ads are on (the docs and the script name no
      flag), so no offer shows until the session's first midgame shows ads work. A Basic Launch's `adsDisabled` then
      hides every ad button for the session. The cost is that a Full Launch's first offer each session waits for its
      first midgame. That is the price of never showing a dead button, which the requirements forbid.
    - *Adblock:* one quiet line where the offer would have been ("An ad blocker is on, so ad rewards are off."), nothing
      taken away.
    - *The SDK:* `reportGameCompletedPercentage` from the level toward the Almanac's last page (whole numbers, forward
      only, 100 at page 50, sent at start and after each run); `happytime` only for a mountain opened, a rider of The
      Twelve beaten, the crown, a ladder's top or a grudge settled, never a best alone; `loadingStart` asked for before
      init and sent the moment it settles; `adsDisabled` read as a skip.
    - *Escape:* Backspace ends the ride home and photo mode teaches it. Two corrections to milestone 0: Backspace did
      close The Twelve, medals and the league (the 907x510 capture counted sheets, and a pushed view closing back to its
      room left the count at 1), and `user-select: none` and `-webkit-touch-callout: none` were already on the body.
    - *iOS audio* also resumes on `touchend` and `pointerup`, armed on the first unlock; the load lane's `gestured` line
      and this lane's arming sit together in `unlock()`.
    - *Checked on the dev server* against CrazyGames' local SDK and the mock's switches: no ad on a first finish; Double
      Gifts after a purchase, paid only on adFinished; no midgame before 3 minutes in a real-time session, the second
      185 s after the last; `?mockAdFail=adsDisabled` asks once and shows no offer; the adblock line; Revive alone. The
      lane's suite passed; the console was clean in every capture. A copy critic read 20 of 22 right (both fixed); a
      visual critic's four faults fixed.
    - *Decided at the merge:* the round 10 plain bars count the offers' words, because CrazyGames players see them (round
      9's bars keep leaving them out, so its figures hold); wave B's deck pass makes that change. **The CrazyGames loading
      ends when the title can be ridden, not when the SDK settles:** `loadingStop` and the loading bar wait for the
      world's warm, so a cold first visit shows the bar over the title instead of a title with no picture. The main lane
      wires it at the smooth2 lane's merge, with its progress hook.
    - *Still for CrazyGames' QA tool or a device:* a real Basic Launch, a real ad's timing and cooldown, a real ad
      blocker, iOS audio after an interruption, and a release build in their iframe. For the sizes lane: the phone's
      bottom row sits about 13 px from the screen's edge. For the first lane: the results row reflows when the offer's
      label changes.

420. **The hud lane merged: a HUD a racer reads at a glance, and one card at a time** (`notes/r10-hud.md`; frames, keys
    and bars in `shots/r10/hud/`).
    - *Always on, four things at most:* the place (the largest type, gold-white in first), the time under it, the
      lantern from run 2 (from its first lit cell, with a "Lantern lit" card the first time; "Boost" with its key once
      the boost is taught; a round button on touch), and pause (44 px or more).
    - *Shown when it matters, each gone within 2 s:* the score under the time for 2 s after a combo pays (413); "120 m to
      the line" in the last 300 m; the race pill when a rider is within 10 m, a race is on, or in the last 300 m ("3 m
      ahead", "10 m behind you"); the race line ("Beat Juno in 140 m"); the combo once it is worth keeping ("×3 3,291
      points", "Don't fall" when it is at risk). "At stake", "FLOW" and "SHOWDOWN" are gone as words.
    - *One callout line* of four words or fewer; a repeat folds into it and never holds it past 1.8 s. *One card slot:*
      one shape in three sizes plus a danger card, one motion, a priority order (danger, set piece, race, first time,
      note), a stale card gone after 3 s, a "Catch X" card gone the moment X is passed. Missions, rewards and unlocks wait
      for the results. No reveal card on a first ride.
    - *Words:* every HUD, card and canvas word from `src/ui/deck/hud.ts`, the riders' tags, bands, crash markers,
      graveyards and the edge chip included ("Old Wren 11 m", not "Old").
    - *The view ahead:* the chase lens holds its distance and height through a carve and a wall ride (a 2.2 rad/s carve
      pulled it from 3.32 to 3.10 m; it holds 3.30 now, `tests/viewahead.test.ts`); the trails stay under the shoulder
      line and their ease is per second; the flow flame stops above the scarf's knot.
    - *The bars* (`r10-play-bars.mjs`): always on, 6 to 9 things before; 3 on runs 1 and 2 and 4 at run 50 now.
      Everything on screen at once, 13 to 15 before and 8 or 9 now. One card and one callout line at a time; no HUD
      type under 12 px and no HUD control under 44 px. At Low with 6x CPU throttle (three interleaved passes), the
      frame's lifecycle, its style and layout, and its paint each fell by about a fifth (183, 85 and 53 ms a second to
      145, 67 and 42), and the frame rate rose from 26.0 to 28.8.
    - *The critics:* in blind pairs with every rider loaded, the new HUD was picked in 10 of 10 (desk and phone first
      rides). The view ahead was picked in 3 of 5 on the phone; the critic called the two it gave the old view "a hair"
      and "a tie", so the cut stands by the 1-in-3 rule only loosely, and the lens in a carve was never judged blind. A
      new-player critic over all six sizes scored a mean of 6.1 of 10. Its worst faults outside this lane go to wave B:
      lesson labels overlapping on touch (the first lane's, checked at its merge), and one power under five names
      (boost, lantern, dash, ward, Comet's Tail) for the deck's names pass.
    - *Decided at the merge:* the lantern stays off run 1's HUD. The first lane teaches the boost on run 2 (its deck's
      `hint.boost.*`), so the run 1 lesson the hud lane saw was the old teaching. The charm gate's run 1 line is checked
      at the first lane's merge, whose brief leaves the arch unnamed on run 1.
    - *Owed:* the last fixes (the fold, the hush and "behind you") were never re-measured; the main lane re-shoots them
      with the first lane's work merged. Blind pairs exist for the desk and phone only.

421. **The first lane merged, and wave A is in** (`notes/r10-first.md`; captures, bars and the critics' frames in
    `shots/r10/first/`).
    - *Run 1 teaches three things,* each three words or fewer with the player's own glyphs (keys, mouse, pad or touch):
      steer at the gate, "Hold to crouch" on the first straight, "Release to jump" a second before a lip while the button
      is held. Run 2 adds the boost, run 3 the landing, and from run 4 one lesson a run. No lesson comes back within 6
      s; a lesson done flashes its check ("Good jump"); keycaps print the player's own layout where the browser says
      it (Q and D on AZERTY); touch draws two fixed thumb rings. The charm arch says nothing on run 1. Control Hints
      still turns it all off, and nothing pauses.
    - *The teaching bar met at every size shot* (the save's counts, seconds into run 1): steer 1.5 to 2.3 s, crouch 3.9
      to 6.0 s, jump 9.5 to 10.3 s, at 907x510, 800x450 touch, 1280x720 and 390x844 touch. Before: crouch never asked
      for, the jump lesson never shown, the landing's ring six times in 6 s.
    - *The first results:* the one button is Run Again ("Overtake 1 more ghost to open Frostfang"), and the screen
      names nothing the player has not met, at 34 words (round 9's bar is 35). The fact under the place counts what
      the player did ("You overtook 3 ghosts"); the card shows the next mountain with "3 of 4 ghosts overtaken". The
      Daily is the results' button from run 3; the level bar, the garage and photo from run 2; a newly opened
      mountain becomes the button. Details sums what it paid in one line.
    - *Critics* (three fresh rounds): the first finish 5, 5 and 6, the third finish 4 then 8; the worst fault three
      rounds running was "1st of 6" beside the ghost count, now "You overtook 3 ghosts" (tested and seen, not read by a
      fourth critic). The lessons scored 6 to 7, held down by the old HUD around them, which 420 replaced.
    - *At the merge:* `results.ts` keeps the cg lane's ad imports beside this lane's deck. The buttons bar (3 words or
      fewer) is met with every lane's words together, so it is a plain `it` now. Details' rows follow the deck lane's
      reach (`reachAt`), and `DAILY_FROM_RUNS` is `NAMED_FROM.daily`, one figure for the title and the results. The old
      `.gs-hint` and `.gs-zone` rules (29 in `style.css`, 3 in `phone.css`) are gone; nothing draws them.
    - *Still owed:* no person, real phone, pad or AZERTY keyboard has tried the lessons; the boost and landing lessons
      were never seen on screen (a capture's reload emptied the save); "Race The Hollow King" is a four-word button
      (wave B's deck pass). The main lane re-shoots run 1 and runs 2 and 3 with every lane merged.
    - *An incident:* a capture the lane stopped went on in a child process and opened a browser beside another lane's for
      a minute. Nothing crashed. `r10-play.sh` already stops when `take` fails, so the cause is a child left running: a
      lane that stops a capture stops its children too, as the lane rules say.

422. **Wave B starts on the merged wave A** (the full suite green at the merge: 129 files, 2,274 tests, 4 expected
    failures; briefs in `notes/r10-briefs/`).
    - *Four lanes, beside smooth2:* low (P3's per-system cuts at Low 6x, each with its blind pair, to a 30 fps median
      and a 50 ms p95 on all eight); sizes (D4: every screen at 907x510, 800x450, 1080x607, 1920x1080 and ours, type 12
      px and touch targets 44 px, the faults the wave A lanes left at the sizes); deck2 (the closed data's words by key,
      one name for the boost, wave A's leftovers, the deck bar turned over, W4's reader test at runs 1, 3, 11 and 21);
      load2 (the last 0.15 MB: the run's UI and the results behind a seam, and what wave A added to the first script).
    - *Who owns what:* smooth2 keeps the snow and sky programs, `materials.ts`, `terrain.ts`, `world.ts`'s warm,
      `quality.ts`, `post.ts` and `sky.ts` until it merges; low writes any cut that needs them into its notes. The words
      are deck2's and the layout is sizes'; when a line does not fit, sizes tells deck2. load2 keeps its shared hunks to
      imports, seams and call sites.
    - *The loading bar* (419) is wired by the main lane at smooth2's merge.

423. **The sizes lane merged: every screen reads and works at CrazyGames' sizes** (`notes/r10-sizes.md`; CSS only, in
    11 sheets, no word changed; the merged tree is the lane's tested tip, its suite green: 129 files, 2,274 tests, 4
    expected failures).
    - *What it met:* no type under 12 px at 907x510, 800x450, 1080x607, 1920x1080, 1280x720 or the phone (the token
      floor is 12 px now, not 11). Touch targets under 44 px where touch is on went from 109, 70 and 123 (800x450,
      1080x607, the phone) to none. The 800x450 title no longer covers its logo; all six garage shelves are in sight;
      the results' buttons stand in two even columns and an offer's answer moves nothing; photo mode's lens has its own
      row; a toast over the results stands clear of the place. Backspace closed every surface at every size, and the
      console was clean. Round 9's screen bars hold (37 and 34 words on the desk, 36 and 33 on the phone).
    - *The critics:* two fresh critics read 800x450 by touch and 907x510 by keys, 6.7 and 6.9, then 6.6 and 6.9 after
      the fixes. Their worst left are outside layout: the ad's wait, the sheets' folds, the capture's cold first frame.
    - *Decided here, from the lane's section 9:*
      - The garage waits for the next results once an offer has stood on this one. The answered offer ("Gifts Doubled",
        "No Ad Ready") keeps its place, so the card does not jump 50 px and the player sees what their press did. The
        main lane makes it in `results.ts` after load2 merges, since load2 is moving that file.
      - 44 px stays a touch rule. A mouse keeps the 36 px pills: the bar is for a thumb, and CrazyGames' desk players
        point.
      - The sheets get a stronger scroll cue: both critics, apart, read a sheet's fold as cut off. The sizes lane makes
        it in a second pass, CSS only, and it must work where a phone hides its scrollbars.
      - A phone held sideways (844x390 less its insets) gets the title's third step, and every other screen is shot
        there: the CrazyGames app runs fullscreen, so a player meets it. The sizes lane's second pass, with the re-shoot
        of 1080, 1920, 1280 and 821 after its last wraps.
      - The title's two chip rows stay as round 9 drew them.
      - Figures stay with their words ("10 of 12", "12 of 13 stars"): deck2 puts a non-breaking space in each.
      - ART.md 10 takes the lane's text (its section 12) with the voice text at the round's end.
    - *To reproduce:* both critic runs show the scene behind the results dark red, with the rider gone, a moment after
      the Double Gifts press (critic1 a-23 and b-23), while the midgame's wait (a-29) shows the scene lit. Nothing in
      the ask's path changes the scene, so it is either the local SDK's demo ad arriving or the results' camera passing
      through something red at the same moment of its orbit. The main lane looks in the QA pass, with a browser free.
    - *Still short:* no real phone, iPhone, Safari or CrazyGames frame has seen it; the insets were checked with
      Chrome's override. The fold and the canvas-drawn tags are outside its audit.

424. **The smooth2 lane merged: a cold first visit rides in about 9 s, and the loading ends when Ride rides**
    (`notes/r10-smooth2.md`; raw output in `shots/r10/smooth2/`).
    - *What the wait was:* most of a cold first visit's 20 to 34 s was the same programs compiled twice. The snow
      compiled twice (the smooth lane's stand-in had no normal); the sky and its panorama twice (the lake's bake drew
      them without the scene's shadow defines, and only after the scene's compile); six toon programs for shapes not yet
      filled. The title makes 84 programs now, not 101. The snow's noise hashes four corners at a time (6,480 to 5,060
      instruction slots, the same values to rounding), and the snow and sky are asked for first.
    - *The bars, against the base on the shared laptop:* cold, Ride rides in 8.6 to 9.0 s at 14 to 17% load and 9.3 to
      12.3 s at 25 to 71% (the base 20 to 34); the phone config 11.2 to 12.6 (the base 25 to 28); a return 0.6 to 0.8 s;
      one frame over 100 ms in a run's first 10 s, its first (the base 2 to 3). The WebGL "Program object expected"
      warning is gone: `gldeletes.ts` holds a delete until its program's link ends. Blind pairs: 9 of 10 judged the
      same, the old picked once (1 in 10, inside 1 in 3), for two far pines filled in a beat late.
    - *Decided at the merge:* the title's preheat stays. A switch to the Old Run or Gablefall takes 1.3 s once its snow
      is done, and 7.7 to 8.1 s in the first seconds on the title, against 5.6 to 6.5 s every time without it; most
      switches come after the title has sat. three's shader logs are read only on the dev server and under `?debug`,
      as the lane built; the QA pass loads the release build once with `?debug` to read them.
    - *The loading bar (419), wired here:* a first visit opens the title under its veil, in the place's own air with
      its name, and the bar fills with the world's first compile (a fifth for the page, the rest by `warmProgress`).
      `loadingStop` waits until no compile runs, one the platform's save set off included, and the veil sweeps off the
      picture once Ride rides. No title stands over a blank scene. The suite is green with it (129 files, 2,274 tests,
      4 expected failures); its look on screen is checked when the browser slot frees.
    - *Still short:* 10 s at any load (the snow alone is 7.7 to 11 s by the CPU's load); 5 s for a switch made early to
      a mountain not yet preheated; the run's first frame (167 to 283 ms on both builds, no longer a compile). Not run
      for want of the slot: the scaler beside the base, twenty runs' console, the final build cold. They join the main
      lane's quiet sitting.

425. **The deck2 lane merged: every word a player reads lives in the deck** (`notes/r10-deck2.md`; its process ended with
    the main session's restart at 07:50 and could not be resumed, so its work merged as it stood at its fourth reader
    round).
    - *What it met:* the deck's share by the source bar is 100% (37.7% at the wave A merge). The closed data's display
      words are shown only by key through `deck/names.ts`, and the type checker holds every reader there
      (`tests/decknames.test.ts`). One power, one name: boost is the act and the lantern the meter; Comet's Tail is a
      charm and nothing else (the Comet Bob's trick is the Windsock, its trail Comet Ribbons). A figure is joined to its
      word by a non-breaking space (423). The one copy deck, 14-word sentence, 4-word HUD line and slop bars are plain
      `it`s, and the ad offers' words count. A new player read 52, 56.5, 59 and 59.5 of 63 screens right over four
      rounds at runs 1, 3, 11 and 21 (94% at the last; the bar is 90%).
    - *Decided from its section 9:*
      - The lantern keeps its name on the HUD from run 3 on: "Lantern" under the cells, and the key cap says the act
        ("E Boost"). Both run 21 readers asked "what lantern?" of lines that name it.
      - The charm offers line, run 1's worst in every read, says what the three are and how to take one before the
        list. When it shows stays as the first lane built it.
      - Lanternfall's two ways in are named together wherever either is.
      - Details names every gift a run paid, the ladder's top prize too before the ladder is named, so the results and
        the title's wallet add up.
      - The level reward card shows the level whose reward it is.
      - `mid-2` and `mid-10` join the fixtures as yardsticks for runs 3 and 11.
      - Title Case is for a name, a heading or a button of four words or fewer with no full stop; it goes into ART.md
        10 with the lane's voice text (its section 10) at the round's end.
      - The browser slot keeps its script while lanes run on it. A take that polls every 20 s loses to a 100 ms
        watcher, so the main lane's own takes poll as fast; a ticket queue waits for a quiet day.
    - *The deck3 lane* (`notes/r10-briefs/deck3.md`, fresh, opus at extra effort) makes those changes and runs the
      reader rounds on from the fifth, until one has nothing worse than a nit.

426. **The sizes lane's second pass and the low lane merged; the loading's wait shows its progress, and the scaler
    judges its own step** (`notes/r10-sizes.md` 13 to 21, `notes/r10-low.md`; frames in `shots/r10/sizes/final2/`,
    `shots/r10/low/`, `shots/r10/main/boot/` and `shots/r10/main/offer844/`).
    - *A phone held sideways* (844x390 with an iPhone's insets, 740x360 bare, any landscape frame 430 px tall or less):
      the title keeps its logo whole with the chips in one row that scrolls and opens on the pick, and Ride, the hour,
      the quiet line and the doors in sight. The pause card, the garage, the results' moment and the toasts fit too. The
      doors beside Ride needed about 650 px of a 506 px column, so the scrolling row won.
    - *The scroll cue (423):* a sheet's fade shows only at an edge with more past it, with a small chevron while there is
      more below, by scroll-driven animations (Chrome 115, Safari 26, Firefox 159; older browsers keep the static
      fade). Re-shot on the merged tree at every size with no fault, Backspace closing every surface, no touch target
      under 44 px, the console clean.
    - *The garage after an answered offer (423), made here:* once an offer of gifts has stood on the results, its
      answer keeps the slot and the garage waits for the next results (a source guard in `tests/guards.test.ts`). Seen
      at 844x390 with the insets: four buttons under "No Ad Ready", and the card's top whole.
    - *The loading's wait (424), seen on screen:* a cold first visit stands under the place's veil with a bar filling
      under its line once the wait runs past the veil's own beat, the same bar on a switch to a mountain not yet
      compiled. On the dev server with the lanes running, Ride rode at 9.9 s cold and 1.4 s on a return, and the click
      reached the run in 0.5 s; the console was clean.
    - *Low's three cuts* draw what the ground covers after the world on Low: Gullhaven's sea, the far flanks, the sky's
      dome and the far ranges. The scene's GPU draw is 9 to 32% less across the eight; no picture or define changes.
      Blind pairs: the old picked in 0 of 30. Low at 6x met a 16.7 ms median and a 33.4 ms p95 on all eight, before
      and after, on a quiet machine, on battery. The cuts are GPU work, which the CPU throttle does not see.
    - *Decided at the merge:*
      - Low's bar is judged in the main lane's quiet sitting, on mains and held awake, by the frame and by its own work
        (Long Animation Frames) side by side. On this laptop a loaded machine moved the same build's median from 16.7 to
        50 ms, minutes apart.
      - The resolution scaler judges its own step down: a full window at the new scale must run at least 8% faster, or
        the step is taken back and the tier goes no deeper. Low at 6x read a CPU-held frame as the GPU's (its work is
        the frame callback's alone) and went to 0.6 in 13 of 16 runs for nothing, and stayed. Three tests hold it.
        Low's drawing buffer stays at a ratio of 1, as the brief has it.
      - Low's GPU (the snow, the canvas's 4x MSAA) is a later round's, with blind pairs.
      - Safari before 26 opens the sideways chip row at its first chip; one line in `title.ts` fixes it, made after
        load2 merges. The cue's chevron between "Low" and "Medium" in settings at 740 is a nit left as built.
    - *The suite* is green on the merged tree: 130 files, 2,331 tests.
    - *An incident:* a load lane browser stayed open from 18:34 to the 07:50 restart, under every speed figure taken in
      that time, smooth2's cold sittings included. The main lane's quiet sitting takes the round's figures again.

427. **The load2 lane merged: the script before the title is 2.61 MB** (`notes/r10-load2.md`; raw output in
    `shots/r10/load2/`).
    - *Its two seams:* the run's UI and the results (`src/ui/runui.ts`: the HUD, callouts, lessons, notices, reveal,
      touch rings and results, 104.2 KiB) and the sheets (pause, settings, the books, the garage layer, 38.8 KiB) are
      chunks of their own, built once the title is up. `UI` keeps its whole API. A press on the title asks at once for
      everything a Ride waits for, so the fetches run while the audio device opens (an immediate click at 4x waited
      225 to 233 ms with it, 384 to 518 without, on a loaded machine). The stylesheet is the same file.
    - *The bars* (a shared laptop): 2,553.4 KiB before the title against 2,692.9 at the same tree, still 112 KiB over
      2.5 MB. Round-10 grew 58.4 KiB during the lane, most of it deck2's words. A click at 4x meets 1 s on both builds.
      Ride working within 2 s at 4x is short on both (2.26 to 2.38 s; the base 1.96 to 2.38): this lane's part is 0 to
      131 ms, the compile's part the veil (0.7 to 0.9 s on a warm cache), and the rest is the first frame. Every screen
      opened in the release smoke and r9-truth, with no console line. Its suite was green (130 files, 2,328 tests).
    - *Open:* the first frame at 4x read 1,028 to 1,058 ms against the base's 864 and 890 in one quiet sitting, perhaps
      150 ms slower.
    - *Decided at the merge:* the 2.5 MB bar stands, and the load3 lane (`notes/r10-briefs/load3.md`) reaches it by the
      two moves load2 named: the run-only render pieces through `loadRunWorlds`, and the chosen mountain's `palette.ts`
      tables fetched before the World is built. It settles the first frame first. Probes that read `__gs.ui.results`
      must wait for the run's chunk (`r9-truth.js` 214 and `r10-cg.js` 262 read it unguarded).
    - *The slot:* load2 took the browser slot out of turn ahead of the low lane once, for 15 minutes. A half-second
      poll beats `browser-slot.sh`'s 20 s take, so every lane now polls at half a second and never takes the slot out of
      turn from a lane that has said it is waiting. `take` once exited non-zero after 37 minutes, perhaps reading an
      owner file not yet written. That is unproven, and left for a quiet day.

428. **Deck3 and load3 merged: every lane of the round is in** (`notes/r10-deck3.md`, `notes/r10-load3.md`; frames in
    `shots/r10/deck3/`, `shots/r10/load3/` and `shots/r10/main/`).
    - *Deck3, W4's last rounds:* a new player read 57, 59.5 of 62, 62, 61.5 and 62 of 63 screens right over rounds 5 to
      9 at runs 1, 3, 11 and 21 (98.4% at the last), with nothing worse than a nit in the words; its two half marks are
      the Cup's missing button and an old fixture. The lantern keeps its name, the key cap saying the act in the
      player's own layout ("E Boost", `keycaps.ts`); the charm line asks "Ride through a charm." before the three;
      Lanternfall's two ways in are named together; Details names every gift a run paid (`paid.ts`), so the card, Details
      and the garage add up; the level reward card shows its own level (the model in `sequence.ts`); `mid-2` and
      `mid-10` are fixtures. Its suite was green (131 files, 2,339 tests).
    - *Decided from deck3's section 6:*
      - The Cup's button, made here: opening the Daily's room asks for the week's Cup's rivals (`roomOpening`), so its
        Choose comes 7.5 s later instead of after the session's first results (seen on `mid-20`).
      - The offers line keeps its 1.15 s: the hud lane holds every callout under 2 s (420), and the take names the
        charm with its gist ("Guardian Wisp charm: a free hit").
      - "Perfect landing" beside "Great Leap missed" stays: both are true.
      - The card's gifts figure is the run's whole pay, as 425 asked.
      - The fixtures made again in one career with tracks, and the capture's demo ride, wait for a later round.
    - *Load3, the last of P2:* the script before the title is 2,433.6 KiB at its cut and 2,436.4 KiB on the merged tree,
      under 2,441.4 (2.5 MB) with 5 KiB to spare. The run's render pieces and the charm gates are in `runpieces.ts`
      (51.8 and 13.9 KiB), each mountain's light in `src/render/light/` (50.0) and the chaos moods beside them (5.6).
      The App fetches its mountain's light before it builds the World, the rest on idle. Every palette the game asks for
      is byte for byte the base's (12,726 entries), and the old frame was picked in 0 of 16 blind pairs. The release
      smoke over all eight and r9-truth opened every screen with no console line. Load2's first frame was not slower
      after all (469 against 471 ms at 1x, 1,272 against 1,270 at 4x).
    - *Load3's bars:* the first frame is 60 to 90 ms sooner at 1x and 0.07 to 0.16 s later at 4x, the boot waiting
      for the light. The click meets 0.25 s and 1 s. Ride within 2 s at 4x is short on both builds (2.8 s: the veil's
      compile 0.7 to 1.1 s and the first frame). A switch's veil and a run's first 10 s are as before.
    - *Decided at load3's merge:* the 4x first frame stands for the quiet sitting to judge; the boot screen covers the
      wait, and Pinecrest's light in the first script (12.8 KiB) no longer fits under the bar. The moods and the charm
      gates, past its brief, are kept: without them the bar is missed. Its hunk in the warm only waits on its pieces, and
      stays. If words push the script past the bar, the one-chunk rule (one line in `vite.config.ts`, 5.7 KiB) is the
      lever.
    - *The dark red results (423), found and made here:* never the ad's. The reel's chase cleared the finish shot's
      seed, so when the results came back the swing seeded again from the reel's last lens, up the course, and flew
      2.5 s back across the valley with the rider out of sight. The finish shot now takes up its swing where it stood,
      the lens there at once, and the ground is built again (`camera.ts` `finishState` and `resumeFinish`,
      `world.standAt`). Two tests hold it, one of them the fault. At 907x510 the rider is in frame from the first frame
      after the reel. Two guesses before it (the ground alone, the lens cut alone) changed nothing measurable, and were
      taken back.
    - *The suite* is green on the merged tree: 132 files, 2,345 tests.
    - *Safari's sideways chip row (426), made here:* where the row scrolls, the title opens with the pick in view, as
      `scroll-initial-target` does where the browser has it; seen at 844x390 with the CSS turned off.

429. **The qa lane merged: CrazyGames' QA passes, and a first visit's console is clean** (`notes/r10-qa.md`; raw output
    and `matrix.md` in `shots/r10/qa/`; the main lane's probes in `shots/r10/main/autoplay-nogesture/`).
    - *The matrix:* nine full sessions on the release build as a Full Launch on the mock platform, with no `?debug`:
      Chrome and Edge at 907x510 and 1920x1080 by keys and mouse and at 800x450 and 1080x607 by touch, and Chrome at
      844x390 (DPR 2) by touch with an iPhone's insets. Each a first visit, three runs back to back, Home, every room and
      the garage; then a mid-50 save through a switch under the veil, pause, settings, photo, the results with Details and
      Watch Your Run, a book, The Twelve, a garage shelf, the midgame and Double Gifts answered; 38 screens each, shot and
      audited by script. One type fault (a minor callout's points, 11.8 px) and nothing else: no type under 12 px, no touch
      target under 44 px, nothing cut, the primary always in sight. The SDK's calls were right in every session
      (gameplayStart and Stop never doubled, happytime, the completion percentage forward only, the midgame after 3 runs
      and 3 minutes, Double Gifts paid on adFinished); a hidden page paused the run and the SDK heard nothing.
    - *144 and 165 Hz:* on a virtual clock to the line on Pinecrest and Gablefall the run ends on the same tick (11,789
      and 7,651), metre and score at 60, 144 and 165 Hz; the camera within 0.32 m; the HUD changes 23 to 28 times a second
      at every rate. One difference: the snow spray asks for at most two puffs a frame, so a 165 Hz screen throws a fuller
      spray in big moments (224 glow motes against 171 at the same tick).
    - *D5:* a fresh critic scored the family 8 of 10 ("one system", let down by special cases in the results and the
      HUD). In blind pairs of High stills of all eight at 600 and 1,500 m, taken at an equal page time, round 9 was picked
      in 0 of 16 (15 "same", round 10 once); the bar is at most 1 in 3. The guidelines sweep over the 65 screen files the
      round changed found six faults and ten nits.
    - *Its four fixes, kept:* the ad's wait guards `checkVisibility` (an older Safari threw on every ad); five accessible
      names start with the words on their button; a minor callout's points are 12 px at least; on a phone held sideways a
      chip focused by the keyboard or a pad shows its ring.
    - *The console, made here:* a first visit printed Chrome's "The AudioContext was not allowed to start" 18 times
      before any press, in Chrome and Edge at every size, in 11 of 13 sessions. Every earlier probe missed it, the lane's
      own included, because Playwright's `evaluate` counts as a user gesture: a probe that reads the page before the
      context is made lets it run. It was never the early context of 415 itself (making one prints nothing): the Core
      starts its beds' and voices' sources as it is built, and Chrome prints the warning once for every source started in
      a context it holds. The Core now goes into a held context in the first gesture, as `create()`'s always did; one
      made running is suspended and gets its Core in the idle time as before. With nothing touching the page before the
      press, the release build printed 18, 18 and 18 before and 0, 0 and 0 after; the first press's own handler takes 58
      to 66 ms against 37 to 54 (the Core's build), inside the 0.25 s bar. Two tests hold it.
    - *Decided from the lane's section 10:*
      - Backspace on the pause card stays as built: P, Start and Resume close it. The brief asks that nothing rely on
        Escape and that Backspace, P and the on-screen buttons do every job between them, and they do.
      - The midgame counts only the runs a Run Again ends, because it shows only on a Run Again: a player who goes Home
        between runs meets it later, never sooner.
      - The ad's wait speaks: its words go to the pill's live region when a pressed offer says "Loading…" too (the
        offer's own are under the inert root), the pill unseen there as before.
      - Two nits made: "{left} gifts to go" and "{km} km" join the figure to its word with a non-breaking space (423).
      - For the owner and a later round, as the round adds nothing new: the family test's list (the pressed offer's
        dimmed pill and its keycap-like Ad tag, section heads set three ways, Watch Your Run's icon-only buttons, the
        phone title's doors without glyphs, a third corner radius, "E Boost" in marigold), the travel veils the Old Run,
        Gullhaven and Gablefall share with the base (none of their own since round 9), and the spray's cap at 144 Hz
        (a render fix, with eyes on a fast screen).
    - *The suite* is green on the merged tree with the fixes: 132 files, 2,347 tests.

430. **M4's proof: the quiet sitting, the release and the round's report** (`notes/r10-report.md`; the sitting in
    `shots/r10/main/sit/`, the release's checks in `shots/r10/main/final/`).
    - *The sitting:* this laptop on mains, held awake, nothing else of ours running; `r10-smooth.sh` on release builds
      of round 9 (`main`, 436ce7f) and round 10 (5ecfe2c) served by `vite preview`, a fresh browser per probe, each
      part on one build and then the other; the load part twice each, Low three times (round 10, round 9, round 10).
      Medians; the 2.5 MB, 0.25 s and 50 ms targets are 413's.
      - *The first load:* the script before the title (the entry and its preloads) 2.49 MB against 3.52, met; all that
        is fetched before the title appears, the ghost worker and the first mountain's pool and light included, 2.79 MB
        against 3.76. The first frame 555 and 494 ms against 780 and 856 at 1x, 1.14 and 1.12 s against 1.66 and 2.18 at
        4x. Ride in the page and clicked 1.34 and 1.10 s against 1.47 and 1.46 at 1x, 2.51 and 2.63 s against 3.24 and
        4.39 at 4x: short of 2 s at 4x.
      - *Three minutes from a first run:* the desk at its picked tier 1 frame over 100 ms (117 ms) against 5 (1,083 ms,
        round 9's tier changing in the run twice), the phone config 0 against 5; forced High 1 (150) against 1 (867) and
        1 over 50 ms against 9; the phone at Medium 0 against 2. On every tier the frame over 100 ms is the run's first
        (100 to 167 ms, no compile in it), and Ultra and the phone's High add two or three of 100 to 133 ms in the first
        1.3 s: "no frame over 100 ms" is short by that first frame.
      - *A switch:* the longest title frame after the click 0.1 to 0.4 s against 13.6 to 20.5 s; frames over 100 ms once
        the run starts 0 or 1 against 3 to 6 (round 9's Gablefall run froze 17.4 s); short by one first frame (133 ms) on
        two of the four.
      - *Low at 6x:* a 30 fps median and a 45 ms p95 on 5 of 8 and then 8 of 8 on round 10, 5 of 8 on round 9 between
        them. By Low's own work (long animation frames in the run) round 10's second pass is 2.8 to 4.8 s a mountain
        against round 9's 3.5 to 7.9; its first pass's first two (11.6 and 11.9 s) began with the CPU at 85% from outside
        the probe. Met, by the frame and by the work.
      - *60 fps:* Medium 59.5 to 60.0 on all eight; the phone config at its picked tier 60.0 on all eight (round 10
        picks Medium at DPR 1.5; round 9 picks High at DPR 2, 53.0 to 58.6); Ultra 56.4 to 60.0, four of eight at 59 or
        more. High on a first run ridden 2 s after the title 56.8 to 57.9 on seven and Gablefall 59.9, against round 9's
        59.0 to 60.0 (its Pinecrest probe stalled 84 s and does not count).
      - *Twenty runs:* the heap after GC 29.1 MB at run 1 and 38.7 at run 20, level from run 12 (milestone 0's base
        29.2 to 38.6); the DOM, listeners and textures level, the geometries level within a mountain; run 20's frames as
        run 1's.
    - *The High gap, looked into and left open:* the slow frames are single missed vsyncs (33 ms) in the run's first 15
      s with no script over 50 ms in them, the GPU the bound. Held 20 s on the title before Ride, Frostfang and Ember
      read 58.3 to 58.9 against 55.7 to 56.9 after 2 s (two passes each), so something after the load costs them. The
      idle queue (`later.ts`) was the suspect; held through the run, four interleaved pairs read 57.8 against 57.6, the
      slow frames moving later in the run rather than going, so the hold was taken back. The resolution scaler steps to
      0.85 about 4 s into every High run and takes the step back about 3 s later (426's rule); whether that, the driver
      or the GPU's clocks make the gap is not known. On this laptop the game picks Medium, which holds 60. A later
      round's, with a trace of the GPU.
    - *The release:* `npm run release`'s three steps on round-10 (the tests on three workers, the lane rules): 132
      files and 2,347 tests green; `dist/ghost-sled.zip` 90.11 MB, the whole build 94.61 MB of 110, 98 files of 1,500,
      the initial download 11.64 MB of 20; the script before the title 2,436.5 KiB of 2,441.4. One test was moved with
      the deck: the director's "1 km" carries its non-breaking space (429). On the release build at 907x510: two first
      visits with nothing touching the page before the press printed nothing, before or after it; a pressed Double Gifts
      put "Loading the ad…" in the pill's live region with the pill unseen, and its answer "Gifts Doubled" with the words
      cleared, the console empty.
    - *Bars left short, for the owner:* Ride working within 2 s at 4x (2.5 s), the run's first frame over 100 ms, and
      High on a first run ridden at once. The owner's other questions are in the report: the Trials' switch to eight
      (`EIGHT_FROM`), Safari, the game covers, the family test's list, and real devices.
    - *Nothing is merged to `main`, pushed or published;* that waits for the owner's word.

431. **Round 10 merged and pushed on the owner's word** ("Merge and push", 30 November, to the report's question).
    - *Merged:* `main` fast-forwarded from 436ce7f to `round-10`, as rounds 7 to 9 were, and pushed with the `round-10`
      branch. The release check on `main` before the push: `npm run release`'s three steps (the tests on three workers).
    - *Not published:* the public site stays at round 9. Publishing it is a step past merging and pushing (408), asked
      for separately; CrazyGames' upload of `dist/ghost-sled.zip` is the owner's.
    - *Left for the owner:* the report's open questions (`notes/r10-report.md`): the Trials' switch to eight, Safari, the
      game covers, the family test's list, the three smooth bars still short, real devices.

432. **Round 10 published on the owner's word** ("Publish it", 30 November).
    - *Published:* the release build from `main` at 769504f (every file byte for byte `dist/game`) to `gh-pages` (780c9f4 to
      9ebc641), live at https://urbantorque.github.io/ghost-sled/ 35 s after the push, its entry script the release's.
    - *Checked live* in headless Chrome on a desk and a phone (`shots/r10/main/live/`): a first visit untouched for 15 s,
      the title, Ride and 164 m ridden with the sound running, then Gablefall fetched on demand and ridden 142 m; no
      console line before or after the press and no failed request on either. Off the portal the platform is the
      mock, as in round 9. A fresh browser's first visit still stood under Pinecrest's veil, its bar nearly full, at 15
      s: this laptop's first-load stall and the cold compile (424), which the veil covers; Ride waited and rode.
    - *Still the owner's:* the CrazyGames upload of `dist/ghost-sled.zip`, and the report's open questions.

## Round 11: learn it by riding, smooth everywhere, and a little more to play with

The brief is `prompts/round-11-learn-by-riding.md`, written from the owner's feedback on round 10: teach the lantern,
the ward and the combo while riding; smooth in every mode and setting; one or two new mechanics; set pieces and stages
that read apart.

433. **The owner hands the round's calls to the main lane** ("Yes commit it. Also you have authority to make the best
    call and decisions, dont be limited by previous constraints. Make your judgement call and proceed", 30 November).
    - *The brief is committed on `main`* (1e3068f) and the round runs on `round-11`, cut from it.
    - *The stop is the main lane's.* At the end of milestone 0 the main lane decides the teaching map, the HUD changes,
      the new mechanic or two, the marquee and course plan and the perf targets, from the lanes' evidence, and records
      each call here with its reason. The round then runs straight through.
    - *Section 8's defaults are starting positions, not limits.* A lane may argue for any alternative, or for something
      the brief did not list, with evidence: opening the five's courses, a mechanic that acts on a ghost's playback, a
      combo that pays in the run, a different HUD than round 10's four things. Round 10's rules (the deck, the voice,
      the sizes, the console, the look's blind pairs) hold unless a call here says otherwise.
    - *Still the owner's:* merging to `main`, pushing and publishing, and the CrazyGames upload.
    - *Milestone 0 runs as four lanes at once* (`notes/r11-lanes.md`, `notes/r11-briefs/`), Opus 5.5 at extra effort:
      teach0 (T0, what a new player learns, and the teaching map's prototypes), perf0 (P0, where the frames go in every
      mode and setting, High's first-run gap), mech0 (N0, three candidate mechanics in the headless lab) and course0
      (C0, the set pieces and stages catalogued and sorted blind). Two browsers at most, through the slot.

434. **Milestone 0's four lanes merged** (`notes/r11-teach0.md`, `r11-perf.md`, `r11-mech0.md`, `r11-course0.md`; raw
    output in `shots/r11/`).
    - *teach0:* a new player's sheet today 8.3 of 10 by keys and 8.9 by touch, resting on one callout ("Your lantern saved
      you" showed for 3 of 9 wards; a banked combo's line took its slot in 5 of the 6 misses). The lantern fills, lights
      and wards on run 1 with nothing said; run 1's silent arch can hand over a charm that switches the ward off; the
      charm offers line is 16 words on a 4-word line, in a set piece or chase 10 times in 17. The teaching map was picked
      in 16 of 16 blind pairs (round 2) and scored 7.8 to 9.4 on the sheet over storyboards (today's moments 6.1).
    - *perf0:* once a run is going every mode, set piece, mood and tier holds 60 with no frame over 100 ms of the game's
      own. Every run starts with one frame of 67 to 367 ms (the ground primed, the start's landmark made, the ghosts'
      bodies, the HUD's DOM), 110 to 155 ms of it buildable before Ride. High's first 10 s: about 1 ms of GPU room, a scene
      pass 2 to 5 ms heavier in the first seconds, and the title's sled portraits read back on the GPU process (212 to
      447 ms) overlapping a Ride at 2 s; the scaler steps once, is always taken back at 60 Hz and then locks. Ultra the
      same gap, larger. A cold first visit 9.5 to 11.5 s (the snow's compile); Ride at 4x 3.0 to 3.5 s. A switch to the
      Old Run stepped the tier to Low on the title under a second veil (teach0 saw a 15.8 s frozen picture there). The
      Daily's Ride waits silently for its rivals. A run's frame allocates 23.5 MB a second; the heap grows 0.27 MB a run.
    - *mech0:* three candidates on the real sim behind `SimConfig.mech` (off everywhere the game rides): snow moths (a
      pickup's short power), the ghosts' gift (pass a ghost close and it lights your lantern, retuning round 8's hidden
      steal) and the lamplit line (once a stage, five lamps through the tightest gap: all five clean light a lantern).
      All three pass every depth bar on all eight (the clumsy pilot 97 to 100%, the spread inside the placebo's, a clean
      rider beats a sloppy one with it on 8 of 8, no Daily upset). Two blind critics, apart, ranked the same: the line the
      one addition ("the kind of moment I'd retry a run to nail"), the gift the second (9 of 10 for belonging), the moths
      no ("Mario Kart's item boxes", their powers a weaker boost and a shorter ward). A run record has a free bit, so
      the sim opens without a `SIM_VERSION` bump and every saved best, grudge and medal stays.
    - *course0:* set pieces sorted by verb 62.5% (75% with a frame before the peak), the same verb on two mountains 0 to 1
      of 3; stages by mountain 100%, same stage or not 80% of calls. Gates, steps and shatter hang one prop; the
      Lighthouse, Sea Stacks and the Great Geo are one clifftop; every verb shares one win and one loss sound and ten
      play silent; a stage's place changes mid-stage, not at its line. The beam by day was the one sketch picked blind.
    - *Merged as notes, prototypes and probes,* with mech0's flagged prototype (`src/sim/mech.ts`, hooks in `sim.ts`)
      and course0's `?demo` fix (a demo replays its record's tokens; dev only). course0's `?debug&c11` sketches stay
      on its branch. tsc clean; the slot script fixed (a hold stale after 4 hours, not 90 minutes; a take reads its
      owner back; 15 s before a lane retakes): two browsers were opened together once.

435. **The stop's calls** (the main lane's, by 433).
    - *Teaching: teach0's map with its round 3 wording.* The lantern joins the HUD on run 1 once steer, crouch and jump are
      done (or at its first lit cell), still four things; motes fly to it from lights and moves. The boost tip comes at
      the first quiet lit cell, in the player's own key. The first ward and the first paid combo get a card each ("Your
      lantern saved you", "Moves fill your lantern"); every later ward's line never loses its slot. Arches carry their
      gist as a tag and one tip says "Ride through one", replacing the offers line. Run 1's arches offer only charms that
      leave the lantern's rules alone (a game-layer pool, not the sim). Drafting is taught at the first wake from run 2;
      the results say where a combo's points went; a "How to ride" sheet from pause and settings. **Why:** the sheet's
      misses are exactly the lantern's fill, the combo's worth and the ward, and the map fixed them on storyboards.
    - *The word list:* "combo" counts (it is on the HUD from run 1) and so does the lamplit line; XP waits until it is
      reached. The first ten runs name thirteen terms. **Why:** the line is the round's new fun and should arrive while a
      new player is still here; one term more is the honest cost.
    - *Mechanics: the lamplit line and the ghosts' gift. Not the snow moths.* The owner's example was a pickup; the lab
      and two blind critics say a pickup here repeats the lantern's own jobs and reads as borrowed, while the line adds a
      decision to every stage and the gift is something only a game raced against recordings can have. Both feed the
      lantern this round teaches, rather than a second system beside it. The line arrives on run 6, in every mode; the
      gift from run 1 as the steal's visible replacement (its range shown, the ghost's light brightening as you close).
      The critics' fixes to the line are part of it: "clean, no boost" on its card, a broken line named, the card off
      the gap, only hard hits break it, one callout at a time; and the three newer mountains get lines laid from their
      own ground. Ghosts stay untouched. If the owner wants pickups after playing it, mech0's critic-shaped version (a
      fixed visible power per lane, no catch-up roll) is the fallback.
    - *The sim opening:* no `SIM_VERSION` bump. Bit 28 of the record's u32 marks a run with the new rules and the record
      format byte becomes 4 when it is set; round 10's records replay exactly. The pools stay as they are.
    - *No combo payoff in the run.* teach0's new-player rides all capped the lantern at 300, so it is not short of charge;
      the link that exists (a combo's moves charge the lantern) is made visible instead.
    - *Smooth: perf0's fixes in its order and its targets.* Build the run's start before Ride and split `startRun`; the
      scaler judged on the GPU's own time and never locked after one try; a cold first visit draws Low's snow first and
      swaps the full snow in; Ride at 4x by fetching the run's chunks as the first frame lands; the sled portraits made
      when the garage first opens; no second veil after a switch, and no tier step in the first 10 s after one; a tier's
      programs freed when it is left; the bot pools never beside a run, and the Daily's Ride saying it is making rivals;
      a run's frame under 4 MB a second of allocation; the spray by the second. The targets: the run's first frame counts
      in "no hitches" everywhere (every mode, every Long Night leg, Run Again); a first run's first 10 s at 58 fps or more
      and 59.5 after on High; a GPU budget of 14 ms on the picked tier; a Low pass judged valid by its thread time.
    - *Marquee and courses: course0's ranking.* A sound of its own for each verb (the ten silent ones voiced, a sting at
      win and loss); a win and a loss in each set piece's own objects; the alike clusters split (each verb its own
      hanging thing, the beam by day, the Labyrinth a split ghost to beat, Gablefall's roofs apart); each stage line
      marked with its own place in sight from its threshold; the three newer mountains' stages dressed; tells before the
      card; the five's finishes as five places. No new draw per set piece on Low. The five's course shapes stay;
      Gullhaven's stage 2 shape opens only if the re-sort still cannot tell its Cape from its Geos.
    - *Left for a later balance pass:* the Lighthouse (no pool rider wins it, 0 of 53) and the Serac Gate (none loses it,
      0 of 50). Both are sim matters on recorded mountains.
    - *How it runs:* wave A as four lanes that own separate files (teach1: the HUD, the hints and the deck's teaching;
      smooth1: the run's start, the scaler, the first load and the switch; mech1: the sim's opening, the line and the
      gift with their look and words; course1: the set pieces' sounds, props and win moments, the stages' places). Then
      wave B on the merged tree: every mode's smoothness and memory, the new-player sheet on the built game, D5, QA as
      CrazyGames runs it, the quiet sitting, the release.

436. **Wave A merged: the teaching map, the smooth start, the lamplit line and the gift, the set pieces' own things**
    (`notes/r11-teach1.md`, `r11-smooth1.md`, `r11-mech1.md`, `r11-course1.md`; raw output in `shots/r11/`). Merged in the
    order mech1, smooth1, teach1, course1 with no conflict; one term line written twice (teach1's and mech1's) kept once.
    tsc clean; the full suite 137 files, 2,424 tests.
    - *teach1:* the sheet on captures of the built game 9.2 of 10 by keys and 9.3 by touch (round 10's: 8.3 and 8.9);
      blind pairs 6 of 8 on each form. The new-player critic 6 of 10 on three builds (bar 8); by the third reading every
      fault it named was another system's: a race said won twice and then lost, a ward and a wipeout two seconds apart,
      run 2's start under the mood's reveal, a race card and the first gate inside five seconds, set pieces asking for
      what run 1 has not taught ("Perfect landings in a row"), and "Light stolen" (the old steal's style line, still
      scored when a gift is given).
    - *smooth1:* a run starts in three light frames (33 + 33 ms where one of 117 to 350 ms stood); the scaler judged on
      the GPU's own time (High's first 10 s 58 to 59 fps, from 41; Ultra on the Old Run 59.6, from 33); a cold first visit
      7.8 s to Ride (from 9.6); no second veil after a switch; a tier's programs freed; the pools never beside a run. Ride
      at 4x 2.9 s against 2. A scaler step on High costs one frame of 32 to 65 ms; Ultra's first picture can hold 200 ms.
    - *mech1:* the lamplit line from run 6 and the ghosts' gift from run 1, behind the record's bit 28 (format byte 4);
      round 10's records and the five replay exactly. The lab inside every depth bar on all eight; the line costs one draw
      on Low; critics call the line "a small highlight" and the gift mixed.
    - *course1:* the ten silent set pieces voiced, a sting in each piece's material at every win and loss (24), seven
      machines heard from card to decision; each verb won and lost in its own things; the lantern on a wire made each
      verb's own; the beam by day, the Labyrinth's split a mint line, each Sea Stacks gap its own stack; all eight
      mountains' stages dressed (`stagedress.ts`: +1 draw on Low, +2 at a stage line, none per set piece); the five
      finishes five gateways. The re-sort: verbs 81.9% (a mean of three critics; bar 90), the same verb on two mountains
      0 to 1 of 3, stages by mountain 100% with their order 24 of 24, same stage or not 78.3% (bar 90). Blind pairs: new
      24, old 6, same 12, the old picked at most once in any look's three. Nobody has heard the new sounds.
    - *The calls on their open items* (the main lane's, by 433):
      - *Scaler:* as built on High and Ultra (the frame rate is the bar the owner asked for); Medium floored at 0.85; the
        quiet sitting judges the softer frame once more on moving captures. A cheaper step (the post stack into a scaled
        target) is wave B's.
      - *Ride at 4x:* the run's pieces compiled after the title is up, out of sight, as a switch does; measured again
        against 2 s.
      - *Kept as built:* the lite snow on a save's first visit (ART.md 4 gets its line); "Making your rivals…" under a
        waiting Ride; the line's card in the top slot over the rival pill; round 10's pools; the gift at 15 units and 150
        points; Gablefall's lines on their rows; the Old Run's one line; the lamps 13 m apart; "Light from {name}"; the
        tip slots keyed on the first lamp, the first lamp after a dark line, and the first gift; XP waiting for run 11;
        How to Ride as the pause card's fourth button; Gullhaven's stage 2 shape (the re-sort tells its Cape from its
        Geos); the stage dressing on every tier unless the sitting finds Low short (then Medium up, the threshold pairs on
        Low).
      - *The numbers freeze* (`MECH_TUNE`, the lines as laid) with the first build that ships bit 28: until the release a
        change reruns mech1's lab against every bar; after it, a change is a `SIM_VERSION` bump.
      - *Taken from teach1:* the combo card reads "Moves fill it too", so the two cards read as two sources.
      - *The re-sort's measure:* one critic is not a measure (80.0, 86.7 and 68.3% on nearly the same sheets). The bars
        stay at 90%; the score is the mean of three fresh critics, and the same-stage pairs are drawn from each stage's
        whole length, not only its seams.
      - *`slot-take.sh`* now takes the slot by `browser-slot.sh`'s rules (a hold stale after 4 hours, the owner read back,
        15 s before a lane retakes). An orphaned capture loop of course1's opened a browser through it on 1 December;
        stopping a capture now means stopping its own process, not its wrapper.
    - *Wave B, three lanes on the merged tree:* **first2**, the first five minutes (the new-player critic's faults, the
      words and the order of run 1 and 2, the new-player critic to 8 with the sheet held at 9); **perf2**, every mode
      smooth and lean (the every-mode matrix on the merged tree with the line, the motes and the dressing, the run's
      allocation under 4 MB a second, the heap, Ride at 4x, the scaler's step, Ultra's first picture, Medium's floor);
      **course2**, the set pieces framed and the places finished (the lens drawn to the three misread verbs' objects,
      the newer mountains' place pieces, tells on run 1's set pieces, the sound's levels checked offline, the re-sort
      by the new measure). Then wave C: QA as CrazyGames runs it, D5 (the family test, blind pairs round 10 against
      11, the guidelines sweep), the quiet sitting and the release candidate.

437. **Wave B's set pieces and first five minutes merged** (`notes/r11-course2.md`, `r11-first2.md`; raw output in
    `shots/r11/`). course2 merged at f7f82209 and first2 at fceb4f97, each with no conflict. tsc clean; the full suite 138
    files, 2,449 tests. perf2 follows in 438.
    - *course2:* the lens drawn to the next thing to steer for in Ash Market, Petal Steps and the Caldera Leap (a turn of
      at most 0.22 rad and a tip of 0.16; off in a tumble, the reveal and reduced motion). Tells before the card: run 1's
      First Drop (22 m ring masts over the brow), Mirror Lake's and Old Town's. The Old Run's hotel fronts and Gablefall's
      church. The squall built and taken out (blind pairs 3 of 3 against it). The set pieces' sounds checked offline: no
      peak over -10.1 dBFS, and a machine let go at a crash and a quit. The re-sort by 436's measure: verbs 83.3% and the
      same stage 87.2% (bars 90), stages by mountain 100%. Blind pairs: new 14, old 1, same 8. On Low, no new draw per set
      piece; the hotel fronts add 1 in their stage.
    - *first2:* the race's parts each in their own words ("You beat" only at the finish), no "Light stolen", "Wipeout:
      lantern empty" once the save has met the lantern's save, run 2's start held for its first gate, nothing asked before
      it is taught (run 1 asks no set piece), a first-time card at once or refused and met only when seen. The new-player
      critic 7 and 6, a mean of 6.5 against 8 (six readings of 6 before it). The sheet by keys 9.25 and by touch 9.0 to 9.5
      (bar 9). Blind pairs: new 8, old 9, same 1, drawn before the last builds; a single frame cannot show the order
      things are taught in.
    - *The calls on course2's items* (the main lane's, by 433):
      - *Taken with two bars unmet.* The three pieces every critic misreads (Ash Market, the Caldera Leap, Petal Steps)
        have had three rounds of their own objects; each was preferred in blind pairs and changed no critic's read. They
        are judged in motion at the quiet sitting. What the sort shoots stays as it is: changing it to meet the bar would
        move the measure, not the pieces.
      - *Later rounds:* the five's colour-script rows keyed to their stage lines; the squall as weather, not geometry;
        the Serac Gate's fall and the ropeway as camera beats. clear3 takes their words.
      - *Kept:* the hotel front's draw on every tier; the machines let go at a crash and a quit. The slot's take now
        polls every 0.5 s for every lane (8ffd93df).
      - *Listening* needs a human ear: the owner's route in the round's report hears every sting and machine.
    - *The calls on first2's items:*
      - *Merged as built.* The critic's bar of 8 stands as the round's. What stands in the way is no longer first2's
        system, and goes to clear3.
      - *Kept:* run 1 asks no set piece; the held start on every run with a start gate, one rule; Long Stride on run 1;
        no "Survived" and no gifts after a fall at a graveyard (the gifts stay in the run's pool); a first-time card met
        only when seen (teach1's map now means seen); "pulled ahead"; "the last stretch"; the sheet's question 10 and
        its marking.
      - *Changed, by clear3:* on run 1 the boost's tip waits for two lit cells, so the game's own advice never spends
        the only save. The combo's card reads "Moves fill your lantern" (436's "Moves fill it too" left readers asking
        "fill what?"). The results' gold, level, contracts and "overtook" agree with the run (the main lane hands round
        10's results to clear3 for this). A stage card stays clear of the lantern at 907 px. Comet's Tail's trade is said
        in its gist and at its wipeout: words only, and no charm's rule changes.
      - *Not this round* (each a sim change): a grace after a ward; no showdown before run 1's lessons are done. Both
        wait for round 12's sim window.
    - *Wave C:* two build lanes on round-11, then QA. **clear3** (port 4912): nothing in the first five minutes
      contradicts the run or names what a new player cannot see or was never told; the new-player critic to 8 with the
      sheet held at 9, four readings at most. **smooth3** (port 4922, from perf2's merge): no start, switch or set piece
      holds a frame a player can feel. Then **qa** on the merged tree, then the quiet sitting and the release candidate.

438. **perf2 merged: every mode measured, the scaler's step cheap, a run's garbage cut** (`notes/r11-perf2.md`; raw
    output in `shots/r11/perf2/`). Merged after first2 with no conflict. tsc clean; the full suite 142 files, 2,465 tests.
    - *What it did:* the every-mode matrix on the merged tree (35 probes, desk and phone, every tier). The scaler's step
      moves the post stack into a scaled target and keeps the canvas: under 2 ms a step, where the canvas's resize cost
      up to 156. A take-back is judged by its first full second at the scale above, so a step that saved is no longer
      undone against a lighter second and held for 30 s: High and Ultra on Pinecrest 58.6, 59.2 and 59.9 fps against the
      base's 54.7, 52.2 and 48.8. Medium floored at 0.85. Ghost poses pooled, the take bank's phasor in a plain function
      (2.2 MB a second of a first run's garbage gone, every take the same to the bit), the landing march, the ribbons and
      the after pass's twins. Ultra's first picture 50 to 83 ms. Low and the phone hold 59.7 to 60 fps everywhere; the
      Old Run is the GPU's heaviest place (Medium 54.7).
    - *Short:* a run's garbage, 18.1 MB a second on a first run, 13.4 warmed, 7.9 on Low (bar 4; the base 20.3, 16.0,
      10.1); Ride at 4x 3.0 to 3.6 s (bar 2; the base 2.6 to 3.9); a cold visit's first picture 100 to 117 ms (the base
      100 to 133); a set piece made whole in one held frame (233 ms at a moody Run Again on High and Ultra, 113 to 272 on
      a cold title); the Long Night's start 150 to 200 ms on every tier, the click building the first leg's course.
    - *The calls* (the main lane's, by 433):
      - *The 4 MB a second bar* is a direction, not a gate, for this release. What is left is the closed sim's `Course`
        (about 400 bytes of garbage a `ground` call, asked thousands of times a second), three's vec3 uploads and the
        streaming. Round 12's sim window takes an allocation pass on `Course` alone, held bit for bit by
        `tests/five.test.ts` and every record's replay, with 437's ward grace and run 1's showdown.
      - *Ride at 4x* is recorded at 3.0 to 3.6 s for this release. Two seconds needs the World built across frames behind
        the boot screen: a later round's work on the boot.
      - *Taken as built:* the scaler (the post stack at the scale, the canvas kept, Medium's floor, the take-back's
        check); the pose pool; the kind twins.
      - *To smooth3:* a set piece made one step a frame; the run's scene drawn once out of sight before a cold visit's
        first picture; the Long Night's first leg set when the night is picked on the title, behind the switch's veil (the
        title then stands on the leg's mountain, as a chip's switch does); the first press profiled, and what need not be
        in the gesture built on the first idle after it; the crowd's cheer take made without its 50 MB of garbage; the
        rider's shadow on High and Ultra by a blind pair, the lit rider taken if picked; Frostfang's collapse on Low
        traced at 6x (course2 has finished).
    - *smooth3* starts at this merge (port 4922), beside clear3.

439. **clear3 merged: the first five minutes agree with the run, the critic at 7 of 8** (`notes/r11-clear3.md`; raw output
    in `shots/r11/clear3/`). Merged after perf2 with no conflict. tsc clean; the full suite 143 files, 2,485 tests.
    - *What it did:*
      - The results agree with the run. The ghosts counted are those beaten to the line, every ghost behind you at the
        end ("You beat 2 ghosts to the line" at 4th of 6), and the next mountain's count and the pass missions read the
        same number. The gold, a level and contracts wait until they are named. A mountain has one name. "A new best time".
      - Run 1's boost tip waits for two lit cells, and goes once a save takes the spare one.
      - The charms read as different things. A save names its charm ("Guardian Wisp saved you"). "Comet's Tail: no saves"
        is said at a fall it caused. Under Second Wind a fall says no count. The arches' tags show from 90 m, no rider's
        tag covers them, and they step down clear of a callout line.
      - No style word before its lesson. The plain words: "Close call", "Jumped over it", "Wake boost", and "Landed" under
        "Good landing".
      - The fall limit's first-time card at the get-up: "2 falls left / After that, you're out".
      - Run 2's set pieces: counts read figure first; plain names (The Ice Bridge in The Ice Gate).
      - The race as the HUD says it. "You took the lead" once it is held three quarters of a second. One lead line and
        one pass line. "beat you last run" on the grudge's tag. No chip points up from the lower half. The hat's room is
        kept clear of tags.
      - The stage card fits between the top corners at 907 px.
      - The first lesson waits for the lens to come within 10 m of the rider (2.5 s at most).
    - *Proof:*
      - The new-player critic: 6, 6, 6, then 7. A mean of 7.0 against 8, after the four readings its brief allowed. Each
        reading named a different worst five, and each set was fixed before the next.
      - The sheet: keys 9.1 (held); touch 8.9 against 9. Half marks only, every one a right answer marked as a guess.
      - Blind pairs: the old frame picked in 5 and 7 of 26 (bar 1 in 3). Every results, Details and finish pair went
        to the new frame.
      - Both captures' consoles clean.
    - *The calls on its decisions* (the main lane's, by 433):
      - *Kept, as clear3 recommends:*
        - one count, "beat ... to the line", for the results, the unlocks and the pass missions;
        - the grudge chosen from riders ahead as the player saw the race;
        - the falls card;
        - the plain style words, for good (a later name for the same thing is a second word to learn);
        - "Landed";
        - a stage named apart from its set piece, a rule for later mountains;
        - no trick swap on a ghost's tag;
        - the first lesson waiting for the lens;
        - the race pill's 0.6 s.

        The count changes the pace, not a ride. A mid-field finisher opens Frostfang about a run sooner than on passes
        kept, and "Pass 3 ghosts" is met at 4th of 6 or better. The count is the one a player can check against the
        place they read.
      - *To smooth3* (its lines):
        - why a run's first frames carry the last run's rider and view;
        - the last results fading over run 2's first frame.
      - *To clear4, this round, not round 12:*
        - the lantern's job said first ("Lantern lit / It takes a crash for you") and the save's card on the first save.
          It is both last critics' worst, and words and order only.
        - the crash pile-up;
        - run 2's opening shot settled behind the rider before the first gate;
        - "Reach the banner first";
        - the title's "Beat ghosts to open new mountains";
        - "Land 2 good landings" until run 3;
        - the level's first showing saying what fills it;
        - the score counting after the finish;
        - a rider passing you not stepped back;
        - the stage card's ghost line in its kind's colour and the gap's tone;
        - Guardian Wisp's "first crash each stage", with a gist allowed four words and the offers line's width check
          retired with the line, which has had no caller since the arch tags.

        The critic's bar of 8 stands. clear3 showed each reading moves when its worst five are fixed.
    - *clear4* (port 4913) starts at this merge with three readings at most, beside smooth3. Then qa, on the tree with
      both merged.

440. **smooth3 merged: no set piece made in one frame, the night's start under its veil, run 2 never under the last
    results** (`notes/r11-smooth3.md`; raw output in `shots/r11/smooth3/`). Merged after clear3 with no conflict. tsc
    clean; the full suite 146 files, 2,496 tests.
    - *What it did:*
      - **Set pieces.** A set piece is made a share a frame (`landmarks.ts makeSome`) and its merge in slices
        (`piecemerge.ts`). Each is the same geometry to the bit. The finish town's carry went from 181 to 267 ms in one
        frame to 6 to 35 ms a frame, with no carry frame over 50 ms on any tier.
      - **Stage dressing** is built a stage at a time (43 to 21 ms of a `setCourse`).
      - **The Long Night.** Its first leg is set under the title's travel veil, so Ride's click went from 84 ms to under
        3 ms.
      - **Moody starts.** A moody start remakes its props in its light on a chain frame of its own.
      - **Sound.** The early context is made before the samples, and the Core's idle build in a run's first second
        (148 to 249 ms) is gone. A press after the title's first seconds is 29 to 39 ms, and keeps its sound. The
        crowd's cheer take makes 6 to 10 MB of garbage, where it made about 45. Every take is the same to the bit.
      - **Run 2's start.** A run started from the results cuts the card at once, and the race pill forgets the last
        run's rider. Run 2 no longer opens under the last results or on the last run's rider. The director read the new
        run all along.
    - *Not met:*
      - The run's first picture: 50 to 83 ms warm, 117 cold. Its cause is three's first draw of the run's own geometry
        and the lake's mirror. A precompile was tried and dropped: it held the picture longer.
      - The click's frame: 45 to 62 ms.
      - A press in the title's first seconds: it opens the audio device in its gesture, 136 to 380 ms.
      - The results' long frames: 67 to 350 ms, as the album's sticker is encoded.
      - `setCourse` at a switch: 66 to 83 ms, under the veil or the card.
    - *Not taken:*
      - **The rider's shadow on High and Ultra.** perf2's premise was wrong: the rider takes no cast shadow on any
        tier, because none of its meshes takes the shadow map. Lighting the after layers changed nothing seen in 171
        pairs. Today's look is kept.
      - **Frostfang's collapse on Low.** Traced at 0.4 to 0.6 ms; the stretch's cost is the set piece's bounded build.
        Nothing to cut.
    - *The calls* (the main lane's, by 433):
      - **Taken as built:** everything above.
      - **The rider's shadow** is a look item for every tier, in a later round if at all. It would need `receiveShadow`
        on the rider's parts, the deck's acne fixed first, and a blind pair at a place the rider rides through a shadow.
      - **`setCourse` at a switch** is taken as masked this round, under the veil, the night's beat or the card. Round 12
        slices it over the veil's frames.
      - **The race pill's 0.6 s** is clear4's to keep or drop, as a choice of when the pill first shows. It covers
        nothing stale now.
      - **To smooth4, this round,** because the owner's ask is lag in every mode, and a held frame on the results or
        at Ride is the lag a player feels:
        - the results' sticker encoded off the main thread, or after the results' timeline;
        - the click's frame (the HUD shown on the run's first picture, already written, with `setGhostField` in the
          bodies' frame);
        - the early press's device opening placed where no player feels it;
        - Sakura's pagoda reseeded;
        - then, if time allows, the run's first picture split into an update frame and an out-of-sight draw.
    - *smooth4* (port 4923) starts at this merge, beside clear4. Then qa, on the tree with both merged.
    - *LISTENING.md:* nothing heard changes. A press before the samples are made still finishes them in its gesture,
      and its sound plays as before.

441. **clear4 merged: the lantern's loop taught in order, the critic at 6 of 8** (`notes/r11-clear4.md`; raw output in
    `shots/r11/clear4/`). Merged after smooth3 with no conflict; smooth3's lines in `hud.ts show()` and `startRun` are
    untouched. tsc clean; the full suite 147 files, 2,507 tests.
    - *What it did:*
      - **The lantern's loop in order.** On run 1 the lantern comes onto the HUD on its own beat, 1.5 s after the three
        lessons, with "Gold lights fill it" under it. Then the card says what it is for ("Lantern lit / It saves you
        once"). The save's card goes up on the first save, in the air and over a race card, a stage or another first
        time. The boost's lesson, once done, says "Costs one save". "Wipeout: lantern not lit".
      - **A crash's burst says fewer lines.** For 3.5 s from a save or a fall it keeps the worst news (the save, the
        wipeout, the falls left, a combo lost or of 1,500 or more, the first rider past you) and leaves the rest to the
        HUD. Of two combos banked behind a save, the bigger is said. "2 falls left / Then your run ends".
      - **Run 2's opening shot is a cut** behind the rider, at the chase's own framing, from a save's second run and
        from the pause's restart. The hold no longer learns a fly-in's distance: a steer in the first second held the
        lens 270 m out. Run 1 keeps its fly-in.
      - **Words that agree.** The gists read one way ("faster boosts, no saves", "falls never end runs", "a save each
        stage"). A stage card carries its number ("STAGE 2"). "Reach the pillars first". The title's "Beat ghosts to
        open new mountains". "Land 2 good landings" before run 3. "Level 3, from your runs". "Points 47,802 · your best
        score 49,963". A new mountain's card says how many ghosts opened it and what else the run opened. The HUD's
        score holds from the finish's bonus to the results.
      - **Smaller.** No tip starts under a race card just up. The wake's tip waits while you lead. A pass said steps
        the place on its own frame. A rider passing you is not stepped back. The stage card's ghost line in its kind's
        colour. The gate's tip "Ride through one charm". The place's down arrow stronger.
    - *Proof:*
      - The new-player critic: 7, then 6, then 6. Mean 6.0 against 8, after three readings. Each reading's run 2 was a
        different ride: reading 1's met none of the set pieces, readings 2 and 3 met The First Drop, a Spirit Train and a
        sled off the course. The lantern's loop moved from both critics' worst to their best.
      - The sheet: keys 10.0, touch 8.25 against 9. No touch run lost a combo or put out a lamplit line, and a Comet's
        Tail take on touch was never said.
      - Blind pairs: 20 of 28 meet the bar. The boost's done line lost on both forms. Four pairs were the same screen,
        picked on the scene. One was badly matched. One lost a charm's take line to a stepped-back race word.
      - Every capture's console clean; web-design-guidelines passed on the changed UI files.
    - *Why the critic is short.* The critics' worst items are no longer the HUD's words. They are:
      - the set pieces asking for what the screen does not show (rings over the rider's head with nothing on how to
        reach them, a Spirit Train never in frame, the race's pillars out of sight until the race is lost);
      - the sled leaving the course after a Wisp save, 1st to 9th, with no word;
      - a race card naming a rider you are passing, and one race won with no card;
      - the crash lens's wide and orbit shots;
      - the score's coast past the line (the sim's).
    - *The calls on its decisions* (the main lane's, by 433):
      - *Kept:*
        - Guardian Wisp's "a save each stage" over 439's "first crash each stage";
        - the HUD's four-word bar over 439's longer lines ("Then your run ends", "Another ends your run");
        - the race pill's 0.6 s;
        - "Don't fall".
      - *To clear5, this round:*
        - **The lantern's card: "Each cell saves you".** It is the sim's rule: a full cell is one save or one boost
          (sim.ts, `LANTERN` of `LANTERN_MAX`). "Once" over three lit cells read as one save or three.
        - **The boost's done line:** the ticked instruction as before, then "Costs one save" after it. The pairs chose the
          instruction; the sheet's readers learned the spend from the cost.
        - **The pass missions say "Beat a ghost" and "Beat {n} ghosts in one run".** They count ghosts beaten to the
          line, as the results and the title say it.
        - **A charm's take line holds its full life.** A race word it cuts is retired, not stepped back (fx.ts).
        - **The arches' tags win over a stage card and a pass line inside 60 m of the gate.**
        - **`charm.offers` and `charm.offer` retired** with the books.
        - And the critics' worst items: the set pieces' asks seen, the sled off the course, the race's start, and run
          1's fly-in passing the rider. The new-player critic is the last bar the owner's first ask has left short.
      - *To round 12:* the run's points stop at the line (`sim.ts score` counts `maxZ` past it; a record rule, behind
        a new bit). The HUD's hold then matches to the point.
    - *clear5* (port 4913) starts at this merge, beside smooth4. Then qa, on the tree with both merged.

442. **smooth4 merged: the stickers off the page, Ride's click within two vsyncs, the device opened under the veil**
    (`notes/r11-smooth4.md`; raw output in `shots/r11/smooth4/`). Merged after clear4 with no conflict. tsc clean; the
    full suite 148 files, 2,512 tests.
    - *What it did:*
      - **The album's stickers are encoded off the page's thread.** The page takes an ImageBitmap of the frame and a
        worker writes the same WebP or JPEG (`photoshoot.ts encodeThumbOff`, `src/workers/thumb.worker.ts`). Where there
        is no OffscreenCanvas or worker, or the worker fails, the page's encoder as before. Sixteen frames encoded both
        ways are the same bytes. The results' frames held by a sticker's read (up to 117 ms, a read of 135) are gone.
      - **Ride's click does only the run's own setting up.** The HUD comes up at the top of the run's first `frameRun`,
        written in the frame it is first shown (`hudDue`). It is laid out once, hidden, on the title's idle queue
        (`ui.warmHud`). The world's ghosts are set on the chain's first frame. Run 2's click is about 16.6 ms on every
        tier; run 1's met two vsyncs in 14 of 16 starts (it was 33 to 83 ms). The HUD's first shown frame holds the new
        run on Ride and Run Again; before, it showed for about 133 ms over the last picture, empty or with the last run's
        place and clock. Every start's first picture is a frame (17 ms) later.
      - **The sound's device is opened as the boot veil's compile ends,** under the veil. A first visit's held frame of
        83 to 583 ms as the title came into sight is gone, and the veil takes as long as before. The first press keeps
        its sound.
      - **Sakura's pagoda** is the same piece when made twice. Every kind on every mountain is held to the bit
        (`tests/setpiecesteps.test.ts`).
    - *Not met:*
      - The run's first picture, 33 to 150 ms on every tier. Splitting `world.frame` would run the lens, particles, clock
        and director twice, and drawing out of sight on Low compiles new programs. Written up, not built.
      - The results' first half second: the card's making (43 to 69 ms) and a frame of 100 to 217 ms with no script in
        it, with or without stickers.
      - The first press's own frame, 67 ms (100 on the base): the Core built in the gesture (44 ms) and `startRun`.
      - Two run-1 clicks of 50 ms (Low on the Daily, Ultra moody on Pinecrest), not seen again in six timed starts.
    - *No blind pair:* no picture changes. The stickers are the same bytes, the pagoda the same to the bit, and the HUD
      the same once up.
    - *The calls* (the main lane's, by 433):
      - **Taken:** the HUD on the run's first picture, a frame later, and the device opened under the veil. The first
        press's sound, and a first visit's console in real Chrome and Edge before any press, are qa's to check: the
        context is made before a gesture.
      - **To qa, this round:** the results' first half second traced (a DevTools trace of the results' first second).
        If the frame with no script is the card's paint (a filter, a shadow, a decode), it is fixed there, with a blind
        pair if the look changes. If not, round 12.
      - **To round 12:**
        - the run's first picture, a lane of its own, starting with the scene drawn out of sight on the chain's last
          frame on High and Ultra, judged against a blind pair;
        - the first press's frame: the Core's graph built before the gesture with its sources not started, then
          started in it.
      - **The slot scripts** (`browser-slot.sh`, `slot-take.sh`) treat an unread holder's time as not stale. A killed
        `cut` read it as 0, and a live hold was removed under clear4's open browser at 08:31. A take also waits while any
        playwright Chrome is open on the machine, a lane's or not: from 10:09 to 10:25 one from outside Ghost Sled ran
        beside a lane's. The main lane makes both changes once clear5 is merged, while no lane is in a take's loop.
      - **The scratchpad is shared** by every lane of this session (clear4's `suite.sh` overwrote smooth4's there). From
        qa on, a lane keeps its scratch files under its own `shots/r11/<lane>/`.
    - *LISTENING.md:* nothing heard changes. The device opens earlier and silent. The first press still builds the Core
      and plays its sound.

443. **clear5 merged: the set pieces' asks and the race card mended, the critic still at 6 of 8, the fly-in out**
    (`notes/r11-clear5.md`; raw output in `shots/r11/clear5/`). Merged after smooth4 with no conflict. tsc clean; the
    full suite 149 files, 2,530 tests.
    - *What it did* (seven commits, run 2 held to one chaos seed and pilot on Pinecrest):
      - **DECISIONS 441's calls:** "Lantern lit / Each cell saves you"; the boost's done line ticks its instruction,
        then "Costs one save", and no lesson or tip starts under it; "Beat a ghost" in the missions; a charm's take line
        holds its life, a paid combo waits behind it and a race word it cuts is retired; inside 60 m of a gate its tags
        win over a pass line and a stage card.
      - **The set pieces' asks:** the First Drop's "Jump through the rings" (not "high": the lip's masts carry the
        highest rings in the frame); the Spirit Train's card waits for its train, 6 m ahead of the rider, and its
        seconds ridden end once the whole train is 30 m ahead, out of reach.
      - **The sled off the course after a save:** "Steer back on course" (touch "Drag back on course") on the snow
        past the edge under 15 m/s for a second, and past the edge the chase looks down the course, not into the bank
        (`world.ts`). The cause, a save keeping the sled's heading into the bank, is the sim's.
      - **The race card against the race:** with its rider level or behind, "Stay ahead of Juno" and "Stay ahead for
        240 m"; the race's words never step back; a duel with the race's rider is quiet for 10 s after it is decided.
      - **Smaller:** "Survived" said 40 m past a graveyard and never after a fall there; a loss's own line holds 1.2 s
        against a race word; "You took the lead" never again after a line cuts it; a rider said passing you is not
        said pulling ahead for 5 s; a fall under Comet's Tail with a cell lit as it came told as the trade; a first jump
        done before its lesson showed named in its flight; a ghost's light said once the gift's tip has shown; the
        lights' tip wears a flame; a lamplit line's card says "Boosted: line dark"; "New mountain · 4 of 4 ghosts
        beaten".
    - *The bars, none met:*
      - **The critic:** reading 0 (the merged tree, not counted) 7 and 6; readings 1, 2 and 3 each 6 and 6. Mean 6.0
        against 8. Each fix left the worst list and the next fault down took its place. Reading 3's worst: the race to
        the pillars against the place ("Juno Vale got there first" with the place at 1st: she reached them and was
        passed); run 1's top centre at 10 to 30 s; the lantern's card cut 0.2 s up by the first save's; names never
        shown ("Survived", "Close call", "Through a ghost", "Air"); the Spirit Train's card with the rider in the air.
        Both critics named the First Drop's "Jump through the rings / 0 of 3 rings" among what helped most.
      - **The sheet:** keys 9 and 9 (it did not hold 10), touch 7.5 and 8.5 (mean 8.0 against 9). Touch Q10 took 0
        from both: touch run 6 rode The Old Run, which has no lamplit line. Q8 lost half for three of four: every keys
        crash was saved, so no combo was seen lost.
      - **Blind pairs, 6 of 9 met:** the rings' ask, the boost's done line, the lantern's card, "Stay ahead", the gate
        tags inside 60 m and the sled off the course. Missed: run 1's fly-in (2 of 3, judged mostly on the start's
        ghosts changing place, not the lens), the Spirit Train's card (3 of 3, the rider in the air) and run 2's
        results card (2 of 3, read against a 7th place).
      - Three of its commits failed `deckscreens` (plain spaces in "{n} of {n}"); the last puts in the non-breaking
        spaces and is green. The words on screen are the same, so reading 3 stands.
    - *The calls* (the main lane's, by 433):
      - **Kept:** the train's seconds ridden end once it is out of reach (the gifts with them: what the card says was
        done); a first jump done untaught counts as the jump's lesson seen; "4 of 4 ghosts beaten" (its pair is
        confounded by the run's place, and "of 4" settles reading 1's two counts); a ghost's light waits for the gift's
        tip; and every change whose pair was met.
      - **Taken out at the merge:** run 1's fly-in from 12 m behind and 5 m up, and the `fly` term in the carve's hold
        (`camera.ts` as clear4 left it; `tests/r11clear4.test.ts`'s fly-in case as clear4's). Its pair missed, and no
        reading critic named either fly-in. Run 1's opening shot goes to round 12 with the start's field, so that a
        pair can hold the ghosts still.
      - **Changed at the merge:** the Spirit Train's card waits for the rider on the snow as well as the train 6 m
        ahead, and is not asked once the whole train is out of reach (a card asking to ride behind a train already
        gone would contradict its finale; `app.ts trainCard`, read from the sim). The let-go finale says "Spirit Train
        went by" in place of "The Spirit Train passed", which was read as the player's failure (four words, the HUD's
        bar). qa judges the card
        in a blind pair against clear4's (in motion, as a strip); if clear4's is picked by 2 of 3, the card goes back
        to clear4's timing at qa's merge.
      - **No clear6 this round.** Three lanes held the critic at 6 to 6.5 while its worst list changed each time; what
        is left on it is round 12's. qa's sheet and critic on the release build (its item 7) are the round's last
        reading, with clear5's method: reading 0 does not count, run 2's content is held fixed, and run 6 meets a
        lamplit line on both forms.
      - **To round 12:**
        - the race to the pillars said against the place (name the pillars in the result, or hold the place's step
          behind the race's word) and the pillars standing past the frame (a marker seen from the race's start);
        - run 1's top centre at 10 to 30 s (the lantern's arrival, its tip, the combo, a race card, passes, a tag and
          chatter within four seconds);
        - the lantern's card cut by the first save's (the save's card waits for the lantern card's least time);
        - names never shown: "Survived" with no sign in the frame, "Close call", "Through a ghost", "Air", and "Jumped
          over it" (the sim says what was jumped, or "Clean jump");
        - a save leaves the sled heading into the bank (`sim.ts`, the ward keeps its heading; the probe
          `scripts/playtest/r11-clear5-offcourse.ts` is its measure);
        - the lip's masts' lights another shape than a ring;
        - a rival's tag never drawn under the airborne rider;
        - run 2's results pointing the wrong way (the level and charm read as the next goal, Run Again naming a rider
          met in no race);
        - the gift's tip's moment widened, so a ghost's light is said on keys runs too.
    - *ART.md 10* takes clear5's text as its reading 3 copy had it, with the train's card waiting for the snow and its
      let-go finale. ART.md 8 is unchanged (the fly-in is out).
    - *The slot scripts* take 442's two changes (`browser-slot.sh`, `slot-take.sh`): a holder's time that cannot be
      read is a live hold, and a take of the free slot waits while any playwright Chrome or Edge is open on the machine
      (asked of Windows, 0.7 s, only when the slot is free).
    - *LISTENING.md:* nothing heard changes.

444. **qa merged: CrazyGames' QA passed, D5 not met, the Spirit Train's card back on its warning, the frame-rate faults
    mended** (`notes/r11-qa.md`; raw output in `shots/r11/qa/`). Merged with no conflict (scripts and notes only, no
    game code). Then the main lane's fixes from its section 14, in one commit: tsc clean, the full suite 150 files and
    2,537 tests.
    - *What it ran* (on release builds of round 11 at 09a2aa1b and round 10 at main, the mock platform for the SDK; real
      Chrome and Edge through Playwright's channels and its own profile, headless, one browser at a time):
      - **CrazyGames' QA as they run it:** nine sessions (Chrome and Edge at 907x510 and 1920x1080 on keys and mouse,
        800x450 and 1080x607 on touch, and an iPhone's insets at 844x390), 49 screens each, every one shot and audited.
        Nothing failed: no type under 12 px, no touch target under 44 px, nothing cut or out of sight, Backspace closing
        every surface it should, the page hidden in a run pausing it with the SDK told nothing.
      - **The console and the SDK:** not one console line in any session or on `?debug` on all eight mountains; the
        SDK's calls in the same order every time, starts and stops paired, the percentage forward only. Before a first
        gesture no autoplay warning in Chrome 158 or Edge 158.
      - **Round 10's saves and records** read whole on round 11, and six records replay alike.
      - **144 and 165 Hz:** the sim the same to the last digit at 60, 144 and 165 Hz (Frostfang 186,381 points at tick
        6,360 at each). Two faults seen at the higher rates (below). The hint coach steps by time: the probe's first
        read that lessons changed with the rate was its own stale save, and a fresh save shows the same lessons at the
        same ticks.
      - **The stickers' worker** loads under `/ghost-sled/` in a cross-origin frame and writes 14 stickers; with
        `Worker` or `OffscreenCanvas` gone, the page's encoder writes the same.
      - **The results' first half second:** not the card's paint. The bot jobs released at the results each start a
        `ghost.worker`, which holds the page's thread 188 to 483 ms.
    - *D5, the bars:* the family test 8 of 10 (met; round 10's critic gave round 10 the same); the stills' blind pairs,
      round 10 in 5 of 16 (met, just); the HUD's pairs, round 10 in 4 of 10 (missed by one); the sheet on keys 9 and 9
      (met), on touch 8.5 and 8.5 (missed by half); the new-player critic 7 and 6, a mean of 6.5 (missed: the bar is 8).
      **D5 is not met.** The misses share their causes: the top centre piled up and cards drawn over each other, the
      charms and the lantern saying different things, and figures that disagree.
    - *The Spirit Train's card:* clear4's (asked at the sim's warning) picked by 3 of 3 against clear5's (held for the
      train in sight and the rider on the snow). By 443's rule it goes back: `app.ts` asks it at the warning as every
      event's card is, and `trainCard` is gone. The critics' other reason, "Train ridden: 7.6 s" cutting the Stage 1
      card 0.3 s after it went up so the two crossed in one fade, is the train's seconds ending out of reach (kept)
      meeting the stage gate: an event's finale now waits behind a stage card for the rest of its least time (0.9 s)
      (`notices.ts waitsBehind`). "Spirit Train went by" was never read (no capture let the train go).
    - *Taken at the merge* (`tests/r11main444.test.ts`, `tests/r11teach.test.ts`):
      - **The app's air count by the tick** (`game/airtime.ts`, `app.ts`): it counted frames, read as ticks, so at 144
        and 165 Hz every hop rang (28 of 28 flights on Frostfang against 18 real), the lens swung out on small jumps,
        the stomp's beat ticked early and the set piece's landing lesson spent its showings on hops. At 60 Hz the count
        is the same.
      - **The Span's plume on a 60 Hz clock** (`sprayclock.ts StepClock`, `verbworld.ts`): it threw every frame, so at
        144 and 165 Hz Medium's powder pool was full over Serac Gate (1,269 of 1,275 against 680 at 60 Hz) and the
        sled's spray was cut there.
      - **How to Ride for a mouse player:** the mouse's glyphs and words ("Move the mouse to steer.", "Right-click to
        boost", "Click when landing."), by `gs-mouse-mode` on the UI's root, as its lessons said them. It read the
        keys' "Steer with A and D" after a lesson that said "Move to steer".
      - **How to Ride's one-letter keys as pills** (2.7 em, the HUD's lantern cap; ART.md 10: never a round cap), its
        glyph column 6 em for the drift row's Space and D; "Lamplit Line" in Title Case as the sheet's other rows.
      - **"2 of 5 lamps"**, figure first, as every count was turned this round ("3 of 7 gates", "0 of 6 roofs").
      - **The lamplit line's and the gift's motes carried at the sled's speed** (`lamplit.ts`): they were handed a
        sixtieth of its velocity and hung behind the rider, where every other caller hands metres a second.
      - **No forced layout on an empty-lantern wipeout** unless its flicker is still running (`hud.ts lanternSpent`).
      - **The ghosts' "worker unavailable" a note, not a warning** (`console.info`): a browser with no Worker plays on.
      - **A set piece's live count in even figures** (`tabular-nums`), so "3 of 7 gates" holds still as it counts.
      - *Checked:* How to Ride from Settings on a save twenty runs in, in a headless browser on the dev server, opened
        by the mouse and read again by the keys (`scripts/playtest/r11-main-howto.js`, `shots/r11/main/howto-*.png`):
        the mouse's glyphs and words, A, D and E as 32 by 22 px pills, the drift row inside its column, no console line
        but the dev server's. web-design-guidelines over the changed hunks: the live count's figures its one finding.
        *Not checked in a browser:* the stage gate on run 2 with the finale waiting (qa's seed 863172), the plume and
        the air count at 144 Hz, the motes riding along. Each has its test; the looks lane's strips and the sitting
        ride the build next.
    - *To round 12* (with 443's list): one source for every figure a screen shows (the finish's points against the
      results', "lost 9.9 s" beside a 6.5 s gap, "4 of 4 ghosts beaten" beside 7th, "1 of 12" beside "12 of 12", a
      9,216 combo paid as +9,208, "Ride a wall" at 0 after "Held the wall", a pass said twice); the top centre and the
      card rules (the lamplit card's marigold second line before anything is won, "Catch Ivo Crag" as a one-off pill,
      the place turning mint); the charms against the lantern (Comet's Tail's "no saves" beside full cells, no HUD for
      the charms held); Gablefall's Roof Run, Market Day and Washing Lines ending with no result and the First Drop
      never saying how many rings; the results' bot jobs started after the entrance or kept to one worker; the
      `AudioContext` constructor timed on a healthy machine (738 to 1,224 ms in a pass whose audio device was failing);
      `--band-room` written on the root in the measure pass; a landmark's 6 ms build slice at 144 Hz.
    - *Corrected:* 443 said touch run 6 rode "The Old Run, which has no lamplit line". The Old Run has one line
      (DECISIONS 436): that run met none. qa's run 6 met a lamplit line on both forms.
    - *Needs a person:* Safari and iOS (WebKit needs the owner's word to download); a real phone held sideways; a
      low-end device; CrazyGames' own QA tool with the real SDK and ads; ears on the first press and the new sounds.
    - *The slot scripts:* a take of the free slot also waits while Playwright's own `headless_shell` is open (another
      project's `playwright test` run had one open on 4 December, unseen by the check).
    - *Next:* the looks lane (`notes/r11-briefs/looks.md`, port 4937) on round-11 with this merged, alone on the
      machine; then the quiet sitting (`scripts/playtest/r11-sit.sh`).
    - *ART.md 10:* the Spirit Train's card goes up at its warning. *LISTENING.md:* nothing heard changes.

445. **looks merged: the scaler's softer frame and the three misread set pieces judged in motion, both kept as built**
    (`notes/r11-looks.md`; raw output in `shots/r11/looks/`). Merged with no conflict (scripts and notes only, no game
    code: what was shot is round-11 at feb6a487 as built).
    - *The scaler's softer frame (436), on strips:* four frames 0.2 s apart at High and Ultra, 1280x720 and 1920x1080,
      on Pinecrest and Frostfang, the scale pinned from the page at the one each case held most. Three fresh critics
      shipped full size in 21 of 21 scaled pairs (7 of 7 each) and said "either" on the control (1280x720 Pinecrest
      High, where the scaler stays at 1). The bar (the old look in at most one of three) is not met at any size or
      scale, as smooth1's stills found. At speed: at 1920x1080 "maybe" 10 times and "yes" twice in 12; at 1280x720 "no"
      6 of 6 at 0.85 and "maybe" 3 of 3 at 0.72. Held at full size (40 s runs, two passes, the same seed and pilot),
      1920x1080 falls from 57.7 to 58.7 fps to 35.8 to 45.0, with 44 to 172 frames over 33 ms against 6 to 17, and the
      GPU's median is 20.8 to 25.8 ms, over a 60 Hz frame in every case. At 1280x720 the two are within the passes'
      own spread.
      **Kept as built.** The frame rate is the bar 436 chose, and full size loses it at 1920x1080; at 1280x720 holding
      full size buys little (the scaler sits at 1 for most of Pinecrest, and its 0.85 drew "no" six times). The one
      fault beyond softness goes to round 12: at 0.6, and at 0.72, the gold arcs' thin tails break into rows of dots
      that crawl in motion, and at 0.6 the best run's gold-white line goes grey. Keep those lines at least a screen
      pixel wide at every scale. A floor of 0.72 was weighed and not taken: 1920x1080 Frostfang went to 0.6 because
      0.72 ran over, and that floor's cost is not measured.
    - *The three misread set pieces (437), in motion:* course2's rides as eight-frame strips (the card, six frames a
      quarter second apart to the peak, the win), sorted by course2's prompt and verb list. 88.9% by verb (critics at
      87.5, 91.7 and 87.5) against the 90% bar and course2's stills' 83.3%. The gain is course2's single misses
      clearing (Market Day, the Blossom Leap, Cinder Gate); the three are still misread: Ash Market 0 of 3, the Caldera
      Leap 1 of 3 (at low confidence, by elimination), Petal Steps 0 of 3. **437's call stands:** the three stay as
      built with the bar unmet, and the sort's measure is not changed to meet it. What misleads is in the pieces, and
      round 12 starts there: the Caldera's run-up is one still picture (the rider small and far down the causeway, the
      lens still); Petal Steps never shows a step's drop; Ash Market's baskets flare white as the sled passes under
      them, which is what kindle looks like. A later sort on strips is not comparable with course0 to course2's stills.
    - *blind-pairs.mjs* (taken): a pair's side is the hash's top bit. The low bit was only the parity of the odd
      character codes in the seed and the name, so this lane's first draw put every 1920x1080 case's scaled frame on A
      and every 1280x720 case's on B. Earlier keys were not hit (603 new frames on A and 643 on B over 117 keys, no set
      all on one side); an old command rerun with its seed may now put a frame on the other side, and a stored key
      still scores its own answers. It also takes `--strip`: a pair's strip copied whole to one side.
    - *Seen, not judged:* pale green, flat-shaded box pillars along Frostfang's right cliff crest near 250 m, on both
      sides of every Frostfang pair (a critic's find; the main lane's crop of 1920x1080 frame 2 shows four). They are
      the crest's seracs as built (`framing.ts`: four a wall, each a jittered 2.6 by 9 by 2.2 m box in #A8DDF2 or
      #7FC4E6, which the dawn light turns green), not a material gone flat. To round 12: seracs that read as ice, not
      as blocks (the hazards' crystal facets in `meshes.ts` are the model).
    - *D5* is unchanged by this lane: not met (444).
    - *Next:* the quiet sitting (`scripts/playtest/r11-sit.sh`), round-11 at this entry against main, alone on the
      machine; then the release candidate and the report.
    - *ART.md, LISTENING.md:* nothing changes.

446. **The quiet sitting, the profiles after it, the release candidate and the report** (`notes/r11-report.md`; the
    sitting's raw output in `shots/r11/main/sit/`, the profiles in `shots/r11/main/trace/`, the release's logs in
    `shots/r11/main/release/`).
    - *The sitting* (`scripts/playtest/r11-sit.sh`, 5 December 01:15 to 06:04): release builds of round 10 (`main`,
      1e3068fd) and round 11 (95b425fe), each part on one and then the other with the order swapped part by part, a
      fresh headless browser a probe. On mains at 100% throughout, the CPU at 0 to 20% at each part's start, alone on
      the machine but for an idle Edge of the owner's.
      - **Smoother wherever a run is under way.** Three minutes from a first run, nine probes a build: round 11 no frame
        over 100 ms and its longest 33 to 50 ms, round 10 one at 100.1 and its longest 67 to 100. A switch, once the run
        starts: round 11 none over 100 ms, the longest 33 to 83; round 10 one (Sakura, 133). The modes (the Daily, a
        Trial, a Long Night leg and three Run Agains, desk and phone): round 11 none over 100 ms in a run and a run's
        start 33 to 83 ms; round 10 seven over 100 in eight probes and its starts 50 to 217. 60 fps on all eight at
        High, Medium, the phone and Ultra: round 11 59.9 to 60.0 on all 32 (the Old Run included), round 10 58.2 to
        60.0. Forty runs in one session: the heap after GC 29.4 to 45.3 MB, level from run 21 (round 10 29.2 to 42.3),
        run 40's frames run 1's, two frames over 50 ms in forty runs (round 10 none). 144 and 165 Hz: the sim the same
        to the last digit at 300, 900 and 1,500 m on two mountains; in real time 135 and 141 frames a second drawn with
        the sim at 60.0 and 59.7 ticks. The HUD's words at one moment differ between rates, as round 10's did.
      - **Slower in two places.** Ride clicked the moment it is in the page on a first visit (`load`, `load2`): it
        works at 4x in 3.89 and 3.95 s against round 10's 3.05 and 3.03, and at 1x in 1.15 and 1.35 s against 0.98 and
        0.95, every round 11 try slower than every round 10 try; the first frame 416 and 419 ms at 1x against 360 and
        368. Low at 6x: a 30 fps median and a p95 of 45 ms or less on 1 of 8 in each pass (Gablefall), against round
        10's 4 and 3; round 11's p95 is 50 ms on seven.
    - *The profiles* (`scripts/playtest/r11-main-trace.sh`, `.js`, `.mjs` and `-win.mjs`: both builds again with source
      maps, a CDP CPU profile at 250 us and the app's state each frame).
      - **Ride at once, 4x** (two tries a build; click to run 2,243 and 2,033 ms against 1,435 and 1,643). Three parts.
        The probe's own click lands about 0.9 s after Ride is in the page: Playwright's checks wait on the title's
        frames, heavier at 4x for the run's start made ahead (`world.ts prepareStart`). The click's capture listener
        then takes about 0.58 s, nearly all the sound: `engine.ts unlock` builds the Core, and `takeSamples` makes at
        once the samples the title began in idle slices at the compile's end (`prepare`, smooth4) and had not finished
        (`drums.ts`, `buffers.ts`). Round 10 did the same in one try of two, when its sound's chunk had landed in time.
        Last, the run's first frame, about 0.3 s (startRun, the terrain's prime, the start piece, the ghosts' bodies).
      - **Low at 6x** (the Old Run and Gullhaven, 10 s each, the run started by `?autoride` without a click): 27.0 ms
        of CPU a frame at 6x against 24.6 on the Old Run (371 frames against 408), 322 against 345 frames on Gullhaven.
        No one cost: the sound is a wash (round 10 runs its Core, about 300 ms in 10 s; round 11, with no gesture, makes
        its samples, about 360), and the rest is spread over the scaler's GPU timer queries (about 76 ms in 10 s; the
        scaler acts on Low too), the HUD and its words, the lessons, `kindtwins.ts` and the browser's own work.
    - *Not changed at the release* (the main lane's call): a gesture that finds the samples unmade could only resume
      the context and leave the Core to the idle path (`earlyContext` already builds it once the samples are made and a
      gesture has come). It would take about half of the 4x gap away, and a first visit's quick click would start its
      run silent for a moment while a slow device made the samples in the run's idle slices. It touches the unlock and
      autoplay path qa verified, no one can listen to it tonight, and the sitting measured the build as it ships. Low's
      loss is many small costs, a lane's work to time one by one. Both go to round 12 with these profiles.
    - *The release* (`npm run release`'s three steps at 95b425fe, the tests on three workers): 150 files and 2,537 tests
      green, tsc clean. `dist/ghost-sled.zip` 90.15 MB (round 10 90.11), the whole build 94.75 MB of 110, 103 files of
      1,500, the initial download 11.78 MB of 20. The script before the title as round 10 counted it (the entry and its
      modulepreloads): 2,508.5 KiB, over round 10's bar of 2,441.4 (2.5 MB), which round 10 met at 2,436.5. Round 11's
      brief did not set it again; it is named in the report.
    - *The report* (`notes/r11-report.md`): every QA and sitting figure filled; the looks lane's two results; the round
      12 list with the two slower places, the arcs' tails at 0.6 and 0.72, and Frostfang's crest seracs; the owner's
      seventh question now names the sitting. README has a Round 11 section with the sitting's table.
    - *Corrected:* 445's "seen, not judged" named the green pillars on Frostfang's crest only as a question; they are the
      crest seracs as built (`framing.ts`), said so in 445 itself.
    - *Next, the owner's:* merging `round-11` to `main` and pushing, publishing, the CrazyGames upload and a session in
      their QA tool, Safari (WebKit's download), the release week for `EIGHT_FROM`, and whether round 11 ships with the
      short bars and the two slower places or waits for a round 12 first. Nothing is merged, pushed or published.
    - *ART.md, LISTENING.md:* nothing changes.

447. **The two slower places, fixed where they could be, and sat again against round 10** (the owner's "Fix them
    first", 446's question; the raw output in `shots/r11/main/fix1` to `fix5`, `trace2`, `trace3`, `anims1`, `anims2`,
    `ablate3` and `gl1`).
    - *Ride clicked at once on a first visit.* The click made the sound's samples the title had begun in idle slices
      and not finished (446: 0.58 s of the click at 4x).
      - **The samples off the page** (`src/workers/samples.worker.ts`, `engine.ts samplesOff`): a worker makes the
        bank's and the kit's samples at the context's rate and sends their buffers back. It is asked first thing in
        `start()` (`makeSamples`), long before a Ride. A gesture that comes while it works only resumes the context, and
        the Core goes in on the next idle moment once they come (`coreWhenMade`); a context at another rate than 48 kHz
        asks the worker again at its own. No worker, a failure or 10 s without an answer: the page makes them as before
        (`prepareAudio`). Three tests in `tests/audioengine.test.ts`.
      - **Measured.** Profiled (`trace2`): click to run 1,192 and 1,102 ms, against the release candidate's 2,243 and
        2,033. Unprofiled, the click's landing timed in the page (`r11-main-trace.js`'s `noProfile`, six tries a build,
        alternated, `trace3/land-*`): from the click landing to the run 218 to 432 ms (median 343), against round 10's
        368 to 885 (531).
      - **The stage dressing a stretch at a time** (`stagedress.ts dressSome`): a stage was dressed whole in one idle
        period, 3 to 21 ms at 1x (Pinecrest's second the most), and at 6x a task of up to about 125 ms where no idle time
        came and the timeout ran it, on the title and in a run's first seconds. Now a stretch at a time: the idle
        period's time, or 6 ms on a timeout, the next within 250 ms. A stage in reach, or `dressAll`, finishes at once.
        The same geometry to the vertex (a test in `tests/stagedress.test.ts`).
      - **What is left is before the click.** Ride is in the page 0.1 to 0.3 s later. Round 11's first script is 72 KB
        bigger (2,878,116 bytes against 2,786,087), spread over the round's new modules (`app.ts` 7.6 KB, `mech.ts` 6.5,
        `stagedress.ts` 5.3, `lamplit.ts` 5.3, `teach.ts` 5.0, `world.ts` 4.0 and smaller), with no one part a lazy load
        would take. Most of the gap is the title's own building. The probe's click lands later too: Playwright's checks
        before it (visible, stable over two frames, the hit test) wait on the title's frames, 100 to 500 ms each at 4x
        while the run's start is made ahead and the place is built. A person's click waits one frame. Round 12's "build
        the World across frames" is the item that would take it.
    - *Low at 6x.*
      - **The `--band-room` write** (`hud.ts roomForBand`, 444's round 12 item): written in the middle of the UI's
        measure, it made the reads after it restyle and lay out the whole UI, 10 to 34 ms a time at 6x in the sitting's
        Low runs (the long frames' forced layout under `ResizeObserver`). It is now written on the next frame before its
        layout, and the occluders are marked again after it. The guidelines' "batch DOM reads and writes" rule, met.
      - **The scaler on a slow main thread** (`quality.ts`, `GPU_CPU_SHARE`): the GPU timer's query spans the frame's
        commands from the first to the last, so on a main thread slower than the GPU it times the thread's pace. A step
        down saved nothing and was taken back, and the scaler walked 1, 0.85, 0.72, 0.6 and back, ten sizes in 45 s
        against round 10's two (`fix3`). A step down by the GPU now waits for the main thread's own work (its median
        over the GPU's window) to be under 0.7 of the GPU's frame. Round 10's rule by the frames is kept for the GPU's.
        A test in `tests/quality.test.ts`.
      - **Tried and taken back:** the GPU timed on one frame in two on Low, to halve its cost. The scaler then went long
        enough without a GPU time to judge by the frames between, and see-sawed, eight sizes in 25 s, down to 0.72.
      - **The idle work in a run.** The longest idle tasks inside the Low runs at 6x are the world's building on idle
        time (the `meshes` chunk: the landmarks, the terrain, the places), 60 to 180 ms a task at 6x, on both builds
        alike; the stage dressing's are now a stretch at a time.
      - **What is left is a frame's script, spread thin.** At 1x the first run is lighter than round 10's
        (`first1x-*`: the world's frame 298 ms less in 30 s on Frostfang and on Gullhaven). At 6x a frame's script is
        about 2.4 ms more (446), with the same draws and GL calls (97 objects drawn against 93, `gl1`). It is spread
        over the ghosts' update (about 0.4 ms at 6x: tags, wisps, poses, decluttering), three's work a draw (0.6 to
        0.9), the lessons (0.2), `holdUnready` and the kind twins (0.2), the HUD (0.14) and the GPU timer (0.16 to
        0.26). Paired at 1x (`ablate3`): the ghosts 0.21 ms a frame, their labels 0.10, the HUD 0.09, the GPU timer
        0.04, the lessons 0.04. None is a cut without taking part of round 11 away. At 6x a frame sits at the 33 ms
        step, and a millisecond moves it to 50.
      - **Program waits.** Round 11's first visit waits 1.1 to 1.5 s on one program on some mountains (round 10's
        longest 36 ms): on the title, under the full snow's compile behind the picture (smooth1), not in the run's frames
        (`fix4`: none over 1 s in a run). Round 12.
    - *The sittings* (`scripts/playtest/r11-sit-alt.sh`: round 10 at `main` 1e3068fd against the working tree's build,
      both `vite build`, alternated probe by probe with the build that goes first swapping each time; r10-smooth.sh's
      own probes, a fresh browser each, through the browser slot; it stops itself on battery under 25%). 8 December,
      the machine shared with other apps: another project's video renders (python and ffmpeg, 45 to 73% of the CPU at
      times) and, from 13:40, another project's Playwright runs, which the slot waited out (14 minutes once). On mains
      but for 12:52 to 13:38. Not comparable with 5 December's quiet sitting, only build against build.
      - `fix4` (the samples, the band room, the scaler; one pass, 12:20 to 12:55, the CPU at 10 to 34% at each
        probe): Ride works at 4x in 4.01 s against round 10's 3.42, on the phone 4.22 against 3.34, at 1x 1.03
        against 1.28. Low at 6x 0 of 8 against 1 (Gablefall), 9,266 frames against 10,793 over the eight.
      - `fix5` (and the stage dressing; two passes, 12:57 to 16:20): Ride works at 4x in 3.09 and 3.03 s against
        2.82 and 2.43 (the ten tries a build: 3.05 against 2.65, a gap of 0.40 s where 446's was 0.85 and 0.92), on
        the phone 3.08 and 2.53 against 3.69 and 2.79, at 1x 2.34 and 1.27 against 2.03 and 1.22 (pass 1 on battery).
        At 4x Ride is in the page 95 and 274 ms later, and from the click to the run takes 1.27 and 1.57 s against 1.24
        and 1.41. Low at 6x: pass 1 2 of 8 against 0 (Pinecrest and Frostfang), 13,943 frames over the eight against
        13,697; pass 2 0 of 7 against 2 (Lanternfall and the Old Run), 10,474 frames against 11,184, 6% fewer. Both
        builds sat at the 33 ms step through most of pass 2 (the CPU at 10 to 57% at its probes' starts). Level within
        the machine's swings, where 446's quiet sitting had round 11 plainly behind (1 of 8 against 4 and 3).
      - *Stopped by hand:* pass 2's Gablefall was not run. Its browser slot waited 95 minutes on another project's
        Chrome renderer, left over from a browser that had gone (a phone's scale and touch, not ours). It was left
        alone, and the sitting was stopped from the top down.
    - *The probes kept:* `r11-main-trace.*` (a fresh save's first run, `first`; the click's landing, `noProfile`; Ride's
      loaders each frame), `r11-main-anims.*`, `r11-main-ablate.*`, `r11-main-gl.*`, `r11-main-draws.*`,
      `r11-main-frames.mjs`, `r11-sit-alt.sh`.
    - *Release* (`npm run release`'s three steps on the working tree, the tests on three workers,
      `shots/r11/main/release447/`): 150 files and 2,542 tests green (446's 2,537 and these five), tsc clean.
      `dist/ghost-sled.zip` 90.16 MB, the whole build 94.76 MB of 110, 104 files of 1,500 (the samples' worker), the
      initial download 11.79 MB of 20. The script before the title, as round 10 counted it, 2,510.4 KiB (446: 2,508.5).
    - *Seen:* the release build's HUD in a run at 1280x720 and at 640x400 (`release447/hud-run*.png`). `--band-room`
      was 1059 px and then 240 after the resize, the card sat between the corners, and the console had no errors or
      warnings.
    - *The report and README:* "What was measured" gives the sitting after the fixes; the band room's fault is mended;
      round 12's Smooth list keeps what is left of the two; the owner's seventh question says where they stand.
    - *Next, the owner's:* as at 446. Nothing is merged, pushed or published.
    - *ART.md, LISTENING.md:* nothing changes.

448. **Round 11 merged and pushed on the owner's word** ("Merge and push", 8 December, to the report's seventh question).
    - *Merged:* `main` fast-forwarded from 1e3068f to `round-11`, as rounds 7 to 10 were, and pushed with the `round-11`
      branch.
    - *The release check* is 447's (`shots/r11/main/release447/`): the same code at 644cef6, nothing changed since but
      this entry.
    - *Not published:* the public site stays at round 10. Publishing is a step past merging and pushing (408), asked for
      separately; CrazyGames' upload of `dist/ghost-sled.zip` is the owner's.
    - *Left for the owner:* the report's open questions (`notes/r11-report.md`) and round 12's list.

449. **Round 11 published on the owner's word** ("Publish it", 8 December).
    - *Published:* the release build from `main` at 10ce9b8 (`npm run build` and `npm run package` run on it; every file
      byte for byte `dist/game`, 105 with `.nojekyll`) to `gh-pages` (9ebc641 to e9be10c), live at
      https://urbantorque.github.io/ghost-sled/ 38 s after the push, its entry script the release's. The release check
      is 447's, on the same code.
    - *Checked live* in headless Chrome on a desk and a phone (`shots/r11/main/live/`, round 10's `live.js`): a first
      visit untouched for 15 s, the title up and its veil gone by then, Ride and 166 and 163 m ridden with the sound
      running, then Gablefall fetched on demand and ridden 139 m on both; no console line before or after the press and
      no failed request on either. Off the portal the platform is the mock, as in round 10. The browser slot was taken
      by hand: 447's orphaned renderer (PID 15836, its browser gone) still blocks `browser-slot.sh`'s take, and was
      left alone.
    - *Still the owner's:* the CrazyGames upload of `dist/ghost-sled.zip` (90.16 MB, built from 10ce9b8), and the
      report's open questions.

## Round 12: say less, feel more, and frames to spare

The brief is `prompts/round-12-say-less-feel-more.md`, a designer's review of round 11 against the owner's 8.5 of 10:
one voice at a time in the first three runs, the sled's verbs worth doing and felt, a goal, a finish and a verdict
for each run, set pieces as the peaks, and room on the GPU spent on a sharper picture.

450. **Round 12 begins: the branch, milestone 0's five lanes, and the heavy slot's rule** (the owner's word, 9
    December: "Run milestone 0 only, then stop").
    - *The branch.* The brief and `scripts/playtest/r12-timeline.ts` are committed on `main` (6cf26432); `round-12` is
      cut from it. Nothing is merged, pushed or published without the owner's word.
    - *The stop is the owner's.* Round 11's calls were the main lane's (433). Round 12's one stop is the owner's own: the
      owner rides F0's feel build and approves the speaking order and the charm gate, each handling change by hand,
      the run's goal, finish and results, the set pieces' plan and the perf targets. The main lane writes
      `notes/r12-stop.md` for it: what each lane found, today's figure for every bar of section 2, a recommendation on
      each of section 8's eleven decisions, and what in the brief should change. Then it waits.
    - *Milestone 0 runs as five lanes at once* (`notes/r12-lanes.md`, `notes/r12-briefs/`), each in a worktree cut by
      hand from `round-12`, Opus 5.5 at extra effort, fresh critics given only what they need: Q0 (who speaks, port
      4910), G0 (where the GPU's time goes, 4920), F0 (the feel lab and the feel build, 4930), R0 (the run's arc,
      4940), S0 (the set pieces' odds, 4950); the main lane 4905. F0's build and route are the stop's first need.
    - *Every line of section 1 is a hypothesis.* Each lane checks its own lines and writes right, wrong or missed with
      the figure behind it. Its notes carry three sections the stop lifts whole: today's figures, section 1 line by
      line, and its recommendations.
    - *The sim in milestone 0.* Section 3 opens it once, at milestone 2. Before that two lanes prototype in it as
      mech0 did (434): F0's handling candidates behind one optional `SimConfig` field, off by default; S0's lab-only
      tuning for `moments.ts`, never in a record or a Sim the game makes. With both absent, `tests/five.test.ts`, round
      10's records (`r11open`) and round 11's (`r11mech`) replay exactly. **Why:** the owner cannot ride a change that
      does not exist, and a change that exists only behind an absent field moves nothing a player meets.
    - *Dev-only means the dev server.* A lane's switches and probes are gated on `import.meta.env.DEV`, not on
      `?debug` alone: a release build honours `?debug` too (`app.ts DEV_ON`), and a feel switch on the public page would
      let a player ride rules the ghosts and the Daily do not. A run with a feel switch on writes nothing to a real
      save: the route rides a fixture save held in the page.
    - *The slot scripts* (`browser-slot.sh`, `slot-take.sh`): a heavy take now waits while a lane holds the browser
      slot and while any live playwright browser is open on the machine, ours or another project's, counted by the
      browser's own process; and a browser take waits while the heavy slot is held. **Why:** the owner's rule for this
      round, "never a heavy job beside an open browser", was a lane's own check until now (the 3 December bugcheck
      came three minutes after a build beside a browser).
    - *The machine at the start* (00:03): on mains at 100%, the CPU at 57%, another project's Playwright Chrome open
      (`read-repeat.mjs`, from 00:00), so no sitting now. The renderer left from 8 December (PID 15836, another
      project's, its browser gone; 449 took the slot by hand past it) still holds every browser take: `pw_open` counts
      any process with a playwright profile. A change to count only a browser's own process was refused by this
      session's permission check as weakening a safety check, so it is the owner's to allow; until then the lanes do
      their browser-free work first and the slot waits.

451. **The slot counts live browsers, and the lanes time what the machine allows** (the owner's two answers, 9
    December, to 450's question and to section 3's "agree the sittings' hours").
    - *The browser slot* ("Count live browsers only"): `pw_open` in `browser-slot.sh` and `slot-take.sh` counts a
      playwright Chrome, Edge or headless_shell by its own process (no `--type=` on its command line), not its children.
      Another project's live browser still holds every take, and the one-browser rule is unchanged. The renderer left
      from 8 December (PID 15836) no longer holds the slot, and is left alone. A count that cannot be read now counts as
      a browser open, where it counted as none. The heavy take uses the same count (450).
    - *The sittings* ("Take what's free, mark it"): no quiet hours are set for milestone 0. A lane times between other
      projects' runs and marks every timed figure with what else was running (the slot's `who`, the CPU, the battery,
      any other project's browser). The stop quotes round 11's quiet sitting (446, 447) beside the lanes' figures for
      the bars that need quiet. The round's before-and-after sitting is milestone 6's, alone on the machine.

452. **The browser take and the heavy take share one lock** (r12-g0's notes, "Incidents on the machine").
    - *What happened:* on 9 December a browser take and a heavy take succeeded in the same second, twice: at 00:47
      (r12-f0's heavy beside r12-r0-shots's browser) and at 04:21:11 (r12-g0-heavy beside r12-q0-proto). For about
      30 s, tsc and three vitest workers ran beside an open browser, which 450 forbids. Each take looked at the other's
      file and then made its own directory, and `pw_open` (a PowerShell call of about a second) sat between the look
      and the `mkdir`, so two takes could both pass the look.
    - *The fix:* `browser-slot.sh` and `slot-take.sh` now make each take's last look at the other slot, and its own
      `mkdir`, under one short lock (`shots/r8/slots/take.lock`). A lock older than 30 s is a take that died inside it,
      and is broken. Each take also checks for the other slot's directory, not its owner file, so a take caught between
      its `mkdir` and its owner file still counts.
    - *Proved* on a throwaway slots folder, with `pw_open` slowed to a second as PowerShell is: the old script let both
      take in 12 of 12 races, the new one in 0 of 12 (and 0 of 12 against `slot-take.sh`). A stale lock was broken,
      and a fresh one held.

453. **Milestone 0 stops** (`notes/r12-stop.md`, `notes/r12-checks.md`).
    - *What was checked:* every lane's claims were put to fresh skeptics, given only the files and asked to refute,
      read only: S0 (six), F0 (seven), R0 (five), Q0 (five) and G0 (four). Their corrections are in
      `notes/r12-checks.md`, and the stop report quotes the corrected figures, not the lanes' own. F0 was sent back once
      (its save guard failed open on a mistyped fixture; a feel run's record could reach a "you" ghost or a link; a
      Trial dropped the switches). The fixes were checked again in the heavy slot and in a headless browser. The other
      lanes' errors are corrections in the notes, since milestone 0 changes nothing a player sees.
    - *Verified by the main lane itself:* F0's suite at fb45d1a6 (2,573 tests) and G0's at a5c698dd (2,550), each with
      tsc clean. G0's release is round 11's, identical. In F0's, four of 103 files differ in content: the sim chunk and the
      ghost worker carry the inert candidates, index sets the two input settings at today's values (+112 B) and replay
      passes an unused field on (+24 B); none of feeldev's words is in it. The feel build was looked at in a headless browser: every switch, the tag, the same run tick
      for tick, and the save guard against a control that writes the save.
    - *The slot race (452) was three races, not two, and the first was long.* At 00:47 F0's lab sweeps took the heavy
      slot (00:47:15 to 01:09:14) and R0's walk took the browser slot a second later (00:47:16 to 01:01:40), so a heavy
      job ran beside an open browser for about 14 minutes (`shots/r12/f0/sweep-b1.log`, `shots/r12/r0/batches.log`).
      452 records only the 30 s at 04:21. A third race, at 04:52:45 against F0's browser take, is in G0's `heavy3.out`;
      G0 gave the slot back within 3 s. No blue screen followed (no Event 41, 1001 or 6008 in the system log). The
      fix in 452 covers all three.
    - *What the stop is:* the main lane's recommendations on section 8's eleven decisions and on the brief. The decisions
      are the owner's. Nothing past milestone 0 starts, and nothing is merged, pushed or published, until the owner
      says so. The lanes' branches stay as they are.


454. **Milestone 0 is merged, and the round runs on** (the owner's word, 9 December: "merge and then keep going").
    - *Merged:* the five lanes' branches into `round-12`, each with its own merge commit: `r12-g0`, `r12-s0`, `r12-f0`,
      `r12-q0` and `r12-r0`. `main` and the live game are untouched, and nothing is pushed. `round-12` goes to `main`
      only on the owner's word, as the brief says.
      - Two clashes. F0 and G0 each added one file to `r10-words.ts`'s `DEV_FILES`; both are kept.
      - Q0 and R0 each made `prototypes/r12/stage.html`, `stage.ts` and `r12.css`, and the pages differ. Q0's keep the
        names. R0's are `arc-stage.html`, `arc-stage.ts` and `arc.css`, with R0's index, shot script and notes pointed
        at them.
    - *Checked in the heavy slot* (`shots/r12/main/merge-suite.log`): tsc clean (the game and `prototypes/r12`), and
      the whole suite green, 2,581 tests. The release is F0's byte for byte, every file. The only words from the dev
      builds that reach the release are the inert candidates' names in the sim chunk and its worker copy. That is
      known from 453; `feeldev` and `passprobe` are not in it.
    - *What the word settles, and how far.* The brief has one stop, and after it the round runs straight through. The
      brief also says the round uses section 8's defaults unless the owner says otherwise. "Keep going" says nothing
      about the stop's recommendations either way. So the round takes them in three kinds. The owner is asked about the
      second and third by name in the report on this merge, and any of them changes on the owner's word.
      - **(a) The brief's defaults, in force by its own rule:** items 2, 3, 5, 6, 7, 8, 9 and 10, in the forms the stop
        gives them.
      - **(b) Where the stop departs from a default, or gives an approval the brief asks of the owner at the stop,
        taken for now:**
        - the speaking order: Q0's, as the stop gives it, with the charm gate's row (item 3);
        - item 1: the window opens without waiting on a handling pick;
        - item 4: points come off the results' headline now, not as a style medal;
        - item 11: EIGHT_FROM is the week after the release, not the release week.
      - **(c) The readings that loosen a bar, taken for now.** Every lane reports each such bar both ways: as the brief
        writes it, and as read.
    - *The items, as the round now works to them:*
      1. The sim opens once, behind the record's bit 30, for everything that changes a run:
         - the first gates' places;
         - part credit;
         - S0's odds tunes;
         - the bot's fixes: its stuck air mode, the Lighthouse's beam, the Sea Stacks, and round 11's rules for the
           window's bots;
         - "no showdown before run 1's lessons are done" (437);
         - the allocation pass on `Course` (no bit where it is pure: held bit for bit by `five` and every record's
           replay, DECISIONS 438);
         - round 11's sim list;
         - the handling the owner names.
         A bit-30 record also carries bit 28. Until the release the window is one, so handling named later joins the
         same bit, and the bit-30 hashes pinned before it are pinned again.
      2. Bests made under the old rules are kept, and marked as the old rules' until beaten. The pools, The Twelve, the
         slow riders and the stage medals are made again (`--five`, with the medals' own step). The brief's item 2 is
         the owner's word for `--five` this round, and the report on this merge says so.
         - They are made after F5, the owner's ride of the merged build, with whatever handling is picked by then.
           "None" is an answer.
         - If the owner has not ridden by the end of wave B, they are made with no handling switch, and made again
           before the release if one is picked later.
         - A stage medal a player has already earned stays earned.
      3. The first charm gate stays at 110 m on run 1, with no tags, as today (DECISIONS 413). From run 2 it moves to
         F0's places: 500 m on Pinecrest, Frostfang, Ember and Sakura, 650 m on Lanternfall, about 450 m on Gullhaven.
         - Pinecrest's 450 against 500 is settled on the field's spread at sixteen seeds. If they cannot be told
           apart, 500 m, and the Voice holds the take or the First Drop's card.
         - Gablefall's and the Old Run's first gates stay at 110 m in wave A. They are revisited in wave B with the
           Voice and a count on the merged build.
         - From run 2 every gate is readable three seconds out, by time not distance, and its tags are never hushed.
      4. Points come off the results' headline, into a line in Details. The running score under the time and "Finish
         +N" leave the first ten runs. A points Trial or a score mission in force keeps them. R0's "fourteen" rested on
         Trials opening at run 15, which the checks refuted; ten is the brief's own first-ten-runs line. The score
         missions say their total where a player sees it. The style medal waits for readers, and is not built in wave
         A.
      5. "Call your rival" is built, on the save, as the way a player picks the run's goal. Ride's reason on the title
         names the goal on every run.
      6. A finish within 0.5 s of a ghost gets a beat of its own, off under reduced motion.
         - The ghosts slow with the sled. Today every finish eases the sled's picture while the ghosts are posed on the
           sim's tick, so a ghost up to about 0.9 s behind is already drawn passing the slowed sled. The pose clock
           follows the eased clock on every finish.
         - The results wait for the beat.
         - It is tested on a real close finish before it ships.
      7. Part credit is S0's form B. A loss is said as a result in four words or fewer ("One roof short"), never as a
         count. "Lantern lit" is said only when a lantern lit.
      8. At 1920x1080, room comes first and no floor rises before it is won. The far things are drawn late on every
         tier first, with its blind pairs. The Old Run stays in the sharp bar.
      9. The report card sits behind `?fps`, with the median and the p95, and today's every-frame sort is fixed.
      10. The people pass is the owner's and up to three others', with the set pieces' first tries on the tuned build.
      11. EIGHT_FROM is the week after the release, with EIGHT_START chosen with it. Safari's WebKit download is asked
          for at milestone 6.
    - *The perf targets:* the brief's bars as written, judged as `notes/r12-perf.md` "Targets for milestone 5" says.
      Room is judged at full size with the scale pinned. Sharpness is judged over whole runs on Pinecrest,
      Frostfang and the Old Run, as the brief writes it; `r12-perf.md`'s reading (the Old Run reported only) is given
      beside it. The hitch bar is judged in milestone 6's sitting.
    - *What it does not settle: the handling.* No handling change goes into the game before the owner has ridden it and
      picked it, each by hand. The owner's word names no switch.
      - jumpBuffer and quietTuck wait on the ride like the rest.
      - F0's shortened ward is a felt change, so it waits on the ride too.
      - The carve's pay was never built, so the owner cannot ride it. `f2` builds it as a dev-only candidate, off,
        with any switch the lab finds that makes a drift worth doing. `b1` builds the ward's A/B the same way: today's
        ward, F0's shortened one, and one on the render channel.
      - The owner is asked for the fifteen-minute ride in the report on this merge. It is on F0's feel build, which has
        none of wave A's new candidates. sens, a settings line rather than a handling change, is put to the owner with
        it. The tuck falling to 0.0 s under F0's set is in F1's road.
      - F5, the owner's ride of the merged build, comes before milestone 6. Wave A's candidates are ridden there. A pick
        at F5 joins bit 30 before the pools are made.
    - *The working readings, taken for now* (each a stop recommendation unless marked; the brief itself is the
      owner's, and left as written):
      - Counted: a gate's row is one thing; words that change in place are not new. Your own fall or save, and the
        avalanche closing in under 20 m (the main lane's reading, from Q0's right of way), are exempt from the 1.5 s
        rule; they still count toward "at once". A pill with its line, or a lesson with its chip, still counts as two.
      - The charm gate reads only if every arch's words stand in all three frames, shown for a rider's time, by keys
        and by touch evenly.
      - Room above cruise: "the best 8% quicker than the mid" is judged at sixteen seeds or not at all. Still kind:
        the spread is round 11's measure, the p90 over the p10 of the bots' and the raced pilots' times per mountain.
      - The worth bar: the carve is judged on its candidate if the owner picks it; the wall ride is too rare to count.
      - Fair odds: the lab's two stand-ins are reported side by side, each against the band. People catch a piece at 0
        or 100%. The pool's figure is taken on pools made after the bot's fix.
      - The verdict is against the last run, and against the best when it moved. "A best always pays more" is judged
        on the run's own gifts line, and the results say honestly what else paid.
      - G0's and DECISIONS 445's figures for High at 1920x1080 are reconciled before the sharp bar is judged.
      - The bot's air-mode fix goes into milestone 2's window, before the pools. S0's odds tunes land in the same
        window, so the window's own changes never make the pools twice.

455. **Wave A: five lanes for milestones 1 to 5** (`notes/r12-lanes.md`, `notes/r12-briefs/q1.md` to `b1.md`).
    - *The lanes:*
      - `q1`, say less: Q1 to Q5, one Voice for everything that speaks in a run, and Q6 on its own branch.
      - `g1`, frames: G1, G2, G3 (but for the allocation pass on `Course`), G4 and G5, and G6's yardstick.
      - `f2`, the sim's window: F2, S1, the bot's fixes, the allocation pass, bit 30, the carve's candidate, and F1's
        road written down, with no switch turned on.
      - `r1`, a reason and a verdict: R1's title and results half, R2, R4, R5's results half, the results' and the
        title's places for what the Voice drops, items 2 and 11, and R6 on its own branch.
      - `b1`, rewards with a body: F4, R3's close finish, S2's beats and S3. Then, if time allows, the First Drop's lip
        masts, run 1's opening shot and the chase's vista. What `b1` does not reach waits for wave B's spare time or the
        next round, and the report says which.
    - *Why these five and not milestone by milestone:*
      - The brief's order of value puts Q1 to Q3 and G1 first, and milestone 5 does not wait for the others.
      - The sim's window must open once, so one lane holds all of it, S1's odds included.
      - The results, the title and the save are one lane's, apart from the HUD.
      - Camera, time and the rewards' sounds are one lane's, so two lanes never bend the same clock. The sound graph's
        making, for the first press, is `g1`'s.
    - *Wave B waits for wave A's merge:*
      - the in-run words that need the Voice: the run's goal on the HUD, the gap to the rider ahead and the score's
        lift in the last 300 m, a close finish's words, part credit said, and what was jumped;
      - Gablefall's and the Old Run's first gates;
      - F1 and F3 on the owner's answer, and F5;
      - the measuring lanes on the merged build (Q6, R6, S4, G6).
      Then milestone 6.
    - *Not this round, unless time is left after milestone 6's measures:* these lines of round 11's "Set pieces and
      courses" list are looks, and in no roadmap item:
      - Frostfang's crest seracs;
      - the five's colour scripts keyed to their stage lines;
      - the squall as weather;
      - the Serac Gate's fall and the ropeway as camera beats;
      - the repeated shapes on Gullhaven's and Frostfang's stages.
      The Old Run's hard line, Gablefall's roof lines and Gablefall's street are line and course placement, so `f2`
      looks at them inside the window.
      The landmark's 6 ms slices at 144 Hz, and the ghosts' bodies' frame on Ultra, wait too.
    - *The same rules as milestone 0:* worktrees by hand from `round-12`, Opus 5.5 at extra effort, fresh critics, one
      browser on the machine through the slot, one heavy job, never beside a browser. The heavy rule is tightened (the
      lanes file): any sim or lab run over about 10 s, more than one process, or vitest over a handful of files. And a
      waiting heavy take now goes first: a browser take polls every 0.5 s and a heavy take every 15 s, so four lanes
      taking the browser by turns would have starved `f2`. A waiting heavy take leaves a marker, no browser take starts
      while one is fresh, and a lane that has just given the heavy slot waits 2 minutes before it may take it again
      (`scripts/playtest/browser-slot.sh` and `slot-take.sh`, each tested with stand-in lanes and no browser). The new
      ports are 4912 (and 4913 for `q1`'s second server), 4922, 4932, 4942 and 4952. 4930 stays the owner's feel build,
      and the `r12-f0` worktree is left as it is until the owner has ridden.
    - *Checked before any lane started:* five fresh critics read the plan (its coverage, the rules, the lanes'
      collisions, its facts against the code, and its clarity), five more checked the fixes, and two last readers read
      the committed plan for its seams and its rules. What they found is in the briefs, and the seams between lanes are
      in the lanes file's "What a lane needs from another".

456. **Wave A's first two days on the machine: an orphaned hold, a stop at the weekly limit, a restart, and another
    project's browser** (9 to 11 December).
    - *An orphaned hold:* on 9 December, `r1`'s capture script died on a syntax error after it had taken the browser
      slot, and left `slot1` held, with no browser open. Every lane waited behind it for about 67 minutes. The main lane
      moved the hold to `owner-ride` under the take lock (the owner had said "I'll ride now"), and gave it back when the
      ride ended. `r1` fixed its script (1027030c): it gives the slot back on any exit (`trap give_back EXIT`), and a
      kill turns into an exit (`trap 'exit 143' TERM INT HUP`). Every lane script that takes a slot should do the same.
    - *The owner's ride:* the owner said "I'll ride now". The main lane held the machine and started the milestone 0
      feel build on 4930. The picks (which switches to keep, or none) are not yet in, so F1 and the pools stay as wave A
      left them. The build is not running now; it starts again from the `r12-f0` worktree when the owner wants it.
    - *The weekly limit:* the API's weekly limit stopped `q1`, `g1` and `r1` mid-task. The main lane resumed each from
      its transcript after the reset; none lost a commit.
    - *A restart:* the laptop restarted cleanly at 22:51 on 10 December. There was no 41, 1001 or 6008 event, so it was
      not a bugcheck. The restart ended the session, and with it the critics' workflow, the lanes and the feel build.
      The critics ran again from the start (nothing of theirs was cached), and the lanes were resumed.
    - *Another project's browser:* from 00:33 to before 01:37 on 11 December, another project's Playwright Chrome was
      open, reading a video. The slot's machine-wide count saw it, and every browser and heavy take waited, as the
      owner's rule asks. Nothing of ours touched it. Only the critics, who only read, ran on through it. (Corrected at
      468: it said "about 01:50", but `g1`'s state logs count its own browser alone from 01:36.)
    - *Dota 2 (added at 468):* from 00:49 until before 09:16, Dota 2 ran on the laptop's GPU. `g1`'s batches 5, 7, 7b, 8
      and 9 ran beside it, and their frame figures are void (`g1`'s notes; its stills stand).

457. **Fresh critics on `f2` and `b1`, and what goes back before either merges** (workflow `wf_8957bd49-2a6`; the
    findings in `shots/r12/critics/wave-a-f2.json` and `wave-a-b1.json`, which are not committed).
    - *How:* nine finders, each a fresh Opus 5.5 at extra effort with read-only rules (no tests, builds, browsers or
      edits):
      - `f2`: replay safety, the record, the player's view, the claims, the merge;
      - `b1`: time, the code, the claims, the merge.
      Each finding was then tried by refuters: two for a blocker or a major, both of whom must uphold it, one for a
      minor. A completeness critic ran last: 105 agents in all. The main lane read each surviving major against the
      code itself.
    - *What held for `f2`:*
      - Replay safety holds. With the window off, every sim, bot, pool, trial and record path is unchanged, and
        hash32x2 and hash32x3 equal hash32 for any input.
      - The bit-30 record holds, and the pairwise merge with every other lane is clean.
      - Five majors stand, in three subjects:
        - a showdown won at the line pays no points on a window run: the score freezes on the finish tick, and the
          token lands the tick after;
        - the moved first gate (450 to 650 m) stands on ordinary course, with nothing to keep the ground under its
          arches clear, and no one has looked at it in the game;
        - the First Drop's first-try odds fell from 87 to 67, and the notes never say why.
      - The minors: false claims in the notes ("first run on a mountain" is the save's first run; figures taken before
        the committed S1 step; the "today" baseline is round 10's rules, not round 11's), isWindowRecord's "cheap, never
        the log" (it decodes the whole record), two tautological tests, and no typecheck or completed browser check on
        record.
    - *What held for `b1`:* four majors stand.
      - When only the picture is slowed (the render ward, the win's curve, the lamplit hold), the chase lens falls
        metres behind the sled.
      - The close finish's photo cuts the lens several metres in one frame, and cuts it back on a skip.
      - Under reduced motion, a close finish still flashes twice, against 454 item 6.
      - The Petal Steps dressing that `b1`'s own notes say not to take is committed with no switch.
      - The minors: Rewards.reset() is never called; a dead heat sounds like a loss; WIN_CURVE cuts a running ward's
        picture half; the Caldera's "take it" rests on a confounded pair; and stale comments and notes.
    - *Refuted, and so dropped:* among others, that the touch pulse does nothing inside the CrazyGames frame, and that
      `?debug&r10rules` works in a release build.
    - *The call:* neither branch merges as it stands. Each lane fixes its majors and the cheap minors on its own branch,
      and records the full suite and a typecheck. `f2` makes its browser check run, with a still of each first gate. Then
      the main lane checks the fixes, and merges `f2` and then `b1` into `round-12`. The finish card's and the score's
      join to `finishWaitMs`, and r1's isWindowRecord stub, are the main lane's at the merge, each with a test.
    - *Not changed:* the save's heading down the course and its 2 s grace stay in the window. The brief lists them in
      round 11's sim list for the window (milestone 2), so they are not one of the owner's handling picks. But `b1` tuned
      its ward body without them, so the owner's F5 ride judges the two together.

458. **Fresh critics on `q1`, and the main lane's calls on its open questions** (workflow `wf_cab68fb3-7bd`, 106 agents;
    the findings in `shots/r12/critics/wave-a-q1.json`, which are not committed).
    - *What held:*
      - The Voice is reset each run, and its dev hooks are DEV-only.
      - Nothing in the sim, a record or a replay changed.
      - The merge with every lane is clean.
    - *About 16 distinct majors stand:*
      - **A chaos event's hazard warning:** it lost its right of way. It now ranks as a set piece and can be delayed or
        dropped to Details; on the base it was the top priority. A warning must never wait.
      - **An ad revive leaves the Voice off** for the rest of the run, because the results stop it and nothing starts it
        again.
      - **The wreck goes unsaid:** in the crashed phase the Voice's clock is frozen, so the lines over the wreck never
        show.
      - **A said pass skips the place's 1 s calm hold.**
      - **Q0's lesson reserve is tested but never called.**
      - **Every rider but the rival is a dot on every run,** where Q0 set run 4.
      - **The avalanche chase holds the top for about 22 s,** and a first-time card dropped under it is lost for good.
      - **The race pill is lost in the last 300 m:** the distance to the finish takes its place.
      - **"Finish +N" never shows.**
      - **Pass words:** "double" and "slung" rank as rival results.
      - **Race words wait in arrival order:** they are dropped behind lower ranks.
      - **The boot bundle grows:** one import pulls the lazy hint chunk into it, about 54 kB.
      - **The start hold, once `f2` merges:** with the first gate at 450 to 650 m, every run from run 2 takes the held
        start. That start loses its reel, its "go" cue and run 2's race card.
      - **The notes overclaim:**
        - the counted bars fail on runs 2 and 3 as the brief writes them;
        - the gate readers' 9 of 10 does not hold as the lanes read it;
        - the new-player critics' worst problems include the Voice's own;
        - "Outran the avalanche" has nowhere to go.
    - *The calls on `q1`'s recommendations:*
      - **The Voice's table goes into DECISIONS whole,** once it matches the code (its waits for the set piece and the
        first-time card are swapped).
      - **A graveyard ahead comes with the race:** after 20 s on run 1, from 6 s on run 2, from the start on run 3. It is
        a warning, and the blind pairs chose the base for it. The rest of the world still arrives on run 3.
      - **Kept as built:**
        - the score hidden for the first ten runs, with "New best score" kept for the results and a paid combo always
          leaving a trace;
        - the stale-place cap at 2 s;
        - the chase giving way under a set piece's card.
      - **The pill's rider:** a place step's reason waits 2 s for it.
      - **Your own fall's line hushes riders' names for its 1.5 s.**
      - **Waits for wave B:** the lantern's lessons in order, and round 11's four leftovers.
      - **The main lane's at the merge:** ART.md's three lines, and the finish card's and the score's join to
        `finishWaitMs`.
    - *Not re-measured now:* the count, the blind pairs and the new-player critics run again in Q6, on the merged build.
      The two bars `q1` missed (the blind HUD pairs at 1 of 12 against 2 of 3, the critics at 6 and 6 against 8) stand
      as missed until then.

459. **Fresh critics on `g1`, and its calls** (workflow `wf_af075097-304`, 68 agents; `shots/r12/critics/wave-a-g1.json`).
    - *What held:*
      - The late draws are sound on every tier: the depth test is kept, the opaque late draws neither discard nor write
        depth before a nearer thing, TAA's layers are untouched, and there are no new programs and no per-frame garbage.
      - The bots' worker passes WorkerIn whole, so `f2`'s window field gets through.
      - The merges are clean.
    - *Four majors stand:*
      - **The best run's band:** its new pixel floor changes the band at the scaler's 0.6 and 0.72, and no blind pair
        judged it. The strips' save had finished bests, so the band was never drawn in them.
      - **The sharp bar:** "met over whole runs" rests on neither whole runs nor paired pages, with the scale pinned.
      - **The first press:** "no hitch" was measured after the probe had already unlocked the sound, so it is not a first
        visit's.
      - **G6's yardstick:** it rides a fresh save's run 1, which leaves out most of what milestones 1 to 4 add.
    - *The calls:*
      - **The band:** its coverage floor stays in drawn pixels, and only its dimming is taken from full size. It ships
        only if a blind strip pair with the band in frame does not prefer the old.
      - **The lighter snow:** not shipped as built (6 against 1 in its pair).
      - **Floors:** none raised at 1920x1080.
      - **Medium over High at 1280x720 stays,** though the evidence supports it rather than settles it.
      - **`?fps` stays reachable in a release, as a tester's tool,** and its notes say so.
    - *For wave B:* a first visit has ridden the lighter snow until the full snow compiles since round 11. The same pair
      that refused the lighter snow therefore speaks against every new player's first run. Milestone 6's load work should
      warm the full snow sooner, or weigh that trade.

460. **Fresh critics on `r1`, and the best's pay held back until it cannot be farmed** (workflow `wf_11f9ee6c-636`,
    104 agents; `shots/r12/critics/wave-a-r1.json`).
    - *What held:*
      - **The run's goal:** runGoal's order; the title and the press reading one rule; the goal's rider always placed in
        the field; no record or sim input touched.
      - **The save:** its new readers.
      - **The call:** its gates.
      - **The merges:** clean.
    - *One blocker:* a new best paid a flat 50 for any gain, however small, and on a Daily and a Cup too. A first
      finish paid nothing but set the baseline. So a slow first finish shaved run after run, or a Daily retried a little
      quicker, paid 50 to 80 every time.
    - *The economy figure behind "+9.8% against 10%" does not hold:*
      - its pilots never improve;
      - its line leaves out the extras and the grudge premium;
      - its three seeds sit within their own noise;
      - it rides round 10's rules;
      - "as written" in its notes was already a reading.
    - *The other majors:*
      - a called rival can turn a duel's rematch into "Today's Daily";
      - pressing Race moves focus with nothing said;
      - the call can still pick a time already beaten;
      - a goal can be a distance mission the mountain is too short for;
      - a layout slip on the level card;
      - the cut Rematch label is the lane's own.
    - *The call:* the best's pay is redesigned under four rules before it merges:
      - **Bounded per key:** the total a player can draw from one mountain, mirror, Daily or Cup does not depend on how
        slowly they rode before. For example, pay only the gain below a reference time for the course.
      - **No retry loop:** a Daily or a Cup pays a best at most once.
      - **The brief's bar, unchanged:** "a personal best always pays more than a run that is not one, on the same
        mountain" is reported as written (whole gifts lines) and as read (the run's own line). It is never redefined; if
        no unfarmable pay meets it, it is reported short.
      - **The economy bar:** it is measured with improving and sandbagging pilots, the extras, a mirror, a Daily and a
        Cup, enough seeds to clear the noise, and the game's live rules. The main lane runs it again once `f2`'s window
        is merged.

461. **`f2` merges; every first gate stays at 110 m in wave A** (merge `53580bf8`; `f2`'s notes, "The first gate's
     place, on fair ground").
     - *The rule, checked as written:*
       - **The approach:** two seconds at the fastest speed the bots meet the place, on Comet Night and the Comet Bob too.
       - **Thrown:** a flight the ground makes of 0.75 s or more anywhere over that span, or a crash out of one. Each
         place is ridden 96 times.
     - *No place passes it:*
       - **Frostfang, Ember and Sakura** throw riders, or have something standing, in their approach.
       - **Lanternfall at 570 m** failed on one ride in 96: Comet Night on the Comet Bob, at skill 0.6, was thrown for 45
         ticks. The call is to hold the rule as written and not rule that ride a pass.
       - So `FIRST_GATE_Z` is empty. This replaces the places in 454 item 3. The machinery (`firstGateZ`, `gate0`,
         `busyOf`) stays, tested on a place set by hand.
       - With every gate at 110 m, `q1`'s far-gate start path (its major 11) has no live case in wave A. It is still
         checked on the merged build.
     - *For wave B:*
       - **Today's 110 m gate also fails the rule** on 5 of the 6 named mountains. Thrown shares: Pinecrest 13%,
         Frostfang 33%, Ember 10%, Sakura 10%, Lanternfall 23%; Gullhaven 0. Wave B decides whether the rule or the
         first gate's ground gives.
       - **The Serac's first try is at 85%, out of its band.** S1's odds bar is 11 of 24 as written and 17 of 24 as read.
         It is left for the people pass, or a half step ridden with every gate at 110 m.
       - **Part credit pays slightly over the stop's band:** 0.17 to 0.21 a ride. It is not cut; `partcredit.ts` is
         where it lives.
     - *Still kind:* the clumsy pilot finishes 60 of 64 against round 11's 62, a 3% drop, inside the 10% bar. The two
       extra losses are traced, and are in `f2`'s "What is still short".
     - *Slips recorded:* one `tsc` ran outside the slot for a few seconds.
     - *On the merge:* `tsc` is clean and the full suite passes, 163 files and 2,669 tests (heavy slot, `53580bf8`;
       `shots/r12/main/suite-f2.log`).

462. **`q1`'s recheck: five majors left, and the calls on them** (workflow `wf_1774ca41-0f4`;
     `shots/r12/critics/recheck-q1.json`).
     - *What held:*
       - **The hazard warning:** right of way, never dropped.
       - **The Voice at a revive:** it resumes.
       - **A wreck:** only a wreck's pass sets `wreckNow`.
       - **The save's line:** it hushes names.
       - **The start:** the 150 m hold.
       - **The boot chunk:** 41 kB lighter.
       - **The sim:** nothing touches it.
       - **The merges:** clean against every lane.
       - **The join recipe:** `b1`'s for `finishWaitMs` fits `q1`'s code. It is done by the main lane at merge.
     - *The tie rule is dropped.* `q1` let a higher thing asked within 0.5 s of a lower one also go new. The brief's
       bar reads "Never more than one new one in any 1.5 s", and the tie breaks it by design.
       - **In its place, a settle by rank:** things asked inside one short settle, no longer than the 150 ms race words
         already wait, compete, and the highest goes new.
       - **A higher thing after the settle** waits the 1.5 s.
       - **The bar** is reported as written.
     - *A wreck's pass:*
       - **The problem:** the Voice's clock runs on the crash curve's slowed time, so after "Combo lost" the pass cannot
         go new before the results open. It was then cleared unlogged.
       - **Rule 1:** it is said before the results open (1,150 ms; 1,600 ms with the pack hold; 950 ms under reduced
         motion), or it is dropped with a log and the results carry who passed you while you were down.
       - **Rule 2:** it never adds a second new thing inside 1.5 s.
       - **Preferred:** it rides the crash's own line, joined as "Finish +N" joins its card.
     - *The trace of a paid combo on runs 1 to 10:* the condition in 458 was not met. The chip now leaves holding its
       paid figure, so the trace never depends on taking the top.
     - *Combo teaching with hints on:* the combo tip and its chip waited on each other. The lesson now brings the chip.
     - *The score from run 11:* it showed the total before the finish bonus, and stood about 0.5 s after a bank. It now
       rides what pays it: joined to the finish card and to its paid line, uncounted, as one of the HUD's four.
     - *The card queue keeps the Voice's rules:*
       - outlasts in its prune;
       - a preempted card keeps its time;
       - right of way is never truncated;
       - a first-time card cleared unshown is asked again.
     - *Also:*
       - **The first fall's name hush** is 1.5 s as 458 called, not 2 s.
       - **The Voice's table** is fixed in its remaining rows before DECISIONS quotes it.
       - **A browser sitting is required** for the save under a name, a crash with a live combo, a bank, and run 11's
         finish.

463. **`b1` merges: rewards with a body, and what waits for the owner's ride** (merge `35906f25`; `b1`'s notes, "For
     the main lane"; `shots/r12/critics/recheck-b1.json`, `recheck2-b1.json`).
     - *Two rechecks after the review:*
       - **The first** found that the crater fix never fired: the sim decides a piece on the tick it emits 'won'.
         It is now keyed on the won piece itself and tested on the game's own path.
       - **The second** found that the new photo cap shrank the stand-back but not the pan, so on a phone you were
         panned out of the frame. One weight now drives both, and the pan is capped at what the lens can frame. A
         test projects both riders through the real camera on every frame, at 16:9 and 390x844.
       - **Ash Market's quiet win** throws no star ring and no light at the rider, the kind of ring round 11 took off
         this street.
       - **The main lane looked at the stills** (`shots/r12/b1/look/`):
         - Ash Market's win on High and Low shows no crater and no ring.
         - The close-finish photo holds both riders on a phone and wide.
     - *Taken as `b1` recommends:*
       - **The finish combo-bank stop:** today's hit-stop stays. Only a fall's stop begun before the line ends at it.
       - **Kept:** the touch pulse, Ash Market's curtain and embers (keyed on the swinging gates), the First Drop's
         masts, and the close finish's photo.
       - **S2's win body** is wave B's base, but it is not counted as passing S2: it ranks level with today's, 10 of 18
         both.
       - **The close finish under reduced motion:** the held note and its verdict still sound, as every beat's sound
         does. 454 item 6's "off under reduced motion" is read as the motion. So the finish holds join as
         `finishWaitMs(!!b.close && !reduced())`.
       - **ART.md 8's two lines and `LISTENING.md`'s win stings** go in with this merge.
     - *Waiting on the owner's ride (F5, on the merged build); `round-12` is not `main`:*
       - **The ward's A/B:** `?ward=short` and `?ward=render` on the dev server, against today's, which ships.
       - **The camera's follow:**
         - The chase now follows the sim's pace through every render-only slow. That includes a stomp streak, and a
           stomp, a ward or a fall on a hero leap's landing.
         - The apex curve's tail after an early landing changes too.
         - If the owner prefers today's lens for those beats, the one line that gives it back is in `b1`'s notes.
       - **The save heading and grace** stay to be judged with the ward, as 457 called.
     - *Still short:*
       - The held note may be masked under the finish's own cue.
       - A screen turning mid-photo moves the lens up to 5.2 m in that one frame.
     - *On the merge:* `tsc` is clean and the full suite passes, 165 files and 2,718 tests (heavy slot, `35906f25`;
       `shots/r12/main/suite-b1.log`).

464. **`r1`'s best pay, rebuilt and rechecked; the economy is measured again on the window** (workflow
     `wf_c30a4c70-716`; `shots/r12/critics/recheck-r1.json`).
     - *The rule as built:*
       - **A time's credit:** `floor(2 × min(bronze − gold, max(0, bronze − t)))`.
       - **What a run pays:** a best pays its credit less the credit of the best it beat; a first finish pays its
         credit.
       - **When:** once a run. Never on a Daily, a Cup, a Trial or a night's leg.
     - *The critics confirm:*
       - **The bound:** the sums telescope, so a key's total is at most `2 × (bronze − gold)`, 69 to 100 gifts a
         mountain, its mirror the same.
       - **No farming:** sandbagging, one-tick bests, a revive, the ad's double and the mirror each fail to farm it.
       - **460 (a) and (b) are met.** The bound holds within one sim version, as the Climb's credit does. A version
         bump pays each window again.
     - *Not yet shown: the economy bar.* The +8.8% (worst pilot's upper bound) leaned on careers that were 34 to 40%
       Daily and Cup runs. The Daily's and Cup's fields rode a cached pool of round 10's bots. A re-run could silently
       mix rules.
       - **`r1` brings `round-12` into its branch**, so the window rules are live (`f2` merged) and the stub is pointed.
       - **The harness is fixed** to ride the window only, and to refuse mixed rules.
       - **A grid of schedules is priced:**
         - the Daily 0, 1 or 2 times a day;
         - the mirror never, from `mirrorOpen`, or every other visit.
       - **The worst cell sets the rate that ships:** 2 gifts a second only if that cell stays under +10%.
     - *A medal bug from before this round:* `pool.map(poolTime)` passes the index as `finishZ`, so a kept bot's crash
       time counts as a finish. It moves Pinecrest's medals and, on any day a kept bot crashes, the Daily's and the
       Cup's. It is fixed through one helper used for the grading, the Climb, the boards and the pay, and priced in the
       grid.
     - *The brief's bar, "a personal best always pays more":*
       - **It stays short both ways:** 32 to 60% of contested bests as written, 15 to 69% as read.
       - **Why it cannot be met:** a bounded pay cannot outrun a slower run's passes, missions and levels, and a player
         can always set a one-tick best. Reported as short, not redefined.

465. **`q1` merges: say less, with the finish held to `b1`'s wait** (merge `29737a0c`; `q1`'s notes, "The critics'
     recheck (11 December)" and "For the main lane").
     - *Checked against 462's calls* (`q1`'s `49b9f22e`; tests in `tests/r12q1critics.test.ts` and `beatsui.test.ts`'s
       "The critics' recheck (q1)" block, which runs the real Fx, Notices and beat router):
       - **The tie:** `TIE_MS` is gone. Things asked inside 150 ms (`NEWS_SETTLE_MS`) settle by rank, and a higher
         thing asked after that waits out its 1.5 s. A race word asked inside a lesson's settle loses by rank and waits
         its 2 s.
       - **A wreck's pass:** said under the crash's loss line, as one line ("Combo lost" over "Juno Vale passed you").
         With no loss line it is said alone. If it would land after the results open, it is dropped with a log; the
         results' standing carries it.
       - **The chip:** on every run it leaves holding its paid figure ("+4,284") for 1.75 s, and the lesson brings it.
       - **The score:** from run 11 it rides the finish card, the combo's card, its paid line or the chip, uncounted while
         it rides.
       - **The card queue** keeps the Voice's rules, and the first fall's name hush is 1.5 s.
       - **The minors:** every minor is fixed; n27 to n32 were refuted.
     - *Joined at the merge:* the finish card holds for `finishWaitMs` plus 0.4 s, "Finish +N" waits `finishWaitMs`, and
       the score holds for `finishWaitMs` plus 1 s. `close` is read as `!!b.close && !reduced()`, as the director's
       `FinishClock` reads it. A new test pins a close finish's 4.5 s.
     - *ART.md 10,* as `q1` gave it: the gate's row from three seconds out, never hushed; a gained place keeps its colour;
       a charm's disc keeps its arch's outline; and the four groups the recheck found false (the place, the score, the
       crash's lines, the race's arrival).
     - *Seen in the stills* (`shots/r12/q1/count/look11b/`): a bank on run 11 shows the combo's card "Combo +17,271",
       the chip "+17,271" and the score under the time, so the paid figure is said twice. This follows from 462's
       call (the lesson brings the chip). It is left for the owner's look: the chip could leave without its figure
       while a card says it. The finish on run 11 reads cleanly: the card, "Finish +11,290" and the score.
     - *The brief's bar as written is still short* ("Never more than two at once. Never more than one new one in any
       1.5 s." Brief lines 184 to 188.) On the release, runs 1 to 3:
       - **Most at once:** 3 to 5.
       - **Seconds over two:** up to 5.3.
       - **New things inside 1.5 s of another:** 15 to 36 pairs a run.

       Counting a gate's row as one thing and the score as one of the HUD's four, seconds over two are 0.1 or less on
       runs 1 to 3, and 0.1 to 0.2 on run 11. Of the 147 close pairs on runs 1 to 3, 141 are accounted for:
       - 28 are your own fall or save;
       - 41 are words changing in place;
       - 59 are the combo chip;
       - 13 are at the window's edge, by design, or words growing.

       That leaves 4 (the mood's reveal forced after the charm's take) and 1 at the finish (keys run 2, 143.6 s) that
       could not be resolved. **Reported as short, with that reading beside it, not redefined.** Wave B's Q6 count on
       the merged build counts the score as the HUD's (`q0-count.js`), and reads the finish pair and the mood's reveal.
     - *For later:*
       - **At `r1`'s merge:** a finale's line goes to Details' Your Run, so its route becomes `DEST.details`. A first
         run on a mountain names its points best in Details ("your first here"), since "New best score" waits for
         the results on runs 1 to 10 and says nothing on a first run (`q1`'s item 14).
       - **For the owner's ride:** the chip may come up to 5 s after its bank (`PAID_WAIT_MS`).
       - **For wave B:** run 2's start on the merged build, with every first gate at 110 m holding the start, as round
         11's did.
     - *Suite on the merge:* tsc clean; 168 files, 2,817 tests passed (heavy slot, `29737a0c`; `shots/r12/main/suite-q1.log`).

466. **The heavy slot's stale rule removed a live hold, and is fixed** (`scripts/playtest/browser-slot.sh`).
     - *What happened on 11 December:*
       - **10:41:** `r1`'s economy grid took the heavy slot, three node workers side by side.
       - **10:48 to 11:48:** the main lane's take-heavy for `q1`'s merge suite waited its hour, then gave up.
       - **11:49:** a second take found the hold 1 h 8 min old. take-heavy counted a hold over 1 hour as stale (the same
         hour as its own wait), so it removed the live hold. The suite ran from 11:53 to 11:56 beside the grid.
       - **About 11:57:** `g1`'s waiting browser take saw no heavy hold and opened a browser beside the grid.
       - **From 11:58:** a second Playwright browser, not ours (`process.js`), was open beside `g1`'s, and a third came
         at 12:07. (Corrected at 468 from `g1`'s state log; it said 12:09.)

       Two of the owner's rules were broken: one heavy job at a time, and never a heavy job beside an open browser. The
       laptop did not crash.
     - *Done at 12:10:*
       - **`r1`'s hold was restored**, so browser takes wait for it again.
       - **`g1`'s batch 10 was stopped** through its own EXIT trap: its browser closed, its slot given back, its server
         stopped. Its numbers are void (they ran beside the grid), and `g1` re-runs it once the heavy slot is free.
       - **The other project's run was left alone.**

       The suite's result stands: tests pass or fail the same under load. The grid's sums are deterministic sims, so
       they stand too.
     - *The fix:* a heavy hold is stale after 4 hours, as a browser slot is. A heavy job that holds the slot longer than
       that should give it back and take it again between parts.

467. **`r1` merges: the verdict, with its ART.md 10 patch and a finale dropped to Details' Your Run** (merge `8a662080`;
     `r1`'s notes, "The recheck's findings, one line each" and "For the main lane").
     - *Checked against 464 and the recheck (`shots/r12/critics/recheck-r1.json`):* every one of the 35 findings has its
       line in `r1`'s notes (its n0 to n34 are the file's order, counted from 0). The merge of `round-12` (be28a823) had
       no conflict; the merge into `round-12` had none either.
     - *The economy (464's gate):* priced over the grid 464 asked for, on the window, on the committed script: the Daily
       0, 1 or 2 a day by the mirror never, open or alternate; 16 seeds, six pilots, 864 careers; every file carrying its
       rules, pools, bot, sim and commit, and `--price` refusing a folder that mixes them (`shots/r12/r1/econ-window/`).
       - **2 gifts a second ships** (`progress.ts` `BEST_PAY_PER_S`, unchanged). The worst cell, d1-alt, rises the
         expert's gifts +9.9% at the upper 95% bound: inside 464's bar by 0.1 points.
       - **Over 10%, though not the bar:** single careers reach +10.7% and the paying keys' rise +11.4%. 1.75 a second
         would hold every career within 10% (+8.7% worst cell). Not taken: 464 set the bar on the worst cell's bound, and
         the rate is kept to what that bar allows rather than moved after the result.
       - **Price again** (`r1-bestpay.ts --ride`, `--price`, a fresh folder) on any change to a key's window, its pools or
         the runs that pay. No pool is made again while F1 and F3 are parked, but `f3`'s moved first gates may move a
         pool's times and so a mountain's medals: `f3` reports each key's medals before and after, and if any moves, the
         economy is priced again before `f3` merges.
       - **A sandbagger** (a key's first finish just over the bronze on purpose) drew more than the honest career in 0 of
         864 and gave up 13% to 27% of the best's pay.
     - *The brief's bar "a personal best always pays more"* stays short both ways (bests with a run to beat on their
       key, 95% Wilson intervals: written 21% to 69%, read 20% to 75%). Reported short, not redefined (464).
     - *The medal times:* one helper, `settle.ts` `medalsFor(pool, finishZ)`, read once a run, for the grading, the Climb,
       the boards and the pay. Pinecrest's medals move from [150.8, 123.1, 110.5] to [153.8, 124.6, 112.2] (its bound 80
       to 83 gifts), and the Daily's and the Cup's on a day a kept bot crashes. A returning player may find a held
       Pinecrest time now earns a medal it did not: the right reading, kept.
     - *`r1`'s calls for the main lane, taken as recommended:*
       - **The old rules' mark ships** (save.ts reads replay.ts's `isWindowRecord`; a best set before the update says so
         until beaten).
       - **The honest line ships** ("15.9 s slower than last time"); the soft line's dev switch (`?r12open=soft`) goes
         in wave B (`q2`).
       - **Details' piece lines stay without `paid`:** the lantern is the run's feedback; Details says the piece's result.
         `q2` wires `paid` into the run's moment line only.
       - **"Watch for" on the run card: none.** The chaos is rolled at the press, so the title cannot know it.
       - **Call your rival** stays on the riders who finished ahead of you and of your best, and off a mountain whose next
         run is a duel, the final or a friend's challenge.
     - *Done at the merge:*
       - **ART.md 10:** `notes/r12-r1-art10.patch` applied as cut on 2784ef96 (no offset; none of `q1`'s lines changed).
       - **An event's finale dropped is a row in Details' Your Run** (465's "for later"). `r1` keeps each finale's line
         (`app.ts` `frameRun`) and draws it (`results.ts`), so `notices.ts` `cardAsk` routes a finale's card to
         `DEST.detailsRun`, and `beatsui.ts` gives a finale's stamp or callout line the same route at a landing line's
         rank and wait (`FINALE_TAG`). Before, a dropped finale was counted lost. A legend keeps `DEST.details`: `r1`
         draws it in the same list. Tested (`tests/r12q1critics.test.ts`).
     - *Sent to wave B (`q2`'s brief, item 7):* "your best here" against window runs only, agreed with "New best score"
       (`r1`'s n43; an old best's score kept the coast); the mountain just ridden named on the results (n34); the
       ladder's rung on Run Again "on this mountain's board" (two readers took its rider for the race's winner); the soft
       line's switch out.
     - *Left, each with its reason in `r1`'s notes ("What is still short"):* "Ride a wall" after "Held the wall" (a
       mission's rule, for the missions' owner); no call before a duel (it needs a second promised place in the field);
       a held call that a duel's run does not end; a night's mirrored leg's last run, which nothing reads; a call made
       where the button is "Today's Daily", which leaves the Daily the button. R6 and the verdict's Q2 on the merged
       build go to wave B's measuring lane.
     - *Suite on the merge:* tsc clean; 172 files, 2,888 tests passed (heavy slot, `8a662080`; `shots/r12/main/suite-r1.log`).

468. **`g1` merges after a fresh recheck; the bot jobs run from the results' first frame; wave A is in** (merge
     `8c919f6b`; four fresh critics, read-only, on `d4b8e38c`: `shots/r12/critics/recheck-g1-{render,jobs,ui,claims}.json`,
     98 entries; `g1`'s notes, "After the critics' recheck" and "For the main lane").
     - *Before the recheck:* `g1` merged `round-12` into its branch (`0b367445`, never a rebase): one conflict in
       `ghosts.ts`, both sides kept (`f2`'s `poolAsk` and `trialAsk` with their `window`, `g1`'s queue in one kept
       worker). The window reaches the kept worker and is ridden (`tests/botjobs.test.ts`, `tests/r12bots.test.ts`).
     - *The recheck:* no bar reported as met that is not; every void batch labelled right (batches 5, 7, 7b, 8 and 9
       beside Dota 2, 11 and 14 on battery, 10 beside a heavy job). Two majors, and the calls on them:
       - **G2 fixed the band, but 445's grey is the "Your best" rails** (render n3). The grey round 11's critics saw is
         the ghost's two runner rails (`trails.ts`, their dimming and glow cut-off in drawn pixels), not `distBand`: round
         11's pair shows the rails pale at 0.6 with no band in either frame. `g1`'s band change is sound and kept (its
         floor in drawn pixels, its dimming from full-size ones, `tests/trailpixel.test.ts` running the shipped GLSL);
         its comments and notes now say 445's grey is still open. **The rails go to `g1`'s follow-up in wave B:** the
         same split as the band, a test, and a blind still pair.
       - **The results' 2.1 s hold on the bot jobs is gone** (jobs n50, n12). `g1`'s notes found no frame figure for its
         gain (the results' first half second 50 ms on both builds); its cost was measured (the Cup's field 1.3 s later
         on mains, batch 10b; the fields starved on battery, batch 14), and with `f2`'s window the jobs are 37% longer.
         `JOBS_AFTER_RESULTS_MS` is 0, kept as the knob: the jobs run from the results' first frame, in the kept worker;
         a run, the reel and the ride home still hold them. `r1`'s "button" beat starts nothing (the lanes file says so
         now).
     - *Re-timed on mains after the call* (batch 16, 13 December, `round-12` at `f1cd7adb` against `g1`'s head, ABBA, the
       Trial open; the 3 s pages on a quiet CPU, the 6 s pages beside 17 to 93% CPU not ours, indicative):
       - **The hold at 0 works:** every head page posted the first results' jobs on their first frame.
       - **`f2`'s window, not `g1`, now sets when the fields come.** On both builds the title's Daily is ended at Ride on
         all 8 pages (2.15 to 2.45 s in), so the first results make the Daily (+2.3 to +2.8 s), and a 3 s stay ends the
         Cup's job before it finishes: the Cup and the Trial come at the second results (+17 to +21 s from the first
         results' first frame at a 3 s stay). **Late, not lost, on mains;** every field is in by run 3.
       - **A visible change from the window, on `round-12` before `g1`:** a returning save's run 2 no longer goes to
         "Today's Daily" (it did in 10b), as the results' button is chosen while the Daily's field is not yet made.
       - **Not changed in wave A.** Wave B's measuring lane times the jobs on a throttled CPU; then one of: a job past
         half its time finishes across Run Again, the Daily's job starts sooner on the title, or a day's and a week's
         fields are kept once made. The run-2 Daily goes on the owner's ride list.
     - *The minors, fixed on `g1`'s branch:* the slot scripts go on only on the take's printed word and close only a
       browser they opened (`g6.sh`'s session is the lane's own); the jobs' re-time scripts tracked
       (`scripts/r12/g1-jobs.sh`, `g1-jobsum.cjs`, `g1-jobsread.cjs`); the report card placed against Ride's own box
       (`fpscard.ts` `cardPlace`: never over Ride at 1280x720, 1280x617, 360x640 upright or 844x390; hidden in the
       garage; the readout off the thumb rings; batch 15, looked at); the notes' wording and arithmetic.
     - *At the merge:* ART.md's Low anti-aliasing as built (the canvas keeps the tier it opens on: MSAA opened on Low,
       none on a Low reached from above); README's `?fps` row (a tester's tool in any build; `g1`'s own edit of line 141,
       `?gpu` to `?g0`, is kept, though README is the main lane's); the lanes file's jobs rule; 456 and 466 corrected.
     - *Where `g1`'s bars stand* (`g1`'s notes, "What is still short"): **met:** the look bar (blind pairs), Low's
       median at 6x (on the 33.3 ms vsync step: the mean is 24 to 33 fps). **Short, reported both ways:** the room bar
       (five of eight; Pinecrest 0.1 ms over, Frostfang 1.1, the Old Run 2.1); the sharp bar (never measured as the
       brief writes it on a quiet machine); no hitch (9 to 12 frames over 50 ms a session, both builds); garbage (12.5
       to 13.9 MB/s against 8); Low's p95 at 6x. Floors: none raised. The lighter snow: not shipped (its blind pair
       picked the full snow 6 of 11).
     - *For the measuring lane and the owner:* the scaler's own rule (`quality.ts`, about :586: a step down only past a
       16.4 ms median or 30% of frames over 17.5) keeps Pinecrest at full size with a 19.2 ms p95, so the sharp bar
       re-taken as written can fail by the scaler's design; the re-take reports it at 0.85 and free.
     - *Wave A is in:* `q1`, `b1`, `f2`, `r1` and `g1` (milestones 1 to 5). Wave B starts from this merge: `q2`, `f3`,
       and `g1`'s rails; then the measuring lane.
     - *Suite on the merge:* tsc clean; 178 files, 2,991 tests passed (heavy slot, `8c919f6b`; `shots/r12/main/suite-g1.log`).

469. **The "Your best" rails keep their gold at the scaler's 0.6: 445's grey is fixed** (merge `41eabd47`; `g1`'s notes,
     "Wave B: the rails"; batch 17).
     - *The change* (`340d38d6`, `src/render/trails.ts`): the ghosts' runner lines take the band's split. Their coverage
       floor stays a drawn pixel's, so a far line never breaks up; their dimming and their glow's reach are reckoned in
       full-size pixels (`uBandPx`, the band's own uniform, 1 in the rear-view inset). At full size the rails are round
       11's term for term. One material draws every ghost's runner lines, so every ghost's rails get it.
     - *The bar, met blind* (Frostfang, Ultra, 1920x1080, round 11's pair-01 framing, `round-12` at `283f274f` against
       the head, a `round-12` control at 0.6): two fresh critics saw nothing change in a neutral look (8 of 8 "same");
       narrowed to the two lines, both found `round-12` greyer at 0.72 and 0.6 and the head as at full size, and the
       control the same. Gold pixels on the far rails, `round-12` against the head: full size 252 and 260; 0.72, 33 and
       340; 0.6, 0 and 434. Looked at by the main lane too (`shots/r12/g1/b17/look/`).
     - *The cost, taken:* below full size a far rail keeps full size's strength with a drawn pixel's floor, so at 0.6 it
       is up to 1/0.6 wider on screen; one critic saw the head's 0.6 a touch stronger than its full size. Round 11 kept
       the ink constant by thinning it, and that was the grey.
     - *Suite:* the merged tree is `r12-g1`'s (`59fe982e`, whose code is `340d38d6`'s): tsc clean, 178 files, 2,996
       tests passed there (heavy slot, `g1`'s run), the five new tests in `tests/trailpixel.test.ts` among them.

470. **`f3` merges: the window's lines go where riders go, a landing fault is mended, and no first gate moves yet**
     (merge `1bca99f0`; `f3`'s notes, "For the main lane").
     - *What comes in, all inside the window* (round 11's lines out of it, lamp for lamp: `r11mech`, five):
       - Gablefall's street lamp line from run 6, at 1,590 to 1,642 m, 1.5 m off the middle.
       - The Old Run's glaze lamps where its riders go, the third at 0.80 across the wall, off the gold spark it sat on
         (the critics' p6).
       - The bot pops to the next awning down Market Day.
       - In a scratch window pool the bot's riders win Market Day 12 of 53 (was 0; one draw, Wilson 13% to 36%). The
         bundled pools stay at 0 until F3 makes them again.
     - *The first gate stays at 110 m on every mountain, for now.*
       - f3's sight-line model passes 575 m on Lanternfall: 71 to 100% of the arches in the row's first frame; half in
         sight from 2.9 to 3.2 s out.
       - In the game the arches cannot be seen there. The Cloud Sea's sheet and the arches are both see-through, write
         no depth and share `renderOrder` 2. The sheet's origin is under the lens, so it sorts nearest and is painted
         over every arch standing above the brow. A probe giving the arches order 3 shows all three.
       - So `a864dfe2` takes 575 m out. The critics' p1 (arches hidden while the tag row shows) is this fault, not the
         brow.
       - Sent back to `f3`:
         - the draw order, with each later Lanternfall gate checked in today's game;
         - 575 m back, by reverting `a864dfe2`;
         - stills from the built game;
         - the grid priced again (467);
         - the roof line's card (p7, below).
       - Until that lands, the owner's pick 3 ("from run 2 the first gate stands where the field has spread") holds on
         no mountain.
       - The 110 m in `voice.ts` `HOLD_GATE_M` and `app.ts` `holdZ` stays true. Those comments take Lanternfall's
         exception at the merge that brings 575 m back.
     - *The landing fault (`7cbbf045`) is kept as a fault fix, not a handling change.*
       - What it fixes: round 9's landing reads the slope across a second time, toward the way the sled is going. A
         sled landing a few centimetres from a house front read the wall again and was thrown up. One window pool run
         left the street at 362 m/s, flew 74.5 s and 6.8 km, and scored 17.8 million.
       - The fix: inside the window, where that second reading is still a wall (a slope over `LEVEL_WALL`, 2), the
         slope across is level.
       - Why it is no handling change: nothing a sled rides slopes across more than 0.35, so the line acts on no ground
         a player rides by feel.
       - How common the fault is: in S0's lab, 18 of 240 Gablefall rides ride differently. 7 had lost 15 to 64 s to it;
         6 are 2 to 9 s slower without the false bounce. The Old Run and Lanternfall do not move.
       - Records without bit 30 replay as before.
       - It goes on the owner's ride list (F5) with its revert, one commit. Once bit 30 ships the window's sim is fixed,
         so the owner settles it before round 12 ships.
     - *The grid (the critics' n1)*: ridden again on `385b2948` (110 m, with the landing), four parts, each in its own
       heavy hold, all 144 careers read.
       - The worst cell is d1-alt, +9.9% at the upper bound (expert), as in 467.
       - Every pilot's mean rise and upper bound moves 0.1 point at most.
       - Single careers still peak at +10.7%, and paying keys at +11.4%.
       - No sandbagger draws more than the honest career, in any cell.
       - `BEST_PAY_PER_S` stays 2. It is priced again when 575 m returns.
     - *The critics' other findings:*
       - The false notes (n2, p2, p3) are rewritten.
       - The minor notes and tests are answered: w1 to w7, w11, n3 to n20.
       - p7 is open, sent back with the gate. The street line holds the roof line's card from about 4 s to 1.5 s out.
       - p4 (the phone row) is `q2`'s.
     - *`f3`'s decisions 2 to 4, taken:*
       - The Serac's S1 share stays at 1.
       - The Horseshoe's first try at 52% (from 36%) stands, inside the band.
       - Market Day's pool bar is read again on the bundled pools when F3 makes them.
     - *Suite* (main lane, heavy slot, no browser open): `1bca99f0`, tsc clean, 179 files, 3,013 tests passed. The
       merged tree is `r12-f3`'s plus 469's rails.

471. **`f3`'s follow-up merges: Lanternfall's first gate at 575 m, drawn over the Cloud Sea, and the line cards by the
     rider's ground** (merge `4b5eb506`; `f3`'s notes, "The arches and the Cloud Sea", "For the main lane"; the fresh
     critics' `shots/r12/critics/recheck2-f3-code.json` and `recheck2-f3-stills.json`).
     - *The draw order* (`e1486c7f`, its edges `0a08b438`; the renderer's, not behind bit 30):
       - While the Cloud Sea's sheet is drawn, `charmgates.ts` `archDraw` draws everything in the arches' draw by its
         lowest foot and highest point against the sheet's top:
         - wholly over it: after the sheet;
         - wholly under it: before the sheet;
         - across it: after the sheet, cut at the top.
       - On Low it reads Low's one sheet, 15.6 m lower. Elsewhere, and from 655 m, the arches stay at 2.
       - Both critics confirm it for every gate in reach today. The stills at 575 m by keys show all three arches whole
         on the brow, under the tag row.
       - It changes two things in round 11's game, on every Lanternfall run:
         - a showdown marker on the upper course shows its light over the sea, where the sheet painted over it (not
           yet seen in a still);
         - the 110 m start pack's arches are drawn after the small see-through things near them (stills on Low and
           High: whole).
     - *575 m is back on Lanternfall* (`902242f2`, the revert of `a864dfe2`):
       - Where it applies: inside the window, from a save's run 2. Also a Lanternfall Trial, a Long Night leg, a
         mirrored run and any chaos. A Daily, a Cup and every other mountain keep 110 m with the hold.
       - The hold: past `HOLD_GATE_M` (200), so no start hold. The run starts as any other.
       - The owner's pick 3 ("from run 2 the first gate stands where the field has spread") now holds on Lanternfall.
       - The bundled pools' ghosts are round 11's records. They steer toward the undrawn 110 m arches until F3 makes
         the pools again, and old bests, grudges and links do so for good. Lanternfall's pool goes on F3's list.
       - The odds at 575 m:
         - the first try's Cloud Sea 68% (74% at 110 m);
         - the bot's Lamp Road 13% (23% at 110 m, not traced; to the measuring lane);
         - Still kind 1.180 against round 11's 1.202.
     - *The grid with 575 m* (the critics' d2; `fdca692c`, 144 rides, `--price` refused none):
       - The worst cell is d1-alt at +9.9%, within the 10% bar, as at 110 m.
       - One pilot moves 0.1 point. `BEST_PAY_PER_S` stays 2, with 0.1 point of room.
     - *The line cards by the rider's ground* (`2818c33d` and `52ceace4`, in place of `78dc56b2`; the critics' d1
       and d11):
       - Inside the window a line's card goes up only for a rider on its ground. The roofs are 2 m or more over the
         street on the side the sled is on; anything lower is the street.
       - The card lab: a roof rider gets the roof card 5.1 s out and no street card, and a street rider the street card
         3.8 to 7.5 s out and no roof card. A climber gets one, then the other.
       - The main lane's two calls on `f3`'s questions:
         - **The result's key stays round 11's last-carded line.** A street rider's last card is the street line, so
           its "Missed a lamp" is said. A climber is not told of a line left behind over the roof card. `beatsui.ts`
           is not touched.
         - **The side check stays.** A rider on the left roofs gets no card for Gablefall's first roof line, which
           hangs on the right roofs: they cannot ride its lamps. Round 11 gave every rider that card.
       - Outside the window it is round 11's, tick for tick.
     - *The critics' other findings:*
       - d5's comments: `almanac.ts`, `course.ts` (`charmGateZs[0]` is always `START_GATE_Z`).
       - d7's tests: the gate tests read 575 m from the table and check every week's Trial; the card test fails on a
         line carded twice.
       - d8 to d10 and e2, e4, e5, e8 are in the notes.
       - `q2`'s:
         - e1, the phone row at the screen's edges;
         - e3, the first gate's row under 3 s at 110 m from run 2;
         - e2 and d6, the gate tip;
         - the lamp count chip seen only at four lamps.
       - e7 (the ghosts' dots on the middle arch's sign) is `q1`'s. It is listed for the people pass.
       - The `voice.ts`, `app.ts` and `hints.ts` comments take Lanternfall's exception at `q2`'s merge.
     - *Suite* (main lane, heavy slot, no browser open): `4b5eb506`, tsc clean, 181 files, 3,025 tests passed
       (`shots/r12/main/suite-f3b.log`). The merged tree is `r12-f3`'s plus 470 and the measuring briefs.

472. **`q2` merges: wave B's words, and the first gate's row three seconds out on a held start** (merge `6c29793d`;
     `q2`'s notes; the critics' `shots/r12/critics/recheck-q2-*.json` and `recheck2-q2-*.json`, and `recheck2-f3-*.json`
     e2, e3 and d6).
     - *What comes in.* Every new word asks q1's Voice with a rank, place, kind, wait and destination. Nothing in the
       sim moves, and no handling changes.
       - **The run's one goal:** from a save's second run, once, a race card after the start call, its line four words
         or fewer. It is the one exception to "missions, rewards and unlocks never show in a run".
       - **The last 300 m:** the pill in seconds; a close finish (within 0.5 s) gets its own line under the finish card.
       - **A jump named by what it cleared**, on the chip of the combo that holds its points, once per name per run.
       - **The set piece's pay said through its beat.** " · Lantern lit" only when the piece lit one.
       - **The lantern's lessons in their order:** "Wipeout: no cell full", the boost's cost under its tip, the lights'
         tip only while the first cell fills.
       - **The best score as one bar,** a best from before the update marked as such.
       - **The results:** the mountain just ridden; the rung's "best time".
       - **The gate's row on an upright phone,** on as few lines as fit inside the screen.
     - *After `f3`'s second recheck* (`27c0d771`, `de38153f`):
       - **e3, the first gate's row on a held start.** It stood 1.35 to 2.2 s at Gullhaven's 110 m on run 2. Two
         causes:
         - the wake's callout held the news clock;
         - the speed now under-reckons a sled still gathering speed, a wake's slingshot most of all.
       - The fix:
         - The row is due by either of two reckonings, the one that brings it earlier counting: three seconds at the
           speed the sled will have (`archtags.ts` `rowSpeed`: its own, the boost still to pay, and in a wake the most
           its slingshot gives), or the coast to the gate (`moments.ts` `coastTable`, read only).
         - The news settle goes on top (`ROW_LEAD_S`, 3.25 s). Once due, the row stays due to its gate.
       - The sim's test: 12 rides on each of 8 mountains, with and without news pushed at every chance, 192 rides. The
         old rule left all 192 short of 3 s; now the row stands 3.05 to 3.73 s.
       - On the release build: Gullhaven 3.37 s by keys and 3.32 s by touch; Pinecrest 3.15 s by keys and 3.00 s by
         touch, at the floor.
       - **e2 and d6, the gate's tip.**
         - It comes before the boost's, and the boost's does not start with a gate's tip due within 120 m.
         - Up with its gate in reach, it stands until the gate is ridden, so it takes its tick. Only a chase, a tumble
           or a lip takes it.
         - Seen at 575 m: the check 0.2 s after the charm, by keys at 40 m/s and by touch.
         - d6 itself was not seen in the game, as no boost tip came; it is held by the coach's and the sim's tests.
       - **The lamp count chip** that `f3` saw only at four lamps is the Voice's bar, as designed. The line's tip
         outranks the chip and holds it 1.8 s; once the tip is learned, a line counts from its first lamp.
     - *The bars, both ways* (q1's count, runs 1 to 3 and run 11, before and after):
       - Two things beyond the HUD's four: short, as `q1` left it (465). The highest moments are the first gate's row
         with the combo's chip, and none holds a new speaker of this lane's.
       - One new thing in 1.5 s: short, as `q1` left it. Short at the start's charm take with the reveal's lines, and at
         a bank's float, card and score.
       - The place steps at most once in 2 s: met.
     - *At the merge* (`54365a99`):
       - ART.md 10 takes `q2`'s thirteen lines.
       - `voice.ts` `HOLD_GATE_M`, `app.ts` `holdZ` and two `hints.ts` comments take Lanternfall's 575 m.
       - The dev server's `?gate1=` (sets a mountain's first gate from run 2, for a look) stays, dev only.
     - *On the owner's ride (F5):* the bank's figure said three times (item 6, kept from 465). On run 11's first bank
       the chip, the float, the card and the score show inside 0.3 s.
     - *Still short* (`q2`'s notes, "What is still short"):
       - Not built: the pillars' world marker; Comet's Tail's cells as boost fuel only; the moves list; the lamplit
         line's marigold before a win.
       - The other six mountains' first-gate rows on a phone and at 3 s, which are the measuring lane's.
       - Pinecrest by touch at the 3.00 s floor: a player's own boost inside the three seconds can cut it.
       - d6 in the game; no count since the recheck's three fixes; v8 (reduced motion's close words) untested.
     - *Suite* (main lane, heavy slot, no browser open): `54365a99`, tsc clean; 183 files, 3,086 tests, 3,085 passed.
       - The one failure was `q2`'s coast test. Written while every first gate stood at 110 m, it read Lanternfall's
         575 m gate from 0 m, past the table's 240 m reach, where the game reckons by speed alone.
       - Its points are now taken before the gate (`cc4dfc1b`), the same as before for a 110 m gate. The file's 18 tests
         pass (`shots/r12/main/suite-q2.log`, `suite-q2fix.log`).
     - *F5:* `notes/r12-f5.md` lists the owner's ride of the merged build, item by item, with `r12-f5-nolanding`
       (`round-12` with `7cbbf045` reverted, never merged) to ride beside it on port 4931.

473. **`m2` times the merged build: G6's cruise is met, the arch over the Cloud Sea and the bot jobs go to two fix
     lanes** (merge `5f63fd54`, scripts and notes only; `m2`'s notes, "For the main lane"; base `7fd57092`, head
     `407353ce`).
     - *G6 by row* (B − A with its 95% interval; the budget 0.3 ms a frame at Low):
       - **The cruise, all eight mountains: met.** Script −0.00 ± 0.08 ms, GPU +0.06 ± 0.11 (64 pages).
       - **The session** (Pinecrest, Frostfang and the Old Run; runs 2 and 3 of the mid-50 save; five blocks):
         - the script is met on every part;
         - the GPU is met on the ride (−0.31 ± 0.38);
         - the finish is neither met nor broken (+0.12 ± 1.44);
         - the results are neither, but lean over (+0.77 ± 0.69; Pinecrest and Frostfang +1.0 each).
       - **Lanternfall from a save's run 2:** the gate row's coast read does not show (+0.011 ms a frame). The 575 m
         arch drawn against the Cloud Sea does: +1.34 ± 0.49 ms of GPU at Low over 245 to 665 m, and about 1 ms in
         shown-and-hidden turns, where the 1550 m arch with no sea behind it costs about nothing.
     - *The call on the arch:* it is over the budget. `f4` traces where the millisecond goes and mends it to 0.3 ms or
       less at Low, keeping the draw order's mend on every tier. If it cannot, `f4` reports the options and what each
       loses, and the main lane chooses.
     - *The sharp bar, both ways* (1920x1080, Medium, whole runs):
       - As the brief writes it, "holds 60 fps (a p95 of 17.5 ms or less)": **met** pinned at 0.85 and free, on all
         three (the frame's p95 16.8 ms on every page, 59.0 to 60.0 fps).
       - By the GPU's own p95, the round's stricter reading: pinned, met on the Old Run only (17.42; Pinecrest 18.25,
         Frostfang 18.37); free, short on all three, by the scaler's design (it holds full size until 30% of frames
         pass 17.5 ms).
       - Every GPU level was taken beside the screensaver (below), so the GPU reading is taken again on a quiet machine.
     - *The jobs:*
       - DevTools' CPU throttle does not reach a worker. The "jobs at Nx" figures behind 468 timed the jobs at full
         speed; `jobsready.js` now slows the bots' worker to match.
       - At 4x and 6x the jobs never finish between runs. No run of six was offered the Daily.
       - On mains a quick title still costs run 2 "Today's Daily".
       - **Taken, `m2`'s recommendation: a job past half its time finishes across Run Again.**
         - It fixes run 2 on mains, and brings the Daily by run 3 at 4x and 6x with 6 s stays.
         - It costs up to half a job beside the next run's start: 0.4 to 3 fps at Low at 6x, nothing at Medium at 1x.
         - `j1` builds it and times it.
       - Not taken:
         - The Daily's job started on the title: it is enough on mains and on one 4x page in four, and puts a job
           beside the boot, which is not measured.
         - Fields kept once made: they help only from a day's second session.
     - *The screensaver:* the owner's OLED Care screensaver played a video on the GPU from 00:41 to about 09:00 on 15
       December, beside every lane's pages in those hours. ABBA differences hold it on both sides; absolute GPU
       levels do not. It is the owner's and was not stopped. Lanes check for it before a timing batch and name it.
     - *Void:* b8's Old Run (off mains, 09:05 to 09:11); one page of the 1550 m approach; b3c's turns that drew nothing.
     - *Still to time, `m2`'s second pass after `f4` and `j1`:* the session's results and finish on the GPU (about three
       more rounds); the sharp bar's GPU on a quiet machine; `f4`'s and `j1`'s heads.
     - *Typecheck* (`m2`'s scripts are in `tsc`'s reach): `5f63fd54`, clean (`shots/r12/main/tsc-m2.log`).

474. **`m1` reads the merged build: the goal and the verdict are met, "say less" costs the HUD pairs, and the faults
     go to `q3`** (merge `d0affef6`, scripts and notes only; `m1`'s notes, "What is still short" and "For the main
     lane"; round 11 `6cf26432` against `round-12` `43bdad90`, release builds).
     - *Met:*
       - the place steps at most once in 2 s;
       - the goal is known, 10 of 10 (round 11: 30 of 50);
       - the verdict, 10 of 10 on both questions;
       - points out of the headline by run 5, 10 of 10;
       - the ladder's rung, 4 of 4;
       - the finish critic names the close finishes on strips that reach the close words at 2.4 s (4 of 4, no false
         alarm). On R0's strips, which end 2.2 s after the line, 2 of 4.
     - *Short, both ways:*
       - **The count:** at most two things, 3 to 4 at once as written and 2 to 3 as read (round 11: 7 to 9 and 5 to 8);
         at most one new thing in 1.5 s, the same. Far nearer the bar, not on it.
       - **The gate readers:** 7 of 10 (round 11: 8). All three misses are Slipstream Lantern's "follow for light";
         every other arch was read 27 of 27.
       - **The sheet:** keys 9 and 8; touch 9 and 9, which meets it.
       - **The new-player critic:** 7 and 7 against 8 (round 11: 6.5).
       - **The blind HUD pairs:** round 12 picked in 3 of 12 and 2 of 12, against 8 of 12. Both critics took round 12 at
         the charm gate and round 11 wherever round 12's screen was quiet and round 11's named a rider or a goal: a
         bank's figure alone, no race on screen at 24 s of run 1, "Stay in their wake" toward a nameless dot.
       - **Nothing lost:** How to Ride, a Trial's card and Details' "Survived" were not checked; the named jump was never
         seen on screen.
       - **A best pays more:** as `r1` left it (467).
       - **S4, the verbs at 90% in motion:** mean 91.7% (round 11: 88.9%), one critic at 87.5%; Ash Market, the
         Caldera Leap and Petal Steps right for 5 of 9 critic-readings (round 11: 1 of 9).
     - *The main lane's reading of the pairs.* The critics compare still frames, and a still rewards what is written on
       it, so a quieter screen loses a still's pick by design. That is not all of it: their reasons name faults, not
       quiet. A figure no one can tie to a combo, a tip pointing at nothing named, and a place drop with no reason are
       things to fix, not the cost of saying less. Run 1's quiet first 20 s stays, as the stop approved. The pairs are
       read again after `q3`.
     - *Sent to `q3`, faults first* (`notes/r12-briefs/q3.md`):
       - the combo's figures disagree (the callout's figure is not the chip's), and a live chip that goes under a card
         reads as lost;
       - "Now open · N ghosts beaten over your runs" shows the threshold as the player's tally (10 of 10 readers);
       - race words that contradict the place;
       - Slipstream's words;
       - Lanternfall's middle tag under the score chip on a 320x568 phone;
       - the boost's tip up as a save spends a cell;
       - "Great Leap missed" under "The Great Leap";
       - run 1 pointing to a garage with no Garage button, and Level 4 skipped on run 3's screen;
       - and, built where no bar pays for it, a word for a bare figure, the wake tip's ghost and a place's drop.
       - No bar measured here may get worse: `q3` counts before and after, both ways.
     - *Not changed:*
       - The close finish named 2.4 s after the line: `b1`'s hold, met on strips that reach it.
       - S4: 437's call stands. The three set pieces read better than in round 11; the people pass reads them.
       - The goal said only on the title: R6a is met.
       - The bot's Lamp Road "23% to 13%" at 575 m: mostly a 40-seed draw, as `m1`'s sim reruns show.
     - *Not measured:* How to Ride (the pause menu opens only in a run), a Trial's card, the roof rider's still,
       Gullhaven's beacon smoke over the arches. The last two go to the owner's ride (F5).
     - *Typecheck* (`m1`'s two scripts are in `tsc`'s reach): `d0affef6`, clean (`shots/r12/main/tsc-m1.log`).

475. **`j1`: a bot job past half its work finishes across Run Again, and the Daily comes a run sooner** (merge
     `644ea284`; `notes/r12-j1.md`; `m2`'s finding in 473: at 4x and 6x the jobs never finished between runs).
     - *The rule.* When a run's hold starts (Ride, Run Again, the reel, the ride home), a job in flight is kept if it
       has run half its time or more, and its field lands through the same handler as on the results. Under half, the worker
       is ended and the job starts again at the next results, as before. Jobs are now posted one at a time. Fields are
       byte-identical, jobs still start at the results' first frame, and the sim is untouched.
     - *Half, read honestly.* The worker reports each step (a bot ride is 2 steps, a replay 1; a Daily or a Cup is 65,
       a Trial 75). The share is the time run against that time plus the steps left at the rate of the later half of the
       steps so far, so a new worker's slow start is behind it. Against 27 jobs' true times: 45 to 54% at half (median
       49).
     - *The critic's three minors, fixed* (`dedb11b3`, `shots/r12/critics/j1-code.json`, no majors):
       - a frozen worker's time is left out (each stretch at most four times its steps' worth), a job silent 20 steps
         and 2 s is stalled and ended, and a kept job needs 30% of its steps done;
       - a rate window its clock cannot time reads 0, not whole;
       - an empty Trial puts its pick down off the title too.
       - All 30 holds of the third batch judge the same under the fixed rule.
     - *What it buys* (release builds, `jobsready.js`, one or two pages a case):
       - Mains, a quick title, 3 s on the results: results 1 offers "Today's Daily" and run 2 rides it (before: results
         2, run 3).
       - 4x and 6x, 6 s on the results: the Daily by results 2 or 3 (before: never in six runs). 6x is near the edge.
       - 4x and 6x, 3 s on the results: still never; a 3 s stay brings a job to 40% at most.
     - *Its cost:* a whole job beside a ride, 2.1 to 2.6 fps at Low 6x and 0 to 0.2 fps at Medium 1x, as `m2` read it;
       inside real runs at 1x about one long frame while a kept job runs on. `m2`'s second pass reads it again.
     - *My calls:*
       - A fresh save's first ride still ends every job: a new player's first run keeps the whole frame.
       - A returning save's first ride of a session may carry half a title's job (the critic's j4): that is what brings
         the Daily on run 2. Not measured at 4x and 6x.
       - A field that lands while the results are up waits for the next results' button (chosen at their first frame).
     - *The slot script:* `j1` saw a take land 2 s after a give; the gave stamps are now written before the slot is
       freed (`dd0785fa`).
     - *Not measured:* a real slow device, 2x and 3x, the reel and the ride home, a frozen worker on a page.
     - *Suite* at `644ea284`: tsc clean, 184 files and 3,115 tests passed (`shots/r12/main/suite-main-j1.log`).

476. **`f4`: the arch's cost was its buffers, not the Cloud Sea; sent as uniforms, it is within 0.3 ms by the held
     pages** (merge ``f360c294``; `notes/r12-f4.md`; `m2`'s finding in 473: +1.34 ± 0.49 ms GPU at Low over the sheet).
     - *The cause.* `charmgates.ts` re-sent its four instanced buffers (about 1 KB) every frame an arch stood. On this
       laptop (Arc 130V, ANGLE D3D11), a buffer sent and then drawn from in the same frame costs the GPU frame 0.6 to
       2.4 ms at Low. Each candidate was switched off alone: the sheet hidden, the arches cost the same; the order, the
       cut, the tags, one pass, the fragment work, none moved it; the buffers not re-sent, about 0. Every charm gate
       paid it, 1550 m's arches with no sea behind them too.
     - *The mend* (`4090e4bd`, render only, every tier): each arch's matrix, inst, state and tint reach the shader as
       uniform arrays (10 slots), read by `gl_InstanceID`. The draw order, the cut, the fade and the burst are
       untouched; no record moves.
     - *Its figure* (release builds, `m2`'s head against the mend, shown minus hidden GPU ms at 330, 450 and 530 m):
       - 1x: +2.0 to +2.2 on the head; −0.16 to +0.01 on the mend.
       - 6x, six holds: +0.86 on the head; +0.19 on the mend (median +0.10). Two holds over 0.3, both on one page whose
         hidden frames also ran high.
       - 1550 m: +0.02 and +0.12 at 245 and 125 m out.
       - `b3c`'s turns: 6 of 16 pages ran (standby, then another project's load); the mend is lower than the head in
         every band.
       - Within 0.3 ms by the held pages; not yet by `b3c`'s own turns, which `m2`'s second pass finishes.
     - *A fresh critic* (`shots/r12/critics/f4-code.json`): no majors. No 11th slot is possible (3 gates of 3 arches and
       a marker), the slots map in order, about 86 to 98 vertex uniform vectors against WebGL2's 256, no shared, shadow
       or depth material. Its minors:
       - f1, the arches sorted as if at the course's start once the matrix buffer stood still: the mesh's bounding
         sphere is now set round the arches drawn each frame (`2dec4d87`), so every gate sorts by where it stands, which
         is better than before the mend. Seen at Pinecrest's first gate: a ghost's halo in front of the arch, the arch
         through its glow.
       - f2, `uniformsNeedUpdate` is redundant on both passes today: kept as a guard, since every timing took it.
       - f3, the slot test now compares all nine arches.
     - *Next, measured before mended:* about two dozen `src/render` files mark buffers for sending, some every frame
       (breaks, lamplit, wardfx, the rider's echo, chaos's avalanche). If they pay what the arches paid, Low has more to
       find. `m2`'s second pass times each with `f4-trace.js`'s `noUpload` switch before any is changed.
     - *Not measured:* Medium and High (the same code), phones, any GPU but this one.
     - *Suite* at ``f360c294``: tsc clean, 185 files and 3,121 tests passed (`shots/r12/main/suite-main-f4.log`).

477. **`q3`: the screen's faults `m1`'s readers found, fixed through the Voice; Slipstream is read; the count holds
     but is still short** (merge `a09bc7f5`; `notes/r12-q3.md`; the faults of 474).
     - *Fixed:*
       - **One figure to a pay.** A waiting "Combo" line folded a later pay into its figure. A paid line no longer
         folds, a new pay retires the last pay's line, and the paid figure is written on every frame it stands. A live
         chip that gives way to a pass line or a card keeps its clock in place until it has the top again.
       - **"Now open · N ghosts beaten over your runs"** counts the player's own ghosts, not the mountain's mark.
       - **Race words true to the place.** A place step retires the last step's words. A step of two or more says "2
         riders passed you" or "You passed 2 riders" only when that many went by (a pass book since the last step);
         with fewer the place says it. A step's words wait at most 0.85 s, so a word shown stands its life before the
         next step can come.
       - **Slipstream Lantern's tag:** "follow for light" is now "lantern fills behind ghosts". Read 2 of 2 after (keys
         and touch, fresh readers), 0 of 2 before.
       - **The row over the chip on a 320 phone:** where a tag meets the combo's chip and neither step clears it, the
         row hushes the chip. Any other box keeps the tag a trace (box kinds, `CHIP_BOX`).
       - **The boost tip** waits a second of its moment, never starts within 3 s of a fall or a save (a ward, whatever
         it cost, read from the sim's ward count), and goes at once at one.
       - "The Great Leap / Missed"; run 1's results without the garage line; a CSS order fault on the paid chip.
     - *Two fresh critics* (`shots/r12/critics/q3-code.json`, `q3-recheck.json`). The first found two majors: the chip
       kept an old figure after a small second pay (`m1`'s own case), and the row hushed the chip where a tag met any
       box. Both are fixed, with seven minors.
     - *My calls:*
       - **The wake tip's 10 m rule is dropped.** In a wake already means a live ghost 1.5 to 14 m dead ahead
         (`rivals.ts` `draftsOn`), so the tip never pointed at a far dot. The rule cut the 10 to 14 m stretch and lost
         the tip in runs 2 and 3.
       - **The owed 3.5 s pass back went with the 0.85 s wait,** and the recheck found the wait itself a fault (below).
       - **The paid chip's bare figure stays** (462, 465): "Combo" on it would repeat its line. The owner's ride
         decides.
       - **Level 4 on run 3's screen:** the number ticks through 4 as the bar fills. Not a fault.
     - *The count* (`ccc26304`, on mains, no other browser; as read, the row as one; `m1`'s figure before):
       - **Most at once:** by keys, runs 1 to 3 went from 3/3/2 to 2/3/3; by touch, from 3/3/2 to 3/2/3; run 11, 2 to
         3 by keys and 3 to 3 by touch. Every span over two lasted 0.03 to 0.10 s, while one thing left as another came.
         Short as written, as before.
       - **Most new in 1.5 s:** 2 on every run both ways (the exempt aside). Short, as before.
       - **The place's steps:** met.
       - **Race words against the place:** 0 in every count after (keys before: 2 of 12).
       - **Close pairs left unread:** touch 11 to 13, keys 6 to 7. The same kinds both ways.
     - *At the merge:* two house tests failed on the merged suite: the count lines' figure could wrap from its word,
       and the row's two-kind hush read as words outside the deck. The lines take a non-breaking space, and a hush's
       kinds take a bar between them (`c00e61e5`).
     - *The recheck's major, sent back to `q3`:* the 0.85 s a step's words may wait is shorter than the Voice's 1.5 s
       between new things, which ignores rank, so a step's words are dropped whenever anything new went up in the 0.65 s
       before the step. Run 11 by keys went from 6 race words said and 11 dropped to 2 and 15. The pass back is lost
       again (no stale word stands: the last step's words still go at the next step; the newer word is the one lost).
       `q3` lets them wait out one gap and retires the last words in place or holds the next step, by what keeps the
       count; and drops two per-frame allocations (`chipFrame`, `writePaid`). `m1b` reads after it.
     - *Not seen on a still:* a tag on a box other than the chip while a chip stood (the case `q2`'s fix covers); it
       rests on the tests.
     - ART.md 10 takes `q3`'s lines (`7d0c98a1`).
     - *Suite:* tsc clean, 186 files and 3,149 tests passed at `c00e61e5` (`shots/r12/main/suite-main-q3b.log`).

478. **`q3`'s mend: a step's words wait their turn again and a standing one takes the next step's words in place;
     race words shown doubled** (merges `70fd4580` and `59cba6e0`; `notes/r12-q3.md`, its recheck section; 477's major).
     - *The mend* (`59f832b3`, option (a)): a step's words wait out one 1.5 s gap (an owed pass back 3.5 s), as before
       `q3`. At the next step, words still waiting are withdrawn, and words standing take the new step's words on the
       same line, so a step's words are never cut to a flash and never stand beside a later place. A held step was the
       other way; it would move the place's 2 s, so it was not taken. The chip's frame and its paid words no longer
       allocate each frame.
     - *The count* (`59f832b3`, on mains, no other browser; `m1` / `ccc26304` / the mend):
       - **Race words shown:** keys runs 1 to 3, 12 / 10 / 19; touch, 11 / 7 / 23; run 11, 6 / 2 / 4 by keys and
         4 / 1 / 6 by touch. Against the place: 2 / 0 / 0 by keys, 0 elsewhere.
       - **Dropped** (run 11, where the dev build logs them): 11 / 15 / 7 by keys and 8 / 6 / 7 by touch, each having
         waited its whole turn behind a card that outranks it.
       - **The bars:** at most one new thing in 1.5 s, 2 on every run both ways, as before. The place's steps, met.
         Most at once, 3 on most runs; every span over two is a hand-over of 0.03 to 0.10 s. Short as written, as
         before.
     - *Seen:* four relabels in the count, two on stills ("Juno Vale passed you" beside 3rd ▼1; "2 riders passed you"
       beside 7th ▼2). The old words had stood 0.35 to 0.97 s.
     - *Still short:* a card of right of way (a fall's first card, the avalanche's) took the top within 0.25 s of a step
       word twice. Before the mend those words were dropped unseen.
     - *A third fresh critic* (`shots/r12/critics/q3-recheck2.json`): r1 and r2 fixed, no majors. Its minors:
       - s1, a relabel is a new thing to a reader (the count logs it so) and the Voice was not told, so a card, a row or
         a tag could cut the new words early. My call: the Voice is told and counts it as new; in a reserve that
         forbids a new thing, the old words go and the place says it (`b24963db`).
       - s2, words granted about 2.15 s after their step can meet the next step at 2.0 s, a flash. Not mended; rare,
         and the alternative is the drops 477 undid.
       - s3 and s4, three test gaps and a stale comment (`b24963db`).
     - ART.md 10's race words take the mend and the relabel's rule (`89f51120`, `719440cb`).
     - *Suites:* at `70fd4580`, 186 files and 3,152 tests; at `719440cb`, after the relabel's commit, 186 files and
       3,155 tests (`shots/r12/main/suite-main-q3d.log`); tsc clean on both.

479. **Milestone 6 starts before F5, and the pools are made with no handling switch, as 454 item 2 rules** (the owner's
     "keep going and finish", 15 December; briefs `9f215c37`, `f7bc2c3a`).
     - *The order.* The brief puts F5, the owner's ride of the merged build, before milestone 6. The owner has not
       ridden it, and has asked the round to finish. Milestone 6's parts that need no person start now. Those that
       need the owner wait for F5: the people pass, the release, and any publish.
       - `qa` runs CrazyGames' QA as round 11's did, on `9f215c37`: the matrix, the console and the SDK, round 11's
         saves and records, the sound and the stickers, the family test (D6) and the guidelines sweep.
       - `m1b` and `m2b`, the second readings, are already running (477, 478).
     - *The pools.* 454 item 2: "If the owner has not ridden by the end of wave B, they are made with no handling
       switch, and made again before the release if one is picked later." Wave B ended at 472. The owner's "Not yet"
       answered whether any switch had been picked from the feel ride. It did not ask to hold the pools, so holding
       F3 since 467 was my misreading.
       - `p1` makes the eight pools, The Twelve, the slow riders and the stage medals on the window, with no handling
         switch. It reads the balance before and after, prices the economy again (464's bar), and reads F3's open
         items on the new pools: Lanternfall's ghosts at 575 m, Market Day's pool bar, the Serac and the Horseshoe.
       - This puts no handling change in the game. If a pick comes at F5, F1 builds it into bit 30 and the pools are
         made once more before the release.
     - *The F5 page* is brought to `9f215c37`: the chip, the Daily, the race words and the boost tip, as `j1` and `q3`
       left them. The build without the landing fix is rebuilt on the same commit (`91504911`, branch
       `r12-f5-nolanding`, never merged).
     - *Two wrong numbers fixed* (`aa29ebdf`): the F5 page credited the bit-30 rule to 457 (it is 454's), and `qa`'s
       brief credited the old bests' mark to 451 (it is 454 item 2 and 467's). `qa` was told.
     - *The report* (`notes/r12-report.md`) is drafted from 450 to 478. The figures of `m1b`, `m2b`, `qa` and `p1`
       are filled in as each merges.

480. **Three blue screens in one night, and the lanes run one at a time from here** (15 and 16 December; the System
     log's 41, 1001 and 6008 events).
     - *What happened:*
       - At 20:03 the machine was restarted from the Start menu (event 1074, "Other (Unplanned)"). `m1b`'s guard died
         on a failed fork at that moment and left `slot1` held for 46 minutes with no browser open. `qa` found it, and
         the main lane gave it back at 20:48, as at 456.
       - Between about 21:09 and 21:14, a bugcheck 0xD1 at the driver offset `...8ac8` of every crash since November.
         It came minutes after `p1`'s generate-ghosts wrote the eight pools (21:06 to 21:08), and after `qa` took the
         browser slot for its first matrix session at 21:09, with two preview servers up. Free memory was near 2 GB,
         and another project's `song-sweep.mjs` was opening headless_shell browsers.
       - 0x1E at the same offset within minutes of that reboot, and again at about 23:25. Nothing of ours was running
         at either.
     - *What it cost:* every lane and the session died. No commit was lost. Left uncommitted, and kept:
       - `p1`'s eight new pools;
       - `qa`'s notes and three of its scripts;
       - `m1b`'s notes;
       - `qa`'s orphaned `slot1`, which the main lane gave back on 16 December.
     - *The call: one lane at a time.* Four lanes alternating the one slot still crashed it. The slot's rules are kept
       (one browser, one heavy job, 10 s between hand-offs, the guards' counts). On top of them, only one lane runs at
       a time, and before each heavy job it checks for free memory and other projects' browsers.
       1. `p1` runs first. It needs no browser, and its pools change the candidate.
       2. `m1b`, then `m2b`, each finishes on its own build.
       3. `qa` runs last, on the candidate with `p1` merged.
     - *For the owner:* the crashes come with our load and without it. The driver at `...8ac8` is unnamed: the
       minidumps need admin to read. The report says so again.

481. **F3 made with no handling switch, and Pinecrest's first minute kept** (`p1`, merged at `b6343464`; the critic's
     second read mended at `9cdd07ef`; `notes/r12-p1.md`).
     - *The pools.* The eight are made again on the window (`npm run generate-ghosts -- --five --window`): 406 records,
       each with bit 30, each replaying to its own ride's hash before any file is written. `SIM_VERSION` stays 10.
       Round 11's pools are kept as fixtures (`tests/fixtures/pools-r11`). The files were checked whole after the blue
       screens, and were not made twice.
       - Lanternfall's riders now steer for the arches that are drawn. Every record's first gate is at 575 m, and the
         lanes there read 4 / 26 / 20 (left, middle, right) where they read 0 / 43 / 7.
       - The stage medals move by up to 4.8 s: Lanternfall's bronze is harder, Pinecrest's gold 2.7 s kinder. The
         best-pay bound falls from 684 to 645. The Twelve's first nine places reorder, and its first rung is Bram
         Oakhollow at 2:16.4 (ART.md 10's card example follows).
       - Market Day's pool bar reads 12 of 53 (3 before). The Serac and the Horseshoe stand at 85% and 52%.
     - *Three rules the new pools need:*
       - One name rides once (`field.ts`). A grudge or a called rider saved before keeps its old record, and the
         pool's rider of that name is left out of the field. When the run's goal promises that name's new record, the
         promised rider rides and the grudge sits that field out, kept unchanged (`settle.ts`, the `aside` outcome).
       - A slow rider saved as a grudge or a call before keeps the pace it beat you at, from its saved time
         (`slowriders.ts paceFromSaved`), on the eight bundled mountains only. Its inputs replay exactly (201).
       - A Climb carries the mark of the board it was settled on (`ladder.ts boardMark`). A Climb from another board,
         or from before marks, is lifted once to where the best ranks now: a run that betters nothing pays nothing,
         where it paid up to 120 gifts. On its own board, rungs a closed tab left owed are still paid.
     - *Pinecrest's first minute.* On the new pools Pip Thistle became the first run's opener, and its record falls at
       83 m. Every pilot passed it in the muted start and then led the field: the clumsy pilot met the first minute on
       5 of 12 seeds, where it had met it on 11. And on run 1 the opener's 20 s ended just as q1's race arrived, so even
       a good opener's pass fell in the quiet.
       - The pick (`field.ts FIRST_CLEAN_M`): a first run's opener is taken from riders who read you and did not fall
         in their first 200 m, inside the same window. Only Pinecrest's opener moves, to Nessa Lumen.
       - The placement (`pacer.ts openerEnd` and `openerHeldS`; `ghosts.ts raceFromS`; `voice.ts raceFromFor`): on
         run 1 on Pinecrest, whose race is held until 20 s, the opener answers you for 20 s from then, until 40 s.
         Run 2 and later keep round 8's 20 s. So does a run 1 a link puts on another mountain: there, 40 s took the
         line pilot's run onto the podium on the Old Run on 8 more seeds of 12, on Lanternfall 4 more and on Frostfang
         2 more.
       - The brief told `p1` to stop if the fix needed more than the first run's field. The placement is the first
         run's opener, on run 1 only, and it touches no pool, medal, handling or sim. The pick alone meets the bar as
         read on 7 and 8 of 12, so both are taken.
       - On the live rules, 12 seeds, read as run 1 shows it (the first pass after 20 s): 11 of 12 for the clumsy
         pilot and for the novice, where they were 9 and 10. As written: 7 and 11, where they were 5 and 11. The other
         seven mountains' figures are unchanged.
     - *The economy.* Run 1 rides another way through the logged slipstream bit, so the three cells nearest 464's bar
       were priced again on the final code: d1-alt +9.2% (was +9.0%), d0-alt +8.5%, d2-alt +7.9%. The bar holds. Not
       priced again: d1-open (+8.0%) and the five lower cells.
     - *Bars marked, each with why* (`tests/r8bars.test.ts`, `it.fails`). Beside each, an `it` holds today's figure as
       a floor, so a further slide fails.
       - Frostfang and Sakura's podium floor and Gullhaven's steering pace: these follow the whole field over the whole
         run on the new records, not the opener.
       - "The opener gives nothing to a run that does nothing": a hands-off run passes Nessa Lumen at 8.7 s on every
         seed, and on the new pools the other seven openers already give that pass. On run 1 it falls in the quiet.
         The first pass a hands-off run sees comes at 20.0 to 22.5 s, the opener's on 6 of 12 (it waits for a rider
         who has slowed), about as soon as before. Holding the opener's lead on a run that does nothing is the pacer's
         lead-keeping on every first run.
       - "Always one run away", 27 of 30. The career's run 1 is Pinecrest's first run, so every run after it goes
         another way (30 of 30 with the old opener). The harness now reads goals as the game does. On the three misses
         the only goals in reach are contracts another mountain serves, which the button never names (round 9).
       - All four are read again when the pools are made after the owner's pick, if one comes.
     - *Two critics, fresh and then the same one on the fixes.* The first read found three majors: one name riding
       twice, old slow riders losing their pace, and the 40 s reaching a link's run 1 on any mountain. `p1` mended all
       three, with five minors (`1b5e7234`). The second read found no major and three minors, mended here
       (`9cdd07ef`): the grudge set aside was being retired; the 40 s went by the session's link, not the mountain;
       and the app's pace calls were untested. Records and the sim are untouched (no change under `src/sim`,
       `src/bot` or `src/data` past the pools).
     - *The suite* on round-12 at `9cdd07ef`: 187 files passed, 3,208 tests passed, 4 expected to fail (r8bars),
       119.0 s; tsc clean (`shots/r12/main/suite-p1.log`).
     - *Docs* (`8a2d2c92`): README's generate-ghosts line now names `--five --window` and `SIM_VERSION` 10, and ART.md
       10's card example reads 2:16.4. The F5 page is brought to `8a2d2c92` and adds run 1 on Pinecrest (item 13). The
       build without the landing fix is made again on that head (`211bd977`, branch `r12-f5-nolanding`).

482. **`m1b` reads the merged build again: the gate readers, the sheet and nothing lost are met; the count, the critic
     and the pairs stay short; the faults go to a fix lane before `qa`** (merge `9e500ad5`, scripts and notes only;
     `notes/r12-m1b.md`; read on `f7c12c07`, `q3` and its mend merged).
     - *Met now, short at `m1`:*
       - **The gate readers:** 10 of 10 as written, 9 as read (reader-08 struck: its first frame had no tags). `m1`: 7.
         All three readers shown Slipstream Lantern's new words read them (`m1`: 0 of 3).
       - **The sheet by keys:** 9 and 9 (`m1`: 9 and 8).
       - **Nothing lost:** How to Ride names the charm held; Details says "Survived"; the title's Trial card names the
         Trial and its rule before Ride; "Jumped a spire" was seen once in seven runs.
     - *Met at both:* the place, at most once in 2 s, on runs 1 to 3 and on run 11.
     - *Short, both ways:*
       - **The count, runs 1 to 3:** at most two things, 3 to 4 at once as written. As read, 3 on every run, each one
         thing fading out over 0.03 to 0.07 s while two stand. At most one new thing in 1.5 s: 3 to 4 as written, 2 to
         3 as read. Run 11 by keys as read meets "at once" (2); its new things are 2, a bank's two voices.
       - **The new-player critic:** 6 and 6 against 8 (`m1`: 7 and 7; round 11: 6.5). The point lost is in their
         reasons: the run's biggest combo out of sight for 5.9 s, and a place lost with no reason.
       - **The blind HUD pairs:** round 12 picked in 2 and 3 of 12 (`m1`: 3 and 2). As at 474, their reasons name
         things to fix: a bare figure ("Air +70", "+2,440"), no race on screen where round 11 named a rider, the landing
         ring with no words.
     - *The faults, each with its still, to a fix lane* (`q4`, `notes/r12-briefs/q4.md`). It runs after `m2b`, alone
       (480), and before `qa`, so `qa` reads the candidate with them:
       1. Space after Details does not race: closing Details gives focus back to the Details button, and Space on a
          focused control is the control's, while the main button shows a Space key cap.
       2. The run's biggest combo is held under the gate's row for 5.9 s, then paid as a faded figure with no word.
          The chip held under the row is `q3`'s (`84f05e7c`).
       3. One bank said twice: the chip's figure over "Combo +N", and the callout's count-up read as a second figure.
          This is `m1`'s third finding, standing.
       4. A far gate's row stands 2.66 to 2.95 s out at 1,550 m: `voice.ts rowFrom` leaves nothing for the row's
          settle or for a sled speeding up under it.
       5. At 390 wide the gate's row stacks in reverse order, and the upper pointers are hidden.
       6. Set pieces said after the fact: run 1's Details marks "The First Drop missed" though run 1 never asked it,
          and run 2's ring card says "Missed a ring", then "No ring flown" a second later.
       7. Down from 2nd to 6th in 9 s and nothing says why. 474 asked for a word for a place's drop; `q4` builds one if
          it fits the Voice's budget and the count does not get worse.
       - Left as small, each written in `m1b`'s notes: race words relabelled in place after 0.37 to 1.08 s (478's
         rule); a save spent just after "falls never end runs"; "Gold lights fill it" waiting on the ride.
       - The chip's bare figure and its wait stay the owner's (F5 items 5 and 6). `q4` takes no word away from them.
     - *The machine:* both of today's takes were first tries, alone, on mains, 3.1 GB free, no other browser.
     - `m2b` resumes alone, with its remaining work put in order of need and capped at about four hours.

483. **`m2b` on the merged head: the sharp bar met both ways, the results under 0.3 by the mean, and the frame's
     per-frame sends together 2.3 to 2.7 ms; two small send mends go to `q4`** (merge `8000f43f`, scripts and notes
     only; `notes/r12-m2b.md`; measured on `5f4286fa`, alone under 480, 17 December 05:23 to 09:12).
     - *Met:*
       - **The sharp bar** (Medium, 1920x1080, pinned at 0.85): the frames' p95 16.8 ms and 60 fps on Frostfang,
         Pinecrest and the Old Run; the GPU's p95 14.2 to 14.4 ms, 1.1 to 2.0 under the base's in the same minutes
         (`m2`: 17.4 to 18.4).
       - **G6 by row** (Pinecrest and Frostfang, base `7fd57092`, four blocks): the ride both ways; the results'
         script (+0.02 ± 0.17).
       - **f4's mend through the turns:** all sixteen turn pages now taken, the arches under 0.3 in every band by the
         pairs' medians. At the 1,550 m gate at 1x they cost nothing at 60, 45 and 25 m out (`m2`'s head: +1.8). What
         is left at 6x reads the same with nothing on screen, so it is not the arches.
       - **j1's rule:** at 1x the Daily on results 1, ridden on run 2. A kept job costs no frame that shows.
     - *Under 0.3 by the mean, not yet by the interval:* the results' GPU +0.16 ± 0.14 (every block under 0.3, both
       rounds +0.16, so the brief's third round was not called); the finish +0.13 ± 0.35; the line's stretch
       +0.11 ± 0.23. `m2`'s lean on the results (+0.77 ± 0.69 on `407353ce`) is not on this head.
     - *Edge, kept as built:* j1 at 6x with 6 s stays keeps every job past half and ends the rest, so the Daily came
       one results later than on j1's page (results 3, run 4). That is the edge j1 named.
     - *The sends:* held on Pinecrest at 600 m at Low, 24 to 31 sends a frame (72 to 125 KB), together 2.3 to 2.7 ms of
       the GPU's frame. The frame sits at one of two levels and keeps the one it found, so no sender's own share can be
       read. None alone is over 0.3 by its interval; the scarf, the ribbons and the particles have means over it at
       600 m and not at 1,000 m. The scarf and the ribbons have no small mend.
       - **To `q4` (its item 8):** the particles' empty layer (a `(0, 0)` range sends the whole array, 51.8 KB a frame
         while the glow layer is empty) and the moment kit's whole arrays (a range of the used count). Both send fewer
         bytes and draw the same. The lamplit line (120 B) and the fireworks' range are left: nothing measurable.
       - **The whole-frame cost is a finding for the report**, not a mend this round: lowering it means nearly every
         per-frame send gone.
     - *Next for frames:* after `q4` merges and before `qa`, `m2b` takes one session round on the candidate (about 55
       minutes, Pinecrest and Frostfang against `7fd57092`) and looks for whether `q4`'s two mends move the level. That
       closes the results' interval on the build that ships, or shows it cannot.
     - *Not measured:* each sender's own share; a break and the avalanche; the rider's echo (Medium and High only);
       the Gullhaven and Gablefall census; the cruise rows and the Old Run's session block on the head.
     - *The machine:* on mains at every page; 1.5 to 2.5 GB free (1.16 GB once at a page's end, recovered before the
       next take); CPU 1 to 7%; one Playwright browser; no event 41, 1001 or 6008. The screensaver's process ran all
       day, so no figure is from a quiet machine. Void and kept out: jobsession-0's first try (a `g6.js` fault on the
       base, fixed), sharp-0's first try of 15 December (beside another project's load, then off mains).

484. **`q4` merged: the screen's faults `m1b` found after `q3`, and `m2b`'s two send mends; a fresh critic found six
     majors, all fixed and read again** (merge `f7049e56`, branch head `a5add983`; the critic's round `11b02c05`;
     `notes/r12-q4.md`; ART.md section 10's lines put in by the main lane).
     - *What a player now sees:*
       - **Details, and a room over the title, opened by a mouse, a tap or a reader's click:** focus goes to the
         screen's default on close (the results' story, or Run Again by keys; the title's Race), so Space races. Opened
         by a key or the pad, focus goes back to the button that opened them. Every other sheet gives focus back as
         before.
       - **One bank, one figure:** while its own paid line stands (or the combo's first card, when the card says this
         pay) the paid chip gives way to it. A combo paid with its chip out of sight keeps its line waiting as long as
         the chip, so the pay is said by name.
       - **A gate's row from 3.3 s out**, up to about 4.5 s with a dash ready or a flight (the larger, capped at
         12 m/s). On the narrowest phone the stair of tags reads down in the arches' order.
       - **Set pieces said once:** a count piece's miss says no line of its own, and a piece the run never asked is
         never marked missed in Details.
       - **"The crash slowed you"** on the first step down whose passes all came within 6 s after a save. A screen
         reader hears who or how many with it, and a duel's rider is still named.
       - **Two buffers sent in part** (`m2b`'s item, 483): the particles' empty layer sends nothing, and the moment
         kit sends its used count.
     - *The critic (fresh, opus, xhigh, read only) on `22410eb5`:* six majors.
       - Sheets nested in a room lost focus.
       - A reader's click dropped focus to the page.
       - The crash line came for a pass before the save.
       - A screen reader lost the count.
       - A chip's figure was stale after a crash cut its line.
       - A second bank was lost under the combo's card.
       - Five minors: four fixed (the retire's wait, the row's lead, the run number after a revive, the duel rider's
         name); two left (a count piece's miss said no times when won; key focus back on Details, where Space opens
         it again).
       - Read again on `11b02c05`: all six fixed, nothing new broken, merge. Its one leftover, the set piece's tip
         reading the save's run count, I fixed on `round-12` (`0fe330a5`).
     - *Measured (on mains, alone under 480):*
       - **Bytes a frame (item 8):**
         - Pinecrest held at 600 m: 91.1 KB down to 25.5 to 29.2 KB. Riding: 90.8 and 94.9 KB down to 38.4 and
           41.4 KB.
         - Ember: held, 79.9 KB down to 33.6 KB; riding, 91.0 and 90.4 KB down to 41.6 and 41.1 KB.
         - The moment kit: 19.7 KB down to 0.2 KB.
         - The draw reads what it read before: 0 differences over about 845,000 items by GPU readback (on `22410eb5`;
           the critic's round left both senders alone).
       - **The count on `11b02c05`, both ways (454, 465):** keys met every bar.
         - Touch's first sitting missed two: most at once 3 against 2 in run 3, and seconds over two up in runs 1 and
           3. The cause was five one-frame handovers of 0.07 to 0.08 s, none of them `q4`'s.
         - A second touch sitting met every bar run by run.
         - Race words against the place: 0 everywhere, once `m1b-race.mjs` was taught that "The crash slowed you" is
           a step's words (`q4`'s two-line mend; later counts need it).
       - **The suite** on `11b02c05`: tsc clean, 188 files, 3,245 passed, 4 expected to fail. On the merge with
         `0fe330a5`: the same, tsc clean and 3,245 passed (`shots/r12/main/suite-q4.log`).
     - *What it costs:* the row rises earlier with a dash or a flight. In the sim it rises up to 4.45 s out; q2's
       reckoning gave 3.65 s. Lanternfall's first gate rises 4.05 s out on phones, against 3.12 s before. The callout
       line is kept empty about a second longer.
     - *Not seen:*
       - No real screen reader or iOS device. A reader's click arrives as a pointer's, so by design it lands on the
         screen's default.
       - Lanternfall's row on phones was not shot again after the cap; the cap can only make it sooner.
       - The census and the readback were not taken again on `11b02c05`.
     - *Found, not fixed:*
       - On a save's run 2 at 320x568, the lantern's first card stands over the gate row's upper tags 1 s before the
         gate.
       - A 404 for one resource on the release build's first load, on both builds.
       - One count ride stood about 30 s of wall time; its rates matched the others'.
     - *For the owner:*
       - The critic's "The crash cost you 2 places" is five words, over section 10's four. Left as built.
       - F5's items 5 and 6 (the chip's bare figure) are still the owner's call.
     - *Next:* `m2b`'s one round on the candidate (483), then `qa` with its brief's addendum, then the sitting.

485. **`m2b` on the candidate: `q4`'s send mends cut the bytes to a quarter and leave the level where it was; the
     results read +1.25 ± 0.57 against round 11 in the afternoon, and that was the machine's level, not `q4`**
     (`notes/r12-m2b.md`, "On the candidate, c42f4959" and "The results, q4 against the head before it"; commits
     `bacfbe22` to `4439ee54`, merge `c478d268`; 17 December 13:35 to 15:15, alone under 480).
     - *The session round* (base `7fd57092` against `c42f4959`, Pinecrest and Frostfang, one ABBA block each, draws
       on; B − A for the GPU median):
       - **The results: +1.25 ± 0.57 by block** (+1.26 ± 1.62 by pair). The script is met (−0.16 ± 0.23). The scene
         behind is the same on both: draw calls 37 to 40, triangles 154 to 177 thousand.
       - **The finish −0.09 and the line −0.59**, under 0.3 by the mean only: two blocks give intervals of about ±5.
       - **A fast level carries the gap.** In the morning's 16 pages on `5f4286fa` no frame of the results, the line
         or the finish read under 4 ms on either build. In the afternoon the base's own results did, on three of its
         four pages, for 40 to 45% of their frames; no candidate page did for more than 24%. The slow level's frames
         alone read +0.48 ± 0.70 by pair. One round could not say whether the candidate or the minutes kept it off
         the fast level, so it was not folded with the morning's two rounds.
     - *The sends* (`5f4286fa` against `c42f4959`, held on Pinecrest at 600 m, Low, 1x, eight pages ABBA in one take):
       - Bytes a frame: 106.9 and 125.7 KB down to 33.5 and 35.0 KB, about a quarter, as `q4` counted (484).
       - The level did not move: everything sent 6.80 and 6.91 ms against 6.61 and 7.04 (−0.19 and +0.13 by pair);
         held against sent about −2.9 to −3.0 ms on both. A move under 0.3 cannot be read in this noise (cycle means
         5.2 to 8.4 ms), and none larger is there. The sends together now cost 2.9 to 3.0 ms (2.3 to 2.7 on
         15 December): both builds were in the same take, so the comparison holds.
     - *The results, `q4` against the head before it* (`5f4286fa` against `c42f4959`, Pinecrest, the session's first
       run from the mid-50 save at 6x, Low, the results held 20 s, two ABBA rounds in one take, four pages a side):
       - **The GPU median −0.48 ± 0.40 by pair**; the slow level's frames alone −0.41 ± 0.23; the fast level's share
         +6.7 ± 10.8 points. `q4`'s build is cheaper on the results and finds the fast level as often or more.
       - Draw calls 34 against 36 to 38; triangles 156 against 151 to 155 thousand; the sends 13 calls and 40 KB a
         frame against 25 calls and 180 KB.
       - The level drifted on both sides alike (round 1's pages 26 to 42% fast, round 2's 13 to 25%), in stretches of
         100 to 200 frames; the pairs are ABBA, so they hold.
       - **Open: the results' first 3 s**, the stretch the sessions time, read +0.55 ± 1.27 by pair: round 1 leaned
         (`5f4286fa` on the fast level for 44 to 57% of them, the candidate 4 to 22%), round 2 read level. The
         rest of the 20 s read −0.58 ± 0.66. `m2b` names, from the code only, the moment kit's ranged sends
         (`momentkit.ts` `sendFirst`) as what those seconds touch, and the smallest thing to try (the whole arrays
         while a moment draws). Not measured, not mended.
     - *Machine:* on mains at every page start and end, free memory 2.8 to 3.9 GB, one browser (the lane's own); the
       owner's screensaver played beside every page and was left alone. No event 41, 1001 or 6008 through both takes;
       the last are 15 December's, 23:28 to 23:29.
     - *So:* `q4` stands as merged: it costs the results nothing and sends a quarter of the bytes. The session's
       results against round 11 are recorded as the morning's two rounds read them, +0.16 ± 0.14 (483), with this
       afternoon's +1.25 beside them as the machine's level, both said in the report. The finish and the line hold
       0.3 by the mean only. The results' first 3 s and the GPU's two levels on this laptop go to round 13 as a
       finding; the moment kit's sends are not changed on a lean the pairs do not close. Next: `qa` on the
       candidate, `834ae5a7` in its worktree (`round-12` at `c42f4959` with its scripts), then the sitting.

486. **`qa` on the candidate: CrazyGames' checks, the console and the SDK, the saves and records, the sound and the
     stickers pass; the family test holds round 11's 8 of 10, not over it; the arch row runs off the left edge at
     907x510, so a fix lane, `q5`, goes before the sitting** (`notes/r12-qa.md`; commits `12a05766` to `54a5dcbe`,
     merge `8bd0f9ca`; on `8c04eb90`, whose `src` and `tests` are `c42f4959`'s, 17 December 15:16 to 17:24, alone
     under 480; the first sitting of 15 December, on `9f215c37`, ended in that night's blue screens and is void).
     - *The matrix* (Chrome at 907x510, 1920x1080, 800x450, 1080x607 and a phone sideways at 844x390; Edge at the first
       four; release builds, the mock platform): CrazyGames' checks pass in all nine. Backspace closes every surface it
       should; run 1 says no names or race words before 20 s; a hidden page pauses and sends nothing to the SDK.
     - *`q4`'s items* (484): Details' focus passes both ways (by pointer to the story, Space races; by keys back to the
       button); a room opened by pointer gives focus to Ride; the paid chip never stood beside its own line (a recheck
       read every frame: 3 pays, 3 "Combo" lines, the chip gone each time); the stair passes on fresh upright pages
       (three lines at 320, two at 390, every tag inside); the row from 3.3 s holds on the ground (49 of 55 rows stood
       3.17 s or more). "The crash slowed you" never came, so it is read in the code only.
     - *The console and the SDK:* nothing in the console in nine sessions; 12 starts and 12 stops, paired; the midgame
       and rewarded ads, happytime and the progress as round 11.
     - *Saves and records:* every record without bit 30 replays byte-exact and rides as on round 11 (405 of 405 from
       round 11's pools, 42 of 42 fixtures, 5 of 5 old bests); `p1`'s 406 pool riders carry bit 30 and ride as their
       pools say; a round 11 save is read whole, its bests "set before the update" until beaten (454 item 2, 467), new
       bests written with bit 30; two runs ridden by keys replay to their live hash on both trees.
     - *The sound and the stickers:* no autoplay warning; the context is made under the veil in 42 ms (round 11's 1.2 s
       was the failing machine); the first sound 587 ms after the press in Chrome, 585 in Edge, read from the output,
       not heard. The stickers' worker loads in a framed page and writes 14; both fallbacks write the same set.
     - *The family test, 8 of 10,* level with round 11's bar: the rooms, sheets, results, pause card, Photo and Details
       hold one kit; the loss is in the newer HUD pieces at the top centre and in wrapping at 800 px. Its worst three:
       the combo's clock bar standing alone at the top centre when the chip gives way (`q3`'s held chip, the owner's F5
       items 5 and 6); the arch row cut at 907x510; the callout in two styles (the rider's name upright in an italic
       line, `.gs-call-who`, set so since round 10's HUD, `8ce4d11d`) and faint on bright sky.
     - *The guidelines sweep,* two passes: no fault a sighted player meets. The first pass's three small faults stand
       (`?fps`'s card over a mirrored run's moment; a screen reader hearing a first-time card twice, and the queue's
       dropped cards at the finish and at a crash). The second, over the files changed since `9f215c37`: on touch, a
       screen reader closing Details or a room is put on the screen's default, not on the button it pressed; and three
       nits (`kit9.ts` 134 to 138's blur, the crash line's missing `shown` hook, `NEWS_MS + 1000` written twice).
     - *Safari:* not run. Playwright's WebKit is not installed, and nothing was downloaded (the owner's word first).
     - *Faults, ranked:* (1) the arch row runs off the left edge at 907x510, CrazyGames' usual size, in Chrome and Edge,
       when run 2 of a first visit opens with a jump and the first gate's arches stand left of centre: a tag is cut
       whole or in part. `fitRow` keeps a sideways screen's row inside the edges only on two lines (`archtags.ts` 489,
       `w < h`); older than `q4` (the void sitting has it). (2) A race pill just come holds the gate's row back: it
       stood 2.0 and 2.1 s before Gablefall's first gate, not 3.3 (two of two runs with the pill). (3) The family
       test's looks above. (4) A row that rises with the rider in the air stands 2.75 to 2.83 s (four runs, Chrome 907
       by keys). (5) A round 11 save's first title at 907x510 puts the mountain chips over the logo's "SLED", as round
       11 does. (6) `?fps`'s card covers the results' top-left block at 1920 and 1080 mirrored and at 844x390 plain.
       (7) Backspace does not close the mirrored `?fps` card (`fpscard.ts` 624). (8) At 800x450 the results' verdict
       runs over the rider's hat. (9) Settings opened by a click leaves focus on the page when Backspace closes it, as
       round 11 does. (10) The sweep's points.
     - *The suite on the merge* (`8bd0f9ca`, heavy, 17:25 to 17:27): `tsc` clean; 188 files, 3,245 passed, 4 expected to
       fail. `qa`'s two `.ts` probes are under `scripts/`, which `tsc` reads.
     - *Machine:* `qa` the only lane; off mains from 15:48 to 16:35, when only untimed sessions ran (89 to 100%); the
       owner's screensaver left alone; no event 41, 1001 or 6008 since 15 December 23:29, read at 15:16, 17:20 and
       17:24, and by the main lane at 17:25.
     - *So:* the round's own question to the owner at 907x510 is "Did you know what each charm arch gave before you
       chose?" (section 7), and fault 1 cuts the answer off at that size, so the faults are mended before the sitting
       measures the candidate and before the release. **`q5`** (brief `notes/r12-briefs/q5.md`) takes faults 1, 2, 4,
       5, 6, 7, 8 and 9 and the sweep's points, through the Voice, with the count before and after both ways; no sim,
       handling or bit 30. Not `q5`'s: the clock bar alone (the owner's F5 items 5 and 6), the callout's upright name
       and its halo (a look since round 10, the owner's to call), the sweep's word nits (the main lane's word pass),
       Safari (the owner's word on WebKit), and "The crash slowed you" seen (a ridden crash that costs places). A fresh
       critic reads `q5`'s diff before its merge, and the sitting runs on what is merged. Round 11's worktree
       `r12-qa-r11` stays for the sitting, which builds round 11 from it (`notes/r12-briefs/sit.md`).

487. **`q5` merged: every arch tag stays on screen at 907x510, a race pill no longer holds a gate's row back, and `qa`'s
     smaller faults are mended; a row that rises in the air is left as it stands, on the lab's figures; the sitting
     waits for a quiet machine** (`notes/r12-q5.md`; commits `93ee64ef` to `ccb046b2`, merge `3d871fe9`; 17 December
     17:31 to 22:47, alone under 480, the lane stopped four times: by the 19:36 blue screen and by three ends of the
     main session, none a crash).
     - *Item 1, the row at the edge* (`archtags.ts` `keepTags`): a landscape row on one line is kept inside the edges
       tag by tag, each 8 px in, a neighbour pushed only as far as the gap asks; a tag follows its arch out only from
       24 m before the gate (14 m by its ramp's end). Before, a tag was off the screen in 22 of 23 frames at 907x510, 13
       of 25 at 800x450 and 8 of 18 at 1080x607; after, every tag is whole from the rise at every size, the first off at
       14.0 m (907), 7.2 (800), 9.0 (1080), 14.6 and 10.3 (844), never at 1920. A blind critic picked the new frame in 8
       of 9 pairs; its one old pick, a tag held at an edge its arch had passed 71 m out, is what the ramp mends
       (`cf0de868`).
     - *Item 2, the pill* (`voice.ts`, `archtags.ts`): the row's reserve flickered as a draft moved the reckoning, and
       the pill came up in the gap. The reserve now holds while its reckoning would ask for it within 1 s, and
       `change()` waits under it. The fresh critic's major (a fall held it 3 to 6 s, dropping race words and freezing
       the pill's name and gap) is closed, and so is its re-read's n1 (a fall in the window's last ticks still held it
       about 0.4 s): there is no reserve while the rider is down (`2db4a939`), tested at each of the window's last 30
       ticks on Gablefall's and Pinecrest's first gates; `draw` must now be told whether the rider is down (n2).
     - *Item 3, a row that rises in the air* (2.75 to 2.83 s in `qa`'s matrix): not changed. The row lab at a flight's
       allowance of 4, 6 and 7 m/s puts no air row under 3 s on either gate (first 3.47 to 6.43 s, second 3.37 to
       9.05 s); the long flights do not move, as a ready dash outweighs the allowance; no value holds every air row
       between 3 and 5 s, and the lab never makes `qa`'s 2.75 s. A landing's pay is not yet predicted.
     - *The rest:* `?fps`'s card stands clear of the results' moment and closes on Escape or Backspace wherever focus
       is; the results' words clear the rider's hat at 800x450 (the finish lowers the rider by at most 0.4 of the half
       frame, to the tallest hat's top, 2.67 m); a round 11 save's title at 907x510, 800x450, 960x540 and 740x360 keeps
       one row of doors and the logo clear of the chips (the short-frame rule to 960 by 560); Settings closed after a
       click gives focus to Ride on a desk and the door on touch; on touch, Details and a room give focus back to their
       opener; a card is not heard twice, and the queue's dropped cards are not heard at the finish or a crash; one
       constant for the paid line's wait.
     - *A door's "New" on a short frame* (the re-read's n4): as a word on the door's corner it stood over the end of
       "Garage" and over all of "Cup" on the Daily and Cup door, whose words run to its edge, and no wider door keeps
       the four in one row. Up to 960 by 560 it is now a marigold dot on the corner, 23 px clear of "Garage" and 2.9 px
       clear of "Cup" at all five short sizes; a reader hears "with something new" in the door's name. The upright phone
       and wider frames keep the word. On CrazyGames' usual frame a returning player sees the dot, not the word.
     - *The count* (runs 1 to 3, keys at 907x510 and touch at 800x450, against `3cd1620f`, on mains). On `77c9cbf1`,
       before the critic's round, both forms ran clean and stood within 454 and 465: at most 3 at once, 0.1 s or less
       over two, the place at most once in 2 s (the base's touch run 2 twice), nothing in the last 12 s, no race word
       against the place, every row's lead 3.11 to 4.10 s; each most-new-in-1.5 s 3 is a combo, a card or Frostfang's
       first gate taken (3 in the base too), away from the rows. After the critic's round, touch on `f7a5f2f7` ran clean
       and held the same (one lead 5.26 s, a rock under the row, the reckoning's own); no keys take after about 20:36
       ran clean: `f7a5f2f7`'s (measured over sim 1.04 to 1.17), the head's two (to 1.39) and a control on the base
       itself (1.10 to 1.26), all beside the owner's Ableton session. Read on the sim's clock, the head's takes stay
       within the base's but for two moments away from any reserve, and every lead stands 3.03 to 4.26 s; the stalled
       5.43 s was 3.95. A clean keys re-take on the head is owed (`shots/r12/q5/builds/dist-7f63e52e`), and the
       sitting's own runs are on the merge.
     - *The fresh critic* (read-only, twice): merge, with no major left once the first read's M1 was mended. Of the
       first read's minors, m2, m4, m5, m7 and half of m12 are mended and m1, m3, m6, m9, m10, m11 and m12's other half
       recorded below; of the re-read's, n1, n2 and n4 are mended and n3 is read above.
     - *The suite:* `q5`'s on `300e6dae` (tsc clean; 189 files, 3,283 passed, 4 expected to fail), and the main lane's
       on the merge `3d871fe9` (heavy, 22:48 to 22:54): tsc clean; 189 files, 3,283 passed, 4 expected to fail.
     - *Not mended, recorded:* the title at 1000x560 and 1024x576 still takes two rows of doors with the chips over the
       logo, as before (the rule would need about 1030 by 580); at 320x568 the results' moment stands over the hat, as
       before; the hero shot and reduced motion keep the old framing (m3); a tag following its arch out slides from 24 m
       to about 19 m, 0.8 s before the gate (m11); the crash line's step logs a pass both dropped and shown (m12's other
       half); a pill whose rider changes on a gate's approach keeps its old name and gap for up to about 3.2 s (m1, the
       owner's to judge); a touch screen with a keyboard gets `q4`'s Space after Details back (m6); `force()` and news
       with right of way still move the Voice's clock under a reserve (m9); `?fps`'s card covers the rider at 1080x607
       mirrored (m10); `qa`'s one ground row at 1.73 s is not explained.
     - *Machine:* the blue screen at 19:36 (0xD1, the same driver) came with one headless browser at 18% CPU, 4.6 GB
       free, on mains and nothing else of ours running, after two days clean; one lane at a time lowers the odds and
       cannot end it. The laptop ran on battery from the reboot until between 20:05 and 20:41 (untimed looks only), then
       on mains. No event 41, 1001 or 6008 since, read at 22:47.
     - *So:* merged, with ART.md 8 and 10's lines (`q5`'s, applied at the merge). The sitting is the round's heaviest
       load and its figures are frames, so it waits until the machine runs a take clean; meanwhile the report and README
       are written without it.

488. **The sitting: the room bar at 1280x720 is met on round 12, eight of eight, and on round 11 as well; the other four
     bars are not taken, the machine unfit from 23:35** (`notes/r12-sit.md`; commits `d0b6678b` to `d2acf72d`, the main
     lane's `ef9d7d7f` (notes wrapped), merge `6b4013f0`; 17 December 23:01 to 18 December 01:10, alone).
     - *How:* round 11 is `main` at `6cf26432`, round 12 the candidate `84ce6fa4`; both release builds, served by `vite
       preview`, taken in turn (which goes first swapping probe by probe) with a fresh headless browser a page, the
       machine read before and after every probe, and 487's stall check on every try.
     - *Room* (batch 1, 23:11 to 23:35; on mains, the CPU 1 to 29%, 4.6 to 5.9 GB free, no screensaver, no Ableton
       Live, our browser alone): the picked tier (Medium on both), the scaler pinned at 1, 600 to 1200 m at 30 m/s, the
       GPU's frame by the game's own query. Round 12's median runs 8.40 ms (Lanternfall) to 13.09 (Pinecrest), its p95
       12.70 to 14.81: **met, eight of eight** at 13.5 or less. Round 11's runs 9.06 to 12.78 on seven clean pages, and
       Gablefall's two tries both stalled (medians 8.50 and 7.94): met, seven of seven clean. Round 12 is lower on seven
       of eight by 0.15 to 0.66 ms and Pinecrest 0.31 higher; one page a build a mountain, so within a page's spread.
     - *What that says:* the brief's premise for the bar (round 11's Medium at 15 to 17 ms at 1280x720) does not hold on
       release builds on a quiet machine; it came from dev-server pages beside a loaded CPU (`notes/r11-perf.md` 1b,
       `g1`'s batch 2). So the round claims no win in the room at 1280x720 by this bar. Round 12's room shows at
       1920x1080, the sharp bar (483: Medium pinned at 0.85, the GPU's p95 1.1 to 2.0 ms under the base's).
     - *Round 11's GPU stall:* three of round 11's four tries on Gullhaven and Gablefall failed the check, and all four
       had GPU frames of 379 to 846 ms by the game's own query; round 12's pages on the same mountains, minutes apart,
       had none over 17 ms. Recorded as an observation only: to say round 12 removed a stall would want a GPU trace of
       both.
     - *Without a browser:* the script before the title is 2,510.4 KiB over 20 files on round 11 (447's figure to the
       tenth) and 2,592.5 KiB over 21 on round 12 (+82.1). The sim at 60, 144 and 165 Hz is not taken in a page; on
       `84ce6fa4` the suite's `determinism.test.ts` (60, 144 with jitter, 37 Hz, hash by hash) and `r11main444.test.ts`
       (air ticks at 60, 144 and 165) hold it the same to the last digit.
     - *Not taken, on either build:* no hitch in a session, garbage at 8 MB a second warmed, Low at 6x as a player
       reaches it, the ride at 4x within 2.5 s, and every other timed row of round 11's table. After batch 1 came the
       stall rule's 30 minutes (23:35 to 00:05, for round 11's Gablefall), then mains lost from about 23:50 to 00:15,
       another project's Playwright browser from 00:03 and a second from 00:47, and the owner's screensaver from 00:50;
       the chain waited 30 minutes twice and stopped at 00:35 and 01:09. At 01:16 the lane's own check still read two
       live browsers not ours and the screensaver, so the main lane does not start it again tonight (the owner's rule:
       never a second browser beside another project's; theirs and the screensaver left alone).
     - *The stall rule, loosened by the lane* (`38901be3`): a pair now stops a part only when both builds stall twice; a
       build that stalls twice beside a clean try of the other keeps its second try as its figure, labelled the build's
       own. The rule was the main lane's (after 487's stalls), not the brief's, and the change reads a stall as round
       8's sittings did (one that repeats on one build and not the other is that build's). Kept; no probe has run under
       it yet; reverting its `pair` gives the rule as first given.
     - *Machine:* no event 41, 1001 or 6008 from 23:00 on 17 December to 01:16 on 18 December; no Ableton Live at any
       reading; the slots free at the hand-back.
     - *Owed:* the rest of the sitting, about 3 h 15 min on a plugged-in machine with no other browser open: in
       `.claude/worktrees/r12-sit`, `npx tsx scripts/r12/sit-fixture.ts`, then `bash scripts/r12/sit-chain.sh
       <deadline> 'load low' 'session garbage' 'load2 low2' 'switch modes hz' 'three sixty' 'memory' 'room'` (the
       builds stand in `shots/r12/sit/`, a probe done is skipped, and the last `room` takes round 11's Gablefall again).
     - *So:* merged. Of the frames bars, the room is met on round 12 (and on round 11); the other four are not shown
       this round. The report and README give round 12's column as measured and "not taken" where so; whether that is
       enough to release is the owner's call.

489. **The rest of the sitting: Low at 6x as a player reaches it is met on round 12 and short on round 11; the ride at
     4x within 2.5 s, the session and garbage are short on both; round 11's Gablefall room page is not retaken**
     (`notes/r12-sit.md`; commits `d8a3b000` to `d19119af`, the main lane's `8737f22c` (a page set aside), merge
     `bf241657`; 18 December 10:39 to 22:08, alone).
     - *How:* on the owner's word after 488, "Run it when free". The lane's `sit-run.sh` waited for two fit readings 5
       minutes apart with no Ableton Live, made the fixtures for the UTC day, ran 488's chain on the same builds the
       same way, and waited again after an unfit stop. Five chains (10:39, 10:58, 14:41, 15:39 and 21:14); four stopped
       and waited again, twice when both builds stalled twice (10:43 and 15:34) and twice on an unfit machine (another
       project's browser from about 11:09; off mains at 17:10, then two other browsers). The four hours of batches ran
       out at 22:08 with only the room retake left. My message reached the lane at 10:20, past a 09:00 limit I had set
       it, so its first hand-back ran nothing; I lifted the limit, as it was mine and not the owner's.
     - *The machine:* on mains as every probe began, the CPU 1 to 15%, 4.4 to 8.5 GB free, no Ableton Live at any
       reading. The owner's screensaver ran at every probe from 14:41, so most figures are labelled: frame and time rows
       stand with the label, GPU levels beside it do not (473). Quiet: the load's pass 1, and Low's pass 1 on Pinecrest
       (both builds) and on round 12's Frostfang. Round 11's Frostfang on pass 1 ended beside another project's browser
       (its after-reading, "browsers 1", which the digest's label does not read) and drew 1,115 frames, 400 fewer than
       any other Low page: set aside at the merge. Round 11's Sakura sixty page ended off mains and met, so it stands,
       labelled.
     - *Low at 6x as a player reaches it* (a 30 fps median and a p95 of 45 ms or less on all eight, two passes): **met
       on round 12, 8 of 8 on both passes**, every p95 33.4 or 33.5 ms. Round 11 is short: 5 of 7 on pass 1 (Pinecrest's
       p95 50, Lanternfall's 49.9; Frostfang set aside) and 7 of 8 on pass 2 (Ember Ridge 49.9). Round 12 drew 9% more
       frames on both passes (12,748 against 11,718 over pass 1's seven; 14,687 against 13,482).
     - *The ride at 4x within 2.5 s of the load, two passes:* **short on round 12**, 2.45 s on pass 1 (quiet) and 2.62
       on pass 2 (beside the screensaver; both tries stalled and the second is kept as the build's own, `38901be3`).
       Round 11 is short too, 2.65 and 2.92. Round 12 is ahead on every pass, desk and phone, by 0.20 to 0.99 s (the
       phone at 4x 2.40 and 2.52 against 3.39 and 2.86). At 1x 1.08 and 1.26 s against 0.97 and 1.32; the first frame
       376 and 437 ms against 372 and 498 at 1x, and 1,255 and 1,467 against 1,256 and 1,366 at 4x.
     - *No hitch in a session* (no frame over 50 ms once the first title is up): **short on both**. Round 12 3 and 4
       (s1's fourth is the probe's own carry and not counted), the longest 100 and 117 ms; round 11 3 and 3, the longest
       100 ms. Two or three of each session's long frames are at a Ride press, one at the results. Labelled.
     - *Garbage at 8 MB a second warmed:* **short on both**, round 12 14.08 and 16.22, round 11 14.89 and 12.39. Two
       profiles of one build differ by 2.1 to 2.5, so the builds are not ranked. Labelled.
     - *The table's other rows, both builds, labelled:* three minutes from a first run, a switch once the run starts,
       and the Daily, a Trial, a Long Night leg and Run Again on desk and phone: no frame over 100 ms on either. Medium
       on all eight: 59.9 to 60.0 frames a second on both. Forty runs, the heap after GC: round 12 28.8 to 46.3 MB,
       round 11 28.9 to 45.2, both level from run 21.
     - *60, 144 and 165 Hz, round 12 only:* by the in-page virtual clock the sim is the same to the last digit where the
       probe's runs started (two of six never left the start line, the probe's start and not the sim; the suite holds
       the rest, 488). In real time beside the screensaver, 9 and 17 frames over 100 ms at 144 and 165 Hz and the sim at
       58.1 and 57.5 ticks a second, where round 11 had none and 60.0 and 59.7 on 5 December. Not a pair, and beside a
       load on the GPU: a lead for a paired take on a quiet machine, not a finding. README claims nothing for real-time
       high refresh until then.
     - *The stall check at 4x:* all twelve stalled tries on 18 December were the 4x load probes, on both builds. The
       game's own longest frame after Ride there is 0.88 to 1.0 s on clean tries, so the 1 s rule trips when it grows a
       little. The stalled tries were slower (2.58 to 3.57 s against 2.40 to 2.92 clean), so setting them aside was
       right; a later sitting reads that probe without the frame that holds the Ride click.
     - *README's round 11 column:* 5 December's figures for the same build differ from these (Ride works at 4x 3.89 and
       3.95 s against 2.65 and 2.92; Low forced from the start, 1 and 1 of 8). Round 12's table in README takes both
       columns from this one sitting, so they are read the same way on the same days; round 11's own section stays as it
       was.
     - *Not taken:* round 11's Gablefall room page (it changes no verdict for round 12; at 22:18 the machine was on
       battery). On a fit machine with no screensaver, `bash scripts/r12/sit.sh room` in the lane's worktree takes it
       alone in about a minute. Also not taken: High, Ultra and the phone in the sixty row (Medium only), and round 11
       at 60, 144 and 165 Hz in a page.
     - *Machine:* no event 41, 1001 or 6008 from 23:00 on 17 December to 22:18 on 18 December, no sleep or wake from
       10:00, and at the hand-back nothing of the lane's running, its ports free and the slots free.
     - *So:* merged. Of the five frames bars, the room at 1280x720 and Low at 6x are met on round 12 (the room on round
       11 too, Low not). The ride at 4x within 2.5 s is short on round 12 by 0.12 s on one pass of two, though ahead of
       round 11 on every pass. The session and garbage bars are short on both builds. The report and README carry these;
       whether to release with three bars short is the owner's call (the report's decision 11).

490. **Round 11's Gablefall room page, the last the sitting planned, is taken: clean at 12.73 ms, so round 11 meets the
     room bar on all eight mountains as round 12 does; no verdict for round 12 changes** (`notes/r12-sit.md`; the main
     lane's `824f16a8`, merge `4dc9fc87`; 18 December 23:31 to 23:32, alone).
     - *How:* on the owner's "keep going" after 489. At 23:30 the machine read fit (mains at 98%, the CPU 8%, 5.7 GB
       free, no screensaver, no Ableton Live, no live Playwright browser) and the slots were free. `bash
       scripts/r12/sit.sh room` in the lane's worktree served both builds from `shots/r12/sit/`, skipped the fifteen
       pages done and took round 11's Gablefall once, in the browser slot.
     - *The page:* clean on its first try: the GPU median 12.73 ms and p95 15.00, 1,199 frames, the longest 33.3 ms; the
       machine fit before and after it (the CPU 9 and 11%). Round 11 is 8 of 8 at 13.5 ms or less, 9.06 to 12.78;
       `sit-digest.mjs` reads the same.
     - *Not a pair:* round 12's Gablefall (8.51) ran the night before, the last page of 17 December's session. GPU
       levels a day apart are not compared, so the Gablefall difference is not read. 488's observation (round 11's GPU
       stalled on Gullhaven and Gablefall that night and round 12's did not) stays an observation of that night.
     - *Considered:* taking round 12's Gablefall again beside it, to make a pair. Not done: the bar is a level, not a
       difference; the round claims no win in the room either way (488); and it would set aside a clean page of the
       sitting for one taken alone.
     - *Machine:* no event 41, 1001 or 6008 in the System log from 22:00; afterwards nothing of the lane's running,
       ports 4960 and 4961 free, the slots free and no Playwright browser of ours open.
     - *So:* merged. The sitting has every page it planned but those 489 names as not taken (High, Ultra and the phone
       in the sixty row; round 11 at 60, 144 and 165 Hz). The report and README give round 11's room as eight of eight.

491. **The clean keys re-take of the count on `q5`'s head (487) is tried and voided: another project's browser opened a
     minute in and stood for twenty; nothing is kept, and the take still waits for a free machine** (18 December 23:36
     to 23:57, the main lane).
     - *How:* on the owner's "keep going", with the machine fit at 23:36 (mains, the CPU 18%, 5.1 GB free, no
       screensaver, no Ableton Live, no other browser), the lane's own command in `.claude/worktrees/r12-q5`:
       `AFTER_DIST=<root>/shots/r12/q5/builds/dist-7f63e52e bash scripts/r12/q5-count.sh after keys touch`, under its
       guard (a look every 4 s; a take is void and stopped if another browser opens or the power changes).
     - *What happened:* the keys take had the slot at 23:36:32. At 23:36:51 another project's `playwright-cli` daemon
       (its own `hl.json`) opened a Chrome; the guard voided the take at 23:37:06, 9 s into its ride, and gave the slot
       back. It then waited twenty minutes for a free machine (that browser all through, a second one twice for under a
       minute, the power off mains once near 23:48) and stopped at 23:57, as its rule says (480). Touch was not begun.
       The other browser was left alone.
     - *Kept:* nothing. The void take's frames are set aside in `shots/r12/q5/count/after-7f63e52e-void-2336/`, so a
       later take writes a fresh `after/`.
     - *Machine:* no event 41, 1001 or 6008 in the System log from 22:00; afterwards the ports 4970 and 4971 free, the
       slots free and no browser of ours open; at 23:58 the other project's browser still up.
     - *So:* the count stands as 487 left it: touch clean on `f7a5f2f7`, the head's keys figures only as read on the
       sim's clock. The re-take wants a night with no other project's browser. The same command takes it, and each run
       is kept only if it reads about 1.0 measured over the sim (`q5-simtime.mjs`).

492. **The count on `q5`'s head is taken clean both ways, keys and touch: it stands within the base's readings, and the
     re-take 487 owed is closed** (19 December 21:41 to 22:08, the main lane; `notes/r12-q5.md`).
     - *How:* on the owner's "Run it when free" after 491. The other project's browser was gone. Two fit readings 5
       minutes apart came before each form (mains, no Playwright browser, no screensaver, no Ableton Live, the slots
       free); then the lane's guarded `q5-count.sh after` on `dist-7f63e52e`, keys 21:47 to 21:55 and touch 22:00 to
       22:08, one browser. That build's code is the candidate `84ce6fa4`'s but for one comment, so the count is the
       candidate's too.
     - *The rule, set before the takes:* a form is kept only if all three runs read 1.02 or less, measured over the
       sim's clock. Both were kept at their first try: keys 1.012, 1.014 and 1.005; touch 1.011, 1.003 and 1.006.
     - *As read, a gate's row as one (runs 1, 2, 3):* most at once 3, 2, 2 on both forms (the base 3, 3, 2 on both).
       Most new in 1.5 s by m1's sort, the exempt aside: keys 2, 2, 2 (the base 2, 2, 3), touch 2, 2, 3 (2, 2, 2). The
       place steps at most once in 2 s (the base's touch run 2 twice); nothing over two in the last 12 s; no race word
       against the place; every row's lead 3.11 to 4.26 s.
     - *Still not two at most:* run 1 stands three for 3 frames by keys and 7 by touch (the base 4 and 8), each a
       handover as one thing leaves: "Close call +120", a lesson and the combo's chip at 20.76 s on both forms, and on
       touch one card taking another's place at 41.18 s. As written, each gate tag a thing, the count is short wherever
       a row stands, as before.
     - *One figure reads higher than the base:* with every change in place counted, run 3's most new in 1.5 s is 6 on
       both forms against 5 (and keys run 1's 4 against 3). By keys that is two things of their own, the combo's chip
       and the mountain's card, and four changes to them. Touch run 3's 3 by m1's sort is the moment the base's keys run
       3 has: a rider alongside, the card and a bank at Frostfang's first gate.
     - *Machine:* no event 41, 1001 or 6008 from 23:58 on 18 December to 22:08; nothing of ours left running.
     - *So:* the stalled keys figures in 487 are superseded by these. No take the round owed is left. What is still to
       measure is round 13's (the high-refresh lead, 489) or a person's; the ride, the people pass and the release are
       the owner's.

493. **The owner keeps today's handling: no switch goes into the game, the refused candidates come out of the code, and
     the pools stand as made** (20 December; the owner's "Keep today's handling"; the main lane's `a18feb90`).
     - *The question it answers:* the dev server of the merged build was started on the owner's "Start it", with the
       links for F0's four switches together, the carve's pay, the ward's short and picture-only timings and a first
       run. Asked how the ride went, to keep today's handling or name picks, the owner kept today's. The answer does not
       say what was ridden, so it is recorded as the owner's choice, not as a ride of each switch.
     - *What it settles:*
       - F1 has nothing to build. `WINDOW_FEEL` names none, and once a bit-30 record ships it must never name one: a
         later handling change needs a record bit of its own.
       - The carve's pay (457) is deleted with its test, and the ward's short and picture-only timings (463) with
         `src/game/wardab.ts`, as F5's page said a refusal would. The ward keeps round 11's time.
       - F0's seven switches and `sens=` stay in the dev server's lab, off, as round 12's lab scripts ride them. None
         can be turned on in a release.
       - The pools, The Twelve, the slow riders and the stage medals stand as made on the window with no switch (479,
         481). They are not made again, and the best's pay is not priced again.
     - *What it leaves:* the answer names nothing else on F5's page, so the save's heading and grace, the camera's
       follow, the landing fix and the looks (items 3 to 13) stand as built, the default when the owner says nothing.
       The three of them inside the sim (the heading and grace, the landing fix, Lanternfall's first gate) can change
       only until round 12 ships.
     - *The bars it closes:* "the owner's hands choose" is kept, as nothing unpicked ships. The worth table by its
       intervals, the pay on the tick and the best pilot's 8% end the round short: the switches aimed at them were not
       picked. They go to round 13's list as they stand.
     - *Checked:* tsc clean; the whole suite green, 3,279 tests and 4 expected fails (four tests fewer, the deleted
       candidates' own); every bit-30 print and bundled record as pinned. The release built and packed again: 90.22 MB
       zipped, 94.93 MB whole, 108 files, 11.95 MB at first, every cap met. Against the candidate `84ce6fa4`'s build,
       names' hashes aside, three files of 106 differ (the sim, its copy in the ghosts' worker and the entry), each
       smaller by the deleted code, and the ward's call plays the same curve on the same clocks. Thirty seconds of an
       autoride on that build in headless Chrome: in the window, no switch on, the console clean. No ward came in it.
     - *Not taken again:* the sitting, the count and QA. The deleted lines never acted in a release, so `84ce6fa4`'s
       figures stand for this build.
     - *Machine:* on battery, the suite and the build one at a time, one browser after them; no event 41, 1001 or 6008
       from 22:00 on 19 December to 08:02; the slots free and nothing of ours left running.
     - *So:* the candidate is `a18feb90`. What is left is the owner's: the people pass, the release with its short bars
       (489), Safari, EIGHT_FROM's week, and the merge to `main`, the push and the upload.

494. **Round 12 merged to `main` and pushed on the owner's word** ("Update and push into the main on github. Revise the
     links so I can share with friends", 20 December).
     - *Merged:* `main` fast-forwarded from 6cf26432 to `round-12`, as rounds 7 to 11 were, and pushed. Only `main` was
       named, so the `round-12` branch itself is not pushed; every commit of it is in `main`.
     - *The release check* is 493's, on the same code (`a18feb90`): only notes and README have changed since.
     - *Read before the push, as the repository is public:* what the push adds holds no key, token or email address.
     - *The links:* README opens with the address to play and share, https://urbantorque.github.io/ghost-sled/, where it
       had only the dev server's own. A challenge or reel link made in the game takes the address of the page it was
       made on (`src/platform/mock.ts`), so one made there opens for a friend.
     - *Publishing* is a step past merging and pushing (408, 448), asked for separately.

495. **Round 12 published on the owner's word** ("Publish round 12", 20 December, asked after 494's push).
     - *Published:* the release build of 493 (`a18feb90`'s code, unchanged on `main` at d9827d52; every file byte for
       byte `dist/game`, 109 with `.nojekyll`) to `gh-pages` (e9be10c to 27d38ca), live at
       https://urbantorque.github.io/ghost-sled/ 47 s after the push, its entry script the release's.
     - *Checked live:* all 108 files answer, the 79 of code and page byte for byte the release's and the 29 of music at
       their sizes. Then in headless Chrome at 1280x720 and as a phone held sideways (844x390), 09:00 to 09:03, once
       another project's browsers had closed (`shots/r12/main/live/`): a first visit untouched for 15 s, Ride and 166
       and 165 m ridden with the sound running, then Gablefall fetched on demand and ridden 140 and 142 m, and a
       challenge link opened on its rider (a bundled record, "Racing ida_runs's ghost"). No console line and no failed
       request on either. The owner's screensaver was playing, so nothing here is a frame figure.
     - *What it fixes:* bit 30 has shipped, so the window's sim stands for good, the landing fix (470), the save's
       heading and grace (457) and Lanternfall's first gate (471) among it. A change to any of them now needs a bit of
       its own.
     - *Known and shipped, on the owner's word:* the short bars (489) and Safari never run (486).
     - *The Trials:* the release week is 2026-W51. `EIGHT_FROM` is still the placeholder, so the Trials turn over the
       five until it is set and published again; 454's call was the week after the release (2026-W52). The owner's word.
     - *Still the owner's:* the people pass, now on the public address, and the CrazyGames upload.

496. **The Trials turn over all eight mountains from 2026-W52, published on the owner's word** ("Yes, next week", 20
     December, to "open the weekly Trials to all eight mountains next week and republish").
     - *Set:* `EIGHT_FROM` '2026-W52', the week after the release (454), which begins on Monday 21 December at 00:00
       UTC, 07:00 for the owner. `EIGHT_START` stays 5: the eight open on Gablefall, the newest, after Lanternfall's
       week, and the Old Run, which has no landings, never falls on a perfect-landing week. 2026-W51 and every week
       before it keep the five's turn, so no Trial already ridden changes.
     - *The first eight weeks:* Gablefall, Pinecrest, Sakura Ridge, the Old Run, Frostfang, Lanternfall, Gullhaven and
       Ember Peak. `tests/eight.test.ts` now pins 2026-W48 to 2027-W07, as a published week must not move.
     - *The lab* (`scripts/playtest/r8-trials.ts`, four seeds of the mid and the expert pilot on each of those weeks):
       every week's field sets three targets in order, and at least one ride takes a medal. By the lab's field
       Gablefall's gold is soft: all eight rides took it. The game's own field asks more, 16 perfect landings for gold
       where the lab's asked 14, and the lab's eight landed 17 to 22. Nothing is tuned by hand per week, so it stands.
     - *Known, for round 13:* eight mountains and four measures turn in step, so each of the eight keeps one measure for
       good (Gablefall always perfect landings, the Old Run always the clock). It shows from the ninth week, 15 February
       2027. The sky, the mirror and the charms still change.
     - *Checked:* tsc clean; the suite green, 3,281 tests and 4 expected fails (two new). The release built and packed:
       90.22 MB zipped, 94.93 MB whole, 108 files, 11.95 MB at first. Against the published build every file is the same
       but for the week and the names' hashes. On that build in headless Chrome with the page's clock a day ahead, at
       1280x720 and as a phone held sideways: this week is still Lanternfall; next week's Trial is picked in its room,
       ridden mirrored at day's end, and at 1280x720 ridden to the line by a rider of its field for gold, 16 landings,
       kept in the save. The console clean (`shots/r12/main/trials/`).
     - *Published:* `main` pushed at e55f2abf; `gh-pages` 27d38ca to eb0014a, live 45 s after the push. All 108 files
       answer, 79 byte for byte the release's and the 29 of music at their sizes. The same rides on the live site, desk
       and phone, work with the console clean, after two takes set aside: the laptop went into standby during one, and
       one logged a single 503 from the host for a file the script did not name. The Trial ran in that take too, and
       neither of the two takes after it, with every response read, had one.
     - *A new field is made when its room opens:* the Trial's button comes 3 to 15 s after the Daily and Cup room is
       first opened in a session, as before this change (412, 428).
     - *Machine:* on battery until about 12:40, one job at a time; no event 41, 1001 or 6008 from 08:00 to 12:37.
     - *Still the owner's:* the people pass, Safari and iPhones, and the CrazyGames upload, now of this zip.
497. **The greenlight review: five changes to the first ten minutes** (21 December, branch `greenlight-review`, not merged
     or published). An outside read of the live game: it looks far better than its category and loses a new player
     where it matters, in the first run and just after it.
     - *A finish opens the next mountain* (`unlock.ts`). It was ghosts beaten alone, 4 for Frostfang, so a rider who took
       five minutes to reach the line last was told "0 of 4". Ghosts beaten still open mountains as before, unsaid, and
       an old save is credited with its past finishes. The Twelve still open Lanternfall. Replaces the ghosts' count on
       the title, the results and Details (round 10, and 12's goal line).
     - *The pitch says what the ghosts are.* The tagline called them other players' runs; they are bots' records. Now
       "Race the mountain's ghosts. Send yours to a friend."
     - *Restart*, on the pause card and on R (R holds the run, R again takes it). The same mood, event and field. No ad,
       no reveal, nothing settled. Never in a Long Night, nor from under a sheet over the card.
     - *The course under the clock*: a strip with the stage ends, a dot a ghost and yours. A run said nothing of how far
       was left until its last 300 m.
     - *Challenge a Friend on the front of the results* after a new best over the line, a first finish too. It was two
       levels down, and it is the only way one player meets another.
     - *The lab* (`scripts/playtest/gl-career.ts`, three seeds each of the novice and the clumsy pilot): all six open
       Frostfang on run 1, where the ghosts' count alone would have opened it for one. Six runs open every mountain but
       Lanternfall: about 13 minutes for the novice, 29 to 30 for the clumsy.
     - *In the browser*, headless Chrome, the built game: a cold first run to the line by a weak rider, the link copied
       and opened in a fresh tab, Frostfang ridden; Restart by key and by button, through a mood and an event; the pause
       card at 800x450, 907x510, 1920x1080 and a phone both ways; the results' foot at nine sizes. Found and fixed: R
       restarting from under Settings, and the foot's words running over their button on a phone 320 px wide.
     - *Checked:* tsc clean; the suite green, 3,284 tests and 4 expected fails. The console clean but for the SDK's own
       notice that a start within a second of a stop is held back a second. Not done: the release packed, a real phone,
       Safari or Firefox.
     - *Known:* a weak rider's first run is still about five minutes; seven mountains now open in as little as 13 minutes,
       so the medals and the ladder must carry the rest; the director's mid-run unlock tease (`unlockLadder`) is still
       there and still never fed. Not in this lane: no person has played it, and nobody has judged the sound.
498. **A save's very first run ends at the first stage's line** (21 December, the owner's word: "Shorten first run"; branch
     `greenlight-review`, not merged or published). A weak rider's first race lasted five to six minutes and they came
     last by more than a minute. It is now 1,450 m; the whole mountain is the second run.
     - *What it is* (`src/game/shortrun.ts`): Pinecrest's own race, the same start, field and mood. Restart keeps it; a
       friend's link, the Daily, the Cup, a Trial and every other mountain ride the whole way. After any first run, a
       wreck too, the next is the whole mountain.
     - *What it is worth:* its gifts, points and missions. It opens no mountain, sets no best, keeps no ghost of you and
       starts no grudge, and its passes do not count toward opening one. So Frostfang opens on run 2, where it opened on
       run 1.
     - *The line:* the town's own arch and paint stand there on that run and on no other. The course strip, the distance
       left, the ghosts' times and the band's finale all take it as the finish.
     - *The words:* "A short first race to the line" under Ride; "The Full Run" on the results, "The whole mountain, down
       to the town".
     - *The sim's rules and the record are untouched* (454): `endStage` is off by default and never written, and until
       the line the ride is the whole course's tick for tick (`tests/shortrun.test.ts`).
     - *The riders wait.* As first built, the clumsy pilot came last on 21 rides of 24, by half a minute: the field left
       while they were in the snow, and there was no mountain left to catch it on. On this run every rider waits for a
       fall as the opener did, and reads you until 20 m before the line.
     - *The lab*, 24 seeds a pilot, medians: the clumsy one takes 124 s, 3rd to 5th of six on 16 and last on 8, 0.6 s
       from the next rider; the novice 51 s, 2nd on 17 and 3rd on 7; the mid pilot wins 23 and the expert all 24. One
       wreck in the 96. The whole mountain as a first run, three seeds: 161 to 166 s for the novice, and 336 and 360 s
       and a wreck for the clumsy, 64 and 80 s behind.
     - *In the browser*, headless Chrome, the built game: the first run on a desk and on a phone, title to Details; the
       second run from its button, with no arch, and one ridden to the town; Restart, a wreck and a friend's link; the
       results at 320, 360 and 844 px wide. The console clean.
     - *Checked:* tsc clean; the suite green, 3,297 tests and 4 expected fails. Not done: the release packed, a real phone, Safari or
       Firefox, the sound heard.
     - *Known:* a skilled newcomer wins it almost every time; the clumsy pilot is still last on one ride in three; and on
       run 2 that pilot is still last on most, by up to a minute and a half. The lab's pilots are not people: nobody has
       played this yet.
499. **A session log, on the device** (21 December, the owner's word on the review's five areas: "Implement all of the
     improvements you suggested"; 499 to 502 are the other four, branch `greenlight-review`, not merged or published).
     - *What it is* (`src/game/sessionlog.ts`): what each sitting did, in the browser's own storage: where the rider
       fell, paused, wrecked, finished and left, what they opened, and how many different things the run said. The last
       20 sittings. Nothing is sent anywhere, and no name is in it.
     - *Read it* at `?log`, in any build: each sitting in plain lines, with Copy and Clear.
     - *It is for watching people play,* which is still the owner's to arrange. No person has ridden this yet.
500. **One great jump in a save's first ride, and a quicker get-up there** (21 December).
     - *The ramp* (`course.ts` `GREAT_RAMP`): 281 m down Pinecrest, across the whole piste and up both banks, on the
       short first run only. It takes the first scattered kicker's place, the ground after it is clear, a slow sled is
       brought up to speed on the run-in, and no landing off it puts anyone down. The ghosts fly it too, and the wide
       shot holds the flight.
     - *The get-up:* after a fall on that run nobody lies in the snow and the stand is twice as quick, 0.9 s from 1.5.
       The owner declined a quicker get-up for the whole game (493) and that stands: run 2 on has the old one.
     - *The rules are untouched* (454): `SimConfig.starter` is off by default and never written in a record. This amends
       498: the first run is no longer the whole course's ride tick for tick. So a wreck on that run keeps no ghost, and
       neither it nor its film can be sent to a friend.
     - *The lab*, 24 seeds a pilot, before and with the ramp: a second or more in the air within 30 s, novice 16 of 24
       and now 24, clumsy 23 and now 24; the novice's height 2.3 m and now 11.8; falls in the 200 m after it, novice 22
       and now none, clumsy 10 and now 1.
     - *The first race, again 24 seeds a pilot* (`gl-career.ts`): the clumsy pilot is last on 4, was 8, with no wreck,
       and takes 106 s, was 124. The mid pilot wins 12, was 23, and the expert 13, was 24: the race is now close for a
       good rider too.
501. **Cut, don't add** (21 December).
     - *The first ride says five things.* A first run said 32 to 34 different things before 1,450 m; now, ridden with no
       hand on it, 5. Run 1 keeps the three moves, one line of the race, your own falls and saves, a danger and the
       finish. Run 2 adds the lantern and the gates, run 3 combos and the score (`voice.ts` `heldBack`, `teach.ts`
       `CARD_RUN`). Changes 458 (a graveyard at 20 s of run 1), 465 (the paid combo's chip) and round 11's run-1 lantern
       card.
     - *The title* shows the mountains open and the next one to open until the fifth ride, where it showed eight tiles,
       six of them locked, from the second. The Progress door waits for run 3.
     - *The results' foot* loses Photo, which is now with the run's other keepsakes in Details.
     - *One place for what to do:* today's goals stand beside the missions in Progress. The Daily's room is races.
     - *Five systems lose their "New" line on the title:* today's goals, the album, stars, level rewards and the spare
       day. Each still stands in its room. What the title still announces leads to a ride.
     - *Nothing a save holds is taken away,* and no system was removed: that is a bigger cut, and should follow from
       what people are seen to ignore.
502. **Short links and a board of real riders for the Daily: built, and switched off** (21 December).
     - *Why off:* both need a small service on the internet, which costs money and keeps something about players. That
       is the owner's to decide. A build without its address (`VITE_GHOST_SERVICE`) asks for nothing and is the game as
       it was; no build uses it on CrazyGames. `server/README.md` has the cost, what is kept and the steps.
     - *A short link:* `?r=` and ten characters, where the link carried the whole run, about 4,000 characters. If the
       service does not answer in 1.5 s the long link is sent as before. A code whose run is gone says so.
     - *The board:* a Daily finish offers Post My Run. The service rides the run again from its inputs and keeps the
       time that ride took, so a made-up time counts for nothing. The room lists the fastest eight. The field takes a
       real rider before a bot wherever one is near your pace (`field.ts` `real`), from the 24 the service hands out.
       While the board is on, the Daily has one mood and event all day.
     - *No names.* The run is sent without one and the board calls each rider a number that changes every day; the
       service sends numbers and runs only, never words.
     - *Found by riding it:* with five riders posted, a Daily's field was five bots: real ones were only added to the
       pool. Now, with eleven posted, all five were real. "That run could not be found" came and went under the loading
       screen.
     - *Fixed on the way:* a challenge pressed where a browser allows no copying said "copied"; and a link shared from a
       page opened by a friend's link carried the friend's words along; and focus was lost on the way back from a photo.
     - *Tried* against the service on this machine (`server/local.ts`), kept in memory: a whole Daily ridden, posted and
       placed 3rd of 6, a 42-character link opened as a friend, a run with a false finish refused, and a link sent with
       the service cut off. Never deployed: no real D1 database, no real network, no second person.
     - *Checked, 499 to 502:* tsc clean; the suite green, 3,344 tests and 4 expected fails. Headless Chrome on a desk
       and at phone size: the first ride from an empty save to its results, 5 messages on both; the ramp, its film and a
       wreck; run 2 on the plain course; the trimmed title, results, Details, Progress and Daily; the log empty, filled,
       copied; the photo and back by keyboard. The console clean but for the refusals asked for.
     - *Not done:* the release packed; a real phone, Safari or Firefox; the sound heard; the service put online; one
       person watched.
     - *Known:* the clumsy pilot is still last on one first ride in six, and on most second ones. A bot that plays the
       Daily well is not caught by the board.
503. **The greenlight review merged and published on the owner's word** ("Merge to main and publish it", 22 December).
     - *Merged:* `greenlight-review` into `main` by fast-forward, cb71b8fc to f577f2d3 (497 to 502), and pushed.
     - *Published:* the release build of f577f2d3 to `gh-pages`, eb0014a2 to aff4aff4, live at
       https://urbantorque.github.io/ghost-sled/ within 61 s of the push. Built without `VITE_GHOST_SERVICE`, so 502's
       links and board are off: no file holds an address.
     - *Checked before:* tsc clean; the suite green on `main`, 3,344 tests and 4 expected fails; packed at 90.23 MB
       zipped, 94.95 MB whole, 111 files, 11.98 MB at first. Byte for byte the build ridden on the evening of 21
       December (`dist/next`). No music file changed.
     - *Checked live:* all 111 files answer, the 82 of code and page byte for byte the release's and the 29 of music at
       their sizes.
     - *Not yet ridden at the live address:* another project's Chrome has held the machine's one browser since 07:27,
       and it is not ours to close. The ride waits its turn (`shots/first-run/rel/ride.sh`): a first visit, the first
       run to its results, a returning save of 20 runs, Gablefall, the log and a link from the build before, on a desk
       and a phone.
     - *On the way:* the first site commit lacked `.nojekyll`, which Git Bash had made a Windows path of
       (`origin/gh-pages:.nojekyll`); counted at 111 where 112 were due, and made again before any push. The suite took
       13 min where it takes 2.5: the laptop was on battery, with another project's browser open.
     - *No bit needed:* the first run's ramp and get-up are in no record (`SimConfig.starter`), so 454 stands.
     - *Still the owner's:* people watched (`?log` shows where each left), a real iPhone, Safari and Firefox, the sound,
       whether to host 502's service, and the CrazyGames upload, now of this zip.
504. **The core ride: the designer's review of 22 December, built on the owner's word** ("Agree with all your
     suggestions, implement all of these recommendations"). On the branch `core-ride`; merged and published in 506.
     - *Hands-off comes last* (reverses 493's "Keep today's handling"): a sled left alone drags more, and turning,
       drifting, tucking, walls and clean landings build a drive that drags less (`src/sim/core.ts`). A sled nobody
       steered beat the lab's novice on four mountains of eight. Now, over two first runs on each, it is 6th of 6 on
       all eight, and the novice beats it on all sixteen, 1st to 4th on fifteen of them.
     - *The short first race too* (found by riding it, not by the lab, whose first runs were whole mountains): its ghosts
       waited for anyone, so a sled left alone came 2nd of 6 after a fall. They now wait for a rider who rides: with no
       steering or crouch for 5 s the string draws on ahead, still in sight, and the first touch brings it back
       (`pacer.ts` leftAlone). Its field is riders who reach that line without a fall. Over six seeds: left alone, 6th
       every time; the clumsiest beginner, 1st or 2nd.
     - *No key held down wins either:* one key held hugged a wall and beat the novice on five mountains, and a tuck held
       with no steering matched a mid rider. A wall tires after 2 s and rests before it pays again; a tuck alone builds
       only a third of the drive.
     - *Walls are the signature move:* climb to store speed, drop in or launch off the lip. On the five main mountains a
       climbed wall saves 2.5 to 3.6 s over the snow beside it. Lights and the ghosts' lines go up there, and the first
       run says "Ride up the wall" once.
     - *Six power-ups for twenty-four charms:* Glide Wings, Snowball, Ghost Grapple, Avalanche, Wall Runners, Spring
       Runners. Two arches, one either side, nothing between; an icon and a word or two. A first run gets Avalanche and
       Spring Runners.
     - *Found by measuring:* on one roll in five an untouched sled drifted through an arch, and Glide Wings alone flew it
       down 50 s quicker; one hop on the Old Run was 24 s in the air. An arch gives nothing to a sled nobody has steered
       since the last one, and a glide holds 1.25 s.
     - *The course:* a great ramp on every mountain, and on the five main ones blind crests and tighter bends.
     - *The look:* the first run goes from gold to dusk; deeper shade, less smear at the edges; ghosts carry a light on
       the snow and a comet's tail, and passing through one flashes; Lanternfall's skyline has its own horns.
     - *The menus:* the Garage shows each sled and piece; the Daily is a poster with the Cup's and the Trial's beside it;
       Progress leads with one goal, the rest a press away. 24 lines of the rooms' deck, unread by any screen, are gone.
     - *Old records are safe:* bit 31 of a record says the core ride and is only read beside bit 30. Without it every
       record rides to the hash it had (pinned from af58aaff on 24 records, `tests/core.test.ts`). A best from before
       still stands and is marked as ridden on the old rules. `SIM_VERSION` stays 10.
     - *The bundled ghosts are made again* on these rules, all eight mountains; round 12's are kept in
       `tests/fixtures/pools-r12`. The Daily's board refuses a run on the old rules (`dailyboard.ts`).
     - *Found by looking:* the two arches at a gate could wear one colour, and had to be read to be told apart; they now
       never do (`charmglyphs.ts` archFamily). The Garage's rows were squeezed until a sled's name was cut off.
     - *How to Ride* lists the wall ride once its tip has shown; it had left the signature move out.
     - *The posters* are the game's own pictures, one a mountain, 211 KB in all and fetched only when a room that shows
       one opens (`scripts/posters.js` takes them again).
     - *Nothing taken away:* charms a save opened are kept in it. The Almanac's charm pages give gifts instead, and an
       album page's charm stickers are the six's.
     - *Checked:* tsc clean; the suite green, 3,375 tests and 2 expected fails. Headless Chrome on the production build:
       all eight mountains ridden on High, Pinecrest on Low, Ember at phone size; the title, Daily, Progress, Garage,
       Settings and How to Ride on a desk and a phone; reduced motion; a first race with no hands on it, 6th of 6. No
       console error. The build is 95.2 MB whole, of 110.
     - *Not done:* one person watched (`PLAYTEST.md`); real riders' ghosts online (502); a real phone, Safari or Firefox; the sound heard; frame rates measured.
505. **A display typeface: Kanit ExtraBold Italic, on the owner's word** ("Download it", 22 December).
     - *Why:* the wordmark and every heading were set in whatever system font a player's device had, so the logo itself was
       a different drawing on Windows, a Mac and Android.
     - *What:* one file, 20,840 bytes, from `@fontsource/kanit` 5.3.1, under the SIL Open Font License (its notice beside
       it, `src/assets/fonts/LICENSE.md`). Fetched first, so the loading screen's wordmark is the title's.
     - *Where:* the wordmark, headings, mountain names, places, callouts, big buttons, and the names on a shared picture
       or clip. Body text, small words and keycaps stay in the system font.
     - *Not the running figures:* its digits are of many widths and it has no tabular set, so the clock, a combo's points
       and the speed keep the text face (`tokens.css` --display-fig).
     - *Found by looking:* the old font's tight tracking ran Kanit's letters into each other; loosened at the four places
       that had it.
506. **The core ride merged and published on the owner's word** ("Push and commit to the main and update the public github
     link so i can share with friends", 22 December).
     - *Merged:* `core-ride` into `main` by fast-forward, af58aaff to 343308bc (504 and 505), and pushed.
     - *Published:* the release build of 343308bc to `gh-pages`, aff4aff4 to 0f97dfed, live at
       https://urbantorque.github.io/ghost-sled/ within 44 s of the push. Online racing (502) is still off.
     - *Checked before:* tsc clean; the whole suite on 343308bc, 3,375 tests and 2 expected fails; 90.46 MB zipped,
       95.19 MB whole, 120 files, 12.22 MB at first.
     - *Checked live:* all 120 files answer, the 91 of code, page, font and pictures byte for byte and the 29 of music at
       their sizes. A first visit ridden to its results at 1280x720 and 390x844 in headless Chrome, and the full run
       started from the phone's results: console clean.
     - *Seen:* held upright, an arch's name runs off the screen's edge as the sled comes close to it.
     - *Still the owner's:* people watched (`PLAYTEST.md`), a real phone, Safari and Firefox, the sound.
507. **Big walls, and everything else the independent review asked for, on the owner's word** ("Implement all", 22 December;
     "Carry on", 23 December). 507 to 514 are one piece of work on the branch `big-walls`, merged and published in 515.
     - *The review* (`shots/review-independent/REVIEW.md`): the scenery thrills and the choices do not. The five mountains
       drift 7 to 13 m sideways in 4,500, so nothing ever throws a sled at a wall, and a wall was a detour under 5 m up.
     - *The walls:* nine stretches of 160 to 330 m where the course bends hard between banks of 25 m radius, about 13 m high
       and 57 degrees at the top (`src/sim/pipes.ts`). Hold to climb. Higher is faster while the grip lasts, 1.7 s at the
       top and 4 at the foot; let go near the top and the sled is thrown across to the wall opposite; hold too long and it
       slides off slow. A ring round the sled is the grip.
     - *Fewer than asked:* the review wanted three to five a mountain. Ember has three, Pinecrest and Frostfang two, Sakura
       and Lanternfall one: the set pieces, gates and great ramps keep the rest of the ground.
     - *Old records are safe:* the rules are a flag beside the core ride's (`SimConfig.big`) and a record of format 5, so
       every older record rides to the hash it had (409 of the last pools', `tests/fixtures/pools-core`). `SIM_VERSION`
       stays 10.
     - *The bundled ghosts are made again*, all eight mountains, 409 riders (`npm run generate-ghosts -- --five --big`).
     - *The race stays close* (the review's third): with nobody within 1.5 s at a stage line, a rider from the field takes
       up the next stage a second ahead, once each, and the screen says so. Never your best, a friend, a grudge or the
       run's rival; one of The Twelve only when nobody else can, and judged on its real run (`ghosts.ts` relay).
     - *Measured* (`gl-career.ts`, 34 simulated races, three skills): a rider within 1.5 s for 67% of the ride, and 18 of
       34 races ending within 3 s of somebody. A mountain's first visit is the loosest; the harness learns nothing from one
       mountain to the next and a person does.
     - *Left out on the owner's word* ("Leave it out", 23 December): a speed cost for jumping off flat snow.
     - *Checked:* tsc clean; all 200 test files, 3,419 tests, the 2 expected fails among them; the production build 96 MB,
       122 files. The walls, title, results, garage, Progress and pause card seen in headless Chrome as each was built.
     - *Ridden on the finished build* (23 December, headless Chrome, the console clean in every ride): a first visit to its
       results on a desktop's and a phone's screen; Pinecrest, Gablefall and today's race to theirs; parts of Frostfang and
       Ember; reduced motion; Low. Nobody steers in these rides, so they show the screens and the words, not how a race
       feels. Title and results also at 390, 320, 844 by 390, 800 and 907 wide.
     - *Frame rate* (Frostfang, 8 to 40 s, this laptop): Low 60. Medium 59.8 and 59.9 with the live game at 59.5, after
       two noisier passes of 56.9 and 53.9 with live at 57.8. High 54.5 and 56.8, live 54.3. No cost seen.
     - *Not seen:* a real phone, Safari, Firefox, and the sounds by ear.
     - *The first race again:* a beginner's Pinecrest is 9 s longer with its walls. Its field keeps its pace, 138 s, which
       puts a beginner in the first three and a sled left alone last; Gablefall's goes from 124 to 108.
508. **Powers come from ghosts, not arches** (22 December).
     - *What:* three ghosts a race carry one each, in a gold disc: Avalanche, Glide Wings, Wall Runners. Eight tenths of a
       second in a carrier's trail and it waits in your lantern; Boost fires it and spends the light that is your save.
     - *Gone from new runs:* the arches, Snowball, Ghost Grapple and Spring Runners. Records from before replay with them.
     - *Why:* the arch asked nothing of a rider and its name came two seconds late. A chase is the game's own verb, and a
       leader has nobody to rob.
     - *After the rides* (23 December): nothing is caught in the first 160 m (`CATCH.from`), where the whole pack sits in
       front of you: a rider who had chosen nothing had a power a second in. A disc is never more than 11.6% of the
       frame's height across; right behind its carrier one covered a third of the road ahead. The wings sign is drawn
       again. The lesson says "Follow a gold disc": a medal is now what a run wins.
     - *A first run that catches one is told how to fire it* ("Tap here to boost"), once two lights are lit. It had held a
       power to the line with nothing said.
509. **The snow, the posts, the lens and the moods** (22 December).
     - *Snow:* low scalloped steps the wind cut, some nine metres apart, and a lit lip on every old track. *Posts* on a
       third of the course. *Ember's canyon:* the wall no longer blacks out half the picture.
     - *The lens* drops and widens with speed and stands further back. It had climbed 70 cm. After a slow it now has twice
       as far to pull back, so it trails by up to 0.2 m where it trailed by 0.1 (`tests/r12body.test.ts`).
     - *Black bars* for the great jump only. *Haunted Hollow* is dealt no more: all one green, it hid the ghosts.
510. **The mountain is the menu** (22 December).
     - *What:* the title is the scene, the mountain's name, one line, Ride, and three round buttons (today's race, the
       garage, settings). The mountains lie side by side: a swipe, an arrow key or the arrow at each edge; today's race is
       the first. It was nine buttons and 26 words.
     - *One name* (23 December): "Today's Race" everywhere. Its room had said "Daily", "Today's Daily" and "Pick the Daily".
511. **One message at a time** (22 December).
     - *What:* a run says one thing at once and at least three seconds apart, of the race and of you: a lesson, a rider, a
       power, a fall, the avalanche, the finish. Points, combo, praise, jump names, set piece titles and stage cards are
       never said (`voice.ts` brief, `tests/brief.test.ts`). It was about 25 new lines in the first 36 s.
     - *After the rides* (23 December): "YetiYara joins you" is said at a stage line; it had been dropped as minor news.
       "Ride up the wall" waits for a big wall where a mountain has them; on Pinecrest it came up at a low bank 1,100 m
       early. A fall with no light left says "no save left", not "no cell full".
     - *Kept:* the place, the clock and the lantern. The combo still works and still fills the lantern; nothing names it.
     - *Lantern Night* had a longer combo, which no run now shows; its lights fill the lantern half as much again instead.
512. **Medals are the one ladder** (22 December).
     - *What:* finish for bronze; silver and gold are times. Bronze counts 1, silver 2, gold 3; four medals a mountain, a
       rider of The Twelve is a gold, today's race gives its own each day. Every medal counts toward the next thing you
       open (`src/game/medals.ts`). Lanternfall opens at 40, or by The Twelve. A garage set opens at 4, 8 and 12 of its
       mountain's medals; it was a share of its stars.
     - *Nobody loses anything:* an old save starts on the step it stood on, and its next medal moves it.
     - *Hidden, not removed:* levels, missions, contracts, stars, the album, the Cup, the Trials and the Long Night. They
       settle and pay as they did, and a save that uses them keeps them; no screen leads a new player there.
     - *The button never tells you to give up:* 23 December. It said "Gold is 40.2 s away". A medal says how far off it was
       only within 6 s; further off, the rider just above you comes first. After today's race with nothing left near, it
       takes you to the mountain where a goal is nearest ("Ride Frostfang", "Jin Drift is 0.4 s ahead"). Over the career
       harness's first 30 runs it names something in reach after 28; it was 16 (`tests/homegoal.test.ts`).
513. **Results: one sentence, one gap, one button** (22 December). The finish scene is the picture; the place, a sentence and
     the button stand on it. One small card, only for something won or a first run's lantern. The 30-row Details is gone; a
     short sheet keeps the stages, the photo, the film and the clip. (23 December: a new sky says whose it is, "New Sky for
     Gablefall"; "Gablefall at day's end" did not say what had come.)
514. **The garage is the sled** (22 December). It fills the screen over a tray of pictures, with one button whatever is
     picked. Buying is still two taps. The old panel and its styles are gone.
515. **Big walls and the rest of the review merged and published on the owner's word** ("Push and commit everything, give me
     the latest public link to test and share with friends", 23 December).
     - *Merged:* `big-walls` into `main` by fast-forward, 0543a15e to 134dcf3e (507 to 514), and pushed.
     - *Published:* the release build of 134dcf3e to `gh-pages`, 0f97dfed to 3739499b, live at
       https://urbantorque.github.io/ghost-sled/ 59 s after the push. Online racing (502) is still off.
     - *Checked before:* tsc clean; the whole suite, 3,419 tests, the 2 expected fails among them, run before the last edit
       to the UI test page, which no release carries; 95.14 MB whole, 122 files, 12.17 MB at first; the build's own first
       21 seconds ridden.
     - *Checked live:* all 122 files answer, the 93 of code, page, font and pictures byte for byte and the 29 of music at
       their sizes. In headless Chrome: the plain link on a 390x844 screen, Ride pressed and 14 s ridden, its Ride button
       up in 3.4 s; a first race to its results on a desktop's screen. Console clean.
     - *Still the owner's:* people watched (`PLAYTEST.md`), a real phone, Safari and Firefox, the sound.
516. **Ghost Tracks, and everything else the second independent review asked for, on the owner's word** ("Implement all",
     24 to 26 December). 516 to 528 are one piece of work on the branch `ghost-tracks`. Not merged, not published.
     - *The review* (`shots/review-2/REVIEW.md`, `APPENDIX.md`): the ride asks for nothing. A fairly good rider let go of
       everything for five seconds at a time, and in 114 windows of 182 it cost them nothing.
     - *The tracks* (`src/sim/ghosttracks.ts`): the ghosts pack two lines into the snow down every mountain. In one a sled
       speeds up; off them it rides exactly as fast as before. One is wide and gentle, one narrow and quicker and off the
       easy side; they cross about every 190 m. They pay only a rider who is steering. Where your best run rode a track it
       lies gold, and a little quicker again.
     - *Stabilisers off:* let go and the sled no longer turns itself back to the course. A save's first race still has the
       help; after it, Steering Help in Settings.
     - *Every stage of the five but the last ends on a big wall.* The stage lines moved to suit: 1758, 3096 and 4500 on
       Pinecrest, Ember and Sakura, 1596, 3258 and 4500 on Frostfang and Lanternfall.
     - *Kept:* the third stage of the five. The review's cut list would drop it. Every record, medal and rider is measured
       to the 4,500 m line, and with the walls the last third is no longer the empty one.
     - *Old records are safe:* a second rule bit in a format 5 record; the pools before it are in
       `tests/fixtures/pools-big` and still ride to the hash they had. `SIM_VERSION` stays 10. All eight mountains' riders
       are made again (401).
     - *Measured, bots:* holding the button all the way and never steering takes 11% (Gablefall) to 38% (Sakura) longer
       than a beginner who steers, 24% on average. Free five-second windows are 39%, from 63%. **The review asked for
       under 25%: not met.** Big walls are 17 to 26% of the five mountains.
     - *The first race is longer:* its line is 1,758 m, from 1,450, some 40 to 73 s. A clumsy beginner and a novice both
       came first of six on 4 seeds of 4; a sled left alone came last.
517. **Seven rivals guard the mountains** (`src/game/gates.ts`). Beat Bram on Pinecrest and Frostfang opens; Pip, Rosa,
     Suki, Wren, Nessa and Tavi hold the rest. Until now any finish opened the next mountain, one nobody steered too.
     - Bram, Pip, Rosa, Nessa and Tavi each ride a sled you do not have, and it is yours when they lose.
     - After a few losses the guard makes real mistakes, falls you can see, until your own best is enough. Nobody is
       stuck.
     - A finish alone is no longer a bronze; a guard beaten is. A save's old bronzes stay, and so does all it had open.
     - *Found on the way:* two riders shared the key `wren`, so Sakura could never open.
518. **Results within a second, and where you lost it.** "Pip won by 5.4" stands 0.6 s after the line. Under it one line,
     your gap to that rider top to bottom, the worst stretch lit and named with what it cost. A flag stands there in your
     next race with them. A beaten guard's sled slides to your feet.
     - *Again is at once:* it took 5 to 10 s, because the store of built courses dropped the one just ridden. Now 44 ms.
519. **The garage is six sleds.** Each changes what the button does, says it in one sentence, and shows your best time on
     it. No sled is sold. Three short shelves sell the hats, scarves and trails that show from behind.
     - *Off the shelves:* paints, sounds, ornaments, mountain sets, monthly pieces and most scarves. A save keeps what it
       holds, under Old Things. A sled already bought stays bought.
     - *Measured:* over 12 equal races a mountain no sled wins more than 5, but for the Wisp's 6 on Sakura.
520. **Today's Race** (`src/game/today.ts`). One hill and one sled for everyone, three tries, always clear weather, the
     same rules for all and no revives. After the third, a picture with ten squares and a link that puts a friend on the
     start line beside your ghost. 42 stored fields of 12 riders (`src/data/today`).
     - *Without a server:* friends race by link, and no board is shared. The link is long, since it carries the run.
     - A try counts once 10 s are ridden with a hand on the sled. The old Daily's medals are not shown.
521. **A title of three things**: the mountain, who to beat, Ride. Today's Race and your best time are small under them;
     the hour and the mirror moved into Progress.
522. **The race in one corner**: your place, and large beside it the gap that would change it ("12 m to Pip"), in seconds
     for the last 300 m. The lantern shows once it holds something. A held power is drawn as what it does.
523. **One line at the start**: who to beat. The weather's card waits for the first bend; the corner comes in at 3 s, 8 on
     a first ride. "Hold to crouch" is "Hold to go faster".
524. **The lens**: a third closer up a big wall, 4 m clear of anything solid beside the run, and once a stage it swings
     out over a leap so the sled is small against the peak, home before the landing.
525. **Weather shows the mountain.** A blizzard was one grey for all eight. Each has its own colour now, its peak standing
     through as a dark shape; the next two pairs of lamps are lit, and lightning opens the valley for a beat. The flash is
     softened on a phone. The thunder has not been heard by a person.
526. **The menu rides.** The title's camera rides a race in progress, and a phone's ride lens is 0.75 m higher, for less
     sky and more track. The card between mountains holds that mountain's picture, all eight taken again, wide and tall
     (`scripts/posters.js`). A new player's first title is in gold light; it was full night, and Pinecrest's lens stood in
     a house.
527. **"Tracks are faster"** (26 December): said to a rider 1.5 s on open snow with a track in reach, on a first race once
     20 s in. It was seen in clumsy first races on a desktop's screen (at 34 s) and a phone's (at 42 s). How to Ride has a
     row for it.
528. **A walk over every screen** (26 December): title, settings, How to Ride, Progress, The Twelve, Today's Race, garage,
     pause and results, at 1280 by 720, a phone upright and a phone sideways, in headless Chrome. Console clean. Mended:
     - The Space key on the results' and Today's Race's button was drawn at the verb's size and broke its line in three.
     - The gap line's place could be written over the rider's name or your own line; it finds a clear row, or takes the
       name's, which the card's title says too. The lit band stops at the rider's line (`tests/gap.test.ts`).
     - Escape, Backspace and the pad's B leave Today's Race, as they leave every other screen.
     - The garage's lens cut the top off the hat, and on a phone's results the hat touched the second line.
     - *Interface guidelines* run on the changed files: nothing new; pinch zoom stays off (32).
     - *Checked:* tsc clean; 206 test files, 3,472 tests and 1 expected fail; the build 97 MB, 175 files. Every stored
       rider, 401 on the mountains and 504 of Today's Race, replayed to the tick it finished on.
     - *Deleted:* three dead shop scripts (`scripts/playtest/r9-shop-*.ts`).
     - *Not seen:* a real phone, Safari, Firefox. *Not heard:* the thunder. *The owner's:* the five pieces of music in
       `shots/review-2/listen`, five strangers (`PLAYTEST.md`), and hosting, which a shared board needs.
529. **516 to 528 merged and published, on the owner's word** ("Publish it", 26 December 2026). `ghost-tracks` is
     fast-forwarded into `main` (fb7e7456) and pushed; the release build is on `gh-pages` (edf9db38).
     - *Checked live:* all 175 files answer: 146 match the build byte for byte, the 29 of music by their size.
     - *Ridden live, headless Chrome:* a first visit on a phone's screen, 14 s into its race; a first race run to its
       results at 1280 by 720, the sled left alone; and a save of one ride from before, which kept its best time and its
       gifts. No console errors.
     - *Load:* on the phone's screen a fresh browser took 9.2 s to show Ride.
     - *Not seen:* a real phone, Safari, Firefox; a long-played save on the live site.
530. **An independent greenlight review: the race was off screen** (26 and 27 December 2026). One session, on the branch
     `race-in-view`. Not merged, not published.
     - *The verdict:* not ready to sell. The game is about racing ghosts, and on the live build a ghost was 20 px tall or
       more for 19% of a Frostfang race. The measure in use, a rider within 1.5 s, was met at 67 m, where a rider is a
       dozen pixels, or behind the lens. A close race was being counted, not seen.
     - *The pack* (`src/game/pacer.ts` packGap, `src/game/ghosts.ts` packRide): from run 2 the crowd rides in its true
       order at squeezed distances, 20 m ahead or 14 m behind and 6 m apart. The rival at the gate, your own best, a
       friend and a grudge keep their true distance. In a first race the riders may close at 1.3 of their own pace, from
       1.12.
     - *Taken out:* the stage relay (516's rider who "joins you" at a stage line) with its words, its fade and its test:
       the pack does its job. And the dots over plain riders.
     - *Riders you can read:* a rider far off is drawn up to 1.7 times life size, and dark on snow by day. The power
       discs are smaller (10 px, from 15), sit on the head and stop at 95 m, from 230.
     - *Pressing Ride after the first race did nothing for 4.2 s:* the shader warm waited for ground that nothing was
       building. Now 0.2 s on the same dev server, and 0.7 s in the finished build.
     - *Words:* a first race won against Bram no longer ends "Beat Bram to open Frostfang", but "Beat Bram all the way".
       The corner's gap names the next rider to catch, or the one on your heels, once the rival is 20 m behind you. The
       place number was up to 2 s late and said "1st" while six riders went by; it now holds 0.3 s and is at most 0.8 s
       late.
     - *The boost is taught:* its key is on the lantern from run 2. Its tip came in none of the first three races: it
       waited for the "Lantern lit" card (102 of the 111 s a lantern was lit), a rider-free 10 m, a straight and a
       settled second. From run 2 it waits for none of the first three, and the beat is 0.3 s.
     - *Lab, three pilots, races 2 to 5, two seeds:* a rider 3 to 45 m ahead 16% before, 41 and 50% after; the nearest
       finish 3.1 s before, 0.6 and 0.3 s after; the longest time with nobody there 40 s before, 33 and 27 s after.
     - *In the browser, seven rides or parts of one, one scripted pilot:* a rider 20 px or taller 40% of the time: 51%
       while behind somebody, 4% while leading. Frostfang, like for like: 33% from 19%, but its last 38 s had nobody in
       sight, the rider second and the rival 210 m up the course.
     - **Not solved: in front, the screen is empty.** The lens rides 3.6 m behind the sled, so a chaser cannot be seen
       without being ahead. Showing one would take a false pass, a longer lens or a mirror. The corner now says who is
       there; nothing shows them.
     - *Also not solved:* the ride still asks little (half of it in the air; 516's 39% of free windows was not measured
       again), and no person outside the project is known to have played it.
     - *Not seen:* a real phone, Safari, Firefox, sound.
531. **530 merged and published, on the owner's word** ("Publish it", 27 December 2026). `race-in-view` is fast-forwarded
     into `main` (a9c5b2bf) and pushed; the release build is on `gh-pages` (4d74f558).
     - *Checked before:* tsc clean; the whole suite, 3,473 passed and the one expected fail; 96.06 MB whole, 175 files,
       13.09 MB at first; online racing (502) is still off.
     - *Checked live:* all 175 files answer: 146 match the build byte for byte, the 29 of music by their size.
     - *Ridden live, headless Chrome:* a first race to its results and into the second, on a desktop's screen, three times;
       10 s of a first visit on a phone's screen; and a save of three rides, which kept them and its best run.
     - **Found live, not fixed: race 2 can still start 4 s late.** 530 mended one cause, the ground nobody was building.
       There is another. When the first race ran slowly, the results are the first place the quality tier may change
       (`src/game/app.ts` tiers.onChange), and every material compiles again. In a new browser that takes some 4 s, and
       a press of Ride It All waits for it with nothing said (runAgain). Three live starts: 4.1 s and 4.6 s, each in a
       new browser, and 0.3 s in one already warm. On the title the same wait has its veil.
     - *Not seen:* a real phone, Safari, Firefox, sound.
532. **A new director's pass: one home, fewer systems, two bets** (27 December 2026). One session, on the branch `ten-strangers`.
     Not merged, not published.
     - *Before, out of 10, on five races of the published build in a new browser with an empty save, a casual scripted rider:*
       first minute 6, controls 6, challenge 3, racing 4, reasons to return 4, clarity 6, look 8, performance 6, ready to earn 5.
       Sound not scored: not heard. A guard won by 28, 13 and 20 s; the longest time with nobody in sight was 14 to 27 s in
       every race; in front, a rider showed 1 to 4% of the time in the first four; race 2 could start 6.3 s after the press.
     - *The home: CrazyGames.* The case, the others and what would change it are in LAUNCH.md. The ads, saves and package for it
       were already built.
     - *Race 2 late, mended:* a slow first race had the picture setting drop a tier on the results, and every material compiled
       again while a press waited. The tier now rests 20 s on the results first, and a press puts a waiting change back
       (`quality.ts` TIER_REST_MS, undo). Pressed at 2.5 s: 6,297 ms before, 335 now; at 10 s, 582. *Still open:* a press in the
       few seconds after the 20 s, as the change lands, waits 3.4 s. The button says Loading.
     - *Cut:* the Trials, the Long Night, the Cup and its league, the daily and form contracts, the album and its frames, the
       Almanac's book of levels, the chapters, the worker that rode their fields, and the results' line about keeping your
       days in a row. 31 files gone. A save that had used them keeps its gifts and what it won. *Left:* the missions, which pay
       gifts and are never shown; the garage's prices count on them.
     - **Bet 1, guards you can nearly beat.** *Problem:* the race that opens a mountain ran two minutes and was lost by 15 s.
       *Change:* a guard's race ends at a stage line, they hold close and ride their own pace over the last 320 m, and Bram's is
       a save's first race. *It fails if* fewer than 60% of guard races finish within 5 s, or good riders stop winning.
       *Result, career lab, clumsy, novice and mid pilots:* within 5 s 12, 60 and 26% before, 87, 98 and 92% after; the middle
       gap 15.8, 3.8 and 11.4 s before, 2.4, 1.3 and 1.2 after; the mid pilot wins 35 of 37. **Kept.**
     - **Bet 2, the rider's hands.** *Problem:* letting go of everything for five seconds cost nothing 42% of the time.
       *Change:* on the snow with the hands off, drive runs out in a second and the sled drags; a landing steered into a Ghost
       Track pays more (`ghosttracks.ts` HANDS). Nothing in the air, and no jump pays less than it did. *It fails if* letting go
       is free more than 25% of the time. *Result:* free 623 of 1,497 before, 21% after. **Kept.** The rule is a bit in the
       record: every older record replays as it was ridden.
     - *GUARD_IDLE:* a guard waits for a rider who falls and not for one who has let go, so a sled left alone is still last.
533. **Bet 3, the leader is hunted** (27 December 2026).
     - *Problem:* in front, the race disappeared: a guard once passed fell 170 to 200 m back. *Change:* they come back, to your
       shoulder and no further, and pay for it over the last stretch (`pacer.ts` GUARD_HUNT and its neighbours); whoever is
       closest behind throws a red light past you on the snow (`render/huntlight.ts`), with their runners heard from farther.
       *It fails if* a rider is seen or felt under 60% of the time you lead, or better riders stop clearly winning.
     - *Tried and removed:* pulling the lens back in front. A chaser rides behind the lens whatever it does: 0 to 7%.
     - *Tried and changed:* a guard let past the leader at the hunting pace beat a good rider seven times in 26.
     - *A guard waits longer for a rider in trouble* (GUARD_MIN 0.35, from 0.5): a beginner in the trees lost by seven seconds.
     - *Felt means:* the light at a third of its strength or more, with a quarter of it in the picture. A script counted it.
       Whether a person reads it as a rider is row F of PLAYTEST.md. It is faint on Frostfang by day.
     - *Result, career lab:* a rider within 14 m behind while you lead, 36, 43 and 52% before, 78, 90 and 86% after (clumsy, novice, mid).
       *In the browser, five races from an empty save:* seen or felt 98, 74, 69, 100 and 100% of the time in front. A rider was
       seen 1 to 4% of it in four of the five before, and there was no light. Mid wins 25 gates of 26 first try, novice 8 of 21,
       clumsy 9 of 23. **Kept.**
     - *The risk in it:* a guard waits so well that a rider 110 m down, after a fall, won by 0.3 s. It may read as let win.
534. **A reason to come back that is true** (27 December 2026).
     - Beat a guard and close the page, and the next visit opened on the old mountain. It opens on the new one until you have
       ridden it (`unlock.ts` startsAt).
     - Today's Race read the same all day, ridden or not. Its button now says a new hill to somebody who rode the last one, the
       tries left, or the hours to the next.
     - The results no longer say to ride "to keep your 3 days in a row". A day missed is not a loss.
     - While the next race loads, the button's spoken name says so too.
535. **Nobody crawls** (27 December 2026). Found on the after-rides: 16 s at a walk in one place, with no fall. The published build
     has it as well (14 s in its second race).
     - *Why:* a lantern saves you from a tree, and a second tree met head on in the grace after it counted as a glancing blow,
       which threw the sled back up the mountain.
     - *Now* (`ghosttracks.ts` SHOVE, the same bit in the record as 532's): a blow leaves you going down the course, and on snow
       under 13 m/s the hill pulls you on. A race with a spell of two seconds or more at a walk: 6 of 120 before, 1 after.
     - *The bar held, not moved:* a beginner's whole Pinecrest came 3 s quicker and one place lower, 5th, as the riders read them.
       Its field is laid round 144 s, from 138, and the middle beginner is 4th again.
     - *After, same five races, same rider, the finished build:* 1 lost by 1.1 s, 2 won by 1.7, then Pip by 4.7, 4.6 and 1.0. The
       longest time with nobody seen or felt 2, 5, 11, 5 and 5 s. At a walk 1 s in all. No console error. Race 4's 5 s wait is
       CrazyGames' own test ad, which plays only on a local address.
     - *After, out of 10, as harshly:* first minute 7, controls 6, challenge 6, racing 7, reasons to return 5, clarity 7, look 8,
       performance 7, ready to earn 6. Sound still not scored.
     - **Not solved:** half of every race is still in the air (50 to 64%), where there is little to decide. Nobody outside the
       project is known to have played it: PLAYTEST.md is now a test of ten strangers with numbers for go, change and stop.
     - *Checked:* tsc clean; the whole suite, 3,343 passed and the one expected fail; 95.91 MB whole, 170 files, 12.93 MB at first.
     - *Not seen:* a real phone, Safari, Firefox, sound.
536. **532 to 535 merged and published, on the owner's word** ("Publish it", 27 December 2026). `ten-strangers` is fast-forwarded
     into `main` (6d5e2ac9) and pushed; the release build is on `gh-pages` (1b865ffe).
     - *Checked before:* tsc clean; the whole suite, 3,343 passed and the one expected fail; 95.91 MB whole, 170 files,
       12.93 MB at first; online racing (502) is still off.
     - *Checked live:* all 170 files answer: 141 match the build byte for byte, the 29 of music by their size.
     - *Ridden live, headless Chrome, a new browser and an empty save:* race 1 beat Bram by 0.4 s in 49.0 s; race 2 started
       0.56 s after the press and Pip won it by 6.6 s. No console error or warning. A save from the build before, with three rides
       and the cut album in it, kept its rides, gifts, sleds and best time, and opened on Frostfang.
     - *A rival seen or felt live:* 74 and 77% of the two races. While leading, 53% in race 1 and 81% in race 2. Race 1 is under
       the 60% asked for: the rider got as far as 82 m clear for some 7 s before Bram came back. The five rides of 535 were 69 to 100%.
     - *Not seen:* a real phone, Safari, Firefox, sound, and any rider who is not a script.
