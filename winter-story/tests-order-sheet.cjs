const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),G=require('../game.js');
const S=vm.runInNewContext(fs.readFileSync('order-sheet.js','utf8')+'\nOrderSheet');
const names={chest:'整箱水',fan:'罐头',harp:'电池',pipa:'营灯'};
const h={built:[],tokens:0,component:0},s=G.start(1000,0,8);
const equal=(x,y)=>a.equal(JSON.stringify(x),JSON.stringify(y));
equal(S.from(G,names,null,h).rows,[{name:'电池',qty:1,have:0},{name:'营灯',qty:1,have:0}]);
s.cells[0]='harp';a.equal(S.from(G,names,s,h).rows[0].have,1);
s.cells[1]='pipa';a.equal(S.from(G,names,s,h).rows[1].have,1);
const opening=S.sorted(s.orders,h)[0];G.deliver(s,opening.id);
a.equal(S.from(G,names,s,h).title,'大厅储备');a.equal(S.from(G,names,s,h).rows[1].have,1);
s.cells[1]='chest';G.deliver(s,s.orders[0].id);
a.equal(S.from(G,names,s,h).title,'本批已交齐');
a.deepEqual(Array.from(S.from(G,names,s,h).rows),[]);
G.nextLevel(s);a.equal(S.from(G,names,s,h).level,2);
console.log('PASS 补给纸单与当前订单同源，覆盖开局、电源、现有数量、交付切换和下一关');
// The level and story can advance independently. Re-resolve the same
// saved order against the current room roster without re-dealing it.
const Room=vm.runInNewContext(fs.readFileSync('residents.js','utf8')+'\nRoomResidents');
const run=G.start(1000,0,8),first=(house,seen)=>S.sorted(run.orders,house).map(o=>S.commissioner(o,run,house,Room.present(house,seen)));
const power={built:['power'],component:0},built={built:['power','water'],component:0},met=['intro','reunion','shelter','draft'];
equal(first(h,['intro']),['lina','station']);
equal(first(power,['intro']),['station','unknown']);
equal(first(power,['intro','reunion']),['child','unknown']);
equal(first(h,[]),['lina','station']);
for(let level=2;level<=5;level++){
 run.orders=[];run.result={level:run.level};G.nextLevel(run);
 const extra=level===2?[]:['lina'],saved=JSON.stringify(run);
 equal(first(h,['intro']),['station','unknown','team',...extra]);
 equal(first({built:['window']},['intro']),['station','unknown','team',...extra]);
 equal(first(built,met.slice(0,-1)),['child','unknown','team',...extra]);
 equal(first(built,met),['child','unknown','zhou',...extra]);
 a.equal(JSON.stringify(run),saved);
 const initial=new Map(run.orders.map((o,i)=>[o.id,first(built,met)[i]]));
 while(run.orders.length>1){
  run.orders.splice(1,1);
  equal(first(built,met),run.orders.map(o=>initial.get(o.id)));
 }
}
console.log('PASS 开局、提前建设、先推进关卡、角色回归、移除订单及重置，配方和时限不变');
