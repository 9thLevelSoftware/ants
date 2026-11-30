import { describe, expect, it } from 'vitest';
import type { UiPlanLine } from '../api';
import { planStatusWords, waitingForDiggers } from './catalogue';

const plan = (id: number, status: string, blockedReason: string | null = null): UiPlanLine =>
  ({ id, kind: 'chamber', chamberType: 'food', status, source: 'architect', blockedReason, progress: 0.3 });

// app-qa item 3a (early-growth D item 6): diggers work one plan at a time, so a second plan's slots stay empty past the
// stall debounce and the nest module marks it stalled with 'no-diggers' although the colony is digging.
describe('dig plan status words (dig-plans legend, colony view outline)', () => {
  it('a no-diggers plan waits while another plan of the colony is being dug', () => {
    // Arrange
    const waiting = plan(2, 'stalled', 'no-diggers');
    const plans = [plan(1, 'active'), waiting];
    // Act
    const w = planStatusWords(waiting, plans);
    // Assert
    expect(waitingForDiggers(waiting, plans)).toBe(true);
    expect(w).toEqual({ status: 'Waiting', reason: 'Waiting for diggers', warn: false });
  });

  it('a no-diggers plan is stalled when no plan is being dug', () => {
    const stalled = plan(2, 'stalled', 'no-diggers');
    const plans = [plan(1, 'queued'), stalled, plan(3, 'stalled', 'no-diggers')];
    expect(waitingForDiggers(stalled, plans)).toBe(false);
    expect(planStatusWords(stalled, plans)).toEqual({ status: 'Stalled', reason: 'No diggers free', warn: true });
  });

  it('other stall reasons stay stalled whatever else is dug', () => {
    const flooded = plan(2, 'stalled', 'flooded');
    expect(planStatusWords(flooded, [plan(1, 'active'), flooded])).toEqual({ status: 'Stalled', reason: 'Water in the way', warn: true });
  });

  it('active plans show their progress, architect proposals the architect', () => {
    expect(planStatusWords(plan(1, 'active'), []).status).toBe('Active 30 %');
    expect(planStatusWords(plan(1, 'proposed'), []).status).toBe('Architect');
  });
});
