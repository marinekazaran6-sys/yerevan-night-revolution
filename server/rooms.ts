import { randomBytes, randomUUID } from 'node:crypto';
import type { Server, Socket } from 'socket.io';
import { Simulation, type SimCar } from '../shared/simulation';
import { neutral, type Mode, type Input, type Player, type Room, type Snapshot, type RaceProgress } from '../shared/types';
import type { ClientEvents, ServerEvents, Result } from '../shared/protocol';
import { newProgress, advance, standings } from '../shared/race-progress';
import { createSchema, joinSchema, inputSchema, chatSchema, RateLimit } from './validation';

type IO = Server<ClientEvents, ServerEvents>;
type Peer = Socket<ClientEvents, ServerEvents>;
type Identity = { name: string; model: string; color: string; token: string };
type Member = { player: Player; token: string; socketId: string | null; disconnectedAt: number; slot: number; car: SimCar; lastInputAt: number; seq: number; progress: RaceProgress };
type Lobby = { code: string; mode: Mode; members: Map<string,Member>; simulation: Simulation; startAt: number | null; tick: number; createdAt: number; };
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const error = (message: string): Result => ({ ok: false, error: message });
const MAX_PLAYERS = 8, MAX_ROOMS = 20, RECONNECT_MS = 30_000, INPUT_TIMEOUT = 350;

export class Rooms {
  private rooms = new Map<string,Lobby>();
  private sessions = new Map<string,{ room: Lobby; member: Member }>();
  constructor(private io: IO) {}
  get count() { return this.rooms.size; }
  private code() { let s: string; do { s = Array.from(randomBytes(6), x => alphabet[x % alphabet.length]).join(''); } while (this.rooms.has(s)); return s; }
  private info(r: Lobby): Room { return { code: r.code, mode: r.mode, players: Array.from(r.members.values(), m => ({ ...m.player })), startAt: r.startAt, serverTime: Date.now() }; }
  private broadcast(r: Lobby) { this.io.to(r.code).emit('room:update', this.info(r)); }
  private drop(r: Lobby, m: Member) {
    if (m.socketId) { const s = this.io.sockets.sockets.get(m.socketId); if (s) void s.leave(r.code); this.sessions.delete(m.socketId); }
    r.simulation.remove(m.player.id); r.members.delete(m.player.id);
    if (r.members.size === 0) { r.simulation.dispose(); this.rooms.delete(r.code); return; }
    if (r.startAt !== null && r.startAt > Date.now()) { r.startAt = null; for (const v of r.members.values()) v.player.ready = false; }
    this.broadcast(r);
  }
  private attach(s: Peer, r: Lobby, m: Member): Result {
    if (m.socketId && m.socketId !== s.id) return error('Этот игрок уже подключён');
    if (!m.socketId) { m.seq = 0; m.car.ack = 0; m.car.input = neutral(); }
    m.socketId = s.id; m.player.connected = true; m.disconnectedAt = 0; m.lastInputAt = Date.now();
    this.sessions.set(s.id, { room:r, member:m }); void s.join(r.code);
    return { ok:true, room:this.info(r), id:m.player.id };
  }
  private add(s: Peer, r: Lobby, data: Identity): Result {
    const slot = Array.from({length:MAX_PLAYERS}, (_,i)=>i).find(i=> !Array.from(r.members.values()).some(m=>m.slot===i));
    if (slot === undefined) return error('Комната заполнена');
    const id = randomUUID();
    const m: Member = { player:{id, name:data.name, model:data.model, color:data.color, ready:false, connected:false}, token:data.token, socketId:null, disconnectedAt:0, slot, car:r.simulation.add(id,data.model,data.color,slot), lastInputAt:0, seq:0, progress:newProgress(id) };
    r.members.set(id,m); return this.attach(s,r,m);
  }
  private startIfReady(r: Lobby) {
    if (r.startAt !== null) return;
    const players = [...r.members.values()];
    if (players.length < (r.mode === 'free' ? 1 : 2) || !players.every(m=>m.player.ready && m.player.connected)) return;
    r.startAt = Date.now() + 3000;
    for (const m of players) { m.car.reset(); m.car.nitro=100; m.car.score=0; m.car.drift=0; m.progress=newProgress(m.player.id); m.car.input=neutral(); }
  }
  connect(s: Peer) {
    const limiter = new RateLimit();
    const reply = (ack: unknown, result: Result) => { if (typeof ack === 'function') (ack as (r:Result)=>void)(result); };
    const announce = (ack:unknown, result:Result) => { reply(ack,result); const session=this.sessions.get(s.id); if(result.ok && session) this.broadcast(session.room); };
    s.on('room:create', (data, ack) => {
      if (typeof ack !== 'function') return;
      if (!limiter.allow('room', 5, 10_000)) return reply(ack,error('Слишком много запросов'));
      const parsed=createSchema.safeParse(data); if(!parsed.success) return reply(ack,error('Некорректные параметры комнаты'));
      if(this.sessions.has(s.id)) return reply(ack,error('Сначала выйди из текущей комнаты'));
      if(this.rooms.size>=MAX_ROOMS) return reply(ack,error('Сервер заполнен'));
      const r:Lobby={code:this.code(),mode:parsed.data.mode,members:new Map(),simulation:new Simulation(),startAt:null,tick:0,createdAt:Date.now()};
      this.rooms.set(r.code,r); announce(ack,this.add(s,r,parsed.data));
    });
    s.on('room:join', (data,ack)=> {
      if(typeof ack !== 'function') return;
      if(!limiter.allow('room',5,10_000)) return reply(ack,error('Слишком много запросов'));
      const parsed=joinSchema.safeParse(data); if(!parsed.success) return reply(ack,error('Неверный код или параметры'));
      const r=this.rooms.get(parsed.data.code); if(!r) return reply(ack,error('Комната не найдена или закрыта'));
      const current=this.sessions.get(s.id); if(current && current.room!==r) return reply(ack,error('Сначала выйди из текущей комнаты'));
      const existing=[...r.members.values()].find(m=>m.token===parsed.data.token);
      if(existing) return announce(ack,this.attach(s,r,existing));
      if(current) return reply(ack,error('Ты уже в этой комнате'));
      if(r.startAt!==null) return reply(ack,error('Заезд уже начался'));
      announce(ack,this.add(s,r,parsed.data));
    });
    s.on('room:ready', value=> {
      const x=this.sessions.get(s.id); if(!x || typeof value!=='boolean' || !limiter.allow('ready',8,5000)) return;
      if(x.room.startAt!==null) return; x.member.player.ready=value; this.startIfReady(x.room); this.broadcast(x.room);
    });
    s.on('room:chat', value=> {
      const x=this.sessions.get(s.id); if(!x || !limiter.allow('chat',5,5000)) return;
      const p=chatSchema.safeParse(value); if(p.success) this.io.to(x.room.code).emit('room:chat',{name:x.member.player.name,message:p.data});
    });
    s.on('car:input', value=> {
      const x=this.sessions.get(s.id); if(!x || x.room.startAt===null || Date.now()<x.room.startAt || !limiter.allow('input',90,1000)) return;
      const p=inputSchema.safeParse(value); if(!p.success || p.data.seq<=x.member.seq) return;
      x.member.seq=p.data.seq; x.member.lastInputAt=Date.now(); x.member.car.input=p.data;
    });
    s.on('room:leave', ()=> { const x=this.sessions.get(s.id); if(x) this.drop(x.room,x.member); });
    s.on('disconnect', ()=> {
      const x=this.sessions.get(s.id); if(!x) return; this.sessions.delete(s.id);
      const {room:r, member:m}=x; m.socketId=null; m.player.connected=false; m.disconnectedAt=Date.now(); m.car.input={...neutral(),seq:m.seq};
      if(r.startAt===null || r.startAt>Date.now()) { r.startAt=null; for(const v of r.members.values()) v.player.ready=false; }
      this.broadcast(r);
    });
  }
  step(now = Date.now()) {
    for (const r of this.rooms.values()) {
      for(const m of [...r.members.values()]) if(!m.socketId && now-m.disconnectedAt>RECONNECT_MS) this.drop(r,m);
      if(!this.rooms.has(r.code)) continue;
      // Независимый от числа пакетов фиксированный шаг физики.
      const active=r.startAt!==null && now>=r.startAt;
      const elapsed=active ? (now-r.startAt!)/1000 : 0;
      for(const m of r.members.values()) {
        if(!active || !m.socketId || now-m.lastInputAt>INPUT_TIMEOUT) m.car.input={...neutral(),seq:m.seq};
      }
      if(active) {
        r.simulation.step();
        for(const m of r.members.values()) advance(r.mode,m.progress,m.car.state(),elapsed);
      }
      r.tick++;
      if(r.tick%3===0) {
        const snapshot:Snapshot={tick:r.tick,time:now,cars:[...r.members.values()].map(m=>m.car.state()),progress:standings(r.mode,[...r.members.values()].map(m=>m.progress)),elapsed};
        this.io.to(r.code).volatile.emit('world:snapshot',snapshot);
      }
    }
  }
  close() { for(const r of this.rooms.values()) r.simulation.dispose(); this.rooms.clear(); this.sessions.clear(); }
}
