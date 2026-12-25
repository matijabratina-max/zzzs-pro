;(()=>{
const panel=$('compare'),draft=$('draft'),after=$('afterAI'),model=$('aiModel')
let task=null, undo=null, ready=false, busy=false
const status=s=>$('aiStatus').textContent=s
const original=()=>({text:draft.value,state:reportState,written})
const matches=x=>x&&x.text===draft.value&&x.state===reportState
let key=""
async function post(path,data,signal){
 const r=await fetch('http://127.0.0.1:47831/'+path,{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',method:'POST',headers:{'Content-Type':'application/json','X-Session':key},body:JSON.stringify(data),signal,redirect:'error'})
 if(!r.ok)throw Error(String(r.status))
 return r.json()
}
function controls(){
 $('aiStart').disabled=busy||!ready||!!task
 $('aiStop').hidden=!task
 $('aiCheck').disabled=busy||!!task
 model.disabled=$('aiStyle').disabled=!!task
 $('aiUndo').hidden=!undo||!!task
}
async function check(){
 if(busy||task)return
 key=$('pairKey').value.trim()
 $('pairKey').value=''
 if(!/^[A-Za-z0-9_-]{43}$/.test(key)){key='';status('Prilepi celotno kodo iz lokalnega OrtoPana.');return}
 busy=true;ready=false;controls();model.hidden=true
 status('Preverjam lokalno povezavo …')
 try{
  const {models}=await post('models',{})
  model.replaceChildren(...models.map(m=>new Option(m,m)))
  ready=models.length>0;model.hidden=!ready
  status(ready?'Ollama je povezana. Izberi slog.':'Manjka model. V terminalu zaženi ollama pull qwen3:4b in preveri povezavo.')
 }catch(e){status(e.message==='403'?'Koda ni veljavna. Kopiraj novo kodo.':'Preveri, ali sta zagnana novi OrtoPan AI in Ollama. Če brskalnik blokira povezavo, uporabi lokalno okno.')}
 finally{busy=false;controls();if(!ready)key=''
 $('toolsAI').hidden=!ready;$('setupAI').hidden=ready}
}
function discard(){
 task?.controller.abort();task=null
 panel.close();after.value=$('beforeAI').value=$('aiWarning').textContent=''
 $('aiAgree').checked=false;controls()
}
window.onReportChange=()=>{
 if(task){discard();status('Vnos se je spremenil. Prejšnji predlog je odstranjen.')}
 undo=null;controls()
}
function review(){
 const a=task.text,b=after.value.trim()
 const tokens=(s,re)=>(s.toLowerCase().match(re)||[]).map(x=>x.replace(/\s/g,'')).join('|')
 const changed=re=>tokens(a,re)!==tokens(b,re)
 const warnings=[]
 if(changed(/[<>≤≥±]?\s*\d+(?:[.,]\d+)?(?:\s*(?:mm|cm|%|°))?/g))warnings.push('številke ali meritve')
 if(changed(/\b(?:ni|ne|niso|nista|brez|sum\w*|možn\w*|verjetn\w*)\b/g))warnings.push('zanikanje ali gotovost')
 if(changed(/\b(?:lev|desn|mezial|distal|palatinal|bukal|lingval|meziobukal|distobukal|zgornj|spodnj)\w*/g))warnings.push('lega ali stran')
 const codes=s=>(s.match(/\b(?:MB[12]?|ML|DB|DL|[MODVIPLB]{1,6})\b/g)||[]).filter(x=>x!=='V').join('|')
 if(codes(a)!==codes(b))warnings.push('kanali ali ploskve')
 const problem=!b?'Predlog je prazen.':a.trim()===b?'Besedilo je enako izvirniku.':warnings.length?'Popravi odstopanja pred potrditvijo – '+warnings.join(', ')+'.':'Samodejna primerjava ne zazna vseh sprememb pomena. Preberi obe besedili.'
 $('aiWarning').textContent=problem
 $('aiAccept').disabled=!b||b===a.trim()||!!warnings.length||!$('aiAgree').checked
}
$('aiCheck').onclick=check
$('aiStart').onclick=async()=>{
 if(!canExport())return
 if(draft.value.length>5000)return status('Izvid presega omejitev 5000 znakov. Uredi ga ročno.')
 const job=task={...original(),controller:new AbortController()}
 controls();status('Model pripravlja predlog. Prvi zagon lahko traja nekaj minut.')
 try{
  const result=await post('edit',{text:job.text,style:$('aiStyle').value,model:model.value},job.controller.signal)
  if(job!==task)return
  if(!matches(job)){discard();return}
  $('beforeAI').value=job.text;after.value=result.text
  status('Predlog čaka na pregled.');review();panel.showModal()
 }catch(e){
  if(task!==job)return
  discard();status(e.message==='422'?'Nepopoln odgovor je zavržen. Izvirnik je ohranjen.':'Obdelava ni uspela. Preveri Ollamo in razpoložljivi pomnilnik.')
 }
}
function reject(){discard();status('Izvirnik je ohranjen.')}
$('aiReject').onclick=$('aiStop').onclick=reject
panel.oncancel=e=>{e.preventDefault();reject()}
after.oninput=()=>{$('aiAgree').checked=false;review()}
$('aiAgree').onchange=review
$('aiAccept').onclick=()=>{
 review()
 if(!matches(task)||$('aiAccept').disabled)return
 const prev=original(),next=after.value.trim()
 discard();draft.value=next;draft.dispatchEvent(new Event('input'))
 undo=prev;controls();status('Potrjeno besedilo je pripravljeno za izvoz.')
}
$('aiUndo').onclick=()=>{
 if(!undo||undo.state!==reportState)return
 draft.value=undo.text;written=undo.written;clearTextExport();refreshProse();status('Povrnjen je izvirnik.')
}
$('unpair').onclick=()=>{
 discard();key='';ready=false;controls()
 $('toolsAI').hidden=true;$('setupAI').hidden=false
 status('Povezava je prekinjena. Izvid je ohranjen.')
}
$('pairKey').onkeydown=e=>{if(e.key==='Enter')check()}
controls()
})()
