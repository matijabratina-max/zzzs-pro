// Selection is transient and never stored as a clinical finding.
let tooth=''
const part=()=>fields.indexOf(key())
let structureFocus=''
const activeArea=i=>{ $('region').value=fields[i];select('') }
let previousArea=0
function view(area){
 const selected=key(),joint=jointKeys.includes(selected),neck=otherRegions.includes(selected)
 const anatomy=area||neck
 if(!area&&!joint&&!neck)setHidden($('jawBlock'),false)
 setHidden($('jointSection'),!joint)
 setHidden($('anatomy'),!anatomy);setHidden($('dentition'),anatomy||joint)
 setHidden($('adjacent'),!neck);setHidden($('mapPane'),neck)
 for(const [id,on] of [['teethTab',!anatomy&&!joint],['areaTab',area],['showJoints',joint],['showNeck',neck]]){
 $(id).classList.toggle('on',on);pressed($(id),on)
 }
}
let lastJoint=jointNames[0]
function chooseRegion(k){$('region').value=k;select('')}
function moveRegion(direction){
 const items=jointKeys.includes(key())?jointKeys:!$('jawBlock').hidden?[...fields,...otherRegions]:otherRegions.includes(key())?otherRegions:fields
 const i=items.indexOf(key())
 if(i>=0)chooseRegion(items[(i+items.length+direction)%items.length])
 else {const list=activeTeeth();select(list[(list.indexOf(tooth)+list.length+direction)%list.length])}
}
function key(){return tooth||$('region').value}
function record(){return exam.get(key())}
function prepareSelection(t,focus=''){
 structureFocus=focus
 clearMulti()
 putText($('conflict'),'')
 if(!t)setBrush(-1)
 tooth=t
 const i=part()
 if(i>=0)previousArea=i;else if(t&&[...fields,...extras].includes($('region').value))$('region').selectedIndex=0
 const extra=extras.includes(key())
 if(jointKeys.includes(key()))lastJoint=key()
 view(i>=0)
 $('selected').textContent=extra?key():i>=0?fields[i]:t?'Zob '+t:'Splošni pregled'
 setHidden($('regions'),!!t||i>=0||extra)
 const hideNav=!t&&i<0&&!extra
 setHidden($('prev'),hideNav);setHidden($('next'),hideNav)
 $('general').classList.toggle('on',!t)
 $('note').value=record()?.n||''
 $('noteLabel').textContent=t?'Opis za zob '+t:'Opis · '+key()
}
function select(t,apply=-1,focus=''){
 prepareSelection(t,focus)
 // A successful quick entry already renders the updated selection.
 if(apply<0||!changeTooth(apply,true))render()
 if(t&&!selectionFrame)selectionFrame=requestAnimationFrame(revealSelectedTooth)
}
// Batch layout reads after rendering. A later selection supersedes pending scrolling.
let selectionFrame=0
function revealSelectedTooth(){
 selectionFrame=0
 if(!tooth||$('dentition').hidden||$('analysis').hidden)return
 if(isMilk(tooth)){
  $('milkGrid').querySelector('[data-tooth="'+tooth+'"]')?.scrollIntoView?.({block:'nearest',inline:'nearest'})
  return
 }
 const wrap=$('scroll'),grid=$('grid')
 if(grid.scrollWidth<=wrap.clientWidth)return
 const b=grid.children[teeth.indexOf(tooth)]
 const delta=b.getBoundingClientRect().left-wrap.getBoundingClientRect().left
 if(delta<0||delta+b.offsetWidth>wrap.clientWidth)wrap.scrollLeft+=delta-wrap.clientWidth/2
}
// Selection is transient. Only a confirmed batch enters the examination history.
const multiTeeth=new Set(),multiNodes=new Map()
let multiActive=false
function clearMulti(){
 if(!multiActive)return
 multiActive=false
 multiTeeth.clear()
 $('multiNumbers').textContent=$('multiProblem').textContent=''
 $('multiCount').textContent='Izbor (0)'
 $('multiApply').disabled=true
 syncMulti()
}
function paintMulti(t){
 const picked=multiTeeth.has(t)
 for(const el of [multiNodes.get(t),...(jawTargets.get('tooth'+t)||[])]){
  if(!el)continue
  el.classList.toggle('picked',picked)
  if(multiActive)pressed(el,picked)
  else if(el.dataset.tooth)pressed(el,t===tooth)
  else el.removeAttribute('aria-pressed')
 }
}
// Pair the grid with the indexed SVG targets on entry and after a redraw.
function syncMulti(){
 setHidden($('multiBar'),!multiActive)
 setHidden($('formBox'),multiActive)
 pressed($('multiToggle'),multiActive)
 if(multiActive){
  multiNodes.clear()
  for(const id of ['grid','milkGrid']){
   for(const el of $(id).children)multiNodes.set(el.dataset.tooth,el)
  }
 }
 for(const t of multiNodes.keys())paintMulti(t)
 if(!multiActive){multiNodes.clear();return}
 syncMultiControls()
}
function syncMultiControls(){
 setHidden($('multiProblem'),true)
 $('multiTool').value=String(brush)
 $('multiCount').textContent='Izbor ('+multiTeeth.size+')'
 $('multiNumbers').textContent=multiTeeth.size?[...multiTeeth].sort().join(', '):'Klikni ali tapni zobe'
 $('multiApply').disabled=!multiTeeth.size||brush<0
}
function applyMulti(){
 if(!multiActive||examIdentity.locked||!multiTeeth.size||brush<0)return
 const {name,errors,updates}=chartActions.batch(exam.rows,activeTeeth(),multiTeeth,brush)
 if(errors.length||!updates.length){
  $('multiProblem').textContent=errors.length?'Brez sprememb. '+errors.join(' '):'Vsi izbrani zobje že imajo to oznako.'
  setHidden($('multiProblem'),false)
  return
 }
 const warnings=updates.flatMap(({t,tags})=>newPairWarnings(t,tags,exam.get(t)))
 if(!approvePairs(warnings))return
 exam.batch(updates)
 const changed=updates.map(u=>u.t).sort().join(', ')
 clearMulti()
 setBrush(-1)
 render()
 $('action').textContent=name+' · dodano na zobeh '+changed
}
function cancelMulti(){
 clearMulti()
 setBrush(-1)
}
function togglePickedTooth(t){
 if($('dentition').hidden||!$('structureTools').hidden)$('teethTab').click()
 multiActive=true
 detailOnNext=false
 if(!multiTeeth.delete(t))multiTeeth.add(t)
 if(!multiNodes.size)syncMulti()
 else {paintMulti(t);syncMultiControls()}
}
