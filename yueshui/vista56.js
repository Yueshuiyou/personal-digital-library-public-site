(()=>{
const canvas=document.querySelector('#winter-world'),bay=document.querySelector('#waterside'),home=document.querySelector('#winter-home')
if(!canvas||!bay)return
const c=canvas.getContext('2d')
if(!c)return
const {sin,cos,PI,min,max,sqrt,abs}=Math,clamp=n=>min(1,max(0,n))
let seed=796
const chance=()=>((seed=seed*16807%2147483647)/2147483647)
const prismData=new Float32Array(4800)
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

const order=facets.map((_,i)=>i*30)
function fish(id,x,y,s,t,angle){
 vi=0
 gemFish(id,[0,0,0],1,.18*sin(t*2),angle,.21*cos(t*3),t*8,.94)
 const v=prismData
 const depth=i=>v[i+2]+v[i+12]+v[i+22]
 order.sort((a,b)=>depth(b)-depth(a))
 const halo=c.createRadialGradient(x,y,0,x,y,s*.87)
 halo.addColorStop(0,['#99ecff9a','#ffdc928c','#fda2ff7d'][id]);halo.addColorStop(1,'#93dfff00')
 c.fillStyle=halo;c.fillRect(x-s,y-s,s*2,s*2)
 c.lineWidth=.64;c.strokeStyle='rgba(242,255,255,.75)'
 for(const i of order){
  c.beginPath()
  for(let j=i;j<i+30;j+=10){
   const r=s/(1+.26*v[j+2])
   c.lineTo(x+r*v[j],y-r*v[j+1])
  }
  c.closePath()
  c.fillStyle='rgba('+((v[i+6]*233+29)|0)+','+((v[i+7]*233+29)|0)+','+((v[i+8]*233+29)|0)+',.69)'
  c.fill();c.stroke()
 }
}
const stars=Array.from({length:78},()=>[chance(),chance(),chance(),chance()])
let w=0,h=0,shore=0,depthLine=0,offset=0,task=0,clock=.25,prev=0,origin=.48,started=0
let frameX=0,frameY=0,ratio=1,leapAt=-.4,arcWidth=163
let paused=matchMedia('(prefers-reduced-motion:reduce)').matches
const btn=document.createElement('button')
btn.type='button';btn.className='tide-control';bay.append(btn)
function label(){btn.classList.toggle('paused',paused);btn.setAttribute('aria-label',paused?'播放湖面动画':'暂停湖面动画')}
label()
function ring(x,y,r,a){
 c.strokeStyle='rgba(195,243,255,'+a+')'
 c.beginPath();c.ellipse(x,y,r,r*.143,0,0,2*PI);c.stroke()
}
function lake(t,top,bh,show){
 c.save();c.translate(0,top);c.beginPath();c.rect(0,0,w,bh);c.clip()
 c.lineWidth=1.15
 for(const [u,v,r,k] of stars){
  const y=.548+v*v*.43,x=(u+.008*sin(t*1.6+k*40))*w
  const a=.5+.5*sin(t*(1+k*2)+r*70)
  c.fillStyle='rgba(210,247,255,'+(a*.76)+')'
  c.fillRect(x,y*bh,(2+v*r*24)*a,1+r*v*1.7)
  if(a>.85&&r>.74)c.fillRect(x+2,y*bh-2,1.2,5)
 }
 if(show)jump(t,(t-started)%6.8,.796*bh,origin*w,min(w*.55,bh*.75),min(w*.158,bh*.173),bh*.31,2.4)
 c.restore()
}
function jump(t,phase,water,middle,span,scale,height,duration){
 const left=middle-span/2
 if(phase<duration){
  const u=phase/duration
  const x=left+span*u,y=water-4*u*(1-u)*height
  c.save();c.beginPath();c.rect(0,0,w,water);c.clip()
  for(let j=0;j<23;j++){
   const d=stars[j],p=u-d[0]*.22
   if(p<=0)continue
   const tx=left+span*p,ty=water-4*p*(1-p)*height+(d[2]-.4)*scale*.37
   c.fillStyle='rgba(199,248,255,'+(.8*(1-d[0]))+')'
   c.fillRect(tx,ty,1.5+d[1],1.6+d[1])
  }
  fish(0,x,y,scale,t,Math.atan((1-2*u)*4*height/span))
  c.restore()
 }
 for(const i of [0,1]){
  const a=phase-duration*i
  if(a<0||a>1.68)continue
  const x=left+i*span
  for(let j=0;j<3;j++)ring(x,water,scale*(.12+.52*a+j*.123),(.72-.42*a)/(1+j*.45))
  for(let j=0;j<16;j++){
   const d=stars[j],p=a*1.54
   if(p<1){c.fillStyle='#d4fcffe0';c.fillRect(x+(d[1]-.5)*scale*p*2,water-2.12*scale*d[2]*p*(1-p),2,3)}
  }
 }
}
function paint(t){
 c.clearRect(0,0,w,h)
 const top=shore-offset,bottom=depthLine-offset,water=frameY-offset+ratio*744,near=water>0&&water<h+125*ratio
 if(top>0){
  c.save();c.beginPath();c.rect(0,0,w,top);c.clip()
  if(near){
   const narrow=arcWidth<125
   c.lineWidth=1.14
   jump(t,(t-leapAt)%6.6,water,frameX+ratio*((narrow?799:843)+arcWidth/2),ratio*arcWidth,ratio*(narrow?60:76),ratio*(narrow?67:106),2)
  }
  for(const [u,v,r,k]of stars){
   const x=u*w+14*sin(t*.69+6*k)+r*6,y=((v+t*(.022+.057*r))%1)*shore-offset
   c.fillStyle='rgba(234,247,255,'+(.32+.53*k)+')'
   c.beginPath();c.arc(x,y,.58+1.67*r*r,0,2*PI);c.fill()
  }
  c.restore()
 }
 if(top<h&&bottom>0)lake(t,top,depthLine-shore,!near)
}
function run(ms){
 task=0
 if(document.hidden||paused||offset>=depthLine)return
 const active=offset+h>shore||(clock-leapAt)%6.6<2.15
 if(ms-prev>=(active?46:86)){
  clock+=min(.12,(ms-prev)*.001);prev=ms;paint(clock)
 }
 task=requestAnimationFrame(run)
}
function refresh(){
 offset=scrollY
 if(task)cancelAnimationFrame(task)
 task=0
 if(document.hidden)return
 if(offset>=depthLine){canvas.style.visibility='hidden';return}
 canvas.style.visibility=''
 paint(clock)
 if(!paused){prev=performance.now();task=requestAnimationFrame(run)}
}
function resize(){
 w=innerWidth;h=innerHeight
 const d=min(devicePixelRatio||1,1.22,sqrt(480000/(w*h)))
 canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
 c.setTransform(d,0,0,d,0,0)
 const box=document.querySelector('#model').getBoundingClientRect()
 ratio=box.width/1440;frameX=box.left;frameY=box.top+scrollY
 arcWidth=min(155,max(86,(w-frameX)/ratio-892))
 shore=bay.getBoundingClientRect().top+scrollY;depthLine=shore+bay.clientHeight
 refresh()
}
btn.onclick=()=>{paused=!paused;label();refresh()}
home.addEventListener('click',e=>{
 if(paused||e.target.closest('a,button,.profile'))return
 const x=(e.clientX-frameX)/ratio,y=(e.clientY+scrollY-frameY)/ratio
 if(x>740&&x<1075&&y>525&&y<811){leapAt=clock;refresh()}
})
bay.addEventListener('click',e=>{
 if(e.target!==bay||paused)return
 origin=max(.29,min(.71,e.clientX/w));started=clock;refresh()
})
let eventFrame=0
addEventListener('scroll',()=>{if(!eventFrame)eventFrame=requestAnimationFrame(()=>{eventFrame=0;refresh()})},{passive:true})
addEventListener('resize',resize);addEventListener('pageshow',resize)
document.addEventListener('visibilitychange',refresh)
if('ResizeObserver' in window)new ResizeObserver(resize).observe(home)
resize()
})()