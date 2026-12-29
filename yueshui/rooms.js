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
// Two independent cloth meshes. Top carriers slide first, the bottom hem follows.
function fabric(button){
 const sheet=el('canvas','velvet-3d')
 const g=sheet.getContext('webgl',{alpha:true,antialias:true})
 if(!g)return ()=>{}
 try {
  const program=g.createProgram()
  function shader(kind,src){
   const sh=g.createShader(kind);g.shaderSource(sh,src);g.compileShader(sh)
   if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh))
   g.attachShader(program,sh)
  }
  shader(g.VERTEX_SHADER,`
   attribute vec3 param;
   uniform float phase;
   varying vec3 normal;
   varying vec2 uv;
   varying vec3 position;
   vec3 fabricAt(vec3 v){
    float s=v.x,t=v.y;
    float pull=smoothstep(.072+.16*t,.77+.22*t,phase);
    float lag=sin(3.14159*pull);
    float r=s*(1.023-.948*pull);
    float x=1.007-r+lag*t*(.045*sin(7.*t-5.*phase)+.045*pull);
    float phi=50.265*s+.69*sin(12.57*s+1.5*t)+.53*cos(t*3.8+s*5.)+.57*t*sin(9.*t+6.*s-15.*phase)*lag;
    float fold=sin(phi)+.14*sin(phi*2.)+.2*sin(phi*.5+t);
    float y=1.09-2.04*t+.021*t*t*fold+.12*lag*s*t;
    float z=.05*fold*(.9+.1*t)*(1.-.74*pull)+.07*lag*t*sin(4.*t-8.*phase+s*6.)-.026*cos(4.75*s);
    return vec3(v.z*x,y,z);
   }
   void main(){
    uv=param.xy;
    position=fabricAt(param);
    vec3 a=fabricAt(param+vec3(.0008,0.,0.))-position;
    vec3 b=fabricAt(param+vec3(0.,.0008,0.))-position;
    normal=normalize(cross(a,b))*param.z;
    gl_Position=vec4(position.xy,-position.z,1.);
   }`)
  shader(g.FRAGMENT_SHADER,`
   precision highp float;
   varying vec3 normal;
   varying vec2 uv;
   varying vec3 position;
   void main(){
    vec3 n=normalize(normal);
    vec3 light=normalize(vec3(-.28,.65,.75));
    float exposure=clamp(dot(n,light),0.,1.);
    float highlight=pow(max(0.,dot(n,normalize(vec3(-.16,.25,.97)))),9.);
    float spots=exp(-3.3*length(vec2(abs(position.x)-.61,position.y-.74)));
    float cavity=clamp(.78+position.z*4.,.41,1.);
    float grain=fract(sin(dot(floor(gl_FragCoord.xy),vec2(96.735,46.257)))*3648.);
    vec3 base=vec3(.762,.052,.142);
    if(abs(uv.y-.922)<.006||abs(uv.y-.939)<.0025||uv.x>.993) base=vec3(1.,.751,.366);
    vec3 c=base*(.3+.72*exposure+.51*spots)*cavity;
    c*=.72+.28*smoothstep(-1.,.48,position.y); c+=vec3(.24,.093,.069)*highlight+.021*grain+.13*vec3(.95,.46,.25)*spots;
    c+=vec3(.18,.081,.017)*exp(-5.*abs(position.y+.9))*(.6+.6*exposure); c*=1.-.44*smoothstep(.74,1.,position.y);
    gl_FragColor=vec4(c,1.);
   }`)
  g.linkProgram(program)
  if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program))
  g.useProgram(program)
  const vertices=[],indices=[],nx=156,ny=28
  for(const side of [-1,1])for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
   const a=vertices.length/3,b=a+nx+1
   vertices.push(x/nx,y/ny,side)
   if(x<nx&&y<ny)indices.push(a,b,b+1,b+1,a+1,a)
  }
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array(vertices),g.STATIC_DRAW)
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),g.STATIC_DRAW)
  const attribute=g.getAttribLocation(program,'param'),phase=g.getUniformLocation(program,'phase')
  g.enableVertexAttribArray(attribute);g.vertexAttribPointer(attribute,3,g.FLOAT,false,0,0)
  g.enable(g.DEPTH_TEST)
  let frame=0,value=0
  function draw(){
   const w=Math.min(2048,Math.max(64,Math.round(button.clientWidth*Math.min(2,devicePixelRatio))))
   const h=Math.max(32,Math.round(w*.54))
   if(sheet.width!==w||sheet.height!==h){sheet.width=w;sheet.height=h}
   g.viewport(0,0,w,h);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
   g.uniform1f(phase,value);g.drawElements(g.TRIANGLES,indices.length,g.UNSIGNED_SHORT,0)
  }
  button.append(sheet)
  sheet.addEventListener('webglcontextlost',()=>{cancelAnimationFrame(frame);sheet.remove()})
  new ResizeObserver(draw).observe(button)
  return (on,instant)=>{
   cancelAnimationFrame(frame)
   let start;const from=value,goal=on?1:0
   function step(t){
    start??=t; const p=instant?1:Math.min(1,Math.max(0,(t-start)/(matchMedia("(prefers-reduced-motion:reduce)").matches?1100:on?3040:1580)))
    value=from+(goal-from)*p;draw()
    if(p<1)frame=requestAnimationFrame(step)
   }
   if(instant)step(0);else frame=requestAnimationFrame(step)
  }
 } catch(error){console.warn('使用简化帷幕',error.message);sheet.remove();return ()=>{}}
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
  curtain.disabled = on
  if (on) {
   timer=setTimeout(()=>{
    files.inert=false;files.removeAttribute('aria-hidden')
    if(!instant) (files.querySelector('a')||close).focus({preventScroll:true})
   },immediate?0:reduced?1110:3120)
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




