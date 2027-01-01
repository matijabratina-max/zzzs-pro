// Display original and edited excerpts for comparison. Document the discrepancy
// separately from clinical findings so rejected wording never becomes a finding.
const exportReview=(()=>{
 let accepted=null
 const state=()=>JSON.stringify([caseData(),exam.rows,[...exam.checks],textMode,
  textMode?$('draft').value:null,written,sourceVersion])
 function comparison(original,edited){
  const {issues,before,after}=reviewReport(original,edited)
  // Cover quantities without units and changes of location or uncertainty
  // outside the terminology recognized by the line-by-line comparison.
  const numbers=s=>s.match(/\d+(?:[.,]\d+)?/g)?.map(n=>Number(n.replace(',','.'))).join('|')||''
  const terms=s=>s.toLowerCase().split(/[^a-zčšž]+/).filter(t=>/^(lev|desn|odsot|prisot|mezial|distal|palatinal|bukal|lingval|vidn|nakaz|sum|možn|verjetn|nejas|neocen)|^(brez|ni|niso|ne|nista|negre)$/.test(t)).join('|')
  const changed=read=>{
   const tokens=text=>text.split('\n').map(read).filter(Boolean).sort().join('\n')
   return tokens(original)!==tokens(edited)
  }
  if(!issues.length&&changed(numbers))issues.push('številčne podatke')
  if(!issues.length&&changed(terms))issues.push('lego, prisotnost ali negotovost ugotovitve')
  if(!issues.length)return null
  const lines=rows=>rows.map(r=>r.line).join('\n')
  const from=lines(before)||(!after.length?original:'')
  const to=lines(after)||(!before.length?edited:'')
  const notes=['Razlike med vnosi in ročnim izvidom se nanašajo na '+issues.join(', ')+'.']
  const values=(label,read)=>{
   const a=read(from).join(', '),b=read(to).join(', ')
   if(a!==b)notes.push(label+' · vnosi '+(a||'—')+' · ročni izvid '+(b||'—'))
  }
  values('FDI',reviewTeeth)
  values('Meritve',s=>s.match(measureRule)||[])
  values('Stran',s=>s.match(/\b(?:lev|desn)\p{L}*/giu)||[])
  return {notes,from,to}
 }
 function collect(discrepancies){
  const groups=[]
  const permanent=permanentFindings()
  const notes=[...discrepancies]
  if(permanent.length)notes.push('Mlečna denticija z oznakami stalnih zob '+permanent.join(', ')+'.')
  if(notes.length)groups.push({notes})
  const stored=exam.get(regions[6])?.n
  const manual=textMode&&written
  const draft=$('draft').value
  if(manual){
   const diff=comparison(narrative(),draft)
   if(diff)groups.push(diff)
  }
  const conclusion=manual?draft.split(/^\s*Zaključek\s*:?\s*$/im).slice(1).join('\n').trim():stored
  if(manual&&stored&&!conclusion)groups.push({notes:['Ročni izvid nima jasno označenega zaključka iz vnosov.']})
  if(conclusion){
   const proposal=narrative.proposal()
   const messages=conclusionIssues(proposal,conclusion,false)
   // A proposal can omit e.g. missing teeth. Check new FDI references even then.
   const known=new Set([...exam.rows.filter(r=>r.t).map(r=>r.t),...reviewTeeth(narrative(exam.rows.filter(r=>r.key!==regions[6])))])
   const extra=[...new Set(reviewTeeth(conclusion).filter(t=>!known.has(t)))]
   if(extra.length)messages.push('Zaključek omenja številke zob brez ustreznega vnosa – '+extra.join(', ')+'.')
   if(messages.length)groups.push({notes:messages.map(s=>'Zaključek · '+s),from:proposal,to:conclusion,summary:true})
  }
  return groups
 }
 function reset(){
  accepted=null
  $('reviewReceipt').hidden=true
  $('reviewRecord').textContent=''
  if($('discrepancyDialog').open)close()
 }
 function close(){
  const dialog=$('discrepancyDialog')
  dialog.close()
  $('discrepancyList').replaceChildren()
  $('discrepancyReason').value=''
  $('discrepancyCheck').checked=false
  $('discrepancyForm').onsubmit=null
 }
 function display(groups,resume){
  const key=state()
  const dialog=$('discrepancyDialog'),reason=$('discrepancyReason'),check=$('discrepancyCheck')
  const confirmButton=$('discrepancyConfirm'),list=$('discrepancyList')
  const add=(parent,tag,text)=>{
   const node=document.createElement(tag)
   node.textContent=text
   parent.append(node)
   return node
  }
  list.replaceChildren()
  for(const group of groups){
   const item=add(list,'div','')
   for(const note of group.notes)add(item,'p',note)
   if(group.from!==undefined){
    const pair=add(item,'div','')
    pair.className='reviewPair'
    for(const [title,value] of [[group.summary?'Predlog':'Iz vnosov',group.from],[group.summary?'Zaključek':'Ročni izvid',group.to]]){
     const column=add(pair,'div','')
     add(column,'strong',title)
     add(column,'div',value||'Brez ustreznega zapisa')
    }
   }
  }
  reason.value=accepted?.reason||''
  check.checked=false
  const explanation=()=>reason.value.trim().replace(/\s+/g,' ')
  const valid=()=>check.checked&&/\p{L}/u.test(explanation())
  const validate=()=>{confirmButton.disabled=!valid()}
  reason.oninput=validate
  check.onchange=validate
  validate()
  $('discrepancyCancel').onclick=close
  dialog.oncancel=event=>{event.preventDefault();close()}
  $('discrepancyForm').onsubmit=event=>{
   event.preventDefault()
   if(!valid())return
   if(state()!==key){close();reset();alert('Podatki so se spremenili. Znova preveri izvid.');return}
   const value=explanation()
   const stamp=new Date().toLocaleString('sl-SI',{dateStyle:'medium',timeStyle:'medium'})
   const lines=[...groups.flatMap(g=>g.notes),'Obrazložitev – '+value,
    $('discrepancyConsent').textContent.trim(),'Čas potrditve na napravi – '+stamp]
   close()
   clearTextExport()
   accepted={key,reason:value,lines,groups}
   $('reviewReceipt').hidden=false
   $('reviewRecord').textContent=lines.join('\n')
   resume?.()
  }
  confirmButton.textContent=resume?'Potrdi in nadaljuj':'Shrani potrditev'
  dialog.showModal()
  dialog.scrollTop=0
 }
 function verify(groups,resume){
  if(accepted&&accepted.key===state())return true
  reset()
  if(!groups.length)return true
  display(groups,resume)
  return false
 }
 function setup(){
  $('reviseReview').onclick=()=>{
   if(accepted?.key===state())display(accepted.groups)
   else reset()
  }
 }
 // Never restore an approval from undo or session storage.
 function record(){
  if(!accepted)return []
  if(accepted.key!==state())throw Error('Potrditev ne velja za ta izvid.')
  return [...accepted.lines]
 }
 return {setup,reset,verify,collect,record}
})()
