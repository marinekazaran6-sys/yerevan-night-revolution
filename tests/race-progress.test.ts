import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advance, newProgress, standings } from '../shared/race-progress';
import { sprint, circuit } from '../shared/world';
import type { CarState } from '../shared/types';
const car = (x:number,z:number,score=0):CarState => ({id:'a',model:'m4',color:'#ffffff',position:{x,y:1,z},rotation:{x:0,y:0,z:0,w:1},velocity:{x:0,y:0,z:0},angular:{x:0,y:0,z:0},speed:0,steer:0,nitro:100,boosting:false,drift:0,score,ack:0});
test('Спринт: контрольные точки только по порядку',()=>{
 const p=newProgress('a'); const end=sprint.at(-1)!; advance('sprint',p,car(end.x,end.z),1); assert.equal(p.checkpoint,1);
 sprint.slice(1).forEach((q,i)=>advance('sprint',p,car(q.x,q.z),i+2)); assert.equal(p.finishedAt,5);
 advance('sprint',p,car(0,0),60); assert.equal(p.finishedAt,5);
});
test('Кольцо: ровно три круга',()=>{
 const p=newProgress('a'); for(let lap=1;lap<=3;lap++){circuit.slice(1).forEach((q,i)=>advance('circuit',p,car(q.x,q.z),lap*10+i)); if(lap<3){assert.equal(p.lap,lap+1);assert.equal(p.finishedAt,null);}}
 assert.equal(p.lap,3);assert.notEqual(p.finishedAt,null);
});
test('Дрифт: результат фиксируется по истечении 90 секунд',()=>{
 const p=newProgress('a');advance('drift',p,car(0,0,500),89.9);assert.equal(p.finishedAt,null);advance('drift',p,car(0,0,600),90);advance('drift',p,car(0,0,9999),91);assert.equal(p.score,600);assert.equal(p.finishedAt,90);
});
test('Позиции: финиш, прогресс и расстояние до точки',()=>{
 const a=newProgress('a'),b=newProgress('b'),c=newProgress('c'); a.finishedAt=20;b.checkpoint=3;b.distance=4;c.checkpoint=3;c.distance=8;assert.deepEqual(standings('sprint',[c,b,a]).map(p=>p.id),['a','b','c']);b.finishedAt=15;assert.deepEqual(standings('sprint',[c,b,a]).map(p=>p.id),['b','a','c']);
});
test('Дрифт: рейтинг по очкам; свободный режим без ранга',()=>{
 const a=newProgress('a'), b=newProgress('b');a.score=20;b.score=100;assert.deepEqual(standings('drift',[a,b]).map(p=>p.rank),[1,2]);assert.equal(standings('drift',[a,b])[0].id,'b');assert.ok(standings('free',[a,b]).every(p=>p.rank===0));
});
