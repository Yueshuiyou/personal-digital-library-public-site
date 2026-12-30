// Public reader only. No session or administrator endpoints are cached.
const base=self.registration.scope
const url=f=>new URL(f,base).href
const prefix='yueshui:'+base+':'
const version=prefix+'velvet-54'
const index=url('../public-records.json')
const shell=['index.html','shelf.html','article.js','rooms.js','interior.js','house.js','atlas.css','studio.css','rooms.css','winter.css','lake.css','portrait.jpg','journal.js','shelf.js','vista.js','offline.js',...["evening-anime.webp","evening-movie.webp","evening-manga.webp","evening-archive.webp","evening-reading.webp"]].map(url)
const publicPhotos=items=>[...new Set((JSON.stringify(items).match(/\/images\/[a-zA-Z0-9_.-]+\.(?:png|webp|avif|gif|jpe?g)/gi)||[]).map(p=>url('.'+p)))]
async function download(key){
 const r=await fetch(key,{cache:'no-cache',credentials:'omit',signal:AbortSignal.timeout(24000)})
 if(!r.ok||r.redirected)throw Error('资源无法下载')
 return r
}
async function notify(count){
 for(const c of await self.clients.matchAll({type:'window',includeUncontrolled:true}))if(c.url.startsWith(base))c.postMessage({type:'library-cached',count})
}
async function save(cache,res){
 const list=await res.clone().json()
 if(!Array.isArray(list))throw Error('文章目录无效')
 const photos=publicPhotos(list)
 await cache.put(index,res)
 for(const key of await cache.keys())if(key.url.startsWith(url('images/'))&&!photos.includes(key.url))await cache.delete(key)
 for(let i=0;i<photos.length;i+=4)await Promise.all(photos.slice(i,i+4).map(async key=>{
  if(!(await cache.match(key))){
   const r=await download(key)
   if(!r.headers.get('Content-Type')?.startsWith('image/'))throw Error('图片无法读取')
   await cache.put(key,r)
  }
 }))
 await notify(list.length)
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 await Promise.all(shell.map(async key=>cache.put(key,await download(key))))
 await save(cache,await download(index))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==version)await caches.delete(name)
 await self.clients.claim()
})()))
self.addEventListener('message',e=>{
 if(e.data!=='check')return
 e.waitUntil((async()=>{
  const c=await caches.open(version),r=await c.match(index)
  if(!r)return
  const list=await r.json()
  const exist=new Set((await c.keys()).map(k=>k.url))
  if([...shell,...publicPhotos(list)].every(k=>exist.has(k)))await notify(list.length)
 })())
})
let saving=Promise.resolve()
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return
 const u=new URL(e.request.url)
 const key=u.origin+u.pathname
 if(key===index){
  const p=(async()=>{
   const cache=await caches.open(version)
   try{
    const res=await fetch(index,{cache:'no-cache',credentials:'omit',signal:AbortSignal.timeout(4500)})
    if(res.status>=500)throw Error('临时无法连接')
    if(!res.ok){if([403,404,410].includes(res.status))await cache.delete(index);return {res}}
    const copy=res.clone()
    saving=saving.catch(()=>{}).then(()=>save(cache,copy))
    return {res,job:saving}
   }catch{return {res:await cache.match(index)||Response.error()}}
  })()
  e.respondWith(p.then(x=>x.res))
  e.waitUntil(p.then(x=>x.job).catch(()=>notify(-1)))
  return
 }
 const file=key===base?url('index.html'):key
 if(!shell.includes(file)&&!file.startsWith(url('images/')))return
 e.respondWith((async()=>{
  const cache=await caches.open(version)
  return (await cache.match(file))||fetch(e.request)
 })())
})