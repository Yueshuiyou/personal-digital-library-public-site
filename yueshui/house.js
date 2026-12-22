(()=>{
const cv=document.querySelector('#model'),{sin,cos,PI}=Math
if(!cv&&(location.search.includes('&id=')||location.search.includes('&new')))return
if(!cv)return
const air=document.createElement('canvas');air.id='air';document.body.prepend(air)
const sky=air.getContext('2d'),still=matchMedia('(prefers-reduced-motion: reduce)').matches
let seed=321
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
let last=0
function weather(t){
 requestAnimationFrame(weather)
 if(t-last<40||still&&last)return
 last=t
 const w=innerWidth,h=innerHeight
 if(air.width!==w||air.height!==h){air.width=w;air.height=h}
 sky.clearRect(0,0,w,h)
 for(let i=0;i<540;i++){
 const k=1+i%4,x=(i*311.731+sin(i+t*.00028)*k*6+w)%w,y=(i*72.113+(i%3?t*.009*k:0))%h
 sky.fillStyle='rgba(223,246,255,'+(.35+.23*sin(t*.001+i))+')'
 sky.beginPath();sky.arc(x,y,.39*k,0,2*PI);sky.fill()
 }
}
requestAnimationFrame(weather)
if(!cv)return
const names=['动画演出','电影','漫画','作画','个人随笔'],routes=['anime','movie','manga','archive','reading']
const tip=document.createElement('div');tip.id='room';tip.hidden=true;document.body.append(tip)
const gl=cv.getContext('webgl',{antialias:true,alpha:true})
const mesh=[]
let room=0
function tri(a,b,c,color){
 const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i])
 let x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0]
 const light=color===lamp||color===cinemaScreen?1:.65+.35*Math.abs((-.43*x+.86*y+.28*z)/(Math.hypot(x,y,z)||1))
 const col=color.map(n=>n*light/255)
 for(const p of [a,b,c])mesh.push(...p,...col,room,color===cinemaScreen?2:color===lamp?1:0)
}
function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
function box(x,y,z,w,h,d,col){
 const p=[]
 for(let i=0;i<8;i++)p.push([x+(i&1?.5:-.5)*w,y+(i&2?.5:-.5)*h,z+(i&4?.5:-.5)*d])
 for(const [a,b,c,d] of [[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[2,3,7,6],[0,1,5,4]])quad(p[a],p[b],p[c],p[d],col)
}
const cinemaScreen=[255,246,226]
const snow=[231,250,255],ice=[133,193,239],dark=[24,48,79],beam=[69,99,136],lamp=[255,196,108],wall=[148,182,211]
let prev
for(let j=0;j<8;j++){
 let ring=[]
 for(let i=0;i<60;i++){
 const a=i*PI/30,r=[0,2.65,3.65,4.16,4.4,4,3,.1][j]*(1+(rand()-.5)*.09)
 ring.push([r*cos(a),[0,0,-.04,-.19,-.48,-1.05,-1.52,-1.85][j]+(j>2?rand()*.22:0),r*.83*sin(a)])
 }
 if(prev)for(let i=0;i<60;i++)quad(prev[i],ring[i],ring[(i+1)%60],prev[(i+1)%60],j<4?snow:j===4?ice:[52+rand()*50,122,181])
 prev=ring
}
const ivory=[255,239,211],coral=[235,122,134],blush=[255,189,184],mint=[144,224,203],jade=[48,137,137],gold=[236,171,79],oak=[187,115,78],walnut=[104,62,65],berry=[151,51,78],peach=[251,202,148],lav=[174,170,229],green=[49,141,101],glass=[94,166,199]
const inks=[coral,jade,ivory,gold,lav,berry,mint]
function disk(x,y,z,r,h,c,r2=r,n=18){
 for(let j=0;j<n;j++){
  const p=(i,t)=>[x+cos(i*2*PI/n)*(t?r2:r),y+t*h,z+sin(i*2*PI/n)*(t?r2:r)]
  quad(p(j,0),p(j+1,0),p(j+1,1),p(j,1),c)
  tri([x,y+h,z],p(j,1),p(j+1,1),c)
 }
}
function ball(x,y,z,w,h,d,c,n=12){
 const p=(i,j)=>[x+w*cos(i*2*PI/n)*cos(j*PI/8),y+h*sin(j*PI/8),z+d*sin(i*2*PI/n)*cos(j*PI/8)]
 for(let i=0;i<n;i++)for(let j=-4;j<4;j++)quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),c)
}
function slab(x,y,z,w,h,d,r,c){
 const pt=(i,k)=>{
 i%=24;const a=(Math.floor(i/6)+i%6/5)*PI/2
 return [x+(i<6||i>=18?1:-1)*(w/2-r)+r*cos(a),y+k*h,z+(i<12?1:-1)*(d/2-r)+r*sin(a)]
 }
 for(let i=0;i<24;i++){
 quad(pt(i,0),pt(i+1,0),pt(i+1,1),pt(i,1),c)
 for(let k=0;k<2;k++)tri([x,y+k*h,z],pt(i,k),pt(i+1,k),c)
 }
}
function tree(x,z,h){
 disk(x,-.12,z,.07,h,walnut,.025,8)
 for(let j=0;j<9;j++){
 const t=j/9,r=h*.237*(1-t*.85),y=h*(.12+t*.87)
 for(let i=0;i<10;i++){
 const a=i*.628+j*2.4,l=r*(.7+.3*rand())
 const p=(m,b,k)=>[x+l*m*cos(a+b),y+k*l,z+l*m*sin(a+b)]
 quad(p(1,0,0),p(.5,.51,.27),p(0,0,1.01),p(.5,-.51,.27),dark)
 quad(p(.91,0,.09),p(.48,.44,.37),p(0,0,1.06),p(.48,-.44,.37),snow)
 }
 }
}
for(let i=0;i<14;i++){const a=PI*(1+i/13);tree(3.91*cos(a),2.93*sin(a),1.6+rand()*1.7)}
for(let s of [-1,1]){tree(s*3.34,1.24,1.95);tree(s*2.97,1.98,1.11)}
for(let i=0;i<38;i++){let a=i*2.4;ball(3.92*cos(a),-.12,3.14*sin(a),.26+rand()*.29,.14+rand()*.15,.29,snow,8)}
slab(0,-.06,0,6.07,.26,2.96,.24,beam)
slab(0,.19,0,6.16,.07,3,.26,snow)
for(let j=0;j<6;j++){
 const z=1.57+j*.29
 slab(0,.19-j*.04,z,1.8,.085,.34,.06,j%2?ice:snow)
}
for(let s of [-1,1])for(let j=0;j<3;j++){
 const x=s*1.07,z=1.77+j*.55
 disk(x,0,z,.047,.69,dark)
 disk(x,.68,z,.12,.22,lamp,.14,8)
 disk(x,.9,z,.19,.15,dark,.025,8)
 disk(x,.94,z,.155,.13,snow,.015,8)
}
function suite(id,x,y,w,col){
 room=id
 const b=(u,v,z,W,H,D,c)=>box(x+u,y+v,z,W,H,D,c)
 const dot=(u,v,z,r,h,d,c)=>ball(x+u,y+v,z,r,h,d,c)
 const cyl=(u,v,z,r,h,c,R)=>disk(x+u,y+v,z,r,h,c,R)
 function plant(u,z){
 cyl(u,0,z,.13,.32,ivory,.19)
 for(let j=0;j<5;j++)dot(u+.1*cos(j*2.4),.45+j*.048,z+.1*sin(j*2.4),.082,.16+j*.013,.083,j%2?jade:green)
 }
 function frame(u,v,z,W,H){
 b(u,v,z,W,H,.085,ivory);b(u,v,z+.056,W-.09,H-.09,.035,glass)
 b(u,v,z+.085,.035,H,.04,ivory);b(u,v,z+.085,W,.034,.04,ivory)
 b(u,v-H*.5,z+.08,W+.1,.055,.2,ivory)
 }
 slab(x,y-.17,0,w+.075,.17,2.71,.15,ivory)
 slab(x,y-.15,0,w+.085,.057,2.72,.15,col)
 b(0,.89,-1.16,w,1.78,.15,col)
 for(let k=0;k<10;k++)b(0,.005,-.96+k*.24,w-.16,.01,.012,peach)
 for(let a of [-1,1]){
 b(a*(w*.5-.055),.89,-.035,.11,1.78,2.38,col)
 cyl(a*(w*.5-.063),0,1.16,.068,1.78,ivory)
 b(a*(w*.5-.07),.065,0,.08,.13,2.3,ivory)
 }
 b(0,.056,-1.07,w-.13,.105,.1,ivory)
 b(0,1.73,1.15,w,.081,.106,ivory)
 frame(0,.91,-1.35,w*.66,1.18)
 for(let a of [-1,1]){
 const X=a*w*.29
 cyl(X,1.46,.54,.012,.32,walnut)
 cyl(X,1.35,.54,.143,.14,id===2?berry:gold,.056)
 dot(X,1.345,.54,.104,.055,.104,lamp)
 }
 if(id===1||id===3){
 const n=id===3?16:5
 for(let j=0;j<4;j++){
 const v=.12+j*.35
 b(0,v,-.82,w-.3,.05,.45,oak)
 for(let k=0;k<n;k++){
 let W=(w-.48)/n,H=.21+rand()*.095,U=-w*.5+.24+W*(k+.5)
 b(U,v+.025+H*.5,-.754,W*.91,H,.19,inks[(j*3+k)%7])
 b(U,v+.09,-.652,W*.74,.019,.014,ivory)
 }
 }
 for(let a of [-1,1])b(a*(w/2-.18),.76,-.82,.064,1.52,.45,oak)
 if(id===1){
 b(-.1,.58,.39,1.75,.085,.63,oak)
 for(let a of [-1,1])b(a*.75-.1,.28,.39,.085,.56,.52,ivory)
 b(-.1,.92,.29,.92,.55,.1,dark);b(-.1,.92,.356,.83,.463,.03,glass)
 for(let k=0;k<5;k++)b(-.34+.12*k,.87+sin(k)*.08,.38,.08,.07,.012,ivory)
 b(-.1,.645,.57,.61,.038,.16,mint)
 cyl(.57,.63,.46,.079,.16,coral)
 for(let i=0;i<5;i++)cyl(.525+i*.022,.76,.46,.008,.08+rand()*.16,inks[i])
 cyl(-.15,0,.98,.047,.36,walnut);dot(-.15,.38,.98,.31,.078,.24,jade)
 plant(1.04,.61)
 }else{
 cyl(0,.012,.45,.84,.021,lav)
 cyl(0,.035,.4,.082,.33,oak);cyl(0,.35,.4,.42,.06,peach)
 for(let k=0;k<3;k++)b(-.04+k*.03,.45+k*.07,.4,.43,.067,.26,inks[k])
 for(let a of [-1,1]){dot(a*.87,.24,.47,.32,.25,.35,mint);dot(a*1.07,.42,.47,.12,.34,.34,jade)}
 }
 }else if(id===2){
 b(0,.99,-1.022,2.37,1.25,.11,walnut);b(0,.99,-.955,2.24,1.11,.032,cinemaScreen)
 for(let a of [-1,1])for(let k=0;k<3;k++)cyl(a*(1.25-k*.095),.04,-.79,.081,1.65,k%2?coral:berry)
 for(let row=0;row<2;row++)for(let k=-2;k<=2;k++){
 const X=k*.46,Z=.04+row*.68
 slab(x+X,y+.08,Z,.42,.19,.45,.07,berry)
 slab(x+X,y+.22,Z+.18,.43,.39,.14,.065,coral)
 dot(X,.58,Z+.18,.215,.11,.085,coral)
 }
 }else if(id===4){
 frame(-.51,1,-1.04,1.28,1.19)
 for(let j=0;j<2;j++){
 const a=-.26+.91*j
 b(a,.71,.27,.062,1.39,.08,oak)
 b(a,.73,.36,.79,.93,.081,walnut);b(a,.73,.413,.726,.864,.038,ivory)
 dot(a,.84,.444,.22,.22,.013,j?coral:gold)
 b(a,.56,.45,.66,.14,.015,j?lav:mint)
 b(a,.26,.41,.87,.061,.19,oak)
 }
 plant(-1.05,.7)
 }else{
 frame(0,.95,-1.025,2.26,1.2)
 slab(x,y+.55,.41,2.07,.126,.78,.09,oak)
 for(let a of [-1,1])b(a*.84,.28,.41,.16,.56,.53,walnut)
 b(0,.717,.46,.63,.073,.48,jade)
 for(let a of [-1,1])b(.147*a,.76,.46,.28,.026,.445,ivory)
 cyl(-.71,.67,.37,.023,.51,walnut);cyl(-.71,1.07,.37,.195,.21,gold,.1)
 cyl(.68,.676,.46,.096,.18,blush)
 plant(1.41,-.22)
 }
}
suite(1,-1.423,.43,2.82,mint)
suite(2,1.423,.43,2.82,blush)
suite(3,-1.423,2.38,2.82,lav)
suite(4,1.423,2.38,2.82,peach)
suite(5,0,4.33,3.55,blush)
room=0
slab(0,4.16,0,5.96,.14,2.86,.18,snow)
for(let a of [-1,1]){
 for(let j=0;j<=5;j++)box(a*(1.82+j*.21),4.56,1.29,.035,.55,.041,jade)
 box(a*2.34,4.84,1.29,1.13,.06,.072,snow)
 ball(a*2.33,4.57,0,.29,.37,.32,green)
 ball(a*2.33,4.78,0,.28,.2,.32,snow)
}
room=5
slab(0,6.11,0,4.09,.16,3,.25,coral)
slab(0,6.27,0,4.14,.114,3.02,.26,snow)
slab(-.77,6.37,-.47,.68,.41,.62,.07,jade)
slab(-.77,6.78,-.47,.74,.068,.68,.089,snow)
for(let k=0;k<5;k++)box(-.99+k*.109,6.57,-.144,.053,.231,.026,dark)
disk(.98,6.36,-.35,.033,.77,jade)
ball(.98,7.15,-.35,.091,.091,.091,lamp)
room=0

let yaw=-.26,pitch=.19,zoom=1,goal=1,entering=false,hot=0,drag=null,until=0,prevTime=0,pos=null
let focusX=0,focusY=2.61,panX=0,panY=2.61;let draw
if(gl){
const prog=gl.createProgram()
function shader(type,source){
 const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh)
 if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
 gl.attachShader(prog,sh)
}
shader(gl.VERTEX_SHADER,`
attribute vec3 p,col;attribute float id,lamp;
uniform vec2 pan;uniform float perspective;uniform vec4 turn;uniform vec2 scale;uniform float time;
varying vec3 world;varying float glow;varying vec3 rgb;varying float room;
void main(){
 float x=p.x*turn.x+p.z*turn.y;
 float z=p.z*turn.x-p.x*turn.y;
 x-=pan.x*turn.x;float y=p.y-pan.y;
 float depth=z*turn.z+y*turn.w;
 gl_Position=vec4(vec2(x,y*turn.z-z*turn.w)*scale,-depth*.08,1.-depth*perspective);
 world=p;glow=lamp;rgb=col+lamp*vec3(.1,.07,.03)*sin(time*1.7+id);
 room=id;
}`)
shader(gl.FRAGMENT_SHADER,`
precision highp float;
varying vec3 world;varying float glow;varying vec3 rgb;varying float room;uniform float active,pick;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54);}
float noise(vec2 p){
 vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
void main(){
 if(pick>.5){gl_FragColor=vec4(room/10.,0.,0.,1.);return;}
 vec3 c=rgb;
 vec3 p=world;
 float grain=noise((p.xz+p.y*.46)*92.);
 if(glow>1.5){c=vec3(255.,246.,226.)/255.;}else if(glow>.5){
 c=vec3(1.,.82,.49)+vec3(.12,.11,.2)*grain;
 }else if(room>.5){
 float center=room>4.5?0.:(mod(room,2.)>.5?-1.423:1.423);
 float y=p.y-(room>4.5?4.33:(room>2.5?2.38:.43));
 float halfW=room>4.5?1.775:1.41;
 float x=abs(p.x-center);
 float l=length(vec3(x-halfW*.58,y-1.34,p.z-.54));
 float a=1.-smoothstep(.0,.3,halfW-x);
 float b=1.-smoothstep(-1.13,-.71,p.z);
 float f=1.-smoothstep(.0,.29,abs(y));
 float occlusion=clamp(.28*(a*b+a*f+b*f),0.,.6);
 float shadow=exp(-4.*pow(max(0.,abs(p.z-.42)-.22),2.))*f*(1.-smoothstep(.54,1.2,x));
 c*=vec3(.8,.84,.98)*(1.-occlusion-.29*shadow);
 c+=vec3(.45,.289,.11)/(1.+4.2*l*l);
 c+=vec3(.16,.07,.025)*smoothstep(-1.3,1.2,p.z);
 
 float pool=exp(-5.*pow(x-halfW*.58,2.)-4.*pow(p.z-.54,2.));
 c+=vec3(.19,.116,.04)*pool*exp(-3.*abs(y));
 c+=vec3(.32,.162,.04)*exp(-6.*length(vec2(x-halfW*.58,y-1.42)))*smoothstep(.92,1.11,p.z);
 c+=vec3(.19,.085,.023)*exp(-3.*abs(y-1.45))*exp(-5.*abs(p.z+1.04));
 if(room==2.) c+=vec3(.24,.14,.082)*exp(-abs(p.z+.98));
 if(room==5.) c+=vec3(.48,.26,.09)*exp(-3.8*length(vec3(p.x+.71,y-1.05,p.z-.37)));

 c+=(grain-.5)*.018;
 }else if(p.y<.23&&p.y>-.31){
 float dist=length(max(vec2(abs(p.x)-2.98,abs(p.z)-1.36),0.));
 c*=mix(vec3(.35,.46,.68),vec3(.93,.99,1.),smoothstep(.02,.92,dist));
 c+=vec3(.95,.48,.14)*exp(-2.1*abs(p.z-1.43))*exp(-2.*max(abs(p.x)-2.6,0.));
 for(int j=0;j<3;j++){
 float radius=length(vec2(abs(p.x)-1.07,p.z-1.77-float(j)*.55));
 c+=vec3(.76,.39,.11)*exp(-4.3*radius);
 }
 c+=.05*(grain-.5);
 }else if(p.y<-.31){
 c*=vec3(.58,.79,.99)*(.78+.27*noise(p.xy*3.7));
 }else{c*=.9+.1*grain;}
 if(glow<1.5 && active>.5 && abs(active-room)<.25)c=mix(c,vec3(1.,.84,.58),.16);
 gl_FragColor=vec4(c,1.);
}`)
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
gl.useProgram(prog);gl.enable(gl.DEPTH_TEST)
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.STATIC_DRAW)
for(const [name,n,o] of [['p',3,0],['col',3,3],['id',1,6],['lamp',1,7]]){
 const i=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,o*4)
}
const U=n=>gl.getUniformLocation(prog,n)
draw=(t,point)=>{
 const w=cv.width,h=cv.height,s=Math.min(w/10.38,h/10.82)*zoom
 gl.viewport(0,0,w,h)
 gl.uniform2f(U('pan'),panX,panY);gl.uniform4f(U('turn'),cos(yaw),sin(yaw),cos(pitch),sin(pitch))
 gl.uniform2f(U('scale'),2*s/w,2*s/h)
 gl.uniform1f(U('time'),t);gl.uniform1f(U('perspective'),zoom*.047)
 function pass(pick){
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.uniform1f(U('pick'),pick);gl.uniform1f(U('active'),hot)
 gl.drawArrays(gl.TRIANGLES,0,mesh.length/8)
 }
 if(point){
 const b=cv.getBoundingClientRect(),pixel=new Uint8Array(4)
 pass(1);gl.readPixels(Math.floor((point.x-b.left)*w/b.width),h-1-Math.floor((point.y-b.top)*h/b.height),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
 hot=Math.round(pixel[0]/25.5)
 }
 pass(0)
}
}else{
const ctx=cv.getContext('2d')
draw=(t,point)=>{
 const w=cv.width,h=cv.height,s=Math.min(w/10.38,h/10.82)*zoom,faces=[]
 ctx.clearRect(0,0,w,h)
 for(let i=0;i<mesh.length;i+=24){
 const path=new Path2D();let depth=0
 for(let j=i;j<i+24;j+=8){
 const x=mesh[j]*cos(yaw)+mesh[j+2]*sin(yaw),z=mesh[j+2]*cos(yaw)-mesh[j]*sin(yaw),y=mesh[j+1]-2.61
 const d=z*cos(pitch)+y*sin(pitch),k=s/(1-.047*zoom*d)
 path.lineTo(w/2+x*k,h/2-(y*cos(pitch)-z*sin(pitch))*k);depth+=d
 }
 path.closePath();faces.push({path,depth,i})
 }
 faces.sort((a,b)=>a.depth-b.depth)
 const b=cv.getBoundingClientRect()
 if(point)hot=0
 for(const {path,i} of faces){
 if(point&&ctx.isPointInPath(path,(point.x-b.left)*w/b.width,(point.y-b.top)*h/b.height))hot=mesh[i+6]
 ctx.fillStyle='rgb('+mesh.slice(i+3,i+6).map(v=>Math.round(v*255)).join(',')+')';ctx.fill(path)
 }
}
}
addEventListener('pageshow',()=>{document.body.classList.remove('entering');entering=false;focusX=panX=0;focusY=panY=2.61;goal=zoom=1})
function size(){
 const d=Math.min(devicePixelRatio,1.7)
 cv.width=Math.round(cv.clientWidth*d);cv.height=Math.round(cv.clientHeight*d)
}
size();addEventListener('resize',size)
const clamp=(v,a,b)=>Math.min(b,Math.max(v,a))
function hover(e){if(entering)return;
 pos={x:e.clientX,y:e.clientY}
 draw(performance.now()/1000,pos)
 tip.hidden=!names[hot-1];tip.textContent=names[hot-1]||''
 tip.style.left=clamp(pos.x,58,innerWidth-58)+'px';tip.style.top=Math.max(54,pos.y)+'px'
 cv.style.cursor=hot?'pointer':'grab'
 if(hot)until=performance.now()+1800
}
cv.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false};cv.setPointerCapture(e.pointerId);tip.hidden=true}
cv.onpointermove=e=>{
 if(!drag){hover(e);return}
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(Math.hypot(dx,dy)>5)drag.moved=true
 if(drag.moved){hot=0;yaw=drag.yaw+dx*.009;pitch=clamp(drag.pitch+dy*.006,.08,1.04);cv.style.cursor='grabbing'}
}
const tones=['#a6dbca','#f3b7b5','#c3badd','#ffd1a5','#ffc3b8']
let motion=null
function enter(i){
 if(entering||i<0)return
 const route=routes[i]
 if(still){location.assign('./shelf.html?s='+route);return}
 sessionStorage.setItem('island-view',JSON.stringify({yaw,pitch,zoom,i}))
 motion={start:performance.now(),yaw,pitch,zoom}
 entering=true;tip.hidden=true;hot=0;drag=null
 focusX=i===4?0:(i%2?1.423:-1.423);focusY=i===4?5.17:i>1?3.23:1.25
 document.body.style.setProperty('--wall',tones[i])
 document.body.classList.remove('arrive')
 sessionStorage.setItem('walk-in',route);document.body.classList.add('entering')
 setTimeout(()=>location.assign('./shelf.html?s='+route),850)
}
document.querySelectorAll('.profile a').forEach(a=>a.addEventListener('click',e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
 const i=routes.indexOf(new URL(a.href).searchParams.get('s'))
 if(i>=0){e.preventDefault();enter(i)}
}))
addEventListener('pageshow',()=>{
 const cache=sessionStorage.getItem('island-view')
 if(!cache)return
 sessionStorage.removeItem('island-view')
 const orig=JSON.parse(cache)
 motion=null;yaw=orig.yaw;pitch=orig.pitch;goal=orig.zoom;zoom=still?goal:goal*1.14
 document.body.style.setProperty('--wall',tones[orig.i])
 document.body.classList.add('arrive');until=performance.now()+1200
})
cv.onpointerup=e=>{
 if(drag&&!drag.moved&&!entering){hover(e);enter(hot-1)}
 drag=null;until=performance.now()+1600
}
cv.onpointercancel=()=>{drag=null;hot=0;tip.hidden=true}
cv.onpointerleave=()=>{tip.hidden=true;hot=0}
cv.addEventListener('wheel',e=>{e.preventDefault();goal=clamp(goal*Math.exp(-e.deltaY*.0012),.61,2.05);until=performance.now()+2000;tip.hidden=true;hot=0},{passive:false})
function animate(ms){
 requestAnimationFrame(animate)
 const dt=ms-prevTime
 if(dt<(gl?24:60))return
 prevTime=ms
 if(motion){
 const p=clamp((ms-motion.start)/845,0,1),ease=p*p*(3-2*p)
 yaw=motion.yaw-Math.atan2(sin(motion.yaw),cos(motion.yaw))*ease
 pitch=motion.pitch+(.055-motion.pitch)*ease
 panX=focusX*ease;panY=2.61+(focusY-2.61)*ease
 zoom=motion.zoom+(3.85-motion.zoom)*p*p
 }else{
 zoom+=(goal-zoom)*(still?1:1-Math.exp(-dt*.008))
 if(!drag&&!still&&ms>until){yaw+=Math.min(dt,90)*.000115*cos(ms*.00038);hot=0;tip.hidden=true}
 }
 draw(still?0:ms/1000)
}
requestAnimationFrame(animate)
})()






