const House=(()=>{
 const ids=['water','food','power','window'],key='shelter-first-light-v2';
 function empty(){return {tokens:0,component:0,built:[],seen:false}}
 function read(storage){try{const k=JSON.parse(storage.getItem(key));if(!k)return empty();return {tokens:Number.isSafeInteger(k.tokens)&&k.tokens>0?k.tokens:0,component:k.component===1?1:0,built:[...new Set((Array.isArray(k.built)?k.built:[]).filter(x=>ids.includes(x)))],seen:k.seen===true}}catch{return empty()}}
 function save(storage,h){try{storage.setItem(key,JSON.stringify(h))}catch{}}
 function electrical(o){return o.recipe===1}
 function award(h,o){if(electrical(o)&&!h.component&&!h.built.includes('power')){h.component=1;return '电源组件'}h.tokens++;return '建设物资'}
 function ready(h,id){return id==='power'?h.component===1:h.tokens>=1}
 function build(h,id){if(!ids.includes(id))return 'invalid';if(h.built.includes(id))return 'built';if(!ready(h,id))return 'poor';if(id==='power')h.component=0;else h.tokens--;h.built.push(id);return 'ok'}
 function circuit(h,mains){return {main:mains,backup:!mains&&h.built.includes('power')}}
 function reset(storage,h){Object.assign(h,empty());save(storage,h)}
 return {read,save,reset,award,build,ready,circuit,electrical};
})();
