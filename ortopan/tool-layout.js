// Display preferences use fixed catalog labels and IDs only. Never persist exam data.
function createToolLayout(){
 const rail=$('toolRail'),toggle=$('editTools'),editor=$('toolEditor'),list=$('toolRows')
 const key='ortopan:tools:v1',cache=new WeakMap()
 let active=null,storageOK=true,saved=new Map()
 try{
  const raw=JSON.parse(localStorage.getItem(key)||'{}')
  if(raw&&typeof raw==='object')saved=new Map(Object.entries(raw).filter(([,v])=>Array.isArray(v)))
 }catch{storageOK=false}
 function save(reset=false){
  if(reset)saved.delete(active.name)
  else saved.set(active.name,active.items.map(({id,size,hidden})=>({id,size,hidden})))
  try{
   if(saved.size)localStorage.setItem(key,JSON.stringify(Object.fromEntries(saved)))
   else localStorage.removeItem(key)
   storageOK=true
  }catch{storageOK=false}
  status()
 }
 function status(){
  $('toolSave').textContent=storageOK?'Nastavitve veljajo v tem brskalniku.':'Shramba ni dostopna. Nastavitve veljajo do osvežitve.'
 }
 function read(panel,name){
  const fixed=[],items=[]
  let heading=null
  for(const node of panel.children){
   if(node.tagName==='SPAN'){heading=node;continue}
   if(node.tagName!=='BUTTON'||node.dataset.id==='-1'||(panel.id==='mapTools'&&!node.value)){
    fixed.push(node);continue
   }
   const label=node.dataset.id!==undefined?node.title:node.value||node.lastChild.textContent
   const id=node.dataset.id??label
   const color=node.style.getPropertyValue('--mark')||node.style.getPropertyValue('--tone')||'var(--a)'
   const base=panel.id==="structureTools"&&!node.hasAttribute("data-option")?14:13
   items.push({id,node,label,color,heading,order:items.length,base,size:base,hidden:false})
  }
  const prefs=new Map((saved.get(name)||[]).filter(p=>typeof p?.id==='string').map((p,i)=>[p.id,{...p,rank:i}]))
  for(const item of items){
   const pref=prefs.get(item.id)
   if(!pref)continue
   item.hidden=pref.hidden===true
   if(Number.isInteger(pref.size)&&pref.size>=12&&pref.size<=22)item.size=pref.size
  }
  items.sort((a,b)=>(prefs.get(a.id)?.rank??Infinity)-(prefs.get(b.id)?.rank??Infinity))
  return {panel,name,items,fixed,original:[...panel.children],first:panel.firstChild}
 }
 function apply(model){
  const {panel,items,fixed}=model,nodes=[...fixed]
  let heading=null
  for(const item of items){
   const {node,hidden,size}=item
   node.hidden=hidden
   if(size===item.base)node.style.removeProperty('--tool-size')
   else node.style.setProperty('--tool-size',size+'px')
   if(!hidden&&heading!==item.heading){
    heading=item.heading
    if(heading)nodes.push(heading.cloneNode(true))
   }
   nodes.push(node)
  }
  const layout=items.every((item,i)=>item.order===i&&!item.hidden)?model.original:nodes
  panel.replaceChildren(...layout)
  model.first=panel.firstChild
 }
 function show(panel,name){
  if(active&&active.panel===panel&&active.name===name&&active.first===panel.firstChild)return
  close()
  toggle.hidden=!name
  active=null
  if(!name)return
  let model=cache.get(panel)
  if(!model||model.first!==panel.firstChild||model.name!==name){
   model=read(panel,name)
   cache.set(panel,model)
   if(saved.has(name))apply(model)
  }
  active=model
  toggle.hidden=!model.items.length
 }
 const eye='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>'
 function paint(item){
  const {row,label,size,hidden}=item
  row.classList.toggle('isHidden',hidden)
  row.firstChild.style.fontSize=size+'px'
  row.querySelector('output').textContent=size+' px'
  const controls=row.querySelectorAll('button'),index=active.items.indexOf(item)
  controls[0].disabled=size<=12
  controls[1].disabled=size>=22
  controls[2].disabled=index===0
  controls[3].disabled=index===active.items.length-1
  const visibility=controls[4]
  visibility.innerHTML=eye+(hidden?'<path d="M3 3L21 21"/>':'')+'</svg>'
  visibility.title=(hidden?'Pokaži ':'Skrij ')+label
  visibility.setAttribute('aria-label',visibility.title)
 }
 function change(item,action){
  const items=active.items,i=items.indexOf(item)
  if(action<2)item.size=Math.min(22,Math.max(12,item.size+(action?1:-1)))
  else if(action<4){
   const j=i+(action===2?-1:1),other=items[j]
   if(!other)return
   items[i]=other;items[j]=item
   if(j<i)other.row.before(item.row)
   else other.row.after(item.row)
   paint(other)
  }else item.hidden=!item.hidden
  paint(item)
  save()
  const button=item.row.querySelectorAll('button')[action]
  if(button.disabled)item.row.querySelectorAll('button')[action^1].focus({preventScroll:true})
  else button.focus({preventScroll:true})
  item.row.scrollIntoView?.({block:'nearest'})
 }
 function draw(){
  list.replaceChildren()
  for(const item of active.items){
   const row=document.createElement('div'),name=document.createElement('div'),bar=document.createElement('div')
   item.row=row
   row.className='toolRow'
   name.textContent=item.label
   name.style.setProperty('--accent',item.color)
   bar.className='toolButtons'
   row.append(name,bar)
   for(const [i,title] of ['Zmanjšaj pisavo','Povečaj pisavo','Premakni višje','Premakni nižje','Vidnost'].entries()){
    const btn=document.createElement('button')
    btn.type='button'
    btn.textContent=['A−','A+','↑','↓',''][i]
    btn.title=title+' · '+item.label
    btn.setAttribute('aria-label',btn.title)
    btn.onclick=()=>change(item,i)
    bar.append(btn)
   }
   name.append(document.createElement('output'))
   paint(item)
   list.append(row)
  }
  status()
 }
 function close(focus=false){
  if(editor.hidden)return
  if(active.first===active.panel.firstChild)apply(active)
  for(const item of active.items){
   delete item.row
   if(!item.hidden)continue
   if(active.panel.id==='brushes'&&Number(item.id)===brush)setBrush(-1)
   if(active.name==='map-'+paletteKind&&item.node.value===areaTool){areaTool='';syncAreaPalette()}
  }
  list.replaceChildren()
  editor.hidden=$('doneTools').hidden=true
  toggle.title='Prilagodi orodja'
  toggle.setAttribute('aria-label',toggle.title)
  rail.classList.remove('editing')
  toggle.setAttribute('aria-expanded','false')
  rail.scrollTop=0
  if(focus)toggle.focus({preventScroll:true})
 }
 toggle.onclick=()=>{
  if(!editor.hidden)return close(true)
  if(!active)return
  if(brush>=0)setBrush(-1)
  if(areaTool){areaTool='';syncAreaPalette()}
  if(rail.classList.contains('folded'))$('foldRail').click()
  draw()
  toggle.title='Zaključi prilagajanje'
  toggle.setAttribute('aria-label',toggle.title)
  editor.hidden=$('doneTools').hidden=false
  rail.classList.add('editing')
  toggle.setAttribute('aria-expanded','true')
  rail.scrollTop=0
 }
 $('doneTools').onclick=()=>close(true)
 $('resetTools').onclick=()=>{
  active.items.sort((a,b)=>a.order-b.order)
  for(const item of active.items){item.size=item.base;item.hidden=false}
  save(true);draw();rail.scrollTop=0;toggle.focus({preventScroll:true})
 }
 document.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||editor.hidden||document.querySelector('dialog[open]'))return
  event.preventDefault();event.stopImmediatePropagation();close(true)
 },true)
 return {show,close}
}
