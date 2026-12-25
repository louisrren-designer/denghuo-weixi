// Standalone inspection build. Same WebGL renderer and materials as index.html.
// Run after build.cjs and qa-fixtures.cjs. No production storage access.
const fs=require('fs');
let h=fs.readFileSync('dist/qa-portrait-fixture.html','utf8')
 .replace('灯火未熄｜寒冬第一夜','灯火未熄｜林姨 · 室内模型')
 .replace("facing==='hall'?56","facing==='hall'?64")
 .replace("hosts.draw({eye,mains,backup,t,active,roam,","hosts.draw({eye,mains,backup,t:reviewTime(t),active:true,roam:false,")
 .replace("const G=Game;", `let previewRun=!matchMedia('(prefers-reduced-motion: reduce)').matches,previewAt=0,previewStart=performance.now();
 function reviewTime(t){return previewAt+(previewRun?Math.max(0,t-previewStart):0)}
 const G=Game;`)
 .replace("vf=56,fovBase=56","vf=64,fovBase=64")
 .replaceAll('window.localStorage','reviewStorage').replaceAll('localStorage.','reviewStorage.')
 .replace('<script>', '<script>const reviewStorage={getItem:()=>null,setItem(){},removeItem(){}};')
 .replace('const stormActive=motion()&&comparison===null;', 'const stormActive=false;')
 .replace('if(previous&&comparison===null)quality.observe(t-previous);','')
 .replace('let station=\'hall\',pose={...Walk.stations.hall}',"let station='hall',pose=Walk.stations.hall")
 .replace('rig?.residents(RoomResidents.people(house,linaSeen));',"rig?.residents(RoomResidents.people(house,linaSeen).slice(0,1));")
 .replace('house.built.includes(\'power\'):comparison','reviewWarm:comparison')
 .replace('const G=Game;', 'let reviewWarm=true; const G=Game;')
 .replace('</head>',`<style>
 #scene>*:not(canvas),.sound-toggle,#fx,#notice,#layer{display:none!important}
 #roomCanvas{pointer-events:none}
 #review{position:absolute;inset:0;z-index:120;background:linear-gradient(#0b161caa,transparent 15%,transparent 78%,#0a161ae8);touch-action:none;cursor:grab;color:#fffbf3;font:25px system-ui}
 #review:active{cursor:grabbing}
 #review header{position:absolute;top:45px;left:43px;right:43px;display:flex;align-items:center;justify-content:space-between}
 #review header strong{font-size:38px;font-family:Songti SC,serif;letter-spacing:.09em}
 #review small{color:#eee5d5;font-size:22px;letter-spacing:.06em}
 #review footer{position:absolute;bottom:28px;left:33px;right:33px;text-align:center}
 #review nav{display:flex;gap:8px;padding:8px;background:#132126df;border-radius:22px;border:1px solid #f1e5d737;box-shadow:0 7px 24px #0003}
 #review button{min-height:69px;border:0;border-radius:15px;color:inherit;flex:1;background:none;font-size:25px;font-weight:600}
 #review button:hover{background:#ffffff1c}
 #review button[aria-pressed=true]{color:#31251a;background:#edc38d}
 #review nav+nav{margin-top:11px}
 #review footer small{display:block;margin-bottom:10px;text-shadow:0 2px 6px #000}
 </style></head>`);
const ui=`
{
 const overlay=document.createElement('section');overlay.id='review';
 overlay.innerHTML='<header><strong>林姨</strong><small>灯火未熄　/　寒冬第一夜</small></header><footer><small>左右拖动换角度，点动作可定格</small><nav aria-label="动作"></nav><nav aria-label="视角"></nav><nav aria-label="景别及照明"></nav></footer>';
 stage.append(overlay);
 const nav=overlay.querySelectorAll('nav'), controls=[],view=Walk.stations.hall;
 let angle=0,detail=1,start=null;
 function update(){
  const [range,y,height]=[[2.30,.59,1.32],[1.12,1.168,1.5],[.60,1.402,1.54]][detail],a=(detail===0?.37-.47*Math.max(0,1-Math.abs(angle)/55):.37)+angle*Math.PI/180;
  view.p=[-.89+range*Math.sin(a),height,1.13+range*Math.cos(a)];view.look=[-.89,y,1.13];
  for(const [el,on] of controls)el.setAttribute('aria-pressed',on()?'true':'false');
 }
 function add(row,title,run,on){
  const el=document.createElement('button');el.textContent=title;
  el.onclick=()=>{run();update()};nav[row].append(el);controls.push([el,on]);
 }
 function freeze(t){previewAt=t;previewRun=false}
 add(0,'播放',()=>{if(!previewRun){previewStart=performance.now();previewRun=true}},()=>previewRun);
 add(0,'暂停',()=>freeze(reviewTime(performance.now())),()=>!previewRun);
 add(0,'拢围巾',()=>freeze(2410),()=>!previewRun&&previewAt===2410);
 add(0,'侧望',()=>freeze(6770),()=>!previewRun&&previewAt===6770);
 add(0,'站立',()=>freeze(0),()=>!previewRun&&previewAt===0);
 ['左侧','左斜','正面','右斜','右侧'].forEach((label,i)=>{
  const target=[-107,-55,0,55,107][i];
  add(1,label,()=>angle=target,()=>Math.abs(target-angle)<2);
 });
 ['全身','半身','近景'].forEach((label,i)=>add(2,label,()=>detail=i,()=>detail===i));
 add(2,'冷窗光',()=>reviewWarm=false,()=>!reviewWarm);
 add(2,'点灯后',()=>reviewWarm=true,()=>reviewWarm);
 overlay.onpointerdown=e=>{if(e.target.closest('button'))return;start=[e.pointerId,e.clientX,angle];overlay.setPointerCapture(e.pointerId)};
 overlay.onpointermove=e=>{if(start&&e.pointerId===start[0]){angle=Math.max(-111,Math.min(111,start[2]+(start[1]-e.clientX)*185/overlay.getBoundingClientRect().width));update()}};
 overlay.onpointercancel=overlay.onlostpointercapture=overlay.onpointerup=()=>start=null;
 update();
 if(!rig)overlay.querySelector('footer small').textContent='需要支持 WebGL 2 的浏览器';
}
`;
fs.writeFileSync('dist/lin.html',h.replace('</script></body>',ui+'</script></body>'));
