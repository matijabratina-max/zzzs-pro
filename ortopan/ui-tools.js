// Dental toolbar, structural findings and compatible anatomical targets.
let brush=-1,detailOnNext=false
const brushButtons=new Map()
function setBrush(i){
 const previous=brush
 brush=i
 detailOnNext=false
 if(multiActive)syncMultiControls()
 if(previous!==i){
  for(const id of [previous,i]){
   const btn=brushButtons.get(id)
   if(!btn)continue
   btn.classList.toggle('on',id===i)
   pressed(btn,id===i)
  }
 }
 putText($('action'),i<0?'Izberi oznako ali zob. Za več zob uporabi Ctrl + klik, ⌘ + klik ali gumb »Več zob«.':'Označuješ • '+choices[i]+'. Ponovni dotik odstrani oznako.')
 $('grid').classList.toggle('painting',i>=0)
}
// The side panel shares the original form controls and their validation.
function syncStructureTools(){
 const rail=$('toolRail'),panel=$('structureTools'),area=part()
 if($('jawBlock').hidden){
  setHidden($('brushes'),true);setHidden(panel,true)
  rail.classList.toggle('structure',true)
  putText($('railHeading'),'Oznake')
  toolLayout.show($('mapTools'),'map-'+paletteKind)
  return
 }
 const active=!tooth&&key()!==regions[0]&&key()!==regions[6]
 if(!active)toolLayout.show($('brushes'),'teeth')
 if(!active&&panel.hidden&&!rail.classList.contains('structure'))return
 const side=area===5||area===0?'desno':'levo'
 const title=structureFocus?(structureFocus==='fm'?'Foramen mentale':structureFocus==='roots'?'Dno sinusa':'Mandibularni kanal')+' · '+side:key()
 $('brushes').hidden=active
 panel.hidden=!active
 rail.classList.toggle('structure',active)
 putText($('railHeading'),active?'Ugotovitve':'Orodja')
 if(!active){
  if(panel.childElementCount){panel.replaceChildren();panel.dataset.context='';rail.scrollTop=0}
  return
 }
 const tags=[...$('options').children]
 const context=JSON.stringify([key(),structureFocus,tags.map(b=>b.textContent)])
 if(panel.dataset.context!==context){
  panel.dataset.context=context
  panel.replaceChildren()
  rail.scrollTop=panel.scrollTop=panel.scrollLeft=0
  const heading=document.createElement('strong')
  heading.textContent=title
  panel.setAttribute('aria-label',title)
  panel.append(heading)
  function add(label,icon,color,handler){
   const b=document.createElement('button'),mark=document.createElement('span')
   b.type='button'
   b.style.setProperty('--tone',color)
   mark.setAttribute('aria-hidden','true')
   mark.textContent=icon
   b.append(mark,label)
   b.onclick=handler
   panel.append(b)
   return b
  }
  function show(focus){
   structureFocus=focus
   syncStructureTools();renderJaw()
   panel.querySelector('button:not(:disabled):not([hidden])')?.focus({preventScroll:true})
  }
  if(structureFocus){
   const ids=structureFocus==='fm'?['fm','site','height']:structureFocus==='canal'?['canal']:[]
   for(const id of ids){
    const group=choiceButtons($('lm'+id).closest('.choiceButtons').getAttribute('aria-label'),()=>$('lm'+id))
    group.dataset.landmark='lm'+id
    panel.append(group)
   }
   if(structureFocus!=='fm'){
    const numbers=document.createElement('div')
    numbers.className='choiceButtons regionNumbers'
    numbers.setAttribute('role','group')
    numbers.setAttribute('aria-label','Izberi regijo FDI')
    const caption=document.createElement('b')
    caption.textContent='Regija FDI'
    numbers.append(caption)
    panel.append(numbers)
    const q=area<2?area+1:jawSide(area)
    const order=q===1||q===4?[8,7,6,5,4]:[4,5,6,7,8]
    let selected=order.find(n=>!$('lm'+n).disabled)||order[0]
    const buttons=order.map(n=>{
     const b=document.createElement('button')
     b.type='button'
     b.textContent=String(q)+n
     b.onclick=()=>{selected=n;numbers.sync()}
     numbers.append(b)
     return b
    })
    let choices
    numbers.sync=()=>{
     order.forEach((n,i)=>{
      const b=buttons[i],control=$('lm'+n)
      b.disabled=control.disabled
      b.classList.toggle('recorded',!!control.value)
      b.classList.toggle('on',n===selected)
      pressed(b,n===selected)
      b.title=control.value||'Brez vnosa'
      b.setAttribute('aria-label','Regija '+b.textContent+' · '+b.title)
     })
     if(choices?.dataset.region!==String(selected)){
      choices?.remove()
      choices=choiceButtons('Odnos · '+q+selected,()=>$('lm'+selected))
      choices.dataset.region=selected
      numbers.after(choices)
     }else choices.sync()
    }
    numbers.dataset.landmark='regions'
    numbers.sync()
   }
   add(fields[area],'←','#80c6ff',()=>show(''))
  }else{
   tags.forEach((source,i)=>{
    const normal=i===0&&key()!==growthKey,unknown=source.textContent==='Ni ocenljivo'
    const b=add(source.textContent,normal?'✓':unknown?'?':'○',normal?'#67dfb2':unknown?'#b9b1ef':'#ffc076',()=>source.click())
    b.dataset.option=i
   })
   if(area===0||area===1){
    add('Lega sprememb','◎','#80c6ff',()=>$('sinus'+(area?'Left':'Right')).click())
    add('Odnos do korenin','◎','#80c6ff',()=>show('roots'))
   }
   if(jawSide(area)){
    add('Foramen mentale','◎','#80c6ff',()=>show('fm'))
    add('Mandibularni kanal','∿','#80c6ff',()=>show('canal'))
   }
   if(area>=2)add('Kostne spremembe','↘','#80c6ff',()=>reveal($('bones')))
   add('Dopiši opis','✎','#80c6ff',()=>reveal($('note')))
  }
  function reveal(el){
   el.scrollIntoView?.({block:'center'})
   ;(el.querySelector('button:not(:disabled),select:not(:disabled)')||el).focus({preventScroll:true})
  }
 }
 toolLayout.show(panel,structureFocus?'':'structure-'+key())
 for(const button of panel.querySelectorAll('[data-option]')){
  const source=tags[button.dataset.option],on=source.classList.contains('on')
  pressed(button,on)
  button.classList.toggle('on',on)
  if(button.firstChild.textContent==='○'||button.firstChild.textContent==='●')
   button.firstChild.textContent=on?'●':'○'
 }
 for(const group of panel.querySelectorAll('[data-landmark]'))group.sync()
}

function setupToothTools(){
 const groups={0:'Osnovni status',3:'Konservativa',5:'Protetika',8:'Endodontija',10:'Parodontologija',12:'Druge ugotovitve'}
 function symbol(path){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 24 24')
  svg.setAttribute('aria-hidden','true')
  const line=document.createElementNS(svg.namespaceURI,'path')
  line.setAttribute('d',path)
  svg.append(line)
  return svg
 }
 $('editTools').append(symbol('M4 5H20M4 12H20M4 19H20M8 3V7M16 10V14M10 17V21'))
 for(const [id,path] of Object.entries({
  teethTab:'M12 4C3-1 1 7 4 12C6 15 5 22 8 22S9 13 12 13S13 22 16 22S18 15 20 12C23 5 20 0 12 4Z',
  areaTab:'M2 5Q6 1 7 6L8 12Q12 16 16 12L17 6Q18 1 22 5L20 16Q12 24 4 16ZM10 7V9M14 7V9',
  showJoints:'M4 21L5 15C1 7 9 6 13 10Q16 13 11 15L10 21M2 6Q8 0 15 6L22 8M18 12L21 13M16 16L18 19',
  showNeck:'M6 2Q17 3 15 11Q14 17 21 20M7 7L12 8L11 12L6 11ZM5 14L10 15L9 20L4 19Z',
 }))$(id).prepend(symbol(path))
 const groupColors={0:'#67dfb2',3:'#70b8ff',5:'#f5c565',8:'#ff9e65',10:'#c19bff',12:'#ff858e'}
 let tone='var(--a)'
 for(const i of [-1,0,1,2,3,4,5,6,7,8,9,10,11,16,12,13,14,15]){
  if(groups[i]){
   const heading=document.createElement('span')
   tone=groupColors[i]
   heading.style.color=tone
   heading.textContent=groups[i]
   $('brushes').append(heading)
  }
  const btn=document.createElement('button')
  btn.dataset.id=i
  brushButtons.set(i,btn)
  btn.classList.toggle('on',i===brush)
  pressed(btn,i===brush)
  if(i>=3)btn.dataset.surface=i
  btn.textContent=i<0?'Izberi zob':choices[i]
  btn.title=btn.textContent
  btn.setAttribute('aria-label',btn.textContent)
  btn.style.setProperty('--mark',tone)
  btn.prepend(symbol(i<0?'M4 3L20 12L13 14L10 21Z':findingCatalog.dental[i].icon))
  btn.onclick=()=>setBrush(i===brush?-1:i)
  $('brushes').append(btn)
 }
 setBrush(-1)
}
// The dedicated area tab paints one finding on multiple compatible regions.
// Direct access from the panorama keeps the original area-specific controls.
let areaTool='',paletteKind=''
function openMap(k){
 $('jawBlock').hidden=true
 areaTool=''
 chooseRegion(k)
 $('toolRail').scrollTop=$('mapTools').scrollLeft=0
 window.scrollTo(0,0)
}
function extraTarget(k){
 const tool=areaTool
 if(tool&&!(paletteKind==='joint'?jointKeys:paletteKind==='neck'?otherRegions:[]).includes(k))return
 if(!tool||!$('jawBlock').hidden)return chooseRegion(k)
 if(examIdentity.locked||!extraOptions(k)?.includes(tool))return
 const r=exam.get(k)
 const replacing=exclusive.has(tool)||findingCatalog.singleExtra(k)
 if(replacing&&r&&!r.tags.includes(tool)&&r.tags.some(t=>!exclusive.has(t)&&t!=='Brez vidnih kalcinacij')&&
    !confirm(k+' · Zamenjam dosedanje ugotovitve z oznako »'+tool+'«?'))return
 $('region').value=k
 prepareSelection('')
 if(applyOption(tool)===false)return
 putText($('mapHint'),k+' · '+tool+(areaMarked(record(),tool)?' · oznaka dodana':' · oznaka odstranjena'))
}
function areaAllows(i,name){
 return !name||findingCatalog.areaOptions(i).includes(name)
}
function areaMarked(r,name){
 return !!name&&!!(r?.tags.includes(name)||r?.lesions?.some(v=>v.density===name))
}
function syncAreaPalette(){
 const mapMode=$('jawBlock').hidden
 setHidden($('mapTools'),!mapMode);setHidden($('mapAction'),!mapMode)
 const selected=key(),selectedArea=fields.indexOf(selected)
 const kind=!mapMode?'':jointKeys.includes(selected)?'joint':otherRegions.includes(selected)?'neck':'jaw'
 if(kind!==paletteKind){
  paletteKind=kind
  areaTool=''
  if(kind)buildPalette(kind)
 }
 const jawTool=kind==='jaw'?areaTool:''
 const targets=kind==='joint'?jointKeys:kind==='neck'?otherRegions:null
 extras.forEach((k,i)=>{
  const button=$('extra'+i),tool=targets?.includes(k)?areaTool:''
  const marked=areaMarked(exam.get(k),tool)
  setDisabled(button,!!tool&&!extraOptions(k).includes(tool))
  button.classList.toggle('applied',marked)
  button.classList.toggle('on',!tool&&selected===k)
  pressed(button,tool?marked:selected===k)
 })
 if(targets){
  const count=targets.filter(k=>exam.rows.some(r=>r.key===k)).length
  putText($(kind+'Count'),count+' / '+targets.length+' z zapisom')
 }
 for(const button of $('mapTools').querySelectorAll('button')){
  const on=button.value===areaTool
  pressed(button,on)
  button.classList.toggle('on',on)
 }
 fields.forEach((key,i)=>{
  const blocked=!areaAllows(i,jawTool)
  const marked=areaMarked(exam.get(key),jawTool)
  const shape=$('shape'+i),button=$('area'+i)
  setDisabled(button,blocked)
  if(shape.getAttribute('aria-disabled')!==String(blocked))shape.setAttribute('aria-disabled',String(blocked))
  for(const node of [shape,button]){
   node.classList.toggle('applied',marked)
   pressed(node,jawTool?marked:selectedArea===i)
  }
 })
 if(mapMode){
  let scope=''
  if(targets){
   const valid=targets.filter(k=>extraOptions(k).includes(areaTool))
   scope=valid.length===targets.length?'vsa področja':valid.map(k=>k===regions[4]?'Primerjava obeh sklepov':k===septum?'Nosni pretin':k).join(' · ')
  }else scope=areaAllows(0,areaTool)&&areaAllows(2,areaTool)?'sinusa in čeljusti':areaAllows(0,areaTool)?'samo sinusa':'samo čeljusti'
  putText($('mapHint'),areaTool?areaTool+' · '+scope:'Izberi oznako ali klikni področje za podrobnosti.')
  setHidden($('stopAreaTool'),!areaTool)
 }
}
function buildPalette(kind){
 const panel=$('mapTools')
 panel.replaceChildren()
 const anchor=$(kind==='joint'?'jointButtons':kind==='neck'?'extraButtons':'mapAnchor')
 anchor.before($('mapAction'))
 const common=sinusTags.filter(t=>boneTags.includes(t))
 function group(title,color,items){
  const heading=document.createElement('span')
  heading.textContent=title
  heading.style.color=color
  panel.append(heading)
  for(const name of items){
   const b=document.createElement('button')
   b.type='button'
   b.value=name
   b.textContent=name||'Izberi področje'
   b.style.setProperty('--tone',color)
   b.onclick=()=>{areaTool=areaTool===name?'':name;syncAreaPalette()}
   panel.append(b)
  }
 }
 if(kind==='jaw'){
  group('Skupne oznake','#65e4cc',['',...common])
  group('Sinusa','#80c6ff',sinusTags.filter(t=>!common.includes(t)))
  group('Čeljustni kosti','#ffc076',boneTags.filter(t=>!common.includes(t)))
  return
 }
 const keys=kind==='joint'?jointKeys:otherRegions
 const labels=keys.map(extraOptions)
 const shared=[...new Set(labels.flat())].filter(t=>labels.filter(list=>list.includes(t)).length>1)
 if(kind==='joint'){
  group('Ocena','#65e4cc',['',...shared.filter(t=>exclusive.has(t))])
  group('Desni in levi TMS','#80c6ff',shared.filter(t=>!exclusive.has(t)))
  group('Primerjava','#ffc076',labels[2].filter(t=>!shared.includes(t)))
 }else{
  group('Skupne oznake','#65e4cc',['',...shared.filter(t=>!extraOptions(carotids[0]).includes(t)||exclusive.has(t))])
  const headings=['Nosni pretin','Nosna votlina','Vratna hrbtenica','Mehka tkiva vratu']
  headings.forEach((title,i)=>group(title,i<2?'#80c6ff':'#ffc076',labels[i].filter(t=>!shared.includes(t))))
  group('Karotidni regiji','#f8a6ac',extraOptions(carotids[0]).filter(t=>t!=='Ni ocenljivo'))
 }
}
function initAreaPalette(){
 $('stopAreaTool').onclick=()=>{areaTool='';syncAreaPalette()}
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&areaTool&&!e.defaultPrevented&&$('shade').hidden&&$('overview').hidden&&$('timing').hidden&&!document.querySelector('dialog[open]')){
   e.preventDefault()
   $('stopAreaTool').click()
  }
 })
}
function paintArea(i){
 const name=areaTool
 if(name&&paletteKind!=='jaw')return
 if(!name)return activeArea(i)
 if(examIdentity.locked||!areaAllows(i,name))return
 const r=exam.get(fields[i])
 const matching=r?.lesions?.filter(v=>v.density===name)||[]
 const removing=areaMarked(r,name)
 const density=findingCatalog.densities.includes(name)
 if(matching.length>1){
  activeArea(i)
  putText($('mapHint'),fields[i]+' · Več enakih sprememb. Odstrani posamezno spremembo v podrobnostih.')
  $('bones').scrollIntoView?.({block:'center'})
  return
 }
 if(!confirmAreaChange(r,name,matching))return
 // The write renders the selected area once, with its final values.
 $('region').value=fields[i]
 prepareSelection('')
 if(density&&matching.length){
  exam.removeLesion(key(),r.lesions.indexOf(matching[0]),name)
  render()
 }else if(density&&!removing){
  if(!addBoneFinding(name,false)){render();return}
 }else applyOption(name)
 const applied=areaMarked(record(),name)
 if(applied!==removing)putText($('mapHint'),fields[i]+' · '+name+(applied?' · oznaka dodana':' · oznaka odstranjena'))
}

function confirmAreaChange(r,name,matching=[]){
 if(!r)return true
 const reset=exclusive.has(name)&&!r.tags.includes(name)
 const lostSite=Object.keys(r.sinusSites||{}).some(tag=>tag===name||
  (sinusShades.has(name)&&sinusShades.has(tag)))
 const lostFinding=reset&&(r.lesions?.length||r.tags.some(t=>!exclusive.has(t)))
 const lostDetails=matching.some(v=>Object.keys(v).length>1)
 return !(lostSite||lostFinding||lostDetails)||
  confirm(r.key+' · Odstranim dosedanje ugotovitve ali podrobnosti, ki jih ta sprememba nadomesti?')
}
function toggleOption(name){
 if(examIdentity.locked||multiActive)return
 if(part()>=0&&!confirmAreaChange(record(),name))return
 applyOption(name)
}
function applyOption(name){
 if(multiActive)return
 if(tooth){setBrush(-1);changeTooth(choices.indexOf(name));return}
 const active=record()?.tags||[],k=key()
 const single=findingCatalog.singleChoice(k)
 if(active.includes(name))return update(active.filter(x=>x!==name))
 const conflictRow=exam.rows.find(row=>findingCatalog.clashes(k,name,row))
 if(conflictRow){
  const message=k+' · oznaka »'+name+'« ni dodana. Najprej preveri vnos za '+conflictRow.key+'.'
  putText($('conflict'),message)
  putText($('mapHint'),message)
  return false
 }
 putText($('conflict'),'')
 if(exclusive.has(name)&&record()?.lesions?.length){
  exam.save(k,tooth,{tags:[name],lesions:[]})
  return render()
 }
 if(single||exclusive.has(name))return update([name])
 update([...active.filter(x=>!exclusive.has(x)&&!(sinusShades.has(name)&&sinusShades.has(x))),name])
}
let optionsKey=''
function options(){
 const r=record(),active=r?.tags||[],box=$('options')
 const k=tooth?(isMilk(tooth)?'milk':'tooth'):key()
 const optionSignature=part()>=2?k+'|'+findingCatalog.densities.filter(x=>active.includes(x)).join('|'):k
 if(optionSignature!==optionsKey){
  optionsKey=optionSignature
  const list=statusOptions(k,!!tooth,active)
  box.replaceChildren(...list.map((name,i)=>{
   const btn=document.createElement('button')
   if(!allowedOnTooth(tooth,i))return null
   btn.textContent=name
   if(tooth){
    if(i>=3)btn.dataset.surface=i
    btn.dataset.code=codes[i]
    btn.style.setProperty('--ink',colors[i])
   }
   btn.onclick=()=>toggleOption(name)
   return btn
  }).filter(Boolean))
 }
 for(const btn of box.children){
  const checked=active.includes(btn.textContent)
  pressed(btn,checked)
  btn.classList.toggle('on',checked)
 }
 putText($('saved'),r?'Vpisano v izvid':'Brez vnosa')
 setHidden($('erase'),!r)
}
function approvePairs(messages){
 return !messages.length||confirm(messages.join('\n')+'\n\nČe gre za ločeni najdbi, ju pojasni v opombi. Ohranim kombinacijo?')
}
function changeTooth(id,fast=false,advanced=false){
 if(examIdentity.locked||multiActive)return false
 const t=tooth,r=record(),tags=r?.tags||[],name=choices[id],remove=!advanced&&tags.includes(name)
 const msg=s=>{ $('action').textContent='Zob '+t+' · '+s;$('conflict').textContent=$('action').textContent }
 if(!remove&&!allowedOnTooth(t,id))return msg('Izbrana oznaka ni na voljo za mlečni zob.')
 let next=remove?tags.filter(x=>x!==name):tags.includes(name)?[...tags]:[...tags,name]
 if(!fast&&!remove){
  if(id===0||id===2){
   if(tags.length&&!confirm('Zob '+t+' – zamenjam obstoječe oznake in njihove podrobnosti z »'+name+'«?'))return
   next=[name]
  }else if(tags.some(x=>x===choices[0]||x===choices[2])){
   if(!confirm('Zob '+t+' – zamenjam prejšnjo oceno z »'+name+'«?'))return
   next=[name]
  }
 }
 if(!remove){
  const error=toothEditIssue(exam.rows,t,next,r)
  if(error)return msg(error)
  if(!approvePairs(newPairWarnings(t,next,r)))return false
 }
 if(remove&&Object.keys(r?.details?.[id]||{}).length&&!confirm('Zob '+t+' – odstranim »'+name+'« in vnesene podrobnosti?'))return
 $('conflict').textContent=''
 if(advanced&&id>=3){
  const editor=id<=4?window.editCrown:window.editFinding
  const opened=editor?.(id,'sides',(v,secondary)=>{
   update(next,undefined,[id,v,secondary])
   $('action').textContent='Zob '+t+' · '+name+' · shranjeno'
  })
  if(opened)return true
  return msg('Za podrobnosti uporabi obrazec.')
 }
 update(next)
 $('action').textContent='Zob '+t+' · '+(remove?'odstranjeno':'dodano')+' · '+name+(brush>=0?'  /  Orodje: '+choices[brush]:'')
 return true
}
