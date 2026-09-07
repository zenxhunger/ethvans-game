import {advancePosition} from '../web/movement.js';
// Only the server owns roles, movement, task completion, attacks, and votes.
export const KILL_COOLDOWN_SECONDS=10;
export const PHANTOM_SECONDS=15;
export const VOTING_SECONDS=30;
export function specialRoleFor(impostor,coin=crypto.getRandomValues(new Uint8Array(1))[0]){return coin<128?(impostor?'phantom':'noisemaker'):null;}
export const COLORS=['#fb887c','#78c9f6','#c0a0f7','#f5cc70','#80d4ab','#efa1d5','#c4d0e2','#dfb58d','#7c9bff','#e0e780','#b69ce5','#7bdad9','#f4ad79','#a9c789','#d68eb2'];
export const MAX_PLAYERS=15;
export const impostorCount=n=>n>=8?3:n>=5?2:1;
function shuffled(list){const a=[...list];for(let i=a.length-1;i>0;i--){const j=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
export function assignSpecialRoles(players,coin=()=>crypto.getRandomValues(new Uint8Array(1))[0]){
 players.forEach(p=>p.specialRole=null);
 for(const imp of [true,false]){const roles=shuffled(imp?['phantom']:['scientist','noisemaker']);for(const p of shuffled(players.filter(p=>p.impostor===imp))){if(roles.length&&coin()<128)p.specialRole=roles.pop();}}
}
const spawn=i=>({x:460+(i%4)*60,y:260+Math.floor(i/4)*45});
import {STATIONS,tasksFor,clearPassage} from '../web/map.js';
export {STATIONS};
export const CENTER={x:550,y:300};
export class GameError extends Error {constructor(message,status=400,code){super(message);this.status=status;this.code=code}}
const fail=(message,status)=>{throw new GameError(message,status)};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const alive=r=>r.players.filter(p=>p.alive);
const crew=r=>r.players.filter(p=>!p.impostor);
export const connected=(p,now)=>!p.left&&now-p.seen<8000;
export function addPlayer(room,token,name,now){
  if(room.phase!=='lobby')fail('This round has started. Join the next round.');
  if(room.players.length>=MAX_PLAYERS)fail(`This room is full (${MAX_PLAYERS} players).`);
  name=typeof name==='string'?name.trim().replace(/[\u0000-\u001f]/g,'').slice(0,18):'';
  if(!name)fail('Enter a name for your crewmate.');
  if(room.players.some(p=>p.name.toLowerCase()===name.toLowerCase()))fail('That name is taken. Choose another.');
  const slot=COLORS.findIndex(c=>!room.players.some(p=>p.color===c));
  const p={id:crypto.randomUUID(),token,name,color:COLORS[slot],...spawn(slot),alive:true,seen:now,seq:0,left:false,impostor:false,tasks:[],completed:[],work:0,hold:0,latched:false,target:null,ready:false,lastStep:now,inputAt:now,inputCredit:.1,inputAck:0,cooldown:0,meetings:1};
  room.players.push(p);if(!room.host)room.host=p.id;return p;
}
export function createRoom(code,token,name,now=Date.now()){
  const r={code,phase:'lobby',inputEpoch:0,players:[],host:null,round:0,bodies:[],meeting:null,clock:0,lastTick:now,updated:now,expires:now+7200000,paused:false,winner:null,reason:'',meetingLock:0};
  addPlayer(r,token,name,now);return r;
}
function conclude(r,winner,reason){r.inputEpoch=(r.inputEpoch||0)+1;r.phase='ended';r.winner=winner;r.reason=reason;r.players.forEach(p=>p.work=0)}
function checkWin(r){if(!r.players.some(p=>p.impostor&&p.alive))conclude(r,'crew','Every impostor has been ejected.');else if(crew(r).filter(p=>p.alive).length===1&&r.players.filter(p=>p.impostor&&p.alive).length===1)conclude(r,'impostor','Only one crewmate and one impostor remain. The impostor wins!');else if(!crew(r).some(p=>p.alive))conclude(r,'impostor','No living crewmates remain aboard.');else if(crew(r).every(p=>p.completed.length===p.tasks.length))conclude(r,'crew','Every crew task is complete. The station is safe.')}
function start(r,now){
  if(r.players.length<2)fail('At least 2 players are needed. 3–4 is best.');
  if(r.players.some(p=>!connected(p,now)))fail('Wait for everyone to reconnect, or remove absent players.');
  const chosen=new Set(shuffled(r.players.map((_,i)=>i)).slice(0,impostorCount(r.players.length)));
  r.round++;r.inputEpoch=(r.inputEpoch||0)+1;r.phase='reveal';r.phaseRemaining=5000;r.bodies=[];r.meeting=null;r.clock=0;r.winner=null;r.reason='';r.meetingLock=8;r.paused=false;
  r.players.forEach((p,i)=>Object.assign(p,{alive:true,impostor:chosen.has(i),specialRole:null,invisibleUntil:0,noiseUsed:false,bodyAlert:null,tasks:tasksFor(i,r.round),completed:[],...spawn(i),ready:false,work:0,hold:0,target:null,latched:false,cooldown:KILL_COOLDOWN_SECONDS,meetings:1,lastStep:now,left:false}));assignSpecialRoles(r.players);
}
function gather(r,p,body){
  r.inputEpoch=(r.inputEpoch||0)+1;r.phase='meeting';r.meeting={remaining:VOTING_SECONDS*1000,number:(r.meeting?.number||0)+1,reason:body?`${p.name} reported ${body.name}’s body.`:`${p.name} called an emergency meeting.`,votes:{},chat:[],result:null};
  r.players.forEach((q,i)=>{q.x=550+Math.cos(i/r.players.length*Math.PI*2)*75;q.y=300+Math.sin(i/r.players.length*Math.PI*2)*75;q.work=0;q.hold=0;q.target=null;q.latched=false;q.invisibleUntil=0;q.bodyAlert=null});
}
export function targetFor(r,p){
  if(p.alive){
    const b=r.bodies.find(b=>distance(p,b)<48&&clearPassage(p,b));if(b)return{kind:'report',id:b.id,body:b,label:'Report body'};
    if(distance(p,CENTER)<58&&clearPassage(p,CENTER))return{kind:'meeting',id:'meeting',label:p.meetings?`Call meeting${r.clock<r.meetingLock?` (${Math.ceil(r.meetingLock-r.clock)}s)`:''}`:'Meeting already used'};
    if(p.impostor){const q=r.players.filter(q=>q!==p&&!q.impostor&&q.alive&&distance(p,q)<44&&clearPassage(p,q)).sort((a,b)=>distance(p,a)-distance(p,b))[0];if(q)return{kind:'kill',id:q.id,victim:q,label:r.clock<p.cooldown?`Attack ready in ${Math.ceil(p.cooldown-r.clock)}s`:`Eliminate ${q.name}`}}
  }
  const i=STATIONS.findIndex(s=>distance(p,s)<62&&clearPassage(p,s));if(i>=0){const done=p.completed.includes(i);return{kind:'task',id:String(i),index:i,label:p.impostor?'Fake task':done?'Task complete':p.tasks.includes(i)?'Complete task':'No task here'}}
  return null;
}
function move(r,p,input,dt){
  Object.assign(p,advancePosition(p,input,dt,!p.alive));
  const t=targetFor(r,p),id=t?`${t.kind}:${t.id}`:null;
  if(p.target!==id){p.hold=0;p.work=0;p.target=id}
  if(!input?.action){p.work=0;p.hold=0;p.latched=false;return}
  if(!t)return;
  if(t.kind==='task'){
    if(!p.impostor&&(!p.tasks.includes(t.index)||p.completed.includes(t.index)))return;
    p.work+=dt;if(p.work>=4){p.work=0;if(!p.impostor){p.completed.push(t.index);checkWin(r)}}return;
  }
  if(p.latched)return;p.hold+=dt;if(t.kind!=='kill'&&p.hold<.6)return;p.latched=true;
  if(t.kind==='report'){gather(r,p,t.body);return}
  if(t.kind==='meeting'&&p.meetings&&r.clock>=r.meetingLock){p.meetings--;gather(r,p);return}
  if(t.kind==='kill'&&r.clock>=p.cooldown){t.victim.alive=false;t.victim.work=0;r.bodies.push({id:t.victim.id,name:t.victim.name,color:t.victim.color,x:t.victim.x,y:t.victim.y});p.cooldown=r.clock+KILL_COOLDOWN_SECONDS;if(p.specialRole==='phantom')p.invisibleUntil=r.clock+PHANTOM_SECONDS;for(const q of r.players){if(q.alive&&!q.impostor&&q.specialRole==='noisemaker'&&!q.noiseUsed){q.noiseUsed=true;q.bodyAlert={id:t.victim.id,x:t.victim.x,y:t.victim.y};}}checkWin(r)}
}
function resolve(r){
  if(!alive(r).every(p=>Object.hasOwn(r.meeting.votes,p.id)))return;
  const totals={};Object.values(r.meeting.votes).forEach(id=>totals[id]=(totals[id]||0)+1);
  const ranked=Object.entries(totals).sort((a,b)=>b[1]-a[1]);const id=ranked[0]?.[0];const eject=id&&id!=='skip'&&(!ranked[1]||ranked[0][1]>ranked[1][1])?r.players.find(p=>p.id===id):null;
  r.meeting.result={text:eject?`${eject.name} was ejected. ${eject.impostor?'They were the impostor!':'They were a crewmate.'}`:'Nobody was ejected. The crew skipped or the vote was tied.',totals};
  if(eject){eject.alive=false;if(eject.impostor&&!r.players.some(q=>q.impostor&&q.alive)){conclude(r,'crew',r.meeting.result.text);return}checkWin(r);if(r.phase==='ended')return}
  r.phase='results';r.phaseRemaining=3000;r.players.forEach(p=>p.ready=false);
}
function maintenance(r,now){
  if(r.phase==='lobby'){
    r.players=r.players.filter(p=>!p.left&&now-p.seen<120000);
    if(!r.players.some(p=>p.id===r.host&&connected(p,now)))r.host=r.players.find(p=>connected(p,now))?.id||r.host;
  }
  const disconnected=r.players.filter(p=>!connected(p,now));
  if(['reveal','playing','meeting','results'].includes(r.phase)&&disconnected.some(p=>p.left||now-p.seen>=60000))conclude(r,'abandoned','A player left the round. Return to the lobby to play again.');
  const paused=disconnected.length>0&&['reveal','playing','meeting','results'].includes(r.phase);
  if(r.phase==='meeting'){
    if(!Number.isFinite(r.meeting.remaining))r.meeting.remaining=VOTING_SECONDS*1000;
    else if(!r.paused&&!paused)r.meeting.remaining=Math.max(0,r.meeting.remaining-Math.max(0,now-r.lastTick));
    if(!paused&&r.meeting.remaining<=0){for(const q of alive(r))if(!Object.hasOwn(r.meeting.votes,q.id))r.meeting.votes[q.id]='skip';resolve(r);r.lastTick=now;}
  }
  if(['reveal','results'].includes(r.phase)){if(!Number.isFinite(r.phaseRemaining))r.phaseRemaining=r.phase==='reveal'?5000:3000;else if(!r.paused&&!paused)r.phaseRemaining=Math.max(0,r.phaseRemaining-Math.max(0,now-r.lastTick));}
  if(r.phase==='playing'&&!r.paused&&!paused)r.clock+=Math.min(.5,Math.max(0,(now-r.lastTick)/1000));
  if(paused!==r.paused){r.inputEpoch=(r.inputEpoch||0)+1;r.players.forEach(p=>{p.lastStep=now;p.inputAt=now;p.inputCredit=.1;p.work=0;p.hold=0});}
  r.paused=paused;r.lastTick=now;
  if(!paused&&['reveal','results'].includes(r.phase)&&r.phaseRemaining<=0){r.inputEpoch=(r.inputEpoch||0)+1;r.phase='playing';r.bodies=[];r.players.forEach(p=>{p.lastStep=now;p.inputAt=now;p.inputCredit=.1;p.hold=0;p.work=0;p.latched=false;p.cooldown=Math.max(p.cooldown,r.clock+KILL_COOLDOWN_SECONDS)});r.meetingLock=r.clock+8;checkWin(r);}
  if(!r.players.some(p=>p.id===r.host&&connected(p,now)))r.host=r.players.find(p=>connected(p,now))?.id||r.host;
}
export function apply(r,token,command={},now=Date.now()){
  let p=r.players.find(p=>p.token===token&&!p.left);if(!p)fail('Your seat is no longer in this room. Join again.',401);
  // A saved seat can only have one live page controlling it. A duplicated
  // session cannot silently move that player or read their private snapshot.
  const clientId=typeof command.clientId==='string'?command.clientId.slice(0,80):null;
  if(p.controllerId&&p.controllerId!==clientId&&now-(p.controllerSeen||p.seen)<5000)
    throw new GameError('This player is already open in another window. Join as a different player, or close that window and retry.',409,'SEAT_IN_USE');
  if(command.type==='detach'){
    if(p.controllerId!==clientId)throw new GameError('This window does not control that player.',409,'SEAT_IN_USE');
    p.controllerId=null;p.controllerSeen=0;p.work=0;p.hold=0;return view(r,p,now);
  }
  if(clientId){p.controllerId=clientId;p.controllerSeen=now;}
  const previousSeen=p.seen;p.seen=now;maintenance(r,now);p=r.players.find(q=>q.id===p.id);if(!p)fail('Your seat expired. Join again.',401);
  const seq=Number(command.seq);if(!Number.isSafeInteger(seq)||seq<1)fail('Invalid request sequence.');
  if(seq<=p.seq)return view(r,p,now);p.seq=seq;
  const type=command.type||'sync';
  if(type==='start'){if(p.id!==r.host)fail('Only the host can start the round.',403);if(r.phase!=='lobby')fail('The round already started.');start(r,now)}
  else if(type==='ready'){/* Older tabs may still send Ready; the timer alone starts play. */}
  else if(type==='vote'){
    if(r.phase!=='meeting'||!p.alive)fail('Only living players can vote in a meeting.');
    if(Object.hasOwn(r.meeting.votes,p.id))fail('Your vote is already locked.');
    if(command.target!=='skip'&&!alive(r).some(q=>q.id===command.target))fail('Choose a living player or skip.');
    r.meeting.votes[p.id]=command.target;resolve(r);
  }
  else if(type==='chat'){
    if(r.phase!=='meeting'||!p.alive)fail('Only living crewmembers can discuss during a meeting.');
    const text=typeof command.text==='string'?command.text.trim().slice(0,240):'';
    if(!text)fail('Write a message first.');if(now-(p.lastChat||0)<800)fail('Give your crew a moment to read.');
    p.lastChat=now;r.meeting.chat.push({id:crypto.randomUUID(),player:p.id,name:p.name,color:p.color,text});r.meeting.chat=r.meeting.chat.slice(-60);
  }
  else if(type==='lobby'){
    if(r.phase!=='ended')fail('Finish the current round first.');if(p.id!==r.host)fail('Only the host can return everyone to the lobby.',403);
    r.phase='lobby';r.players=r.players.filter(q=>connected(q,now));r.players.forEach(q=>Object.assign(q,{alive:true,impostor:false,specialRole:null,invisibleUntil:0,noiseUsed:false,bodyAlert:null,tasks:[],completed:[],ready:false,work:0}));r.winner=null;r.meeting=null;r.bodies=[];r.paused=false;
  }
  else if(type==='remove'){
    if(r.phase!=='lobby'||p.id!==r.host)fail('Only the host can remove players in the lobby.',403);
    if(command.target===p.id)fail('Use Leave room to leave.');r.players=r.players.filter(q=>q.id!==command.target);
  }
  else if(type==='leave'){
    p.left=true;if(r.phase==='lobby')r.players=r.players.filter(q=>q!==p);else if(r.phase!=='ended')conclude(r,'abandoned',`${p.name} left the round. Return to the lobby to play again.`);
    r.host=r.players.find(q=>connected(q,now))?.id||null;
  }
  else if(type==='attack'){
    if(r.phase==='playing'&&!r.paused&&p.alive&&p.impostor&&r.clock>=p.cooldown&&targetFor(r,p)?.kind==='kill'){p.latched=false;move(r,p,{action:true},0);}
  }
  else if(type==='sync'){
    if(Array.isArray(command.samples)){
      if(command.samples.length>40)fail('Too many movement samples.');
      // Elapsed server time is a budget, never a client-provided speed boost.
      let credit=Math.min(1,(p.inputCredit??.1)+Math.max(0,(now-(p.inputAt??p.lastStep))/1000));
      const epoch=r.inputEpoch||0;
      for(const sample of command.samples){
        if(!sample||!Number.isSafeInteger(sample.id)||sample.id<1||!Number.isFinite(sample.dt)||sample.dt<0||sample.dt>.05)fail('Invalid movement sample.');
        if(sample.id<=(p.inputAck||0))continue;
        p.inputAck=sample.id;
        if(command.inputEpoch!==epoch||(r.inputEpoch||0)!==epoch||r.phase!=='playing'||r.paused)continue;
        const dt=Math.min(sample.dt,credit);credit-=dt;
        if(dt>0)move(r,p,sample,dt);
      }
      p.inputAt=now;p.inputCredit=credit;
    }else{
      // Compatibility for pages opened before the input protocol update.
      const dt=Math.min(.25,Math.max(0,(now-(previousSeen>now-8000?p.lastStep:now))/1000));
      if(r.phase==='playing'&&!r.paused)move(r,p,command.input,dt);
    }
  }else fail('Unknown game action.');
  p.lastStep=now;r.updated=now;r.expires=now+7200000;return view(r,p,now);
}
export function view(r,p,now=Date.now()){
  const ended=r.phase==='ended';const me={vitals:p.specialRole==='scientist'&&r.phase==='playing'?r.players.map(q=>({name:q.name,color:q.color,alive:q.alive})):null,teammates:p.impostor?r.players.filter(q=>q.impostor&&q!==p).map(q=>q.name):[],specialRole:p.specialRole||null,invisibleFor:r.phase==='playing'?Math.max(0,(p.invisibleUntil||0)-r.clock):0,noiseUsed:!!p.noiseUsed,bodyAlert:r.phase==='playing'&&p.alive&&p.specialRole==='noisemaker'&&r.bodies.some(b=>b.id===p.bodyAlert?.id)?p.bodyAlert:null,id:p.id,slot:COLORS.indexOf(p.color),inputAck:p.inputAck||0,name:p.name,color:p.color,alive:p.alive,impostor:p.impostor,ready:p.ready,seq:p.seq,meetings:p.meetings,cooldown:Math.max(0,p.cooldown-r.clock),tasks:p.impostor?[]:p.tasks.map(i=>({id:i,name:STATIONS[i].room,done:p.completed.includes(i)})),work:p.work,action:targetFor(r,p)?.label||'Move to a task station, body, or meeting button',voted:!!r.meeting&&Object.hasOwn(r.meeting.votes,p.id)};
  return{code:r.code,phaseSeconds:['reveal','results'].includes(r.phase)?Math.ceil((r.phaseRemaining??(r.phase==='reveal'?5000:3000))/1000):0,impostorCount:impostorCount(r.players.length),inputEpoch:r.inputEpoch||0,phase:r.phase,round:r.round,host:r.host,paused:r.paused,players:r.players.filter(q=>(q.alive||q.id===p.id||!p.alive||r.phase!=='playing')&&(r.phase!=='playing'||q.id===p.id||(q.invisibleUntil||0)<=r.clock)).map(q=>({id:q.id,name:q.name,color:q.color,x:q.x,y:q.y,alive:q.alive,ready:q.ready,connected:connected(q,now),...(ended?{impostor:q.impostor}:{})})),absent:r.players.filter(q=>!connected(q,now)).map(q=>q.name),bodies:r.bodies,me,progress:{done:crew(r).reduce((n,q)=>n+q.completed.length,0),total:r.phase==='lobby'?0:crew(r).length*3},meeting:r.meeting?{secondsLeft:Math.ceil((r.meeting.remaining??VOTING_SECONDS*1000)/1000),number:r.meeting.number,reason:r.meeting.reason,chat:r.meeting.chat,votedCount:Object.keys(r.meeting.votes).length,voterCount:alive(r).length,result:r.meeting.result}:null,winner:r.winner,reason:r.reason};
}
