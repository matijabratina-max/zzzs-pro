// Slovenian report templates. No external service or diagnostic inference.
const narrative=(()=>{
 const low=s=>s?s[0].toLowerCase()+s.slice(1):''
 const end=s=>s?.trim()?s.trim()+(/[.!?…]$/.test(s.trim())?'':'.'):''
 const join=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' in '+a.at(-1)
 const phrase=list=>list.filter(Boolean).map(end).join(' ')
 const unknown='Ni ocenljivo'
 const roots=a=>a?.length?join(a.map(x=>low(x).replace(/a$/,'i')+' korenini')):''

 function loss(v,implant=false){
  const parts=[]
  for(const [k,side] of [['mes','Mezialno'],['dist','Distalno']]){
   const value=v[k]
   if(value)parts.push(value===unknown?side+' izgube kosti ni mogoče oceniti':side+' je ocenjena '+(implant?'marginalna ':'')+'izguba kosti '+value)
  }
  return phrase(parts)
 }
 function endo(v){
  const list=['Zob je endodontsko zdravljen']
  for(const c of ['Skupaj',...(v.channels||[])]){
   const l=v['len'+c],h=v['hom'+c]
   const where=c==='Skupaj'?'':c==='En kanal'?'V enem kanalu ':c==='Drugi'?'V drugem kanalu ':'V kanalu '+c+' '
   let s=''
   if(l==='Brez vidne polnitve')s='polnitev ni vidna'
   else if(l===unknown)s='dolžine polnitve ni mogoče oceniti'
   else if(l)s='polnitev sega '+low(l)
   if(h){
    const part=h===unknown?'homogenosti polnitve ni mogoče oceniti':'polnitev je '+low(h)
    s=s?s+(l===unknown||h===unknown?', '+part:' in je '+low(h)):part
   }
   if(s){if(where)s=s.replace('polnitev sega','sega polnitev').replace('polnitev je','je polnitev').replace('polnitev ni vidna','polnitev ni vidna');s=where+s;list.push(s[0].toUpperCase()+s.slice(1))}
   else if(c!=='Skupaj')list.push('Označen je '+(c==='En kanal'?'en kanal':c==='Drugi'?'drug kanal':'kanal '+c))
  }
  for(const x of v.extra||[])list.push(x.startsWith('Sum')?'Obstaja '+low(x):'Viden je '+low(x))
  return phrase(list)
 }
 function finding(id,v){
  const surfaces=v.sides?.join(''),loc=v.place?.length?' ('+v.place.join(', ')+')':''
  const root=v.roots?.length?'Ob '+roots(v.roots)+' ':''
  const unassessed=(name)=>name+' ni mogoče oceniti'
  switch(id){
   case 0:return 'Zob je brez posebnosti'
   case 1:return 'Zob manjka'
   case 2:return 'Zoba ni mogoče oceniti'
   case 3:return phrase(['Prisoten je sum na '+(v.type&&v.type!==unknown?low(v.type)+' ':'')+'karies'+(surfaces?' ('+surfaces+')':''),v.type===unknown&&unassessed('Vrste kariesa'),({'Sklenina':'Sprememba je vidna v sklenini','Dentin':'Sprememba sega v dentin','V bližini pulpe':'Sprememba sega v bližino pulpe',[unknown]:unassessed('Globine spremembe')})[v.depth]])
   case 4:return phrase(['Vidna je zalivka'+(surfaces?' '+surfaces:''),v.margin?({'Brez vidne nepravilnosti':'Rob je brez vidnih nepravilnosti','Previs':'Viden je previs zalivke','Robna špranja':'Vidna je robna špranja','Fraktura zalivke':'Vidna je fraktura zalivke',[unknown]:unassessed('Roba zalivke')})[v.margin]+loc:loc?'Označeno mesto spremembe je'+loc:''])
   case 5:return phrase([v.role==='Nosilec mostička'?'Zob s prevleko je nosilec mostička':'Vidna je '+low(v.role||'prevleka'),v.fit?({'Brez vidne špranje':'Robna špranja ni vidna','Vidna špranja':'Vidna je robna špranja','Previs':'Viden je previs prevleke','Kratek rob':'Rob prevleke je kratek',[unknown]:unassessed('Robnega prileganja')})[v.fit]+loc:loc?'Označeno mesto spremembe je'+loc:''])
   case 6:return phrase(['Viden je '+low(v.type||'člen')+' mostička',({'Stik':'Člen se stika z grebenom','Razmik':'Med členom in grebenom je razmik',[unknown]:unassessed('Odnosa člena do grebena')})[v.fit]])
   case 7:return phrase(['Viden je implantat'+(v.prost==='Brez nadgradnje'?' brez nadgradnje':''),v.prost&&v.prost!=='Brez nadgradnje'&&(v.prost===unknown?unassessed('Nadgradnje'):'Nadgradnja je '+low(v.prost)),loss(v,true),v.luc&&(v.luc===unknown?unassessed('Periimplantatne radiolucence'):'Periimplantatna radiolucenca '+(v.luc==='Vidna'?'je vidna':'ni vidna'))])
   case 8:return endo(v)
   case 9:{
    const attrs=[v.border,v.look].filter(x=>x&&x!==unknown).map(low)
    const s=(root?root+'je vidna ':'vidna je ')+[...attrs,'periapikalna sprememba'].join(' ')
    return phrase([s[0].toUpperCase()+s.slice(1),v.diam&&(v.diam===unknown?unassessed('Premera'):'Ocenjeni največji premer je '+v.diam),v.border===unknown&&unassessed('Omejenosti spremembe'),v.look===unknown&&unassessed('Videza spremembe')])
   }
   case 10:return phrase(['Prisotna je '+(v.shape&&v.shape!==unknown?low(v.shape)+' ':'')+'izguba alveolarne kosti',v.shape===unknown&&unassessed('Vzorca izgube kosti'),loss(v),v.defect&&(v.defect===unknown?unassessed('Vertikalnega defekta'):'Vertikalni defekt je viden '+low(v.defect))])
   case 11:return phrase([({'Vidna':'V furkaciji je vidna radiolucenca','Sumljiva':'V furkaciji je sum na radiolucenco',[unknown]:unassessed('Radiolucence v furkaciji')})[v.look]||'Označeno je področje furkacije',v.location?.length?'Mesto v furkaciji je '+join(v.location.map(low)):''])
   case 12:return phrase(['Zob je retiniran',v.angle&&(v.angle===unknown?unassessed('Angulacije'):'Angulacija je '+low(v.angle)),v.depth&&(v.depth===unknown?unassessed('Višine krone'):'Glede na sosednji zob je krona '+low(v.depth)),({'Brez vidnega prekrivanja':'Prekrivanje s sosednjim zobom ni vidno','Projekcijsko prekrivanje':'Zob se projekcijsko prekriva s sosednjim zobom','Sum na resorpcijo':'Prisoten je sum na resorpcijo sosednjega zoba','Sosednji zob manjka':'Sosednji zob manjka',[unknown]:unassessed('Odnosa do sosednjega zoba')})[v.near]])
   case 13:return phrase(['Vidna je zaostala korenina'+(v.level&&v.level!==unknown?' '+low(v.level):''),v.level===unknown&&unassessed('Lege korenine'),v.roots?.length?'Označena korenina – '+join(v.roots.map(low)):''])
   case 14:case 15:{
    const adj=id===14?v.type:v.direction
    const site=({'Krona':'na kroni','Korenina':'na korenini','Vrat':'na zobnem vratu','Srednja tretjina':'v srednji tretjini korenine'})[v.level]||low(v.level)
    return phrase(['Vidna je '+(adj&&adj!==unknown?low(adj)+' ':'')+(id===14?'resorpcija':'fraktura')+(site&&v.level!==unknown?' '+site:''),v.roots?.length?'Prizadeta korenina – '+join(v.roots.map(low)):'',adj===unknown&&unassessed(id===14?'Vrste resorpcije':'Smeri frakture'),v.level===unknown&&unassessed('Mesta spremembe')])
   }
   default:return choices[id]
  }
 }
 function anatomy(r,i){
  const a=r.landmarks||{},q=i<2?i+1:jawSide(i),out=[]
  if(i<0||!q)return ''
  const right=[1,4].includes(q),side=right?'desno':'levo'
  if(i>=2){
   if(a.fm)out.push(a.fm===unknown?'Foramna mentale '+side+' ni mogoče oceniti':'Foramen mentale je '+side+' '+low(a.fm))
   if(a.site)out.push(a.site===unknown?'Položaja foramna mentale ni mogoče oceniti':a.site.startsWith('Druga')?'Za foramen mentale je označena druga lega':'Foramen mentale se projicira v regijo '+a.site)
   if(a.height)out.push(a.height===unknown?'Višine foramna mentale ni mogoče oceniti':'Foramen mentale je '+low(a.height))
   if(a.canal)out.push(a.canal===unknown?'Mandibularnega kanala '+side+' ni mogoče oceniti':'Mandibularni kanal je '+side+' '+low(a.canal))
  }
  for(const n of [8,7,6,5,4]){
   if(!a[n])continue
   const t=String(q)+n,structure=i<2?'Dno '+(right?'desnega':'levega')+' maksilarnega sinusa':'Mandibularni kanal'
   const rel=(i<2?sinusRelation:course).indexOf(a[n]),which=a['root'+n]
   if(rel===0){
    const obj=which?.length?join(which.map(x=>low(x).replace(/a$/,'o')+' korenino')):'korenino'
    out.push(structure+' se projekcijsko prekriva '+(/^[ckfsthpš]/.test(obj)?'s ':'z ')+obj+' zoba '+t)
   }else if(a[n]===unknown)out.push('V regiji '+t+' odnosa do korenine ni mogoče oceniti')
   else if(i<2)out.push(rel===1?'Apeks zoba '+t+' je v projekciji dna sinusa':'Pri zobu '+t+' ni projekcijskega prekrivanja s sinusom')
   else out.push('V regiji '+t+' mandibularni kanal poteka '+low(a[n]))
  }
  return phrase(out)
 }
 function region(r){
  const i=fields.indexOf(r.key),out=[]
  const name=i<0?r.key:i<2?r.key:(i<5?'Zgornja':'Spodnja')+' čeljust '+['desno','spredaj','levo'][(i-2)%3]
  if(r.tags.length){
   const first=r.tags[0],plural=['Čeljustnici','Maksilarna sinusa','Čeljustna sklepa'].includes(name)
   if(first==='Brez posebnosti')out.push(name+(plural?' sta':' je')+' brez posebnosti')
   else if(first===unknown)out.push(name+' – področja ni mogoče oceniti')
   else if(r.key==='Kakovost posnetka')out.push('Kakovost posnetka je '+low(first))
   else{
    const place=i<2?'V '+(i===0?'desnem':'levem')+' maksilarnem sinusu':'V '+(i<5?'zgornji':'spodnji')+' čeljusti '+['desno','spredaj','levo'][(i-2)%3]
    const findings=r.tags.map(tag=>tag==='Zadebeljena sluznica'?'zadebelitev sluznice':low(tag))
    const verb=findings.length===1?(['Tujek','Nivo tekočine','Sum na frakturo'].includes(first)?' je prisoten ':' je prisotna '):findings.length===2?' sta vidna ':' so vidni '
    const onlyFem=!r.tags.some(t=>['Tujek','Nivo tekočine','Sum na frakturo'].includes(t))
    out.push(place+(onlyFem&&findings.length>1?(findings.length===2?' sta vidni ':' so vidne '):verb)+join(findings))
   }
  }
  out.push(anatomy(r,i))
  if(r.n.trim())out.push(i>=0?name+' – '+r.n.trim():r.n.trim())
  return phrase(out)
 }
 function compose(){
  const blocks=[]
  function add(name,lines){if(lines.length)blocks.push(name+'\n'+lines.join('\n'))}
  function areas(title,keys){add(title,keys.map(k=>rows.find(r=>r.key===k)).filter(Boolean).map(region))}
  areas('Kakovost posnetka',[regions[1]])
  areas('Splošne ugotovitve',[regions[0]])
  for(const maxilla of [true,false]){
   const records=teeth.map(t=>rows.find(r=>r.t===t)).filter(r=>r&&(+r.t<30)===maxilla)
   const lines=[]
   const simple=['Manjka','Brez posebnosti','Ni ocenljivo']
   for(const tag of simple){
    const ts=records.filter(r=>!r.n.trim()&&r.tags.length===1&&r.tags[0]===tag).map(r=>r.t).sort()
    if(!ts.length)continue
    const n=ts.length===1?0:ts.length===2?1:2
    const subject=['Zob ','Zoba ','Zobje '][n]+join(ts)
    lines.push(end(tag==='Manjka'?subject+[' manjka',' manjkata',' manjkajo'][n]:tag==='Ni ocenljivo'?['Zoba ','Zob ','Zob '][n]+join(ts)+' ni mogoče oceniti':subject+[' je',' sta',' so'][n]+' brez posebnosti'))
   }
   for(const r of records){
    if(!r.n.trim()&&r.tags.length===1&&simple.includes(r.tags[0]))continue
    const order=[1,8,12,0,2,4,5,6,7,3,9,10,11,13,14,15]
    const sentences=order.filter(id=>r.tags.includes(choices[id])).map(id=>finding(id,r.details?.[id]||{}))
    let line=phrase([...sentences,r.n])
    if(r.tags.length&&line.startsWith('Zob '))line='Zob '+r.t+line.slice(3)
    else if(!r.tags.length)line='Regija '+r.t+' – '+line
    else if(line.startsWith('Ob ')&&line.includes(' je vidna '))line=line.replace(' je vidna ',' zoba '+r.t+' je vidna ')
    else if(line.startsWith('Vidna je '))line='Pri zobu '+r.t+' je vidna '+line.slice(9)
    else if(line.startsWith('Prisoten je '))line='Pri zobu '+r.t+' je prisoten '+line.slice(12)
    else if(line.startsWith('Prisotna je '))line='Pri zobu '+r.t+' je prisotna '+line.slice(12)
    else if(line.startsWith('Viden je '))line='V regiji '+r.t+' je viden '+line.slice(9)
    else if(line.startsWith('Zoba ni '))line='Zoba '+r.t+' ni '+line.slice(8)
    else line='Regija '+r.t+' – '+line
    lines.push(line)
   }
   add(maxilla?'Zgornja čeljust':'Spodnja čeljust',lines)
  }
  areas('Alveolarna kost',[regions[2]])
  areas('Čeljustni kosti',[regions[5],...fields.slice(2)])
  areas('Maksilarna sinusa',[regions[3],fields[0],fields[1]])
  areas('Čeljustna sklepa',[regions[4]])
  areas('Zaključek',[regions[6]])
  return blocks.join('\n\n')
 }
 return compose
})()
let written=false,sourceVersion='',textMode=true
function refreshProse(){
 if(!rows.length&&!written)$('draft').value=''
 if(!written){
  $('draft').value=narrative()
  sourceVersion=reportState
 }
 const stale=written&&sourceVersion!==reportState
 $('changes').hidden=!stale
 $('fresh').textContent=stale?narrative():''
 $('resetText').hidden=!written
 $('textState').textContent=stale?'Vnosi so se spremenili. Primerjaj besedili.':written?'Ročno urejen zapis':'Besedilo se sproti posodablja iz vnosov.'
 $('textState').classList.toggle('warn',stale)
}
function clearTextExport(){
 $('report').replaceChildren()
 $('hint').textContent=''
 if(window.invalidatePDF)window.invalidatePDF()
}
function useProse(on){
 textMode=on
 $('editor').hidden=!on
 for(const id of ['professional','numbered']){
  const state=(id==='professional')===on
  $(id).classList.toggle('on',state);$(id).setAttribute('aria-pressed',String(state))
 }
 clearTextExport()
}
function setupProse(){
 $('professional').onclick=()=>useProse(true)
 $('numbered').onclick=()=>useProse(false)
 $('draft').oninput=()=>{
  written=true
  clearTextExport()
  refreshProse()
 }
 $('resetText').onclick=()=>{
  if(!confirm('Ročne popravke zamenjam z novim besedilom iz trenutnih vnosov?'))return
  written=false;refreshProse();clearTextExport()
 }
 $('keepText').onclick=()=>{
  sourceVersion=reportState;refreshProse();clearTextExport()
 }
 useProse(true)
}
function exportLines(){return textMode?$('draft').value.trim().split(/\n/):rows.map(desc)}
function canExport(){
 if(textMode&&written&&reportState!==sourceVersion){
  $('changes').scrollIntoView({block:'center'})
  alert('Vnosi so se spremenili. Preveri ročni zapis in ga potrdi ali ponovno sestavi.')
  return false
 }
 if(textMode&&!$('draft').value.trim()){alert('Besedilo izvida je prazno.');return false}
 return true
}
