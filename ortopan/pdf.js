let pdfURL,revision=0,cachedPDF=null
const pendingScripts=new Map()
function loadPDFScript(src){
 if(pendingScripts.has(src))return pendingScripts.get(src)
 // Share only in-flight requests. A failed or stalled script must be retryable.
 const task=new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src=src
  const timer=setTimeout(()=>finish(Error('PDF timeout')),30000)
  function finish(error){
   clearTimeout(timer)
   script.onload=script.onerror=null
   if(error){script.remove();reject(error)}
   else resolve()
  }
  script.onload=()=>finish()
  script.onerror=()=>finish(Error('PDF'))
  try{document.head.append(script)}catch(error){finish(error)}
 }).finally(()=>pendingScripts.delete(src))
 pendingScripts.set(src,task)
 return task
}
async function loadPDFTools(){
 const tasks=[]
 if(!window.jspdf?.jsPDF)tasks.push(loadPDFScript('jspdf.umd.min.js'))
 if(typeof reportFont==='undefined')tasks.push(loadPDFScript('report-font.js'))
 if(tasks.length)await Promise.all(tasks)
 if(!window.jspdf?.jsPDF||typeof reportFont==='undefined')throw Error('PDF')
}
const appleMobile=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
const pdfLabel=appleMobile?'Pripravi PDF':'Prenesi PDF'
$('downloadPDF').textContent=pdfLabel
function clearPDF(){
 revision++
 cachedPDF=null
 if(!$('pdfNotice').hidden||pdfURL){
 if(pdfURL)URL.revokeObjectURL(pdfURL)
 pdfURL=null;$('pdfNotice').replaceChildren();$('pdfNotice').hidden=true
 }
}
function presentReport(blob,analysis,plain,attachment){
 const box=$('pdfNotice')
 const filename='OrtoPan-'+analysis+ (attachment?'-priloga':plain?'-besedilo':'')+'.pdf'
 const heading=document.createElement('strong'),actions=document.createElement('div'),tip=document.createElement('div')
 heading.textContent=attachment?'Grafična priloga je pripravljena.':plain?'PDF brez shem je pripravljen.':'PDF je pripravljen.'
 actions.className='row'
 box.replaceChildren(heading,actions,tip);box.hidden=false
 let payload
 try{
  const file=new File([blob],filename,{type:'application/pdf'})
  if(navigator.share&&(!navigator.canShare||navigator.canShare({files:[file]})))payload={files:[file]}
 }catch{}
 if(payload){
  const share=document.createElement('button')
  share.className='primary';share.id='sharePDF';share.textContent='Deli PDF'
  share.onclick=async()=>{
   try{
    await navigator.share(payload)
   }catch(e){
    if(e.name!=='AbortError')tip.textContent='Deljenje tu ni na voljo. Izberi »Odpri PDF« in v predogledu uporabi »Deli«.'
   }
  }
  actions.append(share)
 }
 pdfURL=URL.createObjectURL(blob)
 const open=document.createElement('a'),download=document.createElement('a')
 open.id='openPDF';open.href=pdfURL;open.target='_blank';open.rel='noopener';open.textContent='Odpri PDF'
 download.id='savePDF';download.download=filename;download.href=pdfURL;download.textContent='Prenesi'
 actions.append(open,download)
 tip.textContent=appleMobile?(payload?'Izberi »Deli PDF«, nato »Shrani v Datoteke«.':'Izberi »Odpri PDF«, nato v predogledu »Deli« in »Shrani v Datoteke«.'):filename
 if(!appleMobile)download.click()
}
// Keep the same buttons and approval handlers when the drawer opens or closes.
function placePDFNotice(plain){
 const box=$('pdfNotice')
 box.dataset.plain=String(plain)
 const inline=plain&&textMode&&!$('reportDrawer').hidden
 const anchor=inline?$('textPDF'):!$('reportDrawer').hidden?$('exportTools'):document.querySelector('header')
 if(anchor.nextElementSibling!==box)anchor.after(box)
 box.removeAttribute('inert')
 return box
}
window.syncPDFNotice=()=>{
 const box=$('pdfNotice')
 if(!box.hidden)placePDFNotice(box.dataset.plain==='true')
}
function showPDFReview(plain,messages,draft,signature,attachment=false){
 clearPDF()
 const id=revision,box=placePDFNotice(plain)
 const title=document.createElement('strong'),actions=document.createElement('div')
 title.textContent=signature?'Pred izvozom preveri opozorila':'Izvoz PDF ni mogoč'
 actions.className='row'
 const back=document.createElement('button')
 back.textContent='Nadaljuj pregled'
 back.onclick=()=>{
  clearPDF()
  const target=draft?$('reviewPanel'):!$('shade').hidden&&!plain?
   ($('changes').hidden?$('suggestConclusion'):$('keepText')):
   $(plain&&textMode&&!$('reportDrawer').hidden?'textPDF':'downloadPDF')
  if(draft){
   if(!$('shade').hidden)displayReport(false,false,false)
   showOverview(true)
   target.open=true
   window.scrollTo(0,0)
  }
  target.scrollIntoView?.({block:'center'})
  ;(draft?target.querySelector('summary'):target).focus({preventScroll:true})
 }
 if(signature){
  const next=document.createElement('button')
  next.id='confirmPDF';next.className='primary'
  next.textContent=draft?'Izvozi kot osnutek':'Izvozi PDF'
  next.onclick=()=>{if(id===revision)return prepareReport(plain,signature,attachment)}
  actions.append(next)
 }
 actions.append(back)
 box.replaceChildren(title)
 for(const message of messages){
  const line=document.createElement('div')
  line.textContent=message
  box.append(line)
 }
 box.append(actions)
 box.hidden=false
 box.scrollIntoView?.({block:'center'})
}
async function prepareReport(plain=false,approval=null,attachment=false){
 if($('downloadPDF').disabled)return
 const reuse=cachedPDF&&cachedPDF.plain===plain&&cachedPDF.attachment===attachment&&cachedPDF.signature===JSON.stringify(caseData())
 const ok=ready(message=>showPDFReview(plain,message.split('\n')), (warnings,draft)=>{
  const signature=JSON.stringify([plain,attachment,warnings])
  if(reuse||approval===signature)return true
  showPDFReview(plain,warnings,draft,signature,attachment)
  return false
 },()=>prepareReport(plain,null,attachment))
 if(!ok)return
 if(reuse){
  $('pdfNotice').scrollIntoView?.({block:'nearest'})
  if(!appleMobile)$('savePDF').click()
  return
 }
 clearPDF()
 const id=revision,btn=$('downloadPDF'),box=$('pdfNotice'),textButton=$('textPDF')
 const inline=plain&&textMode&&!$('reportDrawer').hidden
 const trigger=inline?textButton:btn
 placePDFNotice(plain)
 $('pdfFormat').disabled=btn.disabled=textButton.disabled=true;trigger.textContent='Pripravljam …'
 box.hidden=false;box.textContent='Pripravljam izvid …'
 try{
  const snapshot=pdfSnapshot(plain)
  await loadPDFTools()
  if(id!==revision)return
  const file=await buildReport({...snapshot,attachment})
  if(id===revision){
   presentReport(file,snapshot.meta.analysis,plain,attachment)
   cachedPDF={signature:JSON.stringify(snapshot.meta),plain,attachment}
  }
 }catch(e){
  if(id!==revision)return
  box.replaceChildren('Priprava PDF ni uspela. Uporabi »Natisni«.')
  if(!plain){
   const fallback=document.createElement('button')
   fallback.textContent='Pripravi PDF brez shem';fallback.onclick=()=>prepareReport(true)
   box.append(' ',fallback)
  }
  box.hidden=false
 }finally{
  $('pdfFormat').disabled=btn.disabled=textButton.disabled=false
  btn.textContent=pdfLabel;textButton.textContent='PDF samo z besedilom'
  if(revision===id&&!box.hidden)box.scrollIntoView?.({block:'nearest'})
 }
}
$('pdfFormat').onchange=clearPDF
$('downloadPDF').onclick=()=>{
 const format=$('pdfFormat').value
 return prepareReport(format==='report',null,format==='figures')
}
$('textPDF').onclick=()=>prepareReport(true)
window.invalidatePDF=clearPDF
