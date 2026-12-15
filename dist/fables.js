/* Free play lives beside the original spelling report. No visits, guesses,
   replays or gifts here can mark a word as independently remembered. */
const IslandFables=(({words,range,partners},E)=>{
  const lands=[
    ['vale','花铃谷','fawn','小鹿露露','啾啾','花瓣鸟','can','浇水开花','野花','草叶','嫩芽'],
    ['cove','珍珠湾','otter','水獭波波','泡芙','珍珠海豹','pearl-pals','珍珠躲猫猫','沙滩','浪花','海星'],
    ['luna','月光原','owl','猫头鹰星星','糖豆','星夜飞蝠','scope','连星画','星园','月光','星光']
  ].map(([bg,name,host,guide,nick,animal,tool,game,garden,nature,glow],z)=>
      ({bg,name,host,guide,nick,animal,tool,game,garden,nature,glow,z}))
  const garden=['向日葵','风铃花','草莓','小沙堡','珍珠贝','珊瑚','水晶','星灯','月光菇']
  const objects=[
    ['爱心窝','pet bed',22],['薄荷地毯','rug',34],['奶油凳','stool',12],
    ['花瓣钢琴','piano',22],['草莓盆栽','strawberry plant',14],['魔法镜','mirror',17],
    ['午茶桌','tea table',21],['雏菊椅','chair',17],['花灯树','tree',22],
    ['珍珠椅','shell chair',19],['小鱼缸','fish bowl',14],['海星书架','bookshelf',20],
    ['藏宝箱','treasure chest',16],['小水池','pool',22],['月牙灯','moon lamp',14],
    ['星光床','bed',23],['竖琴','harp',15],['玩具城堡','castle',22]
  ].map(([name,en,size],id)=>({name,en,size,id,img:'decor'+id}))
  // Three independent paths per letter: listen and find, play with letters,
  // act out a request. Together the first fifteen letters visit all 45 IDs.
  const stories=[
    [[42,0,21],'会发芽的蛋','A rabbit found an egg!','兔子捡的蛋长出了小叶子！找兔子、浇点水，再挑个大苹果当早餐。','咔嚓！有只小鸟钻出了蛋壳。'],
    [[10,17,26],'风把帽子吹跑了','My cap flew away!','风卷走了帽子！跑过花田，竖起耳朵听听。','原来帽子被借去当鸟窝啦！'],
    [[35,22,31],'奇怪的野餐','Is that a red berry?','野餐篮里有个小红果。先别吃，快看看它是什么。','它是颗小小的种子，种下就会开花！'],
    [[44,19,33],'草丛里的尾巴','I see a long tail.','草丛后面有条长尾巴。到底是谁来捉迷藏啦？','是小狮子！它还带来了舞会请柬。'],
    [[3,38,7],'春天的舞会','Let’s dance together!','找出连衣裙，给舞场洒上粉色花瓣。让两个好朋友牵起手！','第一支舞，留给陪我长大的你。'],
    [[41,1,15],'海上漂来的蛋','The dog found a blue egg!','小狗捞起一颗蓝色的蛋。找齐珍珠上的字母，再打开小屋的门。','啪！小海豹顶着蛋壳出海啦。'],
    [[8,18,28],'摇摇晃晃的小船','Let’s sit down!','小船摇啊摇。找把椅子坐稳，让晃来晃去的腿歇会儿。','坐稳啦。快看，远处有一座彩色的小岛！'],
    [[4,2,5],'谁的小水手服','Is this his shirt?','小水手要去远航。请找出衬衫、黑色纽扣和他的包。','打扮好啦，下一站去珊瑚礁！'],
    [[13,20,27],'珊瑚救援队','Let’s clean the beach!','找找垃圾桶，划上短短的船桨，挥动手臂来帮忙。','沙滩变干净了，珊瑚又在发光！'],
    [[36,29,30],'十盏小灯','Ten lights for the party!','海上派对要挂十盏灯。找找黄色，再点亮红色。','灯影连成一座桥，小海豹第一次游到了对岸。'],
    [[11,12,32],'夜里发亮的蛋','My book is glowing!','魔法书里亮起一颗蛋。快去找书、点灯，再打开那扇门。','一只小飞蝠打着哈欠飞出来了。'],
    [[40,24,25],'黑夜里的小鼻子','Can you see the cat?','谁躲在夜色里？找一找小猫，看看眼睛，碰碰鼻子。','原来小猫和小飞蝠都爱夜里出门！'],
    [[37,23,6],'云朵理发店','A white cloud on my head!','头上顶着白云是什么感觉？找点白色，再把她的包还给她。','云朵变成了软软的小枕头。'],
    [[9,39,16],'紫色的晚安信','A purple letter for you!','桌上躺着一封紫色的信。找出它，关好门，来听睡前故事。','信上画了好多小动物，它们想来听音乐会！'],
    [[43,14,34],'星空音乐会','Who is at the door?','小熊带朋友来听音乐会了。接到小熊，再看看门后还有谁。','小狮子来唱歌，星星都跟着跳起来了！']
  ].map(([ids,title,en,line,ending],i)=>({ids,title,en,line,ending,i,gift:i+3}))
  const hidden=[
    ['butterfly','蝴蝶'],['bridge','小桥'],['waterfall','瀑布'],
    ['shell','贝壳'],['castle','城堡'],['palm tree','棕榈树'],
    ['moon','月亮'],['telescope','望远镜'],['crystal','水晶']
  ]
  // One photo series per island. Later requests require the child to listen
  // for a second, distinguishing detail about the same animal.
  const models=[
    ['bunny','rabbit','兔子'],['fox','fox','狐狸'],['bear','bear','熊'],['fawn','deer','小鹿'],
    ['puppy','dog','狗'],['otter','otter','水獭'],['kitten','cat','猫'],['pixie4','seal','海豹'],
    ['lion','lion','狮子'],['owl','owl','猫头鹰'],['pixie5','bat','蝙蝠'],['dragon','dragon','龙']
  ].map(([img,en,zh],i)=>({img,en,zh,i}))
  const shades=[['pink','粉色',331],['blue','蓝色',209],['yellow','黄色',49],['green','绿色',133],['red','红色',353],['purple','紫色',272]]
  const scenes=range(36).map(i=>{
    const z=Math.floor(i/12),tier=Math.floor(i%12/4),group=z*4
    const animal=models[group+(i+tier)%4]
    const small=!!((i+z)%2),color=(i+z)%shades.length
    const size=tier===1?(small?'small':'big'):''
    const [en,zh]=shades[color]
    const line=[`Can you see the ${animal.en}?`,`Find the ${size} ${animal.en}!`,
      `Look for the ${animal.en} with a ${en} balloon!`][tier]
    const title=[animal.zh,(small?'小小的':'大大的')+animal.zh,'拿'+zh+'气球的'+animal.zh][tier]
    return {id:i,z,tier,animal,line,title,size,color:tier===2?color:-1,voice:'snap'+i}
  })
  const cues=['Let’s go!','Thank you!','You found it!','Let’s play!','I love it!','Let’s fly!','Good night!','Hello!','You did it!','Follow me!']
  const phrases=Object.fromEntries([
    ...Object.entries({"seek0":"Find the green paint!","seek1":"Where is the blue paint?","seek2":"Find the black paint!","seek3":"Can you find my dress?","seek4":"Where is my shirt?","seek8":"Can you find a chair?","seek9":"Where is my desk?","seek10":"Where is my cap?","seek11":"Can you find my book?","seek12":"Where is the light?","seek13":"Can you find the bin?","seek14":"Where is the door?","seek35":"Can you find the red paint?","seek36":"I need yellow paint!","seek37":"Find the white paint!","seek38":"Where is the pink paint?","seek39":"Find the purple paint!","seek40":"Can you see the cat?","seek41":"Where is the dog?","seek42":"Can you find the rabbit?","seek43":"Where is the bear?","seek44":"Can you see the lion?","wish0":"I like sunflowers!","wish1":"I like pink flowers!","wish2":"I like strawberries!","wish3":"I like sandcastles!","wish4":"I like pearls!","wish5":"I like coral!","wish6":"I like crystals!","wish7":"I like lanterns!","wish8":"I like mushrooms!"}),
    ...Object.entries({"fly0":"Catch the pink star!","fly1":"Catch the yellow star!","fly2":"Catch the green star!","fly3":"Catch the blue star!","fly4":"Catch the red star!","fly5":"Catch the purple star!","fly6":"Catch the white star!","hatch":"Can you hear me?","parade":"You brought us all together!","chirp":"Hello, my friend!","good":"We made it!"}),
    ...scenes.map(s=>[s.voice,s.line]),
    ...stories.map((s,i)=>['tale'+i,s.en]), ...objects.map((s,i)=>['prop'+i,s.en]),
    ...hidden.map(([en],i)=>['spot'+i,en]), ...cues.map((en,i)=>['call'+i,en])
  ])
  const seekIds=[0,1,2,3,4,8,9,10,11,12,13,14,35,36,37,38,39,40,41,42,43,44]
  function groupOf(id){
    return [[0,1,2,35,36,37,38,39],[40,41,42,43,44],[3,4,10,11,12,14,8,9,13]].find(a=>a.includes(id))
  }
  const index=(z,n)=>z*5+(n%5)
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
  const valid=(n,limit)=>Number.isInteger(n)&&n>=0&&n<limit
  const emptyTrail=()=>({count:0,plants:[],job:null,discoveries:[],flight:null,races:0,best:0})
  const initial=()=>({
    trails:lands.map(emptyTrail),last:0,buddy:-1,prize:null,solo:0,
    photos:[],framed:-1,angles:{},
    room:[[1,51,73],[0,27,70],[2,74,67]],song:[],paint:[]
  })
  function prepare(p){
    const a=initial(),g=p.isles
    if(!Array.isArray(g?.trails)||g.trails.length!==3)return p.isles=a
    if(!valid(g.last,3))g.last=0
    for(const z of [0,1,2]){
      const t=g.trails[z]
      if(!t||!valid(t.count,1000000)||!Array.isArray(t.plants)||!Array.isArray(t.discoveries)){
        g.trails[z]=emptyTrail();continue
      }
      t.plants=t.plants.slice(0,5).map(n=>valid(n,3)?n:0)
      t.discoveries=[...new Set(t.discoveries.filter(n=>valid(n,3)))]
      if(!valid(t.races,1e7))t.races=0
      if(!valid(t.best,9))t.best=0
      if(t.flight&&(!valid(t.flight.points,8)||!valid(t.flight.clean,8)||!valid(t.flight.target,7)))t.flight=null
      const j=t.job
      if(j&&(!Array.isArray(j.opened)||!valid(j.step,7)||!valid(j.choice,3)||!valid(j.mask,7)||!valid(j.i,15)||!Array.isArray(j.ids)||j.ids.length!==3||
        j.ids.some(id=>!valid(id,45))||words[j.ids[1]].sentence||j.step>words[j.ids[1]].en.length||!Array.isArray(j.hunt)||!j.hunt.includes(j.ids[0])||
        j.hunt.some(id=>!seekIds.includes(id))))t.job=null
    }
    if(!valid(g.buddy,3)||!g.trails[g.buddy].count)g.buddy=-1
    g.photos=Array.isArray(g.photos)?[...new Set(g.photos.filter(n=>valid(n,scenes.length)&&photoOpen(g,n)))]:[]
    if(!g.photos.includes(g.framed))g.framed=-1
    g.angles=Object.fromEntries(g.photos.map(i=>[i,valid(g.angles?.[i],101)?g.angles[i]:50]))
    if(!Array.isArray(g.paint))g.paint=[]
    else g.paint=g.paint.filter(s=>Array.isArray(s)&&valid(s[0],8)&&[17,38].includes(s[1])&&
      Array.isArray(s[2])&&s[2].length&&s[2].length<=720&&s[2].every(v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite))).slice(0,180)
    if(!valid(g.solo,10000000))g.solo=0
    if(g.prize&&(!valid(g.prize.z,3)||!valid(g.prize.i,15)||!Array.isArray(g.prize.ids)||g.prize.ids.some(id=>!valid(id,45))))g.prize=null
    g.song=Array.isArray(g.song)?g.song.filter(item=>Array.isArray(item)&&valid(item[0],8)&&valid(item[1],30001)).slice(0,64):[]
    g.room=Array.isArray(g.room)?g.room.filter(row=>Array.isArray(row)&&owned(g,row[0])&&row.slice(1).length===2&&row.slice(1).every(Number.isFinite)).map(([id,x,y])=>[id,clamp(x,10,90),clamp(y,54,80)]):a.room
    return g
  }
  const owned=(g,id)=>valid(id,objects.length)&&(id<3||g.trails[Math.floor((id-3)/5)].count>(id-3)%5)
  const count=g=>g.trails.reduce((n,t)=>n+Math.min(5,t.count),0)
  const hatch=n=>n<1?0:n<3?1:2
  const phase=n=>n<1?'暖暖蛋':n<3?'小宝贝':n<5?'会飞啦':'守护星'
  const friend=(z,n)=>'pixie'+(hatch(n)*3+z)
  const maskCount=m=>[1,2,4].filter(b=>m&b).length
  function offered(n){return [n%3,(n+1)%3]}
  function begin(p,z,choice,rand=Math.random){
    const g=p.isles,t=g.trails[z]
    if(t.job||!offered(t.count).includes(choice))return t.job
    const i=index(z,t.count)
    let ids=stories[i].ids.slice()
    // When the storybook is finished, the local host sends new combinations.
    // The middle game can teach any word, so it takes priority for missed ones.
    if(t.count>=5){
      const middle=E.pick(p,range(45).filter(id=>!words[id].sentence),1,rand)[0]
      const seek=E.pick(p,seekIds.filter(id=>id!==middle),1,rand)[0]
      const role=E.pick(p,range(45).filter(id=>![middle,seek].includes(id)),1,rand)[0]
      ids=[seek,middle,role]
    }
    const target=ids[0],hunt=E.shuffle([target,...E.shuffle(groupOf(target).filter(id=>id!==target),rand).slice(0,4)],rand)
    g.last=z
    t.job={i,ids,choice,hunt,mask:0,opened:[],step:0,role:null}
    return t.job
  }
  function noteDiscovery(p,z,k){
    const list=p.isles.trails[z].discoveries
    if(!valid(k,3)||list.includes(k))return false
    list.push(k);p.stars++
    return true
  }
  function settle(p,z,part){
    const g=p.isles,t=g.trails[z],j=t.job
    if(!j||!valid(part,3)||j.mask&(1<<part))return false
    j.mask|=1<<part
    if(j.mask!==7)return true
    const first=t.count<5
    const old=t.count
    t.plants[old%5]=j.choice
    t.count++;t.job=null
    if(!old||old===2)g.buddy=z
    const unlocked=partners.find(a=>a.cost>p.stars&&a.cost<=p.stars+4)?.id
    p.stars+=4;p.snacks++
    g.prize={i:j.i,z,ids:j.ids,choice:j.choice,first,unlocked,n:t.count}
    return true
  }
  function mail(p,prize,rand=Math.random){
    const weak=E.needing(p,range(45).filter(id=>!words[id].sentence))
    const local=prize.ids.filter(id=>!words[id].sentence)
    const first=E.pick(p,weak.length?weak:local,1,rand)[0]
    const second=E.pick(p,local.filter(id=>id!==first),1,rand)[0]
    return [first,second]
  }
  // Storing actual letter tokens instead of indexes allows both identical e's.
  function tokens(id){return [...words[id].en]}
  function collect(j,token){
    const sequence=tokens(j.ids[1])
    if(j.step>=sequence.length)return 'done'
    if(token!==sequence[j.step])return 'miss'
    return ++j.step===sequence.length?'win':'more'
  }
  // Three friends in six pools, one in each column. They stay until the child
  // finds the pearl. Never put the next answer under the finger that just tapped.
  function pearlRound(j,previous=-1,rand=Math.random){
    const w=words[j.ids[1]],answer=w.en[j.step]
    if(!answer||w.sentence)return []
    const companions=E.shuffle([0,1,2],rand)
    const pattern=1+Math.floor(rand()*6)
    const pools=companions.map((_,col)=>col+((pattern>>col)&1)*3)
    const target=E.shuffle(pools.filter(pool=>pool!==previous),rand)[0]
    const bank=E.letterBank(w,rand)
    const other=E.shuffle([...bank].filter(c=>!w.en.includes(c)),rand)
    const fromWord=E.shuffle([...new Set(w.en)].filter(c=>c!==answer),rand)[0]
    const decoys=E.shuffle([fromWord||other[1],other[0]],rand)
    return pools.map((pool,i)=>({pool,pal:companions[i],char:pool===target?answer:decoys.pop()}))
  }
  function photoOpen(g,i){
    const s=scenes[i]
    return !!s&&g.trails[s.z].count>=1+2*s.tier
  }
  function photoSeries(g,z){
    const all=scenes.slice(z*12,z*12+12)
    const open=all.filter(s=>photoOpen(g,s.id))
    const found=open.filter(s=>g.photos.includes(s.id))
    return {all,found,open,next:open.find(s=>!g.photos.includes(s.id))}
  }
  function cast(i,rand=Math.random){
    const {animal,tier,size,color,z}=scenes[i]
    const mates=E.shuffle(models.filter(m=>Math.floor(m.i/4)===z&&m!==animal),rand)
    const cue=(m,v='',c=-1)=>({animal:m,size:v,color:c})
    const otherColor=E.shuffle(range(shades.length).filter(c=>c!==color),rand)[0]
    const pair=(a,b)=>[cue(a,'small'),cue(a,'big'),cue(b,'big'),cue(b,'small')]
    const candidates=[
      [animal,...mates].map(m=>cue(m)),pair(animal,mates[0]),
      [cue(animal,'',color),cue(mates[0],'',otherColor),cue(mates[0],'',color),cue(animal,'',otherColor)]
    ][tier]
    return E.shuffle(candidates,rand).map(m=>({...m,match:m.animal===animal&&m.size===size&&m.color===color}))
  }
  function photograph(p,id,angle=50){
    const g=p.isles
    if(!valid(id,scenes.length)||!photoOpen(g,id))return false
    g.angles[id]=Number.isFinite(angle)?clamp(Math.round(angle),0,100):50
    if(g.photos.includes(id))return false
    g.photos.push(id)
    if(g.framed===-1)g.framed=id
    p.stars++
    return true
  }
  function place(g,id,x,y){
    if(!owned(g,id)||![x,y].every(Number.isFinite))return
    g.room=g.room.filter(item=>item[0]!==id)
    g.room.push([id,clamp(Math.round(x*10)/10,10,90),clamp(Math.round(y*10)/10,54,80)])
  }
  return {lands,garden,objects,stories,hidden,phrases,index,initial,prepare,owned,count,hatch,phase,
          models,shades,scenes,photoOpen,photoSeries,cast,photograph,
          friend,maskCount,offered,begin,settle,mail,noteDiscovery,collect,pearlRound,place,clamp}
})(typeof IslandWords!=='undefined'?IslandWords:require('./words.js'),typeof IslandEngine!=='undefined'?IslandEngine:require('./engine.js'))
if(typeof module!=='undefined')module.exports=IslandFables
else window.IslandFables=IslandFables
