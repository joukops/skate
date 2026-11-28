/* ---------------- trees and bushes: thirteen species at their usual sizes ----------------
   Natural greenery (Mustikkamaa, Korkeasaari, forest patches, shores) follows the southern Finnish archipelago pattern:
   Scots pine on dry rocky ground, spruce in the moister hollows, birch and aspen throughout, rowan and bird cherry in the
   understorey, oak in the richer groves, grey alder and willows along the shore. City streets and parks: elm, rowan, oak,
   poplar, some pine and birch. Each species has its own trunk shape and bark, crown shape and leaf colour. */
const TSP=[];   /* filled by buildTreeMeshes */
const SPN={manty:0,kuusi:1,koivu:2,leppa:3,paju:4,haapa:5,tuomi:6,tammi:7,jalava:8,pihlaja:9,poppeli:10};
function bark(kind){const c=mk(128,256),g=c.getContext('2d'),W=128,H=256;const base={manty:'#5e5248',kuusi:'#5a5048',koivu:'#ecebe4',leppa:'#5d5c57',paju:'#6d675d',haapa:'#9aa08e',tuomi:'#4a403a',tammi:'#4f4a43',jalava:'#5f574d',pihlaja:'#8a877f',poppeli:'#8c8a80'}[kind];
  g.fillStyle=base;g.fillRect(0,0,W,H);speckle(g,W,H,1600,.08,.08);
  if(kind==='manty'){const gr=g.createLinearGradient(0,H,0,0);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.45,'rgba(0,0,0,0)');gr.addColorStop(.62,'rgba(196,106,52,.85)');gr.addColorStop(1,'rgba(214,124,64,.95)');g.fillStyle=gr;g.fillRect(0,0,W,H);
    g.strokeStyle='rgba(25,18,12,.7)';g.lineWidth=2;for(let i=0;i<70;i++){const x=rnd(0,W),y=rnd(H*.4,H);g.beginPath();g.moveTo(x,y);g.lineTo(x+rnd(-6,6),y+rnd(10,28));g.stroke()}for(let i=0;i<50;i++){g.strokeStyle='rgba(120,60,30,.5)';const y=rnd(0,H*.5);g.beginPath();g.moveTo(rnd(0,W),y);g.lineTo(rnd(0,W),y+rnd(-2,2));g.stroke()}}
  else if(kind==='koivu'){for(let i=0;i<120;i++){g.fillStyle=`rgba(20,20,20,${rnd(.4,.9)})`;const w=rnd(4,26),h=rnd(1.5,4);g.fillRect(rnd(0,W),rnd(0,H),w,h)}const gr=g.createLinearGradient(0,H,0,H*.7);gr.addColorStop(0,'rgba(40,36,32,.95)');gr.addColorStop(1,'rgba(40,36,32,0)');g.fillStyle=gr;g.fillRect(0,H*.7,W,H*.3)}
  else if(kind==='haapa'){for(let i=0;i<40;i++){g.fillStyle='rgba(40,42,36,.55)';g.beginPath();const x=rnd(0,W),y=rnd(0,H);g.moveTo(x,y-5);g.lineTo(x+4,y);g.lineTo(x,y+5);g.lineTo(x-4,y);g.fill()}const gr=g.createLinearGradient(0,H,0,H*.75);gr.addColorStop(0,'rgba(45,42,36,.9)');gr.addColorStop(1,'rgba(45,42,36,0)');g.fillStyle=gr;g.fillRect(0,H*.75,W,H*.25)}
  else if(kind==='tammi'||kind==='jalava'||kind==='poppeli'||kind==='paju'){g.strokeStyle='rgba(15,12,10,.65)';g.lineWidth=kind==='tammi'?3:2;for(let i=0;i<(kind==='tammi'?60:40);i++){let x=rnd(0,W),y=0;g.beginPath();g.moveTo(x,y);while(y<H){x+=rnd(-5,5);y+=rnd(8,20);g.lineTo(x,y)}g.stroke()}for(let i=0;i<30;i++){g.strokeStyle='rgba(0,0,0,.35)';const y=rnd(0,H);g.beginPath();g.moveTo(rnd(0,W),y);g.lineTo(rnd(0,W),y+rnd(-3,3));g.stroke()}}
  else if(kind==='kuusi'){for(let i=0;i<500;i++){g.fillStyle=`rgba(${Math.random()<.5?'20,15,10':'140,120,100'},.35)`;g.beginPath();g.arc(rnd(0,W),rnd(0,H),rnd(1.5,3.5),0,7);g.fill()}}
  else{for(let i=0;i<50;i++){g.fillStyle='rgba(30,28,24,.35)';g.fillRect(rnd(0,W),rnd(0,H),rnd(3,10),1.2)}}
  return c}
function needleCanvas(){const c=mk(128,128),g=c.getContext('2d');for(let i=0;i<46;i++){const x=rnd(10,118),y=rnd(10,118),a=rnd(0,6.3),l=rnd(18,34);g.strokeStyle='rgba(60,45,30,.9)';g.lineWidth=1.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();
  for(let k=0;k<l;k+=2){const px=x+Math.cos(a)*k,py=y+Math.sin(a)*k;g.strokeStyle=`rgb(${rnd(40,70)|0},${rnd(80,110)|0},${rnd(40,60)|0})`;g.lineWidth=1;for(const s of [-1,1]){g.beginPath();g.moveTo(px,py);g.lineTo(px+Math.cos(a+s*1.1)*6,py+Math.sin(a+s*1.1)*6);g.stroke()}}}return c}
function mergeGs(gs){const pos=[],nor=[],uv=[],col=[];for(const g0 of gs){const g=g0.index?g0.toNonIndexed():g0,n=g.attributes.position.count;pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);
    if(g.attributes.uv)uv.push(...g.attributes.uv.array);else for(let i=0;i<n;i++)uv.push(0,0);if(g.attributes.color)col.push(...g.attributes.color.array);else for(let i=0;i<n;i++)col.push(1,1,1)}
  const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));o.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));o.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return o}
/* trunk: a tapered, slightly bent stem (or several leaning stems), with the main limbs into the crown */
function stemGeo(h,r0,r1,bend,seed){const g=new THREE.CylinderGeometry(r1,r0,h,8,8,true),p=g.attributes.position;const ph=seed*6.28;
  for(let i=0;i<p.count;i++){const y=p.getY(i)+h/2,t=y/h;p.setX(i,p.getX(i)+bend*Math.sin(t*Math.PI*1.2+ph)*t);p.setZ(i,p.getZ(i)+bend*.6*Math.cos(t*Math.PI*.9+ph)*t);p.setY(i,y)}g.computeVertexNormals();return g}
function limb(from,to,r0,r1){const d=new THREE.Vector3().subVectors(to,from),g=new THREE.CylinderGeometry(r1,r0,d.length(),6,1,true);g.translate(0,d.length()/2,0);const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());g.applyQuaternion(q);g.translate(from.x,from.y,from.z);return g}
function trunkFor(S){const V=(x,y,z)=>new THREE.Vector3(x,y,z),gs=[];const t=S.trunk;
  if(t.multi){for(let k=0;k<t.multi;k++){const a=k/t.multi*6.28+.4,l=t.lean;const s=stemGeo(t.h,t.r0,t.r1,.15,k*.37);s.rotateZ(Math.cos(a)*l);s.rotateX(Math.sin(a)*l);gs.push(s)}}
  else{gs.push(stemGeo(t.h,t.r0,t.r1,t.bend||0,.3));for(let k=0;k<(t.limbs||0);k++){const a=k/t.limbs*6.28+.7,y=t.h*(.72+.2*(k%2)),o=V(0,y,0),e=V(Math.cos(a)*t.reach,y+t.reach*.8,Math.sin(a)*t.reach);gs.push(limb(o,e,t.r1*1.1,t.r1*.45))}}
  return mergeGs(gs)}
/* crowns */
function clumps(list,n){const cards=[],core=[];for(const[x,y,z,rx,ry]of list){const c=crownCards(rx,ry,0,Math.max(8,Math.round(n*rx*ry/6)));c.translate(x,y,z);cards.push(c);const b=coreBlob(rx*.62,ry*.6,0);b.translate(x,y,z);core.push(b)}return{cards:mergeGs(cards),core:mergeGs(core)}}
function spruceGeo(H,R){const gs=[];const n=7;for(let i=0;i<n;i++){const t=i/n,r=R*(1-t)*1.05+.25,h=H/n*2.1,y=H*.08+t*H*.9;const g=new THREE.ConeGeometry(r,h,14,3).toNonIndexed(),p=g.attributes.position;for(let k=0;k<p.count;k++){const a=p.getX(k),z=p.getZ(k),j=1+.12*Math.sin(Math.atan2(z,a)*9+i);p.setX(k,a*j);p.setZ(k,z*j)}
    g.translate(0,y+h/2,0);g.computeVertexNormals();const c=[];for(let k=0;k<p.count;k++){const s=.38+.62*smooth((p.getY(k)-y)/h*.7+t*.4);c.push(s,s,s)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));gs.push(g)}return mergeGs(gs)}
const TREEDEF=[
 {k:'manty',trunk:{h:16,r0:.3,r1:.16,bend:.5,limbs:3,reach:2.2},crown:()=>clumps([[0,16.3,0,3.2,1.3],[1.8,14.6,.6,1.9,1.1],[-1.6,15.2,-.9,1.8,1],[.4,17.6,-.5,1.7,.9]],70),leaf:'#3e5f34',needles:true,r:.32},
 {k:'kuusi',trunk:{h:6,r0:.32,r1:.2},spruce:[21,3.3],leaf:'#24402a',r:.34},
 {k:'koivu',trunk:{h:13,r0:.22,r1:.1,bend:.35,limbs:3,reach:1.6},crown:()=>({cards:crownCards(2.9,4.3,11.5,mobile?80:110,true),core:coreBlob(1.6,2.8,11.4)}),leaf:'#7fa04a',r:.24},
 {k:'leppa',trunk:{h:8,r0:.2,r1:.11,bend:.3,limbs:2,reach:1.3},crown:()=>({cards:crownCards(2.5,3.4,8.2,mobile?60:85),core:coreBlob(1.7,2.4,8.1)}),leaf:'#3e6232',r:.22},
 {k:'paju',trunk:{h:4,r0:.13,r1:.07,multi:4,lean:.45},crown:()=>clumps([[0,4.6,0,2.6,1.8],[1.7,3.8,.8,1.6,1.3],[-1.5,4,-.7,1.6,1.3]],55),leaf:'#7d9466',r:.2},
 {k:'haapa',trunk:{h:14,r0:.24,r1:.13,bend:.15,limbs:2,reach:1.1},crown:()=>({cards:crownCards(2.1,4.4,14.6,mobile?60:80),core:coreBlob(1.35,3.1,14.5)}),leaf:'#5e8a3c',r:.25},
 {k:'tuomi',trunk:{h:4.5,r0:.12,r1:.07,multi:3,lean:.3},crown:()=>clumps([[0,5.6,0,2.7,2.1],[1.4,4.6,-.6,1.5,1.4]],60),leaf:'#355c2c',r:.18},
 {k:'tammi',trunk:{h:4.8,r0:.62,r1:.42,bend:.4,limbs:4,reach:3.2},crown:()=>clumps([[0,10.2,0,4.2,3],[3.4,8.8,1,2.6,2],[-3.2,9,-1.2,2.6,2.1],[.8,8.6,-3.2,2.4,1.9],[-.6,8.5,3,2.3,1.9]],55),leaf:'#3d5a2c',r:.6},
 {k:'jalava',trunk:{h:7,r0:.42,r1:.28,bend:.2,limbs:4,reach:2.6},crown:()=>clumps([[0,13.2,0,4.8,3.2],[3,11,1.5,2.6,2],[-3,11.2,-1.3,2.6,2]],60),leaf:'#3a5d30',r:.42},
 {k:'pihlaja',trunk:{h:4.5,r0:.17,r1:.1,bend:.3,limbs:3,reach:1.3},crown:()=>({cards:crownCards(2.6,2.5,6.8,mobile?55:75),core:coreBlob(1.6,1.6,6.7)}),leaf:'#55803c',berries:true,r:.18},
 {k:'poppeli',trunk:{h:11,r0:.5,r1:.3,bend:.2,limbs:3,reach:2},crown:()=>({cards:crownCards(3.6,7.2,16,mobile?90:130),core:coreBlob(2.4,5.2,15.8)}),leaf:'#4f7c3a',r:.5}];
/* bushes: low rounded clumps of three sizes */
const BUSHDEF=[{rx:1,ry:.75,cy:.7},{rx:1.7,ry:.9,cy:.85},{rx:.8,ry:1.4,cy:1.3}];
/* species by setting: 'urban' for streets and parks, 'natural' for wild greenery; the ground decides within natural */
function pickSpecies(x,z,ctx){const r=Math.random();const P=L=>{let a=0;for(const[k,w]of L){a+=w;if(r<a)return SPN[k]}return SPN[L[0][0]]};
  if(ctx==='urban')return P([['jalava',.28],['pihlaja',.18],['tammi',.16],['poppeli',.13],['manty',.1],['koivu',.1],['haapa',.05]]);
  let shore=false;for(let a=0;a<6&&!shore;a++)if(isWater(x+Math.cos(a)*11,z+Math.sin(a)*11))shore=true;
  const h=T(x,z),m=(T(x+14,z)+T(x-14,z)+T(x,z+14)+T(x,z-14))/4,rel=h-m;
  if(shore)return P([['leppa',.33],['paju',.22],['koivu',.15],['tuomi',.1],['manty',.12],['haapa',.08]]);
  if(rel>.6||h>14)return P([['manty',.56],['koivu',.14],['kuusi',.09],['pihlaja',.08],['haapa',.07],['tammi',.06]]);   /* rocky rises */
  if(rel<-.4)return P([['kuusi',.34],['koivu',.18],['haapa',.12],['tuomi',.1],['leppa',.1],['pihlaja',.08],['tammi',.08]]);   /* moist hollows */
  return P([['manty',.26],['kuusi',.2],['koivu',.2],['haapa',.1],['pihlaja',.08],['tammi',.08],['tuomi',.05],['leppa',.03]])}
const BU=[];const BH=TREEMAX>3000?2400:TREEMAX>2000?1500:700;
function buildTreeMeshes(){const leafT=tex(leafCanvas()),needT=tex(needleCanvas());
  const mkI=(g,m,n)=>{const im=new THREE.InstancedMesh(g,m,n);im.count=0;im.castShadow=im.receiveShadow=true;im.frustumCulled=false;scene.add(im);return im};
  for(const S of TREEDEF){const tr=mkI(trunkFor(S),M({map:tex(bark(S.k)),roughness:.95}),TREEMAX);const lc=lin(S.leaf);let cards=null,core=null;
    if(S.spruce){core=mkI(spruceGeo(...S.spruce),M({vertexColors:true,roughness:.95,color:lc}),TREEMAX)}
    else{const c=S.crown();cards=mkI(c.cards,M({map:S.needles?needT:leafT,alphaTest:.5,vertexColors:true,roughness:.9,color:lc.clone().multiplyScalar(1.5)}),TREEMAX);core=mkI(c.core,M({vertexColors:true,roughness:1,color:lc}),TREEMAX)}
    TSP.push({S,tr,cards,core})}
  const bc=lin('#4d7236');TSP.bush=BUSHDEF.map(b=>{const c={cards:crownCards(b.rx,b.ry,b.cy,mobile?22:34),core:coreBlob(b.rx*.75,b.ry*.7,b.cy*.92)};return{cards:mkI(c.cards,M({map:leafT,alphaTest:.5,vertexColors:true,roughness:.9,color:bc.clone().multiplyScalar(1.5)}),BH),core:mkI(c.core,M({vertexColors:true,roughness:1,color:bc}),BH)}});
  treeMeshes=true}
function placeTrees(px,pz){if(!treeMeshes)return;treeC=[px,pz];const near=[];for(const t of RD){const d=(t[0]-px)**2+(t[1]-pz)**2;if(d<520*520)near.push([d,t])}near.sort((a,b)=>a[0]-b[0]);
  const D=new THREE.Object3D(),n=TSP.map(()=>0),tint=new THREE.Color();
  for(const[,t]of near.slice(0,TREEMAX)){const sp=TSP[t[3]]||TSP[0];const i=n[t[3]]++;D.position.set(t[0],T(t[0],t[1])-.05,t[1]);D.rotation.set(0,hash2(t[0],t[1])*6.3,0);D.scale.set(t[2]*(.92+hash2(t[1],t[0]+3)*.16),t[2],t[2]*(.92+hash2(t[0]+5,t[1])*.16));D.updateMatrix();
    tint.setRGB(.82+hash2(t[1],t[0])*.26,.86+hash2(t[0]+1,t[1])*.2,.8+hash2(t[0],t[1]+2)*.24);if(sp.S.berries&&hash2(t[0]+9,t[1])<.4)tint.setRGB(1.25,.82,.62);
    sp.tr.setMatrixAt(i,D.matrix);if(sp.cards){sp.cards.setMatrixAt(i,D.matrix);sp.cards.setColorAt(i,tint)}sp.core.setMatrixAt(i,D.matrix);sp.core.setColorAt(i,tint)}
  TSP.forEach((sp,k)=>{sp.tr.count=n[k];sp.core.count=n[k];if(sp.cards)sp.cards.count=n[k];for(const m of [sp.tr,sp.cards,sp.core]){if(!m)continue;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}});
  /* bushes */
  const nb=[];for(const b of BU){const d=(b[0]-px)**2+(b[1]-pz)**2;if(d<260*260)nb.push([d,b])}nb.sort((a,b)=>a[0]-b[0]);const m=[0,0,0];
  for(const[,b]of nb.slice(0,BH*2)){const v=b[3],i=m[v];if(i>=BH)continue;m[v]++;D.position.set(b[0],T(b[0],b[1])-.1,b[1]);D.rotation.set(0,hash2(b[0],b[1])*6.3,0);D.scale.set(b[2]*(.8+hash2(b[1],b[0])*.4),b[2],b[2]*(.8+hash2(b[0],b[1]+1)*.4));D.updateMatrix();
    tint.setRGB(.7+hash2(b[1]+3,b[0])*.45,.8+hash2(b[0]+4,b[1])*.3,.6+hash2(b[0],b[1]+5)*.4);const B=TSP.bush[v];B.cards.setMatrixAt(i,D.matrix);B.core.setMatrixAt(i,D.matrix);B.cards.setColorAt(i,tint);B.core.setColorAt(i,tint)}
  TSP.bush.forEach((B,v)=>{B.cards.count=B.core.count=m[v];for(const q of [B.cards,B.core]){q.instanceMatrix.needsUpdate=true;if(q.instanceColor)q.instanceColor.needsUpdate=true}})}
