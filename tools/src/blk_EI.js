/* ================= haahka, common eider (Somateria mollissima): built from scratch, 2026-12-20 =================
   The old eider was the shared duck loft bent up into a neck with a separate head ball; every fix fought that bend. This one is drawn
   the way the bird is seen: ONE skin from the tail tip to the nail of the bill. Each rib of the skin is a pair of points on the side
   view (T on the upper outline, B on the lower) plus a half width, so the outline in a side-on photo is what is typed in here:
   back, a shallow hollow, hindneck, nape, flat crown, and the forehead running into the bill in one straight line. The ribs fan
   round the breast and again round the back of the head, so there is no joint, no head ball and no fold.
   Plumage is painted per texel on one texture per sex (not per vertex): cap, lobes, nape patch and flank edges are as sharp as in the
   photos, and the duck's feathers are drawn one by one. Postures are whole-skin morphs made by the same rib maker (head carried
   over the breast, stretched up, pushed forward, drawn back onto the shoulders, turned, asleep on the back).
   Measured from Jouko's ten reference pictures and the library photos (refs/eider.json); numbers are metres on the swimming bird,
   x forward, y up from the waterline, z to the bird's left. Head ribs are in head coordinates (u from the rearmost nape to the
   bill tip = .132, v up from the bottom of the cheek) with the crown level. */
const EIDER={tex:{},geo:{},mats:{},NS:14,TW:1024,TH:1024};
const eSm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const ePL=(P,x)=>{if(x<=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(x<=P[i][0]){const a=P[i-1],b=P[i];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])}return P[P.length-1][1]};
const eMix=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];
/* rib: [Tx,Ty, Bx,By, half width, where the widest point sits between B (0) and T (1), roundness above it, roundness below it] */
const EID_BODY=[
  [-.172,.0195,-.172,.0175,.006,.5,2,2],
  [-.167,.022,-.167,.016,.017,.5,2,2],
  [-.155,.027,-.155,.013,.030,.5,2,2],
  [-.140,.036,-.140,-.003,.045,.52,2.1,2],
  [-.115,.048,-.115,-.027,.063,.5,2.2,2],
  [-.085,.060,-.085,-.045,.079,.48,2.3,2.1],
  [-.050,.071,-.050,-.057,.091,.46,2.4,2.2],
  [-.010,.078,-.010,-.063,.098,.45,2.4,2.2],
  [.030,.080,.030,-.064,.099,.45,2.4,2.2],
  [.045,.0798,.058,-.062,.095,.45,2.4,2.2],
  /* the breast: the ribs fan about the place where the hindneck leaves the back. The back stays level right up to it and turns up in
     a rounded curve (no dip before the neck, no notch behind it) */
  [.054,.0802,.094,-.057,.088,.45,2.3,2.4],
  [.061,.0815,.127,-.044,.081,.42,2.2,2.8],
  [.066,.084,.151,-.027,.075,.40,2.1,3.0],
  [.0685,.0868,.1645,-.004,.068,.40,2.1,2.8],
  [.0700,.0905,.1655,.022,.060,.42,2.05,2.6],
  [.0712,.0945,.153,.046,.050,.46,2,2.3]];
const EID_HEAD=[
  [.000,.008,.052,-.006,.0235,.5,2,2],
  [.0008,.020,.0535,-.0052,.0255,.45,2,2],
  [.004,.0315,.055,-.0042,.027,.42,2,2.1],
  [.010,.041,.0565,-.003,.0275,.4,1.9,2.2],
  [.018,.0495,.058,-.0018,.0275,.4,1.85,2.2],
  [.028,.0565,.0598,-.0008,.027,.4,1.8,2.2],
  [.039,.0595,.0618,.0002,.0262,.4,1.8,2.2],
  [.050,.0597,.0642,.0008,.0248,.4,1.8,2.2],
  [.060,.057,.0675,.0013,.0228,.4,1.8,2.2],
  [.069,.0518,.072,.0015,.0202,.4,1.8,2.2],
  [.0765,.0442,.078,.0012,.0175,.4,1.8,2.1],
  [.085,.0358,.085,.0003,.015,.4,1.8,2],
  [.094,.0268,.093,-.001,.0132,.42,1.9,2],
  [.104,.0165,.103,-.0032,.012,.45,2.1,2],
  [.113,.0085,.112,-.0056,.0112,.5,2.3,2.1],
  [.121,.0034,.120,-.0080,.0106,.5,2.4,2.2],
  [.127,.0002,.1265,-.0098,.0098,.5,2.4,2.3],
  [.1310,-.0030,.1304,-.0108,.0078,.5,2.2,2.2],
  [.1324,-.0068,.1320,-.0102,.0035,.5,2,2]];
const EID_NN=5;   /* neck ribs between the breast and the head */
/* postures: where the head sits (hx, hy = head origin; ph = pitch, + bill up), how the neck runs between (tT, tB = how hard the hind and
   fore outlines leave the body and arrive at the head; waist = the stretched neck thins), puff = the breast pushed out, yaw = head turn */
const EID_POSE={
  neutral:{hx:.0695,hy:.094,ph:-.07,tT:1,tB:.95,bS:.45,waist:0,puff:0,yaw:0},
  alert:{hx:.080,hy:.150,ph:.02,tT:1.1,tB:1.2,bS:.3,waist:.16,puff:-.3,yaw:0},
  fast:{hx:.106,hy:.080,ph:-.02,flat:1,dT:[.85,.52],tT:.7,tB:.9,bS:.5,waist:.05,puff:.2,yaw:0},
  relax:{hx:.052,hy:.078,ph:-.14,tT:1,tB:.9,bS:.5,waist:0,puff:1,yaw:0}};
function eidKeyRibs(P){const R=EID_BODY.map(r=>r.slice()),nb=R.length;
  /* the breast swells when the bird is at ease (and sleeks when alert) */
  for(let i=10;i<nb;i++){if(P.flat)R[i][1]=.0802+(R[i][1]-.0802)*(1-P.flat);const f=Math.min(1,(i-9)/5)*P.puff;R[i][2]+=.006*f;R[i][3]+=.010*f;R[i][4]+=.003*f}
  const c=Math.cos(P.ph),s=Math.sin(P.ph),H=(u,v)=>[P.hx+u*c-v*s,P.hy+u*s+v*c],f=R[nb-1],h0=EID_HEAD[0];
  const T0=[f[0],f[1]],B0=[f[2],f[3]],T1=H(h0[0],h0[1]),B1=H(h0[2],h0[3]);
  const LT=Math.hypot(T1[0]-T0[0],T1[1]-T0[1])*P.tT,LB=Math.hypot(B1[0]-B0[0],B1[1]-B0[1])*P.tB;
  /* hind outline: leaves the back going up, arrives going up the nape; fore outline: leaves the breast up and back, arrives under the cheek */
  const ch=[(B1[0]-B0[0]),(B1[1]-B0[1])],cl=Math.hypot(ch[0],ch[1])||1,bS=P.bS??.6,mixd=(d)=>{const x=d[0]*(1-bS)+ch[0]/cl*bS,y=d[1]*(1-bS)+ch[1]/cl*bS,l=Math.hypot(x,y)||1;return[x/l,y/l]};
  const dTa=P.dT||[.25,.97],dTb=[-s,c],dBa=mixd([-.35,.94]),dBb=mixd([-.5*c-.86*s,-.5*s+.86*c]);
  const hm=(p0,p1,m0,m1,L,t)=>{const t2=t*t,t3=t2*t,a=2*t3-3*t2+1,b=t3-2*t2+t,d=-2*t3+3*t2,e=t3-t2;return[a*p0[0]+b*m0[0]*L+d*p1[0]+e*m1[0]*L,a*p0[1]+b*m0[1]*L+d*p1[1]+e*m1[1]*L]};
  for(let k=1;k<=EID_NN;k++){const t=k/(EID_NN+1),T=hm(T0,T1,dTa,dTb,LT,t),B=hm(B0,B1,dBa,dBb,LB,t),wv=P.waist*Math.sin(Math.PI*t),mx=(T[0]+B[0])/2,my=(T[1]+B[1])/2;
    T[0]+=(mx-T[0])*wv;T[1]+=(my-T[1])*wv;B[0]+=(mx-B[0])*wv;B[1]+=(my-B[1])*wv;
    const e=Math.pow(1-t,1.05);R.push([T[0],T[1],B[0],B[1],(h0[4]+(f[4]-h0[4])*e)*(1-wv*.5),.5,2,2.1])}
  for(const h of EID_HEAD){const T=H(h[0],h[1]),B=H(h[2],h[3]);R.push([T[0],T[1],B[0],B[1],h[4],h[5],h[6],h[7]])}
  return{R,nb,H,piv:H(.026,0)[0]}}
/* key ribs -> rings (Catmull-Rom between the ribs; SUB = how many rings each gap gets, fixed from the neutral posture so every posture has the same mesh) */
function eidRings(K,SUB){const n=K.R.length,out=[],own=[];
  for(let i=0;i<n-1;i++){const p0=K.R[Math.max(0,i-1)],p1=K.R[i],p2=K.R[i+1],p3=K.R[Math.min(n-1,i+2)],m=SUB[i];
    for(let q=0;q<m;q++){const t=q/m,t2=t*t,t3=t2*t,r=[];for(let k=0;k<8;k++)r.push(.5*((2*p1[k])+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3));
      r[4]=Math.max(.0012,r[4]);out.push(r);own.push(i+t)}}
  out.push(K.R[n-1].slice());own.push(n-1);return{rings:out,own}}
function eidSub(K){const S=[];for(let i=0;i<K.R.length-1;i++){const a=K.R[i],b=K.R[i+1],d=Math.max(Math.hypot(b[0]-a[0],b[1]-a[1]),Math.hypot(b[2]-a[2],b[3]-a[3]),Math.abs(b[4]-a[4])*1.5);
    S.push(Math.max(1,Math.ceil(d/(i>=K.nb-1?.0048:i>=9?.009:.0125))))}return S}
/* one side of a ring: NS+1 points from the top midline (j=0) to the bottom midline (j=NS) */
function eidRingPt(r,j,NS,o){const a=Math.PI*j/NS,t=Math.cos(a),p=t>=0?r[6]:r[7],ct=Math.sign(t)*Math.pow(Math.abs(t),2/p),sz=Math.pow(Math.max(0,Math.sin(a)),2/p);
  const cx=r[2]+(r[0]-r[2])*r[5],cy=r[3]+(r[1]-r[3])*r[5];
  if(ct>=0){o[0]=cx+ct*(r[0]-cx);o[1]=cy+ct*(r[1]-cy)}else{o[0]=cx-ct*(r[2]-cx);o[1]=cy-ct*(r[3]-cy)}o[2]=r[4]*sz;return o}
function eidRingA(r,a,o){const t=Math.cos(a),p=t>=0?r[6]:r[7],ct=Math.sign(t)*Math.pow(Math.abs(t),2/p),sz=Math.pow(Math.max(0,Math.sin(a)),2/p),cx=r[2]+(r[0]-r[2])*r[5],cy=r[3]+(r[1]-r[3])*r[5];
  if(ct>=0){o[0]=cx+ct*(r[0]-cx);o[1]=cy+ct*(r[1]-cy)}else{o[0]=cx-ct*(r[2]-cx);o[1]=cy-ct*(r[3]-cy)}o[2]=r[4]*sz;return o}
/* a point on the neutral skin at rib number k (as in the tables) and angle a, lifted h off the surface along the normal */
function eidAt(Q,k,a,h,o){const own=Q.own,n=own.length;let i=0;while(i<n-2&&own[i+1]<k)i++;const f=Math.min(1,Math.max(0,(k-own[i])/(own[i+1]-own[i]))),A=Q.rings[i],B=Q.rings[i+1],r=[];for(let q=0;q<8;q++)r.push(A[q]+(B[q]-A[q])*f);
  eidRingA(r,a,o);if(h){const p1=eidRingA(r,a+.03,[0,0,0]),r2=[];for(let q=0;q<8;q++)r2.push(A[q]+(B[q]-A[q])*(f+.25));const p2=eidRingA(r2,a,[0,0,0]),ax=p1[0]-o[0],ay=p1[1]-o[1],az=p1[2]-o[2],bx=p2[0]-o[0],by=p2[1]-o[1],bz=p2[2]-o[2];
    let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;const l=Math.hypot(nx,ny,nz)||1,cx=(r[0]+r[2])/2,cy=(r[1]+r[3])/2,sg=(nx*(o[0]-cx)+ny*(o[1]-cy)+nz*o[2])<0?-1:1;o[0]+=nx/l*h*sg;o[1]+=ny/l*h*sg;o[2]+=nz/l*h*sg}return o}
/* what lies on the skin (the same for every posture: all of it is behind the shoulders). Scapulars: a shell over the upper side whose free
   lower edge hangs over the flank; tertials: long feathers drooping from under its rear (the drake's white sickles); primaries: the folded
   wing tips crossing above the tail. Built for the right side, mirrored. Texture blocks: shell (0,520) 512x256, tertial (520,520) 64x256,
   primaries (600,520) 64x256. */
function eidAddons(Q,pos,uv,idx,base,sex){const o=[0,0,0],W=EIDER.TW,H=EIDER.TH,P=[],UV=[],I=[];
  const quadGrid=(ni,nj,b)=>{for(let i=0;i<ni;i++)for(let j=0;j<nj;j++){const a=b+i*(nj+1)+j,c=a+nj+1;I.push(a,c,a+1,a+1,c,c+1)}};
  {/* scapular shell */const NI=18,NJ=6,kA=10.4,kB=4.25,b=P.length/3;for(let i=0;i<=NI;i++){const f=i/NI,k=kA+(kB-kA)*f,aB0=1.12+.2*eSm(.3,1,f),tp=eSm(.8,1,f),aT=.16+(.8-.16)*tp*tp,aB=aT+(aB0-aT)*eSm(0,.2,f)*(1-.75*tp*tp);
      for(let j=0;j<=NJ;j++){const v=j/NJ,h=.0002+.0013*eSm(0,.12,f)+(.0055*eSm(0,.75,v)+.003*eSm(.7,1,f)*v)*eSm(0,.22,f)-.0015*eSm(.5,0,v);eidAt(Q,k,aT+(aB-aT)*v,h,o);P.push(o[0],o[1],o[2]);UV.push((2+508*f)/W,1-(522+252*v)/H)}}quadGrid(NI,NJ,b)}
  const strip=(n,path,u0)=>{/* a feather: path(t) -> [k,a,h,half width]; three points across, the middle raised */const b=P.length/3,C=[];for(let i=0;i<=n;i++){const t=i/n,q=path(t);eidAt(Q,q[0],q[1],q[2],o);C.push([o[0],o[1],o[2],q[3],q[0],q[1],q[2]])}
    for(let i=0;i<=n;i++){const c=C[i],a=C[Math.max(0,i-1)],d=C[Math.min(n,i+1)],tx=d[0]-a[0],ty=d[1]-a[1],tz=d[2]-a[2],s1=eidAt(Q,c[4],c[5]+.05,c[6],[0,0,0]);let bx=s1[0]-c[0],by=s1[1]-c[1],bz=s1[2]-c[2];
      const tl=tx*tx+ty*ty+tz*tz||1,dp=(bx*tx+by*ty+bz*tz)/tl;bx-=tx*dp;by-=ty*dp;bz-=tz*dp;const bl=Math.hypot(bx,by,bz)||1,w=c[3]/bl,up=eidAt(Q,c[4],c[5],c[6]+.0018,[0,0,0]);
      P.push(c[0]-bx*w,c[1]-by*w,c[2]-bz*w, up[0],up[1],up[2], c[0]+bx*w,c[1]+by*w,c[2]+bz*w);const v=1-(522+252*i/n)/H;UV.push((u0+2)/W,v,(u0+32)/W,v,(u0+62)/W,v)}quadGrid(n,2,b)};
  if(sex==='M')for(let j=0;j<4;j++){const k0=7.2-.12*j,k1=4.9+.38*j,a0=.94+.04*j,a1=1.2+.1*j;strip(9,t=>[k0+(k1-k0)*t,a0+(a1-a0)*Math.pow(t,2.3),.0095+.003*Math.sin(Math.PI*t)-.0016*j,.0112*Math.min(1,.45+t*2)*(t<.7?1:Math.pow(Math.max(0,1-((t-.7)/.3)**2),.8))+.0005],520)}
  else for(let j=0;j<3;j++){/* the duck's tertials lie flat along the rear flank */const k0=6.6-.2*j,k1=3.9+.35*j,a0=.95+.08*j,a1=1.02+.14*j;strip(7,t=>[k0+(k1-k0)*t,a0+(a1-a0)*t*t,.008+.002*Math.sin(Math.PI*t)-.0015*j,.0125*Math.min(1,.5+t*2)*(t<.75?1:Math.sqrt(Math.max(0,1-((t-.75)/.25)**2)))+.0005],520)}
  strip(6,t=>[4.7+(1.25-4.7)*t,.78+(.4-.78)*t,.0065-.002*t,.0125*(1-t*.8)+.001],600);
  /* both sides */
  const nR=P.length/3;for(let sd=0;sd<2;sd++){for(let i=0;i<nR;i++){pos.push(P[i*3],P[i*3+1],sd?-P[i*3+2]:P[i*3+2]);uv.push(UV[i*2],UV[i*2+1])}
    for(let i=0;i<I.length;i+=3){if(sd)idx.push(base+nR+I[i],base+nR+I[i+2],base+nR+I[i+1]);else idx.push(base+I[i],base+I[i+1],base+I[i+2])}}
  return 2*nR}
/* all vertices of the skin in one posture: K rings x 2NS; the head turn twists the neck ring by ring and carries the head round the top of the neck */
function eidSkin(P,SUB,NS){const K=eidKeyRibs(P),Q=eidRings(K,SUB),n=Q.rings.length,M=2*NS,pos=new Float32Array(n*M*3),o=[0,0,0],iN=K.nb-1,iH=K.nb+EID_NN;
  for(let i=0;i<n;i++){const r=Q.rings[i],k=Q.own[i],t=k<=iN?0:k>=iH?1:(k-iN)/(iH-iN),ang=(P.yaw||0)*t*t*(3-2*t),ca=Math.cos(ang),sa=Math.sin(ang),ax=(r[0]+r[2])/2*(1-t)+K.piv*t;
    for(let j=0;j<M;j++){const jj=j<=NS?j:M-j,sg=j<=NS?1:-1;eidRingPt(r,jj,NS,o);const x=o[0]-ax,z=o[2]*sg,q=(i*M+j)*3;pos[q]=ax+x*ca+z*sa;pos[q+1]=o[1];pos[q+2]=-x*sa+z*ca}}
  return{pos,K,Q,n,iN,iH}}
/* a point fixed to the head (given on the neutral bird) carried to posture P */
function eidHeadPt(p,P,out){const N=EID_POSE.neutral,c0=Math.cos(N.ph),s0=Math.sin(N.ph),dx=p[0]-N.hx,dy=p[1]-N.hy,u=dx*c0+dy*s0,v=-dx*s0+dy*c0,c=Math.cos(P.ph),s=Math.sin(P.ph);
  const x=P.hx+u*c-v*s,y=P.hy+u*s+v*c,pv=P.hx+.026*c,ca=Math.cos(P.yaw||0),sa=Math.sin(P.yaw||0),X=x-pv;out[0]=pv+X*ca+p[2]*sa;out[1]=y;out[2]=-X*sa+p[2]*ca;return out}
const EID_MORPH=[['alert',EID_POSE.alert],['fast',EID_POSE.fast],['relax',EID_POSE.relax],
  ['yawL1',{...EID_POSE.neutral,yaw:.6}],['yawL2',{...EID_POSE.neutral,yaw:1.2}],['yawR1',{...EID_POSE.neutral,yaw:-.6}],['yawR2',{...EID_POSE.neutral,yaw:-1.2}],
  ['stand',{hx:.058,hy:.104,ph:-.36,tT:1,tB:.7,bS:.7,waist:.04,puff:0,yaw:0}],['sleep1',{hx:.060,hy:.100,ph:-.1,tT:1,tB:.6,bS:.8,waist:0,puff:.8,yaw:1.5}],['sleep2',{hx:.050,hy:.074,ph:-.22,tT:1,tB:.6,bS:.8,waist:0,puff:1,yaw:2.85}]];
const EID_EYE=[.0545,.0448,.0042];   /* head coordinates and radius */
function eidGeo(sex){if(EIDER.geo[sex])return EIDER.geo[sex];const NS=EIDER.NS,M=2*NS,N=EID_POSE.neutral,SUB=eidSub(eidKeyRibs(N)),S0=eidSkin(N,SUB,NS),n=S0.n;
  /* texture u along the skin: by length, the head and neck given more room */
  const U=[0];for(let i=1;i<n;i++){const a=S0.Q.rings[i-1],b=S0.Q.rings[i],d=Math.max(Math.hypot(b[0]-a[0],b[1]-a[1]),Math.hypot(b[2]-a[2],b[3]-a[3]));U.push(U[i-1]+d*(S0.Q.own[i]>=S0.iH-1?2.3:S0.Q.own[i]>=S0.iN?1.5:1))}
  for(let i=0;i<n;i++)U[i]=.004+.992*U[i]/U[n-1];
  const pos=[],uv=[],idx=[];for(let i=0;i<n;i++)for(let j=0;j<M;j++){const jj=j<=NS?j:M-j;uv.push(U[i],1-(2+508*jj/NS)/EIDER.TH)}
  for(let i=0;i<n-1;i++)for(let j=0;j<M;j++){const a=i*M+j,b=i*M+(j+1)%M,c=a+M,d=b+M;idx.push(a,b,c,b,d,c)}
  /* eyes: a flattened ball each side, set into the skin; its texture is one dark glossy patch */
  const nv0=n*M,eyeP=[],c0=Math.cos(N.ph),s0=Math.sin(N.ph),ex=N.hx+EID_EYE[0]*c0-EID_EYE[1]*s0,ey=N.hy+EID_EYE[0]*s0+EID_EYE[1]*c0;let ez=0;{let bd=1e9;for(let i=0;i<n;i++)for(let j=1;j<NS;j++){const q=(i*M+j)*3,d=Math.hypot(S0.pos[q]-ex,S0.pos[q+1]-ey);if(d<bd){bd=d;ez=S0.pos[q+2]}}}
  for(const sd of [1,-1]){const b=eyeP.length/3+nv0,A=7,B=5,r=EID_EYE[2];for(let i=0;i<=B;i++)for(let j=0;j<=A;j++){const th=Math.PI*.5*i/B,ph=2*Math.PI*j/A,rr=Math.sin(th)*r;eyeP.push(ex+Math.cos(ph)*rr,ey+Math.sin(ph)*rr,sd*(ez-r*.5+Math.cos(th)*r*.7));uv.push((900+8*Math.cos(ph)*Math.sin(th))/EIDER.TW,1-(540+8*Math.sin(ph)*Math.sin(th))/EIDER.TH)}
    for(let i=0;i<B;i++)for(let j=0;j<A;j++){const a=b+i*(A+1)+j,c=a+A+1;if(sd>0)idx.push(a,c,a+1,a+1,c,c+1);else idx.push(a,a+1,c,a+1,c+1,c)}}
  const addP=[];eidAddons(S0.Q,addP,uv,idx,nv0+eyeP.length/3,sex);
  const full=(S,P)=>{const a=new Float32Array(nv0*3+eyeP.length+addP.length),o=[0,0,0];a.set(S.pos);for(let i=0;i<eyeP.length;i+=3){eidHeadPt([eyeP[i],eyeP[i+1],eyeP[i+2]],P,o);a[nv0*3+i]=o[0];a[nv0*3+i+1]=o[1];a[nv0*3+i+2]=o[2]}a.set(addP,nv0*3+eyeP.length);return a};
  const g=new THREE.BufferGeometry(),P0=full(S0,N);g.setAttribute('position',new THREE.BufferAttribute(P0,3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(uv),2));g.setIndex(idx);g.computeVertexNormals();
  const N0=g.attributes.normal.array.slice(),mp=[],mn=[],tmp=new THREE.BufferGeometry();tmp.setIndex(idx);
  for(const [nm,P] of EID_MORPH){const a=full(eidSkin(P,SUB,NS),P);tmp.setAttribute('position',new THREE.BufferAttribute(a,3));tmp.computeVertexNormals();const nn=tmp.attributes.normal.array,dp=new Float32Array(a.length),dn=new Float32Array(a.length);
    for(let i=0;i<a.length;i++){dp[i]=a[i]-P0[i];dn[i]=nn[i]-N0[i]}mp.push(new THREE.BufferAttribute(dp,3));mn.push(new THREE.BufferAttribute(dn,3))}
  g.computeBoundingBox();const bb0=g.boundingBox.clone();g.morphAttributes.position=mp;g.morphAttributes.normal=mn;g.morphTargetsRelative=true;g.boundingBox=bb0;   /* the box of the neutral bird (three would add every morph's reach) */g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.04,0),.34);
  return EIDER.geo[sex]={g,S0,U,n,NS,M,names:EID_MORPH.map(m=>m[0])}}
/* ---- plumage, painted per texel. q: x,y,z on the neutral bird; a = angle round the rib (0 top midline .. PI belly midline);
   hu,hv = head coordinates; ri = ring number. Colours are linear. ---- */
const EID_CAP=[[-.01,.022],[.006,.0265],[.020,.032],[.036,.037],[.049,.0387],[.060,.038],[.0675,.0335],[.0754,.025],[.083,.0182],[.091,.0122],[.099,.005]];
const EID_LOBE=[[.076,.0395],[.083,.0308],[.091,.0214],[.099,.0133],[.107,.007],[.115,.002]];
const EID_GAPE=[[.066,.0040],[.099,.0047],[.115,-.0004],[.131,-.0086]];
const EID_YB=[[-.11,.1],[-.095,.085],[-.075,.066],[-.05,.052],[-.02,.044],[.01,.040],[.04,.036]];   /* upper edge of the drake's black flank (it runs up under the scapulars) */
const EID_GRF=[[-.020,.012],[-.0157,.0157],[-.011,.028],[.0016,.033],[.0157,.031],[.028,.0236],[.034,.012]];   /* front edge of the nape patch: hu at each hv */
function eidBill(q,male){const{hu,hv,a}=q,gp=ePL(EID_GAPE,hu),up=hv>gp;let c;
  if(male){c=eMix([.46,.31,.015],[.24,.24,.13],eSm(.098,.119,hu));if(!up)c=eMix([.10,.10,.055],[.16,.16,.1],eSm(.09,.12,hu))}
  else{c=eMix([.045,.05,.045],[.075,.08,.07],eSm(.098,.12,hu));if(!up)c=[.035,.038,.035]}
  c=eMix(c,male?[.70,.68,.57]:[.30,.29,.25],eSm(.1225,.1255,hu)*(up?1:.6));                                           /* the pale nail */
  c=eMix(c,[.04,.04,.035],eSm(.0007,.0002,Math.abs(hv-gp))*eSm(.066,.07,hu)*.85);                    /* gape line */
  {const du=hu-.1065,dv=hv-.0098+du*.75,d=Math.hypot(du/.0034,dv/.0008);c=eMix(c,[.03,.03,.03],eSm(1,.6,d)*(q.z>.002?1:0))}   /* nostril */
  return c}
function eidPaintM(q,G){const W=[.86,.86,.84],K=[.010,.010,.012],{x,y,z,a,hu,hv,ri}=q;let c=W,rough=.8;
  const wH=eSm(G.iN+1,G.iN+3.5,ri);
  if(wH<1){/* body */
    let b=eMix(W,[.80,.58,.40],eSm(.03,.12,x)*eSm(.1,.06,y)*.9);                              /* cream-pink breast */
    const xb=Math.min(.105,.04-.9*y+3*y*y),yb=ePL(EID_YB,x),rr=.02,dd=rr-Math.hypot(Math.max(rr-(xb-x),0),Math.max(rr-(yb-y),0)),kf=eSm(-.0012,.0012,dd),kr=eSm(-.084,-.092,x+.03*(1-Math.cos(Math.min(a,1.2))));
    b=eMix(b,K,Math.max(kf,kr));
    b=eMix(b,W,eSm(1,.82,Math.hypot((x+.117)/.022,(y-.011)/.015))*eSm(.02,.03,z));                 /* the round white patch at the side of the rump */
    b=eMix(b,[.035,.028,.024],eSm(-.135,-.15,x)*.8);                                                /* tail browner */
    c=b;if(Math.max(kf,kr)>.5)rough=.62}
  if(wH>0){let h=W,rg=.8;const cap=ePL(EID_CAP,hu),lobe=ePL(EID_LOBE,hu),gp=ePL(EID_GAPE,hu);
    /* pale green nape patch, olive toward its front and lower edge, a white line slanting through it, white down the middle of the hindneck */
    const gf=ePL(EID_GRF,hv),gk=eSm(gf+.0015,gf-.0025,hu)*eSm(cap+.0003,cap-.0012,hv)*eSm(-.024,-.014,hv)*eSm(.003,.008,Math.abs(z));
    h=eMix(h,eMix([.50,.58,.32],[.30,.35,.17],eSm(gf-.011,gf-.001,hu)*.8+eSm(-.008,-.018,hv)*.5),gk);
    {const ax=.029,ay=.028,bx=.015,by=-.008,t=Math.min(1,Math.max(0,((hu-ax)*(bx-ax)+(hv-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2))),d=Math.hypot(hu-ax-(bx-ax)*t,hv-ay-(by-ay)*t);h=eMix(h,W,eSm(.0013,.0005,d)*gk*.9)}
    /* black cap: lower edge from the nape through the eye, then down the forehead to a point under the lobe */
    let kc=eSm(cap-.0005,cap+.0005,hv)*eSm(.1,.097,hu);
    kc*=1-eSm(.024,.006,hu)*eSm(.30,.10,a);                                                        /* white wedge splitting the rear of the cap */
    h=eMix(h,K,kc);if(kc>.5)rg=.72;
    /* bill: lobes up the sides of the forehead (a feathered point between them on top), the cheek feathers ending in a point on the bill's side */
    const strip=eSm(.092,.072,hu)*.55,lb=eSm(lobe-.0005,lobe+.0005,hv)*eSm(.0755,.0775,hu)*eSm(strip-.04,strip+.04,a);
    const tipB=eSm(.098,.1,hu)*eSm(cap-.0003,cap+.0003,hv)*(hu<.099?0:1),low=eSm(gp+.0002,gp-.0004,hv)*eSm(.077,.08,hu),bk=Math.max(lb,eSm(.0985,.0995,hu),low)*eSm(-.016,-.013,hv);
    if(bk>0){h=eMix(h,eidBill(q,true),bk);if(bk>.5)rg=.42}
    c=eMix(c,h,wH);rough=rough+(rg-rough)*wH}
  return[c[0],c[1],c[2],rough]}
const eHash=(x,y)=>{const h=Math.sin(x*127.1+y*311.7)*43758.5453;return h-Math.floor(h)};
const eNoise=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);return(eHash(xi,yi)*(1-u)+eHash(xi+1,yi)*u)*(1-v)+(eHash(xi,yi+1)*(1-u)+eHash(xi+1,yi+1)*u)*v};
/* the duck: grey-buff head and neck finely streaked dark (crown darkest, a paler face by the bill and a faint pale line behind the eye),
   dark grey bill with shorter lobes; the body's base colour only: her feathers are drawn one by one on top (eidFeathersF) */
function eidPaintF(q,G){const{x,y,z,a,hu,hv,ri}=q,wH=eSm(G.iN-1,G.iN+2.5,ri);let c=eMix([.09,.06,.035],[.07,.045,.028],eSm(1.9,2.7,a)),rough=.84;
  c=eMix(c,[.05,.035,.025],eSm(-.13,-.155,x));
  if(wH>0){const st=eNoise(q.px*.05+7,q.py*.55),st2=eNoise(q.px*.11,q.py*1.1+3),cap=ePL(EID_CAP,hu);
    let h=eMix([.16,.115,.07],[.2,.15,.095],eSm(.004,.02,cap-hv)*eSm(.03,.07,hu));                     /* paler cheek toward the bill */
    h=eMix(h,[.09,.06,.037],eSm(cap-.006,cap+.004,hv)*.7);                                               /* darker crown */
    h=eMix(h,[.25,.2,.13],eSm(.0035,.001,Math.abs(hv-(cap-.003)+(.05-hu)*.25))*eSm(.02,.03,hu)*eSm(.052,.044,hu)*.6);   /* pale line behind the eye */
    h=eMix(h,[.035,.025,.018],eSm(.5,.8,st*.6+st2*.5)*(.6+.3*eSm(cap-.004,cap+.004,hv)));                /* fine streaks */
    let rg=.84;const lobe=ePL(EID_LOBE,hu)+.0035,gp=ePL(EID_GAPE,hu);
    const strip=eSm(.097,.082,hu)*.55,lb=eSm(lobe-.0005,lobe+.0005,hv)*eSm(.0835,.0855,hu)*eSm(strip-.04,strip+.04,a),low=eSm(gp+.0002,gp-.0004,hv)*eSm(.079,.082,hu),bk=Math.max(lb,eSm(.0985,.0995,hu),low)*eSm(-.016,-.013,hv);
    if(bk>0){h=eMix(h,eidBill(q,false),bk);if(bk>.5)rg=.6}
    c=eMix(c,h,wH);rough=rough+(rg-rough)*wH}
  return[c[0],c[1],c[2],rough]}
const eCss=c=>{const f=v=>{v=Math.min(1,Math.max(0,v));return Math.round(255*(v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055))};return`rgb(${f(c[0])},${f(c[1])},${f(c[2])})`};
/* one feather on a canvas: tip toward -x when dir=-1. L, Wd in px. st: fringe colour, dark colour, bars (how many dark crescents), cen (dark centre 0..1) */
function eidFeather(g,x,y,L,Wd,rot,dir,st){g.save();g.translate(x,y);g.rotate(rot);g.scale(dir,1);if(st.al!=null)g.globalAlpha=st.al;   /* local +x = toward the tip */
  g.fillStyle=st.fr;g.beginPath();g.ellipse(0,0,L*.5,Wd*.5,0,0,6.2832);g.fill();
  if(st.cen){g.fillStyle=st.dk;g.beginPath();g.ellipse(-L*(.5-st.cen)*.5,0,L*.5*st.cen,Wd*.5*Math.min(1,st.cen+.06),0,0,6.2832);g.fill()}
  g.strokeStyle=st.dk;g.lineCap='butt';for(let b=0;b<(st.bars||0);b++){const r=(st.r0||.72)-b*(st.dr||.4);if(r<=.08)break;g.lineWidth=Math.max(1,L*st.bw*(1-b*.12));g.beginPath();g.ellipse(0,0,L*.5*r,Wd*.5*Math.min(.97,r+.16),0,-.5*Math.PI,.5*Math.PI);g.stroke()}
  if(st.shaft){g.strokeStyle=st.shaft;g.lineWidth=Math.max(.8,Wd*.05);g.beginPath();g.moveTo(L*.42,0);g.lineTo(-L*.3,0);g.stroke()}
  g.restore()}
/* the duck's body feathers, drawn from the tail forward so each overlaps the one behind, sized in metres through the skin's own scale:
   bold black crescents on warm buff along the flanks, close fine bars on the breast, dark-centred scales on the back and rump */
function eidFeathersF(g,G,GI,sd){let seed=sd||7;const rn=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296},P=G.S0.pos,NS=G.NS,M=G.M,W=EIDER.TW,n=G.n;
  const at=(i,j)=>{const q=(Math.min(n-1,i)*M+Math.min(NS,j))*3;return[P[q],P[q+1],P[q+2]]},D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  const FR=[[.165,.105,.052],[.18,.10,.045],[.145,.10,.06]],DK=eCss([.016,.012,.009]),iEnd=GI.iN+5;
  let i=0;while(i<iEnd){const xpx=G.U[i]*W,j0=Math.round(NS/2),dU=Math.max(.5,(G.U[Math.min(n-1,i+1)]-G.U[i])*W),mx0=Math.max(1e-5,D(at(i,j0),at(i+1,j0))/dU);
    const p=at(i,j0),x=p[0],breast=eSm(.07,.12,x),rump=eSm(-.085,-.11,x),neck=eSm(GI.iN-2,iEnd,i);
    const L0=.031*(1-breast*.55)*(1-rump*.35)*(1-neck*.5),stepPx=L0*.4/mx0;let col=(i*7)%2;
    for(let fj=.2;fj<NS-.1;){const j=Math.min(NS-1,Math.floor(fj)),my=Math.max(1e-5,D(at(i,j),at(i,j+1))/(508/NS)),mx=Math.max(mx0*.35,D(at(i,j),at(i+1,j))/dU),a=Math.PI*fj/NS,pp=at(i,j);
      const back=eSm(.75,.45,a),belly=eSm(2.3,2.75,a),Lm=L0*(1-back*.2)*(1-belly*.3)*(.85+rn()*.3),Wm=Lm*(.86+rn()*.2),py=2+508*fj/NS;
      if(pp[0]>-.15){const fr=eMix(FR[(rn()*3)|0],[.07,.048,.028],belly*.7+back*.3),st={fr:eCss(eMix(fr,[.125,.095,.06],breast*.6)),dk:DK,bars:back>.5?0:2,bw:.155,r0:.7,dr:.42,cen:back>.5?.74:0,al:neck>.02?1-neck*.9:null};
        eidFeather(g,xpx+(rn()-.5)*stepPx*.4,py+(col?Wm*.5/my:0)+(rn()-.5)*Wm*.2/my,Lm/mx,Wm/my,(rn()-.5)*.25,-1,st)}
      fj+=Wm*.8/my*NS/508}
    let k=i;while(k<n-1&&(G.U[k]-G.U[i])*W<stepPx)k++;i=Math.max(i+1,k)}}
/* the drake's feathers: only their rear edges show, as fine arcs (a mid grey drawn thinly, so they are a shade darker on the white and a shade
   paler on the black), small on the breast and larger along the back and flanks; short barbs run back from the root */
function eidFeathersM(g,G,GI){let seed=5;const rn=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296},P=G.S0.pos,NS=G.NS,M=G.M,W=EIDER.TW,n=G.n;
  const at=(i,j)=>{const q=(Math.min(n-1,i)*M+Math.min(NS,j))*3;return[P[q],P[q+1],P[q+2]]},D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),iEnd=GI.iN+4,j0=NS>>1;let i=0,row=0;g.lineCap='round';
  while(i<iEnd){const xp=G.U[i]*W,dU=Math.max(.5,(G.U[Math.min(n-1,i+1)]-G.U[i])*W),mx=Math.max(1e-5,D(at(i,j0),at(i+1,j0))/dU),br=eSm(.05,.12,at(i,j0)[0]),L=.03*(1-br*.5),st=L*.5/mx,fade=1-eSm(GI.iN-1,iEnd,i);
    for(let fj=row&1?.35:0;fj<NS;){const j=Math.min(NS-1,fj|0),my=Math.max(1e-5,D(at(i,j),at(i,j+1))/(508/NS)),w=L*.95,x=xp+(rn()-.5)*st*.25,y=2+508*fj/NS+(rn()-.5)*w*.12/my;g.save();g.translate(x,y);g.rotate((rn()-.5)*.2);
      g.strokeStyle='rgba(120,122,130,'+(.34*fade*(.7+rn()*.5)).toFixed(3)+')';g.lineWidth=1.5;g.beginPath();g.ellipse(0,0,L*.5/mx,w*.5/my,0,Math.PI*.55,Math.PI*1.45);g.stroke();
      g.strokeStyle='rgba(120,122,130,'+(.1*fade).toFixed(3)+')';g.lineWidth=1;for(let b=-2;b<=2;b++){g.beginPath();g.moveTo(-L*.42/mx,b*w*.15/my);g.lineTo(L*.05/mx,b*w*.07/my);g.stroke()}g.restore();fj+=w*.82/my*NS/508}
    row++;let k=i;while(k<n-1&&(G.U[k]-G.U[i])*W<st)k++;i=Math.max(i+1,k)}}
function eidTex(sex){if(EIDER.tex[sex])return EIDER.tex[sex];const G=eidGeo(sex),W=EIDER.TW,H=EIDER.TH,NS=G.NS,M=G.M,P=G.S0.pos,n=G.n;
  const cv=document.createElement('canvas'),cr=document.createElement('canvas');cv.width=cr.width=W;cv.height=cr.height=H;const g=cv.getContext('2d'),gr=cr.getContext('2d');
  g.fillStyle=sex==='M'?'#eee':'#765';g.fillRect(0,0,W,H);gr.fillStyle='#0c0';gr.fillRect(0,0,W,H);
  const im=g.createImageData(W,512),ir=gr.createImageData(W,512),D=im.data,E=ir.data,N=EID_POSE.neutral,c0=Math.cos(N.ph),s0=Math.sin(N.ph),paint=sex==='M'?eidPaintM:eidPaintF,GI={iN:0,iH:0};
  /* ring numbers where the neck and the head begin */
  for(let i=0;i<n;i++){if(!GI.iN&&G.S0.Q.own[i]>=G.S0.iN)GI.iN=i;if(!GI.iH&&G.S0.Q.own[i]>=G.S0.iH)GI.iH=i}
  const lin=v=>{v=Math.min(1,Math.max(0,v));return Math.round(255*(v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055))},q={x:0,y:0,z:0,a:0,hu:0,hv:0,ri:0};let ic=0;
  for(let px=0;px<W;px++){const u=(px+.5)/W;while(ic<n-2&&G.U[ic+1]<u)ic++;const fu=Math.min(1,Math.max(0,(u-G.U[ic])/(G.U[ic+1]-G.U[ic])));
    for(let py=0;py<512;py++){const fj=Math.min(NS,Math.max(0,(py-2)/508*NS)),j=Math.min(NS-1,Math.floor(fj)),fv=fj-j,a0=(ic*M+j)*3,a1=a0+3,b0=a0+M*3,b1=b0+3,w00=(1-fu)*(1-fv),w01=(1-fu)*fv,w10=fu*(1-fv),w11=fu*fv;
      q.x=P[a0]*w00+P[a1]*w01+P[b0]*w10+P[b1]*w11;q.y=P[a0+1]*w00+P[a1+1]*w01+P[b0+1]*w10+P[b1+1]*w11;q.z=P[a0+2]*w00+P[a1+2]*w01+P[b0+2]*w10+P[b1+2]*w11;
      q.a=Math.PI*fj/NS;q.ri=ic+fu;const dx=q.x-N.hx,dy=q.y-N.hy;q.hu=dx*c0+dy*s0;q.hv=-dx*s0+dy*c0;q.px=px;q.py=py;
      const c=paint(q,GI),k=(py*W+px)*4;D[k]=lin(c[0]);D[k+1]=lin(c[1]);D[k+2]=lin(c[2]);D[k+3]=255;E[k]=0;E[k+1]=Math.round(255*c[3]);E[k+2]=0;E[k+3]=255}}
  g.putImageData(im,0,0);gr.putImageData(ir,0,0);
  if(sex==='F'){g.save();g.beginPath();g.rect(0,0,W,512);g.clip();eidFeathersF(g,G,GI,11);g.restore()}
  else{g.save();g.beginPath();g.rect(0,0,W,512);g.clip();eidFeathersM(g,G,GI);g.restore()}
  /* scapular shell, tertial and primaries blocks */
  if(sex==='M'){g.fillStyle='#e9e9e6';g.fillRect(0,514,516,268);const gd=g.createLinearGradient(0,522,0,774);gd.addColorStop(0,'rgba(0,0,0,0)');gd.addColorStop(.8,'rgba(60,60,70,0)');gd.addColorStop(1,'rgba(60,60,70,.16)');g.fillStyle=gd;g.fillRect(0,514,516,268);
    {/* long white scapulars overlapping to the rear (+x here) */let sd=9;const rn=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296};g.save();g.beginPath();g.rect(0,514,516,268);g.clip();for(let x=520,c=0;x>-60;x-=44,c++)for(let y=524+(c&1?19:0);y<790;y+=38){const L=92+rn()*16,X=x+(rn()-.5)*12,Y=y+(rn()-.5)*7;g.save();g.translate(X,Y);g.rotate(.04+(rn()-.5)*.14);g.fillStyle='rgba(233,233,230,.9)';g.beginPath();g.ellipse(0,0,L*.5,22,0,0,6.2832);g.fill();
      g.strokeStyle='rgba(120,124,134,.42)';g.lineWidth=1.5;g.beginPath();g.ellipse(0,0,L*.5,22,0,-1.35,1.35);g.stroke();g.strokeStyle='rgba(120,124,134,.22)';g.lineWidth=1.1;g.beginPath();g.moveTo(-L*.2,0);g.lineTo(L*.44,0);g.stroke();g.restore()}g.restore()}
    g.fillStyle='#e9e9e6';g.fillRect(516,514,72,268);g.strokeStyle='rgba(120,120,125,.5)';g.lineWidth=1.2;g.beginPath();g.moveTo(552,522);g.lineTo(552,774);g.stroke();
    g.fillStyle='#17130f';g.fillRect(596,514,72,268);g.strokeStyle='rgba(70,60,50,.8)';g.lineWidth=1.5;for(const x of [612,626,642])g.beginPath(),g.moveTo(x,522),g.lineTo(x+10,774),g.stroke()}
  else{/* her scapulars: big dark-centred feathers with broad buff edges, tips to the rear (+x here); wing coverts lower down, the two thin white wing bars */
    g.fillStyle=eCss([.05,.035,.025]);g.fillRect(0,514,516,268);g.save();g.beginPath();g.rect(0,514,516,268);g.clip();let sd=5;const rn=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296},FR=[[.135,.085,.043],[.15,.085,.038],[.12,.085,.05]],DK=eCss([.016,.012,.009]);
    for(let x=530;x>-40;x-=30)for(let r=0;r<9;r++){const y=526+r*30+((x/30)&1?15:0),big=y<700;eidFeather(g,x+(rn()-.5)*10,y+(rn()-.5)*8,big?82:60,big?46:34,(rn()-.5)*.2+.05,1,{fr:eCss(FR[(rn()*3)|0]),dk:DK,bars:big?0:1,bw:.18,cen:big?.76:.3,shaft:null})}
    g.strokeStyle=eCss([.5,.46,.4]);g.lineWidth=2.2;g.beginPath();g.moveTo(250,742);g.lineTo(440,752);g.stroke();g.beginPath();g.moveTo(270,764);g.lineTo(450,770);g.stroke();g.restore();
    g.fillStyle=eCss([.06,.042,.028]);g.fillRect(516,514,72,268);const gd=g.createLinearGradient(520,0,584,0);gd.addColorStop(0,eCss([.14,.085,.04]));gd.addColorStop(.2,eCss([.03,.022,.017]));gd.addColorStop(.8,eCss([.03,.022,.017]));gd.addColorStop(1,eCss([.14,.085,.04]));g.fillStyle=gd;g.fillRect(516,514,72,268);
    g.fillStyle=eCss([.035,.026,.02]);g.fillRect(596,514,72,268);g.strokeStyle=eCss([.12,.085,.05]);g.lineWidth=1.5;for(const x of [612,626,642])g.beginPath(),g.moveTo(x,522),g.lineTo(x+10,774),g.stroke()}
  gr.fillStyle='rgb(0,205,0)';gr.fillRect(0,514,680,268);
  {/* legs: olive-yellow in the drake, grey-olive in the duck, cross scutes; webs dusky */const lc=sex==='M'?[.115,.095,.03]:[.045,.045,.032];g.fillStyle=eCss(lc);g.fillRect(0,786,128,108);g.strokeStyle=eCss(lc.map(v=>v*.55));g.lineWidth=1.2;for(let y=794;y<890;y+=6){g.beginPath();g.moveTo(0,y);g.lineTo(128,y);g.stroke()}
    g.fillStyle=eCss(sex==='M'?[.045,.04,.025]:[.028,.028,.022]);g.fillRect(128,786,128,108);gr.fillStyle='rgb(0,140,0)';gr.fillRect(0,786,256,108)}
  /* the eye: dark brown, glossy */
  g.fillStyle='#0b0705';g.fillRect(880,520,40,40);gr.fillStyle='rgb(0,38,0)';gr.fillRect(880,520,40,40);
  const mk=(c,srgb)=>{const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t};
  return EIDER.tex[sex]={map:mk(cv,true),rough:mk(cr,false),GI}}
function eidMat(sex){if(EIDER.mats[sex])return EIDER.mats[sex];const T=eidTex(sex);
  return EIDER.mats[sex]=new THREE.MeshStandardMaterial({map:T.map,roughnessMap:T.rough,roughness:1,metalness:0,envMapIntensity:.45,side:THREE.DoubleSide})}
/* legs (only shown ashore): a tarsus and a webbed foot each side, both hung at the foot joint. Texture block (0,790) 256x100: scutes on
   the tarsus and toes, dusky webs. */
const EID_LEG={Lt:.05,hip:[-.035,-.02],ank:[-.045,-.05,.046]};
function eidLegGeo(sd){if(EIDER.leg&&EIDER.leg[sd])return EIDER.leg[sd];const W=EIDER.TW,H=EIDER.TH,mk=(P,UV,I)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(UV),2));g.setIndex(I);g.computeVertexNormals();return g};
  const uvp=(u,v)=>[(4+u*120)/W,1-(794+v*90)/H],uvw=(u,v)=>[(132+u*120)/W,1-(794+v*90)/H];
  /* tarsus: from the joint (0,0,0) up to Lt and on into the body feathers; deeper fore-and-aft than wide */
  const P=[],UV=[],I=[],NR=7,L=EID_LEG.Lt+.035,ry=[[0,.0092],[.1,.0078],[.5,.0072],[.75,.008],[1,.011]];for(let i=0;i<ry.length;i++)for(let j=0;j<=NR;j++){const a=j/NR*6.2832;P.push(Math.cos(a)*ry[i][1]*1.25,ry[i][0]*L,Math.sin(a)*ry[i][1]*.85);UV.push(...uvp(j/NR,ry[i][0]))}
  for(let i=0;i<ry.length-1;i++)for(let j=0;j<NR;j++){const a=i*(NR+1)+j,c=a+NR+1;I.push(a,c,a+1,a+1,c,c+1)}
  const tars=mk(P,UV,I);
  /* foot: three toes forward (middle longest), a short hind toe, webs between the front toes; flat on y=0, +x forward, sd = which side is outer */
  const FP=[],FU=[],FI=[],toes=[[.078,0],[.068,-.5*sd],[.072,.47*sd]],tip=[];
  const toe=(len,ang,r0,r1)=>{const c=Math.cos(ang),s2=Math.sin(ang),b=FP.length/3,N=4;for(let i=0;i<=N;i++){const t=i/N,r=r0+(r1-r0)*t,x=len*t,yy=.0062*(1-t*.6)+.002*Math.sin(t*9.4)*(1-t);   /* knuckles */
      for(const [oy,oz,u] of [[0,-1,0],[1,0,.5],[0,1,1]]){FP.push(x*c-oz*r*s2,oy*yy+.0005,x*s2+oz*r*c);FU.push(...uvp(.1+u*.3,.1+t*.8))}}
    for(let i=0;i<N;i++)for(let j=0;j<2;j++){const a=b+i*3+j,d=a+3;FI.push(a,a+1,d,a+1,d+1,d)}return[len*c,len*s2]};
  for(const [l,a] of toes)tip.push(toe(l,a,.0058,.0032));toe(.016,Math.PI-.5*sd,.0038,.002);
  for(const [i0,i1] of [[0,1],[0,2]]){const b=FP.length/3,A=tip[i0],B=tip[i1],mx=(A[0]+B[0])*.5*.86,mz=(A[1]+B[1])*.5*.86;   /* web: joint, toe tip, a slightly hollow edge, the other tip */
    for(const [x,z,u,v] of [[0,0,.5,0],[A[0],A[1],.1,1],[mx,mz,.5,.85],[B[0],B[1],.9,1]]){FP.push(x,.0012,z);FU.push(...uvw(u,v))}FI.push(b,b+1,b+2,b,b+2,b+3)}
  EIDER.leg=EIDER.leg||{};return EIDER.leg[sd]={tars,foot:mk(FP,FU,FI)}}
/* one eider: m.g to place, m.pose({alert,fast,relax,yaw,sleep}) to carry itself */
function eiderModel(sex){const G=eidGeo(sex),g=new THREE.Group(),bodyP=new THREE.Group(),mesh=new THREE.Mesh(G.g,eidMat(sex));mesh.morphTargetInfluences=G.names.map(()=>0);mesh.morphTargetDictionary=Object.fromEntries(G.names.map((n,i)=>[n,i]));
  mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;const k=sex==='F'?1.19:1.25;   /* real size: an eider is 50-70 cm long, a swimming drake about 47 cm from tail to bill tip */mesh.scale.setScalar(k);g.add(bodyP);bodyP.add(mesh);
  const I=mesh.morphTargetInfluences,D=mesh.morphTargetDictionary,headG=new THREE.Group(),legs=[],mat=eidMat(sex),hp=EID_LEG.hip;g.add(headG);
  for(const sd of [1,-1]){const LG=eidLegGeo(sd),t=new THREE.Mesh(LG.tars,mat),f=new THREE.Mesh(LG.foot,mat);t.castShadow=f.castShadow=true;t.visible=f.visible=false;t.rotation.order=f.rotation.order='YZX';g.add(t);g.add(f);legs.push({t,f,sd})}
  const m={g,mesh,bodyP,headG,bodyG:g,legs:[],rig:legs,sex,k,
    pose(p){const yw=p.yaw||0,ay=Math.min(1.2,Math.abs(yw)),sl=p.sleep||0,w=1-sl;
      I[D.alert]=(p.alert||0)*w;I[D.fast]=(p.fast||0)*w;I[D.relax]=(p.relax||0)*w;I[D.stand]=(p.stand||0)*w;
      const y1=ay<=.6?ay/.6:(1.2-ay)/.6,y2=ay<=.6?0:(ay-.6)/.6;I[D.yawL1]=yw>0?y1*w:0;I[D.yawL2]=yw>0?y2*w:0;I[D.yawR1]=yw<0?y1*w:0;I[D.yawR2]=yw<0?y2*w:0;
      I[D.sleep1]=sl<=.5?sl*2:(1-sl)*2;I[D.sleep2]=sl<=.5?0:(sl-.5)*2},
    /* ashore: up = 0 lying on the belly .. 1 standing (the body tips up about the hips, the legs show); ph = step cycle 0..1, amp = how
       much it is walking (0 standing still), step = step length in metres. The caller puts m.g on the ground: y = ground + m.lift */
    stand(up,ph,amp,step){const sc=mesh.scale,kz=Math.abs(sc.z),pit=.3*up+.08*(amp||0),sw=Math.sin((ph||0)*6.2832),a=amp||0;
      bodyP.position.set(hp[0]*k,hp[1]*k,0);bodyP.rotation.set(.07*a*sw,.07*a*sw,pit);mesh.position.set(-hp[0]*sc.x,-hp[1]*sc.y,0);
      m.lift=(.058+up*EID_LEG.Lt*.9)*k+.004*a*Math.abs(sw);
      for(const L of legs){const vis=up>.25;L.t.visible=L.f.visible=vis;if(!vis)continue;const q=(((ph||0)+(L.sd>0?0:.5))%1+1)%1,st=q<.6,u=st?q/.6:(q-.6)/.4,s=(step||.12)*a;
        const fx=EID_LEG.ank[0]*k+(st?s*(.5-u):s*(-.5+u))+.012,fy=-m.lift+.001+(st?0:.022*a*Math.sin(Math.PI*u)),fz=EID_LEG.ank[2]*kz*L.sd*(1-.25*a);
        const ax=EID_LEG.ank[0]*k+(fx-EID_LEG.ank[0]*k)*.35,lean=Math.atan2(fx-ax,EID_LEG.Lt*k);
        L.t.position.set(fx,fy,fz);L.t.scale.setScalar(k);L.t.rotation.set(L.sd*-.08,0,lean);
        L.f.position.set(fx,fy,fz);L.f.scale.setScalar(k);L.f.rotation.set(0,L.sd*-.12,st?0:-.7*a*Math.sin(Math.PI*u))}},
    swim(){bodyP.position.set(0,0,0);bodyP.rotation.set(0,0,0);mesh.position.set(0,0,0);m.lift=0;for(const L of legs)L.t.visible=L.f.visible=false}};
  if(self.__LINT){/* lab: a marker the head close-ups frame on */const N=EID_POSE.neutral,hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));
    hg.boundingBox=new THREE.Box3(new THREE.Vector3(N.hx-.03,N.hy-.04,-.03),new THREE.Vector3(N.hx+.14,N.hy+.07,.03));const hm=new THREE.Mesh(hg,eidMat(sex));hm.name='birdhead';hm.frustumCulled=false;mesh.add(hm)}
  return m}
/* ---- life on the water. Carriage follows what the bird is doing (video and photo sets: loafing birds draw the head back onto the
   shoulders, a bird going somewhere pushes it forward and low, a wary one stretches up, a sleeper lays the head on its back with the
   bill under the scapulars); the head moves in looks, held still between; each bird has its own size, ease and sleeping side. ---- */
function eiderLife(d,dt,thr){const m=d.m,S=d.swm||{v:0,md:'rest'};let E=d.el;
  if(!E){E=d.el={al:0,fa:0,re:.5,sl:0,yw:0,ty:0,nt:1+Math.random()*3,rb:Math.random(),scan:6+Math.random()*25,sc:0};const k=m.k*(.96+Math.random()*.08);m.mesh.scale.set(k*(.98+Math.random()*.04),k*(.98+Math.random()*.04),k*(Math.random()<.5?-1:1))}
  if(E.haul===undefined){E.haul=40+Math.random()*300;E.wv=.2+Math.random()*.08;if(Math.random()<.4&&typeof WATER!=='undefined'&&!WATER.brood.some(b=>b.lead===d)){const sp=eidSpot();if(sp){d.land={s:sp,ph:'lie',t:60+Math.random()*240,up:0,wp:0,sl:Math.random()<.6?1:0};d.x=sp.x;d.z=sp.z;d.yaw=sp.yaw;sp.by=d;return}}}
  if(d.st==='swim'&&!thr&&(E.haul-=dt)<=0){E.haul=30+Math.random()*60;if(!WATER.brood.some(b=>b.lead===d)){const sp=eidSpot(d);if(sp){d.land={s:sp,ph:'to',t:0,up:0,wp:0};sp.by=d;return}}}
  const vr=(S.v||0)/(.28*(d.vk||1)),asleep=d.st==='rest'&&!thr;
  /* now and then the head goes up for a look round (more often in a nervous bird, never in its sleep) */
  if(E.sc>0)E.sc-=dt;else if((E.scan-=dt)<=0){E.scan=(8+Math.random()*30)*(.6+E.rb);E.sc=asleep?0:1.5+Math.random()*3}
  const tAl=thr?1:E.sc>0?.75:0,tFa=d.st==='dive'||d.st==='surf'?.7:thr?.35:eSm(.8,1.2,vr)*(1-tAl),tRe=(1-tAl)*(1-tFa)*(S.md==='rest'||S.md==='look'?1:eSm(.75,.3,vr))*(.55+.45*E.rb),tSl=asleep?1:0;
  const ez=(v,t,up,dn)=>v+(t-v)*Math.min(1,dt*(t>v?up:dn));E.al=ez(E.al,tAl,5,1.2);E.fa=ez(E.fa,tFa,1.6,1);E.re=ez(E.re,tRe,.5,1.5);E.sl=ez(E.sl,tSl,.45,2.5);
  if((E.nt-=dt)<=0){E.nt=(E.al>.4?.5:1.2)+Math.random()*(E.al>.4?1.5:4.5);const r=Math.random();E.ty=r<.35?0:(Math.random()<.5?-1:1)*(r<.75?.3+Math.random()*.3:.7+Math.random()*.45)}
  E.yw+=((E.sl>.2?0:E.ty)-E.yw)*Math.min(1,dt*7);
  m.pose({alert:E.al,fast:E.fa,relax:E.re,yaw:E.yw,sleep:E.sl});
  m.g.position.y-=.012*E.fa+.004*E.sl}
/* ---- ashore. Eiders haul out on the low rock at the water's edge of the islet, most of the day in the breeding season: they swim in,
   stand up in the shallows, waddle a few steps up (body tipped up, a slow rolling gait of about two steps a second), stand and look
   round, then settle on the belly and often sleep; a walker coming close sends them back down to the water. Spots: low, fairly flat
   rock within a few metres of swimmable water. ---- */
function eidSpot(d){if(!EIDER.spots){EIDER.spots=[];for(let n=0;n<900&&EIDER.spots.length<14;n++){const x=89+Math.random()*48,z=1157+Math.random()*80,f=colIslF(x,z);if(f<.05||f>.42||!colFlat(x,z,.25,.45,.07))continue;
      if(EIDER.spots.some(s=>Math.hypot(s.x-x,s.z-z)<1.1)||(COL.nests||[]).some(q=>Math.hypot(q.x-x,q.z-z)<1.2))continue;
      let best=null;for(let a=0;a<16;a++){const cx=Math.cos(a*.3927),cz=Math.sin(a*.3927);let ok=true,r=.3;for(;r<5;r+=.3){const g=colIslF(x+cx*r,z+cz*r);if(g>f+.25){ok=false;break}if(g<-.3&&isWater(x+cx*r,z+cz*r))break}if(ok&&r<5&&(!best||r<best.r))best={r,ex:x+cx*(r+.6),ez:z+cz*(r+.6)}}
      if(best)EIDER.spots.push({x,z,ex:best.ex,ez:best.ez,yaw:Math.random()*6.3,by:null})}}
  const F=EIDER.spots.filter(s=>!s.by&&(!d||Math.hypot(s.ex-d.x,s.ez-d.z)<70));return F.length?F[(Math.random()*F.length)|0]:null}
function eiderAshore(d,dt,thr,tt){const m=d.m,L=d.land,s=L.s,E=d.el,g=m.g,turn=(ty,rate)=>{const dd=((ty-d.yaw+Math.PI*3)%(Math.PI*2))-Math.PI;d.yaw+=Math.max(-rate*dt,Math.min(rate*dt,dd));return Math.abs(dd)};
  let al=0,re=0,fa=0,sl=0,walk=0,up=L.up;const hurry=thr?1.7:1,v=E.wv*hurry,step=.115*(.9+.2*E.rb)*Math.sqrt(hurry);
  const go=(tx,tz,spd)=>{const dx=tx-d.x,dz=tz-d.z,D=Math.hypot(dx,dz);turn(Math.atan2(-dz,dx),2.2);const st=Math.min(D,spd*dt);d.x+=Math.cos(d.yaw)*st;d.z-=Math.sin(d.yaw)*st;return D};
  const gy=shoreGround(d.x,d.z),wade=eSm(SEA-.17,SEA-.09,gy);   /* 0 afloat .. 1 on its feet */
  switch(L.ph){
    case'to':{fa=.3;if(go(s.ex,s.ez,.32)<.4)L.ph='up';if(thr){L.ph='off'}break}
    case'up':{walk=wade;al=.3;const D=go(s.x,s.z,wade>.5?v:.25);up=wade;if(thr)L.ph='down';else if(D<.06){L.ph='stand';L.t=3+Math.random()*9;L.ty=s.yaw}break}
    case'stand':{up=1;al=.35;turn(L.ty,1.2);L.t-=dt;if(thr)L.ph='down';else if(L.t<=0){L.ph='lie';L.t=60+Math.random()*260;L.sl=Math.random()<.65?1:0;L.st=4+Math.random()*20}break}
    case'lie':{up=Math.max(0,L.up-dt*1.1);re=1;L.t-=dt;if(L.sl&&(L.st-=dt)<=0)sl=1;if(thr||L.t<=0){L.ph='rise';L.t=thr?.3:2+Math.random()*4}break}
    case'rise':{up=Math.min(1,L.up+dt*1.6);al=thr?1:.4;if(up>=1&&(L.t-=dt)<=0)L.ph='down';break}
    case'down':{walk=wade;al=thr?.8:.2;go(s.ex,s.ez,wade>.5?v:.3);up=wade;if(wade<.02||Math.hypot(s.ex-d.x,s.ez-d.z)<.3)L.ph='off';break}}
  if(L.ph==='off'){s.by=null;d.land=null;d.st='swim';d.t=10+Math.random()*30;d.swm&&(d.swm.ty=d.yaw,d.swm.tt=3);E.haul=(thr?200:90)+Math.random()*400;m.swim();return}
  L.up=up;L.wp=(L.wp+dt*walk*v/(2*step))%1;
  const ez=(a,t,r)=>a+(t-a)*Math.min(1,dt*r);E.al=ez(E.al,al,4);E.fa=ez(E.fa,fa,1.5);E.re=ez(E.re,re,.6);E.sl=ez(E.sl,sl,sl?.45:2.5);
  if((E.nt-=dt)<=0){E.nt=1+Math.random()*4;const r=Math.random();E.ty=r<.35||walk>.5?0:(Math.random()<.5?-1:1)*(.3+Math.random()*.8)}E.yw+=((E.sl>.2?0:E.ty)-E.yw)*Math.min(1,dt*7);
  m.pose({alert:E.al,fast:E.fa,relax:E.re,yaw:E.yw,sleep:E.sl,stand:up});
  if(up>.01||L.ph==='lie'||L.ph==='stand'||L.ph==='rise'){m.stand(up,L.wp,walk,step)}else m.swim();
  const onLand=L.ph==='lie'||L.ph==='stand'||L.ph==='rise',yL=gy+(m.lift||0),y=onLand?yL:Math.max(SEA+(typeof rideSwell==='function'?0:0),yL*wade+SEA*(1-wade));
  const sl2=colSlope(d.x,d.z),c=Math.cos(d.yaw),sn=Math.sin(d.yaw),k=onLand?1:wade,pit=Math.atan(sl2.gx*c-sl2.gz*sn)*.8*k,rol=Math.atan(sl2.gx*sn+sl2.gz*c)*.8*k;
  g.rotation.order='YXZ';g.position.set(d.x,y,d.z);g.rotation.set(-rol,d.yaw,Math.max(-.35,Math.min(.35,pit)));
  if(BINO.on)birdBino('eider',d.x,y+.1,d.z);voiceTick(d,'eider',dt,thr,d.x,y+.1,d.z)}
