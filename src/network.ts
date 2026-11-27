import { io, type Socket } from 'socket.io-client';
import type { ClientEvents, ServerEvents, Result } from '../shared/protocol';
import type { CarState, Input, Mode, Room, Snapshot } from '../shared/types';
import * as T from 'three';
export class Network {
    socket: Socket<ServerEvents, ClientEvents>;
    room: Room | null = null;
    id = '';
    private clockOffset = 0;
    serverNow() { return Date.now() + this.clockOffset; }
    onSession: () => void = () => {};
    onLost: () => void = () => {};
    snapshots: Snapshot[] = [];
    onRoom: (r: Room) => void = () => { };
    onChat: (name: string, message: string) => void = () => { };
    onStatus: (s: string) => void = () => { };
    onSnapshot: (s: Snapshot) => void = () => { };
    private token = localStorage.getItem('ynr-token') || Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    private lastJoin: {
        code: string;
        name: string;
        model: string;
        color: string;
    } | null = null;
    constructor() { localStorage.setItem('ynr-token', this.token); this.socket = io({ autoConnect: false, reconnection: true }); this.socket.on('room:update', r => { if (this.room?.code !== r.code) return; this.clockOffset = r.serverTime - Date.now(); this.room = r; this.onRoom(r); }); this.socket.on('world:snapshot', s => { if (!this.id || !s.cars.some(c => c.id === this.id)) return; if ((this.snapshots.at(-1)?.tick ?? -1) >= s.tick) return; this.snapshots.push({ ...s, time: performance.now() }); if (this.snapshots.length > 30)
        this.snapshots.shift(); this.onSnapshot(s); }); this.socket.on('room:chat', d => this.onChat(d.name, d.message)); this.socket.on('room:error', this.report); this.socket.on('disconnect', () => { this.snapshots = []; this.onLost(); this.onStatus('Соединение потеряно'); }); this.socket.on('connect_error', () => this.onStatus('Сервер недоступен')); this.socket.on('connect', () => { this.onStatus('Подключено'); if (this.lastJoin)
        this.requestJoin(this.lastJoin.code, this.lastJoin.name, this.lastJoin.model, this.lastJoin.color); }); }
    private report = (s: string) => this.onStatus(s);
    private accept(r: Result, name: string, model: string, color: string) { if (!r.ok || !r.room || !r.id) {
        this.onStatus(r.error || 'Ошибка входа'); if (this.lastJoin) { this.lastJoin = null; this.room = null; this.id = ''; this.snapshots = []; this.onLost(); }
        return;
    } this.snapshots = []; this.id = r.id; this.room = r.room; this.clockOffset = r.room.serverTime - Date.now(); this.onSession(); this.lastJoin = { code: r.room.code, name, model, color }; this.onRoom(r.room); }
    create(name: string, mode: Mode, model: string, color: string) { this.lastJoin = null; this.socket.connect(); this.socket.timeout(45000).emit('room:create', { name, mode, model, color, token: this.token }, (err, r) => err ? this.onStatus('Сервер не ответил') : this.accept(r, name, model, color)); }
    join(code: string, name: string, model: string, color: string) { this.socket.connect(); this.requestJoin(code, name, model, color); }
    private requestJoin(code: string, name: string, model: string, color: string) { this.socket.timeout(45000).emit('room:join', { code, name, model, color, token: this.token }, (err, r) => err ? this.onStatus('Сервер не ответил') : this.accept(r, name, model, color)); }
    ready(r: boolean) { if(this.socket.connected && this.id) this.socket.emit('room:ready', r); }
    chat(s: string) { if(this.socket.connected && this.id) this.socket.emit('room:chat', s); }
    input(i: Input) { if (this.socket.connected && this.id)
        this.socket.volatile.emit('car:input', i); }
    leave() { this.lastJoin = null; if(this.socket.connected) this.socket.emit('room:leave'); this.socket.disconnect(); this.room = null; this.id = ''; this.snapshots = []; }
    remote(): CarState[] { if (!this.snapshots.length)
        return []; const t = performance.now() - 100; let a = this.snapshots[0], b = this.snapshots[this.snapshots.length - 1]; for (let i = 1; i < this.snapshots.length; i++) {
        if (this.snapshots[i].time >= t) {
            a = this.snapshots[i - 1];
            b = this.snapshots[i];
            break;
        }
    } const f = Math.min(1, Math.max(0, (t - a.time) / Math.max(1, b.time - a.time))); return b.cars.filter(c => c.id !== this.id).map(c => { const p = a.cars.find(x => x.id === c.id); if (!p || Math.hypot(c.position.x - p.position.x, c.position.z - p.position.z) > 25)
        return c; const q = new T.Quaternion(p.rotation.x, p.rotation.y, p.rotation.z, p.rotation.w).slerp(new T.Quaternion(c.rotation.x, c.rotation.y, c.rotation.z, c.rotation.w), f); return { ...c, rotation: { x: q.x, y: q.y, z: q.z, w: q.w }, position: { x: T.MathUtils.lerp(p.position.x, c.position.x, f), y: T.MathUtils.lerp(p.position.y, c.position.y, f), z: T.MathUtils.lerp(p.position.z, c.position.z, f) }, steer: T.MathUtils.lerp(p.steer, c.steer, f) }; }); }
}
