import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoom,addPlayer,apply,view,specialRoleFor,assignSpecialRoles} from '../server/engine.js';
function setup(phantom=true){
 const r=createRoom('ABC234','a','A',100000);for(const token of ['b','c','d','e'])addPlayer(r,token,token,100000);
 apply(r,'a',{type:'start',seq:1},100000);r.players.forEach(p=>p.seen=105000);for(const p of r.players)apply(r,p.token,{type:'sync',seq:p.seq+1},105000);
 const killer=r.players.find(p=>p.impostor);r.players.forEach(p=>p.impostor=p===killer);const crew=r.players.filter(p=>!p.impostor);
 r.players.forEach(p=>{p.specialRole=null;p.x=650;p.y=400});killer.specialRole=phantom?'phantom':null;killer.x=460;killer.y=350;killer.cooldown=0;crew[0].x=480;crew[0].y=350;crew[1].specialRole='noisemaker';
 return {r,killer,crew,now:105000};
}
function kill(g){for(let i=0;i<1;i++){g.now+=200;g.r.players.forEach(p=>p.seen=g.now);apply(g.r,g.killer.token,{type:'sync',seq:g.killer.seq+1,input:{action:true}},g.now);}}
test('exactly half of coin outcomes grant each appropriate special role',()=>{
 for(const imp of [true,false]){const roles=Array.from({length:256},(_,i)=>specialRoleFor(imp,i));assert.equal(roles.filter(Boolean).length,128);assert.ok(roles.every(role=>role===null||role===(imp?'phantom':'noisemaker')));}
});
test('phantom disappears only for other viewers for 15 seconds; one-time noise arrow stays private',()=>{
 const g=setup();kill(g);const {r,killer,crew}=g;
 assert.equal(crew[0].alive,false);assert.equal(killer.invisibleUntil-killer.cooldown,5);assert.ok(killer.invisibleUntil-r.clock>14.7);
 assert.ok(view(r,killer,g.now).players.some(p=>p.id===killer.id));
 assert.ok(!view(r,crew[1],g.now).players.some(p=>p.id===killer.id));
 assert.equal(view(r,crew[1],g.now).me.bodyAlert.id,crew[0].id);assert.equal(view(r,crew[2],g.now).me.bodyAlert,null);
 assert.ok(view(r,crew[1],g.now).players.every(p=>!Object.hasOwn(p,'specialRole')));
 const firstAlert=crew[1].bodyAlert.id;r.clock=killer.invisibleUntil;
 assert.ok(view(r,crew[1],g.now).players.some(p=>p.id===killer.id));
 killer.x=600;killer.y=400;killer.latched=false;killer.cooldown=0;crew[2].x=620;crew[2].y=400;crew[1].x=440;crew[1].y=350;
 kill(g);assert.equal(crew[2].alive,false);assert.equal(crew[1].bodyAlert.id,firstAlert);
 // Reporting clears the arrow and invisibility, without replenishing the alert.
 crew[1].x=480;crew[1].y=350;for(let i=0;i<4;i++){g.now+=200;r.players.forEach(p=>p.seen=g.now);apply(r,crew[1].token,{type:'sync',seq:crew[1].seq+1,input:{action:true}},g.now);}
 assert.equal(r.phase,'meeting');assert.equal(killer.invisibleUntil,0);assert.equal(crew[1].bodyAlert,null);assert.equal(crew[1].noiseUsed,true);
});
test('standard impostors never become invisible after a kill',()=>{const g=setup(false);g.crew[1].specialRole=null;kill(g);assert.equal(g.killer.invisibleUntil,0);assert.equal(g.crew[1].bodyAlert,null);assert.ok(view(g.r,g.crew[1],g.now).players.some(p=>p.id===g.killer.id));});

test('special roles never repeat, at most one impostor gets one, and failed rolls give no abilities',()=>{
 const players=Array.from({length:15},(_,i)=>({impostor:i<3}));assignSpecialRoles(players,()=>0);
 assert.equal(players.filter(p=>p.impostor&&p.specialRole).length,1);
 assert.deepEqual(players.filter(p=>!p.impostor&&p.specialRole).map(p=>p.specialRole).sort(),['noisemaker','scientist']);
 const assigned=players.map(p=>p.specialRole).filter(Boolean);assert.equal(new Set(assigned).size,assigned.length);
 assignSpecialRoles(players,()=>255);assert.ok(players.every(p=>p.specialRole===null));
});
test('Scientist alone receives vitals with no locations or roles, including invisible and dead players',()=>{
 const g=setup(),scientist=g.crew[1];scientist.specialRole='scientist';kill(g);
 const vitals=view(g.r,scientist,g.now).me.vitals;assert.equal(vitals.length,5);
 assert.equal(vitals.find(p=>p.name===g.crew[0].name).alive,false);
 assert.equal(vitals.find(p=>p.name===g.killer.name).alive,true);
 assert.ok(vitals.every(p=>Object.keys(p).sort().join(',')==='alive,color,name'));
 assert.equal(view(g.r,g.crew[2],g.now).me.vitals,null);
});
