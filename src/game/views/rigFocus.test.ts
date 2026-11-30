import { describe, expect, it } from 'vitest';
import { ViewDirector } from './viewDirector';

// app-qa item 1: the deterministic test clock's LOD focus for the free observer and the colony view reads the rigs, never the
// blended camera of the last drawn frame.
const world = { bu: 4, worldSize: 10000, trace: () => 1e9, groundHeight: () => 0 };
const cam = { autoFollow: 'gentle' as const, fovOffset: 0, worldUpLock: false, reducedMotion: false };

describe('ViewDirector.rigFocus', () => {
  it('free observer: where the rig\'s view ray meets the ground, whatever was last drawn', () => {
    // Arrange: an observer 40 mm up looking down at 45 degrees toward -Z
    const v = new ViewDirector(world, cam);
    v.setView('observer', null, true);
    v.freeFlyAt({ x: 100, y: 40, z: 100 }, { x: 100, y: 0, z: 60 });
    // Act
    const f = v.rigFocus({ x: 0, y: 0, z: 0 });
    // Assert
    expect(f.x).toBeCloseTo(100, 6);
    expect(f.y).toBeCloseTo(0, 6);
    expect(f.z).toBeCloseTo(60, 6);
  });

  it('a level gaze has no ground point: the rig position', () => {
    const v = new ViewDirector(world, cam);
    v.setView('observer', null, true);
    v.freeFlyAt({ x: 5, y: 10, z: 5 }, { x: 5, y: 10, z: -50 });
    const f = v.rigFocus({ x: 0, y: 0, z: 0 });
    expect([f.x, f.y, f.z]).toEqual([5, 10, 5]);
  });
});
