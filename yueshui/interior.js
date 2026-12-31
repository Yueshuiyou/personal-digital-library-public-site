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
css.textContent="body.indoors.suite.washitsu #interior{display:block!important;max-width:none!important;max-height:none!important;object-fit:fill;right:auto;bottom:auto;pointer-events:none;position:fixed;z-index:0;filter:none!important;background:transparent;transition:filter 1.35s}\nbody.indoors.suite.washitsu.showing[data-room=movie] #interior{filter:brightness(.55) saturate(.86)!important}\nbody.indoors.suite.washitsu #room-air{mix-blend-mode:normal;pointer-events:none;z-index:0}\nbody.indoors.suite.washitsu #hearth{background:radial-gradient(ellipse 74% 81% at 50% 46%,transparent 41%,#15082324 78%,#1007268a)!important;pointer-events:none}\nbody.indoors.suite.washitsu .reading .mount:not(.open),\nbody.indoors.suite.washitsu .reading .mount:not(.open) .leather{background:transparent!important;box-shadow:none!important;opacity:1!important;outline-offset:3px;cursor:pointer;border:0!important;overflow:visible!important}\nbody.indoors.suite.washitsu .reading .leather>*,body.indoors.suite.washitsu .reading .leather:before,body.indoors.suite.washitsu .reading .leather:after,body.indoors.suite.washitsu .reading .mount:not(.open) .spread,body.indoors.suite.washitsu .reading .mount.open .leather{display:none!important}\nbody.indoors.suite.washitsu .reading .mount:not(.open):has(.leather:is(:hover,:focus-visible)){background:radial-gradient(ellipse,#fff9bd44 4%,transparent 76%)!important}\nbody.indoors.suite.washitsu .reading .mount:not(.open) .leather:focus-visible{outline:3px solid #fff7be!important}\nbody.indoors.suite.washitsu .reading .mount.open{z-index:12}\nbody.suite.indoors.washitsu .casement .drape{display:none!important}\nbody.suite.indoors.washitsu .casement .sash{box-shadow:none!important;border:1px solid #71443199!important;background:linear-gradient(111deg,#d6ecff0d,transparent 70%)!important}\nbody.suite.indoors.washitsu .casement .sash i,body.suite.indoors.washitsu .casement .sash:before,body.suite.indoors.washitsu .casement .sash:after{opacity:.33}\nbody.suite.indoors.washitsu .casement{overflow:hidden;box-shadow:none!important;border:none!important}\nbody.suite.indoors.washitsu .casement .sash{transition:transform .9s ease!important;transform:none!important}\nbody.suite.indoors.washitsu.breeze .casement .sash{transform:translateX(-96%)!important}\nbody.suite.indoors.washitsu.breeze .casement .sash+.sash{transform:translateX(96%)!important}\nbody.suite.indoors.washitsu .cup-air{pointer-events:none}\nbody.suite.indoors.washitsu .cup-air i{opacity:.62}\nbody.suite.indoors.washitsu .anime .workstation:not(.zoomed) .monitor{border-radius:1.3%/2.1%!important}\nbody.suite.indoors.washitsu main .stage.archive .mount .frames{padding:clamp(10px,3vh,32px) 4% 14px!important}\nbody.suite.indoors.washitsu .projection{border-radius:0!important}\n@media(prefers-reduced-motion:reduce){body.suite.indoors.washitsu .casement .sash,body.suite.indoors.washitsu #interior{transition:none!important}}\n\nbody.indoors.suite.washitsu .reading .mount.open{width:min(90vw,490px)!important;height:auto!important;perspective:none;filter:none}\nbody.indoors.suite.washitsu .reading .mount.open:before,body.indoors.suite.washitsu .reading .mount.open:after,body.indoors.suite.washitsu .reading .open .spread:before,body.indoors.suite.washitsu .reading .open .spread:after{display:none!important}\nbody.indoors.suite.washitsu .reading .open .spread{position:relative;display:block;max-height:72svh;min-height:0;height:auto;overflow:auto;padding:clamp(24px,5vw,44px);border-radius:2px;border:0;background:linear-gradient(111deg,#fffdf7,#fff7e5);box-sizing:border-box;box-shadow:1px 3px #ddcaac,-2px 5px #fff9ed,0 12px 50px #200c0970;visibility:visible;opacity:1;transform:none;transition:none}\nbody.indoors.suite.washitsu .reading .open .spread :is(.notes,.calendar){display:block;padding:0;max-height:none;overflow:visible;opacity:1!important;visibility:visible!important;animation:none!important;transform:none!important;transition:none!important}\nbody.indoors.suite.washitsu .reading .open h3{font:600 22px KaiTi,STKaiti,serif;color:#562e23;margin:0 0 16px;line-height:32px;letter-spacing:.24em}\nbody.indoors.suite.washitsu .reading .open .closebook{display:grid;place-items:center;border:1px solid #95563b47;color:#823d29;background:transparent;width:34px;height:34px;border-radius:50%;float:right;font:21px Arial;cursor:pointer}\nbody.indoors.suite.washitsu .reading .open .contents{display:flex;align-items:baseline;gap:14px;line-height:1.65;color:#40281e;text-decoration:none;font:17px/1.65 KaiTi,STKaiti,serif;padding:14px 0;opacity:1!important;visibility:visible;white-space:normal;overflow-wrap:anywhere}\nbody.indoors.suite.washitsu .reading .open .contents:hover{color:#ac3822}\nbody.indoors.suite.washitsu .reading .open .contents em{display:inline;color:#a84029;font:italic 15px Georgia;margin:0}\nbody.indoors.suite.washitsu .reading .open .turns:empty{display:none}\nbody.suite.washitsu.indoors #room-air{z-index:0;right:auto;bottom:auto;pointer-events:none;transition:opacity 1.35s}\nbody.suite.washitsu.showing #room-air{opacity:.42}\nbody.suite.indoors.washitsu #hearth{z-index:1}\nbody.washitsu.indoors{background:#121323}\nbody.suite.indoors.washitsu .reading .mount:not(.open) .leather{border-radius:0!important}\nbody.suite.indoors.washitsu.breeze .reading .mount:not(.open) .leather:after{content:\"\";display:block!important;position:absolute;bottom:4%;right:10%;width:14%;height:31%;background:linear-gradient(18deg,#c3a18a,#fffcdd 53%,#fffde8);clip-path:polygon(0 92%,94% 0,46% 32%);transform-origin:100% 100%;animation:pageBreeze 3.7s ease-in-out infinite;box-shadow:-1px 1px 3px #27120f8a}\n@keyframes pageBreeze{0%,43%,100%{transform:scale(.08);opacity:0}18%,68%{transform:scale(.76) rotate(4deg);opacity:.8}80%{transform:scale(.46);opacity:.37}}\nbody.suite.indoors.washitsu main .stage.archive .mount .frames{padding:6% 4% 3%!important;gap:10% 3%!important;overflow:auto!important}\nbody.suite.indoors.washitsu main .stage.archive .frames a.painting{border-radius:0!important;background:#fffbed!important;border:0!important;box-shadow:0 1px 3px #42210b42,2px 5px 8px #44210835!important;transform:none!important;overflow:visible!important;position:relative;color:#382216!important}\nbody.suite.indoors.washitsu main .stage.archive .frames a.painting:before{content:'';display:block!important;position:absolute;left:31%;top:-6%;width:38%;height:13%;inset:auto 31% 93%;background:#e8cd8abe!important;box-shadow:0 1px #85602e35;transform:rotate(-2deg);z-index:2}\nbody.suite.indoors.washitsu main .stage.archive .frames a.painting:hover{transform:translateY(-3px)!important}\nbody.indoors.suite.washitsu .movie .projection.projector61{display:block!important;background:radial-gradient(ellipse at 50% 22%,#33323a,#0d0f17 81%)!important;overflow:hidden!important;container-type:inline-size;isolation:isolate;pointer-events:auto}\nbody.washitsu .movie .projector61:before,body.washitsu .movie .projector61:after{display:none!important}\n.projector61 .screen-start,.projector61 .lamp-ignition,.projector61 .reel-list,.projector61 .film-leader{position:absolute;inset:0;display:grid;place-items:center;border:0;opacity:0;pointer-events:none;padding:0;background:none}\n.projector61 .screen-start{opacity:1;pointer-events:auto;width:100%;height:100%;cursor:pointer}\n.projector61 .screen-start:disabled{opacity:0;pointer-events:none}\n.projector61 .screen-start:focus-visible{outline:2px solid #fce4b6;outline-offset:-5px}\n.projector61 .lamp-ignition{z-index:3;transform:scale(.01);background:radial-gradient(ellipse,#fffef0,#ffdb90 77%,#dc9856);border-radius:4%}\n.projector61.screen-on:not(.skip-leader) .lamp-ignition{animation:strikeLamp .72s ease-out both}\n@keyframes strikeLamp{0%{opacity:0;transform:scale(.02)}23%{opacity:.91;transform:scale(.71,.016)}68%{opacity:1;transform:scale(1.1)}100%{opacity:0;transform:scale(1.1)}}\n.projector61 .film-leader{color:#342c27;background:linear-gradient(0deg,#0d0a0633 49.6%,#29231a 50%,transparent 50.4%),linear-gradient(90deg,#eed9b3 49.75%,#423a32 50%,#dfcaad 50.25%);box-shadow:inset 0 0 10cqw #3f2a17b0;overflow:hidden}\n.projector61 .film-leader:before,.projector61 .film-leader:after{content:'';grid-area:1/1;width:34cqw;aspect-ratio:1;border:1px solid #fff0cf;border-radius:50%;outline:1px solid #fff3d4;outline-offset:1.6cqw}\n.projector61 .film-leader:after{width:126cqw;background:conic-gradient(#0d101e00 35%,#29262152 100%);position:absolute}\n.projector61 .film-leader i{font:500 25cqw/1 Georgia,serif;position:absolute;opacity:0}\n.projector61.screen-on:not(.skip-leader,.playing) .film-leader{opacity:1}\n.projector61.screen-on:not(.skip-leader,.playing) .film-leader:after{animation:reelSpin .61s linear .45s 3}\n.projector61.screen-on:not(.skip-leader,.playing) .film-leader i{animation:leader .61s linear .45s}\n.projector61.screen-on .film-leader i:nth-child(2){animation-delay:1.06s!important}\n.projector61.screen-on .film-leader i:nth-child(3){animation-delay:1.67s!important}\n@keyframes leader{0%,100%{opacity:1}}\n@keyframes reelSpin{to{transform:rotate(1turn)}}\n.projector61 .end-reel{position:absolute;z-index:8;top:3%;right:2%;width:clamp(28px,5cqw,38px);aspect-ratio:1;background:#2317138c;color:#fff;border-radius:50%;cursor:pointer;font:20px Arial;border:1px solid #ffffff75}\n.projector61 .end-reel[hidden]{display:none!important}\n.projector61 .reel-list{display:flex;align-items:flex-start;gap:4%;flex-wrap:wrap;align-content:flex-start;padding:7%;background:radial-gradient(ellipse at top,#fff4d7,#e1c399);overflow:auto}\n.projector61.playing .reel-list{opacity:1;pointer-events:auto;transition:opacity .53s}\n.projector61 .film-card{width:29%;min-width:67px;margin-bottom:5%;color:#382218;display:grid;gap:6px;font:clamp(11px,2cqw,16px) KaiTi,serif}\n.projector61 .film-card img{width:100%;aspect-ratio:1.55;object-fit:cover}\n.projector61 .horizon-film{position:absolute;inset:0;background:linear-gradient(#293659,#9f6772 38%,#ffbf87 68%,#784b53 69%,#232438);overflow:hidden}\n.projector61 .horizon-film i{position:absolute;left:44%;top:45%;width:12%;aspect-ratio:1;border-radius:50%;box-shadow:0 0 9cqw 1.5cqw #ffcd83;background:#fff2bf}\n.projector61 .horizon-film b,.projector61 .horizon-film em{position:absolute;inset:36% 0 0;clip-path:polygon(0 3%,17% 36%,23% 23%,38% 50%,74% 40%,93% 9%,100% 14%,100% 100%,0 100%);background:linear-gradient(#532e45,#20203b)}\n.projector61 .horizon-film em{inset:48% 0 0;transform:scaleX(-1);background:#111427}\n.projector61.playing .horizon-film i{animation:reelSun 15s ease-in-out infinite alternate}\n@keyframes reelSun{to{transform:translateY(-129%)}}\n\nbody.suite.indoors.washitsu main .orb-room .orb-lens{position:fixed!important;inset:var(--py) auto auto var(--px)!important;width:var(--pw)!important;height:var(--ph)!important;min-width:44px;min-height:44px;border:0;background:transparent;transform:var(--plane);transform-origin:0 0;cursor:pointer;pointer-events:auto;border-radius:50%;z-index:4}\n.orb-room .orb-lens:focus-visible{outline:2px solid #bbfaff;outline-offset:3px}\n.orb-room .light-beam{position:fixed;left:var(--hub-x);top:var(--hub-y);transform-origin:bottom center;transform:translate(-50%,-100%);width:min(74vw,780px);height:var(--beam);background:linear-gradient(0deg,#baffffff,#5ce5ff45 59%,#aefbff7a),conic-gradient(from -69deg at 50% 100%,transparent,#5bf4ff8a 4deg,transparent 7deg,#54cffc87 34deg,#bdfcff47 54deg,transparent 62deg,#48e5ff5c 106deg,transparent 119deg);clip-path:polygon(0 0,100% 0,51.3% 100%,48.7% 100%);z-index:2;pointer-events:none;opacity:0}\nbody.usingPC .orb-room .light-beam{opacity:.78!important;animation:crystalFlare61 .58s ease-out both}\n@keyframes crystalFlare61{0%{opacity:.9;clip-path:polygon(49.7% 0,50.3% 0,51.3% 100%,48.7% 100%);transform:translate(-50%,-100%) scaleY(.02)}48%{opacity:1;clip-path:polygon(49% 0,51% 0,51.3% 100%,48.7% 100%);transform:translate(-50%,-100%)}100%{opacity:.76;clip-path:polygon(0 0,100% 0,51.3% 100%,48.7% 100%)}}\n.orb-room .light-index[hidden]{display:none!important}\nbody.washitsu main .orb-room .light-index{position:fixed;left:var(--hub-x);top:calc(var(--hub-y) - var(--beam));width:min(89vw,880px);height:min(480px,var(--surface));transform:translate(-50%,-100%);transform-origin:50% bottom;box-sizing:border-box;z-index:6;pointer-events:auto;display:flex;flex-direction:column;gap:10px;padding:clamp(12px,2vh,22px) clamp(16px,2vw,32px);color:#f2fdff;background:linear-gradient(108deg,#062843f7,#073151e3 54%,#102944ec);border:1px solid #8beaffd6;border-radius:10px;box-shadow:0 0 28px #46cefe38,inset 0 0 40px #5ad4ff30;animation:projectIn .56s cubic-bezier(.25,.76,.26,1) .24s both;font:15px system-ui,sans-serif;overflow:auto;overscroll-behavior:contain}\n@keyframes projectIn{0%{clip-path:inset(99% 48% 0);opacity:0}40%{clip-path:inset(97% 0 0);opacity:1}100%{clip-path:inset(0)}}\n.orb-room .light-index .windowhead,.orb-room .light-index .filebar,.orb-room .light-index .folderform{background:none;min-height:0;border:none;position:static;display:flex;align-items:center;gap:12px;flex:none;flex-wrap:wrap;padding:0;color:#ccf7ff}\n.orb-room .light-index .windowhead{justify-content:space-between}\n.orb-room .light-index .windowhead strong{font:600 18px KaiTi,serif;color:#effcff;letter-spacing:2px}\n.orb-room .light-index button,.orb-room .light-index a,.orb-room .light-index input{color:#e0faff;font:inherit;cursor:pointer;border:none;background:none;text-decoration:none}\n.orb-room .light-index button:hover,.orb-room .light-index a:hover{color:white;text-shadow:0 0 9px #77faff}\n.orb-room .light-index input{border:1px solid #59e1ff5c;background:#021a2e91;border-radius:5px;padding:7px 10px;flex:1;min-width:88px;cursor:text;box-sizing:border-box}\n.orb-room .light-index input::placeholder{color:#bae9f3bb}\n.orb-room .light-index .minimize{background:#91e9ff19;border-radius:50%;width:30px;height:30px;font:20px/1 Arial}\n.orb-room .light-index .icons{flex:1;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(136px,42%),1fr));align-content:start;place-items:start;gap:13px;overflow:auto;min-height:96px;max-height:none;padding:0;background:none}\n.orb-room .light-index .pcrow,.orb-room .light-index .pcfile{display:block;max-width:none;width:100%;padding:0;text-align:left;color:white}\n.orb-room .light-index .pcfile img{width:100%;height:auto;aspect-ratio:1.68;object-fit:cover;border-radius:3px}\n.orb-room .light-index .pcfile span{display:block;font-size:14px;overflow-wrap:anywhere;white-space:normal}\n.orb-room .light-index .pcfile:before,.orb-room .light-index .pcfile:after{display:none!important}\n.orb-room .light-index .pcstatus{display:none}\n.orb-room .light-index .pcfolder{padding:12px;border:1px solid #6ee4f8b8;border-radius:4px;text-align:left}\n@media(max-height:610px){body.washitsu main .orb-room .light-index{height:61svh;top:65svh;padding:7px 12px;gap:4px}.orb-room .light-index .windowhead strong{font-size:14px}.orb-room .light-index .icons{grid-template-columns:repeat(auto-fill,minmax(105px,1fr))}}\n@media(prefers-reduced-motion:reduce){body.washitsu .orb-room *,body.washitsu .projector61 *,body.washitsu .reading .mount .leather:after{animation:none!important;transition:none!important}body.usingPC .orb-room .light-beam{opacity:.65}}\n\n.orb-room .orb-lens:after{content:'';position:absolute;inset:2%;border-radius:50%;background:radial-gradient(circle at 41% 32%,#eeffff66,transparent 40%);box-shadow:0 0 2.6vmin #20dfff55,inset 0 0 1.5vmin #b8ffff88;animation:spark61 3.8s ease-in-out infinite alternate;pointer-events:none}\n.orb-room .orb-lens:hover:after,body.usingPC .orb-room .orb-lens:after{box-shadow:0 0 4vmin #76eaff99,inset 0 0 2vmin #a8ffffcc}\n@keyframes spark61{from{opacity:.18;transform:rotate(-24deg)}to{opacity:.85;transform:rotate(39deg)}}\n.projector61 .horizon-film{background:#091527 url(\"./dusk58.webp\") center center/cover;box-shadow:inset 0 0 6cqw #0007}\n.projector61 .horizon-film>*{display:none}\n.projector61 .horizon-film:before{content:'';position:absolute;inset:0;background:linear-gradient(110deg,#fff3bf0a,#fff5ca4f,#fff3bf0a);animation:sparkLight61 3s ease-in-out alternate infinite}\n@keyframes sparkLight61{from{opacity:.12}to{opacity:.54}}\n@media(prefers-reduced-motion:reduce){.orb-room .orb-lens:after,.projector61 .horizon-film:before{animation:none}}\n\nbody.suite.indoors.washitsu main .stage.archive .mount .frames a.painting{flex:0 0 min(46%,168px)!important;min-width:0!important;max-width:46%!important}\n@media(max-width:700px){\n body.suite.indoors.washitsu main .stage.archive .mount .frames{padding:4% 4% 2%!important;gap:8px 5%!important}\n body.suite.indoors.washitsu main .stage.archive .mount .frames a.painting{padding:6px 5px 2px!important;max-height:100%!important}\n}\n"
document.head.append(css)
const markers={"anime":[{"panel":[[0.431018,0.556678],[0.568982,0.556678],[0.567315,0.791955],[0.432685,0.791955]],"hub":[0.5,0.560047]},{"panel":[[0.393352,0.585022],[0.606648,0.585022],[0.605683,0.688628],[0.394317,0.688628]],"hub":[0.5,0.586484]}],"movie":[{"panel":[[0.240262,0.177797],[0.759738,0.177797],[0.756573,0.661797],[0.243427,0.661797]]},{"panel":[[0.177032,0.435548],[0.822968,0.435548],[0.831833,0.606143],[0.168167,0.606143]]}],"archive":[{"panel":[[0.235637,0.220049],[0.764363,0.220049],[0.764363,0.723962],[0.235637,0.723962]]},{"panel":[[0.221139,0.450136],[0.778861,0.450136],[0.785954,0.600082],[0.214046,0.600082]]}],"manga":[{"panel":[[0.23161,0.197846],[0.76839,0.197846],[0.761259,0.795458],[0.238741,0.795458]]},{"panel":[[0.208107,0.455261],[0.791893,0.455261],[0.79809,0.641589],[0.20191,0.641589]]}],"reading":[{"panel":[[0.35502,0.613049],[0.628423,0.613049],[0.657261,0.727352],[0.322465,0.727352]],"sash":[[0.387757,-0.093975],[0.612243,-0.093975],[0.603246,0.42803],[0.396754,0.42803]],"cup":[0.673906,0.629878]},{"panel":[[0.298893,0.543868],[0.678141,0.543868],[0.71815,0.587978],[0.253727,0.587978]],"sash":[[0.344333,0.271088],[0.655667,0.271088],[0.64321,0.472475],[0.35679,0.472475]],"cup":[0.741232,0.550362]}]}
const source=tall=>((tall?'./loft-':'./evening-')+key+'.webp?v=room61')
const roomNode={reading:'.reading .mount',anime:'.orb-lens',archive:'.frames',movie:'.projection',manga:'.grid'}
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
 const scale=min(1.1,sqrt(323000/(w*h)))
 air.width=Math.round(w*scale);air.height=Math.round(h*scale)
 Object.assign(air.style,{width:w+'px',height:h+'px',left:x+'px',top:y+'px'})
 landscape();outside(2);position()
}
// Draw the distant landscape once per view. The surface and foreground move separately.
const {sin,cos,PI,min,max,abs,sqrt}=Math,TAU=PI*2
let state=719
const random=()=>((state=state*16807%2147483647)/2147483647)
const dots=Array.from({length:160},()=>[random(),random(),random(),random()])
const plate=document.createElement('canvas'),g=plate.getContext('2d',{alpha:false}),ctx=air.getContext('2d',{alpha:false})
const night=key==='movie',forest=key==='archive',books=key==='manga',pc=key==='anime',study=key==='reading'
const swatches={
 reading:['#030d23','#082154','#184775','#143768','#06193c'],
 anime:['#050e37','#184586','#42aabc','#085393','#050f39'],
 movie:['#090923','#2c2252','#c26862','#50234a','#090e25'],
 manga:['#242754','#677ab8','#ffc6b9','#748ad0','#273456'],
 archive:['#367e8a','#b3e3d7','#fff2ba','#9dcbb1','#14746e']
}
const tone=swatches[key]
function disc(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
}
function patch(c,points,col){
 c.fillStyle=col;c.beginPath()
 for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
 c.closePath();c.fill()
}
function halo(c,x,y,s,col){
 const q=c.createRadialGradient(x,y,0,x,y,s);q.addColorStop(0,col);q.addColorStop(1,col.slice(0,7)+'00')
 c.fillStyle=q;c.fillRect(x-s,y-s,s*2,s*2)
}
let depth,HZ,S,moonX,moonY
function landscape(){
 state=719
 depth=h/w*1000
 S=tall?1.76:1
 HZ=depth*(tall?(study?.329:.491):study?.234:pc?.441:.479)
 moonX=study?(tall?584:548):pc?572:books?108:forest?118:91
 moonY=HZ-S*(study?(tall?126:91):pc?131:books?82:109)
 plate.width=air.width;plate.height=air.height
 g.setTransform(plate.width/1000,0,0,plate.height/depth,0,0)
 const top=g.createLinearGradient(0,HZ-S*(study&&!tall?174:366),0,HZ)
 top.addColorStop(0,tone[0]);top.addColorStop(.59,tone[1]);top.addColorStop(1,tone[2])
 g.fillStyle=top;g.fillRect(0,0,1000,depth)
 if(!forest)for(let i=0;i<225;i++){
  const x=random()*1000,y=random()*HZ
  disc(g,x,y,random()*S*.80,'#ffecc39e')
 }
 halo(g,moonX,moonY,73*S,'#fff0bb89')
 disc(g,moonX,moonY,13.1*S,forest?'#fffde1':'#fff4d8')
 if(pc||night)disc(g,moonX+S*6,moonY-S*4,11.76*S,pc?'#214880':'#352857')
 for(let j=0;j<4;j++){
  const base=HZ+5-S*(3-j)*(study?9:14)
  g.beginPath();g.moveTo(0,HZ+3)
  for(let n=0;n<=1000;n+=3){
   const k=n/S
   const yy=base-S*(6+(4-j)*3.5)*(1+.48*sin(k*.037+j*9)+.46*cos(k*.067+j*1.11)+.148*sin(k*.149)+.149*random())
   g.lineTo(n,yy)
  }
  g.lineTo(1000,HZ+4)
  g.fillStyle=(study?['#1c4269','#19355a','#10294d','#0b1f40']:forest?['#adcb98','#7fbe94','#508f7e','#287769']:books?['#a5acd9','#56689f','#36437a','#263561']:pc?['#3297bb','#126290','#153675','#101b50']:['#976995','#664d82','#33366a','#172451'])[j];g.fill()
 }
 for(let i=0;i<193;i++){
  const u=1000*random(),z=S*(3+random()*13),y=HZ+1
  if(night){
   const hh=z*(.4+1.72*random()),ww=S*(4+random()*9)
   g.fillStyle='#18172a';g.fillRect(u,y-hh,ww,hh)
   for(let k=0;k<hh-3;k+=5){g.fillStyle=random()>.48?'#ffd293':'#96484b';g.fillRect(u+2,y-k-4,2,1.7)}
  }else{
   for(let k=0;k<3;k++){
    const b=y-z*.31*k,f=z*(.39-.081*k)
    patch(g,[u-f,b,u,b-z*.83,u+f,b],forest?'#235e57':books?'#132854':'#12214a')
    if(books)patch(g,[u-f,b,u,b-z*.83,u+f*.54,b-z*.26,u-.12*f,b-z*.35],'#c8e7f4')
   }
  }
 }
 if(books){
  for(const u of [94]){
   for(const d of [-24,24])g.fillRect(u+d,HZ-48,4,48)
   for(let k=0;k<3;k++){
    const v=HZ-12-k*19,J=42-k*6
    g.fillStyle='#3c2141';g.fillRect(u-J*.6,v-16,J*1.2,16)
    patch(g,[u-J,v-12,u-J-6,v-18,u,v-33,u+J+6,v-18,u+J,v-12],'#28345a')
    patch(g,[u-J-6,v-18,u,v-33,u+J+6,v-18,u,v-28],'#d0e3fa')
    g.fillStyle='#ffd499';for(let j=-2;j<=2;j++)g.fillRect(u+j*6,v-11,4,7)
   }
  }
 }
 const lake=g.createLinearGradient(0,HZ,0,HZ+S*190)
 lake.addColorStop(0,tone[3]);lake.addColorStop(.28,tone[4]);lake.addColorStop(1,forest?'#194241':night?'#090f22':'#091745')
 g.fillStyle=lake;g.fillRect(0,HZ,1000,depth-HZ)
 halo(g,moonX,HZ+27*S,103*S,'#ffdda752')
 if(forest)for(const [u,v,l]of dots.slice(0,49)){
  const X=u*1050-27,stem=3+l*10
  if(X>205&&X<795&&!tall)continue
  g.save();g.translate(X,HZ+219*S);g.rotate(.21*(v-.5))
  g.fillStyle=l>.48?'#285b44b0':'#577f48aa';g.fillRect(0,-1020,stem,1050)
  for(let j=0;j<10;j++){
   g.fillStyle='#b4c372';g.fillRect(0,-j*83,stem,1)
   for(let a=-1;a<2;a+=2)patch(g,[stem/2,-j*83,stem/2+22*a,-j*83-14,stem/2+53*a,-j*83-39],l>.45?'#227353':'#609247')
  }
  g.restore()
 }
}
function skiff(t){
 const s=S*(study?.48:.41),x=(t*16+310)%1100-50
 const y=HZ+S*(study?31:58)+1.9*sin(t*2.1)
 const c=ctx
 c.save();c.translate(x,y);c.scale(s,s)
 for(let j=0;j<6;j++){
  c.fillStyle='#ffedc384';c.fillRect(-46-j*5+6*sin(t*3+j),6+j*1.5,55+23*cos(j*7+t),1.16)
 }
 c.rotate(.038*sin(1.84*t))
 patch(c,[-42,-6,30,-4,45,-9,31,3,-31,3],'#24152e')
 c.fillStyle='#21182a';c.fillRect(13,-19,1.8,16);c.fillRect(13,-19,10,1.6)
 halo(c,18,-12,13,'#ffab4cd9');disc(c,18,-12,2.4,'#fff3aa')
 c.restore()
}
function bloom(t,x,y,offset){
 const q=(t+offset)%4.9
 if(q>3.15)return
 if(q<.92){disc(ctx,x,y+(1-q/.92)*110*S,1.7*S,'#fff8cd');return}
 const a=(q-.92)/2.23,D=S*51*(1-Math.exp(-3.2*a))
 ctx.save();ctx.globalAlpha=1-a*a
 for(let j=0;j<38;j++){
  const r=D*(.66+dots[j][2]*.46),xx=x+r*cos(j*2.4),yy=y+r*sin(j*2.4)+a*a*39*S
  disc(ctx,xx,yy,S*(1.72-.67*a),j%3?'#ffcc83':offset>2?'#fe8cc6':'#83f1ff')
 }
 ctx.restore()
}
function outside(t){
 const c=ctx
 c.setTransform(air.width/1000,0,0,air.height/depth,0,0)
 c.drawImage(plate,0,0,1000,depth)
 for(let j=0;j<125;j++){
  const [u,v,f,q]=dots[j],p=v*v
  c.fillStyle=forest?'#deffcd64':'#addfff33'
  const y=HZ+S*(p*139+2*sin(t*1.95+u*66))
  c.fillRect((u*1030+f*31+t*(2+12*p))%1030-21,y,S*(3+f*18),.71*S)
  if(j<36){
   c.fillStyle='#fff3b979'
   c.fillRect(moonX+S*((f-.5)*(45+p*64)+8*sin(q*42+t*1.41)),y,S*(5+q*19),.91*S)
  }
 }
 if(study||night||pc){
  for(let j=0;j<(study?104:54);j++){
   const [u,f,v,q]=dots[j],k=f*f*f,s=(.197+.743*k)*S
   const x=(u*1064+t*(1+k*6)+7*sin(t*.82+q*15))%1064-32,y=HZ+S*(6+116*k+1.4*sin(t*1.84+q*20))
   halo(c,x,y,19*s,pc?'#5ee9ffba':'#ffad47c0')
   c.fillStyle='#312031';c.fillRect(x-3.3*s,y-10*s,6.6*s,11*s)
   c.fillStyle=pc?'#a1fffb':'#fff2b9'
   c.fillRect(x-2.65*s,y-9*s,5.3*s,9*s)
   for(let l=0;l<6;l++){
    c.fillStyle=pc?'#a4ffff75':l%2?'#ffe3af85':'#ffc3759d'
    c.fillRect(x+s*((1+l*.48)*sin(4.2*t+l*2+v*32)-2.9),y+s*(2+l*2.06),s*(5+3*f),s*1.34)
   }
  }
 }
 if(study||books)skiff(t)
 if(night){bloom(t,tall?307:89,HZ-S*59,.53);bloom(t,tall?689:902,HZ-S*48,2.89)}
 if(pc||forest||books){
  for(let i=0;i<(books?84:47);i++){
   const [u,f,v,k]=dots[i],X=(u*1040+t*(forest?36:9)*(.35+k))%1040-12
   const y=(f*depth+t*(books?39:forest?20:7)*(.51+k))%depth
   if(books)disc(c,X+9*cos(v*4+t),y,S*(.64+k*1.48),'#edffffed')
   else if(pc){
    halo(c,X,y,5*S,'#74dffff0');disc(c,X,y,1.12*S,'#cbffff')
   }else{
    c.save();c.translate(X+11*sin(t+v*61),y);c.rotate(t*1.78+u*24)
    c.beginPath();c.ellipse(0,0,S*(2+4*v),S*(.5+abs(sin(t+u*31))*2),0,0,TAU)
    c.fillStyle=k>.41?'#ffddba':'#dbec88';c.fill();c.restore()
   }
  }
 }
 if(!night)for(let j=0;j<5;j++){
  const u=1028-((t*42+57+j*19)%1060),v=HZ-S*(53+3*j+7*cos(u*.013)),f=sin(6*t-j*.66)
  c.strokeStyle=pc?'#b8ebff':'#2b2449';c.lineWidth=S*1.24;c.beginPath()
  c.moveTo(u-5*S,v+f*S*4);c.lineTo(u,v);c.lineTo(u+5*S,v+f*S*4);c.stroke()
 }
}

let budget=48,slowFrames=0
function animate(ms){
 raf=0
 if(document.hidden||reduced.matches||$('.reading .open'))return
 raf=requestAnimationFrame(animate)
 const idle=body.classList.contains('usingPC')||body.classList.contains('showing')
 if(ms-last<(idle?115:budget))return
 last=ms
 const begin=performance.now()
 outside(ms*.001)
 if(performance.now()-begin>13){if(++slowFrames>3)budget=91}else slowFrames=max(0,slowFrames-1)
}
function wake(){if(!raf&&!reduced.matches&&!document.hidden)raf=requestAnimationFrame(animate)}
function visibility(){cancelAnimationFrame(raf);raf=0;wake()}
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





