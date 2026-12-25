// Offline cosine-weighted ambient occlusion for the posed resident. Orthographic
// depth maps cover the sphere, with a soft bias and one edge-aware smoothing pass.
const fs=require('fs'),vm=require('vm'),T=require('./vendor/three.cjs');
const model=vm.runInNewContext('const HUMAN_HEADS='+fs.readFileSync('resident-heads.json','utf8')+';\n'+fs.readFileSync('residents-model.js','utf8')+';ResidentModel',{atob}).create(T,'lina');
model.root.updateMatrixWorld();
let pos=[],norm=[],ind=[],adj=[],parts=[];
model.root.traverse(o=>{
 if(!o.isMesh)return;
 const g=o.geometry.clone().applyMatrix4(o.matrixWorld),off=pos.length/3;
 parts.push([o.material.name,off,g.attributes.position.count]);
 pos.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array);
 for(const j of g.index.array)ind.push(j+off);
});
const n=pos.length/3,W=1280,S=680,steps=144,f=()=>new Float32Array(n),x=f(),y=f(),z=f(),occ=f(),weight=f(),buf=new Float32Array(W*W);
for(let i=0;i<n;i++)adj.push(new Set());
for(let i=0;i<ind.length;i+=3){
 const a=ind[i],b=ind[i+1],c=ind[i+2];adj[a].add(b).add(c);adj[b].add(a).add(c);adj[c].add(a).add(b);
}
for(let t=0;t<steps;t++){
 const lat=(t+.5)*2/steps-1,k=Math.sqrt(1-lat*lat),a=t*2.39996322973,c=Math.cos(a),s=Math.sin(a);
 buf.fill(-5);
 for(let i=0;i<n;i++){
  let X=pos[i*3],Y=pos[i*3+1]-.83,Z=pos[i*3+2];
  x[i]=W/2+S*(X*c-Z*s);y[i]=W/2+S*(Y*k-lat*(X*s+Z*c));z[i]=lat*Y+k*(s*X+c*Z);
 }
 for(let i=0;i<ind.length;i+=3){
  const A=ind[i],B=ind[i+1],C=ind[i+2],xx=x[A],yy=y[A],zz=z[A],u=x[B]-xx,v=y[B]-yy,r=x[C]-xx,h=y[C]-yy,D=u*h-v*r;
  if(Math.abs(D)<.00001)continue;
  const left=Math.ceil(Math.min(xx,x[B],x[C])),right=Math.floor(Math.max(xx,x[B],x[C])),top=Math.ceil(Math.min(yy,y[B],y[C])),bottom=Math.floor(Math.max(yy,y[B],y[C]));
  for(let b=top;b<=bottom;b++)for(let j=left;j<=right;j++){
   let m=((j-xx)*h-(b-yy)*r)/D,q=((b-yy)*u-(j-xx)*v)/D;
   if(m>=0&&q>=0&&m+q<=1){
    const p=j+b*W;buf[p]=Math.max(buf[p],zz+m*(z[B]-zz)+q*(z[C]-zz));
   }
  }
 }
 for(let i=0;i<n;i++){
  let w=lat*norm[3*i+1]+k*(s*norm[3*i]+c*norm[3*i+2]);if(w<=0)continue;
  let depth=buf[Math.round(x[i])+W*Math.round(y[i])]-z[i];
  weight[i]+=w;
  if(depth>.0014/w)occ[i]+=w/(1+depth*2.6);
 }
}
for(let i=0;i<n;i++)occ[i]/=weight[i]||1;
const data=Buffer.alloc(n);
for(let i=0;i<n;i++){
 let q=0;for(let j of adj[i])q+=occ[j];
 data[i]=Math.round(255*(.65*occ[i]+.35*q/(adj[i].size||1)));
}
fs.writeFileSync('lin-ao.json',JSON.stringify(Object.fromEntries(parts.map(([name,off,count])=>[name+'-'+count,data.subarray(off,off+count).toString('base64')]))));
