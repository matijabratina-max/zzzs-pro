// Take one snapshot before any asynchronous image decoding.
function pdfSnapshot(){
 const figures=[],used=new Set()
 const cells=[...$('grid').children].map((btn,i)=>{
  const ids=btn.dataset.marks.split(',').filter(Boolean).map(Number)
  ids.forEach(id=>used.add(id))
  const x=12+(i%16)*59,y=i<16?7:145
  const count=rows.find(r=>r.t===teeth[i])?.details?.[8]?.channels?.length
  const label=i<16?126:164,top=i<16?14:180
  return '<rect x="'+x+'" y="'+y+'" width="56" height="130" rx="6" fill="#203246"/>'+
   growthSymbol(teeth[i],ids,rows.find(r=>r.t===teeth[i])).replace('<svg ','<svg x="'+(x+3)+'" y="'+top+'" width="50" height="90" ')+
   (count?'<text x="'+(x+46)+'" y="'+(i<16?22:269)+'" fill="#ffb182" font-size="12">E'+count+'</text>':'')+
   '<text x="'+(x+28)+'" y="'+label+'" fill="'+(ids.length?'#65e4cc':'#d3e2ef')+'" font-size="21">'+teeth[i]+'</text>'
 })
 if(rows.some(r=>r.t)||used.size){
  let key=[...used].sort((a,b)=>a-b).map(i=>codes[i]+' '+names[i]).join('   ·   ')
  if(rows.some(r=>r.details?.[8]?.channels?.length))key+='   ·   E s številko – število označenih kanalov. Črte ne prikazujejo dolžine polnitve.'
  figures.push(['Zobni status','<svg viewBox="0 0 966 282" text-anchor="middle" font-family="sans-serif">'+cells.join('')+'</svg>',key||'Oznake zob po sistemu FDI.'])
 }
 const milk=milkFigure()
 if(milk)figures.push(milk)
 figures.push(overviewFigure())
 const perio=periodontalFigure()
 if(perio)figures.push(perio)
 if(rows.some(r=>fields.includes(r.key))){
  const map=$('map').cloneNode(true)
  for(const g of map.querySelectorAll('g')){
   const fill={normal:'#205b51',unknown:'#443464',finding:'#704728',empty:'#223348'}[g.dataset.state]
   g.querySelector('path').setAttribute('fill',fill)
   g.querySelector('path').setAttribute('stroke','#8daec5')
   for(const txt of g.querySelectorAll('text')){
    txt.setAttribute('fill','#ffffff');txt.setAttribute('text-anchor','middle');txt.setAttribute('font-family','sans-serif');txt.setAttribute('font-size',txt.textContent.length>12?'12':'16')
   }
  }
  figures.push(['Maksilarna sinusa in čeljustni kosti',map.outerHTML,'– brez vnosa   ·   ✓ brez posebnosti   ·   ● zapis   ·   ? ni ocenljivo   ·   K × n označuje število kostnih sprememb. Druge številke označujejo zobe s prekrivanjem.'])
 }
 for(const r of rows){
  if(!structures(r).length)continue
  const i=fields.indexOf(r.key)
  figures.push([r.key,i<2?sinusDrawing(i+1,r.landmarks):jawDrawing(jawSide(i),r.landmarks),i<2?sinusNote:schemeNote])
 }
 const joint=jointFigure()
 if(joint)figures.push(joint)
 return {figures,entries:exportLines(),prose:textMode,meta:caseData()}
}
async function pdfImage(svg){
 const [,w,h]=svg.match(/viewBox="0 0 (\d+) (\d+)"/)
 const width=+w*2,height=+h*2
 const markup=svg.replace('<svg ','<svg width="'+width+'" height="'+height+'" '+(svg.includes('xmlns=')?'':'xmlns="http://www.w3.org/2000/svg" '))
 const image=new Image()
 await new Promise((ok,fail)=>{
  let timer,finished=false
  function finish(error){
   finished=true
   clearTimeout(timer)
   image.onload=image.onerror=null
   if(error)fail(error)
   else ok()
  }
  image.onload=()=>finish()
  image.onerror=()=>finish(Error('SVG'))
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(markup)
  // Allow for slow decoding of detailed panoramas on busy devices.
  if(!finished)timer=setTimeout(()=>finish(Error('SVG timeout')),30000)
 })
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=height
 const g=canvas.getContext('2d')
 g.fillStyle='#101d2a';g.fillRect(0,0,width,height);g.drawImage(image,0,0,width,height)
 const data=canvas.toDataURL('image/jpeg',.91)
 if(!data.startsWith('data:image/jpeg'))throw Error('JPEG')
 canvas.width=canvas.height=1
 return {data,ratio:height/width}
}
async function buildReport({entries,figures,meta,prose}){
 const doc=new window.jspdf.jsPDF({unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true})
 doc.addFileToVFS('Report.ttf',reportFont)
 doc.addFont('Report.ttf','Report','normal')
 doc.setFont('Report')
 doc.setProperties({title:'OrtoPan – RTG izvid'})
 let y=0
 function write(txt,x,dy,size,color='#172b41',align='left'){
  doc.setTextColor(color);doc.setFontSize(size);doc.text(txt,x,dy,{align})
 }
 function page(){
  if(y)doc.addPage()
  write('OrtoPan',16,18,19,'#08645e')
  write(reportTitle(),194,18,10,'#486172','right')
  doc.setDrawColor('#9cbdbd');doc.line(16,23,194,23);y=30
  if(meta.chart){
   for(const line of lines('Številka kartoteke: '+meta.chart,10)){write(line,16,y,10);y+=6}
  }
  write('Datum analize: '+formatDay(meta.analysis),16,y,10,'#486172')
  if(meta.scan)write('Datum posnetka: '+formatDay(meta.scan),194,y,10,'#486172','right')
  y+=6;write(caseLabel(meta),16,y,10,'#486172');y+=10
 }
 const ensure=h=>{if(y+h>277)page()}
 function lines(txt,size){doc.setFontSize(size);return doc.splitTextToSize(txt,175)}
 page()
 if(!prose){write('Ugotovitve',16,y,14,'#08645e');y+=9}
 for(const entry of entries){
  if(!entry.trim()){y+=1;continue}
  if(prose&&[growthKey,'Kakovost posnetka','Splošne ugotovitve','Zgornja čeljust','Spodnja čeljust','Alveolarna kost','Parodontalni status','Čeljustni kosti','Maksilarna sinusa','Čeljustna sklepa',...extraHeading,'Zaključek'].includes(entry.trim())){
   ensure(24);write(entry.trim(),16,y,13,'#08645e');y+=8;continue
  }
  const text=lines(entry.normalize('NFC').replace(/\r\n?/g,'\n'),10.5)
  ensure(Math.min(220,text.length*5.4+3))
  for(const line of text){ensure(5.4);write(line,16,y,10.5);y+=5.4}
  y+=2.5
 }
 for(const [name,svg,caption] of figures){
  const {data,ratio}=await pdfImage(svg)
  const width=178,h=ratio*width
  const foot=lines(caption,9)
  ensure(h+foot.length*4.5+21)
  write(name,16,y+3,12,'#08645e');y+=7
  doc.addImage(data,'JPEG',16,y,width,h)
  y+=h+5
  for(const line of foot){write(line,16,y,9,'#40586a');y+=4.5}
  y+=7
 }
 const total=doc.getNumberOfPages()
 for(let p=1;p<=total;p++){
  doc.setPage(p);doc.setDrawColor('#c2d3d8');doc.line(16,281,194,281)
  write('OrtoPan   /   Ročni pregled',16,288,9,'#486172')
  write(p+' / '+total,194,288,9,'#486172','right')
 }
 return doc.output('blob')
}
let pdfURL,revision=0,cachedPDF=null
const pendingScripts=new Map()
function loadPDFScript(src){
 if(!pendingScripts.has(src)){
  pendingScripts.set(src,new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src=src
   script.onload=resolve
   script.onerror=()=>{pendingScripts.delete(src);script.remove();reject(Error('PDF'))}
   document.head.append(script)
  }))
 }
 return pendingScripts.get(src)
}
async function loadPDFTools(){
 const tasks=[]
 if(!window.jspdf?.jsPDF)tasks.push(loadPDFScript('jspdf.umd.min.js'))
 if(typeof reportFont==='undefined')tasks.push(loadPDFScript('report-font.js'))
 if(tasks.length)await Promise.all(tasks)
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
function presentReport(blob,analysis,plain){
 const box=$('pdfNotice')
 const filename='OrtoPan-'+analysis+(plain?'-besedilo':'')+'.pdf'
 const heading=document.createElement('strong'),actions=document.createElement('div'),tip=document.createElement('div')
 heading.textContent=plain?'PDF brez shem je pripravljen.':'PDF je pripravljen.'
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
function showPDFReview(plain,messages,draft,signature){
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
  next.onclick=()=>{if(id===revision)return prepareReport(plain,signature)}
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
async function prepareReport(plain=false,approval=null){
 if($('downloadPDF').disabled)return
 const reuse=cachedPDF&&cachedPDF.plain===plain&&cachedPDF.signature===JSON.stringify(caseData())
 const ok=ready(message=>showPDFReview(plain,message.split('\n')), (warnings,draft)=>{
  const signature=JSON.stringify([plain,warnings])
  if(reuse||approval===signature)return true
  showPDFReview(plain,warnings,draft,signature)
  return false
 })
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
 btn.disabled=textButton.disabled=true;trigger.textContent='Pripravljam …'
 box.hidden=false;box.textContent='Pripravljam izvid …'
 try{
  await loadPDFTools()
  if(id!==revision)return
  const snapshot=plain?{entries:exportLines(),prose:textMode,meta:caseData(),figures:[]}:pdfSnapshot()
  const file=await buildReport(snapshot)
  if(id===revision){
   presentReport(file,snapshot.meta.analysis,plain)
   cachedPDF={signature:JSON.stringify(snapshot.meta),plain}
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
  btn.disabled=textButton.disabled=false
  btn.textContent=pdfLabel;textButton.textContent='PDF samo z besedilom'
  if(revision===id&&!box.hidden)box.scrollIntoView?.({block:'nearest'})
 }
}
$('downloadPDF').onclick=()=>prepareReport()
$('textPDF').onclick=()=>prepareReport(true)
window.invalidatePDF=clearPDF
