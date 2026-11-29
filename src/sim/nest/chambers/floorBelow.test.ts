// early-growth: a point on a room's floor where the floor sags below the chamber's fitted ellipsoid counts as in
// the chamber (findChamberAt). Seed 1's hand-dug founding cell: eggs put down on its floor 2-9 mm under the record
// read as outside every chamber, died of exposure (1 / gd) and were picked up and put down again all day.
import { describe, expect, it } from 'vitest';
import { makeNestColony } from '@/sim/ants/behaviours/nest/testkit';
import { CHAMBER_FLOOR_BELOW_BU } from '@/sim/balance/nest';
import { findChamberAtImpl } from './registry';

function sagged() {
  const k = makeNestColony({ workers: 0, seed: 4 });
  const { sim, nursery } = k;
  const bu = sim.world.bu;
  // a shallow pit in the nursery floor, off centre (half the radius out), as a hand-dug floor leaves it
  const px = nursery.center.x + 0.5 * nursery.radii.x, pz = nursery.center.z;
  const bottom = nursery.center.y - nursery.radii.y * Math.sqrt(1 - 0.25);
  sim.kernel.carveEllipsoid({ x: px, y: bottom - 1 * bu, z: pz }, { x: 1.5 * bu, y: 1.8 * bu, z: 1.5 * bu }, { force: true });
  return { sim, nursery, bu, px, pz, bottom };
}

describe('findChamberAt on a floor below the chamber record', () => {
  it('a point in the open pit under the nursery floor is in the nursery', () => {
    const { sim, nursery, bu, px, pz, bottom } = sagged();
    const pad = 0.5 * bu;
    const p = { x: px, y: bottom - pad - 2 * bu, z: pz };
    expect(findChamberAtImpl(sim, p)?.id).toBe(nursery.id);
  });

  it('not through soil, not farther down than the limit, not outside the footprint', () => {
    const { sim, nursery, bu, px, pz, bottom } = sagged();
    // beside the pit: solid soil between the point and the floor
    expect(findChamberAtImpl(sim, { x: nursery.center.x - 0.5 * nursery.radii.x, y: bottom - 2.5 * bu, z: pz })?.id).not.toBe(nursery.id);
    // deeper than the limit (even if it were open)
    expect(findChamberAtImpl(sim, { x: px, y: bottom - (CHAMBER_FLOOR_BELOW_BU + 1.5) * bu, z: pz })?.id).not.toBe(nursery.id);
    // outside the footprint
    expect(findChamberAtImpl(sim, { x: nursery.center.x + nursery.radii.x + 2 * bu, y: bottom - 1 * bu, z: pz })?.id).not.toBe(nursery.id);
  });
});
