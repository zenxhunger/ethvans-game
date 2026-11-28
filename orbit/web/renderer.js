import {cameraFor} from './camera.js';
const canvas=document.querySelector('#game'),ctx=canvas.getContext('2d');
const specs=[{name:'Coral',color:'#fb887c'},{name:'Azure',color:'#78c9f6'},{name:'Violet',color:'#c0a0f7'},{name:'Gold',color:'#f5cc70'}];
import {STATIONS as stations,WORLD,ROOMS,CORRIDORS,WALLS,clearPassage} from './map.js';
let players=[],bodies=[],mode='lobby',count=4;
function rect(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function label(t,x,y,size=11,color='#738c9b'){ctx.fillStyle=color;ctx.font=`${size}px "DM Sans",sans-serif`;ctx.textAlign='center';ctx.fillText(t,x,y)}
function astronaut(p){ctx.save();ctx.translate(p.x,p.y);ctx.globalAlpha=p.invisible?.35:p.alive?1:.33;ctx.fillStyle='#0005';ctx.beginPath();ctx.ellipse(0,20,20,6,0,0,Math.PI*2);ctx.fill();rect(-19,-8,9,22,4,p.color);rect(-13,-20,29,38,11,p.color,'#0005');rect(-11,8,10,17,4,p.color);rect(6,8,10,17,4,p.color);rect(-6,-14,26,13,6,'#b9e4ed','#415b70');rect(-2,-12,14,4,2,'#effcff');label(p.name+(p.alive?'':' · ghost'),0,-30,11,p.color);if(p.work>0){rect(-22,33,44,4,2,'#35464b');rect(-22,33,44*Math.min(p.work/4,1),4,2,'#d7f985')}ctx.restore()}
function draw(){ctx.clearRect(0,0,WORLD.width,WORLD.height);ctx.fillStyle='#0c131c';ctx.fillRect(0,0,WORLD.width,WORLD.height);for(let i=0;i<75;i++){ctx.fillStyle=i%3?'#65778455':'#a3bcc777';ctx.fillRect((i*137+23)%1100,(i*83+11)%590,1.5,1.5)}for(const r of CORRIDORS)rect(r.x,r.y,r.w,r.h,0,'#1a2b35');
for(const r of ROOMS)rect(r.x,r.y,r.w,r.h,0,r.color);
ctx.beginPath();for(const [x1,y1,x2,y2] of WALLS){ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);}ctx.strokeStyle='#080f17';ctx.lineWidth=14;ctx.stroke();ctx.strokeStyle='#7f9aa7';ctx.lineWidth=4;ctx.stroke();ctx.lineWidth=1;
label('CAFETERIA',550,231,10,'#8ca1ab');ctx.setLineDash([5,10]);ctx.strokeStyle='#4a6066';ctx.beginPath();ctx.arc(550,300,94,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);rect(512,272,76,56,16,'#43555e','#71838a');ctx.beginPath();ctx.ellipse(550,294,23,13,0,0,Math.PI*2);ctx.fillStyle='#e47d70';ctx.fill();label('MEET',550,318,9,'#ebc2ac');stations.forEach((s,i)=>{rect(s.x-31,s.y-22,62,43,7,'#415662','#6e848a');rect(s.x-24,s.y-16,48,25,3,'#172c32');ctx.strokeStyle='#c5f183';ctx.beginPath();ctx.moveTo(s.x-17,s.y);ctx.lineTo(s.x-8,s.y-8);ctx.lineTo(s.x+3,s.y-2);ctx.lineTo(s.x+17,s.y-11);ctx.stroke();label(s.room,s.x,s.y+42,10,'#a2b3ba');label('0'+(i+1),s.x-47,s.y+2,9,'#7b939d')});bodies.forEach(b=>{rect(b.x-18,b.y-3,35,18,8,b.color);rect(b.x-4,b.y-10,8,17,3,'#e6e7d5');label('REPORT',b.x,b.y+31,9,'#efa291')});if(players.length){players.slice().sort((a,b)=>a.y-b.y).forEach(astronaut)}else specs.slice(0,count).forEach((s,i)=>astronaut({...s,x:440+i*75,y:340,alive:true}));}

const positions=new Map();
export function renderStation(state,dt){
  mode=state?.phase||'lobby';bodies=state?.bodies||[];
  players=(state?.players||[]).map(p=>{let old=positions.get(p.id);if(p.predicted||!old||Math.hypot(old.x-p.x,old.y-p.y)>100||mode!=='playing')old={x:p.x,y:p.y};const blend=1-Math.exp(-dt*12);old.x+=(p.x-old.x)*blend;old.y+=(p.y-old.y)*blend;positions.set(p.id,old);return{...p,...old,name:p.name+(p.id===state.me.id?' · YOU':''),invisible:p.id===state.me.id&&state.me.invisibleFor>0,work:p.id===state.me.id?state.me.work:0}});
  const self=players.find(p=>p.id===state?.me.id);
  const camera=cameraFor(self,mode,canvas.width,canvas.height);
  if(mode==='playing'&&self&&self.alive){players=players.filter(p=>p.id===self.id||clearPassage(self,p));bodies=bodies.filter(b=>clearPassage(self,b));}
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.save();
  ctx.scale(camera.zoom,camera.zoom);
  ctx.translate(-camera.x,-camera.y);
  draw();
  if(state?.phase==='playing'){
    for(const t of state.me.tasks.filter(t=>!t.done)){const s=stations[t.id];ctx.strokeStyle='#d7f985';ctx.lineWidth=2;ctx.beginPath();ctx.arc(s.x,s.y,37,0,Math.PI*2);ctx.stroke();ctx.lineWidth=1;}
  }
  ctx.restore();
  const alert=state?.me.bodyAlert;
  if(mode==='playing'&&self&&alert){
    const targetX=(alert.x-camera.x)*camera.zoom,targetY=(alert.y-camera.y)*camera.zoom;
    const sx=(self.x-camera.x)*camera.zoom,sy=(self.y-camera.y)*camera.zoom;
    const dx=targetX-sx,dy=targetY-sy,angle=Math.atan2(dy,dx);
    const x=Math.max(40,Math.min(canvas.width-40,targetX)),y=Math.max(55,Math.min(canvas.height-55,targetY));
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.beginPath();ctx.moveTo(18,0);ctx.lineTo(-13,-11);ctx.lineTo(-7,0);ctx.lineTo(-13,11);ctx.closePath();ctx.fillStyle='#ffd36a';ctx.fill();ctx.strokeStyle='#172530';ctx.lineWidth=3;ctx.stroke();ctx.restore();
    label('BODY',x,y+29,14,'#ffd36a');
  }
}
