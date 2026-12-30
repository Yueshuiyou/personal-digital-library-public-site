(()=>{
const model=document.querySelector('#model')
if(!model)return
const menu=document.querySelectorAll('#winter-home .profile a')
model.querySelectorAll('.portal').forEach((a,i)=>{
 const set=on=>menu[i]?.classList.toggle('active',on)
 a.addEventListener('pointerenter',()=>set(true))
 a.addEventListener('pointerleave',()=>set(false))
 a.addEventListener('focus',()=>set(true))
 a.addEventListener('blur',()=>set(false))
})
addEventListener('pageshow',()=>menu.forEach(a=>a.classList.remove('active')))
})()