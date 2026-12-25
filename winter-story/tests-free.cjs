const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
vm.runInNewContext(['../game.js','house-model.js','free-mode.js'].map(x=>fs.readFileSync(x,'utf8')).join('\n')+`
const s=Game.start(1000,0);const target=s.cells.indexOf('music');
const g=FreeSupply.use(s,()=>Game.generate(s,target));assert.equal(s.cells[g.loc],'harp');assert.equal(s.wallet,0);assert.equal(s.spent,0);
FreeSupply.use(s,()=>Game.remove(s,g.loc));assert.equal(s.cells[g.loc],null);
FreeSupply.use(s,()=>Game.unlock(s));assert.equal(s.capacity,9);assert.equal(s.wallet,0);assert.equal(s.spent,0);
const h={built:[],tokens:0,component:0};FreeSupply.delivery(h,s.orders[0],true,House);assert.equal(h.tokens,2);
FreeSupply.delivery(h,s.orders[1],false,House);assert.equal(h.tokens,2);assert.equal(h.component,1);
`,{assert});console.log('PASS 免费补货、扩容、删除以及限时额外建材');
const ui=fs.readFileSync('ui.js','utf8');
assert.match(ui,/receipt=G\.deliver\(s,o\.id,submittedAt\),timed=receipt\.tip>0/);
vm.runInNewContext(['../game.js','house-model.js','free-mode.js'].map(x=>fs.readFileSync(x,'utf8')).join('\n')+`
for(const step of [-1,0,1]){
 const s=Game.start(1000,0),o=s.orders.find(o=>o.type==='tip');
 let at=0;for(const [k,n] of Game.needs[o.recipe])for(let i=0;i<n;i++)s.cells[at++]=k;
 const h={built:[],tokens:0,component:0};
 const receipt=Game.deliver(s,o.id,o.until+step);
 const {extra}=FreeSupply.delivery(h,o,receipt.tip>0,House);
 assert.equal(extra,step<0?1:0);assert.equal(h.tokens,step<0?2:1);
}
`,{assert});console.log('PASS 额外奖励于截止前仍有效，正好到期不发放');
