/* StarRanger V30: real-time WebGL2 scenic renderer. Original shader art. */
(function(root){"use strict";
const IDS=["blackhole","lava","fog","ice","storm","crystal","ocean","desert"];
const VERT_SKY="#version 300 es\nlayout(location=0) in vec2 a;out vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0.,1.);}";
const COMMON="#version 300 es\nprecision highp float;precision highp int;\n"+
"uniform float time;uniform int theme;uniform vec2 resolution;"+
"float sat(float a){return clamp(a,0.,1.);}float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}"+
"float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}"+
"float fb(vec2 p){float t=0.,a=.5;mat2 m=mat2(1.65,1.12,-1.12,1.65);for(int i=0;i<5;i++){t+=a*n(p);p=m*p+vec2(3.7,1.9);a*=.5;}return t;}"+
"vec3 heat(float e){return mix(mix(vec3(.14,.012,.002),vec3(1.0,.18,.012),sat(e*2.)),vec3(1.9,1.16,.44),sat((e-.50)*1.7));}"+
"vec3 tone(vec3 c){c=max(c,0.);return pow(c/(1.+c*.60),vec3(.82));}"+
"vec3 fogColor(int k){if(k==1)return vec3(.24,.070,.040);if(k==2)return vec3(.32,.42,.48);if(k==3)return vec3(.20,.34,.48);if(k==4)return vec3(.13,.18,.30);if(k==5)return vec3(.22,.10,.37);if(k==6)return vec3(.065,.23,.30);return vec3(.38,.21,.089);}";
const FRAG_SKY=COMMON+
"in vec2 uv;out vec4 frag;"+
"vec3 blackHole(vec2 p){vec2 q=(p-vec2(.50,.67));q.x*=resolution.x/resolution.y;q*=5.2;float r=length(q),a=atan(q.y,q.x);"+
"float g=fb(p*5.+vec2(time*.004,0.));float neb=pow(sat((g-.24)*1.6),2.)*exp(-pow((p.y-p.x*.43-.30)*3.,2.));vec3 bg=vec3(.009,.007,.020)+neb*vec3(.16,.049,.23);"+
"float star=hash(floor(p*resolution*.66));float sx=step(.9988,star)*(.25+.44*hash(floor(p*resolution*.66)+17.));bg+=vec3(sx*.68,sx*.79,sx)*(1.-step(r,1.04));"+
"vec2 v=mat2(.982,-.19,.19,.982)*q;float rr=length(vec2(v.x,v.y/.23));float th=atan(v.y/.23,v.x);"+
"float adv=th+.022*time;float t=fb(vec2(rr*10.4,adv*5.1)+vec2(time*.015,0));float f=fb(vec2(rr*27.0,adv*9.0)+vec2(0,time*.018));"+
"float wav=.5+.5*sin(rr*35.+t*10.+4.*th);float fil=.5+.5*sin(rr*71.+f*9.+6.*th);"+
"float acc=(1.-exp(-max(rr-1.02,0.)*9.))*exp(-max(rr-1.1,0.)*.68)*(1.-smoothstep(3.1,3.6,rr));"+
"float boost=.44+.74*pow(.5+.5*cos(th+.3),2.);float en=acc*boost*(.12+.40*pow(wav,2.)+.30*pow(fil,4.)+.43*t);"+
"float arc=exp(-pow((r-(1.095+.025*sin(a*3.)))/(.035+.12*max(0.,sin(a))),2.));float af=.30+.70*fb(vec2(r*32.,a*9.+time*.016));"+
"float photon=exp(-pow((r-1.026)/.009,2.));float ring=arc*af*(.22+.78*max(0.,sin(a)))+photon*.72;"+
"float glow=exp(-pow((r-1.10)/.24,2.))*.13;float outside=smoothstep(1.005,1.022,r),front=1.-smoothstep(-.06,.06,v.y);bg*=outside;"+
"float e=en*max(outside,front)+(ring+glow)*outside;return bg+heat(e)*e*1.48+vec3(1.,.48,.12)*glow*.35;}"+
"void main(){vec2 p=uv;vec3 color;if(theme==0){color=blackHole(p);}else{vec3 fog=fogColor(theme);float h=sat(p.y);"+
"vec3 top=fog*.24+vec3(.008,.009,.018);color=mix(fog*.96,top,pow(h,.78));"+
"vec2 cloudP=vec2(p.x*5.,p.y*3.3)+vec2(time*.016,0.);float w=fb(cloudP);float c=fb(cloudP*2.+vec2(w*2.,0.));"+
"float banks=smoothstep(.27,.73,w*.65+c*.35);float thick=smoothstep(.43,.78,w);"+
"float sun=length((p-vec2(.72,.69))*vec2(1.,1.15));float sunGlow=exp(-sun*8.);float disc=1.-smoothstep(.048,.050,sun);"+
"vec3 sunCol=theme==1?vec3(1.0,.43,.11):theme==5?vec3(.70,.30,1.):theme==7?vec3(1.,.69,.26):vec3(.60,.83,1.);"+
"float sunStrength=theme==2?.50:theme==4?.16:.86; color+=sunCol*(sunGlow*.43+disc*.42)*sunStrength;"+
"float silver=pow(sat(c*1.2-w*.55),2.);color=mix(color,fog*(.26+.92*c)+sunCol*(sunGlow*.24+silver*.14),banks*.72);color*=1.-thick*.28;"+
"if(theme==2){float ray=pow(.5+.5*sin((p.x-.72)*33.+p.y*9.+w*2.),8.);color+=vec3(.09,.13,.15)*ray*sunGlow*.7;}if(theme==3){float au=exp(-pow((p.y-.77-.052*sin(p.x*12.+time*.046))*13.,2.));float ribbon=fb(vec2(p.x*11.+time*.03,p.y*23.));color+=vec3(.04,.28,.20)*au*ribbon;}"+
"if(theme==4){float z=abs(p.x-.77-.042*sin(p.y*37.)-.018*sin(p.y*99.));float bolt=exp(-z*300.)*smoothstep(.44,.63,p.y)*(1.-smoothstep(.82,.88,p.y));color+=vec3(.23,.43,.97)*bolt*.88;}"+
"if(theme==6){color+=vec3(.015,.09,.13)*pow(sunGlow,1.5);}}"+
"float vig=1.-.18*length(p-.5);vec3 col=tone(color*vig);frag=vec4(col,1.);}";
const FRAG_POST="#version 300 es\nprecision highp float;in vec2 uv;out vec4 frag;uniform sampler2D scene;uniform vec2 px;float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}vec3 hot(vec2 p){vec3 c=texture(scene,p).rgb;return c*max(0.,lum(c)-.44);}void main(){vec3 c=texture(scene,uv).rgb;vec3 b=vec3(0.);for(int i=0;i<8;i++){float ang=float(i)*.785398;vec2 a=vec2(cos(ang),sin(ang))*px;b+=hot(uv+a*4.)*.65+hot(uv+a*12.)*.32+hot(uv+a*26.)*.18;}c+=b*.22;float v=1.-.12*pow(length((uv-.5)*1.5),2.);c=clamp((c-.035)*1.075+.035,0.,1.);frag=vec4(c*v,1.);}";
const VERT_TERRAIN="#version 300 es\nprecision highp float;precision highp int;in vec3 position;in vec3 normal;in vec2 material;uniform mat4 vp;uniform int theme;uniform float time;out vec3 P;out vec3 N;out vec2 M;void main(){P=position;N=normal;M=material;if(theme==6){float w=sin(position.z*1.9+position.x*.40+time*.8)*.13+sin(position.x*1.5-position.z*.7+time*.45)*.10;P.y+=w;N=normalize(vec3(-.12*cos(position.x*1.5-position.z*.7+time*.45),1.,-.24*cos(position.z*1.9+position.x*.4+time*.8)));}gl_Position=vp*vec4(P,1.);}";
const FRAG_TERRAIN=COMMON+
"in vec3 P;in vec3 N;in vec2 M;uniform vec3 eye;out vec4 frag;"+
"void main(){vec3 nm=normalize(N);float d=length(P-eye);vec2 p=P.xz;float tex=fb(p*1.55);float detail=fb(p*9.5);float rough=n(p*28.);"+
"float lit=max(dot(nm,normalize(vec3(.55,.81,-.34))),0.);float rim=pow(1.-max(dot(nm,normalize(eye-P)),0.),2.5);"+
"vec3 fog=fogColor(theme),base,em=vec3(0.);float wet=0.;"+
"if(theme==1){base=mix(vec3(.043,.030,.033),vec3(.27,.17,.14),tex*.71+detail*.29);float river=pow(sat(M.x),1.17);float cracks=exp(-abs(detail-.49)*45.)*exp(-M.y*.55)*.65;float hot=max(river,cracks);base=mix(base,vec3(.23,.048,.014),hot);em=heat(hot)*hot*(1.05+.35*sin(tex*14.+time*.68));em+=vec3(.12,.028,.004)*exp(-M.y*.76);wet=hot*.25;"+
"}else if(theme==2){base=mix(vec3(.037,.064,.079),vec3(.16,.23,.25),tex*.7+detail*.3);wet=.17;"+
"}else if(theme==3){float snow=smoothstep(.34,.69,tex+nm.y*.17+P.y*.035);base=mix(vec3(.035,.090,.17),vec3(.76,.90,1.),snow);base*=.67+.33*detail;wet=.32;"+
"}else if(theme==4){base=mix(vec3(.025,.043,.08),vec3(.13,.20,.29),tex);wet=.42;"+
"}else if(theme==5){float facet=smoothstep(.30,.73,detail);base=mix(vec3(.09,.025,.20),vec3(.27,.23,.46),facet);em=vec3(.17,.04,.43)*pow(tex,3.);wet=.6;"+
"}else if(theme==6){float wave=.5+.5*sin(P.z*4.0+P.x*.7+time*.72+tex*3.);float foam=pow(wave,14.)*detail;base=mix(vec3(.009,.065,.10),vec3(.052,.22,.28),tex);em=vec3(.06,.32,.38)*foam*.7;wet=.85;"+
"}else{base=mix(vec3(.19,.078,.027),vec3(.52,.33,.16),tex*.52+detail*.48);base*=.83+.14*sin(P.z*5.+P.x*.6+tex*3.);wet=.05;}"+
"vec3 light=vec3(1.,.88,.75);if(theme==2||theme==3||theme==4||theme==6)light=vec3(.70,.86,1.);"+
"float spec=pow(max(dot(reflect(-normalize(vec3(.55,.81,-.34)),nm),normalize(eye-P)),0.),19.)*wet;"+
"vec3 col=base*(.23+.83*lit)*light*(.80+.20*rough)+spec*light*.62+em;col+=fog*rim*.20;"+
"float density=theme==2?.105:theme==1?.033:theme==4?.087:theme==3?.043:theme==5?.047:theme==6?.043:.045;"+
"float f=1.-exp(-d*density);if(theme==2){float mist=fb(vec2(P.x*.43-time*.035,P.z*.18+time*.028));f=sat(f+.05+mist*.19);}"+
"col=mix(col,fog*(.75+.13*tex),f);frag=vec4(tone(col),1.);}";
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
function hx(a,b,seed){let v=Math.imul(a,374761393)+Math.imul(b,668265263)+Math.imul(seed,1013904223);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295}
function nz(x,y,s){let a=Math.floor(x),b=Math.floor(y),f=x-a,g=y-b;f=f*f*(3-2*f);g=g*g*(3-2*g);return (hx(a,b,s)*(1-f)+hx(a+1,b,s)*f)*(1-g)+(hx(a,b+1,s)*(1-f)+hx(a+1,b+1,s)*f)*g}
function fb(x,y,s){let n=0,a=.52;for(let i=0;i<5;i++){n+=nz(x,y,s+i*113)*a;let xx=x*1.65-y*1.12;y=x*1.12+y*1.65;x=xx;a*=.5;}return n;}
function field(id,x,z){
 let channel=1.7*Math.sin(z*.24+.3)+.62*Math.sin(z*.65),dist=Math.abs(x-channel);
 let r=fb(x*.21,z*.18,id*19+2),f=fb(x*.75,z*.62,id*31+56),rid=1-Math.abs(r*2-1),valley=1-Math.exp(-dist*dist*.13);
 let h=(.25+3.7*Math.pow(rid,2.65)+1.05*f)*valley;
 if(id===1){h+=2.1*Math.exp(-((x-8)**2/20+(z-17)**2/37))*(.4+r);h+=.28*f;}
 if(id===2){h*=1.35;h+=1.6*Math.exp(-((x+7)**2/14+(z-17)**2/26));}
 if(id===3){h=(.16+5.8*Math.pow(rid,3.3)+1.0*f)*valley;}
 if(id===4)h*=.8;
 if(id===5){let v=fb(x*.52,z*.51,735);h=(.1+5.7*Math.pow(clamp((v-.48)*2.7),2.1)+1.0*f)*(.6+.4*valley);}
 if(id===6)h=.10+.16*Math.sin(x*.52+z*.66)+.12*f;
 if(id===7)h=.4+1.60*(.5+.5*Math.sin(x*.71+z*.27+2.5*r))**1.8+1.55*Math.pow(rid,3)*valley;
 let river=id===1?Math.exp(-Math.pow(dist/(.43+.25*f),2)):0;
 return [h,river,dist];
}
function mesh(k,N=155){const a=new Float32Array(N*N*8),ix=new Uint16Array((N-1)*(N-1)*6);const h=new Float32Array(N*N),m=new Float32Array(N*N*2);for(let j=0;j<N;j++)for(let i=0;i<N;i++){let x=(i/(N-1)-.5)*39,z=j/(N-1)*52-1;const f=field(k,x,z),q=j*N+i;h[q]=f[0];m[q*2]=f[1];m[q*2+1]=f[2];}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){let q=j*N+i,x=(i/(N-1)-.5)*39,z=j/(N-1)*52-1,dx=(h[j*N+Math.min(N-1,i+1)]-h[j*N+Math.max(0,i-1)])/(78/(N-1)),dz=(h[Math.min(N-1,j+1)*N+i]-h[Math.max(0,j-1)*N+i])/(104/(N-1)),v=Math.hypot(dx,1,dz);a.set([x,h[q],z,-dx/v,1/v,-dz/v,m[q*2],m[q*2+1]],q*8)}
 let t=0;for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){let q=j*N+i;ix.set([q,q+N,q+1,q+1,q+N,q+N+1],t);t+=6;}return {a,ix};}
const norm=v=>{let d=Math.hypot(...v);return v.map(x=>x/d)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
function view(eye,target){const z=norm(eye.map((v,i)=>v-target[i])),x=norm(cross([0,1,0],z)),y=cross(z,x);return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]}
function perspective(a){const f=1/Math.tan(.90/2),n=.22,far=90;return [f/a,0,0,0,0,f,0,0,0,0,(far+n)/(n-far),-1,0,0,2*far*n/(n-far),0]}
function mul(a,b){const c=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];return c}
function create(doc){
 let can=doc.createElement("canvas"),gl;
 try{gl=can.getContext("webgl2",{alpha:false,antialias:true,depth:true,preserveDrawingBuffer:true,powerPreference:"low-power"});}catch(e){return null}
 if(!gl)return null;
 function shader(kind,src){const sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
 function program(v,f){const p=gl.createProgram(),vs=shader(gl.VERTEX_SHADER,v),fs=shader(gl.FRAGMENT_SHADER,f);gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
 let sky,terrain,post;try{sky=program(VERT_SKY,FRAG_SKY);terrain=program(VERT_TERRAIN,FRAG_TERRAIN);post=program(VERT_SKY,FRAG_POST)}catch(e){console.warn("GPU environment fallback",String(e));return null}
 const frame=gl.createFramebuffer(),colorTex=gl.createTexture(),depthBuf=gl.createRenderbuffer();let fbW=0,fbH=0;function setupFB(w,h){if(fbW===w&&fbH===h)return;gl.bindTexture(gl.TEXTURE_2D,colorTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.bindRenderbuffer(gl.RENDERBUFFER,depthBuf);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,colorTex,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depthBuf);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("Incomplete GPU frame");fbW=w;fbH=h;}
 const quad=gl.createVertexArray(),vb=gl.createBuffer();gl.bindVertexArray(quad);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const pos=gl.getAttribLocation(sky,"a");gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null);
 const geo=new Map(),uniform=new Map();function loc(p,n){let a=uniform.get(p);if(!a){a=new Map();uniform.set(p,a)}if(!a.has(n))a.set(n,gl.getUniformLocation(p,n));return a.get(n)}
 function getMesh(k){if(geo.has(k))return geo.get(k);const m=mesh(k),vao=gl.createVertexArray(),vbo=gl.createBuffer(),ebo=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,m.a,gl.STATIC_DRAW);for(const [name,count,offset] of [["position",3,0],["normal",3,12],["material",2,24]]){let a=gl.getAttribLocation(terrain,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,count,gl.FLOAT,false,32,offset)}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ebo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.ix,gl.STATIC_DRAW);gl.bindVertexArray(null);let item={vao,count:m.ix.length};geo.set(k,item);return item}
 let lost=false,lastKey="",lastTime=-100;
 can.addEventListener("webglcontextlost",e=>{e.preventDefault();lost=true});
 function render(id,w,h,t=0,quality="auto",force=false){if(lost||gl.isContextLost()||!IDS.includes(id))return null;
 const k=IDS.indexOf(id),wid=quality==="high"?Math.min(920,w*1.15):quality==="fast"?Math.min(420,w):Math.min(650,w),rw=Math.max(160,Math.round(wid)),rh=Math.max(180,Math.round(rw*h/w));const key=id+":"+rw+":"+rh;
 if(!force&&lastKey===key&&Math.abs(t-lastTime)<(quality==="fast"?.065:.042))return can;
 if(can.width!==rw||can.height!==rh){can.width=rw;can.height=rh}lastKey=key;lastTime=t;
 setupFB(rw,rh);gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.viewport(0,0,rw,rh);gl.disable(gl.DEPTH_TEST);gl.clearColor(.01,.01,.02,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 function setup(p){gl.useProgram(p);gl.uniform1f(loc(p,"time"),t);gl.uniform1i(loc(p,"theme"),k);gl.uniform2f(loc(p,"resolution"),rw,rh)}
 setup(sky);gl.bindVertexArray(quad);gl.drawArrays(gl.TRIANGLES,0,3);
 if(k!==0){let cx=.62*Math.sin(t*.10),eye=[cx,k===6?2.55:k===3?4.7:4.25,-1.6+.32*Math.sin(t*.073)],target=[.12*Math.sin(t*.08),k===6?.56:1.65,12.0];let vp=mul(perspective(rw/rh),view(eye,target));const m=getMesh(k);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);setup(terrain);gl.uniformMatrix4fv(loc(terrain,"vp"),false,vp);gl.uniform3fv(loc(terrain,"eye"),eye);gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0);}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.useProgram(post);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,colorTex);gl.uniform1i(loc(post,"scene"),0);gl.uniform2f(loc(post,"px"),1/rw,1/rh);gl.bindVertexArray(quad);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null);gl.flush();return can;
 }return {canvas:can,render,isAlive:()=>!lost&&!gl.isContextLost()};
}
const api={IDS,mesh,field,view,perspective,mul,create};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.StarRangerGPU=api;
})(typeof globalThis!=="undefined"?globalThis:this);
