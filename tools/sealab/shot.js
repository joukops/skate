// WebGPU (swiftshader) screenshot of the sea lab: node tools/sealab/shot.js out.png "cam=x,y,z,lx,ly,lz,fov&wx=sunny" [w h]
// Serve the repo at http://localhost:8777 and keep npm pack three@0.170.0 unpacked in /tmp/lab/three (see WORKLOG Testing).
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const [out,q,w,h,page]=process.argv.slice(2);const b=await chromium.launch({args:['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader']});
const p=await b.newPage({viewport:{width:+(w||800),height:+(h||500)},deviceScaleFactor:1});
p.on('console',m=>{if(m.type()==='error'||/WebGPU|adapter/i.test(m.text()))console.log('CON',m.text().slice(0,300))});p.on('pageerror',e=>{console.log('PAGEERR',e.message);process.exit(1)});
await p.route(/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\/(.*)/,async r=>{const rel=r.request().url().split('three@0.170.0/')[1].split('?')[0];r.fulfill({path:'/tmp/lab/three/package/'+rel,contentType:'application/javascript'})});
await p.goto('http://localhost:8777/'+(page||'sealab.html')+'?off=1&'+(q||''));await p.waitForFunction(()=>window.READY,null,{timeout:300000});
console.log('backend',await p.evaluate(()=>window.__R.backend.isWebGPUBackend?'webgpu':'webgl'));
const u=await p.evaluate(()=>SNAP());fs.writeFileSync(out,Buffer.from(u.split(',')[1],'base64'));await b.close()})();
