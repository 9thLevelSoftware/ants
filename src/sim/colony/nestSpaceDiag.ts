// diag-nest-space (GDD 03 App. D) for the colony's main nest, from the architect's own need cache
// (ArchitectState.needCache, written at each architect evaluation; live pressures before the first one): adult
// crowding ρ, brood space ρ_b, food space. Factors: the three pressures, the architect switched off, no diggers.
// Focus (early-growth item 4): the chamber the most pressing shortage is about, so the alert clicks through to it.

import type { Chamber, Colony, Diagnostic, Nest, Sim, TargetRef } from '@/sim/types';
import {
  BROOD_TRIGGER, CROWDING_TRIGGER, FOOD_TRIGGER, NEST_SPACE_BAD, NEST_SPACE_BLOCKER_F,
} from '@/sim/balance';
import { architectPressures } from '@/sim/nest/architect';
import { ti } from './taskIdx';
import { type FactorIn, publishWithHysteresis, weighFactors } from './diagFactors';

/** The pressures the architect last evaluated (needCache), or live ones while it has not evaluated yet. */
export function nestSpacePressures(sim: Sim, nest: Nest): { crowding: number; brood: number; food: number } {
  const cache = nest.architect.lastEvalTick >= 0 ? nest.architect.needCache : architectPressures(sim, nest.id) ?? {};
  return { crowding: cache.crowding ?? 0, brood: cache['brood-space'] ?? 0, food: cache['food-space'] ?? 0 };
}

const fOf = (x: number, limit: number): number => (x > limit ? limit / x : 1);

type SpaceNeed = 'crowding' | 'brood' | 'food';

/** The shortage furthest over its trigger (ties: crowding, brood, food). */
function dominantNeed(p: { crowding: number; brood: number; food: number }): SpaceNeed {
  const r: [SpaceNeed, number][] = [['crowding', p.crowding / CROWDING_TRIGGER], ['brood', p.brood / BROOD_TRIGGER], ['food', p.food / FOOD_TRIGGER]];
  let best = r[0];
  for (const x of r) if (x[1] > best[1]) best = x;
  return best[0];
}

/**
 * The chamber a nest-space shortage is about: for crowding the chamber holding the most adults, for brood space the
 * one holding the most brood, for food space the one holding the most stored food (a food chamber first when none
 * holds any). Ties and empty counts fall back to the nest's first chamber; null for a nest without chambers.
 */
export function nestSpaceFocusChamber(sim: Sim, nest: Nest, need: SpaceNeed): Chamber | null {
  if (nest.chambers.length === 0) return null;
  const count = new Map<number, number>();
  const add = (id: number, n: number): void => { if (id >= 0) count.set(id, (count.get(id) ?? 0) + n); };
  if (need === 'crowding') {
    for (const a of sim.stores.ants.list) if (a.alive && a.colony === nest.colony && a.nestId === nest.id && a.caste !== 'queen') add(a.chamberId, 1);
  } else if (need === 'brood') {
    for (const b of sim.stores.brood.list) if (b.alive && b.colony === nest.colony && b.nestId === nest.id && b.carriedBy === -1) add(b.chamberId, 1);
  } else {
    for (const it of sim.stores.items.list) if (it.alive && it.foodKind !== null && it.nestId === nest.id && it.carrierIds.length === 0) add(it.chamberId, it.c + it.p);
  }
  let best: Chamber | null = null, bestN = 0;
  for (const c of nest.chambers) { const n = count.get(c.id) ?? 0; if (n > bestN) { best = c; bestN = n; } }
  if (best) return best;
  if (need === 'food') return nest.chambers.find((c) => c.type === 'food') ?? nest.chambers[0];
  return nest.chambers[0];
}

function focusOf(c: Chamber | null): TargetRef | null {
  return c ? { kind: 'chamber', id: c.id, pos: { ...c.center } } : null;
}

/** Evaluates and publishes diag-nest-space for the colony's first nest; null when it has none. */
export function nestSpaceDiag(sim: Sim, col: Colony): Diagnostic | null {
  const nest = sim.stores.nests.get(col.nestIds[0] ?? -1);
  if (!nest || !nest.alive) return null;
  const p = nestSpacePressures(sim, nest);
  const short = p.crowding > CROWDING_TRIGGER || p.brood > BROOD_TRIGGER || p.food > FOOD_TRIGGER;
  const status = p.crowding >= NEST_SPACE_BAD || p.brood >= NEST_SPACE_BAD ? 'bad' : short ? 'warn' : 'ok';
  const diggers = col.alloc.actual[ti('dig')] + col.alloc.actual[ti('haul')];
  const f: FactorIn[] = [
    { cause: 'adult-crowding', f: fOf(p.crowding, CROWDING_TRIGGER), detail: `crowding ${p.crowding.toFixed(2)}` },
    { cause: 'brood-space', f: fOf(p.brood, BROOD_TRIGGER), detail: `brood space ${p.brood.toFixed(2)}` },
    { cause: 'food-space', f: fOf(p.food, FOOD_TRIGGER), detail: `food space ${p.food.toFixed(2)}` },
    { cause: 'architect-off', f: short && nest.architect.mode === 'off' ? NEST_SPACE_BLOCKER_F : 1, detail: `architect ${nest.architect.mode}` },
    { cause: 'no-diggers', f: short && diggers === 0 ? NEST_SPACE_BLOCKER_F : 1, detail: `${diggers} diggers and haulers` },
  ];
  const remedies: string[] = [];
  if (p.crowding > CROWDING_TRIGGER) remedies.push('remedy.dig.rest');
  if (p.brood > BROOD_TRIGGER) remedies.push('remedy.dig.nursery');
  if (p.food > FOOD_TRIGGER) remedies.push('remedy.dig.food');
  if (short && nest.architect.mode === 'off') remedies.push('remedy.architect.auto');
  if (short) remedies.push('remedy.slider.dig');
  return publishWithHysteresis(sim, col, {
    id: 'diag-nest-space', system: 'nest', status, label: 'Nest space', value: Math.max(p.crowding, p.brood, p.food),
    factors: weighFactors(f), remedies, focus: focusOf(nestSpaceFocusChamber(sim, nest, dominantNeed(p))),
  });
}
