// Cancels a scheduled resume when the menu reopens before the next paint.
export function overlayGate(schedule,hold,resume){
 let epoch=0,held=false;
 return {
  get held(){return held},
  set(open){
   const id=++epoch;
   if(open){held=true;hold();return}
   schedule(()=>schedule(()=>{if(id!==epoch)return;held=false;resume()}));
  }
 };
}
