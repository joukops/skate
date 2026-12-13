// WebGPU headless screenshot of the tree lab: node gshot.js out.png "query" [w h]
const {chromium}=require('playwright');
(async()=>{const [out,q,w,h]=process.argv.slice(2);const b=await chromium.launch({args:['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader','--use-angle=swiftshader']});
const p=await b.newPage({viewport:{width:+(w||900),height:+(h||900)},deviceScaleFactor:1});
p.on('console',m=>{if(m.type()==='error'||/WebGPU|adapter/i.test(m.text()))console.log('CON',m.text().slice(0,300))});p.on('pageerror',e=>{console.log('PAGEERR',e.message);process.exit(1)});
await p.route(/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\/(.*)/,async r=>{const rel=r.request().url().split('three@0.170.0/')[1];r.fulfill({path:'/tmp/lab/three/package/'+rel,contentType:'application/javascript'})});
await p.goto('http://localhost:8777/treelab.html?noui=1&off=1&'+q);await p.waitForFunction(()=>window.READY,null,{timeout:300000});
console.log('backend',await p.evaluate(()=>window.__R.backend.isWebGPUBackend?'webgpu':'webgl'));
console.log('snap',await p.evaluate(async()=>{await SNAP();await new Promise(r=>setTimeout(r,500));return await SNAP()}));await p.screenshot({path:out});console.log(await p.textContent('#lbl'));await b.close()})();
