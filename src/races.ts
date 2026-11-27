import type { CarState, Mode, RaceProgress } from '../shared/types';
import { circuit, sprint } from '../shared/world';
export class Race {
    mode: Mode = 'free';
    start = 0;
    checkpoint = 1;
    lap = 1;
    finished = false;
    private finishTime:number|null=null;
    private finishScore:number|null=null;
    rank = 0;
    total = 0;
    serverElapsed: number | null = null;
    serverScore: number | null = null;
    apply(p: RaceProgress, elapsed: number, total: number) { this.checkpoint = p.checkpoint; this.lap = p.lap; this.finished = p.finishedAt !== null; this.rank = p.rank; this.total = total; this.serverElapsed = p.finishedAt ?? elapsed; this.serverScore = p.score; }
    set(mode: Mode) { this.mode = mode; this.start = performance.now(); this.checkpoint = 1; this.lap = 1; this.finished = false; this.rank = 0; this.total = 0; this.serverElapsed = null; this.serverScore = null; this.finishTime=null;this.finishScore=null; }
    get route() { return this.mode === 'sprint' ? sprint : circuit; }
    get next() { return this.route[this.checkpoint]; }
    update(s: CarState) { if (this.finished || this.mode === 'free')
        return; if (this.mode === 'drift') {
        if (this.elapsed >= 90){this.finished=true;this.finishTime=90;this.finishScore=s.score;this.record();}
        return;
    } const p = this.next; if (p && Math.hypot(s.position.x - p.x, s.position.z - p.z) < 11) {
        this.checkpoint++;
        if (this.checkpoint >= this.route.length) {
            if (this.mode === 'circuit' && this.lap < 3) {
                this.lap++;
                this.checkpoint = 1;
            }
            else {this.finishTime=this.elapsed;this.finished=true;this.record();}
        }
    } }
    get elapsed() { return this.serverElapsed ?? this.finishTime ?? (performance.now() - this.start) / 1000; }
    get finalScore(){return this.serverScore??this.finishScore;}
    private record(){try{const data=JSON.parse(localStorage.getItem('ynr-records-v4')||'{}');const value=this.mode==='drift'?(this.finishScore??0):this.elapsed;const old=data[this.mode];if(typeof old!=='number'||(this.mode==='drift'?value>old:value<old))data[this.mode]=value;localStorage.setItem('ynr-records-v4',JSON.stringify(data));}catch{}}
}
