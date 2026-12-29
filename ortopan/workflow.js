// Shared status checks for the chart, detailed editor and export.
function incompatible(a,b){
 if(a===b)return false
 if([a,b].some(i=>i===0||i===2))return true
 if([a,b].includes(1))return ![a,b].includes(6)
 if([a,b].includes(6))return true
 if([a,b].includes(7))return ![a,b].includes(5)
 return false
}
function conflict(t,ids,relation){
 for(const i of ids){
  if(relation&&[1,6,7].includes(i))return 'Obstaja zapis o koreninah. Najprej preveri razmerje do '+(+t<30?'sinusa.':'kanala.')
  for(const j of ids)if(incompatible(i,j))return 'Oznaki »'+choices[i]+'« in »'+choices[j]+'« se izključujeta. Najprej odstrani napačno oznako.'
 }
 return ''
}
let brush=-1,detailOnNext=false
function setBrush(i){
 brush=i
 detailOnNext=false
 if(multiActive)syncMultiControls()
 for(const btn of $('brushes').querySelectorAll('button')) {
  const active=+btn.dataset.id===i
  btn.classList.toggle('on',active)
  btn.setAttribute('aria-pressed',String(active))
 }
 $('action').textContent=i<0?'Izberi oznako ali zob. Za več zob uporabi Ctrl + klik, ⌘ + klik ali gumb »Več zob«.':'Označuješ • '+choices[i]+'. Ponovni dotik odstrani oznako.'
 $('grid').classList.toggle('painting',i>=0)
}
// The side panel shares the original form controls and their validation.
let structureFocus=''
function syncStructureTools(){
 const rail=$('toolRail'),panel=$('structureTools'),area=part()
 if($('jawBlock').hidden){
  $('brushes').hidden=panel.hidden=true
  rail.classList.add('structure')
  putText($('railHeading'),'Oznake')
  return
 }
 const active=!tooth&&key()!==regions[0]&&key()!==regions[6]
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
   panel.querySelector('button:not(:disabled)')?.focus({preventScroll:true})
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
 for(const button of panel.querySelectorAll('[data-option]')){
  const source=tags[button.dataset.option],on=source.classList.contains('on')
  pressed(button,on)
  button.classList.toggle('on',on)
  if(button.firstChild.textContent==='○'||button.firstChild.textContent==='●')
   button.firstChild.textContent=on?'●':'○'
 }
 for(const group of panel.querySelectorAll('[data-landmark]'))group.sync()
}

function setupWorkflow(){
 const groups={0:'Osnovni status',3:'Konservativa',5:'Protetika',8:'Endodontija',10:'Parodontologija',12:'Druge ugotovitve'}
 const symbols={
  0:'M4 12L10 18L20 6',
  1:'M6 6L18 18M18 6L6 18',
  2:'M4 20L20 4',
  3:'M12 4C3-1 1 7 4 12C6 15 5 22 8 22S9 13 12 13S13 22 16 22S18 15 20 12C23 5 20 0 12 4ZM14 7a2 2 0 1 1 4 0a2 2 0 1 1-4 0',
  4:'M12 4C3-1 1 7 4 12C6 15 5 22 8 22S9 13 12 13S13 22 16 22S18 15 20 12C23 5 20 0 12 4ZM7 3L9 9H15L17 3',
  5:'M3 6L7 10L12 4L17 10L21 6L19 17H5ZM6 20H18',
  6:'M2 8Q6 3 10 8H14Q18 3 22 8V16H2ZM8 10V16M16 10V16',
  7:'M5 3H19V8H5ZM8 8L10 21H14L16 8M7 13L17 11M8 17L16 15',
  8:'M12 4C3-1 1 7 4 12C6 15 5 22 8 22S9 13 12 13S13 22 16 22S18 15 20 12C23 5 20 0 12 4ZM8 6L12 10L16 6M12 10V13',
  9:'M12 4C3-1 1 7 4 12C6 15 5 22 8 22S9 13 12 13S13 22 16 22S18 15 20 12C23 5 20 0 12 4ZM12 19a3 3 0 1 1 6 0a3 3 0 1 1-6 0',
  10:'M3 9L8 12L12 9L16 12L21 9V19H3ZM6 15h1M13 16h1M17 14h1',
  11:'M5 20L12 7L19 20M12 3V7M10 17H14',
  12:'M12 4C3-1 1 7 4 12C6 15 5 22 8 22S9 13 12 13S13 22 16 22S18 15 20 12C23 5 20 0 12 4Z',
  13:'M5 4H19L15 9L13 19Q12 23 11 19L9 9Z',
  14:'M4 5H20L16 12Q10 10 14 16L12 21Z',
  15:'M12 4C3-1 1 7 4 12C6 15 5 22 8 22S9 13 12 13S13 22 16 22S18 15 20 12C23 5 20 0 12 4ZM13 3L10 8L14 9L11 14',
  16:'M3 16L6 12L9 16L13 10L17 14L21 11V19H3Z',
 }
 function symbol(path){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 24 24')
  svg.setAttribute('aria-hidden','true')
  const line=document.createElementNS(svg.namespaceURI,'path')
  line.setAttribute('d',path)
  svg.append(line)
  return svg
 }
 $('toolRail').querySelector('h2').prepend(symbol('M4 5H20M4 12H20M4 19H20M8 3V7M16 10V14M10 17V21'))
 for(const [id,path] of Object.entries({
  teethTab:'M12 4C3-1 1 7 4 12C6 15 5 22 8 22S9 13 12 13S13 22 16 22S18 15 20 12C23 5 20 0 12 4Z',
  areaTab:'M3 5L6 4L8 14Q12 18 16 14L18 4L21 5L19 17Q12 24 5 17Z',
  showJoints:'M4 20L5 12Q5 8 9 9L12 11Q16 14 12 16L11 21M3 5Q8 1 15 7L21 9',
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
  if(i>=3)btn.dataset.surface=i
  btn.textContent=i<0?'Izberi zob':choices[i]
  btn.title=btn.textContent
  btn.setAttribute('aria-label',btn.textContent)
  btn.style.setProperty('--mark',tone)
  btn.prepend(symbol(i<0?'M4 3L20 12L13 14L10 21Z':symbols[i]))
  btn.onclick=()=>setBrush(i===brush?-1:i)
  $('brushes').append(btn)
 }
 setBrush(-1)
 setupMulti()
 syncDentition()
 setupTimer()
}
// Selection is transient. Only a confirmed batch enters the examination history.
const multiTeeth=new Set(),multiNodes=new Map()
let multiActive=false
function clearMulti(){
 if(!multiActive)return
 multiActive=false
 multiTeeth.clear()
 syncMulti()
}
function paintMulti(t){
 const picked=multiTeeth.has(t)
 for(const el of [multiNodes.get(t),...(jawTargets.get('tooth'+t)||[])]){
  if(!el)continue
  el.classList.toggle('picked',picked)
  if(multiActive)pressed(el,picked)
  else if(el.dataset.tooth)pressed(el,t===tooth)
  else el.removeAttribute('aria-pressed')
 }
}
// Pair the grid with the indexed SVG targets on entry and after a redraw.
function syncMulti(){
 $('multiBar').hidden=!multiActive
 $('formBox').hidden=multiActive
 pressed($('multiToggle'),multiActive)
 if(multiActive){
  multiNodes.clear()
  for(const id of ['grid','milkGrid']){
   for(const el of $(id).children)multiNodes.set(el.dataset.tooth,el)
  }
 }
 for(const t of multiNodes.keys())paintMulti(t)
 if(!multiActive){multiNodes.clear();return}
 syncMultiControls()
}
function syncMultiControls(){
 $('multiProblem').hidden=true
 $('multiTool').value=String(brush)
 $('multiCount').textContent='Izbor ('+multiTeeth.size+')'
 $('multiNumbers').textContent=multiTeeth.size?[...multiTeeth].sort().join(', '):'Klikni ali tapni zobe'
 $('multiApply').disabled=!multiTeeth.size||brush<0
}
function applyMulti(){
 if(!multiActive||examIdentity.locked||!multiTeeth.size||brush<0)return
 const name=choices[brush],updates=[],errors=[]
 const available=new Set(activeTeeth()),byTooth=new Map(rows.map(r=>[r.t,r]))
 for(const t of multiTeeth){
  const r=byTooth.get(t)
  if(r?.tags.includes(name))continue
  const tags=[...(r?.tags||[]),name]
  const reason=!available.has(t)?'Zob ni več prikazan.':
   isMilk(t)&&[6,7,10,12].includes(brush)?'Oznaka ni na voljo za mlečni zob.':
   conflict(t,tags.map(tag=>choices.indexOf(tag)),related(t)?.landmarks?.[t[1]])||newDevelopmentError(t,tags,r?.dev,r)
  if(reason)errors.push('Zob '+t+' · '+reason)
  else updates.push({r,t,tags})
 }
 if(errors.length||!updates.length){
  $('multiProblem').textContent=errors.length?'Brez sprememb. '+errors.join(' '):'Vsi izbrani zobje že imajo to oznako.'
  $('multiProblem').hidden=false
  return
 }
 for(const {r,t,tags} of updates){
  if(r)r.tags=tags
  else rows.push({key:t,t,n:'',tags,landmarks:{}})
 }
 const changed=updates.map(u=>u.t).sort().join(', ')
 clearMulti()
 setBrush(-1)
 render()
 $('action').textContent=name+' · dodano na zobeh '+changed
}
function cancelMulti(){
 clearMulti()
 setBrush(-1)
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
  if($('dentition').hidden||!$('structureTools').hidden)$('teethTab').click()
  const t=el.dataset.tooth||el.dataset.jump.slice(5)
  multiActive=true
  detailOnNext=false
  if(!multiTeeth.delete(t))multiTeeth.add(t)
  if(!multiNodes.size)syncMulti()
  else {paintMulti(t);syncMultiControls()}
 }
 for(const id of ['grid','milkGrid','jawView']){
  $(id).addEventListener('click',pick,true)
  $(id).addEventListener('keydown',e=>{
   if(e.key==='Enter'||e.key===' ')pick(e)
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

function gridClick(t){
 if(brush<0)return select(tooth===t?'':t)
 if(detailOnNext){
  detailOnNext=false
  const id=brush
  setBrush(-1)
  select(t)
  changeTooth(id,false,true)
  return
 }
 select(t,brush)
}
function changeTooth(id,fast=false,advanced=false){
 if(examIdentity.locked||multiActive)return false
 const t=tooth,r=record(),tags=r?.tags||[],name=choices[id],remove=!advanced&&tags.includes(name)
 const msg=s=>{ $('action').textContent='Zob '+t+' · '+s;$('conflict').textContent=$('action').textContent }
 if(isMilk(t)&&[6,7,10,12].includes(id))return msg('Izbrana oznaka ni na voljo za mlečni zob.')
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
  const error=conflict(t,next.map(x=>choices.indexOf(x)),related(t)?.landmarks?.[t[1]])||newDevelopmentError(t,next,r?.dev,r)
  if(error)return msg(error)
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
const sections=['Kakovost posnetka','Zobni status','Periapikalna področja','Alveolarna kost','Maksilarna sinusa','Mandibularna kanala','Foramina mentalia','Čeljustni kosti','Čeljustna sklepa','Druge radiološke ugotovitve','Nosni pretin in nosna votlina','Vratna hrbtenica in mehka tkiva','Karotidni regiji']
const confirmed=new Set()
let fingerprints=[]
function scopeData(data){
 const out=sections.map(()=>[])
 for(const r of data){
  const a=r.landmarks||{},i=fields.indexOf(r.key)
  if(r.t){
   out[1].push(r)
   if(out.length>13){
    if(isMilk(r.t)){if(mode()!=='Mlečna')out[13].push(r);out[16].push(r)}
    else {if(mode()==='Mlečna')out[13].push(r);out[14].push(r);out[15].push(r)}
    out[17].push(r)
   }
   if(r.tags.some(x=>[1,2,6,7,8,9,13].includes(choices.indexOf(x))))out[2].push(r)
   if(r.tags.some(x=>[7,10,11,16].includes(choices.indexOf(x))))out[3].push(r)
  }else if(r.key===growthKey){out[9].push(r);out[17]?.push(r)
  }else if(i>=0){
   if(r.tags.length||r.n.trim()||r.lesions?.length)out[i<2?4:7].push([r.key,r.tags,r.n,r.lesions,r.sinusSites])
   if(i<2&&Object.keys(a).length)out[4].push([i,a])
   if(jawSide(i)){
    const {fm,site,height,...canal}=a
    if(fm||site||height)out[6].push([i,fm,site,height])
    if(Object.keys(canal).length)out[5].push([i,canal])
   }
  }else{
   const j=jointKeys.includes(r.key)?8:otherRegions.includes(r.key)?10+Math.floor(otherRegions.indexOf(r.key)/2):[9,0,3,4,8,7,-1][regions.indexOf(r.key)]
   if(j>=0)out[j].push(r)
  }
 }
 return out.map(x=>JSON.stringify(x))
}
function gaps(){
 const byKey=new Map(rows.map(r=>[r.key,r]))
 const filled=k=>byKey.get(k)?.lesions?.length||byKey.get(k)?.tags.length||byKey.get(k)?.n.trim()
 const absent=keys=>keys.filter(k=>!filled(k))
 const both=(all,keys)=>byKey.get(all)?.tags.length?[]:absent(keys)
 const unchecked=t=>!byKey.get(t)?.tags.length&&!hasDevelopment(byKey.get(t)?.dev)
 const missingMilk=visibleMilk().filter(unchecked)
 const incomplete=(mode()==='Mlečna'?primary:teeth).filter(unchecked)
 const mandible=[fields[5],fields[7]]
 const marks=k=>byKey.get(k)?.landmarks||{}
 // Only a bilateral assessment covers both sides. Asymmetry alone is comparative.
 const jointAssessment=byKey.get(regions[4])?.tags.some(x=>x==='Brez posebnosti'||x==='Ni ocenljivo')
 return [
  absent([regions[1]]),incomplete,
  incomplete.length||missingMilk.length?['zobni status']:[],absent([regions[2]]),both(regions[3],fields.slice(0,2)),
  mandible.filter(k=>!marks(k).canal),
  mandible.filter(k=>!marks(k).fm&&!marks(k).site),
  both(regions[5],fields.slice(2)),jointAssessment?[]:absent(jointNames),rows.length?[]:['prvi vnos'],
  ...[0,2,4].map(i=>absent(otherRegions.slice(i,i+2))),mode()==='Mlečna'?[]:missingMilk,[],[],[],[]
 ]
}
function setupReview(){
 $('bar').max=sections.length
 sections.forEach((s,i)=>{
  const label=document.createElement('label')
  const box=document.createElement('input'),state=document.createElement('small')
  box.type='checkbox';box.id='review'+i
  box.onchange=()=>{
   if(box.checked&&!gaps()[i].length)confirmed.add(i);else confirmed.delete(i)
   syncReview();remember()
   if(window.invalidatePDF)window.invalidatePDF()
  }
  state.id='progress'+i
  label.append(box,i===1&&childMode()?(mode()==='Mlečna'?'Status mlečnih zob':'Stalni zobje in zametki'):s,state)
  $('checklist').append(label)
 })
}
// The same checks cover inline edits, dialogs and recovered sessions.
function detailProblems(id,v){
 const errors=[]
 if(id===4){
  const used=new Set()
  for(const edge of [v,...v.edges||[]]){
   if(edge.place?.length&&!['Previs','Robna špranja','Fraktura zalivke'].includes(edge.margin))
    errors.push('Izberi spremembo roba ali počisti njene ploskve.')
   const outside=v.sides?.length&&edge.place?.filter(s=>!v.sides.includes(s))
   if(outside?.length)errors.push((edge.margin||'Sprememba roba')+' · '+outside.join('')+' ni med ploskvami zalivke '+v.sides.join('')+'. Preveri obe oznaki.')
   if(edge.margin&&used.has(edge.margin))errors.push('Za isto spremembo označi ploskve skupaj.')
   used.add(edge.margin)
  }
 }
 if(id===8){
  for(const c of v.channels||[]){
   const length=v['len'+c],hom=v['hom'+c]
   const conflict=!compatibleLengths(v.lenSkupaj,length)||
    (v.homSkupaj&&hom&&v.homSkupaj!==hom)||
    (v.lenSkupaj==='Brez vidne polnitve'&&hom)||(v.homSkupaj&&length==='Brez vidne polnitve')
   if(conflict)errors.push('Skupna ocena se razlikuje od ocene za '+canalName(c)+'. Popravi ali počisti skupno oceno.')
  }
 }
 return errors
}
function confirmHiddenDetails(t,id,old,next){
 if(id!==8&&id!==10)return true
 const allowed=new Set(detailFields(t,id,next).map(f=>f.key))
 const lost=detailFields(t,id,old).filter(f=>old[f.key]?.length&&!allowed.has(f.key))
 return !lost.length||confirm('Zob '+t+' · Odstranim tudi povezane podatke?\n'+lost.map(f=>f.title+' – '+old[f.key]).join('\n'))
}
function warningsFor(data){
 const warn=[],errors=[]
 for(const r of data)for(const [n,v] of (r.lesions||[]).entries()){
  if(!validMeasure(v.width)||!validMeasure(v.height))errors.push(r.key+' · sprememba '+(n+1)+' – vnesi pozitivno mero v mm ali pusti prazno.')
 }
 for(const r of data.filter(r=>r.t)){
  const ids=r.tags.map(x=>choices.indexOf(x)),t=r.t
  if(r.dev&&!hasDevelopment(r.dev))errors.push('Zob '+t+' · razvojna ocena je prazna.')
  devWarnings(r,errors,warn)
  const rel=isMilk(t)?null:data.find(x=>x.key===fields[sideIndex[t[0]]])?.landmarks?.[t[1]]
  const err=conflict(t,ids,rel)
  if(err)errors.push('Zob '+t+' · '+err)
  if(ids.includes(7)&&ids.includes(5)&&r.details?.[7]?.prost==='Brez nadgradnje')warn.push('Regija '+t+' · preveri prevleko ob implantatu brez nadgradnje.')
  const bone=r.details?.[10]
  if(bone?.shape==='Horizontalna'&&bone.defect&&bone.defect!=='Ni ocenljivo')warn.push('Zob '+t+' · preveri horizontalni vzorec ob vpisanem vertikalnem defektu.')
  if(bone?.defect&&bone.defect!=='Ni ocenljivo'&&[['mes','Mezialno'],['dist','Distalno']].some(([k,s])=>bone[k]==='0 %'&&[s,'Obojestransko'].includes(bone.defect)))warn.push('Zob '+t+' · preveri vertikalni defekt na strani z oceno 0 %.')
  if(bone?.mes==='0 %'&&bone.dist==='0 %')warn.push('Zob '+t+' · označena je izguba kosti, obe oceni pa sta 0 %. Preveri vnos.')
  for(const id of [4,8])if(r.details?.[id]){
   for(const issue of detailProblems(id,r.details[id]))errors.push('Zob '+t+' · '+issue)
  }
  if(r.details?.[3]?.type==='Sekundarni'&&!ids.includes(4)&&!ids.includes(5))
   warn.push('Zob '+t+' · sum na sekundarni karies brez oznake zalivke ali prevleke. Preveri vnos.')
  const v=r.details?.[8]||{}
  if(ids.includes(8)&&(v.channels?.length?v.channels.some(c=>!v['len'+c]):!v.lenSkupaj))warn.push('Zob '+t+' · manjka ocena dolžine polnitve.')
  if(ids.includes(9)&&!r.details?.[9]?.diam)warn.push('Zob '+t+' · manjka ocena premera periapikalne spremembe.')
 }
 for(const [k,parts] of [[regions[4],jointNames],[regions[3],fields.slice(0,2)],[regions[5],fields.slice(2)]]){
  const general=data.find(r=>r.key===k)?.tags[0]
  if(general&&exclusive.has(general)&&data.some(r=>parts.includes(r.key)&&(r.lesions?.length||r.tags.some(x=>x!==general))))warn.push(k+' · primerjaj splošno oceno in posamezna področja.')
 }
 if(data.some(r=>r.key===regions[2]&&r.tags.includes(choices[0]))&&data.some(r=>r.tags.includes(choices[10])||r.tags.includes(choices[11])))warn.push('Preveri splošno oceno alveolarne kosti in označeno izgubo kosti.')
 if(data.some(r=>r.key===regions[6]&&/brez posebnosti|brez sprememb/i.test(r.n))&&data.some(r=>r.lesions?.length||r.key===regions[2]&&r.tags[0]?.includes('izguba kosti')||r.tags.some(x=>[3,9,10,14,15].includes(choices.indexOf(x)))))warn.push('Primerjaj zaključek z označenimi spremembami.')
 return {warn,errors}
}
function syncReview(toothNoteOnly=false){
 const next=scopeData(rows)
 // Editing an existing tooth note preserves completeness and warnings.
 if(toothNoteOnly && next.every((sig,i)=>sig===fingerprints[i]||!confirmed.has(i))){
  fingerprints=next
  return
 }
 const missing=gaps()
 next.forEach((sig,i)=>{
  if(missing[i].length||sig!==fingerprints[i])confirmed.delete(i)
  const done=confirmed.has(i),state=$('progress'+i)
  $('review'+i).checked=done
  const box=$('review'+i),locked=missing[i].length>0
  if(box.disabled!==locked)box.disabled=locked
  const total=i===13?visibleMilk().length:mode()==='Mlečna'?20:32
  const label=locked?(i===1||i===13?(total-missing[i].length)+'/'+total+' · manjka '+missing[i].slice(0,4).join(', ')+(missing[i].length>4?' …':''):'Manjka · '+missing[i].join(', ')):done?'Pregledano':sig==='[]'?'Nepotrjeno':'V obdelavi'
  if(state.textContent===label)return
  state.textContent=label
  state.className=done?'done':sig==='[]'?'':'warn'
 })
 fingerprints=next
 putText($('reviewCount'),confirmed.size+' / '+sections.length)
 if($('bar').value!==confirmed.size)$('bar').value=confirmed.size
 const {warn,errors}=warningsFor(rows)
 const total=mode()==='Mlečna'?primary.length:teeth.length+visibleMilk().length
 putText($('teethDone'),(total-missing[1].length-missing[13].length)+'/'+total)
 putText($('checksDone'),confirmed.size+'/'+sections.length)
 $('smallProgress').max=sections.length
 $('smallProgress').value=confirmed.size
 putText($('entryTotal'),String(rows.length))
 putText($('issueTotal'),String(errors.length+warn.length))
 $('jumpIssues').disabled=!(errors.length+warn.length)
 const message=[...errors,...warn].join('\n')
 if($('issues').textContent!==message){
  $('issues').textContent=message
  $('issues').hidden=!message
 }
}
function chartDifferences(){
 const byKey=new Map(rows.map(r=>[r.key,r])),changed=[]
 for(const [grid,keys] of [[$('grid'),teeth],[$('milkGrid'),visibleMilk()]]){
  keys.forEach((t,i)=>{
   const b=grid.children[i],r=byKey.get(t)
   const relation=!isMilk(t)&&+t[1]>=4?byKey.get(fields[sideIndex[t[0]]])?.landmarks?.[t[1]]:null
   if(b?.dataset.tooth!==t||b.dataset.marks!==chartMarks(t,r,relation).join(',')||
      b.dataset.detail!==JSON.stringify([r?.details,r?.dev,mode()]))changed.push(t)
  })
 }
 return changed
}
function checkExport(notify=message=>alert(message),approve){
 const {warn,errors}=warningsFor(rows)
 if(errors.length){notify(errors.join('\n'));return false}
 const changed=chartDifferences()
 if(changed.length)warn.push('Preveri neskladje med oznakami na shemi in vnosi – '+changed.join(', ')+'.')
 const stored=rows.find(r=>r.key===regions[6])?.n
 const manual=textMode&&written
 const conclusion=manual?$('draft').value.split(/^\s*Zaključek\s*:?\s*$/im)[1]:stored
 if(manual&&stored&&!conclusion?.trim())warn.push('V ročnem izvidu preveri, ali je zaključek še vključen.')
 if(conclusion)warn.push(...conclusionIssues(narrative.proposal(),conclusion))
 const missing=sections.filter((s,i)=>!confirmed.has(i))
 if(missing.length)warn.unshift('Nepotrjena področja – '+missing.join(', ')+'.')
 if(textMode&&written&&$('draft').value!==narrative()){
  warn.push('Ročno urejen izvid. Preveri ujemanje s shemo, stran telesa in morebitna zanikanja.')
  const terms=s=>s.toLowerCase().split(/[^a-zčšž]+/).filter(t=>/^(lev|desn|odsot|prisot|mezial|distal|palatinal|bukal|lingval|vidn|nakaz|sum|možn|verjetn|nejas|neocen)|^(brez|ni|niso|ne|nista|negre)$/.test(t)).join('|')
  if(terms($('draft').value)!==terms(narrative()))warn.push('Spremenjeni so izrazi za lego, prisotnost ali negotovost ugotovitve.')
  const numbers=s=>(s.match(/\d+(?:[.,]\d+)?/g)||[]).join('|')
  if(numbers($('draft').value)!==numbers(narrative()))warn.push('Številke ali meritve v urejenem besedilu se razlikujejo od vnosov. Primerjaj izvid in shemo.')
 }
 if(missing.length)warn.unshift('Izvoz bo označen kot OSNUTEK.')
 if(approve&&warn.length)return approve(warn,missing.length>0)
 return !warn.length||confirm(warn.join('\n')+'\n\nKljub opozorilom nadaljujem z izvozom?')
}

let clock=null,started=0,elapsed=0
function showTimer(){
 const s=Math.floor((elapsed+(clock===null?0:performance.now()-started))/1000)
 $('elapsed').textContent=[Math.floor(s/60),s%60].map(x=>String(x).padStart(2,'0')).join(':')
}
function closeWatch(){
 $('timing').hidden=true
 $('watchToggle').setAttribute('aria-expanded','false')
}
function watchState(){
 const running=clock!==null
 $('watchToggle').classList.toggle('running',running)
 $('watchToggle').setAttribute('aria-label',running?'Štoparica – merjenje poteka':'Štoparica')
 $('watchStatus').textContent=running?'Merjenje poteka':elapsed?'Merjenje ustavljeno':'Minute in sekunde'
 showTimer()
}
function resetTimer(){
 clearInterval(clock);clock=null;elapsed=0
 $('timerBtn').textContent='Začni merjenje';$('timerReset').hidden=true
 watchState()
}
function setupTimer(){
 const toggle=$('watchToggle'),box=$('watch')
 toggle.onclick=()=>{
  if(!$('timing').hidden)return closeWatch()
  watchState()
  $('timing').hidden=false
  toggle.setAttribute('aria-expanded','true')
 }
 $('watchClose').onclick=()=>{closeWatch();toggle.focus()}
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!$('timing').hidden){event.preventDefault();closeWatch();toggle.focus()}
 })
 for(const type of ['click','focusin'])document.addEventListener(type,event=>{
  if(!$('timing').hidden&&!box.contains(event.target))closeWatch()
 })

 $('timerReset').onclick=resetTimer
 $('timerBtn').onclick=()=>{
  if(clock===null){
   started=performance.now();clock=setInterval(showTimer,500)
   $('timerBtn').textContent='Ustavi merjenje';$('timerReset').hidden=false
  }else{
   elapsed+=performance.now()-started;clearInterval(clock);clock=null
   $('timerBtn').textContent='Nadaljuj merjenje'
  }
  watchState()
 }
}

// Additional regions use the same record structure and reset/export lifecycle.
const jointTags=['Sploščitev','Osteofit','Erozija','Subhondralna skleroza','Spremenjena oblika','Prekinitev kortikale']
const jointText=['sploščitev sklepne površine','osteofit','erozija sklepne površine','subhondralna skleroza','spremenjena oblika kondila','prekinitev kortikale']
const septum='Nosni pretin (septum nasale)'
const jointNames=['Desni TMS','Levi TMS']
const carotids=['Desna karotidna regija','Leva karotidna regija']
const otherRegions=[septum,'Nosna votlina','Vratna hrbtenica','Mehka tkiva vratu',...carotids]
const jointKeys=[...jointNames,'Čeljustna sklepa']
const extras=[...otherRegions,...jointKeys]
const extraTags=[
 ['Odklon v desno','Odklon v levo','Odklon v obliki črke S'],
 ['Asimetrija','Zasenčitev desno','Zasenčitev levo','Radiopačna sprememba'],
 ['Osteofiti','Skleroza','Nepravilna kontura','Radiopačna sprememba'],
 ['Kalcinacije desno','Kalcinacije levo','Druga radiopačna sprememba'],
 ...carotids.map(()=>['Vidna kalcinacija','Sum na kalcinacijo']),
 jointTags,jointTags,['Asimetrija kondilov']
]
const extraHeading=['Nosni pretin in nosna votlina','Vratna hrbtenica in mehka tkiva','Karotidni regiji']
function extraOptions(k){
 const i=extras.indexOf(k)
 if(i<0)return null
 const normal=i===4||i===5?'Brez vidnih kalcinacij':'Brez posebnosti'
 return [normal,'Ni ocenljivo',...extraTags[i]]
}
function extraNarrative(r){
 const i=extras.indexOf(r.key),tags=r.tags,out=[]
 const label=['Nosni pretin','Nosna votlina','Prikazani del vratne hrbtenice','Mehka tkiva vratu',...carotids,...jointNames,'Oba TMS'][i]
 const normal=['Nosni pretin je v prikazanem delu brez vidnih posebnosti','Nosna votlina je v prikazanem delu brez vidnih posebnosti','Prikazani del vratne hrbtenice je brez vidnih posebnosti','Prikazana mehka tkiva vratu so brez vidnih posebnosti']
 const side=[4,6].includes(i)?'desno':'levo'
 if(tags.includes('Ni ocenljivo'))out.push(label+' – ocena ni mogoča')
 else if(i===4||i===5){
  const prefix='V projekciji karotidne bifurkacije '+side
  if(tags.length)out.push(prefix+({'Vidna kalcinacija':' je vidna kalcinacija','Sum na kalcinacijo':' je prisoten sum na kalcinacijo','Brez vidnih kalcinacij':' ni vidnih kalcinacij'})[tags[0]])
 }else if(tags.includes('Brez posebnosti')){
  out.push(normal[i]||(i===8?'Levi in desni TMS sta brez posebnosti':'Kostne strukture '+(i===6?'desnega':'levega')+' čeljustnega sklepa so brez vidnih posebnosti'))
 }else if(i===0&&tags.length){
  out.push('Nosni pretin '+['je odklonjen v desno','je odklonjen v levo','ima odklon v obliki črke S'][extraTags[0].indexOf(tags[0])])
 }else if(i===8&&tags.length)out.push('Vidna je asimetrija mandibularnih kondilov')
 else if(tags.length){
  const place=i===1?'V nosni votlini':i===2?'Na prikazanem delu vratne hrbtenice':i===3?'V mehkih tkivih vratu':'Na '+(i===6?'desnem':'levem')+' mandibularnem kondilu'
  const findings=tags.map(t=>jointTags.includes(t)?jointText[jointTags.indexOf(t)]:t.toLowerCase())
  const list=findings.length===1?findings[0]:findings.slice(0,-1).join(', ')+' in '+findings.at(-1)
  const verb=tags[0]==='Osteofit'?'je viden ':tags[0]==='Osteofiti'?'so vidni ':tags[0].startsWith('Kalcinacije')?'so vidne ':'je vidna '
  out.push(place+' '+(tags.length>1?'so opisane spremembe – ':verb)+list)
 }
 if(r.n.trim())out.push((tags.length?'':label+' – ')+r.n.trim())
 return out.map(s=>/[.!?…]$/.test(s)?s:s+'.').join(' ')
}
let lastJoint=jointNames[0]
function chooseRegion(k){$('region').value=k;select('')}
function setupExtraRegions(){
 for(const [keys,holder] of [[otherRegions,'extraButtons'],[jointKeys,'jointButtons']]){
  for(const k of keys){
   if(k!==regions[4])$('region').add(new Option(k,k))
   const b=document.createElement('button')
   b.id='extra'+extras.indexOf(k)
   const title=document.createElement('span')
   title.textContent=k===regions[4]?'Primerjava obeh sklepov':k
   b.append(title,document.createElement('small'))
   b.onclick=()=>extraTarget(k)
   $(holder).append(b)
  }
 }
 $('showJoints').onclick=()=>openMap(lastJoint)
 $('showNeck').onclick=()=>openMap(septum)
}
// Fixed geometry only. User-entered notes and measurements use textContent.
function sketchPath(d,stroke,width=1.5,fill='none',opacity=1){
 return '<path d="'+d+'" stroke="'+stroke+'" stroke-width="'+width+'" fill="'+fill+'" opacity="'+opacity+'" stroke-linecap="round" stroke-linejoin="round"/>'
}
function neckGraphic(i,r){
 const tags=r?.tags||[],has=t=>tags.includes(t)
 const line=sketchPath,bone='#8aa8be',rim='#c2dae6',shade='#314c63',accent='#ffc076'
 const ink=!r?'#8fc7e8':has('Ni ocenljivo')?'#c9acff':has('Brez posebnosti')||has('Brez vidnih kalcinacij')?'#65e4cc':accent
 const mirror=art=>'<g transform="translate(144 0) scale(-1 1)">'+art+'</g>'
 const pair=art=>art+mirror(art)
 let art=''
 if(i<2){
  const half=line('M69 6 Q56 8 51 24 C46 37 31 44 31 61 Q31 76 48 78 L72 76',bone,2,shade)+
   line('M69 12 C65 20 57 29 54 41 Q52 48 42 57 Q33 72 56 70 L72 68',bone,1,'#112538')+
   line('M34 22 C17 23 10 39 15 56 Q19 69 29 68 M38 12 L25 13 L14 7',bone,1.3,'none',.55)
  const turbinate=line('M43 56 C46 47 62 47 59 57 C58 63 49 63 51 58 M51 41 C54 34 64 32 62 39 Q61 43 57 41',i?ink:bone,2.1,shade)
  const septal=has('Odklon v desno')?'Q49 42 72 71':has('Odklon v levo')?'Q95 42 72 71':has('Odklon v obliki črke S')?'C45 34 99 43 72 71':'L72 71'
  const cloud=line('M67 28 Q62 43 44 57 Q32 70 67 67Z','none',0,accent,.48)
  art=pair(half)+pair(turbinate)+(has('Zasenčitev desno')?cloud:'')+(has('Zasenčitev levo')?mirror(cloud):'')+
   line('M72 6 '+septal,i?rim:ink,3.4)+line('M65 76 L72 70 L79 76',rim,1.8)
 }else if(i===2){
  art=line('M56 3 Q44 43 57 81 M96 3 Q85 40 95 81',bone,1.4)
  for(let n=0;n<4;n++){
   const shift=[3,0,1,6][n]
   art+='<g transform="translate('+shift+' '+(4+20*n)+') rotate('+(6-4*n)+' 72 8)">'+
    line('M51 5 L39 4 L25 10 L42 12 L48 17 L55 13 M87 6 L94 2 L105 8 L94 16 L87 13',bone,1.25,shade)+
    line('M55 1 Q71 4 87 1 L87 15 Q70 13 54 16 L56 9Z',ink,1.7,shade)+
    line('M60 6 L82 5 M60 11 L81 10',rim,has('Skleroza')?2.3:1,'none',.58)+
    (has('Osteofiti')&&n>0?line('M86 10 L94 16 L86 15',accent,1.6,accent):'')+'</g>'
  }
 }else{
  art=pair(line('M32 6 Q41 20 49 24 C51 46 41 65 13 78 M42 4 Q57 17 72 18',bone,1.7)+
   line('M43 8 Q45 43 22 74 Q46 69 60 41 L56 18Z',i===3?ink:bone,1.2,shade,.65)+
   line('M58 31 Q47 51 48 73 M58 77 L28 81',bone,1.3))+
   line('M63 27 Q72 32 81 27 L79 43 L65 43Z',bone,1.6,shade)+
   [48,55,62,69,76].map(y=>line('M65 '+y+' q7 3 14 0',bone,1.5)).join('')
  if(i===3){
   const flecks=line('M35 51 l1 1 M40 56 l1 0 M39 49 l1 0',accent,3.3)
   art+=(has('Kalcinacije desno')?flecks:'')+(has('Kalcinacije levo')?mirror(flecks):'')
  }else{
   const trunk='M35 78 C36 59 40 48 36 35 Q30 21 24 6 M37 39 Q44 24 47 8'
   const artery=line(trunk,ink,8)+line(trunk,'#1c344b',4.4)+
    (has('Vidna kalcinacija')||has('Sum na kalcinacijo')?'<circle cx="37" cy="38" r="13" stroke="#ffe0a6" stroke-width="2" fill="none"'+(has('Sum na kalcinacijo')?' stroke-dasharray="3 4"':'')+'/>':'')
   art+=i===5?mirror(artery):artery
  }
 }
 return '<svg aria-hidden="true" viewBox="0 0 144 86">'+art+'</svg>'
}
function jointGraphic(i,r){
 const has=t=>r?.tags.includes(t),flat=has('Sploščitev'),line=sketchPath
 const tone=!r?'#acc9db':has('Ni ocenljivo')?'#ccbaff':has('Brez posebnosti')?'#65e4cc':'#ffc076'
 const roof='M7 39 C24 44 29 38 41 26 C54 13 81 11 96 24 C109 37 109 45 124 43 Q139 41 151 29'
 const crown=flat?'Q38 50 49 50 L89 50 Q100 50 103 62':has('Spremenjena oblika')?'C38 36 51 44 62 39 C72 34 76 48 87 46 Q101 45 103 62':'C40 36 87 27 103 62'
 const outline='M39 106 Q58 86 43 72 Q36 65 39 58 '+crown+' Q104 71 91 78 Q80 88 113 106'
 const bone='#36546b',light='#d3e6ee',amber='#ffbf66'
 let art=line(roof+' L153 13 Q122 29 103 12 Q67 -7 33 14 L7 21Z','#7594aa',1.3,bone)+
  line(roof,'#b7d1df',3.3)+line('M15 31 Q26 33 36 21 M50 13 Q71 3 91 14 M110 28 Q124 41 142 28','#86a7bc',1.4)+
  line(outline,tone,2.8,bone)+
  line('M48 102 Q63 86 50 72 M102 104 Q73 87 88 74 M54 64 Q74 74 78 92 M88 59 Q65 72 61 95 M54 82 L84 68 M64 95 L88 80',light,1.2,'none',.48)+
  line(flat?'M45 57 L94 57':'M46 59 Q68 31 95 60',has('Subhondralna skleroza')?'#ffe5ac':light,has('Subhondralna skleroza')?6:1.6)
 if(has('Osteofit'))art+=line('M99 55 Q106 64 118 63 Q110 72 100 71',amber,2.4,'#aa7540')
 if(has('Erozija'))art+=line(flat?'M58 48 L63 56 L69 48':'M58 40 L64 48 L72 38',amber,2.4,'#132436')
 if(has('Prekinitev kortikale'))art+=line('M42 54 L48 61 L38 67','#132436',4.5)
 return '<svg viewBox="0 0 160 110" aria-hidden="true"><g transform="'+(i?'translate(160 0) scale(-1 1)':'translate(0 0)')+'">'+art+'</g></svg>'
}
const extraState=[]
function updateExtras(){
 extras.forEach((k,i)=>{
  const b=$('extra'+i),r=rows.find(x=>x.key===k),sel=key()===k
  if(!$('jawBlock').hidden)pressed(b,sel)
  b.classList.toggle('on',sel&&!areaTool)
  const signature=JSON.stringify([!!r,r?.tags])
  if(extraState[i]===signature)return
  extraState[i]=signature
  const state=r?.tags[0]
  b.lastChild.textContent=r?r.tags.join(' · ')||'Opis':'Brez vnosa'
  b.lastChild.style.color=!r?'':state==='Ni ocenljivo'?'#ccbaff':['Brez posebnosti','Brez vidnih kalcinacij'].includes(state)?'#65e4cc':'#ffc076'
  if(k!==regions[4]){
   b.querySelector('svg')?.remove()
   b.insertAdjacentHTML('afterbegin',jointNames.includes(k)?jointGraphic(i-6,r):neckGraphic(i,r))
  }
 })
}
function moveRegion(direction){
 const items=jointKeys.includes(key())?jointKeys:!$('jawBlock').hidden?[...fields,...otherRegions]:otherRegions.includes(key())?otherRegions:fields
 const i=items.indexOf(key())
 if(i>=0)chooseRegion(items[(i+items.length+direction)%items.length])
 else {const list=activeTeeth();select(list[(list.indexOf(tooth)+list.length+direction)%list.length])}
}
function jointFigure(){
 const records=jointNames.map(k=>rows.find(r=>r.key===k))
 if(!records.some(Boolean))return null
 const halves=records.map((r,i)=>{
  const side=jointNames[i],cx=i?450:150
  const label=!r?'Brez vnosa':r.tags.includes('Ni ocenljivo')?'Ni ocenljivo':r.tags.includes('Brez posebnosti')?'Brez posebnosti':'Glej opis'
  const drawing=r&&!r.tags.includes('Ni ocenljivo')?jointGraphic(i,r).replace('<svg ','<svg x="'+(cx-96)+'" y="6" width="192" height="132" '):''
  return drawing+'<text x="'+cx+'" y="158" fill="#ffffff">'+side+' · '+label+'</text>'
 })
 return ['Čeljustna sklepa','<svg viewBox="0 0 600 180" font-size="16" font-family="sans-serif" text-anchor="middle"><rect width="600" height="180" fill="#141e2b"/>'+halves.join('')+'</svg>','Orientacijska shema kondilov. Ugotovitve so navedene v opisu.']
}
