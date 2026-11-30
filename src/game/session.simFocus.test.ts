import { describe, expect, it } from 'vitest';
import { makeTestSim } from '@/sim/testing';
import { GameSession } from './session';

const cam = { autoFollow: 'gentle' as const, fovOffset: 0, worldUpLock: false, reducedMotion: false };

// app-qa item 1: under the deterministic test clock the locomotion LOD observer is fed from the simulation, not from the
// camera's follow target (refreshed only when a frame is drawn): scripted steps without drawing gave different games.
describe('GameSession.simFocus (deterministic test clock)', () => {
  it('follows the possessed ant through undrawn steps while the camera focus stays where it was drawn', () => {
    // Arrange: the queen possessed and drawn once
    const s = new GameSession(makeTestSim({ nest: 'small', workers: 3 }), cam);
    s.driver.enqueue(s.possessCommand('queen', true));
    s.driver.applyCommandsNow();
    s.update(0);
    const q = s.sim.stores.ants.get(s.possessedId)!;
    const sub = s.currentSubject(1);
    if (sub) s.views.setSubject(sub);
    const drawn = s.focus();
    // Act: the ant moves in the simulation with no frame drawn
    q.pos.x += 40; q.pos.z -= 25;
    // Assert
    const f = s.simFocus();
    expect([f.x, f.y, f.z]).toEqual([q.pos.x, q.pos.y, q.pos.z]);
    expect(s.focus().x).toBeCloseTo(drawn.x, 9); // the camera's focus is still the drawn one
  });
});
