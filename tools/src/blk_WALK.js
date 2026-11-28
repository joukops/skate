/* ---------------- on foot: get off anywhere, leave the ride where you stood, walk (or jog) and come back for it ---------------- */
const SK0={};let DITCH=null;
function walkAnim(dt){
  if(Pl.visY===null||Math.abs(Pl.visY-Pl.y)>.6)Pl.visY=Pl.y;else Pl.visY=lerp(Pl.visY,Pl.y,Math.min(1,dt*20));sk.position.set(Pl.x,Pl.visY,Pl.z);
  qY.setFromAxisAngle(UPV,Pl.yaw);sk.quaternion.copy(qY);
  const av=Math.abs(Pl.v),run=clamp((av-2)/1.5,0,1),cad=av<.05?0:1.5+av*.55;Pl.ph=(Pl.ph||0)+dt*Math.PI*2*cad*.5;const s=Math.sin(Pl.ph),c=Math.cos(Pl.ph),amp=clamp(av/1.6,0,1),kk=Math.min(1,dt*12);
  const T2=(o,x,y,z)=>{o.rotation.x+=(x-o.rotation.x)*kk;o.rotation.y+=(y-o.rotation.y)*kk;o.rotation.z+=(z-o.rotation.z)*kk};
  pelvis.rotation.set(0,0,0);pelvis.position.set(0,.9+Math.abs(c)*.035*amp-run*.04,0);pelvis.rotation.y=s*.08*amp;
  T2(torso,.04+run*.14,-s*.1*amp,0);T2(head,-.04-run*.06,s*.08*amp,0);
  hipL.quaternion.setFromEuler(eE2.set(s*(.42+run*.25)*amp,0,.02));hipR.quaternion.setFromEuler(eE2.set(-s*(.42+run*.25)*amp,0,-.02));
  knL.rotation.set(-(Math.max(0,-s)*.9+.08)*amp-(run*.5*Math.max(0,c)),0,0);knR.rotation.set(-(Math.max(0,s)*.9+.08)*amp-(run*.5*Math.max(0,-c)),0,0);
  T2(shL,-s*(.35+run*.4)*amp,0,-.08);T2(shR,s*(.35+run*.4)*amp,0,.08);elL.rotation.x+=(.25+run*.9-elL.rotation.x)*kk;elR.rotation.x+=(.25+run*.9-elR.rotation.x)*kk;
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
