// Read the current examination only after the pointer settles on one FDI target.
function setupToothPreview(){
 const tip=document.createElement('div')
 tip.id='toothPreview'
 tip.setAttribute('role','tooltip')
 tip.hidden=true
 document.body.append(tip)
 const selector='#jawView [data-jump^="tooth"],#grid [data-tooth],#milkGrid [data-tooth]'
 const target=node=>node?.closest?.(selector)
 let anchor=null,timer
 function hide(){
  clearTimeout(timer)
  anchor?.removeAttribute('aria-describedby')
  anchor=null
  tip.hidden=true
  tip.replaceChildren()
 }
 function show(){
  if(!anchor?.isConnected||anchor.closest('[hidden],[inert]')||document.querySelector('dialog[open]'))return hide()
  const t=anchor.dataset.tooth||anchor.dataset.jump.slice(5)
  const r=exam.get(t),relation=toothRelation(exam.rows,t)
  const title=document.createElement('strong'),list=document.createElement('ul'),hint=document.createElement('small')
  title.textContent=(isMilk(t)?'Mlečni zob ':'Stalni zob ')+t
  function line(text,color){
   const li=document.createElement('li')
   li.style.setProperty('--dot',color)
   li.textContent=text
   list.append(li)
  }
  for(const tag of r?.tags||[])line(detailText(r,tag),colors[choices.indexOf(tag)])
  if(r?.dev&&devText(r))line(devText(r),'#c3a6ff')
  if(relation){
   const i=upperArch(t)?18:19
   line(relation===course[0]?names[i]:(i===18?'Dno sinusa':'Mandibularni kanal')+' · '+relation,colors[i])
  }
  if(r?.n?.trim())line(r.n.trim(),colors[17])
  if(!list.childElementCount)line('Brez vnosa','var(--m)')
  hint.textContent='Desni klik za podrobnosti'
  tip.append(title,list,hint)
  tip.hidden=false
  if(list.scrollHeight>list.clientHeight)hint.textContent='Prikazan je del opisa · desni klik za podrobnosti'
  anchor.setAttribute('aria-describedby',tip.id)
  const rect=anchor.getBoundingClientRect(),width=tip.offsetWidth,height=tip.offsetHeight
  const clamp=(n,max)=>Math.max(8,Math.min(n,max-8))
  let x=rect.right+12,y=rect.top+(rect.height-height)/2
  if(x+width>innerWidth-8){
   x=rect.left-width-12
   if(x<8){
    x=rect.left+(rect.width-width)/2
    y=rect.top>innerHeight-rect.bottom?rect.top-height-10:rect.bottom+10
   }
  }
  tip.style.left=clamp(x,innerWidth-width)+'px'
  tip.style.top=clamp(y,innerHeight-height)+'px'
 }
 function schedule(node){
  if(node===anchor)return
  hide()
  anchor=node
  if(node)timer=setTimeout(show,350)
 }
 document.addEventListener('pointerover',e=>{
  if(!e.buttons&&e.pointerType!=='touch')schedule(target(e.target))
 })
 document.addEventListener('pointerout',e=>{
  if(anchor&&target(e.target)===anchor&&target(e.relatedTarget)!==anchor)hide()
 })
 document.addEventListener('focusin',e=>{
  const node=target(e.target)
  if(node?.matches(':focus-visible'))schedule(node)
 })
 document.addEventListener('focusout',e=>{if(anchor===e.target)hide()})
 for(const event of ['pointerdown','pointercancel','contextmenu','scroll','keydown','visibilitychange'])
  document.addEventListener(event,hide,true)
 window.addEventListener('resize',hide)
 window.addEventListener('blur',hide)
 return hide
}
