import type { CarState, Mode, RaceProgress } from './types';
import { circuit, sprint } from './world';
export const newProgress = (id: string): RaceProgress => ({ id, checkpoint: 1, lap: 1, score: 0, finishedAt: null, distance: 0, rank: 0 });
// Контрольные точки и результат вычисляются на сервере.
export function advance(mode: Mode, p: RaceProgress, s: CarState, elapsed: number) {
  if (p.finishedAt !== null) return;
  p.score = Math.floor(s.score);
  if (mode === 'free') return;
  if (mode === 'drift') { if (elapsed >= 90) p.finishedAt = 90; return; }
  const route = mode === 'sprint' ? sprint : circuit;
  const target = route[p.checkpoint];
  if (!target) return;
  p.distance = Math.hypot(s.position.x - target.x, s.position.z - target.z);
  if (p.distance >= 11) return;
  p.checkpoint++;
  if (p.checkpoint >= route.length) {
    if (mode === 'circuit' && p.lap < 3) { p.lap++; p.checkpoint = 1; }
    else { p.finishedAt = elapsed; return; }
  }
  const next = route[p.checkpoint];
  p.distance = Math.hypot(s.position.x - next.x, s.position.z - next.z);
}
export function standings(mode: Mode, values: Iterable<RaceProgress>): RaceProgress[] {
  const list = Array.from(values, p => ({ ...p }));
  list.sort((a,b) => {
    if (mode === 'drift') return b.score - a.score || a.id.localeCompare(b.id);
    if (mode === 'free') return a.id.localeCompare(b.id);
    if (a.finishedAt !== null || b.finishedAt !== null) return (a.finishedAt ?? Infinity) - (b.finishedAt ?? Infinity);
    return b.lap - a.lap || b.checkpoint - a.checkpoint || a.distance - b.distance || a.id.localeCompare(b.id);
  });
  return list.map((p,i) => ({ ...p, rank: mode === 'free' ? 0 : i+1 }));
}
