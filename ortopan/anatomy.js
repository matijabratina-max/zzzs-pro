const anatomyNote='Shematska 2D projekcija brez merila. Siva črtkana črta je orientacijska. Barvni odseki prikazujejo vnos, jantarna barva pa prekrivanje.'
const sinusNote='Vijolično je označeno dno sinusa. '+anatomyNote
const schemeNote='Modro je označen mandibularni kanal. Zlat obroč označuje foramen mentale, navpična črtkana oznaka pa le regijo. '+anatomyNote
const sinusDrawing=(q,a,focus)=>panorama(q,a,focus)
const jawDrawing=(q,a,focus)=>panorama(q,a,focus)
let illustration=0
function panorama(q,a={},focus=0){
 return quadrantSvg(q,a,focus,'pan'+(++illustration),exam.rows)
}
// Overview in patient coordinates. Only fixed labels and numeric coordinates enter SVG.
const overviewCaption='Desna stran pacienta je na levi. FM – foramen mentale. Obroč ob korenini pomeni projekcijsko prekrivanje. Sivo – brez vnosa, zeleno – brez posebnosti, jantarno – zapis, vijolično – ni ocenljivo. K × n označuje število kostnih sprememb. Črtkane linije so orientacijske. Shema ni v merilu.'
function fullJaw(interactive=false,changed=null){
 const result=jawSvg(exam.rows,visibleMilk(),childMode(),interactive,changed)
 if(!changed)return result
 for(const {t,paired,art} of result){
  if(paired)updatePair(t,art)
  else jawNodes.get('tooth'+t).innerHTML=art
 }
}
function overviewFigure(){
 return ['Panoramska shema',fullJaw(false),jawCaption()]
}
let lastJaw='',lastTeeth=new Map(),jawRows,jawMode
const jawNodes=new Map(),jawTargets=new Map()
let highlighted=[]
function resetJawIndex(){
 jawNodes.clear()
 jawTargets.clear()
 highlighted=[]
}
function indexJawTarget(node){
 const id=node.dataset.jump
 if(!jawTargets.has(id))jawTargets.set(id,[])
 jawTargets.get(id).push(node)
}
function updatePair(t,art){
 const pair=jawNodes.get('pair'+t)
 pair.innerHTML=art
 for(const child of pair.children)if(child.dataset.jump)jawTargets.set(child.dataset.jump,[child])
}
function jawCaption(){
 return (visibleMilk().length?'Vijolične številke – mlečni zobje. Modre številke – stalni nasledniki. NV – zametek ni viden. Črtkane prazne obrobe prikazujejo neocenjena mesta. ':'')+overviewCaption
}
// Reuse signatures on selection and for untouched teeth after an edit.
const toothSignatures=new WeakMap()
function toothSignature(row){
 if(!toothSignatures.has(row))toothSignatures.set(row,JSON.stringify([row.tags,row.details,row.dev]))
 return toothSignatures.get(row)
}
function renderJaw(){
 // Returning to the panorama reconciles its signature. Export uses fullJaw(false).
 if($('jawBlock').hidden)return
 putText($('jawLegend'),jawCaption())
 const panel=$('jawPanel'),box=$('jawView')
 if(!panel.open){jawRows=null;lastJaw='';lastTeeth.clear();resetJawIndex();if(box.firstChild)box.replaceChildren();return}
 if(jawRows!==exam.rows||jawMode!==mode()||!box.firstChild){
  drawJawChanges(box)
  jawRows=exam.rows
  jawMode=mode()
 }
 const current=structureFocus&&structureFocus!=='roots'?structureFocus+part():tooth?'tooth'+tooth:part()>=0?'area'+part():extras.includes(key())?'extra'+extras.indexOf(key()):key()===regions[2]?'overall':key()===regions[5]?'jaws':''
 const targets=jawTargets.get(current)||[]
 if(highlighted!==targets){
  for(const el of highlighted)el.classList.remove('active')
  for(const el of targets)el.classList.add('active')
  highlighted=targets
 }
 if(multiActive)syncMulti()
 putText($('jawSelected'),structureFocus?$('structureTools').getAttribute('aria-label'):key()===regions[0]?'Izberi zob ali področje':$('selected').textContent==='Splošni pregled'?key():$('selected').textContent)
}
function drawJawChanges(box){
 const milk=visibleMilk()
 const sig=JSON.stringify([mode(),milk,exam.rows.filter(r=>!r.t).map(r=>[r.key,r.tags,r.landmarks,r.lesions?.length,r.sinusSites])])
 const next=new Map(exam.rows.filter(r=>r.t).map(r=>[r.t,toothSignature(r)]))
 if(lastJaw!==sig||!box.firstChild){
  box.innerHTML=fullJaw(true)
  lastJaw=sig
  resetJawIndex()
  for(const node of box.querySelectorAll('[data-pair],[data-jump]')){
   if(node.hasAttribute('data-pair'))jawNodes.set('pair'+node.dataset.pair,node)
   else {
    indexJawTarget(node)
    if(node.dataset.jump.startsWith('tooth')&&!node.parentElement.hasAttribute('data-pair'))jawNodes.set(node.dataset.jump,node)
   }
  }
 }else{
  const changed=new Set()
  for(const t of [...teeth,...milk]){
   if(lastTeeth.get(t)!==next.get(t))changed.add(isMilk(t)?partner(t):t)
  }
  if(changed.size)fullJaw(true,changed)
 }
 lastTeeth=next
}
function showAllJawLayers(){
 for(const input of $('layerMenu').querySelectorAll('input'))input.checked=true
 updateJawLayers()
}
function updateJawLayers(){
 let hidden=0
 for(const input of $('layerMenu').querySelectorAll('input')){
  $('jawView').classList.toggle('hide-'+input.value,!input.checked)
  if(!input.checked)hidden++
 }
 $('hiddenCount').hidden=!hidden
 $('hiddenCount').textContent=String(hidden)
 $('showLayers').disabled=!hidden
 const label=hidden?'Sloji sheme · skrito '+hidden+' od 6':'Sloji sheme'
 $('layerToggle').title=label
 $('layerToggle').setAttribute('aria-label',label)
}
function setupJawLayers(){
 const menu=$('layerMenu'),toggle=$('layerToggle')
 function show(open){
  menu.hidden=!open
  toggle.setAttribute('aria-expanded',String(open))
  if(open)menu.querySelector('input').focus({preventScroll:true})
 }
 toggle.onclick=()=>show(menu.hidden)
 $('closeLayers').onclick=()=>{show(false);toggle.focus()}
 $('showLayers').onclick=()=>{showAllJawLayers();menu.querySelector('input').focus()}
 menu.onchange=updateJawLayers
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!menu.hidden){
   e.preventDefault();e.stopImmediatePropagation();show(false);toggle.focus()
  }
 },true)
 for(const event of ['click','focusin'])document.addEventListener(event,e=>{
  if(!menu.hidden&&!menu.contains(e.target)&&!toggle.contains(e.target))show(false)
 })
 showAllJawLayers()
}
function setupJaw(){
 setupJawLayers()
 const box=$('jawView'),wrap=$('jawScroll')
 const panel=$('jawPanel'),expand=$('expandJaw')
 function full(on){
  panel.classList.toggle('expanded',on)
  pressed(expand,on)
  expand.title=on?'Zapri celozaslonsko shemo':'Celozaslonska shema'
  expand.setAttribute('aria-label',expand.title)
  for(const node of document.querySelectorAll('header,#analysis article > :not(#jawBlock),#reportDrawer,body>#pdfNotice')){
   node.toggleAttribute('inert',on)
  }
  if(on){closeWatch();showOverview(false)}
 }
 expand.onclick=()=>full(!panel.classList.contains('expanded'))
 $('legendToggle').onclick=()=>{
  const info=$('jawInfo')
  info.hidden=!info.hidden
  $('legendToggle').setAttribute('aria-expanded',String(!info.hidden))
 }
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&panel.classList.contains('expanded')&&!document.querySelector('dialog[open]')){
   e.preventDefault();full(false);expand.focus()
  }
 })
 $('jawPanel').ontoggle=renderJaw
 $('jawLegend').textContent=jawCaption()
 bindPanorama(box,panel,full)
 for(const btn of $('jawZoom').querySelectorAll('button')){
  btn.onclick=()=>{
   const zone=btn.dataset.zone
   for(const b of $('jawZoom').querySelectorAll('button'))pressed(b,b===btn)
   box.style.width=zone==='all'?'100%':'max(1200px, 185%)'
   wrap.scrollLeft=(wrap.scrollWidth-wrap.clientWidth)*({all:0,right:0,front:.5,left:1})[zone]
  }
 }
 $('backJaw').onclick=()=>{
  if($('jawBlock').hidden){
   const target=part()>=0?$('shape'+part()):$('extra'+extras.indexOf(key()))
   const focus=target?.disabled?$('stopAreaTool'):target
   focus?.scrollIntoView?.({block:'center'})
   focus?.focus({preventScroll:true})
   return
  }
  $('jawPanel').open=true;renderJaw()
  $('jawPanel').scrollIntoView?.({block:'start'})
  box.querySelector('.active[tabindex]')?.focus({preventScroll:true})
 }
}
