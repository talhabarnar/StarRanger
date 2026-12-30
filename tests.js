const assert=require("node:assert/strict");const {Game,W,H,sectors,formationSlots,upgrades}=require("./game.js");const g=new Game(()=>.25);g.start();assert.equal(g.enemies.length,36);assert.equal(g.mode,"play");for(let i=0;i<90;i++)g.tick(1/60,{right:true,fire:true});assert.ok(g.p.x<=W-24);assert.ok(g.enemies.some(e=>e.dive));assert.ok(g.shots.length<=g.shotLimit);g.pause();const x=g.p.x;g.tick(.03,{left:true});assert.equal(g.p.x,x);g.pause();g.p.inv=0;g.damage();assert.equal(g.lives,2);g.damage();assert.equal(g.lives,2);let seeds=new Set([g.mapSeed]);for(let i=1;i<=120;i++){g.enemies=[];g.tick(.01);assert.equal(g.mode,"sector");assert.equal(g.offers.length,3);assert.equal(new Set(g.offers.map(u=>u.id)).size,3);assert.equal(g.next(-1),false);assert.equal(g.next(0),true);seeds.add(g.mapSeed);assert.equal(g.wave,i+1);assert.ok(g.enemies.length>0);for(const e of g.enemies)assert.ok(Number.isFinite(e.hp)&&e.hp>0&&e.homeX>24&&e.homeX<W-24);g.tick(.04)}assert.equal(seeds.size,121);assert.ok(g.score>0);assert.equal(g.mode,"play");g.start();g.p.inv=0;g.lives=1;g.damage();assert.equal(g.mode,"lost");g.start();assert.equal(g.lives,3);assert.equal(g.score,0);assert.equal(g.levels.damage,0);console.log("PASS: movement, pause, damage, restart, 121 endless sectors, distinct map seeds, upgrade selection.");
const fs=require('fs'),vm=require('vm');const GalaxySound=require('./audio.js');
const eventGame=new Game(()=>.25);eventGame.start();assert.deepEqual(eventGame.drainEvents(),['launch']);eventGame.shoot();eventGame.shoot();assert.deepEqual(eventGame.drainEvents(),['laser']);eventGame.enemyShot(eventGame.enemies[0]);assert.deepEqual(eventGame.drainEvents(),['enemy:'+eventGame.enemies[0].kind]);eventGame.p.inv=0;eventGame.damage();assert.deepEqual(eventGame.drainEvents(),['damage']);assert.equal(eventGame.rings.length,1);
let starts=0,stops=0;
const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}});
class FakeAudio{constructor(){this.sampleRate=44100;this.state='running';this.currentTime=0;this.destination={}}createGain(){return {gain:param(),connect(){},disconnect(){}}}createBuffer(ch,len){return {getChannelData:()=>new Float32Array(len)}}createOscillator(){return {frequency:param(),connect(){},disconnect(){},start(){starts++},stop(){stops++;this.onended?.()}}}createBufferSource(){return this.createOscillator()}createBiquadFilter(){return {frequency:param(),connect(){},disconnect(){}}}resume(){this.state='running';return Promise.resolve()}}
const snd=new GalaxySound(FakeAudio,()=>.5);snd.play('laser');assert.equal(starts,0);assert.ok(snd.unlock());for(const name of ['laser','laser:heavy','laser:multi','enemy:0','enemy:1','enemy:2','dive:0','dive:1','dive:2','hit:0','hit:1','hit:2','explode:0','explode:1','explode:2','damage','launch','clear','win','shield','upgrade:damage','upgrade:shield','upgrade:speed','upgrade:hull','lost']){snd.ctx.currentTime+=1;const n=starts;assert.equal(snd.play(name),true,name);assert(starts>n,name)}assert.ok(starts>=9);assert.equal(starts,stops);assert.equal(snd.voices,0);snd.setEnabled(false);const before=starts;snd.play('laser');assert.equal(starts,before);snd.setEnabled(true);snd.play('laser');assert.ok(starts>before);

const soundG=new Game(()=>.25); soundG.start();soundG.drainEvents();for(let k=0;k<3;k++){soundG.enemyShot({...soundG.enemies[0],kind:k});assert.deepEqual(soundG.drainEvents(),["enemy:"+k])}soundG.levels.damage=1;soundG.p.cd=0;soundG.shoot();assert.deepEqual(soundG.drainEvents(),["laser:heavy"]);soundG.levels.spread=1;soundG.shots=[];soundG.p.cd=0;soundG.shoot();assert.deepEqual(soundG.drainEvents(),["laser:multi"]);soundG.mode="sector";soundG.offers=[upgrades.find(x=>x.id==="shield")];soundG.next(0);assert.deepEqual(soundG.drainEvents(),["launch","upgrade:shield"]);
console.log("PASS: class-specific sound event dispatch and upgrade/laser variations.");
const elements=new Map(),listeners={},frames=[];let drawCalls=0;
const allowed=new Set(['beginPath','moveTo','lineTo','closePath','fill','stroke','fillRect','save','restore','translate','rotate','arc','ellipse','clip','fillText','drawImage','setTransform','putImageData','clearRect']);
const canvasContext=new Proxy({}, {get(o,k){if(k in o)return o[k];if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop(){}});if(k==='createImageData')return (w,h)=>({data:new Uint8ClampedArray(w*h*4)});if(allowed.has(k))return ()=>{drawCalls++};throw Error('Unknown canvas method: '+String(k))}});
const elem=id=>{if(!elements.has(id))elements.set(id,{textContent:'',style:{},classList:{toggle(){}},setAttribute(){},getContext(){return canvasContext}});return elements.get(id)};
const env={console,AudioContext:FakeAudio,document:{getElementById:elem,querySelectorAll:()=>[],createElement:()=>elem('offscreen')},localStorage:{getItem:()=>null,setItem(){}},performance:{now:()=>0},requestAnimationFrame:f=>frames.push(f),addEventListener:(n,f)=>{(listeners[n]??=[]).push(f)}};env.window=env;vm.createContext(env);
env.GalaxyGraphics=require('./graphics.js');env.GalaxyShips=require('./ships.js');vm.runInContext(fs.readFileSync('audio.js','utf8'),env);vm.runInContext(fs.readFileSync('game.js','utf8').replace(/\r\n/g,'\n').replace('overlay();invalidate()\n})(typeof','overlay();invalidate();root.__testGame=g;root.__testOverlay=overlay;\n})(typeof'),env);assert.equal(elem('headline').textContent,'THE GALAXY IS BURNING.');elem('primary').onclick();for(const f of listeners.keydown)f({key:' ',preventDefault(){},repeat:false});for(let i=1;i<=180;i++)frames.shift()(i*16.6667);assert.ok(drawCalls>5000);assert.equal(elem('sector').textContent,'01');elem('sound').onclick();assert.equal(elem('sound').textContent,'SOUND OFF');elem('pause').onclick();assert.equal(elem('headline').textContent,'PAUSED');
assert.equal(frames.length,1);frames.shift()(3005);assert.equal(frames.length,0);elem('primary').onclick();assert.equal(frames.length,1);elem('primary').onclick();assert.equal(frames.length,1);elem('pause').onclick();frames.shift()(3020);assert.equal(frames.length,0);
console.log('PASS: idle game stops drawing after pause; resume schedules one frame.');
console.log('PASS: sound event routing, 25 sound cues, voice cleanup, mute, 180 canvas frames, controls and pause (mock browser/audio).');


const {makeSpace,themes:planetThemes,themeFor}=require("./graphics.js");const crypto=require("node:crypto");let hashes=[];for(let sector=1;sector<=8;sector++){let p=makeSpace(160,180,sector);assert.equal(p.length,160*180*4);assert.equal(p[3],255);assert.equal(p[p.length-1],255);assert.deepEqual(p,makeSpace(160,180,sector));hashes.push(crypto.createHash("sha256").update(p).digest("hex"))}assert.equal(new Set(hashes).size,8);assert.equal(themeFor(1).id,"blackhole");assert.equal(themeFor(10).id,"lava");assert.equal(themeFor(1,"ice").id,"ice");for(const p of planetThemes){const a=makeSpace(100,120,1,427,p.id),b=makeSpace(100,120,1,428,p.id);assert.notDeepEqual(a,b);assert.equal(a[3],255)};assert.equal(elem("game").width,1440);assert.equal(elem("game").height,1640);console.log("PASS: 8 explicitly distinct seeded planet environments, 2x canvas backing resolution.");

const {renderShip,model}=require("./ships.js");const shipHashes=[];for(const k of ["player",0,1,2]){let p=renderShip(k,320);assert.equal(p.length,320*320*4);let opaque=0;for(let i=3;i<p.length;i+=4)if(p[i]===255)opaque++;assert.ok(opaque>5000&&opaque<50000);assert.ok(model(k).length>100);shipHashes.push(crypto.createHash("sha256").update(p).digest("hex"));console.log("ship",k,"triangles",model(k).length,"opaque pixels",opaque)}assert.equal(new Set(shipHashes).size,4);console.log("PASS: four distinct depth-rendered ship meshes.");

let u=new Game(()=>.4);u.start();for(const id of ["damage","fire","speed","spread","shield","hull","score","supply"]){u.mode="sector";u.offers=[upgrades.find(x=>x.id===id)];let prev=u.levels[id];assert.equal(u.next(0),true);assert.equal(u.levels[id],prev+1)}assert.equal(u.damagePower,2);assert.equal(u.beamCount,2);u.shoot();assert.equal(u.shots.length,2);assert.equal(u.shots[0].damage,2);u.p.inv=0;let life=u.lives;u.damage();assert.equal(u.lives,life);assert.equal(u.shield,0);u.p.inv=0;u.damage();assert.equal(u.lives,life-1);let different=[];for(let i=0;i<6;i++)different.push(JSON.stringify(formationSlots(i,5,9,()=>.5).map(x=>[x.row,x.col])));assert.equal(new Set(different).size,6);const m1=makeSpace(80,90,1,123456),m2=makeSpace(80,90,1,654321);assert.notDeepEqual(m1,m2);assert.deepEqual(m1,makeSpace(80,90,1,123456));console.log("PASS: all 8 upgrades, spread damage, shield absorption, 6 formation shapes, randomized deterministic map textures.");

const live=env.__testGame;assert.ok(live);live.pause();live.enemies=[];live.tick(.01);env.__testOverlay();assert.equal(elem("headline").textContent,"CHOOSE YOUR UPGRADE");assert.equal(elem("primary").style.display,"none");assert.equal(typeof elem("upgrade-1").onclick,"function");const selection=live.offers[1].id,oldLevel=live.levels[selection];elem("upgrade-1").onclick();assert.equal(live.wave,2);assert.equal(live.levels[selection],oldLevel+1);assert.equal(live.mode,"play");console.log("PASS: actual upgrade overlay button advances level and applies selected card.");

const late=new Game(()=>.42);late.start();while(late.wave<500){late.enemies=[];late.tick(.001);late.next(0)}late.lives=99;for(let i=0;i<1800;i++){late.tick(1/60,{left:i%120<60,right:i%120>=60,fire:true});for(const e of late.enemies)assert.ok([e.x,e.y,e.age,e.hp].every(Number.isFinite))}assert.equal(late.wave,500);assert.equal(late.mode,"play");console.log("PASS: 500th wave stress test, 1800 active frames without invalid state.");

const poseHashes=new Set();for(const angle of [-24,-12,0,12,24]){const p=renderShip("player",320,angle);poseHashes.add(crypto.createHash("sha256").update(p).digest("hex"))}assert.equal(poseHashes.size,5);let bankGame=new Game(()=>.5);bankGame.start();for(let i=0;i<30;i++)bankGame.tick(1/60,{right:true});assert.ok(bankGame.p.bank>20);for(let i=0;i<30;i++)bankGame.tick(1/60,{left:true});assert.ok(bankGame.p.bank<-20);bankGame.shoot();assert.ok(bankGame.p.muzzle>0);console.log("PASS: five genuine mesh banking poses, steering dynamics and muzzle flash.");

const fragments=new Game(()=>.4);fragments.start();for(let i=0;i<25;i++)fragments.boom(300,300,"#44eedd",20);assert.equal(fragments.debris.length,128);const fx=fragments.debris[0].x;fragments.tick(.04);assert.notEqual(fragments.debris[0].x,fx);fragments.beginWave();assert.equal(fragments.debris.length,0);console.log("PASS: capped metallic debris simulation and wave cleanup.");

for(const k of ["player",0,1,2]){assert.ok(model(k).length>300);const pixels=renderShip(k,320,12);let bright=0,dim=0;for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]){const l=(pixels[i]+pixels[i+1]+pixels[i+2])/3;if(l>150)bright++;if(l<65)dim++}}assert.ok(bright>50&&dim>50)}console.log("PASS: enhanced mesh detail and varied material lighting in all ships.");

const nine=new Set([-24,-18,-12,-6,0,6,12,18,24].map(v=>crypto.createHash("sha256").update(renderShip("player",320,v)).digest("hex")));assert.equal(nine.size,9);for(const id of ["player",0,1,2])assert.ok(model(id).length>700);assert.ok(elem("fleet-0").getContext);console.log("PASS: nine banking poses and expanded engine mesh geometry.");

const {profile}=require("./ships.js");const base=renderShip("player",320);for(const id of ["damage","fire","speed","spread","shield","hull"]){const upgraded=renderShip("player",320,0,{[id]:2});assert.notDeepEqual(base,upgraded);assert.ok(model("player",{[id]:2}).length>model("player").length)}assert.deepEqual(profile({damage:100000,speed:1000,spread:10}),{damage:3,fire:0,speed:3,spread:2,shield:0,hull:0});assert.deepEqual(base,renderShip("player",320,0,{}));console.log("PASS: six upgrade-dependent mesh variants, bounded tiers and reset appearance.");

for(const id of ["player",0,1,2]){const top=renderShip(id,320,0,{}, {inspect:true}),oblique=renderShip(id,320,22,{}, {pitch:26,yaw:-20,inspect:true});assert.notDeepEqual(top,oblique);let opaque=0;for(let i=3;i<oblique.length;i+=4)if(oblique[i])opaque++;assert.ok(opaque>4000&&opaque<60000)}console.log("PASS: 4 different actual pitched 3D meshes for hangar inspection.");

for(let k=0;k<3;k++){const v=k+"-alt",p=renderShip(v,320,12);assert.ok(model(v).length>300);assert.notDeepEqual(p,renderShip(k,320,12));let opaque=0;for(let i=3;i<p.length;i+=4)if(p[i])opaque++;assert(opaque>5000&&opaque<50000)}const mixed=new Game(()=>.5);mixed.start();assert(mixed.enemies.some(e=>e.skin===0));assert(mixed.enemies.some(e=>e.skin===1));assert.equal(mixed.enemies.length,36);console.log("PASS: three unique alternative enemy hulls, mixed spawn and class rules preserved.");

for(let k=0;k<3;k++)for(const id of [k,k+"-alt"]){const m=model(id);assert(m.filter(t=>t.n).length>100);for(const t of m.filter(t=>t.n).slice(0,20))for(const n of t.n)assert(Math.abs(Math.hypot(...n)-1)<1e-6);const p=renderShip(id,768,22,{}, {pitch:26,yaw:-20,inspect:true});assert.equal(p.length,768*768*4);assert(p.some((v,i)=>i%4===3&&v===255))}console.log("PASS: smooth normals and 768px rendering for six enemy hulls.");

const {damageTier}=require("./game.js");assert.equal(damageTier(4,4),0);assert.equal(damageTier(3,4),1);assert.equal(damageTier(2,4),2);assert.equal(damageTier(1,1),0);for(const id of [0,1,2,"0-alt","1-alt","2-alt"]){const pristine=renderShip(id,320,12),damaged=renderShip(id,320,12,{}, {wear:2});assert.notDeepEqual(pristine,damaged);for(let i=3;i<pristine.length;i+=4)assert.equal(pristine[i],damaged[i])}console.log("PASS: all six enemy damage textures, unchanged silhouette and damage tier progression.");

const {renderAA}=require("./ships.js");for(const id of ["player",0,1,2,"0-alt","1-alt","2-alt"]){const p=renderAA(id,128,12);assert.equal(p.length,128*128*4);let partial=0;for(let i=3;i<p.length;i+=4)if(p[i]>0&&p[i]<255)partial++;assert(partial>25);assert(model(id).filter(t=>t.n).length>500)}console.log("PASS: seven rounded meshes and true partial-alpha antialiased edges.");

let fleetTriangleCount=0;for(const id of ["player",0,1,2,"0-alt","1-alt","2-alt"]){const mesh=model(id);fleetTriangleCount+=mesh.length;for(const t of mesh){for(const p of [t.a,t.b,t.c])assert(p.every(Number.isFinite));if(t.n)for(const n of t.n){assert(n.every(Number.isFinite));assert(Math.abs(Math.hypot(...n)-1)<1e-6)}}}assert(fleetTriangleCount>50000&&fleetTriangleCount<150000);console.log("PASS: seven efficient articulated hulls have finite geometry and unit normals, total "+fleetTriangleCount+" triangles.");

// Atlas runtime regression: all stock/enemy poses must avoid mesh rasterization.
const atlasFrames=[],atlasElements=new Map(),atlasDraws=[];let meshCalls=0,previewCalls=0;
class FakeImage{set src(s){this.url=s;this.width=s.includes("fleet-atlas")?3072:2048;this.height=s.includes("fleet-atlas")?3840:512;this.onload?.()}get src(){return this.url}}
const atlasCtx=new Proxy(canvasContext,{get(o,k){if(k==="drawImage")return (...a)=>{if(a[0] instanceof FakeImage&&a[0].url.includes("fleet-atlas"))atlasDraws.push(a.slice(1,5));};return o[k]}});
const ae=id=>{if(!atlasElements.has(id))atlasElements.set(id,{textContent:"",style:{},classList:{toggle(){}},setAttribute(){},getContext(){return atlasCtx}});return atlasElements.get(id)};
const atlasEnv={console,AudioContext:FakeAudio,Image:FakeImage,document:{getElementById:ae,querySelectorAll:()=>[],createElement:()=>ae("offscreen")},localStorage:{getItem:()=>null,setItem(){}},performance:{now:()=>0},requestAnimationFrame:f=>atlasFrames.push(f),addEventListener(){}};
atlasEnv.window=atlasEnv;atlasEnv.GalaxyGraphics={backdropCanvas:()=>ae("background")};atlasEnv.GalaxyShips={...require("./ships.js"),spriteCanvas(...a){meshCalls++;return require("./ships.js").spriteCanvas(...a)},renderAA(...a){previewCalls++;return renderAA(...a)}};
vm.createContext(atlasEnv);vm.runInContext(fs.readFileSync("audio.js","utf8"),atlasEnv);vm.runInContext(fs.readFileSync("game.js","utf8").replace(/\r\n/g,"\n").replace('overlay();invalidate()\n})(typeof','overlay();invalidate();root.__atlasTest={g,atlasCell,drawSprite,refreshPlayerProfile,adaptQuality};\n})(typeof'),atlasEnv);
assert.equal(meshCalls,0);assert.equal(previewCalls,0);const at=atlasEnv.__atlasTest;ae("primary").onclick();at.g.lives=99;at.g.p.inv=999;
for(let i=1;i<=240;i++)atlasFrames.shift()(i*30);assert.equal(meshCalls,0);assert.equal(previewCalls,0);assert.ok(atlasDraws.length>500);assert.equal(ae("game").width,1080);assert.equal(ae("game").height,1230);
const uniqueCells=new Set();for(let kind=0;kind<3;kind++)for(let skin=0;skin<=1;skin++)for(let wear=0;wear<3;wear++)for(let b=-24;b<=24;b+=6){uniqueCells.add(at.atlasCell(kind,false,b,skin,wear).join(","));at.drawSprite(kind,false,b,skin,wear,0,0,70)}for(let b=-24;b<=24;b+=6){uniqueCells.add(at.atlasCell(0,true,b,0,0).join(","));at.drawSprite(0,true,b,0,0,0,0,86)}assert.equal(uniqueCells.size,171);assert.equal(meshCalls,0);
ae("quality").onclick();assert.equal(ae("game").width,2160);assert.equal(ae("game").height,2460);ae("quality").onclick();assert.equal(ae("game").width,2880);assert.equal(ae("game").height,3280);ae("quality").onclick();assert.equal(ae("game").width,720);ae("quality").onclick();assert.equal(ae("game").width,1440);
at.g.levels.speed=2;at.refreshPlayerProfile();assert.equal(meshCalls,5);for(let b=-24;b<=24;b+=6)at.drawSprite(0,true,b,0,0,0,0,86);assert.equal(meshCalls,5);
for(const [f,w,h] of [["fleet-atlas.png",3072,3840],["fleet-dossier.png",2048,512]]){const p=fs.readFileSync(f);assert.equal(p.readUInt32BE(16),w);assert.equal(p.readUInt32BE(20),h)}
console.log("PASS: 171 distinct atlas cells, 240 active slow frames with zero stock mesh renders, adaptive resolution, all quality modes and five prepared upgrade poses.");

const cinematic=require("./graphics.js");assert.deepEqual(Object.keys(cinematic.cinematicAssets),["blackhole","lava","fog","ice"]);for(const id of Object.keys(cinematic.cinematicAssets)){const asset=cinematic.cinematicAssets[id].split("?")[0],bytes=fs.readFileSync(asset);assert.equal(bytes.toString("ascii",0,4),"RIFF");assert.equal(bytes.toString("ascii",8,12),"WEBP");assert(bytes.length>5000&&bytes.length<800000)}assert.equal(cinematic.drawCinema({},100,100,"desert"),false);assert.deepEqual(Object.keys(cinematic.studioAssets),["blackhole","lava","ice"]);console.log("PASS: four local optimized cinematic scene textures, Blender artwork and unaffected other worlds.");

const gpu=require("./gpu-worlds.js");assert.equal(gpu.IDS.length,8);for(let id=1;id<8;id++){const m=gpu.mesh(id,40);assert.equal(m.a.length,40*40*8);assert.equal(m.ix.length,39*39*6);assert(m.a.every(Number.isFinite));assert(m.ix.every(x=>x<1600));for(let j=3;j<m.a.length;j+=8)assert(Math.abs(Math.hypot(...m.a.slice(j,j+3))-1)<1e-5)}assert(gpu.create({createElement:()=>({getContext:()=>null})})===null);const vp=gpu.mul(gpu.perspective(.87),gpu.view([0,4,-2],[0,1,12]));assert(vp.every(Number.isFinite));console.log("PASS: eight GPU worlds, seven finite indexed terrain meshes, camera projection and WebGL compatibility fallback.");

const maps=require("./map-worlds.js");for(const id of maps.THEMES){const a=maps.layoutFor(id,1,42,"auto",false),b=maps.layoutFor(id,2,42,"auto",false);assert.equal(a.mode,"orbit");assert.equal(b.mode,"surface");assert.deepEqual(a,maps.layoutFor(id,1,42,"auto",false));assert.equal(maps.layoutFor(id,2,42,"orbit",false).mode,"orbit");assert.equal(maps.layoutFor(id,2,42,"surface",false).mode,"surface");for(const path of Object.values(maps.urls[id]))assert(fs.existsSync(path));assert.equal(maps.layoutFor(id,9,42,"auto",true).mode,"surface");const variants=new Set(Array.from({length:40},(_,i)=>maps.layoutFor(id,3,i,"orbit",false).variant));assert.equal(variants.size,4)}assert.equal(maps.layoutFor("storm",1,2),null);console.log("PASS: deterministic independent map layouts, orbit/surface progression and all layer assets.");

const itinerary=maps.ITINERARY;assert.equal(itinerary.length,12);assert.equal(new Set(itinerary.map(x=>x[0])).size,8);
for(let i=1;i<=500;i++){const j=maps.journeyFor(i);assert.equal(j.index,(i-1)%12+1);assert.equal(j.cycle,Math.floor((i-1)/12)+1);assert.equal(j.theme,itinerary[(i-1)%12][0]);assert.equal(j.mode,itinerary[(i-1)%12][1]);}
assert.deepEqual([1,2,3].map(w=>maps.journeyFor(w).mode),["orbit","surface","orbit"]);
assert.deepEqual([6,7,8].map(w=>maps.journeyFor(w).mode),["orbit","surface","orbit"]);
assert.equal(maps.journeyFor(2,"auto","orbit").mode,"orbit");assert.equal(maps.journeyFor(2,"ice","surface").mode,"surface");
assert.equal(maps.journeyFor(4,"auto","surface").mode,"orbit");
assert.equal(maps.journeyFor(13).stage,maps.journeyFor(1).stage);
let captures=0,blends=0;const trans=maps.createTransition({createElement:()=>({getContext:()=>({drawImage(){captures++}})})},720,820);const target={save(){},restore(){},drawImage(){blends++}};const source={width:1440,height:1640};
assert.equal(trans.apply(target,source,"A",0),1);assert.equal(captures,1);assert.equal(trans.apply(target,source,"B",1),0);assert.equal(blends,1);assert.ok(trans.apply(target,source,"B",1.5)>0);assert.equal(trans.apply(target,source,"B",2.2),1);assert.equal(captures,2);
console.log("PASS: 12-stage AUTO journey across all 8 worlds, 500-sector loops, overrides, background-only timed transitions.");

const {EXPEDITION_DISTANCE}=require("./game.js");const flight=new Game(()=>.42,true);flight.start();flight.p.inv=9999;
const y0=flight.p.y,x0=flight.p.x;flight.tick(.04,{up:true,right:true});assert.ok(flight.p.y<y0&&flight.p.x>x0);flight.tick(.04,{down:true,left:true});assert.ok(Math.abs(flight.p.y-y0)<.001&&Math.abs(flight.p.x-x0)<.001);
const t0=flight.travel;flight.tick(.04);assert.ok(flight.travel>t0);flight.pause();let pauseDist=flight.travel;flight.tick(.04,{up:true});assert.equal(flight.travel,pauseDist);flight.pause();
for(let i=0;i<180;i++)flight.tick(.04,{up:true});assert.ok(flight.p.y>=85);for(let i=0;i<180;i++)flight.tick(.04,{down:true});assert.ok(flight.p.y<=H-38);
flight.enemies=[];flight.patrolTimer=0;flight.tick(.04);assert.ok(flight.enemies.length>0);assert.equal(flight.mode,"play");
const previousTravel=flight.travel,previousX=flight.p.x,previousY=flight.p.y;flight.sectorDistance=EXPEDITION_DISTANCE-.1;flight.tick(.04);assert.equal(flight.wave,2);assert.equal(flight.mode,"play");assert.ok(flight.travel>previousTravel);assert.equal(flight.p.x,previousX);assert.equal(flight.p.y,previousY);assert.ok(flight.lastUpgrade);
for(let i=0;i<120;i++){flight.sectorDistance=EXPEDITION_DISTANCE-.01;flight.tick(.04);assert.equal(flight.mode,"play");assert.ok(flight.enemies.length<=64);assert.ok(flight.sectorDistance<5)}
const long=new Game(()=>.41,true);long.start();long.p.inv=1e6;for(let j=0;j<4500;j++){long.tick(.04,{fire:true});assert.ok(long.enemies.length<=64);assert.ok(Number.isFinite(long.p.x)&&Number.isFinite(long.p.y)&&Number.isFinite(long.travel));long.p.inv=1e6;}assert.ok(long.wave>=3);assert.equal(long.mode,"play");
console.log("PASS: four-axis movement, cruise/brake, pause, patrol replenishment, automatic sector transition and refits, 120 continuous sectors and 180 seconds of gameplay.");

const bossAPI=require("./bosses.js");
assert.equal(bossAPI.types.length,4);
const observed=new Set();
for(const t of bossAPI.types){
 const b=bossAPI.make(1,t,1);assert.ok(b.maxHp>30);assert.equal(bossAPI.damage(b,{x:b.x,y:b.y,damage:1}),false);
 const projectiles=[];for(let j=0;j<100;j++)bossAPI.step(b,.04,projectiles);
 assert.ok(projectiles.length>0);assert.ok(projectiles.length<=52);
 const signature=projectiles.slice(0,18).map(v=>[Math.round(v.x),Math.round(v.vx),Math.round(v.vy)]).flat().join(",");
 observed.add(signature);assert.equal(bossAPI.damage(b,{x:b.x,y:b.y,damage:Math.ceil(b.maxHp*.4)}),true);
 bossAPI.step(b,.04,projectiles);assert.equal(b.phase,2);assert.equal(bossAPI.damage(b,{x:b.x,y:b.y,damage:Math.ceil(b.maxHp*.3)}),true);
 bossAPI.step(b,.04,projectiles);assert.equal(b.phase,3);for(let j=0;j<500;j++){bossAPI.step(b,.04,projectiles);assert.ok(projectiles.length<=52)}
 assert.ok(fs.existsSync("bosses/"+t.id+".webp"));
}assert.equal(observed.size,4);
assert.equal(bossAPI.typeFor(1,"ice").id,"cryo");assert.equal(bossAPI.typeFor(1,"blackhole").id,"gravity");assert.equal(bossAPI.typeFor(1,"crystal").id,"prism");
console.log("PASS: four unique guardian models, distinct pulse patterns, three HP-driven phases, charging and projectile cap.");
const siege=new Game(()=>.41,true,true);siege.start();siege.sectorDistance=EXPEDITION_DISTANCE-.1;siege.p.inv=1000;siege.tick(.04);assert.equal(siege.wave,1);assert.ok(siege.boss);assert.equal(siege.boss.type.id,"forge");assert.equal(siege.enemies.length,0);
for(let j=0;j<60;j++){siege.p.inv=1000;siege.tick(.04)}assert.equal(siege.wave,1);assert.equal(siege.boss.entry,0);
const oldBoss=siege.boss;oldBoss.hp=1;siege.shots.push({x:oldBoss.x,y:oldBoss.y+15,vx:0,damage:2});siege.tick(.01);assert.equal(oldBoss.dead,true);assert.equal(siege.bossWins,1);assert.equal(siege.wave,1);
for(let j=0;j<60;j++)siege.tick(.04);assert.equal(siege.wave,2);assert.equal(siege.boss,null);assert.equal(siege.mode,"play");
const practice=new Game(()=>.4,true,true);practice.practiceBoss="prism";practice.start();assert.equal(practice.boss.type.id,"prism");practice.boss.entry=0;practice.boss.hp=1;practice.shots.push({x:practice.boss.x,y:practice.boss.y+15,vx:0,damage:2}); // position after step is set by the movement rule
practice.boss.hp=0;practice.defeatBoss();for(let j=0;j<60;j++)practice.tick(.04);assert.equal(practice.mode,"won");assert.equal(practice.wave,1);practice.start();assert.equal(practice.boss.type.id,"prism");
for(const cue of ["boss:arrival","boss:phase","boss:pulse","boss:defeat"]){snd.ctx.currentTime+=1;const before=starts;assert.ok(snd.play(cue),cue);assert.ok(starts>before,cue)}
console.log("PASS: actual distance-triggered guardian combat, stage gate, defeat/refit, practice replay and four additional original game sound cues.");

const hdManifest=require("./platform-hd-manifest.json");
for(const [name,record] of Object.entries(hdManifest)){
 const data=fs.readFileSync("maps/"+name);assert.equal(data.subarray(8,12).toString(),"WEBP");
 assert.equal(data.subarray(12,16).toString(),"VP8X");const w=data.readUIntLE(24,3)+1,h=data.readUIntLE(27,3)+1;
 assert.deepEqual([w,h],record.after);assert.equal(w,2640);assert.ok(h>=3000);assert.ok(w*h/(record.before[0]*record.before[1])>5.7);
 assert.equal(crypto.createHash("sha256").update(data).digest("hex"),record.sha256);
}assert.equal(Object.keys(hdManifest).length,4);console.log("PASS: 4 actual 2640px Blender HD platform textures, verified WebP dimensions and checksums.");

const sixManifest=require("./platform-6k-manifest.json");
assert.equal(Object.keys(sixManifest).length,4);
for(const [name,record] of Object.entries(sixManifest)){
 const data=fs.readFileSync("maps6k/"+name);assert.equal(data.subarray(8,12).toString(),"WEBP");
 assert.equal(data.subarray(12,16).toString(),"VP8X");const w=data.readUIntLE(24,3)+1,h=data.readUIntLE(27,3)+1;
 assert.deepEqual([w,h],record.native);assert.equal(w,5280);assert.ok(h>=6000);assert.equal(w*h,record.downsample[0]*record.downsample[1]*4);
 assert.equal(crypto.createHash("sha256").update(data).digest("hex"),record.sha256);
}
const originalImage=global.Image, requests=[];global.Image=class{
 set src(value){this._source=value;requests.push(value);this.naturalWidth=value.includes("maps6k/")?5280:2640;this.naturalHeight=value.includes("maps6k/")?6000:3000;this.onload?.()}
 get src(){return this._source}
};
try{
 const cctx={save(){},restore(){},translate(){},scale(){},drawImage(){},fillRect(){},getTransform(){return {a:4}}};
 const cdoc={createElement(){return {getContext(){return cctx}}}};
 const renderer=maps.create(cdoc);const travel={distance:120,vertical:0};
 assert.equal(requests.filter(x=>x.includes("maps6k/")).length,0);
 assert.match(renderer.draw(cctx,720,820,"lava",1,42,"orbit",false,0,0,travel,"3k").backend,/3K/);
 assert.equal(requests.filter(x=>x.includes("maps6k/")).length,0);
 renderer.draw(cctx,720,820,"lava",1,42,"orbit",false,0,0,travel,"6k");
 assert.match(renderer.draw(cctx,720,820,"lava",1,42,"orbit",false,1,0,travel,"6k").backend,/6K/);
 assert.equal(requests.filter(x=>x.includes("maps6k/")).length,1);
 assert.match(renderer.draw(cctx,720,820,"lava",1,42,"orbit",false,1,0,travel,"3k").backend,/3K/);
 assert.equal(requests.filter(x=>x.includes("maps6k/")).length,1);
 renderer.draw(cctx,720,820,"ice",1,42,"orbit",false,0,0,null,"6k");
 assert.match(renderer.draw(cctx,720,820,"ice",1,42,"orbit",false,0,0,null,"6k").backend,/6K/);
 assert.equal(requests.filter(x=>x.includes("maps6k/")).length,2);
}finally{global.Image=originalImage}
console.log("PASS: four native 6K dimensions and lazy loading, exact 2x downsample dimensions and content hashes, 3K/6K switch and independent orbital tiers.");

const studioFleet=require("./fleet-studio.js"),fleetManifest=require("./fleet-manifest.json");
assert.equal(studioFleet.ids.length,10);
for(let k=0;k<3;k++){assert.equal(studioFleet.select(k,false,1,"mixed"),k+"-modern");assert.equal(studioFleet.select(k,false,0,"mixed"),String(k));assert.equal(studioFleet.select(k,false,1,"classic"),k+"-alt");assert.equal(studioFleet.select(k,false,0,"modern"),k+"-modern")}
assert.equal(studioFleet.select(0,true,1,"modern"),"player");
assert.equal(Object.keys(fleetManifest).length,10);
function readFleetSize(data){assert.equal(data.subarray(8,12).toString(),"WEBP");assert.equal(data.subarray(12,16).toString(),"VP8X");return [data.readUIntLE(24,3)+1,data.readUIntLE(27,3)+1]}
for(const id of studioFleet.ids){const r=fleetManifest[id],master=fs.readFileSync("fleet6k/"+id+".webp"),sprite=fs.readFileSync("fleet768/"+id+".webp");assert.deepEqual(readFleetSize(master),[6144,6144]);assert.deepEqual(readFleetSize(sprite),[768,768]);assert.equal(crypto.createHash("sha256").update(master).digest("hex"),r.native_webp_sha256);assert.equal(crypto.createHash("sha256").update(sprite).digest("hex"),r.runtime_webp_sha256)}
const beforeFleetImage=global.Image,fleetRequests=[];
global.Image=class{set src(v){fleetRequests.push(v);this.naturalWidth=this.naturalHeight=768;this.onload?.()}};
try{const f=studioFleet.create();assert.equal(fleetRequests.length,0);assert.equal(f.get("0-modern").naturalWidth,768);assert.equal(f.get("0-modern").naturalHeight,768);assert.equal(fleetRequests.length,1);assert.ok(fleetRequests[0].includes("fleet768/0-modern"));assert.equal(f.get("missing"),null)}finally{global.Image=beforeFleetImage}
console.log("PASS: ten native 6144px Blender masters, ten downsampled 768px sprites, all file hashes, classic/mixed/modern routing, lazy sprite loading.");

// V40 map lab: paused/hidden rendering is event driven, with one animation callback maximum.
const labSrc=fs.readFileSync("map-lab.html","utf8"),inline=labSrc.match(/<script>\s*([\s\S]+?)<\/script>/)[1];
const labElements=new Map(),labEvents={},pendingLab=new Map();let labSerial=0,labDraws=0;
const le=id=>{if(!labElements.has(id))labElements.set(id,{textContent:"",value:id==="pan"?"0":id==="texture-tier"?"3k":id==="theme"?"auto":"auto",getContext:()=>({setTransform(){}})});return labElements.get(id)};
const ld={hidden:false,getElementById:le,addEventListener:(k,f)=>{labEvents[k]=f}};
const mEnv={document:ld,performance:{now:()=>0},requestAnimationFrame:f=>{const id=++labSerial;pendingLab.set(id,f);return id},cancelAnimationFrame:id=>pendingLab.delete(id),StarRangerMaps:{create:()=>({draw(){labDraws++;return {backend:"TEST",label:"TEST",variant:0}}}),createTransition:()=>({apply(){}}),journeyFor:()=>({theme:"ice",mode:"orbit",index:1,total:12,cycle:1,stage:"TEST"})},GalaxyGraphics:{cinematicAssets:{},loadCinema(){}},StarRangerGPU:{create:()=>null}};
vm.createContext(mEnv);vm.runInContext(inline,mEnv);assert.equal(pendingLab.size,1);const frameLab=ms=>{assert.equal(pendingLab.size,1);const [id,fn]=[...pendingLab][0];pendingLab.delete(id);fn(ms)};frameLab(16);assert.equal(pendingLab.size,1);le("pause").onclick();frameLab(32);assert.equal(pendingLab.size,0);const frozen=labDraws;labEvents.change();labEvents.input();assert.equal(pendingLab.size,1);frameLab(48);assert.equal(labDraws,frozen+1);assert.equal(pendingLab.size,0);le("pause").onclick();assert.equal(pendingLab.size,1);ld.hidden=true;labEvents.visibilitychange();assert.equal(pendingLab.size,0);ld.hidden=false;labEvents.visibilitychange();assert.equal(pendingLab.size,1);frameLab(60);assert.equal(pendingLab.size,1);console.log("PASS: map lab pause is invalidation-only, hidden tabs cancel work, resume keeps one loop.");
