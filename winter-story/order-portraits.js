// Atlas coordinates are local to one 768×1024 pose. Eyes run from left
// canthus to right canthus in the unmirrored art, including its head roll.
const OrderPortraits=(()=>{
 const faces={
  lina:{eyes:[[324,241,374,233,14,5],[422,221,473,209,17,4]],lip:[422,333,35],pace:4450,phase:0},
  relieved:{eyes:[[321,243,370,235,15,5],[416,224,468,210,17,4]],lip:[416,324,42],pace:4450,phase:0},
  child:{eyes:[[305,249,358,242,17,3],[411,233,455,226,16,3]],lip:[400,328,35],pace:3480,phase:1070},
  zhou:{eyes:[[263,210,313,197,12,2],[358,185,410,174,12,2]],lip:[364,286,46],pace:5190,phase:2130}
 };
 const names={lina:'林姨',child:'小满',zhou:'周叔',unknown:'神秘顾客',station:'避难站',team:'补给组'};
 const words={lina:'这下有灯了。',child:'谢谢你！',zhou:'辛苦了！',unknown:'物资已签收',station:'大厅已收货',team:'补给已入库'};
 // Anonymous and public orders never instantiate a resident sprite,
 // even as a silhouette. The same sender supplies the receipt and aria text.
 const emblems={station:'house',team:'supplies',unknown:'facility'};
 const atlas=new Map(),actors=new WeakMap();
 const clamp=x=>Math.max(0,Math.min(1,x)),smooth=t=>(t=clamp(t),t*t*(3-2*t));
 const region={x:242,y:146,w:252,h:226};
 function sample(pose){
  if(atlas.has(pose))return atlas.get(pose);
  const url=pose==='child'||pose==='zhou'?CAST_ART:LINA;
  const image=warmImages.find(im=>im.src===url);
  if(!image?.naturalWidth)return null;
  const {x,y,w,h}=region,canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,x+(pose==='zhou'||pose==='relieved'?768:0),y,w,h,0,0,w,h);
  const pixels=ctx.getImageData(0,0,w,h);
  atlas.set(pose,pixels);return pixels;
 }
 // Only the two eyelids and lip corners are redrawn. The eyelid uses skin
 // from above the lash line, rolling down over a stationary iris.
 function expression(actor,closed,smile){
  const {pose,ctx}=actor,face=faces[pose];
  if(!ctx)return;
  const frame=Math.round(closed*10)+':'+Math.round(smile*8)+pose;
  if(actor.frame===frame)return;
  if(!closed&&!smile){actor.frame=frame;ctx.clearRect(0,0,region.w,region.h);return}
  const source=sample(pose);if(!source)return;
  actor.frame=frame;
  const {w,x:x0,y:y0}=region,patch=actor.patch,src=source.data,dst=patch.data;
  dst.fill(0);
  function texel(x,y,sx,sy,a,light=1){
   const p=((y-y0)*w+x-x0)*4,q=((Math.floor(sy)-y0)*w+Math.floor(sx)-x0)*4;
   const fy=sy-Math.floor(sy);
   for(let c=0;c<3;c++)dst[p+c]=(src[q+c]*(1-fy)+src[q+c+4*w]*fy)*light;
   dst[p+3]=255*clamp(a);
  }
  for(const [l,y1,r,y2,rise,depth] of face.eyes){
   if(closed<=0)break;
   for(let x=l-2;x<=r+2;x++){
    const t=clamp((x-l)/(r-l)),arc=Math.pow(Math.sin(Math.PI*t),.76);
    const base=y1+(y2-y1)*t,top=base-rise*arc,lower=base+depth*arc;
    const lid=top+(lower-top+3)*closed,lash=lid-2.6;
    const opacity=smooth((x-l+2)/6)*smooth((r+2-x)/6)*smooth(closed*5);
    for(let y=Math.floor(top-9);y<=lid+2;y++){
     const gradient=clamp((y-top+9)/(lid-top+9));
     const sy=top-10+gradient*6.2;
     const edge=smooth((lid+2-y)/2.6)*smooth((y-top+9)/5);
     const shade=1.1-.11*gradient-.76*Math.exp(-Math.pow((y-lash)/2.05,2));
     texel(x,y,x,sy,opacity*edge,shade);
    }
   }
  }
  if(smile>0){
   const [mx,my,r]=face.lip;
   for(let x=mx-r-22;x<mx+r+22;x++){
    const u=Math.abs(x-mx)/r,corner=smooth(u)*smooth((r+21-Math.abs(x-mx))/21);
    for(let y=my-39;y<my+39;y++){
     const fall=smooth((39-Math.abs(y-my))/23),weight=fall*corner;
     if(weight>0)texel(x,y,x,y+weight*smile*(pose==='child'?10:6),smooth(weight*6));
    }
   }
  }
  ctx.putImageData(patch,0,0);
 }
 function blink(t,hold=28){
  return smooth(t/76)*(1-smooth((t-76-hold)/130));
 }
 function make(who,id){
  const root=node('div','commissioner '+who);
  root.setAttribute('role','img');root.setAttribute('aria-label',names[who]+'的委托');
  if(emblems[who]){
   const symbol=sceneSymbol(emblems[who]);
   root.classList.add('public-order');
   root.append(symbol);
   if(who==='unknown')root.append(node('span','sealed-tag','?'));
   actors.set(root,{who});return root;
  }
  const body=node('i','bust'),neck=node('i','neck'),head=node('i','portrait-head');
  const actor={who,pose:who,next:performance.now()+1160+faces[who].phase+(id%3)*173};
  root.style.setProperty('--pace',faces[who].pace+'ms');
  const c=node('canvas','features');c.width=region.w;c.height=region.h;
  Object.assign(c.style,{left:region.x/7.68+'%',top:region.y/10.24+'%',width:region.w/7.68+'%'});
  actor.ctx=c.getContext('2d');actor.patch=actor.ctx?.createImageData(c.width,c.height);
  head.append(c);neck.append(head);body.append(neck);
  if(who==='child')body.append(node('i','flask'));
  const rig=node('div','portrait-rig');rig.append(body);root.append(rig);actors.set(root,actor);return root;
 }
 function attach(previous,who,id,ready){
  const root=actors.get(previous)?.who===who?previous:make(who,id);
  if(emblems[who])return root;
  const actor=actors.get(root),pose=who==='lina'&&ready?'relieved':who;
  if(actor.pose!==pose){actor.pose=pose;expression(actor,0,0)}
  // Reattaching a card can restart CSS timelines. Anchor both layers to
  // document time so a generation or merge never resets a breath.
  const time=performance.now()+faces[who].phase;
  root.style.setProperty('--phase',-(time%faces[who].pace)+'ms');
  root.style.setProperty('--drift',-(time%8700)+'ms');
  return root;
 }
 function stop(rack){
  if(!rack)return;
  clearTimeout(rack._portraitWake);rack._portraitTick=null;
 }
 function idle(rack){
  const list=[...rack.querySelectorAll('.commissioner')].map(e=>actors.get(e)).filter(a=>a?.ctx);
  function update(now){
   if(!rack.isConnected||rack._portraitTick!==update||!list.length)return;
   const live=motion()&&!document.hidden&&!rack.closest('[inert]');
   let delay=5500;
   for(const a of list){
    if(a.thanking)continue;
    const t=now-a.next;
    if(!live){expression(a,0,0);delay=500;continue}
    if(t>240){a.next=now+2750+Math.random()*3050;expression(a,0,0)}
    else if(t>=0)expression(a,blink(t),0);
    delay=Math.min(delay,a.next-now);
   }
   if(delay<=20)requestAnimationFrame(update);
   else rack._portraitWake=setTimeout(()=>update(performance.now()),delay);
  }
  clearTimeout(rack._portraitWake);rack._portraitTick=update;update(performance.now());
 }
 function thank(card,gain,extra,announcement){
  const a=actors.get(card.querySelector('.commissioner')),who=a.who;
  a.thanking=true;
  const response=who==='lina'&&gain!=='电源组件'?'多亏有你。':words[who];
  const line=node('div','receipt-line'),mark=node('span','receipt-check','✓');
  const reward=gain==='电源组件'?'电源已送达':extra?'建材 +2':'建材 +1';
  line.append(mark,node('b','',response),node('span','reward-kind',reward));
  if(announcement)announcement.textContent=names[who]+'，'+response+' '+reward;
  card.querySelector('.cardfoot').replaceChildren(line);
  const duration=motion()?1220:680;
  if(a.ctx&&motion()){
   const delay=who==='child'?125:210;
   const start=performance.now();
   function respond(t){
    if(!card.isConnected)return;
    if(!motion()){expression(a,0,0);return}
    const dt=t-start;
    expression(a,blink(dt-delay,who==='zhou'?178:117),smooth((dt-80)/260));
    if(dt<duration)requestAnimationFrame(respond);
   }
   requestAnimationFrame(respond);
  }
  return new Promise(resolve=>setTimeout(resolve,duration));
 }
 return {attach,idle,thank,stop,names};
})();
