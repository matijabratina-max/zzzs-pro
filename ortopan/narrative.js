// Slovenian report templates. No external service or diagnostic inference.
const narrative=(()=>{
 const low=s=>s?s[0].toLowerCase()+s.slice(1):''
 const end=s=>s?.trim()?s.trim()+(/[.!?…]$/.test(s.trim())?'':'.'):''
 const join=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' in '+a.at(-1)
 const phrase=list=>list.filter(Boolean).map(end).join(' ')
 const unknown='Ni ocenljivo'
 const roots=a=>a?.length?join(a.map(x=>low(x).replace(/a$/,'i')+' korenini')):''

 function loss(v,implant=false){
  const values=[],missing=[]
  for(const [k,side] of [['mes','mezialno'],['dist','distalno']]){
   if(v[k]===unknown)missing.push(side)
   else if(v[k])values.push(side+' '+v[k])
  }
  const subject=implant?'Ocenjena marginalna izguba kosti':'Ocenjena izguba alveolarne kosti'
  return phrase([values.length&&subject+' znaša '+join(values),missing.length&&'Izgube kosti '+join(missing)+' ni mogoče oceniti'])
 }
 function endo(v){
  const list=[],groups=new Map(),unspecified=[]
  for(const c of ['Skupaj',...(v.channels||[])]){
   const l=v['len'+c],h=v['hom'+c]
   if(!l&&!h){if(c!=='Skupaj')unspecified.push(c);continue}
   const k=[l,h,['Skupaj','En kanal','Drugi'].includes(c)?c:''].join('|')
   if(!groups.has(k))groups.set(k,{l,h,canals:[]})
   groups.get(k).canals.push(c)
  }
  for(const {l,h,canals} of groups.values()){
   const locations=canals.map(c=>canalNames[c]?.[1])
   if(canals[0]==='MB1'&&canals[1]==='MB2')locations.splice(0,2,'prvem in drugem meziobukalnem')
   const where=canals[0]==='Skupaj'?'':'V '+join(locations)+' kanalu '
   const adj=h&&h!==unknown?low(h):''
   let s=''
   if(l==='Brez vidne polnitve')s=where+'polnitev ni vidna'
   else if(l&&l!==unknown){
    const fill=(adj?adj+' ':'')+'polnitev'
    s=where?where+'sega '+fill+' '+low(l):fill+' sega '+low(l)
   }else if(adj)s=where?where+'je polnitev '+adj:'Polnitev je '+adj
   if(s)list.push(s[0].toUpperCase()+s.slice(1))
   const unclear=[]
   if(l===unknown)unclear.push('dolžine')
   if(h===unknown)unclear.push('homogenosti')
   if(unclear.length)list.push('Ocena '+join(unclear)+' polnitve '+(where?low(where):'')+'ni mogoča')
  }
  if(unspecified.length){
   const count=unspecified.length
   list.push((count===1?'Označen je ':count===2?'Označena sta ':'Označeni so ')+join(unspecified.map(c=>canalName(c))))
  }
  for(const x of v.extra||[])list.push(x.startsWith('Sum')?'Obstaja '+low(x):'Viden je '+low(x))
  return phrase(list)
 }
 const surfaces={M:'mezialni',O:'okluzalni',I:'incizalni',D:'distalni',B:'bukalni',V:'vestibularni',P:'palatinalni',L:'lingvalni'}
 function site(a){
  if(!a?.length)return ''
  return 'na '+join(a.map(x=>surfaces[x]))+' ploskvi'
 }
 function toothText(r){
  const t=r.t,d=r.details||{},has=id=>r.tags.includes(choices[id])
  const text=[],handled=new Set()
  const take=id=>{handled.add(id);return d[id]||{}}
  if(has(1)&&has(6)){
   const pontic=finding(6,take(6))
   take(1)
   text.push('Zob '+t+' manjka, v njegovi regiji je viden '+pontic.slice(9))
  }
  if(has(8)){
   const v=take(8)
   let lead='Zob '+t+' je endodontsko zdravljen'
   if(has(4)){
    const f=take(4)
    lead+=' in ima zalivko'+(f.sides?.length?' '+f.sides.join(''):'')
    text.push(lead,restorationMargin(f))
   }else if(has(5)&&!d[5]?.fit&&!d[5]?.place&&!d[5]?.role){
    take(5);text.push(lead+' in oskrbljen s prevleko')
   }else text.push(lead)
   text.push(endo(v))
  }
  if(has(4)&&!handled.has(4)){
   const f=take(4)
   text.push('Na zobu '+t+' je vidna zalivka'+(f.sides?.length?' '+f.sides.join(''):''),restorationMargin(f))
  }
  if(has(3)){
   const v=take(3),place=site(v.sides)
   const kind=v.type&&v.type!==unknown?low(v.type)+' ':''
   let lead=place?'Na '+place.slice(3)+(text.length?'':' zoba '+t)+' je ':text.length?'Prisoten je ':'Pri zobu '+t+' je '
   lead+='sum na '+kind+'karies'
   const depth={'Sklenina':' je viden v sklenini','Dentin':' sega v dentin','V bližini pulpe':' sega v bližino pulpe'}
   if(depth[v.depth])lead+=', ki'+depth[v.depth]
   text.push(lead,v.type===unknown&&'Vrste kariesa ni mogoče oceniti',v.depth===unknown&&'Globine spremembe ni mogoče oceniti')
  }
  if(has(9)){
   const v=take(9)
   const place=v.roots?.length?'Ob '+roots(v.roots)+(text.length?'':' zoba '+t):'Pri zobu '+t
   const attrs=[v.border,v.look].filter(x=>x&&x!==unknown).map(low)
   const size=v.diam&&v.diam!==unknown?' z ocenjenim največjim premerom '+v.diam.replace('> ','nad '):''
   text.push(place+' je vidna '+[...attrs,'periapikalna sprememba'].join(' ')+size)
   const unknowns=[['diam','premera'],['border','omejenosti'],['look','videza']].filter(([k])=>v[k]===unknown).map(([,s])=>s)
   if(unknowns.length)text.push('Ocena '+join(unknowns)+' spremembe ni mogoča')
  }
  if(has(10)){
   const v=take(10)
   const shape=v.shape&&v.shape!==unknown?low(v.shape)+' ':''
   const bothZero=v.mes==='0 %'&&v.dist==='0 %'
   const bothUnknown=v.mes===unknown&&v.dist===unknown
   const estimates=[v.mes,v.dist].filter(Boolean)
   if(estimates.length&&estimates.every(x=>x===unknown||x==='0 %')){
    if(bothZero)text.push('Ob zobu '+t+' je ocenjena izguba alveolarne kosti mezialno in distalno 0 %')
    else if(bothUnknown)text.push('Ob zobu '+t+' izgube alveolarne kosti mezialno in distalno ni mogoče oceniti')
    else text.push('Zob '+t+' – '+low(loss(v)))
    if(shape)text.push('Označeni vzorec izgube kosti – '+shape.trim().replace(/a$/,'i'))
   }
   else{
    const amount=loss(v)
    const lead='Ob zobu '+t+' je vidna '+shape+'izguba alveolarne kosti'
    text.push(amount.startsWith('Ocenjena')?lead+amount.replace('Ocenjena izguba alveolarne kosti znaša',', ki po oceni znaša'):phrase([lead,amount]))
   }
   text.push(v.shape===unknown&&'Vzorca izgube kosti ni mogoče oceniti',v.defect&&(v.defect===unknown?'Vertikalnega defekta ni mogoče oceniti':'Vertikalni defekt je viden '+low(v.defect)))
  }
  if(has(10)){
   const v=d[10]||{}
   for(const [k,side] of [['depthM','mezialno'],['depthD','distalno']]){
    if(v[k])text.push(v[k]===unknown?'Globine defekta '+side+' ni mogoče oceniti':'Ocenjena globina defekta '+side+' znaša '+v[k].replace('> ','več kot '))
   }
  }
  if(has(16)){
   const sites=take(16).location||[]
   text.push('Ob zobu '+t+' so '+(sites.length?join(sites.map(low))+' ':'')+'vidne mineralizirane obloge')
  }
  if(has(12)){
   const v=take(12),angle=v.angle&&v.angle!==unknown&&v.angle!=='Druga'?low(v.angle).slice(0,-1)+'o ':''
   let lead='Zob '+t+' je '+angle+'retiniran'
   if(v.depth&&v.depth!==unknown)lead+=', krona pa leži '+low(v.depth)+' glede na sosednji zob'
   text.push(lead,v.angle===unknown&&'Angulacije ni mogoče oceniti',v.angle==='Druga'&&'Označena je drugačna angulacija',v.depth===unknown&&'Višine krone ni mogoče oceniti',({'Brez vidnega prekrivanja':'Prekrivanje s sosednjim zobom ni vidno','Projekcijsko prekrivanje':'Zob se projekcijsko prekriva s sosednjim zobom','Sum na resorpcijo':'Obstaja sum na resorpcijo sosednjega zoba','Sosednji zob manjka':'Sosednji zob manjka',[unknown]:'Odnosa do sosednjega zoba ni mogoče oceniti'})[v.near])
  }
  for(const id of [1,0,2,7,5,6,11,13,14,15]){
   if(!has(id)||handled.has(id))continue
   let line=finding(id,d[id]||{})
   if(!text.length){
    if(line.startsWith('Zob '))line='Zob '+t+line.slice(3)
    else if(line.startsWith('Zoba ni '))line='Zoba '+t+' ni '+line.slice(8)
    else if(line.startsWith('Vidna je '))line='Pri zobu '+t+' je vidna '+line.slice(9)
    else if(line.startsWith('Viden je '))line='V regiji '+t+' je viden '+line.slice(9)
    else if(line.startsWith('V furkaciji '))line=line.replace('V furkaciji ','V furkaciji zoba '+t+' ')
    else line='Regija '+t+' – '+line
   }
   text.push(line)
  }
  if(r.n.trim())text.push(text.length?r.n:'Regija '+t+' – '+r.n.trim())
  return phrase(text)
 }
 function restorationMargin(v){
  const position=site(v.place)
  if(!v.margin)return position?'Sprememba je označena '+position:''
  const margin={'Brez vidne nepravilnosti':'Rob zalivke je brez vidnih nepravilnosti','Previs':'Viden je previs zalivke','Robna špranja':'Vidna je robna špranja','Fraktura zalivke':'Vidna je fraktura zalivke',[unknown]:'Roba zalivke ni mogoče oceniti'}
  return margin[v.margin]+(position?' '+position:'')
 }
 function finding(id,v){
  const loc=v.place?.length?' '+site(v.place):''
  const unassessed=(name)=>name+' ni mogoče oceniti'
  switch(id){
   case 0:return 'Zob je brez posebnosti'
   case 1:return 'Zob manjka'
   case 2:return 'Zoba ni mogoče oceniti'
   case 5:return phrase([v.role==='Nosilec mostička'?'Zob s prevleko je nosilec mostička':'Vidna je '+low(v.role||'prevleka'),v.fit?({'Brez vidne špranje':'Robna špranja ni vidna','Vidna špranja':'Vidna je robna špranja','Previs':'Viden je previs prevleke','Kratek rob':'Rob prevleke je kratek',[unknown]:unassessed('Robnega prileganja')})[v.fit]+loc:loc?'Označeno mesto spremembe je'+loc:''])
   case 6:return phrase(['Viden je '+low(v.type||'člen')+' mostička',({'Stik':'Člen se stika z grebenom','Razmik':'Med členom in grebenom je razmik',[unknown]:unassessed('Odnosa člena do grebena')})[v.fit]])
   case 7:return phrase(['Viden je implantat'+(v.prost==='Brez nadgradnje'?' brez nadgradnje':''),v.prost&&v.prost!=='Brez nadgradnje'&&(v.prost===unknown?unassessed('Nadgradnje'):'Nadgradnja je '+low(v.prost)),loss(v,true),v.luc&&(v.luc===unknown?unassessed('Periimplantatne radiolucence'):'Periimplantatna radiolucenca '+(v.luc==='Vidna'?'je vidna':'ni vidna'))])
   case 11:return phrase([({'Vidna':'V furkaciji je vidna radiolucenca','Sumljiva':'V furkaciji je sum na radiolucenco',[unknown]:unassessed('Radiolucence v furkaciji')})[v.look]||'Označeno je področje furkacije',v.location?.length?'Mesto v furkaciji je '+join(v.location.map(low)):''])
   case 13:return phrase(['Vidna je zaostala korenina'+(v.level&&v.level!==unknown?' '+low(v.level):''),v.level===unknown&&unassessed('Lege korenine'),v.roots?.length?'Označena korenina – '+join(v.roots.map(low)):''])
   case 14:case 15:{
    const adj=id===14?v.type:v.direction
    const location=({'Krona':'na kroni','Korenina':'na korenini','Vrat':'na zobnem vratu','Srednja tretjina':'v srednji tretjini korenine'})[v.level]||low(v.level)
    return phrase(['Vidna je '+(adj&&adj!==unknown?low(adj)+' ':'')+(id===14?'resorpcija':'fraktura')+(location&&v.level!==unknown?' '+location:''),v.roots?.length?'Prizadeta korenina – '+join(v.roots.map(low)):'',adj===unknown&&unassessed(id===14?'Vrste resorpcije':'Smeri frakture'),v.level===unknown&&unassessed('Mesta spremembe')])
   }
   default:return choices[id]
  }
 }
 function anatomy(r,i){
  const a=r.landmarks||{},q=i<2?i+1:jawSide(i),out=[]
  if(i<0||!q)return ''
  const right=[1,4].includes(q),side=right?'desno':'levo'
  if(i>=2){
   const site=a.site&&a.site!==unknown&&!a.site.startsWith('Druga')?a.site:''
   const height=a.height&&a.height!==unknown?low(a.height).replace('nivoju','višini').replace('nad nivojem apeksa','nad apeksom').replace('pod nivojem apeksa','pod apeksom'):''
   if(a.fm===unknown)out.push('Položaja foramna mentale '+side+' ni mogoče oceniti')
   else{
    const vis=a.fm?low(a.fm):''
    if(site||height||vis)out.push('Foramen mentale '+side+(vis?' je '+vis+(site||height?' in se projicira':''):' se projicira')+(site?' v regijo '+site:'')+(height?' '+height:''))
    if(a.site===unknown)out.push('Regije foramna mentale '+side+' ni mogoče določiti')
    if(a.site?.startsWith('Druga'))out.push('Za foramen mentale '+side+' je označena druga lega')
    if(a.height===unknown)out.push('Višine foramna mentale '+side+' ni mogoče oceniti')
   }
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
  if(extras.includes(r.key))return extraNarrative(r)
  const i=fields.indexOf(r.key),out=[]
  const name=i<0?r.key:i<2?r.key:(i<5?'Zgornja':'Spodnja')+' čeljust '+['desno','spredaj','levo'][(i-2)%3]
  if(r.tags.length){
   const first=r.tags[0],plural=['Čeljustnici','Maksilarna sinusa','Čeljustna sklepa'].includes(name)
   if(r.key===regions[2]&&first.includes('izguba kosti'))out.push('Prisotna je '+low(first.replace('izguba kosti','izguba alveolarne kosti')))
   else if(r.key===regions[2]&&first.startsWith('Razširjenosti'))out.push('Razširjenosti izgube alveolarne kosti ni mogoče oceniti')
   else if(first==='Brez posebnosti')out.push(['Splošno','Zaključek'].includes(name)?'Brez posebnosti':name+(plural?' sta':' je')+' brez posebnosti')
   else if(first===unknown)out.push(name+' – področja ni mogoče oceniti')
   else if(r.key==='Kakovost posnetka')out.push('Kakovost posnetka je '+low(first))
   else{
    const place=i<2?'V '+(i===0?'desnem':'levem')+' maksilarnem sinusu':'V '+(i<5?'zgornji':'spodnji')+' čeljusti '+['desno','spredaj','levo'][(i-2)%3]
    const findings=r.tags.map(tag=>{
     const what=tag==='Zadebeljena sluznica'?'zadebelitev sluznice':low(tag)
     return what+(r.sinusSites?.[tag]?.length?' '+join(r.sinusSites[tag]):'')
    })
    const verb=findings.length===1?(['Tujek','Nivo tekočine','Sum na frakturo'].includes(first)?' je prisoten ':' je prisotna '):findings.length===2?' sta vidna ':' so vidni '
    const onlyFem=!r.tags.some(t=>['Tujek','Nivo tekočine','Sum na frakturo'].includes(t))
    out.push(place+(onlyFem&&findings.length>1?(findings.length===2?' sta vidni ':' so vidne '):verb)+join(findings))
   }
  }
  out.push(anatomy(r,i))
  if(r.n.trim())out.push(i>=0?name+' – '+r.n.trim():r.n.trim())
  return [phrase(out),...boneLines(r)].filter(Boolean).join('\n')
 }
 function compose(){
  const blocks=[]
  function add(name,lines){if(lines.length)blocks.push(name+'\n'+lines.join('\n'))}
  function areas(title,keys){
   const data=keys.map(k=>rows.find(r=>r.key===k)).filter(Boolean)
   if(title==='Maksilarna sinusa'&&data.length===2&&data.every(r=>fields.slice(0,2).includes(r.key)&&!r.n.trim()&&!Object.keys(r.landmarks||{}).length&&r.tags.length===1&&r.tags[0]==='Brez posebnosti')){
    add(title,['Oba maksilarna sinusa sta brez posebnosti.']);return
   }
   add(title,data.map(region))
  }
  areas('Kakovost posnetka',[regions[1]])
  areas('Splošne ugotovitve',[regions[0]])
  const perioTags=[choices[10],choices[11],choices[16]]
  const perioRows=rows.filter(r=>r.t&&r.tags.some(tag=>perioTags.includes(tag)))
  for(const maxilla of [true,false]){
   const records=activeTeeth().map(t=>rows.find(r=>r.t===t)).filter(r=>r&&upperArch(r.t)===maxilla)
   const lines=[]
   const simple=['Manjka','Brez posebnosti','Ni ocenljivo']
   for(const tag of simple){
    const ts=records.filter(r=>!r.n.trim()&&r.tags.length===1&&r.tags[0]===tag).map(r=>r.t).sort()
    if(!ts.length)continue
    const n=ts.length===1?0:ts.length===2?1:2
    const subject=['Zob ','Zoba ','Zobje '][n]+join(ts)
    lines.push(end(tag==='Manjka'?subject+[' manjka',' manjkata',' manjkajo'][n]:tag==='Ni ocenljivo'?['Zoba ','Zob ','Zob '][n]+join(ts)+' ni mogoče oceniti':subject+[' je',' sta',' so'][n]+' brez posebnosti'))
   }
   const groups=new Map()
   for(const source of records){
    const r={...source,tags:source.tags.filter(tag=>!perioTags.includes(tag))}
    if(!r.tags.length&&!r.n.trim())continue
    if(!r.n.trim()&&r.tags.length===1&&simple.includes(r.tags[0]))continue
    const ids=r.tags.map(x=>choices.indexOf(x)).sort((a,b)=>a-b)
    const groupable=!r.n.trim()&&!Object.keys(r.details||{}).length&&ids.length&&ids.every(i=>[3,4,5,7,8].includes(i))
    const key=groupable?ids.join(','):'tooth'+r.t
    if(!groups.has(key))groups.set(key,{ids,items:[]})
    groups.get(key).items.push(r)
   }
   for(const {ids,items} of groups.values()){
    if(items.length===1){lines.push(toothText(items[0]));continue}
    const two=items.length===2,ts=join(items.map(r=>r.t).sort())
    const subject=(two?'Zoba ':'Zobje ')+ts
    const verbs=[]
    if(ids.includes(8))verbs.push(two?'sta endodontsko zdravljena':'so endodontsko zdravljeni')
    if(ids.includes(4))verbs.push(two?'imata zalivki':'imajo zalivke')
    if(ids.includes(5))verbs.push(two?'sta oskrbljena s prevlekama':'so oskrbljeni s prevlekami')
    if(ids.includes(7))lines.push(end('V regijah '+ts+(two?' sta vidna implantata':' so vidni implantati')+(ids.includes(5)?two?' s prevlekama':' s prevlekami':'')))
    else if(verbs.length)lines.push(end(subject+' '+join(verbs)))
    if(ids.includes(3))lines.push(end('Pri zobeh '+ts+' je prisoten sum na karies'))
   }
   for(const r of records.filter(r=>r.dev)){
    const label=isMilk(r.t)?'Mlečni zob ':'Stalni zob '
    lines.push(end(label+r.t+' – '+low(devText(r))))
   }
   add(maxilla?'Zgornja čeljust':'Spodnja čeljust',lines)
  }
  const anomaly=rows.find(r=>r.key===growthKey)
  if(anomaly)add(growthKey,[phrase([...anomaly.tags,anomaly.n])])
  const summary=[]
  const overall=rows.find(r=>r.key===regions[2])
  if(overall)summary.push(region(overall))
  for(const q of ['1','2','4','3','5','6','8','7']){
   const parts=new Map()
   for(const r of perioRows.filter(r=>r.t[0]===q).sort((a,b)=>a.t-b.t)){
    for(const tag of perioTags.filter(tag=>r.tags.includes(tag))){
     const sentence=toothText({...r,t:'FDI',n:'',tags:[tag]})
     if(!parts.has(sentence))parts.set(sentence,[])
     parts.get(sentence).push(r.t)
    }
   }
   for(const [sentence,ids] of parts){
    const template=ids.length===1?sentence:sentence.replace('Ob zobu FDI','Ob zobeh FDI').replace('furkaciji zoba FDI','furkacijah zob FDI').replace('Regija FDI','Regije FDI').replace('Zob FDI','Zobje FDI')
    summary.push(template.replace('FDI',join(ids)))
   }
  }
  add('Parodontalni status',summary)
  areas('Čeljustni kosti',[regions[5],...fields.slice(2)])
  areas('Maksilarna sinusa',[regions[3],fields[0],fields[1]])
  extraHeading.forEach((name,i)=>areas(name,otherRegions.slice(i*2,i*2+2)))
  areas('Čeljustna sklepa',jointKeys)
  areas('Zaključek',[regions[6]])
  return blocks.join('\n\n')
 }
 return compose
})()
let written=false,sourceVersion='',textMode=true
function refreshProse(){
 window.onReportChange?.()
 if(!rows.length&&!written)$('draft').value=''
 if(!written){
  $('draft').value=narrative()
  sourceVersion=reportState
 }
 const stale=written&&sourceVersion!==reportState
 const differs=written&&$('draft').value!==narrative()
 $('changes').hidden=!stale&&!differs
 $('keepText').hidden=!stale
 $('fresh').value=stale||differs?narrative():''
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
  refreshProse();remember("draft")
 }
 $('resetText').onclick=()=>{
  if(!confirm('Ročne popravke zamenjam z novim besedilom iz trenutnih vnosov?'))return
  written=false;refreshProse();clearTextExport();remember()
 }
 $('keepText').onclick=()=>{
  sourceVersion=reportState;refreshProse();clearTextExport();remember()
 }
 useProse(true)
}
function exportLines(){return textMode?$('draft').value.trim().split(/\n/):rows.map(desc)}
function canExport(notify=message=>alert(message)){
 if(textMode&&written&&reportState!==sourceVersion){
  $('changes').scrollIntoView?.({block:'center'})
  notify('Vnosi so se spremenili. Preveri ročni zapis in ga potrdi ali ponovno sestavi.')
  return false
 }
 if(textMode&&!$('draft').value.trim()){notify('Besedilo izvida je prazno.');return false}
 return true
}
