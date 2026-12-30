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

const $=s=>document.querySelector(s)
const backdrop=document.createElement('img');backdrop.id='interior';backdrop.alt='';backdrop.draggable=false;backdrop.fetchPriority='high'
const air=document.createElement('canvas');air.id='room-air';air.setAttribute('aria-hidden','true')
const shadeBox=document.createElement('div');shadeBox.id='hearth'
body.prepend(backdrop,air,shadeBox)
body.classList.add('suite','washitsu')
const css=document.createElement('style')
css.textContent="body.indoors.suite.washitsu #interior{display:block!important;max-width:none!important;max-height:none!important;object-fit:fill;right:auto;bottom:auto;pointer-events:none;position:fixed;z-index:0;filter:none!important;background:#211b25;transition:filter 1.35s}\nbody.indoors.suite.washitsu.showing[data-room=movie] #interior{filter:brightness(.55) saturate(.86)!important}\nbody.indoors.suite.washitsu #room-air{mix-blend-mode:normal;pointer-events:none;z-index:1}\nbody.indoors.suite.washitsu #hearth{background:radial-gradient(ellipse 74% 81% at 50% 46%,transparent 41%,#15082324 78%,#1007268a)!important;pointer-events:none}\nbody.indoors.suite.washitsu .reading .mount:not(.open),\nbody.indoors.suite.washitsu .reading .mount:not(.open) .leather{background:transparent!important;box-shadow:none!important;opacity:1!important;outline-offset:3px;cursor:pointer;border:0!important;overflow:visible!important}\nbody.indoors.suite.washitsu .reading .leather>*,body.indoors.suite.washitsu .reading .leather:before,body.indoors.suite.washitsu .reading .leather:after,body.indoors.suite.washitsu .reading .mount:not(.open) .spread,body.indoors.suite.washitsu .reading .mount.open .leather{display:none!important}\nbody.indoors.suite.washitsu .reading .mount:not(.open):has(.leather:is(:hover,:focus-visible)){background:radial-gradient(ellipse,#fff9bd44 4%,transparent 76%)!important}\nbody.indoors.suite.washitsu .reading .mount:not(.open) .leather:focus-visible{outline:3px solid #fff7be!important}\nbody.indoors.suite.washitsu .reading .mount.open{z-index:12}\nbody.suite.indoors.washitsu .casement .drape{display:none!important}\nbody.suite.indoors.washitsu .casement .sash{box-shadow:none!important;border:1px solid #71443199!important;background:linear-gradient(111deg,#d6ecff0d,transparent 70%)!important}\nbody.suite.indoors.washitsu .casement .sash i,body.suite.indoors.washitsu .casement .sash:before,body.suite.indoors.washitsu .casement .sash:after{opacity:.33}\nbody.suite.indoors.washitsu .casement{overflow:hidden;box-shadow:none!important;border:none!important}\nbody.suite.indoors.washitsu .casement .sash{transition:transform .9s ease!important;transform:none!important}\nbody.suite.indoors.washitsu.breeze .casement .sash{transform:translateX(-96%)!important}\nbody.suite.indoors.washitsu.breeze .casement .sash+.sash{transform:translateX(96%)!important}\nbody.suite.indoors.washitsu .cup-air{pointer-events:none}\nbody.suite.indoors.washitsu .cup-air i{opacity:.62}\nbody.suite.indoors.washitsu .anime .workstation:not(.zoomed) .monitor{border-radius:1.3%/2.1%!important}\nbody.suite.indoors.washitsu main .stage.archive .mount .frames{padding:clamp(10px,3vh,32px) 4% 14px!important}\nbody.suite.indoors.washitsu .projection{border-radius:0!important}\n@media(prefers-reduced-motion:reduce){body.suite.indoors.washitsu .casement .sash,body.suite.indoors.washitsu #interior{transition:none!important}}\n\nbody.indoors.suite.washitsu .reading .mount.open{width:min(90vw,490px)!important;height:auto!important;perspective:none;filter:none}\nbody.indoors.suite.washitsu .reading .mount.open:before,body.indoors.suite.washitsu .reading .mount.open:after,body.indoors.suite.washitsu .reading .open .spread:before,body.indoors.suite.washitsu .reading .open .spread:after{display:none!important}\nbody.indoors.suite.washitsu .reading .open .spread{position:relative;display:block;max-height:72svh;min-height:0;height:auto;overflow:auto;padding:clamp(24px,5vw,44px);border-radius:2px;border:0;background:linear-gradient(111deg,#fffdf7,#fff7e5);box-sizing:border-box;box-shadow:1px 3px #ddcaac,-2px 5px #fff9ed,0 12px 50px #200c0970;visibility:visible;opacity:1;transform:none;transition:none}\nbody.indoors.suite.washitsu .reading .open .spread :is(.notes,.calendar){display:block;padding:0;max-height:none;overflow:visible;opacity:1!important;visibility:visible!important;animation:none!important;transform:none!important;transition:none!important}\nbody.indoors.suite.washitsu .reading .open h3{font:600 22px KaiTi,STKaiti,serif;color:#562e23;margin:0 0 16px;line-height:32px;letter-spacing:.24em}\nbody.indoors.suite.washitsu .reading .open .closebook{display:grid;place-items:center;border:1px solid #95563b47;color:#823d29;background:transparent;width:34px;height:34px;border-radius:50%;float:right;font:21px Arial;cursor:pointer}\nbody.indoors.suite.washitsu .reading .open .contents{display:flex;align-items:baseline;gap:14px;line-height:1.65;color:#40281e;text-decoration:none;font:17px/1.65 KaiTi,STKaiti,serif;padding:14px 0;opacity:1!important;visibility:visible;white-space:normal;overflow-wrap:anywhere}\nbody.indoors.suite.washitsu .reading .open .contents:hover{color:#ac3822}\nbody.indoors.suite.washitsu .reading .open .contents em{display:inline;color:#a84029;font:italic 15px Georgia;margin:0}\nbody.indoors.suite.washitsu .reading .open .turns:empty{display:none}"
document.head.append(css)
const markers={"anime":[{"panel":[[0.358107,0.231345],[0.672016,0.236732],[0.663528,0.582213],[0.36423,0.533724]],"water":[[0.7354,0.3993],[0.8305,0.4091],[0.7005,0.4341],[0.9013,0.4522],[0.9038,0.4652],[0.725,0.4237],[0.8011,0.4747],[0.7778,0.4113],[0.8954,0.4718],[0.7863,0.408],[0.9453,0.4791],[0.7933,0.4647],[0.7092,0.4007]]},{"panel":[[0.284714,0.386609],[0.76099,0.388883],[0.748112,0.534699],[0.294004,0.514234]],"water":[[0.8572,0.4575],[0.8041,0.4722],[0.8414,0.4678],[0.9568,0.4893],[0.9215,0.4626],[0.9343,0.4612],[0.945,0.4851],[0.8174,0.4581]]}],"movie":[{"panel":[[0.236452,0.171043],[0.764432,0.170571],[0.758277,0.660541],[0.242575,0.66012]],"water":[]},{"panel":[[0.078323,0.353584],[0.923091,0.353374],[0.913243,0.571456],[0.088121,0.571268]],"water":[]}],"archive":[{"panel":[[0.263068,0.166197],[0.777222,0.142554],[0.758624,0.701829],[0.276837,0.649263]],"water":[[0.962,0.5058],[0.2063,0.4588],[0.9554,0.4906],[0.9383,0.515],[0.1919,0.4603],[0.2362,0.4622],[0.1829,0.4589],[0.9829,0.5018],[0.8286,0.4865]]},{"panel":[[0.101955,0.343999],[0.965733,0.332949],[0.934488,0.594324],[0.125086,0.569757]],"water":[[0.0568,0.4823]]}],"manga":[{"panel":[[0.217698,0.171989],[0.800627,0.159484],[0.782011,0.790492],[0.233944,0.757652]],"water":[[0.8955,0.5176],[0.1682,0.5073],[0.8883,0.5032],[0.1469,0.4929],[0.9143,0.5132]]},{"panel":[[0.073884,0.362269],[0.953777,0.357018],[0.925677,0.621977],[0.098405,0.608187]],"water":[]}],"reading":[{"panel":[[0.396443,0.541262],[0.685435,0.66131],[0.612321,0.861555],[0.278323,0.68271]],"sash":[[0.62334,-0.325923],[0.914113,-0.349852],[0.848021,0.346584],[0.605866,0.288918]],"cup":[0.669919,0.740184],"water":[[0.4563,0.0726],[0.4798,0.1308],[0.4452,0.2227],[0.6234,0.1091],[0.622,0.111],[0.4615,0.1115],[0.4954,0.2701],[0.4683,0.0998],[0.552,0.1061],[0.5514,0.2852],[0.6321,0.1424],[0.4362,0.2128],[0.6418,0.3144],[0.5284,0.2452],[0.8239,0.1834],[0.7196,0.1237],[0.776,0.2067],[0.5574,0.1014],[0.4969,0.0958],[0.7706,0.2058],[0.4694,0.1795],[0.4475,0.1694],[0.756,0.1872],[0.4554,0.1738],[0.6898,0.2748],[0.6367,0.1249],[0.626,0.1366],[0.4572,0.092],[0.513,0.1108],[0.7228,0.1499],[0.5696,0.1078],[0.9282,0.2753],[0.495,0.2293],[0.5409,0.1323],[0.4755,0.1664],[0.6503,0.126],[0.4415,0.1641],[0.8553,0.1695],[0.5208,0.191],[0.9423,0.2488],[0.7499,0.1981],[0.9223,0.154],[0.6861,0.1578],[0.9377,0.34],[0.5466,0.152],[0.7908,0.24],[0.4942,0.1371],[0.4695,0.1246],[0.9333,0.1496],[0.5521,0.1047],[0.4579,0.0939],[0.6488,0.1946],[0.934,0.2336],[0.5572,0.1586],[0.8391,0.1352],[0.6368,0.1836],[0.7594,0.286],[0.5582,0.1021],[0.5768,0.2168],[0.7235,0.1341]]},{"panel":[[0.365595,0.502711],[0.765854,0.549702],[0.663385,0.626299],[0.202504,0.556752]],"sash":[[0.684853,0.164295],[1.095385,0.154632],[0.995043,0.428305],[0.657234,0.405473]],"cup":[0.743827,0.579978],"water":[[0.4493,0.321],[0.4821,0.3437],[0.4336,0.3795],[0.6826,0.3354],[0.6807,0.3361],[0.4565,0.3362],[0.5033,0.398],[0.466,0.3316],[0.5828,0.3342],[0.5813,0.404],[0.6946,0.3484],[0.4212,0.3756],[0.7071,0.4154],[0.5494,0.3884],[0.9629,0.3646],[0.8172,0.3412],[0.8955,0.3737],[0.5904,0.3323],[0.5059,0.3301],[0.888,0.3733],[0.4674,0.3627],[0.4369,0.3587],[0.8677,0.3661],[0.4479,0.3605],[0.7745,0.4001],[0.7011,0.3416],[0.6861,0.3461],[0.4506,0.3286],[0.5284,0.336],[0.8214,0.3515],[0.6075,0.3348],[0.5029,0.3821],[0.5672,0.3444],[0.476,0.3576],[0.7201,0.342],[0.4285,0.3567],[0.539,0.3672],[0.859,0.3703],[0.7701,0.3545],[0.5752,0.3521],[0.916,0.3867],[0.5021,0.3462],[0.4676,0.3413],[0.583,0.3336],[0.4516,0.3293],[0.7177,0.3688],[0.59,0.3546],[0.9847,0.3458],[0.7009,0.3645],[0.8717,0.4046],[0.5915,0.3326],[0.617,0.3774],[0.8226,0.3453]]}]}
const source=tall=>((tall?'./loft-':'./evening-')+key+'.webp?v=room60')
const roomNode={reading:'.reading .mount',anime:'.monitor',archive:'.frames',movie:'.projection',manga:'.grid'}
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
let W,H,w,h,x,y,meta,tall,raf=0,last=0
const tea=key==='reading'?document.createElement('div'):null
if(tea){tea.className='cup-air';tea.innerHTML='<i></i><i></i>';body.append(tea)}
// Map the sheet, screen or shelf to its four camera projections without distorting the image.
function place(node,quad){
 if(!node||!quad)return
 const [[a,b],[c,d],[e,f],[g,j]]=quad.map(([u,v])=>[u*w+x,v*h+y])
 const X=c-e,Y=d-f,U=g-e,V=j-f,L=a-c+e-g,T=b-d+f-j
 const D=X*V-Y*U, m=(L*V-T*U)/D,n=(X*T-Y*L)/D
 const width=Math.hypot(c-a,d-b),height=Math.hypot(g-a,j-b)
 const map=[(c-a+m*(c-a))/width,(d-b+m*(d-b))/width,0,m/width,(g-a+n*(g-a))/height,(j-b+n*(j-b))/height,0,n/height,0,0,1,0,0,0,0,1]
 for(const [name,val] of Object.entries({px:a,py:b,pw:width,ph:height}))node.style.setProperty('--'+name,val+'px')
 node.style.setProperty('--plane','matrix3d('+map.join(',')+')')
}
function position(){
 if(!meta)return
 place($(roomNode[key]),meta.panel)
 if(tea){
  const label=$('.leather')
  if(label){label.setAttribute('aria-label','点击信纸查看随笔目录');label.title='查看随笔目录'}
  place($('.casement'),meta.sash)
  const size=Math.min(w,h)*.068
  Object.assign(tea.style,{position:'fixed',left:x+meta.cup[0]*w-size/2+'px',top:y+meta.cup[1]*h-size*1.29+'px',width:size+'px',height:size*1.29+'px'})
 }
}
function resize(){
 W=innerWidth;H=innerHeight
 if(!W||!H)return
 const phone=W/H<1.16
 if(tall!==phone){
  tall=phone;meta=markers[key][+tall]
  backdrop.src=source(tall)
 }
 const aspect=tall?816/1650:16/9
 w=Math.max(W,aspect*H);h=w/aspect
 // Protect controls when the screen is extremely narrow or wide.
 const [left,right]=[Math.min(...meta.panel.map(p=>p[0])),Math.max(...meta.panel.map(p=>p[0]))]
 const top=Math.min(...meta.panel.map(p=>p[1])),bottom=Math.max(...meta.panel.map(p=>p[1]))
 if(w*(right-left)>W*.94)w=W*.94/(right-left)
 if(h*(bottom-top)>H*.9)h=H*.9/(bottom-top)
 const clamp=(v,l,u)=>Math.min(Math.max(v,l),u)
 x=clamp((W-w)*.5,W*.03-w*left,W*.97-w*right)
 y=clamp((H-h)*.5,H*.055-h*top,H*.96-h*bottom)
 x=clamp(x,W-w,0);y=clamp(y,H-h,0)
 Object.assign(backdrop.style,{width:w+'px',height:h+'px',left:x+'px',top:y+'px'})
 const scale=Math.min(1,Math.sqrt(265000/(W*H)))
 air.width=Math.round(W*scale);air.height=Math.round(H*scale)
 position()
}
const ctx=air.getContext('2d')
function animate(ms){
 raf=0
 if(document.hidden||reduced.matches||body.classList.contains('usingPC')||$('.reading .open'))return
 raf=requestAnimationFrame(animate)
 if(ms-last<94)return
 last=ms;const t=ms*.001
 ctx.setTransform(air.width/W,0,0,air.height/H,0,0)
 ctx.clearRect(0,0,W,H);ctx.fillStyle='#ffe8b4'
 let i=0
 for(const [u,v]of meta.water){
  const X=x+w*u,Y=y+h*v,k=Math.sin(2*t+3.823*i++)
  if(X<0||X>W||Y<0||Y>H)continue
  ctx.globalAlpha=.23+.15*k
  ctx.fillRect(X-3+2*k,Y+3,6,1.45)
  ctx.fillRect(X-5-k,Y+6,10+2*k,1.17)
  ctx.fillRect(X+2*k,Y+10,4,1)
 }
 ctx.fillStyle='#fff4cc'
 for(let k=0;k<18;k++){
  ctx.globalAlpha=.14+.119*Math.sin(k+t*1.31)
  ctx.beginPath();ctx.arc(W*((k*.33463+.05+.052*Math.cos(k*t*.012))%1),H*(1-(k*.5521+t*.015)%1),1+k%3*.46,0,6.29);ctx.fill()
 }
}
function wake(){if(!raf&&!reduced.matches&&!document.hidden)raf=requestAnimationFrame(animate)}
function visibility(){cancelAnimationFrame(raf);raf=0;ctx.clearRect(0,0,W,H);wake()}
document.addEventListener('visibilitychange',visibility)
reduced.addEventListener?.('change',visibility)
addEventListener('resize',resize)
addEventListener('pageshow',()=>{resize();wake()})
resize();wake()
new MutationObserver(()=>{position();wake()}).observe($('main'),{childList:true,subtree:true,attributes:true,attributeFilter:['class']})
new MutationObserver(wake).observe(body,{attributes:true,attributeFilter:['class']})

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





