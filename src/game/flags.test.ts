import { describe, expect, it } from 'vitest';
import { parseGameFlags } from './flags';

describe('URL flags (architecture §5)', () => {
  it('test mode implies test quality and cheats', () => {
    const f = parseGameFlags('?test=1&autostart=1&seed=1');
    expect(f).toMatchObject({ test: true, autostart: true, quality: 'test', forceDebugRender: false });
    expect(f.newGame).toEqual({ seed: 1, cheats: true });
  });

  it('reads species, archetype, size, view and quality', () => {
    const f = parseGameFlags('?seed=abc&quality=low&archetype=kitchen-door&size=large&view=observer&render=debug');
    expect(f.quality).toBe('low');
    expect(f.forceDebugRender).toBe(true);
    expect(f.newGame).toEqual({ seed: 'abc', archetype: 'kitchen-door', size: 'large', view: 'observer' });
  });

  it('the species flag works only in test mode (unreleased species stay out of a normal page)', () => {
    expect(parseGameFlags('?test=1&species=atta-texana').newGame.species).toBe('atta-texana');
    expect(parseGameFlags('?species=atta-texana').newGame.species).toBeUndefined();
    expect(parseGameFlags('?autostart=1&species=messor-barbarus&seed=3').newGame).toEqual({ seed: 3 });
  });

  it('fixedTicks=1 (the deterministic test clock) is read only in test mode', () => {
    expect(parseGameFlags('?test=1&fixedTicks=1').fixedTicks).toBe(true);
    expect(parseGameFlags('?fixedTicks=1').fixedTicks).toBe(false);
    expect(parseGameFlags('?test=1').fixedTicks).toBe(false);
  });

  it('defaults without flags', () => {
    expect(parseGameFlags('')).toMatchObject({ test: false, autostart: false, quality: 'auto', post: null, newGame: {} });
  });
});
