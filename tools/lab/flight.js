// Flight pose sheets (WebGPU, like the tablet): node tools/lab/flight.js SPECIES "mode:phase,mode:phase,..." out.png [az] [el]
// e.g. node tools/lab/flight.js hergul "flap:0,flap:.14,flap:.28,flap:.42,flap:.56,flap:.7,flap:.84" /tmp/h.png 0 4  (az 0 = side, 90 = from in front)
// Needs: python3 tools/treelab.py, the repo served at http://localhost:8777, three@0.170.0 unpacked in /tmp/lab/three (see refs/README.md).
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const [sp,list,out,az='0',el='4',w='1600']=process.argv.slice(2);const poses=list.split(',').map(s=>{const[m,p]=s.split(':');return[m,+(p||0)]});
const b=await chromium.launch({args:['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader','--use-angle=swiftshader']});
const p=await b.newPage({viewport:{width:640,height:640},deviceScaleFactor:1});p.on('console',m=>{if(m.type()==='error')console.log('CON',m.text().slice(0,300))});p.on('pageerror',e=>{console.log('PAGEERR',e.message);process.exit(1)});
await p.route(/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\/(.*)/,r=>{const rel=r.request().url().split('three@0.170.0/')[1];r.fulfill({path:'/tmp/lab/three/package/'+rel,contentType:'application/javascript'})});
await p.goto('http://localhost:8777/treelab.html?noui=1&off=1&q=ultra&one=bhgul');await p.waitForFunction(()=>window.READY,null,{timeout:300000});
const r=await p.evaluate(([sp,poses,az,el,w])=>FLIGHT(sp,poses,{az,el,w}),[sp,poses,+az,+el,+w]);fs.writeFileSync(out,Buffer.from(r.png.split(',')[1],'base64'));console.log(out,r.backend);await b.close()})();
