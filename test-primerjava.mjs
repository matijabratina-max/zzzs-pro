// Zagon: node --test test-primerjava.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const js=html.split('<script>')[1].split('</script>')[0];
const A=[18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28];
const exact=[16,14,12,21,23];
const longer=[17,15,13,11,22,24,26,28];
const opts={choices:Object.fromEntries(A.map((_,i)=>[i,'yes'])),general:true,comparable:true};
function app(){
  const nodes=new Map();
  const get=id=>{
    if(!nodes.has(id))nodes.set(id,{classList:{toggle(){},add(){},remove(){}},querySelector(){return null},querySelectorAll(){return []},focus(){},scrollIntoView(){},setAttribute(){},addEventListener(){}});
    return nodes.get(id);
  };
  const doc={getElementById:get,querySelectorAll:()=>[],addEventListener(){}};
  return new Function('document','window',js+
    ';return {undo4,reset4,setFuture4,setMode4,changeClinical59,assess573,compared580,bulk4,tab,get:$,current573,proposed575,priceQuantities580,priceSet4,fixedScopeMatches580,bridgeSupport5,setBridgeSupport5,planBio5,quickRight5,openRights5,openPlan5,setBridgeBio573,editPlan575,setMode575,undoPlan575,resetPlan575,otherElements575,dentureSet4,dentureCodeSet4,dentureCountSet4,rateSet4,resetRemPrice4,resetQuantities4,priceState:i=>({denture:denture4[i],milling:priceQuantities580(i)[5],clinical:clinicalOK5[i],confirmed:confirmed4[i],cost:cost[i]}),getSummary:()=>summary,'+
    'confirm:(verify=true)=>{if(verify){const n=remDetails575(0).elements;dentureCount4[0]=String(n);dentureCode4[0]=n>10?"93007":"93006";}bridgeBio573[0]=Object.fromEntries(arches[0].map((_,i)=>[i,"yes"]));clinicalOK5[0]=true;general53=true;confirmed4[0]=true;priceTotals4();},'+
    'setPrices:(f,m)=>{rates4[0]=f;rates4[1]=f;denture4[0]=m;rates4[6]=10;},'+
    'setPont:(n,on)=>{plan[n]=on?"pont":"";price4();}};')(doc,{addEventListener(){},scrollTo(){}});

}

test('prekrivanje prepreči potrditev pri kateri koli ceni, ne skrije samostojnih kriterijev',()=>{
  const a=app();
  for(const price of ['?','yes','equal','no']){
    const x=a.assess573(A,new Set(longer),{...opts,price});
    assert.equal(x.overlap,true);
    assert.equal(x.pricePossible,false);
    assert.equal(x.confirmedPrice,'?');
    assert.equal(x.decision,'review');
    assert.deepEqual(x.gaps.filter(g=>g.front).map(g=>g.teeth[0]),[13,11,22]);
    assert.ok(x.rows.every(r=>r.status!=='yes'));
  }
  a.bulk4(longer,true);
  a.tab(1);
  a.setPrices(100,50);
  a.priceSet4(0,5,'0');
  a.confirm();
  assert.equal(a.get('priceApply0').disabled,true);
  assert.match(a.get('priceWhy0').textContent,/Potrebna strokovna presoja/);
  assert.match(a.getSummary(),/Potrebna strokovna presoja/);
  assert.deepEqual(a.proposed575(0).fixed,[13,11,22]);
});
test('ena skupina petih in 3 + 2 ohranita razliko med enako in nižjo ceno',()=>{
  const a=app();
  const evalCase=(missing,price)=>a.assess573(A,new Set(missing),{...opts,foe:'yes',price});
  assert.equal(evalCase(exact,'yes').decision,'rem-all');
  assert.equal(evalCase(exact,'equal').decision,'fixed');
  const six=[14,15,21,24,25,26];
  assert.equal(evalCase(six,'equal').decision,'rem-all');
  assert.equal(evalCase(six,'no').allGaps,false);
  assert.equal(evalCase([...exact,24],'yes').overlap,false);
});
test('seštevek v stotinkah, ločene namenske prevleke in rezkanje',()=>{
  const a=app();
  const q=[3,2,0,0,1,1,2,0],r=[0.1,0.2,'','',0.5,0.1,0.05,''];
  assert.deepEqual(a.compared580(q,r),{fixed:70,rem:70,ready:true});
  assert.equal(a.compared580(q,[...r.slice(0,6),'','']).ready,false);
  assert.equal(a.compared580([3,2,0,0,1,'',2,0],r).ready,false);
});
test('količine iz sheme, skupni nosilec enkrat; napačen fiksni načrt ali nepopoln obračun blokira prenos',()=>{
  const a=app();
  a.bulk4(exact,true);a.tab(1);a.setPrices(100,50);
  assert.deepEqual(a.priceQuantities580(0),[6,5,0,0,1,'',6,0]);
  a.confirm();
  assert.equal(a.get('priceApply0').disabled,true);
  a.priceSet4(0,0,'1');
  assert.equal(a.priceQuantities580(0)[0],6);
  a.priceSet4(0,5,'0');a.confirm();
  assert.equal(a.get('priceApply0').disabled,false);
  a.get('priceApply0').onclick();
  assert.equal(a.current573(0).decision,'rem-all');
  a.priceSet4(0,5,'1');
  assert.equal(a.current573(0).confirmedPrice,'?');
  a.setPont(16,false);a.confirm();
  assert.equal(a.get('priceApply0').disabled,true);
  assert.match(a.get('priceWhy0').textContent,/ne ujemajo s potrjenim obsegom/);
});

const remScenario=[17,16,15,24,25,21];
test('namenska prevleka ohrani ročne točke in rezkanje, ne pa potrditve',()=>{
  const a=app();
  a.bulk4(remScenario,true);
  a.tab(1);
  a.tab(3);
  assert.match(a.get('price4').innerHTML,/oninput="dentureSet4\(0,this.value\)"/);
  assert.match(a.get('price4').innerHTML,/onclick="resetRemPrice4\(0\)"/);
  const oldCrowns=a.priceQuantities580(0)[6];
  a.dentureSet4(0,'123.10');
  a.priceSet4(0,5,'2');
  a.confirm();
  assert.equal(a.priceState(0).clinical,true);
  assert.equal(a.priceState(0).confirmed,true);
  a.setMode575(0,1,'crown');
  a.editPlan575(0,1,23);
  a.tab(3);
  const draft={denture:'123.10',milling:'2',clinical:false,confirmed:false,cost:'?'};
  assert.deepEqual(a.priceState(0),draft);
  assert.equal(a.priceQuantities580(0)[6],oldCrowns+1);
  assert.equal(a.get('priceApply0').disabled,true);
  assert.match(a.get('priceWhy0').textContent,/Preveri ohranjene ročne vnose/);
  assert.equal(a.priceState(1).denture,192.22);
  a.undoPlan575(0,1);
  assert.deepEqual(a.priceState(0),draft);
  assert.equal(a.priceQuantities580(0)[6],oldCrowns);
  a.priceSet4(0,5,'0');
  a.resetPlan575(0,1);
  assert.equal(a.priceState(0).milling,'0');
  a.priceSet4(0,5,'');
  a.otherElements575(0,2);
  assert.equal(a.priceState(0).milling,'');
  a.priceSet4(0,5,'2');
  a.setMode575(0,0,'erase');
  a.editPlan575(0,0,14);
  assert.equal(a.priceState(0).milling,'2');
  assert.equal(a.priceState(0).denture,'123.10');
  a.priceSet4(0,7,'1');
  a.resetRemPrice4(0);
  assert.equal(a.priceState(0).denture,257.62);
  assert.equal(a.priceState(0).milling,'');
  assert.equal(a.priceQuantities580(0)[7],'1');
});
test('samodejni predlogi sledijo načrtu; ročna izbira vrste proteze velja do ponastavitve',()=>{
  const a=app();
  a.bulk4([32,31,41,42],true);
  a.tab(1);
  assert.equal(a.priceState(1).denture,192.22);
  a.otherElements575(1,10);
  assert.equal(a.priceState(1).denture,257.62);
  a.undoPlan575(1,1);
  assert.equal(a.priceState(1).denture,192.22);
  a.setMode575(1,1,'crown');
  a.editPlan575(1,1,33);
  a.editPlan575(1,1,43);
  assert.equal(a.priceState(1).milling,0);
  a.undoPlan575(1,1);
  assert.equal(a.priceState(1).milling,'');
  a.dentureSet4(1,192.22,true);
  a.otherElements575(1,10);
  assert.equal(a.priceState(1).denture,192.22);
  a.priceSet4(1,5,'4');
  a.resetQuantities4(1);
  assert.equal(a.priceState(1).denture,192.22);
  assert.equal(a.priceState(1).milling,'');
  a.resetRemPrice4(1);
  assert.equal(a.priceState(1).denture,257.62);
  a.bulk4([44],true);
  assert.equal(a.priceState(1).denture,192.22);
});
test('štiri rezkanja spremenijo cenejši načrt v preizkusnem obračunu',()=>{
  const a=app(), rates=[94.92,67.74,'','',192.22,6,94.92,''];
  const q=[4,3,0,0,1,0,4,0];
  assert.deepEqual(a.compared580(q,rates),{fixed:58290,rem:57190,ready:true});
  q[5]=4;
  assert.deepEqual(a.compared580(q,rates),{fixed:58290,rem:59590,ready:true});
});

test('iz statusa neposredno na pravico, brez obveznega načrta ali cene',()=>{
  const a=app();
  assert.match(a.get('tools4').innerHTML,/aria-pressed="true"[^>]*>Manjka/);
  assert.match(a.get('extraStatus5').innerHTML,/Ekstrakcija/);
  a.bulk4([32,31,41,42],true);
  a.openRights5();
  assert.equal(a.get('rightsPage').hidden,false);
  assert.equal(a.get('planPage').hidden,true);
  assert.equal(a.get('pricePage').hidden,true);
  assert.match(a.get('rightsHeadline576').innerHTML,/Potrebna presoja.*Potrdi, ali je mostiček za zobe 42, 41, 31, 32/s);
  a.setBridgeBio573(1,a.current573(1).unresolved[0].start,'yes','bioResult');
  assert.match(a.get('rightsHeadline576').innerHTML,/Preveri in potrdi splošne strokovne pogoje/);
  assert.equal(a.get('pricePage').hidden,true);
  a.openPlan5(1,1);
  assert.equal(a.get('planPage').hidden,false);
  assert.match(a.get('plan4').innerHTML,/id="plan575-1-0" hidden/);
  assert.doesNotMatch(a.get('plan4').innerHTML,/id="plan575-1-1" hidden/);
  a.tab(2);
  assert.doesNotMatch(a.get('plan4').innerHTML,/id="plan575-1-0" hidden/);
});
test('primerjava je vidna le za čeljust s podlago; izid ne potrdi spornega ali praznega statusa',()=>{
  const a=app();
  a.openRights5();
  assert.match(a.get('rightsHeadline576').innerHTML,/Ni manjkajočih zob/);
  a.bulk4([14,15],true);a.openRights5();
  assert.match(a.get('rightsHeadline576').innerHTML,/Kriterij ni izpolnjen/);
  a.bulk4([21,24,25,26],true);a.openRights5();
  assert.equal(a.current573(0).lateralReview,true); a.changeClinical59('yes');
  assert.equal(a.get('pricePage').hidden,true);
  for(const g of a.current573(0).unresolved)a.setBridgeBio573(0,g.start,'yes','bioResult');
  assert.equal(a.get('pricePage').hidden,false);
  assert.equal(a.get('priceJaw5-0').hidden,false);
  assert.equal(a.get('priceJaw5-1').hidden,true);
  a.openPlan5(0,0);
  assert.equal(a.get('pricePage').hidden,true);
  a.openRights5();
  assert.equal(a.get('pricePage').hidden,false);
  const x=a.assess573(A,new Set(longer),{...opts,price:'yes'});
  assert.equal(a.quickRight5(x,true).kind,'review');
});

test('izvedljivost v načrtu je predpostavka; pravica in primerjava je ne uporabita',()=>{
  const a=app();
  a.bulk4([32,31,41,42],true);
  a.openPlan5(1,0);
  let x=a.current573(1), gap=x.unresolved[0];
  assert.equal(gap.bio,'?');
  assert.equal(a.planBio5(1,gap),'assumed');
  assert.match(a.get('plan4').innerHTML,/predvidoma izvedljiv \(ni klinično potrjeno\)/);
  assert.match(a.get('clinical5').innerHTML,/Predvidoma izvedljiv \(nepotrjeno\)/);
  a.openRights5();
  assert.equal(a.current573(1).feasible.length,0);
  assert.equal(a.get('pricePage').hidden,true);
  assert.match(a.get('rightsHeadline576').innerHTML,/Potrebna presoja/);
  a.openPlan5(1,0);
  a.setBridgeBio573(1,gap.start,'no','bioPlan');
  gap=a.current573(1).gaps[0];
  assert.equal(a.planBio5(1,gap),'no');
  assert.match(a.get('plan4').innerHTML,/klinično označen kot neizvedljiv/);
  a.setBridgeBio573(1,gap.start,'yes','bioPlan');
  assert.equal(a.current573(1).feasible.length,1);
  a.setBridgeBio573(1,gap.start,'?','bioPlan');
  a.setMode575(1,0,'erase');
  a.editPlan575(1,0,42);
  assert.equal(a.planBio5(1,a.current573(1).unresolved[0]),'?');
});

test('manjkajoči nosilci ene vrzeli blokirajo prenos, čeprav drugi mostiček ostane popoln',()=>{
  const a=app();
  a.bulk4([16,15,14,21],true);a.tab(1);a.setPrices(20,100);a.priceSet4(0,5,'0');a.confirm();
  assert.equal(a.get('priceApply0').disabled,false);
  assert.match(a.get('fixedSum0').textContent,/160\.00/);
  assert.match(a.get('remSum0').textContent,/140\.00/);
  a.get('priceApply0').onclick();
  assert.equal(a.current573(0).decision,'rem-all');
  a.setMode575(0,0,'erase');a.editPlan575(0,0,17);a.tab(1);a.confirm();
  assert.equal(a.get('priceApply0').disabled,true);
  assert.match(a.get('priceWhy0').textContent,/Vrzel 16, 15, 14: manjkajo označeni nosilci 17/);
  a.editPlan575(0,0,13);a.tab(1);a.confirm();
  assert.equal(a.get('priceApply0').disabled,true);
  assert.match(a.get('fixedSum0').textContent,/120\.00/);
  assert.match(a.get('priceTotal0').textContent,/seštevek ni primerljiv/);
  assert.match(a.get('priceWhy0').textContent,/Vrzel 16, 15, 14: ni vrisanih dodeljenih nosilcev/);
  a.get('priceApply0').onclick();
  assert.equal(a.current573(0).confirmedPrice,'?');
  a.undoPlan575(0,0);a.undoPlan575(0,0);a.tab(1);
  assert.equal(a.get('priceApply0').disabled,true);
  a.confirm();
  assert.equal(a.get('priceApply0').disabled,false);
  a.get('priceApply0').onclick();
  assert.equal(a.current573(0).decision,'rem-all');
});
test('drugačen nosilec zahteva ročno dodelitev; skupni nosilec se šteje enkrat',()=>{
  const a=app();
  a.bulk4([16,15,14,21],true);a.tab(1);a.setPrices(20,100);a.priceSet4(0,5,'0');
  const start=a.current573(0).gaps[0].start;
  a.setMode575(0,0,'erase');a.editPlan575(0,0,17);
  a.setMode575(0,0,'abut');a.editPlan575(0,0,18);a.tab(1);a.confirm();
  assert.match(a.get('priceWhy0').textContent,/brez dodelitve mostičku: 18/);
  assert.equal(a.get('priceApply0').disabled,true);
  a.setBridgeSupport5(0,start,18,true);a.tab(1);
  assert.equal(a.priceState(0).milling,'0');
  assert.equal(a.get('priceApply0').disabled,true);
  a.confirm();
  assert.equal(a.get('priceApply0').disabled,false);
  a.setBridgeSupport5(0,start,11,true);a.tab(1);a.confirm();
  assert.equal(a.get('priceApply0').disabled,false);
  assert.equal(a.priceQuantities580(0)[0],4);
  a.setMode575(0,0,'erase');a.editPlan575(0,0,18);a.tab(1);a.confirm();
  assert.match(a.get('priceWhy0').textContent,/manjkajo označeni nosilci 18/);
  a.resetPlan575(0,0);a.tab(1);a.confirm();
  assert.equal(a.get('priceApply0').disabled,false);
});


test('ZZZS 14 · cenejši mostiček le 24–26, enaka cena ali neizvedljivost',()=>{
  const a=app(), abs=new Set([18,17,24,25,26]);
  const run=price=>a.assess573(A,abs,{...opts,price});
  assert.equal(run('no').decision,'fixed');
  assert.deepEqual(run('no').rows.filter(r=>r.status==='yes').map(r=>r.n),[24,25,26]);
  assert.equal(run('equal').decision,'rem-all');
  assert.equal(run('yes').decision,'rem-all');
  assert.equal(a.assess573(A,abs,{...opts,choices:{11:'no'}}).decision,'rem');
});
test('ZZZS 13 · 48 ostane nosilec, 36 ne postane samodejno člen',()=>{
  const a=app();a.bulk4([47,46,45,36,38],true);
  assert.deepEqual(a.proposed575(1).fixed,[47,46,45]);
  assert.deepEqual(a.proposed575(1).supports,[48,44]);
  assert.equal(a.current573(1).partialBase,true);
});
test('FOE · ločena podlaga, izključitev osmic in ponastavitev ob spremembi',()=>{
  const a=app(),abs=[16,15,14,24,26];
  a.bulk4(abs,true);a.openRights5();a.confirm();
  assert.equal(a.current573(0).decision,'review');
  a.changeClinical59('yes');a.confirm();
  assert.deepEqual(a.proposed575(0).fixed,[16,15,14]);
  a.changeClinical59('no');
  assert.equal(a.current573(0).confirmedPrice,'?');
  assert.deepEqual(a.proposed575(0).fixed,abs);
  a.bulk4([12],true);assert.equal(a.current573(0).lateralReview,true);
  const x=a.assess573(A,new Set([18,16,15,24,26]),{...opts,foe:'no'});
  assert.equal(x.lateral,false);assert.equal(x.partialBase,false);
});
test('vsadek je prisoten, izjemo je treba preveriti pred potrditvijo',()=>{
  const a=app(),args={...opts,implants:[14]};
  const abs=new Set([14,15,16]);
  const x=a.assess573(A,abs,args);
  assert.deepEqual(x.c.missing,[16,15]);assert.equal(x.decision,'review');
  assert.equal(a.assess573(A,abs,{...args,implantOK:true}).decision,'none');
});
test('pet razpršenih zob samo po sebi ne zadošča, brezzobost ima prednost',()=>{
  const a=app();
  assert.equal(a.assess573(A,new Set([17,15,14,24,26]),{...opts,foe:'yes'}).decision,'none');
  assert.equal(a.assess573(A,new Set(A),opts).decision,'total');
});

test('vnos statusa odloži izris skritih zavihkov do prvega odpiranja',()=>{
  const a=app();
  a.bulk4([16,15,14],true);
  assert.match(a.get('odont').innerHTML,/id="t16" data-status="missing"/);
  assert.ok(!a.get('plan4').innerHTML);
  assert.ok(!a.get('rightsHeadline576').innerHTML);
  a.openRights5();
  assert.match(a.get('rightsHeadline576').innerHTML,/16, 15, 14/);
  assert.ok(!a.get('plan4').innerHTML);
  a.openPlan5(0,0);
  assert.match(a.get('plan4').innerHTML,/Členi mostička: 16, 15, 14/);
});

test('vrnitev na status in razveljavitev ne uporabita prejšnje klinične potrditve',()=>{
  const a=app();
  a.bulk4([16,15,14],true);
  a.openRights5();a.confirm();
  assert.equal(a.current573(0).decision,'fixed');
  a.tab(0);a.bulk4([14],false);a.openRights5();
  assert.equal(a.current573(0).decision,'none');
  a.tab(0);a.undo4();a.openRights5();
  assert.equal(a.current573(0).decision,'review');
  assert.match(a.get('rightsHeadline576').innerHTML,/Potrdi, ali je mostiček/);
  a.tab(0);a.reset4();a.openRights5();
  assert.equal(a.current573(0).c.missing.length,0);
  assert.doesNotMatch(a.getSummary(),/16, 15, 14/);
});

test('93006/93007: predlog iz sheme (10 ali 11) je informativen do izrecnega vnosa',()=>{
  for(const extra of [0,1]){
    const a=app();a.bulk4([12,22],true);a.tab(1);
    if(extra)a.otherElements575(0,extra);
    a.rateSet4(6,'75.69');a.priceSet4(0,5,'0');a.confirm(false);
    assert.equal(a.priceState(0).denture,extra?257.62:192.22);
    assert.match(a.get('priceTotal0').textContent,extra?/Snemna: 560.38.*Fiksna cenejša/:/Snemna: 494.98.*Snemna cenejša/);
    assert.equal(a.get('priceApply0').disabled,true);
    assert.match(a.get('priceWhy0').textContent,/dejansko število elementov/);
    a.get('priceApply0').onclick();
    assert.equal(a.current573(0).confirmedPrice,'?');
    a.dentureCountSet4(0,String(10+extra));a.confirm(false);
    assert.equal(a.get('priceApply0').disabled,true);
    assert.match(a.get('priceWhy0').textContent,/Izrecno izberi šifro/);
    a.dentureCodeSet4(0,extra?'93007':'93006');a.confirm(false);
    assert.equal(a.get('priceApply0').disabled,false);
    a.get('priceApply0').onclick();
    assert.equal(a.current573(0).decision,extra?'fixed':'rem-all');
  }
});
test('93006/93007: dejansko štetje sme odstopati od sheme, napačna šifra blokira prenos',()=>{
  const a=app();a.bulk4([12,22],true);a.tab(1);a.rateSet4(6,'75.69');a.priceSet4(0,5,'0');
  a.dentureCodeSet4(0,'93006');
  for(const count of ['', '0','-1','10.5','NaN']){
    a.dentureCountSet4(0,count);a.confirm(false);
    assert.equal(a.get('priceApply0').disabled,true);
  }
  for(const count of ['9','10']){
    a.dentureCountSet4(0,count);a.confirm(false);
    assert.equal(a.get('priceApply0').disabled,false);
  }
  a.dentureCountSet4(0,'11');a.confirm(false);
  assert.equal(a.get('priceApply0').disabled,true);
  assert.match(a.get('priceWhy0').textContent,/se ne ujema/);
  a.dentureCodeSet4(0,'93007');a.confirm(false);
  assert.equal(a.get('priceApply0').disabled,false);
  a.dentureSet4(0,'270.55');
  assert.equal(a.get('priceApply0').disabled,true);
  a.confirm(false);assert.equal(a.get('priceApply0').disabled,false);
  a.dentureSet4(0,'0');a.confirm(false);assert.equal(a.get('priceApply0').disabled,true);
});
test('93006/93007: ureditev snemnega načrta, razveljavitev in ponastavitev zahtevajo ponovno izbiro',()=>{
  const a=app();a.bulk4([12,22],true);a.tab(1);a.rateSet4(6,'75.69');a.priceSet4(0,5,'0');
  a.dentureCountSet4(0,'10');a.dentureCodeSet4(0,'93006');a.dentureSet4(0,'180');a.confirm(false);
  assert.equal(a.get('priceApply0').disabled,false);
  a.otherElements575(0,1);a.tab(1);a.confirm(false);
  assert.equal(a.priceState(0).denture,'180');
  assert.equal(a.get('priceApply0').disabled,true);
  assert.match(a.get('priceWhy0').textContent,/dejansko število elementov/);
  a.dentureCountSet4(0,'11');a.dentureCodeSet4(0,'93007');a.confirm(false);
  assert.equal(a.get('priceApply0').disabled,false);
  a.undoPlan575(0,1);a.tab(1);a.confirm(false);
  assert.equal(a.get('priceApply0').disabled,true);
  a.dentureCountSet4(0,'10');a.dentureCodeSet4(0,'93006');a.confirm(false);
  assert.equal(a.get('priceApply0').disabled,false);
  a.resetRemPrice4(0);a.priceSet4(0,5,'0');a.confirm(false);
  assert.equal(a.get('priceApply0').disabled,true);
  assert.match(a.get('priceWhy0').textContent,/dejansko število elementov/);
  a.dentureCountSet4(0,'10');a.dentureCodeSet4(0,'93006');a.confirm(false);
  a.bulk4([11],true);a.tab(1);a.confirm(false);
  assert.equal(a.get('priceApply0').disabled,true);
});
test('93006/93007: vmesnik pokaže dejanski vnos, izbiro in razlog blokade',()=>{
  const a=app();a.bulk4([12,22],true);a.tab(1);
  const html=a.get('price4').innerHTML;
  assert.match(html,/id="dentureCount-0"[^>]+value=""[^>]+oninput="dentureCountSet4\(0,this.value\)"/);
  assert.match(html,/id="denture93006-0" onclick="dentureCodeSet4\(0,'93006'\)"/);
  assert.match(html,/id="denture93007-0" onclick="dentureCodeSet4\(0,'93007'\)"/);
  assert.match(html,/id="dentureVerify-0" role="status"/);
  assert.match(html,/Potrjujem izbrano šifro in točke proteze/);
});
