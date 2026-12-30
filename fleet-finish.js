(function(root){"use strict";
const palette={player:"#72eaff","0":"#ffb361","0-alt":"#80efff","1":"#ffad78","1-alt":"#e5a0ff","2":"#b096ff","2-alt":"#fa8fba","0-modern":"#8fffe9","1-modern":"#ffc879","2-modern":"#c6a2ff"};
const layouts={
 player:{wings:[[.17,.53,.31,.47,.28,.61],[.13,.59,.25,.64,.30,.56]],lights:[[.12,.61],[.27,.49],[.36,.72]],vents:[[.36,.61],[.21,.60]],scar:[.24,.60],glass:[.49,.34]},
 "0-modern":{wings:[[.16,.58,.31,.43,.36,.49],[.23,.66,.33,.56,.38,.61]],lights:[[.18,.61],[.29,.49],[.35,.73]],vents:[[.28,.62],[.36,.68]],scar:[.24,.62],glass:[.5,.36]},
 "1-modern":{wings:[[.13,.35,.27,.30,.30,.43],[.16,.62,.27,.57,.28,.72]],lights:[[.14,.40],[.25,.57],[.21,.74]],vents:[[.19,.39],[.22,.68]],scar:[.19,.59],glass:[.5,.39]},
 "2-modern":{wings:[[.13,.34,.25,.24,.29,.32],[.14,.70,.25,.78,.30,.70]],lights:[[.15,.40],[.21,.27],[.24,.76]],vents:[[.17,.37],[.22,.72]],scar:[.21,.72],glass:[.50,.38]}
};
const generic={wings:[[.16,.49,.28,.44,.34,.52],[.20,.64,.31,.59,.34,.69]],lights:[[.19,.52],[.30,.64],[.36,.74]],vents:[[.27,.56],[.35,.66]],scar:[.27,.59],glass:[.5,.36]};
function rng(id){let h=2166136261;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619);return ()=>((h=(Math.imul(h,1664525)+1013904223)>>>0)/4294967296)}
function line(p,points,color,width){p.beginPath();p.moveTo(points[0],points[1]);for(let i=2;i<points.length;i+=2)p.lineTo(points[i],points[i+1]);p.strokeStyle=color;p.lineWidth=width;p.stroke()}
function glow(p,x,y,r,color,alpha){const g=p.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,"#00000000");p.globalAlpha=alpha;p.fillStyle=g;p.fillRect(x-r,y-r,r*2,r*2);p.globalAlpha=1}
function paint(doc,img,id,wear=0,size=768,enhanced=true){const c=doc.createElement("canvas");c.width=c.height=size;const p=c.getContext("2d");if(!p)return img;p.drawImage(img,0,0,size,size);p.save();p.scale(size,size);p.globalCompositeOperation="source-atop";const l=layouts[id]||generic,col=palette[id]||"#9feeff",random=rng(id);
 if(enhanced){
 const key=p.createLinearGradient(.05,.05,.9,.92);key.addColorStop(0,"#c1efff35");key.addColorStop(.40,"#00000000");key.addColorStop(.73,"#04132548");key.addColorStop(1,"#00122170");p.fillStyle=key;p.fillRect(0,0,1,1);
 for(const side of [-1,1]){p.save();if(side===1){p.translate(1,0);p.scale(-1,1)}
 for(const w of l.wings){line(p,w,"#071526a8",.0052);line(p,w.map((v,i)=>i%2?v-.004:v),"#bce7ee78",.0024);const [x,y]=w;for(let k=0;k<3;k++){p.fillStyle="#101a29c0";p.fillRect(x+.024*k,y+.008*k,.013,.009);p.fillStyle="#d4f3ff88";p.fillRect(x+.024*k,y+.008*k,.013,.002)}}
 for(const [x,y] of l.vents){p.save();p.translate(x,y);p.rotate(-.28);p.fillStyle="#061624a0";p.fillRect(-.021,-.025,.042,.050);p.strokeStyle="#8eb7c870";p.lineWidth=.0022;p.strokeRect(-.021,-.025,.042,.050);for(let i=0;i<4;i++){p.fillStyle="#d0e8f378";p.fillRect(-.016,-.017+i*.011,.032,.0027)}p.restore()}
 for(const [x,y] of l.lights){glow(p,x,y,.027,col,.22);p.fillStyle="#061827d0";p.fillRect(x-.009,y-.012,.018,.024);p.fillStyle=col;p.fillRect(x-.0045,y-.009,.009,.018);p.fillStyle="#f6ffffb0";p.fillRect(x-.0018,y-.008,.0036,.016)}
 p.restore()}
 // Sparse directional metal grain and recessed rivets stay on the existing hull.
 for(let i=0;i<180;i++){const x=.11+random()*.78,y=.14+random()*.70,len=.004+random()*.012;p.globalAlpha=.08+random()*.12;line(p,[x,y,x+len,y-.004],i%3?"#dbe9f2":"#071422",.0007)}p.globalAlpha=1;
 const [gx,gy]=l.glass;line(p,[gx-.023,gy-.065,gx-.030,gy-.032,gx-.027,gy+.05],"#e8fbff77",.003);line(p,[gx+.020,gy-.038,gx+.024,gy+.025],col+"88",.0018);
 }
 if(wear>0){const [bx,by]=l.scar;const sx=wear===2?1-bx:bx;const r=wear===2?.125:.080;glow(p,sx,by,r,"#160d12",.88);glow(p,sx,by,r*.55,"#311219",.80);const n=wear===2?8:4;for(let k=0;k<n;k++){const a=k*2.399+random()*.4,len=r*(.4+random()*.65),ex=sx+Math.cos(a)*len,ey=by+Math.sin(a)*len,mx=sx+(ex-sx)*.40+.009,my=by+(ey-by)*.45;line(p,[sx,by,mx,my,ex,ey],"#090c12dd",.006);line(p,[sx,by,mx,my,ex,ey],"#fb9950ab",.002)}
 for(let k=0;k<14;k++){const x=sx+(random()-.5)*r*1.5,y=by+(random()-.5)*r*1.5;p.fillStyle=k%3===0?"#ffd48b":"#2c161a";p.fillRect(x,y,.004,.003)}
 if(wear===2){glow(p,bx,by,.08,"#2a1016",.65);line(p,[bx-.03,by-.04,bx+.01,by,bx-.015,by+.043],"#f18c54ad",.003)}
 }
 p.restore();return c}
function create(doc){const entries=new Map();return {get(img,id,wear=0,enhanced=true){if(!img||(!enhanced&&!wear))return img;const key=id+":"+Math.max(0,Math.min(2,wear|0))+":"+(enhanced?1:0);const hit=entries.get(key);if(hit&&hit.img===img)return hit.canvas;const canvas=paint(doc,img,id,wear,768,enhanced);entries.set(key,{img,canvas});if(entries.size>30)entries.delete(entries.keys().next().value);return canvas},size(){return entries.size}}}
const api={paint,create,layouts,palette};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.FleetFinish=api;
})(typeof globalThis!=="undefined"?globalThis:this);
