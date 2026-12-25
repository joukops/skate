/* =====================================================================
   RENDERER, SKY, CLOUDS, WEATHER
   ===================================================================== */
/* test switches for finding what the GPU spends its time on (add after # in the URL, with &): nologz (ordinary depth buffer: lets the GPU skip
   hidden pixels before shading them), pcf (plain instead of soft shadow filtering), noshadow, norefl (no water mirror), res=1 (fixed pixel ratio) */
const DBG=k=>new RegExp('[#&]'+k+'\\b').test(location.hash);
const renderer=new THREE.WebGPURenderer({canvas:$('c'),antialias:true,logarithmicDepthBuffer:!DBG('nologz'),powerPreference:'high-performance',forceWebGL:/[#&?]gl=webgl/.test(location.href)});
/* if the graphics cannot start: after an automatic switch to WebGL 2 (a lost WebGPU device) go back to WebGPU once; otherwise say what to do */
try{await renderer.init();if(renderer.backend.isWebGLBackend&&!renderer.backend.gl)throw new Error('no WebGL context')}
catch(e){let back=false;try{back=sessionStorage.getItem('skh-glfb')==='1'&&sessionStorage.getItem('skh-glback')!=='1';if(back)sessionStorage.setItem('skh-glback','1')}catch(_){}
  if(back&&/gl=webgl/.test(location.hash)){location.hash=location.hash.replace(/[#&]?gl=webgl/,'');location.reload();await new Promise(()=>{})}
  $('status').textContent='The graphics could not start (the browser’s GPU may have crashed). Close other heavy tabs or restart Chrome, then reload. Fast graphics uses less memory.';throw e}
try{sessionStorage.removeItem('skh-glback')}catch(_){}
const BACKEND=renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2';
/* three r170 keeps one built shader, with the instance buffer inside it, for all objects whose material and geometry look alike, and tells
   instanced meshes apart only when they hold more than one instance at their first draw. Two flocks that each start with one bird in view
   then share a buffer: one species is drawn at the other's places, and once it outgrows that buffer WebGPU throws the whole frame away
   ("Instance range ... requires a larger buffer"). Every instanced mesh gets its own entry. */
{const N=renderer._nodes;if(N&&N.getForRenderCacheKey){const key=N.getForRenderCacheKey;N.getForRenderCacheKey=function(o){const k=key.call(this,o);return o.object&&o.object.isInstancedMesh?k+'|im'+o.object.id:k}}}
/* WebGPU: one invalid draw (or a lost GPU device) empties the whole frame to the clear colour. Show what the GPU says, and
   if the device is lost, reload once on WebGL 2 instead of leaving an empty light-blue screen */
if(BACKEND==='WebGPU'){const dev=renderer.backend.device;let ng=0;
  try{dev.addEventListener('uncapturederror',e=>{if(++ng<=4)report('GPU: '+(e.error&&e.error.message||e.error).toString().split('\n')[0])})}catch(e){}
  try{dev.lost.then(i=>{report('GPU device lost: '+(i.message||i.reason));let tried=false;try{tried=sessionStorage.getItem('skh-glfb')==='1';sessionStorage.setItem('skh-glfb','1')}catch(e){}
    if(!tried&&i.reason!=='destroyed')setTimeout(()=>{location.hash=(location.hash?location.hash+'&':'#')+'gl=webgl';location.reload()},1500)})}catch(e){}}
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.55;
renderer.shadowMap.type=DBG('pcf')?THREE.PCFShadowMap:THREE.PCFSoftShadowMap;renderer.setClearColor(0xcfdbe5);
$('c').addEventListener('webglcontextlost',e=>{e.preventDefault();report('graphics memory ran out — choose Fast graphics and reload')});
const maxAniso=renderer.getMaxAnisotropy?renderer.getMaxAnisotropy():8;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(60,1,DBG('nologz')?.3:.1,16000);
let cw=0,ch=0;
function resize(){const c=$('c');const w=c.clientWidth||innerWidth,h=c.clientHeight||innerHeight;if(!w||!h||(w===cw&&h===ch))return;cw=w;ch=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
const STEREO={on:false,ipd:6.3,depth:2,scrW:0,L:null,R:null,C:null,rtL:null,rtR:null,rtF:null,q:null,cur:null,pass:null,uS:uniform(1),uO:uniform(0),uOR:uniform(0)};   /* uS/uO: where an eye's screen falls in the shared far view (the water mirror is sampled there too) */
{let s={};try{s=JSON.parse(localStorage.getItem('skh-stereo')||'{}')}catch(e){}STEREO.on=!!s.on;STEREO.ipd=+s.ipd||6.3;STEREO.depth=+s.depth||2;STEREO.scrW=+s.scrW||0;
 if(DBG('stereo'))STEREO.on=true;if(DBG('nostereo'))STEREO.on=false}
function stereoSave(){try{localStorage.setItem('skh-stereo',JSON.stringify({on:STEREO.on,ipd:STEREO.ipd,depth:STEREO.depth,scrW:STEREO.scrW}))}catch(e){}}
const lin=h=>new THREE.Color(h).convertSRGBToLinear();
scene.fog=new THREE.FogExp2(new THREE.Color(1,1.1,1.3),.0003);
let sky=null;
const FOGC=uniform(new THREE.Color(1,1.1,1.3)),FOGD=uniform(.0003);   /* fog for the water, which draws its own colour */
if(THREE.Sky){sky=new THREE.Sky();sky.scale.setScalar(15000);sky.material.depthTest=false;sky.material.depthWrite=false;sky.material.fog=false;   /* the haze must not wash the sky white */sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky)}   /* drawn first, no depth test: nothing can flicker against it */
else{const g=new THREE.SphereGeometry(9000,32,16),p=g.attributes.position,cols=[];const zen=lin('#4f86c6'),hor=new THREE.Color(1,1.1,1.25);for(let i=0;i<p.count;i++){const y=Math.max(0,p.getY(i)/9000);const c=hor.clone().lerp(zen,Math.pow(y,.6));cols.push(c.r,c.g,c.b)}g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));sky=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}));scene.add(sky)}
const CLOUDH=1500,CSH=uniform(0),COCC=uniform(0);
const CU={uTime:uniform(0),uCover:uniform(.3),uDark:uniform(0),uSun:uniform(new THREE.Vector3(0,1,0)),uSunCol:uniform(new THREE.Color(1,.9,.8)),uCol:uniform(new THREE.Color(1,1,1)),uShd:uniform(new THREE.Color(.7,.75,.8)),uHaze:uniform(new THREE.Color(.8,.85,.9)),uHazeA:uniform(0),uStreak:uniform(0),uGlow:uniform(0)};
const cloudMat=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,side:THREE.BackSide,fog:false,toneMapped:false});cloudMat.uniforms=CU;
{const{fract,floor,dot,normalize,max,pow,clamp,abs,select,Loop}=TSL;
 const hs=Fn(([q])=>{const p=fract(q.mul(vec2(.1031,.1030))).toVar();p.addAssign(dot(p,p.yx.add(33.33)));return fract(p.x.add(p.y).mul(p.x))});
 const ns=Fn(([p])=>{const i=floor(p),f=fract(p),u=f.mul(f).mul(f.mul(-2).add(3));return mix(mix(hs(i),hs(i.add(vec2(1,0))),u.x),mix(hs(i.add(vec2(0,1))),hs(i.add(vec2(1,1))),u.x),u.y)});
 const fbm=Fn(([q])=>{const p=vec2(q).toVar(),s=float(0).toVar(),a=float(.5).toVar();Loop(5,()=>{s.addAssign(a.mul(ns(p)));p.assign(p.mul(2.07).add(vec2(5.3,1.7)));a.mulAssign(.5)});return s});
 const warp=q=>{const s=CU.uStreak;return vec2(q.x.mul(float(1).sub(s.mul(.6))).add(q.y.mul(s.mul(.45))),q.y.mul(float(1).add(s.mul(2.2))))};   /* at sunset the clouds draw out into long streaks */
 /* cloud shadow on the ground: follow the ray from each point toward the sun up to the cloud deck */
 window.cloudShade=Fn(()=>{const w=positionWorld,sv=CU.uSun,hy=max(sv.y,.08),pt=w.xz.add(sv.xz.div(hy).mul(float(CLOUDH).sub(w.y))),q=pt.div(CLOUDH).mul(1.25).add(vec2(CU.uTime.mul(.006),CU.uTime.mul(.0025)));
   const c=smoothstep(float(.72).sub(CU.uCover.mul(.62)),float(.95).sub(CU.uCover.mul(.45)),fbm(warp(q)));return float(1).sub(CSH.mul(c)).div(float(1).sub(COCC))})();
 cloudMat.colorNode=Fn(()=>{const d=normalize(positionLocal),hz=float(1).sub(smoothstep(0,.16,abs(d.y)));
   const q=TSL.cameraPosition.xz.add(d.xz.div(max(d.y,0).add(.08)).mul(CLOUDH)).div(CLOUDH).mul(1.25).add(vec2(CU.uTime.mul(.006),CU.uTime.mul(.0025)));   /* world-anchored, so the shadows below match */
   const n=fbm(warp(q)),c=smoothstep(float(.72).sub(CU.uCover.mul(.62)),float(.95).sub(CU.uCover.mul(.45)),n);
   const n2=fbm(warp(q.add(normalize(CU.uSun.xz.add(1e-4)).mul(.06)))),lit=clamp(float(.55).add(n.sub(n2).mul(3)),0,1);
   const sd=max(dot(d,normalize(CU.uSun.add(vec3(0,.04,0)))),0),col=mix(CU.uShd,CU.uCol,lit).add(CU.uSunCol.mul(pow(sd,10).mul(.6).add(pow(sd,3).mul(CU.uGlow).mul(.5))).mul(float(1).sub(CU.uDark)));   /* thin cloud near a low sun glows */
   const a=max(c.mul(smoothstep(0,.1,d.y)).mul(float(.9).add(CU.uDark.mul(.1))).mul(float(1).sub(CU.uStreak.mul(.25))),hz.mul(CU.uHazeA));
   return select(d.y.lessThan(0),vec4(CU.uHaze,CU.uHazeA),vec4(mix(col,CU.uHaze,hz.mul(.6)),a))})()}
const clouds=new THREE.Mesh(new THREE.SphereGeometry(7000,48,24),cloudMat);clouds.renderOrder=-1;clouds.frustumCulled=false;scene.add(clouds);
const envClouds=new THREE.Mesh(new THREE.SphereGeometry(50,32,16),cloudMat);
const envSkyG=new THREE.SphereGeometry(80,32,16);envSkyG.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(envSkyG.attributes.position.count*3),3));
const envSky=new THREE.Mesh(envSkyG,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false,toneMapped:false}));
function paintEnvSky(){const p=envSkyG.attributes.position,c=envSkyG.attributes.color;for(let i=0;i<p.count;i++){const y=p.getY(i)/80;let r,g,b;
  if(y>=0){const t=Math.pow(y,.55);r=lerp(cur.envH[0],cur.envZ[0],t);g=lerp(cur.envH[1],cur.envZ[1],t);b=lerp(cur.envH[2],cur.envZ[2],t)}else{const t=Math.min(1,-y*3);r=lerp(cur.envH[0],cur.envG[0],t);g=lerp(cur.envH[1],cur.envG[1],t);b=lerp(cur.envH[2],cur.envG[2],t)}
  c.setXYZ(i,r,g,b)}c.needsUpdate=true}
const hemi=new THREE.HemisphereLight(lin('#cfe2ff'),lin('#6b7a45'),.3);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffffff,3);
sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:1,far:500});   /* a smaller shadow area: less to draw into it, and sharper shadows from the same map */
sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;scene.add(sun,sun.target);
/* SUN SHADOWS (v0.342, Jouko chose 2026-12-19): three shadow maps instead of one.
   near:  a 40 m box reaching ahead of you, 2048 texels -> 2 cm each; everything; redrawn every frame.
   still: a 160 m box, still things only; redrawn only after you have moved 8 m, the sun has stepped, something still changed, or every ~5 s.
   moving: the same 160 m box at 1024; only things that move (their world matrix keeps changing from frame to frame); every frame.
   Shading: inside the near box (blended out at its edge) the near map, elsewhere the darker of still and moving. Each map is read
   with 4 (1 for moving) hardware-filtered compare taps (linear comparison sampler: each tap is already a 2x2 blend), cheaper than PCFSoft's 16.
   #oneshadow: the old single map (A/B). */
const SUNS={on:!/[#&]oneshadow\b/.test(location.hash),f:0,sid:0,nid:0,nreq:false,req:false,block:false,ahead:12};window.__SUNS=SUNS;
function shMv(o){const f=SUNS.f;if(o.__ck===f)return o.__mv;o.__ck=f;if(o.isSkinnedMesh)return o.__mv=true;const e=o.matrixWorld.elements;let c=o.__mw,ch=false;
  if(!c){c=o.__mw=new Float32Array(16);c.set(e);o.__iv=o.isInstancedMesh?o.instanceMatrix.version:0;o.__mc=0;o.__lc=-99;return o.__mv=false}
  for(let i=0;i<16;i++)if(c[i]!==e[i]){ch=true;c.set(e);break}
  let ich=false;if(o.isInstancedMesh&&o.instanceMatrix.version!==o.__iv){o.__iv=o.instanceMatrix.version;ich=true}
  /* a still-map caster moved: redraw the still map soon. Instance refills alone don't ask for that (stones, reeds and trees are refilled
     every few tenths of a second as you go, mostly unchanged; the 8 m / 5 s redraws cover them); refilled frame after frame they count as moving */
  if(ch||ich){o.__mc=f-o.__lc<=3?o.__mc+1:1;o.__lc=f;if(ch&&o.__inS===SUNS.sid){SUNS.req=true;SUNS.reqBy=o}if(ch&&o.__inN===SUNS.nid)SUNS.nreq=true}
  const mv=o.__mc>=3&&f-o.__lc<90;if(o.__mv&&!mv&&!o.isInstancedMesh){SUNS.req=SUNS.nreq=true;SUNS.reqBy=o}   /* came to rest: it belongs in the still map now */return o.__mv=mv}
if(SUNS.on){
  class SunPart extends THREE.ShadowNode{constructor(L,sh,filt,kind){super(L,sh);this.filt=filt;this.kind=kind}
    /* our own, lighter setupShadow: depth only (three's also samples the map's colour texture for coloured shadows: two textures per map,
       and three maps took some materials past WebGPU's 16 textures per shader) */
    setupShadow(b){const {object,renderer}=b,sh=this.shadow,W=sh.mapSize.width,H=sh.mapSize.height,d=new THREE.DepthTexture(W,H,THREE.FloatType);d.compareFunction=THREE.LessCompare;d.minFilter=d.magFilter=THREE.LinearFilter;
      const sm=b.createRenderTarget(W,H);sm.depthTexture=d;sh.camera.updateProjectionMatrix();const G=TSL.renderGroup,bias=TSL.reference('bias','float',sh).setGroup(G),nb=TSL.reference('normalBias','float',sh).setGroup(G);
      let c=TSL.uniform(sh.matrix).setGroup(G).mul((object.material.shadowPositionNode||TSL.positionWorld).add(TSL.transformedNormalWorld.mul(nb)));c=c.xyz.div(c.w);
      let z=c.z;if(renderer.coordinateSystem===THREE.WebGPUCoordinateSystem)z=z.mul(2).sub(1);c=TSL.vec3(c.x,c.y.oneMinus(),z.add(bias));
      const ft=c.x.greaterThanEqual(0).and(c.x.lessThanEqual(1)).and(c.y.greaterThanEqual(0)).and(c.y.lessThanEqual(1)).and(c.z.lessThanEqual(1));
      this.shadowMap=sm;sh.map=sm;return ft.select(sh.filterNode({depthTexture:d,shadowCoord:c,shadow:sh}),TSL.float(1))}
    updateBefore(frame){if(this.kind==='still'&&SUNS.block)return;super.updateBefore(frame)}   /* never during the reflection or mirrors (they hide things) */
    /* one shadow draw into rt: the casters that pass filt, all with the plain shadow material (or the material's own shadowNode: leaf holes) */
    drawWith(frame,rt,filt,clear){const r=frame.renderer,sc=frame.scene,sh=this.shadow,om=sc.overrideMaterial,crt=r.getRenderTarget(),cof=r.getRenderObjectFunction(),ac=r.autoClear;
      sc.overrideMaterial=SUNS.ovm;sh.updateMatrices(this.light);sh.camera.layers.mask=frame.camera.layers.mask;
      r.setRenderObjectFunction((o,...a)=>{if(o.castShadow&&filt(o))r.renderObject(o,...a)});r.autoClear=clear;r.setRenderTarget(rt);
      try{r.render(sc,sh.camera)}finally{r.autoClear=ac;r.setRenderObjectFunction(cof);r.setRenderTarget(crt);sc.overrideMaterial=om}}
    updateShadow(frame){this._depthVersionCached=this.shadowMap.depthTexture.version;
      if(this.kind!=='near'){this.drawWith(frame,this.shadowMap,this.filt,true);return}
      /* near map: its still casters are drawn into a cache (NC) only when the box has moved; each frame the cache is copied in and the moving things drawn over it */
      const NC=SUNS.nc;if(!this._init){this._init=true;this.drawWith(frame,this.shadowMap,()=>false,true)}
      if(NC.dirty){NC.dirty=false;SUNS.nid++;SUNS.ncRedraws=(SUNS.ncRedraws||0)+1;this.drawWith(frame,NC.rt,o=>{if(shMv(o))return false;if(!(o.frustumCulled||o.isInstancedMesh||SUNS.lsIn(o,SUNS.near,0)>=0))return false;o.__inN=SUNS.nid;return true},true)}
      frame.renderer.copyTextureToTexture(NC.rt.depthTexture,this.shadowMap.depthTexture);this.drawWith(frame,this.shadowMap,o=>shMv(o),false)}}
  {const m=new THREE.NodeMaterial();m.fragmentNode=TSL.vec4(0,0,0,1);m.isShadowNodeMaterial=true;m.name='ShadowMaterial';SUNS.ovm=m}   /* the same plain material three's own shadow pass uses */
  {const rt=new THREE.RenderTarget(2048,2048);rt.depthTexture=new THREE.DepthTexture(2048,2048,THREE.FloatType);SUNS.nc={rt,dirty:true}}
  const taps=(k,size)=>TSL.Fn(({depthTexture,shadowCoord})=>{const c=(dx,dy)=>TSL.texture(depthTexture,shadowCoord.xy.add(TSL.vec2(dx/size,dy/size))).compare(shadowCoord.z);
    return k?c(-k,-k).add(c(k,-k)).add(c(-k,k)).add(c(k,k)).mul(.25):c(0,0)});
  const part=(kind,size,r,nb,k,filt)=>{const L=new THREE.Object3D();L.target=new THREE.Object3D();scene.add(L,L.target);const sh=sun.shadow.clone();sh.mapSize.set(size,size);
    Object.assign(sh.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:500});sh.camera.updateProjectionMatrix();sh.normalBias=nb;sh.filterNode=taps(k,size);sh.autoUpdate=kind!=='still';
    const n=new SunPart(L,sh,filt,kind);return{L,sh,n,kind}};
  /* where an object sits in a map's light space: an object and its shadow share the same light-space x/y, so 'inside the near box' there means
     its shadow is in the near map too. in(o,P,m): >0 the whole bounding sphere is inside (with m metres to spare), <0 it is entirely outside */
  const V3=new THREE.Vector3();
  SUNS.lsIn=(o,P,m)=>{const g=o.geometry;if(!g)return 0;if(!g.boundingSphere)g.computeBoundingSphere();const bs=g.boundingSphere,e=o.matrixWorld.elements;
    V3.copy(bs.center).applyMatrix4(o.matrixWorld);const sc=Math.sqrt(Math.max(e[0]*e[0]+e[1]*e[1]+e[2]*e[2],e[4]*e[4]+e[5]*e[5]+e[6]*e[6],e[8]*e[8]+e[9]*e[9]+e[10]*e[10])),r=bs.radius*sc;
    const X=P.ax,Y=P.ay,du=Math.abs(V3.x*X.x+V3.y*X.y+V3.z*X.z-P.u),dv=Math.abs(V3.x*Y.x+V3.y*Y.y+V3.z*Y.z-P.v),d=Math.max(du,dv),R=P.r;
    return d+r+m<R?1:d-r>R?-1:0};
  SUNS.near=part('near',2048,20,.012,.6,o=>o.frustumCulled||o.isInstancedMesh||SUNS.lsIn(o,SUNS.near,0)>=0);   /* three skips culling for frustumCulled=false meshes: test them against the small box here */
  SUNS.near.r=20;
  SUNS.still=part('still',mobile?2048:4096,80,.03,.8,o=>{if(shMv(o))return false;o.__inS=SUNS.sid;return true});
  SUNS.mov=part('mov',1024,80,.05,0,o=>shMv(o)&&(o.isInstancedMesh||SUNS.lsIn(o,SUNS.near,1.5)<1));   /* moving things whose shadow is wholly in the near map (you, mostly) are not drawn again here */
  class SunShadow extends THREE.Node{setup(b){const N=TSL.nodeObject(SUNS.near.n),S=TSL.nodeObject(SUNS.still.n),M=TSL.nodeObject(SUNS.mov.n);
    const sc=TSL.uniform(SUNS.near.sh.matrix).setGroup(TSL.renderGroup).mul(TSL.positionWorld),e=TSL.max(sc.x.sub(.5).abs(),sc.y.sub(.5).abs()).mul(2);
    return TSL.mix(N,TSL.min(S,M),TSL.smoothstep(.8,.96,e))}}
  sun.shadow.shadowNode=new SunShadow();
  /* the game turns sun.shadow.autoUpdate on at the start of a frame and off after the first shadow draw (the reflection reuses it): pass that on to the per-frame maps */
  let au=true;Object.defineProperty(sun.shadow,'autoUpdate',{configurable:true,get:()=>au,set:v=>{au=v;SUNS.near.sh.autoUpdate=SUNS.mov.sh.autoUpdate=v}})}
const pmrem=new THREE.PMREMGenerator(renderer);let envRT=null;
scene.environmentIntensity=2.2;   /* the old engine scaled sky light by pi internally; physical lighting does not */
function updateEnv(){try{paintEnvSky();const es=new THREE.Scene();es.add(envSky);const rt=pmrem.fromScene(es,0,.1,1000);scene.environment=rt.texture;envRT=rt}   /* old sky-light targets are kept: a material that hasn't been drawn for a while may still point at one, and a freed one renders black */   /* free the old sky light only after the materials have moved over */catch(e){report('sky lighting: '+e.message)}}

const STORMU=uniform(0);let CLOUDT=0;
const fr=x=>x-Math.floor(x),chs=(x,y)=>{let a=fr(x*.1031),b=fr(y*.103);const d=a*(b+33.33)+b*(a+33.33);a+=d;b+=d;return fr((a+b)*a)},
  cns=(x,y)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);return lerp(lerp(chs(ix,iy),chs(ix+1,iy),ux),lerp(chs(ix,iy+1),chs(ix+1,iy+1),ux),uy)},
  cfbm=(x,y)=>{let s=0,a=.5;for(let i=0;i<5;i++){s+=a*cns(x,y);x=x*2.07+5.3;y=y*2.07+1.7;a*=.5}return s};
/* how much cloud lies between a point and the sun (same field as the sky) */
function cloudAt(x,y,z){const hy=Math.max(SUNV.y,.08),px=x+SUNV.x/hy*(CLOUDH-y),pz=z+SUNV.z/hy*(CLOUDH-y),t=CLOUDT,q1=px/CLOUDH*1.25+t*.006,q2=pz/CLOUDH*1.25+t*.0025,cv=cur.cover;
  const n=cfbm(q1,q2),a=.72-cv*.62,b=.95-cv*.45,k=clamp((n-a)/(b-a),0,1);return k*k*(3-2*k)}
const WX={
  sunny:{wind:1,size:1.6,foam:0,el:46,az:210,turb:3.5,ray:1.1,mie:.004,mieG:.8,cover:.22,dark:0,fogD:.00026,sunI:3.6,hemiI:.32,expo:.56,rain:0,wet:0,wave:1.6,fog:[1.1,1.25,1.5],sunC:[1,.95,.88],col:[.97,.97,.98],shd:[.72,.76,.83],haze:[.8,.86,.94],hazeA:0,water:[.12,.22,.22],envZ:[.22,.42,.8],envH:[.7,.8,.95],envG:[.22,.25,.17]},
  partly:{wind:2.4,size:1.5,foam:0,el:46,az:210,turb:3,ray:1.2,mie:.004,mieG:.8,cover:.55,dark:.05,fogD:.00026,sunI:3.5,hemiI:.32,expo:.56,rain:0,wet:0,wave:1.8,fog:[1.08,1.22,1.48],sunC:[1,.95,.87],col:[1,1,1],shd:[.62,.67,.76],haze:[.8,.86,.94],hazeA:0,water:[.12,.22,.22],envZ:[.22,.42,.8],envH:[.72,.82,.96],envG:[.24,.27,.18]},
  sunset:{wind:.7,size:1.6,foam:0,el:4,az:300,turb:8,ray:3,mie:.007,mieG:.88,cover:.16,dark:0,fogD:.0004,sunI:2.8,hemiI:.3,expo:.75,rain:0,wet:0,wave:1.2,fog:[1.3,.95,.75],sunC:[1,.62,.32],col:[1.25,.9,.75],shd:[.62,.46,.5],haze:[1.15,.85,.7],hazeA:0,water:[.14,.16,.18],envZ:[.3,.36,.62],envH:[1,.72,.55],envG:[.26,.22,.16]},
  golden:{wind:.8,size:1.6,foam:0,el:7,az:262,turb:7,ray:2.6,mie:.006,mieG:.86,cover:.32,dark:0,fogD:.00042,sunI:2.6,hemiI:.3,expo:.75,rain:0,wet:0,wave:1.4,fog:[1.25,1.0,.82],sunC:[1,.68,.38],col:[1,.84,.66],shd:[.56,.46,.52],haze:[.96,.8,.66],hazeA:0,water:[.15,.2,.19],envZ:[.22,.28,.55],envH:[.95,.62,.4],envG:[.22,.17,.12]},
  cloudy:{wind:1.6,size:1.4,foam:0,el:38,az:200,turb:16,ray:.4,mie:.02,mieG:.7,cover:.9,dark:.35,fogD:.0009,sunI:.65,hemiI:.9,expo:.9,rain:0,wet:.15,wave:2.2,fog:[.62,.66,.72],sunC:[.9,.93,.96],col:[.83,.85,.88],shd:[.55,.58,.62],haze:[.72,.75,.79],hazeA:.9,water:[.13,.18,.18],envZ:[.5,.53,.57],envH:[.6,.63,.67],envG:[.2,.22,.18]},
  rain:{wind:2.5,size:1.1,foam:.15,el:35,az:200,turb:20,ray:.3,mie:.03,mieG:.7,cover:1,dark:1,fogD:.0017,sunI:.28,hemiI:.85,expo:1,rain:1,wet:1,wave:3.6,fog:[.32,.35,.39],sunC:[.8,.85,.9],col:[.6,.62,.66],shd:[.36,.38,.42],haze:[.52,.55,.59],hazeA:1,water:[.1,.15,.15],envZ:[.27,.29,.32],envH:[.34,.36,.39],envG:[.13,.14,.12]},
  storm:{wind:9,size:.55,foam:1,el:30,az:210,turb:20,ray:.25,mie:.04,mieG:.6,cover:1,dark:1.35,fogD:.0021,sunI:.18,hemiI:.7,expo:1.05,rain:.85,wet:1,wave:9,fog:[.26,.29,.32],sunC:[.75,.8,.85],col:[.48,.5,.54],shd:[.26,.28,.31],haze:[.42,.45,.49],hazeA:1,water:[.08,.12,.12],envZ:[.2,.22,.25],envH:[.27,.29,.32],envG:[.1,.11,.1]}};
const cur=JSON.parse(JSON.stringify(WX[weather]||WX.sunny));let envDirty=true,envT=0;
const WETMATS=[];
const SUNV=new THREE.Vector3();
/* the game clock: a summer day in Helsinki (15 July, EEST); the sun's height and bearing come from the time you set */
let CLOCK=14;try{const v=parseFloat(localStorage.getItem('skh-clock'));if(v>=0&&v<24)CLOCK=v}catch(e){}let CLOCKRUN=true,CLOCKSPD=1,SUNOCC=0,SUNOCCT=0;if(weather==='sunset'&&(CLOCK<20.5||CLOCK>23.7)){CLOCK=21.3;CLOCKSPD=30}   /* sunset mode starts at the evening */
function sunAt(h){const N=196,phi=60.18*Math.PI/180,dec=23.44*Math.PI/180*Math.sin(2*Math.PI*(284+N)/365),B=2*Math.PI*(N-81)/364,eot=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B);
  const solar=h-3+24.97/15+eot/60,H=(solar-12)*15*Math.PI/180,se=Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(H),el=Math.asin(se);
  let az=Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(phi)-Math.tan(dec)*Math.cos(phi))+Math.PI;return[el*180/Math.PI,az*180/Math.PI]}
const dayK=()=>{const e=cur.el;return clamp((e+5)/14,0,1)};
function applyWeather(){
  const el=cur.el*Math.PI/180,az=cur.az*Math.PI/180;SUNV.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)).normalize();
  if(THREE.Sky){sky.turbidity.value=cur.turb;sky.rayleigh.value=cur.ray;sky.mieCoefficient.value=cur.mie;sky.mieDirectionalG.value=cur.mieG;sky.sunPosition.value.copy(SUNV)}
  const cu=cloudMat.uniforms;cu.uCover.value=cur.cover;cu.uDark.value=cur.dark;cu.uSun.value.copy(SUNV);cu.uSunCol.value.setRGB(...cur.sunC);cu.uCol.value.setRGB(...cur.col);cu.uShd.value.setRGB(...cur.shd);cu.uHaze.value.setRGB(...cur.haze);cu.uHazeA.value=cur.hazeA;cu.uStreak.value=cur.streak||0;cu.uGlow.value=cur.glow||0;if(cur.envI!==undefined)scene.environmentIntensity=2.2*cur.envI;
  scene.fog.color.setRGB(...cur.fog);{const fd=cur.fogD/Math.max(.8,window.VIEWK||1);scene.fog.density=fd;FOGC.value.setRGB(...cur.fog);FOGD.value=fd}
  {const lk=Math.pow(clamp(1-(cur.el-1)/16,0,1),1.6)*clamp((cur.el+4)/5,0,1);sun.color.setRGB(lerp(cur.sunC[0],1,lk),lerp(cur.sunC[1],.52,lk),lerp(cur.sunC[2],.24,lk));hemi.color.setRGB(lerp(1,1,lk),lerp(1,.86,lk),lerp(1,.78,lk));
   const cs=cloudMat.uniforms.uSunCol.value;cs.setRGB(lerp(cur.sunC[0],1.2,lk),lerp(cur.sunC[1],.55,lk),lerp(cur.sunC[2],.3,lk))}   /* the low sun is orange; thin clouds catch it */
  {const dk=dayK();sun.intensity=cur.sunI*2.4*smooth(clamp((cur.el+1)/9,0,1))*(1-SUNOCC*.62);hemi.intensity=cur.hemiI*(.15+.85*dk)*(1+SUNOCC*.25)}if(window.MESHMATS&&window.MESHMATS.length){const MESHMATS=window.MESHMATS;const k=1+.15*Math.min(1,cur.sunI/3);for(const m of MESHMATS)m.color.setRGB(k*lerp(1,cur.sunC[0],.15),k*lerp(1,cur.sunC[1],.15),k*lerp(1,cur.sunC[2],.15))}   /* photo mesh follows the weather a little */sun.color.convertSRGBToLinear();hemi.intensity=Math.max(.35,scene.environment?cur.hemiI:cur.hemiI+.9)*Math.PI*3.5;   /* a floor, so shade is never pitch black */
  renderer.toneMappingExposure=cur.expo*(1+(1-dayK())*1.4);
  for(const[m,d,w]of WETMATS){m.roughness=lerp(d,w,cur.wet);m.envMapIntensity=1+cur.wet*.8}
  if(window.SEAU){const U=window.SEAU;U.sun.value.copy(SUNV);U.sunC.value.setRGB(...cur.sunC).multiplyScalar(1.6);U.wcol.value.setRGB(...cur.water).multiplyScalar(.8);U.wind.value=clamp(cur.wave/2.4,.35,3.2);U.spec.value=clamp(cur.sunI/3.2,0,1.15)*(1-SUNOCC*.8);
    const ez=cur.envZ||[.22,.42,.8],eh=cur.envH||cur.fog;U.skyZ.value.setRGB(ez[0]*1.5,ez[1]*1.5,ez[2]*1.5);U.skyH.value.setRGB(...cur.fog).lerp(new THREE.Color(...eh),.3)}   /* the sea's sky, sun and wind follow the weather */STORMU.value=cur.foam;
  rain.visible=cur.rain>.05;rainMat.opacity=.32*cur.rain;
}
function setWeather(w){if(!WX[w])return;weather=w;envDirty=true;envT=0;try{localStorage.setItem('olp2-w',w)}catch(e){}
  document.querySelectorAll('[data-w]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.w===w))}
/* a sunset that moves on: golden light high up, orange as the sun touches the horizon, pink and red underlit clouds
   in the afterglow, then the blue hour. Every look is keyed to the sun's height, so it runs with the clock. */
const SSK=[
 {el:10,turb:5,ray:1.6,mie:.005,mieG:.85,cover:.42,fogD:.00032,sunI:3,hemiI:.32,expo:.62,fog:[1.15,1.05,.92],sunC:[1,.8,.55],col:[1.15,1.02,.85],shd:[.62,.58,.62],haze:[1,.9,.78],envZ:[.34,.45,.7],envH:[1,.85,.65],envG:[.26,.23,.18],water:[.14,.16,.2],streak:.8,glow:.2,envI:1},
 {el:4,turb:7,ray:2.4,mie:.007,mieG:.88,cover:.45,fogD:.00036,sunI:2.6,hemiI:.3,expo:.7,fog:[1.25,.95,.7],sunC:[1,.62,.3],col:[1.45,1,.6],shd:[.6,.48,.5],haze:[1.25,.85,.55],envZ:[.32,.4,.66],envH:[1,.7,.45],envG:[.26,.2,.14],water:[.16,.14,.15],streak:.85,glow:.5,envI:.9},
 {el:1,turb:9,ray:3,mie:.009,mieG:.9,cover:.48,fogD:.0004,sunI:1.8,hemiI:.28,expo:.8,fog:[1.3,.78,.52],sunC:[1,.46,.18],col:[1.7,.8,.42],shd:[.55,.38,.42],haze:[1.4,.7,.38],envZ:[.3,.34,.6],envH:[1,.55,.3],envG:[.22,.16,.12],water:[.17,.12,.12],streak:.9,glow:.85,envI:.75},
 {el:-1.5,turb:9,ray:3,mie:.009,mieG:.9,cover:.5,fogD:.00042,sunI:.6,hemiI:.26,expo:.95,fog:[.95,.55,.45],sunC:[1,.35,.2],col:[1.5,.55,.55],shd:[.42,.32,.45],haze:[1.15,.5,.32],envZ:[.24,.26,.5],envH:[.85,.42,.3],envG:[.16,.12,.1],water:[.13,.1,.12],streak:.9,glow:.6,envI:.55},
 {el:-4,turb:8,ray:2.6,mie:.007,mieG:.88,cover:.5,fogD:.00045,sunI:0,hemiI:.24,expo:1.05,fog:[.45,.36,.42],sunC:[1,.3,.25],col:[.95,.42,.55],shd:[.24,.22,.34],haze:[.7,.36,.3],envZ:[.14,.16,.34],envH:[.5,.3,.28],envG:[.08,.07,.07],water:[.08,.08,.11],streak:.85,glow:.25,envI:.35},
 {el:-8,turb:6,ray:2,mie:.005,mieG:.85,cover:.45,fogD:.0005,sunI:0,hemiI:.22,expo:1.1,fog:[.16,.17,.24],sunC:[.6,.3,.35],col:[.32,.26,.36],shd:[.12,.12,.18],haze:[.24,.2,.26],envZ:[.06,.08,.18],envH:[.2,.15,.18],envG:[.04,.04,.05],water:[.04,.05,.07],streak:.8,glow:0,envI:.22}];
function sunsetLook(t,el){let i=0;while(i<SSK.length-2&&el<SSK[i+1].el)i++;const A=SSK[i],B=SSK[i+1],u=clamp((A.el-el)/(A.el-B.el),0,1),e=u*u*(3-2*u);
  for(const k in A){if(k==='el')continue;const a=A[k],b=B[k];if(Array.isArray(a)){if(!t[k])t[k]=a.slice();for(let j=0;j<a.length;j++)t[k][j]=lerp(a[j],b[j],e)}else t[k]=lerp(a,b,e)}}
for(const w in WX){if(WX[w].streak===undefined)WX[w].streak=w==='partly'?.15:0;if(WX[w].glow===undefined)WX[w].glow=w==='golden'?.45:.1;if(WX[w].envI===undefined)WX[w].envI=1}
for(const k of ['streak','glow','envI'])if(cur[k]===undefined)cur[k]=(WX[weather]||WX.sunny)[k];
function stepWeather(dt){const t=WX[weather],k=Math.min(1,dt*.7);let diff=0;
  if(CLOCKRUN)CLOCK=(CLOCK+dt*CLOCKSPD/3600)%24;if(weather==='sunset'&&CLOCK>23.6){CLOCKSPD=1}const[se,sa]=sunAt(CLOCK);t.el=se;t.az=sa;if(weather==='sunset')sunsetLook(t,se);
  /* clouds crossing the sun on a partly cloudy day: the light drops and returns as each one passes */
  {const sv=clamp(cur.sunI/3,0,1)*smooth(clamp((cur.el+1)/9,0,1)),k=.5*sv*(1-clamp(cur.dark,0,1));CSH.value=k;const c=typeof Pl!=='undefined'?cloudAt(Pl.x,(Pl.y||0)+1,Pl.z):0;SUNOCC+=(c*sv-SUNOCC)*Math.min(1,dt*3);COCC.value=Math.min(.9,k*c)}
  for(const key in t){const a=cur[key],b=t[key];if(Array.isArray(b)){for(let i=0;i<b.length;i++){diff+=Math.abs(a[i]-b[i]);a[i]=lerp(a[i],b[i],k)}}else{diff+=Math.abs(a-b)/(Math.abs(b)+.01);cur[key]=lerp(a,b,k)}}
  applyWeather();envT+=dt;if(envDirty&&(diff<.05||envT>1.2&&BACKEND!=='WebGPU')){updateEnv();envT=0;if(diff<.05)envDirty=false}}   /* on WebGPU a new sky-light texture recompiles every material: rebuild it once the weather has settled */

