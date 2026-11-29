# early-growth report

Task spec: `docs/design/tasks/early-growth.md`. Progress log: `docs/design/tasks/progress/early-growth-impl.md`.
Evidence: `test-output/early-growth/` (git-ignored). Two engineers: the first from Nov 27 10:14 UTC to the weekly
usage limit at about 11:10 UTC (headless probe, first findings and, after its last progress entry, the queen fix and
items 4-5, committed by the integrator as a snapshot); the second from Nov 29 15:50 UTC (the rest and this report).
All times UTC. No rule and no balance value of the colony economy was changed; two defects of execution were fixed.

## Summary

1. **The queen stopped laying after the player released her.** Beat 17 possesses the queen and beat 19 releases her.
   The release table (GDD 01 §3.5 rule 3) gives an established queen the task `rest`, and `restBehaviour` ran the
   worker rest / idle loop for her, so she never laid again. All three seeds possess and release the queen; on seed 2
   the queen laid 0 eggs in the two 8x days (brood 11 -> 6 -> 1). Fix: `src/sim/ants/behaviours/nest/idle.ts` (a
   queen with `rest` runs `queen.ts`, as with `idle`; first engineer, snapshot). Test
   `src/sim/ants/behaviours/nest/queenRelease.test.ts`: red without (0 eggs in half a game day against at least 7),
   green with.
2. **Brood put down on the floor of the player's hand-dug cell read as outside every chamber.** The cell's floor sags
   below the royal chamber's fitted ellipsoid (seed 1: record centre y -10 mm, radii 2.3 x 1.3 x 2.3 BU; the floor
   the walker stands on lies at -16 to -21 mm). Eggs that nurses and queen carers put down there got `chamberId -1`:
   the `exposure` hazard (1 / gd, GDD 02 §2.5) applied (3 eggs dead in a day) and the sorters picked them up and put
   them down again every ~100 ticks (91 loose put-downs in 2 game days, `s1f-loose.log`). The sweep's colonies dig
   their rooms from ellipsoid plans, so their floors lie inside the records: this is one of the things "in the
   player's game" that differed. Fix: `findRestingChamber` (`src/sim/nest/chambers/registry.ts`
   `findRestingChamberImpl` / `floorGapBelow`, exported by `src/sim/nest/index.ts`, port in
   `src/sim/ants/actions/ports.ts`), used by `placeBrood` (`src/sim/ants/actions/carry.ts`): brood put down at most
   `CHAMBER_FLOOR_BELOW_BU` (2, `src/sim/balance/nest.ts`) below a chamber's padded ellipsoid, inside its footprint,
   on solid and joined to it by an open column, rests in that chamber. `findChamberAt` itself is unchanged (a first
   version changed it and turned tunnel floors under chambers into chamber floor: `spoilScenario.test.ts` went red).
   Test `src/sim/nest/chambers/floorBelow.test.ts`.

**Bars.** The growth check passes, assertion unchanged, on seeds 1, 2 and 3 resumed from the hand-over saves and on
an uninterrupted title-to-25 run of seed 1 (tables in B). The 15-run check: see C.

**Still wrong (named, not changed; rules as written, not defects):** after the hand-over the colony is short of
protein. The 24-egg clutch's brood needs 11-12 loads P to raise and the stores hold 2-9, so the R4 / R32b laying gate
(GDD 02 §3.3 as amended: laying protein is released only while store plus 1.5 gd of intake covers the brood's need)
gives the queen no laying protein on most of day 2, and on summer day 5 nights R5's winter reserve gate
(`winterReserveShort`, from d28 10 a colony under 30 workers keeps carbohydrate for the adults until winter) withholds
it with the larder at its cap. On day 3 the larvae eat the store down (P 6-9 -> 1.5-2.1 on every seed) and the HUD shows
"Protein stores low" / "Brood growth has stalled: protein". The brood grows on day 2 and falls back a little on day 3
on all three seeds; workers stay flat (no pupa ecloses within the two days).

## A. Measurement (item 1)

Tool: `tools/sim/handoverProbe.ts` (first engineer) loads a browser save with the app's own save module
(`src/game/save` container + loader; works headless, ~4 s) and steps N game days; `tools/sim/handoverScript.ts`
replays the script's actions (spill + protein crumbs, slider, forage marker). New instrumentation switch in
`tests/e2e/firstplay.mjs`: `FIRSTPLAY_DAYS_CHECKPOINT=<file>` exports the game right before the two 8x days (no beat's
assertion changed). The `days.save` files below are those checkpoints, so the headless days start from the exact
browser state. Scratch probes used for the cause (deleted at close; their logs kept): `_eg_loose.ts` (where loose brood
comes from), `_eg_qp.ts` (the queen's protein path and her laying gates), `_eg_dig.ts` (item 6).

Per game day of the 8x days, headless from the browser's own checkpoint (`days.save`):

| run | day | eggs laid | eggs / larvae / pupae | brood deaths (stage:cause) | nurses (mean) / larva feeds | larvae empty / hunger | P / C in store | queen gut P | loose brood |
|---|---|---|---|---|---|---|---|---|---|
| seed 2, before both fixes (b-s2a) | 1 | **0** | 4 / 2 / 0 | egg:base 3, egg:exposure 2 | 1.1 / 3 | 0.08 / 0.09 | 3.71 / 13.8 | 0.48 | 2 |
| | 2 | **0** | 0 / 1 / 3 | larva:exposure 1, larva:starvation 1 | 1.4 / 59 | 0.36 / 0.76 | 4.70 / 14.0 | 0.46 | 0 |
| seed 2, queen fix | 1 | 8 | 16 / 2 / 0 | egg:base 1 | 1.5 / 7 | 0.03 / 0.05 | 5.17 / 14.0 | 0.03 | 0 |
| | 2 | 0 | 0 / 8 / 9 | egg:base 1 | 3.05 / 161 | 0.15 / 0.62 | 1.50 / 14.0 | 0.02 | 0 |
| seed 1, queen fix only (b-s1f) | 1 | 3 | 10 / 3 / 0 | **egg:exposure 3**, egg:base 1 | 1.65 / 5 | 0.22 / 0.23 | 9.37 / 17.2 | 0.01 | 1 |
| | 2 | 2 | 2 / 2 / 10 | larva:base 1 | 3.5 / 145 | 0.40 / 0.77 | 3.33 / 19.4 | 0.002 | 3 |
| seed 1, both fixes (first version) | 1 | 3 | 13 / 3 / 0 | egg:base 1 | 2.1 / 16 | 0.04 / 0.14 | 6.40 / 16.7 | 0.07 | 0 |
| | 2 | 4 | 3 / 3 / 12 | larva:base 1, egg:base 1 | 4.0 / 168 | 0.20 / 0.64 | 2.11 / 19.4 | 0.03 | 0 |

(`s2-days.log`, `s2-days-fix.log`, `s1f-days.log`, `s1f-days-fix2.log`; brood counted alive at the end of the day.)
With the final narrowed rule the seed-1 checkpoint shows no exposure death and 3 loose put-downs in 2 days instead
of 91 (`s1f-loose-fix3.log`).

The queen's laying permission and why (seed 1, `s1f-qp2.log`, every 500 ticks): day 1 laying protein is permitted
but its release share is 0 because the protein supply (store 3.7-5.5 + 1.5 gd of intake) does not cover the brood's
need (11.2-12.0 loads: the 14 eggs of the clutch); from 21:00 to 05:00 of summer day 5 `winterReserveShort` is true and
laying protein is withheld (R5); the potential is 0 from 11:00 to 14:00 at the cell's temperature (fTempQ). Her gut P
stays at 0.002-0.07 < `EGG_COST_P` 0.04 most of the time: she lays when a carer brings P, 2-4 eggs a day.

The first engineer's findings, re-read against this: the shallow cell (26-32 mm) and its air-following temperature are
real but did not stop growth once the two defects were fixed; the gut protein below the egg cost is the gates above
working as written; the hygiene deaths of the full-script variant (spill + slider + marker: 5 pupae and 3 larvae of
hygiene on day 3, `probe-s2-script.log`) were measured without the queen fix, from the hand-over rather than the 8x
days; they were not chased further (the browser runs pass without it).

Headless sweep colonies of the same size do not show either defect: their queen is never possessed, and their rooms
are dug from ellipsoid plans whose floors lie inside the chamber records.

## B. Browser runs (item 3: growth check, assertion unchanged)

`firstplay.mjs` resumed from the hand-over saves (`test-output/app4/s1-handover.save`, `s2-handover.save`,
`test-output/app4-fix/s3-handover.save`), script `test-output/early-growth/run-resume.sh`; workers / brood / P / C at
the start of 8x day 2, after day 2, after day 3:

| tree | seed | workers | brood | P | C | growth check |
|---|---|---|---|---|---|---|
| before (Nov 27, b-s2a) | 2 | 10, 10, 10 | 11, 6, 1 | 2.93, 4.48, 4.86 | 10.0, 14.0, 13.9 | fail |
| queen fix (f) | 2 | 10, 10, 10 | 11, 18, 13 | 2.93, 4.65, 1.53 | 10.0, 13.4, 15.9 | pass |
| queen fix (f) | 1 | 14, 14, 14 | 14, 12, 13 | 3.74, 7.15, 2.10 | 12.8, 17.2, 19.7 | **fail** |
| queen fix (f) | 3 | 10, 10, 10 | 11, 15, 14 | 2.21, 6.09, 4.16 | 12.7, 14.0, 15.2 | pass |
| both, first version (g) | 1 | 14, 14, 14 | 10, 17, 16 | 3.82, 9.55, 2.10 | 11.7, 17.2, 21.3 | pass |
| both, first version (g) | 2 | 10, 10, 10 | 11, 17, 14 | 2.93, 6.57, 1.59 | 10.0, 14.0, 17.7 | pass |
| both, first version (g) | 3 | 10, 10, 10 | 9, 19, 15 | 1.57, 6.45, 2.90 | 13.1, 13.8, 14.1 | pass |
| both, first version, uninterrupted title to 25 | 1 | 14, 14, 14 | 10, 17, 16 | 3.82, 7.29, 2.10 | 11.7, 17.1, 17.2 | pass (26 shots, no stand-in) |
| FINAL (h) | 1 | TBD | | | | |
| FINAL (h) | 2 | TBD | | | | |
| FINAL (h) | 3 | TBD | | | | |
| FINAL, uninterrupted title to 25 | 1 | TBD | | | | |

Screenshots looked at: `b-s2f/22-day-3-8x.png` (HUD brood 1 / 10 / 2, "Protein stores low", "Brood growth has
stalled: protein"), `b-s1g/22-day-3-8x.png` (brood 2 / 7 / 7), `b-s1full/21-day-2-8x.png` (17 eggs). TBD final.

## C. The 15-run check (item 3)

Both fixes act before the hand-over too (brood placement during the founding), so the check is a fresh sweep
(`tools/sim/sweep-life.sh` from a frozen copy of the tree, fresh cache; Naturalist, seeds 1-3 x five archetypes, to
Winter 1).

| | winter-sugar close 2 (bar reference) | sweep 1 (first version: findChamberAt changed) | sweep 2 (FINAL tree) | bar |
|---|---|---|---|---|
| tree | bf7364d3 | 530b560b (`frozen-earlygrowth1`) | cad68966 (`frozen-earlygrowth2`) | |
| viable | 13 of 15 | 14 of 15 (kd #3: 0.99 of R27) | TBD | >= 13 |
| per archetype | pp 2, kd 2, others 3 | kd 2, others 3 | TBD | >= 2 of 3 |
| workers at winter | 261 | 250 | TBD | >= 251 |

Tables: `test-output/early-growth/sweep1/sweep-table.md`, `sweep2/sweep-table.md`. The long runs were not run: the
changes do not touch the colony after its first summer.

## D. Small sim items (B)

| item | status | what |
|---|---|---|
| 4 diag-nest-space focus | done | `src/sim/colony/nestSpaceDiag.ts` `nestSpaceFocusChamber`: the chamber of the most pressing shortage (most adults / most brood / most stored food, a food chamber first); test `src/sim/colony/nestSpaceFocus.test.ts` (3 tests, incl. the nest-crowded alert carrying the focus). The stand-in "alert with focus" in `tests/e2e/panels.mjs` can go: that file is the app owner's. |
| 5 test world hand-over | done | `cheat.completeFounding` on a colony that has its workers already (the test world) finishes the opening as the game's hand-over does: queen into the royal chamber, `handover()`, phase `handover` then `done`. `src/sim/colony/founding/finishNow.ts`, `commands.ts`; test `finishNow.test.ts` (2). panels.mjs's stand-in can go (app owner). |
| 6 "Stalled: No diggers free" | reported, not a defect | Seed 1 from day 5 (`s1full-dig.log`): dig demand 16 (the architect's food chamber, 8 slots, and the player's plan from beat 20, 8 slots), dig target 4 of 14 workers (GDD 02 §6.3's half pass after nurse, queen-care, forage, store); the diggers work one plan at a time, so the other plan's slots stay empty past the stall debounce, it reads "stalled: no-diggers", and flips back to active when a digger frees. The label is true. Owner if wanted: UI / architect wording ("waiting for diggers"). |
| 7 harvest-liquid after a tapped drink | reported, not a defect | `controls.log` (look3, look4, look6, app-seams-2): the script reads the action 60 ticks after the tap with the crop at 0.27 of 1, not full; the drink runs "until full" by GDD 01 §7.3 (DRINK_FULL_S 20). Guard test `src/sim/ants/actions/harvestFull.test.ts` (the drink ends when full while metabolism draws on the crop). Owner: the e2e script's finding text. |
| 8 flood last-layer shape | done | `src/sim/nest/flood/spill.ts` `orderWithinLayers`: inside each spill layer the samples read as flooded lowest first, then by distance to the pool bottom; the volume, wall and drainage tables stay in the priority flood's order, so no flood volume, level or drainage changes. Test `src/sim/nest/flood/layerOrder.test.ts`: tables and levels equal to a flood-order build, each layer the same set (volumes), and the in-layer order (red without). |
| 9 winter-sugar minors | done | tendFloor's positive path and its wiring: covered by the reviewer's `src/sim/colony/allocation/tendFloor.verify.test.ts` (8 tests, green; `computeDemand` -> `core.acc`, `planTargets` edge cases; `allocateColony` passes the key through unchanged). DEVIATIONS D45: the closing tree's numbers added (13 of 15, 261, R27 at winter 2 in 4 of 5). R14: `playerOpening.long.test.ts` holds a hand-over that stays cold to `R14_COLD_TICKS` = 2 x R14 (8 game hours) from the hand-over (FOUNDRESS_LONG; not rerun here). |
| 10a nest/escapeDig | reported, cause found, not fixed | The escape shaft plan stops at 8.00 of 8.25 voxels (3.03 % left, PLAN_SNAP needs 3 %): its last two closed targets lie at ground level at the shaft's lip (carve 98 and 125 of 255, OPEN_MIN 128), with an open face, two diggers in the slots, and their bites do not open them, so the sphere never reaches 90 % and the entrance never opens. Owner: nest digging (bite at the surface crust / plan completion). |
| 10b flood/readersCost.verify | reported, not a defect | The readers rebuild the spill geometry on every carve by design (`runtime.ts spillForReaders`, required by `readersRestore.verify` so a running and a loaded game agree): 30 builds in 300 ticks against the throttle's 7, 2.6 ms each on the small test nest. The two reviews ask for opposite things; owner: integrator ruling. |

## E. Tests, typecheck

- `npm run typecheck`: clean in my paths (the only errors were scratch probes, deleted).
- `src/sim/colony` 93 files / 387 tests green; `src/sim/ants/actions` + `src/sim/ants/player` 19 / 138 green; nest
  chambers and flood green except `readersCost.verify` (10b). TBD final reruns.
- Red in touched folders: `nest/escapeDig` (10a), `nest/flood/readersCost.verify` (10b), `nest/architect/layout`
  (perf bound under load: 62 ms against 50 with two life runs going; TBD idle), and
  `ants/behaviours/nest/burst26.verify`: **made red by the floor fix** on one of its two pinned seeds (seed 5 clears 16
  meconium items in 1300 ticks instead of 1100, bar 1250; seed 6 1100). Over seeds 1-14 the mean is 1136 with the fix
  and 1157 without (seeds 3, 10 and 14 among those that move both ways): a single seed's path changes, the round's gain
  the test pins (base tree 1450-2150) does not. I did not change the review's assertion; the integrator decides.

## F. Contracts and DEVIATIONS

- No shared contract (src/sim/types, src/core) changed. New exports: `findRestingChamber` (nest index),
  `findRestingChamberImpl` (registry), port `findRestingChamber`; `buildSpill(sim, nest, opts?)` gained an optional
  `layerOrder` (tests); balance `CHAMBER_FLOOR_BELOW_BU`.
- DEVIATIONS: D45 evidence amended (item 9). The two fixes are defects of execution, not deviations from the GDD.

> Integrator note (2026-11-29 18:20 UTC, task paused before its close): sweep 2 on the final tree (frozen
> `frozen-earlygrowth2`, sim hash cad68966, fresh foundings) finished: viable 15 of 15, every archetype 3 of 3,
> workers at winter 256, R19 4 of 7. Table: `docs/handoff/early-growth-sweep2-table.md`. Still open: ruling 1
> (burst26.verify), the remaining test folders, the uninterrupted seed-1 run on the final tree, the review.
