/* ================= seabirds of Korkeasaari: the black-headed gull colony on Korkeasaarenluoto, and great cormorants =================
   Korkeasaarenluoto (0.1 ha of granite off Korkeasaari's west shore, a nature reserve since 2019) is one of Helsinki's black-headed gull
   colonies: 225 pairs in 2016, with common terns (up to 90 pairs) and a few herring, lesser and great black-backed gull pairs nesting in
   their company (the gulls drive off crows and other egg thieves, so other birds seek them out). The colony is drawn with instanced meshes:
   all its birds cost a handful of draw calls. Cormorants (merimetso, Phalacrocorax carbo sinensis) swim low, dive with a little leap, fish
   under water for half a minute, rest on stones and the islet with their wings held out to dry, and fly low over the water. */

/* an open wing for a flying or wing-drying bird: the arm (shoulder to wrist) and the hand (wrist to tip), cambered panels coloured per
   species; the hand ends either in a closed point (gulls) or in separate primaries with gaps between them (cormorants). Right side for sd=1. */
function wingGeo(o,sd){
  const geo=(P,I,U,C)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g};
  const grid=(NU,NV,f,P,U,C,I)=>{const o0=P.length/3;for(let a=0;a<=NU;a++)for(let b=0;b<=NV;b++){const r=f(a/NU,b/NV);P.push(r[0],r[1],r[2]*sd);U.push(b/NV*1.2,a/NU*2);C.push(r[3][0],r[3][1],r[3][2])}
    for(let a=0;a<NU;a++)for(let b=0;b<NV;b++){const q=o0+a*(NV+1)+b;I.push(q,q+1,q+NV+1,q+1,q+NV+2,q+NV+1)}};
  const camb=(c,v)=>o.camb*c*Math.sin(Math.PI*Math.min(1,v*1.25));
  /* arm */
  const A={P:[],U:[],C:[],I:[]};grid(8,5,(u,v)=>{const lead=o.ax0+(o.ax1-o.ax0)*u,c=o.ca0+(o.ca1-o.ca0)*u;return[lead-v*c,camb(c,v)*(1-.3*u),u*o.La,o.col('arm',u,v)]},A.P,A.U,A.C,A.I);
  /* hand: leading edge swept back from the wrist; inner panel, then either a pointed tip or fingers */
  const H={P:[],U:[],C:[],I:[]},xl=u=>-u*o.sweep*o.Lh;
  if(!o.np){grid(10,5,(u,v)=>{const c=o.ch0*Math.pow(1-u,.75)+.004;return[xl(u)-v*c,camb(c,v)*(1-u),u*o.Lh,o.col('hand',u,v)]},H.P,H.U,H.C,H.I)}
  else{const fu=o.fu,cA=u=>o.ch0*(u<fu?1:1-(u-fu)/(1-fu)*.3);
    grid(4,6,(u0,v)=>{const u=u0*fu,c=cA(u);return[xl(u)-v*c,camb(c,v),u*o.Lh,o.col('hand',u,v)]},H.P,H.U,H.C,H.I);
    for(let k=0;k<o.np;k++){const vc=(k+.5)/o.np,end=1-.07*Math.abs(k-o.np*.3)/o.np*3;   /* the longest primaries a little behind the leading edge */
      grid(8,2,(s,w)=>{const u=fu+(end-fu)*s,c=cA(u);let hw=.5/o.np*(1-.5*s);if(s>.8)hw*=Math.sqrt(Math.max(0,1-((s-.8)/.2)**2))+.05;const v=vc+(w-.5)*2*hw;return[xl(u)-v*c,camb(c,v)*(1-s),u*o.Lh,o.col('prim',s,v)]},H.P,H.U,H.C,H.I)}}
  return{arm:geo(A.P,A.I,A.U,A.C),hand:geo(H.P,H.I,H.U,H.C),wrist:[o.ax1,0,o.La*sd]}}

/* per species open-wing descriptions (metres) */
const WINGS={
  /* naurulokki: span ~1 m; pale grey arm, the outer wing's white leading wedge and the black trailing edge of the primaries */
  bhgul:{La:.2,Lh:.27,ax0:.02,ax1:.0,ca0:.13,ca1:.12,ch0:.12,sweep:.32,camb:.06,
    col:(p,u,v)=>{const G=[.47,.50,.55],W=[.9,.91,.92],B=[.03,.03,.035];if(p==='arm')return v>.86?W:G;if(v<.32||u>.93&&v<.5)return W;if(u>.45&&v>.55)return B;return G}},
  /* merimetso: span ~1.4 m, broad arm, fingered hand; bronze-brown coverts with dark edges, blackish flight feathers */
  cormor:{La:.29,Lh:.36,ax0:.03,ax1:.0,ca0:.2,ca1:.19,ch0:.19,sweep:.18,camb:.05,np:6,fu:.42,
    col:(p,u,v)=>{const Br=[.05,.042,.026],Bl=[.017,.016,.015];if(p==='prim')return Bl;if(v<.5){const e=Math.pow(Math.abs(Math.sin(u*40+v*9)),12)*.6;return[Br[0]*(1-e)+Bl[0]*e,Br[1]*(1-e)+Bl[1]*e,Br[2]*(1-e)+Bl[2]*e]}return Bl}}};

/* ---------- species descriptions ---------- */
/* selkälokki, lesser black-backed gull (Larus fuscus fuscus, the Baltic race): 48-56 cm, slim, black mantle, yellow legs, yellow bill with red spot */
BSPEC.lbbgul=o=>BSPEC.hergul({k:1.12,mantle:[.022,.022,.027],legCol:[.72,.56,.06],ring:[.6,.08,.05],blackFrom:.25,...(o||{})});
/* merilokki, great black-backed gull (Larus marinus): 64-78 cm, the largest gull, blackish mantle, heavy bill, pale pink legs */
BSPEC.gbbgul=o=>BSPEC.hergul({k:1.5,mantle:[.04,.044,.05],billL:.05,billD:1.4,legCol:[.70,.58,.57],ring:[.62,.1,.06],blackFrom:.35,...(o||{})});

/* merimetso, great cormorant (Phalacrocorax carbo sinensis): 80-100 cm bill to tail, wingspan 1.3-1.5 m, 2-2.5 kg. Glossy black with a
   bronze-brown back and wings scaled with black, a white cheek and throat round bare yellow skin at the base of the long hooked bill,
   emerald-green eye; in spring a white thigh patch and fine white plumes on the head. Legs set far back, short black tarsi, all four toes
   webbed; a long stiff wedge-shaped tail. Built in the swimming posture (body level, neck up); standing, the body is pitched up about the
   hip. fly=true gives the outstretched neck of a bird in flight. */
BSPEC.cormor=(o={})=>{const sm=(e0,e1,x)=>{const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0)));return t*t*(3-2*t)},mixc=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
  const BL=[.012,.013,.014],BR=[.05,.042,.026],WH=[.80,.80,.77],SK=[.62,.40,.05],mo=new Date().getMonth(),breed=mo<=5,plumes=mo>=1&&mo<=3;
  const scale=(x,z)=>{const e=Math.pow(Math.abs(Math.sin(x*190+Math.sin(z*90)*2)*Math.sin(z*170+x*40)),.5);return e};   /* bronze feathers with black edges */
  let body=[[-.245,.180,.012,.012,.012],[-.225,.182,.040,.034,.034],[-.19,.185,.062,.052,.056],[-.14,.188,.076,.062,.068],[-.08,.190,.082,.066,.072],[-.02,.193,.080,.064,.070],
    [.03,.198,.070,.056,.062],[.07,.208,.054,.044,.050]];
  let head=[[.170,.368,.021,.021,.021],[.182,.382,.026,.025,.026],[.200,.392,.028,.024,.027],[.222,.395,.026,.021,.024],[.242,.392,.020,.016,.019],[.258,.388,.013,.011,.013],[.268,.385,.008,.007,.009]];
  let neck=[.185,.37],dx=0,dy=0;
  if(o.fly){body=body.concat([[.11,.212,.036,.032,.034],[.15,.214,.029,.027,.028],[.19,.218,.026,.025,.025],[.23,.222,.024,.023,.023],[.255,.226,.023,.022,.022]]);dx=.255-.185+.005;dy=.226-.37+.002}
  else body=body.concat([[.10,.226,.038,.034,.036],[.125,.255,.030,.028,.029],[.145,.290,.027,.025,.026],[.162,.325,.025,.024,.024],[.178,.355,.024,.023,.023],[.190,.378,.023,.022,.022]]);
  head=head.map(p=>[p[0]+dx,p[1]+dy,p[2],p[3],p[4]]);neck=[neck[0]+dx,neck[1]+dy];const X0=.264+dx,Y0=.385+dy;
  return{k:1,lo:o.lo||1,sepWings:!!o.sepWings,noWings:!!o.fly,neck,ex:2.15,hex:2.3,uvK:22,body,head,
   bodyCol:(t,ca,sa,x,y,z)=>{let c=BL;if(ca>.35&&x<.07&&x>-.2)c=mixc(BL,BR,sm(.35,.6,ca)*.85*(1-scale(x,z)*.8));
     if(breed&&Math.abs(sa)>.55&&ca<.1){const d=Math.hypot((x+.12)/.04,(y-.16)/.03);c=mixc(c,WH,sm(1.2,.7,d))}return c},
   headCol:(t,ca,sa,x,y,z)=>{const X=x-dx,Y=y-dy;let c=BL;const skin=sm(.238,.248,X)*sm(.394,.386,Y);const wh=sm(.196,.212,X)*sm(.393,.383,Y)*(1-skin);
     c=mixc(c,WH,wh);c=mixc(c,SK,skin);if(plumes&&X<.23&&Y>.37){const n=Math.pow(Math.abs(Math.sin(x*900+z*700)*Math.sin(y*800)),6);c=mixc(c,WH,n*.7)}return c},
   bill:{x0:X0,len:.07,rictus:X0-.014,pu:.55,pl:.6,
     gape:t=>Y0-.002*t-.006*sm(.86,1,t),
     hu:t=>(.0075*(1-.45*t)+.0035*Math.exp(-(((t-.93)/.05)**2)))*(t<.97?1:Math.sqrt(Math.max(0,1-((t-.97)/.03)**2)))+.0003,
     hl:t=>.0055*(1-.4*t)*(t<.9?1:Math.max(0,1-(t-.9)/.1))+.0003,
     wu:t=>.0085*(1-.72*t)+.0008,wl:t=>.008*(1-.72*t)+.0007,
     col:(t,up)=>t<.1?SK:up?(t>.9?[.1,.09,.08]:[.06,.06,.06]):[.38,.34,.26]},
   eye:{x:.232+dx,y:.399+dy,r:.0052,iris:0x157a3c,sink:.68},
   wing:{top:[[.06,.245],[.03,.252],[-.02,.255],[-.08,.254],[-.14,.248],[-.19,.238],[-.23,.226],[-.26,.214],[-.29,.205]],bot:[[.07,.205],[.055,.175],[.02,.155],[-.03,.145],[-.09,.145],[-.14,.152],[-.19,.165],[-.24,.185],[-.285,.198]],
     gap:.005,bulge:.007,panel:.6,p0:.42,stag:.05,np:6,fw:.012,cross:.58,
     col:(u,v,i,f)=>{if(i<0){const e=Math.pow(Math.abs(Math.sin(u*44)*Math.sin(v*14)),.35);return mixc(BL,BR,(1-e)*.9*(v<.8?1:.3))}return[.018,.017,.016]},
     covCol:(u,v)=>mixc(BL,BR,.8-Math.pow(Math.abs(Math.sin(u*60+v*20)),6)*.6),scapCol:(u,v)=>mixc(BL,BR,.7-Math.pow(Math.abs(Math.sin(u*50+v*15)),6)*.5)},
   tail:{at:[-.235,.182],rest:1.62,n:14,len:.17,w:.026,round:.35,spread:.03,stack:.002,keel:.1,col:()=>[.015,.015,.016]},
   under:{col:BL,s:[.04,.02,.03],p:[-.23,.168,0],r:.1},
   legs:{x:-.12,z:.045,tars:.062,r0:.0065,r1:.0075,col:[.02,.02,.022],tr:.0045,claw:.01,clawCol:[.03,.03,.03],toes:[[.5,.075],[.05,.095],[.45,.06],[0,.035]],web:[.02,.02,.022],
     thigh:{r0:.013,r1:.011,h:.035,col:BL,tilt:.1}}}};

/* fewer draw calls: eyes (their own material each) painted into the bill material, then everything merged again per part */
function birdEyesToBill(m){const M=birdMats();m.g.traverse(o=>{if(o.isMesh&&!o.material.vertexColors&&o.material!==M.mouth&&o.material.color){const n=o.geometry.attributes.position.count,c=o.material.color,C=new Float32Array(n*3);for(let i=0;i<n;i++){C[i*3]=c.r;C[i*3+1]=c.g;C[i*3+2]=c.b}o.geometry.setAttribute('color',new THREE.BufferAttribute(C,3));if(o.geometry.attributes.uv)o.geometry.deleteAttribute('uv');o.material=M.bill}});return birdMerge(m)}

/* ---------- baking a bird into plain geometry (for instancing): feather, flight-feather and bare-part (bill, eyes, legs) groups ---------- */
const SBM={bare:null};
function birdBake(m,opt={}){const M=birdMats();if(!SBM.bare)SBM.bare=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.45});
  m.g.updateMatrixWorld(true);const inv=m.g.matrixWorld.clone().invert(),hinv=m.headG.matrixWorld.clone().invert();
  const out={body:{fe:[],fl:[],ba:[]},head:{fe:[],fl:[],ba:[]}};
  const under=(o,a)=>{let p=o;while(p){if(p===a)return true;p=p.parent}return false},vis=o=>{let p=o;while(p){if(!p.visible)return false;p=p.parent}return true};
  m.g.traverse(o=>{if(!o.isMesh||!vis(o))return;if(opt.noLegs&&m.legs.some(l=>under(o,l)))return;const inHead=opt.head&&under(o,m.headG);
    const g=o.geometry.clone();g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inHead?hinv:inv,o.matrixWorld));const key=o.material===M.feather?'fe':o.material===M.flight?'fl':'ba';
    if(!g.attributes.color){const n=g.attributes.position.count,c=o.material.color||new THREE.Color(1,1,1),C=new Float32Array(n*3);for(let i=0;i<n;i++){C[i*3]=c.r;C[i*3+1]=c.g;C[i*3+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(C,3))}
    if(key==='ba'&&g.attributes.uv)g.deleteAttribute('uv');if(key!=='ba'&&!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
    for(const n of Object.keys(g.attributes))if(!['position','normal','color','uv'].includes(n))g.deleteAttribute(n);(inHead?out.head:out.body)[key].push(g)});
  const merge=L=>{if(!L.length)return null;const names=Object.keys(L[0].attributes),A={},I=[];let base=0;for(const n of names)A[n]=[];
    for(const g of L){for(const n of names){const a=g.attributes[n];for(let i=0;i<a.count*a.itemSize;i++)A[n].push(a.array[i])}const ix=g.index?g.index.array:[...Array(g.attributes.position.count).keys()];for(const i of ix)I.push(i+base);base+=g.attributes.position.count}
    const G2=new THREE.BufferGeometry();for(const n of names)G2.setAttribute(n,new THREE.Float32BufferAttribute(A[n],L[0].attributes[n].itemSize));G2.setIndex(I);return G2};
  const R={body:{},head:{},mats:{fe:M.feather,fl:M.flight,ba:SBM.bare}};for(const p of ['body','head'])for(const k of ['fe','fl','ba'])R[p][k]=merge(out[p][k]);
  R.neck=m.headG.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);return R}

/* ================= the colony ================= */
const COL={on:false,built:false,birds:[],mesh:{},t:0,sndT:0,alarm:0,playing:[],dummy:new THREE.Object3D(),q:new THREE.Quaternion(),m4:new THREE.Matrix4(),m5:new THREE.Matrix4(),e:new THREE.Euler(0,0,0,'YXZ'),grp:null,near:1e9};
/* the islet itself: Korkeasaarenluoto is bare, ice-smoothed granite (a "whaleback") with a little grass in its cracks. The ground data has it
   as a flat shelf, so a low rock dome is laid over it, with the same granite photo textures as the shore stones. Its height is known exactly,
   so feet stand on it. */
function colRockH(x,z){const P=COLONY.poly;if(!inPoly(x,z,P)){return -9}let d=1e9;for(let i=0,j=P.length-1;i<P.length;j=i++){const ax=P[j][0],az=P[j][1],bx=P[i][0],bz=P[i][1],dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);d=Math.min(d,Math.hypot(x-ax-dx*t,z-az-dz*t))}
  const h=Math.min(1,d/7),bump=.35*Math.sin(x*.31+1.3)*Math.sin(z*.23+.4)+.18*Math.sin(x*.9+z*.6);return SEA-.35+Math.pow(h,.7)*(2.1+bump*h)}
/* round the islet the rock runs on under the water */
function colSkirt(x,z){let best=1e9;for(const p of COLONY.poly)best=Math.min(best,Math.hypot(x-p[0],z-p[1]));return SEA-.35-Math.min(3,best*.5)}
function colRock(){const P=COLONY.poly;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of P){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])}x0-=9;x1+=9;z0-=9;z1+=9;
  const S=.8,nx=Math.ceil((x1-x0)/S),nz=Math.ceil((z1-z0)/S),Pp=[],U=[],C=[],I=[],H=new Float32Array((nx+1)*(nz+1));
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=x0+i*S,z=z0+j*S;let h=colRockH(x,z);if(h<-8)h=colSkirt(x,z);   /* skirt into the sea round the edge */H[j*(nx+1)+i]=h;
    Pp.push(x,h,z);U.push(x*.5,z*.5);const g=.85+.15*Math.sin(x*1.7+z*2.3),gu=h>SEA+.6?.15*Math.max(0,Math.sin(x*2.9)*Math.sin(z*3.7)):0;C.push(g+gu,g+gu,g*.98+gu)}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const q=j*(nx+1)+i;I.push(q,q+nx+1,q+1,q+1,q+nx+1,q+nx+2)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(Pp,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
  const ld=new THREE.TextureLoader(),tc=ld.load('data/tex/rocks/r0_c.jpg'),tn=ld.load('data/tex/rocks/r0_n.jpg');for(const t of [tc,tn]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4}tc.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.MeshStandardMaterial({map:tc,normalMap:tn,roughness:.85,vertexColors:true});mulColor(m,mix(float(.45),float(1),smoothstep(SEA-.1,SEA+.3,positionWorld.y)));
  const mesh=new THREE.Mesh(g,m);mesh.receiveShadow=true;mesh.castShadow=true;mesh.userData.colRock=true;return mesh}
function colBuild(){if(COL.built)return;COL.built=true;try{
  const grp=COL.grp=new THREE.Group();grp.userData.noGround=true;scene.add(grp);grp.add(colRock());
  const lo=.42,bake=(S,opt)=>{const m=birdModel(S);return birdBake(m,opt)};
  /* naurulokki in breeding dress (the chocolate hood), whatever the month: the colony is there for the nesting */
  const B=bake(BSPEC.bhgul({summer:true,lo}),{head:true}),Fy=bake(BSPEC.bhgul({summer:true,lo:.32,noWings:true}),{noLegs:true});
  /* sitting: the same bird with its legs folded under, the belly down in the nest cup */
  const Bs=bake(BSPEC.bhgul({summer:true,lo}),{head:true,noLegs:true});let minY=1e9;{const p=Bs.body.fe.attributes.position;for(let i=0;i<p.count;i++)minY=Math.min(minY,p.getY(i))}const sitDy=.012-minY;
  for(const k of ['fe','fl'])if(Bs.body[k])Bs.body[k].translate(0,sitDy,0);COL.sitDy=sitDy;COL.neck=B.neck;
  const NMAX=170,mk=(g,mat,n)=>{if(!g)return null;const im=new THREE.InstancedMesh(g,mat,n);im.count=0;im.frustumCulled=false;im.castShadow=true;im.receiveShadow=true;im.userData.keep=true;grp.add(im);return im};
  const M=B.mats;COL.mesh={sfe:mk(B.body.fe,M.fe,NMAX),sfl:mk(B.body.fl,M.fl,NMAX),sba:mk(B.body.ba,M.ba,NMAX),
    tfe:mk(Bs.body.fe,M.fe,NMAX),tfl:mk(Bs.body.fl,M.fl,NMAX),hfe:mk(B.head.fe,M.fe,NMAX*2),hba:mk(B.head.ba,M.ba,NMAX*2),
    ffe:mk(Fy.body.fe,M.fe,60),ffl:mk(Fy.body.fl,M.fl,60),fba:mk(Fy.body.ba,M.ba,60)};
  for(const sd of [-1,1]){const w=wingGeo(WINGS.bhgul,sd);COL.mesh['wa'+sd]=mk(w.arm,M.fl,60);COL.mesh['wh'+sd]=mk(w.hand,M.fl,60);COL['wrist'+sd]=w.wrist}
  COL.shoulder=[.03*.86,.17*.86,.034*.86];
  /* nests: shallow cups of dry grass and seaweed on the rock */
  {const g=new THREE.TorusGeometry(.13,.06,5,12);g.rotateX(Math.PI/2);g.scale(1,.55,1);const p=g.attributes.position,C=[];for(let i=0;i<p.count;i++){const v=.7+Math.random()*.5;C.push(.21*v,.17*v,.10*v)}g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
    COL.mesh.nest=mk(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),120);COL.mesh.nest.castShadow=false}
  /* nest sites over the islet, a body length or two apart, not on the wet shore rim */
  const P=COLONY.poly,nests=[];for(let n=0;n<4000&&nests.length<78;n++){const x=96+Math.random()*30,z=1164+Math.random()*57;if(!inPoly(x,z,P))continue;const h=colRockH(x,z);if(h<SEA+.5)continue;if(nests.some(q=>Math.hypot(q.x-x,q.z-z)<1.25))continue;nests.push({x,z,y:h})}
  COL.nests=nests;const nm=COL.mesh.nest;nests.forEach((q,i)=>{COL.dummy.position.set(q.x,q.y+.012,q.z);COL.dummy.rotation.set(0,Math.random()*6.3,0);COL.dummy.scale.setScalar(.9+Math.random()*.3);COL.dummy.updateMatrix();nm.setMatrixAt(i,COL.dummy.matrix)});nm.count=nests.length;nm.instanceMatrix.needsUpdate=true;
  /* the birds: one of each pair on the nest (now and then standing up to turn the eggs), many partners beside them, a few loafing on the
     shore rocks and swimming off the islet, the rest in the air over the colony */
  const BIRDS=COL.birds;nests.forEach((q,i)=>{BIRDS.push({nest:i,x:q.x,z:q.z,y:q.y+.006,yaw:Math.random()*6.3,pose:Math.random()<.85?'sit':'stand',t:Math.random()*20,hy:0,hp:0,ty:0,tp:0,ht:Math.random()});
    if(Math.random()<.55){const a=Math.random()*6.3,x=q.x+Math.cos(a)*.55,z=q.z+Math.sin(a)*.55;BIRDS.push({nest:i,mate:true,x,z,y:colRockH(x,z)+.004,yaw:Math.random()*6.3,pose:'stand',t:Math.random()*30,hy:0,hp:0,ty:0,tp:0,ht:Math.random()})}});
  for(let n=0;n<14;n++){const a=Math.random()*6.3,r=22+Math.random()*45;let x=COLONY.c[0]+Math.cos(a)*r,z=COLONY.c[1]+Math.sin(a)*r*1.4;if(!isWater(x,z)||colRockH(x,z)>-8)continue;BIRDS.push({x,z,y:SEA,yaw:Math.random()*6.3,pose:'float',t:Math.random()*30,hy:0,hp:0,ty:0,tp:0,ht:Math.random()})}
  for(let n=0;n<22;n++)BIRDS.push(colFlyer(null));
  /* their neighbours: a few herring, lesser and great black-backed gull pairs on the islet's higher rocks (their nests are bigger and spaced out) */
  const comp=[[BSPEC.hergul,3],[BSPEC.lbbgul,2],[BSPEC.gbbgul,1]],L={fe:[],fl:[],ba:[]};for(const[f,n]of comp)for(let k=0;k<n*2;k++){let spot=null;for(let t=0;t<200&&!spot;t++){const x=96+Math.random()*30,z=1164+Math.random()*57;if(!inPoly(x,z,P))continue;const h=colRockH(x,z);if(h<SEA+.9)continue;if(nests.some(q=>Math.hypot(q.x-x,q.z-z)<1.4))continue;spot={x,z,y:h}}if(!spot)continue;
    const S=f({lo:.5}),Bk=bake(S,{noLegs:k%2===0}),m4=new THREE.Matrix4().compose(new THREE.Vector3(spot.x,spot.y+(k%2===0?.012-(()=>{let mn=1e9;const p=Bk.body.fe.attributes.position;for(let i=0;i<p.count;i++)mn=Math.min(mn,p.getY(i));return mn})():.004),spot.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,Math.random()*6.3,0)),new THREE.Vector3(1,1,1));
    for(const key of ['fe','fl','ba'])if(Bk.body[key]){const g=Bk.body[key].clone();g.applyMatrix4(m4);L[key].push(g)}if(k%2===0)nests.push({x:spot.x,z:spot.z,y:spot.y,big:true})}
  for(const key of ['fe','fl','ba'])if(L[key].length){const merged=birdBake.mergeList(L[key]);const me=new THREE.Mesh(merged,B.mats[key]);me.castShadow=me.receiveShadow=true;grp.add(me)}
  COL.on=true}catch(e){console.warn('colony',e);report&&report('colony: '+e.message)}}
birdBake.mergeList=L=>{const names=Object.keys(L[0].attributes),A={},I=[];let base=0;for(const n of names)A[n]=[];for(const g of L){for(const n of names){const a=g.attributes[n];for(let i=0;i<a.count*a.itemSize;i++)A[n].push(a.array[i])}const ix=g.index?g.index.array:[...Array(g.attributes.position.count).keys()];for(const i of ix)I.push(i+base);base+=g.attributes.position.count}
  const G2=new THREE.BufferGeometry();for(const n of names)G2.setAttribute(n,new THREE.Float32BufferAttribute(A[n],L[0].attributes[n].itemSize));G2.setIndex(I);return G2};
/* a gull in the air over the colony: circling, hanging in the wind, gliding, now and then coming down to the rock */
function colFlyer(b,keep){const c=COLONY.c;b=b||{};const o=keep?{x:b.x,z:b.z,y:(b.y||SEA)+.3}:null;Object.assign(b,{pose:'fly',x:c[0]+(Math.random()-.5)*40,z:c[1]+(Math.random()-.5)*60,y:SEA+4+Math.random()*16,yaw:Math.random()*6.3,v:6+Math.random()*3,flap:Math.random()*6,glide:0,roll:0,pitch:0,tx:0,tz:0,ty:0,tt:0,t:15+Math.random()*40});if(o){Object.assign(b,o);b.ty=b.y+4;b.tx=b.x+Math.cos(b.yaw)*8;b.tz=b.z-Math.sin(b.yaw)*8;b.tt=1.5}return b}
function colPick(b){const c=COLONY.c,A=COL.alarm;if(A>.2&&Math.random()<A){/* mobbing: over the intruder's head */b.tx=Pl.x+(Math.random()-.5)*10;b.tz=Pl.z+(Math.random()-.5)*10;b.ty=(Pl.visY??Pl.y)+3+Math.random()*6;b.swoop=Math.random()<.35}
  else{const a=Math.random()*6.3,r=6+Math.random()*28;b.tx=c[0]+Math.cos(a)*r;b.tz=c[1]+Math.sin(a)*r*1.5;b.ty=SEA+4+Math.random()*18;b.swoop=false}b.tt=2+Math.random()*4}
function colonyUpdate(dt){if(!COL.built){if(!TER||!WMASK)return;const d=Math.hypot(camera.position.x-COLONY.c[0],camera.position.z-COLONY.c[1]);if(d<1500)colBuild();return}if(!COL.on)return;
  const cp=camera.position,D=Math.hypot(cp.x-COLONY.c[0],cp.z-COLONY.c[1]),show=D<(BINO.on?2500:900);if(COL.grp.visible!==show)COL.grp.visible=show;if(!show)return;
  const dP=Math.hypot(Pl.x-COLONY.c[0],Pl.z-COLONY.c[1]),A=COL.alarm+=((clamp(1-(dP-18)/50,0,1))-COL.alarm)*Math.min(1,dt*.8);
  /* only near ones cast shadows; refresh slower when far */
  const sh=D<70;if(COL.sh!==sh){COL.sh=sh;for(const k in COL.mesh)if(COL.mesh[k]&&k!=='nest')COL.mesh[k].castShadow=sh}
  COL.t+=dt;const step=D<160||BINO.on?0:D<400?.08:.2;if((COL.acc=(COL.acc||0)+dt)<step)return;const h=COL.acc;COL.acc=0;
  const M=COL.mesh,cnt={s:0,t:0,h:0,f:0},dm=COL.dummy,m4=COL.m4,m5=COL.m5,e=COL.e,q=COL.q,v3=new THREE.Vector3(),sc=new THREE.Vector3(1,1,1),neck=COL.neck,tt=performance.now()/1000;
  const putHead=(b,base)=>{/* head: quick saccades, now and then a long call (thrust forward and up) */if((b.ht-=h)<=0){b.ht=.3+Math.random()*2;b.ty=(Math.random()-.5)*2;b.tp=(Math.random()-.5)*.5;if(Math.random()<.05+A*.15)b.call=1.2}
    const k=1-Math.exp(-h*20);b.hy+=(b.ty-b.hy)*k;b.hp+=(b.tp-b.hp)*k;let pp=b.hp,ny=0;if(b.call>0){b.call-=h;const s=Math.sin(Math.min(1,1.2-b.call)*Math.PI);pp=-.5*s+.6*Math.max(0,1-b.call*2);ny=.01*s}
    e.set(0,b.hy,pp);q.setFromEuler(e);m5.compose(v3.set(neck.x+.006*Math.abs(pp),neck.y+ny+(b.pose==='sit'?COL.sitDy:0),0),q,sc);m5.premultiply(base);M.hfe.setMatrixAt(cnt.h,m5);M.hba.setMatrixAt(cnt.h,m5);cnt.h++};
  for(const b of COL.birds){b.t-=h;
    if(b.pose==='fly'){/* steer toward a target point; flap or glide; bank into turns */if((b.tt-=h)<=0)colPick(b);const dx=b.tx-b.x,dz=b.tz-b.z,want=Math.atan2(-dz,dx);let dy=((want-b.yaw+Math.PI*3)%(Math.PI*2))-Math.PI;const turn=clamp(dy,-1.6*h,1.6*h);b.yaw+=turn;b.roll+=(-clamp(dy*1.2,-.7,.7)-b.roll)*Math.min(1,h*3);
      const v=b.swoop?11:b.v;b.x+=Math.cos(b.yaw)*v*h;b.z-=Math.sin(b.yaw)*v*h;const vy=clamp((b.ty-b.y)*.6,-3,2.5);b.y+=vy*h;b.pitch=clamp(vy*.08,-.4,.3);if(b.y<SEA+.6)b.y=SEA+.6;
      if(b.swoop&&Math.hypot(dx,dz)<3)b.swoop=false;
      if(b.glide>0){b.glide-=h;b.fa=.18}else{b.flap+=h*(vy>.5?3.6:3);b.fa=Math.sin(b.flap*Math.PI*2)*.62+.1;if(Math.random()<h*.25)b.glide=1+Math.random()*2.5}
      /* back to the nest now and then, when the colony is calm */
      if(b.t<=0&&A<.25&&b.home!==undefined){const n=COL.nests[b.home];if(Math.hypot(n.x-b.x,n.z-b.z)<2&&b.y<n.y+1.2){Object.assign(b,{pose:'stand',x:n.x+.5,z:n.z,y:colRockH(n.x+.5,n.z)+.004,t:20+Math.random()*60});}else{b.tx=n.x;b.tz=n.z;b.ty=n.y+.5;b.tt=1}}
      else if(b.t<=0&&b.home===undefined&&A<.25){b.home=(Math.random()*COL.nests.length)|0;if(COL.nests[b.home].big)b.home=undefined;b.t=0}
      if(cnt.f>=60)continue;e.set(b.roll,b.yaw,b.pitch);q.setFromEuler(e);m4.compose(v3.set(b.x,b.y,b.z),q,sc);M.ffe.setMatrixAt(cnt.f,m4);if(M.ffl)M.ffl.setMatrixAt(cnt.f,m4);if(M.fba)M.fba.setMatrixAt(cnt.f,m4);
      for(const sd of [-1,1]){const S=COL.shoulder;e.set(-sd*b.fa,0,0);q.setFromEuler(e);m5.compose(v3.set(S[0],S[1],S[2]*sd),q,sc).premultiply(m4);M['wa'+sd].setMatrixAt(cnt.f,m5);
        const W=COL['wrist'+sd];e.set(-sd*b.fa*.6,b.glide>0?0:sd*.15*Math.cos(b.flap*Math.PI*2),0);q.setFromEuler(e);const m6=new THREE.Matrix4().compose(v3.set(W[0],W[1],W[2]),q,sc).premultiply(m5);M['wh'+sd].setMatrixAt(cnt.f,m6)}
      cnt.f++;continue}
    /* on the rock or the water: alarm sends birds up; calm brings sitters back down */
    if(b.pose!=='float'&&A>.15&&Math.random()<h*A*(b.pose==='sit'?.15:.5)&&cnt.f<55){b.home=b.nest;colFlyer(b,true);continue}
    if(b.pose==='float'&&Math.random()<h*.01&&cnt.f<50){colFlyer(b,true);continue}
    if(b.pose==='stand'&&(b.nest===undefined||b.mate)&&Math.random()<h*.012&&cnt.f<50){if(b.nest!==undefined)b.home=b.nest;colFlyer(b,true);continue}
    if(b.t<=0){b.t=8+Math.random()*30;if(b.nest!==undefined&&!b.mate)b.pose=b.pose==='sit'?(Math.random()<.35?'stand':'sit'):'sit';b.yaw+=(Math.random()-.5)*2.4}
    let y=b.y;if(b.pose==='float'){y=SEA-.1+Math.sin(tt*1.3+b.x)*.02;b.x+=Math.cos(tt*.05+b.z)*h*.05;b.z+=Math.sin(tt*.04+b.x)*h*.05}
    e.set(b.pose==='float'?Math.sin(tt*1.1+b.z)*.05:0,b.yaw,b.pose==='float'?Math.sin(tt*1.3+b.x)*.05:0);q.setFromEuler(e);
    if(b.pose==='stand'){m4.compose(v3.set(b.x,y,b.z),q,sc);M.sfe.setMatrixAt(cnt.s,m4);M.sfl.setMatrixAt(cnt.s,m4);M.sba.setMatrixAt(cnt.s,m4);cnt.s++}
    else{m4.compose(v3.set(b.x,b.pose==='float'?y-COL.sitDy-.05:y,b.z),q,sc);M.tfe.setMatrixAt(cnt.t,m4);M.tfl.setMatrixAt(cnt.t,m4);cnt.t++}
    if(D<350||BINO.on)putHead(b,m4)}
  const set=(k,n)=>{const im=M[k];if(!im)return;im.count=n;im.instanceMatrix.needsUpdate=true;im.visible=n>0};
  set('sfe',cnt.s);set('sfl',cnt.s);set('sba',cnt.s);set('tfe',cnt.t);set('tfl',cnt.t);set('hfe',cnt.h);set('hba',cnt.h);set('ffe',cnt.f);set('ffl',cnt.f);set('fba',cnt.f);for(const sd of [-1,1]){set('wa'+sd,cnt.f);set('wh'+sd,cnt.f)}
  colSound(h,D);colBino(D)}
/* the colony's noise: black-headed gulls' harsh "kraah" calls from birds all over it, thicker and shriller when someone comes close */
function colSound(dt,D){if(!AC||!SND||!SNDON||!BIRD.list||D>380)return;const sp=BIRD.list.find(s=>s.code==='bhgul');if(!sp)return;const now=AC.currentTime;COL.playing=COL.playing.filter(t=>t>now);
  if((COL.sndT-=dt)>0||COL.playing.length>=4)return;COL.sndT=lerp(1.8,.25,clamp(1-D/300,0,1)*.5+COL.alarm*.5)*(.5+Math.random());
  const L=COL.birds,b=L[(Math.random()*L.length)|0],cl=birdNext(sp),buf=ambBuf('birds/'+cl.file);if(!buf)return;if(s3Play(buf,{pos:[b.x,(b.y||SEA)+.2,b.z],vol:.8,ref:7}))COL.playing.push(now+buf.duration)}
function colBino(D){if(!BINO.on||!BIRD.list)return;const v=new THREE.Vector3(COLONY.c[0],SEA+2,COLONY.c[1]).sub(camera.position),L=v.length(),f=camera.getWorldDirection(new THREE.Vector3());if(L>1500||v.dot(f)/L<Math.cos(camera.fov*Math.PI/360*1.4))return;
  for(const code of ['bhgul','hergul']){const sp=BIRD.list.find(s=>s.code===code);if(sp)binoSaw(sp,null,L)}}

/* ================= great cormorants ================= */
const CORM={list:[],built:false,perches:[],t:0};
/* resting places: the bigger shore stones that stand out of the water near Korkeasaari, and the islet's shore rocks */
function cormPerches(){const L=[],c=COLONY.c,rc=new THREE.Raycaster(),dn=new THREE.Vector3(0,-1,0),tmp=new THREE.Vector3();
  for(const S of STONES){for(let i=0;i<S.L.length;i++){const x=S.P[i*2],z=S.P[i*2+1];const M4=S.L[i],e=M4.elements,sy=Math.hypot(e[4],e[5],e[6]),top=e[13]+sy*S.sq*.95;
      if(sy<.42||top<SEA+.12||top>SEA+1.6)continue;let w=0;for(let k=0;k<8;k++)if(isWater(x+Math.cos(k*.785)*2.5,z+Math.sin(k*.785)*2.5))w++;if(w<4)continue;
      const me=new THREE.Mesh(S.near.geometry,CORM.rm||(CORM.rm=new THREE.MeshBasicMaterial()));me.matrixAutoUpdate=false;me.matrix.copy(M4);me.matrixWorld.copy(M4);rc.set(tmp.set(x,top+3,z),dn);const H=rc.intersectObject(me,false);if(!H.length)continue;const n=H[0].face.normal.clone().transformDirection(M4);if(n.y<.8)continue;
      L.push({x,z,y:H[0].point.y+.003,stone:true})}}
  for(let n=0;n<40;n++){const p=COLONY.poly[(Math.random()*COLONY.poly.length)|0],cx=c[0],cz=c[1],x=p[0]+(cx-p[0])*.12,z=p[1]+(cz-p[1])*.12,h=colRockH(x,z);if(h>SEA+.2&&h<SEA+1.2&&!L.some(q=>Math.hypot(q.x-x,q.z-z)<2))L.push({x,z,y:h+.003,islet:true})}
  return L}
function cormMake(){const S=BSPEC.cormor({sepWings:true,lo:.7}),m=birdEyesToBill(birdModel(S));
  /* the body pitches about the hip: level when swimming, upright when standing */
  const hip=new THREE.Vector3(S.legs.x,.11,0),piv=new THREE.Group();piv.position.copy(hip);m.g.remove(m.bodyG);piv.add(m.bodyG);m.bodyG.position.sub(hip);m.g.add(piv);m.piv=piv;
  /* open wings at the shoulders, for drying */
  const wings=[];for(const sd of [-1,1]){const w=wingGeo(WINGS.cormor,sd),root=new THREE.Group(),hand=new THREE.Group(),M=birdMats();root.position.set(.045,.232,.055*sd);root.add(new THREE.Mesh(w.arm,M.flight));hand.position.set(...w.wrist);hand.add(new THREE.Mesh(w.hand,M.flight));root.add(hand);root.userData.hand=hand;root.visible=false;m.bodyG.add(root);wings.push(root)}
  m.wings=wings;m.g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  /* a small fish (a herring or a perch) held crosswise in the bill after some dives */
  const fg=new THREE.SphereGeometry(1,8,6);fg.scale(.075,.016,.01);const fish=new THREE.Mesh(fg,new THREE.MeshStandardMaterial({color:0x9aa6ad,roughness:.3,metalness:.4}));fish.position.set(.33-S.neck[0],.385-S.neck[1],0);fish.rotation.y=Math.PI/2;fish.visible=false;m.headG.add(fish);m.fish=fish;
  /* the flying bird: neck stretched out, legs and folded wings left off, open wings that beat */
  const F=birdEyesToBill(birdModel(BSPEC.cormor({fly:true,lo:.55})));for(const l of F.legs)l.visible=false;F.tailG.rotation.z=2.5+.05;
  const fw=[];for(const sd of [-1,1]){const w=wingGeo(WINGS.cormor,sd),root=new THREE.Group(),hand=new THREE.Group(),M=birdMats();root.position.set(.05,.225,.05*sd);root.add(new THREE.Mesh(w.arm,M.flight));hand.position.set(...w.wrist);hand.add(new THREE.Mesh(w.hand,M.flight));root.add(hand);root.userData.hand=hand;F.bodyG.add(root);fw.push(root)}
  F.wings=fw;F.g.visible=false;F.g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  m.g.userData.noGround=F.g.userData.noGround=true;scene.add(m.g,F.g);return{m,F,S}}
function cormBuild(){CORM.built=true;try{CORM.perches=cormPerches();const n=quality==='fast'?4:6;for(let i=0;i<n;i++){const c=cormMake();c.st='swim';c.t=Math.random()*20;c.yaw=Math.random()*6.3;
    c.roam=i>=n/2;const p=c.roam?cormWater(Pl.x,Pl.z,300):cormWater(COLONY.c[0]+60,COLONY.c[1]-40,160);c.x=p[0];c.z=p[1];c.dives=0;if(i<2&&CORM.perches.length)cormLand(c,true);CORM.list.push(c)}}catch(e){console.warn('cormorants',e);try{report('cormorants: '+e.message)}catch(_){}}}
function cormWater(x0,z0,r){for(let n=0;n<60;n++){const a=Math.random()*6.3,d=Math.random()*r,x=x0+Math.cos(a)*d,z=z0+Math.sin(a)*d;if(isWater(x,z)&&colRockH(x,z)<-8&&seabed(x,z).y<SEA-1.2)return[x,z]}return[x0,z0]}
function cormLand(c,now){const free=CORM.perches.filter(p=>Math.abs(p.x-c.x)<250&&Math.abs(p.z-c.z)<250&&!CORM.list.some(o=>o!==c&&o.perch===p));if(!free.length)return false;free.sort((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)-Math.hypot(b.x-c.x,b.z-c.z));const p=free[Math.min(free.length-1,(Math.random()*3)|0)];c.perch=p;
  if(now){c.st='perch';c.x=p.x;c.z=p.z;c.y=p.y;c.t=40+Math.random()*80;c.dry=Math.random()<.7?20+Math.random()*80:0;c.yaw=Math.random()*6.3;return true}c.st='fly';c.fx=p.x;c.fz=p.z;c.fy=p.y;c.land=true;return true}
function cormUpdate(dt){if(!CORM.built){if(!STONES.length||!TER)return;cormBuild();return}
  const cp=camera.position,tt=performance.now()/1000;
  for(const c of CORM.list){const{m,F}=c;let d=Math.hypot(c.x-cp.x,c.z-cp.z);
    /* the roaming half turn up wherever you are: once far out of sight they move to water (or a stone) 80-300 m from you */
    if(c.roam&&d>550&&!BINO.on&&(c.rt=(c.rt||0)-dt)<=0){c.rt=5;/* natural shores first: near a big stone standing out of the water (those lie only off natural, unbuilt shores) */const nat=CORM.perches.filter(q=>q.stone&&Math.hypot(q.x-cp.x,q.z-cp.z)>80&&Math.hypot(q.x-cp.x,q.z-cp.z)<350),q0=nat.length?nat[(Math.random()*nat.length)|0]:null,a=Math.random()*6.3,r=80+Math.random()*220,p=q0?cormWater(q0.x,q0.z,60):cormWater(cp.x+Math.cos(a)*r,cp.z+Math.sin(a)*r,60);if(isWater(p[0],p[1])&&Math.hypot(p[0]-cp.x,p[1]-cp.z)<400){c.x=p[0];c.z=p[1];c.st='swim';c.t=5+Math.random()*20;c.perch=null;c.dry=0;m.fish.visible=false;if(Math.random()<.4)cormLand(c,true);d=Math.hypot(c.x-cp.x,c.z-cp.z)}}
    const vis=d<(BINO.on?2000:260);c.t-=dt;
    switch(c.st){
    case'swim':{/* low in the water, back awash, bill tilted up; drifts and paddles slowly, looks about, then dives */
      c.x+=Math.cos(c.yaw)*dt*.35;c.z-=Math.sin(c.yaw)*dt*.35;c.yaw+=Math.sin(tt*.3+c.z)*dt*.2;if(!isWater(c.x+Math.cos(c.yaw)*3,c.z-Math.sin(c.yaw)*3))c.yaw+=dt*1.5;
      if(m.fish.visible&&c.t<c.fishT){/* the catch is tossed and swallowed head first */m.fish.visible=false}
      if(c.t<=0){if(c.dives>3+Math.random()*4&&cormLand(c,false)){c.st='takeoff';c.t=2.2;c.dives=0;break}c.st='dive';c.t=.75}break}
    case'dive':{/* the little forward leap: up out of the water and over, head first */const u=1-c.t/.75;c.x+=Math.cos(c.yaw)*dt*1.2;c.z-=Math.sin(c.yaw)*dt*1.2;if(u>.3&&!c.splash){c.splash=1;try{if(!RIP.m.length)ripInit();ripAdd(c.x,c.z,.12,.9,1.4,.45);ripAdd(c.x,c.z,.15,.6,.9,.35,true)}catch(e){}}
      if(c.t<=0){c.st='under';c.t=18+Math.random()*30;c.splash=0;c.dives++}break}
    case'under':{/* hunting by the bottom: swims on under water, out of sight */c.x+=Math.cos(c.yaw)*dt*1.1;c.z-=Math.sin(c.yaw)*dt*1.1;c.yaw+=Math.sin(tt*.7+c.x)*dt*.6;if(!isWater(c.x+Math.cos(c.yaw)*4,c.z-Math.sin(c.yaw)*4)||seabed(c.x,c.z).y>SEA-.8)c.yaw+=dt*2;
      if(c.t<=0){c.st='surface';c.t=.5;try{if(!RIP.m.length)ripInit();ripAdd(c.x,c.z,.1,.7,1.2,.35)}catch(e){}}break}
    case'surface':{if(c.t<=0){c.st='swim';c.t=6+Math.random()*16;if(Math.random()<.35){m.fish.visible=true;c.fishT=c.t-2.5-Math.random()*2}}break}
    case'takeoff':{/* a run over the water with the wings beating hard, feet pattering, then away low over the sea */c.x+=Math.cos(c.yaw)*dt*(3+(2.2-c.t)*4);c.z-=Math.sin(c.yaw)*dt*(3+(2.2-c.t)*4);if(Math.random()<dt*6)try{if(!RIP.m.length)ripInit();ripAdd(c.x,c.z,.05,.5,.7,.3)}catch(e){}
      if(c.t<=0){c.st='fly';c.y=SEA+.4}break}
    case'fly':{const dx=c.fx-c.x,dz=c.fz-c.z,L=Math.hypot(dx,dz),want=Math.atan2(-dz,dx);let dy=((want-c.yaw+Math.PI*3)%(Math.PI*2))-Math.PI;c.yaw+=clamp(dy,-1.2*dt,1.2*dt);c.roll=(c.roll||0)+(-clamp(dy,-.5,.5)-(c.roll||0))*Math.min(1,dt*2);
      const v=L<6?Math.max(3,L*1.6):14;c.x+=Math.cos(c.yaw)*v*dt;c.z-=Math.sin(c.yaw)*v*dt;const ty=L<14?c.fy+.25*L/14:Math.max(SEA+1.5,c.fy+1.5);c.y+=(ty-c.y)*Math.min(1,dt*1.5);
      if(L<.5){if(c.land){c.st='perch';c.x=c.fx;c.z=c.fz;c.y=c.fy;c.t=60+Math.random()*120;c.dry=Math.random()<.8?30+Math.random()*90:0;c.wv=0}else{c.st='swim';c.y=SEA;c.t=5+Math.random()*10;try{if(!RIP.m.length)ripInit();ripAdd(c.x,c.z,.2,1,1.5,.4,true)}catch(e){}}}break}
    case'perch':{/* upright on the rock; most often with the wings held out to dry for a minute or two, now and then waving them; then
       preening, dozing, and away again to the water */if(c.dry>0)c.dry-=dt;if(c.t<=0){c.st='fly';c.land=false;const p=cormWater(c.x,c.z,c.roam?160:120);c.fx=p[0];c.fz=p[1];c.fy=SEA;c.perch=null;c.y=c.fy+.6}break}}
    /* drawing */
    const flying=c.st==='fly'||c.st==='takeoff';m.g.visible=vis&&!flying&&c.st!=='under';F.g.visible=vis&&flying;if(!vis)continue;
    const near=d<35;if(c.sh!==near){c.sh=near;m.g.traverse(o=>{if(o.isMesh)o.castShadow=near});F.g.traverse(o=>{if(o.isMesh)o.castShadow=near})}
    if(flying){const g=F.g;g.rotation.order='YXZ';const y=c.st==='takeoff'?SEA-.12+(2.2-c.t)*.15:c.y;g.position.set(c.x,y,c.z);g.rotation.set(c.roll||0,c.yaw,c.st==='takeoff'?.18:0);
      const ph=tt*(c.st==='takeoff'?4.6:3.6)+c.x,gl=c.land&&Math.hypot(c.fx-c.x,c.fz-c.z)<10,a=gl?.25+.1*Math.sin(ph*1.5):Math.sin(ph*Math.PI*2)*.55+.1;
      F.wings.forEach((w,i)=>{const sd=i?1:-1;w.rotation.set(-sd*a,0,0);w.userData.hand.rotation.set(-sd*a*.5,sd*(gl?.1:.12*Math.cos(ph*Math.PI*2)),0)});continue}
    const g=m.g;g.rotation.order='YXZ';let pitch=0,head=.28,y=c.y,wingsOut=false;
    if(c.st==='swim'||c.st==='surface'){y=SEA-.2+Math.sin(tt*1.2+c.x)*.015;if(c.st==='surface')y-=c.t*.5;pitch=-.04;head=.3;g.rotation.set(Math.sin(tt*1.1+c.z)*.04,c.yaw,0);for(const l of m.legs)l.visible=false}
    else if(c.st==='dive'){const u=1-c.t/.75;y=SEA-.2+Math.sin(u*Math.PI)*.16-u*u*.6;pitch=-1.4*u;head=.3-u*.6;g.rotation.set(0,c.yaw,0);for(const l of m.legs)l.visible=false}
    else{/* standing */for(const l of m.legs)l.visible=true;pitch=.72;head=-.72+.12+Math.sin(tt*.4+c.x)*.06;g.rotation.set(0,c.yaw,0);wingsOut=c.dry>0;
      if(!wingsOut&&(Math.sin(tt*.21+c.z*3)>.8)){/* preening: head round to the back and the wing */head=-1.6;m.headG.rotation.y=1.6*Math.sin(tt*.9)}else m.headG.rotation.y=Math.sin(tt*.35+c.x)*.5}
    g.position.set(c.x,y,c.z);m.piv.rotation.z=pitch;m.headG.rotation.z=head;
    /* the tail: on the water it lies flat behind; standing it is propped on the rock */m.tailG.rotation.z=2.5+(c.st==='perch'?-.36:0);
    if(m.wingsG)m.wingsG.visible=!wingsOut;m.wings.forEach((w,i)=>{w.visible=wingsOut;if(!wingsOut)return;const sd=i?1:-1,wave=Math.max(0,Math.sin(tt*.25+c.z))>.85?Math.sin(tt*5)*.35:0;w.rotation.set(-sd*(.2+wave),sd*.15,0);w.userData.hand.rotation.set(sd*(.95-wave*.5),-sd*.2,0)})}}
if(/test/.test(location.hash))window.__SB={COL,CORM,get STONES(){return STONES}};
