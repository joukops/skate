// Poster renders (WebGPU, like the tablet): node tools/lab/poster.js [outdir] [KEY,KEY:F...]
// Every bird in refs/species.json (KEY:F = the female, files KEY_F_*) from the side, at 45 degrees, and at 45 degrees from 45 degrees above, all at the same scale, on a see-through background:
// <out>/<KEY>_side.png, <KEY>_45.png, <KEY>_45up.png (1600 px) and <KEY>.json (metres per pixel, pose, triangles). poster.py lays them out.
// Two or three can run at once, each with its own keys.
// Needs the same as render.js: python3 tools/treelab.py first, repo on :8777, three@0.170.0 in /tmp/lab/three.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SP=JSON.parse(fs.readFileSync(path.join(__dirname,'../../refs/species.json'))).species.filter(s=>s.kind==='bird'&&s.lab);
// species whose female clearly differs and has a model; the lab builds a female as individual 2
const FEM='eider goosan rebmer goldeneye tufduc mallar teal blackb houspa wheate piefly chaffi grefin bullfi'.split(' ');
(async()=>{const out=process.argv[2]||path.join(__dirname,'out/poster'),only=(process.argv[3]||'').split(',').filter(Boolean);fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({args:['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader','--use-angle=swiftshader']});
const JOB=only.length?only.map(a=>[SP.find(s=>s.key===a.split(':')[0]),a.split(':')[1]==='F']):SP.flatMap(s=>FEM.includes(s.key)?[[s,false],[s,true]]:[[s,false]]);
for(const [s,fem] of JOB){const id=s.key+(fem?'_F':''),I=fem?2:0,p=await b.newPage({viewport:{width:640,height:640}});let bad=null;p.on('pageerror',e=>{bad=e.message;console.log('PAGEERR',s.key,bad);process.exit(1)});p.on('console',m=>{if(m.type()==='error')console.log('CON',s.key,m.text().slice(0,200))});
await p.addInitScript(()=>{let a=7;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}});   // the same individual every time
await p.route(/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\/(.*)/,r=>r.fulfill({path:'/tmp/lab/three/package/'+r.request().url().split('three@0.170.0/')[1],contentType:'application/javascript'}));
await p.goto('http://localhost:8777/treelab.html?noui=1&off=1&q=ultra&month=5&one='+s.key);await p.waitForFunction(()=>window.READY,null,{timeout:120000});
const fly=s.lab.pose==='fly',o=await p.evaluate(async([fly,I])=>{const S=1600;let a=await SPECIMEN(I,{az:0,el:4,size:S}),r=a.mpp*S/2;if(fly){r=(await SPECIMEN(I,{az:45,el:5,size:S})).mpp*S/2*1.1;a=await SPECIMEN(I,{az:0,el:4,size:S,r})}   /* the spread wings are widest at 45 degrees: that view sets the frame */
  const b=await SPECIMEN(I,{az:45,el:fly?5:12,size:S,r});
  /* from above the lab's straight waterline cut is wrong: a see-through water sheet erases what is under it instead (transparent pass, no blending, alpha 0) */
  let wl=null;LABSCENE().traverseVisible(q=>{if(q.userData&&q.userData.wl!=null)wl=q.userData.wl});
  if(wl!=null){const T=window.__T,m=new T.Mesh(new T.PlaneGeometry(20,20),new T.MeshBasicMaterial({color:0,transparent:true,opacity:0,blending:T.NoBlending}));m.rotation.x=-Math.PI/2;m.position.y=wl;m.frustumCulled=false;m.geometry.boundingBox=new T.Box3();LABSCENE().add(m)}   /* empty box: the sheet doesn't count in the framing */
  return[a,b,await SPECIMEN(I,{az:45,el:45,size:S,r,whole:true})]},[fly,I]);
['side','45','45up'].forEach((n,k)=>fs.writeFileSync(path.join(out,`${id}_${n}.png`),Buffer.from(o[k].png.split(',')[1],'base64')));
fs.writeFileSync(path.join(out,id+'.json'),JSON.stringify({mpp:o.map(q=>q.mpp),pose:s.lab.pose||'stand',tris:o[0].tris,backend:o[0].backend}));console.log(id,o[0].backend,o[0].tris,bad||'ok');await p.close()}
await b.close()})();
