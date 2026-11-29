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
