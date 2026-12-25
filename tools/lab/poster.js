// Poster renders (WebGPU, like the tablet): node tools/lab/poster.js [outdir] [KEY,KEY...]
// Every bird in refs/species.json from the side and at 45 degrees, both at the same scale, on a see-through background:
// <out>/<KEY>_side.png, <KEY>_45.png (1600 px) and <out>/poster.json (metres per pixel, waterline birds, triangles). poster.py lays them out.
// Needs the same as render.js: python3 tools/treelab.py first, repo on :8777, three@0.170.0 in /tmp/lab/three.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const SP=JSON.parse(fs.readFileSync(path.join(__dirname,'../../refs/species.json'))).species.filter(s=>s.kind==='bird'&&s.lab);
(async()=>{const out=process.argv[2]||path.join(__dirname,'out/poster'),only=(process.argv[3]||'').split(',').filter(Boolean),J=path.join(out,'poster.json');fs.mkdirSync(out,{recursive:true});
const R=fs.existsSync(J)?JSON.parse(fs.readFileSync(J)):{};
const b=await chromium.launch({args:['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader','--use-angle=swiftshader']});
for(const s of SP){if(only.length&&!only.includes(s.key))continue;const p=await b.newPage({viewport:{width:640,height:640}});let bad=null;p.on('pageerror',e=>{bad=e.message;console.log('PAGEERR',s.key,bad)});p.on('console',m=>{if(m.type()==='error')console.log('CON',s.key,m.text().slice(0,200))});
await p.addInitScript(()=>{let a=7;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}});   // the same individual every time
await p.route(/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\/(.*)/,r=>r.fulfill({path:'/tmp/lab/three/package/'+r.request().url().split('three@0.170.0/')[1],contentType:'application/javascript'}));
await p.goto('http://localhost:8777/treelab.html?noui=1&off=1&q=ultra&month=5&one='+s.key);await p.waitForFunction(()=>window.READY,null,{timeout:120000});
const fly=s.lab.pose==='fly',o=await p.evaluate(async fly=>{const S=1600;let a=await SPECIMEN(0,{az:0,el:4,size:S}),r=a.mpp*S/2;if(fly){r=(await SPECIMEN(0,{az:45,el:5,size:S})).mpp*S/2*1.1;a=await SPECIMEN(0,{az:0,el:4,size:S,r})}   /* the spread wings are widest at 45 degrees: that view sets the frame */
  return[a,await SPECIMEN(0,{az:45,el:fly?5:12,size:S,r})]},fly);
['side','45'].forEach((n,k)=>fs.writeFileSync(path.join(out,`${s.key}_${n}.png`),Buffer.from(o[k].png.split(',')[1],'base64')));
R[s.key]={mpp:o.map(q=>q.mpp),pose:s.lab.pose||'stand',tris:o[0].tris,backend:o[0].backend};fs.writeFileSync(J,JSON.stringify(R,null,1));console.log(s.key,o[0].backend,o[0].tris,bad||'ok');await p.close()}
await b.close()})();
