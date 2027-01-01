function extraNarrative(r){
 const i=extras.indexOf(r.key),tags=r.tags,out=[]
 const label=['Nosni pretin','Nosna votlina','Prikazani del vratne hrbtenice','Mehka tkiva vratu',...carotids,...jointNames,'Oba TMS'][i]
 const normal=['Nosni pretin je v prikazanem delu brez vidnih posebnosti','Nosna votlina je v prikazanem delu brez vidnih posebnosti','Prikazani del vratne hrbtenice je brez vidnih posebnosti','Prikazana mehka tkiva vratu so brez vidnih posebnosti']
 const side=[4,6].includes(i)?'desno':'levo'
 if(tags.includes('Ni ocenljivo'))out.push(label+' – ocena ni mogoča')
 else if(i===4||i===5){
  const prefix='V projekciji karotidne bifurkacije '+side
  if(tags.length)out.push(prefix+({'Vidna kalcinacija':' je vidna kalcinacija','Sum na kalcinacijo':' je prisoten sum na kalcinacijo','Brez vidnih kalcinacij':' ni vidnih kalcinacij'})[tags[0]])
 }else if(tags.includes('Brez posebnosti')){
  out.push(normal[i]||(i===8?'Levi in desni TMS sta brez posebnosti':'Kostne strukture '+(i===6?'desnega':'levega')+' čeljustnega sklepa so brez vidnih posebnosti'))
 }else if(i===0&&tags.length){
  out.push('Nosni pretin '+['je odklonjen v desno','je odklonjen v levo','ima odklon v obliki črke S'][extraTags[0].indexOf(tags[0])])
 }else if(i===8&&tags.length){
  out.push('Vidna je asimetrija mandibularnih kondilov')
  if(r.otherwiseNormal)out.push('Na kostnih strukturah obeh čeljustnih sklepov ni videti drugih posebnosti')
 }else if(tags.length){
  const place=i===1?'V nosni votlini':i===2?'Na prikazanem delu vratne hrbtenice':i===3?'V mehkih tkivih vratu':'Na '+(i===6?'desnem':'levem')+' mandibularnem kondilu'
  const findings=tags.map(t=>jointTags.includes(t)?jointText[jointTags.indexOf(t)]:t.toLowerCase())
  const list=findings.length===1?findings[0]:findings.slice(0,-1).join(', ')+' in '+findings.at(-1)
  const verb=tags[0]==='Osteofit'?'je viden ':tags[0]==='Osteofiti'?'so vidni ':tags[0].startsWith('Kalcinacije')?'so vidne ':'je vidna '
  out.push(place+' '+(tags.length>1?'so opisane spremembe – ':verb)+list)
 }
 if(r.n.trim())out.push((tags.length?'':label+' – ')+r.n.trim())
 return out.map(s=>/[.!?…]$/.test(s)?s:s+'.').join(' ')
}
// Keep measurements, effects on teeth and anatomical relations on the same line
// as their lesion. Omitted controls never imply a negative finding.
function lesionText(v,index,i,brief=false){
 const {low,unknown,join,phrase}=reportLanguage
 const location=v.site?.trim()
 const upper=i<5
 const side=['desno','spredaj','levo'][(i-2)%3]
 const fdi=/^(?:[1-4][1-8]|[5-8][1-5])$/.test(location)
 const site=location&&!fdi?' ('+location+')':''
 const place=brief?(upper?'Zgornja':'Spodnja')+' čeljust '+side+site+(fdi?', regija '+location:'')+' – ':
  (upper?'V zgornji':'V spodnji')+' čeljusti '+side+site+' je'+(fdi?' v regiji '+location:'')+' vidna '
 const size=x=>x.replace('.',',')
 const w=v.width,h=v.height
 let measure=''
 if(!validMeasure(w)||!validMeasure(h))measure=' [preveri mere]'
 else if(w&&h){
  const dimensions=size(w)+' × '+size(h)+' mm'
  measure=brief?' (ocena '+dimensions+')':' ocenjene velikosti '+dimensions
 }
 else if(w||h)measure=' ocenjene '+(w?'širine ':'višine ')+size(w||h)+' mm'
 const known=key=>v[key]&&v[key]!==unknown
 const shape=known('shape')?low(v.shape)+' ':''
 let lead=place+shape+low(v.density)+measure
 const details=[]
 const traits=['chambers','border'].filter(known).map(key=>low(v[key]))
 const rim=known('rim')?low(v.rim):''
 if(brief){
  if(traits.length)lead+=', '+join(traits)
  if(rim)lead+=(traits.length?', ':' ')+(rim.startsWith('k')?'s ':'z ')+rim+'im robom'
 }else if(traits.length||rim){
  details.push('Sprememba '+[traits.length&&'je '+join(traits),rim&&'ima '+rim+' rob'].filter(Boolean).join(' ter '))
 }
 const teeth={
  'Brez vidnega stika':'Stika s sosednjimi zobmi ni videti',
  'V projekciji apeksov':'Leži v projekciji apeksov sosednjih zob',
  'Med koreninami':'Leži med koreninami sosednjih zob',
  'Ob kroni zoba':'Leži ob kroni zoba',
  'Projekcijsko prekrivanje':'Projekcijsko se prekriva s sosednjimi zobmi'
 }
 if(known('teeth'))details.push(teeth[v.teeth]||'Odnos do sosednjih zob – '+low(v.teeth))
 const object=upper?'dnom maksilarnega sinusa':'mandibularnim kanalom'
 const genitive=upper?'dna maksilarnega sinusa':'mandibularnega kanala'
 const relations={
  'Brez projekcijskega prekrivanja':'Projekcijskega prekrivanja z '+object+' ni videti',
  'Projekcijsko prekrivanje':'Projekcijsko se prekriva z '+object,
  'V neposredni bližini':'Leži v neposredni bližini '+genitive,
  'Odmik':'Opisan je odmik glede na '+(upper?'dno maksilarnega sinusa':'mandibularni kanal'),
  'Prekinitev konture':'Vidna je prekinitev konture '+genitive
 }
 if(known('relation'))details.push(relations[v.relation]||'Odnos do '+genitive+' – '+low(v.relation))
 const effects=[['shift','dislokacija zob','dislokacije zob'],['rootShift','dislokacija korenin','dislokacije korenin'],['resorption','resorpcija korenin','resorpcije korenin']]
 const visible=effects.filter(([k])=>v[k]==='Vidna').map(([,label])=>label)
 const absent=effects.filter(([k])=>v[k]==='Ni vidna').map(([,,label])=>label)
 if(visible.length)details.push(['','Vidna je ','Vidni sta ','Vidne so '][visible.length]+join(visible))
 if(absent.length)details.push((absent.length===1?absent[0]:absent.slice(0,-1).join(', ')+' ali '+absent.at(-1))+' ni videti')
 const unclear={shape:'oblike spremembe',chambers:'zgradbe spremembe',border:'omejenosti spremembe',
  rim:'roba spremembe',teeth:'odnosa do sosednjih zob',relation:'odnosa do '+genitive,
  shift:'dislokacije zob',rootShift:'dislokacije korenin',resorption:'resorpcije korenin'}
 const missing=Object.keys(unclear).filter(k=>v[k]===unknown).map(k=>unclear[k])
 if(missing.length)details.push(join(missing)+' ni mogoče oceniti')
 const sentences=details.map(s=>s[0].toUpperCase()+s.slice(1))
 // Only apply vocabulary preferences to generated sentences, never the site or note.
 return (index===null?'':(index+1)+'. ')+phrase([lead,reportLexicon.apply(phrase(sentences)),v.note])
}
function boneLines(r,brief=false){
 return (r.lesions||[]).map((v,n)=>lesionText(v,r.lesions.length>1?n:null,fields.indexOf(r.key),brief))
}

const reportRegions=(()=>{
 const {low,unknown,join,phrase}=reportLanguage
 // Assign each stored relation to exactly one destination in the report.
 // Never infer an affected root from a canal, a lesion or a free-text note.
 function relationSentence(group,attached=false){
  const {q,value,roots,reference}=group[0]
  // After a comparison, the nearest FDI number belongs to the reference tooth.
  const inline=attached&&!reference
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
    const subject=many?cap(reportLexicon.apexSubject(ids.length===2)):'Apeks'
    return subject+teeth+[' je',' sta',' so'][count]+' v projekciji dna '+sinus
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
    const entry={q,t,value,roots,reference:r?.details?.[12]?.reference}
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
 function region(r,relations='',{limited=false,brief=false}={}){
  if(extras.includes(r.key))return extraNarrative(r)
  const i=fields.indexOf(r.key),out=[]
  const name=i<0?r.key:i<2?r.key:(i<5?'Zgornja':'Spodnja')+' čeljust '+['desno','spredaj','levo'][(i-2)%3]
  if(r.tags.length){
   const first=r.tags[0],plural=['Čeljustnici','Maksilarna sinusa','Čeljustna sklepa'].includes(name)
   if(r.key===regions[2]&&first.includes('izguba kosti'))out.push('Prisotna je '+low(first.replace('izguba kosti','izguba alveolarne kosti')))
   else if(r.key===regions[2]&&first.startsWith('Razširjenosti'))out.push('Razširjenosti izgube alveolarne kosti ni mogoče oceniti')
   else if(r.key===regions[0]&&first==='Brez posebnosti')out.push(limited?'V ocenljivem delu ni videti drugih radioloških posebnosti':'Drugih radioloških posebnosti ni videti')
   else if(r.key===regions[0]&&first===unknown)out.push('Drugih radioloških ugotovitev ni mogoče oceniti')
   else if(first==='Brez posebnosti')out.push(name==='Zaključek'?'Brez posebnosti':name+(plural?' sta':' je')+' brez posebnosti')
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
  return [phrase(out),...boneLines(r,brief)].filter(Boolean).join('\n')
 }
 return Object.freeze({planRelations,region})
})()
