// Fetches grade-A bird recordings from Xeno-canto (repo secret XENOCANTO_API_KEY) for the commonest Helsinki species,
// in order of preference: Helsinki, southern Finland, the rest of Finland, the other Nordic countries, then Europe.
// No-derivatives (ND) licences are skipped, since the recordings are cut into short clips. Each recording is cleaned
// (rumble filtered, loudness evened) and cut into its clearest calls or song phrases with ffmpeg's silence detection.
// Output: data/birds/<code>_<n>.ogg and data/birds/birds.json (species, Finnish/English/scientific names, habitats, clip credits).
import fs from 'fs';import {execFileSync} from 'child_process';
const KEY=process.env.XENOCANTO_API_KEY;if(!KEY){console.error('XENOCANTO_API_KEY secret missing');process.exit(1)}
// ONLY=code,code (workflow input 'only'): fetch just those species and merge them into the existing data/birds, keeping the rest.
const ONLY=(process.env.ONLY||'').split(',').map(x=>x.trim()).filter(Boolean);
const OUT='data/birds',TMP='/tmp/birds';if(!ONLY.length)fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});fs.mkdirSync(TMP,{recursive:true});
if(ONLY.length)for(const f of fs.readdirSync(OUT))if(ONLY.some(c=>f.startsWith(c+'_')))fs.rmSync(`${OUT}/${f}`);
const MINCLIPS=+(process.env.MINCLIPS||50),MAXRECS=30,CLIPS=+(process.env.CLIPS||6);   /* at least MINCLIPS clips per species, at most CLIPS from one recording */
// code, scientific, Finnish, English, habitats (where it calls in the game; the game adds city greenery for the common city birds), lowest useful frequency (Hz)
const SP=[
 ['hergul','Larus argentatus','harmaalokki','European Herring Gull',['shore','water','city'],200],
 ['comgul','Larus canus','kalalokki','Common Gull',['shore','water','park'],250],
 ['bhgul','Chroicocephalus ridibundus','naurulokki','Black-headed Gull',['shore','water','park'],250],
 ['gbbgul','Larus marinus','merilokki','Great Black-backed Gull',['shore','water'],150],
 ['lbbgul','Larus fuscus','selkälokki','Lesser Black-backed Gull',['shore','water'],200],
 ['comter','Sterna hirundo','kalatiira','Common Tern',['shore','water'],800],
 ['caster','Hydroprogne caspia','räyskä','Caspian Tern',['shore','water'],400],
 ['arcter','Sterna paradisaea','lapintiira','Arctic Tern',['shore','water'],800],
 ['hoocro','Corvus cornix','varis','Hooded Crow',['city','park','shore'],200],
 ['jackda','Coloeus monedula','naakka','Western Jackdaw',['city','park'],250],
 ['rook','Corvus frugilegus','mustavaris','Rook',['park','city'],200],
 ['raven','Corvus corax','korppi','Northern Raven',['woods','city','sky'],150],
 ['magpie','Pica pica','harakka','Eurasian Magpie',['city','park'],400],
 ['jay','Garrulus glandarius','närhi','Eurasian Jay',['woods','park'],300],
 ['rocpig','Columba livia','kesykyyhky','Rock Dove',['city'],120],
 ['woopig','Columba palumbus','sepelkyyhky','Common Wood Pigeon',['park','woods'],120],
 ['stodov','Columba oenas','uuttukyyhky','Stock Dove',['woods','park'],120],
 ['coldov','Streptopelia decaocto','turturikyyhky','Eurasian Collared Dove',['city','park'],200],
 ['houspa','Passer domesticus','varpunen','House Sparrow',['city'],600],
 ['trespa','Passer montanus','pikkuvarpunen','Eurasian Tree Sparrow',['park','field'],600],
 ['gretit','Parus major','talitiainen','Great Tit',['park','woods','city'],1200],
 ['blutit','Cyanistes caeruleus','sinitiainen','Eurasian Blue Tit',['park','woods'],1500],
 ['coatit','Periparus ater','kuusitiainen','Coal Tit',['woods'],1500],
 ['wiltit','Poecile montanus','hömötiainen','Willow Tit',['woods'],1200],
 ['cretit','Lophophanes cristatus','töyhtötiainen','European Crested Tit',['woods'],1500],
 ['lottit','Aegithalos caudatus','pyrstötiainen','Long-tailed Tit',['woods','park'],1500],
 ['nuthat','Sitta europaea','pähkinänakkeli','Eurasian Nuthatch',['park','woods'],1000],
 ['treecr','Certhia familiaris','puukiipijä','Eurasian Treecreeper',['woods'],2000],
 ['goldcr','Regulus regulus','hippiäinen','Goldcrest',['woods'],3000],
 ['wren','Troglodytes troglodytes','peukaloinen','Eurasian Wren',['woods'],1500],
 ['dunnoc','Prunella modularis','rautiainen','Dunnock',['woods','park'],1500],
 ['blackb','Turdus merula','mustarastas','Common Blackbird',['park','woods','city'],600],
 ['fieldf','Turdus pilaris','räkättirastas','Fieldfare',['park','woods'],600],
 ['sonthr','Turdus philomelos','laulurastas','Song Thrush',['woods','park'],800],
 ['redwin','Turdus iliacus','punakylkirastas','Redwing',['woods','park'],800],
 ['misthr','Turdus viscivorus','kulorastas','Mistle Thrush',['woods'],800],
 ['robin','Erithacus rubecula','punarinta','European Robin',['woods','park'],1200],
 ['thrnig','Luscinia luscinia','satakieli','Thrush Nightingale',['park','woods'],800],
 ['comred','Phoenicurus phoenicurus','leppälintu','Common Redstart',['woods','park'],1500],
 ['whinch','Saxicola rubetra','pensastasku','Whinchat',['field'],1500],
 ['wheate','Oenanthe oenanthe','kivitasku','Northern Wheatear',['shore','field'],1200],
 ['spofly','Muscicapa striata','harmaasieppo','Spotted Flycatcher',['park','woods'],2000],
 ['piefly','Ficedula hypoleuca','kirjosieppo','European Pied Flycatcher',['woods','park'],1500],
 ['chaffi','Fringilla coelebs','peippo','Common Chaffinch',['park','woods'],1200],
 ['brambl','Fringilla montifringilla','järripeippo','Brambling',['woods'],1200],
 ['grefin','Chloris chloris','viherpeippo','European Greenfinch',['park','city'],800],
 ['goldfi','Carduelis carduelis','tikli','European Goldfinch',['park'],1500],
 ['siskin','Spinus spinus','vihervarpunen','Eurasian Siskin',['woods','park'],1500],
 ['linnet','Linaria cannabina','hemppo','Common Linnet',['field'],1200],
 ['bullfi','Pyrrhula pyrrhula','punatulkku','Eurasian Bullfinch',['woods','park'],500],
 ['rosefi','Carpodacus erythrinus','punavarpunen','Common Rosefinch',['park'],1000],
 ['yellow','Emberiza citrinella','keltasirkku','Yellowhammer',['field','park'],1500],
 ['reebun','Emberiza schoeniclus','pajusirkku','Common Reed Bunting',['shore','field'],1500],
 ['waxwin','Bombycilla garrulus','tilhi','Bohemian Waxwing',['city','park'],2000],
 ['starli','Sturnus vulgaris','kottarainen','Common Starling',['park','city'],600],
 ['whiwag','Motacilla alba','västäräkki','White Wagtail',['city','shore','park'],1500],
 ['trepip','Anthus trivialis','metsäkirvinen','Tree Pipit',['woods'],1500],
 ['skylar','Alauda arvensis','kiuru','Eurasian Skylark',['field'],1200],
 ['barswa','Hirundo rustica','haarapääsky','Barn Swallow',['field','sky'],1200],
 ['houmar','Delichon urbicum','räystäspääsky','Common House Martin',['city','sky'],1500],
 ['sanmar','Riparia riparia','törmäpääsky','Sand Martin',['shore','sky'],1500],
 ['comswi','Apus apus','tervapääsky','Common Swift',['city','sky'],1500],
 ['wilwar','Phylloscopus trochilus','pajulintu','Willow Warbler',['woods','park'],1800],
 ['chiffc','Phylloscopus collybita','tiltaltti','Common Chiffchaff',['woods','park'],1800],
 ['woowar','Phylloscopus sibilatrix','sirittäjä','Wood Warbler',['woods'],2000],
 ['blackc','Sylvia atricapilla','mustapääkerttu','Eurasian Blackcap',['park','woods'],1200],
 ['garwar','Sylvia borin','lehtokerttu','Garden Warbler',['park','woods'],1200],
 ['whithr','Curruca communis','pensaskerttu','Common Whitethroat',['park','field'],1200],
 ['leswhi','Curruca curruca','hernekerttu','Lesser Whitethroat',['park'],1200],
 ['ictwar','Hippolais icterina','kultarinta','Icterine Warbler',['park'],1200],
 ['sedwar','Acrocephalus schoenobaenus','ruokokerttunen','Sedge Warbler',['shore'],1200],
 ['reewar','Acrocephalus scirpaceus','rytikerttunen','Common Reed Warbler',['shore'],1200],
 ['marwar','Acrocephalus palustris','luhtakerttunen','Marsh Warbler',['park','shore'],1200],
 ['redshr','Lanius collurio','pikkulepinkäinen','Red-backed Shrike',['field'],1000],
 ['goldor','Oriolus oriolus','kuhankeittäjä','Eurasian Golden Oriole',['woods','park'],600],
 ['cuckoo','Cuculus canorus','käki','Common Cuckoo',['woods'],300],
 ['grswoo','Dendrocopos major','käpytikka','Great Spotted Woodpecker',['woods','park'],800],
 ['blawoo','Dryocopus martius','palokärki','Black Woodpecker',['woods'],400],
 ['pheasa','Phasianus colchicus','fasaani','Common Pheasant',['park','field'],400],
 ['lapwin','Vanellus vanellus','töyhtöhyyppä','Northern Lapwing',['field'],600],
 ['curlew','Numenius arquata','kuovi','Eurasian Curlew',['field','shore'],600],
 ['snipe','Gallinago gallinago','taivaanvuohi','Common Snipe',['field','shore'],300],
 ['woodco','Scolopax rusticola','lehtokurppa','Eurasian Woodcock',['woods'],200],
 ['oyster','Haematopus ostralegus','meriharakka','Eurasian Oystercatcher',['shore'],1200],
 ['comsan','Actitis hypoleucos','rantasipi','Common Sandpiper',['shore'],1500],
 ['redsha','Tringa totanus','punajalkaviklo','Common Redshank',['shore'],800],
 ['rinplo','Charadrius hiaticula','tylli','Common Ringed Plover',['shore'],1200],
 ['greher','Ardea cinerea','harmaahaikara','Grey Heron',['shore','water'],200],
 ['cormor','Phalacrocorax carbo','merimetso','Great Cormorant',['water','shore'],200],
 ['mallar','Anas platyrhynchos','sinisorsa','Mallard',['shore','water'],150],
 ['teal','Anas crecca','tavi','Eurasian Teal',['shore','water'],500],
 ['tufduc','Aythya fuligula','tukkasotka','Tufted Duck',['water'],200],
 ['golden','Bucephala clangula','telkkä','Common Goldeneye',['water'],200],
 ['goosan','Mergus merganser','isokoskelo','Common Merganser',['water'],200],
 ['rebmer','Mergus serrator','tukkakoskelo','Red-breasted Merganser',['water'],200],
 ['eider','Somateria mollissima','haahka','Common Eider',['water','shore'],150],
 ['coot','Fulica atra','nokikana','Eurasian Coot',['water','shore'],300],
 ['grcgre','Podiceps cristatus','silkkiuikku','Great Crested Grebe',['water'],300],
 ['mutswa','Cygnus olor','kyhmyjoutsen','Mute Swan',['water','shore'],150],
 ['whoswa','Cygnus cygnus','laulujoutsen','Whooper Swan',['water','shore'],200],
 ['bargoo','Branta leucopsis','valkoposkihanhi','Barnacle Goose',['shore','park','water'],200],
 ['cangoo','Branta canadensis','kanadanhanhi','Canada Goose',['shore','park','water'],150],
 ['gragoo','Anser anser','merihanhi','Greylag Goose',['shore','water'],150],
 ['spahaw','Accipiter nisus','varpushaukka','Eurasian Sparrowhawk',['park','woods'],800],
 ['combuz','Buteo buteo','hiirihaukka','Common Buzzard',['woods','field','sky'],500],
 ['kestre','Falco tinnunculus','tuulihaukka','Common Kestrel',['field','city'],800],
 ['whteag','Haliaeetus albicilla','merikotka','White-tailed Eagle',['water','sky'],400],
 ['tawowl','Strix aluco','lehtopöllö','Tawny Owl',['woods','park'],200],
];
const REG=[['Helsinki','loc:helsinki cnt:finland'],['southern Finland','cnt:finland box:59.7,19.5,61.6,31.6'],['Finland','cnt:finland'],
 ...['sweden','norway','denmark','iceland','estonia'].map(c=>['Nordic',`cnt:${c}`]),['Europe','area:europe']];
const TIERS=[...REG.map(([n,q])=>[n+' (A)',q,'A']),...REG.filter(r=>r[0]!=='Helsinki'&&r[0]!=='southern Finland').map(([n,q])=>[n+' (B)',q,'B'])];   /* grade A from every region first; grade B only when Europe has run out of A */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function search(q){for(let k=0;k<4;k++){const r=await fetch(`https://xeno-canto.org/api/3/recordings?query=${encodeURIComponent(q)}&key=${KEY}&per_page=100`);if(r.ok)return(await r.json()).recordings||[];console.log('retry',r.status,q);await sleep(3000*(k+1))}return[]}
const secs=s=>{const p=String(s||'0').split(':').map(Number);return p.length===2?p[0]*60+p[1]:p.length===3?p[0]*3600+p[1]*60+p[2]:+p[0]||0};
const out=[];
for(const[code,sci,fi,en,hab,lo]of SP){if(ONLY.length&&!ONLY.includes(code))continue;const cand=[];
  for(const[tier,tq,qg]of TIERS){if(cand.length>=MAXRECS*2)break;
    const rs=(await search(`sp:"${sci}" q:${qg} ${tq}`)).filter(x=>!/-nd/.test(x.lic||'')&&!cand.some(p=>p.id===x.id)&&secs(x.length)>=3&&secs(x.length)<=600);
    rs.sort((a,b)=>(a.also||[]).filter(Boolean).length-(b.also||[]).filter(Boolean).length);   /* fewest other birds in the background first */
    for(const x of rs)if(!cand.some(c=>c.id===x.id))cand.push({...x,tier})}
  /* different recordists first, in tier order */
  /* location order first (Helsinki, southern Finland, Finland, Nordic, Europe); within a tier, different recordists before a second take by the same one */
  const picked=[];for(const tr of [...new Set(cand.map(c=>c.tier))]){const g=cand.filter(c=>c.tier===tr),seen=new Set(picked.map(p=>p.rec));for(const x of g)if(!seen.has(x.rec)){picked.push(x);seen.add(x.rec)}for(const x of g)if(!picked.includes(x))picked.push(x)}
  const clips=[];
  for(const x of picked){if(clips.length>=MINCLIPS||clips.length&&picked.indexOf(x)>=MAXRECS)break;const src=`${TMP}/${x.id}.mp3`,wav=`${TMP}/${x.id}.wav`;
    try{const r=await fetch(x.file.startsWith('http')?x.file:'https:'+x.file);if(!r.ok)throw new Error(r.status);fs.writeFileSync(src,Buffer.from(await r.arrayBuffer()))}catch(e){console.log('download failed',x.id,e.message);continue}
    execFileSync('ffmpeg',['-y','-loglevel','error','-i',src,'-ac','1','-ar','48000','-af',`highpass=f=${lo},loudnorm=I=-18:TP=-1.5`,wav]);
    const r2=execFileSync('bash',['-c',`ffmpeg -hide_banner -i ${wav} -af silencedetect=noise=-40dB:d=0.15 -f null - 2>&1 || true`]).toString();
    const dur=secs(x.length)||+(/Duration: (\d+):(\d+):([\d.]+)/.exec(r2)||[0,0,0,0]).slice(1).reduce((a,v,i)=>a+v*[3600,60,1][i],0);
    const S=[...r2.matchAll(/silence_start: ([\d.]+)/g)].map(m=>+m[1]),E=[...r2.matchAll(/silence_end: ([\d.]+)/g)].map(m=>+m[1]);
    // sound = the gaps between silences
    // sounding stretches = the gaps between silences; a cut is only ever made inside a silence, never through a call
    let segs=[],t=0;for(let i=0;i<S.length;i++){if(S[i]-t>.05)segs.push([t,S[i]]);t=E[i]!==undefined?E[i]:dur}if(dur-t>.05)segs.push([t,dur]);
    // join calls separated by short pauses into phrases of up to ~10 s (the join happens only at pauses); longer unbroken stretches are kept whole up to 20 s
    const ph=[];for(const s of segs){const l=ph[ph.length-1];if(l&&s[0]-l[1]<.7&&s[1]-l[0]<10)l[1]=s[1];else ph.push([...s])}
    const pad=(i,side)=>{const g=side<0?(i>0?ph[i][0]-ph[i-1][1]:ph[i][0]):(i<ph.length-1?ph[i+1][0]-ph[i][1]:dur-ph[i][1]);return Math.min(.3,g/2)};   /* padding never reaches the neighbouring call */
    const good=ph.map((p,i)=>[p[0]-pad(i,-1),p[1]+pad(i,1),p[1]-p[0]]).filter(p=>p[2]>=.8&&p[2]<=20).sort((a,b)=>Math.abs(a[2]-4)-Math.abs(b[2]-4)).slice(0,CLIPS).map(p=>[Math.max(0,p[0]),Math.min(dur,p[1])]);
    for(const[a,b]of good){const n=clips.length+1,fn=`${code}_${n}`,L=b-a;
      execFileSync('ffmpeg',['-y','-loglevel','error','-ss',String(a),'-t',String(L),'-i',wav,'-af',`afade=t=in:d=0.04,afade=t=out:st=${Math.max(0,L-.12)}:d=0.12`,'-c:a','libopus','-b:a','40k',`${OUT}/${fn}.ogg`]);
      clips.push({file:fn,xc:+x.id,url:`https://xeno-canto.org/${x.id}`,rec:x.rec,lic:x.lic,type:x.type||'',loc:x.loc||'',cnt:x.cnt||'',date:x.date||'',rmk:(x.rmk||'').slice(0,220),tier:x.tier,q:x.q||'',also:(x.also||[]).filter(Boolean),secs:+L.toFixed(1)})}
    console.log(code,'XC'+x.id,x.tier,x.loc,'->',good.length,'clips');await sleep(500)}
  out.push({code,sci,fi,en,hab,clips})}
if(ONLY.length){/* merge: the species fetched now replace their old entries; the order follows SP */let prev=[];try{prev=JSON.parse(fs.readFileSync(`${OUT}/birds.json`,'utf8'))}catch(e){}
  const by=new Map(prev.map(s=>[s.code,s]));for(const s of out)by.set(s.code,s);const ord=SP.map(r=>r[0]);const all=[...by.values()].sort((a,b)=>ord.indexOf(a.code)-ord.indexOf(b.code));out.length=0;out.push(...all)}
fs.writeFileSync(`${OUT}/birds.json`,JSON.stringify(out,null,1));
console.log('species with clips:',out.filter(s=>s.clips.length).length,'/',out.length,'clips:',out.reduce((a,s)=>a+s.clips.length,0));
