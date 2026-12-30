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
async function buildReport({entries,figures,meta,prose,providerHeader=[],title='OSNUTEK · RTG izvid'}){
 const doc=new window.jspdf.jsPDF({unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true})
 doc.addFileToVFS('Report.ttf',reportFont)
 doc.addFont('Report.ttf','Report','normal')
 doc.setFont('Report')
 doc.setProperties({title:'OrtoPan – RTG izvid'})
 let y=0,bodyStart=0
 function write(txt,x,dy,size,color='#172b41',align='left'){
  doc.setTextColor(color);doc.setFontSize(size);doc.text(txt,x,dy,{align})
 }
 function page(){
  if(y)doc.addPage()
  write('OrtoPan',16,18,19,'#08645e')
  write(title,194,18,10,'#486172','right')
  doc.setDrawColor('#9cbdbd');doc.line(16,23,194,23);y=30
  for(const field of providerHeader){
   for(const line of lines(field,10)){write(line,16,y,10);y+=6}
  }
  if(meta.chart){
   for(const line of lines('Številka kartoteke: '+meta.chart,10)){write(line,16,y,10);y+=6}
  }
  write('Datum analize: '+formatDay(meta.analysis),16,y,10,'#486172')
  if(meta.scan)write('Datum posnetka: '+formatDay(meta.scan),194,y,10,'#486172','right')
  y+=6;write(caseLabel(meta),16,y,10,'#486172');y+=10
  bodyStart=y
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
  // A paragraph taller than a fresh page must flow, even with a long provider header.
  const blockHeight=text.length*5.4+3
  if(blockHeight<=277-bodyStart)ensure(blockHeight)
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
