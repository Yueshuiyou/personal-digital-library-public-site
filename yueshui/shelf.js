const q=new URLSearchParams(location.search),key=q.get('s'),id=q.get('id'),title=new Map(Object.entries({anime:'动画演出',movie:'电影',manga:'漫画',archive:'作画',reading:'个人随笔',cellar:'资料'})).get(key)
const m=document.querySelector('main'),root='./room65.html?s='+key

async function init(){
 if(!title)throw Error('分区不存在')
 document.title=title+' · Yueshui'
 const list=[]
 m.innerHTML='<header><a href="./">← 首页</a></header><div class="grid"></div>'
 const grid=m.querySelector('.grid')
 const early=!id&&['anime','movie','reading'].includes(key)
 if(early)libraryRoom.render(key,list,false,grid)
 async function readList(){
  const response=await fetch('../public-records.json',{cache:'no-store'})
  if(!response.ok)throw Error('目录加载失败')
  return response.json()
 }
 const records=await readList().catch(()=>readList())
 list.push(...records.filter(r=>libraryRoom.section(r)===key))
 if(early){dispatchEvent(new Event('room-list'));return}
 if(id){
 const record=list.find(r=>r.id===id)
 const back=m.querySelector('a');back.href=root+(key==='anime'?'&desktop=1':key==='movie'?'&show=1':key==='reading'?'&contents=1':key==='manga'?'&rack=1':'');if(q.get('from')==='journal')back.href='./#journal';back.textContent='← 返回'
 const a=document.createElement('article');grid.replaceWith(a);if(!record){a.textContent='未找到文章';return}
document.title=record.title+' · Yueshui';document.body.style.background='#eceef0';a.style.cssText='max-width:794px;padding:clamp(24px,7vw,90px);margin:12px auto 48px;white-space:pre-wrap;background:white;color:#222;line-height:1.9;overflow-wrap:anywhere'
const heading=document.createElement('h1');heading.style.cssText='font-size:20px;margin:0 0 24px';heading.textContent=record.title;a.append(heading)
if(record.content?.startsWith('data:application/pdf;base64,')){
 const bytes=Uint8Array.from(atob(record.content.split(',')[1]),x=>x.charCodeAt(0))
 const link=document.createElement('a'),viewer=document.createElement('iframe')
 viewer.src=link.href=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}))
 link.download=record.title+'.pdf';link.textContent='下载';viewer.title=record.title
 viewer.style.cssText='width:100%;height:83svh;border:0';a.style.padding='10px';a.style.maxWidth='1220px';a.append(link,viewer)
}else Article.render(a,record,true);return
 }
 if(key!=='manga')return libraryRoom.render(key,list,false,grid)
 document.body.dataset.room='manga'
  const columns=matchMedia("(max-width:740px)").matches?3:6;let tier
 const width=grid.clientWidth
 const rows=5
 const count=Math.max(rows*columns,Math.ceil(list.length/columns)*columns)
 for(let i=0;i<count;i++){
 if(i%columns===0){tier=document.createElement('div');tier.className='tier';grid.append(tier)}
 const r=list[i]
 if(!r)continue
 const a=document.createElement('a')
 a.href=root+'&id='+encodeURIComponent(r.id);a.className='cover'
 a.innerHTML='<span></span>'
 if(r.image){
 const img=new Image();img.src=r.image.startsWith('/images/')?'.'+r.image:r.image;img.alt='';a.lastChild.before(img)
 }else{
 const art=document.createElement('div');art.className='art'
 art.style.background=['#365084','#9a4936','#45655a','#6c506b'][i%4]
 art.textContent=String(list.length-i).padStart(2,'0');a.lastChild.before(art)
 }
 a.lastChild.textContent=r.title;tier.append(a);a.title=r.title
 }
}
init().catch(()=>{const hint=document.createElement('button');hint.textContent='暂时无法读取文章，点击重试';hint.onclick=()=>location.reload();hint.style.cssText='position:fixed;bottom:8%;left:50%;transform:translateX(-50%);background:#14263c;color:white;padding:10px;z-index:90';m.append(hint)})