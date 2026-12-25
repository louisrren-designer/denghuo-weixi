const G=require('./game'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),vm=require('node:vm');
assert.equal(crypto.createHash('sha256').update(fs.readFileSync('game.js')).digest('hex'),'a51025e5427e42c0b87280e8ffa77f91ed7a9afe7a32100d392e37837971168a');
const s=G.start(1000,10000000);assert.equal(s.cells.length,63);assert.equal(s.orders.length,2);assert.equal(s.coins,0);
assert.deepEqual(G.route('chest'),['box','cash','pile','chest']);assert.deepEqual(Object.keys(G.tools).map(k=>G.price(s,k)),[1000,2000,3000,4000]);
function fill(k,n){while(G.count(s,k)<n){const route=G.route(k);if(route.length===2){G.generate(s,s.cells.indexOf(route[0]));}else{const base=route.at(-2);fill(base,2);const a=s.cells.indexOf(base),b=s.cells.indexOf(base,a+1);assert(G.move(s,a,b));}}}
function finishLevel(level){assert.equal(s.level,level);for(const order of [...s.orders]){if(s.pending)claim();const needs=G.needs[order.recipe];assert.throws(()=>G.deliver(s,-1));for(const [k,n] of [...needs].sort((a,b)=>G.route(b[0]).length-G.route(a[0]).length))fill(k,n);const total=s.orders.length;const got=G.deliver(s,order.id,order.type==='tip'?order.until-500:undefined);assert.equal(s.orders.length,total-1);assert.equal(got.tip,order.type==='tip'?160:0);}
 assert(s.result);assert.equal(s.result.reward,160*level);assert(s.result.total>=s.result.reward);if(s.pending)claim();}
let rewards=0;function claim(){assert(G.claim(s));assert.equal(s.queued.length,12);assert.equal(G.drop(s).length,12);rewards++;assert.equal(s.progress,0);}
const slot=s.cells.indexOf('jade');G.stock(s,slot,0);assert.equal(s.stock[0],'jade');
for(let i=1;i<=4;i++){finishLevel(i);assert.equal(s.stock[0],'jade');const hold=[...s.cells];if(i<4){assert(G.nextLevel(s));assert.equal(s.orders.length,Math.min(i+2,4));assert.deepEqual(s.cells,hold)}}
assert.equal(rewards,1);assert(G.gifts(s).every(n=>n>0));const returned=G.retrieve(s,0);assert.equal(s.cells[returned],'jade');
let before=s.wallet;G.unlock(s);assert.equal(s.wallet,before-40);assert.equal(s.capacity,9);
before=s.wallet;G.remove(s,returned);assert.equal(s.wallet,before-100);assert(!s.cells[returned]);
const x=G.start(1000,1000000),o=x.orders[0];x.cells[0]='chest';assert.equal(G.deliver(x,o.id,o.until+1).tip,0);
if(fs.existsSync('dist/index.html')){const h=fs.readFileSync('dist/index.html','utf8');new vm.Script(h.match(/<script>([\s\S]+)<\/script>/)[1]);}
console.log('PASS 原游戏逻辑校验一致 / 4 关 / 4 生成器费用 / 委托不补单 / 小费 / 保留仓库棋盘 / 神秘顾客 12 件 / 删除解锁 / 结算奖励');
