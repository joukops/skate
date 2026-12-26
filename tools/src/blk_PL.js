/* ---------------- garden and woodland plants: lilac, rhododendron, ferns; rowan flowers and berries (//@PL) ----------------
   After reference photos from Finland (iNaturalist CC BY / CC0, Commons: Haaga rhododendron park; project files plants/):
   - lilac (syreeni, Syringa vulgaris): a tall multi-stemmed shrub 2.5-4 m, upright grey stems fanning out, mid-green heart-shaped
     leaves, upright cone panicles 15-20 cm at the shoot tips: pale lilac, deep purple or white. Hedges and old garden clumps.
   - rhododendron (alppiruusu, the hardy Helsinki hybrids): dense rounded shrubs 1-2 m, glossy dark leaves in whorls at the shoot
     ends, round trusses of funnel flowers 12-15 cm: magenta, pink, lavender, white, a few yellow-orange azaleas. In groups, in
     the light shade of pines (Haaga).
   - ferns: ostrich fern (kotkansiipi) as an upright shuttlecock of fronds widest above the middle; lady and male fern
     (hiirenporras, kivikkoalvejuuri) as a looser spreading rosette with arching fronds. Shady woods, moist hollows, by rocks.
   - rowan (pihlaja): flat cream flower corymbs, then clusters of berries, green-yellow in July, orange-red from August.
   Seasons follow MONTH() (the game's default is the last week of May). As asked (Jouko 2026-12-13), lilac, rhododendron and
   rowan already bloom in late May (really early-mid June). Ferns brown in October-November and are gone December-March.
   Three detail steps like the trees: full models close by, a card subset further out, low blobs far away (shrubs only). */
//@PLMODELS
const PLNV=mobile?3:4,PLK=['lilac','rhodo','fern','mustikka','puolukka'];   /* kinds 2 and up are ground plants: leaves only, near and medium detail */
const PLS={built:false,L:[],season:null,near:null,mid:null,far:null};
function plSeason(){const m=MONTH();return{m,
  lilac:m>=4&&m<=5,rhodo:m>=4&&m<=5,   /* bloom from late May (a little early, on purpose) through June */
  fern:m>=4&&m<=10,fernCol:m===4?'#93bd42':m<=7?'#79a848':m===8?'#a3a04a':'#8a5a30',fernH:m===4?.85:1,
  /* bilberry: leaves out in May (fresh light green), flowers hidden under them, berries ripe July-August, the leaves turn red in
     September-October and fall; the green twigs stand bare through the winter. Lingonberry: evergreen; pale pink bells in June, red
     berries from August, many still on in October. */
  mustikka:true,muLeaf:m>=4&&m<=9,muCol:m===4?['#6fa23e','#86b64c']:m<=7?['#39692c','#4a7d33']:m===8?['#7f7030','#96482c']:['#8c3426','#a25a2c'],muBerry:m===6||m===7,
  puolukka:true,puFlower:m===5,puBerry:m>=7&&m<=9?1:m===10||m===11?.3:0,
  rowan:m>=4&&m<=5?'flower':m===6?'unripe':m>=7&&m<=10?'ripe':m===11||m===0?'late':null}}
/* one card: centre c, half-width vector a, half-height vector b, both faces (12 vertices, the trees' card layout) */
function plCard(A,c,a,b,n,ao,uv){const u0=uv?uv[0]:0,v0=uv?uv[1]:0,u1=uv?uv[2]:1,v1=uv?uv[3]:1,
  P=[[c.x-a.x-b.x,c.y-a.y-b.y,c.z-a.z-b.z],[c.x+a.x-b.x,c.y+a.y-b.y,c.z+a.z-b.z],[c.x+a.x+b.x,c.y+a.y+b.y,c.z+a.z+b.z],[c.x-a.x+b.x,c.y-a.y+b.y,c.z-a.z+b.z]],UV=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
  for(const t of [0,1,2,0,2,3,0,2,1,0,3,2]){A.P.push(...P[t]);A.N.push(n.x,n.y,n.z);A.U.push(...UV[t]);A.C.push(ao,ao,ao)}}
function plGeo(A){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(A.N,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(A.U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(A.C,3));return g}
const plV=(x,y,z)=>new THREE.Vector3(x,y,z);
/* a card facing roughly along dir (random roll and tilt): returns its half axes */
function plAxes(dir,w,h,tilt){const q=new THREE.Quaternion().setFromUnitVectors(plV(0,0,1),dir.clone().normalize()),r=new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(-tilt,tilt),rnd(-tilt,tilt),rnd(0,6.3)));q.multiply(r);
  return[plV(w/2,0,0).applyQuaternion(q),plV(0,h/2,0).applyQuaternion(q)]}
function plCyl(W,a,b,r0,r1,s){const d=new THREE.Vector3().subVectors(b,a),L=d.length();if(L<.03)return;const g=new THREE.CylinderGeometry(r1,r0,L,s,1,true);g.translate(0,L/2,0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(plV(0,1,0),d.normalize()));g.translate(a.x,a.y,a.z);W.push(g)}
/* ---- textures: light and nearly neutral, the material (and per-plant instance colour) tints them, as for the tree leaves ---- */
function plLilacLeafC(){const c=mk(256,256),g=c.getContext('2d');
  for(let i=0;i<30;i++){g.strokeStyle='rgba(95,85,70,.8)';g.lineWidth=1.5;const x=rnd(20,236),y=rnd(20,236),a=rnd(0,6.3),l=rnd(20,50);g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
  for(let i=0;i<150;i++){const a=rnd(0,6.3),rr=Math.sqrt(Math.random())*108,x=128+Math.cos(a)*rr,y=128+Math.sin(a)*rr,r=rnd(11,19),l=rnd(.6,1),sh=rnd(-.05,.05);g.save();g.translate(x,y);g.rotate(rnd(0,6.3));
    g.fillStyle=`rgb(${(255*l*(.78+sh))|0},${(255*l)|0},${(255*l*(.6-sh))|0})`;g.beginPath();g.moveTo(0,-r*1.15);g.bezierCurveTo(r*.55,-r*.55,r*.85,r*.05,r*.45,r*.55);g.quadraticCurveTo(r*.18,r*.75,0,r*.48);g.quadraticCurveTo(-r*.18,r*.75,-r*.45,r*.55);g.bezierCurveTo(-r*.85,r*.05,-r*.55,-r*.55,0,-r*1.15);g.fill();   /* heart-shaped, pointed */
    g.strokeStyle='rgba(80,95,55,.35)';g.lineWidth=1;g.beginPath();g.moveTo(0,r*.48);g.lineTo(0,-r);g.stroke();g.restore()}return c}
function plRhodoLeafC(){const c=mk(256,256),g=c.getContext('2d');
  for(let k=0;k<9;k++){const cx=rnd(50,206),cy=rnd(50,206),n=Math.round(rnd(7,10)),a0=rnd(0,6.3);   /* whorls of long glossy leaves at the shoot ends */
    for(let i=0;i<n;i++){const a=a0+i/n*6.283+rnd(-.2,.2),L=rnd(38,56),w=rnd(11,15),l=rnd(.55,1);g.save();g.translate(cx,cy);g.rotate(a);
      g.fillStyle=`rgb(${(255*l*.8)|0},${(255*l)|0},${(255*l*.7)|0})`;g.beginPath();g.ellipse(L*.55,0,L*.52,w/2,0,0,7);g.fill();
      g.fillStyle='rgba(235,255,215,.16)';g.beginPath();g.ellipse(L*.5,-w*.15,L*.35,w*.13,0,0,7);g.fill();   /* the shine */
      g.strokeStyle='rgba(225,235,200,.55)';g.lineWidth=1.2;g.beginPath();g.moveTo(4,0);g.lineTo(L,0);g.stroke();g.restore()}}return c}
function plPanicleC(){const c=mk(128,256),g=c.getContext('2d');g.strokeStyle='rgba(110,120,70,.9)';g.lineWidth=3;g.beginPath();g.moveTo(64,256);g.lineTo(64,40);g.stroke();
  for(let i=0;i<520;i++){const t=Math.pow(Math.random(),.8),y=236-t*218,w=46*Math.pow(1-t,.75)*(.75+.25*Math.sin(t*19)),x=64+rnd(-1,1)*w,l=rnd(.62,1)*(1-.25*Math.abs(x-64)/50),r=rnd(3.5,5.5);   /* a cone of four-petalled florets */
    g.fillStyle=`rgb(${(255*l)|0},${(250*l)|0},${(255*l)|0})`;for(let p=0;p<4;p++){const a=p*1.571+rnd(0,.5);g.beginPath();g.ellipse(x+Math.cos(a)*r*.55,y+Math.sin(a)*r*.55,r*.55,r*.38,a,0,7);g.fill()}
    g.fillStyle=`rgba(${(200*l)|0},${(190*l)|0},${(210*l)|0},.8)`;g.beginPath();g.arc(x,y,1.1,0,7);g.fill()}return c}
function plTrussC(){const c=mk(128,128),g=c.getContext('2d');const fl=[];for(let i=0;i<13;i++){const a=rnd(0,6.3),r=Math.sqrt(Math.random())*36;fl.push([64+Math.cos(a)*r*1.1,66+Math.sin(a)*r*.85,rnd(15,20)])}fl.sort((a,b)=>a[1]-b[1]);
  for(const[x,y,r]of fl){const l=rnd(.72,1);g.fillStyle=`rgb(${(255*l)|0},${(248*l)|0},${(252*l)|0})`;g.beginPath();for(let p=0;p<5;p++){const a=p/5*6.283-1.57;g.ellipse(x+Math.cos(a)*r*.45,y+Math.sin(a)*r*.45,r*.5,r*.38,a,0,7)}g.fill();   /* five-lobed funnel */
    g.fillStyle=`rgba(${(150*l)|0},${(120*l)|0},${(140*l)|0},.55)`;g.beginPath();g.arc(x,y,r*.28,0,7);g.fill();g.fillStyle='rgba(90,40,60,.45)';for(let s=0;s<4;s++){g.beginPath();g.arc(x+rnd(-4,4),y-r*.35+rnd(-3,3),1.3,0,7);g.fill()}}   /* throat and the spots on the upper lobe */
  return c}
function plFrondC(){const c=mk(256,512),g=c.getContext('2d');
  /* left half: ostrich fern (widest well above the middle, tapering to a long narrow base); right half: lady/male fern (widest low, long tip) */
  for(const[x0,env]of [[64,t=>t<.08?0:Math.pow(Math.sin(Math.min(1,(t-.08)/.92)*Math.PI*.5+.0),1)*Math.pow(Math.max(0,1-Math.pow((t-.68)/.36,2)),.6)],[192,t=>t<.12?0:Math.pow(Math.max(0,1-Math.pow((t-.42)/.62,2)),.75)]]){
    g.strokeStyle='rgb(170,190,120)';g.lineWidth=3.2;g.beginPath();g.moveTo(x0,510);g.lineTo(x0,6);g.stroke();
    for(let t=.06;t<.99;t+=.027){const y=510-t*504,L=env(t)*60;if(L<3)continue;for(const sd of [-1,1]){const l=rnd(.7,1),hw=Math.min(4.2,1.6+L*.07);g.fillStyle=`rgb(${(220*l)|0},${(255*l)|0},${(170*l)|0})`;g.save();g.translate(x0,y+sd*2);g.rotate(sd*(1.2-t*.25));   /* a pinna: a narrow tapering strip with rounded lobes, gaps between pinnae */
      g.beginPath();g.moveTo(-hw,0);g.lineTo(-.6,-L);g.lineTo(.6,-L);g.lineTo(hw,0);g.fill();for(let k=.1;k<.9;k+=.16){const r=hw*(1-k*.7);g.beginPath();g.arc(-hw*.9*(1-k),-L*k,r*.8,0,7);g.arc(hw*.9*(1-k),-L*k-2,r*.8,0,7);g.fill()}g.restore()}}}return c}
function plCorymbC(){const c=mk(128,128),g=c.getContext('2d');g.strokeStyle='rgba(120,130,80,.85)';g.lineWidth=1.6;for(let i=0;i<9;i++){g.beginPath();g.moveTo(64,124);g.lineTo(64+rnd(-44,44),72+rnd(-10,8));g.stroke()}
  for(let i=0;i<420;i++){const a=rnd(0,6.3),r=Math.sqrt(Math.random()),x=64+Math.cos(a)*r*56,y=64+Math.sin(a)*r*26-(1-r*r)*10,l=rnd(.75,1);g.fillStyle=`rgb(${(255*l)|0},${(252*l)|0},${(238*l)|0})`;g.beginPath();g.arc(x,y,rnd(2,3.2),0,7);g.fill()}   /* a flat dome of tiny cream florets */
  return c}
/* a rowan bunch after the close-up photos (refs/pihlaja.json, autumn "flower" views): 40-60 round berries about 9 mm packed into a
   heavy dome on forking orange-brown stalks, each berry with a highlight up left and the small dark star of the calyx at its tip.
   Drawn in greys so the season can tint it (green-yellow unripe, scarlet ripe, dark red late). */
function plBerryC(){const c=mk(256,256),g=c.getContext('2d');g.lineCap='round';
  g.strokeStyle='rgba(150,120,90,.95)';g.lineWidth=5;g.beginPath();g.moveTo(128,4);g.lineTo(128,52);g.stroke();g.lineWidth=3;for(let i=0;i<9;i++){const x=128+rnd(-80,80),y=rnd(84,150);g.beginPath();g.moveTo(128,rnd(30,54));g.quadraticCurveTo(128+(x-128)*.5,56,x,y);g.stroke()}
  const B=[];for(let i=0;i<54;i++){const a=rnd(0,6.3),r=Math.pow(Math.random(),.6);B.push([128+Math.cos(a)*r*92,150+Math.sin(a)*r*64+(1-r)*-6,rnd(15,19)])}B.sort((a,b)=>a[1]-b[1]);   /* a wide hanging dome, the lower berries in front */
  for(const[x,y,r]of B){const sh=rnd(.82,1),gr=g.createRadialGradient(x-r*.35,y-r*.38,r*.08,x,y,r);gr.addColorStop(0,'rgb(255,236,226)');gr.addColorStop(.14,`rgb(${196*sh|0},${180*sh|0},${174*sh|0})`);gr.addColorStop(.7,`rgb(${150*sh|0},${134*sh|0},${128*sh|0})`);gr.addColorStop(1,`rgb(${78*sh|0},${62*sh|0},${58*sh|0})`);   /* mid greys: lighter ones bleached to pink in the sun */
    g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle='rgba(40,26,22,.8)';const cx=x+r*.22,cy=y+r*.5;for(let k=0;k<5;k++){const a=k*1.2566+.3;g.beginPath();g.ellipse(cx+Math.cos(a)*2.4,cy+Math.sin(a)*2.4,2.6,1.2,a,0,7);g.fill()}}return c}
/* ---- models ---- */
function lilacModel(){const H=rnd(2.5,3.6),R=rnd(1,1.5),L={P:[],N:[],U:[],C:[]},F={P:[],N:[],U:[],C:[]},W=[],tips=[];
  const ns=Math.round(rnd(6,10));
  for(let i=0;i<ns;i++){const a=i/ns*6.283+rnd(-.3,.3),b=plV(Math.cos(a)*rnd(0,.22),0,Math.sin(a)*rnd(0,.22)),k=rnd(.45,1),t=plV(Math.cos(a)*R*k,H*rnd(.72,1),Math.sin(a)*R*k),m=b.clone().lerp(t,.5).add(plV(rnd(-.15,.15),0,rnd(-.15,.15)));
    plCyl(W,b,m,.045,.035,5);plCyl(W,m,t,.035,.016,4);tips.push(t);
    for(let j=0;j<2;j++){const aa=a+rnd(-.9,.9),e=m.clone().lerp(t,rnd(.2,.6)),t2=e.clone().add(plV(Math.cos(aa)*R*rnd(.3,.55),H*rnd(.12,.3),Math.sin(aa)*R*rnd(.3,.55)));plCyl(W,e,t2,.022,.01,3);tips.push(t2)}}
  const cy=H*.6,nrm=p=>plV(p.x/R,(p.y-cy)/H*1.4+.45,p.z/R).normalize();
  for(let i=0;i<ns;i++){const t=tips[i*3];for(let y=H*.22;y<t.y-.3;y+=rnd(.28,.42)){const f=y/t.y,p=plV(t.x*f+rnd(-.35,.35),y,t.z*f+rnd(-.35,.35));for(let j=0;j<2;j++){const[a,b]=plAxes(plV(rnd(-1,1),rnd(-.3,.8),rnd(-1,1)),rnd(.55,.8),rnd(.55,.8),.3);plCard(L,p.clone().add(plV(rnd(-.2,.2),rnd(-.1,.1),rnd(-.2,.2))),a,b,nrm(p),.45+.55*smooth(p.y/H))}}}   /* leafy right down the stems */
  for(const t of tips){for(let j=0;j<4;j++){const p=t.clone().add(plV(rnd(-.4,.4),rnd(-.55,.1),rnd(-.4,.4)));const[a,b]=plAxes(plV(rnd(-1,1),rnd(-.4,1),rnd(-1,1)),rnd(.6,.85),rnd(.6,.85),.3);plCard(L,p,a,b,nrm(p),.5+.5*smooth(p.y/H))}
    for(let j=0;j<(Math.random()<.6?2:1);j++){const s=rnd(.8,1.2),p=t.clone().add(plV(rnd(-.12,.12),.12*s+j*.05,rnd(-.12,.12))),o=plV(p.x,0,p.z).normalize().multiplyScalar(rnd(0,.45)),up=plV(o.x,1,o.z).normalize(),
      s0=plV(-up.y,up.x,0).normalize(),ax=plV(Math.cos(rnd(0,6.3)),0,Math.sin(rnd(0,6.3))),a1=ax.clone().sub(up.clone().multiplyScalar(ax.dot(up))).normalize(),a2=new THREE.Vector3().crossVectors(up,a1);
      for(const av of [a1,a2])plCard(F,p.clone().addScaledVector(up,.16*s),av.clone().multiplyScalar(.11*s),up.clone().multiplyScalar(.17*s),plV(p.x,.8,p.z).normalize(),1)}}
  return{leaf:plGeo(L),flow:plGeo(F),wood:mergeGs(W),H,R}}
function rhodoModel(){const H=rnd(1.3,2.3),R=rnd(1,1.6),cy=H*.5,ry=H*.5,L={P:[],N:[],U:[],C:[]},F={P:[],N:[],U:[],C:[]},W=[];
  for(let i=0;i<5;i++){const a=i/5*6.283+rnd(-.4,.4);plCyl(W,plV(rnd(-.1,.1),0,rnd(-.1,.1)),plV(Math.cos(a)*R*.5,H*.45,Math.sin(a)*R*.5),.035,.02,4)}
  const sp=(rmin,rmax,ymin)=>{let d;do{d=plV(rnd(-1,1),rnd(ymin,1),rnd(-1,1))}while(d.lengthSq()>1||d.lengthSq()<.2);d.normalize();const k=rnd(rmin,rmax);return{d,p:plV(d.x*R*k,Math.max(.08,cy+d.y*ry*k),d.z*R*k)}};
  const nl=UL?64:FA?40:52;for(let i=0;i<nl;i++){const{d,p}=sp(.72,1,-.6);const[a,b]=plAxes(d,rnd(.48,.62),rnd(.48,.62),.55);plCard(L,p,a,b,plV(d.x,d.y*.7+.45,d.z).normalize(),.45+.55*smooth(p.y/H))}
  const nf=Math.round(rnd(60,90));for(let i=0;i<nf;i++){const{d,p}=sp(.98,1.06,-.2),s=rnd(.85,1.15),up=plV(d.x*.5,1,d.z*.5).normalize(),ax=plV(-d.z,0,d.x).normalize(),az=new THREE.Vector3().crossVectors(ax,up);
    plCard(F,p.clone().addScaledVector(up,.06*s),ax.clone().multiplyScalar(.17*s),up.clone().multiplyScalar(.15*s),d,1);plCard(F,p.clone().addScaledVector(up,.06*s),az.clone().multiplyScalar(.17*s),up.clone().multiplyScalar(.15*s),d,1);
    plCard(F,p.clone().addScaledVector(up,.15*s),ax.clone().multiplyScalar(.16*s),az.clone().multiplyScalar(.16*s),up,1)}   /* two crossed cards and one on top: round from every side */
  return{leaf:plGeo(L),flow:plGeo(F),wood:mergeGs(W),core:coreBlob(R*.8,ry*.78,cy*.95),H,R}}
function fernModel(v,seg,every){const may=plSeason().m===4,lady=v%2===1,n=Math.round(lady?rnd(5,9):rnd(8,12)),A={P:[],N:[],U:[],C:[]},S=seg||5,u0=lady?.5:0,u1=lady?1:.5;
  for(let i=0;i<n;i++){if(every&&i%every)continue;const az=i/n*6.283+rnd(-.25,.25),Lf=lady?rnd(.6,1):may?rnd(.8,1.2):rnd(1,1.5)   /* summer photos: an open funnel of long fronds, the tips arching over to level */,w=Lf*(lady?.5:.42),e0=lady?rnd(.75,1.15)+(may?.15:0):may?rnd(1.3,1.48):rnd(1.15,1.38),bend=(lady?rnd(.13,.2):may?rnd(.03,.08):rnd(.12,.2))*5/S   /* the ostrich fern in May (spring photos): a tight upright shuttlecock, the fronds at 75-85 degrees and barely arching yet */   /* lady fern: fronds rise at 50-70 degrees and arch over; they lay too flat on the ground */,
      h=plV(Math.cos(az),0,Math.sin(az)),lat=plV(-h.z,0,h.x),roll=rnd(-.35,.35),pts=[];let p=plV(h.x*.04,0,h.z*.04),e=e0;
    for(let s=0;s<=S;s++){pts.push(p.clone());const dl=Lf/S;p=p.clone().add(plV(h.x*Math.cos(e)*dl,Math.sin(e)*dl,h.z*Math.cos(e)*dl));e-=bend}
    for(let s=0;s<S;s++){const a=pts[s],b=pts[s+1],tg=b.clone().sub(a).normalize(),l=lat.clone().applyAxisAngle(tg,roll),nn=new THREE.Vector3().crossVectors(l,tg).normalize();if(nn.y<0)nn.negate();nn.add(plV(0,.8,0)).normalize();
      const va=s/S,vb=(s+1)/S,ao0=.55+.45*va,ao1=.55+.45*vb,Q=[[a,-1,va,ao0],[a,1,va,ao0],[b,1,vb,ao1],[b,-1,vb,ao1]].map(([q,sd,vv,ao])=>[q.x+l.x*sd*w/2,q.y+l.y*sd*w/2,q.z+l.z*sd*w/2,sd<0?u0:u1,vv,ao]);
      for(const t of [0,1,2,0,2,3,0,2,1,0,3,2]){const q=Q[t];A.P.push(q[0],q[1],q[2]);A.N.push(nn.x,nn.y,nn.z);A.U.push(q[3],q[4]);A.C.push(q[5],q[5],q[5])}}}
  /* ostrich fern: last year's fertile fronds stand in the middle of the crown all year, stiff, narrow and dark brown, half the height
     (in nearly every spring photo); the vertex colour turns the green material brown */
  if(!lady&&!every){const nf=2+((Math.random()*3)|0);for(let i=0;i<nf;i++){const az=rnd(0,6.3),Lf=rnd(.4,.6),w=Lf*.2,el=rnd(1.3,1.5),h=plV(Math.cos(az),0,Math.sin(az)),lat=plV(-h.z,0,h.x),a=plV(h.x*.03,0,h.z*.03),b=a.clone().add(plV(h.x*Math.cos(el)*Lf,Math.sin(el)*Lf,h.z*Math.cos(el)*Lf)),
      Q=[[a,-1,.25],[a,1,.25],[b,1,1],[b,-1,1]].map(([q,sd,vv])=>[q.x+lat.x*sd*w/2,q.y,q.z+lat.z*sd*w/2,sd<0?.1:.4,vv]);
      for(const t of [0,1,2,0,2,3,0,2,1,0,3,2]){const q=Q[t];A.P.push(q[0],q[1],q[2]);A.N.push(0,1,0);A.U.push(q[3],q[4]);A.C.push(.5,.13,.28)}}}
  return plGeo(A)}
/* ---- bilberry (mustikka, Vaccinium myrtillus) and lingonberry (puolukka, V. vitis-idaea): the dwarf shrubs of the forest floor ----
   After reference photos (iNaturalist, Finland and the Nordic countries; refs/mustikka.json, refs/puolukka.json). Bilberry: 15-35 cm,
   bright green angled twigs branching like little trees, thin oval finely toothed light green leaves 1-2 cm, single blue-black berries
   with a pale bloom; in carpets under spruce and in mixed woods. Lingonberry: 5-20 cm, upright stems crowded with thick glossy dark
   leaves 1-2 cm with rolled edges, a drooping bunch of bright red berries at the tip; drier, lighter ground under pines, rock edges.
   A patch is a few flat "canopy" tiles seen from above plus upright sprig cards, so it reads both looking down and from the side.
   Texture: left half sprigs from the side, right half the canopy from above; painted in the season's own colours (the material is white). */
function plBerryShrubC(kind,S){const c=mk(512,256),g=c.getContext('2d'),mu=kind==='mustikka',lc=mu?S.muCol:['#27481f','#33592a'],hasLeaf=mu?S.muLeaf:true,
    sh=(hex,l)=>{const q=parseInt(hex.slice(1),16);return`rgb(${Math.min(255,((q>>16)&255)*l)|0},${Math.min(255,((q>>8)&255)*l)|0},${Math.min(255,(q&255)*l)|0})`},
    leaf=(x,y,a,L,W,l)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=sh(lc[Math.random()<.3?1:0],l);g.beginPath();g.ellipse(0,-L/2,W/2,L/2,0,0,7);g.fill();
      if(!mu){g.strokeStyle='rgba(150,180,120,.35)';g.lineWidth=1;g.beginPath();g.moveTo(0,0);g.lineTo(0,-L);g.stroke()}g.restore()},
    berry=(x,y,r)=>{if(mu){g.fillStyle='#232a44';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle='rgba(120,135,180,.55)';g.beginPath();g.arc(x-r*.25,y-r*.25,r*.6,0,7);g.fill();g.fillStyle='#161a2c';g.beginPath();g.arc(x+r*.2,y+r*.3,r*.28,0,7);g.fill()}
      else{g.fillStyle='#9c1218';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle='rgba(255,150,140,.45)';g.beginPath();g.arc(x-r*.3,y-r*.3,r*.25,0,7);g.fill()}},
    bell=(x,y,r)=>{g.fillStyle='#f3d9dc';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle='#e7b3bd';g.beginPath();g.arc(x,y+r*.4,r*.5,0,7);g.fill()};
  /* sprigs from the side (256 px = the card's height: 30 cm bilberry, 17 cm lingonberry) */
  if(mu){const twig=(x,y,a,len,w,d)=>{const n=Math.max(2,Math.round(len/13));let px=x,py=y,an=a;for(let i=0;i<n;i++){const nx=px+Math.sin(an)*13,ny=py-Math.cos(an)*13;g.strokeStyle=sh('#6f9a3e',rnd(.8,1.05));g.lineWidth=w;g.beginPath();g.moveTo(px,py);g.lineTo(nx,ny);g.stroke();
          if(hasLeaf&&d>0||hasLeaf&&i>n*.4){const sd=i%2?1:-1;leaf(nx,ny,an+sd*rnd(.7,1.2),rnd(11,15),rnd(6,8.5),rnd(.82,1.12))}
          if(d<2&&i>0&&Math.random()<(d?.45:.7))twig(nx,ny,an+(i%2?1:-1)*rnd(.45,.85),len*rnd(.42,.6),Math.max(1.1,w*.7),d+1);
          if(S.muBerry&&d>0&&Math.random()<.16)berry(nx+rnd(-4,4),ny+rnd(3,7),rnd(2.6,3.4));px=nx;py=ny;an+=(i%2?1:-1)*rnd(.12,.3)}};
      for(let i=0;i<4;i++)twig(48+i*54+rnd(-8,8),256,rnd(-.22,.22),i%2?rnd(90,160):rnd(170,235),2.6,0)}
  else for(let i=0;i<5;i++){const x0=36+i*46+rnd(-8,8),H=i%2?rnd(100,160):rnd(170,235),lean=rnd(-.22,.22);g.strokeStyle='#6a5a3c';g.lineWidth=3;g.beginPath();g.moveTo(x0,256);g.lineTo(x0+Math.sin(lean)*H,256-Math.cos(lean)*H);g.stroke();
      for(let t=.12;t<1.02;t+=.075){const x=x0+Math.sin(lean)*H*t,y=256-Math.cos(lean)*H*t,sd=Math.round(t/.075)%2?1:-1;leaf(x,y,lean+sd*rnd(.6,1.25),rnd(20,27),rnd(11,14),rnd(.8,1.15)*(t>.8&&S.m===5?1.5:1))}
      const tx=x0+Math.sin(lean)*H,ty=256-Math.cos(lean)*H;if(S.puBerry&&Math.random()<S.puBerry*.5)for(let b=0;b<rnd(3,7);b++)berry(tx+rnd(-11,11),ty+rnd(2,20),rnd(5.2,6.6));if(S.puFlower&&Math.random()<.7)for(let b=0;b<4;b++)bell(tx+rnd(-9,9),ty+rnd(0,12),rnd(3.5,4.6))}
  /* the canopy from above (256 px = 50 cm bilberry, 32 cm lingonberry): leaves thick in the middle, thinning to a ragged edge */
  {const L=mu?[8,5]:[15,9],n=mu?(hasLeaf?1500:0):1050;if(mu&&!hasLeaf){for(let i=0;i<420;i++){const a=rnd(0,6.3),r=Math.sqrt(Math.random())*118,x=384+Math.cos(a)*r,y=128+Math.sin(a)*r,b=rnd(0,6.3);g.strokeStyle=sh('#6f9a3e',rnd(.7,1));g.lineWidth=1.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(b)*rnd(8,20),y+Math.sin(b)*rnd(8,20));g.stroke()}}
    for(let i=0;i<n;i++){const a=rnd(0,6.3),r=Math.pow(Math.random(),.62)*124,x=384+Math.cos(a)*r,y=128+Math.sin(a)*r;if(x<262||x>506||y<6||y>250)continue;leaf(x,y,rnd(0,6.3),L[0]*rnd(.8,1.2),L[1]*rnd(.8,1.2),rnd(.8,1.15)*(i/n<.45?.5:1))}
    const nb=mu?(S.muBerry?46:0):Math.round(9*S.puBerry);for(let i=0;i<nb;i++){const a=rnd(0,6.3),r=Math.sqrt(Math.random())*100,x=384+Math.cos(a)*r,y=128+Math.sin(a)*r;if(mu)berry(x,y,rnd(2.2,2.9));else{const m2=Math.round(rnd(2,5));for(let b=0;b<m2;b++)berry(x+rnd(-7,7),y+rnd(-7,7),rnd(4.2,5.2))}}
    if(!mu&&S.puFlower)for(let i=0;i<40;i++){const a=rnd(0,6.3),r=Math.sqrt(Math.random())*100;for(let b=0;b<3;b++)bell(384+Math.cos(a)*r+rnd(-6,6),128+Math.sin(a)*r+rnd(-6,6),3.4)}}
  return c}
/* one patch (variant v; mid: the medium-detail cut): radius ~0.35-0.7 m at scale 1 */
function berryModel(kind,v,mid){const mu=kind==='mustikka',A={P:[],N:[],U:[],C:[]},R=mu?rnd(.5,.72):rnd(.34,.5),H=mu?rnd(.22,.32):rnd(.1,.16),T=mu?.5:.32,up=plV(0,1,0);
  const nt=mid?3:mu?7:6,ns=mid?5:mu?22:18,ts=mid?1.5:1;
  for(let i=0;i<nt;i++){const a=i/nt*6.283+rnd(-.5,.5),r=i?R*rnd(.3,.75)*(mid?.6:1):0,c=plV(Math.cos(a)*r,H*rnd(.72,.98),Math.sin(a)*r),yw=rnd(0,6.3),tx=rnd(-.22,.22),tz=rnd(-.22,.22),
      ax=plV(Math.cos(yw)*T*ts/2,tx*T/2,Math.sin(yw)*T*ts/2),bx=plV(-Math.sin(yw)*T*ts/2,tz*T/2,Math.cos(yw)*T*ts/2);plCard(A,c,ax,bx,up,i?.92:1,[.5,0,1,1])}
  for(let i=0;i<ns;i++){const a=rnd(0,6.3),r=Math.sqrt(Math.random())*R*(mid?.8:1),h=H*rnd(.95,1.3)*(mid?1.15:1),w=h*rnd(.85,1.1)*(mid?1.5:1),yw=rnd(0,6.3),lean=rnd(-.3,.3),out=plV(Math.cos(a),0,Math.sin(a)),
      ax=plV(Math.cos(yw)*w/2,0,Math.sin(yw)*w/2),bx=plV(out.x*lean*h/2,h/2,out.z*lean*h/2),c=plV(Math.cos(a)*r+bx.x,h/2-.01,Math.sin(a)*r+bx.z),n=plV(-Math.sin(yw)*.5,1,Math.cos(yw)*.5).normalize(),fl=Math.random()<.5;
    plCard(A,c,ax,bx,n,.8,fl?[.5,0,0,1]:[0,0,.5,1])}
  return plGeo(A)}
/* rowan fruit or flower clusters on the outside of the crown: picked from the tree's leaf cards */
function rowanFruit(cardsG,kind,every){const P=cardsG.attributes.position.array,n=cardsG.attributes.position.count/12,F={P:[],N:[],U:[],C:[]};let cx=0,cz=0,ymin=1e9,ymax=-1e9;
  for(let k=0;k<n;k++){const b=k*36;cx+=P[b];cz+=P[b+2];ymin=Math.min(ymin,P[b+1]);ymax=Math.max(ymax,P[b+1])}cx/=n;cz/=n;
  for(let k=0;k<n;k++){if(k%every)continue;const b=k*12,c=plV(0,0,0);for(const i of [0,1,2,5])c.add(plV(P[(b+i)*3],P[(b+i)*3+1],P[(b+i)*3+2]));c.multiplyScalar(.25);
    const o3=plV(c.x-cx,(c.y-(ymin+ymax)/2)*.8,c.z-cz),out=plV(c.x-cx,0,c.z-cz),r=out.length();if(r<.5||c.y<ymin+(ymax-ymin)*.2)continue;out.normalize();const p=c.clone().addScaledVector(o3.normalize(),.45),s=rnd(1.3,1.75),ax=plV(-out.z,0,out.x),up=plV(0,1,0);
    if(kind==='flower'){plCard(F,p.clone().add(plV(0,.06,0)),ax.clone().multiplyScalar(.14*s),up.clone().multiplyScalar(.1*s),plV(out.x*.4,1,out.z*.4).normalize(),1);plCard(F,p.clone().add(plV(0,.1,0)),ax.clone().multiplyScalar(.13*s),out.clone().multiplyScalar(.13*s),up,1)}   /* flat-topped: a card on top too */
    else{plCard(F,p.clone().add(plV(0,-.1*s,0)),ax.clone().multiplyScalar(.13*s),up.clone().multiplyScalar(.13*s),plV(out.x,.5,out.z).normalize(),1);plCard(F,p.clone().add(plV(0,-.1*s,0)),out.clone().multiplyScalar(.11*s),up.clone().multiplyScalar(.13*s),plV(out.x,.5,out.z).normalize(),1)}}   /* hanging bunches */
  return F.P.length?plGeo(F):null}
let ROWT=null;function rowanFruitMat(){const S=plSeason(),k=S.rowan;if(!k)return null;ROWT=ROWT||{fl:texA(plCorymbC()),be:texA(plBerryC())};
  const col={flower:'#f6f0dc',unripe:'#d8c050',ripe:'#f0401c',late:'#b02a1c'}[k];
  return{kind:k==='flower'?'flower':'berry',every:k==='late'?4:1,mat:M({map:k==='flower'?ROWT.fl:ROWT.be,alphaTest:.45,vertexColors:true,roughness:k==='flower'?.85:.75,envMapIntensity:k==='flower'?1:0,color:lin(col).multiplyScalar(k==='flower'?.85:1),emissive:k==='flower'?new THREE.Color(0,0,0):lin(col).multiplyScalar(.12),side:THREE.DoubleSide})}}   /* berries: matt enough not to mirror the sky (the back of a bunch showed grey-violet), and a little glow so a bunch in the shade stays red */
const ROWF=(k=>k==='ripe'?new THREE.Color(1.16,.88,.76):k==='unripe'?new THREE.Color(1.05,1.02,.9):k==='flower'?new THREE.Color(1.08,1.08,1.03):null)(plSeason().rowan);   /* far rowan crowns: a hint of the flowers or berries */
/* per-plant flower colours (linear), after the photos */
const PLFC={lilac:[['#e2c4ea',.4],['#cf9fdc',.3],['#a25cae',.15],['#f6f2ee',.15]],rhodo:[['#d8489e',.3],['#ee90c4',.22],['#b67ad6',.18],['#f6dcea',.14],['#c42a5c',.1],['#f2b648',.06]]};
function plFlowerCol(k,h){let a=0;for(const[c,w]of PLFC[k]){a+=w;if(h<a)return lin(c)}return lin(PLFC[k][0][0])}
function buildPlantMeshes(){if(PLS.built)return;PLS.built=true;const S=PLS.season=plSeason();
  let IM=0;const mkI=(g,m,n,cast)=>{{const id=++IM,base=m.customProgramCacheKey.bind(m);m.customProgramCacheKey=()=>base()+'|pl'+id}const im=new THREE.InstancedMesh(g,m,n);im.count=0;im.visible=false;im.castShadow=!!cast;im.receiveShadow=true;im.frustumCulled=false;scene.add(im);return im};
  const T={ll:texA(plLilacLeafC()),rl:texA(plRhodoLeafC()),pa:texA(plPanicleC()),tr:texA(plTrussC()),fr:texA(plFrondC(),8),mu:texA(plBerryShrubC('mustikka',S),8),pu:texA(plBerryShrubC('puolukka',S),8)},bark=()=>M({color:lin('#6f6a60'),roughness:.95,vertexColors:false});
  const leafM={lilac:()=>M({map:T.ll,alphaTest:.5,vertexColors:true,roughness:.8,color:lin('#6a9a44').multiplyScalar(.9)}),rhodo:()=>M({map:T.rl,alphaTest:.5,vertexColors:true,roughness:.42,envMapIntensity:.7,color:lin('#4f7d3c').multiplyScalar(1.3)}),
    fern:()=>M({map:T.fr,alphaTest:.45,vertexColors:true,roughness:.85,color:lin(S.fernCol).multiplyScalar(.95)}),
    mustikka:()=>M({map:T.mu,alphaTest:.4,vertexColors:true,roughness:.8,color:new THREE.Color(1,1,1)}),puolukka:()=>M({map:T.pu,alphaTest:.4,vertexColors:true,roughness:.62,envMapIntensity:.3,color:new THREE.Color(1,1,1)})};
  const shellM=()=>M({map:T.rl,alphaTest:.5,side:THREE.DoubleSide,vertexColors:true,roughness:.6,color:lin('#4f7d3c').multiplyScalar(1.5),emissive:lin('#4f7d3c').multiplyScalar(.05)});   /* the rhododendron's inside: a shell of its own leaves, as on the trees (a solid dark lump showed black between the leaf cards) */
  const flowM={lilac:()=>M({map:T.pa,alphaTest:.45,vertexColors:true,roughness:.8,color:new THREE.Color(.9,.9,.9)}),rhodo:()=>M({map:T.tr,alphaTest:.45,vertexColors:true,roughness:.7,color:new THREE.Color(.9,.9,.9)})};
  const NS=UL?90:FA?30:60,MS=UL?500:FA?160:320,FS=UL?1000:FA?500:800,NF=UL?420:FA?120:260,MF=UL?1000:FA?260:600,NB=UL?260:FA?80:160,MB=UL?900:FA?240:500;PLS.cap={NS,MS,FS,NF,MF,NB,MB};   /* every capacity at most 1000: three r170 puts up to 1000 instance matrices in a uniform buffer (64 KB limit), sized by capacity */
  PLS.dist={sn:UL?48:FA?30:38,sm:UL?150:FA?90:115,sf:UL?330:FA?200:260,fn:UL?32:FA?18:24,fm:UL?70:FA?38:50,bn:UL?22:FA?12:17,bm:UL?58:FA?30:42};
  PLS.near=PLK.map(()=>[]);PLS.mid=[];PLS.far=[];
  for(let k=0;k<PLK.length;k++){const kind=PLK[k],berry=k>=3;for(let v=0;v<PLNV;v++){TVO=v*1.27;
      if(berry){PLS.near[k].push({leaf:mkI(berryModel(kind,v),leafM[kind](),NB),H:1});continue}
      if(kind==='fern'){const g=fernModel(v);PLS.near[k].push({leaf:mkI(g,leafM.fern(),NF),H:1});continue}
      const md=kind==='lilac'?lilacModel():rhodoModel(),bl=S[kind];
      PLS.near[k].push({leaf:mkI(md.leaf,leafM[kind](),NS,true),flow:bl?mkI(md.flow,flowM[kind](),NS,true):null,wood:mkI(md.wood,bark(),NS,true),core:md.core?mkI(md.core,shellM(),NS):null,H:md.H,R:md.R,md})}
    /* medium: a card subset of variant 0, enlarged; far: a low blob, flowery on top in bloom */
    if(kind==='fern'){PLS.mid[k]={leaf:mkI(fernModel(0,2,2),leafM.fern(),MF)};continue}
    if(berry){PLS.mid[k]={leaf:mkI(berryModel(kind,0,true),leafM[kind](),MB)};continue}
    const md=PLS.near[k][0].md,bl=S[kind];
    PLS.mid[k]={leaf:mkI(midCards(md.leaf,2,1.35,true),leafM[kind](),MS),flow:bl?mkI(midCards(md.flow,kind==='rhodo'?3:2,1.35,true),flowM[kind](),MS):null,core:kind==='lilac'?null:mkI(coreBlob(md.R*.85,md.H*.45,md.H*.5,1),shellM(),MS)};
    /* far: a smooth low dome (the ellipsoid's own normals: the flat-shaded one read as a faceted gem), in bloom mottled with the flower colour */
    PLS.far[k]=mkI((()=>{const g=coreBlob(md.R*1.05,md.H*.52,md.H*.5,1),p=g.attributes.position,c=[],lc=lin(kind==='rhodo'?'#3f6a32':'#5f8c40').multiplyScalar(1.5),fc=lin(kind==='rhodo'?'#e486c0':'#d2bce6');
      for(let i=0;i<p.count;i++){const y=(p.getY(i)-md.H*.5)/(md.H*.52),f=bl&&y>-.2?(kind==='rhodo'?.42:.26)*smooth(hash2(Math.round(p.getX(i)*40),Math.round(p.getZ(i)*40+y*17))*1.6-.2):0,sh=(.72+.28*(y+1)/2)*(1-f);c.push(lc.r*sh+fc.r*f,lc.g*sh+fc.g*f,lc.b*sh+fc.b*f)}
      g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g})(),M({vertexColors:true,roughness:1}),FS)}
  for(const L of PLS.near)for(const o of L)delete o.md}
//@PLMODELS END
/* ---- where they grow ---- */
function plantsPlace(vegPolys){const L=PLS.L,ok=(x,z)=>surf(x,z)===0&&!nearTram(x,z,4.5)&&!inHylky(x,z,1.5)&&!isWater(x,z)&&diyAt(x,z)===null&&!treeHit(x,z),
  nearWay=(x,z,r)=>{for(let a=0;a<8;a++){const q=surf(x+Math.cos(a*.785)*r,z+Math.sin(a*.785)*r);if(q===4||q===2)return true}return false},
  add=(x,z,k,s)=>{if(!ok(x,z)||nearWay(x,z,k>=2?.6:1.4))return false;L.push([x,z,s,k,Math.floor(hash2(x*1.3,z*.7)*PLNV),hash2(z*.9,x*1.1)]);if(k<2){addCol(x,z,k?.55*s:.45*s)}return true},
  group=(x,z,k,n,r,s0,s1)=>{for(let i=0;i<n;i++)add(x+rnd(-r,r),z+rnd(-r,r),k,rnd(s0,s1))},
  ferns=(x,z,n)=>{for(let i=0;i<n;i++){const a=rnd(0,6.3),r=Math.sqrt(Math.random())*2.6;add(x+Math.cos(a)*r,z+Math.sin(a)*r,2,rnd(.7,1.25))}};
  const treeNear=(x,z,r)=>{for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){const T0=TH.get(dkey(Math.floor(x/6)+di,Math.floor(z/6)+dj));if(T0)for(const t of T0)if(t.length>3&&t[3]!=='c'&&(t[0]-x)**2+(t[1]-z)**2<r*r)return true}return false};
  /* parks and gardens: lilac clumps and short hedges along the edges, rhododendron groups in the light shade of trees */
  for(const v of vegPolys){if(v.code!==1)continue;const P=v.P,area=Math.abs(polyArea(P));if(area<300)continue;
    const nl=Math.min(30,Math.floor(area/2600)+(Math.random()<area/2600%1?1:0));
    for(let i=0;i<nl;i++){const j=(Math.random()*(P.length-1))|0,a=P[j],b=P[j+1],t=Math.random(),ex=a[0]+(b[0]-a[0])*t,ez=a[1]+(b[1]-a[1])*t,dx=b[0]-a[0],dz=b[1]-a[1],dl=Math.hypot(dx,dz)||1;
      for(const sd of [1,-1]){const ix=ex-dz/dl*sd*rnd(2.5,5),iz=ez+dx/dl*sd*rnd(2.5,5);if(!inRing(ix,iz,P))continue;const n=Math.random()<.35?Math.round(rnd(3,6)):Math.round(rnd(1,2));   /* a hedge row along the edge, or a clump */
        for(let h=0;h<n;h++)add(ix+dx/dl*h*rnd(1.8,2.4),iz+dz/dl*h*rnd(1.8,2.4),0,rnd(.8,1.15));break}}
    const nr=Math.min(12,Math.floor(area/6000));let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of P){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])}
    for(let i=0,tries=0;i<nr&&tries<60;tries++){const x=rnd(x0,x1),z=rnd(z0,z1);if(!inRing(x,z,P)||!treeNear(x,z,9))continue;group(x,z,1,Math.round(rnd(3,7)),2.6,.75,1.2);i++}}
  /* Mustikkamaa and Korkeasaari: lilacs and rhododendrons by the paths and the restaurant lawns; ferns all through the shady wood */
  const isl=[[360,1150,290,790,90,35,420],[250,1010,780,1120,60,30,320],[470,850,1380,1620,0,0,90]];
  for(const[xa,xb,za,zb,nl,nr,nf]of isl){
    for(let i=0,t=0;i<nl&&t<nl*40;t++){const x=rnd(xa,xb),z=rnd(za,zb);if(!ok(x,z)||!nearWay(x,z,5))continue;group(x,z,0,Math.random()<.4?2:1,1.5,.8,1.15);i++}
    for(let i=0,t=0;i<nr&&t<nr*60;t++){const x=rnd(xa,xb),z=rnd(za,zb);if(!ok(x,z)||!nearWay(x,z,6)||!treeNear(x,z,8))continue;group(x,z,1,Math.round(rnd(2,5)),2.2,.75,1.15);i++}
    for(let i=0,t=0;i<nf&&t<nf*40;t++){const x=rnd(xa,xb),z=rnd(za,zb);if(!ok(x,z)||!treeNear(x,z,7))continue;ferns(x,z,Math.round(rnd(3,10)));i++}}
  /* other woods: fern patches under the trees */
  for(const v of vegPolys){if(v.code!==2)continue;const P=v.P,area=Math.abs(polyArea(P)),n=Math.min(60,Math.floor(area/1500));let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of P){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])}
    for(let i=0,t=0;i<n&&t<n*30;t++){const x=rnd(x0,x1),z=rnd(z0,z1);if(!inRing(x,z,P)||!ok(x,z)||!treeNear(x,z,7))continue;ferns(x,z,Math.round(rnd(3,8)));i++}}
  /* bilberry and lingonberry, by the trees they grow under (in woods, not under single park or street trees): bilberry carpets in the
     shade of spruces and some under birches and pines; lingonberry on the drier, lighter ground under pines (and round dead pines) */
  {const cand=[];for(const T0 of TH.values())for(const t of T0)if(t.length>3&&typeof t[3]==='number'&&!(t[2]===.35&&t[3]===9)&&(t[3]===SPN.kuusi||t[3]===SPN.manty||t[3]===SPN.kelo||t[3]===SPN.koivu||t[3]===11)&&t[2]>.5)cand.push(t);
    for(let i=cand.length-1;i>0;i--){const j=(Math.random()*(i+1))|0,q=cand[i];cand[i]=cand[j];cand[j]=q}
    const wood=(x,z)=>{let n=0;for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){const T0=TH.get(dkey(Math.floor(x/6)+di,Math.floor(z/6)+dj));if(T0)for(const t of T0)if(t.length>3&&typeof t[3]==='number'&&t[3]!==9&&(t[0]-x)**2+(t[1]-z)**2<81)n++}return n>=3},
      patch=(t,k,n,r0,r1)=>{let m=0;for(let i=0;i<n;i++){const a=rnd(0,6.3),r=rnd(r0,r1);if(add(t[0]+Math.cos(a)*r,t[1]+Math.sin(a)*r,k,rnd(.75,1.3)))m++}return m};
    let nm=0,np=0;const CM=UL?5200:FA?2200:3600,CP=UL?3800:FA?1600:2600;
    for(const t of cand){if(nm>=CM&&np>=CP)break;if(!wood(t[0],t[1]))continue;const sp=t[3],r=Math.random();
      if(sp===SPN.kuusi){if(r<.6&&nm<CM)nm+=patch(t,3,Math.round(rnd(3,8)),1.2,5)}
      else if(sp===SPN.manty||sp===SPN.kelo){if(r<.6&&np<CP)np+=patch(t,4,Math.round(rnd(3,8)),.7,4);if(Math.random()<.3&&nm<CM)nm+=patch(t,3,Math.round(rnd(2,4)),1.5,5)}
      else if(r<.22&&nm<CM)nm+=patch(t,3,Math.round(rnd(2,5)),1.2,4.5)}
    PLS.berries=[nm,np]}
  {const nearI=(x,z)=>Math.abs(x-COLONY.c[0])<24&&Math.abs(z-COLONY.c[1])<40;for(let i=L.length-1;i>=0;i--)if(nearI(L[i][0],L[i][1])||(FOCUSON&&!inFocus(L[i][0],L[i][1],40)))L.splice(i,1)}
  PLS.treeNear=treeNear;window.__PL=PLS}
/* each re-placement (with the trees): full plants close by, card subsets further, blobs far; empty meshes hidden (WebGPU draws count 0 as one) */
function placePlants(px,pz){if(!PLS.built||!PLS.L.length)return;const S=PLS.season,Dd=PLS.dist,C=PLS.cap,D=PLS.D||(PLS.D=new THREE.Object3D()),tint=PLS.tc||(PLS.tc=new THREE.Color()),fc=new THREE.Color();
  const nn=PLS.near.map(L=>L.map(()=>0)),nm=PLK.map(()=>0),nf=[0,0,0],ng=PLK.map(()=>0);let ns=0;const sn2=Dd.sn*Dd.sn,sm2=Dd.sm*Dd.sm,sf2=Dd.sf*Dd.sf,fn2=Dd.fn*Dd.fn,fm2=Dd.fm*Dd.fm,bn2=Dd.bn*Dd.bn,bm2=Dd.bm*Dd.bm,
    G=[0,0,{on:S.fern,n2:fn2,m2:fm2,cn:C.NF,cm:C.MF},{on:S.mustikka,n2:bn2,m2:bm2,cn:C.NB,cm:C.MB},{on:S.puolukka,n2:bn2,m2:bm2,cn:C.NB,cm:C.MB}];   /* the ground plants: near and medium ranges and capacities */
  const list=[];for(const p of PLS.L){const d=(p[0]-px)**2+(p[1]-pz)**2;if(p[3]>=2?(G[p[3]].on&&d<G[p[3]].m2):d<sf2)list.push([d,p])}list.sort((a,b)=>a[0]-b[0]);
  const set=(m,i,col)=>{if(!m)return;m.setMatrixAt(i,D.matrix);if(col)m.setColorAt(i,col)};
  for(const[d,p]of list){const k=p[3],v=p[4],h=p[5];D.position.set(p[0],T(p[0],p[1])-(k>2?.012:.05),p[1]);D.rotation.set(0,h*6.283,0);const s=p[2]*(k===2?S.fernH:1);D.scale.set(s*(.9+hash2(p[1],p[0])*.2),s,s*(.9+hash2(p[0],p[1])*.2));D.updateMatrix();
    const b=.82+hash2(p[0]+2,p[1])*.3;tint.setRGB(b*(1+(h-.5)*.12),b,b*(1-(h-.5)*.15));
    if(k>=2){const q=G[k];if(d<q.n2&&ng[k]<q.cn){ng[k]++;const o=PLS.near[k][v],i=nn[k][v]++;set(o.leaf,i,tint)}else if(nm[k]<q.cm){const i=nm[k]++;set(PLS.mid[k].leaf,i,tint)}continue}
    fc.copy(plFlowerCol(PLK[k],hash2(p[0]*.37,p[1]*.53)));
    if(d<sn2&&ns<C.NS){ns++;const o=PLS.near[k][v],i=nn[k][v]++;set(o.leaf,i,tint);set(o.flow,i,fc);set(o.wood,i);set(o.core,i,tint)}
    else if(d<sm2&&nm[k]<C.MS){const o=PLS.mid[k],i=nm[k]++;set(o.leaf,i,tint);set(o.flow,i,fc);set(o.core,i)}
    else if(nf[k]<C.FS){const i=nf[k]++;set(PLS.far[k],i,tint)}}
  const fin=(m,n)=>{if(!m)return;m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true};
  PLS.near.forEach((L,k)=>L.forEach((o,v)=>{for(const m of [o.leaf,o.flow,o.wood,o.core])fin(m,nn[k][v])}));
  PLS.mid.forEach((o,k)=>{for(const m of [o.leaf,o.flow,o.core])fin(m,nm[k])});PLS.far.forEach((m,k)=>fin(m,nf[k]))}
