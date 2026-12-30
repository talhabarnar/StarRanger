(function(root){"use strict";
const ids=["player","0","0-alt","1","1-alt","2","2-alt","0-modern","1-modern","2-modern"];
const names=["RANGER INTERCEPTOR","SCOUT RECON","MANTA SCOUT","CORSAIR HEAVY","BASTION CORSAIR","OVERSEER COMMAND","WRAITH OVERSEER","SPECTRE / SCOUT","MONOLITH / HEAVY","ECLIPSE / COMMAND"];
const descriptions=["Classic Ranger, re-rendered in Blender.","Classic scout hull.","Classic crescent scout.","Classic armored corsair.","Classic separated outriggers.","Classic command cruiser.","Classic command variant.","Swept composite wings and a split aft silhouette.","Broad ceramic armor and recessed mechanical bays.","Open diamond wings and a luminous central lens."];
function select(kind,player,skin,mode="mixed"){if(player)return "player";return mode==="modern"||(mode==="mixed"&&skin)?kind+"-modern":String(kind)+(skin?"-alt":"")}
function create(onReady){const cache=new Map();function get(id){if(!ids.includes(id)||typeof root.Image!=="function")return null;let r=cache.get(id);if(!r){const img=new root.Image();r={img,ready:false,failed:false};cache.set(id,r);img.onload=()=>{r.ready=img.naturalWidth===768&&img.naturalHeight===768;r.failed=!r.ready;if(r.ready)onReady?.(id)};img.onerror=()=>{r.failed=true};img.src="fleet768/"+id+".webp?v=39-final"}return r.ready?r.img:null}
return {get,loadAll:()=>ids.forEach(get)}}
const api={ids,names,descriptions,select,create};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.FleetStudio=api;
})(typeof globalThis!=="undefined"?globalThis:this);
