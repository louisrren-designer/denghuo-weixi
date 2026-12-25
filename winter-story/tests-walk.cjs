// Run the actual meshes on a simulated clock across both window states.
const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),T=require('./vendor/three.cjs');
const load=f=>fs.readFileSync(f,'utf8');
const Room=vm.runInNewContext('const HUMAN_HEADS='+load('resident-heads.json')+';'+load('residents-model.js')+';'+load('residents.js')+';RoomResidents',{atob});
const scene=new T.Scene(),room=Room.create(T,scene),eye=[-.22,1.55,5.23];
const draw=(t,roam=true,active=true)=>{room.draw({eye,t,roam,active,compare:false});scene.updateMatrixWorld()};
const crew=Room.people({built:['power','water']},['reunion','draft']);room.update(crew);
const models=scene.children.filter(o=>o.userData.kind==='resident-mesh');
const probe=new T.Vector3(),low=[.036,.036,-.005];
const parts=models.map(o=>o.children[0].children.map(m=>[m.geometry.attributes.position,m.geometry.attributes.position.array.slice()]));
const range=[0,0,0],raised=[0,0,0],last=[],anchor=[];
let slide=0,clearance=Infinity,where='',gap=Infinity;
for(let i=0;i<960;i++){
 const t=i*1000/30;
 if(i===665){const q=Room.people({built:['power','water','window']},['reunion','draft']);room.update(q);last[2]=null;anchor[2]=null;}
 draw(t);const hits=room.hits();
 for(let k=0;k<3;k++){
  const o=models[k],v=o.position,h=hits[k];
  range[k]=Math.max(range[k],Math.hypot(v.x-crew[k].x,v.z-crew[k].z));
  if(last[k])a.ok(last[k].distanceTo(v)<.08);
  last[k]=v.clone();
  a.ok(Math.abs((h.lo[0]+h.hi[0])*.5-v.x)<1e-6);
  for(let j=0;j<k;j++)gap=Math.min(gap,v.distanceTo(models[j].position));
  const feet=[null,null];
  for(const [attr,rest] of parts[k]){
   for(let j=0;j<attr.count;j++){
    const y=rest[j*3+1];if(y>.81)continue;
    probe.fromBufferAttribute(attr,j).applyMatrix4(o.matrixWorld);
    const {x,z}=probe;
    a.ok(probe.y>=low[k]-.0001);
    const side=rest[j*3]<0?0:1;
    if(y<.009&&(!feet[side]||probe.y<feet[side].y-1e-6))feet[side]=probe.clone();
    const margin=k===2?Math.max(x-1.255,-2.81-z,z+1.67):Math.min(x+1.27,Math.max(-.617-x,x-.729,1.375-z,z-2.305));
    if(margin<clearance){clearance=margin;where=[k,i,x,probe.y,z].join(' ')}
   }
  }
  const floor=feet.map(f=>f.y-low[k]);
  a.ok(Math.min(...floor)<.0001,[i,k,floor,feet].join(" "));
  if(Math.max(...floor)>.02)raised[k]++;
  for(let j=0;j<2;j++)if(anchor[k]?.[j]&&floor[j]<.0001&&anchor[k][j].y-low[k]<.0001)slide=Math.max(slide,feet[j].distanceTo(anchor[k][j]));
  anchor[k]=feet;
 }
 if(i===85){const before=JSON.stringify(room.hits());draw(t+15,false);a.equal(JSON.stringify(room.hits()),before)}
}
console.log({clearance,where,slide,range,raised,gap});
a.ok(raised.every(n=>n>24)&&range.every(d=>d>.58)&&clearance>.005&&slide<.002&&gap>.61);
draw(35000,false,false);for(const [i,o] of models.entries())for(const [attr,rest] of parts[i])a.deepEqual(attr.array,rest);
room.dispose();a.equal(scene.children.length,0);
