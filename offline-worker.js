/* global FILES, REVISION, BYTES */
'use strict'
const ROOT = self.registration.scope
const PREFIX = 'star-paws-offline:'+new URL(ROOT).pathname+':'
const NAME = PREFIX+REVISION
const items = new Map(FILES.map(([p,sha])=>[new URL(p,ROOT).href,sha]))
const pageURL = new URL('index.html',ROOT).href
const channel = 'island-offline'
let population

async function broadcast(state,done) {
  const clients = await self.clients.matchAll({includeUncontrolled:true,type:'window'})
  for (const client of clients) {
    if(client.url.startsWith(ROOT))client.postMessage({channel,state,done,total:items.size,bytes:BYTES,version:REVISION})
  }
}
async function missing(cache){
  const found=new Set((await cache.keys()).map(r=>r.url))
  return [...items.keys()].filter(url=>!found.has(url))
}
async function validatedFetch(url) {
  const timer=new AbortController()
  const timeout=setTimeout(()=>timer.abort(),26000)
  try {
    const response=await fetch(url,{cache:'reload',credentials:'same-origin',signal:timer.signal})
    if(response.status!==200 || (response.url && new URL(response.url).origin!==location.origin))throw Error('Unavailable')
    const body=await response.clone().arrayBuffer()
    if(!body.byteLength)throw Error('Empty file')
    if(url===ROOT){
      const markup=new TextDecoder().decode(body)
      if(!markup.includes('id="world"')||!markup.includes('src="offline.js"')||
        !markup.includes('src="expedition.js"')||!markup.includes('href="isles.css"'))throw Error('Missing game')
    } else {
      const expected=items.get(url)
      const actual=btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256',body))))
      if(actual!==expected)throw Error('Version mismatch')
    }
    // A navigation from an installed app must not use a redirected response.
    if(response.redirected) {
      const h=new Headers(response.headers)
      h.delete('content-encoding');h.delete('content-length')
      return new Response(body,{headers:h})
    }
    return response
  }finally{clearTimeout(timeout)}
}
async function populate(){
  const cache=await caches.open(NAME)
  const queue=await missing(cache)
  let done=items.size-queue.length,error
  await broadcast('loading',done)
  async function download(){
    while(queue.length&&!error){
      const url=queue.shift()
      for(let attempt=0;attempt<3;attempt++){
        try{
          const res=await validatedFetch(url)
          await cache.put(url,res)
          done++
          if(done%5===0||done===items.size)await broadcast('loading',done)
          break
        }catch(e){
          if(attempt===2||e.name==='QuotaExceededError'){error=e;break}
          await new Promise(r=>setTimeout(r,400*(attempt+1)))
        }
      }
    }
  }
  await Promise.all(Array.from({length:6},download))
  if(error||(await missing(cache)).length) {
    await broadcast('failed',done)
    throw error||Error('Offline files incomplete')
  }
}
function fill(){
  if(!population)population=populate().finally(()=>{population=null})
  return population
}
// Reject partial UPDATES to keep the active build intact. On a first install,
// WebKit can discard all progress when install rejects. Let a recovery worker
// manage the verified subset until the user can reconnect and complete it.
self.addEventListener('install',e=>e.waitUntil(fill().catch(error=>{
  if(self.registration.active)throw error
})))
async function removePrevious(){
  const names=await caches.keys()
  await Promise.all(names.filter(n=>n.startsWith(PREFIX)&&n!==NAME).map(n=>caches.delete(n)))
}
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const cache=await caches.open(NAME)
  const count=(await missing(cache)).length
  await self.clients.claim()
  if(count)return broadcast('failed',items.size-count)
  await removePrevious()
  await broadcast('ready',items.size)
})()))
self.addEventListener('message',event=>{
  if(event.data?.channel!==channel||!['status','repair'].includes(event.data.action))return
  event.waitUntil((async()=>{
    const reply=(state,n=0)=>event.source?.postMessage({channel,version:REVISION,state,done:n,total:items.size,bytes:BYTES})
    try{
      const cache=await caches.open(NAME)
      const count=(await missing(cache)).length
      if(count&&event.data.action==='repair')await fill()
      else if(count)return reply('incomplete',items.size-count)
      reply('ready',items.size)
    }catch{reply('failed')}
  })())
})
// Safari may request short byte ranges, including when using the audio fallback.
async function portion(response,header){
  const parts=/^bytes=(\d*)-(\d*)$/i.exec(header.trim())
  if(!parts||(!parts[1]&&!parts[2]))return response
  const data=await response.arrayBuffer(),size=data.byteLength
  const from=parts[1]?Number(parts[1]):Math.max(0,size-Number(parts[2]))
  const to=parts[1]&&parts[2]?Math.min(size-1,Number(parts[2])):size-1
  if(from>to||from>=size)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
  return new Response(data.slice(from,to+1),{status:206,headers:{
    'Content-Type':response.headers.get('content-type')||'audio/mpeg',
    'Accept-Ranges':'bytes','Content-Length':String(to-from+1),
    'Content-Range':'bytes '+from+'-'+to+'/'+size
  }})
}
self.addEventListener('fetch',event=>{
  const req=event.request
  if(req.method!=='GET')return
  const canonical=new URL(req.url)
  canonical.search='';canonical.hash=''
  const url=canonical.href===pageURL?ROOT:canonical.href
  if(!items.has(url))return
  event.respondWith((async()=>{
    let hit
    try{
      const cache=await caches.open(NAME)
      hit=await cache.match(url,{ignoreVary:true})
    }catch{}
    if(!hit)return fetch(req)
    if(req.headers.has('range')&&url.endsWith('.mp3'))return portion(hit,req.headers.get('range'))
    return hit
  })())
})

