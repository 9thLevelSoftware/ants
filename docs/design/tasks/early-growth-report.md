# early-growth report

Task spec: `docs/design/tasks/early-growth.md`. Progress log: `docs/design/tasks/progress/early-growth-impl.md`.
Evidence: `test-output/early-growth/` (git-ignored). Two engineers: the first from Nov 27 10:14 UTC to the weekly
usage limit at about 11:10 UTC (headless probe, first findings, and, after its last progress entry, the queen fix and
items 4-5, committed by the integrator as a snapshot); the second from Nov 29 15:50 UTC (this report). All times UTC.

## Summary

Two defects of execution stopped the player's colony from growing in the 8x days of beats 21-22; no rule or balance
value was changed.

1. **The queen stopped laying after the player released her** (beat 17 possesses her, beat 19 releases her). The
   release table (GDD 01 §3.5 rule 3) gives an established queen the task `rest`, and `restBehaviour` ran the
   worker rest / idle loop for her: she never laid again. All three seeds possess and release the queen, so all three
   lost every egg of days 2-3. Fix: `src/sim/ants/behaviours/nest/idle.ts` (a queen with `rest` runs `queen.ts`, as
   with `idle`). Test `src/sim/ants/behaviours/nest/queenRelease.test.ts` (red without: 0 eggs in half a day against
   at least 7).
2. **Brood put down on the floor of the player's hand-dug cell read as outside every chamber.** The cell's floor sags
   2-9 mm below the royal chamber's fitted ellipsoid (seed 1: record centre y -10 mm, ry 1.3 BU; walker floor -16 to
   -21 mm). Eggs that nurses and queen carers put down there got `chamberId -1`, so the `exposure` hazard (1 / gd)
   applied (3 eggs dead in a day on seed 1) and the sorters picked them up and put them down again every ~100 ticks
   (91 loose put-downs in 2 game days). The sweep's colonies dig their chambers from ellipsoid plans, so their floors
   lie inside the records: this was one of the things "in the player's game" that differed. Fix:
   `src/sim/nest/chambers/registry.ts` (`floorGapBelow`, `pointScore`: findChamberAt counts the open floor at most
   `CHAMBER_FLOOR_BELOW_BU` = 3 BU under a chamber's footprint, joined to it by an open column; constant in
   `src/sim/balance/nest.ts`). Test `src/sim/nest/chambers/floorBelow.test.ts` (red without).

With both fixes the growth check passes on seeds 1, 2 and 3 resumed from the hand-over saves (assertion unchanged)
and on the uninterrupted title-to-25 run of seed 1: TBD. The 15-run check: TBD.

What is still wrong (not defects; named, not changed): after the hand-over the colony is protein-short. The 24-egg
clutch's brood needs 11-12 loads P to raise and the stores hold 2-9, so the R4 / R32b laying gate (GDD 02 §3.3 as
amended: laying protein is released only while store plus 1.5 gd of intake covers the brood's need) withholds the
queen's laying protein most of day 2-3; on day 3 the larvae eat the store down (P 6-9 -> 1.5-2.1 on every seed) and
the HUD shows "Protein stores low" / "Brood growth has stalled: protein". The brood grows on day 2 and falls back a
little on day 3 on all three seeds; workers stay flat (no pupa ecloses within the two days).

TBD (sections below)
