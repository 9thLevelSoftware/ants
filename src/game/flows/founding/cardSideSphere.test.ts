import { describe, expect, it } from 'vitest';
import { CARD_SIDE_MIN_BALL, cardSideSphere } from './shotSubject';

// app-qa item 5: behind the outcome card the side view framed a sphere grown from the cell's ball toward the entrance's mouth (by up to
// 1.4 x), so the cell was a third of the band and the ground-level stones and stems at the mouth came into the top of the frame, cut by
// the section (seeds 2 and 3). The card frames the cell: between CARD_SIDE_MIN_BALL of the ball and the ball, the fitted cell's size or
// the queen's reach if larger.
const ball = { x: 0, y: 0, z: 0, radius: 18 };
const floor = CARD_SIDE_MIN_BALL * 18;

describe('the outcome card\'s side-view sphere', () => {
  it('frames the cell, not the whole ball of the throat and the cell', () => {
    const s = cardSideSphere(ball, 11, { pos: { x: 2, y: 1, z: 0 }, halfLengthMm: 4 });
    expect(s).toEqual({ x: 0, y: 0, z: 0, radius: Math.max(11, floor) });
    expect(s.radius).toBeLessThan(ball.radius);
  });

  it('grows to keep the queen in the frame when she stands at an end of the cell', () => {
    const s = cardSideSphere(ball, 11, { pos: { x: 13, y: 0, z: 0 }, halfLengthMm: 4 });
    expect(s.radius).toBeCloseTo(17, 9);
  });

  it('never grows past the ball (nor toward the mouth above it)', () => {
    expect(cardSideSphere(ball, 30, null).radius).toBe(18);
    expect(cardSideSphere(ball, 11, { pos: { x: 0, y: 40, z: 0 }, halfLengthMm: 4 }).radius).toBe(18);
  });
});
