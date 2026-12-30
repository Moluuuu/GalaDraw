export const mix=(a,b,t)=>a+(b-a)*t
export function ease(a,b,x){
  const p=Math.min(1,Math.max(0,(x-a)/(b-a)))
  return p*p*(3-2*p)
}
const {sin,cos,PI}=Math
export const hero={x:350,y:398,size:462,landedAt:2.94}

export const settledAt=4.25

export function giftPose(clock,t){
  const k=ease(.08,1.56,t)
  const x=mix(800,1228,k), y=mix(817,765,k), w=mix(238,360,k)
  return {x,y,w,k,rim:y-w*.565, lift:ease(1.32,2.47,t)}
}

// 三层飞签走不同纵深的弧线。在喊停的那一帧选取最接近中心的可见纸签。
export function flight(clock, count){
  const list=[]
  for(const [lane,n,period] of [[0,3,3.8],[1,3,4.4],[2,2,2.8],[3,6,4.6]]){
    for(let i=0;i<n;i++){
      const lap=clock/period+i/n+[.15,.38,.02,.1][lane]
      const f=lap-Math.floor(lap)
      const u=lane%2===0?f:1-f
      const phase=u*PI*2+i*2+lane
      const back=lane===3
      const scale=lane===2?1.48:back ? .38:1
      const width=(242+57*sin(u*PI)+24*sin(phase+clock))*scale
      const x=mix(-width*.7,1600+width*.7,u)
      const y=[293+54*sin(u*5.6-1)+17*sin(phase*2),
        492+43*sin(u*5.7+.2)+22*cos(phase),
        743-121*cos(u*PI*2)+30*sin(phase),
        375+188*sin(u*12+clock)][lane]
      const angle=.25*cos(u*6+lane)+.115*sin(clock*3+phase)
      const flip=back?2.6*sin(phase+clock*3):.39*sin(clock*3+phase)+.11
      const index=((i+[0,3,6,8][lane]+Math.floor(lap)*14)%count+count)%count
      const score=Math.hypot(x-776,(y-355)*1.5)+(lane>1?5000:0)
      list.push({x,y,w:width,angle,flip,phase:phase+clock*2.55,lane,index,i,score,
        blur:back?2.5:lane===2?2.8:0,alpha:back ? .5:lane===2 ? .8:1})
    }
  }
  return list
}

// 喊停后用短暂惯性过渡，接签点和绸端沿同一条轨迹行进。
export function catchPoint(t){
  const dip=ease(1.07,1.74,t)
  const rise=ease(1.64,2.93,t)
  return {x:mix(405-83*dip,hero.x,rise),y:mix(343+156*dip,hero.y+21,rise)-26*sin(PI*rise)}
}
export function chosen(p,t){
  const land=ease(0,.72,t)
  const contact=ease(.60,1.12,t)
  const point=catchPoint(t)
  const x=p.x+(p.lane===0?1:-1)*108*(1-Math.exp(-t*5))
  const turn=ease(1.59,2.87,t)
  const level=ease(1.12,2.84,t)
  return {...p,
    x:mix(mix(x,615,land),point.x,contact),
    y:mix(mix(p.y,335,land)-67*sin(PI*land),point.y-21,contact),
    w:mix(p.w,294,land)+(hero.size-294)*ease(1.54,hero.landedAt,t)+16*sin(PI*turn),
    flip:mix(p.flip,PI,ease(.04,.57,t))+.53*contact+(PI-.53)*turn,
    angle:mix(mix(p.angle,.14,land),-.31,contact)+.31*level+.065*sin(PI*level),
    phase:p.phase+t*3.8}
}

function cubic(a,b,c,d,x) {
  return b+.5*x*(c-a+x*(2*a-5*b+4*c-d+x*(3*(b-c)+d-a)))
}

// 控制点携带带宽，切向量决定布的法线。细褶由随时间推进的材质坐标补足。
export function ribbon(gpu,points,clock,opacity=1,offset=0,fadeTail=0) {
  if(opacity<=.001)return
  const v=gpu.verts
  const n=points.length-1
  const total=n*20
  let px=points[0][0],py=points[0][1]
  for(let j=0;j<=total;j++) {
    const u=j/total
    const i=Math.min(n-1,Math.floor(j/20)),s=j/20-i
    const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(n,i+2)]
    const x=cubic(a[0],b[0],c[0],d[0],s)
    const y=cubic(a[1],b[1],c[1],d[1],s)
    const dx=j?x-px:c[0]-x,dy=j?y-py:c[1]-y
    const width=cubic(a[2],b[2],c[2],d[2],s)*(1+.12*sin(u*27-clock*2.6)+.085*cos(u*41-clock*2))
    const r=width*.5/Math.max(.01,Math.hypot(dx,dy))
    const shear=.23*sin(u*22-clock*2)
    const wx=(-dy+dx*shear)*r,wy=(dx+dy*shear)*r
    const k=j*8
    v[k]=x-wx;v[k+1]=y-wy;v[k+2]=u;v[k+3]=0
    v[k+4]=x+wx;v[k+5]=y+wy;v[k+6]=u;v[k+7]=1
    px=x;py=y
  }
  gpu.draw(null,(total+1)*2,opacity,1,clock+offset,fadeTail)
}

export function silkPath(g,clock,t){
  const a=sin(clock*1.8),b=cos(clock*2.1),c=sin(clock*2.35+1)
  // 左侧迎签的弧线保留原来的运动方向，多余的盘旋段沿长度方向退场。
  const rolling=[
    [g.x,g.rim,18],[677,605+15*b,56],[488+33*a,533+56*c,107],
    [243,525+54*b,92],[78,515+40*c,52],[40+18*a,440+43*c,18],
    [148+48*a,381+49*c,57],[316,342+53*c,85],[686,297+39*b,105],
    [1156,217+31*b,44],[1405+27*b,261+32*a,95],[1470+36*b,332+32*a,18],
    [1353,399+33*c,94],[1004,466+52*a,149],[576,576+44*b,42],[415,657+38*c,4]
  ]
  const lift=ease(.94,2.52,t)
  const hooked=[
    [g.x,g.rim,20],[g.x-124,g.rim-44,56],[g.x-272,563,95],[mix(470,625,g.k),644,92],
    [mix(335,438,g.k),628,117],[278,540,99],[148,487,81],[28,494,67],
    [-116,568,22],[-228,599,1]
  ]
  const resting=[
    [g.x,g.rim,20],[1010,552+11*c,52],[818,642+19*a,111],[657,692+13*b,104],
    [477,709,50],[280,677+14*a,74],[138,562+16*b,119],[-6,493+28*c,139],
    [-143,553,75],[-260,635,1]
  ]
  return rolling.map((p,i)=>p.map((val,j)=>{
    const k=Math.min(i,9)
    const goal=mix(hooked[k][j],resting[k][j],lift)
    const end=i>9?(j===2?0:goal+(goal-resting[8][j])*(i-9)):goal
    return mix(val,end,ease(i>6 ? .32:0,i>6 ? 1.08:1.04,t))
  }))
}

// 接签的绸边从签下滑过，最后落到相片下方。
export function sash(g,clock,t){
  const alpha=ease(.65,1.25,t)
  if(!alpha)return
  const v=g.verts
  const end=493+440*ease(1.22,2.81,t)
  const rise=sin(PI*ease(1.1,2.81,t))
  for(let i=0;i<=96;i++){
    const u=i/96, k=i*8
    const settle=ease(1.26,2.86,t-.24*u)
    const x=mix(-172,end,u)
    const y=mix(531+61*sin(u*5.4+1)-98*u,655+66*sin(7*u-1.63)+20*u,settle)
      +sin(10*u+clock*1.9)*13-17*rise
    const width=sin(PI*u)**.73*(90+60*rise)*(1+.19*cos(u*11-clock*2.6))
    v[k]=x;v[k+1]=y;v[k+2]=u;v[k+3]=0
    v[k+4]=x;v[k+5]=y+width;v[k+6]=u;v[k+7]=1
  }
  g.draw(null,194,alpha,2,clock+2,0)
}

export function ticket(g,art,p,t=0) {
  if(p.alpha<.001)return
  const v=g.verts
  const c=cos(p.angle),s=sin(p.angle)
  const face=cos(p.flip)
  // 翻到正面时纸面已经展平，先显示金箔，接近方形时再显出照片。
  if(t>1.6&&face>0){
    const clear=ease(.81,.998,face)
    if(clear<1)g.sprite(art.foil,p.x,p.y,p.w,p.w*face,1,p.angle)
    if(clear>0)g.sprite(art.face,p.x,p.y,p.w,p.w*face,clear,p.angle)
    return
  }
  const bend=1-ease(1.27,2.11,t)
  const h=p.w*.345*face
  for(let i=0;i<=32;i++){
    const u=i/32
    const curl=sin(5.5*u+p.phase)*.039+sin(PI*u)*.026
    const y=curl*p.w*bend
    const x=(u-.5)*p.w
    for(let q=0;q<2;q++){
      const j=i*8+q*4
      const dy=y+(q-.5)*h*(1+.088*bend*cos(6*u+p.phase))
      const dx=x+(q-.5)*h*.095*bend*sin(4*u+p.phase)
      v[j]=p.x+dx*c-dy*s;v[j+1]=p.y+dx*s+dy*c
      v[j+2]=u;v[j+3]=q
    }
  }
  const back=face<0||p.lane===3
  g.draw(back?art.back:art.card(p.index),66,p.alpha,3,p.blur,p.phase)
}
