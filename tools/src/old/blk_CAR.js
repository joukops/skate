/* ---------------- smart fortwo coupé (W450, 2005) ----------------
   2.50 × 1.515 × 1.549 m, wheelbase 1.812 m, tracks 1.272 / 1.354 m, tyres 145/65 R15 front, 175/55 R15 rear,
   about 730 kg, 45 kW 0.7 l turbo triple in the back, rear drive, 6-speed automated gearbox, 8.7 m turning circle.
   Tridion safety cell in silver, coloured plastic panels. Limited to 120 km/h here. */
const CAR={on:false,fp:false,cur:null,steer:0,gear:1,shiftT:0,rpm:850,ly:0,lp:0,sw:null};const CARS=[];
const SM={L:1.812,tf:1.272,tr:1.354,rf:.285,rr:.287,m:810,P:40000,F:2100,vmax:33.33,cda:.72,brake:8.5,dmax:.39,lat:8};
const CARMAT={};
function carMats(){if(CARMAT.ok)return CARMAT;CARMAT.ok=1;const C=CARMAT;
  C.body=M({color:0xffffff,vertexColors:true,roughness:.22,metalness:.25,side:THREE.DoubleSide});
  C.kit=M({color:0xffffff,vertexColors:true,roughness:.5,metalness:.2});
  C.int=M({color:0xffffff,vertexColors:true,roughness:.75});try{C.int.emissiveNode=TSL.attribute('color','vec3').mul(.12)}catch(e){}
  C.glass=M({color:lin('#2c3a40'),roughness:.03,metalness:.4,transparent:true,opacity:.3,side:THREE.DoubleSide});C.glass.depthWrite=false;
  C.tyre=M({color:lin('#151617'),roughness:.88});C.rim=M({color:lin('#c3c7ca'),roughness:.22,metalness:.85});C.rimD=M({color:lin('#3a3d40'),roughness:.5,metalness:.5});
  C.lamp=M({color:lin('#f4f6f8'),roughness:.05,metalness:.6,emissive:lin('#fff4d8'),emissiveIntensity:.35});C.tail=M({color:lin('#c8141c'),roughness:.15,emissive:lin('#ff1a10'),emissiveIntensity:.55});
  C.amber=M({color:lin('#f08a10'),roughness:.15,emissive:lin('#ff8a00'),emissiveIntensity:.25});C.black=M({color:lin('#141516'),roughness:.4});
  const cv=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
  const dial=(max,step,lab)=>cv(256,256,(g)=>{g.fillStyle='#0d0e10';g.beginPath();g.arc(128,128,126,0,7);g.fill();g.strokeStyle='#c9cdd1';g.lineWidth=5;g.beginPath();g.arc(128,128,121,0,7);g.stroke();
    g.fillStyle='#f2f2f2';g.textAlign='center';g.textBaseline='middle';g.font="600 22px 'Inter Tight',sans-serif";
    for(let v=0;v<=max;v+=step/2){const a=Math.PI*.75+v/max*Math.PI*1.5,maj=v%step===0;g.strokeStyle=v>max*.85&&lab==='rpm'?'#e33':'#f2f2f2';g.lineWidth=maj?4:2;g.beginPath();g.moveTo(128+Math.cos(a)*(maj?96:104),128+Math.sin(a)*(maj?96:104));g.lineTo(128+Math.cos(a)*114,128+Math.sin(a)*114);g.stroke();
      if(maj)g.fillText(lab==='rpm'?v/1000:v,128+Math.cos(a)*76,128+Math.sin(a)*76)}g.font="500 15px 'Inter Tight',sans-serif";g.fillStyle='#aab';g.fillText(lab==='rpm'?'1/min x1000':'km/h',128,182)});
  C.speedo=new THREE.MeshBasicMaterial({map:dial(160,20,'kmh')});C.revs=new THREE.MeshBasicMaterial({map:dial(7000,1000,'rpm')});
  C.clock=new THREE.MeshBasicMaterial({map:cv(256,256,(g)=>{g.fillStyle='#0d0e10';g.beginPath();g.arc(128,128,126,0,7);g.fill();g.strokeStyle='#c9cdd1';g.lineWidth=5;g.beginPath();g.arc(128,128,121,0,7);g.stroke();g.fillStyle='#f2f2f2';g.textAlign='center';g.textBaseline='middle';g.font="600 26px 'Inter Tight',sans-serif";for(let h=1;h<=12;h++){const a=h/12*Math.PI*2-Math.PI/2;g.fillText(h%3===0?h:'·',128+Math.cos(a)*92,128+Math.sin(a)*92)}})});
  C.needle=new THREE.MeshBasicMaterial({color:0xff5a1a});C.hand=new THREE.MeshBasicMaterial({color:0xf2f2f2});
  C.seat=M({roughness:.95,emissive:lin('#202020'),map:cv(128,128,(g,w,h)=>{g.fillStyle='#2b2d31';g.fillRect(0,0,w,h);for(let i=0;i<1400;i++){g.fillStyle=Math.random()<.5?'#34373b':'#222428';g.fillRect(Math.random()*w,Math.random()*h,2,2)}g.fillStyle='rgba(200,40,40,.55)';for(let x=10;x<w;x+=26)g.fillRect(x,0,3,h)})});
  C.plate=new THREE.MeshBasicMaterial({map:cv(256,56,(g)=>{g.fillStyle='#fff';g.fillRect(0,0,256,56);g.strokeStyle='#111';g.lineWidth=4;g.strokeRect(2,2,252,52);g.fillStyle='#1f47b8';g.fillRect(4,4,28,48);g.fillStyle='#fc0';g.font='bold 10px sans-serif';g.fillText('FIN',7,48);g.fillStyle='#111';g.font="700 38px 'Inter Tight',sans-serif";g.textAlign='center';g.textBaseline='middle';g.fillText('SMA-450',145,30)})});
  return C}
/* body shell: superellipse sections lofted along the length; open over the cabin; door patch and wheel arches cut out */
function smartModel(colHex){const C=carMats(),g=new THREE.Group(),bodyG=new THREE.Group();g.add(bodyG);const col=lin(colHex),silver=lin('#b8bdc1'),dark=lin('#26282a'),blk=lin('#151617');
  const zN=-1.30,zT=1.20,zc=(zN+zT)/2,hl=(zT-zN)/2,NI=64,NJ=48,ZW=[-.906,.906],RW=.29,AR=.375;
  const hwP=z=>.757*Math.pow(Math.max(0,1-Math.pow(Math.min(1,Math.abs((z-zc)/hl)),6)),1/6);
  const yTop=z=>z<-.74?(()=>{const t=(z-zN)/(-.74-zN);return .70+.30*(1-(1-t)*(1-t))})():1.0+.05*(z+.74)/1.94;
  const yBot=z=>.2+.12*Math.max(0,Math.abs((z-zc)/hl)-.78)/.22;
  const cabin=z=>z>-.73&&z<1.13;
  const paint=(x,y,z)=>y<.3?dark:(Math.abs(x)>.45&&z>.45&&z<.8&&y>.5)||(y<.43&&z>-.66&&z<.48&&Math.abs(x)>.55)||(z>1.0&&y>.9)?silver:col;
  const P=[],Cc=[],V=[];for(let i=0;i<=NI;i++){const z=zN+(zT-zN)*(.5-.5*Math.cos(Math.PI*i/NI));const hw=hwP(z),y0=yBot(z),y1=yTop(z),yc=(y0+y1)/2,hh=(y1-y0)/2;
    for(let j=0;j<=NJ;j++){const t=j/NJ*Math.PI*2-Math.PI/2,c=Math.cos(t),s=Math.sin(t),y=yc+hh*Math.sign(s)*Math.pow(Math.abs(s),.4);let x=hw*Math.sign(c)*Math.pow(Math.abs(c),.4);x*=1-.06*clamp((y-.7)/.35,0,1);
      P.push(x,y,z);const k=paint(x,y,z);Cc.push(k.r,k.g,k.b);V.push([x,y,z,s])}}
  const idx=[],door=[],W1=NJ+1;
  for(let i=0;i<NI;i++)for(let j=0;j<NJ;j++){const a=i*W1+j,b=a+W1,c=a+1,d=b+1,q=[a,b,c,d].map(n=>V[n]),cx=(q[0][0]+q[3][0])/2,cy=(q[0][1]+q[3][1])/2,cz=(q[0][2]+q[3][2])/2;
    if(cabin(cz)&&q.every(v=>v[3]>.9))continue;   /* open over the cabin: the greenhouse is built separately */
    if(Math.abs(cx)>.42&&ZW.some(zw=>(cz-zw)**2+(cy-RW)**2<AR*AR))continue;   /* wheel arches */
    const tri=[a,b,c,c,b,d];if(cx<-.3&&cz>-.62&&cz<.44&&cy>.4){door.push(...tri);continue}idx.push(...tri)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(Cc,3));geo.setIndex(idx);geo.computeVertexNormals();
  const shell=new THREE.Mesh(geo,C.body);shell.castShadow=shell.receiveShadow=true;bodyG.add(shell);
  /* the driver's door, hinged at its front edge */
  const PIV=new THREE.Vector3(-.74,0,-.62),doorG=new THREE.Group();doorG.position.copy(PIV);bodyG.add(doorG);
  {const dg=new THREE.BufferGeometry(),DP=P.slice();for(let n=0;n<DP.length;n+=3){DP[n]-=PIV.x;DP[n+2]-=PIV.z}dg.setAttribute('position',new THREE.Float32BufferAttribute(DP,3));dg.setAttribute('color',new THREE.Float32BufferAttribute(Cc,3));dg.setIndex(door);dg.computeVertexNormals();const dm=new THREE.Mesh(dg,C.body);dm.castShadow=true;doorG.add(dm)}
  const K=boxKit(),KI=boxKit(),KD=boxKit(),KDI=boxKit(),pc=(m,c)=>({m,c:lin(c)});
  const kS=pc(C.kit,'#b8bdc1'),kB=pc(C.kit,'#151617'),kD=pc(C.kit,'#2a2c2f'),kC=pc(C.kit,colHex),iD=pc(C.int,'#2b2d30'),iG=pc(C.int,'#4a4d52'),iL=pc(C.int,'#8d9196'),iS=pc(C.int,'#b9bdc2'),iH=pc(C.int,'#7d8085');
  const quad=(mat,pts,parent)=>{const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute([...pts[0],...pts[1],...pts[2],...pts[0],...pts[2],...pts[3]],3));q.computeVertexNormals();const m=new THREE.Mesh(q,mat);(parent||bodyG).add(m);return m};
  /* greenhouse: raked windscreen, A-pillars, roof, the silver tridion hoop and rear frame, rear glass */
  {const N=8,ws=[];for(let r=0;r<=3;r++)for(let k=0;k<=N;k++){const u=r/3,x=(k/N*2-1),hw=lerp(.69,.6,u);ws.push(x*hw,lerp(.99,1.5,u),lerp(-.74,-.12,u)-.07*(1-x*x)*(1-u*.4))}
   const wg=new THREE.BufferGeometry(),wi=[];for(let r=0;r<3;r++)for(let k=0;k<N;k++){const a=r*(N+1)+k;wi.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1)}wg.setAttribute('position',new THREE.Float32BufferAttribute(ws,3));wg.setIndex(wi);wg.computeVertexNormals();bodyG.add(new THREE.Mesh(wg,C.glass))}
  for(const sx of [-1,1]){const a=new THREE.Vector3(sx*.7,.98,-.75),b=new THREE.Vector3(sx*.61,1.5,-.13),d=b.clone().sub(a),m=new THREE.Mesh(new THREE.CylinderGeometry(.04,.045,d.length(),8),C.black);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=true;bodyG.add(m)}
  K.box(kB,1.24,.07,.1,0,1.5,-.13);K.box(kB,1.22,.05,1.16,0,1.525,.45);K.box(kB,1.1,.04,1.05,0,1.56,.45);   /* black roof */
  K.box(kS,1.3,.07,.34,0,1.56,.62);for(const sx of [-1,1]){K.box(kS,.06,.54,.62,sx*.665,1.26,.77,0,0,sx*.16);K.box(kS,.05,.5,.05,sx*.58,1.25,1.12)}   /* tridion hoop and rear posts */
  K.box(kS,1.2,.06,.08,0,1.5,1.04);quad(C.glass,[[-.56,1.47,1.04],[.56,1.47,1.04],[.6,1.05,1.15],[-.6,1.05,1.15]]);
  /* side windows: the driver's in the door, the passenger's fixed */
  const swin=sx=>[[sx*.72,1.01,-.58],[sx*.72,1.03,.43],[sx*.63,1.47,.43],[sx*.635,1.47,-.13]];
  quad(C.glass,swin(1));{const w=swin(-1).map(([x,y,z])=>[x-PIV.x,y,z-PIV.z]);quad(C.glass,w,doorG);KD.box(kB,.05,.04,.58,w[2][0]-.0,1.47,(.43-.13)/2-PIV.z+.0,0,0,0)}
  for(const[sx,par,kit] of [[1,null,K],[-1,doorG,KD]]){const ox=par?-PIV.x:0,oz=par?-PIV.z:0;kit.box(kB,.08,.1,.17,sx*.81+ox,1.05,-.5+oz);kit.box(kB,.06,.03,.08,sx*.76+ox,1.03,-.5+oz);kit.box(kS,.03,.03,.14,sx*.765+ox,.95,.28+oz)}   /* mirrors, door handles */
  /* arches: black liners and trim */
  for(const zw of ZW)for(const sx of [-1,1]){const lr=new THREE.Mesh(new THREE.CylinderGeometry(AR,AR,.3,20,1,true,-Math.PI/2,Math.PI).rotateZ(Math.PI/2),C.black);lr.material.side=THREE.DoubleSide;lr.position.set(sx*.6,RW,zw);bodyG.add(lr);
    const tr=new THREE.Mesh(new THREE.TorusGeometry(AR,.022,6,20,Math.PI),C.black);tr.rotation.y=Math.PI/2;tr.position.set(sx*.735,RW,zw);bodyG.add(tr)}
  /* front: teardrop headlamps on the corners, intake, emblem, indicators, plate; rear: tall lamp clusters in the tridion, plate */
  for(const sx of [-1,1]){const hlm=new THREE.Mesh(new THREE.SphereGeometry(.1,16,10),C.lamp);hlm.scale.set(1.5,1,.55);hlm.position.set(sx*.53,.66,-1.24);hlm.rotation.y=sx*.4;bodyG.add(hlm);
    K.box(pc(C.kit,'#e88a1c'),.1,.035,.03,sx*.42,.43,-1.285);
    const tl=new THREE.Mesh(new THREE.CapsuleGeometry(.055,.2,4,10),C.tail);tl.scale.set(1,1,.45);tl.position.set(sx*.6,.82,1.115);tl.rotation.y=-sx*.45;bodyG.add(tl)}
  K.box(kB,.5,.1,.05,0,.47,-1.29);{const em=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.02,20).rotateX(Math.PI/2),C.rim);em.position.set(0,.6,-1.3);bodyG.add(em)}
  for(const z of [-1.312,1.21]){const p=new THREE.Mesh(new THREE.PlaneGeometry(.46,.1),C.plate);p.position.set(0,z<0?.33:.5,z);p.rotation.y=z<0?Math.PI:0;bodyG.add(p)}
  K.box(kB,.08,.05,.08,.25,.25,1.15);
  /* interior: wraparound dash with a silver strip, binnacle, the two pods on the dash top, eyeball vents, console, seats */
  KI.box(iD,1.38,.06,.32,0,.98,-.6);KI.box(iG,1.34,.24,.2,0,.84,-.48);KI.box(iS,1.3,.035,.02,0,.9,-.375);KI.box(iD,1.3,.3,.08,0,.6,-.55);
  KI.box(iD,.32,.1,.16,-.3,1.0,-.44);KI.box(iD,.18,.32,.36,0,.5,-.3);KI.box(iG,.16,.03,.3,0,.67,-.2);KI.box(iD,1.32,.05,1.7,0,.28,.1);KI.box(iG,1.3,.25,.4,0,.43,.95);
  KI.box(iH,1.2,.02,1.1,0,1.48,.45);for(const sx of [-1,1])KI.box(iG,.03,.4,.4,sx*.66,1.2,.8);
  for(const x of [-.6,-.12,.12,.6]){const v=new THREE.Mesh(new THREE.SphereGeometry(.042,12,8),C.rimD);v.position.set(x,.9,-.37);bodyG.add(v);const r=new THREE.Mesh(new THREE.TorusGeometry(.046,.008,6,16),C.rim);r.position.set(x,.9,-.365);bodyG.add(r)}
  const gauge=(mat,r,x,y,z,rx,ry)=>{const grp=new THREE.Group();grp.position.set(x,y,z);grp.rotation.set(rx,ry,0,'YXZ');bodyG.add(grp);const f=new THREE.Mesh(new THREE.CircleGeometry(r,28),mat);grp.add(f);const rim=new THREE.Mesh(new THREE.TorusGeometry(r,.01,6,24),C.rimD);grp.add(rim);
    const n=new THREE.Group();n.position.z=.004;grp.add(n);const nd=new THREE.Mesh(new THREE.PlaneGeometry(.006,r*.85),C.needle);nd.position.y=r*.38;n.add(nd);return{grp,n}};
  const sp=gauge(C.speedo,.075,-.3,1.0,-.36,-.3,0);
  const pods={};for(const[key,mat,x]of [['rev',C.revs,-.03],['clk',C.clock,.1]]){const cup=new THREE.Mesh(new THREE.SphereGeometry(.06,16,10,0,Math.PI*2,0,Math.PI/2).rotateX(Math.PI/2),C.black);cup.position.set(x,1.065,-.5);cup.rotation.y=Math.PI;bodyG.add(cup);pods[key]=gauge(mat,.05,x,1.065,-.47,-.15,-.15)}
  const hr=new THREE.Group();pods.clk.grp.add(hr);hr.position.z=.005;{const h=new THREE.Mesh(new THREE.PlaneGeometry(.006,.026),C.hand);h.position.y=.013;hr.add(h)}pods.hr=hr;
  /* steering wheel: three spokes, tilted toward the driver */
  const swG=new THREE.Group();swG.position.set(-.3,.96,-.3);swG.rotation.x=-.42;bodyG.add(swG);const swR=new THREE.Group();swG.add(swR);
  {const rim=new THREE.Mesh(new THREE.TorusGeometry(.175,.021,8,32),C.black);swR.add(rim);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.06,.07,.05,16).rotateX(Math.PI/2),C.black);swR.add(hub);
   for(const a of [Math.PI/2+.0,-Math.PI/6-.2,Math.PI+Math.PI/6+.2]){const s=new THREE.Mesh(new THREE.BoxGeometry(.12,.035,.02),C.black);s.position.set(Math.cos(a+Math.PI)*.11,Math.sin(a+Math.PI)*.11,0);s.rotation.z=a;swR.add(s)}
   const col2=new THREE.Mesh(new THREE.CylinderGeometry(.03,.04,.3,10).rotateX(Math.PI/2),C.black);col2.position.z=-.17;swG.add(col2)}
  /* gear lever with the softip knob */
  {const lv=new THREE.Mesh(new THREE.CylinderGeometry(.01,.012,.12,8),C.rimD);lv.position.set(0,.74,-.15);bodyG.add(lv);const kb=new THREE.Mesh(new THREE.SphereGeometry(.03,12,8),C.black);kb.scale.set(1,1.3,1);kb.position.set(0,.81,-.15);bodyG.add(kb)}
  /* seats: integrated headrests; the passenger sits a little further back, as in the real car */
  for(const[x,z]of [[-.3,.22],[.3,.36]]){const sG=new THREE.Group();sG.position.set(x,.3,z);bodyG.add(sG);const mk2=(w,h,d,y,zz,rx)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),C.seat);m.position.set(0,y,zz);m.rotation.x=rx||0;m.castShadow=false;sG.add(m)};
    mk2(.5,.13,.5,.2,0);mk2(.5,.62,.13,.58,.24,.16);mk2(.3,.2,.1,1.0,.31,.16);mk2(.32,.2,.4,.07,0)}
  /* door inside: trim panel, round speaker, pull handle */
  KDI.box(iG,.03,.55,1.0,.05,.72,.52);KDI.box(iD,.05,.03,.4,.07,.92,.62);{const sp2=new THREE.Mesh(new THREE.CircleGeometry(.07,20),C.rimD);sp2.position.set(.068,.6,.3);sp2.rotation.y=Math.PI/2;doorG.add(sp2)}
  K.build(bodyG,new Set());KI.build(bodyG,new Set([C.int]));KD.build(doorG,new Set());KDI.build(doorG,new Set([C.int]));
  /* wheels: lathe-turned tyres, six-spoke alloys; fronts steer */
  const wheels=[];const wheel=(r,w,x,z,front)=>{const st=new THREE.Group();st.position.set(x,r,z);g.add(st);const spin=new THREE.Group();st.add(spin);const sx=Math.sign(x);
    const pr=[[r*.68,-w/2],[r-.035,-w/2],[r-.008,-w/2+.025],[r,-w/2+.05],[r,w/2-.05],[r-.008,w/2-.025],[r-.035,w/2],[r*.68,w/2]].map(([a,b])=>new THREE.Vector2(a,b));
    const ty=new THREE.Mesh(new THREE.LatheGeometry(pr,28).rotateZ(Math.PI/2),C.tyre);ty.castShadow=true;spin.add(ty);
    const disc=new THREE.Mesh(new THREE.CylinderGeometry(r*.68,r*.68,w*.7,24).rotateZ(Math.PI/2),C.rimD);spin.add(disc);
    for(let k=0;k<6;k++){const sp3=new THREE.Mesh(new THREE.BoxGeometry(.025,r*.62,.05),C.rim);const a=k/6*Math.PI*2;sp3.position.set(sx*w*.36,Math.cos(a)*r*.33,Math.sin(a)*r*.33);sp3.rotation.x=-a;spin.add(sp3)}
    const lip=new THREE.Mesh(new THREE.TorusGeometry(r*.66,.012,6,28).rotateY(Math.PI/2),C.rim);lip.position.x=sx*w*.37;spin.add(lip);const cap=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.02,14).rotateZ(Math.PI/2),C.rim);cap.position.x=sx*w*.38;spin.add(cap);
    wheels.push({st,spin,r,front,x,z});return st};
  wheel(SM.rf,.145,-SM.tf/2,ZW[0],1);wheel(SM.rf,.145,SM.tf/2,ZW[0],1);wheel(SM.rr,.175,-SM.tr/2,ZW[1],0);wheel(SM.rr,.175,SM.tr/2,ZW[1],0);
  /* driver: same look as the skater (blue jacket, cap) */
  const drv=person('#2f62c4','#1c2230','#c4531f');drv.g.visible=false;g.add(drv.g);
  g.traverse(o=>{if(o.isMesh&&o.castShadow===false&&o.material!==C.glass&&o.parent!==drv.g)o.castShadow=false});
  return{g,bodyG,doorG,wheels,swR,sp,pods,drv,doorT:0}}
const toCarW=(c,lx,lz)=>{const s=Math.sin(c.yaw),co=Math.cos(c.yaw);return[c.x+lx*co+lz*s,c.z-lx*s+lz*co]};
function parkSmart(x,z,yaw,colHex){const m=smartModel(colHex);const c=Object.assign(m,{x,z,yaw,y:G(x,z),v:0,col:colHex});scene.add(c.g);CARS.push(c);carPose(c,0,0);return c}
function placeSmarts(){const spots=[[60,690,'#c8141c'],[-870,770,'#f2c200'],[2190,1775,'#1c5fbf'],[350,890,'#111214'],[-40,190,'#e2e4e6']];
  for(const[x0,z0,c]of spots){const[x,z]=nearestOpen(x0,z0);if(!blockedCar(x,z,0))parkSmart(x,z,Math.random()*6.28,c)}
  if(CARS.length)SPOTS.push({id:'smart',n:'smart fortwo',s:'2005 smart fortwo — get in and drive',x:toCarW(CARS[0],-2.2,0)[0],z:toCarW(CARS[0],-2.2,0)[1],r:6})}
/* is the footprint free? corners and edge midpoints of the 2.5 × 1.5 m car */
function blockedCar(x,z,yaw){const s=Math.sin(yaw),c=Math.cos(yaw);for(const[lx,lz]of [[-.7,-1.25],[.7,-1.25],[0,-1.3],[-.7,1.15],[.7,1.15],[-.75,0],[.75,0]]){const b=blocked(x+lx*c+lz*s,z-lx*s+lz*c);if(b)return b}return 0}
/* parked cars are solid for the skater */
function carHit(x,z){for(const c of CARS){if(CAR.on&&c===CAR.cur)continue;const dx=x-c.x,dz=z-c.z;if(dx*dx+dz*dz>4)continue;const s=Math.sin(c.yaw),co=Math.cos(c.yaw),lx=dx*co-dz*s,lz=dx*s+dz*co;if(Math.abs(lx)<.8&&lz>-1.35&&lz<1.25)return true}return false}
/* body on its wheels: pitch and roll from the ground under the four tyres, plus a little roll and dive from the forces */
function carPose(c,ax,ay){const h=c.wheels.map(w=>{const[x,z]=toCarW(c,w.x,w.z);return G(x,z,c.y+.5)});const fr=(h[0]+h[1])/2,rr=(h[2]+h[3])/2,lf=(h[0]+h[2])/2,rt=(h[1]+h[3])/2;
  c.y=(fr+rr)/2;const pitch=Math.atan2(fr-rr,SM.L),roll=Math.atan2(rt-lf,1.31);c.g.position.set(c.x,c.y,c.z);c.g.rotation.set(0,0,0);c.g.rotateY(c.yaw);c.g.rotateX(-pitch);c.g.rotateZ(roll);
  c.bodyG.rotation.z=clamp(-ay*.012,-.06,.06);c.bodyG.rotation.x=clamp(ax*.006,-.03,.03);c.bodyG.position.y=.0}
function carNear(){if(CAR.on||CAR.sw)return null;let b=null,bd=5;for(const c of CARS){const[dx,dz]=toCarW(c,-1.15,-.05),d=Math.hypot(Pl.x-dx,Pl.z-dz);if(d<bd){bd=d;b=c}}return b}
/* driving: bicycle model with grip-limited steering, power/force-limited drive, the gearbox's shift pauses */
function carUpdate(dt){const c=CAR.cur,k=inp.keys,up=k.arrowup||k.w,dn=k.arrowdown||k.s,lf=k.arrowleft||k.a,rt=k.arrowright||k.d;let fwd=inp.jy,turn=inp.jx;if(up)fwd=1;if(dn)fwd=-1;if(lf)turn=-1;if(rt)turn=1;
  inp.fwd+=(fwd-inp.fwd)*Math.min(1,dt*6);inp.turn+=(turn-inp.turn)*Math.min(1,dt*5);const v=Pl.v,av=Math.abs(v),g=9.81;
  const dmax=Math.min(SM.dmax,Math.atan(SM.L*SM.lat/Math.max(1,av*av)));CAR.steer+=(-inp.turn*dmax-CAR.steer)*Math.min(1,dt*6);
  const w=v*Math.tan(CAR.steer)/SM.L;Pl.yaw+=w*dt;Pl.w=w;
  /* gearbox: six ratios, a short torque cut on each shift */
  const GS=[0,5,9,13.4,18.4,24.5,99],gNow=CAR.gear;let gw=1;while(gw<6&&av>GS[gw]+(gw>=gNow?.6:-.6))gw++;if(v<-.2)gw=1;if(gw!==gNow){CAR.gear=gw;if(gw>gNow&&inp.fwd>.2)CAR.shiftT=.32}CAR.shiftT-=dt;
  const lo=GS[gw-1],hi=Math.min(GS[gw],SM.vmax);CAR.rpm=lerp(CAR.rpm,av<.3&&inp.fwd<.1?850:1800+clamp((av-lo)/Math.max(1,hi-lo),0,1)*3900+(inp.fwd>.1&&av<1?1200:0),Math.min(1,dt*6));
  let a=0;const fx=-Math.sin(Pl.yaw),fz=-Math.cos(Pl.yaw);
  if(inp.fwd>.05){if(v<-.3)a+=SM.brake*inp.fwd;else{const F=Math.min(SM.F,SM.P/Math.max(1,av))*inp.fwd*(CAR.shiftT>0?.25:1)*clamp((SM.vmax-v)*1.5,0,1);a+=F/SM.m}}
  else if(inp.fwd<-.05){if(v>.3)a-=SM.brake*-inp.fwd;else if(v>-5)a-=-inp.fwd*1.6}
  const grade=(G(Pl.x+fx*.9,Pl.z+fz*.9,Pl.y+.5)-G(Pl.x-fx*.9,Pl.z-fz*.9,Pl.y+.5))/1.8;a-=g*Math.sin(Math.atan(clamp(grade,-1,1)));
  const res=.013*g+.5*1.2*SM.cda*v*v/SM.m;if(av>.05)a-=Math.sign(v)*res;else if(Math.abs(a)<res)a=0;
  let nv=v+a*dt;if(inp.fwd<-.05&&v>.3&&nv<0)nv=0;if(inp.fwd>.05&&v<-.3&&nv>0)nv=0;if(Math.abs(inp.fwd)<.05&&Math.sign(nv)!==Math.sign(v)&&av<.3)nv=0;Pl.v=clamp(nv,-5,SM.vmax);
  /* move with the footprint checked against walls, water, buildings and parked cars */
  const tot=Math.abs(Pl.v)*dt,ns=Math.max(1,Math.ceil(tot/.15)),sg=Math.sign(Pl.v);let moved=0;
  for(let i=0;i<ns;i++){const nx=Pl.x+fx*sg*tot/ns,nz=Pl.z+fz*sg*tot/ns;YREF=Pl.y;
    if(blockedCar(nx,nz,Pl.yaw)&&!blockedCar(Pl.x,Pl.z,Pl.yaw)||carHit(nx+fx*sg*1.2,nz+fz*sg*1.2)){if(Math.abs(Pl.v)>6&&Pl.hitT<=0){pop('Kolahti!');Pl.hitT=1.2}Pl.v=-Pl.v*.15;break}
    Pl.x=nx;Pl.z=nz;moved+=tot/ns}
  Pl.hitT-=dt;YREF=Pl.y+.5;const gy=G(Pl.x,Pl.z,Pl.y+.6);Pl.y=Math.abs(gy-Pl.y)>3?gy:lerp(Pl.y,gy,Math.min(1,dt*20));Pl.visY=Pl.y;Pl.air=false;Pl.lean=0;
  Object.assign(c,{x:Pl.x,z:Pl.z,yaw:Pl.yaw,y:Pl.y});const ax=(Pl.v-(CAR.pv??Pl.v))/Math.max(dt,1e-3);CAR.pv=Pl.v;CAR.ax=lerp(CAR.ax||0,ax,Math.min(1,dt*4));carPose(c,CAR.ax,Pl.v*w);
  St.dist+=moved;St.top=Math.max(St.top,Math.abs(Pl.v));St.t+=dt;
  for(const s of SPOTS){if(seen.has(s.id))continue;if(Math.hypot(Pl.x-s.x,Pl.z-s.z)<s.r){seen.add(s.id);landPop(s.n,s.s);buildTele();if(s.ring)s.ring.material.color.set(0x7fd18f)}}
  if(Math.hypot(Pl.x-tuftC[0],Pl.z-tuftC[1])>8)placeTufts(Pl.x,Pl.z);if(Math.hypot(Pl.x-treeC[0],Pl.z-treeC[1])>60)placeTrees(Pl.x,Pl.z)}
/* every frame: wheels roll and steer, the steering wheel and gauges move, the doors swing */
function carsAnimate(dt){const now=new Date();for(const c of CARS){const drive=CAR.on&&c===CAR.cur,v=drive?Pl.v:0;
    for(const w of c.wheels){w.spin.rotation.x-=v*dt/w.r;if(w.front)w.st.rotation.y=drive?CAR.steer:w.st.rotation.y}
    c.doorG.rotation.y=-1.15*(c.doorT<.5?2*c.doorT*c.doorT:1-2*(1-c.doorT)**2);
    if(c===CAR.cur||Math.hypot(c.x-camera.position.x,c.z-camera.position.z)<12){c.swR.rotation.z=(drive?CAR.steer:0)*-14;c.sp.n.rotation.z=-(Math.PI*.75+Math.abs(v)*3.6/160*Math.PI*1.5)+Math.PI*1.25;
      c.pods.rev.n.rotation.z=-(Math.PI*.75+(drive?CAR.rpm:0)/7000*Math.PI*1.5)+Math.PI*1.25;c.pods.clk.n.rotation.z=-(now.getMinutes()/60)*Math.PI*2;c.pods.hr.rotation.z=-((now.getHours()%12)/12+now.getMinutes()/720)*Math.PI*2}}}
/* seated and walking poses for the driver figure */
function poseSit(J,k){for(const s2 of ['L','R']){const j=J[s2],sx=s2==='L'?-1:1;j.H.rotation.x=1.4*k;j.H.rotation.z=-sx*.06*k;j.K.rotation.x=-1.15*k;j.S.rotation.x=1.15*k;j.S.rotation.z=-sx*.12*k;j.E.rotation.x=.5*k}J.chest.rotation.x=.12*k;J.head.rotation.x=-.05*k}
function poseWalk(J,ph,amp){const s=Math.sin(ph);J.L.H.rotation.x=s*.45*amp;J.R.H.rotation.x=-s*.45*amp;J.L.K.rotation.x=-Math.max(0,-s)*.7*amp;J.R.K.rotation.x=-Math.max(0,s)*.7*amp;J.L.S.rotation.x=-s*.35*amp;J.R.S.rotation.x=s*.35*amp;for(const j of [J.L,J.R]){j.S.rotation.z=0;j.E.rotation.x=.25;j.H.rotation.z=0}J.chest.rotation.x=0;J.head.rotation.x=0}
const SEAT=new THREE.Vector3(-.3,.62,.2),DOORP=[-1.2,-.1];
/* get in: step off the ride, walk to the door as it opens, turn and sit, close the door. Get out: the same backwards. */
function carEnter(c){if(CAR.sw)return;const from=RIDE,brand=KICK.brand;if(KICK.on)parkScooter(KICK.brand,Pl.x+Math.cos(Pl.yaw)*.8,Pl.z-Math.sin(Pl.yaw)*.8,Pl.yaw+.3);
  CAR.sw={dir:'in',t:0,c,from,brand,x0:Pl.x,z0:Pl.z,ph:0};CAR.prev={from:from==='kick'?'board':from};Pl.v=0;c.drv.g.removeFromParent();scene.add(c.drv.g);c.drv.g.visible=false}
function carExit(){if(CAR.sw||!CAR.on||Math.abs(Pl.v)>1)return;const c=CAR.cur;CAR.on=false;CAR.fp=false;Pl.v=0;CAR.sw={dir:'out',t:0,c,ph:0};c.drv.g.removeFromParent();scene.add(c.drv.g)}
function carSwitchUpdate(dt){const S=CAR.sw;if(!S)return;const c=S.c,d=c.drv,J=d.J;S.t+=dt;const sm=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  const[dx,dz]=toCarW(c,DOORP[0],DOORP[1]);const seatW=c.g.localToWorld(SEAT.clone());const standY=(x,z)=>G(x,z,c.y+.6)+.93;
  const put=(x,y,z,yaw)=>{d.g.position.set(x,y,z);d.g.rotation.set(0,yaw,0);Pl.x=x;Pl.z=z;Pl.y=y-.93;Pl.visY=Pl.y;Pl.v=0};
  if(S.dir==='in'){const dist=Math.hypot(dx-S.x0,dz-S.z0),tw=clamp(dist/1.4,.3,3.5),T0=.35,T1=T0+tw,T2=T1+.35,T3=T2+.9,T4=T3+.55;
    if(S.t<T0){const k=Math.sin(Math.PI*S.t/T0);sk.scale.set(1,1-.2*k,1);if(S.t>T0*.5){sk.visible=false;d.g.visible=true;put(S.x0,standY(S.x0,S.z0),S.z0,Math.atan2(-(dx-S.x0),-(dz-S.z0)));poseWalk(J,0,0)}return}
    sk.scale.set(1,1,1);sk.visible=false;d.g.visible=true;
    if(S.t<T1){const u=(S.t-T0)/tw,x=lerp(S.x0,dx,u),z=lerp(S.z0,dz,u);S.ph+=dt*Math.PI*2*1.7;put(x,standY(x,z),z,Math.atan2(-(dx-S.x0),-(dz-S.z0)));poseWalk(J,S.ph,1);c.doorT=sm((S.t-(T1-.6))/.6);return}
    c.doorT=1;if(S.t<T2){const u=sm((S.t-T1)/.35);let a0=Math.atan2(-(dx-S.x0),-(dz-S.z0)),a1=c.yaw-Math.PI/2*0;let da=Math.atan2(Math.sin(a1-a0),Math.cos(a1-a0));put(dx,standY(dx,dz),dz,a0+da*u);poseWalk(J,0,0);return}
    if(S.t<T3){const u=sm((S.t-T2)/.9);put(lerp(dx,seatW.x,u),lerp(standY(dx,dz),seatW.y,u)-.0,lerp(dz,seatW.z,u),c.yaw);poseSit(J,u);return}
    if(S.t<T4){c.doorT=1-sm((S.t-T3)/.55);put(seatW.x,seatW.y,seatW.z,c.yaw);poseSit(J,1);return}
    c.doorT=0;d.g.removeFromParent();c.g.add(d.g);d.g.position.copy(SEAT);d.g.rotation.set(0,0,0);poseSit(J,1);
    CAR.on=true;CAR.cur=c;CAR.sw=null;Object.assign(Pl,{x:c.x,z:c.z,yaw:c.yaw,y:c.y,visY:c.y,v:0,camYaw:c.yaw});CAR.gear=1;CAR.steer=0;CAR.ly=0;CAR.lp=0;pop('smart fortwo · W/S drive & brake · A/D steer · V inside view');return}
  /* out */
  const T0=.55,T1=T0+.9,T2=T1+.9,T3=T2+.35;const ox=toCarW(c,-2.1,-.1);
  if(S.t<T0){c.doorT=sm(S.t/T0);put(seatW.x,seatW.y,seatW.z,c.yaw);poseSit(J,1);return}
  if(S.t<T1){const u=sm((S.t-T0)/.9);put(lerp(seatW.x,dx,u),lerp(seatW.y,standY(dx,dz),u),lerp(seatW.z,dz,u),c.yaw+Math.PI/2*u);poseSit(J,1-u);return}
  if(S.t<T2){const u=(S.t-T1)/.9,x=lerp(dx,ox[0],u),z=lerp(dz,ox[1],u);S.ph+=dt*Math.PI*2*1.7;put(x,standY(x,z),z,c.yaw+Math.PI/2);poseWalk(J,S.ph,1);c.doorT=1-sm(u*1.3);return}
  c.doorT=0;if(S.t<T3){const k=Math.sin(Math.PI*(S.t-T2)/.35);if(!S.sw){S.sw=1;d.g.visible=false;d.g.removeFromParent();c.g.add(d.g);d.g.position.copy(SEAT);d.g.rotation.set(0,0,0);poseSit(J,1);d.g.visible=false;
      sk.visible=true;Pl.yaw=c.yaw+Math.PI/2;Pl.camYaw=Pl.yaw;Pl.y=G(Pl.x,Pl.z);Pl.visY=Pl.y;if(CAR.prev&&CAR.prev.from==='wolt')setRide('wolt');else setRide('board')}sk.scale.set(1,1-.2*k,1);return}
  sk.scale.set(1,1,1);CAR.sw=null;CAR.cur=null}
/* the camera: behind and above the car, or from the driver's eyes */
function carCam(dt){if(!(CAR.on&&CAR.fp))return;const c=CAR.cur,e=c.g.localToWorld(new THREE.Vector3(-.3,1.3,.14));c.drv.g.visible=false;
  const d=new THREE.Vector3(-Math.sin(CAR.ly)*Math.cos(CAR.lp),Math.sin(CAR.lp)-.08,-Math.cos(CAR.ly)*Math.cos(CAR.lp)).applyQuaternion(c.g.quaternion);
  camera.position.copy(e);camera.lookAt(e.x+d.x,e.y+d.y,e.z+d.z);if(Math.abs(camera.fov-72)>.05){camera.fov=72;camera.updateProjectionMatrix()}}
function carUi(){const b=$('carBtn'),f=$('fpBtn');if(!b)return;let show=false;
  if(state==='play'&&!CAR.sw&&!TRAM.on&&FERRY.state!=='helm'&&!SWITCH){if(CAR.on){show=Math.abs(Pl.v)<1;b.textContent='🚪 Get out'}else{const n=carNear();if(n){show=true;b.textContent='🚗 Get in the smart'}}}
  b.style.display=show?'block':'none';f.style.display=CAR.on&&!CAR.sw?'block':'none';f.textContent=CAR.fp?'🎥 Outside view':'👁 Driver view';if(CAR.on&&!CAR.fp&&CAR.cur)CAR.cur.drv.g.visible=true}
