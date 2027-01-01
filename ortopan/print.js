function printAreas(box){
 if(!exam.rows.some(r=>fields.includes(r.key)))return
 const diagram=document.createElement('div')
 diagram.className='diagram'
 const svg=$('map').cloneNode(true)
 svg.removeAttribute('id')
 svg.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'))
 svg.querySelectorAll('g').forEach(n=>{n.classList.remove('current');n.removeAttribute('tabindex')})
 diagram.append('Maksilarna sinusa in čeljustni kosti',svg,$('mapKey').textContent)
 box.append(diagram)
}

function appendPrintFigure(box,figure,style){
 if(!figure)return
 const [title,svg,caption]=figure
 const node=document.createElement('div')
 node.className=style
 const label=document.createElement('b'),note=document.createElement('small')
 label.textContent=title
 note.textContent=caption
 node.innerHTML=svg
 node.prepend(label)
 node.append(note)
 box.append(node)
}
function clearPrintCopy(){$('report').replaceChildren()}
function setupPrint(){
 window.addEventListener('afterprint',clearPrintCopy)
 let printing=false
 $('printBtn').onclick=function printReport(){
  if(!ready(undefined,undefined,printReport))return
  try{printing=true;window.print()}finally{printing=false}
 }
 window.onbeforeprint=()=>{
  const report=$('report')
  if(!printing){report.textContent='Pred tiskanjem preveri izvid z gumbom »Natisni« v OrtoPanu.';return}
  clearPrintCopy()
  const format=$('pdfFormat').value
  const data=exportSnapshot()
  if(format!=='figures'){
   const body=document.createElement('div')
   body.textContent=summary(data)
   const signature=document.createElement('div')
   signature.className='printSignature'
   signature.textContent='Podpis zdravnika'+(data.meta.readerName?'\n'+data.meta.readerName:'')
   report.append(body,signature)
  }
  if(format==='report')return
  const box=document.createElement('div')
  box.className='printAppendix'
  const header=document.createElement('div')
  header.textContent=['Grafična priloga · '+data.title,...caseLines(data.meta),...(format==='figures'?data.documentation:[])].join('\n')
  box.append(header)
  report.append(box)
  const {overview,perio,landmarks,joint}=exportFigures()
  appendPrintFigure(box,overview,'jawPrint')
  appendPrintFigure(box,perio,'periodontalPrint')
  printAreas(box)
  for(const figure of landmarks)appendPrintFigure(box,figure,'projection')
  appendPrintFigure(box,joint,'projection')
  if(!exam.rows.some(r=>r.t)&&!teeth.some(t=>related(t)?.landmarks?.[t[1]]===course[0]))return
  const chart=$('grid').cloneNode(true)
  chart.id='printed'
  const used=new Set()
  for(const b of chart.children){
  b.dataset.marks.split(',').filter(Boolean).forEach(n=>used.add(Number(n)))
  b.classList.remove('on')
  }
  const key=document.createElement('div')
  key.className='legend'
  key.innerHTML=legend([...used].sort((a,b)=>a-b))
  box.append(chart,key)
  if(visibleMilk().length){
   const milk=$('milkGrid').cloneNode(true)
   milk.removeAttribute('id');milk.classList.add('primaryPrint')
   box.append('Mlečni zobje',milk)
  }
 }
}
