// Fetches grade-A bird recordings from Xeno-canto (repo secret XENOCANTO_API_KEY) for the commonest Helsinki species,
// in order of preference: Helsinki, southern Finland, the rest of Finland, the other Nordic countries, then Europe.
// No-derivatives (ND) licences are skipped, since the recordings are cut into short clips. Each recording is cleaned
// (rumble filtered, loudness evened) and cut into its clearest calls or song phrases with ffmpeg's silence detection.
// Output: data/birds/<code>_<n>.ogg and data/birds/birds.json (species, Finnish/English/scientific names, habitats, clip credits).
import fs from 'fs';import {execFileSync} from 'child_process';
const KEY=process.env.XENOCANTO_API_KEY;if(!KEY){console.error('XENOCANTO_API_KEY secret missing');process.exit(1)}
const OUT='data/birds',TMP='/tmp/birds';fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});fs.mkdirSync(TMP,{recursive:true});
const RECS=+(process.env.RECS||2),CLIPS=+(process.env.CLIPS||3);
// code, scientific, Finnish, English, habitats (where it calls in the game), lowest useful frequency (Hz)
const SP=[
 ['hergul','Larus argentatus','harmaalokki','European Herring Gull',['shore','water','city'],200],
 ['comgul','Larus canus','kalalokki','Common Gull',['shore','water','park'],250],
 ['bhgul','Chroicocephalus ridibundus','naurulokki','Black-headed Gull',['shore','water','park'],250],
 ['hoocro','Corvus cornix','varis','Hooded Crow',['city','park','shore'],200],
 ['jackda','Coloeus monedula','naakka','Western Jackdaw',['city','park'],250],
 ['rocpig','Columba livia','kesykyyhky','Rock Dove',['city'],120],
 ['woopig','Columba palumbus','sepelkyyhky','Common Wood Pigeon',['park','woods'],120],
 ['houspa','Passer domesticus','varpunen','House Sparrow',['city'],600],
 ['gretit','Parus major','talitiainen','Great Tit',['park','woods','city'],1200],
 ['blutit','Cyanistes caeruleus','sinitiainen','Eurasian Blue Tit',['park','woods'],1500],
 ['blackb','Turdus merula','mustarastas','Common Blackbird',['park','woods','city'],600],
 ['fieldf','Turdus pilaris','räkättirastas','Fieldfare',['park','woods'],600],
 ['chaffi','Fringilla coelebs','peippo','Common Chaffinch',['park','woods'],1200],
 ['wilwar','Phylloscopus trochilus','pajulintu','Willow Warbler',['woods','park'],1800],
 ['robin','Erithacus rubecula','punarinta','European Robin',['woods','park'],1200],
 ['magpie','Pica pica','harakka','Eurasian Magpie',['city','park'],400],
 ['mallar','Anas platyrhynchos','sinisorsa','Mallard',['shore','water'],150],
 ['bargoo','Branta leucopsis','valkoposkihanhi','Barnacle Goose',['shore','park','water'],200],
 ['starli','Sturnus vulgaris','kottarainen','Common Starling',['park','city'],600],
 ['comswi','Apus apus','tervapääsky','Common Swift',['city','sky'],1500],
];
const TIERS=[['Helsinki','loc:helsinki cnt:finland'],['southern Finland','cnt:finland box:59.7,19.5,61.6,31.6'],['Finland','cnt:finland'],
 ...['sweden','norway','denmark','iceland'].map(c=>['Nordic',`cnt:${c}`]),['Europe','area:europe']];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function search(q){for(let k=0;k<4;k++){const r=await fetch(`https://xeno-canto.org/api/3/recordings?query=${encodeURIComponent(q)}&key=${KEY}&per_page=100`);if(r.ok)return(await r.json()).recordings||[];console.log('retry',r.status,q);await sleep(3000*(k+1))}return[]}
const secs=s=>{const p=String(s||'0').split(':').map(Number);return p.length===2?p[0]*60+p[1]:p.length===3?p[0]*3600+p[1]*60+p[2]:+p[0]||0};
const out=[];
for(const[code,sci,fi,en,hab,lo]of SP){const picked=[];
  for(const[tier,tq]of TIERS){if(picked.length>=RECS)break;
    const rs=(await search(`sp:"${sci}" q:A ${tq}`)).filter(x=>!/-nd/.test(x.lic||'')&&!picked.some(p=>p.id===x.id)&&secs(x.length)>=3&&secs(x.length)<=600);
    rs.sort((a,b)=>(a.also||[]).filter(Boolean).length-(b.also||[]).filter(Boolean).length);   /* fewest other birds in the background first */
    const byRec=new Set(picked.map(p=>p.rec));for(const x of rs){if(picked.length>=RECS)break;if(byRec.has(x.rec)&&rs.some(y=>!byRec.has(y.rec)&&!picked.includes(y)))continue;picked.push({...x,tier});byRec.add(x.rec)}}
  const clips=[];
  for(const x of picked){const src=`${TMP}/${x.id}.mp3`,wav=`${TMP}/${x.id}.wav`;
    try{const r=await fetch(x.file.startsWith('http')?x.file:'https:'+x.file);if(!r.ok)throw new Error(r.status);fs.writeFileSync(src,Buffer.from(await r.arrayBuffer()))}catch(e){console.log('download failed',x.id,e.message);continue}
    execFileSync('ffmpeg',['-y','-loglevel','error','-i',src,'-ac','1','-ar','48000','-af',`highpass=f=${lo},loudnorm=I=-18:TP=-1.5`,wav]);
    const r2=execFileSync('bash',['-c',`ffmpeg -hide_banner -i ${wav} -af silencedetect=noise=-38dB:d=0.35 -f null - 2>&1 || true`]).toString();
    const dur=secs(x.length)||+(/Duration: (\d+):(\d+):([\d.]+)/.exec(r2)||[0,0,0,0]).slice(1).reduce((a,v,i)=>a+v*[3600,60,1][i],0);
    const S=[...r2.matchAll(/silence_start: ([\d.]+)/g)].map(m=>+m[1]),E=[...r2.matchAll(/silence_end: ([\d.]+)/g)].map(m=>+m[1]);
    // sound = the gaps between silences
    let segs=[],t=0;for(let i=0;i<S.length;i++){if(S[i]-t>.4)segs.push([t,S[i]]);t=E[i]!==undefined?E[i]:dur}if(dur-t>.4)segs.push([t,dur]);
    // join close bursts into phrases of 1.5-9 s
    const ph=[];for(const s of segs){const l=ph[ph.length-1];if(l&&s[0]-l[1]<.9&&s[1]-l[0]<9)l[1]=s[1];else ph.push([...s])}
    const good=ph.filter(p=>p[1]-p[0]>=1.2).map(p=>[Math.max(0,p[0]-.25),Math.min(dur,Math.min(p[1],p[0]+9)+.3)]).sort((a,b)=>(b[1]-b[0])-(a[1]-a[0])).slice(0,CLIPS);
    if(!good.length)good.push([0,Math.min(dur,6)]);
    for(const[a,b]of good){const n=clips.length+1,fn=`${code}_${n}`,L=b-a;
      execFileSync('ffmpeg',['-y','-loglevel','error','-ss',String(a),'-t',String(L),'-i',wav,'-af',`afade=t=in:d=0.08,afade=t=out:st=${Math.max(0,L-.25)}:d=0.25`,'-c:a','libopus','-b:a','56k',`${OUT}/${fn}.ogg`]);
      clips.push({file:fn,xc:+x.id,url:`https://xeno-canto.org/${x.id}`,rec:x.rec,lic:x.lic,type:x.type||'',loc:x.loc||'',cnt:x.cnt||'',date:x.date||'',rmk:(x.rmk||'').slice(0,400),tier:x.tier,also:(x.also||[]).filter(Boolean),secs:+L.toFixed(1)})}
    console.log(code,'XC'+x.id,x.tier,x.loc,'->',good.length,'clips');await sleep(500)}
  out.push({code,sci,fi,en,hab,clips})}
fs.writeFileSync(`${OUT}/birds.json`,JSON.stringify(out,null,1));
console.log('species with clips:',out.filter(s=>s.clips.length).length,'/',out.length,'clips:',out.reduce((a,s)=>a+s.clips.length,0));
