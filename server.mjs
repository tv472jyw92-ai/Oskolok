import { createReadStream } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname } from 'node:path'
import { homedir } from 'node:os'
import { join as joinPath } from 'node:path'
import { WebSocket, WebSocketServer } from 'ws'

const host = process.env.HOST || (process.env.RENDER ? '0.0.0.0' : '127.0.0.1')
const port = Number(process.env.PORT || 8787)
const publicUrlFile = process.env.OSKOLOK_PUBLIC_URL_FILE
const mime = {
 '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
 '.css': 'text/css; charset=utf-8', '.mp3': 'audio/mpeg', '.webp': 'image/webp'
}
const server = createServer(async (request, response) => {
 const url = new URL(request.url, 'http://localhost')
 const path = url.pathname
 if (request.method !== 'GET' && request.method !== 'HEAD') return response.writeHead(405).end()
 if (path === '/health') return response.writeHead(200).end('ok')
 if (path === '/Oskolok-developer.zip') {
  const archive = joinPath(homedir(), 'Desktop', 'Oskolok-developer.zip')
  try {
   const info = await stat(archive)
   response.writeHead(200, { 'Content-Type': 'application/zip', 'Content-Length': info.size, 'Content-Disposition': 'attachment; filename="Oskolok-developer.zip"' })
   if (request.method === 'HEAD') return response.end()
   return createReadStream(archive).on('error', () => response.destroy()).pipe(response)
  } catch { return response.writeHead(404).end() }
 }
 if (path === '/relay-info') {
  let inviteOrigin
  try {
   const address = new URL((await readFile(publicUrlFile, 'utf8')).trim())
   if (address.protocol === 'https:') inviteOrigin = address.origin
  } catch {}
  response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
  return response.end(request.method === 'HEAD' ? undefined : JSON.stringify({ inviteOrigin }))
 }
 const file = path === '/' ? '/index.html' : path
 if (file === '/index.html' && url.searchParams.get('relay') !== '1') {
  url.searchParams.set('relay', '1')
  return response.writeHead(302, { Location: url.pathname + url.search }).end()
 }
 if (!/^\/(?:index\.html|[\w.-]+\.(?:js|css|mp3|webp)|textures\/(?:1k|4k)\/[\w-]+\.webp)$/.test(file)) {
  return response.writeHead(404).end()
 }
 const resource = new URL('.' + file, import.meta.url)
 let size
 try { const info = await stat(resource); if (info.isFile()) size = info.size } catch {}
 if (size === undefined) return response.writeHead(404).end()
 response.writeHead(200, { 'Content-Type': mime[extname(file)], 'Content-Length': size,
  'Cache-Control': file === '/index.html' ? 'no-cache' : 'public, max-age=300' })
 if (request.method === 'HEAD') return response.end()
 createReadStream(resource).on('error', () => response.destroy()).pipe(response)
})

const relay = new WebSocketServer({ noServer: true, maxPayload: 65536, perMessageDeflate: false })
const rooms = new Map()
const open = socket => socket?.readyState === WebSocket.OPEN
const notify = (socket, type) => { if (open(socket)) socket.send(JSON.stringify({ type })) }

function endRoom(id, room) {
 clearTimeout(room.expiry)
 rooms.delete(id)
 notify(room.guest, 'room-closed')
 room.guest?.close()
}

server.on('upgrade', (request, socket, head) => {
 let url, origin
 try {
  url = new URL(request.url, 'http://localhost')
  origin = new URL(request.headers.origin)
 } catch { socket.destroy(); return }
 const match = /^\/relay\/([a-f0-9]{8,32})\/(host|guest)$/.exec(url.pathname)
 const key = url.searchParams.get('key') || ''
 if (!match || origin.host !== request.headers.host || !/^[a-f0-9]{12,32}$/.test(key)) {
  socket.destroy(); return
 }
 relay.handleUpgrade(request, socket, head, ws => join(ws, match[1], match[2], key))
})

function join(ws, id, role, key) {
 ws.on('error', () => ws.terminate())
 let room = rooms.get(id)
 if (role === 'host' && !room && rooms.size < 1024) {
  room = { hostKey: key }
  rooms.set(id, room)
 }
 if (!room) { notify(ws, 'room-closed'); ws.close(); return }
 if ((role === 'host' && room.hostKey !== key) || (open(room[role]) && room[role].key !== key)) {
  notify(ws, 'room-full'); ws.close(); return
 }
 room[role]?.terminate()
 room[role] = ws
 ws.key = key
 ws.alive = true
 if (role === 'host') clearTimeout(room.expiry)
 ws.on('pong', () => { ws.alive = true })
 const other = role === 'host' ? 'guest' : 'host'
 notify(ws, 'ready')
 ws.on('message', (data, binary) => {
  if (binary || rooms.get(id) !== room || room[role] !== ws) return
  let message
  try { message = JSON.parse(data) } catch { return }
  if (message?.type === 'leave') {
   if (role === 'host') endRoom(id, room)
   ws.close()
   return
  }
  const peer = room[other]
  if (!open(peer) || peer.bufferedAmount > 65536) return
  if (message?.type === 'packet' || message?.type === 'ping' || message?.type === 'pong' || message?.type === 'signal') peer.send(data, { binary: false })
 })
 ws.on('close', () => {
  if (rooms.get(id) !== room || room[role] !== ws) return
  room[role] = null
  if (role === 'host') room.expiry = setTimeout(() => endRoom(id, room), 25000)
 })
}

const heartbeat = setInterval(() => {
 for (const ws of relay.clients) {
  if (!ws.alive) { ws.terminate(); continue }
  ws.alive = false
  ws.ping()
 }
}, 15000)
heartbeat.unref()
server.listen(port, host, () => console.log(`Осколок · http://${host}:${server.address().port}/`))
