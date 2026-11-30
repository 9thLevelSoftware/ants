# Task species-carpenter-viability — Make Camponotus pennsylvanicus a viable, playable species

Written 2026-11-30 ~13:00 UTC by the integrator. First of three species-viability tasks (then harvester, then
leafcutter). Run from the CLI on the user's machine (Windows 11, Git Bash, Node 26, 32 cores, 32 GB). Nobody else edits
the tree while you work.

## Read in full, in this order
`docs/design/tasks/species-common-addendum.md` (binding, except where this spec relaxes it below),
`docs/design/tasks/species-carpenter.md` and its report / `reviews/species-carpenter.json`, GDD 07's Camponotus module,
`src/sim/species/data/camponotus-pennsylvanicus.ts`, `src/sim/species/modules/` (the carpenter module),
`docs/design/tasks/colony-life.md` (method: direction 13, the bars), `docs/STATUS.md` from "Nov 27" to the end.

## Where it stands (baseline on main 7b95086, `test-output/species/base/`, life.ts to Winter 1, fresh foundings)
Camponotus on all five archetypes x seeds 1-2: founding hands over 10 (seed 2) or 13-14 (seed 1) first workers
(design range 6-11); workers at winter 0-11 (y1 target 6-12); **0 eclosions in year one** in every run (eggs laid 8-13);
seed 1 fails on every archetype (founding over range, kitchen-door #1 collapses 14 -> 0), seed 2 passes. Spoil pellets
lie in the nest (15-43 at winter); stuck / walker-stall ants; playground-park #1: 128 `nest-chambers-reach-exit`
violations. Per-run failed checks (from each life JSON's verdict):

```
    x founding: handover, 5 first workers (range 8-14) after 5.309 gd
    x foraging: 20 deliveries; days 2..11 with deliveries: 4
    x larvae fed: day ends with mean hunger >= 0.8: 4 (longest run 4); larvae starved: 1
    x founding: handover, 4 first workers (range 8-14) after 6.487 gd
    x founding: handover, 5 first workers (range 8-14) after 5.395 gd
    x founding: handover, 5 first workers (range 8-14) after 6.493 gd
    x foraging: 27 deliveries; days 2..10 with deliveries: 4
    x larvae fed: day ends with mean hunger >= 0.8: 5 (longest run 3); larvae starved: 2
    x invariants: 1 violations, first: {"tick":48500,"invariant":"walker-stall","detail":"ant 14195 stalled 750 ticks (of 875) a
    x founding: handover, 6 first workers (range 8-14) after 5.462 gd
    x larvae fed: day ends with mean hunger >= 0.8: 2 (longest run 2); larvae starved: 1
    x founding: handover, 4 first workers (range 8-14) after 6.705 gd
    x invariants: 1 violations, first: {"tick":65000,"invariant":"walker-stall","detail":"ant 11996 stalled 660 ticks (of 666) a
    x founding: handover, 5 first workers (range 8-14) after 5.24 gd
    x founding: handover, 5 first workers (range 8-14) after 7.2 gd
    x foraging: 0 deliveries; days 2..9 with deliveries: 0
    x founding: handover, 4 first workers (range 8-14) after 5.442 gd
    x founding: handover, 5 first workers (range 8-14) after 7.2 gd
    x growth: workers 5 -> 4 (y1 target 100-300); max daily growth 0 %; eggs laid 6; eclosed 0; first clutch DU by the end 0
camponotus-pennsylvanicus-car-park-verge-1 | viable false | founding: handover, 13 first workers (range 6-11) after 5.63 gd | growth: workers 13 -> 9 (y1 target 6-12); max daily growth 0 %; eggs
    x founding: handover, 13 first workers (range 6-11) after 5.63 gd
    x growth: workers 13 -> 9 (y1 target 6-12); max daily growth 0 %; eggs laid 10; eclosed 0; first clutch DU by the end 1.
    x architect / spoil: pellets made 41, lying in the nest at the end 24; chambers 1 -> 1 {"royal":1}
    x invariants: 9 violations, first: {"tick":65500,"invariant":"walker-stall","detail":"ant 8403 stalled 830 ticks (of 833) at
camponotus-pennsylvanicus-car-park-verge-2 | viable true | founding: handover, 10 first workers (range 6-11) after 6.22 gd | growth: workers 10 -> 9 (y1 target 6-12); max daily growth 0 %; eggs
    x growth: workers 10 -> 9 (y1 target 6-12); max daily growth 0 %; eggs laid 11; eclosed 0; first clutch DU by the end 1.
    x stuck: stuck ants per day 0,0,0,0,0,0,0,1,0,0,0; over timeout 0,0,0,0,0,0,0,0,0,0,0
camponotus-pennsylvanicus-kitchen-door-1 | viable false | founding: handover, 14 first workers (range 6-11) after 5.63 gd | growth: workers 14 -> 0 (y1 target 6-12); max daily growth 0 %; eggs
    x founding: handover, 14 first workers (range 6-11) after 5.63 gd
    x larvae fed: day ends with mean hunger >= 0.8: 2 (longest run 1); larvae starved: 1
    x growth: workers 14 -> 0 (y1 target 6-12); max daily growth 0 %; eggs laid 13; eclosed 0; first clutch DU by the end 1.
    x architect / spoil: pellets made 34, lying in the nest at the end 15; chambers 1 -> 1 {"royal":1}
    x stuck: stuck ants per day 0,0,0,1,0,0,0,0,2,1,0; over timeout 0,0,0,0,0,0,0,0,0,0,0
camponotus-pennsylvanicus-kitchen-door-2 | viable true | founding: handover, 10 first workers (range 6-11) after 6.218 gd | growth: workers 10 -> 8 (y1 target 6-12); max daily growth 0 %; eggs
    x growth: workers 10 -> 8 (y1 target 6-12); max daily growth 0 %; eggs laid 12; eclosed 0; first clutch DU by the end 1.
    x architect / spoil: pellets made 33, lying in the nest at the end 21; chambers 1 -> 1 {"royal":1}
    x stuck: stuck ants per day 0,0,0,0,0,2,2,1,0,0,0; over timeout 0,0,0,0,0,0,0,0,0,0,0
camponotus-pennsylvanicus-playground-park-1 | viable false | founding: handover, 13 first workers (range 6-11) after 5.633 gd | growth: workers 13 -> 9 (y1 target 6-12); max daily growth 0 %; eggs
    x founding: handover, 13 first workers (range 6-11) after 5.633 gd
    x larvae fed: day ends with mean hunger >= 0.8: 0 (longest run 0); larvae starved: 1
    x growth: workers 13 -> 9 (y1 target 6-12); max daily growth 0 %; eggs laid 10; eclosed 0; first clutch DU by the end 1.
    x architect / spoil: pellets made 85, lying in the nest at the end 31; chambers 1 -> 1 {"royal":1}
    x invariants: 128 violations, first: {"tick":34000,"invariant":"nest-chambers-reach-exit","detail":"nest 12191 chamber 12193
camponotus-pennsylvanicus-playground-park-2 | viable true | founding: handover, 10 first workers (range 6-11) after 6.226 gd | growth: workers 10 -> 9 (y1 target 6-12); max daily growth 0 %; eggs
    x foraging: 5 deliveries; days 2..11 with deliveries: 3
    x growth: workers 10 -> 9 (y1 target 6-12); max daily growth 0 %; eggs laid 12; eclosed 0; first clutch DU by the end 1.
    x architect / spoil: pellets made 37, lying in the nest at the end 29; chambers 1 -> 1 {"royal":1}
camponotus-pennsylvanicus-suburban-garden-1 | viable false | founding: handover, 13 first workers (range 6-11) after 5.637 gd | growth: workers 13 -> 9 (y1 target 6-12); max daily growth 0 %; eggs
    x founding: handover, 13 first workers (range 6-11) after 5.637 gd
    x larvae fed: day ends with mean hunger >= 0.8: 0 (longest run 0); larvae starved: 1
    x growth: workers 13 -> 9 (y1 target 6-12); max daily growth 0 %; eggs laid 8; eclosed 0; first clutch DU by the end 1.1
    x stuck: stuck ants per day 0,0,0,0,0,2,2,2,5,3,3; over timeout 0,0,0,0,0,0,0,0,0,0,0
    x invariants: 32 violations, first: {"tick":75500,"invariant":"walker-stall","detail":"ant 12005 stalled 600 ticks (of 785) 
camponotus-pennsylvanicus-suburban-garden-2 | viable true | founding: handover, 10 first workers (range 6-11) after 6.221 gd | growth: workers 10 -> 10 (y1 target 6-12); max daily growth 0 %; egg
    x architect / spoil: pellets made 125, lying in the nest at the end 24; chambers 1 -> 1 {"royal":1}
    x stuck: stuck ants per day 0,0,0,0,1,0,1,0,2,0,0; over timeout 0,0,0,0,0,0,0,0,0,0,0
    x invariants: 1 violations, first: {"tick":82500,"invariant":"walker-stall","detail":"ant 15582 stalled 680 ticks (of 1332) 
camponotus-pennsylvanicus-woodland-edge-1 | viable false | founding: handover, 13 first workers (range 6-11) after 5.645 gd | growth: workers 13 -> 11 (y1 target 6-12); max daily growth 0 %; egg
    x founding: handover, 13 first workers (range 6-11) after 5.645 gd
    x larvae fed: day ends with mean hunger >= 0.8: 1 (longest run 1); larvae starved: 2
    x growth: workers 13 -> 11 (y1 target 6-12); max daily growth 0 %; eggs laid 10; eclosed 0; first clutch DU by the end 1
    x architect / spoil: pellets made 49, lying in the nest at the end 43; chambers 1 -> 1 {"royal":1}
    x stuck: stuck ants per day 0,0,0,0,0,0,2,0,2,0,0; over timeout 0,0,0,0,0,0,0,0,0,0,0
camponotus-pennsylvanicus-woodland-edge-2 | viable true | founding: handover, 10 first workers (range 6-11) after 6.221 gd | growth: workers 10 -> 10 (y1 target 6-12); max daily growth 0 %; egg
    x architect / spoil: pellets made 135, lying in the nest at the end 26; chambers 1 -> 1 {"royal":1}
    x stuck: stuck ants per day 0,0,0,0,0,1,1,1,0,0,0; over timeout 0,0,0,0,0,0,0,0,0,0,0
    x founding: failed, 0 first workers (range 5-8) after 15.845 gd
    x foraging: 0 deliveries; days 2..1 with deliveries: 0
    x founding: timelapse, 0 first workers (range 5-8) after 16 gd
    x foraging: 0 deliveries; days 2..5 with deliveries: 0
    x founding: timelapse, 0 first workers (range 5-8) after 16 gd
    x foraging: 0 deliveries; days 2..4 with deliveries: 0
    x founding: timelapse, 0 first workers (range 5-8) after 16 gd
    x foraging: 0 deliveries; days 2..13 with deliveries: 0
    x larvae fed: day ends with mean hunger >= 0.8: 2 (longest run 2); larvae starved: 0
    x founding: handover, 1 first workers (range 5-8) after 14.316 gd
    x foraging: 0 deliveries; days 2..8 with deliveries: 0
    x larvae fed: day ends with mean hunger >= 0.8: 2 (longest run 1); larvae starved: 7
    x growth: workers 1 -> 0 (y1 target 15-40); max daily growth 0 %; eggs laid 66; eclosed 0; first clutch DU by the end 0.
    x invariants: 6 violations, first: {"tick":126000,"invariant":"walker-stuck-explosion","detail":"15 of 18 moving walkers wit
    x founding: timelapse, 0 first workers (range 5-8) after 16 gd
    x foraging: 0 deliveries; days 2..7 with deliveries: 0
    x founding: handover, 1 first workers (range 5-8) after 15.131 gd
    x foraging: 0 deliveries; days 2..7 with deliveries: 0
    x growth: workers 1 -> 0 (y1 target 15-40); max daily growth 0 %; eggs laid 25; eclosed 0; first clutch DU by the end 0.
    x invariants: 6 violations, first: {"tick":126000,"invariant":"walker-stuck-explosion","detail":"11 of 11 moving walkers wit
    x founding: timelapse, 0 first workers (range 5-8) after 16 gd
    x foraging: 0 deliveries; days 2..1 with deliveries: 0
    x founding: timelapse, 0 first workers (range 5-8) after 16 gd
    x foraging: 0 deliveries; days 2..13 with deliveries: 0
    x larvae fed: day ends with mean hunger >= 0.8: 6 (longest run 6); larvae starved: 0
    x founding: timelapse, 0 first workers (range 5-8) after 16 gd
    x foraging: 0 deliveries; days 2..5 with deliveries: 0
```

## What changed since the addendum (Nov 17)
Colony-life is closed; Lasius is the reference and its bars are met. **Relaxed:** you may fix defects of execution in
shared code (`src/sim/colony/**`, `src/sim/nest/**`, `src/sim/ants/**`, `src/sim/locomotion/**`) when the cause
is there, each with a test red without it - and then the Lasius 15-colony sweep must not get worse (below). Balance /
rule changes for Lasius are not allowed; Camponotus tunables go in its species data or `src/sim/balance/species-*`.

## Work, in this order
1. **Measure, then explain** each failure above with a trace (who, where, when): the founding yield over range on
   seed 1 (is the clutch / development / range wrong, against GDD 07?); kitchen-door #1's collapse; the spoil left in
   the nest; the stalls and the chamber-reach-exit violations; and the 0 eclosions - check GDD 07's Camponotus brood
   development times and year-one expectations: if Camponotus is meant to raise no second cohort before winter, say so
   with the GDD line and the y1 check reads accordingly; if it is meant to, find why not.
2. **Fix defects of execution at their cause**, each with a red-without test. A rule / balance change only when no
   defect explains a failure, at most one rule per arm, measured alone (direction 13).
3. **Species-specific play must work**: the wood module (nesting in wood, frass, satellites) visibly does something in
   the runs; name the evidence (counts from the life JSON or a probe; a browser picture of the nest and of castes told
   apart, per the addendum).

## Bars
- **Camponotus viability** (addendum): on its two best-suited archetypes (state which and why; woodland-edge and
  suburban-garden are the integrator's expectation), at least 2 of 3 seeds (1-3) reach Winter 1 viable, with no
  invariant violations; report all five archetypes x 3 seeds as a table.
- **No Lasius regression** if you changed shared code: `tools/sim/sweep-life.sh` (fresh, 15 colonies to winter): viable
  >= 13 of 15, >= 2 of 3 per archetype, workers at winter >= 251 (the current tree: 15 of 15, 258).
- Browser: `firstplay`-like smoke for Camponotus is not required; one possession picture showing castes and the nest.

## Tools and machine
`node tools/sim/run-ts.mjs tools/sim/life.ts --species camponotus-pennsylvanicus --seed S --archetype A --until winter
--cache <dir> --out <dir>`; up to 10 runs at once on this machine (check free memory; each ~1 GB). Runs are
bit-identical whatever the parallelism. For a sweep, copy `tools/sim/sweep-life.sh` with a higher `xargs -P` into
`test-output/` (do not commit it). Harness: `node tools/harness/play.mjs --root . --query
'test=1&seed=1&quality=test&autostart=1&species=camponotus-pennsylvanicus' --script ... --out ...`; one browser at a
time; never kill processes you did not start.

## Rules
Determinism; new state saved and restored; contracts additive; tunables in balance / species data; every fix with a
test watched failing; typecheck clean; vitest folder by folder; never the whole suite. Do not set `available: true`.
Keep `docs/design/tasks/progress/species-carpenter-viability-impl.md` current (UTC times). Do not commit or push.
No model names in repo files. No questions: decide, record, move on.

## Report
`docs/design/tasks/species-carpenter-viability-report.md`: causes found (with traces), fixes (with tests), the
viability table, the Lasius sweep (if shared code changed), species-specific evidence, pictures looked at, and what is
still wrong, most serious first. Be blunt.
