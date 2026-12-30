(function(root){"use strict";
// Original procedural science-fiction sound design. No samples, streamed assets or music.
class GalaxySound{
 constructor(AudioClass=root.AudioContext||root.webkitAudioContext,random=Math.random){this.AudioClass=AudioClass;this.random=random;this.enabled=true;this.ctx=null;this.master=null;this.noise=null;this.voices=0;this.maxVoices=32;this.limiter=null;this.lastCue=new Map();this.level=.57}
 unlock(){if(!this.enabled||!this.AudioClass)return false;try{if(!this.ctx){
   this.ctx=new this.AudioClass();const c=this.ctx;this.master=c.createGain();this.master.gain.value=this.level;
   if(typeof c.createDynamicsCompressor==="function"){this.limiter=c.createDynamicsCompressor();this.limiter.threshold.value=-16;this.limiter.knee.value=12;this.limiter.ratio.value=6;this.limiter.attack.value=.006;this.limiter.release.value=.15;this.master.connect(this.limiter);this.limiter.connect(c.destination)}
   else this.master.connect(c.destination);
   this.noise=c.createBuffer(1,Math.round(c.sampleRate*1.2),c.sampleRate);const a=this.noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=this.random()*2-1;
 }if(this.ctx.state==="suspended"){const p=this.ctx.resume();if(p&&p.catch)p.catch(()=>{})}return true}catch{return false}}
 setEnabled(v){this.enabled=!!v;if(this.master)this.master.gain.setTargetAtTime(v?this.level:0,this.ctx.currentTime,.025);if(v)this.unlock()}
 // Small stereo spread is optional. Every node is removed when its scheduled cue ends.
 route(input,pan){const c=this.ctx;if(typeof c.createStereoPanner==="function"&&pan){const p=c.createStereoPanner();p.pan.value=Math.max(-.72,Math.min(.72,pan));input.connect(p);p.connect(this.master);return p}input.connect(this.master);return null}
 release(source,nodes){this.voices++;let ended=false;source.onended=()=>{if(ended)return;ended=true;this.voices=Math.max(0,this.voices-1);for(const n of [source,...nodes])if(n&&typeof n.disconnect==="function")try{n.disconnect()}catch{}}}
 tone(from,to,dur,amp,type="sine",delay=0,pan=0,attack=.006){if(this.voices>=this.maxVoices||dur<=0||amp<=0)return;
   const c=this.ctx,t=c.currentTime+delay,o=c.createOscillator(),v=c.createGain(),j=.94+.12*this.random();o.type=type;o.frequency.setValueAtTime(Math.max(25,from*j),t);o.frequency.exponentialRampToValueAtTime(Math.max(25,to*j),t+dur);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(Math.max(.0002,amp),t+Math.min(dur*.35,attack));v.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(v);const p=this.route(v,pan);this.release(o,[v,p]);o.start(t);o.stop(t+dur+.01);
 }
 burst(dur,amp,from,to=130,filter="lowpass",delay=0,pan=0,q=.9){if(this.voices>=this.maxVoices||amp<=0)return;
   const c=this.ctx,t=c.currentTime+delay,b=c.createBufferSource(),f=c.createBiquadFilter(),v=c.createGain();b.buffer=this.noise;f.type=filter;if(f.Q)f.Q.value=q;f.frequency.setValueAtTime(Math.max(30,from),t);f.frequency.exponentialRampToValueAtTime(Math.max(30,to),t+dur);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(amp,t+Math.min(.004,dur*.2));v.gain.exponentialRampToValueAtTime(.0001,t+dur);b.connect(f);f.connect(v);const p=this.route(v,pan);this.release(b,[f,v,p]);b.start(t,this.random()*Math.max(0,1.12-dur));b.stop(t+dur)
 }
 play(event){if(!this.enabled||!this.ctx||this.ctx.state!=="running"||typeof event!=="string")return false;try{
   const [cue,variant=""]=event.split(":"),k=Number(variant)||0,t=this.ctx.currentTime,previous=this.lastCue.get(cue);
   const wait={hit:.045,enemy:.035,dive:.08,explode:.045}[cue]||0;if(wait&&previous!==undefined&&t-previous<wait)return false;
   this.lastCue.set(cue,t);
   const pan=(this.random()-.5)*.7;
   // The rapid cues use a smaller budget, reserving voice capacity for collisions and transitions.
   if(this.voices>=26&&["laser","enemy","dive","hit"].includes(cue))return false;
   switch(cue){
    case "laser":
      if(variant==="multi"){this.tone(1700,560,.10,.115,"triangle",0,-.3);this.tone(2100,770,.09,.085,"sine",.008,.3);this.tone(370,130,.10,.065,"sine")}
      else if(variant==="heavy"){this.tone(820,155,.14,.15,"sawtooth");this.tone(2480,620,.075,.065,"triangle");this.tone(130,45,.12,.09)}
      else{this.tone(1780,430,.087,.18,"triangle");this.tone(2850,860,.043,.041,"sine");this.burst(.045,.04,3600,850,"bandpass",0,0,2)}break;
    case "enemy":
      if(k===0){this.tone(760,285,.10,.14,"sine",0,pan);this.tone(1420,430,.083,.04,"triangle",.014,-pan)}
      else if(k===1){this.tone(270,80,.16,.13,"sawtooth",0,pan);this.tone(125,42,.21,.07,"sine");this.burst(.13,.07,920,110,"lowpass",0,pan)}
      else{this.tone(510,105,.24,.11,"square",0,pan);this.tone(910,245,.19,.065,"triangle",.028,-pan);this.tone(115,48,.26,.06)}break;
    case "dive":
      if(k===0){this.tone(480,1280,.25,.10,"triangle",0,pan,.045);this.burst(.22,.065,1550,440,"bandpass",0,-pan)}
      else if(k===1){this.tone(85,290,.30,.14,"sawtooth",0,pan,.035);this.burst(.25,.08,400,180,"lowpass",0,-pan)}
      else{this.tone(130,880,.26,.12,"triangle",0,pan,.035);this.tone(195,620,.31,.06,"sine",.012,-pan,.045);this.burst(.28,.045,1800,500,"bandpass",0,pan)}break;
    case "hit":
      this.burst(.055,.16,3900-500*k,700,"bandpass",0,pan,1.8);this.tone(1050-250*k,450-90*k,.065,.11,"triangle",0,pan);break;
    case "explode":
      if(k===0){this.burst(.20,.24,2800,220,"lowpass",0,pan);this.tone(190,45,.22,.16);this.tone(660,160,.11,.05,"triangle",.02,-pan)}
      else if(k===1){this.burst(.40,.28,1950,100);this.tone(110,34,.36,.24,"sine");this.burst(.18,.085,4200,450,"bandpass",.06,pan);this.tone(350,71,.2,.10,"triangle",.04,-pan)}
      else{this.burst(.46,.30,2700,100);this.tone(87,31,.48,.27);this.tone(640,115,.20,.10,"sawtooth",.013,pan);this.burst(.22,.12,6000,450,"bandpass",.11,-pan);this.tone(210,41,.33,.07,"triangle",.06)}break;
    case "damage":this.burst(.43,.32,3200,100);this.tone(120,31,.42,.26,"triangle");this.tone(520,80,.22,.11,"square",.025);break;
    case "shield":this.tone(1360,310,.20,.17,"sine");this.tone(730,1190,.22,.095,"triangle",.035,.28);this.burst(.18,.095,2200,900,"bandpass",0,-.26,2.2);break;
    case "boss":
      if(variant==="arrival"){this.burst(.72,.13,420,70,"lowpass");this.tone(72,38,.55,.17,"triangle");this.tone(160,92,.35,.08,"sine",.10)}
      else if(variant==="phase"){this.burst(.30,.11,1500,300,"bandpass");this.tone(310,112,.29,.095,"triangle")}
      else if(variant==="pulse"){this.tone(480,190,.18,.085,"triangle");this.burst(.12,.045,1500,380,"bandpass")}
      else if(variant==="defeat"){this.burst(.65,.25,3600,80,"lowpass");this.tone(96,35,.50,.18,"triangle")}
      else return false;break;
    case "launch":this.burst(.44,.10,360,160,"lowpass");this.tone(88,470,.38,.14,"triangle",0,0,.07);this.tone(210,1240,.32,.075,"sine",.08);break;
    case "clear":this.tone(320,710,.19,.13,"sine");this.tone(630,1240,.29,.14,"triangle",.105);this.tone(1120,750,.34,.065,"sine",.22);break;
    case "win":this.tone(185,420,.35,.16,"triangle");this.tone(390,890,.34,.12,"sine",.12);this.tone(720,1440,.44,.13,"triangle",.24);this.burst(.28,.06,2000,650,"bandpass",.25);break;
    case "upgrade":
      if(variant==="shield"){this.tone(550,1120,.23,.15,"sine");this.tone(1120,410,.27,.075,"triangle",.06)}
      else if(variant==="speed"||variant==="fire"){this.tone(230,1400,.26,.135,"triangle");this.burst(.18,.08,1400,290,"bandpass",.025)}
      else if(variant==="hull"||variant==="supply"){this.tone(135,420,.16,.15,"triangle");this.tone(420,690,.20,.14,"sine",.10);this.burst(.06,.07,2700,600,"bandpass",.18)}
      else{this.tone(330,1040,.18,.15,"triangle");this.tone(720,1430,.21,.095,"sine",.11)}break;
    case "lost":this.tone(380,65,.58,.17,"triangle");this.tone(180,30,.60,.15,"sine",.06);this.burst(.32,.06,550,80,"lowpass",.06);break;
    default:return false;
   }return true;
 }catch{return false}}
}
if(typeof module!=="undefined"&&module.exports)module.exports=GalaxySound;else root.GalaxySound=GalaxySound;
})(typeof globalThis!=="undefined"?globalThis:this);
