'use strict';
// Bookmarks issued by the four-library map used a bare Lean name or a
// library, area or file fragment. Resolve against the current snapshot.
const oldScattering = new Map([
 ['BraggLasers.square_numbers',['PulsedCollision',261]],
 ['BraggLasers.price_le_durations',['PulsedCollision',287]],
 ['short_pulses',['PulsedGaussianBell',119]],
 ['final_numbers',['PulsedGaussianBell',151]],
 ['enorm_sq_unitary',['PulsedLaw',63]],
 ['enorm_pairAfter',['PulsedLaw',249]],
 ['pairAfter_one',['PulsedLaw',404]],
 ['firstPulses',['TrialBell',124]],
 ['secondPulses',['TrialBell',127]],
 ['firstPulses_split',['TrialBell',129]],
 ['secondPulses_split',['TrialBell',134]],
 ['pulses_facts',['TrialBell',140]]
]);

function mapBookmark(fragment, index, results){
 let raw;
 try{raw=decodeURIComponent(fragment)}catch{return}
 if(index.has(raw))return {result:index.get(raw)};
 const prefix='PhyslibColdAtoms.';
 let group=raw.match(/^(file|area|library)-(.+)$/),archive;
 if(raw.startsWith(prefix)){
  const suffix=raw.slice(prefix.length);
  // The old map prefixed every name with its library, even this global lemma.
  if(suffix==='ContDiffAt.twiceDiffAt')return {result:index.get(suffix)};
  const moved=index.get('PhyslibStatisticalMechanics.'+suffix);
  if(results[moved]?.module==='PhyslibStatisticalMechanics.Ensembles.MaximumEntropy')return {result:moved};
  // These declarations no longer have a one-to-one counterpart. Link to
  // their original line and show the current results in the same file.
  const item=raw.startsWith(prefix+'Scattering.')&&oldScattering.get(suffix.slice('Scattering.'.length));
  if(item){
   const [file,line]=item;
   const revision='28a643638e4129258014a0dac252afba96ebe439';
   const path='PhyslibColdAtoms/Scattering/'+file+'.lean#L'+line;
   archive={name:raw,url:'https://github.com/TonyXTYan/physlib_ColdAtoms/blob/'+revision+'/'+path};
   group=[raw,'file',prefix+'Scattering.'+file]
  }
 }
 if(!group)return;
 const key=group[2]==='PhyslibColdAtoms.BoseGas.MaximumEntropy'?
  'PhyslibStatisticalMechanics.Ensembles.MaximumEntropy':group[2];
 const members=results.filter(n=>!n.ext&&(n.module===key||(group[1]!=='file'&&n.module.startsWith(key+'.'))));
 if(members.length)return {name:key,items:new Set(members),archive,route:encodeURIComponent(raw)}
}
