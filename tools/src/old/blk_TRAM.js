/* ---------------- tram 12: Kalasatama – Korkeasaari – Kruunuvuorenranta on the Kruunusillat track ----------------
   Škoda Transtech Artic XL as used on the Kruunusillat line: about 34.5 m, 2.4 m wide, 3.6 m tall, five articulated sections,
   HSL green lower body, light grey upper body, a black window band, pantograph on the middle section.
   It runs end to end and back, dwelling 14 s at each stop; board it at any stop. */
const TRAM={ready:false,on:false};
function railY(x,z){const L=DH.get(dkey(Math.floor(x/DC),Math.floor(z/DC)));let h=null;
  if(L)for(const[d,k]of L){if(!d.rail)continue;const a=d.pts[k],c=d.pts[k+1],dx=c[0]-a[0],dz=c[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)),px=a[0]+dx*t,pz=a[1]+dz*t;
    if((x-px)**2+(z-pz)**2>(d.w/2+.5)**2)continue;const hh=lerp(d.hs[k],d.hs[k+1],t);if(h===null||hh>h)h=hh}
  return(h===null?T(x,z):h)+.16}
function buildTram(ways){try{
  const pos=new Map(),adj=new Map(),link=(a,b,l)=>{if(!adj.has(a))adj.set(a,[]);adj.get(a).push([b,l])};
  for(const e of ways){const t=e.tags||{};if(!/^(tram|light_rail)$/.test(t.railway||'')||t.service||!e.nodes||!e.geometry||e.nodes.length!==e.geometry.length)continue;
    e.nodes.forEach((n,i)=>{const g=e.geometry[i];if(g)pos.set(n,PJ(g.lat,g.lon))});
    for(let i=0;i<e.nodes.length-1;i++){const a=e.nodes[i],b=e.nodes[i+1];if(!pos.has(a)||!pos.has(b))continue;const l=Math.hypot(pos.get(a)[0]-pos.get(b)[0],pos.get(a)[1]-pos.get(b)[1]);link(a,b,l);link(b,a,l)}}
  if(adj.size<10)return;
  const near=p=>{let b=null,bd=1e18;for(const n of adj.keys()){const q=pos.get(n),d=(q[0]-p[0])**2+(q[1]-p[1])**2;if(d<bd){bd=d;b=n}}return b};
  const route=(a,b)=>{const D=new Map([[a,0]]),pr=new Map(),H=[[0,a]],pop2=()=>{let bi=0;for(let i=1;i<H.length;i++)if(H[i][0]<H[bi][0])bi=i;const v=H[bi];H[bi]=H[H.length-1];H.pop();return v};
    while(H.length){const[c,n]=pop2();if(n===b)break;if(c>D.get(n))continue;for(const[m,l]of adj.get(n)||[]){if(c+l<(D.get(m)??1e18)){D.set(m,c+l);pr.set(m,n);H.push([c+l,m])}}}
    if(!pr.has(b))return null;const P=[b];while(P[P.length-1]!==a)P.push(pr.get(P[P.length-1]));return P.reverse().map(n=>pos.get(n))};
  /* stops: platform positions from OSM; Kalasatama at the Sompasaari end of the line */
  const STOPS=[['Kalasatama',[30,718]],['Korkeasaari',[318,870]],['Kruunuvuori',[2151,1748]],['Hopealaakso',[2440,1769]],['Haakoninlahdenpuisto',[2341,2127]]];
  let P=[];for(let i=0;i<STOPS.length-1;i++){const seg=route(near(STOPS[i][1]),near(STOPS[i+1][1]));if(!seg){console.warn('tram: no track',STOPS[i][0]);return}if(P.length)seg.shift();P=P.concat(seg)}
  /* lead-in and tail beyond the end stops so the whole tram stays on track */
  const ext=(a,b,d)=>[a[0]+(a[0]-b[0])/(Math.hypot(a[0]-b[0],a[1]-b[1])||1)*d,a[1]+(a[1]-b[1])/(Math.hypot(a[0]-b[0],a[1]-b[1])||1)*d];
  P=[ext(P[0],P[1],25),...P,ext(P[P.length-1],P[P.length-2],25)];
  P=dens(P,2);const S=[0];for(let i=1;i<P.length;i++)S.push(S[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  const Y=P.map(p=>railY(p[0],p[1]));
  const stopS=STOPS.map(([,q])=>{let bi=0,bd=1e18;P.forEach((p,i)=>{const d=(p[0]-q[0])**2+(p[1]-q[1])**2;if(d<bd){bd=d;bi=i}});return S[bi]});
  const at=s=>{s=clamp(s,0,S[S.length-1]);let lo=0,hi=S.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(S[m]>s)hi=m;else lo=m}const t=(s-S[lo])/((S[hi]-S[lo])||1);return[lerp(P[lo][0],P[hi][0],t),lerp(Y[lo],Y[hi],t),lerp(P[lo][1],P[hi][1],t)]};
  /* ---- the Artic XL ---- */
  const green=M({color:lin('#2f9a4a'),roughness:.4,metalness:.1}),grey=M({color:lin('#d9dcd8'),roughness:.45}),band=M({color:lin('#16191b'),roughness:.12,metalness:.4}),
    roof=M({color:lin('#b9bcb8'),roughness:.6}),under=M({color:lin('#2a2c2e'),roughness:.8}),door=M({color:lin('#22252a'),roughness:.2,metalness:.4}),
    pant=M({color:lin('#3a3d40'),roughness:.4,metalness:.7}),lamp=M({color:lin('#fffbe6'),emissive:lin('#fff4d0'),emissiveIntensity:1.5}),red=M({color:lin('#ff2a1a'),emissive:lin('#ff1a0a'),emissiveIntensity:1});
  const cvsMat=(w,h,draw)=>{const c=mk(w,h),g=c.getContext('2d');draw(g);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide})};
  const signM=dest=>cvsMat(512,96,g=>{g.fillStyle='#111';g.fillRect(0,0,512,96);g.fillStyle='#ffb21a';g.font="800 64px 'Inter Tight', sans-serif";g.textBaseline='middle';g.fillText('12',18,50);g.font="600 40px 'Inter Tight', sans-serif";g.fillText(dest,110,50)});
  const sgF=signM('Kruunuvuorenranta'),sgB=signM('Kalasatama'),hsl=cvsMat(256,64,g=>{g.fillStyle='#2f9a4a';g.fillRect(0,0,256,64);g.fillStyle='#fff';g.font="800 44px 'Inter Tight', sans-serif";g.textBaseline='middle';g.fillText('HSL',8,34)});
  const SEC=[6.4,6.4,8.9,6.4,6.4],GAP=.12,LEN=SEC.reduce((a,b)=>a+b)+GAP*4,W=2.4;const secs=[];
  for(let i=0;i<5;i++){const g=new THREE.Group(),l=SEC[i],add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o};
    add(new THREE.BoxGeometry(W,1.05,l),green,0,.95,0);add(new THREE.BoxGeometry(W-.06,.34,l-.1),under,0,.25,0);
    add(new THREE.BoxGeometry(W+.01,1.15,l-.2),band,0,2.05,0);
    const np=Math.max(2,Math.floor(l/1.6));for(let k=0;k<=np;k++)add(new THREE.BoxGeometry(W+.03,1.15,.09),grey,0,2.05,-l/2+.1+k*(l-.2)/np);
    add(new THREE.BoxGeometry(W,.75,l),grey,0,3.0,0);add(new THREE.BoxGeometry(W-.3,.12,l-.1),roof,0,3.43,0);
    for(const sd of [-1,1]){for(const dz of l>7?[-2.2,2.2]:[0])add(new THREE.BoxGeometry(.02,2.1,1.3),door,sd*(W/2+.01),1.45,dz);const h=add(new THREE.PlaneGeometry(.9,.22),hsl,sd*(W/2+.02),.95,l>7?0:1.8);h.rotation.y=sd*Math.PI/2}
    if(i===2){const p=new THREE.Group();p.position.set(0,3.5,0);g.add(p);const a=new THREE.Mesh(new THREE.BoxGeometry(.06,.06,1.6),pant);a.rotation.x=.55;a.position.set(0,.35,.3);p.add(a);
      const b=new THREE.Mesh(new THREE.BoxGeometry(.06,.06,1.6),pant);b.rotation.x=-.55;b.position.set(0,1,.3);p.add(b);const hd=new THREE.Mesh(new THREE.BoxGeometry(1.6,.05,.25),pant);hd.position.set(0,1.38,-.05);p.add(hd)}
    if(i===0||i===4){const sgn=i===4?1:-1;   /* driver's cab: raked black windscreen, green nose, destination sign, lights */
      const ws=new THREE.Mesh(new THREE.BoxGeometry(W-.04,1.5,.9),band);ws.position.set(0,2.1,sgn*(l/2+.4));ws.rotation.x=sgn*.18;g.add(ws);
      const nose=new THREE.Mesh(new THREE.BoxGeometry(W-.04,1.25,1.1),green);nose.position.set(0,.82,sgn*(l/2+.45));g.add(nose);
      const cap=new THREE.Mesh(new THREE.BoxGeometry(W-.04,.7,.8),grey);cap.position.set(0,3.02,sgn*(l/2+.3));g.add(cap);
      const sg=new THREE.Mesh(new THREE.PlaneGeometry(1.9,.36),sgn>0?sgF:sgB);sg.position.set(0,3.05,sgn*(l/2+.71));sg.rotation.y=sgn>0?0:Math.PI;g.add(sg);
      for(const sx of [-.85,.85]){const hl=new THREE.Mesh(new THREE.BoxGeometry(.26,.12,.04),lamp);hl.position.set(sx,.95,sgn*(l/2+1.01));g.add(hl);const tl=new THREE.Mesh(new THREE.BoxGeometry(.12,.1,.04),red);tl.position.set(sx,.72,sgn*(l/2+1.01));g.add(tl)}}
    scene.add(g);secs.push({g,l})}
  const offs=[];{let o=LEN/2;for(let i=0;i<5;i++){offs.push(o-SEC[i]/2);o-=SEC[i]+GAP}offs.reverse()}   /* section 4 leads in the +s direction */
  /* platforms: low concrete platform each side with a glass shelter and the stop name */
  const plat=M({color:lin('#bdbab3'),roughness:.85}),glass=M({color:lin('#c7d4dc'),roughness:.05,metalness:.3,transparent:true,opacity:.35}),post=M({color:lin('#3d4247'),roughness:.4,metalness:.6});
  const STOPX=stopS.map((s,i)=>{const a=at(s-12),b=at(s+12),dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l,nx=-uz,nz=ux,c=at(s);
    const nm=cvsMat(512,80,gg=>{gg.fillStyle='#0a6ac2';gg.fillRect(0,0,512,80);gg.fillStyle='#fff';gg.font="700 44px 'Inter Tight', sans-serif";gg.textBaseline='middle';gg.fillText(STOPS[i][0],18,42);gg.fillStyle='#ffb21a';gg.fillText('12',440,42)});
    for(const sd of [-1,1]){const g=new THREE.Group(),px=c[0]+nx*sd*2.75,pz=c[2]+nz*sd*2.75;g.position.set(px,c[1]-.16,pz);g.rotation.y=Math.atan2(ux,uz);scene.add(g);
      const pl=new THREE.Mesh(new THREE.BoxGeometry(2.6,.3,36),plat);pl.position.y=.15;pl.receiveShadow=true;g.add(pl);
      const sh=new THREE.Group();sh.position.set(sd*.55,.3,4);g.add(sh);for(const z of [-2,2]){const p=new THREE.Mesh(new THREE.BoxGeometry(.08,2.5,.08),post);p.position.set(sd*.7,1.25,z);sh.add(p)}
      const bk=new THREE.Mesh(new THREE.BoxGeometry(.03,2.1,4),glass);bk.position.set(sd*.72,1.2,0);sh.add(bk);const rf=new THREE.Mesh(new THREE.BoxGeometry(1.7,.08,4.4),post);rf.position.y=2.55;sh.add(rf);
      const ns=new THREE.Mesh(new THREE.PlaneGeometry(2.2,.34),nm);ns.position.set(sd*.7,2.9,0);ns.rotation.y=Math.PI/2;sh.add(ns);
      addDeck([[px-ux*18,pz-uz*18],[px+ux*18,pz+uz*18]],[c[1]+.14,c[1]+.14],2.6,STOPS[i][0]+' tram stop')}
    return{x:c[0],z:c[2],nx,nz,name:STOPS[i][0]}});
  Object.assign(TRAM,{secs,offs,at,stopS,STOPX,s:stopS[0],dir:1,v:0,state:'dwell',dwell:8,at_:0,next:1,ready:true});
  SPOTS.push({id:'tram',n:'Tram 12',s:'Kalasatama stop — ride to Korkeasaari and Kruunuvuorenranta',x:STOPX[0].x+STOPX[0].nx*3,z:STOPX[0].z+STOPX[0].nz*3,r:12});
  tramPlace()}catch(e){console.warn('tram',e)}}
function tramPlace(){const R=TRAM;for(let i=0;i<5;i++){const c=R.s+R.dir*R.offs[i]*1,a=R.at(c-R.secs[i].l*.45),b=R.at(c+R.secs[i].l*.45),g=R.secs[i].g;
    g.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);g.rotation.set(0,0,0);const f=R.dir>0?b:a;g.lookAt(f[0],(a[1]+b[1])/2,f[2])}}
function tramUpdate(dt){const R=TRAM;if(!R.ready)return;
  if(R.state==='dwell'){R.dwell-=dt;if(R.dwell<=0){if(R.next>=R.stopS.length||R.next<0){R.dir=-R.dir;R.next=R.at_+R.dir}R.state='run'}}
  else{const tgt=R.stopS[R.next],rem=(tgt-R.s)*R.dir;R.v=Math.min(13.9,R.v+dt*1.1,Math.sqrt(Math.max(0,2*rem))+.2);R.s+=R.dir*Math.min(R.v*dt,Math.max(0,rem));
    if(rem<=.05){R.s=tgt;R.v=0;R.state='dwell';R.dwell=14;R.at_=R.next;R.next+=R.dir;if(R.on&&R.leave)tramOff(R.at_);else if(R.on)pop(R.STOPX[R.at_].name)}}
  tramPlace();
  const btn=$('tramBtn');if(!btn)return;let show=false;
  if(R.on){show=true;const nx=R.STOPX[R.next]||R.STOPX[R.at_];btn.textContent=R.state==='dwell'?'Get off · '+R.STOPX[R.at_].name:(R.leave?'Getting off at '+nx.name:'Get off at '+nx.name)}
  else if(R.state==='dwell'&&state==='play'&&FERRY.state!=='helm'){const m=R.secs[2].g.position;if(Math.hypot(Pl.x-m.x,Pl.z-m.z)<22){show=true;btn.textContent='🚋 Board tram 12'}}
  btn.style.display=show?'block':'none'}
function tramBoard(){const R=TRAM;if(R.on){if(R.state==='dwell')tramOff(R.at_);else R.leave=true;return}R.on=true;R.leave=false;sk.visible=false;const toEnd=R.next>=R.stopS.length||R.next<0?-R.dir:R.dir;pop('Tram 12 → '+(toEnd>0?'Kruunuvuorenranta':'Kalasatama'))}
function tramOff(i){const R=TRAM,s=R.STOPX[i];R.on=false;R.leave=false;sk.visible=true;teleport(s.x+s.nx*2.8,s.z+s.nz*2.8,Pl.yaw);pop(s.name)}
function tramCam(){const R=TRAM;if(!R.on)return;const m=R.secs[2].g,f=new THREE.Vector3(0,0,1).applyQuaternion(m.quaternion),r=new THREE.Vector3(f.z,0,-f.x);   /* window seat in the middle section */
  Pl.x=m.position.x;Pl.z=m.position.z;camera.position.set(m.position.x+r.x*.6,m.position.y+1.9,m.position.z+r.z*.6);camera.lookAt(m.position.x+r.x*30+f.x*14,m.position.y+1.5,m.position.z+r.z*30+f.z*14)}
