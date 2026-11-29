// cheat.completeFounding on a colony that already has its workers (early-growth item 5): the test world
// (makeTestSim with nest 'small' and workers) starts after the founding, with the founding queen still on the
// surface at the intro card. There is nothing left to found, so the opening finishes the way the game's does: the
// queen goes into the nest's royal chamber (else its deepest), becomes established (handover.ts), and the phase moves
// to `handover`, then to `done` on the founding system's own clock.

import type { Ant, Nest, OpeningState, Sim } from '@/sim/types';
import { isWorkerCaste } from '@/sim/colony/census';
import { ensureThermal } from '@/sim/environment/surface';
import { walkerPlace } from '@/sim/locomotion/walker';
import { playerColonyOf } from './access';
import { handover } from './handover';

/** The player colony's established nest with adult workers in it, or null (then the founding runs as usual). */
export function nestWithWorkers(sim: Sim): Nest | null {
  const col = playerColonyOf(sim);
  if (!col) return null;
  const hasWorkers = sim.stores.ants.list.some((a) => a.alive && a.colony === col.id && isWorkerCaste(a.caste) && a.nestId >= 0);
  if (!hasWorkers) return null;
  for (const id of col.nestIds) {
    const n = sim.stores.nests.get(id);
    if (n && n.alive && n.chambers.length > 0) return n;
  }
  return null;
}

/** Puts the queen on the floor of the nest's royal chamber (else its deepest one). */
function moveQueenIn(sim: Sim, q: Ant, nest: Nest): void {
  const royal = nest.chambers.find((c) => c.type === 'royal')
    ?? nest.chambers.reduce((a, b) => (b.center.y < a.center.y ? b : a));
  const p = { x: royal.center.x, y: royal.center.y, z: royal.center.z };
  if (walkerPlace(sim.field, q, p, { dir: { x: 0, y: -1, z: 0 } }, sim.kernel.walker)) {
    q.nestId = nest.id;
    q.chamberId = royal.id;
  }
}

/** Finishes the opening at once for a colony that has its workers already. */
export function finishWithWorkers(sim: Sim, op: OpeningState, q: Ant, nest: Nest): void {
  ensureThermal(sim);
  moveQueenIn(sim, q, nest);
  handover(sim, op, q, nest);
}
