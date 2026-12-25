// Limit only the 3D render buffer; CSS, touch hit tests and UI text stay at native size.
const RoomQuality=(()=>{
 const factors=[1,.86,.72,.61];
 let remembered=0;
 function create(initial=remembered){
  let level=initial,sample=0,frames=0,slow=0,fast=0;
  function pause(){sample=frames=slow=fast=0;}
  function observe(delta){
   if(!Number.isFinite(delta)||delta<=0||delta>1500){pause();return level;}
   sample+=Math.min(175,delta);frames++;
   if(sample<1550||frames<8)return level;
   const ms=sample/frames;sample=frames=0;
   if(ms>31.5){slow++;fast=0;if(slow>=2&&level<factors.length-1){level++;slow=0;}}
   else if(ms<19.5){fast++;slow=0;if(fast>=4&&level>0){level--;fast=0;}}
   else slow=fast=0;
   remembered=level;
   return level;
  }
  return {observe,pause,level:()=>level,scale:()=>factors[level]};
 }
 return {create};
})();
