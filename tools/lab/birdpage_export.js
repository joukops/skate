// Bird models for the interactive poster page: node tools/lab/birdpage_export.js OUTDIR [KEY,KEY...]
// Builds each bird with the game's own code in the lab page (males, females that have their own plumage, the eider duckling), freezes it in the
// posture it stands in, and writes OUTDIR/<KEY>_<M|F|D>.json: meshes (base64 arrays, metres, y up, bird faces +x) and textures (WebP), plus OUTDIR/list.json.
// Needs the same as poster.js: python3 tools/treelab.py first, repo on :8777, three@0.170.0 in /tmp/lab/three.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const R=path.join(__dirname,'../..');
const SP=JSON.parse(fs.readFileSync(path.join(R,'refs/species.json'))).species.filter(s=>s.kind==='bird'&&s.lab);
const FEM='eider goosan goldeneye tufduc houspa blackb wheate'.split(' ');   // the birds of blk_NB.js say themselves whether they have a female
(async()=>{const out=process.argv[2],only=(process.argv[3]||'').split(',').filter(Boolean);fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({args:['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader','--use-angle=swiftshader']});
for(const s of SP){if(only.length&&!only.includes(s.key))continue;const p=await b.newPage({viewport:{width:320,height:320}});p.on('pageerror',e=>{console.log('PAGEERR',s.key,e.message);process.exit(1)});
await p.addInitScript(()=>{let a=7;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}});   // the same individuals as on the poster
await p.route(/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\/(.*)/,r=>r.fulfill({path:'/tmp/lab/three/package/'+r.request().url().split('three@0.170.0/')[1],contentType:'application/javascript'}));
/* the lab only knows adults: individual 1 of the eider becomes the duckling; __HASF tells whether a drawn bird has a female plumage */
await p.route(/treelab\.html/,r=>r.fulfill({contentType:'text/html',body:fs.readFileSync(path.join(R,'treelab.html'),'utf8').replace('waterMake(i%3===2?\\"eidF\\"','i===1?(D=>{const g=new THREE.Group();for(const k of [\'fe\',\'fl\',\'ba\'])if(D.body[k])g.add(new THREE.Mesh(D.body[k],D.mats[k]));return{g,wl:.03}})(waterMake(\\"eidD\\")):waterMake(i%3===2?\\"eidF\\"').replace("window.LABMODE=","window.__HASF=k=>typeof NB!=='undefined'&&!!NB[k]&&!!(nbSpec(k).side||{}).F;window.LABMODE=")}));
await p.goto('http://localhost:8777/treelab.html?noui=1&off=1&q=ultra&month=5&one='+s.key);await p.waitForFunction(()=>window.READY,null,{timeout:120000});
const jobs=[['M',0]];if(FEM.includes(s.key)||await p.evaluate(k=>__HASF(k),s.key))jobs.push(['F',2]);if(s.key==='eider')jobs.push(['D',1]);
for(const [sex,i] of jobs){const o=await p.evaluate(async i=>{await SPECIMEN(i,{az:0,el:4,size:64});const T=window.__T,tex=[],ids={},ms=[];let wl=null;
  const b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let q=0;q<u.length;q+=32768)s+=String.fromCharCode.apply(null,u.subarray(q,q+32768));return btoa(s)};
  const TX=(t,n)=>{if(!t)return;if(ids[t.uuid]==null){const im=t.image,c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');if(im.data)g.putImageData(new ImageData(new Uint8ClampedArray(im.data),im.width,im.height),0,0);else g.drawImage(im,0,0);
      ids[t.uuid]=tex.length;tex.push({src:c.toDataURL('image/webp',n==='map'?.93:.96),srgb:t.colorSpace===T.SRGBColorSpace,rep:t.repeat.toArray(),off:t.offset.toArray(),wrap:[t.wrapS,t.wrapT],flipY:t.flipY})}return ids[t.uuid]};
  LABSCENE().updateMatrixWorld(true);LABSCENE().traverseVisible(m=>{if(m.userData&&m.userData.wl!=null)wl=m.userData.wl;if(!m.isMesh||m.geometry.type==='PlaneGeometry')return;let g=m.geometry;const n=g.index?g.index.count:g.attributes.position.count;if(n<=3)return;
    const pos=Float32Array.from(g.attributes.position.array),nor=Float32Array.from(g.attributes.normal.array),inf=m.morphTargetInfluences||[],rel=g.morphTargetsRelative;
    for(const [A,B,M] of [[pos,g.attributes.position,g.morphAttributes.position],[nor,g.attributes.normal,g.morphAttributes.normal]])if(M)M.forEach((t,k)=>{const w=inf[k]||0;if(w)for(let q=0;q<A.length;q++)A[q]+=w*(rel?t.array[q]:t.array[q]-B.array[q])});
    const N=new T.BufferGeometry();N.setAttribute('position',new T.BufferAttribute(pos,3));N.setAttribute('normal',new T.BufferAttribute(nor,3));N.applyMatrix4(m.matrixWorld);
    const idx=g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:n},(_,q)=>q);if(m.matrixWorld.determinant()<0)for(let q=0;q<n;q+=3){const x=idx[q];idx[q]=idx[q+1];idx[q+1]=x}
    const t=m.material,cols=t.vertexColors&&g.attributes.color,nq=new Int16Array(nor.length);N.attributes.normal.array.forEach((v,q)=>nq[q]=Math.round(v*32767));
    const f32=a=>{const o=new Float32Array(a.count*a.itemSize);for(let q=0;q<a.count;q++)for(let c=0;c<a.itemSize;c++)o[q*a.itemSize+c]=a.getComponent(q,c);return o};
    ms.push({p:b64(N.attributes.position.array),n:b64(nq),i:b64(pos.length/3<65536?Uint16Array.from(idx):idx),wide:pos.length/3>=65536,uv:g.attributes.uv&&b64(f32(g.attributes.uv)),c:cols&&b64(f32(cols)),cn:cols&&cols.itemSize,
      mat:{color:t.color.toArray(),rough:t.roughness,metal:t.metalness,side:t.side,env:t.envMapIntensity,ns:t.normalScale&&t.normalScale.toArray(),bs:t.bumpScale,aT:t.alphaTest,tr:t.transparent,op:t.opacity,em:t.emissive.toArray(),map:TX(t.map,'map'),normalMap:TX(t.normalMap),roughnessMap:TX(t.roughnessMap),bumpMap:TX(t.bumpMap)}})});
  return{wl,tex,ms}},i);
fs.writeFileSync(path.join(out,`${s.key}_${sex}.json`),JSON.stringify(o));console.log(`${s.key}_${sex}`,o.ms.length,'meshes',o.tex.length,'textures',Math.round(JSON.stringify(o).length/1024)+' KB','wl',o.wl)}
await p.close()}
await b.close()})();
