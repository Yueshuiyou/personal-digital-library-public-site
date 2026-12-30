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
const sky=program(VS,uniforms+`void main(){
  vec2 p=vec2((uv.x-.5)*aspect,(uv.y-cam.w)*mirror);
  float k=travel;
  vec2 q=p+vec2(.046*k,.0);
  vec2 disc=mix(vec2(-min(.586,.383*aspect),.422),vec2(-min(.072,.106*aspect),.119-.037*(1.-smoothstep(.43,.87,aspect))),k);
  float d=length(p-disc);
  float y=smoothstep(-.068,.543,p.y);
  float sunset=exp(-2.4*length((p-disc)*vec2(.82,.84)));
  vec3 rose=mix(vec3(.654,.381,.527),vec3(.925,.594,.612),k);
  vec3 c=mix(rose,mix(vec3(.017,.034,.118),vec3(.127,.116,.287),k),pow(y,.66));
  c+=vec3(.223,.279,.186)*sunset*(.78+.22*k);
  c=mix(c,vec3(.056,.104,.244),.41*smoothstep(.26,.593,p.y)*(1.-k));
  // Broken banks of cloud, with the sun-facing fringes lit from behind.
  for(int j=0;j<3;j++){
   float layer=float(j);
   vec2 field=q*vec2(3.87,8.53)*(1.+.37*layer)+vec2(38.7*layer,13.7*layer)+cam.xz*.037;
   float front=fbm(field);
   float edge=fbm(field+vec2(0.,.113));
   float line=.286+layer*.112+.108*sin(q.x*3.2+layer*7.)+.02*layer;
   float band=exp(-6.4*abs(p.y-line));
   float volume=smoothstep(.434,.711,front+.13*band-.066);
   vec3 lit=mix(vec3(.253,.144,.381),vec3(1.,.598,.543),sunset*.893);
   vec3 shade=mix(vec3(.049,.062,.166),vec3(.621,.305,.484),sunset*.926);
   float facing=clamp(.38+(front-edge)*6.37+.45*(1.-volume),0.,1.);
   c=mix(c,mix(shade,lit,facing),volume*band*(.46+.2*layer));
   c+=vec3(.41,.213,.146)*pow(max(0.,facing),3.)*volume*band*sunset;
  }
  vec2 star=p*172.;
  vec2 offs=texture2D(noiseTex,(floor(star)+.5)/256.).xy;
  c+=vec3(.63,.738,1.)*smoothstep(.957,1.,offs.y)*exp(-148.*dot(fract(star)-.5,fract(star)-.5))*y;
  float ribbon=.271+.121*sin(p.x*3.6-.92)+.061*sin(7.3*p.x);
  c+=vec3(.038,.156,.18)*exp(-14.*abs(p.y-ribbon))*(.37+.61*fbm(vec2(149.*p.x,6.*p.y)))*(1.-.78*k);
  c=mix(c,mix(vec3(.649,.504,.701),vec3(.987,.748,.637),k),.36*exp(-3.9*d));
  c+=vec3(.109,.093,.066)*exp(-19.*d);
  float radius=mix(.027,.018,k);
  vec2 lunar=(p-disc)/radius;
  float maria=fbm(lunar*2.8);
  float limb=sqrt(max(0.,1.-dot(lunar,lunar)));
  vec3 porcelain=mix(vec3(.825,.787,.843),vec3(1.,.929,.833),k)*(.733+.148*maria+.103*limb+.139*k);
  c=mix(c,porcelain,1.-smoothstep(radius-.00087,radius+.00087,d));
  gl_FragColor=vec4(c,1.);
}`)
const lightGL="uniform sampler2D shadowMap;\nfloat occlusion(vec3 p){\n vec2 q=vec2((p.x+.81*p.y)/44.,(p.z+.4*p.y-23.)/26.)+.5;\n if(any(greaterThan(abs(q-.5),vec2(.5))))return 0.;\n float s=0.;\n for(int i=-1;i<=1;i++)for(int k=-1;k<=1;k++){\n  float y=texture2D(shadowMap,q+vec2(float(i),float(k))*.00054).r*12.;\n  s+=smoothstep(.052,.143,y-p.y);\n }\n return .11111111*s;\n}\nfloat pointGlow(vec3 a){\n return exp(-2.83*length(a))/(.23+.29*dot(a,a));\n}\nvec3 warmth(vec3 p){\n if(p.y>3.||p.z>30.)return vec3(0.);\n float warm=0.;\n warm+=pointGlow(p-vec3(-11.200,1.036,19.798));\n warm+=pointGlow(p-vec3(-9.400,1.029,22.278));\n warm+=pointGlow(p-vec3(-6.720,1.027,22.848));\n warm+=pointGlow(p-vec3(-4.400,0.787,22.717));\n warm+=pointGlow(p-vec3(-3.780,0.910,23.968));\n warm+=pointGlow(p-vec3(0.080,0.787,28.510));\n warm+=pointGlow(p-vec3(4.750,1.084,23.536));\n warm+=pointGlow(p-vec3(7.980,1.077,22.980));\n warm+=pointGlow(p-vec3(9.160,0.991,22.335));\n warm+=pointGlow(p-vec3(11.540,0.795,19.737));\n warm+=pointGlow(p-vec3(12.770,0.787,17.214));\n return vec3(1.,.439,.133)*warm;\n}"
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
 `+lightGL+`
 void main(){
  if(pos.y<-.004)discard;
  float depth=pos.z-cam.z;
  float mist=1.-exp(-.012*max(0.,depth-7.));
  float clouds=texture2D(noiseTex,pos.xz*.0038).g;
  float dust=texture2D(noiseTex,pos.xy*.173).r;
  float bank=exp(-.4*max(pos.y,0.))*smoothstep(7.,32.,depth);
  vec3 color=tint*(.927+.12*dust);
  float fleck=texture2D(noiseTex,(pos.xy+pos.z*.86)*.289).a;
  color*=.955+.089*fleck;
  if(pos.y<1.24)color+=vec3(.035,.074,.098)*max(0.,1.-1.3*pos.y);
  color+=vec3(.08,.161,.217)*exp(-3.*abs(pos.y-1.31))*clouds*clouds;
  vec3 fog=mix(vec3(.335,.5,.684),vec3(.165,.301,.516),smoothstep(.02,.48,pos.y/depth));
  color=mix(color,fog,min(.76,mist*.91+bank*clouds*.39));
  color=mix(color,vec3(.252,.414,.598),.36*smoothstep(15.,32.,depth)*exp(-.12*max(0.,pos.y-3.)));color+=.051*vec3(.31,.66,.99)*exp(-.36*abs(pos.y-1.1))*clouds;
  if(pos.z>=33.){
  float level=smoothstep(0.,.368,pos.y/depth);
  float light=.51+.49*exp(-1.49*abs(pos.x/depth));
  color=color*vec3(.695,.463,.61)+mix(vec3(.397,.206,.25),vec3(.202,.068,.153),level)*light;
  color=mix(color,vec3(.868,.519,.577),.47*exp(-4.6*abs(pos.x/depth)));
  color=mix(color,mix(vec3(.426,.318,.545),vec3(.985,.691,.63),exp(-3.84*abs(pos.x/depth))),.304*smoothstep(28.,60.,depth)+.139);float rime=texture2D(noiseTex,(pos.xz+pos.y*.88)*vec2(.035,.102)).g; color=mix(color,tint*.89,.138); color+=vec3(.043,.063,.079)*smoothstep(.42,.785,rime)*smoothstep(.2,.56,tint.b);} if(pos.z<33.){color=color*vec3(.85,.66,.774)+vec3(.115,.042,.087);color*=1.-.58*occlusion(pos);color+=warmth(pos)*.82;} gl_FragColor=vec4(color,clamp(depth/48.,.001,1.));
 }`)
const splashXY=new Float32Array(6)
// Units: metres, seconds. Generate the same gravity/capillary modes for CPU contacts and for GLSL.
const modes=[[.27,.962,2.53,.036,-1],[-.73,.683,4.55,.022,1],[.83,.558,6.024,.013,-1],[.1,.995,10.23,.0064,-1]]
for(const m of modes)m[4]*=sqrt((9.81*m[2]+.000073*m[2]**3)*Math.tanh(m[2]*4))
const modeSource=modes.map(([x,y,k,a,v])=>'wave(pos,vec2('+x+','+y+'),'+k+','+a+','+v+');').join('\n')
function waterY(x,z,t){
 let y=0
 for(let i=0;i<4;i++){
  const m=modes[i]
  y+=m[3]*sin((x*m[0]+z*m[1])*m[2]+t*m[4])
 }
 function ring(X,Z,age,a){
  const r=Math.hypot(X-x,Z-z)
  return a*exp(-2.23*abs(r-1.38*age)-.84*age)*sin(14*(r-1.47*age))
 }
 if(t-surge<8)y+=ring(ripple[0],ripple[1],t-surge,.128)
 for(let j=0;j<12;j+=4)y+=ring(splashXY[j/2],splashXY[j/2+1],spirits[j+3],.073)
 return y
}
// Local damped-wave solver. Contact momentum excites the field and slopes feed water normals.
const sizeWet=192,cellWet=.10,waterStep=1/60,waveC=.78
const wetMap=texture(),pixelsWet=new Uint8Array(sizeWet*sizeWet*4)
let waterNow=new Float32Array(sizeWet*sizeWet),waterOld=new Float32Array(sizeWet*sizeWet)
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,sizeWet,sizeWet,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
function deposit(x,z,momentum){
 const i=Math.round((x+9.6)/cellWet),j=Math.round((z-4)/cellWet)
 if(i<2||i>sizeWet-3||j<2||j>sizeWet-3)return
 // Impulse per unit water mass. Small contacts receive a visual gain in the slope texture.
 const impulse=min(.0001,momentum*waterStep/(1000*cellWet**2))
 waterOld[i+sizeWet*j]+=impulse
}
function integrateWet(){
 const gain=(waveC*waterStep/cellWet)**2
 for(let y=1;y<sizeWet-1;y++)for(let i=y*sizeWet+1,end=i+sizeWet-2;i<end;i++){
  const h=waterNow[i]
  const lap=waterNow[i+1]+waterNow[i-1]+waterNow[i+sizeWet]+waterNow[i-sizeWet]-4*h
  waterOld[i]=h+.942*(h-waterOld[i])+gain*lap
 }
 const tmp=waterOld;waterOld=waterNow;waterNow=tmp
}
function normalsWet(){
 for(let i=sizeWet+1;i<waterNow.length-sizeWet-1;i++){
  pixelsWet[i*4]=128+Math.round(max(-127,min(127,1.64e10*(waterNow[i+1]-waterNow[i-1]))))
  pixelsWet[i*4+1]=128+Math.round(max(-127,min(127,1.64e10*(waterNow[i+sizeWet]-waterNow[i-sizeWet]))))
 }
 gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,wetMap)
 gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,sizeWet,sizeWet,gl.RGBA,gl.UNSIGNED_BYTE,pixelsWet)
}

// Displaced water in camera space, distributed logarithmically to concentrate geometry near the lens.
const tideVS=`
 attribute vec2 pt;
 varying vec2 uv,where,swell;
 uniform vec4 cam;
 uniform vec3 pulse;
 uniform vec4 spirit[3];uniform vec2 spray[3];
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
  ${modeSource}
  ring(pos-pulse.xy,pulse.z,.128);
  for(int i=0;i<3;i++)ring(pos-spray[i],spirit[i].w,.073);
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
const viewPass=program(VS,uniforms+`
 uniform sampler2D scenery;
 void main(){
  vec4 land=texture2D(scenery,uv);
  vec2 p=vec2((uv.x-.5)*aspect,uv.y-cam.w);
  float h=smoothstep(.03,.14,p.y)*(1.-smoothstep(.19,.35,p.y));
  float far=smoothstep(.69,.979,land.a);
  vec2 wind=vec2(13.*p.x-.185*t,65.*p.y+sin(4.1*p.x-.21*t)*.83);
  float frost=N(wind)*.57+N(2.18*wind-.073*t)*.31+N(4.35*wind)*.12;
  float mist=smoothstep(.36,.82,frost)*h*far*.147;
  vec3 c=mix(land.rgb,vec3(.655,.836,.968),mist);
  gl_FragColor=vec4(c,1.);
 }`)

function tides(){
 use(viewPass);sampler(viewPass,'scenery',1,land.tex);quad(viewPass)
 use(lake);sampler(lake,"contacts",4,wetMap);sampler(lake,'scenery',1,land.tex);sampler(lake,'mirrorMap',2,reflection.tex)
 gl.uniform2fv(lake.u('spray[0]'),splashXY);gl.uniform4fv(lake.u('spirit[0]'),spirits);gl.uniform3f(lake.u('pulse'),ripple[0],ripple[1],time-surge)
 gl.bindBuffer(gl.ARRAY_BUFFER,waveGrid);attribute(lake,'pt',2,2,0)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,waveTriangles)
 gl.enable(gl.DEPTH_TEST)
 gl.drawElements(gl.TRIANGLES,bedIndex.length,gl.UNSIGNED_SHORT,0)
 gl.disable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT)
}

const lake=program(tideVS,uniforms+`varying vec2 where,swell;
uniform sampler2D scenery,mirrorMap,contacts;
uniform vec3 pulse;
uniform vec4 spirit[3];uniform vec2 spray[3];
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
float strand(vec3 source,vec2 view,vec2 tilt){float d=source.z-cam.z;vec2 diff=view-vec2(source.x-cam.x,source.y+cam.y)*1.025/d;return exp(-119.*abs(diff.x+tilt.x*.42)-24.*abs(diff.y-tilt.y*1.85));}
void main(){
 vec4 scene=texture2D(scenery,uv);vec3 c=scene.rgb; if(scene.a<.997 && scene.a*48.+.074<where.y-cam.z)discard;
 float screenY=cam.w-uv.y;
 float depth=1.025*cam.y/max(.001,screenY);
 vec2 pos=where;
 float edge=shore(pos.x)-pos.y;
 vec2 view=vec2((uv.x-.5)*aspect,screenY);
 if(edge<-.09)discard;{
  vec2 st=pos*vec2(1.07,2.87);
  vec2 slope=.138*swell+.011*normalMap(st,t*.77)+.0055*normalMap(3.8*st,-t*.89);
  vec3 light=vec3(0.);
  vec3 fire=vec3(0.);
  for(int i=0;i<3;i++){
   vec4 a=spirit[i];
   vec2 local=pos-a.xz;
   float f=exp(-1.86*dot(local,local));
   float intensity=smoothstep(-.66,.24,a.y);
   slope+=wake(pos-spray[i],a.w)*.044;
   vec3 color=i==1?vec3(1.,.53,.29):vec3(.05,.81,1.);
   light+=color*f*(.14+.23*intensity);
   fire+=color*exp(-8.*abs(local.x)-1.25*abs(local.y))*.42*intensity;
  }
  slope+=wake(pos-pulse.xy,pulse.z)*.113;
  vec3 normal=normalize(vec3(slope.x,1.,slope.y));
  vec3 dir=normalize(vec3(view.x,-view.y,1.025));
  
// Moving microfacets. Caustics and the glint train share the eye ray and the actual wave normal.
  vec2 contact=(pos-vec2(-9.6,4.))/19.2;
  float inside=smoothstep(.005,.055,min(min(contact.x,contact.y),min(1.-contact.x,1.-contact.y)));
  slope+=(texture2D(contacts,clamp(contact,.005,.995)).rg-128./255.)*.055*inside;
  vec2 cap=vec2(sin(dot(pos,vec2(13.,9.7))-12.67*t),cos(dot(pos,vec2(-19.1,11.))+14.72*t));
  vec2 fine=texture2D(noiseTex,(pos*vec2(3.5,8.)+vec2(-.92,1.96)*t)/256.).gb-.5;
  vec3 micro=normalize(vec3(-slope.x+.016*cap.x+.043*fine.x,1.,-slope.y+.018*cap.y+.065*fine.y));
  float lunarX=mix(-min(.586,.383*aspect),-min(.072,.106*aspect),travel);
  float lunarY=mix(.422,.119,travel);
  vec3 moonDir=normalize(vec3(lunarX,lunarY,1.025));
  vec3 halfRay=normalize(moonDir-dir);
  float alignMoon=clamp(dot(halfRay,micro),0.,1.);
  float distanceToDisc=length(reflect(dir,micro)-moonDir);
  float beam=exp(-distanceToDisc*8.);
  float sharp=pow(alignMoon,2450.)*1.87+pow(alignMoon,128.)*.24;
  float road=exp(-5.4*abs(view.x-lunarX)-2.3*abs(view.y-lunarY));
  float facet=texture2D(noiseTex,(pos*vec2(5.5,18.)+vec2(1.,-2.3)*t)*.00390625).r;
  float shimmer=smoothstep(.60,.95,facet+.17*cap.x+.085*cap.y)*(.36+.64*smoothstep(-.02,.07,slope.y));
  float veil=.54+.46*cos(pos.x*.92+pos.y*.69-t*.52+.78*cap.y);
  vec3 opal=mix(vec3(.18,.8,1.),vec3(.59,.43,1.),veil);
  vec3 moonlight=vec3(.44,.79,1.)*(.49*beam+road*.11)+vec3(.89,.965,1.)*sharp;
  moonlight+=shimmer*(vec3(.66,.904,1.)*1.47*road+opal*(.146+.31*veil));
  moonlight+=.082*opal*veil*smoothstep(.023,.11,abs(slope.x-slope.y));
  moonlight+=shimmer*light*.9;
  float reflection=.0204+.9796*pow(1.-clamp(dot(normal,-dir),0.,1.),4.);
  vec2 offset=slope*vec2(.291/aspect,.628)*smoothstep(-.01,.14,screenY);
  vec3 reflected=texture2D(mirrorMap,clamp(uv+offset,.001,.999)).rgb;
  float foam=1.-smoothstep(.0,.16,edge+1.45*slope.x);
  
  float caustic=1.-smoothstep(.01,.06,abs(fbm(pos*2.91+slope*3.+vec2(t*.17,t*.14))-.54));
  float near=smoothstep(.05,.79,screenY);
  // The submerged beams lie on two different depth planes and refract through the wave normals.
  vec3 transmitted=refract(dir,micro,.7502);
  vec2 floorPos=pos+transmitted.xz*2.78/max(.18,-transmitted.y);
  vec2 midPos=pos+transmitted.xz*.92/max(.18,-transmitted.y);
  vec2 bottom=floorPos*vec2(.68,.83);
  float warp=N(bottom+vec2(t*.12,-t*.26));
  float ray1=N(bottom*2.1+.67*warp+.19*t);
  float ray2=N(bottom*1.42+vec2(.345,-.32)*t+ray1*.42);
  float lace=1.-smoothstep(.014,.105,abs(ray1-ray2));
  float galaxy=sin(.866*bottom.x+.34*bottom.y+.41*t)+.41*sin(2.1*bottom.x-.186*t+.89*ray1);
  vec3 dye=mix(vec3(.063,.21,.361),vec3(.231,.073,.251),smoothstep(-.7,.82,galaxy));
  float thick=smoothstep(.063,.54,screenY);
  vec3 deep=mix(vec3(.014,.087,.203),dye*(.365+.59*ray2),thick);
  deep+=vec3(.008,.148,.207)*lace*(.15+.85*ray2)*thick;
  vec2 shoal=midPos*vec2(4.5,5.2)+vec2(.135*t,-.061*t);
  float pearl=texture2D(noiseTex,(floor(shoal)+.5)/256.).b;
  float pin=step(.94,pearl)*exp(-108.*dot(fract(shoal)-.5,fract(shoal)-.5));
  deep+=opal*(.35+.39*sin(t*2.6+pearl*632.))*pin;
  // Graphic tonal breaks along moving wave crests, softened in the distance.
  float crest=slope.y*6.9+.23*cap.y+.14*cap.x+.22*fine.y;
  float ink=smoothstep(.58,.64,crest)*(1.-smoothstep(.71,.77,crest));
  float shine=smoothstep(.59,.688,crest)*(.25+.75*veil);
  vec3 water=deep*.41+reflected*(.488+.393*reflection)*vec3(1.,.922,.978)+light*.683+fire*.759;
  water+=vec3(.122,.053,.071)*exp(-1.7*screenY);
  water+=vec3(.972,.572,.226)*smoothstep(.819,.985,reflected.r)*smoothstep(.574,.748,reflected.g)*.454;
  water+=mix(vec3(.024,.313,.46),vec3(.218,.057,.355),veil)*shine*(.21+.68*thick);
  water+=vec3(.29,.388,.59)*ink*(.35+.62*road)*(.26+.53*thick);
  water+=opal*.089*caustic*thick;
  float ribbon=sin(pos.y*4.9+pos.x*.7-2.12*t+warp*2.5)+sin(pos.x*2.4-t+3.*slope.x);
  float ridge=1.-smoothstep(.01,.086,abs(ribbon-.47));
  water+=mix(vec3(.15,.745,.911),vec3(.427,.218,.846),veil)*ridge*thick*ray2*.25;
  water+=moonlight*vec3(.593,.319,.238);
  water+=vec3(.091,.086,.234)*lace*thick*(.56+.44*veil);
  for(int n=0;n<3;n++){
   vec4 fish=spirit[n];
   vec2 delta=pos-fish.xz;
   delta=pos-spray[n];float r=length(delta);
   float crest=abs(r-fish.w*1.61+.026*sin(delta.y*4.+delta.x*6.));
   vec3 tone=n==1?vec3(1.,.56,.17):n==2?vec3(.52,.37,1.):vec3(.134,.96,1.);
   water+=tone*(exp(-crest*32.)+.46*exp(-abs(crest-.124)*51.))*exp(-1.73*fish.w);
   vec2 shadow=view-vec2(fish.x-cam.x,cam.y+fish.y)*1.025/(fish.z-cam.z);
   shadow+=vec2(.37*slope.x,.91*slope.y);
   water+=tone*exp(-16.*abs(shadow.x)-31.*abs(shadow.y))*.57*smoothstep(-.2,.52,fish.y);
  }
  float ribbons=0.;
 ribbons+=strand(vec3(-11.200,1.036,19.798),view,slope);
 ribbons+=strand(vec3(-9.400,1.029,22.278),view,slope);
 ribbons+=strand(vec3(-6.720,1.027,22.848),view,slope);
 ribbons+=strand(vec3(-4.400,0.787,22.717),view,slope);
 ribbons+=strand(vec3(-3.780,0.910,23.968),view,slope);
 ribbons+=strand(vec3(0.080,0.787,28.510),view,slope);
 ribbons+=strand(vec3(4.750,1.084,23.536),view,slope);
 ribbons+=strand(vec3(7.980,1.077,22.980),view,slope);
 ribbons+=strand(vec3(9.160,0.991,22.335),view,slope);
 ribbons+=strand(vec3(11.540,0.795,19.737),view,slope);
 ribbons+=strand(vec3(12.770,0.787,17.214),view,slope);
 water+=vec3(.55,.261,.09)*ribbons*(.19+.47*smoothstep(-.03,.037,slope.y));
   // Cool transmission through blue water with warmer light only in the lantern reflections.
  float luminance=dot(max(vec3(0.),water),vec3(.267,.61,.123));
  float poolDepth=smoothstep(.071,.589,screenY);
  vec3 azurite=mix(vec3(.016,.204,.488),vec3(.002,.066,.251),poolDepth);
  vec3 skyLight=vec3(.09,.438,.819)*luminance+.139*vec3(.081,.435,.946)*lace*thick;
  float sunSpark=smoothstep(.552,1.19,luminance);
  float source=smoothstep(.72,.969,reflected.r)*smoothstep(.518,.81,reflected.g);
  float highlight=max(.69*sunSpark,source*.79);
  vec3 clearBlue=azurite+skyLight+vec3(.328,.324,.22)*max(0.,luminance-.431);
  clearBlue+=vec3(.042,.103,.154)*sin(.341*pos.x-.288*pos.y+.27*t)*(.21+.54*ray2);
  clearBlue+=vec3(.24,.325,.416)*shimmer*(.33+road)+vec3(.079,.256,.342)*ridge*thick;
  water=mix(clearBlue,water,highlight)+vec3(.311,.278,.247)*sunSpark;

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
// Two sampled Blender surfaces. Bare cliffs break through drifts on the steep faces.
const heights=atob('DIgMjQyQDJMMmAyRDJEMjwyRDJoMmAybDJUMkQyWDJUMngycDJcMlgyQDJcMmAyaDJoMkAyRDI8MkgyYDJIMkgyLDIoMkAyPDJUMjwyLDIsMiQySDJMMkgyRDIkMjwyQDJYMmQySDJMMjwyTDJoMmQycDJQMkwyWDJYMngyaDJcMlAyPDJcMlwyaDJgMjwyQDI0MkwyWDJEMkQyJDIoMjwyPDJUMjgyLDIoMigyTDJIMlAyQDIoMkAyRDJgMmQyTDJQMjwyVDJoMmgydDJQMlAyVDJYMngyZDJcMkgyPDJYMlQyZDJUMjQyPDIsMkwyUDJEMkAyHDIsMjgyQDJUMjQyMDIoMiwyUDJMMlQyQDIwMkQySDJoMmQyVDJUMjwyXDJoMmwycDJMMlAyUDJcMnQyYDJcMkAyPDJUMlAyZDJMMjQyODIsMkwyTDJEMjwyHDIwMjQyRDJUMjQyODIoMjgyVDJQMlwyQDI4MkwyTDJwMmQyWDJUMkAyZDJoMnAycDJMMlQyTDJgMnAyWDJYMjgyPDJQMkwyYDJAMjQyMDIoMkwyRDJEMjgyHDIwMjQyTDJUMjgyPDIoMkAyWDJUMmAyQDJAMkwyVDJ0MmQyYDJQMkQyZDJkMnQyaDJIMlAyRDJgMmgyWDJUMjAyPDJIMkwyXDI8MjQyKDIoMkwyRDJIMjQyIDI0MjQyVDJQMjwyQDIsMkgyWDJcMmQyQDJIMkwyWDJ4MmQyZDJMMkgyZDJkMnQyYDJIMkwyQDJgMmAyVDJQMiwyPDJAMkwyWDI0MjQyJDIsMkwyQDJMMjAyJDI4MjgyXDJQMkQyQDIwMlAyXDJkMmgyRDJQMkwyYDJ4MmQyZDJAMjgyUDJUMnQyZDJUMlQyRDJoMnAycDJsMkgyVDJUMmQydDJUMlQyODI8MlQyUDJcMkAyLDI0MjAyUDJMMkAyODIcMjgyQDJQMlQyNDI8MjAySDJkMlgyYDJEMkQyWDJcMnwyaDJcMlQySDJsMmwycDJoMkQyVDJMMmQybDJQMlAyMDI8MlAyTDJcMjgyLDIwMjAyVDJEMkQyNDIgMjwyQDJUMlQyODJAMjAyUDJkMlwyZDJAMkgyVDJgMnwyYDJcMlAySDJsMmgycDJcMkAyTDJEMmQyZDJMMkgyKDI8MkgySDJUMjAyLDIoMjAyUDJAMkQyMDIkMjwyQDJcMlAyPDJAMjQyWDJkMmAyZDJAMlAyVDJkMnwyYDJgMkgyTDJoMmQycDJUMkAySDJAMmAyXDJMMkQyJDI8MkQyTDJQMiwyMDIkMjgyVDJEMkwyLDIsMkQySDJkMlQySDJIMjwyZDJoMmwyaDJEMlgyWDJsMnwyYDJgMkgyUDJoMmAycDJMMkAyRDJAMmAyUDJIMjgyIDI8MjwyUDJMMiwyMDIkMjwyUDJIMkwyLDI0MkQyTDJsMlQyTDJIMkAyaDJkMnAyZDJIMlgyVDJwMnQyXDJcMkAyUDJgMmAybDJEMkAyPDI8MlwyTDJIMjQyIDI8MjwyUDJIMiwyNDIkMkQyVDJMMlQyMDI8MkgyVDJwMlQyVDJIMkgybDJoMngyYDJMMlgyVDJ0MnAyYDJYMjgyUDJYMmAyZDI8MjwyNDJAMlwySDJIMiwyJDI8MjgyVDJEMjAyMDIkMkwyUDJUMlAyMDJEMkgyXDJwMlgyWDJEMlAybDJoMngyWDJMMlQyUDJ0MmgyXDJkMkQyWDJcMmwyfDJcMlwySDJQMmwyZDJsMkgyPDJIMkQyZDJUMkQyODIkMkAyRDJQMkwyKDI0MiwyRDJcMkgyTDIwMjgyVDJYMnAyWDJMMlAyTDJ0MnAycDJkMkgyYDJgMnQyfDJcMlwyRDJUMmgyYDJoMkQyPDJAMkAyYDJIMkAyMDIgMkAyQDJQMkgyKDI0MiwyTDJcMkwyUDIwMkAyUDJcMnQyVDJQMkwyUDJ0MmwycDJcMkQyXDJYMnQybDJUMlQyPDJUMmAyXDJgMjgyODI4MkAyXDJEMkAyKDIgMkAyPDJUMkAyLDI0MiwyUDJYMlAyUDIwMkQyUDJgMnAyVDJUMkgyVDJ0MmgydDJYMkgyWDJYMnQyaDJUMkwyNDJQMlgyWDJYMjAyODIwMkQyWDJAMkQyKDIoMkQyRDJYMkAyNDI4MjQyXDJcMlgyVDI4MlAyWDJsMngyWDJcMkwyXDJ4MmwyeDJUMkwyWDJYMngyZDJUMkgyNDJUMlAyXDJQMiwyODIsMkQyVDJAMkAyIDIsMkAySDJcMkAyPDI4MjgyYDJcMmAyUDI8MlgyWDJ0MnQyXDJcMkgyYDJwMmwycDJMMkwyUDJUMnAyWDJQMjwyMDJQMkwyXDJIMiwyNDIoMkgyUDJEMkAyJDI0MkQyTDJgMkQyRDI8MkQyaDJkMmwyVDJEMlwyXDJ4MnAyXDJcMkgyZDJsMmwybDJIMkwySDJYMmwyVDJQMjQyMDJMMkgyXDJAMiwyNDIsMlAyUDJIMkAyJDI4MkAyVDJgMkQySDI4MkwyaDJgMmwyUDJIMlwyXDJ8MmwyYDJYMkgyaDJoMmwyZDJAMkgyQDJUMmQySDJsMlAySDJcMlwydDJgMkwyRDY0NlQ2WDZYNlA2LDY4NjQ2SDZYNjw2PDYoNjA2TDZMNlw2QDY4NkA2RDZsNmQ2YDZYNkQ2ZDZoNnw2fDZcNmA2UDZoNnw2cDZwNlA2UDZcNlw2dDZYNkw2PDY0NlQ2UDZYNkg2KDY0NjA2TDZUNjw2PDYkNjg2TDZQNmA2QDZANkQ2TDZwNmQ2aDZUNkQ2ZDZkNnw2cDZYNlw2TDZoNnAyaDJoMkAySDJMMlQyaDJMMkQyNDIwMlAySDJUMjwyKDI0MiwyUDJMMjwyPDIgMjwySDJUMmAyPDJEMkAyUDJwMmAyZDJMMkQyYDJgMnwyaDJUMlQyRDJoMmwyaDJgMjwySDJIMlQyZDJEMkQyLDIwMkwyRDJUMjgyKDI0MjAyWDZQNkg2QDYoNkg2UDZgNmQ2RDZMNkQ2XDZ0Nmg2cDZQNlQ2aDZoNoQ2aDZcNlQ2SDZsNmg2bDZcNjw2SDZENlw2ZDZINkQ2KDY0Nkg2SDZUNjQ2MDYwNjQ2WDJMMkwyPDIsMlAyVDZsNmg2TDZQNkQ2ZDZ0Nmg2bDZMNlQ2YDZoNoA2ZDZcNkw2RDJoMlwyZDJQMjgyRDY8NlgyWDJAMjwyIDI4Mkg2TDZYNjQ2NDYwNjw2YDZQNlQ2PDY0NlQ2WDZwNmQ2UDZYNkw2cDZ4NnQ2cDZMNlg2XDZsNnw2XDZcNkQ2SDZkNlg2ZDZINjQ2QDY8Nlw2UDZENjw2JDZANkQ2UDZYNjQ2PDY0Nkg2ZDZQNlg2QDY8NlQ2WDJ4MmAyVDJUMkw2cDZwMnQybDZINlgyWDJsMnQ2WDZYNkA2SDZcNlAyXDI4MjAyNDI0MlgyRDZgNlQ2NDZINkQ2WDZcNjw2PDYsNjw2VDZMNlg2ODYwNjw2QDZkNlQ2SDZENjA2WDZgNmw2aDZMNlg2VDZwNoA2cDZwOlQ6YDp0OnQ6iDpoOlw6VDpQOnA6ZDpoOlQ6ODpIOkQ6WDpYOjw2PDYkNkA2UDZQNlg6MDosNjg2QDZgNlA2UDZENjw2YDZkNng2aDZQNlg2VDZ0Nnw2cDZsNkw2XDZoNmw2eDZUNlA2RDZINmg2WDZcNkA2KDY8MjgyVDJMMjg2NDYgNkA2TDZMNlQ2LDY4Njg2RDZkNkw2UDY8NjwyXDJcMnQyYDJMMlQyTDJ0MnAyaDJgMkAyWDJcMmgydDJQMlAyPDJIMmAyVDJcNjg2MDY4Njg2WDZINjw2NDYgNkQ2SDZUNlA2NDZANkA2WDZsNlw2XDZENlA2aDZoNnw2YDZYNlg2VDZ8NnQ2cDZoNkw2YDZcNnA2cDZQNlA2ODZMNmA2WDpgOjg6NDo8OkQ6YDpINkA2MDYkNkw2TDZcNlQ2ODZENjw2XDZoNlw2XDZENlQ2aDZwNoQ2YDZYNlA2UDZ0Nmg2bDZYNkQ2WDZQNmw2ZDZINkg2LDZINlQ2UDZUNiw2NDY0NkA2XDZENkQ2MDYwNlQ2VDZoNlQ2PDZINkQ2bDZsNmA2YDZENlg2ZDZ0NoA2YDZgOlQ6YDp8OnA6dDpQOkQ2UDZQNnA2YDZMNkQ2LDZMNlA2VDZQNjA2ODY0Nkw2YDZINkw2NDY8NlQ2WDZsNlQ2SDZMNkw6cDZsNmg2YDZANlw2YDZ0Nnw2XDZgNlA2XDZ0Nmg2cDZINkA2TDZMNmw2WDZMNkA2LDZINkQ2TDZENiQ2MDIsMkg2VDZMNlA2MDYsNjw2QDZcNkQ2PDY4OjA6WDpYOmA6WDo4Okw6TDpoOnQ6YDpgOkg6XDpwOnA6hDpoOmA6YDpkOoQ6eDp4PmQ+TD5oPmQ+eD5sPkg+SD48PlA+YD5UPlQ+LD40Pjw+SD5gOkQ6QDo0OjQ6XDpcOmQ6TDo0OkQ6RDpoOnA6YDpoOlA6YDp0Ong6hDpcOlg6WDpgOoA6aDpsOkw6PDpYOlA6ZDpUOjw6PDosOlA6UDZMNkQ2IDYwNjQ2QDZYNkA2QDY0Njw2WDZYNmg2UDZANkw2SDZsNmg2XDZYNkA2YDZoNnQ2eDZQNlQ2TDZgNnQ2YDZgNkA2PDZQNlA2aDZQNjw2ODYsNkw2TDZMNkQ2JDY0NjQ2TDZcNkA2RDYwNkA2XDZcNnA2VDZMOlQ6WDqAOnQ6cDpkOkw6bDpsOnw6eDpUOlQ6SDpkOnQ6ZDpkOkQ6RDpQOlA6aDpIOkA6ODowOlQ6UD5YPkg+LD5APkA+XD5cOkg6SDowOkw6ZDpkOng6TDpMOlA6WDaANmw2bDZcNlQ6cDpsOoA6bDpMOkg2PDZYNmA2WDZYNjQ6PDpEOlA6ZDo8Ojg6KDosOkw2SDZYOkQ6MDpAOjw6YDZgNlQ6VDpAOmA6bDp0Ong6UDpcOlg6ZDqEOmw6dDpYOlA6aDpoOoA6bDpcOlQ6SD5oPmg+YD5QOiw6QDpEOlQ6YDpEOkA6LDo4OlQ6VDpkOkg6PDpIOkQ6bDpkOmA6WDpIOmQ6aDp4Onw6WDpgOlg6cDp8Omg6cDpIOkw2XDZgNnw2YDZUOkw6QDpkOmA6YDpMOiw6QDpAOlw6YDpIOkg6JDo0Okg2SDZUNjQ2NDY8Nkg2aDpUOlA6QDogOjw6QDpYOmQ6TDpUOkQ+YD50PnA+fD5UPlQ+XD5gPoA+cD5wPlw+UD50PnQ+hD54Plg+XEJQQmxCeEJkQmRCREJQRlRGWEJoQkhCQEI4QjhCXEJUQlRCQEIsQkhCTEJoQmg+VD5YPkQ+aD50Qmg+bD5EPlA+VDpkOoQ6dD5wPlw+UD5sPmg+eD5gPkw+VD5EPmg+ZD5UPkw+LD5APkQ+SDpUOjQ6PDowOjg6VDpIOlA6NDYkNjw2QDZkNlw2VDZYOkg6bDpsOnQ6dDpQOlA6UDpgNng2YDZkNkw2TDZkNmA2dDZUNkQ2SDY8Nlw2VDZMNkA2KDZANkQ2VDZYNjQ2ODYkOjg6VDpMOlg6NDo0NkQ2TDZsNlw2VDZQOkg6bDpwOnw6eDpYOmQ+XD50PoQ+dD5wPlA+WD5oPmQ+eD5UPkA6QDpEPmQ+WD5YPkg+MD5EPkQ+WD5UPjg+QD4wPkw+YEJgQmRCQEJIQkxCVEJ0Qlg+XD5IPlA+cD50PoQ+aD5QPlg6VDp0OnQ6bDpoOkg6WD5kPmg+aD44OjQ6LDosNlQ2SDZUOjA6JDpAOkQ6YD5MOjw+ODokOkg6XDpkOmw+RD5QPlQ+YD58OnA+bD5cPmA+gD54Pog+bD5YPmA+VD58PnQ+bD5cPkQ+WD5cPmw+cD5QPkw+QEJIQmBCVEJUQjA+ND5IPkw+aD5UPkw+RD48PmA+ZEJwQmhCTEJYQlhCeEKEQnBCdEJYQmBCdEJ0QohCaD5gPmA+WD50PmQ+YD5QOjQ6TDpQOmg6ZDpEOkg+MD5MPlg+VD5YPjQ+ND5APkw+bD5cPlg+PD4sPlA6UDpkNlg2RDZYNlQ6cD5YPkw+WD40PkA6WDpkOoQ+cD5sPmxCZEKAQoBCjEZ0RkhCWEJYQnxGgEZgQmBCQEJcQmxCbEJ4RkxGSEZMRlRGeEpgSmBKTEo4SlBKVEpkSmBKREpISjhKXEpoSmBGZEZERlRGYEZwRoxGcEZsRlxGZEZ4RnBCeEJgPkw+WD5YPng+eD5sQlRCPEJUQlxCYEJoQkBCQEI4QjxCXEJQQlBCMEIoQjg+OD5YPkQ+QD5EPjg+XD5cPlg+UDo0Okw2VDZsNoA2bDpsOlg+ZD6APnQ+fD5UPkQ6TDpMOnA6YDZYNkw2NDZQNlA6XDZcOjQ6ODosOkQ6WDpEOkg6LDo0Okg6SDpgOkg6PDo4OjQ6YDpgOmg6XDpAOlQ6TDpsOng6YDpoOkw6YDp4PnQ+gD5cPlA+WEJcQoBCbEJkQlBCPEJUQlBCZEJUQjQ+PD40PkxCWEJQQlxCOEZERkBCUEJwQkxGSEJMQkxCdEZ0RoBGYEZMRlxGYEZ0QnBCZEJgQlBCaEJ4QnhCeEJQQlA+SD5UPnA+WD5UPkA+OEJMQkxCUD44OiA6JDocOkQ6TDpIOkg6LDpIPlBCVD5sPkw+RD44PkQ+bD5sPoRCcEJYQmBCYEKMQoRCcEJsQlhCdEZwRnhGdEJUQlhCSEJUQmhCUEJYQjRCOEJQQlhCdEJcRkxGREY4RlhGXEZYRlRGPEZMRlBGbEZ8RmhGYEZERlRGdEZ0RnxGaEZoRmhGdEaQRoRGeEpoSkxGaEZoRnhGdEZURlRGQEZQQlhCTEJIPig+ND5MPlQ+YD5IPkhCPEIsQlRCWEJgQkxCMEJQQkxCdEKARmBGUEI8QlA+YD5gOng6XDpkOmw+bEJwQmxCdEJkQlBCcEJwQpBCmEKERohKWEp0SohKgEpsSkBGTEZcRmhKiEpcSlRGREY8SlhKWEpkSlhKPEpQTkhSbFJoUlxSVFI4UlRSWFJoUnxSWFJYUlBSWE6ATnhOgE5oTmBOeE54ToxOfE5sTmROUE5kSmRGZEZkRjxCREJIQlxCeEJoRkxGMEIwQkxCVEZoRkxGMEY4RjBGWEZQRkhGQEYkQkBCQEJcPmxCTEJUQlBCYEJwQmA+bD5IOkg6YDpkOog6eDpwPmxCVEJwQnBCZEJUPjg+QDo8OlA6YDpIOkg6KDowOkQ6SDpYOjw6NDo0OjQ+VDpMOkw6TDo8PlA+UD5kPmQ6TDpQOkQ6YDp4PnQ+dD5MPkg6WDpgOoA6aDpkPlQ+SD5sPmxCcEJcQkRCTEZERmRGaEZUSlRKNEpASkxGUEZcRjxGPEY4RjxCaEJkRnBGZEpMSkxKVEZ4RnxKaEpgSkxKdEqASoROfE5USlxKUEpcRnhGXEZgRkhGSEZkRmRKcEpIRjhCPEI8QlhCUEJEQkBCLEJEQkhGOEJAPiQ6MDooOjQ6XDpUOmA6VD5YQmhCWEJwQlhCUD5YPlBCdEKARohGiEpcSmBGZEZ8RohGcEZ0SlBKTEpgSmBKbEpMSjhKREZASlBGTEZURlRGMEpIRlxKdEpwTlBOVE5ITmBObEpsTnhOVEpgTnROdE6YTnBOYE5cSlBKfEqASpBOhE5kTnBSaFJ8UnxOcE5oTkBORE5gTmBOcE5ETjhKMEowRlBGSEJIQjxCJEJIQkhCYEJoRlRGTEY0RlhGdEZsRmhGUEZkRmxKgEqcSnBKXEZERkBCbD5oPng+bD5gQmRCVEZ8RpBGhEaIRmhKaEqASoRKoE6AUlxSTFJIUmxSYFJgTkhKNEpQTlhOeFJkUkBOQE4wTlBOXE5gUmxSTFJYVmBaZFqAWmhaZFpUWlRebFpwWoxafFpoWmxaYFqMWpBWjFaAVmRWbFZsVnBWgFZsVmxaPFY0UlBOSEpYSjxGLEY8RkBGcEpoTjhKJEYURkBGVEpgSmBKPEpESkBKWEp0SlhKXEo8RkRGVEJkQoRCaEJgQmRGVEaARnBGbEJkPjw+UD5YPng+fD5sQmxCWEZYRmBGPEJMQjBCKEIoPjg+XD5IOkA6MD4cOkQ6TD5UPlA+OD5MPjw+VD5sPmA+cD5QQkw+XD5gPoA+ZD5cPlA+UD58PnRCaD5YPjg+TD5MPmg+bD5UPlhCOEJUQmBCXEZkRjxGPEpESkxKbE5YTlhOSFI0UlBOTE5kSlhKREpQSkhKcEqESoROiFJgUlhOYE50SpxOgE5sTlxObE6QUoRShFJYUkBSRE5ESmBGYEZUSkhKNEpYTlxOXE5MSixKMEY4RkBGXEZIQlRCQEZERlBKLEJMPkQ6ODpAOjw6ZDpsOng6hEJoRmxGXEZwQnRCWEJgQlRCbEKURpRKkE5cTkROVE5YUmxOZE5gUjxSKFJMTlhOZE5cTjRORFIoTkxKbEpYSnBOVE5UUmRScFKQVnhWaFZcVlxWeFKEVoxWdFZcVnxWdFaMVoBWXFJgUlBSbFKEUohSmFZsWlxaSFpIWnBaVFpQVjhWKFZEVkRSYFJUUjRSOE4sTlBKYEpURmBGPEZQRmBGeEqUSnBOXEpUSlxKfEqASoxOdE5oTnxSdFKQUnRSVEpQRjRGUEJgQmRCgEJcRlRGTE5wTpBSfFKETnhSWFJsUmhWdFZcVjhWNFYsVmBaXFpAVkhSNFJMUlxWaFpsWkBWVFZMVjRWZFZoWnhadF5cXoRieGaEYoRieGJ8YmhmdGZ4ZoBioGZsZnBmYGZ4ZohmdGKEZlBiSGJUYkxeaF5gXlBiLF4MVjRSSE5ITkhKKEo4SkRKaE5wUjBOPEowSkBKZE5kToBOUE5ETlBOWE6EToBOcE5gSkxKYEZsRnxGhEZoRmxGZEpoTmxKWEZcRjhCMD5MPlxCgEZwSmBKWE5ETkBKNEZEQkBCLEI4QjBCTEJMPkA+RD40Pjw+VD5cPnQ+VD5MQkg+UD6APnhCgEJoRkRCXEJkPnw+eD5YPlQ+TD5kQmRCWEJYPjA+ND48Pkg+ZD5QQlBGPEY4RlRGVEpkSlRKPE5QTkhSdFJ0VmRWaFZQWlhWZFZsUnxSYFJkTmBObE6UUpBSmFZ4WkhWaFZwUphWhFZkVmRWVFZsWmhaUFZQVixWKFI0TjxKYEpETkBONE5IUlBSUFJYUkBSQE5ITjxKZEpkSmRGaEpMSmBKPEJQPmA6SDpQOkg6YDqAOoA+kEJ4SlRGXEZgRnRCZEJgRlxGWEqATnhSdFZcVixWRFY8VlBWYFY8VkBWLFZEVlRaUFZcVkhWTFZEVlBWfFZwUnhWdFZcWoBaiF6YYpRidGJoYkxeZF6MXoBeiF5gXnBidGJoXnReVFpcWlhaWFqEXohejGJwZixiRGI8YlxiaGJAXjRaKFpAWkhaWFpsWjxaSFpAVkxSeE50TmxOXE5cTnxOhFKcUnhSXE5oTmRSgFKAUoxWiFZoVmxaYFpkWnBaOFI4TiRKNEZcRmBGfEpkTkxORFpgWnRaeFpsXmxeTF5EXjReRFpIVjBWOFY4WlBeXF5cXlxeSFpQWnRecGJ4YlxeaF5sXjhacF54XoBenGKEaoRueG6EbqBueGqIanxudHJwbnxumG6IbnxyaHJIcmRyaHJcblBqPG4wajxmWGZoZlBmQGIYXixaVFY8UlhSRE5ETmBSbFZ4VjxSPE5ETkBOaE5wUnhSeFJYUlRSVFJ4UoxSdFJ0UlhSUE5sTmRKiE5oTmxObFJgUlxOVE5YTjBGLEZIRlRGfEqIUlhSWFYwVixSPEo8RlhGREZMRkRGOEJgPlg+XD5APjg+aD5gQnRCZEJQQlxCTEJwQoBCeEZsRkhGUEZYRlxGbEJQQkhCPEI4QlRCUEJUQjRCIEI8QjhCXEJgQlRGTEosTkBKXE5kTmhOTFJQUlxWbFqEWnxehF5oYkxiZF5gWohafFpoWmRWZFaMWpRalGJsXkheWGJIXmRehF5gYkxiKGIoXkheOFpUWjxaIFosVihSVE5YTkxSSFIwUlBSZFZ8WnhaVFpUVlhSeFKEUnBOcE5ETjhKREZAPmw6XDpUOlQ6UDqAPoA+lEZ8TixKTEo0SkRKTEpASlBORFJcVmhaUFpgWkBaRFo8WjhaXFpQWlhaQFpEXlReXFp8XnBeUF5oXmheiGKAXohelGJsYoxmhGakarRudG5calBmUGZ8ZnRmdGpgakxuXG5QamRmYGJcYmRiYGZ8bnRuYG5cbihqPGpEalBqdGo8YlBiSGI8XmheZF6EXnxiYGJcYlBecFqAWnxWeFZwVohadFqAWoBacFZ4WlxWaFqIWnhejF5cXlBiXGJMYlxeRFo4UjhSIE5QTmhOiFKIWkxaUGZAZlBmZGZsakxqHGoIYixiIF5MWkhaQFpUWmBieGZkZmhmZGZoZoBqfG5wbmxmbGZ8ZkxiYGKIZoRmsG6YcoR2iHpcenx6fHZ0doB6XHpoenB+dH50fkx+TH5Qemh+ZH5QelB2MHI4ckxyTG5wblhqTGpEaiRiXGJMWmhWbFZYVnReTFpgVnBSYE5oTlBOXFJoUnBSgFJgVlxWXFZkWoBaeFp0WlBaOFpUVlRWdFZ0VlRaUF4sXiBaLFY4UlBOLEpMSmxOcFKYVnhabF40WjBWTFJISmhKbEpYSkxKNEJoQmw+UDpkOkw+YD5sPnRCgEJcQlRCREJIQnBGYEpoSkRKLEpESkhKWEZQRjRGNEYoRlBGVEZIRkRGJEI4QkRCVEJ0RmBGZEpUTkhOZE5oUnhScFJkVmhacFqYXpxikGZ4ZlRqVGZgZnRmfGZYYmRiWGJkYnxmZGZkZkhmRGZYajhmYGZQaiRmJGIkYjheRF5EXkxeKF4sWixWUFJoUmBWWFZEVmBWhFqUXrBigGZQYmReZF58XmRWVFI8ThxKPEY8PmA+aD5IPkw+QD5cQnxGaEpoSjxKKEosSjBGZEpcTlhOWFJYWmheXF5wXlheOF44XjheaF5wYlxebGJQYlxihGKEYoxigGKUanxqfG6ManxqiGqIbmRyjHZ8dqR6fHpMckxyPG5cbmxuaHJkclh2ZHpQdnxygG6McoB2ZHpMflB6XHpgdkBySHJcbmhyaG5camBqWGZMZmBmbGKQYqRqbGpwalhmaGaIZmxiiGJgYlRiaGJsYphmZGZQYlBmOGJoYoBqcGpUajxqUGpEalRmbGY4XkxaTFZUVoBamGKUZlRmXG44bixyVG5wckhuNGoYZjRiPGJMXmxaXF58XoRmfGqQaoBqoG6cdoB6bHZgcpRyjHJcblBqUGp8bohuqHawfnh+iIZohmiGeIZ4hnyKUIpEilyOVI5kilCKVI48iliKbIpchlSCaH5gfmSCSH5UdnxyZHJsckhuYGp4ZmhihF5sXnBebGI8WmxWZFJkUlRSRFJYUmRSdFZkVlhaaF5IYlxiWGJQYmRiOGIwYkxiQF6AYlxmNGIsXjBeTFpYWnhaUFZMVmhWiF6oYoxicGJkXkhaUFZkUmxOhE5YTkxKREZQQmg+YD5gPkw+PD5YQlxCdEJkRjxGMEIsQlxGbEpkTlhSME48TkhOTE5MSjRKNEosSkBKaEpUSlxGUEY8RlRGWEaARnxKcEpwTlhObFJ0UoBSjFZwWnBafGKIZpxqhG5wbkxqSGpcbmhugHJUckBuTGpEamxqcGpwblRuKG5MbkhuOGpUakBqMGYgYjRiWF5gYnRiWGYwXkhaXFaMVoxacFpoWmhalF6sZrxqoG5gblBuNGpIZjBaHFI4SihKLEY8QkhCUD5QPjg+OEJMRlxGcE5gTlhOKEpESlBKdE6IUmxWfFpoXmBeeGJwZnxmQGI8XmhiZGKUZnBigGaEanRuiG6MboxunG6Udox2dHp4doh2hHaIflR+cIKEhnyGgIZMgkR+OHpAdmh2aHp4eoR+gIpkinSGhIKUhniGZIpAhmyCgIZQgmh+UHp0fmB6THZ0cmBueG5cbnBulHJ8bqxunHJ8cnRucHKIcmBuXG5sbjxqbG5sbnBydHI8blBqSG5AbnxyeHZYclx2QHZgdlRyeHZIbmRmdGZwZoRqlGqUbnhqQG5IckhydHpodlBuZG5EZkBmXGZQYoRekGKcanhuSG6EcqB2tH6khnSGVH5kfnR6lH5cdmByVHZcdoh6gH6winyOYJJUkmyWfJZ4lmiaPJY4kmSSfJpwlpCWcJpUmlyaZJaAloCSjI6IiniKiIpQgnx+fH6Afnh+QHZ0cnBuiGqMbkhqOGYsXlhaaFZUVkxWMFZAUlhSYFZ8WmReXGJoakBqVGZoZnxqVG4kalRqZGqYbnxuKGZIYkRefGKgZoRmdGJkYoBmlGqYaqxufG5UajhiPF5UVmhWfFJgUiRONEowRkhCSD5APkQ+MD5IQmBGXEZoRjBGLEYwRkhGeEp0UnhWQFYgVjhSQFJcTlhOREpcSlhOdE5kSmxKdEpUSmBKYEp4SpBOeE54UlxSYFJ8UnxWjFp4WnBibGZsaoxugHJcclhyMHJccmx2fHqEfkB6WHp0dnB2iHZgdnByVHJcdlhyQG5kalxqQGZAYkRicGKAYpRmjGpAZlxiUF6UXqhegF6EXmhikGasbqx6dHY8cjRyGG4cZhxWLE4wSixKHEo0SiRCZEJoQjxCUEJMRmBKfE5wVlBSQE5kUmRShFKwWqReiGZkZmBimGaQanhmZGZMYnBmcGaoapBqmG6ccmx2hHpoeoh6tIKYhoCKdIpshnSGYIKMimCOTJJgllyaXJo0kiCOJIYsgmiClIK0hryKtJagnlyabJZ8lniaYJZAjlyOcI58ioiGfIZwikiCTHqMdph2iHp8elh+bH6AfoSCiIJ0gliCSII8fmB6VHaAenh+WH5UflB6eHpcfix6PHZAdoR6fHpweniCVIJ8gmSCfH6Qfmh6ZHZ4dph6lHaQdpB2bHJ8doB6dH6IfmB2aHZAbkhqZGpsZpBmxG6AbnhudHKIdriCrIa8jnySYI58jmiOdIpQiiCCUIJEgniGjIqklqiehJ6UooimgKaEqlCmUKJgonCmfKaEqnSmcKZ8qmSqZKacppiikKKAnmyeWJpMkoSOpIqsioiOMIZIflx+XH5YeihyPGo8YkReYF5QXkRaMFooVlBaXFp4XnRiZG5EalxueG6QcoR2bHY4cmxyfHZ8emB2SG5ganBqkG6ocoxymHJ4cmx2hHZ0dph6aHZEblBuKGZMYlheTFpgVjhSKE4oRjhCWEJAPkg+OEIwQmRGXEpkSkRKNEpESkRKhE6QUoxaVF4gWjxWSFJYUnBSXFJsUmhWXFJwUnROkFJgUlBOXE5kTohSgFJwVmBWTFZsWmxafF6EYlhmbGpgbnx2jHpofmR+PHpYfnh+gIaQhoSOZIqIhqCCtIKogpiCeH5oglR6THZ0cnBuTGpwalBqZGaUZqBqrG50dkBuZGp4bnxufGqMapxqoHKwepyCSHo8egBuNHHwZgxaNFI8TjxKQEpQSlxGfE6ASmRKWEpcSmBOmFKUVoRafF5kWoBanF7AZrxufGqAbmRqoG6MbnxqeGpganBuaG6YdpR2gHp8enyCcIaIhrSKwJKwmmieUKIwmmCWeJZglniacJ54onimaKJsnkyaRJZQkpCSuJbMmtCeyKK8snC2LK5gqnSmUKJQmkyacJaUmniaZJZgkkiKXIpYinyGdIaAinyKiI6IiqiSlJpIliySUJIshqCGrIK8hqiKhI50jnSKaIKYgmyCWH5UfoyGiIKEgqCGmJJkjnSScJKMkmyOTI5AilSKeIZwhmiCYH5kfnB+gIJ8gnSCUHpsdlhyYHKEcph6pHpwdnx2lH6khsCOyJa0npymVKZMpkCecJpsknyOZI5gjnCSpJq8pryuqK68toy+SLpwtmSyaLJYsli2aLZgumCyeK6Mtmi2eLqAunS2kLZ8soCuZKZ8opieyKJ8pjyeCJIQilSGaIpQhjyCFHogchhqSGZMYkhiTF44XlhedGJwYohmgG6Admh2cHqcgmR+iH5ohhx+XH5cfnR+aHp0dpR2gHqMfoR+dH58glSCWIJYgmCCeH5EekB2HG48bjhqLGY4XjxaFFYMThxKWEJYQlBCTEI4RnBKaE5kTmBKUE5cTmhShFakWnRadF48WkBWYFZgUoBSfFZwWmRaVFaAWmxWeFpcVjRSTFJUVmhWeFpkWlReMF4wYkBiXGZsakxqYHZYdnR+mIKIimyKYIpUioCOoJKwlryakKJYomiefJaYkrSSoJJwimSGZIJceoxynHZ4coR2UG6cbqxypHaUfkh+XH5kdrR6vHqceryClIaUjliKQIJMehhuPHIQahhaVFZYVnBWYFpAWlBWXFZwWkBaMFZETnRSrFqUXpRixGpwbnRujHKUcrB2gHaMdnB+WIJUdnB2dHKEcnB2dHqAgoyCnIKwhrSOlJaknpSmfKaQrlS2ILI8siSuQKZgopymrK6Esoy2VLJ8rkymYKKMoqiiyK6gtoy2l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PHo6cDd5NoA1dDZvNXcxrzKuNbc7rkKIRKJFo0mDSI5IlEuDSpFLhkiWSnlHekOSQqdFqUmPR4FFhUGOPJ46mzmWOKI5rz2aPKc7mTqfOrU9tkSdSpFMq1ClT6dPqU7DUctWvl2eY3ljcF93WYZWj1OgU6RXdlCZUJZQilBxSn1FikSMRphLfUigR6JFrka4TYRRiFGYUalVpFenWoVYmVaXUqhQulOsVJtToVeCVHpOiEmSSYNJgkp6SodKdUV+P488iTyhP6tFmEieS3pId0N/P4g7nz6MPoI8hDyLPII6gzp/N505rT6mKoIplyiyK7ouwjeaQXNHcUmITJlOpVSRXXBefVqGVpVVkVKgUZ5RrFSfVqhZmlaoVbhZllifWZ1brmCQXn9WuVesWX1aelmDWo1fcV1xXYRciViUUqVOr0uzTMJTn1KWUnFJmUamR71LwlKpVL1ZrlmiWZlZhFqKWpdasVy6Y45pdmp3bXBqb2BvWH9ShkyJRaNBrUOlRaRLeU5ySXFEcT6QQIpFhUp4TnxRcUuERJ9ApkCbQ5FFb0dvRnBAfT2HOZg6gTacNZgzozO6OIMzpTaPNpY3kDeANY40iTKaMq81pDiTNnsxgiuNJ4kjjCCQHZIcnR2VHpIcnR2kH5welB+gIZ8kmyWoKJsomSemKK0srS+pMaAxmTCYL5kvky2fLKouoi2pLaswsDOqNqk3tzurPqVAoEGnQ7tIrE6dVXxWe1WQVotVnViZXYlgfmSBZnBmcGFwXXteb2BvX3BbcFh9V3dTklKbUaRRnlKcUaJSmVSZWnVbdVeWVp9XglOCTZ5RjlJwSZVFlUGQP6BBnUSPRY1CnUKLQX9Db0JvQm9Abz5vQG88ejx6QH5GeU1vT3BQcFBwToFLo06YT4FMlE9xSnJEhUKRQ7BHp0uCR5FFkUObQoE+mD2bPpY9q0CgPqw+nTy1QKhFl0uLT45RpFO0VplXmVS8V71flWlva3BpcGJ9XYJZiFeLVp1YhFSfV3NScEmdRpBDjUKfRadKpE6QUXRNmVGIWG9TpVS3WZJdkGF9Zm9hb1yIXHdYmlmbWZdadlSRU3lOcEl3RIZDk0WbS4tOcUaEQJI8jzyOP5RDj0WjSJRHgkKSP4c+hzyTOp07kjx3O3w2kTSlNqE3szyaKqktojCbL8A1tkCARnRKiUutT6ZTq1qLXpVci1qLWYdVnVWbVZdVl1eMVMFZtVyaWrVdilqSWpVbsWCsZ3Bhj2CVZG9jcGB0X5tjhGOIY4VfoVqyV6xTrVGqUrlaglaNU4dNoUq3S85QxFmfXKNjgWZwZW9lb2RvYYJfsWKsZqhtiHJydHdxcGV2X3lZfFKIS5hIlUemR79PiFV1WXJScUtwS3FMiVGEVXRVgFCETINJiEiCTHBPcFBwS3BEhT+KO5A6jzeXNac2pja5OoU2lzeWOH40ljOVNXw0fzKWNKA2rDmjO3Q2cjF6K4gmhyOOIJIfnyCfI4YikyGbIpUfmx+oIqsmpCewKqcqpSq2LLgxqjSjNZ81mTWMNJAykjGeMLEzoDG0MbQzsTieOaA6qzyzP7RDnkWgSKxMrVWEXHBgcF9xW4tdg16KYJBijWOZZpJqf2pxaXBqb2hvZm9jcF9wWJpWo1ebVqVUqVSqVadWi1OcVK1XllabVKhWlFSST6JRqVZxT3NKe0KdQbVEr0ieTHxMfExwTm9Qb05vS29Ob01vTnBKcFBwUXBQcFVwU4ZTdlJxUX5PjFGLT4tMiUiPRYRBlECtRK5Hq0eqS35Hj0lxQ4s/mT+qQpRDkUSOQppBo0SQRK9GtlCHU5RXk11/XJBehmGBY3lrb3NvdnBtcGdyYnNbjFelVrdYr1qWWHtSfkqfRpVCnUKlQ79Kp020UaNRpld9Ym9fb16HZG9mcWxvcW9sb2lvaW9ib2CFYHBagFWFUnRLhUSaQoM/qUG5R6lOiE5wRXU/ijyEO5Y9nEGZRo5Ke0iCRXg9pTyyPZg5rDedNZk2gzSYNY83jzp/M4AzjjaHOZk/i0WBT3BNmlGiV5JchF+MXoBalFqQWopXmVejV6FYmVa5Wqhdql+uYK5dtF2WWaNawWGoaoNpfGxxdXBucG1waIBloGS3Z5ZofmWSZINekF9vXX1fflimVKZQt1C7U75ZrWCXaHBtcHJwcnBzb29va29njGeqa6dusHGrdpN2cG1wZHJeflaTUZFOjEnCS8lVjlejW55ecVRwU29VhViRXW9cb15vWm9Vb1VvVnBacFVwSnZEjUCIPI89hjqOOZY6lTqZOo05ezhxNXMxiTGJL5QwlDOWNZc4oTySPoQ9cDRxLn8qhCaQJJ4iqiShJZUlkySZI5skmiOlJa0oqCykLakvoTCnM543mzmbOI82mjWZNZw1njaZNqc3pjifN6g6ljmcOqQ8rT62Q6RDt0isTahVjFxyX4Vih2GNYYdjfGCQXZdenWGRY49kr2mncHZ4cHRvb29ucGhwXpBaoFqxXJRchFmiWo5VmVKjVaNYjlp2WItXiVhxU4JSo1hxUINOckmHR6ZLnVGAVXBSfVVxVolZdVdxVnBWcVV1UIZPhVGRTrFSl1d1U3BPcEtwTXBNcVF4T5BLjUaaQ41An0C1Q7NKikeaSX9GiUhxQ4U/mUCeQ4tBnESZRn5DlUaSSJxOfU6KT6ZWkVqgYYljjGlxcHB1b4JwenBxcGpwZH9cpFyhW7JazV+WYXBXb012RZtDoEOrRbdLpE22Uq9cdWRwanBqcGxvdG95cH1vfm95b3RvcW9ycGpwZ3BgcFhwU3BKjEScQ5pDmEO7SatOmE9xSXBEcDuWOZA5oDumP6ZEoUp8SnFDhkV5RHFAeTx8Now2dTJ+M3gxkjOYNow1nzTKO69Fh01wUIlPsVOxWKpZsVqoW5lZnVyAXHtaiFmiXJddmF+PY39ljGWaaI1komGfXKxcyWK4a4xui3CJdINumm+Kbn9sm2m+b4tsknF0cXNxcm9vaG9jhV+SXX9XpFe5XaNmhGmGb293cXaKeIp9cHtwdnB0cHNweHF3iHqGe5R5fHhwcG9pb19xWXtVfFKfVZ5anV2pYaVkb2ZvX29ecGCEZm9rcG1wa3Blb2NwXnBbilZvS29BkUF9PoM8iDx6Onw3pDt+N403czN+L5Asoi+NK6ktrjSSNZc3rjyWPZY9fzpwMIorkiicKJ4npCepKJkpiSePJpclrCepKacqsC6kL7YxtjWqOJ88jDuKOYk2mTaiN5c5mjuRPJw+lj6QQIY8qjuwPbo/vkO2R6lIuEu1UpVXjlazWrVil2eFZ4BkimKHXKRcpF+VXrJivme+cJd3h39wfXB1cG9vb29ob2R+Z3FocGGEYHBWjFV/VXpXcVWCVIVWcVKAUJVQqFlxUnBNdkihSrJQl1hwXHFTn1G4U75YkFWZVZlXeVSAUJZOtlOTVXlTeVRwSoNIcEKFQnBGc0twT3FPc0p5RnhFcURxRXNIcEhwSXBDeURxQXQ/gUCQQJtAoEWNR3FEcUKWSnBIdEefSMVRnmJvaHJqfWuWb5Z1jX9xe3d3cG9wY59grV+8YaZmkGd7ZXBab06OSZZGn0aoSKdKs03GVLdfhWaAa4BulHR7fHB8gINwh3GCcIFwfHByfnBwanlncFtwUnBMh0mCSn1ImEe8TK1Nn0yOR49GcDyQOJM3ljeuOcJCmEhwQ3BBcD5wPXM9ij5xOnAycC1+KaMpsi2fOJE2uDq5QLJGplJxU5lRx1ewXZ1bqFudX3FcfVmJWZJblF+HXqVjfmR6YZhknWqRcHFteGqDZYhiwWmhbKtwpHGfdZN1hXGlco9uuHCtcqJ0eniDd499cn1vd29wb29vam9mb2ZxbXJxd3dyfm98dnemeqB8mIBxeIJzjHGccbh2nHipf4+DcYBwfG93b2xvZG9gb15vYm9qb2pza35ub3Nvbm9rb2xxcnBvc2xxa3FscWh1Yo9hcFhvSm9AjTyZPXs7fTl1No81szx6NooyljKEMYYyfzGLMJkwmDC3Nps4pjqpO6g+lj5wNoYvmy6ULKguly+CLIcpgyaUJ48moyioLZcuoDCdMqI2pzmkPKM/fTuHN5o4kjicOJ06mTyhP5hBm0OQRYJDnUGsQ69HokqmS7ZPrlOeVJ1TplTGV81fuGmCa4dmlmOcYaJdul6wX7NiwGe+cZt2oX91f4p/cHhwdG9ucGWhZK1ooW5wZG9XcFCQTpBPg1NwT4xRcE6DT41RmlN7TopJmEi9TL5SsFt/XJlcgFibWKJYnleeWX5TjU+OTo5QcVJwUnBOcExwR3JEcDyHO34/d0GMRJRLcEZwQ3A8cD5wPHA3bzdvPG8+dT51PH04pDyoRHtBj0RxQXA/dT6PQXk+tUO5SLpTe2BwZnlin2O5aK12b350enFzjGulZrFmqmW1aoFtfmx3Z3FdcFONTaBLpkqsS6dOoFKhVLtasGKdbXBwgHKVdLB4uH2vhY+IcYJ6gHB5cG9wZ3BhcFiNVIFLrEewRb1Gz06mUp1QmlB6So1JcDyLOI82kzWxO50/gzx/OnA0iTGaMbg4m0FxMnAseil/JponuSydOa87uT3IQN1MqVWMWJ1apmJ3ZIBjgmFwV6JXllifV5xapV2eYoBelVybYIdhoWHLbIt3cHZxcnBuhG2jbLluxHDDcdt5kHWpdph0vnele3+Eb4F7f5iHcolvfm9+b3ZvdW9yb3hwfHJ6gXyPg3eDcn6Qeb17uH2tfJB3lXOqcb11p3W1ebN/pYZxhnCIb3xvdm9xb25vb290b3RwdW98cH9xeXJ2cG+Ncn5scGKfYKditGWWY5BjcFdvS29AkDuVO4E3gjWHNZE7dz9xOHUymzN9L5IvnTCeMpswqzOqN6g6ozugO60+qUF2O3s2gjSIMZ0xmS6YLYMpgSaOJZkmmievK6owmjGRMbM2qzqpP50/hz2GO406mTqSOKo7qkCYQJtBrkStR6VKi0ijS5pNo1ClVZdXl1ibVqdVsVe6XbNisGqQcXJqmmWzaYJhwWHFYcNjv2fDb6Z5g3yRgJmCg4VwfW9zb2qkZb5ownFwY29Wb0+GSZJHm0iVTXFJlEWsSbJRiVKPUIdMlky7TtBUwWB9Y4hpcGJwWqFZuVyHXHFVcEyLSJdGoUh+S3BHcENvP3A8cDd8Mpc3hT53Q3BEcEBvPG80hzOCL4UroCyjMo03jTafOnw3qDueP3Q+gD5wN5A2mzayOa87ykOxS5tThF5xYIxgj13KZqxyb3pwgXF4f2+rbKRrrHJ1eG90cHB8bnBjb1ecU5pQqk6vUZZQo1SiVMhavmC4b3BsvG7RdL12zXzBhoqFc32NfHF3cG1xZZBeo1qcWX5TkEy0Sr9OsVKvWX9YcE6ER6dLcD99OZA3iTelO485mDaMM4cxhy+QL7g1rT5wLX0niSWKJa0psjCYPcVBsUanS6dXcluMYX9ijGWJZ41li2R3WLtWvlq/WLNcqVy/XaldmFjTXbld0mHZbZZ8cHyBenBxqXKmbthzwHe4erx9nX95fYN7tYCJh2+Lb4l7hqWPeJRvjm+Ib4Rvgm+Ab4FvgZCGdIZvjG+Kb4SLfcd/wIObiW+Db3yEeZp3sHXVdtx71ISsjIWScJBwiW+Eb4Nvhm+BcH5wgHCAcXtwc49xkXSOdnFpemKcYZllnGiOZ3xlcF5vT29EcD6BO3o0kTKXM5Y1iDd5NJM2gTZxL5cvqDKbM6IytDS0NsU9lj6MO7g+vER/QH47gDaONZg1iDJ8LYYoiyd/JZMmnSexK60xjjGUMrM3qTqyQZpBiz+LPo09lT2PO60+rEGjQq9ErkexSL5NqE+cUKdWkVedW5Rcml6XXJxasVq9Xcpiv2ubcYtvlW6EcHBtjGqgaalnu2nOdJJzxHm0gJeCooaGhnB7cHV2bp5xmXRwaW9Yb0yBR5FDlEKkSHpHgEWrRc5LvlaEUZBOrFKsU8xbsmhvcnBycGdyYJBem19xV3BScExwR3FCmUGMP3A7czSBMYEzcDJyL3wvkzZvNHA5bzhvL5MunTFyK4MnlCilK68ylzSpOJU4nzqCNLE4jDSRM48zlDSoNsM6zEK4TY1SmVecXYVbnly0YLxtcnZvgHB+eHpxe297cHxwhm95cXSKcnFrb2GFWpVYlVl4VKhSslavXKViomW5cIFyonide6V9s4C6haKDiH2VeJVzlm+MZblhtV+ZW5ZZkFtwWXBZfVyCXXNWcFFwSoJIc0N1Pn06gjiWPXs4oDamM6EwpS+lMbo5ljtwLYQoiiSVJbcroTKDRrJKjVJvXHBlb2N7Z39kq2S1aJ9qhmtxanBob2aDYJRhq2aRYLpgpF/AYchf6WjFcZp/cIGNf357jHexep97s4GPga6Ib49vjG+HfpBvk2+Zb5F7kJeZcZxvo2+Tb41vi2+Nb4twiJqNjpZvmW+ab5NwkXGUcJZwnHCUb4pwhnCBe4KMg5OFo4itkYKRoJOBkXKLe4mBinCEg4OBhHuBcHtwb45vnXKkdnFsfWeAY5VjuGeiZbVll2JvUW9GbzyXO3s1mzOEM3Ywhy6eLaowjy+dMJUzizGhM5w1qzqbO6k+mz6QPbNDpUZ3QnQ7kziQOIk4djKHLoIscyWQJp4npyi5La4xlDCuNaw5qz6nQptCmUKPQoI/lT6hQKBBsUaaR6dMkEyrT6pSqleQWoddimB7ZXBmeWSGYpBjj2C1ZKdpn2q8cah3fHpwdYFzjXZwdHhxh3Gydbh02X2pgbOFk4WnhZWGcHxvc5pzuHd9bW9Zb0yJRplDm0GkQaFBqkLESLpRk1aKVZpRv1TIXLFklWx1dnF0cG5wZ3BjcFxvUm9LcEdyQno+lD2IOYA0ii2gKZwmnCWpJaglsCaNJqQqkC2HK5gsozBxJpgknSW9KcQxpTSuOK08iDaZMqQzmTKYMJowqjO6Nsk8yUalUXxWfledWY5ZkljAXsFlsXF5eniEb4Zvhm+JcY1wiHeDb3iVdnhwcWl+YpVic157Wp1YqVm/XM1moW+Hcax9coCBg4GHfYW1iaGJfIR/erF5knd3bKNon2lvYn9fgWJyY3Fgh2J3X3BUf06JSodEkUGKPY06kTmnPKU8rz2eN6k0qzWaM8U7oUBwL3InmyabJrkruCyfUqhZb19vZm9scG1wbYVtg2yUbJxovmqmbJ1qu3B0eG94b3Jvb29tb2x7cXNvhXZve2+Lb4twjXCEgIOAgZqAwop6knCdb6Fvo2+acKBvpm+gcJd+l5acjqVvrm+mb55vnG+Zb5ZwkXuTlaBwn3CagJKmlIeWhJWll7Kag5Z5l3CUb4t1i3GJoIyoj7CXcZhxkXCLeIuCjHGId4lxgnB5b3JzbJRtsHSSeHFrl2p+ZpxosGunbpVtg2ZvV29Ibz2UOJs5cTKSLJ8qpSycK60soyukK6swmDR9MpAxwTikO6k+lD+SP7VGoUpxQ3I8izt+OYg6cTOEL4UrjSepKK0tnS+WMKQxpzO1Oac/mUOXQ5hCoUKoQpFAmkGYQptCuEarSLJOnU+1U7NYnlyXYYRmd2xwbHFoj2eVZ5ZphmqCbItsnG6rcbN5jHqGeJZ5k31wfW99b3qcfZ99u4KwhrKHqIi6jXuOb4Vve317ln1xcG9fb1CGSKJFnUSbRJRCqEPCSL1PpFK3WZxhcGJ6aXJsgXF2e3FsdWaKY3FccFFwSJBCmj+OPpg+kDuROIc2cS+ELXEkliGcIKEgqyGXIqMkpiinKqkqwTBxKYYloCa9K7QxqTaeOalDcTeUNYYxpDKkNI0zrjXJOsFFh1NvVnlXjll3VqBVwlnLX8Bmum+WgG+Nb5dvl2+QcI+UkHCCnoCEe3p3cGyfbHJof2V9Yn9gh1+4YNlov2+qeXKCe4KkiYSJjI2LjZuMj4p6h3B+ln9wfW91b3ZvdG9tb2twZJ5ip2KWX4ZagVONTJdFpUGiPqs8rTu/P7BDpkaIQnA+eT11O5Q9jj5xNW8poCepK6cwoDKQY3pqb3Fvd29weXhxdXFweW6fcJ10f2+Wb4ZtpXGienl8cnxwf299b3dvdJ59b4dviG+Zb5VwknCImYeUi3OQcpVvnXCgdqZ3pI+mfqhwqYKmdqFwnZWhm6pxuXG1cLFwrXCdcJSIlZqXpJ+Kq3Cob5x3mJuVrpLRlsqdkZemlL2WlJFwjoiKoIuwkYyPgoqPh4qHgoePh4mFeIBweYJxpGrCbqVvrG+pcY5wcmiTZcZtonGccK9zdnFvYW9Kb0JvOZ01njVzLZcrrTCRL50vky6dK7kuqzGVL6wwyjioPpY9lj22Q6hJlkpxRXA8lDuBOJQ6dzWIMJUtnS2iL5kvni+kL7UyvDezP5ZDlEWOQqdDpEWZRn9CkEKTQKtDtEeqSL5Or1KzWZ1bqmGTZZJrfHB4b3FrhWuMa5hvgXNxcYVuoW64crF3kHiafZGAhIdwiHCIb4OAgqqJd4qSkIiLtI21l2+WcJFvim+GcIFvcG9fb1Z0TpNJm0enRaVHnkikSrpOuVWhVdRglWeGbIh0c3twe3BvhWx4ZnBZb098RbFBrD+qQp0/pUGAP3AwiSuZLXEnfyGSH5wepSCeIaojsyXCLpsvrjJxK4gmqCe8MY4uxjDUOKs+hDp6NYwznjSoNL44rj6dRI5LelNxVYNWiFWjWKZcqWCzZq1pw3KmgW+Xb6Vvom+eb5h3knSIn4aCim+Ab3ZycItxb3RvbW9sb2qCaL5woXxvhG+LcImYin6HlYe9j5uTgJZvjG+GfIZvh46Kb4Zvem90b254apBnpGahY5Bdk1t0VXBLnEafQ65BsUOvR5xMjU2TT29Ob0dvPoc4nzibOXAvlSyoLLwypjxva5t1cnxzfXN6cHSBdHBrfGfIcZF6cHtwcJ9srWzLc7Z/dIVwhnCHb4NvfnKKb5Vvlm+XlpiQl3CRdpVwmW+ddaRwp3Clf6WLppyucbB3sXGtcalwpIakna1wq3KvcKhvom+Wb5F8kZCXfaBvsm+6cLFvpm+ib5yhnMGgqKCOnKWcjZpvk4OLt42yk4KPcIhzgZuBnIWSh4eFfn+Je4R2jXGpd3t3cW6EbJVwcWiTZ71vm3OefHB/cHpvZG9Qb0dvOZQ1lTWHMYovoDGiMpgxozKjM5s1jjKsNaE2vzuvQJhAk0CzSYxLmkt2RHg9lD1zOJI7djeENJQzmDSNNI8zjzKcMrc1ujuqQZ9Cp0SXQ6ZFmkOiRJlEjUOTQqtFr0qkS7JRp1eSW55cuWScZbhviW2Na4VqgWieaqlvnXKidY9wt3K6daZzq3O9eal/noOpi4OTcI9wjnqTb5lvmnCXb5pvo3CecJdwkXaNcItvem9mb1p8VX5OnUurSadLnk2VS9BQzVyKW8Zoemmrb6V5eoFwgHB2b3Fva29eb1dwTJhGokOxSIhHcEF4OXAvlCukK6QomCGyIKkfvSC4IqwlqCbGLLg0kjR8LZsowCrLNJc4mTi4Obs8rTudN6o1tzirOq9BgECzSJZScU29TrdSs1a1WrdgqmmGbZZxqnqCi26jb6hwrnGkfZ56m2+Vb5Rvlm+Lb35vend9doJwf3B/b3hvc4p6eX9+j3CPhZFyipuItonJjcScb5xvmG+Ub5NvkW+Sb5RviW+Fb3tvdW9xcW+CaoFme2RvXm9Ub06ETJxJp0fHUXBVd1aRW29Ub1NvQnc6qDqNO3UzoTOWMrA3oDyTc497doJwh3B8cHNwanBipWPDboF4b4NxfG9xo2/Zc+WAnIK1kHCUb5FvkW+Xb6dwpnCcj6JxoHGccZt/oXCgmaWPqY2ngqCeop6lm6t8rXCtcKaMpnGjd56jpI2lcKBvlm+OfIuCiqGOpJWGpm+xb8RxsXCycK9wpp6mpqh7pYmmb6ZvpG+Yb5pvl3CLgYOjhXF+nYCph3eKcYNwf3B1qXiEeHBvcGqEZLJol2amZrZqwnSSe4OAf3lvZ29Rb0hvPnk2oTeONJIzpzaZN5E0sDmLOJc3pjW8O5s8r0SEP7c+y0LIS5hQeExwQ3U+fzyAOI02mDaJNZg0pDaUNpc1izOiNa84uD2tQa1CsEaVRZlFnEaMRJ9Hg0aMRqJJn0uwUZlQtFS9Wq5gpGO2aalzem9+bXloqGi0ablry3SeeJt4nXuSfXF5hHaSdq95vIGmiYuUcJWNl3Cdb6NwoXKqcKhwpHCecJSdk3yQdo14hm9xb2RvXXBccFOaTbdLyU+oU6xbil6haHVvcHR2eXKCb4hwjHCCb3hva29eoFx8VW9TcFJxTXFDdzyMNp8wqS28NH84cC1wJZ0mqCasKJYooiq2MZ44hTpxMakuvDKsOZJAfz+xQ4tHdEKLPps8nUCCRHtMb1FwVHBTj1SHU6dUwVjHZXNtb3Zvem+Ab4hvnG+qcKS1qLKpiapvrW+nb6ZwoXCVb4lvi3CHcYFzfZaCi4RwhXCKcIpyi6GSe5CQjauOq5GwmImmb65vrW+ob6RvoG+acZxxnHCWb4dvgG99b31weXB2b3ZveW9pb11vV3ZRk1aDX3BgcmGFbG9jb1lvTG8/rDu2PZE7hzLQOK84vUKIhG+IcIlwe29wd2mQYqFhrmLXacZ4cIFwhXCDb4Bvf6OGlIiykZaacKNwqnCpcaJxpXCZkpuCm4eWrJfFoKCjq65wsHGkn6GTnqGijalwnp2gcKRwn3Cam5yQpHCacZhvj2+JgYWShp2IsI6hnG+sb7twt3u1gbZxs3GzcLJvrW+xb7VwtHC0cKtvm2+Rb4aRgot5wH23fqd+p4ZxfHB2iHtwcW9mhGKQY61ns2qGYtlpxXOefHOFcYBva29Vb01vQHU3njefOoc3pjmpQHE8iDyXOq47sD6fQpZJcUadQ8NEwEqmVHBScEdvPJA6gjlwOXE2fTSJNYU1lzWaN5Q4gTWdN6k4xT+vR45ImkqMSZBIl0iIRZVFm0aVSKFJqky4ULhUn1ayXZ5hpmancHJ1fW+TaqRtpG+cbLdtxnSteLV+hn2CeJ52o3Wxdah02n6tiIGQfJGmmoWpcKxxqXGpk6x2qHCjcJabkpOOm42ik29/b21vY4pfgFuKVadRxVeNXm9ob2h3aZptn3GOfG+GcIxwlHGCb3VvbHBmfmpwWm9NhExyRp1DlEJ5PXAzlzGrN5Q5djNwLnIwfy+BLJosliy3MqU6iDTDO4Q6g0NwRHBOb1FxVHBUb1FwSm9Nb1RvV3BUfFGSVHtTi1GzUslZsWGVZp9yb31viW+PcJN4oXClfKWkqZ+ycLlwsW+lm6twn4GdcJlviXCCfXyPeb6BnYGxiIqHs4uekIeNs5C3k6iUsJmUpW+yb7hwtHC0cK5voW+YfpGzl5ydcZFvjW+Jb4KJiXGQb4tven57b29vX3Rbc1qkX6Zpcmp6c292b2dvUG9Eq0C9RXBCeT6jQ4I9vkSljHCTcYpwfm9wkWyGZZ5i0GbbcKt7f4Nxh4OFj4eDh4OUcJN/mXyfcaRwpXCfb5emnHCTqZG8lKCWmJe6oJikoauGsnGpeqJ5maeZuKBwoHCXdpZvlW+acJhwmm+Zb45whXqFdYGOgqaFt4u5lJihb7Fwtni0mrabuHe7cb1wvXC/cLNwqZutfaZwnm+Ub4ieiXGDhYCff5B9lX5xd4Bup29zaHlgmV3KZaJrlmydZeBrxX1vjXCLcHlvZm9Vb0tvRnA/dzuPObI+k0NxP3s4qD2jP6dEhUWQSnlLkEi5S6FOmFVwVnFNb0BvOJA1fjCMMIkxfzCIMoYyljWNNpQ3kjmPOqQ9sEOiR6FJr06PTYtMiEibRp9HmUaqTJRLtU+3U65TqFalWL9fsmaqcXV2d3KKbatynnSWc6ByvXW8e5l6oXyXfIV7e3p/eJR6o3+chJyKl5CLmG+lcKZ+o5qloKmaq3GjgpyZlaeQr5OSlHCGb3VvaI9fuWCWYXhdjGdvam97cHJxa51nrmjAcKR7c4FwiHB9b3CRb3lrfWpvUm9FpEOsSJRImUtwRXA4iTSkNag2oDtxPnA4fTGcMKowoS7DNa05rTuzP49FcExxUnBVdFZ/W3hdb11wX29jb11wU6BPslCRTJ9NslOdWJ1XxmKNc3BymnakhW+Qb5dvnXCgiKC6qJa0b8NwvW+qdaZwm5idcJZviXWCjX6jfLeEj3/UhrGMoY6mjMqPyZPAmLOasKNvr2++cLx2uXG1cK1vnm+Xeo6/kNObk55wmm+Tb45wi46PlpNwjG+Gb3ZxbXJmb2dwZa1roXJ6gW9+b3FvXW9QckqbUW9McESvRLlGlEyFkXCNcIVwfnJ7cHJ1bIxoyXCme3CKb4mRh4uFh4CxgsiMlpZxmI+fcZaQkKaQpZOcl5qYmZl6lYePx5TDnKalfaaoroKqfqSKm7GalJmGmXCScYmAh2+Jb4lviW+Hb4lvfZl8mn6Xf7KCxIm3lIOib7NwtXy0fbWauJu8kb+SwnG8b6uDo6ujz65woW+Vb4uZhK6BsoKdgY1+hn1xd3trw2i4an9fw2DXaa9zeXCkb697b41vjHB+b3JvY29Ub0ZxQ3A7mDyPPKE9rT6lPZg6pj2lQKhGnEmXTZBOo1ChVIZYcVhxUnBIbzx9OnAzcCuNKpYshSqYLZEtnS+pM502nTmSO6NApUOwSZxNoVCbUJZPjE2ZTJFIpUfGTqVPuVWbVpBSp1SxVstcw2eTcXFzjXKScKN1nHqEe356mX2GeJ55pX+AfXZ2knKtda17iX6Qf66Gloqfl2+ecKRwoKyjtKiurX+ogKKaom+cb5twj29/b3KYbZZno2p8anBqb3RwcXFucHBwa3VmpGiWb3J5b4JvhHB9b29+Zq5rcWhvT4BEvEPYSapPdEZwPow6hTt8OZA5mTqNObE8kDtyNqU2pDLSOqJBjUGpSXBJkUusTrVYgFieXpFmcWpxZndmcF9wU6VSp1V4TJtLsVCoV5hbomdvd3B1jHK8ea1+tIp+lXKbiKKDqHi2b8NwwHCtcalwnXCTdYxvgqSIcYhyhoSEk4K+iaqNrpWLmnaXqJ2ZoKKpb7FvwG/BdrlwsImtd6pwn3CYcJCzlLWfc6dwn3GZe5ZwkZOOyZhxjI+IfYNxfG95b3VwcYlzmXl9hG+Db3hvbW9cb1dvW3BZb1F0UoFXb15vhoaMcYVwea57dXSMbLxzlXSwgm+NcIyWiJ2Fj4CcgbaIoI+Dl3KbcZZwj4uMr47Dlp2eg5mdl5CYgZTGmNKioaiZsXK3catwp3CfcJWEknCHjn+vfKh8lX15eop5jHp6d6F4qHu4fseDxoylmm+qb6+HsHqxcLGNsLi3o7myv3G4cK2VpbSps7RxrG+fb5hwjYGJkIl1hH9+lH98e4h8cHZwbZZk02P1cZx0qHtvfm+Ib49xh29yb2lvWG9IeUGSPJc5iDmTPJw9uUGuRH1AfzukPb9Ax0a8TKpSm1pwW3RZcVRwTHFHcDtyNHAooyeLJKIpgCx3K5gsmS6lMpg0mTeZOqc9sUGyR6VMolOIVIRRkFCOTp1OlU6rUaVUpVeWV4VSqFO5V8ZerWlydHFxkm+fcZt0i3WUd5V6h315eoJ5nnubfX97cHKidaV0rHexfqKDnYqPkImWiZqPonepcamctHGycK1yr3Cpb6Jvk2+Db3ecd3FunHBwcoN5cHNwZ5JjjGNvZXBncGZwZnFob29ve29+cHF3a5RqiGRvUpRKt0u+WG9bb0dvP4U3ozajOaI9jD2eOeBCmUlvQm9CdzjJPrdBv0WuR6dIokjGTcBWolmyY4Nwb297aYdlgmF1V6RVmVhxT5ZMok3CVK5ZrW1wc4R3jXO2c+Z53oLEjK2UnaFwqHCzb7lwvXCzb6Zvm2+Niot3f7qBtIachoyFj4PLi6uOvpWhonCncKlwp56xb71vy3DLcLNvqKelnaZwnXCTipC3lLyhb6xxo3Sdhpp9laGVspmCkJmOe45viW+Cb3l2dpN4pIFvkG+Nb4Zve29rb2JvYG9bfFh4XX5ihGZwf6GKcIhwgnB3n3l7dKB4m3fJhm+QcJOEkHKNcICYf7SEqYeyjaCUipJ8j5aQmo/Hlqmdkp6ZnI+WvZqum82kqamfq7i5cbB/rXCkcJxvkW+GenuzeKN3oHaac5pzmXOddKR3tXu5gbGJi5dvpG+0cKqqp6impKe7rqW2f7ibv3q9cbZvroOptLNxpm+bgJeEm3GYcZZwhnOBjYNzgIJ+iX13eHF0gHOieJOBcItvknCRcYZvem9ob2NvUXBGlz+hPI02kjO+Oa49uUWQS3E/pjy7QLJDvEm0T6lYhVyHY3FacFNwSnBBbzlwMHAnjiOMI5EkkSaLKJMsgCyRLpwykTSUOZM+jUClRaBHqE6TVIFSkVGHTqFOrlKlVZtVoleZVo5Up1W/WcNhqmx4cXRwo26zcZ5xi3GSc5N1kHWpeYd4qnulgIh8iHWvdb53n3aqerR9woeUjY2QmpOpmpqeraaQs3C0i7CStnGvcKZvmm+Mb3+QfnN8cH9weIB1oHZwam9doFmeVpdWf1OMUqNUhFmAZW90b3GCbLVtg2pwVp9RqFaGY3BjcFdvQoE7nDbNO7A7vT6+QsFJn1FvS29IjEWYRLtGz0uYSM5H2UreT9hYtmVva294b3dvcoBvb2RvWLVXrFSoVYhRnVC1Us5armhvd299cHqhes6CvYmukK6UuZ2gqHyqobGOtIKtb6BymnCPhYqKg6mCoYaHhYyFmoPQiruVf6JwqXGpiK9wtXC7b8dvznHGb7Vvq4Smi6JwmnCSo5HOls2lcatxp3qihZqvnYChb6NvpG+fb5pvlW+Nb4JwfoCBgYtvn3CWcZNvh29+b3Rvb29qb2ZvZnFloWWihHB/fnyCeYx1pHiZfnF8p33GhqCQcY+bkn2QcISXhX+IcYKxiKSWcJGsk4ySq5iTnZGerKKco4akcKdxo5qqgq53qL2zhbVxrHSocJ1wlHCHoH7Deb14nnefdKdyo3Gyc8B3zXzNh5aZb6Vvs2+9b7Bvpa+hs6S/rJuus7dxvnC8cMBxtXCtjq9wn4ecd5lvkm+Ob41vgZF/ioF/f56EhYVxf319cnyTgICKcJVwkIOMf4BvcHBnj2ZwWm9Qb0NwO381mjWuOLc7wESXSoZJeUKzRalJo0y1ULJag2BxXHBTdVBwSXBAbzdvLXAmfCKPIJshmSCgIqIknyabKKgsmDCONY84nj6RQKFCt0evTpJTglCOUJpQqVOhVaZWpVuDV6BYolm1XrNjsG2EcJN0m3eMdX9wknGGcJVvoHOod6l6o32rg4qCfXuce6V+enaxeb99w4Sxi52KzJGykeWY16aQsHS4cbpxuHGvcKRvmXCTb4WRgoSDeIBwdaR7f3pwaG9emlqUU6ZPnE6OS6xMo1CoWYVnb21weHB6b3BvYW9db2JvZHpfcFdvSHk/pT+oPrtBp0amTKVQpGBvWG9Pm02XUI1Sm1VvU5hSnFSkWadglWtveW+Fb4Zve295b3FvaG9hf1uTV59XlVekV8NZ1GWQeW+Db4tviXSOcZCij+aYxqCwp6CpvK+qsICpcKB0mYGOsY96i3CDjoKWhJaEtYyYkYmfcKKJopehwqmcv2+/eM9w0HDDb7dws3Csb5qMk66UuZqmoI+pcKl5rXGscahxq3CvcK5wrHCqcKFvlG+Jb4Fzg3CCb4lvjW+TcJRxjXCFb4ZvfG94b3Zvb3FptG6EfY13pHeYe3F3lXLTe62Eg4l+jX6TcYyfjayNgIpwhnCCcHzDh4eZb5x3lYyRtZW1pW+qcK5wp4ykpKGfnqyfxKS9qLqrzbh5tHCsb6RxmXOSfItyf697rHi6d7p2rHW6dst70YDcjZCeb6pvuW/IcL9vsW+qf6iUqo61cKtwrW+tb7dvu3CwcKdvn2+Ub4Bvd295b31vgW96j3mhfZ+DkYOTfMyFfoaDjW+Vb5R/k3CLb3pvcnBvcGhvWW9Ob0FvOJM4mj52PYE/jUCnR49Mhk19TJVOoE+9Urtag1d1VHBNikx5SHA7bzNvKn0kjSGSH58hlx+kIZUhmyKbI6knpCiuLaoznjmaP4xCnUWuTYlOkE+RUo9SrVWhVbVamluXXJhatV65ZZhpnW6ecLJ1rn12doRxmHN9cI5us3G/d7F+mH3GgbGEioCcgJx+l3q6fLyEnYqMirCOtZHJmLmilKmNr5W1lLl0soCvcadxnoOUcIuUj3CHcIBwd3B1cHpwenBxb2ZvWG9QgUmeR55Ipku2UqNdb2VveW+GcHxvdW9ub2tvZXFgb1VvTX9EqUaiTG9Xb1lvVpFdd2pwYm9ahGByX3NkcWpvY29jb2pvbm9xb39viG+Xb5Rxk2+Fb3Vvaoplil+XWqlZsFuxXq5f0mmjcJWDb5RvlW+db5mMnoygrqiKq52ttLeEtHCpcKNwmnCTgo98iJKDln+igaOFoI13lW+ccJ2Vnbyjra5vvm/Lb9Jx0HC/b7V8tXCob5qkl7WcmKRypXOieqR3oZaetaDLp7CvlLN1snCjb5hvjW+Eb3hvcm9vrnO4fX2Ob5ZxkXaUcZJwhm9/b3pvc39yjXKUfHl7cXh9dpF7cXiZfKSCmoS1j3mNupKNk3mOcIR4fJZ4qXrBgp6Tb6NxlqyP15TXnLSvb7ZwrI2ub6aOoLef1aevp9muvbxwuXCygaqSp3OccZVviImDlIdvhW+Ae36RgZKFoouhmW+mcK1wvG/KdMlwvm+xb6l/pJqncJ9woG+jb6tvsnCpcJ9vmXWIb3N8aqRpimt1b3N1i3LBddSAlYd8iY+Lk456mm+gcJ5wl2+Eb3ZvbnBmg15vS29CmT2bO4c5rzyOO4I20DrRRpFRclVxVHdUkFWvWLBbcVCOTIpHoEeEQ3A4bzFwKnAkhSGPIJ8hkSCdIJQgkSCcIpsjpSWqKLUwmTaOPIg/oUShSpVMkEyfUJhVj1ejW59csl+jYZtgrmWaa4tsq26xcbJ4gnp5d39ymXGicpVwtXHOeLmCjoShhaSEsoiDhZKFgX+4grGHoo6QjrCRvZXGna+kqauet2/GcMBwtG+qdKV2n4adcJN6lnCAb3aGcI1ppWp/dHBufmtwYW9Xb0eURJVEpEe3TalXdWBvc2+Kb41vhW+Cb3pvcG9kb1OKTKBKpk2mWG9ib2BvXYtldnBwaXBihGlzZnZqcHVvc294b4NvgW+Ab4hvkW+ecKBwoG+Yb4dufG90b2lvY4dgmGC4Z5Fj322xc7eHb5Fvm2+mb6pvpn+qibZvtW+1lLtyt3CvcKRvlrGQtZJ6jXiKcICsgpKBq4LMiraSp5mnnNGj0LN2wm/OcNVxyG++b7VvrXChnp21nLKhlZ6fm6mcjJudnZ+evZ/YqK+yfbBxpXigc5lxhnF4cGyiaKFoxXGeeYWJcIxwjH2QcJRxknGNcIpwgm96c3t2c5B3h3SFc4dxlHOdd52BcISFlXCTqZd5k3CLdoSLfKl2xHy5gLyWb6VwonCanZ2qn8yoq7Rwu3C7cLZvqoKpo6uxr6+9b8Jwu4m1l7CLr2+lb6BvoG+Yb5hvmm+abpZul2+cb6JvqIK0b71vyG/QccpwwG+1b6V9pHCbcJSLlHucb59vrHCld6Fwlm+Ib25/Za5gsl6/Y8B2cHWvdd2Asoayib6Tg5tvoJCmcaNwmG+Fb3NvaZNmcllxS4pCpTu3OMA8qTyyP406zD/NS4hRf1GeU6FWo1bFX4ZZcFCYTYtIm0eEQW80byt/JYwgjx+TIJYgliGKIJAfkCCaIpMjoySnJ7MsrDC5N6o+n0SXS4dNhkybTa5QuVanXJ9hk2OZaIVpgGuRa7NuqnGec4VyjnCqd3Jxm3KrdZV3mHuYfq2Ie410iZ+NiYyIh6KHnIafh6yNoJGelaCYr5y6p4OskrGMu3DCcb1vtW+nb6JwnYCXqJaSlHCDcHdwa6FjwGCyaHBnmWtxZG9Ub0eRQppBq0WmSLRQjV9vbG+Ab5Rvn3CPb3xvbm9lb1WeUKlOt1G9X29vb25vam9seG+RdHFycWu1dW94cINvh2+Nb5Nvkm+Rb5RwnHCec6ZxpnKlcKBvkG+Lb31ucm9wb2qecIhq43LLfKmJh5J6oG+tcK9ws3G0fcFvx2/Gb8BvsniteaOeo3Cfb5pvjIWHmImEhKqDsITPiN2Uq5+TosGtnLWaxG/KcM1wv2+2b6impoyhrKWSrXGkd6FxnXCTrpHdmrCkiamLr4q1eLRwsW+fb5Nvf290b2mXZZNlwG+JhG+KcYVwgnOHb4mJipWIsIe3i36JcIF0cZV4cXN8c3BuiXRwc416e4B2jW+ccJxxknKLko5wgZWCf4Cvhaeab6xwqXGocKh2qKeqv7aKuou3obxxtnCycrGjtqDFb8twwn7Ab71vvm+wb65vrm+ub6lvqG+wb65vrm+vb7ZvuG/Gb89w1HHPcMZvvm+0b6VvmXCTb4yZjIiPb5hvoW+mcKBwkG+Eb25vY6herF21X8ltdYJvhm+Ob5F/lIqccKRwpY6pcaVvlm+Cb3V+b4ZrcWFxVHBLcEGaP6hHcUGrRnVGhEefS59NmU6dULNTwlmsX4pdcFV9UnFPcUxxRW82bypvI4YgiSCIIYghgh+IHpghgyGPIpokliWsKagrvDDBOZ4+nUOlR6pNk0ukTK1Pt1WtWqhfl2CnZY9ph2mYaZ9ujW+LcIJtkG2mcJtvo3OPdZF4mnyhf62Gl4mniaKNoZF+knGLmoujj5GTkJiGn2+kcKh9sHGxkrlwwnHBcLRvqXqhm5u1mNChe6Fxmm+Kb4Fvd29lj16rXaxgsmp0ZXBVb0iNQ5lBp0WWRbBJtlKPYW9zbo1vlHCRb39vc29pcGRwXG9aeWBvam95b39veG9trm/Ad4R6cXeKgW+KcJBwlnCXcJ1wonGbc5pxkpuUpaBwoHCrcK5wnm+Xb5Zvh2+Cb3xxeYpzynuzf86MpZadnKqtcLRwtYqzxsNv0XDRcclwv3C5b7Fvsm+rb55vjpSIrI2Kh76HvIbslIugb7FvuG+5cL57x2/ScctwwW+0b6O8oMKlqrBxo2+Yb5Zvl2+ZcJlwmoGlb7FwtH21cbBwqG+ab45ve29sjWWiYqZltHB3gW+Ag3isdcJ7t4SMhq2NlpGFknCNcIZ2bY5xcHFwa3BpcGWZbXRziH5vhW+LcY99i56NcIORg4CDlIaWkG+Wc55vp2+tcLFwr4u5b7x7uZa6drp1uXO7cbxxwm/RcNZxz3DKecxvym/Gb8Rvx2/Db8JvxW/Fb79vv2/Db8hvwnHLcMhvxG/Ab79vsIOsb59vmG+JcIN6h3KEdY9vlm+Wb5twkm+Fb3xvbIRhwF/MYt9srH5vjW+Vb5xxnXmghqSAoXCcb5lvi2+DdIJweHB0b2JvVm9PcEpwRHFFdEeER4lEpkiQSYBIn0yrUp9Xml+BZXFecFB5THlKcEdxRHA4byeCIZQfkB+dIYkghByZHaQfmiCYIaMklCWlJ7ktrDOmOpU+okSZSodMhk9xTodQmVWMV55chF6PYoBld2h2Zo9nn2yCa4lrkm2Ob4tweG6PcJ10oXuPgY2Hg4qXh7eOl4ywkLOacZCflJeafaJwrXCycauerq+2mbuVvnG2gLCIpMKgxKSOqXCidppwknKScIpwhG9yb2KEWqdfn2KicnBcb0x+RpFEk0GgQ6BFtU2XXG90b4NvhW+Db3hvb29pcGhxcHBub21vdW9+b41whG96b3mIead6p4Jwi3COfJCTlJeZmJyCl3CWb49wjo6UcZZvmG+ib61wsHCtb6FvnW+Tb4iCgJiDcIWhkHKacZ+JqnGwcrWIvHW5u8R+yXDDb8Nvv2/AcLtxuHCvcKJvlXSMtZGIjbeYcZxypnC4b7twu6LBjcGY0XDZcdVwxm+4b6x1rXGscaZvjm+FhYJ/hXKKb4qVlHChb61wr46xprVwrG+db4tvd29riWWaYrFj0W+IfnCCcXmUdKdz13yzj2+WcJ9xj3CEqoaXaXxmb2VvYm9ecGJyY4ttcHVzdqOBb4xwipSHjn+xfKZ+r4C+ioiPho6fk5aafKZvum/FcMJwuJC1h7ONspS2fbSQu2/Bb85v1nDWcdF/0HDGmcKmx3nEf8OUyITJg85wz3DScNJvvm+5b65vs2+yb6hvq2+fb5aMk2+AgniodaN9dIFviG+Lb5Jwk29/kHa2eHFtjmbLadtwwn2BkHCecKF7onegcZ9wmHCSgZJvjHCGcHpvbm9gb1RvRW87jTl/OKE8oz2yRn9JcUZ/QaJBw0bITq1acGFwZXFdb1FvRZRCiUJzP3k7byxvI58ikiCjJHUghR2ZHLIgpSGcIZ4ioSSqJr8qxDCyOok9nUONRJNEnEeKS3tMkk+bU5NVnVasXYVdm2CRYJxip2aNZotnlmqNbXFqg2qFa55xknpwgXCApIiMjYKOmpCclYGZe5lxlJ+XkKBwp2+ucLJxsK+9b8ZwxXC4hbOKrZqucLFwqXCjcJVviKaJcYFyeKV7cG5vXoBZtl6ubnFgb02mSpVIk0GzQb9E1UrFWW9ub31vf3B5b21vYG9db15vZG94b39wgHCDb49vnHGNb4VwhHGCdoZ3jHCRcJJwlHCWgZ1wkW+DooSrjXGFeYd8iJ6Tb6dvqIS5caxwo2+eb5B+jHuVb5lwonKpcK1vqbCus7Owup7Ai8Zxu2+wb6tvp2+sb69vtXCucKlwnnCWfJDBkMyXuJ+iqoivmbWctsO60ceB03HHb8JvuHm3b7Bvqm+fb5VvhnN9pHuWe6aCgYOlh7WQk6FwsW+4cMZxtG+kb45veW9uiWaqYrBmsHFygnCEcH5wdo52s3uokG+XepRwiYCHiIiSWW9RclRvWG9TcFC+VrRjc29wd29+b4dvknCOcIaSf6h+xYOtiJyKiIi2jLmRspx8tW/Fb8JxuZ6zq66xramxgrF4s2+zb7xvxm/Sb9Rw1HDLccZwxXC+hsBwxG/Lb9Bw1nDNb8FvrG6fb55vo2+bb5FvlW+dcJRwkG99b3SNbaVvq3SBfG98jIlviXaBpH+Ugm92dXCsc7l8jIdvmW+ieKGgonCXcJZvj2+KcIJzgm9+b3dvaG9ab09vPJU0tDKiMr06mjq0PqxArUORRIZBw0bDUJFcb2dxY3BYb09vRnY/lj6NPoI7cDFwJ6cmnSSaI44hhx+WH6YhryWEIpAhniWfKKgrsjCtNaE9fT6YQJI/oj+qQqZGoEqgTpFPqFKoVpxXpVqgXZJfmGGcYZ5ip2l4Z31jlWKnY71rpHKOdbB6sICviJOOiI6Wj5SQp5aAk4uTgpaPmaqilaXBtHq9cMhwyHG+gb1wvnC7cKpvno6ajpxviXKBkn6HepF8cGtvXa1XxVzBbXBqb2BvWW9MpUioRc1G8UzuXINsb3tweXFye2lwWYxTl1OAVm9eb2hvcG9yb4NvkG+Nb39veIl6iYFxh3CHcISGh3aQcJFvh3N8uYGwg3B203brfNeRb6Nvpm+ucK9xrHGncKFwnXGkb6twrny1ccNvunC1oLmmupm9dr1wtW+neaCWm5mclqdvpJumb5l/mIaccZx5oW+ihaiBsXGyp7ekurrDictxzHDBb7Z7tG+sb6Rvl2+OcIpvgm96k3iJdql4wn26hK2ItZN4om+tb7VvrW+mb5dvhm95b2x4anFjoWxvdG92b3Vvc294cH5viG+ScItwhnmGioxvTHBGo0WZSINHpknDUqhXtGOBbHVyb4BvkW+fcJhvkm+Ik4iji3+Esoiwj56TqJqIp2+3b8NwxXHDcLZxrpOrkKmMo6ClirBvtm/Bb8tvx2/Db7lvtW+0b7Bvr3e1b71vx2+/cbtvoW6Nb4dviG+Mb4OchG+Rb5NwiG96b2yfaKBntGjDdnBzu3mhinCIkIpwjm+IcYVvgnCHb5turm+tcKVvl2+MdopvhG+Ab31ve29wb2hvaXBcb05vQHk2rTKwN584wT6oPrRDn0SPQ5lDwEjAVXdgcGdxXnNYcE9vRoBAlz+cQYA+eDR/LKUsjymKJokikR+rH7gjqiOSII0gmyGsJa4smi6pMbY3nTqQPX89iTqvPrNDp0iFSY5MlFGTVZZXoVuNW6pdsWCsYLNjmmOOYYdfj127YM5pqXCgcsR6qYCtiIyJtY2Hh7eLrpKXk3GLnIvHj9WicqyItnK5nMN1xHi+ib2VwnCvb6CnnKWZl5hvhomBlYGDfJJ6inBwZI5dw17BZ51vd3JwaG9Ygk2yS8ZPzlucaHBwcHxxfHBub2VvU5dNoUyRS5BSb15vYG9kb3Zvfm93b25vcHF2c3t2gXB7b3uBgnB/o4VzhXGAl4WHgnl4rnXqfsaQb5iKl8egoqOvrIKudq9xrnGycLNwtX6/cL+KwJvCeMBwtJK0obSVsW+lb5qhlaqVtZuWpHCac5CskaaUsJqgo3Sxb7hvvm+9c8JvxnC/pcCTwnC4b62YsHCnb5pvj2+Em4RxepR1nXSyd7Z4y33FhLOKqJGVmnGfb6Fvn4Gbf5d+km+Eb3BvbHBeqGB3YW9jb2FvZW9pb3dvgG+Bb4Rwf5WBnoOQRIJDkkGWQZ1CqUS/S7hSt1ugZ3Bvdn5vkW+ecKFwm2+Sb4+GjJqJnojAitSO1pmfp2+xb7VvvHC+cbdwsXCtcJ+4np+Z15/Ip6izb8VwvJW6cLJvpZSkdKGipp+tjLlwvXa5b69ukG6Cb3uKd4l1e3tvf2+Db4lvhG9yb2iRZJRjvGXUcpBv23muhXCKjZRwl3CWcZZwknCdb6pvuHC4cKVvkG+Gd4FveG93b29vZW9jb196YnBccFFvRXM9mzerOq9BlEOVQ5xGm0WoRL9G0k2/WnNjdmJ6XnBccFBwRns/pT+4Q5VCcTtyNYAxjy2UKKAkoCSkJpsmlSSHIJEflCGgI7UntzCOMqU4jDeON5o5jz2IP4VGcEZwR3FLcU9wVXBYcFxwXophnGeSZ5dklWGEXoBbplzGY7RprXKRc7t8m4OKinGNm4yTi5GIwpCZkXCDvYTkjM6cdKVvtG/AcMKFxnDAc79/wHCxb6WepnGhcJNwiKGEoISRf6mDcoRvdG9mqF7NYOVsmW2cZ5NfiV5vZHBpcWxxcXB0dIJxcG9qb2NvU29KjUWdRKNLglFxWm9XemRvam9kfGWHZohudHRvc29usnC1eJx7m32cgnGCf4CxgpqDcoGniY+Lr5DBmLKetaK9q5qtrbKCsoe0iLKmvHDGcMlxynHLcLlxrrSwnrKHrnCjb5enk7CTt5eonIKbcJKbk5iTspbCnLKneLxvxW/Pb9JwxXC7pLySuXCveqtxpoKhb5hwkm+Fb3uYeYV1snbCfKF+rH/KiJ6OlZV9kK+SrJibmLGYqptwi2+Gb3tvbG9gb1l5U4VSlFSmWaRfmm5vdm90jHiUebmAoYiFP4g/lj6eQKFBrUO/Sb9RrFmkYZ5tb35vj2+eb6Rxo4KhcJpwjreNqY+Xjs2WrZ2coqOkvqjJsKW9cbRwq5ercKKAnZ2dsaOkpMmweruDvG+vb6tvnqSapZjFo4arb7hvvW+rbpdug295h3Ofb6BsomuibK1xfHdvd3BumWiyZb1j3Gjfcqt3rXq8g42A0o2EnHCdfKN1qXCvb7RwvnGvb51vjm9+hXlwanBlb1uPVZtTm1eTWYxaeVhwUW9McEhvSXFHcUC5QstIsEyXScFMvFaJZW9lgmJwV3lPkUyFRZVBokG4R5lHcEBwNps0ojOMLpMrjC18LnEojSSRIZUhkiGdI7AmuC2kMpw3kzeDNpA2jTWkOJw6jTyIPKE/pkOjSYNLmVGcWYZff2dwaohpcV6MWZhZuF+tZaVrm2+icMh4tX2xhZePcY6OkXaOpZNzi6CE0IX3jeWXw6dwsW+7cMJxt6+3u8B3vHu4cLZwpm+ddZWMjaSIqImPg7J/zYdxgW93cW5vaMlsvXGxc3V2b3FvdXJzgnSHeHZ3mHlwcW9qb11vUG9JcECaPbNBtEmKUnBOllJvV29eb2JvXXRjb2dva29skW6ZeHB4m3emfIF6tICngqSEn4LOibqQpZeVoHCrcLBwsYyuqLC+uXW3drOAuHC+b8hvxnDCdr1ws521irOIsHCncJ2cmLadiZmOl5uahpSxk7SVrpfGnbKpb79vzHDXcMpvv2/AcLRvtm+nb55xnm+Vb5KBj3CBb3qHda16ooJ/h3CDooS5iqGMqo+KjMWRv5TIoXqhfp1vjG+Ab3VvZW9YfU28S6VNqk+1UrpZom1va4Vxe3C1eJqCcIiLQJs/uD+6QLtDuETMSdJSuWCGYsBrtXlvjG+Xb6BwpHmflpiylpeWfJCskNmXvpy/rnCsmKzGrtm8e7lwqYiioqRzo3ud1aPFq5+8cbdvq2+gb5uPn3CXmZx0l8OjdqKap2+VboZueW9zim+TbJZooWegZ7Rnw224dY1ym26pcX5rwnG5eop7sIGhhJV/5obKmW+mb6l1qaC0cLhwqW+jb5NviW98b3VwY3VZplSnTrBNsVOnWIRXnFelXHFWcVKDTYNFrULXSb5Qmk+0ULhab2lvbHBucGRvVW9PdkmESIRFlEO3SZ9KeUGDOac7lziNNn8vnCukLJYpnieQJJ8jnyOgJasosi2pMbI1njaPNoIznzKiM6w0qTWiN6Y6qj2uP7FDuUm9UapZj2F+ZoRocmNwWZRbml2uYMZrlG6ld4l8i3u/g6KGroyei7yTlJWGj6eMwI7bm5Oa36ejsoq5h76Puqa9hr93uYqxqbNwqHCheJx7loSRgI6Ujn+Hv4athXeEb4RveG97b3x4fXyJb4Zvf3N5iHmJeod3e21vaG9fb1FvRp1EikCAO6A+pkKhQqlMcUxwTG9Mb0hvQqFBckZxUHBlb2lzc3F3dXaTeZJ3yIKOgaCBxYXBkIaccKBxonCih6aMrIaydbGitnOxe6ufqpysobGgvHC8nLqYuIe0qraTtXCucKKlnraeqZ6EmbuXyZ2PmLGZu5vEoqewb8Jwv2+6b7dvtW+wg6ilqnChb5Zzi5yJi5Bwi3SBb3acdMF5uIdwknGJgo5zjZeOmI+PjcmYhJyGrnCscKhvl2+Cb3RvY3ZVrU7HUJ9NylC7UdhdlV27aXtoqWbsdJZ+b41vRJ9EwUapR6FHuEjbT8lanmZ2bYlzoIFyiYmOj5Z7moCkcKKGpXCib5t2nYaiiaK1qaK1cbSlu4/CcbODqJ6d2qWKoMKkvq+DtXS0cKdvnW+Rv5OsnXGXfZKmk8KfgKNwmm+Db3Z8cI5snWqUbX5npWarapxoyW+yc550rXxwfHF8b3qWhW+CmoWogdaLoovRlpGpb7JzspG7cKlvm2+Tb4VvgW92b2pvXH9YhVWCTqxPsVO3V59WqFmmWKtSylaPT5xKq02tU5ZccFqJWapkb212bHBob1ZvToBKgkeKSI5KiUidSq5Nf0hwRHBBjj6OOoc1jTGYL6AwhyyPKKUnrSemKKEpsy6vMqIzqDaTNos2kzWiM7c1uDarN6M5nzqkPbBAvUW/TbFXiF5/Yo1mcV2IWYVaj1q+Xsdqk3N9dpuAdIORg7SFxou3j72TvZehl5OXkJ5/pXGnkLRvum/Db8hwwnC5krl8vXG4erGptHCodaN5onCeb5SFlHmUgJJylG+Yb5NviG+Kb4dvhXOKoY9xhX+FcH+Ff3B3cGtvYHpYik+oSZ9GikOAPJM8oD6aO7w9r0GFP4k+gTx6OLA3qDfPP71Pcl5ycXB2cXG0d6F5s4CXgLSA34yilIqWn5ahkdCZsJvQosOtj7OGsourpaaspLSlyqrJtYbEccCHup66oL2AwHC0b6ejpbepfKxvo4ehmZ+qoYKhmaOmq4G5cLZwsG+sdqmIqK20capwp2+Yb458h5SDlYaBiHWBc3eweKx/iYCFhHCBqoWsjJGPoZGjk7aXu5yysHCwfqtwmW+Db25xYqpcpFefU7FUtFeUU9Zdp2OYZ39h2Gquem+Cb41vUm9OpE95UIFPpk7UU81kb29vem+Db4lyibaKuY+lj8aXp6dwr3CncJ9znqOlk6qYrau6cLuSvae9graQsnKopKqFpcapwrV4uHGrb6GElcCQy5HHl5uUlY/AlbGddpxvhG92dm6ga5NokmeYaZxtiGqta7dvt3Slb9lz0Huff4OEeYhxj3CLfYySkHiZb5l9n3Gtb7pwuIeyb6FvknSMb31vc29mb1t8U59VcFhwVZBTqFW1XY5boFynXphfhF2KX29YcFeGW4ZhcF+RYZxtcG9xZXVcb1JvR6JHjkeTR59Mj0utTLxQhk1zR5JIh0d3RHA/bz5vPW86bzdvMIwsrSu0K7Ersi6pMaI0jjOqNaI4mTyMO5g7nDqVOJg5lTmiPK4+w0TCTppacV93YJxjcVqPV4xWqVq6X8BsjHZ1fH6AmoWbi5GNpZGinXCcl5ulm6KhcKSGqoOxcMBvxW/McM5wwG+1lbCis4u3fbeNt3mzcKh6pI+ucKBvmIyXnKBwoW+gb6Fvnm+ScZBvj3GHwI6Rj3CMd41wiXCBcHtvZXBecFOXT4pLhkGvPqc7sznGPoo4tjezN6c3ljd4MbExsjHdN9lHe1hvZm90cG3TeYp7mX6hgbCKiJZvmn2egJS6jvCV2pzGqH63b75wvnC0b6ufqLmupLObt6W9mcF+wJHAhbyrxHG/cLtws3C1b7ZvrG+nkaeJsG+rcKx8qoWwcKxwpJSkmaHBpcOxcapvmG+Qb4lxfqZ+joKAg5eLcYB/f3N5mneweqF8roV/jXCPj5Oal6ybs6Odq4S3cbZvoW+Mb3xvdW9rb2ZvWqlffFqgWM5im2mCZJ5kw2+Fe2+Gb5RvZ29dcltvWX5XnFmoXaxqb3ZvhG+OcIyVko6NxZGbkMOWt6F7tXGlb5iemrSkgbNvuHu+cMRwyXDJcMFwvW+4b7VvsY62dL5xsn2siKdwnoScd5qQmJ+Xi5HEl6WYcI9vem9ximySaI5nlWepaLlqw26zcp56eXyKfI18qX21fdCEp4W/jpuab5hvoG+lcKhwp5Wvcr9xwHCtb51vj2+Hb3pva3Bib1SZTqJIqUfCUY5Vmla3X5BifF6hYZxgpmZxbHBjcV59YZNlhWOoaopyeHJwZ29Ub0udS31GpkqSRsJNplGZUbdUiU2QSK9Nj054S35LcEhwRnFHcEVwPW83eTWCMpIynjCiLrEvuzSdNK44nTulPKc9kzyWO4Y6jzqePLRAu0W5TaFYcGJwY4tidFqLVZ1WsFnBYLtoo3dxfpGBq4qCh5WNkZN9nHCjcKpxqXCscK5xrKiymL1vy3DPcMxwxG+2b6yXrYmxj7h0tYq1ebhwqoyshaxwonChcKR3rHGycbVxqnCicJ9wk3eQko60mHGPio5zhKaGcX5wcXBtb11vVX9PjEenRJZGc0KMPqE/hDyGOYw3cC+SMIQ1cTSaNb1AjFFvYW9wcG+kdKF4nnq3gaCEsJBvo3Cig5yUnJqhj6pvuXC4cLxwvXW9cLZwsY2wt7t8tcK/c7uIvInDcbqzv4K+eb2HvYPGb8hvwW+5b7lvvW+vcKaFo5yoiKlwnqKgoaG7rnGtcKFvkn+Kb36cd7J1uHm5f6eDk4F/epZ4gXiJeKF8jXq/gp2PcZOQlradsKaTr2/BcbBvoW+Xb4RvfXV6cG5wZX5nb2lvaXBqcWV/ZpBmwW+Se2+Fb5BvaohndGxvZW9cp2Gja3Byb4FvjXCQdpdwmnGcb6BvnW+ar56wq3Ceb5eQm5ehmKxws323esJvzXDHlcSWyXHDhsFwuXK+cbeEtHCrlqtwooufhZygnYqYqJa9nnGSb39vc4tvimuFaZRrk2usbq11iHl6eJl7m3+Zg3+Dl4eAgdWHt42wjtKedK9vqnCd0KHRqqSzdLxwr2+kb5Vzj2+Gb3ZvZW9bb0+YSZ9Fl0S5S6pTmFqHXKRhoF+7Yq9joWWjZq5rc2lwZ41pmWuVb49yn3J2Z29TcEubR7JJs0ypSc9N0FK6XXRbcFGYTa9RolOBT4pMikafQ55EmUeLSXBDcD5wO3A3nzWjM6cywzS1Nbw5pz2aP54/iTyYPI86mzqtP6pCu0moT6BYe2RxYJFhfV2DV6RXs1rDYLhpintvh3CLcYdwgpSGoo2Nk5GajZ2vo6Oycau8r7y2or93wJG+oL98v3Cxb6alpK+nurVwtnGulK9wqYusca5wq3CkcJ14oG+kb6dvo2+bb59wmHiTi5Jxk3CTcI+GjXCEh4FwdXBqcmRxVbFTkE2bSZVEokC9Q4lCcTxyPHE0cCmaJ6Qosiy8M69CcE5wX3BscW2ZcLB2onqmfbeEpJBvpG+sca9ws3G2cbNwrm+rb65vuW+6dbyBvnG5iLeWtpy5cLhwunG9cLx3vXm3n7bQv5/Ie9Fw2m/Wb9Bvv2+rb6GXnbGio6hyooOenaGKqXCkb5hvj2+FcIB5fYd6k3fOf6mHeYVxeLVztXK3e4d3pHPSecWDoZVvom+mcLFwtnC1cK5voG+JdHvKfJl0uHdvdHBycXVxanVfvF7HYM5j22u8d36Fb5BvcXpxc3N4bG9lmGmXdHCCb4dwjXGIkoucm2+kcK1wq3Ccp5zApnCZb5CilKekb7VvtHCxcrtww3HHe8qEwL++wb+dw3G6eLSRtHGsiqmBpZGhnaGboouemaF2nG+Mb3xvc3BrkGipaMZqxm+zd4F3m3WldMF4wX+tgbiKiZNwkHuPm5WZlsOgmbJwsXCnl6PFq3OtcK5vpm+bb5dvjG+Gb3NvYW9Xh1GRSadGnUWkRdBMvWBvZnBojWWvZ51loWeYZcxtmHCFb3Zqpmjfcat4cm9vZW9TeU9/TppPolKYVZJagmBwXphbiVaTU6NUr1l4V3BNjkeeRZVDpEW5TYFLcEdwRXA+jjuXO407mTujO6o9pD+UQX5Agj6IP4o+lj+nQbFDx0q7VoBcc1+JYHFboFySW6RbtF+1ZLNugHtvh3CDcH9wfoiAo4akjpKWiZ2Lo3qzcLCjtKC2pbi4vZK/cbmIvHCyb6hzoLiju7Nws3GshKiNobGncJ5vm2+Yb5Zwk3+Tb5NvkG+Hb4pvlG+Wb4pviG+Db45vknGKcHxvd29pl2SSYnFib1dvU29Rb0twRHo8cDSVM4E0cCaHIp4ksSfFLcU+cUxxXXFpcmuhcpR5gHi2e7+Em5Zvn2+keKWFqG+nb59vnKuesaDHr2+1ebaYune0pbh7tnCub6iYq5OzcLKouoS6frmYvJ3Eeslx1XDfcM1vvG+vb5+YnbWjq65xpnCfipmfmnCYb4dvg3yDfX20fbaCcnq8gZ+Ax4Smg3p6mnLDdcuAcXWud8R8x4l7mm+gdqSEppirgKt7oW+Ub4WNfqyBcItwcYhujXJxbXNom2S3ap5upHZ/dMKCb45vdYBzknd6d3FzcHdyfXF8on+yhXV794Lxl2+fb61wqXGeraFxlX6Vb4qfj4qXb55vo2+ikKpvvm/Kb85wz3HHgby6vKbAcLlwr4mrkKauqoWohal8qHypcKRwlW+Gb3ekbsJrtWy1bM5yt3ebfXd8jnekdsZ8uoKnhq6ReJV/mG+ib6ZvopClqLFwuXGzcK9wpH6gdptvmG+QcYqHhneCcHRwY3damFtwTahJr0qlSdlN5V6CaHtwcXCDb4VqnWfBbaZvsXWHbqpxiHKhc6l1cGhvW29RdkyPSsZSpVakWJ1bpWKCYIVecVl2V3ZYcVtxV3BQcEt2SHFIcUmCTohTcVFwS3BGeEN5QYtCgkGbQKRCkj+RPo0+hjukPaQ+ukSjRq1HxU2+VpdZpFyFV5ZWqlyRXalevmLEa51yh35wfXB2hnOfdLd3yX+zi4aQkp5wqXGtgLKFsrC1u7fAvZ+9dLdwrZGpjqxxobWnoKmwrY+nuKqCpnGajZG3jLWOi45yjG+Fb31veW94b3hvf26Gb3xvcm9xb3pvh2+OcH9wdKN1d3Zwb3Bqb2VvX29ZcE9vQW86bzGDLogtcCV+IZcivybHLb47ck1xW3Foc2i3co1xwXPUe62Jb5Rvn3CclqBwmG+Yb5eIm4yaxJ3Vpb6tnrSMtYq1cbJwq2+hnZ7Dn9amv66lt3m7hraQtqa4wcR31m/YcMpvv2+vb6GcnNeojK2Dq3Cib5pvlW+Hb36UfJt9tYWSg6aCmn63g6OFs4qdkXGJb4FvgXqAcXeje6Z9vIl7l3CYl6NwnNCkqq2GsHClb5Vvj2+LcH9va6NmtGyjbKdsqmumbqV1hnd2do94moVvdaR3j3aAcad6cnehfJF9m4J/g4R95IermG+hb7NwsHCocJ1vk2+Hk4ZxiHGMb4xvjKGWhpuMqm+6b79vznDSccZ7wYO7cLKKsnatqqq1rKal0ae6r3CqcJ1wkm+KcHu3db1wt3ShdrB+i4Vwh3CFcH2GgIV8rX+zgsWKnJZvp2+zb7Rvr3CycK+qsXa7cLRwom+beZKYjZOMfItxhoaFgH5vc29kb1qGVYtWc03CT9xWy2KUZ6lunHOTcKZ0cG+kbsp3knt6e3F3cXN2dnFwb2VvVm9MkUmlS7pPu1alWq1fn2CFXnBWelN9UJBPilBwT29Kb0dwQ3BCcUV3S3BOcFJxT3pNckpwR4NHikeQSIxFjUGKPoc7nTycPLRAs0SzSatNrFOaVqRXnFiQVo1Yk1mqXqxhuWa6cnh4cH9xdohvnW6mbrxxz3jLg6uRf5l8pnGtha29tKbAcMGKwnG7cLZwqomnjqtxn8qonqi9tXGvi7BxsHCkb5VvjYGMeolwgG9yb2xvaW9ib2BvY29tb3BvaG9db2JvbW55b4VwfXBzi3KOdXRxcG1wZG9Yb0ZvOH4snSqeMXEmjCKSIq0kyirBMMQ9lU1zVnBfb25vdnB2nnqfedCDrI18l3GZiZlvjm+Nho+llpOfcqhxrH2zcbN8s3GrpK5xqHCfiJ+Yo6OmuKyuvm+/dbSwsdS118Cax4nLcMVvt2+vdKSmoq2pca1wpG+Tb45vgo57oHqRea98voaFjXKSb4xvioyKto2ylJGZb41vhHSAc3x4eMB8xoStlHGXgqJxna6kl6ijsnGucKRvnG+Nb3tvbJZqrnCecah0lXtwfHFzjHJ2bqx0mnqBdJt1mHhxcYtyj3lweJJ8fnmngIyJcI5vlW+lb69wsnCmb5l8kG+BjnfAd6+Cb4VxhZ+Pe5Zvnm+qb7BvwG/Lb8pvv2+1ea+bsLK1j7hws4ysvay6t3GucKFvl3yOdolwf5uBb3+Ng4OGh45xh419w3u6fLJ9uH3SgdiKsJdvpm+9b71vtG+9cLdwqH6jfq9wqXCeb46MiJyIeoWMhn2Ic4xwe29nb1yeV6xWrlqGWq9ewWelbpp4cH5wfHB5eXOmeY12gHZwdXBycG1wcXBnb1xvUYhLmUqlS79QtlidXKBhk2JwV29Pkk94TINMe0lwQ28+bz1wOXg6gzuXQXxFe0aaS41ReVFxTIdJnUuZSZ1JgUWDPps8mzynPbBAvES6SbdPpVSQU6JWjlWWVohVqlfAXMFml2mmdW+CcH5wdoJvnm6lb7ZzwXjPhJ2Tc5x2pXOsebN7tZXIcMRwtoq0fa+QqIKle6hwqHSnoam2raCvcKhwnm+Wb5JviXaIcIFvcXRomGCsXoNVpVGaVXFgb19vVW9Ob1FvWm9mbnhvenBykW6scZltcGZ3X3FWcD9wMqwrsCejKZEpfSKiJagorjJ/QHBDcUlzUoFfcWOAc3BysXW/fpCApo5vlnCPcIlvgqaDtYfCkJeeb69wr4ism62Ur3mopqp6qHCdcJ5wpHCvb7Nvwm/Ecb2Gtse8vb/IyZHJhcNvt2+rdKV/on+ifJxvkXGOb4J8fZB4mneeeLZ8v4aMlW+fb55vmW+VfJiAnHqecJF1h3B7uHmqec182IepknKUk51wnnOifatvrG+vcKJvlG+Bb3OMbKZrwW3Qd5t9cH9xdXxulWmlZthvq3WfcY51dm2baqVvfG2rcK1yrnDYeK9+m4V/jHieb6lvsHCeb5hvim9+fHLBcqhwmXGTdol5e4BvjW6gb6RvrW+4b7dvroWwgLSDt4u5lcJwuoO4kLpwt3CufqtwnnaZb49vh3+Kb4Ogi3yScpJ7iaaEvYOfgqaBu4TAh8qOsppvq2/Bb8hwyXC8b65voJuXxZ+LpXCeb5FvinCEcICRfat+qIFwcHVqhWV3YndhhWV3Y5hkvHRvd3Z+cIVxgHF7eHpxfXBycG1wa29jgmGxZHpei1xxVYhPmE2jUKlTtlimWbNgcVxvT4hKl0t+RZVHcENwPXA3dDVwM30zjDiDOpI8pj65RKtKn1N6T49NnE6MTJlLhkh4QZU/hTysQKlBwEazS6tQplSLUpBSplOZVJxVuVq2Y4tmo3Rvfm+IcIF4eoN0mHWPcst12nvYiJ6Qm5mRo32pfLFvu2/Ec7xvr6+qt7FwqW+hc5ydnL+kn6x7rn6pcKBwmG+MmIHOg5V/cHdva4ZllGNxV5FUeE90ToFPcEtvQoFBpkaSS45Vb2VvdG93gHOgenFxcGl4ZHBXb0JvNm8roCWyI78piyWQJLArkiuoMac3rDyxTm9fb2Zvbm98cXTAeax/lIdwhm+DfX2bfaaBqIWzjZyhb69wqr2qv6qrrHimmaSCoXCSno2rjsaXlatvtm/Cb85wxm/HdcuA0nHLb7pvsW+rb6FynYKecpVwiW99q3msept3uHuhect/voidmW+nb6hwo2+YlZeynZmlcZ5vj2+Cp4CLgLODvIunkZWYcZRwk3Gfb5Rvm2+gb5pvj29+b3CsatNyrXS5fY5/g3lwcI9vdGisasB0knmGbXRsi210Z5FjzGbVcZ50p3LMeZ9053rZiX6Ub6JvpXWib5NviXGAcHl4dHZui2uZacBtrnC1eJGJb5tvnW+nb61wqYqplaq1s4XFcMlwvKC7rMRwtm+qxamjqXCob6FvnG+Zb5hwl3KUm5Z9k3mUcY9wiY6JpouykKyYh6VvuG/Jb8pwwW+0b6KDn3mecJhxmG+Xb4ZvfXd4nX2Ce6N6wH9wcJBprGtxZYtgy2encm9vjntvgG+FdoCIepd4cHRvbG9ob2hwYX5eiF6hYnFegVx+WnFWd1WAVJZUp1qNXXJbcFJ5S5RLeUWMQoY/gz1wN3Awfy19K5gpuC28No45nj2iQp5HkU52T4hQklGHTo5MiEl4Q4tAlUCeQbBHn0uhTq9SqlaLU5ZRtlOvU8JYs16uYrBrkHtvhHCKcYVwfY14n3mdebl604DTirOVkZ90oZOir6etsm/HcL5vrZKntrJwnYSWrJa7mcyip6ibqqescadvnW+Sb4WqhXp9dnhxcm9nb1hvVXBRcEOkRHFGbzyBN7s5wDzIQ7pMk1VzY291b3WVdYJpgWSIYHxbcFBwP3AvkSetJ6UnoCSaJKYojCW4KMovzTi3TG9Xb2Fvbm9/cHqaeLl9p3+Le519i3emeMV9xoS5k3Cpca2GsJ+zk7J1qZ+jr6ChoHGTiYjAieGPz6FvsW/Bb9Bv1nDWcM6HzHC6ebSMrW+db5hylKyYdY5wgbl7w36rfLd8v3+uf8KEyIu1mnCqb7Rwsm+kb5nKnrGkoqtwnW+Qb5FvinmQb5R7kJqOhYqIh5iLb4R+jW+Mb4dvjXCBb3Wmc6p2tXyagoyKcHhvb51thWnCcaV3l4FvYbVoi2iNZbZroXCUeHh7hX6EfLB7zYSshdOSkpt5oHahcI+VjniDcHpwa6FomGaYZLhkzWq8cK2Bb4hvj2+bb6hvpI6hu6W+ro++b9BxxIPCnstwvG+u0bRwsG+rgqpvrW+nb6VwnYqbkaBvom+jcZ1wl2+SeZV+m3Kkb7FvvXC9cMBvum+wb6VvmYmUkIrClHCGb3qUeIJysnmZfJ98yYRxem9yemmkZrJotm6ieHyAb4Rvi3COcIBwe3BxcGhwX5RbnV98W4xalVyhX4JdeViWVZZTm1V/VXtUkFOnVJ1Qok+HTXhJcD+eP3E4gTR9MHEmpSWfJaAluCjBMaE3jzyLQIZDh0iBS4RQflKCUHxMh0mIRpFEk0OWRJ9Hp0q3T65VoFuFV5pXqVmrVsxdtWKxZb1ssX1whXKLcYaIgZR4y3nEg5GIi458k3Ohb6Rxn5ufrKKxq4TAb8JwsX2qnaxwm3qSr5TIn5SjoamasYC0cK5voW+Zb5Zvi299b3RvZG9Xb1BwSnNHcD+ROpQ2iDl7Nak1zTrNQMVIvlGyWp1pb3Vwd3Bub2KNXJpaeFV7TG8+bzNvLZYudiWrJpookSauJ9Yu1Dm3R4lQllt6bXB7cHyRfqqCmoGde8eAknjHeOp94YyCnm+1b7xxuHG2cLZwuXGvcKxwpW+XgI+gjs+T1Z6frW/Gb9Bv13DYcdFxyW+7b61vnm+QrYu7kKyXhpVwipCDpIeGhaCDqIiHiaOJzo/Qmq+oeq2UtIazcKlvoq6iwaa0rXCob59wnXCjcJlwk3CHl4C8fbV8m3umfm95iXqigYSGcYNvfIR+moVzi3GDb3ZvdHBrkm2Tc3+AcIZvZnxil2GmbHBucHJweHB/cIV/hIyDs4uVjqeTp5emnnadcZWPlHCJb31vbYJnt2a+aJdokW1xcm94b3dviG+Qb5txoXiev6WhsW+5b8dv0HHJkcqUzHDAcb5wvW+8b75wt3Criat3pIWnb7Fvsm+weLVvq2+jb6Vvq2+ycLlwuX+xmLB9rG+qb6FvlW+XcI56iXB8lXmDbr5znXLOfod9uoaJfnB3dXJ2cXl1c3aUfImHcIt4kXGQcINwem9rb2KDWqRXklWvV6tYq1q1YIVaklqFVotRpVKRUYpQmlSOUpRShE9ySnFFeUCAPHAxkCycKoMjliOPIp8juymzMZA5cjh8O4E/eUKAQ5xHo1F2UIRMmk2NTIBJhUh2RZRDwUm4T61XkVyJWqlcqV+iXq9lj2mVab9uw31yg3CJdYuEiXOFhYObh6CNkpR4oXClfaKFm6SbwJ/BqYq4b7twuXCxcKhwoXCXnZTqncKqgqqytnC9cbRwsW+lb5Rvh29yb19vUo1QcUWlQZc5tD1wNoYwmTSMO3Q4uj+qQdZKwVaYYXVub3tvhHB3b2pvX29UslZ8UJBFbz9vO283cC12JpwojCuWLL8xyT2mSo1RomFycnJ+c36mgbSJh4eSiXCOcIpvj3CQb5VvpW+yb6+DrW+rb6hvrHCycKx+oYCbl55xnnCjcaG4s3DDcMlx0XDUetNvwG+yb6NvmG+Nq4y3kquYlpmenm+Zb5FvirCKmI56kJSPzZXKoZuucrKQuIu7cLVvtW+zb7F5r3CkcJ9wnXCecJd3k3CIfoCefox6kXiUc6RynnWveqiFcI1wkG+Lb5BwiHB5b26CbHBocWejcnB0kXl6ZXdkcVu0YI1hnGaUapl2b4NvjnCOeJKClY+ZmJp7mXGacpxxl3CJb3lvbJVrvHF/bnBjoWKaZJRnoG6SdIeAcJFvoHChm6DPqp+zcrpvwW/PcM2DzXLIc8Zwx3DDcLpws3StobF5tm++b8Bwv3C3b7xvwW+8b7lvs4ywq7GvtIm0cKtyqm+eb5RvjHyKdYpwiHCEcHaPcLZ3cXSXdq98nYlxh3CCcH1xf3F/cYFxg3mIdY10kXuPcItvd29tb2R3WadWl1O+WqNasV2vZXFbpVeqWYxTmVGOTY1MmE+YUYFNmUx1RnBAcD1wOnA0cS2HKYYjkiOOI54lsii5MJgzhjCZMqE3kTmhPptGgU5zUX9SkFGBTIxJgUWaRpVFuEjBTMZTrFmkX5RhoWWSaIBmomavacFwrXiOfZmCmoqAiKqLgZBwj4uQopxwoXqhiaGJooSdyaHNqaixh654rnCscKWFpHGgdZ25p5Cve7V4uny4cLFwp2+db4tvc29mb1iLUZRLhUdxOqU1rDhwL5cqoiy9L884tEOKSoVTb11vcW96cIB8iXGEb3BvYI5Zqlt5WXBPb0pvPW81bytzKXMklyW4Kbw2eENvTW9Yb2pvgG+HcIeAiZmSb5Nwjo2NoJOHlHKab6RwnZ6hb6hvoG+bb51vom+gb69wpXCdfpxwm5ugo6t4tXK8c8Vv0XDUds9vum+lb5qglqKSn5GPlX2Vq6FwpnGncJ9vl3SYb6BvmYCYvp+bqm+8b8BwxHDCc8Jwu3m5fLdwrW+fb5WWkY+SeJeCmnGUb4OngY+Bdn1wc5Zutm/UeaKIb5NwmXGbcI1vgG93b2xvYaNbxF3caZpxl3eSYXBhcVmwWcJX2VvpYe9r1Xx8iW+RcJpxlZyacZZwkHCScJJvjm+Ib3lvbnlui3dxc3BhglynXaxeyWTBbKJ4b4dvmW+hcKSDpp6sirZwtW++b8lwzZHNecmIxnC5b6+iraOtuLSRwnDCcbx4wHnFcM1v0W/Pb75vuImyq7OSsnGtcKZvl3CPiI9wgq+Bn4CGgXB3lnOqeXFwkW6sdJ19cX5wem9zjXZ7d3B2iHO8dNZ/oYeClnCQiIpvd3Bwf2pwX4ZZmlioXY5Zu1vHZJBkeV6SWoxXhVCYS6JKl0qoTYBKh0pwQHA4jTWHNIMyfy98LHcmjCWPJZonoiyZLZwweiyRL4UurjKvOZ1Bg0txUHpVdlJ7S5lGn0ecSJZKm0qtTbhSslexXahmimx8a49mo2a7bKxyl3l9eLB/nYSVjnCTcZKGkp2WhZeHmoeehKGPobWpiayOsYmvcaiFp3Cmb6Nwn36gkKOgo9Otq7WXvXzCcLVvoW+Rb4Rvbm9ncF9yUphPckB7OJAyljVxLYUpmiq/LsM3mUdvVXBWfGlvem93onXcfbKMcX5vam9jeGZwW3BQb0VvPG8tdCWWIqEjjyK9JrswiURvUm9eb29vdG99b4xvl2+hcJtvk3OIzIvWnXCkcaB5nHuWmphvlm+PdZBvlHCYgaRwqnCXkJCvkN+V5aG5snK4cb+By2/UcMJvs2+lkZ21n3CXhpNwisePv5HfoXiinKlwpm+xb6icqXGlmq9vuG+/eLvAxZPMccFwtKy0krV/sW+kb5J+jJKKlZJwnXGZcI5wiHZ+q399fXBwu3LXfZqMb5ZxkpGTcIZveH5zcGhwW7xbvmGtbHVyb31vU7JcgF2gY4ZgpmDMapx0b35vjXCQcZVwl3GTcIlvhXCHb4Bvf2+Bb3NvanBrcXNvdXBijVygXJZeqmDHZsRwm3xwj2+WcaJwp3Crb6hwrIOydsJv0HDWcc9wwW+2j6+tqses2rWpwXG4cLKuuZTFb89w1HHUcMVvwHC7cLdwrXCjb5tvjKKFtYaEg4qEcXuReop4i3OzeJlyr2zLcbh2jXKYcJNssWzCa89t0HDScfp62YaalHCbcItvfG90b2lvYoNdjVesWpVhcV+SYaFnhmV5YnBahFWNT5tMmEx/SIZHg0ZwPXA2hjGML5IwjS6NK40phyaRJpsnmiigKZopjSqEKJsqqi2vM6o4pUGATm9TcFNzTo1Jn0ewSa9KskyeSsRO0VW9XpNlgXJxbn1pn2umb59ziHC6c8l4y4KejHqQgZKRkYyPn4+skMeU0J6npJqmuqu0snGpcKKJmqqUupajmYyXxaKNo7quh7lwv3G7cKxvnG+Ib4GAeXBvb2NvUm9JcT1yM4wujCyTMHEtjy24M6ZAcEtwT3ZVb2Nvdm93e3isfa6GfXtvcG9ic19vU29Lb0JvMHEolCOZIpwiqyS9J8wykkJvTm9Vb2Fvbm9yb31vjm+fb6pxlnOQmJKwonChjp9wl4OUhY94iJWIjYeUiK2SdpxwnnyaepeSlsGeqqacsXi1jrx/x3DQcL92t2+seKSaoHCZeI2sjKmTdpZ/nnGmcax1sHm4cLZwsXCxg7pvwHe2t7fYxILPccZvtYuxoLGbsW+ib49viIeGiIlvjW+Qb4hwinCFcHyPf36AcHbefsGPcJN8lHGLcINwfHBtcGKhXaRfoF7SYtdujHKKUcdck16kZJpjsGa7b5V0m3yQhXOHk4uElXCNb4FvenB5b3dvcm9tb2hvXG9Zg19vaG9rcGhxX5tdxmHGapxup3WHi2+Pb5hvmm+XcZ5/pYyucrxvw2/Pb9Jww3C+cbeGsqqyxL93wHCtpanXrte+b81v0HHJcL2PuoG2cq6BrXCkb5dvjoGEuoHBh4aCkXuvebZ/cHbAerN+cHaXeIp0kW2/bsFuxW/Kdph5iXuafpeIc49zmHGZcIxvg291b25vYYdci11xV5JUr1ikYXBncGtxZoNjcFt9V3ZUdU5wR4tEikRxPI82mjKdMJsxiy6SLI8pmyqCKYMofyh9Jo8jmySWJJgmoimuLrAzrjuYRHNJdE5wT3tPiU2mTq9SklCgT7hQzFmjXqplk212bn5qnW6NbbVyn3SueKp8tIOmi4WSgZKNkY+PqI7OkdKX0J+up5qtkrR5sHGpcKFzmJiUlJGqlYaTvJyYp3api7Zvv3C4cKlvlW+Fb3yTeIx2cGNvT29BcDSJLpIrhyiVKLAvlzC/OJ0+l0WIRq1LpltvaXBycH9viXCLcH5vcG9fb1VvRXNDbzpvLXsmmCaEI5YiuyXDLZs5b0ZvTG9Ob1RvXm9ib3Bvhm+Ub59wmnqTnpLToHyfmJ51lpGUhI1wg6GArn+0gcSKl5lvoHCWj5S6mMqfvaqKra60pbi0yHDKcMRwvG+vea1wpHCYiJKSknGIrInMkLijb7Fwr7W4j71xtKKyvryLw4O6sbyyw5HMccdwuJO0rLl8s2+eb4tvgZ59r4CLhm+Db319fXB/cHqKeqSEdn6zgM2Ob5pwnHGNb4hvdW9rhmKuX7Jhr2amZ8VvpHSiXIldpWKjZ4Njr2TKbLZysHyFgJKBp4dygm99b3WFbLFteGWKXo9Zjl5vUZNPpVF8VH9ZcGJwaHFkrmuNacJrynWPgm+Bb4RviG+LfZdxoHCob7JvuW/Db8RvxHDDcb1+wXG5nrxztIGuoKrOrOe1vcZv03HScMFvtYOxcqmRqHCccJCtjqqPg4x9jXmFnYdwhnCFcHu3gKaHcINwe5R5iHOwd5F2qnx/gnF7pICWi3CTcJhxknCKb4VzfoB6b21vYoNck1mMWIFTmlSnVLxar2hwa3ttcF9+WoVZcFFwRZVDnESXP588jjxwNIsxjC6ULI4qjCpxJYUilCGUIJsgnCGXIpwkmyeqK6wxpDeaP3xEekeHSItOfFVxVoxZeleQV5hYrV2jX7tlrWySbIhtjm2nb692lXuGf41/uIO7j3eOoJCdkK6UoJecmLyhlKh4sHC4cbZxsHCiiZ2LmX+UfZJwkXySmJ5xnqahvqmrtHC/cKxvlW+Fe4F7fnBxb1tvRnA8cDKKLY4pjieYJrkqvTOfO4U/kT+4QN1G2VSWWKtlb3dvh2+PcYNvb29eb1FvRm83jS+nL3EogiiAJKYkviyZL54yoDiVPKFFhUesUn5bb2Zvem+Gb51vnJWXppi7oJilfp+InnCUf5JwhouBpYCjf7yBypBvmXCRrZPKmryodrBys4y/cMCOwYi9pMCHwnC3b6lwoXCZj5hxjpyHuIbZi96YoK1ytHO2m8BxvnK6qshwz3HLcL+Xu7HFcMZxvJe8jsFxs2+ab4lvf6R5tXuJdoZ2b3h/doZ0dnNwenCGcIWUhayHe5Zvn3Ccb4dvdm9ve2S9ZLFlu29vdG9/cHyCXKler2aLZ5JlpmPfbbl5eoB0g4SAhn99eYJ2d3VwbnFkmGJxWoNSplGGS5lJp0ijSrZRl1aNYHBncGtxa3pwcXCQd3B6b3GFdKJ/eYhwkW+fb6Zvr2+2b7Vvu2+8cL1wuX+0o7eRs7C0lbG2t6i/kMdxz33OcMJvsnOsf6lwpHCbipecloyYcJpwk3CPdIuDiIaEhYGGfsaDvJBwjHCGb4BvgXF9j3x/d6J3vX2th3+Le4WLhG+Ab32KhHF9cHFvaHJjel6BWn5Uj1KUUq5VwWRwZY5rcWNwWo9YclJwSJ1Fr0iWSHFEcDxxNngyfC6FKZEniCOTIYUfix6PHpUenR+ZIZoimiWkKqAtpjKnOohBc0KKQpZGmk5xV3BdcV52X3Ngi2KeZ5lqkW16aoRqmm2dcZZzoHWgeaeBhoSTjXGMpY+rkrWakqFzpnCpfK9wtXC4ca6FqnmkjKNwm3CNc4aHhbOQfpSQoHCocLFwuHC2cK5vlG+GdIJwd29sb1dvRG84cTGOLJApkSeiJ7ApwS7GNqtEcUKxRNNKz1OyVdJhlHNvhG+GcHtvcG9jb1JvQm84bzF1KosmliWaJ5ErdSmdLJIunzGsOJ08sUOrR79QoV1vb2+Fb5pvoImjcZ2eoJqmcaRxn3CShY6Ni4eJiIOmgcqD0JNwj6KSq5W7mrytcLGet5e9ishxu6i9mMBxtm+pb6GSnY6bipqImHCSf4vOj96cq6iLs3q0s76IxHHEccFww3DKcMZwvHu7icBwwXG9fb5wrW+hb4xvgpZ8ooBwbqJtj3N1dHJqo2mZbI50b4Zvh3GBeoRvhW+Gb4lwhG9wlWqubI9tlnlvhHGCcHpvXZRcsGGqanxopWfZdJF5jIRxg3GAcHp2b7NxlHB+a3Bhi1qbVKVSi0yQSJFFnkahR7NOlFKRVJxbfWVwY4pqcG5wcXBqcWa5ac51in5wh2+Pb5tvn3emb61vs2+vg7VwtYS0rLiou5K8dsBwvKfEh8ea1HHNb79vrYKnm6KboJSdqJm1m42gcJlwkY+Nl4ihh56GooOgfs6CzI2NknGPcItwgZV9p3fAeMV4xX3AhKqGgICSeaR1rHW3ebmCcXlwb29nfmCUXItWl0+xUrZWt1+LYJhid2B2WKNaf1ZwToRItk99S3A9dTWcMZgxhS2FJ5MkiyGNH4kdiR2QHZEenB6cIJkhniSjKJ4qqi6xNZo+cD2IO6Y/r0WcTnNVb1twXnBecWJ0ZIloiWePZKdmq2e+bKluqnGmdKd3tn6qhpWLno+rk7aap6KHo5qkkaeFq3GycLRwqHCfmKBwlW+Lb4GQfseD0ZN6mn6idqxws3Gydadvk2+Ob4VvcG9jb1VvRG84gDR+LZUrjymhKqQquSzOOI1DcE1wUIZZcV2JYKZjum6Eg2+FcHlvaG9Ub0N/Pns4ezGGLYQrdCSOJJUljySbJqgpvDGhOI89mj/BRb9NpFlvaG98b45voHCehJ1xm5WgdKVxmXCQi4mriKqOg412ipiMppGVjraQz5uQpm+tmLCZsa6+cMB2wXHDcblws2+qcJ+Lnoibn6CCn3CYepK5mKWjb7JvuHC9cL9xuXa3e7SouYC5b7dvs5u0o7SftZC1lraFtG+hb5Rvj2+Db3dwa5Rktmi2bX5ojWKvY7VnqHZvhHB3iHChcaZ1qH2KkXF4dXGUdm98b4lxfW9vb2SMZG9emGGmZatpr22zdJN/cIFwfnB4hHWWcpZuuHCScXBmcGFwU59Rg059SIlFkEaZRqhHtUyqT6FTpliRWqZghF+UZXBik2DCZ6JsqXd2fXyAnIp+nG+ehaGjp5CpkaewraW3eLmKu6O/fryhwJ3Jcch4x3C8h7twr3Cnk6SZoKuhqKODpXCfd5h+jrGMtI2ajJSOfIt/h6mHxIvAkn2OdomCiHaFjYCcgKqHb4aQjnWOcIKFf355lXx2e419d3txdHBsfWd4ZHBeeFK7UsxXv1ytXJ1aq1umWp1YjFZ2UIVNiU5ySXA+cTaTMp0zijJwKYUkjyGPH5Aeih2SHZcenR+iIJ8hpiSkKZUpqSy4Mqo5jDmPN6Q6tD+uRpdLgk5vT4FTkVmIX4Bjj2aJaHloe2uIbHtsnm21cKJywXi2gZ+KgZNwmYehcKRxo3CgiJ2xnsCohamDp3OgcJp0kW+Gb32MfLOBso5wmW+mb6xwrHCqb6hvlW+Kb4B0bnBhcVBxPpg5iTCqLpQtiCyQLJkrui7LNrZEdVBwWHBgcGV1ZaNxcHVwhHCBb3VvZG9ab0lvPHA1cCqmK4wucSSiI5cikSGoIr8nwDCgNqdAhkKsR6xMsVd3Z295b4xvmnCccJSamnSZc5twnnCNq4jFjpSOoo6LjamVg5OOkrOVvZynq3CspK6pr661hrqEvHG8b7RvqG+gm6F1n4CehZ2sonicg519n5Sjl6eHrnKwgbdwsZCvn7GjsZ6um7B8sIy1c7CbsJCxnrGktXCmb6BvknOGb3SDa69lw2iobHxlk2GtXsdjvWyNeHBtuGnTbM9ywXa/iXCMb4Vvgm+LcYJvc29ncF+TWKhY0l69bHBuk2+Jc3Byb3VveXBzm3aUd49zrndxcHBpcGRwWHBPlUuQR5JFnUejR6dIrEm4TLxQsFSXU7dbh1evWbBhi2OAYqhi12jVdZ16s4aSkoCXlp+CpJehsqLOqbOwoLShtrC5k7e1vqLEcbyFwHC5fLdwrY2rl6qJpLKmqquNqXCdopiml4aVi5R+jaaOrZGHkYCTgJKnkLOOmYyKhqyIoJBwjHCRc5ZwmnGTcIh3g3x6rX5xdJ91lHpxfXF5cHJwbHBje1uVXI5himCOX41dp2F1W49bcFOHT4tMlExyR3FAjTmeNqE3jzZwLnAniCOKIJcfoR+jIJ8gniCrIawisSarKZgotSvCMbU4mDiPN6w5t0CiRJZDp0OeRqlKsVGjW3hhcGJyX3phdWVwZ4Fno26Ob61xw3i0frCIkY2Xl3CicJ5wlqaXsJ6Wnr6lmKaPp3Ceb5Zvi29+h3qOeqh9uYSrkm+bb6J6oH+dcJ9vmm+Nb4RvcW9gb0tvP3o5izGpMJAuiyuQKqUsuS3WNrNEb1FvYW9ocGeZa554cHl+gHJ3b21vY29Tb0RvOI42eSyoKMYrqSuLK3AhpCGwI8QnyS3HOKNBl0LLSb1Ox1ifZG9zb4tvlnCVfI6mko6Lyo+ml4GXeJKLlH+TeJB/iriPp5C9lMeZwaSGrnC0iLSUrq6vpLGYtXCsb6Rvo3WgcJtwmJOYtZu8n6Kel6CBoIufmaGVpKKpn66KrJmsq7CcsXSpn6mQqaWvja+MraSwsLSFsXClkaRwl3CQb4Rvd3N0b3Jyb3tpmmajZa5ou22wdY5yo3Ofdpp3tnrHhoSUcJVwj3CAb3dvb29fq2KIW6xbzWDEbXNzcWtwZ29lc2pvc291cHSYe4F7cXNwa3BscGJwXXBTfE2WSqVItkm+UXhLtky2ULNVnlSUVI9VnVW8W55doGGAXrdf12i+b7x7kYhwknCacKZxoJaip6ensHuvtrSruICyqbiAv3C+cLSbtXCvebBwqpSxcbFxtnG0cbCFrnCocKNvnnWeiaJwnG+VkZlwlYqYf5mSm3aXdZGBjKGNopdxjpiPlJhxlnCUcIl2go+Ad3iPcp5xim2wc6N4gnZwbXppdWpwZIBfkF6MXY1fkGJxW3BXcFGCUnlOi09xSX1EiEF9QXA9cDZwL3cpjCaYJKAjqSOqJJ4knSWeJa8msCqkKqYspy3BM7A2rjejOpQ9hD2LP5lBjkKHQaxGsEyqVIpag1yEWJJZjVmvXbJkpWmncJl1oHfCgZaNcY2ilnWWkZiJl46WwJyzoJukkah0pXCeb49vhG99kXmXeah6xoGxjHiYb6F6nnCWfY9+kG+GhoJvdm9hb05vRHU+ezeVM5ExlC2gLKwvrjLCOL9Hb1dvYm9tcGyccKF5c31wfm9sb2FvWYBYb0pvN5s1kDpxMo8vqjVxLnAmnCPHJdIrtTOSQ29FrUm2TcdSz1uwZnp3b4dvk3CTcYmtjoaJrYvDkqOZcZRwj3CRcJKBkaKRu5WwnZClcK1wrXCvcLtwtXaxd6ycsHChiZ56mXCOpo+kl3+ak6F0pXGaoJx/mK2aoprHn8ClsquerKutuLSTs3CnlqSZp5excLRxrqm0lL1xt3Cob6NwnHCScIpwg3B+cHWKbbpwgm6CcnFuiHKOdZt7cXpxf3CEcYOihquQeo9wiG93b3F8bG9hd15wYKpirWeqcnFscGCcXJxbqV22ZpFrjW+Uf3F2b2RvXm9db1xwWXJXcVKTTq9NuU7AWHBXcFGzWJJdcVWfVo5UvVmzXKhYw1zDZJRjymqybr98b4dvmG+ecJ2TmMac0KSvsHqxorp+tnetr66kuXC6cK2trnynlKWIqXSrfLFwrXmxdbOEsnyweK9woJOdpKKAoIefe55xm3GYhpyHnZ+hcZ5wlnGTjZVxiKGJmo5vjHCLd5Bwgn5/cHd8cJRqqGqwbbZylHNwcnBvcWpxY45fjVuVWaNdeFpwUoZPg0ygUI1QlE6QT3BKeEdwQHk6hDWPMI8tjyqXKJ8oqSqUKZknpyikKasqpyyfLZsxizR6Nn81mTacOnk2lTeaOac9jDufPbdCskmiUItXfFWkVZZTnFWtWbZhnmmQcnZ1j3mahnCOcYm3j56RnJKhmHCafJ5znY+drqGNoXCYb4hxgJB8knmYeKh6vH+8iI2Xb511lnGScYaPgZOEcHtvdG9ib1VvSm8/lDyJNak5cjZ0NIMxtza6QJpNclh3XoRlfXBxa7pwpnVwcG9mb1x4VoRSf05wOZYzozWVN38ziy+NK5ApqSykK9E0hkNvUm9Oj1V9V6dZx2GmbW9+b4Z1jXCRfIunjpOPh5J1koqTcI1vg62GwI+ZloaZkZizm8CgpKaGooijb6dvrm+tcKeHp3Cee5aUk4SJsIfDjbqVlKBxnYqXs5fBmMGem52/oresiKyrsKe2hrxxsnCqcKOGobCksq96q6iuqbSEtXG1cKRvmHCNoYyEgo16r3mOdZp4cG6YZrVlzmyyeHFximrGbtB6kYGBinCPcYlvfG9wdm9wZW9ailScZoRnpmqEZYJmcGBwWZJVwljIXrZmk21weXBnb1qBVKNTllSIUaBVjlSvVqNXkFmYZHBdcFauWaxefVqJWZZWt1ynZnFerGG4Zaxosm6Zbr99cYN4iHuOeZtwm6+b2KWlsW+9cL9xtnCwcKqLrG+0b7Jwq3ClcKCMn6GhqaSapKOqi66NtXyzcKl5pXuctaNxmpiacJhwlXSSmJK8maKgdJ10lnOPi5FwiHCCcH9vgm+HcIlwgXV6inaMcJhvjW6eb6JzcWqAZY1nd2dwaHBgemBxXYFdcVOCTY5LnEupTadSm1GWUXFMhUhwQIQ5nzaUNYUxiS6bK6ostTGCMIItmy2ULJsskyuVLI8tiy2VLakwozOoNY80jDSPNak6ojunPqtDqkauTpFUellxWn1WjVSqV7hdr2Sha6BwpXuBg3KHgIicibqTeI6Wi7aTi5aOlK6Zn6B2m3CPb4WVf6B8nXyMeql9un/Zh8WVe5tzmHCLb3+jd8F/cHlva29kb2BvUm9IcEF8Pn08dziLN4E0szXfPNFLjFZxXHFocG2Lar9voG9xaXVlcFuJVZVSgk5xRHA2njOYMo8xijNzLKsvpjdyOY1EcE1vWW9fcGFvXqJhtGiWdG+DcIhxi3CKb5BwkXCOcI5ykXCLb4Jvg4yDs4yQlnCacJiGm5qehKNwoXCYlJmhnqChq6CspISlcJ1wkXiKl4rAjcOYhZmfmaCgfKN2pHykjaaJqniuca9wsXCygblxsHCmfaCcn8ejy66Iq6asra6croWrcqCOmJmSpJJ0i3CCiH6Mf3CAcHSLbaNn4G6+d3FwhGi4bMNyun18gnuKcIJvb4FmrGaDYnFXrFSieG9wcGpwY3BcgF6CW6VZxl+qZIxhqGZ/a3Bhb1KmT6pPslKeUb1Uxl6FX4hhcGCCaXFdl1yRWZ1Yp1mTW3dYi1eoX35hlGeDbXdseWqeaN52jn2PgpqIopCYm3yfkKlvtW++cb9wtG+qb6Zxn3Ckb6hvpm+bo5uTmL2erKZ4oZ+hrqtwsnCscKZwpnGncZ1wmnCUcJJwkHaPkZKemJGXgphwlG+Lb4Bve294cHJvcm93b35vfXl6enpxeXFzim2scnFtcGGjX5picGFwX3BacFl3W3RYgVKUTppNqUyyTMRSsFhxUHdNcEWWQo0+lDqeN5k0mTKZL60xrDOcM4MygjCOL4UrlCiaKZgqjCmRKqcurTSWN4I0ijKmNqo8lz2rQKpDpEiRSodMnVGPXHFahFadV65btl7EaZRuoXeFfIyBj4eIhrePjompiLOOlo6pkKmWkKBxlnCOcIh2gnaAfYJxfqaBsoxylW+ccJ6BnHCMb4Bzdqx2iXRvZm9ccFVvTm9Dg0F/PJA5jDiPOJs4tznSQMNJplRyW29wcG6VbbRvmWuCZo9ii2BxWnRUgkujTHA+dDlzLbcqvTCdLsYzsj9wQItBt0e1W3Bdi2lwbXBvcnZvgW+GdYJ1f3B7b3pvfm+Eb4ZvgW9+b3akeMCDhYxwjW+Ob5RwmW+Zb5dvk2+WcZSmnnOmcaSEpHGgcJlwj5GLsI+vmXufcZiVnHiXoZ9wp3CkcKVwp3CkjaOeo7qqn7ZwsHCim5+3pK+qpLJxsHqueKywrqmxcKhwonCdcJN7kHCKcIdxhnGDcXmAdYB3dXxwe3BzeG6ibrpzu3msfqWDcXxvb3pltGWvZ3Bhe2Bvcm5lb11vVYRTwVqmY3pocG1xYptifGNwYm9YiVSVUbFSwlWwVcZauWVyY6BkpGeUZJhlcWRxWoRZkFp3VJRTjlKqVq9bpV6vaHJndWp6abFxnn1ygJKGloukmG+fb6xvtnC6cLlwsG+jb5x7lo+QlJJ8l3KbdZuRmaybpqZxn5aggadwpW+gb55vnXCfcJZwkHeMdoh/iJGIsYyzmXGWcIxwjW98b3VvbHxnfWKBYm9nb29vdm93cHNwdIt4dXR3b3Bmh2R5YHBdcFdvUm9UcFVwV3BWcFdxVYdTmFOZUqRSmFVxTIlHkUeJRolClECTPZI7ijmCOXk5cjWDNIoykTOBMYAsliuOKo8plSmOKa4upDKZNZM0lTSlN6A6oTywQpJBnUSPRJRGpUyXVnBYfVqJWahZv1vYZqpspHWHd6V9moCsg7yQcZNxjIOLhouWi6SQmpZwk3CNcIxwf355n3m8friEs4qolm+jcKNwlXqTb4ZvgG9zb2lvXm9SfEqUR4pBk0CDOKc4iDObOX5BcUOFR5NHxlKIZG9pcG5wcIh3cXBwZZFil2N/Xn1bcFJwTHBEe0BwO3Ayly+/N5k9hEJ9RoZFwUrJV31mb21wcXx1gYJwinGDcHqLdohwmG2hcI53b3RvcG90b3Gldp6CcIZwgG97b3pwgW+Eb4hvhYiOco+dmHihcKBwmm+Yb5BvjnCPhpR/lZGXgJh8loeUlZR+lG+Wb5WUm4mfl5+yobmnmqyFr3GlpqLBpcipq6xxp3GpdK5ws3CucKZvnG+ScI1viG+BcH5we4F+fYFxgnGBcYFxenZ1l3C1c7Z2v36afpeEcX5wcnhwcW2NbnFrcGRvX29QgUuMT5NRoV5wW3dlb2dwYnFfcFaHVXVVgFh3VaZanVqtX5tjnG1xapxrlGibaXFicFqNV4xUnFaOVIdRmFKeVK5Zp12qYZNeoF7AY8VtoXd/f3qHhIbKk46Yi6RvrXCslbNwqnKgb5OakoCMkI1/kIaPs5iEl6CYipxwo3CZgp5vlm+Vb5J2km+Vb5VviJKCpoCkgLCGnY9yk3CPb4SCgHF0gm2KZ4JgmFqcWZtZj1uNY29tb25vcW90cHZxbnBmcF1vVHBQb0pwSXFKf0uES3RMe0+DVINXklePV3FQhlBwTXBIcEhxSHZGlkh0RH5DcEBwPHQ2jTKXMqU1kDSKNXkyfC+NK5UrkiqULIsukS6iMac0njeQOI04mzucPpI9nT6XP55BpkSxTJdQnlaQXnddrGC7ZqptmXKfd5l4u4CggrKMfY9yiJCHkYmAhqyKo41whY2Gd4VwgXB4lnumfMWCtY1/mm+meZ5vj2+Fb3Rva31nb15vUpBNkEedRn4/q0J4PH43gDGYLsIy1EGDSXZNjFOTXHNcpGGha29ycGyGaXxofGZ/ZXBacFVwS4RKcEZwOYQ1iDafMuY9s0SXS4ZH203UWKNiiG5ve3B+cIOIgHB7cHaBeHBslWisbIJtcGqJaIJkv2m5c4WEcH5vdW9ub2uQbHVtmXOae4yHb4x5l2+hcJtvjnePb4pwg6eFvIymj5iQqpdxj5yTcoqtiaGLlI2sk6WhcKORo4+fv6SqrH2zca57sHGscaV7nZyglKJwpW+hb6Bvl2+Ob4J7fI13l3Z3dJJ3m359f5iEcXyLdqx6knqJe5CBfYNxfXB3b3Jza49nmGiTbHBbb1GMVm9Ki0SoRcNQf1VwULpVnVa6WKFWh06nSq1NrlCuU7pWw12xYqlpk22kdnB1cG5wZ3dicFiSVZFUmVWjV45TplSqVrBYvly/YplgsWDHY85qwHSVe4GMb4+OkamWqZ2apnipi6txpXCZb4+TiKuDsoK/iKuKvJSDl3CUfI+ZknCUcZBvjW+Kb4tvg29+b4dvhXF/ln2OereGc45wioSIcIF0eXByem1yZXFZqFSoUqhSolSiWJRclly+YqxtcG6FbHBfb1ZvTI5FnUClP6RDjUSbQpxAvkTGTKFYcFtxUnBLhEpwQ3BAcj2QQZNFlk1xSXtHeENwPXg2mTOhM6w4hzd5M5czjjGQLpktlyyPKZ0ppSuqLrMzpDWHM5w1kjaiOJ45nTqaO589oz+2Ra1KrlSHWJxfj2C0Z6pvhnGkc7Z6noN2gbOGoYpwhIuFjYpxiIOHmIh6gY5/kIFwdJR3kHmrfMCEoo18mm+icZxvim92b2uNZKtjjmJvUXBInkSZRJRGgEV2QHA3cS+YLbIwxjivQ3xNcVhwXXFbjlyqX7pqf2+BaZVmnGeIZnBhcFRvSW8/oDqeN5QzsjbAPK1BsUasTZxOu1W0XLFism2Qd3h/cYJ8enlynXCSbnpph2aOaXFkkGOkYZpgwWeocHZ6cHZva35lnmShZJhmtWyrcLl5l4N2jG+YcI15hK1/rYKPgLqFsJJxjMWN0pCNi5qNgoiWhaWDwoXXjbqdb6V5oZ6etqKqpoqrcKlwqYWocKB0mpaXv5qRl3+Vb5Jvj2+IcIFweX91hG+eb7lx0Hmpe7eBg32Qebl+moNwg3l+gXiId3BvjGuSbHFjpmC1ZHBWb0+IVG9EmUGcRZNMcE2EUJBUjVqNW4NYcE2qSr9MzVHLU9xZ1mDGa4pxhnSXfXN7cG9vZnthgFuWWJtWrle4WaNYq1iuW69frmGxY7dnnGmWacNs0XS8eruLb5ZxjrWSvpisnqumja5wn2+Wb410iX2Hg4O+ibOOiY6OjoWJqY9wjHqJlId2faB5o35vd4Fxo3OqfXl8fHxwdrV/iod2hYeHcHyFeXV1cGtwYXBbdVKdT6RPrFKrVKRUtVi5YJlng2twanBicFlvTW9CjDydO587rUGFPaM+wUO/Tn5YcVVwTXBEl0VwO444izehO6tBk0iAR4xHfUZxQXc6jzegN502nTWVNZg2jDOZMKQvmy2bLIkqkCmuLLYxqTKcMaAzljOiNqY5kzenOqA7oz6yRKZKnlChVadbo2OQaoRzcW+7ccZ3u36chHKHcYChfqWAnoOfg6uFooZ/f5p9gnlwbqVvuHLHerGFhI1vmnCbcJRvgG9xcmejYqpkimRvVG9Im0WeRpFHckR7QXA4fTKPL6Qxuja7PqVHhFBwVnBZiFyYXL9tcHJ7bYRmp2aSZnBfcFNvTG9BhT9xNKo1tzygQKtFo0e8T6ZZdF55Z3ZnqnCIdYaAcIRxd29ul2+Cb3FljWR2XothdmRwY4Vjp2ikcIJuk25wZJhij1+gXq5jp2a5bLJ0mHyFim+UcIxzh3+DeXqzfMmGoouhkZiYgJJ5i5OImoiUhqeF04jjkbadcqlxo6OilaR7pHOhd6CbpX2icJmYnH2deZpwkn2Mj4mIhJKEcHyMenVwrHGvccB3tX+UgaB/vH+qfrSElIdxfZV6i3dxbKdmtWqPbXFqcWxxYHBZb05vTW9BizybPq1AqUSsSa1PpFp7YHNXolDCTsdR012JYJtmkmuTdG93gHqXhHCCcHVvantjmF+WXKFbsV2sXbRds1+fYpZml2uCbnZyb3ZvdX51qn55g5KRcJODjrGSuZe3m7ipcadwmW+NgYeMg6mHlomcjZiLmouDi3WEp4Olg6KGeoF+eKh1onSAbbJtnnGmd5R4c3WBdK97mIJ5goOBe31zd3BwcGhwYXBWqVOYUKhQvVK/WJRYnlugXLVgn2GfZHdgcFVvSG9CeTqZOZ07qUCaQKhAxETAT4lVd1RwSnBDcz2ANpw1nTeZOag/mUKHQpBBjkN/QoJBez2YOpU4lTeMNZ04lDiGNZwznDCQLoorkCqqLLoxqzWbNYsynjOuN6c5qDiuO6I8oz67QrtJp0zCU7NbmWVvcnB4cXO5eaJ8knuJe5F+jn6mfbt+v4LDhrKJiIhxf5F7jHiCcZdvnXC+d6SHb49vnnCYeJBvg290b2qeZ5JnfWJvVItLsEifSntEikVxRHA8cDSWMqMzuDivQIhDlkt8T41RtlisY3RscG2RbZtveGtwYHZccFhwTG9BgjmVNKM0yT+NPNxHnEq4UK1XpF+HYp5jv2udcoqAcXxzdXBptGqnbXFocGBwV6NUxljGYpFloGe0baJtk2xwX6pdqGCKXr5lp2TXaNdwwXmghXCLe4p/hYl+p3rKfrN/1YqUmnCadpKck3CLkoivibuQnZOmnH+lcKpxq3GmcJ99m5aYm5qpo3GeepeYmJ2bcJtwj3yInIWZhYmDeXyVeJF1nnWxdM130Hy+hJuHk4hxhX2FdIOSgnR8dHVxbJdmomeJZnBihGZwWm9Sb0OKTm9AgDuKO54/jEGgRptTb2NvaHBbqlimWKtavmSOam9tiHVxfHCCcIRxinCEcHl1dG9ok2OWYp5ip2OnY7JmlGtvb290b3tvgm+Db4JwhXCJb5FwlHGSgZJyjr2SvJubooipcaNvkm+ImYeYh5aFs4yPjZKQcYqDjHGEj4GohKKBlX+Ke5l6fHGla7JqxnC0eXFyf2yqcaF4in2De5h8jXtwcIptgGtwY3BacFSHVoZVsVilWLFYul+PXqBdml6OY3BacFJwS3BAmj2oOrg8v0C7RahFtEm2UJtSfFBwSHA/iTmYNZ00rzebOKM7lzyNQXFAcD5/P4hAiEF3Pnc5jjWeNpY3mzmQO384hDSJMYotoS2qMK40oziSN402mzepO58+lz+RQJFDkUOgRqNIu0vFUrpbqWaJbnp3cXqEfIh7eneEdKV5jINwhoKCvImYjYGKdoCvgoF+iHmJdYZwmG/Mdb1+mYhvkm+UjpRwim96b3GMb3lrcGNwWoVXcFNwT3BGcz+FOZQ8cTlxN343kzmQPH44zUObS4xUfFmNXphjpGuGarxuoHJwZW9WdU97RaJBnTyhN7Q3zT+qQ65JmknGVYhXnl6IX69jsmXNdm9/cXeDdnFyhHNybYlncFyWVLpT1VnCYaRpg2qncnFtg2p4YplesmKhYcxoomq8bNR1vHu3hJOHo4qahqmBuoKyg62Groqvm3CacZdylnGRhI+ckKKWjpyHpXCkoad2p3CehJmTl5WYjJqYnnWdcZaVmHSTb42CjnqKiIh3go+Ed4B3fIB8gX6EgIaAn4C6iZCLcYJwenB+cYlwjXGFcHZwcnBpcGKGX41clF1+WXBMb0OLUW9BgDyCO3k3pTuvQpNSb2Bvb3BlfmVwZm9mmW56d298cHtzfZWDg4aSjIWLcIBveW9uhGqCaY1rhGuabJtugHlvhG+Db4pwjnGPcYl9h5GLgox5jHuJpoqrjMGVkaRwpYSjcJlvjpSKlo2NjYeLhoeziqKLgIaShoGDlIShiJeFmoORgYl8k3p2cp9uxHeScYRor2eyaM5wq3iHeIqAcHZwb3BqeGpwX3BWe1ONUrVZnlyjXqZer2KNY3FfcVejV5xccFJwSpFFmEGyQKxDrEerTJBNlE+eUIZMjkl6RnBCcD5zOY44iTiPOIM5ejl0OXA4cDiIO4c/cT2AOow5fTeLNpE3lzelOoU5hDaNNZQzkzOdNps3mzeiOKA5nDyjPqM/qz+rP65BuEeeSKFIuEvGUcJZqWZvbnB1cHpxd5JyoHCdcZBzlXpxhXCHfYmYi4iMcYV/goV/lH5xd4t2cXWYepB8p4ChiHmTcJRxkXCCb3lvdnBvcGdwYXZfcFtwUW9FcD56Npo1jDGbMKsznzSdNpIz3TjfQsBScVxyW7RguWiYb4puk21xZ3BbcFNwSotEmT3BQYM/sESiR6lJv0+qUbVUv1fSXcdoj2yZfnB5f3V/c39ycXBxcnFscGVwX3Zdm1+wY6xml2a1bHpohGeJY51iumPMaLpycHlvfm+Cc4WNiZSIw4+WjoiKkIuWkG+OkY+pkKaQn5R4koqUfpWKlp2dhZ+apYmjcZ9wonCbcJlwlnGWfZeCmXSYdJRwj2+GgISli36LcIF/e6eBiX5/d6N6i3m+gpaLcI1xjXCFb3pvc3B2gYBwfW95b3RvcHBmcF+FX39gcF9wWnBOcEZwSm9CcDuBOXA1qDiyPq1IeFlvbm9vcG5xb3BvgnSHenmEcX6PfX+AcYVwinCWcYpveW9zcHB4b4JydnKMdXd+b4dvjHaPcYt8ioOHi4WJgq2IdoKshLKIsouvjbqTo6JwpHGbgphzk3CMjY+Fk3KNl4m3jJWJhoZ/goJ+moGghpiNcYiHh3+CgH97eYR0sHigdHBppWmmar9xp3OMdHl1cG1wa3BkgWF6XnBVh1GgU7ZYtmZwanBnhWWOYXhbiFaXVJVUhVRzUnVPcEuHS3NKoU+UU4BThVNxTndHk0SJQIg9hzmaOJM0nTSJNXE1cTF6LowvkzGWNYs4jDp6N4Q0lDWXOI84nDqSOoo4kDifOo46fjiTOZg5lTmXOaU7pD6hQaVIgkWbRKdEu0irSqJKtU3FUr1ZpWCMaXBvb3Nwd3Fzg2+GaqRso2+md4SAcIh1hZ+LcYV8gKeGcX2AeYRzkHOVeIV6jnumgo+McJFxipGJcIJwfHBzeHJwZ3BhgF5wT29Ecj57NaMymDCWLqkynTSWNp43wj3ASX9VcF1xX4VikGlxbXdxgnFxbHBecFhvUm9GokeeSXBKe0qVS5pNtlOgVbJZtGCgZ4lsjXR0e3F5cHKFcXJsd2h9aHBtcGlxZnFkf2R/X6lgwWiQaYRlkWSlZL1mwW6VdXt9cIhvjW+QcJBwj5CSk5hwlnGTkpZ2mnCacJZ4k3aRh5CRjqmRnZKtlb6giaSSpnGdcJd1lW+Vb4xwkHCScJVwkoORcIpvgZt8sICph4WDdXuVdb57r4CCepF2n3bEfayJcIZve29xb2tvZ6Fvg3dwboFsb2WGZXBicF1wW3BXb1BvS49KfkN6Qo1AcDpwMZUyuDbAPLRGiFtva291cXCUdJF6cHqBfZOFcX9weXBzn3aAgG+Hb3pvb4ZqkWmcbaZxo3l6f2+Ib5Nwjo6NeoeWhKOGj4OUgqCIdISpiKyNmJCNkZ2Top5wnnCWhJVwj3uKjoiijKWUgpVxjoSLcoOZfpZ7mnuvfcGCsIS4i3+McYZ+hnCCcIB5fHBygGyibaFycW2ga5ptcGVwZHBgcF1wWnRWfVOoV7NbuGaDbHhudWxwaXBfc1acUp5QpE6rU5JThVJ4V3FSflSTVpRVhVJwS39FkUCWP3s+cztxOXQ2cDFwLXgrdCiTJ5wopSukLqAymTd6NYUymjKpNbA7kz2DOpE4nzmpO5g6nTuRPIU5nDijOqM6sD6cPrVGmEiOSJpJoEyoTatOslK4VrZdnF6RXpxjkW1wcHB0cHFxa4FpkGuob6Z1mINwg4GFcoRwh3GDjn+Fe4Z3fW+gb7F1nXibfZeHb4twjH6McYZwfHB0dm92aHBhcFpwUnBIcEJwOYU0hDNxL4kupzGoNa08m0V2TXBRdllwX3BfcF99bHBtinFxaohocGZwXW9Xb0+JVXBQcE6TTaJMzFO5WapdsWCtYsBntHJ4d3BunGuVa3Bjml6uXLVjhWChYnRflmGFXa1jnWScaIZoh2qUaq5yfXd5eouEcIxxjo2SlZV1mHGXkpqGmIiWpZx/oHGYhpORkIONkoq/jbyUc5VxmHChb6txo3CXfJJ1in6Hb4ZwhXCMcItwjnGLcIV2f396p4CChIOCc3t+d6h/g4ZxfXZ7cXx2gXB/b3pvcW9kgWB/Xrlqc25waJZmeV6eXoxfcFSAUXJJi0mFSYVGmkOhQnA6jzSjMZwytTa9PLNIb1tvbW93cHaQc7Z2koBxfnx8cHlwcXxulW2adXt6b3VvaY5ll2ataq5xonWvf4CLcJJxj4mLlYxxi3GIdIZxgZOCr4qGjJiOgYmojoyUcJZwmHCRhI+AiomFrIW7iMGPqJhxkXCKdoSIfpd8qHyzfrSAx4ani3OFkIOShn6HcYRxe3t2hXODbplqnWmcaYFkcF6AWYBYe1WNVoBTk1StV71fp2l1bnFwgG9xZ4VihV9yVptSpVCfVHFQgVJ7UoRTflVzW3FacVNwS3BClj6UPIo6gTeBNXAufCmJJo4jjiKWIpsjpiegK5cwfzVwN3E1hzKlNbE4rT1+O5A7jzucPZg9kDyRPIg7kzmjOqk8pD2fPrFCqESoR51IskysVnpWlF16YIJdg1ifWqBdlmNwZG9rcGxwaY1oiWazartzlnp9gHR+jHqYe5GEcIZxgnB3inKWcaJ2cXG5eKKAfYCohp2MhYhwf293cHBvYXJZglOBTYtKcURwOXg2cC2OLn0snTGSNno2pTyPSHBOb1VvVnBWcFiAYm9sb21wcXFmgmJ9YHBYflSKWnxXiFhxU49SslW4W6tgnWV1Y5tlrWqgdHBuemtwY4thf12JWMVermGTXZlcoF6cYJ1kimGtZKNktmqhb55xsXayeMaApoStiLeQhJVwlXGacJtxnHGZcZ12nnGXgZKOkHqLloyuknKQcIxwi4GRb6Bvn2+Zb5JvgH58d3xwfIWBb4Bwg3GFb4FwfHZ7fXtxfW+BcHxweHB4cH9we29xcHRwdG9wb3Bva29hd1uEWL1foWhwaY5ocWFwXHFUiU6RR55Cp0KnRplFs0qMRHo/cTWmM6Q0tTi8PrVHiVRvam9ycHpwd3FzeXNwenB4cHRwa4ZpimtybW9xb3JwZo1kl2aVZctts3pzfo2EfoxwkXCPcIdwgnCDf4GJfLR/wIeXi4OKh4eei3yJcI1wkXCOc4t7iJiKmIyXjJuNqJJ7ipyIkYSTgZ+Ck4ObhKiImomGhpGFgIGUg3d/kX6MfoV+cXl1dnBxcGxxZXBdiViSU5FSiVCRUIlPo1G6WKZicWd/Z3Bpb2pwaXBlcWVxYXBbeVZwTIRInE5zTnlNiEyUUXBScFFwTXBIcENwPnE8cTdwMXAphyWHIokgiR+KH5QgoiOoKJMriiuZMJE0jjOoNLE4oTqMOo07kTqhPJ48lDuSOpw8ijuQO5c9iTyhQJNDkkWMRpZGtUq5VIlfcGF9XYFZiliPWYdagVqIXIhhfGGcanFmrWmgaNFwrnaad617e3aYdpV7dn9wgnF+cHZ7dXFsoGvVdZt7k3+IhXyLcY1wfG9yb2tvYHBYcFNwTHBDkEFxOnEyfyuYLHUooCyXLK0zlTaiQG9Db0dvSm9Mb0+AV29eb2RvaXBkc157WI5WhVh2VJVVhlOJUp9WoVmcVsFdil2TYJFjl2l6bnBog2dwYndicWBxX3hjeWdxYoxgnmClYpBhoGDAaIpnqWqubMN1mXecfX+DdYSQjHCNcIlvjG+Ob5FvkG+OdZRvmXCXcJCBjIaJmIyJjHCCjICfga+FoJJvj2+Ib4Jvd5lymHGedJ53iHl7eHF3b3VveXB3cnVwcG9xb3FvboBtiHJvbW9mb2lvZG9jb2BvXm9ccFWQU7xZrGRwZoVncWNwWnBSgEyWR59CrkK2SIhIiUaRQ5NDcDuWNqk3sTq8QLhHo1NvZW9tcGtwcW9tdWuQbnFycGpxZoFkhWGUYYRncGl4aHRne2WSY8BrmXhwgnOGcIJviG+Db4Bve35/gX+MfLyAv4iXh5eGjIhwg3GAe4JvhW+HcIV+hn2KeZBxjXGPcJJxkHGMgIt8inWJgYp+jHGLcYeCiHGIcYNxgH1+i3q0fat9nn5xeXBwcGtwZHBecFaCUYlNikuSSplKqk6xV4hmcGJ2Wptbb1tvX3BhdV6eX4Bbe1NwSJlDokeLR4RFiEtxSXBJb0dvRG9CcDqBNoUziDNwL3AniiOPH48dkx2NHJYenyGUIagjqiWrKagwkDeANKI1qziINpg5mjuNPYs8kDqYPJU9gjuJOZM6izuaPY8+oEONRKBIoEqzUZRdcGBxXH9Zh1aVVohUklKiVKVWwlyuZJlqk26TcKV0lnG8dMV6dHOMcZ5zl3SqeYh4dHN3bYltjW2zcqt3lXmTf4iGcIVwfm9yb2hvXX1WmFKMUHFFeUBwN4MzdCqXJ5MmmyeuK6cxlzhwNH44bzZvPXBCcEZ0TW9Ob1dvZm9mcVxzUqpOsFKcUJZOo1KBTsFXlVp+VZ1ZhFiXW41gf2JxYIdfrmGNX3BYhFWMWI5Zpl6iY5doe2h1ZX5lgWO2aKZqm26NcnV0dXOReIZ6h4B5hHCAb3p6gW+Eb4dvhXCEm4t1j3KScI19iI6HkIl1hXB9kHuefqKAsIxwiHCCcHiHcKtukWqnbqJyj2+ib4Jremh/bm9scGpvZ3Bib2dvY29jb2VvYG9fb1xvVm9Vb1F+UJZTh1GNUK1TtVyKY3BjcFx8XHFYcFCGToRLgEeSSJRKckR7RKNIcUCDPKY8sD3AQ7lJqlN6ZW9scWV/YJJkh2SgaIZogWV4YYZdl1mtWaFfcGFwY39ljWSbYsFlwXRvgXB+b3lvd29yb3BvdXF8cHx1fZuCoIqFjHyHcH2Heop6e3aBdnl6f4FwgXWGcYlwhICGcIlwjHCMeot9i3GIcoV5h3CFcIBwfnCAcHuIe4p+kH+whH2BcnqBdXpxcWlxYHBXj1R/UXBKg0eTRplGskusVXhicGFwVZRSkFGeU6Nbf2FxY3FddldwTXFId0ZxQYs/k0B9PIs9cT1wOYc3jzd8MpEviyyMK3wpcCR8Ho4clhuUG5McmByeHqYfqyOqJ60spzGdNJU0lzWTNJo2lTiROY87jDuOPIg9eTt+OI83mjmjO6A+nEChQqdGpUqmTqJUj1t0Wn5YfVWEUpJQh02kULBTw1uiYaJnmG6Nc4t1oHS2eZN3gnCabZlunm+wdJNxi291aJptiHCIcJh0i3OceIJ9cHtwd3BycGhwYYZedlaJUIlMckGJPXEzhCuhJ5kmnCasKLcuojCSLJ8soyurL4swsTt6RG9Eb1BvVm9gcGBxXHBVfVV1U3dNok6dTrNXg1pxU49Uj1CyVpBZhVqSWLdfnmRyW3FSn1CdUbpWs1upXb9jqWh3YplgtmapaK1pkWqOaphqo2uzbbxyqHiPeXBzdXV3cJlzi3pvgHB/koSJiXmInI5xiIqFjYRxe555onmve8GCo4t7h3KDcHhwb4xsfWWna5NtlGqhaoVjomCjZHBejV5vW29Yb1J4UI5QlFJ5T5ZPo1F3T3tLiEyASqNPfk2ZT6xUqVqHWI9ZcFhwWXFVg1dxUXxOf0icR6dKcUNzRaFIf0KdRIxBq0HJRsZMuVaQYXFjhF+DXI1cn1y0X7dliGKAXJFYm1WdU6dTqleaXoNmcWOWZpxlpnBwbm9qb2WJY4Vjj2eMbIJycXOZeY2Db5NwjYCHb3mAc5twpG+WbphwrnKteZB8iH9wf3CAcIBwg3CGb4dvhm+Db4BvfHB4b3hvdXB1cHZ0d317d4B6hXd+fniQdnFxc2dwW3JTjU6US4ZIeUSEQ51Es0ubT5Bab1pwUYpPhEyfTrFYcleMXXpccFZwUHBEeT+FPYM6mDmUNaY1kjSRNYAznTOdMpQukSqQJpIkiCCLHZQbkxqXGpAalhucHaEfriG3JbUsoTCWM5IzkzOZNJI1ijWXN4k4kTqEOYg6gTt2Onw4kzmdO6Y9oUGVQp9EpkevTaVQp1ShVolVf1GIT5ROk06VUKVStletXKtkmmyGc3V3hHqOe4J3c3N4b4lsm3CEb5dwcWmOZoxoj2ufcXxsqWu7dIFzdHF1cnBvfmt/ZYtifl1yWHBPh0pvPIQ0oS+cK5MnoyaxJ8YsszF9KpInpCiiKKIpuizBMp49cEN2SnFVb1twXHZWh1KRUohNqlGJTbdUm1dxUIxShVCWUZtSmlSzVsVhhGpxW3hTm1KVUq5WrFyeXMZkq2eNY5lgvGO/a4BlnGaRZaJnp2qta8NxsHOWcIZrkmqraqtrsG+jd315lX6OgJyBt4uHjHGLcIJzfJF+jn+Zf7iHloxxhXSBcHtwcYlsj2ibZ6xrlWmUZ4Rlcl+GXHZZcFGOTpBMkUqTSaZJqkudS5dKokmWSY1GkESdRahIrEm+UZ5VmVh3U4lNnk6dUYtVdlKBT4pLn0yHTXtLcUR6SIZGlkeaSYxLh0ukTq1WklqaXqVkcVt/V4tXqFqvYKNnfWF5XINdcVlwUJtPrVSBWnFecGCAZH9mcWZwY3BjgF2tW6pcrmGeZJ9ooGymdIaCb41wjnGHb3pvcIhsmGqeaqFuqHOUc6JyrHdwdnBydndve293b3Nvc29yb3RvcG9rb2pvb3BvcW+HcXp2cXxwgHB8c3mQd3Byb2NvWXBShE2JSIJFiEKLQaFDsUtzS3BMb05wTn5Kj0qeUYBSgFVyWXBVcE56SYBDhzyaN5w1mTWPM4wxkTCPMYM0ezV1NXszcSyNKYUlgyCIHY0bkRqTGpEakBucHaQgrCSwKKsujS2aMJYxnzOaNZA1hjWNNoY1kzWbM6E2kjaQOHs3mDemOrE9rUCeQK1CrEW6SrVNs1C1VnFQkk6STJtMoE2dTq5Tk1K9Wp9fnGSia5V2cHqFenN1eG6fcnhtl22Wbotucml+Zodko2iWb3Fwcm5xcHBvcGmTZ5xplGyBaohofWd+Ym9Yb1FvRW8/bzpvMngskiyPKrYtvTCQLoMqiiejJ54omCewKrU0eT1vRm9Lb1ZvW3ZaeVaNVI9SnVKWUKxUhFVwS5tNm02wUZRQvFefWbpeuGeDYHJYllSXUqFTxFqrX6NisWiCaHFnf2pxZ4plmGiGZL9qnm2obr90k3VxbHtml2eYaZBqnm2ScY5xr3ape6CBmIh+iHB+lH2RgHh9oYGegriFsopxgnp7hnWWdnFspmqVaZlqlmqSZ4xkgF1wVntRhkuSR59GoEiIR5JKeEmISnlJf0aKRoFCkUGnQ71Lmk2qUKlToFZxUXxKmUmjS7FSiVGTTaBNl0uNSoRIcEB8R5tJmEe5TJ1Om1R7WXtYrGGFYpVfcFaeVJRUqVe2XaJkcWFwWXBUgFZxTp5NmU9+UXFVcF1vX3BfcF5wXXNffF5/XYxclFqyXbFjmmaqbJt4b4ZvjHGFcHtvcIVrj2ikab9usHKgc4NwknBzbXpon21wbm9kb19vYG9hb19vXW9eb15vZW9oeWqLaIprenFvcG93cHpxeXBub2VvV3ZRhUyOSYhGhkWLRIxFiESPQpFDiEWESJNJikeoSZ9Kmk53UHBUcE51SIhDhz6LO4I4ezZ5MJMtjCuOK4grey5wMHszeDFyLHAmhCJ/HYkbjhqRGpYbkBugHq0htCepKqcuky2cLqExoDKaM5szljOPM5s0kzWTNJczjzOUM440ljemO6U/oEGfQqVFoUW0SbdPo1GgVHVPj06aTZdLqk2oUJxSolKxVMhZymGwaol0cHaPdX10cW2ocZNzfXB/bndrc2SOZIdli2d4aHBpcGNwZXBkcGtwaIBjpGWVanJudW12ZXBdc1hvU29Mb0JvOHAzcCuYLZ8ymDOKMocsoyyOLHMogSaQJ6Erly2jN28/b0xvV3BYgVtyWI5XlVaaVYJTcUyCSJZLkU2fTrRRwlerXKhhpGiBY39djFmQVpdUq1bAXahhq2OiYpBhkmGZYphjsGmXaqZwmHWDeH95cXB0aYlohWiQaYJomGe2bJpsuHKxeZ9+n4WFg3x8lHxxfnF7pH+nhJiGmIZxf3F4kHSYdY1zhGydaqJqpWuVanFlcFlwUJFLkUeNRY5Eo0aUSXFFi0Z2Q5JDiUKmRo5Ej0OlRrZKt1GaUplRrFdyUYtLmki0ScxOwFWIVHlRc0qORJ5Ff0CHSahOhkubTapPvVWmWaZeoWGtZ3FeeVl/VX5SqlW1XZZecVZ/T51NnFF+U3FNcEiBRpJMcU9vVnBUc1NyV3FacFxzX3teg156W6hcuGSZaJlxcIBvhXCEcHlvcZJrpmuwbq5xonKWcnlqm2mHZn9jl2RwYm9XflKLUYdSjFKUUphTjlKlVqddf2dxYY9hpGORa29vb3FveHFvcGFvWI1Uj06ZSaZHoEiOSHJDhD6aO6k9qz+sRKJHoUmNR5BGi0Z/RXBGb0xwSnFEgT+EOoo2ijR3LoorgyeQJJkklyWYKJ0qnjCILncpcCN4HogblBuSG5obnB2tIaslqymrK7EvkzCQMYgyjTKXMpUymTOUNJE1iDOXNI4xkDCUL5YwnzOsN7I9okGbRYxIhUiRSqFOlFCWUZNRl1SJU4VQlFCfUK5UrFidWrBcx2O0a5hygnZxcn9vjW2gco5yinJxbHVllWKHX5Ngk2CMXJBccleVV5NWqlyVaHFkhmKJYopocG5xbnFlcGJwWm9Pb0dvOW8xhSuVKqcurjKhNJc4cDJwJ5EklyWFJJQkpia6K782h0NwTnBVelWhWZJZpFmHVnFPeUakQq5KjEm4TMRTr1uLXYFhcWNwY4FkfGFxW4tYk1i0Xathq2h3Z3Fhdl+TYpJln2itbpZwpHOKdIRyhm6GaZlpmWuCZqdnr2qoaLtsum/Ed6GAgIVxfXZ9cHd0dJx4n3yhgpeCmoZxfXV3iXWLdJh1jXZxc3lyeHFxa3BicFxwVHBLkEeRRpNFrUaXRoFEfkCJP5Y/oUKzSZhIk0eoRspOqVC0UqBRtlWfV3JQmU6iUapUqFSbVXlPg0uFRopClUOWR5pNjkujTqZRsFWzXZJifWWQZnFffVawU6pSvla8XIRacFRwS5NMkEyLTXBEhD+iPq4/s0KiSoBKm0maTJZQhldxXHBbiVmYWqBbp2CTZotsc3dvfm+EcXx8eHxyk3OGcZ5wnnCQcXFrcGR8YH9gclx5WXBSg0yfSqBNm02iT5FPj0y0Tr5Tnl1wXXNcm1ysW6Rdl2KIcG9ycWtvX3FZh1OST59NkkyLSIhCnD2rO7U8vj+7Qb1HqEiHRI4/lkFyPXA7b0BvQXBEcD6COY04gTZwLIoojiZ9IoohiiGUI6kmtC6WL4ArcCZwHo0cmBycHKIdpx62IrUpoyurLLMvki6bL5AtoC+gMJgwoTKTM4kzkDKXMpYxiC6RLpcvmjGrNbE7nD6eQJNDjkWERpVJnE6XUZtTl1aBVZNViVKnU7dYplyfYo9jqWa1bZ9ynXN8bpZtkWqobZZxcXB7bXBldmF+W5haoF15WndWfFSKUKFSolp3Y3BlcF9xWaRdkWZvb3FmgGKHX29Qb0dvP28zkC6dK6kswTKyNqk8cTVwKogklyKTIZYgniG+JsQvpjtwR29WcFeAWJpckVt0V3BNf0SrQbFEtE2QUolSr1iBVpRafl1xXophmGV0YIRckVqpW8JlimOJY3FdjF6CW7xgs2qGcXFwjXGEcIxvmmyZabZtl2mna51ro2+abqlurnDAd66AgX5wcrN0e26dbbN0l3t+gICBloF7fnB4enWEdI50l3WCc3twdHBwbHBlcGFwV3BNmEmVSJ1LikqERYtBlT+WP5k/qEG9SZlNik2YTLdSplKxULxVlFiHWHhTo1OcUrhXnVeAVXNPhkuQR5FDuEWtQqJKhEuKTo5PqFeHWo5cjF5/Y3llcV95WZpecV9xWnBWcE54SZJMg09xSXBBeTqeOa07qD2zRY9GjkOlRalIo0+IVnBYiViVVrVbmlqqW8ljtW6CdW+AcINxeod2h3V+dHxyf22BbnBob2JvWIVWdFZxUnFPdEuJSphOjU+IUXFScVF3UnVSdlRwVnZacV9yWJtVtlm1ZHpvcHRxZ3BhcFxwWHZTiFCMTXtIhUZ2QZlAt0acSI9LcUlwQ3A+cTh7NnAxgDNvOHA7dTqKP3E9cTR1LYopjSaHIpIglSCgIrklwS2eMXEqfiZ9IoMfkR6eHaYfqyG0JqYqqS2kL5sumy+QL44uki+ULp4unS+XMI0ykDSAMoowly6ULpsvnzGjNag5nzycPZE+kECOQppErEmnT5dTiVOMVJtYiliXWK5brV67Y6dlsGixbZVzcXN2cXFufWyBaZFnpGqLbHFkh12eW5JYmVl0U5BRh0+KTZVOpFGbWW9ecFh0UrJUuF5+ZXBncGd4ZXBZb09vQW86fzWIMaAwsjWcNLg4pTxwM28ofyKXIZIfpyC9JcAryDahRHBLcFRwVY9ZjV2KW3BRb0aaQqhFrUqJS51RjlR5UZFQpVaBWodboF+oZX5jfF6SXbBkemCEX3ddf1uQW6let2l0aIRsg22gb6VzjXGRbbVxk3CFcXxsom6uca5ysnWxe4l9cHhwc4BwcGmaaqJxg3d2fXCBe4Nxe3hzlnSLc49xoXVyc3BqhmaDZJJlg2FwWXtUfU6JTX9JlU1xR5RFkUOHQIxAlECmRZdHsFJwU5JUnlaXWHxWf1SUVZxXoFmRVadWo1aTVnlRhVB4TJNKpE9/Q6pJcUeIRrFLq1GbU6NUqVanWqdigGRyZHFcdleCU3pOhUqMR5pGoEeHRXhAfzmYOKc5tj6mRnFChECWP65Bu0XBTKtVf1ahWo1ahFihWcBhpWedcHp4cIFxe3B3cHN1cntxcGpzY29bb1R3U3hNjUyLS4pKiUuLS49MjEuBSXtHe0pwTXBKhUiMToNSelpwW4dXnFfAXaZkkWaTZXBeg1uLWoFbcVVzT4dOcEaSQ51DrkiGR3FDcD9wO3A3cDCMLI8qmSuKMXA3cDaAOXU3fjZ7NXAufCehJJ8iriK2JbIqrzCML3EnlSSHIZIgkh+gH6shsiSqJ6Upry2cL5EtnS2dL48tly6TLpgvji6XLpUwlTKMMocxkDGNMJUyjDSINaE4ojuYPJA7mz2hQJ9CsEazTJxPklCTUqRXh1alWpVfcmJzZ3FpcWl5aZFse2xwa3BqcGhwZYxngGaIaHlocWKAYHBZhVZ4UYFOeEx9S4JLkU2PUYBVcFNxUoRSn1l+XHBdcGJwaHFhcFRvS28/eziUOYM2kzSeNbQ6pD5xNnAqfSOYIJ4hmyKpJcIpzTWNQ3BLcE56TqdUlF1xXXFVcE51S3dKcUWJR5xMkk+CS5xMkVCMVYJYll6KZ3FlhWSAYIZgeVqLW3NbcVp3W4degGNwX6Fkm2yBcXhyfHNxdXFyknCZcJduqG+6dad6dnhxeHBzcHRwcXBrhGiLanNscW5xeG99cH1wfnB3enWPdI9ykXJxapBlmmOJYZtkmGN3XnlYdlNxTndFmkd/SHdJcUZ4Qns9kz2gQJtEoUuEVHFSk1OUVYxSkVGpVqJbjl6BW4xalVt2WHFTclFxUXFQkFR/RXBEcER7RZ9LklCNVYJUiVWcWaJelWJ3XYBadFdwUXtMiUibSY5KfkaEQ4FAeTyJOKc8mj2QPow9jT2TPqdAvkPITKdUg1l7WHFWhViMW5hdr2SWa4Z5cHd1c31ve291bntrcGRwXHJWcE2QSZVFpUaSRJ1Fmkl8SnpKdEaJQJ8+okCdQ4lEiUCpQrpLjFZvXHBalVmlXKxgm2KQYnRchliPV3ZWcFJwUnFOcU1xRpJFlkdxQnA6fjd1MnotgSmVJ48mjieHJ5ksgTF8M3sxlzWDNYQxhzB3KpInqSiiKpgsli2JKYwllyOSJIIijiGcIaslniWvKKMqoi2iL4otoy6hMIsuli+WMYMvhi6KLZQvkjJ6MYEwijGIMIIwhzCUMqA5jDqbOqE7oz2ePqtCrUaoSaNKo0yhUYdTgldxWXFadF1wX3Bgd2GOZIZljGdwZHtjdmNwYntfnF+gY3pflGNyYXFbcFZwTopKhkiDR4FGmEefSpVMekx6T3FQh1GXU4JTgVZvW29bcFxwVnBLb0JvPn44mzWlNb06sD5zOnAycCeKIqIgqCHBJrgvjzhvQXBJcEiOSLVRiFhwWHFShU9wSndEgkCXQbRFsEuPSI1FoUa3TK1WfFqLYXxkjWR8YnFbfFh0VXJUc1VzV4JZf1pwWKhifWlwam9rb2pwbXx0cXGfc5h1kHWKdJB1cW97bG9pcGhwZ3BpcGdwY3Bje2SDaW9yb3RvdHB1cHdxdoFzj3CDaKFniWKjYLJli2R2XXBUdVByTHBCkD+jP6E/n0JzQnE9eTqLOqg/okh+TnNOmFCVUo1TllSgV6Zao12TXoNdcVtwVXBOc0mISY5NhFJ1PXY7lTuoP6hJf0yPU3dPoFKfVphZol2UWo9VklGQT4tMjkuBR49GjkZ6QYM+fTmSO3s7gjefOJo6lTuiPqlDqUijUIBSkFRzT5tOoE+7VbhdmWGqaYpwgnGFbJRqh2mGanhocGFwW3BQcEiNRJVBmkCbQo9BmEKTRIRDhkRwP4k7nDycPpA9ljuoPL9BvEqMU3BccF18Wpxcll96YXFfcFpwUXVLjkiIR4RJgkxxSXFHcUF3O384eDNwLIInkSSZIZQgmCCcIKojqCiiLJMsny2iM4w0ezCQL5IukC6MKpsqlyqIJ4ollCSTJI0jkiOYJKcmpyimK5otkS2bMYYwlDCaMYoxkzGFMIMtkiyWLJstky6FLY4tky2OLJArkiucLa40mzmVOqI8nj6WPqhCnEShSItGn0mWTIxOhU+BT4tPoVOTV4lag155YHtfjmJxXY9dgFyBXXZdgV2VX4Bcll6SYXFXf1KIToVKg0WOQpJCkUCzRZlGhEKnRKNJnE2SSqRPd0uQUHBPcFJwUHZScUtwRnBBcTuNObE9mj17N4Y2cDBwKYolqSS2KqQswDOtPYNDe0OcRaZLllGHVXBQeUqMRoZCg0CaQq5Jk0uBR35ClEG5RMhNqVWVXIligWGCX3BYcU+cS6BNgU9zU3FUclCSVY5ecFxwXG9aiF6UZnlycHGEd3x6cXdxcnxycGlvYn9id2BzX3NecVxyWoxak1yVX29jb2tva29ucHFwc392f3GKa6JqjWiFZ4NmcWFwV29OiUx2Rn9CezyTPJw8mDuQOpI6djaPNqc5sUKOSHtNfk6LT5hSoFahWpFdi155XXBWcE9wTXBJcEOTRJBHiktwNpI1oTiiOrdBo0eYT3NNl06cUZ5bcFyDXndZgVKYUXxPfUuCRo5BmEGFPY07dzaONZs2jDSnN546jzqhPLlCqEelSblPjlBxTYVMoVCmVK1bo2CebXBydW6DaoBnhGWHZH1kcF9wWHBNfEaaQ5I/kj6YPpc9njyfPpc8nzuVO507kTqSPIs6jjmWO6Q9t0WXTnpSflpwWn9XoViWWnRXcFJ0TH5GlEKbQKBCqUaWSHFAizuZO3w3cC+IKZYllSOPIJ4emx6dHp0fqyKwJLIpnCqiLZgxgTCKL6IwnTGHLpEsiCqFJo8llySfJZMllyaUJ54pmyqaLoMueS2EL4kxejGIMYkyhTKAL4YujCyNK5crlCuOLIsqkyqSKZUomSmjK6kvrTWfN6E7jz2JP4VAj0KHQpZEjUSbSIlIhEecR6ZItEuvUZNVgFeCV5NZk1qKWYFWlFWYVJ5VpFqfXXdaj1yeYXFZeVGbTZxMeUaIQJg+lEGTQ5BAlzyxQKpDtUiZR45IgUaRSHlJeUl1SHtKh0qVTXFGcD6cQIs7qTyMOIo2iDN9LosslyqoLKgtwjaZOp0+pkOXRKVJo06UTo5Mk0iORYZBiT6oQL1JiktxQZ49pz+1QctIv1OSW3pgfV9yXXBXcE2DR5hGkkaJRYhKcUuJTo5XcFRwUYZToFigYnBscG1zdHB0cHFwbW9nb1+GXJBalFqCWX9XhlWOVJlTnVWZVY9YjF13Ym9lfGtxcHNzcHVxcXltfmmEZ4RlcFxwUnFKl0h9RXE/ez56PYE9iDqTO345dzSSNK03tD2iQ45HkkuRS7FQqFWjWJFZgVlwVm9Pb0lwRXBDcECIPaY+pEKJMqMzrzW2O6o+skOiR55NfUmaSrNUelh/W4BbcVVxT3xOcU5xSHFCgT2NOoo5dTSVNaA4iDapOKE7iTuWPLpDoEejSblPgEqLSJNJqEy4U6xanWRwbXBuhmmTZodijmJ9YHFdcFhwVnVVcExzRYtAlj2XPZo9mDymQHQ9gjqQOaI8kjmeOaA7hzmPOag9qUKaRptPd1JwWHBYcVOZUahTkVRxTHxFmEKWP7JCtkaZRYI/nDunOos3fzN5LIwmliOUIqEhmiCWHqcfqSGmI54lpiehKZMqoC+TM4gxojKTMY0weiuJKJQnnCiWKIsnkip6KI4pliqLKooolCmNKo0qlSugLZsvkDCML4YtkSuaKpopnyqOK4kpkCiRJ5smnieoKqQunjGhNJU1oTefOo48jz2IPaFBjkCcQ4ZCkkKcQ6JGnEiqS55No06mT7JUmFKiU5lRl1GNUZxSrliVV5VUsFe2YYNfcFZ8U3ROckeCQZQ9lDuvPq5BgD6gQY5EgEdxQ4NChUCWQoRDfkGSQJdFjUecTnpNcUlwRYVDcj2TPH08czaSNXc0fTR7MZswsjeeOqg7rj60Q6tHr0yjUIlPekmKRY9BmT+fQqFGikeBQpZCj0C6Q8JKslSFW3hdhVePVnxVcFBwRnQ/mz6gPZw/nkOVRqFLcEuLSaRLtlGqXW9icGZ9a29ob2RxXn5ai1iXV5VYgFSMUZZQmk+ZTp1On0+aT5xRoVScWJxej2SAZn1ll25wbJZrkGl/aHFkcFpwVHBOcEdwQXU7gziMOYc5jDuNPHQ5gzaJNK44sDuuPq5GhEehSbpOsVSfVZJTh1RwS29EgECHPJE7kzuQO408iTx9M7E0qDWzPJRAgEKPRJtHi0aXSKBMolGWU6JUi1JwS35Fj0R9QoFDcTyDOX83hzaSOJc2sjyDOZ87kTuaPLtAv0mcT4pOjUmZR5dIrErEUL9WumKAZ35qh2twYoRdmV55W3BVcE99TpZRj1RxTnBDkT+ePp49nD6hPpk9hTuVO6A9mj2iO7c8pTqiO6A8oD22RJpJh0qITnBQcFOCU5hUhlCRTZFLhkWbQrRFqUiCSHVHcUN3P3Q5gDSBLpUrhSabJZokkSOII4gleCSHIacitieiJp8noyunMJszoDaBNYE0cjB7LJMskSqTKYwnhyaNJpQnlieeJ5smnCeUKI0nmiehKaYrmi2PLpAujSyXKpkqlSmUKYwojieJJp0nnymTKp4tkC+WMZkxojSuOYo5izuNPJk+n0CWQYg/jD+TQaZFqUiqSaVKqEytTrRSoVC5UbJTmFKOUKJRt1acVpBVmleqXKFicVh1VHZPckaYQZs+mz+XPqo+oj+VPpI9mkF1P3k+eDyIPn09gj5xPnJDcEhwSXdJgExyTnFEgT+JOp08gTqCOYc5eDeNM6U0ozSzOKw8njy7QLhIlUqYTYpQcUp9RohEjUGXQKFCnESMQ5ZDm0aUSY9MoFGaWnBccVaGUJZPdUtwQ3A7kTmcN6c5pj2eQKVCkEOoRK9GwFCPWnBZmlyaXnpcg1uIWYtUmFSbVJBRk0+VTZFMl0yZS5ZKlUqWS5JNl1CTUqdWqFukXaBesGOna4Rshml6ZIRfcFiBVnBOcERwP3Y5iDWENYAzlDeJOnc3izl1Nps5oDyNPaM+v0HKTJNMuVScVXFPg0x0R3E9mjifNqE4iDlwOXA1cTNyOJQ2mDeRN5g8fj2TQJFClkSWQ69IqU2lUplVcVBwR4lCjz6TPpZAcjiYN4g1kjiWOo88izyDOJ45lzqtPb1DtkmoUJNShk6ESZhJqku+ULZXoV+CZ3BocWR3Xopbi1xwUnVNdkqFSZJLoU6MUHZLcUWVQqRBpz+2Q4pBiD6VP6E+sUCxQ59Dk0CYPp09oTy5QahDl0SVRolHmFBwU31TjFKLU3FPhkyGSolGkUOQQZVDcT2UPI08cTSRMYQtkC2BKYomjyGYIpEhnyWDI6wnoSmiK4kpoSunLq8yqDSSMpEykTN3L4cvfSyFKI4lkSSbJpAlmCaaJpcmlyaLJY4mkCaQJ5QnnSmVLJUveS96LIwqkCmXKYooiCeNJ5IokyiOKJcqli2VMJMxmzOoOIw2kjmVO5o9nz6nQY4+lj6ZQLBFqEqcS7FLuU+xU6lWolegWYxWlFSNUqFVp1iKU6FRtFTDW6FhcViJVYJRfkuRRZtEkEKWQpdBnUGIQnE8fjt9OX81ljWTN3k6cTd6NXw4cDxvP29FcEhwR4RGcT+XPok5njmTN5g4lTigN6Q4ljefOaI9izusP7JFk0aWRp5KfUiDRYlEikWBQplCo0WAQ45DnUSVRKxGwE6YV3BWi1d1U3BMfEh6QnA7iTiFNZ02nzijPJg8sUGlRKlIsFCJVIRRrlagVpdWmFeNWHtVjFWDUpRQnE6dUHxPg06JS5JJlEiSSI5JnEuYTqFSnVeVXnpieGKgaI9rg2l6ZnBdcFVyUHBGhkCOPnE2iDGMLpUtpC6xNIozlDOhN446hTewOcU+ukacTJRPn1VzTY9LfElwQnA+cDl5NnM1cCpvJ28ndyp6Oo84hTSUM5g1lDeYO5U/nEOdRaVJo06YUZBSe1BxSnpEi0GIP40/cTmNOIYzpzWyOIw5gziOOYs4mDmxP6ZIiU94UJVSik+TS51LpU2wULtUu1ucYIBhimB6Xndac1NwS4lGj0OcQ6RIjkixT5lUcU51SY5FqkeUR5BCpECuQrFDsEWzSJ9IjUWTRntBlD+hQKRBiz2kQJRDi0aETXBQelB6T4NPhE6CS3lGikKJP4o7kjuFOo44jDiCNIYwjTF1LnIpgCSUIp8isSWnKKAqoCyTK54snC6gL7Q1mzOaMZwxmTJ9LokrlSuGJ5EklySTJZAkjSaIJY4ljySMJIAkiySOJJEknSWbKJAqjCuIK5IqiymXKocohyeUKYUpjCeSJpkooiubL5kwpjSeNaE1mzauPJk9oj+pQY8/lz6cP7lDukmsTqRSmFSFWXFZcVqEV6JXmVWdVJxXlFiJWH9VpFmUXHFbcF1xWIVVhFJ6TnlKfUWXRpFId0KFPoA6fjd7NIYvnC+eMI8xdS90LYAscDJvNm86cEBwRHdBnUOIP5c7oTuOOoI3mjijPI46hziWOZQ7jjuQPaNBoEOVQ6VIfUWLQpxDiEGnR4lHeEOKQaFDpUOfQ7hHwE6fUopRi1NzT3BLcEVyQHM5kDaTNYs1jjaSOKE9mT+rQbhGs1F6TZtOoVKZUptRrVWhWXJViFOUU6JVjFRxTpVPjFGDUINLjkebR5ZIlUmdS6hNt1GvV5tZpV+QZI9qemaAY3BccFF8S4NFjUCKPXEzji6SLI4rlyyaLawwmjGgM5o3hjenPKZAqUWnS5VShFVxS3ZHd0NyPYQ7cDVwMHAnfCGRHo4dnR+jO3o3iTOeM5QwoTK2N6s8qEClRphIo06VUIhQg02HSoNFlUOHQXQ8gzebN503nDl/NoEzkDOZNo81pTayO7ZCpUqPUIVQplN7T41OmlGdU6NWqVicWZZblF2GXHhYcE9wSnhEjEKOQqZGk0XATplTkFCTUIBQclBwTI1JlEebSZtMjkuiT4xOik9wTHRGg0CYQYk/iTuSO5c8oD6kQ5tMc0mNSZpNfE2CS39GjUORQn09hTuKOow5kjiNOH80fzJxLnMphyabJ58ooymoK5UroiunLK0uoy+sM6U2ijV/M4IwkDGBLYErgiiJJYwkjCOMJIcihSGHIZUiiyGLIYgifSKBIY4ilCSSJY4mmCqLK4oriSqKKoYohCiEJ5MnmCiWJ5cnrCmrLo4wnzKkNaE1pzejOqU+lj+hQJtAkT+cP6dCtUmaT3tOlU+HT3xPmlWHWJpfcVuCWX5YhFh9V3tXcFdwVXBTcFV7WYFZhFaAUYlQd010R5xJcUJ8O5c5gDSDMIguiSqjLIspjCWZIqkiniWFKIkueDpvP3BDcESBQ35AiD19OYg4hjifPI86jjikOos6fzemO54+p0R/RI5GjEhxQo5CjkC2R5ZJcUSRRJZGnES6SLROmlB5S5tMj0yFSnlFd0F0O4E4eTSNMowxmzKZM7E6mT6iQ51FtU2GTYxMmk6oULFTp1aeWHdWiFShVp1Xd1KDTZVNmFCZU4hQhkqiSaBJn0myTKtOt0/NVaVWq1ipXp5kjmSHYnFbcFNzTXBEh0B8OngzjS6LKoYpkyqfK7EuqTCZMZ00jjWlO5g8tUSOSYdRcFJxSnBEcD2GOYI3cC9zKHYiiR2PGo0akxuVOoE4kTiUNo40kzahOaU7oT2rQqZGpkuhTY9NjkyFR5BHjESAP4M6ijiMN6c6jjWTNXEviS+VMaE1mTWcOK0+oElwUIdTlFOMUIhQnVSeVqVYmVaIVZBXkFuUXXBXcE2ISYlGiUSLRJtDlUWzTo1SlVaMVntTi1CPTpdNmU97UXpTeFKTVYFRjVCLTXlIeEGOP5M/gjqJOIQ5kTqdPqVEjUOXRoxJjUuITI1IhkaYRX5Ahz6KPIw7kDmTOIA0fS6DKoQpjCmiKqwumC6mLoYroC6qLp4vpzGpM54ziTCGL5Iuiy6TLXsogCeAI4AhiyGSIochfR5/HpEfkB+HHocegB6IH5EglCGSIpEkmSifK5MpkCiOJ5AnjiaMJ5UopCiWJ5woqiqcK4srpjCkNKQ2ozigOZk7oz6iQKNBlUGbQZdDo0WTR5tKk0qOSZBLmk+UVI9XlFmbWIRWfVaCUnpNgkp4S4hKlE6cVJNahFmPVZFTiFB5S4FIdUCOPYY5fDOKMIMteCiMKIokkyKJH5odoB6dH68ksi6INIc4kD+CQJhAizyFOoM3fTiaPJk7kzycOoo5gTmOOZg8pECdQJZDmkSJQodClEGlRaZGkUWQRJ5HqUiwTKpPjkyISYdIjEeMRI1DcD1yNoQ0gzGHMIUulzGZMaA2ozujQ4pHlkeXS5hOm1CZUqtWqleMVYdWnVegWoFWf1GMT45OkE6kU5tTklGMTptNlE2lT61RqlS2V5pWn1eWW5teoGKeY3BZcVR5T3FHcT51N4gygi59Kn0piSqgLqExqjOKMJYzhjOXN587oD2mQ5VKgE9xSXBBcDp/NYYzcS1wJH4fgxqJGI8XixeS'), columns=321,rows=110
const rockHeight=new Float32Array(rows*columns),snowHeight=new Float32Array(rows*columns)
for(let i=0;i<rockHeight.length;i++){
 rockHeight[i]=heights.charCodeAt(i*2)/11.8
 snowHeight[i]=rockHeight[i]+(heights.charCodeAt(i*2+1)-95)/110
}
for(const powder of [false,true]){
 const values=powder?snowHeight:rockHeight
 const sample=(i,j)=>values[max(0,min(109,j))*columns+max(0,min(320,i))]
 surface(320,109,(u,v)=>{
  const i=Math.round(u*320),j=Math.round(v*109),x=(u-.5)*145,z=v*53+30,H=sample(i,j)
  const dx=(sample(i+1,j)-sample(i-1,j))/.90625,dz=(sample(i,j+1)-sample(i,j-1))/.9725
  const ny=1/sqrt(1+dx*dx+dz*dz),drift=(dx*.88+dz*.38)*ny
  const crest=powder?clamp(1.68*(H-rockHeight[j*columns+i]))*max(0,drift)**2*.26:0
  const direct=clamp((.82*dx+.67+.29*dz)*ny)
  const cavity=clamp(.66+.16*(4*H-sample(i-3,j)-sample(i+3,j)-sample(i,j-3)-sample(i,j+3)))
  const bounce=powder?.087+.143*ny:.021+.071*ny
  const lit=(powder?.88:.28)*(.36+.64*cavity)*direct+bounce
  const shade=clamp(.38+.62*ease((H+.3)/9))
  const relief=powder?.034*(noise(.84*x,z*.57)-.5):.168*(noise(.84*x,z*.57)-.5)
  return [x+crest,(H+relief)*(.212+.72*ease(abs(x+2)/29)),z-crest*.34,[lit*.764*shade,.049+lit*.877*shade,.141+lit*.997*shade]]
 })
}
function shore(x){return 26.3-10.8*ease(abs(x)/17)+1.72*cos(.64*x)+.61*sin(x*1.7)}
function bank(x,z){
 const d=z-shore(x)
 return min(d*1.37,.198+.096*d+.086*sin(x*2.12+.63*z)+.069*cos(1.41*z-.721*x)+.063*sin(2.01*x+z*1.54)+(.085+.043*min(d,9))*sin(.87*x+.37*z)+.093*cos(3.62*x+1.16*z))
}
surface(428,72,(u,v)=>{
 const x=(u-.5)*65,z=shore(x)-1.4+v*(34.4-shore(x)),y=bank(x,z)
 const k=clamp(.53+1.29*(bank(x+.14,z)-y)+.69*(bank(x,z+.14)-y))
 return [x,y,z,[.062+k*.686,.116+k*.855,.19+k]]
})
// Mesh instances exported from the editable Blender scene. +Z Blender is +Y in this renderer.
const atlas={"meshes":{"Spray":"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UwEATgFJAU8BAE4BTwFUAQBPAVABVgEATwFWAVUBAFABUQFXAQBQAVcBVgEAUQFSAVgBAFEBWAFXAQBSAVMBWQEAUgFZAVgBAFMBVAFaAQBTAVoBWQEAVAFPAVUBAFQBVQFaAQBVAVYBXAEAVQFcAVsBAFYBVwFdAQBWAV0BXAEAVwFYAV4BAFcBXgFdAQBYAVkBXwEAWAFfAV4BAFkBWgFgAQBZAWABXwEAWgFVAVsBAFoBWwFgAQBhAWIBZgEBYQFmAWUBAWIBYwFnAQFiAWcBZgEBYwFkAWgBAWMBaAFnAQFkAWEBZQEBZAFlAWgBAWUBZgFqAQFlAWoBaQEBZgFnAWsBAWYBawFqAQFnAWgBbAEBZwFsAWsBAWgBZQFpAQFoAWkBbAEBaQFqAW4BAWkBbgFtAQFqAWsBbwEBagFvAW4BAWsBbAFwAQFrAXABbwEBbAFpAW0BAWwBbQFwAQFxAXIBcwEBdAFxAXMBAXUBdgF3AQJ4AXUBdwEBeQF6AXsBAXwBeQF7AQF9AX4BfwECgAF9AX8BAYEBggGDAQGEAYEBgwEBhQGGAYcBAogBhQGHAQGJAYoBiwEBjAGJAYsBAY0BjgGPAQKQAY0BjwEBkQGSAZMBAZQBkQGTAQGVAZYBnAEAlQGcAZsBAJYBlwGdAQCWAZ0BnAEAlwGYAZ4BAJcBngGdAQCYAZkBnwEAmAGfAZ4BAJkBmgGgAQCZAaABnwEAmgGVAZsBAJoBmwGgAQCbAZwBogEAmwGiAaEBAJwBnQGjAQCcAaMBogEAnQGeAaQBAJ0BpAGjAQCeAZ8BpQEAngGlAaQBAJ8BoAGmAQCfAaYBpQEAoAGbAaEBAKABoQGmAQChAaIBqAEAoQGoAacBAKIBowGpAQCiAakBqAEAowGkAaoBAKMBqgGpAQCkAaUBqwEApAGrAaoBAKUBpgGsAQClAawBqwEApgGhAacBAKYBpwGsAQCnAagBrgEApwGuAa0BAKgBqQGvAQCoAa8BrgEAqQGqAbABAKkBsAGvAQCqAasBsQEAqgGxAbABAKsBrAGyAQCrAbIBsQEArAGnAa0BAKwBrQGyAQCzAbQBuAEBswG4AbcBAbQBtQG5AQG0AbkBuAEBtQG2AboBAbUBugG5AQG2AbMBtwEBtgG3AboBAbcBuAG8AQG3AbwBuwEBuAG5Ab0BAbgBvQG8AQG5AboBvgEBuQG+Ab0BAboBtwG7AQG6AbsBvgEBuwG8AcABAbsBwAG/AQG8Ab0BwQEBvAHBAcABAb0BvgHCAQG9AcIBwQEBvgG7Ab8BAb4BvwHCAQHDAcQBxQEBxgHDAcUBAccByAHJAQLKAccByQEBywHMAc0BAc4BywHNAQHPAdAB0QEC0gHPAdEBAdMB1AHVAQHWAdMB1QEB1wHYAdkBAtoB1wHZAQHbAdwB3QEB3gHbAd0BAd8B4AHhAQLiAd8B4QEB4wHkAeUBAeYB4wHlAQHnAegB7gEA5wHuAe0BAOgB6QHvAQDoAe8B7gEA6QHqAfABAOkB8AHvAQDqAesB8QEA6gHxAfABAOsB7AHyAQDrAfIB8QEA7AHnAe0BAOwB7QHyAQDtAe4B9AEA7QH0AfMBAO4B7wH1AQDuAfUB9AEA7wHwAfYBAO8B9gH1AQDwAfEB9wEA8AH3AfYBAPEB8gH4AQDxAfgB9wEA8gHtAfMBAPIB8wH4AQDzAfQB+gEA8wH6AfkBAPQB9QH7AQD0AfsB+gEA9QH2AfwBAPUB/AH7AQD2AfcB/QEA9gH9AfwBAPcB+AH+AQD3Af4B/QEA+AHzAfkBAPgB+QH+AQD5AfoBAAIA+QEAAv8BAPoB+wEBAgD6AQECAAIA+wH8AQICAPsBAgIBAgD8Af0BAwIA/AEDAgICAP0B/gEEAgD9AQQCAwIA/gH5Af8BAP4B/wEEAgAFAgYCCgIBBQIKAgkCAQYCBwILAgEGAgsCCgIBBwIIAgwCAQcCDAILAgEIAgUCCQIBCAIJAgwCAQkCCgIOAgEJAg4CDQIBCgILAg8CAQoCDwIOAgELAgwCEAIBCwIQAg8CAQwCCQINAgEMAg0CEAIBDQIOAhICAQ0CEgIRAgEOAg8CEwIBDgITAhICAQ8CEAIUAgEPAhQCEwIBEAINAhECARACEQIUAgEVAhYCFwIBGAIVAhcCARkCGgIbAgIcAhkCGwIBHQIeAh8CASACHQIfAgEhAiICIwICJAIhAiMCASUCJgInAgEoAiUCJwIBKQIqAisCAiwCKQIrAgEtAi4CLwIBMAItAi8CATECMgIzAgI0AjECMwIBNQI2AjcCATgCNQI3AgE5AjoCQAIAOQJAAj8CADoCOwJBAgA6AkECQAIAOwI8AkICADsCQgJBAgA8Aj0CQwIAPAJDAkICAD0CPgJEAgA9AkQCQwIAPgI5Aj8CAD4CPwJEAgA/AkACRgIAPwJGAkUCAEACQQJHAgBAAkcCRgIAQQJCAkgCAEECSAJHAgBCAkMCSQIAQgJJAkgCAEMCRAJKAgBDAkoCSQIARAI/AkUCAEQCRQJKAgBFAkYCTAIARQJMAksCAEYCRwJNAgBGAk0CTAIARwJIAk4CAEcCTgJNAgBIAkkCTwIASAJPAk4CAEkCSgJQAgBJAlACTwIASgJFAksCAEoCSwJQAgBLAkwCUgIASwJSAlECAEwCTQJTAgBMAlMCUgIATQJOAlQCAE0CVAJTAgBOAk8CVQIATgJVAlQCAE8CUAJWAgBPAlYCVQIAUAJLAlECAFACUQJWAgBXAlgCXAIBVwJcAlsCAVgCWQJdAgFYAl0CXAIBWQJaAl4CAVkCXgJdAgFaAlcCWwIBWgJbAl4CAVsCXAJgAgFbAmACXwIBXAJdAmECAVwCYQJgAgFdAl4CYgIBXQJiAmECAV4CWwJfAgFeAl8CYgIBXwJgAmQCAV8CZAJjAgFgAmECZQIBYAJlAmQCAWECYgJmAgFhAmYCZQIBYgJfAmMCAWICYwJmAgFnAmgCaQIBagJnAmkCAWsCbAJtAgJuAmsCbQIBbwJwAnECAXICbwJxAgFzAnQCdQICdgJzAnUCAXcCeAJ5AgF6AncCeQIBewJ8An0CAn4CewJ9AgF/AoACgQIBggJ/AoECAYMChAKFAgKGAoMChQIBhwKIAokCAYoChwKJAgGLAowCkgIAiwKSApECAIwCjQKTAgCMApMCkgIAjQKOApQCAI0ClAKTAgCOAo8ClQIAjgKVApQCAI8CkAKWAgCPApYClQIAkAKLApECAJACkQKWAgCRApICmAIAkQKYApcCAJICkwKZAgCSApkCmAIAkwKUApoCAJMCmgKZAgCUApUCmwIAlAKbApoCAJUClgKcAgCVApwCmwIAlgKRApcCAJYClwKcAgCXApgCngIAlwKeAp0CAJgCmQKfAgCYAp8CngIAmQKaAqACAJkCoAKfAgCaApsCoQIAmgKhAqACAJsCnAKiAgCbAqICoQIAnAKXAp0CAJwCnQKiAgCdAp4CpAIAnQKkAqMCAJ4CnwKlAgCeAqUCpAIAnwKgAqYCAJ8CpgKlAgCgAqECpwIAoAKnAqYCAKECogKoAgChAqgCpwIAogKdAqMCAKICowKoAgCpAqoCrgIBqQKuAq0CAaoCqwKvAgGqAq8CrgIBqwKsArACAasCsAKvAgGsAqkCrQIBrAKtArACAa0CrgKyAgGtArICsQIBrgKvArMCAa4CswKyAgGvArACtAIBrwK0ArMCAbACrQKxAgGwArECtAIBsQKyArYCAbECtgK1AgGyArMCtwIBsgK3ArYCAbMCtAK4AgGzArgCtwIBtAKxArUCAbQCtQK4AgG5AroCuwIBvAK5ArsCAb0CvgK/AgLAAr0CvwIBwQLCAsMCAcQCwQLDAgHFAsYCxwICyALFAscCAckCygLLAgHMAskCywIBzQLOAs8CAtACzQLPAgHRAtIC0wIB1ALRAtMCAdUC1gLXAgLYAtUC1wIB2QLaAtsCAdwC2QLbAgHdAt4C5AIA3QLkAuMCAN4C3wLlAgDeAuUC5AIA3wLgAuYCAN8C5gLlAgDgAuEC5wIA4ALnAuYCAOEC4gLoAgDhAugC5wIA4gLdAuMCAOIC4wLoAgDjAuQC6gIA4wLqAukCAOQC5QLrAgDkAusC6gIA5QLmAuwCAOUC7ALrAgDmAucC7QIA5gLtAuwCAOcC6ALuAgDnAu4C7QIA6ALjAukCAOgC6QLuAgDpAuoC8AIA6QLwAu8CAOoC6wLxAgDqAvEC8AIA6wLsAvICAOsC8gLxAgDsAu0C8wIA7ALzAvICAO0C7gL0AgDtAvQC8wIA7gLpAu8CAO4C7wL0AgDvAvAC9gIA7wL2AvUCAPAC8QL3AgDwAvcC9gIA8QLyAvgCAPEC+AL3AgDyAvMC+QIA8gL5AvgCAPMC9AL6AgDzAvoC+QIA9ALvAvUCAPQC9QL6AgD7AvwCAAMB+wIAA/8CAfwC/QIBAwH8AgEDAAMB/QL+AgIDAf0CAgMBAwH+AvsC/wIB/gL/AgIDAf8CAAMEAwH/AgQDAwMBAAMBAwUDAQADBQMEAwEBAwIDBgMBAQMGAwUDAQID/wIDAwECAwMDBgMBAwMEAwgDAQMDCAMHAwEEAwUDCQMBBAMJAwgDAQUDBgMKAwEFAwoDCQMBBgMDAwcDAQYDBwMKAwELAwwDDQMBDgMLAw0DAQ8DEAMRAwISAw8DEQMBEwMUAxUDARYDEwMVAwEXAxgDGQMCGgMXAxkDARsDHAMdAwEeAxsDHQMBHwMgAyEDAiIDHwMhAwEjAyQDJQMBJgMjAyUDAScDKAMpAwIqAycDKQMBKwMsAy0DAS4DKwMtAwEvAzADNgMALwM2AzUDADADMQM3AwAwAzcDNgMAMQMyAzgDADEDOAM3AwAyAzMDOQMAMgM5AzgDADMDNAM6AwAzAzoDOQMANAMvAzUDADQDNQM6AwA1AzYDPAMANQM8AzsDADYDNwM9AwA2Az0DPAMANwM4Az4DADcDPgM9AwA4AzkDPwMAOAM/Az4DADkDOgNAAwA5A0ADPwMAOgM1AzsDADoDOwNAAwA7AzwDQgMAOwNCA0EDADwDPQNDAwA8A0MDQgMAPQM+A0QDAD0DRANDAwA+Az8DRQMAPgNFA0QDAD8DQANGAwA/A0YDRQMAQAM7A0EDAEADQQNGAwBBA0IDSAMAQQNIA0cDAEIDQwNJAwBCA0kDSAMAQwNEA0oDAEMDSgNJAwBEA0UDSwMARANLA0oDAEUDRgNMAwBFA0wDSwMARgNBA0cDAEYDRwNMAwBNA04DVgMATQNWA1UDAE4DTwNXAwBOA1cDVgMATwNQA1gDAE8DWANXAwBQA1EDWQMAUANZA1gDAFEDUgNaAwBRA1oDWQMAUgNTA1sDAFIDWwNaAwBTA1QDXAMAUwNcA1sDAFQDTQNVAwBUA1UDXAMAVQNWA14DAFUDXgNdAwBWA1cDXwMAVgNfA14DAFcDWANgAwBXA2ADXwMAWANZA2EDAFgDYQNgAwBZA1oDYgMAWQNiA2EDAFoDWwNjAwBaA2MDYgMAWwNcA2QDAFsDZANjAwBcA1UDXQMAXANdA2QDAF0DXgNmAwBdA2YDZQMAXgNfA2cDAF4DZwNmAwBfA2ADaAMAXwNoA2cDAGADYQNpAwBgA2kDaAMAYQNiA2oDAGEDagNpAwBiA2MDawMAYgNrA2oDAGMDZANsAwBjA2wDawMAZANdA2UDAGQDZQNsAwBlA2YDbgMAZQNuA20DAGYDZwNvAwBmA28DbgMAZwNoA3ADAGcDcANvAwBoA2kDcQMAaANxA3ADAGkDagNyAwBpA3IDcQMAagNrA3MDAGoDcwNyAwBrA2wDdAMAawN0A3MDAGwDZQNtAwBsA20DdAMAbQNuA3YDAG0DdgN1AwBuA28DdwMAbgN3A3YDAG8DcAN4AwBvA3gDdwMAcANxA3kDAHADeQN4AwBxA3IDegMAcQN6A3kDAHIDcwN7AwByA3sDegMAcwN0A3wDAHMDfAN7AwB0A20DdQMAdAN1A3wDAHUDdgN+AwB1A34DfQMAdgN3A38DAHYDfwN+AwB3A3gDgAMAdwOAA38DAHgDeQOBAwB4A4EDgAMAeQN6A4IDAHkDggOBAwB6A3sDgwMAegODA4IDAHsDfAOEAwB7A4QDgwMAfAN1A30DAHwDfQOEAwB9A34DhgMAfQOGA4UDAH4DfwOHAwB+A4cDhgMAfwOAA4gDAH8DiAOHAwCAA4EDiQMAgAOJA4gDAIEDggOKAwCBA4oDiQMAggODA4sDAIIDiwOKAwCDA4QDjAMAgwOMA4sDAIQDfQOFAwCEA4UDjAMA","MidSpray":"XABqAH0CmwCC/t6WPP0QVu4R5d6WPJ4skN7K2t6WPEIfJe+r7t6WPEYDTgF3BT1rHH0CmwA1BhbkecwB/f93BZm9HX0CmwAABcMvnAMdxfbc9VVd9mwVg+1F/izTbrIOTOXc9bSc9mwVg+2D8Mwkk8wkV+Tg6ExOwEwkfOOS6UnCUs0joOLg6M6ew0wkfONh6NQcjXgbdQTn6+CVO0Ul4vYM1uCVO507e+qCzuCVOzY0I/e83uCVO3M0NAGI3eKTOI05VPhDy+KTOJxKTO93xuKTOCpJBfgK0+KTOA41vgF+5C5xInM0NAEQ5RDqe+szugB+5JPKIHM0NAEi5L00oz9ESf5821Vc9Wk+Kff04SzTbjs51/B827Wb9mk+Kfde18wkk55Gi/IG1FM/uTxG4/GQ1E++SNpFOvEG1N2bvjxG4/Gl09kYipUFWAGd/BSauBUUthYs4xSauLYvZCPl2BSauFoizhLG7BSauM0ECwKSA5c/H5UFWAFQBBsXeUcGuQCSA0CWGZUFWAEbA8fNnO4Qsx3387Rl94QYcRRg/DAobj8fOgz381Si9YQYcRSe7s/Yk+UmUx/75tJiv2QneB6t50w5U+QnnR375kyuxWQneB585tfgjZAecgRQ6RKZuV0oHRV10xKZubU+bB7syxKZuU43xREm3BKZuYs3dgAO3Q6WvKU8bwzIyg6WvLRNXxL9xQ6WvEJMpgmQ0g6WvPE2AAEE5JEyI4s3dgCW5BQRfBQ4/f8E5DORHos3dgCo48HIoqo7ohEB27Vl9oFBggp64TAobq5GMAQB21Wj9YFBggrk1s/Yk/JIcRCM0+JkulRJyA8V1FI+SbZJIA+M01O8vlRJyA8r09zkijf+UAcVC9d1GIL/BgL3DzEjb2MBUfpRDjS5W2MBUfoLCdGV0YL/BgIACKkKpUITFRES++h89ScUjAitBTUsar0VY/n7ACafR84Vxfge98ygwCoUZwiV9LsZmnNAyQma4hl557Q+bQIE6z8cauc7oPZR5yCZQqo7nfVD3+ahsaY+MAKn3eQdiERZF/7M3C5x4FhZUPx13jcScHZZhvny3SGaQ3RZuvkk3AKkqVdZXPyt2/wVgwAAAQACAAEAAAIAAwABBAAFAAkAAAQACQAIAAAFAAYACgAABQAKAAkAAAYABwALAAAGAAsACgAABwAEAAgAAAcACAALAAAIAAkADQAACAANAAwAAAkACgAOAAAJAA4ADQAACgALAA8AAAoADwAOAAALAAgADAAACwAMAA8AABAAEQASAAEQABIAEwABFAAVABYAARQAFgAXAAEYABkAHQAAGAAdABwAABkAGgAeAAAZAB4AHQAAGgAbAB8AABoAHwAeAAAbABgAHAAAGwAcAB8AABwAHQAhAAAcACEAIAAAHQAeACIAAB0AIgAhAAAeAB8AIwAAHgAjACIAAB8AHAAgAAAfACAAIwAAJAAlACYAASQAJgAnAAEoACkALQAAKAAtACwAACkAKgAuAAApAC4ALQAAKgArAC8AACoALwAuAAArACgALAAAKwAsAC8AACwALQAxAAAsADEAMAAALQAuADIAAC0AMgAxAAAuAC8AMwAALgAzADIAAC8ALAAwAAAvADAAMwAANAA1ADYAATQANgA3AAE4ADkAOgABOAA6ADsAATwAPQBBAAA8AEEAQAAAPQA+AEIAAD0AQgBBAAA+AD8AQwAAPgBDAEIAAD8APABAAAA/AEAAQwAAQABBAEUAAEAARQBEAABBAEIARgAAQQBGAEUAAEIAQwBHAABCAEcARgAAQwBAAEQAAEMARABHAABIAEkATgAASABOAE0AAEkASgBPAABJAE8ATgAASgBLAFAAAEoAUABPAABLAEwAUQAASwBRAFAAAEwASABNAABMAE0AUQAATQBOAFMAAE0AUwBSAABOAE8AVAAATgBUAFMAAE8AUABVAABPAFUAVAAAUABRAFYAAFAAVgBVAABRAE0AUgAAUQBSAFYAAFIAUwBYAABSAFgAVwAAUwBUAFkAAFMAWQBYAABUAFUAWgAAVABaAFkAAFUAVgBbAABVAFsAWgAAVgBSAFcAAFYAVwBbAAA=","Stem":"JAA2ABACAADx8n4AA5QBUwHx8mFRA1sABwLx8hZ9A/j+yQHx8sFtAxD+tADx8okrAxD+TP/x8onVA/j+N/7x8sGTA1sA+f3x8haDA5QBrf7x8mGvA3YBAAD2Bn4AAh4B8AD2BmFRAkAAcAH2BhZ9AkX/QwH2BsFtAqH+fwD2BokrAqH+gf/2BonVAkX/vf72BsGTAkAAkP72BhaDAh4BEP/2BmGvAoQAAADDP34AAmUAVADDP2FRAhYAgQDDPxZ9Ar7/cgDDP8FtAoT/LQDDP4krAoT/0//DP4nVAr7/jv/DP8GTAhYAf//DPxaDAmUArP/DP2GvAhYAAADwVX4AAhAADgDwVWFRAgMAFQDwVRZ9AvX/EwDwVcFtAuz/BwDwVYkrAuz/+f/wVYnVAvX/7f/wVcGTAgMA6//wVRaDAhAA8v/wVWGvAgAAAQAKAAMAAAoACQADAQACAAsAAwEACwAKAAMCAAMADAADAgAMAAsAAwMABAANAAMDAA0ADAADBAAFAA4AAwQADgANAAMFAAYADwADBQAPAA4AAwYABwAQAAMGABAADwADBwAIABEAAwcAEQAQAAMIAAAACQADCAAJABEAAwkACgATAAMJABMAEgADCgALABQAAwoAFAATAAMLAAwAFQADCwAVABQAAwwADQAWAAMMABYAFQADDQAOABcAAw0AFwAWAAMOAA8AGAADDgAYABcAAw8AEAAZAAMPABkAGAADEAARABoAAxAAGgAZAAMRAAkAEgADEQASABoAAxIAEwAcAAMSABwAGwADEwAUAB0AAxMAHQAcAAMUABUAHgADFAAeAB0AAxUAFgAfAAMVAB8AHgADFgAXACAAAxYAIAAfAAMXABgAIQADFwAhACAAAxgAGQAiAAMYACIAIQADGQAaACMAAxkAIwAiAAMaABIAGwADGgAbACMAAw==","Boulder0":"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TgUIfvjxxCNVTvgDfkLpVRUkTe76fU3m3gafS+z6fRjjc/i2Suz5fSjnJemCSfHufOHzi9/xSPnpfMgCgtuTSAHmfPsRBt1RSAjkeyEe5OU+SQzofPQmm/EtSg7sfEAIAACRTAP1fh8IqwCfTAL7fpEHDgGnTAL8fggHSQGrTAP7fnMGlgGyTAH7fsIFewGwTP/6fmYF4gCjTPv2fkYFSACXTPv3fiQFsP+LTPz4fk8FDv9+TPz1ftYFqP52TP7zfnUGff5zTAHyfhYHjf50TALyfpcH6/58TALzfvUHaP+FTAPzfgAAAQAQAAQAABAADwAEAQACABEABAEAEQAQAAQCAAMAEgAEAgASABEABAMABAASAAQEABMAEgAEBAAFABQABAQAFAATAAQFAAYAFQAEBQAVABQABAYABwAWAAQGABYAFQAEBwAIABcABAcAFwAWAAQIAAkAGAAECAAYABcABAkACgAZAAQJABkAGAAECgALABkABAsAGgAZAAQLAAwAGgAEDAAbABoABAwADQAcAAQMABwAGwAEDQAOAB0ABA0AHQAcAAQOAAAADwAEDgAPAB0ABA8AEAAfAAQPAB8AHgAEEAARACAABBAAIAAfAAQRABIAIQAEEQAhACAABBIAEwAiAAQSACIAIQAEEwAUACMABBMAIwAiAAQUABUAJAAEFAAkACMABBUAFgAlAAQVACUAJAAEFgAXACYABBYAJgAlAAQXABgAJwAEFwAnACYABBgAGQAoAAQYACgAJwAEGQAaACkABBkAKQAoAAQaABsAKgAEGgAqACkABBsAHAArAAQbACsAKgAEHAAdACwABBwALAArAAQdAA8AHgAEHQAeACwABB4AHwAuAAQeAC4ALQAEHwAgAC8ABB8ALwAuAAQgACEAMAAEIAAwAC8ABCEAIgAxAAQhADEAMAAEIgAjADIABCIAMgAxAAQjACQAMwAEIwAzADIABCQAJQA0AAQkADQAMwAEJQAmADUABCUANQA0AAQmACcANgAEJgA2ADUABCcAKAA3AAQnADcANgAEKAApADgABCgAOAA3AAQpACoAOQAEKQA5ADgABCoAKwA6AAQqADoAOQAEKwAsADsABCsAOwA6AAQsAB4ALQAELAAtADsABC0ALgA9AAQtAD0APAAELgAvAD4ABC4APgA9AAQvADAAPwAELwA/AD4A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","Boulder1":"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TgEHft/yNCIhTvUCfv3pzRTwTO79fVnkSAeiS+z9fZ3iWfjaSu73fdvoYeq4SfPtfOfzlt/dSPjpfI8Cadk/SAHke9wRZd1TSAnke8UcZeeDSQnpfLInRvFESg3sfFQIAACRTAP3fhQIpgCfTAL7foUHAQGmTAT7fg0HWAGtTAT6fnEGpAGzTAD6fswFawGuTP35fm0F3ACjTPv3fjIFTQCYTPv4fh8Fr/+LTPz4fmEFG/9/TP30ftcFqP52TP/zfnIGZ/5xTAHyfhUHkf50TAHxfokH+/59TAHyfv0HZP+FTAP0fgAAAQAQAAQAABAADwAEAQACABEABAEAEQAQAAQCAAMAEgAEAgASABEABAMABAASAAQEABMAEgAEBAAFABQABAQAFAATAAQFAAYAFQAEBQAVABQABAYABwAWAAQGABYAFQAEBwAIABcABAcAFwAWAAQIAAkAGAAECAAYABcABAkACgAZAAQJABkAGAAECgALABoABAoAGgAZAAQLAAwAGgAEDAAbABoABAwADQAcAAQMABwAGwAEDQAOAB0ABA0AHQAcAAQOAAAADwAEDgAPAB0ABA8AEAAfAAQPAB8AHgAEEAARACAABBAAIAAfAAQRABIAIQAEEQAhACAABBIAEwAiAAQSACIAIQAEEwAUACMABBMAIwAiAAQUABUAJAAEFAAkACMABBUAFgAlAAQVACUAJAAEFgAXACYABBYAJgAlAAQXABgAJwAEFwAnACYABBgAGQAoAAQYACgAJwAEGQAaACkABBkAKQAoAAQaABsAKgAEGgAqACkABBsAHAArAAQbACsAKgAEHAAdACwABBwALAArAAQdAA8AHgAEHQAeACwABB4AHwAuAAQeAC4ALQAEHwAgAC8ABB8ALwAuAAQgACEAMAAEIAAwAC8ABCEAIgAxAAQhADEAMAAEIgAjADIABCIAMgAxAAQjACQAMwAEIwAzADIABCQAJQA0AAQkADQAMwAEJQAmADUABCUANQA0AAQmACcANgAEJgA2ADUABCcAKAA3AAQnADcANgAEKAApADgABCgAOAA3AAQpACoAOQAEKQA5ADgABCoAKwA6AAQqADoAOQAEKwAsADsABCsAOwA6AAQsAB4ALQAELAAtADsABC0ALgA9AAQtAD0APAAELgAvAD4ABC4APgA9AAQvADAAPwAELwA/AD4ABDAAMQBAAAQwAEAAPwAEMQAyAEEABDEAQQBAAAQyADMAQgAEMgBCAEEABDMANABDAAQzAEMAQgAENAA1AEQABDQARABDAAQ1ADYARQAENQBFAEQABDYANwBGAAQ2AEYARQAENwA4AEcABDcARwBGAAQ4ADkASAAEOABIAEcABDkAOgBJAAQ5AEkASAAEOgA7AEoABDoASgBJAAQ7AC0APAAEOwA8AEoABDwAPQBMAAQ8AEwASwAEPQA+AE0ABD0ATQBMAAQ+AD8ATgAEPgBOAE0ABD8AQABPAAQ/AE8ATgAEQABBAFAABEAAUABPAARBAEIAUQAEQQBRAFAABEIAQwBSAARCAFIAUQAEQwBEAFMABEMAUwBSAAREAEUAVAAERABUAFMABEUARgBVAARFAFUAVAAERgBHAFYABEYAVgBVAARHAEgAVwAERwBXAFYABEgASQBYAARIAFgAVwAESQBKAFkABEkAWQBYAARKADwASwAESgBLAFkABEsATABbAARLAFsAWgAETABNAFwABEwAXABbAARNAE4AXQAETQBdAFwABE4ATwBeAAROAF4AXQAETwBQAF8ABE8AXwBeAARQAFEAYAAEUABgAF8ABFEAUgBhAARRAGEAYAAEUgBTAGIABFIAYgBhAARTAFQAYwAEUwBjAGIABFQAVQBkAARUAGQAYwAEVQBWAGUABFUAZQBkAARWAFcAZgAEVgBmAGUABFcAWABnAARXAGcAZgAEWABZAGgABFgAaABnAARZAEsAWgAEWQBaAGgABFoAWwBqAARaAGoAaQAEWwBcAGsABFsAawBqAARcAF0AbAAEXABsAGsABF0AXgBtAARdAG0AbAAEXgBfAG4ABF4AbgBtAARfAGAAbwAEXwBvAG4ABGAAYQBwAARgAHAAbwAEYQBiAHEABGEAcQBwAARiAGMAcgAEYgByAHEABGMAZABzAARjAHMAcgAEZABlAHQABGQAdABzAARlAGYAdQAEZQB1AHQABGYAZwB2AARmAHYAdQAEZwBoAHcABGcAdwB2AARoAFoAaQAEaABpAHcABHgAeQCIAAB4AIgAhwAAeQB6AIkAAHkAiQCIAAB6AHsAigAAegCKAIkAAHsAfACLAAB7AIsAigAAfAB9AIwAAHwAjACLAAB9AH4AjQAAfQCNAIwAAH4AfwCOAAB+AI4AjQAAfwCAAI8AAH8AjwCOAACAAIEAkAAAgACQAI8AAIEAggCRAACBAJEAkAAAggCDAJIAAIIAkgCRAACDAIQAkwAAgwCTAJIAAIQAhQCUAACEAJQAkwAAhQCGAJUAAIUAlQCUAACGAHgAhwAAhgCHAJUAAIcAiACXAACHAJcAlgAAiACJAJgAAIgAmACXAACJAIoAmQAAiQCZAJgAAIoAiwCaAACKAJoAmQAAiwCMAJsAAIsAmwCaAACMAI0AnAAAjACcAJsAAI0AjgCdAACNAJ0AnAAAjgCPAJ4AAI4AngCdAACPAJAAnwAAjwCfAJ4AAJAAkQCgAACQAKAAnwAAkQCSAKEAAJEAoQCgAACSAJMAogAAkgCiAKEAAJMAlACjAACTAKMAogAAlACVAKQAAJQApACjAACVAIcAlgAAlQCWAKQAAJYAlwCmAACWAKYApQAAlwCYAKcAAJcApwCmAACYAJkAqAAAmACoAKcAAJkAmgCpAACZAKkAqAAAmgCbAKoAAJoAqgCpAACbAJwAqwAAmwCrAKoAAJwAnQCsAACcAKwAqwAAnQCeAK0AAJ0ArQCsAACeAJ8ArgAAngCuAK0AAJ8AoACvAACfAK8ArgAAoAChALAAAKAAsACvAAChAKIAsQAAoQCxALAAAKIAowCyAACiALIAsQAAowCkALMAAKMAswCyAACkAJYApQAApAClALMAAKUApgC1AAClALUAtAAApgCnALYAAKYAtgC1AACnAKgAtwAApwC3ALYAAKgAqQC4AACoALgAtwAAqQCqALkAAKkAuQC4AACqAKsAugAAqgC6ALkAAKsArAC7AACrALsAugAArACtALwAAKwAvAC7AACtAK4AvQAArQC9ALwAAK4ArwC+AACuAL4AvQAArwCwAL8AAK8AvwC+AACwALEAwAAAsADAAL8AALEAsgDBAACxAMEAwAAAsgCzAMIAALIAwgDBAACzAKUAtAAAswC0AMIAALQAtQDEAAC0AMQAwwAAtQC2AMUAALUAxQDEAAC2ALcAxgAAtgDGAMUAALcAuADHAAC3AMcAxgAAuAC5AMgAALgAyADHAAC5ALoAyQAAuQDJAMgAALoAuwDKAAC6AMoAyQAAuwC8AMsAALsAywDKAAC8AL0AzAAAvADMAMsAAL0AvgDNAAC9AM0AzAAAvgC/AM4AAL4AzgDNAAC/AMAAzwAAvwDPAM4AAMAAwQDQAADAANAAzwAAwQDCANEAAMEA0QDQAADCALQAwwAAwgDDANEAAMMAxADTAADDANMA0gAAxADFANQAAMQA1ADTAADFAMYA1QAAxQDVANQAAMYAxwDWAADGANYA1QAAxwDIANcAAMcA1wDWAADIAMkA2AAAyADYANcAAMkAygDZAADJANkA2AAAygDLANoAAMoA2gDZAADLAMwA2wAAywDbANoAAMwAzQDcAADMANwA2wAAzQDOAN0AAM0A3QDcAADOAM8A3gAAzgDeAN0AAM8A0ADfAADPAN8A3gAA0ADRAOAAANAA4ADfAADRAMMA0gAA0QDSAOAAAA==","Lamp":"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WQBhAAVYAGEAYAAFWQBaAGIABVkAYgBhAAVaAFsAYwAFWgBjAGIABVsAXABkAAVbAGQAYwAFXABdAGUABVwAZQBkAAVdAFYAXgAFXQBeAGUABWYAZwBvAAZmAG8AbgAGZwBoAHAABmcAcABvAAZoAGkAcQAGaABxAHAABmkAagByAAZpAHIAcQAGagBrAHMABmoAcwByAAZrAGwAdAAGawB0AHMABmwAbQB1AAZsAHUAdAAGbQBmAG4ABm0AbgB1AAZ2AHcAfQAFdgB9AHwABXcAeAB+AAV3AH4AfQAFeAB5AH8ABXgAfwB+AAV5AHoAgAAFeQCAAH8ABXoAewCBAAV6AIEAgAAFewB2AHwABXsAfACBAAWCAIMAiQAFggCJAIgABYMAhACKAAWDAIoAiQAFhACFAIsABYQAiwCKAAWFAIYAjAAFhQCMAIsABYYAhwCNAAWGAI0AjAAFhwCCAIgABYcAiACNAAWOAI8AlQAFjgCVAJQABY8AkACWAAWPAJYAlQAFkACRAJcABZAAlwCWAAWRAJIAmAAFkQCYAJcABZIAkwCZAAWSAJkAmAAFkwCOAJQABZMAlACZAAWaAJsAoQAFmgChAKAABZsAnACiAAWbAKIAoQAFnACdAKMABZwAowCiAAWdAJ4ApAAFnQCkAKMABZ4AnwClAAWeAKUApAAFnwCaAKAABZ8AoAClAAWmAKcArwAFpgCvAK4ABacAqACwAAWnALAArwAFqACpALEABagAsQCwAAWpAKoAsgAFqQCyALEABaoAqwCzAAWqALMAsgAFqwCsALQABasAtACzAAWsAK0AtQAFrAC1ALQABa0ApgCuAAWtAK4AtQAFrgCvALcABa4AtwC2AAWvALAAuAAFrwC4ALcABbAAsQC5AAWwALkAuAAFsQCyALoABbEAugC5AAWyALMAuwAFsgC7ALoABbMAtAC8AAWzALwAuwAFtAC1AL0ABbQAvQC8AAW1AK4AtgAFtQC2AL0ABbYAtwC/AAW2AL8AvgAFtwC4AMAABbcAwAC/AAW4ALkAwQAFuADBAMAABbkAugDCAAW5AMIAwQAFugC7AMMABboAwwDCAAW7ALwAxAAFuwDEAMMABbwAvQDFAAW8AMUAxAAFvQC2AL4ABb0AvgDFAAW+AL8AxwAFvgDHAMYABb8AwADIAAW/AMgAxwAFwADBAMkABcAAyQDIAAXBAMIAygAFwQDKAMkABcIAwwDLAAXCAMsAygAFwwDEAMwABcMAzADLAAXEAMUAzQAFxADNAMwABcUAvgDGAAXFAMYAzQAFzgDPANsAAM4A2wDaAADPANAA3AAAzwDcANsAANAA0QDdAADQAN0A3AAA0QDSAN4AANEA3gDdAADSANMA3wAA0gDfAN4AANMA1ADgAADTAOAA3wAA1ADVAOEAANQA4QDgAADVANYA4gAA1QDiAOEAANYA1wDjAADWAOMA4gAA1wDYAOQAANcA5ADjAADYANkA5QAA2ADlAOQAANkAzgDaAADZANoA5QAA2gDbAOcAANoA5wDmAADbANwA6AAA2wDoAOcAANwA3QDpAADcAOkA6AAA3QDeAOoAAN0A6gDpAADeAN8A6wAA3gDrAOoAAN8A4ADsAADfAOwA6wAA4ADhAO0AAOAA7QDsAADhAOIA7gAA4QDuAO0AAOIA4wDvAADiAO8A7gAA4wDkAPAAAOMA8ADvAADkAOUA8QAA5ADxAPAAAOUA2gDmAADlAOYA8QAA5gDnAPMAAOYA8wDyAADnAOgA9AAA5wD0APMAAOgA6QD1AADoAPUA9AAA6QDqAPYAAOkA9gD1AADqAOsA9wAA6gD3APYAAOsA7AD4AADrAPgA9wAA7ADtAPkAAOwA+QD4AADtAO4A+gAA7QD6APkAAO4A7wD7AADuAPsA+gAA7wDwAPwAAO8A/AD7AADwAPEA/QAA8AD9APwAAPEA5gDyAADxAPIA/QAA8gDzAP8AAPIA/wD+AADzAPQAAAEA8wAAAf8AAPQA9QABAQD0AAEBAAEA9QD2AAIBAPUAAgEBAQD2APcAAwEA9gADAQIBAPcA+AAEAQD3AAQBAwEA+AD5AAUBAPgABQEEAQD5APoABgEA+QAGAQUBAPoA+wAHAQD6AAcBBgEA+wD8AAgBAPsACAEHAQD8AP0ACQEA/AAJAQgBAP0A8gD+AAD9AP4ACQEA/gD/AAsBAP4ACwEKAQD/AAABDAEA/wAMAQsBAAABAQENAQAAAQ0BDAEAAQECAQ4BAAEBDgENAQACAQMBDwEAAgEPAQ4BAAMBBAEQAQADARABDwEABAEFAREBAAQBEQEQAQAFAQYBEgEABQESAREBAAYBBwETAQAGARMBEgEABwEIARQBAAcBFAETAQAIAQkBFQEACAEVARQBAAkB/gAKAQAJAQoBFQEA"},"branches":[[0.0382,0.1642,0.1667,0.794],[0.8178,0.1562,0.1438,0.849],[1.8825,0.2126,0.159,1.03],[2.569,0.202,0.1406,1.012],[3.157,0.21,0.1633,0.765],[3.933,0.2172,0.1545,0.919],[4.7173,0.226,0.1546,1.087],[5.7619,0.1934,0.1582,0.992],[2.6169,0.1681,0.1982,0.783],[3.4323,0.1523,0.2205,0.844],[4.0384,0.2246,0.2344,1.002],[5.0202,0.1574,0.1985,1.015],[5.7558,0.1759,0.2233,0.825],[6.3119,0.1454,0.1984,1.053],[7.2737,0.1517,0.2174,1.094],[7.988,0.2129,0.1963,0.993],[4.8671,0.1752,0.2743,0.962],[5.7378,0.1628,0.2581,0.981],[6.5037,0.1385,0.2746,0.851],[7.3242,0.2023,0.2602,0.834],[8.1553,0.1919,0.2836,0.814],[8.7155,0.1452,0.281,0.907],[9.6284,0.1657,0.3054,0.878],[10.3251,0.1408,0.2996,1.009],[7.1389,0.1804,0.3355,1.04],[8.1329,0.1891,0.3645,0.86],[8.7413,0.1339,0.3351,0.852],[9.6955,0.1441,0.3668,0.991],[10.2708,0.1549,0.3733,0.945],[11.1343,0.1351,0.3526,0.863],[12.0166,0.1133,0.3537,0.921],[12.6469,0.1479,0.3586,0.905],[9.5648,0.16,0.4039,0.811],[10.3947,0.1633,0.409,0.787],[11.0726,0.1307,0.4146,0.862],[12.1214,0.1505,0.4039,0.972],[12.9086,0.1659,0.4212,0.953],[13.7175,0.1637,0.4085,0.795],[14.3859,0.156,0.432,0.905],[15.0273,0.1695,0.4134,0.883],[12.1456,0.0935,0.4846,0.829],[12.7982,0.1248,0.5005,0.983],[13.63,0.1503,0.4682,1.099],[14.4841,0.1389,0.4835,1.101],[15.1479,0.1373,0.4907,0.827],[16.0668,0.0959,0.4979,0.885],[16.8561,0.099,0.5028,0.968],[17.4198,0.1289,0.487,1.054],[14.4548,0.1338,0.5742,0.774],[15.4073,0.1192,0.5723,0.838],[16.1398,0.094,0.5633,1.033],[16.9142,0.1174,0.5793,1.058],[18.1548,0.1172,0.5576,0.761],[18.9146,0.0941,0.5773,0.821],[19.9155,0.0809,0.5666,1.109],[16.76,0.1157,0.6472,0.821],[17.5091,0.0726,0.653,0.888],[18.4336,0.0878,0.6192,0.976],[19.4142,0.1107,0.6204,0.945],[20.291,0.0851,0.6465,0.929],[21.0794,0.0916,0.6504,0.765],[22.266,0.086,0.6372,0.974],[19.1333,0.064,0.7152,1.054],[20.0358,0.09,0.719,0.95],[21.0869,0.0817,0.7159,0.806],[21.7661,0.0744,0.704,0.928],[22.8235,0.0844,0.7035,1.019],[23.6755,0.088,0.7178,0.82],[24.4088,0.0896,0.682,0.794],[21.5395,0.0599,0.7781,0.84],[22.6585,0.0689,0.7674,1.002],[24.1943,0.0747,0.7609,0.886],[25.2505,0.0778,0.7852,1.044],[26.5642,0.073,0.7581,0.989],[23.832,0.0365,0.8481,0.824],[25.1366,0.0353,0.8324,1.068],[26.2608,0.0449,0.8626,0.8],[27.9154,0.0368,0.8529,1.089],[28.8902,0.0527,0.8611,0.834],[26.1362,0.0324,0.8939,0.907],[27.4748,0.0283,0.8914,0.833],[29.0401,0.0311,0.9288,0.783],[30.0863,0.0319,0.8873,0.863],[31.3593,0.0304,0.8976,0.895],[0.0,0.017,1.0,1],[1.571,0.017,1.0,1],[3.142,0.017,1.0,1],[4.713,0.017,1.0,1]],"trees":[[-12.38,18.626,0.223,6.81,0.609,1.045,0],[-10.69,21.67,0.156,4.27,5.129,1.144,0],[-9.66,23.522,0.307,5.25,2.458,0.829,0],[-8.8,23.047,0.489,2.81,0.008,0.846,0],[-6.63,25.023,0.399,3.33,1.816,0.988,0],[-4.12,24.016,0.267,2.49,1.752,0.863,0],[-1.53,28.449,0.307,3.34,3.052,1.17,0],[0.62,30.305,0.334,4.22,1.539,1.167,0],[2.08,27.418,0.321,3.68,2.6,1.139,0],[3.74,25.097,0.285,4.02,4.587,0.975,0],[4.82,24.536,0.446,2.47,4.684,0.822,0],[7.07,23.192,0.213,4.86,4.892,1.02,0],[8.94,23.595,0.085,5.64,2.578,0.939,0],[10.61,21.221,0.039,5.21,3.937,0.981,0],[11.69,20.57,-0.001,7.9,5.009,0.997,0],[12.91,17.978,0.172,6.48,2.464,1.019,0],[13.93,15.732,0.46,5.73,5.521,0.853,0],[-13.565,23.251,0.758,3.504,2.708,0.907,1],[18.696,23.859,0.702,3.499,2.668,1.157,1],[17.919,18.925,0.406,4.253,5.479,1.105,1],[-18.746,20.923,0.441,2.677,5.671,1.102,1],[-6.801,29.17,0.233,1.178,0.602,0.896,1],[5.93,27.11,0.607,1.877,5.132,0.881,1],[2.451,31.47,1.108,2.765,6.26,1.006,1],[10.458,22.996,0.203,4.253,0.097,1.217,1],[10.293,24.457,0.265,4.323,0.139,1.173,1],[-8.161,26.469,0.751,2.594,5.472,1.1,1],[-9.074,24.374,0.589,3.147,4.445,0.889,1],[16.0,20.383,0.99,4.287,4.967,1.146,1],[-0.917,32.088,0.162,3.48,0.362,0.918,1],[9.949,28.838,1.336,1.942,3.463,1.032,1],[-18.694,20.109,0.292,4.748,0.693,0.834,1],[13.146,18.804,0.437,3.554,4.764,0.977,1],[-0.801,34.738,1.003,2.846,1.323,0.966,1],[1.251,34.881,1.169,4.889,1.878,0.949,1],[-1.671,31.827,0.452,3.18,0.363,1.063,1],[-1.485,33.658,0.245,4.528,1.868,1.105,1],[-1.438,30.394,0.421,3.635,6.01,0.922,1],[5.848,28.444,0.628,3.554,5.147,0.938,1],[-0.544,35.081,1.078,2.611,1.435,0.867,1],[-11.382,22.988,0.199,2.35,6.035,1.117,1],[4.686,30.469,0.846,2.284,1.276,0.972,1],[-5.156,28.823,0.89,2.875,2.867,1.215,1],[-4.209,31.129,1.289,1.474,4.432,1.171,1],[9.819,23.867,0.233,3.295,5.595,1.196,1],[-3.531,28.211,0.676,1.666,0.506,1.191,1],[1.218,34.032,0.931,3.44,0.833,0.897,1],[-2.801,28.584,0.566,1.798,4.568,1.186,1],[-13.71,24.031,0.787,4.608,1.222,0.827,1],[11.534,22.86,0.631,3.928,2.965,1.051,1],[7.089,27.6,0.585,4.819,1.601,1.08,1],[0.551,32.01,0.566,1.554,2.54,1.1,1],[-14.748,22.105,1.22,3.821,3.167,0.969,1],[8.793,30.606,1.093,4.92,1.432,1.021,1],[-7.968,28.653,0.657,2.856,5.269,1.129,1],[-4.714,29.584,1.126,2.717,6.257,0.996,1],[-5.313,27.671,0.637,1.588,4.755,0.985,1],[-2.483,30.538,0.74,3.241,4.277,0.982,1],[7.065,25.332,0.573,4.242,4.063,1.235,1],[-5.977,26.889,0.068,3.104,5.389,0.816,1],[17.886,24.563,0.703,4.304,3.278,0.961,1],[-7.528,30.164,0.474,3.241,2.083,1.206,1],[-3.165,33.438,1.004,1.775,1.083,1.153,1],[-13.439,22.012,0.712,3.869,5.179,0.873,1],[-5.801,27.607,0.318,1.228,1.582,1.188,1],[-3.874,30.068,1.118,3.11,3.155,0.917,1],[9.928,26.928,0.648,4.693,6.063,0.814,1],[-15.308,20.746,1.104,3.93,1.566,0.882,1],[-2.776,32.903,0.714,3.414,5.561,1.046,1],[-1.695,32.874,0.336,3.079,3.785,1.074,1],[18.567,19.753,0.166,1.519,3.55,1.003,1],[-16.295,19.597,0.459,2.475,0.666,1.09,1],[8.728,28.53,0.285,4.251,2.545,0.95,1],[12.4,25.609,1.328,2.205,3.981,1.019,1],[-5.236,27.929,0.744,3.099,5.39,0.969,1],[4.746,27.779,1.018,4.423,0.501,1.09,1],[10.518,24.588,0.373,3.69,1.467,1.21,1],[-10.436,28.719,1.218,3.38,2.501,1.008,1],[-0.714,33.711,0.608,4.536,5.914,0.98,1],[-2.369,33.376,0.57,1.463,0.675,1.209,1],[-10.199,29.067,1.106,4.234,0.194,1.075,1],[-2.551,31.026,0.689,3.935,4.312,1.036,1],[18.269,21.57,0.382,3.313,0.943,1.025,1],[-0.985,35.207,1.063,3.707,0.168,0.994,1],[-14.438,23.098,1.455,4.246,4.034,0.88,1],[4.163,28.166,0.981,1.874,5.783,1.221,1],[6.306,29.922,0.87,4.508,3.137,1.175,1],[2.214,30.236,0.68,2.771,4.059,0.965,1],[-1.184,32.104,0.239,3.466,0.416,0.835,1],[9.441,27.843,0.533,3.862,0.189,1.121,1],[-12.08,21.72,0.555,4.927,5.2,1.23,1],[0.656,32.173,0.56,3.964,0.592,0.986,1],[-17.592,22.851,0.743,1.882,2.526,1.012,1]],"rocks":[[8.892,22.813,0.249,0.335,0.864,0.986,0.527],[-10.943,19.761,-0.17,0.558,0.621,0.66,6.108],[9.496,22.012,0.141,0.369,1.17,1.184,3.707],[16.397,16.277,0.456,0.58,0.907,0.997,5.874],[9.249,22.824,0.139,0.591,1.053,0.932,3.179],[13.102,15.695,-0.17,0.558,1.034,1.001,1.11],[2.369,26.336,0.199,0.142,1.167,0.601,3.595],[-6.515,22.126,-0.17,0.554,1.228,0.684,3.203],[3.731,23.58,-0.17,0.656,0.668,1.073,4.226],[-17.438,17.607,0.125,0.545,0.852,1.038,0.252],[6.487,22.53,0.431,0.625,0.952,0.678,6.256],[-6.877,22.545,0.174,0.268,1.053,0.697,4.121],[-0.976,27.459,0.156,0.599,0.693,0.604,1.45],[-15.388,14.033,0.192,0.225,0.68,0.705,1.845],[13.371,15.379,0.07,0.594,1.19,0.813,5.567],[-8.731,23.005,0.458,0.644,0.872,1.025,1.724],[15.318,14.614,-0.156,0.214,0.75,0.838,1.017],[10.992,19.794,-0.008,0.352,0.842,0.697,1.202],[5.49,23.224,0.284,0.213,1.024,0.566,0.366],[-0.876,27.061,-0.074,0.427,0.615,0.738,5.936],[15.813,15.568,0.228,0.128,0.616,0.785,3.249],[5.493,21.863,-0.17,0.598,0.994,0.556,1.671],[-13.548,16.573,0.23,0.361,0.97,0.978,2.824],[-4.751,23.286,0.017,0.234,0.759,0.69,2.096],[2.207,26.685,0.263,0.621,1.021,0.653,0.154],[-2.138,27.24,0.302,0.518,1.001,0.696,3.513],[-12.167,18.245,0.078,0.669,0.699,1.066,5.056],[-14.953,14.784,0.208,0.502,0.775,0.882,4.139],[10.017,21.556,0.076,0.632,0.845,0.905,0.635],[0.769,28.626,0.142,0.308,0.836,0.992,0.474],[6.625,22.226,0.43,0.413,0.705,0.6,3.671],[-2.313,25.956,-0.17,0.597,1.166,0.553,1.903],[-2.609,27.477,0.167,0.17,0.979,0.569,0.437],[5.914,21.825,0.285,0.35,0.847,1.082,1.336],[5.559,23.16,0.285,0.477,0.773,0.809,5.89],[-15.422,14.541,0.23,0.495,0.896,1.006,3.452],[-5.628,22.867,0.256,0.233,0.989,0.598,2.984],[1.18,28.314,0.312,0.363,1.157,0.75,5.876],[5.538,23.437,0.318,0.331,1.201,0.869,3.992],[-4.085,23.915,0.234,0.595,0.703,0.632,1.527],[13.366,15.138,-0.17,0.115,1.017,0.809,2.783],[10.903,20.637,0.015,0.449,0.918,0.759,0.519],[10.678,21.348,-0.001,0.498,0.913,1.043,4.572],[9.429,21.789,0.156,0.572,0.83,0.601,3.145],[-2.301,27.09,0.169,0.426,0.822,0.664,5.652],[-13.78,16.916,0.269,0.632,1.081,0.809,0.72],[-8.968,21.707,0.005,0.584,0.642,0.986,3.502],[16.155,16.373,0.493,0.47,0.658,0.814,4.786],[-5.01,22.137,-0.013,0.495,0.633,0.69,2.677],[-9.38,22.557,0.308,0.501,0.95,0.742,0.685],[-10.033,21.667,-0.17,0.285,0.884,0.654,0.536],[-3.165,25.359,0.37,0.306,0.842,0.713,4.777],[2.408,26.03,0.177,0.46,1.175,1.139,1.351],[9.072,23.502,0.067,0.12,0.716,0.862,4.422],[16.878,15.928,0.404,0.279,0.803,0.724,0.276],[1.637,28.269,0.32,0.641,1.231,1.104,0.074],[-13.345,15.749,-0.17,0.615,1.236,1.108,1.065],[-3.849,24.244,0.186,0.62,0.948,0.738,3.677],[-4.561,22.107,-0.17,0.66,0.952,0.783,2.382],[-0.819,27.827,0.067,0.252,0.618,0.953,0.269],[-17.417,17.114,0.123,0.308,1.209,1.193,3.299],[15.043,14.878,-0.007,0.288,0.896,0.842,5.419],[8.267,23.023,0.382,0.377,1.005,0.955,2.864],[-11.364,19.621,0.324,0.573,1.251,0.931,2.385],[-6.649,22.443,-0.088,0.286,1.172,1.136,0.104],[1.006,29.567,0.243,0.619,1.012,0.8,6.019],[-15.52,15.091,0.231,0.352,1.181,1.105,0.519],[-8.997,21.794,0.102,0.353,0.651,1.07,3.406],[3.812,25.191,0.31,0.285,0.797,0.976,6.232],[16.054,16.014,0.405,0.133,1.164,1.021,3.934],[-15.898,14.749,0.119,0.456,1.088,0.99,3.691],[16.245,15.03,0.022,0.517,1.249,0.834,2.199],[-10.491,22.238,0.199,0.411,1.099,0.598,5.578],[-7.04,23.444,0.358,0.155,1.127,0.573,4.837],[-5.485,23.265,0.255,0.654,0.894,0.877,1.889],[2.071,26.871,0.309,0.337,0.793,1.147,4.59],[-9.819,22.43,0.118,0.277,1.026,0.956,0.375],[10.529,20.849,0.051,0.597,1.201,0.751,1.025],[-7.977,22.325,0.235,0.566,0.726,0.627,5.639],[-16.757,15.456,0.057,0.27,1.179,0.606,5.241],[11.715,20.46,-0.017,0.242,0.771,1.001,2.68],[15.233,14.687,-0.08,0.362,0.676,0.818,2.302],[-0.187,29.021,0.005,0.118,0.797,1.131,5.091],[17.428,16.648,0.35,0.636,0.863,0.684,3.943],[12.651,16.839,-0.17,0.464,1.087,1.062,5.214],[7.942,23.91,0.359,0.568,1.212,1.066,5.566],[-18.35,18.119,0.192,0.429,0.972,0.724,4.03],[-3.778,23.628,0.022,0.384,0.798,0.55,4.232],[-13.183,16.487,0.191,0.464,1.113,0.693,4.25],[1.415,28.845,0.255,0.282,0.919,0.771,5.439],[-10.8,20.633,0.027,0.388,0.695,0.815,0.813],[-12.3,16.812,-0.17,0.289,0.779,0.786,0.021],[-0.612,27.332,-0.054,0.295,0.598,0.986,2.866],[16.999,15.471,0.312,0.556,0.652,0.613,4.998],[4.298,23.713,0.212,0.64,1.158,0.642,0.463],[-14.574,16.047,0.092,0.289,1.151,1.149,4.605],[-11.437,19.616,0.342,0.654,0.911,1.043,1.212],[15.05,14.814,-0.01,0.374,1.119,0.852,0.22],[-7.455,22.163,0.243,0.387,1.01,1.029,4.652],[-9.598,21.902,-0.08,0.644,0.841,0.788,0.602],[11.983,18.578,-0.17,0.367,0.959,0.909,5.418],[-9.786,22.62,0.13,0.203,0.726,0.816,4.377],[-8.122,22.084,0.221,0.257,1.084,0.791,2.654],[-11.952,18.356,-0.035,0.179,1.133,1.066,5.861],[-12.22,16.764,-0.17,0.416,0.593,1.116,5.074],[-7.164,22.186,-0.051,0.253,0.592,1.169,2.557],[17.739,16.121,0.126,0.581,0.846,0.905,3.216],[-15.541,13.429,-0.17,0.156,0.674,1.197,4.863],[13.26,16.602,0.232,0.426,1.021,1.034,4.956],[-17.573,16.368,-0.17,0.403,0.987,1.034,1.946],[3.737,23.901,0.031,0.366,1.12,1.095,0.242],[18.636,17.861,0.353,0.59,0.812,0.663,0.295],[-16.872,15.528,0.065,0.311,1.053,0.896,5.93],[2.273,26.327,0.224,0.601,0.594,0.918,5.613],[8.405,23.754,0.232,0.523,0.923,0.965,5.802],[-12.368,17.756,0.306,0.279,0.615,0.601,4.187],[8.173,23.234,0.372,0.143,1.202,0.548,0.32],[16.653,16.155,0.437,0.168,0.909,1.16,2.49],[15.125,14.676,-0.04,0.665,0.627,0.795,0.836],[18.922,18.812,0.15,0.58,0.809,0.893,4.824],[6.545,20.988,-0.17,0.536,0.901,0.968,1.401],[1.557,27.341,0.033,0.415,1.026,1.121,1.147],[-6.423,23.706,0.287,0.252,0.966,0.911,1.318],[-18.645,18.005,0.234,0.277,0.933,0.893,5.267],[5.974,21.332,-0.17,0.133,1.108,0.718,4.029],[5.47,22.533,0.239,0.604,0.686,0.711,2.179],[7.962,23.887,0.357,0.314,0.642,0.779,2.749],[7.31,22.323,0.111,0.161,1.121,0.57,5.304],[12.904,16.552,0.032,0.631,1.048,0.799,5.379],[0.857,29.278,0.231,0.165,0.735,0.852,3.316],[-16.956,16.414,-0.001,0.504,1.2,1.08,4.171],[8.447,22.428,-0.17,0.289,0.681,0.912,0.698],[18.35,17.111,0.113,0.391,0.777,0.872,2.212],[-10.148,22.177,0.141,0.369,0.664,0.745,0.117],[18.941,18.063,0.225,0.301,0.847,0.929,5.022],[-12.232,18.008,0.159,0.395,0.895,0.686,2.28],[-11.214,19.08,-0.17,0.133,0.942,0.686,4.003],[16.495,14.678,-0.17,0.192,0.651,0.775,0.141],[-12.519,16.987,0.344,0.372,0.773,1.006,2.797],[-0.08,28.921,-0.025,0.27,1.172,1.156,5.575],[-13.687,16.174,0.268,0.401,1.241,0.863,4.749],[-6.447,22.392,-0.17,0.612,0.768,0.791,3.424],[-15.512,14.946,0.228,0.52,0.893,0.806,2.138],[-1.974,26.323,-0.17,0.176,0.672,0.743,2.06],[8.647,22.539,-0.063,0.495,0.735,0.669,3.454],[18.518,17.552,0.305,0.431,0.624,0.63,5.864],[-9.068,21.757,-0.003,0.386,0.661,1.072,6.031],[-2.286,27.4,0.272,0.273,1.092,0.571,5.427],[14.077,13.992,-0.17,0.25,0.959,0.673,4.479],[10.584,21.33,0.022,0.561,1.097,1.051,3.74],[-16.769,15.733,0.016,0.165,0.814,0.673,5.056],[12.372,17.522,-0.17,0.239,0.709,0.96,3.526],[-1.173,27.561,0.225,0.172,0.73,1.154,4.617],[-8.574,21.38,-0.17,0.644,0.88,0.963,4.454],[-2.4,27.611,0.287,0.261,1.227,0.954,5.359],[-4.154,23.071,0.1,0.21,1.051,1.17,4.17],[18.347,17.323,0.191,0.53,1.17,0.795,5.219],[-17.908,17.915,0.194,0.43,1.259,0.873,4.427],[-10.493,22.525,0.199,0.154,0.797,0.868,1.048],[14.305,14.331,0.195,0.477,0.747,0.799,1.96],[-9.561,23.226,0.293,0.444,1.202,0.954,1.157],[1.042,29.249,0.251,0.136,1.246,0.578,1.634],[7.61,23.665,0.285,0.335,0.909,0.555,2.444],[-17.155,17.104,0.054,0.385,0.861,0.668,1.259]],"lights":[[-11.2,19.798,0.315],[-9.4,22.278,0.308],[-6.72,22.848,0.306],[-4.4,22.717,0.066],[-3.78,23.968,0.189],[0.08,28.51,0.066],[4.75,23.536,0.363],[7.98,22.98,0.356],[9.16,22.335,0.27],[11.54,19.737,0.074],[12.77,17.214,0.066]]}
const lanterns=atlas.lights.map(([x,y,z])=>[x,z+.721,y])
const inst=gl.getExtension('ANGLE_instanced_arrays')
const groves={}
for(const [key,str] of Object.entries(atlas.meshes)){
 const a=Uint8Array.from(atob(str),c=>c.charCodeAt(0)),v=new DataView(a.buffer)
 const nv=v.getUint16(0,true),nt=v.getUint16(2,true)
 const verts=new Float32Array(nv*7),ids=new Uint16Array(nt*3)
 let p=4
 for(let i=0;i<nv;i++,p+=9){
  const j=i*7
  for(let k=0;k<3;k++){
   verts[j+k]=v.getInt16(p+k*2,true)/22000
   verts[j+k+3]=v.getInt8(p+k+6)/127
  }
 }
 for(let i=0;i<nt;i++,p+=7)for(let k=0;k<3;k++){
  const index=ids[3*i+k]=v.getUint16(p+k*2,true)
  verts[index*7+6]=v.getUint8(p+6)
 }
 groves[key]={verts:buffer(verts),ids:buffer(ids,gl.ELEMENT_ARRAY_BUFFER),count:ids.length,data:[]}
}
function place(key,x,y,z,a,w,d,h,occ){
 groves[key].data.push(x,y,z,a,w,d,h,occ)
}
for(const [x,y,z,H,r,width,mid] of atlas.trees){
 if(abs(x)<4.)continue
 place('Stem',x,y,z,r,H*width,H*width,H,.82)
 for(let i=0;i<atlas.branches.length;i++){
  if(mid&&i%3===2)continue
  const [a,radius,level,w]=atlas.branches[i]
  const s=H*width*radius
  const low=mid||i%3===1||H<2.75||innerWidth<630&&i%4!==0
  place(low?'MidSpray':'Spray',x,y,z+H*level,a+r,s,s*w,s,.59+.41*level+.076*sin(i*3.5+r))
 }
}
for(const [i,[x,y,z,r,sy,sz,a]] of atlas.rocks.entries())place('Boulder'+i%2,x,y,z,a,r,r*sy,r*sz,.95)
for(const [x,y,z] of atlas.lights)place('Lamp',x,y,z,0,1,1,1,1)
// A shelf of snow-covered stones in the near field. The camera moves past them on the descent.
const ledges=[[-2.11,8.68,-.22,.873],[-1.57,8.48,-.14,.472],[-2.91,9.13,-.16,.78],[-3.33,9.5,-.17,.495],[3.94,8.98,-.095,.67],[3.55,8.49,-.157,.638],[3.16,8.34,-.058,.385],[4.36,9.31,-.263,.639]]
for(const [i,[x,z,y,r]] of ledges.entries())place('Boulder'+i%2,x,z,y,i*1.48,r,.83*r,.76*r,.945)
for(const batch of Object.values(groves)){
 batch.attributes=new Float32Array(batch.data);batch.instances=buffer(batch.attributes)
}
const moonShadow=target()
const forest=program(`
 attribute vec3 vtx,nrm;
 attribute float surfaceID;
 attribute vec4 pose,stretch;
 uniform vec4 cam;
 uniform float mirror,aspect,bake;
 varying vec3 pt,n;
 varying vec2 info;
 void main(){
  vec2 cs=vec2(cos(pose.w),sin(pose.w));
  mat2 spin=mat2(cs.x,cs.y,-cs.y,cs.x);
  vec3 q=vtx*stretch.xyz;
  vec3 norm=nrm/stretch.xyz;
  pt=(vec3(spin*q.xy,q.z)+pose.xyz).xzy;
  n=normalize(vec3(spin*norm.xy,norm.z)).xzy;
  info=vec2(surfaceID,stretch.w);
  vec3 r=pt-cam.xyz;
  float up=mirror*pt.y-cam.y;
  gl_Position=vec4(r.x*2.05/aspect,up*2.05+(cam.w*2.-1.)*r.z,r.z*.995-1.08,r.z);
  if(bake>.5)gl_Position=vec4((pt.x+.81*pt.y)/22.,(pt.z+.4*pt.y-23.)/13.,.83-.149*pt.y,1.);
 }`,`
 precision highp float;
 varying vec3 pt,n;
 varying vec2 info;
 uniform vec4 cam;
 uniform float bake;
 uniform sampler2D noiseTex;
 `+lightGL+`
 void main(){
  if(bake>.5){gl_FragColor=vec4(pt.y/12.,0.,0.,1.);return;}
  if(pt.y<-.005)discard;
  float type=info.x;
  vec3 normal=normalize(n);
  float side=max(0.,dot(normal,normalize(vec3(-.81,1.,-.4))));
  float facing=clamp(dot(normal,normalize(cam.xyz-pt)),0.,1.);
  float glint=pow(1.-facing,3.);
  float shadow=occlusion(pt);
  float scatter=.49+.51*clamp(normal.y*.68+.32,0.,1.);
  float grain=texture2D(noiseTex,(pt.xy+pt.z*.35)*.316).r;
  vec3 fog=vec3(.19,.319,.482);
  vec3 sun=vec3(.435,.61,.73)*side*(1.-.92*shadow);
  vec3 bounce=vec3(.182,.249,.378)*scatter*(1.-.34*shadow);
  vec3 direct=warmth(pt);
  vec3 base=vec3(.87,.96,1.);
  if(type>.5)base=type<1.5?vec3(.027,.117,.149):type<2.5?vec3(.07,.198,.22):type<3.5?vec3(.226,.105,.09):type<4.5?vec3(.127,.161,.193):vec3(.26,.169,.089);
  vec3 c=(bounce+sun+direct)*base*(.9+.16*grain)*info.y;
  if(type<.5){
   c+=vec3(.074,.129,.192)*glint*(.59+.41*side);
   c+=vec3(.06,.133,.201)*max(0.,-normal.x)*info.y;
  }else if(type<2.5)c+=vec3(.015,.034,.062)*glint;
  if(type>5.5)c=vec3(1.88,1.072,.417);
  float depth=pt.z-cam.z;
  c=c*vec3(.934,.694,.856)+vec3(.069,.018,.067);
  vec3 mist=mix(vec3(.455,.285,.428),vec3(.866,.494,.496),exp(-4.43*abs(pt.x/depth)));
  c=mix(c,mist,.649*smoothstep(12.,29.,depth)+.138*exp(-2.*pt.y));
  gl_FragColor=vec4(c,clamp(depth/48.,.001,1.));
 }`)
function trees(sign,bake){
 use(forest,sign)
 gl.uniform1f(forest.u('bake'),bake?1:0)
 sampler(forest,'shadowMap',3,bake?pattern:moonShadow.tex)
 const first=gl.getAttribLocation(forest.p,'pose'),second=gl.getAttribLocation(forest.p,'stretch')
 for(const batch of Object.values(groves)){
  if(!batch.data.length)continue
  gl.bindBuffer(gl.ARRAY_BUFFER,batch.verts)
  attribute(forest,'vtx',3,7,0);attribute(forest,'nrm',3,7,3);attribute(forest,'surfaceID',1,7,6)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,batch.ids)
  if(inst){
   gl.bindBuffer(gl.ARRAY_BUFFER,batch.instances)
   attribute(forest,'pose',4,8,0);attribute(forest,'stretch',4,8,4)
   inst.vertexAttribDivisorANGLE(first,1);inst.vertexAttribDivisorANGLE(second,1)
   inst.drawElementsInstancedANGLE(gl.TRIANGLES,batch.count,gl.UNSIGNED_SHORT,0,batch.data.length/8)
   inst.vertexAttribDivisorANGLE(first,0);inst.vertexAttribDivisorANGLE(second,0)
  }else{
   gl.disableVertexAttribArray(first);gl.disableVertexAttribArray(second)
   for(let j=0;j<batch.data.length;j+=8){
    gl.vertexAttrib4fv(first,batch.attributes.subarray(j,j+4));gl.vertexAttrib4fv(second,batch.attributes.subarray(j+4,j+8))
    gl.drawElements(gl.TRIANGLES,batch.count,gl.UNSIGNED_SHORT,0)
   }
  }
 }
 gl.disableVertexAttribArray(first);gl.disableVertexAttribArray(second)
}
function bakeSilhouettes(){
 const n=min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),2048)
 gl.activeTexture(gl.TEXTURE0);moonShadow.resize(n,n)
 gl.viewport(0,0,n,n);gl.enable(gl.DEPTH_TEST)
 gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT)
 trees(1,true)
 gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null)
}

// A lacquered portal on basalt shoes. Both cameras draw the joinery, lights and their reflections.
const offerings=[],built=[]
const vermilion=[.647,.148,.109],wine=[.373,.072,.102],bronze=[.656,.363,.18],slate=[.091,.063,.124]
const bright=[1.615,1.169,.734],silk=[1.159,.772,.495]
const face=(a,b,c,d,tint,k=1)=>{
 const U=b.map((v,i)=>v-a[i]),V=c.map((v,i)=>v-a[i])
 const m=[U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0]]
 const r=Math.hypot(...m)||1
 for(const pt of [a,b,c,a,c,d])built.push(...pt,...m.map(n=>n/r),...tint,k)
}
function timber(x,y,z,w,h,d,rgb,k=1,curve=0){
 const pos=(u,v,j)=>[x+u*w*.5,y+v*h*.5+curve*pow(abs(u),2.45),z+j*d*.5]
 const n=curve?48:1
 for(let i=0;i<n;i++){
  const a=i/n*2-1,b=(i+1)/n*2-1
  face(pos(a,-1,-1),pos(a,1,-1),pos(b,1,-1),pos(b,-1,-1),rgb,k)
  face(pos(a,-1,1),pos(b,-1,1),pos(b,1,1),pos(a,1,1),rgb,k)
  face(pos(a,1,-1),pos(a,1,1),pos(b,1,1),pos(b,1,-1),rgb,k)
  face(pos(a,-1,-1),pos(b,-1,-1),pos(b,-1,1),pos(a,-1,1),rgb,k)
 }
 for(const a of [-1,1])face(pos(a,-1,-1),pos(a,1,-1),pos(a,1,1),pos(a,-1,1),rgb,k)
}
function column(x,z,r1,r2,b,h,rgb){
 const count=56
 const P=(i,v)=>[x+(v?r2:r1)*cos(2*PI*i/count),b+v*h,z+(v?r2:r1)*sin(2*PI*i/count)]
 for(let i=0;i<count;i++){
  face(P(i,0),P(i,1),P(i+1,1),P(i+1,0),rgb,2)
  face(P(i,1),[x,b+h,z],P(i+1,1),P(i+1,1),rgb)
 }
}
const gateX=.92,gZ=16.77
for(let s of [-1,1]){
 const x=gateX+s*1.97
 column(x,gZ,.246,.187,-.19,5.14,vermilion)
 for(const [y,w,h,rgb] of [[-.21,.278,1.093,slate],[.853,.29,.064,bronze],[.926,.263,.033,slate],[4.769,.246,.064,wine],[4.827,.268,.039,bronze],[4.861,.302,.052,slate]])column(x,gZ,w,w,y,h,rgb)
 for(let j of [-1,1]){
  column(x,gZ+j*.687,.109,.086,-.19,3.577,wine)
  column(x,gZ+j*.687,.121,.121,-.165,.968,slate)
  timber(x,3.343,gZ+j*.687,.263,.056,.3,bronze)
  for(const y of [1.296,2.981])timber(x,y,gZ+j*.581,.113,.124,1.074,vermilion)
 }
 timber(x,3.487,gZ,.241,.176,2.352,vermilion)
 timber(x,3.644,gZ,.613,.063,.672,wine)
 timber(x,3.732,gZ,.729,.113,.539,vermilion)
 timber(x,3.814,gZ,.793,.027,.58,bronze)
 for(let j of [-1,1])timber(x+.333*j,4.013,gZ,.064,.37,.312,bronze)
}
timber(gateX,4.016,gZ,6.553,.374,.263,vermilion)
timber(gateX,4.215,gZ,6.634,.055,.293,wine)
timber(gateX,4.54,gZ,.328,.794,.244,vermilion)
timber(gateX,4.453,gZ-.178,.533,.78,.105,bronze)
timber(gateX,4.453,gZ-.242,.472,.717,.044,slate)
for(let i=0;i<12;i++){
 const a=i*PI/6
 timber(gateX+.134*cos(a),4.446+.134*sin(a),gZ-.274,.019,.019,.012,bright,3)
}
timber(gateX,4.447,gZ-.28,.087,.085,.024,silk,3)
for(const [y,w,h,d,tint] of [[4.856,7.054,.142,.42,wine],[4.962,7.258,.136,.541,vermilion],[5.068,7.489,.085,.677,bronze],[5.174,7.646,.149,.757,slate],[5.256,7.727,.026,.822,[.825,.683,.744]]])timber(gateX,y,gZ,w,h,d,tint,1,.214)
const gateStructureSize=built.length/10
function pilgrim(x,z,h,angle){
 const r=.311*h
 const at=(i,y,scale)=>[x+r*scale*cos(angle+i*PI/2),h*y,z+r*scale*sin(angle+i*PI/2)]
 for(let i=0;i<4;i++){
  for(const [b,y,w,col,k] of [[-.06,.163,1.29,slate,1],[.162,.93,1.,i%2?silk:bright,3],[.928,.982,1.15,bronze,1]])face(at(i,b,w),at(i,y,w),at(i+1,y,w),at(i+1,b,w),col,k)
  face(at(i,.981,1.16),at(i+1,.981,1.16),[x,h,z],[x,h,z],bright,3)
  face(at(i,.16,1.025),at(i,.928,1.025),at(i+.065,.928,1.025),at(i+.065,.16,1.025),wine,1)
 }
 offerings.push([x,h*.54,z,h])
}
let rng=18452
const chance=()=>((rng=rng*16807%2147483647)/2147483647)
for(let i=0;i<242;i++){
 const z=12.3+12.1*sqrt(chance()),x=gateX+(chance()-.5)*32
 if(z>shore(x)-.65||abs(x-gateX)<1.46&&chance()<.71||abs(abs(x-gateX)-1.97)<.38&&abs(z-gZ)<1.37)continue
 if(offerings.some(([X,_,Z])=>(x-X)**2+(z-Z)**2<.183))continue
 pilgrim(x,z,.213+chance()*.219,chance()*PI)
}
for(const [x,z,h] of [[-2.469,10.69,.464],[4.428,11.1,.441],[-1.397,9.21,.317],[3.568,9.57,.329],[-3.84,12.17,.419],[1.912,12.62,.283],[-.281,12.781,.231],[2.99,13.31,.292]])pilgrim(x,z,h,.72)
const gateBuf=buffer(new Float32Array(built)),gateCount=built.length/10
built.length=0
const gateShader=program(`
 attribute vec3 xyz,N,col;
 attribute float kind;
 uniform vec4 cam;
 uniform float aspect,mirror,structure;
 varying vec3 world,n,base;
 varying float type;
 void main(){
  vec3 pt=xyz;
  float portrait=clamp(aspect*1.217,.36,1.);
  if(structure>.5){
   pt.x=.92+(pt.x-.92)*portrait;
   pt.y*=.634+.366*portrait;
  }
  vec3 p=pt-cam.xyz;
  world=pt;n=N;type=kind;base=col;
  gl_Position=vec4(2.05*p.x/aspect,2.05*(pt.y*mirror-cam.y)+(2.*cam.w-1.)*p.z,p.z*.995-1.08,p.z);
 }`,`
 precision highp float;
 varying vec3 world,n,base;
 varying float type;
 uniform sampler2D noiseTex;
 uniform vec4 cam;
 uniform float travel;
 void main(){
  if(world.y<-.034)discard;
  float d=world.z-cam.z;
  vec3 view=normalize(cam.xyz-world);
  vec3 N=normalize(n);
  if(dot(view,N)<0.)N=-N;
  float side=dot(N,normalize(vec3(-.66,.78,-.22)));
  float rim=pow(max(0.,1.-dot(view,N)),3.);
  float glint=pow(max(0.,dot(N,normalize(view+vec3(-.49,.54,.449)))),33.);
  float timber=texture2D(noiseTex,(world.xy+world.z*.37)*(type>1.5?vec2(.65,.018):vec2(.017,.544))).r;
  vec3 color=base*(.652+.424*side+timber*.125);
  color+=vec3(.368,.153,.127)*rim+vec3(.695,.321,.194)*glint;
  color+=vec3(.116,.057,.116)*exp(-.893*world.y);
  color*=.844+.156*smoothstep(0.,.234,abs(world.y-4.76));
  if(type>2.5)color=base*min(1.04,.921+.241*world.y);
  if(type>1.5&&type<2.5){
   color+=vec3(.174,.053,.021)*pow(max(0.,dot(N,normalize(vec3(-.75,0.,-.68)))),6.5);
   color*=.97-.21*exp(-12.*abs(world.y-3.68));
  }
  color=mix(color,vec3(.81,.537,.583),.35*smoothstep(9.,25.,d));
  gl_FragColor=vec4(color,clamp(d/48.,.001,.999));
 }`)
function gate(sign){
 use(gateShader,sign);gl.bindBuffer(gl.ARRAY_BUFFER,gateBuf)
 for(const [name,start]of [['xyz',0],['N',3],['col',6],['kind',9]])attribute(gateShader,name,name==='kind'?1:3,10,start)
 gl.uniform1f(gateShader.u('structure'),1)
 gl.drawArrays(gl.TRIANGLES,0,gateStructureSize)
 gl.uniform1f(gateShader.u('structure'),0)
 gl.drawArrays(gl.TRIANGLES,gateStructureSize,gateCount-gateStructureSize)
}
function papers(w,h){
 if(travel<.22)return
 g.save();g.globalAlpha*=ease((travel-.22)/.71)
 for(const [x,y,z,H] of offerings){
  const d=z-cam[2],r=h*1.025/d
  if(d<1.13)continue
  const X=w*.5+(x-cam[0])*r,Y=h*(1-cam[3])+(cam[1]-y)*r
  if(X<-35||X>w+35||Y>h+36)continue
  const k=.9+.1*cos(time*2.8+x*1.57+z)
  glow(X,Y,r*H*1.87,'255,135,71',.287*k)
  glow(X,Y,r*H*.767,'255,201,108',.314*k)
 }
 g.restore()
}
const big=gl.getExtension('OES_element_index_uint')
const compressed=big?new Float32Array(mesh):new Float32Array(indices.length*6)
if(!big)for(let i=0;i<indices.length;i++)for(let j=0;j<6;j++)compressed[6*i+j]=mesh[indices[i]*6+j]
const geo=buffer(compressed),elements=big?buffer(new Uint32Array(indices),gl.ELEMENT_ARRAY_BUFFER):null
const count=indices.length
mesh.length=indices.length=0
// Cut-glass fish. Explicit triangular planes, fins, and articulated caudal fork.
const deriv=gl.getExtension('OES_standard_derivatives')
const prisms=program(`
 attribute vec3 pt,coord;
 attribute vec4 tint;
 uniform vec4 cam;
 uniform float aspect,submerged;
 varying vec3 edge;
 varying vec4 color;
 varying float depth;
 void main(){
  vec3 p=pt-cam.xyz;
  gl_Position=vec4(p.x*2.05/aspect,p.y*2.05+(cam.w*2.-1.)*p.z,mix(p.z*.995-1.08,p.z*.997-.89,submerged),p.z);
  edge=coord;color=tint;depth=p.z;
 }`,(deriv?'#extension GL_OES_standard_derivatives : enable\n':'')+`
 precision highp float;
 varying vec3 edge;
 varying vec4 color;
 varying float depth;
 uniform sampler2D scenery;
 uniform vec2 res;
 uniform float t,submerged;
 void main(){
  vec2 st=gl_FragCoord.xy/res;
  vec4 back=submerged>.5?vec4(.081,.19,.352,1.):texture2D(scenery,st);
  if(back.a<.994&&back.a*48.<depth-.12)discard;
  vec3 w=`+(deriv?'max(fwidth(edge),vec3(.0001))':'vec3(.066)')+`;
  vec3 bary=edge/w;
  float d=min(bary.x,min(bary.y,bary.z));
  float rim=1.-smoothstep(.045,.932,d);
  float cusp=1.-smoothstep(.73,3.44,bary.x+bary.y);
  float ray=.5+.5*sin(dot(st,vec2(43.,-13.))+t*1.92);
  vec3 glass=color.rgb*(.931+.145*ray)+.142*back.rgb;
  vec3 glint=mix(glass,vec3(.964,.984,1.)+.33*glass,rim*.968);
  glint+=.109*exp(-.47*d)+.28*cusp;
  gl_FragColor=vec4(glint,min(1.,color.a*(1.+rim*.49)));
 }`)
const prismData=new Float32Array(320000),prismBuf=buffer(prismData,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW)
const gems=[[.079,.672,1.],[1.,.479,.11],[.887,.242,.892]], facets=[]
const axes=[[.545,.019,.036],[.435,.131,.105],[.19,.201,.158],[-.058,.199,.149],[-.336,.139,.106],[-.602,.047,.051]]
function plate(a,b,c,k=0){facets.push([a,b,c,k,.88+.24*chance()])}
const levels=axes.map(([x,r,D],i)=>Array.from({length:7},(_,j)=>{
 const u=(j+.36*(i%2))*2*PI/7
 return [x+(.5-chance())*.053,r*cos(u)-.007,D*sin(u)]
}))
for(let i=1;i<levels.length;i++)for(let j=0;j<7;j++){
 const k=(j+1)%7,a=levels[i-1][j],b=levels[i-1][k],c=levels[i][k],d=levels[i][j]
 if(i%2){plate(a,c,d);plate(a,b,c)}else{plate(a,b,d);plate(b,c,d)}
}
for(let j=0;j<7;j++)plate(levels[0][j],levels[0][(j+1)%7],[.569,0,0])
for(const sign of [-1,1]){
 const h=[-.566,.047*sign,0],tip=[-.986,.316*sign,.02],tip2=[-.878,.129*sign,-.023]
 plate(h,[-.884,.326*sign,-.011],tip,1)
 plate(h,tip,tip2,1);plate(h,tip2,[-.741,0,0],1);plate(h,[-.741,0,0],[-.584,-.016*sign,.011],1)
 const root=[.219,-.062,.126*sign],p=[-.169,-.359,sign*.284],q=[-.117,-.182,.287*sign]
 plate(root,p,q,1);plate(q,p,[-.217,-.347,.319*sign],1);plate(root,q,[.075,-.039,.149*sign],1)
}
plate([.137,.172,0],[-.144,.403,.01],[-.107,.206,.021],1)
plate([-.107,.206,.021],[-.144,.403,.01],[-.284,.191,0],1)
plate([-.107,.206,.021],[-.284,.191,0],[-.296,.121,-.021],1)
let vi=0,ii=0
function gemFish(id,P,size,yaw,pitch,roll,beat,alpha){
 const col=gems[id],cr=cos(roll),sr=sin(roll),cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch)
 function at(p){
  const [a,b,c]=p,tail=clamp(.321-a)
  const flex=tail*tail*sin(beat+4.31*a)
  const y=b*cr-c*sr+.038*flex,z=b*sr+c*cr+.218*flex
  const x=a*cp-y*sp
  return [P[0]+size*(x*cy-z*sy),P[1]+size*(a*sp+y*cp),P[2]+size*(x*sy+z*cy)]
 }
 for(const [u,v,w,fin,lit] of facets){
  const a=at(u),b=at(v),c=at(w)
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2]
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
  const k=(nz>0?-1:1)/(sqrt(nx*nx+ny*ny+nz*nz)||1)
  nx*=k;ny*=k;nz*=k
  const f=clamp(.32+.6*ny-.31*nx-.09*nz)
  const shine=clamp(.024+.6*f*f+.18*(1+nz)+.18*fin)
  for(let j=0;j<3;j++){
   const Q=j===0?a:j===1?b:c
   prismData[vi++]=Q[0];prismData[vi++]=Q[1];prismData[vi++]=Q[2]
   prismData[vi++]=+(j===0);prismData[vi++]=+(j===1);prismData[vi++]=+(j===2)
   for(let m=0;m<3;m++)prismData[vi++]=lit*((.47+.52*f)*col[m]+shine*(1.-col[m]*.63))
   prismData[vi++]=alpha*(.84-.105*fin)
  }
 }
}
const spirits=new Float32Array(12)
let surge=-10, ripple=[0,0,60], launch=[-9,-9,-9]
const fishSpots=[],splashAt=[null,null,null],tailTraces=[[],[],[]]
function flight(i,t){
 const length=[5.26,6.21,5.76][i],phase=(t/length+[.156,.586,.86][i])%1
 const dt=t-launch[i]
 const direction=i===1?-1:1,angle=2*PI*phase
 const speed=[5.91,5.6,6.425][i],duration=2*speed/9.81
 const age=dt<2.5?dt*.81:(phase-.071)*length*.81
 const jump=clamp(age/duration)
 const height=speed*duration*jump*(1-jump)
 const depth=[6.2,4.61,9.19][i]+.62*cos(angle+.6)
 const width=depth*aspect/1.025
 const x=cam[0]+[-.108,.171,-.036][i]*width+sin(angle-1.5)*width*.193*direction
 const y=-.216+.052*sin(t*1.74+i)+height
 const size=[1.013,.827,1.166][i]*min(1,.34+.66*aspect)
 const yaw=Math.atan2(-.62*sin(angle+.6),.193*width*cos(angle-1.5)*direction)
 const pitch=Math.atan((1-2*jump)*speed/3.36)*min(1,jump*9,(1-jump)*9)
 const pos=[x,y,cam[2]+depth],fluke=2*PI*t*(.83+.057*i)+i*2
 const cz=cos(yaw),sz=sin(yaw),cp=cos(pitch),sp=sin(pitch)
 const fx=.5+(x-cam[0])*1.025/aspect/depth,fy=1-cam[3]+(cam[1]-y)*1.025/depth
 const last=fishSpots[i]
 if(last&&(y>0)!==(last[4]>0)&&travel>.65)splashAt[i]=[x,pos[2],t,y>0?1:-1]
 const splash=splashAt[i],elapsed=splash?t-splash[2]:22
 spirits.set([x,y,pos[2],elapsed],i*4)
 const trail=tailTraces[i]
 if(!last||last[6]<t-.02)trail.push([pos[0]-.36*cz*cp*size,y-.36*sp*size,pos[2]-.36*sz*cp*size,t])
 while(trail.length&&trail[0][3]<t-.96)trail.shift()
 fishSpots[i]=[fx,fy,size*1.025/depth,fluke,y,jump,t]

 gemFish(i,pos,size*1.06,yaw,pitch,.12*sin(fluke*.37),fluke,(.524+.476*ease((y+.24)*3.91))*ease((travel-.26)*2.23))
}
// Both the shoal and its long dust stream use the same spatial spline.
const runes=Array.from({length:648},()=>[chance(),chance(),chance(),chance()])
const flecks=Array.from({length:3970},()=>[chance(),chance(),chance(),chance()])
const signals=[]
function shoalFlow(u,v,z,t){
 const a=u*.281+.09*t
 const center=9.268+.874*sin(a)+.73*sin(.169*u+z*.245)+.166*u-.026*(z-19.)
 return center+v*(.47+.33*cos(a))+.083*sin(u*1.37+v+t)
}
function skySwim(){
 signals.length=0
 // Two groups at different elevations. Travel moves past the first and below the second.
 const short=min(1,aspect/1.63)
 for(let j=0;j<8;j++){
  const low=j>=4,i=j%4
  const a=time*.16+i*.189+(.09+.103*low)
  const v=Math.sin(a),u=Math.cos(a)
  const z=(low?11.81:11.34)+[0,1.19,2.94,6.69][i]+1.06*u
  const d=z-cam[2]
  let x=low?.92+short*([2.92,1.86,4.39,-4.84][i]+1.53*v):-.95+short*([2.53,1.43,3.48,-6.43][i]+1.17*v)
  let y=(low?[3.58,3.054,3.79,5.35][i]:[10.97,10.24,12.76,11.36][i])+.29*sin(a*2.2+i)+.086*sin(1.01*time+j)
  const phone=1-ease((aspect-.57)/.47)
  if(!low){
   const px=[.332,.271,.159,-.343][i]+.046*v
   x+=phone*(-.95+px*aspect*d/1.025-x)
   y+=phone*(5.84+(.675-[.115,.172,.074,.103][i]+.021*sin(a*1.69+i))*d/1.025-y)
  }else{
   y+=phone*[.17,-.131,.679,.435][i]
   if(i===2)x-=phone*2.1
  }
  const size=(low?[1.386,.801,.624,.989][i]:[1.948,1.066,.729,1.165][i])*min(1,.16+.89*aspect)*(1-phone*(low?.2:.231))
  const yaw=.37*sin(a)+.128*sin(.51*time+2*i)+(i===3?PI:0.)
  const pitch=.133+.144*cos(a*2.2+i)+.073*cos(1.01*time+j)
  const transparent=(low?ease((travel-.48)*2.29):1-ease(travel*1.53))*(i===3?.736:1.)
  if(y-cam[1]<(1.13-cam[3])*d+size&&transparent>.001&&d>1.){
   gemFish(i%3,[x,y,z],size,yaw,pitch,.21*sin(.621*time+j),time*2.57+j,transparent)
   signals.push([x,y,z,size,i%3,transparent])
  }
 }
}
function drawFish(){
 skySwim()
 drawPrisms(false)
}
function drawPrisms(deep){
 use(prisms)
 gl.uniform1f(prisms.u('submerged'),deep?1:0)
 if(deep)gl.uniform4fv(prisms.u('cam'),eye)
 sampler(prisms,'scenery',1,land.tex);gl.uniform2f(prisms.u('res'),canvas.width,canvas.height)
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.DEPTH_TEST)
 gl.bindBuffer(gl.ARRAY_BUFFER,prismBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,prismData.subarray(0,vi))
 attribute(prisms,'pt',3,10,0);attribute(prisms,'coord',3,10,3);attribute(prisms,'tint',4,10,6)
 gl.drawArrays(gl.TRIANGLES,0,vi/10)
 gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND)
}
function plume(w,h){
 g.save()
 const alpha=1
 for(const [x,y,z,s,id,a]of signals){
  const m=h*1.025/(z-cam[2])
  g.globalAlpha=alpha*a
  glow(w*.5+(x-cam[0])*m,h*(1-cam[3])+(cam[1]-y)*m,m*s*.844,['122,194,255','255,183,98','255,144,255'][id],.235)
  // Fine phosphorescent trail receding from the sweeping tail.
  const X=w*.5+(x-cam[0])*m,Y=h*(1-cam[3])+(cam[1]-y)*m
  const side=x<cam[0]?-1:1
  for(let i=0;i<114;i++){
   const [l,v,c,q]=runes[i+id*93],b=(time*.346+l)%1
   const xx=X-side*m*s*(.442+1.359*b+.19*q)
   const yy=Y+m*s*(.085+.247*b+.092*sin(4.*b+time*.879)+(.067+.342*b)*(2*c-1))
   g.globalAlpha=alpha*a*(1.-b)*(.53+.4*sin(time*2.35+v*23.))
   const radius=min(1.618,.0126*m*s)*(.675+1.12*q)
   g.fillStyle=id===0?'#95dbff':id===1?'#ffd39d':'#ffacf3';g.fillRect(xx,yy,radius,radius)
   if(i%8===0)glow(xx,yy,radius*4.8,'164,212,255',.438)
  }
 }
 g.globalAlpha=alpha
 for(let j=0;j<flecks.length;j++){
  const fish=j<runes.length
  const [a,b,c,e]=fish?runes[j]:flecks[j]
  const x=(a*56+time*(fish?.883:.163)+56)%56-28,z=13.+19.*b+1.55*cos(.238*time+a*23)
  const D=z-cam[2],k=h*1.025/D
  if(D<=1||abs(x-cam[0])>aspect*D*.51)continue
  const y=shoalFlow(x,(c-.5)*(fish?2.08:4.843),z,time)+(fish?0:.867*sin(e*91.4+.33*time))
  const X=w*.5+(x-cam[0])*k,Y=h*(1-cam[3])+(cam[1]-y)*k
  if(Y< -9||Y>h*.628)continue
  const f=(.52+.4*sin(4.03*e+time*1.39+.53*x))*ease((.628-Y/h)*5.2)
  const color=e<.29?'255,192,166':e<.62?'184,232,255':'237,225,255'
  if(!fish){
   const r=min(1.69,k*(.0095+.017*e))
   g.globalAlpha=alpha*f*.84;g.fillStyle='rgb('+color+')';g.fillRect(X,Y,r,r)
   if(j%13===0)glow(X,Y,r*4.5,color,.472)
  }else{
   const r=(.062+.238*e**2)*k
   g.save();g.globalAlpha=alpha*(.337+.615*f);g.translate(X,Y)
   g.rotate(-.103-.222*cos(x*.281+.09*time)-.078*sin(x*1.37+c+time))
   const bend=.19*sin(e*83+time*4.)
   g.fillStyle='rgb('+color+')';g.beginPath()
   for(const [u,v] of [[.51,0],[.32,-.129],[.026,-.156],[-.38,-.03],[-.64,-.208+bend],[-.583,bend],[-.655,.192+bend],[-.39,.04],[.09,.144],[.349,.089]])g.lineTo(u*r,v*r)
   g.closePath();g.fill();g.restore()
  }
 }
 g.restore()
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
  albedo+=vec3(.102,.356,.775)*caustic*cloud*(.44+3.76*c.g);
  float mist=1.-exp(-.093*depth);
  vec3 fog=mix(vec3(.006,.062,.194),vec3(.019,.213,.489),smoothstep(-5.2,-1.63,p.y));
  gl_FragColor=vec4(mix(albedo*vec3(.54,.623,1.582)+vec3(.004,.025,.106),fog,mist),1.);
 }`)
const dome=program(VS,uniforms+`
 uniform vec4 eye;
 void main(){
  float up=uv.y-eye.w;
  vec2 p=vec2((uv.x-.5)*aspect,up);
  vec3 c=mix(vec3(.002,.066,.211),vec3(.014,.221,.542),smoothstep(-.25,.48,up));
  vec2 surf=eye.xz+vec2(p.x,1.)*(-eye.y)/max(.025,up);
  float wave=fbm(surf*vec2(1.3,1.16)+vec2(t*.24,-t*.33));
  float d=length(vec2(p.x+.067,p.y-.496));
  c+=smoothstep(.04,.27,up)*(.13+pow(wave,4.)*3.2)*vec3(.032,.392,.868);
  c+=vec3(.31,.666,1.)*exp(-5.*d)*(.34+.815*wave);
  float shimmer=smoothstep(.24,.49,up);
  vec2 tiles=surf*vec2(.837,.629)+.58*wave;
  float sparks=N(floor(tiles));
  vec2 th=fract(tiles)-.5;
  c+=vec3(.528,.807,.985)*shimmer*smoothstep(.739,.901,sparks)*exp(-35.*dot(th,th));
  c+=vec3(.058,.208,.437)*shimmer*(1.-smoothstep(.032,.082,abs(wave-.46)));
  gl_FragColor=vec4(c,1.);
 }`)
// Orthographic page motion between two fixed perspective views.
// The horizon and the lakebed keep their scale throughout native scroll.
const layer=target()
const veil=program(VS,uniforms+`
 uniform sampler2D abyss,surfaceFrame;
 uniform float dive;
 void main(){
  float boundary=uv.y-dive;
  if(boundary>.038) {
   gl_FragColor=texture2D(surfaceFrame,vec2(uv.x,boundary));
   return;
  }
  vec2 q=vec2(uv.x,min(.9998,1.+boundary));
  vec2 p=vec2((q.x-.5)*aspect,q.y);
  float k=(p.x+.067)/(1.28-p.y);
  float ray=.56*N(vec2(31.*k+t*.32,1.4))+.29*N(vec2(k*134.+t*.69,3.))+.15*N(vec2(8.*k+t*.11,2.));
  float beam=pow(ray,3.)*exp(-.87*abs(k))*(.16+q.y*q.y);
  vec2 drift=texture2D(noiseTex,q*.26+vec2(0.,-.005*t)).rg-.5;
  vec3 c=texture2D(abyss,clamp(q+drift*.0018,.001,.999)).rgb;
  c+=mix(vec3(.118,.456,.99),vec3(.414,.763,1.),.55+.43*cos(k*5.))*beam;
  c*=1.-.46*pow(length(q-.5)*1.22,2.);
  c+=.01*(N(gl_FragCoord.xy)-.5);
  if(boundary>-.048&&dive<.9999){
   vec3 lake=texture2D(surfaceFrame,vec2(uv.x,max(.0001,boundary))).rgb;
   float crossfade=smoothstep(-.048,.038,boundary);
   c=mix(c,lake,mix(step(0.,boundary),crossfade,smoothstep(0.,.07,min(dive,1.-dive))));
  }
  gl_FragColor=vec4(c,1.);
 }`)

const eye=new Float32Array(4)
function descend(){
 eye.set([.43,-3.4,9.04,.465])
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
 use(veil);gl.uniform1f(veil.u('dive'),dive);sampler(veil,'abyss',1,deepTarget.tex);sampler(veil,'surfaceFrame',2,layer.tex);quad(veil)
 gl.disable(gl.BLEND)
}

// Fish pass behind the cover grid. They share their faceted geometry with the fish over the water.
function school(){
 vi=0
 const narrow=min(1,.27+aspect*.61)
 for(let j=0;j<41;j++){
  const [u,v,w,r]=runes[110+j]
  const front=j<5,side=j%5===3||j%5===4?-1:1
  const z=front?14.+j*.612+.47*sin(.48*time+j):16.1+6.23*w+.73*sin(.26*time+v*23)
  const depth=z-eye[2]
  const pace=front?.047:.024+r*.018
  const progress=((front?[.137,.815,.402,.207,.664][j]:u)+pace*time)%1
  const arc=side*(progress-.5)*1.32
  const x=eye[0]+arc*depth*aspect/1.025
  const size=(front?[.665,.582,.354,.454,.582][j]:.156+.219*u)*narrow
  const crest=front?.438+.023*sin(5.*arc+.307*time+j*1.49):.275+.104*v+.12*sin(arc*4.1+.42*time+w)
  const y=eye[1]+depth*crest/1.025
  const yaw=(side>0?0:PI)+.26*cos(time*.45+r*29.)
  const pitch=.159*cos(5*arc+time*.307+j*1.49)
  if(abs(arc)>.51+size/(depth*aspect))continue
  gemFish(j%3,[x,y,z],size,yaw,pitch,.133*sin(.5*time+j),time*2.72+v*32.,front?.952:.408)
 }
 drawPrisms(true)
}

// SI frame. The collision atlas uses the same terrain and bough transforms as the draw calls.
const roof=new Float32Array(481*241)
roof.fill(-40)
function crown(x,z,y,w,h,power){
 for(let j=max(0,Math.floor((z-w-11)*10));j<241&&j<=(z+w-11)*10;j++){
  for(let i=max(0,Math.floor((x-w+24)*10));i<481&&i<=(x+w+24)*10;i++){
   const q=1-((i*.1-24-x)**2+(j*.1+11-z)**2)/(w*w)
   if(q>0)roof[j*481+i]=max(roof[j*481+i],y+h*q**power)
  }
 }
}
for(const [x,z,y,H,a,scale,low] of atlas.trees){
 for(let i=0;i<atlas.branches.length;i++){
  if(low&&i%3===2)continue
  const [angle,r,level,w]=atlas.branches[i],length=H*r*scale
  const X=length*cos(a+angle),Z=length*sin(a+angle)
  crown(x+.42*X,z+.42*Z,y+H*level,length*.42*w+.052,length*.19,.48)
  crown(x+.81*X,z+.81*Z,y+H*level-.035*length,length*.23*w+.044,length*.146,.51)
 }
}
for(const [x,z,y,r,sy,sz] of atlas.rocks)crown(x,z,y,r*(1+sy)/2,r*sz,.53)
for(const [x,z,y] of atlas.lights)crown(x,z,y+.84,.27,.19,.74)
function groundAt(x,z){
 if(z<11){
  if(z<7.65||z>10.5)return -40
  let h=-40
  for(const [X,Z,Y,r] of ledges){
   const d=1-((x-X)**2+((z-Z)/.83)**2)/r**2
   if(d>0)h=max(h,Y+.76*r*sqrt(d))
  }
  return h
 }
 if(z>=33){
  const u=clamp(x/145+.5)*319.999,v=clamp((z-30)/53)*108.999
  const i=u|0,j=v|0,a=u-i,b=v-j,k=j*321+i
  return (1-b)*((1-a)*snowHeight[k]+a*snowHeight[k+1])+b*((1-a)*snowHeight[k+321]+a*snowHeight[k+322])
 }
 const b=bank(x,z)
 return abs(x)>24?b:max(b,roof[Math.round((z-11)*10)*481+Math.round((x+24)*10)])
}
const smallDevice=innerWidth<630
const fields=[[smallDevice?746:1568,7.6,0,10,11],[smallDevice?2360:4820,22,10,33,16],[smallDevice?960:1860,51,33,73,26]]
const flightCount=fields.reduce((s,f)=>s+f[0],0)
const driftingIce=[]
function release(f,init){
 const [,w,low,high,ceiling]=f.bounds
 f.x=(random()*2-1)*w;f.z=low+(high-low)*random()
 const base=init?max(.12,groundAt(f.x,f.z)+.035):ceiling
 f.y=init?base+max(0,ceiling-base)*random():base
 f.spin=random()*5.2-2.6;f.angle=random()*2*PI;f.roll=(random()-.5)*2
 f.r=.00142+.0068*random()**2
 f.thick=.7+random()*.7
 const area=PI*f.r*f.r*.48
 f.mass=.044*f.thick*area*(.6+f.r*115)
 f.drag=.5*1.28*1.19*area/f.mass
 f.vy=-sqrt(9.81/f.drag);f.vx=.23;f.vz=.03
 f.life=0
}
for(const bounds of fields)for(let i=0;i<bounds[0];i++){
 const p={bounds};release(p,true);driftingIce.push(p)
}
let accumulated=0,simulation=0,readTime=0
function stepSnow(dt,t){
 const gust=.27+.24*sin(.69*t)+.11*sin(t*1.32-.8)
 for(let i=0;i<flightCount;i++){
  const f=driftingIce[i]
  if(f.life>0){f.life-=dt;if(f.life<=0)release(f,false);continue}
  const {x,y,z,angle,roll}=f
  // Divergence-free eddies and wind shear. Drag opposes velocity relative to local air.
  const a=sin(.56*z+.52*y-.9*t),b=cos(.92*x-1.6*t+.54*z)
  const u=(gust+.23*a)*(.58+.42*min(1,y/4))
  const v=.13*b+.052*sin(1.8*t+.81*x+.29*z)
  const w=.19*sin(.62*x+.83*t-.26*y)
  f.spin+=(1.13*a+.41*b-.56*f.spin)*dt
  f.angle+=dt*f.spin
  f.roll+=dt*(1.6*sin(angle)+.76*a-1.27*roll)
  const rx=u-f.vx,ry=v-f.vy,rz=w-f.vz
  const speed=sqrt(rx*rx+ry*ry+rz*rz)
  const orient=.45+.55*abs(cos(roll))
  const coeff=f.drag*speed*orient
  // Semi-implicit quadratic drag, including gravity, stable through sudden gusts.
  const c=dt/(1+dt*coeff)
  const lift=1.62*sin(roll*2)*speed
  f.vx+=c*(rx*coeff+lift*cos(angle))
  f.vz+=c*(rz*coeff+lift*sin(angle))
  f.vy+=c*(ry*coeff-9.81)
  f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt
  const [,span,lo,hi]=f.bounds
  if(abs(f.x)>span)f.x-=Math.sign(f.x)*2*span
  if(f.z<lo||f.z>hi)f.z=max(lo,min(hi,f.z))
  if(f.y>8&&f.z<32)continue
  const terrain=groundAt(f.x,f.z)
  const surface=f.y<.42&&terrain<.42?waterY(f.x,f.z,t):-40
  if(f.y<=max(terrain,surface)+f.r){
   if(terrain>=surface){ f.y=terrain+f.r; f.life=1.5 }
   else {deposit(f.x,f.z,max(0,-f.mass*f.vy));release(f,false)}
  }
 }
 integrateWet()
}
function advanceSnow(){
 accumulated+=min(.125,max(0,time-readTime));readTime=time
 while(accumulated>=waterStep-1e-9){
  simulation+=waterStep
  stepSnow(waterStep,simulation)
  accumulated-=waterStep
 }
 normalsWet()
}
// Resolved crystals are three-dimensional hexagonal prisms. Distant flakes use lens-filtered point splats.
const snowTest=`
 precision highp float;
 uniform sampler2D landDepth;
 uniform vec2 viewport;
 varying vec4 flake;
 float occluded(){
  float v=texture2D(landDepth,gl_FragCoord.xy/viewport).a;
  return v>.997?1.:smoothstep(-.111,.065,v*48.-flake.x);
 }`
const squall=program(`
 attribute vec4 place;
 attribute vec3 tilt;
 uniform vec4 cam;
 uniform float aspect,height;
 varying vec4 flake;
 void main(){
  vec3 p=place.xyz-cam.xyz;
  float z=max(.16,p.z);
  gl_Position=vec4(p.x*2.05/aspect,2.05*p.y+(2.*cam.w-1.)*z,z*.99-.41,z);
  float blur=1.-smoothstep(.49,2.75,z);
  float diameter=place.w*2.05*height/z;
  gl_PointSize=clamp(1.84+diameter*2.24+blur*11.,1.,39.);
  flake=vec4(z,tilt.z*min(1.,.55+diameter)*(.97-.49*blur),tilt.x,(.45+.55*abs(cos(tilt.y)))*(.4+.6*blur));
 }`,snowTest+`
 void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float a=flake.z;
  p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
  p.y/=min(1.,.47+flake.w);
  float r=dot(p,p);
  float light=exp(-3.29*r)+.29*exp(-17.*r);
  gl_FragColor=vec4(.835,.948,1.,min(1.,light*flake.y*occluded()));
 }`)
const iceMesh=program(`
 attribute vec3 vertex;
 attribute vec4 place;
 attribute vec3 tilt;
 uniform vec4 cam;
 uniform float aspect;
 varying vec4 flake;
 void main(){
  float c=cos(tilt.x),s=sin(tilt.x),h=cos(tilt.y),k=sin(tilt.y);
  vec2 q=mat2(c,s,-s,c)*vertex.xy;
  vec3 delta=vec3(q.x,q.y*h-k*vertex.z,q.y*k+h*vertex.z);
  vec3 p=place.xyz+place.w*delta-cam.xyz;
  gl_Position=vec4(p.x*2.05/aspect,2.05*p.y+(2.*cam.w-1.)*p.z,p.z*.99-.41,p.z);
  flake=vec4(p.z,tilt.z,.74+.26*abs(h),length(vertex.xy));
 }`,snowTest+`
 void main(){
  gl_FragColor=vec4(vec3(.89,.969,1.)*(flake.z+.17*flake.w),flake.y*occluded());
 }`)
const iceDendrite=[]
function arm(x,y,X,Y,r){
 const l=Math.hypot(X-x,Y-y)
 const P=(i,k)=>{
  const b=i*PI/3,d=r*(1-.44*k)
  return [x+(X-x)*k+d*(Y-y)*cos(b)/l,y+(Y-y)*k-d*(X-x)*cos(b)/l,d*.59*sin(b)]
 }
 for(let i=0;i<6;i++)iceDendrite.push(...P(i,0),...P(i,1),...P(i+1,1),...P(i,0),...P(i+1,1),...P(i+1,0))
}
for(let i=0;i<6;i++){
 const a=i*PI/3
 arm(0,0,cos(a),sin(a),.095)
 for(const dir of [-1,1])for(const [r,l] of [[.28,.39],[.55,.31],[.748,.162]]){
  const b=a+dir*PI/3,x=cos(a)*r,y=sin(a)*r
  arm(x,y,x+l*cos(b),y+l*sin(b),.069)
 }
}
const iceVtx=buffer(new Float32Array(iceDendrite)),iceData=new Float32Array(flightCount*7)
const iceSeeds=buffer(iceData,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW)
function snowfall(){
 let total=0
 const detail=[]
 for(const f of driftingIce){
  const z=f.z-cam[2]
  if(z<.35||abs(f.x-cam[0])>aspect*z*.51+.08)continue
  const y=cam[3]+(f.y-cam[1])*1.025/z
  if(y<-.05||y>1.05)continue
  const fade=ease((z-.35)*1.87)*(1-dive)*(f.life>0?min(1,f.life):1)
  const apparent=f.r*canvas.height*2.05/z
  const weight=ease((apparent-2.85)*.47)*ease((z-.61)*2.5)
  const roll=.81+f.roll+.29*sin(f.angle*1.14)
  if(weight>.03)detail.push([f.x,f.y,f.z,1.69*f.r,f.angle,roll,weight*fade*.65])
  iceData[total++]=f.x;iceData[total++]=f.y;iceData[total++]=f.z;iceData[total++]=f.r
  iceData[total++]=f.angle;iceData[total++]=roll;iceData[total++]=fade*(1-.64*weight)*(.93+.23*abs(cos(roll*1.6)))
 }
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
 function prepare(pass){
  use(pass);gl.uniform2f(pass.u('viewport'),canvas.width,canvas.height)
  sampler(pass,'landDepth',1,land.tex)
 }
 prepare(squall);gl.uniform1f(squall.u('height'),canvas.height)
 gl.bindBuffer(gl.ARRAY_BUFFER,iceSeeds);gl.bufferSubData(gl.ARRAY_BUFFER,0,iceData.subarray(0,total))
 attribute(squall,'place',4,7,0);attribute(squall,'tilt',3,7,4)
 gl.drawArrays(gl.POINTS,0,total/7)
 if(detail.length){
  prepare(iceMesh)
  gl.bindBuffer(gl.ARRAY_BUFFER,iceVtx);attribute(iceMesh,'vertex',3,3,0)
  const p=gl.getAttribLocation(iceMesh.p,'place'),a=gl.getAttribLocation(iceMesh.p,'tilt')
  gl.disableVertexAttribArray(p);gl.disableVertexAttribArray(a)
  for(const fl of detail){
   gl.vertexAttrib4f(p,fl[0],fl[1],fl[2],fl[3]);gl.vertexAttrib3f(a,fl[4],fl[5],fl[6])
   gl.drawArrays(gl.TRIANGLES,0,iceDendrite.length/3)
  }
 }
 gl.disable(gl.BLEND)
}
const floating=document.querySelector('#model')
if(floating)floating.iceInFront=(ctx,w,h,sprite)=>{
 if(travel>.235||travel<0)return
 for(let i=0;i<fields[0][0];i++){
  const p=driftingIce[i],z=p.z-cam[2]
  if(z<.38||z>8)continue
  const x=w*.5+(p.x-cam[0])*h*1.025/z,y=h*(1-cam[3]+(cam[1]-p.y)*1.025/z)
  const v=1-((x/w-.5)*2.43)**2-((y/h-.54)*1.86)**2
  if(v<=0)continue
  const r=min(11,1.23*p.r*h/z+1.01)
  ctx.globalAlpha=ease(v*2.1)*ease((z-.38)*1.25)*(.49+.23*sin(p.angle))*(1-travel/.235)
  ctx.drawImage(sprite,x-r,y-r,2*r,2*r)
 }
}

function specks(w,h){
 for(const [x,y,z] of lanterns){
  const d=z-cam[2],X=w*.5+(x-cam[0])*h*1.025/d,Y=h*(1-cam[3]+(cam[1]-y)*1.025/d)
  if(X<0||X>w)continue
  glow(X,Y,1.47*h/d,'255,107,27',.23)
  glow(X,Y,.417*h/d,'255,175,56',.65)
  glow(X,Y,.131*h/d,'255,238,147',1)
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
 gl.enable(gl.DEPTH_TEST);use(scenery,sign);sampler(scenery,"shadowMap",3,moonShadow.tex)
 gl.bindBuffer(gl.ARRAY_BUFFER,geo);attribute(scenery,'point',3,6,0);attribute(scenery,'paint',3,6,3)
 if(big){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0)}
 else gl.drawArrays(gl.TRIANGLES,0,count)
 trees(sign,false);gate(sign)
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
  g.save();g.translate(0,(1-dive)*h);bubbles(w,h);g.restore()
 }
 if(dive>=1)return
 g.translate(0,-dive*h);g.globalAlpha=1
 specks(w,h);papers(w,h);plume(w,h)
 if(travel<.24)return
 for(let i=0;i<3;i++){
  const [X,Y,k,beat,alt,phase]=fishSpots[i]
  const tint=i===1?'255,162,76':i===2?'189,141,255':'72,211,255'
  glow(X*w,Y*h,k*h*.66,tint,.23)
  for(let j=0;j<65;j++){
   const p=(time*.47+j*.3389)%1,a=j*2.399+beat*.1,d=k*h*(.05+.5*p)
   const px=X*w+cos(a)*d,py=Y*h+.45*sin(a)*d-p*k*h*.27
   const size=(1-p)*(.34+1.42*abs(sin(j*26)))*min(1,h/520)
   if(j%6===0)glow(px,py,size*4.5,tint,.62)
   g.fillStyle='rgba('+tint+','+.9*(1-p)+')';g.beginPath();g.arc(px,py,size,0,PI*2);g.fill()
  }
  const old=splashAt[i],trail=tailTraces[i]
  // A short prism trail, projected from preceding world-space poses.
  for(let j=0;j<trail.length;j++){
   const [tx,ty,tz,stamp]=trail[j],age=time-stamp
   if(ty<-.07)continue
   const d=tz-cam[2];if(d<1.18)continue;const r=h*1.025/d
   const a=(1-age)**2*ease((ty+.08)*3)
   for(let n=0;n<4;n++){
    const seed=stamp*323.2+5.75*n
    const x=w*.5+r*(tx-cam[0]+age*.27*cos(seed)),y=h*(1-cam[3])+r*(cam[1]-ty+age*(.54*age+.36*sin(seed)))
    const q=(.47+.72*abs(cos(seed*1.38)))*min(1.65,r/103)
    g.globalAlpha=a*.71;g.fillStyle='rgb('+tint+')'
    g.beginPath();g.arc(x,y,q,0,2*PI);g.fill()
    if(n===1)glow(x,y,q*6,tint,.44)
   }
  }
  g.globalAlpha=1
  if(old&&old[1]-cam[2]>2.3&&time-old[2]<.93){
   const age=time-old[2],D=old[1]-cam[2]
   for(let j=0;j<73;j++){
    const theta=j*2.399,V=1.06+2.4*abs(cos(j*17)),velocity=1.43+.83*sin(j*14)
    const y=V*age-4.905*age**2
    if(y<0)continue
    const d=D+velocity*age*sin(theta),r=h*1.025/d
    const px=w*.5+r*(old[0]-cam[0]+velocity*age*cos(theta)),py=h*(1-cam[3])+r*(cam[1]-y)
    g.fillStyle='rgba(193,240,255,'+(.87*ease(y*15))+')'
    g.beginPath();g.ellipse(px,py,.42+.007*r,.72+.012*r,theta*.28,0,PI*2);g.fill()
    if(j%7===2)glow(px,py,.061*r,tint,.54)
   }
  }
 }
 if(travel>.36){
  // Star diffraction on discrete moving highlights, projected to the lake plane.
  const mx=-min(.326,.292*aspect)
  for(let i=0;i<119;i++){
   const z=9.41+13.2*flakes[i][0],d=z-cam[2],r=h*1.025/d
   const x=flakes[i][1]*19-9.1,y=h*(1-cam[3])+cam[1]*r
   if(z>shore(x)-.63||y>h+6)continue
   const A=sin(time*(1.237+flakes[i][2]*1.305)+.8*i)
   if(A<.927)continue
   const ix=w*.5+r*(x-cam[0]),iy=y-r*waterY(x,z,time)
   const a=ease((A-.927)/.073)*ease((travel-.36)*1.57)*(.46+.54*exp(-abs((ix-w*.5)/h-mx)*4.))
   const size=(.055+.059*flakes[i][3])*r
   g.globalAlpha=a
   glow(ix,iy,size*1.77,'114,225,255',.39)
   g.fillStyle='#deffff';g.beginPath()
   for(let k=0;k<8;k++){
    const rad=size*(k%2?.11:1)
    g.lineTo(ix+rad*cos(PI*k/4),iy+rad*sin(PI*k/4)*.79)
   }
   g.fill();g.globalAlpha=1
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
 land.resize(w,h);reflection.resize(w,h);deepTarget.resize(w,h);layer.resize(w,h);gl.viewport(0,0,w,h)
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
 const underwater=clamp((scrollY-el.offsetTop)/max(1,journal.offsetTop-el.offsetTop))
 const glide=clamp((scrollY-journal.offsetTop)/max(1,journal.clientHeight-H))
 if((underwater===dive&&ms-prev<(underwater>=1?42:30))||(!invalid&&paused&&next===travel&&underwater===dive&&run===glide))return
 if(!paused&&lastTime>=0)time+=min(.12,(ms-lastTime)/1000)*(reduced?.73:1);lastTime=prev=ms
 if(invalid||travel!==next||underwater!==dive||glide!==run){
  const viewChanged=invalid||travel!==next||dive<0||(dive>=1&&underwater<1)
  travel=next;invalid=false;dive=underwater;run=glide
  cam.set([-.95+travel*1.87-.656*sin(travel*PI),5.84-travel*4.18,travel*5.6,.325+.221*travel])
  aperture.style.opacity=1-travel
  if(viewChanged&&dive<1){background(land,1);background(reflection,-1)}
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,dive>0&&dive<1?layer.fbo:null)
 gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT)
 if(dive<1){
  vi=0;ii=0
  for(let i=2;i>=0;i--)flight(i,time)
  for(let i=0;i<3;i++){const s=splashAt[i];if(s)splashXY.set([s[0],s[1]],i*2)}
  advanceSnow();tides()
  drawFish()
  snowfall()
 }
 if(dive>0)descend()
 g.save();weather();g.restore()
}
function disturb(e){
 if(paused||travel<.5||e.target.closest('a,button,dialog'))return
 const x=e.clientX/W,y=e.clientY/H+dive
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
bakeSilhouettes();resize();requestAnimationFrame(frame)
})()