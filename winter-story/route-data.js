// Every line is derived from the existing generator and merge chains.
const RouteData=(()=>{
 function describe(game,target,full=false){
  const path=game.route(target);
  const source=path[0],base=game.tools[source][2],tier=path.indexOf(target);
  if(full||tier===0){path.length=1;for(let k=base;k;k=game.upgrade[k])path.push(k);}
  return {source,base,path,baseCount:tier>0?2**(tier-1):0};
 }
 // Work backwards from the requested tier. Reserve any lower-tier
 // pieces owed on the same slip before offering them for a merge.
 function plan(game,state,target,amount,needs=[]){
  const {source,base,path}=describe(game,target);
  let deficit=Math.max(0,amount-game.count(state,target)),pair=null;
  if(!deficit)return {source,base,short:0,pair:null,complete:true};
  for(let i=path.length-2;i>=1;i--){
   const k=path[i],reserve=needs.find(([item])=>item===k)?.[1]||0;
   const available=game.count(state,k)-reserve;
   if(!pair&&available>=2)pair=k;
   deficit=Math.max(0,deficit*2-available);
   if(!deficit)break;
  }
  return {source,base,short:deficit,pair,complete:false};
 }
 return {describe,plan};
})();
