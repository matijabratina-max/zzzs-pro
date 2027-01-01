// Domain state. No DOM, storage, timers or prompts. The caller validates incoming
// backups and clinical combinations. Mutations publish one immutable list per edit.
function createExam(catalog){
 const {choices,exclusive}=catalog
 const checks=new Set()
 const review=Object.freeze({
  get size(){return checks.size},
  has:index=>checks.has(index),
  [Symbol.iterator]:()=>checks.values()
 })
 function check(index,done){
  if(done)checks.add(index)
  else checks.delete(index)
 }
 function clearChecks(){checks.clear()}
 let entries=Object.freeze([])
 function immutable(value){
  if(!value||typeof value!=='object')return value
  if(Array.isArray(value))return Object.freeze(value.map(immutable))
  return Object.freeze(Object.fromEntries(Object.entries(value).map(([k,v])=>[k,immutable(v)])))
 }
 function replace(records){
  const next=records.map(immutable)
  if(new Set(next.map(r=>r.key)).size!==next.length)throw Error('Podvojen ključ zapisa')
  entries=Object.freeze(next)
 }
 function get(key){return entries.find(row=>row.key===key)}
 function remove(key){entries=Object.freeze(entries.filter(r=>r.key!==key))}
 function put(row){
  const i=entries.findIndex(r=>r.key===row.key)
  const next=entries.slice()
  next[i<0?next.length:i]=immutable(row)
  entries=Object.freeze(next)
 }
 // A new specific assessment supersedes only a conflicting group tag.
 // Keep independent notes and opposite-side findings in the same undo step.
 function reconcile(row){
  for(const general of entries){
   if(!catalog.clashes(general.key,general.tags[0],row))continue
   if(general.n.trim())put({...general,tags:[]})
   else remove(general.key)
  }
 }
 function save(key,t,patch){
  const old=get(key)
  const row=old?{...old}:{key,t,n:'',tags:[],landmarks:{}}
  // Keep the original basis when the same manual conclusion is edited later.
  if(!old&&key===catalog.regions[6]&&patch.writtenFor!==undefined)row.writtenFor=patch.writtenFor
  const {finding,sites}=patch
  for(const field of ['n','tags','landmarks','dev','lesions']){
   if(field in patch)row[field]=patch[field]
  }
  if(!row.dev)delete row.dev
  if(!row.lesions?.length)delete row.lesions
  const secondary=finding?.[0]===4?finding[2]:undefined
  if(secondary!==undefined){
   row.tags=row.tags.filter(tag=>tag!==choices[3])
   if(secondary)row.tags.push(choices[3])
  }
  if(!row.n.trim()&&!row.tags.length&&!row.dev&&!row.lesions&&!Object.keys(row.landmarks).length){
   if(old)remove(key)
   return
  }
  if(row.details||finding){
   const details={...row.details}
   for(const id in details)if(!row.tags.includes(choices[id]))delete details[id]
   if(finding){
    const [id,values]=finding
    if(secondary)details[3]=secondary
    if(Object.keys(values).length)details[id]=values
    else delete details[id]
   }
   row.details=details
  }
  if(sites||row.sinusSites){
   row.sinusSites=Object.fromEntries(Object.entries(sites||row.sinusSites).filter(([k,a])=>row.tags.includes(k)&&a.length))
   if(!Object.keys(row.sinusSites).length)delete row.sinusSites
  }
  if(patch.tags||patch.lesions)reconcile(row)
  put(row)
 }
 function batch(updates){
  const next=entries.slice()
  for(const {t,tags} of updates){
   const i=next.findIndex(row=>row.key===t)
   const row=i<0?{key:t,t,n:'',tags,landmarks:{}}:{...next[i],tags}
   next[i<0?next.length:i]=immutable(row)
  }
  entries=Object.freeze(next)
  for(const {t} of updates)reconcile(get(t))
 }
 function addLesion(key,density){
  const row=get(key)
  const tags=(row?.tags||[]).filter(x=>!exclusive.has(x)&&x!==density)
  save(key,'',{tags,lesions:[...(row?.lesions||[]),{density}]})
 }
 function editLesion(key,index,field,value){
  const lesions=get(key).lesions.slice()
  const changed={...lesions[index]}
  if(value)changed[field]=value
  else delete changed[field]
  lesions[index]=changed
  save(key,'',{lesions})
 }
 function removeLesion(key,index,removeTag){
  const row=get(key)
  const tags=row.tags.filter(tag=>tag!==removeTag)
  save(key,'',{tags,lesions:row.lesions.filter((_,i)=>i!==index)})
 }
 function conclusion(key,value,approvedFor){
  const next=entries.filter(row=>row.key!==key)
  if(value)next.push(immutable({key,t:'',n:value,tags:[],landmarks:{},approvedFor}))
  entries=Object.freeze(next)
 }
 function restore({rows,checks:completed}){
  const nextChecks=[...completed]
  replace(rows)
  clearChecks()
  for(const i of nextChecks)check(i,true)
 }
 function serialize(meta,edit){
  return JSON.stringify({version:1,reviewVersion:3,rows:entries,meta,checks:[...checks],edit})
 }
 function reset(){restore({rows:[],checks:[]})}
 return Object.freeze({get rows(){return entries},get,save,remove,replace,batch,
  addLesion,editLesion,removeLesion,conclusion,checks:review,check,clearChecks,restore,serialize,reset})
}
const exam=createExam(findingCatalog)
