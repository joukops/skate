// Species lab renders (WebGPU, like the tablet): node tools/lab/render.js KEY [n=8] [lods=0] [outdir]
// Writes <out>/<KEY>/r<lod>_<i>.png (512 px, see-through background) and renders.json (triangles, draw calls, metres per pixel).
// Needs: repo served at http://localhost:8777, `npm pack three@0.170.0` unpacked in /tmp/lab/three (see WORKLOG Testing).
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const [key,n='8',lods='0',out=path.join(__dirname,'out')]=process.argv.slice(2),dir=path.join(out,key);fs.mkdirSync(dir,{recursive:true});
const b=await chromium.launch({args:['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader','--use-angle=swiftshader']});
const p=await b.newPage({viewport:{width:640,height:640},deviceScaleFactor:1});const errs=[];
p.on('console',m=>{if(m.type()==='error'){errs.push(m.text().slice(0,300));console.log('CON',m.text().slice(0,300))}});p.on('pageerror',e=>{console.log('PAGEERR',e.message);process.exit(1)});
await p.route(/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\/(.*)/,r=>{const rel=r.request().url().split('three@0.170.0/')[1];r.fulfill({path:'/tmp/lab/three/package/'+rel,contentType:'application/javascript'})});
await p.goto('http://localhost:8777/treelab.html?noui=1&off=1&q=ultra&one='+key+(process.env.LABQ?'&'+process.env.LABQ:''));await p.waitForFunction(()=>window.READY,null,{timeout:300000});
const R=[];for(const lod of lods.split(',').map(Number))for(let i=0;i<+n;i++){const r=await p.evaluate(([i,lod])=>SPECIMEN(i,{lod}),[i,lod]);const f=`r${lod}_${i}.png`;fs.writeFileSync(path.join(dir,f),Buffer.from(r.png.split(',')[1],'base64'));delete r.png;R.push({file:f,i,lod,...r})}
fs.writeFileSync(path.join(dir,'renders.json'),JSON.stringify({key,errors:errs,renders:R},null,1));console.log(key,R.length,'renders',R[0].backend,'tris',R.map(r=>r.tris).join(' '),'draws',R[0].draws);await b.close()})();
