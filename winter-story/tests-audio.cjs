const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const doc={hidden:false,listeners:{},addEventListener(name,f){this.listeners[name]=f;}};
const storage=new Map();
let c,timer,id=0;
class Param{
 constructor(){this.value=0;}
 setValueAtTime(v,t){a.ok(Number.isFinite(v)&&t>=0);this.value=v;}
 setTargetAtTime(v,t,k){a.ok(t>=0&&k>0);this.value=v;}
 cancelScheduledValues(t){a.ok(t>=0);}
 linearRampToValueAtTime(v,t){this.setValueAtTime(v,t);}
 exponentialRampToValueAtTime(v,t){a.ok(v>0);this.setValueAtTime(v,t);}
}
class WebAudio{
 constructor(){Object.assign(this,{sampleRate:24000,state:'suspended',currentTime:0,destination:{},notes:[],buffers:[],resumeCount:0});c=this;}
 mk(type){const P=Param;return Object.assign({type,connect(n){a.ok(n);return n;},start:(t=0,offset=0)=>{a.ok(t>=0&&offset>=0);c.notes.push({type,t});},stop(t){a.ok(t>=0);}},Object.fromEntries(['gain','frequency','Q','threshold','knee','ratio','attack','release'].map(k=>[k,new P()])))}
 async resume(){this.resumeCount++;this.state='running';}
 createGain(){return this.mk('gain');}
 createOscillator(){return this.mk('tone');}
 createDynamicsCompressor(){return this.mk('limiter');}
 createBiquadFilter(){return this.mk('filter');}
 createConvolver(){return this.mk('reverb');}
 createBufferSource(){return this.mk('audio');}
 createBuffer(ch,n,sample){const d=Array.from({length:ch},()=>new Float32Array(n));const b={getChannelData(j){return d[j];},sample,n};this.buffers.push(b);return b;}
}
const audio=vm.runInNewContext(fs.readFileSync('game-audio.js','utf8')+'\nGameAudio',{window:{AudioContext:WebAudio},document:doc,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},setInterval:f=>{timer=f;return ++id;}});
(async()=>{
 a.equal(c,undefined);a.equal(audio.play('power'),false);
 await Promise.all([audio.unlock(),audio.unlock()]);a.equal(c.resumeCount,1);a.equal(id,0);
 a.equal(c.notes.length,1);a.equal(c.buffers.length,1);
 const intro=c.notes.length;audio.scene('board');c.currentTime=.25;
 a.equal(c.notes.length,intro,'scene change must not schedule music');
 for(const name of ['ui','dialogue','pickup','drop','reject','generate','merge','delivery','install','power','win','step','thunder']){
  c.currentTime+=.17;const before=c.notes.length;
  a.equal(audio.play(name,{kind:'water',tier:5}),true);
  a.ok(c.notes.length>before);if(name!=='thunder')a.ok(c.notes.slice(before).every(n=>n.type==='audio'));a.equal(audio.play(name),false);
 }
 c.currentTime+=2;
 let before=c.notes.length;audio.weather({gust:.43,draft:true,strike:{bolt:.52},serial:1});
 a.ok(c.notes.length>before);before=c.notes.length;
 audio.weather({gust:.50,draft:true,strike:{bolt:.70},serial:1});a.equal(c.notes.length,before);
 a.equal(audio.toggle(),true);a.equal(storage.get('shelter-sound-muted-v1'),'1');
 a.equal(audio.play('win'),false);audio.weather({strike:{bolt:.8},serial:2});a.equal(c.notes.length,before);
 a.equal(audio.toggle(),false);a.equal(storage.get('shelter-sound-muted-v1'),'0');
 audio.scene('warm');a.equal(c.notes.length,before,'warm scene has wind, no music');
 doc.hidden=true;doc.listeners.visibilitychange();a.equal(audio.play('ui'),false);
 doc.hidden=false;doc.listeners.visibilitychange();a.equal(audio.play('ui'),true);
 a.equal(audio.play('typo'),false);
 console.log('PASS unlock, no BGM across scenes, physical-only cues, thunder dedupe, mute and hidden tab');
})().catch(e=>{console.error(e);process.exitCode=1;});
