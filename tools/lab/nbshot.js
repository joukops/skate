// Look at the drawn one-skin birds (blk_NB.js) in the lab, WebGPU: node tools/lab/nbshot.js KEY[:sex] ... -> /tmp/lab/nb/KEY_sex.png
// one sheet per bird: side as in the reference photo, three-quarter front, from behind and above, head close-up (POSE='{"relax":1}' for another posture)
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{fs.mkdirSync('/tmp/lab/nb',{recursive:true});const b=await chromium.launch({args:['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader','--use-angle=swiftshader']});
for(const a of process.argv.slice(2)){const [key,sex='M']=a.split(':'),t0=Date.now(),p=await b.newPage({viewport:{width:640,height:640}});p.on('console',m=>{if(m.type()==='error'||/skLand|warn/.test(m.text()))console.log('CON',m.text().slice(0,400))});p.on('pageerror',e=>{console.log('PAGEERR',e.message,(e.stack||'').slice(0,300))});
await p.route(/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\/(.*)/,r=>{const rel=r.request().url().split('three@0.170.0/')[1];r.fulfill({path:'/tmp/lab/three/package/'+rel,contentType:'application/javascript'})});
await p.addInitScript(o=>{window.__NBPOSE=o.pose;window.__NBSEX=o.sex},{pose:JSON.parse(process.env.POSE||'{"relax":0}'),sex});
await p.goto('http://localhost:8777/treelab.html?noui=1&off=1&q=ultra&one='+key);await p.waitForFunction(()=>window.READY,null,{timeout:50000});
const V=(process.env.VIEWS||'side,front,back,head').split(','),D={side:{az:0,el:3,size:960},front:{az:52,el:8,size:640},back:{az:-140,el:32,size:640},head:{head:true,az:0,el:3,size:640},head34:{head:true,az:55,el:12,size:640},top:{az:0,el:80,size:640},left:{az:180,el:3,size:640},rear:{az:-90,el:15,size:640},face:{az:90,el:8,size:640}};
const im=[];let i0=sex==='F'?2:0,R;for(const v of V){R=await p.evaluate(([i,o])=>SPECIMEN(i,o),[i0,D[v]]);im.push([D[v].size,R.png])}
im.forEach((q,i)=>fs.writeFileSync('/tmp/lab/nb/'+key+'_'+sex+(process.env.TAG||'')+'_'+V[i]+'.png',Buffer.from(q[1].split(',')[1],'base64')));console.log(key,sex,R.backend,'tris',R.tris,'draws',R.draws,((Date.now()-t0)/1000).toFixed(1)+' s');await p.close()}
await b.close()})();
