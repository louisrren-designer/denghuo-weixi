// Run the production animation with the camera following from both sides
// and straight ahead. All distances are measured in upper-body coordinates.
const fs=require('fs'),vm=require('vm'),a=require('node:assert/strict'),T=require('./vendor/three.cjs');
const load=f=>fs.readFileSync(f,'utf8');
const Room=vm.runInNewContext('const HUMAN_HEADS='+load('resident-heads.json')+';'+load('residents-model.js')+';'+load('residents.js')+';RoomResidents',{atob});
const scene=new T.Scene(),cast=Room.create(T,scene);
const crew=Room.people({built:['power']},['reunion','draft']).slice(1);
cast.update(crew);
const actors=scene.children.filter(o=>o.userData.kind==='resident-mesh'),v=new T.Vector3();
const rest=actors.map(o=>o.children[1].children[0].children.find(q=>q.material?.name==="face-neck").geometry.attributes.position.clone());
for(const [i,{id,x,z}] of crew.entries()){
 const kid=id==='child',upper=actors[i].children[1],head=upper.children[0];
 const face=head.children.find(o=>o.material.name==='face-neck');
 const pos=face.geometry.attributes.position;
 const neck=[],jaw=[],rim=[],prop=[],edge=new Set(),index=face.geometry.index.array;
 for(let j=0;j<index.length;j++){
  const p=index[j],q=index[j%3===2?j-2:j+1],key=p*65536+q;
  if(!edge.delete(q*65536+p))edge.add(key);
 }
 for(const key of edge)neck.push(Math.floor(key/65536));
 a.equal(neck.length,kid?56:58);
 for(let j=0;j<pos.count;j++){
  v.fromBufferAttribute(rest[i],j);
  if(v.z>.036&&v.y<-.065&&v.y>-.114)jaw.push(j);
 }
 for(const o of upper.children.filter(o=>o.isMesh)){
  const g=o.geometry;
  for(let j=0;j<g.attributes.position.count;j++){
   v.fromBufferAttribute(g.attributes.position,j);
   if(o.material.name==='wrap'||o.material.name==='knit'){
    a.ok(!g.morphAttributes.position);
    rim.push(v.clone());
   }
   if(o.material.name==='flask')prop.push(j);
  }
 }
 const scarfZ=Math.max(...rim.map(v=>v.z)),scarfY=Math.max(...rim.map(v=>v.y));
 const flask=upper.children.find(o=>o.material?.name==='flask');
 a.ok(jaw.length>0&&rim.length>100&&(!kid||prop.length));
 const high=rim.filter(p=>p.y>scarfY-.058);
 const dt=1000/60,period=kid?9650:13100;
 let chin=1,hidden=1,clear=1,frames=0;
 for(const dx of [-10,0,10])for(let ms=0;ms<=period+dt;ms+=dt){
  cast.draw({eye:[x+dx,1.56,z+2],t:ms,active:true,compare:false});
  head.updateMatrix();frames++;
  for(const j of neck){
   v.fromBufferAttribute(pos,j).applyMatrix4(head.matrix);
   a.ok(Math.abs(v.x)<.080&&Math.abs(v.z)<.090&&v.y<1.33,'exposed cut edge');
   hidden=Math.min(hidden,1.33-v.y);
  }
  for(const j of jaw){
   v.fromBufferAttribute(pos,j).applyMatrix4(head.matrix);
   if(v.y-scarfY>=chin)continue;
   for(const p of high){
    if(Math.abs(p.x-v.x)<.016&&Math.abs(p.z-v.z)<.016)chin=Math.min(chin,v.y-p.y);
   }
  }
  for(const j of prop){flask.getVertexPosition(j,v);clear=Math.min(clear,v.z-scarfZ)}
 }
 const mm=q=>(q*1000*actors[i].scale.y).toFixed(1);
 console.log(id,frames,'frames. Jaw vs nearby scarf vertices:',mm(chin),'mm. Cut edge below collar:',mm(hidden),'mm.',kid?'Flask vs front of scarf: '+mm(clear)+' mm':'');
 a.ok(chin>.002&&hidden>.01&&clear>.005);
}
cast.dispose();
