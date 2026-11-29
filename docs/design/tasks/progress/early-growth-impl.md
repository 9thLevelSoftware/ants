# early-growth-impl progress

Started 2026-11-27T10:13:57Z by first engineer. Last update 2026-11-27T11:05Z.

## Done
- Frozen baseline copy of the launch tree: /home/user/frozen-earlygrowth0 (sim hash by freeze.sh 75ac9bf0; includes test files
  in the hash, so differs from bf7364d3 naming). /home/user/frozen-wintersugar2 deleted.
- Headless probe: tools/sim/handoverProbe.ts (+ tools/sim/handoverScript.ts = the script's actions: --spill --slider --marker).
  Loads browser .save via src/game/save container+loader (works, ~4 s).
- firstplay.mjs: new instrumentation switch FIRSTPLAY_DAYS_CHECKPOINT=<file> (export right before the 8x days). No assertion changed.
- Scratch tools (delete before close): tools/sim/_eg_loadtest.ts, tools/sim/_eg_temps.ts

## In progress
- Browser run seed 2 resume -> test-output/early-growth/b-s2a/ (days.save = exact state before days 2-3). Then probe from days.save.

## Findings so far (seed 2 hand-over, headless, test-output/early-growth/s2-*.log)
- Player's founding chamber depth 26-32 mm (seeds 1-3) vs sweep template 42 mm; chamber temp follows air: 12-27 C day/night.
  fTempQ = 0 below 14 C -> laying potential 0 at night; development slow (pupae 4+ days).
- Queen gut P ~0.00-0.03 < EGG_COST_P 0.04 most of the time; eggBudget at cap 3 -> laying limited by protein to her gut.
- Spill+slider+marker variant: hygiene deaths (meconium 4 + corpses 5 in the cell on day 3): 8 brood dead in a day.
- Baseline: no mass deaths; egg:base deaths 3 of 11 in a day (looks high, unexplained yet).
- LayingGateRecorder potential 0: samples at 300-tick marks hit night (fTempQ 0) - or check.

## Remaining (order)
A1 finish measurement (exact repro from days.save; seeds 1,3); A2 fix; A3 bars; B4,B5,B9 (must); B6,B7,B8,B10; C report.

## Resume 2 (second engineer) from 2026-11-29T15:50Z
- Snapshot checked: finishNow.test.ts + nestSpaceFocus.test.ts pass (5 tests).
- DEFECT 1 (cause of the stopped laying after beat 17): an established queen released after possession gets task
  `rest` (release table rule 3); restBehaviour ran the worker rest loop for her -> never lays. Fix in snapshot
  (idle.ts: queen with `rest` runs queen.ts). New test src/sim/ants/behaviours/nest/queenRelease.test.ts:
  green with fix, RED without (0 eggs vs >=7) - verified 15:55Z by swapping in the 6843e8b idle.ts.
- Next: browser seed 2 resume from test-output/app4/s2-handover.save with the fix -> test-output/early-growth/b-s2b/
- 15:56Z: b-s2a had in fact finished on Nov 27 10:44 (pre-fix): brood 11->6->1, its days.save is test-output/early-growth/b-s2a/days.save.
  Headless probe from that days.save WITH the queen fix: brood 11 -> 18 -> 17 (eggsLaid 8 then 0; queen gut P 0.02 on day 2).
  Without fix (s2-days.log): eggsLaid 0, brood 11 -> 6 -> 4.  => test-output/early-growth/s2-days-fix.log
- 15:56Z started browser runs, fix in tree: test-output/early-growth/run-resume.sh f 2 1 3 -> b-s2f, b-s1f, b-s3f
  (log run-resumef.log). Meanwhile: B items 9, 7, 8 (code reading only while the browser runs).
- 16:02Z item 9: R14 cold bound added (playerOpening.long.test.ts R14_COLD_TICKS = 2 x R14 from the hand-over);
  D45 evidence amended (closing tree 13/15, 261, R27 w2 4/5); tendFloor positive path + wiring already covered by the
  reviewer's tendFloor.verify.test.ts (8 tests) - maybe add an allocateColony wiring test.
- 16:02Z item 7: NOT a defect: controls.log shows crop 0.27 of 1 when the script reads 'busy' (60 ticks after the tap);
  drink runs until full by GDD 01 §7.3. Guard test src/sim/ants/actions/harvestFull.test.ts (green). Owner: e2e script wording.
- 16:04Z b-s2f (seed 2 resumed, queen fix): growth check PASSES: brood 11 -> 18 -> 13, workers 10,10,10, P 2.93 -> 4.65 -> 1.53
  (day-3 HUD: "Protein stores low", "Brood growth has stalled: protein"; screenshot 22 looked at). b-s1f running, then b-s3f.
- 16:05Z item 8 implemented (spill.ts orderWithinLayers; tables stay in flood order; buildSpill opts.layerOrder=false for the
  test) + test src/sim/nest/flood/layerOrder.test.ts (not run yet: browser busy).
- 16:16Z browser (queen fix): s2 PASS brood 11/18/13; s3 PASS brood 11/15/14 (P 2.21/6.09/4.16); s1 FAIL brood 14/12/13,
  workers 14 flat, P 3.74/7.15/2.10. Next: headless probe of test-output/early-growth/b-s1f/days.save (2 days).
- 16:35Z DEFECT 2 (seed 1): the player's hand-dug cell floor sags 2-9 mm below the royal chamber's fitted ellipsoid
  (record c.y -10, ry 1.3 BU; walker floor -16..-21). Eggs put down there by nurses / queen-care got chamberId -1 ->
  'exposure' hazard 1/gd (3 eggs dead in a day) and were re-sorted in a loop (same eggs put down loose every ~100 ticks).
  Evidence test-output/early-growth/s1f-loose.log (tools/sim/_eg_loose.ts). Fix: registry.ts floorGapBelow / pointScore
  (findChamberAt counts the open floor <= CHAMBER_FLOOR_BELOW_BU 3 under the footprint) + balance/nest.ts constant.
  Test src/sim/nest/chambers/floorBelow.test.ts red without (verified), green with.
- Also measured seed 1: queen laying withheld most of the day by layingProteinPermitted / release share 0 because the
  24-egg clutch's brood need P (11-12) > stores (4-9): the R4/R32b gate working as written (s1f-qp.log, _eg_qp.ts).
- 16:45Z headless s1 days.save with floor fix: brood 14 -> 16 -> 18 (no exposure deaths, 0 loose put-downs; s1f-days-fix2.log).
  Tests green: layerOrder (red without, verified), harvestFull, queenRelease, floorBelow.
- 16:46Z started browser runs g (both fixes): run-resume.sh g 1 2 3 -> b-s1g, b-s2g, b-s3g (log run-resumeg.log).
- (times above after 16:16Z were estimates; real clock now) 16:30Z b-s1g (both fixes, seed 1 resumed): PASS brood 10/17/16,
  workers 14 flat, P 3.82/9.55/2.10. b-s2g, b-s3g running.
- 16:31Z froze tree -> /home/user/frozen-earlygrowth1 (sim hash 530b560b); FRESH 15-run sweep (the floor fix acts before
  the hand-over too) from it: test-output/early-growth/sweep1/{runs,cache}, P=2, ~80 min. Restart-safe: rerun
  `cd /home/user/frozen-earlygrowth1 && tools/sim/sweep-life.sh <abs runs> <abs cache>`.
- 16:50Z browser g (both fixes) ALL PASS: s1 brood 10/17/16, s2 11/17/14, s3 9/19/15 (workers flat 14/10/10; brood
  falls on day 3 with P). Next: uninterrupted title-to-25 seed 1 -> test-output/early-growth/b-s1full (run-full.sh).
