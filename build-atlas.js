/* Offline deterministic atlas build. Run: node build-atlas.js */
"use strict";
const fs=require("node:fs"),zlib=require("node:zlib"),{renderAA}=require("./ships.js");
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
function crc32(data){let c=0xffffffff;for(const x of data)c=crcTable[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function chunk(name,data){const t=Buffer.from(name),out=Buffer.alloc(data.length+12);out.writeUInt32BE(data.length,0);t.copy(out,4);data.copy(out,8);out.writeUInt32BE(crc32(Buffer.concat([t,data])),8+data.length);return out}
function png(file,w,h,rgba){const head=Buffer.alloc(13);head.writeUInt32BE(w,0);head.writeUInt32BE(h,4);head[8]=8;head[9]=6;const stride=w*4,raw=Buffer.alloc((stride+1)*h);for(let y=0;y<h;y++){const i=y*(stride+1);raw[i]=1;for(let x=0;x<stride;x++){const k=y*stride+x;raw[i+1+x]=(rgba[k]-(x>=4?rgba[k-4]:0))&255}}fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",head),chunk("IDAT",zlib.deflateSync(raw,{level:9})),chunk("IEND",Buffer.alloc(0))]));console.log(file,fs.statSync(file).size,"bytes")}
function paste(dst,w,img,s,x,y){const p=Buffer.from(img.buffer,img.byteOffset,img.byteLength);for(let j=0;j<s;j++)p.copy(dst,((y+j)*w+x)*4,j*s*4,(j+1)*s*4)}
const s=256,cols=12,w=s*cols,h=s*Math.ceil(171/cols),atlas=Buffer.alloc(w*h*4);const ids=[0,"0-alt",1,"1-alt",2,"2-alt"];
const t=performance.now();for(let row=0;row<19;row++){const type=row===18?"player":ids[Math.floor(row/3)],wear=row===18?0:row%3;for(let col=0;col<9;col++){const i=row*9+col;paste(atlas,w,renderAA(type,s,col*6-24,{}, {wear}),s,(i%cols)*s,Math.floor(i/cols)*s)}console.log("row",row+1,"of 19",type,"wear",wear)}
png("fleet-atlas.png",w,h,atlas);
const ds=512,dw=ds*4,preview=Buffer.alloc(dw*ds*4);for(const [i,id] of ["player",0,1,2].entries())paste(preview,dw,renderAA(id,ds,12),ds,i*ds,0);png("fleet-dossier.png",dw,ds,preview);console.log("Baked 171 poses and four detailed previews in",Math.round(performance.now()-t),"ms");
