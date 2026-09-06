import test from 'node:test';
import assert from 'node:assert/strict';
import {WORLD,STATIONS,tasksFor} from '../web/map.js';
import {advancePosition} from '../web/movement.js';
import {cameraFor} from '../web/camera.js';
import {createRoom,targetFor} from '../server/engine.js';
test('every expanded room is reachable and exposes a task target',()=>{
 const r=createRoom('ABC234','secret','Explorer'),p=r.players[0];
 for(const station of STATIONS){
  let position={x:550,y:350};
  for(let i=0;i<1000&&Math.hypot(position.x-station.x,position.y-station.y)>5;i++)position=advancePosition(position,{x:Math.sign(station.x-position.x),y:Math.sign(station.y-position.y)},.02);
  assert.ok(Math.hypot(position.x-station.x,position.y-station.y)<5,station.room);
  Object.assign(p,position);assert.equal(targetFor(r,p)?.kind,'task',station.room);
 }
});
test('rotating tasks cover all rooms without duplicate assignments and cameras respect the new edges',()=>{
 const assigned=new Set();for(let round=1;round<=STATIONS.length;round++)for(let slot=0;slot<4;slot++){const tasks=tasksFor(slot,round);assert.equal(new Set(tasks).size,3);tasks.forEach(i=>assigned.add(i));}
 assert.equal(assigned.size,STATIONS.length);
 const edge=cameraFor({x:WORLD.maxX,y:WORLD.maxY},'playing');assert.equal(edge.zoom,2.2);assert.ok(edge.x>1000);assert.ok(edge.y>700);
 const overview=cameraFor(null,'meeting');assert.ok(WORLD.width*overview.zoom<=1100);assert.ok(WORLD.height*overview.zoom<=590);
});
