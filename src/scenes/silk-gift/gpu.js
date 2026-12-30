// 所有坐标以 1600 × 900 为基准。条带的两条边独立运动，纹理和高光跟随经纬坐标。
const vertex = `#version 300 es
layout(location=0) in vec4 point;
out vec2 uv;
void main(){
  gl_Position=vec4(point.x/800.-1.,1.-point.y/450.,0.,1.);
  uv=point.zw;
}`

const fragment = `#version 300 es
precision highp float;
uniform sampler2D tex;
uniform vec4 opts; // 类型，不透明度，时间或模糊量，参数
in vec2 uv;
out vec4 outColor;

vec4 silk(vec2 st, float t) {
  float u=st.x, v=st.y;
  float fold = u*17.-t*1.3;
  float w=v+.105*sin(fold+v*3.)+.045*cos(u*32.-t*1.9-v*4.);
  float thread=sin(218.*w+sin(50.*u)*.35)*(1.-smoothstep(.006,.018,fwidth(w)));
  float a=sin(w*5.3+2.*sin(12.*u-t))*.53
         +sin(w*11.7+u*10.-t*.9)*.25+sin(w*29.+fold)*.055;
  float spec=pow(max(.0,1.-abs(a-.23)),4.);
  float turn=.52+.48*sin(fold+w*2.);
  float d=min(v,1.-v);
  float crease=sin(w*15.+u*30.-t*1.6+sin(w*6.))*.13;
  crease+=.105*sin(28.*w+5.*sin(u*17.-t*1.65)+u*31.);
  float lit=turn*.33+.38*a+.24*spec+.16+crease;
  vec3 c=mix(vec3(.215,.005,.024),vec3(.97,.099,.048),clamp(lit,0.,1.));
  c+=vec3(.34,.20,.115)*(spec*turn*turn+.035*thread);
  float hot=pow(.5+.5*sin(31.*u+v*2.-t*2.),5.);
  float edge=exp(-d*20.);
  c+=vec3(.72,.35,.097)*edge*(.76+hot);
  float trim=1.-smoothstep(.009,.018+min(fwidth(v),.04),d);
  c=mix(c,vec3(1.,.52,.169)+hot*vec3(.2,.48,.57),trim*.98);
  float alpha=clamp(.36+.36*turn+.14*spec+edge*.56,0.,1.);
  return vec4(c,alpha);
}
void main() {
  int mode=int(opts.x);
  if(mode==1){
    outColor=silk(uv, opts.z);
    float tail=1.-smoothstep(1.-opts.w,1.12-opts.w,uv.x);
    outColor.a*=opts.y*tail*smoothstep(0.,.035,uv.x)*smoothstep(0.,.037,1.-uv.x);
    return;
  }
  if(mode==2){
    float u=uv.x, v=uv.y, t=opts.z;
    // 经纬纹沿长边流动，折起的地方只留一条窄亮边，绸尾逐渐透光。
    float wave=sin(6.*u-1.26*t+v*1.9);
    float warp=v+.118*wave+.048*sin(11.*u-2.1*t+v*4.)+.16*u;
    float h=warp+.012*sin(16.*warp+8.*u-t);
    float broad=.5+.5*cos(13.*h+2.*sin(4.*u-t));
    float ridge=pow(broad,9.);
    float fine=pow(.5+.5*sin(37.*warp-5.*u+sin(t+9.*u)),6.);
    float fiber=sin(480.*warp+1.6*sin(43.*u-t))*(1.-smoothstep(.002,.007,fwidth(warp)));
    float flick=sin(97.*warp+2.*sin(u*37.+v*9.-t)+sin(19.*v-t*1.1));
    float glisten=pow(.5+.5*flick,7.)*(1.-smoothstep(.009,.024,fwidth(warp)));
    float light=.5+.5*sin(6.*u-2.*v-t*1.5);
    float hem=v/max(.0001,fwidth(v));
    float rim=exp(-hem*.104);
    vec3 c=vec3(.21,.004,.018)+vec3(.465,.033,.023)*(.34*light+.66*broad);
    c+=vec3(.56,.23,.123)*(.28*fine+.068*fiber+.14*glisten+ridge*(.36+.64*light));
    c+=vec3(1.,.51,.19)*rim*(.58+.42*light);
    c=mix(c,vec3(1.,.81,.47),1.-smoothstep(.24,1.63,hem));
    float sheer=(.34+.32*broad+.17*fine+.14*light+.51*rim)
      *(1.-smoothstep(.72,1.,v))*(1.-smoothstep(.63,1.,u)*.79);
    float opacity=mix(min(1.,sheer),1.,opts.w*(1.-smoothstep(.78,.99,v))*(1.-smoothstep(.71,.94,u)));
    outColor=vec4(c,opts.y*opacity*smoothstep(.0,.11,u));
    return;
  }
  vec4 col=texture(tex,uv,opts.z);
  if(mode==3){
    float curl=sin(uv.x*6.283+opts.w);
    col.rgb*=.91+.16*curl+.035*sin(uv.y*3.14);
  }
  if(mode==4) col.a*=pow(1.-uv.y,3.);
  outColor=vec4(col.rgb,col.a*opts.y);
}`

export function createRenderer(canvas) {
  const g=canvas.getContext('webgl2',{alpha:false, antialias:true, depth:false, powerPreference:'high-performance'})
  if (!g) throw Error('请使用启用了硬件加速的 Chrome 或 Edge 浏览器')
  const program=g.createProgram()
  function shader(type,code) {
    const s=g.createShader(type)
    g.shaderSource(s,code)
    g.compileShader(s)
    if(!g.getShaderParameter(s,g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(s))
    g.attachShader(program,s)
  }
  shader(g.VERTEX_SHADER,vertex)
  shader(g.FRAGMENT_SHADER,fragment)
  g.linkProgram(program)
  if(!g.getProgramParameter(program,g.LINK_STATUS)) throw Error(g.getProgramInfoLog(program))
  g.useProgram(program)
  const opt=g.getUniformLocation(program,'opts')
  const buffer=g.createBuffer()
  g.bindBuffer(g.ARRAY_BUFFER,buffer)
  g.bufferData(g.ARRAY_BUFFER,65536,g.DYNAMIC_DRAW)
  g.enableVertexAttribArray(0)
  g.vertexAttribPointer(0,4,g.FLOAT,false,0,0)
  g.enable(g.BLEND)
  g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA)
  function texture(source) {
    const id=g.createTexture()
    g.bindTexture(g.TEXTURE_2D,id)
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,source)
    g.generateMipmap(g.TEXTURE_2D)
    for (const p of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D,p,g.CLAMP_TO_EDGE)
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
    return id
  }
  const verts=new Float32Array(16384)
  function draw(tex,count,a=1,mode=0,z=0,w=0,triangles=false) {
    if(a<=.001) return
    if(tex) g.bindTexture(g.TEXTURE_2D,tex)
    g.uniform4f(opt,mode,a,z,w)
    g.bufferSubData(g.ARRAY_BUFFER,0,verts,0,count*4)
    g.drawArrays(triangles?g.TRIANGLES:g.TRIANGLE_STRIP,0,count)
  }
  function sprite(tex,x,y,w,h,a=1,r=0,mode=0,z=0) {
    if(a<=.001) return
    const c=Math.cos(r),s=Math.sin(r)
    for(let i=0;i<4;i++){
      const u=i>>1,v=i%2, px=(u-.5)*w, py=(v-.5)*h
      verts[i*4]=x+c*px-s*py
      verts[i*4+1]=y+s*px+c*py
      verts[i*4+2]=u
      verts[i*4+3]=v
    }
    draw(tex,4,a,mode,z)
  }
  function begin(){
    g.viewport(0,0,canvas.width,canvas.height)
    g.clear(g.COLOR_BUFFER_BIT)
  }
  return {pixelScale:()=>Math.max(1,canvas.width/1600), texture, release:id=>g.deleteTexture(id), sprite, begin, draw, verts}
}
