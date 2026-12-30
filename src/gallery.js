import {ease,mix} from './choreography.js'

export const galleryDuration=3.12
export const turnDuration=.86
const {PI,sin,cos}=Math

// 两排以内用竖签，密集名单把相片移到姓名左侧，奖品独占整行。
export function seats(n){
  const rows=n<=4?1:n<=10?2:n<=15?3:4
  const cols=Math.ceil(n/rows)
  const gap=rows===1?40:rows===2?24:18
  const w=Math.min([0,386,242,340,346][rows],Math.floor((1460-gap*(cols-1))/cols))
  const h=[0,Math.min(504,Math.round(w*1.34)),308,199,151][rows]
  const pitch=h+(rows===4?13:22)
  const firstY=462-(rows-1)*pitch/2
  return Array.from({length:n},(_,i)=>{
    const row=Math.floor(i/cols)
    const length=Math.min(cols,n-row*cols)
    const pos=i%cols-(length-1)/2
    return {x:800+pos*(w+gap),y:firstY+row*pitch,w,h,wide:rows>=3,
      delay:.24*row/Math.max(1,rows-1)+.14*Math.abs(pos)/(cols/2)}
  })
}

function gradient(c,w,h,colors){
  const g=c.createLinearGradient(0,0,w,h)
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
  return g
}

function panel(c,x,y,w,h,r,fill){
  c.beginPath()
  c.roundRect(x,y,w,h,r)
  c.fillStyle=fill
  c.fill()
}

const serif='"STSong","SimSun",serif'
function lettering(c,text,x,y,size,max,color,font=serif){
  c.textAlign='center'
  c.textBaseline='middle'
  c.font='bold '+size+'px '+font
  c.fillStyle=color
  c.fillText(text,x,y,max)
}

function ornament(c,x,y,r){
  c.save()
  c.translate(x,y)
  c.rotate(PI/4)
  c.fillRect(-r/2,-r/2,r,r)
  c.restore()
}

function printCard(c,seat,entry,image){
  const {w,h,wide}=seat
  const foot=wide?Math.round(h*.31):Math.round(h*.216)
  const edge=h-foot
  const gold=gradient(c,w,h,['#ffdf91','#fff1b1','#b57327','#ffec9e','#af6121'])
  panel(c,0,0,w,h,13,gold)
  panel(c,3,3,w-6,h-6,10,'#7c320e')
  panel(c,4,4,w-8,h-8,9,gradient(c,w,h,['#f9d599','#fff6dc','#ffebc1','#ecc07c']))
  panel(c,4,edge,w-8,foot-4,[0,0,9,9],gradient(c,w,0,['#7a0e12','#b42818','#850e0d']))
  c.fillStyle=gold
  c.fillRect(3,edge-2,w-6,3)
  const size=wide?edge-28:Math.round(h*.492)
  const left=wide?16:(w-size)/2, top=wide?14:h*.059
  c.save()
  panel(c,left-2,top-2,size+4,size+4,8,'#bc7b30')
  panel(c,left,top,size,size,6,gradient(c,size,size,['#d84b20','#971917','#661014']))
  c.clip()
  if(image){
    const side=Math.min(image.width,image.height)
    c.drawImage(image,(image.width-side)/2,(image.height-side)/2,side,side,left,top,size,size)
  }else{
    lettering(c,Array.from(entry.person.name)[0],left+size/2,top+size*.54,size*.62,size*.9,'#ffebae')
  }
  c.restore()
  const nameX=wide?(w+left+size)/2:w/2
  const nameY=wide?edge*.54:(top+size+edge)/2+2
  const nameWidth=wide?w-left-size-24:w-24
  lettering(c,entry.person.name,nameX,nameY,wide?49:h*.141,nameWidth,'#46150d')
  lettering(c,entry.prize.name,w/2,edge+foot*.5,Math.min(foot*.59,w*.132),w-22,'#fff0c5','"Microsoft YaHei",sans-serif')
  c.fillStyle='#c78935'
  if(!wide){
    for(const x of [w*.096,w*.904]){
      c.fillRect(x-.6,top,1.2,size*.54)
      ornament(c,x,top+size*.56,w*.028)
    }
  }
}

export async function galleryPage(view,portrait,paint,scale){
  const layout=seats(view.cards.length)
  const cards=await Promise.all(view.cards.map(async (entry,i)=>{
    const seat=layout[i]
    const image=await portrait(entry.person.avatar)
    const texture=paint(Math.ceil(seat.w*scale),Math.ceil(seat.h*scale),c=>{
      c.scale(scale,scale)
      printCard(c,seat,entry,image)
    })
    return {...seat,texture}
  }))
  const heading=paint(1600,240,c=>{
    c.scale(2,2)
    const gold=gradient(c,0,120,['#ffce76','#fff7ce','#ffc066'])
    c.shadowBlur=16
    c.shadowColor='#520700'
    c.shadowOffsetY=4
    lettering(c,'恭 喜 中 奖',400,63,68,420,gold)
    for(const x of [78,610]){
      c.fillRect(x,60,112,2)
      ornament(c,x===78?191:609,61,9)
    }
  })
  const badge=view.pages>1?paint(300,100,c=>{
    c.scale(2,2)
    panel(c,1,1,148,48,24,'#49100dc9')
    c.lineWidth=1.3
    c.strokeStyle='#e1a866'
    c.stroke()
    lettering(c,(view.page+1)+'  /  '+view.pages,75,26,27,122,'#ffe2a2','Georgia')
  }):null
  // 整页只需一张背面纹理，按卡片比例绘制，翻转时保持纹样比例。
  const {w,h}=layout[0]
  const back=paint(w*2,h*2,c=>{
    c.scale(2,2)
    panel(c,0,0,w,h,12,gradient(c,w,h,['#fff5bf','#da8e37','#ffedaa','#ab5922']))
    panel(c,3,3,w-6,h-6,10,'#933d17')
    panel(c,5,5,w-10,h-10,9,gradient(c,w*.82,h,['#f4bd6b','#fff0ae','#df8830','#ffdc88']))
    const r=Math.min(w,h)*.33
    c.translate(w/2,h/2)
    c.strokeStyle='#99400b8a'
    c.lineWidth=1.8
    for(let j=0;j<12;j++){
      c.rotate(PI/6)
      c.beginPath()
      c.moveTo(0,-r*.18)
      c.bezierCurveTo(-r*.48,-r*.55,0,-r*.68,0,-r)
      c.bezierCurveTo(0,-r*.68,r*.48,-r*.55,0,-r*.18)
      c.stroke()
      c.fillStyle='#fff6b4'
      ornament(c,0,-r*.66,r*.09)
    }
  })
  return {cards,heading,badge,back}
}

export function disposePage(page,release){
  if(!page||!release)return
  for(const card of page.cards)release(card.texture)
  release(page.heading)
  release(page.back)
  if(page.badge)release(page.badge)
}

function drawCard(s,art,card,x,y,scale,flip,angle,alpha){
  const width=card.w*scale*Math.abs(flip),height=card.h*scale
  if(alpha<=0||width<.5)return
  s(art.floor,x,y+8,width*1.46,height*1.48,alpha*.93,angle)
  s(flip<0?art.gallery.back:card.texture,x,y,width,height,alpha,angle)
}

export function drawGallery(g,art,t,turn){
  const s=g.sprite
  const {cards,heading,badge}=art.gallery
  const title=ease(.82,1.65,t)
  s(heading,800,75+25*(1-title),800,120,title)
  if(badge)s(badge,1422,76,150,50,title*(turn===null?1:ease(.18,.55,turn)))
  if(turn!==null&&art.previous){
    if(art.previous.badge)s(art.previous.badge,1422,76,150,50,1-ease(0,.18,turn))
    for(const card of art.previous.cards){
      const f=ease(0,.36,turn-card.delay*.32)
      drawCard(s,art,card,card.x-150*f,card.y-25*f,1-.14*f,cos(PI*.5*f),-.06*f,1-f)
    }
  }
  for(const card of cards){
    const time=t-card.delay
    if(turn!==null){
      const f=ease(.23,.72,turn-card.delay*.32)
      drawCard(s,art,card,card.x+165*(1-f),card.y+26*(1-f),.89+.11*f,sin(PI*.5*f),.06*(1-f),f)
      continue
    }
    const launch=ease(.24,1.69,time)
    const arc=sin(PI*launch)
    const dx=(card.x-800)/800
    const x=mix(800,card.x,launch)+arc*dx*103
    const y=mix(677,card.y,launch)-arc*182
    const rotation=ease(1.55,2.54,time)
    const flip=-cos(PI*rotation)
    const alpha=ease(.26,.63,time)
    const scale=.14+.86*launch+.043*sin(PI*rotation)
    drawCard(s,art,card,x,y,scale,flip,dx*(1-launch)*.64,alpha)
    const shine=sin(PI*ease(1.88,2.26,time))
    if(shine>0)s(art.light,x,y,card.w*1.45,card.h*1.23,shine*.72)
  }
}
