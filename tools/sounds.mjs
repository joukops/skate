// Fetches CC0 city sounds from Freesound (needs repo secret FREESOUND_API_KEY), trims and encodes them
// with ffmpeg into data/sfx/<name>.ogg (Opus, mono), and writes data/sfx/credits.json.
// Edit the list below and re-run the workflow to swap a sound; a fixed "id" pins a specific recording.
import fs from 'fs';import {execFileSync} from 'child_process';
const KEY=process.env.FREESOUND_API_KEY;if(!KEY){console.error('FREESOUND_API_KEY secret missing');process.exit(1)}
const OUT='data/sfx';
// ONLY=name1,name2 fetches just those sounds and keeps every other file as it is (no full refetch)
const ONLY=(process.env.ONLY||'').split(',').map(x=>x.trim()).filter(Boolean);
if(!ONLY.length)fs.rmSync(OUT,{recursive:true,force:true});else for(const f of fs.readdirSync(OUT))if(ONLY.some(n=>f.startsWith(n+'_')))fs.rmSync(OUT+'/'+f);
fs.mkdirSync(OUT,{recursive:true});fs.mkdirSync('/tmp/sfx',{recursive:true});
// name, search queries (Helsinki / Finnish / Nordic first, generic last), min/max length in s, seconds to keep, loop?, how many variants
const LIST=[
 ['city_traffic',['Helsinki traffic','Helsinki street ambience','Stockholm traffic ambience','Oslo street ambience','Copenhagen street traffic','distant city traffic ambience','city street ambience morning'],20,900,60,true,6,/city|street|traffic|urban|town|road|kaupunki|gata/i,/train|rail|metro|subway|siren|interior|indoor|mexico|spain|spanish|españ|madrid|barcelona|latin|argentin|chile|peru|colombia|speech|talk to|interview|narrat/i,[454995,776090,672063]],
 ['city_calm',['Helsinki residential street','Stockholm street ambience','Tallinn old town ambience','quiet residential street ambience','courtyard ambience city','quiet street evening ambience'],20,900,60,true,5,/street|residential|courtyard|alley|town|city|quiet|park|neighbo/i,/train|rail|metro|subway|siren|interior|indoor|mexico|spain|spanish|españ|madrid|barcelona|latin|argentin|chile|peru|colombia|speech|talk to|interview|narrat/i,[614002,824369]],
 ['harbour_gulls',['Helsinki seagulls','herring gull','seagulls harbour','gulls sea'],10,900,30,true,3,/gull|lokki|mås|seagull/i],
 ['harbour_water',['Baltic sea harbour water','water lapping pier','water lapping boat hull','harbour water lapping'],10,900,30,true,2,/lap|splash|water|wave|harbo/i,/rusty|engine|motor|rain/i],
 ['shore_lapping',['Baltic sea shore small waves','lake shore small waves lapping','gentle waves rocks shore','small waves lapping shore'],10,900,30,true,3,/wave|lap|shore|lake|beach|ripple/i,/waterfall|ocean surf|storm/i],
 ['wind',['Finland wind','nordic wind ambience','wind trees birch','wind ambience outdoor'],15,900,40,true,2],
 ['park_birds',['Finland forest birds','Helsinki park birds','chaffinch song','blackbird song city','birdsong spring forest Sweden'],15,900,40,true,3,/bird|lintu|song|chaffinch|blackbird|forest|metsä/i,/jackdaw|crow|road/i],
 ['crowd',['Helsinki market square','Kauppatori','Helsinki people walking','Stockholm square crowd','pedestrian street walla','outdoor market crowd','people walking talking square'],15,900,30,true,4,/crowd|market|people|walla|square|chatter|pedestrian|street/i,/tram|ferry|bus|interior|café|cafe|construction|pile|machine|drill|traffic|train|rail|metro|subway|siren|interior|indoor|mexico|spain|spanish|españ|madrid|barcelona|latin|argentin|chile|peru|colombia|speech|talk to|interview|narrat/i],
 ['tram_run',['Helsinki tram passing','modern tram passing','low floor tram passing','tram passing street','streetcar passing'],4,90,12,false,3,/pass|tram|streetcar|raitiovaunu|spårvagn/i,/tunnel|fan|interior|inside|announcement/i],
 ['tram_far',['Helsinki tram distant','raitiovaunu','tram squeal curve','tram wheels squeal','tram street ambience','streetcar distant','tram passing distant','tram rumble'],4,300,18,false,6,/tram|streetcar|raitio|spårvagn|straßenbahn|strassenbahn/i,/interior|inside|announcement|bell|train|metro|subway|tunnel|toy|model/i],
 ['tram_inside',['tram interior ride','inside tram moving','light rail interior'],8,300,20,true,1],
 ['tram_bell',['tram bell','streetcar bell','tram bell ding'],.3,8,3,false,2,/bell|ding|kello/i],
 ['ship_horn',['ship horn distant','ferry horn harbour','ship horn'],2,60,12,false,3,/horn|foghorn|ship|ferry|boat/i,/car|train|bike/i],
 ['boat_far',['motorboat passing distance','boat engine distant water','small boat passing'],8,300,20,false,3,/boat|motor|engine|ship/i,/car|road/i],
 ['marina_rigging',['sailboat rigging clanging marina','marina halyard wind','harbour boats creaking'],15,900,40,true,2,/rig|halyard|mast|marina|boat|harbo/i],
 ['church_bells',['Helsinki church bells','church bells Finland','church bells distant'],10,300,30,false,2,/bell|church|kirkko|kyrka/i],
 ['playground',['children playground distant','kids playing park','school yard children'],15,900,30,true,2,/child|kid|play|school/i,/indoor|classroom/i],
 ['dog_bark',['dog barking distance','dog bark outdoor','dog barking far'],1,30,6,false,3,/dog|bark/i,/indoor|growl/i],
 ['bike_bell',['bicycle bell','bike bell ring'],.3,5,2,false,2,/bell|ring/i,/church|door|tram/i],
 ['airplane',['airplane flyover high','jet passing high altitude','plane overhead distant'],10,120,25,false,2,/plane|jet|aircraft|flyover|airliner/i,/propeller|helicopter|inside|cabin/i],
 ['construction_far',['construction site distant','building site ambience','construction hammering distant'],15,900,40,true,2,/construct|building site|hammer|crane/i],
 ['leaves',['leaves rustling wind trees','wind in leaves','aspen leaves wind','birch leaves wind Finland'],15,900,40,true,2,/leaf|leaves|rustl|tree/i,/footstep|walking|train|rail|truck|traffic|road|car|street|camp/i],
 ['rain',['rain on pavement city','light rain ambience','rain on street'],15,900,40,true,2,/rain/i,/thunder|roof|car|window|indoor/i],
 ['car_door_open',['car door open'],.3,6,2,false,1],
 ['car_door_close',['car door close','car door slam'],.3,6,2,false,1],
 ['car_engine',['small car engine idle','three cylinder engine idle','car engine idle'],4,120,8,true,1],
 ['car_crash',['car crash metal impact','car collision'],.5,10,4,false,2],
 ['skate_roll',['skateboard rolling','skateboard roll asphalt'],3,120,8,true,1],
 ['footsteps',['footsteps concrete walking','footsteps pavement','footsteps asphalt outdoor'],3,120,8,true,1,/step/i,/wood|floor|stairs|indoor|snow/i],
 ['wade',['wading through water','walking in shallow water','wading lake'],3,120,10,true,1,/wad|shallow|water|splash/i,/rain|river flow|waterfall|boat/i],
 ['swim',['breaststroke swimming','swimming strokes lake','swimming splashes'],3,120,10,true,1,/swim|stroke|splash/i,/pool party|crowd|indoor pool|children/i],
 ['splash',['water splash','big splash','jump into water','splash'],.3,15,2.5,false,2,/splash|jump|plunge|dive/i,/rain|drip|tap|bubble/i],
];
const api=async(u)=>{for(let k=0;k<4;k++){const r=await fetch(u+(u.includes('?')?'&':'?')+'token='+KEY);if(r.ok)return r.json();console.log('retry',r.status,u.slice(0,90));await new Promise(s=>setTimeout(s,3000*(k+1)))}return{results:[]}};   /* a failed search is skipped, not fatal */
const credits=[];
const used=new Set([139981,623605,537332,410650,651254,380784,455399]);   /* never again: Spanish/Portuguese speech, a train whistle, a pile driver, 'tram' clips with no tram (also AMB_BAN in the game) */
const SKIP={soundandmelodies:16,Villehardt:4,ilmari_freesound:3};   /* recordists who start with a spoken description: skip the opening */
for(const[name,qs,dmin,dmax,keep,loop,count,need,avoid,pins]of LIST){if(ONLY.length&&!ONLY.includes(name))continue;const hits=[];
  for(const id of pins||[]){const r=await api(`https://freesound.org/apiv2/sounds/${id}/?fields=id,name,username,license,duration,previews,url,tags`);if(r&&r.previews&&!used.has(r.id)){used.add(r.id);hits.push({...r,q:'pinned'})}}   /* chosen by hand */
  for(const q of qs){if(hits.length>=count)break;const f=`license:"Creative Commons 0" duration:[${dmin} TO ${dmax}]`;
    const j=await api(`https://freesound.org/apiv2/search/text/?query=${encodeURIComponent(q)}&filter=${encodeURIComponent(f)}&sort=rating_desc&page_size=15&fields=id,name,username,license,duration,previews,url,num_ratings,tags`);
    for(const r of j.results||[]){if(hits.length>=count)break;if(!r.previews||!r.previews['preview-hq-ogg']||used.has(r.id))continue;const txt=r.name+' '+(r.tags||[]).join(' ');if(need&&!need.test(txt)||avoid&&avoid.test(txt))continue;   /* the name or tags must say what it is */if(hits.some(h=>h.username===r.username&&hits.length<count-1))continue;used.add(r.id);hits.push({...r,q})}}
  if(!hits.length){console.log('none for',name);continue}
  for(let k=0;k<hits.length;k++){const hit=hits[k],fn=`${name}_${k+1}`;
    const src=`/tmp/sfx/${fn}.src.ogg`;const b=Buffer.from(await (await fetch(hit.previews['preview-hq-ogg'])).arrayBuffer());fs.writeFileSync(src,b);
    const sk=Math.min(SKIP[hit.username]||(loop?2:0),Math.max(0,hit.duration-keep)),room=Math.max(0,hit.duration-sk-keep),st=loop?sk+Math.random()*room:sk,len=Math.min(keep,hit.duration-st),fd=loop?Math.min(1.5,len/6):Math.min(.05,len/10);   /* loops: a random stretch of the recording, after any spoken intro */
    // mono, loudness-normalised, faded ends (loops get a longer fade; the game crossfades two copies)
    execFileSync('ffmpeg',['-y','-loglevel','error','-ss',String(st),'-i',src,'-t',String(len),'-ac','1','-ar','48000','-af',`loudnorm=I=-20:TP=-2,afade=t=in:d=${fd},afade=t=out:st=${Math.max(0,len-fd)}:d=${fd}`,'-c:a','libopus','-b:a',loop?'48k':'64k',`${OUT}/${fn}.ogg`]);
    credits.push({file:fn,id:hit.id,title:hit.name,author:hit.username,license:hit.license,url:hit.url,query:hit.q,seconds:+len.toFixed(1),loop});console.log(fn,'<-',hit.name,'by',hit.username,'('+hit.q+')')}}
let all=credits;if(ONLY.length){let old=[];try{old=JSON.parse(fs.readFileSync(`${OUT}/credits.json`,'utf8'))}catch(e){}all=old.filter(c=>!ONLY.some(n=>c.file.startsWith(n+'_'))).concat(credits)}
fs.writeFileSync(`${OUT}/credits.json`,JSON.stringify(all,null,1));
