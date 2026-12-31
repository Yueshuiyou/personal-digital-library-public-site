(async()=>{
'use strict'
const {min,max,floor,ceil,abs,cos,sin,PI,sqrt,exp,hypot}=Math,clamp=(x,a=0,b=1)=>max(a,min(b,x)),TAU=PI*2
const host=document.querySelector('#winter-home'),cv=document.querySelector('#world'),c=cv.getContext('2d',{alpha:false})
const LINKS=Array.from(document.querySelectorAll('.profile a'))
const tip=document.querySelector('#room'),pause=document.querySelector('#quiet'),reset=document.querySelector('#reset')
const sky=document.querySelector('#mountains')
const sheet=()=>document.createElement('canvas'),land=sheet(),reflection=sheet(),backdrop=sheet()
const G=land.getContext('2d'),M=reflection.getContext('2d'),B=backdrop.getContext('2d')
let seed=74431
const chance=()=>((seed=seed*16807%2147483647)/2147483647)
let W,H,dpr,small,cx,cy,unit,leftEdge,Y0=3.16,dist=19.8,level=-.36
let yaw=-.172,tilt=.164,goalYaw=yaw,goalTilt=tilt
let ca,sa,cb,sb,quiet=matchMedia('(prefers-reduced-motion:reduce)').matches,drag=null,changed=true,hot=-1
let now=.85,nextLeap=0,leapX=3.42,leapZ=5.19,clock=0,task=0
let backend,world,objects=[],fishMesh,lantern,glows=[],zones=[],shoreLine
const {lights,lamps}={"lights":[[-1.07,0.8,1.77,0.75,0.88],[-1.07,0.8,2.32,0.75,0.88],[-1.07,0.8,2.87,0.75,0.88],[-0.125,7.057,1.58,0.35,0.55],[-0.375,6.92,1.58,0.35,0.55],[-0.625,6.782,1.58,0.35,0.55],[-0.875,6.645,1.58,0.35,0.55],[-1.125,6.507,1.58,0.35,0.55],[-1.375,6.37,1.58,0.35,0.55],[-1.625,6.232,1.58,0.35,0.55],[-1.875,6.095,1.58,0.35,0.55],[-2.125,5.957,1.58,0.35,0.55],[1.07,0.8,1.77,0.75,0.88],[1.07,0.8,2.32,0.75,0.88],[1.07,0.8,2.87,0.75,0.88],[0.125,7.057,1.58,0.35,0.55],[0.375,6.92,1.58,0.35,0.55],[0.625,6.782,1.58,0.35,0.55],[0.875,6.645,1.58,0.35,0.55],[1.125,6.507,1.58,0.35,0.55],[1.375,6.37,1.58,0.35,0.55],[1.625,6.232,1.58,0.35,0.55],[1.875,6.095,1.58,0.35,0.55],[2.125,5.957,1.58,0.35,0.55],[-2.76,2.108,1.415,0.36,0.46],[-2.52,2.066,1.415,0.36,0.46],[-2.28,2.038,1.415,0.36,0.46],[-2.04,2.033,1.415,0.36,0.46],[-1.8,2.051,1.415,0.36,0.46],[-1.56,2.087,1.415,0.36,0.46],[-1.32,2.101,1.415,0.36,0.46],[-1.08,2.06,1.415,0.36,0.46],[-0.84,2.036,1.415,0.36,0.46],[-0.6,2.034,1.415,0.36,0.46],[-0.36,2.055,1.415,0.36,0.46],[-0.12,2.094,1.415,0.36,0.46],[0.12,2.094,1.415,0.36,0.46],[0.36,2.055,1.415,0.36,0.46],[0.6,2.034,1.415,0.36,0.46],[0.84,2.036,1.415,0.36,0.46],[1.08,2.06,1.415,0.36,0.46],[1.32,2.101,1.415,0.36,0.46],[1.56,2.087,1.415,0.36,0.46],[1.8,2.051,1.415,0.36,0.46],[2.04,2.033,1.415,0.36,0.46],[2.28,2.038,1.415,0.36,0.46],[2.52,2.066,1.415,0.36,0.46],[2.76,2.108,1.415,0.36,0.46],[-2.76,4.058,1.415,0.36,0.46],[-2.52,4.016,1.415,0.36,0.46],[-2.28,3.988,1.415,0.36,0.46],[-2.04,3.983,1.415,0.36,0.46],[-1.8,4.001,1.415,0.36,0.46],[-1.56,4.037,1.415,0.36,0.46],[-1.32,4.051,1.415,0.36,0.46],[-1.08,4.01,1.415,0.36,0.46],[-0.84,3.986,1.415,0.36,0.46],[-0.6,3.984,1.415,0.36,0.46],[-0.36,4.005,1.415,0.36,0.46],[-0.12,4.044,1.415,0.36,0.46],[0.12,4.044,1.415,0.36,0.46],[0.36,4.005,1.415,0.36,0.46],[0.6,3.984,1.415,0.36,0.46],[0.84,3.986,1.415,0.36,0.46],[1.08,4.01,1.415,0.36,0.46],[1.32,4.051,1.415,0.36,0.46],[1.56,4.037,1.415,0.36,0.46],[1.8,4.001,1.415,0.36,0.46],[2.04,3.983,1.415,0.36,0.46],[2.28,3.988,1.415,0.36,0.46],[2.52,4.016,1.415,0.36,0.46],[2.76,4.058,1.415,0.36,0.46],[-2.241,1.79,0.56,1.03,0.56],[-0.605,1.79,0.56,1.03,0.56],[0.605,1.79,0.56,1.03,0.56],[2.241,1.79,0.56,1.03,0.56],[-2.241,3.74,0.56,1.03,0.56],[-0.605,3.74,0.56,1.03,0.56],[0.605,3.74,0.56,1.03,0.56],[2.241,3.74,0.56,1.03,0.56],[-1.029,5.69,0.56,1.03,0.56],[1.029,5.69,0.56,1.03,0.56],[0,6.62,1.39,1.21,0.7],[-0.71,5.41,0.39,1.18,0.6],[-5.53,0.633,2.82,1.12,0.92],[-3.41,0.899,2.82,1.12,0.92],[2.35,0.71,2.82,1.12,0.92],[3.94,0.799,2.82,1.12,0.92],[-14.865,0.79,14.391,1.48,0.76],[-19.514,0.79,9.24,1.48,0.76],[-21.604,0.79,2.5,1.48,0.76],[-21.071,0.79,-4.531,1.48,0.76],[-17.289,0.79,-10.335,1.48,0.76],[-13.764,0.79,-16.176,1.48,0.76],[-7.384,0.79,-18.594,1.48,0.76],[-1.037,0.79,-20.32,1.48,0.76],[5.988,0.79,-21.141,1.48,0.76],[12.334,0.79,-17.913,1.48,0.76],[16.223,0.79,-12.099,1.48,0.76],[19.379,0.79,-6.289,1.48,0.76],[21.156,0.79,0.279,1.48,0.76],[18.8,0.79,6.654,1.48,0.76]],"lamps":[[7.284,-5.289,0.789,4.096],[8.523,-7.436,0.798,4.503],[12.478,-10.964,0.89,1.392],[7.567,0.202,0.551,1.917],[7.54,2.224,1.0,5.572],[11.044,5.067,0.819,6.024],[5.77,-9.96,0.884,0.987],[11.514,-12.872,0.676,3.59],[6.609,-2.924,0.701,3.473],[8.421,-2.485,0.592,3.249],[12.971,-4.366,0.616,5.943],[16.044,3.286,0.486,5.614],[16.38,4.603,0.851,0.461],[17.833,-3.047,1.017,5.489],[9.699,-2.141,0.486,4.845],[14.482,-3.036,0.917,6.253],[14.094,-5.656,0.484,4.809],[10.766,1.721,0.492,5.206],[9.95,7.573,1.037,0.146],[7.327,3.573,0.637,4.885],[14.562,7.476,0.791,1.555],[11.642,0.464,0.857,5.961],[13.928,-1.004,0.793,0.614],[13.735,3.418,0.998,5.433],[13.763,-9.484,0.573,3.345],[6.771,-12.778,1.027,1.492],[14.591,1.031,1.065,0.594],[16.043,-9.085,0.612,1.878],[8.677,-12.171,0.697,3.849],[9.756,-6.699,0.529,5.547],[15.287,-0.171,1.032,1.122],[11.013,-1.718,0.876,4.995],[7.197,-1.074,0.575,3.085],[16.925,0.437,1.042,4.839],[15.179,-8.079,0.873,5.309],[5.775,3.94,0.787,0.053],[14.053,-7.303,0.916,2.878],[6.817,6.944,0.946,0.083],[16.863,6.172,0.592,5.921],[15.039,-4.787,0.56,1.768],[12.412,-0.889,0.582,2.359],[-4.1,6.28,1.24,1.5],[-2.4,5.12,0.86,0.31],[1.97,5.32,0.93,0.34],[4.31,6.17,1.18,0.68],[7.1,4.71,0.86,0.42],[6.23,1.19,0.82,1.11],[-0.13,6.91,0.72,0.8]]}
async function unpack(){
 if(!window.lakeChunks?.[0]||!window.lakeChunks?.[1]){
  const pending=[0,1].filter(i=>!window.lakeChunks?.[i])
  await Promise.all(pending.map(i=>new Promise((resolve,reject)=>{
   const s=document.createElement('script');s.onload=resolve;s.onerror=reject
   s.src='./snow63-'+i+'.js?retry=1';document.head.appendChild(s)
  })))
 }
 const chars=atob(window.lakeChunks.join(''));delete window.lakeChunks
 const bytes=new Uint8Array(chars.length)
 for(let i=0;i<chars.length;i++)bytes[i]=chars.charCodeAt(i)
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 const v=new DataView(await new Response(stream).arrayBuffer())
 let off=0
 const list=[]
 while(off<v.byteLength){
  const n=v.getUint32(off,true),m=v.getUint32(off+4,true);off+=8
  if(!m){
   for(let j=0;j<n;j++)waves.push(v.getInt16(off+j*2,true)/1024+.46*rand(),v.getInt16(off+2*(j+n),true)/1024+.46*rand(),chance(),chance()*TAU)
   break
  }
  const a=new Float32Array(n*6),indices=new Uint16Array(m*3)
  for(let j=0;j<6;j++){
   let prev=0
   if(j<3)for(let i=j;i<a.length;i+=6,off+=2){
    prev=(prev+v.getInt16(off,true))<<16>>16;a[i]=prev/1024
   }
   else for(let i=j;i<a.length;i+=6)a[i]=v.getUint8(off++)
  }
  for(let i=0,p=0;i<indices.length;i++,off+=2)indices[i]=p=(p+v.getUint16(off,true))&65535
  list.push({a,indices})
 }
 return list
}
function merge(items){
 const a=new Float32Array(items.reduce((s,o)=>s+o.a.length,0))
 const indices=new Uint32Array(items.reduce((s,o)=>s+o.indices.length,0))
 let start=0,j=0
 for(const item of items){
  a.set(item.a,start)
  for(const k of item.indices)indices[j++]=k+start/6
  start+=item.a.length
 }
 return {a,indices}
}
function project(x,y,z){
 const depth=z*ca-x*sa,dy=y-Y0,k=unit/(1-(depth*cb+dy*sb)/dist)
 return [cx+(x*ca+z*sa)*k,cy+(depth*sb-dy*cb)*k,k]
}
function onLake(x,y){
 const v=(y-cy)/unit,d=(Y0-level)*(cb-v*sb/dist)
 const z=(v-d)/(sb+v*cb/dist),u=(x-cx)*(1-(z*cb+(level-Y0)*sb)/dist)/unit
 return [u*ca-z*sa,u*sa+z*ca]
}
function glRenderer(){
 const surface=sheet(),gl=surface.getContext('webgl2',{antialias:true,alpha:true,failIfMajorPerformanceCaveat:true,powerPreference:'low-power'})
 if(!gl)return null
 const prog=gl.createProgram()
 const shader=(type,text)=>{
  const sh=gl.createShader(type);gl.shaderSource(sh,text);gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
  gl.attachShader(prog,sh)
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec3 p;layout(location=1) in vec3 col;
 uniform vec4 turn,view;
 uniform float flip;
 out vec3 color;out float height;
 void main(){
  float y=mix(p.y,-.72-p.y,flip)-3.16;
  float z=p.z*turn.x-p.x*turn.y;
  float d=z*turn.z+y*turn.w;
  float w=1.-d/19.8;
  vec2 screen=vec2(p.x*turn.x+p.z*turn.y,y*turn.z-z*turn.w)*view.zw;
  gl_Position=vec4(view.xy*w+screen,-.032*d,w);
  height=p.y;
  color=mix(col/255.,vec3(.49,.5,.71),.48*smoothstep(7.,29.,-z));
 }`)
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;in vec3 color;in float height;out vec4 result;
 void main(){if(height<-.359)discard;result=vec4(color,1.);}`)
 gl.linkProgram(prog)
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
 gl.useProgram(prog);gl.enable(gl.DEPTH_TEST)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,world.a,gl.STATIC_DRAW)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,world.indices,gl.STATIC_DRAW)
 for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,12*i)}
 const u=n=>gl.getUniformLocation(prog,n)
 const turn=u('turn'),view=u('view'),flip=u('flip')
 surface.addEventListener('webglcontextlost',()=>{backend=cpuRenderer();slow=true;changed=true;wake()})
 return (ctx,mirror)=>{
  if(surface.width!==land.width||surface.height!==land.height){surface.width=land.width;surface.height=land.height}
  const w=ctx.canvas.width,h=ctx.canvas.height
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform4f(turn,ca,sa,cb,sb)
  gl.uniform4f(view,cx*2/W-1,1-cy*2/H,2*unit/W,2*unit/H)
  gl.uniform1f(flip,mirror?1:0)
  gl.drawElements(gl.TRIANGLES,world.indices.length,gl.UNSIGNED_INT,0)
  ctx.clearRect(0,0,w,h);ctx.drawImage(surface,0,surface.height-h,w,h,0,0,w,h)
 }
}
// The same indexed scene can also be rasterised without WebGL. Reuse the
// colour and depth buffers and only redraw static geometry as the camera moves.
function cpuRenderer(){
 const {a,indices:I}=world,xyz=new Float32Array(a.length/2)
 let Z=new Float32Array(0),frames=[]
 return (ctx,flip)=>{
  const {width:w,height:h}=ctx.canvas,n=w*h
  if(Z.length<n)Z=new Float32Array(n)
  const slot=flip?1:0
  let picture=frames[slot]
  if(picture?.width!==w||picture.height!==h)picture=frames[slot]=ctx.createImageData(w,h)
  const out=picture.data
  out.fill(0);Z.fill(0,0,n)
  const sx=w/W,sy=h/H
  for(let i=0,j=0;i<a.length;i+=6,j+=3){
   const x=a[i],y=(flip?2*level-a[i+1]:a[i+1])-Y0,z=a[i+2],r=z*ca-x*sa
   const q=1/(1-(r*cb+y*sb)/dist)
   xyz[j]=(cx+(x*ca+z*sa)*unit*q)*sx-.5
   xyz[j+1]=(cy+(r*sb-y*cb)*unit*q)*sy-.5;xyz[j+2]=q
  }
  for(let i=0;i<I.length;i+=3){
   const A=I[i]*3,D=I[i+1]*3,E=I[i+2]*3
   const x0=xyz[A],y0=xyz[A+1],x1=xyz[D],y1=xyz[D+1],x2=xyz[E],y2=xyz[E+1]
   const xL=max(0,ceil(min(x0,x1,x2))),xR=min(w-1,floor(max(x0,x1,x2)))
   if(xL>xR)continue
   const yL=max(0,ceil(min(y0,y1,y2))),yR=min(h-1,floor(max(y0,y1,y2)))
   if(yL>yR)continue
   const ax=x1-x0,ay=y1-y0,bx=x2-x0,by=y2-y0,det=ax*by-bx*ay
   if(abs(det)<.001||xyz[A+2]<=0||xyz[D+2]<=0||xyz[E+2]<=0)continue
   const ux=by/det,vx=-ay/det,uy=-bx/det,vy=ax/det
   const k=A*2,l=D*2,m=E*2
   for(let y=yL;y<=yR;y++){
    let u=(xL-x0)*ux+(y-y0)*uy,v=(xL-x0)*vx+(y-y0)*vy
    for(let x=xL,p=y*w+x;x<=xR;x++,p++,u+=ux,v+=vx){
     const r=1-u-v;if(u<-.00003||v<-.00003||r<-.00003)continue
     const d=r*xyz[A+2]+u*xyz[D+2]+v*xyz[E+2]
     if(d<Z[p]||a[k+1]*r+a[l+1]*u+a[m+1]*v<level)continue
     Z[p]=d;const q=p*4,f=clamp((.78-d)*1.34,0,.46)
     out[q]=(r*a[k+3]+u*a[l+3]+v*a[m+3])*(1-f)+126*f
     out[q+1]=(r*a[k+4]+u*a[l+4]+v*a[m+4])*(1-f)+127*f
     out[q+2]=(r*a[k+5]+u*a[l+5]+v*a[m+5])*(1-f)+180*f
     out[q+3]=255
    }
   }
  }
  ctx.putImageData(picture,0,0)
 }
}

const rand=()=>chance()-.5,flakes=Array.from({length:185},()=>[chance(),chance(),chance(),chance()])
const shine=sheet(),mist=sheet()
for(const [tex,tint]of [[shine,'255,145,56'],[mist,'211,239,255']]){
 tex.width=tex.height=96;const b=tex.getContext('2d'),grad=b.createRadialGradient(48,48,0,48,48,48)
 for(const [r,v]of [[0,1],[.18,.57],[.51,.17],[1,0]])grad.addColorStop(r,'rgba('+tint+','+v+')')
 b.fillStyle=grad;b.fillRect(0,0,96,96)
}
function flare(ctx,x,y,size,amp,tex=shine,h=size){
 ctx.globalAlpha=clamp(amp);ctx.drawImage(tex,x-size*.5,y-h*.5,size,h);ctx.globalAlpha=1
}
function stage(){
 ca=cos(yaw);sa=sin(yaw);cb=cos(tilt);sb=sin(tilt)
 cx=W*(small?.437:.331);cy=H*(small?.407:.421)
 unit=min(H*.081,W*(small?.092:.061))*.91
 shoreLine=project(-sa*-19,level,ca*-19)[1]
 const sceneW=backdrop.width,sceneH=backdrop.height
 B.fillStyle='#101939';B.fillRect(0,0,sceneW,sceneH)
 if(sky.naturalWidth){
  const w=max(sceneW*1.22,sceneH*1.77),h=min(w*9/16,sceneH*.96)
  B.drawImage(sky,(sceneW-w)*(.44-.45*yaw),max(-.068*sceneH,shoreLine*sceneH/H-h*.515),w,h)
 }
 const g=B.createLinearGradient(0,0,0,shoreLine*sceneH/H)
 g.addColorStop(0,'#010a2452');g.addColorStop(.7,'#0b18512e');g.addColorStop(1,'#8575ab3d')
 B.fillStyle=g;B.fillRect(0,0,sceneW,sceneH)
 if(slow){
  const r=drag?.moved?.59:1
  const w=Math.round(W*dpr*r),h=Math.round(H*dpr*r)
  if(land.width!==w||land.height!==h){land.width=w;land.height=h}
 }
 backend(G,false)
 if(!slow||!drag?.moved)backend(M,true)
 glows=lights.map(([x,y,z,r,a])=>{const [u,v,k]=project(x,y,z);return [u,v,k*r,a]})
 zones=[[-2.82,.36,0,2.17],[0,.36,2.82,2.17],[-2.82,2.21,0,4.13],[0,2.21,2.82,4.13],[-1.86,4.17,1.86,6.17]].map(([l,b,r,t])=>[project(l,t,1.32),project(r,t,1.32),project(r,b,1.32),project(l,b,1.32)])
 changed=false
}
const waves=[]
function wave(x,z,t){return .032*sin(2*x+z+t*1.54)+.019*cos(2*z-t*1.21)+.012*sin(3.73*x-3.84*z+t*2.68)}
function sea(t){
 const y=max(0,shoreLine-3),g=c.createLinearGradient(0,y,0,H)
 g.addColorStop(0,'#536fbb');g.addColorStop(.18,'#225dc8');g.addColorStop(.52,'#094aa8');g.addColorStop(1,'#041747')
 c.fillStyle=g;c.fillRect(0,y,W,H-y)
 const u=reflection.width,v=reflection.height
 c.globalAlpha=slow&&drag?.moved?.23:.68
 const strip=max(2,H/138)
 for(let row=y;row<H;row+=strip){
  const p=(row-y)/(H-y),a=1+p*7
  const dx=a*(.85*sin(row*.21+t*2.15)+.44*cos(row*.149-t*1.7)+.64*sin(row*.43-t*1.6))
  const offset=a*(.4*sin(row*.32+t*2)+.55*cos(row*.17-t*1.7))
  c.drawImage(reflection,0,clamp((row+offset)/H*v,0,v-1),u,strip/H*v,dx,row,W,strip+.8)
 }
 c.globalAlpha=1
 // Sample the crests of the displaced Blender grid, in world space.
 c.save();c.beginPath();c.rect(0,y,W,H-y);c.clip()
 for(let i=0;i<waves.length;i+=4){
  const x=waves[i],z=waves[i+1],f=waves[i+2],phase=waves[i+3]
  const h=wave(x,z,t)
  if(h<-.014)continue
  const [X,Y,k]=project(x,level+h,z)
  if(X<-8||X>W+8||Y>H+4||k<0)continue
  const a=clamp((h+.01)*15),d=clamp(.4+.62*cos(phase+t*.9))
  c.globalAlpha=(.13+.61*d)*a
  c.fillStyle=f>.79?'#e0f8ff':'#65b7ff'
  c.fillRect(X,Y,max(1.4,k*(.034+.43*f*f)*a),max(.61,k*.012))
  if(a>.49&&d>.54){c.lineWidth=max(.56,k*.009);c.beginPath();c.moveTo(X,Y);c.quadraticCurveTo(X+k*.23,Y-1.74,X+k*.46,Y-.62+1.66*sin(t+phase*4));c.strokeStyle='#8ac7ff88';c.stroke()}
  if(a>.77&&d>.79&&f>.81){
   c.fillRect(X+k*.07,Y-k*.038,1,k*.092);flare(c,X+k*.07,Y,k*.28,.4,mist)
  }
 }
 c.restore()
}
function drawSolid(mesh,place,crystal=false,variant=0){
 const {a,indices}=mesh
 if(!mesh.work){
  const order=[]
  for(let i=0;i<indices.length;i+=3){
   const k=indices[i]*6,R=a[k+3],G=a[k+4],B=a[k+5]
   const rgb=(r,g,b)=>'rgb('+r+','+g+','+b+')'
   order.push([0,indices[i],indices[i+1],indices[i+2],[rgb(R,G,B),rgb(B,G*.86,R*.73),rgb(G,R,B),rgb(R,G,B)]])
  }
  mesh.work={order,p:[]}
 }
 const {order,p}=mesh.work
 for(let i=0;i<a.length;i+=6)p[i/6]=place(a[i],a[i+1],a[i+2])
 for(const f of order)f[0]=p[f[1]][2]+p[f[2]][2]+p[f[3]][2]
 order.sort((a,b)=>a[0]-b[0])
 for(const f of order){
  const A=p[f[1]],D=p[f[2]],E=p[f[3]],tint=f[4][variant]
  c.beginPath();c.moveTo(A[0],A[1]);c.lineTo(D[0],D[1]);c.lineTo(E[0],E[1]);c.closePath()
  c.fillStyle=tint;c.globalAlpha=crystal?.7:1;c.fill();c.lineWidth=crystal?.74:.48;c.strokeStyle=crystal?'#e0ffff':tint;c.stroke()
 }
 c.globalAlpha=1
}
function floatLights(t,near){
 for(const [x,z,size,phi]of lamps){
  if((z>3.88)!==near)continue
  const X=x+.065*sin(t*.52+phi),Y=level+wave(X,z,t)*.85
  const [u,v,k]=project(X,Y,z),s=size*k
  if(k<=0||u<-s||u>W+s||v>H+.5*s||v<shoreLine)continue
  const a=.84+.116*sin(phi+t*1.72)
  c.save()
  for(let i=0;i<10;i++){
   const shift=.053*sin(i*3.47+phi+t*1.91),len=(.22-.013*i)*(.92+.38*cos(i*2.37-t*1.19))
   c.fillStyle=i%3?'#ffbd66':'#fff2c1';c.globalAlpha=a*(.69-.065*i)
   c.fillRect(u+(shift-len/2)*s,v+s*(.07+i*.064),len*s,max(.78,s*.046))
  }
  c.restore()
  c.globalCompositeOperation='screen';flare(c,u,v+s*.34,s*.51,.44,shine,s*1.08);c.globalCompositeOperation='source-over'
  if(s>90){
   const angle=phi+.09*sin(t*.8),m=cos(angle),n=sin(angle)
   drawSolid(lantern,(i,j,l)=>project(X+(i*m+l*n)*size,Y+j*size,z+(l*m-i*n)*size))
  }else{
   c.save();c.translate(u,v);c.scale(s,s);c.rotate(.039*sin(t*1.21+phi))
   c.fillStyle='#482d30';c.fillRect(-.151,-.5,.302,.5)
   c.fillStyle='#ffd698';c.fillRect(-.127,-.458,.254,.409)
   c.fillStyle='#fff1c9';c.fillRect(-.112,-.413,.165,.359)
   c.fillStyle='#995235';c.fillRect(.054,-.464,.021,.415)
   c.fillStyle='#693d38';c.fillRect(-.166,-.487,.332,.037);c.restore()
  }
  c.globalCompositeOperation='screen';flare(c,u,v-s*.229,s*1.74,a,shine);flare(c,u,v-s*.22,s*.49,a,mist)
  c.globalCompositeOperation='source-over'
 }
}
function leap(t,n,x0,z0,reach,height,scale){
 const p=n?(t+8-n*(small?3.25:1.91))%7.64:(t-nextLeap)%7.64,dt=n?1.86:2.15
 if(p>=0&&p<=dt){
  const u=p/dt,theta=Math.atan2(4*height*(1-2*u),reach)
  const X=x0+u*reach,Y=level+4*height*u*(1-u)-.38
  const [x,y,k]=project(X,Y,z0)
  const sk=k
  const surf=project(X,level,z0)[1]
  c.save()
  c.beginPath();c.rect(0,0,W,surf);c.clip()
  for(let j=0;j<(n?16:30);j++){
   const [v,l,a,b]=flakes[j],q=u-v*.24
   if(q<0)continue
   const [xx,yy]=project(x0+reach*q,level+4*height*q*(1-q)-.38+(a-.5)*.31,z0+.15*b)
   c.globalAlpha=.77*(1-v);c.fillStyle='#d1f9ff';c.fillRect(xx,yy,1.35+l,1.4+l)
  }
  c.globalCompositeOperation='screen';flare(c,x,y,k*1.7,.74,mist);c.globalCompositeOperation='source-over'
  drawSolid(fishMesh,(a,b,d)=>{
   const tail=clamp(.321-a)**2
   d+=.24*tail*sin(t*9.12+4.31*a)
   b+=.057*tail*cos(t*9.12+4.31*a)
   return project(X+scale*(a*cos(theta)-b*sin(theta)),Y+scale*(a*sin(theta)+b*cos(theta)),z0+d*scale)
  },true,n)
  c.restore()
  flare(c,x,surf+max(0,surf-y)*.63,sk*.99,.45,mist,sk*.25)
 }
 for(let i=0;i<2;i++){
  const a=p-(i?dt-.14:.13)
  if(a<0||a>1.56)continue
  const xx=x0+(i?.95:.05)*reach
  const [x,y,k]=project(xx,level,z0)
  for(let j=0;j<3;j++){
   const radius=k*(.12+.73*a+.11*j)
   c.lineWidth=.91;c.beginPath();c.ellipse(x,y,radius,.18*radius,0,0,TAU)
   c.strokeStyle='rgba(184,240,255,'+(.59-.37*a)/(1+j*.44)+')';c.stroke()
  }
  const f=a*1.55
  if(f<1)for(let j=0;j<17;j++){
   const [,v,d]=flakes[j];c.fillStyle='#d4fcffe0'
   c.fillRect(x+(v-.5)*k*f*1.6,y-2.25*k*d*f*(1-f),1.75,2.1)
  }
 }
}

function snow(t){
 c.fillStyle='#effbff'
 for(const [u,v,r,f]of flakes){
  const z=r*21-10.5,x=(u-.44)*27+.28*sin(t*.71+v*5)+.41*cos(t*.39+z)
  const y=10-((v+t*(.038+f*.038))%1)*11.7
  if(z<1.6&&abs(x)<3&&y<6.2)continue
  const [X,Y,K]=project(x,y,z)
  if(X<0||X>W||Y<0||Y>H)continue
  const k=clamp(.019*K*(.57+f),.54,4)
  c.globalAlpha=.41+.42*f
  if(k>2.14)flare(c,X,Y,k*4,.58,mist)
  else {c.beginPath();c.arc(X,Y,k,0,TAU);c.fill()}
 }
 c.globalAlpha=1
 const [x,y,k]=project(-1.17,7.56,-.34)
 for(let i=0;i<14;i++){
  let p=(i/14+.29*t)%1
  flare(c,x+k*(.52*p*p+.08*sin(t*1.5+p*5)*p),y-1.5*k*p,k*(.17+p*.64),.23*(1-p),mist)
 }
}
// One small translucent bell per species. Only the filaments and transforms change.
function bell(tone,n){
 const tile=sheet();tile.width=144;tile.height=104
 const b=tile.getContext('2d')
 b.translate(72,73)
 const tint=a=>'rgba('+tone+','+a+')'
 const r=b.createRadialGradient(-22,-38,2,1,-19,61)
 r.addColorStop(0,'#efffffeb');r.addColorStop(.27,tint(.81));r.addColorStop(.78,tint(.23));r.addColorStop(1,tint(.81))
 b.lineWidth=2;b.strokeStyle='#e7ffffdc';b.fillStyle=r;b.beginPath()
 b.moveTo(-60,0);b.bezierCurveTo(-58,-78,50,-84,60,0)
 for(let i=0;i<6;i++)b.quadraticCurveTo(50-i*20,13,40-i*20,0)
 b.fill();b.stroke()
 b.lineWidth=1.55;b.strokeStyle='#eaffff94'
 for(let i=-2;i<=2;i++){
  b.beginPath();b.moveTo(0,-59);b.quadraticCurveTo(22*i,-50,20*i,0);b.stroke()
 }
 for(let i=0;i<17;i++){
  b.beginPath();b.arc(sin(i*7)*47,-16+13*cos(3*i),i%3?1.6:3,0,TAU);b.fillStyle='#fffbd2db';b.fill()
 }
 for(let i=0;i<5;i++){
  b.beginPath();b.ellipse((i-2)*14,6,7,9+cos(i+n)*6,0,0,TAU);b.fillStyle=tint(.47);b.fill()
 }
 return tile
}
const drift=['116,214,255','252,165,238','255,210,144'].map((t,i)=>[bell(t,i),t])
function skyDrift(t){
 for(let j=0;j<(small?2:3);j++){
  const [tile,tone]=drift[j],p=t*(.58+j*.085)+j*2.57
  const d=small?(j?-.324:.347):(j===0?.213:j===1?-.203:.298)
  const [x,y,k]=project((d*W/unit)+.38*sin(p*.56),Y0+H*(small?.173:j===2?.145:.251)/unit+.29*sin(p),-1.7-j*.74)
  const s=min(k*(j===0?.97:j===1?.697:.566),W*.118)
  if(x<0||x>W*.75&&!small||x>W)continue
  c.save();c.translate(x,y);c.rotate(.21*sin(p*.88)+.18*cos(p*.61))
  c.globalCompositeOperation='screen'
  flare(c,0,-s*.1,s*2.7,.24,mist)
  c.scale(s/120,s/120)
  const beat=sin(p*3)
  for(let i=-4;i<=4;i++){
   const a=i*10,L=91+32*cos(i*2.37+j)+10*beat
   c.beginPath();c.moveTo(a,1)
   for(let m=1;m<=6;m++){
    const u=m/6,v=p*3.5+i*.9-u*7
    c.lineTo(a+u*(i*4+22*sin(p+u*3))+11*sin(v)*u,L*u)
   }
   c.lineWidth=i%2?1.59:4.2;c.strokeStyle=i%2?'#fafbffe7':'rgba('+tone+',.61)';c.stroke()
  }
  c.scale(1+.095*beat,1-.085*beat);c.drawImage(tile,-72,-73)
  c.restore()
 }
}
function draw(t){
 c.drawImage(backdrop,0,0,W,H)
 skyDrift(t);sea(t);floatLights(t,false)
 if(!small)leap(t,2,5.5,1.6,2.47,1.33,.56)
 c.drawImage(land,0,0,W,H)
 c.globalCompositeOperation='screen'
 for(const [x,y,r,a] of glows)if(x>=0&&y>=0&&x<W&&y<H){
  flare(c,x,y,r*1.32,a*(.91+.09*sin(t*2+x)),shine)
  if(r>unit*1.4)flare(c,x,y,r*.23,a,mist)
 }
 c.globalCompositeOperation='source-over'
 floatLights(t,true)
 leap(t,0,leapX,leapZ,small?1.88:3.04,small?1.04:1.57,small?.58:.8)
 leap(t,1,small?-1.91:-3.04,5.83,small?1.98:2.62,1.44,small?.44:.56)
 if(!small)leap(t,3,.28,5.54,2.35,1.23,.49)
 snow(t)
}
let slow=false
function resize(){
 W=host.clientWidth;H=host.clientHeight
 if(!W||!H)return
 small=W<760||W/H<1.07
 dpr=min(max(1.23,devicePixelRatio||1),1.45,sqrt((slow?964000:1470000)/(W*H)))
 for(const surf of [cv,land,backdrop,reflection]){
  const k=surf===reflection?.42:surf===backdrop?.83:1
  surf.width=Math.round(W*dpr*k);surf.height=Math.round(H*dpr*k)
 }
 c.setTransform(cv.width/W,0,0,cv.height/H,0,0)
 changed=true;wake()
}
function wake(){if(!task&&!document.hidden)task=requestAnimationFrame(tick)}
function tick(ms){
 task=0;if(document.hidden||!W)return
 const step=ms-clock
 if(step<((drag||changed)?(slow?41:21):(slow?46:38))){wake();return}
 const dt=clamp(step,0,90)
 clock=ms
 if(!quiet)now+=dt*.001
 const a=quiet||drag||slow?1:1-exp(-.012*dt)
 if(abs(goalYaw-yaw)+abs(goalTilt-tilt)>.00065){
  yaw+=(goalYaw-yaw)*a;tilt+=(goalTilt-tilt)*a;changed=true
 }
 if(changed)stage()
 draw(now);cv.classList.add('live')
 if(!quiet||changed)wake()
}
function at(e){const b=cv.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
function hit(x,y){
 return zones.findIndex(p=>{
  let side=false
  for(let i=0,j=3;i<4;j=i++){
   const [a,b]=p[i],[d,f]=p[j]
   if((b>y)!==(f>y)&&x<(d-a)*(y-b)/(f-b)+a)side=!side
  }
  return side
 })
}
function mark(i,e){
 hot=i
 LINKS.forEach((a,j)=>a.classList.toggle('active',j===i))
 cv.style.cursor=drag?'grabbing':i>=0?'pointer':'grab'
 tip.hidden=i<0||!e||e.pointerType==='touch'
 if(!tip.hidden){tip.textContent=LINKS[i].textContent;tip.style.left=clamp(e.clientX,55,innerWidth-55)+'px';tip.style.top=max(56,e.clientY)+'px'}
}
function release(){
 drag=null;mark(-1);changed=true;wake()
}
function defaults(){
 goalYaw=-.172;goalTilt=.164
 leapX=small?1.63:3.42;leapZ=5.19;nextLeap=now-.3
 release()
}
function controls(){
 pause.onclick=()=>{quiet=!quiet;decorate();wake()}
 function decorate(){pause.classList.toggle('paused',quiet);pause.setAttribute('aria-label',quiet?'播放场景动画':'暂停场景动画');pause.title=pause.getAttribute('aria-label')}
 decorate();reset.onclick=defaults
 cv.onpointerdown=e=>{
  if(!e.isPrimary||e.button)return
  const [x,y]=at(e);drag={x,y,yaw,tilt,moved:false}
  cv.setPointerCapture(e.pointerId);mark(-1)
 }
 cv.onpointermove=e=>{
  if(!e.isPrimary)return
  const [x,y]=at(e)
  if(!drag){if(e.pointerType!=='touch')mark(hit(x,y),e);return}
  const dx=x-drag.x,dy=y-drag.y
  if(!drag.moved&&hypot(dx,dy)<5)return
  drag.moved=true
  goalYaw=clamp(drag.yaw+dx*1.97/W,-.84,.76)
  goalTilt=clamp(drag.tilt+dy*.64/H,.066,.397)
  changed=true;wake()
 }
 cv.onpointerup=e=>{
  if(!drag||!e.isPrimary)return
  const tap=!drag.moved;release()
  if(!tap)return
  const [x,y]=at(e),room=hit(x,y)
  if(room>=0){LINKS[room].click();return}
  const [wx,wz]=onLake(x,y)
  if(y>shoreLine&&!quiet){
   leapX=small?1.63:3.42;leapZ=5.19
   if(wz>4.22&&wz<7.6){leapX=clamp(wx-(small?1.11:1.51),-4.9,small?1.4:7);leapZ=wz}
   else if(wx>5.4&&wz>0){leapX=max(5.25,wx-1.14);leapZ=wz}
   nextLeap=now;wake()
  }
 }
 cv.onpointercancel=release;cv.onpointerleave=()=>{if(!drag)mark(-1)}
 cv.onkeydown=e=>{
  const acts={ArrowLeft:()=>goalYaw=clamp(goalYaw-.113,-.84,.76),ArrowRight:()=>goalYaw=clamp(goalYaw+.113,-.84,.76),ArrowUp:()=>goalTilt=clamp(goalTilt+.047,.066,.397),ArrowDown:()=>goalTilt=clamp(goalTilt-.047,.066,.397)}
  if(acts[e.key]){e.preventDefault();acts[e.key]();wake()}
  else if(e.key==='Home')defaults()
 }
 addEventListener('pageshow',e=>{if(e.persisted)release()})
 document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(task);task=0;if(!document.hidden)wake()})
 addEventListener('resize',resize)
 if(window.ResizeObserver)new ResizeObserver(resize).observe(host)
}
try{
 objects=await unpack()
 fishMesh=objects.pop();lantern=objects.pop()
 world=merge(objects);objects.length=0
 try{backend=glRenderer()}catch{}
 if(!backend){backend=cpuRenderer();slow=true}
 cv.dataset.mode=slow?'cpu':'gpu'
 sky.decode().then(()=>{changed=true;wake()}).catch(()=>{})
 controls();resize()
 if(small)leapX=1.63
 host.classList.add('ready')
}catch(error){
 console.error(error)
 host.classList.add('basic');tip.textContent='场景加载未完成，可用分区链接进入房间';tip.hidden=false;tip.style.cssText='left:50%;top:60px;max-width:85vw;white-space:normal'
}
})()