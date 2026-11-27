import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { io, type Socket } from 'socket.io-client';
import type { ServerEvents, ClientEvents, Result } from '../shared/protocol';
import type { Snapshot } from '../shared/types';
const url=process.env.TEST_URL || 'http://127.0.0.1:3001';
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
const connect=()=>new Promise<Socket<ServerEvents,ClientEvents>>((resolve,reject)=>{const s:Socket<ServerEvents,ClientEvents>=io(url,{reconnection:false,timeout:3000});s.once('connect',()=>resolve(s));s.once('connect_error',e=>{s.disconnect();reject(e);});});
const one=await connect();let two:Socket<ServerEvents,ClientEvents>|undefined;
const ids=(name:string)=>({name,model:'m4',color:'#287be8',token:randomBytes(16).toString('hex')});const a=ids('A'),b=ids('B');
try {
 const created:Result=await one.timeout(3000).emitWithAck('room:create',{...a,mode:'sprint'});assert.ok(created.ok && created.room && created.id);const code=created.room.code;
 two=await connect();const joined:Result=await two.timeout(3000).emitWithAck('room:join',{...b,code});assert.ok(joined.ok && joined.id && joined.room?.players.length===2);
 let latest:Snapshot|undefined;one.on('world:snapshot',s=>{latest=s;});one.emit('room:ready',true);two.emit('room:ready',true);await sleep(3500);assert.ok(latest && latest.cars.length===2);
 for(let seq=1;seq<=45;seq++){one.emit('car:input',{throttle:1,brake:0,steer:0,handbrake:false,nitro:false,seq});await sleep(33);}
 assert.ok(latest!.cars.find(c=>c.id===created.id)!.ack>0);assert.ok(latest!.cars.find(c=>c.id===created.id)!.speed>0);
 two.disconnect();await sleep(150);two=await connect();const rejoined:Result=await two.timeout(3000).emitWithAck('room:join',{...b,code});assert.equal(rejoined.id,joined.id);console.log('OK: два игрока, старт, управление, снимки и реконнект');
} finally {one.emit('room:leave');two?.emit('room:leave');await sleep(100);one.disconnect();two?.disconnect();}
