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
