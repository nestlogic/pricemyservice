import{test}from'node:test';import assert from'node:assert/strict';import{calculate,PRESETS,validate}from'../dist/pricing.mjs';
const close=(a,b)=>assert.ok(Math.abs(a-b)<.000001,`${a} != ${b}`);
test('cleaning example covers time, overhead, contingency and true margin',()=>{const r=calculate(PRESETS.cleaning);close(r.crewHours,3.5);close(r.labor,87.5);close(r.overhead,13.125);close(r.cost,135.05625);close(r.price,195);close(r.profit,59.94375);close(r.depositAmount,48.75);assert.ok(r.effectiveMargin>=30);});
test('margin is not markup',()=>{const v={...PRESETS.custom,hours:1,rate:100,people:1,travelTime:0,materials:0,travel:0,other:0,monthly:0,contingency:0,margin:30,minimum:0,round:1};const r=calculate(v);close(r.target,100/.7);assert.equal(r.price,143);});
test('discount warns when target margin is reduced or cost is not covered',()=>{const r=calculate({...PRESETS.cleaning,adjustment:-50,minimum:0,round:1});assert.ok(r.belowCost);assert.ok(r.belowTarget);assert.ok(r.profit<0);});
test('minimum and rounding never reduce calculated recommendation',()=>{const r=calculate({...PRESETS.cleaning,minimum:301,round:25});assert.equal(r.price,325);assert.ok(r.minimumApplied);});
test('team and overhead scale using person-hours',()=>{const r=calculate({...PRESETS.cleaning,people:2});close(r.crewHours,7);close(r.labor,175);close(r.overhead,26.25);});
test('tax and deposit use rounded client total and remain outside profit',()=>{const a=calculate({...PRESETS.cleaning,tax:8.25,deposit:33});assert.equal(a.taxAmount,16.09);assert.equal(a.total,211.09);assert.equal(a.depositAmount,69.66);assert.equal(a.balance,141.43);close(a.profit,calculate(PRESETS.cleaning).profit);});
test('invalid and blank inputs are rejected, including divide by zero',()=>{for(const patch of[{margin:100},{billable:0},{rate:-1},{hours:''},{people:1.5},{travel:Infinity},{round:3},{tax:31},{job:' '}])assert.ok(Object.keys(validate({...PRESETS.cleaning,...patch})).length);});
test('all templates produce finite recommendations and valid deposit balances',()=>{for(const v of Object.values(PRESETS)){const r=calculate(v);assert.deepEqual(r.errors,{});assert.ok(Number.isFinite(r.total));assert.ok(r.price>=v.minimum);assert.ok(r.effectiveMargin>=v.margin);close(r.depositAmount+r.balance,r.total)}});

import {priceProtection,quoteConversion} from '../dist/pricing.mjs';
test('price protection exposes pre-tax margin floor, discount capacity and overrun cost',()=>{
 const p=priceProtection(PRESETS.cleaning);
 assert.equal(p.breakEven,135.06);
 assert.equal(p.targetFloor,192.94);
 assert.equal(p.discountRoom,2.06);
 assert.equal(p.targetShortfall,0);
 close(p.extraHourCost,30.1875);
 close(p.stressProfit,195-135.05625-30.1875);
});
test('unsafe discount surfaces required increase and overrun loss; invalid input is rejected',()=>{
 const p=priceProtection({...PRESETS.cleaning,adjustment:-50,minimum:0,round:1});
 assert.ok(p.targetShortfall>0);assert.equal(p.discountRoom,0);assert.ok(p.stressProfit<0);
 assert.equal(priceProtection({...PRESETS.cleaning,rate:0}),null);
});
test('conversion excludes drafts, undecided quotes and unknown statuses',()=>{
 assert.deepEqual(quoteConversion(['Draft','Sent','Accepted','Accepted','Declined','unknown','constructor'].map(status=>({status}))),{draft:1,sent:1,accepted:2,declined:1,decided:3,conversion:2/3*100});
 assert.equal(quoteConversion([{status:'Sent'}]).conversion,null);
});
