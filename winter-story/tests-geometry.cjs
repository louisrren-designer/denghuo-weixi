const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const files=['walk.js','room3d.js'].map(x=>fs.readFileSync(x,'utf8'));
files[1]=files[1].replace('return {start,rayHit,view,perspective,mat,canvasAvailable,release};','return {start,rayHit,view,perspective,mat,build};');
vm.runInNewContext(files.join('\n;\n')+`
 const seed={tokens:0,component:0,built:[],seen:false};
 const variants=[seed,{...seed,component:1},{...seed,built:['power']},{...seed,built:['power','water','window','food']}];
 const countBy=(rows,code)=>{let n=0;for(let k=0;k<rows.length;k+=13*3)if(rows[k+11]===code)n++;return n;};
 const totals=[];
 for(const h of variants){
  const q=Room3D.build(h,false);
  a.ok(q.mesh.v.every(Number.isFinite));
  a.ok(q.rain.v.every(Number.isFinite));
  a.equal(q.mesh.v.length%(13*3),0);
  a.ok(q.mesh.v.length/(13*3)<44000);
  a.ok(countBy(q.mesh.v,18)>1000); // The cloth's shape is actual 3D geometry.
  a.equal(q.draftOpen,!h.built.includes('window'));
  for(const id of ['desk','power','water','food','window']){
   const aabb=q.hits.find(x=>x.id===id),pose=Walk.stations[id];
   a.ok(aabb && pose);
   const p=Walk.anchor[id],d=p.map((n,i)=>n-pose.p[i]),n=Math.hypot(...d);
   const to=q.hits.filter(x=>x.id===id);
   a.ok(to.length===1);
   a.ok(Number.isFinite(Room3D.rayHit(pose.p,d.map(x=>x/n),aabb.lo,aabb.hi)) || p[1]>=aabb.hi[1]);
  }
  totals.push(q.mesh.v.length/(13*3));
 }
 a.ok(totals.at(-1)>totals[0]);
 console.log('PASS 4 种家园状态无无效顶点；场景网格三角面数 '+totals.join(' / '));
`,{a,console});
