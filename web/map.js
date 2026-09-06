// Task IDs remain stable: new rooms are appended after the original five.
export const WORLD={width:1800,height:1000,minX:65,minY:65,maxX:1735,maxY:940};
export const STATIONS=[
 {x:190,y:135,room:'NAVIGATION'}, {x:910,y:135,room:'ELECTRICAL'},
 {x:190,y:455,room:'MED BAY'}, {x:910,y:455,room:'ENGINE ROOM'},
 {x:550,y:100,room:'COMMS'}, {x:1450,y:135,room:'REACTOR'},
 {x:1450,y:455,room:'SECURITY'}, {x:190,y:810,room:'STORAGE'},
 {x:550,y:810,room:'OXYGEN'}, {x:910,y:810,room:'SHIELDS'},
 {x:1450,y:810,room:'CARGO BAY'},
];
export function tasksFor(slot,round){
 const first=(slot*3+(round-1)*4)%STATIONS.length;
 return [first,(first+4)%STATIONS.length,(first+7)%STATIONS.length];
}

export const ROOMS=[
 {x:70,y:65,w:280,h:145,color:'#1b323c'},
 {x:750,y:65,w:280,h:145,color:'#30313a'},
 {x:70,y:380,w:280,h:145,color:'#1b3537'},
 {x:750,y:380,w:280,h:145,color:'#313037'},
 {x:405,y:65,w:290,h:108,color:'#26323e'},
 {x:1250,y:65,w:400,h:180,color:'#342644'},
 {x:1250,y:365,w:400,h:190,color:'#213d48'},
 {x:70,y:705,w:280,h:190,color:'#3b3428'},
 {x:405,y:705,w:290,h:190,color:'#214238'},
 {x:750,y:705,w:280,h:190,color:'#31324d'},
 {x:1250,y:705,w:400,h:190,color:'#3a2e27'},
 {x:400,y:220,w:300,h:220,color:'#24363c'},
];
// Connected, winding passages. Their intersections form loops and junctions.
const routes=[
 [[190,190],[190,290],[430,290]],
 [[190,400],[190,330],[430,330]],
 [[550,150],[550,250]],
 [[680,290],[910,290],[910,190]],
 [[1010,135],[1130,135],[1130,455],[1010,455]],
 [[1130,135],[1280,135]], [[1130,455],[1280,455]],
 [[1450,535],[1450,640],[1130,640],[1130,810],[1010,810]],
 [[1450,640],[1450,735]],
 [[330,810],[780,810]],
 [[190,505],[190,610],[370,610],[370,810]],
 [[550,420],[550,610],[370,610]],
];
export const CORRIDORS=routes.flatMap(points=>points.slice(1).map((b,i)=>{
 const a=points[i];return{x:Math.min(a[0],b[0])-35,y:Math.min(a[1],b[1])-35,w:Math.abs(a[0]-b[0])+70,h:Math.abs(a[1]-b[1])+70};
}));
const floors=[...ROOMS,...CORRIDORS];
export function onFloor(x,y){return floors.some(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)}
export function canStand(x,y){
 if(!onFloor(x,y))return false;
 for(let i=0;i<16;i++){const a=i*Math.PI/8;if(!onFloor(x+Math.cos(a)*16,y+Math.sin(a)*16))return false;}
 return true;
}
export function safePosition(p){
 if(canStand(p.x,p.y))return{x:p.x,y:p.y};
 let best={x:550,y:350},distance=Infinity;
 for(let y=80;y<940;y+=10)for(let x=80;x<1740;x+=10){const d=(x-p.x)**2+(y-p.y)**2;if(d<distance&&canStand(x,y)){best={x,y};distance=d;}}
 return best;
}
export function clearPassage(a,b){
 const steps=Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/4);
 for(let i=0;i<=steps;i++){const t=steps?i/steps:0;if(!onFloor(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false;}
 return true;
}
// Generate the visible wall outline from the same floor plan used by physics.
export const WALLS=[];
for(let y=0;y<WORLD.height;y+=5)for(let x=0;x<WORLD.width;x+=5){
 if(!onFloor(x+2.5,y+2.5))continue;
 if(!onFloor(x-2.5,y+2.5))WALLS.push([x,y,x,y+5]);
 if(!onFloor(x+7.5,y+2.5))WALLS.push([x+5,y,x+5,y+5]);
 if(!onFloor(x+2.5,y-2.5))WALLS.push([x,y,x+5,y]);
 if(!onFloor(x+2.5,y+7.5))WALLS.push([x,y+5,x+5,y+5]);
}
