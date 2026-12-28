// Interface font comparison. The default is Optima with self-hosted CMU Sans fallback.
export const fontChoices=[['default','Default (Optima / CMU Sans)'],['optima','Optima (device font)'],['cmu-sans','CMU Sans Serif']];
export const validFont=value=>fontChoices.some(([id])=>id===value)?value:'default';
export function fontSelection(){
 const q=new URLSearchParams(location.search);
 if(q.has('font'))return validFont(q.get('font'));
 try{return validFont(localStorage.getItem('physics-ui-font-preview-v2'))}catch{return 'default'}
}
export function installFontPreview(select,onchange,enabled=true){
 select.replaceChildren(...fontChoices.map(([value,label])=>Object.assign(document.createElement('option'),{value,textContent:label})));
 select.value=enabled?fontSelection():"default";
 if(['default','optima'].includes(select.value))select.title='Uses Optima if installed on this device; otherwise CMU Sans Serif.';
 const apply=()=>{
  const value=validFont(select.value);document.documentElement.dataset.previewFont=value;
  select.title=['default','optima'].includes(value)?'Uses Optima if installed on this device; otherwise CMU Sans Serif.':'Compare titles and explanatory text (controls, numbers and equations unchanged).';
  if(enabled)try{localStorage.setItem('physics-ui-font-preview-v2',value)}catch{}
 };
 apply();
 select.onchange=()=>{apply();onchange?.()};
 return select;
}
