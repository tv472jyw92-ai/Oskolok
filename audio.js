window.sound=(()=>{
 const readLS=k=>{try{return localStorage.getItem(k)}catch{return null}}
 const writeLS=(k,v)=>{try{localStorage.setItem(k,v)}catch{}}
 const levels=JSON.parse(readLS('shardSound')||'null')||{music:55,fx:85}
 let ctx,fx,music,noise,current,scene='grove',quiet=false
 let synthTimer=null,synthStep=0,usingSynth=false
 const cache={}
 function volume(){
  if(!ctx)return
  fx.gain.setTargetAtTime(levels.fx/72,ctx.currentTime,.02)
  music.gain.setTargetAtTime(levels.music/100*(quiet?.14:.62),ctx.currentTime,.09)
 }
 let failure='',loaded=false
 function status(){
  if(!levels.fx&&!levels.music)return 'Громкость выключена'
  if(failure)return failure
  if(ctx?.state!=='running')return 'Нажми «Проверить звук»'
  if(!levels.fx)return 'Эффекты выключены'
  if(usingSynth)return 'Аудио запущено (синтезатор)'
  return levels.music&&!loaded?'Загрузка музыки…':'Аудио запущено'
 }
 function report(){
  const node=document.getElementById?.('soundStatus')
  if(node)node.textContent=status()
  const icon=document.getElementById?.('mix')
  if(icon)icon.textContent=ctx?.state==='running'&&(levels.fx||levels.music)?'♫':'♫ ×'
 }
 function musicNote(freq,dur,amp,type='triangle',delay=0){
  if(!ctx||!music||!levels.music||document.hidden)return
  const now=ctx.currentTime+delay,g=ctx.createGain(),o=ctx.createOscillator()
  o.type=type;o.frequency.setValueAtTime(freq,now)
  const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=type==='sawtooth'?1100:2200
  o.connect(lp);lp.connect(g);g.connect(music)
  g.gain.setValueAtTime(.0001,now)
  g.gain.linearRampToValueAtTime(amp,now+.03)
  g.gain.exponentialRampToValueAtTime(.0001,now+dur)
  o.start(now);o.stop(now+dur+.04)
 }
 function musicPerc(dur,amp,freq=120){
  if(!ctx||!music||!levels.music||document.hidden)return
  const now=ctx.currentTime,g=ctx.createGain(),o=ctx.createOscillator()
  o.type='sine';o.frequency.setValueAtTime(freq,now);o.frequency.exponentialRampToValueAtTime(38,now+dur)
  o.connect(g);g.connect(music)
  g.gain.setValueAtTime(amp,now);g.gain.exponentialRampToValueAtTime(.0001,now+dur)
  o.start(now);o.stop(now+dur+.02)
 }
 function startSynth(){
  if(synthTimer)return
  usingSynth=true;loaded=true;failure='';report()
  const groveScale=[146.83,174.61,220.00,261.63,293.66,329.63,349.23,440.00]
  const groveBass=[73.42,87.31,65.41,82.41]
  const battleBass=[110.00,110.00,130.81,98.00,110.00,110.00,146.83,130.81]
  const battleLead=[440,523.25,587.33,523.25,440,392,329.63,392,440,523.25,659.25,587.33,523.25,440,392,329.63]
  const tick=()=>{
   if(!ctx||ctx.state!=='running'||!levels.music||document.hidden||!usingSynth)return
   const step=synthStep++
   if(scene==='battle'){
    const b=battleBass[step%battleBass.length]
    musicNote(b,.32,.22,'sawtooth')
    if(step%2===0)musicPerc(.16,.28,135)
    if(step%4===2)musicPerc(.09,.14,260)
    const l=battleLead[step%battleLead.length]
    musicNote(l,.28,.13,'triangle')
    if(step%4===0)musicNote(l*1.5,.45,.07,'sine',.05)
   }else{
    if(step%4===0){
     const b=groveBass[(step>>2)%groveBass.length]
     musicNote(b,1.6,.18,'sine')
     musicNote(b*1.5,1.5,.09,'triangle',.04)
    }
    const idx=[0,2,4,5,7,4,2,3][step%8]
    musicNote(groveScale[idx],.85,.12,'triangle')
    if(step%3===0)musicNote(groveScale[(idx+2)%groveScale.length]*2,.6,.05,'sine',.12)
   }
  }
  tick()
  synthTimer=setInterval(()=>tick(),320)
 }
 function stopSynth(){
  if(synthTimer){clearInterval(synthTimer);synthTimer=null}
  usingSynth=false
 }
 function unlock(){
  if(document.hidden)return
  try{
   try{
    const session=window.navigator?.audioSession
    if(session&&session.type!=='playback')session.type='playback'
   }catch{}
   if(!ctx||ctx.state==='closed'){
    current=null;stopSynth()
    ctx=new (window.AudioContext||window.webkitAudioContext)()
    ctx.onstatechange=report
    let limiter=ctx.createDynamicsCompressor();limiter.connect(ctx.destination)
    fx=ctx.createGain();music=ctx.createGain();fx.connect(limiter);music.connect(limiter)
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
    let data=noise.getChannelData(0)
    for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1
    volume()
   }
   if(ctx.state!=='running'){
    const pending=ctx.resume()
    const kick=ctx.createBufferSource()
    kick.buffer=ctx.createBuffer(1,1,ctx.sampleRate)
    kick.connect(ctx.destination);kick.start(0)
    pending?.then(()=>{failure='';report();switchTrack()}).catch(()=>{failure='Нужно касание для запуска';report()})
   }
   report()
   switchTrack()
  }catch(e){failure='Не удалось запустить звук';report();console.warn(e)}
 }
 async function switchTrack(){
  const name=scene
  if(!ctx||!levels.music)return
  if(current?.name===name)return
  if(window.__DISABLE_MP3__){startSynth();return}
  try{
   cache[name]??=fetch('./'+name+'.mp3').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b))
   const buffer=await cache[name]
   if(scene!==name||current?.name===name||!levels.music)return
   stopSynth()
   let now=ctx.currentTime,source=ctx.createBufferSource(),fade=ctx.createGain()
   if(current){current.fade.gain.setTargetAtTime(0,now,.16);current.source.stop(now+.9)}
   source.buffer=buffer;source.loop=true;source.connect(fade);fade.connect(music)
   fade.gain.value=0;fade.gain.setTargetAtTime(1,now,.22);source.start()
   current={source,fade,name};loaded=true;failure='';report()
  }catch(e){
   delete cache[name]
   startSynth()
  }
 }
 function track(name,lower=false){scene=name;quiet=lower;volume();switchTrack()}
 function note(f,d=.14,end=f,amp=.14,type='sine',delay=0){
  if(!ctx||!levels.fx||document.hidden)return
  const now=ctx.currentTime+delay,g=ctx.createGain(),hiss=type==='noise'
  const o=hiss?ctx.createBufferSource():ctx.createOscillator()
  let filter
  if(hiss){o.buffer=noise;filter=ctx.createBiquadFilter();filter.type='bandpass';o.connect(filter);filter.connect(g)}
  else{o.type=type;o.connect(g)}
  let pitch=(filter||o).frequency
  pitch.setValueAtTime(f,now);pitch.exponentialRampToValueAtTime(end,now+d)
  g.connect(fx);g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(amp,now+.007)
  g.gain.exponentialRampToValueAtTime(.0001,now+d)
  o.start(now);o.stop(now+d+.01)
 }
 const air=(f,to,d,v=.34)=>note(f,d,to,v,'noise')
 function play(name,n=0){
  if(!ctx||document.hidden)return
  switch(name){
   case 'bash':air(1300,240,.23,.55);note(255,.19,64,.27,'triangle');note(488,.16,251,.09);break
   case 'crack':air(4300,850,.35,.41);[580,865,1330].forEach((v,j)=>note(v,.42,v*.87,.1,'sine',j*.04));break
   case 'creep':air(1450,330,.13,.25);note(n||280,.12,106,.11,'triangle');break
   case 'sand':air(1800,135,.37,.68);note(176,.3,56,.27);break
   case 'click':note(690,.09,410,.07);break
   case 'chest':air(220,1800,.64);note(170,.4,47,.28);break
   case 'win':case 'loss':(name==='win'?[294,370,440,587,880]:[330,294,220,147]).forEach((v,j)=>note(v,.74,v,.15,'triangle',j*.14));break
   case 'strike':air(2300,260,.19);note(n,.19,n*.62,.23,'triangle');note(n*2.4,.24,n*2,.06);break
   case 'shield':air(6000,450,.3);[277,622,1119].forEach(v=>note(v,.51,v*.99,.12));break
   case 'hurt':air(960,130,.24);note(153,.23,47,.32);break
   case 'slime':note(n||360,.22,107,.17);note(180,.16,570,.11,'sine',.067);break
   case 'ice':air(950,7100,.65);[780,1169,1560].forEach((v,j)=>note(v,.48,v*1.12,.078,'sine',j*.047));break
   case 'step':air(480,120,.15,.18);note(93,.09,53,.055);break
   case 'cast':
    if(n===1)return play('shield')
    if(n===5)return play('ice')
    if(n===2){air(900,87,.73,.8);note(135,.55,39,.45);break}
    if(n===3||n===4){note(300,.32,840,.16);note(450,.39,1260,.08,'triangle',.052);if(n===4)air(500,3400,.55);break}
    air(n===0?1350:4800,240,n===0?.32:.18,.36)
    if(n===7||n===8)note(430,.4,75,.17,'triangle')
    break
  }
 }
 function set(channel,v){levels[channel]=Number(v);writeLS('shardSound',JSON.stringify(levels));unlock();volume()}
 function test(){
  if(!levels.fx)set('fx',80)
  unlock()
  if(!ctx)return
  for(let j=0;j<3;j++)note([440,554,660][j],.46,[440,554,660][j],.26,'triangle',.04+j*.19)
  setTimeout(report,650)
 }
 for(const type of ['pointerdown','pointerup','touchend'])document.addEventListener(type,unlock,true)
 window.addEventListener?.('pageshow',()=>{if(ctx)unlock()})
 document.addEventListener('click',e=>{unlock();if(e.target.closest('button'))play('click')},true)
 document.addEventListener('keydown',unlock,true)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)ctx?.suspend().catch(()=>{});else if(ctx)unlock()})
 return {play,track,note,set,levels,test,status}
})()
