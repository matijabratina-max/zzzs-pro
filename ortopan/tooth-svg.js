// SVG primitives shared by the tooth grid, panorama and PDF. No DOM access.

const patientRight=t=>'1458'.includes(t[0])
const molar=t=>+t[1]>=(isMilk(t)?4:6)
const partner=t=>!t||+t[1]>5?'':String(+t+(isMilk(t)?-40:40))

function canalDrawing(t,v={}){
 const selected=v.channels||[],molar=+t[1]>=(isMilk(t)?4:6),anterior=+t[1]<4
 if(!selected.length)return '<rect x="14" y="37" width="16" height="9" rx="3" fill="'+colors[8]+'"/>'
 // The paths show selected canals in projection. They do not measure filling length.
 const mesialRight=patientRight(t)
 const lanes=selected.map(c=>{
  if(anterior)return 0
  if(!molar)return c==='B'?-1:c==='P'||c==='L'?1:0
  if(c.startsWith('M'))return mesialRight?1:-1
  if(c.startsWith('D'))return mesialRight?-1:1
  return upperArch(t)?0:(mesialRight?-1:1)
 })
 let svg=''
 if(molar&&+t<30)svg+='<path d="M16 43 Q18 12 22 12 Q26 12 28 43" fill="#304357" stroke="#8299af" stroke-width="1.3"/>'
 selected.forEach((c,i)=>{
  const lane=lanes[i],num=lanes.filter(l=>l===lane).length
  const offset=lanes.slice(0,i).filter(l=>l===lane).length-(num-1)/2
  const start=22+lane*(molar?11:6)+offset*(anterior?3.3:3.4)
  const tip=22+lane*(molar?9:5)+offset*(anterior?3.5:3.6)
  const finish=22+lane*(molar?8:5)+offset*3.6
  const y=anterior?26:molar?16:lane?20:32
  const dash=(v['len'+c]||v.lenSkupaj)==='Brez vidne polnitve'?' stroke-dasharray="3 3"':''
  svg+='<path data-canal="'+c+'" d="M'+start+' '+y+' Q'+tip+' 34 '+finish+' 48" stroke="'+colors[8]+'" stroke-width="'+(num>2?1.7:anterior?2:2.4)+'" stroke-linecap="round" fill="none"'+dash+'/>'
 })
 return svg
}

function surfaceDrawing(t,ids,d){
 const left=patientRight(t)
 const x=left?31:13
 const pos={M:[x,59],D:[44-x,59],V:[22,51],L:[22,67],P:[22,67],O:[22,59],I:[22,59]}
 let art=''
 for(const i of [4,3]){
  if(!ids.includes(i))continue
  const sides=d?.[i]?.sides
  if(!sides?.length)continue
  for(const side of sides){
   const [cx,cy]=pos[side]
   art+=i===4?'<rect x="'+(cx-5)+'" y="'+(cy-4)+'" width="10" height="8" rx="1.5" fill="#64bbff" stroke="#17385d"/>':'<circle cx="'+cx+'" cy="'+cy+'" r="3.7" fill="'+(d?.[3]?.type==='Sekundarni'?'#ff9b49':'#ff667d')+'" stroke="#6b192e"/>'
  }
 }
 if(ids.includes(4)&&d?.[4]){
  const margins=[d[4],...(d[4].edges||[])]
  for(const s of new Set(margins.flatMap(edge=>edge.place||[]))){
   if(!pos[s])continue
   const [cx,cy]=pos[s]
   art+='<path d="M'+(cx-4)+' '+(cy+5)+'h8" stroke="#f6c471" stroke-width="2.4" stroke-linecap="round"/>'
  }
 }
 return art
}


// Local tooth coordinates run from the apex towards the crown.
// The lower jaw is mirrored vertically by symbol().
function crestDrawing(t,v={}){
 const mesialRight=patientRight(t)
 const ink=colors[10]
 if(!v.mes&&!v.dist)return '<path d="M2 42V23M1 27L3 22L6 27" fill="none" stroke="'+ink+'" stroke-width="2.4"/>'
 return ['mes','dist'].map(side=>{
  const value=v[side]
  if(!value)return ''
  const right=(side==='mes')===mesialRight
  const transform=right?'translate(44 0) scale(-1 1)':'translate(0 0)'
  const open='<g data-crest="'+side+'" transform="'+transform+'">'
  if(value==='Ni ocenljivo')return open+'<path d="M2 26Q2 21 5 21Q10 22 6 27L4 29V31M4 35V36" stroke="#cfb9ff" stroke-width="2.4" fill="none"/></g>'
  const p=parseInt(value,10),y=45-36*p/100
  const edge=+t[1]<4?12:+t[1]<6?9:7
  const defect=v.defect==='Obojestransko'||v.defect===(side==='mes'?'Mezialno':'Distalno')
  const crest=defect&&p>0?'M1 '+Math.min(45,y+6)+' L'+edge+' '+y:'M1 '+y+' H'+edge
  return open+'<path d="'+crest+' V6 H1 Z" fill="'+ink+'" opacity=".28"/><path data-loss="'+p+'" d="'+crest+'" stroke="'+ink+'" stroke-width="2.6" fill="none"/></g>'
 }).join('')
}


// Projected silhouettes use the existing 44 × 78 coordinate system.
// Root contours are schematic. Only canalDrawing represents recorded canals.
function panoramicContours(t){
 const n=+t[1],upper=upperArch(t)
 const split=upper&&n===4
 if(molar(t))return {
  root:upper?
   'M7 49C8 36 4 22 8 12Q11 5 13 14C16 26 15 35 22 35C29 34 29 18 34 11Q38 6 38 14C36 27 38 39 36 49':
   'M7 49C9 35 3 21 7 11Q10 6 12 13C15 24 16 34 22 34C29 34 30 18 34 12Q37 7 39 13C38 28 35 36 37 49',
  crown:'M7 47Q19 50 36 47C41 51 42 65 37 69Q33 73 27 70Q22 73 17 70Q10 73 6 68C2 63 3 52 7 47Z',
  rim:'M7 56Q6 72 16 66Q22 70 28 66Q37 71 37 55',
  pulp:'M10 15Q12 38 15 47Q12 57 16 54Q22 52 28 54Q32 57 29 47Q33 35 35 15C30 30 30 43 22 42C14 43 16 33 10 15Z'
 }
 if(n>=4)return {
  root:split?'M10 49Q9 30 15 12Q18 6 19 14L22 32Q24 21 28 12Q31 6 32 17L33 49':'M10 49C12 35 13 23 19 12Q22 6 25 12C30 25 32 37 34 49',
  crown:'M10 47Q21 50 33 47C39 52 40 65 33 69Q28 72 22 69Q16 73 10 68C5 62 6 53 10 47Z',
  rim:'M10 55Q10 71 21 65Q34 71 34 55',
  pulp:split?'M17 15L19 45L16 57Q22 51 28 57L25 45L29 15Q24 34 22 39Z':'M22 14Q21 39 18 55Q22 52 26 55Q23 37 22 14Z'
 }
 return {
  root:'M12 49C14 32 15 20 20 10Q23 5 25 13C28 25 31 38 32 49',
  crown:n===3?'M12 47Q22 50 32 47C36 51 38 62 33 67L23 73Q21 74 11 67C7 62 8 53 12 47Z':
   'M12 47Q22 50 32 47C35 53 36 63 35 69Q34 72 10 70C8 66 9 54 12 47Z',
  rim:n===3?'M12 56Q11 65 22 69Q33 65 32 56':'M12 55L12 67Q22 69 32 67L32 55',
  pulp:'M22 13Q21 43 18 57Q22 54 26 57Q23 43 22 13Z'
 }
}

function symbol(t,ids,d,anatomic=false){
 const has=i=>ids.includes(i),type=+t[1],multi=molar(t)
 const contour=anatomic?panoramicContours(t):null
 const shape=contour?contour.root:multi?'M8 48C5 33 4 9 9 9S15 36 22 36S29 9 35 9S39 36 36 48':
 type>=4?'M11 48Q9 33 16 13Q18 7 20 19L22 30L26 13Q29 5 31 25L33 48':
 'M12 48Q12 29 20 10Q22 6 24 11Q31 34 32 48'
 const crown=contour?contour.crown:multi?'M8 47C3 52 3 68 9 70Q14 72 22 69Q30 72 35 70C41 68 41 52 36 47Z':
 type===3?'M12 47Q6 58 11 67L22 73L33 67Q38 58 32 47Z':
 'M12 47Q7 56 10 69Q22 72 34 69Q37 56 32 47Z'
 const draw=(d,color,width=2,fill='none',opacity=1)=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+width+'" fill="'+fill+'"'+(opacity===1?'':' opacity="'+opacity+'"')+'/>'
 const line=(i,d,w=3,fill)=>draw(d,colors[i],w,fill)
 const circle=(i,x,y,r,fill='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+colors[i]+'" stroke-width="3" fill="'+fill+'"/>'
 const edge=has(0)?colors[0]:ids.length?'#cfdeec':'#8299af'
 let art=''
 if(!has(1)&&!has(6)){
 if(has(7)&&anatomic)art+=line(7,'M13 45L17 14Q22 9 27 14L31 45ZM11 46H33M13 40L31 36M14 34L30 30M15 28L29 24M16 22L28 18',2.4,'#244860')
 else if(has(7))art+=line(7,'M13 44L17 13H27L31 44ZM12 45H32M15 37L30 33M15 30L29 26M16 23L28 19',2.6,'#244860')
 else art+=draw(shape+'Z',has(13)?colors[13]:edge,2,has(13)?'#754b39':'#304357')
 if(!has(13))art+=draw(crown,edge,2,has(0)?'#205451':'#41576b')
 if(anatomic&&![7,13,5].some(has)){
  if(!has(8))art+=draw(contour.pulp,'none',0,'#506b81',.36)
  art+=draw(contour.rim,'#e1ebee',1.25)
  const sheen=multi?'M8 52Q6 58 8 63':type>=4?'M11 52Q9 57 11 62':'M14 52L13 62'
  art+=draw(sheen,'#ffffff',2.2,'none',.44)
 }
 if(has(8))art+=canalDrawing(t,d?.[8])
 }
 if(has(5)){
  art+=line(5,anatomic?crown:'M6 48H38V71H6Z',3.5,'#805d28')
  if(anatomic)art+=draw(contour.rim,'#ffdb93',1.4,'none',.74)
 }
 if(has(6))art+=line(6,'M2 57H42M2 64H42',3)+line(6,crown,3,'#765725')+line(6,'M15 53L29 65M29 53L15 65',3)
 if(has(4)&&!d?.[4]?.sides)art+=line(4,'M14 68V59H25V68Z',2,colors[4])
 if(has(3)&&!d?.[3]?.sides)art+=circle(3,31,56,4.7,colors[3])
 art+=surfaceDrawing(t,ids,d)
 if(has(9)){
  const roots=d?.[9]?.roots||[]
  const offset=patientRight(t)?12:-12
  const site=k=>k.startsWith('Mezio')||k==='Mezialna'?22+offset:k.startsWith('Disto')||k==='Distalna'?22-offset:!multi&&k==='Bukalna'?16:!multi&&['Lingvalna','Palatinalna'].includes(k)?28:22
  const points=roots.length?[...new Set(roots.map(site))]:[22]
  for(const x of points)art+=circle(9,x,10,points.length>1?5:7)
 }
 if(has(7))for(const side of ['mes','dist']){
  const value=d?.[7]?.[side]
  if(!value)continue
  const right=(side==='mes')===patientRight(t)
  const y=45-31*(['0 mm',...mm,'> 10 mm'].indexOf(value)/21)
  if(value==='Ni ocenljivo')art+='<text x="'+(right?38:6)+'" y="34" fill="#ffd28a" font-size="11" text-anchor="middle">?</text>'
  else art+=draw('M'+(right?30:1)+' '+y+'h13','#ffcd7a',2.4)
 }
 if(has(10))art+=crestDrawing(t,d?.[10])
 if(has(11))art+=line(11,'M16 36L22 26L28 36Z',2.5,'#684721')
 if(has(14))art+=line(14,'M36 22Q22 25 36 33',4)
 if(has(15))art+=line(15,'M9 39L23 43L20 49L35 53',3.5)
 if(has(12)){
  const angle=d?.[12]?.angle,sign=patientRight(t)?-1:1
  const degrees=({Vertikalna:0,Mezioangularna:sign*35,Distoangularna:-sign*35,Horizontalna:sign*90,Invertirana:180})[angle]
  const scale=degrees===undefined?0.75:Math.abs(degrees)===90?.51:degrees%180?.62:.8
  art='<g transform="translate(22 39) rotate('+(degrees??0)+') scale('+scale+') translate(-22 -39)">'+art+'</g>'+line(12,'M4 72H40',3)
 }
 if(has(1))art+=line(1,has(6)?'M11 14L33 38M33 14L11 38':'M6 17L38 64M38 17L6 64',4)
 if(has(0))art+=line(0,'M14 58L20 64L31 52',3.5)
 if(has(2))art=draw('M14 29C14 14 35 16 30 30Q29 33 22 38V43M22 52V53',colors[2],5)
 if(has(18))art+=line(18,'M1 15Q22 32 43 15',4)
 if(has(19))art+=line(19,'M1 16L43 22M1 22L43 28',3)
 if(has(16)){
  const location=d?.[16]?.location
  if(!location?.length)art+=circle(16,22,47,3,colors[16])
  for(const side of location||[]){
   const right=(side==='Mezialno')===patientRight(t)
   art+=line(16,right?'M35 42L41 49H35Z':'M9 42L3 49H9Z',1.6,colors[16])
  }
 }
 if(has(17))art+=line(17,'M31 13L39 5L42 8L34 16L29 18Z',1.8,'#6b819a')
 return '<svg aria-hidden="true" viewBox="0 0 44 78" stroke-linecap="round" stroke-linejoin="round"><g'+(!upperArch(t)?' transform="translate(0 78) scale(1 -1)"':'')+'>'+art+'</g></svg>'
}
function legend(ids){
 return ids.map(i=>'<span style="--ink:'+colors[i]+'">'+symbol(i===19?'46':'16',[i])+'<strong>'+codes[i]+'</strong> '+names[i]+'</span>').join('')
}

function toothSvg(t,ids,r,anatomic=false,child=false){
 const v=r?.dev||{},milk=isMilk(t)
 let art=symbol(t,ids,r?.details,anatomic)
 const frame=body=>'<svg aria-hidden="true" viewBox="0 0 44 78">'+body+'</svg>'
 const mark=(s,c)=>frame('<text x="22" y="46" font-family="sans-serif" font-size="23" text-anchor="middle" fill="'+c+'">'+s+'</text>')
 if(!milk&&child&&!r)return frame('<rect x="4" y="6" width="36" height="66" rx="18" stroke="#90adcb" stroke-dasharray="4 4" stroke-width="1.7" fill="#192d42" fill-opacity=".72"/>')
 if(['Izpadel','Prezgodnja izguba'].includes(v.presence))return mark('×','#ffaaa2')
 if(v.bud==='Ni viden')return mark('NV','#e5bc7b')
 if(v.bud==='Ni ocenljivo'&&!v.eruption&&!ids.length)return mark('?','#ccbaff')
 if(milk){
  art=art.replace('#304357','#554972').replace('#41576b','#736595')
  if(v.findings?.includes('Kovinska pediatrična prevleka'))art=art.replace('</g></svg>','<path d="M7 48H37V68Q21 74 7 68Z" fill="#b9c9e6" fill-opacity=".72" stroke="#fefefe" stroke-width="2"/></g></svg>')
  if(v.extent&&v.extent!=='Ni ocenljivo'&&!ids.includes(1)){
   const h=7+parseInt(v.extent)*.38
   art=art.replace('</g></svg>','<path d="M3 '+h+'H41" stroke="#ffc783" stroke-width="3" stroke-dasharray="3 4"/></g></svg>')
  }
 }else if(v.bud==='Viden'||v.eruption==='Neizrasel'||v.crown||v.root){
  const level=({'Začetek razvoja':.1,'⅓':.33,'½':.5,'⅔':.67,'Dokončan':1})[v.root]
  if(level!==undefined&&!ids.length){
   const apical=45-36*level
   art=art.replace(/<g([^>]*)>.*<\/g>/,'<g$1><path d="M10 48L15 '+apical+'M34 48L29 '+apical+'" fill="none" stroke="#8ac4e8" stroke-width="4"/><path d="M10 48Q3 68 13 70H31Q41 68 34 48Z" fill="#b3d4e5" stroke="#def3fc"/></g>')
  }
  art=art.replace('</svg>','<rect x="2" y="2" width="40" height="74" rx="18" stroke="#6fcdf3" stroke-width="1.8" stroke-dasharray="4 3" fill="none"/></svg>')
 }
 return art
}
