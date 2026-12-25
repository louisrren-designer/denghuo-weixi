const facilities=[
 {id:'water',name:'储水角',desc:'储水箱',status:'饮用水 ×12'},
 {id:'food',name:'应急储备柜',desc:'储备箱',status:'罐头 ×8 · 急救包 ×1'},
 {id:'power',name:'备用电源',desc:'应急营灯',status:'备用照明已接通'},
 {id:'window',name:'加固观景窗',desc:'窗户挡板',status:'窗户防护已安装'}
];
let rig=null,roomCanvas=null,homeTimer=0,mains=false,homeUi=null,currentStation='hall',headingThere=false,lightPreview=null;
function enterBoard(){if(s)return play();s=G.start(1000,0,8);sel=null;rackOffset=0;combo=0;persistRun();play();}
function restartGame(){
 if(screen!=='home'||lock)return;
 House.reset(houseStorage,house);
 LinaDialogue.reset(houseStorage,linaSeen);
 RunStorage.reset(houseStorage);
 s=null;sel=null;combo=0;lastMerge=0;rackOffset=0;
 clearTimeout(toastTimer);
 home();
}
function afterOpening(){if(mains){clearTimeout(homeTimer);homeTimer=setTimeout(()=>{mains=false},1400);}}
function teardownRoom(){if(rig){rig.suspend();rig=null}clearTimeout(homeTimer);homeUi=null;lightPreview=null;}
function nextWork(){
 if(!house.built.includes('power'))return ['power','接上备用电','目标：给小满留一盏灯'];
 if(!house.built.includes('water'))return ['water','备好饮用水','目标：建设储水角'];
 if(!linaSeen.includes('draft'))return ['draft','去窗边查看','窗边传来响声'];
 if(!house.built.includes('window'))return ['window','加固观景窗','目标：扣好窗户挡板'];
 if(!house.built.includes('food'))return ['food','准备夜间口粮','目标：建好储备柜'];
 return ['', '去补充物资','灯、水和口粮都已备好'];
}
function desiredSite(){
 const [target]=nextWork();
 if(target==='draft')return 'snow';
 if(target==='power')return house.component?'power':'desk';
 return target&&house.tokens>0?target:'desk';
}
// Re-evaluate from the same story and inventory as the home task.
// Going to a site must never spend resources. Only roomAction builds it.
function nextAdventure(){
 const pending=LinaDialogue.next(house,linaSeen);
 if(pending){
  const ch=LinaDialogue.chapters[pending];
  return {site:'story',title:ch.title,action:'回家看剧情',note:'第 '+ch.number+' 幕已开启，回家继续故事。',icon:'lounge',status:'剧情已开启'};
 }
 const site=desiredSite();
 if(site==='desk')return null;
 const plans={
  power:['接上备用电','去接电源','接上电源，给窗边的营灯通电。','pipa'],
  water:['建设储水角','去建储水角','装好储水箱，给大家留足饮用水。','chest'],
  snow:['窗边传来响声','去窗边查看','到窗边看看，冷风是从哪里灌进来的。','window'],
  window:['加固观景窗','去封破窗','扣紧窗户挡板，挡住灌进屋里的冷风。','window'],
  food:['建设储备柜','去建储备柜','把口粮收进柜子，给楼里的人留一份。','twins']
 };
 const [title,action,note,icon]=plans[site];
 const status=site==='power'?'电源组件已送达':site==='snow'?'剧情线索':'建材 '+house.tokens+' 份 · 需 1 份';
 return {site,title,action,note,icon,status};
}
function visitAdventure(){
 const plan=nextAdventure();
 home();
 if(!plan||plan.site==='story'||screen!=='home')return;
 if(plan.site==='snow'){roomAction('snow');return}
 // A new 3D room always starts in the hall. In compatibility mode the
 // primary control already names the next build and still needs a tap.
 if(rig)rig.go(plan.site);
}
function deskCaption(run,near=false){
 if(run?.pending)return near?'领取待取补给':'去领待取补给';
 if(run?.result)return near?'查看通关记录':'去查看通关记录';
 return near?'补充物资':'去补充物资';
}
function setRoomText(){
 if(!homeUi){if(!rig&&scene.querySelector('.roomFallback'))fallbackRoom();return;}
 if(lightPreview!==null){paintLightPreview();return}
 homeUi.inspector.hidden=true;homeUi.lower.hidden=false;homeUi.dialog.hidden=false;homeUi.pins.hidden=false;
 const {speaker,goal,primary,detour,back,caption,marker,avatar}=homeUi;
 const at=LinaDialogue.chapters[LinaDialogue.current(house,linaSeen)],target=desiredSite();
 speaker.textContent='第 '+at.number+' 幕 · '+at.title;
 avatar.classList.toggle('relieved',house.built.includes('power'));
 const work=nextWork(),atView=currentStation==='view',canReply=!work[0]&&linaSeen.includes('watch');
 goal.textContent=canReply&&atView?'对岸也有人亮起了灯':work[2];
 detour.classList.toggle('watch-light',canReply&&!atView);
 if(canReply&&atView)rig?.reply();
 goal.dataset.missingMaterials=String(target==='desk'&&['water','window','food'].includes(work[0]));
 if(goal.dataset.missingMaterials==='true')goal.textContent=work[1]+' · 缺 1 份建材';
 primary.dataset.destination=target;
 const labels={power:currentStation==='power'?'接上备用电':'去接备用电',
  water:currentStation==='water'?'建设储水角':'去储水角',
  food:currentStation==='food'?'建设储备柜':'去储备柜',
  window:currentStation==='window'?'安装窗户挡板':'去窗边加固',
  snow:'去窗边查看',desk:deskCaption(s,currentStation==='desk')};
 caption.textContent=headingThere?'正在走近…':labels[target];
 for(const x of [back,primary,detour])x.disabled=headingThere;
 back.classList.toggle('selected',currentStation==='hall');primary.classList.toggle('selected',currentStation===target);detour.classList.toggle('selected',currentStation==='window'||atView);
 const markerCopy={desk:'补充物资',power:'接上电源',water:'安装储水箱',food:'安装储备柜',window:'封住破窗'};
 for(const [key,el] of Object.entries(marker)){
  el.textContent=key==='desk'?deskCaption(s,true):(currentStation===key&&!house.built.includes(key)?markerCopy[key]:key==='window'?(house.built.includes('window')?'挡板已装好':'破裂的观景窗'):facilities.find(f=>f.id===key)?.name||'');
  el.classList.toggle('notgoal',key!==target);
 }
 const paper=OrderSheet.from(G,names,s,house);
 rig?.sheet(paper);marker.desk.setAttribute('aria-description',paper.title+'：'+(paper.rows.length?paper.rows.map(x=>x.name+' '+x.have+'/'+x.qty).join('，'):paper.note));
 rig?.objective(target==='snow'?'window':target);
 rig?.residents(RoomResidents.people(house,linaSeen));
}
function home(){
 if(lock&&screen==='board')return;
 setScreen('home','room3d storm-room'); currentStation='hall';headingThere=false;
 const first=!house.seen,startsPrologue=!!LinaDialogue.opening(linaSeen);
 if(startsPrologue)stage.dataset.cinematic='prologue';
 audio?.scene(startsPrologue?'intro':house.built.includes('power')?'warm':'home');audio?.weather({draft:!house.built.includes('window'),gust:.28});
 house.seen=true;saveHouse();mains=first||startsPrologue;
 if(roomCanvas&&!Room3D.canvasAvailable(roomCanvas)){Room3D.release(roomCanvas);roomCanvas=null;}
 const c=roomCanvas??=node('canvas','roomCanvas');c.tabIndex=0;c.id='roomCanvas';c.setAttribute('aria-label','临海住宅。拖动转视角，点目标走近。键盘方向键转头，回车去补给桌，E 去备用电源，G 去窗边看雪，H 回客厅。');
 const dialog=node('section','lina lina-teaser');dialog.setAttribute('aria-label','林姨的对话');const id=node('div','lina-identity');
 const avatar=node('div','lina-avatar'),label=node('div','lina-contact'),speaker=node('small','');
 avatar.setAttribute('aria-hidden','true');avatar.append(node('i','lina-avatar-image'));
 label.append(node('b','','林姨'),speaker);
 const replay=button('查看六幕剧情',chapterMenu,'lina-fold','六幕剧情');
 id.append(avatar,label,replay);dialog.append(id);
 const lower=node('div','walkdock'),docktop=node('div','walkdock-top'),goal=node('span','taskline'),buttons=node('div','walk-actions');
 goal.setAttribute('role','status');docktop.append(goal,sceneButton('设施',facilityDirectory,'facility','walk-gear','设施'));
 const back=sceneButton('客厅',()=>roomAction('hall'),'lounge','walk-nav');
 const primary=sceneButton('任务地点',()=>roomAction(desiredSite()),'supplies','walk-nav task-nav','');
 const caption=node('small','task-nav-caption');caption.id='task-destination';primary.setAttribute('aria-describedby',caption.id);const navtext=node('span','task-nav-text');navtext.append(node('span','','任务地点'),caption);primary.append(navtext);
 const detour=sceneButton('窗边',()=>roomAction('snow'),'window','walk-nav');
 buttons.append(back,primary,detour);lower.append(docktop,buttons);
 const marker=Object.fromEntries([['desk','补给桌'],...facilities.map(f=>[f.id,f.name])].map(([id,label])=>{
  return [id,button(label,()=>roomAction(id),'walk-pin')];
 }));
 const pins=node('div','world-pins');for(const e of Object.values(marker)){e.hidden=true;pins.append(e);}
 const inspector=node('section','light-preview');inspector.hidden=true;inspector.setAttribute('aria-label','光影对照');
 scene.append(c,pins,dialog,lower,inspector);
 try{rig=Room3D.start(c,{house,mains:()=>mains,activate:roomAction,onStation:(id,moving)=>{if(!moving){currentStation=id;dialog.classList.toggle('withdraw',id==='window'||id==='view')}headingThere=moving;setRoomText();if(!moving)requestAnimationFrame(cueLina);},markers:marker,onLost:()=>{rig=null;roomCanvas=null;homeUi=null;headingThere=false;lightPreview=null;fallbackRoom()}});
  homeUi={speaker,goal,primary,detour,back,caption,marker,avatar,inspector,lower,dialog,pins};setRoomText();if(first&&!startsPrologue)afterOpening();
  requestAnimationFrame(()=>{if(c.isConnected)cueLina()});
 }
 catch(e){Room3D.release(c);roomCanvas=null;console.warn('3D scene unavailable',e);fallbackRoom();}
}
function roomAction(id){
 if(screen!=='home'||layer.childElementCount||rig?.walking()||lightPreview!==null)return;
 if(id.startsWith('resident:')){
  const aside=RoomResidents.aside(id.slice(9),house,linaSeen);
  if(aside)linaTalk(LinaDialogue.current(house,linaSeen),true,aside);
  return;
 }
 if(id==='hall'){if(!rig){currentStation='hall';fallbackRoom();return}if(rig?.station()==='hall')rig.recenter();else rig?.go('hall');return}
 if(id==='snow'){if(!rig){currentStation=house.built.includes('window')?'view':'window';fallbackRoom();return;}const spot=house.built.includes('window')?'view':'window';if(rig.station()===spot){rig.recenter();cueLina();}else rig.go(spot);if(spot==='window')rig.kick();return}
 if(id==='desk'){if(rig&&rig.station()!=='desk')return rig.go('desk');return enterBoard();}
 if(id==='radio')return setupHome();
 if(id==='notes')return supplies();
 if(id==='switch'){clearTimeout(homeTimer);mains=true;homeTimer=setTimeout(()=>{mains=false},850);return}
 const f=facilities.find(f=>f.id===id);if(!f)return;
 if(rig&&id==='power'&&rig.station()!=='power')return rig.go('power');
 if(rig&&['water','food','window'].includes(id)&&rig.station()!==id){return rig.go(id);} 
 const build=House.build(house,id);
 if(build==='ok'){if(id==='power'){audio?.play('power');audio?.scene('warm');}else audio?.play('install',{kind:id==='window'?'metal':'wood'});saveHouse();rig?.refresh(id==='window');rig?.focus(id);if(id==='window'&&!rig&&currentStation==='window')currentStation='view';setRoomText();if(id==='window')toast('挡板扣紧了，风停了');if(!rig)return;if(rig){const active=homeUi;setTimeout(()=>{if(screen==='home'&&active===homeUi)cueLina();},motion()?(id==='power'?850:610):0)}return}
 if(build==='built'){setRoomText();toast(f.status);return}
 toast(f.id==='power'?'还缺电源组件。先到补给桌交「家里留盏灯」。':'还缺 1 份建设物资：去补给桌交订单');
}
function fallbackRoom(){
 const atWindow=currentStation==='window'||currentStation==='view';
 const canReply=atWindow&&house.built.includes('food')&&linaSeen.includes('watch');
 const stageCopy=node('div','roomFallback'+(atWindow?' fallback-window':''));
 if(canReply){
  const lights=node('div','fallback-lights');lights.setAttribute('role','img');lights.setAttribute('aria-label','对岸亮起三盏灯');
  for(let i=0;i<3;i++)lights.append(node('i'));
  stageCopy.append(lights);
 }
 const f=node('section','roomFallbackControls');
 f.append(node('small','fallback-kicker','沿海公寓 · 兼容模式'),node('h1','',atWindow?'窗边':'灯火未熄'));
 const context=canReply?'对岸也有人亮起了灯。':atWindow?(house.built.includes('window')?'挡板挡住了风，海湾还在下雪。':'雪从玻璃破口吹了进来。'):'3D 暂不可用，仍可补给、建设和继续剧情。';
 f.append(node('p','',context));
 const target=desiredSite(),work=nextWork(),labels={desk:deskCaption(s,true),power:'接上备用电',water:'建设储水角',snow:'查看破窗',window:'安装窗户挡板',food:'建设储备柜'};
 const main=sceneButton('任务地点',()=>roomAction(target),target==='desk'?'supplies':target==='snow'||target==='window'?'window':'facility','fallback-next',labels[target]);
 const nav=node('div','fallback-nav');
 const hall=sceneButton('客厅',()=>roomAction('hall'),'lounge');
 const window=sceneButton('窗边',()=>roomAction('snow'),'window');
 (atWindow?window:hall).setAttribute('aria-current','location');
 nav.append(hall,main,window);
 const row=node('div','fallback-shortcuts');row.append(sceneButton('物资清单',supplies,'storage'),sceneButton('查看六幕剧情',chapterMenu,'lounge','fallback-story','六幕剧情'));
 const missing=target==='desk'&&['water','window','food'].includes(work[0]);
 f.append(node('p','fallback-goal',missing?work[1]+' · 缺 1 份建材':work[2]),nav,row);
 scene.replaceChildren(stageCopy,f);requestAnimationFrame(()=>{if(f.isConnected)cueLina()});
}
function facilityDirectory(){if(headingThere)return;
 const p=panel('房间设施','沿海的家');
 const list=node('div','walk-list');
 for(const item of facilities){const built=house.built.includes(item.id);
  list.append(button(item.name,()=>{close();headingThere=false;roomAction(item.id);setRoomText();},'physical alt',item.name+(built?' · 已完成':'')));
 }
 p.append(list);acts(p,[['光影对照',()=>{close();startLightPreview()}]]);acts(p,[['试断电',()=>{close();roomAction('switch')},true],['物资清单',supplies,true],['补给指南',setupHome,true]]);
}
function startLightPreview(){
 if(!rig||headingThere)return;
 lightPreview=false;rig.compare(false);
 if(rig.station()!=='light')rig.go('light');
 paintLightPreview();
}
function paintLightPreview(){
 if(!homeUi)return;
 const {inspector,lower,dialog,pins}=homeUi;inspector.hidden=false;lower.hidden=true;dialog.hidden=true;pins.hidden=true;
 const heading=node('b','', '同一镜头 · 光影对照');
 const how=node('p','',headingThere?'正在走近观景位…':'只切换营灯，不修改家园进度。');
 const row=node('div','light-compare-row');
 for(const [light,label] of [[false,'停电'],[true,'营灯亮起']]){const b=button(label,()=>{if(headingThere)return;lightPreview=light;rig.compare(light);paintLightPreview();},'plan');b.disabled=headingThere;b.setAttribute('aria-pressed',String(lightPreview===light));row.append(b);}
 const end=button('退出对照',()=>{if(headingThere)return;rig.compare(null);lightPreview=null;setRoomText();},'plan');end.disabled=headingThere;
 row.append(end);inspector.replaceChildren(heading,how,row);
}
function supplies(){const p=panel('家中储备','沿海的家 · 物资清单');
 for(const f of facilities)p.append(line(f.name,house.built.includes(f.id)?f.status:'尚未建设'));
 p.append(line('建设物资',String(house.tokens)),line('未安装的电源组件',String(house.component)));
 acts(p,[['合上清单',close,true]]);
}
s=RunStorage.read(houseStorage,G);
home();
