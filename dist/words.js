/* Keep these IDs stable. All saved progress and pronunciation recordings refer to them. */
const IslandWords = (() => {
  const rows = [
    ['green','绿色'], ['blue','蓝色'], ['black','黑色'], ['dress','连衣裙'], ['shirt','衬衫'],
    ['his','他的'], ['her','她的'], ['they','他们'], ['chair','椅子'], ['desk','桌子'],
    ['cap','帽子'], ['book','书','book-open'], ['light','灯'], ['bin','垃圾桶'], ['door','门'],
    ['open','开'], ['close','关','door'], ['run','跑'], ['sit','坐'], ['long','长的'],
    ['short','短的'], ['big','大的'], ['small','小的'], ['head','头'], ['eyes','眼睛'],
    ['nose','鼻子'], ['ears','耳朵'], ['arms','手臂'], ['legs','腿'], ['ten','十'],
    ['It is red.','它是红色的。','red'], ['Do not eat.','不能吃。','big'],
    ['Open the door.','开门。','open'], ['What can you see?','你能看见什么？','eyes'],
    ['I can see a lion.','我能看到一只狮子。','lion'],
    ['red','红色'], ['yellow','黄色'], ['white','白色'], ['pink','粉色'], ['purple','紫色'],
    ['cat','猫','kitten'], ['dog','狗','puppy'], ['rabbit','兔子','bunny'], ['bear','熊'], ['lion','狮子']
  ]
  const words = rows.map(([en, zh, img=en], id) => ({
    en, zh, img, id, group: Math.floor(id / 5), sentence: id>=30 && id<35, extra: id>=35
  }))
  const levels=['彩虹衣橱','朋友小屋','魔法教室','森林运动会','巨人花园','身体宝藏','星语城堡','缤纷颜料','动物乐园']
  const partners = [
    ['kitten','奶糖',0,'一起去城堡吧！'], ['bunny','莓莓',5,'最喜欢草莓啦！'],
    ['puppy','布丁',20,'出发，去看大海！'], ['fox','桃桃',40,'送你一朵小花！'],
    ['dragon','泡泡',65,'我会吐星星泡泡！'], ['pony','星月',95,'带你去彩虹上玩！']
  ].map(([img,name,cost,greet],id)=>({img,name,cost,greet,id}))
  const range=(n,start=0)=>Array.from({length:n},(_,i)=>i+start)
  return {words, levels, partners, range, lesson: g=>range(5,g*5)}
})()
if(typeof module!=='undefined') module.exports=IslandWords
