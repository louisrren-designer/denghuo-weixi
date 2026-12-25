const RoomLighting=(()=>{
 const T=THREE;
 const stride=13;
 const group=(arr,mat)=>{
  const position=[],normal=[],color=[],uv=[],uv1=[],aId=[],aMat=[];
  function push(j){
   const x=arr[j],y=arr[j+1],z=arr[j+2],nx=arr[j+3],ny=arr[j+4],nz=arr[j+5];
   position.push(x,y,z);normal.push(nx,ny,nz);
   const rgb=[arr[j+6],arr[j+7],arr[j+8]].map(_linear);
   color.push(...rgb);
   if(mat===6||mat===18||mat===99){uv.push(arr[j+9],arr[j+10]);}
   else if(Math.abs(ny)>=Math.max(Math.abs(nx),Math.abs(nz)))uv.push(x,z);
   else if(Math.abs(nx)>Math.abs(nz))uv.push(z,y);
   else uv.push(x,y);
   uv1.push((x+4.16)/8.32,(z+5.43)/12.27);aId.push(arr[j+12]);aMat.push(arr[j+11]);
  }
  for(let i=0;i<arr.length;i+=stride*3){
   if(mat!==99&&arr[i+11]!==mat)continue;
   const j=i+stride,k=j+stride;
   if(mat===99){push(i);push(j);push(k);continue;}
   const ax=arr[j]-arr[i],ay=arr[j+1]-arr[i+1],az=arr[j+2]-arr[i+2],bx=arr[k]-arr[i],by=arr[k+1]-arr[i+1],bz=arr[k+2]-arr[i+2];
   const d=(ay*bz-az*by)*(arr[i+3]+arr[j+3]+arr[k+3])+(az*bx-ax*bz)*(arr[i+4]+arr[j+4]+arr[k+4])+(ax*by-ay*bx)*(arr[i+5]+arr[j+5]+arr[k+5]);
   push(i);push(d>=0?j:k);push(d>=0?k:j);
  }
  const g=new T.BufferGeometry();
  for(const [key,v,n] of [['position',position,3],['normal',normal,3],['color',color,3],['uv',uv,2],['uv1',uv1,2],['roomId',aId,1],['roomMat',aMat,1]])g.setAttribute(key,new T.Float32BufferAttribute(v,n));
  if(mat===99){g.setAttribute('rawColor',new T.Float32BufferAttribute(arr.flatMap((q,i)=>i%13===6?[q,arr[i+1],arr[i+2]]:[]),3));}
  if(mat!==99)g.computeBoundingSphere();return g;
 };
 const _linear=x=>x<=0.04045?x/12.92:Math.pow((x+0.055)/1.055,2.4);
 const sat=x=>Math.max(0,Math.min(1,x));
 const hash=(a,b)=>{const h=Math.sin(a*127.1+b*311.7)*43758.5453;return h-Math.floor(h)};
 const smooth=(a,b,t)=>{const v=sat((t-a)/(b-a));return v*v*(3-2*v)};
 function repeatMap(kind){
  const W=256,H=256, a=new Uint8Array(W*H*4), b=new Uint8Array(W*H*4),l=new Float32Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const u=x/W,v=y/H, n=hash(x,y), f=hash(Math.floor(x/4),Math.floor(y/5)),i=y*W+x;
   if(kind==='floor'||kind==='oak'){
    const run=u*(kind==='floor'?5:3.2),plank=Math.floor(run),dist=run-plank;
    const off=hash(plank,22.19),joint=(v+off)%1, grain=u*26+off;
    const curl=Math.sin(v*8+off*6)*.36+Math.sin(v*18+off*3)*.09;
    const arcs=Math.sin(6.283*(grain+curl+.22*Math.sin(grain*1.9)));
    const fine=Math.sin(6.283*(u*60+.20*Math.sin(v*13.9)+off));
    const grout=kind==='floor'?Math.min(smooth(.002,.014,dist),smooth(.002,.014,1-dist),smooth(.002,.012,Math.min(joint,1-joint))):1;
    const boardTone=(hash(plank,6.4)-.5)*.095;
    l[i]=sat(.78+boardTone+arcs*.029+fine*.023+(n-.5)*.033+(f-.5)*.020-(1-grout)*.14);
   }else{
    const warp=Math.sin(x*Math.PI/2),weft=Math.sin(y*Math.PI/2);
    l[i]=sat(.77+.023*warp+.023*weft+.012*warp*weft+(n-.5)*.085);
   }
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const ix=y*W+x,i=ix*4,z=l[ix], s=kind==='linen'?.12:.24;
   const nx=(l[y*W+((x+255)%W)]-l[y*W+((x+1)%W)])*s,ny=(l[((y+255)%H)*W+x]-l[((y+1)%H)*W+x])*s, norm=Math.hypot(nx,ny,1);
   a.set([Math.round(255*z),Math.round(255*z*(kind==='linen'?1:.978)),Math.round(255*z*(kind==='linen'?1:.94)),255],i);
   b.set([Math.round(127.5*(1+nx/norm)),Math.round(127.5*(1+ny/norm)),Math.round(127.5*(1+1/norm)),255],i);
  }
  function map(data,srgb){const t=new T.DataTexture(data,W,H);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;
   t.repeat.set(kind==='linen'?2.65:kind==='floor'?.83:.63,kind==='linen'?2.65:kind==='oak'?.59:.69);return t;}
  return [map(a,true),map(b,false)];
 }
 // Bake a contact pass into room-space texels. These footprints match the permanent furniture.
 function bakeContact(){
  const w=256,h=352,data=new Uint8Array(w*h*4),shapes=[
   [-1.84,1.61,.48,1.31,.75],[.06,1.84,.58,.42,.68],[2.72,.28,.75,.40,.48],
   [-3.64,-1.90,.46,1.03,.46],[-2.70,1.90,.24,.24,.45],[-.86,-2.63,.086,.090,.49],[.99,-2.63,.086,.090,.49],[-.86,-1.84,.086,.090,.49],[.99,-1.84,.086,.090,.49],
   [-.55,-1.50,.34,.29,.32],[.68,-1.49,.34,.29,.32],[-.53,-3.0,.34,.29,.26],[.67,-3.01,.34,.29,.26],
   [1.64,.44,.44,.30,.39],[-.50,3.07,.36,.256,.68],[-2.43,-2.41,.45,.34,.39]
  ];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=(i+.5)/w*8.32-4.16,z=(j+.5)/h*12.27-5.43;
   let occ=1;for(const [xx,zz,a,b,k] of shapes){
    const dx=Math.max(Math.abs(x-xx)-a,0),dz=Math.max(Math.abs(z-zz)-b,0);
    occ*=1-k*Math.exp(-(dx*dx+dz*dz)*56);
   }
   const boundary=Math.exp(-Math.pow((4.06-Math.abs(x))*6.2,2))*.20+Math.exp(-Math.pow((z+4.8)*5,2))*.19;
   const v=Math.round(255*Math.max(.27,occ-boundary));
   data.set([v,v,v,255],(j*w+i)*4);
  }
  const t=new T.DataTexture(data,w,h);t.magFilter=t.minFilter=T.LinearFilter;t.channel=1;t.needsUpdate=true;return t;
 }
 function motionShaders(vert,frag){
  let v=vert.replaceAll('attribute','in').replaceAll('varying','out').replace(/\baP\b/g,'position').replace(/\baN\b/g,'normal').replace(/\baC\b/g,'rawColor').replace(/\baUV\b/g,'uv').replace(/\baMat\b/g,'roomMat').replace(/\baID\b/g,'roomId');
  let f=frag.replaceAll('varying','in').replaceAll('texture2D','texture').replace('precision mediump float;','precision highp float;out vec4 outColor;').replaceAll('gl_FragColor','outColor');
  return [v,f];
 }
 function create(canvas,vert,frag,Mesh){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
  if(!gl)throw Error('WebGL 2 unavailable');
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false,antialias:true,powerPreference:'high-performance'});
  renderer.setClearColor(0x131c27,1);renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
  const world=new T.Scene(),camera=new T.PerspectiveCamera(59,720/1560,.06,130);
  const sky=new T.Texture();sky.colorSpace=T.NoColorSpace;sky.generateMipmaps=false;sky.minFilter=T.LinearFilter;
  let skyArrival=Infinity;const image=new Image();image.onload=()=>{sky.image=image;sky.needsUpdate=true;skyArrival=performance.now();};image.src=SKY3D;
  const textCanvas=document.createElement('canvas');textCanvas.width=512;textCanvas.height=1500;const ui=new T.CanvasTexture(textCanvas);ui.colorSpace=T.SRGBColorSpace;ui.minFilter=T.LinearFilter;ui.generateMipmaps=false;
  const [floorMap,floorN]=repeatMap('floor'),[linenMap,linenN]=repeatMap('linen'),[oakMap,oakN]=repeatMap('oak'),occ=bakeContact();
  const sun=new T.DirectionalLight(0xa4caff,2.6);sun.position.set(3.8,3.65,-8.01);sun.target.position.set(-.6,0,2.54);sun.castShadow=true;
  sun.shadow.mapSize.set(1536,1536);const sc=sun.shadow.camera;Object.assign(sc,{left:-6.1,right:6.1,top:6.3,bottom:-6.3,near:.32,far:23});sc.updateProjectionMatrix();sun.shadow.bias=-.00017;sun.shadow.normalBias=.012;sun.shadow.intensity=.88;sun.shadow.radius=3.25;
  const skyFill=new T.HemisphereLight(0xaaccf9,0x847368,1.12),soft=new T.AmbientLight(0xb9cee6,.13);
  const warm=new T.PointLight(0xffca88,0,7.3,2);warm.position.set(.10,2.31,-2.46);
  const hall=new T.PointLight(0xffbf7f,0,6.8,2);hall.position.set(-2.42,1.36,1.9);
  const lamp=new T.PointLight(0xffb969,0,4.15,2);lamp.position.set(1.33,.26,.79);
  const signal=new T.PointLight(0xffb66b,0,2.45,2);signal.position.set(1.49,.43,-4.46);
  const bounce=new T.SpotLight(0xffad55,0,3.8,1.12,.71,2);bounce.position.set(1.35,.27,.79);bounce.target.position.set(1.75,0,1.23);
  // Broad sky and reflected light, separate from the practical lamp sources.
  const windowFill=new T.PointLight(0x95c9ff,5.8,8.8,2);
  windowFill.position.set(-1.3,1.83,-3.86);
  const reflected=new T.PointLight(0xffb970,0,6.8,2);
  reflected.position.set(.58,1.94,2.44);
  const softbox=new T.PointLight(0xc9ddff,2.46,5.8,2);
  softbox.position.set(-2.2,2.08,3.38);
  world.add(windowFill,reflected,softbox);
  world.add(sun,sun.target,skyFill,soft,warm,hall,lamp,signal,bounce,bounce.target);
  const hosts=RoomResidents.create(T,world);
  const focusUniform={value:0},goalUniform={value:0},clothUniform={value:0},clothClock={value:0};
  // A separate low-resolution depth pass supplies contact shadows at the
  // cushion seams, under tabletop objects and around furniture feet.
  const depthOnly=new T.MeshDepthMaterial({side:T.DoubleSide});
  depthOnly.colorWrite=false;
  const depthTarget=new T.WebGLRenderTarget(2,2,{depthTexture:new T.DepthTexture(2,2,T.UnsignedIntType)});
  const corners={value:depthTarget.depthTexture},screenSize={value:new T.Vector2()},optics={value:new T.Vector2()},ambientWeight={value:1};
  const lights={value:new T.Vector2()};
  function material({movingCloth=false,...set}={}){
   const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,...set});
   m.onBeforeCompile=shader=>{
    shader.uniforms.hoverId=focusUniform;shader.uniforms.goalId=goalUniform;
    shader.vertexShader='attribute float roomId; varying float vRoomId; varying vec3 vLitPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRoomId=roomId;vLitPosition=position;');
    if(movingCloth){
      shader.uniforms.clothWind=clothUniform;shader.uniforms.clothTime=clothClock;
      shader.vertexShader='uniform float clothWind; uniform float clothTime;\n'+shader.vertexShader.replace('vRoomId=roomId;vLitPosition=position;', 'vRoomId=roomId;vLitPosition=position;\nfloat flap=smoothstep(.3,1.,uv.y)*smoothstep(.2,1.,uv.x);\ntransformed.z+=clothWind*flap*(.026*sin(uv.y*6.+clothTime*3.1)+.018*sin(uv.x*7.7+clothTime*2.34));');
    }
    // Contact shadows are floor-space, not a wash projected through the roof.
    const floorAO=T.ShaderChunk.aomap_fragment.replace('reflectedLight.indirectDiffuse *= ambientOcclusion;', 'ambientOcclusion=mix(ambientOcclusion,1.0,smoothstep(.06,.23,vLitPosition.y));\nreflectedLight.indirectDiffuse *= ambientOcclusion;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',floorAO);
    shader.fragmentShader='uniform float hoverId; uniform float goalId; varying float vRoomId; varying vec3 vLitPosition;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nif(vRoomId>.5&&abs(vRoomId-hoverId)<.25)totalEmissiveRadiance+=vec3(.022,.013,.006);\nif(vRoomId>.5&&abs(vRoomId-goalId)<.25){ float rim=pow(1.-abs(normalize(normal).z),2.1); totalEmissiveRadiance+=vec3(.026,.021,.012)*rim; }');
    Object.assign(shader.uniforms,{roomDepth:corners,framePixels:screenSize,viewScale:optics,interiorLight:lights,contactWeight:ambientWeight});
    shader.vertexShader='attribute float roomMat; varying float finishType;\n'+shader.vertexShader.replace('vLitPosition=position;','vLitPosition=position;finishType=roomMat;');
    shader.fragmentShader=`uniform highp sampler2D roomDepth;
     uniform vec2 framePixels,viewScale,interiorLight;
     uniform float contactWeight;
     varying float finishType;
     float nearShadow(vec3 pos,vec3 normalV){
      if(contactWeight<.01)return 1.;
      vec2 here=gl_FragCoord.xy/framePixels;
      float z=-pos.z, radius=clamp(.047*z,.055,.26);
      float shade=0.;
      vec2 ray=vec2(.934,.357);
      for(int i=0;i<12;i++){
       if(contactWeight<.8&&i>=6)break;
       ray=mat2(-.7374,.6755,-.6755,-.7374)*ray;
       vec2 dest=here+ray*(.09+(contactWeight<.8?.148:.078)*float(i))*radius/(z*viewScale*2.);
       float sampleZ=.06*130./(130.-texture2D(roomDepth,dest).r*(130.-.06));
       vec3 neighbor=vec3((dest*2.-1.)*viewScale*sampleZ,-sampleZ);
       vec3 v=neighbor-pos;
       float dist=length(v);
       float delta=max(0.,dot(v,normalV)-.002-.0014*z)/max(.002,dist);
       shade+=delta*(1.-smoothstep(.25*radius,1.24*radius,dist));
      }
      return max(.26,exp(-.41*shade*(contactWeight<.8?1.58:1.)));
     }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 wp=vLitPosition;
     vec3 wn=inverseTransformDirection(normal,viewMatrix);
     float sky=clamp(.93-.067*wp.z+.09*wn.y-.11*wn.z,.44,1.22);
     float contact=nearShadow(-vViewPosition,normal);
     outgoingLight*=sky*contact;
     if(abs(finishType-2.)<.25&&wp.x< -1.3&&wp.z>.20&&wp.z<3.1&&wp.y>.18){
      float shade=1.-.24*exp(-10.*abs(wp.y-.48)-6.*abs(wp.x+1.99));
      outgoingLight*=shade;
     }
     // Broad reflection from the snowy bay and a warm pool above the rug.
     float glancing=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
     outgoingLight+=vec3(.022,.047,.079)*glancing*contact*clamp(.81-.10*wp.z,0.,1.);
     outgoingLight+=vec3(.023,.052,.093)*max(-wn.z,0.)*contact*(.78+.22*wn.y);
     float lampFalloff=exp(-.59*length((wp-vec3(.45,.85,1.72))*vec3(1.,1.45,.89)));
     outgoingLight+=interiorLight.y*diffuseColor.rgb*lampFalloff*vec3(.24,.095,.028)*contact;
     // Cloudy skylight defines the cornice, while proximity to the walls
     // darkens the recess and the junction between the ceiling and the glass.
     float border=min(3.99-abs(wp.x),wp.z+4.83);
     outgoingLight*=1.-.46*exp(-max(0.,border)*3.7)*smoothstep(2.84,3.18,wp.y);
     #include <opaque_fragment>`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec3 p=vLitPosition;
     float grain=fract(52.982*fract(dot(floor(p*670.),vec3(.0671,.00584,.00791))));
     if(abs(finishType-2.)<.25||finishType>17.5&&finishType<19.5){
      diffuseColor.rgb*=.87+.26*grain;
      if(p.y<.04 && abs(finishType-2.)<.25){
       vec2 a=p.xz-vec2(-.36,1.49);
       float d=min(1.785-abs(a.x),1.485-abs(a.y));
       float border=1.-smoothstep(.006,.013,min(abs(d-.046),abs(d-.135)));
       vec2 f=abs(fract((a+vec2(.12,.06))/.24)-.5);
       float diamond=1.-smoothstep(.012,.037,abs(f.x+f.y-.32));
       float motif=1.-smoothstep(.08,.13,f.x+f.y);
       float floret=1.-smoothstep(.017,.045,abs(fract((a.x+a.y)*5.)-.5));
       diffuseColor.rgb*=vec3(.87,.89,.92)*(.90+.16*diamond-.18*motif+.14*floret);
       if(d>0.&&d<.15)diffuseColor.rgb*=mix(vec3(.39,.63,.72),vec3(1.28,1.18,.96),border+.18*diamond);
      }
      if(abs(finishType-19.)<.25){
       vec2 tartan=abs(fract(vec2(p.z,p.x+p.y)*8.)-.5);
       float line=min(tartan.x,tartan.y);
       diffuseColor.rgb*=.68+.44*smoothstep(.025,.075,line)+.65*(1.-smoothstep(.006,.024,line));
      }
      if(abs(finishType-18.)<.25)diffuseColor.rgb*=.79+.25*sin(p.x*62.+p.y*1.4)+.09*sin(p.x*118.);
     }else if(abs(finishType-3.)<.25){
      float ring=sin(p.z*167.+2.4*sin(p.x*8.+.5*sin(p.z*35.))+p.y*183.);
      diffuseColor.rgb*=.98+.054*ring+.13*(grain-.5);
     }`);
   };
   m.customProgramCacheKey=()=>movingCloth?'room-cloth-animated-v1':'room-standard-v1';
   return m;
  }
  const m0=material({roughness:.77,aoMap:occ,aoMapIntensity:.82}),m1=material({map:floorMap,normalMap:floorN,normalScale:new T.Vector2(.34,.39),roughness:.46,aoMap:occ,aoMapIntensity:.89}),
  m2=material({map:linenMap,normalMap:linenN,normalScale:new T.Vector2(.25,.25),roughness:.94,aoMap:occ,aoMapIntensity:.87}),
  m3=material({map:oakMap,normalMap:oakN,normalScale:new T.Vector2(.25,.28),roughness:.64,aoMap:occ,aoMapIntensity:.35}),
  m4=material({roughness:.29,emissive:0xffaa53,emissiveIntensity:0}),
  m6=material({map:ui,roughness:.84,side:T.DoubleSide,emissive:0xc8ae75,emissiveIntensity:.065}),
  m8=material({roughness:.36,emissive:0xffcd90,emissiveIntensity:0}),m9=material({roughness:.33,emissive:0xdfd16b,emissiveIntensity:.60}),m12=material({roughness:.49,emissive:0xc19369,emissiveIntensity:.028}),m14=material({roughness:.40,metalness:.34}),m15=material({map:linenMap,normalMap:linenN,normalScale:new T.Vector2(.19,.19),roughness:.94,side:T.DoubleSide,emissive:0xf2c381,emissiveIntensity:0}),m16=material({roughness:.35}),m17=material({roughness:.82,side:T.DoubleSide}),
  m18=material({map:linenMap,normalMap:linenN,normalScale:new T.Vector2(.43,.33),roughness:.96,side:T.DoubleSide,movingCloth:true}),
  m19=material({map:linenMap,normalMap:linenN,normalScale:new T.Vector2(.30,.29),roughness:.99,side:T.DoubleSide}),
  m20=material({roughness:.24,opacity:.55,transparent:true,depthWrite:false});
  const matMap={0:m0,1:m1,2:m2,3:m3,4:m4,6:m6,8:m8,9:m9,12:m12,14:m14,15:m15,16:m16,17:m17,18:m18,19:m19,20:m20,21:m0,22:m14};
  const uniforms={uVP:{value:new T.Matrix4()},uSky:{value:sky},uAtlas:{value:ui},uEye:{value:new T.Vector3()},uTime:{value:0},uMain:{value:0},uDraft:{value:1},uReply:{value:0},uLamp:{value:0},uFocus:{value:0},uSkyOK:{value:0},uStorm:{value:0},uMotion:{value:1},uBolt:{value:0},uFlash:{value:0},uStrikeX:{value:.545},uStrikeSeed:{value:1}};
  const [v,f]=motionShaders(vert,frag),raw=(transparent=false)=>new T.RawShaderMaterial({uniforms,vertexShader:v,fragmentShader:f,glslVersion:T.GLSL3,side:T.DoubleSide,transparent,depthWrite:!transparent,toneMapped:false});
  const seaMat=raw(), mistMat=raw(true);
  const decor=[],snowGeo=Winter.flurries(Mesh);let draftOpen=true,panelAt=0,panelParts=[];
  function fx(m,mat){const obj=new T.Mesh(group(m.v,99),mat);obj.frustumCulled=false;world.add(obj);return obj;}
  const snow=fx(snowGeo,mistMat);snow.renderOrder=7;
  function byMaterial(arr){
   const parts=new Map();
   for(let i=0;i<arr.length;i+=stride*3){
    const code=arr[i+11];let v=parts.get(code);if(!v){v=[];parts.set(code,v);}
    for(let j=0;j<stride*3;j++)v.push(arr[i+j]);
   }
   return parts;
  }
  const redraw=()=>{renderer.shadowMap.needsUpdate=true;sun.shadow.needsUpdate=true;};
  function residents(list){if(hosts.update(list))redraw();}
  function rebuild(q,animateWindow=false){
   draftOpen=q.draftOpen!==false;
   panelAt=animateWindow&&!draftOpen?performance.now():0;
   panelParts=[];uniforms.uDraft.value=draftOpen||panelAt?1:0;
   for(const o of decor){world.remove(o);o.geometry.dispose();}decor.length=0;
   const parts=byMaterial(q.mesh.v);
   for(const [code,vtx] of parts){
    const M=matMap[code];if(!M)continue;
    const geo=group(vtx,code),o=new T.Mesh(geo,M);
    o.receiveShadow=true;o.castShadow=![6,4,15,20].includes(code);
    world.add(o);decor.push(o);
    if(code===21||code===22)panelParts.push(o);
   }
   const backdrop=fx({v:parts.get(5)||[]},seaMat);backdrop.renderOrder=-10;decor.push(backdrop);
   const rain=fx(q.rain,mistMat);rain.renderOrder=8;decor.push(rain);
   if(draftOpen){const wind=fx(q.draft,mistMat);wind.renderOrder=9;decor.push(wind);}
   redraw();
  }
  let width=0,height=0,shadowTime=-Infinity;const target=new T.Vector3();
  function setSize(w,h){if(w!==width||h!==height){width=w;height=h;renderer.setSize(w,h,false);}}
  function draw({eye,look,vf,width,height,mains,backup,calm,t,active,roam,strike,site,serial,focus,goal,compare,replyAmount}){
   setSize(width,height);
   const aspect=width/height;if(camera.aspect!==aspect||camera.fov!==vf){camera.fov=vf;camera.aspect=aspect;camera.updateProjectionMatrix();}
   camera.position.fromArray(eye);target.fromArray(look);camera.lookAt(target);camera.updateMatrixWorld();
   uniforms.uVP.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   uniforms.uSkyOK.value=active?sat((t-skyArrival)/345):(Number.isFinite(skyArrival)?1:0);
   uniforms.uEye.value.fromArray(eye);uniforms.uTime.value=active?t/1000:0;uniforms.uStorm.value=calm;uniforms.uMain.value=mains;uniforms.uReply.value=replyAmount||0;uniforms.uLamp.value=backup;uniforms.uFocus.value=focus;focusUniform.value=focus;goalUniform.value=goal||0;
   uniforms.uBolt.value=strike.bolt;uniforms.uFlash.value=strike.light;
   uniforms.uStrikeX.value=site;uniforms.uStrikeSeed.value=2.31+(serial%4)*3.2;
   // The window's existing shadow-casting key light responds; interior fixtures are untouched.
   sun.intensity=3.14+calm*.24+strike.light*2.75;
   skyFill.intensity=1.04+strike.light*.22;
   reflected.intensity=backup*3.65+mains*2.2;warm.intensity=mains*6.9;hall.intensity=mains*3.2;lamp.intensity=backup*2.14;signal.intensity=backup*.88;bounce.intensity=backup*.48;
   m4.emissiveIntensity=backup*1.38;m8.emissiveIntensity=mains*.73;m15.emissiveIntensity=mains*.58;
   if(panelAt){
    const a=active?Math.max(0,Math.min(1,(t-panelAt)/490)):1;
    const ease=(1-a)**3;
    for(const q of panelParts){q.position.y=.29*ease;q.position.z=.25*ease+Math.sin(a*Math.PI)*.025;q.castShadow=a===1;}
    if(a===1){panelAt=0;uniforms.uDraft.value=0;redraw();}
   }
   snow.visible=active;clothUniform.value=active&&draftOpen?.26+calm*.74:0;clothClock.value=t/1000;
   if(hosts.draw({eye,mains,backup,t,active,roam,flash:strike.light,compare}))redraw();
   // Refresh moving silhouettes at a bounded cadence on faster devices.
   if(active&&Number(canvas.dataset.quality)<2&&t-shadowTime>180){redraw();shadowTime=t;}
   lights.value.set(mains,backup);
   screenSize.value.set(width,height);
   optics.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5]);
   const level=Number(canvas.dataset.quality)||0;
   ambientWeight.value=level===3?.68:1;
   const ratio=level>1?.55:.79;
   depthTarget.setSize(Math.max(1,Math.round(width*ratio)),Math.max(1,Math.round(height*ratio)));
   // Only opaque geometry goes into the depth buffer. Weather, glazing and
   // the contact decals must never obscure the depth of the floor.
   const hidden=[];
   world.traverseVisible(o=>{if(o.isMesh&&(o.material.transparent||o.material.isRawShaderMaterial)){hidden.push(o);o.visible=false;}});
   world.overrideMaterial=depthOnly;renderer.setRenderTarget(depthTarget);
   renderer.shadowMap.enabled=false;
   try{renderer.render(world,camera)}finally{
    renderer.shadowMap.enabled=true;
    renderer.setRenderTarget(null);world.overrideMaterial=null;
    for(const o of hidden)o.visible=true;
   }
   renderer.render(world,camera);
  }
  function dispose(){image.onload=null;hosts.dispose();for(const o of [...decor,snow])o.geometry.dispose();for(const m of [...Object.values(matMap),seaMat,mistMat])m.dispose();for(const t of [floorMap,floorN,linenMap,linenN,oakMap,oakN,occ,sky,ui])t.dispose();depthOnly.dispose();depthTarget.dispose();sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss();}
  return {draw,rebuild,dispose,residents,residentHits:hosts.hits,textCanvas,ui,contextAlive:()=>!gl.isContextLost()};
 }
 return {create};
})();
