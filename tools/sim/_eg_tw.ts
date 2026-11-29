import { makeTestSim } from '@/sim/testing/testWorld';
export default async function main() {
  const sim = makeTestSim({ nest: 'small', workers: 12, seed: 5 });
  const st = sim.state;
  const q = st.ants.find((a) => a.caste === 'queen' && a.colony === st.player.colonyId);
  console.log('opening', JSON.stringify(st.player.opening).slice(0, 300));
  console.log('queen', q?.id, 'founding', !!q?.queen?.founding, 'mode', q?.queen?.mode, 'nest', q?.nestId, 'chamber', q?.chamberId);
  const rej: unknown[] = [];
  sim.events.on('command-rejected', (e) => rej.push(e));
  sim.enqueue({ type: 'cheat.completeFounding', workers: 10 });
  for (let i = 0; i < 600; i++) sim.tick();
  console.log('after', JSON.stringify(st.player.opening).slice(0, 300), 'rejected', JSON.stringify(rej));
}
