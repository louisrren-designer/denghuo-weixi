const Room3D=(()=>{
 const vert=`
 attribute vec3 aP,aN,aC; attribute vec2 aUV; attribute float aMat,aID;
 uniform mat4 uVP;uniform highp float uStorm;uniform highp float uTime;
 varying vec3 P,N,C; varying vec2 UV; varying float M,ID;
 void main(){P=aP;N=aN;C=aC;UV=aUV;M=aMat;ID=aID;
 if(aMat>11.9){
   float age=fract(uTime*(.31+aID*.23)+aID*21.47);
   float rad=.010+aID*.012;
   P=aP+vec3(-age*(.36+aID*.44)+sin(age*7.+aID*8.)*.09,-age*.73,age*(.62+aID*.69));
   P.xy+=(aUV-.5)*vec2(rad*3.9,rad*1.8);
 } else if(aMat>10.9){
   float seed=aID,age=uTime*(.23+seed*.43),nearFlake=1.-smoothstep(5.0,9.8,-aP.z);
   float r=mix(.010,.023,nearFlake)+seed*seed*mix(.020,.046,nearFlake);
   float angle=sin(age*1.4+seed*89.)*.47-uStorm*.33;
   vec2 q=(aUV-.5)*r*2.0*vec2(1.+uStorm*nearFlake*.64,1.+uStorm*nearFlake*1.1);vec2 D=vec2(q.x*cos(angle)-q.y*sin(angle),q.x*sin(angle)+q.y*cos(angle));
   P.x=mod(aP.x+16.5-age*(1.01+seed*1.7)-uStorm*.64+sin(age+seed*76.)*.38,32.)-16.5+D.x;
   P.y=mod(aP.y+3.2-age*(.67+seed*.92),11.4)-3.2+D.y;

 }
 gl_Position=uVP*vec4(P,1.);}`;
 const frag=`
 precision mediump float; varying vec3 P,N,C; varying vec2 UV; varying float M,ID;
 uniform sampler2D uSky; uniform highp float uStorm;uniform highp float uTime;uniform float uSkyOK; uniform float uBolt,uFlash,uStrikeX,uStrikeSeed,uMain,uDraft,uReply;uniform vec3 uEye;
 float rnd(vec2 q){return fract(sin(dot(q,vec2(125.4,67.1)))*7426.51);}
 float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+vec2(1,1)),f.x),f.y);}
 float sdLightning(vec2 q,vec2 a,vec2 b){
  vec2 d=b-a;return length(q-a-d*clamp(dot(q-a,d)/dot(d,d),0.,1.));
 }
 vec2 boltPoint(float i){
  // Work in sky-plane units, which are 1.5 times wider than tall.
  return vec2(uStrikeX*1.5 + (i*.0034) + (rnd(vec2(i+11.,uStrikeSeed))-.5)*.071,
              .775-i*.025);
 }
 void main(){
  if(M>10.9){
   float l=length((UV-.5)*vec2(2.34,1.92)),alpha=(1.-smoothstep(.14,.88,l))*(.28+ID*.46);
   alpha*=1.+uStorm*.11;
   if(M>11.9)alpha*=uDraft*(.56+uStorm*.44)*(1.-smoothstep(-4.6,-3.59,P.z))*smoothstep(0.03,.12,P.y);
   if(alpha<.018)discard;
   gl_FragColor=vec4(mix(vec3(.71,.79,.91),vec3(.99,.98,.93),ID*.7)+vec3(.057,.078,.105)*uFlash,alpha);return;}
  if(M>6.9&&M<7.1){
   float edge=max(pow(clamp(1.-P.y/1.12,0.,1.),2.4),pow(clamp((abs(P.x)-3.25)/.64,0.,1.),2.6));
   vec2 q=P.xy;float swirl=n(q*12.4+n(q*6.3)*2.),fine=n(q*111.+swirl*4.);
   float frost=edge*smoothstep(.26,.84,swirl*.78+fine*.26)*.38;
   float drift=uStorm*(.15+.28*n(vec2(q.x*2.4+uTime*.39,q.y*4.+uTime*.07)))*.22;
   float gaze=1.-abs(normalize(uEye-P).z);
   float paneStripe=pow(max(0.,1.-abs(fract((P.x+3.86)/1.55)-.5)*2.),27.);
   float glimmer=pow(gaze,1.8)*(.018+paneStripe*.063)+uFlash*(.019+paneStripe*.011);
   float frame=abs(fract((P.x+3.86)/1.544+.5)-.5)*1.544;
   float ice=(1.-smoothstep(.025,.155,frame+swirl*.046))*(.18+.34*fine);
   float a=frost+drift+glimmer+ice;
   vec2 c=vec2(2.70,1.46), rr=P.xy-c;
   float damage=0.;
   if(uDraft>.5 && dot(rr,rr)<1.37 && P.x>2.36 && P.x<3.79 && P.y>.76){
    vec2 poly[12]=vec2[12](vec2(-.248,.044),vec2(-.17,.119),vec2(-.183,.208),vec2(-.041,.192),
      vec2(.044,.273),vec2(.106,.126),vec2(.243,.103),vec2(.201,.023),vec2(.264,-.078),
      vec2(.107,-.116),vec2(.033,-.238),vec2(-.162,-.168));
    float cut=2.;bool inside=false;
    for(int i=0;i<12;i++){
     vec2 a=poly[i],b=poly[(i+1)%12];
     cut=min(cut,sdLightning(rr,a,b));
     if((a.y>rr.y)!=(b.y>rr.y)){
      if(rr.x<(b.x-a.x)*(rr.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
     }
    }
    if(inside)discard;
    float inner=1.-smoothstep(.004,.015,cut);
    float d=1.;
    d=min(d,sdLightning(rr,vec2(-.14,.17),vec2(-.218,.338)));
    d=min(d,sdLightning(rr,vec2(-.218,.338),vec2(-.275,.503)));
    d=min(d,sdLightning(rr,vec2(-.275,.503),vec2(-.32,.73)));
    d=min(d,sdLightning(rr,vec2(.10,.23),vec2(.16,.41)));
    d=min(d,sdLightning(rr,vec2(.16,.41),vec2(.12,.66)));
    d=min(d,sdLightning(rr,vec2(.16,.41),vec2(.36,.56)));
    d=min(d,sdLightning(rr,vec2(.19,.11),vec2(.349,.249)));
    d=min(d,sdLightning(rr,vec2(.349,.249),vec2(.536,.191)));
    d=min(d,sdLightning(rr,vec2(.536,.191),vec2(.802,.30)));
    d=min(d,sdLightning(rr,vec2(.22,-.05),vec2(.44,-.10)));
    d=min(d,sdLightning(rr,vec2(.44,-.10),vec2(.61,-.28)));
    d=min(d,sdLightning(rr,vec2(.44,-.10),vec2(.69,-.05)));
    d=min(d,sdLightning(rr,vec2(.10,-.23),vec2(.19,-.41)));
    d=min(d,sdLightning(rr,vec2(.19,-.41),vec2(.34,-.56)));
    d=min(d,sdLightning(rr,vec2(-.09,-.22),vec2(-.20,-.46)));
    d=min(d,sdLightning(rr,vec2(-.20,-.46),vec2(-.32,-.56)));
    float aa=max(fwidth(rr.x)*.60,.0015);
    float fissure=1.-smoothstep(.0014,.0039+aa,d);
    damage=max(inner*.77,fissure*.56)+exp(-max(cut,.001)*49.)*.17;
    a=max(a,min(damage,.99));
   }
   if(a<.014)discard;
   gl_FragColor=vec4(mix(vec3(.76+uFlash*.10,.84+uFlash*.095,.96+uFlash*.04),vec3(.85,.94,1.),damage),a);return;}
  vec3 photo=texture2D(uSky,UV).rgb;
  vec3 twilight=mix(vec3(.095,.135,.201),vec3(.25,.34,.46),UV.y);
  // Leave the shoreline intact; drift only a veil of low snow above the ice.
  float driftMask=smoothstep(.12,.20,UV.y)*(1.-smoothstep(.32,.45,UV.y))*smoothstep(.23,.39,UV.x);
  float driftLow=n(vec2(UV.x*9.+uTime*.095,UV.y*38.+sin(UV.x*31.)*.66));
  float driftHigh=n(vec2(UV.x*19.+uTime*.15,UV.y*54.));
  float veil=driftMask*smoothstep(.58,.86,driftLow*.70+driftHigh*.30)*(.065+.18*uStorm);
  // Different neighborhoods dim in bands; isolate only warm window pixels.
  float warmWindow=smoothstep(.023,.112,photo.r-photo.b)*smoothstep(.34,.46,UV.y)*(1.-smoothstep(.51,.58,UV.y));
  float supplyBlock=smoothstep(.30,.84,n(vec2(UV.x*47.0,3.7)));
  photo-=vec3(.19,.10,.043)*warmWindow*supplyBlock*(1.-uMain)*uSkyOK;
  vec3 exterior=mix(mix(twilight,photo,uSkyOK),vec3(.52,.61,.72),uStorm*.08);
  exterior=mix(exterior,vec3(.49,.58,.69),veil);
  if(uFlash>.002||uBolt>.002){
   vec2 q=vec2(UV.x*1.5,UV.y);
   vec2 center=vec2(uStrikeX*1.5+.03,.652),delta=(q-center)*vec2(4.2,6.0);
   float halo=exp(-dot(delta,delta)*2.);
   exterior += vec3(.27,.37,.56)*uFlash*halo;
   // Faint, broad reflection on the ice below the skyline.
   float sheen=exp(-pow((q.x-center.x)*7.6,2.))*smoothstep(.15,.42,UV.y)*(1.-smoothstep(.435,.495,UV.y));
   exterior+=vec3(.053,.075,.110)*uFlash*sheen;
   if(uBolt>.002&&UV.y>.49&&UV.y<.81&&abs(q.x-center.x)<.25){
    float d=2.,b=2.;
    for(int j=0;j<10;j++)d=min(d,sdLightning(q,boltPoint(float(j)),boltPoint(float(j+1))));
    vec2 a=boltPoint(3.), c=a+vec2(-.065,-.035), e=c+vec2(-.011,-.025);
    b=min(sdLightning(q,a,c),min(sdLightning(q,c,e),sdLightning(q,e,e+vec2(-.041,-.028))));
    a=boltPoint(5.);c=a+vec2(.042,-.021);e=c+vec2(.010,-.034);
    b=min(b,min(sdLightning(q,a,c),min(sdLightning(q,c,e),sdLightning(q,e,e+vec2(.042,-.034)))));
    float cloud=smoothstep(.510,.565,UV.y)*(1.-smoothstep(.735,.79,UV.y));
    float core=(1.-smoothstep(.0009,.0037,d)) + .52*(1.-smoothstep(.0005,.0027,b));
    float fringe=exp(-d*117.)+.35*exp(-b*149.);
    exterior+=cloud*uBolt*(vec3(.72,.82,1.)*core+vec3(.12,.20,.42)*fringe);
   }
  }
  if(uReply>.001){
   // Tiny light rectangles are locked to the windows in the waterfront plate.
   vec2 pos[3]=vec2[3](vec2(.5981,.4448),vec2(.624,.4390),vec2(.659,.4494));
   for(int i=0;i<3;i++){
    vec2 d=abs(UV-pos[i])*vec2(1.5,1.0);
    float glow=exp(-dot(d,d)*14500.);
    float slit=(1.-smoothstep(.0010,.0029,d.x))*(1.-smoothstep(.0012,.0039,d.y));
    float beat=smoothstep(float(i)*.23,float(i)*.23+.31,uReply);
    exterior+=beat*(glow*vec3(.26,.12,.029)+slit*vec3(.98,.63,.24));
   }
  }
  gl_FragColor=vec4(exterior,1.);
 }`;
 const v=(x,y,z)=>[x,y,z], sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=a=>mul(a,1/(Math.hypot(...a)||1)),clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
 const mat=(a,b)=>Array.from({length:16},(_,i)=>{const r=i%4,j=i>>2;return a[r]*b[j*4]+a[r+4]*b[j*4+1]+a[r+8]*b[j*4+2]+a[r+12]*b[j*4+3]});
 function view(eye,target){const z=norm(sub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);return {x,y,z,m:[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]}}
 function perspective(aspect, fov=57){const f=1/Math.tan(fov*Math.PI/360),n=.12, far=130;return [f/aspect,0,0,0,0,f,0,0,0,0,(far+n)/(n-far),-1,0,0,2*far*n/(n-far),0]}
 function rayHit(orig,ray,lo,hi){let a=0,b=130;for(let i=0;i<3;i++){if(Math.abs(ray[i])<1e-6){if(orig[i]<lo[i]||orig[i]>hi[i])return Infinity;continue}const h=(lo[i]-orig[i])/ray[i],j=(hi[i]-orig[i])/ray[i];a=Math.max(a,Math.min(h,j));b=Math.min(b,Math.max(h,j));if(a>b)return Infinity}return a;}
 const codes={desk:1,power:2,food:3,water:4,window:5,switch:6,radio:7,notes:8};
 const RGB=h=>[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)].map(x=>x/255);
 const colors={wal:'866046',bran:'513d31',gold:'b48d59',ink:'22272a',steel:'4d5553',cloth:'b4a290',edge:'dac6a4',cream:'e3d7ba',wall:'9e9183',blue:'658e97',green:'53644b',food:'936039',glass:'768f86',plant:'57683e',rust:'ab7457',sand:'b09c81'};
 function Mesh(){this.v=[];this.id=0;}
 Mesh.prototype.tri=function(a,b,c,na,nb,nc,color,m,uv){
  if(m!==11){
   const same=(p,q)=>Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])+Math.abs(p[2]-q[2])<1e-9;
   if(same(a,b)||same(b,c)||same(c,a))return;
  }
  const t=[a,b,c],n=[na,nb,nc];for(let i=0;i<3;i++)this.v.push(...t[i],...n[i],...color,...(uv?.[i]??[0,0]),m,this.id);};
 Mesh.prototype.quad=function(pts,color,m=0,UV=[[0,1],[1,1],[1,0],[0,0]]){const n=norm(cross(sub(pts[1],pts[0]),sub(pts[3],pts[0]))),c=RGB(color);this.tri(pts[0],pts[1],pts[2],n,n,n,c,m,[UV[0],UV[1],UV[2]]);this.tri(pts[0],pts[2],pts[3],n,n,n,c,m,[UV[0],UV[2],UV[3]]);};
 Mesh.prototype.box=function(x,y,z,w,h,d,color,m=0,r=0,rot=0){const cen=[x,y,z],half=[w/2,h/2,d/2],c=RGB(colors[color]??color),cs=Math.cos(rot),sn=Math.sin(rot);r=Math.min(r,...half);
  const spin=([x,y,z])=>[x*cs+z*sn,y,-x*sn+z*cs];
  // Chamfer all twelve edges, sharing the end normals with the broad faces.
  // 44 triangles instead of the former 108 per rounded case or board.
  r=Math.min(r,Math.min(...half)*.96);
  const corner=(sign,axis)=>{
   const normal=sign.map((x,i)=>axis===i?x:0);
   return [add(cen,spin(sign.map((x,i)=>x*(half[i]-(i===axis?0:r))))),spin(normal)];
  };
  const tri=(p,q,t)=>this.tri(p[0],q[0],t[0],p[1],q[1],t[1],c,m);
  const patch=(p,q,t,u)=>{tri(p,q,t);tri(p,t,u)};
  for(let a=0;a<3;a++)for(const side of [-1,1]){
   const b=(a+1)%3,k=(a+2)%3,p=(j,l,d=a)=>{let e=[];e[a]=side;e[b]=j;e[k]=l;return corner(e,d)};
   patch(p(-1,-1),p(1,-1),p(1,1),p(-1,1));
   if(r)for(const j of [-1,1])patch(p(j,-1),p(j,1),p(j,1,b),p(j,-1,b));
  }
  if(r)for(const i of [-1,1])for(const j of [-1,1])for(const k of [-1,1]){
   const d=[i,j,k];tri(corner(d,0),corner(d,1),corner(d,2));
  }
 };
 Mesh.prototype.cyl=function(x,y,z,rb,rt,h,col,m=0,n=16){const c=RGB(colors[col]??col),level=(a,r,b)=>[x+Math.cos(a)*r,y+b,z+Math.sin(a)*r];for(let i=0;i<n;i++){const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,[p,q,t,u]=[level(a,rb,-h/2),level(b,rb,-h/2),level(b,rt,h/2),level(a,rt,h/2)],na=norm([Math.cos(a),(rb-rt)/h,Math.sin(a)]),nb=norm([Math.cos(b),(rb-rt)/h,Math.sin(b)]);
  this.tri(p,u,t,na,na,nb,c,m);this.tri(p,t,q,na,nb,nb,c,m);const up=[0,1,0],down=[0,-1,0];this.tri(u,[x,y+h/2,z],t,up,up,up,c,m);this.tri(p,q,[x,y-h/2,z],down,down,down,c,m);
 }};
 Mesh.prototype.rod=function(a,b,w,col){const d=sub(b,a),h=Math.hypot(...d),mid=mul(add(a,b),.5),old=this.v.length;this.cyl(0,0,0,w,w,h,col,0,6);
 const Y=norm(d),X=norm(cross(Math.abs(Y[1])<.9?[0,1,0]:[1,0,0],Y)),Z=cross(X,Y);
 for(let i=old;i<this.v.length;i+=13)for(const n of [0,3]){const p=[this.v[i+n],this.v[i+n+1],this.v[i+n+2]],q=add(add(mul(X,p[0]),mul(Y,p[1])),mul(Z,p[2]));for(let j=0;j<3;j++)this.v[i+n+j]=q[j]+(n===0?mid[j]:0)}
 };
 function build(h,mains){
 const mesh=new Mesh(),rain=new Mesh(),draft=new Mesh(), hits=[],B=(...a)=>mesh.box(...a),C=(...a)=>mesh.cyl(...a),R=(...a)=>mesh.rod(...a);
 const has=id=>h.built.includes(id),use=(id,lo,hi,draw,offset=[0,0,0])=>{mesh.id=codes[id];hits.push({id,lo:add(lo,offset),hi:add(hi,offset)});const head=mesh.v.length;draw();for(let j=head;j<mesh.v.length;j+=13)for(let k=0;k<3;k++)mesh.v[j+k]+=offset[k];mesh.id=0};
 function page(i,x,y,z,w,d,col='e2d8bf'){const a=.0,b=.999,top=1-i/10-.004,bot=1-(i+1)/10+.004;mesh.quad([[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]],col,6,[[a,bot],[b,bot],[b,top],[a,top]])}
 function tag(i,x,y,z,w,hh,col='e1d3b3'){const a=.0,b=.999,top=1-i/10-.004,bot=1-(i+1)/10+.004;mesh.quad([[x-w/2,y-hh/2,z],[x+w/2,y-hh/2,z],[x+w/2,y+hh/2,z],[x-w/2,y+hh/2,z]],col,6,[[a,bot],[b,bot],[b,top],[a,top]])}
 // Real leaf silhouettes instead of green blocks; shallow fold catches the window key light.
 function plant(x,y,z,tall=.65){
  C(x,y+.13,z,.15,.209,.25,'a09377',16,28);
  C(x,y+.242,z,.211,.208,.027,'b5a78d',16,28);C(x,y+.257,z,.175,.175,.008,'403a2f',0,24);
  for(let j=0;j<17;j++){
   const a=j*2.39996,l=.11+(j%5)*.031,Y=y+tall*(.54+(j%7)*.080),X=x+Math.cos(a)*l,Z=z+Math.sin(a)*l;
   R([x,y+.255,z],[X,Y,Z],.0075,'52664a');
   const ds=.144+(j%4)*.029,side=.053+(j%3)*.012,cx=Math.cos(a),cz=Math.sin(a);
   const root=[X,Y,Z],mid=[X+cx*ds*.52,Y+.036,Z+cz*ds*.52],tip=[X+cx*ds,Y-.027,Z+cz*ds];
   const L=[mid[0]-cz*side,mid[1]-.022,mid[2]+cx*side],U=[mid[0]+cz*side,mid[1]-.022,mid[2]-cx*side];
   const shade=j%3===0?'566d4d':'405d42',deep=j%3===0?'3e5840':'344d38';
   
   const apex=[tip[0]+.042*cx,tip[1]-.06,tip[2]+.042*cz];
   let pl=root,pr=root,pm=root;
   for(let q=1;q<=6;q++){
    const t=q/6,W=Math.sin(Math.PI*t)**.65*side;
    const p=[root[0]+t*(apex[0]-root[0]),Y+.079*Math.sin(t*3.7)-.05*t,root[2]+t*(apex[2]-root[2])];
    const l=[p[0]-cz*W,p[1]-.33*W,p[2]+cx*W],r=[p[0]+cz*W,p[1]-.34*W,p[2]-cx*W];
    const leaf=(a,b,c,color)=>{
     const n=norm(cross(sub(b,a),sub(c,a)));
     mesh.tri(a,b,c,n,n,n,RGB(color),17);
    };
    if(q>1){leaf(pl,pm,l,shade);leaf(pm,pr,r,deep);}
    if(q<6){leaf(l,pm,p,shade);leaf(pm,r,p,deep);}
    pl=l;pr=r;pm=p;
   }
  }
 }
 function chair(x,z,a=0){
  const cs=Math.cos(a),sn=Math.sin(a), p=(dx,y,dz)=>[x+dx*cs+dz*sn,y,z-dx*sn+dz*cs];
  function c(dx,y,dz,w,h,d,col,r=0,mat=3){const q=p(dx,y,dz);B(...q,w,h,d,col,mat,r,a);}
  c(0,.418,0,.545,.075,.55,'69503d',.024);
  c(0,.50,-.007,.586,.105,.581,'beaa91',.052,2);
  c(0,.475,-.009,.588,.020,.583,'9f876f',.009,2);
  for(const s of [-1,1]){
   R(p(s*.281,.022,.268),p(s*.222,.422,.207),.031,'514031');
   R(p(s*.279,.022,-.276),p(s*.224,.867,-.245),.028,'514031');
  }
  c(0,.798,-.264,.529,.24,.103,'8d7563',.045,2);
  c(0,.938,-.265,.588,.048,.102,'69492f',.018);
  for(const s of [-1,1]){
   c(.258*s,.816,-.264,.04,.233,.123,'674832',.012);
   c(.258*s,.854,-.328,.017,.017,.009,'ac906d',.002,14);
   R(p(s*.248,.237,-.253),p(s*.248,.234,.245),.016,'624531');
  }
  c(0,.799,-.207,.48,.224,.07,'ae9681',.031,2);
 }
 function sleeve(x,z,low,high,r0,r1,color,material=15){
  const segments=material===15?44:material===16||material===20?16:18;
  for(let i=0;i<segments;i++){
   const a=i*Math.PI*2/segments,b=(i+1)*Math.PI*2/segments;
   const pt=(t,y,r)=>[x+Math.cos(t)*r,y,z+Math.sin(t)*r];
   // Correct winding puts the outer surface toward the room.
   mesh.quad([pt(b,low,r0),pt(a,low,r0),pt(a,high,r1),pt(b,high,r1)],color,material);
  }
 }
 function mug(x,y,z){
  sleeve(x,z,y,y+.111,.080,.092,'d8c7aa',16);
  C(x,y+.016,z,.078,.078,.031,'caba9e',16,28);
  C(x,y+.092,z,.085,.085,.005,'514034',16,32);
  sleeve(x,z,y+.084,y+.114,.079,.085,'b6a68e',16);
  for(let i=0;i<26;i++){const a=i*Math.PI*2/26,b=(i+1)*Math.PI*2/26;
   const ring=(tt,r)=>[x+Math.cos(tt)*r,y+.115,z+Math.sin(tt)*r];
   mesh.quad([ring(a,.085),ring(b,.085),ring(b,.092),ring(a,.092)],'e0d0b8',16);}
  let prev=null;for(let i=0;i<=9;i++){const q=-Math.PI*.5+Math.PI*i/9,w=[x+.075+.052*Math.cos(q),y+.060+.039*Math.sin(q),z];
   if(prev)R(prev,w,.010,'d1c0a4');prev=w;}
 }
 // Full-height curtains anchored to the window surround. Smooth folds are geometry,
 // not a flat decal, so the edge changes naturally as the player walks past.
 function drape(side){
  const nx=48,ny=17,z0=-4.63;
  function sample(u,v){
   const gather=Math.exp(-Math.pow((v-.46)*8.6,2));
   const w=.70+.10*Math.sin(v*Math.PI)-gather*.228;
   const x=side*(3.81-w*u);
   const a=u*5*Math.PI*2+.60*Math.sin(v*3.2+u*.69);
   const z=z0+.051*Math.sin(a)+.018*Math.sin(a*2.0)+.050*gather*u;
   const y=3.58-v*3.41+Math.pow(v,13)*.025*Math.cos(a);
   return [x,y,z];
  }
  function info(u,v){
   const p=sample(u,v),du=sub(sample(u+.002,v),sample(u-.002,v)),dv=sub(sample(u,v+.002),sample(u,v-.002));
   let n=norm(cross(du,dv));if(n[2]<0)n=mul(n,-1);
   return {p,n,uv:[u,v]};
  }
  const color=RGB('bdaf97');
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
   const a=info(i/nx,j/ny),b=info((i+1)/nx,j/ny),c=info((i+1)/nx,(j+1)/ny),d=info(i/nx,(j+1)/ny);
   const face=(p,q,r)=>mesh.tri(p.p,q.p,r.p,p.n,q.n,r.n,color,18,[p.uv,q.uv,r.uv]);
   face(a,b,c);face(a,c,d);
  }
  for(let i=0;i<8;i++){
   const x=3.78-i*.077;
   const y=2.01-.043*Math.sin(i/7*Math.PI);
   const xx=3.78-(i+1)*.077,yy=2.01-.043*Math.sin((i+1)/7*Math.PI);
   R([side*x,y,-4.516],[side*xx,yy,-4.516],.016,'795f45');
  }
  B(side*3.61,3.62,-4.63,.74,.045,.12,'554738',14,.012);
 }
 // Tailored cushions with rounded hems, a compressed waist, and curved faces.
 function cushion(x,y,z,w,h,d,shade,lean=0,turn=0,plump=.27){
  const power=(x,k)=>Math.sign(x)*Math.abs(x)**k;
  const surface=(u,v)=>{
   const a=u*Math.PI*2,b=(v-.5)*Math.PI;
   const rad=power(Math.cos(b),plump)*(1-.009*Math.exp(-((v-.5)**2)*290));
   const X=rad*power(Math.cos(a),plump)*w*.5,Y=power(Math.sin(b),plump)*h*.5,Z=rad*power(Math.sin(a),plump)*d*.5;
   const dx=X*Math.cos(lean)-Y*Math.sin(lean),dy=X*Math.sin(lean)+Y*Math.cos(lean);
   return [x+dx*Math.cos(turn)+Z*Math.sin(turn),y+dy,z+Z*Math.cos(turn)-dx*Math.sin(turn)];
  };
  const points=[];
  for(let i=0;i<=16;i++)for(let j=0;j<=10;j++){
   const u=i/16,v=j/10;
   const a=sub(surface(u+.012,v),surface(u-.012,v)),b=sub(surface(u,Math.min(1,v+.012)),surface(u,Math.max(0,v-.012)));
   const p=surface(u,v),n=j===0?[0,-1,0]:j===10?[0,1,0]:norm(cross(b,a));
   points.push([p,n]);
   const color=RGB(shade).map(c=>c*(j===5?.98:j<4?.96:1));
   const tri=(a,b,c)=>mesh.tri(points[a][0],points[b][0],points[c][0],points[a][1],points[b][1],points[c][1],color,2);
   if(i&&j){const k=points.length-1;tri(k-12,k-11,k-1);tri(k-1,k-11,k)}
  }
 }
 function throwOnArm(){
  const path=[[ -2.12,.52],[-2.03,.512],[-1.8,.507],[-1.55,.505],[-1.39,.498],[-1.307,.468],[-1.296,.407],[-1.288,.306],[-1.279,.23],[-1.286,.15]];
  const sheet=(u,j)=>{
   const [x,y]=path[j],a=u*27+Math.sin(j*.5)*.52,f=.013*Math.sin(a)+.006*Math.sin(2.1*a)+.01*Math.sin(j*.9+u*6);
   return [x+f*(j>=5?1:0),y+f*(j<6?1:.43),2.09+u*.54+.043*Math.sin(j*.42+u)];
  };
  for(let j=0;j<path.length-1;j++)for(let i=0;i<24;i++){
   const p=sheet(i/24,j),q=sheet((i+1)/24,j),r=sheet((i+1)/24,j+1),t=sheet(i/24,j+1);
   mesh.quad([p,q,r,t],i===2||i===21||j===7?'cd9665':'a44c35',19);
  }
  for(let i=1;i<24;i++){const p=sheet(i/24,9);R(p,[p[0]+.007,p[1]-.044-Math.sin(i*2)*.01,p[2]+.005*Math.cos(i)],.003,'cf9c75')}
 }
 function casebox(x,y,z,w,h,d,col='green'){B(x,y+h*.5,z,w,h,d,col,0,.047);B(x,y+h*.81,z,w*1.025,.05,d*1.02,'steel',0,.013);
  for(const a of [-.29,.29])B(x+w*a,y+h*.66,z+d/2+.01,.083,.14,.025,'gold',0,.012);
  B(x,y+h*.47,z+d/2+.017,w*.27,.045,.033,'ink',0,.015)}
 function bottle(x,y,z,alt=false){
  C(x,y+.022,z,.065,.071,.044,'9ca9a0',16,18);
  C(x,y+.127,z,.064,.065,.205,alt?'7698a2':'8aa6a9',16,16);
  sleeve(x,z,y+.034,y+.267,.071,.073,alt?'bbcdd0':'c8d6d2',20);
  sleeve(x,z,y+.267,y+.318,.073,.038,'c3d4d2',20);
  sleeve(x,z,y+.317,y+.353,.038,.033,'c2d7d3',20);
  for(const yy of [.065,.089,.213,.239])sleeve(x,z,y+yy,y+yy+.008,.073,.074,'b4c4be',16);
  sleeve(x,z,y+.103,y+.197,.074,.074,alt?'6d8280':'7e999c',0);
  sleeve(x,z,y+.180,y+.193,.075,.075,'bfb7a4',0);
  C(x,y+.36,z,.041,.039,.046,alt?'6c7771':'426276',0,20);
 }
 function can(x,y,z,alt=false){
  const paint=alt?'795d36':'915138';
  C(x,y+.077,z,.063,.064,.141,paint,16,22);
  C(x,y+.006,z,.065,.065,.012,'a7a197',14,14);
  C(x,y+.150,z,.066,.066,.013,'b6afa0',14,16);
  C(x,y+.158,z,.052,.052,.008,'8c857b',14,16);
  B(x+.008,y+.165,z+.011,.030,.004,.012,'b5ab9a',14,.002);
  sleeve(x,z,y+.055,y+.087,.065,.065,alt?'cbb482':'c6a181',0);
 }
 // Architectural shell: continuous floor and ceilings, side joinery and deep window reveals.
 B(0,-.16,.73,8.3,.31,12.1,'wal',1);B(0,4.10,.73,8.05,.14,12,'a8a6a0');B(-4.05,2.05,.55,.16,4.11,12,'wall');B(4.05,2.05,.55,.16,4.11,12,'wall');
 B(0,3.92,-4.87,8.12,.32,.74,'wall');B(0,.085,-4.74,8.1,.17,.52,'bran',3);
 B(-3.97,.13,1,.10,.22,11.5,'bran',3);B(3.97,.13,1,.10,.22,11.5,'bran',3);
 B(-3.67,3.94,-.3,.045,.026,9.8,'sand',12);B(3.76,3.94,-.3,.044,.025,9.8,'sand',12);
 for(const x of [-1.78,1.82])for(const z of [-3.09,.08,3.9]){C(x,4.014,z,.093,.096,.054,'steel');C(x,3.982,z,.067,.067,.009,'cream',8,12);}
 B(0,3.985,-3.98,7.8,.12,.42,'wall',2);B(0,3.917,-3.78,7.8,.016,.035,'gold',12);
 mesh.quad([[-22,-10.4,-27],[22,-10.4,-27],[22,18.95,-27],[-22,18.95,-27]],'ffffff',5,[[0,0],[1,0],[1,1],[0,1]]);
 for(const x of [-3.86,-2.32,-.77,.78,2.32,3.86])B(x,1.995,-4.85,.092,3.67,.16,'ink',0,.012);
 B(0,.72,-4.85,7.74,.062,.15,'303b42',14,.009);
 drape(-1);drape(1);
 for(const x of [-3.86,-2.32,-.77,.78,2.32,3.86])B(x+.044,2,-4.758,.014,3.62,.023,'424748',14,.004);
 B(0,.202,-4.71,7.82,.044,.25,'aea18e',3,.012);
 for(let q=0;q<19;q++){const x=-3.85+q*.423;B(x,.161+Math.sin(q*1.7)*.020,-5.03,.47,.048+((q*7)%4)*.016,.16,q%3===0?'bdceda':'d9e4ec',0,.021);}B(0,3.81,-4.85,8.1,.11,.26,'ink',0,.01);
 rain.quad([[-3.88,.16,-4.93],[3.88,.16,-4.93],[3.88,3.82,-4.93],[-3.88,3.82,-4.93]],'ffffff',7);
 if(!has('window')){
  for(let i=0;i<32;i++){
   const seed=(i+.5)/32, phase=i*2.39996, rad=.034+.151*((i*17)%31)/31,x=2.70+rad*Math.cos(phase),y=1.46+rad*Math.sin(phase);
   draft.id=seed;draft.quad([[x-.0001,y-.0001,-4.91],[x+.0001,y-.0001,-4.91],[x+.0001,y+.0001,-4.91],[x-.0001,y+.0001,-4.91]],'ffffff',12,[[0,0],[1,0],[1,1],[0,1]]);
  }
  for(let i=0;i<8;i++){const x=2.54+i*.065,y=.223+.004*Math.sin(i);B(x,y,-4.62,.064,.012,.062,'c4d5df',0,.004,i*.7);}
 }
 // A real window signal lamp gives Xiao Man a light to see from the street.
 // Its diffuser and the backup station use the same circuit, not a HUD splash.
 {
  const x=1.49,z=-4.53;
  B(x,.263,z,.45,.08,.31,'bran',3,.017);
  C(x,.317,z,.113,.101,.049,'ink',0,23);
  C(x,.433,z,.077,.077,.191,'e3d1a7',4,24);
  C(x,.544,z,.098,.069,.039,'ink',14,24);
  for(const m of [0,1,2,3]){const a=(m+.25)*Math.PI*.5;R([x+.084*Math.cos(a),.333,z+.084*Math.sin(a)],[x+.077*Math.cos(a),.53,z+.077*Math.sin(a)],.007,'ink');}
  for(let i=0;i<7;i++){
   const a=Math.PI*i/7,b=Math.PI*(i+1)/7;
   R([x+.061*Math.cos(a),.559+.063*Math.sin(a),z],[x+.061*Math.cos(b),.559+.063*Math.sin(b),z],.006,'steel');
  }
 }
 // Shelves with books, small framed pieces and spotlit recesses.
 B(-3.66,1.56,-1.9,.58,3.10,2.05,'bran',3,.04);
 for(const y of [.29,.94,1.59,2.24,2.89]){B(-3.29,y,-1.9,.61,.055,2.05,'wal',3,.012);B(-2.987,y+.007,-1.9,.012,.009,2,'96734e',14);
  for(let j=0;j<11;j++){
   const hh=.18+((j*11+Math.round(y*22))%5)*.039,zz=-2.83+j*.094;
   const c=['784437','59635e','384e56','b59a72','774435','816948','3e5054'][(j+Math.round(y*6))%7];
   B(-3.29,y+hh/2+.032,zz,.245,hh,.081,c,2,.006);
   for(const t of [.185,.83])B(-3.166,y+t*hh+.032,zz,.005,.007,.074,'b39668',14);
   B(-3.166,y+.034+.56*hh,zz,.006,.049,.034,j%3?'c1b08e':'635743',2);
  }
  if(y>1.1&&y<2.7){
   for(let j=0;j<3;j++)B(-3.26,y+.065+j*.061,-1.49,.264,.056,.341,['6b503d','475959','a58763'][j],2,.005);
   B(-3.286,y+.23,-1.087,.066,.374,.302,'5e4332',3,.008);
   B(-3.247,y+.23,-1.087,.018,.328,.258,'baac94',2);
   B(-3.235,y+.23,-1.087,.012,.275,.209,'496067',2);
  }
 } plant(-3.20,.98,-1.19,.55);
 // Linen sofa, rug and solid oak dispatch coffee table.
 B(-.36,.015,1.49,3.78,.024,3.17,'sand',2,.012);
 B(-.36,.029,1.49,3.57,.014,2.97,'998269',2,.006);
 // Seat and back heights are measured above the rug. The cushions sit on
 // a raised timber frame, with clear air under the apron.
 for(const x of [-2.21,-1.46])for(const z of [.52,2.77])B(x,.086,z,.076,.108,.076,'44342c',3,.009);
 B(-1.86,.155,1.65,.91,.064,2.39,'523a2a',3,.012);
 B(-1.86,.242,1.65,.96,.174,2.40,'a89177',2,.057);
 B(-2.259,.531,1.65,.19,.682,2.45,'a58c73',2,.064);
 for(const z of [.90,1.65,2.40]){
  cushion(-1.79,.398,z,.934,.173,.762,'d1b997',0,0,.245);
  cushion(-2.111,.652,z,.27,.572,.775,'c5ae91',.16,0,.32);
  B(-1.383,.298,z,.006,.009,.741,'76614d',2);
 }
 for(const z of [.413,2.89]){
  B(-1.85,.411,z,1.02,.533,.222,'b59d81',2,.07);
  cushion(-1.85,.647,z,1.04,.115,.23,'c2ab8d');
 }
 cushion(-1.882,.654,.767,.23,.445,.443,'537071',.32,-.32,.49);
 cushion(-1.855,.626,1.189,.23,.376,.408,'c78858',.29,.21,.57);
 cushion(-1.947,.659,2.362,.24,.43,.448,'677971',.28,.02,.41);
 throwOnArm();
 C(-2.70,.037,1.9,.212,.212,.064,'ink');R([-2.7,.07,1.9],[-2.7,1.61,1.9],.016,'gold');R([-2.70,1.61,1.90],[-2.42,1.69,1.90],.018,'gold');
 sleeve(-2.42,1.9,1.45,1.747,.249,.173,'dfb37f');C(-2.42,1.452,1.9,.233,.234,.012,'ffe3b4',8);
 // Oak table, inset drawer and brass pull.
 B(.056,.412,1.84,1.346,.073,.93,'906543',3,.021);
 B(.056,.371,1.84,1.265,.028,.86,'58331e',3,.005);
 for(const dx of [-.49,.60])for(const z of [1.5,2.18])B(dx,.207,z,.075,.341,.073,'63442e',3,.008);
 B(.056,.15,1.84,1.14,.038,.742,'725039',3,.006);
 B(.056,.307,1.84,1.16,.116,.77,'553924',3,.006);
 B(.056,.304,2.231,1.01,.092,.019,'896143',3,.006);
 for(const x of [-.022,.139])B(x,.306,2.256,.012,.01,.04,'ac8956',14);
 B(.058,.306,2.277,.172,.015,.014,'c8a368',14,.004);
 B(-.16,.188,2.025,.4,.038,.26,'4c6963',2,.005,-.08);
 B(-.16,.216,2.025,.387,.017,.25,'d7c7a1',0,.002,-.08);
 use('desk',[-.46,.427,1.60],[.31,.59,2.28],()=>{
   B(-.073,.464,1.991,.652,.026,.481,'51392a',3,.012);B(-.073,.481,1.991,.621,.01,.461,'e1d3b3',2,.004);page(0,-.073,.488,1.991,.599,.422);
   B(-.073,.501,1.774,.166,.021,.052,'steel',14,.007);
   B(-.073,.513,1.766,.106,.013,.031,'a89b7c',14,.004);
   R([.254,.459,1.89],[.31,.459,2.113],.008,'343b3d');R([.305,.459,2.09],[.31,.459,2.113],.009,'c49d63');
 });
 use('notes',[.32,.445,1.48],[.7,.56,1.84],()=>{B(.51,.474,1.657,.305,.048,.241,'395650',2,.009);page(7,.51,.50,1.657,.287,.226,'788878')});
 B(.458,.452,2.17,.254,.006,.14,'d5bd94',2,.002);page(8,.458,.457,2.17,.247,.137,'ccaf87');
 C(.49,.454,1.965,.084,.084,.009,'68472e',3,26);

 const cupAt=mesh.v.length;mug(.49,.461,1.965);
 for(let j=cupAt;j<mesh.v.length;j+=13){mesh.v[j]=.49+(mesh.v[j]-.49)*.584;mesh.v[j+2]=1.965+(mesh.v[j+2]-1.965)*.584;mesh.v[j+1]=.461+(mesh.v[j+1]-.461)*.84;}
 const potAt=mesh.v.length;plant(-.382,.451,1.564,.59);
 for(let j=potAt;j<mesh.v.length;j+=13)for(let k=0;k<3;k++){let base=[-.382,.451,1.564][k];mesh.v[j+k]=base+(mesh.v[j+k]-base)*.51;}
 // Dining room with pendant, and the battery on a ribbed utility bench.
 const diningAt=mesh.v.length;
 B(.08,.822,-2.24,2.23,.08,1.05,'684c3a',3,.032);
 B(.08,.865,-2.24,2.35,.073,1.14,'987453',3,.033);
 B(.08,.909,-2.24,.51,.014,1.152,'486c70',2,.005);
 B(.08,.806,-1.657,.51,.219,.017,'3f5c62',2,.004);
 for(const xx of [-.128,.288]){
  B(xx,.92,-2.24,.012,.003,1.146,'c1ae82',2);
  B(xx,.808,-1.645,.012,.207,.006,'c1ae82',2);
 }
 for(let j=0;j<22;j++)R([-.165+.023*j,.70,-1.65],[-.165+.023*j,.652-.011*Math.sin(1.76*j),-1.648],.004,'9c865f');
 for(const zz of [-1.72,-2.755])B(.08,.903,zz,.51,.009,.012,'b0997c',2,.003);
 for(const [xx,zz] of [[-.70,-1.97],[.83,-2.52]]){
  C(xx,.91,zz,.123,.139,.010,'7c776b',16,28);C(xx,.922,zz,.125,.126,.015,'beb7a7',16,28);
  C(xx,.932,zz,.093,.096,.008,'a7a190',16,26);
  B(xx+.165,.910,zz,.016,.009,.179,'726c62',14,.004);
 }
 for(const x of [-.86,.99])for(const z of [-2.63,-1.84])B(x,.42,z,.087,.83,.088,'bran',3,.016);
 chair(-.55,-1.50);chair(.68,-1.49);chair(-.53,-3.,Math.PI);chair(.67,-3.01,Math.PI);
 C(.05,.952,-2.23,.134,.203,.079,'577476',16,26);
 C(.05,.995,-2.23,.206,.207,.009,'b9a079',14,26);
 for(let i=0;i<5;i++){
  const x=.05+.088*Math.cos(i*2.4),z=-2.23+.078*Math.sin(i*2.4),y=i===4?1.092:1.025;
  for(let j=0;j<5;j++)C(x,y+(j-2)*.023,z,.060*Math.sin(.015+j*Math.PI/5),.060*Math.sin(.015+(j+1)*Math.PI/5),.023,i%2?'b95e33':'c78942',16,12);
  R([x,y+.056,z],[x+.009,y+.078,z],.004,'4b4e2a');
 }
 // Tea thermos on the folded runner.
 C(.556,1.093,-2.31,.079,.076,.367,'365553',16,24);
 for(const yy of [.932,1.221])C(.556,yy,-2.31,.081,.081,.025,'b7a07c',14,24);
 C(.556,1.289,-2.31,.077,.073,.073,'ada28c',14,24);
 R([.62,1.237,-2.31],[.69,1.227,-2.31],.014,'565247');
 R([.69,1.227,-2.31],[.69,1.07,-2.31],.014,'565247');
 R([.69,1.07,-2.31],[.62,1.07,-2.31],.014,'565247');
 // Keep the table top about 78 cm, with the chairs and tableware in its coordinate space.
 for(let i=diningAt;i<mesh.v.length;i+=13){
  mesh.v[i+1]*=.86;
  const n=norm([mesh.v[i+3],mesh.v[i+4]/.86,mesh.v[i+5]]);
  for(let j=0;j<3;j++)mesh.v[i+3+j]=n[j];
 }
 C(.10,4.007,-2.46,.128,.111,.055,'ink',14,30);
 R([.1,4.0,-2.46],[.1,2.98,-2.46],.014,'ink');
 C(.10,2.984,-2.46,.058,.065,.135,'ad8952',14,26);
 // Spun enamel pendant with a rolled brass lip and a frosted diffuser.
 const bell=[[2.54,.352],[2.59,.343],[2.64,.322],[2.72,.305],[2.84,.235],[2.915,.15],[2.94,.057]];
 for(let i=1;i<bell.length;i++)sleeve(.10,-2.46,bell[i-1][0],bell[i][0],bell[i-1][1],bell[i][1],'466568',14);
 sleeve(.10,-2.46,2.517,2.549,.358,.353,'b9945c',14);
 C(.10,2.516,-2.46,.342,.35,.014,'dfc196',8,40);
 C(.10,2.497,-2.46,.24,.285,.031,'e5cda9',8,40);
 C(.10,2.983,-2.46,.07,.07,.026,'453328',14,24);
 R([.354,2.52,-2.41],[.354,2.241,-2.41],.004,'8e714c');
 C(.354,2.226,-2.41,.019,.012,.049,'b18a50',14,12);
 B(2.72,.53,.28,1.53,1.06,.82,'bran',3,.035);B(2.72,1.06,.28,1.61,.09,.92,'sand',3,.029);plant(3.20,1.1,.05,.64);
 use('power',[.77,0,-.63],[2.04,.68,.54],()=>{
   const yes=has('power');casebox(1.41,0,-.16,.91,.46,.51,yes?'green':'steel');
   B(1.39,.312,.108,.48,.232,.029,'ink',0,.025);
   for(let i=0;i<4;i++)B(1.22+i*.052,.367,.126,.037,.040,.011,yes||h.component?'b2c77b':'625b46',yes?9:0,.004);
   B(1.51,.246,.123,.081,.050,.021,'gold',14,.012);B(1.52,.201,.124,.13,.029,.017,'steel');
   B(1.39,.507,-.16,.28,.064,.11,'ink',0,.022);for(const x of [1.22,1.55])B(x,.479,-.16,.063,.082,.094,'ink',0,.017);
   C(1.10,.050,.19,.145,.145,.10,'ink');C(1.1,.234,.19,.11,.106,.23,'d2b693',4);
   C(1.10,.369,.19,.145,.102,.06,'ink');C(1.1,.412,.19,.074,.074,.045,'steel');
   for(const x of [1.012,1.188])R([x,.09,.26],[x,.36,.26],.012,'ink');
   C(1.10,.105,.19,.137,.137,.021,'gold',0,24);C(1.10,.344,.19,.126,.126,.02,'gold',0,24);
   R([1.03,.412,.19],[1.03,.466,.19],.014,'steel');R([1.03,.466,.19],[1.17,.466,.19],.014,'steel');R([1.17,.466,.19],[1.17,.412,.19],.014,'steel');
   for(const xx of [1.56,1.63,1.70])B(xx,.32,.129,.026,.076,.015,'steel',0,.004);
   if(yes){R([1.53,.20,.147],[1.50,.011,.23],.018,'ink');R([1.50,.011,.23],[1.13,.018,.26],.018,'ink')}
   tag(1,1.40,.16,.113,.33,.069,'785b40');
 },[.23,0,.60]);
 use('food',[-1.11,0,2.87],[-.22,.6,3.55],()=>{
  const done=has('food');
  if(!done){
   casebox(-.65,.011,3.21,.736,.33,.49,'475757');
   B(-.65,.343,3.21,.66,.015,.422,'384849',0,.007);
   for(const d of [-1,1]){B(-.65+d*.279,.353,3.21,.036,.025,.463,'8b7757',2,.006);B(-.65+d*.116,.377,3.204,.026,.058,.04,'997e58',14,.004)}
   B(-.65,.411,3.204,.257,.029,.04,'362f26',0,.009);
   page(3,-.65,.354,3.125,.228,.115,'927f5b');
  }
  else{
   // The finished reserve is an open physical crate; the visible quantities match the register.
   B(-.65,.048,3.21,.95,.092,.64,'788171',0,.029);
   B(-.65,.224,3.49,.95,.34,.079,'4d5b4e',0,.016);
   B(-.65,.267,2.93,.95,.43,.055,'59675d',0,.013,-.03);
   for(const x of [-1.11,-.19])B(x,.226,3.23,.062,.35,.60,'465747',0,.016);
   B(-.77,.194,3.38,.53,.214,.17,'8b8d73',2,.030);
   B(-.76,.205,3.47,.088,.032,.010,'e0d8bc',0,.004);
   B(-.76,.205,3.474,.022,.085,.010,'e0d8bc',0,.004);
   for(let row=0;row<2;row++)for(let i=0;i<4;i++)can(-.98+i*.18,.327,3.14+row*.178,(i+row)%3===1);
   for(const x of [-1.07,-.23]){R([x,.405,2.91],[x,.453,3.11],.016,'8d876e');C(x,.413,3.505,.028,.028,.017,'9f967d',14,12);}
  }
  tag(3,-.65,done?.29:.17,done?3.549:3.464,.47,.102,'917b50');
 },[.15,0,-.14]);
 use('water',[-2.97,0,-2.99],[-1.95,1.06,-1.64],()=>{
  if(!has('water')){casebox(-2.43,0,-2.41,.89,.31,.68,'sand');tag(2,-2.43,.25,-2.055,.46,.092,'7c7771');return;}
  for(const x of [-2.86,-2.00])for(const z of [-2.73,-2.12])B(x,.497,z,.042,.94,.038,'73776d',14,.008);
  for(const y of [.083,.539]){
   B(-2.43,y,-2.415,.91,.055,.647,'77634d',3,.018);
   B(-2.43,y+.055,-2.08,.89,.067,.042,'69776e',14,.008);
   for(let j=0;j<2;j++)for(let i=0;i<3;i++)bottle(-2.70+i*.271,y+.033,-2.54+j*.248,(i===2)!==!!j);
  }
  tag(2,-2.43,.53,-2.052,.47,.076,'657268');
 });
 use('window',[1.61,.44,-4.9],[3.86,2.8,-4.56],()=>{
  B(2.82,.76,-4.68,1.52,.16,.17,'steel',0,.030);
  if(has('window')){
   B(2.82,1.27,-4.73,1.52,1.49,.075,'4b4e47',21,.018);
   for(let j=0;j<7;j++){
    const y=.64+j*.211;
    B(2.82,y,-4.66,1.5,.188,.096,j%2?'steel':'66736d',21,.017);
    B(2.82,y+.094,-4.597,1.47,.024,.016,'8f9d94',22,.006);
   }
   for(const x of [2.08,3.55]){
    B(x,1.264,-4.61,.07,1.49,.13,'ink',21,.012);
    for(const y of [.73,1.82]){B(x,y,-4.532,.086,.066,.032,'8a8170',22,.006);C(x,y+.039,-4.507,.019,.019,.032,'d3b578',22,14);}
   }
  }
  tag(4,2.82,.765,-4.586,.74,.095,'665c47');
 });
 // Everyday affordances instead of screen buttons.
 use('switch',[2.12,1.04,.37],[2.60,1.61,.67],()=>{
   B(2.35,1.30,.51,.32,.40,.12,'steel',0,.026); B(2.35,1.34,.584,.175,.14,.028,'ink',0,.018);B(2.35,1.352,.604,.065,.096,.024,'cream',0,.010);
   tag(5,2.35,1.17,.58,.24,.078,'786b52');
 });
 use('radio',[2.75,1.07,.15],[3.18,1.56,.6],()=>{
   B(2.92,1.219,.36,.353,.25,.25,'steel',0,.033);B(2.86,1.23,.497,.151,.107,.021,'ink',0,.018);C(3.033,1.261,.493,.036,.036,.074,'gold',0,12);
   R([3.03,1.334,.29],[3.12,1.55,.28],.013,'steel');
   tag(6,2.92,1.146,.498,.278,.066,'776b53');
 });
 // Lower the ceiling, track and pendant together, keeping the sill,
 // working surfaces, window repair and touchable objects at world height.
 for(const part of [mesh,rain])for(let i=0;i<part.v.length;i+=13){
  if(part.v[i+11]===5)continue;
  const y=part.v[i+1];if(y>2.28)part.v[i+1]=2.28+(y-2.28)*.557;
 }
 return {mesh,rain,draft,hits,draftOpen:!has('window')};
 }
 // The atlas cell is 512×100 but the model's paper is .68×.48.
 // Draw in a 340×240 paper coordinate system so the ink keeps correct proportions.
 function supplySheet(dc,data){
  dc.save();dc.scale(512/340,100/240);
  dc.fillStyle='#efe1bf';dc.fillRect(0,0,340,240);
  dc.strokeStyle='#927957';dc.lineWidth=1.3;dc.strokeRect(12,10,316,220);
  dc.textBaseline='middle';
  const font='"PingFang SC","Noto Sans CJK SC","Microsoft YaHei",sans-serif';
  dc.fillStyle='#352d24';dc.font='700 26px '+font;dc.fillText('物资清单',31,38);
  dc.font='600 16px '+font;dc.fillStyle='#78654c';dc.textAlign='right';dc.fillText(data?.level?'第 '+data.level+' 关':'补给登记',309,38);dc.textAlign='left';
  dc.strokeStyle='#9a8060';dc.beginPath();dc.moveTo(29,58);dc.lineTo(310,58);dc.stroke();
  dc.fillStyle='#352d24';dc.font='700 34px '+font;dc.fillText(data?.title||'补给记录',31,88,276);
  const rows=data?.rows||[];
  if(!rows.length){dc.fillStyle='#685642';dc.font='600 21px '+font;dc.fillText(data?.note||'正在查看订单',31,137,270);}
  const compact=rows.length>2;
  for(const [i,{name,qty,have}] of rows.entries()){
   const y=128+i*(compact?30:43),done=have>=qty;
   dc.strokeStyle=done?'#50654b':'#7d664b';dc.lineWidth=1.5;dc.strokeRect(33,y-9,18,18);
   if(done){dc.strokeStyle='#3b5941';dc.lineWidth=3;dc.beginPath();dc.moveTo(35,y);dc.lineTo(40,y+5);dc.lineTo(49,y-6);dc.stroke();}
   dc.fillStyle='#40352b';dc.font='600 '+(compact?20:25)+'px '+font;dc.fillText(name,61,y,183);
   dc.fillStyle=done?'#36523c':'#674c33';dc.textAlign='right';dc.font='700 '+(compact?20:24)+'px '+font;dc.fillText(have+' / '+qty,305,y,70);dc.textAlign='left';
   dc.fillStyle='#c0a988';dc.fillRect(32,y+(compact?13:17),274,1);
  }
  if(rows.length<=2&&rows.length){dc.fillStyle='#78654c';dc.font='600 15px '+font;dc.fillText('左侧打勾表示物资已经备齐',32,210,271);}
  dc.restore();
 }
 const rendererCache=new WeakMap();
 let audioStormSerial=0;
 function canvasAvailable(canvas){const core=rendererCache.get(canvas);return !core||core.backend.contextAlive();}
 function release(canvas){const core=rendererCache.get(canvas);if(!core)return;rendererCache.delete(canvas);core.backend.dispose();}
 function start(canvas,{house,mains,activate,onStation,markers,onLost}){
  let core=rendererCache.get(canvas);
  const reused=!!core;
  if(!core){core={backend:RoomLighting.create(canvas,vert,frag,Mesh),signature:null,hits:[],uses:0};rendererCache.set(canvas,core);}
  const backend=core.backend,inputs=new AbortController();
  const listen=(event,fn,options={})=>canvas.addEventListener(event,fn,{...options,signal:inputs.signal});
  canvas.dataset.renderSession=String(++core.uses);
  canvas.dataset.renderReuse=reused?'reused':'new';
  canvas.dataset.renderer='three';
  let frame=0,live=true,focus='',objective='',hits=[],theta=0,pitch=0,zoom=0,tx=0,ty=0,tz=0,eye,zaxis,aspect=720/1560,click=null,mainGlow=mains()?1:0,lampGlow=house.built.includes('power')?1:0,comparison=null,replyAt=null;
  let station='hall',pose={...Walk.stations.hall},trip=null,storm0=performance.now(),vf=56,fovBase=56;
  let strikeAt=storm0+6800,lastStrike=-Infinity,strikeSerial=-1,localAudioStrike=-1;
  function go(to){if(station===to||trip||!Walk.stations[to])return false;
   const route=Walk.route(station,to);if(!route.length)return false;
   onStation?.(to,true);
   // Start with the live camera angle, so pressing a waypoint doesn't snap the view.
   if(!motion()){pose={...Walk.stations[to]};station=to;theta=tx=0;pitch=ty=0;onStation?.(to,false);return true;}
   let start=pose.p,time=0;const segs=route.map(id=>{const p=Walk.stations[id].p,ms=clamp(Math.hypot(...sub(p,start))*225,180,610);const seg={id,start,end:p,lo:time,hi:time+ms};start=p;time+=ms;return seg});
   const initial=zaxis&&eye?add(eye,mul(zaxis.z,-4.5)):pose.look;
   trip={to,t:performance.now(),time,segs,fromLook:initial,toLook:Walk.stations[to].look};theta=tx=0;pitch=ty=0;return true;
  }
  function reply(){if(replyAt===null)replyAt=performance.now();}
  function kick(){const now=performance.now();storm0=now-1850;
   if(motion()&&now-lastStrike>4300)strikeAt=now+(trip?Math.max(0,trip.time-(now-trip.t)):0)+720;
  }
  const lerp=(a,b,t)=>add(a,mul(sub(b,a),t));
  const cubic=t=>t*t*(3-2*t);
  function travel(t){if(!trip)return;const e=t-trip.t, u=clamp(e/trip.time,0,1),s=trip.segs.find(q=>e<q.hi)||trip.segs.at(-1);
   const a=clamp((e-s.lo)/(s.hi-s.lo),0,1),pos=lerp(s.start,s.end,a);
   pos[1]+=Math.sin(u*Math.PI)*Math.sin(e*.021)*.021;
   pose={p:pos,look:lerp(trip.fromLook,trip.toLook,cubic(Math.min(1,u*1.14)))};
   if(u===1){if(typeof GameAudio!=='undefined')GameAudio.play('step',{strength:.30});station=trip.to;trip=null;pose={...Walk.stations[station]};onStation?.(station,false);}
  }
  function project(p){const d=sub(p,eye),z=-dot(d,zaxis.z),f=Math.tan(vf*Math.PI/360);if(z<=.12)return null;return [(dot(d,zaxis.x)/(z*f*aspect)*.5+.5)*720,(.5-dot(d,zaxis.y)/(z*f)*.5)*1560,z];}
  const atlas=backend.textCanvas,dc=atlas.getContext('2d');
  let sheetData=null;
  function sheet(data){const key=JSON.stringify(data);sheetData=data;if(core.sheetKey===key)return;core.sheetKey=key;
   dc.save();dc.setTransform(1,0,0,atlas.height/1000,0,0);supplySheet(dc,data);dc.restore();backend.ui.needsUpdate=true;}
  function stamps(){
   dc.setTransform(1,0,0,1,0,0);dc.clearRect(0,0,512,atlas.height);dc.setTransform(1,0,0,atlas.height/1000,0,0);
   // The desk sheet has ink; other props retain their decorative register markings.
   for(let i=0;i<10;i++){
    if(i===0){supplySheet(dc,sheetData);continue;}
    const y=i*100,metal=[1,4,5,6,7].includes(i);
    dc.fillStyle=metal?'#514c43':'#e4d8b8';dc.fillRect(0,y,512,100);
    dc.fillStyle=metal?'#c3a470':'#615c50';dc.globalAlpha=.73;
    if(i===7||i===8){
     for(let j=0;j<3;j++){const h=y+16+j*24;dc.fillRect(42,h,13,11);dc.fillRect(78,h+2,286-j*52,5);}
     dc.strokeStyle=metal?'#a99167':'#8a7553';dc.lineWidth=3;dc.strokeRect(23,y+8,455,82);
    }else{
     dc.fillRect(42,y+43,272,10);dc.fillRect(42,y+62,116,6);
     for(let j=0;j<5;j++)dc.fillRect(333+j*24,y+38,9,31);
    }
    dc.globalAlpha=1;
   }
   backend.ui.needsUpdate=true;
  }
  function refresh(animateWindow=false){
   if(!live)return;
   const signature=house.built.slice().sort().join('/')+':'+house.component;
   if(core.signature!==signature){
    const q=build(house,mains());core.hits=q.hits;stamps();backend.rebuild(q,animateWindow);core.signature=signature;core.sheetKey=sheetData?JSON.stringify(sheetData):null;
   }
   hits=core.hits;
  }
  const quality=RoomQuality.create();
  let previous=0,paused=false,occupants=0,wide=0;const paint=t=>{
   if(!live||!canvas.isConnected)return;frame=requestAnimationFrame(paint);
   if(document.hidden||stage.dataset.cinematic==='prologue'){if(!paused)quality.pause();previous=0;paused=true;return;}
   if(paused){paused=false;strikeAt=Math.max(strikeAt,t+4700);}
   if(previous&&comparison===null)quality.observe(t-previous);
   const tier=String(quality.level());if(canvas.dataset.quality!==tier)canvas.dataset.quality=tier;
   const r=canvas.getBoundingClientRect(),dpr=Math.max(.88,Math.min(devicePixelRatio||1,1.65)*quality.scale()),w=Math.max(1,Math.min(1050,Math.round(r.width*dpr))),h=Math.max(1,Math.min(1650,Math.round(r.height*dpr)));
   aspect=w/h;
   const elapsed=previous?Math.min(125,t-previous):16.7;previous=t;
   travel(t);const smooth=motion()?1-Math.exp(-elapsed/78):1;theta+=(tx-theta)*smooth;pitch+=(ty-pitch)*smooth;zoom+=(tz-zoom)*smooth;const facing=trip?.to||station;fovBase+=((facing==='hall'?56:facing==='window'?64:59)-fovBase)*smooth;// Leave space on both sides of the rug when the cast grows.
   const group=facing==='hall'&&comparison===null&&occupants>1;
   wide+=((group?1:0)-wide)*smooth;
   vf=fovBase+zoom*7+wide*12;
   const stormActive=motion()&&comparison===null;
   if(stormActive&&t>=strikeAt){
    lastStrike=t;strikeSerial++;localAudioStrike=++audioStormSerial;strikeAt=t+[17900,22900,19300,24500][strikeSerial%4];
   }
   const strike=Winter.lightning((t-lastStrike)/1000,Math.max(0,strikeSerial),!stormActive);
   const phaseLight=strike.bolt>.06?'bolt':strike.light>.04?'glow':'distant';
   if(canvas.dataset.lightning!==phaseLight)canvas.dataset.lightning=phaseLight;
   const calm=comparison!==null?0:Winter.gust((t-storm0)/1000,!motion());
   if(typeof GameAudio!=='undefined'&&comparison===null)GameAudio.weather({draft:!house.built.includes('window'),gust:calm,strike,serial:localAudioStrike});
   const phase=!motion()?'still':calm>.50?'gust':'flurries';if(canvas.dataset.snow!==phase)canvas.dataset.snow=phase;
   eye=[pose.p[0],pose.p[1],pose.p[2]];
   const d=sub(pose.look,pose.p),size=Math.hypot(d[0],d[2]),yaw=Math.atan2(d[0],-d[2])+theta+wide*.071;
   const target=[eye[0]+Math.sin(yaw)*size,eye[1]+d[1]+pitch,eye[2]-Math.cos(yaw)*size];zaxis=view(eye,target);
   mainGlow+=(((comparison===null&&mains())?1:0)-mainGlow)*(motion()?1-Math.exp(-elapsed/105):1);lampGlow+=(((comparison===null?house.built.includes('power'):comparison)?1:0)-lampGlow)*(motion()?1-Math.exp(-elapsed/148):1);
   const replyAmount=replyAt===null||comparison!==null?0:motion()?clamp((t-replyAt-170)/1550,0,1):1;
   const replyState=replyAmount>=.84?'lit':replyAt!==null?'waiting':'off';
   if(canvas.dataset.reply!==replyState)canvas.dataset.reply=replyState;
   backend.draw({eye,look:target,vf,width:w,height:h,mains:mainGlow,backup:lampGlow,calm,t,active:stormActive,roam:!layer.childElementCount&&!trip,strike,site:Winter.strikeSites[Math.max(0,strikeSerial)%4],serial:strikeSerial,focus:codes[focus]||0,goal:comparison===null?codes[objective]||0:0,compare:comparison!==null,replyAmount});
   const power=lampGlow>.91?'lit':lampGlow<.09?'off':'changing';
   if(canvas.dataset.backup!==power)canvas.dataset.backup=power;
   if(markers)for(const id of Object.keys(markers)){const e=markers[id],p=project(Walk.anchor[id]);if(!p||p[0]<60||p[0]>660||p[1]<370||p[1]>1280||trip||((station==='window'||station==='view')&&id!=='window')){e.hidden=true;continue;}e.hidden=false;e.style.translate=Math.round(p[0])+'px '+Math.round(p[1])+'px';}
  };
  function residents(people){occupants=people.length;backend.residents?.(people);}
  function ray(e){if(!zaxis)return null;const r=canvas.getBoundingClientRect(),nx=(e.clientX-r.left)/r.width*2-1,ny=1-(e.clientY-r.top)/r.height*2,f=Math.tan(vf*Math.PI/360);return norm(add(add(mul(zaxis.x,nx*f*aspect),mul(zaxis.y,ny*f)),mul(zaxis.z,-1)));}
  function pick(e){const d=ray(e);if(!d)return '';let a='',min=Infinity;for(const hit of [...hits,...(backend.residentHits?.()||[])]){const t=rayHit(eye,d,hit.lo,hit.hi);if(t<min){min=t;a=hit.id}}return a;}
  listen('pointerdown',e=>{if(e.button!==0||click||trip||comparison!==null)return;click={id:e.pointerId,x:e.clientX,y:e.clientY,tx,ty,moved:false};canvas.setPointerCapture(e.pointerId);});
  listen('pointermove',e=>{if(click?.id===e.pointerId){const x=e.clientX-click.x,y=e.clientY-click.y,w=canvas.getBoundingClientRect().width;
    if(Math.hypot(x,y)>7)click.moved=true;if(click.moved){tx=clamp(click.tx-x/w*.97,-.70,.70);ty=clamp(click.ty+y/w*1.13,-1.1,1.2);focus='';canvas.style.cursor='grabbing';}
   }else {focus=pick(e);canvas.style.cursor=focus?'pointer':'grab';}});
  listen('pointerleave',()=>{if(!click)focus=''});
  listen('pointerup',e=>{if(click?.id!==e.pointerId)return;const moved=click.moved||Math.hypot(e.clientX-click.x,e.clientY-click.y)>7;click=null;focus=pick(e);canvas.style.cursor=focus?'pointer':'grab';if(!moved&&focus)activate(focus);});
  for(const kind of ['lostpointercapture','pointercancel'])listen(kind,()=>{click=null;canvas.style.cursor='grab';});
  listen('wheel',e=>{e.preventDefault();if(comparison!==null)return;tz=clamp(tz+e.deltaY*.003,-.73,1);},{passive:false});
  listen('keydown',e=>{
   if(comparison!==null)return;const keys={Enter:'desk',e:'power',w:'water',f:'food',b:'window',t:'switch',s:'radio',i:'notes',g:'snow',h:'hall'};
   if(keys[e.key]){e.preventDefault();activate(keys[e.key]);return}
   if(!e.key.startsWith('Arrow'))return;e.preventDefault();
   if(e.key==='ArrowLeft')tx=clamp(tx-.12,-.70,.70);if(e.key==='ArrowRight')tx=clamp(tx+.12,-.70,.70);
   if(e.key==='ArrowUp')ty=clamp(ty-.11,-.45,.59);if(e.key==='ArrowDown')ty=clamp(ty+.11,-.45,.59);
  });
  function recenter(){theta=tx=0;pitch=ty=0;zoom=tz=0;focus='';}
  function compare(value){comparison=value;if(value!==null){theta=tx=0;pitch=ty=0;zoom=tz=0;focus='';canvas.dataset.comparison=value?'on':'off'}else delete canvas.dataset.comparison;}
  function suspend(){
   if(!live)return;
   live=false;cancelAnimationFrame(frame);inputs.abort();canvas.style.cursor='grab';
  }
  function dispose(){suspend();release(canvas);}
  listen('webglcontextlost',()=>{if(live&&canvas.isConnected){dispose();onLost?.();}},{once:true});
  refresh();frame=requestAnimationFrame(paint);return {refresh,residents,sheet,go,kick,reply,compare,recenter,station:()=>station,walking:()=>!!trip,focus(id){focus=id},objective(id){objective=id},suspend,dispose};

 }
 return {start,rayHit,view,perspective,mat,canvasAvailable,release};
})();
