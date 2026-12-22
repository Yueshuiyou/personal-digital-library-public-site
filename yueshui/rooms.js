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

async function workroom(mount,list,owner){
 const room=el('div','workstation')
 room.innerHTML='<div class="pinboard"><i></i><i></i><i></i></div><div class="table"><div class="legs"></div><div class="top"></div><div class="stationery"><i></i></div><div class="deskbooks"></div><div class="deskstand"></div><div class="monitor"><button class="power" aria-label="打开电脑文件"></button><div class="filewindow" hidden></div></div><div class="mouse"></div><div class="tasklamp"></div></div>'
 mount.append(room);furnish(room)
 const win=room.querySelector('.filewindow'),power=room.querySelector('.power')
 const params=new URLSearchParams(location.search)
 let folders=[],folder=params.get('folder')||'',filter=''
 const home='./shelf.html?s=anime'
 function collapse(){
 room.classList.remove('zoomed');document.body.classList.remove('usingPC')
 win.hidden=true;power.hidden=false;history.replaceState(null,'',home)
 power.focus({preventScroll:true})
 }
 function open(){
 room.classList.add('zoomed');document.body.classList.add('usingPC')
 win.hidden=false;power.hidden=true;show()
 }
 const clock=el('time','screen-time')
 const update=()=>clock.textContent=new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})
 update();setInterval(update,15000);power.append(el('span','taskstrip'),clock)
 power.onclick=open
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

 if(params.has('desktop'))open()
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
 const screen=el('div','projection')
 screen.setAttribute('aria-label','电影幕布')
 const files=el('div','files');fill(files,'film')
 
 screen.append(files);mount.append(screen)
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
 const full=[label,r.title,r.content,r.subtitle,day(r),...(r.tags||[])].join(' ').toLowerCase()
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




