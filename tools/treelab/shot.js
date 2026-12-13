// usage: node shot.js out.png "query" [w h]
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const [out,q,w,h]=process.argv.slice(2);const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:+(w||900),height:+(h||900)},deviceScaleFactor:1});
p.on('console',m=>{if(m.type()==='error'){console.log('ERR',m.text());if(/Failed to fetch|CORS/.test(m.text()))process.exit(1)}});p.on('pageerror',e=>{console.log('PAGEERR',e.message);process.exit(1)});
await p.route(/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\/(.*)/,async r=>{const rel=r.request().url().split('three@0.170.0/')[1];r.fulfill({path:'/tmp/lab/three/package/'+rel,contentType:'application/javascript'})});
await p.goto('http://localhost:8777/treelab.html?noui=1&'+q);await p.waitForFunction(()=>window.READY,null,{timeout:400000});await p.waitForTimeout(2500);
await p.screenshot({path:out});console.log(await p.textContent('#lbl'));await b.close()})();
