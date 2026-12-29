(()=>{
 const el=document.querySelector('#saved')
 const display=t=>{if(el)el.textContent=t}
 if(!('serviceWorker' in navigator))return
 navigator.serviceWorker.addEventListener('message',e=>{
  if(e.data?.type!=='library-cached')return
  display(e.data.count<0?'离线内容尚未存全':'已可离线阅读 · '+e.data.count+' 篇')
 })
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(async()=>{
  const ready=await navigator.serviceWorker.ready
  ready.active?.postMessage('check')
 }).catch(()=>display('这个浏览器暂未启用离线阅读'))
})()