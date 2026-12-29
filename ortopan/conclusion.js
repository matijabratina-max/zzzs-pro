// The proposal is computed on demand. Only the approved text becomes a normal report row.
function conclusionInputs(data){
 const selected=[]
 const abnormalEdge=value=>['Previs','Robna špranja','Fraktura zalivke','Vidna špranja','Kratek rob'].includes(value)
 const shortOrLong=l=>l==='Preko apeksa'||l==='Brez vidne polnitve'||l?.endsWith('pred apeksom')
 for(const r of data){
  if(r.key===regions[6])continue
  if(r.t){
   const d=r.details||{},v=d[8]||{},dev=r.dev||{}
   const tags=r.tags.filter(tag=>{
    const i=choices.indexOf(tag)
    if(i===4)return [d[4],...d[4]?.edges||[]].some(e=>abnormalEdge(e?.margin))
    if(i===5)return abnormalEdge(d[5]?.fit)
    if(i===7)return d[7]?.luc==='Vidna'||[d[7]?.mes,d[7]?.dist].some(x=>x&&x!=='0 mm'&&x!=='Ni ocenljivo')
    if(i===8)return v.extra?.length||['Skupaj',...v.channels||[]].some(c=>shortOrLong(v['len'+c])||v['hom'+c]==='Nehomogena')
    return [3,9,10,11,12,13,14,15].includes(i)
   })
   const development=dev.position||dev.resorption==='Patološka'||dev.bud==='Ni viden'||
    ['Perzistentni mlečni zob','Prezgodnja izguba'].includes(dev.presence)||
    dev.findings?.some(x=>x!=='Kovinska pediatrična prevleka')
   if(tags.length||development){
    // Omit only explicitly homogeneous fillings reaching the apex from the proposal.
    // Keep unassessed channels and the original channel list in the full report.
    let details=d
    if(tags.includes(choices[8])&&v.channels?.length){
     const channels=v.channels.filter(c=>v['len'+c]!=='Do apeksa'||v['hom'+c]!=='Homogena')
     if(channels.length&&channels.length<v.channels.length)details={...d,8:{...v,channels}}
    }
    selected.push({...r,n:'',tags,details,treatedContext:r.tags.includes(choices[8]),dev:development?r.dev:undefined})
   }
   continue
  }
  const tags=r.tags.filter(t=>!['Brez posebnosti','Brez vidnih kalcinacij','Ustrezna'].includes(t))
  const landmarks={}
  for(const n of [4,5,6,7,8]){
   const a=r.landmarks||{}
   if(a[n]===course[0]){
    landmarks[n]=a[n]
    if(a['root'+n])landmarks['root'+n]=a['root'+n]
   }
  }
  for(const k of ['fm','canal'])if(r.landmarks?.[k]==='Ni ocenljivo')landmarks[k]='Ni ocenljivo'
  const lesions=r.lesions?.map(v=>({...v,note:''}))
  if(tags.length||lesions?.length||Object.keys(landmarks).length)selected.push({...r,n:'',tags,landmarks,lesions})
 }
 return selected
}

// Compare only recognisable terms. A freely reworded conclusion can be valid.
function conclusionIssues(proposal,text){
 if(!text.trim())return []
 const seen=new Map(),warnings=[]
 text.split('\n').forEach((line,i)=>{
  const key=line.trim().toLowerCase().replace(/\s+/g,' ').replace(/[.]$/,'')
  if(!key)return
  if(seen.has(key))warnings.push('Preveri ponovitev v vrsticah '+seen.get(key)+' in '+(i+1)+'.')
  else seen.set(key,i+1)
 })
 if(!proposal||text.trim()===proposal)return warnings
 const changes=reportDifferences(proposal,text).filter(label=>attributeRules.some(([name])=>name===label)||['mere','stran','ploskve in korenine','zanikanje','povezavo med ugotovitvami in mesti v izvidu'].includes(label))
 if(changes.length)warnings.push('Glede na predlog preveri '+changes.join(', ')+'.')
 const lines=text.split(/\n/),missing=new Set(),certainty=new Set()
 const terms=[[/čeljusti (desno|levo|spredaj)/i,'sprememba čeljustnice'],
  [/zasenčit/i,'zasenčitev sinusa'],[/zadebelit(ev|ve) sluznice/i,'zadebelitev sluznice'],
  [/osteofit/i,'osteofit'],[/zaostala korenina/i,'zaostala korenina'],
  [/periapikal/i,'periapikalna sprememba'],[/fraktur/i,'fraktura'],
  [/resorpcij/i,'resorpcija'],[/karies/i,'karies'],[/furkacij/i,'furkacija'],
  [/izgub\w* (?:alveolarne )?kosti/i,'izguba kosti'],[/vertikaln\w* defekt/i,'vertikalni defekt'],
  [/prekriv/i,'prekrivanje'],[/previs/i,'previs'],[/perforacij/i,'perforacija'],
  [/kalcinacij/i,'kalcinacija'],[/neobdelan/i,'neobdelan kanal'],[/retiniran/i,'retencija']]
 const ids=s=>s.match(/\b(?:[1-4][1-8]|[5-8][1-5])\b(?!\s*(?:mm|%|×|[.,]\d))/g)||[]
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
 return [...warnings,missing.size&&'Preveri morebitne izpuste v zaključku – '+[...missing].join(', ')+'.',
  certainty.size&&'Preveri, ali je ohranjen sum – '+[...certainty].join(', ')+'.'].filter(Boolean)
}

const conclusionReview=(()=>{
 const current=()=>rows.find(r=>r.key===regions[6])
 const basis=(text=current()?.n||'')=>JSON.stringify([mode(),caseData().scan,rows.filter(r=>r.key!==regions[6]),text])
 function stale(){
  const row=current()
  return row?.approvedFor!==undefined&&row.approvedFor!==basis()
 }
 function sync(){
  const row=current(),changed=stale()
  const msg=$('conclusionState')
  msg.hidden=!row
  msg.classList.toggle('warn',changed)
  msg.textContent=!row?'':changed?'Vnosi so se spremenili. Pred izvozom znova preveri zaključek.':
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
   const {errors,warn}=warningsFor(rows.filter(r=>r.key!==regions[6]))
   status.textContent=[...errors,...warn,stale()?'Prikazan je prejšnji zaključek. Preveri ga glede na nove vnose.':'',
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
   const next={key,t:'',n:value,tags:[],landmarks:{},approvedFor:basis(value)}
   if(old)rows.splice(rows.indexOf(old),1)
   if(value)rows.push(next)
   // Only replace an exact, previously generated suffix. Never parse an author's free text.
   if(keepManual){
    const suffix='\n\n'+key+'\n'+previous
    const replace=previous&&original.endsWith(suffix)
    if(replace||(!previous&&!/^\s*zaključek\b/im.test(original))){
     const body=replace?original.slice(0,-suffix.length):original
     draft.value=body+(value?'\n\n'+key+'\n'+value:'')
     sourceVersion=JSON.stringify([mode(),rows])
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
 return {setup,sync,stale}
})()
