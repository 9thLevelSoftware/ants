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

**Bars.** Browser growth check, assertion unchanged (B): on the closing tree resumed from the hand-over saves 9 of 9
(3 of 3 per seed), uninterrupted title-to-25 on seed 1 2 of 2; on the tree before the close change 8 of 9 (seed 2 failed
once on the protein laying gate) and 3 of 3; browser runs are one chaotic sample each
(not reproducible, B). Fifteen-run and long-run checks: C. **Close change:** item 8 (flood order inside a layer) is
switched off by default - it moved the colony (C).

**Still wrong (named, not changed; rules as written, not defects):** after the hand-over the colony is short of
protein. The 24-egg clutch's brood needs 11-12 loads P to raise and the stores hold 2-9, so the R4 / R32b laying gate
(GDD 02 §3.3 as amended: laying protein is released only while store plus 1.5 gd of intake covers the brood's need)
gives the queen no laying protein on most of day 2, and on summer day 5 nights R5's winter reserve gate
(`winterReserveShort`, from d28 10 a colony under 30 workers keeps carbohydrate for the adults until winter) withholds
it with the larder at its cap. On day 3 the larvae eat the store down (P 6-9 -> 1.5-2.1 on every seed) and the HUD shows
"Protein stores low" / "Brood growth has stalled: protein". The brood grows on day 2 and falls back a little on day 3
on all three seeds; workers stay flat (no pupa ecloses within the two days).

Also still wrong after the close: year two is 9 % below the base tree over 15 colonies (C); fix 2's floor rule also
counts brood in pits and passage mouths up to 2 BU under a room as in the room (decided and pinned at the review, E2;
likely part of the year-two cost, C); the browser runs are not reproducible (B, app
QA); `nest/architect/layout` misses its 50 ms bound on this machine on the base tree too (E); suburban-garden #1's
queen lays nothing in year two on every tree (C).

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

Headless sweep colonies do not show the first defect (their queen is never possessed). **Correction (close):** this
section said their rooms' floors lie inside the chamber records, so the floor fix would not act there. It does act
there: a probe on the closing tree (`placeBrood` logging where `findRestingChamber` finds a chamber and
`findChamberAt` does not; scratch worktree, not committed) counted 183 of 1821 brood put-downs on kitchen-door #3 to
winter (175 in the nursery, 8 in the royal chamber; 115 eggs, 68 pupae; 0.5-1.5 BU below the record) and 71 of 2694
on playground-park #3 (38 nursery, 33 royal). Of these points, 34 % (kd #3) and 59 % (pp #3) have under two of four
sides open one voxel away at their own height - a pit or the mouth of a passage leading down out of the room rather
than a wide sagging floor; the rest lie on open floor. Whether brood resting in such a pit counts as in the room above
was decided at the review (E2): it does, within 2 BU under the record and open above (pinned in `floorBelow.test.ts`);
chamber occupancy now counts it there too. This is how
the fix moves year one and two in the sweeps (C).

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
| FINAL (h), cloud box, Nov 29 | 1 | 14, 14, 14 | 10, 18, 19 | 3.82, 9.57, 2.10 | | pass |
| FINAL (h), cloud box, Nov 29 | 2 | 10, 10, 10 | 11, 18, 13 | | | pass |
| FINAL (h), cloud box, Nov 29 | 3 | 10, 10, 10 | 11, 16, 14 | | | pass |

**Closing tree (review fix pass; commit "early-growth review fixes", run Nov 30 00:03-00:52 UTC from a worktree of
it, `test-output/early-growth/samples2/`, each run with `FIRSTPLAY_DAYS_CHECKPOINT`):**

| run | workers | brood | P | C | growth check |
|---|---|---|---|---|---|
| r1-1 | 14, 14, 14 | 10, 19, 17 | 3.82, 7.58, 1.79 | 11.74, 17.19, 15.48 | pass |
| r1-2 | 14, 14, 14 | 10, 18, 17 | 3.82, 8.96, 2.1 | 11.74, 16.62, 18.52 | pass |
| r1-3 | 14, 14, 14 | 10, 19, 18 | 3.82, 7.04, 2.18 | 11.74, 15.44, 18.02 | pass |
| r2-1 | 10, 10, 10 | 11, 18, 13 | 2.93, 4.65, 1.53 | 10.02, 13.4, 15.94 | pass |
| r2-2 | 10, 10, 10 | 11, 17, 14 | 2.93, 6.57, 1.59 | 10.02, 14, 17.69 | pass |
| r2-3 | 10, 10, 10 | 11, 19, 17 | 2.93, 6.04, 1.5 | 10.02, 13.85, 16.6 | pass |
| r3-1 | 10, 10, 10 | 11, 16, 17 | 2.21, 6.57, 3.74 | 12.65, 13.32, 15.69 | pass |
| r3-2 | 10, 10, 10 | 11, 15, 15 | 2.21, 6.99, 3.87 | 12.65, 14, 14.88 | pass |
| r3-3 | 10, 10, 10 | 11, 15, 15 | 2.21, 6.7, 3.96 | 12.65, 14, 14.66 | pass |
| f1-1 | 11, 11, 11 | 17, 19, 19 | 4.91, 4.73, 1.65 | 13.19, 14.8, 16.52 | pass (26 shots) |
| f1-2 | 14, 14, 14 | 10, 18, 15 | 3.82, 9.53, 2.13 | 11.74, 17.2, 17.14 | pass (26 shots) |

**Closing tree: resumed 9 of 9 (3 of 3 per seed), uninterrupted title to 25 2 of 2.** `f1-1` reached beat 16 in the
exact state of the run that failed there before (11 workers; stores 10.4796 C / 2.5505 P before the walk home, as in
`b-s1fullh-fail1`) and handed its load over: the beat-16 steering path is now exercised on its failing case. Both fixed sample
sets together (both trees): resumed 17 of 18 (seed 2 5 of 6), uninterrupted 5 of 5; not in these counts, listed below:
two seed-2 runs outside the sets on the earlier tree (one pass, one fail on the same gate) and the uninterrupted run
that failed at beat 16 before the steering edit.
The earlier sample set below ran on the tree before the close change (item 8 on).

**Close on the user's machine (Nov 29 evening; Windows 11, Node 26, Chromium 1243 via global Playwright 1.63.0,
software WebGL).** The browser runs are not reproducible run to run: the game loop runs as many ticks per frame as fit a
wall-clock budget (`src/game/loop/tickClock.ts`, `SIM_FRAME_BUDGET_MS` 10) and the founding time-lapse runs on a
real-time budget (`src/game/flows/founding/lapseRunner.ts`, 10 / 30 ms), so the script's actions land on different
ticks from run to run and the chaotic colony does the rest. Two runs of the committed script from the same hand-over
save (seed 2) entered day 2 at C 10.02 and 10.09; three uninterrupted seed-1 runs left the time-lapse with 14 workers,
one earlier run with 11. Each browser run is therefore one sample: the check is reported as k of n, every run listed,
no retry and no assertion changed. Owner of reproducibility: app QA (a fixed-ticks-per-frame mode for the harness).

Fixed sample set, all on the script of commit "firstplay beat 16" (in fresh folders `test-output/early-growth/samples/`,
run one after the other while life runs were going): resumed from `docs/handoff/saves/s{1,2,3}-handover.save`
(r<seed>-<n>) and uninterrupted title to 25 on seed 1 (f1-<n>); workers / brood / P / C at the start of 8x day 2,
after day 2, after day 3:

| run | workers | brood | P | C | growth check |
|---|---|---|---|---|---|
| r1-1 | 14, 14, 14 | 10, 17, 16 | 3.82, 8.39, 1.84 | 11.74, 17.2, 17.92 | pass |
| r1-2 | 14, 14, 14 | 10, 18, 16 | 3.82, 8.43, 1.76 | 11.74, 16.67, 17.35 | pass |
| r1-3 | 14, 14, 14 | 10, 18, 16 | 3.82, 8.44, 2.19 | 11.74, 17.14, 20.77 | pass |
| r2-1 | 10, 10, 10 | 11, 20, 15 | 2.93, 5.65, 2.09 | 10.02, 14, 16.5 | pass |
| r2-2 | 10, 10, 10 | 11, 17, 10 | 2.95, 5.51, 1.5 | 10.09, 14, 14.26 | **fail** |
| r2-3 | 10, 10, 10 | 11, 17, 16 | 2.93, 6.51, 1.52 | 10.02, 14, 16.39 | pass |
| r3-1 | 10, 10, 10 | 11, 16, 13 | 2.21, 6.7, 4.82 | 12.65, 14, 15.2 | pass |
| r3-2 | 10, 10, 10 | 11, 16, 16 | 2.21, 6.7, 2.01 | 12.65, 14, 15.85 | pass |
| r3-3 | 10, 10, 10 | 11, 16, 13 | 2.21, 6.7, 4.82 | 12.65, 14, 15.2 | pass |
| f1-1 | 14, 14, 14 | 10, 17, 17 | 3.82, 7.91, 2.1 | 11.74, 17.13, 18.47 | pass |
| f1-2 | 14, 14, 14 | 10, 17, 16 | 3.82, 7.29, 2.1 | 11.74, 16.74, 18.46 | pass |
| f1-3 | 14, 14, 14 | 10, 17, 17 | 3.82, 7.46, 2.1 | 11.74, 15.29, 18.45 | pass |

**Growth check: resumed 8 of 9** (seed 1 3 of 3, seed 2 2 of 3, seed 3 3 of 3); **uninterrupted title to 25: 3 of 3**
(all 26 shots, no stand-in, exit 0). The failing sample `r2-2`: brood 11 -> 17 -> 10; its day-3 picture
(`samples/r2-2/22-day-3-8x.png`) shows brood 0 eggs / 10 larvae / 0 pupae, P 1.5, "Protein stores low 0.3 days left",
"Brood growth has stalled: protein" x13 - the queen laid nothing on day 3: the R4 / R32b protein laying gate (the
still-wrong item below), not a defect. A passing seed-2 sample (`r2-3`) at the same moment: brood 2 / 9 / 5, P 1.5,
"stalled: nurses". Seed 2 is the colony nearest that edge. Both seed-2 failures on this machine (`r2-2` and the stray pass) entered day 2 at C 10.09,
as did one of the three runs that started there and passed; all seven seed-2 runs that entered day 2 at C 10.01-10.02
passed. The split happens between the trail check and day 2 (beats 14-20), a place for app QA to look. With n = 3 per
seed, 9 of 9 on the closing tree against 8 of 9 before is no evidence that the closing tree is better. Pictures looked at: `r2-2` and `r2-3` day 3, `f1-3` day 2
(17 eggs) and day 3 (brood 2 / 7 / 8, "Protein stores low").

Not counted, listed for the record: a first pass on this machine with the script before the beat-16 commit (resumed
seeds 1, 2, 3 pass: brood 10/19/17, 11/17/15, 11/15/15); a stray second pass of an old run queue that a task stop did
not kill (seed 1 pass, seed 2 **fail** 11/17/10, seed 3 killed); the first uninterrupted run, which **failed at beat 16**
(below) and its debug rerun (same failure, same numbers to 16 digits: the founding path up to beat 16 repeated twice);
two seed-2 diagnosis runs from the hand-over save (`v-s2`: the narrowed steering edit, pass 11/17/16; `v-s2head`: the
script before any edit, pass 11/17/17), which showed the resumed path diverging before the edited code runs.

**Beat 16 (script defect, fixed; assertion unchanged).** In that run the worker stood 1 mm off the royal chamber's
centre but 17 mm above its roof (y 3.5 against a chamber spanning -18.5 to -8.5); the walk-down stopped on the
horizontal distance alone, all 40 unloads were refused (`unload-crop:not-allowed-here`) and the beat's assertion
fired. `tests/e2e/firstplay.mjs` now keeps steering down once an unload above the room was refused (runs that unload at
once keep their path). The edit was first verified only on runs that reach beat 16 normally (the 11-worker founding did not recur in
the three full runs of this set); on the closing tree `samples2/f1-1` reproduced the failing state and passed (above).

Screenshots looked at: `b-s2f/22-day-3-8x.png` (HUD brood 1 / 10 / 2, "Protein stores low", "Brood growth has
stalled: protein"), `b-s1g/22-day-3-8x.png` (brood 2 / 7 / 7), `b-s1full/21-day-2-8x.png` (17 eggs).

## C. The 15-run check and the long runs (item 3)

Both fixes act before the hand-over too (brood placement during the founding, A), so the year-one check is a fresh
sweep (`tools/sim/sweep-life.sh`; Naturalist, seeds 1-3 x five archetypes, to Winter 1, fresh foundings). The fixes act
at any colony age, so the five long runs to the second winter were run too (the earlier text here said they "do not
touch the colony after its first summer": wrong, corrected).

Headless runs are bit-identical across the two machines (the burst26 seeds and the five long-run colonies' year one
equal sweep2's rows), so cloud and local numbers compare directly. Local runs: `test-output/early-growth/` on the
user's machine; each tree run from its own git worktree (`D:/ants-base` = `6843e8b`, the tree before early-growth;
`D:/ants-final` = the tree with both fixes and item 8 on; `D:/ants-close` = the closing tree; `D:/ants-f2off`,
`-b8off`, `-q1off` = the final tree with one change undone).

**Year one (15 fresh foundings, to winter):**

| | winter-sugar close 2 (reference) | sweep 1 (cloud; broad fix 2) | sweep 2 (cloud; final tree, item 8 on) | **closing tree** (local, `close/sweep-table.md`) | bar |
|---|---|---|---|---|---|
| viable | 13 of 15 | 14 of 15 | 15 of 15 | **15 of 15** | >= 13 |
| per archetype | pp 2, kd 2, others 3 | kd 2, others 3 | 3 of 3 each | **3 of 3 each** | >= 2 of 3 |
| workers at winter | 261 | 250 | 256 | **258** | >= 251 |
| R19 growth bar | 5 of 7 | - | 4 of 7 | 4 of 7 (P intake / need 0.40, first workers >= 9 in 11, no worker:lost in 12) | 7 of 7 |

**Year two: the five long runs to the second winter (day 40)** - workers at winter 1 -> winter 2, R27 at winter 2
(C in store / need):

| colony | base `6843e8b` (= winter-sugar close 2, reproduced exactly) | final (both fixes, item 8 on) | fix 2 off (item 8 on) | item 8 off (fix 2 on) = **closing tree** |
|---|---|---|---|---|
| woodland-edge #2 | 10 -> 8 | 10 -> 4 | 10 -> 3 | 10 -> 6 |
| suburban-garden #2 | 15 -> 24 | 15 -> 19 | 15 -> 24 | 15 -> 19 |
| car-park-verge #1 | 29 -> 39 | 27 -> 33 | 28 -> 35 | 30 -> 34 |
| playground-park #3 | 20 -> 23 (R27 0.87) | 21 -> 27 (R27 0.48) | 20 -> 23 (0.87) | 21 -> 27 (0.48) |
| kitchen-door #3 | 15 -> 20 | 12 -> 8 | 15 -> 20 | 10 -> 12 |
| **workers at winter 2** | **114** | **91** | **105** | **98** |
| R34 >= 1.0 x (bar 4 of 5) | 4 of 5 | **3 of 5** | 4 of 5 | **4 of 5** |
| R34 >= 1.5 x (colony-life: 3 of 5) | 1 of 5 | 0 of 5 | 1 of 5 | 0 of 5 |
| R22 spring (bar 4 of 5) | 5 of 5 | 5 of 5 | 5 of 5 | 5 of 5 |
| R27 at winter 2 >= 1.0 (bar 4 of 5) | 4 of 5 | 4 of 5 | 4 of 5 | 4 of 5 |

A third arm (fix 1, the queen release, undone) equals the final tree on every colony: headless queens are never
possessed. Fix 2 alone (item 8 off) takes kitchen-door #3 from 20 to 12 and with it the sum; item 8 alone takes
woodland-edge #2 and car-park-verge #1 down. Both together miss R34 (3 of 5).

**All 15 colonies to day 40** (the five plus the other ten, `long-base/runs`, `long/runs`, `close/long`;
`longrun-table.py`, `sugar-table.py`):

| | base `6843e8b` | final (item 8 on) | **closing tree** |
|---|---|---|---|
| workers at winter 1 | 261 | 257 | 258 |
| workers at winter 2 | **324** | 295 | **295** |
| R34 >= 1.0 x | 12 of 15 | 9 of 15 | **11 of 15** |
| R34 >= 1.5 x | 3 of 15 | 2 of 15 | 1 of 15 |
| R22 spring | 15 of 15 | 15 of 15 | 15 of 15 |
| R27 at winter 2 >= 1.0 | 12 of 15 (pp #2 0, pp #3 0.87, we #3 0.97) | 12 of 15 | 12 of 15 (pp #2 0, pp #3 0.48, we #3 0.70) |

**Reading.** On the closing tree the bars that exist are met: year one 15 of 15 / 258; the five long runs R22 5 of 5,
R34 4 of 5, R27 4 of 5. The reference number is not: workers at winter 2 98 against winter-sugar's 114 (that task's
item 6 bar was >= 105; early-growth's spec sets none for year two). Over all 15 colonies the closing tree has 295
workers at the second winter against the base's 324 (-9 %), lower in 9 colonies, higher in 3, equal in 3 (sign test,
two-sided, p ~ 0.15) - not significant at n = 15 with one chaotic sample per colony, but leaning one way; a real cost of
the fix is not excluded. **On the closing tree the whole year-two drop is fix 2's** (review finding; the closing tree's final state hashes equal
the item-8-off arm's on all five long-run colonies, and the queen fix does not act headless): -16 workers at winter 2
on the five (114 -> 98, kitchen-door #3 20 -> 12 the largest), -29 (-9 %) over 15. I keep fix 2 and own that cost: it is
the defect fix the browser growth check depends on (A, B), and no bar is missed with it alone (R34 4 of 5, R27 4 of 5,
R22 5 of 5; year one 15 of 15, 258). The likely mechanism is the rule itself - brood now stays where carriers put it on
sagging floors and passage mouths instead of being re-sorted into the room proper (A) - not settled; owner: a
follow-up colony-life item (measure brood placement and nursery temperature / tending with and without the rule on
kitchen-door #3). **Item 8 is switched off by default** (commit "early-growth close"): the spec made it conditional on
changing no flood, and it changes which samples are wet, which moved woodland-edge #2 and car-park-verge #1 and, together
with fix 2, took R34 below its bar. Drownings do not single it out (car-park-verge #1 drowns 1 with both, 1 with fix 2
off, 2 with item 8 off): the effect is chaotic, not a drowning trap. The code stays behind `buildSpill(..., {
layerOrder: true })` for a later visual pass that keeps the sim's wet set.

Tables committed: `docs/handoff/early-growth-close-sweep-table.md`, `early-growth-close-longrun-table.md`,
`early-growth-base-longrun-table.md`, `early-growth-final-longrun-table.md`.

Also seen, not from this task: suburban-garden #1's queen (alive) lays no egg in year two on every tree, base included
(0 y2 eggs; 18 -> 10 workers on base). New item for the queue.

## D. Small sim items (B)

| item | status | what |
|---|---|---|
| 4 diag-nest-space focus | done | `src/sim/colony/nestSpaceDiag.ts` `nestSpaceFocusChamber`: the chamber of the most pressing shortage (most adults / most brood / most stored food, a food chamber first); test `src/sim/colony/nestSpaceFocus.test.ts` (3 tests, incl. the nest-crowded alert carrying the focus). The stand-in "alert with focus" in `tests/e2e/panels.mjs` can go: that file is the app owner's. |
| 5 test world hand-over | done | `cheat.completeFounding` on a colony that has its workers already (the test world) finishes the opening as the game's hand-over does: queen into the royal chamber, `handover()`, phase `handover` then `done`. `src/sim/colony/founding/finishNow.ts`, `commands.ts`; test `finishNow.test.ts` (2). panels.mjs's stand-in can go (app owner). |
| 6 "Stalled: No diggers free" | reported, not a defect | Seed 1 from day 5 (`s1full-dig.log`): dig demand 16 (the architect's food chamber, 8 slots, and the player's plan from beat 20, 8 slots), dig target 4 of 14 workers (GDD 02 §6.3's half pass after nurse, queen-care, forage, store); the diggers work one plan at a time, so the other plan's slots stay empty past the stall debounce, it reads "stalled: no-diggers", and flips back to active when a digger frees. The label is true. Owner if wanted: UI / architect wording ("waiting for diggers"). |
| 7 harvest-liquid after a tapped drink | reported, not a defect | `controls.log` (look3, look4, look6, app-seams-2): the script reads the action 60 ticks after the tap with the crop at 0.27 of 1, not full; the drink runs "until full" by GDD 01 §7.3 (DRINK_FULL_S 20). Guard test `src/sim/ants/actions/harvestFull.test.ts` (the drink ends when full while metabolism draws on the crop). Owner: the e2e script's finding text. |
| 8 flood last-layer shape | **not delivered**: implemented, then switched off by default at the close because it moves the sim (C); the straight diagonal water edges remain in the game. Owner: a visual pass (render-side shaping that keeps the sim's wet set). | `src/sim/nest/flood/spill.ts` `orderWithinLayers`: inside each spill layer the samples read as flooded lowest first, then by distance to the pool bottom; the volume, wall and drainage tables stay in the priority flood's order, so no flood volume, level or drainage changes. Test `src/sim/nest/flood/layerOrder.test.ts`: tables and levels equal to a flood-order build, each layer the same set (volumes), and the in-layer order (red without). |
| 9 winter-sugar minors | done | tendFloor's positive path and its wiring: covered by the reviewer's `src/sim/colony/allocation/tendFloor.verify.test.ts` (8 tests, green; `computeDemand` -> `core.acc`, `planTargets` edge cases; `allocateColony` passes the key through unchanged). DEVIATIONS D45: the closing tree's numbers added (13 of 15, 261, R27 at winter 2 in 4 of 5). R14: `playerOpening.long.test.ts` holds a hand-over that stays cold to `R14_COLD_TICKS` = 2 x R14 (8 game hours) from the hand-over (FOUNDRESS_LONG; not rerun here). |
| 10a nest/escapeDig | reported, cause found, not fixed | The escape shaft plan stops at 8.00 of 8.25 voxels (3.03 % left, PLAN_SNAP needs 3 %): its last two closed targets lie at ground level at the shaft's lip (carve 98 and 125 of 255, OPEN_MIN 128), with an open face, two diggers in the slots, and their bites do not open them, so the sphere never reaches 90 % and the entrance never opens. Owner: nest digging (bite at the surface crust / plan completion). |
| 10b flood/readersCost.verify | reported, not a defect | The readers rebuild the spill geometry on every carve by design (`runtime.ts spillForReaders`, required by `readersRestore.verify` so a running and a loaded game agree): 30 builds in 300 ticks against the throttle's 7, 2.6 ms each on the small test nest. The two reviews ask for opposite things; owner: integrator ruling. |

## E. Tests, typecheck

Closing tree after the review fix pass (commit `a156454` "early-growth review fixes"), on the user's machine, folder by
folder (first pass on `8888548`: `test-output/early-growth/tests-close/`):

- `npm run typecheck`: clean. (On a case-insensitive disk it first failed: `HudRoot`'s `./FocusLine` resolved to
  `focusLine.ts` - TS1149 / TS2305, and a Windows dev build would have had no focus line component. Fixed by renaming
  the logic module `src/ui/hud/focusLineClock.ts`; `src/ui/hud` 18 files / 114 tests green.)
- `src/sim/colony` 93 files / 387 tests green (5 files skipped: long sweeps); `src/sim/ants/behaviours/nest` 44 / 90
  green (incl. the new `broodFloorPutDown.test.ts`); `src/sim/ants/actions` 13 / 89 green;
  `ants/behaviours/outdoor/determinism.perf` green.
- `src/sim/nest` 67 files / 340 tests green, 2 red, both known: `nest/escapeDig` (10a), `nest/flood/readersCost.verify`
  (10b). `nest/architect/layout` (perf bound 50 ms for 400 workers) is **intermittent** on this machine: 72 ms on
  `8888548` and 69 ms on the base tree `6843e8b` (both idle), green in the reviewer's run and on `a156454` - a timing
  bound near this machine's speed, not from this task.
- `ants/behaviours/nest/burst26.verify`: restated by Integrator ruling 1 (seeds 5-8, mean <= 1250, each <= 1400).
  Measured: 1300, 1100, 1100, 1000 (mean 1125), green. With round 12's rule off (`HAUL_BROOD_MAX_FRAC` 0.2 and no
  nurse waste carrying, scratch edit): 1500, 6000, 2250, 2550 - red, so the pin still detects the round's gain.
  Determinism canary: seeds 5 and 6 measure 1300 and 1100 here exactly as on the cloud box, and the year-one rows of
  the five long-run colonies match sweep2's table exactly: headless runs are the same on both machines.
- New test with the close change: `nest/flood/layerOrder.test.ts` "the default build keeps the flood order inside
  each layer" (red before the change, green after; the item-8 order is tested with `layerOrder: true`).

## E2. Independent review and fix pass (Nov 29-30)

Review (independent, adversarial; `reviews/early-growth.json`): **fail**, 4 major and 5 minor findings. Fix pass:

1. *Fix 2's wiring had no red test* (the actions testkit's fake answers `findRestingChamber` and `findChamberAt` alike).
   New `src/sim/ants/behaviours/nest/broodFloorPutDown.test.ts` through the real ports: an egg released on a pit floor
   under the nursery gets the nursery's `chamberId` - red with `placeBrood` back on `findChamberAt`, green with it.
2. *No browser run on the closing tree*: rerun (B, "closing tree").
3. *Attribution*: C restated - on the closing tree the year-two drop is fix 2's alone, owned there.
4. *Two meanings of "in a room"*: `updateOccupancy` (`src/sim/nest/chambers/upkeep.ts`) counted brood by the
   ellipsoid only, so brood on a sagging floor counted in a room for hazards and the nursery board and in no room for
   occupancy (brood score, capacity, nest-space pressure). It now falls back to `findRestingChamberImpl` when no
   ellipsoid contains the brood; test in `broodFloorPutDown.test.ts` (red before). Sloped passage mouths decided and
   pinned (`floorBelow.test.ts`): a passage leaving the room floor rests in the room within 2 BU under the record (it is
   joined to the room, open above), not further down. Re-measured from a worktree of the fix commit: the 15-colony
   sweep gives the same rows (15 of 15, 258; 3 of 15 final-state hashes differ at winter - occupancy is saved state),
   and all 15 long runs end at day 40 with the same final state hashes as before the change (e.g. woodland-edge #2
   b3026319): behaviour-neutral on these colonies; it removes the inconsistency, it does not recover the year-two loss.
   Tables: \`docs/handoff/early-growth-close-sweep-table.md\`, \`early-growth-close-longrun-table.md\` (regenerated).
5. Minors: seed 2 reported as k of n over every run on one tree (B); the beat-16 steering edit is accepted by the
   integrator (tests/e2e is the app owner's file: the edit adds walking only after a refused unload above the room and
   changes no assertion; its path was exercised on the closing tree by \`samples2/f1-1\`, in the failing run's state, and
   passed - B); item 8 listed as
   not delivered (D); runs in this close used up to 15 life runs at once (the three switch-off arms) and 14-16 at other times, plus one
   browser (32-core machine, 32 GB; headless results are bit-identical whatever the parallelism; HANDOFF's "3 at a time"
   was for the 4-core cloud box; browser samples ran beside them, which adds to their timing variation); worktrees
   removed after use; the R14 cold-bound test (`FOUNDRESS_LONG=1 playerOpening.long.test.ts`) run: 4 of 4 green (12 min); the
   burst26 rule-off numbers come from a scratch edit, not kept. `outdoor/determinism.perf` rerun on the fix commit:
   green. Cost of the occupancy fallback: in the long runs the `nest` system's mean ms per tick rose 23-28 % while the
   other systems rose 12-25 % (the two sets ran under different machine load); against locomotion in the same run the
   `nest` share rose 3-8 % - small, within this comparison's noise.

## F. Contracts and DEVIATIONS

- No shared contract (src/sim/types, src/core) changed. New exports: `findRestingChamber` (nest index),
  `findRestingChamberImpl` (registry), port `findRestingChamber`; `buildSpill(sim, nest, opts?)` gained an optional
  `layerOrder` (tests); balance `CHAMBER_FLOOR_BELOW_BU`.
- DEVIATIONS: D45 evidence amended (item 9). The two fixes are defects of execution, not deviations from the GDD.

> Integrator note (2026-11-29 18:20 UTC, task paused before its close): sweep 2 on the final tree (frozen
> `frozen-earlygrowth2`, sim hash cad68966, fresh foundings) finished: viable 15 of 15, every archetype 3 of 3,
> workers at winter 256, R19 4 of 7. Table: `docs/handoff/early-growth-sweep2-table.md`. Still open: ruling 1
> (burst26.verify), the remaining test folders, the uninterrupted seed-1 run on the final tree, the review.
