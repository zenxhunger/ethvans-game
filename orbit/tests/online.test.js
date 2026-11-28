import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoom,addPlayer,apply,view,STATIONS} from '../server/engine.js';
import {api,MemoryStore,D1Store} from '../server/api.js';
let now;
function setup(n=4){now=1000000;const r=createRoom('ABC234','token0','One',now);for(let i=1;i<n;i++)addPlayer(r,'token'+i,'Player '+i,now);return r}
function send(r,i,type='sync',extra={},dt=100){if(type==='ready')dt=['reveal','results'].includes(r.phase)?r.phaseRemaining:0;now+=dt;r.players.forEach(p=>p.seen=now);return apply(r,r.players[i].token,{type,seq:r.players[i].seq+1,...extra},now)}
function launch(r){send(r,0,'start');for(let i=0;i<r.players.length;i++)send(r,i,'ready');assert.equal(r.phase,r.players.length===2?'ended':'playing')}
function hold(r,p,seconds){for(let i=0;i<Math.ceil(seconds*10);i++)send(r,r.players.indexOf(p),'sync',{input:{action:true}})}
function release(r,p){send(r,r.players.indexOf(p),'sync',{input:{}})}
test('only host can launch; 2–15 seats; unique names',()=>{const r=setup(15);assert.throws(()=>send(r,1,'start'),/host/);assert.throws(()=>addPlayer(r,'5','Five',now),/full/);const r2=setup(2);assert.throws(()=>addPlayer(r2,'5','One',now),/taken/);launch(r2);assert.equal(r2.players.filter(p=>p.impostor).length,1)});
test('private snapshots hide tokens, other roles, task assignments and votes',()=>{const r=setup();launch(r);for(const p of r.players){const s=view(r,p,now);assert.equal(s.me.impostor,p.impostor);for(const q of s.players){assert.equal(q.token,undefined);assert.equal(q.impostor,undefined);assert.equal(q.tasks,undefined)}assert.ok(!JSON.stringify(s).includes('token0'))}});
test('server bounds movement and rejects spoofed identity and duplicate input',()=>{const r=setup();launch(r);const p=r.players[0],x=p.x;const cmd={seq:p.seq+1,type:'sync',input:{x:99999,y:0},x:9999,impostor:true};now+=100;apply(r,p.token,cmd,now);assert.ok(p.x-x<=15.51);const moved=p.x;apply(r,p.token,cmd,now+100);assert.equal(p.x,moved);assert.throws(()=>apply(r,'wrong',cmd,now),/seat/)});
test('holding action completes only assigned tasks, including ghost tasks; crew task win',()=>{const r=setup();launch(r);const crewmates=r.players.filter(p=>!p.impostor);for(const p of crewmates){const bad=STATIONS.findIndex((_,i)=>!p.tasks.includes(i));Object.assign(p,STATIONS[bad]);hold(r,p,4.2);assert.equal(p.completed.length,0);for(const task of p.tasks){Object.assign(p,STATIONS[task]);release(r,p);hold(r,p,4.2)}p.alive=true;}assert.equal(r.phase,'ended');assert.equal(r.winner,'crew')});
test('attack cooldown, body reports, ghost invisibility and meeting freeze',()=>{const r=setup();launch(r);const imp=r.players.find(p=>p.impostor),victim=r.players.find(p=>!p.impostor);Object.assign(imp,{x:400,y:280});Object.assign(victim,{x:400,y:280});hold(r,imp,.8);assert.equal(victim.alive,true);release(r,imp);r.clock=20;hold(r,imp,.8);assert.equal(victim.alive,false);assert.equal(r.bodies.length,1);assert.ok(!view(r,imp,now).players.some(p=>p.id===victim.id));const reporter=r.players.find(p=>!p.impostor&&p.alive);Object.assign(reporter,{x:400,y:280});hold(r,reporter,.8);assert.equal(r.phase,'meeting');const x=imp.x;send(r,r.players.indexOf(imp),'sync',{input:{x:1,action:true}});assert.equal(imp.x,x)});
function meet(r){const p=r.players[0];Object.assign(p,{x:550,y:300});r.clock=30;release(r,p);hold(r,p,.8);assert.equal(r.phase,'meeting')}
test('meeting chat, locked private votes, ghost restrictions, ties and round recovery',()=>{const r=setup();launch(r);meet(r);send(r,0,'chat',{text:'I saw someone by navigation.'},1000);assert.equal(r.meeting.chat.length,1);send(r,0,'vote',{target:r.players[1].id});assert.throws(()=>send(r,0,'vote',{target:'skip'}),/locked/);assert.equal(view(r,r.players[1],now).meeting.votes,undefined);send(r,1,'vote',{target:r.players[0].id});send(r,2,'vote',{target:r.players[0].id});send(r,3,'vote',{target:r.players[1].id});assert.equal(r.phase,'results');assert.ok(r.players.every(p=>p.alive));r.players.forEach((_,i)=>send(r,i,'ready'));assert.equal(r.phase,'playing');assert.equal(r.bodies.length,0)});
test('vote out impostor wins, final elimination wins, replay clears roles',()=>{const r=setup();launch(r);meet(r);const imp=r.players.find(p=>p.impostor);r.players.forEach((_,i)=>send(r,i,'vote',{target:imp.id}));assert.equal(r.winner,'crew');send(r,0,'lobby');assert.equal(r.phase,'lobby');assert.ok(r.players.every(p=>!p.impostor));launch(r);const killer=r.players.find(p=>p.impostor);r.players.filter(p=>p!==killer).forEach(p=>{Object.assign(killer,{x:400,y:280});Object.assign(p,{x:400,y:280});r.bodies=[];r.clock+=20;release(r,killer);hold(r,killer,.8)});assert.equal(r.winner,'impostor')});
test('disconnect pauses, reconnect preserves seat; long absence ends round',()=>{const r=setup();launch(r);const missing=r.players[1];now+=9000;const before=r.clock;apply(r,r.players[0].token,{seq:++r.players[0].seq,type:'sync'},now);assert.equal(r.paused,true);assert.equal(r.clock,before);r.players.slice(2).forEach(p=>p.seen=now);apply(r,missing.token,{seq:missing.seq+1,type:'sync'},now+100);assert.equal(r.paused,false);assert.equal(r.players[1].id,missing.id);now+=61000;apply(r,r.players[0].token,{seq:r.players[0].seq+1,type:'sync'},now);assert.equal(r.winner,'abandoned')});
test('API: independent clients, concurrent joins/commands, authentication, bad rooms, origin',async()=>{const handler=api(new MemoryStore());const request=async(path,body,token,origin)=>{const response=await handler(new Request('https://orbit.test'+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(origin?{Origin:origin}:{})},body:JSON.stringify(body)}));return{status:response.status,data:await response.json()}};const host=await request('/api/rooms',{name:'Host'});assert.equal(host.status,201);const code=host.data.state.code;const joiners=await Promise.all(Array.from({length:14},(_,i)=>'Joiner '+i).map(name=>request(`/api/rooms/${code}/join`,{name})));assert.ok(joiners.every(j=>j.status===200));const clients=[host,...joiners];const all=await Promise.all(clients.map(c=>request(`/api/rooms/${code}/command`,{seq:1,type:'sync'},c.data.token)));assert.ok(all.every(s=>s.data.players.length===15));assert.equal((await request(`/api/rooms/${code}/command`,{seq:2,type:'sync'},'wrong')).status,401);assert.equal((await request('/api/rooms/ZZZZZZ/join',{name:'A'})).status,404);assert.equal((await request('/api/rooms',{name:'X'},null,'https://evil.test')).status,403);assert.equal((await request(`/api/rooms/${code}/join`,{name:'overflow'})).status,400)});
test('all-ready players resume automatically after a brief disconnection',()=>{const r=setup(3);launch(r);meet(r);send(r,0,'vote',{target:'skip'});send(r,1,'vote',{target:'skip'});send(r,2,'vote',{target:'skip'});r.phaseRemaining=0;now+=9000;apply(r,r.players[0].token,{seq:r.players[0].seq+1,type:'sync'},now);assert.equal(r.paused,true);r.players[2].seen=now;apply(r,r.players[1].token,{seq:r.players[1].seq+1,type:'sync'},now+10);assert.equal(r.phase,'playing');assert.equal(r.paused,false)});
test('D1 storage SQL executes correctly, survives store recreation, and rejects stale writes',async()=>{
  const {DatabaseSync}=await import('node:sqlite');const {readFileSync}=await import('node:fs');const db=new DatabaseSync(':memory:');db.exec(readFileSync('drizzle/0000_premium_meltdown.sql','utf8'));
  const binding = {
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async run() { return {meta: {changes: Number(db.prepare(sql).run(...args).changes)}}; },
            async first() { return db.prepare(sql).get(...args); }
          };
        }
      };
    }
  };
  const store=new D1Store(binding);const r=createRoom('D1TEST','secret','Player');assert.equal(await store.create(r),true);assert.equal(await store.create(r),false);const a=await store.get(r.code),b=await store.get(r.code);a.room.phase='reveal';assert.equal(await store.save(r.code,a.room,a.version),true);assert.equal(await store.save(r.code,b.room,b.version),false);assert.equal((await new D1Store(binding).get(r.code)).room.phase,'reveal');db.close();
});
test('kill cooldown is ten seconds at launch, after kills, and after meetings',()=>{
  const r=setup(5);launch(r);
  const imp=r.players.find(p=>p.impostor),victims=r.players.filter(p=>!p.impostor);
  assert.equal(view(r,imp,now).me.cooldown,10);
  Object.assign(imp,{x:400,y:280});Object.assign(victims[0],{x:400,y:280});
  r.clock=10;for(let n=0;n<10&&victims[0].alive;n++)hold(r,imp,.1);
  assert.equal(victims[0].alive,false);
  const deadline=imp.cooldown;assert.ok(Math.abs(deadline-r.clock-10)<1e-8);
  Object.assign(imp,{x:800,y:280});Object.assign(victims[1],{x:800,y:280});
  release(r,imp);r.clock=deadline-1;hold(r,imp,.8);assert.equal(victims[1].alive,true);
  release(r,imp);r.clock=deadline;hold(r,imp,.8);assert.equal(victims[1].alive,false);
  Object.assign(imp,{x:550,y:300});r.clock+=20;release(r,imp);hold(r,imp,.8);
  assert.equal(r.phase,'meeting');r.players.forEach((p,i)=>{if(p.alive)send(r,i,'vote',{target:'skip'})});
  r.players.forEach((_,i)=>send(r,i,'ready'));assert.equal(r.phase,'playing');
  assert.equal(view(r,imp,now).me.cooldown,10);
});

test('impostor counts scale at every boundary and spawn positions stay walkable',async()=>{
 const {canStand}=await import('../web/map.js');
 for(const n of [2,4,5,7,8,15]){const r=setup(n);launch(r);assert.equal(r.players.filter(p=>p.impostor).length,n>=8?3:n>=5?2:1);assert.equal(new Set(r.players.map(p=>p.color)).size,n);assert.ok(r.players.every(p=>canStand(p.x,p.y)));}
});
test('multiple impostors cannot attack teammates; crew must eject all of them',()=>{
 const r=setup(5);launch(r);const team=r.players.filter(p=>p.impostor);
 r.players.forEach(p=>Object.assign(p,{x:650,y:400}));Object.assign(team[0],{x:430,y:350,cooldown:0});Object.assign(team[1],{x:440,y:350});hold(r,team[0],1);assert.ok(team[1].alive);
 for(const target of team){const caller=r.players.find(p=>!p.impostor&&p.alive);Object.assign(caller,{x:550,y:300,meetings:1});r.clock=r.meetingLock+10;release(r,caller);hold(r,caller,.8);assert.equal(r.phase,'meeting');for(let i=0;i<r.players.length;i++)if(r.players[i].alive)send(r,i,'vote',{target:target.id});if(target===team[0]){assert.equal(r.phase,'results');assert.equal(r.winner,null);for(let i=0;i<r.players.length;i++)send(r,i,'ready');}}
 assert.equal(r.winner,'crew');
});
test('role reveal runs for five seconds and Ready cannot bypass it',()=>{
 const r=setup(3);const start=now;apply(r,r.players[0].token,{type:'start',seq:1},now);
 const tick=(elapsed,type='sync')=>{r.players.forEach(p=>p.seen=start+elapsed);return apply(r,r.players[0].token,{type,seq:r.players[0].seq+1},start+elapsed)};
 tick(100,'ready');assert.equal(r.phase,'reveal');tick(4999);assert.equal(r.phase,'reveal');tick(5000);assert.equal(r.phase,'playing');assert.equal(r.clock,0);assert.equal(r.players[0].cooldown,10);
});
test('meeting results automatically resume after three seconds without ready votes',()=>{
 const r=setup(3);launch(r);meet(r);send(r,0,'vote',{target:'skip'});send(r,1,'vote',{target:'skip'});send(r,2,'vote',{target:'skip'});assert.equal(r.phase,'results');const end=now;
 r.players.forEach(p=>p.seen=end+2999);apply(r,r.players[0].token,{type:'sync',seq:r.players[0].seq+1},end+2999);assert.equal(r.phase,'results');
 r.players.forEach(p=>p.seen=end+3000);apply(r,r.players[0].token,{type:'sync',seq:r.players[0].seq+1},end+3000);assert.equal(r.phase,'playing');assert.ok(r.players.every(p=>!p.ready));
});
test('voting deadline fills missing votes with skip and preserves the result display time',()=>{
 const r=setup(4);launch(r);meet(r);send(r,0,'vote',{target:r.players[1].id});
 const remaining=r.meeting.remaining;const deadline=now+remaining;
 for(let t=now+1000;t<deadline;t+=1000){r.players.forEach(p=>p.seen=t);apply(r,r.players[0].token,{type:'sync',seq:r.players[0].seq+1},t);}
 r.players.forEach(p=>p.seen=deadline);apply(r,r.players[0].token,{type:'sync',seq:r.players[0].seq+1},deadline);
 assert.equal(r.phase,'results');assert.equal(r.meeting.result.totals.skip,3);assert.equal(r.meeting.result.totals[r.players[1].id],1);assert.equal(r.phaseRemaining,3000);assert.ok(r.players.every(p=>p.alive));
});
test('a single attack command kills immediately, respects cooldown, and cannot be used by crew',()=>{
 const r=setup(4);launch(r);const killer=r.players.find(p=>p.impostor),targets=r.players.filter(p=>!p.impostor);
 Object.assign(killer,{x:430,y:350,cooldown:0});Object.assign(targets[0],{x:440,y:350});Object.assign(targets[1],{x:450,y:350});
 send(r,r.players.indexOf(killer),'attack',{},0);assert.equal(targets[0].alive,false);assert.equal(r.bodies.length,1);
 r.bodies=[];send(r,r.players.indexOf(killer),'attack',{},0);assert.equal(targets[1].alive,true);
 send(r,r.players.indexOf(targets[1]),'attack',{},0);assert.equal(killer.alive,true);
});

test('one living crewmate and one living impostor ends the round immediately, including two-player starts',()=>{
 const two=setup(2);launch(two);assert.equal(two.winner,'impostor');
 const r=setup(3);launch(r);const killer=r.players.find(p=>p.impostor),victim=r.players.find(p=>!p.impostor);
 Object.assign(killer,{x:430,y:350,cooldown:0});Object.assign(victim,{x:440,y:350});send(r,r.players.indexOf(killer),'attack');assert.equal(r.winner,'impostor');assert.equal(r.phase,'ended');assert.equal(r.players.filter(p=>p.alive&&!p.impostor).length,1);
});
