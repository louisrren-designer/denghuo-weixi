const fs=require('node:fs'),a=require('node:assert/strict'),vm=require('node:vm'),T=require('./vendor/three.cjs');
const load=file=>fs.readFileSync(file,'utf8');
const pack=JSON.parse(load('lin-ao.json'));
const [Model,Room]=vm.runInNewContext('const LIN_AO='+JSON.stringify(pack)+';const HUMAN_HEADS='+load('resident-heads.json')+';'+load('residents-model.js')+';'+load('residents.js')+';[ResidentModel,RoomResidents]',{atob});
const actor=Model.create(T,'lina');
const keys=new Set();
actor.root.traverse(o=>{
 if(!o.isMesh)return;
 const v=o.geometry.attributes, key=o.material.name+'-'+v.position.count;
 a.ok(!keys.has(key));keys.add(key);
 a.equal(Buffer.from(pack[key],'base64').length,v.position.count);
 for(const field of ['uv','normal','position','color']){
  a.equal(v[field].count,v.position.count);a.ok(v[field].array.every(Number.isFinite));
 }
});
a.equal(keys.size,Object.keys(pack).length);
a.ok(actor.triangles<44000);actor.dispose();
const world=new T.Scene(),crew=Room.create(T,world);
crew.update(Room.people({built:[]},[]));
for(const theta of [-1.86,-.97,0,.97,1.86]){
 crew.draw({eye:[-.89+Math.sin(theta+.25),1.4,1.13+Math.cos(theta+.25)],t:0,active:false,compare:false,backup:1});
 const model=world.children.find(c=>c.userData.kind==='resident-mesh');
 const box=new T.Box3().setFromObject(model,true);
 a.ok(Math.abs(box.min.y-.036)<.001);
 a.ok(Math.abs(box.max.y-box.min.y-1.65)<.0001);
 a.equal(crew.hits()[0].id,'resident:lina');
}
crew.dispose();a.equal(world.children.length,0);
console.log('PASS 林姨模型，'+actor.triangles+' 个三角面，'+keys.size+' 个批次，遮蔽数据、5 个观察角度、身高、脚底落点与点击区');
