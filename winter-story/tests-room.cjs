const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
vm.runInNewContext(['winter.js','walk.js','room3d.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n')+`
const {rayHit,view,perspective,mat}=Room3D;
a.equal(rayHit([0,0,3],[0,0,-1],[-1,-1,-1],[1,1,1]),2);
a.equal(rayHit([3,0,3],[0,0,-1],[-1,-1,-1],[1,1,1]),Infinity);
for(const t of [-.365,0,.365])for(const z of [-.85,0,1.1]){
 const x=Math.sin(t)*(6.65+z+1.25);
 a.ok(Math.abs(x)<3.25);
 const V=view([x,2.48,6.65+z],[.1,1.03,-1.52]);a.ok(mat(perspective(720/1560),V.m).every(Number.isFinite));
}
`,{a});
console.log('PASS 3D 点击射线、镜头边界和投影矩阵');
vm.runInNewContext(['winter.js','walk.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n')+`
for(const end of ['desk','power','window']){
 const there=Walk.route('hall',end);
 a.equal(there.at(-1),end);a.equal(Walk.route(end,'hall').at(-1),'hall');
}
a.equal(Winter.lightning(-.1).bolt,0);
a.ok(Winter.lightning(.085).bolt>.9);
a.ok(Winter.lightning(.45).light>0);
a.equal(Winter.lightning(.49).bolt,0);
a.equal(Winter.lightning(.8).light,0);
a.equal(Winter.lightning(.11,0,true).light,0);
a.equal(Winter.gust(4),1);a.equal(Winter.gust(4,true),0);
`,{a});
console.log('PASS 实体漫游路由、雪量变化和减弱动态');
