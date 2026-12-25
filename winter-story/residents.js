// Floor-anchored cast, with volumetric clothes and heads. Dialogue portraits stay separate.
const RoomResidents=(()=>{
 const cast={
  lina:{name:'林姨',face:'lina',x:-.89,z:1.13,h:1.65,w:.55,yaw:.25},
  child:{name:'小满',face:'child',x:-.13,z:.25,h:1.30,w:.42,yaw:-.15},
  zhou:{name:'周叔',face:'caretaker',x:1.76,z:-3.40,h:1.77,w:.60,yaw:-.35}
 };
 // One shared cast list for the room, order rail, and completion screen.
 // Building a window out of sequence or previewing a chapter is not an arrival.
 function present(h,seen=[]){
  const ids=['lina'];
  if(h.built.includes('power')&&seen.includes('reunion'))ids.push('child');
  if(seen.includes('draft'))ids.push('zhou');
  return ids;
 }
 function people(h,seen){
  return present(h,seen).map(id=>({id,...cast[id],...(id==='lina'&&seen.includes('reunion')?{yaw:.37}:{}),...(id==='zhou'&&h.built.includes('window')?{x:1.50,z:-2.09}:{})}));
 }
 function aside(id,h,seen){
  const c=cast[id];if(!c||!present(h,seen).includes(id))return null;
  const words=id==='lina'?(h.built.includes('power')?'灯别关。外头的人看见我们这边亮着，才敢往这边走。':'我在这等小满。你先去补给桌，看看能不能把灯点起来。'):
   id==='child'?(h.built.includes('water')?'我的那壶够了。大的那壶别动，是给周叔留的。':'我那两只水壶放在门口了，等装满了我自己来拎。'):
   h.built.includes('window')?'现在贴着窗边站，也不往袖子里灌风了。':'破口那儿还在进雪，得把挡板扣严。';
  return {who:c.name,face:c.face,words};
 }
 function create(T,world){
  const shadowGeo=new T.PlaneGeometry(1,1);
  const n=32,data=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const d=Math.hypot((i+.5)/n*2-1,(j+.5)/n*2-1);data[(j*n+i)*4+3]=Math.round(117*Math.pow(Math.max(0,1-d),1.55));}
  const shadeTex=new T.DataTexture(data,n,n);shadeTex.magFilter=T.LinearFilter;shadeTex.needsUpdate=true;
  const shadeMat=new T.MeshBasicMaterial({map:shadeTex,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1});
  // The lounge rug top is at 36 mm. Anchor the contact shadows to the
  // staggered boots in local space and rotate them with the character.
  const footPixels=new Uint8Array(96*96*4);
  for(let j=0;j<96;j++)for(let i=0;i<96;i++){
   const x=((i+.5)/96-.5)*.68,z=(.5-(j+.5)/96)*.60;
   let a=.28*Math.exp(-((x/.23)**2+(z/.20)**2));
   for(const d of [-1,1]){
    const u=(x-.009-d*.109)/.083,v=(z-.038-d*.037)/.14;
    a+=.69*Math.exp(-.84*(u*u+v*v)**1.72);
   }
   footPixels[(j*96+i)*4+3]=Math.round(255*Math.min(.9,a));
  }
  const soleMap=new T.DataTexture(footPixels,96,96);soleMap.magFilter=T.LinearFilter;soleMap.needsUpdate=true;
  const soleMat=shadeMat.clone();soleMat.map=soleMap;
  const records=Object.create(null);let signature='',wasCompare=false;
  function update(list){
   const newSig=list.map(p=>p.id+':'+p.x+','+p.z+','+p.yaw).join('/');
   if(signature===newSig)return false;signature=newSig;
   for(const r of Object.values(records))r.entry=null;
   for(const c of list){
    if(!records[c.id]){
     const model=ResidentModel.create(T,c.id),shadow=new T.Mesh(shadowGeo,c.id==='lina'?soleMat:shadeMat);
     shadow.rotation.x=-Math.PI/2;model.root.visible=shadow.visible=false;
     world.add(shadow,model.root);records[c.id]={model,shadow,entry:null};
    }
    records[c.id].entry=c;
   }
   return true;
  }
  const ease=x=>{const a=Math.max(0,Math.min(1,x));return a*a*(3-2*a)};
  const pulse=(t,start,rise,hold,fall)=>ease((t-start)/rise)*(1-ease((t-start-rise-hold)/fall));
  function draw({eye,t,active,compare,backup=0,flash=0}){

   const shadowChange=wasCompare!==compare;wasCompare=compare;
   for(const [i,r] of Object.values(records).entries()){
    const p=r.entry,{root,head,upper,size}=r.model;
    root.visible=r.shadow.visible=!!p&&!compare;
    if(!root.visible)continue;
    r.model.light?.(backup);const scale=p.h/size;
    root.scale.setScalar(scale);root.position.set(p.x,p.id==='zhou'?- .005-.008*scale:.036-.008*scale,p.z);root.rotation.y=p.yaw;
    const angle=Math.atan2(eye[0]-p.x,eye[2]-p.z)-p.yaw;
    const lina=p.id==='lina',child=p.id==='child';
    const seconds=t*.001+i*2.87,cycle=seconds%(lina?11.8:child?9.65:13.1);
    const breathe=active?Math.sin(seconds*(lina?1.67:child?2.09:1.49)):0;
    const gather=active?pulse(cycle,1.16,.86,.83,1.28)+(lina?0:.48*pulse(cycle,4.9,.51,.14,.81)):0;
    const look=active?pulse(cycle,5.18,.92,1.56,1.13):0;
    const rest=active?pulse(cycle,4.7,1.59,1.51,1.55):0;
    const shift=active?Math.sin(seconds*.78)*.027+look*.034:0;
    const blink=active?Math.min(1,pulse(cycle,1.31,.061,.025,.118)+pulse(cycle,5.26,.057,.026,.126)+pulse(cycle,8.98,.072,.031,.147)+flash*.74):0;
    r.model.pose?.({gather,rest,blink});
    const towards=Math.atan2(Math.sin(angle),Math.cos(angle));
    const follow=Math.max(-.34,Math.min(.34,towards*.51));
    head.rotation.y=follow+(lina?.53:child?-.44:-.42)*look+(lina?-.115:.13)*gather;
    head.rotation.x=gather*(lina?.195:.12)-look*(child?.19:.075)+breathe*.018;
    head.rotation.z=(lina?.083:0)-.079*gather-.039*look;
    r.model.syncNeck?.();
    upper.rotation.set(.021*gather,.033*gather+(child?-.17:.155)*look,shift,'YXZ');
    // The rotation pivot is at hip level. The boots never move along the rug.
    upper.position.set(.82*Math.sin(shift),.005*breathe+.008*gather,-.82*upper.rotation.x);
    if(p.id==='lina'){
     r.shadow.position.set(p.x,.037,p.z);r.shadow.rotation.z=p.yaw;r.shadow.scale.set(.68,.60,1);
    }else{r.shadow.position.set(p.x,child?.037:-.003,p.z+.027);r.shadow.scale.set(p.w*1.17,.63,1);}
   }
   return shadowChange;
  }
  function hits(){return Object.values(records).filter(r=>r.model.root.visible&&r.entry).map(r=>{
   const q=r.entry,w=q.w*.46;
   return {id:'resident:'+q.id,lo:[q.x-w,.17,q.z-.17],hi:[q.x+w,q.h,q.z+.23]};
  });}
  function dispose(){soleMap.dispose();soleMat.dispose();shadowGeo.dispose();shadeTex.dispose();shadeMat.dispose();for(const r of Object.values(records)){world.remove(r.shadow,r.model.root);r.model.dispose();}}
  function stats(){return Object.values(records).filter(r=>r.model.root.visible).map(({entry,model})=>[entry.id,model.triangles]);}
  return {draw,update,hits,dispose,stats};
 }
 return {present,people,aside,create};
})();
