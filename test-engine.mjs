// Testi pravil izračuna (29. člen Pravil OZZ). Zagon: node test-engine.mjs
// Primere naj potrdi strokovnjak; neuspešen test pomeni, da se je pravilo spremenilo.
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const src=html.split('// ENGINE-START')[1].split('// ENGINE-END')[0];
const {criteria53,assess573,assessJaw}=new Function(src+';return {gaps541,criteria53,assess573,assessJaw};')();

const U=[18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28];
const S=a=>new Set(a);
const gap=(x,first)=>x.gaps.find(g=>g.teeth[0]===first);
let fails=0;
const t=(name,ok)=>{console.log((ok?'✓ ':'✗ ')+name);if(!ok)fails++;};

// 29/1/3 – kriterij 3 + 2
{
  const c=criteria53(U,S([18,28,17,16,12]));
  t('Kriterij 3 + 2 je odvisen od osmic (18,17,16 + 28 + 12)',c.plus&&c.plusOnlyWith8);
  const x=assess573(U,S([18,28,17,16,12]));
  t('… program to označi kot opombo',x.decision==='review'&&x.issues.some(s=>s.startsWith('29/1/3')));
  t('Pravi 3 + 2 brez osmic (17,16,15 + 24,25)',criteria53(U,S([17,16,15,24,25])).plus);
  t('3 na koncu vrste + 2 (18,17,16,15 + 22,23)',criteria53(U,S([18,17,16,15,22,23])).plus);
}
// 29/1/2 – mostiček
{
  t('Vidni sektor: en manjkajoč sekalec (12)',gap(assess573(U,S([12])),12).front);
  const five=assess573(U,S([13,12,11,21,22]));
  t('Pet vidnih zob: ni »do štirje«, a je ≥ 3 v vrzeli',!gap(five,13).front&&gap(five,13).three);
  t('≥ 3 zaporedni v omejeni vrzeli (16,15,14)',gap(assess573(U,S([16,15,14])),16).three);
  t('Odprta vrzel (17,16,15 brez 18) ni »vrzel« za ≥ 3',!gap(assess573(U,S([18,17,16,15])),18).three);
  t('Skupina: 2+1+2 = 5 zob (17,16 | 14,13 | 11)',gap(assess573(U,S([17,16,14,13,11])),17).group);
  const six=assess573(U,S([17,16,14,13,11,21]));
  t('Skupina: pri šestih razlaga ostane za presojo',!gap(six,17).group&&six.interpretationReview&&six.decision==='review');
  t('Vrzeli, ločene z dvema zoboma, niso skupina',!gap(assess573(U,S([17,16,13,12,22])),17).group);
}
// 29/1/4, 29/1/5, 29/2
{
  t('Totalna proteza: manjkajo vsi zobje',assess573(U,S(U)).decision==='total');
  t('29/1/5: ≥ 5 stranskih zob obojestransko gre v presojo',assess573(U,S([14,15,16,24,25])).decision==='review');
  const opts={choices:{6:'yes',9:'yes'},price:'yes',general:true,comparable:true};
  t('29/2: dve vrzeli z mostičkom in cenejša proteza → delna proteza za vse vrzeli',assess573(U,S([12,22]),opts).decision==='rem-all');
  t('Brez cenovne potrditve ostane presoja',assess573(U,S([12,22]),{...opts,price:'?'}).decision==='review');
}
// 29/6 – vsadki
{
  const x=assessJaw(U,S([16,14]),{16:'missing',15:'implant',14:'missing'});
  t('Samoplačniški vsadek med vrzelma: opozorilo 29/6 in presoja',x.issues[0].startsWith('29/6')&&x.decision==='review');
  const y=assessJaw(U,S([]),{11:'implant'});
  t('Samoplačniški vsadek: šteje kot zob, presoje ne preskoči',y.decision==='review'&&y.c.missing.length===0&&y.issues.some(s=>s.startsWith('29/6')));
  const z=assessJaw(U,S([12]),{12:'implant30'});
  t('Vsadek po 30. členu: šteje kot manjkajoč, ročna presoja',z.decision==='review'&&z.issues.some(s=>s.startsWith('30. člen')));
}
// Opombe za obstoječe nadomestke in prognozo
{
  const x=assessJaw(U,S([15]),{15:'missing',16:'risk',14:'crown'});
  t('Obstoječa prevleka sproži opombo o trajnostni dobi',x.issues.some(s=>s.includes('trajnostno dobo')));
  t('Vprašljiva prognoza sproži opombo',x.issues.some(s=>s.includes('vprašljivo prognozo')));
}

// Isti primer skozi funkcije zaslona Načrt in Rezultat, brez zunanjih odvisnosti.
{
  const elements=new Map();
  const get=id=>{
    if(!elements.has(id))elements.set(id,{classList:{toggle(){},add(){},remove(){}},querySelector(){return null},focus(){},scrollIntoView(){}});
    return elements.get(id);
  };
  const doc={getElementById:get,querySelectorAll:()=>[]};
  const win={addEventListener(){},scrollTo(){}};
  const app=new Function('document','window',html.split('<script>')[1].split('</script>')[0]+
    ';return {bulk4,go,current573,coveredPlan575,refreshAll,getSummary:()=>summary,'+
    'casePrice:(p,g=true)=>{bridgeBio573[0]={8:"yes",11:"yes"};clinicalOK5[0]=true;general53=g;cost[0]=p;render();}};')(doc,win);
  const six=[14,15,21,24,25,26];
  const title='Prvi predlog za celovito oskrbo: delna snemna proteza';
  app.bulk4(six,true);
  app.go(1);
  const plan=get('plan4').innerHTML;
  t('Načrt: snemna rešitev je prva, nadomesti vseh šest zob in ohrani fiksni načrt',
    plan.includes(title)&&plan.indexOf('id="plan575-0-1"')<plan.indexOf('id="plan575-0-0"')&&app.coveredPlan575(0));
  app.go(3);
  const result=()=>get('rightsHeadline576').innerHTML;
  t('Rezultat: celovita proteza prva, brez samodejne potrditve pravice',
    result().indexOf(title)!==-1&&result().indexOf(title)<result().indexOf('Mostiček:')&&app.current573(0).decision==='review'&&
    result().includes('Predvideni zobje: 14, 15, 21, 24, 25, 26.')&&app.getSummary().includes(title));
  for(const price of ['yes','equal']){
    app.casePrice(price);
    t('29/2 – '+price+': potrjena proteza za vse vrzeli',app.current573(0).decision==='rem-all'&&
      result().includes('Delna snemna proteza za vse vrzeli (29/2).')&&six.every(n=>app.current573(0).rows.some(r=>r.n===n&&r.status==='yes')));
  }
  app.casePrice('yes',false);
  t('Brez splošnih pogojev rezultat ne potrdi pravice',result().includes('splošni pogoji še niso potrjeni')&&
    app.current573(0).rows.every(r=>r.status!=='yes'));
  app.casePrice('no');
  t('Dražja proteza: predlog ostane, 29/2 ne pripiše pravice za vse vrzeli',
    result().includes(title)&&result().includes('ker je fiksna oskrba cenejša')&&!app.current573(0).allGaps);
  app.bulk4(six,false);app.bulk4([14,15,21,24,25],true);
  t('Samo pet zob brez niza treh: predlog 3 + 2 se ne prikaže',!result().includes(title));
}

console.log(fails?`\n${fails} test(ov) ni uspelo.`:'\nVsi testi uspešni.');
process.exit(fails?1:0);
