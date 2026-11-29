// Independent review of colony-life round 12 (D32, direction 26 item 4b): while brood lies among waste the haul cap is
// 0.4 x workers and idle nurses carry waste out. The round's own burst test (hygiene26.test.ts, 8 meconium items)
// clears in 600 ticks on the round's base tree (c2ed6cb) exactly as on the round's tree, so it does not show the fix.
// Measured (review probe, 10 workers, brood in the royal chamber): 16 items fall to the tolerance in 1050-1100 ticks
// on the round's tree and in 1450-2150 on the base. This test pins the round's gain: 16 items, two seeds, at most
// 1250 ticks. (Fails on the base tree, passes on the round's.)
// Restated by Integrator ruling 1 (early-growth, Nov 29): seeds 5-8, mean <= 1250 and each seed <= 1400 (base tree 1450-2150).
// Measured with the brood floor fix (findRestingChamber): seed 5 1300, 6 1100, 7 1100, 8 1000 (mean 1125).
// Red with round 12's rule off (HAUL_BROOD_MAX_FRAC 0.2 and no nurse waste carrying): 1500, 6000, 2250, 2550.
import { describe, expect, it } from 'vitest';
import { BROOD_HAZARD, WASTE_BULK } from '@/sim/balance';
import { spawnItem } from '@/sim/entities';
import { TICKS_PER_DAY } from '@/sim/time';
import { makeNestColony, run, type NestColony } from './testkit';

function wasteIn(k: NestColony): number {
  return k.sim.stores.items.list.filter((it) => it.alive && it.kind === 'waste' && it.chamberId === k.royal.id && it.carrierIds.length === 0).length;
}

function clearTicks(n: number, seed: number): number {
  const k = makeNestColony({
    // stores the pile does not spoil within the scenario (direction 30b item 4): at 100 / 100 the pile spoils, and since
    // round 15 its spoiled-food items lie on the floor where haulers reach them (wasteFall.ts chamberFloorUnder), so the
    // haulers worked on them instead of the burst this test measures
    workers: 10, seed, stores: { c: 8, p: 4 },
    brood: [{ stage: 'egg', n: 3, chamber: 'royal' }, { stage: 'pupa', n: 4, chamber: 'royal', progress: 0.2 }],
  });
  const { sim } = k;
  run(sim, 200);
  const ch = k.royal, col = sim.state.colonies[0];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI;
    spawnItem(sim, {
      kind: 'waste',
      pos: { x: ch.center.x + Math.cos(a) * 0.4 * ch.radii.x, y: ch.center.y - 0.8 * ch.radii.y, z: ch.center.z + Math.sin(a) * 0.4 * ch.radii.z },
      init: { wasteKind: 'meconium', bulk: WASTE_BULK.meconium, nestId: k.nest.id, chamberId: ch.id, inNest: true, colony: col.id },
    });
  }
  let t = 0;
  for (; t < TICKS_PER_DAY && wasteIn(k) > BROOD_HAZARD.wasteTolerance; t += 50) run(sim, 50);
  return t;
}

describe('round 12 review: a pupation burst of 16 meconium items in the brood chamber', () => {
  it('falls to the hygiene tolerance within 1250 ticks on average and 1400 at most (seeds 5-8)', () => {
    const ticks = [5, 6, 7, 8].map((seed) => {
      const t = clearTicks(16, seed);
      expect(t, `seed ${seed}`).toBeLessThanOrEqual(1400);
      return t;
    });
    expect(ticks.reduce((s, t) => s + t, 0) / ticks.length, 'mean').toBeLessThanOrEqual(1250);
  }, 1_200_000);
});
