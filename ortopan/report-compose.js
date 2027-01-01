// Explicit rows are the only examination input, including for primary teeth.
const reportComposer=(()=>{
 const {end,join,phrase,toothText}=reportLanguage
 const {planRelations,region}=reportRegions
 const {normalSummary,missingGroups,groupTeeth,cariesGroup,sharedCaries,groupedText,boneSummary,periodontalFindings,pairedAreas}=reportGroups
 const arches=[true,false].map(maxilla=>({
  maxilla,keys:[...teeth,...primary].filter(t=>upperArch(t)===maxilla)
 }))
 const perioTags=[choices[10],choices[11],choices[16]]
 const simple=[choices[2],choices[0]]
 function compose(input,brief=false){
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
  // Exclude unsupported generalizations from the generated prose only. Keep the
  // clinician's notes and the original rows for correction and explicit review.
  const quality=input.find(r=>r.key===regions[1])?.tags[0]
  const limited=quality==='Neustrezna'||quality==='Omejena'
  const recordsByKey=new Map()
  for(const r of input){
   const omitNormal=r.tags.includes(choices[0])&&(
    quality==='Neustrezna'&&r.key===regions[0]||r.t&&r.dev&&conflictsWithNormalDevelopment(r.dev))
   recordsByKey.set(r.key,omitNormal?{...r,tags:r.tags.filter(tag=>tag!==choices[0])}:r)
  }
  // A bilateral assessment may also have individual notes or root relations.
  // Suppress only an identical status, never the side-specific information.
  for(const [overall,parts] of [[regions[3],fields.slice(0,2)],[regions[5],fields.slice(2)],[regions[4],jointNames]]){
   const status=recordsByKey.get(overall)?.tags[0]
   if(!simple.includes(status))continue
   for(const key of parts){
    const part=recordsByKey.get(key)
    if(part?.tags.length===1&&part.tags[0]===status)recordsByKey.set(key,{...part,tags:[]})
   }
  }
  const {dental,regional}=planRelations(recordsByKey)
  function areas(title,keys){
   const lines=[],entries=keys.map(k=>recordsByKey.get(k)).filter(Boolean)
   const data=entries.length<2?entries:pairedAreas(entries,(text,rank)=>lines.push(ranked(text,rank)))
   add(title,[...lines,...data.map(r=>{
    const rank=reportSummary.regionRank(r,regional.has(r.key))
    return ranked(region(r,regional.get(r.key),{limited,brief}),rank)
   })])
  }
  areas('Kakovost posnetka',[regions[1]])
  areas('Splošne ugotovitve',[regions[0]])
  const teethRows=input.filter(r=>r.t)
  const perioRows=teethRows.filter(r=>r.tags.some(tag=>perioTags.includes(tag)))
  const onlyPeriodontal=r=>r.tags.length&&r.tags.every(tag=>perioTags.includes(tag))
  // A complete normal dentition can be stated once. If even one entry has more
  // information, retain the two arch descriptions and all individual findings.
  const whole=!limited&&[teeth,primary].find(list=>teethRows.length===list.length&&list.every(t=>{
   const r=recordsByKey.get(t)
   return r?.tags.length===1&&r.tags[0]===choices[0]&&!r.dev&&!r.n.trim()
  }))
  if(whole)add('Zobni status',['Vsi '+(whole===primary?'mlečni':'stalni')+' zobje so brez posebnosti.'])
  else for(const {maxilla,keys} of arches){
   const records=keys.map(t=>recordsByKey.get(t)).filter(Boolean)
   if(!records.length)continue
   const lines=[]
   const summaries=limited?[]:[false,true].map(milk=>normalSummary(records,maxilla,milk,perioTags))
   lines.push(...missingGroups(records))
   const normals=[]
   for(const tag of simple){
    const byNote=new Map()
    for(const r of records){
     if(r.tags.length!==1||r.tags[0]!==tag)continue
     if(tag===choices[0]&&summaries[Number(isMilk(r.t))])continue
     const note=r.n.trim()
     const scoped=limited||Boolean(r.dev&&Object.values(r.dev).includes(choices[2]))
     const group=JSON.stringify([note,tag===choices[0]&&scoped])
     if(!byNote.has(group))byNote.set(group,{note,scoped,ts:[]})
     byNote.get(group).ts.push(r.t)
    }
    for(const {note,scoped,ts} of byNote.values()){
     ts.sort()
     const n=Math.min(2,ts.length-1)
     const subject=['Zob ','Zoba ','Zobje '][n]+join(ts)
     if(tag===choices[0])normals.push(phrase([subject+[' je',' sta',' so'][n]+(scoped?' v ocenljivem delu':'')+' brez posebnosti',note]))
     else lines.push(phrase([n===0?'Zoba '+ts[0]+' ni mogoče oceniti':'Ocena zob '+join(ts)+' ni mogoča',note]))
    }
   }
   const dentalRows=records.filter(r=>!onlyPeriodontal(r))
   const groups=groupTeeth(dentalRows,dental,perioTags,simple,brief)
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
    const rank=reportSummary.toothRank(ids)
    lines.push(ranked(line,rank))
   }
   lines.push(...reportGroups.developmentLines(records))
   lines.push(...normals,...summaries.filter(Boolean))
   add(maxilla?'Zgornja čeljust':'Spodnja čeljust',lines)
  }
  const anomaly=recordsByKey.get(growthKey)
  if(anomaly)add(growthKey,[phrase([...anomaly.tags,anomaly.n])])
  const summary=[]
  const overall=recordsByKey.get(regions[2])
  if(overall)summary.push(region(overall))
  for(const q of ['1','2','4','3','5','6','8','7']){
   const quadrant=perioRows.filter(r=>r.t[0]===q).sort((a,b)=>a.t-b.t)
   if(!quadrant.length)continue
   // Keep a periodontal-only note with its tooth instead of producing an
   // isolated note under a different heading.
   const shared=[]
   for(const r of quadrant){
    if(onlyPeriodontal(r)&&r.n.trim()){
     const line=reportGroups.periodontalProposal([r])||[...boneSummary([r]),...periodontalFindings([r])].join(' ')
     summary.push(phrase([line,r.n]))
    }else shared.push(r)
   }
   if(shared.length){
    const combined=reportGroups.periodontalProposal(shared)
    if(combined)summary.push(combined)
    else summary.push(...boneSummary(shared),...periodontalFindings(shared))
   }
  }
  add('Parodontalni status',summary)
  areas('Čeljustni kosti',[regions[5],...fields.slice(2)])
  areas('Maksilarna sinusa',[regions[3],fields[0],fields[1]])
  extraHeading.forEach((name,i)=>areas(name,otherRegions.slice(i*2,i*2+2)))
  areas('Čeljustna sklepa',jointKeys)
  // Approved wording belongs to the author, including punctuation and line breaks.
  const conclusion=recordsByKey.get(regions[6])?.n
  if(conclusion?.trim())add('Zaključek',[conclusion])
  return brief?reportSummary.finish(blocks):blocks.join('\n\n')
 }
 const proposal=rows=>compose(reportSummary.select(rows),true)
 return Object.freeze({compose,proposal})
})()
