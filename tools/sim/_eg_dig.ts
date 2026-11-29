// scratch (early-growth item 6): dig plans the player sees and the diggers the allocation gives them, on a save.
import { parseText } from '@/game/save/container';
import { restoreSave } from '@/game/save/loader';
import { ti } from '@/sim/colony/taskIdx';
export default async function main(args: string[]) {
  const fs = await import('node:fs');
  const p = parseText(fs.readFileSync(args[0], 'utf8')); if (!p.ok) throw new Error('parse');
  const r = restoreSave(p.meta, p.state); if (!r.ok) throw new Error(r.message);
  const sim = r.sim, st = sim.state, cid = st.player.colonyId;
  const col = st.colonies.find((c) => c.id === cid)!;
  const nest = st.nests.find((x) => x.colony === cid)!;
  const n = Number(args[1] ?? 12000), every = Number(args[2] ?? 500);
  const T = (t: string) => ti(t as never);
  for (let t = 0; t <= n; t++) {
    if (t % every === 0) {
      const a = col.alloc;
      const tasks = ['nurse', 'queen-care', 'forage', 'store', 'dig', 'haul', 'scout', 'tend', 'idle', 'rest'];
      const actual: Record<string, number> = {};
      for (const x of st.ants) if (x.alive && x.colony === cid && x.caste === 'worker') actual[x.task] = (actual[x.task] ?? 0) + 1;
      console.log(`t${st.tick} d${(st.tick / 6000).toFixed(2)} mode ${a.mode ?? '?'} demand ${tasks.map((k) => `${k}:${a.demand[T(k)]?.toFixed(1)}`).join(' ')}`);
      console.log(`   target ${tasks.map((k) => `${k}:${a.target[T(k)]}`).join(' ')} | actual ${JSON.stringify(actual)}`);
      for (const pl of nest.digPlans) console.log(`   plan ${pl.id} ${pl.kind} ${pl.source} ${pl.status} ${pl.blockedReason ?? ''} slots ${pl.slots.map((s) => s.antId).join(',')} removed ${pl.removedVolume.toFixed(1)}/${pl.targetVolume.toFixed(1)}`);
    }
    sim.tick();
  }
}
