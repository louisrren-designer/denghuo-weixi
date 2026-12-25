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
  return present(h,seen).map(id=>({id,...cast[id],...(id==='lina'&&seen.includes('reunion')?{yaw:.37}:{}),...(id==='zhou'&&h.built.includes('window')?{x:1.66,z:-2.09}:{})}));
 }
 function aside(id,h,seen){
  const c=cast[id];if(!c||!present(h,seen).includes(id))return null;
  const words=id==='lina'?(h.built.includes('power')?'灯别关。外头的人看见我们这边亮着，才敢往这边走。':'我在这等小满。你先去补给桌，看看能不能把灯点起来。'):
   id==='child'?(h.built.includes('water')?'我的那壶够了。大的那壶别动，是给周叔留的。':'我那两只水壶放在门口了，等装满了我自己来拎。'):
   h.built.includes('window')?'现在贴着窗边站，也不往袖子里灌风了。':'破口那儿还在进雪，得把挡板扣严。';
  return {who:c.name,face:c.face,words};
 }
 // Routes use metres and stay on a single floor surface. The two ends
 // include a rest facing so the residents can look back into the room.
 const routes={
  lina:{to:[-.964,1.83,.83],wait:1.65,step:.46,pause:5.9,repeat:8.4},
  child:{to:[.302,.873,-.79],wait:5.8,step:.356,pause:4.6,repeat:9.5},
  zhou:{to:[1.74,-2.01,-.61],wait:9.2,step:.49,pause:6.4,repeat:10.7}
 };
 const arc=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const blend=(a,b,k)=>({x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k,yaw:a.yaw+arc(b.yaw-a.yaw)*k});
 function itinerary(p){
  const spec=routes[p.id],kid=p.id==='child';
  const [x,z,yaw]=p.id==='zhou'&&p.z>-3?[1.68,-1.05,-.78]:spec.to;
  const end={x,z,yaw},steps=[];
  let pose=p,time=0;
  function section(next,n,dt,turn=false){
   const from=pose;
   // Footprints are world transforms of the standing pose. At either
   // endpoint the trailing boot closes the stride before the next turn.
   let feet=[from,from],side=turn&&arc(next.yaw-from.yaw)<0?0:1;
   for(let j=0;j<=n;j++){
    const landing=blend(from,next,Math.min(1,(j+1)/n));
    const target=blend(from,next,Math.min(1,(j+.5)/n));
    const span=dt*(j===0||j===n?.77:1);
    steps.push({start:time,span,pose,target,feet,side,landing,turn});
    time+=span;pose=target;feet=feet.slice();feet[side]=landing;side=1-side;
   }
  }
  function face(yaw){
   const angle=Math.abs(arc(yaw-pose.yaw));
   if(angle>.05)section({...pose,yaw},Math.ceil(angle/.62),spec.step*.72,true);
  }
  function go(to){
   const dx=to.x-pose.x,dz=to.z-pose.z,yaw=Math.atan2(dx,dz);
   face(yaw);section({...to,yaw},Math.ceil(Math.hypot(dx,dz)/(kid?.212:.286)),spec.step);
   face(to.yaw);
  }
  const hold=span=>{steps.push({start:time,span,pose});time+=span};
  go(end);const stop=time;hold(spec.pause);go(p);hold(spec.repeat);
  return {steps,stop,duration:time,clock:-spec.wait,last:null};
 }
 // Drive the merged trouser and boot geometry from independent footprints.
 // Preserve the source vertex arrays so poses never accumulate drift.
 function legsFor(T,model){
  const parts=[];
  model.root.children[0].traverse(o=>{
   if(!o.isMesh)return;
   const {position,normal}=o.geometry.attributes,rest=position.array.slice(),norm=normal.array.slice();
   position.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);
   const weights=new Float32Array(rest.length);
   for(let j=0;j<rest.length;j+=3){
    const y=rest[j+1],u=Math.min(1,Math.max(0,(y-.185)/.599));
    weights[j]=1-u*u*(3-2*u);
    weights[j+1]=Math.sin(Math.PI*u);
    weights[j+2]=rest[j]<0?0:1;
   }
   parts.push({position,normal,rest,norm,weights});
   o.geometry.boundingSphere.radius+=.36;
  });
  let bent=false;
  return (pose,placements,scale)=>{
   if(!placements&&!bent)return;
   bent=!!placements;
   const c=Math.cos(pose.yaw),s=Math.sin(pose.yaw);
   const transforms=placements?.map(f=>{
    const a=f.yaw-pose.yaw,cs=Math.cos(a),sn=Math.sin(a);
    const dx=(f.x-pose.x)/scale,dz=(f.z-pose.z)/scale;
    return {x:c*dx-s*dz,z:s*dx+c*dz,cs,sn,y:f.lift||0,knee:(f.lift||0)*1.16};
   });
   for(const {position,normal,rest,norm,weights} of parts){
    const v=position.array,m=normal.array;
    if(!bent){v.set(rest);m.set(norm)}
    else for(let j=0;j<v.length;j+=3){
     const f=transforms[weights[j+2]],w=weights[j],k=weights[j+1];
     const x=rest[j],y=rest[j+1],z=rest[j+2];
     v[j]=x+w*(f.x+(f.cs-1)*x+f.sn*z);
     v[j+1]=y+w*f.y;
     v[j+2]=z+w*(f.z+(f.cs-1)*z-f.sn*x)+k*f.knee;
     m[j]=norm[j]+w*((f.cs-1)*norm[j]+f.sn*norm[j+2]);
     m[j+2]=norm[j+2]+w*((f.cs-1)*norm[j+2]-f.sn*norm[j]);
    }
    position.needsUpdate=normal.needsUpdate=true;
   }
  };
 }
 function stride(r,p,t,active,roam,scale){
  const path=r.path;
  const dt=path.last===null?0:Math.max(0,Math.min(.125,(t-path.last)/1000));
  path.last=t;
  if(active&&roam)path.clock+=dt;
  if(!active)path.clock=-routes[p.id].wait;
  const u=path.clock%path.duration;
  const step=u>=0?path.steps.find(q=>u<q.start+q.span):null;
  if(!step?.feet){
   const pose=step?.pose||p;
   r.legs(pose,null,scale);
   return {...pose,sway:0,bob:0,walk:0};
  }
  const {start,span,pose,target,feet,side,landing,turn}=step;
  const a=(u-start)/span,k=a*a*(3-2*a),lift=Math.sin(Math.PI*a)**2;
  const body=blend(pose,target,k*.28+a*.72),foot=blend(feet[side],landing,k);
  foot.lift=(turn?.034:.054)*lift;
  const placed=feet.slice();placed[side]=foot;
  const sway=(side?1:-1)*Math.sin(Math.PI*a)*(turn?.013:.024);
  body.x-=Math.cos(body.yaw)*sway*scale;body.z+=Math.sin(body.yaw)*sway*scale;
  r.legs(body,placed,scale);
  return {...body,sway,bob:lift*(turn?.006:.014),walk:Math.min(1,u/.38,Math.abs(path.stop-u)/.38,Math.abs(path.stop+routes[p.id].pause-u)/.38,(path.duration-routes[p.id].repeat-u)/.38)};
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
     world.add(shadow,model.root);records[c.id]={model,shadow,entry:null,legs:legsFor(T,model)};
    }
    const r=records[c.id],key=[c.x,c.z,c.yaw].join('/');
    if(r.key!==key){r.path=itinerary(c);r.key=key}
    r.entry=c;
   }
   return true;
  }
  const ease=x=>{const a=Math.max(0,Math.min(1,x));return a*a*(3-2*a)};
  const pulse=(t,start,rise,hold,fall)=>ease((t-start)/rise)*(1-ease((t-start-rise-hold)/fall));
  function draw({eye,t,active,roam=false,compare,backup=0,flash=0}){

   let shadowChange=wasCompare!==compare;wasCompare=compare;
   for(const [i,r] of Object.values(records).entries()){
    const anchor=r.entry,{root,head,upper,size}=r.model;
    root.visible=r.shadow.visible=!!anchor&&!compare;
    if(!root.visible)continue;
    r.model.light?.(backup);const scale=anchor.h/size;
    const p=r.current={...anchor,...stride(r,anchor,t,active,roam,scale)};
    const still=1-p.walk;
    if(!r.lastShadow||Math.hypot(r.lastShadow.x-p.x,r.lastShadow.z-p.z)>.105||Math.abs(arc(r.lastShadow.yaw-p.yaw))>.4){r.lastShadow=p;shadowChange=true}
    root.scale.setScalar(scale);root.position.set(p.x,p.id==='zhou'?- .005-.008*scale:.036-.008*scale,p.z);root.rotation.y=p.yaw;
    const angle=Math.atan2(eye[0]-p.x,eye[2]-p.z)-p.yaw;
    const lina=p.id==='lina',child=p.id==='child';
    const seconds=t*.001+i*2.87,cycle=seconds%(lina?11.8:child?9.65:13.1);
    const breathe=active?Math.sin(seconds*(lina?1.67:child?2.09:1.49)):0;
    const gather=active?still*(pulse(cycle,1.16,.86,.83,1.28)+(lina?0:.48*pulse(cycle,4.9,.51,.14,.81))):0;
    const look=active?still*pulse(cycle,5.18,.92,1.56,1.13):0;
    const rest=active?pulse(cycle,4.7,1.59,1.51,1.55):0;
    const shift=active?still*Math.sin(seconds*.78)*.027+look*.034+p.sway*.65:0;
    const blink=active?Math.min(1,pulse(cycle,1.31,.061,.025,.118)+pulse(cycle,5.26,.057,.026,.126)+pulse(cycle,8.98,.072,.031,.147)+flash*.74):0;
    r.model.pose?.({gather,rest,blink});
    const towards=Math.atan2(Math.sin(angle),Math.cos(angle));
    const follow=Math.max(-.34,Math.min(.34,towards*.51));
    head.rotation.y=follow*(1-.86*p.walk)+(lina?.53:child?-.44:-.42)*look+(lina?-.115:.13)*gather;
    head.rotation.x=.055*p.walk+gather*(lina?.195:.12)-look*(child?.19:.075)+breathe*.018;
    head.rotation.z=(lina?.083:0)-.079*gather-.039*look;
    r.model.syncNeck?.();
    upper.rotation.set(.021*gather+.042*p.walk,.033*gather+2.5*p.sway+(child?-.17:.155)*look,shift,'YXZ');
    // Rotate about hip level and rise gently as the weight moves over a boot.
    upper.position.set(.82*Math.sin(shift),p.bob+.005*breathe+.008*gather,-.82*upper.rotation.x);
    if(p.id==='lina'){
     r.shadow.material=p.walk>0?shadeMat:soleMat;r.shadow.position.set(p.x,.037,p.z);r.shadow.rotation.z=p.yaw;r.shadow.scale.set(.68,.60,1);
    }else{r.shadow.position.set(p.x,child?.037:-.003,p.z+.027);r.shadow.scale.set(p.w*1.17,.63,1);}
   }
   return shadowChange;
  }
  function hits(){return Object.values(records).filter(r=>r.model.root.visible&&r.entry).map(r=>{
   const q=r.current||r.entry,w=r.entry.w*.46;
   return {id:'resident:'+q.id,lo:[q.x-w,.17,q.z-.17],hi:[q.x+w,r.entry.h,q.z+.23]};
  });}
  function dispose(){soleMap.dispose();soleMat.dispose();shadowGeo.dispose();shadeTex.dispose();shadeMat.dispose();for(const r of Object.values(records)){world.remove(r.shadow,r.model.root);r.model.dispose();}}
  function stats(){return Object.values(records).filter(r=>r.model.root.visible).map(({entry,model})=>[entry.id,model.triangles]);}
  return {draw,update,hits,dispose,stats};
 }
 return {present,people,aside,create};
})();
