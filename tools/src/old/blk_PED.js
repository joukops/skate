/* ---------------- people on the pavements: a handful of walkers near you, on footways and sidewalks, turning back at the ends ---------------- */
const PEDW=[],PEDS=[];
const PEDC={j:['#2f3a4a','#7a2b2b','#3f5b3c','#c9c3b5','#1d1d1f','#5b4a8a','#b8862f','#24527a','#8a8f96'],p:['#22262c','#3b4a63','#4a4038','#1a1a1a','#6b6f75']};
function pedSpawn(P0){const near=[];for(const w of PEDW){const p=w.P[(w.P.length/2)|0],d=Math.hypot(p[0]-Pl.x,p[1]-Pl.z);if(d>25&&d<220)near.push(w)}if(!near.length)return false;
  const w=near[(Math.random()*near.length)|0];P0.w=w;P0.s=Math.random()*w.L;P0.dir=Math.random()<.5?1:-1;P0.v=1.05+Math.random()*.45;P0.ph=Math.random()*6;P0.wait=0;P0.p.g.visible=true;return true}
function pedAt(w,s){s=clamp(s,0,w.L);let i=0;while(i<w.S.length-2&&w.S[i+1]<s)i++;const t=(s-w.S[i])/((w.S[i+1]-w.S[i])||1),a=w.P[i],b=w.P[i+1];return[lerp(a[0],b[0],t),lerp(a[1],b[1],t),b[0]-a[0],b[1]-a[1]]}
function pedsUpdate(dt){if(!PEDW.length||state!=='play')return;const N=quality==='ultra'?16:quality==='high'?10:6;
  while(PEDS.length<N){const c=PEDC.j[(Math.random()*PEDC.j.length)|0],q=PEDC.p[(Math.random()*PEDC.p.length)|0],p=person(c,q,null);p.g.scale.setScalar(.92+Math.random()*.12);p.g.visible=false;scene.add(p.g);PEDS.push({p,w:null})}
  for(const P of PEDS){if(!P.w||Math.hypot(P.x-Pl.x,P.z-Pl.z)>260){if(!pedSpawn(P)){P.p.g.visible=false;continue}}
    const close=Math.hypot((P.x||0)-Pl.x,(P.z||0)-Pl.z)<1.6;if(!close){P.s+=P.dir*P.v*dt;P.ph+=dt*Math.PI*2*(.5+.37*P.v)}
    if(P.s>P.w.L-.2||P.s<.2){P.dir=-P.dir;P.s=clamp(P.s,.2,P.w.L-.2)}
    const[x,z,dx,dz]=pedAt(P.w,P.s);const off=P.w.side*.6*P.dir;const l=Math.hypot(dx,dz)||1,ox=-dz/l*off,oz=dx/l*off;P.x=x+ox;P.z=z+oz;
    const y=G(P.x,P.z,(P.y??T(P.x,P.z))+.6);P.y=y;const g=P.p.g;g.position.set(P.x,y+.92*g.scale.y,P.z);g.rotation.set(0,Math.atan2(-dx*P.dir,-dz*P.dir),0);poseWalk(P.p.J,close?0:P.ph,close?0:1)}}
