// Public reader only. No session or administrator endpoints are cached.
const base=self.registration.scope
const url=f=>new URL(f,base).href
const prefix='yueshui:'+base+':'
const version=prefix+'lake-57'
const index=url('../public-records.json')
const shell=[...["lite-shore.webp","lite-bay.webp","lite-deep.webp","lite-narrow.webp"],'index.html','shelf.html','article.js','rooms.js','interior.js','house.js','atlas.css','studio.css','rooms.css','winter.css','lake.css','portrait.jpg','journal.js','shelf.js','vista.js','offline.js',...["evening-anime.webp","evening-movie.webp","evening-manga.webp","evening-archive.webp","evening-reading.webp"]].map(url)
const publicPhotos=items=>[...new Set((JSON.stringify(items).match(/\/images\/[a-zA-Z0-9_.-]+\.(?:png|webp|avif|gif|jpe?g)/gi)||[]).map(p=>url('.'+p)))]
async function download(key){
 const asset=new URL(key)
 if(shell.includes(key))asset.searchParams.set('build','leap57')
 const r=await fetch(asset.href,{cache:'no-cache',credentials:'omit',signal:AbortSignal.timeout(24000)})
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
 for(let i=0;i<shell.length;i+=4)await Promise.all(shell.slice(i,i+4).map(async key=>cache.put(key,await download(key))))
 await save(cache,await download(index))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const old=(await caches.keys()).filter(n=>n.startsWith(prefix)&&n!==version)
 await self.clients.claim()
 await Promise.all(old.map(n=>caches.delete(n)))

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
 // Old readers used pathname-only caching. The direct link has unique paths on its first visit.
 const alias=new Map([...[["vista56.js","vista.js"],["feed56.js","journal.js"],["lake56.css","lake.css"],["house56.js","house.js"],["lake57.html","index.html"],["blue56.html","index.html"]],['tide55.html','index.html'],['vista.55.js','vista.js'],['feed.55.js','journal.js'],['lake.55.css','lake.css']].map(([a,b])=>[url(a),url(b)]))
 const file=alias.get(key)||(key===base?url('index.html'):key)
 if(!shell.includes(file)&&!file.startsWith(url('images/')))return
 e.respondWith((async()=>{
  const cache=await caches.open(version)
  const saved=await cache.match(file)
  if(!saved)return fetch(e.request)
  // Do not let an earlier offline build shadow a newer versioned resource.
  const v=u.searchParams.get('v')
  if(v && !['leap57','lite56','tide55','dusk53','lake42','42','wire2','velvet54'].includes(v)){
   try{
    const live=await fetch(e.request,{cache:'no-cache',signal:AbortSignal.timeout(3800)})
    if(live.ok)return live
   }catch{}
  }
  return saved
 })())
})
