// early-growth: an established queen the player possessed and released goes back to laying. The release table
// (GDD 01 §3.5 rule 3) gives her the task `rest`; before the fix `rest` ran the worker rest/idle loop for her, so
// a queen possessed at firstplay beat 17 laid no egg in the two 8x days of beats 21-22.
import { describe, expect, it } from 'vitest';
import { TICKS_PER_DAY } from '@/sim/time';
import { forceClimate, makeNestColony, run } from './testkit';

function eggsAfter(possessFirst: boolean): { laid: number; task: string } {
  const k = makeNestColony({ workers: 10, stores: { c: 100, p: 100 }, seed: 3 });
  forceClimate(k, () => [24, 0.85]);
  const { sim, queen } = k;
  if (possessFirst) {
    sim.enqueue({ type: 'possess', antId: queen.id, dropTo1x: false });
    run(sim, 20);
    sim.enqueue({ type: 'release', reason: 'player' });
    run(sim, 2);
  }
  let laid = 0;
  sim.events.on('egg-laid', () => { laid++; });
  run(sim, Math.round(0.5 * TICKS_PER_DAY));
  return { laid, task: queen.task };
}

describe('queen released by the player', () => {
  it('lays again after possession and release, as one never possessed does', () => {
    const ref = eggsAfter(false);
    const rel = eggsAfter(true);
    expect(ref.laid).toBeGreaterThan(0);
    expect(rel.task).toBe('rest');
    expect(rel.laid).toBeGreaterThanOrEqual(Math.max(1, Math.floor(ref.laid / 2)));
  });
});
