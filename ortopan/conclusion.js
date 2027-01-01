// Compare only recognisable terms. A freely reworded conclusion can be valid.
function conclusionIssues(proposal,text,showExcerpts=true){
 if(!text.trim())return []
 const seen=new Map(),warnings=[]
 text.split('\n').forEach((line,i)=>{
  const key=line.trim().toLowerCase().replace(/\s+/g,' ').replace(/[.]$/,'')
  if(!key)return
  if(seen.has(key))warnings.push('Preveri ponovitev v vrsticah '+seen.get(key)+' in '+(i+1)+'.')
  else seen.set(key,i+1)
 })
 if(!proposal||text.trim()===proposal)return warnings
 const {issues,before,after}=reviewReport(proposal,text)
 const changes=issues.length>1?issues.filter(label=>label!=='ugotovitve'):issues
 if(changes.length)warnings.push('Pred izvozom preveri '+changes.join(', ')+'.')
 const lines=text.split(/\n/),missing=new Set(),certainty=new Set()
 const terms=[[/čeljusti? (desno|levo|spredaj)/i,'sprememba čeljustnice'],
  [/zasenčit/i,'zasenčitev sinusa'],[/zadebelit(ev|ve) sluznice/i,'zadebelitev sluznice'],
  [/osteofit/i,'osteofit'],[/zaostal[aie] korenin[aie]/i,'zaostala korenina'],
  [/periapikal/i,'periapikalna sprememba'],[/fraktur/i,'fraktura'],
  [/resorpcij/i,'resorpcija'],[/karies/i,'karies'],[/\bfurkacij/i,'furkacija'],
  [/agenezij/i,'agenezija'],[/hipodontij/i,'hipodontija'],[/odontom/i,'odontom'],[/ankiloz/i,'ankiloza'],
  [/izgub\w* (?:alveolarne )?kosti/i,'izguba kosti'],[/vertikaln\w* defekt/i,'vertikalni defekt'],
  [/robna špranja|robno špranjo/i,'robna špranja'],[/prekriv/i,'prekrivanje'],[/previs/i,'previs'],[/perforacij/i,'perforacija'],
  [/kalcinacij/i,'kalcinacija'],[/neobdelan/i,'neobdelan kanal'],[/retiniran/i,'retencija']]
 const ids=reviewTeeth
 // A number elsewhere in a longer conclusion does not preserve a limitation.
 function unassessed(s){
  const mentions=s.matchAll(/\bzob\p{L}*\s+(\d\d(?:\s*(?:,|in)\s*\d\d)*)\s+(?:ni|nista|niso)\s+(?:mogoče oceniti|mogoča|ocenljiv)/giu)
  return new Set(Array.from(mentions,m=>ids(m[1])).flat())
 }
 const kept=unassessed(text)
 const omitted=[...unassessed(proposal)].filter(t=>!kept.has(t))
 if(omitted.length)warnings.push('Preveri izpuščene omejitve ocenljivosti zob – '+omitted.join(', ')+'.')
 for(const source of proposal.split('\n')){
  if(lines.includes(source))continue
  const teethInLine=ids(source)
  for(const t of teethInLine.length?teethInLine:['']){
   const same=lines.filter(line=>!t||ids(line).includes(t))
   if(!same.length){missing.add('zob '+t);continue}
   for(const [pattern,label] of terms){
    if(!pattern.test(source))continue
    const name=(t?t+' – ':'')+label
    const relevant=same.filter(line=>pattern.test(line))
    if(!relevant.length){missing.add(name);continue}
    const tentative=s=>s.split(/[.!?;]/).some(part=>pattern.test(part)&&/\bsum\b|možn|verjetn/i.test(part))
    if(tentative(source)&&!relevant.some(tentative))certainty.add(name)
   }
  }
 }
 const quality=proposal.match(/^Kakovost posnetka je (omejena|neustrezna)/im)?.[0]
 if(quality&&!text.toLowerCase().includes(quality.toLowerCase()))warnings.push('Preveri oceno kakovosti posnetka v zaključku.')
 if(missing.size)warnings.push('Preveri morebitne izpuste v zaključku – '+[...missing].join(', ')+'.')
 if(certainty.size)warnings.push('Preveri, ali je ohranjen sum – '+[...certainty].join(', ')+'.')
 if(showExcerpts&&warnings.length){
  const excerpt=(rows,fallback)=>rows.map(r=>r.line).join('\n')||fallback.trim()
  warnings.push('Predlog – '+excerpt(before,proposal),'Zaključek – '+excerpt(after,text))
 }
 return warnings
}

const conclusionReview=(()=>{
 const current=()=>exam.rows.find(r=>r.key===regions[6])
 const basis=(text=current()?.n||'')=>JSON.stringify([mode(),caseData().scan,exam.rows.filter(r=>r.key!==regions[6]),text])
 function write(text){
  // A direct note is not a dialog approval. Bind it to the findings once,
  // not on each keystroke, or a stale note could silently become current.
  const patch={n:text}
  if(!current())patch.writtenFor=basis('')
  exam.save(regions[6],'',patch)
 }
 function stale(){
  const row=current()
  if(!row)return false
  if(row.approvedFor!==undefined)return row.approvedFor!==basis()
  return row.writtenFor!==basis('')
 }
 function sync(){
  const row=current(),changed=stale()
  const msg=$('conclusionState')
  msg.hidden=!row
  msg.classList.toggle('warn',changed)
  msg.textContent=!row?'':changed?'Pred izvozom znova preveri zaključek glede na trenutne vnose.':
   row.approvedFor!==undefined?'Zaključek je potrjen za trenutne vnose.':'Izvid vsebuje ročni zaključek.'
  $('suggestConclusion').textContent=changed?'Preveri zaključek':row?'Uredi zaključek':'Predlagaj zaključek'
 }
 function setup(){
  const dialog=$('conclusionDialog'),editor=$('conclusionEdit'),proposal=$('suggestedText')
  const approve=$('acceptConclusion'),status=$('conclusionHint')
  let initial='',openedFor=''
  function validate(){
   const value=editor.value.trim()
   const duplicate=/^\s*zaključek\s*:?\s*$/im.test(value)
   $('reviewFindings').textContent=conclusionIssues(proposal.value,value).join('\n')
   $('moveFindings').hidden=!editor.value.includes('\n')
   approve.disabled=!value||duplicate
   $('conclusionError').textContent=duplicate?'Odstrani naslov »Zaključek«. Program ga doda sam.':''
  }
  function close(){
   dialog.close()
   $('reviewFindings').textContent=status.textContent=''
   editor.value=proposal.value=initial=openedFor=''
   $('suggestConclusion').focus({preventScroll:true})
  }
  function cancel(){
   if(editor.value!==initial&&!confirm('Zavržem nepotrjene popravke zaključka?'))return
   close()
  }
  $('suggestConclusion').onclick=()=>{
   if(examIdentity.locked)return
   const row=current(),suggested=narrative.proposal()
   proposal.value=suggested
   initial=editor.value=row?.n||suggested
   openedFor=basis()
   $('proposalCompare').hidden=!row||!suggested
   $('removeConclusion').hidden=!row
   const {errors,warn}=warningsFor(exam.rows.filter(r=>r.key!==regions[6]))
   const notes=exam.rows.filter(r=>r.key!==regions[6]&&(r.n?.trim()||r.lesions?.some(v=>v.note?.trim())))
    .map(r=>r.t?'zob '+r.t:r.key)
   const reminder=notes.length?'Preveri opombe, ki niso vključene v predlog ('+notes.join(', ')+').':''
   status.textContent=[...errors,...warn,reminder,stale()?'Prikazan je prejšnji zaključek. Preveri ga glede na nove vnose.':'',
    !suggested?'Za samodejni povzetek ni izbranih ugotovitev. Zaključek lahko napišeš sam.':'',
    written?'Ročni zapis ostane ohranjen. Po potrditvi preveri, ali se ujema z vnosom.':''].filter(Boolean).join('\n')
   status.hidden=!status.textContent
   validate()
   dialog.showModal()
  }
  function move(delta){
   const lines=editor.value.split('\n')
   const i=editor.value.slice(0,editor.selectionStart).split('\n').length-1,j=i+delta
   if(j<0||j>=lines.length)return
   const line=lines.splice(i,1)[0]
   lines.splice(j,0,line)
   editor.value=lines.join('\n')
   const offset=lines.slice(0,j).reduce((n,s)=>n+s.length+1,0)
   editor.focus()
   editor.setSelectionRange(offset,offset+line.length)
   validate()
  }
  $('lineUp').onclick=()=>move(-1)
  $('lineDown').onclick=()=>move(1)
  editor.oninput=validate
  $('useProposal').onclick=()=>{
   if(editor.value!==initial&&!confirm('Zamenjam nepotrjene popravke s predlogom?'))return
   editor.value=proposal.value
   validate();editor.focus()
  }
  $('cancelConclusion').onclick=cancel
  dialog.oncancel=e=>{e.preventDefault();cancel()}
  function commit(value){
   if(examIdentity.locked||basis()!==openedFor){
    $('conclusionError').textContent='Vnosi so se spremenili. Zapri okno in znova odpri predlog.'
    return
   }
   const key=regions[6],old=current(),draft=$('draft')
   const previous=old?.n||''
   const keepManual=written&&sourceVersion===reportState
   const original=draft.value
   exam.conclusion(key,value,basis(value))
   // Only replace an exact, previously generated suffix. Never parse an author's free text.
   if(keepManual){
    const suffix='\n\n'+key+'\n'+previous
    const replace=previous&&original.endsWith(suffix)
    if(replace||(!previous&&!/^\s*zaključek\b/im.test(original))){
     const body=replace?original.slice(0,-suffix.length):original
     draft.value=body+(value?'\n\n'+key+'\n'+value:'')
     sourceVersion=JSON.stringify([mode(),exam.rows])
    }
   }
   if(!tooth&&$('region').value===key)$('note').value=value
   close()
   render()
   sync()
  }
  approve.onclick=()=>{
   validate()
   if(!approve.disabled)commit(editor.value.trim())
  }
  $('removeConclusion').onclick=()=>{
   if(confirm('Odstranim zaključek iz vnosov?'))commit('')
  }
 }
 return {setup,sync,stale,write}
})()
