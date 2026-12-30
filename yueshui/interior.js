if(new URLSearchParams(location.search).get('s')==='cellar'){
(()=>{
const q=new URLSearchParams(location.search)
if(q.has('id')||q.has('new'))return
const key=q.get('s')
const palette={
 anime:['#1e2629','#876947','#ffdb95','#23323e'],
 movie:['#130f1a','#5e1b24','#f8be75','#372237'],
 manga:['#241926','#875548','#ffd5a2','#422934'],
 archive:['#18272b','#485d54','#fff0ca','#486d81'],
 reading:['#201714','#744128','#ffc680','#263444']
}
const [ink,mid,light,sky]=palette[key]||palette.anime
const canvas=document.createElement('canvas');canvas.id='interior';document.body.prepend(canvas)
const c=canvas.getContext('2d')
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function poly(points,color){c.fillStyle=color;c.beginPath();for(const pt of points)c.lineTo(...pt);c.closePath();c.fill()}
function grad(x,y,X,Y,a,b){const g=c.createLinearGradient(x,y,X,Y);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function glow(x,y,r,color){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');rect(x-r,y-r,r*2,r*2,g)}
function paint(){
 const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio,1.5)
 canvas.width=w*d;canvas.height=h*d;c.setTransform(d,0,0,d,0,0)
 let seed=347;const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const side=Math.max(72,(w-Math.min(800,w*.68))*.5)
 rect(0,0,w,h,grad(0,0,0,h,ink,mid))
 for(let x=0;x<w;x+=34){rect(x,0,33,h,grad(x,0,x+34,0,'#ffffff07','#00000012'));rect(x,0,1,h,'#0003')}
 glow(w*.46,h*.35,w*.57,mid)
 rect(0,h*.84,w,h*.16,grad(0,h*.84,0,h,ink,mid))
 for(let i=-14;i<=14;i++)poly([[w*.5+i*50,h*.84],[w*.5+i*93,h],[w*.5+i*93+2,h]],'#0006')
 function books(x,b){
 rect(x,h*.1,b,h*.74,ink)
 for(let j=0;j<6;j++){
 const y=h*(.22+j*.12)
 for(let a=x+5;a<x+b-14;){
 const thick=6+rand()*13,H=h*(.061+rand()*.047)
 const color=[mid,'#774739','#91714b','#3d5051','#ceb788','#36383c'][Math.floor(rand()*6)]
 rect(a,y-H,thick-1,H,grad(a,0,a+thick,0,color,ink))
 rect(a+1,y-H+6,thick-3,1,light+'88');rect(a+2,y-8,thick-4,2,light+'66')
 a+=thick
 }
 rect(x,y,b,8,grad(0,y,0,y+8,mid,ink))
 }
 }
 function windowPane(x,b){
 const y=h*.16,H=h*.57
 rect(x-9,y-9,b+18,H+18,ink);rect(x,y,b,H,grad(0,y,0,y+H,sky,key==='archive'?'#ffe1ba':'#7295ad'))
 for(let j=0;j<80;j++)rect(x+rand()*b,y+rand()*H,1.5,1.5,'#ffffff99')
 for(let j=0;j<17;j++){let a=x+b*rand(),ht=H*(.12+.41*rand());for(let k=0;k<4;k++)poly([[a,y+H-ht+k*ht*.16],[a-ht*.14,y+H-ht*.52+k*ht*.17],[a+ht*.14,y+H-ht*.52+k*ht*.17]],ink+'cc')}
 rect(x+b*.5,y,6,H,ink);rect(x,y+H*.45,b,7,ink);rect(x-18,y+H,b+36,12,mid)
 }
 if(key==='movie'){
 for(let x=0;x<w;x+=22)rect(x,0,22,h*.85,grad(x,0,x+22,0,'#210913','#762135'))


 poly([[w*.04,h*.21],[w*.6,h*.78],[w*.78,h*.2]],'#fff0cc19')
 for(let i=0;i<w;i+=88){c.fillStyle='#380f1a';c.beginPath();c.roundRect(i,h*.85,83,h*.25,18);c.fill()}
 }else{
 if(key==='manga'||key==='reading')books(0,side);else windowPane(-8,side*.91)
 if(key==='reading')windowPane(w-side*.92,side)
 else if(key==='manga')books(w-side,side)
 else{
 for(let j=0;j<6;j++){
 c.save();c.translate(w-side*(.75-(j%2)*.43),h*(.21+.185*Math.floor(j/2)));c.rotate((rand()-.5)*.24)
 const b=side*.38
 rect(-4,-4,b+8,b*1.27+8,ink);rect(0,0,b,b*1.27,'#ddceb0')
 for(let k=0;k<7;k++){c.beginPath();c.moveTo(b*.09,b*(.5+rand()*.6));c.quadraticCurveTo(b*rand(),b*.08,b*.88,b*rand());c.strokeStyle='#51382877';c.stroke()}
 c.restore()
 }
 }
 }
 if(key==='manga'){
  // Perspective view down a double-height book gallery
  for(const flip of [false,true]){
   c.save();if(flip){c.translate(w,0);c.scale(-1,1)}
   const point=(x,y)=>[x,h*.48+(y-.48)*h*(1.28-x/side*.72)]
   for(let j=0;j<8;j++){
    const y=.035+j*.12
    poly([point(0,y),point(side+5,y),point(side+5,y+.12),point(0,y+.12)],'#160e0a')
    let a=0
    while(a<side){
     const b=a+Math.max(3,(5+rand()*15)*(1-a/side*.66)),top=y+.016+rand()*.033
     const color=['#4f291a','#74502e','#37252b','#223838','#591e1a','#96724b'][Math.floor(rand()*6)]
     poly([point(a,top),point(b,top),point(b,y+.11),point(a,y+.11)],grad(a,0,b,0,color,'#170e0b'))
     for(const k of [top+.006,y+.098])poly([point(a,k),point(b,k),point(b,k+.002),point(a,k+.002)],'#c1a26999')
     a=b+1
    }
    poly([point(0,y+.11),point(side,y+.11),point(side,y+.12),point(0,y+.12)],'#905f39')
   }
   for(let i=0;i<4;i++){
    let x=side*(1-(1-i/3)**1.4)
    rect(x,0,11,h,grad(x,0,x+11,0,'#825535','#21120c'))
   }
   c.restore()
  }
 }
 if(key==='reading'){
    const tex=c.createImageData(Math.ceil(w),Math.ceil(h))
  let at=0
  for(let y=0;y<tex.height;y++)for(let x=0;x<tex.width;x++){
   const dx=x-w*.23,dy=y-h*.33
   const knot=Math.exp(-(dx*dx/26400+dy*dy/1000))
   const line=y+2.5*Math.sin(x*.006+y*.014)+knot*dy*1.8+1.8*Math.sin(x*.012+y*.042)
   const fiber=6*Math.sin(line*1.95)+7*Math.sin(line*.45)+5*Math.cos(line*.17)+(rand()-.5)*15
   const lum=1.3-.54*Math.hypot(dx/w,dy/h)+.1*Math.sin(line*.056)
   tex.data[at++]=(125+fiber)*lum;tex.data[at++]=(71+fiber*.72)*lum;tex.data[at++]=(40+fiber*.5)*lum;tex.data[at++]=255
  }
  const wood=document.createElement('canvas');wood.width=tex.width;wood.height=tex.height
  wood.getContext('2d').putImageData(tex,0,0)
  c.drawImage(wood,0,0,w,h)
  for(let y=h*.17;y<h;y+=2)rect(0,y,w,1,'rgba(35,14,4,'+rand()*.2+')')
  for(let y=h*.17;y<h;y+=99)rect(0,y,w,2,'#160c0877')
  glow(w*.23,h*.36,w*.57,'#ffd68d9c')
  c.save();c.translate(w*.24,h*.51);c.rotate(-.26);rect(0,0,11,h*.25,'#182123');rect(0,21,11,5,'#c9a870');poly([[0,h*.25],[5,h*.25+21],[11,h*.25]],'#e7ba6f');c.restore()
  const X=w*.87,Y=h*.43
  c.shadowColor='#180d09a6';c.shadowBlur=22;c.shadowOffsetY=14
  for(const [r,col] of [[62,'#ab8e6e'],[58,'#f0e3ca'],[44,'#c6b799'],[41,'#ffefda'],[36,'#422315'],[32,'#24150f']]){
    c.beginPath();c.arc(X,Y,r,0,Math.PI*2);c.fillStyle=col;c.fill();c.shadowBlur=0;c.shadowOffsetY=0
  }
  rect(X+40,Y-5,19,12,'#f3e3cc')
 }
 if(key==='cellar'){
  for(let y=0;y<h*.84;y+=37)for(let x=-(y/37%2)*50;x<w;x+=100){
   rect(x,y,98,35,grad(x,y,x,y+35,'#4b3731','#211b1a'));rect(x,y,98,2,'#89695144')
  }
  for(let x=0;x<w;x+=w*.25)rect(x,0,18,h*.85,grad(x,0,x+18,0,'#604433','#1b110c'))
 }
 if(key==='movie'){
  for(let j=0;j<3;j++)for(let x=-50+j%2*60;x<w;x+=118){
   c.beginPath();c.roundRect(x,h*(.79+j*.075),114,150,22)
   c.fillStyle=grad(x,h*.79+j*h*.075,x,h*.9+j*h*.075,'#862b33','#220c15');c.fill();c.strokeStyle='#220a10';c.stroke()
  }
 }
 const shade=c.createRadialGradient(w*.49,h*.42,0,w*.49,h*.42,Math.max(w,h)*.67)
 shade.addColorStop(0,'#00000000');shade.addColorStop(1,'#080509af');rect(0,0,w,h,shade)
 for(let i=0;i<w*h/35;i++)rect(rand()*w,rand()*h,1,1,rand()>.5?'#ffffff10':'#00000014')
 for(const x of (['reading','movie'].includes(key)?[]:[side*.45,w-side*.45])){
 let y=.18*h
 rect(x-1,0,2,y,ink);glow(x,y,side*.8,light+'6b')
 poly([[x-14,y-20],[x+14,y-20],[x+36,y+9],[x-36,y+9]],ink)
 rect(x-34,y+8,68,3,light);glow(x,y+15,52,light+'aa')
 }
 rect(0,0,w,h,'#08071447')
}
paint();addEventListener('resize',paint)
})()




}else{
(()=>{
const args=new URLSearchParams(location.search),key=args.get('s')
const themes={anime:['#a6dbca','#5a948e'],movie:['#f3b7b5','#ba626b'],manga:['#c3badd','#867da4'],archive:['#ffd1a5','#c38462'],reading:['#ffc3b8','#d89281']}
if(!themes[key]||args.has('id')||args.has('new'))return
const [wallTone,shade]=themes[key],body=document.body
body.classList.add('indoors');body.style.setProperty('--wall',wallTone)

const {sin,cos,PI}=Math,cv=document.createElement('canvas')
cv.id='interior';body.prepend(cv)
let tallRoom=false;const roomImage=()=>tallRoom?'./loft-'+key+'.webp?v=world59':'./evening-'+key+'.webp?v=world59'
const room=['','anime','movie','manga','archive','reading'].indexOf(key)
const study=room===5,pc=room===1,desk=study||pc
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
let powerLevel=0, houseLights=1, airFlow=0, frame=0, baseUnit=0
function playback(on,instant=false){
 cancelAnimationFrame(frame)
 const start=performance.now(),from=powerLevel,lights=houseLights,wind=airFlow
 const duration=room===2?(on?3210:2570):pc?(on?1560:420):880
 const smooth=(t,a,b)=>{const k=Math.max(0,Math.min(1,(t-a)/(b-a)));return k*k*(3-2*k)}
 let prev=-100
 function step(ms){if(ms-prev<48&&!instant&&!reduced){frame=requestAnimationFrame(step);return}prev=ms
  const t=instant||reduced?1:Math.min(1,Math.max(0,(ms-start)/duration))
  const curve=smooth(t,0,1)
  const beam=room===2?(on?smooth(t,.273,.749):smooth(t,.062,.533)):on?smooth(t,pc?.42:.49,pc?.85:.84):curve
  powerLevel=from+((on?1:0)-from)*beam
  if(on&&room===2)powerLevel+=.094*Math.sin(Math.PI*smooth(t,.46,.81))
  if(room===2){
   houseLights=lights+((on?.27:1)-lights)*smooth(t,0,.45)
   
  }
  if(study)airFlow=wind+((on?1:0)-wind)*curve
  unit=baseUnit
  update()
  if(t<1)frame=requestAnimationFrame(step)
 }
 frame=requestAnimationFrame(step)
}
function wire(){
 const device=find(pc?'.workstation':room===2?'.projection':'.casement')
 if(!device||(!pc&&room!==2&&!study))return
 const isLit=()=>pc?(!device.classList.contains('sleeping')||device.classList.contains('booting')):room===2?body.classList.contains('showing'):body.classList.contains('breeze')
 let on=isLit()
 if(on)playback(true,true)
 const signals=new MutationObserver(()=>{
  const next=isLit()
  if(next===on)return
  on=next;playback(on)
 })
 signals.observe(pc?device:body,{attributes:true,attributeFilter:['class']})
}

let unit,ratio,draw,yaw=0,pitch=.27,panX=0,panY=.99,hot=0
 const c=cv.getContext('2d'),still=new Image();let lastStill=''
 draw=()=>{const high=baseUnit*2.88<innerHeight-.5
 if(!still.src||tallRoom!==high){tallRoom=high;lastStill='';still.src=roomImage()}
 if(!still.naturalWidth||!still.complete)return
 const w=(high?3.6:6.24)*unit*ratio,h=(high?8.4:2.88)*unit*ratio;const state=[cv.width,cv.height,houseLights].join();if(lastStill===state)return;lastStill=state;const x=(cv.width-w)/2,y=(cv.height-h)/2
 if(x>0||y>0){c.fillStyle='#161022';c.fillRect(0,0,cv.width,cv.height)}
 if(x>0)for(const edge of [0,1])c.drawImage(still,edge*(still.naturalWidth-2),0,2,still.naturalHeight,edge*(w+x),y,x+1,h)
 if(y>0)for(const edge of [0,1])c.drawImage(still,0,edge*(still.naturalHeight-2),still.naturalWidth,2,x,edge*(h+y),w,y+1)
 c.drawImage(still,x,y,w,h);if(room===2&&houseLights<1){c.fillStyle='rgba(8,5,29,'+((1-houseLights)*.43)+')';c.fillRect(0,0,cv.width,cv.height)}}
 still.onload=()=>update();
function project(x,y,z){
 return [innerWidth/2+(x*cos(yaw)+z*sin(yaw))*unit,innerHeight/2+((z*cos(yaw)-x*sin(yaw))*sin(pitch)-(y-panY)*cos(pitch))*unit]
}
function place(node,x,y,z,w,h,flat=false){
 if(!node)return
 const [X,Y]=project(x-w/2,y+(flat?0:h/2),z-(flat?h/2:0))
 node.style.setProperty('--px',X+'px');node.style.setProperty('--py',Y+'px')
 node.style.setProperty('--pw',unit*w+'px');node.style.setProperty('--ph',unit*h+'px')
 node.style.setProperty('--plane','matrix('+[cos(yaw),-sin(yaw)*sin(pitch),flat?sin(yaw):0,flat?cos(yaw)*sin(pitch):cos(pitch),0,0].join(',')+')')
}
const find=s=>document.querySelector(s)
const steam=study?document.createElement('div'):null
if(steam){steam.className='cup-air';steam.innerHTML='<i></i><i></i>';body.append(steam)}
 
const rays=document.createElement('canvas')
rays.id='hearth';rays.setAttribute('aria-hidden','true');cv.after(rays)
function lighting(){
 if(rays.width!==cv.width||rays.height!==cv.height){rays.width=cv.width;rays.height=cv.height}
 const g=rays.getContext('2d')
 g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,innerWidth,innerHeight)
 g.globalCompositeOperation='lighter'
 function pool(x,y,z,width,height,alpha,tint='255,185,78'){
 const [X,Y]=project(x,y,z)
 g.save();g.translate(X,Y);g.scale(unit*width,unit*height)
 const grad=g.createRadialGradient(0,0,0,0,0,1)
 for(const [t,a] of [[0,1],[.24,.69],[.6,.2],[1,0]])grad.addColorStop(t,'rgba('+tint+','+alpha*a+')')
 g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore()
 }
 const lampY=pc?1.65:study?1.739:room===3?1.669:1.687
 for(const sign of [-1,1]){
 if(room===2){
 pool(sign*1.39,1.74,-.81,.43,.85,.35*houseLights)
 pool(sign*1.43,.015,-.58,.49,.13,.32)
 }else{
 const x=sign*(pc?1.333:room===3?1.36:study?1.244:1.21)
 pool(x,lampY,-.15,.23,.218,.42)
 pool(x,lampY,-.15,.105,.082,.98,'255,239,177')
 pool(x,lampY-.21,-.15,.39,.47,.23)
 pool(x,.028,-.12,.59,.115,.17)
 }
 }
 if(desk){
 pool(.807,1.023,-.232,.21,.2,.53)
 pool(.807,.755,-.13,.348,.107,.39,'255,200,104')
 pool(.81,.862,-.24,.27,.32,.24)
 if(pc){pool(0,.755,.083,.76,.16,.52*powerLevel,'104,188,255');pool(0,1.156,-.1,.92,.62,.24*powerLevel,'110,184,255')}
 else pool(0,.04,.85,.83,.13,.13,'183,226,255')
 }
 if(room===2){for(const side of [-1,1])for(const x of [2.06])pool(x*side,1.3,-.98,.32,.64,.76*houseLights,'255,160,66');pool(0,1.15,-1.015,1.97,1.14,.29*powerLevel,'255,217,164');pool(0,.065,.41,1.55,.31,.18*powerLevel,'255,185,119')}
 if(room!==2)for(const s of [-1,1]){
  if(desk)for(let i=0;i<=9;i++){
   const x=s*i*(pc?1.267:1.457)/9,y=(pc?2.02:2.057)-.122*(1-(1-2*i/9)**2)-.023
   pool(x,y,pc?-.735:-.912,.112,.111,.38,'255,157,53')
  }
  const lx=s*(pc?1.333:room===3?1.36:study?1.244:1.21)
  spill(lx,lampY,-.15,.112,.47,.96,.118,'255,196,98')
  if(desk&&s===1)spill(.807,1.026,-.232,.105,.21,.293,.18,'255,221,136')
 }else for(const s of [-1,1]){
  for(let j=0;j<9;j++)pool(s*1.29,.432+.167*j,-.877,.057,.057,.44*houseLights)
  for(let k=0;k<7;k++)pool(s*.194,.03,-.363+.444*k,.166,.057,.38)
  for(const x of [2.06])spill(x*s,1.23,-.925,.083,.47,.89,.198*houseLights,'255,165,63')
 }
 function spill(x,y,z,w,W,h,a,tint){
  const [X,Y]=project(x,y,z)
  g.save();g.translate(X,Y);g.scale(unit,unit)
  const fade=g.createLinearGradient(0,0,0,h)
  fade.addColorStop(0,'rgba('+tint+','+a+')');fade.addColorStop(1,'rgba('+tint+',0)')
  g.fillStyle=fade
  for(let i=0;i<7;i++){
   const r=W*(.66+i*.093)
   g.globalAlpha=.14
   g.beginPath();g.moveTo(-w,0);g.lineTo(w,0);g.lineTo(r,h);g.lineTo(-r,h);g.fill()
  }
  g.restore()
 }
 if(room===2)for(let i=-6;i<=6;i++)pool(i*.187,1.952+.02*cos(i*2),-1.071,.106,.106,.62)
 if(room===3)for(let i=-4;i<=4;i++)pool(i*.24,1.938+.015*cos(i*2),-.879,.14,.11,.56)
}
const dust=document.createElement('canvas')
dust.id='room-air';dust.setAttribute('aria-hidden','true');rays.after(dust)
let previous=-99
function air(ms){
 if(!reduced)requestAnimationFrame(air)
 if(document.hidden||ms-previous<(reduced?66:80))return
 previous=ms
 const W=innerWidth,H=innerHeight,D=Math.min(1,Math.sqrt(540000/(W*H)))
 if(dust.width!==Math.round(W*D)||dust.height!==Math.round(H*D)){dust.width=Math.round(W*D);dust.height=Math.round(H*D);dust.style.width='100%';dust.style.height='100%';dust.getContext('2d').setTransform(D,0,0,D,0,0)}
 const g=dust.getContext('2d'),t=ms*(reduced?.00063:.001)
 g.clearRect(0,0,W,H)
 const fract=n=>n-Math.floor(n)
 if(desk||room===4){
  const [X,Y]=project(desk?0:-1.843,desk?1.396:1.283,-1.102)
  const width=unit*(study?1.45:pc?1.83:.43),height=unit*.724
  g.save()
  g.beginPath();g.rect(X-width/2,Y-height/2,width,height);g.clip()
  for(let j=0;j<50;j++){
   const k=fract(j*.681),x=fract(j*.173+t*(.022+.015*k)+.017*sin(t+j)),y=fract(j*.361+t*(.07+.16*k))
   g.beginPath();g.fillStyle='rgba(217,244,255,'+(.18+k*.71)+')'
   g.arc(X+width*(x-.5),Y+height*(y-.5),.37+k*.92,0,PI*2);g.fill()
  }
  g.restore()
 }
 if(room===2&&powerLevel>.02){
  const [x,y]=project(0,1.086,-1.016),w=unit*1.09
  const r=g.createLinearGradient(0,0,0,y+.42*w)
  r.addColorStop(0,'rgba(255,235,195,.13)');r.addColorStop(1,'rgba(239,244,255,0)')
  g.fillStyle=r;g.globalAlpha=powerLevel*.071
  for(let i=0;i<12;i++){
   g.beginPath();g.moveTo(x-19,0);g.lineTo(x+19,0)
   g.lineTo(x+w*(.61+i*.068),y+w*.42);g.lineTo(x-w*(.61+i*.068),y+w*.42);g.fill()
  }
  g.globalAlpha=1
 }
 if(desk||room===4){
  const [cx,cy]=project(desk?.19:-1.843,1.72,-1.04)
  g.save();g.globalCompositeOperation='lighter'
  let ray=g.createLinearGradient(cx,cy,cx-.54*unit,cy+1.63*unit)
  ray.addColorStop(0,'rgba(166,212,255,.007)');ray.addColorStop(.56,'rgba(163,211,255,.0024)');ray.addColorStop(1,'rgba(123,178,255,0)')
  g.fillStyle=ray
  for(let j=0;j<14;j++){
   const x=cx+(j*.006+.036*sin(t*.233)) *unit
   g.beginPath();g.moveTo(x,cy);g.lineTo(x+.31*unit,cy);g.lineTo(x-.74*unit,cy+1.67*unit);g.lineTo(x-1.51*unit,cy+1.67*unit);g.fill()
  }
  g.restore()
 }
 for(let j=0;j<44;j++){
  const u=fract(j*.753+t*.006),v=fract(j*.413-t*.017)
  const x=(u-.5)*4.8+.042*cos(t+j),y=v*2.32
  const [X,Y]=project(x,y,-.04)
  const spot=room===2?.19+powerLevel*.52:Math.max(.08,1-1.43*Math.abs(Math.abs(x)-1.24))
  const r=(.32+.97*fract(j*.719))*Math.min(1.3,unit/249)
  g.fillStyle='rgba(255,223,159,'+(.35+.29*sin(t*1.35+j))*spot+')'
  g.beginPath();g.arc(X,Y,r,0,PI*2);g.fill()
 }
}
function update(){
 lighting()
 draw(0)
 if(pc)place(find('.monitor'),0,1.213,-.136,1.063,.571)
 if(study){
 place(steam,.46,.992,.094,.12,.2)
 place(find('.reading .mount'),0,.773,.044,.404,.554,true)
 place(find('.casement'),0,1.396,-1.102,1.55,.82)
 }
 if(room===2)place(find('.projection'),0,1.086,-1.016,2.51,1.345)
 if(room===3)place(find('.grid'),0,.944,-.69,2.244,1.79)
 if(room===4)place(find('.frames'),0,1.08,-1.045,1.93,1.53)
}
const zoom=1
function resize(){
 ratio=Math.min(devicePixelRatio||1,1.25,Math.sqrt(1250000/(innerWidth*innerHeight)))
 baseUnit=Math.min(innerWidth/(desk?3.08:3.24),innerHeight/(room===3?2.66:2.88))*zoom;unit=baseUnit
 lastStill='';cv.width=Math.round(innerWidth*ratio);cv.height=Math.round(innerHeight*ratio)
 update()
}
body.classList.add('suite')
resize();addEventListener('resize',resize);air(0)
const observe=new MutationObserver(()=>{if(find('.grid .tier,.monitor,.casement,.frames,.projection')){update();wire();observe.disconnect()}})
if(find('.monitor,.projection,.casement'))wire();else observe.observe(document.querySelector('main'),{childList:true,subtree:true})
})()
}

;(()=>{
if(!document.body.classList.contains('indoors'))return
addEventListener('pageshow',()=>document.body.classList.remove('leaving'))
document.addEventListener('click',e=>{
 const a=e.target.closest('header a[href="./"]')
 if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 e.preventDefault();document.body.classList.add('leaving')
 setTimeout(()=>location.assign('./'),850)
})
})()





