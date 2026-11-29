// early-growth item 5: on the test world (makeTestSim, small nest with workers: it starts after the founding)
// cheat.completeFounding finishes the opening as the game's hand-over does (panels.mjs strict needed a stand-in
// that wrote opening.done by hand). On a fresh game without workers it still runs the founding automatically.
import { describe, expect, it } from 'vitest';
import { makeTestSim } from '@/sim/testing/testWorld';
import { TICKS_PER_SECOND } from '@/sim/time';
import { HANDOVER_DONE_S } from '@/sim/balance';

describe('cheat.completeFounding on the test world', () => {
  it('a colony with its workers: the queen is established in the royal chamber and the opening is done', () => {
    const sim = makeTestSim({ nest: 'small', workers: 6, seed: 5 });
    const st = sim.state;
    const q = st.ants.find((a) => a.caste === 'queen' && a.colony === st.player.colonyId)!;
    expect(st.player.opening?.done).toBe(false);
    sim.enqueue({ type: 'cheat.completeFounding', workers: 10 });
    sim.tick();
    expect(st.player.opening?.phase).toBe('handover');
    expect(q.queen?.founding).toBeNull();
    const nest = st.nests.find((n) => n.colony === st.player.colonyId)!;
    expect(q.chamberId).toBe(nest.chambers.find((c) => c.type === 'royal')!.id);
    for (let i = 0; i < HANDOVER_DONE_S * TICKS_PER_SECOND + 2; i++) sim.tick();
    expect(st.player.opening?.phase).toBe('done');
    expect(st.player.opening?.done).toBe(true);
  });

  it('a fresh game without workers: the founding runs automatically (not finished at once)', () => {
    const sim = makeTestSim({ seed: 5 });
    sim.enqueue({ type: 'cheat.completeFounding', workers: 10 });
    for (let i = 0; i < 20; i++) sim.tick();
    const op = sim.state.player.opening!;
    expect(op.done).toBe(false);
    expect(['dealation', 'search', 'dig']).toContain(op.phase);
  });
});
