/* Original top-down spacecraft meshes and cached software rasterizer. */
(function(root){
"use strict";
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t;
const materials={
 silver:{rgb:[153,180,198],metal:.95}, titanium:{rgb:[80,110,137],metal:.88}, graphite:{rgb:[30,42,58],metal:.58}, ceramic:{rgb:[224,232,239],metal:.43}, darkglass:{rgb:[18,77,114],metal:.85}, black:{rgb:[23,30,41],metal:.3}, brass:{rgb:[159,112,68],metal:.95}, redtrim:{rgb:[193,56,48],metal:.6}, jade:{rgb:[25,128,111],metal:.76},
 copper:{rgb:[151,67,33],metal:.82}, gold:{rgb:[219,158,70],metal:.83}, cyan:{rgb:[57,171,188],metal:.54},
 violet:{rgb:[108,64,149],metal:.82}, ice:{rgb:[149,242,255],emissive:true}, amber:{rgb:[255,182,81],emissive:true},
 rose:{rgb:[255,106,189],emissive:true}, navy:{rgb:[24,47,78],metal:.88}, white:{rgb:[230,243,250],emissive:true}
};
function profile(levels={}){const tier=(v,max)=>Math.min(max,Math.max(0,Math.floor(Number(v)||0)));return {damage:tier(levels.damage,3),fire:tier(levels.fire,3),speed:tier(levels.speed,3),spread:tier(levels.spread,2),shield:tier(levels.shield,3),hull:tier(levels.hull,3)}}
function hullFinish(x,y,z,m,type,wear=0){if(m.emissive||m===materials.darkglass)return {tone:1,add:0};const ax=Math.abs(x),metal=m.metal||0,fract=v=>v-Math.floor(v),hash=(a,b)=>((Math.imul(a,374761393)^Math.imul(b,668265263))>>>0)/4294967295;const rough=hash(Math.floor(x*8.1),Math.floor(y*8.1)),grain=Math.sin(y*20.4+x*.33)*.5+.5,panel=.5+.27*Math.sin(x*.24+y*.15)+.16*Math.cos(y*.31-x*.08),top=clamp((z-1)/6);let mod=1+(panel-.5)*(.065+.03*metal)*top,add=(rough-.5)*2.6+(grain-.5)*3.8*metal;const seam=Math.min(fract((ax+.32+Math.sin(y*.14)*.7)/7.2),1-fract((ax+.32+Math.sin(y*.14)*.7)/7.2));const cross=Math.min(fract((y+2.3+.035*ax*ax)/10.4),1-fract((y+2.3+.035*ax*ax)/10.4));if(ax>6&&top>.4&&m!==materials.black&&m!==materials.graphite){const line=Math.max(clamp(1-seam/.034),clamp(1-cross/.028)*.6);mod-=line*.30;add+=clamp(1-Math.abs(seam-.055)/.023)*8.8;const boltX=fract((ax+.7)/7.2)-.5,boltY=fract((y+1.9)/10.4)-.5;const rivet=Math.hypot(boltX*7.2,boltY*10.4);mod-=clamp(1-rivet/.27)*.20;add+=clamp(1-Math.abs(rivet-.29)/.13)*6*metal}const strip=fract((ax+y*.32+28)*.16);if(type!=="player"&&ax>15&&ax<28&&y>-6&&y<8&&m!==materials.navy&&m!==materials.black&&m!==materials.graphite&&strip>.64)mod*=.84;const edgeWear=clamp((ax-12)/18)*clamp((rough-.78)*5);add+=edgeWear*11*metal;if(wear>0){const d1=Math.hypot((x-14)*.83,(y-7)*1.22),d2=Math.hypot((x+17)*1.1,(y+5)*.85),scar=clamp(1-d1/8.4)+(wear>1?clamp(1-d2/9.2):0);mod*=1-clamp(scar)*(.45+wear*.09);add+=scar*rough*17;const scratches=fract(x*1.4+y*.31);if(scar>.12&&scratches>.91)add+=20*scar}return {tone:mod,add}}
// Serial stencil and contrasting paint are bonded to model-space hull coordinates.
const stencilDigits=["111101101101111","010110010010111","111001111100111","111001111001111","101101111001001","111100111001111","111100111101111","111001010010010","111101111101111","111101111001111"];
function stencilAt(x,y,n){const xx=Math.floor(x*1.65),yy=Math.floor(y*1.65);return yy>=0&&yy<5&&xx>=0&&xx<3&&stencilDigits[n][yy*3+xx]==="1"}
function livery(x,y,z,m,type){
 if(z<3.7||m===materials.black||m===materials.graphite||m===materials.darkglass||m.emissive)return null;
 const k=type==="player"?-1:parseInt(type,10),alt=String(type).endsWith("-alt"),ax=Math.abs(x);
 let mark=false,paint=0;
 if(k===-1){if(ax>19&&ax<31&&y>-2&&y<8)paint=clamp(1-Math.abs(y-(ax*.45-9.5))/1.8)*.90;mark=x>18&&x<23&&stencilAt(x-20,y-.4,7)}
 else if(k===0){if(ax>11&&ax<(alt?29:19)&&y>-12&&y<-7)paint=clamp(1-Math.abs(y+9.6)/1.3)*.75;mark=x>11&&x<15&&stencilAt(x-12,y+7,alt?2:1)}
 else if(k===1){if(ax>19&&ax<27&&y>-16&&y<-7)paint=clamp(1-Math.abs(y+12)/1.6)*.68;mark=x>21&&x<25&&stencilAt(x-22,y+9,alt?4:3)}
 else {if(ax>22&&ax<30&&y>-19&&y<-11)paint=clamp(1-Math.abs(y+15.5)/1.8)*.85;mark=x>22&&x<27&&stencilAt(x-24,y+13,alt?6:5)}
 if(mark)return {rgb:[224,235,240],strength:.97};
 if(paint>.05)return {rgb:k===-1?[22,48,82]:k===0?[210,230,221]:k===1?[32,38,45]:[197,118,202],strength:paint};
 return null
}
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

 const isPlayer=type==="player",alt=String(type).endsWith("-alt"),kind=isPlayer?-1:parseInt(type,10);
 const hue=isPlayer?"ice":kind===0?"ice":kind===1?"amber":"rose";
 const hull=isPlayer?"silver":kind===0?"jade":kind===1?"copper":"violet";
 const trim=isPlayer?"navy":kind===0?"cyan":kind===1?"gold":"navy";
 // Faceted aerospace panels: long, straight chamfered seams, restrained edge breaks,
 // and a machined center ridge. A separate material ring makes armor read as metal.
 function panel(poly,z,h,top="silver",edge="graphite",be=.10){
   const c=poly.reduce((a,p)=>[a[0]+p[0]/poly.length,a[1]+p[1]/poly.length],[0,0]);
   const layers=[{s:0,z:z},{s:0,z:z+h*.22},{s:be,z:z+h}].map(q=>poly.map(([x,y])=>[mix(x,c[0],q.s),mix(y,c[1],q.s),q.z]));
   for(let k=0;k<poly.length;k++){const n=(k+1)%poly.length;
    for(let j=0;j<layers.length-1;j++){const a=layers[j],b=layers[j+1],material=j?"titanium":edge;tri(a[k],a[n],b[n],material);tri(a[k],b[n],b[k],material)}
    const t=layers[2],ridge=[c[0],c[1],z+h+.32],unit=v=>{const q=Math.hypot(...v)||1;return v.map(x=>x/q)},N=v=>unit([(v[0]-c[0])*.020,(v[1]-c[1])*.020,1]);tri(ridge,t[k],t[n],top,[[0,0,1],N(t[k]),N(t[n])]);
   }
 }
 function pair(poly,z,h,top,edge,be=.1){for(const d of [-1,1])panel(poly.map(([x,y])=>[x*d,y]),z,h,top,edge,be)}
 function band(x1,y1,x2,y2,w,z,h,mat){const dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy)||1,nx=-dy/l*w/2,ny=dx/l*w/2;panel([[x1+nx,y1+ny],[x2+nx,y2+ny],[x2-nx,y2-ny],[x1-nx,y1-ny]],z,h,mat,mat,.03)}
 function pairBand(x1,y1,x2,y2,w,z,h,mat){for(const d of [-1,1])band(d*x1,y1,d*x2,y2,w,z,h,mat)}
 function cockpit(x,y,rx,ry,z,height,edge){
   // Separate canopy archetypes; their geometry remains inside the central hull.
   function shell(p,roof=height*.66){
     const q=p.map(([a,b])=>[x+a*rx,y+b*ry]);
     panel(q,z-.18,height*.41,edge,"graphite",.08);
     bevel(q.map(([a,b])=>[mix(a,x,.12),mix(b,y,.10)]),z+height*.30,roof,"darkglass",edge,.10);
   }
   if(isPlayer){
     dome(x,y,rx*1.25,ry*1.035,z-.35,height*.64,edge,"graphite");
     dome(x,y,rx,ry,z+.15,height,"darkglass",edge);
     band(x-rx*.45,y-ry*.52,x-rx*.27,y+ry*.30,.40,z+height*.91,.10,"ice");
   }else if(kind===0&&!alt){
     shell([[0,-.98],[.72,-.56],[.88,.32],[.52,.83],[0,1],[-.52,.83],[-.88,.32],[-.72,-.56]],height*.60);
     band(x-rx*.68,y+ry*.27,x+rx*.68,y+ry*.27,.40,z+height*.97,.05,"titanium");
   }else if(kind===0&&alt){
     dome(x,y,rx*1.12,ry*.91,z-.28,height*.62,edge,"navy");
     for(const d of [-1,1])dome(x+d*rx*.42,y,rx*.47,ry*.92,z+.15,height*.91,"darkglass",edge);
     band(x,y-ry*.70,x,y+ry*.70,.42,z+height*.82,.12,"titanium");
   }else if(kind===1&&!alt){
     shell([[-.64,-.96],[.64,-.96],[1,-.40],[.86,.50],[.52,.89],[-.52,.89],[-.86,.50],[-1,-.40]],height*.58);
     band(x-rx*.80,y-ry*.15,x+rx*.80,y-ry*.15,.56,z+height*.92,.08,"brass");
   }else if(kind===1&&alt){
     shell([[-.86,-.88],[.86,-.88],[.98,-.10],[.63,.88],[-.63,.88],[-.98,-.10]],height*.47);
     band(x-rx*.71,y+ry*.16,x+rx*.71,y+ry*.16,.64,z+height*.89,.11,"titanium");
     band(x,y-ry*.70,x,y+ry*.62,.38,z+height*.86,.10,"brass");
   }else if(kind===2&&!alt){
     shell([[0,-1],[.8,-.48],[1,.06],[.59,.67],[0,.91],[-.59,.67],[-1,.06],[-.8,-.48]],height*.65);
     band(x-rx*.56,y+.1*ry,x+rx*.56,y+.1*ry,.44,z+height*.96,.09,"violet");
   }else{
     shell([[0,-1.06],[.50,-.71],[.76,-.13],[.64,.49],[0,1],[-.64,.49],[-.76,-.13],[-.50,-.71]],height*.65);
     band(x,y-ry*.62,x,y+ry*.52,.34,z+height*.95,.1,"violet");
   }
 }
 function thrust(x,y,rx,ry,z,metal,glow){
   panel([[x-rx,y-ry],[x+rx,y-ry],[x+rx*.88,y+ry*.42],[x+rx*.50,y+ry],[x-rx*.50,y+ry],[x-rx*.88,y+ry*.42]],z,1.8,metal,"graphite",.06);
   dome(x,y+.2,rx*.72,ry*.66,z+1.85,.45,"black","titanium");
   collar(x,y+.2,rx*.72,ry*.64,z+2.02,.25,"silver");
   collar(x,y+.2,rx*.43,ry*.39,z+2.28,.18,"navy");
   for(let j=0;j<8;j++){const a=j*Math.PI/4,ca=Math.cos(a),sa=Math.sin(a);band(x+ca*rx*.49,y+.2+sa*ry*.45,x+ca*rx*.67,y+.2+sa*ry*.62,.36,z+2.13,.17,j%2?"graphite":"silver")}
   dome(x,y+.2,rx*.38,ry*.33,z+2.12,.44,glow,"navy");
   for(const d of [-1,1]){band(x+d*rx*.75,y-ry*.64,x+d*rx*.61,y+ry*.36,.47,z+1.82,.10,"titanium");}
 }
 function vents(x,y,n,w,spacing,z){for(let i=0;i<n;i++){const yy=y+(i-(n-1)/2)*spacing;band(x-w*.5,yy,x+w*.5,yy+.28,.55,z,.13,"black");band(x-w*.44,yy-.48,x+w*.44,yy-.19,.28,z+.16,.06,"silver")}}
 function insignia(x,y,z,d,mat){for(let i=0;i<3;i++)band(d*(x+i*1.35),y+i*1.05,d*(x+2+i*1.35),y+2.15+i*1.05,.52,z,.10,mat)}
 function hullLoft(stations,z,h,mat){loft(stations,z,h,mat,"graphite")}
 // RANGER: authoritative swept-arrow silhouette, white ceramic and midnight-blue
 // anodised armor; recessed cobalt cockpit and turquoise powered strips.
 if(isPlayer){
   pair([[5,-20],[12,-12],[35,2],[34,12],[28,17],[13,8],[7,17]],1.15,2.55,"navy","black",.06);
   pair([[8,-15],[13,-10],[33,3],[29,9],[16,4],[9,11]],3.15,1.65,"silver","titanium",.055);
   pair([[13,-8],[31,2],[28,5],[17,1]],4.95,.55,"ceramic","navy",.04);
   pair([[19,5],[31,10],[28,15],[20,11]],4.1,.65,"navy","graphite",.06);
   pair([[27,6],[34,8],[34,13],[29,15]],2.6,.85,"redtrim","graphite",.04);
   hullLoft([[-36,0,.22,.38],[-25,0,3.5,.68],[-15,0,5.2,.95],[-3,0,6.7,1],[12,0,8.2,.85],[24,0,4.8,.70],[29,0,.4,.42]],1.25,7.1,"ceramic");
   panel([[0,-34],[2.3,-20],[3.6,-12],[0,-8],[-3.6,-12],[-2.3,-20]],6.0,1.65,"silver","navy",.10);
   pair([[5,-7],[10,-2],[12,13],[9,23],[5,24]],3.25,3.0,"graphite","titanium",.08);
   pair([[8,0],[12,4],[12,17],[9,22],[8,14]],6.1,1.25,"silver","navy",.06);
   cockpit(0,-9,3.8,11.5,8.4,3.0,"navy");
   pairBand(9,-10,25,1,.60,5.18,.15,"ice");pairBand(18,4,29,9,.48,5.1,.14,"ice");
   for(const d of [-1,1]){thrust(d*10,23.0,4.3,5.7,4.25,"navy","ice");vents(d*10,10,5,3.2,1.55,7.25);insignia(22,6,4.95,d,"white")}
   panel([[-4,16],[4,16],[3,24],[-3,24]],6.6,.55,"navy","black",.04);
   band(0,17,0,23,.69,7.2,.16,"ice");
 }else if(kind===0&&!alt){
   // SCOUT: narrow arrow, forward-leaning forked aero vanes, jade sensor trim.
   pair([[6,-11],[11,-31],[17,-25],[23,-8],[19,11],[9,18]],1.05,2.9,"graphite","navy",.065);
   pair([[10,-28],[16,-22],[21,-8],[17,4],[12,2]],3.85,1.45,"jade","titanium",.07);
   pair([[12,-15],[17,-10],[19,-3],[15,1]],5.2,.60,"silver","navy",.06);
   pair([[8,1],[15,4],[17,16],[12,24],[6,19]],2.0,3.75,"titanium","graphite",.07);
   hullLoft([[-26,0,.2,.28],[-17,0,3.0,.75],[-8,0,5.5,1],[5,0,5.8,1],[19,0,4.6,.85],[24,0,.2,.3]],1.45,6.2,"silver");
   cockpit(0,-5,3.5,9.0,7.6,2.5,"navy");
   pairBand(11,-24,18,-7,.66,5.3,.10,"ice"); pairBand(12,3,15,15,.55,5.9,.10,"ice");
   for(const d of [-1,1]){thrust(d*10,20,3.5,5.0,4.1,"jade","ice");vents(d*13,8,4,3.2,1.45,5.9);insignia(12,-13,5.87,d,"white")}
 }else if(kind===0&&alt){
   // MANTA: broad angular wing with distinctly clipped outer edges and recessed center.
   pair([[5,-15],[21,-19],[34,-8],[33,0],[21,18],[8,15]],1.0,3.4,"navy","graphite",.06);
   pair([[10,-14],[22,-17],[32,-7],[24,4],[12,7]],4.05,1.75,"jade","graphite",.065);
   pair([[23,-14],[31,-7],[27,-2],[21,-6]],5.8,.55,"silver","graphite",.05);
   pair([[10,8],[23,5],[23,13],[14,21]],3.1,1.15,"titanium","graphite",.055);
   hullLoft([[-26,0,.3,.35],[-18,0,2.6,.83],[-9,0,6.0,1],[8,0,6.7,.9],[19,0,5,.74],[24,0,.2,.33]],1.4,6.5,"graphite");
   cockpit(0,-7,4.2,9.8,7.15,2.7,"jade");
   pairBand(11,-12,28,-7,.67,5.88,.10,"ice");pairBand(27,1,19,12,.73,4.95,.10,"ice");
   for(const d of [-1,1]){thrust(d*10,19,4.25,5.1,4.5,"navy","ice");vents(d*17,3,4,4.2,1.45,5.9);insignia(24,-7,6.3,d,"white")}
 }else if(kind===1&&!alt){
   // CORSAIR: heavy separated nacelles, deep bronze plating, black ceramic inserts.
   pair([[9,-10],[17,-25],[25,-26],[31,-16],[31,12],[23,23],[15,14]],1.0,4.0,"graphite","black",.06);
   pair([[17,-25],[25,-24],[29,-14],[28,10],[23,16],[16,10]],4.2,2.85,"copper","graphite",.06);
   pair([[20,-21],[25,-19],[27,-10],[25,-6],[20,-9]],6.9,1.0,"gold","graphite",.09);
   pair([[10,-3],[17,-9],[18,4],[11,12]],3.55,2.5,"titanium","graphite",.08);
   pair([[21,5],[28,3],[27,12],[23,19],[19,13]],6.5,1.05,"brass","navy",.08);
   hullLoft([[-28,0,.4,.39],[-21,0,5,.87],[-10,0,7.8,1],[6,0,8.7,1],[22,0,5.2,.82],[27,0,.5,.42]],1.5,8.0,"silver");
   cockpit(0,-8,4.15,10.1,9.1,3,"copper");
   pairBand(21,-16,23,-9,.69,8.05,.13,"amber");pairBand(23,7,24,13,.68,7.75,.12,"amber");
   for(const d of [-1,1]){thrust(d*23,20,5.1,5.7,4.65,"brass","amber");thrust(d*7.2,21,3.0,4.7,6.15,"navy","amber");vents(d*23,-1,5,4.3,1.6,7.32);insignia(20,-14,7.97,d,"white")}
 }else if(kind===1&&alt){
   // BASTION: compact H-shaped industrial armor and twin gold-edged pods.
   pair([[10,-9],[14,-22],[24,-26],[31,-20],[33,-4],[31,19],[25,25],[14,18]],.9,4.2,"navy","black",.055);
   pair([[15,-21],[26,-23],[30,-15],[30,14],[24,20],[15,11]],4.45,2.55,"brass","graphite",.06);
   pair([[17,-17],[27,-18],[29,-9],[23,-5],[17,-8]],6.75,1.35,"copper","graphite",.07);
   pair([[7,-3],[16,-1],[18,8],[7,15]],3.15,3.5,"silver","graphite",.065);
   pair([[21,4],[29,4],[27,14],[23,15],[19,9]],6.85,.85,"graphite","titanium",.06);
   hullLoft([[-27,0,.42,.38],[-18,0,5.1,.88],[-9,0,7,1],[9,0,7,1],[22,0,5.7,.8],[27,0,.25,.41]],1.4,9.05,"titanium");
   cockpit(0,-10,4.1,8.9,10,2.35,"brass");
   panel([[-4,7],[4,7],[5,14],[0,20],[-5,14]],9.4,1.8,"graphite","copper",.10);
   band(0,10,0,16,1.12,11.22,.2,"amber");
   for(const d of [-1,1]){thrust(d*24,19,5.2,6.25,4.95,"brass","amber");thrust(d*7,22,3.0,4.2,6.55,"titanium","amber");vents(d*23,-2,5,4.8,1.45,7.2);insignia(21,-15,8.15,d,"white")}
 }else if(kind===2&&!alt){
   // OVERSEER: elongated split crescent, rich purple metallic shoulders and cold light seams.
   pair([[7,-12],[20,-34],[29,-29],[35,-16],[34,3],[25,21],[14,9]],1.15,3.75,"navy","black",.07);
   pair([[15,-23],[23,-31],[31,-24],[34,-15],[29,-8],[23,-15]],4.1,2.7,"violet","graphite",.075);
   pair([[21,-10],[31,-8],[31,5],[23,15],[16,5]],4.35,3.25,"violet","graphite",.045);
   pair([[22,-22],[30,-17],[30,-13],[24,-16]],6.85,.72,"silver","graphite",.04);
   pair([[9,-5],[17,-7],[21,6],[13,14]],3.6,2.4,"titanium","navy",.07);
   hullLoft([[-31,0,.24,.36],[-19,0,4.4,.85],[-9,0,7,1],[6,0,8.7,1],[21,0,6,.87],[28,0,.25,.39]],1.65,9.4,"graphite");
   panel([[0,-29],[2.2,-17],[3.4,-9],[0,-3],[-3.4,-9],[-2.2,-17]],8.5,2.4,"violet","navy",.08);
   cockpit(0,-6,4.25,10,10.4,3.1,"navy");
   pairBand(20,-27,29,-17,.72,6.96,.16,"rose");pairBand(26,-6,29,1,.71,7.5,.15,"rose");
   for(const d of [-1,1]){thrust(d*9,23,4.4,5.8,6.15,"violet","rose");thrust(d*24,12,3.6,5.2,5.15,"navy","rose");vents(d*24,-1,5,3.9,1.5,7.75);insignia(23,-19,7.55,d,"white")}
 }else{
   // WRAITH: swept jagged forward fangs, almost black frame with magenta energy traces.
   pair([[9,-10],[17,-32],[25,-35],[31,-24],[29,-10],[35,2],[26,15],[16,19],[10,9]],1.05,4.4,"graphite","black",.055);
   pair([[15,-23],[24,-33],[29,-24],[26,-11],[21,-9]],5.2,2.25,"violet","navy",.065);
   pair([[20,-4],[31,0],[27,10],[18,13],[14,7]],5.05,2.1,"navy","graphite",.06);
   pair([[22,-27],[27,-23],[25,-18],[21,-19]],7.35,.8,"silver","violet",.06);
   pair([[10,-3],[17,-6],[21,4],[16,12],[11,10]],3.6,2.65,"titanium","graphite",.08);
   hullLoft([[-36,0,.25,.30],[-26,0,3.7,.86],[-16,0,5.8,1],[0,0,7.9,1],[19,0,6.6,.85],[28,0,.24,.42]],1.65,10.25,"navy");
   cockpit(0,-13,3.6,11.2,11,2.7,"violet");
   panel([[-3,4],[3,4],[5,15],[0,21],[-5,15]],9.8,.8,"violet","graphite",.08);
   band(0,8,0,16,.9,10.7,.35,"rose");
   pairBand(18,-26,25,-30,.68,7.7,.14,"rose");pairBand(25,-20,23,-12,.68,7.5,.14,"rose");
   for(const d of [-1,1]){thrust(d*10,22,4.15,5.8,6.4,"violet","rose");thrust(d*25,9,3.9,4.9,5.0,"navy","rose");vents(d*24,1,4,3.9,1.52,7.4);insignia(21,-25,8.2,d,"white")}
 }

 // Secondary structure is integrated beneath the sweeping shell rather than floating
 // separate wings. Each class owns a distinct dorsal equipment/armour layout.
 if(isPlayer){
   pair([[4,-4],[11,-2],[17,4],[13,10],[6,12]],2.0,3.4,"titanium","navy",.10);
   pair([[3,4],[6,6],[8,15],[5,20],[3,15]],7.55,1.17,"navy","graphite",.10);
   pairBand(5,9,6.5,15,.62,8.92,.12,"ice");
   panel([[-4,5],[4,5],[3,10],[2,13],[-2,13],[-3,10]],8.1,.72,"silver","navy",.11);
   panel([[-3,13],[3,13],[2.4,17],[-2.4,17]],7.9,.8,"graphite","titanium",.12);
   pairBand(4,-27,4.8,-18,.56,6.7,.13,"navy");
 }else if(kind===0&&!alt){
   pair([[4,-6],[13,-3],[15,6],[9,11],[5,9]],2.2,3.1,"navy","graphite",.07);
   pair([[3,5],[6,6],[7,13],[5,18],[3,15]],6.3,1.35,"jade","navy",.09);
   panel([[-3,8],[3,8],[3,13],[0,18],[-3,13]],7.0,.9,"graphite","titanium",.06);
   band(0,10,0,14,.65,8.05,.16,"ice");
 }else if(kind===0&&alt){
   pair([[4,-15],[15,-10],[18,0],[13,12],[5,14]],1.85,3.3,"graphite","navy",.08);
   pair([[4,-9],[7,-5],[7,7],[4,10]],6.6,1.05,"silver","navy",.085);
   panel([[-4,7],[4,7],[4,12],[0,20],[-4,12]],7.3,1.0,"jade","graphite",.08);
   pairBand(3,9,2,15,.60,8.48,.13,"ice");
 }else if(kind===1&&!alt){
   pair([[6,-13],[12,-10],[21,-3],[19,10],[8,16]],2.1,4.6,"graphite","black",.08);
   pair([[5,0],[10,1],[13,12],[10,18],[5,15]],8.3,1.45,"copper","navy",.08);
   panel([[-4,5],[4,5],[5,11],[2,17],[-2,17],[-5,11]],9.3,1.2,"navy","graphite",.07);
   pairBand(6,6,8,13,.78,9.9,.17,"amber");
   band(0,8,0,13,.60,10.7,.16,"amber");
 }else if(kind===1&&alt){
   pair([[5,-12],[13,-8],[22,-1],[20,12],[7,16]],2.15,4.5,"graphite","navy",.10);
   pair([[4,-4],[8,0],[12,11],[8,19],[4,16]],9.0,1.45,"silver","graphite");
   pairBand(7,4,9,12,.72,10.6,.16,"amber");
   pair([[13,-12],[22,-10],[20,-4],[14,-5]],6.7,.85,"silver","graphite");
 }else if(kind===2&&!alt){
   pair([[6,-17],[18,-12],[27,-1],[21,16],[9,20]],1.95,4.6,"graphite","navy",.085);
   pair([[5,-4],[10,-2],[13,10],[9,20],[5,16]],9.25,1.42,"violet","navy",.10);
   panel([[-4,5],[4,5],[4,10],[0,18],[-4,10]],10.2,1.25,"navy","graphite",.08);
   pairBand(6,4,9,12,.72,10.9,.16,"rose");
   band(0,8,0,14,.85,11.65,.17,"rose");
 }else{
   pair([[5,-18],[15,-11],[28,-2],[22,18],[8,21]],1.8,4.8,"navy","black",.065);
   pair([[4,-4],[9,-1],[12,11],[8,20],[4,16]],9.65,1.2,"silver","graphite",.095);
   pairBand(6,6,9,14,.75,11.05,.14,"rose");
   pair([[12,2],[23,3],[25,7],[18,11],[12,9]],5.45,1.65,"violet","graphite",.07);
 }
 // Sculpted volume: spline-lofted shoulder nacelles and swept intake forms.
 // Each surface intersects the structural wing instead of hovering above it.
 function ribShell(points,z,h,top){loftPair(points,z,h,top,"graphite")}
 function shoulderTrim(x,y,z,w,dy,mat){for(const d of [-1,1]){band(d*x,y,d*(x+w),y+dy,.48,z,.12,mat)}}
 if(isPlayer){
   ribShell([[-15,7.7,.16,.4],[-8,10.5,2.2,.84],[-1,13.7,3.25,1],[7,15.4,2.8,.82],[14,12.4,.19,.45]],3.0,3.9,"titanium");
   shoulderTrim(11,1,6.9,1.9,5.3,"ice");
 } else if(kind===0&&!alt){
   ribShell([[-25,12.4,.15,.4],[-18,14.5,2.4,.85],[-8,16.2,3.3,1],[2,15.7,2.1,.85],[10,13,.18,.4]],3.55,3.25,"jade");
 } else if(kind===0&&alt){
   ribShell([[-14,11,.12,.35],[-10,17,2.5,.75],[-2,22,4.6,1],[6,18,3.6,.83],[13,12,.14,.35]],3.4,3.5,"jade");
 } else if(kind===1&&!alt){
   ribShell([[-20,21,.2,.4],[-15,23,3.3,.85],[-5,23.8,4.8,1],[7,23,4.5,.83],[15,23,.3,.45]],4.25,4.55,"copper");
 } else if(kind===1&&alt){
   ribShell([[-19,23,.2,.38],[-13,24,3.7,.84],[-2,25,4.55,1],[9,25,3.6,.84],[16,23,.22,.44]],4.3,4.45,"brass");
 } else if(kind===2&&!alt){
   ribShell([[-27,24,.15,.4],[-20,26,3.1,.85],[-7,25,4.85,1],[5,23,3.6,.82],[14,19,.18,.39]],4.35,4.8,"violet");
 } else {
   ribShell([[-30,23,.12,.4],[-21,24,2.9,.85],[-11,25,3.6,1],[2,22,3.8,.86],[10,20,.18,.38]],4.5,4.5,"navy");
 }
 // Third skin: sharply laminated panels, recessed vents and matching edge lamps.
 // Plate locations follow the established class silhouettes.
 function tiles(x,y,z,count,w,dy,mat){for(const d of [-1,1])for(let j=0;j<count;j++){let xx=d*(x+j*.47),yy=y+j*dy;panel([[xx-d*w*.55,yy-1.1],[xx+d*w*.48,yy-1.5],[xx+d*w*.57,yy+.9],[xx-d*w*.48,yy+1.35]],z,.34,mat,"graphite",.13)}}
 function edgeRail(x,y,z,dx,dy,mat){pairBand(x,y,x+dx,y+dy,.90,z,.23,"graphite");pairBand(x,y,x+dx,y+dy,.40,z+.32,.13,mat)}
 if(isPlayer){
   tiles(15,-4,5.16,3,3.2,2.35,"ceramic");edgeRail(12,-8,5.03,13,8,"ice");edgeRail(27,7,4.85,3,3,"ice");
   pair([[6,4],[8,5],[10,12],[8,15],[6,13]],8.66,.6,"titanium","navy",.16);
   pairBand(6,7,8,12,.38,9.53,.1,"silver");
 } else if(kind===0&&!alt){
   tiles(12,-15,5.52,3,2.4,2.65,"titanium");edgeRail(11,-22,5.60,6,11,"ice");
   pair([[5,4],[8,6],[9,12],[6,16]],7.3,.61,"silver","jade",.13);
 } else if(kind===0&&alt){
   tiles(20,-9,6.04,3,3.4,2.7,"silver");edgeRail(16,-12,6.15,12,5,"ice");
   pair([[9,6],[13,4],[15,9],[11,13]],5.15,.7,"graphite","navy",.11);
 } else if(kind===1&&!alt){
   tiles(20,-3,7.36,3,3.8,2.8,"brass");edgeRail(19,-19,8.17,6,8,"amber");edgeRail(23,7,8.2,1,7,"amber");
   pair([[8,4],[12,6],[13,11],[10,15]],9.74,.75,"graphite","copper",.12);
 } else if(kind===1&&alt){
   tiles(20,1,7.65,4,3.6,2.58,"copper");edgeRail(21,-16,8.38,6,7,"amber");
   pair([[13,-8],[17,-8],[20,-3],[16,0]],7.6,.75,"brass","graphite",.13);
 } else if(kind===2&&!alt){
   tiles(24,-4,8.12,3,3.6,2.65,"violet");edgeRail(22,-25,7.8,8,8,"rose");
   pair([[12,-2],[15,-4],[19,3],[16,7],[12,5]],7.2,1.25,"navy","graphite",.10);
 } else {
   tiles(20,0,7.8,3,3.4,2.6,"titanium");edgeRail(21,-28,8.45,5,7,"rose");
   pair([[12,3],[17,3],[20,7],[15,9]],7.46,.75,"violet","navy",.12);
 }
 // Class-specific faceted badge and sensor housings. Small inset plates remain in the original outline.
 function crest(x,y,z,rx,ry,col){panel([[x,y-ry],[x+rx,y-.22*ry],[x+rx*.6,y+ry*.75],[x,y+ry],[x-rx*.6,y+ry*.75],[x-rx,y-.22*ry]],z,.42,"navy","graphite",.10);band(x,y-ry*.52,x,y+ry*.49,.58,z+.58,.10,col)}
 if(isPlayer){crest(0,9.1,8.35,2.7,3.3,"ice");pairBand(8,3,10,9,.52,8.05,.12,"silver")}
 else if(kind===0&&!alt){crest(0,12,8.03,2.5,3.2,"ice")}
 else if(kind===0&&alt){crest(0,12,8.45,2.8,3.2,"ice")}
 else if(kind===1&&!alt){crest(0,10.5,10.71,2.8,3.4,"amber")}
 else if(kind===1&&alt){crest(0,15,11.10,3.0,3.2,"amber")}
 else if(kind===2&&!alt){crest(0,12.3,11.7,3,3.4,"rose")}
 else {crest(0,13,10.84,3.2,3.5,"rose")}
 if(isPlayer){const u=profile(levels);
   if(u.damage){pair([[4,-25],[5.5,-22],[7,-12],[5,-8]],6.9,1.5+u.damage*.24,"titanium","graphite");pairBand(5,-21,6,-13,1.05,9.15,.25,u.damage>=3?"rose":u.damage>=2?"amber":"ice");dome(0,6,2.9,4.0,8.4,1.45,u.damage>=3?"rose":u.damage>=2?"amber":"ice","navy")}
   if(u.fire){for(const d of [-1,1]){panel([[d*12,-1],[d*18,4],[d*20,7],[d*14,9]],5.4,1.15,"copper","graphite");for(let j=0;j<u.fire;j++)band(d*(13+j*1.6),3+j,d*(15+j*1.6),5+j,1,6.6,.26,"amber")}}
   if(u.speed){pair([[15,10],[21,10],[25,22],[20,27],[16,20]],2.7,2.9,"navy","titanium");for(const d of [-1,1])thrust(d*20,22,3.1+u.speed*.21,4.5,5.2,"silver","ice")}
   if(u.spread){pair([[10,-15],[14,-12],[17,-3],[13,2]],4.0,2.25,"titanium","navy");pairBand(12,-11,15,-5,1.1,6.6,.38,"ice");if(u.spread>1){pair([[22,-1],[26,2],[27,10],[23,12]],4.4,2.0,"ceramic","navy");pairBand(24,2,25,8,.9,6.7,.35,"ice")}}
   if(u.shield){for(const d of [-1,1]){dome(d*13,2,2.8,3.9,6.0,1.75,"violet","navy");band(d*13,-.5,d*13,3,.92,7.9,.3,"rose");if(u.shield>=2)band(d*26,10,d*27,14,1.2,5.2,.27,"rose")}}
   if(u.hull){pair([[5,-3],[9,0],[11,13],[7,17],[5,10]],7.0,1.3+u.hull*.45,"ceramic","titanium");for(const d of [-1,1])for(let j=0;j<u.hull;j++)band(d*(7+j*1.05),11-j,d*(7+j*1.05),13-j,.64,9.7,.21,"gold")}
 }
 return tris;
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
     if(m.emissive){const core=clamp(pz*.87+.13),hot=Math.pow(core,3)*.46;data[j]=m.rgb[0]*(.76+.24*core)+(255-m.rgb[0])*hot;data[j+1]=m.rgb[1]*(.76+.24*core)+(255-m.rgb[1])*hot;data[j+2]=m.rgb[2]*(.76+.24*core)+(255-m.rgb[2])*hot;data[j+3]=255;continue}
     const paint=livery(sx,sy,sz,m,type),rgb=paint?m.rgb.map((v,k)=>mix(v,paint.rgb[k],paint.strength)):m.rgb;const finish=hullFinish(sx,sy,sz,m,type,Math.min(2,Math.max(0,Number(view.wear)||0))),metal=m.metal||0,glass=m===materials.darkglass,roughness=glass?.17:(m===materials.graphite||m===materials.black)?.70:m===materials.ceramic?.52:.32+(1-metal)*.28;
     // Three continuous studio reflection lobes, evaluated in camera-space.
     const rx=2*pz*px,ry=2*pz*py,rz=2*pz*pz-1,sky=clamp(.55-.32*ry+.25*rz),key=clamp(-.48*px-.48*py+.73*pz),fill=clamp(.64*px-.35*py+.34*pz),rim=clamp(.36*px+.72*py+.25*pz);
     const d1=(rx+.42)*(rx+.42)*.70+(ry+.36)*(ry+.36)*2.8+(rz-.83)*(rz-.83)*.80,d2=(rx-.70)*(rx-.70)*1.7+(ry-.15)*(ry-.15)*.37+(rz-.65)*(rz-.65)*.65,d3=(ry-.76)*(ry-.76)*5+(rz-.45)*(rz-.45)*.55;
     const spread=.12+roughness*roughness*1.62,softbox=Math.exp(-d1/spread),strip=Math.exp(-d2/(spread*.66)),kick=Math.exp(-d3/spread)*clamp((rx+.9)*.7);const rimBar=Math.exp(-((ry+.55)*(ry+.55)*7+(rz-.42)*(rz-.42)*1.8)/(spread*.50))*clamp((rx+.75)*.8);
     const f0=glass?.055:.035+metal*.26,fresnel=f0+(1-f0)*Math.pow(1-clamp(pz),5),reflect=(.36+metal*.55)*fresnel,ambient=.10+.75*key+.14*fill+.22*rim+.10*sky;
     const coat=glass?70:24,brush=Math.sin(sx*1.8+sy*17)*.65,materialTone=ambient*finish.tone,gloss=softbox*(metal*115+coat)+strip*(metal*76+coat*.5)+rimBar*(metal*44+coat*.3),edgeGlow=(sky*34+kick*66)*reflect;
     if(glass){const k=type==="player"?-1:parseInt(type,10),edge=clamp((1-pz)*1.3),tint=.47+.40*key+.24*pz,reflection=softbox*63+strip*29+rimBar*22+fresnel*28;
     const glassTint=k===1?[65,48,29]:k===2?[43,26,97]:k===0?[14,76,91]:[14,72,120];
     const glint=clamp(1-Math.abs(sx+1.35+sy*.08)/.48)*clamp(1-Math.abs(sy+9.8)/10)*22;
     const instrument=clamp(1-Math.abs(sx-1.35)/.64)*clamp(1-Math.abs(sy+2)/3.2)*17,arc=clamp(1-Math.abs(sy+12.5+sx*sx*.20)/.42)*clamp(1-Math.abs(sx)/4.4)*13;
     data[j]=glassTint[0]*tint+reflection*.73+edge*8+glint*.62+arc*.22;data[j+1]=glassTint[1]*tint+reflection*.92+edge*15+instrument+glint*.94+arc*.74;data[j+2]=glassTint[2]*tint+reflection*1.20+edge*23+instrument*1.50+glint*1.14+arc*1.1;}else{data[j]=rgb[0]*materialTone+gloss*.94+edgeGlow*.77+finish.add+brush;data[j+1]=rgb[1]*materialTone+gloss*.98+edgeGlow*.93+finish.add+brush;data[j+2]=rgb[2]*materialTone+gloss*1.13+edgeGlow*1.38+finish.add+brush;}data[j+3]=255;
   }
 }
 // Local two-scale depth relief, contact shadows, and small polished rim highlights.
 const radius=Math.max(1,Math.round(scale*.42)),wide=Math.max(radius+1,Math.round(scale*.92)),offsets=[-radius,radius,-radius*size,radius*size,-wide,wide,-wide*size,wide*size],soft=v=>v>222?222+33*(1-Math.exp(-(v-222)/33)):v;
 for(let y=wide;y<size-wide;y++)for(let x=wide;x<size-wide;x++){const i=y*size+x,j=i*4;if(!data[j+3]||emission[i])continue;const z=depth[i];let occlusion=0,edgeLight=0,edgeCount=0;
 for(let k=0;k<offsets.length;k++){const other=depth[i+offsets[k]],weight=k<4?1:.34;if(other>-1e8){occlusion+=weight*clamp((other-z-.18)/2.2);edgeLight+=weight*clamp((z-other-.27)/1.9)}else if(k<4){edgeCount++;edgeLight+=.55}}
 const shadow=1-.22*Math.min(2.9,occlusion),highlight=Math.min(36,edgeLight*10.5),silhouette=1-edgeCount*.027;
 for(let c=0;c<3;c++)data[j+c]=soft((data[j+c]*shadow+highlight*(c===2?1:.85))*silhouette)
 }
 // Low-radius interior ion bounce: lighting only, never expands gameplay sprite alpha.
  const rr=Math.max(1,Math.round(scale*.35));for(let y=rr;y<size-rr;y++)for(let x=rr;x<size-rr;x++){const i=y*size+x,j=i*4;if(!data[j+3]||emission[i])continue;let r=0,g=0,b=0,n=0;for(const o of [-rr,rr,-rr*size,rr*size,-1,1,-size,size]){const k=i+o;if(emission[k]){r+=data[k*4];g+=data[k*4+1];b+=data[k*4+2];n++}}if(n){const k=.067*Math.min(n,3);data[j]+=r/n*k;data[j+1]+=g/n*k;data[j+2]+=b/n*k}}
  return data;
}
function renderAA(type,size=256,bank=0,levels={},view={}){const hi=renderShip(type,size*2,bank,levels,view),out=new Uint8ClampedArray(size*size*4),stride=size*2*4;for(let y=0;y<size;y++)for(let x=0;x<size;x++){let i=y*2*stride+x*8,offs=[i,i+4,i+stride,i+stride+4],a=0,r=0,g=0,b=0;for(const j of offs){const w=hi[j+3]/255;a+=w;r+=hi[j]*w;g+=hi[j+1]*w;b+=hi[j+2]*w}const v=(y*size+x)*4;if(a>0){out[v]=r/a;out[v+1]=g/a;out[v+2]=b/a;out[v+3]=a*255/4}}// Alpha-aware restrained detail recovery: preserve soft edges and never sharpen transparent margins.
 const raw=out.slice();for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){const j=(y*size+x)*4,neighbors=[j-4,j+4,j-size*4,j+size*4];if(raw[j+3]<250||neighbors.some(n=>raw[n+3]<245))continue;for(let c=0;c<3;c++){let avg=0;for(const n of neighbors)avg+=raw[n+c];avg*=.25;out[j+c]=raw[j+c]+clamp((raw[j+c]-avg)*.23,-9,9)}}return out}
function spriteCanvas(doc,type,bank=0,levels={},wear=0){const s=256,cv=doc.createElement("canvas");cv.width=cv.height=s;const ctx=cv.getContext("2d"),im=ctx.createImageData(s,s);im.data.set(renderAA(type,s,bank,levels,{wear}));ctx.putImageData(im,0,0);return cv}
const api={renderShip,renderAA,spriteCanvas,model,profile};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.GalaxyShips=api;
})(typeof globalThis!=="undefined"?globalThis:this);

