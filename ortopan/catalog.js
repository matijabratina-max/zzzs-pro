// Classic script so index.html also works from file://. No DOM or patient data.
// Numeric indices are persisted in details and must remain stable in v1 backups.
const findingCatalog=(()=>{
 const dental=[
  {index:0,id:'normal',label:'Brez posebnosti',code:'✓',color:'#57debd',primary:true,icon:'M4 12L10 18L20 6'},
  {index:1,id:'missing',label:'Manjka',code:'×',color:'#ff8186',primary:true,icon:'M6 6L18 18M18 6L6 18'},
  {index:2,id:'unassessable',label:'Ni ocenljivo',code:'?',color:'#c1ccdf',primary:true,icon:'M4 20L20 4'},
  {index:3,id:'caries',label:'Sum na karies',code:'K',color:'#ff667d',primary:true,icon:'M12 4C3-1 1 7 4 12C6 15 5 22 8 22S9 13 12 13S13 22 16 22S18 15 20 12C23 5 20 0 12 4ZM14 7a2 2 0 1 1 4 0a2 2 0 1 1-4 0'},
  {index:4,id:'filling',label:'Zalivka',code:'Z',color:'#64bbff',primary:true,icon:'M12 4C3-1 1 7 4 12C6 15 5 22 8 22S9 13 12 13S13 22 16 22S18 15 20 12C23 5 20 0 12 4ZM7 3L9 9H15L17 3'},
  {index:5,id:'crown',label:'Prevleka',code:'P',color:'#eeb658',primary:true,icon:'M3 6L7 10L12 4L17 10L21 6L19 17H5ZM6 20H18'},
  {index:6,id:'pontic',label:'Člen mostička',code:'Č',color:'#eeb658',primary:false,icon:'M2 8Q6 3 10 8H14Q18 3 22 8V16H2ZM8 10V16M16 10V16'},
  {index:7,id:'implant',label:'Implantat',code:'I',color:'#65d6ea',primary:false,icon:'M5 3H19V8H5ZM8 8L10 21H14L16 8M7 13L17 11M8 17L16 15'},
  {index:8,id:'endodontics',label:'Endodontsko zdravljen',code:'E',color:'#ff9671',primary:true,icon:'M12 4C3-1 1 7 4 12C6 15 5 22 8 22S9 13 12 13S13 22 16 22S18 15 20 12C23 5 20 0 12 4ZM8 6L12 10L16 6M12 10V13'},
  {index:9,id:'periapical',label:'Periapikalna sprememba',code:'PA',color:'#ff727c',primary:true,icon:'M12 4C3-1 1 7 4 12C6 15 5 22 8 22S9 13 12 13S13 22 16 22S18 15 20 12C23 5 20 0 12 4ZM12 19a3 3 0 1 1 6 0a3 3 0 1 1-6 0'},
  {index:10,id:'bone_loss',label:'Izguba kosti',code:'IK',color:'#e7b554',primary:false,icon:'M3 9L8 12L12 9L16 12L21 9V19H3ZM6 15h1M13 16h1M17 14h1'},
  {index:11,id:'furcation',label:'Furkacija',code:'F',color:'#f1a652',primary:true,icon:'M5 20L12 7L19 20M12 3V7M10 17H14'},
  {index:12,id:'impacted',label:'Retiniran',code:'R',color:'#bb9cff',primary:false,icon:'M12 4C3-1 1 7 4 12C6 15 5 22 8 22S9 13 12 13S13 22 16 22S18 15 20 12C23 5 20 0 12 4Z'},
  {index:13,id:'root_remnant',label:'Zaostala korenina',code:'KO',color:'#d8a57e',primary:true,icon:'M5 4H19L15 9L13 19Q12 23 11 19L9 9Z'},
  {index:14,id:'resorption',label:'Resorpcija',code:'RS',color:'#f192b5',primary:true,icon:'M4 5H20L16 12Q10 10 14 16L12 21Z'},
  {index:15,id:'fracture',label:'Fraktura',code:'FR',color:'#ff8c8c',primary:true,icon:'M12 4C3-1 1 7 4 12C6 15 5 22 8 22S9 13 12 13S13 22 16 22S18 15 20 12C23 5 20 0 12 4ZM13 3L10 8L14 9L11 14'},
  {index:16,id:'deposits',label:'Mineralizirane obloge',code:'MO',color:'#d7ec75',primary:true,icon:'M3 16L6 12L9 16L13 10L17 14L21 11V19H3Z'},
  {index:17,id:'note',label:'Opis',code:'✎',color:'#deebff',displayOnly:true},
  {index:18,id:'sinus_overlap',label:'Prekrivanje s sinusom',code:'S',color:'#b48bfa',displayOnly:true},
  {index:19,id:'canal_overlap',label:'Prekrivanje z mandibularnim kanalom',code:'MK',color:'#259bcf',displayOnly:true},
 ].map(Object.freeze)
 const selectable=dental.filter(item=>!item.displayOnly)
 const choices=selectable.map(item=>item.label)
 const codes=dental.map(item=>item.code)
 const colors=dental.map(item=>item.color)
 const names=dental.map(item=>item.label)
 const allowsPrimary=index=>selectable[index]?.primary===true
 const normal=[choices[0],choices[2]]
 const membership=values=>Object.freeze({has:value=>values.includes(value)})
 const exclusive=membership([...normal,choices[1]])
 const shades=['Delna zasenčitev','Popolna zasenčitev']
 const sinusShades=membership(shades)
 const densities=['Radiolucentna sprememba','Radiopačna sprememba','Mešana sprememba']
 const sinusTags=[...normal,'Zadebeljena sluznica',...shades,'Kupolasta zasenčitev','Nivo tekočine','Prekinitev dna sinusa','Pnevmatizacija','Tujek']
 const boneTags=[...normal,...densities,'Skleroza','Osteoliza','Atrofija','Stanjšana kortikala','Prekinitev kortikale','Sum na frakturo','Tujek']
 const regions=['Splošno','Kakovost posnetka','Alveolarna kost','Maksilarna sinusa','Čeljustna sklepa','Čeljustnici','Zaključek']
 const fields=['Desni maksilarni sinus','Levi maksilarni sinus',...['Zgornja čeljust','Spodnja čeljust'].flatMap(j=>['desno','spredaj','levo'].map(s=>j+' · '+s))]
 const labels=['Desni sinus','Levi sinus','Zgoraj D','Zgoraj spredaj','Zgoraj L','Spodaj D','Spodaj spredaj','Spodaj L']
 const growthKey='Razvojne nepravilnosti'
 const anomalies=['Sum na hipodontijo','Nadštevilčni zob','Meziodens','Sum na odontom','Motnja izraščanja podočnika','Resorpcija korenine sosednjega zoba','Asimetrija razvoja','Asimetrija izraščanja','Prostorsko nesorazmerje']
 const jointFindings=[
  {id:'tmj_flattening',label:'Sploščitev',term:'sploščitev sklepne površine'},
  {id:'tmj_osteophyte',label:'Osteofit',term:'osteofit'},
  {id:'tmj_erosion',label:'Erozija',term:'erozija sklepne površine'},
  {id:'tmj_sclerosis',label:'Subhondralna skleroza',term:'subhondralna skleroza'},
  {id:'tmj_shape',label:'Spremenjena oblika',term:'spremenjena oblika kondila'},
  {id:'tmj_interruption',label:'Prekinitev kortikale',term:'prekinitev kortikale'},
 ].map(Object.freeze)
 const jointTags=jointFindings.map(item=>item.label)
 const jointText=jointFindings.map(item=>item.term)
 const septum='Nosni pretin (septum nasale)'
 const jointNames=['Desni TMS','Levi TMS']
 const carotids=['Desna karotidna regija','Leva karotidna regija']
 const otherRegions=[septum,'Nosna votlina','Vratna hrbtenica','Mehka tkiva vratu',...carotids]
 const jointKeys=[...jointNames,regions[4]]
 const extras=[...otherRegions,...jointKeys]
 const extraTags=[
  ['Odklon v desno','Odklon v levo','Odklon v obliki črke S'],
  ['Asimetrija','Zasenčitev desno','Zasenčitev levo','Radiopačna sprememba'],
  ['Osteofiti','Skleroza','Nepravilna kontura','Radiopačna sprememba'],
  ['Kalcinacije desno','Kalcinacije levo','Druga radiopačna sprememba'],
  ...carotids.map(()=>['Vidna kalcinacija','Sum na kalcinacijo']),
  jointTags,jointTags,['Asimetrija kondilov']
 ]
 const extraHeading=['Nosni pretin in nosna votlina','Vratna hrbtenica in mehka tkiva','Karotidni regiji']
 const optionsByRegion=new Map(extras.map((k,i)=>[k,Object.freeze([
  carotids.includes(k)?'Brez vidnih kalcinacij':normal[0],normal[1],...extraTags[i]
 ])]))
 const extraOptions=k=>optionsByRegion.get(k)||null
 const singleExtra=k=>k===septum||carotids.includes(k)||k===regions[4]
 const singleChoice=k=>k!==growthKey&&!fields.includes(k)&&(!extras.includes(k)||singleExtra(k))
 const areaOptions=i=>i<2?sinusTags:boneTags
 function statusOptions(k,dentalEntry,active=[]){
  if(dentalEntry)return choices
  if(k===growthKey)return anomalies
  if(optionsByRegion.has(k))return extraOptions(k)
  const i=fields.indexOf(k)
  if(i>=0)return i<2?sinusTags:boneTags.filter(tag=>!densities.includes(tag)||active.includes(tag))
  if(k===regions[2])return [...normal,'Lokalizirana izguba kosti','Generalizirana izguba kosti','Razširjenosti ni mogoče oceniti']
  if(k===regions[1])return ['Ustrezna','Omejena','Neustrezna']
  return k===regions[6]?[]:normal
 }
 extraTags.forEach(Object.freeze)
 // Central rule for edits, recovery, checklist and every export path.
 const assessmentGroups=[
  [regions[3],fields.slice(0,2),4],[regions[4],jointNames,8],
  [regions[5],fields.slice(2),7],[regions[2],[],3]
 ]
 function clashes(key,tag,row){
  if(!normal.includes(tag))return false
  if(key===regions[2])return !!row.t&&row.tags.some(t=>t===choices[10]||t===choices[11])
  const group=assessmentGroups.find(g=>g[0]===key)
  return !!group&&group[1].includes(row.key)&&
   (!!row.lesions?.length||row.tags.some(t=>t!==tag))
 }
 function conflictsWithSummary(rows){
  const found=[]
  for(const [key,,section] of assessmentGroups){
   const tag=rows.find(r=>r.key===key)?.tags[0]
   if(!tag)continue
   const parts=rows.filter(r=>clashes(key,tag,r)).map(r=>r.key)
   if(parts.length)found.push({key,section,message:key+' · ocena »'+tag+'« se ne ujema z vnosom za '+parts.join(', ')+'. Popravi skupno ali posamezno oceno.'})
  }
  return found
 }
 const api={clashes,conflictsWithSummary,dental,jointFindings,choices,names,codes,colors,allowsPrimary,exclusive,sinusShades,
  densities,sinusTags,boneTags,regions,fields,labels,growthKey,anomalies,jointTags,jointText,
  septum,jointNames,carotids,otherRegions,jointKeys,extras,extraTags,extraHeading,
  extraOptions,singleExtra,singleChoice,areaOptions,statusOptions}
 Object.values(api).filter(Array.isArray).forEach(Object.freeze)
 return Object.freeze(api)
})()

// Compatibility bindings for existing report, export and drawing code.
const {choices,names,codes,colors,exclusive,sinusShades,sinusTags,boneTags,regions,fields,labels,
 growthKey,anomalies,jointTags,jointText,septum,jointNames,carotids,otherRegions,jointKeys,extras,
 extraTags,extraHeading,extraOptions,statusOptions}=findingCatalog

// Shared FDI order, anatomical terms and development fields for chart and reports.
const teeth='18 17 16 15 14 13 12 11 21 22 23 24 25 26 27 28 48 47 46 45 44 43 42 41 31 32 33 34 35 36 37 38'.split(' ')
const upperArch=t=>'1256'.includes(t[0])
const jawSide=i=>i===5?4:i===7?3:0
function relationRoots(upper,n){return upper&&n>=6?['Meziobukalna','Distobukalna','Palatinalna']:upper?['Bukalna','Palatinalna']:['Mezialna','Distalna']}
const course=['Projekcijsko prekrivanje s korenino','V projekciji apeksa','Pod apeksom','Ob spodnjem robu mandibule','Ni ocenljivo']
const sinusRelation=['Projekcijsko prekrivanje s korenino','Apeks v projekciji dna sinusa','Brez projekcijskega prekrivanja','Ni ocenljivo']
const visibility=['Jasno viden','Delno viden','Ni ocenljivo']
const milkFields=[
 ['presence','Status',['Prisoten','Perzistentni mlečni zob','Izpadel','Prezgodnja izguba','Ni ocenljivo']],
 ['resorption','Resorpcija korenin',['Brez vidne resorpcije','Fiziološka','Patološka','Ni ocenljivo']],
 ['extent','Ocenjeni obseg resorpcije',[...Array.from({length:20},(_,i)=>(i+1)*5+' %'),'Ni ocenljivo']],
 ['pulp','Zdravljenje pulpe',['Pulpotomija','Pulpektomija']],
 ['findings','Dodatne ugotovitve',['Infraokluzija','Sum na ankilozo','Interradikularna radiolucenca','Kovinska pediatrična prevleka'],true]
]
const adultFields=[
 ['bud','Zametek',['Viden','Ni viden','Ni ocenljivo']],
 ['crown','Razvoj krone',['Delno formirana','V celoti formirana','Ni ocenljivo']],
 ['root','Razvoj korenine',['Začetek razvoja','⅓','½','⅔','Dokončan','Ni ocenljivo']],
 ['apex','Apeks',['Odprt','Delno zaprt','Zaprt','Ni ocenljivo']],
 ['eruption','Izraščanje',['Neizrasel','Delno izrasel','Izrasel','Ni ocenljivo']],
 ['direction','Smer izraščanja',['Pravilna','Mezialna','Distalna','Horizontalna','Druga','Ni ocenljivo']],
 ['position','Položaj',['Ektopičen','Retiniran','Transpozicija','Ni ocenljivo']],
 ['findings','Razvojne posebnosti',['Sum na agenezijo','Sum na hipodontijo','Motnja izraščanja podočnika','Resorpcija korenine sosednjega zoba'],true]
]
// Separate findings within one jaw region. Unselected features stay unspecified.
function lesionFields(i){
 const upper=i<5
 return [
  ['density','Radiološki videz',[...findingCatalog.densities,'Kostna sprememba neopredeljenega videza']],
  ['site','Natančnejša lega ali regija FDI'],
  ['chambers','Zgradba',['Unilokularna','Multilokularna','Ni ocenljivo']],
  ['border','Omejenost',['Jasno omejena','Nejasno omejena','Ni ocenljivo']],
  ['rim','Rob',['Kortificiran','Delno kortificiran','Nekortificiran','Ni ocenljivo']],
  ['shape','Oblika',['Okrogla','Ovalna','Nepravilna','Lobulirana','Ni ocenljivo']],
  ['width','Ocenjena širina (mm)'],['height','Ocenjena višina (mm)'],
  ['teeth','Odnos do sosednjih zob',['Brez vidnega stika','V projekciji apeksov','Med koreninami','Ob kroni zoba','Projekcijsko prekrivanje','Ni ocenljivo']],
  ['shift','Dislokacija zob',['Vidna','Ni vidna','Ni ocenljivo']],
  ['rootShift','Dislokacija korenin',['Vidna','Ni vidna','Ni ocenljivo']],
  ['resorption','Resorpcija korenin',['Vidna','Ni vidna','Ni ocenljivo']],
  ['relation',upper?'Odnos do dna maksilarnega sinusa':'Odnos do mandibularnega kanala',
    ['Brez projekcijskega prekrivanja','Projekcijsko prekrivanje','V neposredni bližini','Odmik','Prekinitev konture','Ni ocenljivo']],
  ['note','Dodatni opis spremembe']
 ]
}

