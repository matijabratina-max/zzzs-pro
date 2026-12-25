// Fields are stored with the finding that owns them. Empty fields never enter the report.
function detailFields(t,id,values){
 const top=+t<30,n=+t[1],front=n<=3
 const surfaces=['M',front?'I':'O','D','V',top?'P':'L']
 const roots=n>=6?(top?['Meziobukalna','Distobukalna','Palatinalna']:['Mezialna','Distalna']):n>3&&top?['Bukalna','Palatinalna','Enojna']:['Enojna','Bukalna','Lingvalna']
 const canals=n>=6?(top?['MB1','MB2','DB','P']:['MB','ML','D','DB','DL']):['En kanal','B',top?'P':'L']
 const unknown='Ni ocenljivo'
 const edge=['Brez vidne špranje','Vidna špranja','Previs','Kratek rob',unknown]
 const mm=Array.from({length:20},(_,i)=>((i+1)/2).toLocaleString('sl-SI')+' mm')
 const percent=Array.from({length:21},(_,i)=>(i*5)+' %')
 const f=(key,title,items,multi=false)=>({key,title,items,multi})
 const sides=f('sides','Ploskve',surfaces,true)
 const root=f('roots','Korenina',[...roots,'Druga'],true)
 const bone=[f('mes','Mezialno · ocena',[...percent,unknown]),f('dist','Distalno · ocena',[...percent,unknown])]
 const shapes=f('shape','Vzorec',['Horizontalna','Vertikalna','Kombinirana',unknown])
 switch(id){
 case 3:return [sides,f('type','Vrsta',['Primarni','Sekundarni','Koreninski',unknown]),f('depth','Vidni obseg',['Sklenina','Dentin','V bližini pulpe',unknown])]
 case 4:return [sides,f('margin','Rob',['Brez vidne nepravilnosti','Previs','Robna špranja','Fraktura zalivke',unknown]),f('place','Mesto spremembe',surfaces,true)]
 case 5:return [f('role','Vloga',['Samostojna prevleka','Nosilec mostička','Spojena prevleka']),f('fit','Robno prileganje',edge),f('place','Mesto spremembe',surfaces,true)]
 case 6:return [f('type','Vrsta člena',['Vmesni člen','Mezialni previsni člen','Distalni previsni člen']),f('fit','Odnos do grebena',['Stik','Razmik',unknown])]
 case 7:return [f('prost','Nadgradnja',['Brez nadgradnje','Prevleka','Nosilec mostička','Sidrni element',unknown]),f('mes','Marginalna izguba M · ocena',['0 mm',...mm,'> 10 mm',unknown]),f('dist','Marginalna izguba D · ocena',['0 mm',...mm,'> 10 mm',unknown]),f('luc','Periimplantatna radiolucenca',['Vidna','Ni vidna',unknown])]
 case 8:{
 const channels=f('channels','Kanali',[...canals,'Drugi'],true)
 const selected=values.channels||[]
 const fields=[channels]
 for(const name of selected.length&&!values.lenSkupaj&&!values.homSkupaj?selected:['Skupaj',...selected]){
  fields.push(f('len'+name,name+' · dolžina',['Do apeksa','Do 2 mm pred apeksom','Več kot 2 mm pred apeksom','Preko apeksa','Brez vidne polnitve',unknown]))
  if(values['len'+name]!=='Brez vidne polnitve')fields.push(f('hom'+name,name+' · homogenost',['Homogena','Nehomogena',unknown]))
 }
 fields.push(f('extra','Dodatno',['Zatiček','Odlomljen instrument','Sum na neobdelan kanal','Sum na perforacijo'],true))
 return fields
 }
 case 9:return [root,f('diam','Največji premer · ocena',[...mm,...Array.from({length:20},(_,i)=>(i+11)+' mm'),'> 30 mm',unknown]),f('border','Omejenost',['Ostro omejena','Neostro omejena',unknown]),f('look','Videz',['Radiolucentna','Radiopačna','Mešana',unknown])]
 case 10:return [shapes,...bone,f('defect','Vertikalni defekt',['Mezialno','Distalno','Obojestransko',unknown])]
 case 11:return [f('look','Radiolucenca v furkaciji',['Vidna','Sumljiva',unknown]),f('location','Mesto',['Mezialno','Distalno','Bukalno',top?'Palatinalno':'Lingvalno'],true)]
 case 12:return [f('angle','Angulacija',['Vertikalna','Mezioangularna','Distoangularna','Horizontalna','Invertirana','Druga',unknown]),f('depth','Višina krone glede na sosednji zob',['V višini okluzalne ravnine ali višje','Med okluzalno ravnino in vratom','Apikalno od vratu',unknown]),f('near','Sosednji zob',['Brez vidnega prekrivanja','Projekcijsko prekrivanje','Sum na resorpcijo','Sosednji zob manjka',unknown])]
 case 13:return [root,f('level','Lega',['Nad alveolarnim grebenom','V nivoju grebena','Pod grebenom',unknown])]
 case 14:return [root,f('type','Vrsta',['Notranja','Zunanja',unknown]),f('level','Mesto',['Cervikalno','Srednja tretjina','Apikalno',unknown])]
 case 15:return [root,f('level','Mesto',['Krona','Vrat','Korenina',unknown]),f('direction','Smer',['Prečna','Vzdolžna','Poševna',unknown])]
 default:return []
 }
}
function detailText(r,tag){
 const id=choices.indexOf(tag),v=r.details?.[id]
 if(!v)return tag
 const fields=detailFields(r.t,id,v)
 const parts=fields.filter(f=>v[f.key]?.length).map(f=>{
  const value=v[f.key]
  const text=Array.isArray(value)?value.join(f.key==='sides'?'':', '):value
  return f.key==='sides'?text:f.title.replace(' · ocena',' (ocena)').replace(' · ',' ')+' – '+text
 })
 return parts.length?tag+' ('+parts.join(', ')+')':tag
}
function changeDetail(id,f,value){
 const r=record(),all=r.details??={},v=all[id]??={}
 if(f.multi){
  const current=v[f.key]||[]
  value=f.items.filter(x=>x===value?!current.includes(x):current.includes(x))
 }
 if(value.length)v[f.key]=value
 else delete v[f.key]
 const available=detailFields(r.t,id,v).map(item=>item.key)
 for(const k in v)if(!available.includes(k))delete v[k]
 if(!Object.keys(v).length)delete all[id]
 render()
}
function renderDetails(){
 const area=$('details'),r=record()
 const sig=JSON.stringify([tooth,r?.tags,r?.details])
 if(area.dataset.sig===sig)return
 area.dataset.sig=sig
 area.replaceChildren()
 if(!tooth||!r)return
 for(const tag of r.tags){
  const id=choices.indexOf(tag),v=r.details?.[id]||{},items=detailFields(tooth,id,v)
  if(!items.length)continue
  const box=document.createElement('fieldset'),head=document.createElement('legend')
  head.textContent=tag;box.append(head)
  for(const f of items){
   const el=document.createElement(f.multi?'div':'label')
   el.dataset.field=f.key;el.dataset.finding=id
   const label=document.createElement('span');label.textContent=f.title;el.append(label)
   if(f.multi){
    el.className='multi'
    const row=document.createElement('div');row.className='row'
    for(const value of f.items){
     const b=document.createElement('button'),active=v[f.key]?.includes(value)||false
     b.textContent=value;b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active))
     b.onclick=()=>changeDetail(id,f,value)
     row.append(b)
    }
    el.append(row)
   }else{
    const s=document.createElement('select')
    s.add(new Option('—',''))
    for(const name of f.items)s.add(new Option(name,name))
    s.value=v[f.key]||''
    s.onchange=()=>changeDetail(id,f,s.value)
    el.append(s)
   }
   box.append(el)
  }
  if(items.some(f=>f.key==='sides')){
   const tip=document.createElement('small');tip.className='multi'
   tip.textContent='M mezialno · D distalno · V vestibularno · '+(+tooth<30?'P palatinalno':'L lingvalno')+' · '+(+tooth[1]<=3?'I incizalno':'O okluzalno')
   box.append(tip)
  }
  area.append(box)
 }
}
function surfaceDrawing(t,ids,d){
 const left=[1,4].includes(+t[0])
 const x=left?31:13
 const pos={M:[x,59],D:[44-x,59],V:[22,51],L:[22,67],P:[22,67],O:[22,59],I:[22,59]}
 let art=''
 for(const i of [4,3]){
  if(!ids.includes(i))continue
  const sides=d?.[i]?.sides
  if(!sides?.length)continue
  for(const side of sides){
   const [cx,cy]=pos[side]
   art+=i===4?'<rect x="'+(cx-5)+'" y="'+(cy-4)+'" width="10" height="8" rx="1.5" fill="#64bbff" stroke="#17385d"/>':'<circle cx="'+cx+'" cy="'+cy+'" r="3.7" fill="#ff667d" stroke="#6b192e"/>'
  }
 }
 return art
}
