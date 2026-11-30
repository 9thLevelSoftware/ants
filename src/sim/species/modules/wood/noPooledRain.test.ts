// Rain does not pool in a wood nest (task species-carpenter-viability; GDD 07 §6.2.2 and §5.2.3): the wood module
// answers the flood model's nestWaterRule, so a nest a wood nester carved in wood takes no entrance inflow and no
// seepage. Rain reaches its brood through the wood's moisture (mcEq rain terms, §6.2.2), as the founding read-out
// already promised ("inside wood the cell is roofed and above the ground water": flood factor 1). Before the rule a
// drizzle into the side opening of a log cell stood 1.5 mm over its floor, the nurses evacuated the eggs to the
// foot of the log (no dry chamber) and they died of exposure; on kitchen-door #1 13 workers drowned in the cell.

import { describe, expect, it } from 'vitest';
import type { Entrance, Nest, Sim } from '@/sim/types';
import { makeTestSim } from '@/sim/testing/testWorld';
import { floodCheats } from '@/sim/nest/flood/cheats';
import { nestInflow, seepageOf } from '@/sim/nest/flood/inflow';
import { BU, carveLogChamber, LOG_CENTRE, testLog, woodSim } from './testkit';
import './index';

/** The player colony's nest made a wood nest with one open entrance on the side of the log, 8 BU above the ground. */
function logNest(sim: Sim): Nest {
  const nest = sim.stores.nests.get(sim.state.colonies[0].nestIds[0])!;
  carveLogChamber(sim);
  const e = {
    id: sim.state.nextId++, kind: 'dug', status: 'open', pos: { x: LOG_CENTRE.x, y: LOG_CENTRE.y, z: LOG_CENTRE.z - 10 * BU },
    dir: { x: 0, y: 0, z: -1 }, radius: 1.25 * BU, moundId: -1, rimTarget: 0, plugVoxelCount: 0, createdTick: 0,
    trafficIn: 0, trafficOut: 0, passSeen: false,
  } as unknown as Entrance;
  nest.entrances.push(e);
  nest.founding = null;
  nest.substrate = 'wood-decayed';
  nest.origin = { ...e.pos };
  return nest;
}

describe('no pooled rain in a wood nest (GDD 07 §6.2.2)', () => {
  it('a Camponotus nest in a log takes no inflow in a downpour', () => {
    const sim = woodSim();
    const nest = logNest(sim);
    floodCheats(sim.state).rainI = 0.7;
    expect(nestInflow(sim, nest)).toBe(0);
    expect(seepageOf(sim, nest)).toBe(0);
  });

  it('the same nest of a species without the wood module still takes rain (the rule is the module\'s)', () => {
    const sim = makeTestSim({ species: 'lasius-niger', prims: [testLog()], systems: [] });
    const nest = logNest(sim);
    floodCheats(sim.state).rainI = 0.7;
    expect(nestInflow(sim, nest)).toBeGreaterThan(0);
  });
});
