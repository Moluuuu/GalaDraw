import {drawGallery,galleryDuration,turnDuration} from './gallery.js'
import {artwork} from './art.js'
import {ease,mix,flight,chosen,hero,settledAt,ribbon,silkPath,sash,ticket,giftPose} from './choreography.js'

export async function createScene(g,asset,event){
  const art=await artwork(g,asset,event)
  return {
    winAt:2.15,turnDuration,
    get duration(){return art.gallery?galleryDuration:settledAt},
    prepare:art.prepare,finishTurn:art.finishTurn,
    welcome:clock=>welcome(g,art,clock),
    render:(clock,stop,turn)=>scene(g,art,clock,stop,turn)
  }
}

const {sin,cos,exp,PI}=Math
function glitter(g,art,clock,t){
  const v=g.verts
  let k=0
  const burst=ease(2.14,2.86,t)*(1-ease(3.2,4.8,t))
  const count=burst>0?330:210
  for(let i=0;i<count;i++){
    const seed=sin(i*422.81)*.5+.5
    let x=800+736*sin(128.47*i)+22*sin(clock+i)
    let y=((i*91.39-clock*(6+seed*18))%905+905)%905
    let r=(.65+seed**3*4.1)*(.76+.3*sin(clock*2.4+i))
    if(i>=210){
      const age=t-2.14
      x=hero.x+(i%2?1:-1)*(150+seed*138+age*55)
      y=hero.y+234*sin(i*81.37)-age*73+28*age*age
      r*=burst*1.36
    }
    for(const j of [0,1,2,2,1,3]){
      const u=j%2, w=j>>1
      v[k++]=x+(u*2-1)*r;v[k++]=y+(w*2-1)*r;v[k++]=u;v[k++]=w
    }
  }
  g.draw(art.sparkle,k/4,.84,0,0,0,true)
}

function box(g,art,pose,clock,t){
  const {x,y,w,rim,lift}=pose
  const s=g.sprite, h=w*630/950
  const land=ease(.32,1.38,t)
  const lidW=mix(w,271,land)
  const lidX=mix(x+w*.58+25*sin(clock*1.8),x+w*.577,land)
  const lidY=mix(y-w*1.16+12*cos(clock*2.9),y-124,land)-96*sin(land*PI)
  const angle=mix(.42+.08*sin(clock*2),1.21,land)
  const power=(1-ease(1.06,2.12,t))*(.93+.045*cos(4*clock))
  s(art.floor,x,y-6,w*1.9,127,.93)
  s(art.light,x,y+10,w*2,70,.42)
  s(art.body,x,y+h*.36,w,-h*.8,.35,0,4,2)
  s(art.body,x,y-h*.5,w,h)
  s(art.light,x,rim,w*2.6,w*2.35,.8*power)
  s(art.beam,x,rim-w*.6,w*1.85,w*1.32,.43*power,.07*sin(clock))
  if(lift>0) {
    const top=rim+w*(.53-.628*lift)
    s(art.stand,x,top+37,w*.743,94,ease(.46,.64,lift))
    s(art.floor,x,top+20,w*.89,38,.86)
    if(art.product){
      const {scale=100,x:dx=0,y:dy=0}=art.placement
      const pw=w*.74,ph=w*.493
      const bottom=top+w*.0525+ph*dy/100
      s(art.product,x+pw*dx/100,bottom-ph*scale/200,pw*scale/100,ph*scale/100,ease(0,.065,lift))
    }
  }
  s(art.front,x,y-h*.5,w,h)
  s(art.light,x,rim,w*1.25,w*.53,.95*power)
  s(art.flash,x,rim+.015*w,w*.87,w*.32,power)
  s(art.flash,x,rim,w*1.44,7,power*.67)
  s(art.floor,lidX,y-8,306,62,land)
  s(art.light,x,rim-8,w*1.55,74,.23*lift)
  s(art.lid,lidX,lidY,lidW,lidW*.463,1,angle)
}
function inscription(s,art,t) {
  const a=ease(3.18,3.68,t),b=ease(3.35,3.96,t),c=ease(3.69,settledAt,t)
  const x=860
  s(art.congrats,x,225+18*(1-a),421,105,a)
  s(art.winner,x,359+20*(1-b),687,178,b)
  s(art.prize,x,512+12*(1-c),373,93,c)
  for(const sign of [-1,1])s(art.flash,x+sign*151,512,90,3,c*.99)
  s(art.light,x,450,550,42,b)
  s(art.flash,x,451,478,6,b)
  const sweep=ease(3.45,settledAt,t)
  const shine=sin(PI*sweep)
  s(art.flash,x-230+460*sweep,450,380,10,shine)
  s(art.light,x-230+460*sweep,450,135,106,shine)
  s(art.flash,x-230+460*sweep,450,12,88,shine)
}

function welcome(g,art,clock){
  const s=g.sprite, t=clock*.52
  g.begin()
  s(art.stage,800,450,1600,900)
  if(art.logo)s(art.logo,138,76,202,84)
  s(art.light,800,546,1200,1020,.54+.06*sin(t))
  ribbon(g,[[-180,660,102],[180,576+80*sin(t),88],[440,635,51],
    [980,570,28],[1290,540+80*cos(t),76],[1790,624,96]],t,.78,2)
  s(art.floor,800,754,780,118,.97)
  s(art.light,800,749,810,65,.5)
  s(art.body,800,625,394,261)
  s(art.lid,800,471,394,182)
  glitter(g,art,t,0)
}

function groupReveal(g,art,clock,flow,t,turn){
  const s=g.sprite
  const shrink=ease(.1,1.38,t)
  const y=mix(817,887,shrink),w=mix(238,99,shrink)
  const pose={x:800,y,w,k:0,rim:y-w*.565,lift:0}
  const fall=ease(0,1.06,t)
  if(fall<1)ribbon(g,silkPath(pose,flow,0),flow,1-fall)
  ribbon(g,[[-140,630,100],[187,742+51*cos(flow),110],[510,815,34],
    [800,854,18],[1100,746+48*sin(flow),90],[1464,749,59],[1760,610,26]],flow,.84*fall,3)
  ribbon(g,[[-90,798,109],[160,726,114],[643,677+58*sin(flow),46],
    [1165,560,32],[1570,432+72*cos(flow),137],[1820,330,2]],flow,.48*(1-fall),4)
  s(art.light,800,pose.rim,1170,1000,.31*(1-shrink))
  const close=ease(.51,1.56,t)
  const h=w*630/950
  s(art.floor,800,y-6,w*1.9,127,.93)
  s(art.light,800,y+10,w*2,70,.42)
  s(art.body,800,y+h*.36,w,-h*.8,.35,0,4,2)
  s(art.body,800,y-h*.5,w,h)
  s(art.light,800,pose.rim,w*2.6,w*2.35,.8*(1-close))
  s(art.beam,800,pose.rim-w*.6,w*1.85,w*1.32,.43*(1-close))
  s(art.front,800,y-h*.5,w,h)
  s(art.flash,800,pose.rim,w,34,1-close)
  s(art.lid,800+(w*.58+25*sin(flow*1.8))*(1-close),
    mix(y-w*1.16+12*cos(flow*2.9),y-w*.723,close),w,w*.463,1,(.42+.08*sin(flow*2))*(1-close))
  glitter(g,art,clock,0)
  drawGallery(g,art,t,turn)
}

function scene(g,art,clock,stop,turn){
  const t=stop===null?0:clock-stop
  const flow=stop===null?clock:stop+t*.53+.24*(1-exp(-t*2))
  const pose=giftPose(flow,t)
  const s=g.sprite
  g.begin()
  s(art.stage,800,450,1600,900)
  if(art.logo)s(art.logo,138,76,202,84)
  const group=stop!==null&&art.gallery
  if(!group)s(art.light,pose.x,pose.rim,1170,1000,.31*(1-pose.k))
  const cards=stop!==null&&!group&&t<hero.landedAt?flight(stop,art.people.length):[]
  const picked=cards.reduce((best,p)=>!best||p.score<best.score?p:best,null)
  const fade=1-ease(.02,.71,t)
  const moving=fade>0?flight(stop===null?clock:stop+.4*(1-exp(-t*3.7)),art.people.length):[]
  function lane(id){
    for(const p of moving)if(p.lane===id){
      if(picked&&p.i===picked.i&&p.lane===picked.lane)continue
      p.alpha*=fade
      p.y-=ease(0,1,t)*(100+p.i*50)
      p.flip+=ease(0,.88,t)*2.1
      p.w*=1-.54*ease(.01,.9,t)
      ticket(g,art,p)
    }
  }
  lane(3)
  if(group){
    groupReveal(g,art,clock,flow,t,turn)
    lane(0);lane(1);lane(2)
    const headline=1-ease(0,.34,t)
    s(art.title,800,113-28*(1-headline),891,223,headline)
    return
  }
  ribbon(g,silkPath(pose,flow,t),flow,1,0,.70*ease(.03,.58,t)-.70*ease(.79,1.28,t))
  if(t<1.02) {
    ribbon(g,[[-90,798,109],[160,726,114],[643,677+58*sin(flow),46],
      [1165,560,32],[1570,432+72*cos(flow),137],[1820,330,2]],flow,.48*(1-ease(0,.94,t)),4)
  }
  lane(0)
  lane(1)
  const lit=ease(1.45,2.58,t)
  const flip=ease(1.59,2.87,t)
  const flash=Math.exp(-(((flip-.399)/.091)**2))
  if(lit>0){
    s(art.light,hero.x,hero.y+20,938,789,.63*lit)
    s(art.floor,hero.x,685,604,84,lit*.78)
    s(art.light,hero.x,674,708,38,lit*.55)
  }
  if(picked){
    const p=chosen(picked,t)
    ticket(g,art,p,t)
    s(art.light,p.x,p.y,p.w*1.83,121,flash,p.angle)
    s(art.flash,p.x,p.y,p.w*1.68,16,flash,p.angle)
  }else if(t>=hero.landedAt)s(art.face,hero.x,hero.y,hero.size,hero.size)
  const gloss=ease(2.37,2.86,t)
  if(gloss>0&&gloss<1){
    const x=hero.x+hero.size*(gloss-.5)
    s(art.light,x,hero.y,264,691,.74*sin(PI*gloss),.37)
    s(art.flash,x,hero.y,115,609,.62*sin(PI*gloss),.37)
  }
  const glint=ease(2.66,3.64,t)
  if(glint>0&&glint<1){
    const x=hero.x+hero.size*(glint-.5)
    s(art.flash,x,hero.y-hero.size*.5,154,9,sin(PI*glint))
    s(art.light,x,hero.y-hero.size*.5,105,96,sin(PI*glint))
  }
  sash(g,flow,t)
  box(g,art,pose,flow,t)
  if(fade>0){
    ribbon(g,[[-200,669,193],[149,700+71*cos(flow),168],[542,817,31],
      [1037,800+34*cos(flow),86],[1734,593,183]],flow,fade*.84,2)
  }
  lane(2)
  glitter(g,art,clock,t)
  const headline=1-ease(0,.34,t)
  s(art.title,800,113-28*(1-headline),891,223,headline)
  if(t>3.18)inscription(s,art,t)
}

// 后台只取舞台右侧，复用定格时的礼盒、遮挡关系和奖品坐标。
function previewPrize(renderer,art,product,placement){
  const pose=giftPose(0,settledAt)
  renderer.sprite(art.stage,800,450,1600,900)
  box(renderer,{...art,product,placement},pose,0,settledAt)
}

let previewArt
export async function createPreview(canvas,renderer){
  const c=canvas.getContext('2d')
  const art=await (previewArt??=artwork({texture:img=>img},null,{}))
  let picture=null
  return {
    setImage(image){picture=art.productTexture(image)},
    paint(placement){
      c.setTransform(1,0,0,1,-790,-198)
      previewPrize(renderer,art,picture,placement)
    },
  }
}
