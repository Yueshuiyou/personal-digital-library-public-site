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
const gl=cv.getContext('webgl',{antialias:true,alpha:true})
const mesh=[],roomNormals=[]
let room=0
function tri(a,b,c,color){
 const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i])
 let x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0]
 const light=color===lamp?1:.71+.29*Math.abs((-.43*x+.86*y+.28*z)/(Math.hypot(x,y,z)||1))
 const col=color.map(n=>n*light/255)
 const len=Math.hypot(x,y,z)||1
 for(const pt of [a,b,c])roomNormals.push(x/len,y/len,z/len)
 for(const p of [a,b,c])mesh.push(...p,...(p.shade&&color!==lamp?color.map(n=>n*p.shade/255):col),room,color===lamp?1:0)
}
function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
function box(x,y,z,w,h,d,col){
 const p=[]
 for(let i=0;i<8;i++)p.push([x+(i&1?.5:-.5)*w,y+(i&2?.5:-.5)*h,z+(i&4?.5:-.5)*d])
 for(const [a,b,c,d] of [[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[2,3,7,6],[0,1,5,4]])quad(p[a],p[b],p[c],p[d],col)
}
const snow=[231,250,255],ice=[133,193,239],dark=[24,48,79],beam=[69,99,136],lamp=[255,196,108],wall=[148,182,211]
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
 const p=(i,j)=>{
 const u=i*2*PI/n,v=j*PI/8,X=cos(u)*cos(v),Y=sin(v),Z=sin(u)*cos(v),pt=[x+w*X,y+h*Y,z+d*Z]
 pt.shade=.54+.51*Math.max(0.,-.43*X+.86*Y+.28*Z)+.135*(1.-Math.abs(Z))
 return pt
 }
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

room=['','anime','movie','manga','archive','reading'].indexOf(key)
const color=[null,mint,blush,lav,peach,blush][room],white=[255,255,255],wood=[214,155,106],black=[31,36,48]
const study=room===5,pc=room===1,desk=study||pc
const b=box,d=disk,o=ball
function books(x,y,z,n,w){
 for(let k=0;k<n;k++){
 const X=x+w*((k+.5)/n-.5),H=.15+.099*(.5+.5*sin(k*44+y*98)),W=w/n*.93
 b(X,y+H/2,z,W,H,.124,inks[(k+Math.floor(y*9))%7])
 b(X,y+H*.65,z+.064,W*.78,.009,.005,ivory)
 for(const h of [.061,.118,.91])b(X,y+H*h,z+.063,W*.784,.003,.003,k%2?gold:ivory)
 for(let line=0;line<3;line++)b(X,y+H*(.41-.072*line),z+.063,W*(line===2?.43:.63),.003,.003,k%2?walnut:ivory)
 }
}


function cushion(x,y,z,w,h,depth,r,tint,flat=false){
 const radius=Math.min(r,w*.49,h*.49),bevel=Math.min(radius*.61,depth*.47)
 const count=32
 function point(i,angle){
 const corner=Math.floor(i/8)%4,a=(corner+(i%8)/7)*PI/2
 const rr=radius-bevel+bevel*cos(angle)
 const u=(corner===0||corner===3?1:-1)*(w/2-radius)+cos(a)*rr
 const v=(corner<2?1:-1)*(h/2-radius)+sin(a)*rr
 const t=Math.sign(angle)*(depth/2-bevel)+bevel*sin(angle)
 return flat?[x+u,y+t,z+v]:[x+u,y+v,z+t]
 }
 for(let i=0;i<count;i++){
 const angles=[-PI/2,-1,-.5,-.001,.001,.39,.78,1.17,PI/2]
 for(let k=1;k<angles.length;k++){
 const a=angles[k-1],b=angles[k]
 quad(point(i,a),point(i+1,a),point(i+1,b),point(i,b),tint)
 }
 for(const side of [-1,1])tri(flat?[x,y+side*depth/2,z]:[x,y,z+side*depth/2],point(i,side*PI/2),point(i+1,side*PI/2),tint)
 }
}
function softPanel(...args){cushion(...args)}
function star(x,y,z,r,tint){
 const pt=i=>[x+Math.sin(i*PI/5)*r*(i%2?.49:1),y+Math.cos(i*PI/5)*r*(i%2?.49:1),z]
 for(let i=0;i<10;i++)tri([x,y,z+.012],pt(i),pt(i+1),tint)
}
function smile(x,y,z,r){
 for(const k of [-1,1]){
 o(x+k*.047*r,y,z,.011*r,.015*r,.009*r,dark)
 o(x+k*.074*r,y-.021*r,z-.003,.017*r,.009*r,.007*r,coral)
 }
 for(let i=-3;i<=3;i++)o(x+i*.005*r,y+(.0009*i*i-.021)*r,z,.004*r,.004*r,.004*r,walnut,6)
}
function foliage(x,y,z,r){
 d(x,y,z,.115*r,.21*r,ivory,.16*r);d(x,y+.185*r,z,.17*r,.036*r,peach);smile(x,y+.122*r,z+.141*r,r)
 for(let j=0;j<8;j++)o(x+.099*r*cos(j*2.4),y+(.27+j*.026)*r,z+.099*r*sin(j*2.4),.067*r,.125*r,.067*r,j%2?green:jade)
}
// Fixed interior view, continuous floor and back wall beyond the viewport.
const plaster=desk?[274,285,291]:room===2?[119,88,151]:room===3?[215,201,249]:[255,226,181]
b(0,5,-1.237,32,10,.115,plaster)
b(0,.046,-1.15,32,.092,.07,ivory)
b(0,.099,-1.144,32,.012,.083,snow)
b(0,-.051,5,32,.1,13,room===2?[86,27,50]:[217,156,111])
for(let j=0;j<38;j++){
 const z=-1.16+j*.31
 b(0,0,z,32,.002,.006,room===2?berry:walnut)
 for(let k=-6;k<=6;k++)b(k*1.61+(j%3)*.536,.0002,z+.155,.004,.002,.31,room===2?berry:walnut)
}
for(const s of [-1,1]){
 if(room===2)continue
 const lx=s*(room===3?1.345:1.22)
 d(lx,1.77,-.06,.009,7,walnut)
 o(lx,1.683,-.06,.143,.111,.143,study?coral:pc?jade:gold,22);d(lx,1.663,-.06,.154,.029,ivory,.151);d(lx,1.781,-.06,.033,.036,gold)
 o(lx,1.652,-.06,.094,.078,.094,lamp)
}
function windowFrame(x,y,w,h){
 b(x,y,-1.16,w+.065,h+.065,.048,ivory)
 b(x,y,-1.128,w,h,.024,ice)
 b(x,y-h/2,-1.08,w+.13,.04,.17,ivory)
 if(!study){b(x,y,-1.105,.024,h,.02,ivory);b(x,y,-1.105,w,.024,.02,ivory)}
}
if(desk){
 windowFrame(0,1.396,study?1.55:1.92,.82)
 for(const s of [-1,1]){
 b(1.275*s,.41,-.96,.43,.8,.334,oak)
 for(let k=0;k<2;k++){
 b(1.275*s,.22+k*.37,-.785,.39,.31,.024,walnut)
 books(1.275*s,.077+k*.37,-.733,7,.38)
 }
 slab(1.275*s,.81,-.96,.46,.035,.36,.016,wood)
 }
 foliage(-1.29,.845,-.94,.73)
 books(1.27,.845,-.94,5,.31)
 d(.08,.005,.35,1.01,.009,study?blush:mint,1.01,56)
 d(.08,.014,.35,.969,.005,ivory,.969,56)
 d(.08,.019,.35,.95,.005,study?blush:mint,.95,56)
 for(let j=0;j<18;j++)o(.08+.935*cos(j*PI/9),.021,.35+.935*sin(j*PI/9),.095,.005,.095,study?blush:mint)
 const z=-.045
 for(const s of [-1,1])for(const t of [-1,1]){
 const x=s*.906,Z=z+t*.287
 d(x,.015,Z,.038,.655,white,.046)
 b(x,.036,Z,.065,.036,.065,beam)
 }
 b(0,.596,z-.28,1.82,.14,.05,snow)
 for(let i=0;i<2;i++){
 const x=i?.451:-.451
 b(x,.623,z,.886,.101,.582,white)
 softPanel(x,.62,z+.301,.142,.031,.023,.015,study?coral:jade)
 }
 cushion(0,.711,z,2.055,.823,.075,.139,white,true)
 slab(0,.668,z,2.025,.01,.789,.03,wall)
 // Bentwood chair with split back, rounded seat and tapered legs.
 const X=.52,Z=.772

 for(const s of [-1,1])for(const t of [-1,1]){
 d(X+s*.204,.024,Z+t*.184,.021,.392,wood,.028)
 if(t===1)d(X+s*.204,.413,Z+t*.184,.024,.337,wood)
 }
 slab(X,.384,Z,.505,.055,.47,.076,oak)
 cushion(X,.471,Z,.55,.49,.096,.151,study?blush:mint,true)

 softPanel(X,.714,Z+.19,.545,.239,.079,.112,[238,184,126])
 for(const k of [-1,1])o(X+k*.204,.713,Z+.231,.012,.012,.005,oak)

 d(.807,.741,-.232,.093,.018,walnut)
 d(.807,.753,-.232,.011,.362,oak)
 o(.807,1.071,-.232,.144,.123,.144,gold,20);d(.807,1.031,-.232,.151,.034,ivory)
 o(.807,1.034,-.232,.08,.033,.08,lamp)
 for(let k=0;k<40;k++){
  const a=k*PI/20
  for(let step=0;step<9;step++){
   const q=step*PI/19
   o(.807+.1446*cos(q)*cos(a),1.069+.123*sin(q),-.232+.1446*cos(q)*sin(a),.0039,.012,.0039,[224,154,73],6)
  }
 }
 d(.807,1.19,-.232,.014,.018,oak)
 d(.807,.762,-.232,.049,.013,gold,.031)
 for(const side of [-1,1])for(const t of [-1,1]){
  const x=X+side*.204,z=Z+t*.184
  d(x,.024,z,.023,.022,walnut);d(x,.046,z,.0235,.011,gold)
  d(x,.358,z,.03,.018,walnut)
 }
 if(pc){
  for(let j=0;j<3;j++){
   b(-.77,.759+j*.048,.076,.271,.028,.007,ivory)
   b(-.77,.754+j*.048,.081,.251,.003,.003,wood)
  }
  b(.486,.798,.154,.002,.002,.047,dark)
 }
 if(pc){
 cushion(0,.759,-.148,.365,.22,.034,.066,beam,true)
 b(0,.83,-.192,.068,.176,.072,beam)
 softPanel(0,1.212,-.184,1.162,.667,.081,.074,[68,90,115])
 softPanel(0,1.213,-.143,1.065,.572,.009,.064,glass)
 b(.499,.914,-.14,.018,.005,.008,lamp)
 o(.486,.759,.192,.062,.046,.09,wall)
 o(.486,.799,.17,.007,.007,.017,beam)
 for(let k=0;k<3;k++)b(-.769,.764+k*.048,-.035,.282,.045,.217,inks[k])
 d(-.79,.742,-.292,.067,.147,coral)
 for(let i=-2;i<=2;i++)d(-.79+i*.02,.84,-.292,.007,.13+.045*cos(i),inks[i+3])
 }else{
 d(-.762,.741,-.21,.069,.143,ivory,.094);d(-.762,.884,-.21,.094,.078,ivory,.032)
 for(let j=-1;j<=1;j++){
 const x=-.762+j*.084,y=1.105+.045*cos(j*3)
 for(let i=0;i<24;i++)d(-.762+j*.084*i/24,.95+(y-.95)*i/24,-.21,.005,(y-.95)/24+.003,green,.005,6)
 o(x,y,-.21,.041,.055,.04,j?coral:gold)
 o(-.762+j*.055,1.038,-.21,.038,.021,.022,j?jade:green)
 }
 d(.46,.742,.094,.083,.148,blush,.091)
 d(.46,.89,.094,.081,.002,ivory)
 d(.46,.893,.094,.069,.001,walnut)
 for(let i=0;i<12;i++)o(.54+.05*sin(i*PI/11),.816+.045*cos(i*PI/11),.094,.011,.012,.012,blush,6)
 for(let i=0;i<2;i++){
 o(-.72+i*.076,.759+i*.026,.154,.137,.025,.064,berry)
 o(-.705+i*.076,.759+i*.026,.107,.059,.022,.047,coral)
 b(-.602+i*.076,.759+i*.026,.154,.06,.046,.115,coral)
 }
 b(-.327,.754,.093,.015,.015,.33,beam)
 slab(0,.744,.044,.405,.024,.554,.019,dark)
 }
}
if(room===2){
 for(const side of [-1,1]){
  const ruby=[108,24,59];
  for(let j=0;j<4;j++){
   const x=side*(1.9+.47*j);
   softPanel(x,1.1,-1.131,.432,2.17,.089,.026,ruby);
   b(x+side*.201,1.078,-1.077,.006,2.06,.009,gold);
   if(j%2===0){d(x,1.19,-.985,.047,.21,lamp);d(x,1.17,-.985,.071,.029,gold);d(x,1.394,-.985,.071,.029,gold)}
  }
  for(let j=0;j<10;j++)d(side*1.476,.003,-.68+j*.258,.024,.008,lamp);
 }
 for(let i=-6;i<=6;i++)star(i*.187,1.952+.02*cos(i*2),-1.071,i%2?.029:.05,lamp)
 b(0,1.086,-1.1,2.625,1.463,.11,walnut)
 b(0,1.086,-1.034,2.52,1.366,.025,ivory)
 for(const s of [-1,1])for(let k=0;k<5;k++)d(s*(1.524-k*.053),.01,-.86,.058,7,k%2?berry:[114,18,50])
 // Brass proscenium, tasseled valance and wall sconces
 const brass=[201,118,53],wine=[85,11,36],red=[143,22,51],plum=[59,16,39]
 for(const s of [-1,1]){
  for(const x of [1.268,1.59,1.634])b(s*x,1.071,-.766,.014,2.126,.026,brass)
  for(const y of [.215,.268,1.924,1.993]){
   b(s*1.44,y,-.771,.378,.035,.27,brass)
   b(s*1.44,y+.026,-.768,.384,.012,.278,gold)
  }
  for(let j=0;j<22;j++)d(s*1.605,.31+j*.072,-.687,.012,.023,lamp,.009,8)
  for(const x of [1.9,2.84]){
   for(let j=-1;j<=1;j++){
    const xx=x*s+j*.073,H=1.44-Math.abs(j)*.05
    d(xx,1.027,-.923,.008,.39,brass)
    d(xx,H-.23,-.922,.029,.218,lamp,.032)
    for(const a of [H,H-.235])d(xx,a,-.922,.042,.022,gold)
   }
   d(x*s,.94,-.922,.013,.092,brass,.04)
  }
  b(s*1.52,.013,1.53,.46,.009,5,[98,22,39])
  for(const x of [1.33,1.71])b(x*s,.021,1.53,.014,.007,5,brass)
  for(let i=0;i<14;i++)b(1.52*s,.022,-.46+.28*i,.24,.012,.02,lamp)
 }
 for(const [y,h,c] of [[2.12,.14,walnut],[2.182,.014,gold],[2.031,.026,brass],[.306,.035,brass],[.265,.041,wine]])b(0,y,-.84,3.27,h,.152,c)
 for(let i=-2;i<=2;i++){
  const x=.51*i
  for(let k=0;k<3;k++)for(let j=0;j<32;j++){
   function edge(n,f){
    const a=n*PI/32
    return [x-.264*cos(a),2.038-(.094+.033*k)*sin(a)+f,-.688-.036*sin(a)-.008*k]
   }
   quad(edge(j,0),edge(j+1,0),edge(j+1,.039),edge(j,.039),k%2?red:wine)
   quad(edge(j,-.007),edge(j+1,-.007),edge(j+1,0),edge(j,0),k===2?gold:brass)
  }
 }
 // Rows of deeply upholstered seats with welted backs and shared armrests
 for(let j=0;j<3;j++)for(let k=-4;k<=4;k++){
  const x=k*.547,z=.039+j*.819+.049*k*k
  if(Math.abs(k)>2&&j===0)continue
  if(Math.abs(k)===3)continue
  const shade=[red,[116,18,47],[82,14,36]][j]
  slab(x,.064,z,.466,.162,.45,.057,plum)
  cushion(x,.274,z,.44,.43,.133,.077,shade,true)
  softPanel(x,.415,z+.167,.494,.484,.15,.106,wine)
  softPanel(x,.467,z+.218,.454,.396,.062,.099,shade)
  softPanel(x,.448,z+.247,.389,.291,.017,.08,j===2?plum:wine)
  for(const a of [-1,1]){
   const X=x+a*.251
   b(X,.184,z,.044,.333,.362,plum)
   slab(X,.34,z,.055,.053,.461,.021,walnut)
   d(X,.394,z-.154,.024,.005,brass,.024,12)
   d(X,.399,z-.154,.018,.004,black,.018,12)
  }
  b(x,.535,z+.258,.067,.024,.005,brass)
  b(x,.54,z+.261,.041,.004,.003,gold)
  for(const a of [-1,0,1])b(x+.083*a,.375,z+.257,.005,.134,.004,shade)
 }
 for(const z of [1.18,2.04])for(const s of [-1,1])for(let i=0;i<2;i++){
  const x=s*(2.18+.532*i)
  softPanel(x,.459,z+.21,.497,.461,.156,.105,wine)
  softPanel(x,.467,z+.268,.432,.391,.084,.088,red)
 }
}
if(room===3){
 for(const s of [-1,1]){
 const x=s*1.371
 b(x,.96,-.96,.38,1.91,.362,walnut)
 for(let i=0;i<6;i++){b(x,.037+i*.31,-.72,.403,.04,.26,oak);books(x,.058+i*.31,-.72,6,.36)}
 }
 b(0,.928,-1.08,2.294,1.843,.062,[225,213,252]);for(let i=-4;i<=4;i++)star(i*.24,1.938+.015*cos(i*2),-.879,i%2?.036:.056,i%2?ivory:gold)
 for(let s of [-1,1])b(s*1.139,.935,-.877,.034,1.87,.315,black)
 for(let i=0;i<6;i++)b(0,.049+.358*i,-.868,2.28,.025,.333,black)
 slab(0,.003,-.89,2.334,.051,.409,.016,black)
}
if(room===4){
 d(0,.006,.31,.75,.009,mint,.75,48)
 d(0,.016,.31,.696,.008,ivory,.696,48)
 for(const a of [-1,1])for(const t of [-1,1])d(.88+a*.116,.003,.58+t*.106,.018,.314,oak)
 d(.88,.317,.58,.203,.056,wood)
 o(.88,.388,.58,.209,.061,.209,jade,20)
 windowFrame(-1.237,1.28,.498,1.054)
 foliage(-1.284,.01,-.434,1.3)
 for(const s of [-1,1])b(1.295+s*.147,.32,-.56,.046,.64,.34,walnut)
 b(1.295,.643,-.56,.441,.05,.411,wood)
 d(1.31,.673,-.5,.075,.16,jade)
 for(let j=-2;j<=2;j++)d(1.31+j*.023,.762,-.5,.009,.143+.057*sin(j),inks[j+2])
 softPanel(0,1.901,-1.11,2.1,.052,.057,.025,oak);for(let j=-5;j<=5;j++){const x=j*.178;tri([x-.079,1.885,-1.079],[x+.079,1.885,-1.079],[x,1.764,-1.072],inks[(j+5)%7])}
}
if(room!==2){
 const pine=[66,57,67],cedar=[142,81,60],trim=[238,179,112]
 const wainscot=room===3?[105,73,84]:pc?[126,163,154]:[148,96,80]
 // Recessed joinery around the room, panels, skirting and overhead lintels
 b(0,.387,-1.147,28,.71,.069,wainscot)
 for(let j=-12;j<=12;j++){
  const x=.32*j
  b(x,.395,-1.107,.014,.674,.025,cedar)
  b(x+.012,.395,-1.105,.005,.642,.03,trim)
  b(x+.16,.362,-1.11,.241,.499,.012,wainscot)
 }
 for(const [y,h,z,col] of [[.052,.102,-1.075,cedar],[.096,.014,-1.035,wood],[.715,.045,-1.057,cedar],[.757,.025,-1.052,wood],[.774,.008,-1.052,peach],[2.141,.168,-1.09,cedar],[2.039,.045,-1.062,wood],[2.022,.008,-.986,trim],[2.208,.025,-1.,oak]])b(0,y,z,28,h,.117,col)
 for(const s of [-1,1]){
  for(const x of [1.642,2.303,3.006]){
   b(x*s,1.43,-1.089,.092,1.353,.146,cedar)
   b((x-.03)*s,1.43,-1.011,.009,1.272,.012,trim)
  }
  // Outer bookcases and drawers
  const x=s*2.023
  b(x,.702,-.946,.51,1.388,.339,pine)
  for(const k of [-1,1])b(x+k*.264,.701,-.928,.052,1.392,.47,cedar)
  for(let i=0;i<5;i++){
   const y=.064+i*.324
   b(x,y,-.916,.58,.035,.475,wood)
   b(x,y-.022,-.679,.565,.014,.016,oak)
   if(i===1||i===3)books(x,y+.026,-.807,9,.487)
   if(i===0||i===2){
    b(x,y+.166,-.727,.488,.276,.057,oak)
    b(x,y+.162,-.686,.415,.193,.021,wood)
    o(x,y+.16,-.658,.034,.025,.026,gold,8)
   }
  }
  if(s===1)foliage(x,1.385,-.91,.74)
  else{for(let i=0;i<4;i++)b(x,1.404+.045*i,-.884,.364,.041,.201,inks[6-i])}
  // Thick ceiling rope, hanging sockets, warm glass lights
  for(let i=0;i<13;i++){
   const px=s*(.04+.138*i),py=2.12-.12*sin(PI*i/12)
   const ax=px-s*.069,bx=px+s*.069,ya=2.12-.12*sin(PI*(i-.5)/12),yb=2.12-.12*sin(PI*(i+.5)/12)
   quad([ax,ya,-.562],[bx,yb,-.562],[bx,yb+.008,-.562],[ax,ya+.008,-.562],pine)
   d(px,py-.038,-.563,.008,.04,walnut,.009,7)
   o(px,py-.045,-.563,.015,.02,.015,i%4?lamp:gold,6)
  }
  // Paper globes in a turned brass shade
  const lx=s*(room===3?1.345:1.22)
  for(let j=0;j<4;j++)d(lx,1.809+.017*j,-.06,.023-.003*j,.013,gold)
  d(lx,1.651,-.06,.158,.012,gold,.158,32)
  if(desk||(room===4&&s===1)){
   const X=s*(desk?1.276:1.342)
   for(const a of [-1,1])b(X+a*.134,1.349,-1.097,.011,.264,.054,trim)
   b(X,1.35,-1.123,.305,.321,.056,oak)
   b(X,1.35,-1.085,.274,.279,.026,ivory)
   b(X,1.35,-1.068,.235,.232,.025,s===1?beam:jade)
   o(X+.032,1.402,-1.05,.042,.042,.006,peach,16)
   for(let i=-1;i<=1;i++){
    const k=X+.064*i
    tri([k-.05,1.244,-1.046],[k+.05,1.244,-1.046],[k,1.338+.033*cos(i*3),-1.045],s===1?mint:snow)
   }
  }
 }
 if(desk){
  const x=study?.775:.96
  for(const s of [-1,1]){
   b(x*s,1.396,-1.062,.068,.919,.133,cedar)
   b((x-.019)*s,1.396,-.991,.009,.845,.023,trim)
   b((x+.043)*s,1.396,-1.065,.021,.943,.166,wood)
   if(pc)b(x*.52*s,1.4,-1.077,.014,.824,.051,ivory)
  }
  for(const [y,w,h,z,col] of [[.964,.164,.056,-1.032,wood],[.936,.112,.019,-1.038,cedar],[1.853,.126,.068,-1.076,cedar],[1.89,.184,.025,-1.06,wood]])b(0,y,z,2*x+w,h,.2,col)

  for(const s of [-1,1]){
   for(const t of [-1,1])d(s*.906,.044,-.045+t*.287,.039,.019,gold)
   for(const t of [-1,1])d(.52+s*.204,.032,.772+t*.184,.022,.014,gold)
  }
  for(let k=0;k<8;k++){
   const u=k*PI/4
   d(.807+.079*cos(u),.754,-.232+.079*sin(u),.005,.01,gold,.005,6)
  }
 }
 if(room===3){
  for(let j=0;j<5;j++){
   const h=.092+j*.358
   b(0,h-.062,-.702,2.278,.008,.02,gold)
   b(0,h+.284,-.863,2.201,.006,.049,lamp)
  }
 }
 if(room===4){
  for(const s of [-1,1])b(s*.983,1.08,-1.124,.026,1.567,.084,cedar)
  b(0,.298,-1.123,1.99,.031,.095,cedar)
  b(0,1.072,-1.135,1.941,1.506,.073,[213,170,125])
  for(let i=0;i<4;i++){
   const X=-.83+.122*i
   d(X,.012,-.41,.054,.084,inks[i],.052)
   d(X,.096,-.41,.055,.012,ivory)
   d(X,.109,-.41,.045,.012,inks[i])
  }
 }
}
// Mount the 3D camera, accent lights and the HTML interaction planes on one time base.
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
let powerLevel=0, houseLights=1, lens=1, airFlow=0, frame=0, baseUnit=0
function playback(on,instant=false){
 cancelAnimationFrame(frame)
 const start=performance.now(),from=powerLevel,lights=houseLights,scale=lens,wind=airFlow
 const duration=room===2?(on?3210:2570):pc?(on?1560:420):880
 const smooth=(t,a,b)=>{const k=Math.max(0,Math.min(1,(t-a)/(b-a)));return k*k*(3-2*k)}
 function step(ms){
  const t=instant||!gl||(room===2&&reduced)?1:Math.min(1,Math.max(0,(ms-start)/duration))
  const curve=smooth(t,0,1)
  const beam=room===2?(on?smooth(t,.273,.749):smooth(t,.062,.533)):on?smooth(t,pc?.42:.49,pc?.85:.84):curve
  powerLevel=from+((on?1:0)-from)*beam
  if(on&&room===2)powerLevel+=.094*Math.sin(Math.PI*smooth(t,.46,.81))
  if(room===2){
   houseLights=lights+((on?.27:1)-lights)*smooth(t,0,.45)
   lens=reduced?1:scale+((on?1.116:1)-scale)*curve
  }
  if(study)airFlow=wind+((on?1:0)-wind)*curve
  unit=baseUnit*lens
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
if(gl){
const prog=gl.createProgram()
function shader(type,source){
 const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh)
 if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
 gl.attachShader(prog,sh)
}
shader(gl.VERTEX_SHADER,`
attribute vec3 p,col,normal;varying vec3 geomNormal;attribute float id,lamp;
uniform float baking;uniform vec2 pan;uniform float perspective;uniform vec4 turn;uniform vec2 scale;uniform float time;
varying vec3 world;varying float glow;varying vec3 rgb;varying float room;
void main(){
 float x=p.x*turn.x+p.z*turn.y;
 float z=p.z*turn.x-p.x*turn.y;
 x-=pan.x*turn.x;float y=p.y-pan.y;
 float depth=z*turn.z+y*turn.w;
 gl_Position=vec4(vec2(x,y*turn.z-z*turn.w)*scale,-depth*.08,1.-depth*perspective);
 if(baking>.5)gl_Position=vec4((p.x+.51*p.y)/4.,(p.z-.42*p.y)/4.,.8-p.y*.64,1.);
 geomNormal=normal;world=p;glow=lamp;rgb=col+lamp*vec3(.1,.07,.03)*sin(time*1.7+id);
 room=id;
}`)
shader(gl.FRAGMENT_SHADER,`
precision highp float;
uniform float baking,houseLights,powerLevel,airFlow;uniform sampler2D radiance;uniform float loaded;uniform sampler2D depthMap,roomDepth;uniform float survey,pxPerMetre;uniform vec2 renderSize;varying vec3 geomNormal;
float shadeAt(vec3 p){
 vec2 uv=vec2(p.x+.51*p.y,p.z-.42*p.y)/8.+.5;
 if(any(greaterThan(abs(uv-.5),vec2(.49)))||p.y>2.7)return 0.;
 float sum=0.;
 for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){
 float y=texture2D(depthMap,uv+vec2(float(i),float(j))*.00145).r*3.;
 sum+=smoothstep(.072,.125,y-p.y);
 }
 return sum*.04;
}
varying vec3 world;varying float glow;varying vec3 rgb;varying float room;uniform float active,pick;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54);}
float noise(vec2 p){
 vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
void main(){
 if(baking>.5){gl_FragColor=vec4(world.y/3.,0.,0.,1.);return;}
 if(survey>.5){
  float z=(dot(world,vec3(0.,.2667,.96378))+5.)*.1;
  gl_FragColor=vec4(floor(z*255.)/255.,fract(z*255.),0.,1.);return;
 }
 if(pick>.5){gl_FragColor=vec4(room/10.,0.,0.,1.);return;}
 vec3 c=rgb;
 vec3 p=world;
 float grain=noise((p.xz+p.y*.46)*92.);
 if(glow>.5){
 c=vec3(1.,.82,.49)+vec3(.12,.11,.2)*grain;
 }else if(room>.5){
 float center=0.;
 float y=p.y;
 float halfW=12.;
 float x=abs(p.x-center);
 float l=length(vec3(x-1.12,y-1.70,p.z-.05));
 float a=1.-smoothstep(.0,.3,halfW-x);
 float b=1.-smoothstep(-1.13,-.71,p.z);
 float f=1.-smoothstep(.0,.29,abs(y));
 float occlusion=clamp(.28*(a*b+a*f+b*f),0.,.6);
 float shadow=exp(-4.*pow(max(0.,abs(p.z-.42)-.22),2.))*f*(1.-smoothstep(.54,1.2,x));
 if(abs(y)<.028){
 float contact=0.;
 if(floor(room+.5)==2.)contact=exp(-9.*pow(max(0.,x-1.30),2.)-10.*pow(max(0.,abs(p.z-.46)-.51),2.));
 if(floor(room+.5)==3.)contact=exp(-25.*pow(max(0.,x-1.50),2.)-60.*((p.z+.68)*(p.z+.68)));
 if(floor(room+.5)==1.||floor(room+.5)==5.){
 contact=exp(-45.*pow(max(0.,abs(x-1.275)-.21),2.)-58.*((p.z+.78)*(p.z+.78)));
 contact+=.58*exp(-16.*((p.x-.52)*(p.x-.52))-18.*((p.z-.78)*(p.z-.78)));
 }
 c*=1.-.21*contact;
 }
 c*=vec3(.98,.96,1.)*(1.-occlusion-.09*shadow);
 c+=vec3(.45,.289,.11)/(1.+4.2*l*l);
 c+=vec3(.06,.035,.024)*smoothstep(-1.3,1.2,p.z);
 if(floor(room+.5)==2.) c+=vec3(.14,.075,.045)*exp(-abs(p.z+.98));
 
 float floorLight=exp(-20.*abs(y))*exp(-2.*((p.z-.05)*(p.z-.05)));
 c+=vec3(.112,.068,.022)*floorLight*exp(-5.*((x-1.21)*(x-1.21)));
 if(floor(room+.5)==2.){
 c+=vec3(.18,.135,.092)*exp(-2.1*abs(p.z+1.))*exp(-.9*abs(y-1.05));
 c+=vec3(.19,.07,.018)*exp(-6.*abs(x-1.39))*exp(-3.*abs(y-1.72));
 }
 if(floor(room+.5)==3. && x<1.13 && y<1.85)c+=vec3(.19,.1,.025)*exp(-19.*mod(1.84-y,.358))*smoothstep(.65,1.,-p.z);
 if(floor(room+.5)==1.||floor(room+.5)==5.)c+=vec3(.31,.17,.047)*exp(-5.*length(p-vec3(.807,1.02,-.232)));
 c+=(grain-.5)*.003;
 c*=mix(vec3(1.),vec3(.81,.84,.9),shadeAt(p));
 c+=vec3(.065,.041,.02)*exp(-3.*abs(p.y-1.62))*exp(-3.*abs(x-1.19));

 }else if(p.y<.23&&p.y>-.31){
 float dist=length(max(vec2(abs(p.x)-2.98,abs(p.z)-1.36),0.));
 c*=mix(vec3(.35,.46,.68),vec3(.93,.99,1.),smoothstep(.02,.92,dist));
 c+=vec3(.95,.48,.14)*exp(-2.1*abs(p.z-1.43))*exp(-2.*max(abs(p.x)-2.6,0.));
 for(int j=0;j<3;j++){
 float radius=length(vec2(abs(p.x)-1.07,p.z-1.77-float(j)*.55));
 c+=vec3(.57,.27,.05)*exp(-5.*radius);
 }
 c+=.05*(grain-.5);
 }else if(p.y<-.31){
 c*=vec3(.58,.79,.99)*(.78+.27*noise(p.xy*3.7));
 }else{c*=.9+.1*grain;}
  if(floor(room+.5)==1.&&p.z< -1.1145&&p.z> -1.136&&abs(p.x)<.96&&abs(p.y-1.396)<.41){
 c=mix(vec3(.21,.42,.66),vec3(.039,.102,.296),smoothstep(.98,1.84,p.y));
 c+=vec3(.12,.19,.31)*exp(-8.*length(p.xy-vec2(.55,1.6)));
 if(rgb.r>.52)c=vec3(.9,.96,1.);
 }
 if(floor(room+.5)==1.){
  vec3 v=vec3(max(abs(p.x)-.41,0.),p.y-1.12,p.z+.13);
  float desk=exp(-5.*dot(v,v));
  c*=1.-.12*desk;
  c+=vec3(.08,.27,.48)*desk*powerLevel;
  c+=vec3(.017,.064,.113)*powerLevel*exp(-2.*length(p-vec3(.28,.62,.44)));
 }else if(floor(room+.5)==2.){
  vec3 v=vec3(max(abs(p.x)-1.1,0.),max(abs(p.y-1.086)-.61,0.),p.z+1.);
  float reflected=1./(1.+2.26*dot(v,v));
  float rim=exp(-38.*abs(p.y-.656))*smoothstep(-.14,.0,p.z);
  c*=mix(vec3(.18,.125,.245),vec3(.88,.77,.87),houseLights);
  c+=powerLevel*(reflected*vec3(.49,.36,.29)+rim*vec3(.22,.137,.063));
 }else if(floor(room+.5)==5.){
  vec2 sun=vec2(p.x-.21-.17*airFlow,p.z+.34);
  c+=vec3(.07,.14,.23)*airFlow*exp(-1.8*dot(sun,sun));
 }
 // Cool skylight, warm practical sources and narrow specular streaks on finished oak.
 float X=abs(p.x);
 float sideFalloff=smoothstep(1.08,3.14,X);
 float outer=smoothstep(1.85,2.39,p.y);
 float slide=noise(p.xz*vec2(2.2,3.12));
 float micro=noise(p.xz*vec2(4.5,153.)+slide*4.);
 if(floor(room+.5)==2.){
  if(p.y<.027){
   float rug=abs(sin(31.4*p.x+17.*p.z)*sin(31.4*p.x-17.*p.z));
   c*=vec3(.58,.52,.63)*(.86+.09*rug+.1*grain);
   c+=vec3(.59,.25,.045)*exp(-18.*abs(X-1.52))*(.45+.34*cos(22.44*(p.z+.46)));
  }
  float sconce=exp(-5.4*length(vec2(min(abs(X-1.9),abs(X-2.84)),(p.y-1.27)*.55)));
  vec3 bronze=vec3(.8,.33,.08);
  c*=vec3(.83,.75,.8)*(1.-.31*sideFalloff-.48*outer);
  c+=bronze*sconce*houseLights*.88;
  if(p.z>0.&&p.y>.035){
   float edge=exp(-44.*abs(p.y-.645));
   float seat=exp(-1.28*max(0.,p.z-.188));
   c*=mix(vec3(.33,.37,.59),vec3(.893,.66,.72),seat);
   c+=vec3(.44,.12,.068)*edge*(.42+.57*houseLights)+vec3(.47,.293,.2)*edge*powerLevel*seat;
   c+=vec3(.165,.021,.04)*seat*(.14+.76*houseLights);
  }
 }else{
  float lum=floor(room+.5)==3.?1.345:1.22;
  float cone=.095+max(0.,1.64-p.y)*.42;
  float spot=exp(-1.66*pow(abs(X-lum)/cone,2.))*(1.-smoothstep(1.56,1.74,p.y));
  float warm=exp(-2.25*length(vec2(X-lum,p.y-1.64)));
  vec3 ambient=vec3(.68,.707,.809);
  c*=ambient*(1.-.54*sideFalloff-.4*outer);
  c+=vec3(.403,.211,.072)*(spot*.67+.95*warm);
  c+=vec3(.045,.105,.173)*exp(-1.98*abs(p.y-1.39))*exp(-.59*X);
  if(p.z< -1.14)c*=.964+.026*grain+.028*noise(p.xy*vec2(22.,33.));
  if(p.y<.003){
   float board=floor((p.z+1.16)/.31);
   float variation=noise(vec2(board,floor((p.x-mod(board,3.)*.536)/1.61)));
   float streak=pow(abs(sin(126.*p.z+7.*slide+micro*2.)),4.);
   c*=.82+.16*variation+.083*micro-.044*streak+.056*grain;
   c+=vec3(.45,.199,.055)*exp(-7.*pow(abs(X-lum+.08*micro),2.))*exp(-.55*abs(p.z))*(.67+.53*micro);
   float u=p.x-.26*p.z;
   float beam=smoothstep(.009,.06,abs(mod(u+.28,.56)-.28))*exp(-1.45*u*u);
   c+=vec3(.085,.162,.263)*beam*(.8+.3*micro)*smoothstep(-1.,.1,p.z);
   c*=1.-.5*smoothstep(.95,2.14,p.z);
  }
  if(floor(room+.5)==3.&&p.z<-.94&&X<1.116&&p.y<1.824){
   float light=exp(-8.*mod(1.804-p.y,.358));
   c*=.76+.24*light;
   c+=vec3(.331,.181,.052)*light*(1.-.59*pow(X/1.127,5.));
  }
  if(floor(room+.5)==4.&&p.z< -1.08&&X<.967&&p.y<1.821&&p.y>.32){
   c*=.946+.077*grain+.049*noise(p.xy*vec2(71.,98.));
  }
  if(floor(room+.5)==1.||floor(room+.5)==5.){
   if(p.z>-.585&&p.y>.037){
    c+=vec3(.294,.168,.048)*exp(-4.15*length(p-vec3(.807,.953,-.232)));
    c+=vec3(.08,.123,.172)*exp(-2.9*length(p-vec3(-.42,.748,.02)));
   }
   c*=1.-.09*exp(-19.*abs(p.y-.572));
  }
 }
 if(glow>.5)c=mix(c,vec3(1.05,.857,.548),floor(room+.5)==2.?.66:.84);
 c+=.014*(grain-.5);
 // Screen-space contact shadows. Sample reconstructed points in the tangent hemisphere.
 vec2 st=gl_FragCoord.xy/renderSize;
 vec3 N=normalize(geomNormal+vec3(0.,0.,.00001));
 vec3 eye=vec3(0.,.2667,.96378);
 vec3 up=vec3(0.,.96378,-.2667);
 if(dot(N,eye)<0.)N=-N;
 float distanceZ=dot(p,eye);
 float angle=6.283185*hash(floor(gl_FragCoord.xy));
 vec2 unitQ=vec2(cos(angle),sin(angle));
 float ao=0.,contactGlow=0.;
 for(int i=0;i<20;i++){
  float f=(float(i)+.47)*.05,r=.007+.206*f*f;
  vec2 delta=r*unitQ;
  vec2 zSample=texture2D(roomDepth,st+delta*pxPerMetre/renderSize).rg;
  float dz=dot(zSample,vec2(1.,1./255.))*10.-5.-distanceZ;
  vec3 diff=vec3(delta.x,0.,0.)+up*delta.y+eye*dz;
  float dist=length(diff);
  float falloff=1.-smoothstep(.015,.226,dist);
  ao+=max(0.,dot(N,diff)-.0025)*falloff/(.002+dist);
  unitQ=mat2(-.73737,.67549,-.67549,-.73737)*unitQ;
 }
 ao=min(.54,ao*.111);
 if(glow<.5){
  float face=clamp(dot(eye,N),0.,1.);
  float fresnel=pow(1.-face,3.);
  vec3 lampPos=vec3(p.x<0.?-1.217:1.217,1.601,-.04);
  if(floor(room+.5)==2.)lampPos=vec3(sign(p.x)*1.736,1.511,-.938);
  vec3 warm=lampPos-p;
  float exposure=1./(.7+dot(warm,warm));
  vec3 L=normalize(warm);
  vec3 cold=normalize(vec3(.47,.61,-1.));
  float under=max(0.,-N.y);
  float bounce=max(0.,dot(N,L));
  float glossy=pow(max(0.,dot(N,normalize(eye+L))),31.);
  float moongloss=pow(max(0.,dot(N,normalize(eye+cold))),15.);
  float window=floor(room+.5)==3.?.44:floor(room+.5)==2.?powerLevel*.74:1.;
  float fill=max(0.,dot(cold,N));
  float wrap=exp(-.72*p.x*p.x)*smoothstep(-1.1,-.35,p.z);
  float velvet=smoothstep(.02,.06,p.z)*(floor(room+.5)==2.?1.:0.);
  float wood=smoothstep(.034,.13,rgb.r-rgb.b);
  float waviness=noise(p.xy*vec2(4.,13.)+p.z*21.);
  float fiber=noise(vec2((p.x+p.z)*13.,p.y*191.+2.3*waviness+p.z*57.));
  c*=1.+wood*(.107*(fiber-.5)+.096*(waviness-.5));
  c*=1.-.164*under;
  c+=vec3(1.,.578,.25)*exposure*(bounce*.126+glossy*.23)*houseLights;
  c+=vec3(.175,.371,.658)*wrap*(.35*fill+.38*moongloss+.13*fresnel)*window;
  c+=vec3(.292,.071,.079)*velvet*fresnel*houseLights;
  if(floor(room+.5)==1.||floor(room+.5)==5.){
   vec3 tableLamp=vec3(.807,1.036,-.232)-p;
   vec3 Lt=normalize(tableLamp);
   float cone=smoothstep(.3,.79,Lt.y);
   float shine=pow(max(0.,dot(N,normalize(Lt+eye))),39.);
   c+=vec3(.45,.244,.068)*(.031*max(0.,dot(N,Lt))*(.29+.71*cone)+.117*shine)/(.105+dot(tableLamp,tableLamp));
   if(p.y<.033&&length(p.xz-vec2(.08,.35))<.954){
    float thread=.5+.5*sin(p.x*592.)*sin(p.z*498.);
    c*=.89+.068*thread+.115*grain;
    float ring=length(p.xz-vec2(.08,.35));
    c+=vec3(.12,.093,.075)*exp(-218.*abs(ring-.802));
   }
  }
  c*=vec3(1.)-ao*vec3(.928,.992,1.);
  c+=vec3(.023,.009,.005)*ao;
  c=max(vec3(.002),c);
  c=c*(1.124+.136*c)/(1.+.32*c);
  c=mix(c,vec3(.013,.027,.079),.223*(1.-smoothstep(.023,.29,length(c))));
 }

  // Looking through the cabin window at the same blue hour.
 vec2 centerW=floor(room+.5)==4.?vec2(-1.237,1.28):vec2(0.,1.396);
 vec2 sizeW=floor(room+.5)==4.?vec2(.498,1.054):vec2(floor(room+.5)==1.?1.92:1.55,.82);
 vec2 uv=(p.xy-centerW)/sizeW+.5;
 if(floor(room+.5)!=2.&&floor(room+.5)!=3.&&p.z< -1.1145&&p.z> -1.136&&uv.x>0.&&uv.y>0.&&uv.x<1.&&uv.y<1.){
  vec2 v=(p.xy-centerW)/sizeW.y;
  float xx=v.x+(floor(room+.5)==4.?-.83:0.);
  vec3 skyColor=mix(vec3(.812,.447,.452),vec3(.083,.048,.218),smoothstep(.15,1.,uv.y));
  float aurora=.245+.113*sin(4.78*xx)+.033*noise(vec2(xx*8.,.47));
  skyColor+=vec3(.018,.192,.167)*exp(-11.*abs(aurora-v.y))*(.51+.52*noise(vec2(134.*xx,2.)));
  vec2 seed=v*32.;
  skyColor+=vec3(.82,.95,1.)*step(.836,hash(floor(seed)))*exp(-160.*dot(fract(seed)-.5,fract(seed)-.5));
  float moon=length(v-vec2(floor(room+.5)==4.?.046:.407,.271));
  skyColor+=vec3(.226,.096,.146)*exp(-9.*moon);
  skyColor=mix(skyColor,vec3(.926,.818,.743),1.-smoothstep(.034,.039,moon));
  for(int l=0;l<3;l++){
   float k=float(l),u=xx+k*7.61;
   float ridge=.25-.093*k+.27*noise(vec2(4.*u,13.))+.09*noise(vec2(12.*u,.1))+.043*noise(vec2(31.*u,1.4))+.012*noise(vec2(174.*u,1.));
   float light=noise(vec2(21.*u-uv.y*7.,2.*uv.y))+noise(vec2(72.*u+uv.y*24.,71.*uv.y))*.25;
   vec3 rock=mix(vec3(.083,.143,.278),vec3(.63,.795,1.),(.3+light*.62)*(1.-smoothstep(0.,.237,ridge-uv.y)));
   if(uv.y<ridge)skyColor=rock*(.89-.191*k);
  }
  for(int j=0;j<3;j++){
   float layer=float(j);
   float u=xx*(19.-layer*4.)+31.*layer;
   float h=.044+.24*hash(vec2(floor(u),layer))+.066*layer*abs(v.x);
   float d=abs(fract(u)-.5);
   float shape=(1.-uv.y/h)*(.48+.32*fract(uv.y/h*6.))+.062*noise(v*160.);
   if(d<shape&&uv.y<h)skyColor=mix(vec3(.029,.071,.157),vec3(.354,.595,.826),.229*(2.-layer)+.19*step(.64,fract((uv.y+.115*d)/h*6.))+.18*noise(v*94.));
  }
  float icefilm=pow(max(0.,1.-min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y))*9.),2.);
  c=mix(skyColor,vec3(.68,.836,.995),icefilm*(grain+.16)*.55);
  c+=vec3(.18,.123,.057)*exp(-48.*abs(uv.x-.93+.121*uv.y));
  c+=vec3(.08,.18,.227)*exp(-6.*abs(aurora-v.y));
 }
 // Project the offline indirect light solution. Preserve dynamic window glass, lamp spill and screen bounce.
 vec2 filmPos=vec2(.5+p.x/6.24,.5-((p.y-.99)*.963770897-p.z*.266731437)/2.88);
 vec3 baked=texture2D(radiance,filmPos).rgb;
 float border=1.-smoothstep(.456,.5,max(abs(filmPos.x-.5),abs(filmPos.y-.5)));
 float valid=loaded*border;
 if(floor(room+.5)!=2.&&floor(room+.5)!=3.&&p.z< -1.1145&&p.z> -1.136&&uv.x>0.&&uv.y>0.&&uv.x<1.&&uv.y<1.){
  float haze=exp(-10.*abs(uv.y-.397));
  c=c*vec3(.843,.748,.991)+vec3(.334,.123,.092)*haze;
  valid=0.;
 }
 if(floor(room+.5)==2.){
  float pool=exp(-1.23*abs(p.z+.724))*exp(-.541*p.x*p.x);
  baked*=mix(vec3(.437,.411,.686),vec3(1.),houseLights);
  baked+=vec3(.59,.39,.252)*pool*powerLevel*(.137+.83*pow(max(0.,N.y),2.));
 }
 if(floor(room+.5)==1.)baked+=vec3(.061,.189,.332)*exp(-3.83*length(p-vec3(.01,.911,-.11)))*powerLevel;
 if(floor(room+.5)==5.)baked+=vec3(.072,.129,.157)*exp(-1.52*length(p-vec3(.12,.79,-.131)))*airFlow;
 vec3 dusk=mix(vec3(.98,.924,.96),vec3(1.08,1.017,1.034),smoothstep(.085,.75,baked.g));
 baked*=dusk;
 baked+=.014*(grain-.5);
 c=mix(c,baked,valid);
 c=max(vec3(0.),c);
 c=pow(c,vec3(1.096,1.095,1.055));
 gl_FragColor=vec4(c,1.);
}`)
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
gl.useProgram(prog);gl.enable(gl.DEPTH_TEST)
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.STATIC_DRAW)
for(const [name,n,o] of [['p',3,0],['col',3,3],['id',1,6],['lamp',1,7]]){
 const i=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,o*4)
}
const U=n=>gl.getUniformLocation(prog,n)
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(roomNormals),gl.STATIC_DRAW)
 const normalSlot=gl.getAttribLocation(prog,'normal')
 gl.enableVertexAttribArray(normalSlot);gl.vertexAttribPointer(normalSlot,3,gl.FLOAT,false,12,0)
 // Cycles surface radiance from this locked camera. Projection is independent of screen DPI and dolly.
const baked=gl.createTexture()
gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,baked)
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]))
gl.uniform1i(U('radiance'),2)
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE)
const capture=new Image()
capture.onload=()=>{
 if(gl.isContextLost())return
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,baked)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,capture)
 gl.uniform1f(U('loaded'),1);gl.activeTexture(gl.TEXTURE0)
 update()
}
capture.src='./evening-'+key+'.webp?v=dusk53'
gl.activeTexture(gl.TEXTURE0)

// Bake directional shadows once for this fixed room.
const tex=gl.createTexture(),fb=gl.createFramebuffer(),rb=gl.createRenderbuffer()
gl.bindTexture(gl.TEXTURE_2D,tex)
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1024,1024,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
for(const a of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,gl.NEAREST)
gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
gl.bindRenderbuffer(gl.RENDERBUFFER,rb)
gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,1024,1024)
gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb)
gl.bindTexture(gl.TEXTURE_2D,null)
gl.uniform1f(U('baking'),1)
gl.viewport(0,0,1024,1024)
gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
gl.drawArrays(gl.TRIANGLES,0,mesh.length/8)
gl.bindFramebuffer(gl.FRAMEBUFFER,null)
gl.bindTexture(gl.TEXTURE_2D,tex)
gl.uniform1f(U('baking'),0)
gl.deleteRenderbuffer(rb);gl.deleteFramebuffer(fb)
const roomBuffer=gl.createFramebuffer(),roomTexture=gl.createTexture(),roomDepth=gl.createRenderbuffer()
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,roomTexture)
 for(const a of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,gl.NEAREST)
 for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE)
 let publishedView=''
draw=(t,point)=>{
 const w=cv.width,h=cv.height,s=unit*ratio
 gl.viewport(0,0,w,h)
 gl.uniform1f(U('houseLights'),houseLights);gl.uniform1f(U('powerLevel'),powerLevel);gl.uniform1f(U('airFlow'),airFlow);
 gl.uniform2f(U('pan'),panX,panY);gl.uniform4f(U('turn'),cos(yaw),sin(yaw),cos(pitch),sin(pitch))
 gl.uniform2f(U('scale'),2*s/w,2*s/h)
 gl.uniform1f(U('time'),t);gl.uniform1f(U('perspective'),0)
 function pass(pick){
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.uniform1f(U('pick'),pick);gl.uniform1f(U('active'),hot)
 gl.drawArrays(gl.TRIANGLES,0,mesh.length/8)
 }
 gl.uniform2f(U('renderSize'),w,h)
 gl.uniform1f(U('pxPerMetre'),s)
 const current=[w,h,s,yaw,pitch].join(',')
 if(current!==publishedView){
  gl.uniform1i(U('roomDepth'),0)
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,roomTexture)
  gl.bindFramebuffer(gl.FRAMEBUFFER,roomBuffer)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,roomTexture,0)
  gl.bindRenderbuffer(gl.RENDERBUFFER,roomDepth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,roomDepth)
  gl.uniform1f(U('survey'),1);pass(0)
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  gl.uniform1f(U('survey'),0);gl.uniform1i(U('roomDepth'),1)
  publishedView=current
 }
 if(point){
 const b=cv.getBoundingClientRect(),pixel=new Uint8Array(4)
 pass(1);gl.readPixels(Math.floor((point.x-b.left)*w/b.width),h-1-Math.floor((point.y-b.top)*h/b.height),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
 hot=Math.round(pixel[0]/25.5)
 }
 pass(0)
}

}else{
 // Depth-buffered fallback for computers with WebGL disabled.
 const c=cv.getContext('2d')
 draw=()=>{
 const W=cv.width,H=cv.height,img=c.createImageData(W,H),zbuf=new Float32Array(W*H).fill(-100)
 const pos=i=>{const [x,y,z]=project(mesh[i],mesh[i+1],mesh[i+2]);return [x*ratio,y*ratio,(mesh[i+2]*cos(yaw)-mesh[i]*sin(yaw))*cos(pitch)+(mesh[i+1]-panY)*sin(pitch)]}
 for(let i=0;i<mesh.length;i+=24){
 const [x,y,z]=pos(i),[u,v,q]=pos(i+8),[a,b,r]=pos(i+16),det=(u-x)*(b-y)-(v-y)*(a-x)
 if(Math.abs(det)<.001)continue
 const X=Math.min(W-1,Math.ceil(Math.max(x,u,a))),Y=Math.min(H-1,Math.ceil(Math.max(y,v,b)))
 for(let j=Math.max(0,Math.floor(Math.min(y,v,b)));j<=Y;j++)for(let k=Math.max(0,Math.floor(Math.min(x,u,a)));k<=X;k++){
 const l=((k-x)*(b-y)-(j-y)*(a-x))/det,m=((u-x)*(j-y)-(v-y)*(k-x))/det
 if(l<0||m<0||l+m>1)continue
 const n=j*W+k,t=z+l*(q-z)+m*(r-z)
 if(zbuf[n]>t)continue
 zbuf[n]=t;for(let f=0;f<3;f++)img.data[4*n+f]=mesh[i+3+f]*264
 img.data[4*n+3]=255
 }
 }
 c.putImageData(img,0,0)
 }
}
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
 for(const sign of [-1,1]){
 if(room===2){
 pool(sign*1.39,1.74,-.81,.43,.85,.35*houseLights)
 pool(sign*1.43,.015,-.58,.49,.13,.32)
 }else{
 const x=sign*(room===3?1.345:1.22)
 pool(x,1.653,-.06,.23,.218,.42)
 pool(x,1.625,-.06,.105,.082,.98,'255,239,177')
 pool(x,1.41,-.06,.39,.47,.23)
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
 if(room===2){for(const side of [-1,1])for(const x of [1.9,2.84])pool(x*side,1.3,-.98,.32,.64,.76*houseLights,'255,160,66');pool(0,1.15,-1.015,1.97,1.14,.29*powerLevel,'255,217,164');pool(0,.065,.41,1.55,.31,.18*powerLevel,'255,185,119')}
 if(room!==2)for(const s of [-1,1]){
  for(let i=0;i<13;i++){
   const x=s*(.04+.138*i),y=2.075-.12*sin(PI*i/12)
   pool(x,y,-.563,.096,.091,i%4?.39:.14,'255,157,53')
  }
  const lx=s*(room===3?1.345:1.22)
  spill(lx,1.646,-.06,.112,.47,.96,.118,'255,196,98')
  if(desk&&s===1)spill(.807,1.026,-.232,.105,.21,.293,.18,'255,221,136')
 }else for(const s of [-1,1]){
  for(let j=0;j<22;j++)pool(s*1.605,.32+.072*j,-.687,.057,.057,.44*houseLights)
  for(let k=0;k<12;k++)pool(s*1.52,.025,-.46+.28*k,.166,.057,.38)
  for(const x of [1.9,2.84])spill(x*s,1.23,-.925,.083,.47,.89,.198*houseLights,'255,165,63')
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
 requestAnimationFrame(air)
 if(document.hidden||ms-previous<(reduced?66:41))return
 previous=ms
 const W=innerWidth,H=innerHeight
 if(dust.width!==W||dust.height!==H){dust.width=W;dust.height=H}
 const g=dust.getContext('2d'),t=ms*(reduced?.00063:.001)
 g.clearRect(0,0,W,H)
 const fract=n=>n-Math.floor(n)
 if(desk||room===4){
  const [X,Y]=project(desk?0:-1.237,1.396,-1.102)
  const width=unit*(study?1.45:pc?1.83:.43),height=unit*.724
  g.save()
  g.beginPath();g.rect(X-width/2,Y-height/2,width,height);g.clip()
  for(let j=0;j<103;j++){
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
  const [cx,cy]=project(desk?.19:-1.25,1.72,-1.04)
  g.save();g.globalCompositeOperation='lighter'
  let ray=g.createLinearGradient(cx,cy,cx-.54*unit,cy+1.63*unit)
  ray.addColorStop(0,'rgba(166,212,255,.007)');ray.addColorStop(.56,'rgba(163,211,255,.0024)');ray.addColorStop(1,'rgba(123,178,255,0)')
  g.fillStyle=ray
  for(let j=0;j<29;j++){
   const x=cx+(j*.006+.036*sin(t*.233)) *unit
   g.beginPath();g.moveTo(x,cy);g.lineTo(x+.31*unit,cy);g.lineTo(x-.74*unit,cy+1.67*unit);g.lineTo(x-1.51*unit,cy+1.67*unit);g.fill()
  }
  g.restore()
 }
 for(let j=0;j<157;j++){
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
 ratio=Math.min(devicePixelRatio||1,gl?2:1.35)
 baseUnit=Math.min(innerWidth/(desk?3.08:3.24),innerHeight/(room===3?2.66:2.88))*zoom;unit=baseUnit*lens
 cv.width=Math.round(innerWidth*ratio);cv.height=Math.round(innerHeight*ratio)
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





