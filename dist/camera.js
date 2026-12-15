/* Pretend wildlife camera. A keepsake holds a scene number and the horizontal
   position of the animal. All the pictures are composed from local game art. */
const IslandCamera=ui=>{
  const {world,p,go,nav,icon,asset,art,voice,glitter,burst,stage,save,toast,dismiss,release,later,style}=ui
  const F=IslandFables
  const {lands,scenes,shades,photoSeries,clamp}=F
  const $=s=>world.querySelector(s),g=()=>p.isles
  let exit='isle:back',assist=null
  const bg=z=>`<div class="biome" style="background-image:url('${asset(lands[z].bg)}')"></div>`
  function balloon(n){
    if(n<0)return ''
    return `<i class="story-balloon" style="--hue:${shades[n][2]}"><i></i></i>`
  }
  function picture(id){
    const s=scenes[id],pan=g().angles[id]??50
    return `<span class="snap-pic ${s.size}" style="background-image:url('${asset(lands[s.z].bg)}');background-position:${pan}% 61%">
      ${art(s.animal.img,'photographed')}${balloon(s.color)}
      </span>`
  }
  function entry(z){
    if(!g().trails[z].count)return ''
    const {next}=photoSeries(g(),z)
    return go('camera:'+z,'cream camera-trip'+(next?' new-photo':''),icon('camera')+'拍照','拍照探险')
  }
  function wall(){
    const i=g().framed
    if(i<0||!g().photos.includes(i))return ''
    return go('wallPhotos:'+scenes[i].z,'wall-snap',picture(i),'查看小岛相册')
  }
  function book(z){
    dismiss()
    const {all,found,next,open}=photoSeries(g(),z)
    const tabs=lands.map(l=>go('photos:'+l.z,'choice'+(z===l.z?' chosen':''),l.name,l.name+'相册',`aria-pressed="${l.z===z}"`)).join('')
    const pics=all.map(s=>{
      const won=g().photos.includes(s.id),available=F.photoOpen(g(),s.id)
      const action=(won?'portrait:':available?'shoot:':'photoLock:')+s.id
      const iconArt=available?art(s.animal.img):icon('lock')
      const label=won?s.title:available?['找朋友','比大小','看气球'][s.tier]:(2*s.tier+1)+' 个故事后'
      return go(action,'photo-page '+(won?'filled':available?'can-shoot':'sealed'),
        (won?picture(s.id):iconArt)+`<span>${available&&!won?icon('camera'):''}${label}</span>`+(g().framed===s.id?icon('heart','framed-heart'):''),
        won?'看照片，'+s.title:available?'去拍'+s.title:label+'后开放')
    }).join('')
    const info=found.length===12?'这一页收齐了！再拍一次能换个角度。':next?'点相机去找朋友，点照片挂进小屋。':'再完成 '+(open.length/2+1-g().trails[z].count)+' 个故事就有新朋友啦！'
    stage('expedition photos',`${bg(z)}${glitter(12)}
      ${nav('小岛相册　'+g().photos.length+' / 36',go('room','cream',art('house')+'小屋'),exit)}
      <section class="photo-pad">
        <div class="pair">${tabs}</div>
        <div class="photo-pages">${pics}</div>
        <div class="photo-foot"><b>${found.length} / 12</b><span>${info}</span>
        ${next?go('shoot:'+next.id,'tiny',icon('camera')+'继续拍'):go('land:'+z,'tiny','去'+lands[z].name)}</div>
      </section>`)
  }
  function detail(id,fresh=false,caught=false){
    const s=scenes[id]
    if(!s||!g().photos.includes(id))return
    const {next,found}=photoSeries(g(),s.z)
    const title=g().photos.length===36&&fresh?'三座岛的朋友都到齐啦！':found.length===12&&fresh?lands[s.z].name+'拍齐啦！':caught?'拍到啦！':lands[s.z].name+'的回忆'
    const deck=go('photos:'+s.z,'cream',art('book')+'相册')
    stage('expedition photos single-photo',`${bg(s.z)}${glitter(14)}
      ${nav(title,deck,exit)}
      <section class="snap-detail">
        <div class="snap-paper">${picture(id)}<span>${s.title}　·　${lands[s.z].name}</span>
          ${fresh?'<b class="snap-star">'+art('star')+'+1</b>':''}</div>
        <div class="snap-story">
        <small>${lands[s.z].name}　${found.length} / 12</small>
        <div class="snap-line"><b lang="en">${s.line}</b>${voice(s.voice)}</div>
        <p>${g().framed===id?'这张照片挂在小屋的墙上啦！':fresh?'照片收好啦！选一张挂在小屋里吧。':'点「挂进小屋」，随时都能换。'}</p>
        ${next&&caught?go('shoot:'+next.id,'primary',icon('camera')+'再拍一张'):go('photos:'+s.z,'primary','翻翻相册')}
        <div class="pair">${go('frame:'+id,'secondary',g().framed===id?'回小屋':'挂进小屋')}${go(caught?'land:'+s.z:'shoot:'+id,'secondary',caught?'回岛上':'再拍一次')}</div>
        </div>
      </section>`)
    if(caught){burst($('.snap-paper'),14);media.fx('star')}
    if(!caught)media.speak(s.voice)
  }
  function shoot(i){
    const s=scenes[i]
    if(!s||!F.photoOpen(g(),i))return
    dismiss()
    const list=F.cast(i)
    const creatures=list.map((q,k)=>{
      const side=k%2,y=side?77:62
      const size=q.size==='big'?18.3:q.size==='small'?10.7:s.tier===2?14.7:16
      const label=(q.size==='big'?'大的':q.size==='small'?'小的':'')+q.animal.zh+(q.color<0?'':'和'+shades[q.color][1]+'气球')
      return `<button type="button" class="wanderer" data-lens="${k}" aria-label="${label}"
        ${style(16+22.6*k,y,'--span:'+size+';--wait:'+(-Math.random()*5)+'s;--period:'+(4.3+Math.random()*2)+'s')}>
        ${art(q.animal.img)}${balloon(q.color)}</button>`
    }).join('')
    const tools=go('photoHelp','cream',art('wand')+'提示')+go('photos:'+s.z,'cream',art('book')+'相册')
    stage('expedition safari',`${bg(s.z)}${glitter(16)}
      ${nav('精灵相机',tools,exit)}
      <div class="shutter-field">${creatures}<div class="reticle"><i></i><i></i><i></i><i></i></div></div>
      <div class="snap-ask"><b lang="en">${s.line}</b>${voice(s.voice)}</div>
      <div class="isle-tip" role="status">点小动物拍照，也可以拖动镜头，松手拍下它</div>`)
    const field=$('.shutter-field'),finder=$('.reticle'),tip=$('.isle-tip')
    const buttons=[...field.querySelectorAll('[data-lens]')]
    let finger=null,locked=false,misses=0
    media.speak(s.voice)
    assist=()=>{
      if(locked)return
      buttons[list.findIndex(q=>q.match)].classList.add('lens-hint')
      tip.textContent='拍一拍'+s.title+'，看看发光的地方！'
      media.speak(s.voice)
    }
    const name=q=>(q.size==='small'?'小小的':q.size==='big'?'大大的':'')+q.animal.zh
    function choose(k){
      if(locked||k<0)return
      const q=list[k],el=buttons[k],r=el.getBoundingClientRect()
      finder.style.left=r.x+r.width/2+'px';finder.style.top=r.y+r.height/2+'px'
      if(!q.match){
        misses++
        tip.textContent=q.animal!==s.animal?'这是'+name(q)+'，再找找 '+s.animal.en+' 吧！':
          s.size?'这只是'+name(q)+'，试试另一只吧！':'这只是'+shades[q.color][1]+'气球，找找'+shades[s.color][1]+'的吧！'
        media.fx('retry')
        if(misses>=2)later(()=>{if(!locked)assist?.()},820)
        return
      }
      locked=true
      const first=F.photograph(p,i,(r.left+r.width/2)/world.clientWidth*100)
      save();field.classList.add('snapped');finder.classList.add('sharp')
      tip.textContent='咔嚓！　'+s.title
      media.fx('pet');burst(el,8)
      later(()=>detail(i,first,true),740)
    }
    function aim(e){
      const x=e.clientX,y=e.clientY
      finder.style.left=x+'px';finder.style.top=y+'px'
      const contains=el=>{
        if(!el)return false
        const a=el.getBoundingClientRect()
        return x>a.left-6&&x<a.right+6&&y>a.top-6&&y<a.bottom+6
      }
      // A child following the colour clue may touch the balloon itself.
      let hit=buttons.findIndex(el=>contains(el.querySelector('.story-balloon')))
      if(hit===-1)hit=buttons.findIndex(contains)
      finder.classList.toggle('focused',hit>=0)
      return hit
    }
    let startX,startY,initial
    field.onpointerdown=e=>{
      if(locked||finger!==null||e.button!==0)return
      e.preventDefault();finger=e.pointerId;field.setPointerCapture(finger)
      startX=e.clientX;startY=e.clientY
      initial=buttons.indexOf(e.target.closest('button'))
      const hit=aim(e)
      if(hit>=0)initial=hit
    }
    field.onpointermove=e=>{if(finger===e.pointerId)aim(e)}
    field.onpointercancel=()=>{finger=null}
    field.onpointerup=e=>{
      if(finger!==e.pointerId)return
      finger=null
      const hit=aim(e)
      const k=initial>=0&&Math.hypot(e.clientX-startX,e.clientY-startY)<15?initial:hit
      if(k<0){tip.textContent='把镜头对准小动物，松开手就能拍照';return}
      choose(k)
    }
    field.onclick=e=>{if(!e.detail)choose(buttons.indexOf(e.target.closest('button')))}
    release(()=>{assist=null})
  }
  function action(name,i){
    switch(name){
      case 'camera':{
        exit='isle:back'
        const {next}=photoSeries(g(),i)
        return next?shoot(next.id):book(i)
      }
      case 'wallPhotos':exit='isle:room';return book(i)
      case 'photos':return book(i)
      case 'portrait':return detail(i)
      case 'shoot':return shoot(i)
      case 'photoLock':return toast('在'+lands[scenes[i].z].name+'完成 '+(2*scenes[i].tier+1)+' 个故事，就能去拍照啦！')
      case 'photoHelp':return assist?.()
      case 'frame':
        if(!g().photos.includes(i))return
        g().framed=i;save()
        return ui.openRoom()
    }
  }
  return {entry,wall,action}
}
