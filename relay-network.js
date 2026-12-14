export function relayConnection(id, host, session, { onReady, onPacket, onError }) {
 const url = new URL('./relay/'+id+(host?'/host':'/guest'), window.location.href)
 url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
 const hostKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), byte=>byte.toString(16).padStart(2,'0')).join('')
 url.searchParams.set('key', host ? hostKey() : session)
 let socket, ready = false, opened = false, closed = false, retry, timeout, meter, pending, rtt
 let peer, channel, directAt = 0, directRtt, directPing, offerSent = false
 let candidates = []

 function directSend(value) {
  if (channel?.readyState !== 'open' || channel.bufferedAmount > 16384) return false
  try { channel.send(JSON.stringify(value)); return true } catch { return false }
 }
 function attachChannel(next) {
  channel = next
  next.onopen = () => { directPing = performance.now(); directSend({ ping: directPing }) }
  next.onmessage = ({data}) => {
   let msg
   try { msg = JSON.parse(data) } catch { return }
   directAt = performance.now()
   if (Number.isFinite(msg.ping)) directSend({ pong: msg.ping })
   else if (Number.isFinite(msg.pong) && msg.pong === directPing) directRtt = directAt - directPing
   else if (msg.packet) onPacket(msg.packet)
  }
 }
 function createPeer() {
  if (!globalThis.RTCPeerConnection) return null
  const current = peer = new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]})
  current.onicecandidate = ({candidate}) => { if(candidate) send({type:'signal', value:{candidate:candidate.toJSON()}}) }
  current.ondatachannel = ({channel}) => attachChannel(channel)
  current.onconnectionstatechange = () => {
   if (current === peer && current.connectionState === 'failed') { current.close(); peer = channel = null; directAt = 0 }
  }
  return current
 }
 async function handleSignal(value) {
  try {
   if (value?.description?.type === 'offer' && host) {
    peer?.close(); const current = createPeer(); if (!current) return
    await current.setRemoteDescription(value.description)
    for (const candidate of candidates.splice(0)) await current.addIceCandidate(candidate)
    await current.setLocalDescription(await current.createAnswer())
    send({type:'signal', value:{description:current.localDescription}})
   } else if (value?.description?.type === 'answer' && peer?.signalingState === 'have-local-offer') {
    await peer.setRemoteDescription(value.description)
    for (const candidate of candidates.splice(0)) await peer.addIceCandidate(candidate)
   } else if (value?.candidate) {
    if (peer?.remoteDescription) await peer.addIceCandidate(value.candidate)
    else candidates.push(value.candidate)
   }
  } catch (error) { console.warn('Direct connection failed', error) }
 }
 async function startDirect() {
  if (host || offerSent || !globalThis.RTCPeerConnection) return
  offerSent = true
  try {
   const current = createPeer()
   attachChannel(current.createDataChannel('game',{ordered:false,maxRetransmits:0}))
   await current.setLocalDescription(await current.createOffer())
   send({type:'signal',value:{description:current.localDescription}})
  } catch (error) { console.warn('Direct connection failed', error) }
 }

 function send(message) {
  if (socket?.readyState === WebSocket.OPEN && socket.bufferedAmount < 65536) socket.send(JSON.stringify(message))
 }

 function connect() {
  if (closed || (socket && socket.readyState < WebSocket.CLOSING)) return
  clearTimeout(retry)
  const current = socket = new WebSocket(url)
  timeout = setTimeout(() => current.close(), 5000)
  current.onmessage = ({ data }) => {
   if (socket !== current || closed) return
   let message
   try { message = JSON.parse(data) } catch { return }
   if (message?.type === 'ready') {
    clearTimeout(timeout)
    ready = true
    meter = setInterval(() => {
     pending = performance.now(); send({ type: 'ping', value: pending })
     directPing = pending; directSend({ping:directPing})
    }, 1000)
    if (!opened) { opened = true; onReady() }
   } else if (message?.type === 'signal') void handleSignal(message.value)
   else if (message?.type === 'packet') onPacket(message.value)
   else if (message?.type === 'ping' && Number.isFinite(message.value)) send({ type: 'pong', value: message.value })
   else if (message?.type === 'pong' && Number.isFinite(pending) && message.value === pending) rtt = performance.now()-pending
   else if (message?.type === 'room-closed' || message?.type === 'room-full') {
    const text = message.type === 'room-full' ? 'В комнате уже два игрока.' : 'Комната закрыта или ещё не создана.'
    onError(text)
   }
  }
  current.onclose = () => {
   if (socket !== current) return
   ready = false; rtt = pending = undefined
   clearInterval(meter); clearTimeout(timeout)
   if (!closed) retry = setTimeout(connect, 600)
  }
 }

 connect()
 return {
  get open() { return ready && !closed },
  get rtt() { return this.route === 'P2P' ? directRtt : rtt },
  get route() { return channel?.readyState === 'open' && performance.now()-directAt < 2500 ? 'P2P' : 'relay' },
  startDirect,
  send(packet) {
   if (Number.isSafeInteger(packet?.seq) && this.route === 'P2P' && directSend({packet})) return
   if (ready) send({ type: 'packet', value: packet })
  },
  reconnect: connect,
  close() {
   if (closed) return
   closed = true
   clearTimeout(retry); clearTimeout(timeout); clearInterval(meter)
   peer?.close()
   if (ready) send({ type: 'leave' })
   socket?.close()
  }
 }
}
