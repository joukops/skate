/* ---------------- on foot: get off anywhere, leave the ride where you stood, walk (or jog) and come back for it ---------------- */
const SK0={};let DITCH=null;
function walkAnim(dt){
  if(Pl.visY===null||Math.abs(Pl.visY-Pl.y)>.6)Pl.visY=Pl.y;else Pl.visY=lerp(Pl.visY,Pl.y,Math.min(1,dt*20));sk.position.set(Pl.x,Pl.visY,Pl.z);
  qY.setFromAxisAngle(UPV,Pl.yaw);sk.quaternion.copy(qY);
  /* gait blends smoothly with speed: walk (to ~2 m/s), jog (~3 m/s), run (to 20 km/h). Cadence rises with speed; running adds
     a flight phase (the body bobs up between strides), high knee lift on the swing leg, forward lean and bent arms pumping */
  const av=Math.abs(Pl.v),sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},run=sm(1.9,3.2,av),spr=sm(3.6,5.4,av);
  const hz=av<.05?0:.5+.37*Math.min(av,2)+.14*Math.max(0,av-2);Pl.ph=(Pl.ph||0)+dt*Math.PI*2*hz;
  const s=Math.sin(Pl.ph),c=Math.cos(Pl.ph),amp=clamp(av/1.4,0,1),kk=Math.min(1,dt*12);Pl.gw=(Pl.gw||0)+(amp-(Pl.gw||0))*Math.min(1,dt*8);const A=Pl.gw;
  const T2=(o,x,y,z)=>{o.rotation.x+=(x-o.rotation.x)*kk;o.rotation.y+=(y-o.rotation.y)*kk;o.rotation.z+=(z-o.rotation.z)*kk};
  const bob=lerp(Math.abs(c)*.035,Math.abs(s)*.075,run)*A;   /* walking: highest over the standing foot; running: highest in flight */
  pelvis.rotation.set(0,0,0);pelvis.position.set(0,.9+bob-run*.05-spr*.02,0);pelvis.rotation.y=s*(.08+run*.05)*A;
  T2(torso,.04+run*.14+spr*.1,-s*(.1+run*.06)*A,0);T2(head,-.04-run*.1-spr*.08,s*.06*A,0);
  const hA=(.42+run*.2+spr*.18)*A,fb=run*.12*A;   /* running legs reach further forward than back */
  hipL.quaternion.setFromEuler(eE2.set(s*hA+fb,0,.02));hipR.quaternion.setFromEuler(eE2.set(-s*hA+fb,0,-.02));
  const knee=(sw,ph2)=>{const wk=Math.max(0,-sw)*.9+.08,rn=.3+Math.pow(Math.max(0,ph2),1.3)*(1.3+spr*.6)+Math.max(0,-sw)*.35;return -lerp(wk,rn,run)*A};
  knL.rotation.set(knee(s,c),0,0);knR.rotation.set(knee(-s,-c),0,0);
  const aA=(.35+run*.25+spr*.2)*A;T2(shL,-s*aA,0,-.08-run*.06);T2(shR,s*aA,0,.08+run*.06);const el=.25+run*1.05+spr*.15;elL.rotation.x+=(el-elL.rotation.x)*kk;elR.rotation.x+=(el-elR.rotation.x)*kk;
  sk.updateMatrixWorld(true);const sq=sk.getWorldQuaternion(qA2);for(let i=0;i<2;i++){const f=ANK[i],kq=f.parent.getWorldQuaternion(qK2);f.quaternion.copy(kq.invert()).multiply(sq)}
  for(const h of SPIN)h.rotation.x=0}
/* a ride left on the ground: the board, the Wolt scooter or a rental scooter */
function ditchModel(kind){const g=new THREE.Group();if(kind==='wolt'){const w=wolt.clone(true);w.visible=true;w.traverse(o=>{if(o.isMesh&&WOLT.rider&&o.parent&&o.parent===WOLT.rider.g)o.visible=false});if(w.children)for(const ch of w.children)if(ch.userData.rider)ch.visible=false;g.add(w)}
  else{const deck=new THREE.Mesh(new THREE.BoxGeometry(.24,.022,.84),M({color:lin('#2a2c2f'),roughness:.7}));deck.position.y=.1;deck.castShadow=true;g.add(deck);const wm=M({color:lin('#e7e3d6'),roughness:.55});
    for(const z of [-.3,.3])for(const x of [-.09,.09]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.04,12).rotateZ(Math.PI/2),wm);w.position.set(x,.045,z);g.add(w)}}
  return g}
function goWalk(){if(SWITCH||RIDE==='walk'||CAR.on||CAR.sw)return;const from=RIDE,brand=KICK.brand;SWITCH={t:0,target:'walk',swapped:false,fn:()=>{
    const x=Pl.x+Math.cos(Pl.yaw)*.6,z=Pl.z-Math.sin(Pl.yaw)*.6;if(from==='kick'){parkScooter(brand,x,z,Pl.yaw+.3)}else{if(DITCH)scene.remove(DITCH.g);const g=ditchModel(from);g.position.set(x,G(x,z),z);g.rotation.y=Pl.yaw+(from==='board'?.4:0);scene.add(g);DITCH={kind:from,g,x,z}}
    setRide('walk')}};Pl.v=0}
function backOnRide(){if(SWITCH||RIDE!=='walk'||!DITCH)return;const D2=DITCH;SWITCH={t:0,target:D2.kind,swapped:false,fn:()=>{scene.remove(D2.g);DITCH=null;setRide(D2.kind)}};Pl.v=0}
function walkUi(){const b=$('walkBtn');if(!b)return;let show=false;if(state==='play'&&!SWITCH&&!TRAM.on&&FERRY.state!=='helm'&&!CAR.on&&!CAR.sw){
    if(RIDE!=='walk'){show=Math.abs(Pl.v)<1.5&&!Pl.air;b.textContent='🚶 Get off and walk'}
    else if(DITCH&&Math.hypot(DITCH.x-Pl.x,DITCH.z-Pl.z)<3){show=true;b.textContent=DITCH.kind==='wolt'?'🛵 Back on the scooter':'🛹 Back on the board'}}
  b.style.display=show?'block':'none'}
