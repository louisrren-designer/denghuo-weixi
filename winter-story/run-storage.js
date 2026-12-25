// One browser-local snapshot. Keep the original engine and its real-time order deadlines.
const RunStorage=(()=>{
 const key='shelter-winter-board-v1';
 const kinds=['tip','secret','plain'];
 const counters=['wallet','coins','spent','progress','serial','done','received','levelCoins','commission','tips'];
 const safe=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 function clean(data,game){
  if(!data||data.cost!==1000||!safe(data.capacity,8,20)||!safe(data.level,1,100000)||!counters.every(k=>safe(data[k]))||!safe(data.progress,0,3))return null;
  const named=k=>typeof k==='string'&&Object.hasOwn(game.names,k);
  const item=k=>named(k)&&!game.isTool(k);
  const exact=(a,length,allow)=>Array.isArray(a)&&a.length===length&&a.every(k=>k===null||allow(k));
  if(!exact(data.cells,63,named)||!exact(data.stock,20,item)||data.stock.slice(data.capacity).some(Boolean))return null;
  if(!Object.keys(game.tools).every(t=>data.cells.filter(k=>k===t).length===1))return null;
  if(!Array.isArray(data.queued)||data.queued.length>120||!data.queued.every(item))return null;
  if(typeof data.pending!=='boolean'||typeof data.first!=='boolean'||data.pending!==(data.progress===3))return null;
  if(!Array.isArray(data.orders)||data.orders.length>4)return null;
  const ids=new Set();
  const orders=[];
  for(const o of data.orders){
   if(!o||!safe(o.id,1,data.serial)||ids.has(o.id)||!safe(o.recipe,0,game.needs.length-1)||!kinds.includes(o.type)||!safe(o.until)||((o.type==='tip')!==(o.until>0)))return null;
   orders.push({id:o.id,recipe:o.recipe,type:o.type,until:o.until});ids.add(o.id);
  }
  let result=null;
  if(data.result){
   const r=data.result,sums=['commission','tips','reward','total'];
   if(orders.length||r.level!==data.level||!sums.every(k=>safe(r[k]))||r.total!==r.commission+r.tips+r.reward)return null;
   result={level:r.level,...Object.fromEntries(sums.map(k=>[k,r[k]]))};
  }else if(!orders.length)return null;
  return {cost:1000,capacity:data.capacity,level:data.level,...Object.fromEntries(counters.map(k=>[k,data[k]])),
   cells:data.cells.slice(),stock:data.stock.slice(),queued:data.queued.slice(),pending:data.pending,first:data.first,orders,result};
 }
 function read(storage,game){try{const stored=JSON.parse(storage.getItem(key));return stored?.v===1?clean(stored.run,game):null}catch{return null}}
 function save(storage,run){try{storage.setItem(key,JSON.stringify({v:1,run}));return true}catch{return false}}
 function reset(storage){try{storage.removeItem(key);return true}catch{return false}}
 return {read,save,reset};
})();
