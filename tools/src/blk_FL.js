/* ================= how birds fly: one wingbeat model for every flying bird =================
   After radar, wind-tunnel and field studies (Bruderer et al. 2010, Ibis 152; Pennycuick 1990/2001, J Exp Biol; Tobalske & Dial 1996) and
   slow-motion film of gulls in Helsinki (Wikimedia Commons, "Slow motion view of birds in Finland diving to eat chips"):
   - Wingbeat rates in cruising flight: big gulls 2.7-3 Hz, common gull ~3.1, black-headed gull ~3.4, common tern ~3.3, great cormorant ~5.1,
     crows ~3.9, jackdaw ~4.6, feral pigeon ~6, waders 5-11, small passerines 12+.
   - The downstroke takes a little more than half the cycle (gulls ~55 %). The wing comes down fully spread, the leading edge turned down
     (pronated); the hand lags behind the arm, so the wing bends up at the start of the downstroke and down at its end: a wave runs out
     along the wing.
   - The upstroke is a recovery: the wrist flexes and the hand is drawn back and in, the arm rises first and the hand flicks up after it,
     the wing supinated. Broad-winged corvids fold the hand hard on every upstroke ("rowing"); gulls flex less in fast cruising flight and a
     lot in slow flight.
   - The body rises and falls a few centimetres each beat (most in terns, the "bouncing" flight).
   - Gulls flap-glide and soar a great deal; in a glide the arm is raised a little and the hand drooped (the gull's shallow M), in a fast glide
     the hands are swept right back. Crows mostly flap steadily, gliding only briefly when coming down. Cormorants flap almost without pause.
   - Slow flight, take-off, hovering and landing: much bigger strokes (the wings almost meeting overhead), the hand folded hard on the
     upstroke, the body pitched up, the tail fanned (in the film the gulls hang with the body steep and the feet lowered). */
const FLAP={
  /* hz: beats a second; d: downstroke share; up/dn: arm elevation at the top/bottom (rad); lag: the hand behind the arm (cycles); ha: the hand's
     extra amplitude; fold: hand flexion at mid-upstroke; af: the arm drawn back on the upstroke; tw: twist; bob: body heave (m);
     gl: glide pose, so: soaring pose {e arm elevation, he hand elevation, s arm sweep, f hand fold}; fg: mean seconds of flapping and gliding */
  bhgul:{hz:3.4,d:.55,up:.82,dn:-.55,lag:.1,ha:.32,fold:.65,af:.2,tw:.2,bob:.014,gl:{e:.12,he:-.16,s:-.05,f:.3},so:{e:.15,he:-.05,s:.04,f:.06},fg:[3.5,2]},
  comgul:{hz:3.1,d:.55,up:.75,dn:-.52,lag:.1,ha:.3,fold:.62,af:.2,tw:.2,bob:.014,gl:{e:.13,he:-.16,s:-.05,f:.3},so:{e:.16,he:-.05,s:.04,f:.06},fg:[3,3]},
  hergul:{hz:2.8,d:.55,up:.68,dn:-.5,lag:.1,ha:.28,fold:.62,af:.2,tw:.18,bob:.016,gl:{e:.14,he:-.18,s:-.06,f:.32},so:{e:.17,he:-.06,s:.05,f:.05},fg:[3,4.5]},
  comter:{hz:3.3,d:.5,up:.9,dn:-.65,lag:.12,ha:.35,fold:.6,af:.15,tw:.22,bob:.045,gl:{e:.1,he:-.1,s:-.08,f:.35},so:{e:.12,he:-.04,s:0,f:.15},fg:[6,1]},
  cormor:{hz:5.1,d:.52,up:.55,dn:-.5,lag:.06,ha:.2,fold:.32,af:.1,tw:.15,bob:.01,gl:{e:.02,he:-.06,s:0,f:.1},so:{e:.04,he:-.02,s:.02,f:.05},fg:null},
  hoocro:{hz:3.9,d:.5,up:.72,dn:-.7,lag:.08,ha:.25,fold:.8,af:.25,tw:.22,bob:.016,gl:{e:.06,he:-.03,s:0,f:.08},so:{e:.1,he:.02,s:.05,f:0},fg:[9,.9]},
  oyst:{hz:5,d:.52,up:.45,dn:-.48,lag:.07,ha:.2,fold:.25,af:.1,tw:.15,bob:.008,gl:{e:.02,he:-.1,s:-.1,f:.3},so:{e:.05,he:-.05,s:0,f:.1},fg:null},
  sand:{hz:11,d:.5,up:.35,dn:-.5,lag:.05,ha:.15,fold:.12,af:.05,tw:.12,bob:.006,gl:{e:-.22,he:-.22,s:-.05,f:.2},so:{e:-.2,he:-.2,s:0,f:.15},fg:[.7,.6]},
  redsh:{hz:6,d:.5,up:.6,dn:-.55,lag:.07,ha:.22,fold:.35,af:.12,tw:.15,bob:.01,gl:{e:.05,he:-.12,s:-.1,f:.3},so:{e:.05,he:-.05,s:0,f:.1},fg:[2,.5]},
  /* tervapääsky: stiff scythe wings, flickering bursts (7.6 Hz on radar), flapping only ~25 % of the time with little wrist flexion, then long glides with the hands swept back;
     haarapääsky: deep beats, the wrist flexed hard on the upstroke, swoops on half-folded wings (Henningsson et al. 2008-2009; Park et al. 2001) */
  comswi:{hz:7.6,d:.52,up:.55,dn:-.45,lag:.04,ha:.12,fold:.22,af:.06,tw:.12,bob:.004,gl:{e:.04,he:-.03,s:-.12,f:.45},so:{e:.06,he:0,s:-.05,f:.3},fg:null},
  barswa:{hz:7.5,d:.5,up:.85,dn:-.7,lag:.07,ha:.2,fold:.8,af:.2,tw:.2,bob:.008,gl:{e:.08,he:-.04,s:-.2,f:.55},so:{e:.1,he:0,s:-.1,f:.35},fg:null},
  wheat:{hz:13,d:.5,up:.9,dn:-.7,lag:.06,ha:.2,fold:.7,af:.2,tw:.2,bob:.01,gl:{e:.1,he:0,s:-.4,f:1.1},so:{e:.1,he:0,s:-.4,f:1.1},fg:[.35,.12]}};
const FLAPQ={a:new THREE.Quaternion(),b:new THREE.Quaternion(),c:new THREE.Quaternion(),X:new THREE.Vector3(1,0,0),Y:new THREE.Vector3(0,1,0),Z:new THREE.Vector3(0,0,1)};
/* the flex-glide (hands swept right back, fast) and the dive (wings tucked back along the body) */
const FLAPX={flex:{e:.04,he:-.04,s:-.28,f:.75},dive:{e:.32,he:.15,s:-.55,f:1.25}};
/* advance bird b's wingbeat by h seconds in a mode (flap, climb, take, land, hover, glide, soar, flex, dive) and give the pose:
   {e,he,s,f,tw,ht} for the wings, y (heave, m) and bp (extra body pitch) for the body */
function flapPose(sp,b,h,mode,P){const F=FLAP[sp]||FLAP.bhgul;P=P||b._fp||(b._fp={});
  /* natural variation (owner 2026-12-20): every bird its own beat rate, stroke depth, wrist fold and heave (a few percent either way, a
     little more in its size), and each beat a touch different from the last */
  const V=b.fv||(b.fv={hz:1+(Math.random()-.5)*.16,a:1+(Math.random()-.5)*.18,f:1+(Math.random()-.5)*.25,y:1+(Math.random()-.5)*.4,s:1+(Math.random()-.5)*.1,j:1,ja:1});
  let hz=F.hz*V.hz*V.j,A=V.a*V.ja,fo=F.fold*V.f,bp=0;
  if(mode==='climb'){hz*=1.12;A=1.18;fo*=1.15;bp=.12}else if(mode==='take'){hz*=1.3;A=1.5;fo=Math.max(fo*1.6,.95);bp=.35}else if(mode==='land'||mode==='hover'){hz*=1.25;A=1.45;fo=Math.max(fo*1.5,.9);bp=mode==='land'?.6:.5}
  const gl=mode==='glide'||mode==='soar'||mode==='flex'||mode==='dive';if(b.gw===undefined){b.gw=gl?1:0;b.wph=Math.random()}
  b.gw+=((gl?1:0)-b.gw)*Math.min(1,h*(mode==='dive'?9:4.5));if(b.gw<.97||!gl){b.wph+=h*hz;if(b.wph>=1){b.wph%=1;V.j=1+(Math.random()-.5)*.08;V.ja=1+(Math.random()-.5)*.1}}
  const p=b.wph,d=F.d,mid=(F.up+F.dn)/2,half=(F.up-F.dn)/2*A;
  const E=q=>{q=((q%1)+1)%1;return q<d?mid+half*Math.cos(Math.PI*q/d):mid-half*Math.cos(Math.PI*(q-d)/(1-d))};
  const e=E(p),eh=mid+(E(p-F.lag)-mid)*(1+F.ha),dn=p<d?Math.sin(Math.PI*p/d):0,uq=p>=d-.04?Math.min(1,(p-d+.04)/(1-d+.02)):0,up=Math.pow(Math.sin(Math.PI*uq),1.2);
  let fe=e,fhe=(eh-e)*(1-.6*up),fs=.06*dn-F.af*up*A,ff=fo*up+.04,ftw=-F.tw*dn*A+F.tw*.6*up,fht=-F.tw*1.5*dn*A+F.tw*.9*up;
  const G=mode==='soar'?F.so:mode==='flex'?FLAPX.flex:mode==='dive'?FLAPX.dive:F.gl,w=b.gw;
  P.e=fe+(G.e-fe)*w;P.he=fhe+(G.he-fhe)*w;P.s=fs+(G.s-fs)*w;P.f=ff+(G.f-ff)*w;P.tw=ftw*(1-w);P.ht=fht*(1-w)+(mode==='soar'?.04:0)*w;
  P.s0=V.s;P.y=F.bob*A*V.y*Math.cos(2*Math.PI*(p-d-.25))*(1-w);P.bp=bp;return P}
/* speed variation (owner 2026-12-20, "in speed especially"): each bird its own pace (+-12 %), and it wanders over seconds (+-10 %)
   as a real bird speeds up, eases off, meets a gust */
function flySpd(b){const t=performance.now()*.001;if(b.sv===undefined){b.sv=1+(Math.random()-.5)*.24;b.sp1=Math.random()*6.3;b.sp2=Math.random()*6.3}
  return b.sv*(1+.07*Math.sin(t*.37+b.sp1)+.04*Math.sin(t*1.3+b.sp2))}
/* flap-gliding: true while the bird should be gliding (alternating spells, mean lengths from FLAP[sp].fg) */
function flapGlide(sp,b,h){const F=FLAP[sp];if(!F||!F.fg)return false;if(b.fgT===undefined){b.fgG=Math.random()<.4;b.fgT=Math.random()*F.fg[b.fgG?1:0]}
  if((b.fgT-=h)<=0){b.fgG=!b.fgG;b.fgT=F.fg[b.fgG?1:0]*(.4+Math.random()*1.2)}return b.fgG}
/* the arm's and hand's rotations for side sd (+1 right, -1 left) into qa and qh: twist about the span, then elevation about the body's long
   axis, then sweep about the vertical (the hand: fold back at the wrist) */
function wingQ(P,sd,qa,qh){const Q=FLAPQ;
  qa.setFromAxisAngle(Q.Y,sd*P.s).multiply(Q.a.setFromAxisAngle(Q.X,-sd*P.e)).multiply(Q.b.setFromAxisAngle(Q.Z,P.tw));
  qh.setFromAxisAngle(Q.Y,-sd*P.f).multiply(Q.a.setFromAxisAngle(Q.X,-sd*P.he)).multiply(Q.b.setFromAxisAngle(Q.Z,P.ht))}
/* for birds drawn as objects: the wing groups (root at the shoulder, userData.hand at the wrist) */
function wingSet(wings,P){wings.forEach((w,i)=>{const sd=i?1:-1;wingQ(P,sd,w.quaternion,w.userData.hand.quaternion)})}

/* ================= flying crows and gulls over the whole city =================
   A small pool of birds flies about wherever you are: hooded crows crossing the streets and parks from roof to tree on steady rowing
   beats, a pair now and then; herring gulls and common gulls over the shores, harbours and the sea, flap-gliding and circling up on the
   wind; black-headed gulls in loose groups. They keep above the roofs (a coarse grid of building tops). Birds you come at quickly on the
   ground fly up and away, and now and then one comes in and lands where a bird is about to sit. Cheap: every species is one instanced
   body (no legs, a low-poly bake) and four instanced wing parts, so ~20 birds cost 28 draw calls at most and a few thousand triangles. */
window.__FLY=null;const FLY={built:false,sp:{},list:[],grid:null,gs:12,t:0,qa:new THREE.Quaternion(),qh:new THREE.Quaternion(),q:new THREE.Quaternion(),e:new THREE.Euler(0,0,0,'YXZ'),m4:new THREE.Matrix4(),m5:new THREE.Matrix4(),m6:new THREE.Matrix4(),v:new THREE.Vector3(),one:new THREE.Vector3(1,1,1),sc:new THREE.Vector3(1,1,1)};
/* n: how many at fast/high/ultra; v: cruising speed (m/s); alt: height above ground or water; sea: share of time over water; group: flock size */
const FLYSP={hergul:{n:[2,4,5],v:[9,12],alt:[10,60],sea:.8,group:[1,2],voice:'hergul'},
  comgul:{n:[1,3,4],v:[8,11],alt:[8,40],sea:.7,group:[1,2],voice:'comgul'},
  bhgul:{n:[2,3,5],v:[7,10],alt:[6,30],sea:.6,group:[2,4],voice:'bhgul'},
  hoocro:{n:[2,4,6],v:[9,12],alt:[9,28],sea:.05,group:[1,2],voice:'hoocro'}};
/* open wings of the city birds */
WINGS.hergul={La:.27,Lh:.37,ax0:.025,ax1:0,ca0:.17,ca1:.16,ch0:.16,sweep:.3,camb:.06,
  col:(p,u,v)=>{const G=[.42,.45,.50],W=[.9,.91,.92],B=[.03,.03,.035];if(p==='arm')return v>.85?W:G;if(u>.9&&v>.25&&v<.55)return W;if(u>.68&&v<.75)return B;return v>.85?W:G}};
WINGS.comgul={La:.22,Lh:.31,ax0:.02,ax1:0,ca0:.145,ca1:.135,ch0:.135,sweep:.3,camb:.06,
  col:(p,u,v)=>{const G=[.29,.32,.36],W=[.9,.91,.92],B=[.025,.025,.03];if(p==='arm')return v>.82?W:G;if(u>.86&&v>.2&&v<.6)return W;if(u>.62&&v<.8)return B;return v>.82?W:G}};
WINGS.hoocro={La:.2,Lh:.25,ax0:.02,ax1:0,ca0:.155,ca1:.15,ch0:.15,sweep:.12,camb:.05,np:5,fu:.62,
  col:(p,u,v)=>p==='prim'?[.016,.016,.02]:[.022,.022,.028]};
/* the flying hooded crow: the corvid shape (the jackdaw's and magpie's) at crow size, grey with a black head, bib, wings and tail */
function flyCrowSpec(){const GR=[.15,.15,.155],BK=[.016,.016,.02],sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
  return Object.assign(BSPEC.corvid({k:1,bl:1,bd:1,tl:1,iris:0x140c08,bodyCol:(t,ca,sa)=>{const bib=sm(.62,.76,t)*sm(.25,-.2,ca),neck=sm(.88,.95,t);const k=Math.max(bib,neck);return[GR[0]+(BK[0]-GR[0])*k,GR[1]+(BK[1]-GR[1])*k,GR[2]+(BK[2]-GR[2])*k]},
    headCol:()=>BK,wingCol:()=>BK,covCol:()=>BK,scapCol:()=>GR,tailCol:()=>BK,under:GR,thigh:GR}),{lo:.3,noWings:true})}
/* the rotation that levels a standing bird's body for flight: its axis from the tail end to the breast (not the neck) made horizontal */
function flyLevel(S){const b0=S.body[1],b1=S.body[Math.round(S.body.length*.6)];return new THREE.Matrix4().makeRotationZ(-Math.atan2(b1[1]-b0[1],b1[0]-b0[0]))}
function flyBuild(){FLY.built=true;window.__FLY=FLY;FLY.launch=flyLaunch;try{const grp=FLY.grp=new THREE.Group();grp.userData.noGround=true;scene.add(grp);
  for(const sp in FLYSP){const S=sp==='hoocro'?flyCrowSpec():BSPEC[sp]({lo:.24,noWings:true}),B=birdBake(birdModel(S),{noLegs:true,far:true});
    /* level the body: its axis from tail to breast lies horizontal in flight */const R=flyLevel(S);
    for(const k of ['fe','fl','ba'])if(B.body[k]){B.body[k].applyMatrix4(R);if(B.head[k])B.head[k].applyMatrix4(R)}
    const k=S.k,sh=sp==='hoocro'?new THREE.Vector3(.03,.192,.04):new THREE.Vector3(.03*k,.17*k,.034*k);sh.applyMatrix4(R);
    const mk=(g,mat)=>{if(!g)return null;const im=new THREE.InstancedMesh(g,mat,24);im.count=0;im.visible=false;im.frustumCulled=false;im.castShadow=true;im.receiveShadow=true;im.userData.keep=true;grp.add(im);return im};
    const o={sh,ims:[],w:{}};for(const key of ['fe','fl','ba']){const im=mk(B.body[key],B.mats[key]);if(im)o.ims.push(im);const ih=mk(B.head[key],B.mats[key]);if(ih)o.ims.push(ih)}
    for(const sd of [-1,1]){const w=wingGeo(WINGS[sp],sd),M=birdMats();o.w['a'+sd]=mk(w.arm,M.flight);o.w['h'+sd]=mk(w.hand,M.flight);o['wr'+sd]=w.wrist}
    FLY.sp[sp]=o}
  }catch(e){console.warn(e);report&&report('fliers: '+e.message)}}
/* the tops of the buildings on a 12 m grid (metres above sea), built once the buildings are in */
function flyGrid(){const BLD=FLY.bld;if(FLY.grid||!BLD||!BLD.length||!TER)return;const gs=FLY.gs,Gd=FLY.grid=new Map(),nm=v=>{const n=parseFloat(v);return n>0?n:0};
  for(const b of BLD){const R=b.rings&&b.rings.outers&&b.rings.outers[0];if(!R||!R.length)continue;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of R){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])}
    if(x1-x0>400||z1-z0>400)continue;const t=b.t||{};let h=b.city&&b.city.h>0?b.city.h:nm(t.height)||nm(t['building:levels'])*3.2+1||12;const top=T((x0+x1)/2,(z0+z1)/2)+h+2;
    for(let i=Math.floor(x0/gs);i<=Math.floor(x1/gs);i++)for(let j=Math.floor(z0/gs);j<=Math.floor(z1/gs);j++){const key=i*100003+j,c=Gd.get(key);if(!(c>=top))Gd.set(key,top)}}}
function flyRoof(x,z){const G2=FLY.grid;if(!G2)return 0;const gs=FLY.gs;return G2.get(Math.floor(x/gs)*100003+Math.floor(z/gs))||0}
/* the lowest a bird should fly here: above roofs, trees and the water */
function flyFloor(x,z,sp){const w=isWater(x,z),g=w?SEA:Hground(x,z),r=flyRoof(x,z);return Math.max(g+(w?2:sp==='hoocro'?14:12),r+5)}
/* a point for species sp to fly to, near the camera: gulls mostly over water and shores, crows over land */
function flySpot(sp,r0,r1,cx,cz){const S=FLYSP[sp];let best=null;for(let n=0;n<14;n++){const a=Math.random()*6.283,r=r0+Math.random()*(r1-r0),x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r,w=isWater(x,z);
    best=[x,z];if(w?Math.random()<S.sea*1.2:Math.random()<1-S.sea*.9)break}return best}
function flyAlt(b,x,z){const S=FLYSP[b.sp];return flyFloor(x,z,b.sp)+S.alt[0]*.3+Math.random()*(S.alt[1]-S.alt[0])*.7}
/* a new bird comes in from the edge of the area round you, crossing it */
function flySpawn(b,cp){const S=FLYSP[b.sp],p=flySpot(b.sp,260,380,cp.x,cp.z),q=flySpot(b.sp,0,220,cp.x,cp.z);b.x=p[0];b.z=p[1];b.y=flyAlt(b,b.x,b.z);b.tx=q[0];b.tz=q[1];b.ty=flyAlt(b,q[0],q[1]);
  b.yaw=Math.atan2(-(b.tz-b.z),b.tx-b.x);b.v=S.v[0]+Math.random()*(S.v[1]-S.v[0]);b.cr=b.v;b.task='cruise';b.roll=0;b.pitch=0;b.t=0;b.lead=null;b.on=true;b.mode='flap';b.gw=undefined;b.fgT=undefined;b.sit=null;
  /* a flock: the next free birds of the same kind follow this one, a few metres off */const g=S.group[0]+Math.floor(Math.random()*(S.group[1]-S.group[0]+1));let k=1;
  for(const o of FLY.list){if(k>=g)break;if(o!==b&&o.sp===b.sp&&!o.on&&o.wait<=0){Object.assign(o,{x:b.x+(Math.random()-.5)*12,z:b.z+(Math.random()-.5)*12,y:b.y+(Math.random()-.5)*4,yaw:b.yaw,v:b.v,cr:b.v,task:'follow',lead:b,on:true,mode:'flap',roll:0,pitch:0,gw:undefined,fgT:undefined,sit:null,
      ox:(Math.random()-.5)*10,oz:(Math.random()-.5)*10,oy:(Math.random()-.5)*3});k++}}}
/* a sitting bird near you flies up and away (called from the crows' update when you come at it) */
function flyLaunch(c){if(!FLY.built||!FLYSP[c.type])return false;const b=FLY.list.find(o=>o.sp===c.type&&!o.on)||FLY.list.filter(o=>o.sp===c.type&&o.task!=='land'&&o.task!=='take').sort((a,b2)=>Math.hypot(b2.x-Pl.x,b2.z-Pl.z)-Math.hypot(a.x-Pl.x,a.z-Pl.z))[0];if(!b)return false;
  if(b.sit){b.sit.retry=2;b.sit=null}
  const away=Math.atan2(-(c.z-Pl.z),c.x-Pl.x)+(Math.random()-.5)*1.2,y=c.float?SEA:c.perch?c.perch[1]:G(c.x,c.z,Pl.y+3);
  Object.assign(b,{x:c.x,z:c.z,y:y+.05,yaw:away,v:1.5,cr:FLYSP[b.sp].v[0],task:'take',t:0,on:true,lead:null,roll:0,pitch:.3,mode:'take',gw:0,fgT:undefined,sit:null});const q=flySpot(b.sp,120,220,c.x+Math.cos(away)*150,c.z-Math.sin(away)*150);b.tx=q[0];b.tz=q[1];b.ty=flyAlt(b,q[0],q[1]);
  c.m.g.visible=false;if(c.branch)c.branch.visible=false;c.retry=15+Math.random()*25;if(FLYSP[b.sp].voice&&Math.random()<.6)try{birdCall(FLYSP[b.sp].voice,c.x,y+.5,c.z,.7)}catch(e){}return true}
/* a bird has just been given a spot to sit: sometimes one of the fliers comes in and lands there instead of the bird appearing */
function flyMaybeLand(c){if(!FLY.built||!FLYSP[c.type]||!c.m.g.visible||Math.random()>.45)return;const tx=c.x,tz=c.z;
  const b=FLY.list.filter(o=>o.sp===c.type&&o.on&&o.task!=='land'&&o.task!=='take'&&Math.hypot(o.x-tx,o.z-tz)<260&&Math.hypot(o.x-tx,o.z-tz)>40)[0];if(!b)return;
  const y=c.float?SEA:c.perch?c.perch[1]:G(tx,tz,Pl.y+3)+(c.goff||0);Object.assign(b,{task:'land',tx,tz,ty:y,sit:c,lead:null});c.m.g.visible=false;c.landing=true;c.retry=1e9}
function flyEnd(b,ok){if(b.sit){const c=b.sit;c.landing=false;if(ok){c.m.g.visible=true;c.retry=0;c.yaw=b.yaw}else c.retry=1}b.sit=null}
function flyersUpdate(dt){if(state!=='play'&&state!=='pause')return;if(!FLY.built){if(!TER||!WMASK||typeof BSPEC==='undefined'||!BSPEC.corvid)return;flyBuild();return}if(!FLY.grp)return;
  if(!FLY.grid&&(FLY.gt=(FLY.gt||0)-dt)<=0){FLY.gt=5;try{flyGrid()}catch(e){FLY.grid=new Map()}}
  const qi=quality==='ultra'?2:quality==='fast'?0:1,cp=camera.position,h=Math.min(dt,.1);
  for(const sp in FLYSP){let n=FLY.list.filter(b=>b.sp===sp).length;while(n<FLYSP[sp].n[qi]){FLY.list.push({sp,on:false,wait:Math.random()*6});n++}}
  const cnt={};for(const sp in FLY.sp)cnt[sp]=0;const tt=performance.now()*.001;
  for(const b of FLY.list){const S=FLYSP[b.sp];if(!b.on){if((b.wait-=dt)<=0&&FLYSP[b.sp].n[qi]>FLY.list.filter(o=>o.sp===b.sp&&o.on).length){flySpawn(b,cp)}if(!b.on)continue}
    /* a test hook: FLY.freeze={b,ph,mode} holds one bird still in one pose (headless pose checks in the game) */if(FLY.freeze&&FLY.freeze.b===b){const Z=FLY.freeze;b.wph=Z.ph;b.gw=/glide|soar|flex|dive/.test(Z.mode)?1:0;flyDraw(b,0,Z.mode,cnt);continue}
    /* steering */let dx=b.tx-b.x,dz=b.tz-b.z,d=Math.hypot(dx,dz),ty=b.ty,vT=b.cr,turnR=1.1,mode='flap';
    if(b.task==='follow'){const L=b.lead;if(!L||!L.on||L.task==='land'){b.task='cruise';b.lead=null}else{b.tx=L.x+b.ox;b.tz=L.z+b.oz;ty=L.y+b.oy;dx=b.tx-b.x;dz=b.tz-b.z;d=Math.hypot(dx,dz);vT=L.v*(d>8?1.25:d<3?.85:1);turnR=1.6}}
    if(b.task==='take'){b.t+=h;mode='take';vT=Math.min(b.cr,2+b.t*4);ty=b.y+3;turnR=.8;if(b.t>1.6){b.task='cruise';b.cr=S.v[0]+Math.random()*(S.v[1]-S.v[0])}}
    else if(b.task==='dip'){/* dip-feeding (black-headed and common gulls over calm water): slow down low over the water, hang on deep beats into the
       wind, drop to the surface, pick something off it with the bill, up again; two or three goes, then on */b.t-=h;turnR=2;vT=.8;
      const W=WINDYAW;b.tx=b.x+Math.cos(W)*20;b.tz=b.z-Math.sin(W)*20;dx=b.tx-b.x;dz=b.tz-b.z;d=20;
      const ph=b.dph=(b.dph||0)+h;ty=ph%3.2<2.2?SEA+1.2+.4*Math.sin(ph*2):SEA+.18;mode='hover';if(b.t<=0||!isWater(b.x,b.z)){b.task='cruise';const q=flySpot(b.sp,60,260,cp.x,cp.z);b.tx=q[0];b.tz=q[1];b.ty=flyAlt(b,q[0],q[1])}}
    else if(b.task==='circle'){/* gulls soaring: wide circles, slowly gaining height, then away in a long glide */b.t-=h;b.ca=(b.ca||0)+h*b.v/b.cr2*b.cdir;b.tx=b.cx+Math.cos(b.ca)*b.cr2;b.tz=b.cz+Math.sin(b.ca)*b.cr2;dx=b.tx-b.x;dz=b.tz-b.z;d=Math.hypot(dx,dz);ty=b.y+.6;mode='soar';turnR=1.4;vT=S.v[0];
      if(b.t<=0){b.task='cruise';const q=flySpot(b.sp,80,300,cp.x,cp.z);b.tx=q[0];b.tz=q[1];b.ty=flyAlt(b,q[0],q[1])}}
    else if(b.task==='land'){/* coming in: down to the spot, slowing, and a last steep braking with big beats and the body up */const c=b.sit;
      if(!c||!c.landing){b.task='cruise';b.sit=null}else{ty=b.ty+Math.min(25,Math.max(0,d-4)*.35);vT=d<10?Math.max(1.2,d*.7):b.cr;turnR=d<20?2.6:1.3;mode=d<7?'land':ty<b.y-1.5?'glide':'flap';
        if(d<.35&&Math.abs(b.y-b.ty)<.3){b.x=b.tx;b.z=b.tz;flyEnd(b,true);b.on=false;b.wait=6+Math.random()*10;continue}if(Math.hypot(b.x-cp.x,b.z-cp.z)>500){flyEnd(b,false);b.on=false;b.wait=2;continue}}}
    else if(b.task==='cruise'&&d<20){/* arrived: on to another spot, or (gulls) circle up for a while, or away out of the area */const r=Math.random();
      if((b.sp==='bhgul'||b.sp==='comgul')&&r<.25&&isWater(b.x,b.z)&&(typeof cur==='undefined'||!cur||(cur.wave||1)<2.5)){b.task='dip';b.t=6+Math.random()*6;b.dph=0}
      else if(b.sp!=='hoocro'&&r<.35){b.task='circle';b.cx=b.x+Math.cos(b.yaw+1.57)*25;b.cz=b.z-Math.sin(b.yaw+1.57)*25;b.cr2=15+Math.random()*25;b.cdir=Math.random()<.5?1:-1;b.ca=Math.atan2(b.z-b.cz,b.x-b.cx);b.t=15+Math.random()*35}
      else{const q=r<.75?flySpot(b.sp,60,260,cp.x,cp.z):flySpot(b.sp,450,520,cp.x,cp.z);b.tx=q[0];b.tz=q[1];b.ty=flyAlt(b,q[0],q[1])}}
    /* keep above the roofs and trees, here and 25 m ahead */const fx=Math.cos(b.yaw),fz=-Math.sin(b.yaw);if(b.task!=='dip'&&(b.task!=='land'||d>12)){const fl=Math.max(flyFloor(b.x,b.z,b.sp),flyFloor(b.x+fx*25,b.z+fz*25,b.sp));if(ty<fl+1)ty=fl+1;if(b.y<fl-1&&b.task!=='take')b.y+=(fl-1-b.y)*Math.min(1,h*2)}
    const want=Math.atan2(-dz,dx);let dy=((want-b.yaw+Math.PI*3)%(Math.PI*2))-Math.PI;const turn=clamp(dy,-turnR*h,turnR*h);b.yaw+=turn;
    b.roll+=(-clamp(turn/Math.max(h,1e-3)*b.v*.09,-.8,.8)-b.roll)*Math.min(1,h*3);
    if(b.task!=='land'&&b.task!=='take')vT*=flySpd(b);b.v+=(vT-b.v)*Math.min(1,h*(b.task==='land'?2.5:1));b.x+=Math.cos(b.yaw)*b.v*h;b.z-=Math.sin(b.yaw)*b.v*h;
    const vy=clamp((ty-b.y)*(b.task==='dip'?1.6:.5),b.task==='land'?-4:-2.5,b.task==='take'?3:2);b.y+=vy*h;
    if(mode==='flap'){if(vy>.7)mode='climb';else if(vy<-1.2)mode=b.sp==='hoocro'?'glide':'flex';else if(b.sp!=='hoocro'&&flapGlide(b.sp,b,h))mode=(typeof cur!=='undefined'&&cur&&cur.wind||1)>1.6?'flex':'glide'}
    b.mode=mode;b.pitch+=(clamp(vy*.06,-.3,.25)-b.pitch)*Math.min(1,h*3);
    /* out of the area: gone, and another comes in later */const dc=Math.hypot(b.x-cp.x,b.z-cp.z);if(dc>560||b.y>400){flyEnd(b,false);b.on=false;b.wait=3+Math.random()*12;continue}
    if(Math.random()<h*(b.sp==='hoocro'?.03:.02)&&dc<200)try{voiceTick(b,S.voice,1e3,false,b.x,b.y,b.z)}catch(e){}
    if(dc<=480)flyDraw(b,h,mode,cnt)}
  for(const sp in FLY.sp){const o=FLY.sp[sp],n=cnt[sp];for(const im of o.ims.concat(Object.values(o.w)))if(im){im.count=n;im.instanceMatrix.needsUpdate=true;im.visible=n>0}}}
function flyDraw(b,h,mode,cnt){const o=FLY.sp[b.sp];if(!o||cnt[b.sp]>=24)return;const P=flapPose(b.sp,b,h,mode);const i=cnt[b.sp]++;
    FLY.e.set(b.roll,b.yaw,b.pitch+P.bp);FLY.q.setFromEuler(FLY.e);FLY.m4.compose(FLY.v.set(b.x,b.y+P.y,b.z),FLY.q,FLY.sc.setScalar(P.s0));for(const im of o.ims)im.setMatrixAt(i,FLY.m4);
    for(const sd of [-1,1]){wingQ(P,sd,FLY.qa,FLY.qh);FLY.m5.compose(FLY.v.set(o.sh.x,o.sh.y,o.sh.z*sd),FLY.qa,FLY.one).premultiply(FLY.m4);o.w['a'+sd].setMatrixAt(i,FLY.m5);
      const W=o['wr'+sd];FLY.m6.compose(FLY.v.set(W[0],W[1],W[2]),FLY.qh,FLY.one).premultiply(FLY.m5);o.w['h'+sd].setMatrixAt(i,FLY.m6)}}
