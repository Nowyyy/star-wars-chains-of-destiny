'use strict';
const assert=require('node:assert/strict');
const {makeBattle}=require('../dist/combat-core.js'),base=require('../dist/combat-config.json');
const rules=base.critical,hero=base.units[0],droid=base.units[1];
assert.deepEqual(rules,{baseChance:.05,perTechnique:.01,maxChance:.4,enemyChance:.05,multiplier:1.5});
// Hasard piloté : deux jets d'initiative, puis [toucher, critique…]. La suite vaut 0.
function battle({rolls=[],player={},enemy={},first='hero',config={}}={}){
 const queue=[...(first==='hero'?[.99,0]:[0,.99]),...rolls];let used=0;
 const b=makeBattle({...base,atb:null,momentum:{...base.momentum,initial:2},...config,units:[{...hero,initiative:first==='hero'?100:0,...player},{...droid,initiative:first==='hero'?0:100,...enemy}]},{random:()=>{used++;return queue.shift()??0}});
 return {b,used:()=>used}
}
function attack(options,key='shoot'){
 const {b,used}=battle(options),[a,t]=options.first==='droid'?['droid','hero']:['hero','droid'],before=used();
 const pending=b.queue(a,key,t);const rolled=used()-before;return {...b.impact(),pending,rolled,b}
}
const HIT=0,MISS=.999,CRIT=.9999,NORMAL=0;
// Dégâts
let r=attack({rolls:[HIT,CRIT]});assert.equal(r.criticals,1);assert.equal(r.damage,36,'24 devient 36');
r=attack({rolls:[HIT,NORMAL]});assert.equal(r.criticals,0);assert.equal(r.damage,24);
r=attack({rolls:[HIT,CRIT],enemy:{defense:3}});assert.equal(r.damage,32,'après la Défense, arrondi : 21 × 1,5 = 31,5');
// Une attaque ratée ne tire même pas le critique
r=attack({rolls:[MISS,CRIT]});assert.equal(r.hit,false);assert.equal(r.criticals,0);assert.equal(r.damage,0);assert.equal(r.rolled,1);
// Cible à couvert : impossible, même touchée
{
 const {b}=battle({rolls:[HIT,CRIT,CRIT]});b.queue('hero','cover');b.impact();b.complete();
 assert.equal(b.snapshot().current,'droid');assert(b.snapshot().units[0].covered);assert.equal(b.criticalChance('droid','shoot','hero'),0);
 b.queue('droid','shoot','hero');const hit=b.impact();assert.equal(hit.hit,true);assert.equal(hit.criticals,0);assert.equal(hit.damage,18)
}
// Chances
const chance=(player,key='shoot')=>battle({player}).b.criticalChance('hero',key,'droid');
const near=(a,b,text)=>assert(Math.abs(a-b)<1e-9,text||a+' ≠ '+b);
near(chance({}),.05,'sans attribut');near(chance({technique:4}),.09,'5 % + 4 points');
near(chance({technique:4,weapon:{...hero.weapon,critBonus:.1}}),.19,'bonus de l’arme');
for(const technique of [35,36,100,1000])near(chance({technique,weapon:{...hero.weapon,critBonus:.5}}),.4,'plafond de 40 %');
near(battle({first:'droid',enemy:{technique:50,weapon:{...droid.weapon,critBonus:.5}}}).b.criticalChance('droid','shoot','hero'),.05,'ennemis : 5 % fixe');
r=attack({rolls:[HIT,.94],first:'droid'});assert.equal(r.criticals,0);r=attack({rolls:[HIT,.96],first:'droid'});assert.equal(r.criticals,1);assert.equal(r.damage,27,'18 × 1,5');
// Rafale : un tirage par tir
for(const [crits,damage] of [[0,40],[1,47],[2,53],[3,60]]){
 r=attack({rolls:[HIT,...Array.from({length:3},(_,i)=>i<crits?CRIT:NORMAL)]},'burst');
 assert.equal(r.rolled,4,'un jet de précision et trois jets de critique');assert.equal(r.criticals,crits);assert.equal(r.damage,damage)
}
// Soins et objets
assert.equal(battle({}).b.criticalChance('hero','grenade','droid'),0);
r=attack({rolls:[CRIT,CRIT,CRIT]},'grenade');assert.equal(r.criticals,0);assert.equal(r.damage,base.items.grenade.damage);
// L'estimation reste celle d'un coup normal
assert.equal(battle({player:{technique:35}}).b.preview('hero','shoot','droid').damage,24);
// Réglages : absents, aucun critique ; invalides, refusés
r=attack({rolls:[HIT,CRIT],config:{critical:undefined}});assert.equal(r.damage,24);
assert.throws(()=>battle({config:{critical:{...rules,maxChance:4}}}),/critique/);
// Fréquence observée sur de vrais tirages
let seed=7;const random=()=>(seed=seed*16807%2147483647)/2147483647;let hits=0,crits=0;
for(let i=0;i<20000;i++){const b=makeBattle({...base,atb:null,units:[{...hero,initiative:100,technique:15},{...droid,initiative:0}]},{random});const p=b.queue('hero','shoot','droid');if(p.hit){hits++;crits+=p.criticals}else assert.equal(p.criticals,0)}
assert(Math.abs(crits/hits-.2)<.012,'environ 20 % : '+crits/hits);
console.log('OK critiques : chances, plafond, défense, couverture, ratés, rafale, objets et réglages');
