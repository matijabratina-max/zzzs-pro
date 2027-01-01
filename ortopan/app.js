const $=id=>document.getElementById(id)
const hideToothPreview=setupToothPreview()
const toolLayout=createToolLayout()
$('legend').innerHTML=legend(names.map((_,i)=>i))
for(const t of teeth)$('grid').append(createToothButton(t))
for(const name of regions)$('region').add(new Option(['Maksilarna sinusa','Čeljustnici'].includes(name)?name+' · splošna opomba':name,name))
for(const name of fields)$('region').add(new Option(name,name))
initAreaPalette()
$('areaTab').onclick=()=>openMap(fields[previousArea])
$('teethTab').onclick=()=>{$('region').selectedIndex=0;select('')}
// The nasal aperture and articular fossae are orientation guides only.
$('map').insertAdjacentHTML('afterbegin','<path class="mapGuide" pointer-events="none" stroke="#7393aa" stroke-width="2" fill="none" d="M10 55 Q34 24 68 59 T113 54 M630 55 Q606 24 572 59 T527 54 M320 16 L320 104 M317 26 C306 40 280 84 292 98 Q299 106 320 104 Q341 106 348 98 C360 84 334 40 323 26 M300 84 Q311 78 305 90 M340 84 Q329 78 335 90 M72 42 Q138 2 216 9 M568 42 Q502 2 424 9"/>')
fields.forEach((name,i)=>{
 const svg=$('map'),[x,y]=points[i],mirror=[1,4,7].includes(i)?'translate(640 0) scale(-1 1)':''
 svg.insertAdjacentHTML('beforeend','<g tabindex="0" role="button" id="shape'+i+'"><path transform="'+mirror+'" d="'+shapes[i]+'"/><text x="'+x+'" y="'+(y-1)+'">'+labels[i]+'</text><text x="'+x+'" y="'+(y+19)+'" id="sign'+i+'"></text></g>')
 const btn=document.createElement('button')
 btn.id='area'+i
 btn.innerHTML='<span>'+labels[i]+'</span><small></small>'
 $('areaButtons').append(btn)
 btn.onclick=()=>paintArea(i)
 bindSvgActivation($('shape'+i),btn.onclick)
})
$('general').onclick=$('region').onchange=()=>select('')
$('prev').onclick=()=>moveRegion(-1)
$('next').onclick=()=>moveRegion(1)
function update(tags,landmarks=record()?.landmarks||{},finding,sites){
 if(examIdentity.locked)return
 exam.save(key(),tooth,{n:$('note').value,tags,landmarks,finding,sites})
 render()
}
$('note').oninput=()=>{
 if(examIdentity.locked)return
 const r=record(),n=$('note').value
 if(!r&&key()===regions[6]){
  conclusionReview.write(n)
  render()
  return
 }
 // Only the first or last nonblank character changes chart markers.
 if(!r||Boolean(r.n.trim())!==Boolean(n.trim()))return update(r?.tags||[])
 const i=exam.rows.indexOf(r)
 exam.save(key(),tooth,{n})
 const saved=record()
 const entry=$('list').children[i]
 entry.sourceRow=saved
 setEntryText(entry.firstChild,desc(saved,i))
 invalidateReport(undefined,Boolean(r.t))
}
$('erase').onclick=()=>{if(!examIdentity.locked&&record()&&confirm('Počistim vnos za '+key()+'?')){exam.remove(key());$('note').value='';render()}}
initCaseData()
setupPrint()
exportReview.setup()
$('copy').onclick=async function copyReport(){
 if(!ready(undefined,undefined,copyReport))return
 const text=summary(),request=++copyRevision
 // Never reopen an earlier report when the clipboard responds after an edit.
 try{await navigator.clipboard.writeText(text)}
 catch{
  if(request===copyRevision)prompt('Kopiraj besedilo',text)
  return
 }
 if(request!==copyRevision)return
 putText($('hint'),'Izvid kopiran.')
 setTimeout(()=>{if(request===copyRevision)putText($('hint'),'')},2400)
}
$('perioEdit').onclick=()=>{
 $('region').value=regions[2];select('')
 $('formBox').scrollIntoView?.({block:'nearest'})
}
$('perioPanel').ontoggle=renderPeriodontium
initDentition()
setupExtraRegions()
setupJaw()
setupToothTools()
setupMulti()
syncDentition()
setupTimer()
setupProse()
select('')
$('compact').onclick=()=>{
 const small=$('scroll').classList.toggle('small')
 $('compact').setAttribute('aria-pressed',String(small))
 $('compact').textContent=small?'Povečaj shemo':'Celotna shema'
}
initHistory()
function setupExtraRegions(){
 for(const [keys,holder] of [[otherRegions,'extraButtons'],[jointKeys,'jointButtons']]){
  for(const k of keys){
   if(k!==regions[4])$('region').add(new Option(k,k))
   const b=document.createElement('button')
   b.id='extra'+extras.indexOf(k)
   const title=document.createElement('span')
   title.textContent=k===regions[4]?'Primerjava obeh sklepov':k
   b.append(title,document.createElement('small'))
   b.onclick=()=>extraTarget(k)
   $(holder).append(b)
  }
 }
 $('showJoints').onclick=()=>openMap(lastJoint)
 $('showNeck').onclick=()=>openMap(septum)
}
