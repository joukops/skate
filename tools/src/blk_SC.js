/* ================= spotting scope: a high-end angled birding scope, 25–60×85, on a carbon-fibre tripod with a fluid video head =================
   You carry it folded on your back (scope mounted, pointing up along the legs). The set-up button (tripod icon, or Y) plays the set-up:
   reach over the shoulder, swing it off the back to the front, hold it by the head while each leg's two twist locks are opened and its
   sections slide out (to the length that leg needs on this ground), then set it down while spreading the legs, level the head and step
   back. Pressed again near it, the same moves run backwards and it goes back on your back. The look button (scope icon, or T) walks you
   to the eyepiece, bends you over it (the tripod is set a little under your eye height, so you stoop), brings the view down to the
   eyecup and the magnified round image opens up from a small bright disc, as when you put your eye to a real eyepiece. Moving the stick
   or pressing look again straightens you up. If you have not set it up yet, look does the set-up first.
   The view uses the binocular machinery (BINO.on) with BINO.scope set and BINO.mag the zoom: the round eyepiece view, the bird spotting
   and quiz, the far detail in the narrow view. A vertical slider on the right sets the zoom (25× at the bottom, 60× at the top); a
   mouse wheel works too. On a tripod the view is steady: a faint tremor only, and at full zoom the smaller exit pupil dims it a touch.
   The player's arms follow the tripod by two-bone IK (shoulder and elbow), the body stoops and crouches as far as the hands must reach.
   The tripod's feet stand on the drawn ground top (groundTop), each leg at its own length, so the head is level on a slope. */
const SCOPE={st:'carried',yaw:0,pitch:0,mag:30,root:null,pan:null,tilt:null,legs:[],S:null,an:null,after:null,queue:null,b:0,off:[0,0],
  cp:new THREE.Vector3(),cq:new THREE.Quaternion(),camSaved:false,eyeUp:.4,eyeBack:.3,ov0:null};
let SCIN=null;   /* while the scope moves you, it drives the walk instead of the stick: {f: forward 0..1, raw: what the stick asked for} */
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
  const fm=new THREE.Object3D();fm.position.set(0,0,-.135);ax.add(fm);   /* where a hand rests on the focus ring */
  return{S,ep,fm,eyeWorld:o=>{ep.updateWorldMatrix(true,false);return ep.localToWorld(o.set(0,.145,0))}}}
/* one carbon leg from its hinge (origin) straight down -Y for length L: three sections, two twist locks, a rubber foot */
/* one carbon leg hanging from its hinge (origin) down -Y: an upper tube, a middle and a lower one that slide out of it, two twist locks,
   a rubber foot. Collapsed it is .535 m from hinge to sole, fully out 1.355 m. The moving parts are kept apart (userData.moves). */
const PHF=.045,LEG0=.535,LEGX=.82;
function scLegBuild(az){const g=new THREE.Group();g.rotation.order='YXZ';g.userData.moves=true;
  const up=new THREE.Group();g.add(up);
  const tube=(par,r,a,b,m)=>{const c=scMesh(new THREE.CylinderGeometry(r,r,b-a,14,1,true),m);c.position.y=-(a+b)/2;par.add(c)};
  tube(up,.0145,.02,.5,SCM.carbon);{const k=scMesh(new THREE.CylinderGeometry(.018,.017,.045,14),SCM.metal);k.position.y=-.03;up.add(k);const kb=scMesh(new THREE.BoxGeometry(.026,.03,.026),SCM.metal);kb.position.y=-.005;up.add(kb)}
  const r1=scRibbed(.0185,.05,10,.0012,SCM.grip);r1.position.y=-.488;r1.userData.moves=true;g.add(r1);
  const mid=new THREE.Group();mid.userData.moves=true;g.add(mid);tube(mid,.0122,0,.46,SCM.carbon);{const r2=scRibbed(.0165,.045,10,.0012,SCM.grip);r2.position.y=-.448;mid.add(r2)}
  const lo=new THREE.Group();lo.userData.moves=true;g.add(lo);tube(lo,.0102,0,.445,SCM.carbon);
  {const f=scMesh(new THREE.SphereGeometry(.019,14,8,0,Math.PI*2,0,Math.PI*.55),SCM.rub);f.rotation.x=Math.PI;f.position.y=-.456;lo.add(f);
   const n=scMesh(new THREE.CylinderGeometry(.0125,.0185,.022,14),SCM.rub);n.position.y=-.445;lo.add(n)}
  g.position.set(-Math.sin(az)*.064,-.012,-Math.cos(az)*.064);
  return{g,up,r1,mid,lo,az}}
function scLegSet(L,e,phi,t1,t2){const d2=Math.min(e,.42),d3=clamp(e-.42,0,.4);L.mid.position.y=-(.04+d2);L.lo.position.y=L.mid.position.y-.02-d3;L.r1.rotation.y=t1||0;L.mid.rotation.y=t2||0;L.g.rotation.set(phi,L.az,0)}
/* the foot's sole, in the tripod's own frame (origin at the hinge) */
function scFootLocal(L,e,phi,o){const l=LEG0+e;return o.set(-Math.sin(L.az)*(.064+l*Math.sin(phi)),-.012-l*Math.cos(phi),-Math.cos(L.az)*(.064+l*Math.sin(phi)))}
const SCH={col:.1};
function scopeBuild(){if(SCOPE.root)return;const R=new THREE.Group();R.userData.noGround=true;R.name='scope';
  /* spider (the casting the legs hinge on), the centre column through it, a hook under it for a weight */
  {const sp=scMesh(new THREE.CylinderGeometry(.05,.056,.05,24),SCM.metal);R.add(sp);
   for(let k=0;k<3;k++){const a=k*Math.PI*2/3,l=scMesh(new THREE.BoxGeometry(.032,.04,.03),SCM.metal);l.position.set(-Math.sin(a)*.052,-.005,-Math.cos(a)*.052);l.rotation.y=a;R.add(l)}
   const c=scMesh(new THREE.CylinderGeometry(.0165,.0165,SCH.col+.2,16),SCM.carbon);c.position.y=SCH.col/2-.1+.025;R.add(c);
   const cl=scRibbed(.026,.03,12,.0015,SCM.grip);cl.position.y=.035;R.add(cl);
   const hk=scMesh(new THREE.TorusGeometry(.012,.003,6,14,Math.PI*1.4),SCM.alu);hk.position.y=-.19;hk.rotation.z=Math.PI*1.2;R.add(hk)}
  /* fluid video head: bowl with a bubble level, pan base (turns with the view), tilt cradle, quick-release plate, long pan handle */
  const hb=SCH.col;{const b=scLathe([[0,0],[.042,0],[.046,.012],[.044,.028],[0,.03]],SCM.metal,32);b.position.y=hb;R.add(b);
   const lv=scMesh(new THREE.CylinderGeometry(.006,.006,.002,12),SCM.glassE);lv.position.set(.03,hb+.0295,.02);R.add(lv)}
  const pan=new THREE.Group();pan.position.y=hb+.03;pan.userData.moves=true;R.add(pan);SCOPE.pan=pan;
  {const pb=scRibbed(.04,.034,24,.001,SCM.metal);pb.position.y=.017;pan.add(pb);
   const ar=scMesh(new THREE.BoxGeometry(.03,.05,.07),SCM.metal);ar.position.set(-.032,.055,0);pan.add(ar);
   const kn=scRibbed(.014,.012,10,.0015,SCM.grip);kn.rotation.z=Math.PI/2;kn.position.set(.046,.02,0);pan.add(kn)}
  const tilt=new THREE.Group();tilt.position.set(0,.066,0);tilt.userData.moves=true;pan.add(tilt);SCOPE.tilt=tilt;
  {const tb=scMesh(new THREE.BoxGeometry(.05,.05,.075),SCM.metal);tb.position.y=-.01;tilt.add(tb);
   const ax=scMesh(new THREE.CylinderGeometry(.02,.02,.1,20),SCM.metal);ax.rotation.z=Math.PI/2;ax.position.y=-.004;tilt.add(ax);
   const pl=scMesh(new THREE.BoxGeometry(.055,.012,.12),SCM.plate);pl.position.y=.02;tilt.add(pl);
   const lk=scMesh(new THREE.CylinderGeometry(.006,.006,.03,10),SCM.alu);lk.rotation.z=Math.PI/2;lk.position.set(.04,.018,.02);tilt.add(lk);
   const h=new THREE.Group();h.position.set(.05,-.004,.02);h.rotation.set(.3,.42,0);tilt.add(h);
   const rod=scMesh(new THREE.CylinderGeometry(.0085,.0085,.34,12),SCM.alu);rod.rotation.x=Math.PI/2;rod.position.z=.17;h.add(rod);
   const gp=scRibbed(.0135,.13,14,.0012,SCM.grip);gp.rotation.x=Math.PI/2;gp.position.z=.29;h.add(gp);
   const cap=scMesh(new THREE.SphereGeometry(.0135,12,8),SCM.grip);cap.position.z=.355;h.add(cap);
   const gm=new THREE.Object3D();gm.position.z=.29;h.add(gm);SCOPE.gripM=gm}
  const sc=scopeModel();tilt.add(sc.S);SCOPE.eyeOf=sc.eyeWorld;SCOPE.ep=sc.ep;SCOPE.focusM=sc.fm;
  SCOPE.legs=[0,1,2].map(k=>{const L=scLegBuild(k*Math.PI*2/3);R.add(L.g);return L});
  R.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  if(typeof mergeGroup==='function'){mergeGroup(R);mergeGroup(pan);mergeGroup(tilt);for(const L of SCOPE.legs){mergeGroup(L.up);mergeGroup(L.mid);mergeGroup(L.lo)}}   /* ~40 draws instead of ~150 */
  scene.add(R);SCOPE.root=R;
  try{SCOPE.harness=scHarness();torso.add(SCOPE.harness);if(typeof mergeGroup==='function')mergeGroup(SCOPE.harness)}catch(e){console.warn('harness',e)}
  /* how high the eye at the eyepiece is above the hinge, and how far behind it (head level) */
  R.position.set(0,0,0);R.quaternion.identity();pan.rotation.set(0,0,0);tilt.rotation.set(0,0,0);for(const L of SCOPE.legs)scLegSet(L,0,PHF);R.updateMatrixWorld(true);
  const e=SCOPE.eyeOf(new THREE.Vector3());SCOPE.eyeUp=e.y;SCOPE.eyeBack=e.z;scCarryHead()}
function scCarryHead(){SCOPE.pan.rotation.set(0,0,0);SCOPE.tilt.rotation.set(1.45,0,0)}   /* folded: the scope tipped up along the column */
function scopeAim(y,p){if(!SCOPE.pan||!SCOPE.S)return;SCOPE.pan.rotation.y=y-SCOPE.S.Y;SCOPE.tilt.rotation.x=p}
function scopeEye(){scopeAim(BINO.yaw,BINO.pitch);SCOPE.root.updateMatrixWorld(true);return SCOPE.eyeOf(new THREE.Vector3())}
/* ---- on your back: the folded tripod across the back, head up by the right shoulder ---- */
const _scQ=new THREE.Quaternion(),_scQ2=new THREE.Quaternion(),_scV=new THREE.Vector3(),_scV2=new THREE.Vector3(),_scE=new THREE.Euler(),UPY=new THREE.Vector3(0,1,0);
const SCCARRY={p:new THREE.Vector3(.01,.36,.172),q:new THREE.Quaternion().setFromEuler(new THREE.Euler(.06,0,-.14))};   /* close to the back, nearly upright, head by the right shoulder */
/* the carrying harness (a scope backpack): padded shoulder straps over both shoulders and down the chest, a chest strap with a buckle,
   webbing round the waist to the bottom of the legs, cradles where it holds the tripod. Built in the torso's frame (face to -z), shown
   while the tripod is on your back. */
const SCHX=1.1,SCHZB=1.14,SCHZF=1.2;   /* over the shirt (the guy's overshirt is wider than the torso) */
function scRibbon(pts,w,th,mat,cx){const C=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0]*SCHX,p[1],p[2]*(p[2]>0?SCHZB:SCHZF))));const N=Math.max(16,pts.length*8),P=[],I=[];
  for(let i=0;i<=N;i++){const u=i/N,p=C.getPointAt(u),t=C.getTangentAt(u),n=new THREE.Vector3(p.x-(cx||0),0,p.z/.66/.66).normalize(),sd=new THREE.Vector3().crossVectors(t,n).normalize(),wi=typeof w==='function'?w(u):w,tk=typeof th==='function'?th(u):th;
    for(const[a,b]of [[-1,0],[1,0],[1,1],[-1,1]]){const q=p.clone().addScaledVector(sd,a*wi/2).addScaledVector(n,b*tk);P.push(q.x,q.y,q.z)}}
  for(let i=0;i<N;i++)for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4,c=a+4,d=b+4;I.push(a,c,b,b,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;return m}
function scHarness(){const H=new THREE.Group();H.name='scopeHarness';const web=SCM.grip,pad=SCM.armD,buck=SCM.metal;
  const hL=new THREE.Group(),hR=new THREE.Group(),hC=new THREE.Group();for(const g of [hL,hR,hC]){g.userData.moves=true;H.add(g)}SCOPE.hL=hL;SCOPE.hR=hR;SCOPE.hC=hC;
  for(const s of [-1,1]){const HS=s<0?hL:hR;
    /* shoulder strap: from the tripod's upper cradle, up the back, over the shoulder (padded), down the chest to the waist */
    HS.add(scRibbon([[s*.035,.40,.172],[s*.08,.49,.142],[s*.105,.575,.075],[s*.112,.607,-.005],[s*.112,.565,-.088],[s*.116,.46,-.118],[s*.12,.33,-.116],[s*.128,.2,-.108],[s*.14,.11,-.098]],u=>u>.15&&u<.62?.056:.04,u=>u>.15&&u<.62?.014:.006,pad));
    /* waist webbing: round the side to the bottom of the legs at the back */
    HS.add(scRibbon([[s*.14,.11,-.098],[s*.165,.085,-.035],[s*.162,.075,.045],[s*.12,.075,.12],[s*.04,.09,.178]],.034,.005,web));
    /* the strap's ladder buckle on the chest */
    const b=scMesh(new THREE.BoxGeometry(.044,.026,.008),buck);b.position.set(s*.126*SCHX,.24,-.122*SCHZF-.004);b.rotation.y=s*.25;HS.add(b)}
  /* chest strap with a side-release buckle */
  hC.add(scRibbon([[-.116,.43,-.12],[-.06,.435,-.133],[0,.436,-.136],[.06,.435,-.133],[.116,.43,-.12]],.022,.004,web,0));
  {const b=scMesh(new THREE.BoxGeometry(.04,.024,.012),SCM.rub);b.position.set(0,.436,-.14*SCHZF);hC.add(b)}
  /* cradles round the folded legs (upper and lower) */
  for(const y of [.4,.1]){const c=scMesh(new THREE.TorusGeometry(.05,.009,6,18),web);c.rotation.x=Math.PI/2;c.position.set(.01+(y-.36)*-.14,y,.176);c.scale.set(1,.8,1);H.add(c)}
  H.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});if(typeof mergeGroup==='function')for(const g of [hL,hR,hC])mergeGroup(g);return H}
/* taking the pack off: the chest strap unclipped, the left strap slipped off, then the pack swings round the right shoulder to the front */
const SCPIV=new THREE.Vector3(.17,.5,.02),SCPIVL=new THREE.Vector3(-.08,.49,.142),_scQs=new THREE.Quaternion(),_scVs=new THREE.Vector3(),ZAX=new THREE.Vector3(0,0,1);
const scSwing=t=>Math.PI*.95*smt(.9,TSA,t),scSlip=t=>.95*smt(.45,.9,t);
function scSwingLocal(th,p,q){_scQs.setFromAxisAngle(UPY,th);p.copy(SCCARRY.p).sub(SCPIV).applyQuaternion(_scQs).add(SCPIV);p.y+=Math.sin(th)*.06;q.copy(_scQs).multiply(SCCARRY.q)}
function scCarryXf(p,q,th){torso.updateWorldMatrix(true,false);scSwingLocal(th||0,p,q);torso.localToWorld(p);torso.getWorldQuaternion(_scQ2).multiply(q);q.copy(_scQ2)}
/* the harness follows: the whole of it swings with the pack, the left strap first slips off its shoulder (turned outward about a point at the top of the back) */
function scHarnessAt(t){const H=SCOPE.harness;if(!H)return;const th=scSwing(t),f=scSlip(t);
  H.quaternion.setFromAxisAngle(UPY,th);H.position.copy(SCPIV).sub(_scVs.copy(SCPIV).applyQuaternion(H.quaternion));H.position.y+=Math.sin(th)*.06;
  const L=SCOPE.hL;L.quaternion.setFromAxisAngle(ZAX,f);L.position.copy(SCPIVL).sub(_scVs.copy(SCPIVL).applyQuaternion(L.quaternion));
  SCOPE.hC.visible=t<.42}
const smt=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
/* ---- the set-up, as a function of time t (0..TSET); the pack-up plays it backwards ---- */
const TSA=1.5,TSB=2.1,TSC=TSB+2.7,TSD=TSC+.9,TSE=TSD+.6,TSET=TSE+.45;   /* off the back | lift to the front | legs out | set down | head | let go */
function scTripodAt(t){const S=SCOPE.S,R=SCOPE.root;if(!S)return;
  const kB=smt(TSA,TSB,t),kD=smt(TSC,TSD,t),kE=smt(TSD,TSE,t),phi=PHF+(S.phi-PHF)*kD;scHarnessAt(t);
  for(let k=0;k<3;k++){const L=SCOPE.legs[k],u=clamp((t-(TSB+.9*k))/.9,0,1),e1=Math.min(S.e[k],.42),e2=S.e[k]-e1;
    scLegSet(L,e1*smt(.25,.5,u)+e2*smt(.5,.8,u),phi,.9*(smt(.1,.25,u)-smt(.85,1,u)),.9*(smt(.42,.5,u)-smt(.8,.9,u)))}
  SCOPE.pan.rotation.set(0,0,0);SCOPE.tilt.rotation.set(1.45*(1-kE),0,0);
  const qU=_scQ2.setFromAxisAngle(UPY,S.Y);
  if(kB<1){scCarryXf(_scV,_scQ,scSwing(t));const hp=_scV2.set(S.hc[0],S.hold,S.hc[1]);R.position.lerpVectors(_scV,hp,kB);R.position.y+=Math.sin(Math.PI*kB)*.08;R.quaternion.copy(_scQ).slerp(qU,kB)}
  else{const x=S.hc[0]+(S.c[0]-S.hc[0])*kD,z=S.hc[1]+(S.c[1]-S.hc[1])*kD;let y=S.hold+(S.H-S.hold)*kD;
    for(let k=0;k<3;k++)y=Math.max(y,S.gk[k]+.012+(LEG0+S.e[k])*Math.cos(phi));   /* never a foot into the ground while the legs spread */
    R.position.set(x,y,z);R.quaternion.copy(qU)}}
/* where the hands go during the set-up: [left, right] in world space, and how much the arms follow them */
const _scH=[new THREE.Vector3(),new THREE.Vector3()],_scA=new THREE.Vector3(),_scB=new THREE.Vector3();
function scRootPt(x,y,z,o){return SCOPE.root.localToWorld(o.set(x,y,z))}
function scHandsAt(t){const R=SCOPE.root;R.updateMatrixWorld(true);const[hl,hr]=_scH;let w=1;
  if(t<TSA){const Hn=SCOPE.harness;Hn.updateWorldMatrix(true,true);w=smt(0,.3,t);
    if(t<.45){torso.localToWorld(hl.set(-.03,.436,-.16));torso.localToWorld(hr.set(.03,.436,-.16))}   /* unclip the chest strap */
    else{SCOPE.hR.localToWorld(hr.set(.13,.43,-.14));
      if(t<.9){const u=smt(.45,.62,t);SCOPE.hL.localToWorld(_scA.set(-.13,.5,-.14));torso.localToWorld(_scB.set(-.03,.436,-.16));hl.lerpVectors(_scB,_scA,u)}   /* thumb under the left strap, push it off the shoulder */
      else{const L=SCOPE.legs[2];L.g.localToWorld(_scA.set(0,-.28,0));SCOPE.hL.localToWorld(_scB.set(-.16,.42,-.06));hl.lerpVectors(_scB,_scA,smt(.9,1.3,t))}}}   /* reach round for the pack as it comes */
  else if(t<TSB){scRootPt(-.05,-.22,.05,hl);scRootPt(.05,0,.06,hr)}
  else if(t<TSC){scRootPt(-.06,-.02,.06,hl);const k=Math.min(2,Math.floor((t-TSB)/.9)),u=(t-TSB-.9*k)/.9,L=SCOPE.legs[k];
    const p1=L.g.localToWorld(_scA.set(0,-.488,0)),p2=L.mid.localToWorld(_scB.set(0,-.448,0)),hold=scRootPt(.05,0,.06,hr.clone());
    hr.copy(p1).lerp(p2,smt(.38,.46,u));if(u<.12)hr.lerpVectors(hold,p1,smt(0,.12,u));else if(u>.9)hr.lerp(hold,smt(.9,1,u))}
  else if(t<TSD){scRootPt(-.06,0,.05,hl);scRootPt(.06,0,.05,hr)}
  else{SCOPE.focusM.getWorldPosition(hl);SCOPE.gripM.getWorldPosition(hr);w=1-smt(TSE,TSET,t)}
  return w}
/* ---- the body: stoop (torso forward), crouch (hips and knees), head; then the arms by IK ---- */
const LS=-1;   /* torso.rotation.x below zero leans forward (the face looks to -z) */
const _qa=new THREE.Quaternion(),_qk=new THREE.Quaternion();
function scBody(lean,crouch,headP){if(!(lean||crouch||headP))return;
  pelvis.position.y-=.86*(1-Math.cos(crouch));pelvis.position.z+=.16*Math.sin(lean);
  hipL.rotation.x+=crouch+lean*.25;hipR.rotation.x+=crouch+lean*.25;knL.rotation.x-=2*crouch;knR.rotation.x-=2*crouch;
  torso.rotation.x+=LS*lean*.82;head.rotation.x+=LS*headP;
  sk.updateMatrixWorld(true);const sq=sk.getWorldQuaternion(_qa);for(let i=0;i<2;i++){const f=ANK[i];if(!f)continue;const kq=f.parent.getWorldQuaternion(_qk);f.quaternion.copy(kq.invert()).multiply(sq)}}   /* feet stay flat on the ground */
const _ik={t:new THREE.Vector3(),v:new THREE.Vector3(),h:new THREE.Vector3(),e:new THREE.Vector3(),p:new THREE.Vector3(),c:new THREE.Vector3(),q:new THREE.Quaternion(),q2:new THREE.Quaternion()};
function scArm(sh,el,side,tw,w){if(!(w>0))return;const I=_ik;torso.updateWorldMatrix(true,false);const T=torso.worldToLocal(I.t.copy(tw)),S=sh.position,v=I.v.subVectors(T,S);
  const l1=.28,l2=.29,d=clamp(v.length(),.12,l1+l2-.004),cg=clamp((l1*l1+l2*l2-d*d)/(2*l1*l2),-1,1),b=Math.PI-Math.acos(cg);
  const h=I.h.set(0,-l1-l2*Math.cos(b),-l2*Math.sin(b)).normalize(),vn=v.normalize(),q=I.q.setFromUnitVectors(h,vn);
  const e1=I.e.set(0,-1,0).applyQuaternion(q),P=I.p.set(side*.7,T.y>S.y+.05?.7:-.7,.35).normalize();   /* elbows out and down (up when reaching over the shoulder) */
  e1.addScaledVector(vn,-e1.dot(vn));P.addScaledVector(vn,-P.dot(vn));
  if(e1.lengthSq()>1e-6&&P.lengthSq()>1e-6){e1.normalize();P.normalize();let a=Math.acos(clamp(e1.dot(P),-1,1));if(I.c.crossVectors(e1,P).dot(vn)<0)a=-a;q.premultiply(I.q2.setFromAxisAngle(vn,a))}
  sh.quaternion.slerp(q,w);el.rotation.set(el.rotation.x+(b-el.rotation.x)*w,el.rotation.y*(1-w),el.rotation.z*(1-w))}
function scArms(hl,hr,w){if(!(w>0))return;scArm(shL,elL,-1,hl,w);scArm(shR,elR,1,hr,w)}
/* stoop as far as the lower hand must reach */
function scReach(dt,hl,hr,w){const low=Math.min(hl.y,hr.y)-(Pl.visY===null?Pl.y:Pl.visY),want=clamp((1.0-low)/.72,0,1)*w;SCOPE.rb=(SCOPE.rb||0)+(want-(SCOPE.rb||0))*Math.min(1,dt*6);return SCOPE.rb}
/* ---- the eye at the eyepiece: how far to stoop, and where to stand ---- */
function scEyeLocal(o){return head.localToWorld(o.set(0,.182,-.085))}
function scSave(){return[pelvis.position.clone(),hipL.quaternion.clone(),hipR.quaternion.clone(),knL.quaternion.clone(),knR.quaternion.clone(),torso.quaternion.clone(),head.quaternion.clone(),shL.quaternion.clone(),shR.quaternion.clone(),elL.quaternion.clone(),elR.quaternion.clone()]}
function scRestore(s){pelvis.position.copy(s[0]);hipL.quaternion.copy(s[1]);hipR.quaternion.copy(s[2]);knL.quaternion.copy(s[3]);knR.quaternion.copy(s[4]);torso.quaternion.copy(s[5]);head.quaternion.copy(s[6]);if(s[7]){shL.quaternion.copy(s[7]);shR.quaternion.copy(s[8]);elL.quaternion.copy(s[9]);elR.quaternion.copy(s[10])}}
function scBendPose(b){scBody(.95*b,.2*b,.25*b)}
function scEyeSolve(){const yaw=BINO.yaw,ew=scopeEye(),sv=scSave();sk.quaternion.setFromAxisAngle(UPY,yaw);
  const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);let b=0,off=[0,0],gS=Pl.y;
  for(let it=0;it<3;it++){const rel=ew.y-gS;let lo=0,hi=1;
    const at=bb=>{scRestore(sv);scBendPose(bb);sk.updateMatrixWorld(true);const e=scEyeLocal(_scV);return e};
    for(let i=0;i<14;i++){const m=(lo+hi)/2,e=at(m);if(e.y-sk.position.y>rel)lo=m;else hi=m}
    b=(lo+hi)/2;const e=at(b),dx=e.x-sk.position.x,dz=e.z-sk.position.z;off=[dx*fx+dz*fz,dx*rx+dz*rz];
    const sx=ew.x-fx*off[0]-rx*off[1],sz=ew.z-fz*off[0]-rz*off[1];try{gS=G(sx,sz,Pl.y+.6)}catch(e){}}
  scRestore(sv);sk.quaternion.setFromAxisAngle(UPY,Pl.yaw);SCOPE.b=b;SCOPE.off=off}
function scStandSpot(yaw){const ew=scopeEye(),fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw),o=SCOPE.off;return[ew.x-fx*o[0]-rx*o[1],ew.z-fz*o[0]-rz*o[1]]}
function scEyeStand(){sk.updateMatrixWorld(true);return scEyeLocal(_scV).y-(Pl.visY===null?Pl.y:Pl.visY)}
function scopeCan(){if(state!=='play')return'';if(CAR.on||RIDE_T||FERRY.state==='helm')return'Get out first to set up the scope';try{if(ferryG(Pl.x,Pl.z,Pl.y)!==null)return'Not on a moving deck'}catch(e){}if(Pl.air)return'';if(Pl.wet)return'Not in the water';return null}
/* ---- start the set-up where you stand: the tripod goes .8 m in front of you; legs sized to the ground under each foot ---- */
function scopeSetup(){const why=scopeCan();if(why!==null){if(why)pop(why);return false}
  if(RIDE!=='walk'){SCOPE.queue='setup';try{goWalk()}catch(e){}return true}
  scopeBuild();const Y=Pl.yaw,fx=-Math.sin(Y),fz=-Math.cos(Y),g0=Pl.y;let c=null;
  for(const d of [.8,.7,.6]){const x=Pl.x+fx*d,z=Pl.z+fz*d;let ok=false;try{ok=!isWater(x,z)||!!decksAt(x,z)}catch(e){ok=true}if(ok&&Math.abs(groundTop(x,z)-g0)<.45){c=[x,z];break}}
  if(!c){pop('No room for the tripod here');return false}
  const es=clamp(scEyeStand(),1.45,1.85),phi=.36,legs=SCOPE.legs,qU=_scQ2.setFromAxisAngle(UPY,Y),gy=groundTop(c[0],c[1]);
  let H=clamp(g0+es-.2-SCOPE.eyeUp,gy+.62,gy+1.28);const e=[0,0,0],gk=[0,0,0];
  const foot=(k,ek)=>{const f=scFootLocal(legs[k],ek,phi,_scV).applyQuaternion(qU);return[c[0]+f.x,c[1]+f.z]};
  for(let pass=0;pass<2;pass++){for(let k=0;k<3;k++){let L=1;for(let i=0;i<4;i++){const f=foot(k,clamp(L-LEG0,0,LEGX));gk[k]=groundTop(f[0],f[1]);L=(H-.012-gk[k])/Math.cos(phi)}e[k]=clamp(L-LEG0,0,LEGX)}
    let need=-1e9;for(let k=0;k<3;k++)need=Math.max(need,gk[k]+.012+(LEG0+e[k])*Math.cos(phi));H=need}   /* a leg that cannot reach lower lifts the head: every foot on the ground, none in it */
  const hc=[Pl.x+fx*.5,Pl.z+fz*.5],gh=groundTop(hc[0],hc[1]);let hold=g0+1.18;for(let k=0;k<3;k++)hold=Math.max(hold,gh+.12+LEG0+e[k]);
  SCOPE.S={P:[Pl.x,Pl.z],Y,c,hc,gy,H,phi,e,gk,hold};SCOPE.st='anim';SCOPE.an={k:'setup',t:0,dir:1};SCOPE.yaw=Y;SCOPE.pitch=0;SCOPE.rb=0;return true}
function scopePack(){const S=SCOPE.S;if(!S||SCOPE.st!=='standing')return;const d=Math.hypot(Pl.x-S.P[0],Pl.z-S.P[1]);
  if(Math.hypot(Pl.x-S.c[0],Pl.z-S.c[1])>2.2){pop('Walk up to your scope first ('+Math.round(Math.hypot(Pl.x-S.c[0],Pl.z-S.c[1]))+' m)');return}const why=scopeCan();if(why){pop(why);return}if(why==='')return;
  if(RIDE!=='walk'){SCOPE.queue='pack';try{goWalk()}catch(e){}return}
  SCOPE.st='anim';SCOPE.an={k:'pack',ph:'walk',to:S.P,yaw:S.Y,t:TSET,wt:0};SCOPE.rb=0}
/* ---- look: walk to the eyepiece, stoop to it, the view goes in ---- */
function scopeLook(){const why=scopeCan();if(why!==null){if(why)pop(why);return}
  if(SCOPE.st==='carried'){if(scopeSetup())SCOPE.after='look';return}
  if(SCOPE.st!=='standing')return;if(RIDE!=='walk'){SCOPE.queue='look';try{goWalk()}catch(e){}return}
  const dc=Math.hypot(Pl.x-SCOPE.S.c[0],Pl.z-SCOPE.S.c[1]);if(dc>2.2){pop('Walk up to your scope first ('+Math.round(dc)+' m)');return}
  if(BINO.on)binoToggle(false);
  BINO.yaw=SCOPE.yaw;BINO.pitch=SCOPE.pitch;scEyeSolve();SCOPE.st='anim';SCOPE.an={k:'look',ph:'walk',to:scStandSpot(SCOPE.yaw),yaw:SCOPE.yaw,t:0,wt:0}}
function scopeUnlook(){if(SCOPE.st!=='eye')return;SCOPE.yaw=BINO.yaw;SCOPE.pitch=BINO.pitch;SCOPE.st='anim';SCOPE.an={k:'unlook',ph:'shrink',t:0}}
/* straight out of the eyepiece (switching to the binoculars, a crash, the water) */
function scopeQuit(){if(SCOPE.st==='eye'||SCOPE.an&&(SCOPE.an.k==='look'||SCOPE.an.k==='unlook')){SCOPE.yaw=BINO.on&&BINO.scope?BINO.yaw:SCOPE.yaw;SCOPE.pitch=BINO.on&&BINO.scope?BINO.pitch:SCOPE.pitch;if(BINO.on&&BINO.scope)binoToggle(false);scCircle(1);SCOPE.st='standing';SCOPE.an=null;SCOPE.camSaved=false;SCIN=null;scopeAim(SCOPE.yaw,SCOPE.pitch)}}
/* the binocular button: from the eyepiece straight to the binoculars; not while the tripod is being set up or packed */
function scBinoOk(){if(SCOPE.st==='eye'||SCOPE.an&&(SCOPE.an.k==='look'||SCOPE.an.k==='unlook')){scopeQuit();return true}return SCOPE.st!=='anim'}
function scopeView(on){if(on)scopeLook();else scopeUnlook()}
/* the round eyepiece field opening from a small bright disc (f 0..1) */
function scCircle(f){const o=$('binoOv');if(!o)return;if(SCOPE.ov0===null)SCOPE.ov0=o.style.background;if(f>=1){o.style.background=SCOPE.ov0;return}
  const R=Math.min(innerWidth,innerHeight)*.46*Math.max(.02,f);o.style.background=`radial-gradient(circle at 50% 50%,rgba(0,0,0,0) 0,rgba(0,0,0,0) ${Math.max(0,R-14*f-2)}px,rgba(0,0,0,.55) ${Math.max(.5,R-4*f-1)}px,#000 ${R}px)`;o.style.display='block'}
/* the tripod on the ground is solid: you cannot walk through its legs, column or scope (the hit test of blocked()) */
function scopeHit(x,z){const R=SCOPE.root,S=SCOPE.S;if(!R||!S||SCOPE.st==='carried'||SCOPE.st==='eye')return false;const an=SCOPE.an;if(an&&an.k==='setup'&&an.t<TSC||an&&an.k==='pack'&&an.ph!=='walk'&&an.t<TSC)return false;
  const cx=R.position.x,cz=R.position.z,dc=Math.hypot(x-cx,z-cz);if(dc>1.6)return false;if(dc<.2)return true;
  R.updateMatrixWorld(true);for(const L of SCOPE.legs){L.lo.localToWorld(_scA.set(0,-.47,0));const ax=_scA.x-cx,az=_scA.z-cz,l2=ax*ax+az*az||1,t=clamp(((x-cx)*ax+(z-cz)*az)/l2,0,1);if(Math.hypot(x-cx-ax*t,z-cz-az*t)<.17)return true}
  const e=SCOPE.eyeOf(_scA);if(Math.hypot(x-e.x,z-e.z)<.14)return true;return false}
/* walking you to a spot (the stick is not yours meanwhile), round the tripod rather than through it, then turning you to face it */
function scWalkTo(dt,an){let tx=an.to[0],tz=an.to[1];const R=SCOPE.root;
  if(R&&SCOPE.S&&SCOPE.st!=='carried'){const cx=R.position.x,cz=R.position.z,ux=tx-Pl.x,uz=tz-Pl.z,l2=ux*ux+uz*uz||1,t=clamp(((cx-Pl.x)*ux+(cz-Pl.z)*uz)/l2,0,1),qx=Pl.x+ux*t-cx,qz=Pl.z+uz*t-cz,q=Math.hypot(qx,qz);
    if(q<.75&&t>0&&t<1&&Math.hypot(tx-Pl.x,tz-Pl.z)>.4){const px=Pl.x-cx,pz=Pl.z-cz,pl=Math.hypot(px,pz)||1;let sx=-pz/pl,sz=px/pl;if(sx*ux+sz*uz<0){sx=-sx;sz=-sz}const r=Math.max(1.0,pl*.8);tx=cx+(px/pl)*r*.35+sx*r;tz=cz+(pz/pl)*r*.35+sz*r}}   /* a waypoint beside it */
  const dx=tx-Pl.x,dz=tz-Pl.z,d=Math.hypot(dx,dz),dT=Math.hypot(an.to[0]-Pl.x,an.to[1]-Pl.z);an.wt+=dt;
  if(dT>.09&&an.wt<8){const want=Math.atan2(-dx,-dz);let dy=Math.atan2(Math.sin(want-Pl.yaw),Math.cos(want-Pl.yaw));if(d<.35&&Math.abs(dy)>1.8){SCIN.f=-.35;return false}   /* a step back is shorter than turning round */
    Pl.yaw+=clamp(dy,-dt*5,dt*5);SCIN.f=Math.abs(dy)<.5?clamp(d*1.6,.22,.75):0;return false}
  SCIN.f=0;Pl.v=0;if(dT<=.3){Pl.x=an.to[0];Pl.z=an.to[1]}let dy=Math.atan2(Math.sin(an.yaw-Pl.yaw),Math.cos(an.yaw-Pl.yaw));Pl.yaw+=clamp(dy,-dt*4,dt*4);return Math.abs(dy)<.02}
/* ---- every frame, before the player moves: put the camera back, hold the stick ---- */
function scopePre(dt){if(SCOPE.poseSave){scRestore(SCOPE.poseSave);SCOPE.poseSave=null}   /* the walk animation eases from its own pose, not from ours */
  if(SCOPE.camSaved){camera.position.copy(SCOPE.cp);camera.quaternion.copy(SCOPE.cq);SCOPE.camSaved=false}
  if(state==='play'&&!SCOPE.root)scopeBuild();
  if(SCOPE.queue&&RIDE==='walk'&&!SWITCH){const q=SCOPE.queue;SCOPE.queue=null;if(q==='setup')scopeSetup();else if(q==='pack')scopePack();else scopeLook()}
  const busy=SCOPE.st==='anim'||SCOPE.st==='eye';SCIN=busy?(SCIN||{f:0,raw:0}):null;if(busy){inp.jump=false;if(!(SCOPE.an&&SCOPE.an.ph==='walk'))SCIN.f=0}}
/* ---- every frame, after the body is posed and the camera placed ---- */
function scopeUpdate(dt){const R=SCOPE.root;if(!R)return;const an=SCOPE.an;
  if(SCOPE.harness){const on=SCOPE.st==='carried'||!!an&&(an.k==='setup'||an.k==='pack')&&an.t<TSA;if(SCOPE.harness.visible!==on)SCOPE.harness.visible=on}   /* the straps go with the tripod */
  if(SCOPE.st==='carried'){scCarryHead();scHarnessAt(0);for(const L of SCOPE.legs)scLegSet(L,0,PHF);scCarryXf(R.position,R.quaternion);R.visible=sk.visible&&!Pl.swim;return}
  R.visible=true;if(SCOPE.st==='anim'&&!SCOPE.poseSave)SCOPE.poseSave=scSave();
  if((SCOPE.st==='anim'||SCOPE.st==='eye')&&scopeCan()){const k=an&&an.k;scopeQuit();if(k==='setup'||k==='pack'){SCOPE.an=null;SCIN=null;if(k==='pack'||SCOPE.st==='anim'&&an.t<TSC)SCOPE.st='carried';else{scTripodAt(TSET);SCOPE.st='standing'}}return}
  if(SCOPE.st==='standing'){const S=SCOPE.S;if(Math.hypot(Pl.x-S.c[0],Pl.z-S.c[1])>150){SCOPE.st='carried'}return}   /* left far behind: it is back on your back (packed by a helper) */
  if(SCOPE.st==='eye'){if(SCIN&&SCIN.raw>.5){scopeUnlook();return}const sp=scStandSpot(BINO.yaw);Pl.x=sp[0];Pl.z=sp[1];Pl.yaw=BINO.yaw;Pl.v=0;SCOPE.yaw=BINO.yaw;SCOPE.pitch=BINO.pitch;BINO.pitch=clamp(BINO.pitch,-.55,.6);scCamSave();return}
  if(!an)return;
  if(an.k==='setup'||an.k==='pack'){
    if(an.k==='pack'&&an.ph==='walk'){if(!scWalkTo(dt,an))return;an.ph='run';SCOPE.pitch=0}
    an.t=clamp(an.t+dt*(an.k==='pack'?-1:1),0,TSET);
    scTripodAt(an.t);const w=scHandsAt(an.t),b=scReach(dt,_scH[0],_scH[1],w);scBody(.95*b,.5*b*b,.15*b);scArms(_scH[0],_scH[1],w);
    if(an.k==='setup'&&an.t>=TSET){SCOPE.st='standing';SCOPE.an=null;scopeAim(SCOPE.yaw,0);if(SCOPE.after==='look'){SCOPE.after=null;scopeLook()}}
    else if(an.k==='pack'&&an.t<=0){SCOPE.st='carried';SCOPE.an=null}
    return}
  if(an.k==='look'){
    if(an.ph==='walk'){if(scWalkTo(dt,an)){an.ph='bend';an.t=0;SCOPE.c0=camera.position.clone();SCOPE.q0=camera.quaternion.clone()}else{scPoseHands(dt,0);return}}
    an.t+=dt;
    if(an.ph==='bend'){const k=smt(0,1.1,an.t);scopeAim(SCOPE.yaw,SCOPE.pitch);scBendPose(SCOPE.b*k);scPoseHands(dt,smt(0,.8,an.t));scCamBlend(smt(.25,1.1,an.t));
      if(an.t>=1.1){an.ph='grow';an.t=0;BINO.scope=true;BINO.mag=SCOPE.mag;binoToggle(true);BINO.yaw=SCOPE.yaw;BINO.pitch=SCOPE.pitch;scopeUi(true);scCircle(.02)}return}
    if(an.ph==='grow'){scCircle(smt(0,.45,an.t));scCamSave();if(an.t>=.45){scCircle(1);SCOPE.st='eye';SCOPE.an=null}return}}
  if(an.k==='unlook'){an.t+=dt;
    if(an.ph==='shrink'){scCircle(1-smt(0,.28,an.t)*.98);scCamSave();if(an.t>=.28){binoToggle(false);scCircle(1);an.ph='rise';an.t=0;scopeAim(SCOPE.yaw,SCOPE.pitch)}return}
    if(an.ph==='rise'){const k=1-smt(0,1,an.t);scBendPose(SCOPE.b*k);scPoseHands(dt,k);scCamBlend(1-smt(0,.75,an.t));if(an.t>=1){SCOPE.st='standing';SCOPE.an=null}return}}}
/* hands on the pan handle and the focus ring while at the eyepiece */
function scPoseHands(dt,w){if(!(w>0))return;SCOPE.root.updateMatrixWorld(true);SCOPE.focusM.getWorldPosition(_scH[0]);SCOPE.gripM.getWorldPosition(_scH[1]);scArms(_scH[0],_scH[1],w)}
function scCamSave(){SCOPE.cp.copy(camera.position);SCOPE.cq.copy(camera.quaternion);SCOPE.camSaved=true}
/* the camera from where the game put it to the eyecup, looking into the eyepiece (k 0..1) */
const _scM=new THREE.Matrix4();
function scCamBlend(k){if(!(k>0)||window.__SCNOCAM)return;scCamSave();SCOPE.root.updateMatrixWorld(true);const e=SCOPE.eyeOf(_scA),ep=SCOPE.ep,ax=_scB.set(0,1,0).transformDirection(ep.matrixWorld);
  const tgt=_scV.copy(e).addScaledVector(ax,-1);_scM.lookAt(e,tgt,UPY);_scQ.setFromRotationMatrix(_scM);
  camera.position.lerp(e,k);camera.quaternion.slerp(_scQ,k*k)}
/* the camera and the darker image at high power; called by binoCam */
function scopeCam(){const e=scopeEye(),m=BINO.mag,sh=.00004*m/30;return{e,sh,dim:clamp((m-40)/20,0,1)*.16}}
/* ---- buttons: set up / pack up (tripod) and look (scope) beside the binoculars; the vertical zoom slider on the right ---- */
function scopeUi(on){const z=$('scopeZoom');if(z)z.style.display=on?'block':'none';scopeZoomShow()}
function scopeZoomSet(m){m=Math.round(clamp(m,SCMIN,SCMAX));SCOPE.mag=m;if(BINO.scope)BINO.mag=m;try{localStorage.setItem('skh-scopemag',m)}catch(e){}scopeZoomShow()}
function scopeZoomShow(){const t=$('scopeThumb');if(!t)return;const f=(SCOPE.mag-SCMIN)/(SCMAX-SCMIN);t.style.bottom=`calc(${(f*100).toFixed(2)}% - 22px)`;$('scopeMagV').textContent=SCOPE.mag+'×';
  const dm=$('scopeDim');if(dm)dm.style.opacity=BINO.on&&BINO.scope?String(clamp((SCOPE.mag-40)/20,0,1)*.16):'0'}
function scSetupPress(){if(SCOPE.st==='carried')scopeSetup();else if(SCOPE.st==='standing')scopePack();else if(SCOPE.st==='eye')scopeUnlook()}
function scLookPress(){if(SCOPE.st==='eye')scopeUnlook();else if(SCOPE.st==='standing'||SCOPE.st==='carried')scopeLook()}
{const mkB=(id,title,svg,left,fn)=>{const b=document.createElement('button');b.id=id;b.title=title;b.setAttribute('aria-label',title);b.innerHTML=svg;
    b.style.cssText='position:fixed;left:calc(max(12px,env(safe-area-inset-left)) + '+left+'px);bottom:calc(max(12px,env(safe-area-inset-bottom)) + '+(innerWidth<=600?226:286)+'px);z-index:100;display:none;align-items:center;justify-content:center;width:52px;height:52px;min-height:0;padding:0;border-radius:26px;border:0;background:rgba(255,255,255,.92);box-shadow:0 2px 6px rgba(0,0,0,.3);cursor:pointer';
    document.body.appendChild(b);b.addEventListener('pointerdown',e=>e.stopPropagation());b.onclick=e=>{e.stopPropagation();fn()};return b};
  const bl=mkB('scopeBtn','Look through the spotting scope · T','<svg width="36" height="36" aria-hidden="true" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><g fill="#1f2937"><path d="M3.2 5.6l12.6-2.7.9 4.2-12.6 2.7z" fill="#3e4a3b"/><path d="M15.4 2.6l3.6-.8 1.3 5.9-3.6.8z" fill="#2f3a2e"/><path d="M3.6 5.9l-1.7.4.8 3.5 1.7-.4z"/><rect x="10.2" y="9" width="3.4" height="2.2" rx=".5"/><path d="M11.9 11.2l-5.6 10.6 1 .5 4.6-8.8 4.6 8.8 1-.5z"/><rect x="11.4" y="11" width="1" height="10.6"/></g><path d="M19.6 2.1l.8 3.7" stroke="#16343f" stroke-width=".9"/></svg>',62,scLookPress);
  const bs=mkB('scopeSetBtn','Set up / pack up the tripod · Y','<svg width="36" height="36" aria-hidden="true" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><g fill="#1f2937"><rect x="9" y="2.2" width="6" height="2.4" rx=".8"/><rect x="11.3" y="4.4" width="1.4" height="3.2"/><rect x="9.8" y="7.4" width="4.4" height="1.8" rx=".6"/><path d="M11 9l-6.6 12.4 1.3.7L12 10.3z"/><path d="M13 9l6.6 12.4-1.3.7L12 10.3z"/><rect x="11.35" y="9" width="1.3" height="12.6"/></g><g fill="#9aa3ad"><rect x="6.6" y="15.2" width="2.2" height="1.1" rx=".4" transform="rotate(-62 7.7 15.7)"/><rect x="15.2" y="15.2" width="2.2" height="1.1" rx=".4" transform="rotate(62 16.3 15.7)"/></g></svg>',124,scSetupPress);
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
  addEventListener('keydown',e=>{if(e.repeat||state!=='play'||document.activeElement&&/INPUT|TEXTAREA/.test(document.activeElement.tagName))return;const k=e.key.toLowerCase();if(k==='t'){scLookPress();e.preventDefault()}else if(k==='y'){scSetupPress();e.preventDefault()}});
  setInterval(()=>{const on=state==='play'||state==='pause',d=on?'flex':'none';for(const b of [bl,bs])if(b.style.display!==d)b.style.display=d;if(!on&&z.style.display!=='none')z.style.display='none';
    const lk=SCOPE.st==='eye'||SCOPE.an&&(SCOPE.an.k==='look'||SCOPE.an.k==='unlook'),st=SCOPE.st!=='carried'&&!(SCOPE.an&&SCOPE.an.k==='setup'&&SCOPE.an.t<TSC);
    const c1=lk?'#1d4ed8':'rgba(255,255,255,.92)',c2=st?'#cfe0ff':'rgba(255,255,255,.92)';if(bl.style.background!==c1)bl.style.background=c1;if(bs.style.background!==c2)bs.style.background=c2},250);
  scopeZoomShow()}
window.__SC={get rig(){return{sk,pelvis,torso,head,hipL,knL,shR,elR,camera}},SCOPE,scopeSetup,scopePack,scopeLook,scopeUnlook,scopeZoomSet,scTripodAt,TSET};   /* for tests */
