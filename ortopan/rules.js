// Validation depends only on catalog.js and the supplied examination.
// Tooth identity never changes when the display mode changes.
const primary='55 54 53 52 51 61 62 63 64 65 85 84 83 82 81 71 72 73 74 75'.split(' ')
const isMilk=t=>primary.includes(t)

const sideIndex=[-1,0,1,7,5]
function relatedArea(t){
 if(t&&!isMilk(t)&&+t[1]>=4)return fields[sideIndex[t[0]]]
}
function indexedRelation(byKey,t){
 const area=relatedArea(t)
 return area?byKey.get(area)?.landmarks?.[t[1]]:undefined
}
function relatedRow(data,t){
 const area=relatedArea(t)
 if(area)return data.find(r=>r.key===area)
}
function toothRelation(data,t){
 return relatedRow(data,t)?.landmarks?.[t[1]]
}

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

function validMeasure(v){
 return !v||(/^\d+(?:[.,]\d+)?$/.test(v)&&Number(v.replace(',','.'))>0)
}

// Shared status checks for the chart, detailed editor and export.
function allowedOnTooth(t,id){
 return !isMilk(t)||findingCatalog.allowsPrimary(id)
}
function excludesRoot(id){
 return id===1||id===6||id===7
}
function blocksRootRelation(row){
 return row?.dev?.bud==='Ni viden'||!!row?.tags.some(tag=>excludesRoot(choices.indexOf(tag)))
}
function incompatible(a,b){
 if(a===b)return false
 if([a,b].some(i=>i===0||i===2))return true
 if([a,b].includes(1))return ![a,b].includes(6)
 if([a,b].includes(6))return true
 if([a,b].includes(7))return ![a,b].includes(5)
 return false
}
function conflict(t,ids,relation){
 for(const i of ids){
  if(relation&&excludesRoot(i))return 'Obstaja zapis o koreninah. Najprej preveri razmerje do '+(+t<30?'sinusa.':'kanala.')
  for(const j of ids)if(incompatible(i,j))return 'Oznaki »'+choices[i]+'« in »'+choices[j]+'« se izključujeta. Najprej odstrani napačno oznako.'
 }
 return ''
}

// The same checks cover inline edits, dialogs and recovered sessions.
function detailProblems(id,v){
 const errors=[]
 if(id===4){
  const used=new Set()
  for(const edge of [v,...v.edges||[]]){
   if(edge.place?.length&&!['Previs','Robna špranja','Fraktura zalivke'].includes(edge.margin))
    errors.push('Izberi spremembo roba ali počisti njene ploskve.')
   const outside=v.sides?.length&&edge.place?.filter(s=>!v.sides.includes(s))
   if(outside?.length)errors.push((edge.margin||'Sprememba roba')+' · '+outside.join('')+' ni med ploskvami zalivke '+v.sides.join('')+'. Preveri obe oznaki.')
   if(edge.margin&&used.has(edge.margin))errors.push('Za isto spremembo označi ploskve skupaj.')
   used.add(edge.margin)
  }
 }
 if(id===8){
  for(const c of v.channels||[]){
   const length=v['len'+c],hom=v['hom'+c]
   const conflict=!compatibleLengths(v.lenSkupaj,length)||
    (v.homSkupaj&&hom&&v.homSkupaj!==hom)||
    (v.lenSkupaj==='Brez vidne polnitve'&&hom)||(v.homSkupaj&&length==='Brez vidne polnitve')
   if(conflict)errors.push('Skupna ocena se razlikuje od ocene za '+canalName(c)+'. Popravi ali počisti skupno oceno.')
  }
 }
 return errors
}

function hasDevelopment(dev){
 return !!dev&&Object.values(dev).some(value=>value?.length)
}

// The same rules guard edits and validate previously saved examinations.
function developmentErrors(t,tags,v={},relation){
 const errors=[]
 const absent=['Izpadel','Prezgodnja izguba'].includes(v.presence)
 const err=s=>errors.push(s)
 if(tags.includes('Manjka')&&isMilk(t)&&(v.pulp||v.findings||v.resorption))err('Preveri podrobnosti pri manjkajočem mlečnem zobu.')
 if(v.bud==='Ni viden'&&relation)err('Zametek ni viden, vnesen pa je odnos korenin.')
 if(v.bud==='Viden'&&v.eruption==='Izrasel')err('Preveri hkratno izbiro zametka in izraslega zoba.')
 if(absent&&(tags.some(x=>x!=='Manjka')||v.resorption||v.pulp||v.findings))err('Preveri ugotovitve pri odsotnem mlečnem zobu.')
 if(tags.includes('Manjka')&&['Prisoten','Perzistentni mlečni zob'].includes(v.presence))err('Zob je označen kot prisoten in manjkajoč.')
 if(v.bud==='Ni viden'&&(v.crown||v.root||v.apex||v.eruption||v.direction||v.position||tags.some(x=>!['Ni ocenljivo','Manjka'].includes(x))))err('Zametek ni viden. Preveri razvojne in zobne vnose.')
 if(tags.includes('Manjka')&&(v.bud==='Viden'||v.eruption))err('Preveri hkratno oznako »Manjka« in razvoj zoba.')
 if(v.bud==='Viden'&&v.findings?.includes('Sum na agenezijo'))err('Vidni zametek in sum na agenezijo sta v neskladju.')
 if(v.eruption==='Izrasel'&&(v.position==='Retiniran'||tags.includes('Retiniran')))err('Preveri izraščanje in retencijo.')
 return errors
}
function newDevelopmentError(t,tags,dev,previous,relation){
 if(!dev)return ''
 const next=developmentErrors(t,tags,dev,relation)
 if(!next.length)return ''
 const old=previous?.dev?developmentErrors(t,previous.tags,previous.dev,relation):[]
 return next.find(message=>!old.includes(message))||''
}
function devWarnings(r,errors,warn,relation){
 const v=r.dev||{},t=r.t
 for(const message of developmentErrors(t,r.tags,v,relation))errors.push('Zob '+t+' · '+message)
 if(v.root&&['⅓','⅔','½','Začetek razvoja'].includes(v.root)&&v.apex==='Zaprt')warn.push('Zob '+t+' · preveri stopnjo razvoja korenine in zaprt apeks.')
 if(v.presence==='Perzistentni mlečni zob'&&r.tags.includes('Brez posebnosti'))warn.push('Zob '+t+' · preveri splošno oceno perzistentnega zoba.')
}

function toothEditIssue(data,t,tags,previous){
 const relation=toothRelation(data,t)
 return conflict(t,tags.map(tag=>choices.indexOf(tag)),relation)||
  newDevelopmentError(t,tags,previous?.dev,previous,relation)
}

function warningsFor(data){
 const warn=[],errors=[]
 for(const r of data)for(const [n,v] of (r.lesions||[]).entries()){
  if(!validMeasure(v.width)||!validMeasure(v.height))errors.push(r.key+' · sprememba '+(n+1)+' – vnesi pozitivno mero v mm ali pusti prazno.')
 }
 for(const r of data.filter(r=>r.t)){
  const ids=r.tags.map(x=>choices.indexOf(x)),t=r.t
  for(const id of ids)if(!allowedOnTooth(t,id)&&id>=0)
   warn.push('Zob '+t+' · preveri oznako »'+choices[id]+'«. Za mlečni zob ni na voljo.')
  if(r.dev&&!hasDevelopment(r.dev))errors.push('Zob '+t+' · razvojna ocena je prazna.')
  const rel=toothRelation(data,t)
  devWarnings(r,errors,warn,rel)
  const err=conflict(t,ids,rel)
  if(err)errors.push('Zob '+t+' · '+err)
  if(ids.includes(7)&&ids.includes(5)&&r.details?.[7]?.prost==='Brez nadgradnje')warn.push('Regija '+t+' · preveri prevleko ob implantatu brez nadgradnje.')
  const bone=r.details?.[10]
  if(bone?.shape==='Horizontalna'&&bone.defect&&bone.defect!=='Ni ocenljivo')warn.push('Zob '+t+' · preveri horizontalni vzorec ob vpisanem vertikalnem defektu.')
  if(bone?.defect&&bone.defect!=='Ni ocenljivo'&&[['mes','Mezialno'],['dist','Distalno']].some(([k,s])=>bone[k]==='0 %'&&[s,'Obojestransko'].includes(bone.defect)))warn.push('Zob '+t+' · preveri vertikalni defekt na strani z oceno 0 %.')
  if(bone?.mes==='0 %'&&bone.dist==='0 %')warn.push('Zob '+t+' · označena je izguba kosti, obe oceni pa sta 0 %. Preveri vnos.')
  for(const id of [4,8])if(r.details?.[id]){
   for(const issue of detailProblems(id,r.details[id]))errors.push('Zob '+t+' · '+issue)
  }
  if(r.details?.[3]?.type==='Sekundarni'&&!ids.includes(4)&&!ids.includes(5))
   warn.push('Zob '+t+' · sum na sekundarni karies brez oznake zalivke ali prevleke. Preveri vnos.')
  const v=r.details?.[8]||{}
  if(ids.includes(8)&&(v.channels?.length?v.channels.some(c=>!v['len'+c]):!v.lenSkupaj))warn.push('Zob '+t+' · manjka ocena dolžine polnitve.')
  if(ids.includes(9)&&!r.details?.[9]?.diam)warn.push('Zob '+t+' · manjka ocena premera periapikalne spremembe.')
 }
 for(const [k,parts] of [[regions[4],jointNames],[regions[3],fields.slice(0,2)],[regions[5],fields.slice(2)]]){
  const general=data.find(r=>r.key===k)?.tags[0]
  if(general&&exclusive.has(general)&&data.some(r=>parts.includes(r.key)&&(r.lesions?.length||r.tags.some(x=>x!==general))))warn.push(k+' · primerjaj splošno oceno in posamezna področja.')
 }
 if(data.some(r=>r.key===regions[2]&&r.tags.includes(choices[0]))&&data.some(r=>r.tags.includes(choices[10])||r.tags.includes(choices[11])))warn.push('Preveri splošno oceno alveolarne kosti in označeno izgubo kosti.')
 if(data.some(r=>r.key===regions[6]&&/brez posebnosti|brez sprememb/i.test(r.n))&&data.some(r=>r.lesions?.length||r.key===regions[2]&&r.tags[0]?.includes('izguba kosti')||r.tags.some(x=>[3,9,10,14,15].includes(choices.indexOf(x)))))warn.push('Primerjaj zaključek z označenimi spremembami.')
 return {warn,errors}
}
