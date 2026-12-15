const databaseHost = 'oskolok-66df3-default-rtdb.europe-west1.firebasedatabase.app'
const databaseName = 'oskolok-66df3-default-rtdb'
const livePacket = packet => Number.isSafeInteger(packet?.seq)

function mqttRelay(roomId, host, onMessage, onReady) {
 const encode = new TextEncoder(), decode = new TextDecoder()
 const topic = 'oskolok/duel/' + roomId + (host ? '/host' : '/guest')
 const incoming = 'oskolok/duel/' + roomId + (host ? '/guest' : '/host')
 let socket, ready = false, closed = false, retry, timer, lastMessage = 0
 const field = value => {
  const bytes = encode.encode(value)
  return [bytes.length >> 8, bytes.length & 255, ...bytes]
 }
 function packet(type, body) {
  let length = body.length, header = []
  do { let byte = length % 128; length = Math.floor(length / 128); if (length) byte |= 128; header.push(byte) } while (length)
  return new Uint8Array([type, ...header, ...body])
 }
 function connect() {
  if (closed) return
  let current
  try { current = socket = new WebSocket('wss://broker.emqx.io:8084/mqtt', ['mqtt']) }
  catch { retry = setTimeout(connect, 2500); return }
  current.binaryType = 'arraybuffer'
  current.onopen = () => current.send(packet(0x10, [0,4,77,81,84,84,4,2,0,60,...field('osk-' + crypto.randomUUID().replaceAll('-',''))]))
  current.onmessage = event => {
   if (socket !== current || !(event.data instanceof ArrayBuffer)) return
   const bytes = new Uint8Array(event.data)
   let offset = 0
   while (offset < bytes.length) {
    const header = bytes[offset++], type = header >> 4
    let length = 0, factor = 1, byte
    do { if (offset >= bytes.length) return; byte = bytes[offset++]; length += (byte & 127) * factor; factor *= 128 } while (byte & 128)
    const end = offset + length
    if (end > bytes.length) return
    if (type === 2 && bytes[offset + 1] === 0) current.send(packet(0x82, [0,1,...field(incoming),0]))
    else if (type === 9 && bytes[offset + 2] !== 128) { ready = true; onReady() }
    else if (type === 3 && length >= 2) {
     const size = (bytes[offset] << 8) | bytes[offset + 1]
     const name = decode.decode(bytes.subarray(offset + 2, offset + 2 + size))
     const start = offset + 2 + size + (((header >> 1) & 3) ? 2 : 0)
     if (name === incoming && start <= end) {
      try { const message = JSON.parse(decode.decode(bytes.subarray(start, end))); lastMessage = performance.now(); onMessage(message) } catch {}
     }
    }
    offset = end
   }
  }
  current.onclose = () => {
   if (socket !== current) return
   ready = false; lastMessage = 0; clearInterval(timer)
   if (!closed) retry = setTimeout(connect, 2500)
  }
  current.onerror = () => current.close()
  timer = setInterval(() => { if (current.readyState === WebSocket.OPEN) current.send(new Uint8Array([0xc0,0])) }, 20000)
 }
 connect()
 return {
  get connected() { return ready },
  get active() { return ready && lastMessage > 0 && performance.now() - lastMessage < 3000 },
  send(value) {
   if (!ready || socket?.readyState !== WebSocket.OPEN || socket.bufferedAmount > 16384) return false
   const body = [...field(topic), ...encode.encode(JSON.stringify(value))]
   try { socket.send(packet(0x30, body)); return true } catch { return false }
  },
  close() { closed = true; clearInterval(timer); clearTimeout(retry); socket?.close() }
 }
}

export function roomConnection(id, host, session, { onReady, onPacket, onError }) {
 const root = '/rooms/' + id
 const incoming = root + (host ? '/g2h' : '/h2g')
 const outgoing = root + (host ? '/h2g' : '/g2h')
 const signalIn = root + (host ? '/offer' : '/answer')
 const signalOut = root + (host ? '/answer' : '/offer')
 let socket, ready = false, closed = false, opened = false
 let reconnectTimer, keepalive, handshakeTimer, requestId = 0, gameWrites = 0
 const requests = new Map()
 let pc, data, reliable, remoteSession, lastOffer, signal, directAt = -Infinity
 let pingAt = -Infinity, pendingPing, rtt
 let signalQueue = Promise.resolve(), remoteCandidates = new Set()
 const mqtt = mqttRelay(id, host, packet => {
  if (packet?.networkSignal) {
   if (host) lastOffer = packet.networkSignal
   queueSignal(packet.networkSignal)
  } else onPacket(packet)
 }, markOpen)

 function markOpen() {
  if (!closed && !opened) { opened = true; onReady() }
 }

 function report(message) {
  close()
  onError(message)
 }

 function request(action, body, callback) {
  if (socket?.readyState !== WebSocket.OPEN) return false
  const id = ++requestId
  try { socket.send(JSON.stringify({ t: 'd', d: { r: id, a: action, b: body } })) }
  catch { return false }
  if (callback) requests.set(id, callback)
  return true
 }

 function write(path, value, callback) {
  return request('p', { p: path, d: value }, callback)
 }

 function writeSignal() {
  if (signal) mqtt.send({networkSignal: signal})
  if (ready && signal) write(signalOut, signal, status => {
   if (status !== 'ok' && pc) closeDirect()
  })
 }

 function openSocket(address = databaseHost) {
  clearTimeout(reconnectTimer)
  let current
  try { current = new WebSocket(`wss://${address}/.ws?v=5&ns=${databaseName}`) }
  catch { reconnectTimer = setTimeout(openSocket, 900); return }
  socket = current
  let pieces = 0, frames = []
  handshakeTimer = setTimeout(() => current.close(), 6500)
  current.onmessage = ({ data: chunk }) => {
   if (closed || socket !== current || typeof chunk !== 'string' || chunk === '0') return
   if (!pieces && /^\d{1,5}$/.test(chunk)) { pieces = Number(chunk); frames = []; return }
   if (pieces) {
    frames.push(chunk)
    if (--pieces) return
    chunk = frames.join(''); frames = []
   }
   let message
   try { message = JSON.parse(chunk) } catch { return }
   const body = message.d
   if (message.t === 'c') {
    if (body?.t === 'r' && typeof body.d === 'string') {
     clearTimeout(handshakeTimer)
     current.close()
     openSocket(body.d)
    } else if (body?.t === 'h') {
     let pending = host && !opened ? 3 : 2
     const confirmed = status => {
      if (status !== 'ok') { report('Firebase отклонил доступ к комнате.'); return }
      if (--pending) return
      clearTimeout(handshakeTimer)
      ready = true
      writeSignal()
      markOpen()
     }
     request('q', { p: incoming, h: '' }, confirmed)
     request('q', { p: signalIn, h: '' }, confirmed)
     if (host && !opened) write(outgoing, { lobby: true }, confirmed)
     clearInterval(keepalive)
     keepalive = setInterval(() => {
      if (current.readyState === WebSocket.OPEN) current.send('0')
     }, 18000)
    }
    return
   }
   if (message.t !== 'd' || !body) return
   if (requests.has(body.r)) {
    const callback = requests.get(body.r)
    requests.delete(body.r)
    callback(body.b?.s)
   } else if (body.a === 'd') {
    const path = '/' + (body.b?.p ?? '').replace(/^\/+/, '')
    if (path === signalIn) {
     if (host) lastOffer = body.b.d
     queueSignal(body.b.d)
    }
    if (ready && path === incoming && typeof body.b.d === 'string') {
     let packet
     try { packet = JSON.parse(body.b.d) } catch { return }
     onPacket(packet)
    }
   }
  }
  current.onclose = () => {
   if (socket !== current) return
   ready = false; gameWrites = 0; requests.clear()
   clearInterval(keepalive); clearTimeout(handshakeTimer)
   if (!closed) reconnectTimer = setTimeout(openSocket, 900)
  }
 }

 function closeDirect() {
  const connection = pc
  pc = data = reliable = null
  directAt = -Infinity; signal = null; rtt = pendingPing = undefined
  remoteCandidates = new Set()
  connection?.close()
 }

 function sendDirect(channel, packet) {
  if (channel?.readyState !== 'open' || channel.bufferedAmount > 16384) return false
  try { channel.send(JSON.stringify(packet)); return true } catch { return false }
 }

 function ping() {
  const now = performance.now()
  if (now - pingAt < 1000) return
  if (sendDirect(data, { ping: now })) { pingAt = now; pendingPing = now }
 }

 function attach(channel, connection) {
  if (channel.label === 'game') data = channel
  else if (channel.label === 'events') reliable = channel
  else { channel.close(); return }
  channel.onopen = () => { if (pc === connection) ping() }
  channel.onmessage = ({ data: raw }) => {
   if (closed || pc !== connection) return
   let packet
   try { packet = JSON.parse(raw) } catch { return }
   directAt = performance.now()
   if (Number.isFinite(packet?.ping)) { sendDirect(data, { pong: packet.ping }); return }
   if (Number.isFinite(packet?.pong) && packet.pong === pendingPing) {
    rtt = Math.max(0, directAt - pendingPing); return
   }
   onPacket(packet)
  }
 }

 function createDirect() {
  if (!globalThis.RTCPeerConnection) return null
  const connection = pc = new RTCPeerConnection({
   iceServers: [{ urls: ['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478'] }]
  })
  pingAt = -Infinity
  connection.onconnectionstatechange = () => {
   if (pc === connection && connection.connectionState === 'failed') closeDirect()
  }
  return connection
 }

 async function publishDescription(connection, description, peerSession) {
  const candidates = []
  connection.onicecandidate = event => {
   if (!event.candidate || closed || pc !== connection) return
   candidates.push(event.candidate.toJSON())
   if (signal) { signal.candidates = JSON.stringify(candidates); writeSignal() }
  }
  await connection.setLocalDescription(description)
  if (closed || pc !== connection) return
  signal = { session: peerSession, sdp: connection.localDescription.sdp, type: description.type, candidates: JSON.stringify(candidates) }
  writeSignal()
 }

 function queueSignal(value) {
  signalQueue = signalQueue.then(() => acceptSignal(value)).catch(error => console.warn('WebRTC signal:', error))
 }

 async function offerDirect() {
  try {
   const connection = createDirect()
   if (!connection) return
   attach(connection.createDataChannel('game', { ordered: false, maxRetransmits: 0 }), connection)
   attach(connection.createDataChannel('events'), connection)
   await publishDescription(connection, await connection.createOffer(), session)
  } catch { closeDirect() }
 }

 async function acceptSignal(value) {
  if (!value || typeof value.sdp !== 'string' || !/^[a-f0-9]{12}$/.test(value.session)) return
  const { type, sdp } = value
  let connection = pc
  try {
   if (host && type === 'offer' && value.session === remoteSession && connection?.offerSdp !== sdp) {
    closeDirect()
    connection = createDirect()
    if (!connection) return
    connection.offerSdp = sdp
    connection.ondatachannel = ({ channel }) => attach(channel, connection)
    await connection.setRemoteDescription({ type, sdp })
    await publishDescription(connection, await connection.createAnswer(), remoteSession)
   } else if (!host && type === 'answer' && value.session === session && connection?.signalingState === 'have-local-offer') {
    await connection.setRemoteDescription({ type, sdp })
   }
   if (!connection?.remoteDescription || (host ? value.session !== remoteSession : value.session !== session)) return
   let candidates = []
   if (typeof value.candidates === 'string') {
    try { candidates = JSON.parse(value.candidates) } catch { return }
   }
   if (!Array.isArray(candidates)) return
   for (const candidate of candidates) {
    const key = JSON.stringify(candidate)
    if (remoteCandidates.has(key)) continue
    remoteCandidates.add(key)
    // A browser can reject one interface or mDNS address and still use another.
    try { await connection.addIceCandidate(candidate) }
    catch { console.warn('Skipped incompatible ICE candidate') }
   }
  } catch { if (pc === connection) closeDirect() }
 }

 function close() {
  closed = true
  clearInterval(retryDirect)
  mqtt.close()
  closeDirect()
  clearInterval(keepalive); clearTimeout(reconnectTimer); clearTimeout(handshakeTimer)
  if (host && opened) write(root, null)
  ready = false
  socket?.close()
 }

 const direct = () => data?.readyState === 'open' && performance.now() - directAt < 2500
 const retryDirect = !host && setInterval(() => {
  if (!closed && opened && !direct() && (ready || mqtt.connected)) {
   closeDirect()
   void offerDirect()
  }
 }, 12000)
 openSocket()
 return {
  get open() { return !closed && (ready || mqtt.connected || data?.readyState === 'open') },
  get route() { return direct() ? 'P2P' : mqtt.active ? 'MQTT' : 'Firebase' },
  get iceState() { return pc?.iceConnectionState || 'idle' },
  get rtt() { return direct() ? rtt : undefined },
  startDirect() { if (!host && !pc && !closed) void offerDirect() },
  setGuest(value) {
   if (remoteSession === value) return
   closeDirect(); remoteSession = value
   if (value) queueSignal(lastOffer)
  },
  send(packet) {
   if (closed) return
   ping()
   if (!direct() && signal && performance.now() - (this.lastSignalAt || 0) > 2000) {
    writeSignal()
    this.lastSignalAt = performance.now()
   }
   if (!livePacket(packet)) sendDirect(reliable, packet)
   else if (direct()) { sendDirect(data, packet); return }
   const sent = mqtt.send(packet)
   if (livePacket(packet) && sent && mqtt.active) return
   if (!ready) return
   // Firebase's wire format can turn arrays into objects with numeric keys.
   const payload = JSON.stringify(packet)
   if (livePacket(packet)) {
    // Keep sending fresh inputs while earlier writes travel to the database.
    if (gameWrites >= 6 || socket.bufferedAmount > 16384) return
    if (write(outgoing, payload, status => {
     gameWrites--
     if (status !== 'ok') { report('Firebase отклонил передачу данных матча.'); return }
    })) gameWrites++
   } else write(outgoing, payload)
  },
  reconnect() { if (!closed && (!socket || socket.readyState === WebSocket.CLOSED)) openSocket() },
  close
 }
}
