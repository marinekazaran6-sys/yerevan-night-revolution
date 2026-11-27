import type { CarState } from '../shared/types';
import { GRID, BOUNDS, landmarks } from '../shared/world';
import type { Race } from './races';
export class HUD {
    private speed: HTMLElement;
    private nitro: HTMLElement;
    private stats: HTMLElement;
    private map: HTMLCanvasElement;
    private rpm: HTMLElement; private gear: HTMLElement;
    constructor(root: HTMLElement) { root.innerHTML = '<div class="brand">YEREVAN <small>NIGHT REVOLUTION</small></div><canvas id="minimap" width="180" height="180"></canvas><div id="race-stat"></div><div class="dash"><div id="speed">000</div><small>КМ/Ч · <b id="gear">1</b> GEAR</small><div class="meter"><i id="rpm"></i></div><small>NOS</small><div class="meter"><i id="nos"></i></div></div>'; this.speed = root.querySelector('#speed')!; this.nitro = root.querySelector('#nos')!; this.stats = root.querySelector('#race-stat')!; this.map = root.querySelector('#minimap')!; this.rpm = root.querySelector('#rpm')!;this.gear=root.querySelector('#gear')!; }
    update(s: CarState, r: Race, others: CarState[]) { this.speed.textContent = Math.round(s.speed).toString().padStart(3, '0'); this.gear.textContent=String(Math.min(6,Math.floor(s.speed/48)+1));this.nitro.style.width = `${s.nitro}%`; this.rpm.style.width = `${Math.min(100, 20 + (s.speed % 55) / 55 * 80)}%`; this.stats.textContent = `${r.mode === 'free' ? 'СВОБОДНЫЙ ЗАЕЗД' : r.mode === 'drift' ? 'ДРИФТ ' + Math.floor(r.finalScore ?? s.score) : r.mode === 'circuit' ? `КРУГ ${r.lap}/3` : `КП ${Math.min(r.checkpoint, r.route.length - 1)}/${r.route.length - 1}`} · ${r.elapsed.toFixed(1)} с${r.rank ? ` · ПОЗ ${r.rank}/${r.total}` : ''}${r.finished ? ' · ФИНИШ' : ''}`; const c = this.map.getContext('2d')!; const map = (n: number) => (n + BOUNDS) / (BOUNDS * 2) * 180; c.clearRect(0, 0, 180, 180); c.strokeStyle = '#536076'; c.lineWidth = 6; for (const p of GRID) {
        c.beginPath();
        c.moveTo(map(p), 0);
        c.lineTo(map(p), 180);
        c.moveTo(0, map(p));
        c.lineTo(180, map(p));
        c.stroke();
    } if (r.mode === 'sprint' || r.mode === 'circuit') {
        c.strokeStyle = '#faab50';
        c.lineWidth = 2;
        c.beginPath();
        r.route.forEach((p, i) => i ? c.lineTo(map(p.x), map(p.z)) : c.moveTo(map(p.x), map(p.z)));
        c.stroke();
    } for (const o of others) {
        c.fillStyle = '#ffb241';
        c.fillRect(map(o.position.x) - 2, map(o.position.z) - 2, 4, 4);
    } for(const p of landmarks){c.fillStyle='#aaa17a';c.fillRect(map(p.x)-1.5,map(p.z)-1.5,3,3);} c.save();c.translate(map(s.position.x),map(s.position.z));const fX=2*(s.rotation.x*s.rotation.z+s.rotation.w*s.rotation.y),fZ=1-2*(s.rotation.x*s.rotation.x+s.rotation.y*s.rotation.y);c.rotate(Math.atan2(-fX,fZ));c.fillStyle='#61eaff';c.beginPath();c.moveTo(0,6);c.lineTo(-4,-4);c.lineTo(4,-4);c.closePath();c.fill();c.restore(); }
}
