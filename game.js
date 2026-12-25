// 7×9 棋盘。所有货币均为本地演示数值。
const Game = (() => {
  const tools = {
    fans: ['扇匣',1,'fan'], box:['百宝箱',2,'cash'],
    bag:['锦囊',3,'jade'], music:['乐器匣',4,'harp']
  };
  const names = {fans:'扇匣',box:'百宝箱',bag:'锦囊',music:'乐器匣',cash:'铜钱',pile:'铜钱堆',chest:'宝箱',fan:'折扇',jade:'玉佩',scent:'香囊',harp:'古琴',pipa:'琵琶',twins:'双扇'};
  const upgrade={cash:'pile',pile:'chest',jade:'scent',harp:'pipa',fan:'twins'};
  const needs=[
    [['chest',1],['fan',1]], [['harp',1],['pipa',1]], [['jade',3],['scent',1]],
    [['fan',1],['jade',1]], [['scent',1],['fan',1]], [['harp',1],['pile',1]],
    [['twins',1],['cash',1]], [['pipa',1],['jade',1]]
  ];
  // 每关开始时一次性排好全部委托，交付后只移除，不补单。
  const pools=[needs.map((_,i)=>i)];
  function addTier(recipes){
    pools.push(recipes.map(items=>needs.push(items)-1));
  }
  addTier([
    [['pile',1],['scent',1]], [['pipa',1],['twins',1]], [['pile',1],['pipa',1]],
    [['scent',1],['pipa',1]], [['twins',1],['scent',1]], [['pile',1],['twins',1]]
  ]);
  for(let extra=0;extra<=12;extra++){
    const a=1+Math.floor(extra/2),b=1+Math.ceil(extra/2);
    addTier([
      [['chest',1],['harp',1+extra]], [['pipa',a],['scent',b+1]],
      [['chest',1],['twins',b]], [['scent',a],['pile',b+1]],
      [['chest',1],['jade',1+extra]], [['twins',a+1],['pipa',b]]
    ]);
  }
  const preferredDrops=[8,9,10,11,15,17,18,25,26,30,31,32];
  const coords=i=>[40+(i%7)*92,499+Math.floor(i/7)*92];
  const isTool=k=>!!tools[k];
  const price=(s,k)=>s.cost*tools[k][1];
  const amount=s=>s.cost*0.16;
  const bonus=(s,level=s.level)=>amount(s)*level;
  const clearedLevels=s=>s.level-(s.result?0:1);
  function deal(s,now){
    const pool=pools[Math.min(s.level,pools.length)-1];
    const size=Math.min(s.level+1,4);
    const first=s.level<=2?0:(s.level-2)%pool.length;
    s.orders=Array.from({length:size},(_,i)=>{
      const type=i===0?'tip':i===1?'secret':'plain';
      return customer(s,type,pool[(first+i)%pool.length],now);
    });
    s.commission=0;s.tips=0;s.result=null;
  }
  function nextLevel(s,now=Date.now()){
    if(!s.result||s.pending)return false;
    s.level++;
    deal(s,now);
    return true;
  }
  const count=(s,k)=>s.cells.filter(t=>t===k).length;
  const valid=(s,o)=>needs[o.recipe].every(([k,n])=>count(s,k)>=n);
  const timeLeft=(o,now=Date.now())=>Math.max(0,Math.ceil((o.until-now)/1000));
  function customer(s,type,recipe,now=Date.now()){
    return {id:++s.serial,type,recipe,until:type==='tip'?now+212000:0};
  }
  function start(cost,wallet,capacity=8){
    const s={cost,wallet,capacity,coins:0,spent:0,progress:0,orders:[],serial:0,done:0,received:0,
      level:1,levelCoins:0,
      cells:Array(63).fill(null),stock:Array(20).fill(null),queued:[],pending:false,first:true};
    Object.assign(s.cells,{16:'jade',19:'music',22:'cash',23:'pile',24:'box',31:'fan',36:'jade',39:'scent',40:'scent',44:'bag',46:'fans'});
    deal(s,Date.now());
    return s;
  }
  function spend(s,n){
    if(n>s.wallet)throw Error('星币不足，请结算或选择较低的进货成本');
    s.wallet-=n;s.spent+=n;
  }
  function empty(s,from=24){
    return s.cells.map((v,i)=>i).filter(i=>!s.cells[i]).sort((a,b)=>dist(a)-dist(b)||a-b);
    function dist(i){return Math.abs(i%7-from%7)+Math.abs(Math.floor(i/7)-Math.floor(from/7))}
  }
  function generate(s,i){
    const kind=s.cells[i],p=price(s,kind),loc=empty(s,i)[0];
    if(loc===undefined)throw Error('棋盘已满，请先合成或移入仓库');
    spend(s,p);s.first=false;s.cells[loc]=tools[kind][2];return {loc,p};
  }
  function move(s,from,to){
    const k=s.cells[from],b=s.cells[to];
    if(!k||from===to||isTool(k)||isTool(b))return false;
    if(b===k){
      if(!upgrade[k])throw Error('已是最高级，可用于交付');
      s.cells[to]=upgrade[k];s.cells[from]=null;return true;
    }
    s.cells[from]=b;s.cells[to]=k;return false;
  }
  function stock(s,i,j=s.stock.indexOf(null)){
    if(!s.cells[i]||isTool(s.cells[i]))throw Error('请选择要存放的物品');
    if(j<0||j>=s.capacity||s.stock[j])throw Error('仓库已满，可解锁新仓位');
    s.stock[j]=s.cells[i];s.cells[i]=null;
  }
  function retrieve(s,j){
    const i=empty(s)[0];if(i===undefined)throw Error('棋盘已满，请先合成');
    if(j>=s.capacity||!s.stock[j])return;
    s.cells[i]=s.stock[j];s.stock[j]=null;return i;
  }
  function remove(s,i){
    if(!s.cells[i]||isTool(s.cells[i]))throw Error('请选择物品');
    spend(s,100);s.cells[i]=null;
  }
  function unlock(s){
    if(s.capacity>=20)return;spend(s,40);s.capacity++;
  }
  function deliver(s,id,now=Date.now()){
    const idx=s.orders.findIndex(o=>o.id===id),o=s.orders[idx];
    if(!o||!valid(s,o)||s.pending)throw Error('请先备齐订单物品');
    for(const [k,n] of needs[o.recipe])for(let j=0;j<n;j++)s.cells[s.cells.indexOf(k)]=null;
    const base=amount(s),tip=timeLeft(o,now)>0?base:0;
    s.done++;s.coins+=base+tip;s.first=false;
    s.commission+=base;s.tips+=tip;
    const secret=o.type==='secret';
    if(secret){s.progress++;s.pending=s.progress===3}
    s.orders.splice(idx,1);
    if(!s.orders.length){
      const reward=bonus(s);
      s.levelCoins+=reward;s.coins+=reward;
      s.result={level:s.level,commission:s.commission,tips:s.tips,reward,total:s.commission+s.tips+reward};
    }
    return {base,tip,secret};
  }
  function claim(s){
    if(!s.pending)return false;
    s.progress=0;s.pending=false;s.received++;
    s.queued.push('fan','jade','scent','pipa','scent','fan','jade','scent','fan','pipa','jade','pipa');
    return true;
  }
  function drop(s){
    const free=empty(s);
    const cells=[...preferredDrops.filter(i=>!s.cells[i]),...free.filter(i=>!preferredDrops.includes(i))];
    let items=[];
    for(const i of cells){
      if(!s.queued.length)break;
      const k=s.queued.shift();s.cells[i]=k;items.push({i,k});
    }
    return items;
  }
  function route(target){
    for(const [tool,def] of Object.entries(tools)){
      const path=[tool];
      for(let item=def[2];item;item=upgrade[item]){
        path.push(item);
        if(item===target)return path;
      }
      if(target===tool)return path;
    }
    throw Error('找不到该物品的合成路线');
  }
  function gifts(s){
    // 试玩保底只发一份礼物，不计入订单、经验和投入。
    if(!s.done)return [1,0,0,0];
    // 8+16+24+32 = 80 经验，每份基础委托可换两套。
    return [8,16,24,32].map(()=>s.coins/80);
  }
  return {tools,names,upgrade,needs,coords,isTool,price,amount,clearedLevels,nextLevel,bonus,count,valid,timeLeft,start,generate,move,stock,retrieve,remove,unlock,deliver,claim,drop,route,gifts};
})();
if(typeof module!=='undefined')module.exports=Game;
