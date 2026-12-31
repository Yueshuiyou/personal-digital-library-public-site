(()=>{
 if(!('serviceWorker' in navigator)||location.protocol==='file:')return
 const display=t=>{const e=document.querySelector('#saved');if(e)e.textContent=t}
 const sw=navigator.serviceWorker
 sw.addEventListener('message',e=>{
  if(e.data?.type==='library-cached')display(e.data.count<0?'离线内容尚未存全':'已可离线阅读 · '+e.data.count+' 篇')
 })
 // Let the current page paint before working on other rooms or the photo archive.
 function warm(){setTimeout(()=>sw.controller?.postMessage('check'),1250)}
 sw.addEventListener('controllerchange',warm)
 sw.register('./sw.js',{updateViaCache:'none'}).then(()=>{
  if(sw.controller)warm()
 }).catch(()=>display('这个浏览器暂未启用离线阅读'))
 addEventListener('online',warm)
})()