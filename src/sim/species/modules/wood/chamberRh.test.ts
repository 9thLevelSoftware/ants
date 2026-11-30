// Chamber humidity of a wood nest (GDD 03 §9.2, "Wood (T3): RH = 0.5 + 0.5 smoothstep(0.08, 0.20, wood moisture)"):
// the brood humidity hazard (GDD 02 §2.5) reads the chamber's RH through the colony seam (envAdapter.chamberRh); a
// chamber carved in wood takes its RH from the wood it lies in, not from the open air (task
// species-carpenter-viability: eggs in a 27 % log died of "humidity" on dry-air days).

import { describe, expect, it } from 'vitest';
import type { Chamber, Sim } from '@/sim/types';
import { chamberRh } from '@/sim/colony/envAdapter';
import { relHumidity } from '@/sim/environment/temperature';
import { makeTestSim } from '@/sim/testing/testWorld';
import { setWood } from './moisture';
import { woodOf } from './woodState';
import { carveLogChamber, LOG_ID, testLog, woodSim } from './testkit';
import './index';

/** Registers a chamber record at c in the player colony's nest (the shape the nest module would detect). */
function chamberAt(sim: Sim, c: { x: number; y: number; z: number }): Chamber {
  const nest = sim.stores.nests.get(sim.state.colonies[0].nestIds[0])!;
  const bu = sim.world.bu;
  const ch = {
    id: sim.state.nextId++, type: 'royal', designatedBy: 'auto', center: { ...c }, radii: { x: 4 * bu, y: 1.25 * bu, z: 2.5 * bu },
    volume: 50, floorArea: 30, depthBu: 2, depthMm: 2 * bu, roofMin: 1, covered: true, seedVoxel: 0, voxelCount: 1,
    capacity: { adults: 10, brood: 10, food: 0, other: 0 }, occupancy: { adults: 0, brood: 0, food: 0, other: 0 }, temp: 20,
    humidity: 0.7, wetUntilTick: -1, flooded: 0, floodRisk: 0, flags: 0, createdTick: 0,
  } as unknown as Chamber;
  nest.chambers.push(ch);
  return ch;
}

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

describe('wood chamber humidity (GDD 03 §9.2 wood row)', () => {
  it('a Camponotus chamber in a 27 % log is saturated (RH 1), whatever the air', () => {
    const sim = woodSim();
    setWood(woodOf(sim, LOG_ID)!, 27, 2);
    const ch = chamberAt(sim, carveLogChamber(sim));
    expect(relHumidity(sim)).toBeLessThan(0.9); // the open air the old rule returned
    expect(chamberRh(sim, ch.id, ch.center)).toBeCloseTo(1, 6);
  });

  it('follows the wood: 12 % gives 0.5 + 0.5 smoothstep(0.08, 0.20, 0.12); 6 % gives 0.5', () => {
    const sim = woodSim();
    const ch = chamberAt(sim, carveLogChamber(sim));
    setWood(woodOf(sim, LOG_ID)!, 12, 2);
    expect(chamberRh(sim, ch.id, ch.center)).toBeCloseTo(0.5 + 0.5 * smooth(0.08, 0.2, 0.12), 6);
    setWood(woodOf(sim, LOG_ID)!, 6, 2);
    expect(chamberRh(sim, ch.id, ch.center)).toBeCloseTo(0.5, 6);
  });

  it('a species without the wood module keeps the default rule, also in a log', () => {
    const sim = makeTestSim({ species: 'lasius-niger', prims: [testLog()], systems: [] });
    const ch = chamberAt(sim, carveLogChamber(sim));
    expect(chamberRh(sim, ch.id, ch.center)).toBeCloseTo(relHumidity(sim, ch.center), 9);
  });
});
