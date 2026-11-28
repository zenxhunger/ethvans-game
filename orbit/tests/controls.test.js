import test from 'node:test';
import assert from 'node:assert/strict';
import {PredictedMovement,advancePosition} from '../web/movement.js';
import {LocalKeyboard,mappedInput} from '../web/input.js';
import {acquireSeatLock,savedSeatForRoom} from '../web/seat.js';
import {createRoom,addPlayer,apply,view} from '../server/engine.js';
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function game(){let now=100000;const room=createRoom('ABC234','a','First',now);addPlayer(room,'b','Second',now);addPlayer(room,'c','Third',now);apply(room,'a',{seq:1,type:'start'},now);now+=5000;room.players.forEach(p=>p.seen=now);apply(room,'a',{seq:2,type:'sync'},now);apply(room,'b',{seq:1,type:'ready'},now);return{room,now};}
function samples(first,count,input={x:1,y:0,action:false},dt=.02){return Array.from({length:count},(_,i)=>({id:first+i,dt,...input}));}
test('local movement responds before a network response, reconciles acknowledged samples, and preserves newer input',()=>{
 const {room}=game(),p=room.players[0],movement=new PredictedMovement();movement.receive(view(room,p));
 for(let i=0;i<20;i++)movement.step({x:1,y:0},.02);
 const expected=p.x+155*.4;assert.ok(Math.abs(movement.position.x-expected)<1e-8);
 const state=view(room,p);state.players[0].x+=155*.2;state.me.inputAck=10;movement.receive(state);
 assert.ok(Math.abs(movement.position.x-expected)<1e-8);assert.equal(movement.pending.length,10);
 assert.equal(movement.rendered().players[0].predicted,true);
 // Outage prediction is bounded, not unlimited drifting.
 for(let i=0;i<200;i++)movement.step({x:1,y:0},.02);
 assert.ok(movement.pending.reduce((sum,s)=>sum+s.dt,0)<.73);
});
test('input batches preserve taps between requests, do not move other seats, and cannot be replayed',()=>{
 const {room,now}=game(),p=room.players[0],other=room.players[1],x=p.x,ox=other.x;
 const command={seq:3,type:'sync',inputEpoch:room.inputEpoch,samples:[...samples(1,5),...samples(6,5,{x:0,y:0})]};
 apply(room,'a',command,now+200);assert.ok(Math.abs(p.x-x-15.5)<1e-8);assert.equal(other.x,ox);assert.equal(p.inputAck,10);
 apply(room,'a',{...command,seq:4},now+300);assert.ok(Math.abs(p.x-x-15.5)<1e-8);
});
test('server time bounds movement; stale meeting inputs cannot move a player',()=>{
 const {room,now}=game(),p=room.players[0],x=p.x;
 apply(room,'a',{seq:3,type:'sync',inputEpoch:room.inputEpoch,samples:samples(1,40,{x:1,y:0},.05)},now+100);
 assert.ok(p.x-x<=31.001);
 const before=p.x;room.inputEpoch++;
 apply(room,'a',{seq:4,type:'sync',inputEpoch:room.inputEpoch-1,samples:samples(41,10)},now+300);assert.equal(p.x,before);
});
test('an existing room without new protocol fields accepts upgraded players',()=>{
 const {room,now}=game(),p=room.players[0];delete room.inputEpoch;delete p.inputAt;delete p.inputCredit;delete p.inputAck;
 const x=p.x;apply(room,'a',{seq:3,type:'sync',inputEpoch:0,samples:samples(1,5)},now+100);assert.ok(p.x>x);
});
test('server rejects another window using the same seat before exposing its role; refresh can detach and resume',()=>{
 const {room,now}=game();apply(room,'a',{seq:3,type:'sync',clientId:'window-one'},now+100);
 assert.throws(()=>apply(room,'a',{seq:4,type:'sync',clientId:'window-two'},now+200),e=>e.code==='SEAT_IN_USE');
 assert.equal(room.players[0].controllerId,'window-one');
 assert.throws(()=>apply(room,'a',{seq:4,type:'sync'},now+200),e=>e.code==='SEAT_IN_USE');
 apply(room,'a',{type:'detach',clientId:'window-one'},now+300);
 const result=apply(room,'a',{seq:4,type:'sync',clientId:'window-two'},now+350);assert.equal(result.me.id,room.players[0].id);
 assert.ok(!JSON.stringify(result).includes('window-two'));
});
test('crashed windows can recover after the ownership lease expires',()=>{
 const {room,now}=game();apply(room,'a',{seq:3,type:'sync',clientId:'old'},now+100);
 const result=apply(room,'a',{seq:4,type:'sync',clientId:'new'},now+5200);assert.equal(result.me.id,room.players[0].id);
});
test('exclusive seat locks reject copied sessionStorage but allow reload; invite room takes precedence',async()=>{
 const held=new Set();const locks={async request(name,_,callback){if(held.has(name))return callback(null);held.add(name);try{return await callback({name})}finally{held.delete(name)}}};
 const seat={code:'ABC234',id:'player',token:'private'};const original=await acquireSeatLock(seat,locks);const copy=await acquireSeatLock(structuredClone(seat),locks);
 assert.equal(original.acquired,true);assert.equal(copy.acquired,false);original.release();await flush();assert.equal((await acquireSeatLock(seat,locks)).acquired,true);
 assert.equal(savedSeatForRoom(seat,'OTHER2'),null);assert.equal(savedSeatForRoom(seat,'ABC234'),seat);
});
test('one focused window routes simultaneous keys to different local players and releases all keys safely',async()=>{
 let now=1000;const channels=new Set();function channel(){const c={postMessage(data){for(const other of channels)if(c!==other)queueMicrotask(()=>other.onmessage?.({data:structuredClone(data)}))},close(){channels.delete(c)}};channels.add(c);return c;}
 const firstFrames=[],secondFrames=[];
 const first=new LocalKeyboard({clientId:'one',channel:channel(),now:()=>now,onFrame:(input,dt)=>firstFrames.push({input,dt})});
 const second=new LocalKeyboard({clientId:'two',channel:channel(),now:()=>now,onFrame:(input,dt)=>secondFrames.push({input,dt})});
 first.setSeat({code:'ABC234',id:'a',slot:0,name:'First'});second.setSeat({code:'ABC234',id:'b',slot:1,name:'Second'});await flush();assert.equal(first.shared(),true);assert.equal(second.shared(),true);
 first.key('w',true);first.key('ArrowRight',true);now+=16;first.tick(true);await flush();
 assert.deepEqual(firstFrames.at(-1).input,{x:0,y:-1,action:false});assert.deepEqual(secondFrames.at(-1).input,{x:1,y:0,action:false});
 const before=secondFrames.length;second.tick(false);assert.equal(secondFrames.length,before,'background window must not simulate each received frame twice');
 first.release();now+=16;first.tick(true);await flush();assert.deepEqual(secondFrames.at(-1).input,{x:0,y:0,action:false});
 second.setSeat({code:'DIFF22',id:'b',slot:1,name:'Second'});await flush();const received=secondFrames.length;first.key('ArrowRight',true);now+=16;first.tick(true);await flush();assert.equal(secondFrames.length,received);first.close();second.close();
});
test('single-device players can use either WASD or arrows; shared players have independent action keys',()=>{
 assert.deepEqual(mappedInput({ArrowRight:true,' ':true},3,false),{x:1,y:0,action:true});
 assert.deepEqual(mappedInput({w:true,e:true,'/':false},1,true),{x:0,y:0,action:false});
 assert.deepEqual(mappedInput({'/':true},1,true),{x:0,y:0,action:true});
 const bounded=advancePosition({x:100,y:100},{x:-1,y:-1},.05);assert.ok(bounded.x>=86&&bounded.y>=81);
});

 test('touch stick tracks one movement thumb, ignores the action thumb, and cancels cleanly',async()=>{
  const {TouchStick}=await import('../web/touch.js');const stick=new TouchStick();
  assert.equal(stick.start(1),true);assert.equal(stick.start(2),false);
  assert.equal(stick.move(2,50,0,40),null);
  const diagonal=stick.move(1,100,-100,40);assert.ok(Math.hypot(diagonal.x,diagonal.y)<=40.0001);
  assert.deepEqual(mappedInput({...diagonal.input,e:true},0,false),{x:1,y:-1,action:true});
  assert.equal(stick.end(2),false);assert.equal(stick.pointer,1);
  assert.deepEqual(mappedInput(stick.move(1,1,1,40).input,0,false),{x:0,y:0,action:false});
  assert.equal(stick.end(1),true);assert.deepEqual(stick.input,{});
  stick.start(3);stick.move(3,-30,0,40);stick.reset();assert.equal(stick.pointer,null);assert.deepEqual(stick.input,{});
 });
test('small reconciliation errors ease out while death and phase changes reset smoothing',()=>{
 const {room}=game(),movement=new PredictedMovement();const initial=view(room,room.players[0]);movement.receive(initial);
 const correction=structuredClone(initial);correction.players[0].x+=10;movement.receive(correction);
 const shown=movement.rendered(1/60).players[0].x;assert.ok(shown>initial.players[0].x&&shown<correction.players[0].x);
 for(let i=0;i<60;i++)movement.rendered(1/60);assert.ok(Math.abs(movement.rendered().players[0].x-correction.players[0].x)<.01);
 correction.me.alive=false;correction.players[0].alive=false;correction.players[0].x=360;correction.players[0].y=150;movement.receive(correction);movement.step({x:1,y:0},.05);assert.equal(movement.position.x,367.75);
});
