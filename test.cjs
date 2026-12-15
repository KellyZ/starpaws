// No dependencies. Run with node --test test.cjs
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const {words,partners,range,lesson}=require('./dist/words.js')
const E=require('./dist/engine.js')
const all=range(words.length)
const correct=(p,s)=>E.mark(p,s,'ok',words[s.cards[s.pos].id].en)
const lessonRun=(p,g)=>{
  const s=E.makeRound(p,{group:g,adventure:true})
  while(s.pos<s.cards.length){correct(p,s);s.pos++}
  return E.finish(p,s)
}
test('unique, ordered school list, exact sentence punctuation and translations',()=>{
  assert.equal(words.length,45)
  assert.equal(new Set(words.map(w=>w.en)).size,45)
  assert.equal(words.slice(0,30).map(w=>w.en).join(' '),'green blue black dress shirt his her they chair desk cap book light bin door open close run sit long short big small head eyes nose ears arms legs ten')
  assert.equal(words.slice(0,30).map(w=>w.zh).join(' '),'绿色 蓝色 黑色 连衣裙 衬衫 他的 她的 他们 椅子 桌子 帽子 书 灯 垃圾桶 门 开 关 跑 坐 长的 短的 大的 小的 头 眼睛 鼻子 耳朵 手臂 腿 十')
  assert.deepEqual(lesson(6).map(id=>words[id].en),['It is red.','Do not eat.','Open the door.','What can you see?','I can see a lion.'])
  assert.deepEqual(lesson(6).map(id=>words[id].zh),['它是红色的。','不能吃。','开门。','你能看见什么？','我能看到一只狮子。'])
  assert(words.slice(35).every(w=>w.extra))
})
test('all pictures, voices and letter names are local and nonempty',()=>{
  const check=file=>assert(fs.statSync(file).size>1000,file)
  for(const w of words){check('dist/art/'+w.img+'.webp');check('dist/sounds/'+w.id+'.mp3')}
  for(const p of partners)check('dist/art/'+p.img+'.webp')
  for(const l of 'abcdefghijklmnopqrstuvwxyz')check('dist/sounds/'+l+'.mp3')
})
test('lossless scrambling even with repeated letters and punctuation',()=>{
  for(const w of words)for(let i=0;i<50;i++){
    const tokens=E.parts(w),out=E.scramble(w)
    assert.notDeepEqual(tokens,out)
    assert.deepEqual(tokens.sort(),out.sort())
  }
})
test('only a complete answer counts, with specific feedback',()=>{
  for(const w of words){
    assert.equal(E.compare(w.id,w.en),'')
    assert(E.compare(w.id,w.en.slice(0,-1)))
    assert(E.compare(w.id,w.en+'z'))
    assert(E.compare(w.id,''))
  }
  assert(E.compare(33,'what can you see?').includes('大写'))
  assert(E.compare(33,'What can you see.').includes('标点'))
  assert(E.compare(32,'Openthe door.').includes('空格'))
  assert(E.compare(0,'gren').includes('两个'))
  assert(E.compare(24,'eye').includes('末尾'))
})
test('warm-up earns stars but never certifies spelling',()=>{
  const p=E.initial(),s=E.makeRound(p,{group:0,warm:true,adventure:true})
  for(let i=0;i<5;i++){correct(p,s);s.pos++}
  assert.equal(s.earned,5)
  assert.equal(E.brief(s).correct,0)
  assert.equal(p.records[0].played,0)
  assert.equal(E.stateOf(p,0),'拼过了')
})
test('one retry after two different prompts, separate first-try result and later recovery',()=>{
  const p=E.initial(),s=E.makeRound(p,{group:0,adventure:true})
  const miss=s.cards[0].id,hint=s.cards[1].id
  E.mark(p,s,'wrong','z');s.pos++
  E.mark(p,s,'hint',words[hint].en);s.pos++
  assert.equal(s.cards[3].id,miss)
  assert.equal(s.cards[4].id,hint)
  while(s.pos<s.cards.length){correct(p,s);s.pos++}
  const summary=E.finish(p,s)
  assert.equal(summary.correct,3);assert.equal(summary.extra.length,2)
  assert.equal(p.best[0],3);assert.equal(p.records[hint].miss,'')
  assert.equal(E.needing(p).length,2)
  const next=E.makeRound(p,{group:1,adventure:true})
  assert.deepEqual(next.cards.filter(c=>c.type==='old').map(c=>c.id).sort(),[miss,hint].sort())
  while(next.pos<next.cards.length){correct(p,next);next.pos++}
  assert.equal(E.stateOf(p,miss),'已掌握');assert.equal(E.needing(p).length,0)
  const result=E.finish(p,next)
  assert.equal(result.correct,5);assert.equal(result.extra.length,2)
})
test('a whole round of misses terminates with at most two presentations per test item',()=>{
  const p=E.initial(),s=E.makeRound(p,{ids:all})
  while(s.pos<s.cards.length&&s.pos<95){E.mark(p,s,'wrong','');s.pos++}
  assert.equal(s.cards.length,90);assert.equal(E.needing(p).length,45)
  assert.equal(E.finish(p,s).correct,0)
})
test('sampling favors mistakes and respects the chosen scope',()=>{
  const p=E.initial(),s=E.makeRound(p,{ids:[3]})
  E.mark(p,s,'wrong','dres')
  for(let i=0;i<100;i++){
    const five=E.pick(p,range(30),5)
    assert.equal(new Set(five).size,5);assert(five.includes(3))
    assert(E.pick(p,range(10,35),5).every(id=>id>=35))
    assert(E.pick(p,range(19),19).every(id=>id<19))
  }
})
test('handwriting is self-assessed, never inflates keyboard score or bypasses review',()=>{
  const p=E.initial(),s=E.makeRound(p,{mode:'hand',group:4})
  const id=s.cards[0].id
  E.mark(p,s,'wrong');s.pos++
  while(s.pos<s.cards.length){correct(p,s);s.pos++}
  const h=E.finish(p,s)
  assert.equal(h.correct,4);assert.equal(p.records[id].played,0);assert.equal(p.records[id].hand,2)
  assert.equal(E.stateOf(p,id),'再练');assert.equal(p.best[4],0)
})
test('seven stages, a single coronation, more exercises after passing',()=>{
  const p=E.initial()
  for(let i=0;i<7;i++){
    assert.equal(E.recommend(p),i)
    assert.equal(!!lessonRun(p,i).firstCrown,i===6)
  }
  const next=E.recommend(p)
  assert(!lessonRun(p,next).firstCrown)
  assert.notEqual(E.recommend(p),next)
  for(let i=0;i<45;i++)lessonRun(p,i%7)
  assert.equal(p.history.length,40)
})

