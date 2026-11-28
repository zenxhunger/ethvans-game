import {TouchStick} from './touch.js';
import {renderStation} from './renderer.js';
import {PredictedMovement,EMPTY_INPUT} from './movement.js';
import {LocalKeyboard,KEY_SETS} from './input.js';
import {acquireSeatLock,savedSeatForRoom} from './seat.js';
import {staticTransport} from './static-transport.js';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isStaticHost=()=>location.hostname.endsWith('.github.io')||location.pathname.includes('/orbit/')||location.protocol==='file:';
let useStatic=isStaticHost();
let session=null,state=null,seq=0,keys={},busy=false,pending=[],viewKey='',running=false,failures=0,modal=false,lastFrame=0,chatSignature='',pollTimer,seatLock=null,lastRequest=0;
const clientId=crypto.randomUUID(),movement=new PredictedMovement();
const touchDevice=matchMedia('(pointer: coarse)'),stick=new TouchStick();
let inputMode='auto';try{inputMode=localStorage.getItem('orbit-input-mode')||'auto'}catch{}
if(!['auto','keyboard','touch'].includes(inputMode))inputMode='auto';
function usesTouch(){return inputMode==='touch'||(inputMode==='auto'&&touchDevice.matches)}
function refreshInputMode(){document.body.dataset.controls=usesTouch()?'touch':'keyboard';updateControlGuide();}
$('#input-mode').value=inputMode;
$('#input-mode').onchange=()=>{inputMode=$('#input-mode').value;try{localStorage.setItem('orbit-input-mode',inputMode)}catch{}keyboard.release();resetStick();refreshInputMode();if(!usesTouch())$('#game').focus({preventScroll:true});};
const keyboard=new LocalKeyboard({clientId,onAction:()=>{if(state?.phase==='playing'&&state.me.impostor&&!modal)command('attack');},onChange:updateControlGuide,onFrame:(input,dt)=>{
  if(running&&state?.phase==='playing'&&!state.paused&&!modal&&!failures)movement.step(input,dt);
  else if(running)movement.step(EMPTY_INPUT,dt);
  // BroadcastChannel delivery wakes companion windows without a focus change
  // or depending on their background timers.
  if(running&&!busy&&!failures&&performance.now()-lastRequest>=(state?.phase==='playing'?70:600)){clearTimeout(pollTimer);poll();}
}});
try{session=JSON.parse(sessionStorage.getItem('orbit-seat')||'null');seq=session?.seq||0}catch{}
function error(message){$('#error').textContent=message;$('#error').hidden=!message}
function connection(message){$('#connection').textContent=message;$('#connection').hidden=!message}
function save(){try{if(session)sessionStorage.setItem('orbit-seat',JSON.stringify({...session,seq}));else sessionStorage.removeItem('orbit-seat')}catch{}}
function panel(html){$('#overlay').innerHTML=`<div class="panel">${html}</div>`;keyboard.release();resetStick();keys={}}
function home(){
  seatLock?.release();seatLock=null;keyboard.setSeat(null);movement.reset();
  document.body.dataset.phase='home';state=null;viewKey='';session=null;save();clearTimeout(pollTimer);running=false;pending=[];modal=false;$('#leave').hidden=true;$('#private-panel').hidden=true;$('#scientist-panel').hidden=true;$('#voting-clock').hidden=true;$('#kill-cooldown').hidden=true;vitalsOpen=false;$('#touch-controls').hidden=true;$('#phase').textContent='PRE-FLIGHT';$('#room-label').textContent='';$('#taskCount').textContent='—';$('#progress').style.width='0%';$('#identity').textContent='SEPARATE SCREENS. SAME GAME.';$('#action-hint').textContent='Create a room and send the invite to your friends.';connection('');updateControlGuide();
  const code=new URLSearchParams(location.search).get('room')||'';
  panel(`<span class="tag">BRING YOUR CREW</span><h2>Play together, wherever.</h2><p>11-room maze with zoomed camera, wall sightlines, and Phantom / Scientist / Noisemaker roles. Play solo with 3 bots or invite friends on computers and phones.</p><form id="room-form" class="room-form"><label for="name">Your name</label><input id="name" name="name" maxlength="18" autocomplete="nickname" placeholder="What should your crew call you?" required><div class="form-row"><button class="primary" id="solo" type="button">Solo preview (1P + 3 bots) →</button></div><div class="form-row"><button class="secondary" id="create" type="submit" style="width:100%">Create online room</button></div><div class="divider">OR JOIN YOUR FRIENDS</div><label for="code">Room code</label><div class="form-row"><input id="code" name="code" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC123" value="${esc(code.toUpperCase())}"><button class="secondary" id="join" type="button">Join room</button></div></form><p class="note">2–15 players · 1 impostor for 2–4, 2 for 5–7, 3 for 8–15<br>Computer: keyboard · Phone: touch controls<br>Each player has their own view and private role.</p>`);
  $('#room-form').onsubmit=e=>{e.preventDefault();enter(e.submitter?.id!=='create'&&!!$('#code').value.trim())};$('#join').onclick=()=>enter(true);$('#solo').onclick=()=>enterSolo();$('#code').addEventListener('input',e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-Z2-9]/g,''));
}
async function enterSolo(){
  if(busy)return;const name=$('#name').value.trim()||'Explorer';
  busy=true;error('');if($('#solo'))$('#solo').disabled=true;if($('#create'))$('#create').disabled=true;if($('#join'))$('#join').disabled=true;
  useStatic=true;
  try{
    const result=await staticTransport.create(name,clientId,{soloBots:true});
    session={code:result.state.code,token:result.token,id:result.state.me.id,solo:true};seq=result.initialSeq||0;
    seatLock=await acquireSeatLock(session);state=result.state;movement.receive(state);save();running=true;render();
  }catch(e){error(e.message);if($('#solo'))$('#solo').disabled=false;if($('#create'))$('#create').disabled=false;if($('#join'))$('#join').disabled=false;}
  finally{busy=false;if(running)poll();}
}
async function enter(join){
  if(busy)return;const name=$('#name').value.trim(),code=$('#code').value.trim().toUpperCase();if(!name){error('Enter your name first.');$('#name').focus();return}if(join&&!/^[A-Z2-9]{6}$/.test(code)){error('Enter the six-character room code.');$('#code').focus();return}
  busy=true;error('');if($('#solo'))$('#solo').disabled=true;$('#create').disabled=true;$('#join').disabled=true;
  useStatic=isStaticHost();
  try{
    let result;
    if(useStatic){
      result=join?await staticTransport.join(code,name,clientId):await staticTransport.create(name,clientId);
    }else{
      const response=await fetch(join?`/api/rooms/${code}/join`:'/api/rooms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,clientId}),signal:AbortSignal.timeout(10000)});
      result=await read(response);
    }
    session={code:result.state.code,token:result.token,id:result.state.me.id};seq=result.initialSeq||0;seatLock=await acquireSeatLock(session);state=result.state;movement.receive(state);save();history.replaceState(null,'',`?room=${session.code}`);running=true;render();
  }
  catch(e){error(e.message);if($('#solo'))$('#solo').disabled=false;if($('#create')){$('#create').disabled=false;$('#join').disabled=false}}
  finally{busy=false;if(running)poll()}
}
async function read(response){let data;try{data=await response.json()}catch{throw new Error('Multiplayer is unavailable here. Open the game link from the host.')}if(!response.ok){const e=new Error(data.error||'Could not connect.');e.status=response.status;e.code=data.code;throw e}return data}
function command(type,extra={}){if(!session||pending.some(c=>c.type===type&&type!=='chat'))return;pending.push({type,...extra});if(!busy){clearTimeout(pollTimer);poll()}}
async function poll(){
  if(!running||busy||!session)return;busy=true;
  lastRequest=performance.now();
  const action=pending[0]||{type:'sync',...movement.packet()};if(!action.seq)action.seq=++seq;action.clientId=clientId;save();
  try{
    let next;
    if(useStatic||session.solo){
      next=await staticTransport.command(session.code,session.token,action);
    }else{
      const response=await fetch(`/api/rooms/${session.code}/command`,{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${session.token}`},body:JSON.stringify(action),signal:AbortSignal.timeout(6000)});
      next=await read(response);
    }
    if(pending[0]===action)pending.shift();failures=0;connection('');state=next;movement.receive(state);seq=Math.max(seq,state.me.seq);save();
    if(action.type==='leave'){home();return}if(action.type==='chat'&&$('#chat-input')?.value.trim()===action.text)$('#chat-input').value='';if(action.type!=='sync')error('');render();
  }catch(e){
    if(e.code==='SEAT_IN_USE'){seatConflict(e.message);return;}
    if(e.status===401||e.status===404){home();error(e.message);return}
    if(e.status&&e.status<500){if(pending[0]===action)pending.shift();error(e.message)}else{failures++;keys={};keyboard.release();connection('Connection interrupted. Reconnecting to your player…');}
  }finally{busy=false;if(running)pollTimer=setTimeout(poll,failures?Math.min(3000,500*failures):Math.max(0,(state?.phase==='playing'?70:600)-(performance.now()-lastRequest)))}
}
function roster(){return state.players.map(p=>`<div class="roster-item"><i class="swatch" style="background:${p.color}"></i><span>${esc(p.name)}${p.id===state.me.id?' (you)':''}<br><small>${p.connected?(p.id===state.host?'Host':'Connected'):'Reconnecting…'}</small></span>${state.me.id===state.host&&p.id!==state.me.id?`<button data-remove="${p.id}" aria-label="Remove ${esc(p.name)}">×</button>`:''}</div>`).join('')}
function invite(){const u=new URL(location.href);u.search=`?room=${state.code}`;return u.href}
let vitalsOpen=false;
$('#toggle-vitals').onclick=()=>{vitalsOpen=!vitalsOpen;render();};
function specialRoleText(){
 if(state.me.specialRole==='scientist')return 'Scientist · Check vitals to see who is alive or dead. No locations are shown.';
 if(state.me.specialRole==='phantom')return state.me.invisibleFor>0?`Phantom · Invisible for ${Math.ceil(state.me.invisibleFor)}s`:'Phantom · After each kill, you become invisible to others for 15 seconds.';
 if(state.me.specialRole==='noisemaker')return state.me.bodyAlert?'Noisemaker · Body detected! Follow your arrow.':state.me.noiseUsed?'Noisemaker · Your one-time body alert has been used.':'Noisemaker · The next kill gives you an arrow to the body, once this round.';
 return 'Standard role · No special ability this round.';
}
function render(){
  if(!state)return;
  const killHUD=$('#kill-cooldown'),killSeconds=$('#kill-seconds');
  killHUD.hidden=state.phase!=='playing'||!state.me.impostor||!state.me.alive;
  const remaining=Math.max(0,Math.ceil(state.me.cooldown||0));
  killSeconds.hidden=remaining===0;killSeconds.textContent=remaining?`${remaining}`:'';
  killHUD.classList.toggle('ready',remaining===0);killHUD.setAttribute('aria-label',remaining?`Kill cooldown: ${remaining} seconds`:'Kill ready');
  $('#voting-clock').hidden=state.phase!=='meeting';
  if(state.phase==='meeting'){const seconds=Math.max(0,state.meeting.secondsLeft??30);$('#voting-seconds').textContent=`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;$('#voting-clock').classList.toggle('urgent',seconds<=10);$('#voting-clock-note').textContent=state.paused?'Paused · Waiting for reconnection':'Missing votes count as Skip';}
  if(modal)return;
  document.body.dataset.phase=state.phase;
  $('#scientist-panel').hidden=state.me.specialRole!=='scientist'||state.phase!=='playing';
  if($('#scientist-panel').hidden)vitalsOpen=false;
  $('#vitals-readout').hidden=!vitalsOpen;$('#vitals-button-label').textContent=vitalsOpen?'Close vitals':'Check vitals';$('#toggle-vitals').setAttribute('aria-label',vitalsOpen?'Close vitals':'Check vitals');$('#toggle-vitals').setAttribute('aria-expanded',String(vitalsOpen));
  if(vitalsOpen)$('#vitals-readout').innerHTML='<h3>Vitals · Alive or dead only</h3>'+state.me.vitals.map(p=>`<p><span>${esc(p.name)}</span> <b style="color:${p.alive?'#d7f985':'#fb887c'}"><span aria-hidden="true">${p.alive?'♥':'♡'}</span> ${p.alive?'Alive':'Dead'}</b></p>`).join('');
  $('#touch-action').textContent=state.me.cooldown>0&&state.me.impostor?`Attack in ${Math.ceil(state.me.cooldown)}s`:state.me.action?.startsWith('Eliminate')?'Tap to kill':state.me.action?.startsWith('Move to')?'Hold action':`Hold: ${state.me.action}`;
  keyboard.setSeat({code:state.code,id:state.me.id,name:state.me.name,slot:state.me.slot??['#fb887c','#78c9f6','#c0a0f7','#f5cc70'].indexOf(state.me.color)});
  updateControlGuide();const host=state.me.id===state.host;const key=[state.phase,state.round,state.me.id,state.me.alive,state.paused,state.me.ready,state.me.voted,host].join(':');
  $('#leave').hidden=false;$('#phase').textContent={lobby:'CREW LOBBY',reveal:'ROLE REVEAL',playing:'IN ORBIT',meeting:'CREW MEETING',results:'VOTE RESULTS',ended:'ROUND COMPLETE'}[state.phase];$('#room-label').textContent=` / ${state.code}`;$('#taskCount').textContent=state.progress.total?`${state.progress.done}/${state.progress.total}`:'—';$('#progress').style.width=(state.progress.total?state.progress.done/state.progress.total*100:0)+'%';
  $('#identity').textContent=`YOU: ${state.me.name} · ${state.me.alive?'ABOARD':'GHOST'}`;$('#identity').style.color=state.me.color;$('#action-hint').textContent=state.phase==='playing'?state.me.action+' · '+controlText():state.phase==='lobby'?'Send the room code or invite link to your friends.':'Actions pause during meetings and role reveals.';
  $('#touch-controls').hidden=state.phase!=='playing'||state.paused;$('#private-panel').hidden=!['playing','meeting','results'].includes(state.phase);
  if(!$('#private-panel').hidden)$('#private-panel').innerHTML=`<div><h3 style="color:${state.me.impostor?'#fb887c':'#d7f985'}">${state.me.impostor?'You are an impostor':'You are a crewmate'}${!state.me.alive?' · Ghost':''}</h3><p>${state.me.impostor?`Eliminate every crewmate. Attack ${state.me.cooldown>0?`ready in ${Math.ceil(state.me.cooldown)}s`:'ready'}.`:'Finish your tasks and watch for suspicious activity.'}</p><p>${esc(controlText())}</p><p class="special-role">${esc(specialRoleText())}</p>${state.me.teammates?.length?`<p>Your impostor teammates: ${state.me.teammates.map(esc).join(', ')}</p>`:''}</div><div><h3>${state.me.impostor?'Your mission':'Your tasks'}</h3>${state.me.impostor?'<p>Blend in at task stations. Report bodies and discuss with the crew.</p>':`<div class="task-list">${state.me.tasks.map(t=>`<span class="task-item ${t.done?'done':''}">${t.done?'✓':'○'} ${t.name}</span>`).join('')}</div><p>${state.me.alive?'Your unfinished task stations have a green ring.':'You can pass through walls and still finish tasks. Living players cannot see your ghost.'}</p>`}</div>`;
  if(key!==viewKey){const chatDraft=$('#chat-input')?.value||'';viewKey=key;chatSignature='';
    if(state.paused){panel('<span class="tag">HOLDING THE STATION</span><h2>Waiting for the crew.</h2><p id="absent"></p><p>Movement and attacks are paused. Your seat reconnects automatically. After 60 seconds away, the round ends so nobody gets stuck.</p>')}
    else if(state.phase==='lobby'){
      panel(`<span class="tag">INVITE YOUR FRIENDS</span><h2>Your crew is assembling.</h2><div class="invite-bar"><div class="room-code">${state.code}</div><button class="secondary" id="copy">Copy invite</button><button class="secondary" id="share">Share to phone</button><a class="secondary" id="add-window" href="${esc(invite())}" target="_blank" rel="noopener noreferrer">Add player tab ↗</a></div><div class="copy-feedback" id="copied" role="status"></div><p id="team-count" class="ready-note"></p><div id="roster" class="roster"></div>${host?'<button class="primary" id="start">Launch round →</button>':'<p class="ready-note">The host will launch when everyone is here.</p>'}<p class="note">On a phone, open the invite in Safari or Chrome and join with your own name. Phones use a movement stick and action button.<br>Each tab controls a different player. For another monitor, drag the new tab out of the tab bar, then move its window.<br>Using the in-app preview? Open this game in Chrome, Edge, or Safari first. For a shared keyboard, keep those computer windows in the same browser and profile.</p>`);
      $('#share').onclick=async()=>{if(navigator.share){try{await navigator.share({title:'Join my Orbit crew',text:`Join room ${state.code}`,url:invite()});return}catch(e){if(e.name==='AbortError')return}}$('#copy').click();};
      $('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(invite());$('#copied').textContent='Invite link copied!'}catch{$('#copied').textContent=`Share this link: ${invite()}`}};if($('#start'))$('#start').onclick=()=>command('start');
    }else if(state.phase==='reveal'){
      panel(`<span class="tag">FOR YOUR EYES ONLY / ${esc(state.me.name)}</span><h2 style="color:${state.me.impostor?'#fb887c':'#d7f985'}">${state.me.impostor?'You’re an impostor.':'You’re a crewmate.'}</h2><p>${state.me.impostor?'Eliminate every crewmate without being voted out. Press your action key or tap the action button near a crewmate to kill instantly. There is a 10-second cooldown. You can fake tasks.':'Finish your three tasks. Report bodies and use the central button to call a meeting. Vote out every impostor to win.'}</p>${!state.me.impostor?`<div class="task-list" style="justify-content:center">${state.me.tasks.map(t=>`<span class="task-item">${t.name}</span>`).join('')}</div>`:''}<p class="special-role">${esc(specialRoleText())}</p>${state.me.teammates?.length?`<p>Your impostor teammates: ${state.me.teammates.map(esc).join(", ")}</p>`:""}<p>${esc(controlText())}<br>Each window follows its own player.</p><div id="phase-countdown" class="ready-note" role="status"></div>`);
    }else if(state.phase==='playing'){$('#overlay').innerHTML='';keys={};if(document.hasFocus())$('#game').focus({preventScroll:true});}
    else if(state.phase==='meeting'){
      panel(`<span class="tag">MEETING ${state.meeting.number}</span><h2>Who do you trust?</h2><p>${esc(state.meeting.reason)}</p><div id="chat-log" class="chat-log" role="log" aria-label="Meeting messages" aria-live="polite"></div>${state.me.alive?'<form id="chat-form" class="chat-form"><input id="chat-input" aria-label="Meeting message" maxlength="240" placeholder="Tell the crew what you saw…" autocomplete="off"><button class="secondary" type="submit">Send</button></form>':'<p class="help-text">Ghosts can read the discussion, but cannot chat or vote.</p>'}<div id="vote-area"></div><div id="vote-count" class="ready-note"></div>`);$('.panel').classList.add('meeting-panel');
      if($('#chat-form'))$('#chat-form').onsubmit=e=>{e.preventDefault();const text=$('#chat-input').value.trim();if(text){if(!pending.some(c=>c.type==='chat'))command('chat',{text})}};
      if($('#chat-input'))$('#chat-input').value=chatDraft;
      $('#vote-area').innerHTML=!state.me.alive?'':state.me.voted?'<p class="help-text">Your vote is locked. Waiting for the rest of the crew.</p>':`<p class="help-text">Discuss first. Your vote locks when selected.</p><div class="choice vote-buttons">${state.players.filter(p=>p.alive).map(p=>`<button data-vote="${p.id}" style="color:${p.color}">${esc(p.name)}</button>`).join('')}<button data-vote="skip">Skip</button></div>`;
      document.querySelectorAll('[data-vote]').forEach(b=>b.onclick=()=>command('vote',{target:b.dataset.vote}));
    }else if(state.phase==='results'){
      panel(`<span class="tag">VOTE RESULTS</span><h2>Back to the mission.</h2><p>${esc(state.meeting.result.text)}</p><p>${Object.entries(state.meeting.result.totals).map(([id,n])=>`${esc(id==='skip'?'Skip':state.players.find(p=>p.id===id)?.name||'Player')}: ${n}`).join(' · ')}</p><div id="phase-countdown" class="ready-note" role="status"></div>`);
    }else if(state.phase==='ended'){
      panel(`<span class="tag">ROUND COMPLETE</span><h2>${state.winner==='crew'?'Crewmates win!':state.winner==='impostor'?'Impostor wins.':'Round ended.'}</h2><p>${esc(state.reason)}</p><p><b>${state.players.filter(p=>p.impostor).map(p=>esc(p.name)).join(', ')}</b> — impostor team.</p>${host?'<button class="primary" id="again">Back to lobby →</button>':'<p class="ready-note">Waiting for the host to return to the lobby.</p>'}`);if($('#again'))$('#again').onclick=()=>command('lobby');
    }
  }
  if($('#absent'))$('#absent').textContent=`Reconnecting: ${state.absent.join(', ')}`;
  if($('#team-count'))$('#team-count').textContent=`${state.players.length} players · ${state.impostorCount} impostor${state.impostorCount===1?'':'s'}`;
  if($('#roster')){$('#roster').innerHTML=roster();document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>command('remove',{target:b.dataset.remove}));if($('#start'))$('#start').disabled=state.players.length<2||state.players.some(p=>!p.connected)}
  if($('#phase-countdown'))$('#phase-countdown').textContent=`${state.phase==='reveal'?'Starting':'Returning to the mission'} in ${state.phaseSeconds}s…`;
  if($('#chat-form'))$('#chat-form button').disabled=pending.some(c=>c.type==='chat');
  if($('#vote-count'))$('#vote-count').textContent=`${state.meeting.votedCount} / ${state.meeting.voterCount} votes received`;
  if($('#chat-log')){const signature=state.meeting.chat.map(m=>m.id).join();if(signature!==chatSignature||!$('#chat-log').childNodes.length){chatSignature=signature;$('#chat-log').innerHTML=state.meeting.chat.length?state.meeting.chat.map(m=>`<div class="chat-line"><strong style="color:${m.color}">${esc(m.name)}:</strong> ${esc(m.text)}</div>`).join(''):'<div class="help-text">Share your suspicions here. Discuss and vote before the timer runs out.</div>';$('#chat-log').scrollTop=$('#chat-log').scrollHeight}}
}
$('#leave').onclick=()=>{modal=true;keys={};panel('<h2>Leave this room?</h2><p>Leaving an active round ends it for everyone. You can rejoin the lobby for the next round.</p><button class="secondary" id="stay">Keep playing</button> <button class="primary" id="confirm-leave">Leave room</button>');$('#stay').onclick=()=>{modal=false;viewKey='';render()};$('#confirm-leave').onclick=()=>{modal=false;command('leave')}};
function controlText(){
  if(usesTouch())return 'Drag the movement stick · Hold the action button';
  if(!state)return 'WASD / arrow keys · Hold E / Space';
  const slot=keyboard.controlSlot();
  return keyboard.shared()?`${KEY_SETS[slot]?.label||'Shared keyboard full — use touch controls or another device'} — your controls`:'WASD / arrow keys · Hold E / Space';
}
function updateControlGuide(){
  const guide=$('#control-guide');if(!guide)return;
  guide.hidden=!state;
  if(!state){$('#focus-help').hidden=true;return;}
  const members=keyboard.members();
  const html=keyboard.shared()?`<strong>One keyboard · ${members.length} players on this computer</strong><span>Focus any of these Orbit windows. ${members.map((p,i)=>`${esc(p.name)}: <b>${KEY_SETS[i]?.label||'Touch / another device'}</b>`).join(' · ')}</span>`:`<strong>You control ${esc(state.me.name)}</strong><span>${esc(controlText())}. ${usesTouch()?'Computers and phones can join this room together.':'For a shared keyboard, join this room in another window of this browser.'}</span>`;
  if(guide.innerHTML!==html)guide.innerHTML=html;
  $('#focus-help').hidden=usesTouch()||state.phase!=='playing'||document.hasFocus()||(keyboard.shared()&&performance.now()-keyboard.lastRemote<250);
}
function seatConflict(message){
  running=false;clearTimeout(pollTimer);keyboard.setSeat(null);movement.reset();seatLock?.release();seatLock=null;viewKey='';
  panel(`<span class="tag">ONE PLAYER PER WINDOW</span><h2>This player is already open.</h2><p>${esc(message)}</p><button class="primary" id="new-seat">Join as a different player</button> <button class="secondary" id="retry-seat">Retry my player</button><p class="note">To keep this player, close their other window, then retry.</p>`);
  $('#new-seat').onclick=()=>{home();error('Enter a different name to join this room as a new player.');};
  $('#retry-seat').onclick=()=>restoreSeat();
}
async function restoreSeat(){
  if(!session)return home();
  seatLock=await acquireSeatLock(session);
  if(!seatLock.acquired){seatConflict('A copied tab cannot control the original player. Give this window its own player.');return;}
  running=true;panel('<h2>Rejoining your crew…</h2><p>Restoring your own player.</p>');poll();
}
const editable=target=>target instanceof Element&&!!target.closest('input,textarea,select,[contenteditable="true"]');
window.addEventListener('keydown',e=>{
  if(editable(e.target)||state?.phase!=='playing'||modal)return;
  const k=e.key.length===1?e.key.toLowerCase():e.key;
  if(keyboard.key(k,true)){e.preventDefault();if(usesTouch()){inputMode='keyboard';$('#input-mode').value='keyboard';refreshInputMode();}if(document.activeElement!==$('#game'))$('#game').focus({preventScroll:true});}
});
window.addEventListener('keyup',e=>{keyboard.key(e.key.length===1?e.key.toLowerCase():e.key,false);});
window.addEventListener('blur',()=>{keyboard.release();updateControlGuide();});
window.addEventListener('focus',()=>{keyboard.lastFrame=performance.now();keyboard.announce();updateControlGuide();});
document.addEventListener('visibilitychange',()=>{keyboard.release();keyboard.lastFrame=performance.now();});
document.addEventListener('focusin',e=>{if(editable(e.target))keyboard.release();});
$('#game').addEventListener('pointerdown',()=>$('#game').focus({preventScroll:true}));
$('#focus-game').onclick=()=>{$('#game').focus({preventScroll:true});updateControlGuide();};
document.querySelectorAll('[data-key]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();$('#game').focus({preventScroll:true});b.setPointerCapture(e.pointerId);keyboard.touch[b.dataset.key]=true;if(b.dataset.key==='e'&&state?.me.impostor&&!modal)command('attack');});for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,()=>delete keyboard.touch[b.dataset.key]);});
const stickElement=$('#joystick'),knob=$('#stick-knob');
function resetStick(){stick.reset();knob.style.transform='translate(0px,0px)';for(const key of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'])delete keyboard.touch[key];}
function moveStick(e){const r=stickElement.getBoundingClientRect();const result=stick.move(e.pointerId,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,r.width*.32);if(!result)return;e.preventDefault();Object.assign(keyboard.touch,result.input);knob.style.transform=`translate(${result.x}px,${result.y}px)`;}
stickElement.addEventListener('pointerdown',e=>{if(!stick.start(e.pointerId))return;e.preventDefault();stickElement.setPointerCapture(e.pointerId);moveStick(e);});
stickElement.addEventListener('pointermove',moveStick);
for(const event of ['pointerup','pointercancel','lostpointercapture'])stickElement.addEventListener(event,e=>{if(stick.end(e.pointerId))resetStick();});
window.addEventListener('blur',resetStick);document.addEventListener('visibilitychange',resetStick);
touchDevice.addEventListener('change',refreshInputMode);
refreshInputMode();
const inputTimer=setInterval(()=>{if(document.hidden)keyboard.tick(false)},250);
const presenceTimer=setInterval(()=>{keyboard.announce();updateControlGuide();},1000);
window.addEventListener('pagehide',()=>{
  keyboard.release();keyboard.setSeat(null);seatLock?.release();
  if(session&&running){
    if(useStatic||session.solo)staticTransport.detach(session.code,session.token,++seq,clientId);
    else fetch(`/api/rooms/${session.code}/command`,{method:'POST',keepalive:true,headers:{'Content-Type':'application/json',Authorization:`Bearer ${session.token}`},body:JSON.stringify({type:'detach',seq:++seq,clientId})}).catch(()=>{});
  }
});
window.addEventListener('pageshow',e=>{if(e.persisted)restoreSeat();});
function frame(t){const dt=Math.min((t-lastFrame)/1000,.1);if(!document.hidden)keyboard.tick(document.hasFocus());renderStation(movement.rendered(dt)||state,dt);lastFrame=t;requestAnimationFrame(frame)}requestAnimationFrame(frame);
session=savedSeatForRoom(session,new URLSearchParams(location.search).get('room'));
if(session&&!(useStatic||session.solo))restoreSeat();else home();
