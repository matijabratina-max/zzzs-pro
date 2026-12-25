const $=id=>document.getElementById(id)
let tooth='',rows=[]
const teeth='18 17 16 15 14 13 12 11 21 22 23 24 25 26 27 28 48 47 46 45 44 43 42 41 31 32 33 34 35 36 37 38'.split(' ')
const regions=['Splošno','Kakovost posnetka','Alveolarna kost','Maksilarna sinusa','Čeljustna sklepa','Čeljustnici','Zaključek']
const choices=['Brez posebnosti','Manjka','Ni ocenljivo','Sum na karies','Zalivka','Prevleka','Člen mostička','Implantat','Endodontsko zdravljen','Periapikalna sprememba','Izguba kosti','Furkacija','Retiniran','Zaostala korenina','Resorpcija','Fraktura']
const codes=['✓','×','?','K','Z','P','Č','I','E','PA','IK','F','R','KO','RS','FR','✎','S','MK']
const names=[...choices,'Opis','Prekrivanje s sinusom','Prekrivanje z mandibularnim kanalom']
const colors=['#57debd','#ff8186','#c1ccdf','#ff667d','#64bbff','#eeb658','#eeb658','#65d6ea','#ff9671','#ff727c','#e7b554','#f1a652','#bb9cff','#d8a57e','#f192b5','#ff8c8c','#deebff','#b48bfa','#259bcf']
function symbol(t,ids,d){
 const has=i=>ids.includes(i),type=+t[1],multi=type>=6
 const shape=multi?'M8 48C5 33 4 9 9 9S15 36 22 36S29 9 35 9S39 36 36 48':
 type>=4?'M11 48Q9 33 16 13Q18 7 20 19L22 30L26 13Q29 5 31 25L33 48':
 'M12 48Q12 29 20 10Q22 6 24 11Q31 34 32 48'
 const crown=multi?'M8 47C3 52 3 68 9 70Q14 72 22 69Q30 72 35 70C41 68 41 52 36 47Z':
 type===3?'M12 47Q6 58 11 67L22 73L33 67Q38 58 32 47Z':
 'M12 47Q7 56 10 69Q22 72 34 69Q37 56 32 47Z'
 const draw=(d,color,width=2,fill='none')=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+width+'" fill="'+fill+'"/>'
 const line=(i,d,w=3,fill)=>draw(d,colors[i],w,fill)
 const circle=(i,x,y,r,fill='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+colors[i]+'" stroke-width="3" fill="'+fill+'"/>'
 const edge=has(0)?colors[0]:ids.length?'#cfdeec':'#8299af'
 let art=''
 if(!has(1)&&!has(6)){
 if(has(7))art+=line(7,'M13 44L17 13H27L31 44ZM12 45H32M15 37L30 33M15 30L29 26M16 23L28 19',2.6,'#244860')
 else art+=draw(shape+'Z',has(13)?colors[13]:edge,2,has(13)?'#754b39':'#304357')
 if(!has(13))art+=draw(crown,edge,2,has(0)?'#205451':'#41576b')
 if(has(8))art+=line(8,multi?'M10 14L14 40L22 49L30 40L34 14M22 49V56':'M22 14V54',3.5)
 }
 if(has(5))art+=line(5,'M6 48H38V71H6Z',3.5,'#805d28')
 if(has(6))art+=line(6,'M2 57H42M2 64H42',3)+line(6,crown,3,'#765725')+line(6,'M15 53L29 65M29 53L15 65',3)
 if(has(4)&&!d?.[4]?.sides)art+=line(4,'M14 68V59H25V68Z',2,colors[4])
 if(has(3)&&!d?.[3]?.sides)art+=circle(3,31,56,4.7,colors[3])
 art+=surfaceDrawing(t,ids,d)
 if(has(9))art+=circle(9,multi?10:22,10,8)
 if(has(10))art+=line(10,'M2 30H10M34 30H42M4 43V31L1 36M4 31L8 36',2.6)
 if(has(11))art+=line(11,'M16 36L22 26L28 36Z',2.5,'#684721')
 if(has(14))art+=line(14,'M36 22Q22 25 36 33',4)
 if(has(15))art+=line(15,'M9 39L23 43L20 49L35 53',3.5)
 if(has(12))art='<g transform="rotate(-22 22 40) translate(5 8) scale(.8)">'+art+'</g>'+line(12,'M4 72H40',3)
 if(has(1))art+=line(1,has(6)?'M11 14L33 38M33 14L11 38':'M6 17L38 64M38 17L6 64',4)
 if(has(0))art+=line(0,'M14 58L20 64L31 52',3.5)
 if(has(2))art=draw('M14 29C14 14 35 16 30 30Q29 33 22 38V43M22 52V53',colors[2],5)
 if(has(17))art+=line(17,'M1 15Q22 32 43 15',4)
 if(has(18))art+=line(18,'M1 16L43 22M1 22L43 28',3)
 if(has(16))art+=line(16,'M31 13L39 5L42 8L34 16L29 18Z',1.8,'#6b819a')
 return '<svg aria-hidden="true" viewBox="0 0 44 78" stroke-linecap="round" stroke-linejoin="round"><g'+(+t>30?' transform="translate(0 78) scale(1 -1)"':'')+'>'+art+'</g></svg>'
}
function legend(ids){
 return ids.map(i=>'<span style="--ink:'+colors[i]+'">'+symbol(i===18?'46':'16',[i])+'<strong>'+codes[i]+'</strong> '+names[i]+'</span>').join('')
}
$('legend').innerHTML=legend(names.map((_,i)=>i))
for(const t of teeth){
 const b=document.createElement('button')
 b.onclick=()=>select(tooth===t?'':t)
 $('grid').append(b)
}
function paintTooth(b,t,r){
 const ids=(r?.tags||[]).map(name=>choices.indexOf(name)).sort((a,b)=>a-b)
 if(r?.n.trim())ids.push(16)
 if(related(t)?.landmarks?.[t[1]]===course[0])ids.push(+t<30?17:18)
 const key=ids.join(',')
 const extra=JSON.stringify(r?.details||{})
 if(b.dataset.marks===key&&b.dataset.detail===extra)return
 b.dataset.detail=extra
 b.dataset.marks=key
 b.title='Zob '+t+' · '+(ids.map(i=>r&&i<16?detailText(r,names[i]):names[i]).join(', ')||'Brez vnosa')
 b.setAttribute('aria-label',b.title)
 b.innerHTML='<span class="marks">'+ids.map(i=>'<i data-code="'+codes[i]+'" style="color:'+colors[i]+'"></i>').join('')+'</span>'+symbol(t,ids,r?.details)+'<span>'+t+'</span>'
}

const exclusive=new Set(choices.slice(0,3))
for(const name of regions)$('region').add(new Option(['Maksilarna sinusa','Čeljustnici'].includes(name)?name+' · splošna opomba':name,name))
const sinusTags=['Brez posebnosti','Ni ocenljivo','Zadebeljena sluznica','Delna zasenčitev','Popolna zasenčitev','Kupolasta zasenčitev','Nivo tekočine','Prekinitev dna sinusa','Pnevmatizacija','Tujek']
const boneTags=['Brez posebnosti','Ni ocenljivo','Radiolucentna sprememba','Radiopačna sprememba','Mešana sprememba','Skleroza','Osteoliza','Atrofija','Stanjšana kortikala','Prekinitev kortikale','Sum na frakturo','Tujek']
const fields=['Desni maksilarni sinus','Levi maksilarni sinus',...['Zgornja čeljust','Spodnja čeljust'].flatMap(j=>['desno','spredaj','levo'].map(s=>j+' · '+s))]
const part=()=>fields.indexOf(key())
const labels=['Desni sinus','Levi sinus','Zgoraj D','Zgoraj spredaj','Zgoraj L','Spodaj D','Spodaj spredaj','Spodaj L']
const sinus='M165 26 Q211 4 281 24 Q300 32 291 81 Q287 114 258 115 L154 102 Q127 94 130 62 Q132 37 165 26Z'
const upper='M87 101 Q115 115 189 121 L253 127 L253 184 Q162 182 107 164 Q85 155 87 101Z'
const lower='M24 64 Q36 50 48 73 L62 127 Q65 144 78 109 Q90 146 84 177 L104 202 Q165 218 253 216 L253 281 L119 268 Q54 265 42 204Z'
const shapes=[sinus,sinus,upper,'M259 128 Q320 132 381 128 L381 184 Q320 190 259 184Z',upper,lower,'M259 216 Q320 220 381 216 L381 282 Q320 299 259 282Z',lower]
const points=[[211,68],[429,68],[176,151],[320,155],[464,151],[176,242],[320,251],[464,242]]
const activeArea=i=>{ $('region').value=fields[i];select('') }
for(const name of fields)$('region').add(new Option(name,name))
let previousArea=0
function view(area){
 $('anatomy').hidden=!area;$('dentition').hidden=area
 for(const [id,on] of [['teethTab',!area],['areaTab',area]]){
 $(id).classList.toggle('on',on);$(id).setAttribute('aria-pressed',String(on))
 }
}
$('areaTab').onclick=()=>activeArea(previousArea)
$('teethTab').onclick=()=>{$('region').selectedIndex=0;select('')}
function areaLabels(){
 const areas=fields.map(k=>rows.find(r=>r.key===k))
 $('areaCount').textContent=areas.filter(Boolean).length+' / 8 z zapisom'
 areas.forEach((r,i)=>{
 const btn=$('area'+i),svg=$('shape'+i)
 const state=!r?'empty':r.tags.includes('Brez posebnosti')?'normal':r.tags.includes('Ni ocenljivo')?'unknown':'finding'
 const sign={empty:'–',normal:'✓',unknown:'?',finding:'●'}[state]
 const current=part()===i
 for(const el of [btn,svg]){
 el.dataset.state=state;el.classList.toggle('current',current)
 el.setAttribute('aria-pressed',String(current))
 el.setAttribute('aria-label',fields[i]+' · '+(r?.tags.join(', ')|| (r?'Opis':'Brez vnosa')))
 }
 const marked=[8,7,6,5,4].filter(n=>r?.landmarks?.[n]===course[0]).map(n=>(i<2?i+1:jawSide(i))+''+n)
 $('sign'+i).textContent=marked.length?marked.join(' '):sign
 $('sign'+i).style.fontSize=marked.length>3?'12px':''
 btn.lastChild.textContent=[r?.tags.join(' · '),...(r&&i>=2?structures(r).map(v=>v.startsWith('Foramen')?'FM':'Kanal'):[]),marked.length?'Prekrivanje '+marked.join(', '):i<2&&r&&structures(r).length?'Korenine':''].filter(Boolean).join(' · ')||(r?'Opis':'Brez vnosa')
 })
}
fields.forEach((name,i)=>{
 const svg=$('map'),[x,y]=points[i],mirror=[1,4,7].includes(i)?'translate(640 0) scale(-1 1)':''
 svg.insertAdjacentHTML('beforeend','<g tabindex="0" role="button" id="shape'+i+'"><path transform="'+mirror+'" d="'+shapes[i]+'"/><text x="'+x+'" y="'+(y-1)+'">'+labels[i]+'</text><text x="'+x+'" y="'+(y+19)+'" id="sign'+i+'"></text></g>')
 const btn=document.createElement('button')
 btn.id='area'+i
 btn.innerHTML='<span>'+labels[i]+'</span><small></small>'
 $('areaButtons').append(btn)
 btn.onclick=$('shape'+i).onclick=()=>activeArea(i)
 $('shape'+i).onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activeArea(i)}}
})
function printAreas(box){
 if(!rows.some(r=>fields.includes(r.key)))return
 const diagram=document.createElement('div')
 diagram.className='diagram'
 const svg=$('map').cloneNode(true)
 svg.removeAttribute('id')
 svg.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'))
 svg.querySelectorAll('g').forEach(n=>{n.classList.remove('current');n.removeAttribute('tabindex')})
 diagram.append('Maksilarna sinusa in čeljustni kosti',svg,$('mapKey').textContent)
 box.append(diagram)
}

function key(){return tooth||$('region').value}
function record(){return rows.find(r=>r.key===key())}
function select(t){
 tooth=t
 const i=part()
 if(i>=0)previousArea=i;else if(t&&fields.includes($('region').value))$('region').selectedIndex=0
 view(i>=0)
 $('selected').textContent=i>=0?fields[i]:t?'Zob '+t:'Splošni pregled'
 $('regions').hidden=!!t||i>=0
 $('prev').hidden=$('next').hidden=!t&&i<0
 $('general').classList.toggle('on',!t)
 $('note').value=record()?.n||''
 $('noteLabel').textContent=t?'Opis za zob '+t:'Opis · '+key()
 render()
 if(t&&$('grid').scrollWidth>$('scroll').clientWidth){
 const b=$('grid').children[teeth.indexOf(t)],wrap=$('scroll')
 const delta=b.getBoundingClientRect().left-wrap.getBoundingClientRect().left
 if(delta<0||delta+b.offsetWidth>wrap.clientWidth)wrap.scrollLeft+=delta-wrap.clientWidth/2
 }
}
function badges(){
 let seen=new Set(rows.filter(r=>r.t).map(r=>r.t))
 for(const t of teeth)if(related(t)?.landmarks?.[t[1]])seen.add(t)
 $('amount').textContent=seen.size+' / 32 z zapisom'
 ;[...$('grid').children].forEach((b,i)=>{
 let t=teeth[i]
 paintTooth(b,t,rows.find(r=>r.t===t))
 b.classList.toggle('on',tooth===t)
 b.setAttribute('aria-pressed',String(tooth===t))
 b.classList.toggle('marked',seen.has(t))
 b.classList.toggle('normal',rows.some(r=>r.key===t&&r.tags?.includes('Brez posebnosti')))
 })
}
$('general').onclick=$('region').onchange=()=>select('')
$('prev').onclick=()=>part()>=0?activeArea((part()+7)%8):select(teeth[(teeth.indexOf(tooth)+31)%32])
$('next').onclick=()=>part()>=0?activeArea((part()+1)%8):select(teeth[(teeth.indexOf(tooth)+1)%32])
function update(tags,landmarks=record()?.landmarks||{}){
 const n=$('note').value,old=record()
 if(!n.trim()&&!tags.length&&!Object.keys(landmarks).length){if(old)rows.splice(rows.indexOf(old),1)}
 else if(old){
  if(old.details)for(const id in old.details)if(!tags.includes(choices[id]))delete old.details[id]
  Object.assign(old,{tags,n,landmarks})
 }
 else rows.push({key:key(),t:tooth,n,tags,landmarks})
 render()
}
$('note').oninput=()=>{
 const r=record(),n=$('note').value
 // Only the first or last nonblank character changes chart markers.
 if(!r||Boolean(r.n.trim())!==Boolean(n.trim()))return update(r?.tags||[])
 r.n=n
 const i=rows.indexOf(r)
 setEntryText($('list').children[i].firstChild,desc(r,i))
 invalidateReport()
}
$('erase').onclick=()=>{if(record()&&confirm('Počistim vnos za '+key()+'?')){$('note').value='';update([],{})}}
function options(){
 let active=record()?.tags||[]
 $('options').replaceChildren()
 let list=part()>=0?(part()<2?sinusTags:boneTags):tooth?choices:key()==='Kakovost posnetka'?['Ustrezna','Omejena','Neustrezna']:key()==='Zaključek'?[]:['Brez posebnosti','Ni ocenljivo']
 for(const name of list){
 let btn=document.createElement('button');btn.textContent=name
 let checked=active.includes(name);btn.setAttribute('aria-pressed',String(checked))
 if(tooth){
 let i=choices.indexOf(name)
 btn.dataset.code=codes[i]
 btn.style.setProperty('--ink',colors[i])
 }
 if(checked)btn.className='on'
 btn.onclick=()=>{
 let tags=checked?active.filter(v=>v!==name):(!tooth&&part()<0)||exclusive.has(name)?[name]:[...active.filter(v=>!exclusive.has(v)),name]
 if(!checked&&name==='Manjka'&&active.includes('Člen mostička'))tags.push('Člen mostička')
 if(!checked&&name==='Člen mostička'&&active.includes('Manjka'))tags.unshift('Manjka')
 if(!checked&&part()>=0&&part()<2&&['Delna zasenčitev','Popolna zasenčitev'].includes(name))tags=tags.filter(v=>v===name||!['Delna zasenčitev','Popolna zasenčitev'].includes(v))
 if(tooth&&Object.keys(record()?.details||{}).some(id=>!tags.includes(choices[id]))&&!confirm('Odstranim tudi podrobnosti opuščene ugotovitve?'))return
 if(tooth&&tags.some(v=>['Manjka','Člen mostička','Implantat'].includes(v))&&related(tooth)?.landmarks?.[tooth[1]]){
 if(!confirm('S tem statusom se odstrani zapis o razmerju korenin za zob '+tooth+'. Nadaljujem?'))return
 saveRelation(tooth,'')
 }
 update(tags)
 }
 $('options').append(btn)
 }
 $('saved').textContent=record()?'Vpisano v izvid':'Brez vnosa'
 $('erase').hidden=!record()
}
function desc(r,i){
 let name=r.t?'Zob '+r.t:r.key
 let detail=[r.t?r.tags.map(tag=>detailText(r,tag)).join(', '):r.tags?.join(', '),...structures(r),r.n?.trim()].filter(Boolean).join(' — ')
 return (i+1)+'. '+name+' · '+detail
}
let reportState=''
function invalidateReport(){
 reportState=JSON.stringify(rows)
 refreshProse()
 $('report').replaceChildren()
 $('hint').textContent=''
 if(window.invalidatePDF)window.invalidatePDF()
}
function setEntryText(btn,value){
 if(btn.firstChild)btn.firstChild.data=value
 else btn.textContent=value
}
function makeEntry(){
 const el=document.createElement('div')
 el.className='entry'
 const btn=document.createElement('button'),del=document.createElement('button')
 btn.className='record'
 btn.onclick=()=>{
  const r=rows[el.index]
  if(!r.t)$('region').value=r.key
  select(r.t)
  $('formBox').scrollIntoView({block:'nearest'})
 }
 del.textContent='×'
 del.onclick=()=>{
  const i=el.index
  if(confirm('Izbrišem zapis '+(i+1)+'?')){rows.splice(i,1);select(tooth)}
 }
 el.append(btn,del)
 return el
}
function render(){
 badges();areaLabels();options();landmarks();overlapEditor();renderDetails()
 if(reportState===JSON.stringify(rows))return
 invalidateReport()
 const list=$('list')
 $('count').textContent=rows.length
 if(!rows.length){
  list.innerHTML='<p>Izberi zob ali področje. Vsak vnos se sproti doda v izvid.</p>'
  return
 }
 if(list.firstChild?.nodeName==='P')list.replaceChildren()
 while(list.children.length>rows.length)list.lastChild.remove()
 rows.forEach((r,i)=>{
  let el=list.children[i]
  if(!el){
   el=makeEntry()
   el.index=i
   el.lastChild.setAttribute('aria-label','Izbriši zapis '+(i+1))
   list.append(el)
  }
  const value=desc(r,i)
  if(el.firstChild.textContent!==value)setEntryText(el.firstChild,value)
 })
}
$('newCase').onclick=()=>{
 if((rows.length||written)&&!confirm('Izbrišem vse vnose in začnem nov pregled?'))return
 written=false;useProse(true);sourceVersion='';$('draft').value='';rows=[];previousArea=0;$('region').selectedIndex=0;select('');refreshProse();window.scrollTo(0,0)
}
function summary(){return ['RTG · ROČNI PREGLED',new Date().toLocaleDateString('sl-SI'),'',...exportLines()].join('\n')}
function ready(){if(!rows.length&&!(textMode&&written)){alert('Dodaj vsaj en zapis.');return false}return canExport()}
$('copy').onclick=async()=>{
 if(!ready())return
 try{await navigator.clipboard.writeText(summary());$('hint').textContent='Izvid kopiran.';setTimeout(()=>$('hint').textContent='',2400)}
 catch{prompt('Kopiraj besedilo',summary())}
}
$('printBtn').onclick=()=>{if(ready())window.print()}
window.onbeforeprint=()=>{
 const box=$('report')
 if(textMode&&written&&sourceVersion!==reportState){box.textContent='Pred tiskanjem preveri spremenjene vnose.';return}
 box.textContent=summary()
 printAreas(box)
 printLandmarks(box)
 if(!rows.some(r=>r.t)&&!teeth.some(t=>related(t)?.landmarks?.[t[1]]===course[0]))return
 const chart=$('grid').cloneNode(true)
 chart.id='printed'
 const used=new Set()
 for(const b of chart.children){
 b.dataset.marks.split(',').filter(Boolean).forEach(n=>used.add(Number(n)))
 b.classList.remove('on')
 }
 const key=document.createElement('div')
 key.className='legend'
 key.innerHTML=legend([...used].sort((a,b)=>a-b))
 box.append(chart,key)
}
setupProse()
select('')
$('compact').onclick=()=>{
 const small=$('scroll').classList.toggle('small')
 $('compact').setAttribute('aria-pressed',String(small))
 $('compact').textContent=small?'Povečaj shemo':'Celotna shema'
}
