import { parseText } from '@/game/save/container';
import { restoreSave } from '@/game/save/loader';
import { restore } from '@/sim/save';
import { createSim } from '@/sim/sim';
import { chamberTemp } from '@/sim/environment/chamber';
import { airTemp } from '@/sim/environment/temperature';
import { TICKS_PER_DAY, currentDayOfYear } from '@/sim/time';
export default async function main(args: string[]) {
  const fs = await import('node:fs');
  let sim;
  if (args[0].endsWith('.save')) { const p = parseText(fs.readFileSync(args[0], 'utf8')); if (!p.ok) throw new Error('parse'); const r = restoreSave(p.meta, p.state); if (!r.ok) throw new Error(r.message); sim = r.sim; }
  else sim = createSim(restore(fs.readFileSync(args[0])).state);
  const st = sim.state, cid = st.player.colonyId;
  const nest = st.nests.find((n) => n.colony === cid)!;
  console.log('tick', st.tick, 'doy', currentDayOfYear(st), 'chambers', nest.chambers.map((c) => `${c.id}:${c.type} depth ${Math.round(c.depthMm)}mm covered ${c.covered} center y ${Math.round(c.center.y)}`).join('; '));
  const days = Number(args[1] ?? 2);
  const line: string[] = [];
  for (let t = 0; t < days * TICKS_PER_DAY; t++) {
    if (t % 1000 === 0) line.push(`d${(st.tick / TICKS_PER_DAY).toFixed(2)} air ${airTemp(sim).toFixed(1)} ch ${nest.chambers.map((c) => chamberTemp(sim, c.id).toFixed(1)).join('/')} w ${st.env.weather?.state ?? ''}`);
    sim.tick();
  }
  console.log(line.join('\n'));
}
