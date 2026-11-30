# Task app-qa — The first hour, reproducible and clean (implement / independent verify, visual)

Written 2026-11-30 ~01:30 UTC by the integrator after `early-growth` closed (PR #2 merged). First task run from the CLI
on the user's machine: Windows 11, Git Bash, Node 26, 32 logical cores, 32 GB RAM, RTX 4070 laptop GPU; Playwright
1.63.0 global with Chromium 1243. `tools/harness/play.mjs` and `tools/orchestration/firstplay-*.sh` work here (see
`early-growth-report.md` G/E2). Nobody else edits the tree while you work; the machine is yours.

## Where the app stands
- `firstplay.mjs` to beat 25 passes on seed 1 (title to 25, 5 of 5 recent runs) and resumed from the hand-over saves on
  seeds 1-3 (17 of 18; the one failure: seed 2's protein laying gate). Seeds 2 and 3 title to 25: see the baseline below.
- **Browser runs are not reproducible run to run.** `src/game/loop/tickClock.ts` runs as many ticks per frame as fit
  `SIM_FRAME_BUDGET_MS`, and the founding time-lapse runs on a real-time budget (`src/game/flows/founding/lapseRunner.ts`,
  10 / 30 ms): the script's inputs land on different ticks, the colony is chaotic, so two runs of one script from one save
  differ (`early-growth-report.md` B). Each run is a sample; every check so far is k of n.
- Baseline on `main` c99eb1d (this task's first runs, before any change): `test-output/app-qa/base/` (summary.txt; one
  folder per script). Pass: firstplay title to 25 seed 3, `controls`, `views`, `save`. Fail: firstplay title to 25 seed
  2 at beat 23 (`page.click` timeout on `[data-testid="pause-save"]`); `hud` and `stage1a` "not playing after
  autostart"; `panels` strict (stand-in "opening.done is written directly"); `lifecycle` (`page.evaluate`: "Cannot read properties of null (reading 'sim')" - with hud and stage1a, likely the game not
  starting under these scripts' query). Seed 1
  title to 25 passed 5 of 5 on this tree in early-growth.

## Goal
1. **Reproducible browser runs for tests**: the same script from the same save gives the same game, tick for tick.
2. The first hour played to beat 25 on seeds 1, 2, 3 with no stand-in, and every other e2e script passing strict.
3. The visible defects below fixed, each with a before / after picture looked at.

## Read in full
`docs/design/tasks/app-seams-4.md` and its report §8 (open list), `docs/design/tasks/early-growth-report.md` (B, D, E2),
`docs/HANDOFF.md` §4 item 7, `tests/e2e/firstplay.mjs` + `tests/e2e/lib/firstplay-steps.mjs`, `src/game/loop/*`,
`src/game/flows/founding/*`, GDD 01 §6 (cameras), GDD 08 (HUD, alerts, colony view, dig planner, cards, water),
`docs/research/tech-stack.md` §7.

## You own
`src/render/**`, `src/game/**`, `src/ui/**`, `src/content/**`, `src/input/**`, `tests/e2e/**`, `tools/harness/**`,
`docs/MANUAL.md`, `README.md`, `docs/design/gdd/DEVIATIONS.md` (rows for what you change),
`docs/design/tasks/app-qa-report.md`, `docs/design/tasks/progress/app-qa-*.md`. **Not** `src/sim/**`,
`src/worldgen/**`, `src/core/**`: a cause there goes in the report with a reproduction (seed, steps, save) and an
owner. A beat's assertion is never weakened; the script may change only where it did something a player would not do.

## Work, in this order
1. **Deterministic test clock.** A harness / URL option (e.g. `?fixedTicks=1` with `test=1`) under which the game loop
   runs a fixed number of ticks per rendered frame at each speed (the speed's nominal ticks per frame, no wall-clock
   budget, no catch-up) and the founding time-lapse runs a fixed number of ticks per frame; frames are stepped by the
   harness as today. Off unless asked for; players' builds unchanged (show that the default path's tick schedule is
   byte-for-byte the old one: unit test on `tickClock` / `lapseRunner` with an injected clock). Proof: two runs of
   `firstplay.mjs` resumed from `docs/handoff/saves/s2-handover.save` with the option give identical `checks`
   (days, delivery, trail - to the last digit), and two title-to-25 runs of seed 1 identical too. Make
   `firstplay.mjs` and the other e2e scripts use it by default (the harness query), and say so in the report and
   README.
2. **Baseline triage.** Read `test-output/app-qa/base/*/run.log` and look at every picture. For each failing script or
   beat: cause, owner, fixed if yours. `panels.mjs`: its two stand-ins (diag-nest-space focus, test world hand-over)
   were fixed in the sim by early-growth B4/B5 - remove them so PANELS_STRICT passes without them.
3. **Labels that say the wrong thing.** (a) A dig plan waiting its turn shows "Stalled: No diggers free" (early-growth
   D item 6: diggers work one plan at a time; the label is technically true): show "Waiting for diggers" (or GDD 08's
   wording) while another plan of the colony is being dug, "Stalled" only when no plan is. (b) The queen's prompt
   "E Drink sugar" in the nest when there is no sugar to drink (app-seams-4 §8 item 10): reproduce, fix the prompt's
   availability. Unit tests at the UI model.
4. **Colony orders panel at 1280 x 720** is cut at the bottom (Defend row): make it fit, or make the scroll visible.
   Pictures at 1280 x 720 and 1920 x 1080; UI scale 100 % and the largest UI scale.
5. **Outcome card**: picture small when the queen stands at an end of a deep cell; a pale cut piece of ground-level
   geometry beside the HUD's top corners on seeds 2 and 3. Frame the cell whole, queen in the middle third, nothing cut
   above the slice plane; seeds 1-3.
6. **Water**: (a) flood water edge-on reads as a pale band; (b) outdoor puddles are pale polygons at grazing angles and
   black at night; (c) early-growth item 8 (straight diagonal edges of a partly filled last layer) - shape the drawn
   water edge in the renderer only, without changing the sim's wet set (`buildSpill`'s default order). Pictures: seed
   2's flooded cell (cell camera, colony view), an outdoor puddle in rain, day and night.
7. **Night**: pale leaf litter at night 2.5 x the soil's luminance at ant height (app-seams-4 §8 item 2): find the
   material and fix; no change to the ground exposure. Pictures at 22:00 and 02:00.
8. **Script**: beat 22's observer pose with a grass blade across the lens on seed 3 (`clearPose` ignores plants).
9. **The runs.** With the deterministic clock: `firstplay.mjs` title to 25 on seeds 1, 2, 3, plus resumed from the
   three hand-over saves; `panels` (PANELS_STRICT), `stage1a` (STAGE1A_STRICT), `controls`, `views`, `hud`, `save`,
   `lifecycle`. Look at every picture of the three full runs; list what a player would still call broken or unfinished,
   most serious first, with paths.
10. **GPU sanity (information only, no budget work):** one run of `tests/e2e/frametime.mjs` (or the harness with a
    GPU-enabled channel instead of SwiftShader flags) at low / medium / high on this machine's GPU; record the numbers in
    the report for the perf task. Do not change the default harness flags.
11. `docs/MANUAL.md` against what the runs show.

## Rules
Determinism of the sim untouched; every fix with a test red without it (watch it fail); typecheck clean; tests folder by
folder for every folder you touched (never the whole suite in one process). One browser at a time; check with
`powershell -NoProfile -Command "@(Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { \$_.CommandLine -like '*harness*play.mjs*' }).Count"`
(other tools on this machine run their own chrome-headless-shell: never kill processes you did not start). No dev server
left running. Keep `test-output/` tidy: pictures cited in the report, delete the rest. Use `date -u` for times. Keep
`docs/design/tasks/progress/app-qa-impl.md` current (what you did, what runs, what is next) - a session can end at any
time. Integrator rulings appear at the tail of this spec as "Integrator ruling N"; re-read before you close.
Do not commit; the integrator commits after review.

## Acceptance criteria
1. Item 1: the identical-checks proof (two runs, same save, same numbers) and the default-path unit test.
2. Items 3-8: before / after pictures under `test-output/app-qa/`, each looked at, cited in the report; unit tests for 3.
3. Item 9: every script passes, or each failing beat reported with cause and owner (sim causes with a save).
4. Draw calls and triangles at low / medium / high within 5 % of before on the same staged scene (water and night work).
5. Report `docs/design/tasks/app-qa-report.md`: what was found, fixed, measured (with paths), and the still-unfinished
   list, most serious first.
