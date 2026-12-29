const anatomyNote='Shematska 2D projekcija brez merila. Siva črtkana črta je orientacijska. Barvni odseki prikazujejo vnos, jantarna barva pa prekrivanje.'
const sinusNote='Vijolično je označeno dno sinusa. '+anatomyNote
const schemeNote='Modro je označen mandibularni kanal. Zlat obroč označuje foramen mentale, navpična črtkana oznaka pa le regijo. '+anatomyNote
const sinusDrawing=(q,a,focus)=>panorama(q,a,focus)
const jawDrawing=(q,a,focus)=>panorama(q,a,focus)
let illustration=0
function panorama(q,a={},focus=0){
 const up=q<3,right=q===1||q===4,uid='pan'+(++illustration)
 const ns=[8,7,6,5,4,3], x={8:119,7:226,6:340,5:440,4:522,3:605}
 const color=up?'#c3a2ff':'#53ccff',mirror=t=>right?t:720-t
 const path=(d,stroke='none',w=1,fill='none',extra='')=>'<path d="'+d+'" stroke="'+stroke+'" stroke-width="'+w+'" fill="'+fill+'" '+extra+'/>'
 const text=(px,py,str,ink,size)=>'<text x="'+mirror(px)+'" y="'+py+'" style="font:600 '+size+'px system-ui;fill:'+ink+';text-anchor:middle">'+str+'</text>'
 const paint=name=>'url(#'+uid+name+')'
 const grad=(id,c,d,dir='x')=>'<linearGradient id="'+uid+id+'" x2="'+(dir==='x'?1:0)+'" y2="'+(dir==='x'?0:1)+'"><stop stop-color="'+c+'"/><stop offset="1" stop-color="'+d+'"/></linearGradient>'
 let art='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 345" role="img" aria-label="'+(up?'Maksilarni sinus':'Mandibularni kanal')+(right?' desno':' levo')+'" stroke-linecap="round" stroke-linejoin="round"><defs>'+
 grad('bone','#23394b','#425a68','y')+grad('crown','#9eafbf','#eff4ee','y')+grad('root','#8296aa','#d9e3e1')+grad('air','#172238','#372f57','y')+
 '<pattern id="'+uid+'mesh" width="57" height="46" patternUnits="userSpaceOnUse"><path d="M0 10L17 2L38 19L57 10M17 2L12 31L34 44L38 19L10 30L0 22M34 44L57 22" fill="none" stroke="#a1b9cc" opacity=".14" stroke-width="1.5"/></pattern></defs><rect width="720" height="345" rx="14" fill="#101d2a"/><g transform="'+(right?'translate(0 0)':'translate(720 0) scale(-1 1)')+'">'
 const bone=up?'M33 10H688L685 190Q655 202 612 195Q563 187 529 198T442 201Q397 196 344 199T232 195Q181 185 128 189Q43 200 47 142Z':'M14 44Q31 13 48 69Q55 92 64 92L89 119Q158 133 224 122Q280 135 342 128Q412 136 448 127T523 122Q577 116 689 113L692 301Q525 326 371 318Q178 310 94 278Q29 250 21 161Z'
 art+=path(bone,'#5a778b',2,paint('bone'))+path(bone,'none',0,paint('mesh'))
 const teethData=ns.map(n=>{
 const multi=n>=6,w=({8:41,7:46,6:50,5:34,4:33,3:32})[n]
 const y=({8:193,7:201,6:207,5:206,4:201,3:195})[n]
 const roots=multi?(up?[[0,5,106,'Palatinalna'],[-21,-34,86,'Distobukalna'],[21,30,95,'Meziobukalna']]:[[-20,-32,88,'Distalna'],[20,27,99,'Mezialna']]):
 n===3?[[0,-9,127,'']]:up?[[7,11,101,'Palatinalna'],[-7,-12,97,'Bukalna']]:[[0,-5,104,'']]
 const scale=n===8?.84:n===7?.94:1
 const selected=a['root'+n]||[]
 const closed=noRoot(String(q)+n)
 const value=closed?undefined:a[n]
 const index=(up?sinusRelation:course).indexOf(value)
 const contact=roots.filter(r=>!selected.length||selected.includes(r[3])||!r[3])
 const top=y-Math.max(...contact.map(r=>r[2]))*scale
 const apex=up?top:320-top
 const base=up?({8:62,7:81,6:87,5:74,4:52,3:38})[n]:({8:224,7:246,6:257,5:250,4:232,3:211})[n]
 const allTop=y-Math.max(...roots.map(r=>r[2]))*scale
 const level=(up?[Math.min(y-32,apex+32),apex,allTop-26]:[apex-32,apex,320-allTop+24,n===8?269:292])[index]
 return {n,w,y,roots,scale,selected,closed,index,level:level??base,known:level!==undefined,px:x[n],multi,value}
 })
 // Use a horizontal tangent at each recorded position so adjoining segments meet smoothly.
 function segment(left,right){
 const a=left.px,b=right.px,c=(b-a)*.44
 return 'M'+a+' '+left.level+' C'+(a+c)+' '+left.level+' '+(b-c)+' '+right.level+' '+b+' '+right.level
 }
 const pts=[{px:55,level:up?48:153},...teethData.slice(0,5),{px:566,level:up?34:216}]
 if(up){
 let floor='M55 48'
 for(let i=1;i<pts.length;i++)floor+=segment(pts[i-1],pts[i]).split(' C').map((p,j)=>j?' C'+p:'').join('')
 art+=path(floor+' Q554 9 513 10 Q433 18 372 14 T208 18 Q61 0 55 48Z','#846eaa',2,paint('air'))
 art+=path('M572 9Q559 63 611 75Q647 85 682 69L682 9','#768da0',3,'#182a3b')
 art+=path('M44 21 Q101 91 169 99T274 47M55 18Q118 85 169 87T272 32','#bad6df44',6)
 }else{
 art+=path('M34 203 Q49 275 219 293 T465 309 Q594 310 682 295','#afc6ce',6)
 art+=path('M42 195 Q59 259 191 276 T446 298 Q558 303 677 285','#889da5',2)
 }
 let labels='',rings=''
 for(const d of teethData){
 const {n,y,w,roots,scale,selected,index,px,multi,closed}=d
 const hue=index===0?'#ffbf6a':n===+focus?'#65e4cc':d.known?color:'#c6d9e9'
 labels+=text(px,up?316:30,String(q)+n,hue,21)
 if(n===+focus)labels+=path('M'+(mirror(px)-19)+' '+(up?326:39)+'h38','#65e4cc',3)
 if(d.value==='Ni ocenljivo')labels+=text(px,up?69:266,'?','#cfbddf',23)
 if(closed)continue
 art+='<g transform="'+(up?'':'translate(0 320) scale(1 -1) ')+'translate('+px+' '+y+')">'
 for(const [b,t,len,name] of roots){
 const h=Math.round(len*scale),r=multi?16:roots.length>1?15:23
 const glow=index===0&&selected.length>0&&(selected.includes(name)||!name)
 const bend=n===8?-12:n===7?-8:n===6?-5:n===4?3:-4
 const shape='M'+(b-r)+' 7 C'+(b-r-2)+' -29 '+(t-6-bend)+' '+(-h+30)+' '+(t-4)+' '+(-h+6)+' Q'+(t-2)+' '+(-h-6)+' '+(t+4)+' '+(-h+5)+' C'+(t+6-bend)+' '+(-h+31)+' '+(b+r+3)+' -25 '+(b+r)+' 8Z'
 art+=path(shape,glow?'#ffcd85':'#5f7587',glow?3:1.6,glow?'#daa568':paint('root'))
 art+=path('M'+b+' 10 Q'+(b+1)+' -26 '+t+' '+(-h+7)+' Q'+(b-6)+' -27 '+(b-6)+' 10Z','none',0,glow?'#85502c':'#637b8d')
 if(glow&&(selected.length||roots.length===1))rings+=path('M'+(px+t-6)+' '+(up?y-h:320-y+h)+'h12','#ffce7e',4)
 }

 art+='<g transform="scale('+(w/(multi?50:34))+' '+(n===8?.84:1)+')">'
 const edge=multi?'M-39 1 Q0 -11 39 1 C48 17 57 41 40 56':'M-24 0Q0 -7 24 0C31 19 39 36 27 54'
 art+=path(edge+(multi?' C25 75 14 64 7 62 Q-2 72 -12 61 Q-30 75 -41 55 C-56 39 -48 14 -39 1Z':'Q14 70 0 74 Q-16 67 -27 54 Q-40 29 -24 0Z'),n===+focus?'#65e4cc':'#e0e9ec',2,paint('crown'))
 art+=path(multi?'M-35 9 Q-47 34 -35 47 Q-27 56 -14 48 L-11 60 M-14 48Q7 39 16 48 L23 57 M16 48Q40 56 36 17':'M-20 11 Q-29 44 0 57 Q24 44 20 12','#8ca1af',2)
 art+=path(multi?'M-25 5Q-4 0 24 5L29 37Q18 22 3 35Q-11 24 -26 38Z':'M-8 3H8L10 28L1 41L-10 27Z','none',0,'#768b9c')
 art+='</g></g>'
 }
 for(let i=1;i<pts.length;i++){
 const l=pts[i-1],r=pts[i],d=segment(l,r)
 if(!up&&i===pts.length-1)continue
 if(l.known&&r.known){
 art+=path(d,up?'#583c84':'#102e46',up?8:15)+path(d,color,up?4:9)
 if(!up)art+=path(d,'#134d6a',4)
 }else if(!(!up&&a.canal==='Ni ocenljivo'))art+=path(d,'#99adbf',2.4,'none','stroke-dasharray="5 7"')
 }
 for(const d of teethData.filter(v=>v.known)){
 if(d.index===0&&!d.selected.length)art+=path('M'+(d.px-28)+' '+(d.level-12)+'q-7 12 0 24M'+(d.px+28)+' '+(d.level-12)+'q7 12 0 24','#ffbf6a',4)
 art+=path('M'+(d.px-21)+' '+d.level+'h42',color,up?4:7)
 if(!up)art+='<circle cx="'+d.px+'" cy="'+d.level+'" r="4" fill="#125674"/>'
 }
 if(!up){
 const i=zones(q).indexOf(a.site)
 if(i>=0&&i<7){
 const n=3+i/2,pos=(x[Math.floor(n)]+x[Math.ceil(n)])/2
 const y=[183,218,248][levels.indexOf(a.height)]
 if(y)art+='<ellipse cx="'+pos+'" cy="'+y+'" rx="15" ry="11" stroke="#e9a130" fill="#2c251c" stroke-width="4"/>'
 else art+=path('M'+pos+' 145V260','#f5bb62',3,'none','stroke-dasharray="6 6"')
 labels+=text(pos,y?y+31:280,'FM','#ffca78',16)
 }
 }
 return art+rings+'</g>'+labels+'</svg>'
}

// Overview in patient coordinates. Only fixed labels and numeric coordinates enter SVG.
const overviewCaption='Desna stran pacienta je na levi. FM – foramen mentale. Obroč ob korenini pomeni projekcijsko prekrivanje. Sivo – brez vnosa, zeleno – brez posebnosti, jantarno – zapis, vijolično – ni ocenljivo. K × n označuje število kostnih sprememb. Črtkane linije so orientacijske. Shema ni v merilu.'
function fullJaw(interactive=false,changed=null){
 const by=new Map(rows.map(r=>[r.key,r]))
 const milk=visibleMilk()
 const uid=interactive?'liveJaw':'paperJaw'
 const url=k=>'url(#'+uid+k+')'
 const normal='#65e4cc',finding='#ffc076',unknown='#c7acfa',muted='#90a9bb'
 const tone=(r,blank=muted)=>!r?blank:r.tags.includes('Ni ocenljivo')?unknown:r.tags.some(t=>['Brez posebnosti','Brez vidnih kalcinacij'].includes(t))?normal:finding
 const path=(d,c,w=2,fill='none',attr='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+fill+'" '+attr+'/>'
 const txt=(x,y,s,c='#dbe7ee',size=17)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+c+'">'+s+'</text>'
 const oval=(x,y,a,b,c,fill='none',w=2)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+fill+'"/>'
 const badge=(x,y,name,c,w)=>'<rect x="'+(x-w/2)+'" y="'+(y-15)+'" width="'+w+'" height="30" rx="12" fill="#102030" stroke="'+c+'" stroke-width="1.4"/>'+txt(x,y+5,name,c,16)
 const surface=(id,art)=>interactive?'<g data-jump="'+id+'">'+art+'</g>':''
 const hit=(id,label,art)=>interactive?'<g data-jump="'+id+'" tabindex="0" role="button" aria-label="'+label+'"><title>'+label+'</title>'+art+'</g>':art
 // The interactive palette is independent of the print and PDF artwork.
 const palette={
  bg:['#0c1829','#101f32','#091625'],
  bone:['#20384d','#344f64','#263f56'],
  air:['#101a32','#1c2a45','#252f50'],
  root:['#617c95','#92abc0','#bfd1df','#91aabe','#5b7791'],
  enamel:['#94aec7','#d6e5f1','#f5fafc','#c9dcea']
 }
 function grad(k,a,b){
  const stops=interactive?palette[k]:[a,b]
  const horizontal=interactive&&k==='root'
  return '<linearGradient id="'+uid+k+'" x2="'+(horizontal?1:0)+'" y2="'+(horizontal?0:1)+'">'+
   stops.map((c,i)=>'<stop '+(i?'offset="'+i/(stops.length-1)+'" ':'')+'stop-color="'+c+'"/>').join('')+'</linearGradient>'
 }
 let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 620" font-family="sans-serif" font-weight="600" text-anchor="middle" stroke-linecap="round" stroke-linejoin="round"><defs>'+
 grad('bg','#101e30','#091522')+grad('bone','#233b50','#39566b')+grad('air','#102033','#21304c')+grad('root','#3a5369','#92acbe')+grad('enamel','#8098ad','#d6e2eb')+
 '<pattern id="'+uid+'lace" width="56" height="44" patternUnits="userSpaceOnUse"><path d="M0 9L18 2L38 19L56 9M18 2L11 31L34 44L38 19L11 31L0 21M34 44L56 21" fill="none" stroke="#b3d4e4" opacity=".11"/></pattern></defs><rect width="1200" height="620" rx="22" fill="'+url('bg')+'"/>'
 const bone=d=>path(d,'#6d8ca2',2.4,url('bone'))+path(d,'none',0,url('lace'))
 const offset=[0,19,55,94,135,178,231,290,346]
 const bend=n=>Math.round(334-52*(offset[n]/346)**2)
 const mid=by.get(septum),nose=by.get(otherRegions[1])
 const deviation=mid?.tags.includes(extraTags[0][0])?-28:mid?.tags.includes(extraTags[0][1])?28:0
 let overlay='',dentition='',labels=''
 // Use the same geometry for a complete drawing and for a single changed pair.
 function drawSide(side,X,s,a){
  for(const [up,q] of [[true,side?2:1],[false,side?3:4]]){
   const lm=up?s:a
   for(let n=1;n<=8;n++){
    const t=''+q+n,r=by.get(t),x=X(600-offset[n]),y=bend(n)
    const child=partner(t),paired=milk.includes(child)
    if(changed&&!changed.has(t))continue
    if(paired){
     const m=by.get(child),childIDs=(m?.tags||[]).map(v=>choices.indexOf(v))
     const dy=up?-1:1
     const erupted=r?.dev?.eruption==='Izrasel'&&(m?.tags.includes('Manjka')||['Izpadel','Prezgodnja izguba'].includes(m?.dev?.presence))
     const center=y+dy*(erupted?109:50),adult=y+dy*(erupted?50:109)
     function tile(k,row,flags,cy,number,deciduous){
      const size=deciduous?48:41
      const w=n>=4?40:32
      const art=growthSymbol(k,flags,row,true).replace('<svg ','<svg x="'+(x-w/2)+'" y="'+(cy-size/2)+'" width="'+w+'" height="'+size+'" preserveAspectRatio="none" ')
      const ink=deciduous?'#d4bbff':'#8bd9fd'
      const back='<rect class="target" x="'+(x-w/2)+'" y="'+(cy-size/2)+'" width="'+w+'" height="'+size+'" rx="7" fill="#101d2a" fill-opacity=".32"/>'
      const signal=row?'●':''
      return hit('tooth'+k,(deciduous?'Mlečni zob ':'Stalni zob ')+k,back+art+txt(x,number+5,k,ink,16)+(signal?oval(x-12,number-1,2.4,2.4,tone(row),tone(row)):''))
     }
     let pairArt=tile(child,m,childIDs,center,y+dy*(erupted?81:12),true)
     pairArt+=tile(t,r,(r?.tags||[]).map(v=>choices.indexOf(v)),adult,y+dy*(erupted?12:81),false)
     if(n>=4&&lm[n]===course[0])pairArt+=oval(x,adult+dy*10,13,9,finding,'none',2.4).replace('<ellipse ','<ellipse pointer-events="none" ')
     if(changed)updatePair(t,pairArt)
     else dentition+=interactive?'<g data-pair="'+t+'">'+pairArt+'</g>':pairArt
     continue
    }
    const ids=(r?.tags||[]).map(v=>choices.indexOf(v))
    const rel=n>=4?lm[n]:null
    const width=n>=6?61:n===1?41:n===2?36:43
    const height=({1:118,2:111,3:137,4:122,5:117,6:121,7:113,8:103})[n]
    const edge=up?y-24:y+24,top=up?edge-height:edge
    const toothArt=growthSymbol(t,ids,r,true).replace('<svg ','<svg x="'+(x-width/2)+'" y="'+top+'" width="'+width+'" height="'+height+'" preserveAspectRatio="none" ').replace('#304357',url('root')).replace('#41576b',url('enamel'))
    let marker=''
    if(rel){
     const apex=up?top+height*.13:top+height*.87
     const idx=(up?sinusRelation:course).indexOf(rel)
     const level=apex+(up?1:-1)*[17,0,-12,-23,0][idx]
     const color=rel==='Ni ocenljivo'?unknown:idx===0?finding:up?'#d1a2fc':'#67d1ff'
     marker=rel==='Ni ocenljivo'?txt(x,apex,'?',color,21):path('M'+(x-14)+' '+level+'h28',color,4)
     if(idx===0)marker+=oval(x,apex+(up?8:-8),17,14,color,'none',2.4)
    }
    const ink=r?.tags.length?tone(r):rel||r?finding:interactive?'#e1ebf5':'#bdced9'
    const numY=y+(up?-10:11)
    const back='<rect class="target" x="'+(x-width*.46)+'" y="'+(top+(up?0:-20))+'" width="'+width*.92+'" height="'+(height+20)+'" rx="10" fill="transparent"/>'
    const art=back+toothArt+marker+txt(x,numY+6,t,ink,18)
    if(changed)jawNodes.get('tooth'+t).innerHTML='<title>Zob '+t+'</title>'+art
    else dentition+=hit('tooth'+t,'Zob '+t,art)
   }
  }
 }
 if(changed){
  for(const side of [0,1]){
   const marks=i=>by.get(fields[i])?.landmarks||{}
   drawSide(side,x=>side?1200-x:x,marks(side),marks(side?7:5))
  }
  return
 }
 for(const side of [0,1]){
  const mirror=side?'translate(1200 0) scale(-1 1)':'translate(0 0)'
  const flip=art=>'<g transform="'+mirror+'">'+art+'</g>'
  const X=x=>side?1200-x:x
  const joint=by.get(jointNames[side]),sinus=by.get(fields[side]),artery=by.get(carotids[side])
  const jaw=side?7:5,mand=by.get(fields[jaw]),a=mand?.landmarks||{},s=sinus?.landmarks||{}
  const short=side?'L':'D'
  svg+=txt(X(78),34,side?'LEVO':'DESNO','#b1c8d7',18)
  let under=path('M98 68 Q139 21 193 55 Q227 84 268 57 Q314 19 421 31 L511 43 L516 73 Q430 78 383 84 Q305 101 260 111 Q193 112 173 79 Q145 55 98 68Z','#577184',2,'#203346')
  under+=path('M163 58 Q190 94 231 84 Q326 42 407 47','#829aab',4)
  under+=path('M117 256 C84 314 75 372 99 476 M103 239 Q33 379 77 487','#3e586c',3)
  svg+=flip(under)
  const ramus='M600 541 C455 541 288 517 179 466 C130 442 118 407 121 341 L132 172 Q134 142 122 120 Q111 99 143 96 Q178 95 172 125 Q166 174 195 179 Q216 183 239 138 Q255 120 249 158 Q235 199 237 239 Q235 316 271 341 Q396 393 600 406Z'
  const maxilla='M600 72 Q427 40 315 76 Q248 103 240 173 Q236 223 280 238 Q418 262 600 272Z'
  svg+=flip(bone(ramus)+bone(maxilla)+path('M138 159 Q149 203 186 202T229 174M143 222 Q157 249 189 256L215 309','#7593a7',3)+path('M138 354 C139 435 188 452 238 470 Q395 523 600 528','#91b2c5',5))
  svg+=surface('area'+jaw,flip(path(ramus,'none',0,'transparent')))
  svg+=surface('area'+(side?4:2),flip(path(maxilla,'none',0,'transparent')))
  const flat=joint?.tags.includes('Sploščitev')
  const condyle=flat?'M125 131 Q97 100 118 91 L167 91 Q191 97 169 132':'M125 131 C63 77 206 57 169 132'
  let j=path('M88 89 Q103 92 116 78 Q139 56 166 75 Q185 96 205 79','#8ca8b7',5)+path(condyle,tone(joint),4,url('bone'))
  j+=path(flat?'M119 100 L164 100':'M117 106 Q135 78 165 100','#95b3c5',2)
  if(joint?.tags.includes('Prekinitev kortikale'))j+=path('M112 100 L119 107 L112 116','#102030',6)
  if(joint?.tags.includes('Osteofit'))j+=path('M174 101L193 114L173 114',finding,3,'#845827')
  if(joint?.tags.includes('Erozija'))j+=path('M132 85L143 97L151 84',finding,4,'#102030')
  if(joint?.tags.includes('Subhondralna skleroza'))j+=path('M127 102Q144 92 162 101','#f8e1ae',6)
  svg+=hit('extra'+(6+side),jointNames[side],flip(j)+badge(X(147),53,'TMS '+short,tone(joint),85))
  const sinusD='M282 101 C299 68 390 67 448 83 Q487 95 478 150 Q472 181 427 170 Q394 156 369 166 Q312 177 286 148 Q273 131 282 101Z'
  let air=path(sinusD,tone(sinus,'#968cba'),3,sinus?.tags.includes('Popolna zasenčitev')?'#69533e':url('air'))
  air+=path('M298 97 Q339 65 447 91 M292 139 Q317 169 366 159 T461 158','#839db3',1.8)
  const walls={'ob dnu':'M296 142 Q317 167 370 155 T462 155',zgoraj:'M299 97 Q350 66 449 92',lateralno:'M295 101 Q278 121 297 143',medialno:'M458 98 Q480 114 468 146'}
  for(const zone of sinus?.sinusSites?.['Zadebeljena sluznica']||[]){
   if(walls[zone])air+=path(walls[zone],finding,6)
  }
  if(sinus?.sinusSites?.['Kupolasta zasenčitev']?.includes('ob dnu'))air+=path('M342 166 Q369 133 396 162',finding,2,'#705440')
  if(sinus?.tags.includes('Nivo tekočine'))air+=path('M287 141H470',finding,3)
  const markedZones=new Set(Object.values(sinus?.sinusSites||{}).flat())
  for(const [zone,x,y] of [['lateralno',299,124],['medialno',461,124],['ob dnu',378,155],['zgoraj',378,86],['centralno',378,139]]){
   if(markedZones.has(zone))air+=oval(x,y,5,5,'#fff1c9',finding,1)
  }
  svg+=hit('area'+side,fields[side],flip(air)+txt(X(378),125,'Sinus '+short,tone(sinus),20))
  const bifurcation='M38 492 C39 456 59 434 48 406 L32 366 M48 406 Q60 392 67 359'
  let car=path(bifurcation,tone(artery,'#546d80'),10)+path(bifurcation,'#162b40',5)
  if(artery?.tags.includes('Vidna kalcinacija')||artery?.tags.includes('Sum na kalcinacijo')){
   car+=oval(48,406,15,15,finding,'none',3).replace('/>',artery.tags.includes('Sum na kalcinacijo')?' stroke-dasharray="4 4"/>':'/>')
  }
  svg+=hit('extra'+(4+side),carotids[side],flip(car)+badge(X(83),509,'Karotidna '+short,tone(artery),136))
  const z=zones(side?3:4).indexOf(a.site)
  const fx=z>=0&&z<=6?600-(offset[3+Math.floor(z/2)]+offset[3+Math.ceil(z/2)])/2:440
  const fy=({0:417,1:437,2:462})[levels.indexOf(a.height)]||456
  const channel=a.canal==='Ni ocenljivo'?unknown:a.canal?'#66c9ef':'#8faaba'
  const fmColor=a.fm==='Ni ocenljivo'||a.site==='Ni ocenljivo'?unknown:a.fm||a.site||a.height?'#ffd180':muted
  const channelPath='M185 252C154 321 192 392 261 425Q324 461 '+fx+' '+fy
  const unknownLine='stroke-dasharray="6 7"'
  const line=path(channelPath,'transparent',30)+path(channelPath,'#0e2234',13)+path(channelPath,channel,6,'none',a.canal==='Jasno viden'?'':unknownLine)
  overlay+=hit('canal'+jaw,'Mandibularni kanal '+short,flip(line)+badge(X(158),333,'Kanal '+short,channel,94))
  overlay+=hit('fm'+jaw,'Foramen mentale '+short,flip(oval(fx,fy,12,8,fmColor,'#112432',4))+badge(X(fx),fy+28,'FM '+short,fmColor,72))
  drawSide(side,X,s,a)
  for(const [i,y] of [[side?4:2,217],[jaw,484]]){
   const r=by.get(fields[i]),count=r?.lesions?.length
   const label=(i<5?'Zgoraj ':'Spodaj ')+short+(count?' · K × '+count:'')
   labels+=hit('area'+i,fields[i],badge(X(i<5?162:222),y,label,tone(r),count?140:105))
  }
 }
 svg+=surface('area3',path('M486 181H714V267H486Z','none',0,'transparent'))
 svg+=surface('area6',path('M486 402H714V533H486Z','none',0,'transparent'))
 const shift=mid?.tags.includes(extraTags[0][2])?'C547 67 648 109 600 154':'Q'+(600+deviation*2)+' 100 600 154'
 let cavity=path('M600 31C540 29 490 129 520 156Q546 175 600 158Q654 175 680 156C710 129 660 29 600 31Z',tone(nose),3,url('air'))
 for(const d of [-1,1])cavity+=path('M'+(600+65*d)+' 119q'+(-37*d)+' -19 '+(-37*d)+' 2t'+(32*d)+' 11','#6a8a9e',7)
 svg+=hit('extra1',otherRegions[1],cavity+badge(600,24,'Nosna votlina',tone(nose),148))
 const sept='M600 45'+shift
 svg+=hit('extra0','Nosni pretin',path(sept,'transparent',32)+path(sept,tone(mid),5)+badge(600,milk.length?151:167,'Pretin',tone(mid),85))
 for(const [i,y] of [[3,milk.length?186:203],[6,507]]){
  const r=by.get(fields[i]),count=r?.lesions?.length
  labels+=hit('area'+i,fields[i],badge(600,y,(i===3?'Zgoraj':'Spodaj')+' spredaj'+(count?' · K × '+count:''),tone(r),count?205:150))
 }
 const spine=by.get(otherRegions[2]),soft=by.get(otherRegions[3])
 let neck='',tissue=''
 for(const dx of [0,1]){
  const m=dx?'translate(1200 0) scale(-1 1)':'translate(0 0)'
  let vertebrae=''
  for(let n=0;n<4;n++)vertebrae+='<g transform="translate('+(25+n*2)+' '+(184+39*n)+') rotate(-7)">'+path('M0 5 Q15 0 42 3L40 11L66 8L43 21L45 31Q25 36 2 31Z',tone(spine,'#557388'),2,'#203346')+'</g>'
  neck+='<g transform="'+m+'">'+vertebrae+'</g>'
  tissue+='<g transform="'+m+'">'+path('M87 535Q228 547 335 577T591 580',tone(soft,'#445e72'),5)+'</g>'
 }
 svg+=hit('extra2',otherRegions[2],neck+badge(114,573,'Vratna hrbtenica',tone(spine),176))
 svg+=hit('extra3',otherRegions[3],tissue+badge(1086,573,'Mehka tkiva vratu',tone(soft),180))
 svg+=hit('extra8','Primerjava obeh sklepov',badge(391,578,'Primerjava TMS',tone(by.get(regions[4])),157))
 svg+=hit('overall','Skupna ocena alveolarne kosti',badge(600,578,'Alveolarna kost',tone(by.get(regions[2])),166))
 svg+=hit('jaws','Skupna ocena čeljustnic',badge(809,578,'Obe čeljustnici',tone(by.get(regions[5])),159))
 return svg+dentition+overlay+labels+'</svg>'
}
function overviewFigure(){
 return ['Panoramska shema',fullJaw(false),jawCaption()]
}
let lastJaw='',lastTeeth=new Map()
const jawNodes=new Map(),jawTargets=new Map()
let highlighted=[]
function resetJawIndex(){
 jawNodes.clear()
 jawTargets.clear()
 highlighted=[]
}
function indexJawTarget(node){
 const id=node.dataset.jump
 if(!jawTargets.has(id))jawTargets.set(id,[])
 jawTargets.get(id).push(node)
}
function updatePair(t,art){
 const pair=jawNodes.get('pair'+t)
 pair.innerHTML=art
 for(const child of pair.children)if(child.dataset.jump)jawTargets.set(child.dataset.jump,[child])
}
function jawCaption(){
 return (visibleMilk().length?'Vijolične številke – mlečni zobje. Modre številke – stalni nasledniki. NV – zametek ni viden. Črtkane prazne obrobe prikazujejo neocenjena mesta. ':'')+overviewCaption
}
function renderJaw(){
 // Returning to the panorama reconciles its signature. Export uses fullJaw(false).
 if($('jawBlock').hidden)return
 putText($('jawLegend'),jawCaption())
 const panel=$('jawPanel'),box=$('jawView')
 if(!panel.open){lastJaw='';lastTeeth.clear();resetJawIndex();if(box.firstChild)box.replaceChildren();return}
 const milk=visibleMilk()
 const sig=JSON.stringify([mode(),milk,rows.filter(r=>!r.t).map(r=>[r.key,r.tags,r.landmarks,r.lesions?.length,r.sinusSites])])
 const next=new Map(rows.filter(r=>r.t).map(r=>[r.t,JSON.stringify([r.tags,r.details,r.dev])]))
 if(lastJaw!==sig||!box.firstChild){
  box.innerHTML=fullJaw(true)
  lastJaw=sig
  resetJawIndex()
  for(const node of box.querySelectorAll('[data-pair],[data-jump]')){
   if(node.hasAttribute('data-pair'))jawNodes.set('pair'+node.dataset.pair,node)
   else {
    indexJawTarget(node)
    if(node.dataset.jump.startsWith('tooth')&&!node.parentElement.hasAttribute('data-pair'))jawNodes.set(node.dataset.jump,node)
   }
  }
 }else{
  const changed=new Set()
  for(const t of [...teeth,...milk]){
   if(lastTeeth.get(t)!==next.get(t))changed.add(isMilk(t)?partner(t):t)
  }
  if(changed.size)fullJaw(true,changed)
 }
 lastTeeth=next
 const current=structureFocus&&structureFocus!=='roots'?structureFocus+part():tooth?'tooth'+tooth:part()>=0?'area'+part():extras.includes(key())?'extra'+extras.indexOf(key()):key()===regions[2]?'overall':key()===regions[5]?'jaws':''
 const targets=jawTargets.get(current)||[]
 if(highlighted!==targets){
  for(const el of highlighted)el.classList.remove('active')
  for(const el of targets)el.classList.add('active')
  highlighted=targets
 }
 if(multiActive)syncMulti()
 putText($('jawSelected'),structureFocus?$('structureTools').getAttribute('aria-label'):key()===regions[0]?'Izberi zob ali področje':$('selected').textContent==='Splošni pregled'?key():$('selected').textContent)
}
function showAllJawLayers(){
 for(const input of $('layerMenu').querySelectorAll('input'))input.checked=true
 updateJawLayers()
}
function updateJawLayers(){
 let hidden=0
 for(const input of $('layerMenu').querySelectorAll('input')){
  $('jawView').classList.toggle('hide-'+input.value,!input.checked)
  if(!input.checked)hidden++
 }
 $('hiddenCount').hidden=!hidden
 $('hiddenCount').textContent=String(hidden)
 $('showLayers').disabled=!hidden
 const label=hidden?'Sloji sheme · skrito '+hidden+' od 6':'Sloji sheme'
 $('layerToggle').title=label
 $('layerToggle').setAttribute('aria-label',label)
}
function setupJawLayers(){
 const menu=$('layerMenu'),toggle=$('layerToggle')
 function show(open){
  menu.hidden=!open
  toggle.setAttribute('aria-expanded',String(open))
  if(open)menu.querySelector('input').focus({preventScroll:true})
 }
 toggle.onclick=()=>show(menu.hidden)
 $('closeLayers').onclick=()=>{show(false);toggle.focus()}
 $('showLayers').onclick=()=>{showAllJawLayers();menu.querySelector('input').focus()}
 menu.onchange=updateJawLayers
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!menu.hidden){
   e.preventDefault();e.stopImmediatePropagation();show(false);toggle.focus()
  }
 },true)
 for(const event of ['click','focusin'])document.addEventListener(event,e=>{
  if(!menu.hidden&&!menu.contains(e.target)&&!toggle.contains(e.target))show(false)
 })
 showAllJawLayers()
}
function setupJaw(){
 setupJawLayers()
 const box=$('jawView'),wrap=$('jawScroll')
 const panel=$('jawPanel'),expand=$('expandJaw')
 function full(on){
  panel.classList.toggle('expanded',on)
  pressed(expand,on)
  expand.title=on?'Zapri celozaslonsko shemo':'Celozaslonska shema'
  expand.setAttribute('aria-label',expand.title)
  for(const node of document.querySelectorAll('header,#analysis article > :not(#jawBlock),#reportDrawer,body>#pdfNotice')){
   node.toggleAttribute('inert',on)
  }
  if(on){closeWatch();showOverview(false)}
 }
 expand.onclick=()=>full(!panel.classList.contains('expanded'))
 $('legendToggle').onclick=()=>{
  const info=$('jawInfo')
  info.hidden=!info.hidden
  $('legendToggle').setAttribute('aria-expanded',String(!info.hidden))
 }
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&panel.classList.contains('expanded')&&!document.querySelector('dialog[open]')){
   e.preventDefault();full(false);expand.focus()
  }
 })
 $('jawPanel').ontoggle=renderJaw
 $('jawLegend').textContent=jawCaption()
 function activate(e){
  const target=e.target.closest('[data-jump]')
  if(!target)return
  const fromStructure=!$('structureTools').hidden
  const id=target.dataset.jump,n=Number(id.match(/\d+$/)?.[0])
  if(id.startsWith('tooth')&&brush>=0){gridClick(String(n));return}
  if(panel.classList.contains('expanded'))full(false)
  setBrush(-1)
  if(id.startsWith('tooth'))select(String(n))
  else if(id.startsWith('extra'))chooseRegion(extras[n])
  else if(id==='overall'||id==='jaws')chooseRegion(regions[id==='overall'?2:5])
  else if(id.startsWith('fm')||id.startsWith('canal')){
   $('region').value=fields[n]
   select('',-1,id.startsWith('fm')?'fm':'canal')
  }else activeArea(n)
  const field=id.startsWith('fm')?$('lmfm'):id.startsWith('canal')?$('lmcanal'):null
  if(!$('structureTools').hidden){
   if(field)$('structureTools').querySelector('button:not(:disabled)')?.focus({preventScroll:true})
   return
  }
  if(fromStructure&&tooth)return
  const dest=$('selected')
  dest.focus({preventScroll:true})
  dest.scrollIntoView?.({block:'center'})
 }
 box.onclick=activate
 box.onkeydown=e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();activate(e)}
 }
 for(const btn of $('jawZoom').querySelectorAll('button')){
  btn.onclick=()=>{
   const zone=btn.dataset.zone
   for(const b of $('jawZoom').querySelectorAll('button'))pressed(b,b===btn)
   box.style.width=zone==='all'?'100%':'max(1200px, 185%)'
   wrap.scrollLeft=(wrap.scrollWidth-wrap.clientWidth)*({all:0,right:0,front:.5,left:1})[zone]
  }
 }
 $('backJaw').onclick=()=>{
  if($('jawBlock').hidden){
   const target=part()>=0?$('shape'+part()):$('extra'+extras.indexOf(key()))
   const focus=target?.disabled?$('stopAreaTool'):target
   focus?.scrollIntoView?.({block:'center'})
   focus?.focus({preventScroll:true})
   return
  }
  $('jawPanel').open=true;renderJaw()
  $('jawPanel').scrollIntoView?.({block:'start'})
  box.querySelector('.active[tabindex]')?.focus({preventScroll:true})
 }
}
