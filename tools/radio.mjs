// Builds data/radio.json: Finnish live radio streams that actually play in the browser game.
// Stations come from radio-browser.info (the community station directory). Each stream is opened the way the game opens it:
// over https (the game page is https), from the game's origin; it must answer 200 with audio and keep sending data.
// Streams that also allow cross-origin reading (CORS) can be routed through Web Audio, so the game places them in 3D at the car's console.
// Helsinki FM frequencies are matched by name (list: radioasemat.fi/helsinki, Dec 2026).
import fs from 'node:fs';
const ORIGIN='https://joukops.github.io',HOSTS=['de1','de2','fi1','nl1','at1','all'];
const FREQ=[['Vermo Areena',87.6],['Yle Radio 1',87.9],['Classic Hits',88.6],['Radio Dei',89.0],['Radio Helsinki',89.7],['Kasari',90.0],['HitMix',90.3],['Easy Hits',91.1],['YleX',91.9],
  ['Radio Rock',92.5],['Classic',92.9],['Kiekkoradio',93.6],['Yle Radio Suomi',94.0],['SuomiRäp',94.9],['Aito Iskelmä',95.2],['Iskelmä',96.2],['NRJ',96.8],['Yle Mondo',97.5],['Radio Suomipop',98.1],
  ['Finest Plus FM',98.5],['Yle X3M',98.9],['SuomiRock',99.4],['Top51',100.0],['Yle Vega',101.1],['Radio Vega',101.1],['Radio City',101.4],['Loop',102.4],['Jouluradio',102.0],['Groove FM',102.8],['Järviradio',103.1],
  ['POPfm',103.7],['Bassoradio',104.6],['Basso',104.6],['Järviradio Puhe',105.0],['Nostalgia',105.5],['Radio Nova',106.2],['Radio Pooki',106.9],['Radio Patmos',107.4],['Patmos',107.4]];
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
/* the Helsinki frequency for a directory name: the longest table name that the station name starts with, or equals after dropping "Helsinki"/"FM" */
function freqOf(name){const n=norm(name).replace(/\b(helsinki|fm|finland|suomi live)\b/g,' ').replace(/\s+/g,' ').trim(),n0=norm(name);let best=null,bl=0;
  for(const[k,f]of FREQ){const kk=norm(k);if((n0===kk||n===kk||n0.startsWith(kk+' ')&&/^\s*(helsinki|fm|hifi|hd|live)\b/.test(n0.slice(kk.length)))&&kk.length>bl){best=f;bl=kk.length}}return best}
async function api(path){for(const h of HOSTS){try{const r=await fetch(`https://${h}.api.radio-browser.info/json/${path}`,{headers:{'User-Agent':'SkateHelsinki/1.0 (github.com/joukops/skate)'},signal:AbortSignal.timeout(20000)});if(r.ok)return await r.json()}catch(e){}}return[]}
/* open a stream as the game would: status, content type, CORS, and at least 24 kB of data within 9 s */
async function probe(url){const ac=new AbortController(),to=setTimeout(()=>ac.abort(),9000);try{
    const r=await fetch(url,{headers:{Origin:ORIGIN,'Icy-MetaData':'0','User-Agent':'Mozilla/5.0 (Linux; Android 14) Chrome/131 Mobile'},signal:ac.signal,redirect:'follow'});
    const ct=(r.headers.get('content-type')||'').toLowerCase(),aco=r.headers.get('access-control-allow-origin');
    if(!r.ok)return{ok:false,why:'status '+r.status};if(!/^https:/.test(r.url))return{ok:false,why:'redirects to http'};
    /* HLS (the Sanoma stations): the playlist must be readable; phones' Chrome plays it in an audio element, the game checks support itself */
    if(/mpegurl/.test(ct)){const tx=await r.text();if(!/#EXTM3U/.test(tx))return{ok:false,why:'bad playlist'};return{ok:true,ct,cors:aco==='*'||aco===ORIGIN,url:r.url,hls:true}}
    if(!/audio|ogg|mpeg|aac|octet-stream/.test(ct)||/x-scpls|text\//.test(ct))return{ok:false,why:'type '+ct};
    let n=0;const rd=r.body.getReader();while(n<24000){const{done,value}=await rd.read();if(done)break;n+=value.length}ac.abort();
    if(n<24000)return{ok:false,why:'only '+n+' bytes'};return{ok:true,ct,cors:aco==='*'||aco===ORIGIN,url:r.url}}
  catch(e){return{ok:false,why:e.name==='AbortError'?'timeout':String(e.message||e).slice(0,60)}}finally{clearTimeout(to)}}
/* asked for by name: Radio France's FIP theme streams and France Musique's Piano Zen (Radio France's own icecast, AAC) */
const WANT=[['FIP Cultes','fipcultes'],['FIP Groove','fipgroove'],['FIP Pop','fippop'],['FIP Jazz','fipjazz'],['FIP Reggae','fipreggae'],['FIP Electro','fipelectro'],['FIP Hip-Hop','fiphiphop'],['FIP Sacré Français','fipsacrefrancais'],['FIP Nouveautés','fipnouveautes'],['France Musique Piano Zen','francemusiquepianozen']];
const extraOut=[];for(const[name,slug]of WANT){let got=null;for(const u of [`https://icecast.radiofrance.fr/${slug}-hifi.aac`,`https://icecast.radiofrance.fr/${slug}-midfi.mp3`,`https://stream.radiofrance.fr/${slug}/${slug}_hifi.m3u8`]){const p=await probe(u);console.log(p.ok?'OK ':'NO ',name,'|',u,'|',p.ok?(p.cors?'cors':''):p.why);if(p.ok){got={id:'rf-'+slug,name,url:p.url||u,freq:null,cors:p.cors,hls:!!p.hls,codec:'',kbps:0,tags:'Radio France',fr:true};break}}
  if(!got){const j=await api(`stations/search?name=${encodeURIComponent(name)}&limit=10`);for(const s of j){for(const u of [s.url_resolved,s.url].filter(Boolean).map(u=>u.replace(/^http:/,'https:'))){const p=await probe(u);if(p.ok){got={id:s.stationuuid,name,url:p.url||u,freq:null,cors:p.cors,hls:!!p.hls,codec:s.codec||'',kbps:s.bitrate||0,tags:'Radio France',fr:true};break}}if(got)break}}
  if(got)extraOut.push(got);else console.log('MISSING',name)}
const byCount=await api('stations/bycountrycodeexact/FI?order=clickcount&reverse=true&hidebroken=false&limit=220');
/* every station in the Helsinki table is searched for by name too, so a station with a little-clicked or http-only entry is not missed */
const extra=[];for(const[k]of FREQ){const j=await api(`stations/search?name=${encodeURIComponent(k)}&countrycode=FI&limit=25`);extra.push(...j)}
const all=new Map();for(const s of [...byCount,...extra])if(s&&s.stationuuid&&!all.has(s.stationuuid))all.set(s.stationuuid,s);
console.log('candidates',all.size);
const good=new Map();const cand=[...all.values()].sort((a,b)=>(b.clickcount||0)-(a.clickcount||0));
async function test(s){const name=s.name.trim().replace(/\s+/g,' '),key=norm(name);if(good.has(key)&&good.get(key).cors&&!good.get(key).hls)return;
  const urls=[...new Set([s.url_resolved,s.url].filter(Boolean).flatMap(u=>/^http:/.test(u)?[u.replace(/^http:/,'https:')]:[u]))];
  for(const u of urls){const p=await probe(u);if(p.ok){const prev=good.get(key);if(!prev||p.cors&&!prev.cors||prev.hls&&!p.hls)good.set(key,{id:s.stationuuid,name,url:p.url||u,freq:freqOf(name),cors:p.cors,hls:!!p.hls,codec:s.codec||'',kbps:s.bitrate||0,tags:(s.tags||'').split(',').slice(0,3).join(', '),clicks:s.clickcount||0});console.log('OK ',p.cors?'cors':'    ',name,'|',u);return}
    else console.log('NO ',name,'|',u,'|',p.why)}}
for(let i=0;i<cand.length;i+=8)await Promise.all(cand.slice(i,i+8).map(test));
let L=[...good.values()];
/* the FM stations heard in Helsinki first, in dial order, then the most listened-to web stations */
L.sort((a,b)=>(a.freq==null)-(b.freq==null)||(a.freq!=null?a.freq-b.freq:b.clicks-a.clicks));
const fm=L.filter(s=>s.freq!=null),web=L.filter(s=>s.freq==null).slice(0,Math.max(0,60-fm.length));
/* one entry per frequency: the most listened-to stream of it */
const seen=new Map();for(const s of fm){const o=seen.get(s.freq);if(!o||(o.hls&&!s.hls)||(s.hls===o.hls&&((s.cors&&!o.cors)||(s.cors===o.cors&&s.clicks>o.clicks))))seen.set(s.freq,s)}
L=[...[...seen.values()].sort((a,b)=>a.freq-b.freq),...extraOut,...web];
/* what is playing: a source the game can read from the page (CORS allowed): Radio France's live API for its webradios, or the stream
   server's Icecast status page (title per mount). The method found is stored with the station; the game asks every 20 s. */
async function getJ(u){try{const r=await fetch(u,{headers:{Origin:ORIGIN,'User-Agent':'Mozilla/5.0 (Linux; Android 14) Chrome/131 Mobile'},signal:AbortSignal.timeout(8000)});const aco=r.headers.get('access-control-allow-origin');const tx=await r.text();let j=null;try{j=JSON.parse(tx)}catch(e){}return{ok:r.ok,cors:aco==='*'||aco===ORIGIN,j,tx:tx.slice(0,300)}}catch(e){return{ok:false}}}
const pick=(o,ks)=>{for(const k of ks){let v=o;for(const p of k.split('.')){v=v&&v[p]}if(typeof v==='string'&&v.trim())return v.trim()}return null};
async function metaFor(st){
  if(st.fr){const slug=st.id.replace(/^rf-/,''),sta=slug.startsWith('fip')?'fip':'francemusique',wr=slug.replace(/^(fip|francemusique)/,(m)=>m+'_');
    const RFID={fipgroove:66,fipjazz:65,fippop:78,fipreggae:71,fipelectro:74,fiphiphop:95,fipnouveautes:70,fipsacrefrancais:96,fipcultes:97,francemusiquepianozen:412};
    for(const u of [`https://api.radiofrance.fr/livemeta/pull/${RFID[slug]||0}`,`https://www.radiofrance.fr/${sta}/api/live/webradios/${wr}`,`https://www.radiofrance.fr/api/live/webradios/${wr}`,`https://icecast.radiofrance.fr/status-json.xsl`,`https://www.radiofrance.fr/${sta}/api/live`]){const r=await getJ(u);console.log('META',st.name,u,r.ok,r.cors,(r.tx||'').replace(/\s+/g,' ').slice(0,160));if(r.ok&&r.cors&&r.j)return{type:'rf',url:u}}}
  try{const r=await fetch(st.url,{method:'OPTIONS',headers:{Origin:ORIGIN,'Access-Control-Request-Method':'GET','Access-Control-Request-Headers':'icy-metadata'},signal:AbortSignal.timeout(6000)});console.log('ICY',st.name,r.status,r.headers.get('access-control-allow-headers'),r.headers.get('access-control-expose-headers'))}catch(e){console.log('ICY',st.name,'fail')}
  try{const U=new URL(st.url),mount=U.pathname;for(const u of [`${U.origin}/status-json.xsl`]){const r=await getJ(u);if(!r.ok||!r.j||!r.j.icestats)continue;let src=r.j.icestats.source;src=Array.isArray(src)?src:src?[src]:[];const s=src.find(x=>(x.listenurl||'').endsWith(mount));
      console.log('META',st.name,u,'cors',r.cors,s?('title: '+(s.title||s.yp_currently_playing||'')):'no mount');if(r.cors&&s&&(s.title||s.yp_currently_playing))return{type:'ice',url:u,mount}}}catch(e){}
  return null}
for(const s of L){const m=await metaFor(s);if(m)s.meta=m}
console.log('with now-playing:',L.filter(s=>s.meta).map(s=>s.name).join(', '));
fs.writeFileSync('data/radio.json',JSON.stringify({made:new Date().toISOString().slice(0,10),source:'radio-browser.info; Helsinki FM frequencies: radioasemat.fi',list:L.map(({clicks,...s})=>s)}));
console.log('kept',L.length,'of which FM',seen.size,'with CORS',L.filter(s=>s.cors).length);
console.log('FM stations without a working stream:',FREQ.filter(([k,f])=>!seen.has(f)).map(x=>x[0]).join(', '));
