import { parseText } from '@/game/save/container';
import { restoreSave } from '@/game/save/loader';
import { canLay } from '@/sim/colony/queen';
export default async function main(args: string[]) {
  const fs = await import('node:fs');
  const p = parseText(fs.readFileSync(args[0], 'utf8')); if (!p.ok) throw new Error('parse');
  const r = restoreSave(p.meta, p.state); if (!r.ok) throw new Error(r.message);
  const sim = r.sim, st = sim.state, cid = st.player.colonyId;
  const col = st.colonies.find((c) => c.id === cid)!;
  const n = Number(args[1] ?? 3000), every = Number(args[2] ?? 300);
  const show = () => {
    const q = sim.stores.ants.get(col.queenId)!;
    console.log(`t${st.tick} queen pos ${q.pos.x.toFixed(0)},${q.pos.y.toFixed(1)},${q.pos.z.toFixed(0)} nest ${q.nestId} ch ${q.chamberId} task ${q.task} state ${q.state} action ${q.action?.id ?? '-'} flags ${q.flags} carry ${q.carry.kind}:${q.carry.id} nav ${q.nav.mode}/${q.nav.status} budget ${q.queen!.eggBudget.toFixed(2)} gutP ${q.queen!.gut.p.toFixed(2)} canLay ${canLay(sim, q)} bb ${JSON.stringify(q.bb)}`);
    const loose = st.brood.filter((b) => b.alive && b.colony === cid && b.chamberId < 0);
    if (loose.length) console.log(`   loose brood ${loose.map((b) => `${b.id}:${b.stage} c${b.carriedBy} @${b.pos.x.toFixed(0)},${b.pos.y.toFixed(1)},${b.pos.z.toFixed(0)}`).join(' ')}`);
  };
  const ch = st.nests.find((x) => x.colony === cid)!.chambers;
  console.log('chambers', JSON.stringify(ch.map((c) => ({ id: c.id, type: c.type, center: c.center, radii: c.radii }))));
  console.log('possessed', st.player.possessedAntId, 'previous', st.player.previousAntId, 'return', st.player.returnAntId);
  for (let t = 0; t < n; t++) { if (t % every === 0) show(); sim.tick(); }
  show();
}
