// The tamp passage rule sizes the passage it keeps open from the worker castes the colony has, not every caste of the
// species (task species-carpenter-viability): a year-one Camponotus colony (minors only; media and majors unlock in
// colony year 3, GDD 07 §5.2.2) sized its 2.5 BU founding tunnel for a 1.5 BU major, whose eroded core hardly exists
// there, so the rule fell back to plain connectivity and tamped unplug pellets closed the tunnel to a sheet under its
// ceiling (suburban-garden #1: workers stalled in the pocket left, 32 walker-stall violations).

import { describe, expect, it } from 'vitest';
import { makeTestSim } from '@/sim/testing/testWorld';
import { spawnAnt } from '@/sim/entities';
import { tampPassageSamples } from './tamp';

function colonySim(species: 'camponotus-pennsylvanicus' | 'lasius-niger') {
  const sim = makeTestSim({ species, systems: [] });
  const col = sim.state.colonies[0];
  const nest = sim.stores.nests.get(col.nestIds[0])!;
  return { sim, col, nest };
}

describe('tamp passage width follows the castes present (species-carpenter-viability)', () => {
  it('a Camponotus colony of minors keeps the standard worker\'s passage (as Lasius)', () => {
    const ln = colonySim('lasius-niger');
    const cp = colonySim('camponotus-pennsylvanicus');
    for (let i = 0; i < 5; i++) spawnAnt(cp.sim, { colony: cp.col.id, caste: 'minor', pos: { x: 100 + i, y: 0, z: 100 }, ageGd: 1 });
    for (let i = 0; i < 5; i++) spawnAnt(ln.sim, { colony: ln.col.id, caste: 'worker', pos: { x: 100 + i, y: 0, z: 100 }, ageGd: 1 });
    expect(tampPassageSamples(cp.sim, cp.nest)).toBe(tampPassageSamples(ln.sim, ln.nest));
  });

  it('once a major lives in the colony the passage is sized for her', () => {
    const cp = colonySim('camponotus-pennsylvanicus');
    spawnAnt(cp.sim, { colony: cp.col.id, caste: 'minor', pos: { x: 100, y: 0, z: 100 }, ageGd: 1 });
    const minorsOnly = tampPassageSamples(cp.sim, cp.nest);
    spawnAnt(cp.sim, { colony: cp.col.id, caste: 'major', pos: { x: 101, y: 0, z: 100 }, ageGd: 1 });
    expect(tampPassageSamples(cp.sim, cp.nest)).toBeGreaterThan(minorsOnly);
  });
});
