// Fields are stored with the finding that owns them. Empty fields never enter the report.
const percent=Array.from({length:21},(_,i)=>(i*5)+' %')
function detailFields(t,id,values){
 const top=upperArch(t),n=isMilk(t)&&+t[1]>=4?6:+t[1],front=n<=3
 const surfaces=['M',front?'I':'O','D','V',top?'P':'L']
 const roots=n>=6?(top?['Meziobukalna','Distobukalna','Palatinalna']:['Mezialna','Distalna']):n>3&&top?['Bukalna','Palatinalna','Enojna']:['Enojna','Bukalna','Lingvalna']
 const canals=n>=6?(top?['MB1','MB2','DB','P']:['MB','ML','D','DB','DL']):['En kanal','B',top?'P':'L']
 const unknown='Ni ocenljivo'
 const edge=['Brez vidne špranje','Vidna špranja','Previs','Kratek rob',unknown]
 const f=(key,title,items,multi=false)=>({key,title,items,multi})
 const sides=f('sides','Ploskve',surfaces,true)
 const root=f('roots','Korenina',[...roots,'Druga'],true)
 const bone=[f('mes','Mezialno · ocena',[...percent,unknown]),f('dist','Distalno · ocena',[...percent,unknown])]
 const shapes=f('shape','Vzorec',['Horizontalna','Vertikalna','Kombinirana',unknown])
 switch(id){
 case 3:{
  const first=values.type==='Koreninski'?crossingDepth:'Sklenina'
  return [sides,f('type','Vrsta',['Primarni','Sekundarni','Koreninski',unknown]),f('depth','Vidni obseg',[first,'Dentin','V bližini pulpe',unknown])]
 }
 case 4:return [sides,f('margin','Rob',['Brez vidne nepravilnosti','Previs','Robna špranja','Fraktura zalivke',unknown]),f('place','Mesto spremembe',surfaces,true)]
 case 5:return [f('role','Vloga',['Samostojna prevleka','Nosilec mostička','Spojena prevleka']),f('fit','Robno prileganje',edge),f('place','Mesto spremembe',surfaces,true)]
 case 6:return [f('type','Vrsta člena',['Vmesni člen','Mezialni previsni člen','Distalni previsni člen']),f('fit','Odnos do grebena',['Stik','Razmik',unknown])]
 case 7:return [f('prost','Nadgradnja',['Brez nadgradnje','Prevleka','Nosilec mostička','Sidrni element',unknown]),f('mes','Marginalna izguba M · ocena',['0 mm',...mm,'> 10 mm',unknown]),f('dist','Marginalna izguba D · ocena',['0 mm',...mm,'> 10 mm',unknown]),f('luc','Periimplantatna radiolucenca',['Vidna','Ni vidna',unknown])]
 case 8:{
 const channels=f('channels','Kanali',[...canals,'Drugi'],true)
 const selected=values.channels||[]
 const fields=[channels]
 for(const name of selected.length&&!values.lenSkupaj&&!values.homSkupaj?selected:['Skupaj',...selected]){
  const label=name==='Skupaj'?name:canalName(name)
  fields.push(f('len'+name,label+' · dolžina',['Do apeksa','Do 2 mm pred apeksom','Več kot 2 mm pred apeksom','Preko apeksa','Brez vidne polnitve',unknown,...(name==='Skupaj'?[]:canalDistances)]))
  if(values['len'+name]!=='Brez vidne polnitve')fields.push(f('hom'+name,label+' · homogenost',['Homogena','Nehomogena',unknown]))
 }
 fields.push(f('extra','Dodatno',['Zatiček','Odlomljen instrument','Sum na neobdelan kanal','Sum na perforacijo'],true))
 return fields
 }
 case 9:return [root,f('diam','Največji premer · ocena',[...mm,...Array.from({length:20},(_,i)=>(i+11)+' mm'),'> 30 mm',unknown]),f('border','Omejenost',['Ostro omejena','Neostro omejena',unknown]),f('look','Videz',['Radiolucentna','Radiopačna','Mešana',unknown])]
 case 10:{
  const list=[shapes,...bone,f('defect','Vertikalni defekt',['Mezialno','Distalno','Obojestransko',unknown])]
  for(const [side,k] of [['Mezialno','depthM'],['Distalno','depthD']]){
   if([side,'Obojestransko'].includes(values.defect))list.push(f(k,side+' · ocenjena globina defekta',[...mm,'> 10 mm',unknown]))
  }
  return list
 }
 case 16:return [f('location','Vidne obloge',['Mezialno','Distalno'],true)]
 case 11:return [f('look','Radiolucenca v furkaciji',['Vidna','Sumljiva',unknown]),f('location','Mesto',['Mezialno','Distalno','Bukalno',top?'Palatinalno':'Lingvalno'],true)]
 case 12:{
  const list=[
   f('angle','Angulacija',['Vertikalna','Mezioangularna','Distoangularna','Horizontalna','Invertirana','Druga',unknown]),
   f('depth','Višina krone',['V višini okluzalne ravnine ali višje','Med okluzalno ravnino in vratom','Apikalno od vratu',unknown]),
   f('near','Sosednji zob',['Brez vidnega prekrivanja','Projekcijsko prekrivanje','Sum na resorpcijo','Sosednji zob manjka',unknown])
  ]
  if(values.depth&&values.depth!==unknown){
   const others=[...teeth,...primary].filter(k=>k!==t&&upperArch(k)===top)
   list.push(f('reference','Referenčni zob za višino krone',others))
  }
  return list
 }
 case 13:return [root,f('level','Lega',['Nad alveolarnim grebenom','V nivoju grebena','Pod grebenom',unknown])]
 case 14:return [root,f('type','Vrsta',['Notranja','Zunanja',unknown]),f('level','Mesto',['Cervikalno','Srednja tretjina','Apikalno',unknown])]
 case 15:return [root,f('level','Mesto',['Krona','Vrat','Korenina',unknown]),f('direction','Smer',['Prečna','Vzdolžna','Poševna',unknown])]
 default:return []
 }
}
// Display each canal once, keeping the original field keys and stored values.
function canalField(id,f){
 if(id!==8||!/^(len|hom)/.test(f.key))return null
 const code=f.key.slice(3)
 const name=code==='Skupaj'?'Skupna ocena':canalName(code)
 return {code,name:name[0].toUpperCase()+name.slice(1),label:f.key.startsWith('len')?'Dolžina':'Homogenost'}
}
function fillDetailSelect(input,id,f,value){
 input.add(new Option('—',''))
 const channel=canalField(id,f)
 if(channel)input.setAttribute('aria-label',channel.name+' · '+lengthLabel(channel,value))
 if(channel&&f.key.startsWith('len')&&channel.code!=='Skupaj'){
  const group=label=>{
   const el=document.createElement('optgroup')
   el.label=label;input.append(el);return el
  }
  const estimate=group('Opisna ocena'),distance=group('Razdalja pred apeksom')
  for(const k of f.items){
   const mm=distanceBeforeApex(k)
   if(mm===null)estimate.append(new Option(k,k))
   else distance.append(new Option(k.split(' pred ')[0],k))
  }
 }else for(const k of f.items)input.add(new Option(k,k))
 // Display an incompatible saved assessment for correction, never as a new choice.
 if(id===3&&f.key==='depth'&&value&&!f.items.includes(value)){
  const saved=new Option(value+' · preveri',value)
  saved.disabled=true;input.add(saved)
 }
 input.value=value||''
}
function lengthLabel(field,value){
 return distanceBeforeApex(value)!==null?'Razdalja pred apeksom':field.label
}
function sharedCaption(v){
 return 'Skupna ocena · '+[v.lenSkupaj,v.homSkupaj].filter(Boolean).join(' · ')
}
function canalSection(code,name,v){
 const summary=code==='Skupaj'&&v.channels?.length
 const section=document.createElement(summary?'details':'div')
 section.className='canalSection'
 section.dataset.canalGroup=code
 const head=document.createElement(summary?'summary':'strong')
 head.textContent=name
 section.append(head)
 if(summary){
  head.textContent=sharedCaption(v)
  const note=document.createElement('small')
  note.textContent='Skupna ocena ostane v izvidu. Če želiš le ocene po kanalih, počisti obe polji z izbiro »—«.'
  section.append(note)
 }
 return section
}
function detailText(r,tag){
 const id=choices.indexOf(tag),v=r.details?.[id]
 if(!v)return tag
 if(id===8){
  const parts=[]
  for(const code of ['Skupaj',...(v.channels||[])]){
   const len=v['len'+code],hom=v['hom'+code]
   if(code==='Skupaj'&&!len&&!hom)continue
   const label=code==='Skupaj'?'Skupna ocena':canalName(code)
   const values=[len&&'dolžina – '+len,hom&&'homogenost – '+hom].filter(Boolean)
   parts.push([label,values.join(', ')].filter(Boolean).join(' '))
  }
  if(v.extra?.length)parts.push('Dodatno – '+v.extra.join(', '))
  return parts.length?tag+' ('+parts.join(' · ')+')':tag
 }
 const fields=detailFields(r.t,id,v)
 const parts=fields.filter(f=>v[f.key]?.length).map(f=>{
  const value=v[f.key]
  const text=Array.isArray(value)?value.join(f.key==='sides'?'':', '):value
  return f.key==='sides'?text:f.title.replace(' · ocena',' (ocena)').replace(' · ',' ')+' – '+text
 })
 if(id===4)for(const edge of v.edges||[])parts.push(edge.margin+(edge.place?.length?' – '+edge.place.join(''):''))
 return parts.length?tag+' ('+parts.join(', ')+')':tag
}
function confirmCariesType(t,v,type){
 if(!detailProblems(3,{...v,type}).length)return true
 if(!confirm('Zob '+t+' · izbrana vrsta kariesa ni združljiva z oceno »'+v.depth+'«. Spremenim vrsto in počistim to oceno?'))return false
 delete v.depth
 return true
}
// Always permit removal, including from an inconsistent recovered selection.
function toggleDetailValues(f,current,value,alert){
 const removing=current.includes(value)
 const next=f.items.filter(x=>x===value?!removing:current.includes(x))
 const issue=removing?'':f.key==='channels'?channelConflict(next):f.key==='roots'?rootConflict(next):''
 alert.textContent=issue
 return issue?null:next
}
function changeDetail(id,f,value){
 if(examIdentity.locked)return
 const r=record(),v={...r.details?.[id]}
 if(id===12&&f.key==='reference'){
  const issue=referenceError(r.t,value,exam.get(value))
  $('conflict').textContent=issue
  if(issue)return false
 }
 if(id===3&&f.key==='type'&&!confirmCariesType(r.t,v,value))return false
 if(id===3&&f.key==='depth'){
  const issue=detailProblems(3,{...v,depth:value})[0]
  $('conflict').textContent=issue||''
  if(issue)return false
 }
 if(f.multi){
  value=toggleDetailValues(f,v[f.key]||[],value,$('conflict'))
  if(!value)return
 }
 if(!confirmHiddenDetails(tooth,id,v,{...v,[f.key]:value}))return false
 if(value.length)v[f.key]=value
 else delete v[f.key]
 const available=detailFields(r.t,id,v).map(item=>item.key)
 for(const k in v)if(!(id===4&&k==='edges')&&!available.includes(k))delete v[k]
 exam.save(r.key,r.t,{finding:[id,v]})
 render()
}
function renderDetails(){
 const area=$('details'),r=record()
 // A sequence of fillings or caries uses the same controls within a surface set.
 const sameFields=tooth&&r?.tags.length&&r.tags.every(tag=>tag===choices[3]||tag===choices[4])
 const layout=sameFields?[upperArch(tooth),+tooth[1]<=3]:tooth
 const sig=JSON.stringify([layout,r?.tags,r?.details])
 if(area.dataset.sig===sig)return
 area.dataset.sig=sig
 area.replaceChildren()
 if(!tooth||!r)return
 for(const tag of r.tags){
  const id=choices.indexOf(tag),v=r.details?.[id]||{},items=detailFields(tooth,id,v)
  if(!items.length)continue
  const box=document.createElement('fieldset'),head=document.createElement('legend')
  head.textContent=tag;box.append(head)
  if(id>4&&window.editFinding&&$('findingDialog')?.showModal){
   const b=document.createElement('button')
   b.className='multi';b.textContent='Podrobni vnos · '+tag
   b.onclick=()=>changeTooth(id,false,true)
   box.append(b)
  }
  if(id===4&&window.editCrown&&$('crownEditor')?.showModal){
   const b=document.createElement('button')
   b.className='multi';b.textContent='Spremembe roba in sekundarni karies'
   b.onclick=()=>editCrown(4,'place',(values,secondary)=>update(record().tags,undefined,[4,values,secondary]))
   box.append(b)
   if(v.edges?.length){
    const summary=document.createElement('small')
    summary.className='multi'
    summary.textContent=[v,...v.edges].map(e=>e.margin+(e.place?.length?' · '+e.place.join(''):'')).join(' / ')
    box.append(summary)
   }
  }
  let canalBox
  for(const f of items){
   if(id===4&&v.edges?.length&&f.key!=='sides')continue
   const channel=canalField(id,f)
   if(channel&&channel.code!==canalBox?.dataset.canalGroup){
    canalBox=canalSection(channel.code,channel.name,v)
    box.append(canalBox)
   }
   const el=document.createElement(f.multi?'div':'label')
   el.dataset.field=f.key;el.dataset.finding=id
   const label=document.createElement('span');label.textContent=channel?lengthLabel(channel,v[f.key]):f.title;el.append(label)
   if(f.multi){
    el.className='multi'
    const row=document.createElement('div');row.className='row'
    for(const value of f.items){
     const b=document.createElement('button'),active=v[f.key]?.includes(value)||false
     b.textContent=value;b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active))
     if(f.key==='channels'){
      b.title=canalName(value)
      b.setAttribute('aria-label',value+' · '+b.title)
     }
     b.onclick=()=>changeDetail(id,f,value)
     row.append(b)
    }
    if((id===3||id===4)&&['sides','place'].includes(f.key)&&window.editCrown&&$('crownEditor')?.showModal){
     const edit=document.createElement('button')
     edit.textContent=f.key==='place'?'Prikaži rob na zobu':'Označi na zobu'
     edit.onclick=()=>editCrown(id,f.key,(values,secondary)=>update(record().tags,undefined,[id,values,secondary]))
     row.append(edit)
    }
    el.append(row)
    if(f.key==='channels'&&v.channels?.length){
     const preview=document.createElement('div'),desc=document.createElement('small')
     preview.className='canalPreview'
     preview.innerHTML=symbol(tooth,[8],r.details)
     desc.textContent='Število označenih kanalov: '+v.channels.length+'. Črte prikazujejo kanale shematsko, brez ocene dolžine polnitve. Črtkano označuje vnos »Brez vidne polnitve«.'
     preview.append(desc);el.append(preview)
    }
   }else{
    const s=document.createElement('select')
    fillDetailSelect(s,id,f,v[f.key])
    s.onchange=()=>{if(changeDetail(id,f,s.value)===false)s.value=v[f.key]||''}
    el.append(s)
   }
   const parent=channel?canalBox:box
   parent.append(el)
  }
  if(id===10){
   const preview=document.createElement('div'),desc=document.createElement('small')
   preview.className='canalPreview multi'
   preview.innerHTML=symbol(tooth,[10],r.details)
   desc.textContent='Mezialno – '+(v.mes||'brez vnosa')+' · Distalno – '+(v.dist||'brez vnosa')+'. Višina kosti je shematska. Vprašaj označuje neocenljivo stran.'
   preview.append(desc);box.append(preview)
  }
  if(items.some(f=>f.key==='sides')){
   const tip=document.createElement('small');tip.className='multi'
   tip.textContent='M mezialno · D distalno · V vestibularno · '+(upperArch(tooth)?'P palatinalno':'L lingvalno')+' · '+(+tooth[1]<=3?'I incizalno':'O okluzalno')
   box.append(tip)
  }
  area.append(box)
 }
}
function addBoneFinding(density,scroll=true){
 if(part()<2||examIdentity.locked)return false
 if(record()?.tags.some(x=>exclusive.has(x))&&!confirm('Odstranim dosedanjo oceno področja in dodam spremembo?'))return false
 exam.addLesion(key(),density)
 render()
 if(scroll)$('bones').querySelector('fieldset:last-child')?.scrollIntoView?.({block:'nearest'})
 return true
}
// Free-text descriptions must not be duplicated in data-* attributes.
let boneSignature
function renderBones(){
 const root=$('bones'),i=part(),r=record(),items=r?.lesions||[]
 const sig=i<2?'off':JSON.stringify([i,items])
 if(boneSignature===sig)return
 boneSignature=sig
 root.hidden=i<2
 root.replaceChildren()
 if(i<2)return
 const make=(parent,tag,text)=>{
  const el=document.createElement(tag)
  if(text)el.textContent=text
  parent.append(el);return el
 }
 make(root,'b','Kostne spremembe · '+items.length)
 make(root,'small','Vsaka izbira doda samostojno spremembo v izbrano področje. Mere so ocene na posnetku.')
 const add=make(root,'div');add.className='row'
 const schema=lesionFields(i)
 for(const density of schema[0][2]){
  const btn=make(add,'button','+ '+density.replace('Kostna sprememba neopredeljenega videza','Neopredeljena sprememba'))
  btn.onclick=()=>addBoneFinding(density)
 }
 items.forEach((v,n)=>{
  const box=make(root,'fieldset')
  make(box,'legend','Sprememba '+(n+1)+' · '+labels[i])
  for(const [k,title,values] of schema){
   const label=make(box,'label',title)
   const measure=k==='width'||k==='height'
   const input=make(label,values?'select':k==='note'?'textarea':'input')
   input.dataset.bone=k
   if(values){
    if(k!=='density')input.add(new Option('—',''))
    values.forEach(x=>input.add(new Option(x,x)))
   }else{
    input.autocomplete='off';input.spellcheck=false
    input.maxLength=measure?10:500
    if(measure)input.inputMode='decimal'
    if(k==='note')label.className='wide'
   }
   input.value=v[k]||''
   const siteHint=k==='site'?make(label,'small'):null
   function checkLocation(){
    if(!siteHint)return
    const issue=lesionSiteIssue(i,input.value)
    input.setAttribute('aria-invalid',String(!!issue?.error))
    siteHint.hidden=!issue
    siteHint.textContent=issue?.message||''
   }
   checkLocation()
   const group=values?buttonField(title,input):null
   if(group)label.replaceWith(group)
   input[values?'onchange':'oninput']=()=>{
    group?.sync()
    if(examIdentity.locked)return
    exam.editLesion(key(),n,k,input.value)
    boneSignature=JSON.stringify([i,record().lesions])
    if(measure)input.setAttribute('aria-invalid',String(!validMeasure(input.value)))
    checkLocation()
    render()
   }
  }
  const remove=make(box,'button','Odstrani spremembo '+(n+1))
  remove.className='wide'
  remove.onclick=()=>{
   if(!confirm('Odstranim spremembo '+(n+1)+' in njen opis?'))return
   if(examIdentity.locked)return
   exam.removeLesion(key(),n)
   render()
  }
 })
}

// Draw only recorded values. Each half of a tooth has its own observation.
function periodontalFigure(preview=false){
 const records=new Map(exam.rows.filter(r=>r.t).map(r=>[r.t,r]))
 if(!preview&&![...records.values()].some(r=>[10,11,16].some(i=>r.tags.includes(choices[i]))))return null
 const legend='Mezialna ocena je bližje sredini sheme, distalna je na zunanji strani zoba. Odstotki označujejo ocenjeno izgubo kosti. Rumena črta povezuje sosednje ocene. Vprašaj pomeni, da ocena ni mogoča, prazno mesto pa pomeni manjkajoč podatek. V – vertikalni defekt, F – vnos o furkaciji, MO – mineralizirane obloge.'
 const text=(x,y,value,color='#d2e3ef',size=16)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'">'+value+'</text>'
 let svg='<svg viewBox="0 0 1024 394" xmlns="http://www.w3.org/2000/svg" font-family="sans-serif" text-anchor="middle"><rect width="1024" height="394" fill="#101d2a"/>'
 for(const [jaw,base,dir] of [[0,124,-1],[1,270,1]]){
  for(const p of [0,50,100]){
   const y=base+dir*p
   svg+='<path d="M56 '+y+'H1000" stroke="#354658" stroke-dasharray="4 4"/>'+text(27,y+5,p+' %','#afc6db',14)
  }
  let last=null
  for(let n=0;n<16;n++){
   const t=teeth[16*jaw+n],r=records.get(t),v=r?.details?.[10]||{},x=84+59*n
   const has=i=>r?.tags.includes(choices[i])
   const left=n<8?['dist','mes']:['mes','dist']
   const marks=[has(11)?'F':'',has(16)?'MO':''].filter(Boolean).join(' ')
   svg+=text(x,base-dir*45,t,r?'#72ead2':'#91a7bc',19)
   if(marks)svg+=text(x,base-dir*62,marks,'#d7ec75',14)
   for(const [j,key] of left.entries()){
    const X=x+(j?15:-15),value=v[key],pct=parseInt(value,10)
    const defect=has(10)&&[key==='mes'?'Mezialno':'Distalno','Obojestransko'].includes(v.defect)
    if(defect)svg+=text(X,base+dir*113+5,'V','#ff957c',15)
    if(!has(10)||!Number.isFinite(pct)){
     if(has(10)&&value==='Ni ocenljivo')svg+=text(X,base-dir*21,'?','#cfb9ff')
     last=null;continue
    }
    const Y=base+dir*pct
    if(last)svg+='<path d="M'+last.x+' '+last.y+'L'+X+' '+Y+'" fill="none" stroke="#e7b554" stroke-width="3"/>'
    svg+='<circle data-site="'+t+'-'+key+'" cx="'+X+'" cy="'+Y+'" r="4.3" fill="#ffe397"/>'
    svg+=text(X,base-dir*21,pct,'#ffdb93',14)
    last={x:X,y:Y}
   }
  }
 }
 svg+='<path d="M55 197H1000M526 10V384" stroke="#4d6176"/></svg>'
 return ['Parodontalna shema',svg,legend]
}
function renderPeriodontium(){
 const status=exam.rows.find(r=>r.key===regions[2])
 putText($('perioStatus'),status?.tags[0]||'')
 const panel=$('perioPanel')
 const graph=$('perioGraph')
 if(!panel.open){if(graph.firstChild)graph.replaceChildren();graph.lastDrawing='';return}
 const [,svg,legend]=periodontalFigure(true)
 if(graph.firstChild&&graph.lastDrawing===svg)return
 graph.lastDrawing=svg
 $('perioGraph').innerHTML=svg
 putText($('perioLegend'),legend)
}
