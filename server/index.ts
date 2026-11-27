import 'dotenv/config';
import express from 'express';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { Server } from 'socket.io';
import RAPIER from '@dimforge/rapier3d-compat';
import type { ClientEvents, ServerEvents } from '../shared/protocol';
import { Rooms } from './rooms';

async function main() {
  await RAPIER.init();
  const app=express(); app.disable('x-powered-by');
  const http=createServer(app);
  const io=new Server<ClientEvents,ServerEvents>(http,{maxHttpBufferSize:8192,serveClient:false,pingInterval:10000,pingTimeout:20000});
  const rooms=new Rooms(io);
  io.on('connection',socket=>rooms.connect(socket));
  app.get('/api/health',(_req,res)=>res.json({ok:true,version:'0.4.0',rooms:rooms.count,physicsHz:60,networkHz:20}));
  const dist=resolve('dist');
  if(existsSync(resolve(dist,'index.html'))) app.use(express.static(dist));
  app.get('/',(_req,res)=>res.status(200).type('text').send('Сервер запущен. Для игры запусти npm run dev или npm run build.'));
  const port=Number(process.env.PORT || 3001), host=process.env.HOST || '0.0.0.0';
  // Ограничение накопленного времени защищает от спирали перегрузки.
  const frame=1000/60; let last=performance.now(), accumulator=0;
  const timer=setInterval(()=>{const now=performance.now();accumulator+=Math.min(now-last,100);last=now;while(accumulator>=frame){rooms.step();accumulator-=frame;}},5);
  const stop=()=>{clearInterval(timer);io.close(()=>{rooms.close();process.exit(0);});};
  process.once('SIGINT',stop);process.once('SIGTERM',stop);
  http.listen(port,host,()=>console.log(`YEREVAN server: http://${host}:${port}`));
}
main().catch(e=>{console.error('Не удалось запустить сервер:',e);process.exit(1);});
