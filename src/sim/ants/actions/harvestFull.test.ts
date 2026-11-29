// early-growth item 7 (controls.mjs finding "after a tapped drink harvest-liquid keeps running with a full crop"):
// the script reads the action 60 ticks after the tap, with the crop at 0.27 of 1 (controls.log), not full; the drink
// runs "until full" by design (GDD 01 §7.3 table, DRINK_FULL_S 20). This guards the part that would be a defect: the
// drink ends once the crop is full, even while the ant's metabolism draws a little C from the crop as it drinks.
import { afterEach, describe, expect, it } from 'vitest';
import { ports } from './ports';
import { ahead, makeAntSim, source, step, worker } from './testkit';

const saved = { ...ports };
afterEach(() => { Object.assign(ports, saved); });

describe('harvest-liquid with the real ecology port', () => {
  it('ends when the crop is full although metabolism draws on the crop meanwhile', () => {
    const sim = makeAntSim();
    ports.speedMult = () => 1;
    const w = worker(sim, 50, 50);
    const s = source(sim, ahead(sim, w, 0.8), 'sugar', 50, { variant: 'sugary-spill', units: 50, capacity: 50 });
    sim.enqueue({ type: 'possess', antId: w.id });
    sim.enqueue({ type: 'action', actionId: 'harvest-liquid', target: { kind: 'source', id: s.id, pos: s.pos }, phase: 'start' });
    let ended = -1;
    for (let t = 0; t < 600 && ended < 0; t++) {
      step(sim, 1);
      w.cropC = Math.max(0, w.cropC - 1e-5); // the ant's own metabolism, as colony physiology draws it from the crop
      if (!w.action) ended = t;
    }
    expect(ended).toBeGreaterThan(0);
    expect(w.cropC + w.cropP).toBeGreaterThan(0.98 * w.cropCap);
  });
});
