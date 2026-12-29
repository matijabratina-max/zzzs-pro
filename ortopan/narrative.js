// Slovenian report templates. No external service or diagnostic inference.
// Apply an inflected lexicon only to generated fragments, never to a completed report.
const reportLexicon=(()=>{
 const key='ortopan:wording:v1'
 const options=[
  ['Zalivka','Plomba',{zalivka:'plomba',zalivke:'plombe',zalivki:'plombi',zalivko:'plombo',zalivkama:'plombama',zalivkami:'plombami'}],
  ['Prevleka','Protetična krona',{prevlek:'protetičnih kron',prevleka:'protetična krona',prevleke:'protetične krone',prevleko:'protetično krono',prevlekama:'protetičnima kronama',prevlekami:'protetičnimi kronami'}],
  ['Implantat','Vsadek',{implantat:'vsadek',implantata:'vsadka',implantati:'vsadki'}],
  ['Apeks','Vršek korenine',{apeks:'vršek korenine',apeksa:'vrška korenine',apeksom:'vrškom korenine',apeksov:'vrškov korenin',apeksoma:'vrškoma korenin',apeksi:'vrški korenin'}]
 ]
 const selected=new Set()
 let forms=new Map()
 function rebuild(){
  forms=new Map(options.flatMap(([,,table],i)=>selected.has(i)?Object.entries(table):[]))
 }
 function apply(text){
  if(!forms.size||!text)return text
  const result=text.replace(/\p{L}+/gu,word=>{
   const term=forms.get(word.toLowerCase())
   if(!term)return word
   return word[0]===word[0].toUpperCase()?term[0].toUpperCase()+term.slice(1):term
  })
  return result.replace(/\bz plomb(o|ama|ami)\b/g,'s plomb$1')
 }
 function setup(){
  const status=$('wordStatus')
  const unavailable='Hramba ni na voljo. Izbira velja do osvežitve strani.'
  try{
   const saved=JSON.parse(localStorage.getItem(key)||'[]')
   if(Array.isArray(saved))options.forEach((_,i)=>{if(saved.includes(i))selected.add(i)})
  }catch{status.textContent=unavailable}
  rebuild()
  const controls=options.map(([base,other],i)=>{
   const label=document.createElement('label'),select=document.createElement('select')
   label.textContent=base
   select.id='wordChoice'+i
   for(const name of [base,other]){
    const item=document.createElement('option')
    item.textContent=name;select.append(item)
   }
   select.selectedIndex=Number(selected.has(i))
   select.onchange=()=>{
    if(select.selectedIndex===1)selected.add(i)
    else selected.delete(i)
    update()
   }
   label.append(select);$('wordChoices').append(label)
   return select
  })
  function update(){
   rebuild()
   try{
    if(selected.size)localStorage.setItem(key,JSON.stringify([...selected]))
    else localStorage.removeItem(key)
    status.textContent=selected.size?'Izbira je shranjena v tem brskalniku.':'V uporabi so privzeti izrazi.'
   }catch{status.textContent=unavailable}
   renderedState=undefined
   clearTextExport()
   refreshProse()
  }
  $('wordReset').onclick=()=>{
   selected.clear()
   controls.forEach(el=>el.selectedIndex=0)
   update()
  }
  renderedState=undefined
 }
 return {apply,setup}
})()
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
  if(canals.length===2&&canals.includes('MB1')&&canals.includes('MB2')&&adj&&l==='Do apeksa'){
   return 'Polnitvi obeh meziobukalnih kanalov sta '+adj+' in segata do apeksa.'
  }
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
 const marginWords={
  'Previs':['previs zalivke','Viden je'],
  'Robna špranja':['robna špranja','Vidna je'],
  'Fraktura zalivke':['fraktura zalivke','Vidna je']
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
  return {tooth:row.t,filling,caries,margins,linked}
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
 function cariesText(v,subject,atMargin=false,place=site(v.sides)){
  const kind=v.type&&v.type!==unknown?low(v.type)+' ':''
  const depth={'Sklenina':' je viden v sklenini','Dentin':' sega v dentin','V bližini pulpe':' sega v bližino pulpe'}
  const lead=atMargin?'Ob '+surfaces[v.sides[0]].replace(/i$/,'em')+' robu zalivke je prisoten ':
   place?'Na '+place.slice(3)+(subject?' zoba '+subject:'')+' je ':
   subject?'Pri zobu '+subject+' je ':'Prisoten je '
  return phrase([lead+'sum na '+kind+'karies'+(depth[v.depth]?', ki'+depth[v.depth]:''),
   v.type===unknown&&'Vrste kariesa ni mogoče oceniti',v.depth===unknown&&'Globine spremembe ni mogoče oceniti'])
 }
 function restorationText(facts,treated){
  const {tooth,filling,margins,linked}=facts
  const code=filling.sides?.length?' '+filling.sides.join(''):''
  // Compact wording only for individually localized defects on recorded surfaces.
  if((linked||margins.length>1)&&margins.every(e=>marginWords[e.margin]&&e.place?.length===1
    &&surfaces[e.place[0]]&&filling.sides?.includes(e.place[0]))){
   const defects=margins.map(e=>{
    const stem=surfaces[e.place[0]].slice(0,-1)
    if(e.margin==='Previs')return stem+'im previsom'
    return stem+'o '+(e.margin==='Robna špranja'?'robno špranjo':'frakturo zalivke')
   })
   const prep=/^[sšpktfčhc]/.test(defects[0])?'s':'z'
   return 'Zob '+tooth+' je '+(treated?'endodontsko zdravljen in ':'')+'oskrbljen z zalivko'+code+' '+prep+' '+join(defects)
  }
  if(treated){
   const lead='Zob '+tooth+' je endodontsko zdravljen in oskrbljen z zalivko'+code
   return phrase([lead,marginText(margins)])
  }
  return phrase(['Na zobu '+tooth+' je vidna zalivka'+code,marginText(margins)])
 }
 function toothText(r,relation='',brief=false){
  const t=r.t,d=r.details||{},has=id=>r.tags.includes(choices[id])
  const text=[],handled=new Set()
  const take=id=>{handled.add(id);return d[id]||{}}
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
  if(facts.caries){
   const c=facts.caries
   if(has(5)&&!has(4)&&!has(7)&&!has(8)&&!d[5]?.fit&&!d[5]?.role&&!d[5]?.place?.length&&r.tags.length===2){
    take(5)
    text.push('Zob '+t+' je oskrbljen s prevleko')
   }
   if(brief&&r.tags.length===1&&c.type!==unknown&&!c.depth){
    const place=site(c.sides)
    text.push('Sum na '+(c.type?low(c.type)+' ':'')+'karies '+(place?place+' zoba ':'pri zobu ')+t)
   }else text.push(cariesText(c,text.length?'':t,facts.linked))
  }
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
   const lesion=[...attrs,'periapikalna sprememba'].join(' ')
   if(brief&&r.tags.length===1){
    const location=v.roots?.length?'ob '+roots(v.roots)+' zoba ':'pri zobu '
    const tooth=r.treatedContext?'endodontsko zdravljenem zobu ':null
    const site=tooth?(v.roots?.length?'ob '+roots(v.roots)+' endodontsko zdravljenega zoba ':'pri '+tooth):location
    text.push(lesion[0].toUpperCase()+lesion.slice(1)+' '+site+t+size)
   }else text.push((place?place+' je vidna ':'Vidna je ')+lesion+size)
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
   if(relation&&r.tags.length===1&&!v.near&&!v.depth&&v.angle!==unknown&&v.angle!=='Druga'
      &&relation.includes(' korenina se projekcijsko prekriva')){
    lead+=', '+low(relation).replace(' se projekcijsko',' pa se projekcijsko')
    relation=''
   }
   text.push(lead,v.angle===unknown&&'Angulacije ni mogoče oceniti',v.angle==='Druga'&&'Označena je drugačna angulacija',v.depth===unknown&&'Višine krone ni mogoče oceniti',({'Brez vidnega prekrivanja':'Prekrivanje s sosednjim zobom ni vidno','Projekcijsko prekrivanje':'Zob se projekcijsko prekriva s sosednjim zobom','Sum na resorpcijo':'Obstaja sum na resorpcijo sosednjega zoba','Sosednji zob manjka':'Sosednji zob manjka',[unknown]:'Odnosa do sosednjega zoba ni mogoče oceniti'})[v.near])
  }
  for(const id of [1,0,2,7,5,6,11,13,14,15]){
   if(!has(id)||handled.has(id))continue
   let detail=d[id]||{}
   if(id===7&&has(5)&&!d[5]?.role&&!d[5]?.fit&&!d[5]?.place?.length&&(!detail.prost||detail.prost==='Prevleka')){
    take(5)
    detail={...detail,prost:'Prevleka'}
   }
   let line=finding(id,detail)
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
  const generated=reportLexicon.apply(phrase(text))
  const note=r.n.trim()?(generated?r.n:'Regija '+t+' – '+r.n.trim()):''
  return phrase([generated,note])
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
   case 7:return phrase(['Viden je implantat'+(v.prost==='Prevleka'?' s prevleko':v.prost==='Brez nadgradnje'?' brez nadgradnje':''),v.prost&&!['Prevleka','Brez nadgradnje'].includes(v.prost)&&(v.prost===unknown?unassessed('Nadgradnje'):'Nadgradnja je '+low(v.prost)),implantLoss(v),v.luc&&(v.luc===unknown?unassessed('Periimplantatne radiolucence'):'Periimplantatna radiolucenca '+(v.luc==='Vidna'?'je vidna':'ni vidna'))])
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
  out.push(reportLexicon.apply(anatomy(r,i)),reportLexicon.apply(relations))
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
 // Record explicit absence independently of a pontic. Never infer absence from a bridge.
 function missingGroups(records){
  const groups=new Map()
  for(const r of records){
   if(!r.tags.includes(choices[1]))continue
   const note=r.tags.length===1?r.n.trim():''
   const key=JSON.stringify([isMilk(r.t),note])
   if(!groups.has(key))groups.set(key,{note,ids:[]})
   groups.get(key).ids.push(r.t)
  }
  return [...groups.values()].map(({note,ids})=>{
   const ts=join(ids.sort())
   return phrase([ids.length===1?'Zob '+ts+' manjka':ids.length===2?'Zoba '+ts+' manjkata':'Manjkajo zobje '+ts,note])
  })
 }
 function prostheticKey(r,ids){
  if(r.dev)return null
  const d=r.details||{},note=r.n.trim()
  const key=[isMilk(r.t),ids,note]
  if(ids.length===1&&ids[0]===6){
   const v=d[6]||{}
   if(Object.keys(v).some(k=>!['type','fit'].includes(k)))return null
   return JSON.stringify([...key,v.type,v.fit])
  }
  if(!ids.includes(5)||ids.some(id=>![5,7,8].includes(id)))return null
  if(ids.includes(8)&&Object.keys(d[8]||{}).length)return null
  if(ids.includes(7)&&Object.keys(d[7]||{}).some(k=>k!=='prost'||d[7][k]!=='Prevleka'))return null
  const c=d[5]||{}
  if(Object.keys(c).some(k=>!['role','fit','place'].includes(k)))return null
  if(!note&&!c.role&&!c.fit&&!c.place?.length)return null
  return JSON.stringify([...key,c.role,c.fit,[...c.place||[]].sort()])
 }
 function ponticGroup(items,ts,two){
  const v=items[0].details?.[6]||{}
  const kind={'Vmesni člen':'vmesn','Mezialni previsni člen':'mezialn','Distalni previsni člen':'distaln'}[v.type]
  const ending=two?'a':'i'
  const adjective=kind?kind+ending+' '+(kind==='vmesn'?'':'previsn'+ending+' '):''
  const lead='V regijah '+ts+(two?' sta vidna ':' so vidni ')+adjective+(two?'člena':'členi')+' mostička'
  const contact={
   Stik:two?'Oba člena se stikata z grebenom':'Vsi navedeni členi se stikajo z grebenom',
   Razmik:'Med '+(two?'obema členoma':'navedenimi členi')+' in grebenom je razmik',
   [unknown]:'Odnosa členov do grebena ni mogoče oceniti'
  }
  return phrase([lead,contact[v.fit]])
 }
 function crownGroup(ids,items,ts,two){
  const v=items[0].details?.[5]||{},implant=ids.includes(7)
  const adj={'Samostojna prevleka':'samostojn','Spojena prevleka':'spojen'}[v.role]
  const prefix=adj?'s '+adj+(two?'ima ':'imi '):'s '
  const crowns=prefix+(two?'prevlekama':'prevlekami')
  const subject=(two?'Zoba ':'Zobje ')+ts
  const treated=ids.includes(8)?(two?'endodontsko zdravljena in ':'endodontsko zdravljeni in '):''
  let lead=implant?'V regijah '+ts+(two?' sta vidna implantata ':' so vidni implantati ')+crowns:
   subject+(two?' sta ':' so ')+treated+(two?'oskrbljena ':'oskrbljeni ')+crowns
  if(v.role==='Nosilec mostička')lead+=two?' in služita kot nosilca mostička':' in služijo kot nosilci mostička'
  const location=site(v.place)
  const fit={'Brez vidne špranje':'Robne špranje niso vidne','Vidna špranja':two?'Vidni sta robni špranji':'Vidne so robne špranje',
   Previs:two?'Vidna sta previsa prevlek':'Vidni so previsi prevlek','Kratek rob':two?'Robova prevlek sta kratka':'Robovi prevlek so kratki',
   [unknown]:'Robnega prileganja prevlek ni mogoče oceniti'}[v.fit]
  const detail=fit||(location?'Označeno mesto spremembe je':'')
  return phrase([lead,detail+(location?' '+location:'')])
 }
 // Group only findings whose full meaning can be rendered by the shared template.
 function groupKey(row,ids){
  if(row.dev)return null
  if(row.n.trim()&&(!ids.length||(ids.length===1&&[0,2].includes(ids[0])))){
   return JSON.stringify(['note',isMilk(row.t),ids,row.n.trim()])
  }
  if(!ids.length)return null
  const d=row.details||{}
  if(ids.length===1&&[9,12,13,14,15].includes(ids[0])&&!Object.keys(d[ids[0]]||{}).length){
   return JSON.stringify(['simple',isMilk(row.t),ids,!!row.treatedContext,row.n.trim()])
  }
  if(ids.some(i=>![3,4,5,7,8].includes(i)))return null
  if(Object.keys(d).some(k=>k!=='4'||Object.keys(d[k]).some(f=>f!=='sides')))return null
  if(ids.includes(4)&&ids.includes(5))return null
  const signature=[isMilk(row.t)?'milk':'adult',ids.join(','),d[4]?.sides?.join('')||'']
  return row.n.trim()?JSON.stringify([...signature,row.n.trim()]):signature.join('|')
 }
 // Keep FDI and location together. Split long series into pairs or triples.
 function shortSeries(entries,format,separator=' '){
  const ordered=[...entries].sort((a,b)=>a.t-b.t)
  const sentences=[]
  while(ordered.length){
   const count=ordered.length===4?2:3
   sentences.push(end(format(ordered.splice(0,count))))
  }
  return sentences.join(separator)
 }
 function combineFillings(groups){
  for(const kind of ['adult','milk']){
   const batch=[...groups].filter(([key,g])=>key.startsWith(kind+'|4|')&&g.items.length===1&&g.items[0].details?.[4]?.sides?.length)
   if(batch.length===1){
    const crownKey=kind+'|5|',crowns=groups.get(crownKey)?.items
    if(crowns?.length!==1)continue
    const filling=batch[0][1].items[0]
    batch[0][1].summary='Na zobu '+filling.t+' je vidna zalivka '+filling.details[4].sides.join('')+', na zobu '+crowns[0].t+' pa prevleka.'
    groups.delete(crownKey)
   }else if(batch.length>1){
    batch[0][1].summary=shortSeries(batch.map(([,g])=>g.items[0]),items=>{
     const terms=items.map(r=>r.t+' ('+r.details[4].sides.join('')+')')
     return (items.length===2?'Zalivki sta na zobeh ':'Zalivke so na zobeh ')+join(terms)
    })
    for(const [key] of batch.slice(1))groups.delete(key)
   }
  }
 }
 function cariesGroup(r){
  const d=r.details?.[3]
  if(r.tags.length!==1||r.tags[0]!==choices[3]||r.dev||r.n.trim()||!d)return null
  if(Object.keys(r.details).length!==1||Object.keys(d).some(k=>!['sides','type','depth'].includes(k)))return null
  if(d.sides?.length!==1||!surfaces[d.sides[0]]||d.type===unknown||d.depth===unknown)return null
  return ['sites',isMilk(r.t),d.type||'',d.depth||''].join('|')
 }
 function sharedCaries(items,brief){
  return shortSeries(items,group=>{
   const places=group.map(r=>site(r.details[3].sides)+' zoba '+r.t)
   const where=join(places)
   const detail=group[0].details[3]
   if(brief&&!detail.depth)return 'Sum na '+(detail.type?low(detail.type)+' ':'')+'karies '+where
   return cariesText(detail,null,false,where)
  },brief?'\n':' ')
 }
 function groupedText(ids,items){
  const two=items.length===2,ts=join(items.map(r=>r.t).sort())
  const subject=(two?'Zoba ':'Zobje ')+ts
  const be=two?'sta ':'so ',treated=ids.includes(8)
  if(ids.length===1&&ids[0]===0)return end(subject+' '+be+'brez posebnosti')
  if(ids.length===1&&ids[0]===2)return end('Ocena zob '+ts+' ni mogoča')
  if(ids.length===1&&ids[0]===12)return end(subject+' '+be+(two?'retinirana':'retinirani'))
  if(ids.length===1&&ids[0]===13)return end('V regijah '+ts+(two?' sta vidni zaostali korenini':' so vidne zaostale korenine'))
  if(ids.length===1&&[9,14,15].includes(ids[0])){
   const treated=ids[0]===9&&items[0].treatedContext?'endodontsko zdravljenih ':''
   const what={9:'periapikalna sprememba',14:'resorpcija',15:'fraktura'}[ids[0]]
   return end('Pri vsakem od '+treated+'zob '+ts+' je vidna '+what)
  }
  if(ids.includes(6))return ponticGroup(items,ts,two)
  if(ids.includes(5)&&ids.every(id=>[5,7,8].includes(id)))return crownGroup(ids,items,ts,two)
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
 // Compare sides by coded location, independently of selection order. Strip only
 // facts already rendered together; retain all side-specific relations and measurements.
 function pairedAreas(data,emit){
  const copy=new Map(data.map(r=>[r.key,{...r,tags:[...r.tags],landmarks:{...r.landmarks}}]))
  const normal='Brez posebnosti'
  function pair(right,left,describe,prefix='',label=low){
   const a=copy.get(right),b=copy.get(left)
   if(!a||!b||a.n.trim()||b.n.trim())return
   const common=a.tags.filter(t=>b.tags.includes(t))
   const shared=[]
   for(const tag of common){
    const first=[...a.sinusSites?.[tag]||[]].sort(),second=[...b.sinusSites?.[tag]||[]].sort()
    if(JSON.stringify(first)!==JSON.stringify(second))continue
    const text=describe(tag,first)
    if(!text)continue
    shared.push({text,tag,first})
    for(const row of [a,b])row.tags=row.tags.filter(t=>t!==tag)
   }
   if(!shared.length)return
   const rank=boneTags.includes(shared[0].tag)&&fields.indexOf(right)>=2?
    (shared.every(v=>v.tag===unknown||v.tag===normal)?5:shared.every(v=>v.tag==='Sum na frakturo')?1:0):5
   if(shared.length>1&&prefix){
    const findings=shared.map(({tag,first})=>label(tag)+(first.length?' '+join(first):''))
    const verb=shared.length===2?' sta opisani naslednji ugotovitvi – ':' so opisane naslednje ugotovitve – '
    emit(end(prefix+verb+join(findings)),rank)
   }else emit(phrase(shared.map(v=>v.text)),rank)
  }
  pair(fields[0],fields[1],(tag,sites)=>{
   if(tag===normal)return 'Levi in desni maksilarni sinus sta brez posebnosti'
   if(tag===unknown)return 'Levega in desnega maksilarnega sinusa ni mogoče oceniti'
   const where=sites.length?' '+join(sites):''
   if(tag==='Zadebeljena sluznica')return 'V levem in desnem maksilarnem sinusu so'+where+' vidne zadebelitve sluznice'
   const verb=['Nivo tekočine','Tujek'].includes(tag)?'viden':'vidna'
   return 'V levem in desnem maksilarnem sinusu je'+where+' '+verb+' '+low(tag)
  },'V levem in desnem maksilarnem sinusu',tag=>tag==='Zadebeljena sluznica'?'zadebelitev sluznice':low(tag))
  pair(...jointNames,tag=>{
   if(tag===normal||tag===unknown){
    const comparison=copy.get(regions[4])
    if(comparison?.tags.includes(tag)&&!comparison.n.trim())comparison.tags=comparison.tags.filter(t=>t!==tag)
    return tag===normal?'Levi in desni TMS sta brez posebnosti':'Levega in desnega TMS ni mogoče oceniti'
   }
   const finding=jointText[jointTags.indexOf(tag)]
   return finding?'Na levem in desnem mandibularnem kondilu je '+(tag==='Osteofit'?'viden ':'vidna ')+finding:''
  },'Na levem in desnem mandibularnem kondilu',tag=>jointText[jointTags.indexOf(tag)])
  pair(...carotids,tag=>{
   if(tag===unknown)return 'Leve in desne karotidne regije ni mogoče oceniti'
   const finding={'Vidna kalcinacija':'je vidna kalcinacija','Sum na kalcinacijo':'je prisoten sum na kalcinacijo','Brez vidnih kalcinacij':'ni vidnih kalcinacij'}[tag]
   return finding?'V projekciji leve in desne karotidne bifurkacije '+finding:''
  })
  pair(otherRegions[0],otherRegions[1],tag=>tag===normal?'Nosni pretin in nosna votlina sta v prikazanem delu brez vidnih posebnosti':'')
  pair(otherRegions[2],otherRegions[3],tag=>tag===normal?'Prikazani del vratne hrbtenice in mehka tkiva vratu so brez vidnih posebnosti':'')
  for(const [i,jaw] of [[2,'zgornje'],[5,'spodnje']]){
   const a=copy.get(fields[i]),b=copy.get(fields[i+2])
   if(!a||!b||a.n.trim()||b.n.trim())continue
   if(!a.lesions?.length&&!b.lesions?.length){
    pair(a.key,b.key,tag=>{
     if(tag===normal)return 'Leva in desna stran '+jaw+' čeljusti sta brez posebnosti'
     if(tag===unknown)return 'Leve in desne strani '+jaw+' čeljusti ni mogoče oceniti'
     const verb=['Tujek','Sum na frakturo'].includes(tag)?'prisoten':'prisotna'
     return 'Na levi in desni strani '+jaw+' čeljusti je '+verb+' '+low(tag)
    },'Na levi in desni strani '+jaw+' čeljusti')
   }
   if(i!==5)continue
   const x=a.landmarks,y=b.landmarks
   for(const k of ['fm','canal']){
    if(!x[k]||x[k]!==y[k]||!visibility.includes(x[k]))continue
    if(k==='fm'&&(x.site||y.site||x.height||y.height))continue
    const clarity=x[k]==='Jasno viden'?'jasno':'delno'
    const text=x[k]===unknown?(k==='fm'?'Položaja foramna mentale levo in desno ni mogoče oceniti':'Levega in desnega mandibularnega kanala ni mogoče oceniti'):
     k==='fm'?'Foramen mentale je levo in desno '+clarity+' viden':'Levi in desni mandibularni kanal sta '+clarity+' vidna'
    emit(end(text),5)
    delete x[k];delete y[k]
   }
  }
  return [...copy.values()]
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
   const lines=[],entries=keys.map(k=>recordsByKey.get(k)).filter(Boolean)
   const data=entries.length<2?entries:pairedAreas(entries,(text,rank)=>lines.push(ranked(text,rank)))
   add(title,[...lines,...data.map(r=>{
    const bone=fields.indexOf(r.key)>=2
    // Reading order only. A recorded image limitation qualifies all subsequent findings.
    const rank=r.key===regions[1]?-1:r.lesions?.length||bone&&r.tags.some(x=>x!=='Ni ocenljivo'&&x!=='Sum na frakturo')?0:
     bone&&r.tags.includes('Sum na frakturo')?1:regional.has(r.key)?4:5
    return ranked(region(r,regional.get(r.key)),rank)
   })])
  }
  areas('Kakovost posnetka',[regions[1]])
  areas('Splošne ugotovitve',[regions[0]])
  const perioTags=[choices[10],choices[11],choices[16]]
  const perioRows=input.filter(r=>r.t&&r.tags.some(tag=>perioTags.includes(tag)))
  for(const maxilla of [true,false]){
   const records=activeTeeth().map(t=>recordsByKey.get(t)).filter(r=>r&&upperArch(r.t)===maxilla)
   const lines=[]
   const summaries=[false,true].map(milk=>normalSummary(records,maxilla,milk,perioTags))
   lines.push(...missingGroups(records))
   const simple=['Ni ocenljivo','Brez posebnosti']
   const normals=[]
   for(const tag of simple){
    const ts=records.filter(r=>(tag!==choices[0]||!summaries[Number(isMilk(r.t))])&&!r.n.trim()&&r.tags.length===1&&r.tags[0]===tag).map(r=>r.t).sort()
    if(!ts.length)continue
    const n=ts.length===1?0:ts.length===2?1:2
    const subject=['Zob ','Zoba ','Zobje '][n]+join(ts)
    if(tag===choices[0])normals.push(end(subject+[' je',' sta',' so'][n]+' brez posebnosti'))
    else lines.push(end(n===0?'Zoba '+ts[0]+' ni mogoče oceniti':'Ocena zob '+join(ts)+' ni mogoča'))
   }
   const groups=new Map()
   for(const source of records){
    if(source.tags.length===1&&source.tags[0]===choices[1])continue
    const r={...source,tags:source.tags.filter(tag=>tag!==choices[1]&&!perioTags.includes(tag))}
    if(!r.tags.length&&!r.n.trim())continue
    if(!r.n.trim()&&r.tags.length===1&&simple.includes(r.tags[0]))continue
    const ids=r.tags.map(x=>choices.indexOf(x)).sort((a,b)=>a-b)
    const key=(!dental.has(r.t)&&(prostheticKey(r,ids)||(r.tags.length===source.tags.length&&(cariesGroup(source)||groupKey(source,ids)))))||'tooth'+r.t
    if(!groups.has(key))groups.set(key,{ids,items:[]})
    groups.get(key).items.push(r)
   }
   if(!brief)combineFillings(groups)
   for(const {ids,items,summary} of groups.values()){
    if(summary){lines.push(reportLexicon.apply(summary));continue}
    if(!ids.length&&items.length>1){
     lines.push(end('Regije '+join(items.map(r=>r.t).sort())+' – '+items[0].n.trim()))
     continue
    }
    if(items.length>1&&ids.length===1&&ids[0]===3&&cariesGroup(items[0])){
     const shared=sharedCaries(items,brief)
     for(const line of shared.split('\n'))lines.push(ranked(line,3))
     continue
    }
    const line=items.length===1?toothText(items[0],dental.get(items[0].t),brief):phrase([reportLexicon.apply(groupedText(ids,items)),items[0].n])
    const rank=ids.includes(9)?0:ids.some(id=>[14,15].includes(id))?1:
     ids.includes(7)?2:ids.some(id=>[3,4,5,8].includes(id))?3:4
    lines.push(ranked(line,rank))
   }
   for(const r of records.filter(r=>r.dev)){
    const label=isMilk(r.t)?'Mlečni zob ':'Stalni zob '
    lines.push(end(label+r.t+' – '+reportLexicon.apply(low(devText(r)))))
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
  if(!brief)return blocks.join('\n\n')
  // Only identical, complete generated blocks may collapse. Preserve separate measurements
  // and all lines within a multi-line lesion description.
  return [...new Set(blocks.sort((a,b)=>a.rank-b.rank).map(b=>b.text))].join('\n')
 }
 compose.proposal=()=>compose(conclusionInputs(rows),true)
 return compose
})()
// Manual edit review. Compare each line separately, ignoring the order of whole lines.
// These lexical hints do not validate free text or establish a diagnosis.
// Distinguish the six tested clinical attributes from general vocabulary changes.
// Compare inflected terms within the same line, after mapping known equivalents.
const attributeRules=[
 ['vrsto kariesa',/karies/,'primarn|sekundarn|koreninsk'],
 ['globino kariesa',/karies/,'sklenin|dentin|pulp'],
 ['homogenost polnitve',/polnit|kanal/,'nehomogen|homogen'],
 ['vzorec izgube kosti',/izgub[^.]*kost|kost[^.]*izgub/,'horizontaln|vertikaln|kombiniran'],
 ['projekcijsko prekrivanje',/prekriv/,'projekcij'],
 ['prileganje prevleke',/prevlek|kron|robov|rob[a-z]* prilegan/,'krat|predolg|dolg|previs|špranj|neustrez|ustrez']
].map(([label,context,stems])=>[label,context,new RegExp('(?:^|[^\\p{L}])('+stems+')','gu')])
function attributeTokens(line){
 const text=line.toLowerCase().replace(/\bheterogen/gu,'nehomogen')
  .replace(/\bprekrat/gu,'krat')
 return attributeRules.map(([,context,pattern])=>context.test(text)?
  Array.from(text.matchAll(pattern),match=>match[1]).join('|'):'')
}
function reportDifferences(original,edited){
 const rules=[
  ['številke zob',/\b(?:[1-4][1-8]|[5-8][1-5])\b(?!\s*(?:mm|%|×))/g],
  ['mere',/(?:več kot |manj kot |približno |[<>]\s*)?\d+(?:[.,]\d+)?(?:\s*×\s*\d+(?:[.,]\d+)?)?\s*(?:mm|%)/gi],
  ['stran',/\b(?:lev|desn)\p{L}*/giu],
  ['ploskve in korenine',/\b(?!V\s+\p{Ll})[MODIVPLB]{1,8}\b|\b(?:mezial|distal|okluzal|incizal|vestibular|lingval|palatinal|bukal|meziobukal|distobukal|meziolingval|distolingval)\p{L}*/gu],
  ['stopnja gotovosti',/\b(?:sum|sumljiv\p{L}*|možen|možna|verjet\p{L}*)\b/giu],
  ['zanikanje',/\b(?:ne|ni|nista|niso|brez)\b/gi],
  ['ugotovitve',/\b(?:karies|zalivk|plomb|prevlek|protetičn|implantat|vsad|vrš|previs|fraktur|radiolucen|periapikal|kanal|apeks|retiniran|manjka|resorpcij|polnit|homogen|nehomogen|sekundarn|primarn|prvem|drugem|pred|prek)\p{L}*|špranj\p{L}*/giu]
 ]
 const labels=[...rules,...attributeRules].map(([label])=>label)
 const collect=text=>{
  const map=new Map()
  for(const line of text.split('\n')){
   const tokens=rules.map(([,re])=>(line.match(re)||[]).map(x=>x.toLowerCase().replace(/\s/g,'').replace(',','.')).join('|'))
   tokens.push(...attributeTokens(line))
   if(!tokens.some(Boolean))continue
   const key=JSON.stringify(tokens)
   if(!map.has(key))map.set(key,{tokens,count:0})
   map.get(key).count++
  }
  return map
 }
 const a=collect(original),b=collect(edited)
 const unmatched=(left,right)=>[...left].flatMap(([key,{tokens,count}])=>Array(Math.max(0,count-(right.get(key)?.count||0))).fill(tokens))
 const before=unmatched(a,b),after=unmatched(b,a)
 if(!before.length&&!after.length)return []
 const signature=(rows,i)=>JSON.stringify(rows.map(r=>r[i]).filter(Boolean).sort())
 const issues=labels.filter((_,i)=>signature(before,i)!==signature(after,i))
 return issues.length?issues:['povezavo med ugotovitvami in mesti v izvidu']
}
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
 const warning=$('reportDifferences')
 const issues=differs?reportDifferences(renderedText,$('draft').value):[]
 warning.hidden=!issues.length
 putText(warning,issues.length?'Ročni zapis se razlikuje od besedila iz vnosov. Preveri '+issues.join(', ')+'.':'')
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
 reportLexicon.setup()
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
