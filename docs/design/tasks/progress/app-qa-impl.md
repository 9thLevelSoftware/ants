# app-qa implementation progress

All times UTC.

## 2026-11-30 02:01 start
- Read the spec. Finding before any change: under `?test=1` the game starts with `realtime = false` (`src/game/Game.ts`),
  so `firstplay.mjs` never runs `TickClock.run` or `LapseRunner.frame`: every tick comes from `__game.step()` /
  `skipLapse()`. The wall-clock budgets the spec names are not what makes those runs differ. Candidates: inputs to the
  sim that depend on the number / dt of free-running rAF frames (LOD observer fed from the animated camera focus,
  projected clicks, nearPos of role possession, camera-relative intents, key presses clearing the debug intent).
- Next: two traced resumed runs from `docs/handoff/saves/s2-handover.save` (per-beat hash + per-step trace), diff.

## 2026-11-30 02:29 item 1 found and fixed
- det0 (no option, two traced resumed s2 runs, `test-output/app-qa/det0/{a,b}`): commands and intents identical; the
  camera focus differs from step 29, state hash from step 62 (tick 36102, beat 13->14 walk). Cause: the locomotion LOD
  observer is sampled from `views.focusPoint` = the follow target refreshed only when a frame is drawn.
- Fix: `?fixedTicks=1` (test mode only): fixed 1/60 s frames, `TickClock.runFixed`, `LapseRunner` fixed skip, and
  `GameSession.simFocus` for the LOD observer. det1 (two runs with it): 177 of 177 step hashes identical, per-beat dumps
  identical. Harness adds fixedTicks=1 to test=1 queries (`--real-clock` opts out).
- Item 3a done (planStatusWords / waitingForDiggers, legend + outline). Tests: tickClock/lapseRunner schedule pins,
  fixedClock.test.ts (red without), planStatus.test.ts (red without), session.simFocus.test.ts, flags.test.ts.
- Running (queue1): prompt probe, proof runs r2-1, r2-2 (resumed s2 full), f1-1, f1-2 (seed 1 title to 25).
- Next: item 3b from the probe; item 4 panel; panels stand-ins; then visuals.

## 2026-11-30 02:43 second leak found, proof rerun
- First proof pair (resumed s2, full) matched up to the start of the 8x days, then differed (day-2 P 6.97 / 6.83): the free observer
  after the colony view took its LOD focus from the blended camera (a view transition advances with drawn frames). Added
  `ViewDirector.rigFocus` (colony target; the free observer rig's own view ray to the ground) for `simFocus`.
- Queue1 stopped (its later runs would have mixed code); my harness processes killed (38212, 45392 and the queue's bash).
- Also done meanwhile: item 3a; item 4 "More below" cue (DrawerShell + drawerScroll.ts); item 5 card side sphere not grown toward
  the mouth (shotSubject.cardSideSphere); item 8 clearPose rejects primitives near the lens; panels stand-ins removed.
- Running: queue3 = proof r2-1/r2-2/f1-1/f1-2 (trace + dump), then orders before/after, card s2/s3/s1 (UNTIL=12b, s2 cell
  checkpoint), prompt dumps (s1, s3 resumed), night before (look3), water before (app4-water).

## 2026-11-30 03:59 proofs and fixes
- Traced proof pairs with rigFocus: resumed s2 (r2-1/r2-2) 176 of 176 step hashes and every check identical to beat 25 (save/load
  hash e4496436 both); seed 1 title to 25 (f1-1/f1-2) every check identical, state hash different from tick 1: the only differing
  field of the 10 MB state is progression.lineage.colonyRecordId (src/game/flows/epitaph/lifecycle.ts passes Date.now()); now 0
  under fixedTicks (hash/a vs hash/b state files identical but for that id).
- Item 3b: cause in the sim (prompt targeting offers the sugar spill to a worker 85 mm away on the surface and to the queen 35 mm
  under ground; `test-output/app-qa/prompt-s1/dump.jsonl`). Reported, not patched in the UI.
- Item 4 pictures (orders-before/after); item 5 card sphere reworked (cardSideSphere: fitted cell / queen reach / 0.8 of the ball);
  item 7: the pale leaf is the draped decor leaf (night-diag v1/v2), night albedo 0.18/0.15 -> 0.05/0.045; item 6c levelFill shows
  no visible change on the staged s2 cell (flood tris 1020 -> 1356).
- Running: queue5 = item-9 scripts (strict), then untraced firstplay f1-a/f1-b/r2-a/r2-b/f2/f3/r1/r3, GPU frametime, night-after,
  card2 s3/s1. Next: report, triage, DEVIATIONS rows.

## 2026-11-30 04:50 item 9 runs under way
- Scripts (strict where they have it): panels pass (0 stand-ins), stage1a pass (0 stand-ins), controls, views, hud, save pass;
  lifecycle fails at the flight shot ("flight-hud not on screen", the take-off prompt still up) - a real-clock run queued to see
  whether the fixed clock is the cause.
- Untraced resumed s2 pair identical (every check; save/load hash e4496436, same as the traced pair). Untraced seed-1 title pair
  diverged from beat 6: the KeyW / KeyT presses of beats 4-5 were followed by step() at once, racing the frame that reads the key.
  firstplay.mjs now waits two frames after those presses (queue6: f1-c / f1-d with dumps).
- f2 and f3 title to 25 pass (26 beats). Seed 3 beats 21-22 still show the stem: clearPose now also checks plants and a wider berth.
- Running: queue5 tail (r1, r3, GPU frametime, night-after, card2, water-after, lifecycle --real-clock), then queue6.

## 2026-11-30 05:34 close
- f1-c / f1-d (seed 1 title to 25, key fix): 28 of 28 per-beat hashes equal, every sim check equal; only the beat-8 camera pose differs.
- All item-9 runs pass (lifecycle after steering through __game.setIntent). Puddle opacity change withdrawn (looked worse).
- Item 8 not fixed (the stem stays on seed 3). Item 5 partial. Report written: docs/design/tasks/app-qa-report.md. No harness running.
