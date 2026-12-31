const assert=require('node:assert/strict');
const {makeBattle}=require('../dist/combat-core');
const base={...require('../dist/combat-config.json'),atb:null};
for(const chance of [0,1]){
 const b=makeBattle({...base,escapeChance:chance},{random:()=>0});
 assert(!b.available('droid').includes('flee'));
 assert(b.queue('hero','flee','hero'));
 assert.equal(b.snapshot().result,null);
 assert.equal(b.queue('hero','shoot','droid'),null);
 const impact=b.impact();assert.equal(impact.escaped,!!chance);
 assert.equal(b.impact(),null);b.complete();
 if(chance){assert.equal(b.snapshot().result,'escaped');assert.equal(b.snapshot().phase,'finished')}
 else {assert.equal(b.snapshot().result,null);assert.equal(b.snapshot().current,'droid')}
 assert.equal(b.snapshot().units[0].hp,100);
 assert.equal(b.snapshot().units[1].hp,95);
}
console.log('OK fuite réussie, échec, action unique, tour ennemi et PV conservés')
