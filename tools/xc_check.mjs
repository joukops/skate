// Checks the Xeno-canto connection (repo secret XENOCANTO_API_KEY): a few searches for Finnish grade-A recordings, counts and samples printed. Downloads nothing.
const KEY=process.env.XENOCANTO_API_KEY;if(!KEY){console.error('XENOCANTO_API_KEY secret missing');process.exit(1)}
const Q=['sp:"turdus merula" cnt:finland q:A','sp:"fringilla coelebs" cnt:finland q:A','sp:"larus argentatus" cnt:finland q:A','sp:"parus major" cnt:finland q:A'];
for(const q of Q){const r=await fetch(`https://xeno-canto.org/api/3/recordings?query=${encodeURIComponent(q)}&key=${KEY}&per_page=50`);
  if(!r.ok){console.log(q,'->',r.status,(await r.text()).slice(0,200));continue}
  const j=await r.json(),recs=j.recordings||[],lic={};for(const x of recs){const l=(x.lic||'').replace(/^.*licenses\//,'').replace(/\/.*$/,'');lic[l]=(lic[l]||0)+1}
  console.log(q,'->',j.numRecordings,'recordings; licences on first page:',JSON.stringify(lic));
  for(const x of recs.slice(0,3))console.log('   XC'+x.id,x.en,'|',x.type,'|',x.length,'|',x.rec,'|',x.loc)}
