import {ease,mix} from './choreography.js'

// 与 WebGL 使用同一套顶点。每一列是上下两个顶点，各有 x、y、u、v。
export function createCanvasRenderer(canvas){
  const c=canvas.getContext('2d',{alpha:false})
  if(!c)throw Error('浏览器无法创建画布，请使用其他浏览器打开')
  const verts=new Float32Array(16384)
  const {sin}=Math
  function begin(){
    c.setTransform(canvas.width/1600,0,0,canvas.height/900,0,0)
    c.globalAlpha=1
    c.fillStyle='#170303'
    c.fillRect(0,0,1600,900)
  }

  function sprite(tex,x,y,w,h,alpha=1,angle=0,mode=0,z=0){
    if(alpha<.001)return
    c.save()
    c.globalAlpha=alpha
    c.translate(x,y)
    if(angle)c.rotate(angle)
    if(mode===4){
      c.scale(1,-1)
      c.globalAlpha=alpha*.32
      c.drawImage(tex,-w/2,h/2,w,-h)
    }else c.drawImage(tex,-w/2,-h/2,w,h)
    c.restore()
  }

  function silk(count,t,fadeTail,cover=null){
    const v=verts
    let start=0,end=Math.floor((count/2-1)*Math.min(1,1.1-fadeTail))
    if(cover!==null){
      // 已经收拢的布边不再描金，避免揭面后画出悬空的弧线。
      while(start<end&&v[start*8+5]<=v[start*8+1])start++
      while(start<end&&v[end*8+5]<=v[end*8+1])end--
      if(start===end)return
    }
    const path=new Path2D()
    const edge=new Path2D()
    const other=new Path2D()
    // 退场时先收窄绸尾，避免硬切。
    for(let i=start;i<=end;i++){
      const j=i*8
      const taper=cover!==null?0:.5*ease(end-12,end,i)
      const x=mix(v[j],v[j+4],taper),y=mix(v[j+1],v[j+5],taper)
      const x2=mix(v[j+4],v[j],taper),y2=mix(v[j+5],v[j+1],taper)
      edge.lineTo(x,y)
      other.lineTo(x2,y2)
      path.lineTo(x,y)
      v[j+4]=x2
      v[j+5]=y2
    }
    for(let j=end*8;j>=start*8;j-=8)path.lineTo(v[j+4],v[j+5])
    path.closePath()
    const dye=cover===null?c.createLinearGradient(0,0,1420,610):c.createLinearGradient(0,0,480,1220)
    const opacity=cover===null ? .78:mix(.37,1,cover)
    for(let i=0;i<=24;i++){
      const k=.5+.5*sin(i*1.5-t*1.6)
      dye.addColorStop(i/24,'rgba('+Math.round(108+127*k)+','+Math.round(4+48*k)+',15,'+opacity+')')
    }
    c.fillStyle=dye
    c.fill(path)
    c.save()
    c.clip(path)
    if(cover!==null){
      const sheen=c.createLinearGradient(0,260,200,682)
      for(const [f,color] of [[0,'#ff74322e'],[.29,'#ff784012'],[.48,'#42031064'],[1,'#29011030']])
        sheen.addColorStop(f,color)
      c.fillStyle=sheen
      c.fill(path)
    }
    for(let n=0;n<7;n+=canvas.width<=1280?2:1){
      c.beginPath()
      for(let i=start;i<=end;i+=4){
        const j=i*8
        const f=.08+.14*n+.07*sin(i*.055+n*.7-t*1.6)
        c.lineTo(mix(v[j],v[j+4],f),mix(v[j+1],v[j+5],f))
      }
      c.lineWidth=[8,3,14,5,17,3,7][n]
      c.strokeStyle=['#ffb54d4d','#ff945338','#fc613132','#ff9b6433','#68001c3d','#ffaf6726','#fc5b242d'][n]
      c.stroke()
    }
    c.restore()
    if(cover!==null){
      c.globalAlpha*=.76
      c.lineWidth=8
      c.strokeStyle='#ff8d3438'
      c.stroke(edge)
    }
    c.lineWidth=cover===null?1.4:2.4
    c.strokeStyle='#ffc46cdc'
    c.stroke(edge)
    c.strokeStyle='#ff854abe'
    if(cover===null)c.stroke(other)
  }

  // 按中心线弯曲纸面，所有分段采用同一个横截面方向，避免翻转时露出接缝。
  const soft=new WeakMap()
  function paper(img,count,blur){
    const v=verts
    const strips=count/2-1
    const last=strips*8
    const axisX=v[last]+v[last+4]-v[0]-v[4], axisY=v[last+1]+v[last+5]-v[1]-v[5]
    const span=Math.hypot(axisX,axisY)
    if(span<1)return
    const nx=-axisY/span, ny=axisX/span
    let h=0
    for(let j=0;j<=last;j+=8)h+=(v[j+4]-v[j])*nx+(v[j+5]-v[j+1])*ny
    h/=strips+1
    if(Math.abs(h)<.5)return
    if(blur){
      if(!soft.has(img)){
        const mini=document.createElement('canvas')
        mini.width=96;mini.height=33
        mini.getContext('2d').drawImage(img,0,0,96,33)
        soft.set(img,mini)
      }
      img=soft.get(img)
    }
    const step=blur?8:span>340?2:4
    const src=img.width*step/strips
    for(let i=0;i<strips;i+=step){
      const a=i*8,b=(i+step)*8
      const x=(v[a]+v[a+4])*.5,y=(v[a+1]+v[a+5])*.5
      const dx=(v[b]+v[b+4])*.5-x,dy=(v[b+1]+v[b+5])*.5-y
      const overlap=b===last?0:src*1.2/Math.hypot(dx,dy)
      c.save()
      c.transform(dx/src,dy/src,nx*h/img.height,ny*h/img.height,x-nx*h*.5,y-ny*h*.5)
      c.drawImage(img,i*img.width/strips,0,src+overlap,img.height,0,0,src+overlap,img.height)
      c.restore()
    }
  }
  function draw(tex,count,alpha=1,mode=0,z=0,w=0,triangles=false){
    if(alpha<.001)return
    c.save()
    c.globalAlpha=alpha
    if(triangles){
      const v=verts
      for(let j=0;j<count*4;j+=24){
        const size=v[j+8]-v[j]
        if(size>.6)c.drawImage(tex,v[j],v[j+1],size,size)
      }
    }else if(mode===1)silk(count,z,w)
    else if(mode===2)silk(count,z,0,w)
    else if(mode===3)paper(tex,count,z)
    c.restore()
  }
  return {pixelScale:()=>Math.max(1,canvas.width/1600),texture:img=>img,begin,verts,draw,sprite}
}
