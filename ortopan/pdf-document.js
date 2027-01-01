// Adapt paint attributes only. Keep the original SVG geometry, IDs and labels.
function paperFigure(svg){
 const palette={
  '101d2a':'ffffff','141e2b':'ffffff','101e30':'fafcfd','091522':'ffffff',
  '203246':'f1f5f7','102030':'ffffff','112432':'f5f8fa','203346':'edf3f6',
  '304357':'dce7ed','41576b':'c2d3de','36546b':'e3edf2','244860':'dcebf1',
  '506b81':'d3e2ea','233b50':'dae7ed','39566b':'c4d6df','102033':'f7fbfc',
  '21304c':'e6eef3','3a5369':'c1d5df','92acbe':'f5f9fb','8098ad':'dbe7ee',
  'd6e2eb':'ffffff','205b51':'d8f1e9','443464':'eae3f7','704728':'ffe8c9',
  '223348':'edf3f6','65e4cc':'006b60','ffc076':'a55800','64bbff':'1475b6',
  'ff8186':'bb2c42','ff727c':'be1740','ff9671':'c6541a','ffb182':'a6380f',
  'cfdeec':'435f73','8299af':'647f92','90a9bb':'486576','bdced9':'344f62',
  'd3e2ef':'243e50','d3e6ee':'416578','e1ebee':'517084','ffffff':'3d596b'
 }
 return svg.replace(/<text\b[^>]*>/g,tag=>tag.replace(/fill="#([a-f0-9]{6})"/gi,(raw,c)=>
  ['65e4cc','ffc076','ffb182','d3e2ef'].includes(c)?raw:'fill="#203c51"')).replace(/\b(fill|stroke|stop-color)="#([\da-f]{6})"/gi,(raw,attr,hex)=>{
  const mapped=palette[hex.toLowerCase()]
  return mapped?attr+'="#'+mapped+'"':raw
 })
}
async function pdfImage(svg){
 const [,w,h]=svg.match(/viewBox="0 0 (\d+) (\d+)"/)
 const width=+w*2,height=+h*2
 const markup=paperFigure(svg).replace('<svg ','<svg width="'+width+'" height="'+height+'" '+(svg.includes('xmlns=')?'':'xmlns="http://www.w3.org/2000/svg" '))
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
 g.fillStyle='#ffffff';g.fillRect(0,0,width,height);g.drawImage(image,0,0,width,height)
 const data=canvas.toDataURL('image/jpeg',.91)
 if(!data.startsWith('data:image/jpeg'))throw Error('JPEG')
 canvas.width=canvas.height=1
 return {data,ratio:height/width}
}
async function buildReport({entries,documentation=[],figures,meta,prose,logo,attachment=false,providerHeader=[],title='OSNUTEK · RTG izvid'}){
 const doc=new window.jspdf.jsPDF({unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true})
 doc.addFileToVFS('Report.ttf',reportFont)
 doc.addFont('Report.ttf','Report','normal')
 doc.setFont('Report')
 doc.setProperties({title:'OrtoPan – RTG izvid'})
 const teal='#08685f',ink='#192f41',muted='#465f70'
 let appendix=attachment,limit=attachment?275:254
 const headings=new Set([growthKey,'Kakovost posnetka','Splošne ugotovitve','Zobni status','Zgornja čeljust','Spodnja čeljust','Alveolarna kost','Parodontalni status','Čeljustni kosti','Maksilarna sinusa','Čeljustna sklepa',...extraHeading,'Zaključek'])
 let y=0,bodyStart=0
 function write(txt,x,dy,size,color=ink,align='left'){
  doc.setTextColor(color);doc.setFontSize(size);doc.text(txt,x,dy,{align})
 }
 function lines(txt,size,width=177){
  doc.setFontSize(size)
  return doc.splitTextToSize(txt.normalize('NFC').replace(/\r\n?/g,'\n'),width)
 }
 function box(x,top,w,h,color){
  doc.setFillColor(color);doc.rect(x,top,w,h,'F')
 }
 function page(){
  if(y)doc.addPage()
  const draft=title.startsWith('OSNUTEK')
  const width=logo?Math.min(35,16*logo.ratio):0
  if(logo){
   const height=width/logo.ratio
   doc.addImage(logo.data,'JPEG',16,19-height/2,width,height,'clinic')
  }
  const left=logo?21+width:16
  box(left,12,9,1.1,teal)
  write(appendix?'OrtoPan   /   Ortopantomogram':'OrtoPan',left+12,13.8,10,teal)
  write(appendix?'Grafična priloga':'Ortopantomogram',left,25,20)
  box(143,15,51,11,draft?'#fff2dc':'#e3f4f0')
  write(title,168.5,22,10,draft?'#854301':teal,'center')
  y=33
  for(const field of providerHeader){
   for(const line of lines(field,10)){write(line,16,y,10,muted);y+=5.4}
  }
  const chart=meta.chart?lines('Številka kartoteke: '+meta.chart,10,105):[]
  const dentition=lines(caseLabel(meta),9.5,105)
  const rows=Math.max(2,chart.length+dentition.length)
  box(16,y-1,178,6+rows*6,'#eff5f6')
  box(16,y-1,1,6+rows*6,teal)
  y+=5.5
  write('Datum analize: '+formatDay(meta.analysis),190,y,9.5,ink,'right')
  if(meta.scan)write('Datum posnetka: '+formatDay(meta.scan),190,y+6,9.5,ink,'right')
  for(const [i,line] of [...chart,...dentition].entries())write(line,21,y+i*6,i<chart.length?10:9.5)
  y+=rows*6+8
  bodyStart=y
 }
 const ensure=h=>{if(y+h>limit)page()}
 function heading(label){
  if(label==='Zaključek')box(16,y-5.5,178,8.5,'#e3f4f0')
  box(16,y-4.1,1.1,5,teal)
  write(label,20,y,12.5,teal)
  y+=8
 }
 function addReview(){
  if(!documentation.length)return
  const body=documentation.slice(2).flatMap(note=>lines(note,10))
  ensure(Math.min(8+body.length*5,limit-bodyStart))
  heading(documentation[1])
  for(const line of body){ensure(5);write(line,16,y,10);y+=5}
  y+=4
 }
 page()
 if(attachment)addReview()
 if(!attachment){
  // Use tighter leading only when it keeps the complete report on one A4 page.
  const wrap=size=>entries.map(entry=>{
   const label=entry.trim()
   if(!label)return {space:true}
   if(prose&&headings.has(label))return {heading:label}
   // Wrap a measurement and its unit together. Restore ordinary spaces for PDF text extraction.
   const grouped=entry.replace(/\b\d+(?:[.,]\d+)?(?: × \d+(?:[.,]\d+)?)? (?:mm\b|%)/g,
    measure=>measure.replaceAll(' ','\u00a0'))
   return {text:lines(grouped,size).map(line=>line.replaceAll('\u00a0',' '))}
  })
  const estimate=(blocks,leading,gap)=>blocks.reduce((height,b)=>
   height+(b.space?1:b.heading?8:b.text.length*leading+gap),prose?0:8)
  const room=limit-bodyStart
  let size=10.5,leading=5.4,gap=2.9,blocks=wrap(size)
  if(estimate(blocks,leading,gap)<=room){
   const spacious=wrap(11.5)
   if(estimate(spacious,6.3,4)<=room){
    size=11.5;leading=6.3;gap=4;blocks=spacious
   }
  }else if(estimate(blocks,4.85,1.35)<=room){
   leading=4.85;gap=1.35
  }
  let pending=prose?'':'Ugotovitve'
  for(const block of blocks){
   if(block.space){if(!pending)y+=1;continue}
   if(block.heading){
    if(pending){ensure(16);heading(pending)}
    pending=block.heading
    continue
   }
   const full=(pending?8:0)+block.text.length*leading
   ensure(full<=room?full:(pending?8:0)+2*leading)
   if(pending){heading(pending);pending=''}
   for(const line of block.text){ensure(leading);write(line,16,y,size);y+=leading}
   y+=gap
  }
  if(pending){ensure(8);heading(pending)}
  addReview()
  // The blank line is for a handwritten signature, never an electronic signature.
  const signer=meta.readerName?lines(meta.readerName,9,175):[]
  doc.setDrawColor('#678291');doc.line(121,266,194,266)
  write('Podpis zdravnika',194,271,9,muted,'right')
  signer.forEach((name,i)=>write(name,194,275+i*4,9,ink,'right'))
  if(figures.length){
   appendix=true
   limit=275
   page()
  }
 }
 for(const [name,svg,caption] of figures){
  const {data,ratio}=await pdfImage(svg)
  const foot=lines(caption,9)
  const overhead=13+Math.min(foot.length,6)*4.5
  const available=(limit-y-overhead)/ratio
  const width=Math.min(178,available>=145?available:(limit-bodyStart-overhead)/ratio)
  const h=ratio*width
  ensure(h+overhead-0.01)
  heading(name)
  doc.addImage(data,'JPEG',(210-width)/2,y,width,h)
  y+=h+5
  for(const line of foot){ensure(4.5);write(line,16,y,9,muted);y+=4.5}
  y+=4
 }
 const total=doc.getNumberOfPages()
 for(let p=1;p<=total;p++){
  doc.setPage(p);doc.setDrawColor('#b6ced0');doc.line(16,281,194,281)
  write('OrtoPan   /   Ročni pregled',16,288,9,muted)
  write('Stran '+p+' / '+total,194,288,9,muted,'right')
 }
 return doc.output('blob')
}
