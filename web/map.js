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
