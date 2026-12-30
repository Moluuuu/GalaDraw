import {assetUrl} from './asset-url.js'
import {galleryPage,disposePage} from './gallery.js'

const song='"STSong","Songti SC","SimSun",serif'

async function decode(src){
  const img=new Image()
  img.src=src
  await img.decode()
  return img
}

// 后备渲染器复用已经解码的舞台资源，断网时切换无需重新请求。
let backgrounds
export async function artwork({texture,release,pixelScale},asset,event) {
  const [stage,gift]=await (backgrounds??=Promise.all(['theatre.png','gift.webp'].map(file=>
    decode(assetUrl(file)))))
  async function image(key){
    if(!key)return null
    const blob=await asset(key)
    if(!blob)throw Error('本地素材缺失：'+key)
    const url=URL.createObjectURL(blob)
    try{return await decode(url)}finally{URL.revokeObjectURL(url)}
  }
  function paint(w,h,fn){
    const canvas=document.createElement('canvas')
    canvas.width=w
    canvas.height=h
    fn(canvas.getContext('2d'),w,h)
    return texture(canvas)
  }
  function glow(rgb){
    return paint(256,256,c=>{
      const g=c.createRadialGradient(128,128,0,128,128,128)
      for(let i=0;i<=16;i++) g.addColorStop(i/16,'rgba('+rgb+','+(1-i/16)**2.2+')')
      c.fillStyle=g
      c.fillRect(0,0,256,256)
    })
  }
  function type(str,size,weight=700){
    return paint(1200,300,c=>{
      const g=c.createLinearGradient(0,150-size*.52,0,150+size*.54)
      for(const [f,col] of [[0,'#ffe6ae'],[.32,'#fff7d4'],[.76,'#ffcc73'],[1,'#f6b754']])g.addColorStop(f,col)
      c.textAlign='center'
      c.textBaseline='middle'
      c.font=weight+' '+size+'px '+song
      c.shadowColor='#551103'
      c.shadowBlur=9
      c.shadowOffsetY=5
      c.fillStyle=g
      c.fillText(str,600,156,1150)
      c.shadowBlur=0
      c.shadowOffsetY=0
      c.strokeStyle='#ffedb9'
      c.lineWidth=1
      c.strokeText(str,600,156,1150)
    })
  }
  function ticket(name){
    return paint(640,220,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,w,h)
      for(const [f,col] of [[0,'#c9864b'],[.14,'#ffe2aa'],[.38,'#fff4d9'],[.74,'#ffd9a2'],[1,'#d28f53']])g.addColorStop(f,col)
      c.fillStyle=g
      c.fillRect(0,0,w,h)
      c.strokeStyle='#fff1bd'
      c.lineWidth=5
      c.strokeRect(3,3,w-6,h-6)
      c.strokeStyle='#ac622b'
      c.lineWidth=1.5
      c.strokeRect(10,10,w-20,h-20)
      if(name){
        c.fillStyle='#500e09'
        c.font='bold 146px '+song
        c.textAlign='center'
        c.textBaseline='middle'
        c.fillText(name,320,117)
      }else{
        c.translate(320,110)
        c.strokeStyle='#c8803799'
        c.lineWidth=4
        for(let k=0;k<5;k++){
          c.rotate(2*Math.PI/5)
          c.beginPath()
          c.moveTo(0,-14)
          c.bezierCurveTo(-64,-89,64,-89,0,-14)
          c.stroke()
          c.beginPath()
          c.arc(0,-32,4,0,7)
          c.stroke()
        }
      }
    })
  }
  function base(c) {c.drawImage(gift,149,553,950,630,0,0,950,630)}
  const front=paint(950,630,c=>{
    c.beginPath()
    c.moveTo(0,88)
    c.lineTo(505,166)
    c.lineTo(950,82)
    c.lineTo(950,630)
    c.lineTo(0,630)
    c.clip()
    base(c)
  })
  const stand=paint(512,180,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#520404')
    g.addColorStop(.22,'#dc4022')
    g.addColorStop(.25,'#ffb353')
    g.addColorStop(.28,'#af1512')
    g.addColorStop(1,'#480000')
    c.fillStyle=g
    c.beginPath()
    c.roundRect(1,1,w-2,h-2,38)
    c.fill()
  })
  const beam=paint(512,512,c=>{
    const g=c.createLinearGradient(0,0,0,512)
    g.addColorStop(0,'#ff923300')
    g.addColorStop(1,'#ffe591ae')
    c.fillStyle=g
    for(let i=0;i<24;i++){
      const x=256+Math.sin(59*i)*249
      c.beginPath()
      c.moveTo(256,512)
      c.lineTo(x,0)
      c.lineTo(x+Math.sin(8*i)*15+17,0)
      c.fill()
    }
  })
  function face(person,portrait){
    return paint(1024,1024,(c,w,h)=>{
      const rim=c.createLinearGradient(60,0,930,h)
      for(const [p,color] of [[0,'#ffd994'],[.22,'#fff8d3'],[.47,'#c88030'],[.55,'#ffdf92'],[.82,'#fff4c2'],[1,'#f0ab4b']])
        rim.addColorStop(p,color)
      function border(d,r,color){
        c.beginPath()
        c.roundRect(d,d,w-2*d,h-2*d,r)
        c.fillStyle=color
        c.fill()
      }
      border(0,42,rim)
      border(7,36,'#7e230a')
      border(14,31,rim)
      border(34,15,'#783310')
      border(37,12,rim)
      c.clip()
      if(portrait){
        const side=Math.min(portrait.width,portrait.height)
        c.drawImage(portrait,(portrait.width-side)/2,(portrait.height-side)/2,side,side,37,37,w-74,h-74)
      }else{
        const paper=c.createLinearGradient(0,0,w,h)
        paper.addColorStop(0,'#d73e23')
        paper.addColorStop(1,'#5a0608')
        c.fillStyle=paper
        c.fillRect(0,0,w,h)
        c.font='bold 510px '+song
        c.fillStyle='#ffe4a4'
        c.textAlign='center'
        c.textBaseline='middle'
        c.fillText(Array.from(person.name)[0],512,526)
      }
    })
  }

  function product(img){
    if(!img)return null
    return paint(900,600,(c,w,h)=>{
      const ratio=Math.min(w/img.width,h/img.height)
      const width=img.width*ratio,height=img.height*ratio
      c.drawImage(img,(w-width)/2,h-height,width,height)
    })
  }

  // 名单只保存文字，按出场顺序缓存少量飞签，避免为全员预分配纹理。
  const tickets=new Map()
  function card(index){
    const name=art.people[index].name
    if(!tickets.has(name)){
      if(tickets.size>=48){
        const oldest=tickets.keys().next().value
        release?.(tickets.get(oldest))
        tickets.delete(oldest)
      }
      tickets.set(name,ticket(name))
    }
    return tickets.get(name)
  }
  function replace(key,value){
    if(art[key])release?.(art[key])
    art[key]=value
  }
  function portrait(key){
    return image(key).catch(error=>{console.warn('头像读取失败',error);return null})
  }
  function finishTurn(){
    disposePage(art.previous,release)
    art.previous=null
  }
  let prizeId,lastTitle
  async function prepare(view,people){
    const {prize,winner,count}=view
    const multi=count>1
    const page=multi&&view.cards?await galleryPage(view,portrait,paint,pixelScale()):null
    finishTurn()
    if(page)art.previous=art.gallery
    else disposePage(art.gallery,release)
    art.gallery=page
    art.people=people
    const title=event.headline||'正在抽取'+count+'位幸运儿...'
    if(title!==lastTitle){
      replace('title',type(title,104))
      lastTitle=title
    }
    if(multi)return
    const changed=prizeId!==prize.id
    const [item,photo]=await Promise.all([
      changed?image(prize.image):null,
      portrait(winner?.avatar)
    ])
    if(changed){
      replace('product',product(item))
      art.placement=prize
      replace('prize',type(prize.name,163))
      prizeId=prize.id
    }
    if(winner){
      replace('face',face(winner,photo))
      replace('winner',type(winner.name,248))
    }
  }
  const art={
    prepare,finishTurn,card,productTexture:product,stage:texture(stage),
    foil:paint(640,640,(c,w,h)=>{
      const g=c.createLinearGradient(140,0,w,h)
      for(const [p,color] of [[0,'#bc6521'],[.18,'#ffcd77'],[.52,'#fff6d2'],[.85,'#fcba56'],[1,'#9c4c0d']])g.addColorStop(p,color)
      c.beginPath()
      c.roundRect(0,0,w,h,26)
      c.fillStyle=g
      c.fill()
      c.lineWidth=3
      c.strokeStyle='#fce0a2'
      c.stroke()
      c.strokeStyle='#b35a1b'
      c.beginPath()
      c.roundRect(11,11,w-22,h-22,18)
      c.stroke()
    }),
    body:paint(950,630,base),front,stand,beam,
    lid:paint(950,440,c=>c.drawImage(gift,149,53,950,440,0,0,950,440)),
    floor:glow('18,0,0'),light:glow('255,141,32'),flash:glow('255,246,201'),
    sparkle:paint(32,32,c=>{
      c.fillStyle='#ffe9a1'
      c.shadowBlur=6
      c.shadowColor='#ff7e19'
      c.beginPath()
      c.arc(16,16,6,0,7)
      c.fill()
    }),
    congrats:type('恭 喜 中 奖',146,500),
    back:ticket('')
  }
  if(event.logo){
    const img=await image(event.logo)
    art.logo=paint(606,252,(c,w,h)=>{
      const s=Math.min(w/img.width,h/img.height)
      c.drawImage(img,0,(h-img.height*s)/2,img.width*s,img.height*s)
    })
  }
  return art
}
