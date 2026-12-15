// Run with Node 20+ using node --test pwa.test.cjs. No network or Apple account.
const {test}=require('node:test')
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const root='https://island.example/kids/'
const read=p=>fs.readFileSync(path.join(__dirname,'dist',p))
const current=/^const REVISION="([a-f0-9]{16})"/m.exec(read('sw.js'))[1]
function worker({active=false,revision,storage=new Map(),refresh=''}={}){
  let bad,offline=false,skips=0
  const messages=[],requests=[],network=[],handlers={}
  const client={url:root,postMessage:m=>messages.push(m)}
  const env={
    self:{registration:{scope:root,active},clients:{claim:async()=>{},matchAll:async()=>[client]},
      skipWaiting:async()=>{skips++},
      addEventListener:(name,fn)=>{handlers[name]=fn}},
    URL,Response,Headers,TextDecoder,btoa,crypto:require('node:crypto').webcrypto,AbortController,
    setTimeout:(fn,d)=>d<2000?setTimeout(fn,1):setTimeout(fn,d),clearTimeout,
    location:new URL('sw.js'+(refresh?'?refresh='+refresh:''),root),
    fetch:async(url,init)=>{
      if(offline)throw Error('origin unreachable')
      const file=url.slice(root.length).split('?')[0]||'index.html'
      network.push({url,cache:init.cache})
      requests.push(file)
      const b=bad===file?Buffer.from('incomplete bytes'):read(file)
      return new Response(b)
    },
    caches:{
      keys:async()=>[...storage.keys()],delete:async key=>storage.delete(key),
      open:async name=>{
        if(!storage.has(name))storage.set(name,new Map())
        const store=storage.get(name)
        return {
          async keys(){return [...store.keys()].map(url=>({url}))},
          async put(url,r){store.set(url,r)},
          async match(url){return store.get(url)?.clone()}
        }
      }
    }
  }
  let js=read('sw.js').toString()
  if(revision)js=js.replace(/const REVISION="[\da-f]+"/,'const REVISION="'+revision+'"')
  const files=vm.runInNewContext(js+'\n;FILES',env)
  function send(name,extra={}){
    let pending
    handlers[name]({waitUntil:p=>pending=p,respondWith:p=>pending=p,...extra})
    return pending
  }
  return {files,messages,requests,network,storage,skips:()=>skips,send,fail:f=>{bad=f},cut:()=>{offline=true},
    msg:action=>send('message',{data:{action,channel:'island-offline'},source:client}),
    get:(path,range)=>send('fetch',{request:new Request(new URL(path,root),{headers:range?{range}:{}})})}
}
test('the worker includes every public file and only this game',()=>{
  const sw=worker()
  const p=sw.files.map(([name])=>name==='./'?'index.html':name)
  const actual=fs.readdirSync(path.join(__dirname,'dist'),{recursive:true}).filter(f=>/\.[a-z0-9]+$/.test(f)&&f!=='sw.js'&&!f.startsWith('.'))
  assert.deepEqual([...p].sort(),actual.sort())
  const manifest=JSON.parse(read('island.webmanifest'))
  assert.equal(manifest.display,'standalone')
  assert.equal(manifest.orientation,'landscape')
  assert.equal(new URL(manifest.start_url,root).href,root)
  for(const icon of manifest.icons) {
    const image=read(icon.src)
    assert.equal(icon.sizes,image.readUInt32BE(16)+'x'+image.readUInt32BE(20))
  }
  assert.equal(sw.get('https://other.example/'),undefined)
  assert.equal(sw.get('../index.html'),undefined)
})
test('a corrupted first install and a bad update can both recover without losing the prior game',async()=>{
  const a=worker()
  a.fail('sounds/z.mp3')
  await a.send('install');await a.send('activate')
  assert(!a.messages.some(m=>m.state==='ready'))
  await a.msg('status')
  assert.equal(a.messages.at(-1).state,'incomplete')
  const before=a.requests.length
  a.fail(null);await a.msg('repair')
  assert.deepEqual(a.requests.slice(before),['sounds/z.mp3'])
  assert.equal(a.messages.at(-1).state,'ready')
  const other=worker({active:true,revision:'another',storage:a.storage})
  other.fail('island.js')
  await assert.rejects(other.send('install'))
  a.cut()
  const page=await a.get('index.html?icon=1')
  assert.equal(await page.text(),read('index.html').toString())
  for(const [file] of a.files){
    const res=await a.get(file)
    assert.equal(res.status,200)
    assert.deepEqual(Buffer.from(await res.arrayBuffer()),read(file==='./'?'index.html':file))
  }
  const part=await a.get('sounds/3.mp3','bytes=0-1')
  assert.equal(part.status,206)
  assert.equal((await part.arrayBuffer()).byteLength,2)
  assert.equal((await a.get('sounds/3.mp3','bytes=900000-')).status,416)
})

test('manual refresh checks a new copy, repairs damaged assets and preserves other sites',async()=>{
  const old=worker()
  const {storage}=old
  await old.send('install');await old.send('activate')
  const [oldName]=storage.keys()
  const oldCache=storage.get(oldName)
  const other='star-paws-offline:/another-game/:123'
  storage.set(other,new Map())
  oldCache.set(root+'art/kitten.webp',new Response('corrupt'))
  oldCache.delete(root+'sounds/b.mp3')
  oldCache.set(root,new Response('old seven-level map'))
  const tag=current+'-1780000000000'
  const manual=worker({active:true,refresh:tag,storage})
  await manual.send('install')
  assert.equal(manual.skips(),1)
  assert.equal(await (await old.get('./')).text(),'old seven-level map')
  assert.equal(storage.size,3)
  assert(manual.network.every(n=>n.cache==='no-store'&&n.url.includes('?release='+tag)))
  for(const file of ['index.html','update.html','island.js','island.css','art/kitten.webp','sounds/b.mp3'])
    assert(manual.requests.includes(file),file)
  assert(!manual.requests.includes('sounds/a.mp3'))
  assert(!manual.requests.includes('art/atlas.webp'))
  await manual.send('activate')
  assert(!storage.has(oldName))
  assert(storage.has(other))
  assert.equal(manual.messages.at(-1).state,'ready')
  assert.equal(manual.messages.at(-1).version,current)
  manual.cut()
  for(const file of ['index.html','update.html','art/kitten.webp','sounds/b.mp3']){
    assert.deepEqual(Buffer.from(await (await manual.get(file)).arrayBuffer()),read(file))
  }
})
test('failed manual install cannot replace an offline game, even on the same release',async()=>{
  const old=worker()
  await old.send('install');await old.send('activate')
  const {storage}=old
  const original=[...storage.keys()]
  const broken=worker({storage,active:true,refresh:current+'-1780000000001'})
  broken.fail('expedition.js')
  await assert.rejects(broken.send('install'),/Version mismatch/)
  assert.equal(broken.skips(),0)
  assert.equal(broken.messages.at(-1).state,'failed')
  assert.deepEqual([...storage.keys()],original)
  old.cut()
  assert.equal(await (await old.get('./')).text(),read('index.html').toString())
  assert.equal(await (await old.get('update.html')).text(),read('update.html').toString())
  assert.equal(await (await old.get('expedition.js')).text(),read('expedition.js').toString())
  const retry=worker({storage,active:true,refresh:current+'-1780000000002'})
  await retry.send('install');await retry.send('activate')
  assert.equal(retry.skips(),1)
  assert.equal(retry.messages.at(-1).state,'ready')
  assert.equal(storage.size,1)
})
test('a past manual URL cannot force later automatic updates into running games',async()=>{
  const future=worker({active:true,refresh:current+'-1780000000003',revision:'aaaaaaaaaaaaaaaa'})
  await future.send('install')
  assert.equal(future.skips(),0)
  assert.equal(future.get('sw.js?check=123'),undefined)
  assert.equal(future.messages.some(m=>m.state==='ready'),false)
})

// Exercise the actual one-page recovery entry while a legacy worker controls
// the game. No storage APIs are exposed to it in this test.
async function launcher({online=true,body=read('sw.js')}={}){
  const html=read('update.html').toString()
  const code=html.split('<script>')[1].split('</script>')[0]
  const fields={},events={},calls=[],redirects=[]
  const controller={scriptURL:root+'sw.js'}
  const sw={controller,addEventListener:(name,fn)=>{events[name]=fn},
    register:async(url,options)=>{
      const worker={scriptURL:url,state:'installing',addEventListener:()=>{},postMessage:()=>{}}
      calls.push({url,options,worker})
      return {installing:worker}
    }}
  const base={channel:'island-offline',version:current,state:'ready',done:416,total:416}
  const environment={
    document:{querySelector:key=>fields[key]??={}},
    navigator:{serviceWorker:sw,onLine:online},window:{caches:{}},isSecureContext:true,
    location:{href:root+'update.html',replace:url=>redirects.push(url)},URL,
    fetch:async(url,opts)=>{
      assert.equal(opts.cache,'no-store')
      assert.equal(url.pathname,'/kids/sw.js')
      assert(url.searchParams.has('check'))
      return new Response(body)
    },
    setTimeout:(fn,ms)=>{if(ms<=1500)fn()},clearTimeout:()=>{}
  }
  vm.runInNewContext(code,environment)
  await new Promise(resolve=>setImmediate(resolve))
  return {sw,calls,fields,redirects,emit:(source,info={})=>events.message({source,data:{...base,...info}})}
}
test('legacy update link ignores stale workers and redirects only on verified control',async()=>{
  const app=await launcher()
  assert.equal(app.calls.length,1)
  const {worker,url,options}=app.calls[0]
  assert.equal(options.scope,root)
  assert.equal(options.updateViaCache,'none')
  assert(new URL(url).searchParams.get('refresh').startsWith(current+'-'))
  app.emit(app.sw.controller)
  app.emit(worker)
  assert.equal(app.redirects.length,0)
  app.emit(worker,{state:'loading',done:208})
  assert.equal(app.fields.progress.value,50)
  app.sw.controller=worker
  app.emit(worker,{done:415})
  assert.equal(app.redirects.length,0)
  app.emit(worker);app.emit(worker)
  assert.deepEqual(app.redirects,[root])
})
test('recovery entry offers a retry for offline, stale and incomplete releases',async()=>{
  for(const opts of [{online:false},{body:'invalid manifest'}]){
    const app=await launcher(opts)
    assert.equal(app.calls.length,0)
    assert.equal(app.redirects.length,0)
    assert.equal(app.fields.button.hidden,false)
  }
  for(const message of [{state:'failed'},{version:'not-the-target'},{state:'incomplete'}]){
    const app=await launcher()
    const {worker}=app.calls[0]
    app.sw.controller=worker
    app.emit(worker,message);app.emit(worker)
    assert.equal(app.fields.button.hidden,false)
    assert.equal(app.redirects.length,0)
  }
})

