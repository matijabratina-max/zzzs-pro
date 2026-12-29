// The same five FDI surface codes feed the chart, narrative and PDF.
function crownDiagram(t){
 const upper=upperArch(t),right=patientRight(t),i=+t[1],front=i<4
 const kind=front?(i===3?'canine':'incisor'):molar(t)?(upper?'upper':'lower'):'premolar'
 const outlines={
  upper:'M34 57 Q46 19 95 25 Q130 33 155 23 Q191 11 219 41 Q248 66 242 103 Q236 128 247 152 Q255 204 209 224 Q177 238 149 224 Q134 217 109 229 Q58 244 40 211 Q21 180 32 145 Q37 129 28 108 Q19 84 34 57Z',
  lower:'M17 85 Q22 42 68 39 Q89 34 108 43 Q121 49 143 39 Q180 26 203 48 Q209 53 226 53 Q255 56 260 96 Q276 161 241 194 Q212 227 169 213 Q143 205 125 215 Q74 232 38 201 Q7 175 17 130 Q21 112 17 85Z',
  premolar:'M60 69 Q77 34 111 27 Q139 11 174 31 Q221 54 223 104 L217 167 Q212 218 150 232 Q103 239 70 192 Q44 143 60 69Z',
  canine:'M49 85 Q59 58 112 32 Q137 15 166 32 Q222 56 231 91 Q238 120 210 164 Q174 219 144 227 Q110 232 64 165 Q31 117 49 85Z',
  incisor:'M35 88 Q31 48 78 44 Q135 37 198 47 Q250 52 243 92 Q236 150 189 195 Q144 233 94 197 Q45 161 35 88Z'
 }
 const grooves={
  upper:'M69 84 L108 108 115 131 166 151 201 189 M111 113 L138 69 M170 151 L188 110 221 93 M188 110 L169 89 M115 131 L78 178 M166 151 L149 192',
  lower:'M57 124 Q86 114 106 128 L141 118 175 136 211 115 M105 129 L109 83 92 64 M128 123 L141 171 132 191 M175 136 L180 96 205 73 M189 128 L206 160',
  premolar:'M91 111 L104 128 170 125 190 104 M104 128 L91 150 M170 125 L184 149',
  canine:'M74 101 Q117 114 140 87 Q167 113 209 104 M140 88 L145 163',
  incisor:'M68 113 Q134 96 207 113 M87 135 Q143 185 190 135'
 }
 const x=kind==='premolar'?111:front?96:91,y=front?83:87,b=front?132:166
 const A=x+' '+y,B=(280-x)+' '+y,C=(280-x)+' '+b,D=x+' '+b
 const parts=[
  ['V','M0 0 H280 L'+B+' Q140 '+(y-12)+' '+A+'Z',140,60],
  [upper?'P':'L','M0 250 H280 L'+C+' Q140 '+(b+10)+' '+D+'Z',140,front?169:196],
  ['M','M280 0 V250 L'+C+' Q'+(289-x)+' 122 '+B+'Z',kind==='premolar'?196:212,122],
  ['D','M0 0 V250 L'+D+' Q'+(x-9)+' 122 '+A+'Z',kind==='premolar'?84:68,122],
  [front?'I':'O','M'+A+' Q140 '+(y-12)+' '+B+' Q'+(289-x)+' 122 '+C+' Q140 '+(b+10)+' '+D+' Q'+(x-9)+' 122 '+A+'Z',140,front?108:126]
 ]
 const flip='translate('+(right?0:280)+' '+(upper?0:250)+') scale('+(right?1:-1)+' '+(upper?1:-1)+')'
 const shape=outlines[kind]
 return '<svg viewBox="0 0 280 250" xmlns="http://www.w3.org/2000/svg" aria-label="Ploskve zoba '+t+'"><defs><clipPath id="enamel"><path d="'+shape+'"/></clipPath><radialGradient id="ivory"><stop stop-color="#b9c9d6"/><stop offset=".72" stop-color="#fffef2"/><stop offset="1" stop-color="#acc0cf"/></radialGradient></defs>'+
 '<g transform="'+flip+'"><path d="'+shape+'" fill="#dbe5ea" stroke="#92b6cd" stroke-width="5"/><g clip-path="url(#enamel)">'+
 parts.map(([code,path])=>'<path data-side="'+code+'" d="'+path+'" stroke="#7394a9" stroke-width="1.8" fill="url(#ivory)"/>').join('')+
 '<path d="'+grooves[kind]+'" pointer-events="none" fill="none" stroke="#486477" stroke-width="3" stroke-linecap="round" opacity=".37"/></g></g>'+
 parts.map(([code,,cx,cy])=>'<text x="'+(right?cx:280-cx)+'" y="'+((upper?cy:250-cy)+6)+'" pointer-events="none" fill="#102336" stroke="#ffffff" stroke-width="3" paint-order="stroke" font-size="19" font-weight="750" text-anchor="middle">'+code+'</text>').join('')+'</svg>'
}
function editCrown(id,field,save){
 const dialog=$('crownEditor'),t=tooth
 if(!dialog?.showModal||dialog.open)return false
 const draft={...record()?.details?.[id]}
 const fields=detailFields(t,id,draft),codes=fields.find(f=>f.key==='sides').items
 const labels={M:'Mezialna',D:'Distalna',O:'Okluzalna',I:'Incizalna',L:'Lingvalna',P:'Palatinalna',V:'Vestibularna'}
 const select=$('crownKind'),tabs=$('crownTabs')
 $('crownTitle').textContent='Zob '+t+' · '+choices[id]
 $('crownArt').innerHTML=crownDiagram(t)
 tabs.hidden=id!==4
 $('crownKeys').replaceChildren()
 $('crownQuick').replaceChildren()
 const ordered=arr=>codes.filter(code=>arr.includes(code))
 const current=record()
 const caries={...current?.details?.[3]}
 const existing=current?.tags.includes(choices[3])
 const locked=existing&&caries.type!=='Sekundarni'
 let secondary=existing&&!locked,changed=false
 const edges=[{margin:draft.margin,place:draft.place},...(draft.edges||[]).map(e=>({...e}))]
 let index=0
 const edge=()=>edges[index]
 const item=()=>field==='place'?edge():field==='secondary'?caries:draft
 const prop=()=>field==='place'?'place':'sides'
 const values=()=>item()[prop()]||[]
 function set(arr){
  if(arr.length)item()[prop()]=ordered(arr)
  else delete item()[prop()]
  if(field==='secondary'){
   changed=true
   if(arr.length)secondary=true
  }
  paint()
 }
 function paint(){
  const onEdge=field==='place',onCaries=field==='secondary'
  const color=onEdge?'#f6c471':onCaries?'#ff9b49':id===4?'#64bbff':draft.type==='Sekundarni'?'#ff9b49':'#ff667d'
  dialog.style.setProperty('--ink',color)
  for(const el of dialog.querySelectorAll('[data-side]')){
   const active=values().includes(el.dataset.side)
   if(el.tagName==='BUTTON')el.setAttribute('aria-pressed',String(active))
   else el.setAttribute('fill',active?color:'url(#ivory)')
  }
  for(const el of tabs.children)el.setAttribute('aria-pressed',String(el.dataset.edit===field))
  $('crownResult').textContent=(onEdge?'Mesto spremembe':'Ploskve')+' · '+(values().join('')||'neopredeljeno')
  $('crownQuick').hidden=onEdge||codes.includes('I')
  $('crownSelect').hidden=id===4&&!onEdge
  $('secondaryBox').hidden=!onCaries
  $('secondaryCheck').checked=!!secondary
  $('secondaryDepth').disabled=!secondary
  $('secondaryDepth').value=caries.depth||''
  $('crownError').textContent=''
  const list=$('edgeList')
  list.replaceChildren()
  list.hidden=!onEdge
  if(onEdge){
   function button(label,fn){
    const b=document.createElement('button')
    b.textContent=label;b.onclick=fn;list.append(b);return b
   }
   edges.forEach((v,i)=>{
    const label=(v.margin||'Sprememba '+(i+1))+(v.place?.length?' · '+v.place.join(''):'')
    button(label,()=>{index=i;switchField('place')}).setAttribute('aria-pressed',String(index===i))
   })
   if(edges.length<3&&edges.every(e=>defects.includes(e.margin))){
    button('+ Dodaj spremembo',()=>{index=edges.length;edges.push({});switchField('place')})
   }
   if(edges.length>1||edge().margin||edge().place?.length)button('Odstrani izbrano',()=>{
    edges.splice(index,1);if(!edges.length)edges.push({})
    index=Math.max(0,index-1);switchField('place')
   })
  }
  $('crownSummary').textContent=id!==4?'':[
   'Zalivka '+(draft.sides?.join('')||''),
   ...edges.filter(e=>e.margin).map(e=>e.margin+' '+(e.place?.join('')||'')),
   secondary&&'Sum na sekundarni karies '+(caries.sides?.join('')||'')
  ].filter(Boolean).join(' · ')
 }
 const defects=['Previs','Robna špranja','Fraktura zalivke']
 function switchField(key){
  if(key==='secondary'&&locked){
   $('crownError').textContent='Na zobu je že vnesen sum na karies druge ali neopredeljene vrste. Preveri ga v razdelku »Sum na karies«. Obstoječi vnos ostaja shranjen.'
   return
  }
  field=key
  const property=id===3?'type':'margin'
  $('crownLabel').textContent=id===3?'Vrsta kariesa':'Rob zalivke'
  select.replaceChildren(new Option('—',''))
  for(const value of fields.find(f=>f.key===property).items){
   if(field==='place'&&edges.length>1&&(!defects.includes(value)||edges.some(e=>e!==edge()&&e.margin===value)))continue
   select.add(new Option(value,value))
  }
  select.value=item()[property]||''
  select.onchange=()=>{
   if(select.value)item()[property]=select.value
   else delete item()[property]
   paint()
  }
  paint()
 }
 const depth=$('secondaryDepth')
 depth.replaceChildren(new Option('Globina brez opisa',''))
 for(const value of detailFields(t,3,caries).find(f=>f.key==='depth').items)depth.add(new Option(value,value))
 depth.onchange=()=>{changed=true;if(depth.value)caries.depth=depth.value;else delete caries.depth}
 $('secondaryCheck').onchange=()=>{
  secondary=$('secondaryCheck').checked;changed=true
  if(!secondary){delete caries.sides;delete caries.depth}
  paint()
 }
 for(const el of tabs.children)el.onclick=()=>switchField(el.dataset.edit)
 for(const code of codes){
  const k=document.createElement('button')
  k.textContent=code;k.title=labels[code];k.setAttribute('aria-label',labels[code]);k.dataset.side=code
  $('crownKeys').append(k)
 }
 for(const el of dialog.querySelectorAll('[data-side]')){
  const code=el.dataset.side
  el.onclick=()=>set(values().includes(code)?values().filter(x=>x!==code):[...values(),code])
 }
 for(const combo of ['MO','DO','MOD']){
  const k=document.createElement('button')
  k.textContent=combo;k.onclick=()=>set([...combo])
  $('crownQuick').append(k)
 }
 $('crownClear').onclick=()=>set([])
 $('crownCancel').onclick=()=>dialog.close()
 $('crownOK').onclick=()=>{
  if(t!==tooth)return dialog.close()
  if(id===4){
   const invalid=edges.findIndex(e=>(e.place?.length&&!defects.includes(e.margin))||(edges.length>1&&!e.margin))
   if(invalid>=0){
    index=invalid;switchField('place')
    $('crownError').textContent='Izberi vrsto spremembe ali odstrani nepopoln vnos.'
    return
   }
   delete draft.margin;delete draft.place;delete draft.edges
   if(edges[0].margin)draft.margin=edges[0].margin
   if(edges[0].place?.length)draft.place=edges[0].place
   if(edges.length>1)draft.edges=edges.slice(1)
   const errors=detailProblems(4,draft)
   if(errors.length){$('crownError').textContent=errors.join(' ');return}
  }
  dialog.close()
  save(draft,id===4&&changed?(secondary?{...caries,type:'Sekundarni'}:null):undefined)
 }
 switchField(field)
 dialog.showModal()
 dialog.scrollTop=0
 return true
}

// Keep editing separate from the quick toggle, including on an already marked tooth.
;(()=>{
 const selector='#grid [data-tooth],#milkGrid [data-tooth],#jawView [data-jump^="tooth"],#options [data-surface],#brushes [data-surface],#shape0,#shape1,#area0,#area1,[data-jump="area0"],[data-jump="area1"]'
 const target=e=>e.target.closest?.(selector)
 function advanced(el){
  if(multiActive&&el.closest('#brushes')){setBrush(Number(el.dataset.id));return}
  const area=el.dataset.jump||el.id
  if(/^(area|shape)[01]$/.test(area)){
   const side=Number(area.slice(-1))
   activeArea(side)
   window.editSinus?.(side)
   return
  }
  const t=el.dataset.tooth||el.dataset.jump?.slice(5)
  if(t){
   select(t)
   const tags=record()?.tags||[]
   const available=tags.map(k=>choices.indexOf(k)).filter(i=>i>=3)
   if(brush<3&&available.length>1&&window.chooseFinding)return chooseFinding(available)
   const id=brush>=3?brush:available[0]??4
   changeTooth(id,false,true)
  }else{
   const id=Number(el.dataset.surface||el.dataset.id)
   if(!tooth){
    setBrush(id)
    detailOnNext=true
    $('action').textContent=choices[id]+' · Izberi zob za podrobnosti.'
   }else{
    setBrush(-1)
    changeTooth(id,false,true)
   }
  }
 }
 let hold=null,swallow=false
 function cancel(){
  if(hold)clearTimeout(hold.timer)
  hold=null
 }
 function open(el){
  cancel()
  swallow=true
  advanced(el)
 }
 document.addEventListener('contextmenu',e=>{
  const el=target(e)
  if(!el)return
  e.preventDefault()
  if(!swallow)open(el)
 })
 document.addEventListener('pointerdown',e=>{
  cancel()
  swallow=false
  const el=target(e)
  if(!el||e.pointerType!=='touch'||e.isPrimary===false)return
  hold={x:e.clientX,y:e.clientY,timer:setTimeout(()=>open(el),520)}
 },true)
 document.addEventListener('pointermove',e=>{
  if(hold&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>10)cancel()
 },true)
 for(const event of ['pointerup','pointercancel','scroll'])document.addEventListener(event,cancel,true)
 window.addEventListener('blur',cancel)
 document.addEventListener('click',e=>{
  if(!swallow||!e.detail)return
  // A long press can produce a synthetic click on release.
  swallow=false
  e.preventDefault()
  e.stopImmediatePropagation()
 },true)
 document.addEventListener('keydown',e=>{
  if(!target(e))return
  if(e.key==='ContextMenu'||(e.key==='F10'&&e.shiftKey)){
   e.preventDefault()
   if(!e.repeat)advanced(target(e))
  }
 })
})()
