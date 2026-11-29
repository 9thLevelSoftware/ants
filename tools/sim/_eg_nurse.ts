import { parseText } from '@/game/save/container';
import { restoreSave } from '@/game/save/loader';
import { pileSlot } from '@/sim/ants/behaviours/nest/places';
export default async function main(args: string[]) {
  const fs = await import('node:fs');
  const p = parseText(fs.readFileSync(args[0], 'utf8')); if (!p.ok) throw new Error('parse');
  const r = restoreSave(p.meta, p.state); if (!r.ok) throw new Error(r.message);
  const sim = r.sim, st = sim.state;
  const id = Number(args[1]), from = Number(args[2]), to = Number(args[3]);
  const room = st.nests.find((n) => n.colony === st.player.colonyId)!.chambers[0];
  for (const k of [7234, 7262, 7286, 6893]) for (let g = 0; g < 3; g++) { const o = { x: 0, y: 0, z: 0 }; pileSlot(room, g, k, sim.world.bu, o); console.log(`slot g${g} k${k} ${o.x.toFixed(1)},${o.y.toFixed(1)},${o.z.toFixed(1)} f=${sim.field.sample(o).toFixed(2)} ground ${sim.field.height(o.x, o.z).toFixed(1)}`); }
  while (st.tick < to) {
    sim.tick();
    if (st.tick >= from) {
      const a = sim.stores.ants.get(id)!;
      if (st.tick % 4 === 0) console.log(`t${st.tick} ${a.task}/${a.state} pos ${a.pos.x.toFixed(1)},${a.pos.y.toFixed(1)},${a.pos.z.toFixed(1)} nest ${a.nestId} ch ${a.chamberId} carry ${a.carry.kind}:${a.carry.id} nav ${a.nav.mode}/${a.nav.status} dest ${a.nav.dest.x.toFixed(1)},${a.nav.dest.y.toFixed(1)},${a.nav.dest.z.toFixed(1)} act ${a.action?.id ?? '-'} jobDest ${a.bb['bn.jobDest'] ?? a.bb['bn.jd'] ?? ''}`);
    }
  }
}
