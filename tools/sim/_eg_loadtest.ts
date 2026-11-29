import { parseText } from '@/game/save/container';
import { restoreSave } from '@/game/save/loader';
export default async function main(args: string[]) {
  const fs = await import('node:fs');
  const text = fs.readFileSync(args[0], 'utf8');
  const p = parseText(text);
  if (!p.ok) { console.log('parse fail', p); return; }
  console.log('meta', JSON.stringify(p.meta).slice(0, 400), 'version', p.state.version, 'tick', p.state.tick);
  const t0 = Date.now();
  const r = restoreSave(p.meta, p.state);
  console.log('restore', r.ok, r.ok ? '' : r.message, Date.now() - t0, 'ms');
  if (!r.ok) return;
  const sim = r.sim;
  const col = sim.state.colonies[0];
  console.log('ants', sim.state.ants.filter(a => a.alive).length, 'brood', sim.state.brood.filter(b => b.alive).length, 'stores', JSON.stringify(col.stores), 'player', JSON.stringify(sim.state.player).slice(0, 300));
}
