/* Environmental and physical-contact audio for 灯火未熄. No score or musical cues.
   scene: intro, home, warm, board. play(name,{kind,tier,strength}).
   weather: {gust:0..1, draft:boolean, strike:Winter.lightning output, serial:number}.
   The first pointer/key gesture unlocks sound. Sound control is persisted locally. */
const GameAudio=(()=>{
 const Audio=window.AudioContext||window.webkitAudioContext;
 const key='shelter-sound-muted-v1', limit=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
 let ctx=null, master, sfx, sky, wind, windLP, noise, air;
 let mode='intro', off=false, waking=null, lastSky=-10, lastBolt=-1, nextSide=0, gust=0, draft=false;
 const last={};
 try{off=localStorage.getItem(key)==='1';}catch{}
 function randGen(seed){return ()=>{seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296;};}
 function gain(v=0){const a=ctx.createGain();a.gain.value=v;return a;}
 function filter(type,hz,q=.7){const v=ctx.createBiquadFilter();v.type=type;v.frequency.value=Math.max(12,hz);v.Q.value=q;return v;}
 function param(p,v,t,k=.08){p.cancelScheduledValues(t);p.setTargetAtTime(v,t,k);}
 function makeNoise(){
  const r=randGen(85312), frames=Math.floor(ctx.sampleRate*4.09);
  const b=ctx.createBuffer(1,frames,ctx.sampleRate), data=b.getChannelData(0);
  let low=0, slow=0;
  for(let j=0;j<frames;j++){const w=2*r()-1;low=.967*low+.198*w;slow=.996*slow+.043*w;data[j]=limit(.38*w+.40*low+.22*slow,-1,1);}
  return b;
 }
 function apply(t=ctx?.currentTime??0,instant=false){
  if(!ctx)return;
  param(master.gain,off||document.hidden?0:.79,t,instant?.015:.06);
  param(sky.gain,mode==='board'?.42:mode==='intro'?.53:1,t,.25);
 }
 function init(){
  if(!Audio)return;
  ctx=new Audio();
  master=gain();sfx=gain(.81);sky=gain();
  const peak=ctx.createDynamicsCompressor();peak.threshold.value=-11;peak.knee.value=13;peak.ratio.value=6;peak.attack.value=.005;peak.release.value=.19;
  sfx.connect(master);sky.connect(master);master.connect(peak);peak.connect(ctx.destination);
  noise=makeNoise();
  air=ctx.createBufferSource();air.buffer=noise;air.loop=true;
  windLP=filter('lowpass',218,.59);const hp=filter('highpass',46);wind=gain(.018);
  air.connect(hp);hp.connect(windLP);windLP.connect(wind);wind.connect(sky);air.start();
  apply();
 }
 async function unlock(){
  if(!Audio)return false;
  if(waking)return waking;
  try{if(!ctx)init();}catch{return false;}
  if(ctx.state==='running'){start();return true;}
  try{waking=Promise.resolve(ctx.resume()).then(()=>{if(ctx.state==='running'){start();return true;}return false;}).catch(()=>false);}
  catch{return false;}
  try{return await waking;}finally{waking=null;}
 }
 function start(){apply();}
 function scene(name){if(['intro','home','warm','board'].includes(name)){mode=name;apply();}}
 function setMuted(value){
  off=!!value;
  try{localStorage.setItem(key,off?'1':'0');}catch{}
  if(ctx)apply(ctx.currentTime,true);
  if(!off)void unlock();
  return off;
 }
 function toggle(){return setMuted(!off);}
 function muted(){return off;}
 function wire(g,dst){g.connect(dst);}
 function env(a,t,amp,attack,hold,tail){
  a.setValueAtTime(.00001,t);
  a.linearRampToValueAtTime(Math.max(.000012,amp),t+attack);
  if(hold>0)a.setValueAtTime(Math.max(.000012,amp*.83),t+attack+hold);
  a.exponentialRampToValueAtTime(.00001,t+attack+hold+tail);
 }
 function voice(t,hz,amp,len,{type='sine',end=hz,attack=.007,hold=0,dst=sfx,wet=0,cut=2600}={}){
  if(!ctx)return;
  const o=ctx.createOscillator(), g=gain();
  o.type=type;o.frequency.setValueAtTime(hz,t);
  if(end!==hz)o.frequency.exponentialRampToValueAtTime(Math.max(12,end),t+Math.max(.018,len*.77));
  o.connect(g);env(g.gain,t,amp,attack,hold,len);
  if(type!=='sine'){const lp=filter('lowpass',cut);g.connect(lp);wire(lp,dst,wet);}else wire(g,dst,wet);
  o.start(t);o.stop(t+attack+hold+len+.028);
 }
 function burst(t,amp,len,{low=1600,high=125,attack=.004,hold=0,dst=sfx,peak=0}={}){
  const b=ctx.createBufferSource(),vol=gain(),lp=filter('lowpass',low),hp=filter('highpass',high);
  b.buffer=noise;b.loop=len+hold>2.9;b.connect(lp);lp.connect(hp);
  if(peak){const p=filter('peaking',peak,1.2);p.gain.value=6;hp.connect(p);p.connect(vol);}
  else hp.connect(vol);
  env(vol.gain,t,amp,attack,hold,len);wire(vol,dst);
  nextSide=(nextSide+.417)%1;b.start(t,nextSide);b.stop(t+attack+hold+len+.025);
 }
 function roll(t,amps,hz=[48,35,21],time=[0,.29,.64]){
  for(let j=0;j<hz.length;j++){
   const p=t+time[j];voice(p,hz[j]*1.21,amps*(.98-j*.18),.8+j*.54,{type:j===0?'triangle':'sine',end:hz[j],attack:.043+j*.03,cut:180});
  }
  burst(t+.025,amps*.91,2.7,{low:373,high:28,attack:.055,hold:.32,dst:sky});
  burst(t,amps*.48,.66,{low:1050,high:85,attack:.011,dst:sky});
 }
 function S(name,opts={}){
  if(!ctx||ctx.state!=='running'||off||document.hidden||typeof name!=='string')return false;
  const t=ctx.currentTime+.009, gap=name==='step'?.15:name==='thunder'?1.35:name==='merge'?.071:.043;
  if(t-(last[name]??-100)<gap)return false;last[name]=t;
  const k=String(opts.kind??'').toLowerCase(), tier=limit(Number(opts.tier)||1,1,8), strength=limit(Number(opts.strength)||.65,.1,1);
  const glass=/glass|water|bottle|饮|水/.test(k), metal=/metal|can|power|elect|battery|罐|电|灯/.test(k), fabric=/cloth|med|blanket|毯|医|药/.test(k);
  switch(name){
   case 'ui':
    burst(t,.044,.065,{low:2850,high:775});break;
   case 'dialogue':
    burst(t,.074,.15,{low:3550,high:460});burst(t+.038,.039,.15,{low:2700,high:710});break;
   case 'pickup':
    burst(t,.090,.075,{low:fabric?3900:4500,high:glass?1350:520});
    burst(t+.014,.037,.06,{low:1600,high:215,peak:glass?875:metal?1045:449});break;
   case 'drop': {
    burst(t,fabric?.105:.13,.12,{low:fabric?3200:1450,high:fabric?440:50});
    if(glass||metal)burst(t+.014,.06,.10,{low:2150,high:615,peak:glass?1050:1230});break;
   }
   case 'reject':
    burst(t,.068,.12,{low:530,high:95,peak:180});break;
   case 'generate':
    burst(t,.109,.20,{low:2590,high:170,peak:740});
    burst(t+.058,.051,.123,{low:1380,high:190,peak:418});break;
   case 'merge': {
    const weight=tier>=2?1:.74;
    burst(t,.121*weight,.088,{low:fabric?1800:metal?3950:2650,high:fabric?180:780});
    burst(t+.025,.082*weight,.15,{low:fabric?960:1650,high:85,peak:glass?775:metal?1100:397});
    if(tier>=2)burst(t+.071,.047,.12,{low:1730,high:180,peak:520});break;
   }
   case 'delivery':
    burst(t,.118,.13,{low:1780,high:96,peak:482});burst(t+.081,.091,.105,{low:3500,high:675});break;
   case 'install':
    burst(t,.133,.17,{low:1270,high:68,peak:241});burst(t+.21,.113,.114,{low:2720,high:860,peak:1420});break;
   case 'power':
    burst(t,.138,.065,{low:3700,high:510,peak:1430});
    burst(t+.088,.098,.16,{low:837,high:65,peak:151});break;
   case 'win':
    burst(t,.117,.19,{low:1820,high:100});burst(t+.076,.064,.08,{low:2100,high:548});break;
   case 'step':
    burst(t,.065,.115,{low:550,high:58});break;
   case 'thunder':
    roll(t+.012, mode==='board'?strength*.19:strength*.255);break;
   default:return false;
  }
  return true;
 }
 function weather(data={}){
  gust=limit(Number(data.gust)||0);
  if(typeof data.draft==='boolean')draft=data.draft;
  if(!ctx||ctx.state!=='running')return;
  const t=ctx.currentTime;
  if(t-lastSky>.17){
   lastSky=t;
   param(wind.gain,(draft?.071:.025)*(1+gust*.89),t,.17);
   param(windLP.frequency,(draft?346:215)+gust*(draft?365:112),t,.20);
  }
  const bolt=typeof data.strike==='object'?data.strike?.bolt:data.strike;
  if(bolt>.08&&Number.isInteger(data.serial)&&data.serial>=0&&data.serial!==lastBolt){
   lastBolt=data.serial;
   if(off||document.hidden)return;
   roll(t+.40,mode==='board'?.096:.14,[56,38,26],[0,.37,.81]);
  }
 }
 function activate(){if(!off)void unlock();}
 document.addEventListener('pointerdown',activate,{passive:true,capture:true});
 document.addEventListener('pointerup',activate,{passive:true,capture:true});
 document.addEventListener('keydown',activate,true);
 document.addEventListener('visibilitychange',()=>{
  if(!ctx)return;
  if(document.hidden)apply();
  else {apply();if(!off)void unlock();}
 });
 return {unlock,scene,play:S,weather,muted,setMuted,toggle};
})();
