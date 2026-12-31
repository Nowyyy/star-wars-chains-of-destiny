'use strict';
const assert=require('node:assert/strict');
const {makeBattle}=require('../dist/combat-core.js');
const base={...require('../dist/combat-config.json'),atb:null,momentum:{...require('../dist/combat-config.json').momentum,initial:2}};
const clone=()=>JSON.parse(JSON.stringify(base));
function rng(...values){let i=0;return ()=>values[i++]??.01}
function acts(c,id,key,target){let q=c.queue(id,key,target);assert(q,'action attendue');let before=c.snapshot();assert.equal(before.phase,'animating');assert.equal(c.complete(),false,'impossible de terminer avant impact');return q}
function main(){
 let c=makeBattle(clone(),{random:rng(.99,0,.01,.01,.01,.01)});assert.deepEqual(c.snapshot().order,['hero','droid']);assert.equal(c.snapshot().phase,'player');
 acts(c,'hero','cover','droid');assert.equal(c.queue('hero','shoot','droid'),null,'une action par tour');assert.equal(c.snapshot().units[0].covered,false);c.impact();assert.equal(c.snapshot().units[0].covered,true);assert.equal(c.impact(),null,'impact unique');c.complete();assert.equal(c.snapshot().phase,'enemy');assert.equal(c.snapshot().units[0].covered,true);
 acts(c,'droid','shoot','hero');assert.equal(c.snapshot().units[0].hp,100,'PV inchangés avant impact');let x=c.impact();assert.equal(x.hit,true);assert.equal(x.damage,18);assert.equal(c.snapshot().units[0].hp,82);c.complete();assert.equal(c.snapshot().current,'hero');assert.equal(c.snapshot().units[0].covered,true,'reste à couvert');
 assert.equal(x.absorbed,0);assert.equal(c.snapshot().units[0].coverHp,30);acts(c,'hero','cover_shot','droid');assert.equal(c.impact().damage,24);c.complete();
 c=makeBattle(clone(),{random:rng(.99,0,.01)});acts(c,'hero','burst','droid');x=c.impact();assert.equal(x.hit,true);assert.equal(x.damage,40);assert.equal(c.snapshot().units[1].hp,55);assert.equal(c.snapshot().units[0].covered,false);c.complete();
 c=makeBattle(clone(),{random:rng(.99,0,.99)});acts(c,'hero','burst','droid');x=c.impact();assert.equal(x.hit,false);assert.equal(x.damage,0);assert.equal(c.snapshot().units[1].hp,95);c.complete();
 let cfg=clone();cfg.units[0].weapon.actions=['shoot'];c=makeBattle(cfg,{random:rng(.99,0)});assert(!c.available('hero').includes('burst'));assert(!c.available('hero').includes('cover_shot'));assert(c.available('hero').includes('cover'));assert.equal(c.queue('hero','burst','droid'),null);
 cfg=clone();cfg.units[1].maxHp=20;c=makeBattle(cfg,{random:rng(.99,0,.01)});acts(c,'hero','shoot','droid');assert.equal(c.snapshot().result,null);c.impact();assert.equal(c.snapshot().result,null,'résultat après animation');c.complete();assert.equal(c.snapshot().result,'victory');assert.equal(c.queue('hero','shoot','droid'),null);
 cfg=clone();cfg.units[0].maxHp=10;c=makeBattle(cfg,{random:rng(0,.99,.01)});assert.equal(c.snapshot().current,'droid');assert.equal(c.queue('hero','shoot','droid'),null,'action joueur bloquée au tour adverse');acts(c,'droid','shoot','hero');c.impact();c.complete();assert.equal(c.snapshot().result,'defeat');
 const fresh=makeBattle(cfg,{random:rng(.99,0)});assert.equal(fresh.snapshot().units[0].hp,10);assert.equal(fresh.snapshot().result,null);
 cfg=clone();const units=[...cfg.units,{id:'ally',name:'Allié',side:'player',maxHp:50,initiative:30,weapon:{actions:['shoot']}},{id:'foe2',name:'Autre',side:'enemy',maxHp:50,initiative:20,weapon:{actions:['shoot']}}];c=makeBattle(cfg,{random:rng(0,0,0,0),units});assert.equal(c.snapshot().order.length,4);assert.equal(c.snapshot().current,'ally');
 console.log('OK : initiative, actions uniques, impacts différés, précision, couverture, rafale, victoire, défaite, relance et extension à plusieurs unités.');
}
main();

// Les réglages de développement restent propres au héros de la simulation.
{
 const cfg=clone();
 Object.assign(cfg.units[0],{maxHp:144,attack:30,defense:5,accuracy:100,evasion:25,initiative:99});
 const battle=makeBattle(cfg,{random:rng(0,.99,.99,0)});
 assert.equal(battle.snapshot().current,'hero');
 assert.equal(battle.snapshot().units[0].hp,144);
 const shot=battle.queue('hero','shoot','droid');
 assert.equal(shot.accuracy,1);
 assert.equal(battle.impact().damage,30);battle.complete();
 const reply=battle.queue('droid','shoot','hero');
 assert.equal(reply.accuracy,(cfg.attacks.enemy_shot||cfg.attacks.shoot).accuracy-.25);
 assert.equal(battle.impact().damage,13);
}
