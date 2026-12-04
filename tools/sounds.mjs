// Fetches CC0 city sounds from Freesound (needs repo secret FREESOUND_API_KEY), trims and encodes them
// with ffmpeg into data/sfx/<name>.ogg (Opus, mono), and writes data/sfx/credits.json.
// Edit the list below and re-run the workflow to swap a sound; a fixed "id" pins a specific recording.
import fs from 'fs';import {execFileSync} from 'child_process';
const KEY=process.env.FREESOUND_API_KEY;if(!KEY){console.error('FREESOUND_API_KEY secret missing');process.exit(1)}
const OUT='data/sfx';fs.mkdirSync(OUT,{recursive:true});fs.mkdirSync('/tmp/sfx',{recursive:true});
// name, search queries (tried in order), min/max length in s, seconds to keep, loop?
const LIST=[
 ['city_traffic',['distant city traffic ambience','city traffic far'],20,600,30,true],
 ['harbour_gulls',['seagulls harbour','seagull city'],10,600,24,true],
 ['harbour_water',['water lapping pier','waves harbour quay'],10,600,24,true],
 ['wind',['wind ambience outdoor','wind gusts'],15,600,30,true],
 ['park_birds',['birds park spring','birdsong city park'],15,600,30,true],
 ['crowd',['crowd chatter outdoor street','people talking street ambience'],15,600,24,true],
 ['tram_pass',['tram passing','streetcar passing'],4,60,10,false],
 ['tram_bell',['tram bell','streetcar bell'],.3,8,3,false],
 ['car_door_open',['car door open'],.3,6,2,false],
 ['car_door_close',['car door close','car door slam'],.3,6,2,false],
 ['car_engine',['small car engine idle','car engine idle'],4,120,8,true],
 ['car_crash',['car crash metal impact','car collision'],.5,10,4,false],
 ['skate_roll',['skateboard rolling','skateboard roll asphalt'],3,120,8,true],
 ['footsteps',['footsteps concrete walking','footsteps pavement'],3,120,8,true],
];
const api=async(u)=>{const r=await fetch(u+(u.includes('?')?'&':'?')+'token='+KEY);if(!r.ok)throw new Error(r.status+' '+u);return r.json()};
const credits=[];
for(const[name,qs,dmin,dmax,keep,loop]of LIST){let hit=null;
  for(const q of qs){const f=`license:"Creative Commons 0" duration:[${dmin} TO ${dmax}]`;
    const j=await api(`https://freesound.org/apiv2/search/text/?query=${encodeURIComponent(q)}&filter=${encodeURIComponent(f)}&sort=rating_desc&page_size=8&fields=id,name,username,license,duration,previews,url,num_ratings`);
    hit=(j.results||[]).find(r=>r.previews&&r.previews['preview-hq-ogg']);if(hit)break}
  if(!hit){console.log('none for',name);continue}
  const src=`/tmp/sfx/${name}.src.ogg`;const b=Buffer.from(await (await fetch(hit.previews['preview-hq-ogg'])).arrayBuffer());fs.writeFileSync(src,b);
  const len=Math.min(keep,hit.duration),fd=loop?Math.min(1.5,len/6):Math.min(.05,len/10);
  // mono, loudness-normalised, faded ends (loops get a longer fade; the game crossfades two copies)
  execFileSync('ffmpeg',['-y','-loglevel','error','-i',src,'-t',String(len),'-ac','1','-ar','48000','-af',`loudnorm=I=-20:TP=-2,afade=t=in:d=${fd},afade=t=out:st=${Math.max(0,len-fd)}:d=${fd}`,'-c:a','libopus','-b:a',loop?'48k':'64k',`${OUT}/${name}.ogg`]);
  credits.push({name,id:hit.id,title:hit.name,author:hit.username,license:hit.license,url:hit.url,seconds:+len.toFixed(1),loop});console.log(name,'<-',hit.name,'by',hit.username)}
fs.writeFileSync(`${OUT}/credits.json`,JSON.stringify(credits,null,1));
