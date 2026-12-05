// one-off: which Radio France livemeta ids exist, and what each is playing now (to match ids to FIP webradios)
const ids=[...Array(140).keys()].map(i=>i+1).concat([...Array(40).keys()].map(i=>i+400));
for(const id of ids){try{const r=await fetch(`https://api.radiofrance.fr/livemeta/pull/${id}`,{signal:AbortSignal.timeout(6000)});if(!r.ok)continue;const j=await r.json();const L=j.levels&&j.levels[0];const cur=L&&L.items&&L.items[L.position];const s=cur&&j.steps[cur];
  console.log('ID',id,Object.keys(j).join(','),'|',s?[s.title,s.authors,s.performers,s.titreAlbum,s.anneeEditionMusique,s.label].filter(Boolean).join(' / '):JSON.stringify(j).slice(0,200))}catch(e){}}
