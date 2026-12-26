/* ================= one-skin birds: the eider's method (blk_EI.js) as a shared builder, 2026-12-20 =================
   A bird is ONE skin from the tail tip to the bill tip. A species is a spec S:
     body, head   rib tables [Tx,Ty,Bx,By,half width,m,pu,pl] traced from a side-on photo by tools/lab/trace.py (metres; body: x forward,
                  y up from the waterline or the ground line; head: head coordinates u along the bill axis, v up)
     fan          index of the first body rib that fans round the breast; NN neck ribs between body and head (a curve, so no posture
                  can open a seam, a notch or a collar)
     pose         {neutral,alert,fast,relax[,stand,sleep1,sleep2]}: where the head sits (hx,hy,ph) and how the neck runs (see EID_POSE)
     eye          {M:[u,v,r,iris css,pupil part],F:..} in head coordinates
     paint        {M(q,G),F(q,G)} -> [r,g,b,roughness] per texel (q: x,y,z on the neutral bird, a angle round the rib 0 top .. PI belly,
                  hu,hv head coordinates, ri ring number, px,py texel); draw {M(g,gr,G,GI),F} optional canvas pass (feathers one by one,
                  the blocks of the add-ons); addons(A,sex) optional scapular shell / feather strips lying on the skin
   skModel(S,sex) -> m with m.g, m.pose({alert,fast,relax,yaw,sleep,stand}); one mesh, one draw call. */
const SKB={};
function skInit(S){if(S.c)return S;S.c={geo:{},tex:{},mat:{}};S.NS=S.NS||14;S.NN=S.NN||4;S.TW=S.TW||1024;S.TH=S.TH||1024;const hl=S.head[S.head.length-1][0];S.HL=hl;S.piv=S.piv??hl*.2;
  const b0=S.body[0],bN=S.body[S.body.length-1];S.len=Math.max(bN[2],bN[0])-b0[0];S.fan=S.fan??S.body.length-6;S.seg=S.seg||[.037*S.len,.027*S.len,Math.max(.0028,.036*hl)];
  const N=S.pose.neutral;for(const k of ['alert','fast','relax'])S.pose[k]={...N,...S.pose[k]};
  S.morph=[['alert',S.pose.alert],['fast',S.pose.fast],['relax',S.pose.relax],['yawL1',{...N,yaw:.6}],['yawL2',{...N,yaw:1.2}],['yawR1',{...N,yaw:-.6}],['yawR2',{...N,yaw:-1.2}],
    ['stand',{...N,...(S.pose.stand||{})}],['sleep1',{...N,puff:.8,yaw:1.5,...(S.pose.sleep1||{})}],['sleep2',{...N,hx:N.hx-.06*S.len,hy:N.hy-.07*S.len,ph:N.ph-.15,puff:1,yaw:2.85,...(S.pose.sleep2||{})}]];
  S.xn=Object.keys(S.extra||{});for(const k of S.xn)S.morph.push([k,{...N,...S.extra[k]}]);
  return S}
function skKeyRibs(S,P){const R=S.body.map(r=>r.slice()),nb=R.length,fan=S.fan,pf=S.puffV||[.018*S.len,.03*S.len,.009*S.len],y0=R[fan][1];
  for(let i=fan;i<nb;i++){if(P.flat)R[i][1]=y0+(R[i][1]-y0)*(1-P.flat);const f=Math.min(1,(i-fan+1)/(nb-fan-1||1))*(P.puff||0);R[i][2]+=pf[0]*f;R[i][3]+=pf[1]*f;R[i][4]+=pf[2]*f}
  const c=Math.cos(P.ph),s=Math.sin(P.ph),H=(u,v)=>[P.hx+u*c-v*s,P.hy+u*s+v*c],f=R[nb-1],h0=S.head[0],NN=S.NN;
  const T0=[f[0],f[1]],B0=[f[2],f[3]],T1=H(h0[0],h0[1]),B1=H(h0[2],h0[3]);
  const LT=Math.hypot(T1[0]-T0[0],T1[1]-T0[1])*(P.tT??1),LB=Math.hypot(B1[0]-B0[0],B1[1]-B0[1])*(P.tB??.9);
  const ch=[(B1[0]-B0[0]),(B1[1]-B0[1])],cl=Math.hypot(ch[0],ch[1])||1,bS=P.bS??.5,mixd=(d)=>{const x=d[0]*(1-bS)+ch[0]/cl*bS,y=d[1]*(1-bS)+ch[1]/cl*bS,l=Math.hypot(x,y)||1;return[x/l,y/l]};
  const hT=S.dTh||[0,1],hB=S.dBh||[-.5,.86],dTa=P.dT||S.dT||[.25,.97],dTb=[hT[0]*c-hT[1]*s,hT[0]*s+hT[1]*c],dBa=mixd(P.dB||S.dB||[-.35,.94]),dBb=mixd([hB[0]*c-hB[1]*s,hB[0]*s+hB[1]*c]);
  const hm=(p0,p1,m0,m1,L,t)=>{const t2=t*t,t3=t2*t,a=2*t3-3*t2+1,b=t3-2*t2+t,d=-2*t3+3*t2,e=t3-t2;return[a*p0[0]+b*m0[0]*L+d*p1[0]+e*m1[0]*L,a*p0[1]+b*m0[1]*L+d*p1[1]+e*m1[1]*L]};
  if(S.neck){/* a long neck: a centre line from the breast to the head with a thickness profile (r, w = half depth and half width of the neck
       itself; p0, p1 = how fast the body's and the head's own thickness die away). n0 = the way it leaves the body, n1 = the way it
       arrives (head coordinates), t0, t1 = how hard: together they make the S */
    const Nk=S.neck,C0=[(T0[0]+B0[0])/2,(T0[1]+B0[1])/2],C1=[(T1[0]+B1[0])/2,(T1[1]+B1[1])/2],L=Math.hypot(C1[0]-C0[0],C1[1]-C0[1]),un=v=>{const l=Math.hypot(v[0],v[1])||1;return[v[0]/l,v[1]/l]};
    const d0=un(P.n0||Nk.n0||[0,1]),h1=un(P.n1||Nk.n1||[1,0]),d1=[h1[0]*c-h1[1]*s,h1[0]*s+h1[1]*c],a0=L*(P.t0??Nk.t0??1),a1=L*(P.t1??Nk.t1??1);
    const r0=Math.hypot(T0[0]-B0[0],T0[1]-B0[1])/2,r1=Math.hypot(T1[0]-B1[0],T1[1]-B1[1])/2,e0=un([T0[0]-B0[0],T0[1]-B0[1]]),e1=un([T1[0]-B1[0],T1[1]-B1[1]]),rn=Nk.r*(P.thick??1),wn=(Nk.w??Nk.r)*(P.thick??1),p0=Nk.p0||3,p1=Nk.p1||3;
    for(let k=1;k<=NN;k++){const t=k/(NN+1),t2=t*t,t3=t2*t,ha=2*t3-3*t2+1,hb=t3-2*t2+t,hc=-2*t3+3*t2,hd=t3-t2,cx=ha*C0[0]+hb*d0[0]*a0+hc*C1[0]+hd*d1[0]*a1,cy=ha*C0[1]+hb*d0[1]*a0+hc*C1[1]+hd*d1[1]*a1;
      const da=6*t2-6*t,db=3*t2-4*t+1,dc=-da,dd=3*t2-2*t,tx=da*C0[0]+db*d0[0]*a0+dc*C1[0]+dd*d1[0]*a1,ty=da*C0[1]+db*d0[1]*a0+dc*C1[1]+dd*d1[1]*a1,nn=un([-ty,tx]);
      const w0=Math.pow(1-t,p0),w1=Math.pow(t,p1),n=un([nn[0]*(1-w0*w0-w1*w1)+e0[0]*w0*w0+e1[0]*w1*w1,nn[1]*(1-w0*w0-w1*w1)+e0[1]*w0*w0+e1[1]*w1*w1]),r=rn+(r0-rn)*w0+(r1-rn)*w1;
      R.push([cx+n[0]*r,cy+n[1]*r,cx-n[0]*r,cy-n[1]*r,wn+(f[4]-wn)*w0+(h0[4]-wn)*w1,.5,2,2])}}
  else for(let k=1;k<=NN;k++){const t=k/(NN+1),T=hm(T0,T1,dTa,dTb,LT,t),B=hm(B0,B1,dBa,dBb,LB,t),wv=(P.waist||0)*Math.sin(Math.PI*t),mx=(T[0]+B[0])/2,my=(T[1]+B[1])/2;
    T[0]+=(mx-T[0])*wv;T[1]+=(my-T[1])*wv;B[0]+=(mx-B[0])*wv;B[1]+=(my-B[1])*wv;
    const e=Math.pow(1-t,S.neckE||1.05),q=k=>h0[k]+(f[k]-h0[k])*e;R.push([T[0],T[1],B[0],B[1],(h0[4]+(f[4]-h0[4])*e)*(1-wv*.5),q(5),q(6),q(7)])}
  for(const h of S.head){const T=H(h[0],h[1]),B=H(h[2],h[3]);R.push([T[0],T[1],B[0],B[1],h[4],h[5],h[6],h[7]])}
  return{R,nb,H,piv:H(S.piv,0)[0]}}
function skSub(S,K){const o=[];for(let i=0;i<K.R.length-1;i++){const a=K.R[i],b=K.R[i+1],d=Math.max(Math.hypot(b[0]-a[0],b[1]-a[1]),Math.hypot(b[2]-a[2],b[3]-a[3]),Math.abs(b[4]-a[4])*1.5);
    o.push(Math.max(1,Math.ceil(d/(i>=K.nb+S.NN-1?S.seg[2]:i>=K.nb-1?(S.seg[3]||S.seg[2]):i>=S.fan-1?S.seg[1]:S.seg[0]))))}return o}
function skSkin(S,P,SUB){const NS=S.NS,K=skKeyRibs(S,P),Q=eidRings(K,SUB),n=Q.rings.length,M=2*NS,pos=new Float32Array(n*M*3),o=[0,0,0],iN=K.nb-1,iH=K.nb+S.NN;
  for(let i=0;i<n;i++){const r=Q.rings[i],k=Q.own[i],t=k<=iN?0:k>=iH?1:(k-iN)/(iH-iN),ang=(P.yaw||0)*t*t*(3-2*t),ca=Math.cos(ang),sa=Math.sin(ang),ax=(r[0]+r[2])/2*(1-t)+K.piv*t;
    for(let j=0;j<M;j++){const jj=j<=NS?j:M-j,sg=j<=NS?1:-1;eidRingPt(r,jj,NS,o);const x=o[0]-ax,z=o[2]*sg,q=(i*M+j)*3;pos[q]=ax+x*ca+z*sa;pos[q+1]=o[1];pos[q+2]=-x*sa+z*ca}}
  return{pos,K,Q,n,iN,iH}}
function skHeadPt(S,p,P,out){const N=S.pose.neutral,c0=Math.cos(N.ph),s0=Math.sin(N.ph),dx=p[0]-N.hx,dy=p[1]-N.hy,u=dx*c0+dy*s0,v=-dx*s0+dy*c0,c=Math.cos(P.ph),s=Math.sin(P.ph);
  const x=P.hx+u*c-v*s,y=P.hy+u*s+v*c,pv=P.hx+S.piv*c,ca=Math.cos(P.yaw||0),sa=Math.sin(P.yaw||0),X=x-pv;out[0]=pv+X*ca+p[2]*sa;out[1]=y;out[2]=-X*sa+p[2]*ca;return out}
/* add-ons on the skin, for the right side, mirrored. A.grid(NI,NJ,fn,rect): a sheet, fn(f,v) -> [rib number k, angle a, height h]; rect = [x,y,w,h] px of
   its texture block. A.strip(n,path,rect): a feather, path(t) -> [k,a,h,half width]. */
function skAddons(S,Q,pos,uv,idx,base,sex,hd){if(!S.addons)return 0;const o=[0,0,0],W=S.TW,H=S.TH,P=[],UV=[],I=[],HF=[];
  const quad=(ni,nj,b)=>{for(let i=0;i<ni;i++)for(let j=0;j<nj;j++){const a=b+i*(nj+1)+j,c=a+nj+1;I.push(a,c,a+1,a+1,c,c+1)}};
  const A={onHead:0,S0:{pos:S._p0,Q,n:Q.rings.length,iN:S._iN},sheet(NI,NJ,fn,rc){const b=P.length/3;for(let i=0;i<=NI;i++)for(let j=0;j<=NJ;j++){const q=fn(i/NI,j/NJ);P.push(q[0],q[1],q[2]);HF.push(A.onHead);UV.push((rc[0]+rc[2]*q[3])/W,1-(rc[1]+rc[3]*q[4])/H)}quad(NI,NJ,b)},grid(NI,NJ,fn,rc){const b=P.length/3;for(let i=0;i<=NI;i++)for(let j=0;j<=NJ;j++){const f=i/NI,v=j/NJ,q=fn(f,v);eidAt(Q,q[0],q[1],q[2],o);P.push(o[0],o[1],o[2]);HF.push(A.onHead);UV.push((rc[0]+2+(rc[2]-4)*f)/W,1-(rc[1]+2+(rc[3]-4)*v)/H)}quad(NI,NJ,b)},
    strip(n,path,rc){const b=P.length/3,C=[];for(let i=0;i<=n;i++){const t=i/n,q=path(t);eidAt(Q,q[0],q[1],q[2],o);C.push([o[0],o[1],o[2],q[3],q[0],q[1],q[2]])}
      for(let i=0;i<=n;i++){const c=C[i],a=C[Math.max(0,i-1)],d=C[Math.min(n,i+1)],tx=d[0]-a[0],ty=d[1]-a[1],tz=d[2]-a[2],s1=eidAt(Q,c[4],c[5]+.05,c[6],[0,0,0]);let bx=s1[0]-c[0],by=s1[1]-c[1],bz=s1[2]-c[2];
        const tl=tx*tx+ty*ty+tz*tz||1,dp=(bx*tx+by*ty+bz*tz)/tl;bx-=tx*dp;by-=ty*dp;bz-=tz*dp;const bl=Math.hypot(bx,by,bz)||1,w=c[3]/bl,up=eidAt(Q,c[4],c[5],c[6]+.0018,[0,0,0]);
        P.push(c[0]-bx*w,c[1]-by*w,c[2]-bz*w, up[0],up[1],up[2], c[0]+bx*w,c[1]+by*w,c[2]+bz*w);HF.push(A.onHead,A.onHead,A.onHead);const v=1-(rc[1]+2+(rc[3]-4)*i/n)/H;UV.push((rc[0]+2)/W,v,(rc[0]+rc[2]/2)/W,v,(rc[0]+rc[2]-2)/W,v)}quad(n,2,b)}};
  S.addons(A,sex);
  const nR=P.length/3;for(let sd=0;sd<2;sd++){for(let i=0;i<nR;i++){pos.push(P[i*3],P[i*3+1],sd?-P[i*3+2]:P[i*3+2]);hd.push(HF[i]);uv.push(UV[i*2],UV[i*2+1])}
    for(let i=0;i<I.length;i+=3){if(sd)idx.push(base+nR+I[i],base+nR+I[i+2],base+nR+I[i+1]);else idx.push(base+I[i],base+I[i+1],base+I[i+2])}}
  return 2*nR}
function skGeo(S,sex){skInit(S);if(S.c.geo[sex])return S.c.geo[sex];const NS=S.NS,M=2*NS,N=S.pose.neutral,SUB=skSub(S,skKeyRibs(S,N)),S0=skSkin(S,N,SUB),n=S0.n,TW=S.TW,TH=S.TH;
  const U=[0],uw=S.uw||[1.5,2.3];for(let i=1;i<n;i++){const a=S0.Q.rings[i-1],b=S0.Q.rings[i],d=Math.max(Math.hypot(b[0]-a[0],b[1]-a[1]),Math.hypot(b[2]-a[2],b[3]-a[3]));U.push(U[i-1]+d*(S0.Q.own[i]>=S0.iH-1?uw[1]:S0.Q.own[i]>=S0.iN?uw[0]:1))}
  for(let i=0;i<n;i++)U[i]=.004+.992*U[i]/U[n-1];
  const pos=[],uv=[],idx=[];for(let i=0;i<n;i++)for(let j=0;j<M;j++){const jj=j<=NS?j:M-j;uv.push(U[i],1-(2+508*jj/NS)/TH)}
  for(let i=0;i<n-1;i++)for(let j=0;j<M;j++){const a=i*M+j,b=i*M+(j+1)%M,c=a+M,d=b+M;idx.push(a,b,c,b,d,c)}
  /* eyes: a flattened ball each side set into the skin; texture block (880,520) 40x40: iris with the pupil in the middle */
  const E=(S.eye[sex]||S.eye.M||S.eye),nv0=n*M,eyeP=[],c0=Math.cos(N.ph),s0=Math.sin(N.ph),ex=N.hx+E[0]*c0-E[1]*s0,ey=N.hy+E[0]*s0+E[1]*c0;let ez=0;{let bd=1e9;for(let i=0;i<n;i++)for(let j=1;j<NS;j++){const q=(i*M+j)*3,d=Math.hypot(S0.pos[q]-ex,S0.pos[q+1]-ey);if(d<bd){bd=d;ez=S0.pos[q+2]}}}
  /* S.tilt: the eye lies in the slope of the skin round it (a head that narrows fast towards the crown and bill would bury half of a straight one) */
  let ta=0,tb=0;if(S.tilt){let xx=1e-12,yy=1e-12,xy=0,xz=0,yz=0;for(let i=0;i<n;i++)for(let j=1;j<NS;j++){const q=(i*M+j)*3,dx=S0.pos[q]-ex,dy=S0.pos[q+1]-ey;if(Math.hypot(dx,dy)<E[2]*2.2){const z=S0.pos[q+2]-ez;xx+=dx*dx;yy+=dy*dy;xy+=dx*dy;xz+=dx*z;yz+=dy*z}}const D=xx*yy-xy*xy;if(D>1e-20){ta=Math.max(-1,Math.min(1,(xz*yy-yz*xy)/D));tb=Math.max(-1,Math.min(1,(yz*xx-xz*xy)/D))}}
  for(const sd of [1,-1]){const b=eyeP.length/3+nv0,A=12,B=5,r=E[2];for(let i=0;i<=B;i++)for(let j=0;j<=A;j++){const th=Math.PI*.5*i/B,ph=2*Math.PI*j/A,rr=Math.sin(th)*r;eyeP.push(ex+Math.cos(ph)*rr,ey+Math.sin(ph)*rr,sd*(ez-r*(.22-(S.lift||0))+Math.cos(th)*r*.62+ta*Math.cos(ph)*rr+tb*Math.sin(ph)*rr));uv.push((900+16*Math.cos(ph)*Math.sin(th))/TW,1-(540+16*Math.sin(ph)*Math.sin(th))/TH)}
    for(let i=0;i<B;i++)for(let j=0;j<A;j++){const a=b+i*(A+1)+j,c=a+A+1;if(sd>0)idx.push(a,c,a+1,a+1,c,c+1);else idx.push(a,a+1,c,a+1,c+1,c)}}
  const addP=[],addH=[];S._p0=S0.pos;S._iN=S0.iN;skAddons(S,S0.Q,addP,uv,idx,nv0+eyeP.length/3,sex,addH);
  const full=(Sk,P)=>{const a=new Float32Array(nv0*3+eyeP.length+addP.length),o=[0,0,0];a.set(Sk.pos);for(let i=0;i<eyeP.length;i+=3){skHeadPt(S,[eyeP[i],eyeP[i+1],eyeP[i+2]],P,o);a[nv0*3+i]=o[0];a[nv0*3+i+1]=o[1];a[nv0*3+i+2]=o[2]}const b0=nv0*3+eyeP.length;a.set(addP,b0);for(let i=0;i<addH.length;i++)if(addH[i]){skHeadPt(S,[addP[i*3],addP[i*3+1],addP[i*3+2]],P,o);a[b0+i*3]=o[0];a[b0+i*3+1]=o[1];a[b0+i*3+2]=o[2]}return a};
  const g=new THREE.BufferGeometry(),P0=full(S0,N);g.setAttribute('position',new THREE.BufferAttribute(P0,3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(uv),2));g.setIndex(idx);g.computeVertexNormals();
  const N0=g.attributes.normal.array.slice(),mp=[],mn=[],tmp=new THREE.BufferGeometry();tmp.setIndex(idx);
  for(const [nm,P] of S.morph){const a=full(skSkin(S,P,SUB),P);tmp.setAttribute('position',new THREE.BufferAttribute(a,3));tmp.computeVertexNormals();const nn=tmp.attributes.normal.array,dp=new Float32Array(a.length),dn=new Float32Array(a.length);
    for(let i=0;i<a.length;i++){dp[i]=a[i]-P0[i];dn[i]=nn[i]-N0[i]}mp.push(new THREE.BufferAttribute(dp,3));mn.push(new THREE.BufferAttribute(dn,3))}
  g.computeBoundingBox();const bb0=g.boundingBox.clone();g.morphAttributes.position=mp;g.morphAttributes.normal=mn;g.morphTargetsRelative=true;g.boundingBox=bb0;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,S.len*.15,0),S.len*1.1);
  return S.c.geo[sex]={g,S0,U,n,NS,M,names:S.morph.map(m=>m[0])}}
function skTex(S,sex){if(S.nb)return nbTex(S,sex);if(S.c.tex[sex])return S.c.tex[sex];const G=skGeo(S,sex),W=S.TW,H=S.TH,NS=G.NS,M=G.M,P=G.S0.pos,n=G.n;
  const cv=document.createElement('canvas'),cr=document.createElement('canvas');cv.width=cr.width=W;cv.height=cr.height=H;const g=cv.getContext('2d'),gr=cr.getContext('2d');
  g.fillStyle='#777';g.fillRect(0,0,W,H);gr.fillStyle='#0c0';gr.fillRect(0,0,W,H);
  const im=g.createImageData(W,512),ir=gr.createImageData(W,512),D=im.data,E=ir.data,N=S.pose.neutral,c0=Math.cos(N.ph),s0=Math.sin(N.ph),paint=S.paint[sex]||S.paint.M,GI={iN:0,iH:0,S};
  for(let i=0;i<n;i++){if(!GI.iN&&G.S0.Q.own[i]>=G.S0.iN)GI.iN=i;if(!GI.iH&&G.S0.Q.own[i]>=G.S0.iH)GI.iH=i}
  const lin=v=>{v=Math.min(1,Math.max(0,v));return Math.round(255*(v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055))},q={x:0,y:0,z:0,a:0,hu:0,hv:0,ri:0,wH:0};let ic=0;
  for(let px=0;px<W;px++){const u=(px+.5)/W;while(ic<n-2&&G.U[ic+1]<u)ic++;const fu=Math.min(1,Math.max(0,(u-G.U[ic])/(G.U[ic+1]-G.U[ic])));
    for(let py=0;py<512;py++){const fj=Math.min(NS,Math.max(0,(py-2)/508*NS)),j=Math.min(NS-1,Math.floor(fj)),fv=fj-j,a0=(ic*M+j)*3,a1=a0+3,b0=a0+M*3,b1=b0+3,w00=(1-fu)*(1-fv),w01=(1-fu)*fv,w10=fu*(1-fv),w11=fu*fv;
      q.x=P[a0]*w00+P[a1]*w01+P[b0]*w10+P[b1]*w11;q.y=P[a0+1]*w00+P[a1+1]*w01+P[b0+1]*w10+P[b1+1]*w11;q.z=P[a0+2]*w00+P[a1+2]*w01+P[b0+2]*w10+P[b1+2]*w11;
      q.a=Math.PI*fj/NS;q.ri=ic+fu;const dx=q.x-N.hx,dy=q.y-N.hy;q.hu=dx*c0+dy*s0;q.hv=-dx*s0+dy*c0;q.px=px;q.py=py;q.wH=eSm(GI.iN,GI.iH,q.ri);
      const c=paint(q,GI,sex),k=(py*W+px)*4;D[k]=lin(c[0]);D[k+1]=lin(c[1]);D[k+2]=lin(c[2]);D[k+3]=255;E[k]=0;E[k+1]=Math.round(255*(c[3]??.8));E[k+2]=0;E[k+3]=255}}
  g.putImageData(im,0,0);gr.putImageData(ir,0,0);
  const dr=S.draw&&(S.draw[sex]||S.draw.M);if(dr)dr(g,gr,G,GI,sex);
  {/* the eye */const e=S.eye[sex]||S.eye.M||S.eye;g.fillStyle=e[3]||'#0b0705';g.fillRect(878,518,44,44);g.fillStyle='#050404';g.beginPath();g.arc(900,540,16*(e[4]??1),0,6.2832);g.fill();
    g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.arc(896,535,1.6,0,6.2832);g.fill();gr.fillStyle='rgb(0,34,0)';gr.fillRect(878,518,44,44)}
  const mk=(c,srgb)=>{const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t};
  return S.c.tex[sex]={map:mk(cv,true),rough:mk(cr,false),GI}}
function skMat(S,sex){if(S.c.mat[sex])return S.c.mat[sex];const T=skTex(S,sex);
  return S.c.mat[sex]=new THREE.MeshStandardMaterial({map:T.map,roughnessMap:T.rough,roughness:1,metalness:0,envMapIntensity:.45,side:THREE.DoubleSide})}
function skModel(S,sex){const G=skGeo(S,sex),g=new THREE.Group(),bodyP=new THREE.Group(),mat=skMat(S,sex),mesh=new THREE.Mesh(G.g,mat);mesh.morphTargetInfluences=G.names.map(()=>0);mesh.morphTargetDictionary=Object.fromEntries(G.names.map((n,i)=>[n,i]));
  mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;const k=((S.k&&S.k[sex])||1)*(.955+.09*Math.random());   /* each bird its own size */
  mesh.scale.setScalar(k);g.add(bodyP);bodyP.add(mesh);
  const I=mesh.morphTargetInfluences,D=mesh.morphTargetDictionary,headG=new THREE.Group();g.add(headG);
  const m={g,mesh,bodyP,headG,bodyG:g,legs:[],rig:[],sex,k,S,
    pose(p){let xs=0;for(const n of S.xn){I[D[n]]=p[n]||0;xs+=p[n]||0}const yw=p.yaw||0,ay=Math.min(1.2,Math.abs(yw)),sl=(p.sleep||0)*(1-Math.min(1,xs)),w=(1-sl)*(1-Math.min(1,xs));
      I[D.alert]=(p.alert||0)*w;I[D.fast]=(p.fast||0)*w;I[D.relax]=(p.relax||0)*w;I[D.stand]=(p.stand||0)*w;
      const y1=ay<=.6?ay/.6:(1.2-ay)/.6,y2=ay<=.6?0:(ay-.6)/.6;I[D.yawL1]=yw>0?y1*w:0;I[D.yawL2]=yw>0?y2*w:0;I[D.yawR1]=yw<0?y1*w:0;I[D.yawR2]=yw<0?y2*w:0;
      I[D.sleep1]=sl<=.5?sl*2:(1-sl)*2;I[D.sleep2]=sl<=.5?0:(sl-.5)*2},
    swim(){m.lift=0}};
  {/* and its own carriage until something drives it: at ease to a degree, upright, or looking aside */const r=Math.random(),yw=Math.random()<.4?(Math.random()-.5)*1.4:0;m.pose(r<.5?{relax:.15+Math.random()*.85,yaw:yw}:r<.72?{alert:.3+Math.random()*.7,yaw:yw}:{yaw:yw});if(self.__NBPOSE){m.pose(self.__NBPOSE);mesh.scale.setScalar(m.k=(S.k&&S.k[sex])||1)}}
  if(self.__LINT){const N=S.pose.neutral,hl=S.HL,hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));
    hg.boundingBox=new THREE.Box3(new THREE.Vector3(N.hx-hl*.25,N.hy-hl*.35,-hl*.25),new THREE.Vector3(N.hx+hl*1.1,N.hy+hl*.6,hl*.25));const hm=new THREE.Mesh(hg,mat);hm.name='birdhead';hm.frustumCulled=false;mesh.add(hm)}
  return m}
/* life on the water for any one-skin swimmer (the eider's, without the haul-out): carriage follows what the bird is doing, the head moves
   in looks held still between, each bird has its own size, ease and sleeping side */
function skLife(d,dt,thr){const m=d.m,Sw=d.swm||{v:0,md:'rest'};let E=d.el;
  if(!E){E=d.el={al:0,fa:0,re:.5,sl:0,yw:0,ty:0,nt:1+Math.random()*3,rb:Math.random(),scan:6+Math.random()*25,sc:0};const k=m.k*(.96+Math.random()*.08);m.mesh.scale.set(k*(.98+Math.random()*.04),k*(.98+Math.random()*.04),k*(Math.random()<.5?-1:1))}
  const vr=(Sw.v||0)/(.28*(d.vk||1)),asleep=d.st==='rest'&&!thr;
  if(E.sc>0)E.sc-=dt;else if((E.scan-=dt)<=0){E.scan=(8+Math.random()*30)*(.6+E.rb);E.sc=asleep?0:1.5+Math.random()*3}
  const crt=d.st==='court',tAl=thr||crt?1:E.sc>0?.75:0,tFa=d.st==='upend'?1:d.st==='dive'||d.st==='surf'?.7:thr?.35:eSm(.8,1.2,vr)*(1-tAl),tRe=(1-tAl)*(1-tFa)*(Sw.md==='rest'||Sw.md==='look'?1:eSm(.75,.3,vr))*(.55+.45*E.rb),tSl=asleep?1:0;
  const ez=(v,t,up,dn)=>v+(t-v)*Math.min(1,dt*(t>v?up:dn));E.al=ez(E.al,tAl,5,1.2);E.fa=ez(E.fa,tFa,1.6,1);E.re=ez(E.re,tRe,.5,1.5);E.sl=ez(E.sl,tSl,.45,2.5);
  if((E.nt-=dt)<=0){E.nt=(E.al>.4?.5:1.2)+Math.random()*(E.al>.4?1.5:4.5);const r=Math.random();E.ty=r<.35?0:(Math.random()<.5?-1:1)*(r<.75?.3+Math.random()*.3:.7+Math.random()*.45)}
  if(crt)E.ty=Math.sin(performance.now()*.009+E.rb*6)*.55;   /* courting grebes shake their heads at each other */
  E.yw+=((E.sl>.2?0:E.ty)-E.yw)*Math.min(1,dt*7);
  E.sn=ez(E.sn||0,d.st==='snork'?1:0,2.5,2.5);m.pose({alert:E.al,fast:E.fa,relax:E.re,yaw:E.yw,sleep:E.sl,snork:E.sn})}
/* shared paint helpers */
const skN=(q,fx,fy,o)=>eNoise(q.px*fx+(o||0),q.py*fy);
/* a scapular shell like the eider's: lies over the upper side from rib kA back to kB, its free lower edge hanging over the flank */
function skShell(A,kA,kB,rc,o){o=o||{};const a0=o.aT??.16,aL=o.aB??1.12,th=o.h??.0055;A.grid(o.NI||16,o.NJ||6,(f,v)=>{const k=kA+(kB-kA)*f,aB0=aL+.2*eSm(.3,1,f),tp=eSm(.8,1,f),aT=a0+(.8-a0)*tp*tp,aB=aT+(aB0-aT)*eSm(0,.2,f)*(1-.75*tp*tp);
    return[k,aT+(aB-aT)*v,.0002+.0013*eSm(0,.12,f)+(th*eSm(0,.75,v)+.003*eSm(.7,1,f)*v)*eSm(0,.22,f)-.0015*eSm(.5,0,v)]},rc)}

/* ---- telkkä, common goldeneye (Bucephala clangula). Ribs traced from a side-on drake (refs/goldeneye.json, photo 569332323): the head a tall
   triangle with its peak just behind the eye, forehead and bill one slope, almost no neck showing. The duck uses the same skin, a tenth smaller. ---- */
SKB.goldeneye={k:{M:1.07,F:.97},fan:10,NN:4,
  body:[
    [-.1345,.0017,-.1345,-.0113,.004,.47,2.2,2.2],
    [-.1181,.0174,-.1181,-.0226,.018,.47,2.2,2.2],
    [-.1007,.0229,-.1007,-.0361,.031,.47,2.2,2.2],
    [-.0833,.0336,-.0833,-.042,.0454,.47,2.2,2.2],
    [-.0658,.0418,-.0658,-.0475,.0536,.47,2.2,2.2],
    [-.0484,.0525,-.0484,-.0506,.0618,.47,2.2,2.2],
    [-.031,.0597,-.031,-.0517,.0668,.47,2.2,2.2],
    [-.0136,.0641,-.0136,-.0516,.0694,.47,2.2,2.2],
    [.0038,.0665,.0038,-.05,.0699,.47,2.2,2.2],
    [.0213,.0672,.0213,-.0478,.0691,.47,2.2,2.4603],
    [.0266,.0676,.0473,-.0419,.0646,.47,2.2,2.6691],
    [.0316,.068,.0726,-.0337,.0614,.47,2.2,2.785],
    [.0367,.0681,.0971,-.0236,.0593,.47,2.2,2.785],
    [.0417,.068,.1204,-.0109,.058,.47,2.2,2.6691],
    [.0467,.0676,.138,.008,.0545,.47,2.2,2.4603],
    [.0513,.0691,.125,.0301,.0401,.47,2.2,2.2]],
  head:[
    [0,.0376,.056,0,.0209,.45,2,2.1],
    [.0077,.0512,.0563,.0003,.0218,.45,2,2.1],
    [.0136,.0634,.0568,.0007,.0236,.45,2,2.1],
    [.0197,.0747,.0573,.0012,.0256,.45,2,2.1],
    [.0264,.0851,.0579,.0018,.0276,.45,2,2.1],
    [.0345,.0937,.0586,.0024,.0285,.45,2,2.1],
    [.0462,.0959,.0593,.003,.0285,.45,2,2.1],
    [.0576,.0939,.06,.0037,.028,.45,2,2.1],
    [.0675,.0881,.0675,.0102,.0241,.45,2,2.1],
    [.0753,.0798,.0753,.0158,.0198,.45,2,2.1],
    [.0804,.0698,.0804,.016,.0155,.45,2,2.1],
    [.0858,.06,.0858,.0158,.0116,.45,2,2.1],
    [.092,.0509,.092,.0155,.0097,.45,2,2.1],
    [.0993,.0428,.0993,.0152,.0091,.45,2,2.1],
    [.1084,.0369,.1084,.0154,.0084,.45,2,2.1],
    [.1177,.0313,.1177,.0158,.0077,.45,2,2.1],
    [.127,.0261,.127,.0163,.007,.45,2,2.1],
    [.1335,.0212,.1335,.0158,.0046,.45,2.4,2.4]],
  pose:{neutral:{hx:.050,hy:.044,ph:-.07,tT:1,tB:.9,bS:.5},alert:{hx:.058,hy:.080,ph:.03,tT:1.1,tB:1.15,bS:.3,waist:.12,puff:-.3},fast:{hx:.076,hy:.036,ph:-.03,flat:1,dT:[.85,.52],tT:.7},relax:{hx:.040,hy:.035,ph:-.11,puff:1},
    sleep1:{hx:.044,hy:.046},sleep2:{hx:.022,hy:.024,ph:-.2}},
  eye:{M:[.0572,.0528,.0052,'#e9b500',.4],F:[.0572,.0528,.005,'#e9e4ae',.4]},
  addons(A,sex){skShell(A,10.3,3.6,[0,520,512,256],{h:.004});A.strip(6,t=>[4.0+(1.1-4.0)*t,.7+(.38-.7)*t,.0035-.002*t,.0095*(1-t*.8)+.001],[600,520,64,256])},
  paint:{
    M(q,G){const W=[.84,.84,.83],K=[.011,.012,.014],{x,y,a,hu,hv,ri}=q;let c=W,rough=.8;
      const back=eSm(.72,.6,a)*eSm(G.iH-.5,G.iN+1,ri)+eSm(.5,.38,a)*eSm(G.iN,G.iN+1.5,ri),rear=eSm(-.03,-.042,x+1.2*Math.max(0,Math.min(.03,y))+.02*eSm(.9,.4,a));
      c=eMix(c,K,Math.max(back,rear));c=eMix(c,[.05,.05,.055],eSm(-.1,-.125,x)*.6);if(Math.max(back,rear)>.5)rough=.6;
      const wh=eSm(G.iH-1.6,G.iH-.4,ri);
      if(wh>0){let h=eMix([.009,.013,.012],[.010,.052,.03],eSm(.09,.03,hu)*eSm(.15,1,q.a)*(.75+.25*skN(q,.02,.02,3))),rg=.58;
        {const dv=hv-.0369,du=hu-.0697-dv*.27,d=Math.hypot(du/.0108,dv/.0148);h=eMix(h,W,eSm(1.06,.94,d));if(d<1)rg=.8}
        const bl=eSm(.079,.081,hu-(hv-.016)*.33);h=eMix(h,[.012,.012,.013],bl);if(bl>.5)rg=.38;
        c=eMix(c,h,wh);rough=rough+(rg-rough)*wh}
      return[c[0],c[1],c[2],rough]},
    F(q,G){const{x,y,a,hu,hv,ri}=q;let c=eMix([.13,.135,.145],[.062,.062,.068],eSm(1.0,.55,a)),rough=.84;
      c=eMix(c,[.72,.72,.70],eSm(2.2,2.6,a)*eSm(-.11,-.07,x));c=eMix(c,[.05,.05,.055],eSm(-.085,-.12,x));
      const col=eSm(G.iN+.6,G.iN+1.8,ri)*eSm(G.iH-.3,G.iH-1.4,ri);c=eMix(c,[.74,.74,.72],col);
      const wh=eSm(G.iH-1.5,G.iH-.5,ri);
      if(wh>0){let h=eMix([.085,.04,.018],[.06,.027,.012],eSm(.3,.8,skN(q,.06,.06,5))*.6),rg=.8;
        const bl=eSm(.079,.081,hu-(hv-.016)*.33);let b=[.022,.022,.024];b=eMix(b,[.55,.33,.03],eSm(.111,.114,hu)*eSm(.1295,.1265,hu));h=eMix(h,b,bl);if(bl>.5)rg=.45;
        c=eMix(c,h,wh);rough=rough+(rg-rough)*wh}
      return[c[0],c[1],c[2],rough]}},
  draw:{
    M(g,gr){/* scapulars: black above, white below crossed by thin black slanting lines; the white wing panel under a black line; black to the rear */
      g.fillStyle='#e9e9e7';g.fillRect(0,514,516,268);g.fillStyle='#0b0c0e';g.fillRect(0,514,516,96);g.strokeStyle='#0b0c0e';g.lineCap='round';g.lineWidth=8;
      for(let i=0;i<7;i++){const x=40+i*40;g.beginPath();g.moveTo(x,606);g.quadraticCurveTo(x+40,650,x+96,694);g.stroke()}
      g.lineWidth=5;g.beginPath();g.moveTo(150,704);g.lineTo(516,708);g.stroke();
      g.fillStyle='#0b0c0e';g.beginPath();g.moveTo(360,514);g.lineTo(516,514);g.lineTo(516,782);g.lineTo(350,782);g.lineTo(372,712);g.lineTo(470,700);g.lineTo(430,640);g.closePath();g.fill();
      g.fillStyle='#0c0c0e';g.fillRect(596,514,72,268);gr.fillStyle='rgb(0,170,0)';gr.fillRect(0,514,680,268)},
    F(g,gr,G,GI){/* grey scaled flanks and breast: each feather a darker centre with a pale grey fringe */
      g.save();g.beginPath();g.rect(0,0,1024,512);g.clip();let sd=9;const rn=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296},x1=G.U[GI.iN+1]*1024;
      for(let x=x1;x>20;x-=11)for(let r=0;r<24;r++){const y=60+r*15+((Math.round(x/11)&1)?7:0);if(y>410)continue;const v=.85+rn()*.3;eidFeather(g,x+(rn()-.5)*5,y+(rn()-.5)*5,22,14,(rn()-.5)*.3,-1,{fr:eCss([.155*v,.16*v,.17*v]),dk:eCss([.095,.095,.104]),bars:0,cen:.7,al:.85})}
      g.restore();
      g.fillStyle=eCss([.05,.05,.055]);g.fillRect(0,514,516,268);g.save();g.beginPath();g.rect(0,514,516,268);g.clip();
      for(let x=530;x>-40;x-=30)for(let r=0;r<9;r++){const y=526+r*30+((x/30)&1?15:0);eidFeather(g,x+(rn()-.5)*8,y+(rn()-.5)*6,70,40,.05,1,{fr:eCss([.15,.155,.165]),dk:eCss([.045,.045,.05]),bars:0,cen:.8})}
      g.fillStyle='#e6e6e3';g.beginPath();g.ellipse(330,742,110,22,.03,0,6.2832);g.fill();g.restore();
      g.fillStyle='#101012';g.fillRect(596,514,72,268);gr.fillStyle='rgb(0,205,0)';gr.fillRect(0,514,680,268)}}};
/* ---- isokoskelo, goosander (Mergus merganser). Ribs traced from a side-on drake (refs/goosan.json, photo 343854137): long low body, the head
   long with a full nape, thin hooked bill. The duck uses the same skin a little smaller, with a shaggy crest on the nape. ---- */
SKB.goosan={k:{M:1,F:.92},fan:10,NN:4,
  body:[
    [-.1963,.0444,-.1963,.0065,.0123,.47,2.2,2.2],
    [-.1656,.0573,-.1656,-.0259,.0406,.47,2.2,2.2],
    [-.1338,.0664,-.1338,-.0506,.0666,.47,2.2,2.2],
    [-.1021,.0771,-.1021,-.0641,.0918,.47,2.2,2.2],
    [-.0704,.0836,-.0704,-.0705,.1002,.47,2.2,2.2],
    [-.0386,.0871,-.0386,-.0724,.1037,.47,2.2,2.2],
    [-.0069,.0864,-.0069,-.0713,.1025,.47,2.2,2.2],
    [.0248,.083,.0248,-.0669,.0974,.47,2.2,2.2],
    [.0566,.0763,.0566,-.0594,.0882,.47,2.2,2.2],
    [.0883,.0639,.0883,-.0489,.0734,.47,2.2,2.4603],
    [.0942,.0601,.119,-.0392,.0643,.47,2.2,2.6691],
    [.0994,.0558,.1432,-.028,.0574,.47,2.2,2.785],
    [.1047,.0516,.1665,-.0149,.0531,.47,2.2,2.785],
    [.1096,.0468,.1873,.0017,.0506,.47,2.2,2.6691],
    [.1151,.0432,.196,.0259,.0448,.47,2.2,2.4603],
    [.1183,.0488,.1864,.0508,.0354,.47,2.2,2.2]],
  head:[
    [.0038,.0144,.0595,0,.0178,.45,2,2.1],
    [.0001,.034,.0606,.016,.0196,.45,2,2.1],
    [.0058,.0511,.0623,.0202,.0199,.45,2,2.1],
    [.0174,.0636,.0642,.0223,.0193,.45,2,2.1],
    [.0304,.0741,.0664,.0235,.0192,.45,2,2.1],
    [.0435,.0835,.0687,.0244,.0199,.45,2,2.1],
    [.0591,.0864,.0711,.025,.0194,.45,2,2.1],
    [.0746,.0851,.0746,.0252,.0186,.45,2,2.1],
    [.0891,.0797,.0891,.024,.0163,.45,2,2.1],
    [.1016,.071,.1016,.0214,.0101,.45,2,2.1],
    [.111,.0594,.111,.02,.0074,.45,2,2.1],
    [.1195,.0471,.1195,.0188,.007,.45,2,2.1],
    [.1293,.0361,.1293,.0174,.0065,.45,2,2.1],
    [.1416,.0281,.1416,.0146,.0059,.45,2,2.1],
    [.1546,.0217,.1546,.012,.0053,.45,2,2.1],
    [.1684,.0173,.1684,.0082,.0046,.45,2,2.1],
    [.1802,.0097,.1749,.0062,.0042,.45,2,2.1],
    [.1761,.0054,.1761,.0029,.002,.45,2,2.1]],
  pose:{neutral:{hx:.118,hy:.056,ph:.03,tT:1,tB:.9,bS:.5},alert:{hx:.127,hy:.082,ph:.09,tT:1.1,tB:1.1,bS:.35,waist:.1,puff:-.3},fast:{hx:.15,hy:.036,ph:.08,flat:1,dT:[.85,.52],tT:.7},relax:{hx:.102,hy:.042,ph:-.02,puff:1},
    sleep1:{hx:.1,hy:.055},sleep2:{hx:.055,hy:.05,ph:-.1}},
  extra:{snork:{hx:.165,hy:-.05,ph:-.9,tT:1.2,tB:.8,flat:1}},
  eye:{M:[.0849,.0558,.0046,'#2a1408',.55],F:[.0849,.0558,.0044,'#5a2a12',.5]},
  addons(A,sex){skShell(A,10.3,3.2,[0,520,512,256],{h:.004});A.strip(6,t=>[3.8+(.8-3.8)*t,.7+(.35-.7)*t,.0035-.002*t,.011*(1-t*.8)+.001],[600,520,64,256]);
    if(sex==='F'){A.onHead=1;const k0=SKB.goosan.body.length+SKB.goosan.NN;for(let j=0;j<7;j++)A.strip(4,t=>[k0+3.2-j*.45-t*1.6,.1+.13*(j%4),.001+.014*t*(1-.08*j),.0075*(1-t*.7)],[680,520,40,256]);A.onHead=0}},
  paint:{
    M(q,G){const W=[.84,.83,.80],K=[.012,.013,.014],GR=[.2,.21,.23],{x,y,a,hu,hv,ri}=q;let c=eMix(W,[.84,.74,.62],eSm(.9,1.6,a)*.45),rough=.8;
      const top=eSm(.7,.56,a);c=eMix(c,eMix(GR,K,eSm(-.05,-.01,x)),top*eSm(G.iN+1.5,G.iN,ri));c=eMix(c,GR,eSm(-.1,-.15,x)*eSm(1.9,1.3,a));
      const wh=eSm(G.iH-.6,G.iH+.4,ri);
      if(wh>0){let h=eMix([.009,.013,.012],[.010,.05,.03],eSm(.1,.03,hu)*eSm(.15,1,a)*(.75+.25*skN(q,.02,.02,3))),rg=.58;
        const bl=eSm(.0955,.0975,hu-(hv-.0296)*.85);let b=eMix([.42,.035,.025],[.07,.02,.02],eSm(.55,.2,a)*.9);b=eMix(b,[.05,.03,.03],eSm(.17,.174,hu));h=eMix(h,b,bl);if(bl>.5)rg=.38;
        c=eMix(c,h,wh);rough=rough+(rg-rough)*wh}
      return[c[0],c[1],c[2],rough]},
    F(q,G){const{x,y,a,hu,hv,ri}=q;let c=eMix([.2,.21,.23],[.1,.105,.115],eSm(1.1,.5,a)),rough=.84;
      c=eMix(c,[.74,.73,.70],eSm(1.9,2.4,a));const br=eSm(G.iN-3,G.iN,ri);c=eMix(c,[.6,.6,.58],br*eSm(.6,1.2,a)*.8);
      const wh=eSm(G.iN+1.6,G.iN+2.4,ri);
      if(wh>0){let h=eMix([.2,.075,.022],[.13,.045,.014],eSm(.3,.8,skN(q,.05,.05,5))*.7),rg=.82;
        h=eMix(h,[.72,.7,.66],eSm(.03,.02,hv+(.09-hu)*.25)*eSm(.06,.08,hu)*eSm(1.9,2.5,a));   /* white chin */
        const bl=eSm(.0955,.0975,hu-(hv-.0296)*.85);let b=eMix([.36,.05,.03],[.07,.025,.02],eSm(.55,.2,a)*.9);b=eMix(b,[.05,.03,.03],eSm(.17,.174,hu));h=eMix(h,b,bl);if(bl>.5)rg=.58;
        c=eMix(c,h,wh);rough=rough+(rg-rough)*wh}
      return[c[0],c[1],c[2],rough]}},
  draw:{
    M(g,gr){g.fillStyle='#e8e7e2';g.fillRect(0,514,516,268);g.fillStyle='#0b0c0e';g.beginPath();g.moveTo(0,514);g.lineTo(516,514);g.lineTo(516,560);g.lineTo(330,640);g.lineTo(60,640);g.lineTo(0,600);g.closePath();g.fill();
      g.strokeStyle='#15161a';g.lineWidth=4;g.beginPath();g.moveTo(200,680);g.lineTo(516,650);g.stroke();g.beginPath();g.moveTo(300,720);g.lineTo(516,700);g.stroke();
      const gd=g.createLinearGradient(380,0,516,0);gd.addColorStop(0,'rgba(120,124,132,0)');gd.addColorStop(1,'rgba(120,124,132,1)');g.fillStyle=gd;g.fillRect(380,514,136,268);
      g.fillStyle='#17181b';g.fillRect(596,514,72,268);gr.fillStyle='rgb(0,175,0)';gr.fillRect(0,514,680,268)},
    F(g,gr,G,GI){g.save();g.beginPath();g.rect(0,0,1024,512);g.clip();let sd=9;const rn=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296},x1=G.U[GI.iN]*1024;
      for(let x=x1;x>20;x-=11)for(let r=0;r<22;r++){const y=40+r*15+((Math.round(x/11)&1)?7:0);if(y>330)continue;const v=.85+rn()*.3;eidFeather(g,x+(rn()-.5)*5,y+(rn()-.5)*5,22,14,(rn()-.5)*.3,-1,{fr:eCss([.24*v,.25*v,.27*v]),dk:eCss([.13,.135,.15]),bars:0,cen:.7,al:.8})}
      g.restore();g.fillStyle=eCss([.11,.115,.125]);g.fillRect(0,514,516,268);g.save();g.beginPath();g.rect(0,514,516,268);g.clip();
      for(let x=530;x>-40;x-=30)for(let r=0;r<9;r++){const y=526+r*30+((x/30)&1?15:0);eidFeather(g,x+(rn()-.5)*8,y+(rn()-.5)*6,70,40,.05,1,{fr:eCss([.2,.21,.23]),dk:eCss([.1,.105,.115]),bars:0,cen:.8})}
      g.fillStyle='#e6e6e3';g.beginPath();g.ellipse(340,744,120,22,.03,0,6.2832);g.fill();g.restore();
      g.fillStyle='#1c1c20';g.fillRect(596,514,72,268);g.fillStyle=eCss([.17,.06,.018]);g.fillRect(676,514,48,268);gr.fillStyle='rgb(0,205,0)';gr.fillRect(0,514,730,268)}}};
/* end goosan */
/* ---- tukkasotka, tufted duck (Aythya fuligula). Ribs traced from a side-on drake (refs/tufduc.json, photo 532794621): round high head on a
   short neck, broad bill, compact body; the tuft hangs from the hind crown (long in the drake, a stub in the duck). ---- */
SKB.tufduc={k:{M:1,F:.95},fan:10,NN:4,
  body:[
    [-.1373,.0285,-.1373,.0016,.0087,.47,2.2,2.2],
    [-.1166,.0456,-.1166,-.0171,.0306,.47,2.2,2.2],
    [-.0949,.0526,-.0949,-.0366,.0507,.47,2.2,2.2],
    [-.0732,.0563,-.0732,-.0462,.0667,.47,2.2,2.2],
    [-.0515,.0613,-.0515,-.0528,.0742,.47,2.2,2.2],
    [-.0298,.0661,-.0298,-.0552,.0788,.47,2.2,2.2],
    [-.0081,.0707,-.0081,-.0556,.0821,.47,2.2,2.2],
    [.0136,.073,.0136,-.0543,.0827,.47,2.2,2.2],
    [.0353,.0723,.0353,-.0505,.0798,.47,2.2,2.2],
    [.057,.0682,.057,-.0456,.074,.47,2.2,2.4603],
    [.0624,.0671,.0859,-.0376,.0674,.47,2.2,2.6691],
    [.0676,.0658,.1109,-.0275,.0624,.47,2.2,2.785],
    [.0727,.0642,.1348,-.0151,.0589,.47,2.2,2.785],
    [.0777,.0622,.1557,.0017,.0556,.47,2.2,2.6691],
    [.0824,.0596,.161,.0268,.0461,.47,2.2,2.4603],
    [.087,.0568,.148,.0503,.0319,.47,2.2,2.2]],
  head:[
    [.0037,.012,.0633,0,.0207,.45,2,2.1],
    [.0005,.0291,.0636,.0001,.0236,.45,2,2.1],
    [0,.0441,.0641,.0003,.0264,.45,2,2.1],
    [.0019,.0582,.0646,.0005,.027,.45,2,2.1],
    [.0077,.0705,.0652,.0007,.027,.45,2,2.1],
    [.0175,.0797,.0659,.0009,.027,.45,2,2.1],
    [.0295,.0852,.0666,.0012,.027,.45,2,2.1],
    [.0423,.085,.0673,.0014,.027,.45,2,2.1],
    [.0545,.0817,.0673,.0014,.027,.45,2,2.1],
    [.0652,.0749,.0673,.0014,.025,.45,2,2.1],
    [.0739,.0661,.0739,.0061,.0185,.45,2,2.1],
    [.0814,.0562,.0814,.0131,.0119,.45,2,2.1],
    [.0861,.0449,.0861,.0115,.0105,.45,2,2.1],
    [.0934,.0355,.0934,.0089,.0105,.45,2,2.1],
    [.1027,.0278,.1027,.0058,.0105,.45,2,2.1],
    [.1121,.0203,.1121,.0042,.0105,.45,2,2.1],
    [.1216,.0132,.1216,.0027,.0105,.45,2,2.1],
    [.1314,.0066,.1314,.0041,.0053,.45,2,2.1]],
  pose:{neutral:{hx:.07,hy:.06,ph:-.05,tT:1,tB:.9,bS:.5},alert:{hx:.078,hy:.088,ph:.03,tT:1.1,tB:1.15,bS:.3,waist:.1,puff:-.3},fast:{hx:.095,hy:.05,ph:0,flat:1,dT:[.85,.52],tT:.7},relax:{hx:.058,hy:.048,ph:-.1,puff:1},
    sleep1:{hx:.06,hy:.06},sleep2:{hx:.03,hy:.035,ph:-.2}},
  eye:{M:[.06,.0447,.0046,'#f0a800',.4],F:[.06,.0447,.0044,'#e08a00',.42]},
  addons(A,sex){skShell(A,10.3,3.4,[0,520,512,256],{h:.004,aB:.6});A.strip(6,t=>[3.8+(1.0-3.8)*t,.7+(.38-.7)*t,.0035-.002*t,.0095*(1-t*.8)+.001],[600,520,64,256]);
    A.onHead=1;const k0=SKB.tufduc.body.length+SKB.tufduc.NN,L=sex==='M'?1:.4;for(let j=0;j<5;j++)A.strip(5,t=>[k0+4.4-j*.25-t*(4*L+.4),.06+.09*j,.001+.016*L*Math.sin(Math.min(1,t*1.3)*1.6)+.004*t,.0032*(1-t*.8)],[680,520,40,256]);A.onHead=0},
  paint:{
    M(q,G){const W=[.84,.84,.84],K=[.006,.006,.008],{x,y,a,hu,hv,ri}=q;let c=K,rough=.8;
      const yt=ePL([[-.09,.03],[-.06,.046],[.005,.034],[.06,.044],[.072,.03]],x),pan=eSm(yt+.003,yt-.003,y)*eSm(.073,.066,x)*eSm(-.092,-.08,x-.5*Math.max(0,.03-y));
      c=eMix(c,W,pan);if(pan>.5)rough=.8;c=eMix(c,[.05,.045,.045],eSm(2.5,2.9,a)*.5);
      const wh=eSm(G.iN+1,G.iH,ri);
      if(wh>0){let h=eMix([.010,.009,.012],[.022,.009,.032],eSm(.085,.03,hu)*eSm(.15,1,a)*(.7+.3*skN(q,.02,.02,3))),rg=.58;
        const bl=eSm(.0865,.0885,hu-(hv-.02)*.12);let b=eMix([.15,.19,.27],[.11,.14,.2],eSm(.9,.3,a)*.5);b=eMix(b,[.02,.02,.025],eSm(.1235,.1265,hu));h=eMix(h,b,bl);if(bl>.5)rg=.45;
        c=eMix(c,h,wh);rough=rough+(rg-rough)*wh}
      return[c[0],c[1],c[2],rough]},
    F(q,G){const{x,y,a,hu,hv,ri}=q;let c=eMix([.11,.07,.04],[.045,.03,.02],eSm(1.2,.6,a)),rough=.84;
      c=eMix(c,[.3,.25,.2],eSm(2.3,2.8,a)*.7);c=eMix(c,[.05,.033,.022],eSm(G.iN-3,G.iN,ri)*.7);
      const wh=eSm(G.iN+1,G.iH,ri);
      if(wh>0){let h=eMix([.05,.03,.018],[.032,.02,.013],eSm(.3,.8,skN(q,.05,.05,5))*.6),rg=.8;
        h=eMix(h,[.3,.26,.2],eSm(.01,.003,Math.abs(hu-(hv-.02)*.12-.082))*.35);   /* a little pale feathering at the bill base */
        const bl=eSm(.0865,.0885,hu-(hv-.02)*.12);let b=eMix([.1,.12,.16],[.07,.085,.11],eSm(.9,.3,a)*.5);b=eMix(b,[.02,.02,.025],eSm(.1235,.1265,hu));h=eMix(h,b,bl);if(bl>.5)rg=.5;
        c=eMix(c,h,wh);rough=rough+(rg-rough)*wh}
      return[c[0],c[1],c[2],rough]}},
  draw:{
    M(g,gr){g.fillStyle='#070708';g.fillRect(0,514,730,268);gr.fillStyle='rgb(0,205,0)';gr.fillRect(0,514,730,268)},
    F(g,gr,G,GI){g.save();g.beginPath();g.rect(0,0,1024,512);g.clip();let sd=9;const rn=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296},x1=G.U[GI.iN]*1024;
      for(let x=x1;x>20;x-=11)for(let r=0;r<22;r++){const y=130+r*15+((Math.round(x/11)&1)?7:0);if(y>400)continue;const v=.85+rn()*.3;eidFeather(g,x+(rn()-.5)*5,y+(rn()-.5)*5,22,14,(rn()-.5)*.3,-1,{fr:eCss([.16*v,.105*v,.06*v]),dk:eCss([.07,.045,.028]),bars:0,cen:.7,al:.8})}
      g.restore();g.fillStyle=eCss([.045,.03,.02]);g.fillRect(0,514,730,268);g.save();g.beginPath();g.rect(0,514,516,268);g.clip();
      for(let x=530;x>-40;x-=30)for(let r=0;r<9;r++){const y=526+r*30+((x/30)&1?15:0);eidFeather(g,x+(rn()-.5)*8,y+(rn()-.5)*6,70,40,.05,1,{fr:eCss([.075,.05,.032]),dk:eCss([.04,.027,.018]),bars:0,cen:.8})}
      g.restore();gr.fillStyle='rgb(0,205,0)';gr.fillRect(0,514,730,268)}}};
/* end tufduc */
/* ---- silkkiuikku, great crested grebe (Podiceps cristatus), breeding plumage. Ribs traced from a side-on swimming bird (refs/grebe.json, photo
   701418552); the head's outline includes the flat black crest and the chestnut ruff; upright thin neck (S.neck), dagger bill. ---- */
SKB.grebe={k:{M:1,F:.95},fan:10,NN:6,seg:[.017,.012,.0045,.012],
  neck:{r:.024,w:.021,p0:2.5,p1:2.5,n0:[0,1],n1:[.21,.98],t0:.6,t1:.6},
  body:[
    [-.1691,.0297,-.1691,.0003,.0084,.47,2.2,2.2],
    [-.1404,.0377,-.1404,-.028,.0283,.47,2.2,2.2],
    [-.1107,.047,-.1107,-.0486,.0481,.47,2.2,2.2],
    [-.0809,.0605,-.0809,-.0596,.0691,.47,2.2,2.2],
    [-.0512,.0717,-.0512,-.065,.0786,.47,2.2,2.2],
    [-.0215,.0783,-.0215,-.0667,.0833,.47,2.2,2.2],
    [.0082,.0773,.0082,-.065,.0818,.47,2.2,2.2],
    [.038,.0754,.038,-.0604,.078,.47,2.2,2.2],
    [.0677,.0676,.0677,-.0546,.0703,.47,2.2,2.2],
    [.0974,.0584,.0974,-.0451,.0595,.47,2.2,2.2],
    [.1026,.0562,.1217,-.036,.0523,.47,2.2,2.2],
    [.1074,.0535,.1446,-.0254,.0468,.47,2.2,2.2],
    [.112,.0506,.1665,-.0131,.0434,.47,2.2,2.2],
    [.1169,.0481,.1862,.0024,.0414,.47,2.2,2.2],
    [.1222,.0467,.1942,.0254,.036,.47,2.2,2.2],
    [.1274,.0483,.1872,.0495,.0275,.47,2.2,2.2]],
  head:[
    [.0012,.0038,.0479,.0011,.014,.45,2,2.1],
    [.0002,.0267,.0482,.0016,.0163,.45,2,2.1],
    [.001,.0463,.0486,.0022,.0195,.45,2,2.1],
    [.0118,.0611,.049,.0027,.0208,.45,2,2.1],
    [.025,.0735,.0495,.0033,.0223,.45,2,2.1],
    [.0378,.0855,.0501,.0038,.0248,.45,2,2.1],
    [.032,.0987,.0507,.0043,.028,.45,2,2.1],
    [.0435,.0978,.0513,.0047,.028,.45,2,2.1],
    [.0586,.0909,.0586,.0116,.0238,.45,2,2.1],
    [.0724,.0859,.0724,.0211,.0153,.45,2,2.1],
    [.0864,.0777,.0864,.02,.006,.45,2,2.1],
    [.0992,.0676,.0992,.0194,.0054,.45,2,2.1],
    [.1081,.0547,.1081,.0184,.005,.45,2,2.1],
    [.1141,.0399,.1141,.0174,.0047,.45,2,2.1],
    [.1259,.0293,.1259,.0133,.0041,.45,2,2.1],
    [.1392,.0208,.1392,.008,.0035,.45,2,2.1],
    [.1524,.0123,.1524,.0026,.0028,.45,2,2.1],
    [.1647,.0026,.1647,.0001,.0012,.45,2,2.1]],
  pose:{neutral:{hx:.1284,hy:.1123,ph:.2162},alert:{hx:.133,hy:.162,ph:.2,thick:.86,puff:-.2},fast:{hx:.172,hy:.092,ph:.14,n0:[.45,.9]},relax:{hx:.108,hy:.066,ph:.14,thick:1.18,puff:.5,n0:[-.3,1]},
    sleep1:{hx:.105,hy:.08,ph:.1,thick:1.15},sleep2:{hx:.04,hy:.03,ph:.05,thick:1.2,n0:[-.7,.7],yaw:2.9}},
  eye:{M:[.0909,.0459,.0036,'#b00c0c',.38]},
  addons(A,sex){},
  paint:{
    M(q,G){const{x,y,a,hu,hv,ri}=q,DK=[.045,.037,.032],W=[.8,.8,.76];let c=eMix(eMix([.2,.11,.055],[.1,.06,.04],eSm(1.9,1.2,a)),[.014,.01,.008],eSm(1.35,.8,a)*(.9+.1*skN(q,.5,.06,3))),rough=.84;
      c=eMix(c,W,eSm(2.2,2.6,a));c=eMix(c,W,eSm(G.iN-4,G.iN-1,ri)*eSm(.9,1.5,a));
      const nk=eSm(G.iN,G.iN+1.5,ri);c=eMix(c,eMix(DK,W,eSm(1.5,2.2,a)),nk);
      const wh=eSm(G.iH-.5,G.iH+.8,ri);
      if(wh>0){const K=[.012,.011,.011],cap=.05+Math.max(0,.092-hu)*.55,face=.058+(hv-.02)*.22;let h=W,rg=.82;
        h=eMix(h,[.42,.13,.025],eSm(face+.004,face-.006,hu));                                   /* the ruff */
        h=eMix(h,K,Math.max(eSm(.03,.018,hu-(.06-hv)*.25),eSm(.012,.004,hv)*eSm(face,face-.02,hu)));   /* its black rear and lower edge */
        h=eMix(h,K,eSm(cap-.002,cap+.002,hv));                                                /* crown and crest */
        h=eMix(h,K,eSm(.0016,.0006,Math.abs(hv-(.0459-(hu-.0909)*-2.2)))*eSm(.086,.089,hu)*eSm(.097,.094,hu)*.0+eSm(.0022,.0008,Math.hypot(hu-.0925,hv-.0425))*.9);   /* dark lore */
        const bl=eSm(.0885,.0905,hu-(hv-.033)*.8)*eSm(.094,.096,hu+.5*Math.max(0,hv-.04));let b=eMix([.36,.22,.19],[.06,.045,.04],eSm(.5,.15,a));h=eMix(h,b,bl);if(bl>.5)rg=.5;
        c=eMix(c,h,wh);rough=rough+(rg-rough)*wh}
      return[c[0],c[1],c[2],rough]}},
  draw:{
    M(g,gr,G,GI){g.save();g.beginPath();g.rect(0,0,1024,512);g.clip();let sd=9;const rn=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296},x1=G.U[Math.max(0,GI.iN-6)]*1024;
      for(let x=x1;x>20;x-=10)for(let r=0;r<18;r++){const y=205+r*12+((Math.round(x/10)&1)?6:0);if(y>400)continue;const v=.8+rn()*.4;eidFeather(g,x+(rn()-.5)*6,y+(rn()-.5)*6,26,11,(rn()-.5)*.4,-1,{fr:eCss([.15*v,.075*v,.035*v]),dk:eCss([.09,.06,.04]),bars:0,cen:.6,al:.75})}
      g.restore();g.fillStyle=eCss([.045,.037,.032]);g.fillRect(0,514,730,268);g.save();g.beginPath();g.rect(0,514,516,268);g.clip();
      for(let x=530;x>-40;x-=26)for(let r=0;r<10;r++){const y=526+r*26+((x/26)&1?13:0);eidFeather(g,x+(rn()-.5)*8,y+(rn()-.5)*6,64,30,.05,1,{fr:eCss([.085,.065,.05]),dk:eCss([.04,.033,.028]),bars:0,cen:.8})}
      g.restore();gr.fillStyle='rgb(0,212,0)';gr.fillRect(0,514,730,268)}}};
/* end grebe */
/* gulls and terns: one maker for the spec, given the traced ribs and the photo's landmarks. The folded wing is painted in body coordinates:
   its lower edge a curve (vertex x0,y0; curvature kf in front, kr behind), its front edge the line x+bs*(y-yb)=bend through the wing bend,
   the primaries behind x=prim above the line y=py-ps*(x-prim); coverts as rows of scales in front, long-feather lines behind, a pale
   crescent of tertial tips before the primaries, white primary tips (spots), the wing's shadow on the flank. Head: o.head(q,sex,W) gives
   [colour, roughness] of the feathers; the bill is everything ahead of the line gape - billTop, coloured by o.bill(t,q,sex), t 0..1 to the tip. */
function skGull(o){const W=[.86,.86,.84],GR=o.mantle,K=o.prim||[.012,.011,.011],w=o.wing,sc=o.sc||1,gE=[GR[0]*.73,GR[1]*.74,GR[2]*.77],gL=[Math.min(.9,GR[0]*1.16),Math.min(.9,GR[1]*1.15),Math.min(.9,GR[2]*1.14)],
    g=o.gape,bt=o.billTop,sl=(bt[0]-g[0])/(bt[1]-g[1]),N=o.neutral;
  const paint=(q,G,sex)=>{const{x,y,hu,hv}=q;let c=W,rough=.8;
    const lowY=w.y0+(x-w.x0)*(x-w.x0)*(x>w.x0?w.kf:w.kr),wg=eSm(lowY-.003*sc,lowY+.003*sc,y)*eSm(w.bend+(w.soft||.006)*sc,w.bend-(w.soft||.006)*sc,x+w.bs*(y-w.yb)),ws=x*.984+y*.177,wt=y*.984-x*.177;
    c=eMix(c,[.6,.61,.63],eSm(lowY-.011*sc,lowY-.001,y)*eSm(lowY+.003*sc,lowY-.001,y)*eSm(w.prim-.013*sc,w.prim+.017*sc,x)*eSm(w.bend,w.bend-.015*sc,x)*.55);
    let gr=GR;{const front=eSm(w.x0-.075*sc,w.x0-.035*sc,ws),L=.02*sc,Wd=.011*sc,row=Math.floor(wt/Wd),uu=ws/L+(row&1)*.5,fu=uu-Math.floor(uu),fv=wt/Wd-row,ed=fu-(.18+.5*(2*fv-1)*(2*fv-1));
      gr=eMix(gr,gE,eSm(.1,0,Math.abs(ed))*.42*front);gr=eMix(gr,gL,eSm(0,.25,ed)*eSm(.5,.25,ed)*.42*front);
      const fl=wt/(.0075*sc),ff=fl-Math.floor(fl);gr=eMix(gr,gE,eSm(.14,0,ff)*.4*(1-front));gr=eMix(gr,gL,eSm(.2,.5,ff)*eSm(.95,.6,ff)*.3*(1-front))}
    {const fe=w.fold??1,d=(y-lowY)/sc;                                                    /* the folded wing reads as a wing: it darkens toward its lower edge, */
      gr=eMix(gr,gE,eSm(.03,.004,d)*.45*fe);gr=eMix(gr,[gE[0]*.6,gE[1]*.6,gE[2]*.62],eSm(.0075,.003,d)*.6*fe);   /* a dark line of shadow under the edge feathers */
      gr=eMix(gr,gL,eSm(.045,.07,d)*eSm(.1,.07,d)*.25*fe*eSm(w.x0-.02*sc,w.x0-.07*sc,ws))}   /* and a paler band where the scapulars lie over it */
    c=eMix(c,gr,wg);c=eMix(c,W,wg*eSm(w.prim+.024*sc,w.prim+.01*sc,x)*eSm(w.prim-.005*sc,w.prim+.005*sc,x)*(w.cres??.85));
    const pk=eSm(w.prim+.007*sc,w.prim-.007*sc,x)*eSm(w.py-.0035*sc,w.py+.0035*sc,y+(x-w.prim)*w.ps);c=eMix(c,K,pk);
    for(const px of w.spots||[])c=eMix(c,W,pk*eSm(.003*sc,.0014*sc,Math.hypot((x-px)*.45,y-(w.sy-(px-w.prim)*w.ss)))*.9);
    if(o.over)c=o.over(q,c,sex,W,G);
    if(q.wH>.02){const hd=o.head(q,sex,W);let h=hd[0],rg=hd[1];
      const bl=eSm(-.001,.001,hu-(hv>bt[1]?bt[0]+(hv-bt[1])*2:g[0]+(hv-g[1])*sl))*eSm(o.billLow-.003*sc,o.billLow,hv+(hu-g[0])*.35);h=eMix(h,o.bill(Math.max(0,(hu-g[0])/(o.tip-g[0])),q,sex),bl);if(bl>.5)rg=.45;
      const t=eSm(.3,.7,q.wH);c=eMix(c,h,t);rough+=(rg-rough)*t}
    return[c[0],c[1],c[2],rough]};
  const P=(dx,dy,dp,x)=>({hx:N.hx+dx*sc,hy:N.hy+dy*sc,ph:N.ph+dp,...x});
  return{k:o.k||{M:1,W:1},fan:8,NN:3,seg:o.seg||[.019*sc,.014*sc,.0045*sc],land:o.land,body:o.body,head:o.headRibs,
    pose:{neutral:N,alert:P(-.001,.022,.02,{puff:-.2}),fast:P(.032,-.02,-.06),relax:P(-.013,-.032,-.04,{puff:.5}),sleep1:P(-.004,-.014,-.09,{puff:.7,yaw:1.5}),sleep2:P(-.003,-.024,-.32,{puff:1,yaw:2.85}),...(o.pose||{})},
    extra:{fly:P(.045,-.052,-.09,{puff:.3}),down:o.extra&&o.extra.down?P(o.extra.down.dx,o.extra.down.dy,o.extra.down.dp):P(.029,-.032,-.54),up:P(-.009,.018,.46)},eye:{M:o.eye},addons(A,sex){},paint:{M:paint,W:paint},draw:{}}}
/* a one-skin bird on land: the skin over the legs of the old model (they keep their rig: userData.leg, legRig, the colony's leg instances).
   skFit: where the skin sits in the old model's frame (feet on y=0): its hip over the legs, the belly a little over their tops */
function skFit(S,old,k){old.g.updateMatrixWorld(true);let lx=0,top=0;const bb=new THREE.Box3();for(const lg of old.legs){lx+=lg.position.x/old.legs.length;bb.setFromObject(lg);top=Math.max(top,bb.max.y)}
  return{x:lx-S.land.hip[0]*k,y:top-(S.land.sink??.012)-S.land.hip[1]*k,top}}
function skLand(key,o){o=o||{};if(self.__LINT&&self.__NBSEX)o={...o,sex:self.__NBSEX};const S=SKB[key],m=skModel(S,o.sex||'M'),old=birdModel(S.land.old(o)),g=new THREE.Group(),F=skFit(S,old,m.k);
  for(const lg of old.legs)g.add(lg);m.g.position.set(F.x,F.y,0);g.add(m.g);m.skin=m.g;m.g=g;m.legs=old.legs;m.fit=F;g.userData.eider=m;if(self.__LINT)console.log('skLand',key,JSON.stringify(F));return m}
/* a still one-skin bird as plain geometry (position, normal, uv) with the posture baked in: for birds that never move (the colony's big gulls) */
function skStatic(S,sex,p){const m=skModel(S,sex);m.pose(p||{});const g0=m.mesh.geometry,I=m.mesh.morphTargetInfluences,P=g0.attributes.position.array.slice(),Nn=g0.attributes.normal.array.slice(),mp=g0.morphAttributes.position,mn=g0.morphAttributes.normal;
  for(let t=0;t<I.length;t++){const w=I[t];if(!w)continue;const a=mp[t].array;for(let i=0;i<P.length;i++)P[i]+=a[i]*w;if(mn&&mn[t]){const b=mn[t].array;for(let i=0;i<Nn.length;i++)Nn[i]+=b[i]*w}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Nn,3));g.setAttribute('uv',g0.attributes.uv.clone());g.setIndex(g0.index.clone());g.scale(m.k,m.k,m.k);return g}
/* the same with the old birdModel's interface, for the city birds: g, legs (old, rigged), bodyG (the skin), headG (a handle: turning it turns
   the head through the yaw morphs), spec. The bird looks about on its own: the head moves in looks held still between */
function skCity(key,o){const m=skLand(key,o),S=m.S,N=S.pose.neutral,hg=new THREE.Group(),hx=N.hx*m.k;hg.position.set(hx,N.hy*m.k,0);m.skin.add(hg);m.headG=hg;m.bodyG=m.skin;m.spec={k:m.k,pitchUp:0};m.tailG=new THREE.Group();m.jaw=new THREE.Group();m.jaw.userData.mouth=m.jaw;   /* crowAnim turns a jaw and a tail: without these handles it threw on the first gull and every city bird after it stood still (v0.400-0.425) */
  const E={yw:0,ty:0,nt:1+Math.random()*3,re:.25+Math.random()*.45,t:performance.now()};
  if(!self.__LINT)m.mesh.onBeforeRender=()=>{const now=performance.now(),dt=Math.min(.1,(now-E.t)/1000);if(dt<.004)return;E.t=now;
    if((E.nt-=dt)<=0){E.nt=1.2+Math.random()*4.5;const r=Math.random();E.ty=r<.35?0:(Math.random()<.5?-1:1)*(r<.75?.3+Math.random()*.3:.7+Math.random()*.45)}
    E.yw+=(E.ty-E.yw)*Math.min(1,dt*7);m.pose({yaw:Math.max(-1.2,Math.min(1.2,E.yw+hg.rotation.y)),relax:E.re,fast:Math.max(0,Math.min(1,(hg.position.x-hx)/.03))})};
  return m}
/* a one-skin body over an old rigged model (shore and city birds): the old model keeps its group, legs, leg rig and handles (bodyG, headG,
   tailG: the game goes on turning them), its body meshes are hidden and the skin follows the handles: it pitches with bodyG about the hip,
   headG's turn becomes the yaw morphs and its nod the `down`/`up` postures */
function skOver(m,key,o){o=o||{};if(self.__LINT&&self.__NBSEX)o={...o,sex:self.__NBSEX};const S=SKB[key];if(!S||self.__OLDBIRDS)return m;const sk=skModel(S,o.sex||'M'),F=skFit(S,m,sk.k),legs=new Set(m.legs),hide=n=>{if(legs.has(n))return;if(n.isMesh)n.visible=false;n.children.forEach(hide)};hide(m.g);
  const H=[F.x+S.land.hip[0]*sk.k,F.top],d=[F.x-H[0],F.y-H[1]],rz0=m.bodyG.rotation.z,p0=m.bodyG.position.clone(),hz0=m.headG.rotation.z,E={re:.15+Math.random()*.4};
  m.g.add(sk.g);sk.g.position.set(F.x,F.y,0);m.sk=sk;m.g.userData.eider=sk;
  sk.mesh.onBeforeRender=()=>{const a=m.bodyG.rotation.z-rz0,c=Math.cos(a),s=Math.sin(a),B=m.bodyG.position;sk.g.rotation.z=a;sk.g.position.set(H[0]+d[0]*c-d[1]*s+B.x-p0.x,H[1]+d[0]*s+d[1]*c+B.y-p0.y,B.z-p0.z);
    if(sk._p)return;const dz=m.headG.rotation.z-hz0,dn=Math.max(0,Math.min(1,-dz/.6)),up=Math.max(0,Math.min(1,dz/.5));sk.pose({yaw:Math.max(-1.2,Math.min(1.2,m.headG.rotation.y)),down:dn,up,relax:dn||up?0:E.re})};
  if(self.__LINT){const q0=sk.pose;sk.pose=p=>{sk._p=Object.keys(p).length?p:null;q0(p)}}
  return m}
/* the cormorant with the old model's interface (cormMake/cormUpdate): g, piv (the body pitches about the hip: level on the water, upright on
   a rock), headG and tailG (handles; turning headG turns the head through the morphs), legs (the old model's). The posture follows the
   pitch: stand on the rock, neck stretched forward in the dive's leap */
function skCorm(S0){const S=SKB.cormor,m=skModel(S,'M'),old=birdModel(S0),g=new THREE.Group(),piv=new THREE.Group(),N=S.pose.neutral,hg=new THREE.Group(),k=m.k;
  for(const lg of old.legs)g.add(lg);piv.position.set(S0.legs.x,.11,0);g.add(piv);m.g.position.set(-S.land.hip[0]*k,-S.land.hip[1]*k,0);piv.add(m.g);hg.position.set(N.hx*k,N.hy*k,0);hg.rotation.z=.3;m.g.add(hg);
  m.skin=m.g;m.bodyG=m.g;m.g=g;m.piv=piv;m.headG=hg;m.tailG=new THREE.Group();m.legs=old.legs;m.wl=.11+(.13-S.land.hip[1])*k;g.userData.eider=m;
  if(self.__LINT){const p0=m.pose;m.pose=p=>{m._p=Object.keys(p).some(k=>k!=='pitch')?p:null;if(p.pitch!=null)piv.rotation.z=p.pitch;p0(p)}}   /* lab: a typed posture stays, `pitch` turns the body */
  m.mesh.onBeforeRender=()=>{if(m._p)return;const p=piv.rotation.z,pre=hg.rotation.z<-1.2?1:0;m.pose({stand:Math.max(0,Math.min(1,p/.72))*(1-pre*.4),fast:Math.max(0,Math.min(1,-p/.9)),yaw:pre?0:Math.max(-1.2,Math.min(1.2,hg.rotation.y)),sleep:pre*.5,relax:p>.1||p<-.05?0:.25})};
  return m}
/* ---- naurulokki, black-headed gull (Chroicocephalus ridibundus); M = breeding dress (chocolate hood), W = winter head (dark ear spot).
   Ribs traced from a side-on standing bird (refs/bhgul.json, photo 139765858). A land bird: y 0 is the belly's lowest point, the ground
   is S.land.gy below it, the legs stand under S.land.hip. The folded wings are part of the skin, the black primaries its rear point. ---- */
SKB.bhgul=skGull({mantle:[.37,.39,.43],land:{hip:[.036,.002],gy:.0574,old:()=>BSPEC.bhgul({summer:true})},
  body:[
    [-.1987,.0525,-.1987,.0485,.004,.47,2.2,2.2],
    [-.1738,.0545,-.1738,.0447,.004,.47,2.2,2.2],
    [-.1478,.0534,-.1478,.0215,.014,.47,2.2,2.2],
    [-.1219,.057,-.1219,.0084,.0243,.47,2.2,2.2],
    [-.0959,.0604,-.0959,.0063,.027,.47,2.2,2.2],
    [-.07,.0681,-.07,.0056,.0312,.47,2.2,2.2],
    [-.044,.0763,-.044,.0041,.0361,.47,2.2,2.2],
    [-.0181,.0842,-.0181,.0017,.0412,.47,2.2,2.2],
    [.0079,.1029,.0079,0,.0514,.47,2.2,2.2],
    [.0338,.1107,.0338,.0016,.0546,.47,2.2,2.2],
    [.04,.1122,.0615,.0071,.0518,.47,2.2,2.2],
    [.0453,.1136,.0854,.0203,.0474,.47,2.2,2.2],
    [.0503,.1156,.1041,.0403,.0416,.47,2.2,2.2],
    [.0549,.1185,.1221,.061,.0383,.47,2.2,2.2],
    [.0594,.1215,.1346,.085,.0348,.47,2.2,2.2],
    [.0638,.1247,.1379,.1122,.0301,.47,2.2,2.2]],
  headRibs:[
    [0,.0313,.0476,.0134,.0158,.45,2,2.1],
    [.0038,.0438,.0481,.0144,.0165,.45,2,2.1],
    [.0097,.0533,.0488,.0149,.017,.45,2,2.1],
    [.0186,.0593,.0496,.0154,.0167,.45,2,2.1],
    [.0287,.062,.0506,.0158,.0146,.45,2,2.1],
    [.0387,.06,.0516,.0162,.0103,.45,2,2.1],
    [.0475,.0554,.0516,.0162,.008,.45,2,2.1],
    [.0553,.0496,.0553,.0174,.0075,.45,2,2.1],
    [.0618,.0424,.0618,.0195,.007,.45,2,2.1],
    [.0684,.0358,.0684,.0199,.0065,.45,2,2.1],
    [.0764,.0307,.0764,.0191,.0058,.45,2,2.1],
    [.0847,.0266,.0847,.0166,.0052,.45,2,2.1],
    [.0931,.0227,.0931,.0145,.0045,.45,2,2.1],
    [.0992,.016,.0992,.0135,.002,.45,2,2.1]],
  neutral:{hx:.0833,hy:.1499,ph:.0419},eye:[.0465,.0398,.0034,'#20100a',.6],
  wing:{x0:.03,y0:.013,kf:9,kr:1.6,bend:.104,bs:.97,yb:.087,prim:-.107,py:.0295,ps:.05,spots:[-.128,-.15,-.17,-.187],sy:.051,ss:.13},
  gape:[.0596,.0196],billTop:[.0667,.0324],billLow:.011,tip:.099,
  bill:(t,q,sex)=>eMix(sex==='W'?[.5,.06,.04]:[.2,.028,.025],[.06,.02,.02],eSm(sex==='W'?.52:.62,.95,t)),
  head(q,sex,W){const{hu,hv}=q,hf=hv>.039?.0027-(hv-.039)*.3:hv>.012?.0027+(.039-hv)*.685:hv>-.002?.0212+(.012-hv)*1.836:.0469+(-.002-hv)*1.5;
    let h=sex==='W'?eMix(eMix(W,[.3,.3,.32],eSm(.011,.004,Math.hypot(hu-.028,(hv-.034)*.8))*.8),[.45,.45,.47],eSm(.012,.003,Math.hypot((hu-.04)*.5,hv-.06))*.4):eMix(W,[.085,.043,.028],eSm(hf-.003,hf+.003,hu));
    const de=Math.hypot(hu-.0465,hv-.0398);h=eMix(h,W,eSm(.0066,.0056,de)*eSm(.004,.0047,de)*eSm(.0015,-.002,hu-.0465));return[h,.8]}});
/* end bhgul */
/* ---- merimetso, great cormorant (Phalacrocorax carbo sinensis), breeding dress (white cheeks and thigh patch, bronze scaled wings).
   Body ribs traced from a side-on standing bird (refs/cormor.json, photo 316781251) turned level: the neutral posture is the SWIMMING one
   (back level, neck up, bill tilted up); `stand` is the photo's own carriage with the neck drawn into an S on the shoulders, for the bird
   pitched upright on a rock (skCorm turns the body about the hip). The head is hand-built from the measures of a stretched head (in the
   photo the neck's bend hides its rear), its size against the body from photos 217366189 and 409191639: long, flat-crowned, with a hooked bill. ---- */
SKB.cormor={k:{M:1},fan:10,NN:8,seg:[.03,.02,.006,.016],land:{hip:[.11,.035],gy:.08,old:()=>BSPEC.cormor({})},
  neck:{r:.0275,w:.0265,p0:2.2,p1:2.6,n0:[.1,1],n1:[.3,.95],t0:.7,t1:.6},
  body:[
    [-.1661,.1425,-.1661,.1385,.028,.47,2.2,2.2],
    [-.111,.1337,-.111,.1044,.04,.47,2.2,2.2],
    [-.0548,.1244,-.0548,.0865,.046,.47,2.2,2.2],
    [.0014,.1147,.0014,.0564,.05,.47,2.2,2.2],
    [.0575,.1539,.0575,.0141,.0734,.47,2.2,2.2],
    [.1137,.1913,.1137,.0027,.099,.47,2.2,2.2],
    [.1698,.2159,.1698,.0002,.1133,.47,2.2,2.2],
    [.226,.2311,.226,.0066,.1179,.47,2.2,2.2],
    [.2822,.2368,.2822,.0191,.1143,.47,2.2,2.2],
    [.3383,.2396,.3383,.0465,.1014,.47,2.2,2.2],
    [.3439,.2393,.3673,.066,.0888,.47,2.2,2.2],
    [.349,.2391,.3916,.0875,.0771,.47,2.2,2.2],
    [.3539,.2382,.4145,.1105,.0668,.47,2.2,2.2],
    [.3589,.2371,.4351,.1356,.0578,.47,2.2,2.2],
    [.3637,.2358,.4515,.1634,.0498,.47,2.2,2.2],
    [.3683,.2368,.4618,.1941,.0431,.47,2.2,2.2]],
  head:[
    [0,.0193,.0659,0,.025,.45,2,2.1],
    [.0029,.0416,.0666,.0005,.0279,.45,2,2.1],
    [.0146,.0593,.0673,.0009,.0294,.45,2,2.1],
    [.0322,.0688,.068,.0013,.0294,.45,2,2.1],
    [.0527,.0737,.0688,.0016,.0287,.45,2,2.1],
    [.0732,.0737,.0696,.0016,.0264,.45,2,2.1],
    [.0937,.0704,.0937,.0032,.022,.45,2,2.1],
    [.1094,.0616,.1094,.0144,.0155,.45,2,2.1],
    [.1245,.0544,.1245,.02,.0103,.45,2,2.1],
    [.1406,.0488,.1406,.0216,.0088,.45,2,2.1],
    [.1567,.044,.1567,.0224,.0077,.45,2,2.1],
    [.1707,.0408,.1707,.0227,.0067,.45,2,2.1],
    [.1814,.0345,.1803,.0193,.0055,.45,2,2.1],
    [.1868,.0152,.1868,.0104,.0029,.45,2,2.1]],
  pose:{neutral:{hx:.43,hy:.4,ph:.42},alert:{hx:.435,hy:.44,ph:.38,thick:.9,puff:-.2},fast:{hx:.56,hy:.3,ph:.1,n0:[.8,.6]},relax:{hx:.41,hy:.36,ph:.36,thick:1.1,puff:.4,n0:[-.2,1]},
    stand:{hx:.495,hy:.33,ph:-.5,n0:[.25,1],t0:1.5,t1:1.2,thick:1.15},
    sleep1:{hx:.37,hy:.31,ph:.05,thick:1.12,n0:[-.45,.9],yaw:2.1},sleep2:{hx:.3,hy:.27,ph:.05,thick:1.15,n0:[-.7,.7],yaw:2.9}},
  eye:{M:[.0966,.0552,.0043,'#12503e',.45]},
  addons(A,sex){},
  paint:{
    M(q,G){const{x,y,a,hu,hv,ri}=q,K=[.013,.015,.017],W=[.74,.74,.7];let c=eMix(K,[.02,.026,.024],skN(q,.2,.05,2)*.6),rough=.6;
      {const d=Math.hypot((x-.125)/.04,(a-2.05)/.33);c=eMix(c,W,eSm(1,.75,d)*eSm(G.iN-2,G.iN-4,ri))}      /* the white thigh patch of spring */
      const wh=eSm(G.iH-.5,G.iH+.8,ri);
      if(wh>0){let h=K,rg=.6;
        h=eMix(h,W,eSm(1,.7,Math.hypot((hu-.056)/.021,(hv-.012)/.02))*eSm(.8,1.2,a));          /* white cheek and throat */
        const gl=eSm(.058,.063,hu+(hv-.02)*.3)*eSm(.03,.026,hv+(hu-.066)*.25);h=eMix(h,[.72,.42,.03],gl);if(gl>.5)rg=.7;   /* bare yellow gular skin up to the eye */
        const bl=eSm(.077,.08,hu-Math.abs(hv-.024)*.35);let b=eMix([.19,.18,.15],[.4,.32,.16],eSm(.1,.078,hu)*eSm(.022,.014,hv));b=eMix(b,[.05,.05,.045],Math.max(eSm(.4,.15,a),eSm(.138,.146,hu)));
        h=eMix(h,b,bl);if(bl>.5)rg=.5;c=eMix(c,h,wh);rough=rough+(rg-rough)*wh}
      return[c[0],c[1],c[2],rough]}},
  draw:{
    M(g,gr,G,GI){g.save();g.beginPath();g.rect(0,0,1024,512);g.clip();let sd=5;const rn=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296},x1=G.U[Math.max(0,GI.iN-5)]*1024,x0=x1*.36;
      /* bronze feathers with black fringes over the mantle, scapulars and wing coverts; the flight feathers behind them long and darker */
      for(let x=x1;x>x0;x-=13)for(let r=0;r<20;r++){const y=44+r*15+((Math.round(x/13)&1)?7:0);if(y>330)continue;const v=.8+rn()*.4,f=(x-x0)/(x1-x0);if(y<70&&f>.75||f>.86&&rn()<(f-.86)*7)continue;
        eidFeather(g,x+(rn()-.5)*5,y+(rn()-.5)*5,f<.3?52:34,f<.3?13:17,(rn()-.5)*.25,-1,{fr:eCss([.012,.013,.014]),dk:eCss(f<.3?[.026*v,.024*v,.022*v]:[.05*v,.04*v,.03*v]),bars:0,cen:.8,al:.95})}
      g.restore()}}};
/* end cormor */
/* ---- meriharakka, oystercatcher (Haematopus ostralegus). Ribs traced from a side-on standing bird (refs/oyster.json, photo 397257958,
   mirrored). Black hood down to the breast, black back and wings, the white of the belly running up in a wedge before the wing. ---- */
SKB.oyster=skGull({mantle:[.016,.016,.019],prim:[.012,.012,.013],land:{hip:[.0306,.003],gy:.09},
  body:[
    [-.1689,.0322,-.1689,.0282,.004,.47,2.2,2.2],
    [-.1438,.0389,-.1438,.0275,.0043,.47,2.2,2.2],
    [-.1178,.0449,-.1178,.027,.0078,.47,2.2,2.2],
    [-.0918,.0525,-.0918,.0247,.0139,.47,2.2,2.2],
    [-.0658,.062,-.0658,.0159,.023,.47,2.2,2.2],
    [-.0398,.0715,-.0398,.006,.0328,.47,2.2,2.2],
    [-.0138,.0853,-.0138,.0013,.042,.47,2.2,2.2],
    [.0122,.0957,.0122,0,.0478,.47,2.2,2.2],
    [.0382,.1034,.0382,.0004,.0515,.47,2.2,2.2],
    [.0642,.1113,.0642,.0033,.054,.47,2.2,2.2],
    [.0692,.1128,.0796,.0073,.0512,.47,2.2,2.2],
    [.0741,.114,.0942,.0134,.0479,.47,2.2,2.2],
    [.0791,.1148,.1076,.0218,.0438,.47,2.2,2.2],
    [.0841,.1153,.1196,.0321,.0392,.47,2.2,2.2],
    [.0892,.1154,.1304,.0437,.0345,.47,2.2,2.2],
    [.0942,.1157,.1402,.0562,.0301,.47,2.2,2.2]],
  headRibs:[
    [0,.0231,.0574,0,.0278,.45,2,2.1],
    [.0094,.0351,.0579,.0004,.0268,.45,2,2.1],
    [.02,.0429,.0586,.001,.0257,.45,2,2.1],
    [.0322,.046,.0595,.0017,.0234,.45,2,2.1],
    [.0443,.0468,.0604,.0024,.0191,.45,2,2.1],
    [.055,.0424,.0614,.0035,.0111,.45,2,2.1],
    [.061,.0327,.0614,.0035,.0072,.45,2,2.1],
    [.0679,.0245,.0679,.0092,.0044,.45,2,2.1],
    [.0788,.0216,.0788,.0094,.0041,.45,2,2.1],
    [.0898,.0198,.0898,.0082,.0038,.45,2,2.1],
    [.1006,.0183,.1006,.0075,.0035,.45,2,2.1],
    [.1114,.0166,.1114,.0072,.0031,.45,2,2.1],
    [.122,.0148,.122,.0073,.0028,.45,2,2.1],
    [.1321,.0115,.1321,.009,.0013,.45,2,2.1]],
  neutral:{hx:.1021,hy:.107,ph:-.3993},eye:[.0457,.0337,.0031,'#b81408',.42],
  wing:{x0:0,y0:.0455,kf:.6,kr:.25,bend:.072,bs:.3,yb:.07,prim:-.06,py:.047,ps:-.27,spots:[],sy:0,ss:0,cres:0},
  gape:[.0647,.0106],billTop:[.0636,.0247],billLow:.0085,tip:.1324,
  bill:t=>eMix([.72,.16,.02],[.7,.36,.1],eSm(.45,1,t)),
  over(q,c){const K=[.014,.014,.016],f=(q.x-.129)+(q.y-.038)*.62;c=eMix(c,K,eSm(-.003,.003,f));return eMix(c,K,eSm(.094,.101,q.y)*eSm(.03,.05,q.x))},
  head(q,sex,W){const de=Math.hypot(q.hu-.0457,q.hv-.0337);return[eMix([.014,.014,.016],[.75,.12,.02],eSm(.0052,.0046,de)*eSm(.0036,.004,de)),.72]}});
/* end oyster */
/* ---- rantasipi, common sandpiper (Actitis hypoleucos). Ribs traced from a side-on standing bird (refs/comsan.json, photo 304103266).
   Olive-brown above, a brown-washed streaked breast, white below with the white hooking up before the folded wing. ---- */
SKB.comsan=skGull({sc:.55,mantle:[.11,.085,.06],prim:[.06,.047,.035],extra:{down:{dx:.03,dy:-.016,dp:-.8}},land:{hip:[-.089,.002],gy:.03},
  body:[
    [-.168,.0162,-.168,.0122,.004,.47,2.2,2.2],
    [-.1601,.0174,-.1601,.0134,.004,.47,2.2,2.2],
    [-.1513,.0216,-.1513,.0136,.004,.47,2.2,2.2],
    [-.1425,.027,-.1425,.0123,.0073,.47,2.2,2.2],
    [-.1336,.0316,-.1336,.0103,.0106,.47,2.2,2.2],
    [-.1248,.037,-.1248,.0078,.0146,.47,2.2,2.2],
    [-.116,.0442,-.116,.0047,.0198,.47,2.2,2.2],
    [-.1071,.0519,-.1071,.0022,.0248,.47,2.2,2.2],
    [-.0983,.0574,-.0983,.0006,.0284,.47,2.2,2.2],
    [-.0894,.0616,-.0894,0,.0308,.47,2.2,2.2],
    [-.0846,.0638,-.0748,.0018,.0303,.47,2.2,2.2],
    [-.0797,.0658,-.0617,.0063,.029,.47,2.2,2.2],
    [-.0748,.0677,-.0501,.0139,.0266,.47,2.2,2.2],
    [-.0698,.0693,-.0411,.0244,.0231,.47,2.2,2.2],
    [-.0646,.0705,-.0351,.037,.0186,.47,2.2,2.2],
    [-.0594,.0715,-.0318,.0504,.0139,.47,2.2,2.2]],
  headRibs:[
    [0,.0106,.0313,0,.0149,.45,2,2.1],
    [.0043,.016,.0318,.0004,.0142,.45,2,2.1],
    [.0089,.0196,.0325,.001,.0135,.45,2,2.1],
    [.0142,.0213,.0333,.0017,.0116,.45,2,2.1],
    [.0197,.0216,.0343,.0023,.0067,.45,2,2.1],
    [.0249,.0208,.0353,.0028,.0032,.45,2,2.1],
    [.0293,.0182,.0353,.0028,.0027,.45,2,2.1],
    [.0324,.0141,.0353,.0028,.0027,.45,2,2.1],
    [.0363,.0112,.0363,.0033,.0026,.45,2,2.1],
    [.0412,.0105,.0412,.0046,.0023,.45,2,2.1],
    [.0461,.01,.0461,.005,.0021,.45,2,2.1],
    [.051,.0094,.051,.0051,.0019,.45,2,2.1],
    [.0558,.0087,.0558,.0051,.0017,.45,2,2.1],
    [.0604,.0075,.0604,.005,.0012,.45,2,2.1]],
  neutral:{hx:-.0533,hy:.0696,ph:-.1818},eye:[.0247,.0125,.0019,'#120a06',1],
  wing:{x0:-.09,y0:.014,kf:3,kr:.3,bend:-.037,bs:.25,yb:.04,prim:-.13,py:.016,ps:-.1,spots:[],sy:0,ss:0,cres:0},
  gape:[.0327,.0067],billTop:[.0329,.0106],billLow:.0045,tip:.061,
  bill:t=>eMix([.16,.125,.09],[.05,.042,.035],eSm(.2,.7,t)),
  over(q,c){const n=skN(q,1.6,.35,3),br=eSm(.034,.044,q.y)*eSm(-.033,-.027,q.x+.25*(q.y-.04));return eMix(c,eMix([.3,.24,.18],[.13,.1,.075],eSm(.5,.7,n)),br*.9)},
  head(q,sex,W){const{hu,hv}=q,n=skN(q,2,.5,7);let h=eMix([.14,.11,.08],[.09,.07,.05],eSm(.45,.7,n));
    h=eMix(h,[.6,.56,.5],eSm(.0025,.0008,Math.abs(hv-.0165-(hu-.025)*.1))*eSm(.012,.018,hu)*.8);                      /* pale line over the eye */
    h=eMix(h,[.1,.08,.06],eSm(.0016,.0005,Math.abs(hv-.0122))*eSm(.008,.014,hu)*eSm(.0045,.0035,Math.abs(hu-.0247)-.0045+.004)*.0+eSm(.0015,.0005,Math.abs(hv-.0122))*eSm(.027,.03,hu)*.8);   /* dark lore */
    h=eMix(h,W,eSm(.007,.003,hv)*eSm(.012,.02,hu));                                                                  /* white throat */
    const de=Math.hypot(hu-.0247,hv-.0125);h=eMix(h,[.7,.68,.62],eSm(.003,.0026,de)*eSm(.002,.0023,de)*.45);return[h,.84]}});
/* end comsan */
/* ---- tylli, ringed plover (Charadrius hiaticula), breeding dress. Ribs traced from a side-on standing bird (refs/rinplo.json, photo
   219907779). Sandy above, white below; black breast band running up round the hind neck under a white collar; black mask and frontal
   bar, white forehead and brow; orange bill with a black tip. ---- */
SKB.rinplo=skGull({sc:.55,mantle:[.2,.165,.125],prim:[.045,.04,.035],extra:{down:{dx:.03,dy:-.016,dp:-.8}},land:{hip:[-.072,.002],gy:.03},
  body:[
    [-.1679,.0233,-.1679,.0193,.004,.47,2.2,2.2],
    [-.1602,.0244,-.1602,.0204,.004,.47,2.2,2.2],
    [-.1516,.0262,-.1516,.0201,.004,.47,2.2,2.2],
    [-.143,.0294,-.143,.019,.0055,.47,2.2,2.2],
    [-.1343,.0316,-.1343,.017,.0077,.47,2.2,2.2],
    [-.1257,.0335,-.1257,.0144,.01,.47,2.2,2.2],
    [-.1171,.0366,-.1171,.0112,.0133,.47,2.2,2.2],
    [-.1084,.0418,-.1084,.0079,.0178,.47,2.2,2.2],
    [-.0998,.0472,-.0998,.0049,.0222,.47,2.2,2.2],
    [-.0912,.0528,-.0912,.0027,.0263,.47,2.2,2.2],
    [-.0863,.0558,-.0757,.0003,.0287,.47,2.2,2.2],
    [-.0812,.0582,-.0604,.0005,.0301,.47,2.2,2.2],
    [-.0761,.0606,-.0454,.004,.0304,.47,2.2,2.2],
    [-.0711,.0634,-.0322,.0117,.0294,.47,2.2,2.2],
    [-.0662,.0661,-.0229,.0238,.0265,.47,2.2,2.2],
    [-.0612,.0688,-.0186,.0385,.0219,.47,2.2,2.2]],
  headRibs:[
    [0,.0157,.0408,0,.0208,.45,2,2.1],
    [.0047,.0206,.0412,.0008,.0197,.45,2,2.1],
    [.0098,.0233,.0418,.0023,.0182,.45,2,2.1],
    [.0148,.0257,.0424,.0039,.0167,.45,2,2.1],
    [.0199,.0276,.0432,.0053,.0153,.45,2,2.1],
    [.0251,.0278,.044,.0061,.0137,.45,2,2.1],
    [.0301,.0267,.0448,.0064,.0082,.45,2,2.1],
    [.0345,.0243,.0448,.0064,.0048,.45,2,2.1],
    [.0378,.0206,.0448,.0064,.0031,.45,2,2.1],
    [.0408,.0168,.0448,.0064,.0029,.45,2,2.1],
    [.0439,.0131,.0448,.0064,.0028,.45,2,2.1],
    [.0485,.0117,.0485,.0068,.0025,.45,2,2.1],
    [.0532,.0108,.0532,.0068,.0021,.45,2,2.1],
    [.0574,.0087,.0574,.0062,.0012,.45,2,2.1]],
  neutral:{hx:-.0564,hy:.0597,ph:-.2229},eye:[.0265,.0139,.0023,'#0a0605',1],
  wing:{x0:-.09,y0:.026,kf:2,kr:.6,bend:-.05,bs:.5,yb:.045,prim:-.13,py:.03,ps:-.1,spots:[],sy:0,ss:0,cres:0},
  gape:[.0403,.0092],billTop:[.0419,.0135],billLow:.0065,tip:.0576,
  bill:t=>eMix([.72,.36,.03],[.04,.035,.03],eSm(.5,.62,t)),
  over(q,c){const dx=.872,dy=-.489,px=q.x+.0568,py=q.y-.0665,t=px*dx+py*dy,s=px*dy-py*dx,w=.006+.008*eSm(.005,.04,t);   /* the band: a slanting ring from the hind neck to the breast */
    return eMix(c,[.014,.013,.013],eSm(w+.0012,w-.0012,Math.abs(s+.002)))},
  head(q,sex,W){const{hu,hv}=q,K=[.014,.013,.013],B=[.2,.165,.125];let h=W;
    h=eMix(h,B,eSm(.017,.0182,hv)*eSm(.0295,.028,hu));                                              /* crown */
    h=eMix(h,B,eSm(.011,.014,hv)*eSm(.011,.007,hu));                                                /* nape */
    h=eMix(h,K,eSm(.0155,.017,hv)*eSm(.0275,.029,hu)*eSm(.0345,.033,hu));                           /* frontal bar */
    {const L=.005+(hu-.012)*.13,U=.0172-Math.max(0,hu-.03)*.32;h=eMix(h,K,eSm(L-.0008,L+.0008,hv)*eSm(U+.0008,U-.0008,hv)*eSm(.01,.013,hu))}   /* broad mask from the bill through the eye to the ear */
    return[h,.82]}});
/* end rinplo */
/* ---- kivitasku, northern wheatear (Oenanthe oenanthe). Ribs traced from a side-on standing bird (refs/wheate.json, photo 402418441).
   M = the cock in spring (blue-grey above, black mask and wings, buff breast), W here = the hen (brown above, plain face). White rump,
   black tail end. ---- */
SKB.wheate=skGull({sc:.45,mantle:[.05,.045,.04],prim:[.02,.02,.02],land:{hip:[-.109,.002],gy:.035},
  body:[
    [-.1681,.0057,-.1681,.0017,.004,.47,2.2,2.2],
    [-.1636,.008,-.1636,.004,.004,.47,2.2,2.2],
    [-.1581,.0104,-.1581,.0064,.004,.47,2.2,2.2],
    [-.1526,.0141,-.1526,.0086,.004,.47,2.2,2.2],
    [-.147,.0164,-.147,.0088,.004,.47,2.2,2.2],
    [-.1415,.0189,-.1415,.0084,.0052,.47,2.2,2.2],
    [-.136,.0222,-.136,.0075,.0074,.47,2.2,2.2],
    [-.1304,.0276,-.1304,.0059,.0109,.47,2.2,2.2],
    [-.1249,.0318,-.1249,.0042,.0138,.47,2.2,2.2],
    [-.1194,.0352,-.1194,.0026,.0163,.47,2.2,2.2],
    [-.114,.038,-.1048,.0001,.0189,.47,2.2,2.2],
    [-.109,.0411,-.0902,.0014,.0205,.47,2.2,2.2],
    [-.1047,.0451,-.0765,.0066,.0215,.47,2.2,2.2],
    [-.1001,.0487,-.0647,.0153,.0211,.47,2.2,2.2],
    [-.0948,.0513,-.0573,.0279,.0184,.47,2.2,2.2],
    [-.0894,.0535,-.055,.0424,.0144,.47,2.2,2.2]],
  headRibs:[
    [0,.0104,.03,0,.0151,.45,2,2.1],
    [.0036,.0132,.0305,.0003,.0142,.45,2,2.1],
    [.0073,.0146,.0312,.0006,.0131,.45,2,2.1],
    [.011,.0152,.0321,.001,.0121,.45,2,2.1],
    [.0147,.0153,.033,.0014,.0109,.45,2,2.1],
    [.0182,.0151,.034,.0018,.0098,.45,2,2.1],
    [.0216,.0144,.034,.0018,.0084,.45,2,2.1],
    [.0248,.0132,.034,.0018,.0068,.45,2,2.1],
    [.0277,.0115,.034,.0018,.0046,.45,2,2.1],
    [.0304,.0096,.034,.0018,.0032,.45,2,2.1],
    [.0333,.0079,.034,.0018,.0026,.45,2,2.1],
    [.0364,.0069,.0364,.0026,.0023,.45,2,2.1],
    [.0395,.0063,.0395,.0031,.0018,.45,2,2.1],
    [.0426,.0053,.0426,.0028,.0012,.45,2,2.1]],
  neutral:{hx:-.0806,hy:.0508,ph:.1235},eye:[.0194,.0095,.0017,'#0a0605',1],
  wing:{x0:-.11,y0:.02,kf:2.5,kr:1,bend:-.068,bs:.6,yb:.036,prim:-.147,py:-.01,ps:0,spots:[],sy:0,ss:0,cres:0},
  gape:[.0332,.0053],billTop:[.0343,.0077],billLow:.0035,tip:.043,
  bill:t=>[.03,.028,.026],
  over(q,c,sex){const hen=sex==='W',back=hen?[.24,.19,.13]:[.3,.32,.35],yT=.044+Math.max(-.012,(q.x+.085)*.4);
    if(hen)c=eMix(c,[.13,.1,.075],eSm(.05,.2,.5)*.0+eSm(.25,.1,c[0])*.6);                                     /* the hen's wings brown, not black */
    c=eMix(c,back,eSm(yT-.003,yT+.003,q.y)*eSm(-.13,-.122,q.x));
    return eMix(c,hen?[.5,.4,.27]:[.56,.4,.22],eSm(-.07,-.062,q.x+.6*(q.y-.036))*eSm(.006,.02,q.y)*.9)},   /* buff breast */
  head(q,sex,W){const{hu,hv}=q,hen=sex==='W';let h=eMix(W,hen?[.5,.4,.28]:[.56,.42,.25],eSm(.02,.03,hu)*.0+.75);
    h=eMix(h,hen?[.24,.19,.13]:[.3,.32,.35],eSm(.0118,.0128,hv));                                                /* crown and nape */
    h=eMix(h,hen?[.5,.44,.34]:W,eSm(.0018,.0008,Math.abs(hv-.0112))*eSm(.006,.012,hu));                           /* brow */
    h=eMix(h,hen?[.2,.16,.11]:[.02,.02,.02],eSm(.004,.0052,hv)*eSm(.0106,.0098,hv)*eSm(.008,.012,hu)*(hen?.6:1));   /* mask */
    return[h,.84]}});
/* end wheate */
/* ---- naakka, jackdaw (Coloeus monedula). Ribs traced from a side-on standing bird (refs/jackda.json, photo 421059584). Blackish, with
   a black cap, silvery grey nape and neck sides, and a pale eye. ---- */
SKB.jackda=skGull({sc:1.05,mantle:[.018,.018,.024],prim:[.012,.012,.014],land:{hip:[-.009,.016],gy:.06},
  body:[
    [-.1696,.0067,-.1696,.0005,.004,.47,2.2,2.2],
    [-.1509,.0183,-.1509,0,.0069,.47,2.2,2.2],
    [-.1312,.0463,-.1312,.0026,.0191,.47,2.2,2.2],
    [-.1115,.056,-.1115,.0101,.023,.47,2.2,2.2],
    [-.0918,.0716,-.0918,.0186,.0265,.47,2.2,2.2],
    [-.0721,.0855,-.0721,.0219,.0318,.47,2.2,2.2],
    [-.0523,.0958,-.0523,.0211,.0374,.47,2.2,2.2],
    [-.0326,.1017,-.0326,.0196,.041,.47,2.2,2.2],
    [-.0129,.1123,-.0129,.0208,.0457,.47,2.2,2.2],
    [.0068,.1215,.0068,.0259,.0478,.47,2.2,2.2],
    [.0118,.1236,.0235,.0325,.0444,.47,2.2,2.2],
    [.0166,.1259,.0385,.0412,.0408,.47,2.2,2.2],
    [.0215,.1279,.0523,.0519,.0369,.47,2.2,2.2],
    [.0266,.1296,.0645,.0643,.0327,.47,2.2,2.2],
    [.0317,.1311,.0752,.0781,.0286,.47,2.2,2.2],
    [.0368,.1327,.0844,.0929,.0248,.47,2.2,2.2]],
  headRibs:[
    [0,.0225,.0487,0,.0241,.45,2,2.1],
    [.0066,.0272,.0491,.0004,.0226,.45,2,2.1],
    [.0129,.0303,.0497,.001,.0212,.45,2,2.1],
    [.0191,.0329,.0503,.0016,.0199,.45,2,2.1],
    [.0254,.0343,.0511,.0021,.0138,.45,2,2.1],
    [.0317,.0343,.0519,.0026,.0084,.45,2,2.1],
    [.0377,.0331,.0527,.003,.0058,.45,2,2.1],
    [.0434,.0309,.0527,.003,.0056,.45,2,2.1],
    [.0483,.0275,.0527,.003,.0053,.45,2,2.1],
    [.0529,.0238,.0529,.0031,.0051,.45,2,2.1],
    [.0576,.0203,.0576,.0047,.0046,.45,2,2.1],
    [.0623,.017,.0623,.0053,.0041,.45,2,2.1],
    [.0674,.0142,.0674,.0065,.0036,.45,2,2.1],
    [.0719,.0109,.0719,.0084,.0015,.45,2,2.1]],
  neutral:{hx:.0537,hy:.1273,ph:-.242},eye:[.0296,.0155,.0028,'#b4c0c6',.42],
  wing:{x0:-.06,y0:.036,kf:1.5,kr:.5,bend:.052,bs:.4,yb:.067,prim:-.06,py:.02,ps:-1,spots:[],sy:0,ss:0,cres:0},
  gape:[.0505,.0112],billTop:[.0478,.0221],billLow:.007,tip:.0728,
  bill:t=>[.03,.03,.032],
  over(q,c){const D=eMix([.055,.055,.06],[.04,.04,.045],skN(q,.3,.1,3));c=eMix(c,D,eSm(.03,.08,c[0]));
    return eMix(c,[.15,.15,.16],eSm(.03,.05,q.x)*eSm(.09,.11,q.y)*.7)},                        /* the grey of the nape running onto the neck sides */
  head(q,sex,W){const{hu,hv}=q,K=[.015,.015,.018];let h=[.19,.19,.2];
    h=eMix(h,K,eSm(.0205,.0235,hv+(hu-.02)*.12)*eSm(.014,.019,hu));                               /* cap */
    h=eMix(h,K,eSm(.034,.039,hu+(.015-hv)*.3));                                                  /* face */
    h=eMix(h,[.06,.06,.065],eSm(.008,.003,hv));return[h,.7]}});
/* end jackda */
/* ---- varis, hooded crow (Corvus cornix). Ribs traced from a side-on standing bird (refs/hoocro.json, photo 549721990). Ash grey body,
   black head and ragged bib, black wings and tail. ---- */
SKB.hoocro=skGull({sc:1.5,mantle:[.02,.02,.024],prim:[.012,.012,.014],land:{hip:[.016,.05],gy:.1,sink:.03},
  body:[
    [-.1716,.0053,-.1716,.0005,.004,.47,2.2,2.2],
    [-.1474,.0369,-.1474,.0062,.0115,.47,2.2,2.2],
    [-.1221,.0505,-.1221,.0163,.0149,.47,2.2,2.2],
    [-.0969,.0659,-.0969,.0276,.0192,.47,2.2,2.2],
    [-.0717,.0902,-.0717,.0413,.0245,.47,2.2,2.2],
    [-.0464,.1182,-.0464,.0507,.0337,.47,2.2,2.2],
    [-.0212,.139,-.0212,.0547,.0421,.47,2.2,2.2],
    [.004,.1654,.004,.0519,.0567,.47,2.2,2.2],
    [.0293,.1858,.0293,.0486,.0686,.47,2.2,2.2],
    [.0545,.2062,.0545,.049,.0786,.47,2.2,2.2],
    [.0602,.2087,.0833,.0575,.0739,.47,2.2,2.2],
    [.0655,.211,.1057,.0763,.0656,.47,2.2,2.2],
    [.0708,.2132,.1229,.1001,.056,.47,2.2,2.2],
    [.0763,.2152,.1364,.1262,.0466,.47,2.2,2.2],
    [.0814,.2177,.1465,.1538,.038,.47,2.2,2.2],
    [.0845,.2225,.1531,.1824,.0318,.47,2.2,2.2]],
  headRibs:[
    [0,.037,.0429,0,.0255,.45,2,2.1],
    [.007,.0454,.0434,.0002,.0261,.45,2,2.1],
    [.015,.0503,.0442,.0006,.0259,.45,2,2.1],
    [.0236,.0528,.045,.0012,.0251,.45,2,2.1],
    [.0323,.0536,.0459,.0019,.0227,.45,2,2.1],
    [.0405,.0517,.0469,.0026,.0153,.45,2,2.1],
    [.0479,.0479,.0479,.0032,.0098,.45,2,2.1],
    [.0551,.0442,.0551,.0077,.0075,.45,2,2.1],
    [.0618,.0397,.0618,.0101,.0069,.45,2,2.1],
    [.0685,.0356,.0685,.012,.0063,.45,2,2.1],
    [.0755,.032,.0755,.0135,.0057,.45,2,2.1],
    [.0825,.0285,.0825,.0133,.0051,.45,2,2.1],
    [.0888,.0241,.0888,.0131,.0046,.45,2,2.1],
    [.0947,.0192,.0947,.0167,.002,.45,2,2.1]],
  neutral:{hx:.113,hy:.2284,ph:.2491},eye:[.046,.0317,.0035,'#1a100a',1],
  wing:{x0:-.06,y0:.066,kf:1.6,kr:.3,bend:.134,bs:.3,yb:.176,prim:-.03,py:.03,ps:-1.2,spots:[],sy:0,ss:0,cres:0},
  gape:[.0616,.0242],billTop:[.0631,.037],billLow:.02,tip:.0953,
  bill:t=>[.03,.03,.032],
  over(q,c){const G=eMix([.23,.23,.235],[.18,.18,.185],skN(q,.25,.08,3)*.6),K=[.015,.015,.017],yT=.159+(q.x-.007)*.27;
    c=eMix(c,G,eSm(.1,.25,c[0]));c=eMix(c,G,eSm(yT-.004,yT+.004,q.y)*eSm(-.03,-.01,q.x));               /* grey body; grey back above the wing */
    const s=((q.x-.096)*.043+(q.y-.243)*.054)/.069+(skN(q,.6,.6,9)-.5)*.012;return eMix(c,K,eSm(-.003,.003,s))},   /* hood and bib, ragged edge */
  head(q,sex,W){return[[.015,.015,.017],.6]}});
/* end hoocro */
/* ---- kyhmyjoutsen, mute swan (Cygnus olor). Ribs traced from a side-on swimming bird (refs/swan.json, photo 660695582); the neck is a centre
   line with its own thickness (S.neck), carried in a shallow S with the bill pointing down; the knob sits on the bill base. ---- */
SKB.swan={k:{M:1,F:.94},fan:10,NN:12,seg:[.035,.026,.0075,.022],uw:[1.2,2.6],
  neck:{r:.033,w:.031,p0:2.2,p1:3,n0:[-.22,1],n1:[.22,.97],t0:1,t1:.6},
  body:[
    [-.4209,.0401,-.4209,.0013,.0121,.47,2.2,2.2],
    [-.3514,.0119,-.3514,-.0867,.0462,.47,2.2,2.2],
    [-.2808,.0695,-.2808,-.1187,.1029,.47,2.2,2.2],
    [-.2103,.1191,-.2103,-.1372,.1602,.47,2.2,2.2],
    [-.1398,.1529,-.1398,-.1474,.1877,.47,2.2,2.2],
    [-.0693,.1635,-.0693,-.1477,.1945,.47,2.2,2.2],
    [.0013,.1499,.0013,-.1413,.182,.47,2.2,2.2],
    [.0718,.1395,.0718,-.1285,.1675,.47,2.2,2.2],
    [.1423,.1179,.1423,-.1053,.1395,.47,2.2,2.2],
    [.2128,.0723,.2128,-.0799,.0952,.47,2.2,2.4603],
    [.2181,.0692,.2591,-.0626,.0834,.47,2.2,2.6691],
    [.2228,.066,.2974,-.0437,.0774,.47,2.2,2.785],
    [.2274,.0629,.3345,-.0223,.077,.47,2.2,2.785],
    [.2322,.0599,.3686,.0034,.08,.47,2.2,2.6691],
    [.2374,.0577,.3849,.0418,.0773,.47,2.2,2.4603],
    [.2428,.0564,.3807,.0843,.0703,.47,2.2,2.2]].map((r,i)=>{const k=[1,1,1.25,1.4,1.45,1.4,1.3,1.15,1.05][i]||1;return k===1?r:[r[0],r[1]*k,r[2],r[3],r[4],r[5],r[6],r[7]]}),   /* the back raised: a swimming mute swan carries its wings arched over the back */
  head:[
    [0,.0206,.0785,0,.0251,.45,2,2.1],
    [.0017,.0487,.081,.0019,.0285,.45,2,2.1],
    [.0134,.0694,.0846,.0035,.03,.45,2,2.1],
    [.0304,.0852,.0889,.0042,.03,.45,2,2.1],
    [.0506,.0948,.0936,.0047,.03,.45,2,2.1],
    [.0717,.101,.0987,.0063,.03,.45,2,2.1],
    [.0931,.1024,.1041,.008,.0295,.45,2,2.1],
    [.1138,.0984,.1138,.0111,.0263,.45,2,2.1],
    [.1334,.0919,.1334,.0148,.0185,.45,2,2.1],
    [.1525,.0851,.1525,.0133,.0166,.45,2,2.1],
    [.1696,.0744,.1696,.0106,.016,.45,2,2.1],
    [.1692,.0561,.1692,.0107,.016,.45,2,2.1],
    [.1827,.0428,.1827,.0086,.0156,.45,2,2.1],
    [.1991,.0317,.1991,.006,.0151,.45,2,2.1],
    [.217,.0237,.217,.004,.0145,.45,2,2.1],
    [.2315,.0116,.2315,.0091,.007,.45,2,2.1]],
  pose:{neutral:{hx:.247,hy:.429,ph:-.31},alert:{hx:.275,hy:.475,ph:-.1,n0:[0,1],t0:.5,t1:.5,thick:.92,puff:-.2},fast:{hx:.34,hy:.37,ph:-.2,n0:[.15,1],t0:.7,t1:.6},relax:{hx:.2,hy:.36,ph:-.42,n0:[-.6,1],t0:1.5,t1:.9,thick:1.08,puff:.6},
    sleep1:{hx:.19,hy:.37,ph:-.35,n0:[-.6,1],t0:1.4},sleep2:{hx:.02,hy:.27,ph:-.2,n0:[-.9,.6],t0:1.3,t1:.5,yaw:2.9}},
  eye:{M:[.1029,.0701,.0048,'#1a0d06',.6]},
  addons(A,sex){skShell(A,10.3,2.6,[0,520,512,256],{h:.014,aB:1.05,NI:18});A.strip(7,t=>[3.6+(.6-3.6)*t,.65+(.3-.65)*t,.012-.008*t,.05*(1-t*.7)+.004],[600,520,64,256])},
  paint:{
    M(q,G){const{x,y,a,hu,hv,ri}=q;let c=eMix([.84,.84,.82],[.80,.80,.78],skN(q,.03,.03,1)*.5),rough=.82;
      const wh=eSm(G.iN+2,G.iH,ri);c=eMix(c,[.84,.79,.68],wh*.55);
      if(q.ri>G.iH-1){const K=[.012,.012,.013];let k=0,rg=.82;
        const lo=.069-(hu-.096)*1.45,up=.074+(hu-.096)*.45;k=Math.max(k,eSm(.094,.098,hu)*eSm(.1375,.1345,hu)*eSm(lo-.002,lo+.002,hv)*eSm(up+.002,up-.002,hv));
        const kb=.0362+(hu-.1348)*.8;k=Math.max(k,eSm(.117,.121,hu)*eSm(kb-.0015,kb+.0015,hv));
        const bill=eSm(.1335,.1355,hu)*eSm(kb+.0015,kb-.0015,hv);let b=eMix([.85,.2,.02],[.7,.13,.02],eSm(.5,1.5,a)*.5);b=eMix(b,K,eSm(.2195,.2225,hu)*eSm(1.3,.9,a));
        {const du=hu-.163,dv=hv-.036+du*.3,d=Math.hypot(du/.008,dv/.0025);b=eMix(b,K,eSm(1,.7,d))}
        b=eMix(b,K,eSm(.0012,.0004,Math.abs(hv-(.015-(hu-.1345)*.02)))*eSm(.135,.14,hu)*.8);
        c=eMix(c,b,bill);if(bill>.5)rg=.45;c=eMix(c,K,k);if(k>.5)rg=.6;rough=rg}
      return[c[0],c[1],c[2],rough]}},
  draw:{
    M(g,gr){g.fillStyle='#ebeae6';g.fillRect(0,514,730,268);g.strokeStyle='rgba(150,150,155,.35)';g.lineWidth=2;let sd=3;const rn=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296};
      for(let i=0;i<26;i++){const x=40+rn()*440,y=560+rn()*200;g.beginPath();g.ellipse(x,y,46,20,.1,-.5*Math.PI,.5*Math.PI);g.stroke()}
      for(const x of [612,628,644])g.beginPath(),g.moveTo(x,522),g.lineTo(x+8,774),g.stroke();gr.fillStyle='rgb(0,210,0)';gr.fillRect(0,514,730,268)}}};
/* end swan */
/* ---- harakka, magpie (Pica pica). Ribs traced from a side-on standing bird (refs/magpie.json, photo 675456366). Black with a white
   belly and white shoulder patch; blue gloss on the wing, green on the long tail. ---- */
SKB.magpie=skGull({sc:1.2,mantle:[.014,.02,.045],prim:[.012,.03,.028],land:{hip:[.1175,.002],gy:.06,sink:.03},
  body:[
    [-.1696,.0323,-.1696,.0283,.004,.47,2.2,2.2],
    [-.1398,.0422,-.1398,.0253,.0064,.47,2.2,2.2],
    [-.109,.0448,-.109,.0233,.0094,.47,2.2,2.2],
    [-.0782,.0486,-.0782,.0246,.012,.47,2.2,2.2],
    [-.0474,.0519,-.0474,.0282,.0119,.47,2.2,2.2],
    [-.0167,.0553,-.0167,.0328,.0113,.47,2.2,2.2],
    [.0141,.0643,.0141,.035,.0146,.47,2.2,2.2],
    [.0449,.0787,.0449,.0288,.025,.47,2.2,2.2],
    [.0757,.0942,.0757,.0136,.0403,.47,2.2,2.2],
    [.1065,.1098,.1065,.0011,.0544,.47,2.2,2.2],
    [.1128,.1133,.1382,.0021,.0552,.47,2.2,2.2],
    [.1187,.1172,.1649,.0139,.0528,.47,2.2,2.2],
    [.1244,.1214,.1877,.0325,.0491,.47,2.2,2.2],
    [.1298,.126,.2051,.0561,.0445,.47,2.2,2.2],
    [.1339,.1317,.2139,.084,.0388,.47,2.2,2.2],
    [.1365,.1382,.2146,.1133,.0328,.47,2.2,2.2]],
  headRibs:[
    [0,.0182,.0585,0,.0276,.45,2,2.1],
    [.006,.0273,.0589,.0004,.0267,.45,2,2.1],
    [.0123,.0343,.0594,.001,.026,.45,2,2.1],
    [.0203,.0381,.0601,.0017,.0243,.45,2,2.1],
    [.0288,.0397,.0608,.0024,.0221,.45,2,2.1],
    [.0372,.04,.0616,.003,.0148,.45,2,2.1],
    [.0454,.0388,.0625,.0036,.0085,.45,2,2.1],
    [.0533,.0368,.0625,.0036,.0059,.45,2,2.1],
    [.0605,.0333,.0625,.0036,.0055,.45,2,2.1],
    [.0665,.0282,.0665,.0049,.0051,.45,2,2.1],
    [.0715,.0222,.0715,.0056,.0047,.45,2,2.1],
    [.0784,.0187,.0784,.0062,.0041,.45,2,2.1],
    [.0851,.0151,.0851,.0064,.0035,.45,2,2.1],
    [.0907,.01,.0907,.0075,.0015,.45,2,2.1]],
  neutral:{hx:.1513,hy:.1553,ph:-.1213},eye:[.0396,.0193,.003,'#140c08',1],
  wing:{x0:.03,y0:.047,kf:1.3,kr:0,bend:.165,bs:0,yb:.07,prim:.03,py:0,ps:0,spots:[],sy:0,ss:0,cres:0},
  gape:[.0542,.0074],billTop:[.0555,.0181],billLow:.006,tip:.0908,
  bill:t=>[.03,.03,.032],
  over(q,c,sex,W){const K=[.014,.014,.017],ux=.869,uy=.5,dx=q.x-.1175,dy=q.y-.082,a=dx*ux+dy*uy,b=-dx*uy+dy*ux;
    c=eMix(c,W,eSm(1.08,.92,Math.hypot(a/.038,b/.0115))*eSm(.3,.9,q.a));                          /* white shoulder patch */
    c=eMix(c,K,eSm(-.003,.003,((q.x-.162)*.034+(q.y-.069)*.026)/.043));                                  /* black breast */
    return eMix(c,K,eSm(.082,.07,q.x))},                                                         /* black vent, thighs and under the tail */
  head(q,sex,W){return[[.014,.014,.017],.6]}});
/* end magpie */
/* ---- kesykyyhky, feral pigeon (Columba livia). Ribs traced from a side-on standing bird (refs/rocpig.json, photo 409015032). M = the
   blue-bar form (pale grey wings with two black bars), W here = the chequer form (dark-spotted wings). Green and purple gloss on the neck. ---- */
SKB.rocpig=skGull({sc:.95,mantle:[.44,.46,.5],prim:[.07,.075,.085],land:{hip:[-.008,.002],gy:.035,sink:.035},
  body:[
    [-.1679,.0244,-.1679,.0143,.004,.47,2.2,2.2],
    [-.1484,.0328,-.1484,.0121,.0082,.47,2.2,2.2],
    [-.1279,.042,-.1279,.0116,.014,.47,2.2,2.2],
    [-.1074,.0441,-.1074,.0135,.0161,.47,2.2,2.2],
    [-.0869,.0483,-.0869,.0143,.0178,.47,2.2,2.2],
    [-.0664,.0574,-.0664,.0124,.0236,.47,2.2,2.2],
    [-.0459,.0658,-.0459,.0085,.0301,.47,2.2,2.2],
    [-.0254,.0726,-.0254,.0042,.0359,.47,2.2,2.2],
    [-.0049,.0796,-.0049,.0005,.0415,.47,2.2,2.2],
    [.0157,.0845,.0157,.0007,.044,.47,2.2,2.2],
    [.0211,.0859,.0355,.005,.0417,.47,2.2,2.2],
    [.026,.0876,.054,.013,.0391,.47,2.2,2.2],
    [.0309,.0895,.0696,.0257,.0352,.47,2.2,2.2],
    [.0358,.0912,.0811,.0423,.0303,.47,2.2,2.2],
    [.0407,.0928,.0891,.0609,.0254,.47,2.2,2.2],
    [.0457,.0945,.0947,.0803,.0214,.47,2.2,2.2]],
  headRibs:[
    [0,.0106,.0363,0,.017,.45,2,2.1],
    [.0036,.0172,.0366,.0003,.0167,.45,2,2.1],
    [.0075,.0223,.0371,.0008,.0165,.45,2,2.1],
    [.0124,.0262,.0377,.0012,.016,.45,2,2.1],
    [.0178,.0286,.0383,.0017,.0152,.45,2,2.1],
    [.0235,.0296,.0389,.0023,.0141,.45,2,2.1],
    [.0292,.0296,.0396,.0028,.0094,.45,2,2.1],
    [.0345,.0279,.0403,.0032,.0052,.45,2,2.1],
    [.0388,.0245,.0403,.0032,.0039,.45,2,2.1],
    [.0417,.0199,.0417,.0039,.0037,.45,2,2.1],
    [.0445,.0153,.0445,.0043,.0035,.45,2,2.1],
    [.0486,.0119,.0486,.0034,.0032,.45,2,2.1],
    [.0529,.0088,.0529,.0021,.0028,.45,2,2.1],
    [.0562,.0047,.0562,.0022,.0013,.45,2,2.1]],
  neutral:{hx:.0687,hy:.1135,ph:-.0855},eye:[.0243,.016,.0026,'#c05c18',.5],
  wing:{x0:-.02,y0:.011,kf:6,kr:.2,bend:.062,bs:.3,yb:.06,prim:-.075,py:.02,ps:-.3,spots:[],sy:0,ss:0,cres:0},
  gape:[.0396,.0096],billTop:[.0379,.013],billLow:.0065,tip:.0566,
  bill:(t,q)=>eMix([.07,.065,.065],[.7,.7,.68],eSm(.3,.15,t)*eSm(.011,.013,q.hv)),
  over(q,c,sex){const{x,y}=q,K=[.03,.03,.036],wing=eSm(.2,.3,c[0])*eSm(.62,.55,c[0]),seg=(ax,ay,bx,by)=>{const vx=bx-ax,vy=by-ay,t=Math.max(-.2,Math.min(1.1,((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy)));return Math.hypot(x-ax-vx*t,y-ay-vy*t)};
    c=eMix(c,[.29,.32,.37],eSm(.62,.75,c[0]));                                                    /* blue-grey body */
    c=eMix(c,K,wing*Math.max(eSm(.0075,.005,seg(-.038,.062,-.01,.011)),eSm(.0065,.0045,seg(-.062,.055,-.048,.015))));   /* two wing bars */
    if(sex==='W')c=eMix(c,[.07,.075,.09],wing*eSm(.42,.58,skN(q,.9,.45,5))*.9);                    /* chequer */
    const nk=eSm(.03,.05,x+(y-.09)*.5)*eSm(.045,.06,y);c=eMix(c,eMix([.15,.07,.17],[.05,.16,.1],eSm(.075,.1,y)),nk*.8);   /* neck gloss: purple below, green above */
    return eMix(c,[.05,.055,.065],eSm(-.15,-.158,x))},                                            /* dark tail end */
  head(q,sex,W){return[eMix([.2,.23,.28],[.16,.19,.24],skN(q,.4,.3,2)),.75]}});
/* end rocpig */
/* ---- harmaalokki, herring gull (Larus argentatus), and on the same ribs the selkälokki, lesser black-backed gull (L. fuscus: smaller,
   slate-black back) and the merilokki, great black-backed gull (L. marinus: a fifth larger, black back). Ribs traced from a side-on bird
   standing (refs/hergul.json, photo 692013074, its body stretched 1.3x: it stood turned towards the camera). M = breeding dress, W = winter (streaked head). ---- */
{const B=[
    [-.2994,.0927,-.2994,.0887,.004,.47,2.2,2.2],
    [-.2658,.0934,-.2658,.0563,.0139,.47,2.2,2.2],
    [-.2311,.0928,-.2311,.0419,.0223,.47,2.2,2.2],
    [-.1965,.0955,-.1965,.0304,.0325,.47,2.2,2.2],
    [-.1618,.105,-.1618,.0162,.0444,.47,2.2,2.2],
    [-.1272,.1215,-.1272,.0051,.0582,.47,2.2,2.2],
    [-.0925,.1298,-.0925,0,.0649,.47,2.2,2.2],
    [-.0579,.1349,-.0579,.0013,.0668,.47,2.2,2.2],
    [-.0232,.1428,-.0232,.0047,.069,.47,2.2,2.2],
    [.0115,.155,.0115,.0096,.0727,.47,2.2,2.2],
    [.0164,.1566,.041,.016,.069,.47,2.2,2.2],
    [.0214,.1581,.0691,.0265,.0653,.47,2.2,2.2],
    [.0264,.1598,.0924,.0448,.0597,.47,2.2,2.2],
    [.0314,.1612,.1063,.0713,.0507,.47,2.2,2.2],
    [.0365,.1624,.1127,.1006,.0409,.47,2.2,2.2],
    [.0415,.1639,.1153,.1305,.0324,.47,2.2,2.2]],
  H=[
    [.0006,.0088,.0757,0,.0235,.45,2,2.1],
    [.0017,.0306,.0762,.0004,.0249,.45,2,2.1],
    [.0073,.0486,.0769,.001,.0261,.45,2,2.1],
    [.0168,.0637,.0778,.0016,.027,.45,2,2.1],
    [.0317,.0719,.0787,.0024,.026,.45,2,2.1],
    [.0485,.0715,.0797,.0032,.019,.45,2,2.1],
    [.0644,.0669,.0797,.0032,.0135,.45,2,2.1],
    [.0791,.0599,.0797,.0032,.0117,.45,2,2.1],
    [.0918,.0501,.0918,.0126,.0109,.45,2,2.1],
    [.1021,.0381,.1021,.0137,.0102,.45,2,2.1],
    [.1156,.0306,.1156,.0113,.0093,.45,2,2.1],
    [.1302,.0254,.1302,.004,.0084,.45,2,2.1],
    [.1435,.018,.1435,.0023,.0075,.45,2,2.1],
    [.1506,.0046,.1506,.0021,.0035,.45,2,2.1]],
  mk=(key,k,mantle,o)=>skGull({sc:1.4,k:{M:k,W:k},mantle,land:{hip:[-.045,.001],gy:.085,sink:.028,old:()=>BSPEC[key]({})},body:B,headRibs:H,
    neutral:{hx:.0487,hy:.1872,ph:-.2218},eye:[.068,.0414,.0046,'#cfc07a',.42],
    pose:{alert:{hx:.052,hy:.212,ph:-.1,puff:-.2}},
    wing:{x0:-.098,y0:.004,kf:2.9,kr:2.5,bend:.024,bs:.48,yb:.0705,prim:-.248,py:.066,ps:-.42,spots:[-.265,-.28,-.293],sy:.086,ss:.13,cres:.85},
    gape:[.1022,.0145],billTop:[.0945,.0291],billLow:.013,tip:.1506,
    bill:(t,q,sex)=>eMix(sex==='W'?[.5,.42,.12]:[.6,.44,.05],[.62,.08,.03],eSm(.55,.64,t)*eSm(.9,.8,t)*eSm(.011,.007,q.hv)),
    head(q,sex,W){const{hu,hv}=q;let h=W;if(sex==='W'){const n=skN(q,.9,.22,5);h=eMix(h,[.4,.36,.32],eSm(.45,.75,n)*eSm(.0,.03,hv)*eSm(.09,.065,hu)*.75)}
      const de=Math.hypot(hu-.068,hv-.0414);h=eMix(h,o.ring,eSm(.0072,.0064,de)*eSm(.0052,.0058,de)*.85);return[h,.8]}});
  SKB.hergul=mk('hergul',1,[.33,.35,.39],{ring:[.62,.4,.08]});
  SKB.lbbgul=mk('lbbgul',.92,[.04,.04,.046],{ring:[.6,.1,.05]});
  SKB.gbbgul=mk('gbbgul',1.2,[.03,.032,.036],{ring:[.6,.12,.06]});}
/* end hergul */
/* ---- kalalokki, common gull (Larus canus); M = breeding dress, W = winter (streaked head, duller bill with a dark ring).
   Ribs traced from a side-on standing bird (refs/comgul.json, photo 252378608). ---- */
SKB.comgul=skGull({sc:1.12,mantle:[.25,.27,.31],land:{hip:[.031,-.004],gy:.068,sink:.024,old:()=>BSPEC.comgul({})},
  body:[
    [-.2593,.0363,-.2593,.0308,.004,.47,2.2,2.2],
    [-.2294,.0444,-.2294,.0251,.0072,.47,2.2,2.2],
    [-.1985,.0487,-.1985,.0217,.0118,.47,2.2,2.2],
    [-.1676,.0541,-.1676,.0197,.0172,.47,2.2,2.2],
    [-.1367,.0686,-.1367,.0179,.0253,.47,2.2,2.2],
    [-.1058,.0829,-.1058,.0153,.0338,.47,2.2,2.2],
    [-.0749,.0915,-.0749,.0111,.0402,.47,2.2,2.2],
    [-.044,.1013,-.044,.0053,.048,.47,2.2,2.2],
    [-.013,.114,-.013,.001,.0565,.47,2.2,2.2],
    [.0179,.124,.0179,.0004,.0618,.47,2.2,2.2],
    [.0235,.1265,.0467,.0061,.0593,.47,2.2,2.2],
    [.0288,.1297,.0725,.0178,.056,.47,2.2,2.2],
    [.0338,.1333,.0957,.0341,.0526,.47,2.2,2.2],
    [.0385,.1373,.1136,.056,.0479,.47,2.2,2.2],
    [.0431,.1414,.1239,.0824,.0417,.47,2.2,2.2],
    [.0479,.1453,.1282,.1104,.035,.47,2.2,2.2]],
  headRibs:[
    [0,.0254,.0506,0,.0175,.45,2,2.1],
    [.0056,.0372,.0511,.0005,.0181,.45,2,2.1],
    [.0135,.0453,.0518,.0011,.0181,.45,2,2.1],
    [.0226,.051,.0527,.0019,.0178,.45,2,2.1],
    [.0325,.0542,.0536,.0028,.0147,.45,2,2.1],
    [.0427,.0537,.0546,.0037,.0107,.45,2,2.1],
    [.052,.0502,.0546,.0037,.0089,.45,2,2.1],
    [.0607,.0457,.0607,.0076,.0083,.45,2,2.1],
    [.0674,.0387,.0674,.0119,.0078,.45,2,2.1],
    [.0731,.0311,.0731,.0139,.0073,.45,2,2.1],
    [.0814,.0268,.0814,.0137,.0067,.45,2,2.1],
    [.0904,.0243,.0904,.0117,.006,.45,2,2.1],
    [.0986,.0201,.0986,.011,.0054,.45,2,2.1],
    [.1033,.0124,.1033,.0099,.0025,.45,2,2.1]],
  neutral:{hx:.0862,hy:.1735,ph:.0356},eye:[.0431,.0327,.0036,'#1a0f0a',.7],
  wing:{x0:.005,y0:.028,kf:9.4,kr:.67,bend:.081,bs:1.26,yb:.089,prim:-.158,py:.034,ps:.03,spots:[-.18,-.2,-.22,-.24],sy:.046,ss:-.1,cres:.7},
  gape:[.0692,.0137],billTop:[.0705,.0238],billLow:.0125,tip:.1033,
  bill:(t,q,sex)=>sex==='W'?eMix([.36,.36,.14],[.1,.1,.07],eSm(.5,.62,t)*eSm(.82,.7,t)*.8):eMix([.47,.42,.07],[.52,.47,.1],t),
  head(q,sex,W){const{hu,hv}=q;let h=W;if(sex==='W'){const n=skN(q,.9,.25,5);h=eMix(h,[.42,.38,.34],eSm(.45,.75,n)*eSm(.012,.03,hv)*eSm(.06,.04,hu)*.7)}
    else{const de=Math.hypot(hu-.0431,hv-.0327);h=eMix(h,[.5,.07,.05],eSm(.0058,.0052,de)*eSm(.0042,.0047,de)*.8)}return[h,.8]}});
/* end comgul */
/* ---- punajalkaviklo, redshank (Tringa totanus), breeding dress. Ribs traced from a side-on standing bird (refs/redsha.json, photo
   64510963; it was calling: the lower head line is drawn closed by hand). Grey-brown, spotted and streaked dark all over, red bill base. ---- */
SKB.redsha=skGull({sc:.8,mantle:[.13,.11,.085],prim:[.055,.045,.037],extra:{down:{dx:.03,dy:-.016,dp:-.8}},land:{hip:[-.058,.002],gy:.055},
  body:[
    [-.1693,.036,-.1693,.032,.004,.47,2.2,2.2],
    [-.1543,.0384,-.1543,.0271,.0042,.47,2.2,2.2],
    [-.1382,.0435,-.1382,.0214,.0097,.47,2.2,2.2],
    [-.1222,.0489,-.1222,.0171,.0159,.47,2.2,2.2],
    [-.1062,.0548,-.1062,.0124,.0212,.47,2.2,2.2],
    [-.0901,.0621,-.0901,.0074,.0273,.47,2.2,2.2],
    [-.0741,.0695,-.0741,.0033,.0331,.47,2.2,2.2],
    [-.0581,.0744,-.0581,.0005,.0369,.47,2.2,2.2],
    [-.042,.0772,-.042,.0003,.0385,.47,2.2,2.2],
    [-.026,.0772,-.026,.0026,.0373,.47,2.2,2.2],
    [-.021,.0769,-.0119,.006,.0345,.47,2.2,2.2],
    [-.0159,.0768,.0003,.0112,.0315,.47,2.2,2.2],
    [-.0109,.0768,.0111,.0187,.0279,.47,2.2,2.2],
    [-.0059,.0768,.0198,.0286,.0237,.47,2.2,2.2],
    [-.0009,.0771,.0255,.0405,.0188,.47,2.2,2.2],
    [.004,.0782,.0287,.0533,.014,.47,2.2,2.2]],
  headRibs:[
    [0,.0148,.0321,0,.0159,.45,2,2.1],
    [.0081,.0265,.0331,.0024,.0156,.45,2,2.1],
    [.02,.0307,.0345,.0058,.0098,.45,2,2.1],
    [.0318,.0293,.0361,.0079,.003,.45,2,2.1],
    [.0394,.0207,.0394,.0089,.0028,.45,2,2.1],
    [.0494,.0163,.0494,.0093,.0024,.45,2,2.1],
    [.0605,.0146,.0605,.0083,.002,.45,2,2.1],
    [.0712,.0123,.0712,.007,.0016,.45,2,2.1],
    [.067,.011,.067,.0075,.0018,.45,2,2.1],
    [.0563,.012,.0563,.0088,.0022,.45,2,2.1],
    [.0457,.0124,.0457,.0092,.0025,.45,2,2.1],
    [.0506,.0099,.0506,.0093,.0024,.45,2,2.1],
    [.0609,.0083,.0609,.0082,.002,.45,2,2.1],
    [.071,.0064,.071,.0039,.0012,.45,2,2.1]].map((r,i)=>i<2?[r[0],r[1],r[2],r[3],r[4]*[.8,.92][i],r[5],r[6],r[7]]:r),
  neutral:{hx:.0146,hy:.077,ph:-.1639},eye:[.0201,.0214,.0026,'#120a06',1],
  wing:{x0:-.06,y0:.043,kf:1,kr:.3,bend:.002,bs:.3,yb:.06,prim:-.125,py:.042,ps:-.1,spots:[],sy:0,ss:0,cres:0},
  gape:[.035,.0122],billTop:[.0388,.0164],billLow:.0095,tip:.074,
  bill:t=>eMix([.62,.12,.04],[.05,.04,.035],eSm(.4,.6,t)),
  over(q,c){const n=skN(q,1.1,.3,3),m=skN(q,.5,.16,11),a=q.a,D=[.12,.1,.08];
    c=eMix(c,[.13,.11,.085],eSm(1.8,1.4,a)*eSm(.03,.0,q.x));                                /* brown upperparts right up to the neck, soft lower edge */
    const wh=eSm(.4,.7,c[0]);c=eMix(c,[.3,.265,.22],wh*eSm(3.05,1.9,a)*.72);                  /* grey-brown wash on the sides and breast */
    c=eMix(c,D,wh*eSm(.44,.58,n)*eSm(3.0,2.3,a)*(.6+.35*eSm(-.03,.02,q.x)));             /* dark spots and streaks, densest on the breast */
    c=eMix(c,[.07,.06,.05],(1-wh)*eSm(.55,.7,n)*.6);return eMix(c,[.4,.37,.32],(1-wh)*eSm(.62,.75,m)*.28)},   /* dark and pale flecks above */
  head(q,sex,W){const{hu,hv}=q,n=skN(q,1.6,.5,7);let h=eMix([.2,.175,.145],[.1,.085,.07],eSm(.45,.68,n));
    h=eMix(h,[.62,.6,.55],eSm(.011,.006,hv)*eSm(.014,.022,hu)*.7);
    const de=Math.hypot(hu-.0201,hv-.0214);h=eMix(h,[.74,.72,.68],eSm(.004,.0036,de)*eSm(.0028,.0031,de)*.55);return[h,.84]}});
/* end redsha */
/* ---- kalatiira, common tern (Sterna hirundo), breeding dress; and on the same ribs the räyskä, Caspian tern (Hydroprogne caspia: half as
   large again, a heavy red bill, black legs). Ribs traced from a side-on standing bird (refs/comter.json, photo 47647225, mirrored). ---- */
{const sx=x=>x<-.03?-.03+(x+.03)*1.55:x,hu=u=>u*.85>.057?.057+(u*.85-.057)*1.35:u*.85,
  /* the traced bird stood fluffed and half turned: body slimmed, the wing tips and tail drawn out behind, head smaller with a finer bill */
  B=[
    [-.1602,.0211,-.1602,.0171,.004,.47,2.2,2.2],
    [-.1427,.021,-.1427,.0112,.004,.47,2.2,2.2],
    [-.1242,.0219,-.1242,.0074,.0063,.47,2.2,2.2],
    [-.1057,.0361,-.1057,.0064,.0149,.47,2.2,2.2],
    [-.0872,.0411,-.0872,.0068,.0172,.47,2.2,2.2],
    [-.0687,.0486,-.0687,.0083,.0201,.47,2.2,2.2],
    [-.0503,.0566,-.0503,.0091,.0237,.47,2.2,2.2],
    [-.0318,.065,-.0318,.0067,.0292,.47,2.2,2.2],
    [-.0133,.0808,-.0133,.0021,.0393,.47,2.2,2.2],
    [.0052,.0929,.0052,0,.0464,.47,2.2,2.2],
    [.0102,.0956,.0305,.0021,.0463,.47,2.2,2.2],
    [.015,.0984,.0531,.0095,.0451,.47,2.2,2.2],
    [.0201,.1006,.0737,.0212,.0431,.47,2.2,2.2],
    [.0253,.1025,.0914,.0371,.0403,.47,2.2,2.2],
    [.0304,.1046,.1029,.0578,.036,.47,2.2,2.2],
    [.0352,.1073,.107,.0811,.0306,.47,2.2,2.2]].map(r=>[sx(r[0]),r[1]*.88,sx(r[2]),r[3]*.88,r[4]*.84,r[5],r[6],r[7]]),
  H=[
    [0,.025,.063,0,.021,.45,2,2.1],
    [.0075,.036,.0635,.0004,.0206,.45,2,2.1],
    [.0179,.041,.0643,.001,.019,.45,2,2.1],
    [.0284,.0443,.0651,.0018,.0162,.45,2,2.1],
    [.039,.046,.066,.0027,.0104,.45,2,2.1],
    [.0492,.0449,.067,.0037,.006,.45,2,2.1],
    [.0587,.0414,.067,.0037,.0048,.45,2,2.1],
    [.0671,.0361,.0671,.0038,.0046,.45,2,2.1],
    [.0745,.0296,.0745,.0088,.0043,.45,2,2.1],
    [.0838,.0267,.0838,.0119,.0038,.45,2,2.1],
    [.0929,.0237,.0929,.012,.0033,.45,2,2.1],
    [.102,.0206,.102,.0117,.0029,.45,2,2.1],
    [.1107,.017,.1107,.0122,.0024,.45,2,2.1],
    [.1191,.0128,.1191,.0103,.0012,.45,2,2.1]].map((r,i)=>[hu(r[0]),r[1]*.85,hu(r[2]),r[3]*.85,r[4]*(i>6?.7:.85),r[5],r[6],r[7]]),
  mk=(key,k,o)=>skGull({sc:.85,k:{M:k,W:k},mantle:[.4,.42,.46],prim:[.09,.09,.105],land:{hip:[.0326,.002],gy:.024,old:o.old},body:B,headRibs:o.H||H,
    neutral:{hx:.0434,hy:.09,ph:-.0145},pose:{relax:{hx:.038,hy:.081,ph:-.04,puff:.5},sleep1:{hx:.04,hy:.086,ph:-.1,puff:.7,yaw:1.5},sleep2:{hx:.041,hy:.083,ph:-.3,puff:1,yaw:2.85}},eye:[.0355,.024,.0027,'#0a0606',1],
    wing:{x0:.037,y0:.013,kf:8.4,kr:.27,bend:.094,bs:1.57,yb:.059,prim:-.064,py:.018,ps:-.14,spots:[],sy:0,ss:0,cres:.45,soft:.022},
    gape:[.0636,.0088],billTop:[.066,.0218],billLow:.0077,tip:o.tip||.117,bill:o.bill,
    head(q,sex,W){const U=q.hu/.85,hv=q.hv/.85,cv=U<.042?.0317-(U-.0041)*.204:.024+(U-.0419)*.0515;return[eMix(W,[.012,.012,.014],eSm(cv-.002,cv+.002,hv)),.8]}});
  SKB.comter=mk('comter',1,{old:()=>BSPEC.comter({}),bill:t=>eMix([.6,.07,.03],[.03,.02,.02],eSm(.68,.8,t))});
  /* Caspian tern: the bill is a heavy red dagger, about twice as deep and wide at the base as the common tern's */
  const HC=H.map((r,i)=>{if(i<=6)return r;const my=(r[1]+r[3])/2,k=1.6-.3*(i-7)/Math.max(1,H.length-8),x0=H[6][0],X=x=>x0+(x-x0)*1.3;return[X(r[0]),my+(r[1]-my)*(k-.2),X(r[2]),my+(r[3]-my)*(k-.45),r[4]*1.4,r[5],r[6],r[7]]});
  SKB.caster=mk('caster',1,{H:HC,tip:.134,old:()=>{const S=caspSpec({}),k=1.5;S.legs={...S.legs,tars:S.legs.tars*k,r0:S.legs.r0*k,r1:S.legs.r1*k,...(S.legs.toes?{toes:S.legs.toes.map(t=>[t[0],t[1]*k,...t.slice(2)])}:{})};return S},bill:t=>eMix([.66,.1,.04],eMix([.05,.03,.03],[.5,.42,.3],eSm(.92,.97,t)),eSm(.72,.8,t))});}
/* end comter */
