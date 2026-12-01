/* ---------------- Öljysäiliö 468 (Oil Silo 468), Kruunuvuorenranta ----------------
   A kept steel oil tank: 35 m across, 16 m high, white outside, rust-red inside under a ribbed roof.
   Light art by Tapio Rosenius / Lightning Design Collective: 2012 round holes in the wall with LEDs that glow red and white at dusk.
   By day the sun shines in through the holes that face it: each one throws a small spot on the floor or the far wall
   and a faint shaft through the dusty air, worked out from the sun's height and direction. */
const TANK={ok:false,R:17.5,H:16,c:null,y0:0,door:0,gap:.1,holes:[],t:0,lastS:new THREE.Vector3()};
const tankC=()=>TANK.c||(TANK.c=PJ(60.16473,25.01247));
function tankBlocked(x,z){if(!TANK.ok)return 0;const[cx,cz]=tankC(),dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz);if(d<TANK.R-.4||d>TANK.R+.4)return 0;
  let a=Math.atan2(dz,dx)-TANK.door;a=Math.atan2(Math.sin(a),Math.cos(a));return Math.abs(a)<TANK.gap?0:2}
function buildTank468(){try{const[cx,cz]=tankC(),R=TANK.R,H=TANK.H,y0=T(cx,cz);TANK.y0=y0;const g=new THREE.Group();g.position.set(cx,y0,cz);scene.add(g);
  const cv=(w,h,draw,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rep)t.repeat.set(...rep);t.anisotropy=4;return t};
  /* steel plate courses: 8 rings of 2 m plates, vertical seams, weathering streaks */
  const plates=(base,seam,streak)=>cv(512,256,(q,w,h)=>{q.fillStyle=base;q.fillRect(0,0,w,h);for(let i=0;i<500;i++){q.fillStyle=`rgba(${streak},${Math.random()*.05})`;q.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*3,20+Math.random()*60)}
    q.fillStyle=seam;for(let y=0;y<h;y+=32)q.fillRect(0,y,w,2);for(let r=0;r<8;r++)for(let x=(r%2)*40;x<w;x+=80)q.fillRect(x,r*32,2,32)},[10,1]);
  const outM=M({map:plates('#e6e4de','rgba(120,120,115,.5)','90,80,70'),roughness:.55,metalness:.25});
  const inTex=plates('#8a3a22','rgba(30,10,5,.5)','40,14,6'),inM=M({map:inTex,emissiveMap:inTex,emissive:new THREE.Color(0,0,0),roughness:.8,metalness:.15,side:THREE.BackSide});TANK.glowM=[inM];
  /* the door faces the road to the east */
  const door=0,gap=1.75/R;TANK.door=door;TANK.gap=gap*1.05;
  const wall=(m,r,y,h,t0,tl)=>{const geo=new THREE.CylinderGeometry(r,r,h,Math.max(8,Math.round(tl/(Math.PI*2)*128)),1,true,t0,tl);const o=new THREE.Mesh(geo,m);o.position.y=y+h/2;o.castShadow=o.receiveShadow=true;g.add(o)};
  /* three.js cylinders start at +z and run toward +x; our door angle is measured from +x toward +z */
  const th=a=>Math.PI/2-a,a0=th(door+gap),len=Math.PI*2-2*gap;
  wall(outM,R,0,H,a0-len,len);wall(inM,R-.06,0,H,a0-len,len);wall(outM,R,3.6,H-3.6,th(door+gap),2*gap);wall(inM,R-.06,3.6,H-3.6,th(door+gap),2*gap);
  /* roof: a shallow cone, plain outside, radial ribs inside; railing round the edge */
  {const cone=new THREE.Mesh(new THREE.ConeGeometry(R+.15,2.4,128,1,true),M({color:lin('#d9d8d3'),roughness:.7,metalness:.2}));cone.position.y=H+1.2;cone.castShadow=true;g.add(cone);
   const ci=new THREE.Mesh(new THREE.ConeGeometry(R-.06,2.3,128,1,true),(TANK.glowM.push(M({color:lin('#6a2e1c'),emissive:new THREE.Color(0,0,0),roughness:.85,side:THREE.BackSide})),TANK.glowM[TANK.glowM.length-1]));ci.position.y=H+1.1;g.add(ci);
   const rib=M({color:lin('#3a1a12'),roughness:.7,metalness:.3});for(let k=0;k<48;k++){const a=k/48*Math.PI*2,b=new THREE.Mesh(new THREE.BoxGeometry(.12,.3,R-1),rib);b.position.set(Math.cos(a)*(R/2),H+1.05-.0,Math.sin(a)*(R/2));b.rotation.y=-a+Math.PI/2;b.rotation.x=Math.atan2(2.3,R)*1;b.rotation.order='YXZ';b.rotation.set(Math.atan2(2.3,R),-a+Math.PI/2,0,'YXZ');g.add(b)}
   for(const rr of [R*.33,R*.66]){const ring=new THREE.Mesh(new THREE.TorusGeometry(rr,.08,6,64),rib);ring.rotation.x=Math.PI/2;ring.position.y=H+2.3*(1-rr/R)-.1;g.add(ring)}
   const hub=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,.4,24),rib);hub.position.y=H+2.1;g.add(hub);
   const rl=M({color:lin('#cfd0cc'),roughness:.4,metalness:.6});for(const y of [.55,1.1]){const t=new THREE.Mesh(new THREE.TorusGeometry(R-.2,.03,4,128),rl);t.rotation.x=Math.PI/2;t.position.y=H+y;g.add(t)}
   for(let k=0;k<72;k++){const a=k/72*Math.PI*2,p=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,1.1,4),rl);p.position.set(Math.cos(a)*(R-.2),H+.55,Math.sin(a)*(R-.2));g.add(p)}}
  /* floor, door frame and the open steel doors */
  {const fl=new THREE.Mesh(new THREE.CircleGeometry(R-.05,96),(TANK.glowM.push(M({color:lin('#8c8780'),emissive:new THREE.Color(0,0,0),roughness:.9})),TANK.glowM[TANK.glowM.length-1]));fl.rotation.x=-Math.PI/2;fl.position.y=.03;fl.receiveShadow=true;g.add(fl);
   const dm=M({color:lin('#6b2a1c'),roughness:.6,metalness:.4}),fx=Math.cos(door)*R,fz=Math.sin(door)*R,tx=-Math.sin(door),tz=Math.cos(door);
   for(const s of [-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.25,3.7,.25),dm);p.position.set(fx+tx*s*1.8,1.85,fz+tz*s*1.8);g.add(p);
     const lf=new THREE.Mesh(new THREE.BoxGeometry(.06,3.4,1.75),dm);lf.position.set(fx+Math.cos(door)*.9+tx*s*2.65,1.7,fz+Math.sin(door)*.9+tz*s*2.65);lf.rotation.y=-door+s*.15;lf.castShadow=true;g.add(lf)}
   const lt=new THREE.Mesh(new THREE.BoxGeometry(.25,.25,3.85),dm);lt.position.set(fx,3.65,fz);lt.rotation.y=-door;g.add(lt)}
  /* the 2012 holes: bands of rows with gaps that make the artwork's drifting pattern */
  const rows=13,per=210,hs=[];const nz=(a,b)=>{const s=Math.sin(a*12.9898+b*78.233)*43758.5453;return s-Math.floor(s)};
  for(let r=0;r<rows;r++)for(let k=0;k<per;k++){const a=(k+(r%2)*.5)/per*Math.PI*2;let dd=a-door;dd=Math.atan2(Math.sin(dd),Math.cos(dd));if(Math.abs(dd)<gap*1.6&&r<4)continue;
    const blob=Math.sin(a*7+r*.9)+Math.sin(a*17-r*.5)*.6+Math.sin(a*3.3+r*1.7)*.5;if(blob<-.55||nz(r,k)<.06)continue;hs.push({a,y:3.4+r*.68})}
  while(hs.length>2012)hs.splice(Math.floor(nz(hs.length,7)*hs.length),1);TANK.holes=hs;
  const dot=new THREE.CircleGeometry(.07,10),dummy=new THREE.Object3D();
  const mkI=(side)=>{const m=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),im=new THREE.InstancedMesh(dot,m,hs.length);hs.forEach((h,i)=>{const r=side>0?R+.01:R-.08;dummy.position.set(Math.cos(h.a)*r,h.y,Math.sin(h.a)*r);dummy.rotation.set(0,Math.PI/2-h.a+(side>0?0:Math.PI),0);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);im.setColorAt(i,new THREE.Color(0,0,0))});g.add(im);return im};
  TANK.outI=mkI(1);TANK.inI=mkI(-1);
  /* soft round light texture: the sun spots and the daylight glow round each hole */
  const soft=cv(64,64,(q,w,h)=>{const gr=q.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.85)');gr.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=gr;q.fillRect(0,0,w,h)});soft.wrapS=soft.wrapT=THREE.ClampToEdgeWrapping;
  {const hm=new THREE.MeshBasicMaterial({map:soft,color:0x000000,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}),hi=new THREE.InstancedMesh(new THREE.PlaneGeometry(.55,.55),hm,hs.length);
   hs.forEach((h,i)=>{const r=R-.12;dummy.position.set(Math.cos(h.a)*r,h.y,Math.sin(h.a)*r);dummy.rotation.set(0,Math.PI/2-h.a+Math.PI,0);dummy.updateMatrix();hi.setMatrixAt(i,dummy.matrix)});g.add(hi);TANK.haloM=hm}
  /* sun spots and shafts */
  const spotM=new THREE.MeshBasicMaterial({map:soft,color:0xfff1d6,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
  const beamM=new THREE.MeshBasicMaterial({color:0xfff0d0,transparent:true,opacity:.12,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
  TANK.spots=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),spotM,hs.length);TANK.beams=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,5,1,true),beamM,hs.length);
  TANK.spots.count=0;TANK.beams.count=0;TANK.spots.frustumCulled=TANK.beams.frustumCulled=false;g.add(TANK.spots);g.add(TANK.beams);TANK.spotM=spotM;TANK.beamM=beamM;
  TANK.g=g;TANK.ok=true;
  SPOTS.push({id:'tank468',n:'Öljysäiliö 468',s:'Oil Silo 468 — light art in an old oil tank',x:cx-5,z:cz,r:15});
 }catch(e){console.warn('tank',e)}}
/* the sun through the holes: for each hole that faces the sun, follow the beam in until it meets the floor or the far wall */
function tankLight(){const S=SUNV,R=TANK.R,k=Math.max(.45,clamp(cur.sunI/3,0,1))*clamp((S.y-.01)/.04,0,1),sm=new THREE.Matrix4(),q=new THREE.Quaternion(),v=new THREE.Vector3(),sc=new THREE.Vector3(),xa=new THREE.Vector3(),ya=new THREE.Vector3(),za=new THREE.Vector3();
  let n=0;const d=new THREE.Vector3(-S.x,-S.y,-S.z),dl=Math.hypot(d.x,d.z);
  if(k>.05&&dl>1e-3)for(const h of TANK.holes){const nx=Math.cos(h.a),nz=Math.sin(h.a);if(nx*S.x+nz*S.z<=.03)continue;
    const px=nx*(R-.08),pz=nz*(R-.08),py=h.y;const tf=py/(-d.y);const tw=-2*(px*d.x+pz*d.z)/(dl*dl);let hit,nrm,el;
    if(tf<tw){hit=v.set(px+d.x*tf,.04,pz+d.z*tf);za.set(0,1,0);ya.set(d.x/dl,0,d.z/dl);el=Math.min(5,1/Math.max(.2,-d.y))}
    else{const hy=py+d.y*tw;if(hy<.05)continue;hit=v.set(px+d.x*tw,hy,pz+d.z*tw);const hl=Math.hypot(hit.x,hit.z);za.set(-hit.x/hl,0,-hit.z/hl);hit.addScaledVector(za,.05);ya.copy(d).addScaledVector(za,-d.dot(za)).normalize();el=Math.min(5,1/Math.max(.2,Math.abs(d.dot(za))))}
    xa.crossVectors(ya,za);sm.makeBasis(xa,ya,za);q.setFromRotationMatrix(sm);sm.compose(hit,q,sc.set(.3,.3*el,1));TANK.spots.setMatrixAt(n,sm);
    const L=Math.hypot(hit.x-px,hit.y-py,hit.z-pz),mid=new THREE.Vector3((hit.x+px)/2,(hit.y+py)/2,(hit.z+pz)/2);q.setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());sm.compose(mid,q,sc.set(.075,L,.075));TANK.beams.setMatrixAt(n,sm);n++}
  TANK.spots.count=n;TANK.beams.count=n;TANK.spots.instanceMatrix.needsUpdate=true;TANK.beams.instanceMatrix.needsUpdate=true;
  const sc2=cur.sunC||[1,1,1];TANK.spotM.color.setRGB(sc2[0],sc2[1]*.95,sc2[2]*.85).multiplyScalar(.8+1.8*k);TANK.beamM.opacity=.16*k}
/* LEDs at dusk: red and white, fading on and off; by day the holes are dark outside and bright with daylight inside */
function tankUpdate(dt){if(!TANK.ok)return;const[cx,cz]=tankC();const near=Math.hypot(camera.position.x-cx,camera.position.z-cz);if(near>500)return;TANK.t+=dt;
  if(near<120&&(TANK.lastS.distanceToSquared(SUNV)>1e-5||TANK.lastI!==cur.sunI)){TANK.lastS.copy(SUNV);TANK.lastI=cur.sunI;tankLight()}
  if((TANK.ct=(TANK.ct||0)-dt)>0)return;TANK.ct=.12;
  const led=clamp((.32-SUNV.y)/.25,0,1)*(1-clamp(cur.sunI/3,0,1)*.5)+(weather==='rain'||weather==='storm'?.4:0),day=clamp(cur.sunI/3,0,1)*.9+.25,c=new THREE.Color();
  TANK.holes.forEach((h,i)=>{const w=.5+.5*Math.sin(TANK.t*.6+h.a*5+h.y*1.3),on=led*clamp(w*1.6-.3,0,1),red=Math.sin(h.a*9+h.y*.7+TANK.t*.15)>0;
    if(red)c.setRGB(1,.18,.08);else c.setRGB(1,.95,.85);c.multiplyScalar(on*2.2);
    const o=c.clone().add(new THREE.Color(.05,.05,.05).multiplyScalar(1-led));TANK.outI.setColorAt(i,o);const inn=c.clone().add(new THREE.Color(.85,.9,1).multiplyScalar(day*(1-led)));TANK.inI.setColorAt(i,inn)});
  /* daylight inside: bounced light through the holes and the open door lifts the rust walls, roof and floor */
  {const sc2=cur.sunC||[1,1,1],f=day*(1-led*.7);for(const m of TANK.glowM)m.emissive.setRGB(.30*f,.24*f,.19*f);
   if(TANK.haloM)TANK.haloM.color.setRGB(sc2[0]*.55*f,sc2[1]*.52*f,sc2[2]*.48*f)}
  TANK.outI.instanceColor.needsUpdate=true;TANK.inI.instanceColor.needsUpdate=true}
