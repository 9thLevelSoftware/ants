// early-growth: brood put down on a room's floor where the floor sags below the chamber's fitted ellipsoid rests in
// that chamber (findRestingChamber). Seed 1's hand-dug founding cell: eggs put down on its floor 2-9 mm under the
// record read as outside every chamber, died of exposure (1 / gd) and were picked up and put down again all day.
// findChamberAt (the ellipsoid lookup the rest of the game uses) is unchanged.
import { describe, expect, it } from 'vitest';
import { makeNestColony } from '@/sim/ants/behaviours/nest/testkit';
import { OPEN_MIN } from '../carve/keys';
import { findChamberAtImpl, findRestingChamberImpl } from './registry';

function sagged() {
  const k = makeNestColony({ workers: 0, seed: 4 });
  const { sim, nursery } = k;
  const bu = sim.world.bu, v = sim.carve.voxel;
  // a shallow pit in the nursery floor, off centre (half the radius out), as a hand-dug floor leaves it
  const px = nursery.center.x + 0.5 * nursery.radii.x, pz = nursery.center.z;
  const bottom = nursery.center.y - nursery.radii.y * Math.sqrt(1 - 0.25);
  sim.kernel.carveEllipsoid({ x: px, y: bottom - 0.5 * bu, z: pz }, { x: 1.5 * bu, y: 1.2 * bu, z: 1.5 * bu }, { force: true });
  // the pit's floor under (px, pz): the first closed sample going down
  let y = bottom;
  while (sim.carve.sampleAt(Math.round(px / v), Math.round(y / v), Math.round(pz / v)) >= OPEN_MIN) y -= v;
  return { sim, nursery, bu, v, px, pz, bottom, floorY: y + 0.75 * v };
}

describe('findRestingChamber on a floor below the chamber record', () => {
  it('a point on the pit floor under the nursery rests in the nursery; findChamberAt still says outside', () => {
    const { sim, nursery, bu, px, pz, floorY, bottom } = sagged();
    const p = { x: px, y: floorY, z: pz };
    expect(bottom - floorY).toBeGreaterThan(0.6 * bu); // really below the padded record
    expect(findChamberAtImpl(sim, p)?.id).not.toBe(nursery.id);
    expect(findRestingChamberImpl(sim, p)?.id).toBe(nursery.id);
  });

  it('not through soil, not in a passage going on down, not outside the footprint', () => {
    const { sim, nursery, bu, px, pz, bottom } = sagged();
    // beside the pit: solid soil between the point and the floor
    expect(findRestingChamberImpl(sim, { x: nursery.center.x - 0.5 * nursery.radii.x, y: bottom - 1.5 * bu, z: pz })?.id).not.toBe(nursery.id);
    // a shaft going on down from the pit: open under the point
    sim.kernel.carveEllipsoid({ x: px, y: bottom - 5 * bu, z: pz }, { x: 0.8 * bu, y: 4 * bu, z: 0.8 * bu }, { force: true });
    expect(findRestingChamberImpl(sim, { x: px, y: bottom - 1.5 * bu, z: pz })?.id).not.toBe(nursery.id);
    // outside the footprint
    expect(findRestingChamberImpl(sim, { x: nursery.center.x + nursery.radii.x + 2 * bu, y: bottom - 1 * bu, z: pz })?.id).not.toBe(nursery.id);
  });
});
