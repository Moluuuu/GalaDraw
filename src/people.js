// CSV 支持引号转义、字段内换行与 Excel 导出的 UTF-8 BOM。
export function csvRows(text){
  const rows=[]
  let row=[],cell='',quoted=false
  for(let i=0;i<text.length;i++){
    const ch=text[i]
    if(ch==='"'){
      if(quoted&&text[i+1]==='"'){cell+='"';i++}
      else quoted=!quoted
    }else if(!quoted&&(ch===','||ch==='\n'||ch==='\r')){
      row.push(cell)
      cell=''
      if(ch!==','){
        rows.push(row)
        row=[]
        if(ch==='\r'&&text[i+1]==='\n')i++
      }
    }else cell+=ch
  }
  if(quoted)throw Error('CSV 引号未闭合')
  rows.push([...row,cell])
  return rows
}

// 仅解包工作簿、关系表、共享字符串及首张工作表，不解包其他 Excel 附件。
async function xlsxRows(file){
  const data=await file.arrayBuffer()
  const v=new DataView(data)
  const u16=i=>v.getUint16(i,true), u32=i=>v.getUint32(i,true)
  const decode=new TextDecoder()
  let end=data.byteLength-22
  while(end>=0&&end>=data.byteLength-65557&&u32(end)!==0x06054b50)end--
  if(end<0||u32(end)!==0x06054b50)throw Error('请使用未加密的 .xlsx 文件')
  const entries=new Map()
  let p=u32(end+16)
  for(let n=u16(end+10);n>0;n--){
    if(u32(p)!==0x02014b50)throw Error('工作簿目录无效')
    const len=u16(p+28)
    const name=decode.decode(new Uint8Array(data,p+46,len))
    entries.set(name,{method:u16(p+10),size:u32(p+20),offset:u32(p+42)})
    p+=46+len+u16(p+30)+u16(p+32)
  }
  async function xml(key){
    const item=entries.get(key)
    if(!item)throw Error('工作簿缺少 '+key)
    const {offset,method,size}=item
    if(![0,8].includes(method)||u32(offset)!==0x04034b50)throw Error('不支持的工作簿格式')
    const start=offset+30+u16(offset+26)+u16(offset+28)
    let stream=file.slice(start,start+size).stream()
    if(method===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'))
    const reader=stream.getReader()
    let bytes=0
    const chunks=[]
    while(true){
      const {done,value}=await reader.read()
      if(done)break
      bytes+=value.byteLength
      if(bytes>32*1024*1024){await reader.cancel();throw Error('工作表过大，请拆分导入')}
      chunks.push(value)
    }
    const text=await new Blob(chunks).text()
    if(/<!DOCTYPE/i.test(text))throw Error('工作表结构无效')
    const doc=new DOMParser().parseFromString(text,'application/xml')
    if(doc.querySelector('parsererror'))throw Error('工作表读取失败')
    return doc
  }
  const sheet=(await xml('xl/workbook.xml')).querySelector('sheet')
  if(!sheet)throw Error('工作簿中没有工作表')
  const links=(await xml('xl/_rels/workbook.xml.rels')).querySelectorAll('Relationship')
  const link=[...links].find(row=>row.getAttribute('Id')===sheet.getAttribute('r:id'))
  const path=new URL(link?.getAttribute('Target')||'worksheets/sheet1.xml','https://local/xl/').pathname.slice(1)
  const strings=entries.has('xl/sharedStrings.xml')?
    [...(await xml('xl/sharedStrings.xml')).querySelectorAll('si')].map(s=>s.textContent):[]
  const doc=await xml(path)
  return [...doc.querySelectorAll('sheetData row')].map(row=>{
    const cols=[]
    for(const c of row.querySelectorAll('c')){
      const type=c.getAttribute('t')
      const col=c.getAttribute('r')?.match(/^[A-Z]+/)?.[0]
      const index=col?[...col].reduce((n,a)=>n*26+a.charCodeAt(0)-64,0)-1:cols.length
      const val=c.querySelector('v')?.textContent??''
      if(index<16384)cols[index]=type==='s'?strings[Number(val)]:type==='inlineStr'?c.querySelector('is')?.textContent:val
    }
    return cols
  })
}

export function toPeople(rows){
  const filled=rows.filter(row=>row.some(value=>value?.trim()))
  const header=filled.shift()?.map(s=>s?.trim().toLowerCase())??[]
  const col=(...names)=>header.findIndex(name=>names.includes(name))
  const id=col('员工编号','编号','工号','id','userid')
  const name=col('姓名','名字','name')
  const department=col('部门','department')
  const photo=col('头像文件名','头像','avatar')
  if(id<0||name<0)throw Error('表头需包含员工编号和姓名')
  const seen=new Set()
  if(!filled.length)throw Error('名单为空')
  return filled.map((row,i)=>{
    const key=row[id]?.trim(),label=row[name]?.trim()
    if(!key||!label)throw Error('第 '+(i+2)+' 行缺少编号或姓名')
    if(seen.has(key))throw Error('文件中有重复编号 '+key)
    seen.add(key)
    return {id:key,name:label,department:row[department]?.trim()||'',photo:row[photo]?.trim()||''}
  })
}

export async function readPeople(file){
  if(/\.xlsx$/i.test(file.name))return toPeople(await xlsxRows(file))
  if(!/\.csv$/i.test(file.name))throw Error('请选择 XLSX 或 CSV 文件')
  const data=await file.arrayBuffer()
  let text
  try{text=new TextDecoder('utf-8',{fatal:true}).decode(data)}
  catch{text=new TextDecoder('gb18030').decode(data)}
  return toPeople(csvRows(text))
}

export function combinePeople(existing,incoming){
  const people=new Map(existing.map(row=>[row.id,row]))
  let updated=0
  for(const row of incoming){
    const old=people.get(row.id)
    if(old)updated++
    people.set(row.id,{...old,...row})
  }
  return {people:[...people.values()],updated,added:incoming.length-updated}
}
