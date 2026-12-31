const assert=require('node:assert/strict');
const cfg={...require('../dist/combat-config.json'),atb:null,momentum:{...require('../dist/combat-config.json').momentum,initial:2}};
const {makeBattle}=require('../dist/combat-core');
const units=[...cfg.units,...cfg.reinforcements];
const b=makeBattle(cfg,{units,random:()=>0});
function act(k,t){
 const id=b.snapshot().current;
 assert(b.queue(id,k,t));
 const result=b.impact();b.complete();return result
}
assert.deepEqual(b.targets('hero','burst'),['droid','second']);
assert.equal(b.queue('hero','shoot','medic'),null);
act('burst','second');
assert.equal(b.snapshot().units[3].hp,35);
act('shoot','hero');
assert.deepEqual(b.targets('medic','heal'),['hero','medic']);
assert.equal(b.queue('medic','heal','droid'),null);
assert.equal(act('heal','hero').healing,18);
act('shoot','medic');act('shoot','second');act('shoot','hero');
act('shield','hero');
assert(b.snapshot().units[0].shielded);assert(!b.available('hero').includes('cover_shot'));
assert.equal(act('shoot','hero').damage,9);
assert.equal(b.snapshot().units[0].covered,false);
act('shoot','second');
assert.deepEqual(b.targets('hero','shoot'),['droid']);
assert.equal(b.snapshot().result,null);
console.log('OK ciblage, soin, expiration de la protection et exclusion des unités K.O.');
