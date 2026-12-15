const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const W=require('./dist/words.js')
const E=require('./dist/engine.js')
const F=require('./dist/fables.js')
const A=require('./dist/adventure.js')
const fresh=()=>{const p=E.initial();F.prepare(p);return p}
const roundTrip=p=>{const q=JSON.parse(JSON.stringify(p));F.prepare(q);return q}
const begin=(p,z)=>F.begin(p,z,F.offered(p.isles.trails[z].count)[0])
const sorted=a=>[...a].sort((x,y)=>x-y)

test('the story routes use every curriculum item, with an object to find and a playable word',()=>{
  assert.deepEqual(sorted(F.stories.flatMap(v=>v.ids)),W.range(45))
  for(const x of F.stories){
    const p=fresh(),z=Math.floor(x.i/5)
    p.isles.trails[z].count=x.i%5
    const j=begin(p,z)
    assert.deepEqual(j.ids,x.ids)
    assert.equal(new Set(j.hunt).size,5)
    assert(j.hunt.includes(j.ids[0]))
    assert(j.hunt.every(id=>!W.words[id].sentence))
    assert.match(W.words[j.ids[1]].en,/^[a-z]+$/)
    assert(A.encounter(W.words[j.ids[2]]).targets.length)
    assert(F.objects[x.gift])
  }
})
test('a v1 save, including a half spelled answer, remains playable beside unfinished local requests',()=>{
  const p=E.initial()
  p.keyVoice=true;p.stars=42;p.care[0]=3;p.best[2]=5;p.pet=2
  p.active=E.makeRound(p,{group:2,adventure:true})
  p.active.turn={input:'abc',hint:false}
  E.mark(p,p.active,'wrong','abc')
  const old=structuredClone(p)
  F.prepare(p)
  const missions=W.range(3).map(z=>begin(p,z))
  F.settle(p,2,0);F.settle(p,1,2)
  assert.equal(p.isles.trails[0].job.mask,0)
  const {isles,...legacy}=roundTrip(p)
  assert.deepEqual(legacy,old)
  assert.deepEqual(isles.trails.map(t=>t.job),missions)
  assert(F.prepare(p)===p.isles)
  assert.deepEqual(isles.trails.map(t=>t.job.mask),[0,4,1])
})
test('wrong droplets, repeated letters, key order and saved partial routes',()=>{
  for(const w of W.words.filter(w=>!w.sentence)){
    let p=fresh()
    let j=begin(p,0);j.ids[1]=w.id
    for(let n=0;n<w.en.length;n++){
      assert.equal(F.collect(j,'!'),'miss')
      assert.equal(j.step,n)
      assert.equal(F.collect(j,w.en[n]),n===w.en.length-1?'win':'more')
      p=roundTrip(p);j=p.isles.trails[0].job
      assert.equal(j.step,n+1)
    }
    assert.equal(F.collect(j,'!'),'done')
    assert.deepEqual(p.records,{})
    const needed=[...new Set(w.en)]
    const bank=E.letterBank(w)
    assert.equal([...bank].sort().join(''),bank)
    assert(needed.every(c=>bank.includes(c)))
    assert([4,5].includes(bank.length-needed.length))
  }
})
test('pearl hide-and-seek always offers a reachable answer, including every repeated letter',()=>{
  let seed=42
  const random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)
  const all=W.words.filter(w=>!w.sentence)
  assert.equal(all.length,40)
  const visited=new Set()
  for(const w of all){
    const j={ids:[0,w.id,0],step:0}
    let previous=-1
    for(const [i,letter] of [...w.en].entries()){
      const options=F.pearlRound(j,previous,random)
      assert.equal(j.step,i)
      assert.equal(options.length,3)
      assert.deepEqual(sorted(options.map(x=>x.pal)),[0,1,2])
      assert.deepEqual(options.map(x=>x.pool%3),[0,1,2])
      assert(options.some(x=>x.pool<3)&&options.some(x=>x.pool>=3))
      assert.equal(new Set(options.map(x=>x.char)).size,3)
      assert.equal(options.filter(x=>x.char===letter).length,1)
      for(const option of options){
        assert.match(option.char,/^[a-z]$/)
        if(option.char===letter)continue
        assert.equal(F.collect(j,option.char),'miss')
        assert.equal(j.step,i)
      }
      const answer=options.find(x=>x.char===letter)
      assert.notEqual(answer.pool,previous)
      visited.add(answer.pool)
      previous=answer.pool
      assert.equal(F.collect(j,letter),i===w.en.length-1?'win':'more')
    }
    assert.deepEqual(F.pearlRound(j),[])
  }
  assert.deepEqual(sorted([...visited]),W.range(6))
})
test('a saved boat turn resumes at the next pearl and earns exactly one task heart',()=>{
  let p=fresh()
  const old=begin(p,1)
  assert.equal(W.words[old.ids[1]].en,'blue')
  old.step=1
  p=E.restore(JSON.parse(JSON.stringify(p)))
  const j=F.prepare(p).trails[1].job
  assert.equal(j.step,1)
  for(const letter of 'lue'){
    const choice=F.pearlRound(j).find(x=>x.char===letter)
    assert(choice)
    F.collect(j,choice.char)
  }
  assert.equal(F.settle(p,1,1),true)
  assert.equal(F.settle(p,1,1),false)
  assert.equal(j.mask,2)
  assert.deepEqual(p.records,{})
  assert.equal(p.stars,0)
  assert.equal(F.lands[1].game,'珍珠躲猫猫')
})
test('all 15 stories work in arbitrary order, with exactly one award and no false spelling credit',()=>{
  let p=fresh()
  for(let cycle=0;cycle<5;cycle++){
    for(const z of [2,0,1]){
      const t=p.isles.trails[z],stars=p.stars
      const p0=begin(p,z)
      assert.deepEqual(begin(p,z),p0)
      assert.equal(t.count,cycle)
      for(const index of E.shuffle([0,1,2])){
        assert(F.settle(p,z,index))
        assert(!F.settle(p,z,index))
        p=roundTrip(p)
      }
      const prize=p.isles.prize
      assert.equal(prize.z,z)
      assert.equal(prize.n,cycle+1)
      assert.equal(p.stars,stars+4)
      assert.equal(p.isles.trails[z].plants.length,cycle+1)
      assert(F.owned(p.isles,F.stories[prize.i].gift))
      const ids=F.mail(p,prize)
      assert.equal(new Set(ids).size,2)
      assert(ids.every(id=>!W.words[id].sentence&&prize.ids.includes(id)))
      p.isles.prize=null
    }
  }
  assert.deepEqual(p.history,[])
  assert.deepEqual(p.records,{})
  assert.equal(p.stars,60);assert.equal(p.snacks,15)
  assert.equal(F.count(p.isles),15)
  assert.deepEqual(p.best,Array(7).fill(0))
  assert(F.objects.every(o=>F.owned(p.isles,o.id)))
  assert.deepEqual([0,1,2,3,4,5].map(F.hatch),[0,1,1,2,2,2])
  assert.equal(F.phase(5),'守护星')
})
test('repeat visits and elective mail make room for a missed word, without inflating first-try counts',()=>{
  const p=fresh()
  const id=11
  const s=E.makeRound(p,{ids:[id,3],title:'小岛回信',mail:0})
  s.cards.sort((a,b)=>b.id-a.id)
  E.mark(p,s,'wrong','bok');s.pos++
  assert.equal(s.cards[2].type,'retry')
  E.mark(p,s,'ok','dress');s.pos++;E.mark(p,s,'ok','book')
  const summary=E.finish(p,s)
  assert.equal(summary.mail,0)
  assert.equal(summary.correct,1)
  assert.equal(summary.total,2)
  assert.equal(summary.extra.length,1)
  assert.deepEqual(E.needing(p),[id])
  for(const k of W.range(3)){
    const t=p.isles.trails[k]
    t.count=5
    for(let i=0;i<45;i++){
      const j=begin(p,k)
      assert.equal(j.ids[1],id)
      assert.equal(new Set(j.ids).size,3)
      for(const part of [2,0,1])F.settle(p,k,part)
      assert.equal(F.mail(p,p.isles.prize)[0],id)
      assert.equal(p.isles.prize.first,false)
      p.isles.prize=null
    }
    assert.equal(t.plants.length,5)
  }
  assert.equal(F.count(p.isles),15)
  E.mark(p,E.makeRound(p,{ids:[id]}),'ok','book')
  assert.equal(E.needing(p).length,0)
})
test('discoveries are unique, furniture is movable and a malformed story cannot erase the word book',()=>{
  const p=fresh(),g=p.isles
  for(let z=0;z<3;z++)for(let k=0;k<3;k++){
    assert(F.noteDiscovery(p,z,k))
    assert(!F.noteDiscovery(p,z,k))
  }
  assert.equal(p.stars,9)
  F.place(g,5,50,60);assert.equal(g.room.length,3)
  F.place(g,0,-5,102);assert.equal(g.room.length,3)
  assert.deepEqual(g.room.at(-1),[0,10,80])
  p.records[11]={retry:true}
  g.paint=[['bad'],[1,17,[[20,30]]]]
  g.song=[[0,0],[8,2],[5,-1],[2,1200]]
  g.trails[2].job={choice:'A'}
  const r=roundTrip(p)
  assert.equal(r.isles.trails[2].job,null)
  assert.deepEqual(r.isles.paint,[[1,17,[[20,30]]]])
  assert.deepEqual(r.isles.song,[[0,0],[2,1200]])
  assert.deepEqual(r.records,p.records)
})
test('each new English line, place, companion, costume and gift is available locally',()=>{
  for(const id of Object.keys(F.phrases)){
    assert(/^[a-z0-9]+$/.test(id))
    assert(fs.statSync('dist/sounds/'+id+'.mp3').size>2200,id)
  }
  for(const id of [...F.lands.flatMap(l=>[l.host,l.tool,l.bg]),...F.objects.map(x=>x.img),
    'atlas','skyday','skyeve','skynight','loft','currents','princess','letter',
    ...W.range(9).flatMap(i=>['pixie'+i,'flora'+i]),...W.range(6).map(i=>'stride'+i),...W.range(3).map(i=>'wings'+i)]){
    assert(fs.statSync('dist/art/'+id+'.webp').size>2000,id)
  }
})
test('the 36 photo prompts are unambiguous, with a staged unlock for each child companion',()=>{
  const p=fresh(),g=p.isles
  assert.equal(new Set(F.scenes.map(q=>q.line)).size,36)
  for(const z of W.range(3)){
    for(const n of W.range(7)){
      g.trails[z].count=n
      const series=F.photoSeries(g,z)
      assert.equal(series.open.length,[0,4,4,8,8,12,12][n])
      assert.equal(series.all.length,12)
      assert.equal(series.next?.id,n?z*12:undefined)
    }
  }
  for(const s of F.scenes){
    assert(fs.existsSync('dist/art/'+s.animal.img+'.webp'))
    for(const r of [()=>0,()=>.47,()=>.999]){
      const choices=F.cast(s.id,r)
      assert.equal(choices.length,4)
      assert.equal(choices.filter(o=>o.match).length,1,s.line)
      assert.equal(choices.filter(o=>o.animal===s.animal).length,s.tier===0?1:2)
      const names=choices.map(o=>o.animal.en+' '+o.size+' '+o.color)
      assert.equal(new Set(names).size,4)
      for(const q of choices){
        assert.equal(q.match,q.animal===s.animal&&q.size===s.size&&q.color===s.color)
      }
      if(s.tier===2)assert.equal(choices.filter(q=>q.color===s.color).length,2)
    }
  }
})

test('reshooting changes the photo, without duplicate rewards or independent spelling credit',()=>{
  const p=fresh(),g=p.isles
  assert(!F.photograph(p,0))
  g.trails[1].count=1
  assert(!F.photograph(p,16))
  assert(F.photograph(p,12,39.9))
  assert.equal(g.framed,12);assert.equal(g.angles[12],40)
  assert(!F.photograph(p,12,53));assert.equal(g.angles[12],53)
  assert.equal(p.stars,1)
  assert.equal(F.photoSeries(g,1).next.id,13)
  for(const r of g.trails)r.count=5
  for(const scene of F.scenes)F.photograph(p,scene.id,60)
  assert.equal(p.stars,36)
  assert.deepEqual(p.records,{})
  assert.deepEqual(p.history,[])
  assert.equal(F.photoSeries(g,1).next,undefined)
  g.framed=34;g.angles[7]='invalid';g.photos.push(-7,201,12,'fake',null)
  const clean=roundTrip(p).isles
  assert.equal(clean.framed,34)
  assert.equal(clean.angles[7],50)
  assert.deepEqual(sorted(clean.photos),W.range(36))
  assert.deepEqual(Object.keys(clean.angles).map(Number),W.range(36))
})
