function todayLocal(){
 const now=new Date()
 return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-')
}
function formatDay(iso){
 if(!iso)return '—'
 const [year,month,day]=iso.split('-')
 return Number(day)+'. '+Number(month)+'. '+year
}
function caseData(){
 return {clinic:$('clinic').value.trim(),readerName:$('readerName').value.trim(),
  mode:mode(),age:$('age').value,chart:examIdentity.value('chartNumber'),analysis:$('analysisDate').value,scan:examIdentity.value('scanDate')}
}
function hasCaseInput(){
 const {clinic,readerName,age,chart,scan,analysis}=caseData()
 return Boolean(exam.rows.length||written||confirmed.size||childMode()||clinic||readerName||age||chart||scan||analysis!==todayLocal())
}
function providerLines({clinic,readerName}){
 return [clinic&&'Ambulanta: '+clinic,readerName&&'Zdravnik, ki odčitava RTG: '+readerName].filter(Boolean)
}
function caseLines(meta=caseData()){
 const {chart,analysis,scan}=meta
 return [...providerLines(meta),caseLabel(meta),chart&&'Številka kartoteke: '+chart,'Datum analize: '+formatDay(analysis),scan&&'Datum posnetka: '+formatDay(scan)].filter(Boolean)
}
function dateIssue(analysis,scan){
 const today=todayLocal()
 if(scan&&(scan.length!==10||scan>today))return 'Datum posnetka ne sme biti v prihodnosti.'
 if(analysis&&(analysis.length!==10||analysis>today))return 'Datum analize ne sme biti v prihodnosti.'
 return scan&&analysis&&scan>analysis?'Datum posnetka ne sme biti poznejši od datuma analize.':''
}
function checkDates(required=false){
 const {analysis,scan,chart}=caseData()
 let problem=''
 if(examIdentity.locked)problem='Pred nadaljevanjem potrdi ali prekliči spremembo.'
 else if(!$('age').validity.valid)problem='Preveri starost ob slikanju.'
 else if(required&&!chart)problem='Vpiši številko kartoteke.'
 else if(required&&!scan)problem='Vpiši datum posnetka.'
 else if(!analysis||!$('analysisDate').validity.valid)problem='Preveri datum analize.'
 else if(scan&&!$('scanDate').validity.valid)problem='Preveri datum posnetka.'
 else problem=dateIssue(analysis,scan)
 $('dateProblem').textContent=problem
 $('dateProblem').hidden=!problem
 return !problem
}
function resetCaseData(){
 $('pdfFormat').value='both'
 window.resetClinicMark?.()
 $('clinic').value=$('readerName').value=''
 $('age').value='';$('dentitionMode').value='Stalna'
 $('chartNumber').value=''
 $('analysisDate').value=todayLocal()
 $('scanDate').value=''
 updateCaseData()
}
function showOverview(open){
 const panel=$('overview'),toggle=$('overviewToggle')
 panel.hidden=!open
 toggle.setAttribute('aria-expanded',String(open))
 if(open){
  closeWatch()
  panel.scrollTop=0
 }
}
function setupOverview(){
 const panel=$('overview'),toggle=$('overviewToggle')
 toggle.onclick=()=>{
  showOverview(panel.hidden)
  if(!panel.hidden)$('overviewClose').focus({preventScroll:true})
 }
 function dismiss(){
  showOverview(false)
  toggle.focus({preventScroll:true})
 }
 $('overviewClose').onclick=dismiss
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!panel.hidden&&!$('guide').open){e.preventDefault();dismiss()}
 })
 for(const type of ['click','focusin'])document.addEventListener(type,e=>{
  if(panel.hidden||!e.target.isConnected||panel.contains(e.target)||toggle.contains(e.target)||e.target.closest?.('#checkShortcut,#jumpChecks,#jumpStorage')||$('guide').contains(e.target))return
  showOverview(false)
 })
 $('growth').addEventListener('click',()=>showOverview(false))
}
const desktopReport=window.matchMedia?.('(min-width:1000px)')
function displayReport(open,pin=false,focus=true){
 const drawer=$('reportDrawer'),toggle=$('reportToggle')
 const pinned=open&&pin&&desktopReport?.matches===true
 if(open){showOverview(false);closeWatch()}
 $('analysis').classList.toggle('pinned',pinned)
 $('shade').hidden=!open||pinned
 drawer.hidden=!open
 toggle.setAttribute('aria-expanded',String(open))
 $('pinReport').setAttribute('aria-pressed',String(pinned))
 $('pinReport').textContent=pinned?'Odpni':'Pripni'
 for(const el of document.querySelectorAll('header,#analysis article')){
  el.toggleAttribute('inert',open&&!pinned)
 }
 window.syncPDFNotice?.()
 if(focus)$(open?'closeReport':'reportToggle').focus({preventScroll:true})
}
function revealReport(){
 if($('reportDrawer').hidden)displayReport(true)
}
function setupReportDrawer(){
 const drawer=$('reportDrawer')
 $('reportToggle').onclick=()=>displayReport(drawer.hidden)
 $('pinReport').onclick=()=>displayReport(true,!$('analysis').classList.contains('pinned'),false)
 $('closeReport').onclick=$('shade').onclick=()=>displayReport(false)
 desktopReport?.addEventListener?.('change',()=>{
  if($('analysis').classList.contains('pinned'))displayReport(true)
 })
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!drawer.hidden&&!$('shade').hidden&&!document.querySelector('dialog[open]')){
   e.preventDefault();displayReport(false)
  }
 })
}
function examPage(analysis){
 hideToothPreview()
 toolLayout.close()
 clearMulti()
 displayReport(false,false,false)
 $('shortcuts').hidden=$('caseShortcut').hidden=!analysis
 if(!analysis)$('toothMatrix').open=false
 $('reportToggle').hidden=!analysis
 showOverview(false)
 $('checkShortcut').hidden=$('overviewToggle').hidden=!analysis
 closeWatch()
 $('intake').hidden=analysis
 $('analysis').hidden=$('exportTools').hidden=!analysis
 if(!analysis)clearTextExport()
 window.scrollTo(0,0)
 $(analysis?'overviewToggle':'entryTitle').focus({preventScroll:true})
}
function updateCaseData(){
 const {chart,scan}=caseData()
 $('currentId').textContent='Kartoteka '+chart
 $('currentScan').textContent='Posnetek · '+formatDay(scan)
 $('examLabel').textContent='Kartoteka '+chart+' · '+formatDay(scan)

 conclusionReview.sync()
 checkDates()
 $('caseSummary').textContent=caseLines().join('   ·   ')
 clearTextExport()
}
// Only committed identifiers are used by history, recovery, printing and exports.
let examIdentity
function setupWorkspace(){
 $('caseShortcut').onclick=()=>$('editExam').click()
 $('backStep').onclick=()=>$('undo').click()
 $('forwardStep').onclick=()=>$('redo').click()
 $('foldRail').onclick=()=>{
  const folded=$('toolRail').classList.toggle('folded')
  const label=folded?'Razširi orodja':'Strni orodja'
  $('foldRail').setAttribute('aria-label',label)
  $('foldRail').title=label
 }
 $('jumpTeeth').onclick=()=>{
  if($('dentition').hidden)$('teethTab').click()
  $('toothMatrix').open=true
  $('toothMatrix').querySelector('summary').focus()
  $('toothMatrix').scrollIntoView?.({block:'center'})
 }
 $('jumpReport').onclick=()=>displayReport(true,$('analysis').classList.contains('pinned'))
 $('jumpIssues').onclick=()=>$('issues').scrollIntoView?.({block:'center'})
 function toolsAt(id){
  window.scrollTo(0,0)
  showOverview(true)
  if(id==='reviewPanel')$(id).open=true
  const dest=id==='reviewPanel'?$(id).querySelector('summary'):$(id)
  dest.focus({preventScroll:true})
  dest.scrollIntoView?.({block:'nearest'})
 }
 $('checkShortcut').onclick=$('jumpChecks').onclick=()=>toolsAt('reviewPanel')
 $('jumpStorage').onclick=()=>toolsAt('recover')
}
function initCaseData(){
 setupWorkspace()
 setupOverview()
 setupReportDrawer()
 $('beginAnalysis').onclick=()=>{
  if(examIdentity.locked)return
  if(!checkDates(true)){
   const id=!caseData().chart?'chartNumber':!$('age').validity.valid?'age':
    !$('analysisDate').validity.valid||caseData().analysis>todayLocal()?'analysisDate':'scanDate'
   $(id).focus()
   return
  }
  examIdentity.commitAll()
  updateCaseData()
  remember()
  examPage(true)
 }
 $('caseData').addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.tagName==='INPUT'&&!e.isComposing&&!examIdentity.locked){
   e.preventDefault();$('beginAnalysis').click()
  }
 })
 $('editExam').onclick=()=>examPage(false)

 examIdentity=(()=>{
  const saved={chartNumber:'',scanDate:''}
  const panel=$('chartDecision')
  let pending=''
  const read=id=>$(id).value.trim()
  function lock(id){
   // Leave the field being edited and the three decisions operable.
   if(pending===id)return
   pending=id
   for(const node of document.querySelectorAll('header,main>aside,main>article>*:not(#caseData),#caseData>*')){
    if(node===panel||node.id==='dateProblem')continue
    node.toggleAttribute('inert',!!id&&!node.contains($(id)))
   }
   panel.hidden=!id
   if(!id)$('chartMessage').textContent=''
  }
  function commitAll(){
   saved.chartNumber=read('chartNumber')
   saved.scanDate=read('scanDate')
   lock('')
  }
  function edit(id,final){
   if(pending&&pending!==id){$(id).value=saved[id];return}
   const value=read(id),date=id==='scanDate'
   const inUse=exam.rows.length||written||confirmed.size||read('age')||(!date&&(read('scanDate')||childMode()||read('analysisDate')!==todayLocal()))
   if(saved[id]&&value!==saved[id]&&inUse){
    lock(id)
    $('chartMessage').textContent=date?
     'Datum posnetka se spreminja z '+formatDay(saved[id])+' na '+formatDay(value)+'. Popravek ohrani ugotovitve, izbriše starost ob slikanju in ponastavi potrditve. Nov posnetek začne prazen pregled iste kartoteke.':
     'Sprememba kartoteke '+saved[id]+' → '+(value||'brez številke')+'. Ali popravljaš številko istega pacienta ali začenjaš nov pregled?'
    $('chartCancel').textContent=date?'Ohrani prejšnji datum':'Ohrani prejšnjo številko'
    $('chartCorrect').textContent=date?'Popravi datum posnetka':'Popravi številko istega pacienta'
    $('chartNew').textContent=date?'Nov posnetek':'Nov pregled'
    $('chartNew').disabled=$('chartCorrect').disabled=!value
    updateCaseData()
    return
   }
   lock('')
   if(final||!inUse)saved[id]=value
   updateCaseData();remember(id)
  }
  for(const id of Object.keys(saved)){
   $(id).oninput=()=>edit(id,false)
   $(id).onchange=()=>edit(id,true)
   $(id).onfocus=()=>{if(!pending)saved[id]=read(id)}
  }
  // Also cover non-pointer actions, older browsers and simulated events.
  for(const type of ['click','pointerdown','contextmenu','beforeinput','input','change','keydown']){
   document.addEventListener(type,event=>{
    if(!pending||event.target===$(pending)||panel.contains(event.target))return
    if(type==='keydown'&&event.key==='Tab')return
    event.preventDefault();event.stopImmediatePropagation()
   },true)
  }
  $('chartCancel').onclick=()=>{
   if(!pending)return
   $(pending).value=saved[pending];lock('');updateCaseData()
  }
  $('chartCorrect').onclick=()=>{
   if(!pending||!read(pending))return
   const date=pending==='scanDate'
   const problem=date&&dateIssue(read('analysisDate'),read(pending))
   if(problem){$('dateProblem').textContent=problem;return}
   commitAll()
   if(date){$('age').value='';exam.clearChecks();syncReview()}
   updateCaseData();remember()
  }
  $('chartNew').onclick=()=>{
   if(!pending||!read(pending))return
   const date=pending==='scanDate',chart=read('chartNumber'),scan=date?read(pending):''
   if(date&&(!$(pending).validity.valid||dateIssue(todayLocal(),scan))){
    $('dateProblem').textContent='Za nov pregled izberi datum posnetka do vključno danes.';return
   }
   if(confirm('Začnem nov pregled '+(chart?'kartoteke '+chart:'')+(date?' za posnetek z dne '+formatDay(scan):'')+'? Prejšnji vnosi, potrditve, zgodovina in začasna kopija se izbrišejo.'))startCase(chart,scan)
  }
  return {
   get locked(){return !!pending},
   value:id=>id===pending?saved[id]:read(id),
   commitAll
  }
 })()
 for(const id of ['analysisDate','age','clinic','readerName']){
  $(id).oninput=$(id).onchange=()=>{updateCaseData();remember(id)}
 }
 resetCaseData()
 $('newCase').onclick=()=>{
  if(hasCaseInput()&&!confirm('Izbrišem vse vnose in začnem nov pregled?'))return
  startCase('')
 }
}
function startCase(chart,scan=''){
 showAllJawLayers()
 clearDetailEditors()
 clearPrintCopy();stopHistory();resetCaseData()
 $('chartNumber').value=chart;$('scanDate').value=scan;examIdentity.commitAll();updateCaseData();resetTimer();exam.reset();setBrush(-1);$('reviewPanel').open=false;
 written=false;useProse(true);sourceVersion='';$('draft').value='';previousArea=0;lastJoint=jointNames[0];$('region').selectedIndex=0;select('');refreshProse();syncReview();startHistory();examPage(false)
}
