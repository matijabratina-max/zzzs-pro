// Run from the application root with jsdom 26 and pdftotext installed.
// This test runs the real app scripts. No network, clipboard or printer is used.
const {JSDOM}=require('jsdom')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const {execFileSync}=require('node:child_process')
const dom=new JSDOM(fs.readFileSync('index.html','utf8'),{
 url:'https://test.invalid/',runScripts:'outside-only',pretendToBeVisual:true
})
const w=dom.window,doc=w.document
const $=id=>doc.getElementById(id)
const errors=[],copies=[],prints=[],prompts=[]
w.addEventListener('error',e=>errors.push(e.error))
w.navigator.clipboard={writeText:async text=>copies.push(text)}
w.print=()=>{w.onbeforeprint();prints.push($('report').textContent);w.dispatchEvent(new w.Event('afterprint'))}
w.confirm=message=>{prompts.push(message);return true}
w.alert=message=>{throw Error(message)}
w.scrollTo=w.Element.prototype.scrollIntoView=()=>{}
w.matchMedia=()=>({matches:false,addEventListener(){}})
w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
w.HTMLDialogElement.prototype.close=function(){this.open=false}
const run=(code,filename)=>vm.runInContext(code,dom.getInternalVMContext(),{filename})
function load(name){run(fs.readFileSync(name,'utf8'),name)}
for(const script of doc.querySelectorAll('script[src]'))load(script.getAttribute('src').split('?')[0])
function input(id,value){
 $(id).value=value
 $(id).dispatchEvent(new w.Event('input',{bubbles:true}))
 $(id).dispatchEvent(new w.Event('change',{bubbles:true}))
}
function click(id){$(id).click();assert.deepEqual(errors,[])}
function openExam(){
 input('chartNumber','TEST-17')
 input('scanDate','2025-03-03')
 click('beginAnalysis')
 assert(!$('analysis').hidden)
 run("exam.save('17','17',{tags:[choices[1]]});render()")
 click('reportToggle')
 assert.match($('draft').value,/Zob 17 manjka/)
}
const reason='Simulirana razlika za preizkus izvoznega obrazca.'
function approve(){
 input('discrepancyReason',reason)
 assert($('discrepancyConfirm').disabled)
 click('discrepancyCheck')
 assert(!$('discrepancyConfirm').disabled)
 click('discrepancyConfirm')
 assert(!$('discrepancyDialog').open)
}
function documented(text){
 assert.match(text,/Potrjeno neskladje/)
 assert.match(text,/FDI · vnosi 17 · ročni izvid 27/)
 assert(text.includes(reason))
 assert.match(text,/Čas potrditve na napravi/)
 assert.match(text,/OSNUTEK/)
}
async function test(){
 openExam()
 const original=$('draft').value
 click('copy')
 assert.equal(copies.length,1)
 assert(!copies[0].includes('Potrjeno neskladje'))
 input('draft',original.replace('17','27'))
 for(const id of ['copy','printBtn','downloadPDF','textPDF']){
  click(id)
  assert($('discrepancyDialog').open,id)
  assert.match($('discrepancyList').textContent,/Zob 17 manjka.*Zob 27 manjka/s)
  assert($('discrepancyConfirm').disabled)
  input('discrepancyReason','  \n  ')
  click('discrepancyCheck')
  assert($('discrepancyConfirm').disabled)
  click('discrepancyCancel')
  assert.equal($('discrepancyReason').value,'')
  assert.equal(copies.length,1)
  assert.equal(prints.length,0)
  assert.equal($('confirmPDF'),null)
 }
 click('copy')
 approve()
 assert.equal(copies.length,2)
 documented(copies[1])
 assert(!copies[1].includes('Zob 17 manjka'))
 for(const format of ['report','both','figures']){
  input('pdfFormat',format)
  click('printBtn')
  documented(prints.at(-1))
  assert.equal(prints.at(-1).split(reason).length,2)
 }
 console.log('Copy, print, cancellation and blank input checks passed.')
 w.jspdf=require('../jspdf.umd.min.js')
 load('report-font.js')
 const files=[]
 w.captureFile=file=>files.push(file)
 // Stand in for rasterizing diagrams and the OS file chooser only.
 run("pdfImage=async()=>({data:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',ratio:0.25});presentReport=captureFile")
 for(const format of ['report','both','figures']){
  input('pdfFormat',format)
  click('downloadPDF')
  assert($('confirmPDF'))
  await $('confirmPDF').onclick()
  assert.equal(files.length,1,$('pdfNotice').textContent)
  const data=Buffer.from(await files.pop().arrayBuffer())
  const dir=fs.mkdtempSync(require('node:os').tmpdir()+'/ortopan-')
  const pdf=dir+'/test.pdf'
  fs.writeFileSync(pdf,data)
  const text=execFileSync('pdftotext',[pdf,'-'],{encoding:'utf8',timeout:5000,stdio:['ignore','pipe','inherit']}).replace(/\s+/g,' ')
  fs.unlinkSync(pdf);fs.rmdirSync(dir)
  documented(text)
  assert.equal(text.includes('Zob 27 manjka.'),format!=='figures')
  console.log('Verified extracted PDF text for '+format)
 }
 click('reviseReview')
 assert.equal($('discrepancyReason').value,reason)
 assert(!$('discrepancyCheck').checked)
 input('discrepancyReason','Popravljena obrazložitev za test.')
 click('discrepancyCheck')
 click('discrepancyConfirm')
 click('copy')
 assert(copies.at(-1).includes('Popravljena obrazložitev'))
 assert(!copies.at(-1).includes(reason))
 input('draft',original.replace('17','16'))
 assert($('reviewReceipt').hidden)
 click('textPDF')
 assert($('discrepancyDialog').open)
 approve()
 assert($('confirmPDF'))
 input('draft',original)
 assert(!$('confirmPDF'))
 click('copy')
 assert(!copies.at(-1).includes(reason))
 assert(!$('discrepancyDialog').open)
 for(const [a,b] of [['Levi sinus','Desni sinus'],['Premer 2,5 mm','Premer 12,5 mm'],['Ni vidne spremembe','Vidne spremembe']]){
  run("exam.save('17','17',{n:"+JSON.stringify(a)+"});render()")
  click('resetText')
  const generated=$('draft').value
  assert(generated.includes(a),generated)
  input('draft',generated.replace(a,b))
  click('copy')
  assert($('discrepancyDialog').open)
  click('discrepancyCancel')
 }
 click('resetText')
 run("exam.save('17','17',{n:''});render()")
 input('draft',original.replace('17','27'))
 click('printBtn')
 approve()
 documented(prints.at(-1))
 run("exam.save('18','18',{tags:[choices[1]]});render()")
 assert($('reviewReceipt').hidden)
 click('downloadPDF')
 assert.match($('pdfNotice').textContent,/Vnosi so se spremenili/)
 assert(!$('discrepancyDialog').open)
 click('keepText')
 click('copy')
 assert($('discrepancyDialog').open)
 click('discrepancyCancel')
 click('resetText')
 run("conclusionReview.write('Zob 27 manjka.');render()")
 click('numbered')
 click('copy')
 assert($('discrepancyDialog').open)
 assert.match($('discrepancyList').textContent,/27/)
 click('discrepancyCancel')
 run("exam.reset();exam.save('17','17',{tags:[choices[5],choices[7]],finding:[7,{prost:'Brez nadgradnje'}]});render()")
 click('downloadPDF')
 assert(!$('discrepancyDialog').open)
 assert.equal($('confirmPDF'),null)
 assert.match($('pdfNotice').textContent,/Brez nadgradnje/)
 // Isolate the original regression: even a fully reviewed non-draft
 // must not skip the discrepancy gate. Leave all other checks in place.
 run("exam.reset();exam.save('17','17',{tags:[choices[1]]});render();pendingSections=()=>[]")
 click('professional')
 input('draft',original.replace('17','27'))
 const before=copies.length
 click('copy')
 assert.equal(copies.length,before)
 assert($('discrepancyDialog').open)
 input('discrepancyReason','...')
 click('discrepancyCheck')
 assert($('discrepancyConfirm').disabled)
 input('discrepancyReason',reason)
 click('discrepancyConfirm')
 assert.equal(copies.length,before+1)
 assert(!copies.at(-1).includes('OSNUTEK'))
 assert(copies.at(-1).includes(reason))
 assert(!run('snapshot()').includes(reason))
 const saved=run('snapshot()')
 run('restore('+JSON.stringify(saved)+')')
 click('copy')
 assert($('discrepancyDialog').open)
 assert.equal($('discrepancyReason').value,'')
 click('discrepancyCancel')
 click('resetText')
 run("exam.reset();exam.save('17','17',{tags:[choices[10]],finding:[10,{mes:'0 %',dist:'0 %'}]});render()")
 click('copy')
 assert($('discrepancyDialog').open)
 assert.match($('discrepancyList').textContent,/obe oceni pa sta 0 %/)
 click('discrepancyCancel')
 click('newCase')
 assert(!$('intake').hidden)
 assert.equal($('reviewRecord').textContent,'')
 assert.equal($('discrepancyList').textContent,'')
 console.log('Final report, session restore, conflicting inputs and reset passed.')
 await new Promise(resolve=>setImmediate(resolve))
 assert.deepEqual(errors,[])
 console.log('Edit, invalidation, new differences, stale text, conclusion and hard stops passed.')
}
test().finally(async()=>{await new Promise(resolve=>setTimeout(resolve,20));w.close()})
