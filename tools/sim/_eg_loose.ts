// scratch (early-growth): where loose brood comes from on a browser save (laid outside a chamber, or put down there).
import { parseText } from '@/game/save/container';
import { restoreSave } from '@/game/save/loader';
export default async function main(args: string[]) {
  const fs = await import('node:fs');
  const p = parseText(fs.readFileSync(args[0], 'utf8')); if (!p.ok) throw new Error('parse');
  const r = restoreSave(p.meta, p.state); if (!r.ok) throw new Error(r.message);
  const sim = r.sim, st = sim.state, cid = st.player.colonyId, bu = sim.world.bu;
  const col = st.colonies.find((c) => c.id === cid)!;
  const nest = st.nests.find((x) => x.colony === cid)!;
  const q = sim.stores.ants.get(col.queenId)!;
  const rel = (pos: { x: number; y: number; z: number }) => nest.chambers.map((c) => `${c.id}:${c.type}:${Math.sqrt(((pos.x - c.center.x) / c.radii.x) ** 2 + ((pos.y - c.center.y) / c.radii.y) ** 2 + ((pos.z - c.center.z) / c.radii.z) ** 2).toFixed(2)}`).join(',');
  console.log('chambers', nest.chambers.map((c) => `${c.id}:${c.type} c(${c.center.x.toFixed(0)},${c.center.y.toFixed(1)},${c.center.z.toFixed(0)}) r(${(c.radii.x / bu).toFixed(1)},${(c.radii.y / bu).toFixed(1)},${(c.radii.z / bu).toFixed(1)})BU`).join(' | '));
  console.log('queen', q.chamberId, q.nestId, q.state, `(${q.pos.x.toFixed(0)},${q.pos.y.toFixed(1)},${q.pos.z.toFixed(0)})`, rel(q.pos));
  const n = Number(args[1] ?? 6000);
  sim.events.on('egg-laid', (e) => { const b = sim.stores.brood.get(e.broodId)!; console.log(`t${st.tick} egg ${b.id} laid ch${b.chamberId} q.ch${q.chamberId} q.state ${q.state} ${rel(b.pos)}`); });
  sim.events.on('brood-died', (e) => { const b = sim.stores.brood.get(e.broodId); console.log(`t${st.tick} died ${e.broodId} ${e.stage} ${e.cause} ch${b?.chamberId} ${b ? rel(b.pos) : ''}`); });
  const v = sim.carve.voxel;
  const c0 = nest.chambers[0];
  for (const dx of [-2, 0, 2]) {
    let line = `column dx ${dx}BU:`;
    for (let y = c0.center.y + 3 * bu; y >= c0.center.y - 6 * bu; y -= v) line += ` ${y.toFixed(1)}:${sim.carve.sampleAt(Math.round((c0.center.x + dx * bu) / v), Math.round(y / v), Math.round(c0.center.z / v))}`;
    console.log(line);
  }
  console.log('bu', bu, 'voxel', v, 'ground', sim.field.height(c0.center.x, c0.center.z).toFixed(1));
  const lastCh = new Map<number, number>();
  const carrier = new Map<number, string>();
  for (let t = 0; t < n; t++) {
    sim.tick();
    if (t % 25 !== 0) continue;
    for (const b of st.brood) {
      if (!b.alive || b.colony !== cid) continue;
      const prev = lastCh.get(b.id);
      const now = b.carriedBy >= 0 ? -2 : b.chamberId;
      if (b.carriedBy >= 0) { const a = sim.stores.ants.get(b.carriedBy); if (a) carrier.set(b.id, `${a.id}:${a.task}/${a.state}`); }
      if (prev !== undefined && prev !== now && now === -1) {
        const who = prev === -2 ? `put down loose by ${carrier.get(b.id)}` : `left ch${prev}`;
        console.log(`t${st.tick} brood ${b.id} ${b.stage} ${who} at (${b.pos.x.toFixed(0)},${b.pos.y.toFixed(1)},${b.pos.z.toFixed(0)}) ${rel(b.pos)}`);
      }
      lastCh.set(b.id, now);
    }
  }
}
