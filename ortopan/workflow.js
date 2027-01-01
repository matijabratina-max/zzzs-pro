const sections=['Kakovost posnetka','Zobni status','Periapikalna področja','Alveolarna kost','Maksilarna sinusa','Mandibularna kanala','Foramina mentalia','Čeljustni kosti','Čeljustna sklepa','Druge radiološke ugotovitve','Nosni pretin in nosna votlina','Vratna hrbtenica in mehka tkiva','Karotidni regiji']
const confirmed=exam.checks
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
function permanentFindings(){
 if(mode()!=='Mlečna')return []
 // A developmental assessment alone never implies eruption.
 return exam.rows.filter(r=>r.t&&!isMilk(r.t)&&(r.dev?.eruption==='Izrasel'||
  r.tags.some(t=>[3,4,5,6,7,8,10,11,16].includes(choices.indexOf(t))))).map(r=>r.t)
}
const hasDescription=r=>/\p{L}{2}/u.test(r.n)
function reviewIssues(){
 const issues=warningsFor(exam.rows)
 const quality=exam.get(regions[1])
 if(quality?.tags.includes('Neustrezna')){
  if(!hasDescription(quality))issues.warn.push('Pri »Kakovost posnetka« opiši omejitve in navedi, katera področja je mogoče oceniti.')
  issues.warn.push('Kakovost posnetka je neustrezna. Preveri obseg presoje, zlasti ocene »Brez posebnosti« in druge splošne negativne trditve.')
 }
 return issues
}
function gaps(){
 const byKey=new Map(exam.rows.map(r=>[r.key,r]))
 const quality=byKey.get(regions[1])
 const qualityGap=!quality?.tags.length?[regions[1]]:
  quality.tags.includes('Neustrezna')&&!hasDescription(quality)?['opis omejitev in ocenljivih področij']:[]
 const filled=k=>{
  const r=byKey.get(k)
  if(!r)return false
  return r.lesions?.length||r.tags.length||hasDescription(r)
 }
 const absent=keys=>keys.filter(k=>!filled(k))
 const both=(all,keys)=>byKey.get(all)?.tags.length?[]:absent(keys)
 const dentition=mode()
 const unchecked=t=>!assessedTooth(byKey.get(t),dentition)
 const missingMilk=visibleMilk().filter(unchecked)
 const incomplete=dentition==='Mlečna'?missingMilk:teeth.filter(unchecked)
 const mandible=[fields[5],fields[7]]
 const marks=k=>byKey.get(k)?.landmarks||{}
 // Only a bilateral assessment covers both sides. Asymmetry alone is comparative.
 const jointAssessment=byKey.get(regions[4])?.tags.some(x=>x==='Brez posebnosti'||x==='Ni ocenljivo')
 const missing=[
  qualityGap,incomplete,
  incomplete.length||missingMilk.length?['zobni status']:[],absent([regions[2]]),both(regions[3],fields.slice(0,2)),
  mandible.filter(k=>!marks(k).canal),
  mandible.filter(k=>!marks(k).fm&&!marks(k).site),
  both(regions[5],fields.slice(2)),jointAssessment?[]:absent(jointNames),filled(regions[0])||filled(growthKey)?[]:['ocena v razdelku Splošno'],
  ...[0,2,4].map(i=>absent(otherRegions.slice(i,i+2))),dentition==='Mlečna'?[]:missingMilk,[],[],[],[]
 ]
 for(const issue of findingCatalog.conflictsWithSummary(exam.rows))missing[issue.section].push('uskladitev ocen')
 return missing
}
// Recheck restored checklists at export, even before the next screen refresh.
function pendingSections(){
 const missing=gaps()
 return sections.filter((s,i)=>!confirmed.has(i)||missing[i].length)
}
function setupReview(){
 $('bar').max=sections.length
 sections.forEach((s,i)=>{
  const label=document.createElement('label')
  const box=document.createElement('input'),state=document.createElement('small')
  box.type='checkbox';box.id='review'+i
  box.onchange=()=>{
   const notes=exam.rows.filter(r=>!r.t&&!r.tags.length&&!r.lesions?.length&&r.n.trim()&&scopeData([r])[i]!=='[]')
   const approved=!box.checked||!notes.length||confirm('Potrjujem, da opis zadostuje za oceno področja »'+s+'«.\n'+notes.map(r=>r.key+' – '+r.n.trim()).join('\n'))
   exam.check(i,box.checked&&approved&&!gaps()[i].length)
   syncReview();remember()
   clearTextExport()
  }
  state.id='progress'+i
  label.append(box,i===1&&childMode()?(mode()==='Mlečna'?'Status mlečnih zob':'Stalni zobje in zametki'):s,state)
  $('checklist').append(label)
 })
}
function confirmHiddenDetails(t,id,old,next){
 if(id!==8&&id!==10&&id!==12)return true
 const allowed=new Set(detailFields(t,id,next).map(f=>f.key))
 const lost=detailFields(t,id,old).filter(f=>old[f.key]?.length&&!allowed.has(f.key))
 return !lost.length||confirm('Zob '+t+' · Odstranim tudi povezane podatke?\n'+lost.map(f=>f.title+' – '+old[f.key]).join('\n'))
}
function syncReview(toothNoteOnly=false){
 const next=scopeData(exam.rows)
 // Editing an existing tooth note preserves completeness and warnings.
 if(toothNoteOnly && next.every((sig,i)=>sig===fingerprints[i]||!confirmed.has(i))){
  fingerprints=next
  return
 }
 const permanent=permanentFindings()
 $('modeAlert').hidden=!permanent.length
 putText($('modeMessage'),permanent.length?'Mlečna denticija · preveri ugotovitve pri stalnih zobeh '+permanent.join(', ')+'. ':'')
 const missing=gaps()
 next.forEach((sig,i)=>{
  if(missing[i].length||sig!==fingerprints[i])exam.check(i,false)
  const done=confirmed.has(i),state=$('progress'+i)
  const box=$('review'+i),locked=missing[i].length>0
  if(box.checked!==done)box.checked=done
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
 const {warn,errors}=reviewIssues()
 const total=mode()==='Mlečna'?primary.length:teeth.length+visibleMilk().length
 putText($('teethDone'),(total-missing[1].length-missing[13].length)+'/'+total)
 putText($('checksDone'),confirmed.size+'/'+sections.length)
 const progress=$('smallProgress')
 if(progress.max!==sections.length)progress.max=sections.length
 if(progress.value!==confirmed.size)progress.value=confirmed.size
 putText($('entryTotal'),String(exam.rows.length))
 putText($('issueTotal'),String(errors.length+warn.length))
 setDisabled($('jumpIssues'),!(errors.length+warn.length))
 const message=[...errors,...warn].join('\n')
 if($('issues').textContent!==message){
  $('issues').textContent=message
  $('issues').hidden=!message
 }
}
function chartDifferences(){
 const byKey=new Map(exam.rows.map(r=>[r.key,r])),changed=[]
 for(const [grid,keys] of [[$('grid'),teeth],[$('milkGrid'),visibleMilk()]]){
  keys.forEach((t,i)=>{
   const b=grid.children[i],r=byKey.get(t)
   const relation=indexedRelation(byKey,t)
   if(b?.dataset.tooth!==t||b.dataset.marks!==chartMarks(t,r,relation).join(',')||
      b.dataset.detail!==JSON.stringify([r?.details,r?.dev,mode()]))changed.push(t)
  })
 }
 return changed
}
function checkExport(notify=message=>alert(message),approve){
 const {warn,errors}=reviewIssues()
 if(errors.length){notify(errors.join('\n'));return false}
 const changed=chartDifferences()
 if(changed.length){notify('Neskladje med shemo in vnosi – '+changed.join(', ')+'. Pred izvozom preveri shemo.');return false}
 const permanent=permanentFindings()
 if(permanent.length)warn.push('Izbrana je mlečna denticija. Preveri stalne zobe '+permanent.join(', ')+' in po potrebi preklopi na mešano denticijo.')
 const stored=exam.rows.find(r=>r.key===regions[6])?.n
 const manual=textMode&&written
 const conclusion=manual?$('draft').value.split(/^\s*Zaključek\s*:?\s*$/im)[1]:stored
 if(manual&&stored&&!conclusion?.trim())warn.push('V ročnem izvidu preveri, ali je zaključek še vključen.')
 if(conclusion)warn.push(...conclusionIssues(narrative.proposal(),conclusion))
 const missing=pendingSections()
 if(missing.length)warn.unshift('Nepotrjena področja – '+missing.join(', ')+'.')
 const generated=textMode&&written?narrative():null
 if(generated!==null&&$('draft').value!==generated){
  warn.push('Ročno urejen izvid. Preveri ujemanje s shemo, stran telesa in morebitna zanikanja.')
  const terms=s=>s.toLowerCase().split(/[^a-zčšž]+/).filter(t=>/^(lev|desn|odsot|prisot|mezial|distal|palatinal|bukal|lingval|vidn|nakaz|sum|možn|verjetn|nejas|neocen)|^(brez|ni|niso|ne|nista|negre)$/.test(t)).join('|')
  if(terms($('draft').value)!==terms(generated))warn.push('Spremenjeni so izrazi za lego, prisotnost ali negotovost ugotovitve.')
  const numbers=s=>(s.match(/\d+(?:[.,]\d+)?/g)||[]).join('|')
  if(numbers($('draft').value)!==numbers(generated))warn.push('Številke ali meritve v urejenem besedilu se razlikujejo od vnosov. Primerjaj izvid in shemo.')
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
function jointFigure(){
 const records=jointNames.map(k=>exam.rows.find(r=>r.key===k))
 if(!records.some(Boolean))return null
 const halves=records.map((r,i)=>{
  const side=jointNames[i],cx=i?450:150
  const label=!r?'Brez vnosa':r.tags.includes('Ni ocenljivo')?'Ni ocenljivo':r.tags.includes('Brez posebnosti')?'Brez posebnosti':'Glej opis'
  const drawing=r&&!r.tags.includes('Ni ocenljivo')?jointGraphic(i,r).replace('<svg ','<svg x="'+(cx-96)+'" y="6" width="192" height="132" '):''
  return drawing+'<text x="'+cx+'" y="158" fill="#ffffff">'+side+' · '+label+'</text>'
 })
 return ['Čeljustna sklepa','<svg viewBox="0 0 600 180" font-size="16" font-family="sans-serif" text-anchor="middle"><rect width="600" height="180" fill="#141e2b"/>'+halves.join('')+'</svg>','Orientacijska shema kondilov. Ugotovitve so navedene v opisu.']
}
