/* A real-time flight opens when a companion learns to fly. Stars wait at
   the left edge. Each crossing is a chance for a best, never a lost life. */
const IslandFlight=ui=>{
  const {p,world,asset,art,icon,go,nav,voice,stage,glitter,burst,save,reduced,release,later}=ui
  const {lands,friend,phrases,clamp}=IslandFables
  const {range,words}=IslandWords
  const $=s=>world.querySelector(s)
  const colors=[38,36,0,1,35,39,37],paint=['#ff74b8','#ffe131','#40d873','#258cff','#ff3737','#9651e2','#fff']
  const dark=['#c42b7e','#f18500','#008f4c','#0358d8','#c21538','#5b259f','#c6c2dc']
  const skies=['skyday','skyeve','skynight']
  const drawStar=i=>`<svg viewBox="0 0 108 108" aria-hidden="true">
    <path d="M54 94L26 102Q15 105 17 92L20 66L4 48Q-2 39 11 36L35 31L46 10Q54 -3 62 10L73 31L97 36Q110 39 104 48L88 66L91 92Q93 105 82 102Z"
      fill="${dark[i]}" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>
    <path d="M54 84L25 94L29 62L12 43L39 37L54 12L69 37L96 43L79 62L83 94Z"
      fill="${paint[i]}" stroke="${paint[i]}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M18 47L40 42L55 16L44 51Q39 63 18 47Z" fill="white" opacity=".44"/>
    <ellipse cx="41" cy="58" rx="3.5" ry="5" fill="#57274a"/><ellipse cx="67" cy="58" rx="3.5" ry="5" fill="#57274a"/>
    <path d="M48 66Q54 74 60 66" fill="none" stroke="#57274a" stroke-width="3.3" stroke-linecap="round"/></svg>`
  const newColor=(except=-1)=>IslandEngine.shuffle(range(colors.length).filter(k=>k!==except))[0]
  const scenery=z=>`<div class="biome" style="background-image:url('${asset(skies[z])}')"></div>${glitter(18)}`
  function launch(z){
    const t=p.isles.trails[z]
    if(t.count<3)return
    t.flight??={points:0,clean:0,target:newColor(),waited:false}
    const f=t.flight,guide=lands[z],magnet=t.count>=5,still=reduced()
    save()
    stage('expedition flying'+(magnet?' magnet':''),`${scenery(z)}
      ${nav(guide.nick+'出发',`<span class="cream points">${art('star')}<b>${f.points} / 8</b></span>`,'isle:back')}
      <div class="wind">${range(8).map(i=>`<i style="top:${15+(i*33)%70}%;animation-delay:-${i*1.8}s;animation-duration:${3+i/2}s"></i>`).join('')}</div>
      <div class="flight-call"></div>
      <div class="sky-drag">
        <canvas aria-hidden="true"></canvas>
        <div class="flier"><span class="wings" style="background-image:url('${asset('wings'+z)}')"></span></div>
        <div class="passage"></div>
      </div><div class="isle-tip" role="status">上下滑动，带${guide.nick}去接星星。也能直接点星星！</div>`)
    const hero=$('.flier'),line=$('.passage'),sky=$('.sky-drag'),tip=$('.isle-tip')
    const canvas=$('.sky-drag canvas'),ctx=canvas.getContext('2d')
    const lanes=[26,50,74]
    let height=0,width=0,trail=[],raf,at=0,time=0,x=86,y=50,aim=50,speed=0,targetY,contact=false,locked=false,drag=null
    const measure=()=>{
      width=canvas.width=world.clientWidth
      height=canvas.height=world.clientHeight
      trail=[]
    }
    measure()
    function wave(){
      const aimRows=IslandEngine.shuffle(lanes.filter(v=>Math.abs(v-y)>14))
      targetY=aimRows[0]
      const row=IslandEngine.shuffle(range(7).filter(i=>i!==f.target)).slice(0,2)
      row.splice(lanes.indexOf(targetY),0,f.target)
      $('.flight-call').innerHTML=`<b lang="en">${phrases['fly'+f.target]}</b>${voice('fly'+f.target)}`
      line.innerHTML=row.map((c,k)=>`<button type="button" data-air="${c}" aria-label="${words[colors[c]].zh}星星" style="top:${lanes[k]}%">${drawStar(c)}</button>`).join('')
      line.classList.remove('swoop')
      x=still?67:88;time=0;locked=false;contact=false
      line.style.left=x+'%'
      if(f.points)tip.textContent=magnet?'守护星的彩虹会吸住附近的星星！':'飞到和星星一样高，试试一口气接到它！'
      media.speak('fly'+f.target)
    }
    function ribbon(){
      if(still)return
      ctx.clearRect(0,0,width,height)
      trail.push(y*height/100)
      if(trail.length>48)trail.shift()
      const ribbons=magnet?['#fd6787','#ffc843','#b8ed84','#87f0ff','#a396ff']:['#fff8af','#fff']
      ctx.lineCap='round';ctx.lineWidth=height*.0087
      ribbons.forEach((color,k)=>{
        ctx.strokeStyle=color
        for(let n=1;n<trail.length;n++){
          const dx=width*.0056,dy=(k-(ribbons.length-1)*.5)*height*.0084
          ctx.globalAlpha=n/trail.length*.8
          ctx.beginPath();ctx.moveTo(width*.215-(trail.length-n)*dx,trail[n-1]+dy)
          ctx.lineTo(width*.215-(trail.length-n-1)*dx,trail[n]+dy);ctx.stroke()
        }
      })
    }
    function score(){
      locked=true
      burst(hero,9);media.chime(f.points)
      line.classList.add('swoop')
      if(!f.waited)f.clean++
      f.waited=false
      f.points++;$('.points b').textContent=f.points+' / 8'
      if(f.points===8){
        const best=f.clean>t.best
        t.races++;t.best=Math.max(f.clean,t.best);t.flight=null
        p.stars+=2;p.snacks++;save()
        finish(z,f.clean,best)
      }else{
        f.target=newColor(f.target);save()
        later(wave,530)
      }
    }
    function frame(now){
      if(!sky.isConnected)return
      const dt=at?Math.min(44,now-at):0
      at=now
      if(!document.hidden&&!locked){
        if(contact)time+=dt
        // Critically damped following in % of the playing field per second.
        const delta=dt/1000
        speed=(speed+(aim-y)*delta*210)*Math.exp(-delta*21)
        y=still?aim:clamp(y+speed*delta,17,82)
        hero.style.top=y+'%';hero.style.rotate=(still?0:clamp(speed*.15,-18,18))+'deg'
        ribbon()
        const seconds=Math.max(1.56,2.64-.07*f.points-.05*Math.min(6,t.races))
        if(!still)x=Math.max(31,88-57*time/(seconds*1000))
        line.style.left=x+'%'
        if(contact&&(still||x<=34)){
          const gap=Math.abs(y-targetY)
          if(gap<(magnet?13.5:10))score()
          else if(!f.waited&&(still||time>seconds*1000+250)){
            f.waited=true;save();media.fx('retry')
          }
          if(f.waited&&!locked){
            tip.textContent='找'+words[colors[f.target]].zh+'的那一颗，再试试！'
            line.querySelector('[data-air="'+f.target+'"]')?.classList.add('wink')
          }
        }
      }
      if(sky.isConnected)raf=requestAnimationFrame(frame)
    }
    function point(e){
      if(locked)return
      aim=clamp(e.clientY/height*100,22,78);contact=true
    }
    sky.onpointerdown=e=>{
      if(e.button||drag!==null||locked)return
      e.preventDefault();drag=e.pointerId;sky.setPointerCapture(drag);point(e)
    }
    sky.onpointermove=e=>{if(e.pointerId===drag)point(e)}
    sky.onpointerup=sky.onpointercancel=e=>{if(e.pointerId===drag)drag=null}
    sky.onclick=e=>{
      const b=e.target.closest('[data-air]')
      if(!b||e.detail||locked)return
      aim=parseFloat(b.style.top);contact=true
    }
    function direction(e){
      if(locked||!['ArrowUp','ArrowDown'].includes(e.key))return
      e.preventDefault();aim=clamp(aim+(e.key==='ArrowUp'?-24:24),26,74);contact=true
    }
    window.addEventListener('resize',measure)
    document.addEventListener('keydown',direction)
    release(()=>{cancelAnimationFrame(raf);window.removeEventListener('resize',measure);document.removeEventListener('keydown',direction)})
    wave();raf=requestAnimationFrame(frame)
  }
  function finish(z,points,best){
    const t=p.isles.trails[z]
    stage('expedition story-end',`${scenery(z)}<section class="endcap flight-end">
      <div class="hatching">${art(friend(z,t.count),'newborn')}${art('princess','newborn')}</div>
      <h2>${best?'新的飞行纪录！':'八颗星星接齐啦！'}</h2>
      <p>一趟接到 ${points} 颗　最好 ${t.best} / 8</p>
      <div class="drops">${art('star')} +2 ${art('potion')} +1</div>
      <footer>${go('back','secondary','回岛上')}${go('fly','primary','再飞一次')}</footer></section>`)
    burst($('.hatching'),25);media.speak('good')
  }
  return {launch}
}
