// Bind the independent report generator to the current examination and editing controls.
function narrative(input=exam.rows,brief=false){return reportComposer.compose(input,brief)}
narrative.proposal=(input=exam.rows)=>reportComposer.proposal(input)

function setupReportLexicon(){
 const {options,rebuild}=reportLexicon
 const selected=new Set()
 const key='ortopan:wording:v1'
  const status=$('wordStatus')
  const unavailable='Hramba ni na voljo. Izbira velja do osvežitve strani.'
  try{
   const saved=JSON.parse(localStorage.getItem(key)||'[]')
   if(Array.isArray(saved))options.forEach((_,i)=>{if(saved.includes(i))selected.add(i)})
  }catch{status.textContent=unavailable}
  rebuild(selected)
  const controls=options.map(([base,other],i)=>{
   const label=document.createElement('label'),select=document.createElement('select')
   label.textContent=base
   select.id='wordChoice'+i
   for(const name of [base,other]){
    const item=document.createElement('option')
    item.textContent=name;select.append(item)
   }
   select.selectedIndex=Number(selected.has(i))
   select.onchange=()=>{
    if(select.selectedIndex===1)selected.add(i)
    else selected.delete(i)
    update()
   }
   label.append(select);$('wordChoices').append(label)
   return select
  })
  function update(){
   rebuild(selected)
   try{
    if(selected.size)localStorage.setItem(key,JSON.stringify([...selected]))
    else localStorage.removeItem(key)
    status.textContent=selected.size?'Izbira je shranjena v tem brskalniku.':'V uporabi so privzeti izrazi.'
   }catch{status.textContent=unavailable}
   renderedState=undefined
   clearTextExport()
   refreshProse()
  }
  $('wordReset').onclick=()=>{
   selected.clear()
   controls.forEach(el=>el.selectedIndex=0)
   update()
  }
  renderedState=undefined
 }

// Manual edit review. Compare each line separately, ignoring the order of whole lines.
// These lexical hints do not validate free text or establish a diagnosis.
// Distinguish the six tested clinical attributes from general vocabulary changes.
// Compare inflected terms within the same line, after mapping known equivalents.
const attributeRules=[
 ['vrsto kariesa',/karies/,'primarn|sekundarn|koreninsk'],
 ['globino kariesa',/karies/,'sklenin|dentin|pulp'],
 ['homogenost polnitve',/polnit|kanal/,'nehomogen|homogen'],
 ['vzorec izgube kosti',/izgub[^.]*kost|kost[^.]*izgub/,'horizontaln|vertikaln|kombiniran'],
 ['projekcijsko prekrivanje',/prekriv/,'projekcij'],
 ['prileganje prevleke',/prevlek|kron|robov|rob[a-z]* prilegan/,'krat|predolg|dolg|previs|špranj|neustrez|ustrez']
].map(([label,context,stems])=>[label,context,new RegExp('(?:^|[^\\p{L}])('+stems+')','gu')])
function attributeTokens(line){
 const text=line.toLowerCase().replace(/\bheterogen/gu,'nehomogen')
  .replace(/\bprekrat/gu,'krat')
 return attributeRules.map(([,context,pattern])=>context.test(text)?
  Array.from(text.matchAll(pattern),match=>match[1]).join('|'):'')
}
function reportDifferences(original,edited){
 const rules=[
  ['številke zob',/\b(?:[1-4][1-8]|[5-8][1-5])\b(?!\s*(?:mm|%|×))/g],
  ['mere',/(?:več kot |manj kot |približno |[<>]\s*)?\d+(?:[.,]\d+)?(?:\s*×\s*\d+(?:[.,]\d+)?)?\s*(?:mm|%)/gi],
  ['stran',/\b(?:lev|desn)\p{L}*/giu],
  ['ploskve in korenine',/\b(?!V\s+\p{Ll})[MODIVPLB]{1,8}\b|\b(?:[Mm]ezial|[Dd]istal|[Oo]kluzal|[Ii]ncizal|[Vv]estibular|[Ll]ingval|[Pp]alatinal|[Bb]ukal|[Mm]eziobukal|[Dd]istobukal|[Mm]eziolingval|[Dd]istolingval)\p{L}*/gu],
  ['stopnja gotovosti',/\b(?:sum|sumljiv\p{L}*|možen|možna|verjet\p{L}*)\b/giu],
  ['zanikanje',/\b(?:ne|ni|nista|niso|brez)\b/gi],
  ['ugotovitve',/\b(?:karies|zalivk|plomb|prevlek|protetičn|implantat|vsad|vrš|previs|fraktur|radiolucen|periapikal|kanal|apeks|retiniran|manjka|resorpcij|polnit|homogen|nehomogen|sekundarn|primarn|prvem|drugem|pred|prek)\p{L}*|špranj\p{L}*/giu]
 ]
 const labels=[...rules,...attributeRules].map(([label])=>label)
 const collect=text=>{
  const map=new Map()
  for(const line of text.split('\n')){
   const tokens=rules.map(([,re])=>(line.match(re)||[]).map(x=>x.toLowerCase().replace(/\s/g,'').replace(',','.')).join('|'))
   tokens.push(...attributeTokens(line))
   if(!tokens.some(Boolean))continue
   const key=JSON.stringify(tokens)
   if(!map.has(key))map.set(key,{tokens,count:0})
   map.get(key).count++
  }
  return map
 }
 const a=collect(original),b=collect(edited)
 const unmatched=(left,right)=>[...left].flatMap(([key,{tokens,count}])=>Array(Math.max(0,count-(right.get(key)?.count||0))).fill(tokens))
 const before=unmatched(a,b),after=unmatched(b,a)
 if(!before.length&&!after.length)return []
 const signature=(rows,i)=>JSON.stringify(rows.map(r=>r[i]).filter(Boolean).sort())
 const issues=labels.filter((_,i)=>signature(before,i)!==signature(after,i))
 return issues.length?issues:['povezavo med ugotovitvami in mesti v izvidu']
}
let written=false,sourceVersion='',textMode=true
let renderedState,renderedText
function refreshProse(){
 conclusionReview.sync()
 if(renderedState!==reportState){
  renderedText=narrative()
  renderedState=reportState
 }
 if(!written){
  if($('draft').value!==renderedText)$('draft').value=renderedText
  sourceVersion=reportState
 }
 const stale=written&&sourceVersion!==reportState
 const differs=written&&$('draft').value!==renderedText
 if($('changes').hidden!==(!stale&&!differs))$('changes').hidden=!stale&&!differs
 if($('keepText').hidden!==(!stale))$('keepText').hidden=!stale
 const warning=$('reportDifferences')
 const issues=differs?reportDifferences(renderedText,$('draft').value):[]
 warning.hidden=!issues.length
 putText(warning,issues.length?'Ročni zapis se razlikuje od besedila iz vnosov. Preveri '+issues.join(', ')+'.':'')
 const fresh=stale||differs?renderedText:''
 if($('fresh').value!==fresh)$('fresh').value=fresh
 if($('resetText').hidden!==(!written))$('resetText').hidden=!written
 putText($('textState'),stale?'Vnosi so se spremenili. Primerjaj besedili.':written?'Ročno urejen zapis':'Besedilo se sproti posodablja iz vnosov.')
 $('textState').classList.toggle('warn',stale)
}
let copyRevision=0
function clearTextExport(){
 copyRevision++
 if($('report').firstChild)clearPrintCopy()
 putText($('hint'),'')
 if(window.invalidatePDF)window.invalidatePDF()
}
function useProse(on){
 textMode=on
 $('editor').hidden=!on
 for(const id of ['professional','numbered']){
  const state=(id==='professional')===on
  $(id).classList.toggle('on',state);$(id).setAttribute('aria-pressed',String(state))
 }
 clearTextExport()
}
function setupProse(){
 setupReportLexicon()
 conclusionReview.setup()
 $('professional').onclick=()=>useProse(true)
 $('numbered').onclick=()=>useProse(false)
 $('draft').oninput=()=>{
  written=true
  clearTextExport()
  refreshProse();remember("draft")
 }
 $('resetText').onclick=()=>{
  if(!confirm('Ročne popravke zamenjam z novim besedilom iz trenutnih vnosov?'))return
  written=false;refreshProse();clearTextExport();remember()
 }
 $('keepText').onclick=()=>{
  sourceVersion=reportState;refreshProse();clearTextExport();remember()
 }
 useProse(true)
}
function exportLines(){return textMode?$('draft').value.trim().split(/\n/):exam.rows.map(desc)}
function canExport(notify=message=>alert(message)){
 if(conclusionReview.stale()){
  revealReport()
  $('suggestConclusion').scrollIntoView?.({block:'center'})
  notify('Vnosi so se spremenili. Pred izvozom preveri ali odstrani zaključek.')
  return false
 }
 if(textMode&&written&&reportState!==sourceVersion){
  revealReport()
  $('changes').scrollIntoView?.({block:'center'})
  notify('Vnosi so se spremenili. Preveri ročni zapis in ga potrdi ali ponovno sestavi.')
  return false
 }
 if(textMode&&!$('draft').value.trim()){notify('Besedilo izvida je prazno.');return false}
 return true
}
