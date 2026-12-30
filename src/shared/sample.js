import {assetUrl} from './asset-url.js'

// 仅首次启动时写入。修改配置后使用新的活动编号，旧场次及结果仍保留。
export const names='周宁 林晓 陈雨晴 许晨 沈一帆 赵远 白薇 孙悦 江月 李云舒 徐皓 杨帆 谢婉秋 宋安 唐雅 周明 何一诺 郭乐 苏萱 程向阳 陈嘉 周子文 沈青 方晨 林知夏 张凡 王泽宇 孟可 许念安 李南'.split(' ')

export const sample={
  id:'silk-gift-01',
  title:'年会抽奖',
  allowRepeat:false,
  people:names.map((name,i)=>({id:'P'+(i+1),name,avatar:i===2?'portrait.png':null})),
  prizes:[{id:'camera',name:'微单相机',image:'camera.png',quantity:5,batchSize:2}]
}

// 独立的虚构活动，与默认示例分开保存。
export const showcase={
  id:'silk-gallery-01',title:'流金之夜',people:sample.people,
  prizes:[
    {id:'bag',name:'旅行背包',quantity:2,group:'first'},
    {id:'cup',name:'真空保温杯',quantity:3,group:'first'},
    {id:'speaker',name:'蓝牙音箱',quantity:1,group:'first'},
    {id:'gift',name:'新年礼盒',quantity:20,batchSize:20},
    {id:'camera',name:'微单相机',image:'camera.png',quantity:1}
  ]
}

/** @param {import('../core/model').EventConfig} [config] */
export async function openSample(store,config=sample){
  const saved=await store.load(config.id)
  if(saved)return saved
  const keys=new Set([...config.people.map(p=>p.avatar),...config.prizes.map(p=>p.image)].filter(Boolean))
  const assets=new Map()
  await Promise.all([...keys].map(async key=>{
    const response=await fetch(assetUrl(key))
    if(!response.ok)throw Error('无法加载素材 '+key)
    assets.set(key,await response.blob())
  }))
  return store.initialize(config,assets)
}
