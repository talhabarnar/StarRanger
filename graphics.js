/* Original procedural space textures. No external assets. */
(function(root) {
"use strict";
const TAU=Math.PI*2, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t;
const themes=[
 {gas:[30,91,148],accent:[111,55,159],world:[65,125,154],light:[157,210,230],x:.87,y:.29,r:.205,tilt:-.35,rings:true},
 {gas:[114,49,37],accent:[157,76,103],world:[139,77,49],light:[244,168,109],x:.12,y:.43,r:.23,tilt:.28,rings:false},
 {gas:[18,78,84],accent:[39,87,153],world:[48,105,94],light:[145,226,196],x:.86,y:.56,r:.18,tilt:.35,rings:true},
 {gas:[65,35,134],accent:[163,52,116],world:[85,72,135],light:[201,172,244],x:.12,y:.22,r:.20,tilt:-.62,rings:true},
 {gas:[36,81,128],accent:[152,114,63],world:[83,105,144],light:[230,211,153],x:.83,y:.32,r:.25,tilt:-.15,rings:false}
];
function hash(x,y,s){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1013904223);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295}
function noise(x,y,s){const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return mix(mix(hash(i,j,s),hash(i+1,j,s),a),mix(hash(i,j+1,s),hash(i+1,j+1,s),a),b)}
function cloud(x,y,s){return .54*noise(x,y,s)+.25*noise(x*2.12,y*2.12,s+17)+.14*noise(x*4.31,y*4.31,s+31)+.07*noise(x*9.2,y*9.2,s+47)}
function makeSpace(w,h,sector,mapSeed=0){
 const seed=(421+Math.imul(sector,97)+mapSeed)>>>0,theme=themes[mapSeed?Math.floor(hash(seed,9,31)*themes.length)%themes.length:(sector-1)%themes.length],p={...theme};if(mapSeed){p.x=.08+hash(seed,1,17)*.84;p.y=.15+hash(seed,2,17)*.62;p.r=.14+hash(seed,3,17)*.13;p.tilt=-.7+hash(seed,4,17)*1.4;p.rings=hash(seed,5,17)>.42;p.gas=theme.gas.map((x,i)=>Math.round(x*(.75+.5*hash(seed,6+i,17))));p.accent=theme.accent.map((x,i)=>Math.round(x*(.70+.55*hash(seed,10+i,17))))}const pixels=new Uint8ClampedArray(w*h*4), aspect=w/h;
 const ringCos=Math.cos(p.tilt),ringSin=Math.sin(p.tilt),pr=p.r*w;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const u=x/w,v=y/h,k=4*(y*w+x);
   const band=(v-.22-.62*u)+.075*Math.sin(u*TAU*1.25);
   const n=cloud(5.3*u,5.3*v,seed),warp=cloud(3*u+2*n,4*v,seed+99);
   const filament=clamp((warp-.36)*2.25)*Math.exp(-band*band*4.9),dust=clamp((n-.37)*2.5)*Math.exp(-band*band*15);
   let red=4+filament*p.gas[0]*.55+dust*p.accent[0]*.29,green=7+filament*p.gas[1]*.55+dust*p.accent[1]*.29,blue=18+filament*p.gas[2]*.6+dust*p.accent[2]*.32;
   const dx=(x-p.x*w)/pr,dy=(y-p.y*h)/pr,rr=dx*dx+dy*dy, radius=Math.sqrt(rr);
   const ringX=dx*ringCos+dy*ringSin,ringY=-dx*ringSin+dy*ringCos,ringR=Math.hypot(ringX,ringY/.30);
   const ring= p.rings&&ringR>1.15&&ringR<1.78? (.15+.35*noise(ringR*34,sector,seed))*Math.sin(Math.PI*clamp((ringR-1.15)/.63)) : 0;
   if(ring>0&&ringY<0){red=mix(red,p.light[0],ring*.63);green=mix(green,p.light[1],ring*.63);blue=mix(blue,p.light[2],ring*.63)}
   if(rr<=1){
     const z=Math.sqrt(1-rr),lit=clamp(-.67*dx-.49*dy+.56*z);
     const surface=cloud((dx+1)*3.8,(dy+1)*4.1,seed+61);
     const stripes=.5+.5*Math.sin(dy*32+surface*5+dx*1.5);
     const terrain=p.rings?.65*stripes+.35*surface:surface;
     const spec=Math.pow(clamp(-.40*dx-.31*dy+.86*z),24)*.17;
     const limb=Math.pow(1-z,3.4)*lit*.65;
     const shade=.10+.88*Math.pow(lit,.85);
     const material=.53+.69*terrain;
     red=p.world[0]*material*shade+p.light[0]*(limb+spec);
     green=p.world[1]*material*shade+p.light[1]*(limb+spec);
     blue=p.world[2]*material*shade+p.light[2]*(limb+spec);
   }else if(radius<1.12){
     const glow=Math.exp(-(radius-1)*43)*clamp(-dx*.45-dy*.4+.32)*.50;
     red+=p.light[0]*glow;green+=p.light[1]*glow;blue+=p.light[2]*glow;
   }
   if(ring>0&&ringY>=0){let a=ring*.75;red=mix(red,p.light[0],a);green=mix(green,p.light[1],a);blue=mix(blue,p.light[2],a)}
   const vignette=.68+.32*clamp(1-Math.hypot(u-.5,v-.5)*1.4);
   const grain=(hash(x,y,seed+5)-.5)*2.8;
   pixels[k]=red*vignette+grain;pixels[k+1]=green*vignette+grain;pixels[k+2]=blue*vignette+grain;pixels[k+3]=255;
 }
 return pixels;
}
function backdropCanvas(doc,w,h,sector,mapSeed=0){const cv=doc.createElement("canvas");cv.width=w;cv.height=h;const c=cv.getContext("2d");const im=c.createImageData(w,h);im.data.set(makeSpace(w,h,sector,mapSeed));c.putImageData(im,0,0);return cv}
const api={makeSpace,backdropCanvas,themes};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.GalaxyGraphics=api;
})(typeof globalThis!=="undefined"?globalThis:this);

