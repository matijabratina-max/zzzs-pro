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
  else saved.set(active.name,active.items.map(({id,size,hidden,shortcut,favorite})=>({id,size,hidden,shortcut,favorite})))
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
   items.push({id,node,label,color,heading,order:items.length,base,size:base,hidden:false,shortcut:'',favorite:false})
  }
  const prefs=new Map((saved.get(name)||[]).filter(p=>typeof p?.id==='string').map((p,i)=>[p.id,{...p,rank:i}]))
  const used=new Set()
  for(const item of items){
   const pref=prefs.get(item.id)
   if(!pref)continue
   item.hidden=pref.hidden===true
   item.favorite=pref.favorite===true
   const shortcut=keyName(pref.shortcut)
   if(shortcut&&!used.has(shortcut)){
    item.shortcut=shortcut
    used.add(shortcut)
   }
   if(Number.isInteger(pref.size)&&pref.size>=12&&pref.size<=22)item.size=pref.size
  }
  items.sort((a,b)=>(prefs.get(a.id)?.rank??Infinity)-(prefs.get(b.id)?.rank??Infinity))
  return {panel,name,items,fixed,sections:[],first:panel.firstChild}
 }
 // Filtering is transient. Only the user's chosen layout goes into storage.
 const search=$('findTool'),query=$('toolQuery'),finder=$('toolFinder'),empty=$('toolEmpty')
 const foldedGroups=new Set()
 const normalize=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 function filter(){
  if(!active)return
  const words=normalize(query.value.trim()).split(/\s+/)
  let hits=0
  for(const item of active.items){
   const text=normalize(item.label+' '+(item.heading?.textContent||'')+' '+item.shortcut)
   item.node.hidden=item.hidden||!words.every(word=>text.includes(word))
   if(!item.node.hidden)hits++
  }
  for(const section of active.sections){
   const collapsed=!query.value&&foldedGroups.has(section.key)
   section.head.hidden=section.members.every(item=>item.node.hidden)
   section.head.setAttribute('aria-expanded',String(!collapsed))
   section.head.setAttribute('aria-disabled',String(!!query.value))
   for(const item of section.members)item.node.classList.toggle('groupClosed',collapsed)
  }
  empty.hidden=!query.value||hits>0
 }
 function find(open){
  if(open&&rail.classList.contains('folded'))$('foldRail').click()
  search.setAttribute('aria-expanded',String(open))
  finder.hidden=!open
  if(query.value){query.value='';filter()}
  empty.hidden=true
  if(open){rail.scrollTop=0;query.focus({preventScroll:true})}
 }
 function reveal(item){
  if(item.group&&foldedGroups.delete(item.group))filter()
 }
 function headingFor(model,src){
  const head=src.cloneNode(true),key=model.name+'|'+src.textContent
  const section={head,key,members:[]}
  model.sections.push(section)
  head.classList.add('toolCategory')
  head.tabIndex=0
  head.setAttribute('role','button')
  head.onclick=()=>{
   if(query.value||model!==active)return
   if(foldedGroups.has(key))foldedGroups.delete(key)
   else foldedGroups.add(key)
   filter()
  }
  head.onkeydown=e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)head.click()}
  }
  return section
 }
 search.onclick=()=>find(finder.hidden)
 $('dismissFinder').onclick=()=>{find(false);search.focus()}
 query.oninput=()=>{
  if(brush>=0)setBrush(-1)
  if(areaTool){areaTool='';syncAreaPalette()}
  filter();active.panel.scrollLeft=0;rail.scrollTop=0
 }
 query.onkeydown=e=>{
  if(e.key!=='Enter'||e.isComposing||e.repeat)return
  e.preventDefault()
  const match=active.display.find(x=>!x.node.hidden&&!x.node.disabled)
  if(match&&query.value.trim()){match.node.focus({preventScroll:true});match.node.click()}
 }
 rail.addEventListener('click',e=>{
  if(finder.hidden||!active)return
  const item=active.items.find(x=>x.node.contains(e.target))
  if(item){find(false);reveal(item)}
  else if(e.target.closest('#foldRail')||active.panel.contains(e.target)&&e.target.closest('button'))find(false)
 },true)
 function apply(model){
  const {panel,items,fixed}=model,nodes=[...fixed]
  const favorites=document.createElement('span')
  favorites.className='favoriteGroup'
  favorites.textContent='Priljubljeno'
  const rest=document.createElement('span')
  rest.textContent='Druge oznake'
  const pinned=items.filter(item=>item.favorite&&!item.hidden)
  model.display=[...pinned,...items.filter(item=>!pinned.includes(item))]
  model.sections=[]
  let heading=null,section=null
  for(const item of model.display){
   const {node,hidden,size}=item
   node.hidden=hidden
   item.group=null
   node.classList.remove('groupClosed')
   if(item.shortcut&&!hidden){
    node.dataset.shortcut=item.shortcut
    node.setAttribute('aria-keyshortcuts',item.shortcut)
   }else{
    delete node.dataset.shortcut
    node.removeAttribute('aria-keyshortcuts')
   }
   if(size===item.base)node.style.removeProperty('--tool-size')
   else node.style.setProperty('--tool-size',size+'px')
   if(!hidden){
    const src=item.favorite?favorites:item.heading||(pinned.length?rest:null)
    if(heading!==src){
     heading=src
     section=headingFor(model,src)
     nodes.push(section.head)
    }
    if(section){section.members.push(item);item.group=section.key}
   }
   nodes.push(node)
  }
  panel.replaceChildren(...nodes)
  model.first=panel.firstChild
 }
 function show(panel,name){
  if(active&&active.panel===panel&&active.name===name&&active.first===panel.firstChild)return
  close()
  search.hidden=toggle.hidden=!name
  active=null
  if(!name)return
  let model=cache.get(panel)
  if(!model||model.first!==panel.firstChild||model.name!==name){
   model=read(panel,name)
   cache.set(panel,model)
   apply(model)
  }
  active=model
  search.hidden=toggle.hidden=!model.items.length
  filter()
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
 function keyName(value){
  return typeof value==='string'&&/^[a-zA-ZčČšŠžŽ0-9]$/.test(value)?value.toUpperCase():''
 }
 function shortcutField(item){
  const box=document.createElement('div'),label=document.createElement('label')
  const field=document.createElement('input'),clear=document.createElement('button'),error=document.createElement('small')
  box.className='toolKey'
  label.textContent='Bližnjica'
  field.type='text'
  field.autocomplete='off'
  field.spellcheck=false
  field.placeholder='–'
  field.value=item.shortcut
  field.setAttribute('aria-label','Bližnjica · '+item.label)
  field.onfocus=()=>field.select()
  field.onclick=()=>field.select()
  error.setAttribute('role','status')
  clear.type='button'
  clear.title='Odstrani bližnjico · '+item.label
  clear.setAttribute('aria-label',clear.title)
  clear.textContent='×'
  clear.disabled=!item.shortcut
  function assign(value){
   const key=keyName(value)
   const other=key&&active.items.find(x=>x!==item&&x.shortcut===key)
   error.textContent=other?'Tipko '+key+' uporablja »'+other.label+'«.' :
    value&&!key?'Uporabi eno črko ali številko.':''
   if(!error.textContent&&key!==item.shortcut){
    item.shortcut=key
    clear.disabled=!key
    save()
   }
   field.value=item.shortcut
   field.select()
  }
  clear.onclick=()=>{assign('');field.focus()}
  field.oninput=e=>{if(!e.isComposing)assign(field.value)}
  field.onkeydown=e=>{
   if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.key==='Dead')return
   if(e.key.length!==1&&!['Backspace','Delete'].includes(e.key))return
   e.preventDefault()
   if(!e.repeat)assign(e.key.length===1?e.key:'')
  }
  label.append(field)
  const star=document.createElement('button')
  star.type='button';star.className='favoriteTool'
  star.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5L15 9L22 9.7L16.8 14.6L18.2 21.5L12 18L5.8 21.5L7.2 14.6L2 9.7L9 9Z"/></svg>'
  star.title='Priljubljeno · '+item.label
  star.setAttribute('aria-label',star.title)
  star.setAttribute('aria-pressed',String(item.favorite))
  star.onclick=()=>{
   item.favorite=!item.favorite
   star.setAttribute('aria-pressed',String(item.favorite))
   if(item.favorite){
    foldedGroups.delete(active.name+'|Priljubljeno')
    if(item.hidden){item.hidden=false;paint(item)}
   }
   save()
  }
  box.append(label,clear,star,error)
  return box
 }
 // Invoke the same button as a click, including compatibility and toggle rules.
 document.addEventListener('keydown',e=>{
  if(!active||!editor.hidden||e.defaultPrevented||e.repeat||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return
  const key=keyName(e.key)
  if(!key||$('analysis').hidden||examIdentity.locked)return
  if(e.target.isContentEditable||e.target.closest?.('input,textarea,select,[role="textbox"],[contenteditable]'))return
  if(document.querySelector('dialog[open],#shade:not([hidden]),#overview:not([hidden]),#timing:not([hidden]),#layerMenu:not([hidden]),#pdfNotice:not([hidden])'))return
  const tool=active.items.find(x=>x.shortcut===key&&!x.hidden)
  if(!tool||!tool.node.isConnected||tool.node.closest('[hidden],[inert],:disabled'))return
  e.preventDefault()
  reveal(tool)
  tool.node.click()
 })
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
   row.append(shortcutField(item))
   name.append(document.createElement('output'))
   paint(item)
   list.append(row)
  }
  status()
 }
 function close(focus=false){
  if(!finder.hidden)find(false)
  if(editor.hidden)return
  if(active.first===active.panel.firstChild)apply(active)
  for(const item of active.items){
   delete item.row
   if(!item.hidden)continue
   if(active.panel.id==='brushes'&&Number(item.id)===brush)setBrush(-1)
   if(active.name==='map-'+paletteKind&&item.node.value===areaTool){areaTool='';syncAreaPalette()}
  }
  filter()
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
  find(false)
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
  for(const item of active.items){item.size=item.base;item.hidden=false;item.shortcut='';item.favorite=false}
  for(const k of foldedGroups)if(k.startsWith(active.name+'|'))foldedGroups.delete(k)
  save(true);draw();rail.scrollTop=0;toggle.focus({preventScroll:true})
 }
 document.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||document.querySelector('dialog[open]'))return
  if(!finder.hidden){
   event.preventDefault();event.stopImmediatePropagation();find(false);search.focus();return
  }
  if(editor.hidden)return
  event.preventDefault();event.stopImmediatePropagation();close(true)
 },true)
 return {show,close}
}
