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
 const a=document.createElement('article');grid.replaceWith(a);if(!record){a.textContent='未找到文章';return}
document.title=record.title+' · Yueshui';document.body.style.background='#eceef0';a.style.cssText='max-width:794px;padding:clamp(24px,7vw,90px);margin:12px auto 48px;white-space:pre-wrap;background:white;color:#222;line-height:1.9;overflow-wrap:anywhere'
const heading=document.createElement('h1');heading.style.cssText='font-size:20px;margin:0 0 24px';heading.textContent=record.title;a.append(heading)
function appendText(text){
 let cursor=0
 for(const m of text.matchAll(/https:\/\/www\.sakugabooru\.com\/post\/show\/\d+/g)){
  const anchor=document.createElement('a');anchor.href=m[0];anchor.textContent=m[0];anchor.style.textDecoration='underline';anchor.target='_blank';anchor.rel='noopener noreferrer'
  a.append(text.slice(cursor,m.index),anchor);cursor=m.index+m[0].length
 }
 a.append(text.slice(cursor))
}
const body=record.content||'';let at=0
for(const match of body.matchAll(/!\[图片\]\((\/images\/[A-Za-z0-9._-]+)\)/g)){
const img=new Image();img.src=record.illustrations?.[match[1]]||'.'+match[1];img.alt='正文图片';img.style.cssText='max-width:100%;height:auto;vertical-align:middle';appendText(body.slice(at,match.index));a.append(img);at=match.index+match[0].length}
appendText(body.slice(at));return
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