/* Each encounter shares the stable vocabulary ID. Only listen / act / spell
   practice lives here. The independent marking rules remain in engine.js. */
const IslandAdventure=(({words,range},E)=>{
  const locations=['studio','library','library','grove','grove','grove','palace','studio','grove']
  const emblems=['彩虹桥','友谊心','魔法书','飞翼鞋','宝石果','爱心爪','星语城堡','调色盘','彩蝶']
  const invitations=['帮我收拾行李，一起去找彩虹！','我的朋友在小屋里等我们。','点亮教室，找到通往森林的门。','穿过小门，来一场森林赛跑！','巨人把大大小小的东西弄混了。','小熊想和我们玩指一指。','城堡的花园里藏着谁呢？','给舞会的礼物涂上颜色。','到花丛里找找小动物。']
  // action, spoken request, second-language support, memory focus, mnemonic
  const scripts=[
    ["paint","Let's grow green leaves!","让花盆长出绿叶吧！","ee","两片绿叶卷成 e e。"],
    ["paint","Make it blue!","给气球涂上蓝色吧！","b","小竖杆，右边吹个蓝泡泡。"],
    ["paint","I need a black cap.","我想戴一顶黑帽子。","c","黑帽檐弯弯，像一弯月牙 c。"],
    ["pack","Pack my dress, please.","把连衣裙放进行李箱。","ss","裙边飘着两条 s 丝带。"],
    ["pack","Pack my shirt, too!","再装一件衬衫吧！","t","衣架横一横，挂好最后的 t。"],
    ["friends","Where's his bag?","找到他的书包。","h","他坐在小椅子 h 上。"],
    ["friends","Where's her bag?","找到她的书包。","h","她也坐在小椅子 h 上。"],
    ["friends","They are friends!","点点两位好朋友，让他们牵手。","y","两根树枝在 y 上手拉手。"],
    ["room","I need a chair.","帮我找把椅子坐。","h","长长的椅背，弯弯的座位 h。"],
    ["deliver","Put it on the desk.","把书放到桌子上。","k","桌边伸出两根小树枝 k。"],
    ["pack","Where's my cap?","把帽子也装好吧！","p","小帽挂在长杆 p 的右边。"],
    ["room","Find the book!","翻开那本魔法书。","oo","戴上圆圆的 o o 眼镜看书。"],
    ["room","Turn on the light!","屋里好暗，快开灯！","i","小灯 i，头顶亮一点。"],
    ["deliver","Put it in the bin.","把纸团送进垃圾桶。","b","垃圾桶的圆肚子在 b 右边。"],
    ["room","Find the door!","去森林的门在哪里？","oo","门上有两扇圆窗 o o。"],
    ["door","Open the door!","推开门，去看看森林。","o","门开了，嘴巴张成 o。"],
    ["door","Close the door!","风吹进来啦，快关门！","c","小月牙 c 快要合上了。"],
    ["race","Run with me!","点亮三颗星，陪我跑到终点。","u","跑过弯弯的山谷 u。"],
    ["sit","Let's sit down!","帮我坐到软垫上。","i","坐直身体，像小小的 i。"],
    ["scale","I need a long pencil.","帮我挑支长铅笔。","l","长长的铅笔，直直的 l。"],
    ["scale","Now a short one!","这次要短的铅笔。","t","小树 t，比长铅笔矮一点。"],
    ["scale","A big apple, please!","我想吃大苹果。","b","大肚子 b，圆圆在右边。"],
    ["scale","A small apple, please!","再找一个小苹果。","ll","小苹果旁站着两支铅笔 l l。"],
    ["body","Touch my head!","摸摸我的头顶。","h","小熊的头高过椅背 h。"],
    ["body","Find my eyes!","我的眼睛在哪里？","y","两只眼睛看着树枝 y。"],
    ["body","Touch my nose!","碰一碰我的鼻子。","o","鼻子圆圆，像一个 o。"],
    ["body","Find my ears!","找找我的耳朵。","s","耳朵成双，尾巴添个 s。"],
    ["body","Touch my arms!","摸一摸我的手臂。","s","手臂一双，尾巴添个 s。"],
    ["body","Find my legs!","找找我的腿。","s","两条腿跑，带着尾巴 s。"],
    ["stars","Let's count to ten!","点一点，收集十颗星星。","t","路牌 t，长得像个十。"],
    ["paint","It is red.","哪种颜色能让气球变红？","","先说 It is，红色 red 放后面。"],
    ["protect","Do not eat.","快拦住我，蛋糕不能吃！","","Do 后面跟着 not，不能吃。"],
    ["door","Open the door.","打开城堡的大门吧！","","先说动作 Open，再说 the door。"],
    ["seek","What can you see?","用放大镜找找，谁在草丛里？","","问什么用 What，句尾加问号。"],
    ["seek","I can see a lion.","我看到了一只狮子。你能找到吗？","","I can see 说我能看见，再说看见谁。"],
    ["paint","Paint it red!","把气球涂成红色。","d","气球在左，直杆在右，是 d。"],
    ["paint","Make it yellow!","把星星涂成黄色。","ll","两支黄色的铅笔 l l。"],
    ["paint","Make it white!","变出一只白兔子吧。","i","小灯 i 亮起了白光。"],
    ["paint","Make it pink!","我想要一条粉色的裙子。","p","粉色小旗 p，挂在杆子右边。"],
    ["paint","Make it purple!","给魔法药水染上紫色。","p","两面紫色的小旗都是 p。"],
    ["seek","Where is the cat?","小猫藏在哪里？","c","小猫睡觉，身体弯成 c。"],
    ["seek","Where is the dog?","快找找小狗！","d","小狗在左边，尾巴竖在右边。"],
    ["seek","Where is the rabbit?","谁有长长的兔耳朵？","bb","两只蹦蹦跳跳的小兔 b b。"],
    ["seek","Where is the bear?","帮我找找小熊。","b","小熊胖肚子，鼓在 b 右边。"],
    ["seek","Where is the lion?","谁有一圈金色的鬃毛？","o","小狮子的鬃毛围成一个 o。"]
  ].map(([kind,line,zh,chunk,hint],id)=>({id,kind,line,zh,chunk,hint,voice:words[id].sentence?id:'say'+id}))
  const counts=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten']
  function scriptText(id) {
    return String(id).startsWith('num')?counts[Number(id.slice(3))]:scripts[Number(String(id).slice(3))]?.line
  }

  function encounter(w,rand=Math.random){
    const q=scripts[w.id],shuffled=a=>E.shuffle(a,rand)
    let choices=[],targets=[w.id]
    switch(q.kind){
      case 'paint':{
        const color=w.id===30?35:w.id
        targets=[color]
        const other=color<3?[0,1,2]:[0,1,2,35,36,37,38,39]
        choices=shuffled([color,...shuffled(other.filter(i=>i!==color)).slice(0,2)])
        break
      }
      case 'pack':choices=shuffled([3,4,10]);break
      case 'friends':
        choices=shuffled([5,6])
        if(w.id===7)targets=[5,6]
        break
      case 'room':case 'deliver':
        choices=w.id===8||w.id===9?[8,9,12]:[14,9,12,11,13]
        break
      case 'scale':choices=shuffled(w.id<21?[19,20]:[21,22]);break
      case 'body':choices=range(6,23);break
      case 'seek':{
        const find=w.id<35?44:w.id
        targets=[find]
        choices=w.id===33?[find]:shuffled([find,...shuffled(range(5,40).filter(i=>i!==find)).slice(0,2)])
        break
      }
      case 'stars':targets=choices=range(10);break
      case 'race':targets=choices=range(3);break
      default:choices=[w.id]
    }
    return {choices,targets,found:[],misses:0,done:false}
  }
  function touch(q,state,id) {
    if(state.done||state.found.includes(id))return 'ignore'
    if(!state.targets.includes(id)||(q.kind==='race'&&id!==state.found.length)){
      state.misses++
      return 'again'
    }
    state.found.push(id)
    state.done=state.found.length===state.targets.length
    return state.done?'win':'more'
  }

  // The same strokes are used for the animated toys and the finger-tracing path.
  // Keep a short single-stroke path (or a short sequence of paths) for each shape.
  const shapes={
    e:['#16824c','#9bdd20',['M19 56H80C80 14 19 17 19 57C19 87 56 98 77 77'],
      '<path fill="#58ab33" d="M25 37Q0 26 12 8Q37 8 31 32Z"/><path fill="#b8ef76" d="M30 35L14 12L24 34Z"/><path fill="#48a928" d="M38 30Q32 9 56 8Q63 31 38 30Z"/>'],
    b:['#1160b4','#46dfff',['M24 12V85','M24 60A27 27 0 1 1 24 62'],
      '<circle cx="51" cy="61" r="23" fill="#95ebff"/><path d="M36 55Q40 44 51 45" stroke="white" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="81" cy="18" r="9" fill="#b0f4ff" stroke="#29bee9" stroke-width="3"/>'],
    c:['#673086','#db68e9',['M75 31C30 -1 0 78 49 86Q64 89 76 78'],
      '<path d="M64 19C-4 9 3 99 70 87C35 77 34 38 64 19" fill="#f7ac2b"/><path fill="#ffcb26" d="M69 40L74 53L88 55L77 64L80 75L69 68L58 75L61 64L51 55L65 53Z"/>'],
    s:['#ae194d','#ff80b4',['M73 30C46 9 13 34 33 48C46 57 80 55 73 73C68 88 40 93 22 79'],
      '<path d="M69 31L95 24L90 33L94 45L70 35M22 77L4 84L10 91L5 98L25 83" fill="#fa4b80"/><circle cx="77" cy="26" r="7" fill="#ffd434"/>'],
    t:['#8a4911','#f7a133',['M45 12V73Q45 93 69 83','M23 35H76'],
      '<path fill="#49ac57" d="M13 21H76L94 34L76 49H13Z"/><path fill="#ffe48a" d="M65 33L74 33L74 29L80 35L74 41L74 37Z"/>'],
    h:['#7d371a','#fd9c42',['M24 12V86','M24 61C24 30 74 28 74 59V86'],
      '<path d="M24 51H71V62H24Z" fill="#b44a1f"/><rect x="24" y="41" width="50" height="14" rx="6" fill="#fa5476"/><rect x="14" y="8" width="20" height="34" rx="10" fill="#e4547e"/>'],
    y:['#27753b','#9edb37',['M22 26L50 68','M76 25L37 90'],
      '<path fill="#53b733" d="M30 26Q4 33 9 7Q30 1 30 26ZM69 26Q70 0 94 8Q95 33 69 26Z"/>'],
    k:['#984720','#ed9d3c',['M24 13V87','M71 32L26 59','M43 50L74 86'],
      '<path fill="#48b330" d="M25 12Q44 -3 49 14Q31 32 25 12ZM73 31Q71 8 92 15Q94 36 73 31Z"/>'],
    p:['#994180','#ff78cc',['M24 21V91','M24 44A27 26 0 1 1 24 45'],
      '<path fill="#ff84d2" d="M28 18Q51 15 86 32L81 58Q40 56 25 64Z"/><path fill="#fff5af" d="M53 29L57 39L68 41L59 47L61 58L52 52L43 58L45 47L37 41L48 39Z"/>'],
    o:['#954415','#ffbe22',['M52 23C11 23 10 84 50 84C91 84 90 23 52 23'],
      '<circle cx="50" cy="53" r="26" fill="#78dfef"/><path stroke="white" stroke-linecap="round" stroke-width="6" d="M34 52Q36 40 49 39" fill="none"/>'],
    i:['#9e3618','#ef9743',['M50 42V86','M50 15V16'],
      '<path d="M35 90L41 38H59L65 90Z" fill="#ee829d"/><circle cx="50" cy="17" r="16" fill="#ffe588"/><path fill="#ffb500" d="M26 21L14 25L26 29ZM74 21L86 26L74 29Z"/>'],
    u:['#07659b','#45ddfa',['M22 23V62C22 96 76 91 76 60V23','M76 21V85'],
      '<path d="M17 64Q43 44 75 62L70 74Q44 95 17 64Z" fill="#78efce"/><path d="M39 43L59 43L53 51H44Z" fill="#bd652d"/><path fill="#e55c45" d="M49 18L49 41H33Z"/>'],
    l:['#b86215','#ffcc3e',['M50 13V83'],
      '<path fill="#b36e25" d="M40 79H60L50 99Z"/><path d="M46 92H54L50 99Z" fill="#34313d"/><rect x="40" y="3" width="20" height="22" rx="7" fill="#f55579"/>'],
    d:['#994523','#ff6159',['M76 11V85','M76 60A27 26 0 1 0 76 62'],
      '<circle fill="#ff8086" cx="50" cy="61" r="23"/><path stroke="white" stroke-linecap="round" stroke-width="6" d="M36 59Q37 48 47 46" fill="none"/>']
  }
  function glyph(c,mode=''){
    const [edge,body,strokes,deco]=shapes[c]
    const lines=(color,width,cls='')=>strokes.map(d=>`<path class="${cls}" pathLength="100" d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`).join('')
    return `<svg aria-hidden="true" viewBox="0 0 100 102" class="toy-glyph ${mode} toy-${c}">${deco}${lines('#fffbe7',21)}${lines(edge,16)}${lines(body,9,'color-line')}<g transform="translate(0 -2)" opacity=".6">${lines('#fffde3',2.3,'glow-line')}</g></svg>`
  }


  // Coordinates are relative to the *trimmed* teddy artwork, with wide targets
  // for fingertips. Shared parts (e.g. both eyes) accept a touch on either side.
  const bearSpots=[
    [23,50,9,42,17],[26,16,10,31,22],[26,84,10,31,22],
    [24,33,28,22,17],[24,67,28,22,17],[25,50,36,20,17],
    [27,17,54,34,24],[27,83,54,34,24],[28,31,87,33,26],[28,69,87,33,26]
  ]
  const colors={0:'#53ce2c',1:'#1b8aff',2:'#252134',35:'#f6073a',36:'#ffc419',37:'#ffffff',38:'#ff5bba',39:'#a343f0'}
  const objects={1:'balloon',2:'cap',30:'balloon',35:'balloon',36:'star',37:'bunny',38:'dress',39:'potion'}
  const verbs={paint:'点颜色，或把颜色拖上去',pack:'点一下，或拖进行李箱',friends:'点一点，找到好朋友',room:'点一点屋里的东西',deliver:'点一下，或把它拖过去',scale:'点一点，选出合适的',door:'点一下门，或左右推一推',race:'顺着小路点星星',sit:'点软垫，或把我拖过去',stars:'点星星，或用手指划过',body:'点一下小熊的身体',protect:'点一下，或把禁止标志拖过去',seek:'点草丛，或拖动放大镜'}
  const nice={paint:'颜色回来了！',pack:'装好啦，可以出发了！',friends:'谢谢你，找对啦！',room:'你真的找到了！',deliver:'放得刚刚好！',scale:'刚刚好，谢谢你！',door:'谢谢你来帮忙！',race:'冲过终点啦！',sit:'软软的，真舒服！',body:'找得真准！',stars:'十颗星星都亮啦！',protect:'好险，谢谢你！',seek:'找到它啦！'}
  const again={paint:'再看看其他颜色。',pack:'试试另一件吧。',friends:'看一看，是谁的呀？',room:'看看旁边还有什么。',deliver:'换个地方试试吧。',scale:'比一比，哪一个呢？',race:'跟着发光的星星走。',sit:'来找我的小软垫。',body:'再指一指我身上别的地方。',seek:'它在另一丛花后面哦。'}
  function create({art,asset,act,icon,pet,burst,save,getTurn,finish}){
    const one=s=>document.querySelector(s)
    const tagged=(i,css,html,name=words[i]?.zh,attr='')=>act('pick:'+i,'target '+css,html,name,`data-item="${i}" ${attr}`)
    const drop=(body,cls='')=>`<div data-drop class="drop-goal ${cls}">${body}</div>`
    const drag=(body,label,cls='')=>act('dragTool','move-tool '+cls,body,label,'data-drag="tool"')
    const paint=(id,color)=>{
      if(id===0)return `<div class="beanstalk">
          <div class="leaves">${glyph('e','leaf-a')}${glyph('e','leaf-b')}</div>
          ${art('pot','flowerpot')}
        </div>`
      const item=objects[id]
      return `<div class="paint-object ink${color}" style="--ink-color:${colors[color]};--skin:url('${asset(item)}')">
        ${art(item)}<i></i>
      </div>`
    }
    function toys(w,q,a) {
      const {id}=w, {choices,targets,found}=a
      const img=i=>art(words[i].img)
      const tiles=choices.map(i=>tagged(i,'option',img(i),words[i].zh,'data-drag="choice"')).join('')
      switch(q.kind){
        case 'paint':
          return drop(paint(id,targets[0]),'paint-pot')+`<div class="shelf palette">${tiles}</div>`
        case 'pack':
          return drop(art('suitcase','travel-case')+art(w.img,'stored'),'pack-case')+`<div class="shelf clothes">${tiles}</div>`
        case 'friends':
          return `<div class="duo">${choices.map(i=>tagged(i,'pal'+(found.includes(i)?' together':''),img(i)+icon('heart'),i===5?'男孩和他的书包':'女孩和她的书包')).join('')}</div>${id===7?art('they','besties'):''}`
        case 'deliver':
        case 'room':{
          const group=choices.map(i=>{
            const shown=i===11?'book':words[i].img
            const after=i===11?art('book-open','after'):i===14?art('open','after'):''
            return tagged(i,'furniture obj-'+i,art(shown,'before')+after+(i===9&&id===9?art('book','delivered'):''))
          }).join('')
          return `<div class="room-set ${choices.length===3?'cozy':''}">${group}</div>`+
            (id===9?drag(art('book'),'把书放到桌子上','book-tool'):id===13?drag(art('paper'),'丢掉废纸','waste'):'')
        }
        case 'door':
          return tagged(id,'gate',art(id===16?'open':'door','before')+art(id===16?'door':'open','after'),'推门','data-drag="door"')
        case 'race':
          return `<div class="trail-path" data-step="${found.length}">
            <svg viewBox="0 0 600 330" preserveAspectRatio="none"><path d="M-83 209Q102 315 165 230T353 122T549 68" stroke="white" stroke-dasharray="14 18" stroke-width="10" fill="none" stroke-linecap="round"/></svg>
            ${choices.map(i=>tagged(i,'mile m'+i+(i===found.length?' next-step':'')+(found.includes(i)?' taken':''),art('star')+'<b>'+(i+1)+'</b>','第 '+(i+1)+' 颗星星')).join('')}
            ${art('charm3','goal-flag')}
          </div>`
        case 'sit':return tagged(18,'cushion',art('pillow'),'红色软垫')
        case 'scale':
          return `<div class="duo compare">${choices.map(i=>tagged(i,'size size'+i,img(i))).join('')}</div>`
        case 'body':
          return `<div class="teddy">${art('teddy')}
             ${bearSpots.map(([i,x,y,width,height])=>tagged(i,'spot',icon('heart'),words[i].zh,`style="left:${x}%;top:${y}%;width:${width}%;height:${height}%"`)).join('')}
          </div>`
        case 'stars':
          return `<div class="number-glow">${found.length} / 10</div><div class="ten-stars">${choices.map(i=>tagged(i,'count'+(found.includes(i)?' counted':''),art('star')+'<b>'+(found.indexOf(i)+1)+'</b>','收集星星 '+(i+1))).join('')}</div>`
        case 'protect':
          return drop(art('cake')+'<i class="stop-sign"></i>','treat')+tagged(31,'move-tool stop-tool','<i class="stop-sign"></i>','不能吃','data-drag="tool"')
        case 'seek':
          return `<div class="hide-and-seek">${choices.map(i=>tagged(i,'peekaboo',art(words[i].img,'creature')+art('bush','hedge'),id===33?'找一找':words[i].zh)).join('')}</div>`+drag(art('lens'),'拖动放大镜找一找','spyglass')
      }
    }
    function render(w,t) {
      const q=scripts[w.id],a=t.visit
      const helper=q.kind==='body'?'小熊':pet().name
      const prompt=q.kind==='body'?'点一下小熊的身体':verbs[q.kind]
      return `<section class="quest q-${q.kind} quest-${w.id}" data-id="${w.id}" data-step="${a.found.length}">
        <div class="request">
          <div class="callout">
            ${act('repeatLine','hear-line',icon('sound'),'再听一次',`data-voice="${q.voice}"`)}
            <div class="speaker">${helper}说</div>
            <h2 lang="en">${q.line}</h2>
            <p>${q.zh}</p>
          </div>
        </div>
        <div class="field">${toys(w,q,a)}</div>
        ${act('guide','sidekick',art(pet().img,'guide-image')+`<span>${pet().name} ${icon('heart')}</span>`,'请'+pet().name+'帮忙',q.kind==='sit'?'data-drag="tool"':'')}
        <div class="direction" role="status">${art('wand')}<span>${prompt}</span></div>
        ${act('goSpell','tiny to-spell',w.sentence?'去排句子':'去拼词',w.sentence?'直接排句子':'直接拼词')}
      </section>`
    }


    function current(){
      const area=one('.quest'),t=getTurn()
      if(!area||!t?.visit||t.visit.done)return null
      return {area,t,a:t.visit,q:scripts[area.dataset.id]}
    }
    const say=(q,forced=false)=>media.speak(q.voice,undefined,forced)
    function message(text){
      const label=one('.direction span')
      if(label)label.textContent=text
    }
    function help(guide) {
      const v=current()
      if(!v)return
      const {area,a,q}=v
      if(guide)burst(area.querySelector('.sidekick'),5,true)
      const key=a.targets.find(i=>!a.found.includes(i))
      area.querySelectorAll('[data-item="'+key+'"]').forEach(x=>x.classList.add('clue-glow'))
      message(q.zh)
      if(guide)media.speak(q.id,undefined,true)
    }
    function fly(el,destination) {
      if(!el||!destination||!el.animate||matchMedia('(prefers-reduced-motion:reduce)').matches)return
      const a=el.getBoundingClientRect(),b=destination.getBoundingClientRect()
      const x=(b.x+b.width/2)-(a.x+a.width/2)
      const y=(b.y+b.height/2)-(a.y+a.height/2)
      el.animate([{transform:'translate(0) scale(1)',opacity:1},
        {transform:`translate(${x/2}px,${y/2-26}px) scale(1.12)`,opacity:1,offset:.48},
        {transform:`translate(${x}px,${y}px) scale(.35)`,opacity:0}],{duration:480,easing:'ease-in',fill:'forwards'})
    }
    function pick(id,el) {
      const v=current()
      if(!v)return
      const {q,a,area,t}=v,result=touch(q,a,id)
      if(result==='ignore')return
      el=el||one('[data-item="'+id+'"]')
      save()
      if(result==='again'){
        el?.classList.add('wiggle')
        setTimeout(()=>el?.classList.remove('wiggle'),450)
        message(again[q.kind]||'再试试另一个吧。')
        if(q.kind==='seek')el?.classList.add('looked')
        if(a.misses>=2)help(false)
        media.speak(q.id)
        return
      }
      area.querySelectorAll('.clue-glow').forEach(x=>x.classList.remove('clue-glow'))
      area.querySelectorAll('[data-item="'+id+'"]').forEach(x=>x.classList.add('chosen'))
      const n=a.found.length
      area.dataset.step=n
      if(q.kind==='friends')el.classList.add('together')
      if(q.kind==='stars'){
        el.classList.add('counted')
        el.querySelector('b').textContent=n
        one('.number-glow').textContent=n+' / 10'
      }
      if(q.kind==='race'){
        el.classList.add('taken');el.classList.remove('next-step')
        one('.m'+n)?.classList.add('next-step')
      }
      if(result==='more'){
        if(q.kind==='stars')media.enqueue('num'+n)
        else media.fx('pop',n)
        if(q.kind==='friends')message('再点另一位朋友！')
        burst(el,5)
        return
      }
      const dest=one('.drop-goal')||el
      if(q.kind==='pack'||q.kind==='paint')fly(el,dest)
      if(q.kind==='deliver'||q.kind==='protect'||q.kind==='seek')fly(one('.move-tool'),dest)
      burst(q.kind==='body'||q.kind==='stars'?el:dest,13,q.kind==='friends'||q.kind==='body')
      area.classList.add('solved')
      const w=words[q.id===33?34:q.id]
      one('.callout h2').textContent=w.en
      one('.callout p').textContent=w.zh
      one('.hear-line').dataset.voice=q.id
      message(nice[q.kind])
      const proceed=()=>{if(getTurn()===t&&one('.quest')&&!one('dialog[open]'))finish()}
      // Leave enough time to see the result, even when sound is off. A quick
      // sweep across the ten stars must still finish the spoken count.
      let ready=false,voiced=false
      const complete=()=>{if(ready&&voiced)proceed()}
      const end=()=>{voiced=true;setTimeout(complete,300)}
      if(q.kind==='stars')media.enqueue(w.id,end)
      else media.speak(w.id,undefined,false,end)
      setTimeout(()=>{ready=true;complete()},w.sentence?2200:1780)
      setTimeout(proceed,q.kind==='stars'?12000:4200)
    }
    function action(name,id,el){
      const v=current()
      if(name==='repeatLine'){
        const q=scripts[one('.quest')?.dataset.id]
        if(q)media.speak(v?q.voice:q.id===33?34:q.id,undefined,true)
      }
      if(!v)return
      if(name==='guide')help(true)
      if(name==='pick')pick(id,el)
      if(name==='dragTool'){
        if(v.q.id===33)pick(v.a.targets[0])
        else {
          v.area.classList.toggle('holding')
          message(v.q.kind==='deliver'?'放到哪里？点一下吧。':'点一丛花，看看是谁！')
          media.fx('pop')
        }
      }
    }
    // Touch and Pencil interactions have tap equivalents. A drag never turns
    // into a second answer when Safari synthesizes a click on pointerup.
    let pointer,swallow
    function release(){
      pointer?.ghost?.remove()
      pointer?.source?.classList.remove('lifted')
      pointer?.area?.classList.remove('hauling')
      pointer=null
    }
    function down(e){
      if(!e.isPrimary||e.button!==0||!e.target.closest('.quest'))return
      const v=current()
      if(!v)return
      const source=e.target.closest('[data-drag],.count')
      if(!source)return
      release()
      pointer={source,area:v.area,x:e.clientX,y:e.clientY,id:e.pointerId,kind:source.dataset.drag||'sweep',moved:false}
      try{source.setPointerCapture(e.pointerId)}catch{}
    }
    const underneath=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-item]')
    function move(e){
      if(!pointer||pointer.id!==e.pointerId)return
      const r=pointer
      if(!r.area.isConnected||!current())return release()
      const dx=e.clientX-r.x,dy=e.clientY-r.y
      if(!r.moved&&Math.hypot(dx,dy)<8)return
      if(!r.moved){
        r.moved=true
        if(r.kind==='sweep')pick(+r.source.dataset.item,r.source)
        else if(r.kind!=='door'){
          const b=r.source.getBoundingClientRect()
          const ghost=document.createElement('div')
          ghost.className='carry-ghost '+(r.source.classList.contains('waste')?'waste':'')
          ghost.innerHTML=r.source.querySelector('img')?.outerHTML||r.source.innerHTML
          ghost.style.width=b.width+'px';ghost.style.height=b.height+'px'
          r.ghost=ghost
          document.body.append(ghost)
          r.source.classList.add('lifted')
          r.area.classList.add('hauling')
        }
      }
      if(r.kind==='sweep'){
        const under=underneath(e)
        if(under?.classList.contains('count'))pick(+under.dataset.item,under)
      }
      if(r.ghost){
        r.ghost.style.left=e.clientX+'px';r.ghost.style.top=e.clientY+'px'
      }
    }
    function up(e){
      if(!pointer||pointer.id!==e.pointerId)return
      const r=pointer,under=underneath(e)
      release()
      if(!r.moved)return
      swallow=r.source;setTimeout(()=>{if(swallow===r.source)swallow=null},350)
      if(!r.area.isConnected||!current())return
      if(r.kind==='sweep')return
      if(r.kind==='door'){pick(+r.source.dataset.item,r.source);return}
      if(r.kind==='tool'&&under){pick(+under.dataset.item,under);return}
      const drop=one('.drop-goal'),b=drop?.getBoundingClientRect()
      if(b&&e.clientX>=b.x-30&&e.clientX<=b.right+30&&e.clientY>=b.y-30&&e.clientY<=b.bottom+30){
        if(r.kind==='choice')pick(+r.source.dataset.item,r.source)
        else pick(+r.area.dataset.id,drop)
      }else message('也可以直接点一下哦。')
    }
    document.addEventListener('click',e=>{
      if(swallow&&swallow.contains(e.target)){
        e.stopImmediatePropagation();e.preventDefault();swallow=null
      }
    },true)
    document.addEventListener('pointerdown',down)
    document.addEventListener('pointermove',move)
    document.addEventListener('pointerup',up)
    document.addEventListener('pointercancel',release)
    window.addEventListener('blur',release)
    return {render,action,say,release}
  }
  return {scripts,scriptText,locations,emblems,invitations,encounter,touch,glyph,shapes,create}
})(typeof IslandWords!=='undefined'?IslandWords:require('./words.js'),typeof IslandEngine!=='undefined'?IslandEngine:require('./engine.js'))
if(typeof module!=='undefined')module.exports=IslandAdventure
else window.IslandAdventure=IslandAdventure

