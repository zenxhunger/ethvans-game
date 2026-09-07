import {WORLD,canStand,safePosition} from './map.js';
export const MOVE_SPEED = 155;
export const EMPTY_INPUT = Object.freeze({x:0,y:0,action:false});
export function advancePosition(position, input, seconds, ghost=false) {
  const x = Math.max(-1,Math.min(1,Number(input?.x)||0));
  const y = Math.max(-1,Math.min(1,Number(input?.y)||0));
  const length = Math.max(1,Math.hypot(x,y));
  if(ghost)return{x:Math.max(WORLD.minX,Math.min(WORLD.maxX,position.x+x/length*MOVE_SPEED*seconds)),y:Math.max(WORLD.minY,Math.min(WORLD.maxY,position.y+y/length*MOVE_SPEED*seconds))};
  const p=safePosition(position);
  const dx=x/length*MOVE_SPEED*seconds,dy=y/length*MOVE_SPEED*seconds;
  const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/4));
  for(let i=0;i<steps;i++){
    if(canStand(p.x+dx/steps,p.y))p.x+=dx/steps;
    if(canStand(p.x,p.y+dy/steps))p.y+=dy/steps;
  }
  return p;
}
export class PredictedMovement {
  constructor(){this.state=null;this.pending=[];this.nextId=0;this.epoch=null;this.position=null;this.offset={x:0,y:0};}
  receive(state) {
    const epoch=[state.code,state.round,state.inputEpoch,state.phase,state.paused,state.me.alive,state.me.id].join(':');
    const previous=this.position?{x:this.position.x+this.offset.x,y:this.position.y+this.offset.y}:null;const sameEpoch=this.epoch===epoch;
    if(this.epoch!==epoch){this.pending=[];this.epoch=epoch;}
    this.state=state;this.nextId=Math.max(this.nextId,state.me.inputAck||0);
    this.pending=this.pending.filter(s=>s.id>(state.me.inputAck||0));
    const self=state.players.find(p=>p.id===state.me.id);
    this.position=self?{x:self.x,y:self.y}:null;
    if(this.position)for(const sample of this.pending)this.position=advancePosition(this.position,sample,sample.dt,!this.state.me.alive);
    this.offset=previous&&sameEpoch&&this.position&&Math.hypot(previous.x-this.position.x,previous.y-this.position.y)<80?{x:previous.x-this.position.x,y:previous.y-this.position.y}:{x:0,y:0};
  }
  step(input,seconds) {
    if(!this.position||this.state?.phase!=='playing'||this.state.paused)return;
    // Stop predicting during a long outage rather than let the player drift away.
    if(this.pending.reduce((n,s)=>n+s.dt,0)>=.7)return;
    const dt=Math.min(.05,Math.max(0,seconds));if(!dt)return;
    const sample={id:++this.nextId,dt:Math.round(dt*100000)/100000,x:input.x,y:input.y,action:!!input.action};
    this.pending.push(sample);this.position=advancePosition(this.position,sample,sample.dt,!this.state.me.alive);
  }
  packet(){return{inputEpoch:this.state?.inputEpoch||0,samples:this.pending.slice(0,40)};}
  rendered(dt=1/60){
    if(!this.state||!this.position)return this.state;
    const decay=Math.exp(-Math.max(0,dt)*18);this.offset.x*=decay;this.offset.y*=decay;
    const smooth={x:this.position.x+this.offset.x,y:this.position.y+this.offset.y};
    const shown=!this.state.me.alive||canStand(smooth.x,smooth.y)?smooth:this.position;
    return{...this.state,players:this.state.players.map(p=>p.id===this.state.me.id?{...p,...shown,predicted:true}:p)};
  }
  reset(){this.offset={x:0,y:0};this.pending=[];this.epoch=null;this.position=null;this.state=null;}
}
