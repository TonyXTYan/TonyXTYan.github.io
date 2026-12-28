// The generator owns editorial approval. Validate only the public link shape here.
import {KITS} from './catalogue-state.mjs';
import {parseFilters} from './learning-taxonomy.mjs';
import {normalCollection} from './catalogue-recency.mjs';

export function canonicalIssue(kit,number,issue){
 return KITS.includes(kit)&&Number.isSafeInteger(number)&&number>0&&
  issue==='https://github.com/TonyXTYan/'+kit+'/issues/'+number;
}

export function checkedDate(value){
 // Require a timestamp with a zone, consistent with the offline projection.
 if(typeof value!=='string'||!/^(?!0000)\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(value))return null;
 const date=new Date(value);
 if(!Number.isFinite(date.getTime()))return null;
 // Date normalizes e.g. 30 February. Check the written day before any zone shift.
 const day=value.slice(0,10);
 return new Date(day).toISOString().slice(0,10)===day?date:null;
}

// Use the same OR-within-facet and AND-across-facets rule as runnable labs.
export function matchingPlannedTags(item,filter){
 const selected=parseFilters(filter),tags=new Set(parseFilters(item.tags||[]));
 return ['purpose','area','level','course'].every(f=>{const v=selected.filter(k=>k.startsWith(f+':'));return !v.length||v.some(k=>tags.has(k))});
}

// Discovery collections are runnable labs only; developers may inspect proposals.
export const showPlannedCollection=query=>query.get("debug")==="1"||normalCollection(query.get("collection"))==="all";
