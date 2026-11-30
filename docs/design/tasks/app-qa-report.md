# app-qa report

Task spec: `docs/design/tasks/app-qa.md`. Progress log: `docs/design/tasks/progress/app-qa-impl.md`. Evidence:
`test-output/app-qa/` (git-ignored). All times UTC. Nothing committed.

## 1. Deterministic test clock (item 1)

**Finding before any change: the budgets the spec names never ran in `firstplay.mjs`.** Under `?test=1` the game starts with
`realtime = false` (`src/game/Game.ts`): `SimDriver.frame` returns before `TickClock.run`, and the founding flow's
`running()` is false, so every tick of `firstplay.mjs` comes from `__game.step()` or `skipLapse()`. Two traced runs from
`docs/handoff/saves/s2-handover.save` (`test-output/app-qa/det0/{a,b}`, `FIRSTPLAY_TRACE=1`: tick, state hash and camera focus
after every `step`, every command and changed intent) had identical commands and intents; the camera focus differed from the 29th
step call and the state hash from the 62nd (tick 36102, the walk of beat 13 -> 14). Cause: the locomotion LOD observer
(`src/game/lodObserver.ts`) is sampled before every tick from `views.focusPoint`, i.e. the camera's follow target, which is refreshed
only when a frame is drawn: how many frames the browser drew between two scripted steps changed which walkers took coarse steps.
A second leak of the same kind: the free observer after the colony view took its focus from the blended camera of a view
transition, which advances with drawn frames (the first full proof pair matched to the 8x days, then differed: day-2 P 6.97 / 6.83).

**What was built** (test mode only; players' builds unchanged):
- `?test=1&fixedTicks=1` (`src/game/flags.ts`; `Game` reads it from the URL in test mode, `src/main.ts` is not mine and was not
  touched). Every real frame counts as `FIXED_FRAME_DT_S` = 1/60 s whatever the wall clock says (`Game.onFrame`); real-time ticking
  (`__game.realtime(true)`) runs `TickClock.runFixed`: every owed tick, no millisecond budget, no per-frame cap, no dropped backlog
  (`src/game/loop/tickClock.ts`, `simDriver.ts` `FrameOptions.fixedDt`); the founding time-lapse runs the ticks owed for the fixed
  frame when watched and `FIXED_LAPSE_SKIP_TICKS` = 300 per frame when skipped, with no real-time budget
  (`src/game/flows/founding/lapseRunner.ts` `fixedSkipTicks`, `flow.ts`).
- The LOD observer reads the simulation, not the drawn camera (`GameSession.simFocus`: the possessed or followed ant's position;
  `ViewDirector.rigFocus`: the colony rig's target, or where the free observer rig's own view ray meets the ground).
- The lineage record id (`progression.lineage.colonyRecordId`, `c<seed>-<Date.now() base 36>`, written by
  `src/game/flows/epitaph/lifecycle.ts`) is `c<seed>-0` under the option (so under the option every game of one seed has the same id in
  one profile's Lineage; test runs only; the evidence is the state-file comparison, and since the fix pass the unit test
  `src/game/flows/epitaph/lineageRecordId.test.ts`: host stub with `fixedTicks` -> `c<seed>-0`, without it `Date.now()`; red with the fix reverted): two title runs had identical checks but different state
  hashes from tick 1, and that id was the only difference in the whole 10 MB state (`test-output/app-qa/hashprobe/run.log`,
  `hash/a` vs `hash/b` state files at beat 03 identical once the id is normalised).
- The harness adds `fixedTicks=1` to every query with `test=1` unless it names `fixedTicks` or `--real-clock` is given
  (`tools/harness/play.mjs` `withFixedTicks`); README and `tools/harness/README.md` say so. `firstplay.mjs` gained
  `FIRSTPLAY_TRACE=1` (per step: tick, state hash, camera focus and LOD focus; commands and intents; `<out>/trace.jsonl`) and
  `FIRSTPLAY_CELL_CHECKPOINT`; the dump also carries the possessed ant's prompt (instrumentation only).

**Players' path unchanged.** `src/game/loop/tickClock.schedule.test.ts` and `src/game/flows/founding/lapseRunner.schedule.test.ts`
pin the default schedule (ran / dropped / budget hit / owed per frame over 64 frames of mixed frame times, speeds and tick costs on an
injected clock; watching and skipping lapse frames) as recorded on the untouched code; green after the change. The fixed path:
`src/game/loop/fixedClock.test.ts` (red without the change: 3 of 3 failed; green with), `src/game/session.simFocus.test.ts` and
`src/game/views/rigFocus.test.ts` (each pointed once at the camera's `focusPoint`: red, 3 of 3), `src/game/flags.test.ts`.


**A third race, in the script.** The first untraced seed-1 pair (`runs/f1-a`, `f1-b`) differed from beat 6 on (the traced pairs had
matched, presumably because tracing slowed the page enough that a frame always ran in between; not checked): beats 4 and 5 press W and T and step the game at once, so
the frame that reads the key ran before or after the step's ticks. `firstplay.mjs` now waits two frames after those two presses (a
player's key is always read by a frame before game time passes); every other key press of the script was already followed by frames.
`f1-a` and `f1-b` show the race's two outcomes (11 or 14 first workers).

**Proof (acceptance 1).** All with the option, untraced unless said:

| pair | what | result |
|---|---|---|
| `proof/r2-1`, `r2-2` (traced) | resumed `docs/handoff/saves/s2-handover.save`, beats 14-25 | 176 of 176 step hashes equal; every check equal (days: workers 10, 10, 10, brood 11, 16, 15, P 2.94, 6.39, 1.5, C 10.09, 14, 12.81; delivery, trail 0.008683419875507314 to the last digit); save / load hash e4496436 both |
| `runs/r2-a`, `r2-b` | the same, untraced | every check equal between the two; days and save / load hash (e4496436) also equal to the traced pair |
| `runs/f1-c`, `f1-d` (per-beat dump) | seed 1 title to 25 | 28 of 28 per-beat state hashes equal (founding, lapse, hand-over, trail, days, save, continue); every simulation check equal (days: workers 14, 14, 14, brood 10, 18, 17, P 3.78, 9.43, 2.16, C 11.74, 13.05, 15.01; outcome 14 workers, reserves 0.443); save / load hash 1224313f both. One check differs: `chamberCamera` (beat 8's camera pose, cell-camera azimuth -58.6 against -60.4 degrees): the camera eases per drawn frame, so pictures are not pixel-identical; the game is. |
| `proof/f1-1`, `f1-2` (traced, before the lineage-id and key fixes) | seed 1 title to 25 | every check equal, 1606 of 1606 step ticks and LOD focus points equal, state hashes all different: the lineage id (above) |

| `runs/f3`, `runs/f3-pose` | seed 3 title to 25, plain (no trace, no dump) | every simulation check equal; only `shaftCamera` and `chamberCamera` (camera poses) differ |
| `card2/s1` vs `runs/f1-c` | seed 1 title to beat 12b, plain against dumped | the 16 checks they share equal but `chamberCamera` |
| `runs/r1` vs `runs/f1-c` | the s1 hand-over save resumed, against the seed-1 title run from beat 14 on | trail, delivery, directives, roster, follow, markers, dig plan, slice labels, days, saves equal (the save is this founding's hand-over) |

`checks.generateS` (wall seconds of world generation) is excluded by name from every comparison. **The real-time path:** every
firstplay run advances the game by `step()`; `TickClock.runFixed` and the lapse's fixed frame are exercised in the browser by
`tests/e2e/flow.mjs`, which turns `realtime(true)` on: it passes under the new default (`runs/flow`). With the option ticks follow
frames drawn, not seconds: a script that waits in wall time with real time on (`flow`, `photo`, `look3-det`) gets as many ticks as
frames were drawn, reproducible only if it waits by frames. Not run under the new default: `photo`, `look3-det` and the other e2e
scripts outside item 9's list.

**Known camera reads left (not on the LOD path, not used by `firstplay.mjs` in a way that changes the game):** `cheats.here()`
(`src/game/debug/cheats.ts`, the default position of spawn cheats when nobody is possessed) and `GameSession.possessCommand`'s
`nearPos` for role keys still read the drawn camera's focus; a script that spawns at "here" or possesses a role among several
candidates right after a camera move can still differ run to run. Owner: app (this file's successor), when a script needs it.

## 2. Baseline triage (item 2; `test-output/app-qa/base/`, main c99eb1d, before any change)

| Script / beat | Cause | Owner | Status |
|---|---|---|---|
| `hud`, `stage1a`: "not playing after autostart" | The baseline ran them with `test=1&quality=test`; their headers ask for `autostart=1&seed=1`. Not a defect of the game. | run set-up | Rerun with their query: both pass strict (section 9). |
| `lifecycle`: "Cannot read properties of null (reading 'sim')" | Same: needs `autostart=1&seed=1` (no game to read). | run set-up | Rerun with its query: fails later, at the flight shot (section 9). |
| `panels` strict: "opening.done is written directly", "alert ... written into progression.alerts" | Two stand-ins left after early-growth B4/B5 fixed their causes in the sim. | app (`tests/e2e/panels.mjs`) | Removed: the hand-over through `cheat.completeFounding` (the test world's opening finishes, phase handover then done); the alert by crowding the nursery with 120 resting workers (staged: spawned by `cheat.spawnAnts`, the crowding is not grown by play) until `diag-nest-space` raises `nest-crowded` with its own chamber focus (raised at tick 2375, focus chamber 12, "crowding 1.16"), the spawned workers killed after the check. PANELS_STRICT passes, 0 stand-ins (`runs/panels`). |
| `firstplay` seed 2 title to 25: beat 23 `page.click` timeout on `pause-save` | The beat-22 picture shows the onboarding hint "Y Why?" over the scene; the pause menu was visible (the check before the click passed) and the click timed out 60 s later. Not reproduced: with the deterministic clock seed 2 title to 25 passes beat 23 (section 9). Not chased further. | app (script / pause menu) | Not reproduced. |
| `firstplay` seed 3 beat 22 (passed): a stem across the right third of the frame | `clearPose` tested only the free-space field along the line of sight; plants and stones are primitives, not in that field. | app (script) | **Not fixed** (item 8: the stem is still there in `runs/f3-pose/22-day-3-8x.png`). |
| `full-s2/21`, `full-s3/21`, `25`: alert "Nest space - food space 1000000.00" | `src/sim/colony/nestSpaceDiag.ts` writes `food space ${p.food.toFixed(2)}` and the food pressure is a 1e6 sentinel when the nest has no food room. | sim (colony diagnostics) | Reported. Reproduction: any hand-over save, e.g. `docs/handoff/saves/s3-handover.save`, 8x for a day. |
| `full-s3/22`: "Brood growth has stalled - carbohydrate" with C 16 in store | Not chased; the stall cause is the sim's. | sim (colony economy) | Reported. |

## 3. Labels (item 3)

**(a) "Stalled: No diggers free" while the colony digs another plan: fixed (app).** `src/ui/overlays/catalogue.ts`
`waitingForDiggers` / `planStatusWords`: a plan the nest module marks `stalled` / `no-diggers` while another plan of the colony is
`active` reads "Waiting" with the reason "Waiting for diggers" (no warning glyph) in the dig-plans legend (`src/ui/overlays/Legend.tsx`),
and its outline is drawn as a queued plan, not cross-hatched red (`src/game/views/colony/markerScene.ts`). "Stalled" with "No diggers
free" only when no plan of the colony is being dug. Words in `src/content/text/words.ts` (`PLAN_WAITING_WORD`, `PLAN_WAITING_REASON`).
Test `src/ui/overlays/planStatus.test.ts` (4; red before the functions existed). The sim's `dig-stalled` alert (GDD 08 alert table,
raised by `src/sim/progression/diagnostics.ts`) still says "Dig plan stalled" in that case: owner sim (progression), if wanted.

**(b) "E Drink sugar" for the queen in the nest: not fixed here; the cause is in the sim.** Reproduced on the resumed seed-1 run
(`test-output/app-qa/prompt-s1/dump.jsonl`, `firstplay.mjs` with `FIRSTPLAY_RESUME=docs/handoff/saves/s1-handover.save FIRSTPLAY_DUMP=1
FIRSTPLAY_UNTIL=19`; the dump now carries the possessed ant's prompt and its target): the prompt's target is the sugar spill the script
lays near the nest (source 9215, kind `sugar`, at y +19.7 mm). Beat 14: the worker is 85 mm from the spill's centre on the surface and is
offered "Drink sugar" (ok). Beat 16: the worker stands in the royal chamber 20 mm under ground and is offered "Drink sugar" (ok). Beats
17-18: the queen in the royal chamber, 88 mm away horizontally and 35 mm under the ground, is offered "Drink sugar - busy". The HUD shows
what `promptView` (`src/sim/ants/player/prompt.ts`) returns: the candidate comes from `promptCandidates`
(`src/sim/ants/player/targeting.ts`), whose query is widened by the largest source radius; that its reach test then passes a wide source through
the soil is the likely mechanism, not verified (the spill's radius and the contact distance were not read out). Owner: sim (possession prompt / targeting). Not patched in the UI (the rule of this task: a
cause in `src/sim` goes in the report); the acceptance table marks 3b not fixed.

## 4. Colony orders at 1280 x 720 (item 4): the scroll made visible

The drawer's body was already scrollable; at 1280 x 720 the Defend row stood under the bottom edge with no sign of more (headless Chrome
draws no scrollbar; a player's Chrome draws a thin one). `src/ui/hud/DrawerShell.tsx`: while part of the body lies under the bottom edge
(`src/ui/hud/drawerScroll.ts` `moreBelow`, 8 px slack; watched on scroll, resize and content changes) a "More below" cue with a chevron
stands over a fade at the drawer's bottom; a click scrolls on by 80 % of the body (smooth unless reduced motion). A thin scrollbar is
styled too (`src/ui/hud/hud.css` `.fd-more`). Every right drawer (`DrawerShell`) gets it. Test `src/ui/hud/drawerScroll.test.ts`
(red before: module missing). Pictures (`test-output/app-qa/orders-before/`, `orders-after/`, all looked at), `tests/e2e/appqa-orders.mjs`:

| size, UI scale | body / content height | Defend row bottom | cue before | cue after |
|---|---|---|---|---|
| 1280 x 720, 100 % | 635 / 1858 px | 762 (screen 720) | none | "More below" |
| 1280 x 720, 150 % | 593 / 2349 | 979 | none | shown |
| 1920 x 1080, 100 % | 953 / 2781 | 1141 (screen 1080) | none | shown |
| 1920 x 1080, 150 % | 890 / 3518 | 1468 | none | shown |

The panel does not fit at any of the four: it holds five sections (Workforce, Brood, Diet, Stores and safety, Nest). Also seen: at
1920 x 1080 and 150 % (compact layout, full-width drawer) the onboarding hint "Y Why?" stands over the drawer's title bar.

## 5. Outcome card (item 5)

Cause, from the shot numbers the run logs (`shot at outcome`): on seeds 2 and 3 the queen stands on the steep wall of the throat at the
hand-over, so the card's picture is the cell camera's side view (a vertical section), framed on the cell's view-independent sphere grown
toward the entrance's mouth by up to 1.4 x (`sphereWithPoint(..., SIDE_SHAFT_GROW)`): seed 2 framed a sphere of 27.7 mm for a cell fitted
at 11.7 mm, seed 3 29.6 for 11.9. The cell came out a third of the band (about 155 px of 406) and the section reached the ground at its
top: the pale cut piece beside the HUD's corners is a stone at the ground's edge (seed 2) and stems at the mouth (seed 3), cut by the
section. Fix (`src/game/flows/founding/shotSubject.ts` `cardSideSphere`): the sphere is centred on the cell's own sphere and is as large as
the cell fitted from above, the queen's reach from the centre (so she stays in frame), or `CARD_SIDE_MIN_BALL` 0.8 of the cell's sphere
(the section shows the cell's height, which on seed 3 is a third more than its width), whichever is largest, never larger than that
sphere; it no longer grows toward the mouth. Test `src/game/flows/founding/cardSideSphere.test.ts` (3; its first version was red against
the grow-toward-the-mouth code). Pictures, looked at, `12b-outcome-card-settled.png` (same founding each time: deterministic clock):

| seed | before (`base/full-s*`) | after |
|---|---|---|
| 1 | not in the baseline | `runs/f1-a`: the cell in the upper middle, the throat leaves it upward through the top of the frame (part of the open cavity); no ground |
| 2 | cell about 155 px, a pale cut stone in the top right corner beside the HUD | `runs/f2`: cell about 190 px in the middle of the band, no ground, no stone |
| 3 | cell about 130 px, the ground line and two stems along the top edge | `card2/s3` and `runs/f3`: no stems along the top, but a pale cut piece of ground-level geometry at the left edge behind the tool rail (fix-pass look); the cell about 1.5 x larger, its throat leaves through the top of the frame and the cell's upper end touches the top edge |
| 1 (after the key fix of section 9) | - | `card2/s1`: the cell large, its top touching the top edge of the screen |

**Not finished.** Seed 2 is framed whole. Seed 3 (`card2/s3/12b-outcome-card-settled.png`, looked at again in the fix pass) still shows
a pale cut piece of ground-level geometry at the left edge of the frame, behind the tool rail (x 0-60, y 0-220), and the throat leaving through
the top; seed 1 (`card2/s1/...`) cuts the cell at the top edge. The sphere is centred on the cell's view-independent sphere, which sits lower than the cell's middle where the throat
joins (seeds 1 and 3): the cell's top now touches the top edge and the throat leaves through it. Seed 2 is framed whole, in the middle
of the band. Next step for the owner of the shot (app): centre the side view on the cell's own extent at the plane (the fitted cell's
centre) rather than the ball's centre, and check seeds 1-3 again (`FIRSTPLAY_UNTIL=12b`, about 3 minutes a seed now that the
founding is reproducible).

## 8. Beat 22's observer pose (item 8): not fixed

`tests/e2e/lib/firstplay-steps.mjs` `clearPose` tested the free-space field along the line of sight only; plants and stones are world
primitives, not in that field. What the code does now (fix-pass reading of the file): it tries 24 camera positions on a circle `back` BU
from the subject and `up` BU above it and takes the first that passes; a position fails when `query.dig(camera, 4 BU).prim` reports a
primitive within 4 BU of the camera; when a plant of `query.plants()` stands within 3 BU (horizontally) of the line of sight over its first
95 %; or when, at 48 samples along the line (stopping 1 BU short of the subject), the free-space field is below 0.3 BU or `query.dig` finds a
primitive within 2.5 BU over the near 60 % of the line and within 1 BU over the rest. If no position passes it falls back to the first
position (angle 0), unchecked.

Before: `base/full-s3/21-day-2-8x.png`, `22-day-3-8x.png` (a pale stem across the right third). **Not fixed:** `runs/f3-pose/22-day-3-8x.png`
(looked at again in the fix pass) still shows the pale stem down the right fifth of the frame, the same as `runs/f3`: either the stem is neither
a primitive `query.dig` reports nor a plant of `query.plants` (a render-only vegetation blade?), or every candidate failed and the fallback
is the same pose. Which runs used this final `clearPose`: `runs/f1-c`, `f1-d` and `f3-pose` (05:09-05:28 UTC). `f1-a`, `f1-b`, `r2-a`, `r2-b`,
`f2`, `f3` and `r1` ran before the change (logged at 04:50 UTC) with the earlier version (primitive within 4 BU of the camera or 1 BU of the
line, no plant test); `r3` started at 04:53 and which version it loaded is not recorded. Next step (app, script): log which test rejects each
of the 24 candidates on seed 3 and what object the stem is; give the fallback the least-bad candidate.

## 6. Water (item 6)

Staging: the seed-2 founding cell at the first clutch (water rising round the queen), exported by `firstplay.mjs`
(`FIRSTPLAY_CELL_CHECKPOINT`, `test-output/app-qa/s2-cell.save`), shot with `tests/e2e/app4-water.mjs` at medium (cell camera, colony
view high / low / edge, and a downpour puddle outdoors): `water-head/` (this tree with the HEAD flood files), `water-before/`,
`water-after/`.

- **(c) straight diagonal edge of a partly filled last layer: not done (a change was tried and removed).**
  `src/render/world/weather/floodShore.ts` `levelFill` (used by `floodWater.ts` `sheetOf`): the sheet is drawn over every lattice
  sample open at the water level that is joined to the flooded samples, inside their bounding box grown by one sample, so standing water
  is level across the room instead of ending along the sim's fill order; the sim's wet set (`buildSpill`'s default order) is not touched.
  Test `src/render/world/weather/levelFill.test.ts` (3; red before: no such export). On the staged cell the sheet grew from 1020 to 1356
  triangles and the cell-camera picture looks the same (`water-head/head-08-cell-camera.png` against
  `water-before/before-08-cell-camera.png`): its straight left and top edges are not the last layer's fill order. Their cause was not found
  (suspects: the nest shader's under-water tint `FLOOD_VOLUME`, whose edge follows the voxel floor; the shore ring at the flooded set's
  border). Removed again (no picture showed an effect): `floodShore.ts`, `floodWater.ts` and the DEVIATIONS row are back as on main.
- **(a) flood water edge-on as a pale band: not done.** The staging did not reach an edge-on view (`APP4_EDGE=-25` orbit had no effect
  on the cell camera; the colony view's 6-degree pitch still looks down), so there is no before picture of the band on this tree.
- **(b) outdoor puddles pale at grazing angles and black at night: tried and withdrawn.** A shallow puddle's Fresnel opacity capped at
  35 % (rising to the full term at 8 mm) made the puddle's rectangular cell outline show as a pale translucent strip over the soil
  (`water-after/after-outdoor-puddle.png`; the strip's luminance 0.06 -> 0.11 against `water-before/before-outdoor-puddle.png`), worse to the
  eye; reverted. The black puddles at night are visible in `night-before/before-h22-clear-surface-medium.png` (around the ant). The
  puddle is a set of cell rectangles (`src/render/world/water/waterRenderer.ts` `buildWaterGeometry`): its outline needs a shore value per
  vertex like the flood sheet's before any opacity rule can look right. Not done.

## 7. Night leaf litter (item 7): fixed in the fix pass (first pass left black leaves)

Staging `tests/e2e/look3.mjs` (seed 1, medium, 22:00 and 02:00 clear, at ant height on the surface and the observer's low view).
Relative luminance (sRGB decoded) measured on the PNGs with `test-output/app-qa/lum.mjs`, median of a box inside the leaf and of a box of
bare soil beside it (boxes in `docs/design/tasks/progress/app-qa-fix.md`).

**First pass** (`night-before/`, `night-diag/`, `night-after/`): the pale leaf is the draped decor leaf (`src/render/world/decor/drapedMaterial.ts`;
hidden, it is gone: `night-diag/diag-v1-nodraped-...`). `DECOR_LEAF.nightAlbedo` 0.18 / 0.15 -> 0.05 / 0.045 took the cream leaf down, but
the leaves without the moon's sheen became black leaf-shaped holes (review: `night-after/after-h2-clear-observerlow-medium.png`).

**Cause of the lit / unlit split (fix pass, `test-output/app-qa/night-fix/diag/`, `spec/`).** Variants of the same staged frame with the
draped material patched in the page: shadow receiving off, transmission off, the leaf normal forced flat: the leaf numbers hardly moved
(the near leaf at 02:00: 0.0054 before, 0.0054, 0.0054, 0.0074; the far leaf 0.1005, 0.1005, 0.1005, 0.105). Specular off: the far leaf at 02:00
fell from 0.1005 to 0.009 and the fresh leaf at 22:00 from 0.070 to 0.021, and with specular off the same leaf reads the same at both hours
(0.0075 / 0.0086). So the "lit" leaf was the moon's specular sheen at a grazing view, which the albedo factor does not touch, and at 0.045 the
diffuse of every leaf without sheen was near black. The review's reading (N.L, leaves facing away from the moon) is not what the frames
show; the fix works on the specular and on the albedo spread instead (the atlases differ a lot in brightness: leaf to leaf about 15 x with
specular off). Tried and dropped (sweeps, numbers in the fix log): a night light floor (an unshadowed flat share of the moonlight, up to 2 x)
and a night desaturation did not lift the darkest leaf (a near fresh leaf); what did was a pivot of the fresh atlas close to the dry one with
no specular at all (at 0.1 the grazing sheen kept far leaves above near ones).

**Fix** (`drapedMaterial.ts`, `DecorRenderer.ts` `syncUniforms`, `shared.ts`, `tuning.ts` `DECOR_LEAF.night`): a night term on draped leaf pixels
only (`dcLeaf`, set in the leaf branch, which also draws the leaf's contact-shadow fringe, so the specular cut applies to the fringe too,
where specular is negligible; petals, grit, wrappers, needles and moss untouched), scaled by the night weight: the leaf's direct and
environment specular x `specKeep` 0 at full night (`uDcNightSpec`), and its albedo luminance pulled toward a pivot x nightAlbedo (fresh 0.21,
dry 0.3), keeping `contrast` 0.1 of its log contrast (`uDcNight`); `nightAlbedo` fresh 0.21 / dry 0.18. By day the uniforms are neutral
(`uDcNight` = 0, `uDcNightSpec` = 1) and the shader skips both terms. Ground exposure not touched. A wet leaf at night has no sheen now.

`night-fix/before/` is a run of the same staging on the first-pass tree (the four source files stashed), `night-fix/after/` on the fixed tree:

| leaf / soil beside it, observer low, medium | 22:00 before | 22:00 after | 02:00 before | 02:00 after |
|---|---|---|---|---|
| lit leaf (22:00 the fresh leaf left of the grass, 02:00 the far dry leaf on the right) | 0.0701 / 0.0325 = **2.16** | 0.0352 / 0.0325 = **1.08** | 0.1005 / 0.0446 = **2.25** | 0.0288 / 0.0446 = **0.65** |
| unlit leaf (the near dry leaf at the bottom) | 0.0118 / 0.0292 = **0.40** | 0.0303 / 0.0292 = **1.04** | 0.0054 / 0.0379 = **0.14** | 0.0319 / 0.0379 = **0.84** |
| darkest leaf (near fresh leaf, bottom centre) | 0.25 | 0.72 | 0.11 | 0.53 |
| second near dry / second far dry leaf | 0.59 / 0.27 | 1.03 / 1.27 | 0.11 / 1.96 | 0.70 / 0.84 |
| surface plate, the leaf under the ant | 0.12 | 1.16 | 1.40 | 0.77 |

Pictures, looked at: before (`before-h22-...`, `before-h2-clear-observerlow-medium.png`): a cream leaf by the grass at 22:00, the near maple
leaves black leaf-shaped holes with the white grit on them, at 02:00 the far leaves pale; surface 22:00 a black leaf under the ant, 02:00 a
pale blue-grey sheen on it and a pale patch beyond. After: no black holes and no pale patches; the leaves lie at about the soil's level as
brownish to reddish shapes with faint veins, the near ones easy to read as leaves, the far and fresh ones quiet (at 22:00 the far ones are
hard to pick out); on the surface plates the leaf under the ant is a dark brown leaf a little lighter (22:00) or darker (02:00) than the soil.
Day: `before-noon-` against `after-noon-observerlow-medium.png`: identical but for 12 pixels at one leaf's cut margin (x 635-651, y 447-453;
the compiled shader text changed, the day path does not run the new terms); the day proof is that guard plus the uniform test. Ground
exposure: surface plates' ground median 0.234 / 0.281 before and after. Draw calls and triangles (medium, staged): low view 87 / 765,542 and
noon 88 / 765,348 both; surface 02:00 120 / 896,249 both; surface 22:00 192 / 1,105,551 after against 194 / 1,110,169 before (-1 %, the staged
worker's surroundings; the fix adds no geometry and no draw call). Low and high not staged.

Tests: `src/render/world/decor/nightLeaf.test.ts`: the measured lit, unlit and darkest leaves at both hours in [0.5, 1.3] (`NIGHT_LEAF_MEASURE`;
red with the first-pass numbers: 2.16 and 2.25 > 1.3), the measured-at values equal to the current `DECOR_LEAF`, the uniforms zero by day
(absent and 0), full at night and ramping at dusk, and the shader's leaf-only, guarded terms (the last two red with the source stashed).
`docs/design/gdd/DEVIATIONS.md` D-APPQA-3 updated.

Still pale at night: the white grit (small pale stones), not leaves (not in this item).

## 9. The runs (item 9), all with the deterministic clock, `test-output/app-qa/runs/`

| run | query / env | result |
|---|---|---|
| `f1-c`, `f1-d` (also `f1-a`, `f1-b` before the key fix) | seed 1, title to 25 | pass, 26 beats, no stand-in; growth 14 / 14 / 14 workers, brood 10 / 18 / 17 (`f1-a`: 11 workers, brood 17 / 19 / 19, pass) |
| `f2` | seed 2, title to 25 | pass, 26 beats (beat 23 passes: the baseline's click timeout not reproduced); 9 workers, brood 8 / 14 / 17 |
| `f3`, `f3-pose` | seed 3, title to 25 | pass, 26 beats; 11 workers, brood 11 / 18 / 18 |
| `r1` | resumed s1 hand-over | pass; 14 workers, brood 10 / 18 / 17 |
| `r2-a`, `r2-b` | resumed s2 hand-over | pass; 10 workers, brood 11 / 16 / 15 |
| `r3` | resumed s3 hand-over | pass; 10 workers, brood 11 / 18 / 17 |
| `panels` | PANELS_STRICT=1, autostart seed 2 | pass, 0 stand-ins |
| `stage1a` | STAGE1A_STRICT=1, autostart seed 1 | pass, 0 stand-ins |
| `controls` | title=0 | pass (its finding: "after a tapped drink the action 'harvest-liquid' keeps running with a full crop", early-growth D item 7) |
| `views` | | pass |
| `hud` | HUD_STRICT=1, autostart seed 1 | pass, 0 stand-ins |
| `save` | seed 7 | pass |
| `lifecycle` | autostart seed 1 | first run **fail** at the flight shot ("flight-hud not on screen": the take-off prompt still up). Passed with `--real-clock` (`lifecycle-realclock`). Cause: the script steered the flight by writing the sim's player intent directly; a frame drawn between that write and the step replaced it with the empty keyboard intent, and the fixed clock draws many more frames during the possession transition, so the gyne sank and the flight ended. `tests/e2e/lifecycle.mjs` now steers through `__game.setIntent` (the debug API's held intent): `lifecycle2` pass. |

All firstplay growth checks pass (the R4 / R32b protein gate of early-growth did not stop growth in any of these runs).

**Pictures of the three full runs, looked at** (contact sheets `test-output/app-qa/sheets/f1c-*.png` (seed 1 with the final script;
also `f1a-*`), `f2-*.png`, `f3-*.png` and the cited single frames). Also seen on seed 1 (`f1-c/09-sealed.png`: a pale crescent at the
cell's right end; `f1-c/17`: a white blob beside the queen), not investigated. What a player would still call broken or unfinished, most serious first:
1. **"Drink sugar" offered through the soil** (`runs/f2/17-queen-colony-orders.png`: "Drink sugar - busy" for the queen in the royal
   chamber; `f3/16`, `f3/17`, `f1-a/14`): sim, section 3.
2. **Possession camera against a wall** at beat 14 on seed 2 (`runs/f2/14-worker-following-trail.png`: a blurred brown surface fills
   the frame round the worker): app (possession camera), not investigated.
3. **"Nest space - food space 1000000.00"** alert (`f1-a/21`, `f1-a/25`, `f2/21`, `f2/25`): sim, section 2.
4. **The stem across the observer's pose on seed 3** (`f3/21`, `22`, `25`): app (script), section 8.
5. **Outcome card on seeds 1 and 3**: seed 1 cuts the cell at the top edge; seed 3 the throat through the top and a pale cut piece at the left edge behind the tool rail (`card2/s1`, `card2/s3`, `f3/12b`): app, section 5.
6. **Hazy days are grey and flat** (`f1-a/21`, `22`, `25`: weather "Haze", the whole frame grey-white): look, not investigated.
7. **The onboarding hint "Y Why?"** stands over the scene at beat 21 and over the Colony orders drawer's title bar in the compact
   layout (`f1-a/21`, `orders-after/after-orders-1920x1080-ui150.png`): app (hint placement).
8. Water items 6a and 6b (section 6).

## 10. GPU sanity (item 10, information only)

`tests/e2e/frametime.mjs` through the harness with the new `--gpu --channel chromium` options (`GPU_ARGS`: ANGLE's default back end,
no SwiftShader flags; the default flags are unchanged), seed 1 after the hand-over, observer over the nest, 300 frames per quality,
`renderFrame({settle: 0})` wall time with one tick between frames, 69 ants (`test-output/app-qa/gpu/run.log`; the run's exit 1 is a
favicon 404 of the full Chromium channel only):

| quality | median ms | p95 ms | min / max ms | draw calls | triangles |
|---|---|---|---|---|---|
| low | 8.6 | 11.9 | 6.5 / 20.8 | 83 | 582,754 |
| medium | 10.0 | 13.4 | 8.4 / 139.7 | 121 | 804,174 |
| high | 11.5 | 14.5 | 9.5 / 29.0 | 131 | 1,081,038 |

The renderer string was not logged in that run, so that these ran on the RTX 4070 rather than a software path was inferred from the frame
times (SwiftShader takes hundreds of ms a frame here). Fix pass: `tests/e2e/frametime.mjs` now logs and returns `gpu` (vendor and renderer
through `WEBGL_debug_renderer_info` on the game's own context, the masked strings when the extension is missing). One short run with it
(`test-output/app-qa/gpu-renderer/run.log`, `--gpu --channel chromium`, FRAMETIME_N 100): renderer "ANGLE (NVIDIA, NVIDIA GeForce RTX 4070
Laptop GPU (0x00002860) Direct3D11 vs_5_0 ps_5_0, D3D11)"; medians 12.3 / 14.3 / 12.5 ms, p95 18.4 / 22.6 / 19.2 ms at low / medium / high
(100 frames each, so noisier than the table; the table above is not replaced).

## 11. MANUAL

`docs/MANUAL.md`: Colony orders (the panel scrolls; "More below"), dig plans ("Waiting for diggers"). The rest of the manual was not
re-read line by line against the runs; nothing the runs showed contradicted the sections touched by this task's items.
README (the deterministic clock, the `fixedTicks` flag), `tools/harness/README.md` (`--real-clock`, the added query flag).

## 12. Still unfinished, most serious first

1. Item 3b: the prompt offers sources through the soil and from far away (sim; section 3).
2. Item 6b: outdoor puddles pale at grazing angles by day and black at night; their outline is the puddle cells' rectangles (app/render;
   section 6). Item 6a not staged.
3. Item 8: the stem over beat 22's pose on seed 3 (script; section 8).
4. Item 5 on seeds 1 and 3: seed 3 still shows a pale cut piece at the left edge behind the tool rail and the throat leaving through the
   top; seed 1 cuts the cell at the top edge (app; section 5).
5. Possession camera against a wall at beat 14, seed 2 (`runs/f2/14`).
6. Item 6c: the straight water edges in the flooded cell; cause not found. (Item 7's black unlit leaves: fixed in the fix pass, section 7.)
7. Camera reads left outside the LOD path (`cheats.here()`, role `nearPos`): scripts that use them can still differ.
8. "Nest space - food space 1000000.00" (sim); "Brood growth has stalled - carbohydrate" with sugar in store (sim; not chased).

## 13. Acceptance

| criterion | status | evidence |
|---|---|---|
| 1. identical-checks proof, default-path unit test | met | section 1: resumed s2 pairs (traced and untraced), seed-1 title pair with equal per-beat state hashes; `tickClock.schedule.test.ts`, `lapseRunner.schedule.test.ts` |
| 2. items 3-8 before / after pictures, looked at; unit tests for 3 | partial | 3a: unit test; 3b: cause in sim, reported, not fixed; 4: `orders-before/after` (all eight looked at); 5: `base/full-s2,s3` -> `runs/f2`, `card2/s1,s3` (seed 2 done; seeds 1 and 3 not finished); 6: not done (6c tried and removed, 6b tried and withdrawn, 6a not staged); 7: `night-fix/before` -> `night-fix/after` (fixed in the fix pass: every measured leaf 0.53-1.27 x the soil at 22:00 and 02:00); 8: not fixed |
| 3. item 9: every script passes, or failing beats with cause and owner | met | section 9: all pass (lifecycle after the script fix) |
| 4. draw calls / triangles within 5 % (water and night) | partial | night: medium, staged plates: low view, noon and surface 02:00 identical, surface 22:00 -2 draws / -0.4 % triangles (staging); the fix adds no geometry (uniforms and shader math); low and high not measured. Water: no change remains. |
| 5. report | met | this file |

## 14. Files changed

Source: `src/game/Game.ts`, `src/game/config/loop.ts`, `src/game/flags.ts`, `src/game/session.ts`, `src/game/loop/tickClock.ts`,
`src/game/loop/simDriver.ts`, `src/game/flows/founding/lapseRunner.ts`, `src/game/flows/founding/flow.ts`,
`src/game/flows/founding/shotSubject.ts`, `src/game/flows/epitaph/host.ts`, `src/game/flows/epitaph/lifecycle.ts`,
`src/game/views/viewDirector.ts`, `src/game/views/colony/markerScene.ts`, `src/ui/overlays/catalogue.ts`, `src/ui/overlays/Legend.tsx`,
`src/ui/panels/wiring/panels.css`, `src/ui/hud/DrawerShell.tsx`, `src/ui/hud/drawerScroll.ts` (new), `src/ui/hud/hud.css`,
`src/content/text/words.ts`, `src/render/world/decor/tuning.ts`; fix pass: `src/render/world/decor/drapedMaterial.ts`,
`src/render/world/decor/DecorRenderer.ts`, `src/render/world/decor/shared.ts`.
Tests (new unless noted): `src/game/loop/tickClock.schedule.test.ts`, `src/game/flows/founding/lapseRunner.schedule.test.ts`,
`src/game/loop/fixedClock.test.ts`, `src/game/session.simFocus.test.ts`, `src/game/views/rigFocus.test.ts`, `src/game/flags.test.ts` (edited),
`src/ui/overlays/planStatus.test.ts`, `src/ui/hud/drawerScroll.test.ts`, `src/game/flows/founding/cardSideSphere.test.ts`,
`src/render/world/decor/nightLeaf.test.ts` (rewritten in the fix pass); fix pass: `src/game/flows/epitaph/lineageRecordId.test.ts` (new).
Scripts and tools: `tests/e2e/firstplay.mjs`, `tests/e2e/lib/firstplay-steps.mjs`, `tests/e2e/panels.mjs`, `tests/e2e/lifecycle.mjs`,
`tests/e2e/appqa-orders.mjs` (new), `tests/e2e/appqa-hashprobe.mjs` (new), `tools/harness/play.mjs`, `tools/harness/README.md`; fix pass: `tests/e2e/frametime.mjs` (GPU string).
Docs: `README.md`, `docs/MANUAL.md`, `docs/design/gdd/DEVIATIONS.md` (D-APPQA-1, 2, 3), this report, the progress logs (`progress/app-qa-impl.md`,
`progress/app-qa-fix.md`).
Not touched: `src/sim`, `src/worldgen`, `src/core`, `src/main.ts`.

## 15. Tests and typecheck

`npm run typecheck` clean. Folder by folder (final pass, the harness idle): `src/game/loop` 6 files / 32 tests, `src/game/flows/founding`
11 / 51, `src/game/flows/epitaph` 3 / 6, `src/game/views` 28 / 166, `src/game` top-level files (flags, session, lodObserver) 7 / 33,
`src/ui/overlays` 3 / 20, `src/ui/hud` 19 / 116, `src/content` 11 / 109, `src/render/world/weather` 5 / 29 (after removing the flood change),
`src/render/world/decor` 12 / 47, `src/render/world/water` 1 / 2, `tests/docs` 1 / 8, all green; earlier in the task `src/game/uiBridge` 13 / 81 green.
`src/ui/hud/minimap/model.look4.verify.test.ts` (a repaint-cost bound) failed once while a harness run loaded the machine and passed
in the final pass.
Fix pass (07:12 UTC, no harness running): `npm run typecheck` clean; `src/render/world/decor` 12 files / 50 tests, `src/game/flows/epitaph`
4 / 8, `src/ui/overlays` 3 / 20, `tests/docs` 1 / 8, all green.

## 16. Review and fix pass

The independent review returned pass-with-minor. Findings and what was done (log: `docs/design/tasks/progress/app-qa-fix.md`):

| # | finding | done |
|---|---|---|
| 1 | MAJOR: night leaves facing away from the moon black (0.24 x the soil at 02:00) once the lit cream leaf was gone; an albedo factor cannot fix both | Diagnosed on the staged frame: not N.L (shadow, transmission, flat normal change nothing); the "lit" leaf was the moon's specular sheen, untouched by the albedo factor. Night term on draped leaf pixels: specular cut to 0 and the albedo's luminance pulled toward a pivot (0.1 of its log contrast kept), both x the night weight, neutral by day; nightAlbedo fresh 0.21 / dry 0.18. Lit / unlit leaf vs soil: 22:00 1.08 / 1.04 x, 02:00 0.65 / 0.84 x (were 2.16 / 0.40 and 2.25 / 0.14); darkest leaf 0.72 / 0.53. `nightLeaf.test.ts` holds the measured values (red on the first-pass numbers) plus uniform and shader tests (red with the source stashed). D-APPQA-3 updated. Section 7. |
| 2 | lineage id fix without a unit test | `src/game/flows/epitaph/lineageRecordId.test.ts`: host stub with `fixedTicks` -> `c<seed>-0`; without it (player, and test mode with `--real-clock`) `c<seed>-<Date.now() base 36>`. Red with the fix reverted ("expected 'c1-loyw3v28' to be 'c1-0'"), green restored. |
| 3 | `catalogue.ts` import on the last line | Moved under the file's header comment. `src/ui/overlays` green. |
| 4 | fixedTicks default applies to every test=1 script, only some were run under it | `README.md` and `tools/harness/README.md` list the scripts checked under the fixed clock and those that wait in wall time (from a grep for `waitForTimeout`, `setTimeout`, `realtime(true)`) as "run with `--real-clock` until checked". Not run. |
| 5 | report corrections | Item 7 (section 7, measured numbers); item 5 seeds 1 and 3 listed as not finished (section 5, 12, 13); item 8 triage row "Not fixed", the runs that used the final `clearPose`, and its code described from the file (section 8); panels crowding staged with a spawn cheat (section 2); GPU renderer not logged in the first run, now logged by `frametime.mjs` (one short run: RTX 4070 Laptop GPU through ANGLE D3D11; section 10). |

