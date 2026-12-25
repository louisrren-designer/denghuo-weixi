// Match the actual dialogue state and home objective to each entry point.
const a=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const load=f=>fs.readFileSync(f,'utf8');
const code=[load('house-model.js'),load('dialogue.js').split('const linaSeen=')[0],load('home.js').split('s=RunStorage.read(houseStorage,G);')[0]].join('\n;\n');
vm.runInNewContext(code+`
let house={built:[],tokens:2,component:0},linaSeen=['intro'];
const route=site=>a.equal(nextAdventure()?.site,site);
route(undefined);
house.component=1;route('power');
House.build(house,'power');route('story');linaSeen.push('reunion');route('water');
House.build(house,'water');route('story');linaSeen.push('shelter');route('snow');
linaSeen.push('draft');route('window');House.build(house,'window');route('story');
linaSeen.push('pantry');route(undefined);house.tokens=1;route('food');
House.build(house,'food');route('story');linaSeen.push('watch');route(undefined);
a.equal(house.tokens,0);house.tokens=12;route(undefined);
`,{a});
const css=load('ui-polish.css');
a.doesNotMatch(css,/grateful-nod|young-nod|look-up|\.delivering[^{}]*\.portrait-head/);
a.match(css,/@keyframes raise-cup/);
console.log('PASS 交付后按建设和对话进度导航，缺材料或剧情结束时不误导，移除按压头部的动画');
