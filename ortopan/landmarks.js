// The same validated field can be operated from the form or the tool rail.
function choiceButtons(title,source){
 const group=document.createElement('div')
 group.className='choiceButtons'
 group.setAttribute('role','group')
 group.setAttribute('aria-label',title)
 const caption=document.createElement('b')
 caption.textContent=title
 group.append(caption)
 const buttons=[]
 for(const option of source().options){
  if(!option.value)continue
  const b=document.createElement('button')
  b.type='button'
  b.value=option.value
  b.textContent=option.textContent
  b.onclick=()=>{
   const control=source()
   if(!control||control.disabled)return
   if(control.value===b.value&&control.options[0].value)return
   control.value=control.value===b.value?'':b.value
   control.onchange()
   if(group.isConnected)group.sync()
   else if(control.id)$(control.id)?.closest('.choiceButtons')?.querySelectorAll('button')[buttons.indexOf(b)]?.focus({preventScroll:true})
  }
  buttons.push(b)
  group.append(b)
 }
 group.sync=()=>{
  const control=source()
  for(const b of buttons){
   const on=control.value===b.value
   pressed(b,on)
   b.classList.toggle('on',on)
   b.disabled=control.disabled
  }
 }
 group.sync()
 return group
}
function buttonField(title,control){
 const group=choiceButtons(title,()=>control)
 control.hidden=true
 group.append(control)
 return group
}
const jawSide=i=>i===5?4:i===7?3:0
const levels=['Nad nivojem apeksa','V nivoju apeksa','Pod nivojem apeksa','Ni ocenljivo']
const course=['Projekcijsko prekrivanje s korenino','V projekciji apeksa','Pod apeksom','Ob spodnjem robu mandibule','Ni ocenljivo']
const visibility=['Jasno viden','Delno viden','Ni ocenljivo']
function zones(q){
 return [q+'3',q+'3–'+q+'4',q+'4',q+'4–'+q+'5',q+'5',q+'5–'+q+'6',q+'6','Druga lega (opiši spodaj)','Ni ocenljivo']
}
function structures(r){
 const a=r.landmarks||{},q=jawSide(fields.indexOf(r.key)),out=[]
 if(!q){
 if([0,1].includes(fields.indexOf(r.key)))for(const n of [8,7,6,5,4])if(a[n])out.push('Zob '+(fields.indexOf(r.key)+1)+n+' – '+relationText(a,n))
 return out
 }
 const pos=zones(q).indexOf(a.site)
 const fm=[a.fm,pos>=0&&pos<7?'regija '+a.site:a.site,a.height].filter(Boolean)
 if(fm.length)out.push('Foramen mentale – '+fm.join(', '))
 const canal=[a.canal]
 for(const n of [8,7,6,5,4])if(a[n])canal.push(q+''+n+' – '+relationText(a,n))
 if(canal.some(Boolean))out.push('Mandibularni kanal – '+canal.filter(Boolean).join(', '))
 return out
}
function setLandmark(k,v){
 if(v&&+k>=4&&noRoot(String(part()<2?part()+1:jawSide(part()))+k))return
 const before=record()?.landmarks||{},obj={...before}
 if(v)obj[k]=v;else delete obj[k]
 if(+k>=4)delete obj['root'+k]
 if(k==='fm'&&v==='Ni ocenljivo'){delete obj.site;delete obj.height}
 if(k==='site'&&v==='Ni ocenljivo')delete obj.height
 if(k==='canal'&&v==='Ni ocenljivo')for(const n of [8,7,6,5,4]){delete obj[n];delete obj['root'+n]}
 const lost=Object.keys(before).filter(x=>x!==String(k)&&!(x in obj))
 if(lost.length&&!confirm('S spremembo bodo odstranjeni povezani vnosi ('+lost.map(x=>/^\d$/.test(x)?'zob '+(part()<2?part()+1:jawSide(part()))+x:x==='site'?'regija':x==='height'?'višina':'oznaka korenine').join(', ')+'). Nadaljujem?')){
  $('lm'+k).value=before[k]||''
  return
 }
 update(record()?.tags||[],obj)

}
function landmarks(){
 const q=jawSide(part()),panel=$('landmarks'),a=record()?.landmarks||{}
 const sinus=part()===0||part()===1
 panel.hidden=!q&&!sinus
 const sig=panel.hidden?'hidden':JSON.stringify([part(),a,teeth.filter(noRoot)])
 if(panel.dataset.sig===sig)return
 panel.dataset.sig=sig
 panel.replaceChildren()
 if(!q&&!sinus)return
 function group(title){
 const el=document.createElement('fieldset'),l=document.createElement('legend')
 l.textContent=title;el.append(l);panel.append(el);return el
 }
 function add(parent,k,title,values,off=false){
 const s=document.createElement('select')
 s.id='lm'+k;s.add(new Option('—',''))
 for(const val of values)s.add(new Option(val,val))
 s.value=a[k]||'';s.disabled=off;s.onchange=()=>setLandmark(k,s.value)
 parent.append(buttonField(title,s))
 }
 if(sinus){
 const side=part()+1
 const groupEl=group('Korenine in dno maksilarnega sinusa')
 for(const n of [8,7,6,5,4])add(groupEl,n,'Zob '+side+n,sinusRelation,noRoot(side+''+n))
 const fig=document.createElement('div')
 fig.className='projection'
 fig.innerHTML=sinusDrawing(side,a)+'<small>'+sinusNote+'</small>'
 panel.append(fig);return
 }
 const fm=group('Foramen mentale')
 add(fm,'fm','Vidnost',visibility)
 add(fm,'site','Regija FDI',zones(q),a.fm==='Ni ocenljivo')
 add(fm,'height','Višina glede na apeks',levels,a.fm==='Ni ocenljivo'||a.site==='Ni ocenljivo')
 const mc=group('Mandibularni kanal')
 add(mc,'canal','Vidnost kanala',visibility)
 for(const n of [8,7,6,5,4])add(mc,n,'Regija '+q+n,course,a.canal==='Ni ocenljivo'||noRoot(q+''+n))
 const figure=document.createElement('div')
 figure.className='projection'
 figure.innerHTML=jawDrawing(q,a)+'<small>'+schemeNote+'</small>'
 panel.append(figure)
}
function printLandmarks(box){
 for(const r of rows){
 if(!structures(r).length)continue
 const el=document.createElement('div')
 el.className='projection'
 const i=fields.indexOf(r.key)
 el.innerHTML='<b>'+r.key+'</b>'+(i<2?sinusDrawing(i+1,r.landmarks):jawDrawing(jawSide(i),r.landmarks))+'<small>'+(i<2?sinusNote:schemeNote)+'</small>'
 box.append(el)
 }
}

const sinusRelation=['Projekcijsko prekrivanje s korenino','Apeks v projekciji dna sinusa','Brez projekcijskega prekrivanja','Ni ocenljivo']
const sideIndex=[-1,0,1,7,5]
function related(t){
 if(!t||isMilk(t)||+t[1]<4)return
 return rows.find(r=>r.key===fields[sideIndex[t[0]]])
}
function relationText(a,n){
 return a[n]+(a['root'+n]?.length?' ('+a['root'+n].join(', ')+')':'')
}
function saveRelation(t,value,roots){
 if(value&&noRoot(t))return
 const k=fields[sideIndex[t[0]]],r=related(t),a={...r?.landmarks},n=t[1]
 if(value)a[n]=value;else delete a[n]
 if(value===course[0]&&roots?.length)a['root'+n]=roots
 else delete a['root'+n]
 if(r){
 r.landmarks=a
 if(!r.n.trim()&&!r.tags.length&&!r.lesions?.length&&!Object.keys(a).length)rows.splice(rows.indexOf(r),1)
 }else if(value)rows.push({key:k,t:'',n:'',tags:[],landmarks:a})
 render()
}
function noRoot(t){
 const r=rows.find(r=>r.t===t)
 return r?.dev?.bud==='Ni viden'||r?.tags.some(v=>['Manjka','Člen mostička','Implantat'].includes(v))
}
function relationRoots(upper,n){return upper&&n>=6?['Meziobukalna','Distobukalna','Palatinalna']:upper?['Bukalna','Palatinalna']:['Mezialna','Distalna']}
function overlapEditor(){
 const el=$('relation'),t=tooth
 const hidden=!t||isMilk(t)||+t[1]<4
 const a=related(t)?.landmarks||{}
 const signature=hidden?'hidden':JSON.stringify([t,a,!!noRoot(t)])
 if(el.dataset.signature===signature)return
 el.dataset.signature=signature
 el.hidden=hidden
 el.replaceChildren()
 if(hidden)return
 const upper=+t<30,n=t[1]
 const title=document.createElement('label')
 title.textContent=upper?'Korenine in dno maksilarnega sinusa':'Korenine in mandibularni kanal'
 const select=document.createElement('select')
 select.id='relationChoice'
 select.add(new Option('— Brez vnosa —',''))
 for(const item of upper?sinusRelation:course)select.add(new Option(item,item))
 select.value=a[n]||''
 select.disabled=!!noRoot(t)||a.canal==='Ni ocenljivo'
 select.onchange=()=>{
  if(a['root'+n]?.length&&select.value!==a[n]&&!confirm('Odstranim tudi oznake posameznih korenin zoba '+t+'?')){
   select.value=a[n];return
  }
  saveRelation(t,select.value)
 }
 title.append(select);el.append(title)
 if(a[n]===course[0]){
 const names=relationRoots(upper,n)
 const roots=a['root'+n]||[]
 const group=document.createElement('div')
 group.className='row'
 group.textContent='Korenina (neobvezno)'
 for(const name of names){
 const b=document.createElement('button'),active=roots.includes(name)
 b.textContent=name;b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active))
 b.onclick=()=>saveRelation(t,a[n],active?roots.filter(v=>v!==name):[...roots,name])
 group.append(b)
 }
 el.append(group)
 }
 const detail=document.createElement('small')
 detail.textContent=noRoot(t)?'Pri tem statusu ni vnosa za korenino.':select.disabled?'Vidnost kanala je označena kot »Ni ocenljivo«.': 'Vnos se sproti prenese v izvid za izbrano stran. Prikaz je projekcijski.'
 el.append(detail)
 const fig=document.createElement('div')
 fig.className='projection'
 fig.innerHTML=panorama(+t[0],a,+n)+'<small>'+(upper?sinusNote:schemeNote)+'</small>'
 el.append(fig)
}
