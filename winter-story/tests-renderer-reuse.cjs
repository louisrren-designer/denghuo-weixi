const fs=require('node:fs'),a=require('node:assert/strict'),vm=require('node:vm');
const buffers={created:0,rebuild:0,disposed:0};
const dc=new Proxy({},{get(o,k){return o[k]??(()=>{})},set(o,k,v){o[k]=v;return true}});
const backend={
 textCanvas:{height:1500,getContext(){return dc}},ui:{},rebuild(){buffers.rebuild++},
 dispose(){buffers.disposed++},contextAlive(){return true}
};
const canvas=new EventTarget();Object.assign(canvas,{dataset:{},style:{},isConnected:true});
const h={built:[],component:0};
const context={AbortController,performance,requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{},
 RoomLighting:{create(){buffers.created++;return backend}},canvas,h,a,buffers};
vm.runInNewContext(fs.readFileSync('quality.js','utf8')+'\n'+fs.readFileSync('walk.js','utf8')+'\n'+fs.readFileSync('room3d.js','utf8')+`
 const opts={house:h,mains:()=>false,activate(){}};
 const first=Room3D.start(canvas,opts);a.equal(canvas.dataset.renderReuse,'new');
 first.suspend();a.equal(buffers.disposed,0);a.equal(buffers.created,1);a.equal(buffers.rebuild,1);
 const again=Room3D.start(canvas,opts);a.equal(canvas.dataset.renderReuse,'reused');a.equal(canvas.dataset.renderSession,'2');
 a.equal(buffers.created,1);a.equal(buffers.rebuild,1);
 h.built.push('power');again.refresh();a.equal(buffers.rebuild,2);
 again.refresh();a.equal(buffers.rebuild,2);
 again.dispose();a.equal(buffers.disposed,1);
`,context);
console.log('PASS 返家复用同一个 WebGL 渲染器和相同场景网格，建设时才重建');
