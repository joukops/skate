/* ---------------- shore types: what the natural shores are made of, all over the map ----------------
   Helsinki's natural shores, after reference photos (Mustikkamaa, Suomenlinna, Kruunuvuorenranta, Vanhankaupunginlahti, Tullisaari):
   - smooth glacier-polished granite (silokallio) sloping into the sea: pink-grey, gneiss banding, cracks, grey and a few orange
     lichens, the black lichen band just above the water and a slimy green film at the waterline;
   - cobble and boulder beaches on exposed points; sand and fine gravel on the beaches; in sheltered bays mud, dead reed litter
     and a driftline of wrack, with belts of common reed (järviruoko, Phragmites) standing in the water.
   The kind is chosen per place: OSM bare rock, beaches/sand and reedbeds where mapped, elsewhere from how steeply the land rises
   from the water, how sheltered the bay is, and a slow noise so the kinds alternate along the coast.
   Results: SHT.a (2 m grid, also under the water nearby) = kind, 0 mud/reed .. .33 sand .. .67 cobbles .. 1 bedrock;
   GMASK.b = how strongly the ground near you is drawn as shore (0 inland, built shores and quays).
   Drawn in the ground shader (shoreKindGround) and the sea shader's shallows; no new geometry except reed cards and riprap stones. */
const SHK={cls:null,zone:null,W:0,pm:1,reedP:null,reedBins:null,riprap:[],reed:null,rc:null};
function vnoise2(x,z,seed){const h=(i,j)=>{let n=Math.imul(i,374761393)^Math.imul(j,668265263)^Math.imul(seed|0,982451653);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296};
  const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j,s=t=>t*t*(3-2*t),u=s(a),v=s(b);return(h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v}
function shoreTypes(polys){const GM=window.GMASK,SHT=window.SHT;if(!GM||!SHT||!WMASK)return;const t0=performance.now();
  const W=GM.c.width,pm=GM.k,cs=1/pm,N=W*W;SHK.W=W;SHK.pm=pm;SHK.X0=X0;SHK.Z0=Z0;   /* the vegetation mask's grid, ~4 m a pixel */
  /* OSM areas: r bare rock, g beach/sand, b reedbed */
  const pc=document.createElement('canvas');pc.width=pc.height=W;const pg=pc.getContext('2d',{willReadFrequently:true});pg.fillStyle='#000';pg.fillRect(0,0,W,W);
  const fillP=(L,col)=>{pg.fillStyle=col;for(const P of L){if(P.length<3)continue;pg.beginPath();P.forEach((p,i)=>{const x=(p[0]-X0)*pm,y=(p[1]-Z0)*pm;i?pg.lineTo(x,y):pg.moveTo(x,y)});pg.closePath();pg.fill()}};
  fillP(polys.rock,'#f00');fillP(polys.sand,'#0f0');fillP(polys.reed,'#00f');
  /* reedbeds also on the land side of a mapped bed only where it is wet (low) */
  const OS=pg.getImageData(0,0,W,W).data;
  const wat=new Uint8Array(N),px=i=>X0+(i+.5)*cs;for(let j=0;j<W;j++){const z=Z0+(j+.5)*cs;for(let i=0;i<W;i++)wat[j*W+i]=isWater(X0+(i+.5)*cs,z)?1:0}
  /* chamfer distances with the nearest source's index carried along */
  const cham=(src)=>{const D=new Float32Array(N),L=new Int32Array(N).fill(-1),INF=1e9,d1=cs,d2=cs*1.4142;for(let p=0;p<N;p++){if(src[p]){D[p]=0;L[p]=p}else D[p]=INF}
    const rel=(p,q,d)=>{if(D[q]+d<D[p]){D[p]=D[q]+d;L[p]=L[q]}};
    for(let j=0;j<W;j++)for(let i=0;i<W;i++){const p=j*W+i;if(!D[p])continue;if(i>0)rel(p,p-1,d1);if(j>0){rel(p,p-W,d1);if(i>0)rel(p,p-W-1,d2);if(i<W-1)rel(p,p-W+1,d2)}}
    for(let j=W-1;j>=0;j--)for(let i=W-1;i>=0;i--){const p=j*W+i;if(!D[p])continue;if(i<W-1)rel(p,p+1,d1);if(j<W-1){rel(p,p+W,d1);if(i<W-1)rel(p,p+W+1,d2);if(i>0)rel(p,p+W-1,d2)}}return{D,L}};
  const land=new Uint8Array(N);for(let p=0;p<N;p++)land[p]=wat[p]?0:1;
  const toLand=cham(land),toWat=cham(wat);   /* water px: distance to land and which land px; land px: distance to water */
  /* shelter: land share within ~70 m (a summed-area table) */
  const S=new Float64Array((W+1)*(W+1));for(let j=0;j<W;j++){let r=0;for(let i=0;i<W;i++){r+=land[j*W+i];S[(j+1)*(W+1)+i+1]=S[j*(W+1)+i+1]+r}}
  const R0=Math.max(2,Math.round(70*pm)),share=(i,j)=>{const a=Math.max(0,i-R0),b=Math.max(0,j-R0),c=Math.min(W,i+R0+1),d=Math.min(W,j+R0+1);return(S[d*(W+1)+c]-S[b*(W+1)+c]-S[d*(W+1)+a]+S[b*(W+1)+a])/((c-a)*(d-b))};
  const cls=new Float32Array(N).fill(-1),zone=new Float32Array(N),natA=new Uint8Array(N),hist=[0,0,0,0],ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
  for(let j=0;j<W;j++)for(let i=0;i<W;i++){const p=j*W+i;if(wat[p])continue;const dL=toWat.D[p];if(dL>26)continue;const x=px(i),z=Z0+(j+.5)*cs;if(x>X1||z>Z1)continue;
    const h=T(x,z)-SEA,o=p*4,oRock=OS[o]>127,oSand=OS[o+1]>127,oReed=OS[o+2]>127;
    const slope=Math.max(0,h-.2)/Math.max(dL,2.5),sh=share(i,j),n1=vnoise2(x/120,z/120,1),n2=vnoise2(x/38,z/38,2);
    let r=clamp(slope*1.5+(h>2.4?.3:0)+(n1-.5)*.9+(n2-.5)*.35+(oRock?.55:0)-(sh-.45)*.9+.12,0,1);
    let c=oReed&&h<1.4?.04:oSand?.33:.06+r*.94;if(oSand&&slope>.35)c=.6;cls[p]=c;hist[Math.min(3,(c*4)|0)]++;
    /* how much of the ground here is shore: natural soft ground only (no paving, quays, the islet), near the water and low */
    const ci=Math.floor(RX(x)),cj=Math.floor(RZ(z)),cp=cj*RW+ci,okC=ci>=0&&cj>=0&&ci<RW&&cj<RH;
    let nat=okC&&SURF&&(SURF[cp]===0||SURF[cp]===1)&&!(QF&&QF[cp]>=0)&&!inQuayZone(x,z)&&!colInBox(x,z)&&!onIsland(x,z);
    if(nat)for(let a=-1;a<=1&&nat;a++)for(let b=-1;b<=1;b++){const q=(cj+b*2)*RW+ci+a*2;if(SURF[q]===4||SURF[q]===2||SURF[q]===5){nat=false;break}}   /* not along a path or paving */
    if(!nat)continue;natA[p]=1;const reach=6+c*12,hmax=1.8+c*3.2;zone[p]=(1-ss(reach*.55,reach,dL))*(1-ss(hmax*.6,hmax,h))}
  /* under the water: the kind and zone of the nearest land */
  for(let p=0;p<N;p++)if(wat[p]){const q=toLand.L[p];if(q<0||toLand.D[p]>40)continue;if(cls[q]>=0)cls[p]=cls[q];if(toLand.D[p]<9)zone[p]=zone[q]}
  SHK.cls=cls;SHK.zone=zone;
  /* write the zone into the mask's blue channel */
  {const img=GM.g.getImageData(0,0,W,W),d=img.data;for(let p=0;p<N;p++)d[p*4+2]=Math.round(clamp(zone[p],0,1)*255);GM.g.putImageData(img,0,0)}
  /* and the kind into the shore texture's alpha, on its 2 m grid */
  {const d=SHT.image.data;for(let j=0;j<RH;j++){const z=Z0+(j+.5)*RS,gj=Math.floor((z-Z0)*pm);if(gj<0||gj>=W)continue;for(let i=0;i<RW;i++){const gi=Math.floor((X0+(i+.5)*RS-X0)*pm);if(gi<0||gi>=W)continue;const c=cls[gj*W+gi];d[(j*RW+i)*4+3]=c<0?170:Math.round(c*255)}}SHT.needsUpdate=true}
  /* common reed: in mapped reedbeds (in the water up to ~1.7 m deep, and on wet low land), and in a fringe along sheltered muddy shores */
  {const L=[],LR=[],B=new Map(),isR=p=>{if(OS[p*4+2]<128&&!(wat[p]&&toLand.D[p]<7&&cls[p]>=0&&cls[p]<.16))return false;const i=p%W,j=(p/W)|0,x=px(i),z=Z0+(j+.5)*cs;if(colInBox(x,z)||x>X1||z>Z1)return false;
      if(wat[p]){const sb=seabed(x,z);return sb.y>SEA-1.7}return T(x,z)-SEA<1.1};
    const RF=new Uint8Array(N);for(let p=0;p<N;p++)if(OS[p*4+2]>127||wat[p]&&toLand.D[p]<7)RF[p]=isR(p)?1:0;
    const add=(x,z,w,h)=>{const y=isWater(x,z)?SEA-.5:T(x,z)-.05;L.push(x,z,y,Math.random()*3.1416,w,h)};
    for(let j=1;j<W-1;j++)for(let i=1;i<W-1;i++){const p=j*W+i;if(!RF[p])continue;const x0=px(i),z0=Z0+(j+.5)*cs,edge=!RF[p-1]||!RF[p+1]||!RF[p-W]||!RF[p+W];
      if(edge){const k=2+((Math.random()*2)|0);for(let q=0;q<k;q++)add(x0+(Math.random()-.5)*cs,z0+(Math.random()-.5)*cs,1.1+Math.random()*.8,(1.7+Math.random()*1.1)*(wat[p]?1:.85))}
      else add(x0+(Math.random()-.5)*cs*.5,z0+(Math.random()-.5)*cs*.5,cs*.9+Math.random(),2.1+Math.random()*.8)
      /* club-rush (kaisla) stands in the open water just outside the reed's edge, in patches, where it is at most ~2 m deep */
      if(edge&&wat[p]&&vnoise2(x0/45,z0/45,7)>.52)for(const n of [p-1,p+1,p-W,p+W]){if(RF[n]||!wat[n]||Math.random()>.55)continue;const xn=px(n%W),zn=Z0+(((n/W)|0)+.5)*cs;if(seabed(xn,zn).y<SEA-2.1)continue;
        for(let q=0;q<2;q++)LR.push(xn+(Math.random()-.5)*cs,zn+(Math.random()-.5)*cs,SEA-.45,Math.random()*3.1416,1.3+Math.random()*.9,1.9+Math.random()*.8)}}
    {const PR=new Float32Array(LR),BR=new Map();SHK.rushP=PR;for(let k=0;k<PR.length/6;k++){const key=Math.floor(PR[k*6]/64)+','+Math.floor(PR[k*6+1]/64);(BR.get(key)||BR.set(key,[]).get(key)).push(k)}SHK.rushBins=BR}
    const P=new Float32Array(L);SHK.reedP=P;for(let k=0;k<P.length/6;k++){const key=Math.floor(P[k*6]/64)+','+Math.floor(P[k*6+1]/64);(B.get(key)||B.set(key,[]).get(key)).push(k)}SHK.reedBins=B}
  /* riprap: rough blasted blocks at the foot of built (not quay) shores, where the city's new shorelines are armoured with stone */
  {const R=[];for(let j=1;j<W-1;j+=1)for(let i=1;i<W-1;i+=1){const p=j*W+i;if(!wat[p]||toLand.D[p]>cs*1.1)continue;const q=toLand.L[p];if(q<0||natA[q]||cls[q]<0)continue;const qi=q%W,qj=(q/W)|0,x=px(i),z=Z0+(j+.5)*cs,lx=px(qi),lz=Z0+(qj+.5)*cs;
      if(inQuayZone(lx,lz)||colInBox(x,z)||x>X1||z>Z1)continue;const ci=Math.floor(RX(lx)),cj=Math.floor(RZ(lz));if(ci<0||cj<0||ci>=RW||cj>=RH)continue;const s=SURF[cj*RW+ci];if(s===5||s===1)continue;
      if(vnoise2(x/60,z/60,7)<.42)continue;let nx=x-lx,nz=z-lz;const l=Math.hypot(nx,nz)||1;R.push([lx,lz,nx/l,nz/l,x,z])}SHK.riprap=R}
  console.log('shore types',hist.map(v=>v),'reed cards',SHK.reedP.length/6,'riprap cells',SHK.riprap.length,'ms',Math.round(performance.now()-t0))}

/* the ground near you on natural shores: four shore surfaces from the right half of the rock-cover atlas, blended by kind, with the
   zonation of a Baltic shore by height over the sea. Runs only where the mask says shore (a branch), so inland ground costs nothing more. */
function shoreTiles(){const S=512,out=[];for(let v=0;v<4;v++){const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[(Math.random()*a.length)|0];
  const speck=(n,cols,r0,r1,al=1)=>{g.globalAlpha=al;for(let i=0;i<n;i++){g.fillStyle=pick(cols);const r=R(r0,r1);g.fillRect(R(0,S),R(0,S),r,r)}g.globalAlpha=1};
  const wrap=(f)=>{for(const ox of [-S,0,S])for(const oy of [-S,0,S]){g.save();g.translate(ox,oy);f();g.restore()}};   /* draw tileable */
  const stone=(x,y,r,col,k,flat)=>{const pts=[];for(let a=0;a<20;a++){const an=a/20*6.283,rr=r*(1+Math.sin(an*2+k)*.13+Math.sin(an*3+k*2)*.07);pts.push([x+Math.cos(an)*rr,y+Math.sin(an)*rr*(flat||.8)])}
    const path=(dx,dy,s)=>{g.beginPath();pts.forEach((p,i)=>{const X=x+(p[0]-x)*s+dx,Y=y+(p[1]-y)*s+dy;i?g.lineTo(X,Y):g.moveTo(X,Y)});g.closePath()};
    wrap(()=>{g.fillStyle='rgba(30,26,20,.55)';path(r*.12,r*.16,1.06);g.fill();const gr=g.createRadialGradient(x-r*.3,y-r*.35,r*.1,x,y,r*1.1);gr.addColorStop(0,col[0]);gr.addColorStop(1,col[1]);g.fillStyle=gr;path(0,0,1);g.fill()})};
  if(v===0){/* mud and reed litter: dark silt, flattened dead reed stalks (straw), wrack */
    g.fillStyle='#4a4234';g.fillRect(0,0,S,S);speck(5000,['#3d3529','#564c3c','#5e5444','#433b2f'],1,3,.7);
    for(let i=0;i<420;i++){const x=R(0,S),y=R(0,S),a=R(0,6.283),l=R(14,70);g.strokeStyle=pick(['#b9a676','#a8945f','#c8b888','#8f7c50','#6e5e40']);g.lineWidth=R(1.2,3);g.globalAlpha=R(.6,1);wrap(()=>{g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()})}
    for(let i=0;i<40;i++){const x=R(0,S),y=R(0,S);g.globalAlpha=.8;g.strokeStyle=pick(['#3a3216','#4b4020','#2f2a14']);g.lineWidth=R(2,4);wrap(()=>{g.beginPath();g.moveTo(x,y);let X=x,Y=y;for(let k=0;k<5;k++){X+=R(-9,9);Y+=R(-9,9);g.lineTo(X,Y)}g.stroke()})}   /* bladderwrack bits */
    g.globalAlpha=1}
  if(v===1){/* sand and fine gravel with a few pebbles and shell bits */
    g.fillStyle='#b8a684';g.fillRect(0,0,S,S);speck(16000,['#a8967a','#c4b292','#9c8c70','#cfc0a0','#8e8068'],.8,2.2,.6);
    g.globalAlpha=.12;g.strokeStyle='#6e6048';g.lineWidth=3;for(let i=0;i<14;i++){const y=R(0,S);wrap(()=>{g.beginPath();g.moveTo(0,y);for(let x=0;x<=S;x+=32)g.lineTo(x,y+Math.sin(x/40+i)*6);g.stroke()})}g.globalAlpha=1;   /* faint ripple lines */
    for(let i=0;i<120;i++)stone(R(0,S),R(0,S),R(2,7),pick([['#9a9088','#6a625a'],['#a89080','#706058'],['#7a7672','#4e4a46']]),R(0,9));speck(200,['#e8e2d8','#d8d0c4'],1.5,3,.8)}
  if(v===2){/* cobbles: rounded granite stones packed in gravel */
    g.fillStyle='#7d7466';g.fillRect(0,0,S,S);speck(6000,['#8c8272','#6e665a','#9a9080'],1,3,.7);
    const C=[['#b0a49c','#6e645e'],['#a8968c','#6a5a54'],['#8e8a86','#56524e'],['#c0b4a8','#7a6e66'],['#9c8478','#5e4e48'],['#787470','#46423e']];
    for(let i=0;i<260;i++)stone(R(0,S),R(0,S),Math.pow(Math.random(),1.6)*30+6,pick(C),R(0,9));for(let i=0;i<500;i++)stone(R(0,S),R(0,S),R(2,6),pick(C),R(0,9))}
  if(v===3){/* glacier-polished granite: pink-grey with darker gneiss bands, cracks, quartz veins, grey lichen rosettes */
    const gr=g.createLinearGradient(0,0,S,S);gr.addColorStop(0,'#a8958a');gr.addColorStop(.5,'#b4a196');gr.addColorStop(1,'#a2908a');g.fillStyle=gr;g.fillRect(0,0,S,S);
    speck(14000,['#c4b0a4','#8e7e76','#d0c0b4','#7a6c66','#b89c90'],1,2.5,.5);
    for(let b=0;b<9;b++){const y0=R(0,S),amp=R(8,30),f=R(.01,.025),ph=R(0,6);g.strokeStyle=pick(['rgba(80,70,68,.28)','rgba(60,54,52,.22)','rgba(150,120,110,.25)']);g.lineWidth=R(6,22);wrap(()=>{g.beginPath();for(let x=-10;x<=S+10;x+=8){const y=y0+Math.sin(x*f+ph)*amp+Math.sin(x*f*2.7)*amp*.3;x>-10?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()})}   /* gneiss banding */
    for(let k=0;k<5;k++){let x=R(0,S),y=R(0,S);const a=R(0,6.283);g.strokeStyle='rgba(40,36,34,.55)';g.lineWidth=R(1.5,3);const pts=[[x,y]];for(let s=0;s<8;s++){x+=Math.cos(a+R(-.4,.4))*30;y+=Math.sin(a+R(-.4,.4))*30;pts.push([x,y])}wrap(()=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()})}   /* joints */
    for(let k=0;k<3;k++){const x=R(0,S),y=R(0,S),a=R(0,3.14);g.strokeStyle='rgba(235,230,222,.55)';g.lineWidth=R(2,5);wrap(()=>{g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*90+R(-30,30),y+Math.sin(a)*90,x+Math.cos(a)*180,y+Math.sin(a)*180);g.stroke()})}   /* quartz veins */
    for(let i=0;i<160;i++){const x=R(0,S),y=R(0,S),r=R(3,14),col=pick(['rgba(200,204,190,.55)','rgba(170,176,160,.5)','rgba(120,122,110,.45)','rgba(215,210,175,.5)']);wrap(()=>{g.fillStyle=col;g.beginPath();for(let a=0;a<=14;a++){const an=a/14*6.283,rr=r*(.7+.3*Math.sin(an*5+i));a?g.lineTo(x+Math.cos(an)*rr,y+Math.sin(an)*rr):g.moveTo(x+rr,y)}g.fill()})}}   /* crustose lichen */
  out.push(c)}return out}
function shoreKindGround(out,wp,dist,mk,sh,cell2,A,NZ){const SHT=window.SHT;if(!SHT||/[#&]noshore\b/.test(location.hash))return out;
  const sS=texture(SHT,vec2(wp.x.sub(X0).div(RW*RS),wp.y.sub(Z0).div(RH*RS))),zw=mk.b.mul(float(1).sub(smoothstep(45,150,dist))),res=out.toVar();
  If(zw.greaterThan(.004),()=>{const cls=sS.a,hs=sS.r.mul(8).sub(2),nu=wp.div(9),n=texture(NZ,nu).grad(TSL.dFdx(nu),TSL.dFdy(nu)).rg,su=wp.div(1.3),sp=texture(NZ,su).grad(TSL.dFdx(su),TSL.dFdy(su)).r;
    const c=cls.mul(3).add(n.x.sub(.5).mul(.8)).clamp(0,3);
    const mud=cell2(A,wp.div(2.8),0,1),sand=cell2(A,wp.div(3.1).add(.3),1,1),cob=cell2(A,wp.div(2.2).add(.6),2,1),rk=cell2(A,wp.div(4.6).add(.1),3,1);
    let col=mix(mix(mix(mud,sand,c.clamp(0,1)),cob,c.sub(1).clamp(0,1)),rk,c.sub(2).clamp(0,1));
    const isR=smoothstep(1.9,2.6,c),bh=hs.add(n.y.sub(.5).mul(.45));
    col=mix(col,col.mul(vec3(.5,.6,.38)),float(1).sub(smoothstep(.04,.28,hs)).mul(isR.mul(.4).add(.35)));   /* slimy green film at the waterline */
    col=mix(col,vec3(.075,.07,.065),smoothstep(.12,.26,bh).mul(float(1).sub(smoothstep(.65,.95,bh))).mul(isR).mul(.72));   /* the black lichen band (Verrucaria) */
    col=mix(col,vec3(.72,.42,.1),smoothstep(.76,.82,sp).mul(smoothstep(.9,1.4,hs)).mul(isR).mul(.75));   /* orange wall lichen higher up */
    col=mix(col,mud.mul(vec3(.85,.76,.62)),smoothstep(.3,.42,bh).mul(float(1).sub(smoothstep(.52,.72,bh))).mul(float(1).sub(isR)).mul(.75));   /* the driftline: reed litter and wrack */
    col=col.mul(mix(float(.6),float(1),smoothstep(0,.32,hs)));   /* wet below the swash */
    res.assign(mix(res,col.mul(sh),zw.mul(.92)))});
  return res}

/* common reed belts: two crossed cards per clump with a drawn texture (green stems, long leaves, purple-brown plumes, a share of
   last year's straw-coloured stalks), swaying a little; only the clumps around you and ahead are drawn (refilled like the stones) */
/* The stand follows the month (refs/jarviruoko.json; Phragmites keeps last year's stalks standing): December-April all straw with
   pale fluffy plumes; in May the new shoots are knee to waist high among the old straw; June mostly green, not yet full height;
   July-August full green, the new plumes purple-brown from August; September olive and yellowing; October-November tan. */
function reedSeason(){const m=MONTH(),G=['#648a44','#70964c','#5a7e3e','#7a9c58']   /* fresh grass green in the summer photos, not olive */,Y=['#8a8a48','#96904e','#7c8244','#a39a56'],T=['#b09a62','#a48e58','#bca870'];
  return m>=11||m<=3?{dry:1,gh:0,g:G,pl:.6}:m===4?{dry:.6,gh:.42,g:['#6f8f44','#7a9a4a','#648640'],pl:0}:m===5?{dry:.35,gh:.75,g:G,pl:0}:m===6?{dry:.22,gh:1,g:G,pl:.1}:m===7?{dry:.22,gh:1,g:G,pl:.4}:m===8?{dry:.25,gh:1,g:Y,pl:.45}:{dry:.3,gh:1,g:T,pl:.5,tan:true}}
function reedTex(){const Wd=256,H=512,c=document.createElement('canvas');c.width=Wd;c.height=H;const g=c.getContext('2d'),R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[(Math.random()*a.length)|0],S=reedSeason();g.lineCap='round';
  for(let i=0;i<46;i++){const dry=Math.random()<S.dry,x0=R(10,Wd-10),top=dry?R(.04,.3)*H:H-(H-R(.04,.3)*H)*S.gh*R(.75,1),lean=R(-22,22)*(dry?1:Math.max(.4,S.gh)),col=dry?pick(['#b89c62','#a88e58','#c4a86c','#b2a070']):pick(S.g);
    g.strokeStyle=col;g.lineWidth=R(1.8,2.8);g.beginPath();g.moveTo(x0,H);g.quadraticCurveTo(x0+lean*.3,(H+top)/2,x0+lean,top);g.stroke();
    for(let k=0;k<(dry?(S.dry===1?1:0):5);k++){const t=R(.25,.8),y=H-(H-top)*t,x=x0+lean*t*t,dir=Math.random()<.5?-1:1,l=R(40,90)*(dry?.6:Math.max(.5,S.gh));g.strokeStyle=dry?pick(['#b4a476','#a8966a']):pick(S.g);g.lineWidth=dry?R(1.5,2.5):R(2.5,4);g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+dir*l*.6,y-l*.35,x+dir*l,y+l*(dry?.5:.15));g.stroke()}   /* leaves arch out and droop; a few dead ones hang on through the winter */
    if(Math.random()<(dry?.75:S.pl)){const px=x0+lean,py=top,side=Math.random()<.5?-1:1,L=dry||MONTH()>=8?R(44,72):R(30,48),dr=dry||MONTH()>=8?17:9;   /* the new plumes are full size by September (autumn photos) */g.lineWidth=dry?1.5:1.1;
      for(let k=0;k<44;k++){const t=k/44,y=py+t*L,x=px+side*t*t*dr;g.strokeStyle=dry?pick(MONTH()>=3&&MONTH()<=6?['#b5a488','#c4b498','#a39276']:['#7c6a56','#8e7b66','#6a5a4a','#9a8872'])   /* weathered pale and thin by spring (spring photos) */:S.tan?pick(['#8a7c62','#978a70','#7c6e58']):pick(['#4a3c36','#56463e','#40342e','#5e4c42']);g.beginPath();g.moveTo(x,y);g.lineTo(x+side*R(2,7)*(1-t*.5),y+R(5,11));g.stroke();g.beginPath();g.moveTo(x,y);g.lineTo(x-side*R(1,4),y+R(4,9));g.stroke()}}}   /* the plume, nodding to one side: purple-brown when new, on the old stalks larger, drooping and grey-brown, darker than the straw (winter photos) */
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
/* club-rush (järvikaisla, in the brackish bays its close kin sinikaisla; refs/jarvikaisla.json): round leafless dark blue-green stems
   1-2 m above the water, each ending in a small bunch of brown spikelets just below the tip (June-September). The stems bleach
   to straw and break in winter (the photos show them still standing, bent, in the snow) until the new ones come up in May. */
function rushTex(){const Wd=256,H=512,c=document.createElement('canvas');c.width=Wd;c.height=H;const g=c.getContext('2d'),R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[(Math.random()*a.length)|0],m=MONTH();g.lineCap='round';
  const dead=m>=10||m<=3,gh=dead?.6:m===4?.6:m===5?.9:1,cols=dead?['#a89468','#9a8658','#b4a278']:m===9?['#7c7a44','#8a8448','#6e7040']:m===8?['#5f7046','#6a7a4a','#566840']:['#4f6a48','#5a7650','#46603f','#547054'];
  for(let i=0;i<(dead?22:34);i++){const x0=R(8,Wd-8),top=H-(H-R(.04,.34)*H)*gh*R(.7,1),lean=R(-26,26)*(dead?2:1);g.strokeStyle=pick(cols);g.lineWidth=R(2.2,3.4);g.beginPath();g.moveTo(x0,H);
    if(dead){const kx=x0+lean*.5,ky=(H+top)/2;g.lineTo(kx,ky);g.lineTo(kx+lean*1.5,ky+R(-10,30));g.stroke();continue}   /* a broken stub, the top hanging */
    g.quadraticCurveTo(x0+lean*.2,(H+top)/2,x0+lean,top);g.stroke();
    if(m>=4&&m<=8&&Math.random()<(m===4?.4:.7)){const y=top+R(10,18),x=x0+lean*.93,sd=Math.random()<.5?-1:1;for(let k=0;k<7;k++){g.fillStyle=pick(['#6a4a30','#7a5636','#5a3e28']);g.beginPath();g.ellipse(x+sd*R(2,11),y+R(-6,7),R(2,3.2),R(3,4.6),R(-.6,.6),0,7);g.fill()}}}   /* the spikelets, to one side just under the tip */
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function reedsInit(){const P=SHK.reedP;if(!P||!P.length)return;const CAP=quality==='ultra'?6500:quality==='high'?4500:2800;
  const g=new THREE.BufferGeometry(),pos=[],uv=[],nrm=[],idx=[];for(let k=0;k<2;k++){const a=k*Math.PI/2,cx=Math.cos(a)*.5,cz=Math.sin(a)*.5,b=pos.length/3;
    pos.push(-cx,0,-cz,cx,0,cz,cx,1,cz,-cx,1,-cz);uv.push(0,0,1,0,1,1,0,1);for(let q=0;q<4;q++)nrm.push(-Math.sin(a)*.45,.89,Math.cos(a)*.45);idx.push(b,b+1,b+2,b,b+2,b+3)}   /* normals tipped up: soft, even light like a real stand */
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(nrm,3));g.setIndex(idx);
  const m=new THREE.MeshStandardMaterial({map:reedTex(),alphaTest:.42,side:THREE.DoubleSide,roughness:.85});
  {const y=TSL.uv().y,ph=TSL.float(TSL.instanceIndex).mul(1.7),t=TSL.time,k=y.mul(y).mul(.05);m.positionNode=positionLocal.add(vec3(TSL.sin(t.mul(1.3).add(ph)).mul(k),0,TSL.sin(t.mul(.9).add(ph.mul(1.3))).mul(k.mul(.6))))}
  mulColor(m,mix(float(.62),float(1),smoothstep(0,.35,TSL.uv().y)));   /* darker down in the stand */
  const im=new THREE.InstancedMesh(g,m,CAP);im.count=0;im.frustumCulled=false;im.castShadow=false;im.receiveShadow=true;im.userData.keep=true;im.setColorAt(0,new THREE.Color(1,1,1));scene.add(im);SHK.reed=im;SHK.cap=CAP;
  if(SHK.rushP&&SHK.rushP.length){const m2=new THREE.MeshStandardMaterial({map:rushTex(),alphaTest:.42,side:THREE.DoubleSide,roughness:.7});m2.positionNode=m.positionNode;mulColor(m2,mix(float(.7),float(1),smoothstep(0,.3,TSL.uv().y)));
    const RC=quality==='ultra'?1000:quality==='high'?700:450,i2=new THREE.InstancedMesh(g,m2,RC);i2.count=0;i2.visible=false;i2.frustumCulled=false;i2.castShadow=false;i2.receiveShadow=true;i2.userData.keep=true;i2.setColorAt(0,new THREE.Color(1,1,1));scene.add(i2);SHK.rush=i2;SHK.rcap=RC}}
function reedsUpdate(){const im=SHK.reed;if(!im)return;const cp=camera.position,d=new THREE.Vector3();camera.getWorldDirection(d);const dl=Math.hypot(d.x,d.z)||1,fx=d.x/dl,fz=d.z/dl;
  const C=SHK.rc;if(C&&Math.hypot(cp.x-C[0],cp.z-C[1])<6&&fx*C[2]+fz*C[3]>.966)return;SHK.rc=[cp.x,cp.z,fx,fz];
  for(const[im,P,B,CAP,RM]of [[SHK.reed,SHK.reedP,SHK.reedBins,SHK.cap,240],[SHK.rush,SHK.rushP,SHK.rushBins,SHK.rcap,200]]){if(!im)continue;
  const bi=Math.floor(cp.x/64),bj=Math.floor(cp.z/64),r=Math.ceil(RM/64),M4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),s=new THREE.Vector3(),v=new THREE.Vector3(),col=new THREE.Color();
  const cand=[];for(let i=bi-r;i<=bi+r;i++)for(let j=bj-r;j<=bj+r;j++){const L=B.get(i+','+j);if(!L)continue;for(const k of L){const dx=P[k*6]-cp.x,dz=P[k*6+1]-cp.z,d2=dx*dx+dz*dz;if(d2>RM*RM)continue;if(d2>30*30&&(dx*fx+dz*fz)<-.25*Math.sqrt(d2))continue;cand.push(d2,k)}}
  let n=0;if(cand.length/2>CAP){const ord=[];for(let i=0;i<cand.length;i+=2)ord.push(i);ord.sort((a,b)=>cand[a]-cand[b]);for(const i of ord){if(n>=CAP)break;put(cand[i+1])}}else for(let i=0;i<cand.length;i+=2)put(cand[i+1]);
  function put(k){const o=k*6;v.set(P[o],P[o+2],P[o+1]);q.setFromEuler(e.set(0,P[o+3],0));s.set(P[o+4],P[o+5],P[o+4]);M4.compose(v,q,s);im.setMatrixAt(n,M4);const h=(k*2654435761>>>0)/4294967296;col.setRGB(.9+h*.2,.92+h*.12,.86+h*.1);im.setColorAt(n,col);n++}
  im.count=n;if(im===SHK.rush)im.visible=n>0;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true}}
/* the vegetation mask is drawn on again later (tree circles): put the shore zone back into its blue channel before it becomes a texture */
function shoreMaskB(){const GM=window.GMASK,Z=SHK.zone;if(!GM||!Z||GM.c.width!==SHK.W)return;const W=SHK.W,img=GM.g.getImageData(0,0,W,W),d=img.data;for(let p=0;p<W*W;p++)d[p*4+2]=Math.round(clamp(Z[p],0,1)*255);GM.g.putImageData(img,0,0)}
window.SHK=SHK;SHK.dbg={isWater:(x,z)=>isWater(x,z),T:(x,z)=>T(x,z),SEA};   /* for the test harness */
