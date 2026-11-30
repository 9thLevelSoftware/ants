// app-qa item 1 (fix pass): the colony's lineage record id (progression.lineage.colonyRecordId, 'c<seed base 36>-<ms base 36>') carries
// the wall clock, so two runs of one test script differed in that field alone. Under the deterministic test clock (opts.fixedTicks) the
// id is 'c<seed>-0'; players' games (no fixedTicks) still stamp Date.now().
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Command } from '@/sim/types';
import { makeLifeSim } from '@/sim/colony/succession/testLife';
import { ProfileStore } from '../../profile/profile';
import { GameSession } from '../../session';
import type { LifecycleHost } from './host';
import { LifecycleFlows } from './lifecycle';
import { registerLineageProfile } from './lineage';

const cam = { autoFollow: 'gentle' as const, fovOffset: 0, worldUpLock: false, reducedMotion: false };

function attachWith(opts: LifecycleHost['opts']) {
  registerLineageProfile(new ProfileStore({ storage: null, kv: null }));
  const sim = makeLifeSim({ chamberC: 15 });
  const session = new GameSession(sim, cam);
  const host: LifecycleHost = {
    session, realtime: false, mode: 'playing', opts, settings: { get: () => ({ camera: { reducedMotion: false } }) },
    command: (c: Command) => { session.driver.enqueue(c); session.driver.applyCommandsNow(); },
    possess: () => {}, setSpeed: () => {}, newGame: async () => {}, quitToTitle: () => {}, load: async () => {}, refreshUi: () => {},
  };
  new LifecycleFlows(host).attach(session);
  return { id: sim.state.progression.lineage.colonyRecordId, seed36: (sim.state.config.world.seed >>> 0).toString(36) };
}

describe('lineage record id', () => {
  afterEach(() => { registerLineageProfile(null); vi.restoreAllMocks(); });

  it('under the deterministic test clock (fixedTicks) is c<seed>-0, whatever the wall clock says', () => {
    // Arrange
    vi.spyOn(Date, 'now').mockReturnValue(1_700_000_000_000);
    // Act
    const { id, seed36 } = attachWith({ testMode: true, fixedTicks: true });
    // Assert
    expect(id).toBe(`c${seed36}-0`);
  });

  it('without the option (players, and test runs with --real-clock) carries Date.now()', () => {
    // Arrange
    vi.spyOn(Date, 'now').mockReturnValue(1_700_000_000_000);
    // Act
    const play = attachWith({ testMode: false });
    const realClockTest = attachWith({ testMode: true });
    // Assert
    expect(play.id).toBe(`c${play.seed36}-${(1_700_000_000_000).toString(36)}`);
    expect(realClockTest.id).toBe(`c${realClockTest.seed36}-${(1_700_000_000_000).toString(36)}`);
  });
});
