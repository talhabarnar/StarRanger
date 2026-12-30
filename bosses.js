/* Original fictional arcade guardian encounters. No external assets. */
(function(root){"use strict";
const TAU=Math.PI*2;
const types=Object.freeze([
 {id:"forge",name:"FORGE WARDEN",color:"#ff9d56",world:"lava",route:"orbit",pattern:"FAN VOLLEY",width:336,hp:38},
 {id:"cryo",name:"CRYO LEVIATHAN",color:"#7bf0ff",world:"ice",route:"orbit",pattern:"TWIN SHARD WAVES",width:330,hp:42},
 {id:"gravity",name:"GRAVITY SENTINEL",color:"#dca5ff",world:"blackhole",route:"orbit",pattern:"ROTATING ENERGY RINGS",width:318,hp:46},
 {id:"prism",name:"PRISM COLOSSUS",color:"#8affb0",world:"crystal",route:"surface",pattern:"CROSSING PULSE WAVES",width:326,hp:44}
].map(Object.freeze));
const byId=id=>types.find(t=>t.id===id)||null;
const themes={"lava":"forge","ice":"cryo","blackhole":"gravity","fog":"gravity","storm":"gravity","crystal":"prism","ocean":"cryo","desert":"forge"};
const itinerary=["lava","lava","lava","blackhole","fog","ice","ice","ice","storm","crystal","ocean","desert"];
function typeFor(wave,theme){return byId(themes[theme||itinerary[(Math.max(1,wave)-1)%12]])||types[(Math.max(1,wave)-1)%types.length]}
function make(wave,type,damage){
 const maxHp=Math.ceil((type.hp+Math.min(100,Math.max(0,wave-1)*3))*(1+.55*Math.max(0,damage-1)));
 return {type,x:360,y:-160,age:0,phase:1,maxHp,hp:maxHp,entry:1.7,cooldown:1.35,telegraph:0,volley:0,hit:0,dead:false,defeat:0};
}
function phaseFor(b){return b.hp/b.maxHp<=.34?3:b.hp/b.maxHp<=.67?2:1}
function contains(b,x,y,extra=0){return Math.pow((x-b.x)/(b.type.width*.405+extra),2)+Math.pow((y-b.y)/(b.type.width*.285+extra),2)<=1}
function step(b,dt,shots){
 if(b.dead){b.defeat=Math.max(0,b.defeat-dt);return ""}
 b.age+=dt;b.hit=Math.max(0,b.hit-dt);
 if(b.entry>0){b.entry=Math.max(0,b.entry-dt);let v=1-b.entry/1.7;b.y=-160+332*(v*v*(3-2*v));return ""}
 const next=phaseFor(b);let effect="";
 if(next!==b.phase){b.phase=next;b.cooldown=Math.max(b.cooldown,1.05);b.telegraph=.66;effect="boss:phase";}
 const speed=[.0,.70,.94,1.21][b.phase], amp=80+b.phase*17;
 b.x=360+Math.sin(b.age*speed)*amp;
 b.y=170+Math.sin(b.age*.91+b.phase)*22;
 b.cooldown-=dt;b.telegraph=b.cooldown<.62?Math.max(0,b.cooldown):0;
 if(b.cooldown>0)return effect;
 b.volley++;b.cooldown=Math.max(.92,1.9-b.phase*.23);
 const emit=(x,y,angle,speed)=>{if(shots.length<52)shots.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,boss:true,color:b.type.color})};
 const fan=(x,y,n,angle,w,vel)=>{for(let j=0;j<n;j++)emit(x,y,angle+(j-(n-1)/2)*w,vel)};
 const vel=135+b.phase*35;
 if(b.type.id==="forge")fan(b.x,b.y+60,5+b.phase*2,Math.PI/2,.13,vel);
 else if(b.type.id==="cryo"){fan(b.x-85,b.y+28,3+b.phase,Math.PI/2-.17,.16,vel);fan(b.x+85,b.y+28,3+b.phase,Math.PI/2+.17,.16,vel)}
 else if(b.type.id==="gravity"){const n=9+b.phase*3,offset=b.volley*.37;for(let j=0;j<n;j++)emit(b.x,b.y,TAU*j/n+offset,vel*.9)}
 else {const turn=b.volley%2===0?1:-1;fan(b.x+turn*88,b.y+18,5+b.phase*2,Math.PI/2+turn*.36,.15,vel);}
 return "boss:pulse";
}
function damage(b,shot){if(!b||b.dead||b.entry>0||!contains(b,shot.x,shot.y,1))return false;b.hp=Math.max(0,b.hp-shot.damage);b.hit=.12;return true}
const api={types,byId,typeFor,make,contains,step,damage,phaseFor};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.StarRangerBosses=api;
})(typeof globalThis!=="undefined"?globalThis:this);
