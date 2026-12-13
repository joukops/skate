/* ================= spotting scope: a high-end angled birding scope, 25–60×85, on a carbon-fibre tripod with a fluid video head =================
   The scope button (or T) sets the tripod up on the ground just in front of you and puts your eye to the eyepiece. The tripod stays standing
   where you set it up: walk around it, come back within a couple of metres and the button looks through it again; press it farther away and you
   carry it along and set it up where you are. Left 150 m behind, it is packed away. Its three legs reach the ground each on its own (on a slope
   the legs are pulled out to different lengths and the head stays level), rubber feet on the drawn ground top, never in it.
   The view uses the binocular machinery (BINO.on) with BINO.scope set and BINO.mag the zoom: the round eyepiece view, the bird spotting and quiz,
   the far detail in the narrow view. A vertical slider on the right sets the zoom (25× at the bottom, 60× at the top); a mouse wheel works too.
   On a tripod the view is steady: only a faint tremor, a little more at 60×, and at full zoom the smaller exit pupil dims the image a touch. */
const SCOPE={set:false,x:0,z:0,gy:0,yaw:0,pitch:0,mag:30,root:null,pan:null,tilt:null,eye:new THREE.Vector3(.0,.152,.215),t:0};
const SCMIN=25,SCMAX=60;
try{const m=+localStorage.getItem('skh-scopemag');if(m>=SCMIN&&m<=SCMAX)SCOPE.mag=m}catch(e){}
/* materials: olive rubber armour, anthracite metal, black rubber, multi-coated glass, carbon fibre with a twill weave */
const SCM=(()=>{const M=(c,r,m,o)=>{const x=new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m||0},o||{}));return x};
  const cv=document.createElement('canvas');cv.width=cv.height=32;const g=cv.getContext('2d');g.fillStyle='#16181a';g.fillRect(0,0,32,32);
  for(let y=0;y<32;y+=4)for(let x=0;x<32;x+=4){const k=((x>>2)+(y>>2))%4<2;g.fillStyle=k?'#2b2f33':'#1d2023';g.fillRect(x,y,4,4);g.fillStyle='rgba(255,255,255,.05)';g.fillRect(x,y,k?4:1,k?1:4)}
  const tx=new THREE.CanvasTexture(cv);tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.repeat.set(2,24);tx.colorSpace=THREE.SRGBColorSpace;
  return{arm:M(0x3e4a3b,.82),armD:M(0x2f3a2e,.88),metal:M(0x2a2d31,.42,.55),alu:M(0x7d838a,.32,.85),rub:M(0x121314,.95),grip:M(0x1a1b1d,.9),
    glass:M(0x16343f,.04,.9,{envMapIntensity:1.6}),glassE:M(0x0d1a24,.06,.7),carbon:M(0xffffff,.38,.15,{map:tx}),plate:M(0x3a3f45,.45,.7),red:M(0x8a1c1c,.5,.2)}})();
function scLathe(pts,mat,seg){const g=new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg||40);const m=new THREE.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;return m}
/* a ring with ribs round it (focus ring, zoom ring, leg locks): n ribs, depth dr */
function scRibbed(r,len,n,dr,mat){const g=new THREE.CylinderGeometry(r,r,len,n*4,1,false);const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),l=Math.hypot(x,z);if(l<r*.5)continue;const a=Math.atan2(z,x),k=Math.cos(a*n)>0?1:1-dr/r;p.setX(i,x/l*r*k);p.setZ(i,z/l*r*k)}
  g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.castShadow=true;return m}
function scMesh(geo,mat){const m=new THREE.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;return m}
/* the scope itself, built along its optical axis: local -Z is where it looks, origin at the top of the quick-release plate, the foot (and so the balance point) over the head's pivot */
function scopeModel(){const S=new THREE.Group(),ax=new THREE.Group();ax.position.set(0,.068,.14);S.add(ax);
  /* main tube, profile from the prism housing (a=0) to the sunshade's rim (a=.405); lathe axis is Y, turned to point along -Z */
  const tube=new THREE.Group();tube.rotation.x=-Math.PI/2;ax.add(tube);
  tube.add(scLathe([[0,-.002],[.034,0],[.039,.012],[.041,.05],[.042,.1],[.0425,.165],[.046,.205],[.0505,.25],[.0525,.29],[.0525,.3],[.054,.302],[.054,.33],[.0465,.332],[.0465,.336],[0,.337]],SCM.arm,48));
  tube.add(scLathe([[.0545,.326],[.0558,.33],[.0558,.402],[.0548,.405],[.0512,.405],[.0505,.40],[.0505,.335]],SCM.armD,48));   /* pulled-out sunshade */
  {const r=scLathe([[.0002,.336],[.046,.3365],[.0468,.338],[.0002,.3395]],SCM.metal,40);tube.add(r)}
  {const l=scMesh(new THREE.SphereGeometry(.1,40,8,0,Math.PI*2,0,.47),SCM.glass);l.position.y=.341-.1;tube.add(l)}   /* the 85 mm front lens, gently domed, deep blue-green coating */
  tube.add(scLathe([[.0475,.338],[.049,.338],[.049,.343],[.0475,.343]],SCM.metal,40));
  {const f=scRibbed(.0445,.038,40,.0016,SCM.rub);f.position.y=.135;tube.add(f)}   /* knurled focus ring */
  tube.add(scLathe([[.0428,.112],[.0446,.113],[.0446,.116],[.0428,.117]],SCM.alu,40));tube.add(scLathe([[.0428,.154],[.0446,.155],[.0446,.158],[.0428,.159]],SCM.alu,40));
  {const c=scLathe([[.0435,.185],[.0475,.187],[.0475,.218],[.0435,.22]],SCM.metal,40);tube.add(c)}   /* rotating tripod collar */
  /* prism housing behind the tube and the eyepiece rising from it at 45°, pointing back and up */
  {const pr=scMesh(new THREE.SphereGeometry(1,32,20),SCM.arm);pr.scale.set(.041,.046,.05);pr.position.set(0,.008,.03);ax.add(pr);
   const nk=scLathe([[.0001,-.01],[.039,-.01],[.041,.0],[.041,.04],[.0001,.04]],SCM.arm,32);nk.rotation.x=Math.PI/2;nk.position.set(0,0,-.01);ax.add(nk);
   const bk=scMesh(new THREE.CylinderGeometry(.036,.036,.072,32),SCM.arm);bk.rotation.x=Math.PI/4;bk.position.set(0,.03,.062);ax.add(bk);
}
  const ep=new THREE.Group();ep.position.set(0,.052,.084);ep.rotation.x=Math.PI/4;ax.add(ep);   /* eyepiece: its local +Y runs up and back */
  ep.add(scLathe([[.0001,0],[.031,0],[.031,.018],[.027,.022],[.025,.028]],SCM.metal,40));
  {const z=scRibbed(.0262,.046,36,.0018,SCM.rub);z.position.y=.052;ep.add(z)}   /* zoom ring */
  ep.add(scLathe([[.0235,.075],[.0245,.076],[.0245,.08],[.0225,.082],[.0225,.093]],SCM.metal,40));
  {const z=scLathe([[.0225,.09],[.0262,.091],[.0268,.096],[.0268,.124],[.0258,.128],[.0205,.129],[.0195,.124],[.0195,.1]],SCM.rub,40);ep.add(z)}   /* twist-up rubber eyecup */
  {const l=scMesh(new THREE.CircleGeometry(.0175,32),SCM.glassE);l.rotation.x=-Math.PI/2;l.position.y=.117;ep.add(l)}
  /* zoom scale marks on the ring base */
  for(let k=0;k<6;k++){const a=-.7+k*.28,d=scMesh(new THREE.BoxGeometry(.0012,.006,.0012),SCM.alu);d.position.set(Math.sin(a)*.0312,.012,Math.cos(a)*.0312);ep.add(d)}
  /* foot with an Arca-style rail under the collar, peep sight on top */
  {const f=scMesh(new THREE.BoxGeometry(.03,.03,.03),SCM.metal);f.position.set(0,-.052,-.2);ax.add(f);const rl=scMesh(new THREE.BoxGeometry(.038,.01,.12),SCM.plate);rl.position.set(0,-.063,-.18);ax.add(rl)}
  {const sh=new THREE.Shape();sh.moveTo(-.012,0);sh.lineTo(.012,0);sh.lineTo(.006,.012);sh.lineTo(-.006,.012);sh.closePath();const g=new THREE.ExtrudeGeometry(sh,{depth:.002,bevelEnabled:false});
   const s=scMesh(g,SCM.armD);s.rotation.y=Math.PI/2;s.position.set(-.001,.0405,-.26);ax.add(s);const v=scMesh(new THREE.BoxGeometry(.003,.008,.003),SCM.red);v.position.set(0,.052,-.255);ax.add(v)}
  /* the ring of the eye position for the camera: eyecup end, along the eyepiece axis */
  return{S,eyeWorld:o=>{ep.updateWorldMatrix(true,false);return ep.localToWorld(o.set(0,.145,0))}}}
/* one carbon leg from its hinge (origin) straight down -Y for length L: three sections, two twist locks, a rubber foot */
function scLeg(L){const g=new THREE.Group(),s1=L*.44,s2=L*.34,s3=L-s1-s2+.06;
  const sec=(r,a,b,m)=>{const c=scMesh(new THREE.CylinderGeometry(r,r,b-a,14,1,true),m);c.position.y=-(a+b)/2;g.add(c)};
  sec(.0145,.02,s1,SCM.carbon);sec(.0122,s1-.02,s1+s2,SCM.carbon);sec(.0102,s1+s2-.02,L-.03,SCM.carbon);
  for(const y of [s1,s1+s2]){const k=scRibbed(.0185,.05,10,.0012,SCM.grip);k.position.y=-y+.012;g.add(k)}
  {const k=scMesh(new THREE.CylinderGeometry(.018,.017,.045,14),SCM.metal);k.position.y=-.03;g.add(k)}
  {const f=scMesh(new THREE.SphereGeometry(.019,14,8,0,Math.PI*2,0,Math.PI*.55),SCM.rub);f.rotation.x=Math.PI;f.position.y=-L+.014;g.add(f);
   const n=scMesh(new THREE.CylinderGeometry(.0125,.0185,.022,14),SCM.rub);n.position.y=-L+.026;g.add(n)}
  return g}
const SCH={apex:1.12,col:.13};   /* hinge height above the ground under the centre, centre column pulled out a little */
function scopeBuild(){if(SCOPE.root)return;const R=new THREE.Group();R.userData.noGround=true;R.name='scope';
  const legs=new THREE.Group();R.add(legs);SCOPE.legs=legs;
  /* spider: the casting the legs hinge on, the column through it, a hook below for a weight */
  {const sp=scMesh(new THREE.CylinderGeometry(.05,.056,.05,24),SCM.metal);sp.position.y=SCH.apex;R.add(sp);
   for(let k=0;k<3;k++){const a=k*Math.PI*2/3,l=scMesh(new THREE.BoxGeometry(.032,.04,.03),SCM.metal);l.position.set(Math.sin(a)*.052,SCH.apex-.005,Math.cos(a)*.052);l.rotation.y=a;R.add(l)}
   const c=scMesh(new THREE.CylinderGeometry(.0165,.0165,SCH.col+.2,16),SCM.carbon);c.position.y=SCH.apex+SCH.col/2-.1+.025;R.add(c);
   const cl=scRibbed(.026,.03,12,.0015,SCM.grip);cl.position.y=SCH.apex+.035;R.add(cl);
   const hk=scMesh(new THREE.TorusGeometry(.012,.003,6,14,Math.PI*1.4),SCM.alu);hk.position.y=SCH.apex-.19;hk.rotation.z=Math.PI*1.2;R.add(hk)}
  /* fluid video head: bowl, pan base turning with the view, tilt cradle, quick-release plate, a long pan handle */
  const hb=SCH.apex+SCH.col;{const b=scLathe([[0,0],[.042,0],[.046,.012],[.044,.028],[0,.03]],SCM.metal,32);b.position.y=hb;R.add(b);
   const lv=scMesh(new THREE.CylinderGeometry(.006,.006,.002,12),SCM.glassE);lv.position.set(.03,hb+.0295,.02);R.add(lv)}
  const pan=new THREE.Group();pan.position.y=hb+.03;R.add(pan);SCOPE.pan=pan;
  {const pb=scRibbed(.04,.034,24,.001,SCM.metal);pb.position.y=.017;pan.add(pb);
   const ar=scMesh(new THREE.BoxGeometry(.03,.05,.07),SCM.metal);ar.position.set(-.032,.055,0);pan.add(ar);
   const kn=scRibbed(.014,.012,10,.0015,SCM.grip);kn.rotation.z=Math.PI/2;kn.position.set(.046,.02,0);pan.add(kn)}
  const tilt=new THREE.Group();tilt.position.set(0,.066,0);pan.add(tilt);SCOPE.tilt=tilt;
  {const tb=scMesh(new THREE.BoxGeometry(.05,.05,.075),SCM.metal);tb.position.y=-.01;tilt.add(tb);
   const ax=scMesh(new THREE.CylinderGeometry(.02,.02,.1,20),SCM.metal);ax.rotation.z=Math.PI/2;ax.position.y=-.004;tilt.add(ax);
   const pl=scMesh(new THREE.BoxGeometry(.055,.012,.12),SCM.plate);pl.position.y=.02;tilt.add(pl);
   const lk=scMesh(new THREE.CylinderGeometry(.006,.006,.03,10),SCM.alu);lk.rotation.z=Math.PI/2;lk.position.set(.04,.018,.02);tilt.add(lk);
   /* pan handle from the cradle's side, backwards and a little down, rubber grip at the end */
   const h=new THREE.Group();h.position.set(.05,-.004,.02);h.rotation.set(.3,.42,0);tilt.add(h);
   const rod=scMesh(new THREE.CylinderGeometry(.0085,.0085,.34,12),SCM.alu);rod.rotation.x=Math.PI/2;rod.position.z=.17;h.add(rod);
   const gp=scRibbed(.0135,.13,14,.0012,SCM.grip);gp.rotation.x=Math.PI/2;gp.position.z=.29;h.add(gp);
   const cap=scMesh(new THREE.SphereGeometry(.0135,12,8),SCM.grip);cap.position.z=.355;h.add(cap)}
  const sc=scopeModel();sc.S.position.y=0;tilt.add(sc.S);SCOPE.eyeOf=sc.eyeWorld;
  R.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});R.visible=false;scene.add(R);SCOPE.root=R}
/* set it up at x,z: the legs (one forward, under the objective) reach for the ground each on its own */
function scopePlace(x,z,yaw){scopeBuild();const R=SCOPE.root,gy=groundTop(x,z);SCOPE.x=x;SCOPE.z=z;SCOPE.gy=gy;SCOPE.yaw=yaw;
  R.position.set(x,gy,z);
  const L=SCOPE.legs;while(L.children.length){const c=L.children.pop();c.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
  const hy=SCH.apex-.012,FR=.6;
  for(let k=0;k<3;k++){const a=yaw+k*Math.PI*2/3,sx=-Math.sin(a),sz=-Math.cos(a);
    const h=new THREE.Vector3(sx*.064,hy,sz*.064);
    const fx=x+sx*FR,fz=z+sz*FR,fy=groundTop(fx,fz)-gy;   /* foot's ground top, relative to the centre's */
    const f=new THREE.Vector3(sx*FR,fy+.003,sz*FR),d=f.clone().sub(h),len=d.length();
    const lg=scLeg(len);lg.position.copy(h);lg.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),d.normalize());L.add(lg)}
  L.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  R.visible=true;SCOPE.set=true;scopeAim(yaw,SCOPE.pitch)}
function scopeAim(y,p){if(!SCOPE.pan)return;SCOPE.pan.rotation.y=y;SCOPE.tilt.rotation.x=p}
function scopeEye(){scopeAim(BINO.yaw,BINO.pitch);SCOPE.root.updateMatrixWorld(true);return SCOPE.eyeOf(new THREE.Vector3())}
function scopeCan(){if(state!=='play')return'';if(CAR.on||RIDE_T||FERRY.state==='helm')return'Get out first to set up the scope';try{if(ferryG(Pl.x,Pl.z,Pl.y)!==null)return'Not on a moving deck'}catch(e){}if(Pl.air)return'';if(Pl.wet)return'Not in the water';return null}
/* look through the scope (setting it up first if it is not standing within reach), or put it down */
function scopeView(on){
  if(!on){if(BINO.on&&BINO.scope){SCOPE.yaw=BINO.yaw;SCOPE.pitch=BINO.pitch;binoToggle(false)}return}
  const why=scopeCan();if(why!==null){if(why)pop(why);return}
  if(BINO.on)binoToggle(false);
  const fw=camera.getWorldDirection(new THREE.Vector3());let yaw=Math.atan2(-fw.x,-fw.z);
  const near=SCOPE.set&&Math.hypot(Pl.x-SCOPE.x,Pl.z-SCOPE.z)<2.6;
  if(!near){/* in front of you, where the ground is about as high as where you stand; else right where you are */
    let px=Pl.x,pz=Pl.z;for(const d of [.62,.45,.3]){const x=Pl.x-Math.sin(yaw)*d,z=Pl.z-Math.cos(yaw)*d;let ok=false;try{ok=!isWater(x,z)||decksAt(x,z)}catch(e){ok=true}
      if(ok&&Math.abs(groundTop(x,z)-groundTop(Pl.x,Pl.z))<.35){px=x;pz=z;break}}
    SCOPE.pitch=0;scopePlace(px,pz,yaw);Pl.v=0}
  else yaw=SCOPE.yaw;
  BINO.scope=true;BINO.mag=SCOPE.mag;SCOPE.stand=[Pl.x,Pl.z];binoToggle(true);BINO.yaw=yaw;BINO.pitch=SCOPE.pitch;scopeUi(true)}
/* every frame: leave the eyepiece when you move off, pack it away when far, a steady view with a faint tremor */
function scopeUpdate(dt){if(!SCOPE.set)return;const d=Math.hypot(Pl.x-SCOPE.x,Pl.z-SCOPE.z);
  if(BINO.on&&BINO.scope){BINO.pitch=clamp(BINO.pitch,-.55,.6);if(SCOPE.stand&&Math.hypot(Pl.x-SCOPE.stand[0],Pl.z-SCOPE.stand[1])>1.2||scopeCan()){scopeView(false);return}}
  if(d>150&&!(BINO.on&&BINO.scope)){SCOPE.set=false;SCOPE.root.visible=false}}
/* the camera and the darker image at high power; called by binoCam */
function scopeCam(){const e=scopeEye(),m=BINO.mag,sh=.00004*m/30;return{e,sh,dim:clamp((m-40)/20,0,1)*.16}}
/* ---- the button (a scope on a tripod) beside the binoculars, and the vertical zoom slider on the right ---- */
function scopeUi(on){const b=$('scopeBtn');if(b)b.style.background=on?'#1d4ed8':'rgba(255,255,255,.92)';const z=$('scopeZoom');if(z)z.style.display=on?'block':'none';scopeZoomShow()}
function scopeZoomSet(m){m=Math.round(clamp(m,SCMIN,SCMAX));SCOPE.mag=m;if(BINO.scope)BINO.mag=m;try{localStorage.setItem('skh-scopemag',m)}catch(e){}scopeZoomShow()}
function scopeZoomShow(){const t=$('scopeThumb');if(!t)return;const f=(SCOPE.mag-SCMIN)/(SCMAX-SCMIN);t.style.bottom=`calc(${(f*100).toFixed(2)}% - 22px)`;$('scopeMagV').textContent=SCOPE.mag+'×';
  const dm=$('scopeDim');if(dm)dm.style.opacity=BINO.on&&BINO.scope?String(clamp((SCOPE.mag-40)/20,0,1)*.16):'0'}
{const b=document.createElement('button');b.id='scopeBtn';b.title='Spotting scope 25–60×85 on a tripod · T';b.setAttribute('aria-label','Spotting scope');
  b.innerHTML='<svg width="36" height="36" aria-hidden="true" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><g fill="#1f2937"><path d="M3.2 5.6l12.6-2.7.9 4.2-12.6 2.7z" fill="#3e4a3b"/><path d="M15.4 2.6l3.6-.8 1.3 5.9-3.6.8z" fill="#2f3a2e"/><path d="M3.6 5.9l-1.7.4.8 3.5 1.7-.4z"/><rect x="10.2" y="9" width="3.4" height="2.2" rx=".5"/><path d="M11.9 11.2l-5.6 10.6 1 .5 4.6-8.8 4.6 8.8 1-.5z"/><rect x="11.4" y="11" width="1" height="10.6"/></g><path d="M19.6 2.1l.8 3.7" stroke="#16343f" stroke-width=".9"/></svg>';
  b.style.cssText='position:fixed;left:calc(max(12px,env(safe-area-inset-left)) + 62px);bottom:calc(max(12px,env(safe-area-inset-bottom)) + '+(innerWidth<=600?226:286)+'px);z-index:100;display:none;align-items:center;justify-content:center;width:52px;height:52px;min-height:0;padding:0;border-radius:26px;border:0;background:rgba(255,255,255,.92);box-shadow:0 2px 6px rgba(0,0,0,.3);cursor:pointer';
  document.body.appendChild(b);b.addEventListener('pointerdown',e=>e.stopPropagation());b.onclick=e=>{e.stopPropagation();scopeView(!(BINO.on&&BINO.scope))};
  const dm=document.createElement('div');dm.id='scopeDim';dm.style.cssText='position:fixed;inset:0;z-index:4;pointer-events:none;background:#000;opacity:0;transition:opacity .2s';document.body.appendChild(dm);
  /* the zoom slider: a tall track on the right edge, a big thumb that is easy to hold, 60× at the top */
  const z=document.createElement('div');z.id='scopeZoom';
  z.style.cssText='display:none;position:fixed;right:max(22px,calc(env(safe-area-inset-right) + 14px));top:max(96px,15vh);height:min(46vh,calc(100vh - 360px));min-height:180px;width:64px;z-index:110;touch-action:none;user-select:none;-webkit-user-select:none;font:700 13px "Inter Tight",system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.8)';
  z.innerHTML='<div style="position:absolute;top:-24px;left:0;right:0;text-align:center">60×</div><div style="position:absolute;bottom:-24px;left:0;right:0;text-align:center">25×</div>'+
   '<div style="position:absolute;left:26px;top:0;bottom:0;width:12px;border-radius:6px;background:rgba(255,255,255,.28);border:2px solid rgba(255,255,255,.8);box-shadow:0 2px 8px rgba(0,0,0,.35)"></div>'+
   '<div id="scopeThumb" style="position:absolute;left:10px;width:44px;height:44px;border-radius:22px;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center"><span id="scopeMagV" style="color:#1d4ed8;text-shadow:none;font:800 13px \'Inter Tight\',system-ui,sans-serif"></span></div>';
  document.body.appendChild(z);
  let zp=null;const at=e=>{const r=z.getBoundingClientRect();scopeZoomSet(SCMIN+(SCMAX-SCMIN)*clamp((r.bottom-e.clientY)/r.height,0,1))};
  z.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();zp=e.pointerId;try{z.setPointerCapture(e.pointerId)}catch(_){}at(e)});
  z.addEventListener('pointermove',e=>{if(e.pointerId!==zp)return;e.stopPropagation();e.preventDefault();at(e)});
  const up=e=>{if(e.pointerId===zp)zp=null;e.stopPropagation()};z.addEventListener('pointerup',up);z.addEventListener('pointercancel',up);
  for(const t of ['touchstart','touchmove','click'])z.addEventListener(t,e=>e.stopPropagation(),{passive:true});
  addEventListener('wheel',e=>{if(BINO.on&&BINO.scope){scopeZoomSet(SCOPE.mag-Math.sign(e.deltaY)*(e.shiftKey?5:1));e.preventDefault();e.stopPropagation()}},{passive:false,capture:true});
  addEventListener('keydown',e=>{if((e.key==='t'||e.key==='T')&&!e.repeat&&state==='play'&&!(document.activeElement&&/INPUT|TEXTAREA/.test(document.activeElement.tagName))){scopeView(!(BINO.on&&BINO.scope));e.preventDefault()}});
  setInterval(()=>{const on=state==='play'||state==='pause',d=on?'flex':'none';if(b.style.display!==d)b.style.display=d;if(!on&&z.style.display!=='none')z.style.display='none'},250);
  scopeZoomShow()}
window.__SC={SCOPE,scopeView,scopePlace,scopeZoomSet};   /* for tests */
