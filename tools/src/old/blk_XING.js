  /* ---------------- pedestrian crossings and traffic lights (OpenStreetMap crossing and traffic_signals nodes) ----------------
     Zebra: 0.5 m white bars with 0.5 m gaps, 4 m wide, across the whole carriageway, a blue crossing sign at each kerb.
     Signalised crossings: a grey pole at each kerb with a three-lens car signal facing the approaching lane, a two-lens pedestrian
     signal (red standing man / green walking man) facing across, the push-button box and the sign. Signals near each other run as one
     junction controller on a 70 s cycle: green, amber 3 s, red, red+amber 1.5 s; pedestrians walk while the crossed road has red. */
  try{const NODES=(D.ways&&D.ways.elements||[]).filter(e=>e.type==='node'&&e.tags&&(e.tags.highway==='crossing'||e.tags.highway==='traffic_signals'));
   const RS=[];for(const b of groundWays){if(b.rail||surfKey(b.t)!=='road')continue;for(let i=0;i<b.P.length-1;i++)RS.push([b.P[i],b.P[i+1],b.w,b.t])}
   const roadAt=(x,z)=>{let best=null,bd=6;for(const[a,c,w,t]of RS){const dx=c[0]-a[0],dz=c[1]-a[1],l2=dx*dx+dz*dz;if(l2<.01)continue;const u=clamp(((x-a[0])*dx+(z-a[1])*dz)/l2),px=a[0]+dx*u,pz=a[1]+dz*u,d=Math.hypot(x-px,z-pz);if(d<bd){bd=d;const l=Math.sqrt(l2);best={x:px,z:pz,ux:dx/l,uz:dz/l,w,t}}}return best};
   const ZP=[],XS=[],SIG=[];
   for(const e of NODES){const[x,z]=PJ(e.lat,e.lon),r=roadAt(x,z);if(!r)continue;const t=e.tags,sig=t.highway==='traffic_signals'||t.crossing==='traffic_signals'||t['crossing:signals']==='yes',
       zebra=t.highway==='crossing'&&t.crossing!=='unmarked'&&t.crossing!=='no'&&t['crossing:markings']!=='no';
     if(XS.some(q=>Math.hypot(q.x-r.x,q.z-r.z)<5))continue;XS.push({x:r.x,z:r.z,ux:r.ux,uz:r.uz,w:r.w,sig,zebra,junction:t.highway==='traffic_signals'})}
   /* zebra bars */
   for(const c of XS){if(!c.zebra)continue;const nx=-c.uz,nz=c.ux,half=c.w/2-.3;for(let o=-half;o<=half-.45;o+=1){const cx=c.x+nx*(o+.25),cz=c.z+nz*(o+.25);
       const q=[[-2,-.25],[2,-.25],[2,.25],[-2,.25]].map(([a,b])=>[cx+c.ux*a+nx*b,cz+c.uz*a+nz*b]);const ys=q.map(p=>G(p[0],p[1],T(p[0],p[1])+2)+.03);
       for(const k of [0,1,2,0,2,3])ZP.push(q[k][0],ys[k],q[k][1])}}
   if(ZP.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(ZP,3));g.computeVertexNormals();const zm=wet(M({color:lin('#eeece4'),roughness:.55,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8,side:THREE.DoubleSide}),.1);depthPush(zm,.0002,.05);const m=new THREE.Mesh(g,zm);m.receiveShadow=true;scene.add(m)}
   /* textures: crossing sign, pedestrian figures */
   const cvT=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
   const man=(g,w,h,walk)=>{g.fillStyle='#fff';g.beginPath();g.arc(w*.5,h*.2,w*.09,0,7);g.fill();g.lineCap='round';g.lineWidth=w*.11;g.strokeStyle='#fff';const L=(a,b,c,d)=>{g.beginPath();g.moveTo(a*w,b*h);g.lineTo(c*w,d*h);g.stroke()};
     if(walk){L(.5,.32,.46,.58);L(.46,.58,.3,.86);L(.46,.58,.62,.72);L(.62,.72,.66,.9);L(.49,.38,.33,.52);L(.49,.38,.66,.5)}else{L(.5,.32,.5,.6);L(.44,.6,.42,.88);L(.56,.6,.58,.88);L(.44,.36,.36,.6);L(.56,.36,.64,.6)}};
   const signT=cvT(128,128,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#1f5fb4';g.fillRect(5,5,w-10,h-10);g.fillStyle='#fff';g.beginPath();g.moveTo(w/2,14);g.lineTo(w-14,h-16);g.lineTo(14,h-16);g.closePath();g.fill();
     g.fillStyle='#111';for(let k=0;k<4;k++)g.fillRect(28+k*20,h-30,12,8);g.beginPath();g.arc(w/2+2,38,7,0,7);g.fill();g.lineWidth=7;g.lineCap='round';g.strokeStyle='#111';g.beginPath();g.moveTo(w/2,48);g.lineTo(w/2-4,72);g.lineTo(w/2-14,92);g.moveTo(w/2-4,72);g.lineTo(w/2+12,90);g.moveTo(w/2,54);g.lineTo(w/2-14,66);g.moveTo(w/2,54);g.lineTo(w/2+14,64);g.stroke()});
   const pmT=cvT(64,64,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);man(g,w,h,false)}),pwT=cvT(64,64,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);man(g,w,h,true)});
   const poleM=M({color:lin('#9aa0a6'),roughness:.35,metalness:.7}),houseM=M({color:lin('#1d2023'),roughness:.5,metalness:.3}),signM=new THREE.MeshStandardMaterial({map:signT,roughness:.4}),boxM=M({color:lin('#2a2e33'),roughness:.5});
   const lensM=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),pRedM=new THREE.MeshBasicMaterial({map:pmT,color:0xffffff,toneMapped:false}),pGrnM=new THREE.MeshBasicMaterial({map:pwT,color:0xffffff,toneMapped:false});
   const parts={pole:[],house:[],visor:[],sign:[],box:[],lens:[],pr:[],pg:[]},D2=new THREE.Object3D(),put=(arr,x,y,z,ry,sx,sy,sz)=>{D2.position.set(x,y,z);D2.rotation.set(0,ry,0);D2.scale.set(sx||1,sy||1,sz||1);D2.updateMatrix();arr.push(D2.matrix.clone())};
   /* controllers: signals within 45 m share one */
   const CTL=[];for(const c of XS){if(!c.sig)continue;let k=CTL.find(q=>Math.hypot(q.x-c.x,q.z-c.z)<45);if(!k){k={x:c.x,z:c.z,ax:Math.atan2(c.uz,c.ux),off:hash2(c.x,c.z)*70};CTL.push(k)}c.ctl=k;c.grp=Math.abs(Math.cos(Math.atan2(c.uz,c.ux)-k.ax))>.7?0:1}
   for(const c of XS){const nx=-c.uz,nz=c.ux,hw=c.w/2+.9;
     for(const s of [-1,1]){const px=c.x+nx*s*hw+c.ux*s*2.6,pz=c.z+nz*s*hw+c.uz*s*2.6,y=T(px,pz),face=Math.atan2(-c.ux*s,-c.uz*s);   /* the pole stands right of the lane it serves, before the bars */
       if(!c.sig){put(parts.pole,px,y,pz,0,1,2.7,1);put(parts.sign,px,y+2.35,pz,face);continue}
       put(parts.pole,px,y,pz,0,1,3.6,1);put(parts.sign,px,y+2.15,pz,face+Math.PI*.0);
       /* car signal: three lenses facing the approaching traffic */
       const hx=px+Math.sin(face)*.18,hz=pz+Math.cos(face)*.18;put(parts.house,hx,y+3.05,hz,face,1,1,1);
       for(let k=0;k<3;k++){const ly=y+3.38-k*.33,lx=hx+Math.sin(face)*.13,lz=hz+Math.cos(face)*.13;put(parts.lens,lx,ly,lz,face);put(parts.visor,lx+Math.sin(face)*.07,ly+.05,lz+Math.cos(face)*.07,face);SIG.push({c,kind:'car',k,i:parts.lens.length-1})}
       /* pedestrian signal facing across the road, button box below */
       const pf=Math.atan2(-nx*s,-nz*s),qx=px+Math.sin(pf)*.17,qz=pz+Math.cos(pf)*.17;put(parts.house,qx,y+2.35,qz,pf,1,.64,1);
       put(parts.pr,qx+Math.sin(pf)*.13,y+2.5,qz+Math.cos(pf)*.13,pf);SIG.push({c,kind:'pr',i:parts.pr.length-1});put(parts.pg,qx+Math.sin(pf)*.13,y+2.18,qz+Math.cos(pf)*.13,pf);SIG.push({c,kind:'pg',i:parts.pg.length-1});
       put(parts.box,px+Math.sin(pf)*.1,y+1.0,pz+Math.cos(pf)*.1,pf)}}
   const mkI=(geo,mat,L,cast)=>{if(!L.length)return null;const im=new THREE.InstancedMesh(geo,mat,L.length);L.forEach((m,i)=>im.setMatrixAt(i,m));im.castShadow=!!cast;scene.add(im);return im};
   const pg=new THREE.CylinderGeometry(.055,.065,1,10);pg.translate(0,.5,0);const hg=new THREE.BoxGeometry(.3,1.0,.2);const vg=new THREE.CylinderGeometry(.14,.14,.2,14,1,true,-Math.PI/2,Math.PI);vg.rotateX(Math.PI/2);
   const sg=new THREE.PlaneGeometry(.6,.6);sg.translate(0,0,.07);const bg=new THREE.BoxGeometry(.12,.2,.08),lg=new THREE.CircleGeometry(.1,20),pl=new THREE.PlaneGeometry(.2,.2);
   mkI(pg,poleM,parts.pole,true);mkI(hg,houseM,parts.house,true);mkI(vg,houseM,parts.visor);mkI(sg,signM,parts.sign);mkI(bg,boxM,parts.box);
   const iL=mkI(lg,lensM,parts.lens),iR=mkI(pl,pRedM,parts.pr),iG=mkI(pl,pGrnM,parts.pg);
   const COL=[[1,.12,.06],[1,.62,.05],[.1,1,.55]],cc=new THREE.Color();
   TLIGHTS={SIG,iL,iR,iG,t:0,update(dt){this.t-=dt;if(this.t>0)return;this.t=.25;const now=performance.now()/1000;
     for(const s of SIG){const C=s.c.ctl,ph=((now+C.off)%70+(s.c.grp?35:0))%70;   /* car green 0–30, amber 30–33, red 33–68.5, red+amber 68.5–70 */
       if(s.kind==='car'){const on=s.k===0?ph>=33:s.k===1?(ph>=30&&ph<33||ph>=68.5):ph<30;const k=on?2.6:.06;cc.setRGB(COL[s.k][0]*k,COL[s.k][1]*k,COL[s.k][2]*k);iL.setColorAt(s.i,cc)}
       else{const walk=ph>=35&&ph<60,on=s.kind==='pg'?walk:!walk,k=on?2.4:.05;if(s.kind==='pg')cc.setRGB(.15*k,k,.6*k);else cc.setRGB(k,.15*k,.08*k);(s.kind==='pg'?iG:iR).setColorAt(s.i,cc)}}
     for(const m of [iL,iR,iG])if(m&&m.instanceColor)m.instanceColor.needsUpdate=true}};
   TLIGHTS.update(1)}catch(e){console.warn('crossings',e)}
