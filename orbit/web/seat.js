// sessionStorage is copied by Duplicate Tab. An exclusive browser lock prevents
// the copy from claiming the original tab's seat. The server also checks owners.
export async function acquireSeatLock(seat, locks=globalThis.navigator?.locks) {
  if(!locks)return{acquired:true,release(){}};
  let release;
  const held=new Promise(resolve=>release=resolve);
  return new Promise((resolve,reject)=>{
    locks.request(`orbit-seat:${seat.code}:${seat.id||seat.token}`,{mode:'exclusive',ifAvailable:true},async lock=>{
      resolve({acquired:!!lock,release});
      if(lock)await held;
    }).catch(reject);
  });
}
export function savedSeatForRoom(saved, room) {
  return saved?.token&&saved?.code&&(!room||saved.code===room.toUpperCase())?saved:null;
}
