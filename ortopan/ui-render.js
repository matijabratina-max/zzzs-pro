// Synchronize the grids, anatomical markers and report list after a selection or edit.
function chartMarks(t,r,relation){
 const ids=(r?.tags||[]).map(name=>choices.indexOf(name)).sort((a,b)=>a-b)
 if(r?.n.trim())ids.push(17)
 if(relation===course[0])ids.push(upperArch(t)?18:19)
 return ids
}
function paintTooth(b,t,r,relation=related(t)?.landmarks?.[t[1]]){
 const ids=chartMarks(t,r,relation)
 const key=ids.join(',')
 const extra=JSON.stringify([r?.details,r?.dev,mode()])
 if(b.dataset.marks===key&&b.dataset.detail===extra)return
 b.dataset.detail=extra
 b.dataset.marks=key
 const label='Zob '+t+' · '+(ids.map(i=>r&&i<choices.length?detailText(r,names[i]):names[i]).join(', ')||(r?.dev?'Razvoj':'Brez vnosa'))+(r?.dev?' · '+devText(r):'')
 b.setAttribute('aria-label',label)
 b.innerHTML='<span class="marks">'+ids.map(i=>'<i data-code="'+codes[i]+(i===8&&r?.details?.[8]?.channels?.length?r.details[8].channels.length:'')+'" style="color:'+colors[i]+'"></i>').join('')+'</span>'+growthSymbol(t,ids,r)+'<span>'+t+'</span>'
}

function lesionSummary(v){
 const size=[v.width,v.height].map(n=>n&&validMeasure(n)?n.replace('.',','):'')
 const dimensions=size.every(Boolean)?size.join(' × ')+' mm':size[0]?'širina '+size[0]+' mm':size[1]?'višina '+size[1]+' mm':''
 return [v.density,v.site?.trim(),dimensions].filter(Boolean).join(' · ')
}
function putText(el,value){
 if(el.textContent!==value)el.textContent=value
}
function setHidden(el,value){
 if(el.hidden!==value)el.hidden=value
}
function setDisabled(el,value){
 if(el.disabled!==value)el.disabled=value
}
function pressed(el,on){
 const value=String(on)
 if(el.getAttribute('aria-pressed')!==value)el.setAttribute('aria-pressed',value)
}
const areaState=[]
function areaLabels(){
 const selected=part(),areas=fields.map(k=>exam.get(k))
 putText($('areaCount'),areas.filter(Boolean).length+' / 8 z zapisom')
 areas.forEach((r,i)=>{
 const current=selected===i,previous=areaState[i]
 if(previous&&previous.row===r&&previous.current===current)return
 areaState[i]={row:r,current}
 const btn=$('area'+i),svg=$('shape'+i)
 for(const el of [btn,svg]){
  el.classList.toggle('current',current)
  pressed(el,current)
 }
 if(previous&&previous.row===r)return
 svg.querySelector('.regionArt')?.remove()
 svg.firstElementChild.insertAdjacentHTML('afterend',regionArt(i,r,svg.firstElementChild.getAttribute('transform')))
 const state=!r?'empty':r.tags.includes('Brez posebnosti')?'normal':r.tags.includes('Ni ocenljivo')?'unknown':'finding'
 const sign={empty:'–',normal:'✓',unknown:'?',finding:'●'}[state]
 for(const el of [btn,svg]){
 el.dataset.state=state
 el.setAttribute('aria-label',fields[i]+' · '+(r?.tags.join(', ')|| (r?'Opis':'Brez vnosa')))
 }
 const marked=[8,7,6,5,4].filter(n=>r?.landmarks?.[n]===course[0]).map(n=>(i<2?i+1:jawSide(i))+''+n)
 const count=r?.lesions?.length||0
 const marker=count?'K × '+count:''
 $('sign'+i).textContent=[marker,marked.join(' ')].filter(Boolean).join(' · ')||sign
 $('sign'+i).style.fontSize=marked.length>3||count&&marked.length?'12px':''
 btn.lastChild.textContent=[marker,...(r?.lesions||[]).map(lesionSummary),r?.tags.join(' · '),...(r&&i>=2?structures(r).map(v=>v.startsWith('Foramen')?'FM':'Kanal'):[]),marked.length?'Prekrivanje '+marked.join(', '):i<2&&r&&structures(r).length?'Korenine':''].filter(Boolean).join(' · ')||(r?'Opis':'Brez vnosa')
 })
}
// The exam model replaces edited rows. Unchanged rows may reuse their SVG.
const renderedCells=new WeakMap()
function renderCell(b,t,r,relation,dentition){
 const old=renderedCells.get(b),selected=tooth===t
 if(!old||old.row!==r||old.relation!==relation||old.mode!==dentition){
  paintTooth(b,t,r,relation)
  b.classList.toggle('marked',!!(r||relation))
  if(!isMilk(t))b.classList.toggle('normal',!!r?.tags.includes(choices[0]))
  renderedCells.set(b,{row:r,relation,mode:dentition,selected})
 }
 if(!old||old.selected!==selected){
  b.classList.toggle('on',selected)
  pressed(b,selected)
  renderedCells.get(b).selected=selected
 }
}
function badges(){
 const byTooth=new Map(exam.rows.map(r=>[r.key,r]))
 const grid=$('grid').children,dentition=mode()
 let count=0
 teeth.forEach((t,i)=>{
  const r=byTooth.get(t),relation=indexedRelation(byTooth,t)
  if(r||relation)count++
  renderCell(grid[i],t,r,relation??null,dentition)
 })
 milkChart(byTooth,dentition)
 putText($('amount'),(childMode()?'Stalni · ':'')+count+' / 32 z zapisom')
}
function milkChart(byTooth,dentition){
 const ids=visibleMilk(),grid=$('milkGrid')
 setHidden($('milkBox'),!ids.length)
 if(grid.dataset.ids!==ids.join()){
  grid.replaceChildren()
  grid.dataset.ids=ids.join()
  for(const t of ids){
   grid.append(createToothButton(t))
  }
 }
 ids.forEach((t,i)=>renderCell(grid.children[i],t,byTooth.get(t),null,dentition))
 putText($('milkCount'),ids.filter(t=>byTooth.get(t)?.tags.length||byTooth.get(t)?.dev).length+' / '+ids.length+' z oceno')
 putText($('permTitle'),childMode()?'Stalni zobje in zametki':'Stalni zobje')
 $('milkGrid').classList.toggle('short',!childMode())
}
const extraState=[]
function updateExtras(){
 const selected=key(),mapMode=$('jawBlock').hidden
 extras.forEach((k,i)=>{
  const b=$('extra'+i),r=exam.get(k),sel=selected===k
  if(!mapMode){
   pressed(b,sel)
   b.classList.toggle('on',sel)
  }
  if(extraState[i]&&extraState[i].row===r)return
  extraState[i]={row:r}
  const state=r?.tags[0]
  b.lastChild.textContent=r?r.tags.join(' · ')||'Opis':'Brez vnosa'
  b.lastChild.style.color=!r?'':state==='Ni ocenljivo'?'#ccbaff':['Brez posebnosti','Brez vidnih kalcinacij'].includes(state)?'#65e4cc':'#ffc076'
  if(k!==regions[4]){
   b.querySelector('svg')?.remove()
   b.insertAdjacentHTML('afterbegin',jointNames.includes(k)?jointGraphic(i-6,r):neckGraphic(i,r))
  }
 })
}
function desc(r,i){
 let name=r.t?'Zob '+r.t:r.key
 let detail=[r.t?r.tags.map(tag=>detailText(r,tag)).join(', '):r.tags?.map(tag=>r.sinusSites?.[tag]?.length?tag+' ('+r.sinusSites[tag].join(', ')+')':tag).join(', '),devText(r),...boneLines(r),...structures(r),r.n?.trim()].filter(Boolean).join(' — ')
 return (i+1)+'. '+name+' · '+detail
}
let reportState=''
// Selection alone never changes the immutable exam. A restored session resets reportState.
let lastReportRows,lastReportMode
function invalidateReport(state=JSON.stringify([mode(),exam.rows]),toothNoteOnly=false){
 syncReview(toothNoteOnly)
 if(!toothNoteOnly)renderPeriodontium()
 reportState=state
 lastReportRows=exam.rows
 lastReportMode=mode()
 refreshProse()
 remember(document.activeElement===$('note')?'note'+key():document.activeElement?.matches('#bones input,#bones textarea')?document.activeElement:'')
 clearTextExport()
}
function setEntryText(btn,value){
 if(btn.firstChild)btn.firstChild.data=value
 else btn.textContent=value
}
function makeEntry(){
 const el=document.createElement('div')
 el.className='entry'
 const btn=document.createElement('button'),del=document.createElement('button')
 btn.className='record'
 btn.onclick=()=>{
  if(!$('shade').hidden)displayReport(false,false,false)
  const r=exam.rows[el.index]
  if(!r.t)$('region').value=r.key
  select(r.t)
  $('selected').focus({preventScroll:true})
  $('formBox').scrollIntoView?.({block:'nearest'})
 }
 del.textContent='×'
 del.onclick=()=>{
  if(examIdentity.locked)return
  const i=el.index
  if(confirm('Izbrišem zapis '+(i+1)+'?')){exam.remove(exam.rows[i].key);select(tooth)}
 }
 el.append(btn,del)
 return el
}
function render(){
 syncDentition();badges();renderDevelopment();areaLabels()
 if($('jawBlock').hidden||!$('mapTools').hidden)syncAreaPalette()
 updateExtras();options();landmarks();overlapEditor();renderDetails();renderBones();syncStructureTools();renderJaw()
 renderReportList()
}
function renderReportList(){
 if(reportState&&lastReportRows===exam.rows&&lastReportMode===mode())return
 const state=JSON.stringify([mode(),exam.rows])
 if(reportState===state)return
 invalidateReport(state)
 const list=$('list')
 const count=String(exam.rows.length)
 putText($('count'),count)
 setHidden($('reportBadge'),!exam.rows.length)
 putText($('reportBadge'),count)
 const label='Izvid · število vnosov '+count
 if($('reportToggle').getAttribute('aria-label')!==label)$('reportToggle').setAttribute('aria-label',label)
 if(!exam.rows.length){
  list.innerHTML='<p>Izberi zob ali področje. Vsak vnos se sproti doda v izvid.</p>'
  return
 }
 if(list.firstChild?.nodeName==='P')list.replaceChildren()
 while(list.children.length>exam.rows.length)list.lastChild.remove()
 exam.rows.forEach((r,i)=>{
  let el=list.children[i]
  if(!el){
   el=makeEntry()
   el.index=i
   el.lastChild.setAttribute('aria-label','Izbriši zapis '+(i+1))
   list.append(el)
  }
  if(el.sourceRow===r)return
  el.sourceRow=r
  const value=desc(r,i)
  if(el.firstChild.textContent!==value)setEntryText(el.firstChild,value)
 })
}
