import { describe, expect, it } from 'vitest';
import { LapseRunner } from './lapseRunner';

// app-qa item 1: the default (players') time-lapse schedule, pinned against the code before the deterministic test
// clock: watching and skipping on an injected millisecond clock with varying tick costs and frame times.
function defaultSchedule(skipping: boolean): string {
  const r = new LapseRunner();
  let t = 0, tick = 0;
  const costs = [0.02, 0.15, 0.6, 2.2, 0.05, 1.3];
  const dts = [1 / 60, 1 / 30, 0.2, 1 / 144, 0.05];
  const stepper = { step: (n: number) => { t += costs[tick % costs.length]; tick += n; return n; } };
  const out: number[] = [];
  for (let f = 0; f < 40; f++) {
    const ran = r.frame(stepper, dts[f % dts.length], {
      spanGd: 3.5, skipping, budgetMs: skipping ? 30 : 10, now: () => t, running: () => tick < 60000,
    });
    t += 16;
    out.push(ran);
  }
  return out.join(' ');
}

describe('LapseRunner default schedule (players\' builds)', () => {
  it('watching runs the same ticks per frame as before the test clock', () => {
    expect(defaultSchedule(false)).toMatchInlineSnapshot(`"4 10 14 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15"`);
  });
  it('skipping runs the same ticks per frame as before the test clock', () => {
    expect(defaultSchedule(true)).toMatchInlineSnapshot(`"42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42 42"`);
  });
});
