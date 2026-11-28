/* ---------------- Škoda Transtech Artic XL, from photos: green body, yellow sill and cant lines, black window band,
   silver roof with dark vent panels, raked black windscreen framed in yellow; inside red-and-grey seats (Helsinki tram map
   pattern on the backs) on light grey plinths, steel grab poles with yellow stop buttons, a ribbed dark floor, light strips */
function boxKit(){const B=new Map(),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),one=new THREE.Vector3(1,1,1),v=new THREE.Vector3();
  const put=(p,g,x,y,z,rx,ry,rz)=>{const mat=p.m||p;let a=B.get(mat);if(!a)B.set(mat,a=[]);e.set(rx||0,ry||0,rz||0);q.setFromEuler(e);m4.compose(v.set(x,y,z),q,one);g.applyMatrix4(m4);const n=g.index?g.toNonIndexed():g;if(n!==g)g.dispose();n.userData.c=p.c||null;a.push(n)};
  return{box(mat,w,h,d,x,y,z,rx,ry,rz){put(mat,new THREE.BoxGeometry(w,h,d),x,y,z,rx,ry,rz)},
    cyl(mat,r,h,x,y,z,rx,ry,rz){put(mat,new THREE.CylinderGeometry(r,r,h,8),x,y,z,rx,ry,rz)},
    build(grp,noCast){for(const[mat,gs]of B){let n=0;for(const g of gs)n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),C=new Float32Array(n*3);let o=0;
      for(const g of gs){const cc=g.userData.c,cn=g.attributes.position.count;if(cc)for(let q=0;q<cn;q++){C[(o+q)*3]=cc.r;C[(o+q)*3+1]=cc.g;C[(o+q)*3+2]=cc.b}else C.fill(1,o*3,(o+cn)*3);P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);if(g.attributes.uv)U.set(g.attributes.uv.array,o*2);o+=g.attributes.position.count;g.dispose()}
      const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(P,3));G.setAttribute('normal',new THREE.BufferAttribute(N,3));G.setAttribute('uv',new THREE.BufferAttribute(U,2));if(mat.vertexColors)G.setAttribute('color',new THREE.BufferAttribute(C,3));G.computeBoundingSphere();
      const me=new THREE.Mesh(G,mat);me.castShadow=!noCast.has(mat)&&!mat.transparent;me.receiveShadow=!mat.transparent;grp.add(me)}B.clear()}}}
const AM={};
function articMats(){if(AM.ok)return AM;AM.ok=1;
  const tex=(w,h,draw,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep)}t.anisotropy=4;return t};
  /* a few shared materials; the colours ride on the vertices, so a whole tram section is a handful of draws */
  const EXT=M({color:0xffffff,vertexColors:true,roughness:.35,metalness:.25}),INT=M({color:0xffffff,vertexColors:true,roughness:.6});
  try{INT.emissiveNode=TSL.attribute('color','vec3').mul(.24)}catch(e){INT.emissive=new THREE.Color(.05,.05,.05)}
  const S=c=>({m:EXT,c:lin(c)}),I=c=>({m:INT,c:lin(c)});AM.INT=INT;
  AM.green=S('#1f7d3c');AM.green2=S('#13552a');AM.yel=S('#f3b800');AM.blk=S('#141618');AM.roof=S('#b3b6b5');AM.bellow=S('#45484b');AM.under=S('#26282a');AM.vent=S('#2f3235');
  AM.glass=M({color:lin('#40525a'),roughness:.04,metalness:.3,transparent:true,opacity:.26});AM.glass.depthWrite=false;
  AM.lamp=M({color:lin('#fffbe6'),emissive:lin('#fff2cc'),emissiveIntensity:1.6});AM.tail=M({color:lin('#ff2a1a'),emissive:lin('#ff1a0a'),emissiveIntensity:.9});
  AM.iwall=I('#d7d9d5');AM.iceil=I('#e8e9e6');AM.strip=M({color:lin('#fffdf4'),emissive:lin('#fff8e8'),emissiveIntensity:2.2});
  AM.floor=I('#2d2f31');AM.plinth=I('#c4c6c3');AM.red=I('#c81f2b');AM.steel=I('#cfd2d4');AM.btn=I('#f6c400');AM.cab=I('#3a3d40');
  /* seat backs: grey wool with the red tram network and HELSINKI / HELSINGFORS */
  AM.back=M({color:lin('#ffffff'),roughness:.9,emissive:lin('#2a2a2a'),map:tex(128,160,(g,w,h)=>{g.fillStyle='#6f7377';g.fillRect(0,0,w,h);for(let i=0;i<900;i++){g.fillStyle=Math.random()<.5?'#7c8084':'#63676b';g.fillRect(Math.random()*w,Math.random()*h,2,2)}
    g.strokeStyle='#c8202a';g.lineWidth=2;for(let k=0;k<7;k++){g.beginPath();let x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);for(let s=0;s<5;s++){Math.random()<.5?x+=(Math.random()-.5)*60:y+=(Math.random()-.5)*60;g.lineTo(x,y)}g.stroke()}
    g.fillStyle='#c8202a';for(let i=0;i<22;i++)g.fillRect(Math.random()*w,Math.random()*h,4,5);g.fillStyle='#c8202a';g.font='bold 11px sans-serif';g.fillText('HELSINKI',30,140);g.save();g.translate(14,120);g.rotate(-Math.PI/2);g.fillText('HELSINGFORS',0,0);g.restore()})});AM.back.emissiveMap=AM.back.map;
  return AM}
/* one tram: five sections, cabs at both ends; returns [{g,l,seats:[{x,z,f,win}]}] with signs on secs.signs */
function buildArtic(SEC,W,num,sign,fleet){const A=articMats(),hw=W/2,secs=[],signs=[],noCast=new Set([A.INT,A.strip,A.back]);
  const lbl=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:t,transparent:true})};
  const logo=lbl(256,96,(g)=>{g.fillStyle='#fff';g.font="700 26px 'Inter Tight',sans-serif";g.fillText('HSL',58,40);g.fillText('HRT',58,70);g.beginPath();g.arc(30,46,18,0,7);g.lineWidth=4;g.strokeStyle='#fff';g.stroke();g.fillStyle='#f3b800';g.font="800 34px 'Inter Tight',sans-serif";g.fillText(String(fleet),150,60)});
  const numM=lbl(96,96,(g)=>{g.fillStyle='#111';g.fillRect(0,0,96,96);g.fillStyle='#fff';g.font="800 64px 'Inter Tight',sans-serif";g.textAlign='center';g.textBaseline='middle';g.fillText(num,48,52)});
  const DOORS=[[-1.7],[],[-2.6,2.6],[],[1.7]];
  for(let i=0;i<SEC.length;i++){const l=SEC[i],cab=i===0?-1:i===SEC.length-1?1:0,g=new THREE.Group(),K=boxKit(),seats=[];
    const doors=DOORS[i].map(z=>[z-.65,z+.65]);
    /* along each side: green below the sill, yellow sill line, windows (or glass doors), yellow cant line, dark vent band */
    const cuts=[-l/2,...doors.flat(),l/2];
    for(const sx of [-1,1]){const xo=sx*(hw-.025),xi=sx*(hw-.075);
      for(let c=0;c<cuts.length-1;c++){const a=cuts[c],b=cuts[c+1],m=(a+b)/2,L=b-a,isDoor=c%2===1;
        if(!isDoor){K.box(A.green,.05,.9,L,xo,.6,m);K.box(A.green2,.06,.1,L,xo,.2,m);K.box(A.yel,.055,.12,L,xo,1.11,m);K.box(A.glass,.02,1.14,L,sx*(hw-.03),1.74,m);
          K.box(A.blk,.06,.05,L,xo,1.19,m);K.box(A.blk,.06,.05,L,xo,2.3,m);const n=Math.max(1,Math.round(L/1.55));for(let k=0;k<=n;k++)K.box(A.blk,.06,1.14,.07,xo,1.74,a+k*L/n);
          K.box(A.iwall,.03,.76,L,xi,.76,m);K.box(A.iwall,.13,.03,L,sx*(hw-.12),1.15,m)}
        else{for(const z of [a,m,b])K.box(A.blk,.07,1.98,.08,xo,1.33,z);K.box(A.blk,.07,.06,L,xo,2.3,m);K.box(A.glass,.02,1.9,L,sx*(hw-.03),1.34,m);K.box(A.under,.06,.14,L,xo,.27,m);
          K.box(A.yel,.03,.9,.04,sx*(hw-.1),1.0,a+.05);K.box(A.yel,.03,.9,.04,sx*(hw-.1),1.0,b-.05)}}
      K.box(A.yel,.055,.07,l,xo,2.36,0);K.box(A.vent,.055,.36,l,xo,2.575,0);K.box(A.iwall,.03,.2,l,xi,2.4,0);
      K.box(A.iceil,.34,.02,l,sx*(hw-.24),2.44,0,0,0,-sx*.55);K.box(A.strip,.16,.02,l-.3,sx*.52,2.485,0);
      K.box(A.roof,.36,.06,l,sx*(hw-.16),2.86,0,0,0,-sx*.5)}
    K.box(A.roof,W-.32,.12,l,0,2.83,0);K.box(A.roof,W-.7,.1,l-.1,0,2.93,0);K.box(A.floor,W-.12,.06,l,0,.36,0);K.box(A.under,W-.16,.2,l-.2,0,.22,0);K.box(A.iceil,W-.75,.03,l,0,2.5,0);
    /* bogie skirts and wheels showing below the body */
    for(const z of cab?[-cab*l*.18]:[0])for(const sx of [-1,1]){K.box(A.under,.08,.16,2.2,sx*(hw-.1),.12,z);for(const dz of [-.9,.9])K.cyl(A.under,.33,.08,sx*(hw-.22),.33,z+dz,0,0,Math.PI/2)}
    /* articulations: bellows round the open gangway */
    for(const e of [-1,1]){if(e===cab)continue;const z=e*(l/2+.04);for(const sx of [-1,1])K.box(A.bellow,.1,2.45,.16,sx*(hw-.1),1.52,z);K.box(A.bellow,W-.2,.12,.16,0,2.72,z);K.box(A.bellow,W-.2,.1,.16,0,.3,z)}
    if(i===2){const p=new THREE.Group();p.position.set(0,3.0,0);g.add(p);const pm=A.blk;for(const[ry,rx,y,z] of [[0,.55,.35,.3],[0,-.55,1,.3]]){const a=new THREE.Mesh(new THREE.BoxGeometry(.06,.06,1.6),pm);a.rotation.x=rx;a.position.set(0,y,z);p.add(a)}
      const hd=new THREE.Mesh(new THREE.BoxGeometry(1.6,.05,.25),pm);hd.position.set(0,1.38,-.05);p.add(hd);K.box(A.vent,1.4,.25,2.2,0,3.1,-1.8)}
    if(i===1||i===3)K.box(A.vent,1.5,.32,2.6,0,3.14,0);
    /* cab: green nose with a black bumper, raked windscreen in a black frame with yellow edges, silver cap */
    let zlo=-l/2+.25,zhi=l/2-.25;
    if(cab){const s=cab,zc=s*l/2,F=(dz)=>zc+s*dz;
      K.box(A.green,W-.06,.92,.7,0,.6,F(.35));for(const sx of [-1,1]){K.box(A.green,.34,.92,.34,sx*(hw-.17),.6,F(.56),0,sx*s*.55,0);K.box(A.yel,.05,1.32,.05,sx*(hw-.05),1.76,F(.42),-s*.12,0,0)}
      K.box(A.green2,W-.5,.36,.22,0,.36,F(.8));K.box(A.blk,W-.36,.11,.05,0,.63,F(.72));K.box(A.yel,W-.1,.1,.7,0,1.11,F(.35));
      for(const sx of [-1,1]){K.box(A.lamp,.3,.1,.03,sx*.78,.88,F(.715));K.box(A.tail,.12,.08,.03,sx*.95,.72,F(.715));
        K.box(A.green,.05,.9,.4,sx*(hw-.025),.6,F(.2));K.box(A.glass,.02,1.14,.45,sx*(hw-.03),1.74,F(.25))}
      K.box(A.glass,W-.24,1.3,.03,0,1.8,F(.6),-s*.12,0,0);for(const sx of [-1,1])K.box(A.blk,.14,1.34,.12,sx*(hw-.12),1.78,F(.55),-s*.12,0,0);
      K.box(A.blk,W-.1,.14,.5,0,2.48,F(.4));K.box(A.roof,W-.12,.3,.55,0,2.68,F(.3));K.box(A.blk,W-.2,.18,.08,0,1.15,F(.66));
      const sg=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.32),sign);sg.position.set(0,2.27,F(.5));sg.rotation.y=s>0?0:Math.PI;g.add(sg);signs.push(sg);
      K.box(A.floor,W-.2,.05,.75,0,.36,F(.35));K.box(A.cab,.6,.5,.55,.35,.65,F(.1));K.box(A.cab,W-.3,.5,.3,0,.95,F(.55));   /* driver's seat and desk */
      K.box(A.iwall,W-.1,.95,.04,0,.86,zc-s*.62);K.box(A.glass,W-.1,1.05,.02,0,1.86,zc-s*.62);
      for(const sx of [-1,1]){const lg=new THREE.Mesh(new THREE.PlaneGeometry(.9,.34),logo);lg.position.set(sx*(hw+.004),.72,zc-s*1.25);lg.rotation.y=sx*Math.PI/2;g.add(lg)}
      if(s>0)zhi=zc-s*.75;else zlo=zc-s*.75}
    if(i===1)for(const sx of [-1,1]){const nm=new THREE.Mesh(new THREE.PlaneGeometry(.34,.34),numM);nm.position.set(sx*(hw-.045),1.95,-1.6);nm.rotation.y=sx*Math.PI/2;g.add(nm)}
    /* seats: facing pairs, two on the left and one on the right of the aisle, in the free stretches between doors */
    const blocked=doors.map(([a,b])=>[a-.2,b+.2]);const free=[];let at=zlo;for(const[a,b]of blocked){if(a>at)free.push([at,Math.min(a,zhi)]);at=Math.max(at,b)}if(zhi>at)free.push([at,zhi]);
    const seat=(x,z,f)=>{K.box(A.plinth,.46,.34,.5,x,.55,z);K.box(A.red,.44,.09,.44,x,.765,z+f*.02);K.box(A.back,.44,.58,.08,x,1.1,z-f*.24,-f*.1,0,0);K.box(A.red,.44,.2,.12,x,1.47,z-f*.28);
      K.box(A.steel,.36,.03,.03,x,1.61,z-f*.28);for(const d of [-.17,.17])K.box(A.steel,.03,.08,.03,x+d,1.57,z-f*.28);seats.push({x,z,f,win:Math.abs(x)>.8})};
    for(const[a,b]of free){const nb=Math.floor((b-a)/1.7);if(nb<1)continue;const s0=a+(b-a-nb*1.7)/2;
      for(let k=0;k<nb;k++){const s=s0+k*1.7;for(const[x]of [[-.88],[-.42],[.88]]){seat(x,s+.36,1);seat(x,s+1.34,-1)}
        for(const x of [-.19,.63]){K.cyl(A.steel,.02,2.12,x,1.44,s+.06);K.box(A.btn,.05,.09,.05,x,1.3,s+.06)}}}
    for(const[a,b]of doors){K.cyl(A.steel,.022,2.12,0,1.44,(a+b)/2);K.box(A.btn,.06,.1,.06,0,1.3,(a+b)/2)}
    for(const x of [-.25,.58])K.cyl(A.steel,.018,l-.5,x,2.2,0,Math.PI/2,0,0);
    K.build(g,noCast);scene.add(g);secs.push({g,l,seats})}
  secs.signs=signs;return secs}
/* the seat view: sit by any window, look anywhere; tap or click a window seat to move to it */
function tramSit(R,i,k){const st=R.secs[i].seats[k];R.seat={i,k};R.lookP=-.05;R.lookY=Math.asin(.55*Math.sign(st.x)*st.f)}
function tramNearestSeat(R,x,z){let b=null,bd=1e18;const v=new THREE.Vector3();R.secs.forEach((s,i)=>s.seats.forEach((st,k)=>{if(!st.win)return;s.g.localToWorld(v.set(st.x,1.5,st.z));const d=(v.x-x)**2+(v.z-z)**2;if(d<bd){bd=d;b=[i,k]}}));return b}
function tramPick(cx,cy){const R=RIDE_T;if(!R)return false;const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(cx/innerWidth*2-1,-(cy/innerHeight)*2+1),camera);
  let b=null,bd=.75,v=new THREE.Vector3();R.secs.forEach((s,i)=>s.seats.forEach((st,k)=>{if(!st.win||R.seat&&R.seat.i===i&&R.seat.k===k)return;s.g.localToWorld(v.set(st.x,1.0,st.z));const t=v.clone().sub(ray.ray.origin).dot(ray.ray.direction);if(t<.3||t>40)return;
    const d=ray.ray.distanceToPoint(v)/Math.max(1,t*.12);if(d<bd){bd=d;b=[i,k]}}));if(b){tramSit(R,b[0],b[1]);return true}return false}
function tramSeatStep(d){const R=RIDE_T;if(!R)return;const L=[];R.secs.forEach((s,i)=>s.seats.forEach((st,k)=>{if(st.win)L.push([i,k])}));const c=L.findIndex(([i,k])=>R.seat&&i===R.seat.i&&k===R.seat.k);const n=L[(c+d+L.length)%L.length];tramSit(R,n[0],n[1])}
