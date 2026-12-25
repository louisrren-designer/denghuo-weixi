'use strict';
const G=Game;
const $=id=>document.getElementById(id), stage=$('stage'),scene=$('scene'),layer=$('layer'),fx=$('fx'),notice=$('notice');
const audio=typeof GameAudio==='undefined'?null:GameAudio;
const soundSwitch=document.createElement('button');
soundSwitch.type='button';soundSwitch.className='sound-toggle';
const speakerIcon=on=>'<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>'+ (on?'<path d="M16 8c2 2 2 6 0 8m3-11c3.5 3.5 3.5 10.5 0 14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>':'<path d="m17 10 4 4m0-4-4 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>')+'</svg>';
function syncSoundSwitch(){
 const on=!audio?.muted();soundSwitch.setAttribute('aria-pressed',String(!on));
 soundSwitch.setAttribute('aria-label',on?'静音':'打开声音');soundSwitch.title=on?'静音（环境音和操作声）':'打开声音';soundSwitch.innerHTML=speakerIcon(on);
}
if(audio){document.body.append(soundSwitch);syncSoundSwitch();soundSwitch.addEventListener('click',()=>{audio.toggle();syncSoundSwitch()});}
function soundKind(k){return ['cash','pile','chest','box'].includes(k)?'glass':['fans','fan','twins','harp','pipa','music'].includes(k)?'metal':'cloth'}
const media=matchMedia('(prefers-reduced-motion: reduce)'),motion=()=>!media.matches;
const names={fans:'食品箱',box:'饮水箱',bag:'医疗柜',music:'电气箱',cash:'饮用水',pile:'双瓶水',chest:'整箱水',fan:'罐头',twins:'罐头组合',jade:'绷带卷',scent:'急救包',harp:'电池',pipa:'营灯'};

let modalTrigger=null;
let s=null,sel=null,screen='',scale=1,lock=false,gesture=null,rack,board,detail,toolsbar,wave=0,toastTimer,combo=0,lastMerge=0,rackOffset=0;

function persistRun(){if(s)RunStorage.save(houseStorage,s);}
function node(tag,cls='',str=''){const e=document.createElement(tag);e.className=cls;if(str)e.textContent=str;return e}
function button(label,fn,cls='',visible=label){const e=node('button',cls,visible);e.type='button';e.setAttribute('aria-label',label);e.addEventListener('click',()=>{if(!lock){if(!['cell','walk-pin'].some(x=>e.classList.contains(x)))audio?.play('ui');guard(fn)}});return e}
function guard(fn){try{return fn()}catch(e){if(e instanceof TypeError||e instanceof ReferenceError)throw e;toast(e.message);return false}}
function toast(text){notice.textContent=text;notice.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>notice.classList.remove('on'),2000)}
function fit(){
 const vp=window.visualViewport,w=vp?.width??innerWidth,h=vp?.height??innerHeight;
 const styles=getComputedStyle(document.documentElement);
 const inset=side=>parseFloat(styles.getPropertyValue('--safe-'+side))||0;
 const ml=inset('left'),mr=inset('right'),mt=inset('top'),mb=inset('bottom');
 scale=Math.max(.08,Math.min((w-ml-mr)/720,(h-mt-mb)/1560));
 stage.style.setProperty('--scale',scale);
 stage.style.setProperty('--view-x',((vp?.offsetLeft??0)+(w+ml-mr)/2)+'px');
 stage.style.setProperty('--view-y',((vp?.offsetTop??0)+(h+mt-mb)/2)+'px');
}
fit();addEventListener('resize',fit,{passive:true});window.visualViewport?.addEventListener('resize',fit,{passive:true});window.visualViewport?.addEventListener('scroll',fit,{passive:true});
function crop(k){
 const host=node('span','art '+k);host.append(paintedIcon(k));
 const badge={pile:'Ⅱ',twins:'Ⅱ',scent:'Ⅱ',pipa:'Ⅱ',chest:'Ⅲ'}[k];
 if(badge){const mark=node('span','tag',badge);mark.setAttribute('aria-hidden','true');host.append(mark)}
 return host;
}
function animate(e,frames,time,delay=0){if(!motion()||!e?.animate)return Promise.resolve();return e.animate(frames,{duration:time,delay,easing:'ease-out',fill:'none'}).finished.catch(()=>{})}
function setScreen(name,cls=''){if(screen==='board')OrderPortraits.stop(rack);if(screen==='result')OrderPortraits.stop(scene.querySelector('.dispatch-people'));modalTrigger=null;delete stage.dataset.cinematic;if(screen==='home')teardownRoom();activeDialogue=null;layer.classList.remove('vn-open');screen=name;scene.inert=false;stage.dataset.view=name;scene.className=cls;scene.replaceChildren();layer.replaceChildren();fx.replaceChildren();notice.classList.remove('on');cancelAnimationFrame(wave);wave=0;gesture=null}
function backdrop(active=false){audio?.scene('board');audio?.weather({gust:.25,draft:false});const e=node('div','outlook');scene.prepend(e);if(active&&!media.matches){const c=node('canvas','weather');c.width=852;c.height=280;c.setAttribute('aria-hidden','true');e.append(c);const ctx=c.getContext('2d');let last=-100;function f(t){if(!c.isConnected)return;if(!document.hidden&&t-last>33){paintSnow2d(ctx,t);last=t}if(media.matches)ctx.clearRect(0,0,852,280);wave=requestAnimationFrame(f)}wave=requestAnimationFrame(f)}}
function panel(title,eyebrow='避难所 · 调度终端',closeFn=close){
 const p=node('section','panel');p.setAttribute('role','dialog');p.setAttribute('aria-modal','true');p.setAttribute('aria-label',title);p.tabIndex=-1;
 if(!layer.firstElementChild&&scene.contains(document.activeElement))modalTrigger=document.activeElement;
 p.append(node('div','eyebrow',eyebrow),node('h2','',title));if(closeFn)p.append(button('关闭弹窗',closeFn,'x','×'));
 p.addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;
  const controls=[...p.querySelectorAll('button:not(:disabled),a[href],[tabindex="0"]')].filter(el=>!el.hidden);
  if(!controls.length){e.preventDefault();return;}
  const idx=controls.indexOf(document.activeElement);
  if(idx<0||(e.shiftKey&&idx===0)||(!e.shiftKey&&idx===controls.length-1)){
   e.preventDefault();controls[e.shiftKey?controls.length-1:0].focus({preventScroll:true});
  }
 });
 scene.inert=true;layer.replaceChildren(p);p.focus({preventScroll:true});return p;
}
function close(){
 const previous=modalTrigger;modalTrigger=null;scene.inert=false;layer.replaceChildren();
 if(previous?.isConnected&&!previous.disabled)previous.focus({preventScroll:true});
}
function acts(p,defs){const row=node('div','actions');for(const [label,fn,alt] of defs)row.append(button(label,fn,'physical'+(alt?' alt':'')));p.append(row)}
function line(a,b){const e=node('div','line');e.append(node('span','',a),node('b','',b));return e}
function setupHome(){const p=panel('补给指南','沿海避难站');
 p.append(node('p','','点击生成器免费补货；两件相同物资可以合成。把订单物资交齐，就能带回建设材料。'));
 const row=node('div','costs');for(const k of Object.keys(G.tools)){const d=node('div');d.append(crop(k),node('span','',names[k]));row.append(d)}p.append(row);
 acts(p,[['回到家园',close,true],['去补充物资',enterBoard]]);
}
function play(){if(!s)return home();if(s.result&&!s.pending)return levelResult();setScreen('board','clean-board');backdrop(true);
 rack=node('div','rack');rack.setAttribute('aria-label','补给订单');scene.append(rack);
 const announce=node('div','spoken-receipt');announce.id='delivery-announcement';announce.setAttribute('role','status');scene.append(announce);
 const bar=node('div','ticketbar');const time=node('div','timer');time.id='time';const nav=node('div','navorders');nav.id='navorders';const aid=node('div','board-goal');aid.id='board-goal';aid.setAttribute('aria-live','polite');const tally=node('span','dispatch-progress');tally.id='tally';bar.append(time,aid,tally,nav);scene.append(bar);
 board=node('div','board');board.setAttribute('aria-label','7×9 物资棋盘');scene.append(board);
 for(let i=0;i<63;i++){const c=button('空格 '+(i+1),()=>{},'cell','');c.dataset.i=i;c.onclick=e=>{if(e.detail===0&&!lock&&!layer.childElementCount)guard(()=>tap(i))};board.append(c)}bindBoard();
 toolsbar=node('div','tools');detail=node('section','detail');const wh=sceneButton('仓库',warehouse,'storage','board-tool');wh.id='store';toolsbar.append(wh,detail,sceneButton('返回家园',home,'house','board-tool board-home','家'));scene.append(toolsbar);
 paint(true);if(s.pending)reward();else if(s.queued.length)drop()}
function paint(full=true){
 const selectedKind=s.cells[sel];
 [...board.children].forEach((c,i)=>{
  const k=s.cells[i],key=k||'';
  if(c.dataset.piece!==key){c.dataset.piece=key;c.replaceChildren(...(k?[crop(k)]:[]));c.setAttribute('aria-label',k?names[k]:'空格 '+(i+1));}
  const pair=k===selectedKind&&Grip.mode(G,s.cells,sel??-1,i)==='merge';
  const cls='cell'+(k?' lit':'')+(i===sel?' selected':'')+(G.isTool(k)?' tool':'')+(pair?' match':'');
  if(c.className!==cls)c.className=cls;
  if(pair)c.setAttribute('aria-description','与已选物资合成');
  else if(c.hasAttribute('aria-description'))c.removeAttribute('aria-description');
 });
 showDetail();boardGoal();if(full)orders();tick()}
function boardGoal(){
 const cue=$('board-goal'),returnHome=toolsbar?.querySelector('.board-home');
 if(!cue||!returnHome)return;
 const plan=nextAdventure(),caption=plan?.action||'';
 cue.hidden=!plan;returnHome.classList.toggle('carry-component',!!plan);
 if(caption&&cue.dataset.caption!==caption)cue.replaceChildren(button('任务指引，'+caption,visitAdventure,'back-to-light',caption+' ›'));
 if(!caption)cue.replaceChildren();cue.dataset.caption=caption;
}
function taskIcon(plan){
 const icon=node('div','task-art');
 icon.setAttribute('aria-hidden','true');
 icon.append(['window','lounge'].includes(plan.icon)?sceneSymbol(plan.icon):paintedIcon(plan.icon));
 return icon;
}
function offerAdventure(){
 if(screen!=='board'||layer.childElementCount||lock)return;
 const plan=nextAdventure();if(!plan)return;
 const p=panel(plan.title,plan.status);
 p.classList.add('task-offer');p.dataset.site=plan.site;
 p.prepend(taskIcon(plan));p.append(node('p','task-note',plan.note));
 const row=node('div','actions');
 row.append(button('继续合成',close,'physical alt'),button(plan.action,visitAdventure,'physical go-build'));
 p.append(row);
}
function deliveryHint(o){
 if(OrderSheet.power(o,house))return '交付后可接上备用电';
 const need={water:'建设储水角',window:'加固观景窗',food:'建设储备柜'}[nextWork()[0]];
 return need&&!house.tokens?'交付后可'+need:'';
}
function locatePiece(k){
 const i=s.cells.indexOf(k);
 if(i<0)return;
 sel=i;paint(false);board.children[i].focus({preventScroll:true});pulse(i,false);
}
function guideOrder(){
 const plan=nextAdventure();
 if(plan){
  const text=node('div','guidance');
  text.append(node('b','',plan.title),node('span','',plan.status));
  detail.append(text,button('前往当前任务，'+plan.action,visitAdventure,'micro supply-finder',plan.action));return;
 }
 const list=OrderSheet.sorted(s.orders,house);
 const ready=list.find(o=>G.valid(s,o));
 if(ready){
  const el=node('div','guidance');
  el.append(node('b','',OrderSheet.title(ready,house)),node('span','',deliveryHint(ready)||'物资已齐，可以交付'));
  const jump=button('定位可交付订单',()=>{
   const card=[...rack.children].find(c=>c.dataset.order===String(ready.id));
   const target=card?.querySelector('.done');
   if(!target)return;
   const a=card.getBoundingClientRect(),b=rack.getBoundingClientRect();
   if(a.left<b.left||a.right>b.right)rack.scrollTo({left:card.offsetLeft-rack.firstElementChild.offsetLeft,behavior:motion()?'smooth':'auto'});
   target.focus({preventScroll:true});
   animate(target,[{scale:1},{scale:1.035,offset:.42},{scale:1}],385);
  },'micro supply-finder','看订单');
  detail.append(el,jump);return;
 }
 const order=list[0];if(!order)return;
 const needs=G.needs[order.recipe],power=OrderSheet.power(order,house);
 const [k,n]=power&&!G.count(s,'pipa')?['pipa',1]:needs.find(([key,num])=>G.count(s,key)<num);
 const {source,base,short,pair}=RouteData.plan(G,s,k,n,needs);
 const text=node('div','guidance');
 const missing=power?'再补 '+short+' 节电池':'再补'+names[base]+' ×'+short;
 const instruction=short?missing:'合成'+names[G.upgrade[pair]];
 text.append(node('b','',OrderSheet.title(order,house)),node('span','',instruction));
 const target=short?source:pair;
 detail.append(text,button('定位'+names[target],()=>locatePiece(target),'micro supply-finder','找'+names[target]));
}
function showDetail(){detail.replaceChildren();const k=s.cells[sel];if(!k){
 guideOrder();return;}
 const title=node('div','detailtitle');title.append(node('b','',names[k]),button(G.isTool(k)?'生成器详情':'道具说明',()=>route(k), 'micro','路线'));if(!G.isTool(k))title.append(button('删除物品',()=>removePanel(sel),'micro','删除'));
 let hint=G.isTool(k)?'免费补货 · 每次产出 1 件':G.upgrade[k]?G.count(s,k)>1?'点带＋号的物资，合成'+names[G.upgrade[k]]:'再找一件，可合成'+names[G.upgrade[k]]:'可用于交付，或存入仓库';
 if(k==='music'&&!house.component&&!house.built.includes('power')&&s.orders.some(House.electrical)){
  const hasLamp=G.count(s,'pipa'),battery=G.count(s,'harp'),left=Math.max(0,(hasLamp?1:3)-battery);
  hint=left?'免费补货 · 本单还缺 '+left+' 节电池':hasLamp?'物资已齐 · 交「家里留盏灯」':'留 1 节，另 2 节合成营灯';
 }
 const deliverable=s.orders.find(o=>G.valid(s,o)&&G.needs[o.recipe].some(([item])=>item===k||G.tools[k]?.[2]===item));
 if(deliverable)hint=deliveryHint(deliverable)||hint;
 detail.append(title,node('p','detailhint',hint));
}
function orderRailStatus(){
 const nav=$('navorders');if(!nav?.firstElementChild||!rack)return;
 const first=rack.firstElementChild, cards=[...rack.children],left=rack.scrollLeft,right=left+rack.clientWidth;
 const offset=c=>c.offsetLeft-(first?.offsetLeft||0);
 const seen=cards.map((c,i)=>[c,i]).filter(([c])=>{const center=offset(c)+c.offsetWidth*.5;return center>=left-1&&center<=right+1;}).map(([,i])=>i+1);
 const count=cards.length,firstSeen=seen[0]||1,lastSeen=seen.at(-1)||firstSeen;
 const text=firstSeen===lastSeen?firstSeen+' / '+count:firstSeen+'–'+lastSeen+' / '+count;
 const back=nav.querySelector('.orders-prev'),forward=nav.querySelector('.orders-next'),indicator=nav.querySelector('.orders-indicator');
 if(!indicator)return;
 if(indicator.textContent!==text)indicator.textContent=text;
 back.disabled=left<=(first?.offsetLeft||0)+2;forward.disabled=right>=rack.scrollWidth-2;
 const ready=cards.filter(c=>c.classList.contains('ready'));
 for(const [control,hasReady] of [[back,ready.some(c=>offset(c)+c.offsetWidth*.5<left-1)],[forward,ready.some(c=>offset(c)+c.offsetWidth*.5>right+1)]]){
  const waiting=hasReady&&!control.disabled;
  control.classList.toggle('behind-ready',waiting);
  if(waiting)control.setAttribute('aria-description','这一侧有可交付订单');
  else if(control.hasAttribute('aria-description'))control.removeAttribute('aria-description');
 }
}
function navUpdate(){
 const nav=$('navorders');if(!nav)return;
 if(s.orders.length<=2){nav.replaceChildren();return;}
 if(!nav.firstElementChild){
  const step=()=>{const [first,next]=rack.children;return first&&next?next.offsetLeft-first.offsetLeft:345};
  const position=by=>rack.scrollBy({left:by*step(),behavior:motion()?'smooth':'auto'});
  const prev=button('上一张订单',()=>position(-1),'orders-prev','‹'),next=button('下一张订单',()=>position(1),'orders-next','›');
  const indicator=node('span','orders-indicator');indicator.setAttribute('aria-live','polite');
  nav.append(prev,indicator,next);
 }
 orderRailStatus();
}
function orderTally(){
 const total=Math.min(4,s.level+1),tally=$('tally');
 tally.hidden=rack.children.length>2||!!$('board-goal').firstElementChild;
 tally.textContent='第 '+s.level+' 关　已交 '+(total-s.orders.length)+' / '+total;
}
function orders(){
 const old=[...rack.children],left=old.length?rack.scrollLeft:rackOffset;
 const anchor=old.find(c=>c.offsetLeft-old[0].offsetLeft+c.offsetWidth*.62>left);
 const delta=anchor?left-(anchor.offsetLeft-old[0].offsetLeft):0;
 const focus=document.activeElement,focusInRail=rack.contains(focus);
 const targetOrder=focusInRail?focus.closest('[data-order]')?.dataset.order:null;
 const targetLabel=targetOrder?focus.getAttribute('aria-label'):null;
 const present=RoomResidents.present(house,linaSeen);
 rack.replaceChildren();const list=OrderSheet.sorted(s.orders,house);list.forEach(o=>{
 const power=OrderSheet.power(o,house);const card=node('article','card '+o.type+(G.valid(s,o)?' ready':'')+(power?' electric':''));card.dataset.order=o.id;
 const head=node('header','cardhead');head.append(node('span','',OrderSheet.title(o,house)),node('b','',power?'电源':o.type==='tip'&&G.timeLeft(o)>0?'限时':'建材'));
 const reqs=node('div','reqs');G.needs[o.recipe].forEach(([k,n])=>{const have=Math.min(G.count(s,k),n),q=button('查看'+names[k]+'路线',()=>route(k,n,G.needs[o.recipe]),'req','');const text=node('span','req-copy');
  text.append(node('span','req-name',names[k]),node('span','qty'+(have>=n?' enough':''),have+'/'+n));
  if(n>=10)text.classList.add('large-qty');
  q.setAttribute('aria-description',names[k]+'，已有 '+have+' 件，需要 '+n+' 件');
  q.append(crop(k),text);reqs.append(q)});
 const foot=node('div','cardfoot'),ready=G.valid(s,o);
 if(!power&&o.type==='secret'){
  foot.append(button('神秘顾客进度',()=>toast('神秘顾客 '+s.progress+'/3 · 满 3 次免费领 12 件物资'),'secretCount','神秘顾客 '+s.progress+'/3'));
 }else if(!ready){
  const missing=G.needs[o.recipe].filter(([k,n])=>G.count(s,k)<n);
  const [key,n]=power&&!G.count(s,'pipa')?['pipa',1]:missing[0];
  const haveLamp=G.count(s,'pipa'),need=Math.max(0,(haveLamp?1:3)-G.count(s,'harp'));
  const copy=power?(need?'还缺 '+need+' 节电池':'留 1 节，合 1 盏营灯'):
    missing.length===1?'还缺'+names[key]+' ×'+(n-G.count(s,key)):'查看合成路线';
  const hint=button(copy,()=>route(key,n,G.needs[o.recipe]),'supply-route'+(power?' electricLabel':''),copy);
  hint.append(node('span','route-chevron','›'));foot.append(hint);
 }
 if(ready)foot.append(button(o.type==='secret'&&!power?'交付神秘顾客订单':'交付订单',()=>deliver(o,card),'physical done',power?'交付 · 获得电源':o.type==='secret'?'交付':'交付物资'));
 const who=OrderSheet.commissioner(o,s,house,present);
 const previousCard=old.find(item=>item.dataset.order===String(o.id));
 const prior=previousCard?.querySelector('.commissioner');
 const portrait=OrderPortraits.attach(prior,who,o.id,ready);
 const tag=node('span','sender-name',OrderPortraits.names[who]);
 tag.setAttribute('aria-hidden','true');card.append(tag);
 card.append(portrait,head,reqs,foot);rack.append(card);
 if(ready&&previousCard&&!previousCard.classList.contains('ready')&&motion()){
  card.classList.add('order-just-ready');
  setTimeout(()=>card.classList.remove('order-just-ready'),680);
 }
 });
 OrderPortraits.idle(rack);
 orderTally();
 const kept=[...rack.children].find(c=>c.dataset.order===anchor?.dataset.order);
 rack.scrollLeft=kept?kept.offsetLeft-rack.firstElementChild.offsetLeft+delta:left;
 rackOffset=rack.scrollLeft;
 if(targetOrder&&targetLabel){
  const candidate=[...rack.children].find(c=>c.dataset.order===targetOrder);
  const control=[...(candidate?.querySelectorAll('button')||[])].find(b=>b.getAttribute('aria-label')===targetLabel);
  control?.focus({preventScroll:true});
 }
 rack.onscroll=()=>{rackOffset=rack.scrollLeft;orderRailStatus()};rack.onwheel=e=>{if(lock)return;if(s.orders.length>2&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();rack.scrollLeft+=e.deltaY/scale}};navUpdate()}
function tick(){
 if(screen!=='board'||rack?.querySelector('.delivering.tip'))return;
 const o=s.orders.find(x=>x.type==='tip'),t=o?G.timeLeft(o):0,e=$('time');
 if(!e)return;
 e.hidden=!o;
 const compact=s.orders.length>2&&!!$('board-goal').firstElementChild;
 e.classList.toggle('compact',compact);
 e.classList.toggle('rush',t>0&&t<=10);
 const title=o?OrderSheet.title(o,house):'',time=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
 const copy=compact?(t?time+'  建材 +1':'奖励已结束'):t?time+'　'+title+' · 额外建材 +1':title+' · 限时已过，仍可交付';
 if(e.textContent!==copy)e.setAttribute('aria-label',t?title+'限时奖励剩余 '+time+'，额外建材加一':title+'奖励已过期，仍可交付');
 if(e.textContent!==copy)e.textContent=copy;
 const badge=rack.querySelector('.card.tip:not(.electric) .cardhead b');
 if(badge){const mark=t?'限时':'建材';if(badge.textContent!==mark)badge.textContent=mark;}
}
setInterval(tick,250)
function route(k,required,needs=[]){
 const {source,base,path,baseCount}=RouteData.describe(G,k,!required);
 const p=panel(names[k]+' · '+(G.isTool(k)||k===base?'生成路线':'合成路线'),'物资手册');
 p.classList.add('route-panel');
 if(required)p.append(node('p','recipe-demand','本单需 '+required+' 件 · 棋盘已有 '+G.count(s,k)+' 件'));
 const row=node('div','route');row.setAttribute('aria-label','物资获得顺序');
 path.forEach((x,i)=>{
  if(i){const arrow=node('span','arrow recipe-arrow',i===1?'产出':'×2');arrow.setAttribute('aria-label',i===1?'点击生成':'把上一项的两件合成');arrow.append(node('b','','→'));row.append(arrow);}
  const e=node('div','step'+(x===k?' target':''));e.append(crop(x),node('span','',names[x]),node('small','',G.isTool(x)?'免费':'已有 '+G.count(s,x)));row.append(e);
 });
 p.append(row);
 const plan=required&&RouteData.plan(G,s,k,required,needs);
 if(plan?.complete){
  p.append(node('p','recipe-note','本单的'+names[k]+'已备齐。'));acts(p,[['返回棋盘',close]]);return;
 }
 let next=source;
 if(plan&&!plan.short&&plan.pair){
  next=plan.pair;p.append(node('p','recipe-note','已有足够的物资，选中两件'+names[next]+'合成'+names[G.upgrade[next]]+'。'));
 }else if(plan){
  p.append(node('p','recipe-note','按棋盘现有物资，还需补充'+names[base]+' ×'+plan.short+'。'));
 }else if(baseCount>1)p.append(node('p','recipe-note','从头做一件'+names[k]+'，需要 '+baseCount+' 件'+names[base]+'。'));
 if(needs.some(([item])=>item===base)&&k!==base)p.append(node('p','recipe-tip','记得给同一张订单另留 '+needs.find(([item])=>item===base)[1]+' 件'+names[base]+'。'));
 else if(next===source)p.append(node('p','recipe-tip','点'+names[source]+'，免费产出 1 件'+names[base]+'。'));
 acts(p,[['返回',close,true],[next===source?'定位生成器':'定位'+names[next],()=>{close();locatePiece(next)}]]);
}
function cellPos(i){const r=board.children[i].getBoundingClientRect(),b=stage.getBoundingClientRect();return[(r.left-b.left)/scale,(r.top-b.top)/scale]}
function locate(e){const r=stage.getBoundingClientRect();return[(e.clientX-r.left)/scale,(e.clientY-r.top)/scale]}
function hit(e){const f=document.elementFromPoint(e.clientX,e.clientY)?.closest('.cell');return f?Number(f.dataset.i):-1}
function bindBoard(){
 function geometry(){const [x,y]=cellPos(0),[nx]=cellPos(1),[,ny]=cellPos(7),r=board.children[0].getBoundingClientRect();return {x,y,sx:nx-x,sy:ny-y,w:r.width/scale,h:r.height/scale}}
 const center=(g,e)=>{const [x,y]=locate(e);return [x-g.dx,y-g.dy]};
 const inStore=e=>!!document.elementFromPoint(e.clientX,e.clientY)?.closest('#store');
 function cleanHover(g){if(g.h>=0){const c=board.children[g.h];delete c.dataset.drop}g.h=-1}
 function ret(g,i,dest){if(!g.drag)return;const p=g.drag;const x=Number.parseFloat(p.style.left),y=Number.parseFloat(p.style.top);const [nx,ny]=cellPos(dest),r=board.children[dest].getBoundingClientRect();
  animate(p,[{left:x+'px',top:y+'px',opacity:1},{left:(nx+r.width/scale/2-44)+'px',top:(ny+r.height/scale/2-44)+'px',opacity:.22}],i==='invalid'?170:95).then(()=>p.remove())}
 board.addEventListener('pointerdown',e=>{if(lock||gesture||e.button!==0||layer.childElementCount)return;const i=hit(e);if(i<0)return;const [x,y]=locate(e),g=geometry(),[cx,cy]=cellPos(i);gesture={i,x,y,dx:Math.max(-32,Math.min(32,x-cx-g.w/2)),dy:Math.max(-32,Math.min(32,y-cy-g.h/2)),id:e.pointerId,h:-1,grid:g};board.setPointerCapture(e.pointerId)});
 board.addEventListener('pointermove',e=>{const g=gesture;if(!g||g.id!==e.pointerId)return;const k=s.cells[g.i];if(!k||G.isTool(k))return;const [x,y]=locate(e);
  if(!g.drag&&Math.hypot(x-g.x,y-g.y)>Math.max(10,6/scale)){audio?.play('pickup',{kind:soundKind(k)});g.drag=crop(k);g.drag.classList.add('dragpiece');fx.append(g.drag);board.children[g.i].classList.add('fade');if(G.upgrade[k])s.cells.forEach((v,i)=>{if(v===k&&i!==g.i)board.children[i].classList.add('match')})}
  if(g.drag){const [cx,cy]=center(g,e),over=inStore(e),i=over?-1:Grip.resolve(G,s.cells,g.i,cx,cy,g.grid);cleanHover(g);g.h=i;
   const mode=Grip.mode(G,s.cells,g.i,i);
   if(i>=0&&i!==g.i)board.children[i].dataset.drop=mode;
   const Nudge=mode==='merge'?.18:0;
   const tx=i<0?cx:g.grid.x+(i%7)*g.grid.sx+g.grid.w/2,ty=i<0?cy:g.grid.y+Math.floor(i/7)*g.grid.sy+g.grid.h/2;
   Object.assign(g.drag.style,{left:(cx+(tx-cx)*Nudge-44)+'px',top:(cy+(ty-cy)*Nudge-44)+'px'});
   $('store').classList.toggle('over',over);
  }});
 function abort(e){const g=gesture;if(!g||g.id!==e.pointerId)return;gesture=null;cleanHover(g);$('store').classList.remove('over');ret(g,'invalid',g.i);paint(false)}
 board.addEventListener('pointercancel',abort);board.addEventListener('lostpointercapture',abort);
 board.addEventListener('pointerup',e=>{const g=gesture;if(!g||g.id!==e.pointerId)return;gesture=null;cleanHover(g);$('store').classList.remove('over');
  if(!g.drag){const i=hit(e);if(i>=0&&g.i===i)guard(()=>tap(i));return}
  if(inStore(e)){g.drag.remove();guard(()=>{const item=s.cells[g.i];G.stock(s,g.i);audio?.play('drop',{kind:soundKind(item)});sel=null;after();toast('已存入仓库')});if(board.children[g.i].classList.contains('fade'))paint(false);return}
  const i=Grip.resolve(G,s.cells,g.i,...center(g,e),g.grid),mode=Grip.mode(G,s.cells,g.i,i);
  if(mode==='invalid'){audio?.play('reject');ret(g,mode,g.i);sel=g.i;paint(false);if(i>=0&&i!==g.i&&!G.isTool(s.cells[i]))toast('已是最高级，可用于交付');return}
  g.drag.remove();guard(()=>move(g.i,i))
 });
}
function tap(i){const k=s.cells[i];if(G.isTool(k)){const from=cellPos(i),{loc}=FreeSupply.use(s,()=>G.generate(s,i));sel=i;audio?.play('generate',{kind:soundKind(s.cells[loc])});persistRun();paint();const to=cellPos(loc);animate(board.children[loc],[{transform:'translate('+(from[0]-to[0])+'px,'+(from[1]-to[1])+'px) scale(.3)'},{transform:'scale(1.12)',offset:.78},{transform:'none'}],320);return}

 if(sel!=null&&sel!==i&&k&&s.cells[sel]===k)return move(sel,i);
 sel=k&&sel!==i?i:null;if(sel!==null)audio?.play('pickup',{kind:soundKind(k)});paint(false)}
function move(from,to){
 const readyBefore=new Set(s.orders.filter(o=>G.valid(s,o)).map(o=>o.id));
 const merged=G.move(s,from,to);sel=to;after();
 if(!merged){audio?.play('drop',{kind:soundKind(s.cells[to])});animate(board.children[to],[{scale:1.045},{scale:.98},{scale:1}],145);return}
 const k=s.cells[to],newReady=s.orders.filter(o=>!readyBefore.has(o.id)&&G.valid(s,o));
 const now=performance.now();combo=now-lastMerge<3100?combo+1:1;lastMerge=now;
 audio?.play('merge',{kind:soundKind(k),tier:k==='chest'?3:k==='pipa'||k==='scent'||combo>1?2:1});
 pulse(to,k==='chest'||k==='scent',k==='pipa',combo);
 for(const o of newReady)orderSignal(o.id,to,k);
 if(combo>1){const[x,y]=cellPos(to);label(combo+' 连合',x,y-32)}
}
function orderSignal(id,i,k){
 if(!motion())return;const card=[...rack.children].find(e=>e.dataset.order===String(id));if(!card)return;
 const box=card.getBoundingClientRect(),tray=rack.getBoundingClientRect(),root=stage.getBoundingClientRect();
 const x=box.left+box.width*.68,y=box.top+box.height*.55;
 if(x<tray.left||x>tray.right)return;
 const [sx,sy]=cellPos(i),dx=(x-root.left)/scale,dy=(y-root.top)/scale;
 const from=[sx+45,sy+38],sig=node('i','order-signal '+(k==='pipa'?'signal-lamp':''));sig.style.left=from[0]+'px';sig.style.top=from[1]+'px';fx.append(sig);
 animate(sig,[{transform:'translate(-50%,-50%) scale(.65)',opacity:0},{transform:'translate('+((dx-from[0])*.4)+'px,'+((dy-from[1])*.43-19)+'px) scale(1.35)',opacity:.92,offset:.32},{transform:'translate('+(dx-from[0])+'px,'+(dy-from[1])+'px) scale(.55)',opacity:0}],320).then(()=>sig.remove());

}
function after(){persistRun();paint();if(s.queued.length)drop()}
function label(str,x,y,delay=0){if(!motion())return Promise.resolve();const n=node('div','fxlabel',str);n.style.left=Math.min(554,Math.max(8,x))+'px';n.style.top=y+'px';fx.append(n);n.style.opacity='0';return animate(n,[{opacity:0,translate:'0 8px'},{opacity:1,offset:.23},{opacity:1,offset:.7},{opacity:0,translate:'0 -18px'}],640,delay).then(()=>n.remove())}
function pulse(i,strong,lamp=false,chain=0){if(!motion()||i<0)return;const [x,y]=cellPos(i),e=node('div','flare '+(lamp?'lamp-pulse':strong?'heavy':'soft')+(chain>=3?' chained':''));Object.assign(e.style,{left:x+'px',top:y+'px',width:'90px',height:'95px'});fx.append(e);animate(e,[{opacity:0,scale:.6},{opacity:strong?.85:.48,offset:.21},{opacity:0,scale:1.21}],lamp?500:strong?412:chain>=3?285:194).then(()=>e.remove());
 const piece=board.children[i].firstChild;
 if(!piece)return;
 if(lamp){animate(piece,[{scale:.84,filter:'brightness(.95)'},{scale:1.105,filter:'brightness(1.33)',offset:.34},{scale:1.05,filter:'brightness(1.19)',offset:.62},{scale:1,filter:'none'}],395);}
 else if(strong){piece.classList.add('water-settle');animate(piece,[{transform:'translateY(-10px) scale(.84)'},{transform:'translateY(0px) scale(1.13,.82)',offset:.34},{transform:'translateY(-2px) scale(.99,1.04)',offset:.62},{transform:'none'}],460)}
 else animate(piece,[{transform:'scale(.87)'},{transform:'scale(1.11,.94)',offset:.36},{transform:'none'}],185)
}
function transit(k,from,x,y,delay){if(!motion())return Promise.resolve();const e=crop(k);e.classList.add('shipment');e.style.left=from[0]+'px';e.style.top=from[1]+'px';e.style.opacity='0';fx.append(e);
 return animate(e,[{opacity:.9,transform:'translate(0,0) scale(.9)'},{opacity:1,offset:.53,transform:'translate('+((x-from[0])*.54)+'px,'+((y-from[1])*.4-35)+'px) scale(.7)'},{opacity:0,transform:'translate('+(x-from[0])+'px,'+(y-from[1])+'px) scale(.3)'}],260,delay).then(()=>e.remove())}
function lockBoard(value){
 lock=value;
 const homeControl=toolsbar?.querySelector('.board-home'),storeControl=$('store');
 if(homeControl)homeControl.disabled=value;
 if(storeControl)storeControl.disabled=value;
 scene.classList.toggle('resolving',value);
}
let deliveryStamp=0;
async function deliver(o,card){
 if(lock||gesture)return;
 const units=[];
 for(const [k,n] of G.needs[o.recipe]){const chosen=s.cells.flatMap((v,i)=>v===k?[i]:[]).slice(0,n);chosen.forEach(i=>units.push({k,i,pos:cellPos(i)}));}
 const run=s,stamp=++deliveryStamp,submittedAt=Date.now();
 const t=card.getBoundingClientRect(),r=stage.getBoundingClientRect(),x=Math.max(22,Math.min(562,(t.left+t.width*.45-r.left)/scale));
 const receipt=G.deliver(s,o.id,submittedAt),timed=receipt.tip>0;audio?.play('delivery',{strength:timed?.84:.60});const {gain,extra}=FreeSupply.delivery(house,o,timed,House);saveHouse();persistRun();
 const restoreFocus=card.contains(document.activeElement)&&document.activeElement.matches(':focus-visible');
 lockBoard(true);card.classList.remove('order-just-ready');card.classList.add('delivering');
 orderTally();
 const announcement=$('delivery-announcement');
 if(announcement)announcement.textContent='';
 units.forEach(({i})=>board.children[i].classList.add('shipped'));
 try{
  const receiptShown=OrderPortraits.thank(card,gain,extra,announcement);
  const destinations=[...card.querySelectorAll('.req')].map(q=>{
   const b=q.getBoundingClientRect();
   return [(b.left-r.left+b.width*.22)/scale-36,(b.top-r.top+b.height*.5)/scale-36];
  });
  const fly=motion()?units.slice(0,8).map(({k,pos},i)=>{
   const slot=G.needs[o.recipe].findIndex(([item])=>item===k);
   const [dx,dy]=destinations[slot]||[x,272];return transit(k,pos,dx,dy,i*24);
  }):[];
  await Promise.all([receiptShown,...fly]);
 }finally{
  if(stamp===deliveryStamp){
   lockBoard(false);
   if(s===run&&screen==='board'){
    const survivor=s.orders.length===1?[...rack.children].find(c=>c!==card):null;
    const previous=survivor?.getBoundingClientRect().left;
    sel=null;paint();
    if(survivor&&rack.firstElementChild){
     const dx=(previous-rack.firstElementChild.getBoundingClientRect().left)/scale;
     animate(rack.firstElementChild,[{transform:'translateX('+dx+'px)'},{transform:'none'}],260);
    }
    if(restoreFocus&&!s.pending&&!s.result){
     const visible=[...rack.children].filter(c=>c.offsetLeft+c.offsetWidth*.5>rack.scrollLeft&&c.offsetLeft+c.offsetWidth*.5<rack.scrollLeft+rack.clientWidth);
     const next=$('board-goal').firstElementChild||visible.find(c=>c.querySelector('.done'))?.querySelector('.done')||visible[0]?.querySelector('.req');
     next?.focus({preventScroll:true});
    }
   }
  }
 }
 if(s!==run||screen!=='board'||stamp!==deliveryStamp)return;
 if(s.pending)reward();else await afterDelivery();
}
async function afterDelivery(){
 if(s.result){audio?.play('win');levelResult();return}
 if(s.queued.length)await drop();
 offerAdventure();
}
function warehouse(){
 const p=panel('仓库','家园 · 储物货架');p.classList.add('warehouse-rack');
 const count=s.stock.filter(Boolean).length;
 const tools=node('div','shelf-meta');tools.append(node('span','','已存 '+count+' / '+s.capacity),node('span','','空位 '+(s.capacity-count)));p.append(tools);
 p.append(node('p','shelf-copy','点格里的物资取回；选中物资后，点空槽存入。'));
 const list=node('div','warehousegrid shelf-grid');list.setAttribute('aria-label','储物架');
 for(let i=0;i<s.stock.length;i++){
  const k=s.stock[i],locked=i>s.capacity,unlock=i===s.capacity,inside=!locked&&!unlock;
  const n=button(k?'取回'+names[k]:unlock?'打开备用格':locked?'封闭储物格':'空仓位 '+(i+1),()=>{
   if(locked)return;if(unlock){FreeSupply.use(s,()=>G.unlock(s));persistRun();paint(false);warehouse();return}
   if(k){sel=G.retrieve(s,i);audio?.play('pickup',{kind:soundKind(k)});persistRun();close();paint();return}
   if(!s.cells[sel]||G.isTool(s.cells[sel]))return toast('先选中棋盘上的物资，再放进空位');
   const item=s.cells[sel];G.stock(s,sel,i);audio?.play('drop',{kind:soundKind(item)});sel=null;close();after();toast('物资已放进仓库');
  },'slot shelf-slot '+(locked?'sealed':unlock?'expand':k?'filled':'vacant'),'');
  n.append(sceneSymbol('cubby'));
  if(k)n.append(crop(k));
  if(inside&&!k)n.append(node('span','slot-empty','空位'));
  if(unlock||locked)n.append(sceneSymbol(unlock?'open':'lock'));
  if(unlock)n.append(node('small','slot-empty','打开'));
  if(locked)n.disabled=true;list.append(n);
 }
 p.append(list);const row=node('div','actions');row.append(sceneButton('返回补给桌',close,'supplies','shelf-exit'));p.append(row);
}
function removePanel(i){const k=s.cells[i];if(!k||G.isTool(k))return;const p=panel('删除 '+names[k]);p.append(node('p','','移除后无法取回。'));acts(p,[['取消',close,true],['确认删除',()=>{FreeSupply.use(s,()=>G.remove(s,i));sel=null;close();after();toast('已删除'+names[k])}]])}
function reward(){const p=panel('神秘顾客物资','领取补给 · 3/3',null);p.append(node('p','','3 位神秘顾客的订单已送达。免费领取 12 件物资；棋盘空位不足时，剩余物资会等有空位再落下。'));acts(p,[['免费获取',async()=>{if(!G.claim(s))return;persistRun();close();await drop();if(s.result)levelResult();else offerAdventure()}]])}
async function drop(){if(lock)return;const its=G.drop(s);if(its.length){audio?.play('drop',{kind:'metal'});persistRun();}if(!its.length){if(s.queued.length)toast('棋盘已满，腾出空格后自动落下');return}lockBoard(true);
 try{paint();await Promise.all(its.map(({i},j)=>animate(board.children[i].firstElementChild,[{opacity:0,translate:'0 -50px',scale:.65},{opacity:1,translate:'0 0px',scale:1}],370,j*38)));if(s.queued.length)toast('剩余 '+s.queued.length+' 件将自动落下')}finally{lockBoard(false)}}
function levelResult(){
 const r=s.result;if(!r||s.pending)return play();
 setScreen('result','dispatch-complete');backdrop(true);
 const form=node('section','completed-docket');form.setAttribute('aria-labelledby','dispatchTitle');
 const party=node('div','dispatch-people ready');party.setAttribute('aria-hidden','true');
 const present=RoomResidents.present(house,linaSeen);
 const recipients=['lina','zhou','child'].filter(who=>present.includes(who));
 recipients.forEach((who,i)=>party.append(OrderPortraits.attach(null,who,i,true)));
 form.append(party);
 const mark=node('span','dispatch-stamp','已交齐');
 const h=node('h1','', '第 '+r.level+' 关通关');h.id='dispatchTitle';
 const totals=node('div','order-report'),total=Math.min(4,r.level+1);
 totals.append(line('已送达',total+' / '+total+' 单'),line('限时奖励',r.tips>0?'建材 +1':'已过期'));
 const plan=nextAdventure();
 form.append(node('div','dispatch-eyebrow','沿海避难站  /  补给记录'),mark,h,totals);
 if(plan){
  form.classList.add('with-task');
  const goal=node('div','result-task'),copy=node('div','task-summary');
  copy.append(node('small','',plan.status),node('b','',plan.title));
  goal.append(taskIcon(plan),copy);form.append(goal);
 }else form.append(node('p','dispatch-copy','本批委托已送达。棋盘和仓库里的物资会带到下一关。'));
 const divider=node('div','dispatch-divider');divider.setAttribute('aria-hidden','true');form.append(divider);
 const next=node('div','dispatch-actions');
 const advance=sceneButton('下一关',()=>{if(G.nextLevel(s)){sel=null;rackOffset=0;persistRun();play()}},'supplies','dispatch-next','下一关');
 if(plan)next.append(advance,sceneButton(plan.action,visitAdventure,'house','dispatch-build go-build'));
 else next.append(sceneButton('返回家园',home,'house','dispatch-home','回家'),advance);
 form.append(next);scene.append(form);OrderPortraits.idle(party);
 const screenId=screen;
 if(motion())animate(mark,[{opacity:0,scale:1.22,rotate:'-11deg'},{opacity:1,scale:.96,rotate:'-7deg',offset:.67},{opacity:1,scale:1,rotate:'-8deg'}],350);
 if(screenId==='result')h.setAttribute('tabindex','-1');h.focus({preventScroll:true});
}
// Capture once across the viewport, including the margins around the scaled
// stage. A click opening a dialogue has already passed this handler.
document.addEventListener('click',e=>{
 if(!activeDialogue||soundSwitch.contains(e.target))return;
 e.stopPropagation();
 activeDialogue.advance();
},true);
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||lock)return;if(activeDialogue){activeDialogue.finish();return}if(layer.childElementCount){if(!s?.pending)close()}else if(screen!=='home')home()});

