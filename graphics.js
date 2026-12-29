/* Original procedural planetary environments; no external assets. */
(function(root){"use strict";
const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const themes=[
 {id:"blackhole",name:"EVENT HORIZON",desc:"A gravitational shadow and luminous accretion arcs.",sky:[9,10,24],haze:[90,42,89],ground:[0,0,0],accent:[255,151,83],light:[255,216,163],weather:"star"},
 {id:"lava",name:"IGNIS / LAVA",desc:"Black basalt ridges, glowing rivers and volcanic ash.",sky:[21,10,20],haze:[118,39,22],ground:[41,24,28],accent:[250,82,12],light:[255,182,76],weather:"ember"},
 {id:"fog",name:"VEIL / DENSE FOG",desc:"Heavy layers of silver-gray mist over hidden valleys.",sky:[22,36,44],haze:[95,128,133],ground:[38,53,61],accent:[125,158,166],light:[188,220,224],weather:"fog"},
 {id:"ice",name:"BOREAL / ICE",desc:"Blue glaciers, frost ridges and a cold aurora.",sky:[14,24,53],haze:[58,91,139],ground:[50,86,120],accent:[100,210,238],light:[213,240,255],weather:"snow"},
 {id:"storm",name:"TEMPEST / STORM",desc:"Dark supercell clouds and distant blue lightning.",sky:[14,15,34],haze:[42,53,86],ground:[29,40,65],accent:[121,152,238],light:[193,215,255],weather:"rain"},
 {id:"crystal",name:"PRISM / CRYSTAL",desc:"Translucent crystal forests beneath a violet sky.",sky:[20,16,45],haze:[74,43,114],ground:[43,33,77],accent:[171,99,245],light:[144,232,244],weather:"glint"},
 {id:"ocean",name:"ABYSS / OCEAN",desc:"Deep turquoise seas and bioluminescent wave crests.",sky:[9,26,42],haze:[30,82,93],ground:[13,51,72],accent:[36,188,182],light:[141,236,213],weather:"spray"},
 {id:"desert",name:"SOLARA / DUNES",desc:"Wind-carved dunes, a low copper sun and drifting dust.",sky:[31,19,20],haze:[103,62,45],ground:[81,52,37],accent:[216,153,87],light:[250,207,140],weather:"dust"}
];
function hash(x,y,s){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1013904223);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295}
function noise(x,y,s){const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return mix(mix(hash(i,j,s),hash(i+1,j,s),a),mix(hash(i,j+1,s),hash(i+1,j+1,s),a),b)}
function cloud(x,y,s){return .54*noise(x,y,s)+.25*noise(x*2.12,y*2.12,s+17)+.14*noise(x*4.31,y*4.31,s+31)+.07*noise(x*9.2,y*9.2,s+47)}
function themeFor(sector,selection="auto"){return themes.find(t=>t.id===selection)||themes[((Math.max(1,sector)-1)%themes.length+themes.length)%themes.length]}
const fract=x=>x-Math.floor(x);
function shadowFor(w,h,sector,mapSeed=0){const seed=(421+Math.imul(sector,97)+(mapSeed>>>0))>>>0;return {x:w*(.52+(hash(seed,3,7)-.5)*.24),y:h*(.39+(hash(seed,4,7)-.5)*.13),r:w*(.205+hash(seed,5,7)*.035)}}
function blackHole(w,h,theme,seed){const data=new Uint8ClampedArray(w*h*4),aspect=h/w,cx=.52+(hash(seed,3,7)-.5)*.24,cy=.39+(hash(seed,4,7)-.5)*.13,r=.205+hash(seed,5,7)*.035,tilt=-.24+hash(seed,6,7)*.25,cs=Math.cos(tilt),sn=Math.sin(tilt);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=x/w,v=y/h,i=(y*w+x)*4,dx=(u-cx)/r,dy=(v-cy)*aspect/r,rad=Math.hypot(dx,dy),angle=Math.atan2(dy,dx),px=dx*cs+dy*sn,py=-dx*sn+dy*cs;
 const n=cloud(u*6,v*7,seed),a=cloud(u*15+2*n,v*15,seed+39),neb=clamp((n-.32)*1.7)*Math.exp(-Math.pow((v-.28-.40*u)*2.3,2));let R=7+neb*40+a*8,G=6+neb*16+a*5,B=15+neb*40+a*10;
 const photon=Math.exp(-Math.pow((rad-1.025)*25,2)),f1=Math.exp(-Math.pow((rad-1.17)*6.5,2)),twist=.65+.35*Math.sin(angle*3+seed%7),glow=(photon*.95+f1*.24)*(.55+.45*twist);
 const ellipse=Math.hypot(px,py/.22),disk=ellipse>1&&ellipse<3.04?Math.pow(clamp(1-Math.abs(ellipse-1.72)/1.35),.77):0;
 const band=.46+.33*Math.sin(ellipse*15+a*6)+.21*noise(ellipse*31,angle*4,seed+174),dust=disk*(.32+.68*clamp(band))*Math.exp(-Math.abs(py)*.9);
 const warpArc=Math.hypot(px, (py+.40)/.78),arc=py<0&&Math.abs(px)<1.7?Math.exp(-Math.pow((warpArc-1.17)*12,2))*.72:0;
 if(rad<.98){R=1.4;G=1.5;B=4}
 if(rad>=.98){R+=glow*214+arc*180;G+=glow*121+arc*111;B+=glow*49+arc*59;}
 if(py>0||rad>.98){let heat=dust*(py>0?1:.63);R+=heat*197;G+=heat*90;B+=heat*29;const fine=heat*Math.pow(clamp(1-Math.abs(Math.sin(ellipse*22+a*8))),3);R+=fine*50;G+=fine*90;B+=fine*42}
 const vign=.70+.30*clamp(1-Math.hypot(u-.5,v-.5)*1.3),g=(hash(x,y,seed+7)-.5)*2;data[i]=R*vign+g;data[i+1]=G*vign+g;data[i+2]=B*vign+g;data[i+3]=255;
 }return data
}
function lightning(w,h,seed){const a=new Uint8Array(w*h);for(let b=0;b<2;b++){let x=(b?.83:.17)*w,y=(b?.05:.04)*h;for(let q=0;q<12;q++){let xx=x+(hash(q,b,seed)-.5)*w*.11,yy=y+h*.038;const len=Math.max(1,Math.ceil(Math.hypot(xx-x,yy-y)));for(let j=0;j<=len;j++){const u=Math.round(mix(x,xx,j/len)),v=Math.round(mix(y,yy,j/len));for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const X=u+dx,Y=v+dy;if(X>=0&&Y>=0&&X<w&&Y<h){const value=220*Math.exp(-(dx*dx+dy*dy)/7);const k=Y*w+X;a[k]=Math.max(a[k],value)}}}x=xx;y=yy;}}return a}
function makeSpace(w,h,sector,mapSeed=0,selection="auto"){
 const p=themeFor(sector,selection),seed=(421+Math.imul(sector,97)+(mapSeed>>>0)+Math.imul(themes.indexOf(p),1439))>>>0;
 if(p.id==="blackhole")return blackHole(w,h,p,seed);
 const pixels=new Uint8ClampedArray(w*h*4),storm=p.id==="storm"?lightning(w,h,seed):null,ridges=[],crystals=[];
 const moonX=.19+.63*hash(seed,50,1),moonY=.13+.13*hash(seed,51,1),moonR=.10+.035*hash(seed,52,1),aspect=h/w;
 for(let i=0;i<w;i++){const u=i/w;
  let m=cloud(u*5,1.47,seed),n=cloud(u*9,3.2,seed+18),d=cloud(u*13,1.5,seed+39);
  if(p.id==="ice") {m=.20+.68*Math.pow(clamp(1-Math.abs(noise(u*11,2.3,seed)*2-1)),2.1)+.12*m;n=.16+.68*Math.pow(clamp(1-Math.abs(noise(u*19,4.4,seed+111)*2-1)),2.2)+.15*n;}
  if(p.id==="desert"){m=.55+.29*Math.sin(u*TAU*1.3+1.4);n=.5+.34*Math.sin(u*TAU*1.8+seed%4);d=.45+.32*Math.sin(u*TAU*2.4+1)}
  ridges.push([.54-.15*m,.69-.20*n,.86-.19*d]);
 }
 if(p.id==="crystal")for(let j=0;j<19;j++){const side=j%2?1:0,u=side?.70+hash(j,21,seed)*.29:.01+hash(j,21,seed)*.27;crystals.push({x:u,b:.72+hash(j,5,seed)*.29,h:.13+hash(j,8,seed)*.33,w:.018+hash(j,12,seed)*.042,tilt:(hash(j,3,seed)-.5)*.10})}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/w,v=y/h,k=4*(y*w+x),r=ridges[x],n=cloud(u*5.6,v*5.1,seed),warp=cloud(u*8+n*2,v*8.4,seed+99),fine=noise(u*48,v*50,seed+211);
  const horizon=.51+.035*Math.pow((u-.5)*2,2),atmos=Math.exp(-Math.pow((v-horizon)*3.5,2)),stratus=clamp((warp-.34)*2.15)*Math.exp(-Math.pow((v-.34-.045*Math.sin(u*8))*2.5,2)),gloom=clamp((n-.51)*2.0);
  let R=p.sky[0]+p.haze[0]*atmos*.61+p.accent[0]*stratus*.12,G=p.sky[1]+p.haze[1]*atmos*.63+p.accent[1]*stratus*.12,B=p.sky[2]+p.haze[2]*atmos*.66+p.accent[2]*stratus*.13;
  R*=.80+.20*n;G*=.80+.20*n;B*=.80+.22*n;
  // Atmosphere and the eclipsed celestial disc; terrain stays behind combat sprites.
  let d=Math.hypot(u-moonX,(v-moonY)*aspect),disc=d<moonR?Math.sqrt(1-(d/moonR)**2):0,glow=Math.exp(-d*15)*.42;
  if(p.id!=="fog"&&p.id!=="storm"){R+=p.light[0]*glow;G+=p.light[1]*glow;B+=p.light[2]*glow;if(disc>0){let shade=clamp(.27+.45*disc+.33*noise(u*45,v*45,seed+31),0,.85),a=(p.id==="lava"||p.id==="desert")?.69:.42;R=mix(R,p.light[0]*shade,a);G=mix(G,p.light[1]*shade,a);B=mix(B,p.light[2]*shade,a);}}
  let layer=-1,depth=0;if(v>=r[0]){layer=0;depth=clamp((v-r[0])/.6)}if(v>=r[1]){layer=1;depth=clamp((v-r[1])/.42)}if(v>=r[2]){layer=2;depth=clamp((v-r[2])/.34)}
  if(p.id==="ocean"&&v>horizon){layer=2;depth=clamp((v-horizon)/.5)}
  if(layer>=0){
   const terrain=cloud(u*(13+layer*8), (v+depth*.5)*(10+layer*5),seed+91+layer*18),relief=clamp(.34+.90*terrain+.20*fine),dist=[.50,.75,1][layer],near=(.66+.34*depth)*relief;
   R=p.ground[0]*near*dist+p.haze[0]*(1-dist)*.56;G=p.ground[1]*near*dist+p.haze[1]*(1-dist)*.56;B=p.ground[2]*near*dist+p.haze[2]*(1-dist)*.56;
   const edge= Math.exp(-Math.abs(v-r[layer])*85)*(.17+.23*terrain);
   R+=p.light[0]*edge*.27;G+=p.light[1]*edge*.25;B+=p.light[2]*edge*.23;
   if(p.id==="lava"){
     const molten=cloud(u*25+warp*4,v*22,seed+66),fissure=Math.pow(clamp(1-Math.abs(molten-.50)*26),2.8)*(.45+.55*depth);let riverCenter=.19+.115*Math.sin(v*11+seed%6)+.04*Math.sin(v*27);
     const river=layer>=1?Math.exp(-Math.pow((u-riverCenter)/(.009+.065*depth),2.0))*.79:0,heat=clamp(fissure*.77+river);
     R+=heat*205;G+=heat*57;B+=heat*8;const core=Math.pow(heat,3);R+=core*30;G+=core*79;B+=core*24;
   }else if(p.id==="ice"){
     const snow=clamp((terrain-.36)*1.55)*(.38+.40*depth),crevasse=Math.pow(clamp(1-Math.abs(noise(u*48+v*11,v*21,seed+57)-.50)*29),3);
     R+=snow*94;G+=snow*128;B+=snow*160;R*=1-crevasse*.36;G*=1-crevasse*.24;B+=crevasse*30;
   }else if(p.id==="ocean"){
     const waves=.5+.5*Math.sin(v*TAU*(15+depth*18)+Math.sin(u*17+warp*3)*2.3+n*4);
     const foam=Math.pow(waves,12)*clamp((terrain-.41)*3.5);R+=foam*53;G+=foam*118;B+=foam*116;const shimmer=Math.pow(clamp(1-Math.abs(u-moonX)*5),5)*Math.pow(waves,3)*.60;R+=p.light[0]*shimmer*.28;G+=p.light[1]*shimmer*.31;B+=p.light[2]*shimmer*.36;
   }else if(p.id==="desert"){
     let sand=.50+.50*Math.sin(v*TAU*(11+depth*12)+u*7+n*4);R+=sand*28;G+=sand*14;B+=sand*7;
   }else if(p.id==="crystal"){let chip=Math.pow(clamp(1-Math.abs(terrain-.49)*13),3);R+=chip*27;G+=chip*14;B+=chip*48;}
  }
  if(p.id==="crystal")for(const c of crystals){const d=c.b-v;if(d<0||d>c.h)continue;const q=d/c.h,center=c.x+c.tilt*q,width=c.w*(q<.75?1-q*.48:(1-q)*2.4);if(Math.abs(u-center)<=width){const f=(u-center)/Math.max(.001,width),facet=f<-.22?.52:f<.30?1:.74,l=(.60+.40*q)*facet,shine=Math.exp(-Math.pow((f+.24)*16,2))*.28;R=p.accent[0]*l+.18*p.light[0]+shine*p.light[0];G=p.accent[1]*l+.11*p.light[1]+shine*p.light[1];B=p.accent[2]*l+.14*p.light[2]+shine*p.light[2]}}
  if(p.id==="storm"){const bolt=storm[y*w+x]/255;R+=bolt*110;G+=bolt*140;B+=bolt*205;const cloudshade=clamp((n-.38)*2.3);R*=.72+.28*cloudshade;G*=.77+.23*cloudshade;B*=.81+.19*cloudshade}
  if(p.id==="ice"&&v<.48){let aurora=Math.exp(-Math.pow((v-.22-.08*Math.sin(u*TAU*1.2+2))*13,2))*clamp((n-.32)*2);R+=aurora*20;G+=aurora*56;B+=aurora*48}
  // Front fog and snow/dust haze: depth cues only, never over game objects.
  const fogband=Math.pow(clamp(.5+.5*Math.sin(v*TAU*3.0+n*5+u*.7)),2),fog=p.id==="fog"?clamp(.31+.36*stratus+.28*fogband+.13*warp,0,.86):p.id==="ice"?.11+.15*stratus:p.id==="lava"?.08+.18*gloom:p.id==="storm"?.15+.17*stratus:p.id==="desert"?.11+.15*fogband:.08+.08*stratus;
  R=mix(R,p.haze[0]*1.12+p.light[0]*.15,fog);G=mix(G,p.haze[1]*1.12+p.light[1]*.15,fog);B=mix(B,p.haze[2]*1.12+p.light[2]*.15,fog);
  const read=.80+.20*Math.abs(u-.5)*2,vig=(.75+.25*clamp(1-Math.hypot(u-.5,v-.5)*1.3))*read,grain=(hash(x,y,seed+5)-.5)*2.8;
  pixels[k]=R*vig+grain;pixels[k+1]=G*vig+grain;pixels[k+2]=B*vig+grain;pixels[k+3]=255;
 }return pixels
}
function backdropCanvas(doc,w,h,sector,mapSeed=0,selection="auto"){const cv=doc.createElement("canvas");cv.width=w;cv.height=h;const c=cv.getContext("2d");const im=c.createImageData(w,h);im.data.set(makeSpace(w,h,sector,mapSeed,selection));c.putImageData(im,0,0);return cv}
const studioAssets=Object.freeze({blackhole:"studio/blackhole.webp?v=32",lava:"studio/lava.webp?v=32",ice:"studio/ice.webp?v=32"});
const cinematicAssets=Object.freeze({blackhole:studioAssets.blackhole,lava:studioAssets.lava,fog:"cinema/fog.webp?v=29",ice:studioAssets.ice});
const scenes=new Map();
function loadCinema(id,onReady){
 if(!cinematicAssets[id]||typeof root.Image!=="function")return null;
 let item=scenes.get(id);
 if(!item){const img=new root.Image();item={img,ready:false,failed:false,callbacks:[]};scenes.set(id,item);
 img.onload=()=>{item.ready=img.naturalWidth>0||img.width>0;for(const cb of item.callbacks.splice(0))cb(item.ready)};
 img.onerror=()=>{item.failed=true;for(const cb of item.callbacks.splice(0))cb(false)};
 img.src=cinematicAssets[id];
 }
 if(onReady){if(item.ready||item.failed)onReady(item.ready);else item.callbacks.push(onReady)}
 return item;
}
function drawCinema(ctx,w,h,id,time=0){
 const item=loadCinema(id);if(!item||!item.ready)return false;
 const img=item.img,iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
 const zoom=Math.max(w/iw,h/ih)*(1.03+.018*Math.sin(time*.11));
 const dw=iw*zoom,dh=ih*zoom,dx=(w-dw)/2+Math.sin(time*.15)*w*.005,dy=(h-dh)/2+Math.cos(time*.10)*h*.004;
 ctx.drawImage(img,dx,dy,dw,dh);
 // subtle exposure grade preserves sprite silhouettes and bright projectiles.
 ctx.fillStyle=id==="blackhole"?"rgba(3,5,12,0.06)":id==="lava"?"rgba(8,4,9,0.08)":"rgba(5,14,20,0.09)";
 ctx.fillRect(0,0,w,h);return true;
}
const api={makeSpace,backdropCanvas,themes,themeFor,shadowFor,cinematicAssets,studioAssets,loadCinema,drawCinema};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.GalaxyGraphics=api;
})(typeof globalThis!=="undefined"?globalThis:this);
