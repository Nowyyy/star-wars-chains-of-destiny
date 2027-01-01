const assert=require('node:assert/strict');
const {makeBattle}=require('../dist/combat-core');
const cfg={...require('../dist/combat-config.json'),atb:null};
function duel(options={}){
 let roll=0;
 const b=makeBattle({...cfg,...options},{random:()=>roll});
 const hero=()=>b.snapshot().units[0];
 function act(key,r=0){
  roll=r;
  const id=b.snapshot().current;
  assert(b.queue(id,key,id==='hero'?'droid':'hero'));
  const impact=b.impact();
  assert.equal(b.queue(id,'cover_shot','droid'),null);
  b.complete();return impact
 }
 assert.equal(b.queue('hero','cover_shot','droid'),null);
 assert.equal(b.queue('hero','leave_cover'),null);
 act('cover');
 assert.deepEqual(b.available('hero'),['medpack','medpack_large','grenade','cover_shot','leave_cover','flee']);
 return {hero,act,b}
}
{
 const {hero,act,b}=duel();
 for(let left=3;left>0;left--){
  assert.equal(act('shoot',.44).absorbed,0);
  assert.equal(hero().coverHp,30);
  assert.equal(hero().coverTurns,left);
  act('cover_shot');
 }
 assert(!hero().covered);
 assert(!b.available('hero').includes('cover_shot'));
 assert.equal(act('shoot').damage,18)
}
{
 const {hero,act,b}=duel();
 const shot=b.queue('droid','shoot','hero');
 assert.equal(shot.accuracy,.45);assert(shot.hit);assert(!shot.coverHit);
 assert.equal(b.impact().damage,18);b.complete();
 assert.equal(hero().coverHp,30);assert.equal(hero().hp,82);
 act('cover_shot');
 const miss=act('shoot',.45);
 assert(miss.coverHit);assert(!miss.hit);assert.equal(miss.damage,0);
 assert.equal(miss.absorbed,18);assert.equal(hero().coverHp,12);
 act('cover_shot');
 const final=act('shoot',.99);
 assert(final.broken);assert.equal(final.absorbed,12);assert.equal(final.damage,0);
 assert.equal(hero().hp,82);assert(!hero().covered);
 act('shoot');const exposed=act('shoot',.5);
 assert.equal(exposed.accuracy,.75);assert.equal(exposed.damage,18);
 assert.equal(act('shoot',.99).coverHit,false)
}
{
 const {hero,act}=duel({coverAccuracyPenalty:1});
 assert(act('shoot',0).coverHit);assert.equal(hero().hp,100)
}
{
 const {hero,act,b}=duel();
 act('shoot');act('leave_cover');
 assert.equal(b.snapshot().current,'droid');
 assert.equal(hero().coverHp,0);
 assert.equal(act('shoot').damage,18);
 act('cover');assert.equal(hero().coverHp,30)
}
console.log('OK durée, résistance, surplus de dégâts, sortie volontaire et redéploiement')
