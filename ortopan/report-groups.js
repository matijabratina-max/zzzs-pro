// Grouping operates on copies. Keep individual notes, root relations and measurements.
const reportGroups=(()=>{
 const {low,end,join,phrase,unknown,surfaces,site,cariesText,restorationFacts}=reportLanguage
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
  // Findings identify a role at each site, not which sites belong to one bridge.
  const lead='V vsaki od regij '+ts+' je viden '+low(v.type||'člen')+' mostička'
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
  const lead=implant?'V regijah '+ts+(two?' sta vidna implantata ':' so vidni implantati ')+crowns:
   subject+(two?' sta ':' so ')+treated+(two?'oskrbljena ':'oskrbljeni ')+crowns
  const role=v.role==='Nosilec mostička'&&'Vsak '+(implant?'implantat':'zob')+' je nosilec mostička'
  const location=site(v.place)
  const fit={'Brez vidne špranje':'Robne špranje niso vidne','Vidna špranja':two?'Vidni sta robni špranji':'Vidne so robne špranje',
   Previs:two?'Vidna sta previsa prevlek':'Vidni so previsi prevlek','Kratek rob':two?'Robova prevlek sta kratka':'Robovi prevlek so kratki',
   [unknown]:'Robnega prileganja prevlek ni mogoče oceniti'}[v.fit]
  const detail=fit||(location?'Označeno mesto spremembe je':'')
  return phrase([lead,role,detail+(location?' '+location:'')])
 }
 // Group only findings whose full meaning can be rendered by the shared template.
 function groupKey(row,ids){
  if(row.dev)return null
  if(row.n.trim()&&!ids.length){
   return JSON.stringify(['note',isMilk(row.t),ids,row.n.trim()])
  }
  if(!ids.length)return null
  const d=row.details||{}
  if(ids.length===1&&[9,12,13,14,15].includes(ids[0])&&!Object.keys(d[ids[0]]||{}).length){
   return JSON.stringify(['simple',isMilk(row.t),ids,!!row.treatedContext,row.n.trim()])
  }
  if(ids.some(i=>![3,4,5,7,8].includes(i)))return null
  if(Object.keys(d).some(k=>Object.keys(d[k]).some(f=>k!=='4'||f!=='sides')))return null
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
 // Pair plain restorations only. Detailed findings, notes and root relations
 // have distinct keys and remain independent report entries.
 function combineNeighbours(groups,kind){
  const simple=[...groups].filter(([key])=>key.startsWith(kind+'|4|')||key===kind+'|5|')
  if(simple.length!==2)return
  const sorted=simple.map(([key,g])=>({key,group:g,ts:g.items.map(r=>r.t).sort()}))
   .sort((a,b)=>a.ts[0]-b.ts[0])
  const [a,b]=sorted,all=[...a.ts,...b.ts]
  if(all.length<3||all.length>4||!all.every((t,i)=>t[0]===all[0][0]&&+t===+all[0]+i))return
  const clause=({ts,group},first)=>{
   const n=Math.min(2,ts.length-1)
   const crown=group.ids[0]===5
   const noun=(crown?['prevleka','prevleki','prevleke']:['zalivka','zalivki','zalivke'])[n]
   const code=group.items[0].details?.[4]?.sides?.join('')
   const verb=first?[' je vidna ',' sta vidni ',' so vidne '][n]:' pa '
   return (first?'Na ':'na ')+(n?'zobeh ':'zobu ')+join(ts)+verb+noun+(code?' '+code:'')
  }
  simple[0][1].summary=end(clause(a,true)+', '+clause(b,false))
  groups.delete(simple[1][0])
  return true
 }
 function combineFillings(groups){
  for(const kind of ['adult','milk']){
   if(combineNeighbours(groups,kind))continue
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
 // Only merge localized defects when each tooth has the same complete description.
 function restorationKey(r,ids){
  if(r.dev||r.n.trim()||!ids.includes(4)||ids.some(i=>i!==3&&i!==4))return null
  const {filling,caries,margins,linked}=restorationFacts(r)
  if(!filling.sides?.length||!margins.length||caries&&!linked)return null
  if(Object.keys(r.details).some(k=>!ids.includes(+k)))return null
  if(Object.keys(filling).some(k=>!['sides','margin','place','edges'].includes(k)))return null
  if(caries&&Object.keys(caries).some(k=>!['type','sides','depth'].includes(k)))return null
  const defects=[]
  for(const edge of margins){
   if(edge!==filling&&Object.keys(edge).some(k=>!['margin','place'].includes(k)))return null
   if(!['Previs','Robna špranja','Fraktura zalivke'].includes(edge.margin)||edge.place?.length!==1)return null
   const side=edge.place[0]
   if(!surfaces[side]||!filling.sides.includes(side))return null
   defects.push([side,edge.margin])
  }
  return JSON.stringify(['restoration',isMilk(r.t),filling.sides,defects.sort(),caries?.type,caries?.sides,caries?.depth])
 }
 function sharedRestorations(items,ts,two){
  const {filling,caries,margins}=restorationFacts(items[0])
  const lead='Na zobeh '+ts+(two?' sta vidni zalivki ':' so vidne zalivke ')+filling.sides.join('')
  const defects=margins.map(e=>{
   const adj=surfaces[e.place[0]]
   if(e.margin==='Previs')return adj+' previs'
   return adj.slice(0,-1)+'o '+(e.margin==='Robna špranja'?'robno špranjo':'frakturo')
  })
  const detail=(two?'Obe imata ':'Vse navedene zalivke imajo ')+join(defects)
  const decay=caries?cariesText(caries,null,true,undefined,two?'obeh zalivk':'vseh navedenih zalivk'):''
  return phrase([lead,detail,decay])
 }
 function sharedCaries(items,brief){
  const first=items[0].details[3],side=first.sides[0]
  if(items.every(r=>r.details[3].sides[0]===side)){
   const where='na '+surfaces[side]+'h ploskvah zob '+join(items.map(r=>r.t).sort())
   if(brief&&!first.depth)return end('Sum na '+(first.type?low(first.type)+' ':'')+'karies '+where)
   return cariesText(first,null,false,where)
  }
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
  if(ids.length===1&&ids[0]===12)return end(subject+' '+be+(two?'retinirana':'retinirani'))
  if(ids.length===1&&ids[0]===13)return end('V regijah '+ts+(two?' sta vidni zaostali korenini':' so vidne zaostale korenine'))
  if(ids.length===1&&[9,14,15].includes(ids[0])){
   const treated=ids[0]===9&&items[0].treatedContext?'endodontsko zdravljenih ':''
   const what={9:'periapikalna sprememba',14:'resorpcija',15:'fraktura'}[ids[0]]
   return end('Pri vsakem od '+treated+'zob '+ts+' je vidna '+what)
  }
  if(ids.includes(4)&&restorationKey(items[0],ids))return sharedRestorations(items,ts,two)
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
 function boneAmount(v){
  if(v.mes&&v.mes===v.dist)return 'mezialno in distalno '+v.mes
  return join([v.mes&&v.mes!==unknown&&'mezialno '+v.mes,v.dist&&v.dist!==unknown&&'distalno '+v.dist].filter(Boolean))
 }
 function boneDescription(v,ids){
  const at=(ids.length===1?'Ob zobu ':'Ob zobeh ')+join(ids)
  const sides=[['mes','mezialno'],['dist','distalno']]
  const values=sides.filter(([k])=>v[k]&&v[k]!==unknown)
  const missing=sides.filter(([k])=>v[k]===unknown).map(([,side])=>side)
  const shape=v.shape&&v.shape!==unknown?low(v.shape)+' ':''
  const amount=boneAmount(v)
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
 function defectDescription(v,ids,context=false){
  if(!v.defect)return ''
  const at=context?'':(ids.length===1?'ob zobu ':'ob zobeh ')+join(ids)
  if(v.defect===unknown)return end('Vertikalnega defekta'+(at?' '+at:'')+' ni mogoče oceniti')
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
   side+(at?' '+at:'')+(ids.length===1?' je viden vertikalni defekt':ids.length===2?' sta vidna vertikalna defekta':' so vidni vertikalni defekti')+(value&&value!==unknown?' z ocenjeno globino '+(ids.length>1?'po ':'')+depth(value):''),
   value===unknown&&'Globine '+low(side).slice(0,-1)+(ids.length===1?'ega defekta':'ih defektov')+' ni mogoče oceniti'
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
  // Compare only two adjacent teeth with the same known pattern and measured sites.
  const entries=[...groups.values()],lines=[]
  for(let i=0;i<entries.length;i++){
   const {v,ids}=entries[i],next=entries[i+1]
   const comparable=ids.length===1&&next?.ids.length===1&&+ids[0]+1===+next.ids[0]&&
    v.shape&&v.shape!==unknown&&v.shape===next.v.shape&&(v.mes||v.dist)&&
    !v.defect&&!next.v.defect&&['mes','dist'].every(k=>
     v[k]!==unknown&&next.v[k]!==unknown&&Boolean(v[k])===Boolean(next.v[k]))
   if(comparable){
    lines.push(end('Ob zobu '+ids[0]+' znaša ocenjena '+low(v.shape)+' izguba alveolarne kosti '+
     boneAmount(v)+', ob zobu '+next.ids[0]+' pa '+boneAmount(next.v)))
    i++
   }else lines.push(boneDescription(v,ids))
  }
  return [...lines,...Array.from(defects.values(),g=>defectDescription(g.v,g.ids))]
 }
 // Keep location, certainty and tooth numbers together, without editing generated prose.
 function periodontalFindings(records,context=false){
  const groups=new Map()
  for(const r of records)for(const id of [11,16]){
   if(!r.tags.includes(choices[id]))continue
   const data=r.details?.[id]||{},look=data.look
   const sites=[...data.location||[]].map(low)
   const key=JSON.stringify([id,look,[...sites].sort()])
   if(!groups.has(key))groups.set(key,{id,look,sites,ids:[]})
   groups.get(key).ids.push(r.t)
  }
  return Array.from(groups.values(),({id,look,sites,ids})=>{
   const one=ids.length===1,ts=join(ids),where=join(sites)
   if(id===16)return end((one?'Ob zobu ':'Ob zobeh ')+ts+' so '+(where?where+' ':'')+'vidne mineralizirane obloge')
   const at=context?(one?'V furkaciji':'V furkacijah'):(one?'V furkaciji zoba ':'V furkacijah zob ')+ts
   const location=where?where[0].toUpperCase()+where.slice(1)+' '+low(at):at
   if(look===unknown)return end(location+' radiolucence ni mogoče oceniti')
   if(look==='Sumljiva')return end(location+' je sum na radiolucenco')
   if(look==='Vidna')return end(location+' je vidna radiolucenca')
   const label=one?'Označena je furkacija zoba ':ids.length===2?'Označeni sta furkaciji zob ':'Označene so furkacije zob '
   return end(label+ts+(where?' '+where:''))
  })
 }
 // A single subject may be shared only when every recorded site agrees.
 function periodontalProposal(records){
  const first=records[0],v=first.details?.[10],f=first.details?.[11]
  if(!v||!first.tags.includes(choices[10])||(!v.defect&&!first.tags.includes(choices[11])))return ''
  const signature=r=>JSON.stringify([r.tags.includes(choices[10]),r.details?.[10],
   r.tags.includes(choices[11]),r.details?.[11]])
  const key=signature(first)
  if(records.some(r=>signature(r)!==key))return ''
  const ids=records.map(r=>r.t)
  // Use the independent descriptions whenever the scope of a measurement is uncertain.
  if(!v.shape||v.shape===unknown||!v.mes||!v.dist||[v.mes,v.dist].includes(unknown))return ''
  if(first.tags.includes(choices[11])&&!f?.look)return ''
  if(ids.length===1&&v.defect==='Obojestransko')return ''
  const subject=(ids.length===1?'Zob ':ids.length===2?'Zoba ':'Zobje ')+join(ids)
  const amount=subject+' – ocenjena '+low(v.shape)+' izguba alveolarne kosti '+boneAmount(v)
  return phrase([amount,defectDescription(v,ids,true),...periodontalFindings(records,true)])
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
   if(tag==='Zadebeljena sluznica')return 'V obeh maksilarnih sinusih je'+where+' vidna zadebelitev sluznice'
   const verb=['Nivo tekočine','Tujek'].includes(tag)?'viden':'vidna'
   return 'V obeh maksilarnih sinusih je'+where+' '+verb+' '+low(tag)
  },'V obeh maksilarnih sinusih',tag=>tag==='Zadebeljena sluznica'?'zadebelitev sluznice':low(tag))
  const comparison=copy.get(regions[4])
  const joints=jointNames.map(key=>copy.get(key))
  if(comparison?.tags.includes('Asimetrija kondilov')&&joints.every(j=>j?.tags.length===1&&j.tags[0]===normal)){
   comparison.otherwiseNormal=true
   for(const joint of joints)joint.tags=[]
  }
  pair(...jointNames,tag=>{
   if(tag===normal||tag===unknown){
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
 function groupTeeth(records,dental,perioTags,simple,brief){
   const groups=new Map()
   for(const source of records){
    if(source.tags.length===1&&source.tags[0]===choices[1])continue
    // Simple assessments have already been grouped by arch.
    if(source.tags.length===1&&simple.includes(source.tags[0]))continue
    const tags=source.tags.filter(tag=>tag!==choices[1]&&!perioTags.includes(tag))
    const r=tags.length===source.tags.length?source:{...source,tags}
    if(!r.tags.length&&!r.n.trim())continue
    if(!r.n.trim()&&r.tags.length===1&&simple.includes(r.tags[0]))continue
    const ids=r.tags.map(x=>choices.indexOf(x)).sort((a,b)=>a-b)
    const key=(!dental.has(r.t)&&(prostheticKey(r,ids)||(r.tags.length===source.tags.length&&(cariesGroup(source)||restorationKey(source,ids)||groupKey(source,ids)))))||'tooth'+r.t
    if(!groups.has(key))groups.set(key,{ids,items:[]})
    groups.get(key).items.push(r)
   }
   if(!brief)combineFillings(groups)
   return groups
 }
 // Combine only identical, uncomplicated permanent-tooth milestones.
 // Position, anomalies, notes and unassessed data keep their individual wording.
 function developmentLines(records){
  const groups=new Map()
  for(const r of records){
   if(!r.dev)continue
   const v=r.dev
   const shared=!isMilk(r.t)&&!r.n.trim()&&Object.keys(v).every(k=>['root','apex','eruption'].includes(k))
    &&(!v.root||v.root==='Dokončan')&&(!v.apex||['Odprt','Zaprt','Delno zaprt'].includes(v.apex))
    &&(!v.eruption||['Izrasel','Neizrasel','Delno izrasel'].includes(v.eruption))
    &&r.tags.every(t=>t===choices[0])
   const key=shared?JSON.stringify([v.root,v.apex,v.eruption,r.tags]):r.t
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(r)
  }
  return Array.from(groups.values(),items=>{
   const r=items[0],v=r.dev
   if(items.length===1){
    const label=isMilk(r.t)?'Mlečni zob ':'Stalni zob '
    return end(label+r.t+' – '+reportLexicon.apply(low(devText(r))))
   }
   const two=items.length===2,ts=join(items.map(x=>x.t).sort())
   const label=(two?'Stalna zoba ':'Stalni zobje ')+ts
   const parts=[]
   if(v.eruption){
    const be=v.eruption==='Neizrasel'?(two?'nista':'niso'):(two?'sta':'so')
    parts.push(be+(v.eruption==='Delno izrasel'?' delno':'')+(two?' izrasla':' izrasli'))
   }
   if(v.root)parts.push('razvoj korenin je zaključen')
   if(v.apex){
    parts.push(reportLexicon.apexSubject(two)+(two?' sta ':' so ')+low(v.apex)+(two?'a':'i'))
   }
   return end(label+(v.eruption?' ':' – ')+parts.join(', '))
  })
 }
 return Object.freeze({developmentLines,normalSummary,missingGroups,groupTeeth,cariesGroup,sharedCaries,groupedText,boneSummary,periodontalFindings,periodontalProposal,pairedAreas})
})()
