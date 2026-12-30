let tracking=false,restoring=false
const timeline=createExamHistory(),storeKey='ortopan21-active'
// History belongs to the current examination only. Persist just the latest
// snapshot when the user explicitly enables tab recovery.
function snapshot(){
 return exam.serialize(caseData(),written?{text:$('draft').value,source:sourceVersion}:null)
}
function historyButtons(){
 $('backStep').disabled=$('undo').disabled=!timeline.canUndo
 $('forwardStep').disabled=$('redo').disabled=!timeline.canRedo
 $('intakeRedo').hidden=$('redo').disabled
}
function startHistory(){
 timeline.reset(snapshot())
 tracking=true
 historyButtons()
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
  sessionStorage.setItem(storeKey,timeline.current)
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
 if(timeline.record(snapshot(),group)){historyButtons();persist()}
}
function restore(value){
 const data=typeof value==='string'?JSON.parse(value):value
 restoring=true
 try{
  exam.restore(data)
  $('dentitionMode').value=data.meta.mode||'Stalna';$('age').value=data.meta.age||'';syncDentition()
  $('chartNumber').value=data.meta.chart
  $('analysisDate').value=data.meta.analysis
  $('scanDate').value=data.meta.scan
  examIdentity.commitAll()
  updateCaseData()
  if(!$('analysis').hidden&&!checkDates(true))examPage(false)
  fingerprints=scopeData(exam.rows)
  written=!!data.edit
  sourceVersion=data.edit?.source||''
  $('draft').value=data.edit?.text||''
  reportState=''
  setBrush(-1);select(isMilk(tooth)&&!visibleMilk().includes(tooth)?'':tooth)
  $('action').textContent=''
  historyButtons()
 }finally{restoring=false}
}
function stopHistory(){tracking=false;clearRecovery()}
function initHistory(){
 $('undo').onclick=()=>{if(timeline.canUndo){restore(timeline.move(-1));persist()}}
 $('redo').onclick=$('intakeRedo').onclick=()=>{
  if(examIdentity.locked||!timeline.canRedo)return
  restore(timeline.move(1))
  persist()
  if(!$('intake').hidden&&$('intakeRedo').hidden)$('beginAnalysis').focus()
 }
 $('recover').onchange=()=>{
  if($('recover').checked)persist()
  else clearRecovery()
 }
 window.addEventListener('beforeunload',event=>{
  if(!$('recover').checked&&(exam.rows.length||written||confirmed.size||childMode()||caseData().age||caseData().chart||caseData().scan||caseData().analysis!==todayLocal())){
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
