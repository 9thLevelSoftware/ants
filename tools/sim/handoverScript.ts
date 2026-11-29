// early-growth item 1: what tests/e2e/firstplay.mjs does to the colony after the hand-over (beats 12-20), as the
// same commands and cheats, for the headless probe (handoverProbe.ts). Placement follows the script: the spill 22 BU
// from the open entrance at the first angle with open ground, the crumb pile 1.5 BU beside it, the forage marker on
// the spill with a 12 BU radius, the slider moved the way the Colony orders panel moves it (two 5 % steps on Forage).

import type { Sim } from '@/sim/types';
import { directivesOf } from '@/game/uiBridge/directivesSlice';
import { boundsFor, moveShare, quantise } from '@/ui/panels/directives/linkedShares';

export interface ScriptOptions { spill: boolean; slider: boolean; marker: boolean; plan: '' | 'nursery' | 'food' }

/** Where the script puts its spill: 22 BU out from the open entrance, the first of 16 headings with ground at the spot. */
export function spillSpot(sim: Sim): { x: number; y: number; z: number } {
  const nest = sim.state.nests.find((n) => n.colony === sim.state.player.colonyId) ?? sim.state.nests[0];
  const ent = nest.entrances.find((e) => e.status === 'open') ?? nest.entrances[0];
  const bu = sim.world.bu;
  for (let k = 0; k < 16; k++) {
    const th = 0.7 + (k * Math.PI) / 8, x = ent.pos.x + Math.cos(th) * 22 * bu, z = ent.pos.z + Math.sin(th) * 22 * bu;
    const y = sim.field.height(x, z);
    if (sim.field.sample({ x, y: y + 0.5 * bu, z }) > 0.3 * bu) return { x, y, z };
  }
  const x = ent.pos.x + 22 * bu, z = ent.pos.z;
  return { x, y: sim.field.height(x, z), z };
}

export function applyScript(sim: Sim, o: ScriptOptions, log: (s: string) => void): void {
  sim.state.config.cheats = true;
  const bu = sim.world.bu;
  const spot = spillSpot(sim);
  if (o.spill) {
    sim.enqueue({ type: 'cheat.spawnFood', kind: 'sugar', variant: 'sugary-spill', pos: spot, units: 400, stage: null });
    const cx = spot.x + 1.5 * bu, cz = spot.z;
    sim.enqueue({ type: 'cheat.spawnFood', kind: 'crumb', variant: 'crumb-protein', pos: { x: cx, y: sim.field.height(cx, cz), z: cz }, units: 15, stage: null });
    log(`script: spill + crumbs at ${JSON.stringify(spot)}`);
  }
  if (o.slider) {
    const d = directivesOf(sim);
    if (d) {
      const shown = quantise(d.shares);
      const b = boundsFor(d.need, d.workers);
      const one = moveShare(shown, 'forage', shown.forage + 5, {}, b).shares;
      const two = moveShare(one, 'forage', one.forage + 5, {}, b).shares;
      sim.enqueue({ type: 'setDirectives', allocation: two });
      log(`script: slider ${JSON.stringify(shown)} -> ${JSON.stringify(two)}`);
    }
  }
  if (o.marker) {
    sim.enqueue({ type: 'placeMarker', kind: 'forage', pos: spot, radius: 12 * bu });
    log('script: forage marker on the spill');
  }
  if (o.plan) log(`script: --plan ${o.plan} not modelled headless yet`);
}
