// Reserve both seats atomically. An old tab cannot clear a newer match.
const randomId=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('')
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
export function findPair(room,onPair,onFailure){
 const url='https://oskolok-66df3-default-rtdb.europe-west1.firebasedatabase.app/rooms/'+room+'/h2g.json'
 const me=randomId(),desktop=matchMedia('(pointer:fine)').matches
 let stopped=false,round,timer,active=false,lastWrite=0,latest
 async function get(){
  const response=await fetch(url,{headers:{'X-Firebase-ETag':'true'},cache:'no-store',signal:AbortSignal.timeout(6000)})
  if(!response.ok||!response.headers.has('etag'))throw Error('lobby')
  return {tag:response.headers.get('etag'),data:await response.json()}
 }
 async function put(tag,value){
  const response=await fetch(url,{method:'PUT',headers:{'if-match':tag},body:JSON.stringify(value),keepalive:true,signal:AbortSignal.timeout(6000)})
  if(response.status===412)return false
  if(!response.ok)throw Error('reservation')
  lastWrite=performance.now()
  latest=response.headers.get('etag')
  return true
 }
 const owns=data=>!!data&&data.round===round&&(data.a===me||data.b===me)
 async function release(){
  if(!round)return
  if(latest&&await put(latest,null))return
  const {tag,data}=await get()
  if(owns(data))await put(tag,null)
 }
 function stop(){
  if(stopped)return
  stopped=true;clearTimeout(timer)
  window.removeEventListener('pagehide',stop)
  release().catch(()=>{})
 }
 async function poll(){
  let errors=0
  while(!stopped){
   try{
    const {tag,data}=await get()
    if(stopped)return
    const stale=!data||Math.abs(Date.now()-data.at)>30000
    if(active&&!owns(data))return
    if(!owns(data)&&!stale&&data.b){
     onFailure('В этой комнате уже идёт бой.');return
    }
    let match=data
    if(!owns(data)||performance.now()-lastWrite>8000){
     if(owns(data))match={...data,at:Date.now()}
     else if(stale)match={round:randomId(),a:me,host:me,desktop,at:Date.now()}
     else match={...data,b:me,host:desktop&&!data.desktop?me:data.a,at:Date.now()}
     round=match.round
     if(!await put(tag,match)){await wait(120);continue}
     if(stopped){release().catch(()=>{});return}
    }else latest=tag
    errors=0
    if(!active&&match.b){
     active=true
     onPair(match.host===me,round)
    }
   }catch{
    if(!active&&++errors>=3&&!stopped){onFailure('Не удалось подключиться к комнате.');return}
   }
   await new Promise(resolve=>{timer=setTimeout(resolve,active?9000:850)})
  }
 }
 window.addEventListener('pagehide',stop)
 void poll()
 return stop
}
