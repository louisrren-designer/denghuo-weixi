const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),T=require('./vendor/three.cjs');
const load=file=>fs.readFileSync(file,'utf8');
const Room=vm.runInNewContext('const LIN_AO='+load('lin-ao.json')+';const HUMAN_HEADS='+load('resident-heads.json')+';'+load('residents-model.js')+';'+load('residents.js')+';RoomResidents',{atob});
const scene=new T.Scene(),cast=Room.create(T,scene);
const crowd=Room.people({built:['power','water']},['intro','draft','reunion']);
cast.update(crowd);
const actors=scene.children.filter(v=>v.userData.kind==='resident-mesh');
const [lin,child,zhou]=actors;
const frame=(t,active=true)=>{cast.draw({eye:[-.22,1.55,5.23],active,t,compare:false,backup:1});scene.updateMatrixWorld()};
frame(0,false);
const feet=actors.map(o=>o.children[0].matrixWorld.clone());
actors.forEach((o,i)=>{
 const box=new T.Box3().setFromObject(o,true),h=box.max.y-box.min.y;
 assert.ok(Math.abs(h-crowd[i].h)<.0002);
 assert.ok(Math.abs(box.min.y-(i<2?.036:-.005))<.0002);
 o.traverse(mesh=>{if(mesh.isMesh)for(const m of mesh.geometry.morphAttributes.position||[])assert.ok(m.array.every(Number.isFinite))});
});
const upper=lin.children[1],head=upper.children[0],eyes=head.children.find(o=>o.material?.name==='eyes');
const hand=upper.children.find(o=>o.material?.name==='hands-neck');
const probe=()=>hand.getVertexPosition(51,new T.Vector3()),from=probe(),neutralYaw=head.rotation.y;
frame(1390);assert.ok(eyes.morphTargetInfluences[0]>.9);
frame(2410);assert.ok(probe().distanceTo(from)>.042);assert.ok(head.rotation.x>.15);
frame(6770);assert.ok(head.rotation.y-neutralYaw>.51);
for(let i=0;i<300;i++){
 frame(i*62);
 actors.forEach((o,k)=>assert.ok(o.children[0].matrixWorld.equals(feet[k])));
 assert.equal(cast.hits().length,3);
}
frame(2210,false);assert.ok(probe().equals(from));assert.equal(eyes.morphTargetInfluences[0],0);
cast.dispose();assert.equal(scene.children.length,0);
console.log('PASS 身高与落脚、眨眼、手腕位移、侧望、300 个动作采样、减弱动态和资源释放');
