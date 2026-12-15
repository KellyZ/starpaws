// Run with Node 20+ using node --test pwa.test.cjs. No network or Apple account.
const {test}=require('node:test')
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const root='https://island.example/kids/'
const read=p=>fs.readFileSync(path.join(__dirname,'dist',p))
const storage=new Map()
function worker({active=false,revision}={}){
  let bad,offline=false,downloads=0
  const messages=[],requests=[],handlers={}
  const client={url:root,postMessage:m=>messages.push(m)}
  const env={
    self:{registration:{scope:root,active},clients:{claim:async()=>{},matchAll:async()=>[client]},
      addEventListener:(name,fn)=>{handlers[name]=fn}},
    URL,Response,Headers,TextDecoder,btoa,crypto:require('node:crypto').webcrypto,AbortController,
    setTimeout:(fn,d)=>d<2000?setTimeout(fn,1):setTimeout(fn,d),clearTimeout,
    location:new URL(root),
    fetch:async(url)=>{
      if(offline)throw Error('origin unreachable')
      const file=url.slice(root.length)||'index.html'
      requests.push(file);downloads++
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
  return {files,messages,requests,send,fail:f=>{bad=f},cut:()=>{offline=true},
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
  const other=worker({active:true,revision:'another'})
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

