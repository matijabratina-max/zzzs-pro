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
// Normalize only comparison keys. Keep the exact words for the editor and export.
function comparisonLine(line){
 return line.trim().replace(/\s+/g,' ')
  .replace(/\bplomb\p{L}*/giu,'zalivka')
  .replace(/\bprotetičn\p{L}* kron\p{L}*/giu,'prevleka')
  .replace(/\bvsad(?:ek|k\p{L}*)\b/giu,'implantat')
  .replace(/\bvrš(?:ek|k\p{L}*) korenin\p{L}*/giu,'apeks')
  .replace(/\b(?:kanal\p{L}* )?mb[ -]?([12])\b(?: kanal\p{L}*)?/giu,
   (_,number)=>(number==='1'?'prvem':'drugem')+' meziobukalnem kanalu')
  .replace(/\bpreko\b/gi,'prek').replace(/\bheterogen/gi,'nehomogen')
  .replace(/\bprekrat/gi,'krat').replace(/skleninsko[-‑– ]+cementn/giu,'skleninsko-cementn')
}
// Keep the measured quantity and qualifier. A decimal or a dimension is never
// a tooth number (e.g. neither 12 nor 15 in "12,5 × 15 mm").
const measureRule=/(?:več kot |večj\p{L}* od |presega |manj kot |manjš\p{L}* od |približno |do |[<>] *)?\b\d+(?:[.,]\d+)?(?: *[×x] *\d+(?:[.,]\d+)?)? *(?:mm\b|%)/giu
function reviewTeeth(line){
 return line.replace(measureRule,'').match(/\b(?:[1-4][1-8]|[5-8][1-5])\b/g)||[]
}
function measureTokens(line){
 return (line.match(measureRule)||[]).map(term=>term.toLowerCase()
  .replace(/^(?:več kot|večj\p{L}* od|presega)/u,'>')
  .replace(/^(?:manj kot|manjš\p{L}* od)/u,'<')
  .replace(/ /g,'').replace(/x/g,'×')
  .replace(/[.,](\d+)/g,(_,digits)=>{const fraction=digits.replace(/0+$/,'');return fraction?'.'+fraction:''}))
}
// The same word "ni" can indicate absence or an inability to assess a finding.
// Compare the subject of each generated statement with its assessment.
function assessmentTokens(line){
 const effects=[],implant=[],limits=[]
 for(const part of line.toLowerCase().split(/[;!?]|\.(?!\d)/)){
  const unclear=/\b(?:ni|nista|niso) (?:mogoče|mogoča|ocenljiv)|neocenljiv/.test(part)
  const status=unclear?'unknown':/\b(?:ni|nista|niso|brez)\b/.test(part)?'absent':'present'
  if(/periimplantatn\p{L}* radiolucenc/u.test(part))implant.push(status)
  for(const match of part.matchAll(/dislokacij\p{L}* (zob|korenin)|resorpcij\p{L}* korenin/gu))
   effects.push((match[1]?'shift-'+match[1]:'resorption')+'-'+status)
  if(unclear){
   const subject=part.match(/razvoja korenin|razvoja kron|apeks|zametk|izraščanj|položaj|statusa|višin|globin|dolžin|homogenost|regij|odnosa|roba|nadgradnj|premer|videz|omejenost|prileganj|dislokacij|resorpcij|radiolucenc|obseg|izgub|zgradb|oblik/g)
   limits.push(subject?.sort().join('+')||'unknown')
  }
 }
 return [effects.sort().join('|'),implant.join('|'),limits.sort().join('|')]
}
// Compare inflected terms within their clinical context.
const attributeRules=[
 ['vrsto kariesa',/karies/,'primarn|sekundarn|koreninsk'],
 ['globino kariesa',/karies/,'skleninsko-cementn|sklenin|dentin|pulp'],
 ['homogenost polnitve',/polnit|kanal/,'nehomogen|homogen'],
 ['vzorec izgube kosti',/izgub[^.]*kost|kost[^.]*izgub/,'horizontaln|vertikaln|kombiniran'],
 ['projekcijsko prekrivanje',/prekriv/,'projekcij'],
 ['prileganje prevleke',/prevlek|kron|robov|rob[a-z]* prilegan/,'krat|predolg|dolg|previs|špranj|neustrez|ustrez'],
 ['lego kariesa',/karies/,'na istem mestu|ob istem robu'],
 ['vrsto in lego resorpcije',/resorpcij/,'patološk|fiziološk|zunanj|notranj|apikaln|cervikaln|srednj\\p{L}* tretjin'],
 ['smer in mesto frakture',/fraktur/,'prečn|vzdolžn|poševn|na kroni|na korenin|na zobnem vratu'],
 ['lego zaostale korenine',/zaostal\p{L}* korenin/u,'nad |pod |v nivoju |v višini '],
 ['endodontsko zdravljenje',/endodont|instrument|zatič/,'endodontsko (?:ne)?zdravlj|odlomljen|instrument|zatič'],
 ['implantat',/implantat/,'implantat'],
 ['čeljust',/čeljust/,'zgornj|spodnj'],
 ['vrsto meritve',/mm\b/,'širin|višin|premer|globin'],
 ['lastnosti spremembe',/sprememb|lezij/,'ovaln|okrogl|lobuliran|nepraviln|unilokularn|multilokularn|(?:ne)?(?:jasno|ostro) omejen|(?:delno |ne)?kortificiran'],
 ['odnos do sosednjih struktur',/sinus|kanal|sosednj/,'neposredni bližini|odmik|prekinitev konture|med koreninami|ob kroni|v projekciji apeks'],
 ['ugotovitve v sinusu',/sinus/,'nivo tekočin|tujek|pnevmatizacij|prekinitev dna|ob dnu|medialno|lateralno|zgoraj|centralno']
].map(([label,context,stems])=>[label,context,new RegExp('(?:^|[^\\p{L}])('+stems+')','gu')])
function attributeTokens(line){
 const text=line.toLowerCase()
 return attributeRules.map(([,context,pattern])=>context.test(text)?
  Array.from(text.matchAll(pattern),match=>match[1]).join('|'):'')
}
// A change of canal or lesion appearance needs both versions for review.
// Keep each filling's attributes together, including the exception after a comma.
const reviewLabels=['kanal in lastnosti polnitve','videz spremembe','učinke na zobe ali korenine',
 'oceno periimplantatne radiolucence','omejitve ocenljivosti']
function fillingTokens(line){
 if(!/polnit|kanal|\bMB[ -]?[12]\b/i.test(line))return ''
 const clauses=line.toLowerCase().replace(/(\d),(\d)/g,'$1.$2').replace(/(\d)mm\b/g,'$1 mm')
  .split(/[;!?]|\.(?!\d)|,\s*(?=v\s)/)
 const fillings=[]
 for(const part of clauses){
  if(!/polnit|\bmb[12]\b/.test(part)&&(!/kanal/.test(part)||/mandibularn/.test(part)))continue
  const sites=part.match(/\b(?:(?:mb[12]?|ml|db|dl|p|d|b|l)\b|prv|drug|obeh|meziobukal|distobukal|meziolingval|distolingval|bukal|lingval|palatinal|distal)/gu)||[]
  const endpoint=measureTokens(part).concat(part.match(/(?:pred|do|prek) apeks|dolžin/gu)||[])
  const texture=part.match(/\b(?:ne)?homogen/gu)||[]
  const visibility=part.match(/\b(?:(?:ni|nista|niso|brez)\b|vidn|polnit|ocen)/gu)||[]
  fillings.push([sites,endpoint,texture,visibility.sort()])
 }
 return fillings.length?JSON.stringify(fillings):''
}
function appearanceTokens(line){
 const terms=line.toLowerCase().match(/\b(?:radiolucent|radiopač|mešan(?=\p{L}*\s+(?:periapikal|sprememb|lezij|videz)))/gu)
 return terms?.join('|')||''
}
function locationTokens(line){
 // An unordered list of roots of one lesion is independent of their order.
 // Do not reorder the sites of individual findings or measurements.
 const tokens=line.match(/\b(?!V\s+\p{Ll})[MODIVPLB]{1,8}\b|\b(?:[Mm]ezial|[Dd]istal|[Oo]kluzal|[Ii]ncizal|[Vv]estibular|[Ll]ingval|[Pp]alatinal|[Bb]ukal|[Mm]eziobukal|[Dd]istobukal|[Mm]eziolingval|[Dd]istolingval)\p{L}*/gu)||[]
 if(tokens.length===2&&line.includes(tokens.join(' in ')+' korenin'))tokens.sort()
 return tokens
}
function reviewReport(original,edited){
 const rules=[
  ['številke zob',reviewTeeth],
  ['mere',measureTokens],
  ['stran',s=>s.match(/\b(?:lev|desn)/gi)],
  ['ploskve in korenine',locationTokens],
  ['stopnjo gotovosti',s=>s.match(/\b(?:sum|sumljiv\p{L}*|možen|možna|verjet\p{L}*)\b/giu)],
  ['zanikanje',s=>s.match(/\b(?:ne|ni|nista|niso|brez)\b/gi)],
  ['ugotovitve',s=>s.match(/\b(?:karies|zalivk|prevlek|implantat|previs|fraktur|radiolucen|periapikal|kanal|apeks|retiniran|manjka|resorpcij|polnit|homogen|nehomogen|sekundarn|primarn|prvem|drugem|pred|prek)|špranj/gi)]
 ]
 const labels=[...rules,...attributeRules].map(([label])=>label).concat(reviewLabels)
 // Repeated on every edit. Match identical lines (with multiplicity) before
 // scanning clinical terms, so reordering or changing one line stays cheap.
 const source=original.split('\n'),target=edited.split('\n'),balance=new Map()
 for(const line of source)balance.set(line,(balance.get(line)||0)+1)
 for(const line of target)balance.set(line,(balance.get(line)||0)-1)
 const collect=(lines,step)=>{
  const map=new Map()
  for(const line of lines){
   const count=balance.get(line)
   if(Math.sign(count)!==step)continue
   balance.set(line,count-step)
   const normalized=comparisonLine(line)
   const tokens=rules.map(([,read])=>(read(normalized)||[]).join('|').toLowerCase())
   tokens.push(...attributeTokens(normalized))
   const details=[fillingTokens(normalized),appearanceTokens(normalized),...assessmentTokens(normalized)]
   for(const value of details)tokens.push(value?tokens[0]+'#'+value:'')
   if(!tokens.some(Boolean))continue
   const key=JSON.stringify(tokens)
   if(!map.has(key))map.set(key,[])
   map.get(key).push({tokens,line})
  }
  return map
 }
 const a=collect(source,1),b=collect(target,-1)
 const unmatched=(left,right)=>[...left].flatMap(([key,rows])=>rows.slice(right.get(key)?.length||0))
 const before=unmatched(a,b),after=unmatched(b,a)
 if(!before.length&&!after.length)return {issues:[],before,after}
 const signature=(rows,i)=>JSON.stringify(rows.map(r=>r.tokens[i]).filter(Boolean).sort())
 const issues=labels.filter((_,i)=>signature(before,i)!==signature(after,i))
 if(!issues.length)issues.push('povezavo med ugotovitvami in mesti v izvidu')
 return {issues,before,after}
}
function reportDifferences(original,edited){return reviewReport(original,edited).issues}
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
 exportReview.reset()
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
  notify('Pred izvozom preveri zaključek glede na trenutne vnose ali ga odstrani.')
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
