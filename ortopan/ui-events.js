// Keep only clean templates between examinations. Replacing the contents also
// detaches handlers which close over findings in the previous examination.
const detailEditors=new Map()
function registerDetailEditor(id){
 const dialog=$(id)
 detailEditors.set(dialog,Array.from(dialog.childNodes,node=>node.cloneNode(true)))
}
function clearDetailEditors(){
 for(const [dialog,template] of detailEditors){
  if(dialog.open)dialog.close()
  dialog.replaceChildren(...template.map(node=>node.cloneNode(true)))
 }
}

// Capture multi-selection before ordinary activation. Native buttons keep browser key handling.
function bindSvgActivation(el,activate){
 el.onclick=activate
 el.onkeydown=e=>{
  if(!chartActions.activationKey(e))return
  e.preventDefault()
  if(!e.repeat)activate(e)
 }
}
function createToothButton(t){
 const b=document.createElement('button')
 b.dataset.tooth=t
 b.onclick=()=>gridClick(t)
 return b
}
function gridClick(t){
 const action=chartActions.toothClick(t,tooth,brush,detailOnNext)
 if(action.kind==='select')return select(action.target)
 if(action.kind==='paint')return select(action.target,action.id)
 setBrush(-1)
 select(action.target)
 changeTooth(action.id,false,true)
}

function bindPanorama(box,panel,full){
 function activate(e){
  const target=e.target.closest('[data-jump]')
  if(!target)return
  const fromStructure=!$('structureTools').hidden
  const id=target.dataset.jump,n=Number(id.match(/\d+$/)?.[0])
  if(id.startsWith('tooth')&&brush>=0){gridClick(String(n));return}
  if(panel.classList.contains('expanded'))full(false)
  setBrush(-1)
  if(id.startsWith('tooth'))select(String(n))
  else if(id.startsWith('extra'))chooseRegion(extras[n])
  else if(id==='overall'||id==='jaws')chooseRegion(regions[id==='overall'?2:5])
  else if(id.startsWith('fm')||id.startsWith('canal')){
   $('region').value=fields[n]
   select('',-1,id.startsWith('fm')?'fm':'canal')
  }else activeArea(n)
  const field=id.startsWith('fm')?$('lmfm'):id.startsWith('canal')?$('lmcanal'):null
  if(!$('structureTools').hidden){
   if(field)$('structureTools').querySelector('button:not(:disabled):not([hidden])')?.focus({preventScroll:true})
   return
  }
  if(fromStructure&&tooth)return
  const dest=$('selected')
  dest.focus({preventScroll:true})
  dest.scrollIntoView?.({block:'center'})
 }
 bindSvgActivation(box,activate)
}
function setupMulti(){
 const menu=$('multiTool')
 menu.add(new Option('Izberi oznako','-1'))
 for(const button of $('brushes').querySelectorAll('button')){
  const id=Number(button.dataset.id)
  if(id>=0)menu.add(new Option(choices[id],String(id)))
 }
 menu.onchange=()=>setBrush(Number(menu.value))
 $('multiToggle').onclick=()=>{
  if(multiActive)return cancelMulti()
  if($('dentition').hidden||!$('structureTools').hidden)$('teethTab').click()
  multiActive=true
  detailOnNext=false
  syncMulti()
 }
 $('multiCancel').onclick=cancelMulti
 $('multiApply').onclick=applyMulti
 function pick(e){
  if(examIdentity.locked||(!multiActive&&!e.ctrlKey&&!e.metaKey))return
  const el=e.target.closest('[data-tooth],[data-jump^="tooth"]')
  if(!el)return
  e.preventDefault()
  e.stopPropagation()
  if(e.repeat)return
  togglePickedTooth(el.dataset.tooth||el.dataset.jump.slice(5))
 }
 for(const id of ['grid','milkGrid','jawView']){
  $(id).addEventListener('click',pick,true)
  $(id).addEventListener('keydown',e=>{
   if(chartActions.activationKey(e))pick(e)
  },true)
 }
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||!multiActive||!$('layerMenu').hidden||!$('shade').hidden||
     !$('overview').hidden||!$('timing').hidden||document.querySelector('dialog[open]'))return
  e.preventDefault()
  e.stopImmediatePropagation()
  cancelMulti()
 },true)
}

// Keep editing separate from the quick toggle, including on an already marked tooth.
function setupDetailGestures(){
 const selector='#grid [data-tooth],#milkGrid [data-tooth],#jawView [data-jump^="tooth"],#options [data-surface],#brushes [data-surface],#shape0,#shape1,#area0,#area1,[data-jump="area0"],[data-jump="area1"]'
 const target=e=>e.target.closest?.(selector)
 function advanced(el){
  if(multiActive&&el.closest('#brushes')){setBrush(Number(el.dataset.id));return}
  const area=el.dataset.jump||el.id
  if(/^(area|shape)[01]$/.test(area)){
   const side=Number(area.slice(-1))
   activeArea(side)
   window.editSinus?.(side)
   return
  }
  const t=el.dataset.tooth||el.dataset.jump?.slice(5)
  if(t){
   select(t)
   const tags=record()?.tags||[]
   const available=tags.map(k=>choices.indexOf(k)).filter(i=>i>=3)
   if(brush<3&&available.length>1&&window.chooseFinding)return chooseFinding(available)
   const id=brush>=3?brush:available[0]??4
   changeTooth(id,false,true)
  }else{
   const id=Number(el.dataset.surface||el.dataset.id)
   if(!tooth){
    setBrush(id)
    detailOnNext=true
    $('action').textContent=choices[id]+' · Izberi zob za podrobnosti.'
   }else{
    setBrush(-1)
    changeTooth(id,false,true)
   }
  }
 }
 let hold=null,swallow=false
 function cancel(){
  if(hold)clearTimeout(hold.timer)
  hold=null
 }
 function open(el){
  cancel()
  swallow=true
  advanced(el)
 }
 document.addEventListener('contextmenu',e=>{
  const el=target(e)
  if(!el)return
  e.preventDefault()
  if(!swallow)open(el)
 })
 document.addEventListener('pointerdown',e=>{
  cancel()
  swallow=false
  const el=target(e)
  if(!el||e.pointerType!=='touch'||e.isPrimary===false)return
  hold={x:e.clientX,y:e.clientY,timer:setTimeout(()=>open(el),520)}
 },true)
 document.addEventListener('pointermove',e=>{
  if(hold&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>10)cancel()
 },true)
 for(const event of ['pointerup','pointercancel','scroll'])document.addEventListener(event,cancel,true)
 window.addEventListener('blur',cancel)
 document.addEventListener('click',e=>{
  if(!swallow||!e.detail)return
  // A long press can produce a synthetic click on release.
  swallow=false
  e.preventDefault()
  e.stopImmediatePropagation()
 },true)
 document.addEventListener('keydown',e=>{
  if(!target(e))return
  if(e.key==='ContextMenu'||(e.key==='F10'&&e.shiftKey)){
   e.preventDefault()
   if(!e.repeat)advanced(target(e))
  }
 })
}
