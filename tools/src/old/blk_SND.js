/* ---------------- sound: synthesised with Web Audio, no files ----------------
   city murmur (low traffic rumble and distant hiss), wind that follows the weather, the board rolling, the smart's
   three-cylinder engine following its revs and gears, tyre and wind noise, the tram's traction motor whine and rumble,
   door chimes and the pneumatic hiss. Inside the tram or the car the outside is muffled. Toggle with the speaker button. */
let AC=null,SND=null,SNDON=true;try{SNDON=localStorage.getItem('skh-snd')!=='0'}catch(e){}
function sndInit(){if(AC||!SNDON)return;try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  const nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=nb.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=.98*b+.02*w;d[i]=w*.5+b*2}   /* white + a little brown */
  const noise=()=>{const s=AC.createBufferSource();s.buffer=nb;s.loop=true;s.start(0,Math.random()*2);return s};
  const master=AC.createGain();master.gain.value=.8;master.connect(AC.destination);
  const outside=AC.createBiquadFilter();outside.type='lowpass';outside.frequency.value=18000;const outG=AC.createGain();outside.connect(outG);outG.connect(master);
  const chain=(src,type,f,q,dest)=>{const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q||.7;const g=AC.createGain();g.gain.value=0;src.connect(fl);fl.connect(g);g.connect(dest);return{fl,g}};
  const city=chain(noise(),'lowpass',260,.5,outside),hiss=chain(noise(),'bandpass',2200,.4,outside),wind=chain(noise(),'bandpass',420,.6,outside),roll=chain(noise(),'bandpass',900,.8,master);
  /* tram: motor whine (two detuned saws through a bandpass), rumble, from the nearest moving tram */
  const tw=AC.createOscillator();tw.type='sawtooth';const tw2=AC.createOscillator();tw2.type='sawtooth';const twf=AC.createBiquadFilter();twf.type='bandpass';twf.Q.value=6;const twg=AC.createGain();twg.gain.value=0;tw.connect(twf);tw2.connect(twf);twf.connect(twg);twg.connect(master);tw.start();tw2.start();
  const trum=chain(noise(),'lowpass',140,.8,master);
  /* car: firing pulses of a 3-cylinder (1.5 per revolution) plus harmonics */
  const ce=AC.createOscillator();ce.type='sawtooth';const ce2=AC.createOscillator();ce2.type='square';const cef=AC.createBiquadFilter();cef.type='lowpass';cef.Q.value=2;const ceg=AC.createGain();ceg.gain.value=0;ce.connect(cef);ce2.connect(cef);cef.connect(ceg);ceg.connect(master);ce.start();ce2.start();
  const tyre=chain(noise(),'bandpass',600,.6,master);
  SND={master,outside,outG,city,hiss,wind,roll,tw,tw2,twf,twg,trum,ce,ce2,cef,ceg,tyre,noise}}
const set=(p,v,t=.15)=>{if(AC)p.setTargetAtTime(v,AC.currentTime,t)};
function sfx(kind,R){if(!AC||!SND||!SNDON)return;const near=R?Math.hypot(R.secs[2].g.position.x-camera.position.x,R.secs[2].g.position.z-camera.position.z):0;const vol=(RIDE_T===R?1:1/(1+near/12));if(vol<.03)return;const t=AC.currentTime;
  if(kind==='doorOpen'||kind==='doorClose'){/* two-tone chime, then the air */const tones=kind==='doorOpen'?[880,660]:[660,880,660];tones.forEach((f,i)=>{const o=AC.createOscillator();o.type='sine';o.frequency.value=f;const g=AC.createGain();g.gain.setValueAtTime(0,t+i*.28);g.gain.linearRampToValueAtTime(.18*vol,t+i*.28+.02);g.gain.exponentialRampToValueAtTime(.001,t+i*.28+.45);o.connect(g);g.connect(SND.master);o.start(t+i*.28);o.stop(t+i*.28+.5)});
    const n=SND.noise(),f=AC.createBiquadFilter();f.type='highpass';f.frequency.value=2500;const g=AC.createGain();const t0=t+(kind==='doorOpen'?.5:.9);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.22*vol,t0+.05);g.gain.exponentialRampToValueAtTime(.001,t0+.9);n.connect(f);f.connect(g);g.connect(SND.master);n.stop(t0+1)}}
function sndUpdate(dt){if(!AC||!SND)return;if(AC.state==='suspended')return;const S=SND;
  const inTram=!!RIDE_T,inCar=CAR.on&&CAR.fp,inside=inTram||CAR.on;
  set(S.outside.frequency,inside?(CAR.on?700:450):18000,.3);set(S.outG.gain,inside?.45:1,.3);
  set(S.city.g.gain,.16,.5);set(S.hiss.g.gain,.035,.5);
  const wv=clamp((cur.wind||1)/9,0,1);set(S.wind.g.gain,.03+wv*.32,.4);set(S.wind.fl.frequency,300+wv*500+Math.sin(tAll*.7)*80,.4);
  /* the board, scooter or walking feet */
  const ride=!inside&&!CAR.sw&&FERRY.state!=='helm'&&state==='play',sp=Math.abs(Pl.v);set(S.roll.g.gain,ride&&RIDE!=='walk'&&!Pl.air?Math.min(.22,sp*.016):0,.08);set(S.roll.fl.frequency,500+sp*60,.1);
  /* nearest tram */
  let best=null,bd=1e9;for(const R of TRAMS){const p=R.secs[2].g.position,d=RIDE_T===R?0:Math.hypot(p.x-camera.position.x,p.z-camera.position.z);if(d<bd){bd=d;best=R}}
  if(best){const v=Math.abs(best.v),k=RIDE_T===best?.7:1/(1+bd/15),acc=(v-(best._pv||0))/Math.max(dt,1e-3);best._pv=v;const load=clamp(Math.abs(acc)/1.1,0,1);
    set(S.tw.frequency,120+v*55,.1);set(S.tw2.frequency,121.5+v*55*1.5,.1);set(S.twf.frequency,300+v*70,.1);set(S.twg.gain,v>.3?(.02+.07*load)*k:0,.2);set(S.trum.g.gain,Math.min(.25,v*.025)*k,.2)}
  else{set(S.twg.gain,0);set(S.trum.g.gain,0)}
  /* the smart */
  if(CAR.on||CAR.sw){const rpm=CAR.on?CAR.rpm:850,f=rpm/60*1.5;set(S.ce.frequency,f,.06);set(S.ce2.frequency,f*2,.06);set(S.cef.frequency,300+rpm*.25,.08);set(S.ceg.gain,CAR.on?.08+.1*clamp(inp.fwd,0,1):.05,.1);set(S.tyre.g.gain,Math.min(.18,Math.abs(Pl.v)*.006),.2);set(S.tyre.fl.frequency,400+Math.abs(Pl.v)*25,.2)}
  else{set(S.ceg.gain,0,.2);set(S.tyre.g.gain,0,.2)}}
function sndToggle(){SNDON=!SNDON;try{localStorage.setItem('skh-snd',SNDON?'1':'0')}catch(e){}if(SNDON){sndInit();if(AC)AC.resume()}else if(AC)AC.suspend();$('sndBtn').textContent=SNDON?'🔊':'🔇'}
