// early-growth item 4: diag-nest-space names the chamber it is about (its focus), and the nest-crowded alert it
// raises carries that focus, so the alert clicks through to the chamber (GDD 08 App. E check 11).
import { describe, expect, it } from 'vitest';
import { TICKS_PER_DAY } from '@/sim/time';
import { DIAG_HYSTERESIS_GD } from '@/sim/balance';
import { addBrood, addChamber, addWorkers, colonyOf, makeColonySim } from './testkit';
import { nestSpaceDiag, nestSpaceFocusChamber } from './nestSpaceDiag';

function twoRooms() {
  const sim = makeColonySim();
  const a = addChamber(sim, 'general', { x: 100, y: -40, z: 100 });
  const b = addChamber(sim, 'nursery', { x: 160, y: -40, z: 100 });
  const col = colonyOf(sim);
  const nest = sim.stores.nests.get(col.nestIds[0])!;
  return { sim, a, b, col, nest };
}

describe('diag-nest-space focus', () => {
  it('brood space short: the focus is the chamber holding the most brood', () => {
    const { sim, a, b, col, nest } = twoRooms();
    addWorkers(sim, 4, { chamber: a });
    addBrood(sim, 'egg', 6, b);
    nest.architect.lastEvalTick = sim.state.tick;
    nest.architect.needCache.crowding = 0.2;
    nest.architect.needCache['brood-space'] = 1.1;
    const d = nestSpaceDiag(sim, col)!;
    expect(d.status).toBe('warn');
    expect(d.focus).toEqual({ kind: 'chamber', id: b.id, pos: b.center });
  });

  it('crowding short: the focus is the chamber holding the most adults', () => {
    const { sim, a, b, col, nest } = twoRooms();
    addWorkers(sim, 5, { chamber: a });
    addBrood(sim, 'egg', 6, b);
    nest.architect.lastEvalTick = sim.state.tick;
    nest.architect.needCache.crowding = 1.4;
    nest.architect.needCache['brood-space'] = 0.3;
    expect(nestSpaceDiag(sim, col)!.focus?.id).toBe(a.id);
    expect(nestSpaceFocusChamber(sim, nest, 'food')?.type).toBe('general'); // no food anywhere and no food room: the first chamber
  });

  it('the nest-crowded alert carries the chamber focus', () => {
    const { sim, a, b, col, nest } = twoRooms();
    addWorkers(sim, 4, { chamber: a });
    addBrood(sim, 'larva', 5, b);
    nest.architect.lastEvalTick = sim.state.tick;
    nest.architect.needCache['brood-space'] = 0.2;
    nestSpaceDiag(sim, col); // ok first: the record exists
    nest.architect.needCache['brood-space'] = 1.2;
    nestSpaceDiag(sim, col);
    sim.state.tick += Math.ceil(DIAG_HYSTERESIS_GD * TICKS_PER_DAY) + 1; // past the status hysteresis
    nestSpaceDiag(sim, col);
    const alert = sim.state.progression.alerts.find((x) => x.kind === 'nest-crowded');
    expect(alert).toBeDefined();
    expect(alert!.focus).toEqual({ kind: 'chamber', id: b.id, pos: b.center });
    expect(alert!.diagnosticId).toBe('diag-nest-space');
  });
});
