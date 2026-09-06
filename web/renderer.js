import {cameraFor} from './camera.js';
const canvas=document.querySelector('#game'),ctx=canvas.getContext('2d');
const specs=[{name:'Coral',color:'#fb887c'},{name:'Azure',color:'#78c9f6'},{name:'Violet',color:'#c0a0f7'},{name:'Gold',color:'#f5cc70'}];
import {STATIONS as stations,WORLD} from './map.js';
let players=[],bodies=[],mode='lobby',count=4;
function rect(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function label(t,x,y,size=11,color='#738c9b'){ctx.fillStyle=color;ctx.font=`${size}px "DM Sans",sans-serif`;ctx.textAlign='center';ctx.fillText(t,x,y)}
function astronaut(p){ctx.save();ctx.translate(p.x,p.y);ctx.globalAlpha=p.alive?1:.33;ctx.fillStyle='#0005';ctx.beginPath();ctx.ellipse(0,20,20,6,0,0,Math.PI*2);ctx.fill();rect(-19,-8,9,22,4,p.color);rect(-13,-20,29,38,11,p.color,'#0005');rect(-11,8,10,17,4,p.color);rect(6,8,10,17,4,p.color);rect(-6,-14,26,13,6,'#b9e4ed','#415b70');rect(-2,-12,14,4,2,'#effcff');label(p.name+(p.alive?'':' · ghost'),0,-30,11,p.color);if(p.work>0){rect(-22,33,44,4,2,'#35464b');rect(-22,33,44*Math.min(p.work/4,1),4,2,'#d7f985')}ctx.restore()}
function draw(){ctx.clearRect(0,0,WORLD.width,WORLD.height);ctx.fillStyle='#0c131c';ctx.fillRect(0,0,WORLD.width,WORLD.height);for(let i=0;i<75;i++){ctx.fillStyle=i%3?'#65778455':'#a3bcc777';ctx.fillRect((i*137+23)%1100,(i*83+11)%590,1.5,1.5)}rect(42,40,1716,910,32,'#172530','#3a4c59');ctx.save();ctx.beginPath();ctx.roundRect(48,46,1704,898,26);ctx.clip();ctx.strokeStyle='#24343f';ctx.lineWidth=1;for(let x=50;x<1760;x+=38){ctx.beginPath();ctx.moveTo(x,40);ctx.lineTo(x,950);ctx.stroke()}for(let y=40;y<950;y+=38){ctx.beginPath();ctx.moveTo(40,y);ctx.lineTo(1760,y);ctx.stroke()}ctx.restore();const rooms=[[70,65,280,145,'#1b323c'],[750,65,280,145,'#30313a'],[70,380,280,145,'#1b3537'],[750,380,280,145,'#313037'],[405,65,290,108,'#26323e'],[1250,65,400,180,'#342644'],[1250,365,400,190,'#213d48'],[70,705,280,190,'#3b3428'],[405,705,290,190,'#214238'],[750,705,280,190,'#31324d'],[1250,705,400,190,'#3a2e27']];rooms.forEach(([x,y,w,h,c])=>{rect(x,y,w,h,14,c,'#4c606944')});label('← CAFETERIA   /   REACTOR & SECURITY →',1100,300,11,'#9bacb8');label('STORAGE  /  OXYGEN  /  SHIELDS  /  CARGO BAY ↓',900,640,11,'#9bacb8');label('CAFETERIA',550,231,10,'#8ca1ab');ctx.setLineDash([5,10]);ctx.strokeStyle='#4a6066';ctx.beginPath();ctx.arc(550,300,94,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);rect(512,272,76,56,16,'#43555e','#71838a');ctx.beginPath();ctx.ellipse(550,294,23,13,0,0,Math.PI*2);ctx.fillStyle='#e47d70';ctx.fill();label('MEET',550,318,9,'#ebc2ac');stations.forEach((s,i)=>{rect(s.x-31,s.y-22,62,43,7,'#415662','#6e848a');rect(s.x-24,s.y-16,48,25,3,'#172c32');ctx.strokeStyle='#c5f183';ctx.beginPath();ctx.moveTo(s.x-17,s.y);ctx.lineTo(s.x-8,s.y-8);ctx.lineTo(s.x+3,s.y-2);ctx.lineTo(s.x+17,s.y-11);ctx.stroke();label(s.room,s.x,s.y+42,10,'#a2b3ba');label('0'+(i+1),s.x-47,s.y+2,9,'#7b939d')});bodies.forEach(b=>{rect(b.x-18,b.y-3,35,18,8,b.color);rect(b.x-4,b.y-10,8,17,3,'#e6e7d5');label('REPORT',b.x,b.y+31,9,'#efa291')});if(players.length){players.slice().sort((a,b)=>a.y-b.y).forEach(astronaut)}else specs.slice(0,count).forEach((s,i)=>astronaut({...s,x:440+i*75,y:340,alive:true}));}

const positions=new Map();
export function renderStation(state,dt){
  mode=state?.phase||'lobby';bodies=state?.bodies||[];
  players=(state?.players||[]).map(p=>{let old=positions.get(p.id);if(p.predicted||!old||Math.hypot(old.x-p.x,old.y-p.y)>100||mode!=='playing')old={x:p.x,y:p.y};const blend=Math.min(1,dt*18);old.x+=(p.x-old.x)*blend;old.y+=(p.y-old.y)*blend;positions.set(p.id,old);return{...p,...old,name:p.name+(p.id===state.me.id?' · YOU':''),work:p.id===state.me.id?state.me.work:0}});
  const self=players.find(p=>p.id===state?.me.id);
  const camera=cameraFor(self,mode,canvas.width,canvas.height);
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.save();
  ctx.scale(camera.zoom,camera.zoom);
  ctx.translate(-camera.x,-camera.y);
  draw();
  if(state?.phase==='playing'){
    for(const t of state.me.tasks.filter(t=>!t.done)){const s=stations[t.id];ctx.strokeStyle='#d7f985';ctx.lineWidth=2;ctx.beginPath();ctx.arc(s.x,s.y,37,0,Math.PI*2);ctx.stroke();ctx.lineWidth=1;}
  }
  ctx.restore();
}
