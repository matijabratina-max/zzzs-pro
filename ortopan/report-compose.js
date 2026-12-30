// Explicit rows are the only examination input, including for primary teeth.
const reportComposer=(()=>{
 const {low,end,join,phrase,toothText}=reportLanguage
 const {planRelations,region}=reportRegions
 const {normalSummary,missingGroups,groupTeeth,cariesGroup,sharedCaries,groupedText,boneSummary,pairedAreas}=reportGroups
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
  const recordsByKey=new Map(input.map(r=>[r.key,r]))
  const {dental,regional}=planRelations(recordsByKey)
  function areas(title,keys){
   const lines=[],entries=keys.map(k=>recordsByKey.get(k)).filter(Boolean)
   const data=entries.length<2?entries:pairedAreas(entries,(text,rank)=>lines.push(ranked(text,rank)))
   add(title,[...lines,...data.map(r=>{
    const rank=reportSummary.regionRank(r,regional.has(r.key))
    return ranked(region(r,regional.get(r.key)),rank)
   })])
  }
  areas('Kakovost posnetka',[regions[1]])
  areas('Splošne ugotovitve',[regions[0]])
  const perioTags=[choices[10],choices[11],choices[16]]
  const perioRows=input.filter(r=>r.t&&r.tags.some(tag=>perioTags.includes(tag)))
  for(const maxilla of [true,false]){
   const records=[...teeth,...primary].map(t=>recordsByKey.get(t)).filter(r=>r&&upperArch(r.t)===maxilla)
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
   const groups=groupTeeth(records,dental,perioTags,simple,brief)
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
  return brief?reportSummary.finish(blocks):blocks.join('\n\n')
 }
 const proposal=rows=>compose(reportSummary.select(rows),true)
 return Object.freeze({compose,proposal})
})()
