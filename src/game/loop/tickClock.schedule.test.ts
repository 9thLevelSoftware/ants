import { describe, expect, it } from 'vitest';
import { TickClock } from './tickClock';

// app-qa item 1: the default (players') schedule of the tick accumulator, pinned against the code before the
// deterministic test clock was added. A fixed sequence of frame times, speeds and tick costs on an injected clock;
// every frame's ran / dropped / budgetHit / owed must stay exactly what it was.
function defaultSchedule(): string[] {
  const c = new TickClock();
  let t = 0;
  const now = () => t;
  const out: string[] = [];
  const dts = [1 / 60, 1 / 30, 0.25, 1 / 144, 0.05, 1 / 60, 0.1, 0.004];
  const speeds = [1, 2, 4, 8, 8, 4, 1, 8];
  const costs = [0.3, 1.1, 2.5, 6, 0.1, 4, 12, 0.7];
  for (let f = 0; f < 64; f++) {
    const dt = dts[f % dts.length], speed = speeds[(f >> 2) % speeds.length], cost = costs[(f * 3) % costs.length];
    c.accumulate(dt, speed);
    const r = c.run(() => { t += cost; }, f % 7 === 6 ? null : now);
    t += 16;
    out.push(`${r.ran}/${r.dropped}/${r.budgetHit ? 1 : 0}/${c.acc.toFixed(12)}`);
  }
  return out;
}

describe('TickClock default schedule (players\' builds)', () => {
  it('runs, drops and stops at the budget exactly as before the test clock', () => {
    expect(defaultSchedule().join(' ')).toMatchInlineSnapshot(`"0/0/0/0.166666666667 0/0/0/0.500000000000 1/0/0/0.500000000000 0/0/0/0.569444444444 1/0/0/0.569444444444 0/0/0/0.902777777778 2/0/0/0.902777777778 0/0/0/0.982777777778 1/0/0/0.649444444444 1/0/0/0.982777777778 1/0/1/3.982777777778 4/0/0/0.260555555556 4/0/0/0.260555555556 1/0/0/0.593888888889 4/0/1/4.593888888889 3/0/1/1.913888888889 3/0/0/0.247222222222 2/0/0/0.913888888889 1/0/1/7.913888888889 8/0/0/0.469444444444 2/0/0/0.469444444444 1/0/0/0.136111111111 4/0/0/0.136111111111 0/0/0/0.296111111111 0/0/0/0.462777777778 0/0/0/0.796111111111 1/0/0/0.796111111111 0/0/0/0.865555555556 4/0/0/0.865555555556 2/0/0/0.198888888889 4/0/1/4.198888888889 3/0/1/1.518888888889 1/0/0/0.685555555556 1/0/0/0.018888888889 1/0/0/0.018888888889 0/0/0/0.088333333333 1/0/0/0.088333333333 0/0/0/0.421666666667 2/0/0/0.421666666667 0/0/0/0.501666666667 1/0/0/0.168333333333 1/0/0/0.501666666667 1/0/1/3.501666666667 3/0/0/0.779444444444 4/0/0/0.779444444444 2/0/0/0.112777777778 4/0/1/4.112777777778 3/0/1/1.432777777778 2/0/0/0.766111111111 2/0/1/1.432777777778 1/0/1/8.432777777778 8/0/0/0.988333333333 2/0/0/0.988333333333 1/0/0/0.655000000000 4/0/0/0.655000000000 0/0/0/0.815000000000 0/0/0/0.981666666667 1/0/0/0.315000000000 1/0/0/0.315000000000 0/0/0/0.384444444444 4/0/0/0.384444444444 1/0/0/0.717777777778 4/0/0/4.717777777778 3/0/1/2.037777777778"`);
  });
});
