/* The lesson plan and marking rules are independent of rendering and speech. */
const IslandEngine = (({words,levels,partners,lesson,range})=>{
  const initial = () => ({
    version: 1, stars: 0, pet: 0, best: Array(7).fill(0), extraBest: [0,0], streak: 0, day: '',
    sound: true, slow: true, speedChosen:false, keyVoice:false, alpha:true, compact:true, music:false,
    records: {}, history: [], active:null, snacks:0, care: Array(6).fill(0)
  })
  // Earlier saves always wrote slow:false, even when the switch was never
  // touched. Adopt the new default until a choice is made in the new settings.
  function restore(saved){
    const p=initial()
    if(saved?.version!==p.version)return p
    Object.assign(p,saved)
    if(!partners[p.pet]||!Array.isArray(p.best)||!p.records||!Array.isArray(p.history))return initial()
    if(saved.speedChosen!==true||typeof saved.slow!=='boolean')p.slow=true
    return p
  }
  const stats = () => ({
    played:0, correct:0, slips:0, row:0, due:0, last:0, retry:false, miss:'',
    hand:0, handOK:0, hints:0, puzzles:0
  })
  function shuffle(arr,rand=Math.random) {
    const a=[...arr]
    for(let i=a.length-1;i>0;i--) {
      const j=Math.floor(rand()*(i+1))
      ;[a[i],a[j]]=[a[j],a[i]]
    }
    return a
  }
  // A key can be used repeatedly. Sampling outside the answer avoids extra
  // copies of the same letter, and alphabetical order never gives its position away.
  function letterBank(w,rand=Math.random) {
    const needed=new Set(w.en.toLowerCase().match(/[a-z]/g))
    const others=shuffle([...'abcdefghijklmnopqrstuvwxyz'].filter(c=>!needed.has(c)),rand)
    const extra=needed.size>=5?4:5
    return [...needed,...others.slice(0,extra)].sort().join('')
  }
  function keyRows(bank) {
    // Include the erase key when balancing row lengths.
    const cols=Math.ceil((bank.length+1)/2)
    return [bank.slice(0,cols),bank.slice(cols)]
  }
  function stateOf(p,id) {
    const r=p.records[id]
    return !r?'未练习':r.retry?'再练':r.row>=2?'已掌握':r.row?'写对过':r.hand?'手写过':'拼过了'
  }
  // Exponential sampling without replacement. A missed word gets an early reserved
  // place in a set as well as higher weight. New words still get a turn.
  function priority(r,now) {
    if(!r) return 5
    if(r.retry) return (r.row?10:20) + Math.min(12,r.slips*3)
    if(!r.played) return 6
    if(r.due<=now) return 4
    return r.row>=2 ? .55 : 1.5
  }
  function pick(p,ids,n,rand=Math.random,now=Date.now()) {
    const sorted=[...new Set(ids)].map(id=>({
      id,k:-Math.log(Math.max(1e-9,rand()))/priority(p.records[id],now)
    })).sort((a,b)=>a.k-b.k).map(x=>x.id)
    const first=sorted.filter(id=>p.records[id]?.retry).slice(0,Math.ceil(n*.4))
    return shuffle(first.concat(sorted.filter(id=>!first.includes(id))).slice(0,n),rand)
  }
  function needing(p,ids=words.map(w=>w.id)) {
    return ids.filter(id=>p.records[id]?.retry).sort((a,b)=>{
      const x=p.records[a], y=p.records[b]
      return x.row-y.row||y.slips-x.slips||x.last-y.last
    })
  }
  function recommend(p) {
    const next=p.best.findIndex(x=>x<4)
    if(next>=0) return next
    const repeat=needing(p,range(35))[0]
    if(repeat!==undefined) return words[repeat].group
    // After the castle, cycle through the least familiar groups, oldest first.
    const groups=range(7).map(g=>{
      const rs=lesson(g).map(id=>p.records[id])
      return {g,known:rs.filter(r=>r?.row>=2).length,
        seen:Math.max(...rs.map(r=>r?.last||0)),score:p.best[g]}
    })
    groups.sort((a,b)=>a.known-b.known||a.seen-b.seen||a.score-b.score)
    return groups[0].g
  }
  function parts(w) { return w.sentence?w.en.split(' '):[...w.en] }
  function scramble(w) {
    const a=parts(w), b=shuffle(a)
    if(b.join('')===a.join('')) b.push(b.shift())
    return b
  }
  function makeRound(p,{group=-1,ids,title,mode='keys',warm=false,clue='both',adventure=false,mail=null}={}) {
    const base=ids||lesson(group)
    const first=warm?base.map(id=>({id,type:'warm'})):[]
    let cards=shuffle(base).map(id=>({id,type:'main'}))
    if(adventure&&group<6) {
      const weak=needing(p,range(30)).filter(id=>!base.includes(id))
      pick(p,weak,2).forEach((id,i)=>cards.splice(2+3*i,0,{id,type:'old'}))
    }
    return {group,title:title||levels[group],mode,clue,adventure,mail,base,
      cards:[...first,...cards],pos:0,results:[],earned:0,startStars:p.stars,
      turn:null,phase:warm?'warm':'quiz',start:Date.now()}
  }
  function mark(p,s,kind,answer='',now=Date.now()) {
    const {id,type}=s.cards[s.pos]
    const r=p.records[id]??=stats()
    const hand=s.mode==='hand', guided=type==='warm', ok=kind==='ok'
    const bonus = guided?1:ok?(hand||type==='retry'?1:2):0
    if(guided) {
      r.puzzles++
    } else {
      r.last=now
      if(hand) {r.hand++; if(ok) r.handOK++}
      else {
        r.played++
        if(ok) {
          r.correct++; r.row++
          if(r.row>=2) r.retry=false
          r.due=now+[1,3,7,14,30][Math.min(4,r.row-1)]*86400000
        }
      }
      if(!ok) {
        if(kind==='hint') r.hints++
        else r.slips++
        r.retry=true; r.row=0; r.due=0
        r.miss=answer===words[id].en?'':answer
        // Insert exactly one more attempt per failed item. Don't repeat a miss
        // immediately when other questions are available, and never loop forever.
        if(type!=='retry' && !s.cards.some(x=>x.id===id&&x.type==='retry')) {
          s.cards.splice(Math.min(s.cards.length,s.pos+3),0,{id,type:'retry'})
        }
      }
    }
    p.stars+=bonus; s.earned+=bonus
    const result={id,type,kind,bonus,answer}
    s.results.push(result)
    return result
  }
  function brief(s) {
    const main=s.results.filter(x=>x.type==='main')
    const extra=s.results.filter(x=>['retry','old'].includes(x.type))
    const correct=main.filter(x=>x.kind==='ok').length
    const misses=[...new Set(s.results.filter(x=>x.kind!=='ok'&&x.type!=='warm').map(x=>x.id))]
    return {main,extra,correct,misses,total:s.base.length}
  }
  function finish(p,s,now=Date.now()) {
    const {correct,total,misses,extra}=brief(s)
    const bonusStage=(s.group===7||s.group===8)&&s.mode==='keys'&&
      total===5&&lesson(s.group).every(id=>s.base.includes(id))
    const earnedCharm=correct>=4&&s.mode==='keys'&&(bonusStage||s.adventure)
    const newCharm=earnedCharm&&(bonusStage?p.extraBest[s.group-7]:p.best[s.group])<4
    if(bonusStage)p.extraBest[s.group-7]=Math.max(p.extraBest[s.group-7],correct)
    const firstCrown=s.adventure&&s.mode==='keys'&&correct>=4&&p.best.filter(n=>n>=4).length===6&&p.best[s.group]<4
    if(s.adventure && s.mode==='keys' && s.group>=0 && s.group<7)
      p.best[s.group]=Math.max(p.best[s.group],correct)
    const d=new Date(now), key=d.toDateString()
    if(key!==p.day) {
      d.setDate(d.getDate()-1)
      p.streak=p.day===d.toDateString()?p.streak+1:1
      p.day=key
    }
    p.snacks+=1
    const summary={title:s.title,group:s.group,adventure:s.adventure,mode:s.mode,clue:s.clue,mail:s.mail,
      time:now,correct,total,misses,extra,earned:s.earned,firstCrown,earnedCharm,newCharm,
      unlocked:partners.filter(a=>a.cost>s.startStars&&a.cost<=p.stars).map(a=>a.id),
      results:s.results.filter(r=>r.type!=='warm')}
    p.history=[summary,...p.history].slice(0,40)
    p.active=null
    return summary
  }
  function compare(id,input) {
    const {en,sentence}=words[id]
    const a=input.trim().replace(/ +/g,' ')
    if(a===en) return ''
    if(sentence) {
      if(a.toLowerCase()===en.toLowerCase()) return '看看大写和小写'
      if(a.replace(/[?.!]/g,'')===en.slice(0,-1)) return '别忘了句尾的标点'
      if(a.split(' ').join('')===en.split(' ').join('')) return '单词之间要留空格'
    }
    const i=[...en].findIndex((c,j)=>c!==a[j])
    if(i===-1) return '末尾多写了字母'
    if(en[i]===' ') return '这里要空一格'
    if(en[i]==='.'||en[i]==='?') return '看看句尾的标点'
    if(!sentence && en[i]==='s' && i===en.length-1 && a===en.slice(0,-1)) return '末尾还有一个 s 哦'
    if(!sentence && i>0 && en[i]===en[i-1]) return '这里有两个 '+en[i]+' 哦'
    return '看看第 '+(i+1)+' 格'
  }
  return {initial, restore, shuffle, letterBank, keyRows, stateOf, pick, needing, recommend, parts, scramble, makeRound, mark, brief, finish, compare}
})(typeof IslandWords!=='undefined'? IslandWords:require('./words.js'))
if(typeof module!=='undefined') module.exports=IslandEngine
