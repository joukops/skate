// WebGPU (swiftshader) screenshot of the real game map at Ultra, like the owner's tablet:
//   node tools/ortholab/gameshot.js out.png "x,y,z,lx,ly,lz,fov" [w h] [extra hash]
// Needs: the repo served at http://localhost:8777, /tmp/lab/three/package = npm pack three@0.170.0 with Renderer.render patched to
// draw into self.__RT (HalfFloat RenderTarget, width padded to 64) when self.__OFF is set (see WORKLOG Testing).
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const [out,cam,w0,h0,extra]=process.argv.slice(2);const W=+(w0||640),H=+(h0||400);
const b=await chromium.launch({args:['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader','--js-flags=--max-old-space-size=8192']});
const p=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:1});
const errs=[];p.on('console',m=>{const t=m.text();if(m.type()==='error'||/WebGPU|ortho|island trees/i.test(t)){console.log('CON',t.slice(0,240));if(m.type()==='error')errs.push(t)}});p.on('pageerror',e=>{console.log('PAGEERR',e.message);errs.push(e.message)});
await p.route(/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\/(.*)/,async r=>{const rel=r.request().url().split('three@0.170.0/')[1].split('?')[0];r.fulfill({path:'/tmp/lab/three/package/'+rel,contentType:'application/javascript'})});
const C=cam.split(',').map(Number);
await p.addInitScript(([W,H,C])=>{self.__OFF=[W,H];window.__CAM=C},[W,H,C]);
const t0=Date.now();await p.goto('http://localhost:8777/index.html#test&real&q=ultra'+(extra?'&'+extra:''));
await p.waitForFunction(()=>window.__DC&&window.__DC[1]>200000,null,{timeout:900000,polling:2000});
console.log('loaded',((Date.now()-t0)/1000)|0,'s; backend',await p.evaluate(()=>window.__T&&window.__T.renderer&&window.__T.renderer.backend.isWebGPUBackend?'webgpu':'?'));
await p.evaluate(()=>{const m=document.getElementById('menu');if(m)m.style.display='none'});
await p.evaluate(C=>{try{window.__tp(C[3],C[5])}catch(e){console.log('teleport failed '+e)}window.__CAM=C},C);   // player under the camera's target: the 5 cm ground streams round the player
// wait until the 5 cm canvas has recentred on the player and every tile in it has loaded, then a few frames for the upload
await p.waitForFunction(C=>{const o=window.__OHD;if(!o||!o.on)return true;const u=o.U.value;return u.w===1&&Math.abs(u.x+u.z/2-C[3])<40&&Math.abs(u.y+u.z/2-C[5])<40&&!o.dirty&&[...o.imgs.values()].every(Boolean)},C,{timeout:900000,polling:2000}).catch(()=>console.log('hd wait timed out'));
const f0=await p.evaluate(()=>self.__FR||0);await p.waitForFunction(f=>(self.__FR||0)>f+8,f0,{timeout:900000,polling:1000});
const px=await p.evaluate(async([W,H])=>{const R=window.__T.renderer,rt=self.__RT;const a=await R.readRenderTargetPixelsAsync(rt,0,0,rt.width,H);
  const half=h=>{const s=(h&0x8000)?-1:1,e=(h>>10)&31,f=h&1023;return e===0?s*f*Math.pow(2,-24):e===31?0:s*(1+f/1024)*Math.pow(2,e-15)};
  const enc=v=>{v=Math.max(0,Math.min(1,v));return Math.round(255*(v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055))};
  /* the game's own output: ACES filmic (three.js) at the renderer's exposure, then sRGB */
  const ex=R.toneMappingExposure/.6,fit=v=>(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081);
  const aces=(r,g,b)=>{r*=ex;g*=ex;b*=ex;const R1=fit(.59719*r+.35458*g+.04823*b),G1=fit(.076*r+.90834*g+.01566*b),B1=fit(.0284*r+.13383*g+.83777*b);
    return[1.60475*R1-.53108*G1-.07367*B1,-.10208*R1+1.10813*G1-.00605*B1,-.00327*R1-.07276*G1+1.07602*B1]};
  const o=new Array(W*H*3);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*rt.width+x)*4,j=(y*W+x)*3;const v=[0,1,2].map(c=>a instanceof Uint16Array?half(a[i+c]):a[i+c]/255);const t=a instanceof Uint16Array?aces(v[0],v[1],v[2]):v;for(let c=0;c<3;c++)o[j+c]=enc(t[c])}
  return {o,dc:window.__DC}},[W,H]);
console.log('draws',px.dc);console.log('hd',await p.evaluate(()=>{const o=window.__OHD;return o?JSON.stringify({on:o.on,idx:!!o.idx,imgs:[...o.imgs.values()].filter(Boolean).length,U:o.U.value.toArray().map(v=>+v.toFixed(1))}):'none'}));
fs.writeFileSync(out+'.raw',Buffer.from(px.o));
require('child_process').execSync(`python3 -c "import numpy as np,cv2;a=np.frombuffer(open('${out}.raw','rb').read(),np.uint8).reshape(${H},${W},3);cv2.imwrite('${out}',a[:,:,::-1])"`);fs.unlinkSync(out+'.raw');
if(process.env.HDDUMP){const u=await p.evaluate(()=>{const o=window.__OHD,c=document.createElement('canvas');c.width=c.height=1024;c.getContext('2d').drawImage(o.cv,0,0,1024,1024);return c.toDataURL('image/jpeg',.85)});fs.writeFileSync(process.env.HDDUMP,Buffer.from(u.split(',')[1],'base64'))}
console.log('errors',errs.length);await b.close()})();
