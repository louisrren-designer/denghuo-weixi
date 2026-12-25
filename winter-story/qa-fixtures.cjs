const fs=require('fs');
const p='dist/',s=fs.readFileSync(p+'index.html','utf8');
function seeds(built,seen,tokens=2){
 return s.replace('House.read(houseStorage), saveHouse','('+JSON.stringify({built,tokens,component:0,seen:!!seen.length})+'), saveHouse').replace('LinaDialogue.read(houseStorage);',JSON.stringify(seen)+';');
}
function page(id,src,w,h,css,storage){
 fs.writeFileSync(p+id+'.html','<!doctype html><meta charset=utf-8><title>灯火未熄 QA</title><style>html{background:#121a20}iframe{display:block;border:0;margin:0 auto;'+css+'}</style><iframe title="game" '+(!storage?'sandbox="allow-scripts" ':'')+'src="/'+src+'" width="'+w+'" height="'+h+'"></iframe>');
}
const seed=['prologue','intro','reunion','shelter','draft'];
for(const [name,built,seen,w,h,tokens] of [
 ['qa-cast',['power','water'],seed,390,844],['qa-last-act',['power','water'],seed.slice(0,-1),390,844],['qa-complete',['power','water','window','food'],[...seed,'pantry','watch'],390,844],['qa-first',[],[],390,844],['qa-small',[],['prologue','intro'],320,568],['qa-materials',['power'],['prologue','intro','reunion'],320,568,0]
]){
 fs.writeFileSync(p+name+'-fixture.html',seeds(built,seen,tokens).replace('ctx=new Audio();','ctx=new Audio();document.body.dataset.audioContext=ctx.state; ctx.addEventListener("statechange",()=>document.body.dataset.audioContext=ctx.state);').replace('mode=name;apply();', 'mode=name;document.body.dataset.audioScene=mode;apply();').replace('peak.connect(ctx.destination);','peak.connect(ctx.destination); const analyser=ctx.createAnalyser(), audioFrame=new Float32Array(analyser.fftSize); peak.connect(analyser);setInterval(()=>{analyser.getFloatTimeDomainData(audioFrame);document.body.dataset.audioRms=Math.sqrt(audioFrame.reduce((a,v)=>a+v*v,0)/audioFrame.length).toFixed(6);},150);'));
 page(name,name+'-fixture.html',w,h,'',false);
}
let portrait=seeds(['power','water'],['prologue','intro','reunion','shelter','draft']);
portrait=portrait.replace('p:[-.22,1.55,5.23],look:[-.64,.35,-1.65]', 'p:[-.66,1.52,2.77],look:[-.89,1.29,1.13]');
fs.writeFileSync(p+'qa-portrait-fixture.html',portrait);
page('qa-portrait','qa-portrait-fixture.html',390,844,'',false);
const profile=portrait.replace('p:[-.66,1.52,2.77],look:[-.89,1.29,1.13]', 'p:[.42,1.56,1.95],look:[-.89,1.31,1.13]');
fs.writeFileSync(p+'qa-profile-fixture.html',profile);
page('qa-profile','qa-profile-fixture.html',390,844,'',false);
page('qa-resume','index.html',390,844,'',true);
// Dedicated browser-local QA keys, so a reload or reset never touches an ordinary playtest.
const storeTest=s.replaceAll("'shelter-", "'qa-1510-shelter-");
fs.writeFileSync(p+'qa-reload-fixture.html',storeTest);
page('qa-reload','qa-reload-fixture.html',390,844,'',true);
const rail=seeds(['power','water','window','food'],[...seed,'pantry','watch']).replace(
 's=RunStorage.read(houseStorage,G);',
 's=G.start(1000,0,8); for(let i=0;i<2;i++){s.orders=[];s.result={level:s.level};G.nextLevel(s);} s.cells[0]="chest"; s.cells[1]="harp";'
);
fs.writeFileSync(p+'qa-rail-fixture.html',rail);
page('qa-rail','qa-rail-fixture.html',320,568,'',false);
for(const [suffix,built,seen] of [
 ['draft',['power','water'],['prologue','intro','reunion','shelter']],
 ['ending',['power','water','window','food'],[...seed,'pantry','watch']]
]){
 const name='qa-compat-'+suffix;
 fs.writeFileSync(p+name+'-fixture.html',seeds(built,seen).replace('try{rig=Room3D.start(c,','try{throw new Error("QA: Graphics unavailable");rig=Room3D.start(c,'));
 page(name,name+'-fixture.html',320,568,'',false);
}
const fresh=s.replaceAll("'shelter-", "'qa-1610-shelter-");
fs.writeFileSync(p+'qa-fresh-fixture.html',fresh);
page('qa-fresh','qa-fresh-fixture.html',390,844,'',true);
const onResult=seeds(['power','water','window'],[...seed,'pantry'],0).replace(
 's=RunStorage.read(houseStorage,G);',
 's=G.start(1000,0,8); s.orders=[]; s.result={level:s.level};'
);
fs.writeFileSync(p+'qa-cleared-fixture.html',onResult);
page('qa-cleared','qa-cleared-fixture.html',320,568,'',false);
const nudger=rail.replace('s.cells[1]="harp";','s.cells[1]="harp"; s.cells[2]="harp"; let qi=3; for(const [k,n] of G.needs[s.orders.at(-1).recipe])for(let q=0;q<n;q++)s.cells[qi++]=k;');
fs.writeFileSync(p+'qa-nudge-fixture.html',nudger);
page('qa-nudge','qa-nudge-fixture.html',320,568,'',false);
