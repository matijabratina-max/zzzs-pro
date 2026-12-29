// Tooth identity never changes when the display mode changes.
const primary='55 54 53 52 51 61 62 63 64 65 85 84 83 82 81 71 72 73 74 75'.split(' ')
const isMilk=t=>primary.includes(t)
const upperArch=t=>'1256'.includes(t[0])
const patientRight=t=>'1458'.includes(t[0])
const molar=t=>+t[1]>=(isMilk(t)?4:6)
const partner=t=>!t||+t[1]>5?'':String(+t+(isMilk(t)?-40:40))
const mode=()=>$('dentitionMode').value
const childMode=()=>mode()!=='Stalna'
const retained=()=>primary.filter(t=>rows.some(r=>r.t===t))
const visibleMilk=()=>childMode()?primary:retained()
const activeTeeth=()=>[...teeth,...visibleMilk()]
const growthKey='Razvojne nepravilnosti'
const anomalies=['Sum na hipodontijo','Nadštevilčni zob','Meziodens','Sum na odontom','Motnja izraščanja podočnika','Resorpcija korenine sosednjega zoba','Asimetrija razvoja','Asimetrija izraščanja','Prostorsko nesorazmerje']
const growthChecks=['Mlečni zobje','Zobni zametki','Razvoj korenin','Resorpcija mlečnih zob','Izraščanje in razvojne nepravilnosti']
const milkFields=[
 ['presence','Status',['Prisoten','Perzistentni mlečni zob','Izpadel','Prezgodnja izguba','Ni ocenljivo']],
 ['resorption','Resorpcija korenin',['Brez vidne resorpcije','Fiziološka','Patološka','Ni ocenljivo']],
 ['extent','Ocenjeni obseg resorpcije',[...Array.from({length:20},(_,i)=>(i+1)*5+' %'),'Ni ocenljivo']],
 ['pulp','Zdravljenje pulpe',['Pulpotomija','Pulpektomija']],
 ['findings','Dodatne ugotovitve',['Infraokluzija','Sum na ankilozo','Interradikularna radiolucenca','Kovinska pediatrična prevleka'],true]
]
const adultFields=[
 ['bud','Zametek',['Viden','Ni viden','Ni ocenljivo']],
 ['crown','Razvoj krone',['Delno formirana','V celoti formirana','Ni ocenljivo']],
 ['root','Razvoj korenine',['Začetek razvoja','⅓','½','⅔','Dokončan','Ni ocenljivo']],
 ['apex','Apeks',['Odprt','Delno zaprt','Zaprt','Ni ocenljivo']],
 ['eruption','Izraščanje',['Neizrasel','Delno izrasel','Izrasel','Ni ocenljivo']],
 ['direction','Smer izraščanja',['Pravilna','Mezialna','Distalna','Horizontalna','Druga','Ni ocenljivo']],
 ['position','Položaj',['Ektopičen','Retiniran','Transpozicija','Ni ocenljivo']],
 ['findings','Razvojne posebnosti',['Sum na agenezijo','Sum na hipodontijo','Motnja izraščanja podočnika','Resorpcija korenine sosednjega zoba'],true]
]
function hasDevelopment(dev){
 return !!dev&&Object.values(dev).some(value=>value?.length)
}
function devText(r){
 if(!r.dev)return ''
 const v=r.dev,out=[]
 for(const [k,name] of isMilk(r.t)?milkFields:adultFields){
  const value=v[k]
  if(!value)continue
  if(k==='findings'){out.push(...value);continue}
  if(k==='bud'){out.push(value==='Ni ocenljivo'?'Zametka ni mogoče oceniti':'Zametek '+(value==='Viden'?'je viden':'ni viden'));continue}
  if(value==='Ni ocenljivo'){out.push(name+' – ni ocenljivo');continue}
  if(k==='root'){
   const description={'⅓':'razvita je približno tretjina korenine','½':'razvita je približno polovica korenine','⅔':'razviti sta približno dve tretjini korenine','Začetek razvoja':'začetni razvoj korenine','Dokončan':'razvoj korenine je zaključen'}
   out.push(description[value]);continue
  }
  if(k==='presence'||k==='pulp'||k==='eruption'||k==='position'){out.push(value==='Perzistentni mlečni zob'?'perzistenten':value);continue}
  if(k==='resorption'){out.push(value==='Brez vidne resorpcije'?'brez vidne resorpcije korenin':value+' resorpcija korenin');continue}
  if(k==='extent'){out.push('ocenjeni obseg resorpcije '+value);continue}
  if(k==='crown'){out.push(value+' krona');continue}
  if(k==='apex'){out.push(value+' apeks');continue}
  out.push(name+' – '+value.toLowerCase())
 }
 return out.filter(Boolean).map(x=>x[0].toLowerCase()+x.slice(1)).join(', ')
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
 const problem=newDevelopmentError(tooth,r?.tags||[],v,r)
 if(problem){
  $('conflict').textContent='Zob '+tooth+' · '+problem
  renderDevelopment(true)
  return
 }
 if(!r&&hasDevelopment(v))rows.push({key:tooth,t:tooth,tags:[],n:'',landmarks:{},dev:v})
 else if(r){
  if(hasDevelopment(v))r.dev=v
  else delete r.dev
 }
 update(record()?.tags||[])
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
 panel.dataset.state=sig;panel.hidden=!tooth
 panel.replaceChildren()
 if(!tooth)return
 if(pair){
  const btn=document.createElement('button')
  btn.id='partner';btn.textContent=milk?'Stalni naslednik '+pair:'Mlečni zob '+pair
  btn.onclick=()=>select(partner(tooth));panel.append(btn)
 }
 const card=document.createElement('details'),head=document.createElement('summary')
 card.open=milk||childMode()||!!record()?.dev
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
 $('growth').onclick=()=>chooseRegion(growthKey)
 $('dentitionMode').onchange=()=>{
  confirmed.clear();setBrush(-1);updateCaseData()
  select(isMilk(tooth)&&!visibleMilk().includes(tooth)?'':tooth)
  syncReview()
 }
}
function milkChart(byTooth){
 const ids=visibleMilk(),grid=$('milkGrid')
 $('milkBox').hidden=!ids.length
 if(grid.dataset.ids!==ids.join()){
  grid.replaceChildren()
  grid.dataset.ids=ids.join()
  for(const t of ids){
   const b=document.createElement('button');b.dataset.tooth=t
   b.onclick=()=>gridClick(t)
   grid.append(b)
  }
 }
 ids.forEach((t,i)=>{
  const b=grid.children[i],r=byTooth.get(t)
  paintTooth(b,t,r,null);pressed(b,tooth===t)
  b.classList.toggle('on',tooth===t);b.classList.toggle('marked',!!r)
 })
 putText($('milkCount'),ids.filter(t=>byTooth.get(t)?.tags.length||byTooth.get(t)?.dev).length+' / '+ids.length+' z oceno')
 putText($('permTitle'),childMode()?'Stalni zobje in zametki':'Stalni zobje')
 $('milkGrid').classList.toggle('short',!childMode())
}
function syncDentition(){
 const extended=childMode()||retained().length>0
 if($('checklist').dataset.mode===mode()+extended)return
 $('checklist').dataset.mode=mode()+extended
 sections.splice(13)
 if(extended)sections.push(...growthChecks)
 if(mode()==='Mlečna')sections[13]='Stalni zobje v razvoju'
 for(const i of confirmed)if(i>=sections.length)confirmed.delete(i)
 $('checklist').replaceChildren();setupReview()
}
// The same rules guard edits and validate previously saved examinations.
function developmentErrors(t,tags,v={}){
 const errors=[]
 const absent=['Izpadel','Prezgodnja izguba'].includes(v.presence)
 const err=s=>errors.push(s)
 if(tags.includes('Manjka')&&isMilk(t)&&(v.pulp||v.findings||v.resorption))err('Preveri podrobnosti pri manjkajočem mlečnem zobu.')
 if(v.bud==='Ni viden'&&related(t)?.landmarks?.[t[1]])err('Zametek ni viden, vnesen pa je odnos korenin.')
 if(v.bud==='Viden'&&v.eruption==='Izrasel')err('Preveri hkratno izbiro zametka in izraslega zoba.')
 if(absent&&(tags.some(x=>x!=='Manjka')||v.resorption||v.pulp||v.findings))err('Preveri ugotovitve pri odsotnem mlečnem zobu.')
 if(tags.includes('Manjka')&&['Prisoten','Perzistentni mlečni zob'].includes(v.presence))err('Zob je označen kot prisoten in manjkajoč.')
 if(v.bud==='Ni viden'&&(v.crown||v.root||v.apex||v.eruption||v.direction||v.position||tags.some(x=>!['Ni ocenljivo','Manjka'].includes(x))))err('Zametek ni viden. Preveri razvojne in zobne vnose.')
 if(tags.includes('Manjka')&&(v.bud==='Viden'||v.eruption))err('Preveri hkratno oznako »Manjka« in razvoj zoba.')
 if(v.bud==='Viden'&&v.findings?.includes('Sum na agenezijo'))err('Vidni zametek in sum na agenezijo sta v neskladju.')
 if(v.eruption==='Izrasel'&&(v.position==='Retiniran'||tags.includes('Retiniran')))err('Preveri izraščanje in retencijo.')
 return errors
}
function newDevelopmentError(t,tags,dev,previous){
 if(!dev)return ''
 const next=developmentErrors(t,tags,dev)
 if(!next.length)return ''
 const old=previous?.dev?developmentErrors(t,previous.tags,previous.dev):[]
 return next.find(message=>!old.includes(message))||''
}
function devWarnings(r,errors,warn){
 const v=r.dev||{},t=r.t
 for(const message of developmentErrors(t,r.tags,v))errors.push('Zob '+t+' · '+message)
 if(v.root&&['⅓','⅔','½','Začetek razvoja'].includes(v.root)&&v.apex==='Zaprt')warn.push('Zob '+t+' · preveri stopnjo razvoja korenine in zaprt apeks.')
 if(v.presence==='Perzistentni mlečni zob'&&r.tags.includes('Brez posebnosti'))warn.push('Zob '+t+' · preveri splošno oceno perzistentnega zoba.')
}
function caseLabel(meta){
 return 'Denticija – '+meta.mode.toLowerCase()+(meta.age!==''?'   ·   Starost ob slikanju (leta) – '+meta.age:'')
}
function growthSymbol(t,ids,r,anatomic=false){
 const v=r?.dev||{},milk=isMilk(t)
 let art=symbol(t,ids,r?.details,anatomic)
 const frame=body=>'<svg aria-hidden="true" viewBox="0 0 44 78">'+body+'</svg>'
 const mark=(s,c)=>frame('<text x="22" y="46" font-family="sans-serif" font-size="23" text-anchor="middle" fill="'+c+'">'+s+'</text>')
 if(!milk&&childMode()&&!r)return frame('<rect x="4" y="6" width="36" height="66" rx="18" stroke="#90adcb" stroke-dasharray="4 4" stroke-width="1.7" fill="#192d42" fill-opacity=".72"/>')
 if(['Izpadel','Prezgodnja izguba'].includes(v.presence))return mark('×','#ffaaa2')
 if(v.bud==='Ni viden')return mark('NV','#e5bc7b')
 if(v.bud==='Ni ocenljivo'&&!v.eruption&&!ids.length)return mark('?','#ccbaff')
 if(milk){
  art=art.replace('#304357','#554972').replace('#41576b','#736595')
  if(v.findings?.includes('Kovinska pediatrična prevleka'))art=art.replace('</g></svg>','<path d="M7 48H37V68Q21 74 7 68Z" fill="#b9c9e6" fill-opacity=".72" stroke="#fefefe" stroke-width="2"/></g></svg>')
  if(v.extent&&v.extent!=='Ni ocenljivo'&&!ids.includes(1)){
   const h=7+parseInt(v.extent)*.38
   art=art.replace('</g></svg>','<path d="M3 '+h+'H41" stroke="#ffc783" stroke-width="3" stroke-dasharray="3 4"/></g></svg>')
  }
 }else if(v.bud==='Viden'||v.eruption==='Neizrasel'||v.crown||v.root){
  const level=({'Začetek razvoja':.1,'⅓':.33,'½':.5,'⅔':.67,'Dokončan':1})[v.root]
  if(level!==undefined&&!ids.length){
   const apical=45-36*level
   art=art.replace(/<g([^>]*)>.*<\/g>/,'<g$1><path d="M10 48L15 '+apical+'M34 48L29 '+apical+'" fill="none" stroke="#8ac4e8" stroke-width="4"/><path d="M10 48Q3 68 13 70H31Q41 68 34 48Z" fill="#b3d4e5" stroke="#def3fc"/></g>')
  }
  art=art.replace('</svg>','<rect x="2" y="2" width="40" height="74" rx="18" stroke="#6fcdf3" stroke-width="1.8" stroke-dasharray="4 3" fill="none"/></svg>')
 }
 return art
}
function milkFigure(){
 const slots=visibleMilk()
 if(!slots.length)return
 const cells=slots.map(t=>{
  const r=rows.find(x=>x.t===t),ids=(r?.tags||[]).map(x=>choices.indexOf(x))
  const i=primary.indexOf(t),x=28+i%10*70,y=i<10?8:135
  return growthSymbol(t,ids,r).replace('<svg ','<svg x="'+x+'" y="'+y+'" width="50" height="86" ')+
   '<text x="'+(x+25)+'" y="'+(y+107)+'" fill="#d5b9ff" font-size="20">'+t+'</text>'
 }).join('')
 return ['Mlečni zobje','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 736 258" font-family="sans-serif" text-anchor="middle">'+cells+'</svg>','Vijolične številke označujejo mlečne zobe. Črtkana rumena črta označuje oceno resorpcije.']
}
