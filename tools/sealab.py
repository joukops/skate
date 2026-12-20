#!/usr/bin/env python3
"""Sea lab: the game's own sea shader (copied out of tools/src at build time) on an open sea, WebGPU like the game.
   python3 tools/sealab.py [srcdir out.html]   -> sealab.html (repo root); srcdir = another checkout for a before/after
   node tools/sealab/shot.js out.png "cam=x,y,z,lx,ly,lz,fov&w=weather" [w h]   headless WebGPU (swiftshader) screenshot
Query: cam=..., wx=sunny|partly|sunset|cloudy (sun, sky and wind as the game's weather presets), t=seconds, mirror=0 (sky only).
Open water only: no shore, no islands; the Ultra mirror is stood in for by a dark treeline on the horizon, so the
ripples' pattern shows in its reflection the same way."""
import re, sys, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
SRC = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else R   # another checkout's tools/src, for before/after shots
OUT = R / (sys.argv[2] if len(sys.argv) > 2 else 'sealab.html')
tpl = (SRC / 'tools/src/skate_tpl.html').read_text()
blkT = (SRC / 'tools/src/blk_T.js').read_text()
wn = re.search(r'function waterNormals\(\)\{.*?return c\}', blkT, re.S).group(0)
sn = re.search(r'function seaNoise\(\)\{.*?return c\}', blkT, re.S)
wn += '\n' + (sn.group(0) if sn else '')
a = tpl.index('const wg=new THREE.PlaneGeometry(14000,14000)')
b = tpl.index('return vec4(mix(col,FOGC,k),1)})();', a) + len('return vec4(mix(col,FOGC,k),1)})();')
sea = tpl[a:b]
page = r'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><title>Skate Helsinki sea lab</title>
<style>html,body{margin:0;height:100%;overflow:hidden;background:#a9c4dc}canvas{display:block}</style>
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.webgpu.js","three/tsl":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.webgpu.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</script>
</head><body>
<script type="module">
import * as THREE from 'three';import * as TSL from 'three/tsl';const {Fn,If,Discard,positionWorld,texture,uniform,vec2,vec3,vec4,float,mix,smoothstep}=TSL;
const Q=Object.fromEntries(new URLSearchParams(location.search));
const renderer=new THREE.WebGPURenderer({antialias:true,forceWebGL:Q.gl==='webgl'});await renderer.init();window.__R=renderer;
renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.appendChild(renderer.domElement);
const WX={sunny:{el:46,az:210,wave:1.6,sunI:3.6,expo:.56,sunC:[1,.95,.88],water:[.12,.22,.22],envZ:[.22,.42,.8],envH:[.7,.8,.95],fog:[1.1,1.25,1.5],fogD:.00026},
  partly:{el:46,az:210,wave:1.8,sunI:3.5,expo:.56,sunC:[1,.95,.87],water:[.12,.22,.22],envZ:[.22,.42,.8],envH:[.7,.8,.95],fog:[1.08,1.22,1.48],fogD:.00026},
  sunset:{el:4,az:300,wave:1.2,sunI:2.8,expo:.75,sunC:[1,.62,.32],water:[.14,.16,.18],envZ:[.3,.36,.62],envH:[1.3,.95,.75],fog:[1.3,.95,.75],fogD:.0004},
  cloudy:{el:38,az:200,wave:2.2,sunI:.65,expo:.9,sunC:[.9,.93,.96],water:[.13,.18,.18],envZ:[.5,.53,.57],envH:[.62,.66,.72],fog:[.62,.66,.72],fogD:.0009}};
const cur=WX[Q.wx||'sunny'];renderer.toneMappingExposure=cur.expo;
const scene=new THREE.Scene();scene.background=new THREE.Color(...cur.fog);
const C=(Q.cam||'0,6,0,0,0,200,55').split(',').map(Number);const camera=new THREE.PerspectiveCamera(C[6]||55,innerWidth/innerHeight,.3,14000);camera.position.set(C[0],C[1],C[2]);camera.lookAt(C[3],C[4],C[5]);
/* the game's helpers the sea needs, stubbed for open water */
const X0=-5000,Z0=-5000,SEA=0,UL=true,mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},rnd=(a,b)=>a+Math.random()*(b-a);
const tex=(c,rx=1,ry=1,srgb=true)=>{const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t};
const seabedTex=()=>{const c=mk(4,4);c.getContext('2d').fillRect(0,0,4,4);return tex(c)};const shoreDist=p=>float(9999);const shoreS=p=>vec4(0,0,0,0);const diyIn=p=>float(0).greaterThan(1);
const STORMU=uniform(0),FOGC=uniform(new THREE.Color(...cur.fog)),FOGD=uniform(cur.fogD);
let water;
__WN__
{
__SEA__
  const mirrorFn=Q.mirror==='0'?null:(N,dist,sky)=>{const E=TSL.cameraPosition.sub(positionWorld).normalize(),R=TSL.reflect(E.negate(),N);
    const tree=float(1).sub(smoothstep(.012,.03,R.y.add(float(.8).div(dist.add(8)).mul(N.z).mul(.5))));return mix(sky,vec3(.03,.05,.03),tree.mul(.85))};
  water=new THREE.Mesh(wg,new THREE.MeshBasicMaterial());water.material.fragmentNode=seaFrag(mirrorFn);water.rotation.x=-Math.PI/2;scene.add(water);
  const el=cur.el*Math.PI/180,az=cur.az*Math.PI/180,U=SEAU;U.sun.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)).normalize();
  U.sunC.value.setRGB(...cur.sunC).multiplyScalar(1.6);U.wcol.value.setRGB(...cur.water).multiplyScalar(.8);U.wind.value=Math.min(3.2,Math.max(.35,cur.wave/2.4));U.spec.value=Math.min(1.15,cur.sunI/3.2);
  U.skyZ.value.setRGB(cur.envZ[0]*1.5,cur.envZ[1]*1.5,cur.envZ[2]*1.5);U.skyH.value.setRGB(...cur.fog).lerp(new THREE.Color(...cur.envH),.3)}
/* headless: render into a HalfFloat target (width padded for 256-byte rows), tone-map + sRGB in JS onto a 2D canvas */
const h2f=h=>{const s=h>>15?-1:1,e=(h>>10)&31,m=h&1023;return e===0?s*m*5.960464477539063e-8:e===31?0:s*Math.pow(2,e-15)*(1+m/1024)};
const aces=(r,g,b)=>{const k=renderer.toneMappingExposure/.6;r*=k;g*=k;b*=k;const x=.59719*r+.35458*g+.04823*b,y=.076*r+.90834*g+.01566*b,z=.0284*r+.13383*g+.83777*b,f=v=>(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081),X=f(x),Y=f(y),Z=f(z);
  return[1.60475*X-.53108*Y-.07367*Z,-.10208*X+1.10813*Y-.00605*Z,-.00327*X-.07276*Y+1.07602*Z]};
const srgb=v=>{v=Math.min(1,Math.max(0,v));return Math.round(255*(v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055))};
window.SNAP=async()=>{const W=innerWidth,H=innerHeight,RW=Math.ceil(W/32)*32,RT=new THREE.RenderTarget(RW,H,{type:THREE.HalfFloatType,samples:4});camera.aspect=RW/H;camera.updateProjectionMatrix();
  renderer.setRenderTarget(RT);await renderer.renderAsync(scene,camera);renderer.setRenderTarget(null);
  const d=await renderer.readRenderTargetPixelsAsync(RT,0,0,RW,H),cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d'),im=g.createImageData(W,H),x0=(RW-W)>>1;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=((renderer.backend.isWebGPUBackend?y:H-1-y)*RW+x+x0)*4,o=(y*W+x)*4,c=aces(h2f(d[i]),h2f(d[i+1]),h2f(d[i+2]));im.data[o]=srgb(c[0]);im.data[o+1]=srgb(c[1]);im.data[o+2]=srgb(c[2]);im.data[o+3]=255}
  g.putImageData(im,0,0);RT.dispose();return cv.toDataURL('image/png')};
if(Q.off!=='1')renderer.setAnimationLoop(()=>renderer.render(scene,camera));window.READY=true;
</script></body></html>
'''
page = page.replace('__WN__', wn).replace('__SEA__', sea)
OUT.write_text(page)
print('wrote', OUT.name, len(page) // 1024, 'KB')
