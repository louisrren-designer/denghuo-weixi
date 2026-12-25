// Chapters derive from completed facilities, so reading or previewing cannot grant construction.
const LinaDialogue=(()=>{
 const key='shelter-winter-scenes-v1';
 const order=['intro','reunion','shelter','draft','pantry','watch'];
 const line=(who,words,face)=>({who,words,face});
 const L=words=>line('林姨',words,'lina'),R=words=>line('林姨',words,'relieved'),X=words=>line('小满',words,'child'),Z=words=>line('周叔',words,'caretaker');
 const N=(who,words)=>line(who,words,'');
 const chapters={
  prologue:{number:'00',title:'寒潮第一夜',lines:[
   N('寒潮第七天','全球寒潮没有退。港城从没下过雪，今晚，海一直冻到了码头。'),
   N('电台 · 19:40','最后一班撤离车取消。供暖停了。请留在室内，清点饮水、食物和备用电。'),
   N('沿海公寓','窗外的楼一栋接一栋熄了。你摸黑拿起物资清单，门外响了三下。')]},
  intro:{number:'01',title:'楼道停电',lines:[
   L('别关门。小满还在外面，路灯全黑了，他找不到这栋楼。'),
   L('我和他约好了：看不清门牌，就看咱家窗边。灯一亮，他就知道往哪走。'),
   L('补给桌上有张「家里留盏灯」。交齐电池和营灯，拿到电源组件，就能给窗边点灯。')]},
  reunion:{number:'02',title:'门外两只水壶',lines:[
   X('我看见了！就这一扇窗亮着。我数着楼层上来的，没走错。'),
   X('可是两只水壶都是空的。楼下的水龙头拧到底，也没出一滴水。'),
   R('我壶底还有两口，你先喝。咱们把储水箱装上，楼里来借水的人就不用再下楼找了。')]},
  shelter:{number:'03',title:'把灯留到天亮',lines:[
   X('水接满了。最大的那壶给周叔吧，他把手套给了我，自己的手都冻红了。'),
   R('那就在壶上写他的名字。灯也别关，他还没回来。'),
   X('等一下。刚才是门那边响，这次……是在窗户那儿。')]},
  draft:{number:'04',title:'破窗灌风',lines:[
   X('周叔！你回来啦。看，窗帘底下积了一层雪。'),
   Z('我在楼下看见灯才找上来。玻璃掉了一块，风正从破口灌进来。'),
   Z('我顶着左边，你把挡板的扣子扣上。窗一封，大家就能挪回来，靠近灯坐。')]},
  pantry:{number:'05',title:'走廊里的空碗',lines:[
   Z('挡板扣严了，手终于能从袖子里伸出来。刚才三楼那孩子捧着两个空碗，在外头没敢敲门。'),
   X('我叫住他了。他把大碗递给我，说是给奶奶的。小碗是自己的，他一直攥着。'),
   R('去备好储备柜，热一罐给他们送下去。两个碗都盛满。')]},
  watch:{number:'06',title:'换你睡一会儿',lines:[
   X('两只碗都送到了。奶奶把小碗往他手里一推，说：这回你先吃。'),
   Z('三楼还有两户没应门。天亮我再带水和吃的上去。要是有人敲三下，我来开门。'),
   R('你先睡，我来守门。对岸好像也有人亮了灯。窗边那盏灯，别关。')]}
 };
 const built=(h,k)=>h.built.includes(k);
 // Catch up on older saves or free exploration without telling players to rebuild what they see.
 function linesFor(h,id){
  const lines=chapters[id].lines.map(x=>({...x}));
  if(id==='intro'&&built(h,'power'))lines[2].words='补给桌上原先就那一张「家里留盏灯」。多亏你把营灯点亮，小满才有地方认。';
  else if(id==='intro'&&h.component)lines[2].words='电源组件已经拿回来了。快去接上营灯，我去窗边看看有没有人影。';
  if(id==='reunion'&&built(h,'water'))lines[2].words='储水箱已经装好。你先喝，我再灌两壶，给楼里还没回家的人留着。';
  if(id==='shelter'&&built(h,'window'))lines[2].words='刚才是窗玻璃响。好在挡板扣住了，没再往里进雪。';
  if(id==='draft'&&built(h,'window')){
   lines[0].words='周叔！你回来啦。窗帘底下的雪还没化，好在风已经停了。';
   lines[1].words='我在楼下看见灯才找上来。玻璃掉了一块，你们用挡板把破口封住了？';
   lines[2].words='扣子都扣严了。来，大家往里坐，别挨着冷玻璃。';
  }
  if(id==='pantry'&&built(h,'food'))lines[2].words='储备柜里有罐头。先热一罐给他们送下去，两个碗都盛满。';
  return lines;
 }
 function reached(h,id){switch(id){case'prologue':case'intro':return true;case'reunion':return built(h,'power');case'shelter':case'draft':return built(h,'power')&&built(h,'water');case'pantry':return reached(h,'draft')&&built(h,'window');case'watch':return reached(h,'pantry')&&built(h,'food');default:return false;}}
 function next(h,seen,atWindow=false){return order.find(id=>reached(h,id)&&!seen.includes(id)&&(id!=='draft'||atWindow||built(h,'window')))||null}
 function current(h,seen){return order.filter(id=>seen.includes(id)&&reached(h,id)).at(-1)||'intro'}
 function read(storage){try{const v=JSON.parse(storage.getItem(key));return Array.isArray(v)?v.filter(x=>x==='prologue'||order.includes(x)):[]}catch{return []}}
 function finish(storage,seen,id){if(!seen.includes(id))seen.push(id);try{storage.setItem(key,JSON.stringify(seen))}catch{}}
 function reset(storage,seen){seen.splice(0,seen.length);try{storage.setItem(key,'[]')}catch{}}
 function opening(seen){return !seen.includes('intro')&&!seen.includes('prologue')?'prologue':null}
 return {chapters,order,next,current,read,finish,reached,reset,opening,linesFor};
})();
const linaSeen=LinaDialogue.read(houseStorage);
let dialogueExit=null;
function linaTalk(name=LinaDialogue.current(house,linaSeen),preview=false,aside=null){
 if(screen!=='home'||layer.childElementCount||headingThere||!LINA)return;
 const ending=!preview&&!aside&&name==='watch'&&!linaSeen.includes(name);
 const opening=name==='prologue',ch=LinaDialogue.chapters[name],lines=aside?[{...aside}]:LinaDialogue.linesFor(house,name);let index=0;
 if(opening)audio?.scene('intro');else audio?.play('dialogue');
 const trigger=document.activeElement;
 const view=node('section',opening?'vn-scene vn-prologue':'vn-scene');view.setAttribute('role','dialog');view.setAttribute('aria-modal','true');view.setAttribute('aria-label',opening?'序章 · 全球寒冬':'寒冬故事对白');
 const headline=node('div','vn-top');headline.append(node('span','vn-chapter',aside?'沿海公寓 · '+aside.who:opening?'序章 · '+ch.title:'第 '+ch.number+' 幕 · '+ch.title));
 const portrait=node('div','vn-figure');portrait.setAttribute('role','img');
 const box=node('div','vn-box'), title=node('h2','vn-name'),copy=node('p','vn-copy'),buttons=node('div','vn-actions'),indexLabel=node('span','vn-count');copy.id='vnLine';copy.setAttribute('aria-live','polite');
 function finish(){
  if(dialogueExit!==finish)return;dialogueExit=null;if(!preview)LinaDialogue.finish(houseStorage,linaSeen,name);
  if(opening){delete stage.dataset.cinematic;audio?.scene(house.built.includes('power')?'warm':'home');if(!preview)afterOpening();}
  layer.classList.remove('vn-open');scene.classList.remove('vn-behind');close();if(trigger?.matches?.('button')&&trigger.isConnected)trigger.focus({preventScroll:true});
  if(!preview){setRoomText();if(ending)trialEnd();else requestAnimationFrame(cueLina);}
 }
 function advance(){audio?.play('dialogue');if(index>=lines.length-1)return finish();index++;paint();}
 box.tabIndex=0;box.setAttribute('role','button');box.setAttribute('aria-labelledby','vnLine');box.setAttribute('aria-describedby','vnHint');box.addEventListener('click',advance);
 buttons.append(indexLabel,node('span','vn-hint','点击继续'));buttons.lastChild.id='vnHint';box.append(title,copy,buttons);if(opening){stage.dataset.cinematic='prologue';view.append(box);}else view.append(headline,portrait,box);
 function paint(){const item=lines[index];title.textContent=item.who;copy.textContent=item.words;
 if(opening&&motion())for(const el of [title,copy]){el.getAnimations().forEach(a=>a.cancel());el.animate([{opacity:0,translate:'0 3px'},{opacity:1,translate:'0 0'}],{duration:340,easing:'ease-out'});}
 portrait.className='vn-figure speaker-'+item.face;portrait.setAttribute('aria-label',item.who+'的立绘');
 indexLabel.textContent=String(index+1).padStart(2,'0')+' / '+String(lines.length).padStart(2,'0');buttons.lastChild.textContent=index===lines.length-1?(opening&&!preview?'点击进入第一幕':ending?'结束剧情':'点击返回'):'点击继续';}
 view.addEventListener('keydown',e=>{if(e.key==='Tab'||e.key==='Enter'||e.key===' '){e.preventDefault();if(e.key==='Tab')box.focus({preventScroll:true});else advance();}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finish();}});
 dialogueExit=finish;scene.inert=true;scene.classList.add('vn-behind');notice.textContent='';notice.classList.remove('on');layer.classList.add('vn-open');layer.replaceChildren(view);paint();box.focus({preventScroll:true});
}
function cueLina(){let ch=LinaDialogue.opening(linaSeen)||LinaDialogue.next(house,linaSeen,currentStation==='window');if(ch)linaTalk(ch)}
function chapterMenu(){
 if(headingThere)return;
 const p=panel('寒冬六幕','冬夜 · 剧情回看'), list=node('div','chapter-list');
 for(const id of ['prologue',...LinaDialogue.order]){const ch=LinaDialogue.chapters[id],unread=!LinaDialogue.reached(house,id)||!linaSeen.includes(id);
  const b=button(id==='prologue'?'回看序章':ch.title,()=>{close();linaTalk(id,id==='prologue'||unread);},'chapter-item','');
  b.append(node('span','chapter-index',ch.number),node('b','',id==='prologue'?'序章 · '+ch.title:ch.title),node('small','',id==='prologue'?'回看':unread?'预览剧透':id===LinaDialogue.current(house,linaSeen)?'当前':'回看'));list.append(b);}
 p.append(list);const row=node('div','actions chapter-actions');
 row.append(button('重新开始游戏',confirmGameReset,'physical alt story-reset'),button('回到家园',close,'physical'));p.append(row);
}

function confirmGameReset(){
 const p=panel('重新开始游戏？','灯火未熄',chapterMenu);
 p.append(node('p','','剧情、关卡、订单、棋盘、仓库和家园建设进度都会清空。你会从序章和第一关重新开始，此操作无法撤销。'));
 acts(p,[['取消',chapterMenu,true],['确认重新开始',restartGame]]);
 p.querySelector('.actions button').focus({preventScroll:true});
}

// Story replay leaves the merge run, inventory and account of supplies intact.
function trialEnd(confirming=false){
 const p=panel(confirming?'重置剧情？':'试玩剧情已结束','灯火未熄  ·  寒冬第一夜',confirming?()=>trialEnd():close);
 p.classList.add('task-offer','trial-end');
 const art=node('div','task-art');art.append(sceneSymbol('house'));p.prepend(art);
 const hint=node('p','task-note',confirming?'从序章重新建设家园，返还电源和建材。保留关卡、订单、棋盘与仓库。':'您可以继续合成，或者重置剧情。');
 hint.id='trial-note';p.setAttribute('aria-describedby',hint.id);p.append(hint);
 const row=node('div','actions');
 if(confirming){
  row.append(button('取消',()=>trialEnd(),'physical alt'),button('确认重置',()=>{
   if(!p.isConnected||lock)return;
   house.tokens+=house.built.filter(k=>k!=='power').length;
   if(house.built.includes('power'))house.component=1;
   house.built=[];house.seen=false;saveHouse();
   LinaDialogue.reset(houseStorage,linaSeen);home();
  },'physical go-build'));
 }else{
  row.append(button('重置剧情',()=>trialEnd(true),'physical alt'),button('继续合成',()=>{
   if(s?.result&&!s.pending&&G.nextLevel(s)){sel=null;rackOffset=0;persistRun()}
   enterBoard();
  },'physical go-build'));
 }
 p.append(row);
}
