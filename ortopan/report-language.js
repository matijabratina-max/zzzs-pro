// Slovenian report templates. No external service or diagnostic inference.
// Apply an inflected lexicon only to generated fragments, never to a completed report.
const reportLexicon=(()=>{
 const options=[
  ['Zalivka','Plomba',{zalivk:'plomb',zalivkah:'plombah',zalivka:'plomba',zalivke:'plombe',zalivki:'plombi',zalivko:'plombo',zalivkama:'plombama',zalivkami:'plombami'}],
  ['Prevleka','Protetična krona',{prevlek:'protetičnih kron',prevleka:'protetična krona',prevleke:'protetične krone',prevleko:'protetično krono',prevlekama:'protetičnima kronama',prevlekami:'protetičnimi kronami'}],
  ['Implantat','Vsadek',{implantat:'vsadek',implantatu:'vsadku',implantata:'vsadka',implantati:'vsadki'}],
  ['Apeks','Vršek korenine',{apeks:'vršek korenine',apeksa:'vrška korenine',apeksom:'vrškom korenine',apeksov:'vrškov korenin',apeksoma:'vrškoma korenin',apeksi:'vrški korenin'}]
 ]
 let forms=new Map()
 function rebuild(selected){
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
 // The nominative dual and genitive singular of »apeks« share the same spelling.
 const apexSubject=two=>forms.has('apeks')?(two?'vrška korenin':'vrški korenin'):(two?'apeksa':'apeksi')
 return Object.freeze({apply,rebuild,options,apexSubject})
})()

const developmentalLimits={
 presence:'statusa mlečnega zoba',resorption:'resorpcije korenin',extent:'obsega resorpcije',
 bud:'zametka',crown:'razvoja krone',root:'razvoja korenine',apex:'apeksa',
 eruption:'izraščanja',direction:'smeri izraščanja',position:'položaja zoba'
}
function devText(r){
 if(!r.dev)return ''
 const v=r.dev,out=[],unclear=[]
 for(const [k,name] of isMilk(r.t)?milkFields:adultFields){
  const value=v[k]
  if(!value)continue
  if(k==='findings'){out.push(...value);continue}
  if(value==='Ni ocenljivo'){unclear.push(developmentalLimits[k]);continue}
  if(k==='bud'){out.push('Zametek '+(value==='Viden'?'je viden':'ni viden'));continue}
  if(k==='root'){
   const description={'⅓':'razvita je približno tretjina korenine','½':'razvita je približno polovica korenine','⅔':'razviti sta približno dve tretjini korenine','Začetek razvoja':'začetni razvoj korenine','Dokončan':'razvoj korenine je zaključen'}
   out.push(description[value]);continue
  }
  if(k==='presence'||k==='pulp'||k==='eruption'||k==='position'){out.push(value==='Perzistentni mlečni zob'?'perzistenten':value);continue}
  if(k==='resorption'){out.push(value==='Brez vidne resorpcije'?'brez vidne resorpcije korenin':value+' resorpcija korenin');continue}
  if(k==='extent'){out.push('ocenjeni obseg resorpcije '+value);continue}
  if(k==='crown'){out.push(value+' krona');continue}
  if(k==='apex'){out.push(value+' apeks');continue}
  out.push(name+' – '+value.toLowerCase())
 }
 if(unclear.length)out.push(reportLanguage.join(unclear)+' ni mogoče oceniti')
 return out.filter(Boolean).map(x=>x[0].toLowerCase()+x.slice(1)).join(', ')
}

const reportLanguage=(()=>{
 const low=s=>s?s[0].toLowerCase()+s.slice(1):''
 const end=s=>s?.trim()?s.trim()+(/[.!?…]$/.test(s.trim())?'':'.'):''
 const join=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' in '+a.at(-1)
 const phrase=list=>list.filter(Boolean).map(end).join(' ')
 const unknown='Ni ocenljivo'
 const roots=a=>a?.length?join(a.map(x=>low(x).replace(/a$/,'i')))+' korenini':''
 // A recovered, conflicting selection is a list of labels, not a root count.
 function rootLabels(names=[]){
  if(!rootConflict(names))return {names}
  return {names:[],warning:'Neskladne oznake korenine – '+join(names.map(low))}
 }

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
 function fillingDescription({l,h,canals},contrast=false,tooth=''){
  const site=channelSite(canals)+(tooth?' endodontsko zdravljenega zoba '+tooth:''),num=Math.min(2,canals.length-1)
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
 function endo(v,tooth=''){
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
   const sentence=fillingDescription(group,false,tooth)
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
 function cariesText(v,subject,atMargin=false,place=site(v.sides),owner='zalivke'){
  const lead=atMargin?'Ob '+surfaces[v.sides[0]].replace(/i$/,'em')+' robu '+owner+' je prisoten ':
   place?'Na '+place.slice(3)+(subject?' zoba '+subject:'')+' je ':
   subject?'Pri zobu '+subject+' je ':'Prisoten je '
  return cariesStatement(v,lead)
 }
 function cariesStatement(v,lead){
  const kind=v.type&&v.type!==unknown?low(v.type)+' ':''
  const depth={'Sklenina':' je viden v sklenini','Čez skleninsko-cementno mejo':' sega čez skleninsko-cementno mejo','Dentin':' sega v dentin','V bližini pulpe':' sega v bližino pulpe'}
  return phrase([lead+'sum na '+kind+'karies'+(depth[v.depth]?', ki'+depth[v.depth]:''),
   v.type===unknown&&'Vrste kariesa ni mogoče oceniti',v.depth===unknown&&'Globine spremembe ni mogoče oceniti'])
 }
 function localizedDefect(side,kind){
  const stem=surfaces[side].slice(0,-1)
  if(kind==='Previs')return stem+'im previsom'
  return stem+'o '+(kind==='Robna špranja'||kind==='Vidna špranja'?'robno špranjo':'frakturo zalivke')
 }
 function withDefects(defects){
  return (/^[sšpktfčhc]/.test(defects[0])?' s ':' z ')+join(defects)
 }
 function restorationText(facts,treated){
  const {tooth,filling,margins,linked}=facts
  const code=filling.sides?.length?' '+filling.sides.join(''):''
  // Compact wording only for individually localized defects on recorded surfaces.
  if((linked||margins.length>1||(!facts.caries&&margins.length===1))&&margins.every(e=>marginWords[e.margin]&&e.place?.length===1
    &&surfaces[e.place[0]]&&filling.sides?.includes(e.place[0]))){
   const defects=margins.map(e=>localizedDefect(e.place[0],e.margin))
   if(!treated&&!linked&&margins.length===1){
    if(margins[0].margin==='Fraktura zalivke')return 'Na zobu '+tooth+' je na '+surfaces[margins[0].place[0]]+' ploskvi vidna fraktura zalivke'+code
    return 'Na zobu '+tooth+' je vidna zalivka'+code+withDefects(defects)
   }
   return 'Zob '+tooth+' je '+(treated?'endodontsko zdravljen in ':'')+'oskrbljen z zalivko'+code+withDefects(defects)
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
  // The lesion belongs to the marked root, not necessarily to the described canal.
  // Keep the entire finding on one movable line in the proposal.
  if(brief&&r.tags.length===2&&has(8)&&has(9)){
   const lesion=toothText({...r,tags:[choices[9]],treatedContext:true,n:''},'',true)
   return phrase([lesion,reportLexicon.apply(endo(d[8]||{})),reportLexicon.apply(relation),r.n])
  }
  const facts=restorationFacts(r)
  // Only a named, individually described canal can carry the tooth number.
  const canal=d[8],c=canal?.channels?.length===1?canal.channels[0]:''
  const inline=has(8)&&r.tags.length===1&&c&&!['En kanal','Drugi'].includes(c)&&
   !canal.extra?.length&&!canal.lenSkupaj&&!canal.homSkupaj&&(canal['len'+c]||canal['hom'+c])
  if(facts.linked&&r.tags.length===2){
   const edge=facts.margins[0],side=edge.place[0]
   const code=facts.filling.sides.join('')
   const margin=surfaces[side].replace(/i$/,'em')+' robu zalivke '+code
   if(brief&&edge.margin!=='Fraktura zalivke'){
    const defect='Zob '+t+' – '+low(edge.margin)+' ob '+margin
    const decay=cariesStatement(facts.caries,'Na istem mestu ')
    return phrase([reportLexicon.apply(phrase([defect,decay,relation])),r.n])
   }
   const location='Ob '+margin+' na zobu '+t
   const defect=edge.margin==='Fraktura zalivke'?'Na zobu '+t+' je na '+surfaces[side]+' ploskvi vidna fraktura zalivke '+code:
    location+(edge.margin==='Previs'?' je viden ':' je vidna ')+low(edge.margin)
   const decay=cariesStatement(facts.caries,'Na istem mestu je ')
   return phrase([reportLexicon.apply(phrase([defect,decay,relation])),r.n])
  }
  if(facts.filling){
   text.push(restorationText(facts,has(8)))
  }else if(has(8)&&!inline){
   let lead='Zob '+t+' je endodontsko zdravljen'
   if(has(5)&&!d[5]?.fit&&!d[5]?.place?.length&&!d[5]?.role){
    take(5);lead+=' in oskrbljen s prevleko'
   }
   text.push(lead)
  }
  if(has(8)){
   const v=take(8)
   const canals=endo(v,inline?t:'')
   // Keep the root explicit. A canal and a root need not correspond one to one.
   const single=canals.match(/^V ([^.]+? kanalu) (se |sega |)((?:ne)?homogena polnitev|polnitev) (konča |ni vidna|do apeksa|prek apeksa)(.*)$/)
   if(single&&has(9)&&text.length===1&&text[0]==='Zob '+t+' je endodontsko zdravljen'){
    const [,site,verb,subject,action,rest]=single
    text[0]='Pri endodontsko zdravljenem zobu '+t+' '+verb+subject+' v '+site+' '+action+rest
   }else text.push(canals)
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
  if(has(9)){
   const v=take(9)
   const {names,warning}=rootLabels(v.roots),rootSite=roots(names)
   const place=rootSite?'Ob '+rootSite+(text.length?'':' zoba '+t):text.length?'':'Pri zobu '+t
   const attrs=[v.border,v.look].filter(x=>x&&x!==unknown).map(low)
   const size=v.diam&&v.diam!==unknown&&!v.diam.startsWith('> ')?' z ocenjenim največjim premerom '+v.diam:''
   const lesion=[...attrs,'periapikalna sprememba'].join(' ')
   if(brief&&r.tags.length===1){
    const location=rootSite?'ob '+rootSite+' zoba ':'pri zobu '
    const tooth=r.treatedContext?'endodontsko zdravljenem zobu ':null
    const site=tooth?(rootSite?'ob '+rootSite+' endodontsko zdravljenega zoba ':'pri '+tooth):location
    text.push(lesion[0].toUpperCase()+lesion.slice(1)+' '+site+t+size)
   }else text.push((place?place+' je vidna ':'Vidna je ')+lesion+size)
   if(v.diam?.startsWith('> '))text.push('Ocenjeni največji premer presega '+v.diam.slice(2))
   const unknowns=[['diam','premera'],['border','omejenosti'],['look','videza']].filter(([k])=>v[k]===unknown).map(([,s])=>s)
   if(unknowns.length)text.push('Ocena '+join(unknowns)+' spremembe ni mogoča')
   if(warning)text.push(warning)
  }
  if(has(16)){
   const sites=take(16).location||[]
   text.push('Ob zobu '+t+' so '+(sites.length?join(sites.map(low))+' ':'')+'vidne mineralizirane obloge')
  }
  if(has(12)){
   const v=take(12),angle=v.angle&&v.angle!==unknown&&v.angle!=='Druga'?low(v.angle).slice(0,-1)+'o ':''
   let lead='Zob '+t+' je '+angle+'retiniran'
   if(v.depth&&v.depth!==unknown){
    if(v.reference)lead+=', krona pa leži '+low(v.depth)+' glede na zob '+v.reference
    else if(v.near!=='Sosednji zob manjka')lead+=', krona pa leži '+low(v.depth)+' glede na sosednji zob'
   }
   if(relation&&r.tags.length===1&&!v.near&&!v.depth&&v.angle!==unknown&&v.angle!=='Druga'
      &&relation.includes(' korenina se projekcijsko prekriva')){
    lead+=', '+low(relation).replace(' se projekcijsko',' pa se projekcijsko')
    relation=''
   }
   text.push(lead,v.angle===unknown&&'Angulacije ni mogoče oceniti',v.angle==='Druga'&&'Označena je drugačna angulacija',v.depth===unknown&&'Višine krone ni mogoče oceniti',({'Brez vidnega prekrivanja':'Prekrivanje s sosednjim zobom ni vidno','Projekcijsko prekrivanje':'Zob se projekcijsko prekriva s sosednjim zobom','Sum na resorpcijo':'Obstaja sum na resorpcijo sosednjega zoba','Sosednji zob manjka':'Sosednji zob manjka',[unknown]:'Odnosa do sosednjega zoba ni mogoče oceniti'})[v.near])
  }
  for(const id of [1,0,2,7,5,6,11,13,14,15]){
   if(!has(id)||handled.has(id))continue
   const detail=d[id]||{}
   if(id===7&&has(5)&&(!detail.prost||['Prevleka','Nosilec mostička'].includes(detail.prost))){
    const crown=take(5)
    const name=crown.role&&crown.role!=='Nosilec mostička'?low(crown.role):'prevleka'
    const lead='Vidna je '+name+' na implantatu v regiji '+t
    text.push(crownText(crown,lead,detail.prost),implantFindings(detail))
    continue
   }
   if(id===13){
    text.push(remnant(t,detail))
    continue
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
 function crownText(v,implantLead,prost){
  const bridge=v.role==='Nosilec mostička'||prost==='Nosilec mostička'
  const lead=implantLead?(implantLead+(bridge?', ki je nosilec mostička':'')):
   bridge?'Zob s prevleko je nosilec mostička':'Vidna je '+low(v.role||'prevleka')
  if(!bridge&&v.place?.length===1&&surfaces[v.place[0]]&&['Previs','Vidna špranja'].includes(v.fit)){
   return lead+withDefects([localizedDefect(v.place[0],v.fit)])
  }
  const loc=v.place?.length?' '+site(v.place):''
  const fit={'Brez vidne špranje':'Robna špranja ni vidna','Vidna špranja':'Vidna je robna špranja','Previs':'Viden je previs prevleke','Kratek rob':'Rob prevleke je kratek',[unknown]:'Robnega prileganja ni mogoče oceniti'}
  return phrase([lead,v.fit?fit[v.fit]+loc:loc?'Označeno mesto spremembe je'+loc:''])
 }
 function implantFindings(v){
  const luc=v.luc===unknown?'Periimplantatne radiolucence ni mogoče oceniti':
   v.luc&&'Periimplantatna radiolucenca '+(v.luc==='Vidna'?'je vidna':'ni vidna')
  return phrase([implantLoss(v),luc])
 }
 function remnant(t,v){
  const {names,warning}=rootLabels(v.roots)
  const count=Math.max(1,Math.min(3,names.length))
  const lead='V regiji '+t+['',' je vidna zaostala korenina',' sta vidni zaostali korenini',' so vidne zaostale korenine'][count]
  const location=v.level&&v.level!==unknown?' '+low(v.level):''
  const label=names.length?' ('+join(names.map(low))+')':''
  return phrase([lead+location+label,warning,v.level===unknown&&(count===1?'Lege korenine':'Lege korenin')+' ni mogoče oceniti'])
 }
 function affectedRoots(roots){
  if(!roots?.length)return ''
  const names=roots.map(low)
  if(names.length<=2)return (names.length===1?'Prizadeta je ':'Prizadeti sta ')+join(names)+' korenina'
  return 'Prizadete so '+join(names.map(name=>name+' korenina'))
 }
 function finding(id,v){
  const unassessed=(name)=>name+' ni mogoče oceniti'
  switch(id){
   case 0:return 'Zob je brez posebnosti'
   case 1:return 'Zob manjka'
   case 2:return 'Zoba ni mogoče oceniti'
   case 5:return crownText(v)
   case 6:{
    const lead='Viden je '+low(v.type||'člen')+' mostička'
    if(v.fit==='Stik')return lead+', ki se stika z grebenom'
    return phrase([lead,({'Razmik':'Med členom in grebenom je razmik',[unknown]:unassessed('Odnosa člena do grebena')})[v.fit]])
   }
   case 7:return phrase(['Viden je implantat'+(v.prost==='Prevleka'?' s prevleko':v.prost==='Brez nadgradnje'?' brez nadgradnje':''),v.prost&&!['Prevleka','Brez nadgradnje'].includes(v.prost)&&(v.prost===unknown?unassessed('Nadgradnje'):'Nadgradnja je '+low(v.prost)),implantFindings(v)])
   case 11:return phrase([({'Vidna':'V furkaciji je vidna radiolucenca','Sumljiva':'V furkaciji je sum na radiolucenco',[unknown]:unassessed('Radiolucence v furkaciji')})[v.look]||'Označeno je področje furkacije',v.location?.length?'Mesto v furkaciji je '+join(v.location.map(low)):''])
   case 14:case 15:{
    const adj=id===14?v.type:v.direction
    const {names,warning}=rootLabels(v.roots)
    const many=names.length>1
    const location=({'Krona':'na kroni','Korenina':many?'na koreninah':'na korenini','Vrat':'na zobnem vratu',
     'Srednja tretjina':'v srednji tretjini '+(many?'korenin':'korenine')})[v.level]||low(v.level)
    return phrase(['Vidna je '+(adj&&adj!==unknown?low(adj)+' ':'')+(id===14?'resorpcija':'fraktura')+(location&&v.level!==unknown?' '+location:''),
     warning||affectedRoots(names),adj===unknown&&unassessed(id===14?'Vrste resorpcije':'Smeri frakture'),v.level===unknown&&unassessed('Mesta spremembe')])
   }
   default:return choices[id]
  }
 }
 return Object.freeze({low,end,join,phrase,unknown,surfaces,site,cariesText,restorationFacts,toothText})
})()
