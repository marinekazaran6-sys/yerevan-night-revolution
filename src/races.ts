import type { CarState, Mode, RaceProgress } from '../shared/types';
import { circuit, sprint } from '../shared/world';
export class Race {
    mode: Mode = 'free';
    start = 0;
    checkpoint = 1;
    lap = 1;
    finished = false;
    rank = 0;
    total = 0;
    serverElapsed: number | null = null;
    serverScore: number | null = null;
    apply(p: RaceProgress, elapsed: number, total: number) { this.checkpoint = p.checkpoint; this.lap = p.lap; this.finished = p.finishedAt !== null; this.rank = p.rank; this.total = total; this.serverElapsed = p.finishedAt ?? elapsed; this.serverScore = p.score; }
    set(mode: Mode) { this.mode = mode; this.start = performance.now(); this.checkpoint = 1; this.lap = 1; this.finished = false; this.rank = 0; this.total = 0; this.serverElapsed = null; this.serverScore = null; }
    get route() { return this.mode === 'sprint' ? sprint : circuit; }
    get next() { return this.route[this.checkpoint]; }
    update(s: CarState) { if (this.finished || this.mode === 'free')
        return; if (this.mode === 'drift') {
        if (this.elapsed >= 90)
            this.finished = true;
        return;
    } const p = this.next; if (p && Math.hypot(s.position.x - p.x, s.position.z - p.z) < 11) {
        this.checkpoint++;
        if (this.checkpoint >= this.route.length) {
            if (this.mode === 'circuit' && this.lap < 3) {
                this.lap++;
                this.checkpoint = 1;
            }
            else
                this.finished = true;
        }
    } }
    get elapsed() { return this.serverElapsed ?? (performance.now() - this.start) / 1000; }
}
