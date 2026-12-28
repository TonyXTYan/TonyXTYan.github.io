import {themeValue,isSkyScene} from './design.mjs';
// Native observational sky photographs keep their established dark rendering.
// GR's lens and merger recordings are sky-dominated; mixed diagram/sky labs
// (e.g. trip) use their native light renderer, which preserves dark sky panes.
export const isRecordedSky=(kit,name)=>kit==='GRKit'&&['lens','merger'].includes(name);
// One global renderer budget, plus a separately bounded video budget.
export function claimPreviewSlot(budget,source){
 if(source==='still')return false;
 if(source!=='live'){
  if(budget.video>=budget.maxVideo)return false;
  budget.video++;return true;
 }
 if(budget.live>=budget.maxLive)return false;
 budget.live++;return true;
}
