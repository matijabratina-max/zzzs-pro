const $=id=>document.getElementById(id)
let tooth='',rows=[]
const teeth='18 17 16 15 14 13 12 11 21 22 23 24 25 26 27 28 48 47 46 45 44 43 42 41 31 32 33 34 35 36 37 38'.split(' ')
const regions=['Splošno','Kakovost posnetka','Alveolarna kost','Maksilarna sinusa','Čeljustna sklepa','Čeljustnici','Zaključek']
const choices=['Brez posebnosti','Manjka','Ni ocenljivo','Sum na karies','Zalivka','Prevleka','Člen mostička','Implantat','Endodontsko zdravljen','Periapikalna sprememba','Izguba kosti','Furkacija','Retiniran','Zaostala korenina','Resorpcija','Fraktura','Mineralizirane obloge']
const codes=['✓','×','?','K','Z','P','Č','I','E','PA','IK','F','R','KO','RS','FR','MO','✎','S','MK']
const names=[...choices,'Opis','Prekrivanje s sinusom','Prekrivanje z mandibularnim kanalom']
const colors=['#57debd','#ff8186','#c1ccdf','#ff667d','#64bbff','#eeb658','#eeb658','#65d6ea','#ff9671','#ff727c','#e7b554','#f1a652','#bb9cff','#d8a57e','#f192b5','#ff8c8c','#d7ec75','#deebff','#b48bfa','#259bcf']
function symbol(t,ids,d,anatomic=false){
 const has=i=>ids.includes(i),type=+t[1],multi=molar(t)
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
 if(anatomic&&![7,13,5].some(has)){
  const enamel=multi?'M8 53 Q5 68 13 66 L16 61 Q20 66 25 62 L29 66 Q37 68 36 52':'M13 52 Q13 62 17 64 L22 67 L27 64 Q31 61 31 52'
  art+=draw(enamel,'#e1ebee',1.25)
  if(!has(8))art+=draw(multi?'M10 15Q12 36 17 45H27Q32 37 34 15Q34 42 30 55L25 52L22 56L17 52L14 56Z':type>=4?'M16 19L22 45L28 19L26 48L27 57L22 54L17 57L18 46Z':'M21 15Q23 40 27 54L22 60L17 54Z','none',0,'#506b81')
 }
 if(has(8))art+=canalDrawing(t,d?.[8])
 }
 if(has(5))art+=line(5,'M6 48H38V71H6Z',3.5,'#805d28')
 if(has(6))art+=line(6,'M2 57H42M2 64H42',3)+line(6,crown,3,'#765725')+line(6,'M15 53L29 65M29 53L15 65',3)
 if(has(4)&&!d?.[4]?.sides)art+=line(4,'M14 68V59H25V68Z',2,colors[4])
 if(has(3)&&!d?.[3]?.sides)art+=circle(3,31,56,4.7,colors[3])
 art+=surfaceDrawing(t,ids,d)
 if(has(9)){
  const roots=d?.[9]?.roots||[]
  const offset=patientRight(t)?12:-12
  const site=k=>k.startsWith('Mezio')||k==='Mezialna'?22+offset:k.startsWith('Disto')||k==='Distalna'?22-offset:!multi&&k==='Bukalna'?16:!multi&&['Lingvalna','Palatinalna'].includes(k)?28:22
  const points=roots.length?[...new Set(roots.map(site))]:[22]
  for(const x of points)art+=circle(9,x,10,points.length>1?5:7)
 }
 if(has(7))for(const side of ['mes','dist']){
  const value=d?.[7]?.[side]
  if(!value)continue
  const right=(side==='mes')===patientRight(t)
  const y=45-31*(['0 mm',...mm,'> 10 mm'].indexOf(value)/21)
  if(value==='Ni ocenljivo')art+='<text x="'+(right?38:6)+'" y="34" fill="#ffd28a" font-size="11" text-anchor="middle">?</text>'
  else art+=draw('M'+(right?30:1)+' '+y+'h13','#ffcd7a',2.4)
 }
 if(has(10))art+=crestDrawing(t,d?.[10])
 if(has(11))art+=line(11,'M16 36L22 26L28 36Z',2.5,'#684721')
 if(has(14))art+=line(14,'M36 22Q22 25 36 33',4)
 if(has(15))art+=line(15,'M9 39L23 43L20 49L35 53',3.5)
 if(has(12)){
  const angle=d?.[12]?.angle,sign=patientRight(t)?-1:1
  const degrees=({Vertikalna:0,Mezioangularna:sign*35,Distoangularna:-sign*35,Horizontalna:sign*90,Invertirana:180})[angle]
  const scale=degrees===undefined?0.75:Math.abs(degrees)===90?.51:degrees%180?.62:.8
  art='<g transform="translate(22 39) rotate('+(degrees??0)+') scale('+scale+') translate(-22 -39)">'+art+'</g>'+line(12,'M4 72H40',3)
 }
 if(has(1))art+=line(1,has(6)?'M11 14L33 38M33 14L11 38':'M6 17L38 64M38 17L6 64',4)
 if(has(0))art+=line(0,'M14 58L20 64L31 52',3.5)
 if(has(2))art=draw('M14 29C14 14 35 16 30 30Q29 33 22 38V43M22 52V53',colors[2],5)
 if(has(18))art+=line(18,'M1 15Q22 32 43 15',4)
 if(has(19))art+=line(19,'M1 16L43 22M1 22L43 28',3)
 if(has(16)){
  const location=d?.[16]?.location
  if(!location?.length)art+=circle(16,22,47,3,colors[16])
  for(const side of location||[]){
   const right=(side==='Mezialno')===patientRight(t)
   art+=line(16,right?'M35 42L41 49H35Z':'M9 42L3 49H9Z',1.6,colors[16])
  }
 }
 if(has(17))art+=line(17,'M31 13L39 5L42 8L34 16L29 18Z',1.8,'#6b819a')
 return '<svg aria-hidden="true" viewBox="0 0 44 78" stroke-linecap="round" stroke-linejoin="round"><g'+(!upperArch(t)?' transform="translate(0 78) scale(1 -1)"':'')+'>'+art+'</g></svg>'
}
function legend(ids){
 return ids.map(i=>'<span style="--ink:'+colors[i]+'">'+symbol(i===19?'46':'16',[i])+'<strong>'+codes[i]+'</strong> '+names[i]+'</span>').join('')
}
$('legend').innerHTML=legend(names.map((_,i)=>i))
for(const t of teeth){
 const b=document.createElement('button')
 b.dataset.tooth=t
 b.onclick=()=>gridClick(t)
 $('grid').append(b)
}
function chartMarks(t,r,relation){
 const ids=(r?.tags||[]).map(name=>choices.indexOf(name)).sort((a,b)=>a-b)
 if(r?.n.trim())ids.push(17)
 if(relation===course[0])ids.push(upperArch(t)?18:19)
 return ids
}
function paintTooth(b,t,r,relation=related(t)?.landmarks?.[t[1]]){
 const ids=chartMarks(t,r,relation)
 const key=ids.join(',')
 const extra=JSON.stringify([r?.details,r?.dev,mode()])
 if(b.dataset.marks===key&&b.dataset.detail===extra)return
 b.dataset.detail=extra
 b.dataset.marks=key
 b.title='Zob '+t+' · '+(ids.map(i=>r&&i<choices.length?detailText(r,names[i]):names[i]).join(', ')||(r?.dev?'Razvoj':'Brez vnosa'))+(r?.dev?' · '+devText(r):'')
 b.setAttribute('aria-label',b.title)
 b.innerHTML='<span class="marks">'+ids.map(i=>'<i data-code="'+codes[i]+(i===8&&r?.details?.[8]?.channels?.length?r.details[8].channels.length:'')+'" style="color:'+colors[i]+'"></i>').join('')+'</span>'+growthSymbol(t,ids,r)+'<span>'+t+'</span>'
}

const exclusive=new Set(choices.slice(0,3))
for(const name of regions)$('region').add(new Option(['Maksilarna sinusa','Čeljustnici'].includes(name)?name+' · splošna opomba':name,name))
const sinusTags=['Brez posebnosti','Ni ocenljivo','Zadebeljena sluznica','Delna zasenčitev','Popolna zasenčitev','Kupolasta zasenčitev','Nivo tekočine','Prekinitev dna sinusa','Pnevmatizacija','Tujek']
const boneTags=['Brez posebnosti','Ni ocenljivo','Radiolucentna sprememba','Radiopačna sprememba','Mešana sprememba','Skleroza','Osteoliza','Atrofija','Stanjšana kortikala','Prekinitev kortikale','Sum na frakturo','Tujek']
const fields=['Desni maksilarni sinus','Levi maksilarni sinus',...['Zgornja čeljust','Spodnja čeljust'].flatMap(j=>['desno','spredaj','levo'].map(s=>j+' · '+s))]
const part=()=>fields.indexOf(key())
const labels=['Desni sinus','Levi sinus','Zgoraj D','Zgoraj spredaj','Zgoraj L','Spodaj D','Spodaj spredaj','Spodaj L']
const sinus='M129 38 C156 20 192 14 223 18 Q255 20 276 34 C289 44 282 63 279 80 Q277 110 252 111 C236 110 230 104 212 109 C186 117 168 103 151 97 Q135 94 127 72 Q116 50 129 38Z'
const upper='M100 90 Q145 100 177 112 C207 127 214 108 249 119 L250 183 Q182 181 118 160 Q97 152 98 126Z'
const lower='M22 76 C0 46 58 38 55 65 C50 83 48 106 62 111 C76 115 81 86 87 88 Q92 94 85 123 Q79 171 106 187 C143 202 201 212 250 213 L250 283 C181 277 105 263 70 242 Q39 227 34 191 Q27 154 30 117 Q31 88 22 76Z'
const shapes=[sinus,sinus,upper,'M255 118 Q280 126 320 116 Q360 126 385 118 L385 183 Q320 192 255 183Z',upper,lower,'M255 213 Q320 218 385 213 L385 284 Q320 301 255 284Z',lower]
const points=[[205,60],[435,60],[176,141],[320,146],[464,141],[172,235],[320,247],[468,235]]
function regionArt(i,r,mirror){
 const line=sketchPath,tags=r?.tags||[],accent='#ffd18c',edge='#95b8cb'
 let art=''
 if(i<2){
  art=line('M129 50 Q175 13 245 28 M135 76 Q145 92 176 98 T214 102 Q228 98 247 104 T273 82',edge,1.6,'none',.68)
  const sites=new Set(Object.values(r?.sinusSites||{}).flat())
  if(tags.includes('Zadebeljena sluznica')){
   const walls={'ob dnu':'M157 92 Q188 109 211 102 Q226 97 247 104 Q262 107 271 93','zgoraj':'M144 37 Q202 10 265 35',lateralno:'M131 44 Q123 66 145 87',medialno:'M273 43 Q280 52 271 84'}
   const zones=r?.sinusSites?.['Zadebeljena sluznica']||[]
   for(const zone of zones)if(walls[zone])art+=line(walls[zone],accent,5)
  }
  if(r?.sinusSites?.['Kupolasta zasenčitev']?.includes('ob dnu'))art+=line('M168 102 Q187 76 203 110',accent,2,'#705440')
  if(tags.includes('Nivo tekočine'))art+=line('M149 91 H272 Q263 119 229 106 Q203 115 178 106Z','none',0,accent,.32)+line('M149 91 H272',accent,2)
  if(tags.includes('Popolna zasenčitev'))art+=line(sinus,'none',0,accent,.24)
  for(const [zone,x,y] of [['zgoraj',207,30],['ob dnu',206,102],['lateralno',138,61],['medialno',267,61],['centralno',206,88]]){
   if(sites.has(zone))art+='<circle cx="'+x+'" cy="'+y+'" r="4" fill="#ffdb8d" stroke="#48301c" stroke-width="1.5"/>'
  }
 }else if(i===2||i===4){
  art=line('M106 100 Q138 108 164 117 M107 122 Q104 150 126 155 Q187 174 244 176 M116 108 Q114 123 119 132',edge,1.7,'none',.72)
 }else if(i===5||i===7){
  art=line('M24 66 Q30 53 48 59 M39 92 Q53 137 77 110 M32 81 Q41 111 38 145 C38 222 62 238 163 261 Q202 270 243 275',edge,2.4,'none',.8)+
   line('M70 135 C58 194 83 208 138 218 M51 143 Q66 200 95 212 M52 178 L70 154 M57 194 L71 174 M60 206 L76 189 M70 219 L82 200 M88 229 L96 213 M108 239 L114 224',edge,1.2,'none',.5)
 }else art=line(i===3?'M260 176 Q320 185 380 176':'M261 277 Q320 292 379 277',edge,2,'none',.74)
 return '<svg x="0" y="0" width="640" height="305" class="regionArt" pointer-events="none" aria-hidden="true" transform="'+mirror+'">'+art+'</svg>'
}
function lesionSummary(v){
 const size=[v.width,v.height].map(n=>n&&validMeasure(n)?n.replace('.',','):'')
 const dimensions=size.every(Boolean)?size.join(' × ')+' mm':size[0]?'širina '+size[0]+' mm':size[1]?'višina '+size[1]+' mm':''
 return [v.density,v.site?.trim(),dimensions].filter(Boolean).join(' · ')
}
// The dedicated area tab paints one finding on multiple compatible regions.
// Direct access from the panorama keeps the original area-specific controls.
let areaTool='',paletteKind=''
function openMap(k){
 $('jawBlock').hidden=true
 areaTool=''
 chooseRegion(k)
 $('toolRail').scrollTop=$('mapTools').scrollLeft=0
 window.scrollTo(0,0)
}
function extraTarget(k){
 const tool=areaTool
 if(tool&&!(paletteKind==='joint'?jointKeys:paletteKind==='neck'?otherRegions:[]).includes(k))return
 if(!tool||!$('jawBlock').hidden)return chooseRegion(k)
 if(examIdentity.locked||!extraOptions(k)?.includes(tool))return
 const r=rows.find(x=>x.key===k)
 const replacing=exclusive.has(tool)||k===septum||carotids.includes(k)||k===regions[4]
 if(replacing&&r&&!r.tags.includes(tool)&&r.tags.some(t=>!exclusive.has(t)&&t!=='Brez vidnih kalcinacij')&&
    !confirm(k+' · Zamenjam dosedanje ugotovitve z oznako »'+tool+'«?'))return
 $('region').value=k
 prepareSelection('')
 applyOption(tool)
 putText($('mapHint'),k+' · '+tool+(areaMarked(record(),tool)?' · oznaka dodana':' · oznaka odstranjena'))
}
function areaAllows(i,name){
 return !name||(i<2?sinusTags:boneTags).includes(name)
}
function areaMarked(r,name){
 return !!name&&!!(r?.tags.includes(name)||r?.lesions?.some(v=>v.density===name))
}
function syncAreaPalette(){
 const mapMode=$('jawBlock').hidden
 $('mapTools').hidden=$('mapAction').hidden=!mapMode
 const kind=!mapMode?'':jointKeys.includes(key())?'joint':otherRegions.includes(key())?'neck':'jaw'
 if(kind!==paletteKind){
  paletteKind=kind
  areaTool=''
  if(kind)buildPalette(kind)
 }
 const jawTool=kind==='jaw'?areaTool:''
 const targets=kind==='joint'?jointKeys:kind==='neck'?otherRegions:null
 extras.forEach((k,i)=>{
  const button=$('extra'+i),tool=targets?.includes(k)?areaTool:''
  const marked=areaMarked(rows.find(r=>r.key===k),tool)
  button.disabled=!!tool&&!extraOptions(k).includes(tool)
  button.classList.toggle('applied',marked)
  button.classList.toggle('on',!tool&&key()===k)
  pressed(button,tool?marked:key()===k)
 })
 if(targets){
  const count=targets.filter(k=>rows.some(r=>r.key===k)).length
  putText($(kind+'Count'),count+' / '+targets.length+' z zapisom')
 }
 for(const button of $('mapTools').querySelectorAll('button')){
  const on=button.value===areaTool
  pressed(button,on)
  button.classList.toggle('on',on)
 }
 fields.forEach((key,i)=>{
  const blocked=!areaAllows(i,jawTool)
  const marked=areaMarked(rows.find(r=>r.key===key),jawTool)
  const shape=$('shape'+i),button=$('area'+i)
  button.disabled=blocked
  shape.setAttribute('aria-disabled',String(blocked))
  for(const node of [shape,button]){
   node.classList.toggle('applied',marked)
   pressed(node,jawTool?marked:part()===i)
  }
 })
 if(mapMode){
  let scope=''
  if(targets){
   const valid=targets.filter(k=>extraOptions(k).includes(areaTool))
   scope=valid.length===targets.length?'vsa področja':valid.map(k=>k===regions[4]?'Primerjava obeh sklepov':k===septum?'Nosni pretin':k).join(' · ')
  }else scope=areaAllows(0,areaTool)&&areaAllows(2,areaTool)?'sinusa in čeljusti':areaAllows(0,areaTool)?'samo sinusa':'samo čeljusti'
  putText($('mapHint'),areaTool?areaTool+' · '+scope:'Izberi oznako ali klikni področje za podrobnosti.')
  $('stopAreaTool').hidden=!areaTool
 }
}
function buildPalette(kind){
 const panel=$('mapTools')
 panel.replaceChildren()
 const anchor=$(kind==='joint'?'jointButtons':kind==='neck'?'extraButtons':'mapAnchor')
 anchor.before($('mapAction'))
 const common=sinusTags.filter(t=>boneTags.includes(t))
 function group(title,color,items){
  const heading=document.createElement('span')
  heading.textContent=title
  heading.style.color=color
  panel.append(heading)
  for(const name of items){
   const b=document.createElement('button')
   b.type='button'
   b.value=name
   b.textContent=name||'Izberi področje'
   b.style.setProperty('--tone',color)
   b.onclick=()=>{areaTool=areaTool===name?'':name;syncAreaPalette()}
   panel.append(b)
  }
 }
 if(kind==='jaw'){
  group('Skupne oznake','#65e4cc',['',...common])
  group('Sinusa','#80c6ff',sinusTags.filter(t=>!common.includes(t)))
  group('Čeljustni kosti','#ffc076',boneTags.filter(t=>!common.includes(t)))
  return
 }
 const keys=kind==='joint'?jointKeys:otherRegions
 const labels=keys.map(extraOptions)
 const shared=[...new Set(labels.flat())].filter(t=>labels.filter(list=>list.includes(t)).length>1)
 if(kind==='joint'){
  group('Ocena','#65e4cc',['',...shared.filter(t=>exclusive.has(t))])
  group('Desni in levi TMS','#80c6ff',shared.filter(t=>!exclusive.has(t)))
  group('Primerjava','#ffc076',labels[2].filter(t=>!shared.includes(t)))
 }else{
  group('Skupne oznake','#65e4cc',['',...shared.filter(t=>!extraOptions(carotids[0]).includes(t)||exclusive.has(t))])
  const headings=['Nosni pretin','Nosna votlina','Vratna hrbtenica','Mehka tkiva vratu']
  headings.forEach((title,i)=>group(title,i<2?'#80c6ff':'#ffc076',labels[i].filter(t=>!shared.includes(t))))
  group('Karotidni regiji','#f8a6ac',extraOptions(carotids[0]).filter(t=>t!=='Ni ocenljivo'))
 }
}
function initAreaPalette(){
 $('stopAreaTool').onclick=()=>{areaTool='';syncAreaPalette()}
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&areaTool&&!e.defaultPrevented&&$('shade').hidden&&$('overview').hidden&&$('timing').hidden&&!document.querySelector('dialog[open]')){
   e.preventDefault()
   $('stopAreaTool').click()
  }
 })
}
function paintArea(i){
 const name=areaTool
 if(name&&paletteKind!=='jaw')return
 if(!name)return activeArea(i)
 if(examIdentity.locked||!areaAllows(i,name))return
 const r=rows.find(row=>row.key===fields[i])
 const matching=r?.lesions?.filter(v=>v.density===name)||[]
 const removing=areaMarked(r,name)
 const density=boneTags.slice(2,5).includes(name)
 if(matching.length>1){
  activeArea(i)
  putText($('mapHint'),fields[i]+' · Več enakih sprememb. Odstrani posamezno spremembo v podrobnostih.')
  $('bones').scrollIntoView?.({block:'center'})
  return
 }
 if(!confirmAreaChange(r,name,matching))return
 // The write renders the selected area once, with its final values.
 $('region').value=fields[i]
 prepareSelection('')
 if(density&&matching.length){
  r.lesions=r.lesions.filter(v=>v.density!==name)
  if(!r.lesions.length)delete r.lesions
  update(r.tags.filter(t=>t!==name))
 }else if(density&&!removing){
  if(!addBoneFinding(name,false)){render();return}
 }else applyOption(name)
 const applied=areaMarked(record(),name)
 if(applied!==removing)putText($('mapHint'),fields[i]+' · '+name+(applied?' · oznaka dodana':' · oznaka odstranjena'))
}

const activeArea=i=>{ $('region').value=fields[i];select('') }
for(const name of fields)$('region').add(new Option(name,name))
let previousArea=0
function view(area){
 const joint=jointKeys.includes(key()),neck=otherRegions.includes(key())
 const anatomy=area||neck
 if(!area&&!joint&&!neck)$('jawBlock').hidden=false
 $('jointSection').hidden=!joint
 $('anatomy').hidden=!anatomy;$('dentition').hidden=anatomy||joint
 $('adjacent').hidden=!neck;$('mapPane').hidden=neck
 for(const [id,on] of [['teethTab',!anatomy&&!joint],['areaTab',area],['showJoints',joint],['showNeck',neck]]){
 $(id).classList.toggle('on',on);pressed($(id),on)
 }
}
initAreaPalette()
$('areaTab').onclick=()=>openMap(fields[previousArea])
$('teethTab').onclick=()=>{$('region').selectedIndex=0;select('')}
function putText(el,value){
 if(el.textContent!==value)el.textContent=value
}
function pressed(el,on){
 const value=String(on)
 if(el.getAttribute('aria-pressed')!==value)el.setAttribute('aria-pressed',value)
}
const areaState=[]
function areaLabels(){
 const areas=fields.map(k=>rows.find(r=>r.key===k))
 putText($('areaCount'),areas.filter(Boolean).length+' / 8 z zapisom')
 areas.forEach((r,i)=>{
 const signature=JSON.stringify([part()===i,!!r,r?.tags,r?.landmarks,r?.sinusSites,r?.lesions?.map(lesionSummary)])
 if(areaState[i]===signature)return
 areaState[i]=signature
 const btn=$('area'+i),svg=$('shape'+i)
 svg.querySelector('.regionArt')?.remove()
 svg.firstElementChild.insertAdjacentHTML('afterend',regionArt(i,r,svg.firstElementChild.getAttribute('transform')))
 const state=!r?'empty':r.tags.includes('Brez posebnosti')?'normal':r.tags.includes('Ni ocenljivo')?'unknown':'finding'
 const sign={empty:'–',normal:'✓',unknown:'?',finding:'●'}[state]
 const current=part()===i
 for(const el of [btn,svg]){
 el.dataset.state=state;el.classList.toggle('current',current)
 el.setAttribute('aria-pressed',String(current))
 el.setAttribute('aria-label',fields[i]+' · '+(r?.tags.join(', ')|| (r?'Opis':'Brez vnosa')))
 }
 const marked=[8,7,6,5,4].filter(n=>r?.landmarks?.[n]===course[0]).map(n=>(i<2?i+1:jawSide(i))+''+n)
 const count=r?.lesions?.length||0
 const marker=count?'K × '+count:''
 $('sign'+i).textContent=[marker,marked.join(' ')].filter(Boolean).join(' · ')||sign
 $('sign'+i).style.fontSize=marked.length>3||count&&marked.length?'12px':''
 btn.lastChild.textContent=[marker,...(r?.lesions||[]).map(lesionSummary),r?.tags.join(' · '),...(r&&i>=2?structures(r).map(v=>v.startsWith('Foramen')?'FM':'Kanal'):[]),marked.length?'Prekrivanje '+marked.join(', '):i<2&&r&&structures(r).length?'Korenine':''].filter(Boolean).join(' · ')||(r?'Opis':'Brez vnosa')
 })
}
// The nasal aperture and articular fossae are orientation guides only.
$('map').insertAdjacentHTML('afterbegin','<path class="mapGuide" pointer-events="none" stroke="#7393aa" stroke-width="2" fill="none" d="M10 55 Q34 24 68 59 T113 54 M630 55 Q606 24 572 59 T527 54 M320 16 L320 104 M317 26 C306 40 280 84 292 98 Q299 106 320 104 Q341 106 348 98 C360 84 334 40 323 26 M300 84 Q311 78 305 90 M340 84 Q329 78 335 90 M72 42 Q138 2 216 9 M568 42 Q502 2 424 9"/>')
fields.forEach((name,i)=>{
 const svg=$('map'),[x,y]=points[i],mirror=[1,4,7].includes(i)?'translate(640 0) scale(-1 1)':''
 svg.insertAdjacentHTML('beforeend','<g tabindex="0" role="button" id="shape'+i+'"><path transform="'+mirror+'" d="'+shapes[i]+'"/><text x="'+x+'" y="'+(y-1)+'">'+labels[i]+'</text><text x="'+x+'" y="'+(y+19)+'" id="sign'+i+'"></text></g>')
 const btn=document.createElement('button')
 btn.id='area'+i
 btn.innerHTML='<span>'+labels[i]+'</span><small></small>'
 $('areaButtons').append(btn)
 btn.onclick=$('shape'+i).onclick=()=>paintArea(i)
 $('shape'+i).onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)paintArea(i)}}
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
function prepareSelection(t,focus=''){
 structureFocus=focus
 clearMulti()
 $('conflict').textContent=''
 if(!t)setBrush(-1)
 tooth=t
 const i=part()
 if(i>=0)previousArea=i;else if(t&&[...fields,...extras].includes($('region').value))$('region').selectedIndex=0
 const extra=extras.includes(key())
 if(jointKeys.includes(key()))lastJoint=key()
 view(i>=0)
 $('selected').textContent=extra?key():i>=0?fields[i]:t?'Zob '+t:'Splošni pregled'
 $('regions').hidden=!!t||i>=0||extra
 $('prev').hidden=$('next').hidden=!t&&i<0&&!extra
 $('general').classList.toggle('on',!t)
 $('note').value=record()?.n||''
 $('noteLabel').textContent=t?'Opis za zob '+t:'Opis · '+key()
}
function select(t,apply=-1,focus=''){
 prepareSelection(t,focus)
 // A successful quick entry already renders the updated selection.
 if(apply<0||!changeTooth(apply,true))render()
 if(isMilk(t))$('milkGrid').querySelector('[data-tooth="'+t+'"]')?.scrollIntoView?.({block:'nearest',inline:'nearest'})
 if(t&&!isMilk(t)&&$('grid').scrollWidth>$('scroll').clientWidth){
 const b=$('grid').children[teeth.indexOf(t)],wrap=$('scroll')
 const delta=b.getBoundingClientRect().left-wrap.getBoundingClientRect().left
 if(delta<0||delta+b.offsetWidth>wrap.clientWidth)wrap.scrollLeft+=delta-wrap.clientWidth/2
 }
}
function badges(){
 const byTooth=new Map(rows.map(r=>[r.key,r]))
 let count=0
 teeth.forEach((t,i)=>{
  const b=$('grid').children[i],r=byTooth.get(t)
  const relation=+t[1]>=4?byTooth.get(fields[sideIndex[t[0]]])?.landmarks?.[t[1]]||null:null
  const marked=Boolean(r||relation)
  if(marked)count++
  paintTooth(b,t,r,relation)
  b.classList.toggle('on',tooth===t)
  pressed(b,tooth===t)
  b.classList.toggle('marked',marked)
  b.classList.toggle('normal',!!r?.tags.includes(choices[0]))
 })
 milkChart(byTooth)
 putText($('amount'),(childMode()?'Stalni · ':'')+count+' / 32 z zapisom')
}
$('general').onclick=$('region').onchange=()=>select('')
$('prev').onclick=()=>moveRegion(-1)
$('next').onclick=()=>moveRegion(1)
function update(tags,landmarks=record()?.landmarks||{},finding,sites){
 if(examIdentity.locked)return
 const secondary=finding?.[0]===4?finding[2]:undefined
 if(secondary!==undefined){
  tags=tags.filter(x=>x!==choices[3])
  if(secondary)tags.push(choices[3])
 }
 const n=$('note').value,old=record()
 if(!n.trim()&&!tags.length&&!old?.dev&&!old?.lesions?.length&&!Object.keys(landmarks).length){if(old)rows.splice(rows.indexOf(old),1)}
 else if(old){
  if(old.details)for(const id in old.details)if(!tags.includes(choices[id]))delete old.details[id]
  Object.assign(old,{tags,n,landmarks})
 }
 else rows.push({key:key(),t:tooth,n,tags,landmarks})
 if(record()&&(sites||record().sinusSites)){
  const r=record()
  r.sinusSites=Object.fromEntries(Object.entries(sites||r.sinusSites).filter(([k,a])=>tags.includes(k)&&a.length))
  if(!Object.keys(r.sinusSites).length)delete r.sinusSites
 }
 if(finding){
  const [id,values]=finding
  const details=record().details??={}
  if(secondary)details[3]=secondary
  if(Object.keys(values).length)details[id]=values
  else delete details[id]
 }
 render()
}
$('note').oninput=()=>{
 const r=record(),n=$('note').value
 // Only the first or last nonblank character changes chart markers.
 if(!r||Boolean(r.n.trim())!==Boolean(n.trim()))return update(r?.tags||[])
 r.n=n
 const i=rows.indexOf(r)
 const entry=$('list').children[i]
 entry.signature=JSON.stringify(r)
 setEntryText(entry.firstChild,desc(r,i))
 invalidateReport(undefined,Boolean(r.t))
}
$('erase').onclick=()=>{if(record()&&confirm('Počistim vnos za '+key()+'?')){delete record().dev;delete record().lesions;$('note').value='';update([],{})}}
const sinusShades=new Set(['Delna zasenčitev','Popolna zasenčitev'])
function confirmAreaChange(r,name,matching=[]){
 if(!r)return true
 const reset=exclusive.has(name)&&!r.tags.includes(name)
 const lostSite=Object.keys(r.sinusSites||{}).some(tag=>tag===name||
  (sinusShades.has(name)&&sinusShades.has(tag)))
 const lostFinding=reset&&(r.lesions?.length||r.tags.some(t=>!exclusive.has(t)))
 const lostDetails=matching.some(v=>Object.keys(v).length>1)
 return !(lostSite||lostFinding||lostDetails)||
  confirm(r.key+' · Odstranim dosedanje ugotovitve ali podrobnosti, ki jih ta sprememba nadomesti?')
}
function toggleOption(name){
 if(examIdentity.locked||multiActive)return
 if(part()>=0&&!confirmAreaChange(record(),name))return
 applyOption(name)
}
function applyOption(name){
 if(multiActive)return
 if(tooth){setBrush(-1);changeTooth(choices.indexOf(name));return}
 const active=record()?.tags||[],k=key()
 const single=k!==growthKey&&part()<0&&(!extras.includes(k)||k===septum||carotids.includes(k)||k===regions[4])
 if(active.includes(name))return update(active.filter(x=>x!==name))
 if(exclusive.has(name)&&record()?.lesions?.length){
  delete record().lesions
 }
 if(single||exclusive.has(name))return update([name])
 update([...active.filter(x=>!exclusive.has(x)&&!(sinusShades.has(name)&&sinusShades.has(x))),name])
}
function statusOptions(k,dental,active){
 const i=fields.indexOf(k)
 return dental?choices:k===growthKey?anomalies:extraOptions(k)||(i>=0?(i<2?sinusTags:boneTags.filter((x,i)=>i<2||i>4||active.includes(x))):
   k===regions[2]?['Brez posebnosti','Ni ocenljivo','Lokalizirana izguba kosti','Generalizirana izguba kosti','Razširjenosti ni mogoče oceniti']:k==='Kakovost posnetka'?['Ustrezna','Omejena','Neustrezna']:k==='Zaključek'?[]:['Brez posebnosti','Ni ocenljivo'])
}
let optionsKey=''
function options(){
 const r=record(),active=r?.tags||[],box=$('options')
 const k=tooth?(isMilk(tooth)?'milk':'tooth'):key()
 const optionSignature=part()>=2?k+'|'+boneTags.slice(2,5).filter(x=>active.includes(x)).join('|'):k
 if(optionSignature!==optionsKey){
  optionsKey=optionSignature
  const list=statusOptions(k,!!tooth,active)
  box.replaceChildren(...list.map((name,i)=>{
   const btn=document.createElement('button')
   if(isMilk(tooth)&&[6,7,10,12].includes(i))return null
   btn.textContent=name
   if(tooth){
    if(i>=3)btn.dataset.surface=i
    btn.dataset.code=codes[i]
    btn.style.setProperty('--ink',colors[i])
   }
   btn.onclick=()=>toggleOption(name)
   return btn
  }).filter(Boolean))
 }
 for(const btn of box.children){
  const checked=active.includes(btn.textContent)
  pressed(btn,checked)
  btn.classList.toggle('on',checked)
 }
 putText($('saved'),r?'Vpisano v izvid':'Brez vnosa')
 $('erase').hidden=!r
}
function desc(r,i){
 let name=r.t?'Zob '+r.t:r.key
 let detail=[r.t?r.tags.map(tag=>detailText(r,tag)).join(', '):r.tags?.map(tag=>r.sinusSites?.[tag]?.length?tag+' ('+r.sinusSites[tag].join(', ')+')':tag).join(', '),devText(r),...boneLines(r),...structures(r),r.n?.trim()].filter(Boolean).join(' — ')
 return (i+1)+'. '+name+' · '+detail
}
let reportState=''
function invalidateReport(state=JSON.stringify([mode(),rows]),toothNoteOnly=false){
 syncReview(toothNoteOnly)
 if(!toothNoteOnly)renderPeriodontium()
 reportState=state
 refreshProse()
 remember(document.activeElement===$('note')?'note'+key():document.activeElement?.matches('#bones input,#bones textarea')?document.activeElement:'')
 if($('report').firstChild)$('report').replaceChildren()
 putText($('hint'),'')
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
  if(!$('shade').hidden)displayReport(false,false,false)
  const r=rows[el.index]
  if(!r.t)$('region').value=r.key
  select(r.t)
  $('selected').focus({preventScroll:true})
  $('formBox').scrollIntoView?.({block:'nearest'})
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
 syncDentition();badges();renderDevelopment();areaLabels()
 if($('jawBlock').hidden||!$('mapTools').hidden)syncAreaPalette()
 updateExtras();options();landmarks();overlapEditor();renderDetails();renderBones();syncStructureTools();renderJaw()
 const state=JSON.stringify([mode(),rows])
 if(reportState===state)return
 invalidateReport(state)
 const list=$('list')
 $('count').textContent=rows.length
 $('reportBadge').hidden=!rows.length
 $('reportBadge').textContent=rows.length
 $('reportToggle').setAttribute('aria-label','Izvid · število vnosov '+rows.length)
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
  const signature=JSON.stringify(r)
  if(el.signature===signature)return
  el.signature=signature
  const value=desc(r,i)
  if(el.firstChild.textContent!==value)setEntryText(el.firstChild,value)
 })
}
initCaseData()
function reportTitle(){return confirmed.size===sections.length?'RTG izvid':'OSNUTEK · RTG izvid'}
function summary(){return [reportTitle()+' · ROČNI PREGLED',...caseLines(),'',...exportLines()].join('\n')}
function ready(notify=message=>alert(message),approve){
 if(!checkDates(true)){
  if(approve)notify($('dateProblem').textContent)
  else $('dateProblem').scrollIntoView?.({block:'center'})
  return false
 }
 if(!rows.length&&!(textMode&&written)){notify('Dodaj vsaj en zapis.');return false}
 return canExport(notify)&&checkExport(notify,approve)
}
$('copy').onclick=async()=>{
 if(!ready())return
 try{await navigator.clipboard.writeText(summary());$('hint').textContent='Izvid kopiran.';setTimeout(()=>$('hint').textContent='',2400)}
 catch{prompt('Kopiraj besedilo',summary())}
}
let printing=false
$('printBtn').onclick=()=>{
 if(!ready())return
 try{printing=true;window.print()}finally{printing=false}
}
window.onbeforeprint=()=>{
 const box=$('report')
 if(!printing){box.textContent='Pred tiskanjem preveri izvid z gumbom »Natisni« v OrtoPanu.';return}
 box.textContent=summary()
 const overview=document.createElement('div')
 overview.className='jawPrint'
 overview.innerHTML='<b>Panoramska shema</b>'+fullJaw(false)+'<small>'+jawCaption()+'</small>'
 box.append(overview)
 const perio=periodontalFigure()
 if(perio){
  const fig=document.createElement('div')
  fig.className='periodontalPrint'
  fig.innerHTML='<b>'+perio[0]+'</b>'+perio[1]+'<small>'+perio[2]+'</small>'
  box.append(fig)
 }
 printAreas(box)
 printLandmarks(box)
 const joint=jointFigure()
 if(joint){
  const el=document.createElement('div')
  el.className='projection'
  el.innerHTML='<b>'+joint[0]+'</b>'+joint[1]+'<small>'+joint[2]+'</small>'
  box.append(el)
 }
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
 if(visibleMilk().length){
  const milk=$('milkGrid').cloneNode(true)
  milk.removeAttribute('id');milk.classList.add('primaryPrint')
  box.append('Mlečni zobje',milk)
 }
}
$('perioEdit').onclick=()=>{
 $('region').value=regions[2];select('')
 $('formBox').scrollIntoView?.({block:'nearest'})
}
$('perioPanel').ontoggle=renderPeriodontium
initDentition()
setupExtraRegions()
setupJaw()
setupWorkflow()
setupProse()
select('')
$('compact').onclick=()=>{
 const small=$('scroll').classList.toggle('small')
 $('compact').setAttribute('aria-pressed',String(small))
 $('compact').textContent=small?'Povečaj shemo':'Celotna shema'
}
initHistory()
