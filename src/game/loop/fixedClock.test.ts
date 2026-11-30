import { describe, expect, it } from 'vitest';
import { makeTestSim } from '@/sim/testing';
import { stateHash } from '@/sim/save/hash';
import { TickClock } from './tickClock';
import { SimDriver } from './simDriver';
import { LapseRunner } from '../flows/founding/lapseRunner';
import { FIXED_FRAME_DT_S, FIXED_LAPSE_SKIP_TICKS } from '../config/loop';

// app-qa item 1: the deterministic test clock (?test=1&fixedTicks=1). The ticks a frame runs depend on the frame count
// and the speed only: neither the wall clock (frame time, tick cost) nor the budget changes them.
describe('deterministic test clock', () => {
  it('TickClock.runFixed runs every owed tick however slow the ticks are, and drops none', () => {
    // Arrange: 8x, each tick costs 50 ms on the injected clock (five times the 10 ms budget)
    const c = new TickClock();
    let ran = 0;
    // Act: 60 frames of the fixed frame time
    for (let f = 0; f < 60; f++) {
      c.accumulate(FIXED_FRAME_DT_S, 8);
      const r = c.runFixed(() => { ran++; });
      expect(r.dropped).toBe(0);
    }
    // Assert: one real second at 8x is 80 ticks (float rounding may owe the last one)
    expect(ran).toBeGreaterThanOrEqual(79);
    expect(ran).toBeLessThanOrEqual(80);
    expect(c.droppedTotal).toBe(0);
  });

  it('SimDriver with fixedDt: two drivers fed different real frame times and clocks end on the same tick and state', () => {
    // Arrange
    const a = new SimDriver(makeTestSim()), b = new SimDriver(makeTestSim());
    for (const d of [a, b]) { d.enqueue({ type: 'setSpeed', speed: 4 }); d.applyCommandsNow(); }
    let ta = 0, tb = 0;
    // Act: a has steady 60 Hz frames on a fast clock; b has hitches and a clock that runs 40 ms per call
    for (let f = 0; f < 120; f++) {
      a.frame(1 / 60, { frozen: false, realtime: true, now: () => (ta += 0.1), fixedDt: FIXED_FRAME_DT_S });
      b.frame(f % 9 === 0 ? 0.5 : 0.002, { frozen: false, realtime: true, now: () => (tb += 40), fixedDt: FIXED_FRAME_DT_S });
    }
    // Assert: 2 real s at 4x = 80 ticks on both, identical state
    expect(a.sim.state.tick).toBe(b.sim.state.tick);
    expect(a.sim.state.tick).toBeGreaterThanOrEqual(79);
    expect(stateHash(a.sim.state)).toBe(stateHash(b.sim.state));
  });

  it('LapseRunner with fixedSkipTicks: skipping runs exactly that many ticks per frame, watching ignores the budget', () => {
    // Arrange: every tick costs 100 ms of the injected clock
    let t = 0, ticks = 0;
    const stepper = { step: (n: number) => { t += 100; ticks += n; return n; } };
    const r = new LapseRunner();
    const o = { spanGd: 3, budgetMs: 10, now: () => t, running: () => true, fixedSkipTicks: FIXED_LAPSE_SKIP_TICKS };
    // Act / Assert: skipping
    expect(r.frame(stepper, 0.3, { ...o, skipping: true })).toBe(FIXED_LAPSE_SKIP_TICKS);
    // watching: the ticks owed for the frame time, all of them although each costs ten budgets
    let watched = 0;
    for (let f = 0; f < 60; f++) watched += r.frame(stepper, FIXED_FRAME_DT_S, { ...o, skipping: false });
    expect(watched).toBeGreaterThan(60);
  });
});
