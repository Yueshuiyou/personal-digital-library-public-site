// Only public files inside this reader's scope and its public catalog.
const base=self.registration.scope,url=n=>new URL(n,base).href
const prefix='yueshui:'+base+':',version=prefix+'room-66',index=url('../public-records.json')
const home=url('world66.html'),room=url('room66.html'),shell=["world63.js","world66.html","room66.html","portrait.jpg","dusk58.webp","snow63-0.js","snow63-1.js","view62.jpg","ink65.webp","evening-anime64.webp","loft-anime64.webp","evening-movie64.webp","loft-movie64.webp","evening-manga65.webp","loft-manga65.webp","evening-archive64.webp","loft-archive64.webp","evening-reading64.webp","loft-reading64.webp"].map(url)
const map=new Map(["index.html","tide55.html","blue56.html","lake57.html","world58.html","world59.html","world60.html","world61.html","world62.html","world63.html","world64.html","world65.html"].map(n=>[url(n),home]))
map.set(base,home);map.set(url('shelf.html'),room);map.set(url('room63.html'),room);map.set(url('room64.html'),room);map.set(url('room65.html'),room)
const photos=list=>Array.from(new Set((JSON.stringify(list).match(/\/images\/[a-zA-Z0-9_.-]+\.(?:png|webp|avif|gif|jpe?g)/gi)||[]).map(p=>url('.'+p))))
async function notify(count){
 for(const client of await self.clients.matchAll({type:'window',includeUncontrolled:true}))if(client.url.startsWith(base))client.postMessage({type:'library-cached',count})
}
const downloads=new Map()
async function obtain(cache,key,background=false){
 if(downloads.has(key))return downloads.get(key)
 const p=(async()=>{
  if(await cache.match(key))return
  const r=await fetch(key,{credentials:'omit',cache:'default',priority:background?'low':'auto',signal:AbortSignal.timeout(background?12500:22000)})
  if(!r.ok||r.redirected)throw Error('下载失败')
  if(/\.(webp|png|avif|jpg|jpeg|gif)$/i.test(key)&&!r.headers.get('Content-Type')?.startsWith('image/'))throw Error('图片无法读取')
  await cache.put(key,r)
 })()
 downloads.set(key,p)
 try{await p}finally{downloads.delete(key)}
}
// A failed photo cannot hold back a new release. Keep the previous snapshot until both entry points are ready.
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 await Promise.all([home,room].map(k=>obtain(cache,k)))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 const old=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==version).sort().reverse()
 await self.clients.claim()
 for(const k of old){
  const prior=await caches.open(k)
  for(const req of await prior.keys()){
   const path=req.url
   if((path===index||path.startsWith(url('images/'))||shell.includes(path)&&path!==home&&path!==room)&&!(await cache.match(path))){
    const res=await prior.match(req)
    if(res?.ok)await cache.put(path,res)
   }
  }
  await caches.delete(k)
 }
 // A tab still displaying the old room has already executed its old scripts.
 // Migrate it once, preserving section, folder and projection state. Don't interrupt articles.
 if(old.length)for(const tab of await self.clients.matchAll({type:'window'})){
  const u=new URL(tab.url)
  if(![url('room63.html'),url('room64.html'),url('room65.html'),url('shelf.html')].includes(u.origin+u.pathname)||u.searchParams.has('id')||u.searchParams.has('new')||u.searchParams.has('edit'))continue
  if(!['anime','movie','reading','manga','archive'].includes(u.searchParams.get('s')))continue
  u.searchParams.set('v','room66')
  tab.navigate(room+u.search+u.hash).catch(()=>{})
 }
})()))
let fresh,checked=0,background
function refresh(cache){
 if(fresh)return fresh
 fresh=(async()=>{
  const res=await fetch(index+'?catalog='+Math.floor(Date.now()/10000),{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(8000)})
  if(!res.ok){
   if([403,404,410].includes(res.status))await cache.delete(index)
   throw Error('文章暂不可用')
  }
  const list=await res.clone().json()
  if(!Array.isArray(list))throw Error('目录无效')
  await cache.put(index,res)
  const keep=new Set(photos(list))
  for(const req of await cache.keys())if(req.url.startsWith(url('images/'))&&!keep.has(req.url))await cache.delete(req)
  checked=Date.now()
 })().finally(()=>{fresh=null})
 return fresh
}
async function warm(){
 const cache=await caches.open(version)
 let r=await cache.match(index)
 if(!r||Date.now()-checked>30000){
  try{await refresh(cache);r=await cache.match(index)}catch{r=await cache.match(index)}
 }
 if(!r)return
 const list=await r.json(),wanted=[...shell,...photos(list)]
 const have=new Set((await cache.keys()).map(r=>r.url))
 const missing=wanted.filter(f=>!have.has(f))
 for(let i=0;i<missing.length;i+=2){
  const batch=await Promise.allSettled(missing.slice(i,i+2).map(f=>obtain(cache,f,true)))
  if(batch.every(v=>v.status==='rejected'))break
 }
 const done=new Set((await cache.keys()).map(r=>r.url))
 if(wanted.every(f=>done.has(f)))await notify(list.length)
}
self.addEventListener('message',e=>{
 if(e.data!=='check')return
 if(!background)background=warm().catch(()=>notify(-1)).finally(()=>background=null)
 e.waitUntil(background)
})
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url),key=u.origin+u.pathname
 if(e.request.method!=='GET')return
 if(key===index){
  const task=(async()=>{
   const cache=await caches.open(version),saved=await cache.match(index)
   if(saved&&Date.now()-checked<3000)return {res:saved}
   const update=refresh(cache)
   if(!saved)await update
   return {update,res:(async()=>{
    // Prefer the new catalog. A slow or disconnected network cannot block reading.
    if(saved)await Promise.race([update.catch(()=>{}),new Promise(done=>setTimeout(done,2200))])
    return await cache.match(index)||Response.error()
   })()}
  })()
  e.respondWith(task.then(x=>x.res||Response.error()).catch(()=>Response.error()))
  e.waitUntil(task.then(x=>x.update).catch(()=>{}));return
 }
 const file=map.get(key)||key
 if(!shell.includes(file)&&!file.startsWith(url('images/')))return
 const v=u.searchParams.get('v')
 if(v&&/^room\d+$/.test(v)&&Number(v.slice(4))>66)return
 e.respondWith((async()=>{
  const cache=await caches.open(version)
  const hit=await cache.match(file)
  if(hit)return hit
  try{await obtain(cache,file);const r=await cache.match(file);if(r)return r}catch{}
  return fetch(e.request)
 })())
})
