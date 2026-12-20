const assert=require('node:assert/strict');
const {controller,random,step}=require('../engine');
const seed=[17,4,7,3];
const a=controller(seed,true), f=controller(seed,false), rng=random(2026);
const clears=[];
let total=31;
for(let t=0;t<3600;t++){
  if(t===0)a.priority=f.priority=1;
  const added=[.66,.13,.23,.12].map(p=>Number(rng()<p));
  total+=added.reduce((n,x)=>n+x,0);
  for(const c of [a,f]){
    const {phase,lane}=c;
    step(c,added);
    assert.equal(c.served+c.q.reduce((n,q)=>n+q.length,0),total);
    if(lane!==c.lane)assert.equal(phase,'All red');
    if(phase==='Green' && c.phase!=='Green')assert.equal(c.phase,'Amber');
    if(c.cleared!==null)clears.push([c.adaptive,c.time]);
  }
}
assert.deepEqual(clears,[[true,7],[false,21]]);
console.log('PASS · conservation, signal transitions and ambulance waits over 3,600 seconds');
