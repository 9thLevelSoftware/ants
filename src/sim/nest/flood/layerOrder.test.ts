// early-growth item 8: a partly filled last spill layer used to fill breadth-first from where the water entered it,
// so water from above showed straight diagonal edges. Inside each layer the samples now read as flooded lowest
// first, then by distance to the pool bottom; the cumulative volume, wall and drainage tables keep the flood's
// order, so no flood volume, level or drainage changes (checked against a build in the flood's order).
// Off by default since the early-growth close (`layerOrder: true` turns it on): it changes which samples are wet.
import { describe, expect, it } from 'vitest';
import { makeTestSim } from '@/sim/testing';
import { commandsSystem } from '@/sim/systems';
import { playerNest } from '../nestTestKit';
import { buildSpill, floodedCount, waterLevelMm, type SpillCache } from './spill';

function setup() {
  const sim = makeTestSim({ nest: 'small', systems: [commandsSystem] });
  const nest = playerNest(sim);
  const bu = sim.world.bu, royal = nest.chambers[2];
  // a wide flat room beside the royal chamber: its floor layer is a large partly filled layer as the water rises
  sim.kernel.carveEllipsoid({ x: royal.center.x + 10 * bu, y: royal.center.y, z: royal.center.z }, { x: 9 * bu, y: 3 * bu, z: 9 * bu }, { force: true });
  return { sim, nest };
}

/** Runs of equal level: [start, end) per layer. */
function layers(c: SpillCache): [number, number][] {
  const out: [number, number][] = [];
  for (let a = 0; a < c.level.length;) {
    let b = a;
    while (b < c.level.length && c.level[b] === c.level[a]) b++;
    out.push([a, b]);
    a = b;
  }
  return out;
}

const key = (c: SpillCache, s: number) => `${c.si[s]},${c.sj[s]},${c.sk[s]}`;

describe('spill layers: order inside a layer, volumes unchanged', () => {
  const { sim, nest } = setup();
  const now = buildSpill(sim, nest, { layerOrder: true });
  const flood = buildSpill(sim, nest, { layerOrder: false });

  // early-growth close: the in-layer order is off by default. Which samples of a partly filled layer read as flooded
  // decides which ants and brood stand in water, so the order moved the colony: on the five long runs to the second
  // winter it took workers at winter 2 from 98 to 91 and R34 >= 1.0 x from 4 of 5 to 3 of 5 (early-growth-report.md, C).
  it('the default build keeps the flood order inside each layer', () => {
    const def = buildSpill(sim, nest);
    expect(Array.from(def.si)).toEqual(Array.from(flood.si));
    expect(Array.from(def.sj)).toEqual(Array.from(flood.sj));
    expect(Array.from(def.sk)).toEqual(Array.from(flood.sk));
  });

  it('volume, wall, drainage and level tables are those of the flood order; each layer holds the same samples', () => {
    expect(Array.from(now.cumVol)).toEqual(Array.from(flood.cumVol));
    expect(Array.from(now.cumWall)).toEqual(Array.from(flood.cumWall));
    expect(Array.from(now.cumKA)).toEqual(Array.from(flood.cumKA));
    expect(Array.from(now.level)).toEqual(Array.from(flood.level));
    for (const [a, b] of layers(now)) {
      const x = new Set<string>(), y = new Set<string>();
      for (let s = a; s < b; s++) { x.add(key(now, s)); y.add(key(flood, s)); }
      expect(x).toEqual(y);
    }
    const total = now.cumVol[now.cumVol.length - 1];
    for (const f of [0.05, 0.2, 0.5, 0.8]) {
      expect(floodedCount(now, f * total)).toBe(floodedCount(flood, f * total));
      expect(waterLevelMm(now, f * total, sim.carve.voxel)).toBe(waterLevelMm(flood, f * total, sim.carve.voxel));
    }
    for (const c of nest.chambers) expect(now.chamberSamples.get(c.id)!.length).toBe(flood.chamberSamples.get(c.id)!.length);
  });

  it('inside every layer the lower samples come first, then the ones nearer the pool bottom', () => {
    const b0 = { i: flood.si[0], j: flood.sj[0], k: flood.sk[0] }; // the pool bottom: where the flood starts
    const d2 = (s: number) => (now.si[s] - b0.i) ** 2 + (now.sj[s] - b0.j) ** 2 + (now.sk[s] - b0.k) ** 2;
    let wide = 0;
    for (const [a, b] of layers(now)) {
      if (b - a > 50) wide++;
      for (let s = a + 1; s < b; s++) {
        expect(now.sj[s]).toBeGreaterThanOrEqual(now.sj[s - 1]);
        if (now.sj[s] === now.sj[s - 1]) expect(d2(s)).toBeGreaterThanOrEqual(d2(s - 1));
      }
    }
    expect(wide).toBeGreaterThan(0);
    // the index follows the new order
    for (let s = 0; s < now.si.length; s += 97) expect(now.index.get(now.si[s], now.sj[s], now.sk[s])).toBe(s);
  });
});
