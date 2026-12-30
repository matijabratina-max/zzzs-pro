// Decisions shared by the grids and the panorama. No DOM or active exam.
const chartActions=(()=>{
 function toothClick(t,current,brush,detail){
  if(brush<0)return {kind:'select',target:t===current?'':t}
  return {kind:detail?'detail':'paint',target:t,id:brush}
 }
 function batch(rows,visible,selected,brush){
  const name=choices[brush],updates=[],errors=[]
  const available=new Set(visible),byTooth=new Map(rows.map(r=>[r.t,r]))
  for(const t of selected){
   const r=byTooth.get(t)
   if(r?.tags.includes(name))continue
   const tags=[...(r?.tags||[]),name]
   const reason=!available.has(t)?'Zob ni več prikazan.':
    !allowedOnTooth(t,brush)?'Oznaka ni na voljo za mlečni zob.':
    toothEditIssue(rows,t,tags,r)
   if(reason)errors.push('Zob '+t+' · '+reason)
   else updates.push({t,tags})
  }
  return {name,errors,updates:errors.length?[]:updates}
 }
 function activationKey(event){
  return event.key==='Enter'||event.key===' '
 }
 return Object.freeze({toothClick,batch,activationKey})
})()
