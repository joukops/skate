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
  const H={P:[],U:[],C:[],I:[]},xl=u=>-(u*o.sweep+(o.cv||0)*u*u)*o.Lh;   /* cv: the hand curved back like a sickle (swifts, swallows) */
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
  /* kalatiira: span ~0.85 m, long narrow pointed wings; pale grey, the outer primaries darker (the dark wedge), a dark trailing edge to the hand below */
  comter:{La:.15,Lh:.27,ax0:.015,ax1:0,ca0:.085,ca1:.08,ch0:.08,sweep:.42,camb:.05,
    col:(p,u,v)=>{const G=[.56,.59,.63],D=[.26,.28,.31],W=[.92,.93,.94];if(p==='arm')return v>.9?W:G;if(u>.55&&v<.35)return D;if(v>.8&&u>.5)return[.44,.46,.5];return G}},
  /* merimetso: span ~1.4 m, broad arm, fingered hand; bronze-brown coverts with dark edges, blackish flight feathers */
  cormor:{La:.29,Lh:.36,ax0:.03,ax1:.0,ca0:.2,ca1:.19,ch0:.19,sweep:.18,camb:.05,np:6,fu:.42,
    col:(p,u,v)=>{const Br=[.05,.042,.026],Bl=[.017,.016,.015];if(p==='prim')return Bl;if(v<.5){const e=Math.pow(Math.abs(Math.sin(u*40+v*9)),12)*.6;return[Br[0]*(1-e)+Bl[0]*e,Br[1]*(1-e)+Bl[1]*e,Br[2]*(1-e)+Bl[2]*e]}return Bl}}};

/* ---------- species descriptions ---------- */
/* selkälokki, lesser black-backed gull (Larus fuscus fuscus, the Baltic race): 48-56 cm, slim, black mantle, yellow legs, yellow bill with red spot */
BSPEC.lbbgul=o=>BSPEC.hergul({k:1.12,mantle:[.022,.022,.027],legCol:[.72,.56,.06],ring:[.6,.08,.05],blackFrom:.25,...(o||{})});
/* merilokki, great black-backed gull (Larus marinus): 64-78 cm, the largest gull, blackish mantle, heavy bill, pale pink legs */
BSPEC.gbbgul=o=>BSPEC.hergul({k:1.5,mantle:[.03,.033,.038],billL:.05,billD:1.4,legCol:[.74,.56,.55],deep:[1.24,1.15,1.4],posture:{pitch:.2,drop:.012,tib:.024},ring:[.62,.1,.06],blackFrom:.35,...(o||{})});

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
   tail:{at:[-.235,.182],rest:1.62,n:14,len:.17,w:.03,round:.35,spread:.03,stack:.004,keel:.35,col:()=>[.015,.015,.016]},
   under:{col:BL,s:[.04,.02,.03],p:[-.23,.168,0],r:.1},
   legs:{x:-.12,z:.045,tars:.062,r0:.0065,r1:.0075,col:[.02,.02,.022],tr:.0045,claw:.01,clawCol:[.03,.03,.03],toes:[[.5,.075],[.05,.095],[.45,.06],[0,.035]],web:[.02,.02,.022],
     thigh:{r0:.02,r1:.012,h:.1,col:BL,tilt:-.6}}}};   /* thick feathered thighs that run up into the belly of the upright bird */

/* fewer draw calls: eyes (their own material each) painted into the bill material, then everything merged again per part */
function birdEyesToBill(m){const M=birdMats();m.g.traverse(o=>{if(o.isMesh&&!o.material.vertexColors&&o.material!==M.mouth&&o.material.color){const n=o.geometry.attributes.position.count,c=o.material.color,C=new Float32Array(n*3);for(let i=0;i<n;i++){C[i*3]=c.r;C[i*3+1]=c.g;C[i*3+2]=c.b}o.geometry.setAttribute('color',new THREE.BufferAttribute(C,3));if(o.geometry.attributes.uv)o.geometry.deleteAttribute('uv');o.material=M.bill}});return birdMerge(m)}

/* ---------- baking a bird into plain geometry (for instancing): feather, flight-feather and bare-part (bill, eyes, legs) groups ---------- */
const SBM={bare:null};
const CLV={one:new THREE.Vector3(1,1,1),i:new THREE.Matrix4(),up:new THREE.Matrix4(),lo:new THREE.Matrix4(),ft:new THREE.Matrix4(),x:new THREE.Matrix4(),a:new THREE.Vector3(),b:new THREE.Vector3(),m:new THREE.Matrix4(),t:new THREE.Matrix4(),s:new THREE.Matrix4(),o:new THREE.Matrix4(),h:new THREE.Matrix4(),r:new THREE.Matrix4(),k:new THREE.Matrix4(),f:new THREE.Vector3(),cl:0,sl:{}};   /* scratch for the colony legs */
function birdBake(m,opt={}){const M=birdMats();if(!SBM.bare)SBM.bare=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.45});
  m.g.updateMatrixWorld(true);const inv=m.g.matrixWorld.clone().invert(),hinv=m.headG.matrixWorld.clone().invert();
  const out={body:{fe:[],fl:[],ba:[]},head:{fe:[],fl:[],ba:[]}};
  const under=(o,a)=>{let p=o;while(p){if(p===a)return true;p=p.parent}return false},vis=o=>{let p=o;while(p){if(!p.visible)return false;p=p.parent}return true};
  m.g.traverse(o=>{if(!o.isMesh||!vis(o))return;if(opt.leg!==undefined&&!under(o,m.legs[opt.leg]))return;if(opt.lp&&(o.userData.lp||'ft')!==opt.lp)return;if((opt.noLegs||opt.far)&&m.legs.some(l=>under(o,l)))return;if(opt.far&&o.material!==M.feather&&o.material!==M.flight&&o.material!==M.bill)return;   /* far: no eyes, simple legs */
const inHead=opt.head&&under(o,m.headG);
    const g=o.geometry.clone();g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inHead?hinv:inv,o.matrixWorld));const key=o.material===M.feather?'fe':o.material===M.flight?'fl':'ba';
    if(!g.attributes.color){const n=g.attributes.position.count,c=o.material.color||new THREE.Color(1,1,1),C=new Float32Array(n*3);for(let i=0;i<n;i++){C[i*3]=c.r;C[i*3+1]=c.g;C[i*3+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(C,3))}
    if(key==='ba'&&g.attributes.uv)g.deleteAttribute('uv');if(key!=='ba'&&!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
    for(const n of Object.keys(g.attributes))if(!['position','normal','color','uv'].includes(n))g.deleteAttribute(n);(inHead?out.head:out.body)[key].push(g)});
  const merge=L=>{if(!L.length)return null;const names=Object.keys(L[0].attributes),A={},I=[];let base=0;for(const n of names)A[n]=[];
    for(const g of L){for(const n of names){const a=g.attributes[n];for(let i=0;i<a.count*a.itemSize;i++)A[n].push(a.array[i])}const ix=g.index?g.index.array:[...Array(g.attributes.position.count).keys()];for(const i of ix)I.push(i+base);base+=g.attributes.position.count}
    const G2=new THREE.BufferGeometry();for(const n of names)G2.setAttribute(n,new THREE.Float32BufferAttribute(A[n],L[0].attributes[n].itemSize));G2.setIndex(I);return G2};
  if(opt.far&&!opt.noLegs&&opt.S){/* a far bird's legs: a thin three-sided stick each and a flat foot */const LG=opt.S.legs,h=opt.legH||LG.tars+(LG.thigh?LG.thigh.h:0)*.8,c=LG.col;for(const sd of [-1,1]){const g=new THREE.CylinderGeometry(LG.r1*1.2,LG.r1*1.2,h,3,1);g.translate(LG.x,h/2,sd*LG.z);
      const f=new THREE.BufferGeometry(),t=LG.toes[1][1];f.setAttribute('position',new THREE.Float32BufferAttribute([LG.x+t,.002,sd*LG.z-t*.5,LG.x-t*.2,.002,sd*LG.z,LG.x+t,.002,sd*LG.z+t*.5],3));f.computeVertexNormals();
      for(const q of [g.toNonIndexed(),f]){if(q.attributes.uv)q.deleteAttribute('uv');const n=q.attributes.position.count,C=new Float32Array(n*3);for(let i=0;i<n;i++){C[i*3]=c[0];C[i*3+1]=c[1];C[i*3+2]=c[2]}q.setAttribute('color',new THREE.BufferAttribute(C,3));out.body.ba.push(q)}}}
  const R={body:{},head:{},mats:{fe:M.feather,fl:M.flight,ba:SBM.bare}};for(const p of ['body','head'])for(const k of ['fe','fl','ba'])R[p][k]=merge(out[p][k]);
  R.neck=m.headG.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);return R}

/* ================= birds on the water, all kinds =================
   The surface under a bird: three swell trains running north-east before the prevailing south-west wind, their height and length
   growing with the weather (cur.wave: ~2 cm in a calm, 10-20 cm in a gale). A floating bird rides it: up and down, and pitched and rolled
   with the slope, a little behind it. Movement (swimStep): rests head to wind and drifts down-wind (faster as it blows), paddles off on a
   new heading now and then, looks about with a slow turn; keeps off the land and, if given a home, within its radius of it. */
const WDX=Math.cos(-.75),WDZ=Math.sin(-.75),WINDYAW=Math.atan2(WDZ,-WDX);   /* waves travel to the north-east; a bird head to wind faces south-west */
function swellAt(x,z,t,o){const w=(typeof cur!=='undefined'&&cur&&cur.wave)||1.6,a=.006+.009*w,L=2+.5*w;o=o||{};let y=0,gx=0,gz=0;
  for(let i=0;i<3;i++){const th=-.75+(i-1)*.42,k=6.283/(L*(1+i*.37)),om=Math.sqrt(9.81*k),c=Math.cos(th),s=Math.sin(th),A=a*(i?.55:1),ph=k*(x*c+z*s)-om*t+i*1.7;y+=A*Math.sin(ph);const d=A*k*Math.cos(ph);gx+=d*c;gz+=d*s}
  o.y=y;o.gx=gx;o.gz=gz;return o}
/* pitch (nose up, about the bird's z) and roll (about its x) that lay a bird on the water surface, eased so it lags the swell a little */
function rideSwell(b,t,h,k){const s=swellAt(b.x,b.z,t,b._sw||(b._sw={})),c=Math.cos(b.yaw),sn=Math.sin(b.yaw),sf=s.gx*c-s.gz*sn,ss=s.gx*sn+s.gz*c,e=Math.min(1,h*4);
  const q=(k||.85)*.45;b.rp=(b.rp||0)+(Math.atan(sf)*q-(b.rp||0))*e;b.rr=(b.rr||0)+(-Math.atan(ss)*q-(b.rr||0))*e;
  /* the sea mesh itself is flat (waves are only in its shading), so a bird must not rise above its waterline: a gentle heave, mostly settling a little deeper */
  const hv=s.y*.35;return hv>0?Math.min(hv,.004):Math.max(hv,-.018)}
/* How each kind swims (o.sp). v: cruising speed m/s; turn: top turn rate rad/s (big birds sweep round in wide arcs, ducklings dart);
   wig: weave while paddling; pulse: surge with each stroke (a swan glides between pushes, ducklings jerk along); rest: share of time
   loafing, restT its length; forage: share of time pottering slowly with zig-zags (dabbling, picking at the surface); sep: personal space
   in metres (eiders raft close, swans keep well apart); fol: ducklings bunch up and stay right on the mother's tail. */
const SWIMSP={gull:{turn:.7,wig:.25,pulse:.08,rest:.55,restT:[8,30],forage:.15,sep:1.1},
  duck:{turn:.9,wig:.3,pulse:.18,rest:.45,restT:[6,22],forage:.2,sep:.8},
  goo:{turn:.75,wig:.12,pulse:.12,rest:.3,restT:[5,15],forage:.1,sep:1},
  eider:{turn:.6,wig:.18,pulse:.15,rest:.5,restT:[10,30],forage:.12,sep:.6},
  grebe:{turn:.55,wig:.1,pulse:.08,rest:.3,restT:[8,20],forage:0,sep:1.5},
  swan:{turn:.3,wig:.15,pulse:.35,rest:.45,restT:[12,35],forage:.2,sep:4},
  corm:{turn:.8,wig:.08,pulse:.2,rest:.25,restT:[4,10],forage:0,sep:1.5},
  chick:{turn:2.4,wig:.6,pulse:.45,rest:.2,restT:[1,4],forage:.35,sep:.22}};
const SWIMMERS=[];
function swimStep(b,h,o){o=o||{};if(b.vk===undefined){b.vk=.8+Math.random()*.4;b.vph=Math.random()*6.3}   /* no two birds paddle at the same pace (+-20 %), and each one's pace drifts (+-10 % over a minute or two) */
  const P=SWIMSP[o.sp||'gull'],V=(o.v||.3)*b.vk*(1+.1*Math.sin(performance.now()*.00006+b.vph)),wind=(typeof cur!=='undefined'&&cur&&cur.wind)||1,now=performance.now()*.001;
  let S=b.swm;if(!S||S.w===undefined){S=b.swm=Object.assign({v:0,tv:0,ty:b.yaw,tt:Math.random()*4},S||{},{w:0,ph:Math.random()*9,pp:Math.random()*6,md:'rest',nt:0,rx:0,rz:0});SWIMMERS.push(b)}
  S.seen=now;S.sp=o.sp||'gull';
  if((S.tt-=h)<=0){const r=Math.random(),rest=o.rest??P.rest;
    if(r<rest){S.md='rest';S.tv=0;S.ty=WINDYAW+(Math.random()-.5)*2.4/(1+wind*.5);S.tt=P.restT[0]+Math.random()*(P.restT[1]-P.restT[0])}   /* loafing, head to wind (closer to it the harder it blows) */
    else if(r<rest+P.forage*(1-rest)){S.md='forage';S.tv=V*(.15+Math.random()*.2);S.ty=b.yaw+(Math.random()-.5)*1.5;S.tt=4+Math.random()*10}   /* pottering about feeding */
    else if(r<.9){S.md='swim';S.tv=V*(.6+Math.random()*.7);S.ty=b.yaw+(Math.random()-.5)*2;S.tt=4+Math.random()*10}   /* paddling off somewhere */
    else{S.md='look';S.tv=V*.12;S.ty=b.yaw+(Math.random()<.5?-1:1)*(.8+Math.random()*1.8);S.tt=1.5+Math.random()*3}   /* a slow turn, looking about */
    if(o.home){const dx=o.home[0]-b.x,dz=o.home[1]-b.z,D=Math.hypot(dx,dz);if(D>o.r){S.md='swim';S.ty=Math.atan2(-dz,dx);S.tv=V*(o.sp==='chick'?1.3:1);S.tt=Math.min(S.tt,1+Math.random()*2)}}}
  /* neighbours, a few times a second: keep personal space, and a flock drifts together */
  if((S.nt-=h)<=0){S.nt=.4+Math.random()*.3;S.rx=S.rz=0;const sep=P.sep;for(const q of SWIMMERS){if(q===b||!q.swm||now-q.swm.seen>1)continue;const dx=b.x-q.x,dz=b.z-q.z,d=Math.hypot(dx,dz);if(d<sep&&d>1e-3){const f=(sep-d)/sep;S.rx+=dx/d*f;S.rz+=dz/d*f}}}
  /* heading: a weave while paddling, a zig-zag while feeding; turning eases in and out, slower the bigger the bird */
  S.ph+=h*(S.md==='forage'?.9:.35);const weave=S.md==='swim'?P.wig*Math.sin(S.ph):S.md==='forage'?P.wig*2.2*Math.sin(S.ph):0;
  const dy=((S.ty+weave-b.yaw+Math.PI*3)%(Math.PI*2))-Math.PI,tr=P.turn*(S.md==='rest'?.35:1);S.w+=(clamp(dy*1.5,-tr,tr)-S.w)*Math.min(1,h*(o.sp==='chick'?6:2));b.yaw+=S.w*h;
  /* speed: eased, with a surge on each stroke (a glide between strokes for the swan) */
  S.v+=(S.tv-S.v)*Math.min(1,h*(o.sp==='chick'?2:.6));S.pp+=h*(o.sp==='swan'?3.5:o.sp==='chick'?14:7);const v=S.v*(1+P.pulse*Math.sin(S.pp));
  const dr=.01*wind*(o.drift??1),rp=.12,nx=b.x+(Math.cos(b.yaw)*v+WDX*dr+S.rx*rp)*h,nz=b.z+(-Math.sin(b.yaw)*v+WDZ*dr+S.rz*rp)*h;
  if(isWater(nx,nz)&&isWater(nx+Math.cos(b.yaw)*1.5,nz-Math.sin(b.yaw)*1.5)&&!(colIslF(nx,nz)>-.2)){b.x=nx;b.z=nz}else{S.md='swim';S.ty=b.yaw+Math.PI*(.6+Math.random()*.6);S.tv=V*.6;S.tt=2+Math.random()*2}}
/* where the waterline sits on a floating bird: the mid-body slice of its feathers (no head, neck or legs), from the belly up to the back,
   and frac of that depth under water (gulls ride high, ~.28; dabbling and diving ducks ~.35-.4; grebes ~.5; cormorants low, ~.6). Returns the
   height of the waterline above the model's origin. Works on a model (m.g / m.bodyG) or a bare geometry. */
function floatY(m,frac){const P=[];const take=(g,mw)=>{const a=g.attributes.position,v=new THREE.Vector3();for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);if(mw)v.applyMatrix4(mw);P.push(v.x,v.y)}};
  if(m.isBufferGeometry)take(m,null);else{m.g.updateMatrixWorld(true);const inv=m.g.matrixWorld.clone().invert(),under=(o,a)=>{for(let p=o;p;p=p.parent)if(p===a)return true;return false};
    m.bodyG.traverse(o=>{if(!o.isMesh||!o.visible||under(o,m.headG)||(m.legs||[]).some(l=>under(o,l)))return;take(o.geometry,new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld))})}
  let x0=1e9,x1=-1e9;for(let i=0;i<P.length;i+=2){x0=Math.min(x0,P[i]);x1=Math.max(x1,P[i])}const xc=(x0+x1)/2,hw=(x1-x0)*.22;let y0=1e9,y1=-1e9;
  for(let i=0;i<P.length;i+=2)if(Math.abs(P[i]-xc)<hw){y0=Math.min(y0,P[i+1]);y1=Math.max(y1,P[i+1])}return y0+frac*(y1-y0)}
/* the rock under a bird on the islet: the slope (gx, gz) */
/* a spot flat enough for a nest: gentle slope, and the rock within r no more than tol off the plane (no ledge or hollow) */
function colFlat(x,z,r,maxS,tol){const sl=colSlope(x,z),g0=colIslF(x,z);if(Math.hypot(sl.gx,sl.gz)>maxS)return false;for(let a=0;a<6;a++){const dx=Math.cos(a*1.047)*r,dz=Math.sin(a*1.047)*r,g=colIslF(x+dx,z+dz);if(Math.abs(g-(g0+sl.gx*dx+sl.gz*dz))>tol||Math.abs(g-g0)>maxS*r*1.3)return false}return true}
function colSlope(x,z,o){const e=.15;o=o||{};o.gx=(colIslF(x+e,z)-colIslF(x-e,z))/(2*e);o.gz=(colIslF(x,z+e)-colIslF(x,z-e))/(2*e);return o}
/* nests. Naurulokki: on bare rock a shallow cup of dry grass, stalks and a little seaweed, 25-35 cm across, some scanty (a ring of
   stalks), some bulky; three eggs as a rule (2-3), olive to brown with dark blotches, ~52x37 mm. Big gulls: a bigger, looser heap of
   grass, moss and seaweed, ~45-60 cm, three larger eggs. Each nest is a lumpy ring and floor of material, coloured strand by strand. */
function nestGeo(R,tube,seed,big){let s=seed*9301+49297;const rnd=()=>((s=(s*9301+49297)%233280)/233280);const P=[],C=[],I=[],NU=big?18:14,NV=5;
  const pal=big?[[.42,.38,.28],[.30,.28,.18],[.16,.15,.10],[.28,.32,.17],[.5,.45,.33]]:[[.55,.48,.33],[.46,.40,.28],[.36,.31,.21],[.20,.18,.12],[.33,.35,.2]];
  const bump=[];for(let i=0;i<NU;i++)bump.push(.75+rnd()*.5);
  for(let i=0;i<=NU;i++){const u=i/NU*6.283,b=bump[i%NU],rr=R*(.92+.16*Math.sin(u*3+seed));for(let j=0;j<=NV;j++){const v=j/NV*6.283,t=tube*b;
      const jr=1+(rnd()-.5)*.3,ro=rr+Math.cos(v)*t*jr;P.push(Math.cos(u)*ro,Math.max(0,(1+Math.sin(v))*t*.62*jr-.006),Math.sin(u)*ro);const c=pal[(rnd()*pal.length)|0],k=.8+rnd()*.4;C.push(...c.map(q=>Math.pow(q*k,2.2)))}}
  for(let i=0;i<NU;i++)for(let j=0;j<NV;j++){const a=i*(NV+1)+j,b=a+NV+1;I.push(a,b,a+1,a+1,b,b+1)}
  /* the floor of the cup */const c0=P.length/3;P.push(0,.008,0);C.push(...pal[1].map(q=>Math.pow(q*.8,2.2)));for(let i=0;i<=NU;i++){const u=i/NU*6.283;P.push(Math.cos(u)*R*.95,.012+rnd()*.01,Math.sin(u)*R*.95);const c=pal[(rnd()*pal.length)|0];C.push(...c.map(q=>Math.pow(q*.8,2.2)))}
  for(let i=0;i<NU;i++)I.push(c0,c0+2+i,c0+1+i);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g}
function eggTex(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,128,128);
  for(let i=0;i<70;i++){const r=1+Math.random()*Math.random()*7;x.fillStyle=Math.random()<.6?'rgba(40,28,18,.85)':'rgba(70,60,50,.5)';x.beginPath();x.ellipse(Math.random()*128,Math.random()*128,r,r*(.5+Math.random()*.6),Math.random()*3,0,7);x.fill()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
/* lays an object on the rock: its up along the rock's normal, turned by yaw */
function colLay(o,x,z,yaw,k=1){const sl=colSlope(x,z),n=new THREE.Vector3(-sl.gx*k,1,-sl.gz*k).normalize();o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),n).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw))}
/* ================= the colony ================= */
const COL={on:false,built:false,birds:[],mesh:{},t:0,sndT:0,alarm:0,playing:[],dummy:new THREE.Object3D(),q:new THREE.Quaternion(),m4:new THREE.Matrix4(),m5:new THREE.Matrix4(),e:new THREE.Euler(0,0,0,'YXZ'),grp:null,near:1e9};
const LUOTO={x0:88,z0:1156,s:.5,nx:101,nz:165,q:Uint8Array.from(atob("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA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AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcNFR0fHh8gIiQlIx0ZFxcXEgsAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAsTGRsWExMXGRkXFRQVFRMNBwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACBw8VFxILCg4QDwwKCw0PCgcEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAECxETEQ0JCAkHAwEDAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEHCw4ODQsHAwQCAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMGBwgLCwcCAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIDAwQDAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"),c=>c.charCodeAt(0)),rocks:[[111.6,1217.8,0.9,"big"],[110.3,1215.5,0.35,""],[110.8,1216.2,0.3,""],[111.8,1216.0,0.3,""],[112.4,1215.3,0.25,""],[106.4,1211.5,0.3,""],[106.5,1212.5,0.35,""],[108,1211.3,0.2,""],[108,1214.3,0.15,""],[122.6,1218,0.9,"slab"],[113.6,1218.8,0.25,""],[114.5,1219,0.2,""],[114.4,1220,0.25,""],[116.8,1219.6,0.3,""],[118.4,1218.9,0.35,""],[117.6,1219.7,0.3,""],[118.4,1220.6,0.25,""],[118.2,1221.6,0.2,""],[116.5,1222.2,0.3,""],[117.5,1223,0.25,""],[120.3,1222.6,0.2,""],[118.4,1224.0,0.15,""],[114.4,1225.1,0.35,""],[115.4,1225.9,0.3,""],[114.6,1226.5,0.3,""],[115.8,1226.8,0.3,""],[115.1,1227.7,0.35,""],[116,1227.4,0.25,""],[113.9,1227.0,0.2,""],[116.2,1228.4,0.25,""],[119.8,1225.3,0.25,""],[119.2,1226.0,0.3,""],[120.0,1226.6,0.3,""],[119.0,1227.0,0.25,""],[119.6,1227.8,0.3,""],[120.3,1228.2,0.25,""],[119.6,1229,0.2,""],[121.2,1226,0.2,""],[123.2,1225.9,0.2,""],[121.0,1230.5,0.2,""],[122.6,1231.2,0.2,""],[103.4,1190.3,0.25,""],[122.6,1184.6,0.25,""],[123.5,1190.8,0.3,""],[123.2,1191.8,0.2,""],[118.8,1176.5,0.2,""],[113.3,1210.8,0.4,""],[114.8,1210.9,0.4,""],[116.1,1211.0,0.4,""],[117.2,1210.6,0.35,""],[118.6,1211.4,0.35,""],[113.6,1212.3,0.4,""],[115.0,1212.6,0.45,""],[116.6,1212.7,0.45,""],[118.0,1212.9,0.35,""],[112.3,1213.6,0.45,""],[113.8,1214.1,0.45,""],[115.1,1214.3,0.45,""],[116.6,1214.6,0.45,""],[117.6,1214.9,0.35,""],[113.0,1215.2,0.35,""],[115.6,1215.8,0.45,""],[117.0,1216.3,0.5,""],[118.3,1216.5,0.3,""],[116.0,1217.0,0.4,""],[117.6,1217.7,0.3,""],[119.6,1213.4,0.3,""],[120.6,1212.6,0.3,""],[119.2,1218.1,0.3,""],[118.7,1219.0,0.3,""],[110.8,1203.5,0.4,""],[112.2,1203.0,0.4,""],[111.3,1204.6,0.35,""],[112.6,1205.3,0.35,""],[113.2,1206.7,0.35,""],[114.4,1206.6,0.3,""],[110.9,1201.8,0.35,""],[112.0,1202.0,0.3,""],[114.6,1208.6,0.3,""],[115.8,1208.9,0.3,""],[108.8,1197.6,0.35,""],[109.4,1199.3,0.3,""],[111.2,1198.0,0.3,""],[112.4,1197.8,0.3,""]],signs:{"speed10":[102.6,1181.6],"landing":[110.2,1187.0]}};
/* the islet itself: Korkeasaarenluoto is bare, ice-smoothed gneiss (a "whaleback") with grass and moss in its cracks and a boulder field at
   its south end. Its shape and heights come from the city's 2017 laser data (two hillshades, integrated), 0.5 m grid, 2 cm steps; its
   surface is the city's 2021 aerial photo (5 cm). The boulders on it and in the water by it were traced from that photo. */
const LUOTOF=(()=>{const{nx,nz,s,q}=LUOTO,F=new Float32Array(nx*nz),D=new Float32Array(nx*nz).fill(1e9);
  for(let k=0;k<nx*nz;k++)if(q[k]){F[k]=(q[k]-1)*.02;D[k]=0}
  /* distance to land (two-pass chamfer), so the rock runs on under the water and falls away round the islet */
  const a=s,b=s*1.414;for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i;let d=D[k];if(i>0)d=Math.min(d,D[k-1]+a);if(j>0){d=Math.min(d,D[k-nx]+a);if(i>0)d=Math.min(d,D[k-nx-1]+b);if(i<nx-1)d=Math.min(d,D[k-nx+1]+b)}D[k]=d}
  for(let j=nz-1;j>=0;j--)for(let i=nx-1;i>=0;i--){const k=j*nx+i;let d=D[k];if(i<nx-1)d=Math.min(d,D[k+1]+a);if(j<nz-1){d=Math.min(d,D[k+nx]+a);if(i<nx-1)d=Math.min(d,D[k+nx+1]+b);if(i>0)d=Math.min(d,D[k+nx-1]+b)}D[k]=d}
  for(let k=0;k<nx*nz;k++)if(!q[k])F[k]=-.25-Math.min(3.1,D[k]*.55+.15*Math.sin(k*.37)*Math.min(1,D[k]));
  /* relief finer than the laser grid gives: the gneiss is foliated along the islet's long axis (WSW-ENE), so it weathers into low ledges and
     small, not quite level shelves, with cracks along the grain and a few cross joints. Added inland only (fading in over the first 1.5 m from
     the shore), at most ~10-15 cm, so the outline, area and overall shape stay those of the survey. Seeded, the same every game. */
  {const E=new Float32Array(nx*nz).fill(1e9);for(let k=0;k<nx*nz;k++)if(!q[k])E[k]=0;
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i;let d=E[k];if(i>0)d=Math.min(d,E[k-1]+a);if(j>0){d=Math.min(d,E[k-nx]+a);if(i>0)d=Math.min(d,E[k-nx-1]+b);if(i<nx-1)d=Math.min(d,E[k-nx+1]+b)}E[k]=d}
    for(let j=nz-1;j>=0;j--)for(let i=nx-1;i>=0;i--){const k=j*nx+i;let d=E[k];if(i<nx-1)d=Math.min(d,E[k+1]+a);if(j<nz-1){d=Math.min(d,E[k+nx]+a);if(i<nx-1)d=Math.min(d,E[k+nx+1]+b);if(i>0)d=Math.min(d,E[k+nx-1]+b)}E[k]=d}
    const hs=(i,j)=>{let h=(i*374761393+j*668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296},
      vn=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,ux=fx*fx*(3-2*fx),uz=fz*fz*(3-2*fz);return (hs(i,j)*(1-ux)+hs(i+1,j)*ux)*(1-uz)+(hs(i,j+1)*(1-ux)+hs(i+1,j+1)*ux)*uz},
      gx=.95,gz=-.31,sm=(e0,e1,v)=>{const t=Math.min(1,Math.max(0,(v-e0)/(e1-e0)));return t*t*(3-2*t)};
    const G=new Float32Array(F);
    for(let j=1;j<nz-1;j++)for(let i=1;i<nx-1;i++){const k=j*nx+i;if(!q[k])continue;const w=sm(.4,1.9,E[k]);if(w<=0)continue;
      const x=i*s,z=j*s,v=x*gx+z*gz,u=-x*gz+z*gx,wp=vn(v*.18,u*.18)*1.6+vn(v*.5+7,u*.5+3)*.5,f=F[k];
      /* shelves: the height pulled part way to a staircase (risers ~18 cm), its steps wobbling with the grain */
      const st=.18,fw=f+(vn(v*.22+11,u*.6)-.5)*.12,t=fw/st,fl=Math.floor(t),fr=t-fl,stair=(fl+sm(.62,1,fr))*st,terr=(stair-fw)*.55;
      /* ledges along the grain: a low lip every ~1.4 m */
      const lp=(u+wp)/1.4,lf=lp-Math.floor(lp),ledge=(sm(0,.2,lf)-lf)*.07*(.4+vn(v*.12+5,u*.12));
      /* cracks: along the grain, and now and then across it */
      const c1=Math.abs(Math.sin((u+wp*.8)*2.4))<.16&&vn(v*.25+2,u*.25)>.38?-.07-.05*vn(v,u):0,
        c2=Math.abs(Math.sin((v+wp)*.9))<.07&&vn(v*.2+9,u*.2+4)>.55?-.05:0;
      G[k]=f+w*(terr+ledge+Math.min(c1,c2))}
    F.set(G)}
  return F})();
/* height above SEA anywhere over the islet grid (negative: under water) */
function colIslF(x,z){const{x0,z0,s,nx,nz}=LUOTO,u=(x-x0)/s,v=(z-z0)/s;if(u<0||v<0||u>=nx-1||v>=nz-1)return -3.35;const i=u|0,j=v|0,fu=u-i,fv=v-j,k=j*nx+i;
  const a=LUOTOF[k],b=LUOTOF[k+1],c=LUOTOF[k+nx],d=LUOTOF[k+nx+1];return fu+fv<1?a+fu*(b-a)+fv*(c-a):d+(1-fu)*(c-d)+(1-fv)*(b-d)}   /* the same triangles as the mesh, so feet are exactly on it */
function colRockH(x,z){const f=colIslF(x,z);return f>.02?SEA+f:-9}
function colSkirt(x,z){return SEA+Math.min(0,colIslF(x,z))}
function colInBox(x,z){return x>94&&x<131&&z>1160&&z<1235}   /* the generic shore stones keep out: the traced ones are here */
function colRock(){const{x0,z0,s,nx,nz}=LUOTO,Pp=[],U=[],PU=[],LM=[],I=[];
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+i*s,z=z0+j*s,f=LUOTOF[j*nx+i];Pp.push(x,SEA+f,z);U.push(x*.5,z*.5);PU.push((x-x0)/((nx-1)*s),1-(z-z0)/((nz-1)*s));LM.push(clamp((f+.15)/.3,0,1))}
  for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const q=j*nx+i;if(LUOTOF[q]<-3.3&&LUOTOF[q+1]<-3.3&&LUOTOF[q+nx]<-3.3&&LUOTOF[q+nx+1]<-3.3)continue;I.push(q,q+nx,q+1,q+1,q+nx,q+nx+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(Pp,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('puv',new THREE.Float32BufferAttribute(PU,2));g.setAttribute('lm',new THREE.Float32BufferAttribute(LM,1));g.setIndex(I);g.computeVertexNormals();
  const ld=new THREE.TextureLoader(),ph=ld.load('data/islet/photo.jpg'),tc=ld.load('data/tex/rocks/r0_c.jpg'),tn=ld.load('data/tex/rocks/r0_n.jpg');for(const t of [tc,tn]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4}tc.colorSpace=ph.colorSpace=THREE.SRGBColorSpace;ph.anisotropy=8;
  const m=new THREE.MeshStandardMaterial({roughness:.82}),uvA=TSL.uv(),lm=attribute('lm','float');
  /* the photo on the dry rock; under the water plain granite, darker; the detail normal map gives the rock its grain close up */
  const under=texture(tc,uvA).rgb.mul(vec3(.5,.47,.43)),photo=texture(ph,attribute('puv','vec2')).rgb;
  m.colorNode=vec4(mix(under,photo,lm).mul(mix(float(.5),float(1),smoothstep(SEA-.12,SEA+.2,positionWorld.y))),1);
  m.normalNode=TSL.normalMap(texture(tn,uvA.mul(1.6)),vec2(.7,.7));
  const mesh=new THREE.Mesh(g,m);mesh.receiveShadow=true;mesh.castShadow=true;mesh.userData.colRock=true;return mesh}
/* the traced boulders: rounded glacial erratics, a big one at the south tip, flat slabs, smaller stones in clusters in the shallows */
function colBoulders(grp){const R=()=>Math.random(),kinds={'':0,big:1,slab:2},geos=[0,1,2].map(v=>{const g=new THREE.IcosahedronGeometry(1,v===1?3:2),P=g.attributes.position,v3=new THREE.Vector3(),ph=[R()*6,R()*6,R()*6,R()*6];
    for(let i=0;i<P.count;i++){v3.fromBufferAttribute(P,i);let r=1+.13*Math.sin(v3.x*2.1+ph[0])*Math.sin(v3.z*1.7+ph[1])+.07*Math.sin(v3.y*4.3+v3.x*3.1+ph[2])+.04*Math.sin(v3.z*7.9+ph[3]);v3.multiplyScalar(r);
      if(v3.y<-.3)v3.y=-.3+(v3.y+.3)*.25;if(v===2)v3.y*=.45;P.setXYZ(i,v3.x*(v===2?1.25:1),v3.y,v3.z)}
    g.computeVertexNormals();const UV=new Float32Array(P.count*2),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
    for(let t=0;t<P.count;t+=3){a.fromBufferAttribute(P,t);b.fromBufferAttribute(P,t+1);c.fromBufferAttribute(P,t+2);const n=b.clone().sub(a).cross(c.clone().sub(a)),ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z);
      for(let q=0;q<3;q++){const x=P.getX(t+q),y=P.getY(t+q),z=P.getZ(t+q);let u,w;if(ay>=ax&&ay>=az){u=x;w=z}else if(ax>=az){u=z;w=y}else{u=x;w=y}UV[(t+q)*2]=u*.5+v*.31;UV[(t+q)*2+1]=w*.5+v*.53}}
    g.setAttribute('uv',new THREE.BufferAttribute(UV,2));return g});
  const ld=new THREE.TextureLoader(),tc=ld.load('data/tex/rocks/r1_c.jpg'),tn=ld.load('data/tex/rocks/r1_n.jpg');for(const t of [tc,tn]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4}tc.colorSpace=THREE.SRGBColorSpace;
  const mat=new THREE.MeshStandardMaterial({roughness:.85});mat.colorNode=vec4(texture(tc,TSL.uv()).rgb.mul(vec3(1.05,.95,.9)).mul(mix(float(.45),float(1),smoothstep(SEA-.08,SEA+.25,positionWorld.y))),1);mat.normalNode=TSL.normalMap(texture(tn,TSL.uv()),vec2(.9,.9));
  const L=[[],[],[]],dm=new THREE.Object3D(),col=new THREE.Color();COL.boulders=[];
  for(const[x,z,r,k]of LUOTO.rocks){const v=kinds[k]??0,f=colIslF(x,z),land=f>.05;let base=SEA+f-r*.12,hy=r*(v===2?1:.8);
    if(!land){const top=SEA+.08+R()*.28;hy=Math.max(hy,top-base);if(hy>r*2.2){base=top-r*2.2;hy=r*2.2}}   /* in the shallows they show above the surface, as in the photo */
    dm.position.set(x,base,z);dm.rotation.set((R()-.5)*.25,R()*6.3,(R()-.5)*.25);dm.scale.set(r*(.85+R()*.3),hy,r*(.85+R()*.3));dm.updateMatrix();
    const br=.8+R()*.35,gu=land&&R()<.7?.2+R()*.5:0;col.setRGB(br+gu,br*.97+gu,br*.94+gu*.95);L[v].push([dm.matrix.clone(),col.clone()]);COL.boulders.push({x,z,r,top:base+hy})}
  L.forEach((arr,v)=>{if(!arr.length)return;const im=new THREE.InstancedMesh(geos[v],mat,arr.length);arr.forEach(([m4,c],i)=>{im.setMatrixAt(i,m4);im.setColorAt(i,c)});im.castShadow=im.receiveShadow=true;im.computeBoundingSphere();grp.add(im)})}
/* the signs: a waterway speed limit (10 km/h) for the narrow channel, white with a red border, on two posts at the north-west end; and the
   bird-sanctuary landing ban, a small yellow diamond on a thin pole with a text plate under it */
function colSigns(grp){const cv=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
  const steel=new THREE.MeshStandardMaterial({color:0x8a8d90,roughness:.5,metalness:.6}),wood=new THREE.MeshStandardMaterial({color:0x6b5a45,roughness:.9}),edge=new THREE.MeshStandardMaterial({color:0xb8bcc0,roughness:.5,metalness:.5});
  const plate=(w,h,tex)=>{const fm=new THREE.MeshStandardMaterial({map:tex,roughness:.45});return new THREE.Mesh(new THREE.BoxGeometry(w,h,.025),[edge,edge,edge,edge,fm,fm])};
  {const[x,z]=LUOTO.signs.speed10,y=colRockH(x,z),g=new THREE.Group(),t=cv(256,256,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.strokeStyle='#c8102e';c.lineWidth=30;c.strokeRect(15,15,w-30,h-30);c.fillStyle='#111';c.font='bold 150px Arial,Helvetica,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('10',w/2,h/2+8)});
    for(const s of [-.33,.33]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.035,.04,2.6,8),steel);p.position.set(s,1.3-.15,-.03);g.add(p)}
    const pl=plate(1,1,t);pl.position.y=2.0;g.add(pl);g.position.set(x,y,z);g.rotation.y=-Math.PI/4;grp.add(g)}
  {const[x,z]=LUOTO.signs.landing,y=colRockH(x,z),g=new THREE.Group(),t=cv(128,128,(c,w,h)=>{c.fillStyle='#f2c400';c.fillRect(0,0,w,h);c.strokeStyle='#c8102e';c.lineWidth=14;c.strokeRect(7,7,w-14,h-14)}),
    t2=cv(256,128,(c,w,h)=>{c.fillStyle='#f4f1e6';c.fillRect(0,0,w,h);c.fillStyle='#1a3d1a';c.textAlign='center';c.font='bold 22px Arial,sans-serif';c.fillText('LUONNONSUOJELUALUE',w/2,30);c.font='bold 25px Arial,sans-serif';c.fillText('MAIHINNOUSU KIELLETTY',w/2,66);c.font='20px Arial,sans-serif';c.fillText('1.4.–15.8.',w/2,98);c.font='14px Arial,sans-serif';c.fillText('LANDSTIGNING FÖRBJUDEN',w/2,120)});
    const p=new THREE.Mesh(new THREE.CylinderGeometry(.03,.035,1.9,7),wood);p.position.y=.9;p.position.z=-.03;g.add(p);
    const d=plate(.42,.42,t);d.position.y=1.62;d.rotation.z=Math.PI/4;g.add(d);const tp=plate(.5,.25,t2);tp.position.y=1.15;g.add(tp);
    g.position.set(x,y-.05,z);g.rotation.y=Math.PI*.3;grp.add(g)}
  grp.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}})}
/* A bird's two legs as jointed pieces for instancing (after video of a walking black-headed gull, 2026-12-19): the feathered thigh and
   bare tibia ('up', turning about the knee hidden in the belly feathers), the tarsus ('lo', turning about the heel, the joint that bends
   backward) and the foot ('ft', turning about the ankle, flat on the ground in the stance, toes folded and trailing in the swing). */
function colLegBuild(mkS,legH){return [0,1].map(i=>{const S=mkS();S.jointed=true;const m=birdModel(S),Lb=birdBake(m,{leg:i}),geo={};
    for(const lp of ['up','lo','ft'])geo[lp]=birdBake(m,{leg:i,lp}).body;
    m.g.updateMatrixWorld(true);const mt=new THREE.Matrix4().copy(m.g.matrixWorld).invert().multiply(m.legs[i].matrixWorld),J=m.legs[i].userData.leg,pt=q=>new THREE.Vector3(q[0],q[1],0).applyMatrix4(mt),A=pt(J.A),H=pt(J.H),K=pt(J.K);
    /* a small ball in the heel, inside the skin while the leg is straight: it fills the joint when the leg bends */
    {const r=J.r*mt.getMaxScaleOnAxis()*1.02,sg=new THREE.SphereGeometry(r,8,6);sg.deleteAttribute('uv');sg.scale(1.05,1.1,.95);sg.translate(H.x,H.y,H.z);const n=sg.attributes.position.count,C=new Float32Array(n*3);for(let q=0;q<n;q++){C[q*3]=J.col[0];C[q*3+1]=J.col[1];C[q*3+2]=J.col[2]}sg.setAttribute('color',new THREE.BufferAttribute(C,3));
      const g0=geo.lo.ba,nm=Object.keys(g0.attributes);for(const k of Object.keys(sg.attributes))if(!nm.includes(k))sg.deleteAttribute(k);geo.lo.ba=birdBake.mergeList([g0,sg])}
    let top=0,hx=0,hz=0,n=0;
    {const P=Lb.body.ba.attributes.position;for(let j=0;j<P.count;j++)top=Math.max(top,P.getY(j))}   /* the bare leg's top: the hip end of the tarsus */
    {const P=Lb.body.ba.attributes.position;for(let j=0;j<P.count;j++)if(P.getY(j)>top*.75){hx+=P.getX(j);hz+=P.getZ(j);n++}}
    for(const k of ['fe','fl']){const g=Lb.body[k];if(!g)continue;const P=g.attributes.position;let t2=0;for(let j=0;j<P.count;j++)t2=Math.max(t2,P.getY(j));legH&&legH(t2)}
    /* the toes' reach round the foot (for keeping every toe above the rock) */const tp=[];{const P=Lb.body.ba.attributes.position;let a0=0,a1=0,b0=0,b1=0;for(let j=0;j<P.count;j++)if(P.getY(j)<top*.15){const x=P.getX(j)-hx/n,z=P.getZ(j)-hz/n;a0=Math.min(a0,x);a1=Math.max(a1,x);b0=Math.min(b0,z);b1=Math.max(b1,z)}
      for(const[x,z]of [[a1,0],[a1*.75,b0],[a1*.75,b1],[a0,0],[a1*.4,b0*.6],[a1*.4,b1*.6],[0,0]])tp.push([x,z])}
    return{geo,top,hx:hx/n,hz:hz/n,tp,A,H,K,Ls:Math.hypot(H.x-A.x,H.y-A.y),Lt:Math.hypot(K.x-H.x,K.y-H.y),Lf:Math.max(...tp.map(q=>q[0])),g0:Math.atan2(H.y-A.y,H.x-A.x),t0:Math.atan2(K.y-H.y,K.x-H.x)}})}
/* Pose one leg (L from colLegBuild) of bird b into CLV.up/lo/ft. base: the body's matrix; gnd(x,z): ground height (< -8: none);
   slp(x,z,out): ground slope {gx,gz}. The gait, measured frame by frame from video: a foot stays planted for 60 % of the cycle while the
   body walks over it (the tarsus sweeps from about 30 degrees ahead to 30 behind, the heel flexing a little in mid-stance); then the heel
   rises and the toes peel off and fold, the heel flexes hard and the foot swings through high (up to ~45 % of the tarsus length) and
   forward, the tarsus reaching far ahead of vertical, and it stretches down to land with the toes spread again. */
function colLegPose(L,b,j,base,gnd,slp){const yw=b.yaw,cy=Math.cos(yw),sy0=Math.sin(yw),A0=L.A,H0=L.H,K=L.K,T=L.Ls,inv=CLV.i.copy(base).invert();
  let ax,ay,az=A0.z,fp=0,fold=0,w=0,lift=0,sl=null,kx=0;
  const ik=()=>{const dy=Math.max(1e-4,K.y-ay),dz=az-K.z,Lv=Math.hypot(dy,dz),vx=K.x+kx-ax,d0=Math.hypot(vx,Lv),Lt=clamp((d0-T)*1.012,L.Lt,L.Lt*1.2),d=clamp(d0,Math.abs(Lt-T)+.002,(Lt+T)*.999),be=Math.atan2(Lv,vx),al=Math.acos(clamp((T*T+d*d-Lt*Lt)/(2*T*d),-1,1)),   /* the knee, hidden in the feathers, gives the reach a straight leg needs at the ends of a step */
      a2x=K.x+kx-Math.cos(be)*d,a2y=K.y-Math.sin(be)*d,hx=a2x+Math.cos(be+al)*T,hy=a2y+Math.sin(be+al)*T;return{dy,dz,Lv,a2x,a2y,hx,hy,th:Math.atan2(a2x-hx,hy-a2y)}};
  let q;
  if(b.slp>0&&b.slLeg===j){/* asleep on the other leg: this one drawn up into the belly feathers, only the feathered thigh showing */
    CLV.up.makeTranslation(K.x,K.y,K.z).premultiply(base).multiply(CLV.t.makeRotationZ(-.3)).multiply(CLV.s.makeScale(1,.5,1)).multiply(CLV.t.makeTranslation(-K.x,-K.y,-K.z));CLV.lo.makeScale(0,0,0);CLV.ft.makeScale(0,0,0);return}
  else{const wa=b.wa||0,pv=CLV.a.set(A0.x,0,A0.z).applyMatrix4(base);let d=0;
    if(wa>.01){const sk=b.wm==='seek',S=(sk?.09/1.25:.15/1.7)*.6,p=((((b.wph||0)/6.2832+j*.5)%1)+1)%1;
      if(p<.6)d=S*(.5-p/.6);else{const u=(p-.6)/.4,e=u*u*(3-2*u),s1=Math.sin(Math.PI*u);d=S*(e-.5)+.5*T*s1*s1;lift=.5*T*Math.sin(Math.PI*Math.pow(u,.85));kx=.3*T*s1*wa;   /* the hidden knee comes forward as the thigh swings */w=clamp(u/.18,0,1)*clamp((1-u)/.2,0,1)}
      d=(d+.15*T)*wa;lift*=wa;w*=wa}   /* the steps fall a little ahead of the standing spot, under the knee */
    const fx=pv.x+cy*d,fz=pv.z-sy0*d;let g=gnd(fx,fz);if(g<-8)g=pv.y;sl=slp(fx,fz,CLV.sl);
    /* no toe may go into the ground: lift the foot by the most any toe tip would sink below the surface under it */let up=0;for(const[tx,tz]of L.tp){const wx=cy*tx+sy0*tz,wz=-sy0*tx+cy*tz,gh=gnd(fx+wx,fz+wz);if(gh>-8)up=Math.max(up,gh-(g+sl.gx*wx+sl.gz*wz))}g+=up;
    const P=CLV.b.set(fx,g+.002+(A0.y)+lift,fz).applyMatrix4(inv);ax=P.x;ay=P.y;az=P.z;q=ik();
    if(w>0){/* the swinging foot hangs from the tarsus, toes trailing; the ankle is carried high enough that the toe tips clear the ground */
      fp=w*clamp(q.th-1.05,-.9,0);const ex=L.Lf*(1-.4*w)*1.15*Math.sin(-fp)+.004*w-lift;if(ex>0){ay+=ex;q=ik()}fold=w}}
  const tl=-Math.atan2(q.dz,q.dy),R=CLV.x.makeTranslation(K.x+kx,K.y,K.z).premultiply(base).multiply(CLV.t.makeRotationX(tl));
  CLV.up.copy(R).multiply(CLV.t.makeTranslation(q.hx-K.x-kx,q.hy-K.y,0)).multiply(CLV.t.makeRotationZ(Math.atan2(K.y-q.hy,K.x+kx-q.hx)-L.t0)).multiply(CLV.t.makeTranslation(-H0.x,-H0.y,-H0.z));
  CLV.lo.copy(R).multiply(CLV.t.makeTranslation(q.hx-K.x-kx,q.hy-K.y,0)).multiply(CLV.t.makeRotationZ(Math.atan2(q.hy-q.a2y,q.hx-q.a2x)-L.g0)).multiply(CLV.t.makeTranslation(-H0.x,-H0.y,-H0.z));
  /* the foot: at the ankle the leg really reaches; flat on the slope in the stance */const Aw=CLV.a.set(q.a2x-K.x-kx,q.a2y-K.y,0).applyMatrix4(R.multiply(CLV.t.makeTranslation(0,0,0))),k=sl?1-w:0;
  CLV.ft.makeTranslation(Aw.x,Aw.y,Aw.z);if(k>0)CLV.ft.multiply(CLV.h.set(1,0,0,0,sl.gx*k,1,sl.gz*k,0,0,0,1,0,0,0,0,1));
  CLV.ft.multiply(CLV.r.makeRotationY(yw)).multiply(CLV.t.makeRotationZ(fp)).multiply(CLV.s.makeScale(1-.4*fold,1,1-.5*fold)).multiply(CLV.o.makeTranslation(-A0.x,-A0.y,-A0.z))}
/* The same jointed leg for a bird that is a live model (birdModel with S.jointed): legRig() hangs each leg's thigh+tibia, tarsus and
   foot on their own pivots; legRigPose() sets one leg from the phase p (0..1) of its step cycle, the walking speed v (m/s) and the
   cadence f (cycles a second), in the leg's own frame (the bird upright on level ground). wa fades the gait in and out. */
function legRig(m){const M=birdMats();m.rig=m.legs.map(lg=>{const J=lg.userData.leg,up=new THREE.Group(),lo=new THREE.Group(),ft=new THREE.Group();up.position.set(J.H[0],J.H[1],0);lo.position.set(J.H[0],J.H[1],0);ft.position.set(J.A[0],J.A[1],0);
    for(const o of [...lg.children]){const lp=o.userData.lp||'ft',G=lp==='up'?up:lp==='lo'?lo:ft;lg.remove(o);o.position.sub(G.position);G.add(o)}
    {const sg=new THREE.SphereGeometry(J.r*1.02,8,6),n=sg.attributes.position.count,C=new Float32Array(n*3);for(let q=0;q<n;q++){C[q*3]=J.col[0];C[q*3+1]=J.col[1];C[q*3+2]=J.col[2]}sg.setAttribute('color',new THREE.BufferAttribute(C,3));const b=new THREE.Mesh(sg,M.leg);b.castShadow=true;lo.add(b)}
    lg.add(up,lo,ft);const A=J.A,H=J.H,K=J.K,T=Math.hypot(H[0]-A[0],H[1]-A[1]),Lt=Math.hypot(K[0]-H[0],K[1]-H[1]);
    let Lf=0;ft.traverse(o=>{if(o.isMesh){const P=o.geometry.attributes.position;for(let i=0;i<P.count;i++)Lf=Math.max(Lf,P.getX(i)+o.position.x)}});
    return{up,lo,ft,A,H,K,T,Lt,Lf,g0:Math.atan2(H[1]-A[1],H[0]-A[0]),t0:Math.atan2(K[1]-H[1],K[0]-H[0])}});return m}
function legRigPose(R,p,v,f,wa){const T=R.T,S=Math.min((R.smax||1.5)*T,v*.6/f);let d=0,lift=0,w=0,kx=0,fp=0;p=((p%1)+1)%1;
  if(wa>.01){if(p<.6)d=S*(.5-p/.6);else{const u=(p-.6)/.4,e=u*u*(3-2*u),s1=Math.sin(Math.PI*u);d=S*(e-.5)+.5*T*s1*s1;lift=.5*T*Math.sin(Math.PI*Math.pow(u,.85));w=clamp(u/.18,0,1)*clamp((1-u)/.2,0,1);kx=.3*T*s1*wa}d=(d+.15*T)*wa;lift*=wa;w*=wa}
  let ax=R.A[0]+d,ay=R.A[1]+lift,q;const ik=()=>{const vx=R.K[0]+kx-ax,vy=Math.max(1e-4,R.K[1]-ay),d0=Math.hypot(vx,vy),Lt=clamp((d0-T)*1.012,R.Lt,R.Lt*1.2),dd=clamp(d0,Math.abs(Lt-T)+.001,(Lt+T)*.999),be=Math.atan2(vy,vx),al=Math.acos(clamp((T*T+dd*dd-Lt*Lt)/(2*T*dd),-1,1)),
      a2x=R.K[0]+kx-Math.cos(be)*dd,a2y=R.K[1]-Math.sin(be)*dd,hx=a2x+Math.cos(be+al)*T,hy=a2y+Math.sin(be+al)*T;return{a2x,a2y,hx,hy,th:Math.atan2(a2x-hx,hy-a2y)}};q=ik();
  if(w>0){fp=w*clamp(q.th-1.05,-.9,0);const ex=R.Lf*(1-.4*w)*1.15*Math.sin(-fp)+.08*T*w-lift;if(ex>0){ay+=ex;q=ik()}}
  R.up.position.set(q.hx,q.hy,0);R.up.rotation.z=Math.atan2(R.K[1]-q.hy,R.K[0]+kx-q.hx)-R.t0;R.lo.position.set(q.hx,q.hy,0);R.lo.rotation.z=Math.atan2(q.hy-q.a2y,q.hx-q.a2x)-R.g0;
  R.ft.position.set(q.a2x,q.a2y,0);R.ft.rotation.z=fp;R.ft.scale.set(1-.4*w,1,1-.5*w)}
function colBuild(){if(COL.built)return;COL.built=true;try{
  /* the season (MONTH: the real date or #month=N): the colony is on the islet April to July (eggs from late April, young fledged by late
     July). From August the black-headed gulls loaf there in winter dress, fewer and fewer; in winter only a few, with the big gulls. */
  const mo=MONTH();COL.breed=mo>=3&&mo<=6;
  const grp=COL.grp=new THREE.Group();grp.userData.noGround=true;scene.add(grp);grp.add(colRock());colBoulders(grp);colSigns(grp);
  const lo=.42,bake=(S,opt)=>{const m=birdModel(S);return birdBake(m,opt)};
  /* naurulokki in breeding dress (the chocolate hood), whatever the month: the colony is there for the nesting */
  const B=bake(BSPEC.bhgul({summer:COL.breed,lo}),{head:true}),Fy=bake(BSPEC.bhgul({summer:COL.breed,lo:.22,noWings:true}),{noLegs:true,far:true}),FyR=flyLevel(BSPEC.bhgul({noWings:true}));for(const k of ['fe','fl','ba'])if(Fy.body[k])Fy.body[k].applyMatrix4(FyR);
  /* sitting: the same bird with its legs folded under, the belly down in the nest cup */
  const Bs=bake(BSPEC.bhgul({summer:COL.breed,lo,level:true}),{head:true,noLegs:true});let minY=1e9;{const p=Bs.body.fe.attributes.position;for(let i=0;i<p.count;i++)minY=Math.min(minY,p.getY(i))}const sitDy=.012-minY;
  for(const k of ['fe','fl'])if(Bs.body[k])Bs.body[k].translate(0,sitDy,0);COL.sitDy=sitDy;COL.flY=floatY(Bs.body.fe,.28);COL.neck=B.neck;COL.neckS=Bs.neck;   /* sitters and swimmers lie level: their own neck point */
  const NMAX=420,mk=(g,mat,n)=>{if(!g)return null;const im=new THREE.InstancedMesh(g,mat,n);im.count=0;im.frustumCulled=false;im.castShadow=true;im.receiveShadow=true;im.userData.keep=true;grp.add(im);return im};
  /* two levels of detail: up to 30 birds within 16 m in full (with turning heads), the rest of the colony as low-poly birds (about a tenth of the
     triangles) that look the same from a few tens of metres; ~250 pairs in full detail would be ~2.5 M triangles */
  /* near standing birds: the body without legs, and each leg its own instance, so a foot can lie on the slope under an upright body
     (sheared to the rock, the leg stretched or bent to reach it) and a sleeper can draw one leg up into its belly feathers */
  const Bn=bake(BSPEC.bhgul({summer:COL.breed,lo}),{head:true,noLegs:true});COL.legG=colLegBuild(()=>BSPEC.bhgul({summer:COL.breed,lo}),t2=>{COL.legH=Math.max(COL.legH||0,t2*.92)});
  const lf=.15,SF=BSPEC.bhgul({summer:COL.breed,lo:lf,noWings:true,stand:true}),BF=bake(SF,{far:true,S:SF,legH:COL.legH}),BsF=bake(BSPEC.bhgul({summer:COL.breed,lo:lf,noWings:true,level:true}),{noLegs:true,far:true});{let mY=1e9;const p=BsF.body.fe.attributes.position;for(let i=0;i<p.count;i++)mY=Math.min(mY,p.getY(i));for(const k of ['fe','fl','ba'])if(BsF.body[k])BsF.body[k].translate(0,.012-mY,0)}
  const M=B.mats,NN=30;COL.mesh={sfe:mk(Bn.body.fe,M.fe,NN),sfl:mk(Bn.body.fl,M.fl,NN),sba:mk(Bn.body.ba,M.ba,NN),
    tfe:mk(Bs.body.fe,M.fe,NN),tfl:mk(Bs.body.fl,M.fl,NN),hfe:mk(B.head.fe,M.fe,NN*2),hba:mk(B.head.ba,M.ba,NN*2),
    sfeF:mk(BF.body.fe,M.fe,NMAX),sflF:mk(BF.body.fl,M.fl,NMAX),sbaF:mk(BF.body.ba,M.ba,NMAX),tfeF:mk(BsF.body.fe,M.fe,NMAX),tflF:mk(BsF.body.fl,M.fl,NMAX),tbaF:mk(BsF.body.ba,M.ba,NMAX),
    ffe:mk(Fy.body.fe,M.fe,60),ffl:mk(Fy.body.fl,M.fl,60),fba:mk(Fy.body.ba,M.ba,60)};
  COL.legG.forEach((L,i)=>{L.ims=[];L.pim={up:[],lo:[],ft:[]};for(const lp of ['up','lo','ft'])for(const k of ['fe','fl','ba'])if(L.geo[lp][k]){const im=mk(L.geo[lp][k],M[k],NN);L.ims.push(im);L.pim[lp].push(im);COL.mesh['lg'+i+lp+k]=im}delete L.geo});
  if(typeof SKB!=='undefined'&&SKB.bhgul&&!self.__OLDBIRDS){const S=SKB.bhgul,sx=COL.breed?'M':'W';COL.skF=skFit(S,birdModel(BSPEC.bhgul({summer:COL.breed,lo})),1);    /* one instanced mesh, each bird its own posture through the instance morph texture (a mesh per bird cost ~40 draw calls in every pass) */
    const m0=COL.sk0=skModel(S,sx),NK=COL.skN=40,im=COL.skI=new THREE.InstancedMesh(m0.mesh.geometry,m0.mesh.material,NK),Z=new THREE.Matrix4().makeScale(0,0,0);im.frustumCulled=false;im.castShadow=im.receiveShadow=true;im.userData.keep=true;
    for(let i=0;i<NK;i++){im.setMatrixAt(i,Z);im.setMorphAt(i,m0.mesh)}im.visible=false;grp.add(im);COL.sk=true}
  for(const sd of [-1,1]){const w=wingGeo(WINGS.bhgul,sd);COL.mesh['wa'+sd]=mk(w.arm,M.fl,60);COL.mesh['wh'+sd]=mk(w.hand,M.fl,60);COL['wrist'+sd]=w.wrist}
  COL.shoulder=new THREE.Vector3(.03*.86,.17*.86,.034*.86).applyMatrix4(FyR).toArray();
  /* nests: three makes of naurulokki nest (scanty, usual, bulky) and the big gulls' heaps; eggs in them, seen when a sitter stands up */
  {const nm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});COL.nestKinds=[[.1,.028],[.11,.042],[.12,.058]].map(([R,t],i)=>{const m=mk(nestGeo(R,t,i+1,false),nm,260);m.castShadow=false;return m});
    COL.mesh.nestB=mk(nestGeo(.2,.09,7,true),nm,20);COL.mesh.nestB.castShadow=false;
    const eg=new THREE.SphereGeometry(.0185,7,5);eg.scale(1,1.4,1);eg.rotateZ(Math.PI/2);COL.mesh.egg=mk(eg,new THREE.MeshStandardMaterial({map:eggTex(),roughness:.6}),1000);COL.mesh.egg.castShadow=false}
  /* nest sites over the islet, a body length or two apart, not on the wet shore rim */
  const nests=[],onB=(x,z,m)=>COL.boulders.some(b=>Math.hypot(b.x-x,b.z-z)<b.r+m);/* ~225 pairs (2016 count), a little more or less each game */const want=COL.breed?205+((Math.random()*31)|0):0;
  for(let n=0;n<30000&&nests.length<want;n++){const x=95+Math.random()*32,z=1163+Math.random()*59;const h=colRockH(x,z);if(h<SEA+.45)continue;if(onB(x,z,.3))continue;if(!colFlat(x,z,.3,n<12000?.2:n<19000?.27:n<25000?.34:.42,n<12000?.05:.08))continue;if(nests.some(q=>Math.hypot(q.x-x,q.z-z)<(n<15000?1.05:.9)))continue;nests.push({x,z,y:h})}
  COL.nests=nests;{const cnt=[0,0,0],dm=COL.dummy,eggC=new THREE.Color();let ne=0;const EG=COL.mesh.egg;
    const eggs=(q,n,sz,tw)=>{for(let k=0;k<n&&ne<1000;k++){const a=k/n*6.283+Math.random(),r=n>1?.028*sz:0;const ex=q.x+Math.cos(a)*r,ez=q.z+Math.sin(a)*r;dm.position.set(ex,q.y+.014+.0185*sz,ez);colLay(dm,ex,ez,a+1.57,.5);dm.scale.setScalar(sz);dm.updateMatrix();EG.setMatrixAt(ne,dm.matrix);
      const o=Math.random();eggC.setRGB(Math.pow((.55+o*.15)*tw,2.2),Math.pow((.5+o*.1)*tw,2.2),Math.pow((.34+o*.05)*tw,2.2));EG.setColorAt(ne++,eggC)}};
    nests.forEach(q=>{const k=Math.random()<.25?0:Math.random()<.7?1:2,nm=COL.nestKinds[k];q.kind=k;dm.position.set(q.x,q.y,q.z);colLay(dm,q.x,q.z,Math.random()*6.3,.5);dm.scale.set(.85+Math.random()*.35,.8+Math.random()*.5,.85+Math.random()*.35);dm.updateMatrix();nm.setMatrixAt(cnt[k],dm.matrix);
      const t=.8+Math.random()*.35;eggC.setRGB(t*(.95+Math.random()*.1),t,t*(.9+Math.random()*.15));nm.setColorAt(cnt[k]++,eggC);eggs(q,Math.random()<.8?3:2,1,1)});
    COL.nestKinds.forEach((m,k)=>{m.count=cnt[k];m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true});COL.eggs=eggs;COL.ne=()=>ne;
    COL.finishEggs=()=>{EG.count=ne;EG.instanceMatrix.needsUpdate=true;if(EG.instanceColor)EG.instanceColor.needsUpdate=true}}
  /* the birds: one of each pair on the nest (now and then standing up to turn the eggs), many partners beside them, a few loafing on the
     shore rocks and swimming off the islet, the rest in the air over the colony */
  const BIRDS=COL.birds;nests.forEach((q,i)=>{BIRDS.push({nest:i,x:q.x,z:q.z,y:q.y+.006,yaw:Math.random()*6.3,pose:Math.random()<.85?'sit':'stand',t:Math.random()*20,hy:0,hp:0,ty:0,tp:0,ht:Math.random()});
    if(Math.random()<.55){const a=Math.random()*6.3,x=q.x+Math.cos(a)*.55,z=q.z+Math.sin(a)*.55;BIRDS.push({nest:i,mate:true,x,z,y:colRockH(x,z)+.004,yaw:Math.random()*6.3,pose:'stand',t:Math.random()*30,hy:0,hp:0,ty:0,tp:0,ht:Math.random()})}});
  for(let n=0;n<(COL.breed?14:mo>=7&&mo<=9?8:3);n++){const a=Math.random()*6.3,r=22+Math.random()*45;let x=COLONY.c[0]+Math.cos(a)*r,z=COLONY.c[1]+Math.sin(a)*r*1.4;if(!isWater(x,z)||colRockH(x,z)>-8)continue;BIRDS.push({x,z,y:SEA,yaw:Math.random()*6.3,pose:'float',t:Math.random()*30,hy:0,hp:0,ty:0,tp:0,ht:Math.random()})}
  for(let n=0;n<(COL.breed?22:mo>=7&&mo<=9?5:1);n++)BIRDS.push(colFlyer(null));
  /* out of season: loafers standing about on the rock, no nests */if(!COL.breed){const nl=mo>=7&&mo<=9?20+((Math.random()*20)|0):2+((Math.random()*5)|0);for(let n=0,k=0;n<400&&k<nl;n++){const x=96+Math.random()*30,z=1164+Math.random()*57,h=colRockH(x,z);if(h<SEA+.3||COL.boulders.some(b=>Math.hypot(b.x-x,b.z-z)<b.r+.3))continue;BIRDS.push({x,z,y:h+.004,yaw:WINDYAW+(Math.random()-.5)*1.5,pose:'stand',t:Math.random()*30,hy:0,hp:0,ty:0,tp:0,ht:Math.random()});k++}}
  /* their neighbours: a few herring, lesser and great black-backed gull pairs on the islet's higher rocks (their nests are bigger and spaced out) */
  const ri=(a,b)=>a+((Math.random()*(b-a+1))|0),comp=COL.breed?[[BSPEC.hergul,ri(2,4)],[BSPEC.lbbgul,ri(1,3)],[BSPEC.gbbgul,ri(1,2)],[BSPEC.comgul,ri(3,6)]]:[[BSPEC.hergul,ri(1,3)],[BSPEC.gbbgul,ri(0,1)],[BSPEC.comgul,ri(0,2)]].concat(mo>=7&&mo<=8?[[BSPEC.lbbgul,ri(0,1)]]:[]),L={fe:[],fl:[],ba:[]},LS={};for(const[f,n]of comp)for(let k=0;k<n*2;k++){let spot=null;/* the islet is full of naurulokki nests: if no place 1.4 m from every nest turns up, take one closer in and lower down (none of the big gulls found a place before) */for(let t=0;t<500&&!spot;t++){const x=96+Math.random()*30,z=1164+Math.random()*57,ez=t>200;const h=colRockH(x,z);if(h<SEA+(ez?.5:.9)||onB(x,z,.4))continue;if(!colFlat(x,z,.35,.22,.05))continue;if(nests.some(q=>Math.hypot(q.x-x,q.z-z)<(ez?(q.big?1.4:.6):1.4)))continue;spot={x,z,y:h}}if(!spot)continue;
    const sitK=COL.breed&&k%2===0,S=f({lo:.5,level:sitK,vary:1+(Math.random()*1e6|0)}),skK=!self.__OLDBIRDS&&typeof SKB!=='undefined'?['hergul','lbbgul','gbbgul','comgul'].find(k=>f===BSPEC[k]&&SKB[k]):null,Bk=skK?null:bake(S,{noLegs:sitK});let mn=skK?.012:1e9;if(Bk){const p=Bk.body.fe.attributes.position;for(let i=0;i<p.count;i++)mn=Math.min(mn,p.getY(i))}
    const dm=COL.dummy,yaw=Math.random()*6.3;let y=spot.y;if(sitK){colLay(dm,spot.x,spot.z,yaw,.35);y+=.012-mn}else{dm.quaternion.setFromEuler(new THREE.Euler(0,yaw,0));for(const[a2,b2]of [[-.07,-.06],[-.07,.06],[.08,-.06],[.08,.06]])y=Math.max(y,colRockH(spot.x+a2,spot.z+b2));y+=.004}
    const m4=new THREE.Matrix4().compose(new THREE.Vector3(spot.x,y,spot.z),dm.quaternion.clone(),new THREE.Vector3(1,1,1));
    if(Bk)for(const key of ['fe','fl','ba'])if(Bk.body[key]){const g=Bk.body[key].clone();g.applyMatrix4(m4);L[key].push(g)}
    COL.bigN=(COL.bigN||0)+1;
    if(skK){/* one-skin big gull: the posture baked into plain geometry, one merged mesh a species; the old model's legs under the standing ones */
      const SS=SKB[skK],sx=COL.breed?'M':'W',kk=(SS.k&&SS.k[sx])||1;let fx=-SS.land.hip[0]*kk,fy=-.006*kk;if(!sitK){const om=birdModel(S),F=skFit(SS,om,kk);fx=F.x;fy=F.y;for(const i of [0,1]){const Lg=birdBake(om,{leg:i});for(const key of ['fe','fl','ba'])if(Lg.body[key]){const g=Lg.body[key];g.applyMatrix4(m4);L[key].push(g)}}}
      const g=skStatic(SS,sx,{relax:sitK?.8:.2+Math.random()*.5,yaw:(Math.random()-.5)*1.6});g.applyMatrix4(new THREE.Matrix4().makeTranslation(fx,fy,0).premultiply(m4));(LS[skK]=LS[skK]||[]).push(g)}
    if(sitK){const q={x:spot.x,z:spot.z,y:spot.y,big:true};nests.push(q);const NB=COL.mesh.nestB,dm=COL.dummy;dm.position.set(q.x,q.y,q.z);colLay(dm,q.x,q.z,Math.random()*6.3,.5);dm.scale.set(.9+Math.random()*.3,.8+Math.random()*.4,.9+Math.random()*.3);dm.updateMatrix();NB.setMatrixAt(NB.count++,dm.matrix);NB.instanceMatrix.needsUpdate=true;COL.eggs(q,3,1.35,.9)}}
  for(const key of ['fe','fl','ba'])if(L[key].length){const merged=birdBake.mergeList(L[key]);const me=new THREE.Mesh(merged,B.mats[key]);me.castShadow=me.receiveShadow=true;grp.add(me)}
  for(const k in LS){const me=new THREE.Mesh(birdBake.mergeList(LS[k]),skMat(SKB[k],COL.breed?'M':'W'));me.castShadow=me.receiveShadow=true;me.userData.keep=true;grp.add(me)}
  ternBuild(grp);COL.finishEggs();COL.on=true}catch(e){console.warn('colony',e);report&&report('colony: '+e.message)}}
birdBake.mergeList=L=>{const names=Object.keys(L[0].attributes),A={},I=[];let base=0;for(const n of names)A[n]=[];for(const g of L){for(const n of names){const a=g.attributes[n];for(let i=0;i<a.count*a.itemSize;i++)A[n].push(a.array[i])}const ix=g.index?g.index.array:[...Array(g.attributes.position.count).keys()];for(const i of ix)I.push(i+base);base+=g.attributes.position.count}
  const G2=new THREE.BufferGeometry();for(const n of names)G2.setAttribute(n,new THREE.Float32BufferAttribute(A[n],L[0].attributes[n].itemSize));G2.setIndex(I);return G2};
/* ================= kalatiira, the common terns =================
   Summer visitors (in Finland May to August): ~80-90 pairs on the islet's lower, flatter rock among the gulls. The nest is a bare scrape with a
   few shell bits and pebbles, 2-3 eggs. They fish along the shores: a buoyant, bouncing flight 3-7 m up with the bill pointed down; on seeing
   a fish they stop and hover 5-10 m up on fast wingbeats, tail spread, often dropping a step and hovering again; then a plunge with the wings
   swept back, a splash, and up again, with a small fish crosswise in the bill one time in three. That fish is swallowed in flight or carried
   home to the partner on the nest. They are bolder than the gulls at the nest: they go for an intruder's head with harsh calls. */
const TERN={on:false,birds:[],mesh:{},shore:[],dm:new THREE.Object3D()};
function ternSeason(){const m=MONTH();return m>=4&&m<=7}
function ternBuild(grp){if(!ternSeason())return;try{
  const S0=BSPEC.comter({lo:.42}),bake=(S,o)=>birdBake(birdModel(S),o),St=bake(S0,{}),Ss=bake(BSPEC.comter({lo:.42}),{noLegs:true}),SF0=BSPEC.comter({lo:.22,noWings:true}),Sf=bake(SF0,{noLegs:true,far:true}),SfR=flyLevel(SF0);   /* SF0: the flying bird's own spec (the standing one is tilted and lowered by its carriage) */for(const k of ['fe','fl','ba'])if(Sf.body[k])Sf.body[k].applyMatrix4(SfR);
  let minY=1e9;{const p=Ss.body.fe.attributes.position;for(let i=0;i<p.count;i++)minY=Math.min(minY,p.getY(i))}for(const k of ['fe','fl','ba'])if(Ss.body[k])Ss.body[k].translate(0,.006-minY,0);
  const M=St.mats,mk=(g,mat,n)=>{if(!g)return null;const im=new THREE.InstancedMesh(g,mat,n);im.count=0;im.frustumCulled=false;im.castShadow=true;im.receiveShadow=true;im.userData.keep=true;grp.add(im);return im};
  const set3=(B,n)=>['fe','fl','ba'].map(k=>mk(B.body[k],M[k],n)).filter(Boolean);
  const STF=BSPEC.comter({lo:.15,noWings:true}),StF=bake(STF,{far:true,S:STF}),SsF=bake(BSPEC.comter({lo:.15,noWings:true}),{noLegs:true,far:true});{let mY=1e9;const p=SsF.body.fe.attributes.position;for(let i=0;i<p.count;i++)mY=Math.min(mY,p.getY(i));for(const k of ['fe','fl','ba'])if(SsF.body[k])SsF.body[k].translate(0,.006-mY,0)}
  TERN.mesh={st:set3(St,16),si:set3(Ss,16),stF:set3(StF,120),siF:set3(SsF,100),fl:set3(Sf,48)};
  if(typeof SKB!=='undefined'&&SKB.comter&&!self.__OLDBIRDS){/* near terns: the one-skin bird (blk_OS), posture baked; the old model's legs under the standing ones */
    const SS=SKB.comter,om=birdModel(S0),F=skFit(SS,om,1),gs=skStatic(SS,'M',{relax:.2}),gi=skStatic(SS,'M',{relax:1}),mat=skMat(SS,'M'),legs=[0,1].map(i=>birdBake(om,{leg:i}));gs.translate(F.x,F.y,0);gi.translate(-SS.land.hip[0],.002,0);
    for(const im of TERN.mesh.st.concat(TERN.mesh.si))grp.remove(im);
    TERN.mesh.st=[mk(gs,mat,16)].concat(['fe','fl','ba'].map(k=>{const L=legs.map(B=>B.body[k]).filter(Boolean);return L.length?mk(birdBake.mergeList(L),M[k],16):null}).filter(Boolean));TERN.mesh.si=[mk(gi,mat,16)]}
  for(const sd of [-1,1]){const w=wingGeo(WINGS.comter,sd);TERN.mesh['wa'+sd]=mk(w.arm,M.fl,48);TERN.mesh['wh'+sd]=mk(w.hand,M.fl,48);TERN['wrist'+sd]=w.wrist}
  const dy=SF0.under.p[1]-.118*.72;TERN.shoulder=new THREE.Vector3(.022,.17*.72+dy,.022).applyMatrix4(SfR).toArray();
  /* the fish held crosswise at the bill tip: a small silvery herring or stickleback, ~7 cm */
  {const g=new THREE.SphereGeometry(1,8,5);g.scale(.032,.0075,.005);const t=new THREE.ConeGeometry(.008,.012,4);t.rotateZ(Math.PI/2);t.translate(-.036,0,0);t.scale(1,1,.3);
    const fg=birdBake.mergeList([g.toNonIndexed(),t.toNonIndexed()].map(q=>{q.deleteAttribute('uv');return q}));fg.computeVertexNormals();fg.rotateY(Math.PI/2);
    TERN.mesh.fish=mk(fg,new THREE.MeshStandardMaterial({color:0xb8c4cc,metalness:.7,roughness:.3}),48);TERN.mesh.fish.castShadow=false}
  TERN.tip=[S0.bill.x0+S0.bill.len*.92,S0.bill.gape(.92)];TERN.tipF=new THREE.Vector3(SF0.bill.x0+SF0.bill.len*.92,SF0.bill.gape(.92),0).applyMatrix4(SfR).toArray();
  /* scrapes: on the low, flattish rock and among the boulders, not on the gulls' nests */
  const pal=[[.62,.6,.56],[.78,.76,.7],[.45,.43,.4],[.9,.88,.82]];const sg=nestGeo(.075,.012,11,false);{const C=sg.attributes.color;for(let i=0;i<C.count;i++){const c=pal[(i*7+3)%4];C.setXYZ(i,Math.pow(c[0],2.2),Math.pow(c[1],2.2),Math.pow(c[2],2.2))}}
  const SN=TERN.mesh.nest=mk(sg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),100);SN.castShadow=false;
  const want=80+((Math.random()*11)|0),nests=TERN.nests=[],gn=COL.nests,onB=(x,z,m)=>COL.boulders.some(b=>Math.hypot(b.x-x,b.z-z)<b.r+m);
  for(let n=0;n<9000&&nests.length<want;n++){const x=94+Math.random()*34,z=1160+Math.random()*62,f=colIslF(x,z);if(f<.25||f>(n<5000?1.5:2.4))continue;if(!colFlat(x,z,.2,.22,.03))continue;
    if(onB(x,z,.25)||gn.some(q=>Math.hypot(q.x-x,q.z-z)<.85)||nests.some(q=>Math.hypot(q.x-x,q.z-z)<.75))continue;nests.push({x,z,y:SEA+f})}
  const dm=TERN.dm;nests.forEach((q,i)=>{dm.position.set(q.x,q.y,q.z);colLay(dm,q.x,q.z,Math.random()*6.3,.5);dm.scale.set(.8+Math.random()*.4,.6+Math.random()*.6,.8+Math.random()*.4);dm.updateMatrix();SN.setMatrixAt(i,dm.matrix);COL.eggs(q,Math.random()<.7?3:2,.8,1.05)});SN.count=nests.length;SN.instanceMatrix.needsUpdate=true;
  /* the shore where they fish: water within a few metres of land, round the islet and along Korkeasaari's and the mainland's shores */
  for(let a=0;a<360;a+=3)for(let r=12;r<320;r+=7){const x=COLONY.c[0]+Math.cos(a*.01745)*r,z=COLONY.c[1]+Math.sin(a*.01745)*r;if(!isWater(x,z))continue;let near=false;for(let q=0;q<8&&!near;q++)near=!isWater(x+Math.cos(q*.785)*9,z+Math.sin(q*.785)*9);if(near&&Math.random()<.5)TERN.shore.push([x,z])}
  /* birds: one of each pair sits; the partner stands by, or is out fishing */
  nests.forEach((q,i)=>{TERN.birds.push({nest:i,x:q.x,z:q.z,y:q.y,yaw:Math.random()*6.3,pose:Math.random()<.88?'sit':'stand',t:Math.random()*30,tol:.25+Math.random()*.7});
    const r=Math.random();if(r<.3){const a=Math.random()*6.3,x=q.x+Math.cos(a)*.35,z=q.z+Math.sin(a)*.35,h=colRockH(x,z);if(h>-8)TERN.birds.push({nest:i,mate:true,x,z,y:h,yaw:Math.random()*6.3,pose:'stand',t:5+Math.random()*60,tol:.1+Math.random()*.4})}
    else if(r<.72)TERN.birds.push(ternFly({nest:i,mate:true,tol:.1+Math.random()*.4},true));else TERN.birds.push({nest:i,mate:true,pose:'away',t:Math.random()*240,tol:.2})});
  TERN.on=true}catch(e){console.warn('terns',e);report&&report('terns: '+e.message)}}
/* into the air: off on a fishing trip along the shore (or, when 'far', coming in from beyond view) */
function ternFly(b,far){const c=COLONY.c,s=TERN.shore.length?TERN.shore[(Math.random()*TERN.shore.length)|0]:[c[0]+30,c[1]];
  Object.assign(b,{pose:'fly',st:'patrol',x:far?s[0]:b.x,z:far?s[1]:b.z,y:far?SEA+4+Math.random()*3:(b.y||SEA)+.3,yaw:Math.random()*6.3,v:7,flap:Math.random(),fa:0,roll:0,pitch:0,tx:s[0],tz:s[1],ty:SEA+3+Math.random()*4,t:40+Math.random()*120,fish:0,ft:0});return b}
function ternNext(b){/* the next stretch of shore: 15-70 m on, keeping roughly the same way */const L=TERN.shore;if(!L.length)return;let best=null,bs=-1e9;for(let k=0;k<12;k++){const p=L[(Math.random()*L.length)|0],d=Math.hypot(p[0]-b.x,p[1]-b.z);if(d<15||d>70)continue;
    const a=Math.atan2(-(p[1]-b.z),p[0]-b.x),turn=Math.abs(((a-b.yaw+Math.PI*3)%(Math.PI*2))-Math.PI),sc=-turn+Math.random()*.8;if(sc>bs){bs=sc;best=p}}
  if(best){b.tx=best[0];b.tz=best[1]}else{const p=L[(Math.random()*L.length)|0];b.tx=p[0];b.tz=p[1]}b.ty=SEA+3+Math.random()*4}
function ternUpdate(h,A,D,tt){if(!TERN.on)return;const M=TERN.mesh,dm=TERN.dm,e=new THREE.Euler(0,0,0,'YXZ'),q=new THREE.Quaternion(),m4=new THREE.Matrix4(),m5=new THREE.Matrix4(),v3=new THREE.Vector3(),sc=new THREE.Vector3(1,1,1),cnt={st:0,si:0,fl:0,fi:0,stF:0,siF:0};
  const put=(arr,i,m)=>{for(const im of arr)im.setMatrixAt(i,m)},steer=(b,k)=>{const want=Math.atan2(-(b.tz-b.z),b.tx-b.x);let dy=((want-b.yaw+Math.PI*3)%(Math.PI*2))-Math.PI;b.yaw+=clamp(dy,-k*h,k*h);b.roll+=(-clamp(dy*1.3,-.8,.8)-b.roll)*Math.min(1,h*3);return dy};
  for(const b of TERN.birds){b.t-=h;
    if(b.pose==='away'){if(b.t<=0)ternFly(b,true);continue}
    if(b.pose!=='fly'){/* on the rock: alarm lifts them sooner than the gulls; partners swap and go fishing */
      if(A>b.tol&&Math.random()<h*(A-b.tol)*4){ternFly(b,false);b.st='mob';b.t=8+Math.random()*10}
      else if(b.t<=0){if(b.mate){ternFly(b,false)}else{b.t=10+Math.random()*40;b.pose=b.pose==='sit'?(Math.random()<.3?'stand':'sit'):'sit';b.yaw+=(Math.random()-.5)*2}}
      if(b.pose==='fly')continue;
      if(b.tyw===undefined){b.tyw=b.yaw;b.yT=Math.random()*5}if((b.yT-=h)<=0){b.yT=(b.pose==='sit'?5:2)+Math.random()*(b.pose==='sit'?12:6);b.tyw=b.yaw+(Math.random()-.5)*(b.pose==='sit'?.7:2)}{const dyw=b.tyw-b.yaw;if(Math.abs(dyw)>.01)b.yaw+=clamp(dyw,-2*h,2*h)}
      const key=b.x*7.1+b.z*3.3+b.yaw+(b.pose==='sit'?.5:0);if(b.gk!==key){b.gk=key;const c=Math.cos(b.yaw),sn=Math.sin(b.yaw),own=b.pose==='stand'&&!b.mate;b.px=b.x-(own?c*.14:0);b.pz=b.z+(own?sn*.14:0);
        const sl=colSlope(b.px,b.pz),sf=sl.gx*c-sl.gz*sn,ss=sl.gx*sn+sl.gz*c,g0=colRockH(b.px,b.pz);if(g0<-8){b.gy=b.y;b.gp=b.gr=0}
        else if(b.pose==='sit'){let gy=g0;for(const d of [-.12,0,.12])for(const l of [-.05,.05]){const gh=colRockH(b.px+c*d+sn*l,b.pz-sn*d+c*l);if(gh>-8)gy=Math.max(gy,g0+gh-(g0+.35*(sf*d+ss*l)))}b.gy=gy+.003;b.gp=Math.atan(sf*.35);b.gr=-Math.atan(ss*.35)}
        else{let gy=g0;for(const d of [-.03,.035])for(const l of [-.025,.025]){const gh=colRockH(b.px+c*d+sn*l,b.pz-sn*d+c*l);if(gh>-8)gy=Math.max(gy,gh)}b.gy=gy+.003;b.gp=Math.atan(sf)*.08;b.gr=0}}
      e.set(b.gr,b.yaw,b.gp);q.setFromEuler(e);m4.compose(v3.set(b.px,b.gy,b.pz),q,sc);
      const cp=camera.position,nr=BINO.on?(()=>{const vx=b.px-cp.x,vy=b.gy-cp.y,vz=b.pz-cp.z,L=Math.hypot(vx,vy,vz);return L<300&&(vx*CLV.f.x+vy*CLV.f.y+vz*CLV.f.z)/L>CLV.cl})():Math.hypot(cp.x-b.px,cp.z-b.pz)<14;
      if(b.pose==='sit'){if(nr&&cnt.si<16)put(M.si,cnt.si++,m4);else if(cnt.siF<100)put(M.siF,cnt.siF++,m4)}else if(nr&&cnt.st<16||cnt.stF<120){if(nr&&cnt.st<16)put(M.st,cnt.st++,m4);else put(M.stF,cnt.stF++,m4);if(b.fish&&cnt.fi<48){ternFish(m4,cnt.fi++);if((b.ft-=h)<=0)b.fish=0}}continue}
    /* in the air */
    let tmode='flap';
    switch(b.st){
      case'patrol':{steer(b,1.4);b.v+=(6.5*flySpd(b)-b.v)*Math.min(1,h);if(Math.hypot(b.tx-b.x,b.tz-b.z)<6)ternNext(b);b.pitch+=((-.12)-b.pitch)*Math.min(1,h*2);
        /* the bouncing flight: the heave of each downstroke comes from flapPose (FLAP.comter.bob) */b.y+=(b.ty-b.y)*Math.min(1,h*.9);if(flapGlide('comter',b,h))tmode='glide';
        if(!b.fish&&Math.random()<h*.07&&isWater(b.x,b.z)){b.st='hover';b.hx=b.x+Math.cos(b.yaw)*3;b.hz=b.z-Math.sin(b.yaw)*3;b.hy=SEA+5+Math.random()*5;b.ht=1.5+Math.random()*3;b.steps=Math.random()<.2?1:0}   /* the common tern mostly dives straight from the hover; the stepped hover is more the Arctic tern's */
        if(b.t<=0&&b.nest!==undefined){b.st='home';const n=TERN.nests[b.nest];b.tx=n.x;b.tz=n.z;b.ty=n.y+3}
        if(A>b.tol+.1&&(COL.prox||0)>.2){b.st='mob';b.t=6+Math.random()*8}break}
      case'hover':{/* hanging in the air over the fish, facing into the wind, fast shallow beats, tail spread */b.v+=(0-b.v)*Math.min(1,h*2.5);b.x+=(b.hx-b.x)*Math.min(1,h*1.5);b.z+=(b.hz-b.z)*Math.min(1,h*1.5);b.y+=(b.hy-b.y)*Math.min(1,h*1.8);
        const dy=((WINDYAW-b.yaw+Math.PI*3)%(Math.PI*2))-Math.PI;b.yaw+=clamp(dy,-1.5*h,1.5*h);b.roll*=1-Math.min(1,h*3);b.pitch+=(.55-b.pitch)*Math.min(1,h*3);tmode='hover';
        if((b.ht-=h)<=0){if(Math.random()<.3){b.st='patrol';ternNext(b)}else if(b.steps>0){b.steps--;b.hy=Math.max(SEA+4,b.hy-1.5-Math.random()*2);b.ht=1+Math.random()*2}else{b.st='plunge';b.vy=-2}}break}
      case'plunge':{/* wings swept back, headlong into the water */b.vy-=h*18;b.y+=b.vy*h;b.pitch+=(-1.25-b.pitch)*Math.min(1,h*6);tmode='dive';b.fold=1;
        if(b.y<=SEA){b.st='under';b.ut=.5+Math.random()*.4;b.y=SEA-.15;try{if(!RIP.m.length)ripInit();ripAdd(b.x,b.z,.1,.7,1.1,.4);ripAdd(b.x,b.z,.12,.5,.8,.3,true)}catch(e){}}break}
      case'under':{b.fold=1;if((b.ut-=h)<=0){b.st='rise';b.vy=3;b.y=SEA+.05;if(Math.random()<.33){b.fish=1;b.ft=b.nest!==undefined&&Math.random()<.6?999:1.5+Math.random()*2}}break}
      case'rise':{/* hard beats up out of the water, a shake, and on */b.fold=0;b.y+=b.vy*h;b.vy+=(1.5-b.vy)*h;b.v+=(5-b.v)*Math.min(1,h*2);tmode='take';b.roll=Math.sin(tt*30)*.25*Math.max(0,1-(b.y-SEA)/1.5);
        if(b.y>SEA+3){b.st=b.fish&&b.ft>100?'home':'patrol';if(b.st==='home'){const n=TERN.nests[b.nest];b.tx=n.x;b.tz=n.z;b.ty=n.y+3}else ternNext(b)}break}
      case'home':{const n=TERN.nests[b.nest],d=Math.hypot(n.x-b.x,n.z-b.z);steer(b,2.2);b.v+=((d<8?3:7)-b.v)*Math.min(1,h*1.5);b.ty=n.y+Math.min(3,d*.3);b.y+=(b.ty-b.y)*Math.min(1,h*1.5);b.pitch+=((d<5?.2:-.05)-b.pitch)*Math.min(1,h*2);tmode=d<3?'land':'flap';
        if(d<.6&&A<b.tol){/* lands by the nest; a carried fish goes to the partner */const a=Math.random()*6.3;Object.assign(b,{pose:'stand',x:n.x+Math.cos(a)*.35,z:n.z+Math.sin(a)*.35,t:15+Math.random()*60,ft:b.fish?3+Math.random()*3:0});b.y=colRockH(b.x,b.z);b.gk=null;continue}break}
      case'mob':{/* at the intruder: climb, then a dive at the head, pulling up at the last moment */const hx=Pl.x,hz=Pl.z,hy=(Pl.visY??Pl.y)+1.8;b.tx=hx;b.tz=hz;steer(b,2.6);b.v+=(8-b.v)*Math.min(1,h*2);const d=Math.hypot(hx-b.x,hz-b.z);b.ty=d<6?hy+.6:hy+5;b.y+=(b.ty-b.y)*Math.min(1,h*(d<6?3:1.2));tmode=d<6?'climb':'flap';
        if(d<1.5){b.yaw+=Math.PI*(.6+Math.random()*.5)}if(b.t<=0||A<.15){b.st='home';const n=TERN.nests[b.nest]||TERN.nests[0];b.tx=n.x;b.tz=n.z;b.ty=n.y+3}break}}
    if(b.st!=='hover'){b.x+=Math.cos(b.yaw)*b.v*h;b.z-=Math.sin(b.yaw)*b.v*h}if(b.st!=='under'&&b.st!=='plunge'&&b.y<SEA+.4)b.y=SEA+.4;
    if(b.fish&&b.ft<100&&(b.ft-=h)<=0)b.fish=0;
    if(cnt.fl>=48||b.st==='under')continue;
    const P=flapPose('comter',b,h,b.fold?'dive':tmode),bp=tmode==='hover'||tmode==='land'?0:P.bp;   /* the hover and landing already pitch the body up */
    e.set(b.roll,b.yaw,b.pitch+bp);q.setFromEuler(e);m4.compose(v3.set(b.x,b.y+P.y,b.z),q,sc.setScalar(P.s0||1));sc.set(1,1,1);put(M.fl,cnt.fl,m4);
    for(const sd of [-1,1]){const S=TERN.shoulder,qh=TERN.qh||(TERN.qh=new THREE.Quaternion());wingQ(P,sd,q,qh);m5.compose(v3.set(S[0],S[1],S[2]*sd),q,sc).premultiply(m4);M['wa'+sd].setMatrixAt(cnt.fl,m5);
      const W=TERN['wrist'+sd];const m6=(TERN.m6||(TERN.m6=new THREE.Matrix4())).compose(v3.set(W[0],W[1],W[2]),qh,sc).premultiply(m5);M['wh'+sd].setMatrixAt(cnt.fl,m6)}
    if(b.fish&&cnt.fi<48)ternFish(m4,cnt.fi++,true);cnt.fl++}
  const fin=(im,n)=>{if(!im)return;im.count=n;im.instanceMatrix.needsUpdate=true;im.visible=n>0};
  for(const im of M.st)fin(im,cnt.st);for(const im of M.si)fin(im,cnt.si);for(const im of M.stF)fin(im,cnt.stF);for(const im of M.siF)fin(im,cnt.siF);for(const im of M.fl)fin(im,cnt.fl);for(const sd of [-1,1]){fin(M['wa'+sd],cnt.fl);fin(M['wh'+sd],cnt.fl)}fin(M.fish,cnt.fi);
  TERN.up=cnt.fl}
function ternFish(m4,i,fl){const T=fl?TERN.tipF:TERN.tip,m=new THREE.Matrix4().makeTranslation(T[0],T[1],0).premultiply(m4);TERN.mesh.fish.setMatrixAt(i,m)}
/* a gull in the air over the colony: circling, hanging in the wind, gliding, now and then coming down to the rock */
function colFlyer(b,keep){const c=COLONY.c;b=b||{};const o=keep?{x:b.x,z:b.z,y:(b.y||SEA)+.3}:null;Object.assign(b,{pose:'fly',x:c[0]+(Math.random()-.5)*40,z:c[1]+(Math.random()-.5)*60,y:SEA+4+Math.random()*16,yaw:Math.random()*6.3,v:6+Math.random()*3,flap:Math.random()*6,glide:0,roll:0,pitch:0,tx:0,tz:0,ty:0,tt:0,t:15+Math.random()*40});if(o){Object.assign(b,o);b.ty=b.y+4;b.tx=b.x+Math.cos(b.yaw)*8;b.tz=b.z-Math.sin(b.yaw)*8;b.tt=1.5}return b}
function colPick(b){const c=COLONY.c,A=COL.alarm;if(A>.3&&(COL.prox||0)>.3&&Math.random()<A*.85){/* mobbing: over the intruder's head */b.tx=Pl.x+(Math.random()-.5)*10;b.tz=Pl.z+(Math.random()-.5)*10;b.ty=(Pl.visY??Pl.y)+3+Math.random()*6;b.swoop=Math.random()<.35}
  else{const a=Math.random()*6.3,r=6+Math.random()*28;b.tx=c[0]+Math.cos(a)*r;b.tz=c[1]+Math.sin(a)*r*1.5;b.ty=SEA+4+Math.random()*18;b.swoop=false}b.tt=2+Math.random()*4}
function colonyUpdate(dt){if(!COL.built){if(!TER||!WMASK)return;const d=Math.hypot(camera.position.x-COLONY.c[0],camera.position.z-COLONY.c[1]);if(d<1500)colBuild();return}if(!COL.on)return;
  const cp=camera.position,D=Math.hypot(cp.x-COLONY.c[0],cp.z-COLONY.c[1]),show=D<(BINO.on?2500:900);if(COL.grp.visible!==show)COL.grp.visible=show;if(!show)return;
  /* disturbance, as field studies of black-headed gull colonies describe it: someone walking calmly past on the shore 30-50 m off raises a
     few alarm calls and lifts a few birds; coming fast at the colony, or swimming or wading out to it, sets off an up-flight and mobbing
     (dives at the head, loud calls); setting foot on it lifts most. Alarm spreads: birds going up lift others. Sitting birds hold on
     longest, partners and loafers go first, so some always stay down. It rises in seconds and settles over half a minute or so. */
  const dP=Math.hypot(Pl.x-COLONY.c[0],Pl.z-COLONY.c[1]),dE=Math.max(0,dP-14),vr=COL.lastDP!==undefined?(COL.lastDP-dP)/Math.max(dt,1e-3):0;COL.lastDP=dP;COL.vr=(COL.vr||0)+(clamp(vr,-6,8)-(COL.vr||0))*Math.min(1,dt*2);
  const sp=Math.abs(Pl.v||0),inW=isWater(Pl.x,Pl.z),prox=clamp(1-(dE-8)/45,0,1),onIsl=colIslF(Pl.x,Pl.z)>0;
  let thr=prox*prox*(.22+.5*clamp(COL.vr/3,0,1)+.3*clamp((sp-1.8)/3,0,1))+(inW&&dE<40?.15+.45*(1-dE/40):0)+(onIsl?.6:0);thr+=.7*Math.max(0,(COL.upFrac||0)-.2);thr=Math.min(1,thr);
  const A=COL.alarm+=(thr-COL.alarm)*Math.min(1,dt*(thr>COL.alarm?1.6:.12));COL.prox=prox;
  /* only near ones cast shadows; refresh slower when far */
  {const ev=D<45||BINO.on;if(COL.mesh.egg&&COL.mesh.egg.visible!==ev)COL.mesh.egg.visible=ev}   /* eggs only show close by */
  const sh=D<70;if(COL.sh!==sh){COL.sh=sh;for(const k in COL.mesh)if(COL.mesh[k]&&k!=='nestB'&&k!=='egg')COL.mesh[k].castShadow=sh}
  COL.t+=dt;const step=D<160||BINO.on?0:D<400?.08:.2;if((COL.acc=(COL.acc||0)+dt)<step)return;const h=COL.acc;COL.acc=0;
  const M=COL.mesh,cnt={s:0,t:0,h:0,f:0,sF:0,tF:0,k:0},dm=COL.dummy,m4=COL.m4,m5=COL.m5,e=COL.e,q=COL.q,v3=new THREE.Vector3(),sc=new THREE.Vector3(1,1,1),neck=COL.neck,tt=performance.now()/1000;
  const colLegs=(b,base,i)=>{COL.legG.forEach((L,j)=>{colLegPose(L,b,j,base,colRockH,colSlope);for(const lp of ['up','lo','ft'])for(const im of L.pim[lp])im.setMatrixAt(i,CLV[lp])})};
  const putHead=(b,base)=>{/* head: quick saccades, now and then a long call (thrust forward and up) */if((b.ht-=h)<=0){b.ht=.3+Math.random()*2;b.ty=(Math.random()-.5)*2;b.tp=(Math.random()-.5)*.5;if(Math.random()<.05+A*.15)b.call=1.2}
    /* preening: the head round to the back, down into the breast, or under the wing, nibbling at the feathers */if(b.prs>0){const sd=b.prSide||1;if(b.prMode==='back'){b.ty=sd*2.5;b.tp=-.35}else if(b.prMode==='breast'){b.ty=sd*.35;b.tp=-1.05}else{b.ty=sd*1.75;b.tp=-.6}}
    /* asleep: head turned round onto the back, bill tucked into the scapulars */if(b.slp>0){b.ty=(b.slLeg?-1:1)*2.75;b.tp=-.3;b.call=0}else if(b.wa>.3&&b.wm==='seek'){b.ty*=.5;b.tp=-.4}   /* searching the ground ahead as it walks */
    const k=1-Math.exp(-h*20);b.hy+=(b.ty-b.hy)*k;b.hp+=(b.tp-b.hp)*k;let pp=b.hp,ny=0;if(b.prs>0)pp+=.12*Math.sin(tt*15+b.x*9)*Math.sin(tt*2.3+b.z);if(b.call>0){b.call-=h;const s=Math.sin(Math.min(1,1.2-b.call)*Math.PI);pp=-.5*s+.6*Math.max(0,1-b.call*2);ny=.01*s}
    let hb=0;if(b.wa>.01&&b.wm==='seek'){const f=((b.wph||0)/Math.PI)%1,A=.016*b.wa;hb=f<.25?-A+2*A*f/.25:A-2*A*(f-.25)/.75}
    const nk=b.pose==='stand'?neck:COL.neckS;e.set(0,b.hy,pp);q.setFromEuler(e);m5.compose(v3.set(nk.x+.006*Math.abs(pp)+hb,nk.y+ny+(b.pose==='sit'?COL.sitDy:0),0),q,CLV.one);m5.premultiply(base);M.hfe.setMatrixAt(cnt.h,m5);M.hba.setMatrixAt(cnt.h,m5);cnt.h++;b._pp=pp;b._hb=hb};
  /* near birds as one-skin gulls (blk_OS): one mesh each from a pool, the carriage by morphs: head turns, sleep, alarm, looking down, calling */
  const skPut=(b,base,sit)=>{const s=COL.sk0,F=COL.skF,i=cnt.k++;m5.makeTranslation(F.x+(b._hb||0),sit?-.02:F.y,0).premultiply(base);COL.skI.setMatrixAt(i,m5);
    if(b.rb===undefined)b.rb=.5+Math.random()*.5;const pp=b._pp||0;b.kSl=(b.kSl||0)+((b.slp>0?1:0)-(b.kSl||0))*Math.min(1,h*1.5);b.kAl=(b.kAl||0)+((COL.alarm>.3?1:0)-(b.kAl||0))*Math.min(1,h*3);
    s.pose({yaw:b.kSl>.3?0:Math.max(-1.2,Math.min(1.2,b.hy)),sleep:b.kSl,alert:b.kAl,relax:(sit?.75:.35)*b.rb*(1-b.kAl),down:Math.min(1,Math.max(0,-pp)/.5),up:Math.min(1,Math.max(0,pp)/.55)});COL.skI.setMorphAt(i,s.mesh)};
  if(BINO.on){camera.getWorldDirection(CLV.f);CLV.cl=Math.cos(Math.min(1.4,camera.fov*Math.PI/360*Math.max(1,camera.aspect)*1.15))}
  for(const b of COL.birds){b.t-=h;
    if(b.pose==='fly'){/* steer toward a target point; flap or glide; bank into turns */if((b.tt-=h)<=0)colPick(b);const dx=b.tx-b.x,dz=b.tz-b.z,want=Math.atan2(-dz,dx);let dy=((want-b.yaw+Math.PI*3)%(Math.PI*2))-Math.PI;const turn=clamp(dy,-1.6*h,1.6*h);b.yaw+=turn;b.roll+=(-clamp(dy*1.2,-.7,.7)-b.roll)*Math.min(1,h*3);
      const v=(b.swoop?11:b.v)*flySpd(b);b.x+=Math.cos(b.yaw)*v*h;b.z-=Math.sin(b.yaw)*v*h;const vy=clamp((b.ty-b.y)*.6,-3,2.5);b.y+=vy*h;b.pitch=clamp(vy*.08,-.4,.3);if(b.y<SEA+.6)b.y=SEA+.6;
      if(b.swoop&&Math.hypot(dx,dz)<3)b.swoop=false;
      /* the wingbeat (flapPose): climbing, flap-gliding and soaring when calm, hanging on big beats over an intruder, braking in to the nest */
      {const hn=b.home!==undefined&&COL.nests[b.home],nd=hn?Math.hypot(hn.x-b.x,hn.z-b.z):99,dPl=Math.hypot(Pl.x-b.x,Pl.z-b.z);
       const mode=nd<4&&b.t<=0&&A<(b.tol??.3)*.6?'land':A>.3&&dPl<7&&!b.swoop?'hover':vy>.6?'climb':b.swoop?'flex':vy<-1.2?'glide':flapGlide('bhgul',b,h)?(A<.2&&b.y>SEA+12?'soar':'glide'):'flap';b.fp=flapPose('bhgul',b,h,mode)}
      /* back to the nest now and then, when the colony is calm */
      if(b.t<=0&&A<(b.tol??.3)*.6&&b.home!==undefined){const n=COL.nests[b.home];if(Math.hypot(n.x-b.x,n.z-b.z)<2&&b.y<n.y+1.2){Object.assign(b,{pose:'stand',x:n.x+.5,z:n.z,y:colRockH(n.x+.5,n.z)+.004,t:20+Math.random()*60});}else{b.tx=n.x;b.tz=n.z;b.ty=n.y+.5;b.tt=1}}
      else if(b.t<=0&&b.home===undefined&&A<.2&&COL.nests.length){b.home=(Math.random()*COL.nests.length)|0;if(COL.nests[b.home].big)b.home=undefined;b.t=0}
      if(cnt.f>=60)continue;const P=b.fp;e.set(b.roll,b.yaw,b.pitch+P.bp);q.setFromEuler(e);m4.compose(v3.set(b.x,b.y+P.y,b.z),q,sc.setScalar(P.s0||1));sc.set(1,1,1);M.ffe.setMatrixAt(cnt.f,m4);if(M.ffl)M.ffl.setMatrixAt(cnt.f,m4);if(M.fba)M.fba.setMatrixAt(cnt.f,m4);
      for(const sd of [-1,1]){const S=COL.shoulder,qh=CLV.qh||(CLV.qh=new THREE.Quaternion());wingQ(P,sd,q,qh);m5.compose(v3.set(S[0],S[1],S[2]*sd),q,sc).premultiply(m4);M['wa'+sd].setMatrixAt(cnt.f,m5);
        const W=COL['wrist'+sd];const m6=(CLV.m6||(CLV.m6=new THREE.Matrix4())).compose(v3.set(W[0],W[1],W[2]),qh,sc).premultiply(m5);M['wh'+sd].setMatrixAt(cnt.f,m6)}
      cnt.f++;continue}
    /* on the rock or the water: alarm sends birds up; calm brings sitters back down */
    if(b.tol===undefined)b.tol=b.pose==='sit'?.4+Math.random()*.65:b.pose==='float'?.2+Math.random()*.5:.08+Math.random()*.55;   /* some sitters (tol>1) never leave the eggs */
    if(b.pose!=='float'&&A>b.tol&&Math.random()<h*(A-b.tol)*3&&cnt.f<58){b.home=b.nest;colFlyer(b,true);continue}
    if(b.pose==='float'&&(Math.random()<h*.01||A>b.tol&&Math.random()<h*(A-b.tol)*2)&&cnt.f<58){colFlyer(b,true);continue}
    if(b.pose==='stand'&&(b.nest===undefined||b.mate)&&Math.random()<h*.012&&cnt.f<50){if(b.nest!==undefined)b.home=b.nest;colFlyer(b,true);continue}
    if(b.t<=0){b.t=8+Math.random()*30;if(b.nest!==undefined&&!b.mate)b.pose=b.pose==='sit'?(Math.random()<.35?'stand':'sit'):'sit';if(b.pose!=='float')b.yaw+=(Math.random()-.5)*2.4}
    /* sleep: a loafer or a partner standing by dozes off now and then, on one leg, head on its back; wakes when disturbed */
    if(b.pose==='stand'&&(b.mate||b.nest===undefined)){if(b.slp>0){b.slp-=h;if(A>.12)b.slp=0}else if(A<.08&&!(b.prs>0)&&!b.wk&&Math.random()<h*.006){b.slp=25+Math.random()*90;b.slLeg=Math.random()<.5?0:1}}else b.slp=0;
    if((b.pose==='stand'||b.pose==='sit')&&!(b.slp>0)){/* alive: now and then a shuffle round to face another way (small for a sitter on eggs) */
      if(b.tyw===undefined){b.tyw=b.yaw;b.yT=Math.random()*6}if((b.yT-=h)<=0){b.yT=(b.pose==='sit'?6:2.5)+Math.random()*(b.pose==='sit'?14:7);b.tyw=b.yaw+(Math.random()-.5)*(b.pose==='sit'?.8:2.2)}
      const dyw=b.tyw-b.yaw;if(Math.abs(dyw)>.01)b.yaw+=clamp(dyw,-1.8*h,1.8*h);
      /* partners and loafers walk about a little, pecking at the rock and among the stones */
      if(b.pose==='stand'&&(b.mate||b.nest===undefined)&&!(b.prs>0)){if(b.wk){const dx=b.wk[0]-b.x,dz=b.wk[1]-b.z,d=Math.hypot(dx,dz);if(d<.04){b.wk=null;b.mv=0;b.peck=1.5+Math.random()*3}else if(!(b.peck>0)){b.tyw=Math.atan2(-dz,dx);const off=Math.abs(((b.tyw-b.yaw+Math.PI*3)%(Math.PI*2))-Math.PI);
          /* it turns on the spot first, then walks along its heading; a forager stops now and then to pick at something */b.mv=off<.6?1:0;if(b.mv){const st=Math.min(d,(b.wm==='seek'?.09:.15)*h);b.x+=Math.cos(b.yaw)*st;b.z-=Math.sin(b.yaw)*st;if(b.wm==='seek'&&Math.random()<h*.35)b.peck=.4+Math.random()*.5}}}
        else if(!(b.peck>0)&&Math.random()<h*.06){const a=Math.random()*6.3,r=.5+Math.random()*1.5,x=b.x+Math.cos(a)*r,z=b.z+Math.sin(a)*r,hh=colRockH(x,z);if(hh>SEA+.3&&!COL.boulders.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+.2)&&!COL.nests.some(n=>Math.hypot(n.x-x,n.z-z)<.35)){b.wk=[x,z];b.wm=Math.random()<.4?'seek':'walk'}}}
      /* the gait: a cycle of two steps (1.7 a second walking, 1.25 in the slow seeking walk; colLegPose plants the feet to match), fading in and out as it starts and stops */
      b.wa=(b.wa||0)+((b.wk&&b.mv&&!(b.peck>0)?1:0)-(b.wa||0))*Math.min(1,h*8);if(b.wa>.02)b.wph=(b.wph||0)+h*6.283*(b.wm==='seek'?1.25:1.7)}
    let y=b.y,ex=0,ez=0;if(b.pose==='float'){swimStep(b,h,{v:.25,home:COLONY.c,r:85,sp:'gull'});y=SEA-COL.flY+rideSwell(b,tt,h);ex=b.rr;ez=b.rp;
      /* bathing now and then: dipping the head and breast and rolling side to side with splashes, then a shake */if(b.bt>0){b.bt-=h;const w=Math.sin(tt*8.5+b.x);y-=.035*Math.abs(w);ex+=.35*w;ez-=.25*Math.max(0,w);if(Math.random()<h*2&&D<120){try{if(!RIP.m.length)ripInit();ripAdd(b.x,b.z,.05,.35,.6,.25)}catch(e){}}if(b.bt<=0){b.shk=.8;b.prT=1;}}else if(A<.2&&Math.random()<h*.004)b.bt=3+Math.random()*4}
    else{/* on the rock: a sitter lies along the slope (and no part of it sinks into a hollow); a stander keeps its legs upright, both feet
        on the rock, the body leaning a little with the slope */const key=b.x*7.1+b.z*3.3+b.yaw+(b.pose==='sit'?.5:0);
      if(b.gk!==key){b.gk=key;const c=Math.cos(b.yaw),sn=Math.sin(b.yaw),own=b.pose==='stand'&&b.nest!==undefined&&!b.mate;
        /* an owner getting up stands at the rim, beside the eggs, not on them */b.px=b.x-(own?c*.2:0);b.pz=b.z+(own?sn*.2:0);
        const sl=colSlope(b.px,b.pz),sf=sl.gx*c-sl.gz*sn,ss=sl.gx*sn+sl.gz*c,g0=colRockH(b.px,b.pz);
        if(g0<-8){b.gy=b.y;b.gp=b.gr=0}else if(b.pose==='sit'){let gy=g0;for(const d of [-.17,0,.17])for(const l of [-.08,.08]){const gh=colRockH(b.px+c*d+sn*l,b.pz-sn*d+c*l);if(gh>-8)gy=Math.max(gy,g0+gh-(g0+.35*(sf*d+ss*l)))}b.gy=gy+.004;b.gp=Math.atan(sf*.35);b.gr=-Math.atan(ss*.35)}
        else{let gy=0,ng=0;for(const L of COL.legG){const gh=colRockH(b.px+c*L.hx+sn*L.hz,b.pz-sn*L.hx+c*L.hz);if(gh>-8){gy+=gh;ng++}}gy=ng?gy/ng:g0;b.gy=gy+.004;b.gp=Math.atan(sf)*.08;b.gr=0;b.g0=g0;
          /* a far bird's flat stick feet: stand on the highest rock under the toes, so no foot sinks */let gf=-1e9;for(const L of COL.legG)for(const d of [-.025,0,.05])for(const l of [-.02,.02]){const gh=colRockH(b.px+c*(L.hx+d)+sn*(L.hz+l),b.pz-sn*(L.hx+d)+c*(L.hz+l));if(gh>-8)gf=Math.max(gf,gh)}b.gyF=(gf>-1e9?gf:g0)+.004}}
      y=b.gy;ex=b.gr;ez=b.gp;if(b.peck>0){b.peck-=h;ez-=.5*Math.max(0,Math.sin(tt*5+b.z*7))}if(b.wa>.01){/* walking: a little crouched (the legs need the slack to reach fore and aft), highest over the standing foot, rolling a little side to side */const sp=Math.sin(b.wph);ex+=.07*b.wa*sp;y+=b.wa*(.003*(Math.abs(sp)-.5)-.06*COL.legG[0].Ls)}}
    /* feather care: now and then a spell of preening (4-12 s), ending in a shake (a quick shiver from tail to head, the feathers fluffed) */
    if(b.prT===undefined)b.prT=5+Math.random()*60;if(b.prs>0){b.prs-=h;if(b.prs<=0)b.shk=.7}else if((b.prT-=h)<=0){b.prT=25+Math.random()*90;if(A<.2){b.prs=4+Math.random()*8;b.prSide=Math.random()<.5?-1:1;const r=Math.random();b.prMode=r<.5?'back':r<.75?'breast':'wing'}}
    let fl=1;if(b.shk>0){b.shk-=h;const a=Math.min(1,b.shk*3);ex+=Math.sin(b.shk*48)*.2*a;fl=1+.06*a}/* no two alike: a little bigger or smaller, slimmer or broader */if(b.sz===undefined){b.sz=.94+Math.random()*.12;b.ft=.96+Math.random()*.1}sc.set(fl*b.sz,fl*(2-fl)*b.sz,fl*b.sz*b.ft);
    e.set(ex,b.yaw+(b.wa>.01?.07*b.wa*Math.sin(b.wph):0),ez);q.setFromEuler(e);
    const nr=BINO.on?(()=>{const vx=b.x-cp.x,vy=(b.y||SEA)-cp.y,vz=b.z-cp.z,L=Math.hypot(vx,vy,vz);return L<300&&(vx*CLV.f.x+vy*CLV.f.y+vz*CLV.f.z)/L>CLV.cl})():Math.hypot(cp.x-b.x,cp.z-b.z)<16,pf=(k,i)=>{if(M[k])M[k].setMatrixAt(i,m4)};
    if(b.pose==='stand'){m4.compose(v3.set(b.px??b.x,y,b.pz??b.z),q,sc);if(nr&&cnt.s<30&&COL.sk&&cnt.k<COL.skN){colLegs(b,m4,cnt.s);cnt.s++;putHead(b,m4);skPut(b,m4,false)}else if(nr&&cnt.s<30&&!COL.sk){pf('sfe',cnt.s);pf('sfl',cnt.s);pf('sba',cnt.s);colLegs(b,m4,cnt.s);cnt.s++;putHead(b,m4)}else if(cnt.sF<420){if(b.gyF!==undefined){m4.elements[13]+=b.gyF-b.gy}pf('sfeF',cnt.sF);pf('sflF',cnt.sF);pf('sbaF',cnt.sF);cnt.sF++}}
    else{m4.compose(v3.set(b.x,y,b.z),q,sc);if(nr&&cnt.t<30&&COL.sk&&cnt.k<COL.skN){cnt.t++;putHead(b,m4);skPut(b,m4,true)}else if(nr&&cnt.t<30&&!COL.sk){pf('tfe',cnt.t);pf('tfl',cnt.t);cnt.t++;putHead(b,m4)}else if(cnt.tF<420){pf('tfeF',cnt.tF);pf('tflF',cnt.tF);pf('tbaF',cnt.tF);cnt.tF++}}sc.set(1,1,1);}
  const set=(k,n)=>{const im=M[k];if(!im)return;im.count=n;im.instanceMatrix.needsUpdate=true;im.visible=n>0};
  try{ternUpdate(h,A,D,tt)}catch(e){if(!TERN.err){TERN.err=1;report&&report('terns: '+e.message)}}
  COL.upFrac=(cnt.f+(TERN.up||0))/Math.max(1,COL.birds.length+TERN.birds.length);set('sfeF',cnt.sF);set('sflF',cnt.sF);set('sbaF',cnt.sF);set('tfeF',cnt.tF);set('tflF',cnt.tF);set('tbaF',cnt.tF);set('sfe',cnt.s);set('sfl',cnt.s);set('sba',cnt.s);for(const L of COL.legG)for(const im of L.ims){im.count=cnt.s;im.instanceMatrix.needsUpdate=true;im.visible=cnt.s>0}set('tfe',cnt.t);set('tfl',cnt.t);set('hfe',cnt.h);set('hba',cnt.h);set('ffe',cnt.f);set('ffl',cnt.f);set('fba',cnt.f);if(COL.sk){const im=COL.skI;for(let i=cnt.k;i<(COL.skK||COL.skN);i++)im.setMatrixAt(i,CLV.z0||(CLV.z0=new THREE.Matrix4().makeScale(0,0,0)));COL.skK=cnt.k;im.visible=cnt.k>0;im.instanceMatrix.needsUpdate=true;im.morphTexture.needsUpdate=true;for(const k of ['sfe','sfl','sba','tfe','tfl','hfe','hba'])set(k,0)}for(const sd of [-1,1]){set('wa'+sd,cnt.f);set('wh'+sd,cnt.f)}
  colSound(h,D);colBino(D)}
/* the colony's noise: black-headed gulls' harsh "kraah" calls from birds all over it, thicker and shriller when someone comes close */
function colSound(dt,D){if(!AC||!SND||!SNDON||!BIRD.list||D>380)return;const sp=BIRD.list.find(s=>s.code==='bhgul');if(!sp)return;const now=AC.currentTime;COL.playing=COL.playing.filter(t=>t>now);
  if((COL.sndT-=dt)>0||COL.playing.length>=4)return;COL.sndT=lerp(1.8,.25,clamp(1-D/300,0,1)*.5+COL.alarm*.5)*(.5+Math.random());
  const L=COL.birds,b=L[(Math.random()*L.length)|0],cl=birdNext(sp),buf=ambBuf('birds/'+cl.file);if(!buf)return;if(s3Play(buf,{pos:[b.x,(b.y||SEA)+.2,b.z],vol:.8,ref:7}))COL.playing.push(now+buf.duration)}
function colBino(D){if(!BINO.on||!BIRD.list)return;const v=new THREE.Vector3(COLONY.c[0],SEA+2,COLONY.c[1]).sub(camera.position),L=v.length(),f=camera.getWorldDirection(new THREE.Vector3());if(L>1500||v.dot(f)/L<Math.cos(camera.fov*Math.PI/360*1.4))return;
  for(const code of ['bhgul','hergul']){const sp=BIRD.list.find(s=>s.code===code);if(sp)binoSaw(sp,null,L,COLONY.c[0],SEA+2,COLONY.c[1])}}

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
function cormMake(){const S=BSPEC.cormor({sepWings:true,lo:.7}),sk=typeof SKB!=='undefined'&&SKB.cormor&&!self.__OLDBIRDS,m=sk?skCorm(S):birdEyesToBill(birdModel(S));
  /* the body pitches about the hip: level when swimming, upright when standing */
  if(!sk){const hip=new THREE.Vector3(S.legs.x,.11,0),piv=new THREE.Group();piv.position.copy(hip);m.g.remove(m.bodyG);piv.add(m.bodyG);m.bodyG.position.sub(hip);m.g.add(piv);m.piv=piv}
  /* open wings at the shoulders, for drying */
  const wings=[];for(const sd of [-1,1]){const w=wingGeo(WINGS.cormor,sd),root=new THREE.Group(),hand=new THREE.Group(),M=birdMats();root.position.set(...(sk?[.34,.2,.06*sd]:[.045,.232,.055*sd]));root.add(new THREE.Mesh(w.arm,M.flight));hand.position.set(...w.wrist);hand.add(new THREE.Mesh(w.hand,M.flight));root.add(hand);root.userData.hand=hand;root.visible=false;m.bodyG.add(root);wings.push(root)}
  m.wings=wings;m.g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  /* a small fish (a herring or a perch) held crosswise in the bill after some dives */
  const fg=new THREE.SphereGeometry(1,8,6);fg.scale(.075,.016,.01);const fish=new THREE.Mesh(fg,new THREE.MeshStandardMaterial({color:0x9aa6ad,roughness:.3,metalness:.4}));if(sk)fish.position.set(.13,.066,0);else fish.position.set(.33-S.neck[0],.385-S.neck[1],0);fish.rotation.y=Math.PI/2;fish.visible=false;m.headG.add(fish);m.fish=fish;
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
      swimStep(c,dt,{v:.4,rest:.3,drift:.7,sp:'corm'});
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
      const v=L<6?Math.max(3,L*1.6):14*flySpd(c);c.x+=Math.cos(c.yaw)*v*dt;c.z-=Math.sin(c.yaw)*v*dt;const ty=L<14?c.fy+.25*L/14:Math.max(SEA+1.5,c.fy+1.5);c.y+=(ty-c.y)*Math.min(1,dt*1.5);
      if(L<.5){if(c.land){c.st='perch';c.x=c.fx;c.z=c.fz;c.y=c.fy;c.t=60+Math.random()*120;c.dry=Math.random()<.8?30+Math.random()*90:0;c.wv=0}else{c.st='swim';c.y=SEA;c.t=5+Math.random()*10;try{if(!RIP.m.length)ripInit();ripAdd(c.x,c.z,.2,1,1.5,.4,true)}catch(e){}}}break}
    case'perch':{/* upright on the rock; most often with the wings held out to dry for a minute or two, now and then waving them; then
       preening, dozing, and away again to the water */if(c.dry>0)c.dry-=dt;if(c.t<=0){c.st='fly';c.land=false;const p=cormWater(c.x,c.z,c.roam?160:120);c.fx=p[0];c.fz=p[1];c.fy=SEA;c.perch=null;c.y=c.fy+.6}break}}
    /* drawing */
    const flying=c.st==='fly'||c.st==='takeoff';m.g.visible=vis&&!flying&&c.st!=='under';F.g.visible=vis&&flying;if(!vis)continue;
    const near=d<35;if(c.sh!==near){c.sh=near;m.g.traverse(o=>{if(o.isMesh)o.castShadow=near});F.g.traverse(o=>{if(o.isMesh)o.castShadow=near})}
    if(flying){const g=F.g;g.rotation.order='YXZ';const y=c.st==='takeoff'?SEA-.12+(2.2-c.t)*.15:c.y;/* the wingbeat (flapPose): fast steady beats with hardly a pause, a running take-off on big strokes, a short glide in to the water
         or to the rock and a braking flare onto it */
      const Lc=Math.hypot(c.fx-c.x,c.fz-c.z),md=c.st==='takeoff'?'take':c.land?(Lc<3?'land':Lc<9?'glide':'flap'):Lc<7?'glide':'flap',P=flapPose('cormor',c,dt,md);
      g.position.set(c.x,y+P.y,c.z);g.rotation.set(c.roll||0,c.yaw,(c.st==='takeoff'?.18:0)+P.bp*.6);wingSet(F.wings,P);continue}
    const g=m.g;g.rotation.order='YXZ';let pitch=0,head=.28,y=c.y,wingsOut=false;
    if(c.st==='swim'||c.st==='surface'){if(c.wl===undefined)c.wl=m.wl??floatY(m,.6);y=SEA-c.wl+rideSwell(c,tt,dt,.7);if(c.st==='surface')y-=c.t*.5;pitch=-.04+c.rp;head=.3;g.rotation.set(c.rr,c.yaw,0);for(const l of m.legs)l.visible=false}
    else if(c.st==='dive'){const u=1-c.t/.75;y=SEA-(c.wl||.2)+Math.sin(u*Math.PI)*.16-u*u*.6;pitch=-1.4*u;head=.3-u*.6;g.rotation.set(0,c.yaw,0);for(const l of m.legs)l.visible=false}
    else{/* standing */for(const l of m.legs)l.visible=true;pitch=.72;head=-.72+.12+Math.sin(tt*.4+c.x)*.06;g.rotation.set(0,c.yaw,0);wingsOut=c.dry>0;
      if(!wingsOut&&(Math.sin(tt*.21+c.z*3)>.8)){/* preening: head round to the back and the wing */head=-1.6;m.headG.rotation.y=1.6*Math.sin(tt*.9)}else m.headG.rotation.y=Math.sin(tt*.35+c.x)*.5}
    g.position.set(c.x,y,c.z);m.piv.rotation.z=pitch;m.headG.rotation.z=head;
    /* the tail: on the water it lies flat behind; standing it is propped on the rock */m.tailG.rotation.z=2.5+(c.st==='perch'?-.36:0);
    if(m.wingsG)m.wingsG.visible=!wingsOut;m.wings.forEach((w,i)=>{w.visible=wingsOut;if(!wingsOut)return;const sd=i?1:-1,wave=Math.max(0,Math.sin(tt*.25+c.z))>.85?Math.sin(tt*5)*.35:0;w.rotation.set(-sd*(.2+wave),sd*.15,0);w.userData.hand.rotation.set(sd*(.95-wave*.5),-sd*.2,0)})}}
if(/test/.test(location.hash))window.__SB={COL,CORM,TERN,get SHORE(){return SHORE},city(code,x,y,z,yaw){const m=BTYPES[code].make();m.g.position.set(x,y,z);m.g.rotation.y=yaw||0;m.g.userData.noGround=true;scene.add(m.g);return m},get WATER(){return WATER},get EIDER(){return EIDER},tris(){const R={};const add=(k,o)=>{const g=o.geometry,n=(g.index?g.index.count:g.attributes.position.count)/3;R[k]=(R[k]||0)+Math.round(n*(o.isInstancedMesh?o.count:1))+'/'+Math.round(n)};for(const k in COL.mesh)if(COL.mesh[k])add('c.'+k,COL.mesh[k]);(COL.nestKinds||[]).forEach((m,i)=>add('nest'+i,m));for(const k in TERN.mesh){const v=TERN.mesh[k];if(Array.isArray(v))v.forEach((m,i)=>add('t.'+k+i,m));else if(v)add('t.'+k,v)}return R},get STONES(){return STONES},feet(){const R={};for(const k of Object.keys(BSPEC)){try{const m=birdModel(BSPEC[k]({}));const root=m.g||m.group||m;root.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(root);let leg=1e9;root.traverse(o=>{if(o.isMesh&&(o.material===BMAT.m.leg||o.material===BMAT.m.web||o.material===BMAT.m.claw)){const b=new THREE.Box3().setFromObject(o);leg=Math.min(leg,b.min.y)}});R[k]=[+bb.min.y.toFixed(4),+leg.toFixed(4),+bb.max.y.toFixed(3)]}catch(e){R[k]='E '+e.message}}return R}};

/* ================= isokoskelo and tukkasotka: the ducks off the islet =================
   Isokoskelo, goosander (Mergus merganser): 58-66 cm, a long slender sawbill, red with a hooked black nail. Drake: dark bottle-green head,
   black back, white body flushed salmon-pink, grey rump and tail. Duck: chestnut-brown head with a shaggy crest, a sharp line to the white
   chin and the grey body, white belly. They fish by "snorkelling" (head under, looking) and then dive smoothly, 20-40 s under.
   Tukkasotka, tufted duck (Aythya fuligula): 40-47 cm, a broad blue-grey bill with a black nail, golden-yellow eye. Drake: black, glossed
   purple on the head, a long drooping tuft, pure white flanks. Duck: dark brown, paler flanks, a short tuft. Dives with a little jump,
   10-25 s under; spends long spells resting, head turned back onto the mantle, bill tucked in. Both are here every game, in pairs. */
BSPEC.duck=(o={})=>{const k=o.k||1,K=a=>a.map(v=>v*k),sm=(e0,e1,x)=>{const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0)));return t*t*(3-2*t)},mixc=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];
  /* o.headS: the head larger about the top of the neck; o.len: the body shorter behind the breast; o.deep [side,top,bottom]: a higher back
     (the wings ride up with it). After photos of swimming birds: diving ducks and eiders are compact and high-backed with big heads. */
  const hs=o.headS||1,hb=o.headBack||0,HX=x=>.165+(x-.165)*hs-hb,hu=o.headUp||0,HY=y=>.2+(y-.2)*hs+hu,ln=o.len||1,LX=x=>x<.1?.1+(x-.1)*ln:x,dz=o.deep?(o.deep[1]-1)*.062*.8:0;
  const body=[[-.215,.118,.010,.010,.010],[-.195,.121,.034,.028,.026],[-.16,.124,.058,.048,.052],[-.11,.126,.072,.058,.066],[-.05,.128,.078,.062,.072],[.01,.130,.077,.060,.070],[.06,.134,.068,.054,.062],[.10,.142,.054,.046,.050],[.13,.158,.040,.036,.038],[.15,.178,.031,.029,.030],[.160,.195,.0265,.026,.0255],[.1665,.2065,.021,.0215,.019]].slice(0,o.neckTop?-(o.neckN||4):99).concat(o.neckTop||[]).map((r,i,a)=>[LX(r[0])-(o.neckTop?0:hb)*Math.min(1,Math.max(0,(i-7)/(a.length-9)))-(o.neckBack||0)*Math.max(0,1-(a.length-1-i)/3.4),r[1],r[2],r[3],r[4]]).map(K);   /* the neck's end ring tucks inside the head: no collar edge under it */
  const head=(o.head||[[.158,.198,.021,.021,.021],[.170,.214,.026,.027,.025],[.188,.226,.028,.029,.026],[.208,.229,.026,.025,.023],[.224,.225,.019,.017,.016],[.234,.220,.012,.011,.010]]).map(r=>[HX(r[0])*k,HY(r[1])*k,r[2]*k*hs*(o.headW||1),r[3]*k*hs*(o.headH||1),r[4]*k*hs]);
  const C=o.col,X0=HX(o.billX0||.235)*k,Y0=HY(o.gapeY||.218)*k;
  return birdCarriage({k,lo:o.lo||1,hlo:o.hlo,muzzle:o.muzzle,noFill:o.noFill,relax:o.relax===false||(o.lo||1)<.5?null:{i0:o.neckTop?7-(o.neckN||4)+4:7,dx:-(o.relaxX||.034)*k,dy:-((o.relaxY||.012)+hu*.9)*k,fat:o.relaxFat||.28},tuck:o.tuck,noWings:!!o.noWings,neck:K([.165-hb,.2+hu]),ex:2.1,hex:2.2,uvK:24/k,body,head,
   bodyCol:(t,ca,sa,x,y,z)=>C.body(t,ca,sa,x/k,y/k,z/k,sm,mixc),headCol:(t,ca,sa,x,y,z)=>C.head(t,ca,sa,.165+(x/k+hb-.165)/hs,.2+(y/k-hu-.2)/hs,z/k/hs,sm,mixc),
   bill:{x0:X0,len:o.billL*k,rictus:X0-.008*k,pu:.5,pl:.6,gape:t=>Y0-((o.gapeDrop||.002)*t+.002*sm(.85,1,t)*(o.hook?2:0))*k,
     hu:t=>(o.billH*(1-(o.billTaperH||.35)*t)+(o.hook?.0022*Math.exp(-(((t-.95)/.04)**2)):0))*k*(t<.9?1:Math.sqrt(Math.max(0,1-((t-.9)/.1)**2)))+.0003,
     hl:t=>o.billH*(o.billLow||.75)*(1-.45*t)*k*(t<.92?1:Math.max(0,1-(t-.92)/.08))+.0003,
     wu:t=>(o.billW*(1-o.billTaper*t)+.0008)*k*(t<.84?1:.35+.65*Math.sqrt(Math.max(0,1-((t-.84)/.16)**2))),wl:t=>(o.billW*.95*(1-o.billTaper*t)+.0007)*k*(t<.84?1:.35+.65*Math.sqrt(Math.max(0,1-((t-.84)/.16)**2))),   /* a duck's bill ends rounded, not square */col:(t,up,sa)=>t>.9&&!C.nail?[.03,.03,.03]:C.bill(t,up,sa)},
   eye:{x:HX(o.eye?o.eye[0]:.207)*k,y:HY(o.eye?o.eye[1]:.234)*k,r:.0042*k*hs,iris:o.iris||0x2a1408},
   wing:{pnu:o.pnu,pnv:o.pnv,noCov:o.noCov,top:[[.07,.17],[.04,.178],[-.02,.181],[-.08,.18],[-.13,.175],[-.17,.166],[-.2,.156],[-.225,.148]].map(q=>[LX(q[0]),q[1]+dz]).map(K),bot:[[.075,.14],[.06,.125],[.02,.112],[-.04,.108],[-.1,.112],[-.15,.122],[-.19,.134],[-.222,.142]].map(q=>[LX(q[0]),q[1]+dz*.5]).map(K),
     gap:.004*k,bulge:.006*k,panel:.6,p0:.42,stag:.05,np:6,fw:.009*k,cross:.58,col:(u,v,i,f)=>C.wing(u,v,i,f),covCol:(u,v)=>C.cov(u,v),scapCol:(u,v)=>(C.scap||C.cov)(u,v)},
   tail:{at:K([LX(-.205),.122]),rest:1.62,n:16,len:.085*k,w:.018*k,round:.3,spread:.02*k,stack:.0015*k,keel:.05,col:()=>C.tail},
   under:{col:C.under,s:K([.03,.015,.02]),p:K([LX(-.2),.11,0]),r:.1},
   legs:{x:LX(-.07)*k,z:.035*k,tars:.038*k,r0:.0045*k,r1:.0055*k,col:C.leg,tr:.003*k,claw:.006*k,clawCol:[.05,.05,.05],toes:[[.45,.055*k],[.05,.065*k],[.4,.05*k],[0,.015*k]],web:C.leg.map(v=>v*.85),
     thigh:{r0:.009*k,r1:.008*k,h:.02*k,col:C.under,tilt:.1}}},{deep:o.deep})};
const DCOL={
  gooM:{bill:()=>[.55,.04,.03],leg:[.75,.22,.06],tail:[.30,.32,.35],under:[.84,.82,.80],
    head:(t,ca,sa,x,y,z)=>[.010,.032,.022],
    body:(t,ca,sa,x,y,z,sm,mixc)=>{const W=[.86,.79,.72],B=[.012,.012,.014],G=[.32,.34,.37];let c=W;if(t>.88)c=mixc(W,[.010,.032,.022],sm(.9,.96,t));if(ca>.45&&t>.22&&t<.86)c=mixc(c,B,sm(.45,.6,ca));if(t<.2&&ca>-.2)c=mixc(c,G,sm(.2,.1,t));return c},
    wing:(u,v,i,f)=>i<0?(v>.78?[.012,.012,.014]:[.86,.86,.84]):[.015,.015,.017],cov:()=>[.86,.86,.84],scap:()=>[.012,.012,.014]},
  gooF:{bill:()=>[.55,.06,.04],leg:[.72,.28,.1],tail:[.16,.17,.19],under:[.82,.82,.80],
    head:(t,ca,sa,x,y,z,sm,mixc)=>{const Br=[.17,.035,.012];return y<.214&&x>.2&&ca<-.3?[.85,.84,.82]:Br},
    body:(t,ca,sa,x,y,z,sm,mixc)=>{const Gr=[.19,.2,.22],Wh=[.84,.84,.82],Br=[.17,.035,.012];let c=ca<-.35?mixc(Gr,Wh,sm(-.35,-.6,ca)):Gr;if(t>.9)c=mixc(c,ca<-.2?Wh:Br,sm(.9,.95,t));return c},
    wing:(u,v,i,f)=>i<0?(v>.6&&v<.8?[.85,.85,.83]:[.19,.2,.22]):[.08,.08,.09],cov:()=>[.2,.21,.23],scap:()=>[.19,.2,.22]},
  tufM:{bill:()=>[.40,.45,.54],leg:[.35,.37,.42],tail:[.015,.015,.017],under:[.75,.75,.74],
    head:()=>[.022,.010,.028],
    body:(t,ca,sa,x,y,z,sm,mixc)=>{const B=[.012,.011,.013],W=[.90,.90,.90];let c=B;if(Math.abs(sa)>.35&&ca<.4&&ca>-.85&&t>.18&&t<.82)c=mixc(B,W,sm(.35,.5,Math.abs(sa))*sm(.4,.25,ca)*sm(.18,.26,t)*sm(.82,.74,t));return c},
    wing:(u,v,i,f)=>i<0&&v>.3&&u>.08?[.90,.90,.90]:[.02,.02,.022],cov:()=>[.015,.015,.017],scap:()=>[.015,.015,.017]},   /* the white flank feathers cover the lower folded wing */
  tufF:{bill:()=>[.36,.40,.46],leg:[.35,.37,.42],tail:[.08,.06,.045],under:[.45,.38,.30],
    head:()=>[.075,.05,.032],
    body:(t,ca,sa,x,y,z,sm,mixc)=>{const D=[.085,.058,.038],P=[.20,.145,.095];return ca<.4&&Math.abs(sa)>.3&&t>.15&&t<.85?mixc(D,P,sm(.4,.2,ca)*.8):D},
    wing:(u,v,i,f)=>i<0?[.09,.065,.045]:[.06,.045,.03],cov:()=>[.09,.065,.045],scap:()=>[.085,.058,.038]}};
const DUCKS={list:[],built:false};
/* carriage of a swimming duck (Jouko 2026-12-20, and the photo sets): paddling with intent the neck is up and forward; loafing or pottering
   the head sinks back onto the shoulders. Blend by speed; quick to come alert, slow to settle; each bird settles a little differently. */
function duckRelax(d,dt,vc,alert){const f=d.m.setRelax;if(!f)return;const S=d.swm,v=S?S.v:0;if(d.rb===undefined){d.rb=Math.random();d.rx=.5}
  let rt=d.st==='rest'?1:d.st==='swim'?1-CSM(.3,.7,v/(vc*d.vk||vc)):0;if(alert)rt=0;rt*=.7+.3*d.rb;d.rx+=(rt-d.rx)*Math.min(1,dt*(rt<d.rx?2.2:.6));f(d.rx)}
function duckMake(kind){{const sk={gooM:['goosan','M'],gooF:['goosan','F'],tufM:['tufduc','M'],tufF:['tufduc','F']}[kind];if(sk&&!self.__OLDBIRDS){/* one-skin birds (blk_OS.js) */const m=skModel(SKB[sk[0]],sk[1]);scene.add(m.g);m.g.userData.eider=m;if(self.__EIDPOSE)m.pose(self.__EIDPOSE);
    return{wl:0,m,S:{k:1},kind,goo:kind.startsWith('goo'),sk:true,x:0,z:0,yaw:Math.random()*6.3,st:'swim',t:5+Math.random()*30,y:SEA}}}
  const goo=kind.startsWith('goo'),S=BSPEC.duck(goo?{k:1,col:DCOL[kind],headBack:.036,headUp:-.008,headS:1.08,deep:[1,1.2,1],billL:.058,billH:.0058,billW:.0062,billTaper:.55,hook:true,lo:.6}:{k:.76,col:DCOL[kind],headBack:.032,headS:1.25,len:.82,deep:[1.05,1.45,1],billL:.044,billH:.0105,billTaperH:.62,billW:.0105,billTaper:.15,headH:1.08,iris:0xe8c020,lo:.6}),m=birdEyesToBill(birdModel(S));
  /* the crest or tuft: a few feathers off the back of the head */
  const tuft=kind==='tufM'?.06:kind==='tufF'?.025:kind==='gooF'?.04:0;if(tuft){const col=kind==='gooF'?0x3a1406:kind==='tufM'?0x0a060c:0x1a120a,mat=new THREE.MeshStandardMaterial({color:col,roughness:.8}),g0=new THREE.Group(),gs=[],hs=goo?1.08:1.25;
    for(let i=0;i<(kind==='gooF'?7:4);i++){const h=tuft*S.k*(.7+Math.random()*.4),g=new THREE.ConeGeometry(.006*S.k,h,4);g.translate(0,h*.42,0);g.rotateZ(Math.PI/2+(kind==='tufM'?.4:.1)+(Math.random()-.5)*.3);   /* rooted on the hind crown, the tip back (tufted drake: drooping) */g.rotateY((Math.random()-.5)*.4);g.translate((.165-(goo?.036:.032)-.007*hs)*S.k,(.2+.037*hs)*S.k-(i%2)*.004,(i-(kind==='gooF'?3:1.5))*.004);gs.push(g)}
    g0.add(new THREE.Mesh(mergeGs(gs),mat));g0.position.sub(m.headG.position);m.headG.add(g0)}   /* one mesh: one draw call */
  for(const l of m.legs)l.visible=false;m.g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(m.g);const wl0=floatY(m,goo?.36:.3);if(m.setRelax&&self.__RELAX)m.setRelax(self.__RELAX);return{wl:wl0,m,S,kind,goo,x:0,z:0,yaw:Math.random()*6.3,st:'swim',t:5+Math.random()*30,y:SEA}}
function ducksBuild(){DUCKS.built=true;try{const c=COLONY.c,spot=(r0,r1)=>{for(let n=0;n<200;n++){const a=Math.random()*6.3,r=r0+Math.random()*(r1-r0),x=c[0]+Math.cos(a)*r,z=c[1]+Math.sin(a)*r*1.2;if(isWater(x,z)&&colIslF(x,z)<-.6&&seabed(x,z).y<SEA-1)return[x,z]}return[c[0]-40,c[1]]};
    const pair=(f,m,r0,r1,extra)=>{const p=spot(r0,r1),F=duckMake(f),M=duckMake(m);F.x=p[0];F.z=p[1];M.x=p[0]+1.5;M.z=p[1]+.8;M.lead=F;F.home=p;DUCKS.list.push(F,M);if(extra){const E=duckMake(extra);E.x=p[0]-2;E.z=p[1]+2;E.lead=F;DUCKS.list.push(E)}};
    pair('gooF','gooM',25,110,Math.random()<.3?'gooF':null);pair('tufF','tufM',20,90,Math.random()<.35?'tufM':null);if(Math.random()<.5)pair('tufF','tufM',30,140,null)}catch(e){console.warn('ducks',e);report&&report('ducks: '+e.message)}}
function ducksUpdate(dt){if(!DUCKS.built){if(!TER||!WMASK)return;if(Math.hypot(camera.position.x-COLONY.c[0],camera.position.z-COLONY.c[1])<1500)ducksBuild();return}
  const tt=performance.now()/1000,cp=camera.position;for(const d of DUCKS.list){const g=d.m.g,dist=Math.hypot(cp.x-d.x,cp.z-d.z);g.visible=d.st!=='under'&&dist<(BINO.on?1500:500);d.t-=dt;
    /* disturbance: someone swimming close, or coming fast at them along the shore: swim off; very close, dive (they rarely fly here) */
    const dP=Math.hypot(Pl.x-d.x,Pl.z-d.z),inW=isWater(Pl.x,Pl.z),threat=dP<(inW?28:12)&&(inW||Math.abs(Pl.v||0)>2.5);
    if(threat&&d.st!=='under'&&d.st!=='dive'){if(dP<(d.goo?7:9)){d.st='dive';d.t=.6;d.flee=1}else{d.swm=d.swm||{v:0,tv:0,ty:d.yaw,tt:0};d.swm.ty=Math.atan2(-(d.z-Pl.z),d.x-Pl.x);d.swm.tv=.7;d.swm.tt=2;d.st='swim'}}
    let pitch=0,dy=0,headY=0,headP=0;
    switch(d.st){
      case'swim':{const L=d.lead;swimStep(d,dt,L?{v:.4,home:[L.x,L.z],r:2.5,rest:.3,drift:1,sp:d.goo?'goo':'duck'}:{v:d.goo?.38:.3,home:d.home,r:70,rest:d.goo?.4:.6,sp:d.goo?'goo':'duck'});
        headY=Math.sin(tt*.4+d.x)*.4;if(d.t<=0){const r=Math.random();if(d.goo){d.st=r<.6?'snork':'dive';d.t=r<.6?2+Math.random()*5:.6}else{d.st=r<.45?'rest':'dive';d.t=r<.45?30+Math.random()*90:.6}}break}
      case'snork':{/* goosander: head under, peering for fish, paddling slowly */swimStep(d,dt,{v:.25,home:d.home||[d.lead.x,d.lead.z],r:d.lead?3:70,rest:0,sp:'goo'});pitch=-.18;dy=-.025;headP=-1.1;if(d.t<=0){d.st=Math.random()<.6?'dive':'swim';d.t=Math.random()<.6?.6:10+Math.random()*30}break}
      case'rest':{/* tufted duck asleep: head round on the back, bill tucked in; drifting, a paddle now and then to hold station */swimStep(d,dt,{v:.12,home:d.home||[d.lead.x,d.lead.z],r:d.lead?3:60,rest:.9,drift:.8,sp:d.goo?'goo':'duck'});headY=2.7;headP=-.35;if(d.t<=0){d.st='swim';d.t=10+Math.random()*40}break}
      case'dive':{const u=1-d.t/.6;if(d.goo){pitch=-1.2*u;dy=-.18*u*u}else{pitch=-1.3*u;dy=.07*Math.sin(Math.min(1,u*1.6)*Math.PI)-.25*u*u}d.x+=Math.cos(d.yaw)*dt*.8;d.z-=Math.sin(d.yaw)*dt*.8;
        if(u>.5&&!d.spl){d.spl=1;try{if(!RIP.m.length)ripInit();ripAdd(d.x,d.z,.08,.5,.8,.3)}catch(e){}}if(d.t<=0){d.st='under';d.spl=0;d.t=d.flee?8+Math.random()*8:d.goo?18+Math.random()*24:10+Math.random()*15;d.flee=0}break}
      case'under':{/* swimming on under water */const v=d.goo?1.2:.8;let nx=d.x+Math.cos(d.yaw)*dt*v,nz=d.z-Math.sin(d.yaw)*dt*v;if(!isWater(nx,nz)||colIslF(nx,nz)>-.5||seabed(nx,nz).y>SEA-.6){d.yaw+=Math.PI*.7;nx=d.x;nz=d.z}d.x=nx;d.z=nz;d.yaw+=Math.sin(tt*.6+d.z)*dt*.5;
        if(d.t<=0){d.st='surf';d.t=.5;try{if(!RIP.m.length)ripInit();ripAdd(d.x,d.z,.06,.4,.7,.25)}catch(e){}}break}
      case'surf':{/* bobbing up, buoyant, a shake of water off the head */dy=-.1*d.t/.5;headP=.2*Math.sin(tt*25)*(d.t/.5);if(d.t<=0){d.st='swim';d.t=d.goo?4+Math.random()*12:8+Math.random()*30}break}}
    const sw=d.st==='under'?0:rideSwell(d,tt,dt,.9);g.rotation.order='YXZ';g.position.set(d.x,SEA-d.wl+sw+dy,d.z);g.rotation.set(d.rr||0,d.yaw,(d.rp||0)+pitch);
    if(d.sk)skLife(d,dt,threat);else duckRelax(d,dt,d.goo?.38:.3,threat);const hg=d.m.headG;hg.rotation.y+=(headY-hg.rotation.y)*Math.min(1,dt*3);hg.rotation.z+=(headP-hg.rotation.z)*Math.min(1,dt*4)}}
if(/test/.test(location.hash))window.__DK=DUCKS;

/* ================= shore birds: meriharakka, rantasipi, punajalkaviklo, kivitasku =================
   Summer birds of the rocky shores (April/May to August). Meriharakka, oystercatcher (Haematopus ostralegus): 40-45 cm, pied black and
   white, a long straight orange-red bill, red eye with an orange ring, stout pink legs; in pairs, piping loudly, walks deliberately probing
   and hammering at the shore; flies low and fast on shallow beats; nests on bare islets. Rantasipi, common sandpiper (Actitis hypoleucos):
   20 cm, olive-brown above, white below with a white hook up in front of the wing, short legs; bobs its rear end all the time, runs and
   stops at the water's edge, flies low over the water on stiff flickering beats with glides on down-bowed wings. Punajalkaviklo, redshank
   (Tringa totanus): 28 cm, grey-brown streaked, orange-red legs and bill base; nervous, bobs, the first to give the alarm; wades and probes,
   perches on rocks. Kivitasku, wheatear (Oenanthe oenanthe): 15 cm; the male blue-grey above with a black mask and white brow, black wings,
   buff breast, a white rump and tail with a black T; stands upright on a rock top, bobs and fans the tail, flies low and short flashing the
   rump, flutters up after insects. */
BSPEC.wader=(o={})=>{const k=o.k||1,K=a=>a.map(v=>v*k),sm=(e0,e1,x)=>{const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0)));return t*t*(3-2*t)},mixc=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];
  const ls=o.legS||1,dy=(ls-1)*.048,Y=a=>a.map(r=>{const q=r.slice();q[1]+=dy;return q});
  const body=Y([[-.085,.103,.006,.006,.006],[-.075,.104,.016,.013,.013],[-.055,.106,.027,.022,.025],[-.03,.108,.033,.027,.031],[-.005,.111,.034,.028,.033],[.02,.116,.031,.026,.030],[.038,.124,.025,.022,.024],...(o.thickNeck?[[.05,.135,.0215,.0215,.0205],[.057,.146,.0178,.019,.0165],[.0625,.1535,.015,.0168,.0118]]:[[.05,.135,.019,.018,.018],[.057,.147,.015,.015,.015]])]).map(r=>[r[0]*k,r[1]*k,r[2]*k*(o.fat||1),r[3]*k*(o.fat||1),r[4]*k*(o.fat||1)]);
  const head=Y([...(o.thickNeck?[[.054,.146,.0135,.0135,.0135],[.060,.155,.0158,.0155,.0158]]:[[.054,.146,.012,.012,.012],[.060,.155,.015,.015,.015]]),[.068,.161,.016,.016,.015],[.078,.162,.0145,.014,.013],[.086,.160,.011,.0105,.0095],[.091,.1585,.007,.0068,.006]]).map(K);
  const C=o.col,bl=o.billL,bh=o.billH||.0024,bw=o.billW||.0022;
  const R={k,lo:o.lo||1,noWings:!!o.noWings,sepWings:true,neck:K([.058,.148+dy]),ex:2.1,hex:2.2,uvK:60/k,body,head,
   bodyCol:(t,ca,sa,x,y,z)=>C.body(t,ca,sa,sm,mixc),headCol:(t,ca,sa,x,y,z)=>C.head(t,ca,sa,x/k,y/k-dy,sm,mixc),
   bill:{x0:.0915*k,len:bl*k,rictus:.0895*k,pu:.5,pl:.6,gape:t=>(.1578+dy-.0006*t)*k,hu:t=>(bh*(1-.55*t)+.0003)*k,hl:t=>(bh*.8*(1-.6*t)+.0003)*k,wu:t=>(bw*(1-.55*t)+.0003)*k,wl:t=>(bw*.95*(1-.55*t)+.0003)*k,col:(t,up)=>C.bill(t,up)},
   eye:{x:.0805*k,y:(.1648+dy)*k,r:(o.eyeR||.0032)*k,iris:o.iris||0x1a1008,ring:o.ring,ringW:o.ring?.0006*k:0,ringFit:true},
   wing:{top:Y([[.04,.13],[.025,.128],[0,.124],[-.025,.119],[-.05,.113],[-.07,.107],[-.092,.102]]).map(K),bot:Y([[.045,.115],[.035,.104],[.012,.094],[-.015,.089],[-.04,.089],[-.065,.093],[-.09,.098]]).map(K),
     gap:.0015*k,bulge:.002*k,panel:.62,p0:.42,stag:.045,np:6,pw:.08,cross:.6,col:(u,v,i,f)=>C.wing(u,v,i,f,mixc),covCol:(u,v)=>C.cov(u,v),scapCol:(u,v)=>C.cov(u,v)},
   tail:{at:Y([[-.08,.104]])[0].map(v=>v*k),rest:1.9,n:12,len:(o.tailL||.055)*k,w:.012*k,round:.02,spread:.006*k,stack:.0012*k,col:(i,t,s)=>C.tail(i,t,s)},
   under:{col:C.under,s:K([.012,.006,.009]),p:Y([[-.082,.098,0]])[0].map(v=>v*k),r:.3},
   legs:{x:0,z:.009*k,tars:.048*k*ls,r0:.0016*k*(o.legT||1),r1:.0019*k*(o.legT||1),col:C.leg,tr:.0011*k*(o.legT||1),claw:.003*k,clawCol:[.05,.05,.05],toes:[[.45,.028*k],[0,.032*k],[.45,.026*k],[0,.006*k]],
     thigh:{r0:.005*k,r1:.0022*k,h:.026*k*ls,col:C.thigh||C.leg,tilt:.1}}};
  return o.set?birdHeadSet(R,o.set):R};   /* o.set: the head on the shoulders, as standing waders carry it */
/* soft pattern edges on heads: hard thresholds per vertex saw-tooth along the mesh. CSM = smoothstep (edges may run downwards),
   CBX = a soft band a..b, CMX = mix */
const CSM=(e0,e1,x)=>{const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0)));return t*t*(3-2*t)},CBX=(v,a,b,e)=>CSM(a-e,a+e,v)*CSM(b+e,b-e,v),CMX=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];
const WCOL={
  oyst:{bill:()=>[.80,.13,.02],leg:[.78,.45,.42],thigh:[.02,.02,.022],under:[.9,.9,.9],
    head:()=>[.015,.015,.017],body:(t,ca,sa,sm,mixc)=>{const B=[.015,.015,.017],W=[.88,.88,.87];return ca<-.05&&t<.72?mixc(B,W,sm(-.05,-.25,ca)):B},
    wing:(u,v,i,f)=>i<0?[.015,.015,.017]:[.02,.02,.022],cov:()=>[.015,.015,.017],tail:(i,t)=>t<.6?[.88,.88,.87]:[.015,.015,.017]},
  sand:{bill:(t)=>t<.3?[.25,.24,.18]:[.05,.045,.04],leg:[.32,.33,.22],under:[.85,.85,.84],
    head:(t,ca,sa,x,y)=>{let c=CMX([.12,.095,.06],[.7,.68,.62],CSM(.0044,.0012,Math.abs(y-.1655))*CSM(.7,.45,ca));return CMX(c,[.85,.85,.84],CSM(-.17,-.33,ca))},
    body:(t,ca,sa,sm,mixc)=>{const Br=[.12,.095,.06],W=[.85,.85,.84];let c=ca>.15?Br:W;if(t>.62&&ca>-.25&&Math.abs(sa)>.45)c=mixc(W,[.2,.16,.11],sm(.62,.7,t));return c},
    wing:(u,v,i,f)=>i<0?[.12,.095,.06]:[.07,.055,.04],cov:(u,v)=>Math.sin(u*80)*Math.sin(v*30)>.6?[.06,.045,.03]:[.12,.095,.06],tail:(i,t)=>i<2||i>9?[.7,.68,.64]:[.11,.085,.055]},
  redsh:{bill:(t)=>t<.45?[.62,.08,.03]:[.04,.035,.03],leg:[.82,.18,.05],under:[.8,.8,.78],
    head:(t,ca,sa,x,y)=>{const s=Math.sin(x*900)*Math.sin(y*700)>.5?.08:0;return ca<-.2?[.6-s,.58-s,.55-s]:[.2-s,.17-s,.13-s]},
    body:(t,ca,sa,sm,mixc)=>{const s=Math.pow(Math.abs(Math.sin(t*90+ca*20)),8)*.12;return ca>.1?[.2-s,.17-s,.13-s]:mixc([.62,.6,.56],[.2,.17,.13],sm(-.4,.1,ca)*(t>.55?.8:.2)).map(v=>v-s)},
    wing:(u,v,i,f)=>i<0?[.2,.17,.13]:[.05,.045,.04],cov:()=>[.2,.17,.13],tail:(i,t)=>Math.sin(t*25)>.3?[.08,.07,.06]:[.75,.75,.72]},
  /* tylli, ringed plover (Charadrius hiaticula): 18-20 cm, plump, sandy brown above, white below, a black breast band and a white collar,
     black mask and forehead band over a white forehead, a short orange bill tipped black, orange legs */
  rinplo:{bill:(t)=>t<.55?[.85,.42,.06]:[.02,.02,.02],leg:[.80,.33,.05],under:[.88,.88,.86],
    head:(t,ca,sa,x,y)=>{const B=[.015,.015,.017],W=[.88,.88,.86],Br=[.24,.19,.13],side=CSM(.2,.42,Math.abs(sa)),e=.0018;let c=Br;
      c=CMX(c,W,CSM(.0632,.0608,x)*CSM(.1582,.1558,y));                 /* white collar at the rear */
      c=CMX(c,W,side*CBX(x,.063,.079,e)*CBX(y,.1698,.1752,e));       /* a white stripe behind the eye */
      c=CMX(c,B,CSM(.0755,.0795,x)*CSM(.2,.42,ca));                    /* black frontal bar */
      c=CMX(c,CMX(W,B,CSM(.52,.68,ca)),CSM(.083,.085,x));               /* white forehead under it */
      c=CMX(c,B,side*CSM(.0598,.0634,x)*CSM(.0082,.0046,Math.abs(y-.164)));   /* the mask: lores, eye, ear coverts */
      return CMX(c,W,CSM(-.17,-.33,ca))},
    body:(t,ca,sa,sm,mixc)=>{const B=[.015,.015,.017],W=[.88,.88,.86],Br=[.24,.19,.13];if(t>.9)return ca<.55?W:Br;if(t>.72&&ca<.5)return B;return ca>.12?Br:W},
    wing:(u,v,i,f)=>i<0?[.24,.19,.13]:[.05,.042,.035],cov:()=>[.24,.19,.13],tail:(i,t)=>i<1||i>10?[.85,.85,.83]:t>.75?[.05,.045,.04]:[.22,.17,.12]}};
WINGS.rinplo={La:.065,Lh:.1,ax0:.007,ax1:0,ca0:.04,ca1:.038,ch0:.038,sweep:.45,camb:.05,col:(p,u,v)=>{const Br=[.24,.19,.13],W=[.88,.88,.86];return v>.55&&v<.68&&u<.8?W:p==='arm'?Br:[.05,.042,.035]}};
/* the open wings of each (for flight) */
WINGS.oyst={La:.12,Lh:.19,ax0:.012,ax1:0,ca0:.08,ca1:.075,ch0:.075,sweep:.4,camb:.05,col:(p,u,v)=>{const B=[.015,.015,.017],W=[.88,.88,.87];if(p==='arm')return v>.45&&v<.85?W:B;return u<.5&&v>.4&&v<.8?W:B}};
WINGS.sand={La:.07,Lh:.11,ax0:.008,ax1:0,ca0:.045,ca1:.042,ch0:.042,sweep:.42,camb:.05,col:(p,u,v)=>{const Br=[.12,.095,.06],W=[.85,.85,.84];return v>.55&&v<.72&&u<.7?W:Br}};
WINGS.redsh={La:.1,Lh:.15,ax0:.01,ax1:0,ca0:.065,ca1:.06,ch0:.06,sweep:.42,camb:.05,col:(p,u,v)=>{const Br=[.2,.17,.13],W=[.86,.86,.84];if(p==='arm')return v>.62?W:Br;return u<.35&&v>.62?W:[.05,.045,.04]}};
WINGS.wheat={La:.05,Lh:.075,ax0:.006,ax1:0,ca0:.034,ca1:.032,ch0:.03,sweep:.35,camb:.05,col:()=>[.025,.022,.022]};
/* kivitasku from the robin's measured passerine shape, repainted */
BSPEC.wheat=(o={})=>{const R=BSPEC.robin({raw:true}),sm=(e0,e1,x)=>{const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0)));return t*t*(3-2*t)},mixc=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];
  const F=!!o.female,GR=F?[.16,.12,.08]:[.27,.29,.32],BK=F?[.08,.06,.04]:[.012,.012,.014],BU=F?[.42,.32,.2]:[.48,.34,.2],WH=[.82,.82,.8];
  R.bodyCol=(t,ca,sa)=>{let c=ca>.2?GR:mixc(WH,BU,sm(.45,.75,t));if(t<.16&&ca>-.3)c=WH;return c};
  R.headCol=(t,ca,sa,x,y)=>{const side=sm(.36,.54,Math.abs(sa));let c=mixc(GR,F?[.6,.55,.45]:WH,side*sm(.0212,.0228,x)*sm(.1016,.1028,y)*sm(.1058,.1046,y));   /* brow */
    c=mixc(c,BK,side*sm(.0232,.0248,x)*sm(.0041,.0027,Math.abs(y-.0985)));return mixc(c,mixc(BU,WH,.3),sm(-.28,-.42,ca))};   /* mask; soft edges, no saw-tooth */
  R.wing.col=(u,v,i,f)=>i<0?BK:BK;R.wing.covCol=()=>BK;R.wing.scapCol=()=>GR;R.tail.col=(i,t)=>(i===5||i===6)&&t>.3||t>.72?BK:WH;R.under.col=WH;R.legs.col=[.02,.02,.02];R.legs.tars=.027;R.bill.col=()=>[.015,.015,.015];
  R.lo=o.lo||1;R.noWings=!!o.noWings;R.sepWings=true;R.tail={...R.tail,stack:.0026,keel:.5};
  return R.noWings?R:birdCarriage(R,{deep:[1.1,1.06,1.2],wst:1.1,posture:{pitch:0,crouch:.3,py:.055}})};   /* standing: lower on bent legs, plumper, like the other small birds */
const SHORE={list:[],built:false,pts:[]};
function shorePoints(cx,cz,R,n){/* the water's edge on natural shores (where the shore stones lie), and the islet's rim */const out=[];for(const S of STONES){for(let i=0;i<S.P.length/2;i+=3){const x=S.P[i*2],z=S.P[i*2+1];if(Math.abs(x-cx)>R||Math.abs(z-cz)>R||isWater(x,z))continue;let w=0;for(let q=0;q<8;q++)if(isWater(x+Math.cos(q*.785)*2,z+Math.sin(q*.785)*2))w++;if(w<2||w>6)continue;const h=Hground(x,z);if(h<SEA-.1||h>SEA+1.2)continue;out.push([x,z]);if(out.length>=n)return out}}return out}
function shoreMake(kind){const S=kind==='oyst'?BSPEC.wader({k:1.5,legS:.62,legT:1.6,fat:1.12,thickNeck:true,   /* a bull neck as thick as the head: the black hood runs into the body in one line (photos) */
    set:{dx:-.006,dy:-.010,fat:.3},billL:.05,billH:.0034,billW:.0026,iris:0xc81810,ring:[.8,.1,.02],col:WCOL.oyst,tailL:.05,lo:.7}):
    kind==='sand'?BSPEC.wader({k:.72,legS:.55,set:{dx:-.008,dy:-.012,fat:.35},billL:.034,billH:.0026,billW:.0024,col:WCOL.sand,tailL:.065,lo:.7}):
    kind==='redsh'?BSPEC.wader({k:1,legS:1,set:{dx:-.004,dy:-.004,fat:.3},billL:.043,col:WCOL.redsh,lo:.7}):
    kind==='rinplo'?BSPEC.wader({k:.74,legS:.52,fat:1.24,set:{dx:-.006,dy:-.012,fat:.3},billL:.016,billH:.0034,billW:.0028,eyeR:.0042,col:WCOL.rinplo,tailL:.05,lo:.7}):BSPEC.wheat({female:kind==='wheatF',lo:.8});
  if(typeof FLAP!=='undefined'&&!FLAP.rinplo)FLAP.rinplo={...FLAP.sand,hz:9,gl:FLAP.redsh.gl,so:FLAP.redsh.so,fg:null};   /* plover: quick, steady, clipped beats, no glides */
  S.jointed=true;const m=legRig(birdEyesToBill(birdModel(S))),wk0=({oyst:'oyster',sand:'comsan',rinplo:'rinplo',redsh:'redsha',wheatM:'wheate',wheatF:'wheate'})[kind];if(wk0&&typeof skOver!=='undefined')skOver(m,wk0,{sex:kind==='wheatF'?'F':'M'});const wk=kind.startsWith('wheat')?'wheat':kind,wings=[];
  for(const sd of [-1,1]){const w=wingGeo(WINGS[wk],sd),root=new THREE.Group(),hand=new THREE.Group(),M=birdMats(),ky=S.wing.top[1]?S.wing.top[1][1]:.1;root.position.set(S.wing.top[0][0]*.6,ky,(S.body[4][2]*.8)*sd);root.add(new THREE.Mesh(w.arm,M.flight));hand.position.set(...w.wrist);hand.add(new THREE.Mesh(w.hand,M.flight));root.add(hand);root.userData.hand=hand;root.visible=false;m.bodyG.add(root);wings.push(root)}
  m.g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(m.g);
  return{m,S,kind,wings,x:0,z:0,y:SEA,yaw:Math.random()*6.3,st:'stand',t:Math.random()*5,ph:Math.random()*6,legs:m.legs.map(l=>({l,x:l.position.x}))}}
function shoreGround(x,z){const f=colIslF(x,z);return f>-.5&&x>89&&x<137&&z>1157&&z<1237?SEA+Math.max(f,-.02):Math.max(Hground(x,z),SEA-.02)}
function shoreBuild(){SHORE.built=true;try{const m=MONTH();const c=COLONY.c;
    const isl=[];for(let n=0;n<3000&&isl.length<40;n++){const x=95+Math.random()*32,z=1162+Math.random()*60,f=colIslF(x,z);if(f>.05&&f<.6)isl.push([x,z])}
    const kor=shorePoints(c[0]+60,c[1],140,60);SHORE.isl=isl;SHORE.kor=kor;
    const add=(kind,pts,home)=>{if(!pts.length)return null;const b=shoreMake(kind),p=pts[(Math.random()*pts.length)|0];b.x=p[0]+(Math.random()-.5);b.z=p[1]+(Math.random()-.5);b.pts=pts;b.home=home;SHORE.list.push(b);return b};
    if(m>=3&&m<=7){const a=add('oyst',isl,'isl'),b2=add('oyst',isl,'isl');if(b2&&a){b2.mate=a;b2.x=a.x+1;b2.z=a.z+.5}}
    if(m>=4&&m<=7){add('sand',isl,'isl');add('sand',kor.length?kor:isl,'kor');if(Math.random()<.6)add('sand',kor.length?kor:isl,'kor')}
    if(m>=3&&m<=7){add('redsh',kor.length?kor:isl,'kor');if(Math.random()<.5)add('redsh',isl,'isl')}
    if(m>=4&&m<=7){const a=add('rinplo',isl,'isl'),b2=add('rinplo',isl,'isl');if(a&&b2){b2.mate=a;b2.x=a.x+1.5;b2.z=a.z-.6}add('rinplo',kor.length?kor:isl,'kor')}
    if(m>=3&&m<=8){const w=add('wheatM',isl,'isl'),f=add('wheatF',isl,'isl');if(w&&f)f.mate=w;if(Math.random()<.6)add('wheatM',kor.length?kor:isl,'kor')}
  }catch(e){console.warn('shore',e);report&&report('shore birds: '+e.message)}}
/* How each shore bird walks, read frame by frame from video (Wikimedia Commons: "Foeragerende oeverloper-4961816.webm" common sandpiper,
   25 fps; "Redshank.webm", 30 fps; oystercatcher and plover footage was too distant for the legs, their numbers are from the bird's
   progress across the frame). Waders do not march: they take a step or two, stand, look or peck, and go on. v: speed while stepping (m/s);
   f: step cycles a second (a sandpiper's foot swings for ~0.3 s, one step every 0.45 s); burst/pause: seconds stepping and standing
   within a walk; nod: the body tipped forward while walking (the sandpiper pecks as it goes, rear end high and teetering).
   Each bird has its own pace (b.vk, +-20 %) and it drifts. */
const SGAIT={sand:{v:.13,f:1.1,burst:[.8,2.4],pause:[.25,.9],nod:-.26},redsh:{v:.2,f:1,burst:[.5,1.7],pause:[.5,1.6],nod:-.06},oyst:{v:.3,f:1.25,burst:[1.5,5],pause:[.4,1.3],nod:-.04},
  rinplo:{v:.35,f:2.4,burst:[.4,1],pause:[.4,1.2],nod:0},wheat:{v:.55,f:3,burst:[.3,.8],pause:[.3,1],nod:0}};
function shoreUpdate(dt){try{caspUpdate(dt)}catch(e){if(!CASP.err){CASP.err=1;console.error('caspian tern',e);report&&report('caspian tern: '+e.message)}}try{airUpdate(dt)}catch(e){if(!AIR.err){AIR.err=1;console.error('swifts and swallows',e);report&&report('swifts and swallows: '+e.message)}}if(!SHORE.built){if(!TER||!WMASK||!STONES||!STONES.length)return;if(Math.hypot(camera.position.x-COLONY.c[0],camera.position.z-COLONY.c[1])<1500)shoreBuild();return}
  const tt=performance.now()/1000,cp=camera.position;
  for(const b of SHORE.list){const g=b.m.g,dist=Math.hypot(cp.x-b.x,cp.z-b.z),vis=dist<(BINO.on?1200:160);g.visible=vis;b.t-=dt;
    const wheat=b.kind.startsWith('wheat'),k=b.S.k||1;
    /* alarm: how close you come, and how fast */const dP=Math.hypot(Pl.x-b.x,Pl.z-b.z),fd=wheat?9:b.kind==='sand'||b.kind==='rinplo'?9:b.kind==='redsh'?20:16;
    if(b.st!=='fly'&&dP<fd*(Math.abs(Pl.v||0)>2.5?1.6:1)){shoreFlee(b)}
    let pitch=0,dy=0,headP=0,tailT=0,walking=false;
    switch(b.st){
      case'stand':{/* sandpipers teeter all the time; redshanks bob when uneasy; wheatears bob and fan the tail */
        if(b.kind==='sand'){pitch=.12*Math.sin(tt*5.5+b.ph)}if(b.kind==='redsh'&&dP<fd*2){dy=.008*Math.max(0,Math.sin(tt*4+b.ph))}if(wheat){const q=Math.sin(tt*2.2+b.ph);dy=-.004*Math.max(0,q);tailT=.4*Math.max(0,Math.sin(tt*3.1+b.ph))}
        if(b.t<=0){const r=Math.random();if(wheat){if(r<.3){b.st='flut';b.t=.9;b.y0=b.y}else if(r<.55)shoreFlyTo(b,8,30);else{b.st='walk';b.t=.6+Math.random()*1.2;b.yaw+=(Math.random()-.5)*2}}
          else if(b.kind==='rinplo'){/* run, stop dead, look, peck: the plover's way of feeding */if(r<.6){b.st='run';b.t=.4+Math.random()*.7;b.yaw+=(Math.random()-.5)*1.4}else if(r<.85){b.st='feed';b.t=.35+Math.random()*.4}else if(r<.93)shoreFlyTo(b,15,90);else b.t=1+Math.random()*3}
          else if(r<.65){b.st='walk';b.t=2+Math.random()*6;b.yaw+=(Math.random()-.5)*1.6}else if(r<.85){b.st='feed';b.t=1+Math.random()*3}else if(r<.93)shoreFlyTo(b,25,120);else b.t=1+Math.random()*4}break}
      case'walk':{/* along the shore: a step at a time, turning back where it meets the water or steep rock */const G=SGAIT[wheat?'wheat':b.kind]||SGAIT.redsh;if(b.vk===undefined){b.vk=.8+Math.random()*.4;b.vph=Math.random()*6.3}if((b.wb=(b.wb??0)-dt)<=0){b.wgo=!b.wgo;const R=b.wgo?G.burst:G.pause;b.wb=R[0]+Math.random()*(R[1]-R[0])}walking=b.wgo;pitch=(G.nod||0)*(b.wa||0);
        const v=walking?G.v*b.vk*(1+.1*Math.sin(tt*.06+b.vph)):0;b.wv=v;const nx=b.x+Math.cos(b.yaw)*v*dt,nz=b.z-Math.sin(b.yaw)*v*dt,gh=shoreGround(nx,nz);
        if(isWater(nx,nz)&&!(colIslF(nx,nz)>0)||gh>SEA+1.5||Math.abs(gh-b.y)>.12){b.yaw+=Math.PI*(.5+Math.random()*.6)}else{b.x=nx;b.z=nz}
        if(b.mate&&Math.hypot(b.mate.x-b.x,b.mate.z-b.z)>3)b.yaw=Math.atan2(-(b.mate.z-b.z),b.mate.x-b.x);
        if(b.kind==='sand')pitch+=.1*Math.sin(tt*5.5+b.ph);if(b.t<=0){b.st=Math.random()<.5?'feed':'stand';b.t=1+Math.random()*4}break}
      case'run':{/* ringed plover: a fast little run, then a dead stop */walking=true;if(b.vk===undefined){b.vk=.8+Math.random()*.4;b.vph=Math.random()*6.3}const v=1.1*b.vk,nx=b.x+Math.cos(b.yaw)*v*dt,nz=b.z-Math.sin(b.yaw)*v*dt,gh=shoreGround(nx,nz);
        if(isWater(nx,nz)&&!(colIslF(nx,nz)>0)||gh>SEA+1.5||Math.abs(gh-b.y)>.1){b.yaw+=Math.PI*(.5+Math.random()*.6);b.t=0}else{b.x=nx;b.z=nz}if(b.t<=0){b.st='stand';b.t=.6+Math.random()*2.5}break}
      case'feed':{/* probing (oystercatcher hammers, redshank and sandpiper peck and probe, wheatear drops to the ground; the plover one quick tilt) */const q=Math.sin(tt*(b.kind==='oyst'?7:5)+b.ph);pitch=b.kind==='rinplo'?-.75:-.5-.25*Math.max(0,q);headP=b.kind==='rinplo'?-.3:-.5;if(b.t<=0){b.st='stand';b.t=b.kind==='rinplo'?.5+Math.random()*2:1+Math.random()*5}break}
      case'flut':{/* wheatear after an insect: up a metre and back */const u=1-b.t/.9;dy=Math.sin(u*Math.PI)*1.1;b.wingA=Math.sin(tt*60)*.8;if(b.t<=0){b.st='stand';b.t=1+Math.random()*4}break}
      case'fly':{const dx=b.tx-b.x,dz=b.tz-b.z,d=Math.hypot(dx,dz),want=Math.atan2(-dz,dx);let dd=((want-b.yaw+Math.PI*3)%(Math.PI*2))-Math.PI;b.yaw+=clamp(dd,-2.5*dt,2.5*dt);
        const v=(wheat?6:b.kind==='oyst'?11:9)*flySpd(b);b.x+=Math.cos(b.yaw)*v*dt;b.z-=Math.sin(b.yaw)*v*dt;const gy=shoreGround(b.x,b.z);b.fy=Math.max(SEA+.6,gy+.6)+Math.min(1,d*.1)*(wheat?.8:1.5);b.y+=(b.fy-b.y)*Math.min(1,dt*3);
        if(d<.4){b.st='stand';b.t=1+Math.random()*4;b.y=shoreGround(b.x,b.z);for(const w of b.wings)w.visible=false}break}}
    if(b.st!=='fly'&&b.st!=='flut'){const gy=shoreGround(b.x,b.z);b.y=gy;}
    if(!vis)continue;g.rotation.order='YXZ';g.position.set(b.x,b.y+dy,b.z);g.rotation.set(0,b.yaw,pitch+(b.st==='fly'?-.05:0));
    /* walking: the legs bend and the feet stay planted (legRigPose; stride from the speed, a quick cadence for the small birds) */
    {b.wa=(b.wa||0)+((walking?1:0)-(b.wa||0))*Math.min(1,dt*8);const G=SGAIT[wheat?'wheat':b.kind]||SGAIT.redsh,v=b.st==='run'?1.1*(b.vk||1):(b.wv||G.v),T=b.m.rig[0].T,f=b.st==='run'?Math.max(1.2,v*.6/(1.15*T)):Math.max(G.f*Math.sqrt(b.vk||1),v*.6/(1.4*T));if(b.wa>.01)b.wph=(b.wph||0)+dt*f;b.m.rig.forEach((R,i)=>legRigPose(R,(b.wph||0)+i*.5,v,f,b.wa))}
    for(const L of b.legs)L.l.visible=b.st!=='fly'&&b.st!=='flut';
    if((b.hT=(b.hT??0)-dt)<=0){b.hT=.4+Math.random()*2.2;b.hY=(Math.random()-.5)*(b.st==='stand'?2:.8);b.hP=(Math.random()-.5)*.4}b.m.headG.rotation.y+=(((b.st==='feed'||b.st==='fly')?0:b.hY||0)-b.m.headG.rotation.y)*Math.min(1,dt*18);b.m.headG.rotation.z+=(headP+(b.st==='stand'?(b.hP||0):0)-b.m.headG.rotation.z)*Math.min(1,dt*14);if(b.m.tailG)b.m.tailG.rotation.z=2.5+(b.S.tail.rest-2.5)-tailT;
    if(b.st==='fly'||b.st==='flut'){/* wingbeats: sandpiper stiff flickers with glides on down-bowed wings; oystercatcher fast shallow beats; redshank jerky */for(const w of b.wings)w.visible=true;if(b.m.wingsG)b.m.wingsG.visible=false;
      const fk=wheat?'wheat':b.kind,dT=Math.hypot(b.tx-b.x,b.tz-b.z),md=b.st==='flut'?'hover':dT<2.5?'land':Math.hypot(b.x-b.lx0,b.z-b.lz0)<1.5?'take':flapGlide(fk,b,dt)?'glide':'flap';
      const P=flapPose(fk,b,dt,md);g.position.y+=P.y;wingSet(b.wings,P)}
    else{for(const w of b.wings)w.visible=false;if(b.m.wingsG)b.m.wingsG.visible=true}}}
function shoreFlyTo(b,r0,r1){const P=b.pts;let best=null;for(let n=0;n<20;n++){const p=P[(Math.random()*P.length)|0];const d=Math.hypot(p[0]-b.x,p[1]-b.z);if(d>=r0&&d<=r1){best=p;break}}if(!best)best=P[(Math.random()*P.length)|0];b.tx=best[0];b.tz=best[1];b.st='fly';b.lx0=b.x;b.lz0=b.z}
function shoreFlee(b){/* off along the shore away from you; the oystercatchers and redshanks calling */const P=b.pts;let best=null,bs=-1;for(let n=0;n<25;n++){const p=P[(Math.random()*P.length)|0];const s=Math.hypot(p[0]-Pl.x,p[1]-Pl.z);if(s>bs&&Math.hypot(p[0]-b.x,p[1]-b.z)<160){bs=s;best=p}}if(best){b.tx=best[0];b.tz=best[1];b.st='fly';b.lx0=b.x;b.lz0=b.z}}
if(/test/.test(location.hash))window.__SH=SHORE;
/* ================= the new birds' voices =================
   Xeno-canto clips (data/birds, tools/birds.mjs) played as 3D sound from the bird itself (s3Play), at most a few at once; each bird has
   its own timer, shorter when it is alarmed or in flight. Seen through the binoculars, each counts as spotted (binoSaw). */
const BSFX={playing:[]};
function birdCall(code,x,y,z,vol,ref){if(typeof AC==='undefined'||!AC||!SND||!SNDON||!BIRD.list)return false;const now=AC.currentTime;BSFX.playing=BSFX.playing.filter(t=>t>now);if(BSFX.playing.length>=6)return false;
  const cp=camera.position;if(Math.hypot(x-cp.x,z-cp.z)>400)return false;const sp=BIRD.list.find(s=>s.code===code);if(!sp||!sp.clips||!sp.clips.length)return false;const cl=birdNext(sp),buf=ambBuf('birds/'+cl.file);if(!buf)return false;
  if(s3Play(buf,{pos:[x,y,z],vol:vol??.8,ref:ref??6})){BSFX.playing.push(now+buf.duration);return true}return false}
function birdBino(code,x,y,z){if(!BINO.on||!BIRD.list)return;const v=new THREE.Vector3(x,y,z).sub(camera.position),L=v.length(),f=camera.getWorldDirection(new THREE.Vector3());if(L>900||v.dot(f)/L<Math.cos(camera.fov*Math.PI/360*1.1))return;const sp=BIRD.list.find(s=>s.code===code);if(sp)binoSaw(sp,null,L,x,y,z)}
/* ================= räyskä, Caspian tern (Hydroprogne caspia) =================
   The largest tern, 48-56 cm (gull-sized, wings 1.3-1.45 m): a black cap, pale grey above, a huge dagger bill, coral red with a dark band
   near the pale tip, black legs, a short forked tail, dark undersides to the primaries. Breeds on outer skerries; one or two fish along
   Helsinki's shores in summer (May-August). Hunts like other terns but higher: patrols 8-15 m up with the bill pointed down, hovers
   briefly, then plunges; slow, deep, gull-like wingbeats (the shared wingbeat model, flapPose). Rests now and then on the islet's rim.
   Call: a loud, harsh heron-like "kraa-ak". Two models as for the cormorant: the standing bird and the flying one. */
const CASP={list:[],built:false};
function caspSpec(o){const S=BSPEC.comter({billL:.057,billD:1.35,billCol:t=>t>.95?[.6,.5,.35]:t>.84?[.06,.04,.04]:[.82,.14,.06],legCol:[.03,.03,.03],posture:{pitch:.12,drop:.012},...(o||{})});
  S.tail={...S.tail,len:S.tail.len*.85,lenF:c=>{const a=Math.abs(c);return 1+.3*a*a},wF:()=>1};S.legs={...S.legs,tars:.03,r0:.0022,r1:.0027};   /* longer black legs than the small terns, a short fork */
  return S.noWings?S:birdCarriage(S,{wst:.9})}
function caspMake(){const S=caspSpec({lo:.8}),m=typeof SKB!=='undefined'&&SKB.caster&&!self.__OLDBIRDS?skCity('caster'):birdEyesToBill(birdModel(S)),SF=caspSpec({lo:.6,noWings:true}),F=birdEyesToBill(birdModel(SF)),M=birdMats(),wings=[],K=1.58;
  if(typeof FLAP!=='undefined'&&!FLAP.caster)FLAP.caster={...FLAP.comter,hz:2.6,bob:.03,fg:[8,1.5]};
  for(const l of F.legs)l.visible=false;F.bodyG.applyMatrix4(flyLevel(SF));
  for(const sd of [-1,1]){const w=wingGeo(WINGS.comter,sd),root=new THREE.Group(),hand=new THREE.Group();root.position.set(.02,SF.wing.top[1][1]-.008,.03*sd);root.add(new THREE.Mesh(w.arm,M.flight));hand.position.set(...w.wrist);hand.add(new THREE.Mesh(w.hand,M.flight));root.add(hand);root.userData.hand=hand;F.bodyG.add(root);wings.push(root)}
  const fish=new THREE.Mesh(new THREE.ConeGeometry(.007,.07,6).rotateZ(Math.PI/2),new THREE.MeshStandardMaterial({color:0xa8b0b4,metalness:.4,roughness:.35}));fish.position.set(SF.bill.x0+SF.bill.len*.8-SF.neck[0],SF.bill.gape(.8)-SF.neck[1],0);fish.rotation.y=Math.PI/2;fish.visible=false;F.headG.add(fish);
  for(const g of [m.g,F.g]){if(g===F.g)g.scale.set(K*1.1,K,K*.97);else g.scale.setScalar(m.skin?1:K);   /* the one-skin bird on the ground is made in its real size (.52 m, a common tern .36); the flying one is a common tern's build made larger: .51 m long, 1.38 m across the wings */g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(g)}F.g.visible=false;
  return{m,F,S,wings,fish,x:0,y:SEA+10,z:0,yaw:0,v:8,st:'patrol',t:5,pitch:0,roll:0,ph:Math.random()*6}}
function caspBuild(){CASP.built=true;try{const mo=MONTH();if(mo<4||mo>7)return;const n=Math.random()<.55?1:2;for(let i=0;i<n;i++){const b=caspMake(),L=TERN.shore;const p=L.length?L[(Math.random()*L.length)|0]:[COLONY.c[0]+40,COLONY.c[1]];b.x=p[0];b.z=p[1];b.y=SEA+10+Math.random()*4;caspNext(b);CASP.list.push(b)}}catch(e){console.error('caspian',e);report&&report('caspian tern: '+e.message)}}
function caspNext(b){const L=TERN.shore;if(!L||!L.length){b.tx=COLONY.c[0]+(Math.random()-.5)*200;b.tz=COLONY.c[1]+(Math.random()-.5)*200;return}let best=null;for(let n=0;n<30;n++){const p=L[(Math.random()*L.length)|0],d=Math.hypot(p[0]-b.x,p[1]-b.z);if(d>25&&d<120){best=p;break}}best=best||L[(Math.random()*L.length)|0];b.tx=best[0]+(Math.random()-.5)*8;b.tz=best[1]+(Math.random()-.5)*8}
function caspUpdate(dt){if(!CASP.built){if(TERN.shore&&TERN.shore.length)caspBuild();return}const cp=camera.position;
  for(const b of CASP.list){const dist=Math.hypot(cp.x-b.x,cp.z-b.z),vis=dist<(BINO.on?1800:700);b.t-=dt;
    const steer=k=>{const want=Math.atan2(-(b.tz-b.z),b.tx-b.x);const d=((want-b.yaw+Math.PI*3)%(Math.PI*2))-Math.PI;b.yaw+=clamp(d,-k*dt,k*dt);b.roll+=(-clamp(d,-.6,.6)-b.roll)*Math.min(1,dt*2)};
    let mode='flap',hp=0;
    /* you coming close (or swimming at it) puts a resting bird up */const dP=Math.hypot(Pl.x-b.x,Pl.z-b.z);if(b.st==='rest'&&dP<25){b.st='patrol';b.v=4;b.y+=.3;caspNext(b)}
    switch(b.st){
      case'patrol':{steer(1);b.v+=(8.5-b.v)*Math.min(1,dt);b.y+=(SEA+11+3*Math.sin(performance.now()*.0002+b.ph)-b.y)*Math.min(1,dt*.6);b.pitch+=(-.08-b.pitch)*Math.min(1,dt*2);hp=-.6;mode=flapGlide('caster',b,dt)?'glide':'flap';
        if(Math.hypot(b.tx-b.x,b.tz-b.z)<8){caspNext(b);const r=Math.random();if(r<.3&&isWater(b.x,b.z)){b.st='hover';b.t=2+Math.random()*4}else if(r<.36&&SHORE.isl&&SHORE.isl.length){const q=SHORE.isl[(Math.random()*SHORE.isl.length)|0];b.tx=q[0];b.tz=q[1];b.st='land'}}break}
      case'hover':{/* hanging over a fish, head down */b.v+=(0-b.v)*Math.min(1,dt*2);b.pitch+=(.35-b.pitch)*Math.min(1,dt*3);mode='hover';hp=-1;b.roll*=1-Math.min(1,dt*3);
        if(b.t<=0){if(Math.random()<.55){b.st='plunge';b.vy=-2}else{b.st='patrol';caspNext(b)}}break}
      case'plunge':{b.vy-=dt*16;b.y+=b.vy*dt;b.pitch+=(-1.3-b.pitch)*Math.min(1,dt*6);mode='dive';if(b.y<=SEA+.05){b.st='under';b.t=.9;b.y=SEA-.3;try{if(!RIP.m.length)ripInit();ripAdd(b.x,b.z,.15,.9,1,.6)}catch(e){}}break}
      case'under':{if(b.t<=0){b.st='rise';b.y=SEA+.05;b.v=3;b.fish.visible=Math.random()<.4;b.ft=4+Math.random()*4;try{ripAdd(b.x,b.z,.1,.7,.8,.5)}catch(e){}}break}
      case'rise':{b.v+=(6-b.v)*Math.min(1,dt);b.y+=dt*2.4;b.pitch+=(.3-b.pitch)*Math.min(1,dt*3);mode='climb';if(b.y>SEA+9){b.st='patrol';caspNext(b)}break}
      case'land':{steer(1.6);const d=Math.hypot(b.tx-b.x,b.tz-b.z);b.v=Math.max(1.5,Math.min(8,d*.6));const gy=shoreGround(b.tx,b.tz);b.y+=(gy+Math.min(6,d*.25)-b.y)*Math.min(1,dt*1.5);mode=d<3?'land':d<9?'glide':'flap';b.pitch+=(0-b.pitch)*Math.min(1,dt*2);
        if(d<.5){b.st='rest';b.t=40+Math.random()*120;b.y=shoreGround(b.x,b.z);b.v=0;b.pitch=0;b.roll=0}break}
      case'rest':{b.y=shoreGround(b.x,b.z);if(b.t<=0){b.st='patrol';b.v=3;b.y+=.3;caspNext(b)}break}}
    if(b.st!=='rest'&&b.st!=='under'){b.x+=Math.cos(b.yaw)*b.v*dt;b.z-=Math.sin(b.yaw)*b.v*dt}
    if(b.fish.visible&&(b.ft-=dt)<=0)b.fish.visible=false;
    const fl=b.st!=='rest';b.m.g.visible=vis&&!fl;b.F.g.visible=vis&&fl&&b.st!=='under';if(!vis)continue;
    if((b.hT=(b.hT??0)-dt)<=0){b.hT=.5+Math.random()*2;b.hY=(Math.random()-.5)*(fl?.5:1.8)}
    if(fl){const P=flapPose('caster',b,dt,mode),g=b.F.g;g.rotation.order='YXZ';g.position.set(b.x,b.y+P.y,b.z);g.rotation.set(b.roll,b.yaw,b.pitch+P.bp*.5);wingSet(b.wings,P);const h=b.F.headG;h.rotation.y+=((b.hY||0)-h.rotation.y)*Math.min(1,dt*10);h.rotation.z+=(hp-h.rotation.z)*Math.min(1,dt*6)}
    else{const g=b.m.g;g.rotation.order='YXZ';g.position.set(b.x,b.y,b.z);g.rotation.set(0,b.yaw,0);const h=b.m.headG;h.rotation.y+=((b.hY||0)-h.rotation.y)*Math.min(1,dt*10)}}}
if(/test/.test(location.hash))window.__CA=CASP;
/* ================= tervapääsky (common swift, Apus apus) and haarapääsky (barn swallow, Hirundo rustica) =================
   Both live on the wing, here only in summer. Swift: 16-17 cm, wings 40-44 cm, long scythe-shaped, all sooty brown with a pale throat, a short
   forked tail; never perches here; flocks feed high (30-60 m) over the city in wide arcs, alternating bursts of stiff, flickering beats with
   long glides, and on warm evenings "screaming parties" race low round the rooftops and over the water, shrieking. In Finland mid-May to
   mid-August. Swallow: 17-19 cm with the long outer tail streamers, glossy steel-blue above, a brick-red throat and forehead, cream below; hunts
   low (0.5-3 m) over water and meadows with fast, swerving flight, skims down to drink in flight; May to September.
   Drawn as instanced, baked birds in three wing poses (up, level, down), the pose picked from each bird's wingbeat. */
WINGS.comswi={La:.032,Lh:.165,ax0:.008,ax1:0,ca0:.044,ca1:.04,ch0:.04,sweep:.12,cv:.62,camb:.03,col:()=>[.045,.038,.033]};
WINGS.barswa={La:.04,Lh:.11,ax0:.008,ax1:0,ca0:.055,ca1:.052,ch0:.05,sweep:.18,cv:.34,camb:.04,col:(p,u,v)=>p==='arm'&&v>.7?[.06,.06,.07]:[.02,.025,.06]};
const AIR={list:[],built:false,mesh:{}};
function airGeo(sp){const R=BSPEC.robin({raw:true}),sw=sp==='comswi',D=[.045,.038,.033],T=[.35,.32,.29],BL=[.018,.028,.075],RD=[.42,.08,.04],CR=[.85,.78,.66];
  R.noWings=true;R.lo=.5;R.legs={...R.legs,tars:.004};
  R.bodyCol=sw?(t,ca)=>t>.82&&ca<-.2?T:D:(t,ca)=>ca>.05?BL:t>.82?RD:t>.72&&ca<-.1?BL:CR;
  R.headCol=sw?(t,ca,sa,x)=>ca<-.35&&x<.04?T:D:(t,ca,sa,x)=>ca<-.25||x>.04&&ca<.6?RD:BL;
  R.bill={...R.bill,len:R.bill.len*(sw?.45:.6)};R.under.col=sw?D:CR;
  R.tail={...R.tail,len:R.tail.len*(sw?.6:1.05),lenF:sw?(c=>1+.55*c*c):(c=>Math.abs(c)>.85?3.4:1+.35*c*c),wF:sw?(()=>.8):(c=>Math.abs(c)>.85?.3:1),   /* swift: a short notched fork; swallow: only the outermost pair drawn out into thin streamers */
    col:sw?()=>D:(i,t)=>t>.5&&t<.6?[.8,.8,.8]:BL};
  const B=birdBake(birdModel(R),{noLegs:true}),mats=B.mats,rot=new THREE.Matrix4().makeRotationZ(-.72),f=sw?1.15:1.05;
  const body={};for(const k of ['fe','fl','ba']){const g=B.body[k];if(g){g.applyMatrix4(rot);g.scale(sw?1.28:1.15,sw?.74:.84,sw?.76:.84)}   /* slim: the swift a cigar, the swallow slender */body[k]=g}
  const sh=new THREE.Vector3(.004,.068,0).applyMatrix4(rot).multiply(new THREE.Vector3(sw?1.28:1.15,sw?.74:.84,1));
  /* the wings are their own instanced parts, moved by the shared wingbeat model (flapPose in blk_FL.js) */
  const wings={};for(const sd of [-1,1]){const w=wingGeo(WINGS[sp],sd);wings['a'+sd]=w.arm;wings['h'+sd]=w.hand;wings['wr'+sd]=w.wrist}
  return{body,wings,sh:[sh.x,sh.y,sh.z+.012],mats}}
function airBuild(){AIR.built=true;try{const mo=MONTH(),c=COLONY.c;const grp=new THREE.Group();grp.userData.noGround=true;scene.add(grp);AIR.grp=grp;
    const mk=(sp,n)=>{const G=airGeo(sp),I=(g,m)=>{const im=new THREE.InstancedMesh(g,m,n);im.count=0;im.visible=false;im.frustumCulled=false;im.castShadow=true;im.userData.keep=true;grp.add(im);return im},o={ims:[],w:{},sh:G.sh};
      for(const k of ['fe','fl','ba'])if(G.body[k])o.ims.push(I(G.body[k],G.mats[k]));for(const sd of [-1,1]){o.w['a'+sd]=I(G.wings['a'+sd],G.mats.fl);o.w['h'+sd]=I(G.wings['h'+sd],G.mats.fl);o['wr'+sd]=G.wings['wr'+sd]}AIR.mesh[sp]=o};
    if(mo>=4&&mo<=7){const n=10+((Math.random()*14)|0);mk('comswi',n);AIR.swc={x:c[0]+80,z:c[1]-60,t:0};for(let i=0;i<n;i++)AIR.list.push({sp:'comswi',x:c[0]+(Math.random()-.5)*150,z:c[1]+(Math.random()-.5)*150,y:SEA+30+Math.random()*25,yaw:Math.random()*6.3,v:9,r:20+Math.random()*50,ph:Math.random()*6,dir:Math.random()<.8?1:-1,party:0,pitch:0,roll:0,bt:Math.random()*2})}
    if(mo>=4&&mo<=8){const n=4+((Math.random()*5)|0);mk('barswa',n);const L=TERN.shore&&TERN.shore.length?TERN.shore:[[c[0]+40,c[1]]];for(let i=0;i<n;i++){const p=L[(Math.random()*L.length)|0];AIR.list.push({sp:'barswa',x:p[0],z:p[1],y:SEA+1.5,yaw:Math.random()*6.3,v:8,ph:Math.random()*6,home:p,pitch:0,roll:0,bt:Math.random()*2,turn:0,tt:0})}}
  }catch(e){console.error('swifts',e);report&&report('swifts and swallows: '+e.message)}}
function airUpdate(dt){if(!AIR.built){if(TERN.shore&&TERN.shore.length&&Math.hypot(camera.position.x-COLONY.c[0],camera.position.z-COLONY.c[1])<1500)airBuild();return}
  const tt=performance.now()/1000,cp=camera.position,cnt={comswi:0,barswa:0},m4=AIR.m4||(AIR.m4=new THREE.Matrix4()),q=AIR.q||(AIR.q=new THREE.Quaternion()),e=AIR.e||(AIR.e=new THREE.Euler(0,0,0,'YXZ')),v3=AIR.v||(AIR.v=new THREE.Vector3()),one=AIR.one||(AIR.one=new THREE.Vector3(1,1,1));
  if(AIR.swc){const C=AIR.swc;C.t-=dt;if(C.t<=0){C.t=20+Math.random()*40;const a=Math.random()*6.3,r=Math.random()*250;C.tx=COLONY.c[0]+Math.cos(a)*r;C.tz=COLONY.c[1]+Math.sin(a)*r;
      /* now and then a screaming party: a few birds drop low and race round together */if(Math.random()<.35){const L=AIR.list.filter(b=>b.sp==='comswi');const k=3+((Math.random()*5)|0);for(let i=0;i<k&&i<L.length;i++)L[(Math.random()*L.length)|0].party=12+Math.random()*10}}
    C.x+=((C.tx??C.x)-C.x)*Math.min(1,dt*.05);C.z+=((C.tz??C.z)-C.z)*Math.min(1,dt*.05)}
  for(const b of AIR.list){let want,ty,V,beat=false;
    if(b.sp==='comswi'){const C=AIR.swc;b.ph+=dt*b.dir*(b.party>0?.5:.2);if(b.party>0){b.party-=dt;const r=25;want=[C.x+Math.cos(b.ph*1.6)*r,C.z+Math.sin(b.ph*1.6)*r*.6];ty=SEA+6+4*Math.sin(b.ph*3);V=15}else{want=[C.x+Math.cos(b.ph)*b.r,C.z+Math.sin(b.ph)*b.r];ty=SEA+30+20*Math.sin(b.ph*.7+b.r);V=10}
      /* bursts of flickering beats, then a glide */b.bt-=dt;if(b.bt<=0)b.bt=b.fl?1+Math.random()*2.5:.5+Math.random()*1.2,b.fl=!b.fl;beat=!!b.fl}
    else{/* swallow: low, quick swerves over the water near its stretch of shore, a skim down to drink now and then */if((b.tt-=dt)<=0){b.tt=.4+Math.random()*1.2;b.turn=(Math.random()-.5)*5;if(Math.hypot(b.x-b.home[0],b.z-b.home[1])>60)b.turn=0;b.dip=Math.random()<.08?1.2:0}
      want=Math.hypot(b.x-b.home[0],b.z-b.home[1])>60?b.home:null;ty=(b.dip>0?SEA+.08:SEA+.8+1.8*Math.max(0,Math.sin(tt*.7+b.ph)));if(b.dip>0)b.dip-=dt;V=9;b.bt-=dt;if(b.bt<=0)b.bt=b.fl?.6+Math.random():.25+Math.random()*.5,b.fl=!b.fl;beat=!!b.fl}
    let dyaw=0;if(want){const w=Math.atan2(-(want[1]-b.z),want[0]-b.x);dyaw=((w-b.yaw+Math.PI*3)%(Math.PI*2))-Math.PI;dyaw=clamp(dyaw*2,-2.5,2.5)}else dyaw=b.turn;b.yaw+=dyaw*dt;b.roll+=(-clamp(dyaw*.35,-1,1)-b.roll)*Math.min(1,dt*5);
    b.v+=(V-b.v)*Math.min(1,dt);b.x+=Math.cos(b.yaw)*b.v*dt;b.z-=Math.sin(b.yaw)*b.v*dt;const vy=clamp((ty-b.y)*.8,-4,3);b.y+=vy*dt;b.pitch=clamp(vy*.06,-.4,.3);
    if(b.sp==='barswa'&&isWater(b.x,b.z)===false&&Hground(b.x,b.z)>b.y-.5)b.y=Hground(b.x,b.z)+.5;
    const d=Math.hypot(cp.x-b.x,cp.z-b.z);if(d>(BINO.on?900:350))continue;
    /* swift: flickering bursts and long glides on scythe wings swept back; swallow: deep beats with the wrists flexed hard on the upstroke,
       a half-folded swoop on every swerve (flapPose: FLAP.comswi / FLAP.barswa) */
    const M=AIR.mesh[b.sp];if(!M)continue;const mode=beat?(vy>.8?'climb':'flap'):(b.sp==='barswa'&&Math.abs(dyaw)>1.5||b.party>0?'flex':'glide'),P=flapPose(b.sp,b,dt,mode),i=cnt[b.sp]++;
    e.set(b.roll,b.yaw,b.pitch+P.bp*.5);q.setFromEuler(e);m4.compose(v3.set(b.x,b.y+P.y,b.z),q,one.setScalar(P.s0||1));one.set(1,1,1);for(const im of M.ims)im.setMatrixAt(i,m4);
    const qa=AIR.qa||(AIR.qa=new THREE.Quaternion()),qh=AIR.qh||(AIR.qh=new THREE.Quaternion()),m5=AIR.m5||(AIR.m5=new THREE.Matrix4()),m6=AIR.m6||(AIR.m6=new THREE.Matrix4());
    for(const sd of [-1,1]){wingQ(P,sd,qa,qh);m5.compose(v3.set(M.sh[0],M.sh[1],M.sh[2]*sd),qa,one).premultiply(m4);M.w['a'+sd].setMatrixAt(i,m5);const W=M['wr'+sd];m6.compose(v3.set(W[0],W[1],W[2]),qh,one).premultiply(m5);M.w['h'+sd].setMatrixAt(i,m6)}}
  for(const sp in AIR.mesh){const M=AIR.mesh[sp],n=cnt[sp];for(const im of M.ims.concat(Object.values(M.w)))if(im&&im.isInstancedMesh){im.count=n;im.instanceMatrix.needsUpdate=true;im.visible=n>0}}}
if(/test/.test(location.hash))window.__AIR=AIR;
/* one bird as a plain object in wing pose 0 (up), 1 (level) or 2 (down): for the species lab */
function airModel(sp,pose=1){const G=airGeo(sp),g=new THREE.Group();for(const k of ['fe','fl','ba'])if(G.body[k])g.add(new THREE.Mesh(G.body[k],G.mats[k]));   /* the lab's specimen: pose 0 wings up, 1 level (mid-stroke), 2 down */
  const P=flapPose(sp,{wph:[0,.27,.5][pose]??.27,gw:0},0,'flap'),wings=[];for(const sd of [-1,1]){const root=new THREE.Group(),hand=new THREE.Group();root.position.set(G.sh[0],G.sh[1],G.sh[2]*sd);root.add(new THREE.Mesh(G.wings['a'+sd],G.mats.fl));hand.position.set(...G.wings['wr'+sd]);hand.add(new THREE.Mesh(G.wings['h'+sd],G.mats.fl));root.add(hand);root.userData.hand=hand;g.add(root);wings.push(root)}
  wingSet(wings,P);for(const w of wings)w.userData.hand=null;return g}
/* how often each calls (seconds): [calm, alarmed or flying] */
const BVOICE={comter:[9,1.6],goosan:[150,40],tufduc:[200,60],oyster:[35,1.8],comsan:[60,2.5],redsha:[60,1.6],rinplo:[25,2],caster:[35,6],comswi:[40,3],barswa:[30,10],wheate:[14,5],cormor:[400,400],eider:[30,30],golden:[120,40],grcgre:[90,40],mutswa:[300,120]};
function voiceTick(b,code,dt,hot,x,y,z){const V=BVOICE[code]||[60,10];if(b.vT===undefined)b.vT=Math.random()*V[0];if((b.vT-=dt)>0)return;b.vT=(hot?V[1]:V[0])*(.6+Math.random()*.8);birdCall(code,x,y,z,hot?.9:.7,code==='mutswa'||code==='eider'?9:6)}
function voicesUpdate(dt){if(typeof AC==='undefined'||!AC)return;
  if(TERN.on&&COL.grp&&COL.grp.visible)for(const b of TERN.birds){if(b.pose==='away')continue;const fl=b.pose==='fly';if(!fl&&Math.random()>.3)continue;voiceTick(b,'comter',dt,b.st==='mob'||(COL.alarm>.4),b.x,b.y,b.z);if(BINO.on&&Math.random()<.05)birdBino('comter',b.x,b.y,b.z)}
  for(const d of DUCKS.list){if(d.st==='under')continue;const c=d.goo?'goosan':'tufduc';voiceTick(d,c,dt,false,d.x,SEA+.1,d.z);if(BINO.on)birdBino(c,d.x,SEA+.1,d.z)}
  for(const b of SHORE.list){const c=b.kind==='oyst'?'oyster':b.kind==='sand'?'comsan':b.kind==='redsh'?'redsha':b.kind==='rinplo'?'rinplo':'wheate';voiceTick(b,c,dt,b.st==='fly',b.x,b.y+.1,b.z);if(BINO.on)birdBino(c,b.x,b.y+.1,b.z)}
  for(const c of CORM.list)if(BINO.on)birdBino('cormor',c.x,(c.y||SEA)+.3,c.z);
  for(const b of AIR.list){if(b.sp==='comswi'&&!(b.party>0)&&Math.random()>.15)continue;voiceTick(b,b.sp,dt,b.party>0,b.x,b.y,b.z);if(BINO.on&&Math.random()<.1)birdBino(b.sp,b.x,b.y,b.z)}
  for(const b of CASP.list){if(b.st==='under')continue;voiceTick(b,'caster',dt,b.st==='plunge'||b.st==='rise',b.x,b.y,b.z);if(BINO.on)birdBino('caster',b.x,b.y,b.z)}}

/* ================= haahka, telkkä, silkkiuikku, kyhmyjoutsen =================
   Haahka, common eider (Somateria mollissima): 50-71 cm, heavy, a long wedge of a head running straight into the bill. Drake: white back
   and breast (the breast tinged cream-pink), black belly, flanks and tail, black cap, pale green nape, grey-green bill. Duck: warm brown,
   closely barred dark. In late May and June the ducks lead downy dark ducklings in crèches near the shore; the drakes gather offshore.
   Telkkä, goldeneye (Bucephala clangula): 42-50 cm, a tall peaked head, golden eye. Drake: black head glossed green with a round white spot
   by the bill, white body, black back with white stripes. Duck: chocolate-brown head, white collar, grey body, a yellow tip to the bill.
   Silkkiuikku, great crested grebe (Podiceps cristatus): 46-51 cm, a long slender neck held straight up, a dagger bill, red eye; in summer a
   double black crest and chestnut tippets edged black round a white face. Swims low, dives often (15-30 s); pairs shake heads face to face.
   Kyhmyjoutsen, mute swan (Cygnus olor): 1.4-1.6 m, all white, an S-curved neck, an orange bill with a black knob; feeds by upending, tail
   up and neck under; the wings sometimes raised in an arch over the back. */
BSPEC.lneck=(o={})=>{const k=o.k||1,K=a=>a.map(v=>v*k),C=o.col,sm=(e0,e1,x)=>{const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0)));return t*t*(3-2*t)},mixc=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];
  const R=r=>[r[0]*k,r[1]*k,r[2]*k,r[3]*k,r[4]*k];
  return{k,lo:o.lo||1,tuck:o.tuck,noWings:!!o.noWings,neck:K(o.neckP),ex:2.1,hex:2.2,uvK:24/k,body:o.body.concat(o.neck).map(R),head:o.head.map(R),
   bodyCol:(t,ca,sa,x,y,z)=>C.body(t,ca,sa,x/k,y/k,z/k,sm,mixc),headCol:(t,ca,sa,x,y,z)=>C.head(t,ca,sa,x/k,y/k,z/k,sm,mixc),
   bill:{x0:o.bx*k,len:o.bl*k,rictus:(o.bx-.006)*k,pu:.5,pl:.6,gape:t=>(o.by-o.bdrop*t)*k,hu:t=>o.hu(t)*k+.0003,hl:t=>o.hl(t)*k+.0003,wu:t=>o.wu(t)*k+.0003,wl:t=>o.wu(t)*.95*k+.0003,col:(t,up)=>C.bill(t,up)},
   eye:{x:o.eye[0]*k,y:o.eye[1]*k,r:o.eye[2]*k,iris:o.iris||0x1a1008,...(o.eyeSink?{sink:o.eyeSink}:{})},
   wing:{top:o.wtop.map(K),bot:o.wbot.map(K),gap:.004*k,bulge:.006*k,panel:.6,p0:.42,stag:.05,np:6,fw:.009*k,cross:.58,col:(u,v,i,f)=>C.wing(u,v,i,f),covCol:(u,v)=>C.cov(u,v),scapCol:(u,v)=>C.cov(u,v)},
   tail:{at:K(o.tailAt),rest:o.tailRest||1.62,n:o.tailN||16,len:o.tailL*k,w:o.tailW*k,round:.3,spread:.02*k,stack:.0015*k,keel:.05,col:()=>C.tail},
   under:{col:C.under,s:K([.03,.015,.02]),p:K([o.tailAt[0]+.005,o.tailAt[1]-.012,0]),r:.1},
   legs:{x:o.legX*k,z:.035*k,tars:.04*k,r0:.005*k,r1:.006*k,col:C.leg,tr:.0035*k,claw:.006*k,clawCol:[.05,.05,.05],toes:[[.45,.06*k],[.05,.07*k],[.4,.055*k],[0,.015*k]],web:C.leg,thigh:{r0:.01*k,r1:.009*k,h:.02*k,col:C.under,tilt:.1}}}};
/* the eider's bill lobe on the side of the forehead: from x=.207 forward, between the forehead line / cap above and the cheek's feather point below */
/* eider head paint, in head coordinates (x along the head, y up; as = how far round to the side, 0 on the midline). EIDT: the top line of
   the wedge. EIDCAP: the cap's lower edge: it rises from the nape to pass just under the eye, then falls with the forehead. EIDLOBE: the
   bare lobe each side of the forehead, pointed at the rear, widening into the bill; the cap's black runs on below it in a narrowing point
   and stays as a thin feathered strip between the two lobes. */
const EIDCAP=x=>.2345-.07*Math.max(0,.186-x)-.6*Math.max(0,x-.197),EIDT=x=>.262-.8*Math.max(0,x-.192),EIDLOBE=(x,y,as)=>{const yl=EIDT(x)-.0012-.52*(x-.204);return CSM(.203,.207,x)*CSM(yl-.002,yl+.002,y)*CSM(.03,.2,as+CSM(.208,.228,x)*.24)};
const W2={
  /* eider heads, after Jouko's six reference pictures (2026-12-20), model and photos side by side: a long, flat-sided wedge. The crown
     peaks over the rear third; from there forehead and bill run down to the tip in ONE straight line, the underside is level, the nape
     square. The head is narrower than it is deep. Half of its length is bill: the lobes reach to a finger's width before the eye.
     Drake: black cap with a clean edge from the nape through the eye, running on under the lobe to a point at the nostril; a thin white
     line splits the rear crown; white cheek, its feathers ending in a point on the bill's side; pale green on the side of the nape and
     down the rear of the neck, a white line through it; ochre-yellow lobes and bill, greyer to the tip, pale nail. */
  eidM:{nail:true,bill:(t,up,sa)=>{const c=CMX(CMX([.5,.35,.055],[.2,.2,.1],CSM(.1,.7,t)),[.27,.26,.2],CSM(.82,.92,t));return up?CMX(c,[.88,.88,.86],CSM(.42,.3,(sa||0)+t*2.2)):c.map(v=>v*.45)},leg:[.4,.42,.3],tail:[.012,.012,.014],under:[.012,.012,.014],
    head:(t,ca,sa,x,y,z,sm,mixc)=>{const W=[.88,.88,.86],B=[.012,.012,.014],as=Math.abs(sa),ye=EIDCAP(x),xf=.1775-.36*(.2345-y);
      let c=mixc(W,mixc([.33,.35,.15],[.4,.48,.24],sm(.2,.222,y)),sm(xf+.0015,xf-.0015,x)*sm(ye+.001,ye-.003,y)*sm(.1,.3,as));   /* green nape patch, olive lower down */
      c=mixc(c,W,sm(.0022,.0006,Math.abs(x-xf+.0075))*sm(ye-.002,ye-.006,y)*.85);                                             /* the white line through it */
      c=mixc(c,B,sm(ye-.002,ye+.002,y)*(1-sm(.166,.154,x)*sm(.3,.1,as)*sm(0,.3,ca)));                       /* cap; a thin white line splits its rear */
      return mixc(c,[.34,.24,.04],EIDLOBE(x,y,as))},
    body:(t,ca,sa,x,y,z,sm,mixc)=>{const W=[.88,.88,.86],B=[.012,.012,.014],P=[.74,.5,.36],as=Math.abs(sa);
      let c=mixc(W,P,sm(.63,.72,t)*sm(.955,.86,t)*sm(.8,.45,ca));                   /* peach-buff breast and lower neck */
      c=mixc(c,mixc([.33,.35,.15],[.4,.48,.24],sm(.95,.985,t)),sm(.935,.975,t)*sm(-.1,.3,ca)*sm(.1,.3,as));   /* the green runs down the rear of the upper neck */
      c=mixc(c,B,sm(.42,.3,ca)*sm(.67,.63,t));c=mixc(c,B,sm(.31,.26,t+ca*.03));       /* black flanks and belly behind the breast, under the white back; black stern */
      return mixc(c,W,sm(.045,.032,Math.hypot(t-.27,(ca-.02)*.11))*sm(.4,.65,as))},  /* the round white patch on the side of the rump */
    wing:(u,v,i,f)=>i<0?(v>.86?[.012,.012,.014]:[.88,.88,.86]):[.015,.015,.017],cov:()=>[.88,.88,.86]},
  /* Duck: the same wedge; grey-buff head and neck, finely dark-streaked, darker on the crown, paler round the bill base; grey lobes and
     bill, pale nail. Body: black crescents and chevrons on warm buff (the feather texture in waterMake), darkest on the back. */
  eidF:{nail:true,bill:(t,up,sa)=>{const c=CMX([.075,.08,.075],[.3,.29,.24],CSM(.82,.92,t));return up?CMX(c,[.2,.15,.1],CSM(.42,.3,(sa||0)+t*2.2)):c.map(v=>v*.6)},leg:[.35,.35,.28],tail:[.12,.07,.035],under:[.12,.07,.035],
    head:(t,ca,sa,x,y,z,sm,mixc)=>{const as=Math.abs(sa),ye=EIDCAP(x),h=Math.sin(x*12989.8+y*78233+as*3719)*43758.5453,b=h-Math.floor(h);   /* streaks as a speckle per vertex: sine bars moire on the mesh */
      let c=mixc([.25,.185,.115],[.075,.052,.034],sm(.35,.85,b)*(.55+.3*sm(ye-.004,ye+.004,y)));c=mixc(c,[.3,.23,.15],sm(.196,.214,x)*sm(ye+.002,ye-.004,y)*.6);
      return mixc(c,[.075,.075,.065],EIDLOBE(x,y,as))},
    body:(t,ca,sa,x,y,z,sm,mixc)=>mixc(mixc([.34,.225,.12],[.24,.15,.08],sm(-.1,.6,ca)),[.26,.2,.13],sm(.84,.93,t)),   /* warm buff, browner on the back, greyer on the neck; the black crescents come from the barred feather texture (waterMake) */
    wing:(u,v,i,f)=>i<0?[.27,.18,.1]:[.07,.045,.028],cov:()=>[.27,.18,.1]},
  gldM:{bill:()=>[.02,.02,.022],leg:[.75,.55,.08],tail:[.03,.03,.033],under:[.85,.85,.84],
    head:(t,ca,sa,x,y,z,sm,mixc)=>{const d=Math.hypot(x-.222,(y-.214)*1.2);return mixc([.01,.028,.018],[.9,.9,.9],sm(.0155,.0095,d)*sm(.25,.45,Math.abs(sa)))},   /* the round white spot between eye and bill, with a blended edge (no saw-tooth) */
    /* the drake's side (photos): black back; a white scapular panel crossed by about six thin black lines slanting down to the rear; a thin
       black line under it; white wing patch and flank below; black wing tips and stern. No bars across the body. */
    body:(t,ca,sa,x,y,z,sm,mixc)=>{const W=[.9,.9,.9],B=[.012,.012,.014];let c=mixc(W,B,Math.max(sm(.42,.56,ca)*sm(.9,.8,t),sm(.5,.72,ca)*sm(.78,.84,t)));return mixc(c,B,sm(.22,.12,t))}   /* the black of the back runs up the hindneck to the head */,
    wing:(u,v,i,f)=>i<0?W2.gldPanel(u,v):[.015,.015,.017],cov:(u,v)=>W2.gldPanel(u,v)},
  gldPanel:(u,v)=>{const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},W=[.9,.9,.9],B=[.012,.012,.014],q=((u-v*.25)/.078)%1,ph=q<0?q+1:q;
    let k=Math.max(sm(.09,.03,v),sm(.5,.6,u));   /* black along the back and toward the tertials */
    k=Math.max(k,sm(.62,.3,Math.abs(ph-.5)*2)*sm(.64,.54,v)*sm(.47,.41,u));   /* the slanting scapular lines; the panel mesh is fine enough (pnu 48 x pnv 20) that one row shifts a line by one column */
    k=Math.max(k,sm(.045,.02,Math.abs(v-.68))*sm(.6,.5,u));   /* the thin line under the panel */
    return[W[0]+(B[0]-W[0])*k,W[1]+(B[1]-W[1])*k,W[2]+(B[2]-W[2])*k]},
  gldF:{bill:(t)=>t>.72?[.75,.6,.05]:[.03,.03,.03],leg:[.7,.55,.1],tail:[.12,.12,.13],under:[.8,.8,.78],
    head:()=>[.13,.055,.025],
    body:(t,ca,sa,x,y,z,sm,mixc)=>{const G=[.2,.21,.23],W=[.82,.82,.8];if(t>.86)return mixc(W,[.13,.055,.025],sm(.92,.97,t));return ca<-.3?W:G},
    wing:(u,v,i,f)=>i<0?(v>.55&&v<.75?[.85,.85,.83]:[.16,.16,.18]):[.04,.04,.045],cov:()=>[.18,.18,.2]},
  grebe:{bill:(t,up)=>up?[.25,.12,.1]:[.55,.28,.24],leg:[.25,.3,.2],tail:[.1,.08,.06],under:[.85,.85,.84],
    head:(t,ca,sa,x,y,z)=>{const as=Math.abs(sa),W=[.86,.86,.85],K=[.02,.018,.018],side=CSM(.18,.4,as);let c=W;
      /* the ruff (tippets): orange-chestnut behind the white face, deepening to a black rim at its rear and lower edge */
      const rf=CSM(.147,.139,x)*CSM(.2635,.2585,y+(x-.12)*.12);c=CMX(c,[.62,.27,.06],rf);c=CMX(c,[.4,.13,.03],rf*CSM(.134,.122,x));
      c=CMX(c,K,rf*Math.max(CSM(.121,.109,x),CSM(.237,.226,y)*CSM(.142,.13,x)));
      c=CMX(c,K,CSM(.2585,.2625,y+(x-.12)*.12)*CSM(-.1,.15,ca));                                  /* black crown from the forehead back */
      return CMX(c,K,side*CSM(.150,.153,x)*CSM(.0022,.0008,Math.abs(y-.2545-(x-.152)*-.25)))},     /* the dark line from the eye to the gape */
    body:(t,ca,sa,x,y,z,sm,mixc)=>{if(y>.14)return ca>.35?[.06,.05,.04]:[.86,.86,.85];if(ca>.3)return[.09,.07,.055];if(ca>-.3)return[.30,.18,.10];return[.86,.86,.85]},
    wing:(u,v,i,f)=>i<0?[.10,.075,.055]:[.06,.05,.04],cov:()=>[.09,.07,.055]},
  swan:{bill:(t,up)=>t>.93||t<.05?[.012,.012,.014]:[.88,.2,.025],leg:[.02,.02,.022],tail:[.88,.88,.86],under:[.86,.86,.84],
    head:(t,ca,sa,x,y,z,sm,mixc)=>{const yu=.772-(x-.416)*.1,yl=.766-(x-.416)*.62,f=Math.max(sm(.451,.458,x),sm(.411,.42,x)*sm(yu+.003,yu-.003,y)*sm(yl-.004,yl+.003,y)*sm(.15,.35,Math.abs(sa)));return mixc([.9,.9,.88],[.012,.012,.014],f)},   /* black lores from the eye to the bill, blended edges */body:()=>[.88,.88,.86],wing:()=>[.86,.86,.84],cov:()=>[.88,.88,.86]}};
const SWANP=-.38;   /* a mute swan at ease carries the bill pointing down, about 25 degrees below level, on an S-curved neck (photo cut-outs, posture audit) */
function waterMake(kind){let S;
  if(kind==='eidM'||kind==='eidF'){/* the eider is its own from-scratch model (blk_EI.js) */const m=eiderModel(kind==='eidM'?'M':'F');scene.add(m.g);m.g.userData.eider=m;if(self.__EIDPOSE)m.pose(self.__EIDPOSE);
    return{m,S:{k:1},kind,eid:true,goo:false,x:0,z:0,yaw:Math.random()*6.3,st:'swim',t:5+Math.random()*30,y:SEA,wl:0}}
  {const sk={gldM:['goldeneye','M'],gldF:['goldeneye','F'],swan:['swan','M'],grebe:SKB.grebe&&['grebe','M']}[kind];if(sk&&!self.__OLDBIRDS){/* one-skin birds (blk_OS.js) */const m=skModel(SKB[sk[0]],sk[1]);scene.add(m.g);m.g.userData.eider=m;if(self.__EIDPOSE)m.pose(self.__EIDPOSE);
    return{m,S:{k:1},kind,eid:true,sk:true,goo:false,x:0,z:0,yaw:Math.random()*6.3,st:'swim',t:5+Math.random()*30,y:SEA,wl:0}}}
  if(kind==='eidM'||kind==='eidF'||kind==='eidD')S=BSPEC.duck({k:kind==='eidD'?.36:1.22,col:kind==='eidD'?{...W2.eidF,body:()=>[.05,.045,.04],head:()=>[.06,.05,.045]}:W2[kind],...(kind==='eidD'?{}:{headS:1.15,len:.87,deep:[1.06,1.6,1]}),...(kind==='eidF'?{pnu:48,pnv:12,noCov:true}:{}),hlo:kind==='eidD'?0:1.4,billX0:.226,billL:.054,billH:.031,billLow:.42,billTaperH:.9,billW:.012,billTaper:.5,gapeY:.204,gapeDrop:.0105,eye:[.191,.240],lo:kind==='eidD'?.35:.6,
    headUp:.014,headBack:.045,neckN:5,neckTop:[[.094,.137,.062,.056,.058],[.112,.146,.052,.044,.052],[.120,.165,.042,.039,.040],[.121,.186,.036,.044,.034],[.121,.205,.031,.047,.031],[.121,.222,.026,.036,.027],[.122,.238,.019,.021,.021]],muzzle:.18,noFill:true,
    head:[[.153,.226,.016,.018,.022],[.158,.226,.025,.031,.033],[.166,.226,.028,.036,.036],[.178,.226,.0285,.036,.036],[.190,.2255,.0275,.0355,.0355],[.201,.2215,.025,.0335,.0315],[.213,.2165,.021,.0285,.0265],[.226,.2115,.016,.0235,.0205]]});   /* second look: the crown is high and domed over the rear of the head, the nape full */
  else if(kind==='gldM'||kind==='gldF')S=BSPEC.duck({k:.86,col:W2[kind],...(kind==='gldM'?{pnu:48,pnv:20,noCov:true}:{}),headBack:.03,headS:1.2,len:.85,deep:[1.05,1.4,1],billL:.036,billH:.0135,billW:.0095,billTaper:.45,billTaperH:.72,iris:0xf0d020,lo:.6,eye:[.208,.247],
    /* a goldeneye's head (photos, looked at three times): a tall triangle. The apex is mid-head, a little behind the eye; the forehead is one straight
       slope from the apex down onto the short deep bill; the back falls steeply, slightly puffed, to a thin nape. The eye sits high, near the forehead line */
    head:[[.146,.203,.019,.021,.015],[.153,.215,.027,.035,.026],[.165,.229,.031,.037,.029],[.181,.233,.032,.045,.03],[.193,.233,.031,.0475,.03],[.203,.232,.029,.0425,.028],[.213,.229,.026,.0345,.026],[.223,.226,.0215,.0245,.021],[.231,.221,.0165,.0185,.0155],[.2355,.2175,.0125,.0135,.011]]});
  else if(kind==='grebe')S=BSPEC.lneck({k:1,col:W2.grebe,lo:.6,
    body:[[-.17,.09,.01,.01,.01],[-.15,.095,.035,.032,.03],[-.11,.1,.055,.05,.048],[-.05,.103,.062,.056,.055],[.01,.104,.06,.054,.054],[.06,.106,.05,.046,.046],[.09,.112,.036,.034,.033],[.105,.125,.026,.024,.024]],   /* higher, rounder back after photos of swimming birds */
    neck:[[.112,.15,.022,.022,.022],[.115,.18,.017,.0175,.017],[.117,.21,.0142,.0146,.0142],[.119,.233,.013,.013,.013]],neckP:[.119,.238],   /* slender neck, head with its ruff about twice as deep (photos) */
    head:[[.100,.236,.012,.014,.017],[.110,.243,.0245,.0225,.030],[.122,.247,.0275,.0225,.033],[.133,.2505,.026,.0215,.029],[.143,.254,.0215,.0205,.0195],   /* the ruff: the rear of the head is deep and wide, hanging over the top of the neck */[.155,.253,.016,.016,.014],[.165,.25,.011,.011,.01],[.171,.248,.007,.007,.006]],
    bx:.172,bl:.05,by:.247,bdrop:.003,hu:t=>.0045*(1-.75*t),hl:t=>.0035*(1-.8*t),wu:t=>.0035*(1-.75*t),eye:[.152,.258,.0035],iris:0xc01010,
    wtop:[[.05,.142],[.02,.149],[-.03,.151],[-.08,.147],[-.12,.138],[-.15,.124]],wbot:[[.055,.1],[.04,.09],[0,.082],[-.05,.08],[-.1,.085],[-.145,.095]],tailAt:[-.165,.092],tailL:.02,tailW:.01,tailN:8,legX:-.13});
  else S=BSPEC.lneck({k:1,col:{...W2.swan,head:(t,ca,sa,x,y,z,sm,mixc)=>W2.swan.head(t,ca,sa,x+.022,y,z,sm,mixc)},lo:.55,tuck:false,   /* head and upper neck .022 further back than first drawn: the paint follows */
    body:[[-.44,.26,.02,.02,.02],[-.41,.27,.09,.1,.09],[-.34,.26,.16,.2,.16],[-.22,.245,.2,.235,.19],[-.07,.235,.21,.22,.18],[.08,.235,.2,.19,.17],[.18,.24,.172,.152,.152],[.25,.256,.138,.125,.128],[.3,.288,.108,.098,.102]],   /* high rounded back rising to the rear, the wings arched over it, tail cocked */
    neck:[[.335,.33,.086,.078,.082],[.36,.375,.07,.065,.067],[.372,.415,.058,.056,.056],[.375,.455,.05,.05,.05],[.343,.51,.047,.047,.047],[.296,.57,.044,.044,.044],[.277,.63,.042,.042,.042],[.288,.692,.04,.04,.04],[.325,.737,.036,.036,.036]],neckP:[.328,.742],   /* neck about 7-8 cm thick, head 8 cm deep: the bill as long as the rest of the head */
    head:[[.284,.733,.024,.019,.03],[.304,.738,.0385,.0355,.04],[.323,.744,.0425,.044,.0415],[.342,.75,.043,.045,.041],[.372,.757,.043,.044,.04],[.400,.753,.038,.037,.035],[.422,.744,.031,.03,.029],[.439,.7365,.0235,.024,.0225],[.446,.734,.02,.0215,.019]],   /* the back of the head wraps the top of the neck (no slit at the nape); the forehead slopes down to the bill */
    bx:.438,bl:.095,by:.733,bdrop:.012,hu:t=>.026*(1-.6*t),hl:t=>.014*(1-.5*t),wu:t=>.02*(1-.3*t),eye:[.394,.768,.006],eyeSink:.6,
    wtop:[[.07,.39],[.02,.415],[-.06,.435],[-.16,.448],[-.26,.448],[-.35,.425],[-.43,.385]],wbot:[[.08,.3],[.06,.25],[0,.22],[-.1,.21],[-.2,.22],[-.3,.25],[-.41,.3]],tailAt:[-.43,.27],tailRest:1.3,tailL:.14,tailW:.04,tailN:18,legX:-.08});
  if(kind==='eidD'){const m=birdModel(S);return birdBake(m,{noLegs:true,far:true})}
  const m=birdEyesToBill(birdModel(S));
  if(kind==='eidF'){/* the duck is closely barred dark brown all over (photos). Bars a centimetre apart cannot be vertex colours on this mesh (they moire), so her
       body gets the feather texture with wavy dark bars drawn over it: one more material, no more triangles */
    const M=birdMats();if(!WATER.barM){
      /* each feather: a black crescent inside the buff fringe and a black chevron at its centre; rows staggered and jittered, so the
         bars break and join as on the bird, never even stripes. Drawn shifted nine times so the tile wraps. */
      const bars=(base,NR,NC,seed)=>{const src=base.map.image,w=src.width,h=src.height,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(src,0,0);
        g.globalCompositeOperation='multiply';let sd=seed;const rn=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296};const cw=w/NC,ch=h/NR;g.strokeStyle='rgb(56,40,29)';g.lineCap='round';
        for(let r=0;r<NR;r++)for(let q=0;q<NC;q++){const cx=(q+(r&1?.5:0)+(rn()-.5)*.3)*cw,cy=(r+.5+(rn()-.5)*.36)*ch,rx=cw*(.5+rn()*.16),ry=ch*(.42+rn()*.22),lw=ch*(.26+rn()*.12),tl=(rn()-.5)*.34;
          for(const ox of [-w,0,w])for(const oy of [-h,0,h]){g.save();g.translate(cx+ox,cy+oy);g.rotate(tl);g.lineWidth=lw;g.beginPath();g.ellipse(0,-ry*.5,rx,ry,0,.1*Math.PI,.9*Math.PI);g.stroke();
            g.lineWidth=lw*.7;g.beginPath();g.moveTo(-rx*.34,-ry*.1);g.lineTo(0,ry*.16);g.lineTo(rx*.34,-ry*.1);g.stroke();g.restore()}}
        const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.copy(base.map.repeat);t.colorSpace=base.map.colorSpace;t.anisotropy=8;const mt=base.clone();mt.map=t;return mt};
      WATER.barM=bars(M.feather,3,2,11);WATER.barF=bars(M.flight,10,4,5)}   /* the folded wing (scapulars, coverts) gets the same marks, smaller: its texture is laid coarser */
    m.g.traverse(o=>{if(o.isMesh&&(o.material===M.feather||o.material===M.flight)){let a=o.parent,inHead=false;while(a){if(a===m.headG)inHead=true;a=a.parent}if(!inHead)o.material=o.material===M.feather?WATER.barM:WATER.barF}})}
  for(const l of m.legs)l.visible=false;m.g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(m.g);
  if(kind==='swan')m.headG.rotation.z=SWANP;
  if(m.setRelax&&self.__RELAX)m.setRelax(self.__RELAX);
  const wl=floatY(m,{eidM:.25,eidF:.27,gldM:.32,gldF:.32,grebe:.42,swan:.27}[kind]??.36);
  return{m,S,kind,goo:false,x:0,z:0,yaw:Math.random()*6.3,st:'swim',t:5+Math.random()*30,y:SEA,wl}}
const WATER={list:[],built:false,brood:[]};
function waterBuild(){WATER.built=true;try{const mo=MONTH(),c=COLONY.c,spot=(r0,r1,shallow)=>{for(let n=0;n<300;n++){const a=Math.random()*6.3,r=r0+Math.random()*(r1-r0),x=c[0]+Math.cos(a)*r,z=c[1]+Math.sin(a)*r*1.2;const sb=isWater(x,z)?seabed(x,z).y:0;if(isWater(x,z)&&colIslF(x,z)<-.6&&sb<SEA-.8&&(!shallow||sb>SEA-5))return[x,z]}return[c[0]-50,c[1]+20]};
    const add=(kind,p,lead)=>{const b=waterMake(kind);b.x=p[0]+(Math.random()-.5)*3;b.z=p[1]+(Math.random()-.5)*3;b.home=p;b.lead=lead||null;WATER.list.push(b);return b};
    /* eiders: a party of drakes offshore; the ducks with a crèche of ducklings near the shore (late May to July) */
    {const p=spot(60,220);const n=3+((Math.random()*6)|0);let L=null;for(let i=0;i<n;i++){const b=add('eidM',p,L);if(!L)L=b}if(Math.random()<.5)add('eidF',p,L)}
    {const p=spot(18,90,true),nf=2+((Math.random()*2)|0);let L=null;for(let i=0;i<nf;i++){const b=add('eidF',p,L);if(!L)L=b}
      if(mo>=4&&mo<=6){/* ducklings: one baked model, instanced */const D=waterMake('eidD'),n=8+((Math.random()*10)|0),mk=(g,mat)=>{if(!g)return null;const im=new THREE.InstancedMesh(g,mat,n);im.castShadow=true;im.frustumCulled=false;scene.add(im);return im};
        WATER.dmesh=['fe','fl','ba'].map(k=>mk(D.body[k],D.mats[k])).filter(Boolean);for(let i=0;i<n;i++)WATER.brood.push({x:p[0]+(Math.random()-.5)*4,z:p[1]+(Math.random()-.5)*4,yaw:Math.random()*6.3,st:'swim',t:Math.random()*10,lead:WATER.list.find(b=>b.kind==='eidF'&&b.home===p)})}}
    {const p=spot(30,160);const f=add('gldF',p);add('gldM',p,f);if(Math.random()<.4)add('gldF',spot(30,200))}
    if(mo>=3&&mo<=9){const p=spot(30,150);const a=add('grebe',p);add('grebe',p,a).pair=a}
    {const p=spot(25,160,true);const a=add('swan',p);add('swan',p,a)}
  }catch(e){console.warn('water birds',e);report&&report('water birds: '+e.message)}}
function waterUpdate(dt){if(!WATER.built){if(!TER||!WMASK)return;if(Math.hypot(camera.position.x-COLONY.c[0],camera.position.z-COLONY.c[1])<1500)waterBuild();return}
  const tt=performance.now()/1000,cp=camera.position;
  for(const d of WATER.list){const g=d.m.g,dist=Math.hypot(cp.x-d.x,cp.z-d.z);g.visible=d.st!=='under'&&dist<(BINO.on?1500:500);d.t-=dt;const sw=d.kind==='swan',gr=d.kind==='grebe',eid=d.kind.startsWith('eid');
    const dP=Math.hypot(Pl.x-d.x,Pl.z-d.z),inW=isWater(Pl.x,Pl.z),thr=dP<(inW?(sw?12:30):(sw?5:12))&&(inW||Math.abs(Pl.v||0)>2.5);
    if(d.land){g.visible=dist<(BINO.on?1500:500);eiderAshore(d,dt,dP<(inW?30:9)&&(inW||Math.abs(Pl.v||0)>1.2),tt);continue}
    if(thr&&d.st!=='under'&&d.st!=='dive'){if(!sw&&dP<(gr?10:7)){d.st='dive';d.t=.6;d.flee=1}else{d.swm=d.swm||{v:0,tv:0,ty:d.yaw,tt:0};d.swm.ty=Math.atan2(-(d.z-Pl.z),d.x-Pl.x);d.swm.tv=sw?.5:.7;d.swm.tt=2;d.st='swim'}}
    let pitch=0,dy=0,headY=0,headP=0;const L=d.lead,home=L?[L.x,L.z]:d.home,rr=L?(eid&&d.kind==='eidM'?6:2.5):80;
    switch(d.st){
      case'swim':{swimStep(d,dt,{v:sw?.3:gr?.35:.28,home,r:rr,rest:gr?.3:.5,sp:sw?'swan':gr?'grebe':eid?'eider':'duck'});headY=Math.sin(tt*.4+d.x)*.4;
        if(d.t<=0){const r=Math.random();if(sw){d.st=r<.55?'upend':'swim';d.t=r<.55?6+Math.random()*12:10+Math.random()*30}else if(gr&&d.pair&&r<.15){d.st='court';d.t=6+Math.random()*6}else if(eid&&r<.3){d.st='rest';d.t=20+Math.random()*60}else{d.st='dive';d.t=.6}}break}
      case'rest':{swimStep(d,dt,{v:.1,home,r:rr,rest:.95,sp:sw?'swan':gr?'grebe':eid?'eider':'duck'});headY=2.7;headP=-.3;if(d.t<=0){d.st='swim';d.t=10+Math.random()*30}break}
      case'upend':{/* swan feeding: tail up, neck under */pitch=-1.15*Math.min(1,(d.t>0?1:0));dy=-.05;if(d.t<=0){d.st='swim';d.t=10+Math.random()*30}break}
      case'court':{/* grebe pair face to face, shaking heads */const P=d.pair;if(P){const a=Math.atan2(-(P.z-d.z),P.x-d.x);let dd=((a-d.yaw+Math.PI*3)%(Math.PI*2))-Math.PI;d.yaw+=clamp(dd,-dt,dt);P.st='court';P.t=Math.max(P.t,d.t);}headY=Math.sin(tt*9)*.6;if(d.t<=0)d.st='swim';break}
      case'dive':{const u=1-d.t/.6;pitch=-1.3*u;dy=(gr?.05:.07)*Math.sin(Math.min(1,u*1.6)*Math.PI)-.25*u*u;d.x+=Math.cos(d.yaw)*dt*.8;d.z-=Math.sin(d.yaw)*dt*.8;if(u>.5&&!d.spl){d.spl=1;try{if(!RIP.m.length)ripInit();ripAdd(d.x,d.z,.08,.5,.8,.3)}catch(e){}}
        if(d.t<=0){d.st='under';d.spl=0;d.t=d.flee?8+Math.random()*8:gr?15+Math.random()*15:eid?20+Math.random()*30:12+Math.random()*18;d.flee=0}break}
      case'under':{const v=gr?1.1:.8;let nx=d.x+Math.cos(d.yaw)*dt*v,nz=d.z-Math.sin(d.yaw)*dt*v;if(!isWater(nx,nz)||colIslF(nx,nz)>-.5||seabed(nx,nz).y>SEA-.5){d.yaw+=Math.PI*.7;nx=d.x;nz=d.z}d.x=nx;d.z=nz;if(d.t<=0){d.st='surf';d.t=.5;try{if(!RIP.m.length)ripInit();ripAdd(d.x,d.z,.06,.4,.7,.25)}catch(e){}}break}
      case'surf':{dy=-.1*d.t/.5;if(d.t<=0){d.st='swim';d.t=6+Math.random()*20}break}}
    const s2=d.st==='under'?0:rideSwell(d,tt,dt,.9);g.rotation.order='YXZ';g.position.set(d.x,SEA-d.wl*(d.S.k||1)/(d.S.k||1)+s2+dy,d.z);g.rotation.set(d.rr||0,d.yaw,(d.rp||0)+pitch);
    if(d.sk)skLife(d,dt,thr);else if(d.eid)eiderLife(d,dt,thr);else if(!sw&&!gr)duckRelax(d,dt,.28,thr);const hg=d.m.headG;hg.rotation.y+=(headY-hg.rotation.y)*Math.min(1,dt*3);hg.rotation.z+=(headP+(sw?SWANP:0)-hg.rotation.z)*Math.min(1,dt*4);
    if(BINO.on)birdBino(sw?'mutswa':gr?'grcgre':eid?'eider':'golden',d.x,SEA+.2,d.z);voiceTick(d,sw?'mutswa':gr?'grcgre':eid?'eider':'golden',dt,thr,d.x,SEA+.2,d.z)}
  /* the ducklings: bunched round the ducks, dashing after insects, bobbing, diving for a second or two */
  if(WATER.dmesh&&WATER.brood.length){const dm=new THREE.Object3D();WATER.brood.forEach((b,i)=>{const L=b.lead;if(L){swimStep(b,dt,{v:.45,home:[L.x,L.z],r:1.6,sp:'chick'});}const y=SEA-.03+rideSwell(b,tt,dt,1);dm.position.set(b.x,y,b.z);dm.rotation.set(b.rr||0,b.yaw,b.rp||0,'YXZ');dm.updateMatrix();for(const im of WATER.dmesh)im.setMatrixAt(i,dm.matrix)});
    for(const im of WATER.dmesh){im.count=WATER.brood.length;im.instanceMatrix.needsUpdate=true;im.visible=Math.hypot(cp.x-WATER.brood[0].x,cp.z-WATER.brood[0].z)<400}}}
if(/test/.test(location.hash))window.__WB=WATER;
