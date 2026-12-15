/* The archipelago and the three residents. Each island keeps its own open
   letter. Navigating through the castle never discards a letter, or vice versa. */
const IslandExpedition=host=>{
  const {world,sheet,p,art,act,icon,asset,pet,burst,save,toast,stage,pop,dismiss,starMeter,soundButton,
    passed,charmCount,guide,home,turn,startRound,reduced,safe}=host
  const F=IslandFables,E=IslandEngine,A=IslandAdventure
  const {lands,stories,garden,objects,clamp}=F
  const {words,range,partners}=IslandWords
  const $=s=>world.querySelector(s)
  const go=(id,...rest)=>act('isle:'+id,...rest)
  const style=(x,y,other='')=>'style="--x:'+x+'%;--y:'+y+'%;'+other+'"'
  const glitter=(n=18)=>`<div class="sparkles">${range(n).map(i=>`<i class="spark" style="--sx:${(i*53+19)%93+3}%;--sy:${(i*23+7)%71+13}%;--d:${-i*.41}s"></i>`).join('')}</div>`
  const tile=(id,img,title,n=0)=>act(id,'dock-item',art(img)+`<span>${title}</span>${n?`<em>${n}</em>`:''}`,title)
  const voice=(id,title='听一听')=>go('speak:'+id,'round hear-story',icon('sound'),title,`data-voice="${id}"`)
  const back=(id='home',title='回地图')=>act(id,'round atlas-back',icon('back'),title)
  const stamp=s=>`<span class="zone-tag">${s}</span>`
  const landStyle=z=>`<div class="biome" style="background-image:url('${asset(lands[z].bg)}')"></div>`
  const toyArt=(img,cls='')=>img==='pearl-pals'?`<i aria-hidden="true" class="pearl-icon ${cls}"></i>`:art(img,cls)
  const nav=(title,tools='',exit='home',who='')=>`<div class="map-top expedition-top">
    <div class="tools">${back(exit,exit==='home'?'回地图':'返回')}${who}${stamp(title)}</div>
    <div class="tools">${tools}${soundButton()}</div></div>`
  const later=(fn,ms)=>{
    const handle=setTimeout(()=>{jobs.delete(handle);fn()},ms)
    jobs.add(handle);return handle
  }
  const jobs=new Set()
  let z=0,roleTurn=null,travel,cleanup=null,busy=false,where=[50,76],menu
  const g=()=>p.isles,t=()=>g().trails[z],job=()=>t().job
  function leave(){
    for(const id of jobs)clearTimeout(id)
    jobs.clear()
    cancelAnimationFrame(travel);travel=null
    cleanup?.();cleanup=null
    busy=false;roleTurn=null
  }
  const tools={...host,go,voice,back,nav,tile,later,style,landStyle,glitter,release:fn=>{cleanup=fn}}
  const camera=IslandCamera({...tools,openRoom:()=>room.open()})
  const room=IslandStudio({...tools,framedPhoto:camera.wall})
  const flight=IslandFlight(tools)
  const playground=IslandPlayground(tools)
  function map(){
    const a=F.prepare(p),n=F.count(a)
    const spots=[[19,60,29,38],[50,77,25,22],[81,57,27,36]]
    const landPins=lands.map(({z:k,name},i)=>{
      const [x,y,w,h]=spots[i],r=a.trails[k]
      const note=r.job?'继续 '+F.maskCount(r.job.mask)+'/3':r.count>=5?'新来信':r.count+'/5'
      return go('land:'+k,'atlas-port p'+k,
        `<span>${art(F.friend(k,r.count))}${name}<small>${note}</small></span>`,name+'，'+note,style(x,y,`--w:${w}%;--h:${h}%`))
    }).join('')
    const next=a.prize?.z??a.last,cta=p.active?'继续游戏':a.prize?'打开礼物':a.trails[next].job?'继续探险':'去探险'
    const say=p.active?'上次玩到这里啦！':a.prize?'礼物在等你！':n===0&&!a.trails[next].job?'一起去孵蛋吧！':`去${lands[next].name}吧！`
    stage('map atlas',`<div class="scenery"></div>${glitter(24)}
      <h1 class="title">${art('logo','','星语萌宠岛')}</h1>
      <div class="map-top">${act('pets','profile',`<div class="portrait">${art(pet().img)}</div>
        <div><b>${pet().name} ${icon('heart')}</b><span>${n} / 15 个故事</span></div>`,'萌宠屋，选择伙伴')}
        <div class="tools">${starMeter()}${soundButton()}${act('settings','round',icon('cog'),'设置')}</div>
      </div>
      <nav aria-label="自由选择目的地">${landPins}
        ${go('castle','atlas-port royal',`<span>${art('crown')}城堡学园</span>`,'城堡学园，单词书和闯关',style(50.6,40.5,'--w:24%;--h:25%'))}
      </nav>
      ${go('boat','hero-pet little-boat',art(pet().img,'pet-look')+art('skiff','hull')+`<span class="travel-line">${say}</span>`,'和'+pet().name+'说话',style(29.9,83))}
      <div class="dock"><div>${tile('isle:room','house','我的小屋')}${tile('isle:journal','book','成长册')}</div>
        ${act('start','start',icon('play')+cta,cta)}
        <div>${tile('review','pad','错题本',E.needing(p).length)}${tile('test','cup','默写挑战')}</div>
      </div>`)
  }
  function castle(){
    const first=E.recommend(p)
    const choices=[
      ['book','book-open','单词书','课内与拓展 45 题'],['album','charm8','闯关地图',charmCount()+' / 9 枚徽章'],
      ['moon','chest','翻翻乐','听音找朋友'],['report','pad','学习记录','看看独立默写结果']
    ]
    pop('城堡学园',`<div class="scroll"><div class="headmistress">${art('princess')}<p>我叫星铃。今天想玩什么？<br><small>${p.active?'上次的《'+safe(p.active.title)+'》还有几题。':'小岛故事和这里的课程可以分开玩。'}</small></p></div>
    <div class="study-grid">${choices.map(([id,img,label,extra])=>act(id,'academy',art(img)+`<span>${label}<small>${extra}</small></span>`)).join('')}</div></div>
    <footer>${act('close','secondary','回地图')}${act('course','primary',p.active?'继续练习':'第 '+(first+1)+' 关')}</footer>`,'options school')
    media.speak('call7')
  }
  function boat(){
    const el=$('.little-boat')
    if(!el)return
    burst(el,9,true);media.speak('call9')
    const line=el.querySelector('.travel-line')
    line.textContent=E.shuffle([pet().greet,'城堡里有翻翻乐！','去小屋弹钢琴吧！','岛上藏了小秘密！'])[0]
  }
  function journal(k=z){
    const a=g(),r=a.trails[k],l=lands[k]
    const tabs=lands.map(v=>go('journal:'+v.z,'choice'+(k===v.z?' chosen':''),v.name,'',`aria-pressed="${k===v.z}"`)).join('')
    const friends=[0,1,3,5].map((v,i)=>`<div class="life-step ${v<=r.count?'':'mist'}">
      ${art(F.friend(k,v))}${i===3?art('crown','halo'):''}<b>${F.phase(v)}</b><small>${!i?'相遇':v<=r.count?'已达成':v+' 个故事'}</small></div>`).join('')
    const spots=range(3).map(j=>{
      const num=k*3+j,[en,cn]=F.hidden[num],found=r.discoveries.includes(j)
      return found?go('speak:spot'+num,'found-place',icon('sound')+cn+' · '+en):go('hintSpot:'+j,'found-place missing',art('star')+' 藏在哪儿？')
    }).join('')
    const chapters=stories.slice(k*5,k*5+5).map((c,i)=>{
      const status=i<r.count?'已完成':i===r.count?r.job?'探险中':'下一封':''
      return go('past:'+c.i,'past '+(i<r.count?'cleared':''),art(objects[c.gift].img)+`<span>${i+1}. ${c.title}<small>${status||'礼物 · '+objects[c.gift].name}</small></span>`)
    }).join('')
    menu=k
    pop('成长册　'+F.count(a)+' / 15',`<div class="pair story-tabs">${tabs}</div><div class="scroll">
      <div class="lifeline">${friends}</div>
      <div class="milestone"><b>${l.animal} · ${l.nick}</b><span>${r.job?'现在的任务 '+F.maskCount(r.job.mask)+' / 3':r.count>=5?'收到新来信啦！':'再完成 '+([1,3,5].find(v=>v>r.count)-r.count)+' 个故事就成长啦'}</span></div>
      ${r.count>=3?`<p class="fine center">${r.count>=5?'彩虹':'精灵'}飞行　完成 ${r.races} 次　最好 ${r.best} / 8</p>`:''}
      <div class="places">${spots}</div><div class="past-list">${chapters}</div></div>
      <footer>${r.count?go('buddy:'+k,'secondary',a.buddy===k?'让'+l.nick+'休息':'带'+l.nick+'出门'):''}
      ${go('land:'+k,'primary','去'+l.name)}</footer>`,'wide scrapbook')
  }
  function past(i){
    const c=stories[i],k=Math.floor(i/5),done=g().trails[k].count>i%5
    if(!done){toast('完成第 '+(i%5+1)+' 个故事收到'+objects[c.gift].name);return}
    pop(c.title,`<div class="center scroll memory-page">${art(objects[c.gift].img)}<p>${c.ending}</p>
      <div class="pair">${c.ids.map(id=>act('voice:'+id,'choice',icon('sound')+words[id].en)).join('')}</div>
      </div><footer>${go('journal:'+k,'secondary','回成长册')}${go('room','primary','去摆礼物')}</footer>`,'small')
    media.speak('tale'+i)
  }

  const secrets=[
    [[13,68],[78,27],[91,21]],
    [[15,21],[73,15],[38,13]],
    [[6.5,17],[30,13],[7,74]]
  ]
  const gardens=[[87,78],[34,42],[63,43],[16.5,82],[92,49]]
  // Ground coordinates are percentages of the painted scene, valid at both
  // iPad aspect ratios. Movement can be interrupted until an object is picked.
  function position(node,x,y){
    node.style.left=x+'%';node.style.top=y+'%'
    node.style.setProperty('--near',(.76+(y-38)*.006).toFixed(3))
  }
  function walk(x,y,arrival){
    const actor=$('.explorer')
    if(!actor||busy)return
    cancelAnimationFrame(travel)
    const [sx,sy]=where,dx=x-sx,dy=y-sy
    const ms=reduced()?0:clamp(Math.hypot(dx,dy*.72)*16,190,1050)
    const target=$('.paw-target')
    if(target){position(target,x,y);target.hidden=false}
    busy=!!arrival
    actor.classList.toggle('turn-left',dx<0)
    actor.classList.add('running')
    let start
    function move(time){
      if(!actor.isConnected)return
      start??=time
      const u=ms?Math.min(1,(time-start)/ms):1,q=u*(1.42-.42*u)
      where=[sx+dx*q,sy+dy*q]
      position(actor,...where)
      if(u<1){travel=requestAnimationFrame(move);return}
      actor.classList.remove('running')
      if(target)target.hidden=true
      busy=false;if(!sheet.open)arrival?.()
    }
    if(ms)travel=requestAnimationFrame(move);else move(0)
  }
  function actor(x,y){
    where=[x,y]
    const k=g().buddy
    const follower=k<0?'':`<i class="follower ${g().trails[k].count>=5?'guardian':''}">${g().trails[k].count>=3?`<span class="wings" style="background-image:url('${asset('wings'+k)}')"></span>`:art(F.friend(k,g().trails[k].count))}</i>`
    return `<div class="paw-target" hidden>${icon('heart')}</div><div class="explorer" style="left:${x}%;top:${y}%">
      ${follower}<div>${art(pet().img)}<span class="stride" style="background-image:url('${asset('stride'+p.pet)}')"></span></div></div>`
  }
  function ground(){
    const el=$('.walk-field')
    el.onclick=e=>{
      if(busy||e.target!==el)return
      const b=world.getBoundingClientRect(),x=e.clientX/b.width*100,y=e.clientY/b.height*100
      if(Math.hypot(x-where[0],(y+8-where[1])*.75)<7){
        media.fx('pet');burst($('.explorer'),6,true);media.speak('call7')
        return
      }
      walk(clamp(x,8,92),clamp(y,z===1?45:39,84))
      media.fx('pop',Math.floor(x/17))
    }
  }
  // Resolve the first hidden props while the player is still walking around.
  // Keep only the current set in memory on smaller tablets.
  const waitingArt=new Map()
  function prime(names){
    for(const key of waitingArt.keys())if(!names.includes(key))waitingArt.delete(key)
    for(const name of names){
      if(waitingArt.has(name))continue
      const image=new Image();image.src=asset(name);waitingArt.set(name,image)
      image.decode?.().catch(()=>{})
    }
  }
  function land(k,preserve=false){
    dismiss()
    if(g().prize)return reward()
    z=k;g().last=z
    const r=t(),l=lands[z],j=job(),n=r.count
    const task=stories[F.index(z,n)],need=j?[0,1,2].find(i=>!(j.mask&(1<<i))):-1
    const ready=(i)=>j&&j.mask&(1<<i)
    const btn=(part,img,x,y,s,name,cls='')=>{
      const done=ready(part)
      return go('part:'+part,'zone-object '+cls+(done?' ticked':need===part?' advised':''),
      toyArt(img,'zone-prop')+`<span>${done?icon('check'):''}${name}</span>${(!j&&part===2)||need===part?'<i class="new-mark">!</i>':''}`,
      name+(done?'，已完成':''),style(x,y,'--s:'+s))
    }
    const crops=r.plants.map((v,i)=>go('crop:'+i,'zone-crop',art('flora'+(v+z*3)),garden[v+z*3],style(...gardens[i],'--s:'+(i===0||i===3?11:8.7)))).join('')
    const hide=secrets[z].map(([x,y],i)=>go('discover:'+i,'hidden-place'+(r.discoveries.includes(i)?' visited':''),`${z===0&&i===0?art('charm8','tiny-wing'):''}<i></i>`,'寻找风景里藏着的秘密 '+(i+1),style(x,y))).join('')
    const subtitle=j?['跟我去找'+words[j.ids[0]].zh+'！',['给种子浇点水吧！','和小章鱼一起找珍珠吧！','一起点亮星空吧！'][z],'去帮帮'+l.guide+'吧！'][need]:'去听听'+l.guide+'的故事吧！'
    const clue=j?F.maskCount(j.mask)+' / 3 · '+(n>=5?'新来信':task.title):n>=5?'收到新来信':'第 '+(n+1)+' 话 · '+task.title
    const next=j?'part:'+need:'part:2'
    const fly=n>=3?go('fly','zone-object sky-gate',art('charm3','zone-prop')+'<span>'+(r.flight?'继续飞':n>=5?'彩虹飞行':'去飞行')+'</span>','去飞行',style(68,78,'--s:10.4')):''
    const here=g().buddy===z
    stage('expedition zone zone-'+z,`${landStyle(z)}${glitter()}
      <div class="walk-field"></div>
      ${nav(l.name,camera.entry(z)+go('journal:'+z,'cream story-count',art('book')+Math.min(n,5)+' / 5','成长册'))}
      ${hide}${crops}${fly}
      ${btn(2,l.host,19,54,16,j?'帮朋友':l.guide,'host')}
      ${btn(0,'basket',31,78,13.2,'寻宝','seek')}
      ${btn(1,l.tool,78,58,14,l.game,'plaything')}
      ${go('nest','zone-object nest'+(n>=5?' guardian':''),art(here?'letter':F.friend(z,n),'zone-prop')+`<span>${here?'故事信':n?l.nick:'暖暖蛋'}${j?' · '+F.maskCount(j.mask)+'/3':''}</span>`,here?'故事信':n?l.nick+'的成长':'孵化暖暖蛋',style(50,47,'--s:11.5'))}
      ${actor(...(preserve?where:[51,77]))}
      <div class="outing-dock">${tile('isle:room','house','小屋')}
        ${go(next,'prompt-next',art(pet().img)+`<span><small>${clue}</small>${subtitle}</span>${icon('play')}`,subtitle)}
        ${tile('isle:games','chest','随心玩')}</div>
      <div class="zone-caption" aria-live="polite"></div>`)
    ground();save()
    prime(j?[...j.hunt.map(id=>words[id].img),['bush','flora5','flora8'][z],
      ['pot','currents','star'][z],A.locations[words[j.ids[2]].group]]:[F.friend(z,0),l.host,...F.offered(n).map(v=>'flora'+(v+3*z))])
    if(!j&&!n&&!preserve)media.speak('call7')
  }
  function speech(line){
    const el=$('.zone-caption')
    if(!el)return toast(line)
    el.textContent=line;el.classList.add('show')
    const id=el.dataset.n=String((+el.dataset.n||0)+1)
    later(()=>{if(id===el.dataset.n)el.classList.remove('show')},2400)
  }
  function discover(i){
    const el=$('[data-do="isle:discover:'+i+'"]')
    if(!el||busy)return
    const k=z*3+i,[en,zh]=F.hidden[k]
    const fresh=F.noteDiscovery(p,z,i)
    el.classList.add('visited')
    burst(el,11);media.speak('spot'+k);media.fx('star')
    speech(en+'　'+zh+(fresh?'　★ +1':''))
    const [x,y]=secrets[z][i];walk(clamp(x,10,90),clamp(y+5,z===1?46:40,81))
    if(fresh){save();$('.story-count')?.classList.add('shine')}
  }
  function crop(i){
    let el=$('[data-do="isle:crop:'+i+'"]')
    if(!el||busy)return
    const [x,y]=gardens[i]
    walk(clamp(x+(x<50?9:-9),12,88),y+3,()=>{
      t().plants[i]=(t().plants[i]+1)%3;save()
      const k=z*3+t().plants[i]
      el.innerHTML=art('flora'+k);el.setAttribute('aria-label',garden[k])
      burst(el,9);media.fx('star');media.speak('wish'+k);speech(F.phrases['wish'+k]+'　'+garden[k])
    })
  }
  function offer(){
    const l=lands[z],n=t().count,c=stories[F.index(z,n)],loop=n>=5
    const title=loop?'新来信 · '+(n-4):'第 '+(n+1)+' 话　'+c.title
    const line=loop?'新的一天，篮子里又多了几样东西。来找宝贝、玩游戏，再帮朋友一个忙！':c.line
    const voiceId=loop?'call3':'tale'+c.i
    pop(title,`<div class="scroll">
      <div class="resident">${art(l.host)}<div><b>${l.guide}</b><h3 lang="en">${loop?'Let’s play!':c.en}${voice(voiceId)}</h3><p>${line}</p></div></div>
      <h3 class="choose-note">想给${l.name}添什么？</h3>
      <div class="garden-choice">${F.offered(n).map(v=>go('choose:'+v,'plant-option',art('flora'+(v+z*3))+`<span>${garden[v+z*3]}${icon('play')}</span>`)).join('')}</div>
      </div>`,'options new-letter')
    media.speak(voiceId)
  }
  function choose(v){
    if(!job())F.begin(p,z,v)
    save();land(z)
    const line='wish'+(z*3+v)
    media.speak(line);speech(F.phrases[line]+'　先做哪件事呢？')
  }
  function part(i){
    const j=job(),r=t()
    if(busy||!world.classList.contains('zone'))return
    if(j&&(j.mask&(1<<i))){
      speech('已经帮过忙啦！点带叹号的地方。');return
    }
    const xy=[[39,79],[68,62],[29,56]][i]
    walk(...xy,()=>{
      if(!j){if(i===1)return freeGame(z);return offer()}
      if(i===0)hunt()
      if(i===1)playground.play(z,j,()=>finish(1),false)
      if(i===2)role()
    })
  }
  function hunt(){
    const j=job(),target=words[j.ids[0]],request='seek'+target.id
    const points=[[16,54],[34,71],[51,48],[69,72],[84,51]]
    const under=['bush','flora5','flora8'][z]
    const items=j.hunt.map((id,i)=>{
      const w=words[id],open=j.opened.includes(id)
      return go('find:'+id,'hide-object '+(open?'uncovered':''),art(w.img,'treasure-toy')+art(under,'cover')+`<strong>${w.en}</strong>`,
        '找找'+w.zh,style(...points[i],'--turn:'+(i%2?9:-8)+'deg'))
    }).join('')
    stage('expedition hunting zone-'+z,`${landStyle(z)}<div class="walk-field"></div>${glitter()}
      ${nav('寻宝',go('reveal','cream',art('wand')+'提示'),'isle:back')}
      <div class="hear-find"><div class="spoken-owner">${art(lands[z].host)}</div><div><small>${lands[z].guide}说</small><b lang="en">${F.phrases[request].replace(target.en,'<em>'+target.en+'</em>')}</b></div>${voice(request)}</div>
      ${items}${actor(50,84)}
      <div class="isle-tip" role="status">点一点露出来的小宝贝，或点空地带我走走</div>`)
    ground()
    media.speak(request)
  }
  function seekHelp(){
    if(!world.classList.contains('hunting')||!job())return
    const id=job().ids[0]
    $('[data-do="isle:find:'+id+'"]').classList.add('found-it')
    $('.isle-tip').textContent=words[id].en+' · '+words[id].zh+'　看看发光的地方'
    media.speak(id)
  }
  function find(id){
    if(!world.classList.contains('hunting')||busy||!job())return
    const el=$('[data-do="isle:find:'+id+'"]'),r=el.getBoundingClientRect(),w=words[id]
    const cx=(r.x+r.width/2)/world.clientWidth*100
    walk(cx+(cx<50?10:-10),Math.min(84,r.bottom/world.clientHeight*100+6),()=>{
      const j=job(),want=j.ids[0]
      el.classList.add('uncovered')
      media.speak(id)
      if(id!==want){
        if(!j.opened.includes(id)){j.opened.push(id);save()}
        $('.isle-tip').textContent='这是'+w.zh+'。再找找 '+words[want].en+' 吧！'
        if(j.opened.length>=2)later(seekHelp,950)
        return
      }
      busy=true;el.classList.add('found-it')
      $('.isle-tip').textContent=w.en+' · '+w.zh+'，找到啦！'
      burst(el,15)
      later(()=>finish(0),1250)
    })
  }
  function role(){
    const j=job(),w=words[j.ids[2]]
    j.role??={visit:A.encounter(w)}
    if(j.role.visit.done){finish(2);return}
    const content=guide.render(w,j.role)
    stage('encounter play trip area-'+A.locations[w.group],
      `<div class="play-top">${back('isle:back','回岛上')}${stamp('帮朋友')}${soundButton()}</div>${content}`)
    roleTurn=j.role
    $('.to-spell').remove()
    save();guide.say(A.scripts[w.id])
  }
  function finish(part){
    if(!F.settle(p,z,part))return
    save()
    if(g().prize)return reward()
    land(z)
    const el=$('.nest')
    burst(el,11,true);media.fx('star')
    speech((t().count?lands[z].nick:'蛋宝宝')+'收到了爱心！还差 '+(3-F.maskCount(job().mask))+' 个')
  }

  function crack(a){
    let n=a.warm||0
    stage('expedition nursery zone-'+z,`${landStyle(z)}${glitter(22)}
      <h2>嘘，蛋里有声音！</h2>
      ${go('warm','warm-egg',art(F.friend(z,0))+`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M18 42L36 33L44 45L56 37L64 52L82 44"/></svg>`,'摸一摸蛋')}
      <div class="warmth">${range(3).map(()=>icon('heart')).join('')}</div>
      <div class="isle-tip">摸一摸蛋，把三颗心都点亮吧！</div>`)
    media.speak('hatch')
    const el=$('.warm-egg')
    let finger=null,last=null
    function render(){
      Array.from($('.warmth').children).forEach((el,i)=>el.classList.toggle('filled',i<n))
      $('.warm-egg path').style.strokeDashoffset=String(100-n*34)
    }
    function love(){
      if(n>=3)return
      a.warm=++n;save();render()
      if(!reduced())el.animate([{transform:'rotate(-6deg)'},{transform:'rotate(8deg)'},{transform:'rotate(0deg)'}],{duration:340})
      burst(el,5,true);media.chime(n*2)
      if(n===3){el.classList.add('opened');later(reward,530)}
    }
    render()
    el.onpointerdown=e=>{
      if(finger!==null||e.button)return
      finger=e.pointerId;el.setPointerCapture(finger);last=[e.clientX,e.clientY]
      love()
    }
    el.onpointermove=e=>{
      if(e.pointerId===finger&&Math.hypot(e.clientX-last[0],e.clientY-last[1])>el.clientWidth*.29){
        love();last=[e.clientX,e.clientY]
      }
    }
    el.onpointercancel=el.onpointerup=e=>{if(e.pointerId===finger)finger=null}
    el.onclick=e=>{if(!e.detail)love()}
  }
  function reward(){
    dismiss()
    const a=g().prize
    if(!a)return home()
    z=a.z
    if(a.n===1&&!(a.warm>=3))return crack(a)
    const n=a.n,l=lands[z],c=stories[a.i],gift=objects[c.gift]
    const title=n===1?l.nick+'破壳啦！':n===3?l.nick+'会飞啦！':n===5?l.nick+'成为守护星！':a.first?'故事完成啦！':'信送到啦！'
    const last=a.first&&F.count(g())===15
    const newPal=a.unlocked!=null?partners[a.unlocked]:null
    const milestone=n===1?'相机解锁啦！回岛上点「拍照」，带朋友的照片回家。':n===3?'学会飞行啦！去接星星，还有新的拍照任务。':n===5?'解锁彩虹飞行和气球合影！附近的星星会被吸过来。':''
    const spotlight=last?lands.map(v=>art(F.friend(v.z,5),'parade')).join('')+art('princess','parade'):art(l.host,'side-resident')+art(F.friend(z,n),'newborn')+art(pet().img,'side-resident')
    stage('expedition story-end zone-'+z,`${landStyle(z)}${glitter(26)}
      <section class="endcap">
        <header><small>${last?'三座岛的守护星都到齐啦！':a.first?l.name+' · '+c.title:l.name+' · 新来信'}</small>
          <h2>${title}</h2></header>
        <div class="hatching">${spotlight}
          ${n>=5&&!last?art('crown','sky-crown'):''}</div>
        <p>${a.first?c.ending:'谢谢你又来帮忙！我还会写信给你。'}</p>
        <div class="drops">${a.first?art(gift.img)+gift.name:''}${art('flora'+(3*z+a.choice))}${garden[3*z+a.choice]}${art('star')} +4 ${art('potion')} +1</div>
        <small>${newPal?newPal.name+'加入了萌宠屋！ ':''}${last?'星铃公主来庆祝啦。去小屋开一场音乐会吧！':milestone||'给朋友回信，可以试试独立写两个词。'}</small>
        <footer>${go('collect:next','secondary','回岛上')}${go('collect:room','secondary',a.first?'去摆礼物':'回小屋')}${go('collect:mail','primary',art('letter')+'写回信')}</footer>
      </section>`)
    burst($('.hatching'),22);media.fx('finish')
    media.speak(last?'parade':n===3?'call5':n===1?'chirp':'call1')
  }
  function collect(dest){
    const a=g().prize
    if(!a)return
    if(dest==='mail'&&p.active){
      pop('还有练习没做完',`<p class="center">先完成《${safe(p.active.title)}》，再回来写信吧。<br>礼物已经收到小屋啦。</p>
        <footer>${act('close','secondary','等一会儿')}${act('resume','primary','继续练习')}</footer>`,'small');return
    }
    g().prize=null;save()
    if(dest==='mail')startRound({ids:F.mail(p,a),title:lands[a.z].name+'回信',mail:a.z})
    else if(dest==='room')room.open(a.first?stories[a.i].gift:null)
    else land(z)
  }
  function receipt(a){
    z=a.mail
    const l=lands[z]
    stage('expedition story-end zone-'+z,`${landStyle(z)}${glitter()}
      <div class="endcap receipt"><div class="delivery">${art(l.host)}${art('letter')}</div><h2>${l.guide}收到信啦！</h2>
      <p>独立写对 ${a.correct} / ${a.total}　★ +${a.earned}</p>
      <div class="sent-words">${a.results.filter(r=>r.type==='main').map(r=>act('voice:'+r.id,'choice',icon('sound')+words[r.id].en+(r.kind==='ok'?' ✓':' · 再练'))).join('')}</div>
      <small>${a.misses.length?'需要再练的词，以后还会来做客。':'两颗词语星都点亮啦！'}</small>
      <footer>${act('home','secondary','回地图')}${go('room','secondary','去小屋')}${go('land:'+z,'primary','再去岛上')}</footer></div>`)
    burst($('.delivery'),16);media.speak('call1')
  }
  function games(){
    const items=[...lands.map(l=>['free:'+l.z,l.tool,l.game]),
      ['music','decor3','音乐会'],['draw','charm7','画画'],['pairs','chest','翻翻乐']]
    pop('随心玩',`<div class="scroll"><div class="toy-list">
      ${items.map(([key,img,title])=>go(key,'toy',toyArt(img)+title)).join('')}
      </div><p class="fine">可以随时回来。岛上的故事会留在原地等你。</p></div>`,'options')
  }
  function freeGame(k){
    dismiss()
    const ids=range(45).filter(id=>!words[id].sentence)
    const id=E.pick(p,ids,1)[0]
    const j={ids:[0,id,0],step:0,choice:Math.floor(Math.random()*3)}
    playground.play(k,j,()=>{
      g().solo++;save()
      stage('expedition story-end zone-'+k,`${landStyle(k)}${glitter()}
        <div class="endcap solo-done">${art(pet().img)}
          <h2>${words[id].en} · ${words[id].zh}</h2>
          <p>${A.scripts[id].hint}</p>
          <footer>${go('back','secondary','回岛上')}${go('free:'+k,'primary','再玩一次')}</footer></div>`)
      burst($('.solo-done>img'),13)
    },true)
  }
  function action(name,v){
    const i=Number(v)
    if(!['speak','find','discover','crop','boat','tone','part','key','letter','drawer'].includes(name))media.fx('tap')
    switch(name){
      case 'go':return g().prize?reward():land(g().last)
      case 'land':return land(i)
      case 'back':return land(z)
      case 'boat':return boat()
      case 'castle':return castle()
      case 'choose':return choose(i)
      case 'speak':return media.speak(/^\d+$/.test(v)?i:v,undefined,true)
      case 'part':return part(i)
      case 'completeRole':if(roleTurn?.visit.done)finish(2);return
      case 'find':return find(i)
      case 'reveal':return seekHelp()
      case 'nest':
        if(!job()&&!t().count)return offer()
        if(g().buddy===z){
          if(!job())return offer()
          const s=stories[job().i]
          if(t().count>=5){speech('随便选一件喜欢的小事吧！');return}
          pop(s.title,`<div class="resident">${art(lands[z].host)}<div><h3>${s.en}${voice('tale'+s.i)}</h3><p>${s.line}</p></div></div><footer>${act('close','primary','我知道啦')}</footer>`,'options')
          media.speak('tale'+s.i);return
        }
        return journal(z)
      case 'fly':return flight.launch(z)
      case 'warm':return
      case 'journal':return journal(v==null?g().last:i)
      case 'past':return past(i)
      case 'hintSpot':{
        const [x,y]=secrets[menu][i]
        toast('在'+lands[menu].name+(x<33?'左':x>66?'右':'中')+(y>60?'下方':'上方')+'，找找闪光的地方！');return
      }
      case 'buddy':
        g().buddy=g().buddy===i?-1:i;save()
        if($('.walk-field')&&world.classList.contains('zone'))land(z)
        else if(world.classList.contains('loft'))room.open()
        else dismiss()
        toast(g().buddy===i?lands[i].nick+'会跟你一起旅行！':'让'+lands[i].nick+'休息一下')
        return
      case 'discover':return discover(i)
      case 'crop':return crop(i)
      case 'collect':return collect(v)
      case 'camera':case 'photos':case 'wallPhotos':case 'portrait':case 'photoHelp':
      case 'shoot':case 'photoLock':case 'frame':return camera.action(name,i)
      case 'games':return games()
      case 'free':return freeGame(i)
      case 'pairs':dismiss();return host.moon()
      case 'room':return room.open()
      case 'music':case 'draw':{
        const dest=world.classList.contains('zone')?'isle:back':'isle:room'
        dismiss();return room.action(name,v,dest)
      }
      default:
        if(world.classList.contains('playground'))return playground.action(name,v)
        return room.action(name,v)
    }
  }
  return {map,action,leave,receipt,role:()=>roleTurn}
}
