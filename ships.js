/* Original top-down spacecraft meshes and cached software rasterizer. */
(function(root){
"use strict";
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t;
const materials={
 silver:{rgb:[190,207,218],metal:.91}, titanium:{rgb:[112,136,154],metal:.84}, graphite:{rgb:[34,45,64],metal:.45}, ceramic:{rgb:[213,224,229],metal:.38}, darkglass:{rgb:[18,77,114],metal:.85}, black:{rgb:[23,30,41],metal:.3}, brass:{rgb:[159,112,68],metal:.95}, redtrim:{rgb:[193,56,48],metal:.6}, jade:{rgb:[45,162,126],metal:.7},
 copper:{rgb:[180,100,56],metal:.70}, gold:{rgb:[219,158,70],metal:.83}, cyan:{rgb:[57,171,188],metal:.54},
 violet:{rgb:[149,89,174],metal:.64}, ice:{rgb:[149,242,255],emissive:true}, amber:{rgb:[255,182,81],emissive:true},
 rose:{rgb:[255,106,189],emissive:true}, navy:{rgb:[25,65,96],metal:.92}, white:{rgb:[230,243,250],emissive:true}
};
function profile(levels={}){const tier=(v,max)=>Math.min(max,Math.max(0,Math.floor(Number(v)||0)));return {damage:tier(levels.damage,3),fire:tier(levels.fire,3),speed:tier(levels.speed,3),spread:tier(levels.spread,2),shield:tier(levels.shield,3),hull:tier(levels.hull,3)}}
function hullFinish(x,y,z,m,type,wear=0){if(m.emissive||m===materials.darkglass)return {tone:1,add:0};const ax=Math.abs(x),metal=m.metal||0,fract=v=>v-Math.floor(v),hash=(a,b)=>((Math.imul(a,374761393)^Math.imul(b,668265263))>>>0)/4294967295;const rough=hash(Math.floor(x*8.1),Math.floor(y*8.1)),grain=Math.sin(y*20.4+x*.33)*.5+.5,panel=.5+.27*Math.sin(x*.24+y*.15)+.16*Math.cos(y*.31-x*.08),top=clamp((z-1)/6);let mod=1+(panel-.5)*(.065+.03*metal)*top,add=(rough-.5)*2.6+(grain-.5)*2.2*metal;const seam=Math.min(fract((ax+.32+Math.sin(y*.14)*.7)/7.2),1-fract((ax+.32+Math.sin(y*.14)*.7)/7.2));const cross=Math.min(fract((y+2.3+.035*ax*ax)/10.4),1-fract((y+2.3+.035*ax*ax)/10.4));if(ax>6&&top>.4&&m!==materials.black&&m!==materials.graphite){const line=Math.max(clamp(1-seam/.034),clamp(1-cross/.028)*.6);mod-=line*.23;add+=clamp(1-Math.abs(seam-.055)/.023)*5.6;const boltX=fract((ax+.7)/7.2)-.5,boltY=fract((y+1.9)/10.4)-.5;const rivet=Math.hypot(boltX*7.2,boltY*10.4);mod-=clamp(1-rivet/.27)*.20;add+=clamp(1-Math.abs(rivet-.29)/.13)*6*metal}const strip=fract((ax+y*.32+28)*.16);if(type!=="player"&&ax>15&&ax<28&&y>-6&&y<8&&m!==materials.navy&&m!==materials.black&&m!==materials.graphite&&strip>.64)mod*=.84;const edgeWear=clamp((ax-12)/18)*clamp((rough-.78)*5);add+=edgeWear*11*metal;if(wear>0){const d1=Math.hypot((x-14)*.83,(y-7)*1.22),d2=Math.hypot((x+17)*1.1,(y+5)*.85),scar=clamp(1-d1/8.4)+(wear>1?clamp(1-d2/9.2):0);mod*=1-clamp(scar)*(.45+wear*.09);add+=scar*rough*17;const scratches=fract(x*1.4+y*.31);if(scar>.12&&scratches>.91)add+=20*scar}return {tone:mod,add}}
function model(type,levels={}){
 const tris=[];
 const tri=(a,b,c,m,n=null)=>tris.push({a,b,c,m:materials[m],n});
 function bevel(p,z,h,m,edge="graphite",inset=.15){
  const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),w=Math.max(...xs)-Math.min(...xs),l=Math.max(...ys)-Math.min(...ys),rounded=Math.min(w,l)>3.2&&Math.max(w,l)>5.5;
  if(!rounded){const cx=p.reduce((a,v)=>a+v[0],0)/p.length,cy=p.reduce((a,v)=>a+v[1],0)/p.length,lower=p.map(([x,y])=>[x,y,z]),top=p.map(([x,y])=>[mix(x,cx,inset),mix(y,cy,inset),z+h]);for(let i=0;i<p.length;i++){const k=(i+1)%p.length;tri(lower[i],lower[k],top[k],edge);tri(lower[i],top[k],top[i],edge);tri([cx,cy,z+h+.15],top[i],top[k],m)}return}
  const cx=p.reduce((a,v)=>a+v[0],0)/p.length,cy=p.reduce((a,v)=>a+v[1],0)/p.length,q=[];
  for(let i=0;i<p.length;i++){const a=p[(i+p.length-1)%p.length],b=p[i],c=p[(i+1)%p.length],t=.23;const u=[mix(b[0],a[0],t),mix(b[1],a[1],t)],v=[mix(b[0],c[0],t),mix(b[1],c[1],t)];for(let j=0;j<=5;j++){const k=j/5,r=1-k;q.push([r*r*u[0]+2*r*k*b[0]+k*k*v[0],r*r*u[1]+2*r*k*b[1]+k*k*v[1]])}}
  const area=q.reduce((a,v,i)=>{const k=q[(i+1)%q.length];return a+v[0]*k[1]-v[1]*k[0]},0),sign=area>=0?1:-1,unit=(v)=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
  const sides=q.map((v,i)=>{const a=q[(i+q.length-1)%q.length],b=q[(i+1)%q.length];return unit([(b[1]-a[1])*sign,(a[0]-b[0])*sign,0])});
  const rings=[{s:.035,h:0,n:.15},{s:0,h:.22,n:.0},{s:inset*.52,h:.76,n:.62},{s:inset,h:1,n:1.8}].map(r=>({v:q.map(([x,y])=>[mix(x,cx,r.s),mix(y,cy,r.s),z+h*r.h]),n:sides.map(n=>unit([n[0],n[1],r.n]))}));
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<q.length;i++){const k=(i+1)%q.length,a=rings[j],b=rings[j+1],mat=j===0?edge:j===1?edge:m;tri(a.v[i],a.v[k],b.v[k],mat,[a.n[i],a.n[k],b.n[k]]);tri(a.v[i],b.v[k],b.v[i],mat,[a.n[i],b.n[k],b.n[i]])}
  const top=rings[rings.length-1],crown=Math.min(.8,h*.28),inner=top.v.map(([x,y])=>[mix(x,cx,.44),mix(y,cy,.44),z+h+crown*.78]),nn=sides.map(n=>unit([n[0]*.15,n[1]*.15,1])),center=[cx,cy,z+h+crown];for(let i=0;i<q.length;i++){const k=(i+1)%q.length;tri(top.v[i],top.v[k],inner[k],m,[top.n[i],top.n[k],nn[k]]);tri(top.v[i],inner[k],inner[i],m,[top.n[i],nn[k],nn[i]]);tri(center,inner[i],inner[k],m,[[0,0,1],nn[i],nn[k]])}
 }
 function loft(stations,z,h,m,edge,mirror=1){
  // Closed, spline-sampled cross sections with a broad curved crown.
  const n=32,sub=5,rows=[],norm=[],unit=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  function section(i,t){const a=stations[Math.max(0,i-1)],b=stations[i],c=stations[Math.min(stations.length-1,i+1)],d=stations[Math.min(stations.length-1,i+2)];return b.map((v,k)=>{const w=c[k],p=.5*((2*v)+(-a[k]+w)*t+(2*a[k]-5*v+4*w-d[k])*t*t+(-a[k]+3*v-3*w+d[k])*t*t*t);return k===0?mix(v,w,t):clamp(p,Math.min(v,w),Math.max(v,w))})}
  const samples=[];for(let i=0;i<stations.length-1;i++)for(let j=0;j<sub;j++)samples.push(section(i,j/sub));samples.push(stations[stations.length-1]);
  for(const [y,cx,rx,th] of samples)rows.push(Array.from({length:n},(_,k)=>{const a=k*2*Math.PI/n,cs=Math.cos(a),sn=Math.sin(a);return [mirror*(cx+rx*Math.sign(cs)*Math.pow(Math.abs(cs),.72)),y,z+h*(.44+th*.56*Math.sign(sn)*Math.pow(Math.abs(sn),.62))]}));
  for(let i=0;i<rows.length;i++)norm.push(rows[i].map((v,k)=>{const a=rows[Math.max(0,i-1)][k],b=rows[Math.min(rows.length-1,i+1)][k],c=rows[i][(k+n-1)%n],d=rows[i][(k+1)%n];const N=unit(cross(b.map((x,j)=>x-a[j]),d.map((x,j)=>x-c[j])));return N.map(q=>q*mirror)}));
  for(let i=0;i<rows.length-1;i++)for(let k=0;k<n;k++){const l=(k+1)%n,A=rows[i],B=rows[i+1],a=norm[i],b=norm[i+1],mat=k<n/2?m:edge;if(mirror===1){tri(A[k],B[l],A[l],mat,[a[k],b[l],a[l]]);tri(A[k],B[k],B[l],mat,[a[k],b[k],b[l]])}else{tri(A[k],A[l],B[l],mat,[a[k],a[l],b[l]]);tri(A[k],B[l],B[k],mat,[a[k],b[l],b[k]])}}
  for(const i of [0,rows.length-1]){const [y,cx]=samples[i],c=[mirror*cx,y,z+h*.44],N=[0,i===0?-1:1,0];for(let k=0;k<n;k++){const a=rows[i][k],b=rows[i][(k+1)%n];if((i===0)===(mirror===1))tri(c,a,b,edge,[N,N,N]);else tri(c,b,a,edge,[N,N,N])}}
 }
 function loftPair(stations,z,h,m,e){for(const d of [-1,1])loft(stations,z,h,m,e,d)}
 function sides(p,z,h,m,e,inset){for(let s of [-1,1])bevel(p.map(([x,y])=>[s*x,y]),z,h,m,e,inset)}
 function rect(x,y,w,h,z,d,m,e=m){if(materials[m].emissive){const r=Math.min(w,h)*.43,p=[];for(let q=0;q<4;q++){const a=-Math.PI/2+q*Math.PI/2,cx=x+(q===0||q===1?1:-1)*(w/2-r),cy=y+(q===1||q===2?1:-1)*(h/2-r);for(let j=0;j<=4;j++){const t=a+j*Math.PI/8;p.push([cx+r*Math.cos(t),cy+r*Math.sin(t)])}}bevel(p,z,d,m,e,.10)}else bevel([[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]],z,d,m,e,.16)}
 function dome(x,y,rx,ry,z,h,m,edge){const n=32,steps=6,rings=[],normals=[];for(let j=0;j<=steps;j++){const a=j*Math.PI/(2*steps),r=Math.cos(a),height=z+h*Math.sin(a);rings.push(Array.from({length:n},(_,i)=>{const ang=i*Math.PI*2/n;return [x+rx*r*Math.cos(ang),y+ry*r*Math.sin(ang),height]}));normals.push(Array.from({length:n},(_,i)=>{const ang=i*Math.PI*2/n,v=[r*Math.cos(ang)/rx,r*Math.sin(ang)/ry,Math.sin(a)/Math.max(.1,h)],l=Math.hypot(...v)||1;return v.map(q=>q/l)}))}for(let j=0;j<steps;j++)for(let i=0;i<n;i++){const k=(i+1)%n,mat=j===0?edge:m;tri(rings[j][i],rings[j][k],rings[j+1][k],mat,[normals[j][i],normals[j][k],normals[j+1][k]]);if(j<steps-1)tri(rings[j][i],rings[j+1][k],rings[j+1][i],mat,[normals[j][i],normals[j+1][k],normals[j+1][i]])}}
 function collar(x,y,rx,ry,z,tube,m){const n=40,k=10,rows=[],norms=[];for(let i=0;i<n;i++){const a=i*Math.PI*2/n,ca=Math.cos(a),sa=Math.sin(a);rows.push([]);norms.push([]);for(let j=0;j<k;j++){const b=j*Math.PI*2/k,cb=Math.cos(b),sb=Math.sin(b);rows[i].push([x+(rx+tube*cb)*ca,y+(ry+tube*cb)*sa,z+tube*sb]);const q=[cb*ca/rx,cb*sa/ry,sb/Math.min(rx,ry)],l=Math.hypot(...q)||1;norms[i].push(q.map(t=>t/l))}}for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=(i+1)%n,b=(j+1)%k;tri(rows[i][j],rows[a][j],rows[a][b],m,[norms[i][j],norms[a][j],norms[a][b]]);tri(rows[i][j],rows[a][b],rows[i][b],m,[norms[i][j],norms[a][b],norms[i][b]])}}
 function intake(x,y,rx,ry,z,lit){dome(x,y,rx,ry,z,.7,"black","titanium");for(let i=-1;i<=1;i++)rect(x+i*rx*.43,y,rx*.16,ry*1.15,z+.8,.22,i===0?lit:"graphite")}
 function engine(x,y,rx,ry,z,m,lit){bevel(Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return [x+rx*Math.cos(a),y+ry*Math.sin(a)]}),z,1.7,m,"graphite",.08);dome(x,y,rx*.67,ry*.62,z+1.75,.65,"black","titanium");dome(x,y,rx*.30,ry*.42,z+2.45,.52,lit,"navy");collar(x,y,rx*.73,ry*.68,z+1.96,.23,"titanium");collar(x,y,rx*.39,ry*.48,z+2.36,.14,m);for(let i=0;i<6;i++){let a=i*Math.PI/3;dome(x+rx*.78*Math.cos(a),y+ry*.74*Math.sin(a),.26,.26,z+2.08,.20,"silver","graphite")} for(const d of [-1,1])rect(x+d*rx*.75,y,rx*.18,ry*.6,z+1.9,.15,"silver")}
 const isPlayer=type==="player", alt=String(type).endsWith("-alt"),kind=isPlayer?-1:parseInt(type,10);
 const light=isPlayer||kind===0?"ice":kind===1?"amber":"rose";
 function hostileDetail(){if(isPlayer)return;const hue=kind===0?"ice":kind===1?"amber":"rose",metal=kind===0?"titanium":kind===1?"brass":"silver";for(const d of [-1,1]){const x=kind===0?9:kind===1?12:13,y=kind===0?7:kind===1?9:10;rect(d*x,y,1.3,3,kind===0?7:9,.2,hue);for(let k=0;k<3;k++)dome(d*(x+k*1.55),y-2+k*.52,.55,.55,kind===0?6.9:8.7,.25,metal,"graphite")}if(kind===2){rect(0,-17,1,4,14.2,.25,hue)}if(kind===1){rect(0,12,2.3,1.4,11,.25,hue)}}
 const accent=isPlayer?"cyan":kind===0?"cyan":kind===1?"copper":"violet";

 // Swept, closed airfoil-like fairings. Each class has its own wing planform.
 function aeroShell(){
  const blade=(stations,z,h,mat,edge="graphite")=>loftPair(stations,z,h,mat,edge);
  if(isPlayer){
   blade([[-17,8,.25,.26],[-12,11,3.0,.72],[-5,16,5.2,.96],[3,22,7.5,1],[10,29,6.7,.89],[18,27,4.1,.77],[25,22,.25,.25]],2.05,3.7,"silver","navy");
   blade([[-4,22,.2,.22],[4,29,2,.75],[11,33,2.5,1],[19,30,1.9,.75],[25,24,.18,.22]],.85,2.65,"titanium","graphite");
   blade([[-10,10,.18,.27],[-3,15,1.6,.87],[7,23,2,1],[16,26,1,.68],[22,23,.18,.22]],5.05,1.1,"navy","titanium");
  }else if(kind===0&&!alt){
   blade([[-30,12,.15,.28],[-23,11.8,2.2,.85],[-15,13,4,1],[-7,17,6,1],[4,19,5.2,.85],[14,17,2.9,.75],[22,15,.15,.3]],1.35,3.7,"jade","navy");
   blade([[-22,13,.15,.3],[-11,16,1.5,.9],[0,20,1.6,1],[12,18,.8,.65],[19,15,.15,.3]],4.2,1.25,"silver","navy");
  }else if(kind===0&&alt){
   blade([[-22,16,.15,.24],[-17,22,3.5,.8],[-9,25,4.1,1],[1,23,4.6,.94],[10,17,3.7,.85],[20,11,.15,.27]],1.05,4.1,"jade","graphite");
   blade([[-19,20,.15,.24],[-10,26,1.4,.85],[-2,24,1.6,1],[7,20,1.0,.71],[15,14,.15,.3]],4.6,1.15,"cyan","navy");
  }else if(kind===1&&!alt){
   blade([[-28,22,.18,.3],[-23,24,4.8,.86],[-13,26,6.9,1],[-2,27,7,1],[11,26,6.2,.97],[20,23,3.6,.76],[27,21,.25,.3]],1.15,5.9,"brass","graphite");
   blade([[-21,28,.18,.3],[-13,31,2.1,.87],[0,31,2.6,1],[12,29,1.8,.7],[20,24,.18,.3]],5.0,1.9,"titanium","copper");
  }else if(kind===1&&alt){
   blade([[-27,16,.2,.3],[-22,20,6,.89],[-11,23,8.4,1],[2,23,9.2,1],[14,22,8.0,.93],[23,18,4.6,.76],[30,17,.2,.3]],1.05,6.5,"copper","graphite");
   blade([[-20,25,.2,.25],[-11,28,2.6,.9],[0,29,3.35,1],[10,28,2.9,.88],[22,23,1.6,.63],[27,19,.18,.3]],6.1,1.85,"gold","brass");
  }else if(kind===2&&!alt){
   blade([[-36,23,.14,.27],[-30,25,3.8,.8],[-22,28,6.1,1],[-12,29,6.5,1],[-1,25,7.4,.97],[10,20,5.2,.85],[20,15,2,.66],[27,12,.14,.26]],1.0,4.8,"violet","navy");
   blade([[-29,29,.14,.24],[-23,32,2.1,.8],[-12,32,2.4,1],[-3,28,1.9,.85],[8,22,1.0,.64],[16,17,.14,.25]],5.1,1.4,"silver","violet");
  }else{
   blade([[-35,22,.14,.26],[-30,24,4.2,.82],[-23,27,6.4,1],[-14,29,5.9,.91],[-4,27,5.9,.92],[8,21,4.6,.8],[18,14,2.7,.76],[26,10,.15,.26]],.95,5.9,"violet","graphite");
   blade([[-31,26,.15,.25],[-24,30,2.1,.88],[-14,32,2.4,1],[-4,30,1.6,.85],[7,24,1.1,.65],[17,16,.15,.27]],5.7,1.5,"navy","silver");
  }
 }
  function contourDetail(){const layout=isPlayer?{x:20,y:12,z:6.4,l:6,w:2.5,m:"silver"}:kind===0?(alt?{x:17,y:-3,z:8.1,l:5.5,w:2.1,m:"jade"}:{x:14,y:4,z:5.6,l:5,w:2,m:"titanium"}):kind===1?(alt?{x:23,y:8,z:8.6,l:6,w:2.8,m:"brass"}:{x:25,y:4,z:8.6,l:6.5,w:2.5,m:"copper"}):(alt?{x:20,y:-12,z:9.5,l:6,w:2.5,m:"silver"}:{x:23,y:-12,z:9.0,l:6.5,w:2.5,m:"violet"});const {x,y,z,l,w,m}=layout;for(const d of [-1,1]){const cx=d*x;dome(cx,y,w,l,z,.72,m,"graphite");dome(cx,y-.35,w*.66,l*.76,z+.62,.45,m,"titanium");for(let i=0;i<3;i++){const yy=y-l*.45+i*l*.34;rect(cx,yy,w*1.02,.48,z+1.05,.14,"black")}rect(cx+d*w*.67,y+.35,.48,l*.83,z+.7,.12,light);for(let i of [-1,1])dome(cx,y+i*l*.72,.38,.38,z+.58,.18,"silver","navy")}}
 if(alt){
  if(kind===0){ // Manta: flattened swept crescent with turquoise sensor veins.
   loftPair([[-20,9,.2,.38],[-15,10,5,.9],[-8,16,11,1],[0,15,10,1],[8,12,6,.92],[15,8,3,.65],[20,5,.2,.28]],1.0,4.8,"jade","navy");
   sides([[9,-15],[24,-7],[20,0],[12,5],[8,1]],5.6,1.5,"titanium","graphite",.09);
   sides([[14,-9],[23,-5],[18,0],[11,-2]],7.2,.6,"cyan","navy",.07);
   sides([[7,4],[17,4],[19,10],[12,17],[8,14]],4.8,2.6,"graphite","jade",.13);
   loft([[-25,0,.16,.28],[-18,0,4.7,.84],[-12,0,7,1],[5,0,8,1],[13,0,4.4,.86],[19,0,.35,.3]],2.0,6.4,"navy","titanium");
   dome(0,-5,4.8,10,8,3.2,"darkglass","cyan");
   for(const d of [-1,1]){engine(d*10,14.5,3.5,4.7,7,"jade","ice");intake(d*18,-4,2.5,4.2,8,"ice");for(let i=0;i<3;i++)rect(d*(11+i*2),-11+i,1.1,2.5,7.4,.2,"ice")}
   rect(0,-9,1.2,6,11.1,.3,"ice");rect(0,6,3,3,8.5,.5,"ice");
  }else if(kind===1){ // Bastion: separate armored outriggers, stout reactor spine.
   loftPair([[-23,15,.35,.4],[-19,19,8,.9],[-12,18,10,1],[0,18,10,1],[12,18,9,1],[20,15,6,.82],[23,20,.35,.4]],.8,6.1,"copper","graphite");
   sides([[12,-17],[21,-19],[25,-12],[24,-4],[13,-5]],6.6,1.8,"gold","brass",.09);
   sides([[11,0],[26,-1],[26,12],[21,20],[12,15]],6.2,2.1,"graphite","brass",.11);
   sides([[4,-1],[15,-5],[16,3],[7,8]],3,3.5,"silver","graphite",.07);
   loft([[-24,0,.2,.4],[-18,0,6,.95],[-7,0,6.4,1],[9,0,6.4,1],[17,0,6,.93],[24,0,.25,.4]],1.7,9.3,"titanium","graphite");
   dome(0,-8,4.1,8.8,10.4,2.2,"darkglass","copper");
   for(const d of [-1,1]){dome(d*20,-7,4.6,9.3,8.1,2.7,"brass","gold");engine(d*20,16,5.1,6.8,8.3,"brass","amber");engine(d*5,17.2,2.4,4.8,8.4,"titanium","amber");for(let j=0;j<4;j++)rect(d*20,-10+j*2.25,3.0,.85,10.9,.2,"black");rect(d*25,-3,1.2,5.6,8.6,.3,"amber")}
   rect(0,6,4.0,5,10.6,.5,"amber");
  }else{ // Wraith: broad crescent and tall central command spine.
   loftPair([[-30,20,.3,.35],[-24,20,8,.86],[-14,19,9.5,1],[-4,16,11,1],[6,14,8,1],[13,11,4.5,.83],[18,12,.3,.4]],1.0,6.4,"violet","navy");
   sides([[11,-17],[20,-25],[25,-21],[24,-12],[16,-6],[10,-9]],6.8,2,"silver","violet",.07);
   sides([[14,-2],[23,-9],[26,-5],[21,6],[13,12]],6.9,1.8,"navy","graphite",.10);
   sides([[9,7],[17,11],[15,22],[8,25],[6,17]],2.4,5.2,"violet","titanium",.10);
   loft([[-33,0,.2,.3],[-24,0,6.4,.9],[-16,0,7.6,1],[3,0,9,1],[20,0,6,.94],[28,0,.25,.38]],1.9,9.4,"graphite","titanium");
   bevel([[0,-26],[5,-17],[5,12],[0,20],[-5,12],[-5,-17]],10.6,2.6,"violet","navy",.08);
   dome(0,-11,3.9,10,13.4,3.4,"darkglass","violet");
   dome(0,8,4.2,5,13.4,2.2,"rose","navy");
   for(const d of [-1,1]){engine(d*9,20,3.9,6.8,7.7,"violet","rose");engine(d*21,1,3.3,4.8,8,"navy","rose");dome(d*20,-17,3.1,6.7,9,1.8,"violet","silver");for(let j=0;j<3;j++)rect(d*(13+j*2),-13+j*2,1.2,3.1,9.1,.3,"rose")}
  }
  aeroShell();contourDetail();hostileDetail();return tris;
 }
 if(isPlayer){
  loftPair([[-11,4,.3,.32],[-7,8,3.5,.78],[0,13,6.2,1],[11,19,10,1],[18,20,8,.93],[23,20,.3,.35]],.9,3.7,"titanium","graphite");
  sides([[8,-6],[12,-2],[25,11],[22,15],[12,8]],4,1.4,"silver","titanium",.07);
  sides([[14,10],[23,14],[22,21],[16,19]],4.8,1.5,accent,"graphite",.10);
  sides([[6,6],[11,8],[12,20],[6,25]],1.1,5,"graphite","titanium",.12);
  sides([[5,12],[10,12],[10,22],[5,24]],6,1.6,"silver","graphite",.12);
  sides([[5.4,21],[9.5,21],[9.5,25],[5.4,25]],7.2,.7,light,accent,.08);
  loft([[-30,0,.16,.28],[-20,0,4.2,.88],[-12,0,7,1],[10,0,8,1],[18,0,4.5,.86],[23,0,.2,.38]],1.9,6.8,"silver","titanium");
  bevel([[0,-23],[5,-9],[5,6],[0,14],[-5,6],[-5,-9]],8,1.4,"navy","graphite",.08);
  bevel([[0,-15],[3.8,-7],[3,2],[0,7],[-3,2],[-3.8,-7]],10,2.2,"cyan","navy",.10);
  bevel([[0,-13],[1.7,-6],[0,0],[-1.7,-6]],12,.35,"ice","cyan",.07);
  sides([[9,-9],[13,-5],[26,8],[25,11],[11,1]],5,1.1,"navy","titanium",.07);
  sides([[12,1],[22,8],[20,10],[13,6]],6.2,.65,"silver","graphite",.10);
  sides([[14,16],[17,17],[19,21],[16,23]],5.1,.85,"gold","graphite",.10);
  sides([[7,-17],[10,-11],[13,-7],[10,0],[7,-3]],3,2.8,"ceramic","titanium",.10);
  sides([[22,8],[30,12],[30,17],[27,21],[25,16]],2,2.3,"redtrim","graphite",.10);
  sides([[9,12],[12,15],[12,22],[9,25]],6,2.8,"titanium","graphite",.10);
  sides([[8,-13],[13,-11],[35,8],[33,14],[26,16],[14,3]],.7,2.4,"titanium","graphite",.09);
  sides([[16,-3],[32,9],[30,11],[19,3]],3.3,1.3,"ceramic","navy",.07);
  sides([[24,11],[31,14],[29,23],[24,26],[20,20]],1.4,4.3,"navy","titanium",.10);
  sides([[27,13],[30,15],[27,22],[24,23]],6.1,.8,"redtrim","graphite",.08);
  dome(0,-6,4.3,9.2,10.3,4.2,"darkglass","navy");
  for(const d of [-1,1]){engine(d*7.4,21.7,4,5.3,7.5,"titanium","ice");rect(d*30,11,1.4,3.3,4.9,.27,"ice")}
  rect(-1.7,-8,1.0,6.0,14.0,.24,"ice");
  for(let s of [-1,1]){
    intake(s*16,10,2.6,5.2,7.0,"ice");
    rect(s*21,13,3.2,5,6.0,.3,light);
    for(let j=0;j<3;j++)rect(s*(13+j*2),6+j*1.7,1.05,3.3,6.1,.18,"graphite");
    rect(s*6,15,1.2,4,8.3,.2,"gold");
  }
 }else if(kind===0){
  loftPair([[-16,11,.28,.32],[-11,12,7,.9],[-4,11.5,7.1,1],[4,11,6,1],[10,10.5,3.5,.8],[14,11,.3,.35]],.85,3.8,"titanium","graphite");
  sides([[9,-8],[16,-10],[15,0],[10,4]],4.1,1.9,accent,"graphite",.09);
  sides([[12,2],[17,3],[14,9],[9,11]],4.5,.9,"silver","titanium",.12);
  loft([[-20,0,.15,.3],[-12,0,4.8,.85],[-8,0,7,1],[9,0,6,1],[15,0,2.3,.7],[18,0,.2,.35]],1.9,5.8,"titanium","graphite");
  bevel([[0,-11],[4,-4],[3,6],[0,10],[-3,6],[-4,-4]],7.3,2.6,"cyan","navy",.10);
  sides([[11,-16],[17,-12],[16,-8],[11,-10]],4.4,.75,"navy","graphite",.10);
  sides([[10,7],[14,4],[12,12],[9,14]],5.1,.6,"ice","cyan",.12);
  sides([[6,-12],[9,-21],[17,-18],[19,-11],[13,-8]],1.5,2.1,"jade","navy",.10);
  sides([[15,-6],[20,-4],[18,6],[14,9],[13,2]],3.5,1.5,"silver","graphite",.09);
  sides([[6,-13],[11,-24],[14,-26],[14,-12],[17,-4],[9,4]],.9,2.8,"jade","graphite",.09);
  sides([[9,1],[17,8],[21,17],[16,22],[8,12]],1.1,2.4,"navy","titanium",.10);
  sides([[12,9],[18,17],[15,19],[11,13]],4.0,1.1,"silver","jade",.08);
  dome(0,-2,3.9,6.8,9,2.6,"darkglass","cyan");
  for(const d of [-1,1])engine(d*9,16.3,3.0,4.0,3.8,"navy","ice");
  rect(0,-3,3.7,3.4,11.7,.25,light);
  for(let s of [-1,1]){rect(s*13,-4,2.3,4.6,6.2,.25,light);rect(s*10,6,1.2,3.0,6.2,.22,"graphite")}
 }else if(kind===1){
  loftPair([[-19,18.5,4.5,.52],[-13,17,8,.87],[-6,15.5,10,1],[6,16,9,1],[12,16,8,.95],[18,15,.4,.38]],.9,4.7,"copper","graphite");
  sides([[10,-8],[15,-15],[22,-14],[23,-9],[17,-3],[11,0]],5.3,1.5,"gold","copper",.12);
  sides([[12,1],[23,0],[22,10],[15,14]],5.5,2,"titanium","graphite",.13);
  sides([[16,4],[21,4],[20,9],[16,10]],8,.7,"copper","graphite",.12);
  loft([[-21,0,.16,.3],[-15,0,5.8,.86],[-9,0,8.5,1],[7,0,10,1],[16,0,5.2,.85],[23,0,.2,.35]],1.9,6.9,"silver","graphite");
  bevel([[0,-15],[5,-8],[6,5],[0,14],[-6,5],[-5,-8]],8.1,1.8,"copper","navy",.10);
  bevel([[0,-7],[4,-3],[3,4],[-3,4],[-4,-3]],10.2,1.0,"gold","copper",.1);
  sides([[23,-17],[26,-9],[24,0],[21,-6]],4.3,1.1,"graphite","copper",.07);
  sides([[12,8],[15,11],[15,17],[10,14]],6.2,1.2,"gold","copper",.10);
  sides([[12,-18],[20,-24],[25,-22],[26,-16],[21,-12],[14,-14]],1.2,4.2,"brass","graphite",.11);
  sides([[17,-9],[24,-10],[24,-3],[18,0]],7,1.7,"copper","gold",.15);
  sides([[17,-17],[27,-20],[31,-14],[30,10],[24,17],[20,12]],1.2,4.5,"brass","graphite",.09);
  sides([[23,-14],[28,-13],[27,-5],[23,-3]],6,1.6,"gold","copper",.09);
  sides([[22,2],[28,1],[28,10],[25,14],[22,12]],5.5,2.4,"titanium","graphite",.11);
  dome(0,-2,4.4,7.8,10.8,2.5,"darkglass","copper");
  for(const d of [-1,1]){engine(d*20,14.7,4.8,5.8,5.9,"brass","amber");engine(d*7,18.5,3,4.6,7.9,"copper","amber")}
  rect(0,0,3.1,3.7,13.4,.3,light);
  for(let s of [-1,1])intake(s*20,5,3.2,4.2,9,"amber");
  for(let s of [-1,1]){rect(s*19,5,1.8,5.2,8.9,.3,light);for(let j=0;j<3;j++)rect(s*(12+j*2),-10+j,1.0,3.2,7.1,.18,"graphite")}
 }else{
  loftPair([[-25,19,.28,.35],[-20,17,7.8,.87],[-10,16,9.8,1],[0,16,10,1],[9,15,8,.95],[16,12,5,.8],[20,14,.3,.35]],1.1,4.9,"titanium","graphite");
  sides([[12,-17],[20,-21],[23,-16],[23,-7],[17,-3],[12,-7]],5.6,2.2,"violet","graphite",.12);
  sides([[12,1],[22,-2],[22,8],[15,15],[11,9]],5.8,2.5,"silver","graphite",.14);
  sides([[10,-5],[14,-2],[14,6],[10,10]],7.0,1.2,"graphite","titanium",.11);
  loft([[-23,0,.18,.3],[-16,0,6.4,.88],[-9,0,9,1],[5,0,11,1],[17,0,7,.93],[24,0,.2,.37]],2.1,7.9,"graphite","titanium");
  bevel([[0,-18],[6,-9],[7,7],[0,17],[-7,7],[-6,-9]],9.2,2.1,"violet","navy",.13);
  bevel([[0,-9],[4,-4],[5,4],[0,11],[-5,4],[-4,-4]],11.5,2,"navy","violet",.12);
  bevel([[0,-5],[3,-1],[3,4],[0,7],[-3,4],[-3,-1]],13.6,.8,light,"violet",.08);
  sides([[19,-24],[25,-18],[24,-12],[21,-18]],5.6,1.2,"gold","graphite",.10);
  sides([[12,10],[17,12],[15,19],[9,17]],7.9,.8,"violet","navy",.09);
  sides([[9,-18],[15,-27],[21,-26],[24,-20],[17,-16]],2,3.8,"violet","graphite",.10);
  sides([[16,-3],[24,-6],[26,-1],[23,7],[17,8]],6.2,2.8,"navy","silver",.14);
  sides([[12,-19],[19,-31],[27,-29],[33,-21],[32,-11],[25,-7],[19,-13]],1.1,4.3,"violet","graphite",.10);
  sides([[21,-26],[27,-25],[30,-20],[28,-15],[24,-18]],6.4,1.5,"silver","navy",.10);
  sides([[21,1],[28,0],[29,8],[22,15],[16,17],[15,11]],3.3,3.8,"violet","graphite",.10);
  sides([[10,17],[14,20],[11,28],[7,25]],2,4.4,"navy","titanium",.11);
  dome(0,0,5.0,7.7,13,3.0,"darkglass","violet");
  for(const d of [-1,1]){engine(d*8,21.1,4.1,6.2,6.8,"violet","rose");engine(d*21,10.8,3.3,4.5,7.5,"navy","rose")}
  rect(0,-1,2,4,16.2,.4,"rose");
  for(let s of [-1,1]){intake(s*19,1,3.3,5.1,9.1,"rose");rect(s*19,-13,3,5,8.1,.8,light);rect(s*17,7,4.2,1.5,8.6,.25,light);for(let j=0;j<3;j++)rect(s*(13+j*2),1+j,1.0,3.3,8.6,.22,"graphite")}
 }
 // Sculpted panels, vent lips and curved canopy armor on the four hull families.
 if(isPlayer){dome(0,-21,3.15,7.5,8.2,2.5,"ceramic","titanium");for(const d of [-1,1]){dome(d*16,8,3.5,9.2,5.7,2.0,"silver","navy");rect(d*26,17,1.2,5.1,7.1,.15,"redtrim");for(let j=0;j<4;j++)rect(d*(15+j*1.8),7+j*.8,.8,2.8,8.0,.18,"black")}}
 else if(kind===0){for(const d of [-1,1]){dome(d*9,-9,2.6,7.1,4.7,1.8,"jade","navy");rect(d*13,1,1.0,4,6.5,.24,"ice")}}
 else if(kind===1){for(const d of [-1,1]){dome(d*25,-2,4.2,9.2,6.2,2.8,"brass","copper");for(let j=0;j<4;j++)rect(d*25,-6+j*2.2,3.2,.9,9.15,.2,"black");rect(d*29,-5,1.1,5,7.4,.25,"amber")}}
 else {for(const d of [-1,1]){dome(d*25,-17,3.7,6.5,6.7,2.6,"violet","silver");dome(d*17,8,2.9,6.1,8,2,"navy","titanium");for(let j=0;j<3;j++)rect(d*18,5+j*2.2,2.4,.9,10.1,.2,"rose")}}
 if(isPlayer){const u=profile(levels);
  if(u.damage){for(const d of [-1,1]){rect(d*5.5,-17,1.8+u.damage*.5,8,8,1.7,"titanium","graphite");rect(d*5.5,-18,1.3,4.5,10,.35,u.damage>=3?"rose":u.damage>=2?"amber":"ice")}dome(0,8,3.7,4.7,9.1,1.9,u.damage>=3?"rose":u.damage>=2?"amber":"ice","navy")}
  if(u.fire){sides([[12,1],[18,3],[20,7],[15,8]],7.2,1.2,"copper","graphite",.07);for(const d of [-1,1])for(let i=0;i<u.fire;i++)rect(d*(14+i*1.6),4+i,1.1,2.6,8.6,.25,"amber")}
  if(u.speed){sides([[18,12],[24,14],[24,23],[20,27],[17,20]],2.5,4,"navy","titanium",.12);for(const d of [-1,1])engine(d*20,21.4,3.2+u.speed*.25,4.5,6.8,"silver","ice")}
  if(u.spread){for(const d of [-1,1]){rect(d*16,-7,3.0,12,3.4,3.1,"titanium","graphite");rect(d*16,-13,2.0,3.8,6.6,.5,"ice");if(u.spread>1){rect(d*25,2,2.8,11,4.3,2.3,"ceramic","navy");rect(d*25,-3,1.9,4,6.8,.3,"ice")}}}
  if(u.shield){for(const d of [-1,1]){dome(d*13,1,2.9,4.0,7.1,1.6,"violet","navy");rect(d*13,.5,1.3,3.2,8.9,.25,"rose");if(u.shield>=2)rect(d*27,12,2.2,4.1,7.2,.5,"rose")}}
  if(u.hull){sides([[6,-6],[10,-2],[13,9],[10,14],[7,9]],7.6,1.2+u.hull*.4,"ceramic","titanium",.09);for(const d of [-1,1])for(let j=0;j<u.hull;j++)rect(d*(7+j*1.8),11-j,1.3,2.6,10.5,.24,"gold")}
 }
 aeroShell();contourDetail();hostileDetail();return tris;
}
function renderShip(type,size=320,bank=0,levels={},view={}){
 const a=clamp(bank,-30,30)*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a),p=clamp(Number(view.pitch)||0,-38,38)*Math.PI/180,cp=Math.cos(p),sp=Math.sin(p),yaw=(Number(view.yaw)||0)*Math.PI/180,cy=Math.cos(yaw),sy=Math.sin(yaw);const turn=([x,y,z])=>{let xx=x*cs+(z-6)*sn,zz=-x*sn+(z-6)*cs,yy=y*cp-zz*sp;zz=y*sp+zz*cp;return [xx*cy-yy*sy,xx*sy+yy*cy,zz+6]};const normalTurn=n=>{const q=turn([n[0],n[1],n[2]+6]);return [q[0],q[1],q[2]-6]};const tris=model(type,levels).map(t=>({a:turn(t.a),b:turn(t.b),c:turn(t.c),m:t.m,n:t.n?t.n.map(normalTurn):null,src:[t.a,t.b,t.c]})),data=new Uint8ClampedArray(size*size*4),depth=new Float32Array(size*size);depth.fill(-1e9);
 const scale=size/(view.inspect?92:80),center=size/2,emission=new Uint8Array(size*size);
 const edge=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
 for(let t of tris){
   const a=t.a,b=t.b,c=t.c,m=t.m;
   const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
   let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
   if(nz<0){nx=-nx;ny=-ny;nz=-nz}const norm=Math.hypot(nx,ny,nz)||1;nx/=norm;ny/=norm;nz/=norm;
   const pa=[a[0]*scale+center,a[1]*scale+center],pb=[b[0]*scale+center,b[1]*scale+center],pc=[c[0]*scale+center,c[1]*scale+center],area=edge(pa,pb,pc[0],pc[1]);if(Math.abs(area)<.000001)continue;
   let x0=Math.max(0,Math.floor(Math.min(pa[0],pb[0],pc[0]))),x1=Math.min(size-1,Math.ceil(Math.max(pa[0],pb[0],pc[0]))),y0=Math.max(0,Math.floor(Math.min(pa[1],pb[1],pc[1]))),y1=Math.min(size-1,Math.ceil(Math.max(pa[1],pb[1],pc[1])));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const wa=edge(pb,pc,x+.5,y+.5)/area,wb=edge(pc,pa,x+.5,y+.5)/area,wc=1-wa-wb;if(wa<0||wb<0||wc<0)continue;let z=wa*a[2]+wb*b[2]+wc*c[2],i=y*size+x;if(z<=depth[i])continue;depth[i]=z;emission[i]=m.emissive?1:0;let j=i*4;
     const sx=wa*t.src[0][0]+wb*t.src[1][0]+wc*t.src[2][0],sy=wa*t.src[0][1]+wb*t.src[1][1]+wc*t.src[2][1],sz=wa*t.src[0][2]+wb*t.src[1][2]+wc*t.src[2][2];
     let px=nx,py=ny,pz=nz;if(t.n){px=wa*t.n[0][0]+wb*t.n[1][0]+wc*t.n[2][0];py=wa*t.n[0][1]+wb*t.n[1][1]+wc*t.n[2][1];pz=wa*t.n[0][2]+wb*t.n[1][2]+wc*t.n[2][2];const l=Math.hypot(px,py,pz)||1;px/=l;py/=l;pz/=l;if(pz<0){px=-px;py=-py;pz=-pz}}
     if(m.emissive){data[j]=m.rgb[0];data[j+1]=m.rgb[1];data[j+2]=m.rgb[2];data[j+3]=255;continue}
     const finish=hullFinish(sx,sy,sz,m,type,Math.min(2,Math.max(0,Number(view.wear)||0))),metal=m.metal||0,glass=m===materials.darkglass,roughness=glass?.17:(m===materials.graphite||m===materials.black)?.70:m===materials.ceramic?.52:.32+(1-metal)*.28;
     // Three continuous studio reflection lobes, evaluated in camera-space.
     const rx=2*pz*px,ry=2*pz*py,rz=2*pz*pz-1,sky=clamp(.55-.32*ry+.25*rz),key=clamp(-.48*px-.48*py+.73*pz),fill=clamp(.64*px-.35*py+.34*pz),rim=clamp(.36*px+.72*py+.25*pz);
     const d1=(rx+.42)*(rx+.42)*.70+(ry+.36)*(ry+.36)*2.8+(rz-.83)*(rz-.83)*.80,d2=(rx-.70)*(rx-.70)*1.7+(ry-.15)*(ry-.15)*.37+(rz-.65)*(rz-.65)*.65,d3=(ry-.76)*(ry-.76)*5+(rz-.45)*(rz-.45)*.55;
     const spread=.14+roughness*roughness*1.65,softbox=Math.exp(-d1/spread),strip=Math.exp(-d2/(spread*.7)),kick=Math.exp(-d3/spread)*clamp((rx+.9)*.7);
     const f0=glass?.055:.035+metal*.26,fresnel=f0+(1-f0)*Math.pow(1-clamp(pz),5),reflect=(.36+metal*.55)*fresnel,ambient=.16+.62*key+.18*fill+.26*rim+.13*sky;
     const coat=glass?58:20,brush=Math.sin(sx*1.8+sy*17)*.55,materialTone=ambient*finish.tone,gloss=softbox*(metal*75+coat)+strip*(metal*42+coat*.5),edgeGlow=(sky*30+kick*49)*reflect;
     if(glass){const edge=clamp((1-pz)*1.3),frame=Math.max(clamp(1-Math.abs(sx)/.28)*.58,clamp(1-Math.abs(sy+4.6+sx*sx*.055)/.29)*.65),tint=.50+.34*key+.22*pz,reflection=softbox*42+strip*24+fresnel*30,display=clamp(1-Math.abs(sx+1.4)/.64)*clamp(1-Math.abs(sy+3)/2.8)*12;const shade=(1-frame)*tint;const k=type==="player"?-1:parseInt(type,10),glassTint=k===1?[72,53,30]:k===2?[49,27,91]:k===0?[20,78,83]:[18,77,114];data[j]=glassTint[0]*shade+reflection*.75+edge*9;data[j+1]=glassTint[1]*shade+reflection*.93+edge*13+display;data[j+2]=glassTint[2]*shade+reflection*1.25+edge*21+display*1.8;}else{data[j]=m.rgb[0]*materialTone+gloss*.86+edgeGlow*.8+finish.add+brush;data[j+1]=m.rgb[1]*materialTone+gloss*.96+edgeGlow*.90+finish.add+brush;data[j+2]=m.rgb[2]*materialTone+gloss*1.12+edgeGlow*1.34+finish.add+brush;}data[j+3]=255;
   }
 }
 // Local two-scale depth relief, contact shadows, and small polished rim highlights.
 const radius=Math.max(1,Math.round(scale*.42)),wide=Math.max(radius+1,Math.round(scale*.92)),offsets=[-radius,radius,-radius*size,radius*size,-wide,wide,-wide*size,wide*size],soft=v=>v>222?222+33*(1-Math.exp(-(v-222)/33)):v;
 for(let y=wide;y<size-wide;y++)for(let x=wide;x<size-wide;x++){const i=y*size+x,j=i*4;if(!data[j+3]||emission[i])continue;const z=depth[i];let occlusion=0,edgeLight=0,edgeCount=0;
 for(let k=0;k<offsets.length;k++){const other=depth[i+offsets[k]],weight=k<4?1:.34;if(other>-1e8){occlusion+=weight*clamp((other-z-.18)/2.2);edgeLight+=weight*clamp((z-other-.27)/1.9)}else if(k<4){edgeCount++;edgeLight+=.55}}
 const shadow=1-.17*Math.min(2.9,occlusion),highlight=Math.min(21,edgeLight*6.5),silhouette=1-edgeCount*.027;
 for(let c=0;c<3;c++)data[j+c]=soft((data[j+c]*shadow+highlight*(c===2?1:.85))*silhouette)
 }
 return data;
}
function renderAA(type,size=256,bank=0,levels={},view={}){const hi=renderShip(type,size*2,bank,levels,view),out=new Uint8ClampedArray(size*size*4),stride=size*2*4;for(let y=0;y<size;y++)for(let x=0;x<size;x++){let i=y*2*stride+x*8,offs=[i,i+4,i+stride,i+stride+4],a=0,r=0,g=0,b=0;for(const j of offs){const w=hi[j+3]/255;a+=w;r+=hi[j]*w;g+=hi[j+1]*w;b+=hi[j+2]*w}const v=(y*size+x)*4;if(a>0){out[v]=r/a;out[v+1]=g/a;out[v+2]=b/a;out[v+3]=a*255/4}}// Alpha-aware restrained detail recovery: preserve soft edges and never sharpen transparent margins.
 const raw=out.slice();for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){const j=(y*size+x)*4,neighbors=[j-4,j+4,j-size*4,j+size*4];if(raw[j+3]<250||neighbors.some(n=>raw[n+3]<245))continue;for(let c=0;c<3;c++){let avg=0;for(const n of neighbors)avg+=raw[n+c];avg*=.25;out[j+c]=raw[j+c]+clamp((raw[j+c]-avg)*.23,-9,9)}}return out}
function spriteCanvas(doc,type,bank=0,levels={},wear=0){const s=256,cv=doc.createElement("canvas");cv.width=cv.height=s;const ctx=cv.getContext("2d"),im=ctx.createImageData(s,s);im.data.set(renderAA(type,s,bank,levels,{wear}));ctx.putImageData(im,0,0);return cv}
const api={renderShip,renderAA,spriteCanvas,model,profile};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.GalaxyShips=api;
})(typeof globalThis!=="undefined"?globalThis:this);

