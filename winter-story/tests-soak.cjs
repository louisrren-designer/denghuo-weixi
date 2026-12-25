#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),a=require('node:assert/strict');
const G=require('../game.js');
const [H,F,R,D]=vm.runInNewContext(['house-model.js','free-mode.js','run-storage.js'].map(p=>fs.readFileSync(__dirname+'/'+p,'utf8')).join('\n;\n')+'\n'+fs.readFileSync(__dirname+'/dialogue.js','utf8').split('const linaSeen=')[0]+'\n[House,FreeSupply,RunStorage,LinaDialogue]');
const stopAt=Date.parse(process.argv[2]||''),logPath=process.argv[3],start=Date.now();
const stats={startedAt:new Date(start).toISOString(),checkedAt:null,status:'running',passes:0,levels:0,deliveries:0,reloads:0,stockMoves:0,chapterRuns:0,failures:[]};
const inverse=Object.fromEntries(Object.entries(G.upgrade).map(([f,t])=>[t,f]));
function log(status){stats.status=status;stats.checkedAt=new Date().toISOString();if(logPath){fs.writeFileSync(logPath+'.tmp',JSON.stringify(stats,null,2)+'\n');fs.renameSync(logPath+'.tmp',logPath);}else console.log(JSON.stringify(stats));}
function once(seed){
 const map=new Map(),store={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 let board=G.start(1000,0), home=H.read(store), ids=D.read(store), deliveries=0,reloads=0,stocks=0;
 const clear=(key,n)=>a.equal(G.count(board,key),n);
 const count=k=>G.count(board,k);
 const reload=()=>{
  const wanted=Array.from(board.orders,o=>o.until);
  R.save(store,board);board=R.read(store,G);a.ok(board);
  a.deepEqual(Array.from(board.orders,o=>o.until),wanted);reloads++;
 };
 const doFree=fn=>{const wallet=board.wallet,w=board.spent,r=F.use(board,fn);a.equal(board.wallet,wallet);a.equal(board.spent,w);return r;};
 const narrate=(name,near=false)=>{
  if(name!=='prologue')a.equal(D.next(home,ids,near),name);
  D.finish(store,ids,name);ids=D.read(store);a.ok(ids.includes(name));
 };
 a.equal(D.opening(ids),'prologue');narrate('prologue');narrate('intro');
 const base=G.route('harp')[0];
 const l=doFree(()=>G.generate(board,board.cells.indexOf(base))).loc;G.stock(board,l,0);stocks++;
 reload();a.equal(board.stock[0],'harp');G.retrieve(board,0);stocks++;
 doFree(()=>G.unlock(board));reload();a.equal(board.capacity,9);
 function make(k,keep){
  const prev=inverse[k];
  if(!prev){
   if(!board.cells.includes(null)){
    const i=board.cells.findIndex(x=>x&&!G.isTool(x)&&count(x)>(keep.get(x)||0));
    a.ok(i>=0);doFree(()=>G.remove(board,i));
   }
   const gen=G.route(k)[0];doFree(()=>G.generate(board,board.cells.indexOf(gen)));return;
  }
  const retain=keep.get(prev)||0;
  while(count(prev)<retain+2)make(prev,keep);
  const slots=board.cells.flatMap((x,i)=>x===prev?[i]:[]).slice(retain,retain+2);
  a.ok(G.move(board,slots[0],slots[1]));
 }
 function finishOrder(o,now){
  const keep=new Map(G.needs[o.recipe]);
  for(const [k,n] of keep)while(count(k)<n)make(k,keep);
  a.ok(G.valid(board,o));
  const before=G.needs[o.recipe].map(([k,n])=>[k,count(k)-n]);
  const timed=G.timeLeft(o,now)>0;G.deliver(board,o.id,now);
  const gained=F.delivery(home,o,timed,H);H.save(store,home);home=H.read(store);
  before.forEach(([k,n])=>clear(k,n));deliveries++;reload();
  if(board.pending){a.equal(board.progress,3);a.ok(G.claim(board));reload();while(board.queued.length){if(!board.cells.includes(null)){const i=board.cells.findIndex(k=>k&&!G.isTool(k));doFree(()=>G.remove(board,i));}G.drop(board);}reload();}
  return gained;
 }
 const n=5+seed%8;
 for(let lvl=1;lvl<=n;lvl++){
  a.equal(board.level,lvl);
  const initial=Array.from(board.orders);
  const listed=seed%2?initial.slice().reverse():initial;
  for(const o of listed){
   const now=o.type==='tip'?(seed%3?o.until-2000:o.until+2000):Date.now();
   const prize=finishOrder(o,now);
   if(lvl===1&&H.electrical(o)){a.equal(prize.gain,'电源组件');a.equal(H.build(home,'power'),'ok');narrate('reunion');}
   if(lvl===1&&home.tokens&&home.built.includes('power')&&!home.built.includes('water')){
    a.equal(H.build(home,'water'),'ok');narrate('shelter');a.equal(D.next(home,ids,false),null);narrate('draft',true);
   }
   if(lvl>=2&&home.tokens&&home.built.includes('water')&&!home.built.includes('window')){a.equal(H.build(home,'window'),'ok');narrate('pantry');}
   else if(lvl>=2&&home.tokens&&home.built.includes('window')&&!home.built.includes('food')){a.equal(H.build(home,'food'),'ok');narrate('watch');}
  }
  a.equal(board.result.level,lvl);a.equal(board.orders.length,0);
  if(lvl<n){a.ok(G.nextLevel(board));reload();}
 }
 a.equal(ids.length,7);a.equal(home.built.length,4);a.equal(D.opening(ids),null);
 H.save(store,home);R.reset(store);D.reset(store,ids);H.reset(store,home);
 a.equal(R.read(store,G),null);a.equal(D.opening(D.read(store)),'prologue');a.equal(H.read(store).built.length,0);
 Object.assign(stats,{passes:stats.passes+1,levels:stats.levels+n,deliveries:stats.deliveries+deliveries,reloads:stats.reloads+reloads,stockMoves:stats.stockMoves+stocks,chapterRuns:stats.chapterRuns+1});
}
function tick(){
 try{once(stats.passes);const finished=!Number.isFinite(stopAt)||Date.now()>=stopAt;if(finished){log('passed');return;}log('running');setTimeout(tick,Math.min(8000,Math.max(0,stopAt-Date.now())));}
 catch(e){stats.failures.push(String(e.stack||e));log('failed');process.exitCode=1;}
}
tick();
