// Keep local image references compatible with existing backup/restore and publishing.
window.Article = (() => {
 const prefix = '<!--yueshui-v1-->'
 const markers = /!\[图片\]\((\/images\/[\w.-]+)\)/g
 const tags = new Set('p div strong b em i u s strike sub sup blockquote ol ul li h1 h2 h3 h4 h5 h6 a pre code br hr table tbody thead tfoot tr td th'.split(' '))
 const ignore = new Set('script noscript style link title meta iframe object embed svg math template head input button textarea video audio'.split(' '))
 function parse(html) {
  const template = document.createElement('template')
  template.innerHTML = html
  return template.content
 }
 function clean(source, image, textNode = text=>document.createTextNode(text)) {
  const output = document.createDocumentFragment()
  function copy(parent,node) {
   if(node.nodeType===3){
    const value=node.nodeValue
    if(/^[ \t]*[\n\r][\s]*$/.test(value)&&node.parentNode===source&&source.nodeType===11&&source.childElementCount>0)return
    parent.append(textNode(value))
    return
   }
   if(node.nodeType!==1)return
   const name=node.localName
   if(ignore.has(name)||node.hidden||node.style?.display==='none')return
   if(name==='img'||name==='v:imagedata'){
    const imported=image(node)
    if(imported)parent.append(imported)
    return
   }
   let dest=parent
   if(tags.has(name)){
    dest=document.createElement(name)
    parent.append(dest)
    if(name==='a'){
     const href=node.getAttribute('href')||''
     if(/^https?:\/\/[^\s]+$/i.test(href)){
      dest.href=href
      dest.target='_blank'
      dest.rel='noopener noreferrer'
     }
    }
   }
   const style=node.style
   if(style){
    if(['center','right','justify'].includes(style.textAlign)&&dest!==parent)dest.style.textAlign=style.textAlign
    const marks=[]
    if(/bold|^[6-9]00$/.test(style.fontWeight))marks.push('strong')
    if(style.fontStyle==='italic')marks.push('em')
    if(style.textDecorationLine.includes('underline'))marks.push('u')
    for(const mark of marks){
     const wrap=document.createElement(mark)
     dest.append(wrap)
     dest=wrap
    }
   }
   for(const child of node.childNodes)copy(dest,child)
  }
  for(const n of source.childNodes)copy(output,n)
  return output
 }
 function render(target,record,web=false){
  const content=record.content||''
  const fragment=document.createDocumentFragment()
  function inline(text) {
   const result=document.createDocumentFragment()
   let start=0
   for(const match of text.matchAll(markers)){
    const img=new Image()
    img.src=record.illustrations?.[match[1]]||(web?'.':'')+match[1]
    img.alt='正文图片'
    img.draggable=false
    img.style.maxWidth='100%'
    img.style.height='auto'
    result.append(text.slice(start,match.index),img)
    start=match.index+match[0].length
   }
   result.append(text.slice(start))
   return result
  }
  if(content.startsWith(prefix)){
   fragment.append(clean(parse(content.slice(prefix.length)),()=>null,inline))
  }else{
   fragment.append(inline(content))
  }
  if(!target.isContentEditable){
   const walker=document.createTreeWalker(fragment,NodeFilter.SHOW_TEXT)
   const nodes=[]
   while(walker.nextNode())if(!walker.currentNode.parentElement?.closest('a'))nodes.push(walker.currentNode)
   for(const node of nodes){
    const text=node.nodeValue,chunk=document.createDocumentFragment()
    let start=0
    for(const m of text.matchAll(/https?:\/\/[^\s<>"，。！？、（）]+/gi)){
     const a=document.createElement('a')
     a.href=a.textContent=m[0];a.target='_blank';a.rel='noopener noreferrer'
     chunk.append(text.slice(start,m.index),a)
     start=m.index+m[0].length
    }
    if(start)node.replaceWith(chunk,text.slice(start))
   }
  }
  target.classList.add('written-page')
  target.append(fragment)
 }
 function encode(body){
  const result=document.createElement('div')
  result.append(clean(body,img=>{
   const path=img.getAttribute('src')
   return /^\/images\/[\w.-]+$/.test(path)?document.createTextNode('![图片]('+path+')'):null
  }))
  if(!result.childElementCount && !result.textContent.startsWith(prefix))return result.textContent
  return prefix+result.innerHTML
 }
 function plain(text){
  if(text.startsWith('data:application/pdf;base64,'))return 'PDF'
  return (text.startsWith(prefix)?parse(text.slice(prefix.length)).textContent:text).replace(markers,' ')
 }
 return {render,encode,plain,clean,parse}
})()
