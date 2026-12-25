// Frame benchmark from fixed camera spots, real map, WebGPU, Ultra (the owner's tablet setup, here on a software GPU).
//   python3 tools/build.py && python3 -m http.server 8777 &      (repo root)
//   node tools/bench/bench.js [spot ...] [--note "text"]         appends to bench/log.csv
//   --stereo: the side-by-side 3D mode (both eyes, one shared shadow pass): compare with a plain run at the same spot
// What the numbers mean: draw calls and triangles of the settled view, exact to within a few percent (birds and trams move)
// and the same on any device. Frame time is NOT logged: the software GPU falls behind the game loop (frames queue up, memory
// runs out at ~13 GB) so its timing says nothing about the tablet. Frame rate comes from the owner's tablet (#fps) at the
// same spots; put those readings in bench/tablet.csv next to the version. One spot per browser launch.
// three r170 is taken from `npm pack three@0.170.0` in /tmp/lab/three and patched so Renderer.render draws into an
// off-screen target (presenting a WebGPU canvas in headless Chromium destroys the device).
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),cp=require('child_process');
const SPOTS={korkeasaari:0,kalasatama:1,islet:2,mustikkamaa:3};   // indices into BENCH.spots in the game (tools/src/skate_tpl.html)
const ROOT=path.join(__dirname,'..','..'),T3='/tmp/lab/three/package/build/three.webgpu.js',T3B='/tmp/lab/three.webgpu.bench.js';
function patched(){if(fs.existsSync(T3B))return;let s=fs.readFileSync(T3,'utf8');const a='\t\tthis._renderScene( scene, camera );\n\n\t}\n\n\t_getFrameBufferTarget() {';if(!s.includes(a))throw new Error('three patch point not found');
  s=s.replace(a,'\t\tif(self.__OFF&&this.getRenderTarget()===null){if(!self.__RT)self.__RT=new RenderTarget(448,336,{type:HalfFloatType});this.setRenderTarget(self.__RT);this._renderScene(scene,camera);this.setRenderTarget(null);self.__FR=(self.__FR||0)+1;return}\n'+a);fs.writeFileSync(T3B,s)}
async function run(name,idx,extra){const b=await chromium.launch({args:['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader','--use-angle=swiftshader']});
  const p=await b.newPage({viewport:{width:448,height:336},deviceScaleFactor:1});const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200))});p.on('pageerror',e=>errs.push('PAGE '+e.message.slice(0,200)));
  await p.addInitScript(()=>{self.__OFF=1});
  await p.route(/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\/(.*)/,r=>{const rel=r.request().url().split('three@0.170.0/')[1];r.fulfill({path:rel==='build/three.webgpu.js'?T3B:'/tmp/lab/three/package/'+rel,contentType:'application/javascript'})});
  const t0=Date.now();await p.goto('http://localhost:8777/index.html#test&real&q=ultra'+(extra||''));
  await p.waitForFunction(()=>window.__DC&&window.__DC[1]>300000&&window.__benchGo,null,{timeout:600000,polling:2000});const load=(Date.now()-t0)/1000;
  await p.evaluate(()=>{const m=document.getElementById('menu');if(m)m.style.display='none'});
  /* the game's own spot list (#bench uses the same): moves the player there too, since trees and small things are placed round the
     player. Then the world fills in: the heaviest of the last 6 frames must hold still (the water reflection is drawn every other
     frame, so single frames alternate). */
  await p.evaluate(i=>window.__benchGo(i),idx);
  const win=[];let dc=[0,0],waited=0,prev=0,still=0;while(still<3&&waited<240){const f=await p.evaluate(()=>self.__FR);await p.waitForFunction(f=>self.__FR>f,f,{timeout:600000,polling:200});win.push(await p.evaluate(()=>window.__DC));if(win.length>6)win.shift();waited++;
    if(win.length===6){dc=win.reduce((a,b)=>b[1]>a[1]?b:a);still=Math.abs(dc[1]-prev)<=dc[1]*.005?still+1:0;prev=dc[1]}}
  const ver=await p.evaluate(()=>(document.body.innerText.match(/v0\.\d+/)||['?'])[0]),gpu=await p.evaluate(()=>!!(window.__T&&window.__T.renderer&&window.__T.renderer.backend.isWebGPUBackend));
  /* the game catches many errors itself and only shows them in its red banner (#diag): count those too */
  {const dg=await p.evaluate(()=>{const d=document.getElementById('diag');return d&&getComputedStyle(d).display!=='none'?d.textContent:''});if(dg)errs.push('BANNER '+dg.slice(0,400))}
  await b.close();return{name,ver,draws:dc[0],tris:dc[1],load:Math.round(load),gpu,errs,settle:waited}}
(async()=>{patched();const a=process.argv.slice(2),ni=a.indexOf('--note'),note=ni>=0?a[ni+1]:'',names=a.filter((x,i)=>x in SPOTS&&i!==ni+1&&a[i-1]!=='--hash');const list=names.length?names:Object.keys(SPOTS);
  const f=path.join(ROOT,'bench','log.csv');fs.mkdirSync(path.dirname(f),{recursive:true});if(!fs.existsSync(f))fs.writeFileSync(f,'date,version,spot,draw_calls,triangles,load_s,backend,errors,note\n');
  for(const n of list){try{const hi=a.indexOf('--hash'),r=await run(n,SPOTS[n],(a.includes('--stereo')?'&stereo':'')+(hi>=0?'&'+a[hi+1]:''));   /* --hash month=1: any extra switch of the game, e.g. another season */fs.appendFileSync(f,[new Date().toISOString().slice(0,10),r.ver,n,r.draws,r.tris,r.load,r.gpu?'webgpu':'webgl?',r.errs.length,JSON.stringify(note)].join(',')+'\n');console.log(JSON.stringify(r))}catch(e){console.log(n,'FAILED',e.message.slice(0,300))}}})();
