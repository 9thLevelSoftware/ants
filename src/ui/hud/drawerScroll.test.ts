import { describe, expect, it } from 'vitest';
import { moreBelow, MORE_BELOW_SLACK_PX } from './drawerScroll';

// app-qa item 4: a drawer whose body is taller than the window (Colony orders at 1280 x 720: the Defend row cut at the
// bottom) says so with a "More below" cue until the end of the body is in view.
describe('drawer scroll cue', () => {
  it('shows while content lies below the fold', () => {
    expect(moreBelow(1400, 0, 600)).toBe(true);
    expect(moreBelow(1400, 790, 600)).toBe(true);
  });
  it('goes at the end of the body and when everything fits', () => {
    expect(moreBelow(1400, 800, 600)).toBe(false);
    expect(moreBelow(1400, 800 - MORE_BELOW_SLACK_PX + 1, 600)).toBe(false);
    expect(moreBelow(500, 0, 600)).toBe(false);
  });
});
