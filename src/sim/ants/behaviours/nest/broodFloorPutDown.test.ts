// early-growth fix 2 through the real ports: brood a carrier puts down on a room's floor where it sags below the
// chamber record rests in that chamber (placeBrood -> findRestingChamber), and the chamber's occupancy counts it by the
// same rule (updateOccupancy). Review finding: with placeBrood back on findChamberAt every test stayed green (the
// actions testkit's fake answers both lookups alike), and occupancy counted brood on the sagging floor in no chamber
// while hazards and the nursery board counted it in the room.
import { describe, expect, it } from 'vitest';
import { releaseCarried, takeBrood } from '@/sim/ants/actions/carry';
import { OPEN_MIN } from '@/sim/nest/carve/keys';
import { updateOccupancy } from '@/sim/nest/chambers/upkeep';
import { makeNestColony } from './testkit';

function setup() {
  const k = makeNestColony({ workers: 1, seed: 4, brood: [{ stage: 'egg', n: 1, chamber: 'nursery' }] });
  const { sim, nursery, nest } = k;
  const bu = sim.world.bu, v = sim.carve.voxel;
  // a shallow pit in the nursery floor, off centre, as a hand-dug floor leaves it (as floorBelow.test.ts)
  const px = nursery.center.x + 0.5 * nursery.radii.x, pz = nursery.center.z;
  const bottom = nursery.center.y - nursery.radii.y * Math.sqrt(1 - 0.25);
  sim.kernel.carveEllipsoid({ x: px, y: bottom - 0.5 * bu, z: pz }, { x: 1.5 * bu, y: 1.2 * bu, z: 1.5 * bu }, { force: true });
  let y = bottom;
  while (sim.carve.sampleAt(Math.round(px / v), Math.round(y / v), Math.round(pz / v)) >= OPEN_MIN) y -= v;
  const at = { x: px, y: y + 0.75 * v, z: pz };
  const worker = sim.stores.ants.list.find((a) => a.alive && a.caste === 'worker')!;
  const egg = sim.stores.brood.list.find((b) => b.alive && b.stage === 'egg')!;
  return { sim, nest, nursery, worker, egg, at, bu, bottom };
}

describe('brood put down on a sagging room floor (early-growth fix 2, real ports)', () => {
  it('rests in the room: chamberId is the nursery, not -1 (no exposure hazard)', () => {
    const { sim, nursery, worker, egg, at, bu, bottom } = setup();
    expect(bottom - at.y).toBeGreaterThan(0.6 * bu); // below the padded record
    takeBrood(sim, worker, egg);
    releaseCarried(sim, worker, at);
    expect(egg.carriedBy).toBe(-1);
    expect(egg.chamberId).toBe(nursery.id);
  });

  it("is counted in the room's occupancy by the same rule", () => {
    const { sim, nest, nursery, worker, egg, at } = setup();
    takeBrood(sim, worker, egg);
    releaseCarried(sim, worker, at);
    for (const b of sim.stores.brood.list) if (b !== egg && b.alive) b.alive = false; // only the egg on the pit floor
    updateOccupancy(sim, nest);
    expect(nursery.occupancy.brood).toBeGreaterThan(0);
  });
});
