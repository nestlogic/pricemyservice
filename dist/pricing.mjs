export const PRESETS={
 cleaning:{label:'House cleaning',job:'Standard home cleaning',hours:3,people:1,rate:25,travelTime:.5,materials:18,travel:10,other:0,monthly:300,billable:80,margin:30,contingency:5,adjustment:0,minimum:110,round:5,tax:0,deposit:25,scope:'Standard cleaning of a 2-bedroom, 2-bath home. Includes kitchen surfaces, bathrooms, dusting, vacuuming and mopping. Interior appliances and heavy buildup are excluded.'},
 deepCleaning:{label:'Deep cleaning',job:'Residential deep cleaning',hours:5,people:2,rate:25,travelTime:.5,materials:35,travel:15,other:0,monthly:300,billable:80,margin:30,contingency:10,adjustment:0,minimum:150,round:5,tax:0,deposit:25,scope:'Detailed cleaning of agreed rooms, including baseboards and accessible fixtures. Confirm condition and size before quoting. Interior appliances, mold remediation and inaccessible areas are excluded.'},
 moveOut:{label:'Move-out cleaning',job:'Move-out cleaning',hours:6,people:2,rate:25,travelTime:.5,materials:40,travel:15,other:0,monthly:300,billable:80,margin:30,contingency:15,adjustment:0,minimum:200,round:5,tax:0,deposit:25,scope:'Clean agreed areas of an empty property, including accessible surfaces, floors and bathrooms. Confirm appliance interiors and cabinets separately. Hauling, repairs and hazardous material removal are excluded.'},
 recurring:{label:'Recurring cleaning',job:'Recurring maintenance cleaning',hours:2,people:1,rate:25,travelTime:.5,materials:12,travel:10,other:0,monthly:300,billable:80,margin:30,contingency:5,adjustment:0,minimum:85,round:5,tax:0,deposit:0,scope:'Maintenance cleaning per scheduled visit for agreed rooms. Assumes regular upkeep; first-time deep cleaning, added rooms and heavy buildup are quoted separately.'},
 lawn:{label:'Lawn & garden',job:'Lawn mowing and edging',hours:2,people:1,rate:25,travelTime:.5,materials:12,travel:12,other:5,monthly:400,billable:80,margin:30,contingency:5,adjustment:0,minimum:75,round:5,tax:0,deposit:25,scope:'Mow and edge a standard residential yard. Includes blowing paths clear and green-waste collection. Tree work and oversized debris are excluded.'},
 freelance:{label:'Freelance & creative',job:'Landing page design',hours:8,people:1,rate:40,travelTime:0,materials:0,travel:0,other:25,monthly:200,billable:80,margin:30,contingency:10,adjustment:0,minimum:250,round:5,tax:0,deposit:50,scope:'One landing page design with desktop and mobile layouts. Includes one feedback round and final design files. Copywriting, development and extra revisions are excluded.'},
 custom:{label:'Other service',job:'Service project',hours:4,people:1,rate:30,travelTime:.5,materials:20,travel:10,other:0,monthly:250,billable:80,margin:30,contingency:5,adjustment:0,minimum:0,round:5,tax:0,deposit:25,scope:'Describe the deliverables, quantity, location, included revisions and any exclusions before sending.'}
};
export const LIMITS={hours:[.25,1000],people:[1,50],rate:[.01,10000],travelTime:[0,100],materials:[0,1000000],travel:[0,1000000],other:[0,1000000],monthly:[0,1000000],billable:[1,10000],margin:[0,90],contingency:[0,100],adjustment:[-50,100],minimum:[0,1000000],round:[1,100],tax:[0,30],deposit:[0,100]};
export function validate(v){const errors={};for(const [k,[min,max]] of Object.entries(LIMITS)){const n=Number(v[k]);if(v[k]===''||v[k]===null||!Number.isFinite(n)||n<min||n>max)errors[k]=`Enter a number from ${min} to ${max}.`; }if(!Number.isInteger(Number(v.people)))errors.people='Enter a whole number of people.';if(![1,5,10,25,50,100].includes(Number(v.round)))errors.round='Choose a rounding option.';if(!String(v.job||'').trim())errors.job='Give this job a name.';return errors;}
export function calculate(v){const errors=validate(v);if(Object.keys(errors).length)return{errors};const n=Object.fromEntries(Object.keys(LIMITS).map(k=>[k,Number(v[k])]));const crewHours=(n.hours+n.travelTime)*n.people;const labor=crewHours*n.rate;const overheadRate=n.monthly/n.billable;const overhead=crewHours*overheadRate;const direct=labor+n.materials+n.travel+n.other;const subtotal=direct+overhead;const buffer=subtotal*n.contingency/100;const cost=subtotal+buffer;const target=cost/(1-n.margin/100);const adjustment=target*n.adjustment/100;const adjusted=target+adjustment;const price=Math.ceil(Math.max(adjusted,n.minimum)/n.round)*n.round;const profit=price-cost;const effectiveMargin=price>0?profit/price*100:0;const taxAmount=Math.round(price*n.tax)/100;const total=Math.round((price+taxAmount)*100)/100;const depositAmount=Math.round(total*n.deposit)/100;const balance=Math.round((total-depositAmount)*100)/100;return{errors:{},crewHours,labor,overheadRate,overhead,direct,subtotal,buffer,cost,target,adjustment,adjusted,price,profit,effectiveMargin,taxAmount,total,depositAmount,balance,minimumApplied:n.minimum>adjusted,belowCost:price<cost,belowTarget:effectiveMargin+0.001<n.margin};}


// All amounts are pre-tax. Floors round up to the next currency cent, not down.
export function priceProtection(v) {
  const r = calculate(v);
  if (Object.keys(r.errors).length) return null;
  const centsUp = n => Math.ceil(n * 100) / 100;
  const breakEven = centsUp(r.cost);
  const targetFloor = centsUp(r.target);
  const extraHourCost = Number(v.people) * (Number(v.rate) + r.overheadRate) * (1 + Number(v.contingency)/100);
  const stressCost = r.cost + extraHourCost;
  return {
    breakEven, targetFloor,
    targetShortfall: Math.max(0, Math.round((targetFloor - r.price)*100)/100),
    discountRoom: Math.max(0, Math.round((r.price - targetFloor)*100)/100),
    stressProfit: r.price - stressCost,
    stressMargin: (r.price - stressCost) / r.price * 100,
    extraHourCost
  };
}

export function quoteConversion(quotes) {
  const result = { draft:0, sent:0, accepted:0, declined:0 };
  const statuses = { Draft:'draft', Sent:'sent', Accepted:'accepted', Declined:'declined' };
  for (const q of quotes) {
    if (Object.hasOwn(statuses,q.status)) result[statuses[q.status]]++;
  }
  const decided = result.accepted + result.declined;
  return { ...result, decided, conversion: decided ? result.accepted / decided * 100 : null };
}
