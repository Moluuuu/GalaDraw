export const qualityKey='GalaDraw.quality'
const limits={auto:[1920,1280],smooth:[1280,960],hd:[3840,1920]}

export function quality(value=localStorage.getItem(qualityKey)){
  return Object.hasOwn(limits,value)?value:'auto'
}

export function renderWidth(mode,canvas2d,physicalWidth,ceiling=Infinity){
  return Math.max(1,Math.min(Math.round(physicalWidth),limits[mode][canvas2d?1:0],ceiling))
}

// 只按连续滚动的帧耗时调整。切后台或加载纹理的单次停顿不参与判断。
export function budget(){
  let ms=0,frames=0
  return (dt,width)=>{
    if(dt<=0||dt>120){ms=frames=0;return width}
    ms+=dt
    frames++
    if(ms<1100)return width
    const slow=ms/frames>22
    ms=frames=0
    return slow&&width>960?Math.max(960,Math.round(width*.82)):width
  }
}
