const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const body=fs.readFileSync('home.js','utf8').split('function restartGame(){')[1].split('\nfunction teardownRoom')[0];
vm.runInNewContext(fs.readFileSync('house-model.js','utf8')+'\n'+fs.readFileSync('run-storage.js','utf8')+'\n'+fs.readFileSync('dialogue.js','utf8')+
  '\nfunction restartGame(){'+body+`
 const house=House.read(houseStorage);
 house.built.push('power','water');house.tokens=4;house.component=1;house.seen=true;
 House.save(houseStorage,house);LinaDialogue.finish(houseStorage,linaSeen,'intro');LinaDialogue.finish(houseStorage,linaSeen,'reunion');
 let screen='home',lock=false,s={level:2,cells:['harp'],stock:['fan']},sel=3,combo=2,lastMerge=8,rackOffset=9,toastTimer=0;
 let homes=0;function home(){homes++}
 houseStorage.setItem('shelter-winter-board-v1','previous');
 const old=s;lock=true;restartGame();assert.equal(s,old);assert.equal(homes,0);
 // Simulate the two-step reset from the ending, including cancellation.
 const choices=new Map();
 function node(){return {append(){},prepend(){},setAttribute(){},classList:{add(){}}}}
 function button(name,fn){choices.set(name,fn)}
 function panel(){choices.clear();return node()}
 function close(){}
 function sceneSymbol(){}
 lock=false;trialEnd();
 choices.get('重置剧情')();choices.get('取消')();
 assert.equal(s,old);assert.equal(house.tokens,4);assert.equal(homes,0);
 assert.equal(houseStorage.getItem('shelter-winter-board-v1'),'previous');
 choices.get('重置剧情')();choices.get('确认重置')();
 assert.equal(s,null);assert.equal(sel,null);assert.equal(homes,1);assert.equal(combo+lastMerge+rackOffset,0);
 assert.equal(JSON.stringify(House.read(houseStorage)),JSON.stringify({tokens:0,component:0,built:[],seen:false}));
 assert.equal(LinaDialogue.next(house,linaSeen),'intro');assert.equal(LinaDialogue.read(houseStorage).length,0);
 assert.equal(houseStorage.getItem('unrelated'),'keep');assert.equal(houseStorage.getItem('shelter-winter-board-v1'),undefined);
 `,{assert,clearTimeout(){},houseStorage:{items:{unrelated:'keep'},getItem(k){return this.items[k]},setItem(k,v){this.items[k]=v},removeItem(k){delete this.items[k]}}});
console.log('PASS 整局重置清空棋盘、仓库、建设和剧情，不影响其他存储');
