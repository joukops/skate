// Fetches CC0 city sounds from Freesound (needs repo secret FREESOUND_API_KEY), trims and encodes them
// with ffmpeg into data/sfx/<name>.ogg (Opus, mono), and writes data/sfx/credits.json.
// Edit the list below and re-run the workflow to swap a sound; a fixed "id" pins a specific recording.
import fs from 'fs';import {execFileSync} from 'child_process';
const KEY=process.env.FREESOUND_API_KEY;if(!KEY){console.error('FREESOUND_API_KEY secret missing');process.exit(1)}
const OUT='data/sfx';fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});fs.mkdirSync('/tmp/sfx',{recursive:true});
// name, search queries (Helsinki / Finnish / Nordic first, generic last), min/max length in s, seconds to keep, loop?, how many variants
const LIST=[
 ['city_traffic',['Helsinki traffic','distant city traffic ambience'],20,900,40,true,3,null,null,[454995,776090,672063]],
 ['city_calm',['Stockholm street ambience','quiet residential street ambience'],20,900,40,true,2,null,null,[614002,824369]],
 ['harbour_gulls',['Helsinki seagulls','herring gull','seagulls harbour','gulls sea'],10,900,30,true,3,/gull|lokki|mås|seagull/i],
 ['harbour_water',['Baltic sea harbour water','water lapping pier','water lapping boat hull','harbour water lapping'],10,900,30,true,2,/lap|splash|water|wave|harbo/i,/rusty|engine|motor|rain/i],
 ['shore_lapping',['Baltic sea shore small waves','lake shore small waves lapping','gentle waves rocks shore','small waves lapping shore'],10,900,30,true,3,/wave|lap|shore|lake|beach|ripple/i,/waterfall|ocean surf|storm/i],
 ['wind',['Finland wind','nordic wind ambience','wind trees birch','wind ambience outdoor'],15,900,40,true,2],
 ['park_birds',['Finland forest birds','Helsinki park birds','chaffinch song','blackbird song city','birdsong spring forest Sweden'],15,900,40,true,3,/bird|lintu|song|chaffinch|blackbird|forest|metsä/i,/jackdaw|crow|road/i],
 ['crowd',['Helsinki market square','Kauppatori','outdoor market crowd','pedestrian street walla','people walking talking square'],15,900,30,true,2,/crowd|market|people|walla|square|chatter|pedestrian|street/i,/tram|ferry|bus|train|interior|café|cafe|construction|pile|machine|drill|traffic/i],
 ['tram_run',['Helsinki tram passing','modern tram passing','low floor tram passing','tram passing street','streetcar passing'],4,90,12,false,3,/pass|tram|streetcar|raitiovaunu|spårvagn/i,/tunnel|fan|interior|inside|announcement/i],
 ['tram_inside',['tram interior ride','inside tram moving','light rail interior'],8,300,20,true,1],
 ['tram_bell',['tram bell','streetcar bell','tram bell ding'],.3,8,3,false,2,/bell|ding|kello/i],
 ['car_door_open',['car door open'],.3,6,2,false,1],
 ['car_door_close',['car door close','car door slam'],.3,6,2,false,1],
 ['car_engine',['small car engine idle','three cylinder engine idle','car engine idle'],4,120,8,true,1],
 ['car_crash',['car crash metal impact','car collision'],.5,10,4,false,2],
 ['skate_roll',['skateboard rolling','skateboard roll asphalt'],3,120,8,true,1],
 ['footsteps',['footsteps concrete walking','footsteps pavement','footsteps asphalt outdoor'],3,120,8,true,1,/step/i,/wood|floor|stairs|indoor|snow/i],
];
const api=async(u)=>{for(let k=0;k<4;k++){const r=await fetch(u+(u.includes('?')?'&':'?')+'token='+KEY);if(r.ok)return r.json();console.log('retry',r.status,u.slice(0,90));await new Promise(s=>setTimeout(s,3000*(k+1)))}return{results:[]}};   /* a failed search is skipped, not fatal */
const credits=[];
const used=new Set();
for(const[name,qs,dmin,dmax,keep,loop,count,need,avoid,pins]of LIST){const hits=[];
  for(const id of pins||[]){const r=await api(`https://freesound.org/apiv2/sounds/${id}/?fields=id,name,username,license,duration,previews,url,tags`);if(r&&r.previews&&!used.has(r.id)){used.add(r.id);hits.push({...r,q:'pinned'})}}   /* chosen by hand */
  for(const q of qs){if(hits.length>=count)break;const f=`license:"Creative Commons 0" duration:[${dmin} TO ${dmax}]`;
    const j=await api(`https://freesound.org/apiv2/search/text/?query=${encodeURIComponent(q)}&filter=${encodeURIComponent(f)}&sort=rating_desc&page_size=15&fields=id,name,username,license,duration,previews,url,num_ratings,tags`);
    for(const r of j.results||[]){if(hits.length>=count)break;if(!r.previews||!r.previews['preview-hq-ogg']||used.has(r.id))continue;const txt=r.name+' '+(r.tags||[]).join(' ');if(need&&!need.test(txt)||avoid&&avoid.test(txt))continue;   /* the name or tags must say what it is */if(hits.some(h=>h.username===r.username&&hits.length<count-1))continue;used.add(r.id);hits.push({...r,q})}}
  if(!hits.length){console.log('none for',name);continue}
  for(let k=0;k<hits.length;k++){const hit=hits[k],fn=`${name}_${k+1}`;
    const src=`/tmp/sfx/${fn}.src.ogg`;const b=Buffer.from(await (await fetch(hit.previews['preview-hq-ogg'])).arrayBuffer());fs.writeFileSync(src,b);
    const len=Math.min(keep,hit.duration),fd=loop?Math.min(1.5,len/6):Math.min(.05,len/10);
    // mono, loudness-normalised, faded ends (loops get a longer fade; the game crossfades two copies)
    execFileSync('ffmpeg',['-y','-loglevel','error','-i',src,'-t',String(len),'-ac','1','-ar','48000','-af',`loudnorm=I=-20:TP=-2,afade=t=in:d=${fd},afade=t=out:st=${Math.max(0,len-fd)}:d=${fd}`,'-c:a','libopus','-b:a',loop?'48k':'64k',`${OUT}/${fn}.ogg`]);
    credits.push({file:fn,id:hit.id,title:hit.name,author:hit.username,license:hit.license,url:hit.url,query:hit.q,seconds:+len.toFixed(1),loop});console.log(fn,'<-',hit.name,'by',hit.username,'('+hit.q+')')}}
fs.writeFileSync(`${OUT}/credits.json`,JSON.stringify(credits,null,1));
