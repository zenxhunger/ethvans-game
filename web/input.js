import {EMPTY_INPUT} from './movement.js';
export const KEY_SETS=[
  {up:'w',down:'s',left:'a',right:'d',action:'e',label:'WASD · E',color:'Coral'},
  {up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',action:'/',label:'Arrow keys · /',color:'Azure'},
  {up:'i',down:'k',left:'j',right:'l',action:'o',label:'IJKL · O',color:'Violet'},
  {up:'t',down:'g',left:'f',right:'h',action:'y',label:'TFGH · Y',color:'Gold'},
];
const ALL_KEYS=new Set([...KEY_SETS.flatMap(s=>[s.up,s.down,s.left,s.right,s.action]),' ']);
export function mappedInput(keys,slot,shared){
  const s=KEY_SETS[slot]||KEY_SETS[0];
  if(shared&&slot>=KEY_SETS.length)return{x:0,y:0,action:false};
  if(shared)return{x:Number(!!keys[s.right])-Number(!!keys[s.left]),y:Number(!!keys[s.down])-Number(!!keys[s.up]),action:!!keys[s.action]};
  return{x:Number(!!(keys.d||keys.ArrowRight))-Number(!!(keys.a||keys.ArrowLeft)),y:Number(!!(keys.s||keys.ArrowDown))-Number(!!(keys.w||keys.ArrowUp)),action:!!(keys.e||keys[' '])};
}
export class LocalKeyboard {
  constructor({onFrame,onChange,onAction,channel,clientId=crypto.randomUUID(),now=()=>performance.now()}){
    this.onAction=onAction;this.onFrame=onFrame;this.onChange=onChange;this.id=clientId;this.now=now;this.seat=null;this.peers=new Map();this.keys={};this.touch={};this.lastFrame=now();this.lastRemote=0;this.lastRemoteKeys={};this.lastSource=null;this.messageNumber=0;this.active=true;
    this.channel=channel===undefined?(typeof BroadcastChannel==='function'?new BroadcastChannel('orbit-keyboard-v2'):null):channel;
    if(this.channel)this.channel.onmessage=e=>this.receive(e.data);
  }
  setSeat(seat){
    if(this.seat&&(!seat||seat.id!==this.seat.id))this.send({kind:'bye',room:this.seat.code});
    const changed=this.seat?.id!==seat?.id||this.seat?.code!==seat?.code;
    this.seat=seat;if(changed){this.peers.clear();this.keys={};this.touch={};this.lastRemote=0;this.lastRemoteKeys={};this.announce();this.onChange?.();}
  }
  send(data){this.channel?.postMessage({...data,source:this.id});}
  announce(){if(this.seat)this.send({kind:'hello',room:this.seat.code,seat:this.seat});}
  members(){return this.seat?[this.seat,...Array.from(this.peers.values(),p=>p.seat)].sort((a,b)=>a.slot-b.slot):[];}
  controlSlot(){return this.members().findIndex(p=>p.id===this.seat?.id);}
  shared(){return this.peers.size>0;}
  receive(m){
    if(!m||m.source===this.id||!this.seat||m.room!==this.seat.code)return;
    if(m.kind==='hello'){
      if(!m.seat||m.seat.id===this.seat.id)return;
      const fresh=!this.peers.has(m.source);this.peers.set(m.source,{seat:m.seat,seen:this.now(),lastMessage:this.peers.get(m.source)?.lastMessage||0});
      if(fresh){this.announce();this.onChange?.();}return;
    }
    if(m.kind==='tap'&&this.peers.has(m.source)){if(mappedInput({[m.key]:true},this.controlSlot(),true).action)this.onAction?.();return;}
    if(m.kind==='bye'){this.peers.delete(m.source);this.onChange?.();return;}
    const peer=this.peers.get(m.source);if(!peer||m.kind!=='frame'||m.number<=peer.lastMessage)return;
    peer.lastMessage=m.number;peer.seen=this.now();
    this.lastRemote=this.now();this.lastRemoteKeys=m.keys||{};this.lastSource=m.source;
    // The focused window drives frames in its companions; no background timer
    // or focus is required for their movement and network updates.
    const input=mappedInput(m.keys||{},this.controlSlot(),true);
    const touch=mappedInput(this.touch,0,false);
    this.onFrame({x:Math.max(-1,Math.min(1,input.x+touch.x)),y:Math.max(-1,Math.min(1,input.y+touch.y)),action:input.action||touch.action},Math.min(.05,Math.max(0,m.dt||0)));
  }
  tick(focused){
    const now=this.now(),dt=Math.min(.05,Math.max(0,(now-this.lastFrame)/1000));this.lastFrame=now;
    let expired=false;for(const [id,p] of this.peers)if(now-p.seen>6000){this.peers.delete(id);expired=true;}if(expired)this.onChange?.();
    if(!this.seat)return;
    if(focused){
      const input=mappedInput(this.keys,this.controlSlot(),this.shared());const touch=mappedInput(this.touch,0,false);
      this.onFrame({x:Math.max(-1,Math.min(1,input.x+touch.x)),y:Math.max(-1,Math.min(1,input.y+touch.y)),action:input.action||touch.action},dt);
      if(this.shared())this.send({kind:'frame',room:this.seat.code,number:++this.messageNumber,keys:this.keys,dt});
    }else if(now-this.lastRemote>180){
      this.onFrame(mappedInput(this.touch,0,false),dt);
    }
  }
  release(){this.keys={};this.touch={};if(this.seat&&this.shared())this.send({kind:'frame',room:this.seat.code,number:++this.messageNumber,keys:{},dt:0});}
  key(key,down){if(!ALL_KEYS.has(key))return false;if(down){if(!this.keys[key]){if(mappedInput({[key]:true},this.controlSlot(),this.shared()).action)this.onAction?.();if(this.shared())this.send({kind:'tap',room:this.seat.code,key});}this.keys[key]=true;}else delete this.keys[key];return true;}
  close(){this.setSeat(null);this.channel?.close();}
}
