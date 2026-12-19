/* ---------- island ground photos at 5 cm (tools/ortholab): Korkeasaari, Hylkysaari and Mustikkamaa redone from the city's
   2026 leaf-off orthophoto: tree crowns and the shadows of trees and buildings taken out, buildings cut by the game's own city
   model, ground under spruce crowns grown from nearby ground, colours graded to the 2021 summer photo. 102.4 m tiles (2048 px
   on Korkeasaari and Hylkysaari, 1024 px on Mustikkamaa) streamed into one canvas covering 204.8 m round the player; the
   50 cm photo shows beyond it. #nohd turns it off. */
const OHD={on:ORTHO.on&&!/[#&]nohd\b/.test(location.hash),S:204.8,U:uniform(new THREE.Vector4(0,0,1,0)),imgs:new Map(),cx:1e9,cz:1e9,t:0,idx:null,dirty:false};
window.__OHD=OHD;OHD.N=OHD.on?4096:4;OHD.cv=document.createElement('canvas');OHD.cv.width=OHD.cv.height=OHD.N;OHD.cv.getContext('2d');
OHD.tex=new THREE.CanvasTexture(OHD.cv);Object.assign(OHD.tex,{flipY:false,colorSpace:THREE.SRGBColorSpace,wrapS:THREE.ClampToEdgeWrapping,wrapT:THREE.ClampToEdgeWrapping});
async function ohdInit(){if(!OHD.on)return;try{const r=await fetch('data/orthohd/index.json');if(!r.ok)return;OHD.idx=await r.json()}catch(e){return}OHD.tex.anisotropy=maxAniso}
function ohdUpdate(dt){if(!OHD.idx||(OHD.t-=dt)>0)return;OHD.t=.25;const I=OHD.idx,TS=I.tile,S=OHD.S;
  if(Math.hypot(Pl.x-OHD.cx,Pl.z-OHD.cz)<36&&!OHD.dirty)return;
  const step=12.8,cx=Math.round(Pl.x/step)*step,cz=Math.round(Pl.z/step)*step,ox=cx-S/2,oz=cz-S/2;
  const need=I.tiles.filter(q=>q.x0<ox+S&&q.x0+TS>ox&&q.z0<oz+S&&q.z0+TS>oz);
  /* tiles far behind are dropped (a decoded 2048 px tile is 16 MB) */
  for(const[f,im]of OHD.imgs){const q=I.tiles.find(t=>t.f===f);if(q&&Math.hypot(q.x0+TS/2-Pl.x,q.z0+TS/2-Pl.z)>420)OHD.imgs.delete(f)}
  if(!need.length){if(OHD.U.value.w!==0){OHD.U.value.w=0}OHD.cx=cx;OHD.cz=cz;OHD.dirty=false;return}
  let pend=0;for(const q of need)if(!OHD.imgs.has(q.f)){OHD.imgs.set(q.f,null);pend++;const im=new Image();im.onload=()=>{OHD.imgs.set(q.f,im);OHD.dirty=true;OHD.t=0};im.onerror=()=>{};im.src='data/orthohd/'+q.f}
  OHD.dirty=false;const ready=need.filter(q=>OHD.imgs.get(q.f));if(!ready.length)return;
  const g=OHD.cv.getContext('2d'),px=OHD.N/S;g.clearRect(0,0,OHD.N,OHD.N);g.imageSmoothingQuality='high';
  for(const q of ready)g.drawImage(OHD.imgs.get(q.f),(q.x0-ox)*px,(q.z0-oz)*px,TS*px,TS*px);
  OHD.cx=cx;OHD.cz=cz;OHD.tex.needsUpdate=true;
  OHD.U.value.set(ox,oz,S,1)}
/* in the ground shader: the 5 cm photo over the 50 cm one, and how much of it to show (0 = none here) */
function ohdSample(wp){const uh=wp.sub(OHD.U.xy).div(OHD.U.z),hs=texture(OHD.tex,uh),eh=smoothstep(0,.04,TSL.min(TSL.min(uh.x,float(1).sub(uh.x)),TSL.min(uh.y,float(1).sub(uh.y))));return{rgb:hs.rgb,a:hs.a.mul(eh).mul(OHD.U.w)}}
