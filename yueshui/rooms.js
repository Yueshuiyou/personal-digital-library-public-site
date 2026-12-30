(()=>{
const sections={anime:'动画演出',movie:'电影',manga:'漫画',archive:'作画',reading:'个人随笔',cellar:'资料'}
const section=r=>r.type==='archive'&&r.tags?.includes('地下室')?'cellar':['diary','article'].includes(r.type)?'reading':r.type
const date=d=>{const t=new Date(d);return Number.isNaN(+t)?'':new Date(+t-t.getTimezoneOffset()*60000).toISOString().slice(0,10)}
const day=r=>r.tags?.find(t=>/^日记日期=\d{4}-\d\d-\d\d$/.test(t))?.slice(5)||date(r.createdAt||r.updatedAt)
const el=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;if(text)e.textContent=text;return e}
function entry(r,cls){
 const a=el('a',cls);a.href='./shelf.html?s='+section(r)+'&id='+encodeURIComponent(r.id);a.title=r.title
 if(r.image&&(r.image.startsWith('data:image/')||r.image.startsWith('/images/'))&&!['result','contents'].includes(cls)){const img=el('img','');img.src=r.image.startsWith('/images/')?'.'+r.image:r.image;img.alt='';a.append(img)}
 a.append(el('span','',r.title));return a
}
function furnish(room,writing=false){
 const chair=el('div','oak-chair')
 chair.setAttribute('aria-hidden','true')
 chair.innerHTML='<b></b><b></b><b></b><b></b><div class="seat"></div><div class="backrest"></div>'
 room.append(chair)
 if(!writing)return
 const cup=el('div','mug')
 cup.innerHTML='<div></div><i></i><i></i>'
 const gloves=el('div','mitts')
 gloves.innerHTML='<i></i><i></i>'
 room.querySelector('.table').append(cup,gloves)
 const pane=el('button','casement')
 pane.type='button'
 pane.innerHTML='<span class="sash"><i></i></span><span class="sash"><i></i></span><span class="drape"></span><span class="drape"></span>'
 function adjust(open){
 document.body.classList.toggle('breeze',open)
 pane.setAttribute('aria-label',open?'关窗':'开窗')
 pane.title=open?'关窗':'开窗'
 pane.setAttribute('aria-expanded',String(open))
 }
 adjust(false)
 pane.onclick=()=>adjust(!document.body.classList.contains('breeze'))
 document.body.append(pane)
}

function startMonitor(room, power, open) {
 const reduced = matchMedia('(prefers-reduced-motion: reduce)')
 const badge = el('i', 'boot-symbol')
 badge.setAttribute('aria-hidden','true')
 power.append(badge)
 power.setAttribute('aria-label','开机，打开电脑文件')
 room.classList.add('sleeping')
 let timer
 function ready() {
  clearTimeout(timer)
  room.classList.remove('sleeping','booting')
  power.setAttribute('aria-label','打开电脑文件')
  open()
 }
 power.onclick = () => {
  if (room.classList.contains('booting')) return
  if (!room.classList.contains('sleeping')) return ready()
  room.classList.add('booting')
  timer = setTimeout(ready, 1580)
 }
 addEventListener('keydown', event => {
  if (event.key === 'Escape' && room.classList.contains('booting')) {
   clearTimeout(timer)
   room.classList.remove('booting')
  }
 })
 if (new URLSearchParams(location.search).has('desktop')) ready()
}
// The rail pulls at the header. Each lower strip follows under inertia with a damped delay.
function fabric(button) {
 const sheet=el('canvas','velvet-3d'),screen=button.parentNode
 const gl=sheet.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true})
 if(!gl)return ()=>{}
 try{
  const prog=gl.createProgram(),cols=154,rows=36
  function stage(type,source){
   const shader=gl.createShader(type)
   gl.shaderSource(shader,source);gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
   gl.attachShader(prog,shader)
  }
  stage(gl.VERTEX_SHADER,`
   precision highp float;
   attribute vec3 pin;
   uniform vec2 lag[37];
   uniform float track,shade;
   varying vec3 local;
   varying vec3 view;
   varying vec3 weave;
   varying float ridge;
   const float tau=6.2831853;
   // The outer carrier stays fixed. Free spans gather in succession as the leading edge travels.
   vec3 drape(float s,float t,float side,vec2 motion){
    float p=motion.x,velocity=motion.y;
    float fan=s*(1.-s);
    float run=s*(1.046-.898*p+.031*t*t*p-.028*sin(3.14159*t)*p)+.98*p*(1.-p)*fan;
    float runway=1.028-run;
    float slack=velocity*t*t;
    float billow=sin(4.78*t+3.14*s-4.22*track+.584*side);
    float slip=sin(5.95*t-2.07*s+1.62*side);
    float weight=t*(.33+.67*t);
    float f=8.2*s+.103*sin(17.9*s+1.07*side)+.21*side+.055*cos(s*31.+t+side);
    f+=.116*t*slip+.153*velocity*t*billow+.055*t*t*sin(24.*s+4.*t);
    float a=tau*f;
    float fold=sin(a)-.143*cos(2.*a+.28)+.078*sin(3.*a-.7);
    float amplitude=.045+.009*sin(27.*s+side+1.35*t)+.006*cos(7.1*s-1.21*t);
    float roll=amplitude*fold*(.82+.18*t+.28*p);
    float fullness=sin(10.*s+side*1.3+1.88*t);
    float depth=roll+.026*fullness+.032*velocity*weight*billow;
    // Velvet weight straightens the edge below the rail without straightening the folds.
    float x=runway+.013*slack*billow+.014*velocity*sin(5.96*t-1.84*s)*s*t;
    x+=.0088*t*(1.-.66*p)*sin(4.6*t+side*1.2+2.*s)+.006*fold*s*(1.-s);
    x+=.019*weight*velocity*velocity*s;
    float hem=.017*fold+.014*fullness+.009*slip+.016*slack;
    float y=1.034-2.118*t+hem*weight+.043*t*velocity*velocity*(.29+.71*s);
    float border=smoothstep(.946,1.,s);
    depth=depth*(1.-.74*border)+border*(.055+.029*side);
    return vec3(side*x,y,depth);
   }
   void main(){
    vec2 motion=lag[int(pin.y*36.+.5)];
    local=pin;
    float s=pin.x,t=pin.y;
    if(shade>.5){
     // Extrude a narrow, soft contact shadow from the moving inner edge.
     vec3 edge=drape(1.,t,pin.z,motion);
     edge.x-=pin.x*pin.z*mix(.13,.072,t);
     gl_Position=vec4(edge.xy,.592,1.);
     ridge=0.;weave=edge;view=vec3(0.,0.,1.);
     return;
    }
    vec3 p=drape(s,t,pin.z,motion);
    vec3 a=drape(s+.0006,t,pin.z,motion)-p;
    vec3 b=drape(s,t+.001,pin.z,motion)-p;
    view=normalize(cross(a,b))*pin.z;
    ridge=(p.z-.026*sin(10.*s+pin.z*1.3+1.88*t))/.058;
    weave=p;
    gl_Position=vec4(p.xy,-p.z,1.);
   }`)
  stage(gl.FRAGMENT_SHADER,`
   precision highp float;
   uniform float shade,track;
   varying vec3 local;
   varying vec3 view;
   varying vec3 weave;
   varying float ridge;
   float hash(vec2 v){
    vec3 h=fract(v.xyx*vec3(.1031,.103,.0973));
    h+=dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
   }
   void main(){
    float s=local.x,t=local.y,x=abs(weave.x);
    if(shade>.5){
     float rim=(1.-s)*(1.-s)*(1.-.44*track);
     gl_FragColor=vec4(.047,.009,.021,.54)*rim;
     return;
    }
    vec3 n=normalize(view);
    float bump=smoothstep(-.98,.96,ridge);
    float soft=clamp(.56+.41*n.z-.19*n.x+.11*n.y,0.,1.);
    float lightCone=exp(-3.*(x-.55)*(x-.55)*1.2996-3.3*(t-.236)*(t-.236));
    float low=exp(-8.*abs(t-.951))*(.47+.42*x);
    float crest=.56+.30*bump+.14*soft;
    float velvet=pow(1.-clamp(n.z,0.,1.),2.)*(.09+.53*bump);
    float edge=smoothstep(.98,.998,s);
    float contact=1.-.42*exp(-40.*x)*(1.-smoothstep(0.,.07,track));
    float caustic=exp(-2.8*track*(1.-s))*track;
    float tone=(.53+.428*lightCone+.236*low)*(.74+.33*soft);
    float shadow=1.-.4*exp(-16.*t)-.31*exp(-22.*(1.-x));
    shadow*=contact*(.46+.59*bump)*(.66+.34*smoothstep(0.,.127,t));
    shadow*=1.-.39*track;
    vec3 c=mix(vec3(.216,.019,.045),vec3(.786,.094,.115),crest);
    c*=tone*shadow;
    c+=vec3(.08,.034,.027)*bump*lightCone+vec3(.31,.099,.061)*velvet*shadow;
    c+=vec3(.064,.008,.022)+vec3(.171,.057,.023)*low*soft;
    c+=vec3(.31,.102,.046)*caustic*(.28+.51*bump)*(.46+.54*t);
    float welt=exp(-550.*abs(t-.927))+.52*exp(-585.*abs(t-.944));
    float lip=.58*edge+.16*smoothstep(.957,.98,s);
    c*=1.-.31*lip-.23*exp(-255.*abs(t-.913));
    c+=vec3(.4,.199,.078)*(welt+.31*exp(-570.*abs(s-.985)))*(.15+.85*bump);
    float grain=hash(floor(gl_FragCoord.xy))-.5;
    float thread=hash(floor(local.xy*vec2(510.,780.)))-.5;
    c+=(grain*.029+thread*.014)*(.54+.45*bump);
    gl_FragColor=vec4(c,1.);
   }`)
  gl.linkProgram(prog)
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
  gl.useProgram(prog)
  const points=[],tri=[]
  for(const side of [-1,1])for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
   const a=points.length/3,b=a+cols+1
   points.push(x/cols,y/rows,side)
   if(x<cols&&y<rows)tri.push(a,b,a+1,a+1,b,b+1)
  }
  const half=tri.length/2
  for(const side of [-1,1])for(let y=0;y<=rows;y++){
   const a=points.length/3
   points.push(0,y/rows,side,1,y/rows,side)
   if(y<rows)tri.push(a,a+1,a+2,a+1,a+2,a+3)
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(tri),gl.STATIC_DRAW)
  const pin=gl.getAttribLocation(prog,'pin')
  gl.enableVertexAttribArray(pin);gl.vertexAttribPointer(pin,3,gl.FLOAT,false,0,0)
  const U=name=>gl.getUniformLocation(prog,name)
  const track=U('track'),shade=U('shade'),lag=U('lag[0]')
  const strips=new Float32Array(2*(rows+1))
  const files=screen.querySelector('.files'),beam=screen.querySelector('.projector-light')
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const clamp=x=>Math.max(0,Math.min(1,x))
  const smooth=x=>clamp(x)**2*(3-2*clamp(x))
  let raf=0,rail=0,previous=0,goal=0,drive=0,elapsed=0
  function draw(){
   if(gl.isContextLost())return
   const w=Math.max(96,Math.min(1920,Math.round(Math.min(innerWidth*.88,innerHeight*1.13)*Math.max(1.27,Math.min(2,devicePixelRatio))))),h=Math.round(w*.54)
   if(sheet.width!==w||sheet.height!==h){sheet.width=w;sheet.height=h}
   gl.viewport(0,0,w,h)
   gl.enable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   gl.uniform1f(track,rail)
   for(let pass=1;pass>=0;pass--){
    gl.uniform1f(shade,pass)
    for(let i=0;i<2;i++){
     gl.uniform2fv(lag,panels[i])
     const count=pass?6*rows:half,offset=pass?2*half:0
     gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,2*(offset+i*count))
    }
   }
   // Screen bounce follows the width of the opening even when the motion reverses.
   const open=clamp((panels[0][54]+panels[1][54])*.5)
   const light=smooth((open-.236)/.757)
   files.style.setProperty('opacity',light,'important')
   beam.style.opacity=.24*Math.sin(Math.PI*light)**2
  }
  const panels=[strips,strips.slice()]
  function integrate(dt){
   elapsed+=dt
   const fraction=clamp(elapsed/drive)
   const eased=fraction**3*(10-15*fraction+6*fraction**2)
   rail=previous+(goal-previous)*eased
   panels.forEach((panel,side)=>{
    panel[0]=rail;panel[1]=0
    for(let i=1;i<=rows;i++){
     const fall=i/rows
     const omega=(1+.038*side)/( .012+.108*fall**1.32 )
     const drag=.956-.364*fall
     const delay=.096*fall+.036*fall*side
     const x=clamp((elapsed-delay)/drive)
     const target=previous+(goal-previous)*(x**3*(10-15*x+6*x*x))
     const j=2*i
     const accel=(target-panel[j])*omega*omega-2*drag*omega*panel[j+1]
     panel[j+1]+=accel*dt
     panel[j]+=dt*panel[j+1]
    }
   })
  }
  function stop(){
   rail=goal
   for(const panel of panels)for(let i=0;i<=rows;i++){panel[2*i]=goal;panel[2*i+1]=0}
   draw()
  }
  files.style.setProperty('transition','none','important')
  beam.style.setProperty('animation','none','important')
  screen.querySelector('.end-show').style.right='8.5%'
  files.style.paddingInline='9%'
  button.append(sheet)
  addEventListener('resize',draw)
  sheet.addEventListener('webglcontextlost',()=>{
   cancelAnimationFrame(raf);removeEventListener('resize',draw)
   files.style.removeProperty('transition');files.style.removeProperty('opacity')
   beam.style.removeProperty('animation');beam.style.removeProperty('opacity')
   sheet.remove()
  })
  return (on,instant)=>{
   cancelAnimationFrame(raf)
   previous=rail;goal=on?1:0;elapsed=0
   if(instant||reduced.matches||gl.isContextLost()){stop();return}
   drive=(on?2.29:1.69)*Math.max(.39,Math.abs(goal-previous)**.6)
   let last=performance.now()
   function tick(t){
    let dt=Math.max(0,(t-last)*.001)
    last=Math.max(t,last)
    if(dt+elapsed>=drive+.92){stop();return}
    while(dt>.000001){
     const sub=Math.min(dt,1/150)
     integrate(sub);dt-=sub
    }
    draw()
    raf=requestAnimationFrame(tick)
   }
   raf=requestAnimationFrame(tick)
  }
 }catch(error){console.warn('使用简化帷幕',error.message);sheet.remove();return ()=>{}}
}

function cinema(mount, fill) {
 const screen = el('div','projection')
 const curtain = el('button','curtain')
 curtain.type = 'button'
 curtain.setAttribute('aria-label','拉开帷幕，开始放映')
 const files = el('div','files')
 fill(files,'film')
 if (!files.childElementCount) {
  const end = el('div','silent-frame')
  end.setAttribute('role','img')
  end.setAttribute('aria-label','空放映幕')
  files.append(end)
 }
 for (const side of ['left','right']) {
  const panel = el('span','velvet '+side)
  for (let j=0;j<9;j++) {
   const fold=el('i','pleat')
   fold.style.setProperty('--shift', Math.cos(j*2.7)*1.7+'%')
   panel.append(fold)
  }
  curtain.append(panel)
 }
 const beam = el('div','projector-light')
 const close = el('button','end-show','×')
 close.setAttribute('aria-label','合上帷幕')
 screen.append(files,beam,curtain,close)
 mount.append(screen)
 const pull=fabric(curtain)
 let timer
 function toggle(on, instant=false) {
  clearTimeout(timer)
  const immediate = instant, reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
  pull(on,immediate)
  screen.classList.toggle('instant',immediate)
  screen.classList.toggle('screen-on',on)
  document.body.classList.toggle('showing',on)
  files.inert = true
  files.setAttribute('aria-hidden','true')
  close.hidden = !on
  close.style.visibility=on&&!instant&&!reduced?'hidden':'visible'
  curtain.disabled = on
  if (on) {
   timer=setTimeout(()=>{
    close.style.visibility='visible'
   files.inert=false;files.removeAttribute('aria-hidden')
    if(!instant) (files.querySelector('a')||close).focus({preventScroll:true})
   },immediate?0:reduced?0:3120)
  } else if(!instant) curtain.focus({preventScroll:true})

 }
 curtain.onclick=()=>toggle(true)
 close.onclick=()=>toggle(false)
 addEventListener('keydown', e=>{
  if(e.key==='Escape' && !close.hidden)toggle(false)
 })
 const landing=new URL(location.href)
 toggle(landing.searchParams.has('show'),true)
 if(landing.searchParams.has('show')){landing.searchParams.delete('show');history.replaceState(null,'',landing)}
}

async function workroom(mount,list,owner){
 const room=el('div','workstation')
 room.innerHTML='<div class="pinboard"><i></i><i></i><i></i></div><div class="table"><div class="legs"></div><div class="top"></div><div class="stationery"><i></i></div><div class="deskbooks"></div><div class="deskstand"></div><div class="monitor"><button class="power" aria-label="打开电脑文件"></button><div class="filewindow" hidden></div></div><div class="mouse"></div><div class="tasklamp"></div></div>'
 mount.append(room);furnish(room)
 const win=room.querySelector('.filewindow'),power=room.querySelector('.power')
 const params=new URLSearchParams(location.search)
 let folders=[],folder=params.get('folder')||'',filter=''
 const home='./shelf.html?s=anime'
 const display=room.querySelector('.monitor')
function reframe(begin){
 if(!display.animate||matchMedia('(prefers-reduced-motion:reduce)').matches||!begin.width)return
 const end=display.getBoundingClientRect()
 if(!end.width||Math.abs(begin.width-end.width)<3)return
 const x=begin.left-end.left,y=begin.top-end.top
 display.animate([{transformOrigin:'0 0',transform:'translate('+x+'px,'+y+'px) scale('+begin.width/end.width+','+begin.height/end.height+')'},{transformOrigin:'0 0',transform:'none'}],{duration:590,easing:'cubic-bezier(.19,.78,.28,1)'})
}
function collapse(){
 const from=display.getBoundingClientRect()
 room.classList.remove('zoomed');document.body.classList.remove('usingPC')
 win.hidden=true;power.hidden=false;reframe(from);history.replaceState(null,'',home)
 power.focus({preventScroll:true})
 }
 function open(){
 const from=display.getBoundingClientRect()
 room.classList.add('zoomed');document.body.classList.add('usingPC')
 win.hidden=false;power.hidden=true;show();reframe(from)
 }
 const clock=el('time','screen-time')
 const update=()=>clock.textContent=new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})
 update();setInterval(update,15000);power.append(el('span','taskstrip'),clock)

 addEventListener('keydown',e=>{if(e.key==='Escape'&&!win.hidden&&!win.querySelector('form'))collapse()})
 function show(){
 const current=folders.find(f=>f.id===folder)
 if(!current)folder=''
 history.replaceState(null,'',home+'&desktop=1&folder='+encodeURIComponent(folder))
 win.replaceChildren()
 const head=el('div','windowhead'),back=el('button','','← 全部文件'),min=el('button','minimize','↙');min.setAttribute('aria-label','返回房间');back.hidden=!folder
 head.append(back,el('strong','',current?.name||''),min);win.append(head)
 min.onclick=collapse;back.disabled=!folder;back.onclick=()=>{folder='';filter='';show()}
 const bar=el('div','filebar'),search=el('input','')
 search.type='search';search.placeholder='搜索文件';search.value=filter
 const contents=el('div','icons'),status=el('div','pcstatus')
 bar.append(search);win.append(bar,contents,status)
 function renderIcons(){
 contents.replaceChildren()
 const matches=s=>s.toLowerCase().includes(filter.trim().toLowerCase())
 if(!folder)for(const item of folders.filter(f=>matches(f.name))){
 const button=el('button','pcfolder',item.name)
 button.onclick=()=>{folder=item.id;filter='';show()};contents.append(button)
 }
 for(const r of list){
 if(!matches(r.title))continue
 if(folder?r.folderId!==folder:(!filter&&owner&&folders.some(f=>f.id===r.folderId)))continue
 const row=el('div','pcrow')
 const a=entry(r,'pcfile');a.querySelector('span').textContent=r.title;row.append(a)
 contents.append(row)
 }
 status.textContent=contents.childElementCount+' 个项目'
 }
 search.oninput=()=>{filter=search.value;renderIcons()};renderIcons()
 }

 startMonitor(room,power,open)
}
window.libraryRoom={section,day,date,render}
function render(key,list,owner,grid){
 grid.className='stage '+key
 document.body.dataset.room=key
 const mount=el('div','mount')
 grid.append(mount)
 function fill(parent,style,records=list){
 records.forEach((r,i)=>{const a=entry(r,style);a.style.setProperty('--hue',String([18,144,213,348,36,182][i%6]));parent.append(a)})
 }
 if(key==='anime'){workroom(mount,list,owner);return}else if(key==='movie'){
 cinema(mount,fill)
 }else if(key==='archive'){
 const frames=el('div','frames');fill(frames,'painting')

 mount.append(frames)
 }else if(key==='cellar'){
 const cabinet=el('div','cabinet')
 for(const [label,match] of [['全部资料',()=>true],['图像',r=>!!r.image],['文字',r=>!r.image]]){
 const drawer=el('details','drawer');drawer.open=label==='全部资料'
 const records=list.filter(match)
 drawer.append(el('summary','',label+' · '+records.length))
 const tray=el('div','tray');fill(tray,'document-file',records);drawer.append(tray);cabinet.append(drawer)
 }
 mount.append(cabinet)
 }else if(key==='reading'){
 const cover=el('button','leather'),spread=el('div','spread')
 cover.setAttribute('aria-label','打开笔记本目录')
 const left=el('div','calendar'),right=el('div','notes')
 const close=el('button','closebook','×'),pages=el('div','turns')
 close.setAttribute('aria-label','返回房间')
 const desk=el('div','workstation writing')
 desk.innerHTML='<div class="table"><div class="legs"></div><div class="top"></div><div class="vessel"><i></i><i></i><i></i></div><div class="tasklamp"></div><div class="inkpen"></div></div>'
 mount.before(desk);furnish(desk,true)
 addEventListener('keydown',e=>{if(e.key==='Escape')close.click()})
 const earlier=el('button','','上一页'),later=el('button','','下一页')
 let offset=0
 function display(){
 left.replaceChildren(close,el('h3','','目录'))
 right.replaceChildren()
 const sorted=[...list].sort((a,b)=>a.createdAt.localeCompare(b.createdAt))
 for(const [i,r] of sorted.slice(offset,offset+12).entries()){
 const link=entry(r,'contents');link.prepend(el('em','',String(offset+i+1).padStart(2,'0')))
 ;(i<6?left:right).append(link)
 }

 earlier.disabled=!offset;later.disabled=offset+12>=sorted.length
 if(sorted.length>12)right.append(pages)
 }
 earlier.onclick=()=>{offset-=12;display()};later.onclick=()=>{offset+=12;display()}
 pages.append(earlier,later);spread.append(left,right)
 cover.onclick=()=>{mount.classList.add('open');history.replaceState(null,'','?s=reading&contents=1');display();setTimeout(()=>close.focus({preventScroll:true}),620)}
 close.onclick=()=>{mount.classList.remove('open');history.replaceState(null,'','?s=reading');cover.focus({preventScroll:true})}
 cover.append(el('span','book-label'));mount.append(spread,cover);if(new URLSearchParams(location.search).has('contents'))cover.click()
 }
}
if(!document.body.classList.contains('home'))return
const toggle=el('button','find','搜索'),dialog=el('dialog','lookup'),input=el('input',''),close=el('button','','关闭'),out=el('div','matches')
input.type='search';input.placeholder='搜索标题、正文、标签或日期';input.setAttribute('aria-label','搜索馆藏')
dialog.append(input,close,out);document.body.append(toggle,dialog)
close.onclick=()=>dialog.close()
let data=[]
function results(){
 const words=input.value.trim().toLowerCase().split(/\s+/)
 out.replaceChildren()
 for(const r of data){
 const label=sections[section(r)];if(!label)continue
 const full=[label,r.title,window.Article?.plain(r.content||'')||'',r.subtitle,day(r),...(r.tags||[])].join(' ').toLowerCase()
 if(!words.every(w=>full.includes(w)))continue
 const a=entry(r,'result');a.append(el('small','',label+'　'+day(r)));out.append(a)
 }
 if(!out.childElementCount)out.textContent='没有匹配的记录'
}
input.oninput=results
toggle.onclick=async()=>{
 dialog.showModal();input.focus();out.textContent='搜索中…'
 try{
 const response=await fetch('../public-records.json',{cache:'no-store'});if(!response.ok)throw Error()
 data=await response.json()
 if(dialog.open)results();else data=[]
 }catch{out.textContent='无法加载记录，请稍后重试'}
}
dialog.onclose=()=>{data=[];out.replaceChildren();input.value=''}
addEventListener('pagehide',()=>dialog.close())
addEventListener('keydown',e=>{if(e.key==='/'&&!dialog.open){e.preventDefault();toggle.click()}})
})()




