const Winter=(()=>{
 const ramp=(a,b,t)=>{const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x)};
 function gust(elapsed,reduced=false){if(reduced)return 0;const t=((elapsed%23)+23)%23;return ramp(1.1,3.8,t)*(1-ramp(5.9,10.3,t));}
 // One pulse per event, intentionally separated by several seconds.
 function lightning(age,serial=0,reduced=false){
  if(reduced||age<0||age>=.76)return {bolt:0,light:0};
  const strength=[1,.84,1,.92][serial%4];
  return {bolt:strength*ramp(0,.065,age)*(1-ramp(.155,.46,age)),
          light:strength*ramp(0,.10,age)*(1-ramp(.14,.76,age))};
 }
 const strikeSites=[.545,.573,.497,.529];
 function flurries(Mesh){
  const mesh=new Mesh();
  const h=(n,a)=>((n*a+133)%10501)/10501;
  for(let i=0;i<664;i++){
   const n=i+1,isNear=i<190,x=h(n,7039)*(isNear?15:30)-(isNear?7.5:15),y=h(n,4457)*11-2.5,z=isNear?-5.038-h(n,3581)*3.4:-8.45-h(n,3581)*17.0;
   mesh.id=h(n,7229);
   // The shader wraps the center, then expands its four vertices. No full-width seam at wrap.
   mesh.quad([[x,y,z],[x,y,z],[x,y,z],[x,y,z]],'ffffff',11);
  }
  return mesh;
 }
 return {gust,flurries,lightning,strikeSites};
})();
