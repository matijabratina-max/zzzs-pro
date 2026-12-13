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
    ';return {assess573,compared580,bulk4,tab,get:$,current573,proposed575,priceQuantities580,priceSet4,fixedScopeMatches580,getSummary:()=>summary,'+
    'confirm:()=>{bridgeBio573[0]=Object.fromEntries(arches[0].map((_,i)=>[i,"yes"]));clinicalOK5[0]=true;general53=true;confirmed4[0]=true;priceTotals4();},'+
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
  const evalCase=(missing,price)=>a.assess573(A,new Set(missing),{...opts,price});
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
