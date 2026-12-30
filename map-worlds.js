/* V33 local map kit: independent original Blender layers, deterministic routes, dynamic material FX. */
(function(root){"use strict";
const THEMES=Object.freeze(["lava","ice"]),ROUTES=Object.freeze(["auto","orbit","surface"]);
const urls={lava:{sky:"maps/lava_sky.webp",planet:"maps/lava_planet.webp",moon:"maps/lava_moon.webp",platform:"maps/lava_platform.webp",corridor:"maps/lava_corridor.webp",surface:"studio/lava.webp",mask:"maps/lava_flow_mask.png"},ice:{sky:"maps/ice_sky.webp",planet:"maps/ice_planet.webp",moon:"maps/ice_moon.webp",platform:"maps/ice_platform.webp",corridor:"maps/ice_corridor.webp",surface:"studio/ice.webp",mist:"maps/ice_mist.webp"}};
// A coherent journey: enter a sector, fly below the atmosphere, then depart.
const ITINERARY=Object.freeze([
 ["lava","orbit","IGNIS / ORBITAL ARRIVAL"],["lava","surface","IGNIS / MOLTEN RIVER"],["lava","orbit","IGNIS / REFINERY TRANSIT"],
 ["blackhole","orbit","EVENT HORIZON / GRAVITY WELL"],["fog","surface","VEIL / LOST VALLEY"],
 ["ice","orbit","BOREAL / ORBITAL ARRIVAL"],["ice","surface","BOREAL / GLACIER PASS"],["ice","orbit","BOREAL / POLAR RELAY"],
 ["storm","surface","TEMPEST / CLOUD FRONT"],["crystal","surface","PRISM / CRYSTAL FOREST"],
 ["ocean","surface","ABYSS / OPEN WATER"],["desert","surface","SOLARA / DUNE SEA"]
].map(a=>Object.freeze(a)));
function journeyFor(wave=1,selection="auto",route="auto"){
 wave=Math.max(1,Math.floor(wave)||1);
 const auto=selection==="auto", index=(wave-1)%ITINERARY.length, cycle=Math.floor((wave-1)/ITINERARY.length)+1;
 const a=auto?ITINERARY[index]:[selection,THEMES.includes(selection)?((wave-1)%3===1?"surface":"orbit"):(selection==="blackhole"?"orbit":"surface"),selection.toUpperCase()];
 const mode=THEMES.includes(a[0])&&route!=="auto"&&ROUTES.includes(route)?route:a[1];
 return Object.freeze({theme:a[0],mode,stage:auto?a[2]:a[2]+" / "+mode.toUpperCase(),index:auto?index+1:((wave-1)%3)+1,total:auto?ITINERARY.length:3,cycle:auto?cycle:Math.floor((wave-1)/3)+1,auto});
}
function hash(n){n=(n>>>0);n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return (n^(n>>>16))>>>0}
function layoutFor(theme,wave=1,seed=0,route="auto",automatic=true){
 if(!THEMES.includes(theme))return null;wave=Math.max(1,Math.floor(wave)||1);const pass=automatic?Math.floor((wave-1)/8):wave-1;
 const mode=route==="orbit"||route==="surface"?route:(pass%2===0?"orbit":"surface");
 const v=hash((seed>>>0)^Math.imul(wave,2713)^Math.imul(theme==="lava"?1:2,137));
 return Object.freeze({theme,mode,wave,seed:seed>>>0,variant:v%4,mirror:!!(v&1),planetOffset:((v>>>8)%61-30)/1000,moonOffset:((v>>>16)%81-40)/1000,platformShift:((v>>>24)%31-15)/1000,key:theme+":"+mode+":"+wave+":"+(seed>>>0),label:mode==="orbit"?"ORBITAL PLATFORM":"PLANET SURFACE"});
}
const VERT="#version 300 es\nin vec2 pos;out vec2 uv;void main(){uv=pos*.5+.5;gl_Position=vec4(pos,0.,1.);}";
const FRAG="#version 300 es\nprecision highp float;in vec2 uv;uniform sampler2D source;uniform sampler2D maskTex;uniform float time;out vec4 outColor;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec2 p=uv;float m=texture(maskTex,p).r;float t=time;float w=n(p*vec2(31.,42.)+vec2(.0,t*.8));float d=n(p*vec2(16.,22.)+vec2(t*.06,t*.50));vec2 delta=vec2(.0035*sin(p.y*112.+t*2.4+w*5.),.008*(d-.5)+.0035*sin(p.x*42.+t*1.1))*m;vec2 q=clamp(p+delta,0.,1.);float m2=texture(maskTex,q).r;vec3 base=texture(source,p).rgb;vec3 rip=texture(source,q).rgb;float pulse=pow(.5+.5*sin(p.y*78.+t*3.0+w*6.+p.x*9.),3.);float flame=.10+.28*pulse;vec3 hot=mix(base,rip,m*m2*.90)+vec3(1.,.32,.028)*m*m2*flame*(.13+.50*d);outColor=vec4(clamp(hot,0.,1.),1.);}";
function flowRenderer(doc,source,mask){
 let cv=doc.createElement("canvas"),gl;
 try{gl=cv.getContext("webgl2",{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:"low-power"});}catch{return null}
 if(!gl)return null;
 try{
 const compile=(k,s)=>{let o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
 let p=gl.createProgram(),vs=compile(gl.VERTEX_SHADER,VERT),fs=compile(gl.FRAGMENT_SHADER,FRAG);gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 gl.useProgram(p);let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);let a=gl.getAttribLocation(p,"pos");gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 const tex=(im,i,name)=>{gl.activeTexture(gl.TEXTURE0+i);let o=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,o);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.uniform1i(gl.getUniformLocation(p,name),i)};
 tex(source,0,"source");tex(mask,1,"maskTex");const time=gl.getUniformLocation(p,"time");cv.width=720;cv.height=820;gl.viewport(0,0,cv.width,cv.height);let last=-100,lost=false;cv.addEventListener("webglcontextlost",e=>{e.preventDefault();lost=true});
 return {render(t){if(lost||gl.isContextLost())return null;if(Math.abs(t-last)>=.048){last=t;gl.uniform1f(time,t);gl.drawArrays(gl.TRIANGLES,0,3);gl.flush()}return cv}};
 }catch(e){console.warn("Flow shader unavailable",String(e));return null}
}
const hiUrls=Object.freeze({lava:{corridor:"maps6k/lava_corridor.webp",platform:"maps6k/lava_platform.webp"},ice:{corridor:"maps6k/ice_corridor.webp",platform:"maps6k/ice_platform.webp"}});
function create(doc,onReady=()=>{}){
 if(!doc||typeof root.Image!=="function")return null;const assets={};
 for(const theme of THEMES){assets[theme]={};for(const [k,url] of Object.entries(urls[theme])){const image=new root.Image(),a={im:image,ready:false,failed:false};image.onload=()=>{a.ready=true;onReady()};image.onerror=()=>{a.failed=true;onReady()};image.src=url+"?v=38";assets[theme][k]=a}}
 let flow=null,flowTried=false,glowMask=null;
 const hiAssets=new Map();
 function getHi(theme,key,wanted){
  if(wanted!=="6k")return null;const id=theme+":"+key;
  if(hiAssets.has(id)){const o=hiAssets.get(id);return o.ready?o.im:null}
  if(hiAssets.size>=2){const first=hiAssets.keys().next().value;hiAssets.delete(first)}
  const im=new root.Image(),o={im,ready:false,failed:false};hiAssets.set(id,o);
  im.onload=()=>{o.ready=true;onReady()};im.onerror=()=>{o.failed=true;onReady()};im.src=hiUrls[theme][key]+"?v=38";return null;
 }

 const ready=(theme,keys)=>keys.every(k=>assets[theme][k]&&assets[theme][k].ready);
 const im=(theme,key)=>assets[theme][key].im;
 function drawLayer(ctx,image,w,h,dx=0,dy=0,zoom=1,mirror=false){ctx.save();ctx.translate(w/2+dx,h/2+dy);ctx.scale(mirror?-1:1,1);ctx.drawImage(image,-w*zoom/2,-h*zoom/2,w*zoom,h*zoom);ctx.restore()}
 function fallbackGlow(){try{const c=doc.createElement("canvas");c.width=720;c.height=820;const g=c.getContext("2d");g.drawImage(im("lava","mask"),0,0,720,820);const a=g.getImageData(0,0,720,820);for(let j=0;j<a.data.length;j+=4){let v=a.data[j];a.data[j]=255;a.data[j+1]=85;a.data[j+2]=12;a.data[j+3]=v}g.putImageData(a,0,0);return c}catch{return null}}
 // Prefilter the two occupied side strips once at the actual canvas pixel density.
 // This avoids resampling a 7.9 MP transparent texture every animation frame.
 const corridorCache=new Map();
 function corridorStrips(theme,ctx,w,h,tile){
  let density=1;try{density=Math.max(1,Math.min(4,Math.abs(ctx.getTransform().a)||1))}catch{}
  const iw=tile.naturalWidth||tile.width,ih=tile.naturalHeight||tile.height;
  const fullW=Math.round(w*density),fullH=Math.round(h*density),key=theme+":"+fullW+":"+fullH+":"+iw+":"+ih;
  if(corridorCache.has(key))return corridorCache.get(key);
  if(!iw||!ih)return null;
  const frac=.30,sourceW=Math.ceil(iw*frac),targetW=Math.ceil(fullW*sourceW/iw),fraction=sourceW/iw;
  const sides=[false,true].map(right=>{const c=doc.createElement("canvas");c.width=targetW;c.height=fullH;const g=c.getContext("2d");g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";g.drawImage(tile,right?iw-sourceW:0,0,sourceW,ih,0,0,targetW,fullH);return c});
  const item={sides,fraction};corridorCache.set(key,item);
  if(corridorCache.size>6)corridorCache.delete(corridorCache.keys().next().value);
  return item;
 }
 // Authored corridor repeats vertically; alternate vertical reflection joins like edges.
 function drawCorridor(ctx,w,h,l,pan,flight,detail){
  const native=getHi(l.theme,"corridor",detail),tile=native|| (ready(l.theme,["corridor"])?im(l.theme,"corridor"):im(l.theme,"platform")),
        dist=flight.distance||0,zoom=1.055,th=h*zoom,tw=w*zoom,
        row=Math.floor(dist/th),offset=((dist%th)+th)%th,
        shift=pan*w*.016,edgeY=(flight.vertical||0)*10,strips=ready(l.theme,["corridor"])?corridorStrips(l.theme,ctx,tw,th,tile):null;
  for(let j=-2;j<=1;j++){
   const y=j*th+offset+edgeY,index=row-j,flip=Boolean(index&1);
   if(y>h||y+th<0)continue;
   ctx.save();ctx.translate(w/2+shift,y+(flip?th:0));ctx.scale(1,flip?-1:1);
   if(strips){const sw=tw*strips.fraction;ctx.imageSmoothingQuality="medium";ctx.drawImage(strips.sides[0],-tw/2,0,sw,th+.6);ctx.drawImage(strips.sides[1],tw/2-sw,0,sw,th+.6)}
   else{ctx.imageSmoothingQuality="high";ctx.drawImage(tile,-tw/2,0,tw,th+.6);}
   ctx.restore();
  }
  const color=l.theme==="lava"?"rgba(255,166,73,":"rgba(90,225,255,";
  for(let side of [-1,1])for(let i=-1;i<13;i++){
   const py=((i*74+dist)% (h+148)+h+148)%(h+148)-74,px=w/2+side*w*.382+shift;
   const pulse=.33+.52*Math.pow(.5+.5*Math.sin(dist*.035-i*.8),3);
   ctx.fillStyle=color+pulse+")";ctx.fillRect(px-1.5,py,3,10);
  }
  return native?"6K":ready(l.theme,["corridor"])?"3K":"COMPATIBILITY";
 }
 function drawOrbit(ctx,w,h,l,t,pan,flight,detail){
  if(!ready(l.theme,["sky","planet","moon","platform"]))return false;
  const a=l.theme,mir=l.mirror,move=Math.sin(t*.17);
  const compositions=[[-.065,.015,.94,-.025], [.065,-.038,1.08,.025],[-.025,-.10,1.13,-.045],[.045,.052,.88,.045]];
  const [shiftX,shiftY,planetZoom,stationShift]=compositions[l.variant];
  drawLayer(ctx,im(a,"sky"),w,h,pan*w*.013+move*w*.005,Math.cos(t*.11)*h*.006,1.08,mir);
  drawLayer(ctx,im(a,"planet"),w,h,(l.planetOffset+shiftX)*w+pan*w*.036+move*w*.011,(shiftY+Math.sin(t*.12)*.013)*h,planetZoom,mir);
  drawLayer(ctx,im(a,"moon"),w,h,(l.moonOffset-shiftX*.45)*w+pan*w*.058+Math.sin(t*.21)*w*.016,(shiftY*.4+Math.cos(t*.13)*.018)*h,1.015,mir);
  let tier;if(flight)tier=drawCorridor(ctx,w,h,l,pan,flight,detail);else{const native=getHi(a,"platform",detail);ctx.save();ctx.imageSmoothingQuality="high";drawLayer(ctx,native||im(a,"platform"),w,h,pan*w*.006,(l.platformShift+stationShift)*h+Math.sin(t*.15)*h*.011,1.085,mir);ctx.restore();tier=native?"6K":"3K";}
  // Subtle tinted in-world ambient grade, not a foreground obstruction.
  ctx.fillStyle=a==="lava"?"rgba(4,2,8,.06)":"rgba(3,10,19,.045)";ctx.fillRect(0,0,w,h);
  return {tier};
 }
 function drawSurface(ctx,w,h,l,t,pan,flight){
  if(!ready(l.theme,["surface"]))return false;
  let surf=im(l.theme,"surface"),glActive=false;
  if(l.theme==="lava"&&ready("lava",["mask"])){if(!flowTried){flowTried=true;flow=flowRenderer(doc,surf,im("lava","mask"));if(!flow)glowMask=fallbackGlow()}if(flow){const f=flow.render(t);if(f){surf=f;glActive=true}}}
  const travel=flight?flight.distance:0,dx=pan*w*.012+Math.sin(t*.13+travel*.001)*w*.006,dy=Math.cos(t*.10+travel*.0013)*h*.025+(flight?flight.vertical*8:0),zoom=flight?1.10+.035*Math.sin(travel*.001):1.065;
  drawLayer(ctx,surf,w,h,dx,dy,zoom,l.mirror);
  if(l.theme==="lava"&&!glActive&&glowMask){ctx.save();ctx.globalAlpha=.08+.05*Math.sin(t*1.8);ctx.globalCompositeOperation="screen";drawLayer(ctx,glowMask,w,h,dx,dy,zoom,l.mirror);ctx.restore()}
  if(l.theme==="ice"&&ready("ice",["mist"])){const mist=im("ice","mist");ctx.save();ctx.globalAlpha=.20;const shift=((t*14)% (w*2))-w;ctx.drawImage(mist,shift,h*.48,w*1.30,h*.36);ctx.drawImage(mist,shift+w*1.75,h*.67,w*1.40,h*.28);ctx.restore()}
  ctx.fillStyle=l.theme==="lava"?"rgba(6,3,9,.075)":"rgba(5,16,23,.09)";ctx.fillRect(0,0,w,h);return {animated:glActive||l.theme==="ice"};
 }
 return {draw(ctx,w,h,theme,wave,seed,route,automatic,time,pan=0,flight=null,detail="3k"){const l=layoutFor(theme,wave,seed,route,automatic);if(!l)return null;let value=l.mode==="orbit"?drawOrbit(ctx,w,h,l,time,pan,flight,detail):drawSurface(ctx,w,h,l,time,pan,flight);if(!value)return null;return {...l,backend:l.mode==="orbit"?(flight?("SCROLLING BLENDER CORRIDOR / "+value.tier):("LAYERED BLENDER ORBIT / "+value.tier)):theme==="lava"?(value.animated?"LAVA FLOW / GPU":"LAVA FLOW COMPATIBILITY"):"GLACIER / DRIFTING MIST"}},isLoaded(theme,mode){return ready(theme,mode==="orbit"?["sky","planet","moon","platform"]:["surface"])}}
}
// Hold only a small copy of the clean background, never the gameplay frame.
function createTransition(doc,w,h){
 const old=doc.createElement("canvas");old.width=720;old.height=Math.round(720*h/w);const c=old.getContext("2d");
 let key=null,last=-Infinity,start=-Infinity,valid=false;
 return {apply(ctx,canvas,next,t){
  if(key!==next){start=t;key=next;}
  const elapsed=Math.max(0,t-start),p=Math.min(1,elapsed/1.15);
  if(valid&&p<1){ctx.save();ctx.globalAlpha=(1-p)*(1-p)*(1+2*p);ctx.drawImage(old,0,0,w,h);ctx.restore();return p;}
  if(!valid||t-last>.36){const sw=Math.max(720,Math.min(2160,canvas.width||720));if(old.width!==sw){old.width=sw;old.height=Math.round(sw*h/w)}c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";c.drawImage(canvas,0,0,canvas.width,canvas.height,0,0,old.width,old.height);valid=true;last=t;}
  return 1;
 }};
}
const api={THEMES,ROUTES,ITINERARY,journeyFor,urls,hiUrls,layoutFor,create,createTransition};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.StarRangerMaps=api;
})(typeof globalThis!=="undefined"?globalThis:this);
