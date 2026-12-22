const q=new URLSearchParams(location.search),key=q.get('s'),id=q.get('id'),title=new Map(Object.entries({anime:'动画演出',movie:'电影',manga:'漫画',archive:'作画',reading:'个人随笔',cellar:'资料'})).get(key)
const m=document.querySelector('main'),root='./shelf.html?s='+key

async function init(){
 if(!title)throw Error('分区不存在')
 document.title=title+' · Yueshui'
 const list=(await (await fetch('../public-records.json',{cache:'no-store'})).json()).filter(r=>libraryRoom.section(r)===key)
 m.innerHTML='<header><a href="./">← 首页</a></header><div class="grid"></div>'
 const grid=m.querySelector('.grid')
 if(id){
 const record=list.find(r=>r.id===id)
 const back=m.querySelector('a');back.href=root+(key==='anime'?'&desktop=1':'');back.textContent='← 返回'
 const a=document.createElement('article');a.textContent=record?.content||record?.title||'未找到文章';grid.replaceWith(a);return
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
 const img=new Image();img.src=r.image;img.alt='';a.lastChild.before(img)
 }else{
 const art=document.createElement('div');art.className='art'
 art.style.background=['#365084','#9a4936','#45655a','#6c506b'][i%4]
 art.textContent=String(list.length-i).padStart(2,'0');a.lastChild.before(art)
 }
 a.lastChild.textContent=r.title;tier.append(a);a.title=r.title
 }
}
init().catch(e=>m.textContent=e.message)