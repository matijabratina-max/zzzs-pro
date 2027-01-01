const mode=()=>$('dentitionMode').value
const childMode=()=>mode()!=='Stalna'
// Each edit replaces the immutable row list, including undo and recovery.
const milkByRows=new WeakMap()
function retained(){
 const rows=exam.rows
 if(!milkByRows.has(rows)){
  const present=new Set(rows.map(r=>r.t))
  milkByRows.set(rows,Object.freeze(primary.filter(t=>present.has(t))))
 }
 return milkByRows.get(rows)
}
const visibleMilk=()=>childMode()?primary:retained()
const activeTeeth=()=>[...teeth,...visibleMilk()]
const growthChecks=['Mlečni zobje','Zobni zametki','Razvoj korenin','Resorpcija mlečnih zob','Izraščanje in razvojne nepravilnosti']
// Only an explicit whole-tooth status counts for erupted permanent teeth.
// In mixed dentition, record a germ separately from its primary predecessor.
function assessedTooth(r,dentition){
 if(!r)return false
 if(r.tags.length)return true
 const v=r.dev
 if(isMilk(r.t))return hasDevelopment(v)
 if(dentition!=='Mešana'||!v||['Izrasel','Delno izrasel'].includes(v.eruption))return false
 return !!v.bud||v.eruption==='Neizrasel'&&[v.crown,v.root].some(x=>x&&x!==choices[2])
}
function devSet(k,val){
 const r=record(),v={...r?.dev}
 if(k==='bud'&&val==='Ni viden'&&related(tooth)?.landmarks?.[tooth[1]]){
  $('conflict').textContent='Pred spremembo preveri obstoječi odnos korenin do sinusa ali kanala.'
  renderDevelopment(true);return
 }
 $('conflict').textContent=''
 if(val?.length)v[k]=val
 else delete v[k]
 if(k==='resorption'&&v.extent&&!['Fiziološka','Patološka'].includes(val)){
  if(!confirm('Odstranim tudi vneseni obseg resorpcije?')){renderDevelopment(true);return}
  delete v.extent
 }
 const problem=(k==='presence'&&lostPrimary(val)&&referenceInUse(exam.rows,tooth))||
  newDevelopmentError(tooth,r?.tags||[],v,r,toothRelation(exam.rows,tooth))
 if(problem){
  $('conflict').textContent='Zob '+tooth+' · '+problem
  renderDevelopment(true)
  return
 }
 if(examIdentity.locked)return
 if(!approvePairs(newPairWarnings(tooth,r?.tags||[],r,v))){renderDevelopment(true);return}
 exam.save(tooth,tooth,{dev:hasDevelopment(v)?v:null})
 render()
}
function renderDevelopment(force=false){
 const panel=$('devPanel'),milk=isMilk(tooth),v=record()?.dev||{}
 $('growthTip').hidden=key()!==growthKey
 const pair=partner(tooth)
 const sig=JSON.stringify([!!tooth,milk,!!pair,mode(),v])
 if(!force&&tooth&&panel.dataset.state===sig){
  if(pair)putText($('partner'),(milk?'Stalni naslednik ':'Mlečni zob ')+pair)
  putText(panel.querySelector('summary'),(milk?'Mlečni zob ':'Razvoj stalnega zoba ')+tooth)
  return
 }
 if(!force&&panel.dataset.state===sig)return
 const keepOpen=force&&panel.querySelector('details')?.open
 panel.dataset.state=sig;panel.hidden=!tooth
 panel.replaceChildren()
 if(!tooth)return
 if(pair){
  const btn=document.createElement('button')
  btn.id='partner';btn.textContent=milk?'Stalni naslednik '+pair:'Mlečni zob '+pair
  btn.onclick=()=>select(partner(tooth));panel.append(btn)
 }
 const card=document.createElement('details'),head=document.createElement('summary')
 card.open=keepOpen||milk||childMode()||!!record()?.dev
 head.textContent=(milk?'Mlečni zob ':'Razvoj stalnega zoba ')+tooth
 const grid=document.createElement('div')
 grid.className='devFields'
 card.append(head,grid);panel.append(card)
 for(const [k,name,values,multi] of milk?milkFields:adultFields){
  if(k==='extent'&&!['Fiziološka','Patološka'].includes(v.resorption))continue
  const label=document.createElement(multi?'div':'label')
  label.textContent=name;grid.append(label)
  if(multi){
   label.className='devMulti'
   const row=document.createElement('div');row.className='row';label.append(row)
   for(const item of values){
    const btn=document.createElement('button'),list=v[k]||[],active=list.includes(item)
    btn.textContent=item;pressed(btn,active);btn.classList.toggle('on',active)
    btn.onclick=()=>devSet(k,active?list.filter(x=>x!==item):[...list,item])
    row.append(btn)
   }
  }else{
   const el=document.createElement('select')
   el.id='dev-'+k;el.add(new Option('—',''))
   for(const value of values)el.add(new Option(value,value))
   el.value=v[k]||'';el.onchange=()=>devSet(k,el.value)
   label.append(el)
  }
 }
}
function initDentition(){
 $('region').add(new Option(growthKey,growthKey))
 $('switchMixed').onclick=()=>{
  if(examIdentity.locked||mode()!=='Mlečna')return
  $('dentitionMode').value='Mešana'
  $('dentitionMode').onchange()
 }
 $('growth').onclick=()=>chooseRegion(growthKey)
 $('dentitionMode').onchange=()=>{
  exam.clearChecks();setBrush(-1);updateCaseData()
  select(isMilk(tooth)&&!visibleMilk().includes(tooth)?'':tooth)
  syncReview()
 }
}
function syncDentition(){
 const extended=childMode()||retained().length>0
 if($('checklist').dataset.mode===mode()+extended)return
 $('checklist').dataset.mode=mode()+extended
 sections.splice(13)
 if(extended)sections.push(...growthChecks)
 if(mode()==='Mlečna')sections[13]='Stalni zobje v razvoju'
 for(const i of confirmed)if(i>=sections.length)exam.check(i,false)
 $('checklist').replaceChildren();setupReview()
}
function caseLabel(meta){
 return 'Denticija – '+meta.mode.toLowerCase()+(meta.age!==''?'   ·   Starost ob slikanju (leta) – '+meta.age:'')
}
function growthSymbol(t,ids,r,anatomic=false){
 return toothSvg(t,ids,r,anatomic,childMode())
}
function milkFigure(){
 const slots=visibleMilk()
 if(!slots.length)return
 const cells=slots.map(t=>{
  const r=exam.rows.find(x=>x.t===t),ids=(r?.tags||[]).map(x=>choices.indexOf(x))
  const i=primary.indexOf(t),x=28+i%10*70,y=i<10?8:135
  return growthSymbol(t,ids,r).replace('<svg ','<svg x="'+x+'" y="'+y+'" width="50" height="86" ')+
   '<text x="'+(x+25)+'" y="'+(y+107)+'" fill="#d5b9ff" font-size="20">'+t+'</text>'
 }).join('')
 return ['Mlečni zobje','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 736 258" font-family="sans-serif" text-anchor="middle">'+cells+'</svg>','Vijolične številke označujejo mlečne zobe. Črtkana rumena črta označuje oceno resorpcije.']
}
