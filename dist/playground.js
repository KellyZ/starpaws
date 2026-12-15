/* Real-time toy controls. Letter selection is guided practice, never a test.
   Tap equivalents and an unhurried last row work without a steady drag. */
const IslandPlayground=ui=>{
  const {world,p,art,act,go,icon,voice,nav,asset,pet,burst,save,later,landStyle,glitter,stage,reduced,release,style}=ui
  const {lands,collect,clamp}=IslandFables
  const {shuffle,letterBank}=IslandEngine
  const {words,range}=IslandWords
  const $=s=>world.querySelector(s)
  const tips=['把水珠拖到花盆，点一点也可以','手指左右滑，开船去接字母','用手指连星星，一颗颗点也可以']
  let scene=null
  function play(k,j,finish,solo){
    const w=words[j.ids[1]],letters=[...w.en],q=IslandAdventure.scripts[w.id]
    const item=art(w.img,'toy-target')
    const label=`<div class="sky-model">
      ${item}<div><div class="sky-word" lang="en"></div><span>${w.zh}</span></div>${voice(w.id)}</div>`
    const top=nav(lands[k].game,go('help','cream',art('wand')+'帮帮我'),'isle:back')
    const instruction=`<div class="isle-tip" role="status">${tips[k]}</div>`
    stage('expedition playground toy-'+k,`${k===1?'<div class="biome currents"></div>':landStyle(k)}
      ${k===2?'<div class="midnight"></div>':''}${glitter(22)}
      ${top}${label}<div class="game-surface"></div>${instruction}`)
    const area=$('.game-surface'),tip=$('.isle-tip')
    let locked=false,done=false,bad=0,ended=false
    // Familiar words get a recall turn. Help immediately restores the model.
    const remembered=p.records[w.id]?.row>=2
    let covered=false
    let stops=[]
    const render=()=>{
      $('.sky-word').innerHTML=letters.map((c,i)=>`<b class="${i<j.step?'got':covered?'concealed':i===j.step?'needs':''}">${covered&&i>=j.step?'·':c}</b>`).join('')
    }
    render()
    const next=()=>letters[j.step]
    const hint=()=>{
      if(locked||done)return
      covered=false;render()
      tip.textContent='现在找 '+next()+'　'+(k===1?'把小船划到它下面':k===0?'给花朵喝水':'点亮星星')
      for(const el of area.querySelectorAll('[data-char]'))el.classList.toggle('lit-up',!el.disabled&&el.dataset.char===next())
    }
    const end=()=>{
      if(ended||!area.isConnected)return
      ended=true;finish()
    }
    function win(){
      done=true;locked=true;world.classList.add('toy-won')
      $('.sky-word').classList.add('finished')
      tip.textContent=q.hint
      area.querySelectorAll('.lit-up').forEach(e=>e.classList.remove('lit-up'))
      burst($('.sky-model'),12)
      area.insertAdjacentHTML('beforeend',go('take','primary next-toy',solo?'太棒了！':'送出爱心 '+icon('heart')))
      const delay=k===2?2700:2250
      let voiced=false,shown=false
      const advance=()=>{if(voiced&&shown&&area.isConnected)end()}
      media.enqueue(w.id,()=>{voiced=true;media.fx('star');advance()})
      later(()=>{shown=true;advance()},delay)
      later(end,p.keyVoice?6800:4400)
    }
    function take(c,el,onSuccess,delay=180){
      if(locked||done||el.disabled||!area.isConnected)return false
      const result=collect(j,c)
      if(result==='done')return false
      if(result==='miss'){
        bad++;el.classList.add('wrong-way');media.fx('retry')
        tip.textContent='试试 '+next()+'，不着急！'
        later(()=>el.classList.remove('wrong-way'),380)
        if(covered||bad>=2)hint()
        return false
      }
      bad=0
      area.querySelectorAll('.lit-up').forEach(e=>e.classList.remove('lit-up'))
      if(!solo)save()
      if(p.keyVoice)media.enqueue(c)
      else media.fx('pop',j.step-1)
      render();burst(el,5)
      tip.textContent=tips[k]
      onSuccess?.(result)
      if(result==='win'){win();return true}
      if(delay){locked=true;later(()=>{locked=false},delay)}
      return true
    }
    const ctl={area,w,j,letters,next,take,hint,tip,active:()=>!done&&!locked&&area.isConnected,stop:fn=>stops.push(fn)}
    scene={hint,end:()=>{if(done)end()}}
    release(()=>{stops.forEach(fn=>fn());scene=null;ended=true})
    media.preload([w.id,...p.keyVoice?new Set(letters):[]])
    media.speak(w.id)
    ;[garden,sail,stars][k](ctl)
    if(j.step>=letters.length)win()
    else if(remembered)later(()=>{
      if(bad||done||!active()||area.querySelector('.lit-up'))return
      covered=true;render();tip.textContent='这个词你会写，试着记一记！点「帮帮我」就能看到'
    },2600)
  }
  function action(name){
    if(name==='help')scene?.hint()
    if(name==='take')scene?.end()
  }
  const token=(cls,c,i,xy,body=c)=>`<button type="button" class="${cls}" data-char="${c}" data-ix="${i}" aria-label="${c}" ${xy}>${body}</button>`
  function garden({area,w,j,letters,next,take,tip,active,stop}){
    const extra=shuffle([...letterBank(w)].filter(c=>!letters.includes(c))).slice(0,2)
    const list=shuffle([...letters.slice(j.step),...extra])
    const row=list.length>5
    const topCount=row?Math.ceil(list.length/2):list.length
    const dew=list.map((c,i)=>{
      const first=i<topCount,col=first?i:i-topCount,count=first?topCount:list.length-topCount
      const x=50+(col-(count-1)/2)*(row?20:17)
      const y=row?(first?13:39):20+(col%2)*12
      return token('dew',c,i,style(x,y,'--d:'+(-i*.49)+'s'),`<b>${c}</b>`)
    }).join('')
    area.innerHTML=`<div class="garden-helper">${art(pet().img)}${art('can')}</div>
      <div class="planter">${art('flora'+j.choice,'sprout')}${art('pot','pot-body')}<i></i></div>${dew}`
    const pot=$('.planter')
    const bloom=()=>pot.style.setProperty('--growth',(.13+.87*j.step/letters.length).toFixed(2))
    bloom()
    let drag
    function pick(btn){
      if(!btn||btn.disabled||!active())return
      const c=btn.dataset.char
      const ok=take(c,btn,()=>{
        btn.disabled=true
        const a=btn.getBoundingClientRect(),b=pot.getBoundingClientRect()
        const dx=b.x+b.width/2-a.x-a.width/2,dy=b.y+b.height*.42-a.y-a.height/2
        if(btn.animate&&!reduced())btn.animate([
          {transform:'none',opacity:1},
          {transform:`translate(${dx*.46}px,${dy*.15}px) scale(.83)`,opacity:1,offset:.48},
          {transform:`translate(${dx}px,${dy}px) scale(.25)`,opacity:0}
        ],{duration:430,fill:'forwards',easing:'ease-in'})
        else btn.style.visibility='hidden'
        later(()=>{
          bloom();burst(pot,7)
          pot.classList.remove('splash');void pot.offsetWidth;pot.classList.add('splash')
          if(j.step===letters.length)area.classList.add('flowered')
        },reduced()?0:375)
      },120)
      if(!ok)btn.style.transform=''
    }
    const clear=()=>{
      if(!drag)return
      drag.btn.classList.remove('held');drag.btn.style.transform=''
      pot.classList.remove('ready');drag=null
    }
    area.onpointerdown=e=>{
      const btn=e.target.closest('.dew')
      if(!btn||e.button||drag||!active()||btn.disabled)return
      e.preventDefault()
      drag={btn,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
      btn.setPointerCapture(e.pointerId)
      btn.classList.add('held')
    }
    const hit=e=>{
      const b=pot.getBoundingClientRect(),pad=b.width*.22
      return e.clientX>b.left-pad&&e.clientX<b.right+pad&&e.clientY>b.top-pad&&e.clientY<b.bottom+pad
    }
    area.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return
      const x=e.clientX-drag.x,y=e.clientY-drag.y
      if(Math.hypot(x,y)>12)drag.moved=true
      if(drag.moved){
        drag.btn.style.transform=`translate(${x}px,${y}px) scale(1.08)`
        pot.classList.toggle('ready',hit(e))
      }
    }
    area.onpointerup=e=>{
      if(!drag||drag.id!==e.pointerId)return
      const {moved,btn}=drag
      if(!moved||hit(e))pick(btn)
      else tip.textContent='把水珠放进花盆，点水珠也可以哦'
      clear()
    }
    area.onpointercancel=clear
    area.onclick=e=>{if(!e.detail)pick(e.target.closest('.dew'))}
    stop(clear)
    if(j.step===letters.length)area.classList.add('flowered')
  }

  function sail({area,w,j,letters,next,take,tip,active,stop}){
    area.innerHTML=`<div class="ripples">${range(14).map(i=>`<i style="left:${6+i*6.8}%;animation-delay:${-i*.71}s"></i>`).join('')}</div>
      <div class="wave"></div><div class="raft"><div class="wake"></div>${art(pet().img,'sailor')}${art('skiff','skiff')}</div>`
    const boat=$('.raft'),wave=$('.wave'),lanes=[20,50,80]
    let frame,then=0,time=0,x=50,goal=50,target=-1,steered=false,rolling=false,tried=-1
    const still=reduced()
    const place=()=>{
      boat.style.left=x+'%'
      boat.style.setProperty('--lean',clamp((goal-x)*.65,-12,12)+'deg')
    }
    const spawn=()=>{
      if(!next())return
      const decoys=shuffle([...letterBank(w)].filter(c=>c!==next())).slice(0,2)
      target=shuffle([0,1,2].filter(i=>Math.abs(lanes[i]-x)>12))[0]
      decoys.splice(target,0,next())
      wave.innerHTML=decoys.map((c,i)=>token('floatie',c,i,style(lanes[i],50),`<b>${c}</b>`)).join('')
      tried=-1;steered=false;time=0;rolling=false
      wave.style.top=still?'48%':'9%'
    }
    const steerTo=e=>{
      if(!active()||rolling)return
      const bounds=area.getBoundingClientRect()
      goal=clamp((e.clientX-bounds.left)/bounds.width*100,11,89)
      steered=true
    }
    let finger=null
    area.onpointerdown=e=>{
      if(e.button||finger!==null||e.target.closest('.next-toy'))return
      e.preventDefault()
      finger=e.pointerId;area.setPointerCapture(finger);steerTo(e)
    }
    area.onpointermove=e=>{if(e.pointerId===finger)steerTo(e)}
    area.onpointerup=area.onpointercancel=e=>{if(finger===e.pointerId)finger=null}
    area.onclick=e=>{
      const b=e.target.closest('.floatie')
      if(b&&!e.detail){goal=lanes[+b.dataset.ix];steered=true}
    }
    const keys=e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return
      e.preventDefault();steered=true
      goal=lanes[clamp(Math.round((goal-20)/30)+(e.key==='ArrowLeft'?-1:1),0,2)]
    }
    document.addEventListener('keydown',keys)
    function animate(now){
      if(!area.isConnected)return
      const dt=then?Math.min(56,now-then):0
      then=now
      if(active()&&!document.hidden&&!rolling){
        time+=dt
        x=still?goal:x+(goal-x)*(1-Math.exp(-dt/88));place()
        // Bubbles wait within reach. No missed lives or automatic answers.
        const d=still?1:Math.min(1,time/(steered?1550:2350))
        wave.style.top=still?'48%':(9+d*47+(d===1?1.2*Math.sin(time/270):0))+'%'
        if(d===1&&steered){
          const lane=lanes.findIndex(cx=>Math.abs(x-cx)<12&&Math.abs(goal-cx)<13)
          if(lane>=0&&lane!==tried){
            tried=lane
            const el=wave.children[lane]
            if(el)take(el.dataset.char,el,()=>{
              rolling=true;wave.classList.add('clearing')
              burst(boat,9)
              later(()=>{wave.classList.remove('clearing');wave.replaceChildren();spawn()},420)
            },0)
            if(lane!==target)tip.textContent='靠近 '+next()+' 的下方就能捞到它'
          }
        }
      }
      if(next())frame=requestAnimationFrame(animate)
    }
    place();spawn();frame=requestAnimationFrame(animate)
    stop(()=>{cancelAnimationFrame(frame);document.removeEventListener('keydown',keys)})
  }

  // Consecutive letters live on a hand-plotted constellation. Filling in the
  // smaller stars between letters turns short spellings into whole pictures.
  const drawings=[
    ['爱心',[[50,83],[32,63],[19,41],[22,21],[35,13],[50,29],[65,13],[78,21],[81,41],[68,63]]],
    ['皇冠',[[20,30],[36,51],[50,10],[64,51],[80,30],[73,70],[70,81],[30,81],[27,70]]],
    ['星星',[[50,6],[59,32],[81,36],[65,55],[69,85],[50,68],[31,85],[35,55],[19,36],[41,32]]],
    ['小鱼',[[15,51],[28,29],[44,20],[57,28],[70,44],[84,23],[81,51],[84,78],[70,59],[57,75],[44,81],[27,72]]],
    ['猫咪',[[23,11],[41,26],[59,26],[77,11],[75,42],[80,59],[68,76],[50,83],[32,76],[20,59],[25,42]]]
  ]
  function stars({area,w,j,letters,next,take,tip,active}){
    const [name,points]=drawings[(w.id+j.choice)%drawings.length]
    const indices=letters.map((_,i)=>Math.floor(points.length*i/letters.length))
    const nodes=letters.map((c,i)=>({c,i,pt:points[indices[i]]}))
    const outline=pts=>pts.map(pt=>pt[0]+','+pt[1]).join(' ')
    const closed=[...points,points[0]]
    area.innerHTML=`<svg class="sky-lines" viewBox="0 0 100 100" preserveAspectRatio="none">
      <polyline class="faint-path" points="${outline(closed)}" /><polyline class="traced-path"/>
      <line class="hand-ray" visibility="hidden"/></svg>
      ${points.map(([x,y],i)=>indices.includes(i)?'':`<i class="small-star" ${style(x,y)}></i>`).join('')}
      ${nodes.map(({c,i,pt})=>token('sky-dot',c,i,style(...pt),art('star')+`<b>${c}</b>`)).join('')}
      <div class="twinkle-pet">${art(pet().img)}</div><div class="constellation-name">${name}星座</div>`
    const trace=$('.traced-path'),ray=$('.hand-ray')
    const dots=[...area.querySelectorAll('.sky-dot')]
    let pointer=null,last
    function draw(){
      const end=j.step===letters.length?closed.length:j.step?indices[j.step-1]+1:0
      trace.setAttribute('points',outline(closed.slice(0,end)))
      dots.forEach((el,i)=>{
        el.disabled=i<j.step
        if(i<j.step)el.classList.add('linked')
      })
      if(!j.step||!next()){ray.setAttribute('visibility','hidden');return}
      const [x,y]=nodes[j.step-1].pt
      ray.setAttribute('x1',x);ray.setAttribute('y1',y)
    }
    function choose(btn){
      if(!btn||btn.disabled||!active())return
      // Any unused duplicate is valid. Swap its position in the string so the
      // child sees precisely the star she touched light up.
      const c=btn.dataset.char
      take(c,btn,()=>{
        const at=j.step-1,index=dots.indexOf(btn)
        if(index!==at){
          ;[dots[index],dots[at]]=[dots[at],dots[index]]
          ;[nodes[index],nodes[at]]=[nodes[at],nodes[index]]
          ;[indices[index],indices[at]]=[indices[at],indices[index]]
        }
        draw()
      },0)
    }
    function move(e){
      if(pointer!==e.pointerId||!active())return
      const b=area.getBoundingClientRect()
      const x=100*(e.clientX-b.x)/b.width,y=100*(e.clientY-b.y)/b.height
      const hit=dots.find(el=>{
        if(el.disabled)return false
        const r=el.getBoundingClientRect()
        return Math.hypot(r.x+r.width/2-e.clientX,r.y+r.height/2-e.clientY)<r.width*.56
      })
      if(hit&&last!==hit)choose(hit)
      last=hit
      if(!j.step||!next())return
      ray.setAttribute('x2',x);ray.setAttribute('y2',y)
      ray.setAttribute('visibility','visible')
    }
    area.onpointerdown=e=>{
      if(e.button||!active()||pointer!==null||e.target.closest('.next-toy'))return
      e.preventDefault();pointer=e.pointerId;area.setPointerCapture(pointer);move(e)
    }
    area.onpointermove=e=>{
      const samples=e.getCoalescedEvents?.()
      for(const v of samples?.length?samples:[e])move(v)
    }
    area.onpointerup=area.onpointercancel=e=>{
      if(pointer!==e.pointerId)return
      ray.setAttribute('visibility','hidden');pointer=null;last=null
    }
    area.onclick=e=>{if(!e.detail)choose(e.target.closest('.sky-dot'))}
    draw()
  }
  return {play,action}
}
