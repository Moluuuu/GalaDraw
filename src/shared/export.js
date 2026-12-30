export function matching(rows,query='',prize=''){
  const needle=query.trim().toLowerCase()
  return rows.filter(({person,prize:item})=>(!prize||item.id===prize)&&
    [person.name,person.id,person.department,item.name].join(' ').toLowerCase().includes(needle))
}

function cell(value){
  const text=String(value??'')
  // 引号只负责 CSV 分列，公式前缀另行处理。
  // eslint-disable-next-line no-control-regex -- 控制字符可能被电子表格忽略，仍需检测其后的公式前缀。
  return '"'+(/^[\s\u0000-\u001f]*[=+@\-＝＋＠－]/u.test(text)?"'":"")+text.replaceAll('"','""')+'"'
}

export function financial(rows){
  const lines=rows.map(({person,prize,drawnAt})=>[
    person.id,person.name,person.department,prize.name,new Date(drawnAt).toLocaleString('zh-CN',{hour12:false})
  ].map(cell).join(','))
  return new Blob(['\uFEFF员工编号,姓名,部门,奖品,开奖时间\r\n',lines.join('\r\n')],{type:'text/csv;charset=utf-8'})
}

const width=1240,limit=12000,top=306,bottom=108
export function posterPages(rows){
  const groups=new Map()
  for(const row of rows){
    if(!groups.has(row.prize.id))groups.set(row.prize.id,[])
    groups.get(row.prize.id).push(row)
  }
  const pages=[]
  for(const group of groups.values()){
    let offset=0
    while(offset<group.length){
      let page=pages.at(-1)
      if(!page||page.height+238>limit){
        page={height:top+bottom,blocks:[]}
        pages.push(page)
      }
      const capacity=3*Math.floor((limit-page.height-104)/134)
      const items=group.slice(offset,offset+capacity)
      page.blocks.push({prize:group[0].prize,items,y:page.height-bottom})
      page.height+=104+134*Math.ceil(items.length/3)
      offset+=items.length
    }
  }
  return pages
}

export async function poster(event,page,asset,departments){
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=page.height
  const c=canvas.getContext('2d')
  const box=(x,y,w,h,r,color)=>{
    c.fillStyle=color
    c.beginPath()
    c.roundRect(x,y,w,h,r)
    c.fill()
  }
  const label=(value,x,y,size,color,max,center=false,weight=600)=>{
    c.fillStyle=color
    c.font=weight+' '+size+'px "Microsoft YaHei",sans-serif'
    c.textAlign=center?'center':'left'
    c.textBaseline='middle'
    c.fillText(value,x,y,max)
  }
  const gold='#ffe3a8',wine='#821c26'
  box(0,0,width,page.height,0,'#510c16')
  const bg=c.createRadialGradient(620,0,28,620,0,750)
  bg.addColorStop(0,'#ae4a27')
  bg.addColorStop(1,'#510c16')
  box(30,30,width-60,page.height-60,27,'#cb9157')
  box(32,32,width-64,page.height-64,25,bg)
  label(event.title,620,96,35,gold,1000,true,500)
  label('荣 耀 榜',620,199,89,'#fff0cc',850,true)
  for(const x of [180,863])box(x,195,197,2,1,gold)
  for(const {items,y,prize} of page.blocks){
    const h=78+134*Math.ceil(items.length/3)
    box(62,y,1116,h,16,'#fff5df')
    box(62,y,1116,78,[16,16,0,0],'#eed0a0')
    label(prize.name,99,y+41,36,'#671622',906)
    label(items.length+' 份',1085,y+41,26,'#874620',132,true)
    for(const [i,{person}] of items.entries()){
      const x=145+(i%3)*364+Math.max(0,3-items.length)*182,cy=y+145+134*Math.floor(i/3)
      const dep=departments&&person.department
      box(x-46,cy-46,92,92,15,wine)
      let bitmap
      if(person.avatar){
        const file=await asset(person.avatar)
        if(file)try{bitmap=await createImageBitmap(file)}
        catch(error){console.warn('海报头像解码失败，改用姓名首字',error)}
      }
      if(bitmap){
        const size=Math.min(bitmap.width,bitmap.height)
        c.save()
        c.clip()
        c.drawImage(bitmap,(bitmap.width-size)/2,(bitmap.height-size)/2,size,size,x-46,cy-46,92,92)
        c.restore()
        bitmap.close()
      }else label(Array.from(person.name)[0],x,cy+2,49,gold,80,true)
      label(person.name,x+64,cy+(dep?-18:2),34,'#421a1e',194)
      if(dep)label(dep,x+64,cy+25,22,'#87503d',211,false,400)
    }
  }
  label('恭 喜 以 上 获 奖 同 事',620,page.height-79,26,gold,960,true,400)
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>{
    canvas.width=canvas.height=0
    if(blob)resolve(blob)
    else reject(Error('海报生成失败，请按奖品筛选后重试'))
  },'image/png'))
}
