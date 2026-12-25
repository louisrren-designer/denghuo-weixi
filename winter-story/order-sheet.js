const OrderSheet=(()=>{
 function power(order,house){return !!order&&order.recipe===1&&!house.component&&!house.built.includes('power');}
 function title(order,house){return power(order,house)?'家里留盏灯':order.type==='tip'?'大厅储备':order.type==='secret'?'值班室补给':'撤离补给';}
 function sorted(orders,house){const main=orders.find(o=>power(o,house));return main?[main,...orders.filter(o=>o!==main)]:orders;}
 // Keep the commissioner attached to the dealt slot even after another
 // order is delivered. The final two slots of a four-card deal are plain.
 // The order itself stays untouched. Resolve the current sender when
 // displaying it so that even an existing save follows the story.
 function commissioner(order,state,house,present=[]){
  if(power(order,house))return 'lina';
  if(order.type==='tip')return present.includes('child')?'child':'station';
  if(order.type==='secret')return 'unknown';
  if(state.level>=3&&order.id===state.serial)return 'lina';
  return present.includes('zhou')?'zhou':'team';
 }
 function from(game,names,state,house){
  // Use the engine's deterministic opening recipes for the unopened clipboard.
  // This ephemeral state starts no saved run and writes no order timers.
  const run=state??game.start(1000,0,8),order=sorted(run.orders,house)[0];
  if(!order)return run.pending?{title:'补给待领取',rows:[],note:'去补给桌领取物资'}:{title:'本批已交齐',rows:[],note:'去补给桌查看通关记录'};
  const rows=game.needs[order.recipe].map(([k,qty])=>({name:names[k],qty,have:Math.min(qty,game.count(run,k))}));
  return {title:title(order,house),rows,note:'',id:order.id,level:run.level};
 }
 return {title,power,sorted,commissioner,from};
})();
