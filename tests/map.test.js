import test from 'node:test';
import assert from 'node:assert/strict';
import {WORLD,STATIONS,tasksFor,canStand,clearPassage} from '../web/map.js';
import {advancePosition} from '../web/movement.js';
import {cameraFor} from '../web/camera.js';
import {createRoom,targetFor} from '../server/engine.js';
test('corridors connect every task room and meeting spawn',()=>{
 const r=createRoom('ABC234','secret','Explorer'),p=r.players[0];
 const queue=[{x:550,y:350}],visited=new Map([['550,350',null]]);
 for(let i=0;i<queue.length;i++)for(const [dx,dy] of [[10,0],[-10,0],[0,10],[0,-10]]){
   const from=queue[i],to={x:from.x+dx,y:from.y+dy},key=`${to.x},${to.y}`;
   if(visited.has(key)||!canStand(to.x,to.y))continue;
   const actual=advancePosition(from,{x:dx/10,y:dy/10},10/155);
   if(Math.hypot(actual.x-to.x,actual.y-to.y)>.01)continue;
   visited.set(key,from);queue.push(to);
 }
 for(const station of STATIONS){const near=queue.find(p=>Math.hypot(p.x-station.x,p.y-station.y)<12);assert.ok(near,station.room);Object.assign(p,near);assert.equal(targetFor(r,p)?.kind,'task',station.room);}
});
test('walls stop large movement steps and attacks, but doorways allow passage',()=>{
 const blocked=advancePosition({x:100,y:150},{x:-1,y:0},1);assert.ok(blocked.x>=86);assert.ok(canStand(blocked.x,blocked.y));
 const throughDoor=advancePosition({x:190,y:190},{x:0,y:1},.5);assert.ok(throughDoor.y>250);
 assert.equal(clearPassage({x:340,y:150},{x:410,y:150}),false);
 const diagonal=advancePosition({x:100,y:100},{x:-1,y:-1},2);assert.ok(canStand(diagonal.x,diagonal.y));
});
test('rotating tasks cover all rooms without duplicate assignments and cameras respect the new edges',()=>{
 const assigned=new Set();for(let round=1;round<=STATIONS.length;round++)for(let slot=0;slot<4;slot++){const tasks=tasksFor(slot,round);assert.equal(new Set(tasks).size,3);tasks.forEach(i=>assigned.add(i));}
 assert.equal(assigned.size,STATIONS.length);
 const edge=cameraFor({x:WORLD.maxX,y:WORLD.maxY},'playing');assert.equal(edge.zoom,2.2);assert.ok(edge.x>1000);assert.ok(edge.y>700);
 const overview=cameraFor(null,'meeting');assert.ok(WORLD.width*overview.zoom<=1100);assert.ok(WORLD.height*overview.zoom<=590);
});
test('ghosts cross walls without being snapped back, but stay within station bounds',()=>{
 const start={x:100,y:150};const living=advancePosition(start,{x:-1,y:0},.5);const ghost=advancePosition(start,{x:-1,y:0},.5,true);
 assert.ok(living.x>=86);assert.equal(ghost.x,WORLD.minX);
 const voidPosition={x:360,y:150};const moved=advancePosition(voidPosition,{x:1,y:0},.1,true);assert.equal(moved.x,375.5);assert.equal(moved.y,150);
});
