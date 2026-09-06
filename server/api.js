import {apply,addPlayer,createRoom,view,GameError} from './engine.js';
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const token=()=>crypto.randomUUID()+crypto.randomUUID();
export function api(store){return async function(request){
  try{
    const url=new URL(request.url);if(url.pathname==='/api/health')return json({ok:true});
    if(request.method!=='POST')return json({error:'Use POST.'},405);
    const origin=request.headers.get('origin');if(origin&&origin!==url.origin)return json({error:'Cross-site requests are not allowed.'},403);
    if(!(request.headers.get('content-type')||'').startsWith('application/json'))return json({error:'Use JSON.'},415);
    const raw=await request.text();if(raw.length>4096)return json({error:'Request too large.'},413);
    let body;try{body=JSON.parse(raw)}catch{return json({error:'Invalid JSON.'},400)}
    if(!body||typeof body!=='object'||Array.isArray(body))return json({error:'Invalid request.'},400);
    const now=Date.now();
    const clientId=typeof body.clientId==='string'?body.clientId.slice(0,80):null;
    if(url.pathname==='/api/rooms'){
      const secret=token();let room;
      for(let i=0;i<5;i++){const code=Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%31]).join('');room=createRoom(code,secret,body.name,now);if(clientId){room.players[0].controllerId=clientId;room.players[0].controllerSeen=now;}if(await store.create(room))return json({token:secret,state:view(room,room.players[0],now)},201)}
      throw new GameError('Could not create a room. Please try again.',503);
    }
    const match=url.pathname.match(/^\/api\/rooms\/([A-Z2-9]{6})\/(join|command)$/);if(!match)throw new GameError('Room not found. Check the six-character code.',404);
    const code=match[1];const secret=match[2]==='join'?token():request.headers.get('authorization')?.replace(/^Bearer /,'');
    if(!secret)throw new GameError('Please join the room first.',401);
    for(let attempt=0;attempt<12;attempt++){
      const stored=await store.get(code);if(!stored||stored.room.expires<now)throw new GameError('This room does not exist or has expired. Create a new one.',404);
      const r=stored.room;let state;
      if(match[2]==='join'){const p=addPlayer(r,secret,body.name,now);if(clientId){p.controllerId=clientId;p.controllerSeen=now;}r.updated=now;r.expires=now+7200000;state=view(r,p,now)}else state=apply(r,secret,body,now);
      if(await store.save(code,r,stored.version))return json(match[2]==='join'?{token:secret,state}:state);
    }
    throw new GameError('The station is busy. Reconnecting…',503);
  }catch(e){if(!(e instanceof GameError))console.error('Room API error',e);return json({error:e instanceof GameError?e.message:'Connection problem. Please try again.',...(e.code?{code:e.code}:{})},e.status||500)}
}}
export class MemoryStore{
  rooms=new Map();
  async create(room){const existing=this.rooms.get(room.code);if(existing&&existing.room.expires>Date.now())return false;this.rooms.set(room.code,{room:structuredClone(room),version:1});return true}
  async get(code){return structuredClone(this.rooms.get(code))}
  async save(code,room,version){if(this.rooms.get(code)?.version!==version)return false;this.rooms.set(code,{room:structuredClone(room),version:version+1});return true}
}
export class D1Store{
  constructor(db){this.db=db}
  async create(r){await this.db.prepare('DELETE FROM rooms WHERE expires < ?').bind(Date.now()).run();const result=await this.db.prepare('INSERT OR IGNORE INTO rooms (code, state, version, expires) VALUES (?, ?, 1, ?)').bind(r.code,JSON.stringify(r),r.expires).run();return result.meta.changes===1}
  async get(code){const row=await this.db.prepare('SELECT state, version FROM rooms WHERE code = ?').bind(code).first();return row?{room:JSON.parse(row.state),version:row.version}:null}
  async save(code,r,version){const result=await this.db.prepare('UPDATE rooms SET state = ?, version = version + 1, expires = ? WHERE code = ? AND version = ?').bind(JSON.stringify(r),r.expires,code,version).run();return result.meta.changes===1}
}
