// The proposal is computed on demand. Only the approved text becomes a normal report row.
function conclusionInputs(data){
 const selected=[]
 const abnormalEdge=value=>['Previs','Robna špranja','Fraktura zalivke','Vidna špranja','Kratek rob'].includes(value)
 const shortOrLong=l=>l==='Preko apeksa'||l==='Brez vidne polnitve'||l?.endsWith('pred apeksom')
 for(const r of data){
  if(r.key===regions[6])continue
  if(r.t){
   const d=r.details||{},v=d[8]||{},dev=r.dev||{}
   const tags=r.tags.filter(tag=>{
    const i=choices.indexOf(tag)
    if(i===4)return [d[4],...d[4]?.edges||[]].some(e=>abnormalEdge(e?.margin))
    if(i===5)return abnormalEdge(d[5]?.fit)
    if(i===7)return d[7]?.luc==='Vidna'||[d[7]?.mes,d[7]?.dist].some(x=>x&&x!=='0 mm'&&x!=='Ni ocenljivo')
    if(i===8)return v.extra?.length||['Skupaj',...v.channels||[]].some(c=>shortOrLong(v['len'+c])||v['hom'+c]==='Nehomogena')
    return [3,9,10,11,12,13,14,15].includes(i)
   })
   const development=dev.position||dev.resorption==='Patološka'||dev.bud==='Ni viden'||
    ['Perzistentni mlečni zob','Prezgodnja izguba'].includes(dev.presence)||
    dev.findings?.some(x=>x!=='Kovinska pediatrična prevleka')
   if(tags.length||development){
    // Omit only explicitly homogeneous fillings reaching the apex from the proposal.
    // Keep unassessed channels and the original channel list in the full report.
    let details=d
    if(tags.includes(choices[8])&&v.channels?.length){
     const channels=v.channels.filter(c=>v['len'+c]!=='Do apeksa'||v['hom'+c]!=='Homogena')
     if(channels.length&&channels.length<v.channels.length)details={...d,8:{...v,channels}}
    }
    selected.push({...r,n:'',tags,details,treatedContext:r.tags.includes(choices[8]),dev:development?r.dev:undefined})
   }
   continue
  }
  const tags=r.tags.filter(t=>!['Brez posebnosti','Brez vidnih kalcinacij','Ustrezna'].includes(t))
  const landmarks={}
  for(const n of [4,5,6,7,8]){
   const a=r.landmarks||{}
   if(a[n]===course[0]){
    landmarks[n]=a[n]
    if(a['root'+n])landmarks['root'+n]=a['root'+n]
   }
  }
  for(const k of ['fm','canal'])if(r.landmarks?.[k]==='Ni ocenljivo')landmarks[k]='Ni ocenljivo'
  const lesions=r.lesions?.map(v=>({...v,note:''}))
  if(tags.length||lesions?.length||Object.keys(landmarks).length)selected.push({...r,n:'',tags,landmarks,lesions})
 }
 return selected
}

// Priority determines reading order only. It never implies a diagnosis.
const reportSummary=(()=>{
 function regionRank(r,hasRelation){
  const bone=fields.indexOf(r.key)>=2
  if(r.key===regions[1])return -1
  if(r.lesions?.length||bone&&r.tags.some(x=>x!=='Ni ocenljivo'&&x!=='Sum na frakturo'))return 0
  if(bone&&r.tags.includes('Sum na frakturo'))return 1
  return hasRelation?4:5
 }
 function toothRank(ids){
  return ids.includes(9)?0:ids.some(id=>[14,15].includes(id))?1:
   ids.includes(7)?2:ids.some(id=>[3,4,5,8].includes(id))?3:4
 }
 function finish(blocks){
  // Only identical, complete generated blocks may collapse. Preserve separate measurements
  // and all lines within a multi-line lesion description.
  return [...new Set(blocks.sort((a,b)=>a.rank-b.rank).map(b=>b.text))].join('\n')
 }
 return Object.freeze({regionRank,toothRank,finish,select:conclusionInputs})
})()
