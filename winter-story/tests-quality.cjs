const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
vm.runInNewContext(fs.readFileSync('quality.js','utf8')+`
 const q=RoomQuality.create(0); const frames=(n,ms)=>{for(let i=0;i<n;i++)q.observe(ms)};
 frames(60,16.7);a.equal(q.level(),0);
 frames(118,36);a.equal(q.level(),1);a.equal(q.scale(),.86);
 q.pause();q.observe(5000);a.equal(q.level(),1);
 frames(200,16.7);a.equal(q.level(),1);
 frames(230,16.7);a.equal(q.level(),0);
 frames(530,40);a.equal(q.level(),3);a.equal(q.scale(),.61);
`,{a});
console.log('PASS 渲染档位降低、恢复、暂停和限幅');
