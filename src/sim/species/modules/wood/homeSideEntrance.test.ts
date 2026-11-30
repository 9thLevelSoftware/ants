// The homeward approach to the side opening of a log nest (task species-carpenter-viability): it aimed horizontally
// at a point 1 BU inside the mouth, which pushed a walker standing in the undercut below the opening into the log's
// underside; foragers waited there for thousands of ticks (car-park-verge #1: 3-7 died 'lost'). A walker on the
// surface below a side opening now seeks the face outside the mouth, aiming in 3D (locomotion/trip.ts planLeg).

import { describe, expect, it } from 'vitest';
import { locomotionSystem, navToTarget, placeOnSurface } from '@/sim/locomotion';
import { FOUNDING_TEMPLATE } from '@/sim/balance/nest';
import { cellSiteIn, chewCell } from './woodCell';
import { primOf, woodOf } from './woodState';
import { BU, LOG_CENTRE, LOG_ID, worker, woodSim } from './testkit';
import { registerNestTargets } from '@/sim/services';
import type { Chamber } from '@/sim/types';
import './index';

const T = FOUNDING_TEMPLATE['camponotus-pennsylvanicus'];
const CELL = { tunnelD: T.shaftD, tunnelLen: T.shaftDepth, w: T.cell.w, h: T.cell.h, l: T.cell.l };

describe('home through a side opening in a log (species-carpenter-viability)', () => {
  it('a minor on the ground under the opening climbs to the face outside the mouth, aiming in 3D', () => {
    const sim = woodSim({ systems: [locomotionSystem] });
    const nest = sim.stores.nests.get(sim.state.colonies[0].nestIds[0])!;
    const wood = woodOf(sim, LOG_ID)!;
    const from = { x: LOG_CENTRE.x, y: 0, z: LOG_CENTRE.z - 30 * BU };
    const site = cellSiteIn(sim, primOf(sim, LOG_ID)!, wood, from, CELL)!;
    expect(site).not.toBeNull();
    const { entrance, tp } = chewCell(sim, nest, wood, site.entry, site.out, CELL);
    const ch = {
      id: sim.state.nextId++, type: 'royal', designatedBy: 'auto', center: { ...tp.c }, radii: { x: 2 * BU, y: 1.25 * BU, z: 2 * BU },
      volume: 20, floorArea: 12, depthBu: 2, depthMm: 2 * BU, roofMin: 1, covered: true, seedVoxel: 0, voxelCount: 1,
      capacity: { adults: 10, brood: 10, food: 0, other: 0 }, occupancy: { adults: 0, brood: 0, food: 0, other: 0 }, temp: 20,
      humidity: 0.7, wetUntilTick: -1, flooded: 0, floodRisk: 0, flags: 0, createdTick: 0,
    } as unknown as Chamber;
    nest.chambers.push(ch);
    nest.founding = null;
    nest.substrate = 'wood-decayed';
    registerNestTargets(sim.nestNav, nest, sim.world.bu);
    expect(Math.abs(entrance.dir.y)).toBeLessThan(0.7);
    // on the ground right under the mouth, in the undercut of the log
    const below = { x: entrance.pos.x + entrance.dir.x * 0.5 * BU, y: 0, z: entrance.pos.z + entrance.dir.z * 0.5 * BU };
    const a = worker(sim, 'minor', below);
    placeOnSurface(sim, a, below);
    expect(a.pos.y).toBeLessThan(entrance.pos.y - 2 * BU);
    navToTarget(sim, a, { kind: 'chamber', id: ch.id, pos: { ...ch.center } }, BU);
    sim.tick();
    const s = a.nav.loco as unknown as { seekTarget: { x: number; y: number; z: number }; seekDown: number };
    expect(a.nav.mode).toBe('seek');
    expect(s.seekDown).toBe(1);
    const out = (s.seekTarget.x - entrance.pos.x) * entrance.dir.x + (s.seekTarget.z - entrance.pos.z) * entrance.dir.z;
    expect(out).toBeGreaterThan(0); // outside the mouth, not inside the wood
    expect(s.seekTarget.y).toBeCloseTo(entrance.pos.y, 6);
  });
});
