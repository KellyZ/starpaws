'use strict';
(() => {
const {words,levels,partners,lesson,range}=IslandWords
const E=IslandEngine,A=IslandAdventure
const $=selector=>document.querySelector(selector)
const world=$('#world'), sheet=$('#sheet'), air=$('#air'), notice=$('#notice')
const key='star-paws:v1'
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const assetCache=new Map()
function asset(name) {
  if(!window.packedImages)return 'art/'+name+'.webp'
  if(assetCache.has(name))return assetCache.get(name)
  // Each inlined picture is converted only once. Repeated stars and pets can
  // reuse a short local URL instead of parsing a large data URI on every tap.
  const url=window.packedImages[name]
  if(!url)return ''
  try {
    const bytes=Uint8Array.from(atob(url.slice(url.indexOf(',')+1)),c=>c.charCodeAt(0))
    const src=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}))
    assetCache.set(name,src)
    return src
  }catch{return url}
}
const art=(name,cls='',alt='')=>`<img class="${cls}" src="${asset(name)}" alt="${alt}" draggable="false">`
const act=(action,cls,content,label='',other='')=>`<button type="button" data-do="${action}" class="${cls}" ${label?'aria-label="'+label+'"':''} ${other}>${content}</button>`
const svg={
  sound:'<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="m16 10 5 5m0-5-5 5"/>',
  cog:'<path fill="currentColor" fill-rule="evenodd" stroke-width=".6" d="M10 1h4l.8 2.5 2 .9 2.5-1.1L22 6l-1.1 2.5.7 1.6L24 11v3l-2.5 1-.7 1.6L22 19l-3 2.5-2.4-1-1.9.8L14 24h-4l-.9-2.7-1.8-.8-2.6 1L2 18.8l1-2.5-.8-1.9L0 14v-3l2.4-1 .8-1.8L2 5.7 5 3l2.2 1.3 2-.9z M16.5 12.4a4.5 4.5 0 1 0-9 0 4.5 4.5 0 1 0 9 0"/>',
  close:'<path d="m6 6 12 12M18 6 6 18" stroke-width="3.5"/>',
  play:'<path fill="currentColor" d="M6 5Q6 2 9 4l11 7q2 1 0 2L9 20q-3 2-3-1z"/>',
  back:'<path d="m14 5-7 7 7 7" stroke-width="3.4"/>',
  check:'<path d="m4 12 5 5 11-11" stroke-width="3.3"/>',
  erase:'<path d="M9 4h12q1 0 1 1v14q0 1-1 1H9l-8-8zM11 9l6 6m0-6-6 6"/>',
  undo:'<path d="M4 5v6h6M4 11c3-8 15-8 16 1 1 4-2 8-7 8"/>',
  heart:'<path fill="currentColor" d="M12 21S2.2 15 2.2 8.8C2.2 3.2 9 2 12 6.3 15 2 21.8 3.2 21.8 8.8 21.8 15 12 21 12 21z"/>',
  pause:'<path d="M8 5v14M16 5v14" stroke-width="5"/>',
  chart:'<path d="M5 19v-5m7 5V5m7 14V9" stroke-width="4"/>',
  pen:'<path d="m4 15 12-12q2-2 5 1 2 2 0 4L9 20l-7 2zM14 5l5 5M4 15l5 5"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/>'
}
const icon=(name,cls='')=>`<svg class="icon ${cls}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">${svg[name]}</svg>`
let p=E.initial(),persistent=true,view='map',timer,toastTimer,afterClose=null
try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(saved?.version===1) Object.assign(p,saved)
  if(!partners[p.pet]||!Array.isArray(p.best)||!p.records||!Array.isArray(p.history))p=E.initial()
}catch{persistent=false}
window.islandPrefs=p
const pet=()=>partners[p.pet]
const s=()=>p.active
function save(){
  try{localStorage.setItem(key,JSON.stringify(p));persistent=true}
  catch{if(persistent)toast('这次进度无法保存，请检查浏览器储存空间');persistent=false}
}
function toast(msg){
  clearTimeout(toastTimer)
  const target=sheet.open?$('#message'):notice
  if(!target)return
  target.textContent=msg;target.classList.add('show')
  toastTimer=setTimeout(()=>target.classList.remove('show'),2300)
}
function later(fn,ms){clearTimeout(timer);timer=setTimeout(fn,ms)}
function stage(name,html,keepVoice=false) {
  clearTimeout(timer)
  if(!keepVoice)media.stop()
  guide.release()
  view=name.split(' ')[0]
  world.className=name
  world.innerHTML=html;world.scrollTop=0
  air.replaceChildren();notice.classList.remove('show')
}
function pop(title,html,cls='',closeAction='close',onclose=null){
  afterClose=onclose
  sheet.className=cls
  sheet.innerHTML=`<header class="sheet-head"><h2 id="sheet-title" tabindex="-1" autofocus>${title}</h2>${act(closeAction,'round exit',icon('close'),'关闭')}</header>${html}<div id="message" role="status"></div>`
  if(!sheet.open)sheet.showModal()
  $('#sheet-title').focus({preventScroll:true})
  sheet.scrollTop=0
}
function dismiss(run=false){
  if(sheet.open)sheet.close()
  sheet.innerHTML=''
  const job=afterClose;afterClose=null
  if(run)job?.()
}
const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches
function burst(element,count=12,heart=false){
  if(reduced()||!element)return
  const r=element.getBoundingClientRect()
  for(let i=0;i<count;i++){
    const star=document.createElement('i'),t=Math.PI*2*i/count,dist=40+Math.random()*95
    star.className='shower'; star.innerHTML=heart?icon('heart'):art('star')
    star.style.cssText=`left:${r.x+r.width/2}px;top:${r.y+r.height/2}px;--dx:${Math.cos(t)*dist}px;--dy:${Math.sin(t)*dist-80}px;--angle:${Math.random()*220-110}deg;animation-delay:${Math.random()*.14}s`
    ;(sheet.open?sheet:air).append(star)
    setTimeout(()=>star.remove(),1150)
  }
}
const starMeter=()=>act('stars','balance',art('star')+`<b>${p.stars}</b>`,'已收集 '+p.stars+' 颗星星，查看奖励')
const soundButton=()=>act('sound','round audio',icon(p.sound?'sound':'mute'),p.sound?'关闭声音':'打开声音')
const speakButton=(id,label='再听一遍')=>act('voice:'+id,'round listen',icon('sound'),label,`data-voice="${id}"`)
const badge=(id)=>`<span class="status s${p.records[id]?.retry?'weak':p.records[id]?.row>=2?'good':''}">${E.stateOf(p,id)}</span>`
const passed=()=>p.best.filter(v=>v>=4).length
const hasCharm=g=>g<7?p.best[g]>=4:p.extraBest[g-7]>=4
const charmCount=()=>range(9).filter(hasCharm).length
const locs=[[48.6,77.6],[21.4,62],[43,51.6],[70.4,45.4],[46.8,35.8],[62,30.5],[78.5,27.4]]
const avatarLocs=[[64,79.9],[32.65,70],[56.3,66],[84,56],[33.8,45],[58.5,55],[91.2,37]]
const coords=([x,y])=>`--x:${x}%;--y:${y}%`
function home(){
  dismiss()
  const next=E.recommend(p), pos=s()?.adventure?s().group:next, weak=E.needing(p).length
  const nodes=locs.map((xy,i)=>act('level:'+i,'node '+(i===pos?'current ':p.best[i]>=4?'passed ':'')+'n'+i,
    `<span class="coin"><b>${i+1}</b></span>${p.best[i]?`<span class="tokens">${art('star')}${p.best[i]}/5</span>`:''}${hasCharm(i)?art('charm'+i,'cleared-pin'):i===6?art('crown','node-crown'):''}`,
    `第 ${i+1} 关 ${levels[i]}${p.best[i]?' 最高 '+p.best[i]+' 题正确':''}`,`style="${coords(xy)}"`)).join('')
  const nav=(action,img,text,n=0)=>act(action,'dock-item',art(img)+`<span>${text}</span>${n?`<em>${n}</em>`:''}`,text)
  const cta=s()?'继续游戏':passed()===7?'再玩一轮':p.history.length?'继续冒险':'开始冒险'
  const sky=range(14).map(i=>`<i class="spark" style="--sx:${(i*53+19)%91+3}%;--sy:${(i*23+7)%72+13}%;--d:${-i*.41}s"></i>`).join('')
  stage('map',`<div class="scenery"></div><div class="sparkles">${sky}</div>
    <h1 class="title">${art('logo','','星语萌宠岛')}</h1>
    <div class="map-top">
      ${act('report','profile',`<div class="portrait">${art(pet().img)}</div><div><b>${pet().name} ${icon('heart')}</b><span>已过 ${passed()} / 7 关</span></div>`,'学习记录，已过 '+passed()+' 关')}
      <div class="tools">${starMeter()}${soundButton()}${act('settings','round',icon('cog'),'设置')}</div>
    </div>
    <div class="mini-game">${nav('moon','chest','翻翻乐')}</div>
    <div class="mini-game passport">${nav('album','charm8','探险册')}</div>
    <nav class="island-path" aria-label="选择关卡">${nodes}</nav>
    ${act('pat','hero-pet at'+pos,art(pet().img,'pet-look')+`<span class="travel-line">${s()?'接着玩吧！':charmCount()===9?'去哪儿玩呢？':passed()===7?'一起集齐徽章吧！':'去'+levels[pos]+'吧！'}</span>`,'摸摸'+pet().name,`style="${coords(avatarLocs[pos])}"`)}
    <div class="dock"><div>${nav('pets','house','萌宠屋')}${nav('book','book','单词书')}</div>
      ${act('start','start',icon('play')+cta,cta)}
      <div>${nav('review','pad','错题本',weak)}${nav('test','cup','默写挑战')}</div></div>`)
  if(!persistent)toast('暂时无法保存进度，请检查储存空间')
}
function album(){
  const items=range(9).map(g=>act('level:'+g,'stamp '+(hasCharm(g)?'polished':'waiting'),
    art('charm'+g)+`<span>${levels[g]}<small>${hasCharm(g)?A.emblems[g]+' ✓':g>=7?'彩蛋小岛':'第 '+(g+1)+' 关'}</small></span>`,
    levels[g]+'，'+(hasCharm(g)?'已收集'+A.emblems[g]:'去探索'))).join('')
  pop('萌宠探险册　'+charmCount()+' / 9',`
    <div class="album-lead">${art(pet().img)}<p>${charmCount()===9?'九枚徽章收齐啦！想再去哪儿玩？':'每站独立写对 4 题，就能点亮一枚徽章。'}<br>${charmCount()===9?'点亮过的地方也能再去。':passed()===7?'还有两座彩蛋小岛可以探索。':'集齐前七枚，去城堡戴上皇冠！'}</p></div>
    <div class="stamp-book">${items}</div>
    <footer>${act('close','secondary','回地图')}${act('start','primary',s()?'接着玩':'跟'+pet().name+'出发')}</footer>`,'wide album')
}
function pat(el){
  media.fx('pet');burst(el,7,true)
  const img=el.querySelector('img')
  if(!reduced())img?.animate([{transform:'translateY(0)'},{transform:'translateY(-14%) rotate(6deg)'},{transform:'translateY(0)'}],{duration:500,easing:'ease-out'})
  const prev=$('.hello');if(prev)prev.remove()
  const speech=el.querySelector('.travel-line')
  if(speech){
    const message=speech.dataset.text||speech.textContent;speech.dataset.text=message
    speech.textContent=pet().greet
    setTimeout(()=>{speech.textContent=message},2000)
    return
  }
  const txt=document.createElement('span');txt.className='hello'
  txt.textContent=pet().greet;el.append(txt);setTimeout(()=>txt.remove(),1800)
}
let pending
function startRound(spec){
  if(s()) {
    pending=spec
    pop('还有一轮没玩完',`<div class="center">${art(pet().img,'mini-pet')}<p>《${safe(s().title)}》已经做了 ${s().pos} 题。<br>换一轮会保留星星和答题记录。</p></div>
    <footer>${act('replace','secondary','换一轮')}${act('resume','primary','接着玩')}</footer>`,'small')
    return
  }
  const from=$('.hero-pet')?.getBoundingClientRect()
  dismiss();p.active=E.makeRound(p,spec);save();turn()
  const guidePet=$('.sidekick')
  if(guidePet&&from&&!reduced()){
    guidePet.style.animation='none'
    const dest=guidePet.getBoundingClientRect()
    const dx=from.x+from.width/2-dest.x-dest.width/2,dy=from.bottom-dest.bottom
    guidePet.animate([{transform:`translate(${dx}px,${dy}px) scale(.56)`},
       {transform:`translate(${dx*.55}px,${dy*.7-50}px) scale(.78) rotate(6deg)`,offset:.42},
       {transform:'translateY(-8px) scale(1)'}],{duration:690,easing:'ease-out'})
  }
}
function adventure(g,warm=true){
  if(g>=7){startRound({group:g,warm});return}
  if(s()?.adventure&&s().group===g&&warm){dismiss();turn();return}
  startRound({group:g,warm,adventure:true})
}
function level(g){
  if(s()?.adventure&&s().group===g){dismiss();turn();return}
  pop((g>=7?'彩蛋 · ':'第 '+(g+1)+' 关 · ')+levels[g],`<section class="center level-intro"><div class="peek">${lesson(g).map(id=>picture(words[id])).join('')}</div>
    <div class="destination">${art('charm'+g)}<p>${A.invitations[g]}<br>独立写对 4 题，点亮「${A.emblems[g]}」。</p></div>
    ${p.best[g]?`<strong>最好成绩　${p.best[g]}/5</strong>`:''}</section>
    <footer>${act('direct:'+g,'secondary','直接默写')}${act('adventure:'+g,'primary','一起探索')}</footer>`,'small')
}
function picture(w) {
  return `<span class="illustration ${w.id===31?'no-eat':''}">${art(w.img)}</span>`
}
function toggleSound(){
  p.sound=!p.sound;save()
  if(!p.sound)media.stop()
  else media.fx('tap')
  media.music()
  const btn=$('.audio');if(btn) btn.outerHTML=soundButton()
  if(view==='play'&&s()?.turn&&!sheet.open)turn(false)
}



const current=()=>s().cards[s().pos]
const word=()=>words[current().id]
const turnData=()=>s().turn
const isWarm=()=>current().type==='warm'
const byHand=()=>s().mode==='hand'
const guide=A.create({art,asset,act,icon,pet,burst,save,getTurn:()=>s()?.turn,finish:goSpell})
function goSpell(){
  if(!$('.quest')||!s()?.turn?.visit)return
  const alreadySpoken=turnData().visit.done
  turnData().visit.done=true
  turn(!alreadySpoken)
}
const exploring=()=>isWarm()&&turnData().visit&&!turnData().visit.done
function turn(autoplay=true) {
  const game=s()
  if(!game)return home()
  dismiss()
  if(game.phase==='bridge'){bridge();return}
  if(!game.turn){
    const previous=p.records[word().id]
    game.turn={recall:!!(isWarm()&&previous?.puzzles&&previous?.row),input:'',hint:false,face:false,capital:word().sentence,pieces:E.scramble(word()),
      used:[],paths:[],result:null,flash:false}
  }
  // Old saves can resume in the middle of a spelling puzzle.
  if(isWarm()&&!game.turn.visit&&!game.turn.used.length&&!game.turn.result)
    game.turn.visit=A.encounter(word())
  if(isWarm()){
    const id=word().id
    media.preload([A.scripts[id].voice])
    if(p.keyVoice&&!word().sentence)media.preload([...new Set(word().en)])
  }
  game.turn.flash=false
  media.preload(game.cards.slice(game.pos,game.pos+2).map(c=>c.id))
  renderTurn()
  if(autoplay&&exploring())guide.say(A.scripts[word().id])
  else if(autoplay&&!turnData().result&&(isWarm()||game.clue!=='zh'))media.speak(word().id)
  if(isWarm()&&game.turn.result)later(()=>{if(!sheet.open)advance()},900)
  save()
}
function head(label,n,total) {
  return `<div class="play-top">
    ${act('pause','round',icon('pause'),'暂停')}
    <div class="journey"><div class="track-name"><span>${label}</span><span>${n} / ${total}</span></div>
      <div class="track" role="progressbar" aria-label="本轮进度" aria-valuemin="0" aria-valuenow="${n}" aria-valuemax="${total}"><i style="width:${n/total*100}%"></i></div>
    </div>
    <div class="tools"><span class="haul">${art('star')}<b>${s().earned}</b></span>${soundButton()}</div>
  </div>`
}
function renderTurn(keepVoice=false){
  const t=turnData(),w=word(),type=current().type,game=s()
  const all=game.base.length
  const ix=game.cards.slice(0,game.pos+1).filter(c=>c.type===(isWarm()?'warm':'main')).length
  const place=' area-'+A.locations[w.group]
  if(exploring()){
    stage('play trip'+place,head(levels[w.group]+' · 探索',ix,all)+guide.render(w,t))
    return
  }
  const task=isWarm()?(w.sentence?'排句子':'拼泡泡'):type==='retry'?'错题加练':type==='old'?'复习加练':byHand()?'手写':'默写'
  stage('play '+(isWarm()?'warm'+place:byHand()?'hand':'quiz')+(t.result?' response':''),head(`${safe(game.title)} · ${task}`,ix,all)+
    (isWarm()?warmScene(w,t):t.result&&!byHand()?feedback(w,t):question(w,t)),keepVoice)
  if(byHand()){initPad();redraw()}
}
function warmScene(w,t) {
  const pieces=E.parts(w), q=A.scripts[w.id]
  const model=(c)=>q.chunk.includes(c)?A.glyph(c,'toy-bubble')+'<small>'+c+'</small>':'<span lang="en">'+c+'</span>'
  const display=pieces.map((c,i)=>`<b ${q.chunk.includes(c)?'data-hook="true"':''} class="${i<t.used.length?'found':i===t.used.length?'seeking':''}">${c}</b>`).join(w.sentence?' ':'')
  return `<div class="warm-body ${w.sentence?'sentence':''} ${t.recall?'recall':''}">
    <div class="word-cloud">
      ${picture(w)}
      <div><h2 class="model-word" lang="en">${display}</h2><div class="meaning">${w.zh}</div></div>
      ${speakButton(w.id)}
    </div>
    <div class="bubble-sky">
    ${t.pieces.map((token,i)=>act('bubble:'+i,'bubble c'+(i%5)+(t.used.includes(i)?' popped':''),
      model(token),token,`style="--delay:${-i*.63}s" ${t.used.includes(i)||t.result?'disabled':''}`)).join('')}
    </div>
    <div class="tutor">
      ${art(pet().img,'helper')}
      <div class="tutor-lines">
        <div class="talk" role="status">${t.result?'拼好啦！星星送给你':t.recall?'还记得吗？听一听，拼一拼！':`按顺序点${w.sentence?'单词':'字母'}，先找 <strong>${pieces[t.used.length]}</strong>`}</div>
        ${t.recall&&!t.result?'':`<p class="hook-line">${q.hint}</p>`}
      </div>
      ${!t.result&&q.chunk?act('trace','tiny try-trace',icon('pen')+'描一描','描一描字母'):''}
      ${act('skipWarm','tiny shortcut','去默写')}
    </div>
  </div>`
}
function bubble(i,el) {
  const t=turnData(),w=word(),a=E.parts(w),n=t.used.length, token=t.pieces[i]
  if(t.result||t.used.includes(i))return
  if(token!==a[n]){
    media.fx('retry')
    $('.talk').innerHTML='再找找 <strong>'+a[n]+'</strong>'
    el.classList.add('shake')
    const good=t.pieces.findIndex((c,j)=>c===a[n]&&!t.used.includes(j))
    $('[data-do="bubble:'+good+'"]').classList.add('highlight')
    setTimeout(()=>el.classList.remove('shake'),370)
    return
  }
  t.used.push(i)
  el.classList.add('popped');el.disabled=true
  document.querySelectorAll('.bubble.highlight').forEach(b=>b.classList.remove('highlight'))
  const currentLetter=$('.seeking')
  currentLetter.className='found'
  burst(el,6)
  if(t.used.length===a.length){
    t.result=E.mark(p,s(),'ok')
    $('.haul b').textContent=s().earned
    if(p.keyVoice&&!w.sentence)media.enqueue(token)
    const next=()=>{if(!sheet.open&&view==='play'&&s()?.turn===t)advance()}
    // The timeout also covers a tap on the replay button during the last word.
    later(next,p.sound?(w.sentence?3700:p.keyVoice?5200:1900):1200)
    if(p.sound)media.enqueue(w.id,()=>{
      media.fx('star')
      later(next,640)
    })
    $('.talk').innerHTML=`拼好啦！${art('star')} +1`
    $('.shortcut').disabled=true
    $('.try-trace')?.remove()
    burst($('.model-word'))

  }else{
    currentLetter.nextElementSibling.className='seeking'
    $('.talk').innerHTML=t.recall?'想一想，下一个是什么？':'接着找 <strong>'+a[n+1]+'</strong>'
    if(p.keyVoice&&!w.sentence)media.enqueue(token)
    else media.fx('pop',n)
  }
  save()
}
// Trace only the memory object. Finger movement stays in this dialog and is
// never scored as a spelling answer or stored in the child's record.
function trace(){
  if(!s()?.turn||(isWarm()?turnData().result:!turnData().result||turnData().result.kind==='ok'))return
  const w=word(),q=A.scripts[w.id],c=q.chunk[0]
  if(!c)return
  const glyph=A.glyph(c,'trace-form')
  const highlighted=[...w.en].map(ch=>ch===c?`<em>${ch}</em>`:ch).join('')
  media.speak(c)
  pop('跟着小星星描一描',`<div class="trace-play">
    <div class="tracing" aria-label="跟着星星描字母 ${c}">${glyph}</div>
    <section class="trace-info">
      <div class="trace-word" lang="en">${highlighted}${speakButton(w.id)}</div>
      <p>${q.hint}</p>
      <div class="trace-coach">${art(pet().img)}<span role="status">从星星开始，沿着虚线走。</span></div>
    </section></div>
    <footer>${act('demo','secondary','看示范')}${act('redoTrace','secondary','重新描')}${act('close','primary',isWarm()?'回去拼词':'再看一眼')}</footer>`,'wide tracing-sheet')
  const board=$('.tracing'),form=board.querySelector('svg'),note=$('.trace-coach span')
  const paths=[...form.querySelectorAll('.color-line')]
  const points=paths.map(line=>{
    const length=line.getTotalLength(),n=Math.max(1,Math.ceil(length/2))
    return range(n+1).map(i=>line.getPointAtLength(length*i/n))
  })
  const trails=paths.map(path=>{
    const active=path.cloneNode()
    active.setAttribute('class','written-line')
    active.setAttribute('stroke-width','10')
    active.setAttribute('pathLength','100')
    form.append(active)
    return active
  })
  form.insertAdjacentHTML('beforeend','<g class="trace-dot" fill="#ffdd28" stroke="#b55a12" stroke-width="1" stroke-linejoin="round"><path d="M0 -10L3 -3L10 -3L5 2L6 9L0 6L-6 9L-5 2L-10 -3L-3 -3Z"/></g>')
  const dot=$('.trace-dot'),demo=$('[data-do="demo"]'),again=$('[data-do="redoTrace"]')
  let stroke=0,index=0,handle,preview=false,pointer=null
  const draw=()=>{
    trails.forEach((path,i)=>{
      const percent=i<stroke?100:i===stroke?index/(points[i].length-1)*100:0
      path.style.opacity=percent?1:0
      path.setAttribute('stroke-dasharray',percent+' 101')
    })
    if(stroke===paths.length){
      dot.style.display='none'
      board.classList.add('written')
      note.textContent=preview?'换你来试试看吧！':'你把 '+c+' 变出来啦！'
      if(!preview)burst(board,10)
      else demo.textContent='我来描'
      media.speak(c)
      return
    }
    const {x,y}=points[stroke][index]
    dot.setAttribute('transform',`translate(${x},${y})`)
  }
  const reset=()=>{
    cancelAnimationFrame(handle)
    board.classList.remove('written')
    pointer=null;stroke=index=0;preview=false
    note.textContent='从星星开始，沿着虚线走。'
    demo.textContent='看示范';dot.style.display=''
    draw()
  }
  function follow(e){
    if(preview||pointer!==e.pointerId||stroke>=paths.length)return
    const matrix=form.getScreenCTM()
    if(!matrix)return
    const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse())
    const line=points[stroke]
    let best=index,distance=14
    // Matching a nearby upcoming sample tolerates slips. Crossing a stroke
    // or touching its end cannot silently fill in a whole loop.
    for(let i=index;i<Math.min(line.length,index+18);i++){
      const d=Math.hypot(pt.x-line[i].x,pt.y-line[i].y)
      if(d<=distance){distance=d;best=i}
    }
    if(distance>=14){note.textContent='手指回到星星，就能接着描。';return}
    index=best
    note.textContent='对啦，沿着虚线走。'
    if(index>=line.length-4){
      stroke++;index=0
      if(stroke<paths.length){media.fx('pop',stroke);note.textContent='再从星星开始，描下一笔。'}
    }
    draw()
  }
  board.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    e.preventDefault();pointer=e.pointerId
    try{board.setPointerCapture(e.pointerId)}catch{}
    follow(e)
  }
  board.onpointermove=e=>{
    if(pointer!==e.pointerId)return
    const samples=e.getCoalescedEvents?.()
    if(samples?.length)for(const sample of samples)follow(sample)
    else follow(e)
  }
  board.onpointerup=board.onpointercancel=()=>{pointer=null}
  again.onclick=reset
  demo.onclick=()=>{
    if(preview){reset();return}
    reset();preview=true;note.textContent='看星星走过的地方。'
    demo.textContent='我来描'
    let start
    const show=now=>{
      if(!form.isConnected||!sheet.open||!preview)return
      start??=now
      index=Math.floor((now-start)/22)
      if(index>=points[stroke].length){
        stroke++;index=0;start=now+330
      }
      index=Math.max(index,0)
      draw()
      if(stroke<paths.length)handle=requestAnimationFrame(show)
    }
    handle=requestAnimationFrame(show)
  }
  draw()
}


function skipWarm(){
  const game=s()
  game.cards=game.cards.filter((c,i)=>c.type!=='warm'||i<game.pos)
  game.turn=null;game.phase='quiz';turn()
}
function bridge(){
  const game=s()
  const newPet=partners.find(x=>x.cost>game.startStars&&x.cost<=p.stars)
  stage('play bridge',`<section class="celebrate">
    <div class="buddies">${art(pet().img)}${newPet?art(newPet.img):art('chest')}</div>
    <h2>${newPet?newPet.name+'来啦！':'泡泡都收齐啦！'}</h2>
    <p>${newPet?'新伙伴在萌宠屋等你。':game.adventure?'再走一步，点亮「'+A.emblems[game.group]+'」！':'做得好！'}<br>藏起英文，试试自己写！</p>
    <footer>${act('home','secondary','休息一下')}${act('quiz','primary','开始默写')}</footer></section>`)
  burst($('.buddies'),19)
  media.fx('chest')
}
function advance(){
  if(!s()?.turn?.result)return
  const warm=isWarm(),game=s()
  game.pos++;game.turn=null
  if(game.pos>=game.cards.length){
    const summary=E.finish(p,game);save();return celebrate(summary)
  }
  if(warm&&!isWarm()){game.phase='bridge';save();bridge();return}
  turn()
}
function pause(){
  clearTimeout(timer);media.stop()
  pop('歇一歇吧',`<section class="center">${art(pet().img,'mini-pet')}
  <p>回到地图会保留这轮的进度。</p></section>
  <footer>${act('home','secondary','回地图')}${act('resume','primary','继续玩')}</footer>`,'small','resume',()=>turn())
}
function clue(w,t){
  const hearOnly=s().clue==='audio'&&p.sound&&!t.face
  const text=hearOnly?'听一听，写下来':w.zh
  return `<div class="clue">
      ${art(pet().img,'mini-helper')}
      <div class="prompt">
        ${s().clue==='both'?picture(w):''}
        <h2>${text}</h2>${s().clue==='zh'?'':speakButton(w.id)+act('slow','slow','慢听','慢速朗读')}
      </div>
      ${!t.face&&!byHand()?act('hint','tip',art('wand')+'提示','看看答案，这题记为练习'):'<span class="tip-space"></span>'}
    </div>`
}
function answerText(w,t) {
  if(t.flash)return `<div class="reveal" lang="en">${w.en}</div>`
  if(w.sentence||s().clue!=='both')return `<span class="text-line" lang="en">${safe(t.input)}<i></i></span>`
  return [...w.en].map((_,i)=>`<span class="slot ${i===t.input.length?'now':''}">${t.input[i]||' '}</span>`).join('')
}
function keys(w,t) {
  const rows=p.compact?E.keyRows(t.bank??=E.letterBank(w)):p.alpha?['abcdefghi','jklmnopqr','stuvwxyz']:['qwertyuiop','asdfghjkl','zxcvbnm']
  if(p.sound&&p.keyVoice)media.preload([...rows.join('')])
  const keyboard=rows.map((row,i)=>`<div class="row">${[...row].map(c=>act('key:'+c,'letter',t.capital?c.toUpperCase():c)).join('')}
    ${i===rows.length-1?act('key:del','letter special',icon('erase'),'删除一个字母'):''}</div>`).join('')
  const last=w.sentence?act('key:shift','letter special shift'+(t.capital?' on':''),'Aa','切换大小写')+
    act('key:space','letter space','空格')+act('key:.','letter','.')+act('key:?','letter','?'):''
  return `<div class="keyboard ${p.compact?'compact ':''}${w.sentence?'sentence-keys':''}">${keyboard}
    <div class="row bottom">${last}${act('unknown','unsure','还不会')}${act('submit','primary send',icon('check')+'写好了','写好了',t.input.trim()?'':'disabled')}</div>
    </div>`
}
function question(w,t){
  const writing=byHand()
  return `<div class="exercise ${w.sentence?'sentence':''}">${clue(w,t)}
    ${writing?drawing(w,t):`<div class="answer-zone ${s().clue!=='both'?'plain':''}">
      <div class="answer" lang="en" aria-live="polite" aria-label="你的答案">${answerText(w,t)}</div>
      <p class="guide">${t.hint?'这题当练习，一会儿再试一次':w.sentence?'开头大写，词间空格，句尾加标点':p.compact?'点字母来拼写，同一个键能点好几次':'点字母，写出英文'}</p>
    </div>${keys(w,t)}`}
  </div>`
}
function updateInput(){
  const w=word(),t=turnData()
  $('.answer').innerHTML=answerText(w,t)
  $('.send').disabled=!t.input.trim()||t.flash
  if(w.sentence){
    $('.shift').classList.toggle('on',t.capital)
    document.querySelectorAll('.letter[data-do]').forEach(b=>{
      const c=b.dataset.do.slice(4)
      if(/^[a-z]$/.test(c)) b.textContent=t.capital?c.toUpperCase():c
    })
  }
  save()
}
function typeKey(c,physical=false){
  const w=word(),t=turnData()
  if(t.result||t.face||t.flash||byHand()||isWarm())return
  if(c==='del') {
    t.input=t.input.slice(0,-1)
    if(!t.input)t.capital=w.sentence
  }else if(c==='shift'){t.capital=!t.capital}
  else {
    if(c==='space') c=' '
    if((!w.sentence&&!/^[a-zA-Z]$/.test(c))||(c===' '&&(!t.input||t.input.endsWith(' '))))return
    if(t.input.length>=(w.sentence?w.en.length+6:s().clue!=='both'?10:w.en.length)){
      toast('格子满啦，可以删掉一个再写');return
    }
    t.input+=t.capital&&!physical?c.toUpperCase():c
    t.capital=false
  }
  if(p.keyVoice&&/^[a-z]$/i.test(c))media.enqueue(c.toLowerCase())
  else media.fx('key',t.input.length%6)
  updateInput()
}
function hint(){
  const t=turnData()
  if(t.result||t.flash)return
  t.hint=true;t.flash=true
  updateInput();media.speak(word().id)
  $('.guide').textContent='看一看，记住它的样子'
  later(()=>{t.flash=false;updateInput();$('.guide').textContent='这题当练习，一会儿再试一次'},word().sentence?4400:3000)
}
function judge(kind){
  const t=turnData(),w=word()
  if(t.result||t.flash)return
  if(!kind&&!byHand()&&!t.input.trim())return
  const correct=kind==='ok'||(!kind&&!E.compare(w.id,t.input))
  t.result=E.mark(p,s(),t.hint?'hint':correct?'ok':'wrong',t.input.trim())
  save();renderTurn(media.queued())
  if(t.result.kind==='ok')burst($('.reward')||$('.prompt'),13)
  media.enqueue(w.id,()=>media.fx(t.result.kind==='ok'?'win':'retry'))
}
function correction(w,t){
  const ans=t.input.trim().replace(/ +/g,' ')
  const from=[...w.en].findIndex((c,i)=>c!==ans[i])
  if(!ans||from<0||ans===w.en)return w.en
  return w.en.slice(0,from)+'<mark>'+(w.en[from]===' '?'␣':w.en[from])+'</mark>'+w.en.slice(from+1)
}
function feedback(w,t){
  const ok=t.result.kind==='ok'
  const assisted=t.hint&&!E.compare(w.id,t.input)
  const tip=ok?['太棒啦！','完全正确！','拼写小能手！','这题你会啦！'][s().pos%4]:
    assisted?'跟着提示写对啦！':!t.input?'一起记一记！':E.compare(w.id,t.input)
  const q=A.scripts[w.id]
  const memory=q.chunk?act('trace','recap-clue',
    A.glyph(q.chunk[0])+`<span>${q.hint}<b>${icon('pen')}描一描</b></span>`,'描一描，'+q.hint):`<p class="recap-clue">${q.hint}</p>`
  return `<div class="feedback">
    <div class="friend ${ok?'':'coach'}">${ok?'':memory}${art(pet().img)}</div><section class="answer-card">
      <h2 class="${ok?'yes':''}">${tip}</h2>
      ${ok?`<div class="reward">${art('star')} +${t.result.bonus}</div>`:''}
      <div class="right-answer"><span lang="en">${ok?w.en:correction(w,t)}</span>${speakButton(w.id)}</div>
      <p>${w.zh}</p>
      ${ok?'':`<p class="yours">${!assisted&&t.input.trim()?'你写的是 <span lang="en">'+safe(t.input)+'</span><br>':''}${current().type==='retry'?'留在错题本，下次再来练。':'记一记，等会儿再试。'}</p>`}
      ${nextButton()}
    </section></div>`
}
function nextButton(){return act('next','primary',s().pos===s().cards.length-1?'去领奖':'下一题')}



// Stylus and finger writing. Store normalized points only until the card advances.
let activePointer=null
function drawing(w,t) {
  const a=t.result
  return `<div class="ink-area">
    <div class="inkboard"><div class="rules"><i></i><i></i><i></i><i></i></div><canvas id="writing" width="1600" height="380" aria-label="用手指或 Apple Pencil 在四线格内写英文"></canvas></div>
    ${t.face?`<div class="sample"><span lang="en">${w.en}</span>${speakButton(w.id)}</div>`:
      `<div class="guide">手指或笔都可以，写好后自己核对</div>`}
    <footer>${a?`<b class="guide">${a.kind==='ok'?'自己核对了，真棒！':'没关系，下次再试！'}</b>${nextButton()}`:
      t.face?`<span class="guide">和上面一样吗？</span>${act('self:no','secondary','再练练')}${act('self:yes','primary','写对了','写对了',t.paths.length?'':'disabled')}`:
      `${act('undo','secondary',icon('undo')+'撤销')}${act('clear','secondary','清空')}${act('flip','primary','看答案')}`} </footer></div>`
}
function paintPath(ctx,path,c){
  ctx.beginPath()
  const [x,y]=path[0]
  ctx.moveTo(x*c.width,y*c.height)
  if(path.length===1)ctx.lineTo(x*c.width+1,y*c.height)
  else for(let n=1;n<path.length;n++)ctx.lineTo(path[n][0]*c.width,path[n][1]*c.height)
  ctx.stroke()
}
function redraw(){
  const c=$('#writing')
  if(!c||!turnData()?.paths)return
  const ctx=c.getContext('2d')
  ctx.clearRect(0,0,c.width,c.height);ctx.strokeStyle='rgb(64,39,112)'
  ctx.lineWidth=8;ctx.lineCap='round';ctx.lineJoin='round'
  for(const path of turnData().paths)paintPath(ctx,path,c)
}
function initPad(){
  const c=$('#writing'),t=turnData()
  activePointer=null
  if(t.face||!c)return
  const getXY=e=>{
    const rect=c.getBoundingClientRect()
    return [(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height].map(n=>Math.max(0,Math.min(1,Math.round(n*2000)/2000)))
  }
  c.onpointerdown=e=>{
    if(activePointer!==null||e.button!==0||t.paths.length>=200)return
    e.preventDefault();activePointer=e.pointerId;c.setPointerCapture(e.pointerId)
    t.paths.push([getXY(e)]);redraw()
  }
  c.onpointermove=e=>{
    if(e.pointerId!==activePointer)return
    e.preventDefault()
    const path=t.paths.at(-1)
    if(!path||path.length>1800)return
    const batch=e.getCoalescedEvents?.()
    for(const v of batch?.length?batch:[e]){
      const pt=getXY(v),last=path.at(-1)
      if(Math.hypot(pt[0]-last[0],pt[1]-last[1])>.001)path.push(pt)
    }
    redraw()
  }
  c.onlostpointercapture=c.onpointercancel=c.onpointerup=e=>{
    if(e.pointerId===activePointer){activePointer=null;save()}
  }
}
function showSample(){
  turnData().face=true;save();renderTurn();media.speak(word().id)
}
function shownResult(r) {
  return r.mode==='hand'?'手写自评':r.adventure?'闯关默写':'独立默写'
}
function celebrate(summary){
  const a=summary,perfect=a.correct===a.total,pass=a.adventure&&a.correct>=4
  const next=a.adventure?(a.group+1)%7:0
  const again=a.results.filter(r=>r.type==='main').map(r=>r.id)
  pending={ids:again,title:a.title,group:a.group,adventure:a.adventure,mode:a.mode,clue:a.clue}
  const unlocked=a.unlocked.map(id=>partners[id])
  const newOne=unlocked.at(-1)
  const caption=a.firstCrown?'七关全过啦！':newOne?newOne.name+'加入了！':perfect?'全都写对啦！':pass?'闯关成功！':'坚持到了最后！'
  stage(a.firstCrown?'prize crowned':'prize',`<section class="celebrate result-sheet">
    <div class="buddies">${art(newOne?.img||pet().img)}${art(a.firstCrown?'crown':a.earnedCharm?'charm'+a.group:newOne?'crown':'chest','treasure')}</div>
    <h2>${caption}</h2>
    ${a.earnedCharm?`<p class="pass-note">${a.newCharm?'点亮':'守护'}「${A.emblems[a.group]}」　已集齐 ${charmCount()} / 9 枚徽章</p>`:a.adventure?' <p class="pass-note">独立写对 4 题就能过关。</p>':''}
    <p>${safe(a.title)} · ${a.mode==='hand'?'手写自评':'首次独立写对'} <strong>${a.correct} / ${a.total}</strong></p>
    ${a.extra.length?`<p class="subtle">加练 ${a.extra.length} 题，写对 ${a.extra.filter(x=>x.kind==='ok').length} 题，单独记录</p>`:''}
    <div class="loot">${art('star')} +${a.earned}　${art('potion')} +1</div>
    <div class="recap">
      ${act('details:0','tiny','看每一题')}
      ${a.misses.length?act('redo:0','tiny','再练 '+a.misses.length+' 题'):''}
      ${act('pets','tiny',newOne?'见见'+newOne.name:'喂萌宠')}
      ${act('moon','tiny','翻翻乐')}
    </div>
    <footer>${act('home','secondary','回地图')}
     ${pass&&a.group<6?act('adventure:'+next,'primary','下一关'):pass&&a.group===6?act('report','primary','看成绩'):act('replace','primary',a.adventure?'再闯一次':'再来一轮')}</footer>
  </section>`)
  media.fx('finish');burst($('.buddies'),24)
}
function settings(){
  const opts=[
    ['sound','游戏声音','朗读、音效和音乐'],
    ['slow','慢速朗读','把示范音读慢一点'],
    ['keyVoice','读出字母','每次点字母都读一遍'],
    ['compact','精简字母键','按字母表排列，多放 4～5 个字母。关闭可用 26 键'],
    ...p.compact?[]:[['alpha','ABC 字母顺序',p.alpha?'关闭后使用 QWERTY 排列':'开启后按字母表排列']],
    ['music','花园音乐','轻轻的八音盒伴奏']
  ]
  pop('游戏设置',`<div class="scroll">
    ${opts.map(([k,label,info])=>act('set:'+k,'preference',
      `<span>${label}<small>${info}</small></span><i class="switch ${p[k]?'active':''}"></i>`,label,`role="switch" aria-checked="${p[k]}"`)).join('')}
    <p class="fine">${persistent?'进度只保存在这里。请用同一设备和入口继续玩。':'浏览器未允许保存，本次进度可能丢失。'}</p>
    </div><footer>${act('report','secondary',icon('chart')+'学习记录')}${act('close','primary','好了')}</footer>`,'small')
}
function preference(k){
  const y=$('.scroll').scrollTop
  if(k==='sound')toggleSound()
  else{
    p[k]=!p[k]
    if(k==='keyVoice'){
      if(p.keyVoice){p.sound=true;media.speak('b')}
      else media.stop()
    }
    if(k==='music'&&p.music)p.sound=true
    if(k==='music')media.music()
    if(k==='slow')media.speak(0)
  }
  save();settings();$('.scroll').scrollTop=y
}
let focusPet
function pets(which){
  focusPet=which??p.pet
  const x=partners[focusPet],owned=p.stars>=x.cost
  const msg=!owned?`还差 ${x.cost-p.stars} 颗星星`:x.greet
  pop('萌宠屋',`<div class="pet-hud">${art('star')} ${p.stars}</div>
    <div class="pet-stage">
      <div class="pet-preview">
      ${act('cuddle','friend '+(!owned?'locked':''),art(x.img),'摸摸'+x.name)}
      <div class="pet-story"><h3>${x.name} ${owned?icon('heart')+' '+p.care[x.id]:''}</h3>
        <p>${msg}</p>
        ${owned?`<div class="pair">${act('feed','tiny',art('potion')+'喂果汁 ×'+p.snacks)}
        ${x.id!==p.pet?act('adopt','primary','一起玩'):act('home','primary','出发')}</div>`:act('home','primary','去收集星星')}</div>
      </div>
      <div class="pet-line">${partners.map(a=>act('pet:'+a.id,'pet-option '+(a.id===focusPet?'selected':''),
        art(a.img,p.stars<a.cost?'faded':'')+`<span>${p.stars<a.cost?icon('lock')+a.cost:a.name}${a.id===p.pet?icon('check'):''}</span>`,
        a.name,`aria-pressed="${a.id===focusPet}"`)).join('')}</div>
      <p class="fine">每玩完一轮就能得到一瓶果汁。星星攒够了，新伙伴就会来。</p>
    </div>`,'sanctuary')
}
function cuddle(feed=false){
  if(partners[focusPet].cost>p.stars)return toast('攒够星星，就能带它一起玩！')
  if(feed&&p.snacks===0)return toast('完成一轮练习，就能拿到果汁啦')
  if(feed){
    p.snacks--;p.care[focusPet]++;save();pets(focusPet)
    $('.pet-story p').textContent='好好喝，谢谢你！'
  }else $('.pet-story p').textContent='最喜欢和你一起玩啦！'
  media.fx('pet');burst($('.pet-preview .friend'),9,true)
}
function adopt(){
  if(partners[focusPet].cost>p.stars)return
  p.pet=focusPet;save();home();media.fx('pet');burst($('.hero-pet'),12,true)
}



let testConfig={scope:'words',size:5,mode:'keys',clue:'both'}
const scopes={words:['期末单词',range(30)],marked:['第 1–19 词',range(19)],sentences:['5 个句子',lesson(6)],exam:['期末全部',range(35)],extra:['拓展词',range(10,35)]}
function test(){
  const c=testConfig, pool=scopes[c.scope][1],length=pool.length
  const option=(k,v,text)=>act('cfg:'+k+':'+v,'choice'+(String(c[k])===String(v)?' chosen':''),text,'',`aria-pressed="${String(c[k])===String(v)}"`)
  const count=Object.entries(scopes).map(([k,val])=>option('scope',k,val[0])).join('')
  if(length<=5)c.size=5
  if(!p.sound&&c.clue==='audio')c.clue='both'
  pop('默写挑战',`<div class="scroll config">
    <div><h3>练什么</h3><div class="pair">${count}</div></div>
    ${length<=5?'':`<div><h3>练几题</h3><div class="pair">${option('size',5,'5 题')}${length>10?option('size',10,'10 题'):''}${option('size',99,'全部 '+length+' 题')}</div></div>`}
    <div><h3>怎么写</h3><div class="pair">${option('mode','keys','点字母 · 自动判分')}${option('mode','hand','手写 · 自己核对')}</div></div>
    <div><h3>怎么出题</h3><div class="pair">${option('clue','both','中文和发音')}${option('clue','audio','只听发音')}${option('clue','zh','只看中文')}</div></div>
    <p class="fine">${c.mode==='hand'?'在四线格里写，翻开答案后自己判断。手写和自动判分分开记录。':'首次作答独立计分。看提示或答错的词会再出现一次，加练单独记录。'}</p></div>
    <footer>${act('report','secondary','学习记录')}${act('begin','primary',icon('play')+'开始 '+Math.min(length,c.size)+' 题')}</footer>`,'options')
}
function configure(k,v){
  const scroll=$('.scroll').scrollTop
  testConfig[k]=k==='size'?Number(v):v
  if(k==='clue'&&v==='audio'&&!p.sound)toggleSound()
  test();$('.scroll').scrollTop=scroll
}
function begin(){
  const {scope,size,mode,clue}=testConfig,[title,ids]=scopes[scope]
  startRound({title,mode,clue,ids:E.pick(p,ids,Math.min(ids.length,size))})
}
function entry(id,review=false){
  const w=words[id],r=p.records[id]
  const last=review&&r?.miss&&E.compare(id,r.miss)?`<small>曾经写成 ${safe(r.miss)}</small>`:''
  const rounds=review?`<small>连续写对 ${r?.row||0} / 2 次</small>`:''
  return `<div class="entry">
    ${picture(w)}
    <div class="term"><b lang="en">${w.en}</b><span>${w.zh}</span>${last}</div>
    <div class="term-status">${badge(id)}${rounds}</div>
    ${speakButton(id,'听 '+w.en)}
    ${act('one:'+id,'tiny','练一练','练习 '+w.en)}
  </div>`
}
function book(group=0){
  const ids=lesson(group),scope=group===6?'期末句子':group>6?'拓展单词':'期末单词'
  pop('单词书',`<div class="tabs">${levels.map((name,i)=>act('book:'+i,'choice'+(group===i?' chosen':''),i===6?'句子':i<6?`${i*5+1}–${i*5+5}`:i===7?'拓展色彩':'拓展动物',name,`aria-pressed="${group===i}"`)).join('')}</div>
  <div class="scroll glossary"><h3>${scope} · ${levels[group]}</h3>${ids.map(id=>entry(id)).join('')}</div>
  <footer>${act('dictate:'+group,'secondary','这组默写')}${act('practice:'+group,'primary','拼一拼')}</footer>`,'wide')
  const selected=$('.tabs .chosen')
  if(selected)selected.scrollIntoView({block:'nearest',inline:'nearest'})
}
function review(){
  const weak=E.needing(p)
  const title=weak.length?'错题本 · '+weak.length+' 题':'错题本'
  pop(title,weak.length?`<p class="explain">答错或用过提示的题，会多出现几次。连续两次不用提示写对，就能移出错题本。</p>
    <div class="scroll glossary">${weak.map(id=>entry(id,true)).join('')}</div>
    <footer>${weak.length>5?act('weak:all','secondary','全部练一遍'):act('book:0','secondary','单词书')}${act('weak:5','primary','再练 '+Math.min(weak.length,5)+' 题')}</footer>`:
    `<div class="center empty">${art(pet().img,'mini-pet')}<h3>${p.history.length?'错题本清空啦！':'还没有错题'}</h3><p>答错或用过提示的词会留在这里。<br>连续两次独立默写正确，就能把它送回家！</p></div>
    <footer>${act('book:0','secondary','去翻单词书')}${act('test','primary','试试默写')}</footer>`,weak.length?'wide':'small')
}
function report(){
  const m=words.filter(w=>w.id<35&&E.stateOf(p,w.id)==='已掌握')
  const q=range(35).map(id=>p.records[id]).filter(Boolean)
  const total=q.reduce((n,r)=>n+r.played,0),acc=q.reduce((n,r)=>n+r.correct,0)
  pop('学习记录',`<div class="scroll report">
    <h3>期末范围</h3>
    <div class="pair statline"><span>掌握单词 <b>${m.filter(w=>!w.sentence).length} / 30</b></span><span>掌握句子 <b>${m.filter(w=>w.sentence).length} / 5</b></span><span>键盘写对 <b>${acc} / ${total} 次</b></span></div>
    <p class="fine">连续两次独立写对记为掌握。键盘次数包含加练。手写由孩子或家长核对，不计入掌握数。</p>
    <h3>最近的练习</h3>
    ${p.history.length?p.history.map((h,i)=>act('details:'+i,'record',
      `<div><strong>${safe(h.title)}</strong><small>${new Date(h.time).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})} · ${shownResult(h)}</small></div><b>${h.correct} / ${h.total}</b><span>看详情</span>`)).join(''):
      '<p class="fine">完成一轮后，就能看到第一次写对了哪些题、哪些题需要再练。</p>'}
    <p class="fine">最多保留最近 40 轮。进度不跨设备同步。${p.history.length?'已连续练习 '+p.streak+' 天。':''}</p>
    </div><footer>${act('review','secondary','看错题')}${act('test','primary','默写挑战')}</footer>`)
}
function details(i){
  const h=p.history[i]
  const rows=h.results.map(r=>{
    const w=words[r.id]
    const retry=r.type!=='main'
    const label=r.kind==='ok'?'写对了':r.kind==='hint'?'用提示':'再练练'
    return `<div class="entry">
      <div class="term"><b lang="en">${w.en}</b><span>${w.zh}</span>
       ${r.kind!=='ok'&&h.mode!=='hand'?`<small>${r.answer?'你的答案　'+safe(r.answer):'没有填答案'}</small>`:''}</div>
      ${retry?'<small>加练</small>':''}
      <span class="status ${r.kind==='ok'?'sgood':'sweak'}">${label}</span>${speakButton(r.id,'听 '+w.en)}
    </div>`
  }).join('')
  pop(safe(h.title)+' · '+h.correct+' / '+h.total,`<p class="explain">${shownResult(h)}，只统计每题首次作答，加练单列。</p>
  <div class="scroll glossary">${rows}</div><footer>${act('report','secondary','学习记录')}${h.misses.length?act('redo:'+i,'primary','再练错题'):act('close','primary','知道了')}</footer>`)
}
function retryRound(list){
  if(list.length)startRound({title:'错题加练',ids:list})
}
document.addEventListener('keydown',e=>{
  if(sheet.open||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return
  if(e.key==='Escape'&&s()&&view==='play'&&s().turn){e.preventDefault();pause();return}
  if(view!=='play'||!s()?.turn)return
  if(e.key==='Enter'&&e.target.closest('button:focus-visible'))return
  if(e.key==='Enter'&&!isWarm()){
    e.preventDefault()
    if(e.repeat)return
    if(turnData().result)advance()
    else if(byHand()){if(!turnData().face)showSample()}
    else judge()
    return
  }
  if(turnData().result||byHand())return
  if(isWarm()){
    if(/^[a-z]$/i.test(e.key)&&!word().sentence&&!e.repeat){
      const b=[...document.querySelectorAll('.bubble:not(:disabled)')].find(el=>el.textContent===e.key.toLowerCase())
      if(b){e.preventDefault();b.click()}
    }
    return
  }
  if(e.key==='Backspace'||/^[a-zA-Z .?]$/.test(e.key)){
    if(e.key===' '&&e.target.closest('button:focus-visible')&&!word().sentence)return
    e.preventDefault()
    typeKey(e.key==='Backspace'?'del':word().sentence?e.key:e.key.toLowerCase(),true)
  }
})



// Moonlit matching game. It rewards attention without awarding spelling mastery.
let night
function moon(ids){
  const recent=p.history[0]?.results.filter(x=>!words[x.id].sentence).map(x=>x.id)
  const pool=ids||[...new Set([...(recent||[]),...E.needing(p,range(30))])]
  const set=E.pick(p,pool.length>=3?pool:range(30),3)
  const tops=E.shuffle(set),bottoms=E.shuffle(set)
  if(tops.every((v,i)=>bottoms[i]===v))bottoms.push(bottoms.shift())
  night={list:[...tops,...bottoms],open:[],done:new Set(),locked:false,turns:0}
  media.preload(set)
  stage('moon',`<div class="play-top">
    ${act('home','round',icon('back'),'回地图')}
    <h2>月光翻翻乐</h2>
    <div class="tools"><div class="pairs">${art('star')}<b>0 / 3</b></div>${soundButton()}</div>
  </div>
  <div class="memory">
    ${night.list.map((id,i)=>act('flipCard:'+i,'deck '+(i<3?'images':'texts'),
      `<span class="backside">${i<3?art('crown'):art('star')}</span><span class="frontside"></span>`,
      `第 ${i%3+1} 张${i<3?'图':'单词'}卡`)).join('')}
  </div>
  <div class="night-words">${art(pet().img)}<p id="nudge" role="status">翻一张图，再找它的英文吧！</p></div>`)
}
function showMatchCard(i){
  const w=words[night.list[i]]
  const el=$('[data-do="flipCard:'+i+'"]')
  el.lastElementChild.innerHTML=i<3?picture(w)+`<b>${w.zh}</b>`:`<b lang="en">${w.en}</b>`
  el.setAttribute('aria-label',i<3?w.zh:w.en)
  el.classList.add('shown')
  if(i>=3)media.speak(w.id)
  else media.fx('pop',i+1)
}
function hideMatchCard(i){
  const el=$('[data-do="flipCard:'+i+'"]')
  el.classList.remove('shown')
  el.setAttribute('aria-label',`第 ${i%3+1} 张${i<3?'图':'单词'}卡`)
  el.lastElementChild.replaceChildren()
}
function flipCard(i) {
  const a=night
  if(!a||a.locked||a.done.has(i))return
  const nudge=$('#nudge')
  if(a.open.includes(i)){
    if(i>=3)media.speak(a.list[i])
    return
  }
  if(a.open.length&&(a.open[0]<3)===(i<3))hideMatchCard(a.open.pop())
  showMatchCard(i);a.open.push(i)
  if(a.open.length<2){nudge.textContent=i<3?'再翻一张星星卡！':'再翻一张皇冠卡！';return}
  const [one,two]=a.open
  a.locked=true;a.turns++
  if(a.list[one]===a.list[two]){
    const w=words[a.list[one]]
    nudge.textContent=w.en+' 就是“'+w.zh+'”！'
    if(i<3)media.speak(w.id)
    for(const index of a.open){
      const el=$('[data-do="flipCard:'+index+'"]')
      el.classList.add('matched');a.done.add(index);burst(el,5)
    }
    $('.pairs b').textContent=a.done.size/2+' / 3'
    media.fx('star')
    later(()=>{
      a.open=[];a.locked=false
      if(a.done.size!==6)return
      p.snacks++;save();media.fx('finish')
      stage('moon solved',`<section class="celebrate">
        <div class="buddies">${art(pet().img)}${art('potion','treasure')}</div>
        <h2>全配对啦！</h2>
        <p>你用 ${a.turns} 次找到了 3 对，收下一瓶果汁吧！</p>
        <footer>${act('home','secondary','回地图')}${act('randomMoon','primary','再玩一次')}</footer>
      </section>`)
      burst($('.buddies'),18)
    },1250)
  }else{
    nudge.textContent='记住它们的位置，再找找！'
    later(()=>{a.open.forEach(hideMatchCard);a.open=[];a.locked=false;nudge.textContent='翻一张图，找到它的英文。'},1650)
  }
}


// Actions
document.addEventListener('click',ev=>{
  const el=ev.target.closest('button[data-do]')
  if(!el||el.disabled)return
  media.unlock()
  const [action,...args]=el.dataset.do.split(':'),v=args[0],i=Number(v)
  if(!['bubble','key','voice','pat','sound','slow','submit','next','feed','pick','guide','repeatLine','dragTool','trace'].includes(action))media.fx('tap')
  switch(action){
    case 'close':dismiss(true);break
    case 'home':save();home();break
    case 'sound':toggleSound();break
    case 'start':s()?turn():adventure(E.recommend(p));break
    case 'album':album();break
    case 'level':level(i);break
    case 'adventure':adventure(i);break
    case 'direct':adventure(i,false);break
    case 'resume':dismiss();turn();break
    case 'replace':p.active=null;startRound(pending);break
    case 'pat':pat(el);break
    case 'voice':media.speak(i,p.slow,true);break
    case 'pause':pause();break
    case 'pick':case 'guide':case 'repeatLine':case 'dragTool':guide.action(action,i,el);break
    case 'goSpell':goSpell();break
    case 'trace':trace();break
    case 'bubble':bubble(i,el);break
    case 'skipWarm':skipWarm();break
    case 'quiz':s().phase='quiz';turn();break
    case 'key':typeKey(v);break
    case 'hint':hint();break
    case 'slow':media.speak(word().id,true,true);break
    case 'submit':judge();break
    case 'unknown':judge('wrong');break
    case 'next':advance();break
    case 'undo':turnData().paths.pop();redraw();save();break
    case 'clear':turnData().paths=[];redraw();save();break
    case 'flip':showSample();break
    case 'self':judge(v==='yes'?'ok':'wrong');break
    case 'stars':pets(partners.find(x=>x.cost>p.stars)?.id??p.pet);break
    case 'settings':settings();break
    case 'set':preference(v);break
    case 'pets':pets(view==='prize'?p.history[0].unlocked.at(-1):p.pet);break
    case 'pet':pets(i);break
    case 'adopt':adopt();break
    case 'cuddle':cuddle();break
    case 'feed':cuddle(true);break
    case 'test':test();break
    case 'cfg':configure(v,args[1]);break
    case 'begin':begin();break
    case 'report':report();break
    case 'details':details(i);break
    case 'redo':retryRound(p.history[i].misses);break
    case 'book':book(i||0);break
    case 'review':review();break
    case 'weak':retryRound(E.pick(p,E.needing(p),v==='all'?45:5));break
    case 'one':startRound({ids:[i],title:'单题练习',warm:true});break
    case 'practice':startRound({group:i,warm:true});break
    case 'dictate':startRound({group:i});break
    case 'moon':moon();break
    case 'randomMoon':moon(range(30));break
    case 'flipCard':flipCard(i);break
  }
})
sheet.addEventListener('cancel',e=>{e.preventDefault();dismiss(true)})
sheet.addEventListener('click',e=>{
  if(e.target!==sheet)return
  const b=sheet.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dismiss(true)
})
// Each edit is already saved synchronously. An inactive tab must not overwrite a newer round.
window.addEventListener('storage',event=>{
  if(event.key!==key||!event.newValue)return
  try{
    const data=JSON.parse(event.newValue)
    if(data.version===1){Object.assign(p,data);home();toast('进度在另一个页面更新了')}
  }catch{}
})
home()
media.music()
})()

