// From the project directory: node --test test.cjs pwa.test.cjs web-adventure.test.cjs
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const {words,lesson,range}=require('./dist/words.js')
const E=require('./dist/engine.js')
const A=require('./dist/adventure.js')
const exists=name=>assert(fs.statSync('dist/'+name).size>500,name)
test('compact keyboard uses ABC order, reusable keys and exactly 4–5 distractors',()=>{
  assert(E.initial().compact)
  for(const w of words)for(let trial=0;trial<30;trial++){
    const bank=E.letterBank(w)
    const unique=[...new Set(w.en.toLowerCase().match(/[a-z]/g))]
    assert(unique.every(l=>bank.includes(l)))
    assert.equal(bank,[...new Set(bank)].sort().join(''))
    assert([4,5].includes(bank.length-unique.length))
    assert.match(bank,/^[a-z]+$/)
    const rows=E.keyRows(bank)
    assert.equal(rows.join(''),bank)
    assert(rows[0].length-rows[1].length<=2)
    assert(rows[0].length<=9)
  }
  const bank=E.letterBank(words[0],()=>.3)
  assert.equal(bank.match(/e/g).length,1)
  assert.equal(bank.length,9)
})
test('one voiced request and shape cue for every word, clean sentence fallback, all local',()=>{
  assert.equal(A.scripts.length,words.length)
  for(const w of words){
    const q=A.scripts[w.id]
    assert(q.zh&&q.line&&q.hint)
    if(!w.sentence){
      assert(q.chunk&&w.en.includes(q.chunk))
      assert(A.glyph(q.chunk[0]).includes('pathLength'))
      assert.equal(A.scriptText(q.voice),q.line)
    }else assert.equal(q.line,w.en)
    exists('sounds/'+q.voice+'.mp3')
    exists('art/'+A.locations[w.group]+'.webp')
    exists('art/charm'+w.group+'.webp')
  }
  for(let i=1;i<=9;i++)exists('sounds/num'+i+'.mp3')
})
test('all story actions can be completed after a miss and survive a round trip through storage',()=>{
  const kinds=new Set()
  for(const w of words){
    const q=A.scripts[w.id]
    kinds.add(q.kind)
    const state=A.encounter(w)
    assert(state.targets.length>0)
    assert(state.targets.every(v=>state.choices.includes(v)))
    assert.equal(new Set(state.choices).size,state.choices.length)
    const wrong=state.choices.find(x=>!state.targets.includes(x))
    if(wrong!==undefined){
      assert.equal(A.touch(q,state,wrong),'again')
      assert.deepEqual(state.found,[])
    }
    if(q.kind==='race')assert.equal(A.touch(q,state,2),'again')
    let a=state
    for(const [index,key] of state.targets.entries()){
      a=JSON.parse(JSON.stringify(a))
      assert.equal(A.touch(q,a,key),index===state.targets.length-1?'win':'more')
      assert.equal(A.touch(q,a,key),'ignore')
    }
    assert(a.done)
    assert.deepEqual(a.found,a.targets)
  }
  assert(kinds.size>=12)
})
test('badges count complete independent stages. A review, a single word or tracing cannot earn one',()=>{
  const p=E.initial()
  function complete(spec,n){
    const s=E.makeRound(p,spec)
    while(s.pos<s.cards.length){
      const card=s.cards[s.pos]
      E.mark(p,s,card.type!=='main'||n-->0?'ok':'wrong')
      s.pos++
    }
    return E.finish(p,s)
  }
  assert(!complete({ids:[0],warm:true},1).earnedCharm)
  assert(!complete({ids:lesson(0)},5).earnedCharm)
  assert(!complete({group:0,adventure:true},3).earnedCharm)
  for(const group of range(9)){
    const spec={group,adventure:group<7,warm:true}
    const r=complete(spec,4)
    assert.equal(r.correct,4)
    assert(r.earnedCharm&&r.newCharm)
    const repeat=complete(spec,5)
    assert(repeat.earnedCharm&&!repeat.newCharm)
  }
  assert.deepEqual(p.best,Array(7).fill(5))
  assert.deepEqual(p.extraBest,[5,5])
})
test('new profiles and legacy saves default to slow speech, explicit speed choices survive reload',()=>{
  assert.equal(E.initial().slow,true)
  assert.equal(E.restore(null).slow,true)
  const legacy=E.initial()
  delete legacy.speedChosen
  legacy.sound=false
  legacy.keyVoice=true
  legacy.slow=false
  legacy.stars=42
  legacy.records[0]={row:2}
  const migrated=E.restore(legacy)
  assert.equal(migrated.slow,true)
  assert.equal(migrated.sound,false)
  assert.equal(migrated.keyVoice,true)
  assert.equal(migrated.stars,42)
  assert.deepEqual(migrated.records,legacy.records)
  assert.equal(legacy.slow,false)
  for(const slow of [false,true]){
    const chosen={...migrated,slow,speedChosen:true}
    assert.deepEqual(E.restore(JSON.parse(JSON.stringify(chosen))),chosen)
  }
})
test('letter audio finishes in tap order, full word last. Pause cancels stale callbacks',async()=>{
  const started=[],voice=[]
  const context={state:'running',sampleRate:24000,destination:{},createBuffer:()=>({}),
    decodeAudioData(b,done){done(b)},
    createBufferSource(){
      return {playbackRate:{value:0},connect(){},stop(){this.stopped=true},
        start(){if(this.buffer.clip){started.push([this.buffer.clip,this.playbackRate.value]);voice.push(this)}}}
    }}
  const env={
    window:{AudioContext:class{constructor(){return context}},islandPrefs:E.initial()},
    document:{querySelectorAll:()=>[],addEventListener(){}},
    fetch:async url=>({ok:true,arrayBuffer:async()=>({clip:url.split('/')[1].split('.')[0]})}),
    setTimeout:()=>1,clearTimeout(){}
  }
  const api=vm.runInNewContext(fs.readFileSync('dist/media.js','utf8')+'\nmedia',env)
  const tick=()=>new Promise(resolve=>setImmediate(resolve))
  for(const v of [...'green',0])api.enqueue(v)
  await tick()
  assert.deepEqual(started,[['g',1]])
  for(let i=0;i<6;i++){
    assert.equal(started.length,i+1)
    voice[i].onended()
    await tick()
  }
  assert.deepEqual(started,[...'green'].map(x=>[x,1]).concat([['0',.81]]))
  assert(!api.queued())
  api.enqueue('b');api.enqueue('c')
  await tick()
  api.stop()
  assert(voice.at(-1).stopped)
  voice.at(-1).onended()
  await tick()
  assert.equal(started.at(-1)[0],'b')
  assert(!api.queued())
  for(const id of [30,'tale5','seek0']){
    api.speak(id)
    await tick()
    assert.deepEqual(started.at(-1),[String(id),.81])
  }
  env.window.islandPrefs.slow=false
  api.speak(1)
  await tick()
  assert.deepEqual(started.at(-1),['1',1])
})

