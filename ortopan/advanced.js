// Temporary edits stay in the dialog until the user confirms.
function detailPanel(title,side){
 const dialog=$('findingDialog')
 if(!dialog?.showModal||dialog.open)return
 const art=$('findingArt'),form=$('findingForm'),save=$('findingSave'),alert=$('findingAlert')
 art.replaceChildren();form.replaceChildren()
 $('findingTitle').textContent=title
 $('findingSide').textContent=side
 alert.textContent=''
 save.hidden=false;save.disabled=false;save.onclick=null
 $('findingCancel').onclick=()=>dialog.close()
 function add(parent,tag,text='',cls=''){
  const el=document.createElement(tag)
  el.textContent=text;el.className=cls;parent.append(el);return el
 }
 function button(parent,text,action,active){
  const b=add(parent,'button',text)
  if(active!==undefined)b.setAttribute('aria-pressed',String(active))
  b.onclick=action;return b
 }
 function open(){dialog.showModal();$('findingBody').scrollTop=0}
 return {dialog,art,form,save,alert,add,button,open}
}
function chooseFinding(ids){
 const p=detailPanel('Izberi ugotovitev','Zob '+tooth)
 if(!p)return
 p.save.hidden=true
 for(const id of ids)p.button(p.form,choices[id],()=>{p.dialog.close();changeTooth(id,false,true)})
 p.open()
}
function editFinding(id,field,commit){
 const t=tooth,up=upperArch(t),right=patientRight(t)
 const p=detailPanel(choices[id],'Zob '+t+' · '+(up?'zgoraj':'spodaj')+' '+(right?'desno':'levo'))
 if(!p)return false
 const {dialog,art,form,save,alert,add,button}=p
 const v={...record()?.details?.[id]}
 const list=()=>detailFields(t,id,v)
 const active=f=>v[f.key]||[]
 function set(f,value){
  alert.textContent=''
  if(f.multi){
   const old=active(f)
   if(f.key==='channels'&&!old.includes(value)&&value!=='Drugi'&&
    (value==='En kanal'?old.some(c=>c!=='Drugi'):old.includes('En kanal'))){
    alert.textContent='Najprej odstrani »En kanal« ali posamezne poimenovane kanale.'
    return
   }
   value=f.items.filter(x=>x===value?!old.includes(x):old.includes(x))
  }
  if(value.length)v[f.key]=value
  else delete v[f.key]
  renderFields(f.key)
 }
 function paint(){
  art.replaceChildren()
  const fields=list(),bone=id===7||id===10
  const picker=fields.find(f=>['channels','roots','location','place'].includes(f.key))
  if(bone){
   const rails=add(art,'div','','levelRails')
   for(const k of right?['dist','mes']:['mes','dist']){
    const f=fields.find(x=>x.key===k),vals=f.items.slice(0,-1)
    const col=add(rails,'div','','boneRail'),title=k==='mes'?'Mezialno':'Distalno'
    add(col,'b',title)
    const slider=add(col,'input')
    slider.type='range';slider.min=0;slider.max=vals.length-1
    slider.value=Math.max(0,vals.indexOf(v[k]));slider.setAttribute('aria-label',title)
    slider.style.direction=up?'rtl':'ltr'
    const out=add(col,'output',v[k]||'—')
    slider.setAttribute('aria-valuetext',out.textContent)
    slider.oninput=()=>{
     v[k]=vals[+slider.value];out.textContent=v[k]
     slider.setAttribute('aria-valuetext',v[k])
     form.querySelector('[data-key="'+k+'"] select').value=v[k]
     updateTooth()
    }
    const stage=rails.querySelector('.levelStage')||add(rails,'div','','levelStage')
    function updateTooth(){
     stage.innerHTML=symbol(t,[id],{[id]:v},true)

    }
    updateTooth()
   }
   add(art,'small','Premakni drsnika ali izberi vrednosti spodaj. Črtica pomeni, da ocena ni vnesena.')
  }else if(picker){
   const topView=picker.key==='location'||picker.key==='place'
   const diagram=add(art,'div','','atlas')
   const keys=picker.items
   const layout=topView?null:keys.filter(k=>!['Drugi','Druga'].includes(k))
   const xFor=k=>{
    let x=k.startsWith('M')?74:k.startsWith('D')?26:50
    if(!molar(t)&&!topView)x=k==='B'||k==='Bukalna'?28:['P','L','Lingvalna','Palatinalna'].includes(k)?72:50
    return right?x:100-x
   }
   if(topView){
    diagram.innerHTML=crownDiagram(t).replaceAll('enamel','siteOutline').replaceAll('ivory','siteGradient').replace(/<text .*?<\/text>/g,'')
    const sides={Mezialno:'M',Distalno:'D',Bukalno:'V',Palatinalno:'P',Lingvalno:'L'}
    for(const path of diagram.querySelectorAll('[data-side]')){
     const k=keys.find(k=>(sides[k]||k)===path.dataset.side)
     if(!k)continue
     path.style.cursor='pointer'
     path.onclick=()=>set(picker,k)
     if(active(picker).includes(k))path.setAttribute('fill','#5adcc4')
    }
   }else{
    const lanes=[...new Set(layout.map(xFor))]
    const root=x=>'<path d="M'+(x-10)+' 52 Q'+(x-10)+' 15 '+x+' 10 Q'+(x+10)+' 15 '+(x+10)+' 52Z" fill="#466077" stroke="#a2c2d7"/>'
    const marks=layout.map(k=>{
     const x=xFor(k),group=layout.filter(a=>xFor(a)===x)
     const shift=(group.indexOf(k)-(group.length-1)/2)*5
     if(picker.key==='channels'){
      const len=v['len'+k]||v.lenSkupaj
      const distance=distanceBeforeApex(len)
      const y=distance!==null?12+distance*3:({'Do apeksa':12,'Do 2 mm pred apeksom':17,'Več kot 2 mm pred apeksom':24,'Preko apeksa':6})[len]||14
      return '<path d="M'+(x+shift)+' 54 L'+(x+shift)+' '+y+'" fill="none" stroke="'+(active(picker).includes(k)?'#ffac77':'#97abba')+'" stroke-width="2.6" '+(!len||['Ni ocenljivo','Brez vidne polnitve'].includes(len)?'stroke-dasharray="3 2"':'')+'/>'
     }
     if(id===9&&active(picker).includes(k))return '<circle cx="'+x+'" cy="12" r="'+Math.min(11,5+(parseInt(v.diam)||0)/3)+'" fill="#ff717c44" stroke="#ff8f96"/>'
     return ''
    }).join('')
    diagram.innerHTML='<svg viewBox="0 0 100 90"><g transform="'+(up?'':'translate(0 90) scale(1 -1)')+'">'+lanes.map(root).join('')+'<path d="M14 51 Q8 84 26 79 Q49 73 70 80 Q91 84 86 51Z" fill="#7191a9" stroke="#c6d6e0"/>'+marks+'</g></svg>'
   }
   const sideNames={Mezialno:'M',Distalno:'D',Bukalno:'V',Palatinalno:'P',Lingvalno:'L'}
   const group=topView?keys:layout
   for(const k of group){
    const code=sideNames[k]||k
    let x=xFor(k),y=15
    if(topView){
     x=code==='M'?(right?76:24):code==='D'?(right?24:76):50
     y=code==='V'?23:['L','P'].includes(code)?78:50
    }else{
     const same=layout.filter(a=>xFor(a)===x)
     y+=20*same.indexOf(k)
    }
    const label=picker.key==='roots'?({Meziobukalna:'MB',Distobukalna:'DB',Palatinalna:'P',Mezialna:'M',Distalna:'D',Bukalna:'B',Lingvalna:'L',Enojna:'1'})[k]:code==='En kanal'?'1':code
    const pin=button(diagram,label,()=>set(picker,k),active(picker).includes(k))
    pin.className='pin';pin.style.left=x+'%';pin.style.top=(up?y:100-y)+'%'
    pin.title=picker.key==='channels'?canalName(k):k
    pin.setAttribute('aria-label',pin.title)
   }
   add(art,'small',picker.key==='channels'?'Izberi kanale in spodaj vnesi dolžino ter homogenost. Prikaz je shematski.':picker.key==='roots'?'Izberi korenino na shemi ali s seznama. Prikaz možnosti je brez merila.':'Označi mesto na shemi ali s tipkami spodaj.')
  }else if(id===12){
   const angles=add(art,'div','','angles')
   const f=fields[0]
   for(const k of f.items.slice(0,5)){
    const b=button(angles,'',()=>set(f,v.angle===k?'':k),v.angle===k)
    b.innerHTML=symbol(t,[12],{12:{angle:k}},true)
    add(b,'span',k)
   }
  }else{
   const preview=add(art,'div','','fixedBridge')
   preview.innerHTML=symbol(t,[id],{[id]:v},true)
   add(art,'small',v.type||'Izberi vrsto člena.')
  }
 }
 // Field definitions are stable within one dialog. Only their presence and
 // order change as channels or bone defects are added and removed.
 const controls=new Map()
 function createControl(f){
  const row=add(form,'div','','deepRow')
  row.dataset.key=f.key
  const label=add(row,'label',f.title)
  if(f.multi){
   const group=add(row,'div','','deepChips')
   for(const k of f.items){
    const el=button(group,k,()=>set(f,k),active(f).includes(k))
    if(f.key==='channels')el.title=canalName(k)
   }
  }else{
   const input=add(row,'select')
   input.id='pick-'+f.key;label.htmlFor=input.id
   fillDetailSelect(input,id,f,v[f.key])
   input.onchange=()=>set(f,input.value)
  }
  controls.set(f.key,row)
  return row
 }
 function renderFields(key){
  const fields=list(),allowed=new Set(fields.map(f=>f.key))
  for(const [name,row] of controls)if(!allowed.has(name)){
   row.remove();controls.delete(name)
  }
  const order=[]
  let section
  for(const f of fields){
   const row=controls.get(f.key)||createControl(f)
   const channel=canalField(id,f)
   if(channel){
    row.firstChild.textContent=lengthLabel(channel,v[f.key])
    row.lastChild.setAttribute('aria-label',channel.name+' · '+row.firstChild.textContent)
    if(f.key.startsWith('len')){
     const old=row.closest('.canalSection')
     const summary=channel.code==='Skupaj'&&!!v.channels?.length
     section=old&&old.matches('details')===summary?old:canalSection(channel.code,channel.name,v)
     if(summary)section.firstChild.textContent=sharedCaption(v)
     order.push(section)
    }
    if(row.parentElement!==section)section.append(row)
   }else order.push(row)
   if(key!==f.key)continue
   if(f.multi){
    for(const chip of row.lastChild.children)pressed(chip,active(f).includes(chip.textContent))
   }else if(row.lastChild.value!==(v[key]||''))row.lastChild.value=v[key]||''
  }
  for(const child of [...form.children])if(!order.includes(child))child.remove()
  order.forEach((node,i)=>{if(form.children[i]!==node)form.insertBefore(node,form.children[i]||null)})
  if(!key||key.startsWith('len')||['channels','roots','place','location','angle','type','diam','mes','dist','defect'].includes(key))paint()
  const hidden=Object.keys(v).some(k=>!allowed.has(k))
  alert.textContent=hidden?'Ob potrditvi se odstranijo podatki, ki po spremembi izbire niso več na voljo.':''
 }
 save.onclick=()=>{
  if(tooth!==t)return dialog.close()
  const result={}
  for(const f of list())if(v[f.key]?.length)result[f.key]=v[f.key]
  const problems=detailProblems(id,result)
  if(problems.length){alert.textContent=problems.join(' ');return}
  if(!confirmHiddenDetails(t,id,record()?.details?.[id]||{},result))return
  dialog.close();commit(result)
 }
 renderFields();p.open()
 return true
}
function editSinus(side){
 if(part()!==side||side<0||side>1)return
 const p=detailPanel(fields[side],'Sinusa in čeljusti')
 if(!p)return
 const {dialog,art,form,save,add,button}=p
 let tags=[...(record()?.tags||[])],current=tags.find(k=>!exclusive.has(k))
 const sites={...record()?.sinusSites}
 function paint(){
  art.replaceChildren();form.replaceChildren()
  const diagram=add(art,'div','','sinusMap')
  const draftSites=Object.fromEntries(tags.filter(t=>sites[t]?.length).map(t=>[t,sites[t]]))
  const flip=side?'translate(406 0) scale(-1 1)':'translate(0 0)'
  diagram.innerHTML='<svg viewBox="112 7 182 114" aria-hidden="true"><g transform="'+flip+'">'+
   sketchPath(sinus,'#a8c9dd',1.8,'#263e55')+regionArt(side,{tags,sinusSites:draftSites},'')+'</g></svg>'
  for(const [name,x,y] of [['zgoraj',50,22],['ob dnu',50,77],['lateralno',20,49],['medialno',80,49],['centralno',50,49]]){
   const b=button(diagram,name,()=>{
    const old=sites[current]||[]
    sites[current]=old.includes(name)?old.filter(k=>k!==name):[...old,name]
    paint()
   },sites[current]?.includes(name)||false)
   b.className='pin';b.disabled=!current
   b.style.left=(side?100-x:x)+'%';b.style.top=y+'%'
  }
  add(art,'small',current?'Lega · '+current+' · '+(sites[current]?.join(', ')||'brez izbrane lege'):'Najprej izberi ugotovitev, nato na shemi označi njeno lego.')
  const group=add(form,'div','','deepChips')
  for(const k of sinusTags){
   const b=button(group,k,()=>{
    if(exclusive.has(k)){tags=tags.includes(k)?[]:[k];current=null}
    else if(tags.includes(k)){
     if(current===k){tags=tags.filter(a=>a!==k);current=tags[0]}
     else current=k
    }else{
     tags=[...tags.filter(a=>!exclusive.has(a)&&!(sinusShades.has(a)&&sinusShades.has(k))),k]
     current=k
    }
    paint()
   },tags.includes(k))
   if(current===k)b.className='currentSite'
  }
  add(form,'small','Pritisni izbrano ugotovitev za urejanje lege. Ponovni pritisk na aktivno ugotovitev jo odstrani.')
  for(const k of tags)if(sites[k]?.length)add(form,'div',k+' · '+sites[k].join(', '),'siteLine')
 }
 save.onclick=()=>{dialog.close();if(part()===side)update(tags,undefined,null,sites)}
 paint();p.open()
}

;['sinusRight','sinusLeft'].forEach((id,side)=>{
 $(id).onclick=()=>{activeArea(side);editSinus(side)}
})

registerDetailEditor('findingDialog')
