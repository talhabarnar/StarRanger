/* Original top-down spacecraft meshes and cached software rasterizer. */
(function(root){
"use strict";
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t;
const materials={
 silver:{rgb:[164,184,201],metal:.82}, titanium:{rgb:[98,122,146],metal:.78}, graphite:{rgb:[44,57,78],metal:.45},
 copper:{rgb:[180,100,56],metal:.70}, gold:{rgb:[219,158,70],metal:.83}, cyan:{rgb:[57,171,188],metal:.54},
 violet:{rgb:[149,89,174],metal:.64}, ice:{rgb:[149,242,255],emissive:true}, amber:{rgb:[255,182,81],emissive:true},
 rose:{rgb:[255,106,189],emissive:true}, navy:{rgb:[25,65,96],metal:.92}, white:{rgb:[230,243,250],emissive:true}
};
function model(type){
 const tris=[];
 const tri=(a,b,c,m)=>tris.push({a,b,c,m:materials[m]});
 function bevel(p,z,h,m,edge="graphite",inset=.15){let cx=p.reduce((a,v)=>a+v[0],0)/p.length,cy=p.reduce((a,v)=>a+v[1],0)/p.length;let lower=p.map(([x,y])=>[x,y,z]),top=p.map(([x,y])=>[mix(x,cx,inset),mix(y,cy,inset),z+h]);for(let i=0;i<p.length;i++){let k=(i+1)%p.length;tri(lower[i],lower[k],top[k],edge);tri(lower[i],top[k],top[i],edge);tri([cx,cy,z+h+.32],top[i],top[k],m)}}
 function sides(p,z,h,m,e,inset){for(let s of [-1,1])bevel(p.map(([x,y])=>[s*x,y]),z,h,m,e,inset)}
 function rect(x,y,w,h,z,d,m,e=m){bevel([[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]],z,d,m,e,.16)}
 const isPlayer=type==="player", kind=isPlayer?-1:Number(type);
 const light=isPlayer||kind===0?"ice":kind===1?"amber":"rose";
 const accent=isPlayer?"cyan":kind===0?"cyan":kind===1?"copper":"violet";
 if(isPlayer){
  sides([[4,-11],[10,-8],[29,11],[28,19],[20,23],[9,11]],1,3,"titanium","graphite",.12);
  sides([[8,-6],[12,-2],[25,11],[22,15],[12,8]],4,1.4,"silver","titanium",.07);
  sides([[14,10],[23,14],[22,21],[16,19]],4.8,1.5,accent,"graphite",.10);
  sides([[6,6],[11,8],[12,20],[6,25]],1.1,5,"graphite","titanium",.12);
  sides([[5,12],[10,12],[10,22],[5,24]],6,1.6,"silver","graphite",.12);
  sides([[5.4,21],[9.5,21],[9.5,25],[5.4,25]],7.2,.7,light,accent,.08);
  bevel([[0,-30],[7,-12],[8,10],[0,23],[-8,10],[-7,-12]],2,6,"silver","titanium",.10);
  bevel([[0,-23],[5,-9],[5,6],[0,14],[-5,6],[-5,-9]],8,1.4,"navy","graphite",.08);
  bevel([[0,-15],[3.8,-7],[3,2],[0,7],[-3,2],[-3.8,-7]],10,2.2,"cyan","navy",.10);
  bevel([[0,-13],[1.7,-6],[0,0],[-1.7,-6]],12,.35,"ice","cyan",.07);
  sides([[9,-9],[13,-5],[26,8],[25,11],[11,1]],5,1.1,"navy","titanium",.07);
  sides([[12,1],[22,8],[20,10],[13,6]],6.2,.65,"silver","graphite",.10);
  sides([[14,16],[17,17],[19,21],[16,23]],5.1,.85,"gold","graphite",.10);
  for(let s of [-1,1]){
    rect(s*21,13,3.2,5,6.0,.3,light);
    for(let j=0;j<3;j++)rect(s*(13+j*2),6+j*1.7,1.05,3.3,6.1,.18,"graphite");
    rect(s*6,15,1.2,4,8.3,.2,"gold");
  }
 }else if(kind===0){
  sides([[4,-7],[11,-16],[19,-11],[17,4],[11,14],[6,8]],1,3,"titanium","graphite",.13);
  sides([[9,-8],[16,-10],[15,0],[10,4]],4.1,1.9,accent,"graphite",.09);
  sides([[12,2],[17,3],[14,9],[9,11]],4.5,.9,"silver","titanium",.12);
  bevel([[0,-20],[7,-8],[6,9],[0,18],[-6,9],[-7,-8]],2,5,"titanium","graphite",.14);
  bevel([[0,-11],[4,-4],[3,6],[0,10],[-3,6],[-4,-4]],7.3,2.6,"cyan","navy",.10);
  sides([[11,-16],[17,-12],[16,-8],[11,-10]],4.4,.75,"navy","graphite",.10);
  sides([[10,7],[14,4],[12,12],[9,14]],5.1,.6,"ice","cyan",.12);
  rect(0,-3,3.7,3.4,9.8,.25,light);
  for(let s of [-1,1]){rect(s*13,-4,2.3,4.6,6.2,.25,light);rect(s*10,6,1.2,3.0,6.2,.22,"graphite")}
 }else if(kind===1){
  sides([[5,-8],[14,-19],[23,-19],[26,-9],[24,12],[15,18],[8,9]],1,4,"copper","graphite",.10);
  sides([[10,-8],[15,-15],[22,-14],[23,-9],[17,-3],[11,0]],5.3,1.5,"gold","copper",.12);
  sides([[12,1],[23,0],[22,10],[15,14]],5.5,2,"titanium","graphite",.13);
  sides([[16,4],[21,4],[20,9],[16,10]],8,.7,"copper","graphite",.12);
  bevel([[0,-21],[8,-12],[10,7],[0,23],[-10,7],[-8,-12]],2,6,"silver","graphite",.12);
  bevel([[0,-15],[5,-8],[6,5],[0,14],[-6,5],[-5,-8]],8.1,1.8,"copper","navy",.10);
  bevel([[0,-7],[4,-3],[3,4],[-3,4],[-4,-3]],10.2,1.0,"gold","copper",.1);
  sides([[23,-17],[26,-9],[24,0],[21,-6]],4.3,1.1,"graphite","copper",.07);
  sides([[12,8],[15,11],[15,17],[10,14]],6.2,1.2,"gold","copper",.10);
  rect(0,0,4,4,11.4,.3,light);
  for(let s of [-1,1]){rect(s*19,5,1.8,5.2,8.9,.3,light);for(let j=0;j<3;j++)rect(s*(12+j*2),-10+j,1.0,3.2,7.1,.18,"graphite")}
 }else{
  sides([[6,-8],[10,-22],[19,-25],[25,-18],[26,-4],[23,9],[14,20],[7,15]],1.2,4.1,"titanium","graphite",.11);
  sides([[12,-17],[20,-21],[23,-16],[23,-7],[17,-3],[12,-7]],5.6,2.2,"violet","graphite",.12);
  sides([[12,1],[22,-2],[22,8],[15,15],[11,9]],5.8,2.5,"silver","graphite",.14);
  sides([[10,-5],[14,-2],[14,6],[10,10]],7.0,1.2,"graphite","titanium",.11);
  bevel([[0,-23],[8,-13],[11,5],[7,17],[0,24],[-7,17],[-11,5],[-8,-13]],2.2,7,"graphite","titanium",.10);
  bevel([[0,-18],[6,-9],[7,7],[0,17],[-7,7],[-6,-9]],9.2,2.1,"violet","navy",.13);
  bevel([[0,-9],[4,-4],[5,4],[0,11],[-5,4],[-4,-4]],11.5,2,"navy","violet",.12);
  bevel([[0,-5],[3,-1],[3,4],[0,7],[-3,4],[-3,-1]],13.6,.8,light,"violet",.08);
  sides([[19,-24],[25,-18],[24,-12],[21,-18]],5.6,1.2,"gold","graphite",.10);
  sides([[12,10],[17,12],[15,19],[9,17]],7.9,.8,"violet","navy",.09);
  for(let s of [-1,1]){rect(s*19,-13,3,5,8.1,.8,light);rect(s*17,7,4.2,1.5,8.6,.25,light);for(let j=0;j<3;j++)rect(s*(13+j*2),1+j,1.0,3.3,8.6,.22,"graphite")}
 }
 return tris;
}
function renderShip(type,size=320,bank=0){
 const a=clamp(bank,-30,30)*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a);const turn=([x,y,z])=>[x*cs+(z-6)*sn,y,-x*sn+(z-6)*cs+6];const tris=model(type).map(t=>({a:turn(t.a),b:turn(t.b),c:turn(t.c),m:t.m})),data=new Uint8ClampedArray(size*size*4),depth=new Float32Array(size*size);depth.fill(-1e9);
 const scale=size/80,center=size/2;
 const edge=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
 for(let t of tris){
   const a=t.a,b=t.b,c=t.c,m=t.m;
   const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
   let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
   if(nz<0){nx=-nx;ny=-ny;nz=-nz}const norm=Math.hypot(nx,ny,nz)||1;nx/=norm;ny/=norm;nz/=norm;
   const key=clamp(nx*-.45+ny*-.47+nz*.76),rim=clamp(nx*.7+ny*.35+nz*.3),spec=Math.pow(clamp(nx*-.25+ny*-.26+nz*.93),18)*m.metal||0;
   const shade=.28+.67*key+.17*rim, pa=[a[0]*scale+center,a[1]*scale+center],pb=[b[0]*scale+center,b[1]*scale+center],pc=[c[0]*scale+center,c[1]*scale+center],area=edge(pa,pb,pc[0],pc[1]);if(Math.abs(area)<.000001)continue;
   let x0=Math.max(0,Math.floor(Math.min(pa[0],pb[0],pc[0]))),x1=Math.min(size-1,Math.ceil(Math.max(pa[0],pb[0],pc[0]))),y0=Math.max(0,Math.floor(Math.min(pa[1],pb[1],pc[1]))),y1=Math.min(size-1,Math.ceil(Math.max(pa[1],pb[1],pc[1])));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const wa=edge(pb,pc,x+.5,y+.5)/area,wb=edge(pc,pa,x+.5,y+.5)/area,wc=1-wa-wb;if(wa<0||wb<0||wc<0)continue;let z=wa*a[2]+wb*b[2]+wc*c[2],i=y*size+x;if(z<=depth[i])continue;depth[i]=z;let j=i*4;
     let grain=((((Math.imul(x,73856093)^Math.imul(y,19349663))>>>0)%23)/23-.5)*5,brushed=Math.sin((x*.35+y*1.7))*1.7;
     let tone=m.emissive?1:shade;
     data[j]=m.rgb[0]*tone+spec*83+grain+brushed;data[j+1]=m.rgb[1]*tone+spec*92+grain+brushed;data[j+2]=m.rgb[2]*tone+spec*105+grain+brushed;data[j+3]=255;
   }
 }
 return data;
}
function spriteCanvas(doc,type,bank=0){const s=320,cv=doc.createElement("canvas");cv.width=cv.height=s;const ctx=cv.getContext("2d"),im=ctx.createImageData(s,s);im.data.set(renderShip(type,s,bank));ctx.putImageData(im,0,0);return cv}
const api={renderShip,spriteCanvas,model};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.GalaxyShips=api;
})(typeof globalThis!=="undefined"?globalThis:this);

