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
body.prepend(air,backdrop,shadeBox)
body.classList.add('suite','washitsu')
const css=document.createElement('style')
css.textContent="body.indoors.suite.washitsu #interior{display:block!important;max-width:none!important;max-height:none!important;object-fit:fill;right:auto;bottom:auto;pointer-events:none;position:fixed;z-index:0;filter:none!important;background:transparent;transition:filter 1.35s}\nbody.indoors.suite.washitsu.showing[data-room=movie] #interior{filter:brightness(1.10) saturate(1.03)!important}\nbody.indoors.suite.washitsu #room-air{mix-blend-mode:normal;pointer-events:none;z-index:0}\nbody.indoors.suite.washitsu #hearth{background:radial-gradient(ellipse 74% 81% at 50% 46%,transparent 41%,#15082324 78%,#1007268a)!important;pointer-events:none}\nbody.indoors.suite.washitsu .reading .mount:not(.open),\nbody.indoors.suite.washitsu .reading .mount:not(.open) .leather{background:transparent!important;box-shadow:none!important;opacity:1!important;outline-offset:3px;cursor:pointer;border:0!important;overflow:visible!important}\nbody.indoors.suite.washitsu .reading .leather>*,body.indoors.suite.washitsu .reading .leather:before,body.indoors.suite.washitsu .reading .leather:after,body.indoors.suite.washitsu .reading .mount:not(.open) .spread,body.indoors.suite.washitsu .reading .mount.open .leather{display:none!important}\nbody.indoors.suite.washitsu .reading .mount:not(.open):has(.leather:is(:hover,:focus-visible)){background:radial-gradient(ellipse,#fff9bd44 4%,transparent 76%)!important}\nbody.indoors.suite.washitsu .reading .mount:not(.open) .leather:focus-visible{outline:3px solid #fff7be!important}\nbody.indoors.suite.washitsu .reading .mount.open{z-index:12}\nbody.suite.indoors.washitsu .casement .drape{display:none!important}\nbody.suite.indoors.washitsu .casement .sash{box-shadow:none!important;border:1px solid #71443199!important;background:linear-gradient(111deg,#d6ecff0d,transparent 70%)!important}\nbody.suite.indoors.washitsu .casement .sash i,body.suite.indoors.washitsu .casement .sash:before,body.suite.indoors.washitsu .casement .sash:after{opacity:.33}\nbody.suite.indoors.washitsu .casement{overflow:hidden;box-shadow:none!important;border:none!important}\nbody.suite.indoors.washitsu .casement .sash{transition:transform .9s ease!important;transform:none!important}\nbody.suite.indoors.washitsu.breeze .casement .sash{transform:translateX(-96%)!important}\nbody.suite.indoors.washitsu.breeze .casement .sash+.sash{transform:translateX(96%)!important}\nbody.suite.indoors.washitsu .cup-air{pointer-events:none}\nbody.suite.indoors.washitsu .cup-air i{opacity:.62}\nbody.suite.indoors.washitsu .anime .workstation:not(.zoomed) .monitor{border-radius:1.3%/2.1%!important}\nbody.suite.indoors.washitsu main .stage.archive .mount .frames{padding:clamp(10px,3vh,32px) 4% 14px!important}\nbody.suite.indoors.washitsu .projection{border-radius:0!important}\n@media(prefers-reduced-motion:reduce){body.suite.indoors.washitsu .casement .sash,body.suite.indoors.washitsu #interior{transition:none!important}}\n\nbody.indoors.suite.washitsu .reading .mount.open{width:min(90vw,490px)!important;height:auto!important;perspective:none;filter:none}\nbody.indoors.suite.washitsu .reading .mount.open:before,body.indoors.suite.washitsu .reading .mount.open:after,body.indoors.suite.washitsu .reading .open .spread:before,body.indoors.suite.washitsu .reading .open .spread:after{display:none!important}\nbody.indoors.suite.washitsu .reading .open .spread{position:relative;display:block;max-height:72svh;min-height:0;height:auto;overflow:auto;padding:clamp(24px,5vw,44px);border-radius:2px;border:0;background:linear-gradient(111deg,#fffdf7,#fff7e5);box-sizing:border-box;box-shadow:1px 3px #ddcaac,-2px 5px #fff9ed,0 12px 50px #200c0970;visibility:visible;opacity:1;transform:none;transition:none}\nbody.indoors.suite.washitsu .reading .open .spread :is(.notes,.calendar){display:block;padding:0;max-height:none;overflow:visible;opacity:1!important;visibility:visible!important;animation:none!important;transform:none!important;transition:none!important}\nbody.indoors.suite.washitsu .reading .open h3{font:600 22px KaiTi,STKaiti,serif;color:#562e23;margin:0 0 16px;line-height:32px;letter-spacing:.24em}\nbody.indoors.suite.washitsu .reading .open .closebook{display:grid;place-items:center;border:1px solid #95563b47;color:#823d29;background:transparent;width:34px;height:34px;border-radius:50%;float:right;font:21px Arial;cursor:pointer}\nbody.indoors.suite.washitsu .reading .open .contents{display:flex;align-items:baseline;gap:14px;line-height:1.65;color:#40281e;text-decoration:none;font:17px/1.65 KaiTi,STKaiti,serif;padding:14px 0;opacity:1!important;visibility:visible;white-space:normal;overflow-wrap:anywhere}\nbody.indoors.suite.washitsu .reading .open .contents:hover{color:#ac3822}\nbody.indoors.suite.washitsu .reading .open .contents em{display:inline;color:#a84029;font:italic 15px Georgia;margin:0}\nbody.indoors.suite.washitsu .reading .open .turns:empty{display:none}\nbody.suite.washitsu.indoors #room-air{z-index:0;right:auto;bottom:auto;pointer-events:none;transition:opacity 1.35s}\nbody.suite.washitsu.showing #room-air{opacity:.42}\nbody.suite.indoors.washitsu #hearth{z-index:1}\nbody.washitsu.indoors{background:#121323}\nbody.suite.indoors.washitsu .reading .mount:not(.open) .leather{border-radius:0!important}\nbody.suite.indoors.washitsu.breeze .reading .mount:not(.open) .leather:after{content:\"\";display:block!important;position:absolute;bottom:4%;right:10%;width:14%;height:31%;background:linear-gradient(18deg,#c3a18a,#fffcdd 53%,#fffde8);clip-path:polygon(0 92%,94% 0,46% 32%);transform-origin:100% 100%;animation:pageBreeze 3.7s ease-in-out infinite;box-shadow:-1px 1px 3px #27120f8a}\n@keyframes pageBreeze{0%,43%,100%{transform:scale(.08);opacity:0}18%,68%{transform:scale(.76) rotate(4deg);opacity:.8}80%{transform:scale(.46);opacity:.37}}\nbody.suite.indoors.washitsu main .stage.archive .mount .frames{padding:6% 4% 3%!important;gap:10% 3%!important;overflow:auto!important}\nbody.suite.indoors.washitsu main .stage.archive .frames a.painting{border-radius:0!important;background:#fffbed!important;border:0!important;box-shadow:0 1px 3px #42210b42,2px 5px 8px #44210835!important;transform:none!important;overflow:visible!important;position:relative;color:#382216!important}\nbody.suite.indoors.washitsu main .stage.archive .frames a.painting:before{content:'';display:block!important;position:absolute;left:31%;top:-6%;width:38%;height:13%;inset:auto 31% 93%;background:#e8cd8abe!important;box-shadow:0 1px #85602e35;transform:rotate(-2deg);z-index:2}\nbody.suite.indoors.washitsu main .stage.archive .frames a.painting:hover{transform:translateY(-3px)!important}\nbody.indoors.suite.washitsu .movie .projection.projector61{display:block!important;background:radial-gradient(ellipse at 50% 22%,#33323a,#0d0f17 81%)!important;overflow:hidden!important;container-type:inline-size;isolation:isolate;pointer-events:auto}\nbody.washitsu .movie .projector61:before,body.washitsu .movie .projector61:after{display:none!important}\n.projector61 .screen-start,.projector61 .lamp-ignition,.projector61 .reel-list,.projector61 .film-leader{position:absolute;inset:0;display:grid;place-items:center;border:0;opacity:0;pointer-events:none;padding:0;background:none}\n.projector61 .screen-start{opacity:1;pointer-events:auto;width:100%;height:100%;cursor:pointer}\n.projector61 .screen-start:disabled{opacity:0;pointer-events:none}\n.projector61 .screen-start:focus-visible{outline:2px solid #fce4b6;outline-offset:-5px}\n.projector61 .lamp-ignition{z-index:3;transform:scale(.01);background:radial-gradient(ellipse,#fffef0,#ffdb90 77%,#dc9856);border-radius:4%}\n.projector61.screen-on:not(.skip-leader) .lamp-ignition{animation:strikeLamp .72s ease-out both}\n@keyframes strikeLamp{0%{opacity:0;transform:scale(.02)}23%{opacity:.91;transform:scale(.71,.016)}68%{opacity:1;transform:scale(1.1)}100%{opacity:0;transform:scale(1.1)}}\n.projector61 .film-leader{color:#342c27;background:linear-gradient(0deg,#0d0a0633 49.6%,#29231a 50%,transparent 50.4%),linear-gradient(90deg,#eed9b3 49.75%,#423a32 50%,#dfcaad 50.25%);box-shadow:inset 0 0 10cqw #3f2a17b0;overflow:hidden}\n.projector61 .film-leader:before,.projector61 .film-leader:after{content:'';grid-area:1/1;width:34cqw;aspect-ratio:1;border:1px solid #fff0cf;border-radius:50%;outline:1px solid #fff3d4;outline-offset:1.6cqw}\n.projector61 .film-leader:after{width:126cqw;background:conic-gradient(#0d101e00 35%,#29262152 100%);position:absolute}\n.projector61 .film-leader i{font:500 25cqw/1 Georgia,serif;position:absolute;opacity:0}\n.projector61.screen-on:not(.skip-leader,.playing) .film-leader{opacity:1}\n.projector61.screen-on:not(.skip-leader,.playing) .film-leader:after{animation:reelSpin .61s linear .45s 3}\n.projector61.screen-on:not(.skip-leader,.playing) .film-leader i{animation:leader .61s linear .45s}\n.projector61.screen-on .film-leader i:nth-child(2){animation-delay:1.06s!important}\n.projector61.screen-on .film-leader i:nth-child(3){animation-delay:1.67s!important}\n@keyframes leader{0%,100%{opacity:1}}\n@keyframes reelSpin{to{transform:rotate(1turn)}}\n.projector61 .end-reel{position:absolute;z-index:8;top:3%;right:2%;width:clamp(28px,5cqw,38px);aspect-ratio:1;background:#2317138c;color:#fff;border-radius:50%;cursor:pointer;font:20px Arial;border:1px solid #ffffff75}\n.projector61 .end-reel[hidden]{display:none!important}\n.projector61 .reel-list{display:flex;align-items:flex-start;gap:4%;flex-wrap:wrap;align-content:flex-start;padding:7%;background:radial-gradient(ellipse at top,#fff4d7,#e1c399);overflow:auto}\n.projector61.playing .reel-list{opacity:1;pointer-events:auto;transition:opacity .53s}\n.projector61 .film-card{width:29%;min-width:67px;margin-bottom:5%;color:#382218;display:grid;gap:6px;font:clamp(11px,2cqw,16px) KaiTi,serif}\n.projector61 .film-card img{width:100%;aspect-ratio:1.55;object-fit:cover}\n\nbody.suite.indoors.washitsu main .orb-room .orb-lens{position:fixed!important;inset:var(--py) auto auto var(--px)!important;width:var(--pw)!important;height:var(--ph)!important;min-width:44px;min-height:44px;border:0;background:transparent;transform:var(--plane);transform-origin:0 0;cursor:pointer;pointer-events:auto;border-radius:50%;z-index:4}\n.orb-room .orb-lens:focus-visible{outline:2px solid #bbfaff;outline-offset:3px}\n.orb-room .light-beam{position:fixed;left:var(--hub-x);top:var(--hub-y);transform-origin:bottom center;transform:translate(-50%,-100%);width:min(74vw,780px);height:var(--beam);background:linear-gradient(0deg,#baffffff,#5ce5ff45 59%,#aefbff7a),conic-gradient(from -69deg at 50% 100%,transparent,#5bf4ff8a 4deg,transparent 7deg,#54cffc87 34deg,#bdfcff47 54deg,transparent 62deg,#48e5ff5c 106deg,transparent 119deg);clip-path:polygon(0 0,100% 0,51.3% 100%,48.7% 100%);z-index:2;pointer-events:none;opacity:0}\nbody.usingPC .orb-room .light-beam{opacity:.78!important;animation:crystalFlare61 .58s ease-out both}\n@keyframes crystalFlare61{0%{opacity:.9;clip-path:polygon(49.7% 0,50.3% 0,51.3% 100%,48.7% 100%);transform:translate(-50%,-100%) scaleY(.02)}48%{opacity:1;clip-path:polygon(49% 0,51% 0,51.3% 100%,48.7% 100%);transform:translate(-50%,-100%)}100%{opacity:.76;clip-path:polygon(0 0,100% 0,51.3% 100%,48.7% 100%)}}\n.orb-room .light-index[hidden]{display:none!important}\nbody.washitsu main .orb-room .light-index{position:fixed;left:var(--hub-x);top:calc(var(--hub-y) - var(--beam));width:min(89vw,880px);height:min(480px,var(--surface));transform:translate(-50%,-100%);transform-origin:50% bottom;box-sizing:border-box;z-index:6;pointer-events:auto;display:flex;flex-direction:column;gap:10px;padding:clamp(12px,2vh,22px) clamp(16px,2vw,32px);color:#f2fdff;background:linear-gradient(108deg,#062843f7,#073151e3 54%,#102944ec);border:1px solid #8beaffd6;border-radius:10px;box-shadow:0 0 28px #46cefe38,inset 0 0 40px #5ad4ff30;animation:projectIn .56s cubic-bezier(.25,.76,.26,1) .24s both;font:15px system-ui,sans-serif;overflow:auto;overscroll-behavior:contain}\n@keyframes projectIn{0%{clip-path:inset(99% 48% 0);opacity:0}40%{clip-path:inset(97% 0 0);opacity:1}100%{clip-path:inset(0)}}\n.orb-room .light-index .windowhead,.orb-room .light-index .filebar,.orb-room .light-index .folderform{background:none;min-height:0;border:none;position:static;display:flex;align-items:center;gap:12px;flex:none;flex-wrap:wrap;padding:0;color:#ccf7ff}\n.orb-room .light-index .windowhead{justify-content:space-between}\n.orb-room .light-index .windowhead strong{font:600 18px KaiTi,serif;color:#effcff;letter-spacing:2px}\n.orb-room .light-index button,.orb-room .light-index a,.orb-room .light-index input{color:#e0faff;font:inherit;cursor:pointer;border:none;background:none;text-decoration:none}\n.orb-room .light-index button:hover,.orb-room .light-index a:hover{color:white;text-shadow:0 0 9px #77faff}\n.orb-room .light-index input{border:1px solid #59e1ff5c;background:#021a2e91;border-radius:5px;padding:7px 10px;flex:1;min-width:88px;cursor:text;box-sizing:border-box}\n.orb-room .light-index input::placeholder{color:#bae9f3bb}\n.orb-room .light-index .minimize{background:#91e9ff19;border-radius:50%;width:30px;height:30px;font:20px/1 Arial}\n.orb-room .light-index .icons{flex:1;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(136px,42%),1fr));align-content:start;place-items:start;gap:13px;overflow:auto;min-height:96px;max-height:none;padding:0;background:none}\n.orb-room .light-index .pcrow,.orb-room .light-index .pcfile{display:block;max-width:none;width:100%;padding:0;text-align:left;color:white}\n.orb-room .light-index .pcfile img{width:100%;height:auto;aspect-ratio:1.68;object-fit:cover;border-radius:3px}\n.orb-room .light-index .pcfile span{display:block;font-size:14px;overflow-wrap:anywhere;white-space:normal}\n.orb-room .light-index .pcfile:before,.orb-room .light-index .pcfile:after{display:none!important}\n.orb-room .light-index .pcstatus{display:none}\n.orb-room .light-index .pcfolder{padding:12px;border:1px solid #6ee4f8b8;border-radius:4px;text-align:left}\n@media(max-height:610px){body.washitsu main .orb-room .light-index{height:61svh;top:65svh;padding:7px 12px;gap:4px}.orb-room .light-index .windowhead strong{font-size:14px}.orb-room .light-index .icons{grid-template-columns:repeat(auto-fill,minmax(105px,1fr))}}\n@media(prefers-reduced-motion:reduce){body.washitsu .orb-room *,body.washitsu .projector61 *,body.washitsu .reading .mount .leather:after{animation:none!important;transition:none!important}body.usingPC .orb-room .light-beam{opacity:.65}}\n\n.orb-room .orb-lens:after{content:'';position:absolute;inset:2%;border-radius:50%;background:radial-gradient(circle at 41% 32%,#eeffff66,transparent 40%);box-shadow:0 0 2.6vmin #20dfff55,inset 0 0 1.5vmin #b8ffff88;animation:spark61 3.8s ease-in-out infinite alternate;pointer-events:none}\n.orb-room .orb-lens:hover:after,body.usingPC .orb-room .orb-lens:after{box-shadow:0 0 4vmin #76eaff99,inset 0 0 2vmin #a8ffffcc}\n@keyframes spark61{from{opacity:.18;transform:rotate(-24deg)}to{opacity:.85;transform:rotate(39deg)}}\n\nbody.suite.indoors.washitsu main .stage.archive .mount .frames a.painting{flex:0 0 min(46%,168px)!important;min-width:0!important;max-width:46%!important}\n@media(max-width:700px){\n body.suite.indoors.washitsu main .stage.archive .mount .frames{padding:4% 4% 2%!important;gap:8px 5%!important}\n body.suite.indoors.washitsu main .stage.archive .mount .frames a.painting{padding:6px 5px 2px!important;max-height:100%!important}\n}\n\nbody.suite.indoors.washitsu main .stage.archive .mount .frames{padding-top:clamp(12px,2vw,36px)!important}\n@media (max-width:600px){body.suite.indoors.washitsu main .stage.archive .mount .frames{padding-top:8px!important}}\nbody.suite.indoors.washitsu[data-room=manga] main .grid .tier{background:none!important;box-shadow:none!important;border:0!important}\nbody.suite.indoors.washitsu[data-room=manga] main .grid .tier:before,body.suite.indoors.washitsu[data-room=manga] main .grid .tier:after{display:none!important}\n\n#byobu{position:fixed;inset:0;pointer-events:none;z-index:6}\n#byobu .silk{box-sizing:border-box;position:absolute;top:var(--py);left:var(--px);width:var(--pw);height:var(--ph);transform-origin:0 0;transform:var(--plane);background:linear-gradient(90deg,#120d0c,#573522 9%,#2f1b15 93%,#140908);border-top:6px solid #1e100d;border-bottom:7px solid #29120a;box-shadow:1px 4px 9px #17090373}\n#byobu .silk i{position:absolute;inset:4px 7px;border:3px double #dea54e;box-shadow:0 0 0 1px #23120e,inset 0 0 18px #47180880;background:#eec280 var(--painting) var(--slice) center/600% 100% no-repeat;background-blend-mode:multiply}\n#byobu .silk:after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,#2c11033b,#ffce8a12 16%,#2f160531 91%,#29140965),rgba(39,15,3,var(--shade))}\n#byobu .silk b,#byobu .silk b:after{position:absolute;top:9px;left:-2px;width:12px;height:13px;background:linear-gradient(110deg,#8e561e,#ffe3a1,#b27d32);box-shadow:0 188px #eab967,0 328px #b9863b,0 496px #ce9344;z-index:1}\n#byobu .silk b:after{content:'';top:0;left:149px}\n#byobu .silk em{position:absolute;right:6px;top:48%;width:15px;height:40px;background:linear-gradient(90deg,#734413,#f6d891,#94581d);border:1px solid #f2c77c;box-shadow:2px 3px 5px #16070688;z-index:2;border-radius:10px}\n\n#byobu .silk em:after{content:'';position:absolute;inset:5px 2px;background:#462111;border:1px solid #784518;border-radius:10px}\n#byobu button.pull{position:absolute;cursor:pointer;background:none;border:0;display:block;pointer-events:auto;touch-action:pan-y;user-select:none;margin:0;padding:0;-webkit-tap-highlight-color:transparent}\n#byobu button.pull:focus-visible{outline:2px solid #fbe8b2;outline-offset:-2px}\n#byobu:has(.pull:is(:hover,:focus-visible)) em{box-shadow:0 0 15px 5px #ffdc80a3}\nbody.suite.indoors.washitsu[data-room=manga] main .grid .tier{display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr));align-items:end;padding:1% 1% 1.2%!important;gap:1%!important;scroll-snap-align:start}\nbody.suite.indoors.washitsu main #volumes{scroll-snap-type:y mandatory;overscroll-behavior:contain}\nbody.suite.indoors.washitsu main #volumes .cover{margin:0!important;position:relative;align-self:end;justify-self:center;display:block!important;box-shadow:2px 3px 3px #10080785;border-radius:1px 3px 2px 1px}\nbody.suite.indoors.washitsu main #volumes .cover :is(img,.art){display:block;width:100%;height:100%!important;object-fit:cover;border-radius:inherit}\nbody.suite.indoors.washitsu main #volumes .cover span{position:absolute;inset:auto 0 0;padding:2px;font-size:11px;color:#fff;background:#170a05bd;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}\n@media(max-width:740px){body.suite.indoors.washitsu[data-room=manga] main .grid .tier{grid-template-columns:repeat(3,minmax(0,1fr))}body.suite.indoors.washitsu main #volumes .cover span{font-size:9px}}\n\n#byobu .pull[aria-expanded=false]{cursor:w-resize}\n#byobu .pull[aria-expanded=true]{cursor:e-resize}\n#byobu .pull:active{cursor:grabbing}\n#byobu .silk em{width:21px;height:56px;right:9px;top:45%}body.indoors.suite.washitsu main,body.indoors.suite.washitsu:after{animation:none!important;transition:none!important}body.indoors.suite.washitsu:after{display:none!important}body.indoors.suite.washitsu .projector61.playing .reel-list{background:#fff!important;box-shadow:none!important;filter:none!important}body.indoors.suite.washitsu .projector61.playing .reel-list:empty{display:block!important}body.indoors.suite.washitsu .projector61.playing .reel-list:empty:after{content:none!important} @media(prefers-reduced-motion:reduce){.orb-room .orb-lens:after{animation:none}}"
document.head.append(css)
const markers={"anime":[{"panel":[[0.431018,0.556678],[0.568982,0.556678],[0.567315,0.791955],[0.432685,0.791955]],"hub":[0.5,0.560047],"center":[0.5,0.677273],"radius":0.062716,"view":[-1.423,1.37227,-1.16,-0.343,833.3333,0.15133]},{"panel":[[0.393352,0.585022],[0.606648,0.585022],[0.605683,0.688628],[0.394317,0.688628]],"hub":[0.5,0.586484],"center":[0.5,0.637729],"radius":0.09771600000000003,"view":[-1.423,1.37227,-1.16,-0.343,1277.7778,0.054741]}],"movie":[{"panel":[[0.240262,0.177797],[0.759738,0.177797],[0.756573,0.661797],[0.243427,0.661797]],"view":[1.423,1.3126,-1.16,0.62,722.2222,0.032594]},{"panel":[[0.177032,0.435548],[0.822968,0.435548],[0.831833,0.606143],[0.168167,0.606143]],"view":[1.423,1.3126,-1.16,0.62,916.6667,-0.072185]}],"manga":[{"panel":[[0.309024,0.164733],[0.690976,0.164733],[0.686426,0.701465],[0.313574,0.701465]],"fold":[[[[0.786183,0.11646],[0.778455,0.726089]],[[0.690903,0.102971],[0.68552,0.739853]],[[0.595394,0.11646],[0.592818,0.726089]],[[0.5,0.102971],[0.5,0.739853]]],[[[0.786183,0.11646],[0.778455,0.726089]],[[0.772659,0.084203],[0.764521,0.758947]],[[0.758357,0.11646],[0.75138,0.726089]],[[0.744794,0.084203],[0.737487,0.758947]]]],"view":[-1.423,3.2977,-1.16,-0.343,777.7778,0.062309]},{"panel":[[0.292837,0.445445],[0.707163,0.445445],[0.711077,0.61108],[0.288923,0.61108]],"fold":[[[[0.809273,0.431226],[0.815909,0.619027]],[[0.706089,0.427272],[0.710711,0.623483]],[[0.603091,0.431226],[0.605303,0.619027]],[[0.5,0.427272],[0.5,0.623483]]],[[[0.809273,0.431226],[0.815909,0.619027]],[[0.79392,0.421785],[0.800909,0.629682]],[[0.779202,0.431226],[0.785193,0.619027]],[[0.763882,0.421785],[0.770157,0.629682]]]],"view":[-1.423,3.2977,-1.16,-0.343,861.1111,-0.048276]}],"archive":[{"panel":[[0.235637,0.220049],[0.764363,0.220049],[0.764363,0.723962],[0.235637,0.723962]],"view":[1.423,3.24232,-1.16,0.62,833.3333,0]},{"panel":[[0.221139,0.450136],[0.778861,0.450136],[0.785954,0.600082],[0.214046,0.600082]],"view":[1.423,3.24232,-1.16,0.62,888.8889,-0.07395]}],"reading":[{"panel":[[0.35502,0.613049],[0.628423,0.613049],[0.657261,0.727352],[0.322465,0.727352]],"sash":[[0.387757,-0.093975],[0.612243,-0.093975],[0.603246,0.42803],[0.396754,0.42803]],"cup":[0.673906,0.629878],"view":[0,5.49365,-1.16,0.79,861.1111,0.258666]},{"panel":[[0.298893,0.543868],[0.678141,0.543868],[0.71815,0.587978],[0.253727,0.587978]],"sash":[[0.344333,0.271088],[0.655667,0.271088],[0.64321,0.472475],[0.35679,0.472475]],"cup":[0.741232,0.550362],"view":[0,5.49365,-1.16,0.79,1194.4444,0.258224]}]}
const source=tall=>((tall?'./loft-':'./evening-')+key+(key==='manga'?'65.webp':'64.webp'))
const roomNode={reading:'.reading .mount',anime:'.orb-lens',archive:'.frames',movie:'.projection',manga:'.grid'}
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
let W,H,w,h,x,y,meta,tall,raf=0,last=0
const tea=key==='reading'?document.createElement('div'):null
if(tea){tea.className='cup-air';tea.innerHTML='<i></i><i></i>';body.append(tea)}
// Map the sheet, screen or shelf to its four camera projections without distorting the image.
function place(node,quad,naturalWidth,naturalHeight){
 if(!node||!quad)return
 const [[a,b],[c,d],[e,f],[g,j]]=quad.map(([u,v])=>[u*w+x,v*h+y])
 const X=c-e,Y=d-f,U=g-e,V=j-f,L=a-c+e-g,T=b-d+f-j
 const D=X*V-Y*U, m=(L*V-T*U)/D,n=(X*T-Y*L)/D
 const width=naturalWidth||Math.hypot(c-a,d-b),height=naturalHeight||Math.hypot(g-a,j-b)
 const map=[(c-a+m*(c-a))/width,(d-b+m*(d-b))/width,0,m/width,(g-a+n*(g-a))/height,(j-b+n*(j-b))/height,0,n/height,0,0,1,0,0,0,0,1]
 for(const [name,val] of Object.entries({px:a,py:b,pw:width,ph:height}))node.style.setProperty('--'+name,val+'px')
 node.style.setProperty('--plane','matrix3d('+map.join(',')+')')
}
function position(){
 if(!meta)return
 place($(roomNode[key]),meta.panel)
 if(byobu)byobu()
 if(meta.hub){
  const [u,v]=meta.hub, X=x+u*w,Y=y+v*h
  const owner=body.style
  owner.setProperty('--hub-x',X+'px');owner.setProperty('--hub-y',Y+'px')
  const len=min(H*.147,max(32,Y*.21))
  owner.setProperty('--beam',len+'px')
  owner.setProperty('--surface',max(128,Y-len-max(H*.037,43))+'px')
 }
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
 // Bounds of the open parts of the architecture in each Cycles render.
 const [l,r,topEdge,bottomEdge]=tall?(pc?[.198,.802,.334,.628]:study?[.081,1,.221,.508]:[0,1,.368,.624]):
  pc?[.30,.70,0,.638]:study?[.205,1,0,.507]:[0,1,.078,.763]
 depth=1000*h/w
 U=l*1000;V=topEdge*depth;span=(r-l)*1000;rise=(bottomEdge-topEdge)*depth
 const factor=min(w/1000*1.34,sqrt((smallMemory?150000:265000)/(span*rise)))
 air.width=Math.ceil(span*factor);air.height=Math.ceil(rise*factor)
 Object.assign(air.style,{position:'fixed',width:w*span/1000+'px',height:h*(bottomEdge-topEdge)+'px',left:x+w*l+'px',top:y+h*topEdge+'px'})
 S=tall?1.67:1
 ;[cx,eye,cz,az,focal,slope]=meta.view
 factorY=sqrt(1+slope*slope)
 // The same horizon for the lake's edge, textures, waves, and placed geometry.
 HZ=project(0,0,18-72)[1]
 if(pc)fitOrb()
 position();outside(clock)
}
const {sin,cos,PI,min,max,abs,sqrt}=Math,TAU=PI*2,clamp=(a,l=0,h=1)=>min(h,max(l,a))
const pc=key==='anime',study=key==='reading',books=key==='manga',night=key==='movie',atelier=key==='archive'
const smallMemory=navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4||matchMedia('(pointer:coarse)').matches
let cx,eye,cz,az,focal,slope,factorY
let U,V,span,rise,depth,S,HZ,clock=2.28,wind=0,level=0,seed=78114
const c=air.getContext('2d',{alpha:false}),sheet=()=>document.createElement('canvas')
const chance=()=>((seed=seed*16807%2147483647)/2147483647)
const sky=new Image()
sky.src="./view62.jpg"
const fishMesh=unpackMesh("GAEAAF4AAABJAgwAAACC4v+yAScAZQCC4v/EAXgAIgCC4v9JAgwAAACG6v8jAgUAHQCG6v+yAScAZQCG6v8jAgUAHQCC4//YAbP/XACC4/+yAScAZQCC4/8jAgUAHQByxuMwAvX/JAByxuPYAbP/XAByxuMwAvX/JACB4f/KAXT/DQCB4f/YAbP/XACB4f8wAvX/JABxxeFFAuf/EABxxeHKAXT/DQBxxeFFAuf/EABdobjAAZn/tf9dobjKAXT/DQBdobhFAuf/EACQ+v9FAuf/8P+Q+v/AAZn/tf+Q+v9FAuf/8P9lsMnAAQYAlf9lsMnAAZn/tf9lsMlFAuf/8P9uv9s5AvX/3P9uv9vAAQYAlf9uv9s5AvX/3P91zOm8AWkAxv91zOnAAQYAlf91zOk5AvX/3P950/ExAgUA4/950/G8AWkAxv950/ExAgUA4/+E5v/EAXgAIgCE5v+8AWkAxv+E5v8xAgUA4/9zyeVJAgwAAABzyeXEAXgAIgBzyeXEAXgAIgB71/WyAScAZQB71/XAAMcAAAB71/WyAScAZQBlsMm7AHkAfgBlsMnAAMcAAABlsMmyAScAZQBwxODYAbP/XABwxOC7AHkAfgBwxODYAbP/XAB92/rRAMv/ngB92/q7AHkAfgB92/rKAXT/DQCC4//RAMv/ngCC4//KAXT/DQBtvdjXAD//RgBtvdjRAMv/ngBtvdjKAXT/DQBtvtrAAZn/tf9tvtrXAD//RgBtvtrAAZn/tf+A3/7TAD//uv+A3/7XAD//RgCA3/7AAZn/tf9yx+TAAQYAlf9yx+TTAD//uv9yx+TAAQYAlf9fpbzSAMv/Yv9fpbzTAD//uv9fpbzAAQYAlf9svdi8AWkAxv9svdjSAMv/Yv9svdi8AWkAxv9epLvMAHkAgv9epLvSAMv/Yv9epLu8AWkAxv992vrEAXgAIgB92vrMAHkAgv992vrEAXgAIgBquNLAAMcAAABquNLMAHkAgv9quNLAAMcAAACZ//+z/z8AjwCZ//+7/7oAMACZ///AAMcAAACH6/+7AHkAfgCH6/+z/z8AjwCH6/+7AHkAfgCZ//++/4//ggCZ//+7AHkAfgB30O7RAMv/ngB30O6+/4//ggB30O7RAMv/ngCY///C/y//EwCY//++/4//ggCY///RAMv/ngCc///XAD//RgCc///C/y//EwCc///XAD//RgB82PfI/2f/lv982PfC/y//EwB82PfXAD//RgB+2/vTAD//uv9+2/vI/2f/lv9+2/vTAD//uv+C4//V/w0AaP+C4//I/2f/lv+C4//TAD//uv981/bSAMv/Yv981/bV/w0AaP981/bSAMv/Yv+A3//E/6QArf+A3//V/w0AaP+A3//SAMv/Yv+R/f/MAHkAgv+R/f/E/6QArf+R/f/MAHkAgv9/3f27/7oAMAB/3f3E/6QArf9/3f3MAHkAgv9quNPAAMcAAABquNO7/7oAMABquNO7/7oAMABpttCz/z8AjwBpttC8/ocAAABpttCz/z8AjwByxuO7/lIAVQByxuO8/ocAAAByxuOz/z8AjwBwxOC+/4//ggBwxOC7/lIAVQBwxOC+/4//ggBgpr6i/tn/agBgpr67/lIAVQBgpr6+/4//ggBwwt7C/y//EwBwwt6i/tn/agBwwt7C/y//EwCI7v+d/nn/LwCI7v+i/tn/agCI7v/C/y//EwCa///I/2f/lv+a//+d/nn/LwCa///I/2f/lv940vCS/nn/0f940vCd/nn/LwB40vDI/2f/lv+E5v/V/w0AaP+E5v+S/nn/0f+E5v/V/w0AaP+A3v6Z/tn/lv+A3v6S/nn/0f+A3v7V/w0AaP9yx+PE/6QArf9yx+OZ/tn/lv9yx+PE/6QArf9+2/qR/lIAq/9+2/qZ/tn/lv9+2/rE/6QArf9YmrC7/7oAMABYmrCR/lIAq/9YmrC7/7oAMACI7v+8/ocAAACI7v+R/lIAq/+I7v+8/ocAAABhqMCT/QkAMQBhqMCk/SYAEQBhqMC8/ocAAACU//+7/lIAVQCU//+T/QkAMQCU//+7/lIAVQBuv9qt/eD/LQBuv9qT/QkAMQBuv9q7/lIAVQBxxeKi/tn/agBxxeKt/eD/LQBxxeKi/tn/agBww9+E/cn/BwBww9+t/eD/LQBww9+i/tn/agCT//+d/nn/LwCT//+E/cn/BwCT//+d/nn/LwBeo7uH/db/3P9eo7uE/cn/BwBeo7ud/nn/LwBcobiS/nn/0f9cobiH/db/3P9cobiS/nn/0f+M8/+Q/f7/zP+M8/+H/db/3P+M8/+S/nn/0f9iq8OZ/tn/lv9iq8OQ/f7/zP9iq8OZ/tn/lv992fit/SEA5P992fiQ/f7/zP992fiZ/tn/lv9uv9uR/lIAq/9uv9ut/SEA5P9uv9uR/lIAq/+I7f+k/SYAEQCI7f+t/SEA5P+I7f+R/lIAq/+b//+8/ocAAACb//+k/SYAEQCb//9JAgwAAACA4P8jAgUAHQCA4P9HAgAAAACA4P8jAgUAHQBWlaswAvX/JABWlatHAgAAAABWlaswAvX/JABlscpFAuf/EABlscpHAgAAAABlscpFAuf/EACC4v9FAuf/8P+C4v9HAgAAAACC4v9FAuf/8P9cobg5AvX/3P9cobhHAgAAAABcobg5AvX/3P981/YxAgUA4/981/ZHAgAAAAB81/YxAgUA4/982fhJAgwAAAB82fhHAgAAAAB82fi8/dD/AAB/3f13/LL+9f9/3f0O/Lz+FAB/3f28/dD/AABxxeEO/Lz+FABxxeF9/Hz/6P9xxeG8/dD/AABiq8N9/Hz/6P9iq8MJ/QAAAABiq8O8/dD/AACD5P8J/QAAAACD5P+q/RAACwCD5P/gAMH/f/9quNNT/5D+3f5quNOI/0b/2v5quNOI/0b/2v5lsMpT/5D+3f5lsMoi/53+uf5lsMrgAMH/f/9dobmI/0b/2v5doblNANj/Z/9dobm8/TAAAACG6v93/E4B9f+G6v8O/EQBFACG6v+8/TAAAACd//8O/EQBFACd//99/IQA6P+d//+8/TAAAAB1zOl9/IQA6P91zOkJ/QAAAAB1zOm8/TAAAACQ+v8J/QAAAACQ+v+q/fD/CwCQ+v/gAMH/gQB0yudT/5D+IwF0yueI/0b/JgF0yueI/0b/JgF+2/tT/5D+IwF+2/si/53+RwF+2/vgAMH/gQCB4f+I/0b/JgGB4f9NANj/mQCB4f+MALAAAABxxOBt/50BCgBxxOCS/9MAFgBxxOCS/9MAFgBdorpt/50BCgBdorrd/sQAAABdorqS/9MAFgCF5//d/sQAAACF5//R/nwA6v+F5/8AAAEAAgADAAQABQAGAAcACAAJAAoACwAMAA0ADgAPABAAEQASABMAFAAVABYAFwAYABkAGgAbABwAHQAeAB8AIAAhACIAIwAkACUAJgAnACgAKQAqACsALAAtAC4ALwAwADEAMgAzADQANQAHADYANwA4ADkAOgA7ADwAPQA+AD8AQABBAEIAQwBEAEUARgBHAEgASQBKAEsATABNAE4ATwBQAFEAUgBTAFQAVQBWAFcAWABZAFoAVABbAFwAXQBeAF8AYABhAGIAYwBkAGUAZgBnAGgAaQBqAGsAbABtAG4AbwBwAHEAcgBzAHQAdQB2AHcAeAB5AHoAewB8AH0AfgB/AIAAgQCCAIMAhACFAIYAhwCIAIkAigCLAIwAjQCOAI8AkACRAJIAkwCUAJUAlgCXAJgAmQCaAJsAnACdAJ4AnwCgAKEAogCjAKQApQCmAKcAqACpAKoAqwCsAK0ArgCvALAAsQCyALMAtAC1ALYAtwC4ALkAugC7ALwAvQC+AL8AwADBAMIAwwDEAMUAxgDHAMgAyQDKAMsAzADNAM4AzwDQANEA0gDTANQA1QDWANcA2ADZANoA2wDcAN0A3gDfAOAA4QDiAOMA5ADlAOYA5wDoAOkA6gDrAOwA7QDuAO8A8ADxAPIA8wD0APUA9gD3APgA+QD6APsA/AD9AP4A/wAAAQEBAgEDAQQBBQEGAQcBCAEJAQoBCwEMAQ0BDgEPARABEQESARMBFAEVARYBFwE="),lampMesh=unpackMesh("qAAAAFQAAACC/zIAgv+mjFx+ADIAgv+mjFx+ALsBgv+mjFyC/7sBgv+mjFyC/zIAfgD81o1+ADIAfgD81o1+ALsBfgD81o2C/7sBfgD81o2C/zIAgv/RsXSC/7sBgv/RsXSC/7sBfgDRsXSC/zIAfgDRsXR+ADIAgv+4nGZ+ALsBgv+4nGZ+ALsBfgC4nGZ+ADIAfgC4nGaC/7sBgv//9qJ+ALsBgv//9qJ+ALsBfgD/9qKC/7sBfgD/9qKC/zIAgv+AbEd+ADIAgv+AbEd+ADIAfgCAbEeC/zIAfgCAbEdj/wgAY/8bGCWdAAgAY/8bGCWdADcAY/8bGCVj/zcAY/8bGCVj/wgAnQApJTidAAgAnQApJTidADcAnQApJThj/zcAnQApJThj/wgAY/8iHi9j/zcAY/8iHi9j/zcAnQAiHi9j/wgAnQAiHi+dAAgAY/8eGymdADcAY/8eGymdADcAnQAeGymdAAgAnQAeGylj/zcAY/8vKkGdADcAY/8vKkGdADcAnQAvKkFj/zcAnQAvKkFj/wgAY/8UEhydAAgAY/8UEhydAAgAnQAUEhxj/wgAnQAUEhx5/y4Aef8/KCiP/y4Aef8/KCiP/8YBef8/KCh5/8YBef8/KCh5/y4Aj/9gPD2P/y4Aj/9gPD2P/8YBj/9gPD15/8YBj/9gPD15/y4Aef9QMjN5/8YBef9QMjN5/8YBj/9QMjN5/y4Aj/9QMjOP/y4Aef9GLC2P/8YBef9GLC2P/8YBj/9GLC2P/y4Aj/9GLC15/8YBef9vRkeP/8YBef9vRkeP/8YBj/9vRkd5/8YBj/9vRkd5/y4Aef8wHh+P/y4Aef8wHh+P/y4Aj/8wHh95/y4Aj/8wHh95/y4AcQA/KCiP/y4AcQA/KCiP/8YBcQA/KCh5/8YBcQA/KCh5/y4AhwBgPD2P/y4AhwBgPD2P/8YBhwBgPD15/8YBhwBgPD15/y4AcQBQMjN5/8YBcQBQMjN5/8YBhwBQMjN5/y4AhwBQMjOP/y4AcQBGLC2P/8YBcQBGLC2P/8YBhwBGLC2P/y4AhwBGLC15/8YBcQBvRkeP/8YBcQBvRkeP/8YBhwBvRkd5/8YBhwBvRkd5/y4AcQAwHh+P/y4AcQAwHh+P/y4AhwAwHh95/y4AhwAwHh9j/7oBY/8bGCWdALoBY/8bGCWdAOkBY/8bGCVj/+kBY/8bGCVj/7oBnQApJTidALoBnQApJTidAOkBnQApJThj/+kBnQApJThj/7oBY/8iHi9j/+kBY/8iHi9j/+kBnQAiHi9j/7oBnQAiHi+dALoBY/8eGymdAOkBY/8eGymdAOkBnQAeGymdALoBnQAeGylj/+kBY/8vKkGdAOkBY/8vKkGdAOkBnQAvKkFj/+kBnQAvKkFj/7oBY/8UEhydALoBY/8UEhydALoBnQAUEhxj/7oBnQAUEhxxAC4Aef8/KCiHAC4Aef8/KCiHAMYBef8/KChxAMYBef8/KChxAC4Aj/9gPD2HAC4Aj/9gPD2HAMYBj/9gPD1xAMYBj/9gPD1xAC4Aef9QMjNxAMYBef9QMjNxAMYBj/9QMjNxAC4Aj/9QMjOHAC4Aef9GLC2HAMYBef9GLC2HAMYBj/9GLC2HAC4Aj/9GLC1xAMYBef9vRkeHAMYBef9vRkeHAMYBj/9vRkdxAMYBj/9vRkdxAC4Aef8wHh+HAC4Aef8wHh+HAC4Aj/8wHh9xAC4Aj/8wHh9xAC4AcQA/KCiHAC4AcQA/KCiHAMYBcQA/KChxAMYBcQA/KChxAC4AhwBgPD2HAC4AhwBgPD2HAMYBhwBgPD1xAMYBhwBgPD1xAC4AcQBQMjNxAMYBcQBQMjNxAMYBhwBQMjNxAC4AhwBQMjOHAC4AcQBGLC2HAMYBcQBGLC2HAMYBhwBGLC2HAC4AhwBGLC1xAMYBcQBvRkeHAMYBcQBvRkeHAMYBhwBvRkdxAMYBhwBvRkdxAC4AcQAwHh+HAC4AcQAwHh+HAC4AhwAwHh9xAC4AhwAwHh8AAAEAAgACAAMAAAAEAAUABgAGAAcABAAIAAkACgAKAAsACAAMAA0ADgAOAA8ADAAQABEAEgASABMAEAAUABUAFgAWABcAFAAYABkAGgAaABsAGAAcAB0AHgAeAB8AHAAgACEAIgAiACMAIAAkACUAJgAmACcAJAAoACkAKgAqACsAKAAsAC0ALgAuAC8ALAAwADEAMgAyADMAMAA0ADUANgA2ADcANAA4ADkAOgA6ADsAOAA8AD0APgA+AD8APABAAEEAQgBCAEMAQABEAEUARgBGAEcARABIAEkASgBKAEsASABMAE0ATgBOAE8ATABQAFEAUgBSAFMAUABUAFUAVgBWAFcAVABYAFkAWgBaAFsAWABcAF0AXgBeAF8AXABgAGEAYgBiAGMAYABkAGUAZgBmAGcAZABoAGkAagBqAGsAaABsAG0AbgBuAG8AbABwAHEAcgByAHMAcAB0AHUAdgB2AHcAdAB4AHkAegB6AHsAeAB8AH0AfgB+AH8AfACAAIEAggCCAIMAgACEAIUAhgCGAIcAhACIAIkAigCKAIsAiACMAI0AjgCOAI8AjACQAJEAkgCSAJMAkACUAJUAlgCWAJcAlACYAJkAmgCaAJsAmACcAJ0AngCeAJ8AnACgAKEAogCiAKMAoACkAKUApgCmAKcApAA=")
function unpackMesh(bytes){
 const raw=Uint8Array.from(atob(bytes),ch=>ch.charCodeAt(0))
 const v=new DataView(raw.buffer),n=v.getUint32(0,true),m=v.getUint32(4,true)
 const a=new Float32Array(n*6),indices=new Uint16Array(m*3)
 for(let i=0,j=8;i<n*6;i+=6,j+=9)for(let k=0;k<3;k++){
  a[i+k]=v.getInt16(j+k*2,true)/1024;a[i+k+3]=v.getUint8(j+6+k)
 }
 for(let i=0;i<indices.length;i++)indices[i]=v.getUint16(8+n*9+2*i,true)
 return {a,indices}
}
function project(X,Y,Z){
 const d=18-Z,v=eye-Y
 const k=focal*factorY/max(.01,d+slope*v)
 return [500+X*k,depth/2+(v-d*slope)*k/factorY,k]
}
function lakePoint(x,y,z){
 const dx=x-cx,dz=z-cz,cs=cos(az),sn=sin(az),d=dx*sn+dz*cs
 if(d<.45)return [-10000,-10000,0]
 return project(-dx*cs+dz*sn,y,18-d)
}
function visible(X,pad=0){
 return X>=U-pad&&X<=U+span+pad&&(pc||study||X<198+pad||X>802-pad)
}
const rand=()=>chance()-.5,flakes=Array.from({length:130},()=>[chance(),chance(),chance(),chance()])
const shine=sheet(),mist=sheet()
for(const [tex,tint]of [[shine,'255,145,56'],[mist,'211,239,255']]){
 tex.width=tex.height=96;const b=tex.getContext('2d'),grad=b.createRadialGradient(48,48,0,48,48,48)
 for(const [r,v]of [[0,1],[.18,.57],[.51,.17],[1,0]])grad.addColorStop(r,'rgba('+tint+','+v+')')
 b.fillStyle=grad;b.fillRect(0,0,96,96)
}
function flare(ctx,x,y,size,amp,tex=shine,h=size){
 ctx.globalAlpha=clamp(amp);ctx.drawImage(tex,x-size*.5,y-h*.5,size,h);ctx.globalAlpha=1
}
function wave(x,z,t){return .032*sin(2*x+z+t*1.54)+.019*cos(2*z-t*1.21)+.012*sin(3.73*x-3.84*z+t*2.68)}
function drawSolid(mesh,place,crystal=false,variant=0,target=c,edge=.74){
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
  target.beginPath();target.moveTo(A[0],A[1]);target.lineTo(D[0],D[1]);target.lineTo(E[0],E[1]);target.closePath()
  target.fillStyle=tint;target.globalAlpha=crystal?.7:1;target.fill();target.lineWidth=crystal?edge:.48;target.strokeStyle=crystal?'#e0ffff':tint;target.stroke()
 }
 target.globalAlpha=1
}
function leap(t,n,x0,z0,reach,height,scale){
 const p=t%7.64,dt=n?1.86:2.15
 if(p>=0&&p<=dt){
  const u=p/dt,theta=Math.atan2(4*height*(1-2*u),reach)
  const X=x0+u*reach,Y=level+4*height*u*(1-u)-.38
  const [x,y,k]=lakePoint(X,Y,z0)
  if(!k||y>V+rise+k||!visible(x,k))return
  const sk=k
  const surf=lakePoint(X,level,z0)[1]
  c.save()
  c.beginPath();c.rect(0,0,1000,surf);c.clip()
  for(let j=0;j<(n?16:30);j++){
   const [v,l,a,b]=flakes[j],q=u-v*.24
   if(q<0)continue
   const [xx,yy]=lakePoint(x0+reach*q,level+4*height*q*(1-q)-.38+(a-.5)*.31,z0+.15*b)
   c.globalAlpha=.77*(1-v);c.fillStyle='#d1f9ff';c.fillRect(xx,yy,1.35+l,1.4+l)
  }
  c.globalCompositeOperation='screen';flare(c,x,y,k*1.7,.74,mist);c.globalCompositeOperation='source-over'
  drawSolid(fishMesh,(a,b,d)=>{
   const tail=clamp(.321-a)**2
   d+=.24*tail*sin(t*9.12+4.31*a)
   b+=.057*tail*cos(t*9.12+4.31*a)
   return lakePoint(X+scale*(a*cos(theta)-b*sin(theta)),Y+scale*(a*sin(theta)+b*cos(theta)),z0+d*scale)
  },true,n)
  c.restore()
  flare(c,x,surf+max(0,surf-y)*.63,sk*.99,.45,mist,sk*.25)
 }
 for(let i=0;i<2;i++){
  const a=p-(i?dt-.14:.13)
  if(a<0||a>1.56)continue
  const xx=x0+(i?.95:.05)*reach
  const [x,y,k]=lakePoint(xx,level,z0)
  if(!k||y>V+rise+k||!visible(x,2*k))continue
  for(let j=0;j<3;j++){
   const radius=k*(.12+.73*a+.11*j)
   c.lineWidth=.91;c.beginPath();c.ellipse(x,y,radius,clamp(eye*k/focal,.07,.79)*radius,0,0,TAU)
   c.strokeStyle='rgba(184,240,255,'+(.59-.37*a)/(1+j*.44)+')';c.stroke()
  }
  const f=a*1.55
  if(f<1)for(let j=0;j<17;j++){
   const [,v,d]=flakes[j];c.fillStyle='#d4fcffe0'
   c.fillRect(x+(v-.5)*k*f*1.6,y-2.25*k*d*f*(1-f),1.75,2.1)
  }
 }
}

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
 for(let j=0;j<2;j++){
  const [tile,tone]=drift[(j+(night?1:atelier?2:0))%3],p=t*(.58+j*.085)+j*2.57
  const anchor=pc||study?(j?602:418):(j?906:89)
  const z=-8+j*3+1.8*cos(p*.4),airY=(j?3.94:5.36)+sin(p)*.29
  const k=project(0,airY,z)[2]
  const [x,y]=project((anchor-500)/k+sin(p*.36)*.69,airY,z)
  const s=k*(j?.51:.674)
  if(!visible(x,s))continue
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

// The bank and the distant sky use the same rendered panorama as the homepage.
// Water, airborne creatures, lanterns and falling snow share the lens above.
const buoys=[[7.284,-5.289,0.789,4.096],[8.523,-7.436,0.798,4.503],[12.478,-10.964,0.89,1.392],[7.567,0.202,0.551,1.917],[7.54,2.224,1,5.572],[11.044,5.067,0.819,6.024],[5.77,-9.96,0.884,0.987],[11.514,-12.872,0.676,3.59],[6.609,-2.924,0.701,3.473],[8.421,-2.485,0.592,3.249],[12.971,-4.366,0.616,5.943],[16.044,3.286,0.486,5.614],[16.38,4.603,0.851,0.461],[17.833,-3.047,1.017,5.489],[9.699,-2.141,0.486,4.845],[14.482,-3.036,0.917,6.253],[14.094,-5.656,0.484,4.809],[10.766,1.721,0.492,5.206],[9.95,7.573,1.037,0.146],[7.327,3.573,0.637,4.885],[14.562,7.476,0.791,1.555],[11.642,0.464,0.857,5.961],[13.928,-1.004,0.793,0.614],[13.735,3.418,0.998,5.433],[13.763,-9.484,0.573,3.345],[6.771,-12.778,1.027,1.492],[14.591,1.031,1.065,0.594],[16.043,-9.085,0.612,1.878],[8.677,-12.171,0.697,3.849],[9.756,-6.699,0.529,5.547],[15.287,-0.171,1.032,1.122],[11.013,-1.718,0.876,4.995],[7.197,-1.074,0.575,3.085],[16.925,0.437,1.042,4.839],[15.179,-8.079,0.873,5.309],[5.775,3.94,0.787,0.053],[14.053,-7.303,0.916,2.878],[6.817,6.944,0.946,0.083],[16.863,6.172,0.592,5.921],[15.039,-4.787,0.56,1.768],[12.412,-0.889,0.582,2.359],[-4.1,6.28,1.24,1.5],[-2.4,5.12,0.86,0.31],[1.97,5.32,0.93,0.34],[4.31,6.17,1.18,0.68],[7.1,4.71,0.86,0.42],[6.23,1.19,0.82,1.11],[-0.13,6.91,0.72,0.8]]
const crests=Array.from({length:350},()=>[chance(),chance(),chance(),chance()*TAU])
function lake(t){
 const width=max(pc?745:1104,focal*1.31)
 const left=(1000-width)*(.5-.39*az)+wind*3
 const horizon=HZ-.313*width
 const skyready=sky.complete&&sky.naturalWidth
 const end=max(HZ+1,V+rise)
 c.fillStyle='#15223c';c.fillRect(U,V,span,rise)
 if(skyready){
  c.drawImage(sky,left,horizon,width,width*464/960)
  if(horizon>V)c.drawImage(sky,0,0,960,1,left,V,width,horizon-V+.5)
  c.fillStyle=night?'#1a104d77':study?'#03133b66':books?'#24458830':atelier?'#ab632d20':'#0c326652'
  c.fillRect(U,V,span,HZ-V+2)
 }
 const g=c.createLinearGradient(0,HZ,0,end)
 g.addColorStop(0,'#2859a9');g.addColorStop(1,'#031535')
 c.fillStyle=g;c.fillRect(U,HZ+width*.016,span,end-HZ)
 if(skyready){
  const step=max(2,(end-HZ)/41)
  for(let y=HZ+width*.013;y<end;y+=step){
   const p=(y-HZ)/(end-HZ),s=.8+7*p
   const dx=s*(sin(y*.4+t*1.6)+.42*cos(y*.153-t*2.2))
   const v=314+127*(1-Math.exp(-(y-HZ-width*.013)*7.8/width))
   c.globalAlpha=clamp(.89-.48*p,.25,.84)
   c.drawImage(sky,0,v,960,4,left+dx,y,width,step+.7)
   c.globalAlpha=.16*(1-p)
   c.drawImage(sky,0,clamp(300-(y-HZ)*1.37/S+dx,0,451),960,6,left-dx,y,width,step+.72)
  }
 }
 c.globalAlpha=1
 for(const [u,v,q,f]of crests){
  const z=-51+v*64,X=(u-.5)*(18-z)/focal*1000
  const h=wave(cx-X*cos(az)+(18-z)*sin(az),cz+X*sin(az)+(18-z)*cos(az),t)
  if(h<.005)continue
  const [x,y,k]=project(X,h,z)
  if(y>end||!visible(x,10))continue
  c.fillStyle=q>.85?'#fff3dc':'#90e6ff';c.globalAlpha=clamp(h*10)*(.6+.4*sin(f+t))
  c.fillRect(x,y,k*(.04+.19*q),.6+q*.65)
 }
 c.globalAlpha=1
}
function lights(t){
 for(const [x0,z,size,f]of buoys){
  const x=x0+.065*sin(t*.52+f),y=wave(x,z,t)*.85
  const [X,Y,k]=lakePoint(x,y,z),s=k*size
  if(!k||!visible(X,s*.3)||Y-s*.57>V+rise||Y<V)continue
  const a=f+.09*sin(t*.8),sn=sin(a),cs=cos(a)
  drawSolid(lampMesh,(u,v,w)=>lakePoint(x+(cs*u+sn*w)*size,y+v*size,z+(cs*w-sn*u)*size))
  c.globalCompositeOperation='screen'
  flare(c,X,Y-s*.224,s*1.52,.77+.12*cos(t*1.72+f))
  flare(c,X,Y+s*.27,s*.51,.44,shine,s*1.12)
  c.globalCompositeOperation='source-over'
  for(let j=0;j<10;j++){
   const a=sin(j*.91+t*2.12+f)
   c.fillStyle=j%2?'#ffe49c7a':'#ffb2457a'
   c.fillRect(X+(.064*a-.14)*s,Y+j*.055*s+1,s*(.28-.012*j+.054*a),max(.8,s*.03))
  }
 }
}
let target=0,shift=0
addEventListener('pointermove',e=>{
 if(e.pointerType==='mouse'&&!reduced.matches)target=clamp(e.clientX/W-.5,-.5,.5)*.62
},{passive:true})
function outside(t){
 shift+=(target-shift)*.094
 wind=shift+.189*sin(t*.218)+.054*sin(t*.486)
 const ax=air.width/span,ay=air.height/rise
 c.setTransform(ax,0,0,ay,-U*ax,-V*ay)
 c.save()
 if(!study&&!pc){c.beginPath();c.rect(0,V,225,rise);c.rect(775,V,225,rise);c.clip()}
 lake(t);skyDrift(t)
 // Use the four leap paths of world63.js in the island's world coordinates.
 if(W<760||W/H<1.07){
  leap(t,0,1.63,5.19,1.88,1.04,.58)
  leap(t+4.75,1,-1.91,5.83,1.98,1.44,.44)
 }else{
  leap(t,0,3.42,5.19,3.04,1.57,.8)
  leap(t+6.09,1,-3.04,5.83,2.62,1.44,.56)
  leap(t+4.18,2,5.5,1.6,2.47,1.33,.56)
  leap(t+2.27,3,.28,5.54,2.35,1.23,.49)
 }
 lights(t)
 for(const [u,v,r,f]of flakes){
  const z=-22+r*31,X=(u-.5)*(18-z)*1000/focal+.32*sin(t*.73+v*29)
  const [x,y,k]=project(X,eye+5-((v+t*(.041+f*.038))%1)*11,z)
  if(y<V||y>V+rise||!visible(x,4))continue
  const size=clamp(k*(.009+.01*f),.56,3.8)
  if(size>2.2)flare(c,x,y,size*3,.78,mist)
  else {c.fillStyle='#f1f9ffd9';c.beginPath();c.arc(x,y,size,0,TAU);c.fill()}
 }
 c.restore()
 if(pc)drawOrb(t)
}

const lens=pc?sheet():null, facets=pc?{"v": [[0.0, 0.0, -1.0], [0.72361, -0.52573, -0.44722], [-0.27639, -0.85065, -0.44722], [-0.89443, 0.0, -0.44722], [-0.27639, 0.85065, -0.44722], [0.72361, 0.52573, -0.44722], [0.27639, -0.85065, 0.44722], [-0.72361, -0.52573, 0.44722], [-0.72361, 0.52573, 0.44722], [0.27639, 0.85065, 0.44722], [0.89443, 0.0, 0.44722], [0.0, 0.0, 1.0], [-0.16246, -0.5, -0.85065], [0.42532, -0.30901, -0.85065], [0.26287, -0.80901, -0.52574], [0.85065, 0.0, -0.52574], [0.42532, 0.30901, -0.85065], [-0.52573, 0.0, -0.85065], [-0.68819, -0.5, -0.52574], [-0.16246, 0.5, -0.85065], [-0.68819, 0.5, -0.52574], [0.26287, 0.80901, -0.52574], [0.95106, -0.30901, 0.0], [0.95106, 0.30901, 0.0], [0.0, -1.0, 0.0], [0.58779, -0.80902, 0.0], [-0.95106, -0.30901, 0.0], [-0.58779, -0.80902, 0.0], [-0.58779, 0.80902, 0.0], [-0.95106, 0.30901, 0.0], [0.58779, 0.80902, 0.0], [0.0, 1.0, 0.0], [0.68819, -0.5, 0.52574], [-0.26287, -0.80901, 0.52574], [-0.85065, 0.0, 0.52574], [-0.26287, 0.80901, 0.52574], [0.68819, 0.5, 0.52574], [0.16246, -0.5, 0.85065], [0.52573, 0.0, 0.85065], [-0.42532, -0.30901, 0.85065], [-0.42532, 0.30901, 0.85065], [0.16246, 0.5, 0.85065]], "f": [[0, 13, 12], [1, 13, 15], [0, 12, 17], [0, 17, 19], [0, 19, 16], [1, 15, 22], [2, 14, 24], [3, 18, 26], [4, 20, 28], [5, 21, 30], [1, 22, 25], [2, 24, 27], [3, 26, 29], [4, 28, 31], [5, 30, 23], [6, 32, 37], [7, 33, 39], [8, 34, 40], [9, 35, 41], [10, 36, 38], [38, 41, 11], [38, 36, 41], [36, 9, 41], [41, 40, 11], [41, 35, 40], [35, 8, 40], [40, 39, 11], [40, 34, 39], [34, 7, 39], [39, 37, 11], [39, 33, 37], [33, 6, 37], [37, 38, 11], [37, 32, 38], [32, 10, 38], [23, 36, 10], [23, 30, 36], [30, 9, 36], [31, 35, 9], [31, 28, 35], [28, 8, 35], [29, 34, 8], [29, 26, 34], [26, 7, 34], [27, 33, 7], [27, 24, 33], [24, 6, 33], [25, 32, 6], [25, 22, 32], [22, 10, 32], [30, 31, 9], [30, 21, 31], [21, 4, 31], [28, 29, 8], [28, 20, 29], [20, 3, 29], [26, 27, 7], [26, 18, 27], [18, 2, 27], [24, 25, 6], [24, 14, 25], [14, 1, 25], [22, 23, 10], [22, 15, 23], [15, 5, 23], [16, 21, 5], [16, 19, 21], [19, 4, 21], [19, 20, 4], [19, 17, 20], [17, 3, 20], [17, 18, 3], [17, 12, 18], [12, 2, 18], [15, 16, 5], [15, 13, 16], [13, 0, 16], [12, 14, 2], [12, 13, 14], [13, 1, 14]]}:null
if(pc){
 lens.id='lens62';lens.setAttribute('aria-hidden','true')
 Object.assign(lens.style,{position:'fixed',pointerEvents:'none',zIndex:'1'})
 backdrop.after(lens)
}
function fitOrb(){
 const r=meta.radius*w,d=2.36*r,size=clamp(Math.round(d*min(devicePixelRatio||1,1.75)),96,304)
 if(size!==lens.width)lens.width=lens.height=size
 Object.assign(lens.style,{left:(x+meta.center[0]*w-d*.5)+'px',top:(y+meta.center[1]*h-d*.5)+'px',width:d+'px',height:d+'px'})
}
// Hologram uses the same indexed fish as the lake, drawn inside the glass clip.
function hologram(b,t,scale){
 const pulse=.5+.5*sin(t*2.6), drift=.16*sin(.91*t), roll=.09*sin(1.36*t)
 b.save()
 b.globalCompositeOperation='screen'
 flare(b,0,0,1.89,.30,mist,1.3)
 for(let j=0;j<2;j++){
  b.strokeStyle=j?'#86ffff77':'#96fdffcd';b.lineWidth=.94/scale
  b.beginPath();b.ellipse(0,.47+j*.055,.49+.073*j,.097,.04,0,TAU);b.stroke()
 }
 b.translate(.10+.068*cos(.91*t),-.048+roll)
 b.rotate(-.131+.11*sin(t*1.39))
 for(let i=0;i<18;i++){
  const angle=i*2.39+t*.5
  b.fillStyle=i%3?'#bfffffc7':'#fffff9d9'
  const v=(i*.137+t*.112)%1
  b.fillRect(-.38-v*.56,.17*sin(angle)*v,.017,.017)
 }
 b.globalCompositeOperation='source-over'
 const yaw=.37*sin(.898*t),flap=5.91*t
 drawSolid(fishMesh,(a,y,d)=>{
  const tail=clamp(.34-a)**2
  d+=.32*tail*sin(flap+4.61*a)
  y+=.10*tail*cos(flap+4.61*a)
  const z=a*sin(yaw)+d*cos(yaw)
  const f=(.785+.032*drift)/(1-.25*z)
  return [f*(a*cos(yaw)-d*sin(yaw)),-y*f,z]
 },true,0,b,.78/scale)
 b.globalCompositeOperation='screen'
 b.strokeStyle='#a8ffffc2';b.lineWidth=1/scale
 const scan=-.37+.76*((t*.49)%1)
 b.beginPath();b.moveTo(-.46,scan);b.lineTo(.45,scan);b.stroke()
 b.restore()
 b.save()
 b.rotate(.28*t)
 for(let j=0;j<32;j++){
  b.rotate(TAU/32)
  b.fillStyle=j%4?'#c3ffffa9':'#f7ffff'
  b.fillRect(-.008,-.861,.014,j%4?.029:.074)
 }
 b.beginPath();b.arc(0,0,.868,.25,1.94);b.arc(0,0,.868,2.1,2.91)
 b.strokeStyle='#77fcffcb';b.lineWidth=1/scale;b.stroke()
 b.restore()
}
function drawOrb(t){
 const b=lens.getContext('2d'),scale=lens.width/2.36
 b.setTransform(scale,0,0,scale,lens.width/2,lens.width/2)
 b.clearRect(-1.18,-1.18,2.36,2.36)
 b.save()
 b.beginPath();b.arc(0,0,1,0,TAU);b.clip()
 // Mild lens refraction through the crystal. Composite outdoor and interior passes.
 const rad=meta.radius*1000,mid=meta.center[1]*depth
 const factor=1.24+.016*sin(t*.91)
 b.drawImage(air,(U-500)*factor/rad,(V-mid)*factor/rad,span*factor/rad,rise*factor/rad)
 if(backdrop.complete&&backdrop.naturalWidth)b.drawImage(backdrop,-500*factor/rad,-mid*factor/rad,1000*factor/rad,depth*factor/rad)
 const v=b.createRadialGradient(-.14,-.16,.02,0,0,1)
 v.addColorStop(0,'#a0edff16');v.addColorStop(.65,'#7befff30')
 v.addColorStop(.87,'#3c9aea69');v.addColorStop(.97,'#b5ffffa0');v.addColorStop(1,'#ffffffed')
 b.fillStyle=v;b.fillRect(-1,-1,2,2)
 hologram(b,t,scale)
 const u=t*.274,a=.31+.124*sin(t*.55)
 const pos=facets.v.map(([x,y,z])=>{
  const p=x*cos(u)+z*sin(u),q=z*cos(u)-x*sin(u)
  return [p,y*cos(a)+q*sin(a),q*cos(a)-y*sin(a)]
 })
 for(let side of [-1,1])for(const [i,j,k]of facets.f){
  const [x,y,z]=pos[i],[m,n,o]=pos[j],[p,q,r]=pos[k]
  const d=(z+o+r)/3
  if(d*side<0)continue
  const spec=clamp((-(x+m+p)*.47-(y+n+q)*.62+d*2.04-2.56)*3)
  b.beginPath();b.moveTo(x,y);b.lineTo(m,n);b.lineTo(p,q);b.closePath()
  if(side>0){
   b.fillStyle=spec>.26?'#efffff':['#4394de','#29daff','#60edff','#b7d7ff','#3b6cbf'][i%5]
   b.globalAlpha=.045+.085*(1-d)+spec*.27;b.fill()
  }
  b.globalAlpha=side<0?.071:.24+.43*(1-d)
  b.lineWidth=(side<0?.61:.98)/scale;b.strokeStyle='#e1ffff';b.stroke()
 }
 b.globalAlpha=1;b.globalCompositeOperation='screen'
 for(const [dx,dy,sz]of [[-.4,-.59,.25],[.51,.63,.16],[-.69,.19,.08]]){
  flare(b,dx+.05*sin(u+dy),dy,sz*2,.76,mist);flare(b,dx+.05*sin(u+dy),dy,sz*.56,.96,mist)
 }
 b.restore()
 b.beginPath();b.arc(0,0,.994,0,TAU)
 b.strokeStyle='#e3ffff';b.lineWidth=.014;b.shadowColor='#58edff';b.shadowBlur=scale*.088;b.stroke();b.shadowBlur=0
}
// Each pair of hinges is projected by the room's Blender camera.
function foldingScreen(){
 const group=document.createElement('div')
 group.id='byobu'
 group.style.setProperty('--painting','url("'+"./ink65.webp"+'")')
 const leaves=[],btn=document.createElement("button")
 const previous=document.referrer?new URL(document.referrer):null
 const cameBack=previous?.origin===location.origin&&previous.searchParams.get('s')==='manga'&&previous.searchParams.has('id')
 let opened=history.state?.byobu??(args.get('rack')==='1'||cameBack),amount=+opened,frame=0
 const label=()=>opened?'向右展开屏风':'向左推开屏风，查看书架'
 for(let i=0;i<6;i++){
  const paper=document.createElement('div')
  paper.className='silk'
  paper.setAttribute('aria-hidden','true')
  paper.style.setProperty('--slice',i*20+'%')
  paper.innerHTML='<i></i><b></b>'+(i===5?'<em></em>':'')
  leaves.push(paper);group.append(paper)
 }
 btn.type='button';btn.className='pull'
 btn.setAttribute('aria-controls','volumes')
 group.append(btn)
 let drag=null,ignoreClick=false,travel=1
 btn.onclick=e=>{
  if(ignoreClick&&e.detail){ignoreClick=false;return}
  toggle(!opened)
 }
 btn.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  ignoreClick=false
  drag={id:e.pointerId,x:e.clientX,from:amount}
  btn.setPointerCapture(e.pointerId)
 }
 btn.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=drag.x-e.clientX
  if(!ignoreClick&&Math.abs(dx)<5)return
  if(!ignoreClick){cancelAnimationFrame(frame);drag.from=amount}
  ignoreClick=true
  amount=clamp(drag.from+dx/travel)
  layout()
 }
 function finish(e){
  if(!drag||drag.id!==e.pointerId)return
  const dx=drag.x-e.clientX
  drag=null
  if(ignoreClick)toggle(e.type!=='pointerup'?opened:Math.abs(dx)>Math.min(35,travel*.15)?dx>0:amount>=.5)
 }
 btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=finish
 body.append(group)
 function access(){
  const grid=$('main .grid')
  if(grid){
   grid.id='volumes'
   grid.inert=!opened||amount<1
   grid.style.visibility=amount>0?'visible':'hidden'
  }
  btn.title=label()
  btn.setAttribute('aria-label',label())
  btn.setAttribute('aria-expanded',String(opened))
 }
 function layout(){
  if(!meta?.fold)return
  const [start,end]=meta.fold
  // Keep the left jamb fixed. The rightmost pair folds first, then the middle and left.
  const joints=[start[0].map(([a,b])=>[1-a,b])]
  const full=start[0][0][0]*2-1,step=(end[0][0][0]-end[3][0][0])*.29
  travel=(full-6*step)*w
  const widths=[-1,0,1].map(n=>amount+n*.96*amount*(1-amount))
  for(let i=0;i<6;i++){
   const v=widths[i>>1],j=i+1
   const next=[0,1].map(k=>{
    const anchor=1-start[0][k][0],scale=(1-2*anchor)/full
    const z=start[j%2][k][1]+(end[j%2][k][1]-start[j%2][k][1])*Math.sin(v*Math.PI*.5)
    return [joints[i][k][0]+scale*((1-v)*full/6+v*step),z]
   })
   joints.push(next)
   const [tl,bl]=joints[i],[tr,br]=next
   const quad=[tl,tr,br,bl].map(([a,b],n)=>[a+((n===0||n===3)?-.55:.55)/w,b])
   place(leaves[i],quad,160,540)
   leaves[i].style.setProperty('--shade',String((i%2 ? .10:.014)+v*(i%2 ? .25:.54)))
  }
  const left=Math.min(...joints[0].map(p=>p[0])),right=Math.max(...joints[6].map(p=>p[0]))
  const wide=Math.max(42,(right-left)*w)
  const top=joints[5][0][1],bottom=joints[5][1][1]
  Object.assign(btn.style,{left:x+right*w-wide+'px',top:y+top*h+'px',width:wide+'px',height:(bottom-top)*h+'px'})
  access()
 }
 function toggle(on){
  opened=on
  try{history.replaceState({...history.state,byobu:on},'')}catch{}
  cancelAnimationFrame(frame)
  const from=amount,start=performance.now(),length=920*Math.abs(+opened-from)
  function move(now){
   const progress=reduced.matches||!length?1:clamp((now-start)/length)
   amount=progress===1?+opened:from+(+opened-from)*progress*progress*(3-2*progress)
   layout()
   if(progress<1)frame=requestAnimationFrame(move)
   else frame=0
  }
  move(start)
 }
 addEventListener('keydown',e=>{
  if(e.key==='Escape'&&opened&&!e.defaultPrevented&&!$('dialog[open]')){
   toggle(false);btn.focus({preventScroll:true})
  }
 })
 return layout
}
const byobu=books?foldingScreen():null
let budget=smallMemory?80:50,slowFrames=0
function animate(ms){
 raf=0
 if(document.hidden||reduced.matches||$('.reading .open'))return
 raf=requestAnimationFrame(animate)
 const idle=body.classList.contains('usingPC')||body.classList.contains('showing')
 if(ms-last<(idle?140:budget))return
 clock+=min(155,ms-last)*.001;last=ms
 const begin=performance.now()
 outside(clock)
 if(performance.now()-begin>13){if(++slowFrames>3)budget=91}else slowFrames=max(0,slowFrames-1)
}
function wake(){if(!raf&&!reduced.matches&&!document.hidden)raf=requestAnimationFrame(animate)}
function visibility(){cancelAnimationFrame(raf);raf=0;outside(clock);wake()}
document.addEventListener('visibilitychange',visibility)
reduced.addEventListener?.('change',visibility)
addEventListener('resize',resize)
addEventListener('pageshow',e=>{if(e.persisted){resize();wake()}})
resize();wake()
for(const img of [sky,backdrop])img.addEventListener('load',()=>{if(!document.hidden)outside(clock)})
new MutationObserver(()=>{position();wake()}).observe($('main'),{childList:true,subtree:true,attributes:true,attributeFilter:['class']})
new MutationObserver(wake).observe(body,{attributes:true,attributeFilter:['class']})

})()
}
