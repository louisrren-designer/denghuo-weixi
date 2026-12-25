const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),G=require('../game');
const R=vm.runInNewContext(fs.readFileSync('route-data.js','utf8')+'\nRouteData');
const equal=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
equal(R.describe(G,'chest'),{source:'box',base:'cash',path:['box','cash','pile','chest'],baseCount:4});
equal(R.describe(G,'pile'),{source:'box',base:'cash',path:['box','cash','pile'],baseCount:2});
assert.equal(R.describe(G,'pipa').baseCount,2);
assert.equal(R.describe(G,'harp').baseCount,1);
assert.equal(R.describe(G,'music').baseCount,0);
equal(R.describe(G,'cash',true).path,['box','cash','pile','chest']);
const ui=fs.readFileSync('ui.js','utf8');
assert.match(ui,/i===1\?'产出':'×2'/);
console.log('PASS 道具说明与二合引擎同源：点击产出、每级 ×2、从头所需数量');
const run=G.start(1000,0,8);
const next=()=>R.plan(G,run,'pipa',1,G.needs[1]);
assert.equal(next().short,3);
run.cells[0]='harp';run.cells[1]='harp';
assert.equal(next().short,1);assert.equal(next().pair,null);
run.cells[2]='harp';
assert.equal(next().short,0);assert.equal(next().pair,'harp');
G.move(run,0,1);assert.ok(next().complete);
const water=()=>R.plan(G,run,'chest',1,G.needs[0]);
assert.equal(water().short,1);run.cells[0]='cash';
assert.equal(water().pair,'cash');G.move(run,0,22);
assert.equal(water().pair,'pile');G.move(run,22,23);
assert.ok(water().complete);
for(const recipe of G.needs){
 const st=G.start(1000,0,8);st.cells.fill(null);
 for(let i=0;i<150;i++){
  const missing=recipe.find(([k,n])=>G.count(st,k)<n);
  if(!missing)break;
  const [k,n]=missing;
  const {short,pair,base}=R.plan(G,st,k,n,recipe);
  if(short){assert.ok(st.cells.includes(null));st.cells[st.cells.indexOf(null)]=base;}
  else {const a=st.cells.indexOf(pair),b=st.cells.indexOf(pair,a+1);assert.ok(a>=0&&b>a);G.move(st,a,b)}
 }
 for(const [k,n] of recipe)assert.ok(G.count(st,k)>=n)
}
console.log('PASS 路线扣除现有材料、保留同单低阶物资，并逐步完成 '+G.needs.length+' 张配方');
