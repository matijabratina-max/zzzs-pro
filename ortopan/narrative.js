// Slovenian report templates. No external service or diagnostic inference.
const narrative=(()=>{
 const low=s=>s?s[0].toLowerCase()+s.slice(1):''
 const end=s=>s?.trim()?s.trim()+(/[.!?…]$/.test(s.trim())?'':'.'):''
 const join=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' in '+a.at(-1)
 const phrase=list=>list.filter(Boolean).map(end).join(' ')
 const unknown='Ni ocenljivo'
 const roots=a=>a?.length?join(a.map(x=>low(x).replace(/a$/,'i')))+' korenini':''

 function implantLoss(v){
  const values=[],missing=[]
  for(const [k,side] of [['mes','mezialno'],['dist','distalno']]){
   if(v[k]===unknown)missing.push(side)
   else if(v[k])values.push(side+' '+v[k])
  }
  const subject='Ocenjena marginalna izguba kosti'
  return phrase([values.length&&subject+' znaša '+join(values),missing.length&&'Izgube kosti '+join(missing)+' ni mogoče oceniti'])
 }
 function channelSite(codes){
  if(codes[0]==='Skupaj')return ''
  const pair=codes.includes('MB1')&&codes.includes('MB2')
  const rest=pair?codes.filter(c=>c!=='MB1'&&c!=='MB2'):codes
  if(pair&&rest.length===1&&rest[0]==='DB')return 'v obeh meziobukalnih kanalih in v distobukalnem kanalu'
  const other=rest.length?'v '+join(rest.map(c=>canalNames[c][1]))+' kanalu':''
  return pair?'v prvem in drugem meziobukalnem kanalu'+(other?' ter '+other:''):other
 }
 function fillingDescription({l,h,canals},contrast=false){
  const site=channelSite(canals),num=Math.min(2,canals.length-1)
  const noun=['polnitev','polnitvi','polnitve'][num]
  const gen=['polnitve','polnitev','polnitev'][num]
  const be=['je','sta','so'][num]
  const adj=h&&h!==unknown?low(h).replace(/a$/,['a','i','e'][num]):''
  const subject=adj?adj+' '+noun:noun
  const result=[]
  const loc=site?site+(contrast?' pa ':' '):''
  if(l==='Brez vidne polnitve'){
   result.push(loc+['polnitev ni vidna','polnitvi nista vidni','polnitve niso vidne'][num])
  }else if(l&&l!==unknown){
   const short=l.endsWith('pred apeksom')
   const verb=short?['konča','končata','končajo'][num]:['sega','segata','segajo'][num]
   const endpoint=l==='Preko apeksa'?'prek apeksa':(distanceBeforeApex(l)!==null?'približno ':'')+low(l)
   const clause=short?(site?loc+'se '+subject+' '+verb:subject+' se '+verb)
                     :(site?loc+verb+' '+subject:subject+' '+verb)
   result.push(clause+' '+endpoint)
  }else if(adj)result.push(site?loc+be+' '+noun+' '+adj:noun+' '+be+' '+adj)
  const unclear=[]
  if(l===unknown)unclear.push('dolžine')
  if(h===unknown)unclear.push('homogenosti')
  if(unclear.length){
   // A second sentence refers only to the same group of channels.
   const where=result.length?'':loc
   result.push(where+join(unclear)+' '+gen+' ni mogoče oceniti')
  }
  return phrase(result.map(s=>s[0].toUpperCase()+s.slice(1)))
 }
 function endo(v){
  const list=[],groups=new Map(),unspecified=[]
  const order=Object.keys(canalNames)
  const selected=[...v.channels||[]].sort((a,b)=>order.indexOf(a)-order.indexOf(b))
  for(const c of ['Skupaj',...selected]){
   const l=v['len'+c],h=v['hom'+c]
   if(!l&&!h){if(c!=='Skupaj')unspecified.push(c);continue}
   // Never apply an overall assessment to an individual canal.
   const k=[l,h,['Skupaj','En kanal','Drugi'].includes(c)?c:''].join('|')
   if(!groups.has(k))groups.set(k,{l,h,canals:[]})
   groups.get(k).canals.push(c)
  }
  // Put the shared assessment first, and contrast one explicitly measured exception.
  const ordered=[...groups.values()].sort((a,b)=>b.canals.length-a.canals.length)
  const [common,exception]=ordered
  const contrast=ordered.length===2&&!unspecified.length&&common.canals.length>=2&&exception.canals.length===1
   &&selected.length===common.canals.length+1&&ordered.every(g=>g.l&&g.l!==unknown&&g.h!==unknown&&
    g.canals.every(c=>!['Skupaj','En kanal','Drugi'].includes(c)))
  if(contrast){
   const first=fillingDescription(common).replace(/\.$/,'')
   list.push(first+', '+low(fillingDescription(exception,true)))
  }else for(const group of groups.values()){
   const sentence=fillingDescription(group)
   list.push(group.canals[0]==='Skupaj'&&selected.length?'Skupna ocena – '+low(sentence):sentence)
  }
  if(unspecified.length){
   const count=unspecified.length
   list.push((count===1?'Brez podrobnega opisa je označen ':count===2?'Brez podrobnega opisa sta označena ':'Brez podrobnega opisa so označeni ')+join(unspecified.map(c=>canalName(c))))
  }
  const extra=v.extra||[]
  const visible=extra.filter(x=>!x.startsWith('Sum'))
  if(visible.length)list.push((visible.length===1?'Viden je ':'Vidna sta ')+join(visible.map(low)))
  for(const x of extra.filter(x=>x.startsWith('Sum')))list.push('Obstaja '+low(x))
  return phrase(list)
 }
 const surfaces={M:'mezialni',O:'okluzalni',I:'incizalni',D:'distalni',B:'bukalni',V:'vestibularni',P:'palatinalni',L:'lingvalni'}
 function site(a){
  if(!a?.length)return ''
  return 'na '+join(a.map(x=>surfaces[x]))+' ploskvi'
 }
 // Build facts from the entry, without modifying it or inferring unmarked surfaces.
 const locationWords={M:'mezialno',O:'okluzalno',I:'incizalno',D:'distalno',B:'bukalno',V:'vestibularno',P:'palatinalno',L:'lingvalno'}
 const marginWords={
  'Previs':['previs zalivke','Viden je','s previsom'],
  'Robna špranja':['robna špranja','Vidna je','z robno špranjo'],
  'Fraktura zalivke':['fraktura zalivke','Vidna je','s frakturo']
 }
 function restorationFacts(row){
  const read=id=>row.tags.includes(choices[id])?row.details?.[id]||{}:null
  const filling=read(4),caries=read(3),crown=read(5)
  const margins=filling?[filling,...filling.edges||[]].filter(e=>e.margin||e.place?.length):[]
  const side=caries?.sides?.length===1?caries.sides[0]:null
  // Only link a single unambiguous change. Matching tooth numbers alone is insufficient.
  const edge=margins.length===1?margins[0]:null
  const linked=!!(side&&caries.type==='Sekundarni'&&!crown&&filling?.sides?.includes(side)
   &&edge?.place?.length===1&&edge.place[0]===side&&marginWords[edge.margin])
  return {tooth:row.t,filling,caries,margins,linked,side}
 }
 function marginText(edges){
  if(!edges.length)return ''
  const parts=edges.map(e=>{
   const where=site(e.place),words=marginWords[e.margin]
   if(words)return {noun:words[0]+(where?' '+where:''),verb:words[1]}
   const full=e.margin===unknown?'Roba zalivke ni mogoče oceniti':
    e.margin==='Brez vidne nepravilnosti'?'Rob zalivke je brez vidnih nepravilnosti':'Sprememba je označena'
   return {full:full+(where?' '+where:'')}
  })
  if(parts.length>1&&parts.every(x=>x.noun)){
   const feminine=parts.every(x=>x.verb==='Vidna je')
   const verb=parts.length===2?(feminine?'Vidni sta ':'Vidna sta '):(feminine?'Vidne so ':'Vidni so ')
   return verb+join(parts.map(x=>x.noun))
  }
  return phrase(parts.map(x=>x.full||x.verb+' '+x.noun))
 }
 function cariesText(v,subject,atMargin=false){
  const kind=v.type&&v.type!==unknown?low(v.type)+' ':''
  const depth={'Sklenina':' je viden v sklenini','Dentin':' sega v dentin','V bližini pulpe':' sega v bližino pulpe'}
  const place=site(v.sides)
  const lead=atMargin?'Ob '+surfaces[v.sides[0]].replace(/i$/,'em')+' robu zalivke je prisoten ':
   place?'Na '+place.slice(3)+(subject?' zoba '+subject:'')+' je ':
   subject?'Pri zobu '+subject+' je ':'Prisoten je '
  return phrase([lead+'sum na '+kind+'karies'+(depth[v.depth]?', ki'+depth[v.depth]:''),
   v.type===unknown&&'Vrste kariesa ni mogoče oceniti',v.depth===unknown&&'Globine spremembe ni mogoče oceniti'])
 }
 function restorationText(facts,treated){
  const {tooth,filling,margins,linked,side}=facts
  const code=filling.sides?.length?' '+filling.sides.join(''):''
  if(linked||treated){
   const lead='Zob '+tooth+' je '+(treated?'endodontsko zdravljen in ':'')+'oskrbljen z zalivko'+code
   if(linked)return lead+' '+marginWords[margins[0].margin][2]+' '+locationWords[side]
   return phrase([lead,marginText(margins)])
  }
  return phrase(['Na zobu '+tooth+' je vidna zalivka'+code,marginText(margins)])
 }
 function toothText(r,relation=''){
  const t=r.t,d=r.details||{},has=id=>r.tags.includes(choices[id])
  const text=[],handled=new Set()
  const take=id=>{handled.add(id);return d[id]||{}}
  if(has(1)&&has(6)){
   const pontic=finding(6,take(6))
   take(1)
   text.push('Zob '+t+' manjka, v njegovi regiji je viden '+pontic.slice(9))
  }
  const facts=restorationFacts(r)
  if(facts.filling){
   text.push(restorationText(facts,has(8)))
  }else if(has(8)){
   let lead='Zob '+t+' je endodontsko zdravljen'
   if(has(5)&&!d[5]?.fit&&!d[5]?.place?.length&&!d[5]?.role){
    take(5);lead+=' in oskrbljen s prevleko'
   }
   text.push(lead)
  }
  if(facts.caries)text.push(cariesText(facts.caries,text.length?'':t,facts.linked))
  if(has(8)){
   const canals=endo(take(8))
   // Keep the root explicit. A canal and a root need not correspond one to one.
   const single=canals.match(/^V ([^.]+? kanalu) (se |sega |)((?:ne)?homogena polnitev|polnitev) (konča |ni vidna|do apeksa|prek apeksa)(.*)$/)
   if(single&&has(9)&&text.length===1&&text[0]==='Zob '+t+' je endodontsko zdravljen'){
    const [,site,verb,subject,action,rest]=single
    text[0]='Pri endodontsko zdravljenem zobu '+t+' '+verb+subject+' v '+site+' '+action+rest
   }else text.push(canals)
  }
  if(has(9)){
   const v=take(9)
   const place=v.roots?.length?'Ob '+roots(v.roots)+(text.length?'':' zoba '+t):text.length?'':'Pri zobu '+t
   const attrs=[v.border,v.look].filter(x=>x&&x!==unknown).map(low)
   const size=v.diam&&v.diam!==unknown&&!v.diam.startsWith('> ')?' z ocenjenim največjim premerom '+v.diam:''
   text.push((place?place+' je vidna ':'Vidna je ')+[...attrs,'periapikalna sprememba'].join(' ')+size)
   if(v.diam?.startsWith('> '))text.push('Ocenjeni največji premer presega '+v.diam.slice(2))
   const unknowns=[['diam','premera'],['border','omejenosti'],['look','videza']].filter(([k])=>v[k]===unknown).map(([,s])=>s)
   if(unknowns.length)text.push('Ocena '+join(unknowns)+' spremembe ni mogoča')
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
  if(relation)text.push(relation)
  if(r.n.trim())text.push(text.length?r.n:'Regija '+t+' – '+r.n.trim())
  return phrase(text)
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
   case 7:return phrase(['Viden je implantat'+(v.prost==='Brez nadgradnje'?' brez nadgradnje':''),v.prost&&v.prost!=='Brez nadgradnje'&&(v.prost===unknown?unassessed('Nadgradnje'):'Nadgradnja je '+low(v.prost)),implantLoss(v),v.luc&&(v.luc===unknown?unassessed('Periimplantatne radiolucence'):'Periimplantatna radiolucenca '+(v.luc==='Vidna'?'je vidna':'ni vidna'))])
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
 // Assign each stored relation to exactly one destination in the report.
 // Never infer an affected root from a canal, a lesion or a free-text note.
 function relationSentence(group,inline=false){
  const {q,value,roots}=group[0]
  const ids=group.map(x=>x.t),many=ids.length>1,upper=q<=2
  const side=q===1||q===4?'desn':'lev'
  const sinus=side+'ega maksilarnega sinusa'
  const canal=side+'i mandibularni kanal'
  const target=upper?'dnom '+sinus:side+'im mandibularnim kanalom'
  const teeth=inline?'':(many?' zob ':' zoba ')+join(ids)
  const region=(many?'V regijah ':'V regiji ')+join(ids)
  const cap=x=>x[0].toUpperCase()+x.slice(1)
  if(value===unknown){
   const structure=upper?'dna '+sinus:side+'ega mandibularnega kanala'
   return 'Odnosa korenin'+teeth+' do '+structure+' ni mogoče oceniti'
  }
  if(value===course[0]){
   if(!roots.length){
    if(inline)return 'V predelu korenin je vidno projekcijsko prekrivanje z '+target
    return 'Korenine'+teeth+' se projekcijsko prekrivajo z '+target
   }
   const subject=roots.length===3?join(roots.map(x=>low(x)+' korenina')):join(roots.map(low))+' korenina'
   const verb=['prekriva','prekrivata','prekrivajo'][roots.length-1]
   return cap(subject)+teeth+' se projekcijsko '+verb+' z '+target
  }
  if(upper){
   if(value===sinusRelation[1]){
    const count=Math.min(ids.length,3)-1
    return ['Apeks','Apeksa','Apeksi'][count]+teeth+[' je',' sta',' so'][count]+' v projekciji dna '+sinus
   }
   if(value===sinusRelation[2])return (inline?'Ni':'Pri '+(many?'zobeh ':'zobu ')+join(ids)+' ni')+' projekcijskega prekrivanja korenin z '+target
  }else{
   if(value===course[3])return (inline?cap(canal):region+' '+canal)+' poteka ob spodnjem robu mandibule'
   const count=Math.min(ids.length,3)-1
   const location=value===course[1]?['v projekciji apeksa','v projekciji apeksov','v projekciji apeksov']:
    ['pod apeksom','pod apeksoma','pod apeksi']
   if(value===course[1]||value===course[2])return cap(canal)+' poteka '+location[count]+teeth
  }
  return region+' – '+value
 }
 function planRelations(byKey){
  const dental=new Map(),regional=new Map()
  for(const q of [1,2,4,3]){
   const key=fields[sideIndex[q]],a=byKey.get(key)?.landmarks
   if(!a)continue
   const groups=new Map()
   for(let n=4;n<=8;n++){
    const value=a[n]
    if(!value)continue
    const t=String(q)+n,r=byKey.get(t)
    const roots=value===course[0]?relationRoots(q<=2,n).filter(x=>a['root'+n]?.includes(x)):[]
    const entry={q,t,value,roots}
    const individual=r&&[3,4,5,8,9,12,13,14,15].some(id=>r.tags.includes(choices[id]))
    if(individual&&value===course[0]&&(roots.length||r.tags.includes(choices[12]))){
     dental.set(t,relationSentence([entry],true))
     continue
    }
    const group=roots.length?t:value
    if(!groups.has(group))groups.set(group,[])
    groups.get(group).push({...entry,individual})
   }
   const sentences=[]
   for(const group of groups.values()){
    const item=group[0]
    if(group.length===1&&item.individual){
     dental.set(item.t,relationSentence(group,true))
    }else sentences.push(relationSentence(group))
   }
   regional.set(key,phrase(sentences))
  }
  return {dental,regional}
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
  return phrase(out)
 }
 function region(r,relations=''){
  if(extras.includes(r.key))return extraNarrative(r)
  const i=fields.indexOf(r.key),out=[]
  const name=i<0?r.key:i<2?r.key:(i<5?'Zgornja':'Spodnja')+' čeljust '+['desno','spredaj','levo'][(i-2)%3]
  if(r.tags.length){
   const first=r.tags[0],plural=['Čeljustnici','Maksilarna sinusa','Čeljustna sklepa'].includes(name)
   if(r.key===regions[2]&&first.includes('izguba kosti'))out.push('Prisotna je '+low(first.replace('izguba kosti','izguba alveolarne kosti')))
   else if(r.key===regions[2]&&first.startsWith('Razširjenosti'))out.push('Razširjenosti izgube alveolarne kosti ni mogoče oceniti')
   else if(first==='Brez posebnosti')out.push(['Splošno','Zaključek'].includes(name)?'Brez posebnosti':name+(plural?' sta':' je')+' brez posebnosti')
   else if(first===unknown)out.push(name+' – področja ni mogoče oceniti')
   else if((i===0||i===1)&&r.tags.length===1&&first==='Zadebeljena sluznica'&&r.sinusSites?.[first]?.length===1&&r.sinusSites[first][0]==='ob dnu'){
    out.push('Ob dnu '+(i===0?'desnega':'levega')+' maksilarnega sinusa je vidna zadebelitev sluznice')
   }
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
  out.push(anatomy(r,i),relations)
  if(r.n.trim())out.push(i>=0?name+' – '+r.n.trim():r.n.trim())
  return [phrase(out),...boneLines(r)].filter(Boolean).join('\n')
 }
 // A summary is scoped to one complete arch and one dentition.
 // Developmental records and findings listed only in other sections
 // must never be silently included in 'preostali'.
 function normalSummary(records,maxilla,milk,perioTags){
  const expected=(milk?primary:teeth).filter(t=>upperArch(t)===maxilla)
  const arch=records.filter(r=>isMilk(r.t)===milk)
  if(arch.length!==expected.length||arch.some(r=>r.dev||!r.tags.some(tag=>!perioTags.includes(tag))))return ''
  const normal=arch.filter(r=>r.tags.length===1&&r.tags[0]===choices[0]&&!r.n.trim())
  if(normal.length<4||arch.some(r=>r.tags.includes(choices[0])&&!normal.includes(r)))return ''
  const subject=normal.length===arch.length?'Vsi':'Preostali'
  return subject+(milk?' mlečni':' stalni')+' zobje so brez posebnosti.'
 }
 // Group only findings whose full meaning can be rendered by the shared template.
 function groupKey(row,ids){
  if(row.n.trim()||row.dev||!ids.length||ids.some(i=>![3,4,5,7,8].includes(i)))return null
  const d=row.details||{}
  if(Object.keys(d).some(k=>k!=='4'||Object.keys(d[k]).some(f=>f!=='sides')))return null
  if(ids.includes(4)&&ids.includes(5))return null
  return [isMilk(row.t)?'milk':'adult',ids.join(','),d[4]?.sides?.join('')||''].join('|')
 }
 function groupedText(ids,items){
  const two=items.length===2,ts=join(items.map(r=>r.t).sort())
  const subject=(two?'Zoba ':'Zobje ')+ts
  const be=two?'sta ':'so ',treated=ids.includes(8)
  const predicates=[]
  if(ids.includes(7))return end('V regijah '+ts+(two?' sta vidna implantata':' so vidni implantati')+
   (ids.includes(5)?two?' s prevlekama':' s prevlekami':''))
  if(treated)predicates.push(two?'endodontsko zdravljena':'endodontsko zdravljeni')
  if(ids.includes(4)||ids.includes(5)){
   const filling=ids.includes(4)
   const code=items[0].details?.[4]?.sides?.join('')
   const kind=filling?(two?'z zalivkama':'z zalivkami'):(two?'s prevlekama':'s prevlekami')
   predicates.push((two?'oskrbljena ':'oskrbljeni ')+kind+(code?' '+code:''))
  }
  const lines=[]
  if(predicates.length)lines.push(subject+' '+be+join(predicates))
  if(ids.includes(3)){
   const target=predicates.length?(two?'obeh zobeh':'vseh navedenih zobeh'):'zobeh '+ts
   lines.push('Pri '+target+' je prisoten sum na karies')
  }
  return phrase(lines)
 }
 // Summarise only identical measured sites. Extent comes from the explicit regional assessment.
 function boneDescription(v,ids){
  const at=(ids.length===1?'Ob zobu ':'Ob zobeh ')+join(ids)
  const sides=[['mes','mezialno'],['dist','distalno']]
  const values=sides.filter(([k])=>v[k]&&v[k]!==unknown)
  const missing=sides.filter(([k])=>v[k]===unknown).map(([,side])=>side)
  const shape=v.shape&&v.shape!==unknown?low(v.shape)+' ':''
  const amount=values.length===2&&v.mes===v.dist?'mezialno in distalno '+v.mes:
   join(values.map(([k,side])=>side+' '+v[k]))
  const lines=[]
  if(missing.length===2){
   lines.push(at+' izgube alveolarne kosti mezialno in distalno ni mogoče oceniti')
  }else if(values.length){
   lines.push(at+' znaša ocenjena '+shape+'izguba alveolarne kosti '+amount)
  }else if(!missing.length){
   lines.push(at+' je vidna '+shape+'izguba alveolarne kosti')
  }else lines.push(at+' izgube alveolarne kosti '+missing[0]+' ni mogoče oceniti')
  if(values.length&&missing.length)lines.push('Izgube kosti '+missing[0]+' ni mogoče oceniti')
  if(v.shape===unknown)lines.push('Vzorca izgube kosti ni mogoče oceniti')
  else if(shape&&!values.length&&missing.length)lines.push('Označeni vzorec izgube kosti je '+low(v.shape).replace(/a$/,'i'))
  return phrase(lines)
 }
 function defectDescription(v,ids){
  if(!v.defect)return ''
  const at=(ids.length===1?'ob zobu ':'ob zobeh ')+join(ids)
  if(v.defect===unknown)return end('Vertikalnega defekta '+at+' ni mogoče oceniti')
  const depth=value=>value.replace('> ','več kot ')
  const sides=[['Mezialno',v.depthM],['Distalno',v.depthD]]
  const both=v.defect==='Obojestransko'
  if(both&&v.depthM===v.depthD&&ids.length===1){
   const value=v.depthM
   return phrase(['Mezialno in distalno '+at+' sta vidna vertikalna defekta'+
    (value&&value!==unknown?' z ocenjeno globino po '+depth(value):''),
    value===unknown&&'Globine defektov ni mogoče oceniti'])
  }
  return phrase(sides.filter(([side])=>both||v.defect===side).flatMap(([side,value])=>[
   side+' '+at+(ids.length===1?' je viden vertikalni defekt':ids.length===2?' sta vidna vertikalna defekta':' so vidni vertikalni defekti')+(value&&value!==unknown?' z ocenjeno globino '+(ids.length>1?'po ':'')+depth(value):''),
   value===unknown&&'Globine defekta '+low(side)+' ni mogoče oceniti'
  ]))
 }
 function boneSummary(records){
  const groups=new Map(),defects=new Map()
  for(const r of records){
   if(!r.tags.includes(choices[10]))continue
   const v=r.details?.[10]||{}
   for(const [map,fields] of [[groups,[v.shape,v.mes,v.dist]],[defects,[v.defect,v.depthM,v.depthD]]]){
    if(map===defects&&!v.defect)continue
    const key=JSON.stringify(fields)
    if(!map.has(key))map.set(key,{v,ids:[]})
    map.get(key).ids.push(r.t)
   }
  }
  return [...Array.from(groups.values(),g=>boneDescription(g.v,g.ids)),
   ...Array.from(defects.values(),g=>defectDescription(g.v,g.ids))]
 }
 function compose(input=rows,brief=false){
  const blocks=[]
  const priorities=new Map()
  function ranked(line,rank){
   if(brief)priorities.set(line,rank)
   return line
  }
  function add(name,lines){
   const content=lines.filter(Boolean)
   if(!content.length)return
   if(brief){
    const fallback=name==='Parodontalni status'?2:5
    for(const text of content)blocks.push({text,rank:priorities.get(text)??fallback})
   }
   else blocks.push(name+'\n'+content.join('\n'))
  }
  const recordsByKey=new Map(input.map(r=>[r.key,r]))
  const {dental,regional}=planRelations(recordsByKey)
  function areas(title,keys){
   const data=keys.map(k=>recordsByKey.get(k)).filter(Boolean)
   if(title==='Maksilarna sinusa'&&data.length===2&&data.every(r=>fields.slice(0,2).includes(r.key)&&!r.n.trim()&&!regional.get(r.key)&&r.tags.length===1&&r.tags[0]==='Brez posebnosti')){
    add(title,['Oba maksilarna sinusa sta brez posebnosti.']);return
   }
   add(title,data.map(r=>{
    const bone=fields.indexOf(r.key)>=2
    const rank=r.lesions?.length||bone&&r.tags.some(x=>x!=='Ni ocenljivo'&&x!=='Sum na frakturo')?0:
     bone&&r.tags.includes('Sum na frakturo')?1:regional.has(r.key)?4:5
    return ranked(region(r,regional.get(r.key)),rank)
   }))
  }
  areas('Kakovost posnetka',[regions[1]])
  areas('Splošne ugotovitve',[regions[0]])
  const perioTags=[choices[10],choices[11],choices[16]]
  const perioRows=input.filter(r=>r.t&&r.tags.some(tag=>perioTags.includes(tag)))
  for(const maxilla of [true,false]){
   const records=activeTeeth().map(t=>recordsByKey.get(t)).filter(r=>r&&upperArch(r.t)===maxilla)
   const lines=[]
   const summaries=[false,true].map(milk=>normalSummary(records,maxilla,milk,perioTags))
   const simple=['Manjka','Ni ocenljivo','Brez posebnosti']
   const normals=[]
   for(const tag of simple){
    const ts=records.filter(r=>(tag!==choices[0]||!summaries[Number(isMilk(r.t))])&&!r.n.trim()&&r.tags.length===1&&r.tags[0]===tag).map(r=>r.t).sort()
    if(!ts.length)continue
    const n=ts.length===1?0:ts.length===2?1:2
    const subject=['Zob ','Zoba ','Zobje '][n]+join(ts)
    if(tag===choices[0])normals.push(end(subject+[' je',' sta',' so'][n]+' brez posebnosti'))
    else if(tag===choices[1])lines.push(end(n===2?'Manjkajo zobje '+join(ts):subject+[' manjka',' manjkata'][n]))
    else lines.push(end(n===0?'Zoba '+ts[0]+' ni mogoče oceniti':'Ocena zob '+join(ts)+' ni mogoča'))
   }
   const groups=new Map()
   for(const source of records){
    const r={...source,tags:source.tags.filter(tag=>!perioTags.includes(tag))}
    if(!r.tags.length&&!r.n.trim())continue
    if(!r.n.trim()&&r.tags.length===1&&simple.includes(r.tags[0]))continue
    const ids=r.tags.map(x=>choices.indexOf(x)).sort((a,b)=>a-b)
    const key=(!dental.has(r.t)&&groupKey(source,ids))||'tooth'+r.t
    if(!groups.has(key))groups.set(key,{ids,items:[]})
    groups.get(key).items.push(r)
   }
   for(const {ids,items} of groups.values()){
    const line=items.length===1?toothText(items[0],dental.get(items[0].t)):groupedText(ids,items)
    const rank=ids.includes(9)?0:ids.some(id=>[14,15].includes(id))?1:
     ids.includes(7)?2:ids.some(id=>[3,4,5,8].includes(id))?3:4
    lines.push(ranked(line,rank))
   }
   for(const r of records.filter(r=>r.dev)){
    const label=isMilk(r.t)?'Mlečni zob ':'Stalni zob '
    lines.push(end(label+r.t+' – '+low(devText(r))))
   }
   lines.push(...normals,...summaries.filter(Boolean))
   add(maxilla?'Zgornja čeljust':'Spodnja čeljust',lines)
  }
  const anomaly=input.find(r=>r.key===growthKey)
  if(anomaly)add(growthKey,[phrase([...anomaly.tags,anomaly.n])])
  const summary=[]
  const overall=input.find(r=>r.key===regions[2])
  if(overall)summary.push(region(overall))
  for(const q of ['1','2','4','3','5','6','8','7']){
   const parts=new Map()
   const quadrant=perioRows.filter(r=>r.t[0]===q).sort((a,b)=>a.t-b.t)
   if(!quadrant.length)continue
   summary.push(...boneSummary(quadrant))
   for(const r of quadrant){
    for(const tag of perioTags.filter(tag=>tag!==choices[10]&&r.tags.includes(tag))){
     const sentence=toothText({...r,t:'FDI',n:'',tags:[tag]})
     if(!parts.has(sentence))parts.set(sentence,[])
     parts.get(sentence).push(r.t)
    }
   }
   for(const [sentence,ids] of parts){
    const template=ids.length===1?sentence:sentence.replace('Ob zobu FDI','Ob zobeh FDI').replace('furkaciji zoba FDI','furkacijah zob FDI').replace('Regija FDI','Regije FDI').replace('Zob FDI',ids.length===2?'Zoba FDI':'Zobje FDI')
    summary.push(template.replace('FDI',join(ids)))
   }
  }
  add('Parodontalni status',summary)
  areas('Čeljustni kosti',[regions[5],...fields.slice(2)])
  areas('Maksilarna sinusa',[regions[3],fields[0],fields[1]])
  extraHeading.forEach((name,i)=>areas(name,otherRegions.slice(i*2,i*2+2)))
  areas('Čeljustna sklepa',jointKeys)
  areas('Zaključek',[regions[6]])
  return brief?blocks.sort((a,b)=>a.rank-b.rank).map(b=>b.text).join('\n'):blocks.join('\n\n')
 }
 compose.proposal=()=>compose(conclusionInputs(rows),true)
 return compose
})()
let written=false,sourceVersion='',textMode=true
let renderedState,renderedText
function refreshProse(){
 conclusionReview.sync()
 window.onReportChange?.()
 if(renderedState!==reportState){
  renderedText=narrative()
  renderedState=reportState
 }
 if(!written){
  if($('draft').value!==renderedText)$('draft').value=renderedText
  sourceVersion=reportState
 }
 const stale=written&&sourceVersion!==reportState
 const differs=written&&$('draft').value!==renderedText
 if($('changes').hidden!==(!stale&&!differs))$('changes').hidden=!stale&&!differs
 if($('keepText').hidden!==(!stale))$('keepText').hidden=!stale
 const fresh=stale||differs?renderedText:''
 if($('fresh').value!==fresh)$('fresh').value=fresh
 if($('resetText').hidden!==(!written))$('resetText').hidden=!written
 putText($('textState'),stale?'Vnosi so se spremenili. Primerjaj besedili.':written?'Ročno urejen zapis':'Besedilo se sproti posodablja iz vnosov.')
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
 conclusionReview.setup()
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
 if(conclusionReview.stale()){
  revealReport()
  $('suggestConclusion').scrollIntoView?.({block:'center'})
  notify('Vnosi so se spremenili. Pred izvozom preveri ali odstrani zaključek.')
  return false
 }
 if(textMode&&written&&reportState!==sourceVersion){
  revealReport()
  $('changes').scrollIntoView?.({block:'center'})
  notify('Vnosi so se spremenili. Preveri ročni zapis in ga potrdi ali ponovno sestavi.')
  return false
 }
 if(textMode&&!$('draft').value.trim()){notify('Besedilo izvida je prazno.');return false}
 return true
}
