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

  // Review of the close (decision): the mouth of a passage that leaves the room downward at a slope is part of the room
  // within CHAMBER_FLOOR_BELOW_BU (2 BU) under the record and inside its footprint - brood put down there rests in the
  // room, as on a sagging floor; deeper down the same passage it does not.
  it('the mouth of a sloped passage leaving the room floor rests in the room near the record, not further down', () => {
    const { sim, nursery, bu, px, pz } = sagged();
    const v = sim.carve.voxel;
    // a passage 0.8 BU wide leaving the pit and stepping down under the room toward its middle (inside the footprint)
    for (let s = 0; s <= 10; s++) sim.kernel.carveEllipsoid({ x: px - 1.0 * bu - s * 0.4 * bu, y: nursery.center.y - nursery.radii.y - 0.8 * bu - s * 0.4 * bu, z: pz }, { x: 0.8 * bu, y: 0.8 * bu, z: 0.8 * bu }, { force: true });
    const recordBottom = (x: number) => { const fx = (x - nursery.center.x) / nursery.radii.x; return nursery.center.y - nursery.radii.y * Math.sqrt(Math.max(0, 1 - fx * fx)); };
    const open = (x: number, y: number) => sim.carve.sampleAt(Math.round(x / v), Math.round(y / v), Math.round(pz / v)) >= OPEN_MIN;
    // down from the record's bottom: through any soil above the passage, then through open space to its floor
    const floorAt = (x: number) => { let y = recordBottom(x), n = 0; while (!open(x, y) && n++ < 20) y -= v; while (open(x, y)) y -= v; return y + 0.75 * v; };
    let near = null as null | { x: number; y: number; z: number }, deep = null as null | { x: number; y: number; z: number };
    for (let x = px - 1.0 * bu; x > px - 6 * bu; x -= 0.25 * bu) {
      const p = { x, y: floorAt(x), z: pz }, gap = recordBottom(x) - p.y;
      if (!near && gap > 0.8 * bu && gap < 1.8 * bu && !findChamberAtImpl(sim, p)) near = p;
      if (!deep && gap > 2.6 * bu) deep = p;
    }
    expect(near, 'a passage-floor point 0.8-1.8 BU under the record').not.toBeNull();
    expect(findRestingChamberImpl(sim, near!)?.id).toBe(nursery.id);
    expect(deep, 'a passage-floor point over 2.6 BU under the record').not.toBeNull();
    expect(findRestingChamberImpl(sim, deep!)?.id).not.toBe(nursery.id);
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
