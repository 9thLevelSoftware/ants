// scratch (early-growth): the queen's protein path on a browser save. Every N ticks: gut, credit, release share,
// potential, budget, canLay; and the feeds she got (c, p) and eggs laid in between.
import { parseText } from '@/game/save/container';
import { restoreSave } from '@/game/save/loader';
import { canLay, layingReleaseShare, queenProteinCredit, queenWantsFood, layingProteinPermitted, winterReserveShort } from '@/sim/colony/queen';
import { daysOfStock } from '@/sim/colony/needs';
import { cycleCensus } from '@/sim/colony/census';
export default async function main(args: string[]) {
  const fs = await import('node:fs');
  const p = parseText(fs.readFileSync(args[0], 'utf8')); if (!p.ok) throw new Error('parse');
  const r = restoreSave(p.meta, p.state); if (!r.ok) throw new Error(r.message);
  const sim = r.sim, st = sim.state, cid = st.player.colonyId;
  const col = st.colonies.find((c) => c.id === cid)!;
  const n = Number(args[1] ?? 6000), every = Number(args[2] ?? 250);
  let fc = 0, fp = 0, nf = 0, eggs = 0, ld = 0;
  sim.events.on('feed', (e) => { if (e.receiverId === col.queenId) { fc += e.c; fp += e.p; nf++; } });
  sim.events.on('egg-laid', () => { eggs++; });
  const carers = () => st.ants.filter((a) => a.alive && a.colony === cid && a.task === 'queen-care').map((a) => `${a.state}:${(a.cropC).toFixed(2)}/${a.cropP.toFixed(2)}`).join(' ');
  for (let t = 0; t <= n; t++) {
    if (t % every === 0) {
      const q = sim.stores.ants.get(col.queenId)!, qs = q.queen!;
      const acc = col.core?.acc ?? {};
      console.log(`t${st.tick} h${((st.tick % 6000) / 250).toFixed(1)} gut c${qs.gut.c.toFixed(3)} p${qs.gut.p.toFixed(3)} credit ${queenProteinCredit(q).toFixed(3)} wants ${queenWantsFood(q)} permit ${layingProteinPermitted(sim, col)} [${col.starvationStage} daysP ${daysOfStock(col).p.toFixed(2)} hunger ${cycleCensus(sim, col).meanLarvalHunger.toFixed(2)} larvae ${cycleCensus(sim, col).larvae} nurses ${cycleCensus(sim, col).nurses} winter ${winterReserveShort(sim, col, cycleCensus(sim, col).workers)}] release ${layingReleaseShare(sim, col).toFixed(2)} pot ${(acc['lay.potential'] ?? 0).toFixed(1)} temp ${(acc['lay.temp'] ?? 0).toFixed(2)} budget ${qs.eggBudget.toFixed(2)} canLay ${canLay(sim, q)} storesP ${col.stores.p.toFixed(2)} needP ${(acc['lay.broodNeedP'] ?? -1)} | feeds ${nf} c${fc.toFixed(3)} p${fp.toFixed(3)} eggs ${eggs} | qstate ${q.state} ${q.action?.id ?? '-'} | carers ${carers()}`);
      fc = fp = nf = eggs = 0; ld++;
    }
    sim.tick();
  }
}
