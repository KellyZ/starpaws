const media = (() => {
  let context, voice, seq=0, playing=false, musicTimer, melody=0
  const clips=new Map(), queue=[]
  let inSequence=false, guard
  const alphabetNames=['Ay','Bee','See','Dee','Ee','Eff','Gee','Aitch','Eye','Jay','Kay','Ell','Em','En','Oh','Pea','Cue','Are','Ess','Tea','You','Vee','Double you','Ex','Why','Zee']
  const path=id=>window.packedAudio?.[id]||'sounds/'+id+'.mp3'
  const prefs=()=>window.islandPrefs
  function unlock(){
    try{
      if(!context){
        context=new (window.AudioContext||window.webkitAudioContext)()
        const b=context.createBufferSource()
        b.buffer=context.createBuffer(1,1,context.sampleRate)
        b.connect(context.destination); b.start()
      }
      if(context.state!=='running') context.resume().catch(()=>{})
    }catch{}
  }
  function stop(){
    seq++
    queue.length=0;inSequence=false;clearTimeout(guard)
    if(voice) {try{voice.stop?.();voice.pause?.()}catch{} voice=null}
    playing=false
    window.speechSynthesis?.cancel()
    document.querySelectorAll('.speaking').forEach(x=>x.classList.remove('speaking'))
  }
  function load(id){
    if(!context) return Promise.reject()
    if(!clips.has(id)){
      const url=path(id)
      const data=window.packedAudio ? Promise.resolve(Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0)).buffer)
        : fetch(url).then(r=>{if(!r.ok)throw Error('clip');return r.arrayBuffer()})
      const clip=data.then(buffer=>new Promise((ok,no)=>context.decodeAudioData(buffer,ok,no)))
      clips.set(id,clip)
      clip.catch(()=>clips.delete(id))
    }
    return clips.get(id)
  }
  function preload(ids){
    if(context) ids.forEach(id=>load(id).catch(()=>{}))
  }
  // Input is immediate. A second tap waits for the first sound to finish.
  // Explicit replays and navigation are the only actions that cancel the queue.
  function pronounce(id,slow,done){
    const token=seq, letter=/^[a-z]$/.test(id)
    const rate=(slow&&!letter)?.81:1
    playing=true
    document.querySelectorAll('[data-voice="'+id+'"]').forEach(x=>x.classList.add('speaking'))
    let ended=false
    const active=()=>token===seq&&!ended
    function end(){
      if(!active())return
      ended=true
      clearTimeout(guard)
      voice=null;playing=false
      document.querySelectorAll('.speaking').forEach(x=>x.classList.remove('speaking'))
      done?.()
    }
    function backup(){
      if(!active())return
      if(window.speechSynthesis){
        const fallback=letter?alphabetNames[id.charCodeAt(0)-97]:window.IslandFables?.phrases[id]||window.IslandAdventure?.scriptText(id)
        const v=new SpeechSynthesisUtterance(IslandWords.words[id]?.en||fallback||String(id))
        v.lang='en-US';v.rate=rate*.85;v.onend=end;v.onerror=end
        window.speechSynthesis.speak(v)
      }else end()
    }
    // Old Safari versions may withhold an ended event following an audio interruption.
    guard=setTimeout(()=>{
      if(!active())return
      try{voice?.stop?.(); voice?.pause?.()}catch{}
      end()
    },letter?2100:6200)
    load(id).then(buffer=>{
      if(!active())return
      if(context.state!=='running') throw Error()
      const player=context.createBufferSource()
      player.buffer=buffer
      player.playbackRate.value=rate
      player.connect(context.destination)
      voice=player;player.onended=end;player.start()
    }).catch(()=>{
      if(!active())return
      try{
        const player=new Audio(path(id));voice=player
        player.playbackRate=rate;player.onended=end
        player.play().catch(backup)
      }catch{backup()}
    })
  }
  function speak(id,slow=prefs().slow,forced=false,done){
    if(!prefs().sound&&!forced){done?.();return}
    unlock();stop()
    pronounce(id,slow,done)
  }
  function drain(){
    const item=queue.shift()
    if(!item){inSequence=false;return}
    const token=seq
    pronounce(item.id,item.slow,()=>{
      item.done?.()
      if(token===seq)drain()
    })
  }
  function enqueue(id,done){
    if(!prefs().sound){done?.();return}
    unlock()
    if(!inSequence)stop()
    queue.push({id,slow:prefs().slow,done})
    if(!inSequence){inSequence=true;drain()}
  }
  function note(hz,delay=0,volume=.06,length=.35,shape='sine'){
    if(!context||context.state!=='running'||!prefs().sound)return
    const t=context.currentTime+delay
    const o=context.createOscillator(),g=context.createGain()
    o.type=shape;o.frequency.value=hz
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.012)
    g.gain.exponentialRampToValueAtTime(.0001,t+length)
    o.connect(g);g.connect(context.destination);o.start(t);o.stop(t+length+.02)
  }
  function fx(type,n=0){
    if(type==='splash'){note(535,0,.028,.13);note(790,.056,.037,.18);return}
    const tune={tap:[580],key:[402+n*12],pop:[523,587,659,784,880,1046][n%6],
      win:[659,784,988,1318],retry:[494,392],star:[784,987,1175],
      chest:[523,659,784,1046,1318,1568],pet:[880,1175,987],finish:[523,659,784,987,1046]}
    const t=tune[type]||tune.tap
    if(typeof t==='number') {note(t,0,.09);note(t*2,.012,.028);return}
    t.forEach((f,i)=>note(f,i*.092,type==='key'||type==='tap'?.025:.06,t.length===1?.14:.55))
  }
  function chime(i){
    const f=[523.25,587.33,659.26,698.46,783.99,880,987.77,1046.5][i]
    if(!f)return
    note(f,0,.104,1.2);note(f*2,0,.038,.83);note(f*3,.008,.017,.48)
  }
  function music(){
    clearInterval(musicTimer)
    if(!prefs().sound||!prefs().music||document.hidden)return
    const phrase=[76,79,81,0,79,76,72,0,74,76,79,0,74,0,0,0,76,79,84,0,83,81,79,76,74,72,69,0,72,0,0,0]
    const freq=m=>440*2**((m-69)/12)
    musicTimer=setInterval(()=>{
      const m=melody++%phrase.length
      if(playing||document.hidden||document.querySelector('.concert'))return
      if(phrase[m])note(freq(phrase[m]),0,.018,1.05)
      if(m%4===0)note(freq([48,45,41,43,48,45,41,43][m/4]),0,.017,1.7)
    },390)
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop(); music()})
  document.addEventListener('pointerdown',unlock,{passive:true})
  document.addEventListener('keydown',unlock)
  return {unlock,stop,speak,enqueue,queued:()=>inSequence,fx,music,preload,chime}
})()
