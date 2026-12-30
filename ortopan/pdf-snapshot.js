// Resolve every figure synchronously before loading fonts or decoding images.
function pdfSnapshot(plain=false){
 const data=exportSnapshot()
 data.logo=clinicMark.get()
 data.providerHeader=providerLines(data.meta)
 if(plain)return {...data,figures:[]}
 const byKey=new Map(exam.rows.map(r=>[r.key,r]))
 const figures=[],used=new Set()
 const cells=teeth.map((t,i)=>{
  const row=byKey.get(t)
  const relation=indexedRelation(byKey,t)
  const ids=chartMarks(t,row,relation)
  ids.forEach(id=>used.add(id))
  const x=12+(i%16)*59,y=i<16?7:145
  const count=row?.details?.[8]?.channels?.length
  const label=i<16?126:164,top=i<16?14:180
  return '<rect x="'+x+'" y="'+y+'" width="56" height="130" rx="6" fill="#203246"/>'+
   growthSymbol(teeth[i],ids,row).replace('<svg ','<svg x="'+(x+3)+'" y="'+top+'" width="50" height="90" ')+
   (count?'<text x="'+(x+46)+'" y="'+(i<16?22:269)+'" fill="#ffb182" font-size="12">E'+count+'</text>':'')+
   '<text x="'+(x+28)+'" y="'+label+'" fill="'+(ids.length?'#65e4cc':'#d3e2ef')+'" font-size="21">'+teeth[i]+'</text>'
 })
 if(exam.rows.some(r=>r.t)||used.size){
  let key=[...used].sort((a,b)=>a-b).map(i=>codes[i]+' '+names[i]).join('   ·   ')
  if(exam.rows.some(r=>r.details?.[8]?.channels?.length))key+='   ·   E s številko – število označenih kanalov. Črte ne prikazujejo dolžine polnitve.'
  figures.push(['Zobni status','<svg viewBox="0 0 966 282" text-anchor="middle" font-family="sans-serif">'+cells.join('')+'</svg>',key||'Oznake zob po sistemu FDI.'])
 }
 const milk=milkFigure()
 if(milk)figures.push(milk)
 const {overview,perio,landmarks,joint}=exportFigures()
 figures.push(overview)
 if(perio)figures.push(perio)
 if(exam.rows.some(r=>fields.includes(r.key))){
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
 figures.push(...landmarks)
 if(joint)figures.push(joint)
 return {...data,figures}
}

// A clinic mark is transient and deliberately excluded from exam history.
const clinicMark=(()=>{
 const choose=$('chooseMark'),remove=$('removeMark'),preview=$('markPreview'),status=$('markStatus')
 let mark=null,version=0
 function reset(message='PNG ali JPG do 5 MB. Samo za trenutni pregled.'){
  version++;mark=null
  window.invalidatePDF?.()
  preview.style.backgroundImage='';preview.hidden=remove.hidden=true
  status.textContent=message
  $('beginAnalysis').disabled=false
  choose.textContent='Dodaj logotip'
 }
 async function load(file){
  if(!file)return
  reset()
  if(!['image/png','image/jpeg'].includes(file.type)||file.size>5242880){
   reset('Izberi sliko PNG ali JPG do 5 MB.');return
  }
  const id=version
  $('beginAnalysis').disabled=true
  status.textContent='Pripravljam logotip …';remove.hidden=false
  let url
  try{
   url=URL.createObjectURL(file)
   const image=new Image()
   await new Promise((ok,fail)=>{
    const timer=setTimeout(fail,10000)
    image.onload=()=>{clearTimeout(timer);ok()}
    image.onerror=()=>{clearTimeout(timer);fail()}
    image.src=url
   })
   if(version!==id)return
   const w=image.naturalWidth,h=image.naturalHeight
   if(!w||!h||w*h>16000000)throw Error('Size')
   const scale=Math.min(1,640/w,320/h)
   const canvas=document.createElement('canvas')
   canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale))
   const ctx=canvas.getContext('2d')
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.drawImage(image,0,0,canvas.width,canvas.height)
   const data=canvas.toDataURL('image/jpeg',.96)
   if(!data.startsWith('data:image/jpeg'))throw Error('JPEG')
   mark={data,ratio:w/h}
   preview.style.backgroundImage='url("'+data+'")';preview.hidden=false
   status.textContent='Logotip bo na vseh straneh PDF do novega pregleda ali osvežitve.'
   choose.textContent='Zamenjaj'
   $('beginAnalysis').disabled=false
  }catch{
   if(version===id)reset('Logotip ni dodan. Preveri sliko PNG ali JPG do 16 milijonov pik.')
  }finally{if(url)URL.revokeObjectURL(url)}
 }
 choose.onclick=()=>{
  const input=document.createElement('input')
  input.type='file';input.accept='image/png,image/jpeg'
  input.onchange=()=>load(input.files[0])
  input.click()
 }
 remove.onclick=()=>reset()
 window.resetClinicMark=()=>reset()
 return {get:()=>mark,load}
})()
