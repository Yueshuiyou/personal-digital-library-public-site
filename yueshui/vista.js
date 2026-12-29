// A perspective landscape and its mirrored camera. The two passes are cached only while the camera is still.
(()=>{
const canvas=document.querySelector('#winter-world')
if(!canvas)return
const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:true})
if(!gl)return
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const {sin,cos,abs,PI,min,max,pow,exp,sqrt}=Math
const clamp=v=>min(1,max(0,v)),ease=x=>clamp(x)**2*(3-2*clamp(x))
let seed=98417
const random=()=>((seed=seed*16807%2147483647)/2147483647)
const lut=new Float32Array(65536)
for(let i=0;i<lut.length;i++)lut[i]=random()
const n=(x,y)=>lut[(x&255)|((y&255)<<8)]
function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y),u=ease(x-i),v=ease(y-j)
 return (n(i,j)*(1-u)+n(i+1,j)*u)*(1-v)+(n(i,j+1)*(1-u)+n(i+1,j+1)*u)*v
}
const VS='attribute vec2 pt;varying vec2 uv;void main(){uv=pt*.5+.5;gl_Position=vec4(pt,0.,1.);}'
function program(vertex,fragment){
 const p=gl.createProgram()
 for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,code);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(p,shader)
 }
 gl.linkProgram(p)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 const names={}
 const u=name=>names[name]||(names[name]=gl.getUniformLocation(p,name))
 return {p,u}
}
function buffer(data,type=gl.ARRAY_BUFFER,usage=gl.STATIC_DRAW){
 const b=gl.createBuffer();gl.bindBuffer(type,b);gl.bufferData(type,data,usage);return b
}
const square=buffer(new Float32Array([-1,-1,3,-1,-1,3]))
function attribute(pass,name,size,stride,offset){
 const i=gl.getAttribLocation(pass.p,name)
 if(i>=0){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,stride*4,offset*4)}
}
function texture(){
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t)
 for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR)
 for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE)
 return t
}
const pattern=texture()
const randomMap=Uint8Array.from({length:256*256*4},()=>random()*255)
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,randomMap)
for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.REPEAT)
function target(){
 const tex=texture(),depth=gl.createRenderbuffer(),fbo=gl.createFramebuffer()
 return {tex,fbo,resize(w,h){
  gl.bindTexture(gl.TEXTURE_2D,tex)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
  gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
  gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('无法创建反射缓冲')
 }}
}
const land=target(),reflection=target()
function sampler(pass,name,idx,tex){
 gl.activeTexture(gl.TEXTURE0+idx);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(pass.u(name),idx)
}
const uniforms=`
 precision highp float;
 varying vec2 uv;
 uniform vec4 cam;
 uniform float aspect,mirror,t,travel;
 uniform sampler2D noiseTex;
 float N(vec2 p){return texture2D(noiseTex,p/256.).x;}
 float sq(float a){return a*a;}
 float fbm(vec2 p){
  mat2 m=mat2(1.66,1.28,-1.28,1.66);
  return .52*N(p)+.26*N(m*p)+.13*N(m*m*p)+.068*N(m*m*m*p)+.04*N(m*m*m*m*p);
 }
`
const sky=program(VS,uniforms+`
void main(){
 vec2 u=vec2(uv.x,(uv.y-cam.w)*mirror+cam.w);
 vec2 p=vec2((u.x-.5)*aspect,u.y-cam.w);
 vec2 ray=vec2(p.x,p.y);
 float high=smoothstep(-.07,.61,p.y);
 vec3 c=mix(vec3(.51,.697,.826),vec3(.014,.047,.157),pow(high,.43));
 float nx=p.x+.45*travel;
 float pale=exp(-3.8*abs(p.y-.24-.08*sin(4.*nx)));
 float curtain=.28+.052*sin(nx*5.8)+.095*sin(nx*2.6)+.032*fbm(vec2(nx*12.,3.));
 float light=exp(-11.*abs(p.y-curtain))*smoothstep(curtain-.03,curtain+.03,p.y);
 c+=vec3(.005,.135,.161)*pale*fbm(vec2(nx*8.,p.y*2.));
 c+=vec3(.035,.23,.208)*light*(.45+fbm(vec2(nx*182.,p.y*2.))*.78);
 float haze=fbm(vec2(p.x*3.,p.y*14.));
 float wisp=fbm(vec2(p.x*9.,p.y*67.)+3.*haze);
 c+=vec3(.145,.168,.21)*smoothstep(.46,.78,wisp)*(.73-.42*high);
 vec2 stars=ray*181.;
 vec2 ofs=texture2D(noiseTex,(floor(stars)+.5)/256.).xy;
 c+=vec3(.74,.89,1.)*smoothstep(.958,1.,ofs.x)*exp(-320.*dot(fract(stars)-.5,fract(stars)-.5))*high;
 vec2 moon=vec2(-min(.66,.38*aspect),.435);
 float d=length(p-moon);
 c+=vec3(.2,.33,.45)*exp(-7.*d)+vec3(.52,.53,.56)*exp(-26.*d);
 c=mix(c,vec3(1.08,1.04,.976)*(.8+.32*fbm((p-moon)*106.)),1.-smoothstep(.04,.042,d));
 gl_FragColor=vec4(c,1.);
}`)
const scenery=program(`
 attribute vec3 point,paint;
 uniform vec4 cam;
 uniform float aspect,mirror;
 varying vec3 tint,pos;
 void main(){
  vec3 r=point-cam.xyz;
  tint=paint;pos=point;
  float up=mirror*point.y-cam.y;
  gl_Position=vec4(r.x*2.05/aspect,up*2.05+(cam.w*2.-1.)*r.z,r.z*.995-1.08,r.z);
 }`,`
 precision highp float;
 varying vec3 tint,pos;
 uniform vec4 cam;
 uniform sampler2D noiseTex;
 void main(){
  if(pos.y<-.004)discard;
  float depth=pos.z-cam.z;
  float mist=1.-exp(-.012*max(0.,depth-7.));
  float clouds=texture2D(noiseTex,pos.xz*.0038).g;
  float dust=texture2D(noiseTex,pos.xy*.173).r;
  float bank=exp(-.4*max(pos.y,0.))*smoothstep(7.,32.,depth);
  vec3 color=tint*(.83+.29*dust);
  float fleck=texture2D(noiseTex,(pos.xy+pos.z*.86)*.289).a;
  color*=.886+.208*fleck;
  if(pos.y<1.24)color+=vec3(.035,.074,.098)*max(0.,1.-1.3*pos.y);
  color+=vec3(.08,.161,.217)*exp(-3.*abs(pos.y-1.31))*clouds*clouds;
  vec3 fog=mix(vec3(.335,.5,.684),vec3(.165,.301,.516),smoothstep(.02,.48,pos.y/depth));
  color=mix(color,fog,min(.76,mist*.91+bank*clouds*.39));
  color=mix(color,vec3(.252,.414,.598),.36*smoothstep(15.,32.,depth)*exp(-.12*max(0.,pos.y-3.)));color+=.051*vec3(.31,.66,.99)*exp(-.36*abs(pos.y-1.1))*clouds;
  gl_FragColor=vec4(color,1.);
 }`)
// Displaced water in camera space, distributed logarithmically to concentrate geometry near the lens.
const tideVS=`
 attribute vec2 pt;
 varying vec2 uv,where,swell;
 uniform vec4 cam;
 uniform vec3 pulse;
 uniform vec4 spirit[3];
 uniform float aspect,t;
 float height=0.;
 vec2 grad=vec2(0.);
 void wave(vec2 p,vec2 dir,float k,float amplitude,float speed){
  float a=dot(p,dir)*k+speed*t;
  height+=amplitude*sin(a);
  grad+=dir*(amplitude*k*cos(a));
 }
 void ring(vec2 v,float age,float k){
  float r=length(v);
  float falloff=exp(-2.23*abs(r-1.38*age)-.84*age);
  height+=k*falloff*sin(14.*(r-1.47*age));
  grad+=k*4.*falloff*cos(14.*(r-1.47*age))*v/(.007+r);
 }
 void main(){
  float z=.36*pow(93.,pt.y);
  vec2 pos=cam.xz+vec2((pt.x-.5)*z*aspect/1.025,z);
  wave(pos,vec2(.27,.962),2.53,.036,-1.72);
  wave(pos,vec2(-.73,.683),4.55,.022,1.96);
  wave(pos,vec2(.83,.558),6.024,.013,-2.28);
  wave(pos,vec2(.1,.995),10.23,.0064,-3.75);
  ring(pos-pulse.xy,pulse.z,.128);
  for(int i=0;i<3;i++)ring(pos-spirit[i].xz,spirit[i].w,.073);
  where=pos;swell=grad;
  uv=vec2(pt.x,cam.w+(height-cam.y)*1.025/z);
  gl_Position=vec4((uv*2.-1.)*z,z*.998-.52,z);
 }`
const bedUV=[],bedIndex=[]
for(let i=0;i<=247;i++)for(let j=0;j<=205;j++){
 const n=i*206+j
 bedUV.push(j/205,i/247)
 if(i*j)bedIndex.push(n-207,n-206,n,n,n-1,n-207)
}
const waveGrid=buffer(new Float32Array(bedUV)),waveTriangles=buffer(new Uint16Array(bedIndex),gl.ELEMENT_ARRAY_BUFFER)
const viewPass=program(VS,'precision mediump float;varying vec2 uv;uniform sampler2D scenery;void main(){vec3 c=texture2D(scenery,uv).rgb;gl_FragColor=vec4(c,1.);}')
function tides(){
 use(viewPass);sampler(viewPass,'scenery',1,land.tex);quad(viewPass)
 use(lake);sampler(lake,'scenery',1,land.tex);sampler(lake,'mirrorMap',2,reflection.tex)
 gl.uniform4fv(lake.u('spirit[0]'),spirits);gl.uniform3f(lake.u('pulse'),ripple[0],ripple[1],time-surge)
 gl.bindBuffer(gl.ARRAY_BUFFER,waveGrid);attribute(lake,'pt',2,2,0)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,waveTriangles)
 gl.enable(gl.DEPTH_TEST)
 gl.drawElements(gl.TRIANGLES,bedIndex.length,gl.UNSIGNED_SHORT,0)
 gl.disable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT)
}

const lake=program(tideVS,uniforms+`varying vec2 where,swell;
uniform sampler2D scenery,mirrorMap;
uniform vec3 pulse;
uniform vec4 spirit[3];
float shore(float x){
 return 26.3-10.8*smoothstep(0.,1.,abs(x)/17.)+1.72*cos(.64*x)+.61*sin(x*1.7);
}
vec2 normalMap(vec2 a,float time){
 mat2 rot=mat2(1.58,1.39,-1.39,1.58);
 vec2 drift=vec2(.6,-.9)*time;
 vec2 s=texture2D(noiseTex,(a*.69-drift*.15)/256.).rg-.5;
 s+=.62*(texture2D(noiseTex,(rot*a*1.36+drift*.48)/256.).gb-.5);
 s+=.35*(texture2D(noiseTex,(rot*rot*a*1.77-drift*.69)/256.).ra-.5);
 s+=.16*(texture2D(noiseTex,(rot*a*8.9+drift)/256.).ba-.5);
 return s;
}
vec2 wake(vec2 p,float age){
 float d=length(p);
 float wave=exp(-2.4*abs(d-1.13*age))*sin(26.*(d-age));
 return p/(d+.03)*wave*exp(-.63*age);
}
void main(){
 vec3 c=texture2D(scenery,uv).rgb;
 float screenY=cam.w-uv.y;
 float depth=1.025*cam.y/max(.001,screenY);
 vec2 pos=where;
 float edge=shore(pos.x)-pos.y;
 vec2 view=vec2((uv.x-.5)*aspect,screenY);
 if(edge<-.09)discard;{
  vec2 st=pos*vec2(1.07,2.87);
  vec2 slope=.17*swell+.042*normalMap(st,t*.77)+.019*normalMap(3.8*st,-t*.89);
  vec3 light=vec3(0.);
  vec3 fire=vec3(0.);
  for(int i=0;i<3;i++){
   vec4 a=spirit[i];
   vec2 local=pos-a.xz;
   float f=exp(-1.86*dot(local,local));
   float intensity=smoothstep(-.66,.24,a.y);
   slope+=wake(local,a.w)*.044*intensity;
   vec3 color=i==1?vec3(1.,.53,.29):vec3(.05,.81,1.);
   light+=color*f*(.14+.23*intensity);
   fire+=color*exp(-8.*abs(local.x)-1.25*abs(local.y))*.42*intensity;
  }
  slope+=wake(pos-pulse.xy,pulse.z)*.113;
  vec3 normal=normalize(vec3(slope.x,1.,slope.y));
  vec3 dir=normalize(vec3(view.x,-view.y,1.025));
  float reflection=.056+.944*pow(1.-clamp(dot(normal,-dir),0.,1.),4.);
  vec2 offset=slope*vec2(.44/aspect,.92)*smoothstep(-.01,.14,screenY);
  vec3 reflected=texture2D(mirrorMap,clamp(uv+offset,.001,.999)).rgb;
  float foam=1.-smoothstep(.0,.16,edge+1.45*slope.x);
  float glitter=max(0.,1.-abs(view.x+.18+1.51*slope.x)*6.5);
  float caustic=1.-smoothstep(.01,.06,abs(fbm(pos*2.91+slope*3.+vec2(t*.17,t*.14))-.54));
  float near=smoothstep(.05,.79,screenY);
  vec3 deep=mix(vec3(.008,.084,.13),vec3(.002,.021,.078),near);
  deep+=vec3(.011,.085,.085)*caustic*near;
  vec3 water=deep+reflected*(.43+.61*reflection)*vec3(.78,.92,1.16)+light+fire;
  water+=vec3(.78,.91,1.)*(.025+.75*pow(max(0.,slope.y*7.+.35),6.))*glitter*glitter;
  water=mix(water*.59,water,smoothstep(.0,.85,edge));water+=vec3(.096,.16,.17)*foam;
  c=mix(c,water,smoothstep(-.08,.032,edge));
 }
 gl_FragColor=vec4(c+.009*(N(gl_FragCoord.xy)-.5),1.);
}`)
const mesh=[],indices=[]
function vertex(x,y,z,r,g,b){mesh.push(x,y,z,r,g,b);return mesh.length/6-1}
function tri(a,b,c){indices.push(a,b,c)}
function surface(X,Z,height,start){
 for(let j=0;j<=Z;j++)for(let i=0;i<=X;i++){
  const [x,y,z,col]=height(i/X,j/Z)
  const a=vertex(x,y,z,...col)
  if(j&&i){tri(a-X-2,a-X-1,a);tri(a,a-1,a-X-2)}
 }
}
function alpine(x,z){
 let ridge=0,amp=1,f=.088,u=x,v=z
 for(let j=0;j<6;j++){
  ridge+=amp*(1-abs(2*noise(u*f+26.65,v*f+12.78)-1))**2
  amp*=.48;f*=2.08
  const a=.816*u-.578*v;v=.578*u+.816*v;u=a
 }
 const peak=exp(-(((z-66-8*sin(x*.16))/13)**2))
 const shoulders=11+6.1*sin(x*.18-1.3)+3.7*sin(x*.46+3)
 return (.82+.22*cos(x*.073))*(4+ridge*4.4+peak*(shoulders*.66+ridge*4.41))*ease((z-34)/18)-.5
}
function mountain(x,z){
 const y=alpine(x,z)
 const dx=(alpine(x+.193,z)-y)/.193,dz=(alpine(x,z+.193)-y)/.193
 const m=1/sqrt(dx*dx+dz*dz+1)
 const l=clamp((.76*dx+.46+.41*dz)*m)
 const snow=ease((m+(noise(x*.79,z*.72)-.55)*.38-.205)*4.8)*ease(y/4)
 const shade=(.1+.9*l)*(.25+.74*snow)
 const haze=.02+y*.0018
 return [x,y,z,[haze+shade*.73,.061+shade*.82,.147+shade*.9]]
}
surface(408,112,(u,v)=>mountain((u-.5)*159,34+51*v))
function shore(x){return 26.3-10.8*ease(abs(x)/17)+1.72*cos(.64*x)+.61*sin(x*1.7)}
function bank(x,z){
 const d=z-shore(x)
 return Math.min(d*1.45,.16+.04*d+.24*noise(x*1.7,z*1.78)+d*.33*noise(x*.34,z*.29)+.51*noise(x*.68,z*.67))
}
surface(284,34,(u,v)=>{
 const x=(u-.5)*84,z=shore(x)+v*24-1.23,y=bank(x,z)
 const k=clamp(.53+.82*(bank(x+.24,z)-y)+.41*(bank(x,z+.21)-y))*.77
 return [x,y,z,[.062+k*.7,.116+k*.82,.19+k]]
})
// Each branch has a dip, a spine and flared sprays. White snow settles on the top of the sprays.
function fir(x,y,z,h,levels){
 const phase=random()*6.28,wide=.121+.129*random(),shade=random()*.12
 const r=h*.012
 for(let i=0;i<5;i++){
  const a=1.256637*i,u=cos(a)*r,v=sin(a)*r,b=vertex(x+u,y-.37,z+v,.048,.057,.081)
  vertex(x+u*.33,y+h*.91,z+v*.33,.067,.079,.09)
  if(i){tri(b-2,b-1,b);tri(b,b-1,b+1)}
  if(i===4){tri(b,b+1,b-8);tri(b-8,b+1,b-7)}
 }
 const limbs=levels<7?6:levels<11?7:9
 for(let k=0;k<levels;k++){
  const f=k/levels
  const H=y+h*(.06+.928*f),R=h*wide*(1.-.891*f)
  for(let j=0;j<limbs;j++){
   const a=phase+PI*2*(j+random()*.45)/limbs+k*2.372
   const u=cos(a),v=sin(a),A=R*(.46+random()*.86),w=A*(levels<7?1.64:2.79)/limbs
   const Y=H+h*(random()-.59)*.071,drop=h*(.079+.081*(1-f))*(.87+.31*random())
   const lay=(.22+.76*ease(.52-.43*u-.21*v))*(.37+.32*random()+shade+.35*f)
   function point(t,dx,dy,brightness){
    const l=brightness*lay
    const m=t*A
    return vertex(x+m*u-w*v*dx,Y+dy*drop,z+m*v+w*u*dx,.012+l*.58,.039+l*.748,.087+l*.939)
   }
   const b=point(.0,0,1,.56)
   point(.57,-.82,.12,.16);point(.57,0,.47,1.03);point(.62,.84,.099,.28);point(1,0,0,.97)
   point(1.016,0,-.17,.036)
   tri(b,b+1,b+2);tri(b,b+2,b+3);tri(b+1,b+2,b+4);tri(b+4,b+2,b+3)
   tri(b+1,b+4,b+5);tri(b+5,b+4,b+3);tri(b,b+5,b+3);tri(b,b+1,b+5)
   if(levels>8)for(const s of [-1,1]){
    const c=point(.83,s*(.53+random()*.28),-.08,.74)
    point(.53,s*.24,.29,.81);point(.56,s*.65,.035,.31);point(.846,s*.61,-.215,.024)
    for(let m=0;m<4;m++){
     const T=.22+.136*m,D=(.47+.39*random())*s
     const n=point(T,0,.98-T,.75)
     point(T+.29,D,.4-T-random()*.14,.51+.38*random())
     point(T+.186,.2*s,.61-T,.23)
     point(T+.27,D*.98,.28-T-random()*.16,.032)
     tri(n,n+1,n+2);tri(n+1,n+2,n+3)
    }
    tri(c,c+1,c+2);tri(c,c+3,c+2);tri(c,c+1,b+4)
   }
  }
 }
}
for(let i=0;i<288;i++){
 const x=63*(random()-.5),z=shore(x)+1.44+random()*15
 fir(x,bank(x,z)-.26,z,(1.25+random()**2*4.07)*(.79+.38*ease(abs(x)/16)),6)
}
for(let i=0;i<49;i++){
 const x=39*(random()-.5),z=shore(x)+.79+random()*2.63
 fir(x,bank(x,z)-.32,z,1.3+random()**1.3*3.865,10)
}
for(const s of [-1,1])for(let i=0;i<13;i++){
 const x=s*(10.05+random()*9.2),z=shore(x)+.67+random()*1.54
 fir(x,bank(x,z)-.32,z,2.98+random()*4.73,13)
}
// Granite shelves with irregular ice caps and the little lights of a shoreline trail
for(let i=0;i<186;i++){
 const x=random()*45-22.5,z=shore(x)+random()*.92-.1,y=bank(x,z)-.129
 const r=.047+random()**3*.345
 surface(8,5,(u,v)=>{
  const a=u*PI*2,t=v*PI-.5*PI,m=r*cos(t)*(1+.13*cos(a*4+x)),val=.04+.51*ease(v*4.6-2.1+.33*cos(a*2+y))*(.65+.35*sin(a))
  return [x+m*cos(a),y+r*.61*sin(t),z+m*sin(a),[val*.83,val*.91+.041,val+.1]]
 })
}
const lanterns=[]
for(const x of [-12.6,-11.24,-9.37,-6.84,-4.09,-3.58,6.2,7.4,9.64,10.87,13.76]){
 const z=shore(x)+.38,y=bank(x,z)
 lanterns.push([x,y+.48,z])
 for(const [h,bottom,top,H,light] of [[-.33,.071,.047,.711,0],[.38,.13,.112,.041,0],[.42,.087,.084,.142,1],[.562,.161,.025,.148,0]]){
  surface(6,1,(u,v)=>{
   const r=v?top:bottom
   return [x+r*cos(u*2*PI),y+h+v*H,z+r*sin(u*2*PI),light?[2.7,1.48,.45]:v&&h>.5?[.677,.74,.9]:[.103,.091,.104]]
  })
 }
}
const big=gl.getExtension('OES_element_index_uint')
const compressed=big?new Float32Array(mesh):new Float32Array(indices.length*6)
if(!big)for(let i=0;i<indices.length;i++)for(let j=0;j<6;j++)compressed[6*i+j]=mesh[indices[i]*6+j]
const geo=buffer(compressed),elements=big?buffer(new Uint32Array(indices),gl.ELEMENT_ARRAY_BUFFER):null
const count=indices.length
mesh.length=indices.length=0
// The spine bends as a travelling wave. The paired fins, barbels, forked tail and dorsal sail share it.
const koi=program(`
 attribute vec3 point;
 attribute vec4 detail;
 attribute float facing;
 uniform vec4 cam;
 uniform float aspect;
 varying vec4 skin;
 varying float rim,alt;
 void main(){
  vec3 p=point;
  alt=p.y;
  p.y*=p.y<0.?.71:1.;
  vec3 d=p-cam.xyz;
  gl_Position=vec4(d.x*2.05/aspect,d.y*2.05+(2.*cam.w-1.)*d.z,d.z*.995-1.08,d.z);
  skin=detail;rim=facing;
 }`,`
 precision highp float;
 varying vec4 skin;
 varying float rim,alt;
 uniform float t;
 void main(){
  float s=skin.x,v=skin.y,part=skin.z;
  vec3 cold=skin.w<.5?vec3(.025,.43,.95):skin.w<1.5?vec3(.98,.256,.123):vec3(.18,.18,.95);
  vec3 hot=skin.w<.5?vec3(.42,1.,1.):skin.w<1.5?vec3(1.,.87,.51):vec3(.57,.81,1.);
  vec3 c=mix(cold,hot,.38+.32*cos(6.*s-3.*t+v*7.));
  float a=1.;
  float b=abs(rim);
  if(part<.5){
   vec2 lines=vec2(s*24.,v*15.);
   float scale=length(fract(vec2(lines.x+floor(lines.y)*.5,lines.y))-.5);
   c*=.76+.19*cos(6.283*v);
   c+=hot*.24*smoothstep(.35,.47,scale)+hot*.82*pow(1.-min(1.,b),3.);
   c+=.37*exp(-12.*s)+.165*(.5+.5*sin(24.*v+12.*s-t*2.));
   float eye=length(vec2((s-.123)*4.5,(abs(v-.5)-.285)*3.7));
   c=mix(vec3(.006,.048,.109),c,smoothstep(.052,.081,eye));
   c+=vec3(1.)*exp(-62.*eye);
  }else{
   float rays=pow(.5+.5*cos(54.*v+4.*s),7.);
   float edge=pow(abs(2.*v-1.),4.);
   c=mix(c,hot,.36)+.42*rays+.43*edge;
   a=(.32+.34*rays+.31*edge)*(1.-smoothstep(.4,1.09,s));
   if(part>1.5)a=(1.-s)*.85;
  }
  float veil=smoothstep(-.4,.04,alt);
  c=mix(c*vec3(.48,.76,.89),c,veil);
  gl_FragColor=vec4(c,a*(.5+.5*veil));
 }`)
const fishV=buffer(new Float32Array(0)),fishI=buffer(new Uint16Array(0),gl.ELEMENT_ARRAY_BUFFER)
const fishData=new Float32Array(26000*8),fishIndices=new Uint16Array(125000)
let vi=0,ii=0
function patch(uCount,vCount,at){
 const start=vi/8
 for(let j=0;j<=uCount;j++)for(let k=0;k<=vCount;k++){
  const idx=vi/8
  at(j/uCount,k/vCount)
  if(j&&k){
   const a=idx-vCount-2
   fishIndices[ii++]=a;fishIndices[ii++]=a+1;fishIndices[ii++]=idx
   fishIndices[ii++]=a;fishIndices[ii++]=idx;fishIndices[ii++]=idx-1
  }
 }
}
const spirits=new Float32Array(12)
let surge=-10, ripple=[0,0,60], launch=[-9,-9,-9]
const fishSpots=[]
function flight(i,t){
 const length=[7.2,8.56,6.7][i],phase=(t/length+[.125,.56,.34][i])%1
 const age=t-launch[i],jump=age<1.65?clamp(age/1.65):clamp((phase-.085)/.293)
 const leap=sin(PI*jump)
 const direction=i===1?-1:1
 const angle=2*PI*phase
 const depth=[5.5,4.05,7.8][i]+.42*cos(angle+.6)
 const width=depth*aspect/1.025
 const x=cam[0]+[-.184,.17,.08][i]*width+sin(angle-1.5)*width*.162*direction
 const y=-.162+.045*sin(t*1.74+i)+leap*leap*[.98,.82,1.17][i]
 const size=[.98,.81,1.14][i]*min(1,.38+.59*aspect)
 let yaw=Math.atan2(-.42*sin(angle+.6),.162*width*cos(angle-1.5)*direction)
 const pitch=.57*sin(2*jump*PI)
 const pos=[x,y,cam[2]+depth]
 const fluke=2*PI*t*(.69+.057*i)+i*2
 const cz=cos(yaw),sz=sin(yaw),cp=cos(pitch),sp=sin(pitch)
 spirits.set([x,y,pos[2],age<2.49?(age+1.583)%2.91:(phase+1-.326)%1*length],i*4)
 const fx=.5+(x-cam[0])*1.025/aspect/depth,fy=1-cam[3]+(cam[1]-y)*1.025/depth
 fishSpots[i]=[fx,fy,size*1.025/depth,fluke,y,age<2.1?.085+age*.178:phase]
 function point(s,vertical,side,u,v,part,normal){
  const z=side+.106*sin(s*5.2-fluke)*(.16+s*s)
  const h=vertical+.046*sin(5*s-fluke*.53)*s+.105*s*s*sin(pitch)
  const dx=(.39-s)*cp-h*sp
  fishData[vi++]=pos[0]+size*(cz*dx-sz*z)
  fishData[vi++]=pos[1]+size*((.39-s)*sp+h*cp)
  fishData[vi++]=pos[2]+size*(sz*dx+cz*z)
  fishData[vi++]=u;fishData[vi++]=v;fishData[vi++]=part;fishData[vi++]=i;fishData[vi++]=normal
 }
 patch(46,24,(s,v)=>{
  const rad=.176*sqrt(max(0,sin(PI*pow(s,.78))))*(1-.66*s)+.017*s
  const a=2*v*PI
  point(.865*s,rad*cos(a),.77*rad*sin(a),s,v,0,-sin(a)*cz+.25*cos(a))
 })
 for(const sign of [-1,1]){
  patch(22,14,(u,v)=>{
   const w=u*(.46+.29*v+.18*sin(v*3))
   point(.816+w,sign*(.019+.28*u*v+.032*sin(w*10-fluke))*sqrt(u),.054*u*sin(fluke+w*7),u,v,1,0)
  })
  patch(19,10,(u,v)=>{
   point(.241+.35*u+.23*u*v,-.042+u*(.126*sin(fluke-u*3)-.083),sign*(.078+u*(.31-.17*v)),u,v,1,0)
  })
  patch(16,2,(u,v)=>{
   point(.035+.294*u,-.008-u*.12+.024*sin(fluke-4*u)*u+.009*v,sign*(.047+u*.124),u,v,2,0)
  })
  patch(22,2,(u,v)=>point(.856+u*.89,sign*u*(.31+.07*sin(fluke-u*6))+.009*v,sign*u*.048,u,v,2,0))
 }
 patch(18,10,(u,v)=>point(.285+.53*u+.16*u*v,.074+.24*sqrt(sin(u*3.14))*v-.048*u,.028*v*sin(fluke-u*7),u,v,1,0))
}
function drawFish(){
 use(koi)
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
 gl.bindBuffer(gl.ARRAY_BUFFER,fishV)
 gl.bufferData(gl.ARRAY_BUFFER,fishData.subarray(0,vi),gl.DYNAMIC_DRAW)
 attribute(koi,'point',3,8,0);attribute(koi,'detail',4,8,3);attribute(koi,'facing',1,8,7)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,fishI);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,fishIndices.subarray(0,ii),gl.DYNAMIC_DRAW)
 gl.drawElements(gl.TRIANGLES,ii,gl.UNSIGNED_SHORT,0)
 gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND)
}
// A second camera passes beneath the meniscus. Underwater terrain, boulders, eelgrass and shoals share its depth buffer.
const deepTarget=target(),bedVerts=[],bedFaces=[]
function patch3(m,n,fn,kind){
 for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
  const w=bedVerts.length/7
  bedVerts.push(...fn(i/m,j/n),kind)
  if(i*j)bedFaces.push(w-m-2,w-m-1,w,w,w-1,w-m-2)
 }
}
function sediment(x,z){
 return -5.31+.6*noise(x*.43,z*.45)+.1*noise(x*2.,z*2.)+.47*ease(abs(x)/6)
}
patch3(115,96,(u,v)=>{
 const x=(u-.5)*36,z=v*26+7.4,y=sediment(x,z)
 const l=.27+.47*noise(x,z)+1.4*(sediment(x+.26,z)-y)
 return [x,y,z,.134*l,.473*l,.485*l]
},0)
for(let k=0;k<410;k++){
 const x=(random()-.5)*28,z=random()*17+8.7,y=sediment(x,z)
 const r=.095+random()**3*(.12+1.6*ease(abs(x)/4))
 patch3(8,5,(u,v)=>{
  const a=u*PI*2,t=v*PI-PI/2,m=r*cos(t)*(1+.22*sin(a*3+x))
  const l=.087+.84*clamp(.62*sin(t)-.56*cos(a)*cos(t))
  return [x+m*cos(a),y+r*.72*sin(t),z+m*sin(a),.096*l,.296*l,.32*l]
 },0)
}
for(let i=0;i<165;i++){
 const x=(random()-.5)*19,z=8.91+random()*9
 const scale=.27+.85*ease(abs(x)/4)
 for(let j=0;j<11;j++){
  const X=x+.34*(random()-.5),Z=z+.27*(random()-.5),Y=sediment(X,Z)-.055
  const r=scale*(.19+random()*1.69),s=(random()-.5)*.84
  const hue=random()
  patch3(1,7,(u,v)=>{
   const w=(u-.5)*(.058+.019*hue)*sqrt(1-v)
   const l=(.24+.77*v)*(.56+.52*hue)
   return [X+w+r*s*v*v,Y+v*r,Z+.12*sin(v*3)*hue,.047*l,.29*l,.28*l]
  },1)
 }
}
const bedV=buffer(new Float32Array(bedVerts)),bedI=buffer(big?new Uint32Array(bedFaces):new Uint16Array(bedFaces),gl.ELEMENT_ARRAY_BUFFER)
const bedCount=bedFaces.length
bedVerts.length=bedFaces.length=0
const deepScene=program(`
 attribute vec3 point,paint;
 attribute float type;
 uniform vec4 eye;
 uniform float aspect,t;
 varying vec3 p,c;
 varying float depth;
 void main(){
  p=point;c=paint;
  if(type>.5)p.x+=.225*paint.g*sin(p.z*4.+p.x*2.+t*1.36+p.y*4.)+.079*(p.y+5.)*sin(t*.92+p.z*3.);
  vec3 v=p-eye.xyz;
  gl_Position=vec4(v.x*2.05/aspect,v.y*2.05+(eye.w*2.-1.)*v.z,v.z*.997-.89,v.z);
  depth=v.z;
 }`,`
 precision highp float;
 varying vec3 p,c;
 varying float depth;
 uniform float t;
 uniform sampler2D noiseTex;
 void main(){
  vec2 st=p.xz*2.07+p.y*.33;
  vec2 wav=texture2D(noiseTex,(st*.67+t*.19)/256.).rg;
  float lattice=texture2D(noiseTex,(st+1.57*wav-t*.21)/256.).b;
  float caustic=pow(max(0.,1.-abs(lattice-.473)*4.6),3.);
  float cloud=texture2D(noiseTex,(st*.28+t*.06)/256.).a;
  vec3 albedo=c*(.63+cloud+.17*texture2D(noiseTex,st*.41).r);
  albedo+=vec3(.091,.45,.39)*caustic*cloud*(.44+3.76*c.g);
  float mist=1.-exp(-.093*depth);
  vec3 fog=mix(vec3(.001,.033,.084),vec3(.015,.246,.294),smoothstep(-5.2,-1.63,p.y));
  gl_FragColor=vec4(mix(albedo,fog,mist),1.);
 }`)
const dome=program(VS,uniforms+`
 uniform vec4 eye;
 void main(){
  float up=uv.y-eye.w;
  vec2 p=vec2((uv.x-.5)*aspect,up);
  vec3 c=mix(vec3(.002,.038,.094),vec3(.021,.309,.376),smoothstep(-.25,.48,up));
  vec2 surf=eye.xz+vec2(p.x,1.)*(-eye.y)/max(.025,up);
  float wave=fbm(surf*vec2(1.3,1.16)+vec2(t*.24,-t*.33));
  float d=length(vec2(p.x-.13,p.y-.51));
  c+=smoothstep(.04,.27,up)*(.13+pow(wave,4.)*3.2)*vec3(.17,.65,.82);
  c+=vec3(.37,1.,1.)*exp(-5.*d)*(.44+.86*wave);
  gl_FragColor=vec4(c,1.);
 }`)
const veil=program(VS,uniforms+`
 uniform sampler2D abyss;
 uniform float dive;
 void main(){
  vec2 p=vec2((uv.x-.5)*aspect,uv.y);
  float k=(p.x-.162)/(1.28-p.y);
  float ray=.65*N(vec2(33.*k+t*.51,1.4))+.35*N(vec2(k*133.+t*.76,3.));
  float beam=pow(ray,3.)*exp(-.94*abs(k))*(.16+uv.y*uv.y);
  float edge=uv.y-dive*1.35+.128+.044*sin(10.*p.x-t*2.4)+.026*sin(p.x*31.+t*3.);
  vec2 drift=texture2D(noiseTex,uv*.26+vec2(0.,-.008*t)).rg-.5;
  vec3 c=texture2D(abyss,clamp(uv+drift*(.0018+.052*exp(-19.*abs(edge))),.001,.999)).rgb;
  c+=vec3(.195,.691,.88)*beam;
  c+=vec3(.23,.58,.67)*exp(-27.*abs(edge));
  c*=1.-.41*pow(length(uv-.5)*1.22,2.);
  c+=.012*(N(gl_FragCoord.xy)-.5);
  gl_FragColor=vec4(c,1.-smoothstep(-.052,.057,edge));
 }`)
const eye=new Float32Array(4)
function descend(){
 eye.set([.43+.29*sin(dive*3.+run),-.24-3.16*ease(dive),7.86+1.18*dive+run*.75,.69-.225*dive])
 gl.bindFramebuffer(gl.FRAMEBUFFER,deepTarget.fbo)
 gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT)
 use(dome);gl.uniform4fv(dome.u('eye'),eye);quad(dome)
 use(deepScene);gl.uniform4fv(deepScene.u('eye'),eye)
 gl.bindBuffer(gl.ARRAY_BUFFER,bedV);attribute(deepScene,'point',3,7,0);attribute(deepScene,'paint',3,7,3);attribute(deepScene,'type',1,7,6)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,bedI)
 gl.enable(gl.DEPTH_TEST)
 gl.drawElements(gl.TRIANGLES,bedCount,big?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,0)
 gl.disable(gl.DEPTH_TEST)
 school()
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
 use(veil);gl.uniform1f(veil.u('dive'),dive);sampler(veil,'abyss',1,deepTarget.tex);quad(veil)
 gl.disable(gl.BLEND)
}
// Small fish are animated about local spines, with tail strokes led by the head.
const shoal=program(`
 attribute vec3 form,origin;
 attribute vec2 id;
 uniform vec4 eye;
 uniform float t,aspect;
 varying float band,distanceZ,brightness,schoolNo;
 void main(){
  float side=id.y>0.?1.:-1.;
  float phase=origin.x*4.3+origin.z;
  float u=mod(origin.x+t*(.37+.13*abs(id.y)),24.)-12.;
  vec3 v=vec3(side*u,origin.y+.16*sin(t*.62+phase)+.46*cos(u*.48),origin.z+1.06*sin(.38*t+phase));
  v.x+=form.x*id.x*side;
  v.y+=form.y*id.x;
  v.z+=(form.z+.22*sin(phase+7.*t+form.x*6.)*(.36-form.x))*id.x;
  vec3 q=v-eye.xyz;
  gl_Position=vec4(q.x*2.05/aspect,q.y*2.05+(eye.w*2.-1.)*q.z,q.z*.997-.89,q.z);
  band=form.y;distanceZ=q.z;brightness=.48+.34*sin(phase+t);schoolNo=id.y;
 }`,`
 precision mediump float;
 varying float band,distanceZ,brightness,schoolNo;
 void main(){
  vec3 light=schoolNo>0.?vec3(.195,.95,1.):vec3(1.,.737,.347);
  float edge=1.-smoothstep(.0,.044,abs(band-.032));
  vec3 c=light*(.34+edge*.57+brightness*.32);
  gl_FragColor=vec4(mix(c,vec3(.015,.19,.253),smoothstep(2.,15.,distanceZ)*.84),1.);
 }`)
const shoals=[]
for(let j=0;j<126;j++){
 const mark=j<82?1:-1
 const center=[24*random(),(j<82?-2.15:-1.32)+(random()-.5)*.912,11.22+7.*random(),.127+.363*random()**3,mark]
 const point=(u,v)=>[.439*cos(u),.12*sin(u)*cos(v),.091*sin(u)*sin(v),...center]
 for(let i=0;i<7;i++)for(let k=0;k<6;k++){
  const a=PI*i/7,b=PI*(i+1)/7,r=k*PI/3,s=r+PI/3
  shoals.push(...point(a,r),...point(b,r),...point(a,s),...point(b,r),...point(b,s),...point(a,s))
 }
 for(const s of [-1,1])shoals.push(-.33,0,0,...center,-.718,.191*s,0,...center,-.563,0,0,...center)
}
const shoalBuffer=buffer(new Float32Array(shoals)),shoalCount=shoals.length/8
shoals.length=0
function school(){
 use(shoal);gl.uniform4fv(shoal.u('eye'),eye)
 gl.bindBuffer(gl.ARRAY_BUFFER,shoalBuffer);attribute(shoal,'form',3,8,0);attribute(shoal,'origin',3,8,3);attribute(shoal,'id',2,8,6)
 gl.enable(gl.DEPTH_TEST);gl.drawArrays(gl.TRIANGLES,0,shoalCount);gl.disable(gl.DEPTH_TEST)
}
// A drifting volume of ice crystals. Z controls parallax, lens blur, apparent size and velocity.
const squall=program(`
 attribute vec4 seed;
 uniform vec4 cam;
 uniform float aspect,t,height,travel,dive;
 varying vec4 flake;
 void main(){
  float z=1.07+mod(seed.z*21.-cam.z+t*.225,21.);
  float x=mod(seed.x*32.+.39*t+.53*sin(.89*t+seed.y*31.)+.12*sin(t*1.74+seed.z*62.)-cam.x+16.,32.)-16.;
  float ceiling=17.;
  float y=mod(seed.y*ceiling-t*(.47+.46*seed.w)+.085*sin(t+seed.z*46.),ceiling)-cam.y;
  gl_Position=vec4(x*2.05/aspect,2.05*y+(2.*cam.w-1.)*z,z*.99-.41,z);
  float near=1.-smoothstep(1.1,5.9,z);
  gl_PointSize=clamp(1.+(.021+.046*seed.w)*height/z+near*9.,1.,34.);
  float fade=smoothstep(1.07,2.3,z)*smoothstep(-cam.y,.25-cam.y,y)*(1.-dive)*(.9-.27*travel);
  flake=vec4((.37+seed.w*.59)*fade,near,t*(.68+seed.w)+seed.x*114.,seed.w);
 }`,`
 precision mediump float;
 varying vec4 flake;
 void main(){
  vec2 v=gl_PointCoord*2.-1.;
  float a=flake.z;
  v=mat2(cos(a),sin(a),-sin(a),cos(a))*v;
  v.y/=.48+.52*abs(cos(.74*a));
  float r=length(v);
  float spokes=pow(max(0.,cos(6.*atan(v.y,v.x))),5.);
  float s=1.-smoothstep(.28,.89,r-.213*spokes);
  float lens=mix(s,exp(-4.5*r*r)*.32,flake.y);
  gl_FragColor=vec4(.79,.93,1.,lens*flake.x);
 }`)
const iceSeeds=buffer(Float32Array.from({length:4750*4},random))
function snowfall(){
 use(squall);gl.uniform1f(squall.u('dive'),dive);gl.uniform1f(squall.u('height'),canvas.height)
 gl.bindBuffer(gl.ARRAY_BUFFER,iceSeeds);attribute(squall,'seed',4,4,0)
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
 gl.drawArrays(gl.POINTS,0,4750);gl.disable(gl.BLEND)
}
function specks(w,h){
 for(const [x,y,z] of lanterns){
  const d=z-cam[2],X=w*.5+(x-cam[0])*h*1.025/d,Y=h*(1-cam[3]+(cam[1]-y)*1.025/d)
  if(X<0||X>w)continue
  glow(X,Y,1.29*h/d,'255,107,27',.292)
  glow(X,Y,.417*h/d,'255,175,56',.65)
  glow(X,Y,.131*h/d,'255,238,147',1)
  if(travel<.5)continue
  const reflection=h*(1-cam[3]+(cam[1]+y)*1.025/d)
  for(let k=0;k<23;k++){
   const d=k*.0017*h
   const posX=X+sin(k*52+time*.82)*(.081*d+1.9)
   g.fillStyle='rgba(255,182,91,'+(.29*(1-k/23)*(.55+.44*sin(k*12.723+time*2)))+')'
   g.fillRect(posX-k*.2,reflection+d,k*.24+2,.96)
  }
 }
}
function bubbles(w,h){
 for(let i=0;i<281;i++){
  const depth=1.82+13.3*flakes[i][2],r=flakes[i][0]*8/depth
  const x=(flakes[i][1]*w+w+sin(time*.73+19*i)*139/depth+run*.29*h/depth)%w
  const y=h*((flakes[i][3]+10-time*(.047+.103/depth)-.43*run/depth)%1+1)%h
  if(i%15===0){
   g.strokeStyle='rgba(145,236,253,.34)';g.lineWidth=.77
   g.beginPath();g.arc(x,y,1.75*r+.83,0,PI*2);g.stroke()
   glow(x-r*.5,y-.67*r,1.56*r+.33,'161,247,255',.45)
  }else{
   g.fillStyle='rgba(134,236,247,'+(.36*flakes[i][2]) +')'
   g.beginPath();g.arc(x,y,.46+r*.62,0,PI*2);g.fill()
  }
 }
}
const beam=document.createElement('canvas')
beam.id='moon-dust';beam.setAttribute('aria-hidden','true')
canvas.after(beam)
const g=beam.getContext('2d')
let W=0,H=0,aspect=1,travel=-1,time=0,prev=-1
const cam=new Float32Array(4)
function use(pass,mirror=1){
 gl.useProgram(pass.p)
 gl.uniform4fv(pass.u('cam'),cam)
 gl.uniform1f(pass.u('aspect'),aspect)
 gl.uniform1f(pass.u('t'),time)
 gl.uniform1f(pass.u('travel'),travel)
 gl.uniform1f(pass.u('mirror'),mirror)
 sampler(pass,'noiseTex',0,pattern)
}
function quad(pass){
 gl.bindBuffer(gl.ARRAY_BUFFER,square);attribute(pass,'pt',2,2,0)
 gl.drawArrays(gl.TRIANGLES,0,3)
}
function background(dst,sign){
 gl.bindFramebuffer(gl.FRAMEBUFFER,dst.fbo)
 gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT)
 gl.disable(gl.DEPTH_TEST)
 use(sky,sign);quad(sky)
 gl.enable(gl.DEPTH_TEST);use(scenery,sign)
 gl.bindBuffer(gl.ARRAY_BUFFER,geo);attribute(scenery,'point',3,6,0);attribute(scenery,'paint',3,6,3)
 if(big){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0)}
 else gl.drawArrays(gl.TRIANGLES,0,count)
 gl.disable(gl.DEPTH_TEST)
}
const flakes=Array.from({length:430},()=>[random(),random(),random(),random()])
function glow(x,y,r,tint,alpha){
 const b=g.createRadialGradient(x,y,0,x,y,r)
 b.addColorStop(0,'rgba('+tint+','+alpha+')');b.addColorStop(1,'rgba('+tint+',0)')
 g.fillStyle=b;g.fillRect(x-r,y-r,2*r,2*r)
}
function weather(){
 const w=beam.width,h=beam.height
 g.clearRect(0,0,w,h);g.globalAlpha=1;g.globalCompositeOperation='lighter'
 if(dive>0){
  g.globalAlpha=dive;bubbles(w,h);g.globalAlpha=1
 }
 if(dive>.64)return
 g.globalAlpha=1-ease(dive*1.56)
 specks(w,h)
 if(travel<.24)return
 for(let i=0;i<3;i++){
  const [X,Y,k,beat,alt,phase]=fishSpots[i]
  const tint=i===1?'255,162,76':'72,211,255'
  glow(X*w,Y*h,k*h*.66,tint,.23)
  for(let j=0;j<65;j++){
   const p=(time*.47+j*.3389)%1,a=j*2.399+beat*.1,d=k*h*(.05+.5*p)
   const px=X*w+cos(a)*d,py=Y*h+.45*sin(a)*d-p*k*h*.27
   const size=(1-p)*(.34+1.42*abs(sin(j*26)))*min(1,h/520)
   if(j%6===0)glow(px,py,size*4.5,tint,.62)
   g.fillStyle='rgba('+tint+','+.9*(1-p)+')';g.beginPath();g.arc(px,py,size,0,PI*2);g.fill()
  }
  if(phase>.26&&phase<.49)for(let j=0;j<45;j++){
   const age=(phase-.26)/.23,v=sin(3.14159*age)
   const px=X*w+h*k*age*sin(32*j),py=h*(1-cam[3]+1.025*cam[1]/(spirits[i*4+2]-cam[2]))-v*h*k*(.21+.24*cos(3*j))
   g.fillStyle='rgba(202,245,255,'+(.7*v)+')';g.beginPath();g.arc(px,py,1.19*v,0,PI*2);g.fill()
  }
 }
}
let invalid=true,dive=-1,run=0
const aperture=document.createElement('div');aperture.id='lens-falloff';canvas.after(aperture)
function resize(){
 W=innerWidth;H=innerHeight;aspect=W/H
 const d=min(devicePixelRatio||1,1.5,Math.sqrt(1950000/(W*H)))
 const w=canvas.width=Math.floor(W*d),h=canvas.height=Math.floor(H*d)
 beam.width=W;beam.height=H
 gl.activeTexture(gl.TEXTURE0)
 land.resize(w,h);reflection.resize(w,h);deepTarget.resize(w,h);gl.viewport(0,0,w,h)
 invalid=true
}

const play=document.createElement('button')
play.className='tide-control';play.type='button'
let paused=false, lastTime=-1
function indicate(){
 const title=paused?'播放湖景':'暂停湖景'
 play.setAttribute('aria-label',title);play.title=title
 play.classList.toggle('paused',paused)
}
play.onclick=()=>{paused=!paused;lastTime=-1;indicate();invalid=true}
indicate()
document.querySelector('#waterside').append(play)
function frame(ms){
 requestAnimationFrame(frame)
 if(document.hidden){lastTime=-1;return}
 const el=document.querySelector('#waterside')
 const journal=document.querySelector('#journal')
 const next=Math.round(ease(scrollY/max(1,el.offsetTop))*128)/128
 const underwater=ease((scrollY-el.offsetTop)/max(1,journal.offsetTop-el.offsetTop))
 const glide=clamp((scrollY-journal.offsetTop)/max(1,journal.clientHeight-H))
 if(ms-prev<(underwater>=1?42:30)||(!invalid&&paused&&next===travel&&underwater===dive&&run===glide))return
 if(!paused&&lastTime>=0)time+=min(.12,(ms-lastTime)/1000)*(reduced?.73:1);lastTime=prev=ms
 if(invalid||travel!==next||underwater!==dive||glide!==run){
  travel=next;invalid=false;dive=underwater;run=glide
  cam.set([-.32+travel*1.24,5.15-travel*3.33-1.62*ease(dive*1.66),travel*5.6+2.12*dive,.325+.4*travel+.105*dive])
  aperture.style.opacity=1-travel
  if(dive<.999){background(land,1);background(reflection,-1)}
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT)
 if(dive<.999){
  vi=0;ii=0
  for(let i=2;i>=0;i--)flight(i,time)
  tides()
  if(travel>.24)drawFish()
  snowfall()
 }
 if(dive>0)descend()
 weather()
}
function disturb(e){
 if(paused||travel<.5||e.target.closest('a,button,dialog'))return
 const x=e.clientX/W,y=e.clientY/H
 if(y<1-cam[3]+.12)return
 const z=cam[1]*1.025/(cam[3]-1+y)
 surge=time;ripple=[cam[0]+(x-.5)*aspect*z/1.025,z+cam[2]]
 let near=0,best=1e5
 for(let i=0;i<3;i++){
  const [px,py]=fishSpots[i],d=Math.hypot(aspect*(px-x),py-y)
  if(d<best){near=i;best=d}
 }
 if(best<.31&&dive<.14)launch[near]=time
 invalid=true
}
document.querySelector('#waterside').addEventListener('pointerdown',disturb)
addEventListener('resize',resize)
addEventListener('pageshow',()=>{invalid=true})
resize();requestAnimationFrame(frame)
})()