// Chamber humidity of a wood nest (GDD 03 §9.2, "Wood (T3): RH = 0.5 + 0.5 smoothstep(0.08, 0.20, wood moisture)"),
// registered on the colony seam's chamberRhRule (envAdapter.ts) by the module index, chained with any other module's
// rule. A chamber of a wood-nesting colony that lies in wood takes its RH from that wood; anything else (a chamber
// of another species, a satellite in a wall void that is not wood) answers null and keeps the default rule.

import type { Sim } from '@/sim/types';
import { smoothstep } from '@/core/math/scalar';
import { WOOD_RH_MC_HI, WOOD_RH_MC_LO, WOOD_RH_MIN, WOOD_RH_SPAN } from '@/sim/balance/species-carpenter';
import { chamberById } from '@/sim/nest/chambers/registry';
import { colonyWoodParams } from './params';
import { woodClimateAt } from './woodState';

/** RH 0..1 of a wood nester's chamber from the wood it lies in (within 1 BU of its centre), or null. */
export function woodChamberRh(sim: Sim, chamberId: number): number | null {
  const hit = chamberById(sim, chamberId);
  if (!hit || !colonyWoodParams(sim, sim.stores.colonies.get(hit.nest.colony))) return null;
  const w = woodClimateAt(sim, hit.c.center, sim.world.bu);
  if (!w) return null;
  return WOOD_RH_MIN + WOOD_RH_SPAN * smoothstep(WOOD_RH_MC_LO, WOOD_RH_MC_HI, w.mc / 100);
}
