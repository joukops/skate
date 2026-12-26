/* ================= the 21 birds added 2026-12-25 (29 -> 50 species): one-skin birds painted from the side =================
   Same method as blk_OS.js (one skin from the tail to the bill, ribs traced from a side-on photo, postures as morphs), with two additions:
   - the plumage is DRAWN, as vector shapes and single feathers, on a canvas that shows the bird from the side in metres (nbSide), and
     that picture is laid on the skin from both sides; marks that run round the bird (belly, breast front, back) are set by angle after it.
   - the folded wing is its own thin sheet on the skin with a real edge, cut out by the wing's traced outline.
   The specs are data (blk_ND.js), written by tools/lab/nb.py from the key points in tools/lab/nbspecs.py (pixels of the reference photo).
   Units in the data: 1/10000 m, x forward, y up from the belly line (swimmers: from the waterline). */
const NB={},NBS={W:1400,H:1024};
const nbRn=s=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
/* smooth closed or open curve through points (flat list) on a canvas path */
function nbPath(g,P,X,Y,open){const n=P.length/2,at=i=>{const k=open?Math.max(0,Math.min(n-1,i)):(i+n)%n;return[X(P[k*2]),Y(P[k*2+1])]};let a=at(0);g.moveTo(a[0],a[1]);
  for(let i=0;i<(open?n-1:n);i++){const p0=at(i-1),p1=at(i),p2=at(i+1),p3=at(i+2),t=.16;g.bezierCurveTo(p1[0]+(p2[0]-p0[0])*t,p1[1]+(p2[1]-p0[1])*t,p2[0]-(p3[0]-p1[0])*t,p2[1]-(p3[1]-p1[1])*t,p2[0],p2[1])}if(!open)g.closePath()}
const nbLerp=(L,s)=>{const n=L.length/2-1,f=Math.max(0,Math.min(1,s))*n,i=Math.min(n-1,f|0),u=f-i,q=k=>{k=Math.max(0,Math.min(n,k));return[L[k*2],L[k*2+1]]},a=q(i-1),b=q(i),c=q(i+1),d=q(i+2),h=k=>.5*(2*b[k]+(c[k]-a[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*u*u+(3*b[k]-a[k]-3*c[k]+d[k])*u*u*u);return[h(0),h(1)]};
/* one long feather of the folded wing from s0 to s1 along the wing at t across it, half width w (in t): base colour, a pale outer edge, a tip */
function nbQuill(g,at,s0,s1,t0,t1,w,c,k){const N=14,U=[],D=[],M=[];for(let i=0;i<=N;i++){const f=i/N,s=s0+(s1-s0)*f,t=t0+(t1-t0)*f,h=w*(f>.8?Math.sqrt(Math.max(0,1-((f-.8)/.2)**2)):1);U.push(at(s,t-h));D.push(at(s,t+h));M.push(at(s,t))}
  const pth=(a,b)=>{g.beginPath();U.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));for(let i=N;i>=0;i--)g.lineTo(D[i][0],D[i][1]);g.closePath()};
  g.fillStyle=eCss(c.b);pth();g.fill();g.save();pth();g.clip();
  if(c.t){const f=1-(c.tl||.12),i=Math.floor(f*N),p=M[i],q=M[N],L=Math.hypot(q[0]-p[0],q[1]-p[1]),R=Math.hypot(U[2][0]-D[2][0],U[2][1]-D[2][1])*1.2+L;g.fillStyle=eCss(c.t);g.beginPath();const dx=(q[0]-p[0])/(L||1),dy=(q[1]-p[1])/(L||1);g.moveTo(p[0]-dy*R,p[1]+dx*R);g.lineTo(p[0]+dy*R,p[1]-dx*R);g.lineTo(q[0]+dy*R+dx*9,q[1]-dx*R+dy*9);g.lineTo(q[0]-dy*R+dx*9,q[1]+dx*R+dy*9);g.fill()}
  if(c.e){g.strokeStyle=eCss(c.e);g.lineWidth=(c.ew||2.2)*2;g.beginPath();D.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();if(c.ea){g.lineWidth=c.ea*2;g.beginPath();U.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()}}
  if(c.bar){g.strokeStyle=eCss(c.bar[0]);g.lineWidth=c.bar[2]||3;for(let f=.06;f<.96;f+=c.bar[1]){const i=Math.min(N,Math.round(f*N)),a=U[i],b=D[i];g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}}
  g.restore();
  g.strokeStyle='rgba(0,0,0,'+(k??.34)+')';g.lineWidth=1.3;pth();g.stroke()}
/* rows of overlapping feathers over the wing between s0..s1, t0..t1 (drawn from the rear forward): base, [sub: dark band], fringe */
function nbRows(g,at,o,rn){const nr=o.r,nc=o.n,ds=(o.s1-o.s0)/nr,dt=(o.t1-o.t0)/nc,tl=o.tl??0;for(let r=nr-1;r>=-0;r--)for(let q=-1;q<=nc;q++){const s=o.s0+ds*(r+.5)+(rn()-.5)*ds*.18,t=o.t0+dt*(q+.5+(r&1?.5:0))+(rn()-.5)*dt*.12;if(t<o.t0-dt*.2||t>o.t1+dt*.2)continue;
    const a=at(s,t),b=at(Math.min(1,s+.02),t+tl*.02),c=at(s,Math.min(1.05,t+.05)),L=Math.hypot(at(s+ds,t)[0]-a[0],at(s+ds,t)[1]-a[1])*(o.L||2.1),W=Math.hypot(c[0]-a[0],c[1]-a[1])/.05*dt*(o.W||1.25);
    g.save();g.translate(a[0],a[1]);g.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));const v=1+(rn()-.5)*(o.v??.16),C=k=>eCss(k.map(x=>x*v)),el=(cx,rx,ry,col)=>{g.fillStyle=col;g.beginPath();g.ellipse(cx,0,rx,ry,0,0,6.2832);g.fill()};
    el(0,L*.5+1,W*.5+1,'rgba(0,0,0,'+(o.ol??.2)+')');
    if(o.f){el(0,L*.5,W*.5,C(o.f));const fw=o.fw??.12;if(o.sub){el(-L*fw*.6,L*.5*(1-fw),W*.5*(1-fw*.7),C(o.sub));el(-L*(fw+.13),L*.5*(1-fw-.24),W*.5*(1-(o.sw??.16)),C(o.b))}else el(-L*fw*.6,L*.5*(1-fw),W*.5*(1-fw*.8),C(o.b))}else el(0,L*.5,W*.5,C(o.b));
    if(o.sh){g.strokeStyle=C(o.sh);g.lineWidth=1.4;g.beginPath();g.moveTo(-L*.3,0);g.lineTo(L*.4,0);g.stroke()}
    g.restore()}}
/* the folded wing of a songbird, dove or crow, from the group colours in w.c (each {b base, e edge, t tip}); shares of the wing's length in w.l */
function nbWing(g,at,w){const c=w.c,l={mc:.2,gc:.42,te:.72,sc:.46,...(w.l||{})},rn=nbRn(w.sd||5),np=w.np||7;
  const PR=c.pr,SE=c.se||c.pr,TE=c.te||SE,GC=c.gc||SE,MC=c.mc||GC,SC=c.sc;
  for(let k=0;k<np;k++){const u=k/(np-1),tip=1-u*(1-l.te)*.82;nbQuill(g,at,.4,tip,.86-.42*u,.62-.3*u,.085,PR,.3)}   /* primaries: the outermost lowest and longest, the tips stepping back */
  if(w.pc){nbQuill(g,at,.24,.5,.9,.84,.09,w.pc)}
  for(let k=0;k<5;k++)nbQuill(g,at,.3,l.te-.07+.012*k,.93-.085*k,.86-.09*k,.055,SE,.3);
  if(w.sp){const S=w.sp;g.fillStyle=eCss(S[0]);g.beginPath();const P=S[1];for(let i=0;i<P.length;i+=2){const p=at(P[i],P[i+1]);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}g.closePath();g.fill()}
  for(let k=0;k<3;k++)nbQuill(g,at,.26,l.te-.1+.055*k,.5-.14*k,.44-.14*k,.1,TE,.4);
  const ng=w.ng||8;for(let k=0;k<ng;k++){const u=k/(ng-1);nbQuill(g,at,l.mc-.06,l.gc+.05*(1-u)-.02,.18+.78*u,.2+.76*u,.075,GC,.4)}
  nbRows(g,at,{s0:l.mc-.1,s1:l.mc+.05,t0:.14,t1:1.02,r:1,n:7,L:1.5,W:1.2,b:MC.b,f:MC.t||MC.e,fw:MC.t?(MC.tl||.3):.14},rn);
  nbRows(g,at,{s0:-.05,s1:l.mc-.04,t0:.05,t1:1.05,r:4,n:8,b:(c.lc||MC).b,f:(c.lc||MC).e,fw:.12},rn);
  if(SC){nbRows(g,at,{s0:-.06,s1:l.sc,t0:-.3,t1:.2,r:7,n:3,L:2.4,W:1.4,b:SC.b,f:SC.e,sh:SC.sh,fw:SC.fw||.12},rn)}}
/* geese, ducks, herons: broad overlapping feathers with pale tips over the whole closed wing, long scapulars above, dark primaries behind */
function nbWingL(g,at,w){const c=w.c,rn=nbRn(w.sd||5);for(let k=0;k<6;k++)nbQuill(g,at,w.p0||.6,1-k*.045,.62-.09*k,.5-.05*k,.11,c.pr,.3);
  for(const r of w.rows)nbRows(g,at,r,rn)}
/* the bird from the side: canvas NBS.W x NBS.H, S.sd = {x0,y0,k (px per metre)} */
function nbSide(S,sex){const cv=document.createElement('canvas');cv.width=NBS.W;cv.height=NBS.H;const g=cv.getContext('2d',{willReadFrequently:true}),B=S.sd,U=1e-4*B.k,X=x=>(x*1e-4-B.x0)*B.k,Y=y=>NBS.H-(y*1e-4-B.y0)*B.k,rn=nbRn(11);
  const wing=S.wing&&(()=>{const T=S.wing.top,D=S.wing.bot;return(s,t)=>{const a=nbLerp(T,s),b=nbLerp(D,s);return[X(a[0]+(b[0]-a[0])*t),Y(a[1]+(b[1]-a[1])*t)]}})();
  const run=ops=>{for(const o of ops){const k=o[0];g.save();
    if(k==='base'){g.fillStyle=eCss(o[1]);g.fillRect(0,0,NBS.W,NBS.H)}
    else if(k==='p'){if(o[2])g.filter='blur('+(o[2]*U).toFixed(1)+'px)';g.globalAlpha=o[4]??1;g.fillStyle=eCss(o[1]);g.beginPath();nbPath(g,o[3],X,Y);g.fill()}
    else if(k==='l'){if(o[4])g.filter='blur('+(o[4]*U).toFixed(1)+'px)';g.strokeStyle=eCss(o[1]);g.lineWidth=o[2]*U;g.lineCap=g.lineJoin='round';g.beginPath();nbPath(g,o[3],X,Y,true);g.stroke()}
    else if(k==='c'){if(o[5])g.filter='blur('+(o[5]*U).toFixed(1)+'px)';g.fillStyle=eCss(o[1]);g.beginPath();g.arc(X(o[2]),Y(o[3]),o[4]*U,0,6.2832);g.fill()}
    else if(k==='f'){/* feathers over a region: ['f',poly,{L,W (1e-4 m),a (degrees, 180 = tip to the tail),b,f,sub,sp:spots,al,v}] */const q=o[2];g.beginPath();nbPath(g,o[1],X,Y);g.clip();let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<o[1].length;i+=2){const x=X(o[1][i]),y=Y(o[1][i+1]);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
      const L=q.L*U,W=q.W*U,an=-(q.a??180)*Math.PI/180,dx=L*(q.dx||.5),dy=W*(q.dy||.85);let col=0;for(let x=x0-L;x<x1+L;x+=dx,col++)for(let y=y0-W+(col&1?dy*.5:0);y<y1+W;y+=dy){const v=1+(rn()-.5)*(q.v??.2),C=c=>eCss(c.map(z=>z*v)),px=x+(rn()-.5)*dx*.5,py=y+(rn()-.5)*dy*.4;g.save();g.translate(px,py);g.rotate(an+(rn()-.5)*(q.j??.25));g.globalAlpha=q.al??1;
        const el=(cx,rx,ry,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(cx,0,rx,ry,0,0,6.2832);g.fill()};
        if(q.sp==='drop'){if(rn()<(q.p??1)){const z=.75+rn()*.5;g.fillStyle=C(q.b);g.beginPath();g.moveTo(-L*.45*z,0);g.quadraticCurveTo(L*.1*z,-W*.42*z,L*.36*z,-W*.2*z);g.quadraticCurveTo(L*.5*z,0,L*.36*z,W*.2*z);g.quadraticCurveTo(L*.1*z,W*.42*z,-L*.45*z,0);g.fill()}}
        else if(q.sp==='streak'){if(rn()<(q.p??1)){g.fillStyle=C(q.b);g.beginPath();g.ellipse(0,0,L*(.35+rn()*.3),W*.2,0,0,6.2832);g.fill()}}
        else if(q.sp==='vee'){g.strokeStyle=C(q.b);g.lineWidth=q.lw*U;g.beginPath();g.moveTo(-L*.25,-W*.45);g.quadraticCurveTo(L*.45,0,-L*.25,W*.45);g.stroke()}
        else{if(q.f){el(0,L*.5,W*.5,C(q.f));const fw=q.fw??.14;if(q.sub){el(-L*fw*.6,L*.5*(1-fw),W*.5*(1-fw*.7),C(q.sub));el(-L*(fw+.12),L*.5*(1-fw-.22),W*.5*(1-(q.sw??.16)),C(q.b))}else el(-L*fw*.6,L*.5*(1-fw),W*.5*(1-fw),C(q.b))}else el(0,L*.5,W*.5,C(q.b))}
        g.restore()}}
    else if(k==='wing'){(o[1].kind==='L'?nbWingL:nbWing)(g,wing,o[1])}
    else if(k==='bill'){/* ['bill',upper,lower,tip|0,share of the bill that is tip,gape line] */const b=S.bl,q=o;const pt=[...b.top,b.top[0]+9000,b.top[1]+(b.tip[1]-b.top[1])*1.2+900,b.top[0]+9000,b.tip[1]-(b.tip[0]-b.low[0])*.12,b.tip[0],b.tip[1]-(b.tip[0]-b.low[0])*.12,b.low[0]+(b.tip[0]-b.low[0])*.3,b.low[1]-(b.tip[0]-b.low[0])*(b.lo??.07),...b.low,...b.gape],L=c=>{g.beginPath();for(let i=0;i<pt.length;i+=2)i?g.lineTo(X(pt[i]),Y(pt[i+1])):g.moveTo(X(pt[i]),Y(pt[i+1]));g.closePath()};
      L();g.fillStyle=eCss(q[1]);g.fill();L();g.clip();const ex=b.tip[0]+3000,ey=b.tip[1]+(b.tip[1]-b.gape[1])/(b.tip[0]-b.gape[0])*3000;
      g.fillStyle=eCss(q[2]||q[1]);g.beginPath();g.moveTo(X(b.gape[0]-900),Y(b.gape[1]));g.lineTo(X(b.gape[0]),Y(b.gape[1]));g.lineTo(X(b.tip[0]),Y(b.tip[1]));g.lineTo(X(ex),Y(ey));g.lineTo(X(ex),Y(b.low[1]-3000));g.lineTo(X(b.low[0]-1500),Y(b.low[1]-3000));g.fill();
      if(q[3]){const f=q[4]||.25,L2=b.tip[0]-b.gape[0],x=b.tip[0]-L2*f,gr=g.createLinearGradient(X(x-L2*.08),0,X(x+L2*.08),0),c=eCss(q[3]);gr.addColorStop(0,c.replace('rgb','rgba').replace(')',',0)'));gr.addColorStop(1,c);g.fillStyle=gr;g.fillRect(X(x-L2*.08),0,4000,NBS.H)}
      g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=Math.max(1,(b.tip[0]-b.gape[0])*.018*U);g.beginPath();g.moveTo(X(b.gape[0]),Y(b.gape[1]));g.lineTo(X(b.tip[0]),Y(b.tip[1]));g.stroke()}
    else if(k==='fluff'){/* the soft grain of small body feathers: short light and dark strokes lying back along the bird */const n=o[1]||4200;g.lineCap='round';for(let i=0;i<1500;i++){const x=rn()*NBS.W,y=rn()*NBS.H,L=22+rn()*26;g.save();g.translate(x,y);g.rotate(-.25-rn()*.4);g.fillStyle=rn()<.5?'rgba(0,0,0,'+.035*(o[4]??1)+')':'rgba(255,255,255,.03)';g.beginPath();g.ellipse(0,0,L,L*.42,0,0,6.2832);g.fill();g.strokeStyle='rgba(0,0,0,.05)';g.lineWidth=1;g.beginPath();g.ellipse(0,0,L,L*.42,0,1.9,4.4);g.stroke();g.restore()}for(let i=0;i<n;i++){const x=rn()*NBS.W,y=rn()*NBS.H,L=(o[2]?o[2]*U:20)*(.6+rn()*.8),d=rn()<.5;g.strokeStyle=d?'rgba(0,0,0,.05)':'rgba(255,255,255,.045)';g.lineWidth=(o[3]?o[3]*U:1.7);g.beginPath();g.moveTo(x,y);g.lineTo(x-L,y+L*(.12+rn()*.25));g.stroke()}}
    g.restore()}};
  run(S.side.pre||[]);const D=S.side[sex]||S.side.M;run(D);return{cv,g,X,Y,U}}
/* the thickness of the neutral bird seen from the side: half width z over (x,y), for the wing sheet */
function nbZ(S,S0,NS){const M=2*NS,P=S0.pos,n=S0.n,nb=S0.iN;return(x,y)=>{let best=0,bd=1e9;for(let i=0;i<n-1;i++){if(S0.Q.own[i]>nb+1)break;for(let j=0;j<NS;j++){const a=(i*M+j)*3,b=a+M*3,c=a+3,d=b+3;/* the cell (i,j): inverse of its bilinear map, by two triangles */
      const T=[[a,b,c],[b,d,c]];for(const t of T){const x0=P[t[0]],y0=P[t[0]+1],x1=P[t[1]]-x0,y1=P[t[1]+1]-y0,x2=P[t[2]]-x0,y2=P[t[2]+1]-y0,D=x1*y2-x2*y1;if(Math.abs(D)<1e-12)continue;const u=((x-x0)*y2-x2*(y-y0))/D,v=(x1*(y-y0)-(x-x0)*y1)/D;if(u>-.02&&v>-.02&&u+v<1.04){const z=P[t[0]+2]+(P[t[1]+2]-P[t[0]+2])*u+(P[t[2]+2]-P[t[0]+2])*v;if(z>best){best=z;bd=0}}}
      if(bd>0){const dd=(P[a]-x)**2+(P[a+1]-y)**2;if(dd<bd){bd=dd;best=P[a+2]*.85}}}}return best}}
/* the wing sheet: a grid between the wing's upper and lower outline, lying on the skin, thickest along its lower edge, its rim turned down onto the body */
function nbAddons(S,A,sex){/* loose feathers standing off the skin (a drake's curl, a crest): S.rib = [{p: side-view line, w: half width m, z: offset, c: colour, hd: on the head, v: stands on edge (a crest), sp: spreads outwards by this much, s: sex}] */
  (S.rib||[]).forEach((r,i)=>{if(r.s&&r.s!==sex)return;const n=12,bx=880+(i%4)*32,by=600+(i>>2)*32;A.onHead=r.hd?1:0;A.sheet(n,1,(f,v)=>{const q=nbLerp(r.p,f),w=r.w*(1-Math.pow(f,r.v?1.4:3)*.9);return r.v?[q[0]*1e-4,q[1]*1e-4+(v*2-1)*w,(r.z||0)+(r.sp||0)*f,.5,.5]:[q[0]*1e-4,q[1]*1e-4,(r.z||0)+(v*2-1)*w,.5,.5]},[bx,by,28,28]);A.onHead=0});
  const w=S.wing;if(!w)return;const z=nbZ(S,A.S0,S.NS),B=S.wb,th=w.th||.012*S.len,NI=22,NJ=8;
  A.sheet(NI,NJ,(f,v)=>{const s=f,a=nbLerp(w.top,s),b=nbLerp(w.bot,s),x=(a[0]+(b[0]-a[0])*v)*1e-4,y=(a[1]+(b[1]-a[1])*v)*1e-4,rim=Math.min(1,(1-v)*7)*Math.min(1,f*5),up=.12+.88*eSm(0,.55,v);
    return[x,y,z(x,y)+(rim>0?1:0)*.0004+th*rim*up*(.55+.45*Math.sin(Math.PI*Math.min(1,f*1.15)))-(v>=1||f<=0?.0012:0),(x-B[0])/(B[2]),(B[1]+B[3]-y)/B[3]]},[0,520,860,500])}
/* the atlas: the side picture laid on the skin, the angle marks, the wing's block cut from the same picture */
function nbTex(S,sex){if(S.c.tex[sex])return S.c.tex[sex];const G=skGeo(S,sex),r=S.res||1,W=1024*r,H=1024*r,h=512*r,NS=G.NS,M=G.M,P=G.S0.pos,n=G.n,sd=nbSide(S,sex),I=sd.g.getImageData(0,0,NBS.W,NBS.H).data;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');g.fillStyle='#777';g.fillRect(0,0,W,H);const im=g.createImageData(W,h),D=im.data,ang=(S.side.ang||[]).concat((S.side.angs||{})[sex]||[]),B=S.sd,lin=v=>{v=Math.min(1,Math.max(0,v));return 255*(v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055)},AC=ang.map(a=>a[0].map(lin));let ic=0;
  for(let px=0;px<W;px++){const u=(px+.5)/W;while(ic<n-2&&G.U[ic+1]<u)ic++;const fu=Math.min(1,Math.max(0,(u-G.U[ic])/(G.U[ic+1]-G.U[ic])));
    for(let py=0;py<h;py++){const fj=Math.min(NS,Math.max(0,(py/r-2)/508*NS)),j=Math.min(NS-1,Math.floor(fj)),fv=fj-j,a0=(ic*M+j)*3,b0=a0+M*3,w00=(1-fu)*(1-fv),w01=(1-fu)*fv,w10=fu*(1-fv),w11=fu*fv;
      const x=P[a0]*w00+P[a0+3]*w01+P[b0]*w10+P[b0+3]*w11,y=P[a0+1]*w00+P[a0+4]*w01+P[b0+1]*w10+P[b0+4]*w11,fx=Math.max(0,Math.min(NBS.W-2,(x-B.x0)*B.k)),fy=Math.max(0,Math.min(NBS.H-2,NBS.H-(y-B.y0)*B.k)),ix=fx|0,iy=fy|0,ax=fx-ix,ay=fy-iy,q=(iy*NBS.W+ix)*4,q2=q+NBS.W*4,k=(py*W+px)*4;
      for(let c=0;c<3;c++)D[k+c]=(I[q+c]*(1-ax)+I[q+4+c]*ax)*(1-ay)+(I[q2+c]*(1-ax)+I[q2+4+c]*ax)*ay;D[k+3]=255;
      const a=Math.PI*fj/NS;for(let m=0;m<ang.length;m++){const o=ang[m],xx=x*1e4,f=eSm(o[1]-o[5],o[1]+o[5],xx)*eSm(o[2]+o[5],o[2]-o[5],xx)*(o[3]>0?eSm(o[3]-.12,o[3]+.12,a):1)*eSm(o[4]+.12,o[4]-.12,a)*(o[6]??1);if(f>0)for(let c=0;c<3;c++)D[k+c]+=(AC[m][c]-D[k+c])*f}}}
  g.putImageData(im,0,0);
  if(S.side.round){/* spots and streaks laid on the skin itself, sized in metres, so they stay round on the breast front and belly: [{x0,x1,a0,a1,L,W,b,sp,p,s:sex}] */const rn=nbRn(23),PP=(i,j)=>{const q=(Math.min(n-1,i)*M+Math.min(NS,j))*3;return[P[q],P[q+1],P[q+2]]},ds=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
    for(const o of S.side.round){if(o.s&&o.s!==sex)continue;let row=0,last=-1e9;for(let i=1;i<n-1;i++){const x=PP(i,NS>>1)[0]*1e4,xp=G.U[i]*W;if(G.S0.Q.own[i]>G.S0.iH-.5&&!o.hd)break;if(PP(i,NS)[0]*1e4<o.x0||PP(i,Math.round(NS*.7))[0]*1e4>o.x1)continue;const mj=Math.round(NS*.75),mx=Math.max(1e-6,ds(PP(i,mj),PP(i+1,mj))/((G.U[i+1]-G.U[i])*W)),st=o.L*1e-4*(o.dx||1.1)/mx;if(xp-last<st)continue;last=xp;row++;
        for(let fj=NS*o.a0/Math.PI+(row&1?.4:0);fj<NS*o.a1/Math.PI;){const j=Math.min(NS-1,fj|0),my=Math.max(1e-6,ds(PP(i,j),PP(i,j+1))/(508*r/NS)),Wm=o.W*1e-4,dy=Wm*(o.dy||1.5)/my;if(rn()<(o.p??.85)){const z=.7+rn()*.6,L=o.L*1e-4/mx*z,w=Wm/my*z,yy=(2+508*fj/NS)*r+(rn()-.5)*dy*.4,xx=xp+(rn()-.5)*st*.5;g.fillStyle=eCss(o.b);g.globalAlpha=o.al??.9;g.beginPath();
            if(o.sp==='drop'){g.moveTo(xx+L*.5,yy);g.quadraticCurveTo(xx-L*.1,yy-w*.6,xx-L*.4,yy-w*.3);g.quadraticCurveTo(xx-L*.55,yy,xx-L*.4,yy+w*.3);g.quadraticCurveTo(xx-L*.1,yy+w*.6,xx+L*.5,yy)}else g.ellipse(xx,yy,L*.5,w*.5,0,0,6.2832);g.fill();g.globalAlpha=1}
          fj+=dy/(508*r/NS)}}}}
  if(S.wing){const b=S.wb;g.drawImage(sd.cv,(b[0]-B.x0)*B.k,NBS.H-(b[1]+b[3]-B.y0)*B.k,b[2]*B.k,b[3]*B.k,0*r,520*r,860*r,500*r)}
  {const e=S.eye[sex]||S.eye.M;g.save();g.scale(r,r);g.fillStyle=e[3]||'#0b0705';g.fillRect(878,518,44,44);g.fillStyle='#050404';g.beginPath();g.arc(900,540,16*(e[4]??1),0,6.2832);g.fill();g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.arc(896,535,1.6,0,6.2832);g.fill();g.restore()}
  (S.rib||[]).forEach((q,i)=>{g.fillStyle=eCss(q.c);g.fillRect((880+(i%4)*32)*r,(600+(i>>2)*32)*r,30*r,30*r)});
  /* roughness: feathers matt, the eye glossy, the bill with a soft sheen (a quarter-size map) */
  const cr=document.createElement('canvas');cr.width=cr.height=256;const gr=cr.getContext('2d');gr.fillStyle='rgb(0,210,0)';gr.fillRect(0,0,256,256);gr.fillStyle='rgb(0,130,0)';{let u0=1;const bx=S.bl.top[0]*1e-4;for(let i=G.n-1;i>0;i--){if(G.S0.pos[(i*M)*3]<bx){u0=G.U[i];break}}gr.fillRect(u0*256,0,256,128)}gr.fillStyle='rgb(0,34,0)';gr.fillRect(218,128,14,14);
  const mk=(c,srgb)=>{const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t};
  return S.c.tex[sex]={map:mk(cv,true),rough:mk(cr,false)}}
/* a spec from the data: poses from the neutral one, scaled by the bird's length */
function nbSpec(key){const S=NB[key];if(!S||S.ok)return S;S.ok=true;const N=S.neutral,L=S.L,P=(dx,dy,dp,x)=>({hx:N.hx+dx*L,hy:N.hy+dy*L,ph:N.ph+dp,...x}),u=S.pu||1,v=S.pr||u;   /* pr: how far the head sinks at rest (a photo of an already hunched bird has little left to give) */
  S.pose={neutral:N,alert:P(.0,.05*u,.05,{puff:-.25}),fast:P(.05*u,-.03*u,-.04,S.swim?{flat:.8}:{}),relax:P(-.03*v,-.05*v,-.06*v,{puff:.6*v}),sleep1:P(-.03*v,-.05*v,-.1,{puff:.7*v,yaw:1.5}),sleep2:P(-.05*v,-.07*v,-.25*v,{puff:v,yaw:2.85}),...(S.poses||{})};
  S.extra={down:P(.07*u,-.12*u,-.75),up:P(-.02,.03,.4),...(S.extras||{})};
  if(!S.seg)S.seg=[.05*L,.032*L,Math.max(.0012,.012*L),.018*L];S.nb=true;S.side=S.side||{};S.addons=(A,sex)=>nbAddons(S,A,sex);S.paint={M:null};S.draw={};return S}
/* drawn plumage on an older one-skin bird (blk_OS.js): its ribs, postures and legs stay; the paint and the folded wing are replaced.
   Data: nbspecs.O through tools/lab/nb.py */
function nbOver(S,d){const q={...d};Object.assign(S,q);S.nb=true;S.pre=null;S.TW=S.TH=1024;S.addons=(A,sex)=>nbAddons(S,A,sex);S.c=undefined;return S}
const NBO=(k,d)=>{if(typeof SKB!=='undefined'&&SKB[k]&&!self.__OLDPAINT)nbOver(SKB[k],d)};
/* an older land bird traced again (nbspecs.R): the new spec takes the old one's place in SKB and keeps what the game asks of it: its legs
   (land.old), the flight posture, and W = the winter dress or second form */
const NBR=(k,d)=>{const o=typeof SKB!=='undefined'&&SKB[k];if(!o||self.__OLDPAINT)return;NB[k]=d;const S=nbSpec(k),N=S.neutral,L=S.L;delete NB[k];if(S.legs){S.land={...o.land,sink:S.sink??.012,hip:[S.legs.hx,S.legs.hy],gy:S.legs.gy};S.extra.fly={hx:N.hx+.1*L,hy:N.hy-.12*L,ph:N.ph-.09,puff:.3};S.legs=null}SKB[k]=S};
/* legs: the old builder's jointed legs, scaled and tinted, on their own */
function nbLegs(o){const R=BSPEC.robin({raw:true}),k=o.tars/.026,q=R.legs,K=a=>a.map(r=>r.map(v=>v*k)),t=o.toe/.016;R.body=K(R.body);R.head=K(R.head);R.neck=R.neck.map(v=>v*k);const g0=R.bill.gape;R.bill={...R.bill,x0:R.bill.x0*k,len:R.bill.len*k,rictus:R.bill.rictus*k,gape:x=>g0(x)*k};R.eye={...R.eye,x:R.eye.x*k,y:R.eye.y*k,r:R.eye.r*k};R.wing={...R.wing,top:K(R.wing.top),bot:K(R.wing.bot)};R.tail={...R.tail,at:R.tail.at.map(v=>v*k)};R.under={...R.under,s:R.under.s.map(v=>v*k),p:R.under.p.map(v=>v*k)};
  R.k=.3*k;R.lo=.75;R.hlo=.2;R.noWings=true;R.jointed=true;R.legs={...q,x:0,z:o.z,tars:o.tars,tib:o.tib||o.tars*.35,r0:o.r,r1:o.r*1.15,col:o.col,tr:o.r*.72,claw:(o.claw||.2)*o.toe,clawCol:o.clawCol||[.05,.04,.035],toes:o.toes||[[.42,o.toe*.8],[0,o.toe],[.42,o.toe*.76],[0,o.toe*(o.hind??.7)]],web:o.web,thigh:o.thigh?{r0:o.r*3.4,r1:o.r*1.5,h:o.thH||o.tars*.45,col:o.thigh}:undefined};
  const L=globalThis.__LINT;globalThis.__LINT=0;const m=legRig(birdModel(R));globalThis.__LINT=L;return m}
/* the finished bird, with the city birds' interface: g, skin, legs, rig, bodyG (the skin's group), headG (a handle that turns the head through
   the postures), jaw and tailG (empty handles). Swimming birds (S.swim) have no legs; y 0 is their waterline. */
function nbMake(key,o){const S=nbSpec(key);o=typeof o==='object'?o:{sex:S.side.F&&(o%3===2)?'F':'M'};const sex=o.sex||(S.side.F&&Math.random()<.5?'F':'M'),m=skModel(S,sex),g=new THREE.Group(),N=S.pose.neutral,hg=new THREE.Group(),hx=N.hx*m.k,k=m.k;
  if(S.swim){if(self.__NBPOSE)m.pose(self.__NBPOSE);{const o=new THREE.Group();o.add(m.g);m.skin=m.bodyG=m.g;m.g=o;o.userData.eider=m}m.headG=new THREE.Group();m.wl=0;m.spec={k,pitchUp:0};m.jaw=new THREE.Group();m.jaw.userData.mouth=m.jaw;m.tailG=new THREE.Group();m.key=key;return m}
  if(self.__NBPOSE){m.pose(self.__NBPOSE);m.mesh.scale.setScalar(1);m.k=1}const f=S.legs,lg=nbLegs(f);for(const l of lg.legs){l.position.x=0;l.scale.setScalar(k);g.add(l)}
  /* the body turns about the hip, a little above the belly line */const hipY=.06*S.len*k,piv=new THREE.Group();piv.position.set(0,f.gy*k+hipY,0);m.g.position.set(-f.hx*k,-hipY,0);piv.add(m.g);g.add(piv);m.skin=m.g;m.g=g;m.legs=lg.legs;m.rig=lg.rig;hg.position.set(hx,N.hy*k,0);m.skin.add(hg);m.headG=hg;m.bodyG=piv;m.tailG=new THREE.Group();m.jaw=new THREE.Group();m.jaw.userData.mouth=m.jaw;m.spec={k,pitchUp:0};m.key=key;g.userData.eider=m;
  const E={yw:0,re:Math.random()*.6,al:0,t:performance.now(),sl:0};m.life=E;
  if(!self.__LINT)m.mesh.onBeforeRender=()=>{const now=performance.now(),dt=Math.min(.1,(now-E.t)/1000);if(dt<.004)return;E.t=now;const q=Math.min(1,dt*9),z=hg.rotation.z;E.yw+=(Math.max(-1.2,Math.min(1.2,hg.rotation.y))-E.yw)*q;
    m.pose({yaw:E.yw,relax:E.re*(1-E.al),alert:E.al,sleep:E.sl,down:Math.max(0,Math.min(1,-z*1.2)),up:Math.max(0,Math.min(1,z*1.6)),fast:Math.max(0,Math.min(1,(hg.position.x-hx)/(.05*S.len*k)))})};
  return m}
/* ---------------- the new birds in the world ----------------
   Not all at once: a rolling cast. Up to NBB.max birds of these species are about at a time, in the groups they really go in, picked by
   what is around you (water, shore, lawn, trees, streets) and the month (migrants are away in winter); a group that you have left behind,
   or that has been about for some minutes out of your sight, makes room for another species. So the cost is that of a dozen birds, and a
   walk through different places shows them all. They live in CROWS.list with the other city birds (calls, looking about, walking, shyness,
   binoculars and quiz come from there); c.off = not in the cast now.
   w: weights by habitat (ambProbe): water, shore, park, woods, city. mo: months present (0 = January), n: group size, at: how it is placed,
   gait: CGAIT entry (walk {v,f,burst,pause,peck} or hop), sit: share of the time in a tree, fl: a land bird that also swims, graze: share of the time with the head down in the
   grass (geese graze without a break while they creep along, a few steps at a time, and one or other looks up now and then: from video). */
const NBL={
  mallar:{w:{water:1,shore:.6},n:[2,3],at:'swim',shy:4,voice:[.24,.09,0],sp:'duck',v:.32,up:.35},
  teal:{w:{shore:.6,water:.3},mo:[3,10],n:[2,3],at:'swim',shy:9,voice:[.16,.06,0],sp:'duck',v:.28,up:.4,near:1},
  coot:{w:{water:.8,shore:.5},mo:[3,10],n:[1,3],at:'swim',shy:6,voice:[.2,.08,0],sp:'duck',v:.3,dive:.5},
  rebmer:{w:{water:.8},mo:[3,10],n:[2,3],at:'swim',shy:12,voice:[.25,.08,0],sp:'goo',v:.42,dive:.6},
  bargoo:{w:{shore:.9,park:.6,water:.2},mo:[3,9],n:[3,6],at:'lawn',fl:.2,graze:.9,shy:3,voice:[.3,.3,0],gait:{v:.12,f:.8,burst:[.8,4],pause:[2,11],peck:0,smax:1.6}},
  cangoo:{w:{shore:.7,park:.35,water:.3},mo:[3,10],n:[2,4],at:'lawn',fl:.4,graze:.75,shy:3,voice:[.45,.45,0],gait:{v:.15,f:.7,burst:[1,5],pause:[2,11],peck:0,smax:1.6}},
  gragoo:{w:{shore:.7,park:.3,water:.3},mo:[2,9],n:[2,4],at:'lawn',fl:.4,graze:.75,shy:4.5,voice:[.4,.35,0],gait:{v:.15,f:.7,burst:[1,5],pause:[2,11],peck:0,smax:1.6}},
  greher:{w:{shore:.55},mo:[2,10],n:[1,1],at:'edge',shy:14,voice:[.3,.7,0],gait:{v:.13,f:.36,burst:[2,7],pause:[9,45],peck:.12,smax:1.3}},
  whiwag:{w:{shore:.8,city:.6,park:.4},mo:[3,8],n:[1,2],at:'open',shy:3,voice:[.04,.03,0],bob:1,gait:{v:.42,f:4.4,burst:[.5,2.2],pause:[.5,2.6],peck:.55,smax:2.2}},
  woopig:{w:{park:.8,woods:.4,city:.3},mo:[2,9],n:[1,2],at:'lawn',sit:.3,shy:5,voice:[.12,.08,0],gait:{v:.2,f:2,burst:[2,7],pause:[.5,3],peck:.75,smax:1.9,bob:1}},
  starli:{w:{park:.9,shore:.3},mo:[2,9],n:[2,5],at:'lawn',shy:3.5,voice:[.05,.04,0],gait:{v:.3,f:2.7,burst:[1,4],pause:[.4,1.8],peck:.9,smax:2}},
  fieldf:{w:{park:1,woods:.4},mo:[3,10],n:[2,4],at:'lawn',sit:.15,shy:4,voice:[.06,.05,0],gait:{hop:[.15,.12,.04,.025],n:[2,6],pause:[1.2,6],peck:.45}},
  redwin:{w:{park:.5,woods:.8},mo:[3,9],n:[1,2],at:'lawn',sit:.4,shy:4,voice:[.05,.04,0],gait:{hop:[.12,.11,.04,.022],n:[2,6],pause:[1.2,6],peck:.45}},
  blutit:{w:{park:.8,woods:.7,city:.2},n:[1,2],at:'tree',sit:.85,shy:2.5,voice:[.03,.02,0],gait:{hop:[.06,.13,.1,.022],n:[1,4],pause:[.4,2.5],peck:.6}},
  chaffi:{w:{park:.9,woods:.9},mo:[3,9],n:[1,2],at:'tree',sit:.5,shy:3,voice:[.035,.025,0],gait:{hop:[.05,.09,.07,.012],n:[3,9],pause:[.5,3],peck:.75}},
  grefin:{w:{park:.7,city:.3},n:[1,2],at:'tree',sit:.65,shy:3,voice:[.035,.025,0],gait:{hop:[.07,.13,.09,.02],n:[1,5],pause:[.6,4],peck:.7}},
  goldfi:{w:{park:.6,city:.2,shore:.2},n:[2,3],at:'tree',sit:.5,shy:3,voice:[.03,.02,0],gait:{hop:[.06,.13,.09,.02],n:[1,4],pause:[.8,4],peck:.8}},
  bullfi:{w:{park:.3,woods:.7},n:[1,2],at:'tree',sit:.8,shy:3.5,voice:[.035,.02,0],gait:{hop:[.07,.14,.1,.022],n:[1,4],pause:[1,5],peck:.6}},
  piefly:{w:{park:.5,woods:.8},mo:[4,7],n:[1,1],at:'tree',sit:.95,shy:3,voice:[.03,.02,0],gait:{hop:[.07,.14,.1,.022],n:[1,3],pause:[2,7],peck:.2}},
  grswoo:{w:{park:.4,woods:1},n:[1,1],at:'trunk',shy:3.5,voice:[.07,.05,0]},
  jay:{w:{woods:.7,park:.4},n:[1,2],at:'lawn',sit:.45,shy:5,voice:[.09,.06,0],gait:{hop:[.26,.2,.1,.06],n:[1,4],pause:[1,5],peck:.5}}};
const NBB={t:4,grp:[],max:0,seen:{}};if(typeof CROWS!=='undefined')CROWS.nb=NBB;
if(typeof BTYPES!=='undefined')for(const k in NBL){const L=NBL[k];BTYPES[k]={nb:true,want:[0,0,0],make:()=>nbMake(k,{}),place:c=>nbPlace(c),voice:L.voice,shy:L.shy};if(L.gait)CGAIT[k]=L.gait}
const nbR=r=>r[0]+Math.random()*(r[1]-r[0]);
function nbPlace(c){const L=NBL[c.type],g=c.lead&&!c.lead.off&&c.lead!==c?c.lead:null;c.perch=null;c.trunk=null;c.float=false;c.hop=null;c.st='swim';c.lodS=c.lodL=c.lodH=undefined;c.gk=null;if(c.branch)c.branch.visible=false;for(const l of c.m.legs)l.visible=true;
  const done=(x,z)=>{c.x=x;c.z=z;c.yaw=Math.random()*6.28;c.m.g.visible=true;c.callT=3+Math.random()*20;return true},flat=(x,z,e,t)=>{const y0=Pl.y+3;return Math.abs(G(x+e,z,y0)-G(x-e,z,y0))<t&&Math.abs(G(x,z+e,y0)-G(x,z-e,y0))<t},
    pick=(r0,r1)=>{if(g&&(!g.perch||L.at==='swim')&&Math.random()<.9){const a=Math.random()*6.28,r=(L.gr||1)*(.7+Math.random()*2.6)*(L.fl?1.5:1);return[g.x+Math.cos(a)*r,g.z+Math.sin(a)*r]}const a=Math.random()*6.28,d=r0+Math.random()*(r1-r0);return[Pl.x+Math.cos(a)*d,Pl.z+Math.sin(a)*d]},
    dep=(x,z)=>window.SHT&&window.SHT.D?window.SHT.D[Math.floor(RZ(z))*RW+Math.floor(RX(x))]:10,veg=(x,z)=>typeof VEG!=='undefined'&&VEG?VEG[Math.floor(RZ(z))*RW+Math.floor(RX(x))]:1,wet=(x,z,r)=>{for(let q=0;q<8;q++)if(isWater(x+Math.cos(q*.785)*r,z+Math.sin(q*.785)*r))return true;return false};
  if(L.at==='swim'||L.fl&&(g?g.float:Math.random()<L.fl)){for(let n=0;n<50;n++){const[x,z]=pick(14,85);if(!isWater(x,z)||onIsland(x,z))continue;const D=dep(x,z);if(D<2.5||D>(L.near?14:50))continue;c.float=true;return done(x,z)}if(L.at==='swim'){c.m.g.visible=false;return false}}
  if(L.at==='trunk'){const C=[];for(const t of RD){const d=Math.hypot(t[0]-Pl.x,t[1]-Pl.z);if(d>9&&d<60)C.push(t);if(C.length>60)break}
    for(let n=0;n<8&&C.length&&TSP.length;n++){const t=C[(Math.random()*C.length)|0],X=treeXf(t),sp=X.sp,S=sp.S;if(!S||!S.trunk||!sp.trc)continue;const yl=sp.h*(.2+Math.random()*.25),c0=sp.trc(yl),P=new THREE.Vector3(c0[0],yl,c0[1]).applyMatrix4(X.M),q=yl/S.trunk.h,sc=new THREE.Vector3().setFromMatrixScale(X.M),r=(S.trunk.r0+(S.trunk.r1-S.trunk.r0)*Math.min(1,q))*(sc.x+sc.z)/2,a=Math.atan2(Pl.z-P.z,Pl.x-P.x)+(Math.random()-.5)*2;
      c.trunk={x:P.x,z:P.z,r,a,y:P.y,y0:P.y-1.2,y1:P.y+1.8};c.perch=[P.x+Math.cos(a)*r,P.y,P.z+Math.sin(a)*r,0];c.perch.cling=1.5;done(c.perch[0],c.perch[2]);c.yaw=Math.PI-a;return true}
    c.m.g.visible=false;return false}
  if(L.sit&&Math.random()<L.sit&&treePerch(c,L.at==='tree'?.22:.4,.3,.65))return true;
  for(let n=0;n<60;n++){const[x,z]=pick(L.at==='edge'?18:10,L.fl||L.at==='edge'?80:60);if(isWater(x,z)||blocked(x,z)||nearTram&&nearTram(x,z,2.2))continue;const s=surf(x,z);if(s===1||s===2)continue;const v=veg(x,z);
    if(L.at==='edge'){if(s!==0&&s!==4||!wet(x,z,2.2))continue}else if(L.at==='open'){if(s===0&&v>0&&!wet(x,z,8)&&Math.random()<.7)continue}else if(s!==0||!v)continue;
    if(!flat(x,z,.12,L.at==='edge'?.12:.07))continue;return done(x,z)}
  c.m.g.visible=false;return false}
/* the cast: called every frame from crowsUpdate */
function nbCast(dt){if((NBB.t-=dt)>0)return;NBB.t=1.2;const now=performance.now()/1000,q=quality==='ultra'?14:quality==='fast'?5:9;NBB.max=q;let p;try{p=NBB.p=ambProbe()}catch(e){NBB.err=''+e;return}if(!p||p.fw===undefined)return;const mo=MONTH();
  let n=0;for(let i=NBB.grp.length-1;i>=0;i--){const g=NBB.grp[i],L=g.b.filter(c=>!c.off);if(!L.length){NBB.grp.splice(i,1);continue}
    /* a group makes room when it has had its time and nobody is looking: far off, or behind you */
    if(now>g.end){const c=L[0],dx=c.x-Pl.x,dz=c.z-Pl.z,d=Math.hypot(dx,dz)||1,f=camera.getWorldDirection(new THREE.Vector3()),seen=(dx*f.x+dz*f.z)/d>.2;if(d>(seen?BINO.on?1e9:55:18)){for(const b of L){b.off=true;b.m.g.visible=false;if(b.branch)b.branch.visible=false}NBB.grp.splice(i,1);continue}}n+=L.length}
  if(n>=q)return;
  const H={water:clamp(p.fw*1.6,0,1),shore:p.dW<45?1-p.dW/45:0,park:clamp((p.fv-p.ff)*2,0,1),woods:clamp(p.ff*2.5,0,1),city:clamp(p.fb*1.5+p.fp*.8,0,1)},on=new Set(NBB.grp.map(g=>g.k)),C=[];let tot=0;
  for(const k in NBL){if(!NB[k]||on.has(k))continue;const L=NBL[k];if(L.mo&&(mo<L.mo[0]||mo>L.mo[1]))continue;let w=0;for(const h in L.w)w+=L.w[h]*H[h];w/=1+2*(NBB.seen[k]||0);if(NBB.miss&&NBB.miss[k]>now)w=0;if(w>.02){C.push([k,w]);tot+=w}}
  if(!C.length)return;let r=Math.random()*tot,i=0;while(i<C.length-1&&(r-=C[i][1])>0)i++;const k=C[i][0],L=NBL[k],want=Math.min(q-n,Math.round(nbR(L.n))),grp={k,b:[],end:now+110+Math.random()*160},pool=CROWS.list.filter(c=>c.type===k&&c.off);
  /* one bird of the group a tick (building a new one takes a moment); the rest join it on the next ones */
  const add=()=>{const c=pool.pop()||(()=>{const m=nbMake(k,{sex:NB[k].side.F&&(grp.b.length%2)?'F':'M'});m.g.userData.noGround=true;scene.add(m.g);const c={m,type:k,nb:true};if(NB[k].legs)c.wl=(NB[k].legs.gy+.02*NB[k].L*3.4)*m.k;else c.wl=0;CROWS.list.push(c);return c})();c.lead=grp.b[0]||null;c.off=false;c.wk=null;if(nbPlace(c)){grp.b.push(c);return true}c.off=true;c.m.g.visible=false;return false};
  if(!add()){(NBB.miss=NBB.miss||{})[k]=now+25;return}NBB.seen[k]=(NBB.seen[k]||0)+1;NBB.grp.push(grp);let left=want-1;const more=()=>{if(left-->0&&!grp.b[0].off){add();setTimeout(more,500)}};setTimeout(more,500)}
/* what these birds do beyond the city birds' looking, walking and calling. Before drawing: water life, returns {pitch,dy,hide} */
function nbSwim(c,dt,d){const L=NBL[c.type],o={pitch:0,dy:0,hide:false},thr=d<(L.shy||5)&&Math.abs(Pl.v||0)>.3;c.stT=(c.stT===undefined?4+Math.random()*20:c.stT)-dt;
  if(thr&&c.st!=='under'&&c.st!=='dive'){c.swm=c.swm||{v:0,tv:0,ty:c.yaw,tt:0};c.swm.ty=Math.atan2(-(c.z-Pl.z),c.x-Pl.x);c.swm.tv=.6;c.swm.tt=1.5;c.swm.md='swim';if(L.dive&&d<L.shy*.5){c.st='dive';c.stT=.6}else if(c.st!=='swim'){c.st='swim';c.stT=5}}
  if(c.st==='swim'||!c.st){c.st='swim';if(c.stT<=0){const r=Math.random();if(L.up&&r<L.up){c.st='upend';c.stT=2.5+Math.random()*5}else if(L.dive&&r<L.dive){c.st='dive';c.stT=.6}else if(r>.72){c.st='rest';c.stT=20+Math.random()*50}else c.stT=6+Math.random()*20}}
  else if(c.st==='upend'){/* dabbling ducks tip up: tail to the sky, feet paddling to stay down, rocking a little */c.uk=(c.uk||0)+((c.stT>.5?1:0)-(c.uk||0))*Math.min(1,dt*5);o.pitch=-1.35*c.uk+.07*Math.sin(performance.now()*.006)*c.uk;o.dy=-.05*c.uk;if(c.stT<=0){c.st='swim';c.uk=0;c.stT=4+Math.random()*14}}
  else if(c.st==='rest'){if(c.stT<=0){c.st='swim';c.stT=8+Math.random()*25}}
  else if(c.st==='dive'){/* a small leap and under */const u=1-Math.max(0,c.stT)/.6;o.pitch=-1.3*u;o.dy=.06*Math.sin(Math.min(1,u*1.6)*Math.PI)-.22*u*u;if(u>.5&&!c.spl){c.spl=1;try{if(!RIP.m.length)ripInit();ripAdd(c.x,c.z,.07,.45,.8,.28)}catch(e){}}if(c.stT<=0){c.st='under';c.spl=0;c.stT=c.type==='coot'?4+Math.random()*7:12+Math.random()*14}}
  else if(c.st==='under'){o.hide=true;const v=c.type==='coot'?.2:.9,nx=c.x+Math.cos(c.yaw)*dt*v,nz=c.z-Math.sin(c.yaw)*dt*v;if(isWater(nx,nz)&&!onIsland(nx,nz)){c.x=nx;c.z=nz}else c.yaw+=2;if(c.stT<=0){c.st='surf';c.stT=.5;try{if(!RIP.m.length)ripInit();ripAdd(c.x,c.z,.06,.4,.7,.25)}catch(e){}}}
  else if(c.st==='surf'){o.dy=-.08*Math.max(0,c.stT)/.5;if(c.stT<=0){c.st='swim';c.stT=5+Math.random()*14}}
  if(c.st==='swim'||c.st==='rest'||c.st==='upend')swimStep(c,dt,{v:c.st==='swim'?L.v||.28:.08,rest:c.st==='rest'?.95:undefined,sp:L.sp||'goo',...(c.lead&&!c.lead.off?{home:[c.lead.x,c.lead.z],r:2.5}:{})});
  if(c.m.S.swim)skLife(c,dt,thr);return o}
/* after the city birds' own movements */
function nbLife(c,dt,d){const L=NBL[c.type],m=c.m,t=performance.now()/1000;if(c.nph===undefined)c.nph=Math.random()*9;
  if(L.bob&&!c.float){/* the wagtail pumps its tail (and with it the hind body) in bursts, most right after each run */const run=c.wk&&c.wk.go?1:0;c.bk=Math.max((c.bk||0)-dt*.45,run);if(!run&&Math.random()<dt*.25)c.bk=.8;m.bodyG.rotation.z+=.13*Math.min(1,c.bk*1.3)*Math.sin(t*19+c.nph)*(run?.35:1)}
  if(L.graze&&!c.float){c.gt=(c.gt??Math.random()*8)-dt;if(d<(L.shy||3)*2.2&&Math.abs(Pl.v||0)>.2){c.gz=0;c.gt=2+Math.random()*4}else if(c.gt<=0){c.gz=Math.random()<L.graze?1:0;c.gt=c.gz?8+Math.random()*30:2+Math.random()*7}
    c.gd=(c.gd||0)+((c.gz||0)-(c.gd||0))*Math.min(1,dt*2.6);const g=c.gd;if(g>.02){m.headG.rotation.y*=1-g*.7;m.headG.rotation.z=m.headG.rotation.z*(1-g)-g*(.84+.09*Math.sin(t*7.5+c.nph)*(Math.sin(t*.9+c.nph)>-.5?1:0))}}
  if(c.trunk&&c.perch){/* the woodpecker on its trunk: hitches upwards in short hops, looks round the side, taps, now and then drums */const T=c.trunk;if((c.ct=(c.ct??1)-dt)<=0){const r=Math.random();c.ct=.35+Math.random()*(r<.45?.5:3);if(r<.62){c.hs=1;c.hy=T.y;c.ha=T.a+(Math.random()-.5)*.35}else if(r<.86)c.tp=.6+Math.random()*1.4;else c.dr=.55}
    if(c.hs>0){c.hs=Math.max(0,c.hs-dt/.16);const up=(1-c.hs)*.085;T.a+=(c.ha-T.a)*Math.min(1,dt*9);c.perch[1]=c.hy+up;if(c.hs===0){T.y=c.hy+.085;if(T.y>T.y1)T.y=T.y0}}
    c.x=c.perch[0]=T.x+Math.cos(T.a)*(T.r+.004);c.z=c.perch[2]=T.z+Math.sin(T.a)*(T.r+.004);c.yaw=Math.PI-T.a;m.bodyG.rotation.z=-.3;   /* feet on the bark, the tail propped against it, the head a little out */
    if(c.tp>0){c.tp-=dt;m.headG.rotation.set(0,0,-.35+.35*Math.sin(t*22)*(Math.sin(t*5)>-.3?1:0))}else if(c.dr>0){c.dr-=dt;m.headG.rotation.set(0,0,-.3+.3*Math.sin(t*105))}}
  const E=m.life;if(E){const al=!c.float&&d<(L.shy||3)*2.2&&Math.abs(Pl.v||0)>.2?1:0;E.al+=(al-E.al)*Math.min(1,dt*(al?5:.8));
    /* birds that stand about long now and then doze: the head turned back into the shoulders */
    if(c.dz===undefined)c.dz=60+Math.random()*200;if((c.dz-=dt)<-40||al)c.dz=90+Math.random()*240;const sl=c.dz<0&&!(c.wk&&c.wk.go)&&!c.trunk?1:0;if(sl&&c.wk){c.wk.t=Math.max(c.wk.t,3);c.wk.pk=0}E.sl+=(sl-E.sl)*Math.min(1,dt*(sl?.5:2.5))}}
