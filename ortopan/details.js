// Display names and locatives share the same internal channel identifiers.
const canalNames={
 MB1:['prvi meziobukalni','prvem meziobukalnem'],
 MB2:['drugi meziobukalni','drugem meziobukalnem'],
 MB:['meziobukalni','meziobukalnem'],ML:['meziolingvalni','meziolingvalnem'],
 DB:['distobukalni','distobukalnem'],DL:['distolingvalni','distolingvalnem'],
 P:['palatinalni','palatinalnem'],D:['distalni','distalnem'],
 B:['bukalni','bukalnem'],L:['lingvalni','lingvalnem'],
 'En kanal':['en','enem'],Drugi:['drug','drugem']
}
function canalName(code,locative=false){
 const name=canalNames[code]
 return name?name[+locative]+(locative?' kanalu':' kanal'):code
}
function canalDrawing(t,v={}){
 const selected=v.channels||[],molar=+t[1]>=(isMilk(t)?4:6),anterior=+t[1]<4
 if(!selected.length)return '<rect x="14" y="37" width="16" height="9" rx="3" fill="'+colors[8]+'"/>'
 // The paths show selected canals in projection. They do not measure filling length.
 const mesialRight=patientRight(t)
 const lanes=selected.map(c=>{
  if(anterior)return 0
  if(!molar)return c==='B'?-1:c==='P'||c==='L'?1:0
  if(c.startsWith('M'))return mesialRight?1:-1
  if(c.startsWith('D'))return mesialRight?-1:1
  return upperArch(t)?0:(mesialRight?-1:1)
 })
 let svg=''
 if(molar&&+t<30)svg+='<path d="M16 43 Q18 12 22 12 Q26 12 28 43" fill="#304357" stroke="#8299af" stroke-width="1.3"/>'
 selected.forEach((c,i)=>{
  const lane=lanes[i],num=lanes.filter(l=>l===lane).length
  const offset=lanes.slice(0,i).filter(l=>l===lane).length-(num-1)/2
  const start=22+lane*(molar?11:6)+offset*(anterior?3.3:3.4)
  const tip=22+lane*(molar?9:5)+offset*(anterior?3.5:3.6)
  const finish=22+lane*(molar?8:5)+offset*3.6
  const y=anterior?26:molar?16:lane?20:32
  const dash=(v['len'+c]||v.lenSkupaj)==='Brez vidne polnitve'?' stroke-dasharray="3 3"':''
  svg+='<path data-canal="'+c+'" d="M'+start+' '+y+' Q'+tip+' 34 '+finish+' 48" stroke="'+colors[8]+'" stroke-width="'+(num>2?1.7:anterior?2:2.4)+'" stroke-linecap="round" fill="none"'+dash+'/>'
 })
 return svg
}
// Fields are stored with the finding that owns them. Empty fields never enter the report.
const mm=Array.from({length:20},(_,i)=>((i+1)/2).toLocaleString('sl-SI')+' mm')
// Keep qualitative ranges separate from distances explicitly entered by the reader.
const canalDistances=mm.map(value=>value+' pred apeksom')
function distanceBeforeApex(value){
 const i=canalDistances.indexOf(value)
 return i<0?null:(i+1)/2
}
function compatibleLengths(overall,individual){
 if(!overall||!individual||overall===individual)return true
 const distance=distanceBeforeApex(individual)
 return distance!==null&&overall===(distance<=2?'Do 2 mm pred apeksom':'Več kot 2 mm pred apeksom')
}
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
 case 3:return [sides,f('type','Vrsta',['Primarni','Sekundarni','Koreninski',unknown]),f('depth','Vidni obseg',['Sklenina','Dentin','V bližini pulpe',unknown])]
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
 case 12:return [f('angle','Angulacija',['Vertikalna','Mezioangularna','Distoangularna','Horizontalna','Invertirana','Druga',unknown]),f('depth','Višina krone glede na sosednji zob',['V višini okluzalne ravnine ali višje','Med okluzalno ravnino in vratom','Apikalno od vratu',unknown]),f('near','Sosednji zob',['Brez vidnega prekrivanja','Projekcijsko prekrivanje','Sum na resorpcijo','Sosednji zob manjka',unknown])]
 case 13:return [root,f('level','Lega',['Nad alveolarnim grebenom','V nivoju grebena','Pod grebenom',unknown])]
 case 14:return [root,f('type','Vrsta',['Notranja','Zunanja',unknown]),f('level','Mesto',['Cervikalno','Srednja tretjina','Apikalno',unknown])]
 case 15:return [root,f('level','Mesto',['Krona','Vrat','Korenina',unknown]),f('direction','Smer',['Prečna','Vzdolžna','Poševna',unknown])]
 default:return []
 }
}
function detailText(r,tag){
 const id=choices.indexOf(tag),v=r.details?.[id]
 if(!v)return tag
 const fields=detailFields(r.t,id,v)
 const parts=fields.filter(f=>v[f.key]?.length).map(f=>{
  const value=v[f.key]
  const text=f.key==='channels'?value.map(c=>canalName(c)).join(', '):Array.isArray(value)?value.join(f.key==='sides'?'':', '):value
  return f.key==='sides'?text:f.title.replace(' · ocena',' (ocena)').replace(' · ',' ')+' – '+text
 })
 if(id===4)for(const edge of v.edges||[])parts.push(edge.margin+(edge.place?.length?' – '+edge.place.join(''):''))
 return parts.length?tag+' ('+parts.join(', ')+')':tag
}
function changeDetail(id,f,value){
 const r=record(),all=r.details??={},v=all[id]??={}
 if(f.multi){
  const current=v[f.key]||[]
  if(f.key==='channels'&&!current.includes(value)&&value!=='Drugi'&&
     ((value==='En kanal'&&current.some(c=>c!=='Drugi'))||(value!=='En kanal'&&current.includes('En kanal')))){
   $('conflict').textContent='Najprej odstrani oznako »En kanal« ali posamezne poimenovane kanale.'
   return
  }
  $('conflict').textContent=''
  value=f.items.filter(x=>x===value?!current.includes(x):current.includes(x))
 }
 if(!confirmHiddenDetails(tooth,id,v,{...v,[f.key]:value})){
  $('details').dataset.sig='';renderDetails();return
 }
 if(value.length)v[f.key]=value
 else delete v[f.key]
 const available=detailFields(r.t,id,v).map(item=>item.key)
 for(const k in v)if(!(id===4&&k==='edges')&&!available.includes(k))delete v[k]
 if(!Object.keys(v).length)delete all[id]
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
  for(const f of items){
   if(id===4&&v.edges?.length&&f.key!=='sides')continue
   const el=document.createElement(f.multi?'div':'label')
   el.dataset.field=f.key;el.dataset.finding=id
   const label=document.createElement('span');label.textContent=f.title;el.append(label)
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
     desc.textContent='Število označenih kanalov: '+v.channels.length+' · '+v.channels.map(c=>canalName(c)).join(', ')+'. Črte prikazujejo kanale shematsko, brez ocene dolžine polnitve. Črtkano označuje vnos »Brez vidne polnitve«.'
     preview.append(desc);el.append(preview)
    }
   }else{
    const s=document.createElement('select')
    s.add(new Option('—',''))
    for(const name of f.items)s.add(new Option(name,name))
    s.value=v[f.key]||''
    s.onchange=()=>changeDetail(id,f,s.value)
    el.append(s)
   }
   box.append(el)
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
function surfaceDrawing(t,ids,d){
 const left=patientRight(t)
 const x=left?31:13
 const pos={M:[x,59],D:[44-x,59],V:[22,51],L:[22,67],P:[22,67],O:[22,59],I:[22,59]}
 let art=''
 for(const i of [4,3]){
  if(!ids.includes(i))continue
  const sides=d?.[i]?.sides
  if(!sides?.length)continue
  for(const side of sides){
   const [cx,cy]=pos[side]
   art+=i===4?'<rect x="'+(cx-5)+'" y="'+(cy-4)+'" width="10" height="8" rx="1.5" fill="#64bbff" stroke="#17385d"/>':'<circle cx="'+cx+'" cy="'+cy+'" r="3.7" fill="'+(d?.[3]?.type==='Sekundarni'?'#ff9b49':'#ff667d')+'" stroke="#6b192e"/>'
  }
 }
 if(ids.includes(4)&&d?.[4]){
  const margins=[d[4],...(d[4].edges||[])]
  for(const s of new Set(margins.flatMap(edge=>edge.place||[]))){
   if(!pos[s])continue
   const [cx,cy]=pos[s]
   art+='<path d="M'+(cx-4)+' '+(cy+5)+'h8" stroke="#f6c471" stroke-width="2.4" stroke-linecap="round"/>'
  }
 }
 return art
}

// Separate findings within one jaw region. Unselected features stay unspecified.
function lesionFields(i){
 const upper=i<5
 return [
  ['density','Radiološki videz',[...boneTags.slice(2,5),'Kostna sprememba neopredeljenega videza']],
  ['site','Natančnejša lega ali regija FDI'],
  ['chambers','Zgradba',['Unilokularna','Multilokularna','Ni ocenljivo']],
  ['border','Omejenost',['Jasno omejena','Nejasno omejena','Ni ocenljivo']],
  ['rim','Rob',['Kortificiran','Delno kortificiran','Nekortificiran','Ni ocenljivo']],
  ['shape','Oblika',['Okrogla','Ovalna','Nepravilna','Lobulirana','Ni ocenljivo']],
  ['width','Ocenjena širina (mm)'],['height','Ocenjena višina (mm)'],
  ['teeth','Odnos do sosednjih zob',['Brez vidnega stika','V projekciji apeksov','Med koreninami','Ob kroni zoba','Projekcijsko prekrivanje','Ni ocenljivo']],
  ['shift','Dislokacija zob',['Vidna','Ni vidna','Ni ocenljivo']],
  ['rootShift','Dislokacija korenin',['Vidna','Ni vidna','Ni ocenljivo']],
  ['resorption','Resorpcija korenin',['Vidna','Ni vidna','Ni ocenljivo']],
  ['relation',upper?'Odnos do dna maksilarnega sinusa':'Odnos do mandibularnega kanala',
    ['Brez projekcijskega prekrivanja','Projekcijsko prekrivanje','V neposredni bližini','Odmik','Prekinitev konture','Ni ocenljivo']],
  ['note','Dodatni opis spremembe']
 ]
}
function validMeasure(v){
 return !v||(/^\d+(?:[.,]\d+)?$/.test(v)&&Number(v.replace(',','.'))>0)
}
function lesionText(v,index,i){
 const parts=[],attrs=[]
 const location=v.site?.trim()
 const place=(i<5?'V zgornji':'V spodnji')+' čeljusti '+['desno','spredaj','levo'][(i-2)%3]
 const size=x=>x.replace('.',',')
 const w=v.width,h=v.height
 if(validMeasure(w)&&validMeasure(h)){
  if(w&&h)attrs.push('ocenjene velikosti '+size(w)+' × '+size(h)+' mm')
  else if(w||h)attrs.push('ocenjene '+(w?'širine ':'višine ')+size(w||h)+' mm')
 }else attrs.push('[preveri mere]')
 parts.push(place+(location?' ('+location+')':'')+' je vidna '+v.density.toLowerCase()+(attrs.length?' '+attrs.join(' '):''))
 const features=['shape','chambers','border'].map(k=>v[k]).filter(x=>x&&x!=='Ni ocenljivo').map(x=>x.toLowerCase())
 if(features.length)parts.push('Sprememba je '+(features.length===1?features[0]:features.slice(0,-1).join(', ')+' in '+features.at(-1)))
 for(const [k,label] of lesionFields(i)){
  if(!v[k]||['site','note','density','width','height'].includes(k))continue
  if(['shape','chambers','border'].includes(k)&&v[k]!=='Ni ocenljivo')continue
  parts.push(label+' – '+v[k].toLowerCase())
 }
 if(v.note?.trim())parts.push(v.note.trim())
 return (index===null?'':'Sprememba '+(index+1)+'. ')+parts.map(s=>s+(/[.!?…]$/.test(s)?'':'.')).join(' ')
}
function boneLines(r){
 return (r.lesions||[]).map((v,n)=>lesionText(v,r.lesions.length>1?n:null,fields.indexOf(r.key)))
}
function addBoneFinding(density,scroll=true){
 if(part()<2||examIdentity.locked)return false
 if(record()?.tags.some(x=>exclusive.has(x))&&!confirm('Odstranim dosedanjo oceno področja in dodam spremembo?'))return false
 const target=record()||{key:key(),t:'',n:'',tags:[],landmarks:{}}
 if(!record())rows.push(target)
 target.tags=target.tags.filter(x=>!exclusive.has(x)&&x!==density)
 target.lesions=[...(target.lesions||[]),{density}]
 render()
 if(scroll)$('bones').querySelector('fieldset:last-child')?.scrollIntoView?.({block:'nearest'})
 return true
}
function renderBones(){
 const root=$('bones'),i=part(),r=record(),items=r?.lesions||[]
 const sig=i<2?'off':JSON.stringify([i,items])
 if(root.dataset.sig===sig)return
 root.dataset.sig=sig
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
    input.autocomplete='off'
    input.maxLength=measure?10:500
    if(measure)input.inputMode='decimal'
    if(k==='note')label.className='wide'
   }
   input.value=v[k]||''
   const group=values?buttonField(title,input):null
   if(group)label.replaceWith(group)
   input[values?'onchange':'oninput']=()=>{
    group?.sync()
    const active=record().lesions
    if(input.value)active[n][k]=input.value
    else delete active[n][k]
    root.dataset.sig=JSON.stringify([i,active])
    if(measure)input.setAttribute('aria-invalid',String(!validMeasure(input.value)))
    render()
   }
  }
  const remove=make(box,'button','Odstrani spremembo '+(n+1))
  remove.className='wide'
  remove.onclick=()=>{
   if(!confirm('Odstranim spremembo '+(n+1)+' in njen opis?'))return
   const row=record()
   row.lesions.splice(n,1)
   if(!row.lesions.length)delete row.lesions
   update(row.tags)
  }
 })
}

// Local tooth coordinates run from the apex towards the crown.
// The lower jaw is mirrored vertically by symbol().
function crestDrawing(t,v={}){
 const mesialRight=patientRight(t)
 const ink=colors[10]
 if(!v.mes&&!v.dist)return '<path d="M2 42V23M1 27L3 22L6 27" fill="none" stroke="'+ink+'" stroke-width="2.4"/>'
 return ['mes','dist'].map(side=>{
  const value=v[side]
  if(!value)return ''
  const right=(side==='mes')===mesialRight
  const transform=right?'translate(44 0) scale(-1 1)':'translate(0 0)'
  const open='<g data-crest="'+side+'" transform="'+transform+'">'
  if(value==='Ni ocenljivo')return open+'<path d="M2 26Q2 21 5 21Q10 22 6 27L4 29V31M4 35V36" stroke="#cfb9ff" stroke-width="2.4" fill="none"/></g>'
  const p=parseInt(value,10),y=45-36*p/100
  const edge=+t[1]<4?12:+t[1]<6?9:7
  const defect=v.defect==='Obojestransko'||v.defect===(side==='mes'?'Mezialno':'Distalno')
  const crest=defect&&p>0?'M1 '+Math.min(45,y+6)+' L'+edge+' '+y:'M1 '+y+' H'+edge
  return open+'<path d="'+crest+' V6 H1 Z" fill="'+ink+'" opacity=".28"/><path data-loss="'+p+'" d="'+crest+'" stroke="'+ink+'" stroke-width="2.6" fill="none"/></g>'
 }).join('')
}

// Draw only recorded values. Each half of a tooth has its own observation.
function periodontalFigure(preview=false){
 const records=new Map(rows.filter(r=>r.t).map(r=>[r.t,r]))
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
 const status=rows.find(r=>r.key===regions[2])
 putText($('perioStatus'),status?.tags[0]||'')
 const panel=$('perioPanel')
 const graph=$('perioGraph')
 if(!panel.open){if(graph.firstChild)graph.replaceChildren();return}
 const [,svg,legend]=periodontalFigure(true)
 if(graph.firstChild&&graph.lastDrawing===svg)return
 graph.lastDrawing=svg
 $('perioGraph').innerHTML=svg
 putText($('perioLegend'),legend)
}
