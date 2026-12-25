// Meter-scale 3D winter cast for the WebGL room. Part meshes are batched per material.
const ResidentModel=(()=>{
 const shape={
  lina:{coat:0x9b8063,coatDark:0x6d5d4b,scarf:0x31484b,legs:0x46474a,skin:0xad806d,hair:0x302a26,gray:0x50453d,fit:1,jaw:.92},
  child:{coat:0x506985,coatDark:0x232e3c,scarf:0x976242,legs:0x3c4349,skin:0xc99072,hair:0x221e20,gray:0x473833,fit:.91,jaw:.89},
  zhou:{coat:0x4c5447,coatDark:0x323b32,scarf:0x42464b,legs:0x4e4840,skin:0xb58165,hair:0x252627,gray:0x5b5855,fit:1.10,jaw:1.08}
 };
 const headData=typeof HUMAN_HEADS!=='undefined'?HUMAN_HEADS:null;
 const decode64=b64=>{
  if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(b64);
  const raw=atob(b64);return Uint8Array.from(raw,x=>x.charCodeAt(0));
 };
 function deltaStream(data){
  const b=decode64(data),r=[];let v=0,shift=0,last=0;
  for(const x of b){v+=(x&127)<<shift;if(x&128){shift+=7;continue;}
    last+=(v&1)?-((v+1)>>1):v>>1;r.push(last);v=0;shift=0;
  }return r;
 }
 // Shape the actual cut loop of each scanned head, then continue that
 // surface through the collar. Keep the chin and underside of the jaw intact.
 function makeHeadMesh(T,s,kid){
  const p=s.p.map(deltaStream),index=deltaStream(s.i),xyz=[],uv=[];
  const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
  const edges=new Map();
  for(let i=0;i<index.length;i++){
   const u=index[i],v=index[i%3===2?i-2:i+1];
   if(!edges.delete(v*65536+u))edges.set(u*65536+v,[u,v]);
  }
  const next=new Map(edges.values()),ring=[];
  let first=next.keys().next().value;
  for(const key of next.keys())if(p[2][key]>p[2][first])first=key;
  for(let v=first;!ring.length||v!==first;v=next.get(v)){
   if(!next.has(v)||ring.length>=next.size)throw Error('Neck boundary');
   ring.push(v);
  }
  const rx=kid?.041:.054,rz=kid?.038:.049,cz=kid?-.015:-.019;
  const depth=kid?.136:.124;
  for(let i=0;i<p[0].length;i++){
   const x=p[0][i]/1e5,y=p[1][i]/1e5,z=p[2][i]/1e5;
   const back=smooth((.01-z)/.078),a=Math.atan2(x,z+.033);
   const w=smooth((-y-.087+.027*back)/(depth-.087+.027*back))*smooth((.059-z)/.031);
   xyz.push(x+(rx*Math.sin(a)-x)*w,y,z+(cz+rz*Math.cos(a)-z)*w);
   uv.push(x/.305+.5,y/.26+.5);
  }
  const angles=ring.map(i=>Math.atan2(p[0][i],p[2][i]+3300));
  const dir=Math.sign(angles.reduce((sum,a,j)=>sum+Math.sin(angles[(j+1)%ring.length]-a),0));
  const step=dir*2*Math.PI/ring.length;
  const offset=Math.atan2(angles.reduce((s,a,j)=>s+Math.sin(a-j*step),0),angles.reduce((s,a,j)=>s+Math.cos(a-j*step),0));
  let prev=ring;
  for(const [row,flare] of [[0,1],[.012,.99],[.028,1.015],[.047,1.08],[.075,1.14],[.105,1.18]]){
   const ids=ring.map((id,j)=>{
    const a=offset+j*step,v=row?xyz.length/3:id;
    const q=flare*(1+.028*Math.cos(4*a));
    xyz[3*v]=rx*q*Math.sin(a);xyz[3*v+1]=-depth-row;
    xyz[3*v+2]=cz+rz*q*Math.cos(a);
    if(row)uv.push(.5,0);
    return v;
   });
   if(row)for(let j=0;j<ids.length;j++){
    const k=(j+1)%ids.length;
    index.push(prev[k],prev[j],ids[j],ids[j],ids[k],prev[k]);
   }
   prev=ids;
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g;
 }
 // Counter-rotate the lower rings in head space. The bottom is fixed to
 // the coat while the upper neck follows the head around the skull base.
 function neckRig(T,head,face){
  const g=face.geometry,pos=g.attributes.position,norm=g.attributes.normal;
  const pivot=new T.Vector3(0,-.067,-.018).multiply(head.scale);
  const neutral=head.position.clone(),temp=new T.Vector3(),inv=new T.Matrix4(),normal=new T.Matrix3();
  const nodes=[];
  for(let i=0;i<pos.count;i++){
   const p=new T.Vector3().fromBufferAttribute(pos,i);
   if(p.y>-.085||p.z>.044)continue;
   const h=neutral.y+p.y*head.scale.y;
   const t=Math.min(1,Math.max(0,(1.442-h)/.088))*Math.min(1,(.044-p.z)/.021);
   if(t>0)nodes.push({i,p,bind:p.clone().multiply(head.scale).add(neutral),w:t*t*(3-2*t),n:new T.Vector3().fromBufferAttribute(norm,i)});
  }
  const last=new T.Quaternion();
  return ()=>{
   if(last.equals(head.quaternion))return;
   last.copy(head.quaternion);
   head.position.copy(neutral).add(pivot).sub(temp.copy(pivot).applyQuaternion(head.quaternion));
   head.updateMatrix();inv.copy(head.matrix).invert();normal.getNormalMatrix(inv);
   for(const {i,p,bind,w,n} of nodes){
    temp.copy(bind).applyMatrix4(inv).lerp(p,1-w);pos.setXYZ(i,temp.x,temp.y,temp.z);
    temp.copy(n).divide(head.scale).applyMatrix3(normal).normalize().lerp(n,1-w).normalize();
    norm.setXYZ(i,temp.x,temp.y,temp.z);
   }
   pos.needsUpdate=norm.needsUpdate=true;
  };
 }
 // 林姨. Local design coordinates in mm. Construction patches share one indexed
 // draw per surface finish on each of the three independently moving groups.
 function makeLin(T,hi){
  const root=new T.Group(),upper=new T.Group(),head=new T.Group(),legs=new T.Group();
  root.add(legs,upper);upper.add(head);head.position.set(-.007,1.510,.016);
  head.rotation.z=.083;
  const {sin,cos,PI,abs,max,min,pow,exp,sqrt}=Math,tau=2*PI;
  const clamp=t=>min(1,max(0,t)), mix=(a,b,t)=>a+(b-a)*t, sq=x=>x*x,
   gauss=x=>exp(-x*x),smooth=t=>clamp(t)**2*(3-2*clamp(t)),V=(...p)=>new T.Vector3(...p);
  const mats=[],maps=[],loads=[],batches=new Map(),geos=[];
  const glow={value:0};
  function mat(name,color,roughness,extras={},code='',defs=''){
   const m=new T.MeshStandardMaterial({color,roughness,vertexColors:true,...extras});
   m.name=name;mats.push(m);
   m.onBeforeCompile=sh=>{
    sh.uniforms.lampReturn=glow;
    sh.vertexShader='varying vec3 objectP;varying vec2 weave;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nobjectP=position;weave=uv;');
    sh.fragmentShader='varying vec3 objectP;varying vec2 weave;uniform float lampReturn;\n'+defs+'\n'+sh.fragmentShader
    .replace('#include <color_fragment>','#include <color_fragment>\n'+code+'\n')
    .replace('#include <opaque_fragment>',`
      // Diffuse bounce from the wall facing the lamp, plus a cool window rim.
      vec3 wn=inverseTransformDirection(normal,viewMatrix);
      float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      float bounce=clamp(.52+.41*wn.x+.16*wn.z-.14*wn.y,0.,1.);
      outgoingLight+=diffuseColor.rgb*(vec3(.10,.126,.168)*(.86+.38*wn.y+.30*wn.z-.31*wn.x)+lampReturn*vec3(.148,.065,.026)*bounce);
      outgoingLight+=rim*(.38+.28*wn.y-.26*wn.x)*vec3(.026,.055,.105);
      ${name==='complexion'?`float line=abs(objectP.y*1000.+65.-.002*pow(abs(objectP.x*1000.),2.));
      outgoingLight*=1.-.76*(1.-smoothstep(.35,1.6,line))*(1.-smoothstep(.015,.023,abs(objectP.x)))*smoothstep(.076,.086,objectP.z);`:''}
      #include <opaque_fragment>`);
   };
   m.customProgramCacheKey=()=>'lin4-'+name;return m;
  }
  function load(src,srgb){
   if(!src||typeof Image==='undefined')return null;
   const t=new T.Texture();maps.push(t);t.anisotropy=4;
   if(srgb)t.colorSpace=T.SRGBColorSpace;else t.wrapS=t.wrapT=T.RepeatWrapping;
   const im=new Image();loads.push(im);im.onload=()=>{t.image=im;t.needsUpdate=true};im.src=src;return t;
  }
  let limb=0;const poses=[];
  function batch(p,m){
   if(!batches.has(p))batches.set(p,new Map());const list=batches.get(p);
   if(!list.has(m))list.set(m,{position:[],uv:[],color:[],index:[],join:[],limb:[]});
   return list.get(m);
  }
  function vertex(b,q,u,v){
   const [x,y,z,ao=1,c=1,f=1]=q;b.position.push(x*.001,y*.001,z*.001);b.uv.push(u,v);b.limb.push(limb);b.color.push(ao,ao*c,ao*f);
  }
  function grid(parent,m,n,h,fn,reverse=false,closed=false){
   const b=batch(parent,m),base=b.position.length/3;
   for(let j=0;j<=h;j++){
    for(let i=0;i<=n;i++){
     const u=i/n,v=j/h,q=fn(u,v,i,j);vertex(b,q,q[6]??u,q[7]??v);
     if(!j||!i)continue;
     const d=base+j*(n+1)+i,c=d-1,e=c-n-1,a=e+1;
     if(reverse)b.index.push(e,c,a,c,d,a);else b.index.push(e,a,c,c,a,d);
    }
    if(closed)b.join.push([base+j*(n+1),base+j*(n+1)+n]);
   }
  }
  function raw(data,parent,m,fn){
   const b=batch(parent,m),k=b.position.length/3,p=data.p.map(deltaStream);
   for(let i=0;i<p[0].length;i++){
    let q=fn(p[0][i]/100,p[1][i]/100,p[2][i]/100);
    vertex(b,q,q[6]||0,q[7]||0);
   }
   for(let i of deltaStream(data.i))b.index.push(k+i);
  }
  function spl(rows,t){
   const f=clamp(t)*(rows.length-1),i=min(rows.length-2,Math.floor(f)),s=f-i;
   const a=rows[max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[min(i+2,rows.length-1)];
   return b.map((v,j)=>v+s*.5*((c[j]-a[j])+s*((2*a[j]-5*v+4*c[j]-d[j])+s*(3*(v-c[j])+d[j]-a[j]))));
  }
  function loft(parent,m,rows,n,h,mod,back=false){
   grid(parent,m,n,h,(u,v)=>{
    const [y,x,z,w,d,ao=1]=spl(rows,v),t=u*tau;
    const q=[x+w*sin(t),y,z+d*cos(t),ao];return mod?mod(q,t,v):q;
   },back,true);
  }
  function ell(parent,m,pos,size,n=10,h=6,ao=1){
   grid(parent,m,n,h,(u,v)=>{
    const a=tau*u,b=PI*(v-.5);return [pos[0]+size[0]*sin(a)*cos(b),pos[1]+size[1]*sin(b),pos[2]+size[2]*cos(a)*cos(b),ao];
   },false,true);
  }
  // Stable moving frame for curved seams, cuffs and sleeve sections.
  function sweep(parent,m,rows,n,h,ref=[0,0,1],mod=null){
   let last;
   grid(parent,m,n,h,(u,v,i)=>{
    if(!i){
     const p=spl(rows,v),axis=V(...spl(rows,v+.002)).sub(V(...spl(rows,v-.002))).normalize();
     const side=V(...ref).cross(axis).normalize(),out=axis.clone().cross(side);
     last={p,axis,side,out};
    }
    const {p,axis,side,out}=last,t=u*tau;
    const [w,d,off,ao]=mod?mod(t,v,p):[p[3],p[4]??p[3],0,p[5]??1];
    const point=V(...p).addScaledVector(side,w*cos(t)).addScaledVector(out,d*sin(t)).addScaledVector(axis,off);
    if(m===hair){
     const w=point.y*.052+point.z*.013;
     point.x+=sin(w)*2.4+cos(point.z*.065+point.y*.03)*1.6;
     point.z+=sin(w+point.x*.043)*1.7;
    }
    return [...point.toArray(),ao];
   },false,true);
  }
  const grain=load(typeof COAT_GRAIN==='undefined'?null:COAT_GRAIN,false);
  const oil=mat('waxed-canvas',0x907a63,.56,grain?{map:grain}:{},`
   vec3 p=objectP*1000.;
   float mottle=sin(p.x*.113+p.z*.072)*sin(p.y*.107+p.x*.039);
   #ifdef USE_MAP
    float patina=texture2D(map,vec2(p.x*.006+p.z*.0041,p.y*.005-p.z*.001)).r;
    diffuseColor.rgb=diffuse*vColor.rgb*(.76+.30*patina);
   #endif
   float grain=fract(sin(dot(floor(p*1.4),vec3(17.,51.,83.)))*4087.);
   float damp=sin(p.x*.057+p.y*.013+p.z*.021+sin(.056*p.y))*.5+.5;
   diffuseColor.rgb*=.93+.052*mottle+.20*(grain-.5)+.086*damp;
   // Pairs of narrow topstitching in panel UV space.
   float edge=min(weave.x,1.-weave.x);
   float stitch=(1.-smoothstep(.002,.012,abs(edge-.052)))*smoothstep(.16,.3,fract(weave.y*49.));
   diffuseColor.rgb*=1.+stitch*.20;
   vec2 cell=vec2((p.x+.48*p.z)*.061,p.y*.043);
   float seed=fract(sin(dot(floor(cell),vec2(14.2,77.8)))*275.);
   vec2 drop=fract(cell)-.16-.68*vec2(seed,fract(seed*42.1));
   float bead=(1.-smoothstep(.028,.071,length(drop)))*smoothstep(.76,.9,seed);
   diffuseColor.rgb+=bead*(.10-2.6*drop.y);
  `);
  const knit=mat('slate-wool',0x3f545a,.94,{},`
   float rib=sin(weave.x*6.28318*39.+.52*sin(weave.y*38.));
   float fleck=fract(sin(dot(floor(weave*vec2(280.,350.)),vec2(31.,71.)))*2205.);
   diffuseColor.rgb*=.97+.115*rib+.22*(fleck-.5);
  `);
  const pants=mat('trousers',0x474443,.91),shoe=mat('leather',0x423734,.54),brass=mat('snaps',0x9b8567,.46,{metalness:.47});
  const skin=mat('hands-neck',0xc7937d,.73,{},`
   vec3 p=objectP*1000.;
   float pore=fract(sin(dot(floor(p*1.5),vec3(77.,31.,53.)))*3071.);
   diffuseColor.rgb*=.96+.075*pore+.022*sin(p.x*.77+p.y*.27);
  `);
  const art=load(typeof HUMAN_FACE_ART==='undefined'?null:HUMAN_FACE_ART.lina,true);
  const face=mat('complexion',0xc89983,.69,art?{map:art}:{},`
   vec3 p=objectP*1000.;
   #ifdef USE_MAP
    vec3 tint=texture2D(map,vMapUv).rgb;
    float x=abs(p.x),y=p.y;
    float lids=length(vec2((x-30.)/16.,(y+1.)/6.3));
    float keep=smoothstep(.72,1.2,lids);
    // Keep the eyelid topology and the eye socket free of painted irises.
    tint=mix(vec3(.32,.157,.114),tint,keep);
    float useArt=smoothstep(41.,68.,p.z)*(1.-smoothstep(49.,65.,x))*(1.-smoothstep(43.,62.,y))*smoothstep(-108.,-87.,y);
    vec3 albedo=mix(diffuse,tint*vec3(1.16,1.18,1.19),useArt*.88);
    float crease=exp(-pow(abs(y+65.0-.003*x*x)/1.15,2.))*(1.-smoothstep(14.,23.,x))*smoothstep(78.,85.,p.z);
    float lid=exp(-pow(abs(y-(3.0-.026*(x-30.)*(x-30.)+.036*(x-30.)))/1.05,2.))*(1.-smoothstep(9.,14.,abs(x-30.)))*smoothstep(70.,78.,p.z);
    diffuseColor.rgb=albedo*vColor.rgb*(1.-.71*crease)*(1.-.84*lid);
   #endif
  `);
  const eye=mat('eyes',0xfffafa,.39,{},`
   vec3 p=objectP*1000.;
   vec2 xy=vec2(abs(p.x)-30.1,p.y+.72);
   float r=length(xy);
   float f=.5+.5*sin(atan(xy.y,xy.x)*31.+r);
   vec3 iris=mix(vec3(.012,.006,.005),vec3(.081,.036,.016),(.6+.4*f)*smoothstep(2.,3.4,r)*(1.-smoothstep(4.1,5.3,r)));
   diffuseColor.rgb=mix(iris,vec3(.72,.62,.57),smoothstep(5.3,5.8,r))*(.78-.34*smoothstep(-2.,2.,xy.y));
   diffuseColor.rgb+=vec3(1.,.92,.8)*(1.-smoothstep(.37,.97,length(vec2(xy.x*sign(p.x)+1.45,xy.y-1.02))));
  `);
  // Landmark fitted UVs for the original complexion. Anatomical chin, philtrum,
  // brow and jaw stay attached when the neck turns.
  raw(hi,head,face,(x,y,z)=>{
   const a=abs(x),front=smooth((z-15)/50),t=smooth((-y-91)/26)*smooth((47-z)/28);
   const u=(189+x*(1.13+.055*gauss((y+58)/21))+.033*(-y))/360;
   const v=1-(152-y*(y>0?1.29:1.31)-1.4*x/35)/450;
   const X=x*(1-.405*t-.045*gauss((y+79)/23)*front);
   let Y=y*1.083+.7*gauss((a-42)/9)*front-.9*gauss((a-22)/8)*gauss((y+60)/7)*front;
   let Z=z*(1-.41*t)-4*t+2.1*gauss((y+35)/10)*gauss(x/11)*front;
   let ao=(1-.32*smooth((a-48)/25))*(1-.34*smooth((y-33)/30))*(1-.27*t);
   // Extend the existing open neck loop through the collar without a second shell.
   const neck=smooth((-y-93)/22)*smooth((56-z)/25);
   const angle=Math.atan2(x,z+34);
   const width=42+5*neck;
   return [mix(X,width*sin(angle),neck),Y-84*neck,
     mix(Z,42*cos(angle)-10,neck),ao*(1-.06*neck),1,1,u,v];
  });
  for(const d of [-1,1])ell(head,eye,[d*30.1,-.5,66.9],[15.4,13,14.8],20,13);
  // Bob cut. An underlayer follows the occiput, tucked behind the right ear.
  // Tapered swept sections overlap the part and end separately at the jaw.
  const hair=mat('side-part',0x3c3332,.68,{},`
   float f=weave.x+.015*sin(weave.y*9.+weave.x*4.)+.013*sin(weave.y*5.);
   if(weave.x>9.) f=weave.x+.02*sin(weave.y*8.+weave.x*5.)+.017*cos(weave.x*8.+weave.y*4.);
   float ridges=.5+.5*sin(79.*f+sin(f*57.));
   float strand=.5+.5*sin(351.*f+sin(f*144.)*2.);
   float silver=pow(max(0.,sin(155.*f)),10.)*smoothstep(.04,.3,weave.y);
   diffuseColor.rgb*=.67+.41*ridges+.42*strand;
   diffuseColor.rgb+=vec3(.022,.020,.018)*silver*(.5+.5*sin(weave.y*7.+weave.x*4.));
  `);
  const skull=[[-100,-5,-17,45,51,.45],[-83,-6,-15,78,79,.72],[-46,-4,-19,93,91,.85],[-6,-3,-8,92,103,1],[34,-3,-5,85,102,1],[63,-1,-7,76,94,1],[88,-2,-4,59,72,1],[104,-2,-4,34,41,.95],[109,0,0,.01,.01,.8]];
  grid(head,hair,75,21,(u,v)=>{
   const alpha=tau*u-PI;
   const sweep=(1-smooth((cos(alpha)-.12)/.55))*(.137*sin(4.7*v-.8)+.042*sin(11*v+alpha*3));
   const a=alpha+sweep,b=cos(a),x=sin(a);
   let cut=smooth((b-.18+x*.108)/.68)*.589+.015*sin(7*a)+.008*cos(13*a);
   const [y,c,z,w,d,k]=spl(skull,mix(max(0,cut),1,v)),wave=1+.013*sin(17*alpha+2*v)+.008*cos(28*alpha-v*3)+.012*sin(11*alpha-3*v);
   const layer=(1-smooth((b-.12)/.62))*(.041+.019*sin(8*alpha+v*5))*(1-smooth((v-.65)/.35));
   return [c+x*w*(wave+layer),y,z+b*d*(wave+layer),k,1,1,10+u*6.1,v];
  },false,true);
  function lock(guide,ref,n=8,h=13,k=1){
   sweep(head,hair,guide,n,h,ref,(t,v,p)=>[p[3],p[4],0,k*(.88+.12*sin(t))*(.86+.14*sin(PI*v))]);
  }
  const front=[0,0,1];
  lock([[23,71,64,2,2],[4,90,60,17,10],[-34,79,76,23,13],[-53,42,81,20,13],[-66,5,68,18,11],[-87,-26,41,15,10],[-89,-49,17,13,10],[-78,-72,3,8,7],[-57,-83,-14,.4,.5]],front,12,21,1.13);
  lock([[25,66,66,1,1],[8,80,78,9,6],[-23,73,86,15,8],[-42,45,90,11,6],[-54,10,84,9,6],[-72,-14,71,8,5],[-88,-33,49,6,4],[-91,-53,33,.15,.1]],front,9,19,1.3);
  lock([[21,80,53,1,1],[-4,99,55,15,9],[-43,87,59,17,9],[-67,54,58,18,10],[-83,15,54,16,10],[-95,-22,24,13,8],[-86,-59,-2,8,6],[-67,-79,-17,.1,.1]],front,9,18,1.06);
  lock([[21,63,70,1,1],[37,69,76,13,7],[55,51,70,13,8],[66,29,57,12,6],[74,11,33,9,6],[80,5,8,2,2]],front,10,14,1.17);
  lock([[22,76,57,.1,.1],[44,80,55,14,8],[66,62,46,14,10],[79,38,31,13,8],[83,19,16,12,8],[85,6,-6,8,6],[80,-15,-24,.3,.3]],front,9,14,1.23);
  for(let i=0;i<6;i++){
   const q=i*1.7;
   lock([[19,77+q,68-q,.1,.1],[-7,81+q,84-q,.9,.75],[-35-q,62+q,92-q,.72,.69],[-56-q,8+q,84-q,.63,.5],[-85-q,-21+q,62-q,.7,.5],[-93-q,-51+q,32-q,.15,.1]],front,4,13,i%2?1.9:1.15);
  }
  // Tucked undercuts and loose, greying strands soften the perimeter.
  for(const d of [-1,1]){
   lock([[d*78,22,5,2,2],[d*82,-18,7,16,9],[d*79,-52,11,21,15],[d*66,-78,6,17,12],[d*43,-92,-4,2,2]],front,8,11,.82);
   for(let j=0;j<4;j++){
    const a=j*3;
    lock([[14,94,45,.15,.15],[d*(45+a),86-a,59-a,.91,.7],[d*(76+a),53-a,51-a,.82,.6],[d*(89+a),16,29-a,.74,.54],[d*(94+a),-29,19-a,.54,.53],[d*(87+a),-57,12-a,.21,.18]],front,4,12,1.4+j*.32);
   }
  }
  lock([[23,68,70,.3,.3],[4,67,82,6,5],[-16,59,89,5,3],[-35,45,89,4,3],[-45,15,88,.2,.2]],front,7,13,1.18);
  lock([[21,68,72,.3,.3],[36,63,80,6,4],[55,40,73,5,4],[67,18,55,4,3],[76,-3,29,.2,.2]],front,7,12,1.34);
  // Offset feet and relaxed knees. Stacked welt and worn boot uppers.
  for(const d of [-1,1]){
   const x=d*104+9,z=d*37-6;
   loft(legs,pants,[[100,x,z,49,46,.5],[164,x,z,65,58,.75],[182,x,z+3,61,56,.8],[206,x,z,69,61,.94],[243,x,z,62,56,1],[307,x,z,67,57,1],[393,x-3,z+6,72,63,1],[453,x-4,z+10,75,70,1],[488,x-2,z+7,77,67,.95],[534,x,z,78,71,1],[655,d*92,-11,88,78,.74],[807,d*85,-18,99,84,.48]],19,17,(q,t,v)=>{
    const f=3*sin(4*t+v*4)+2*cos(7*t-v*2)+4*sin(v*50+2*cos(t))*gauss((v-.27)/.19);
    q[0]+=sin(t)*f;q[2]+=cos(t)*f;return q;
   });
   loft(legs,shoe,[[8,x,z+44,58,106,.38],[14,x,z+45,64,114,.45],[28,x,z+45,64,114,.48],[32,x,z+45,62,111,1.28],[45,x,z+45,60,107,1],[76,x,z+41,57,103,1],[97,x,z+20,52,84,1],[120,x,z,53,66,1],[161,x,z,55,51,.86],[189,x,z,55,49,.57]],18,12,(q,t)=>{q[0]+=d*(q[2]-z)*.095;return q});
   for(let j=0;j<4;j++)sweep(legs,shoe,[[-22+x,93+9*j,z+96-j*12,2],[x,97+9*j,z+108-j*12,2],[23+x,95+9*j,z+95-j*12,2]],4,4,front,()=>[2,2,0,2]);
  }
  // Cut the parka from one continuous folded body. The welt, placket and
  // patch pockets use the same surface sampler to stay sewn to the canvas.
  const bodyRows=[[677,7,-12,213,144,.56],[687,7,-11,217,147,1],[726,8,-12,213,145,1],[818,9,-13,206,140,1],[904,10,-13,195,135,1],[992,9,-15,183,129,1],[1070,7,-11,178,131,1],[1141,4,-7,186,141,1],[1198,1,-9,196,145,1],[1244,-2,-14,199,132,1],[1279,-3,-13,190,116,.95],[1301,-4,-13,172,97,.93],[1320,-5,-9,125,85,.76],[1344,-5,-8,72,61,.6],[1355,-5,-7,42,45,.45]];
  function coat(t,v){
   let [y,x,z,w,d,k]=spl(bodyRows,v),a=sin(t),b=cos(t);
   const f=4.4*sin(t*9+v*4)+2.2*sin(t*17+v*8)+2.1*sin(t*23-v*3)+5*gauss((v-.47)/.19)*sin(v*39+5*a)+3*sin(t*6+v*10);
   const drape=1-smooth((v-.67)/.29);
   y+=drape*(6*cos(3*t)+4*sin(5*t)+5*a)-a*6;
   const edge=smooth((abs(a)-.61)/.32)*gauss((v-.61)/.25);
   return [x+(w+f)*a,y,z+(d+f)*b-39*smooth((v-.76)/.16)*max(b,0)**4,k*(1-.42*edge)*(.97+.018*f)*(1-.33*gauss(t/.36)*gauss((v-.71)/.17))];
  }
  grid(upper,oil,60,32,(u,v)=>coat(tau*(u-.5),v),false,true);
  function strip(t0,t1,v0,v1,depth,shade,m=oil,nu=6,nv=24,slant=0){
   grid(upper,m,nu,nv,(u,v)=>{
    const t=mix(t0,t1,u),q=coat(t,mix(v0,v1,v)+slant*(u-.5));
    const b=depth*(.22+.78*min(1,u*nu,(1-u)*nu,v*nv,(1-v)*nv));
    q[0]+=sin(t)*b;q[2]+=cos(t)*b;q[3]*=shade*(b<depth*.6?.61:1);return q;
   });
  }
  strip(-.128,.126,.025,.752,6,1.04);
  strip(-.141,-.11,.026,.734,6,.27,oil,3);
  strip(-PI,PI,.047,.069,2,.78,oil,56,3);
  for(let j=0;j<6;j++){
   const [x,y,z]=coat(.026,.129+j*.086);
   ell(upper,brass,[x,y,z+6],[6,6,2.3],10,5,.86);
   ell(upper,shoe,[x,y,z+8],[2.6,2.6,.9],6,4);
  }
  for(const d of [-1,1]){
   strip(.594*d-.305,.594*d+.305,.16,.337,8,.98,oil,11,9,d*.041);
   strip(.594*d-.32,.594*d+.32,.302,.35,13,1.12,oil,11,5,d*.04);
   strip(.594*d-.30,.594*d+.30,.299,.310,10,.45,oil,12,3,d*.04);
   const [x,y,z]=coat(.594*d,.322);
   ell(upper,brass,[x+d*7,y,z+12],[5,5,3],9,5);
  }
  // Back hood with a rolled rim across the shoulder blades.
  loft(upper,oil,[[1119,0,-115,39,27,.61],[1142,-3,-131,85,45,.85],[1192,-4,-136,131,54,.96],[1245,-4,-109,159,72,1],[1299,-5,-70,156,94,1],[1330,-3,-48,136,100,1],[1357,-4,-38,114,86,.93],[1363,-4,-36,104,73,.65],[1310,-4,-34,80,60,.47]],32,15,(q,t,v)=>{q[1]+=9*cos(5*t+v*5);q[2]+=8*sin(7*t-v*4);return q});
  // Two folded storm flaps. Inner edges open around the scarf.
  for(const d of [-1,1]){
   const rows=[[987,42,4,105,100],[1070,57,11,128,116],[1174,79,25,154,110],[1248,92,35,158,98],[1283,111,45,136,65],[1305,128,37,101,20],[1326,132,23,41,-14],[1333,114,14,-38,-78]];
   const lapel=(u,v)=>{
    const [y,x,w,z,b]=spl(rows,v),a=sin(PI*u);
    return [d*(x+w*(u*2-1))-4,y+9*a*v+v*8*d-15*u*v,mix(z,b,u)+a*(4+v*9),(.73+.32*a)];
   };
   // A rolled cross-section closes the lining and the outside along both edges.
   grid(upper,oil,16,18,(u,v)=>{
    const t=tau*u, f=(1-cos(t))*.5, q=lapel(f,v);
    if(u>.5){q[0]-=d*(-sin(t))*7;q[1]+=17*sin(t);q[2]+=26*sin(t);q[3]*=.53;}
    q[3]*=u<.07||u>.96?.33:1;
    return q;
   },d<0,true);
   const path=Array.from({length:13},(_,i)=>[...lapel(0,i/12).slice(0,3),2.3]);
   sweep(upper,oil,path,5,19,[1,0,0],()=>[2.3,2.3,0,.32]);
   const q=lapel(.47,.55);ell(upper,brass,[q[0],q[1],q[2]+1],[5.2,5.2,3.6],8,5);
  }
  // A double wrap in cross-over folds. Sink the front edge below the throat.
  for(let j=0;j<2;j++){
   const rows=j?[[1247,72,85,.42],[1253,99,110,.74],[1265,111,126,.91],[1287,115,130,1.08],[1298,112,125,.92],[1315,117,131,1.12],[1334,110,119,.94],[1344,101,106,.63],[1305,77,76,.44]]:
   [[1270,92,90,.57],[1308,103,102,.86],[1334,104,99,.76],[1355,99,94,1.1],[1368,90,85,.89],[1378,80,76,1.12],[1382,62,62,.96],[1373,48,43,.65],[1342,41,38,.55]];
   grid(upper,knit,42,14,(u,v)=>{
    const t=tau*u,a=sin(t),b=cos(t),[y,w,h,k]=spl(rows,v);
    const f=sin(t*6+v*3)*2+3*cos(t*4-v*5),front=max(b,0);
    const dip=(j?29:28)*front**3+(j?31:-33)*a*front;
    return [-6+a*(w+f),y-dip+f*1.4+18*min(b,0)*-1+5,-4+b*(h+f+(j?21:18)*front),k*(.97+.025*f),1,1,u*2,v];
   },false,true);
  }
  loft(upper,knit,[[1180,0,1,92,91,.42],[1232,-5,3,108,127,.52],[1292,-6,2,104,119,.68],[1335,-5,2,77,83,.68],[1355,-5,2,72,68,.82],[1359,-5,2,39,38,.54]],26,7);
  for(const d of [-1,1]){
   const tail=[[d<0?1021:951,12+d*19,136,29,9,.84],[d<0?1031:961,11+d*19,136,34,11,1],[1084,5+d*19,143,33,15,1],[1167,d*18,151,36,14,1],[1213,-4+d*14,140,41,19,.67],[1275,-7+d*10,94,44,21,.41]];
   loft(upper,knit,tail,22,12,(q,t,v)=>{q[2]+=4*sin(5*t+v*2)-(d>0?6:0);q[1]+=6*sin(t);return q});
   for(let i=0;i<10;i++){
    let x=tail[0][1]+(i-4.5)*5.6,y=tail[0][0],z=tail[0][2]+(d<0?4:-5);
    sweep(upper,knit,[[x,y+7,z,2],[x+1,y-4,z+1,1.8],[x+sin(i)*3,y-10-6*cos(i*17),z+2,.8]],4,3);
   }
  }
  // Right hand gathers the lapel. The opposite wrist rests beside the thigh.
  for(const raised of [true,false]){
   limb=raised?1:2;
   const arm=raised?[[-136,1262,-12,37],[-177,1253,-14,64],[-191,1210,-8,73],[-202,1130,17,69],[-217,1045,53,66],[-219,1012,88,62],[-215,1010,128,60],[-196,1040,154,57],[-169,1097,170,55],[-141,1152,178,49],[-127,1183,184,41]]:
    [[138,1255,-12,36],[169,1248,-13,63],[184,1208,-10,70],[197,1130,-5,66],[208,1047,-3,65],[212,1008,7,62],[215,952,28,60],[216,891,52,56],[215,824,75,49],[213,760,89,43]];
   const ref=raised?[1,0,0]:[0,0,1],end=arm.at(-1),axis=V(...end).sub(V(...arm.at(-2))).normalize();
   sweep(upper,oil,arm,23,30,ref,(t,v,p)=>{
    const elbow=gauss((v-.52)/.21),pleat=sin(v*66+sin(2*t+v*5)*2.3);
    const f=(2.2*sin(5*t+v*8)+1.8*cos(t*7-v*2)+pleat*(1.7+elbow*5))*smooth(v*6);
    const r=p[3]+f;
    return [r,r*.99,4*cos(t*3+v*6),(.95+f*.025)*(.72+.28*smooth(v*6))];
   });
   limb=raised?3:4;
   const along=(mm,r)=>[...V(...end).addScaledVector(axis,mm).toArray(),r];
   sweep(upper,oil,[along(-48,46),along(-44,52),along(-39,52),along(-9,47),along(1,46),along(3,41),along(-1,32),along(-6,18)],21,10,ref,(t,v,p)=>{
    const r=p[3]+1.7*sin(t*4+.2);return [r,r,1.5*cos(3*t),v>.68?.34:v<.18?.64:.91];
   });
   sweep(upper,knit,[along(-10,34),along(0,35),along(10,31),along(11,25),along(6,17)],20,6,ref);
   let alongHand=raised?V(.565,.81,-.17):V(-.12,-.979,.10);
   alongHand.normalize();
   let across=raised?V(-.8,.58,.02):V(-.21,.04,1);
   across.addScaledVector(alongHand,-alongHand.dot(across)).normalize();
   const palm=across.clone().cross(alongHand);
   const wrist=V(...end).addScaledVector(axis,12);
   raw(raised?hi.hands.r:hi.hands.l,upper,skin,(x,y,z)=>{
    // Bend through the knuckles and the two finger joints in palm space.
    let j=raised?1:-1,thumb=smooth((x-32)/10)*smooth((87-y)/18);
    let s=max(0,y-65),bend=(raised?3.08:.72)*(1-thumb),a=s*bend/85;
    let yy=y-s+(a===0?s:s*sin(a)/a),zz=j*z-.23*s;
    let curl=zz*cos(a)+(a===0?0:s*(1-cos(a))/a);
    yy-=zz*sin(a);x*=1-.54*smooth((y-48)/74);
    if(raised){x-=26*thumb;curl+=4*thumb;yy+=7*thumb;curl+=5*smooth(y/61);yy-=5*smooth(y/72);}
    const q=wrist.clone().addScaledVector(across,x*1.03).addScaledVector(alongHand,yy*1.04).addScaledVector(palm,j*curl);
    const knuckle=gauss((y-69)/12)*(.5+.5*cos(x*.41));
    let shade=.90-.29*smooth((-y+12)/22)+.092*sin(x*.37+.01*y)*smooth((y-19)/30)-.18*knuckle;
    shade*=1-.19*smooth((y-97)/32);
    return [...q.toArray(),shade,1-.13*knuckle,1-.10*knuckle];
   });
  }
  for(const [parent,list] of batches)for(const [m,b] of list){
   const g=new T.BufferGeometry();
   for(const k of ['position','color','uv'])g.setAttribute(k,new T.Float32BufferAttribute(b[k],k==='uv'?2:3));
   g.setIndex(b.index);g.computeVertexNormals();
   const normal=g.attributes.normal;
   for(const [i,j] of b.join){
    const a=V().fromBufferAttribute(normal,i).add(V().fromBufferAttribute(normal,j)).normalize();
    for(const idx of [i,j])normal.setXYZ(idx,a.x,a.y,a.z);
   }
   if(m===face){
    // Blend normals over the elongated neck loops, leaving the jaw contour intact.
    for(let i=0;i<normal.count;i++){
     const p=V().fromBufferAttribute(g.attributes.position,i);
     if(p.y>-.102)continue;
     const out=V(p.x,0,p.z+.011).normalize(),n=V().fromBufferAttribute(normal,i);
     n.lerp(out,.86*smooth((-p.y-.102)/.027)).normalize();normal.setXYZ(i,n.x,n.y,n.z);
    }
   }
   const packed=typeof LIN_AO==='undefined'?null:LIN_AO[m.name+'-'+normal.count];
   if(packed){
    const ao=decode64(packed),attr=g.attributes.color;
    const strength=m===eye?.20:m===face?.68:m===skin?1.1:.99;
    for(let j=0;j<ao.length;j++){
     const f=.18+.82*pow(1-ao[j]/255,1.73*strength);
     for(let k=0;k<3;k++)attr.array[j*3+k]*=f;
    }
   }
   // Relative pose targets keep wrists, sleeve closures and the gathered
   // lapel in the same motion. Neutral indexed positions stay untouched.
   const channels=parent===upper?['gather','rest']:m===face||m===eye?['blink']:[];
   const attr=g.attributes.position;
   if(channels.length){
    g.morphTargetsRelative=true;
    g.morphAttributes.position=channels.map(channel=>{
     const delta=new Float32Array(attr.count*3);
     for(let i=0;i<attr.count;i++){
      const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i),part=b.limb[i];
      let dx=0,dy=0,dz=0;
      if(channel==='blink'){
       if(m===eye){dy=-(y+.0016)*.78;dz=-.0055;}
       else{
        const w=smooth((.019-abs(abs(x)-.0301))/.008)*smooth((z-.063)/.014)*smooth((.014-abs(y))/.009);
        dy=(-.0023-y)*w;dz=.0016*w;
       }
      }else if(channel==='gather'){
       if(part===1||part===3){
        const lower=part===3?1:smooth((b.uv[i*2+1]-.44)/.46);
        const elbow=part===3?0:sin(PI*b.uv[i*2+1])**2;
        dx=.021*lower-.023*elbow;dy=.051*lower+.023*elbow;dz=.012*lower+.033*elbow;
       }else if(!part){
        const grab=gauss((x+.069)/.087)*gauss((y-1.26)/.106)*smooth((z-.018)/.089);
        const cloth=m===knit?smooth((z-.06)/.06):0;
        dx=.016*grab;dy=.046*grab+.009*cloth;dz=.012*grab+.004*cloth;
       }
      }else if(part===2||part===4){
       // Weight the upper sleeve from the shoulder, then flex the forearm.
       const bend=part===4?1:smooth((b.uv[i*2+1]-.32)/.60);
       const a=.218*bend,py=y-1.015,pz=z-.016;
       dx=-.039*bend;dy=py*(cos(a)-1)+pz*sin(a);dz=pz*(cos(a)-1)-py*sin(a);
      }else if(m===knit&&!part&&y<1.208){
       dx=.013*smooth((1.208-y)/.22);
      }
      delta.set([dx,dy,dz],i*3);
     }
     return new T.BufferAttribute(delta,3);
    });
   }
   g.computeBoundingSphere();geos.push(g);const mesh=new T.Mesh(g,m);
   if(channels.length)poses.push([mesh,channels]);
   mesh.castShadow=[oil,pants,hair,knit,shoe].includes(m);
   mesh.receiveShadow=[oil,pants,shoe].includes(m);
   parent.add(mesh);
  }
  root.userData.kind='resident-mesh';
  function dispose(){
   for(const im of loads)im.onload=null;
   for(const item of [...geos,...mats,...maps])item.dispose();
  }
  return {root,upper,head,dispose,size:new T.Box3().setFromObject(root,true).getSize(V()).y,
   pose(state){for(const [mesh,keys] of poses)for(let i=0;i<keys.length;i++)mesh.morphTargetInfluences[i]=state[keys[i]]},
   light(value){glow.value=value},triangles:geos.reduce((n,g)=>n+g.index.count/3,0)};
 }

 function create(T,id){
  if(id==="lina" && headData?.lina)return makeLin(T,headData.lina);
  const k=shape[id],hi=headData?.[id],kid=id==='child',root=new T.Group(),upper=new T.Group(),head=new T.Group(),solids=new T.Group();
  root.add(solids,upper);upper.add(head);head.position.y=(hi?.h??1.507)-(kid?(hi ? .004 : .018):0);
  if(kid&&hi)head.scale.set(1.215,1.19,1.21);
  const tex=(()=>{
   const n=52,v=new Uint8Array(n*n*4);
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=((x*73+y*199+x*y*13)%97)/97;
    const g=Math.round(164+u*26+13*Math.sin(x*2.418)*Math.cos(y*2.109));
    v.set([g,g,g,255],(y*n+x)*4);
   }
   const q=new T.DataTexture(v,n,n);q.wrapS=q.wrapT=T.RepeatWrapping;q.repeat.set(5,7);q.magFilter=T.LinearFilter;q.minFilter=T.LinearMipmapLinearFilter;q.generateMipmaps=true;q.needsUpdate=true;return q;
  })();
  const mat=(color,r=.85,more={})=>new T.MeshStandardMaterial({color,roughness:r,...more});
  const clothReady={value:0};
  let worn=null,wornImg=null;
  if(typeof COAT_GRAIN!=='undefined'&&COAT_GRAIN&&typeof Image!=='undefined'){
   worn=new T.Texture();worn.colorSpace=T.NoColorSpace;worn.wrapS=worn.wrapT=T.RepeatWrapping;worn.anisotropy=4;wornImg=new Image();
   wornImg.onload=()=>{worn.image=wornImg;worn.needsUpdate=true;clothReady.value=1;};wornImg.src=COAT_GRAIN;
  }
  function fabric(c,rev=.54){
   const material=mat(c,rev>1?.92:.71,{bumpMap:tex,bumpScale:.0023*rev});
   material.onBeforeCompile=sh=>{
    sh.uniforms.clothMap={value:worn};sh.uniforms.clothReady=clothReady;
    sh.vertexShader='varying vec3 clothPoint;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nclothPoint=position;');
    sh.fragmentShader='uniform sampler2D clothMap; uniform float clothReady; varying vec3 clothPoint;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec3 p=clothPoint;
     float marks=sin(p.x*71.0+p.y*27.0)*sin(p.y*61.0-p.z*24.0)*sin(p.z*34.0+p.x*13.0);
     float dye=.95+.065*sin(p.y*27.0+2.0*sin(p.x*32.0))*.55+.026*marks;
     vec2 weaveUV=vec2(p.x*4.8+p.z*2.13,p.y*4.8+p.z*1.07);
     float wear=texture2D(clothMap,weaveUV).r;
     diffuseColor.rgb*=dye*mix(1.,.59+.53*wear,clothReady);`);
   };material.customProgramCacheKey=()=>"winter-woven-fabric-v2";return material;
  }
  const m={coat:fabric(k.coat),edge:fabric(k.coatDark),seam:fabric(new T.Color(k.coat).multiplyScalar(1.17)),scarf:fabric(k.scarf,1.5),rib:fabric(new T.Color(k.scarf).multiplyScalar(1.25),1.5),legs:fabric(k.legs),cuff:fabric(new T.Color(k.legs).multiplyScalar(.69)),boot:mat(0x302d2a,.63),sole:mat(0x1e1c1b),lace:mat(0x73645a),skin:mat(k.skin,.65,{emissive:0xae7866,emissiveIntensity:.027}),skinSoft:mat(new T.Color(k.skin).lerp(new T.Color(0xb6685c),.24),.77),skinDark:mat(new T.Color(k.skin).multiplyScalar(.65)),lip:mat(0x84514a,.82),hair:mat(k.hair,.77),gray:mat(k.gray,.87),iris:mat(0x322323,.38),sclera:mat(0xd3bdb1,.55),pupil:mat(0x171313,.51),button:mat(0x6b6659,.49,{metalness:.38}),towel:fabric(id==='zhou'?0xbab2a1:0x713432),hat:fabric(0x8e4341,1.4),hatRib:fabric(0xb26053,1.6),flask:mat(0x95918a,.36,{metalness:.74}),mug:mat(0xa58468,.42),tea:mat(0x563923,.38)};
  const xyz=(x,y,z)=>new T.Vector3(x,y,z);
  const mesh=(g,m,p,scale=null,ang=0,parent=upper)=>{const o=new T.Mesh(g,m);o.position.set(...p);if(scale)o.scale.set(...scale);o.rotation.y=ang;parent.add(o);return o;};
  const ball=(p,r,m,parent=upper,n=20)=>mesh(new T.SphereGeometry(1,n,Math.max(9,n>>1)),m,p,r,0,parent);
  const thread=(pts,r,m,parent=upper,n=10)=>{
   const path=new T.CatmullRomCurve3(pts.map(p=>xyz(...p)));return mesh(new T.TubeGeometry(path,n,r,5,false),m,[0,0,0],null,0,parent);
  };
  const loft=(rows,m,parent=upper,n=36,waves=.008,front=null)=>{
   const vs=[],uv=[],idx=[];
   for(let j=0;j<rows.length;j++){
    const [y,x,z,rx,rz]=rows[j];
    for(let i=0;i<=n;i++){
     const a=i*2*Math.PI/n,cs=Math.cos(a),sn=Math.sin(a),v=1+waves*(.65*Math.sin(a*5+(j%3)*.9)+.35*Math.sin(a*9+j*.67)),px=x+rx*cs*v;
     const pz=z+rz*sn*v+(front?front(y,px,sn):0);
     vs.push(px,y,pz);uv.push(i/n,j/(rows.length-1));
     if(j&&i){const a=j*(n+1)+i,b=a-n-1;idx.push(a-1,a,b-1,b-1,a,b);}
    }
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return mesh(g,m,[0,0,0],null,0,parent);
  };
  const arm=(pts,sizes,m,parent=upper,n=18)=>{
   const path=new T.CatmullRomCurve3(pts.map(p=>xyz(...p)));
   const steps=sizes.length-1;
   const vs=[],uv=[],idx=[];
   for(let i=0;i<=steps;i++){
    const p=path.getPointAt(i/steps),a=path.getTangentAt(i/steps).normalize();
    const u=new T.Vector3(0,0,1).cross(a).normalize(),v=a.clone().cross(u);
    for(let j=0;j<=n;j++){
     const t=j/n*Math.PI*2;
     const wr=1+.048*Math.sin(t*3+i*.8)+.025*Math.cos(t*7+i*.7);
     const q=p.clone().addScaledVector(u,Math.cos(t)*sizes[i]*wr).addScaledVector(v,Math.sin(t)*sizes[i]*.89*wr);
     vs.push(...q.toArray());uv.push(j/n,i/steps);
     if(i&&j){const f=i*(n+1)+j,b=f-n-1;idx.push(b-1,b,f-1,b,f,f-1);}
    }
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return mesh(g,m,[0,0,0],null,0,parent);
  };
  // Trousers & leather boots. Separate tread, welt, tongue and small pairs of laces.
  for(const sign of [-1,1]){
   const foot=sign*.112,x=sign*.091;
   loft([[.094,foot,.005,.052,.039],[.125,foot,.002,.068,.059],[.158,foot,-.003,.065,.054],[.205,foot,-.012,.055,.048],[.25,foot,-.01,.066,.054],[.29,foot,-.014,.064,.051],[.355,foot,-.018,.069,.057],[.43,foot,-.013,.072,.066],[.488,foot,-.008,.08,.063],[.57,x,-.014,.086,.065],[.67,x,-.011,.085,.075],[.82,x,-.025,.101,.08],[.914,x,-.03,.088,.077]],m.legs,solids,28,.036);
   loft([[.008,foot,.043,.035,.072],[.012,foot,.055,.067,.111],[.026,foot,.057,.067,.112],[.038,foot,.056,.066,.108],[.048,foot,.053,.064,.106]],m.sole,solids,30);
   loft([[.035,foot,.05,.063,.101],[.068,foot,.051,.06,.102],[.092,foot,.036,.057,.094],[.112,foot,.011,.055,.069],[.148,foot,-.015,.053,.053],[.183,foot,-.020,.051,.049],[.185,foot,-.02,.020,.020]],m.boot,solids,30);
   thread([[foot-.036,.065,.118],[foot,.070,.146],[foot+.035,.065,.119]],.0021,m.lace,solids);
   for(let i=0;i<4;i++){
    const y=.088+i*.011,z=.103-i*.008;
    thread([[foot-.020,y,z],[foot,y+.001,z+.004],[foot+.017,y+.004,z]],.0018,m.lace,solids,5);
   }
  }
  // Cloth has a sculpted silhouette at shoulders, waist and jacket hem.
  const h=kid?.792:.802,a=k.fit;
  loft([[h,0,-.017,.158*a,.101],[h+.014,0,-.012,.196*a,.122],[h+.038,0,-.012,.206*a,.128],[h+.093,0,-.016,.193*a,.127],[.915,0,-.014,.183*a,.123],[.99,0,-.009,.166*a,.116],[1.065,0,-.010,.167*a,.12],[1.134,0,-.013,.181*a,.133],[1.204,0,-.015,.195*a,.137],[1.253,0,-.020,(.216)*a,.117],[1.286,0,-.024,.19*a,.108],[1.317,0,-.020,.139*a,.094],[1.352,0,-.013,.070*a,.065],[1.356,0,-.013,.051*a,.054]],m.coat,upper,44,.022);
  loft([[h-.002,0,-.015,.153*a,.101],[h+.014,0,-.012,.196*a,.123],[h+.022,0,-.013,.194*a,.121]],m.edge,upper,34);
  const fz=y=>y<.94?.112:y<1.04?.115:y<1.13?.123:y<1.25?.130:.099;
  thread([[0,h+.018,fz(h)+.003],[.007,.91,.119],[.008,1.018,.121],[.009,1.129,.131],[.008,1.23,.133],[.007,1.323,.083]],.0043,m.edge);
  for(const d of [-1,1]){
   thread([[d*.146,1.29,.068],[d*.194,1.221,.084],[d*.178,1.07,.055],[d*.183,.97,.049],[d*.18,h+.048,.072]],.0017,m.seam);
   const px=d*.105,py=1.01;
   loft([[py-.07,px,.105,.045,.008],[py-.066,px,.109,.052,.012],[py+.003,px,.111,.057,.020],[py+.030,px,.111,.056,.018],[py+.034,px,.108,.052,.015]],m.coat,upper,24);
   thread([[px-.050,py+.016,.119],[px,py+.018,.132],[px+.047,py+.016,.119]],.005,m.edge);
   for(let j=0;j<5;j++){const y=.89+j*.067;thread([[d*.018,y,fz(y)],[d*.094,y-.008,fz(y)-.011],[d*.159,y-.002,fz(y)-.047]],.0022,m.seam);}
   const sx=d*.187*a;
    arm([[sx,1.234,-.012],[d*.213*a,1.129,.007],[d*.202*a,1.016,.047],[d*.152,.987,.161],[d*.068,1.042,.223]],
       [.052,.066,.068,.062,.059,.054,.057,.048,.051,.045,.043,.039],m.coat);
    arm([[d*.105,1.015,.219],[d*.067,1.043,.229]],[.044,.038,.035],m.edge);
    ball([d*.054,1.044,.246],[.033,.036,.022],m.skin);
    for(let j=0;j<4;j++){
     const y=1.021+j*.012;
     thread([[d*.065,y,.255],[d*.040,y+.003,.272],[d*.021,y+.008,.267]],.0056,m.skin,upper,6);
    }
    thread([[d*.058,1.067,.239],[d*.041,1.074,.251],[d*.029,1.061,.267]],.0086,m.skinSoft,upper,6);
  }
  if(kid){
   loft([[.968,0,.254,.037,.036],[.974,0,.254,.045,.042],[1.117,0,.254,.046,.044],[1.127,0,.254,.048,.046],[1.157,0,.254,.045,.043],[1.164,0,.252,.039,.037],[1.167,0,.252,.006,.006]],m.flask,upper,35,.002);
   for(const y of [.991,1.112])loft([[y-.003,0,.254,.044,.041],[y,0,.254,.048,.045],[y+.005,0,.254,.044,.041]],m.button,upper,31);
  }else{
   const issue=ball([0,1.051,.267],[.079,.043,.018],m.towel);issue.rotation.z=.23;
   for(let n=0;n<3;n++){const x=-.026+n*.022;thread([[x,1.077,.278],[x-.011,1.051,.283],[x-.003,1.021,.278]],.0031,m.towel);}
  }
  // Bias-cut wraps: a shallow dip at the throat, a higher padded back.
  m.scarf.name='wrap';m.rib.name='knit';m.flask.name='flask';
  const scarf=loft([
   [1.233,0,.009,.081,.091],[1.254,0,.009,.112,.113],[1.278,-.004,.004,.121,.119],
   [1.302,-.005,.002,.123,.114],[1.312,-.003,.002,.114,.108],
   [1.322,.001,.001,.12,.11],[1.341,.004,-.002,.123,.111],[1.36,.003,-.007,.114,.104],
   [1.374,0,-.011,.103,.094],[1.382,0,-.013,.087,.083],[1.383,0,-.014,.071,.069],
   [1.377,0,-.015,.058,.058],[1.36,0,-.016,.046,.044],[1.338,0,-.016,.030,.029]
  ],m.scarf,upper,56,.015);
  const knit=scarf.geometry.attributes.position;
  for(let i=0;i<knit.count;i++){
   const x=knit.getX(i),y=knit.getY(i),z=knit.getZ(i),a=(i%57)*Math.PI/28;
   const v=Math.min(1,Math.max(0,(y-1.245)/.125)),front=Math.max(0,Math.sin(a));
   const dip=(kid?.009:.004)*front*front;
   const rise=(kid?.008:.016)*(.25+.75*front);
   knit.setY(i,y+v*(rise+.008*Math.cos(a)-dip-.006*Math.sin(a)+.003*Math.sin(3*a))+.076*x*Math.sin((y-1.26)*38));
  }
  scarf.geometry.computeVertexNormals();
  // A folded welt follows the outer course and the rolled inner lip.
  for(const row of [4,9]){
   const pts=[];
   for(let i=0;i<=56;i++){
    const j=57*row+i;
    pts.push([knit.getX(j),knit.getY(j)+.0008,knit.getZ(j)]);
   }
   thread(pts,row===4?.0027:.0018,m.rib,upper,64);
  }
  const tail=1.123;
  loft([[tail,-.044,.119,.013,.008],[tail+.014,-.043,.128,.039,.014],[tail+.036,-.043,.131,.040,.018],[1.19,-.04,.141,.036,.016],[1.25,-.025,.114,.041,.025],[1.291,-.015,.091,.04,.024]],m.scarf,upper,24,.105);
  for(let j=0;j<8;j++){const x=-.075+j*.009;thread([[x,tail+.019,.137],[x+.003,tail+.010,.14],[x-.003,tail-.009+(j%3)*.003,.137]],.0016,m.rib,upper,5);}

  for(let j=0;j<3;j++)ball([.016,h+.082+j*.061,fz(h+.082+j*.061)+.007],[.007,.008,.006],m.button,upper,12);
  if(!hi)ball([0,1.382,-.003],[.046,.073,.046],m.skin,upper);
  // Face uses an orientable head mesh with frontal cheek/brow forms; individual eye,
  // nose, mouth, ear and hair meshes remain volumetric when walking past.
  let faceTex=null,faceImg=null;const faceReady={value:0};
  if(hi){
   const faceMaterial=mat(k.skin,.73,{emissive:0x9a5e50,emissiveIntensity:.085});
   m.face=faceMaterial;faceMaterial.name='face-neck';
   const asset=typeof HUMAN_FACE_ART==='undefined'?null:HUMAN_FACE_ART[id];
   if(asset&&typeof Image!=='undefined'){
    faceTex=new T.Texture();faceTex.colorSpace=T.SRGBColorSpace;faceTex.anisotropy=4;
    faceImg=new Image();faceImg.onload=()=>{faceTex.image=faceImg;faceTex.needsUpdate=true;faceReady.value=1;};faceImg.src=asset;
    faceMaterial.onBeforeCompile=sh=>{
     sh.uniforms.faceArt={value:faceTex};sh.uniforms.faceReady=faceReady;sh.uniforms.artBlend={value:.96};
     sh.uniforms.landmarks={value:new T.Vector4(...(kid?[.518,.416,3.37,2.59]:[.526,.362,3.26,2.75]))};
     sh.vertexShader='varying vec3 facePos;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfacePos=position;');
     sh.fragmentShader='uniform sampler2D faceArt; uniform float faceReady; uniform float artBlend; uniform vec4 landmarks; varying vec3 facePos;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 p=facePos;
      float py=landmarks.y-p.y*(p.y>=0.?2.83:landmarks.w);
      vec2 fuv=vec2(landmarks.x+p.x*landmarks.z,1.-py);
      float mask=faceReady*smoothstep(.021,.054,p.z)*(1.-smoothstep(.066,.084,abs(p.x)))*smoothstep(-.113,-.085,p.y);
      vec3 faceColor=texture2D(faceArt,clamp(fuv,vec2(.01),vec2(.99))).rgb;
      vec3 blendColor=mix(faceColor*1.08,faceColor*vec3(.94,1.015,1.04),1.-artBlend);
      
      float throat=(1.-smoothstep(-.133,-.081,p.y))*(1.-smoothstep(.026,.064,p.z));
      float tendon=abs(abs(p.x)-.028-(p.y+.135)*.22);
      float recess=.25+.15*exp(-pow(abs(p.y+.108)*49.,2.))+.19*smoothstep(.132,.165,-p.y)-.083*exp(-tendon*tendon*8800.);
      diffuseColor.rgb=mix(diffuseColor.rgb,blendColor,mask*artBlend)*(1.-recess*throat);`);
    };faceMaterial.customProgramCacheKey=()=>"cast-photographic-face-v1";
   }else{
    faceMaterial.onBeforeCompile=sh=>{
     sh.vertexShader='varying vec3 facePos;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfacePos=position;');
     sh.fragmentShader='varying vec3 facePos;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       vec3 p=facePos;float c=exp(-pow((abs(p.x)-.045)/.024,2.)-pow((p.y+.031)/.026,2.));
       diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.10,.72,.72),c*.22);`);
    };faceMaterial.customProgramCacheKey=()=>"weathered-face-v1";
   }
   // This indexed mesh has modeled eyelids, lips, nostrils, cheeks and ears.
   mesh(makeHeadMesh(T,hi,kid),faceMaterial,[0,0,0],null,0,head);
   for(const [center,r] of hi.eyes){
    const [x,y,z]=center,z0=z+r[2]-.001;
    ball(center,r,m.sclera,head,22);
    ball([x-.0008,y,z0],[.0049,.0047,.0019],m.iris,head,15);
    ball([x-.0008,y,z0+.0017],[.0025,.0029,.00105],m.pupil,head,14);
    if(!asset)thread([[x-.011,y+.012,z0-.012],[x,y+.017,z0-.010],[x+.011,y+.014,z0-.013]],.0017,m.gray,head,8);
   }
  }else{
  const fw=k.jaw,fl=(y,x,sn)=>Math.max(0,sn)**7*(.0068*Math.exp(-1*((y-.007)/.034)**2)*Math.exp(-1*((Math.abs(x)-.044)/.025)**2)+.0075*Math.exp(-1*((y-.028)/.015)**2)*Math.exp(-1*((Math.abs(x)-.028)/.052)**2)-.004*Math.exp(-1*((y+.023)/.014)**2));
  loft([[-.110,0,.009,.016,.024],[-.104,0,.015,.039*fw,.046],[-.088,0,.008,.054*fw,.056],[-.068,0,.001,.059*fw,.066],[-.048,0,-.004,.066*fw,.073],[-.028,0,-.009,.072,.077],[-.008,0,-.011,.076,.078],[.009,0,-.011,.076,.078],[.027,0,-.013,.073,.079],[.050,0,-.014,.074,.077],[.071,0,-.014,.068,.071],[.090,0,-.015,.055,.055],[.105,0,-.016,.029,.036],[.112,0,-.016,.006,.008]],m.skin,head,42,.002,fl);
  for(const d of [-1,1]){
   ball([d*.071,-.034,-.006],[.012,.022,.014],m.skin,head);
   ball([d*.080,-.035,-.004],[.0038,.012,.008],m.skinSoft,head,13);
   ball([d*.035,-.004,.061],[.015,.0070,.0090],m.skinSoft,head);
   ball([d*.034,-.003,.066],[.0125,.0049,.0065],m.sclera,head);
   ball([d*.034-.001,-.003,.071],[.0048,.0049,.0033],m.iris,head,14);
   ball([d*.034-.001,-.003,.0735],[.0026,.0032,.0012],m.pupil,head,13);
   thread([[d*.022,-.003,.068],[d*.033,.0025,.072],[d*.046,-.002,.066]],.0018,m.skinDark,head,9);
   thread([[d*.022,.014,.069],[d*.033,.018,.071],[d*.046,.015,.065]],.0028,m.gray,head,9);
   if(!kid){
    thread([[d*.043,-.012,.065],[d*.052,-.014,.060],[d*.059,-.019,.054]],.0009,m.skinSoft,head,6);
    thread([[d*.014,-.036,.074],[d*.023,-.050,.066],[d*.026,-.058,.062]],.0012,m.skinSoft,head,7);
   }
   ball([d*.009,-.039,.081],[.007,.005,.005],m.skinSoft,head,15);
  }
  ball([0,-.023,.070],[.008,.018,.014],m.skin,head);
  ball([0,-.035,.079],[.011,.009,.014],m.skin,head,19);
  thread([[-.019,-.063,.065],[-.008,-.062,.072],[.002,-.063,.074],[.011,-.062,.071],[.019,-.061,.065]],.002,m.lip,head,13);
  thread([[-.012,-.067,.068],[0,-.070,.072],[.012,-.066,.068]],.0026,m.skinSoft,head);
  }
  // Hair scalp with an irregular forehead line and a gathered nape, not a solid helmet.
  {
   const N=60,H=15,v=[],u=[],i=[];
   for(let j=0;j<=H;j++)for(let z=0;z<=N;z++){
    const th=z/N*2*Math.PI,front=Math.max(0,Math.sin(th)),
      bound=1.94+.38*(1-front)-.62*front**4+.038*Math.cos(th*7)+.035*Math.sin(th*13),bend=(j/H)*bound;
    const r=1+.015*Math.sin(th*13+j*.37)+.010*Math.cos(th*29-j*.34);
    const rear=Math.max(0,-Math.sin(th));
    const down=.020*rear*(j/H)**3;
    v.push(Math.cos(th)*Math.sin(bend)*(.087+(kid?0:.006)*rear)*r,.010+Math.cos(bend)*(.106+(kid?.002:.016)*rear)*r-down,-.009+Math.sin(th)*Math.sin(bend)*(.091+(kid?.018:.046)*rear+(kid?.009:.022)*rear*Math.sin(bend*2))*r);
u.push(z/N,j/H);
    if(j&&z){const a=j*(N+1)+z,b=a-N-1;i.push(a-1,b-1,a,b-1,b,a);}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(i);g.computeVertexNormals();mesh(g,m.hair,[0,0,0],null,0,head);
   if(kid&&hi){
    loft([[.032,0,-.006,.091,.095],[.040,0,-.007,.096,.100],[.056,0,-.007,.098,.101],[.073,0,-.016,.094,.091],[.096,-.002,-.014,.083,.080],[.118,-.006,-.018,.061,.061],[.131,-.008,-.020,.033,.034],[.135,-.011,-.019,.008,.008]],m.hat,head,36,.024);
    for(let j=0;j<36;j++){const ang=j/36*Math.PI*2;thread([[Math.cos(ang)*.091,.034,-.006+Math.sin(ang)*.096],[Math.cos(ang)*.097,.048,-.005+Math.sin(ang)*.100],[Math.cos(ang)*.096,.062,-.010+Math.sin(ang)*.099]],.0018,j%3===0?m.hatRib:m.hat,head,4);}
   }
   for(let i=0;i<(21);i++){
    const th=i/21*Math.PI*2,front=Math.max(0,Math.sin(th)),end=1.89+.25*(1-front)-.54*front**3;
    const pts=[];for(let j=0;j<8;j++){const d=.44+j/7*(end-.44),a=th+.27*(1-j/7);pts.push([Math.cos(a)*Math.sin(d)*.0818,.029+Math.cos(d)*.092,-.011+Math.sin(a)*Math.sin(d)*.088]);}
    thread(pts,(i%4===0?.0015:.0009),i%4===0?m.gray:m.hair,head,12);
   }
  }
  if(kid&&!hi){const objs=head.children.slice();for(const o of objs){o.position.x*=1.10;o.position.y*=1.13;o.position.z*=1.11;o.scale.multiplyScalar(1.115)}head.position.y-=.014;}
  // Merge the static parts per material, but keep the head and breathing rig independent.
  const geometry=[],held=[];
  for(const parent of [solids,upper,head]){
   const groups=new Map();
   for(const o of parent.children.slice()){
    if(!o.isMesh)continue;o.updateMatrix();
    const g=o.geometry.clone();g.applyMatrix4(o.matrix);
    let a=groups.get(o.material);if(!a)groups.set(o.material,a={position:[],normal:[],uv:[],index:[]});
    const offset=a.position.length/3;
    // Preserve shared vertex references when batching. The face alone uses
    // about 4k unique vertices, versus 25k+ after flattening each triangle.
    for(const kind of ['position','normal','uv'])for(const e of g.getAttribute(kind).array)a[kind].push(e);
    const source=g.getIndex();
    if(source)for(const index of source.array)a.index.push(offset+index);
    else for(let index=0;index<g.getAttribute('position').count;index++)a.index.push(offset+index);
    parent.remove(o);o.geometry.dispose();g.dispose();
   }
   for(const [material,data] of groups){
    const g=new T.BufferGeometry();for(const kind of ['position','normal','uv'])g.setAttribute(kind,new T.Float32BufferAttribute(data[kind],kind==='uv'?2:3));
    const Index=data.position.length/3>=65536?Uint32Array:Uint16Array;g.setIndex(new T.BufferAttribute(new Index(data.index),1));
    g.computeBoundingSphere();geometry.push(g);
    if(parent===upper&&material!==m.scarf&&material!==m.rib){
     // Support cast: elbow flexion around a common axis, so both hands and
     // the flask or cloth stay together throughout the movement.
     const attr=g.attributes.position,delta=new Float32Array(attr.count*3);
     for(let j=0;j<attr.count;j++){
      const y=attr.getY(j)-1.015,z=attr.getZ(j)-.055;
      const t=Math.max(0,Math.min(1,(z-.098)/.054)),w=t*t*(3-2*t),a=(kid?.4:.33)*w;
      delta[j*3+1]=y*(Math.cos(a)-1)+z*Math.sin(a)+(kid?.045:0)*w;
      delta[j*3+2]=z*(Math.cos(a)-1)-y*Math.sin(a)+(kid?.023:0)*w;
     }
     g.morphTargetsRelative=true;g.morphAttributes.position=[new T.BufferAttribute(delta,3)];
    }
    const o=new T.Mesh(g,material);if(g.morphAttributes.position)held.push(o);o.receiveShadow=[m.coat,m.legs,m.boot].includes(material);o.castShadow=[m.coat,m.legs,m.boot,m.hair].includes(material);parent.add(o);
   }
  }
  root.userData.kind='resident-mesh';
  function dispose(){geometry.forEach(g=>g.dispose());Object.values(m).forEach(q=>q.dispose());if(faceImg)faceImg.onload=null;if(wornImg)wornImg.onload=null;faceTex?.dispose();worn?.dispose();tex.dispose();}
  const fitBounds=new T.Box3().setFromObject(root,true);
  const syncNeck=hi?neckRig(T,head,head.children.find(o=>o.material===m.face)):null;
  return {root,head,upper,dispose,syncNeck,pose({gather}){for(const o of held)o.morphTargetInfluences[0]=gather},size:fitBounds.max.y-fitBounds.min.y,triangles:geometry.reduce((a,g)=>a+g.getIndex().count/3,0)};
 }
 return {create};
})();
