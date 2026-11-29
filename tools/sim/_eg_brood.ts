import { parseText } from '@/game/save/container';
import { restoreSave } from '@/game/save/loader';
export default async function main(args: string[]) {
  const fs = await import('node:fs');
  const p = parseText(fs.readFileSync(args[0], 'utf8')); if (!p.ok) throw new Error('parse');
  const r = restoreSave(p.meta, p.state); if (!r.ok) throw new Error(r.message);
  const sim = r.sim, st = sim.state, cid = st.player.colonyId;
  const n = Number(args[1] ?? 3000);
  const last = new Map<number, string>();
  sim.events.on('brood-moved', (e) => console.log(`t${st.tick} moved ${e.broodId} ${e.fromChamber}->${e.toChamber} ${e.reason}`));
  sim.events.on('brood-died', (e) => console.log(`t${st.tick} died ${e.broodId} ${e.stage} ${e.cause}`));
  for (let t = 0; t < n; t++) {
    for (const b of st.brood) {
      if (!b.alive || b.colony !== cid) continue;
      const carrier = b.carriedBy >= 0 ? sim.stores.ants.get(b.carriedBy) : undefined;
      const s = `ch${b.chamberId} c${b.carriedBy}${carrier ? `(${carrier.caste}/${carrier.task}/${carrier.state}${carrier.flags & 1 ? '/P' : ''})` : ''} nest${b.nestId}`;
      if (last.get(b.id) !== s) { console.log(`t${st.tick} brood ${b.id} ${b.stage} ${s} @${b.pos.x.toFixed(0)},${b.pos.y.toFixed(1)},${b.pos.z.toFixed(0)}`); last.set(b.id, s); }
    }
    sim.tick();
  }
}
