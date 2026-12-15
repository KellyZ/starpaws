// The Safari tab and the Home Screen app may have separate storage on iPad.
// Only the service worker controlling THIS window can mark its files ready.
;(()=>{
  if(!/^https?:$/.test(location.protocol))return
  const standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches
  const apple=/iPad|iPhone|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1)
  const adding=apple&&!standalone
  const sw=navigator.serviceWorker
  const channel='island-offline'
  const root=new URL('./',location.href).href
  const script=new URL('sw.js',root).href
  // A manual refresh uses a fresh script URL under the same registration and scope.
  const ourWorker=w=>w&&w.scriptURL.split('?')[0]===script
  const badge=document.createElement('button'),sheet=document.createElement('dialog')
  badge.type='button';badge.id='offline-chip'
  badge.setAttribute('aria-haspopup','dialog')
  const paths={
    add:'M12 15V3m-5 5 5-5 5 5M6.5 10H4v11h16V10h-2.5',
    ready:'M6 17H5a4 4 0 0 1-.6-7.95A7 7 0 0 1 18 8a4.5 4.5 0 0 1 1 8.9h-1M8 16l3 3 5-6',
    loading:'M12 2v12m-5-5 5 5 5-5M4 15v5h16v-5',
    failed:'M4 11a8 8 0 1 1 2.4 6.7M4 5v6h6'
  }
  const icon=type=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[type]+'"/></svg>'
  sheet.id='offline-guide';sheet.className='small'
  sheet.setAttribute('aria-labelledby','offline-title')
  const steps=standalone?
    '<p>从主屏幕打开，等到这里显示「离线就绪」，再断开网络。以后点小猫图标就能玩。</p>':
    '<ol><li>在 iPad 用 Safari 打开游戏，点「共享」'+icon('add')+'。</li><li>选择「添加到主屏幕」。若有「作为网页 App 打开」，请开启，再点「添加」。</li><li><b>保持联网</b>，从主屏幕点小猫图标。等左上角显示「离线就绪」，就能断网玩了。</li></ol>'
  sheet.innerHTML='<header class="sheet-head"><h2 id="offline-title">'+(standalone?'离线游戏':'添加到主屏幕')+'</h2></header>'+
    '<div class="scroll"><div class="offline-summary"><img src="art/icon-180.png" alt=""><div><strong role="status"></strong><p></p></div></div>'+
    '<div class="offline-steps">'+steps+'</div>'+
    '<p class="version-label">星语萌宠岛 · 精灵成长篇<span></span></p>'+
    '<p id="update-note" role="status" hidden></p>'+
    '<p class="fine">进度只存在本机。主屏幕和 Safari 的进度可能不同，请固定从同一个图标进入。</p></div>'+
    '<footer><button class="secondary" type="button" hidden>重新准备</button><button class="primary" type="button" autofocus>知道了</button></footer>'
  document.body.append(badge,sheet)
  const retry=sheet.querySelector('.secondary')
  badge.onclick=()=>{if(!sheet.open)sheet.showModal()}
  sheet.querySelector('.primary').onclick=()=>sheet.close()
  sheet.addEventListener('click',e=>{
    if(e.target!==sheet)return
    const box=sheet.getBoundingClientRect()
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)sheet.close()
  })
  const versionText=sheet.querySelector('.version-label span'),updateNote=sheet.querySelector('#update-note')
  let state='loading',timeout,loading=false,repaired=false,waiting=false
  function updateAvailable(){
    waiting=true;updateNote.hidden=false
    updateNote.textContent='新版已下载。回到地图，点右上角「设置」里的「强制刷新」，就能切换到新版。'
    if(state==='ready')render('ready')
  }
  function track(reg){
    if(!reg||reg.scope!==root)return
    if(reg.waiting&&sw.controller)updateAvailable()
    const watch=w=>w?.addEventListener('statechange',()=>{
      if(w.state==='installed'&&sw.controller&&w!==sw.controller)updateAvailable()
    })
    watch(reg.installing)
    reg.addEventListener('updatefound',()=>watch(reg.installing))
  }
  function render(next,done=0,total=0,bytes=0){
    state=next
    clearTimeout(timeout)
    const title={
      ready:'离线就绪',failed:'离线未就绪',insecure:'需要 HTTPS',unsupported:'仅可在线玩',
      loading:total?'准备离线 '+Math.min(99,Math.floor(100*done/total))+'%':'准备离线…'
    }[state]
    const label=waiting&&state==='ready'?'新版已就绪':adding&&state==='ready'?'添加到主屏幕':title
    const symbol=adding&&state==='ready'?'add':state==='loading'?'loading':state==='ready'?'ready':'failed'
    badge.innerHTML=icon(symbol)+'<span>'+label+'</span>'
    badge.dataset.state=state
    sheet.dataset.state=state
    sheet.querySelector('strong').textContent=state==='ready'&&!standalone?'当前浏览器已就绪':title
    sheet.querySelector('.offline-summary p').textContent={
      ready:standalone?'全部关卡、图片和发音都已存好。':'首次从主屏幕打开时，请再等一次下载完成。',
      failed:'请保持联网，检查储存空间后点「重新准备」。已保存的成绩不会清除。',
      insecure:'该地址只能在线试玩。请用 HTTPS 游戏网址安装。',
      unsupported:'请用普通 Safari 窗口打开，并允许网站储存数据。',
      loading:'正在保存全部关卡、图片和发音'+(bytes?'，约 '+(bytes/1048576).toFixed(1)+' MB':'')+'。请保持联网。'
    }[state]
    retry.hidden=state!=='failed'
    sheet.querySelector('.offline-steps').hidden=['unsupported','insecure'].includes(state)
    if(next==='loading')timeout=setTimeout(()=>render('failed'),65000)
  }
  if(!isSecureContext){render('insecure');return}
  if(!sw||!window.caches){render('unsupported');return}
  function request(action='status'){
    const w=sw.controller
    if(!ourWorker(w))return false
    try{w.postMessage({channel,action});return true}catch{return false}
  }
  function handle(event){
    const m=event.data
    if(m?.channel!==channel||!ourWorker(event.source))return
    const live=event.source===sw.controller
    if(m.state==='ready'){
      if(live){
        if(typeof m.version==='string'){
          versionText.textContent=' · '+m.version.slice(0,8)
          const settingVersion=document.getElementById('game-version')
          if(settingVersion)settingVersion.textContent=versionText.textContent
        }
        render('ready',m.done,m.total,m.bytes)
      }
      else if(!sw.controller)sw.ready.then(()=>request())
      return
    }
    if(ourWorker(sw.controller)&&!live)return
    if(m.state==='incomplete'){
      if(!repaired&&navigator.onLine!==false){
        repaired=true;render('loading',m.done,m.total,m.bytes);request('repair')
      }else render('failed')
    } else if(['loading','failed'].includes(m.state)) {
      if(m.state==='failed')repaired=true
      render(m.state,m.done,m.total,m.bytes)
    }
  }
  async function prepare(){
    if(loading)return
    loading=true
    render('loading')
    try{
      if(request('status')){
        sw.getRegistration?.(root).then(track).catch(()=>{})
        return
      }
      const registration=await sw.register(script,{scope:root,updateViaCache:'none'})
      track(registration)
      const w=registration.installing||registration.waiting
      w?.addEventListener('statechange',()=>{
        if(w.state==='redundant'&&!ourWorker(sw.controller))render('failed')
        if(w.state==='activated')request()
      })
      sw.ready.then(r=>{
        if(r.scope===root&&ourWorker(r.active))request()
      })
      request()
    }catch{if(!request())render('failed')}
    finally{loading=false}
  }
  retry.onclick=()=>{
    repaired=false
    if(ourWorker(sw.controller)){render('loading');request('repair')}
    else prepare()
  }
  sw.addEventListener('message',handle)
  sw.addEventListener('controllerchange',()=>request())
  window.addEventListener('online',()=>{if(state==='failed'){repaired=false;prepare()}})
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)request()})
  if(standalone&&navigator.storage?.persist)navigator.storage.persist().catch(()=>{})
  prepare()
})()

