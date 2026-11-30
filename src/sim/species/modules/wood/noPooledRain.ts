// Rain does not pool in a wood nest (task species-carpenter-viability): the wood module's answer to the flood
// model's nestWaterRule (src/sim/nest/flood/inflow.ts). A nest a wood-nesting colony carved in wood takes no entrance
// inflow and no seepage; rain reaches its brood through the wood's moisture (GDD 07 §6.2.2 mcEq rain terms; the
// brood moisture rule §6.2.4, mould above 30 %), as the founding read-out states (woodSiteReading: flood factor 1,
// "inside wood the cell is roofed and above the ground water"). GDD 07 §6.2.9 lists no flood failure for wood nests.

import type { Nest, Sim } from '@/sim/types';
import { colonyWoodParams } from './params';

export function woodNestTakesNoWater(sim: Sim, nest: Nest): boolean {
  if (nest.substrate !== 'wood-decayed' && nest.substrate !== 'wood-sound') return false;
  return colonyWoodParams(sim, sim.stores.colonies.get(nest.colony)) !== null;
}
