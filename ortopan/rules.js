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

// Only a standalone FDI code identifies a single location. Keep ranges and prose intact.
function lesionSiteIssue(i,site){
 const t=site?.trim()
 if(i<2||(!teeth.includes(t)&&!isMilk(t)))return
 const upper=upperArch(t),right='1458'.includes(t[0]),part=(i-2)%3
 const label='Regija FDI '+t
 if(upper!==(i<5)||(part!==1&&right!==(part===0))){
  const where=(upper?'zgornji':'spodnji')+' čeljusti '+(right?'desno':'levo')
  return {error:true,message:label+' je v '+where+'. Popravi področje ali številko FDI.'}
 }
 if(part===1&&+t[1]>3)return {error:false,message:label+' je označena spredaj. Preveri lego in obseg spremembe.'}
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

const crossingDepth='Čez skleninsko-cementno mejo'
function channelConflict(channels=[]){
 return channels.includes('En kanal')&&channels.some(c=>c!=='En kanal'&&c!=='Drugi')?
  'Odstrani oznako »En kanal« ali posamezne poimenovane kanale.':''
}
function rootConflict(roots=[]){
 return roots.length>1&&roots.includes('Enojna')?
  'Izberi »Enojna« ali posamezne korenine. Najprej odstrani neustrezno oznako.':''
}
const lostPrimary=presence=>presence==='Izpadel'||presence==='Prezgodnja izguba'
function referenceError(t,reference,target){
 if(!reference)return ''
 if(reference===t||upperArch(reference)!==upperArch(t)||target?.tags.includes(choices[1])||lostPrimary(target?.dev?.presence)){
  return 'Zob '+t+' · referenčni zob '+reference+' manjka ali ni na ustreznem mestu. Preveri oceno višine krone.'
 }
 return ''
}
function referenceInUse(data,t){
 const retained=data.filter(r=>r.details?.[12]?.reference===t).map(r=>r.t)
 return retained.length?'To je referenčni zob za oceno višine krone ('+retained.join(', ')+'). Najprej spremeni ali odstrani referenco.':''
}

// The same checks cover inline edits, dialogs and recovered sessions.
function detailProblems(id,v){
 const errors=[]
 if(v.roots){
  const issue=rootConflict(v.roots)
  if(issue)errors.push(issue)
 }
 if(id===3){
  if(v.type==='Koreninski'&&v.depth==='Sklenina')
   errors.push('Pri koreninskem kariesu preveri vidni obseg. Izbrana je samo sklenina.')
  if(v.type!=='Koreninski'&&v.depth===crossingDepth)
   errors.push('Preveri vrsto kariesa in opis prehoda čez skleninsko-cementno mejo.')
 }
 if(id===12&&v.near==='Sosednji zob manjka'&&v.depth&&v.depth!=='Ni ocenljivo'&&!v.reference)
  errors.push('Sosednji zob manjka. Izberi referenčni zob za višino krone ali odstrani primerjavo.')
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
  const problem=channelConflict(v.channels)
  if(problem)errors.push(problem)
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

// The same rules guard edits, generated summaries and previously saved examinations.
function conflictsWithNormalDevelopment(v){
 return !!v&&(v.resorption==='Patološka'||v.bud==='Ni viden'||
  ['Ektopičen','Retiniran','Transpozicija'].includes(v.position)||
  lostPrimary(v.presence)||v.presence===choices[2]||
  !!v.findings?.some(x=>x!=='Kovinska pediatrična prevleka'))
}
function developmentErrors(t,tags,v={},relation){
 const errors=[]
 const absent=lostPrimary(v.presence)
 const err=s=>errors.push(s)
 if(tags.includes(choices[0])&&conflictsWithNormalDevelopment(v))
  err('Razvojna ugotovitev in ocena »Brez posebnosti« se ne ujemata. Preveri razvoj ali odstrani splošno oceno.')
 if(tags.includes('Manjka')&&isMilk(t)&&(v.pulp||v.findings||v.resorption))err('Preveri podrobnosti pri manjkajočem mlečnem zobu.')
 if(v.bud==='Ni viden'&&relation)err('Zametek ni viden, vnesen pa je odnos korenin.')
 if(v.bud==='Viden'&&v.eruption==='Izrasel')err('Preveri hkratno izbiro zametka in izraslega zoba.')
 if(absent&&(tags.some(x=>x!=='Manjka')||v.resorption||v.pulp||v.findings))err('Preveri ugotovitve pri odsotnem mlečnem zobu.')
 if(tags.includes('Manjka')&&['Prisoten','Perzistentni mlečni zob'].includes(v.presence))err('Zob je označen kot prisoten in manjkajoč.')
 if(v.bud==='Ni viden'&&(v.crown||v.root||v.apex||v.eruption||v.direction||v.position||tags.some(x=>!['Ni ocenljivo','Manjka'].includes(x))))err('Zametek ni viden. Preveri razvojne in zobne vnose.')
 if(!isMilk(t)){
  const observed=v.bud==='Viden'||[v.crown,v.root,v.apex,v.direction,v.position].some(x=>x&&x!==choices[2])
  if(tags.includes(choices[1])&&(observed||v.eruption))
   err('Oznaka »Manjka« se ne ujema z razvojnimi podatki. Preveri prisotnost zoba in podatke o razvoju.')
  if(v.findings?.includes('Sum na agenezijo')){
   // A replacement in the same FDI region does not establish presence of the natural tooth.
   const naturalTooth=tags.some(x=>![choices[1],choices[2],choices[6],choices[7]].includes(x)&&
    !(x===choices[5]&&tags.includes(choices[7])))
   if(observed||naturalTooth||['Izrasel','Delno izrasel'].includes(v.eruption))
    err('Sum na agenezijo se ne ujema z vnosom o prisotnem zobu. Preveri oznako zoba in razvojne podatke.')
  }
 }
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
function devWarnings(r,errors,flag,relation){
 if(!r.dev)return
 const v=r.dev,t=r.t
 for(const message of developmentErrors(t,r.tags,v,relation))errors.push('Zob '+t+' · '+message)
 if(v.root&&['⅓','⅔','½','Začetek razvoja'].includes(v.root)&&v.apex==='Zaprt')flag('Zob '+t+' · preveri stopnjo razvoja korenine in zaprt apeks.')
 if(v.presence==='Perzistentni mlečni zob'&&r.tags.includes('Brez posebnosti'))flag('Zob '+t+' · preveri splošno oceno perzistentnega zoba.')
}

// A single FDI position can hold findings about different structures.
// Review unusual pairs without discarding either observation.
function reviewPairs(tags,dev){
 const retained=tags.includes(choices[12])||dev?.position==='Retiniran'
 const root=tags.includes(choices[13]),crown=tags.includes(choices[5])
 const messages=[]
 if(retained&&crown)messages.push('Retiniran zob in prevleka. Preveri položaj zoba in pripadnost prevleke.')
 if(root&&crown)messages.push('Zaostala korenina in prevleka. Preveri, na kateri strukturi je prevleka.')
 if(retained&&root)messages.push('Retiniran zob in zaostala korenina. Preveri, ali gre za dve ločeni najdbi.')
 return messages
}
function newPairWarnings(t,tags,previous,dev=previous?.dev){
 const old=reviewPairs(previous?.tags||[],previous?.dev)
 return reviewPairs(tags,dev).filter(s=>!old.includes(s)).map(s=>'Zob '+t+' · '+s)
}
function toothEditIssue(data,t,tags,previous){
 const relation=toothRelation(data,t)
 return conflict(t,tags.map(tag=>choices.indexOf(tag)),relation)||
  (tags.includes(choices[1])&&!previous?.tags.includes(choices[1])&&referenceInUse(data,t))||
  newDevelopmentError(t,tags,previous?.dev,previous,relation)
}

function warningsFor(data){
 const warn=[],errors=[],discrepancies=[]
 const flag=message=>{warn.push(message);discrepancies.push(message)}
 const byKey=new Map(data.map(r=>[r.key,r]))
 for(const r of data)for(const [n,v] of (r.lesions||[]).entries()){
  if(!validMeasure(v.width)||!validMeasure(v.height))errors.push(r.key+' · sprememba '+(n+1)+' – vnesi pozitivno mero v mm ali pusti prazno.')
  const site=lesionSiteIssue(fields.indexOf(r.key),v.site)
  if(site){
   const message=r.key+' · sprememba '+(n+1)+' – '+site.message
   if(site.error)errors.push(message)
   else flag(message)
  }
 }
 for(const r of data.filter(r=>r.t)){
  const ids=r.tags.map(x=>choices.indexOf(x)),t=r.t
  for(const id of ids)if(!allowedOnTooth(t,id)&&id>=0)
   flag('Zob '+t+' · preveri oznako »'+choices[id]+'«. Za mlečni zob ni na voljo.')
  if(r.dev&&!hasDevelopment(r.dev))errors.push('Zob '+t+' · razvojna ocena je prazna.')
  const rel=indexedRelation(byKey,t)
  devWarnings(r,errors,flag,rel)
  const err=conflict(t,ids,rel)
  if(err)errors.push('Zob '+t+' · '+err)
  if(ids.includes(7)&&ids.includes(5)){
   const prost=r.details?.[7]?.prost,role=r.details?.[5]?.role
   if(prost==='Brez nadgradnje')errors.push('Regija '+t+' · ob implantatu sta označeni prevleka in možnost »Brez nadgradnje«. Popravi oznako ali nadgradnjo.')
   if(prost==='Nosilec mostička'&&role==='Samostojna prevleka')
    errors.push('Regija '+t+' · uskladi nadgradnjo implantata »Nosilec mostička« in vlogo »Samostojna prevleka«.')
   if(prost==='Prevleka'&&role==='Nosilec mostička')
    flag('Regija '+t+' · preveri, ali je prevleka na implantatu tudi nosilec mostička.')
  }
  for(const message of reviewPairs(r.tags,r.dev))flag('Zob '+t+' · '+message)
  const bone=r.details?.[10]
  if(bone?.shape==='Horizontalna'&&bone.defect&&bone.defect!=='Ni ocenljivo')flag('Zob '+t+' · preveri horizontalni vzorec ob vpisanem vertikalnem defektu.')
  if(bone?.defect&&bone.defect!=='Ni ocenljivo'&&[['mes','Mezialno'],['dist','Distalno']].some(([k,s])=>bone[k]==='0 %'&&[s,'Obojestransko'].includes(bone.defect)))flag('Zob '+t+' · preveri vertikalni defekt na strani z oceno 0 %.')
  if(bone?.mes==='0 %'&&bone.dist==='0 %')flag('Zob '+t+' · označena je izguba kosti, obe oceni pa sta 0 %. Preveri vnos.')
  for(const id of [3,4,8,9,12,13,14,15])if(r.details?.[id]){
   for(const issue of detailProblems(id,r.details[id]))errors.push('Zob '+t+' · '+issue)
  }
  const reference=r.details?.[12]?.reference
  if(reference){
   const target=byKey.get(reference)
   const error=referenceError(t,reference,target)
   if(error)errors.push(error)
   else if(!target||target.dev?.presence===choices[2]||target.tags.some(tag=>[choices[2],choices[6],choices[7]].includes(tag)))
    flag('Zob '+t+' · preveri, ali je referenčni zob '+reference+' primeren za oceno višine krone.')
  }
  const caries=r.details?.[3],filling=r.details?.[4]?.sides
  if(caries?.type==='Sekundarni'){
   if(!ids.includes(4)&&!ids.includes(5))
    flag('Zob '+t+' · sum na sekundarni karies brez oznake zalivke ali prevleke. Preveri vnos.')
   else if(filling?.length&&caries.sides?.some(s=>!filling.includes(s)))
    flag('Zob '+t+' · preveri povezavo suma na sekundarni karies ('+caries.sides.join('')+') z robom zalivke ('+filling.join('')+'). Drugo restavracijo ali omejen prikaz pojasni v opombi.')
  }
  if(ids.includes(11)&&+t[1]<=3)
   flag('Zob '+t+' · pri sprednjem zobu je oznaka furkacije neobičajna. Potrdi anatomijo korenin in številko zoba.')
  const v=r.details?.[8]||{}
  if(ids.includes(8)&&(v.channels?.length?v.channels.some(c=>!v['len'+c]):!v.lenSkupaj))warn.push('Zob '+t+' · manjka ocena dolžine polnitve.')
  if(ids.includes(9)&&!r.details?.[9]?.diam)warn.push('Zob '+t+' · manjka ocena premera periapikalne spremembe.')
 }
 for(const issue of findingCatalog.conflictsWithSummary(data))errors.push(issue.message)
 if(data.some(r=>r.key===regions[6]&&/brez posebnosti|brez sprememb/i.test(r.n))&&data.some(r=>r.lesions?.length||r.key===regions[2]&&r.tags[0]?.includes('izguba kosti')||r.tags.some(x=>[3,9,10,14,15].includes(choices.indexOf(x)))))flag('Primerjaj zaključek z označenimi spremembami.')
 return {warn,errors,discrepancies}
}
