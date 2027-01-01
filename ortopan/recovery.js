// Tab recovery accepts incomplete forms, but never normalizes invalid dates.
function validSavedDate(value){
 if(value==='')return true
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value.startsWith('0000'))return false
 const date=new Date(value+'T00:00:00Z')
 return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value
}
// Validate the entire saved snapshot before assigning any data to the open exam.
// Versionless snapshots from 3.0 use the same schema.
function readRecovery(raw){
 const data=JSON.parse(raw)
 const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
 const string=x=>typeof x==='string'
 const unique=a=>Array.isArray(a)&&new Set(a).size===a.length
 const check=ok=>{if(!ok)throw new Error('Neveljavna struktura začasne kopije.')}
 const allowed=(value,list,multi)=>multi?unique(value)&&value.every(x=>list.includes(x)):list.includes(value)
 function fieldsMatch(values,schema){
  check(object(values))
  for(const [key,value] of Object.entries(values)){
   const f=schema.find(x=>x.key===key)
   check(f&&allowed(value,f.items,f.multi))
  }
 }
 check(object(data)&&[undefined,1].includes(data.version)&&object(data.meta)&&Array.isArray(data.rows))
 const m=data.meta
 for(const value of [m.clinic,m.readerName]){
  check(value===undefined||(string(value)&&value.length<=100&&!/[\r\n]/.test(value)))
 }
 check(['Stalna','Mešana','Mlečna'].includes(m.mode)&&[m.age,m.chart,m.analysis,m.scan].every(string))
 check(m.chart.length<=48&&(!m.age||Number.isFinite(Number(m.age))))
 for(const date of [m.analysis,m.scan]){
  check(validSavedDate(date))
 }
 const limit=m.mode!=='Stalna'||data.rows.some(r=>isMilk(r?.t))?18:13
 check(unique(data.checks)&&data.checks.every(i=>Number.isInteger(i)&&i>=0&&i<limit))
 check(data.edit===null||(object(data.edit)&&string(data.edit.text)&&string(data.edit.source)))
 const keys=new Set()
 for(const r of data.rows){
  check(object(r)&&string(r.n)&&unique(r.tags)&&!keys.has(r.key))
  if(r.approvedFor!==undefined)check(r.key===regions[6]&&string(r.approvedFor)&&r.n.trim())
  if(r.writtenFor!==undefined)check(r.key===regions[6]&&r.approvedFor===undefined&&string(r.writtenFor)&&r.n.trim())
  keys.add(r.key)
  const i=fields.indexOf(r.key)
  check(r.t?r.key===r.t&&(teeth.includes(r.t)||primary.includes(r.t)):
   r.t===''&&(regions.includes(r.key)||extras.includes(r.key)||i>=0||r.key===growthKey))
  check(r.tags.every(tag=>statusOptions(r.key,!!r.t,r.tags).includes(tag)))
  if(r.dev!==undefined){
   check(r.t&&hasDevelopment(r.dev))
   fieldsMatch(r.dev,(isMilk(r.t)?milkFields:adultFields).map(([key,,items,multi])=>({key,items,multi})))
  }
  if(r.details!==undefined){
   check(r.t&&object(r.details))
   for(const [id,v] of Object.entries(r.details)){
    check(object(v)&&String(+id)===id&&r.tags.includes(choices[id]))
    const schema=detailFields(r.t,+id,v)
    // Version 5.0 allowed this combination. Keep both values visible for correction.
    if(id==='3'&&v.type==='Koreninski'&&v.depth==='Sklenina')
     schema.find(f=>f.key==='depth').items.push('Sklenina')
    const {edges,...rest}=v
    fieldsMatch(rest,schema)
    if(edges!==undefined){
     check(id==='4'&&Array.isArray(edges)&&edges.length<=2)
     for(const edge of edges){
      check(edge?.margin)
      fieldsMatch(edge,schema.filter(f=>['margin','place'].includes(f.key)))
     }
    }
   }
  }
  if(r.lesions!==undefined){
   check(i>=2&&Array.isArray(r.lesions))
   const schema=lesionFields(i)
   for(const entry of r.lesions){
    check(object(entry)&&entry.density)
    for(const [key,v] of Object.entries(entry)){
     const f=schema.find(x=>x[0]===key)
     check(f&&string(v)&&(!f[2]||f[2].includes(v)))
    }
   }
  }
  if(r.sinusSites!==undefined){
   check([0,1].includes(i)&&object(r.sinusSites))
   for(const [k,v] of Object.entries(r.sinusSites))
    check(r.tags.includes(k)&&allowed(v,['zgoraj','ob dnu','lateralno','medialno','centralno'],true))
  }
  check(object(r.landmarks))
  check(r.n.trim()||r.tags.length||r.dev||r.lesions?.length||Object.keys(r.landmarks).length)
  for(const [k,v] of Object.entries(r.landmarks)){
   const q=jawSide(i)
   check(i>=0&&(i<2||q))
   if(/^[4-8]$/.test(k))check((i<2?sinusRelation:course).includes(v))
   else if(/^root[4-8]$/.test(k))check(r.landmarks[k.at(-1)]===course[0]&&allowed(v,relationRoots(i<2,k.at(-1)),true))
   else check(q&&({canal:visibility,fm:visibility,height:levels,site:zones(q)})[k]?.includes(v))
  }
 }
 // Preserve structurally valid findings for correction without inheriting approvals.
 if(data.reviewVersion!==3||warningsFor(data.rows).errors.length)data.checks=[]
 return data
}
