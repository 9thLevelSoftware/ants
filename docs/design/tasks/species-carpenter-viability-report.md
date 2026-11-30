# species-carpenter-viability — report

Implementing engineer, 2026-11-30 (UTC). Branch `species-viability`, not committed. Progress log:
`docs/design/tasks/progress/species-carpenter-viability-impl.md`. Evidence under `test-output/carp/`.

## Verdict, blunt
- **The Camponotus viability bar is NOT met on woodland-edge + suburban-garden** (the integrator's expectation and the
  archetypes I name as best suited, below). Final tree (working tree = frozen `tree-a5`, sim hash 286e8b64):
  woodland-edge 1 of 3 viable, suburban-garden 1 of 3 viable, both with 0 invariant violations. Kitchen-door is 3 of 3
  viable with 0 violations; playground-park 3 of 3 viable (pp #2 clean; pp #1 carries a rival nest's violations, pp #3
  two stalls).
- **On the archetypes that matter the fixes made viability worse under the same yardstick.** Re-judged with the final
  winter need (fix 4), the base tree had woodland-edge 3 of 3 viable and clean (stores 1.37-2.04 x R27) and 9 of 15
  overall; the final tree has woodland-edge 1 of 3 and 9 of 15 overall. Cause: the base colonies lost their year-one
  brood (larvae alive at winter: 35 over 15 runs; final 98), so they never paid for it. The final colonies carry the
  late-summer brood into winter as GDD 07 §5.2.2 says they should, and on woodland-edge winter stores fall to
  0.62-0.98 of R27: about 1.0-1.8 C digested by larvae that have not pupated, 0.3-0.6 C held in larval guts and
  0.5-0.9 C in workers' crops at winter (`test-output/carp/probe/guts.ts`, a4 winter snapshots), none of it counted by
  R27. we #3 is not explained by brood alone (10 first workers and 5 larvae on both trees).
- Six defects of execution found and fixed at their cause, each with a test watched failing. Lasius 15-colony sweep
  from the final frozen tree: **15 of 15 viable, 3 of 3 per archetype, 258 workers, all 15 final state hashes
  identical to the base tree's.**
- Verdicts are fragile: the a4 and a5 trees differ only by one aim line in the locomotion fix (below) and every run's
  state hash differs between them; sg #1 flips viable -> not viable, we #3 the other way. One run is one sample.

## Causes found (traces)
Probes (not committed): `test-output/carp/probe/brood.ts` (fresh founding in process, brood / ant death events with
wood mc, chamber RH, flood state), `stall.ts` (invariants every 500 ticks, SDF slices at a stalled walker),
`activity.ts`, `model.ts`, `woodEvidence.ts`, `queen.ts`; the helper's `test-output/carp/probeB/`.

1. **Eggs died of "humidity" in a 27 % log (seeds 2-3, 4-7 eggs per run).** woodland-edge #2: eggs lie in the cell at
   wood mc 27 % (wood brood rule hazard 0) but `envAdapter.chamberRh` returns the open air's RH (0.50 < humidityMinRh
   0.5 -> 0.5 /gd) for every chamber without a module rule. GDD 03 §9.2 gives wood chambers
   `RH = 0.5 + 0.5 smoothstep(0.08, 0.20, wood moisture)` = 1.0 at 27 %. Not implemented. Also killed 2 founding larvae
   on every seed-2 founding.
2. **Eggs evacuated to the foot of the log and dead of exposure; 13 workers drowned on kitchen-door #1.** woodland-edge
   #1: drizzle (I 0.10) enters the side opening of the log cell (entrance y 133.7 mm, ground 19.1 mm; c 0.16, cover 0.15,
   q 0.0021 BU3/s); water stands 1.5 mm over the cell floor from t 6.6; broodInWater -> no dry chamber -> DRY_SPOT -> the
   horizontal throat lies at floor level, all wet -> `dryPlace` falls to `outsidePoint`, a point 2 BU beyond the rim at
   TERRAIN height, 12.7 BU below the opening. Eggs 17916, 18104, 18119 carried there die within 0.2-0.4 gd. kitchen-door
   #1: the same inflow (drizzle and a downpour) holds the level up to 7.5 mm over a 29.5 mm floor; 4 minors drowned at
   t 9.5-9.8 in the probe (13 in the base run). The founding read-out already promises the opposite (woodSiteReading:
   flood factor 1, "inside wood the cell is roofed and above the ground water"); GDD 07 §6.2.2 makes rain act on a wood
   nest through the wood's moisture, and §6.2.9 lists no flood failure for wood nests.
3. **Spoil (frass) left in the nest.** At the hand-over the unplug bites make 34-70 pellets of the cell's wood at once.
   `unseal-entrance` (ants/actions/defs/dig.ts) spawned them as `soil-pellet` whatever the material, while every other
   pellet path (nest/pellets.ts spawnPellet) makes `frass` from wood (GDD 03 §1.3). 15-43 lay in the nest at winter.
4. **Year-one winter need charged at the reference worker's rate.** The lapse and ruling R27's stores need use
   `(N x 0.08 + 0.30 + 0.02 x larvae) x fMet`. GDD 06 §6 defines the 0.08 as "C/GD per resting worker ... from directions
   J"; a Camponotus minor rests at 0.032 (GDD 07 §5.2.1), a nanitic at 0.021. The lapse would burn 2.30 instead of 1.28
   loads in a week for 10 minors and a queen; R27's need was ~3.0 C instead of ~1.9 on these colonies.
5. **Walker stalls in the founding tunnel (suburban-garden #1: 32 violations).** Helper's carve trace: the 24 unplug
   pellets dropped on the tunnel floor lay unclaimed for the tamp age; from tick 45769 `retryTamp -> tampPellet ->
   raiseFloor` made 420 of the 421 fills there and closed the 2.5 BU tunnel to a sheet under its ceiling; workers
   following the exit field (voxel BFS, no clearance test) walked into a pocket <= 0.17 BU wide at (1939.2, 3.0, 3187.4)
   BU and stalled. `tampPassageSamples` sized the kept passage for the species' largest worker caste, the major
   (1.5 BU -> 5 samples, erosion depth 2), whose eroded core hardly exists in that tunnel, so only plain connectivity was
   protected. Majors do not exist in year one (GDD 07 §5.2.2: colony year 3).
6. **Foragers stuck under the side opening; workers 'lost' (car-park-verge #1 3-7, sg #3 3-4).** Within the hand-over
   radius the homeward approach seeks `e.pos - e.dir x 1 BU` (1 BU inside the mouth) with a horizontal aim
   (locomotion/legs.ts towardXZ). For an opening in a log's flank the walker stands in the undercut below it and presses
   into the log's underside: it shuttles and drops back (helper: 31 waits under the log in 8 days, median 226 ticks,
   max 4263).

Not defects (explained, no change):
- **Founding yield 13-14 on seed 1.** GDD 06 §5.12 model at this site (Q 0.83 on every run: the wood read-out's fixed
  factors; mu = 0.42 (1.1 - Q) x 0.55 = 0.062 /gd) and cell temperature (~19.5 C, hazard time 7.2 gd), clutch 16:
  Monte Carlo mean 10.1, p10 8, p90 13, P(>= 13) 0.115. GDD 07's "6-11" is the range over its 9-16 egg clutches (clutch 9:
  5.7, 12: 7.7); the automatic founding always lays the 16-egg cap (10 workers / AUTO_CLUTCH_SURVIVAL 0.45 -> 24 ->
  cap). Seed 1 is ONE tail draw repeated on all five archetypes (same Q, climate, RNG stream). The life tool's founding
  check reads 6-11 against a 16-egg clutch: it will keep failing seed 1 (and now seeds 1-2 at 12-14, since fix 1 saves
  the larvae the humidity rule killed). Decision: founding unchanged.
- **0 eclosions in year one** is the design: GDD 07 §5.2.2 "Brood fate by window: ... late-summer eggs -> larvae that
  overwinter (diapause) and eclose next June-July (d 6-10)"; laying windows d28 0.5-3.0 and 9.5-12.5; the default
  founding hands over at d ~10.6-11.2, inside the late-summer window; y1 target 6-12 workers (§5.2.4). The life tool's
  growth check now reads that for Camponotus (below).
- **Short carbohydrate.** Camponotus is nocturnal by its data: surface activity 0.6 at night, 0-0.2 by day (air 30-35 C
  closes the 26/33 gate; midday light 0.2), >= 0.5 for 6-14 h a day in late summer and 0-5 h from autumn day 4
  (`activity.ts`, we #1). C ledger, a4 we #1 (`guts.ts`, funnel): delivered C 4.09; fed to larvae 2.87 (digested
  1.78 by 9 larvae + 1 pupa: about 0.2 C each, above GDD 07's 0.15 C to pupate a minor, with none eclosed; their digested
  C:P is 0.55 against the design's 0.33); fed to the queen 1.87; at winter 0.80 in store + 0.56 in larval guts + 0.68 in
  crops. Leads not traced: the C a larva burns without progress (`brood.ts digest`, LARVA_P_DEFICIT_C_USE, a shared
  Lasius rule), and whether the lapse should count crop and larval-gut C (`beginOverwinter` takes `col.stores.c` only).
  Reported, not changed.
- **The wood module's activity rules are not wired**: `forageDemandMult`, `foragerShare` and `satiationActivityMult`
  (GDD 07 §5.2.4/§5.2.7) appear only in `wood/params.ts`; nothing reads them. Not wired here (they would cut foraging
  further).
- The parent site's state is still `founding` at winter on every run (`col.wood.sites[0]`).
- **playground-park #1's 128-139 `nest-chambers-reach-exit` violations are not the player's nest**: nest 12191 is a
  rival nest in loam whose royal chamber (radii 1.25 x 0.75 x 2.25 BU) has no path to its entrance from the first check
  after the founding. Not traced further (rival nest construction).

## Fixes (each with a test watched failing without it)
| # | Where | Change | Test (red without -> green) |
|---|---|---|---|
| 1 | species module: `src/sim/species/modules/wood/chamberRh.ts`, `wood/index.ts`; constants in `src/sim/balance/species-carpenter.ts` | GDD 03 §9.2 wood row on `chamberRhRule` (chained, as the fungus module does) for a wood nester's chamber in wood | `wood/chamberRh.test.ts`: 0.7 (air) vs 1.0; Lasius in the same log keeps the default |
| 2 | shared hook `src/sim/nest/flood/inflow.ts` (`nestWaterRule.dry`, 9 lines, additive, null by default) + module rule `wood/noPooledRain.ts` | a wood nester's nest carved in wood takes no entrance inflow and no seepage (rain acts through wood mc, GDD 07 §6.2.2) | `wood/noPooledRain.test.ts`: 0.0126 BU3/s vs 0; Lasius in the same log still takes rain |
| 3 | shared `src/sim/ants/actions/defs/dig.ts` (unseal-entrance) | the pellet's kind follows its material (frass from wood), as every other pellet path | `src/sim/ants/actions/dig.test.ts` "unseal at an opening in wood yields frass" |
| 4 | shared `src/sim/colony/overwinter/{model,begin,storesNeed,system}.ts` | winter C per worker = the count-weighted mean of the colony's living workers' caste resting upkeep (`colonyWinterWorkerC`; one caste: its value, so Lasius is exactly 0.08) | `src/sim/colony/overwinter/workerC.test.ts`: 7-day use 2.30 vs 1.28; 2 minors + 2 majors pay the mean (red with the first-caste rule: 0.031 vs 0.090); Lasius 0.08 pinned |
| 5 | shared `src/sim/nest/tamp.ts` `tampPassageSamples` | the kept passage is sized from the worker castes LIVING in the colony (none / no nest: all castes as before) | `src/sim/nest/tampPassageCastes.test.ts`: 5 vs 3; a major alive -> wider |
| 6 | shared `src/sim/locomotion/trip.ts` `planLeg` | at a sideways opening (abs dir.y < 0.7) a surface walker > 1 BU below the mouth seeks the face 1 BU outside the mouth at mouth height with a 3D aim (the inside seek at mouth level is unchanged) | `src/sim/species/modules/wood/homeSideEntrance.test.ts`: target 9 mm inside the mouth vs outside |

Decisions recorded: fix 2 is a rule reading (wood nests take no pooled water), measured only together with fix 1 (arm
a1). Fix 4 moves R27's yardstick (the need fell from ~3.0 to ~1.9 C); base verdicts are re-judged with it below.

Tool-side (`tools/sim`, no sim effect): `lifeHealth.ts` growth check reads GDD 07 §5.2.2 for Camponotus (workers at
the end >= y1 min, eggs laid when laying was possible, larvae alive at the end) instead of "at least the first workers"
and "an eclosion once the first clutch is due"; other species unchanged. `lifeMetrics.ts` counts frass too in "pellets
lying in the nest" (the spoil check must see frass).

## Measured, arm by arm (15 Camponotus runs each, fresh foundings; frozen tree copies, deleted after use)
| Tree | Viable | Lost workers | Drowned | Violations (outside pp #1) |
|---|---|---|---|---|
| base (main 7b95086; seeds 1-2 `test-output/species/base`, seed 3 `test-output/carp/base`) | 8 / 15 (9 / 15 re-judged with fix 4's need) | 16 | 15 | 170 (42) |
| a1 = fixes 1-2 | 6 / 15 | 16 | 0 | 206 (76) |
| a2 = fixes 1-3 | 3 / 15 | 15 | 0 | 222 (92) |
| a3 = fixes 1-4 | 7 / 15 | 15 | 0 | 291 (153) |
| a4 = fixes 1-6 with a 3D aim also on the inside seek | 8 / 15 | 7 | 0 | 145 (6) |
| **a5 = final (inside-seek line dropped: untested, and it moved two Lasius runs)** | **9 / 15** | 8 | 0 | 140 (6) |
Fix 6's effect on lost workers: a3 15 -> a4 7 / a5 8. Fix 5 (with 6): violations outside pp #1 153 -> 6.

## Viability table — final tree (a5, `test-output/carp/a5`)
Viable = the life tool's verdict (queen alive, workers >= 0.8 x first, no starvation deaths, no stage worse than lean
> 1 gd, ruling R27 stores). The addendum's weaker stores check (>= 1 gd of adult need) is met by every run.
| Archetype | Seed | First workers | Workers at winter | Larvae at winter | Viable | Violations | Failing |
|---|---|---|---|---|---|---|---|
| woodland-edge | 1 | 13 | 11 | 8 | no | 0 | stores 0.62 of R27 |
| woodland-edge | 2 | 12 | 12 | 8 | no | 0 | stores 0.98 of R27 |
| woodland-edge | 3 | 10 | 8 | 8 | **yes** | 0 | - |
| suburban-garden | 1 | 13 | 9 | 5 | no | 0 | workers 13 -> 9; stores 0.87 of R27 |
| suburban-garden | 2 | 12 | 11 | 6 | **yes** | 0 | - |
| suburban-garden | 3 | 8 | 6 | 9 | no | 0 | workers 8 -> 6 |
| car-park-verge | 1 | 13 | 13 | 10 | no | 0 | stores 0.43 of R27 |
| car-park-verge | 2 | 11 | 11 | 8 | no | 0 | stores 0.76 of R27 |
| car-park-verge | 3 | 9 | 8 | 1 | **yes** | 4 | - |
| playground-park | 1 | 13 | 12 | 0 | **yes** | 134 | - |
| playground-park | 2 | 12 | 12 | 8 | **yes** | 0 | - |
| playground-park | 3 | 9 | 9 | 8 | **yes** | 2 | - |
| kitchen-door | 1 | 14 | 13 | 6 | **yes** | 0 | - |
| kitchen-door | 2 | 12 | 12 | 7 | **yes** | 0 | - |
| kitchen-door | 3 | 10 | 8 | 6 | **yes** | 0 | - |

**Best-suited archetypes:** woodland-edge (logs and stumps of decayed wood) and suburban-garden (garden logs, fences),
as the integrator expected; by the species' biology kitchen-door (a house wall: structural timber, GDD 07 §6.2.8) is
the third. Result on the two named: **bar not met** (woodland-edge 1/3, suburban-garden 1/3, both clean). Kitchen-door: 3/3 viable,
all clean; playground-park 3/3 viable, 1 clean.

## Lasius 15-colony sweep (shared code changed)
`tools/sim/sweep-life.sh` copied with xargs -P 8 (`test-output/carp/sweep-life-p.sh`, not committed), run fresh from
the final frozen tree (sim hash 286e8b64 = the working tree) -> `test-output/carp/lasius-a5`: **viable 15 of 15, 3 of 3
per archetype, workers at winter 258** (bar >= 13, >= 2 per archetype, >= 251); **all 15 final state hashes equal the
base tree's** (`test-output/carp/lasius-base` + `lasius-base2`, a frozen copy of the base tree: 15 of 15, 258).
The a4 tree had moved two Lasius runs (sg #1, pp #1: 260 workers in sum): a4 with fix 5 reverted kept both new hashes,
the a1-a3 trees kept the base ones, and a5 (a4 without the 3D aim on the inside seek) is back to base. Those two worlds
have rival *Lasius flavus* nests with sideways openings (dir.y 0.18 / 0.23) that walkers approach; the dropped line was
what changed their walk.

## Species-specific play (evidence)
- Nesting in wood: every one of the 15 final nests has substrate wood-decayed, founded by the wood template (a cell
  chewed into a log's flank).
- Frass: a frass pile (mound of material frass) outside on all 15 runs at winter, 0.1-9.1 pile units, 1-74 BU3
  (`woodEvidence.ts` on a4's winter snapshots); but 8-42 frass items still lie in the nest at winter (below).
- Moisture: parent-site wood mc 20-31 % at winter; the wood brood rule ran (one larva:humidity death in the final runs).
- Castes: minors only in year one, as GDD 07 §5.2.2 (media and majors from colony year 3, N >= 60).
- **Satellites: none, and none can form in year one** (GDD 07 §6.2.5: 150 workers; y1 target 6-12). Only the module's
  unit tests (`wood/satellite.test.ts`, `shuttle.test.ts`) cover them; no run shows one.

## Pictures looked at (browser, `tests/e2e/species-carpenter.mjs`, seed 1, `test-output/carp/e2e`, exit 0)
- `02-gallery-castes-possessed.png` (the possession picture): inside the wood gallery, growth-ring walls in orange-brown;
  a major with a large head and a small minor are clearly apart by size; the possessed minor and a media overlap in the
  centre and are hard to separate. Castes told apart: yes for minor vs major, weakly for the media (cheat-spawned).
- `04-frass-pile.png`: a dark heap with pale pellets at the foot of the log, in a storm. Readable.
- `01-log-opening.png`: too dark and blurred; the opening cannot be seen. `03-cell-cutaway.png`: a brown plane with
  dots and a pale band; not readable as a cell. Both weak.

## Still wrong, most serious first
1. **Carbohydrate before winter now fails the archetypes that matter** (we #1 0.62, we #2 0.98, sg #1 0.87, cpv #1 0.43,
   cpv #2 0.76 of R27). The brood the design asks for costs carbohydrate the nocturnal colony does not gather in its
   short window; larvae digest more C than their pupation cost without pupating; crop and larval-gut C (about 1.2 C on
   we #1) is not counted. Next: trace the larval C burn (`digest`, P-deficit branch) and the lapse's treatment of crops
   and guts; then, if no defect explains it, one Camponotus rule arm (integrator's call).
2. **Lost and crushed workers**: sg #3 (8 -> 6, 2 lost) and sg #1 (13 -> 9, 4 crushed by rain / people) fail on workers;
   8 lost over the 15 final runs (base 16 lost + 15 drowned).
3. **Rival nest 12191 on playground-park #1**: its royal chamber has no path to its entrance for the whole run
   (134 `nest-chambers-reach-exit`). Not the player's colony; rival nest construction not traced.
4. **Residual stalls**: cpv #3 (4), pp #3 (2).
5. **Founding check vs the 16-egg clutch**: seeds 1-2 hand over 11-14 first workers against "6-11" (see above).
6. **Frass left in the nest**: 8-42 frass items at winter (the spoil health check fails); why the haulers leave the unplug
   pellets unclaimed for the 1200 s tamp age is not traced.
7. Latent shared defects with no trigger left in these runs: `nest/flood/dryPlace.ts outsidePoint` drops evacuated brood
   at terrain height below a raised opening; the exit field (`nest/nav/graph.ts:127`) marks a sample passable with no
   clearance test.
8. Satellites never appear (150 workers needed); pictures 01 and 03 of the carpenter e2e are unreadable.
9. Fixes 4-6 also change Messor and Atta (their winter rate by caste; tamp passage for castes present; side openings):
   not measured here.

## Files changed
- `src/sim/species/modules/wood/chamberRh.ts` (new), `noPooledRain.ts` (new), `index.ts`; tests `chamberRh.test.ts`,
  `noPooledRain.test.ts`, `homeSideEntrance.test.ts` (new)
- `src/sim/balance/species-carpenter.ts` (WOOD_RH_* constants)
- `src/sim/nest/flood/inflow.ts` (hook `nestWaterRule`)
- `src/sim/ants/actions/defs/dig.ts`; `src/sim/ants/actions/dig.test.ts` (one case added)
- `src/sim/colony/overwinter/model.ts`, `begin.ts`, `storesNeed.ts`, `system.ts`; `workerC.test.ts` (new)
- `src/sim/nest/tamp.ts`; `src/sim/nest/tampPassageCastes.test.ts` (new)
- `src/sim/locomotion/trip.ts`
- `tools/sim/lifeHealth.ts`, `tools/sim/lifeMetrics.ts`
- `docs/design/tasks/progress/species-carpenter-viability-impl.md`, this report

Checks: typecheck clean (tsc covers src, tests and tools/sim, the new test files included). Vitest folder by folder: wood 13/13 files, colony/overwinter, ants/actions, locomotion (30
files) and colony/founding green; nest (2 reds) and species (3 reds) carry only pre-existing failures, each confirmed
red on the frozen base tree: `nest/escapeDig.test.ts`, `nest/flood/readersCost.verify.test.ts`,
`species/modules/granary/{rhythm,scenario}.test.ts`, `species/modules/fungus/loop.test.ts`. `available` not touched.
