export function relayConnection(id, host, session, { onReady, onPacket, onError }) {
 const url = new URL('./relay/'+id+(host?'/host':'/guest'), window.location.href)
 url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
 const hostKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), byte=>byte.toString(16).padStart(2,'0')).join('')
 url.searchParams.set('key', host ? hostKey() : session)
 let socket, ready = false, opened = false, closed = false, retry, timeout, meter, pending, rtt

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
    meter = setInterval(() => { pending = performance.now(); send({ type: 'ping', value: pending }) }, 1000)
    if (!opened) { opened = true; onReady() }
   } else if (message?.type === 'packet') onPacket(message.value)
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
  get rtt() { return rtt },
  route: 'relay',
  send(packet) { if (ready) send({ type: 'packet', value: packet }) },
  reconnect: connect,
  close() {
   if (closed) return
   closed = true
   clearTimeout(retry); clearTimeout(timeout); clearInterval(meter)
   if (ready) send({ type: 'leave' })
   socket?.close()
  }
 }
}
