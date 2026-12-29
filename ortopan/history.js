let tracking=false,restoring=false,historyIndex=0,lastEdit='',lastTime=0
const snapshots=[],storeKey='ortopan21-active'
// History belongs to the current examination only. Persist just the latest
// snapshot when the user explicitly enables tab recovery.
function snapshot(){
 return JSON.stringify({version:1,rows,meta:caseData(),checks:[...confirmed],
  edit:written?{text:$('draft').value,source:sourceVersion}:null})
}
function historyButtons(){
 $('backStep').disabled=$('undo').disabled=historyIndex===0
 $('forwardStep').disabled=$('redo').disabled=historyIndex>=snapshots.length-1
 $('intakeRedo').hidden=$('redo').disabled
}
function startHistory(){
 snapshots.splice(0,snapshots.length,snapshot())
 historyIndex=0;lastEdit='';tracking=true;historyButtons()
}
function clearRecovery(){
 $('storageLabel').textContent='Samo v pomnilniku'
 $('recover').checked=false
 $('saveState').textContent='Brez začasne kopije. Osvežitev izbriše vnose.'
 try{sessionStorage.removeItem(storeKey)}catch{
  $('saveState').textContent='Shramba zavihka ni dostopna. Pred zaprtjem izvozi izvid.'
 }
}
function persist(){
 if(!$('recover').checked)return
 try{
  sessionStorage.setItem(storeKey,snapshots[historyIndex])
  putText($('storageLabel'),'Začasna kopija')
  putText($('saveState'),'Začasna kopija v tem zavihku. Po delu jo izbriši z »Nov pregled«.')
 }catch{
  clearRecovery()
  $('saveState').textContent='Obnovitev ni na voljo. Pred osvežitvijo izvozi izvid.'
 }
}
function remember(group=''){
 if(!tracking||restoring||examIdentity.locked)return
 if(group!=='chartNumber'&&group!=='scanDate')examIdentity.commitAll()
 const value=snapshot(),now=Date.now()
 if(value===snapshots[historyIndex])return
 snapshots.length=historyIndex+1
 if(group&&lastEdit===group&&now-lastTime<1200)snapshots[historyIndex]=value
 else snapshots.push(value)
 if(snapshots.length>51)snapshots.shift()
 historyIndex=snapshots.length-1;lastEdit=group;lastTime=now
 historyButtons();persist()
}
// Validate the entire saved snapshot before assigning any data to the open exam.
// Versionless snapshots from 3.0 use the same schema.
function readRecovery(raw){
 const data=JSON.parse(raw)
 const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
 const string=x=>typeof x==='string'
 const unique=a=>Array.isArray(a)&&new Set(a).size===a.length
 const check=ok=>{if(!ok)throw new Error('Neveljavna struktura začasne kopije.')}
 const allowed=(value,list,multi)=>multi?unique(value)&&value.every(x=>list.includes(x)):list.includes(value)
 function fieldsMatch(values,schema){
  check(object(values))
  for(const [key,value] of Object.entries(values)){
   const f=schema.find(x=>x.key===key)
   check(f&&allowed(value,f.items,f.multi))
  }
 }
 check(object(data)&&[undefined,1].includes(data.version)&&object(data.meta)&&Array.isArray(data.rows))
 const m=data.meta
 check(['Stalna','Mešana','Mlečna'].includes(m.mode)&&[m.age,m.chart,m.analysis,m.scan].every(string))
 check(m.chart.length<=48&&(!m.age||Number.isFinite(Number(m.age))))
 for(const date of [m.analysis,m.scan]){
  const el=document.createElement('input');el.type='date';el.value=date;check(el.value===date)
 }
 const limit=m.mode!=='Stalna'||data.rows.some(r=>isMilk(r?.t))?18:13
 check(unique(data.checks)&&data.checks.every(i=>Number.isInteger(i)&&i>=0&&i<limit))
 check(data.edit===null||(object(data.edit)&&string(data.edit.text)&&string(data.edit.source)))
 const keys=new Set()
 for(const r of data.rows){
  check(object(r)&&string(r.n)&&unique(r.tags)&&!keys.has(r.key))
  if(r.approvedFor!==undefined)check(r.key===regions[6]&&string(r.approvedFor)&&r.n.trim())
  keys.add(r.key)
  const i=fields.indexOf(r.key)
  check(r.t?r.key===r.t&&(teeth.includes(r.t)||primary.includes(r.t)):
   r.t===''&&(regions.includes(r.key)||extras.includes(r.key)||i>=0||r.key===growthKey))
  check(r.tags.every(tag=>statusOptions(r.key,!!r.t,r.tags).includes(tag)))
  if(r.dev!==undefined){
   check(r.t&&hasDevelopment(r.dev))
   fieldsMatch(r.dev,(isMilk(r.t)?milkFields:adultFields).map(([key,,items,multi])=>({key,items,multi})))
  }
  if(r.details!==undefined){
   check(r.t&&object(r.details))
   for(const [id,v] of Object.entries(r.details)){
    check(object(v)&&String(+id)===id&&r.tags.includes(choices[id]))
    const schema=detailFields(r.t,+id,v)
    const {edges,...rest}=v
    fieldsMatch(rest,schema)
    if(edges!==undefined){
     check(id==='4'&&Array.isArray(edges)&&edges.length<=2)
     for(const edge of edges){
      check(edge?.margin)
      fieldsMatch(edge,schema.filter(f=>['margin','place'].includes(f.key)))
     }
    }
   }
  }
  if(r.lesions!==undefined){
   check(i>=2&&Array.isArray(r.lesions))
   const schema=lesionFields(i)
   for(const entry of r.lesions){
    check(object(entry)&&entry.density)
    for(const [key,v] of Object.entries(entry)){
     const f=schema.find(x=>x[0]===key)
     check(f&&string(v)&&(!f[2]||f[2].includes(v)))
    }
   }
  }
  if(r.sinusSites!==undefined){
   check([0,1].includes(i)&&object(r.sinusSites))
   for(const [k,v] of Object.entries(r.sinusSites))
    check(r.tags.includes(k)&&allowed(v,['zgoraj','ob dnu','lateralno','medialno','centralno'],true))
  }
  check(object(r.landmarks))
  check(r.n.trim()||r.tags.length||r.dev||r.lesions?.length||Object.keys(r.landmarks).length)
  for(const [k,v] of Object.entries(r.landmarks)){
   const q=jawSide(i)
   check(i>=0&&(i<2||q))
   if(/^[4-8]$/.test(k))check((i<2?sinusRelation:course).includes(v))
   else if(/^root[4-8]$/.test(k))check(r.landmarks[k.at(-1)]===course[0]&&allowed(v,relationRoots(i<2,k.at(-1)),true))
   else check(q&&({canal:visibility,fm:visibility,height:levels,site:zones(q)})[k]?.includes(v))
  }
 }
 return data
}
function restore(value){
 const data=typeof value==='string'?JSON.parse(value):value
 restoring=true
 try{
  rows=data.rows
  $('dentitionMode').value=data.meta.mode||'Stalna';$('age').value=data.meta.age||'';syncDentition()
  $('chartNumber').value=data.meta.chart
  $('analysisDate').value=data.meta.analysis
  $('scanDate').value=data.meta.scan
  examIdentity.commitAll()
  updateCaseData()
  if(!$('analysis').hidden&&!checkDates(true))examPage(false)
  confirmed.clear()
  for(const i of data.checks)confirmed.add(i)
  fingerprints=scopeData(rows)
  written=!!data.edit
  sourceVersion=data.edit?.source||''
  $('draft').value=data.edit?.text||''
  reportState=''
  setBrush(-1);select(isMilk(tooth)&&!visibleMilk().includes(tooth)?'':tooth)
  $('action').textContent=''
  lastEdit='';historyButtons()
 }finally{restoring=false}
}
function stopHistory(){tracking=false;clearRecovery()}
function initHistory(){
 $('undo').onclick=()=>{if(historyIndex>0){restore(snapshots[--historyIndex]);persist()}}
 $('redo').onclick=$('intakeRedo').onclick=()=>{
  if(examIdentity.locked||historyIndex>=snapshots.length-1)return
  restore(snapshots[++historyIndex])
  persist()
  if(!$('intake').hidden&&$('intakeRedo').hidden)$('beginAnalysis').focus()
 }
 $('recover').onchange=()=>{
  if($('recover').checked)persist()
  else clearRecovery()
 }
 window.addEventListener('beforeunload',event=>{
  if(!$('recover').checked&&(rows.length||written||confirmed.size||childMode()||caseData().age||caseData().chart||caseData().scan||caseData().analysis!==todayLocal())){
   event.preventDefault();event.returnValue=true
  }
 })
 $('storageLabel').textContent='Samo v pomnilniku'
 $('recover').checked=false
 let savedCase
 try{savedCase=sessionStorage.getItem(storeKey)}catch{}
 if(savedCase){
  if(confirm('Obnovim začasni pregled iz tega zavihka? Preklic izbriše kopijo.')){
   const emptyCase=snapshot()
   try{
    restore(readRecovery(savedCase));$('recover').checked=true
   }catch{
    restore(emptyCase);$('recover').checked=false
    $('saveState').setAttribute('role','alert')
    $('saveState').textContent='Začasne kopije ni bilo mogoče obnoviti. Pregled je prazen. Kopija je ostala v zavihku. »Nov pregled« jo izbriše, vklop obnovitve jo prepiše.'
   }
  }else clearRecovery()
 }
 savedCase=null
 startHistory();persist()
}
