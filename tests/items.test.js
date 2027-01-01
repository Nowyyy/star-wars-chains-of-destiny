const assert=require('node:assert/strict');
const {makeBattle}=require('../dist/combat-core');
const cfg={...require('../dist/combat-config.json'),atb:null};
const fresh=()=>makeBattle(cfg,{random:()=>0});
const b=fresh();
function act(key,target){const id=b.snapshot().current;assert(b.queue(id,key,target));const r=b.impact();assert.equal(b.impact(),null);b.complete();return r}
assert.deepEqual(b.targets('hero','medpack'),[]);
assert.equal(b.queue('hero','medpack','hero'),null);
assert.equal(b.snapshot().inventory.medpack,3);
assert.equal(b.queue('hero','grenade','hero'),null);
act('cover','hero');act('shoot','hero');
assert.equal(b.snapshot().units[0].hp,82);
assert(b.queue('hero','medpack','hero'));
assert.equal(b.snapshot().inventory.medpack,3);
assert.equal(b.snapshot().units[0].hp,82);
assert.equal(b.impact().healing,18);
assert.equal(b.snapshot().inventory.medpack,2);
assert.equal(b.snapshot().units[0].hp,100);
assert.equal(b.queue('hero','grenade','droid'),null);
b.complete();act('shoot','hero');
assert.equal(act('grenade','droid').damage,32);
assert.equal(b.snapshot().inventory.grenade,1);
act('shoot','hero');act('grenade','droid');
assert.equal(b.snapshot().inventory.grenade,0);
act('shoot','hero');assert.equal(b.queue('hero','grenade','droid'),null);
assert.equal(fresh().snapshot().inventory.grenade,2);
assert(!b.available('droid').includes('grenade'));
// Gros bacta : même règle que le bacta, avec sa propre valeur et son propre stock
assert.deepEqual([cfg.items.medpack.healing,cfg.items.medpack_large.healing],[50,150]);
const large=fresh(),use=(key,target)=>{const id=large.snapshot().current;assert(large.queue(id,key,target),key);const r=large.impact();large.complete();return r};
assert.deepEqual(large.targets('hero','medpack_large'),[],'personne à soigner');
for(let i=0;i<5;i++){use('leave_cover'===large.available('hero').find(k=>k==='leave_cover')?'leave_cover':'shoot',large.snapshot().units[0].covered?'hero':'droid');if(large.snapshot().result)break;use('shoot','hero');if(i===2)break}
const hurt=large.snapshot().units[0].hp;assert(hurt<100);assert.equal(large.preview('hero','medpack_large','hero').healing,Math.min(150,100-hurt));
assert.equal(use('medpack_large','hero').healing,Math.min(150,100-hurt));assert.deepEqual([large.snapshot().inventory.medpack,large.snapshot().inventory.medpack_large],[3,0]);
console.log('OK objets, quantités, cibles, soins plafonnés, impact unique, action unique et relance');
