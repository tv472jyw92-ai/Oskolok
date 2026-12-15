const db='https://oskolok-66df3-default-rtdb.europe-west1.firebasedatabase.app'
const round=Math.round
const summary=values=>{
 if(!values.length)return null
 const sorted=values.slice().sort((a,b)=>a-b)
 return {median:round(sorted[Math.floor(sorted.length/2)]),p95:round(sorted[Math.ceil(sorted.length*.95)-1]),max:round(sorted.at(-1))}
}

export function monitor(n,secret,playing){
 const role=n.host?'host':'guest'
 const enc=new TextEncoder()
 const key=crypto.subtle.importKey('raw',Uint8Array.from(secret.match(/../g),x=>parseInt(x,16)),'AES-GCM',false,['encrypt'])
 const url=crypto.subtle.digest('SHA-256',enc.encode(secret+role)).then(bytes=>
  db+'/rooms/'+Array.from(new Uint8Array(bytes,0,12),x=>x.toString(16).padStart(2,'0')).join('')+'/h2g.json')
 let lastFrame,lastPacket,lastEcho,stopped=false,lastRoute,sending=false
 let frames=[],gaps=[],acks=[],pings=[],history=[]
 let totals={frames:0,over100ms:0,maxFrame:0,maxGap:0,maxAck:0,switches:0}
 const active=()=>n.active&&playing()&&!document.hidden
 const reset=()=>{lastFrame=lastPacket=undefined}
 const hide=()=>{reset();if(document.hidden)publish('hidden')}
 function frame(){
  if(!active()){reset();return}
  const now=performance.now()
  if(lastFrame!==undefined){
   const dt=now-lastFrame
   frames.push(dt);totals.frames++
   if(dt>100)totals.over100ms++
   totals.maxFrame=Math.max(totals.maxFrame,round(dt))
  }
  lastFrame=now
 }
 function packet(now,echo){
  if(!active()){reset();return}
  if(lastPacket!==undefined){
   gaps.push(now-lastPacket)
   totals.maxGap=Math.max(totals.maxGap,round(now-lastPacket))
  }
  lastPacket=now
  if(Number.isFinite(echo)&&echo!==lastEcho&&echo>=0&&echo<=now){
   lastEcho=echo
   acks.push(now-echo);totals.maxAck=Math.max(totals.maxAck,round(now-echo))
  }
 }
 async function publish(state){
  if(sending&&!stopped)return
  sending=true
  const sample={at:Date.now(),state,route:n.conn?.route,ice:n.conn?.iceState,fps:frames.length?round(1000*frames.length/frames.reduce((a,b)=>a+b,0)):null,
   frameMs:summary(frames),packetGapMs:summary(gaps),controlAckMs:summary(acks),pingMs:summary(pings),
   silenceMs:lastPacket===undefined?null:round(performance.now()-lastPacket)}
  history.push(sample)
  if(history.length>12)history.shift()
  frames=[];gaps=[];acks=[];pings=[]
  try{
   const iv=crypto.getRandomValues(new Uint8Array(12))
   const raw=enc.encode(JSON.stringify({role,totals,history}))
   const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key,raw)
   const body=JSON.stringify(btoa(String.fromCharCode(...iv,...new Uint8Array(encrypted))))
   const response=await fetch(await url,{method:'PUT',body,keepalive:true,signal:AbortSignal.timeout(4500)})
   if(!response.ok)throw Error('HTTP '+response.status)
  }catch(error){console.warn('Diagnostics',error.message)}
  finally{sending=false}
 }
 function stop(state){
  if(stopped)return
  stopped=true;clearInterval(timer)
  document.removeEventListener('visibilitychange',hide)
  window.removeEventListener('pagehide',hide)
  publish(state)
 }
 document.addEventListener('visibilitychange',hide)
 window.addEventListener('pagehide',hide)
 let tick=0
 const timer=setInterval(()=>{
  if(n.ended)return stop('ended')
  if(active()){
   const route=n.conn?.route
   if(lastRoute&&lastRoute!==route)totals.switches++
   lastRoute=route
   const ping=n.conn?.rtt??(route==='P2P'?undefined:n.rtt)
   if(Number.isFinite(ping))pings.push(ping)
  }else reset()
  if(++tick%5===0)publish(document.hidden?'hidden':!n.active?'waiting':playing()?'playing':'paused')
 },1000)
 publish('connecting')
 return {frame,packet,stop}
}
