// Capture the same identifiers, draft status and approved text for every export.
function reportTitle(){return confirmed.size===sections.length?'RTG izvid':'OSNUTEK · RTG izvid'}
function exportSnapshot(){
 return {title:reportTitle(),meta:caseData(),entries:exportLines(),prose:textMode}
}
function summary(data=exportSnapshot()){
 return [data.title+' · ROČNI PREGLED',...caseLines(data.meta),'',...data.entries].join('\n')
}
function ready(notify=message=>alert(message),approve){
 if(!checkDates(true)){
  if(approve)notify($('dateProblem').textContent)
  else $('dateProblem').scrollIntoView?.({block:'center'})
  return false
 }
 if(!exam.rows.length&&!(textMode&&written)){notify('Dodaj vsaj en zapis.');return false}
 return canExport(notify)&&checkExport(notify,approve)
}

function landmarkFigures(){
 const figures=[]
 for(const r of exam.rows){
  if(!structures(r).length)continue
  const i=fields.indexOf(r.key)
  figures.push([r.key,i<2?sinusDrawing(i+1,r.landmarks):jawDrawing(jawSide(i),r.landmarks),i<2?sinusNote:schemeNote])
 }
 return figures
}
function exportFigures(){
 return {overview:overviewFigure(),perio:periodontalFigure(),landmarks:landmarkFigures(),joint:jointFigure()}
}
