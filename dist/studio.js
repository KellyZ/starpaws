/* A toy room, musical sandbox and a drawing frame. Only notes and normalized
   touch strokes are saved. No microphone, camera, accounts or external uploads. */
const IslandStudio=ui=>{
  const {p,world,art,act,go,nav,tile,icon,save,toast,stage,dismiss,pet,burst,later,release,glitter,style,reduced}=ui
  const F=IslandFables,{objects,owned,clamp}=F
  const {range}=IslandWords
  const $=s=>world.querySelector(s),state=()=>p.isles
  let selected=-1,editor=null,band=null
  const colors=['#7446bf','#ed386c','#ff9739','#f6ca39','#16ac81','#308ee6','#50314b','#ffffff']
  function open(gift=null){
    dismiss()
    selected=-1
    const a=state(),friend=a.buddy<0?'':art(F.friend(a.buddy,a.trails[a.buddy].count),'loft-friend')
    const desk=act('pets','cream',art(pet().img)+pet().name,'我的萌宠')
    const tools=desk+go('journal','cream',art('book')+'成长册')
    stage('expedition loft',`<div class="biome"></div>${glitter(10)}${nav('我的小屋',tools)}
      <div class="floor"></div>${ui.framedPhoto()}
      ${go('draw','wall-art','<canvas width="260" height="180"></canvas>','画一幅画')}
      <div class="furnishings"></div>
      ${go('pet','house-pet',art(pet().img,'resident-pet')+friend,'摸摸'+pet().name)}
      <div class="home-tip" aria-live="polite"></div>
      <div class="loft-nav">
        ${tile('isle:inventory','decor7','家具')}
        ${tile('isle:juice','potion','果汁 ×'+p.snacks)}
        ${tile('isle:draw','charm7','画画')}
        ${tile('isle:music','decor3','音乐会')}
        ${tile('isle:games','chest','随心玩')}
      </div>
      <div class="kit"></div>`)
    showPicture($('.wall-art canvas'),a.paint)
    renderFurniture()
    makeSpace()
    const floor=$('.floor')
    floor.onclick=e=>{
      const x=e.clientX/world.clientWidth*100,y=e.clientY/world.clientHeight*100
      if(selected>=0){place(selected,x,y);return}
      follow(x,y)
    }
    attachDrag()
    if(gift!=null){
      inventory(gift)
      say('收到'+objects[gift].name+'，点一下地板摆好它！')
    }else say('拖动家具布置小屋，点一点陪我玩')
  }
  // Leave the wall frames reachable even with tall pieces at the rear.
  // Recompute the bounds in this viewport without rewriting the saved layout.
  function floorDepth(id,x,y){
    const w=world.clientWidth,h=world.clientHeight
    if(!w||!h)return y
    const unit=Math.min(w*.01,h*.0134)
    const wide=objects[id].size*unit,high=id===1?17*unit:wide
    for(const frame of world.querySelectorAll('.wall-snap,.wall-art')){
      const r=frame.getBoundingClientRect(),center=x*w/100
      if(center+wide/2>r.left&&center-wide/2<r.right)y=Math.max(y,(r.bottom+high)*100/h)
    }
    return clamp(y,54,80)
  }
  function renderFurniture(){
    $('.furnishings').innerHTML=state().room.map(([id,x,requested])=>{
      const obj=objects[id],y=floorDepth(id,x,requested)
      return `<button type="button" class="room-piece ${selected===id?'picked':''}" data-furniture="${id}"
        aria-label="${obj.name}" style="left:${x}%;top:${y}%;--w:${obj.size};z-index:${id===1?0:Math.round(y)}">${art(obj.img)}</button>`
    }).join('')
  }
  // Keep the rug usable as floor. Give large new toys space even if the child
  // chooses the spot where the pet was sitting.
  function makeSpace(){
    const el=$('.house-pet'),width=world.clientWidth
    if(!el||!width)return
    const current=parseFloat(el.style.left||'50')
    const items=state().room.filter(([id])=>id!==1).map(([id,x])=>{
      const piece=$('[data-furniture="'+id+'"]')
      return [x,(piece.offsetWidth+el.offsetWidth)*50/width]
    })
    const gap=x=>Math.min(0,...items.map(([cx,r])=>Math.abs(x-cx)-r))
    if(gap(current)>=0)return
    const score=x=>gap(x)-Math.abs(x-current)*.035
    let winner=current
    for(let x=11;x<=86;x+=1)if(score(x)>score(winner))winner=x
    el.style.left=winner+'%'
    el.style.top='74%'
    el.classList.remove('sleeping')
  }
  function follow(x,y){
    const el=$('.house-pet')
    if(!el)return
    el.style.left=clamp(x,10,89)+'%';el.style.top=clamp(y,56,80)+'%'
    el.classList.remove('sleeping')
    hop(el)
  }
  function hop(el){
    if(!el||reduced())return
    el.animate([{transform:'none'},{transform:'translateY(-17%) rotate(-6deg)'},{transform:'none'}],{duration:380,easing:'ease-out'})
  }
  function say(message){
    const el=$('.home-tip')
    if(!el)return
    el.textContent=message;el.classList.add('on')
    const id=el.dataset.n=String((+el.dataset.n||0)+1)
    later(()=>{if(el.dataset.n===id)el.classList.remove('on')},3100)
  }
  function use(id,btn,pointer){
    if(world.classList.contains('editing')){
      if(selected>=0&&selected!==id){
        if(pointer)return place(selected,pointer.clientX/world.clientWidth*100,pointer.clientY/world.clientHeight*100)
        const it=state().room.find(([i])=>id===i)
        return place(selected,it[1],it[2])
      }
      inventory(id);return
    }
    if(id===3||id===16)return concert('isle:room')
    const [,x,y]=state().room.find(([i])=>id===i)
    const words=objects[id]
    follow(x+(id===1||id===0||id===15||id===7||id===9?0:x>50?-10:10),y-1)
    media.speak('prop'+id)
    burst(btn,7,id===4||id===6)
    say(words.en+'　'+words.name)
    if(id===0||id===15){
      $('.house-pet').classList.add('sleeping')
      later(()=>{if($('.house-pet.sleeping'))media.speak('call6')},1250)
    }else if(id===14){
      world.classList.toggle('evening')
    }else if(id===5){
      $('.house-pet').classList.toggle('mirrored')
    }else if(id===12||id===17){
      later(()=>burst(btn,15),400)
    }else hop(btn)
  }
  function place(id,x,y){
    F.place(state(),id,x,y)
    save()
    if(world.classList.contains('editing'))inventory()
    renderFurniture()
    makeSpace()
    const b=$('[data-furniture="'+id+'"]')
    media.speak('prop'+id)
    burst(b,5);say(objects[id].en+'　'+objects[id].name)
  }
  function attachDrag(){
    const parent=$('.furnishings')
    let drag
    function cancel(){
      if(drag?.el.isConnected){drag=null;renderFurniture()}
      drag=null
    }
    parent.onpointerdown=e=>{
      const el=e.target.closest('[data-furniture]')
      if(!el||drag||e.button)return
      e.preventDefault()
      const id=+el.dataset.furniture,[,x,y]=state().room.find(it=>it[0]===id)
      drag={id,x,y:floorDepth(id,x,y),el,pointer:e.pointerId,startX:e.clientX,startY:e.clientY}
      el.setPointerCapture(e.pointerId)
    }
    parent.onpointermove=e=>{
      if(!drag||drag.pointer!==e.pointerId)return
      const dx=e.clientX-drag.startX,dy=e.clientY-drag.startY
      if(!drag.moved&&Math.hypot(dx,dy)<8)return
      drag.moved=true
      drag.nx=clamp(drag.x+dx/world.clientWidth*100,10,90)
      drag.ny=floorDepth(drag.id,drag.nx,drag.y+dy/world.clientHeight*100)
      Object.assign(drag.el.style,{left:drag.nx+'%',top:drag.ny+'%',zIndex:120})
    }
    parent.onpointerup=e=>{
      if(!drag||drag.pointer!==e.pointerId)return
      const item=drag;drag=null
      if(item.moved)place(item.id,item.nx,item.ny)
      else use(item.id,item.el,e)
    }
    parent.onpointercancel=cancel
    parent.onclick=e=>{
      if(e.detail)return
      const btn=e.target.closest('[data-furniture]')
      if(btn)use(+btn.dataset.furniture,btn)
    }
    release(()=>{drag=null})
  }
  function inventory(id=-1){
    if(!world.classList.contains('loft'))return
    const bin=$('.kit'),prev=bin.querySelector('.collection')?.scrollLeft||0
    const a=state()
    selected=id
    world.classList.add('editing')
    world.querySelectorAll('.house-pet,.wall-snap,.wall-art').forEach(button=>button.disabled=true)
    const list=[...objects].sort((a,b)=>Number(owned(state(),b.id))-Number(owned(state(),a.id)))
    bin.innerHTML=`<div class="collection">${list.map(o=>{
      const has=owned(a,o.id),placed=a.room.some(i=>i[0]===o.id)
      return go('drawer:'+o.id,'catalog '+(has?'':'grey ')+(id===o.id?'active':''),art(o.img)+
        `<span>${o.name}</span>${!has?icon('lock'):placed?icon('check'):''}`,o.name+(placed?'，已摆放':has?'':'，待解锁'))
    }).join('')}</div><div class="box-actions">
      ${id>=0&&a.room.some(row=>row[0]===id)?go('store','tiny','收起来'):''}
      ${go('doneRoom','primary','摆好啦')}</div>`
    renderFurniture()
    $('.collection').scrollLeft=prev
    $('.catalog.active')?.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  function drawer(id){
    if(!owned(state(),id)){
      say('在'+F.lands[Math.floor((id-3)/5)].name+'完成第 '+((id-3)%5+1)+' 个故事就有啦！');return
    }
    media.speak('prop'+id)
    const choice=selected===id?-1:id
    inventory(choice)
    say(choice<0?'挑一件喜欢的家具吧。':objects[id].name+' · 点地板摆放，也可以拖动')
  }
  function juice(){
    const el=$('.house-pet')
    if(!p.snacks)return say('完成故事或练习，就能得到果汁！')
    p.snacks--;p.care[p.pet]++;save()
    el.classList.remove('sleeping');hop(el);burst(el,11,true)
    $('[data-do="isle:juice"] span').textContent='果汁 ×'+p.snacks
    say('好好喝，谢谢你！　♥ '+p.care[p.pet]);media.speak('call1')
  }
  function concert(dest){
    const a=state()
    const notes=['do','re','mi','fa','sol','la','si','do']
    const members=[pet().img,...a.trails.flatMap((v,k)=>v.count?[F.friend(k,v.count)]:[])]
    const count=members.length
    stage('expedition concert',`<div class="biome"></div>${glitter(24)}
      ${nav('星空音乐会',go('demo','cream',art('star')+'小星星'),dest)}
      <div class="band">${members.map((img,i)=>`<div style="--s:${count<=2?22:16};--d:${-i*.74}s">${art(img)}</div>`).join('')}</div>
      <div class="console">${go('record','secondary','记旋律')}${go('listen','secondary',icon('play')+'我的歌')}<span class="music-note" role="status"></span></div>
      <div class="music-keys">${notes.map((value,n)=>`<button type="button" data-note="${n}" class="music-key" style="--paint:${colors[[1,2,3,4,5,0,1,2][n]]}"><b>${n===7?'1̇':n+1}</b><span>${value}</span></button>`).join('')}</div>`)
    const label=$('.music-note'),record=$('[data-do="isle:record"]'),keys=$('.music-keys')
    const info=()=>{label.textContent=!p.sound?'打开声音，试试琴键':count===1?'孵出精灵，一起演奏！':'弹一弹，让大家跳舞吧！'}
    let recording=false,track=[],start,trackId=0,playing=false
    function note(i,sample=false){
      if(!sample&&playing){trackId++;playing=false;info()}
      if(!p.sound&&!sample){label.textContent='先点右上角，打开声音';return}
      const el=$('[data-note="'+i+'"]')
      media.chime(i)
      el.classList.add('ringing')
      const pal=$('.band').children[i%count]
      hop(pal)
      const stamp=el.dataset.stamp=String((+el.dataset.stamp||0)+1)
      later(()=>{if(el.dataset.stamp===stamp)el.classList.remove('ringing')},210)
      if(!reduced()){
        const b=document.createElement('b')
        b.className='music-dust';b.textContent=i%2?'♫':'♪'
        pal.append(b);later(()=>b.remove(),940)
      }
      if(!sample&&recording){
        start??=performance.now()
        const offset=Math.round(performance.now()-start)
        if(offset<=30000)track.push([i,offset])
        // Save notes as they are played, including before closing the iPad.
        a.song=track;save();label.textContent='记好 '+track.length+' 个音'
        if(track.length>=64||offset>=30000)stopRecord()
      }
    }
    function stopRecord(){
      recording=false;record.textContent='记旋律';record.classList.remove('hot')
      label.textContent=track.length?'存好啦，点「我的歌」听听':'试着弹几个音吧'
    }
    function play(music){
      if(!p.sound){label.textContent='先打开声音哦';return}
      if(recording)stopRecord()
      if(!music.length){label.textContent='点「记旋律」，弹出自己的歌';return}
      let token=++trackId
      label.textContent='正在演奏，碰琴键就能接着弹'
      playing=true
      for(const [key,ms] of music)later(()=>{if(token===trackId)note(key,true)},ms)
      later(()=>{if(token===trackId){playing=false;info()}},music.at(-1)[1]+750)
    }
    const held=new Map()
    function press(e){
      const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-note]')
      if(el&&held.get(e.pointerId)!==el){held.set(e.pointerId,el);note(+el.dataset.note)}
    }
    keys.onpointerdown=e=>{if(!e.button){e.preventDefault();keys.setPointerCapture(e.pointerId);press(e)}}
    keys.onpointermove=e=>{if(keys.hasPointerCapture(e.pointerId))press(e)}
    keys.onpointercancel=keys.onpointerup=e=>held.delete(e.pointerId)
    keys.onclick=e=>{if(!e.detail&&e.target.dataset.note!=null)note(+e.target.dataset.note)}
    const keydown=e=>{if(!e.repeat&&/^[1-8]$/.test(e.key)&&!document.querySelector('dialog[open]'))note(+e.key-1)}
    document.addEventListener('keydown',keydown)
    band={record(){
      trackId++;playing=false
      if(recording)return stopRecord()
      if(!p.sound){label.textContent='先打开声音哦';return}
      recording=true;start=null;track=[]
      record.textContent='存好啦';record.classList.add('hot');label.textContent='弹琴吧，会记下新旋律'
    },listen(){play(a.song)},demo(){
      play([0,0,4,4,5,5,4,-1,3,3,2,2,1,1,0].map((k,i)=>[k,i*430]).filter(q=>q[0]!==-1))
    }}
    info()
    release(()=>{band=null;document.removeEventListener('keydown',keydown)})
  }

  function showPicture(canvas,strokes){
    const ctx=canvas.getContext('2d')
    ctx.save();ctx.setTransform(canvas.width/1300,0,0,canvas.height/900,0,0)
    ctx.fillStyle='#fffaf1';ctx.fillRect(0,0,1300,900)
    if(!strokes?.length&&canvas.width===260){
      ctx.fillStyle='#f5a62f';ctx.font='bold 440px sans-serif';ctx.textAlign='center';ctx.fillText('★',650,596)
    }
    for(const [c,w,line] of strokes||[])drawLine(ctx,c,w,line)
    ctx.restore()
  }
  function drawLine(ctx,c,w,line){
    ctx.strokeStyle=colors[c];ctx.lineWidth=w;ctx.lineCap='round';ctx.lineJoin='round'
    ctx.beginPath();ctx.moveTo(...line[0])
    if(line.length===1)ctx.lineTo(line[0][0]+.25,line[0][1])
    else for(let i=1;i<line.length;i++)ctx.lineTo(...line[i])
    ctx.stroke()
  }
  function draw(dest){
    const a=state(),palette=[39,38,35,36,0,1,2,37]
    let color=1,width=17,pen=null,last=null,old
    a.paint??=[]
    stage('expedition easel',`<div class="biome"></div>${nav('我的画框',act(dest,'primary',icon('check')+'画好啦'),dest)}
      <div class="paints">${colors.map((c,i)=>go('paint:'+i,'swatch'+(i===1?' chosen':''),'',IslandWords.words[palette[i]].zh,`style="--color:${c}"`)).join('')}</div>
      <div class="canvas-box"><canvas width="1300" height="900" aria-label="自由画画，作品会挂到小屋墙上"></canvas></div>
      <div class="art-tools">${art(pet().img)}
      <span class="color-name">pink</span>
      ${go('brush','cream','换粗笔')}${go('revert','cream',icon('undo')+'撤销')}${go('blank','cream','新画纸')}</div>`)
    const canvas=$('.canvas-box canvas'),ctx=canvas.getContext('2d')
    const point=e=>{
      const b=canvas.getBoundingClientRect()
      return [Math.round((e.clientX-b.x)/b.width*1300),Math.round((e.clientY-b.y)/b.height*900)]
    }
    const finish=()=>{if(pen!==null){pen=null;save()}}
    canvas.onpointerdown=e=>{
      if(pen!==null||e.button)return
      if(a.paint.length>=180)return toast('这张画纸装满啦，可以撤销或换新纸')
      e.preventDefault()
      pen=e.pointerId;canvas.setPointerCapture(pen)
      last=point(e)
      a.paint.push([color,width,[last]])
      drawLine(ctx,color,width,[last])
    }
    canvas.onpointermove=e=>{
      if(pen!==e.pointerId)return
      const [ink,size,line]=a.paint.at(-1)
      const samples=e.getCoalescedEvents?.()
      for(const sample of samples?.length?samples:[e]){
        const xy=point(sample)
        if(Math.hypot(xy[0]-last[0],xy[1]-last[1])<3)continue
        if(line.length>=720){finish();return}
        drawLine(ctx,ink,size,[last,xy]);line.push(xy);last=xy
      }
    }
    canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{if(pen===e.pointerId)finish()}
    editor={
      paint(i){
        color=i
        const id=palette[i]
        media.speak(id)
        $('.color-name').textContent=IslandWords.words[id].en
        $('.swatch.chosen')?.classList.remove('chosen')
        $('[data-do="isle:paint:'+i+'"]').classList.add('chosen')
      },
      brush(){width=width===17?38:17;$('[data-do="isle:brush"]').textContent=width===17?'换粗笔':'换细笔'},
      revert(){
        finish()
        if(a.paint.length)a.paint.pop()
        else if(old){a.paint=old;old=null}
        save();showPicture(canvas,a.paint)
      },
      blank(){
        if(!a.paint.length)return
        finish()
        ui.pop('换一张新画纸？','<p class="center">新画会替换小屋墙上的画。</p><footer>'+act('close','secondary','保留这幅')+go('blankYes','primary','换新纸')+'</footer>','small')
      },
      blankYes(){
        dismiss();old=a.paint;a.paint=[];save();showPicture(canvas,a.paint)
      }
    }
    showPicture(canvas,a.paint)
    release(()=>{finish();editor=null})
  }
  function action(name,v,destination){
    switch(name){
      case 'inventory':return inventory()
      case 'drawer':return drawer(Number(v))
      case 'store':
        state().room=state().room.filter(row=>row[0]!==selected)
        save();return inventory()
      case 'doneRoom':
        selected=-1
        world.classList.remove('editing')
        world.querySelectorAll('.house-pet,.wall-snap,.wall-art').forEach(button=>button.disabled=false)
        $('.kit').replaceChildren()
        renderFurniture();return
      case 'pet':
        $('.house-pet').classList.remove('sleeping');hop($('.house-pet'))
        burst($('.house-pet'),7,true);say(pet().greet);media.speak('call4');return
      case 'juice':return juice()
      case 'music':return concert(destination)
      case 'draw':return draw(destination)
      case 'demo':case 'record':case 'listen':return band?.[name]()
      case 'paint':case 'brush':case 'revert':case 'blank':case 'blankYes':return editor?.[name](Number(v))
    }
  }
  return {open,action}
}
