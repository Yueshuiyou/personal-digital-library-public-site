(()=>{
 const mount=document.querySelector('#entries')
 const filters=document.querySelector('#sections')
 const preview=new URLSearchParams(location.search).has('preview')
 let selected='all',items=[]
 const labels={all:'全部',anime:'动画演出',movie:'电影',manga:'漫画',archive:'作画',reading:'个人随笔'}
 const date=r=>r.completedAt||r.updatedAt||r.createdAt
 const el=(tag,c,t)=>{const node=document.createElement(tag);node.className=c;if(t)node.textContent=t;return node}
 function display(){
  mount.replaceChildren()
  for(const btn of filters.children)btn.setAttribute('aria-pressed',btn.dataset.key===selected?'true':'false')
  for(const record of items){
   const type=libraryRoom.section(record)
   if(!labels[type]||(selected!=='all'&&selected!==type))continue
   const a=el('a','leaf')
   a.href='./shelf.html?s='+type+'&id='+encodeURIComponent(record.id)+(preview?'&preview=1':'')+'&from=journal'
   const text=Article.plain(record.content||'').replace(/https?:\/\/\S+/g,'').replace(/\s+/g,' ').trim()
   const cover=el('div','cover-art')
   if(record.image){
    const image=new Image()
    image.loading='lazy';image.alt=''
    image.src=record.image.startsWith('/images/')?'.'+record.image:record.image
    cover.append(image)
   }else{
    cover.classList.add('paper-cut')
    cover.append(el('p','',text.slice(0,134)))
   }
   const info=el('div','entry-info')
   const d=new Date(date(record)),day=Number.isNaN(+d)?'':d.toLocaleDateString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit'}).replaceAll('/','.')
   info.append(el('span','',labels[type]),el('time','',day))
   a.append(cover,info,el('h3','',record.title))
   mount.append(a)
  }
  if(!mount.childElementCount)mount.append(el('p','no-entries','暂无公开文章'))
 }
 for(const [key,name] of Object.entries(labels)){
  const button=el('button','',name);button.type='button'
  button.dataset.key=key;button.onclick=()=>{selected=key;display();document.querySelector("#journal").scrollIntoView({block:"start",behavior:"instant"})}
  filters.append(button)
 }
 async function read(){
  try{
   const response=await fetch('../public-records.json',{cache:'no-store'})
   if(!response.ok)throw Error()
   const list=await response.json()
   items=list.sort((a,b)=>Date.parse(date(b))-Date.parse(date(a)))
   display()
  }catch{
   mount.textContent='暂时无法读取文章。'
   const again=el('button','','重新载入')
   again.onclick=read;mount.append(again)
  }
 }
 read()
 addEventListener('pageshow',e=>{if(e.persisted)read()})
 addEventListener('online',read)

})()