'use strict';
const assert=require('node:assert/strict');
const Loot=require('../dist/combat/loot.js'),tables=require('../dist/combat-config.json').loot;
const rules=tables.prologue;
Loot.validate(tables);
assert.deepEqual([rules.credits,rules.bacta.chance,rules.bacta.missBonus,rules.bacta.maxStock,rules.items],[{min:8,max:15},.2,.15,5,[]]);
let seed=11;const random=()=>(seed=seed*16807%2147483647)/2147483647;
const win=(state,options={})=>Loot.resolve({state,rules,result:'victory',enemies:1,random,...options});
const count=(out,id)=>out.entries.filter(e=>e.id===id).reduce((sum,e)=>sum+e.quantity,0);
const empty=()=>({...Loot.fresh(),bactas:0});
// 10 000 combats du prologue : crédits et bactas seulement, 8 à 15 par droïde, un bacta au plus
const perDroid=new Set();let bactas=0;
for(let i=0,state=empty();i<10000;i++){
 const enemies=1+i%4,out=win({...state,bactas:0},{enemies});
 assert(out.entries.every(e=>['credits','bacta'].includes(e.id)&&!e.scripted));assert.deepEqual(out.state.equipment,[]);
 assert(out.credits>=8*enemies&&out.credits<=15*enemies);assert.equal(count(out,'credits'),out.credits);
 if(enemies===1)perDroid.add(out.credits);
 assert(count(out,'bacta')<=1);bactas+=count(out,'bacta');state=out.state
}
assert.deepEqual([...perDroid].sort((a,b)=>a-b),[8,9,10,11,12,13,14,15],'toutes les valeurs, bornes comprises');
assert(bactas>3000&&bactas<4200,'fréquence plausible : '+bactas);
// La chance monte de 15 points, plafonne à 100 %, puis revient à 20 %
let state=empty();const seen=[];
for(let i=0;i<7;i++){state=win(state,{random:()=>.9999}).state;seen.push(state.chance)}
assert.deepEqual(seen,[.35,.5,.65,.8,.95,1,.2]);assert.equal(state.bactas,1);
const at=(chance,roll)=>{const rolls=[0,roll];return win({...empty(),chance},{random:()=>rolls.shift()})};
assert.equal(count(at(null,.19),'bacta'),1);assert.equal(count(at(null,.2),'bacta'),0);assert.equal(count(at(.35,.34),'bacta'),1);
// Un tirage par combat, pas par ennemi
let draws=0;win(empty(),{enemies:4,random:()=>{draws++;return .5}});assert.equal(draws,5,'quatre tirages de crédits et un de bacta');
// Stock plein : aucun tirage, la chance ne bouge pas
draws=0;let out=win({...Loot.fresh(),bactas:5,chance:.65},{random:()=>{draws++;return 0}});
assert.equal(draws,1);assert.equal(count(out,'bacta'),0);assert.equal(out.state.chance,.65);assert.equal(out.state.bactas,5);
// Butin scripté : garanti, une seule fois, en plus de l'aléatoire ou à sa place
const gift={id:'essai.duel',credits:50,items:[{id:'fusil_test'},{id:'bacta',quantity:2}]};
out=win(empty(),{scripted:gift,random:()=>.9999});
assert.deepEqual(out.entries.map(e=>[e.id,e.quantity,!!e.scripted]),[['credits',15,false],['credits',50,true],['fusil_test',1,true],['bacta',2,true]]);
assert.equal(out.credits,65);assert.deepEqual(out.state,{bactas:2,largeBactas:0,chance:.35,received:['essai.duel'],equipment:['fusil_test']});
const replay=win(out.state,{scripted:gift,random:()=>.9999});assert.equal(replay.credits,15);assert(replay.entries.every(e=>!e.scripted));assert.equal(replay.state.bactas,2);
assert.deepEqual(win(JSON.parse(JSON.stringify(out.state)),{scripted:{...gift,random:false}}).entries,[],'ni après une sauvegarde');
out=win({...empty(),chance:.5},{scripted:{...gift,random:false}});assert.equal(out.credits,50);assert.equal(out.state.chance,.5,'aléatoire coupé');
assert.equal(win({...empty(),bactas:5},{scripted:gift}).state.bactas,7,'le plafond ne bloque pas un butin garanti');
// Gros bacta : scripté seulement, compté à part, sans effet sur le tirage
out=win(empty(),{scripted:{id:'essai.cuve',items:[{id:'gros_bacta',quantity:2}]},random:()=>.9999});assert.deepEqual([out.state.bactas??0,out.state.largeBactas,out.state.equipment],[0,2,[]]);
draws=0;win({...empty(),largeBactas:9},{random:()=>{draws++;return .5}});assert.equal(draws,2);
// Fuite et défaite
for(const result of ['escaped','defeat',null]){
 draws=0;out=win({...empty(),chance:.5},{result,scripted:gift,enemies:4,random:()=>{draws++;return 0}});
 assert.deepEqual([out.entries,out.credits,draws],[[],0,0]);assert.deepEqual(out.state,{...empty(),chance:.5})
}
// Départ, pureté et sauvegardes abîmées
assert.equal(Loot.stock(Loot.fresh(),rules),rules.bacta.start);assert.equal(win(Loot.fresh(),{random:()=>0}).state.bactas,rules.bacta.start+1);
const frozen=Object.freeze({...empty(),received:Object.freeze([]),equipment:Object.freeze([])});win(frozen,{scripted:gift});
assert.deepEqual(Loot.clean({bactas:-2,chance:7,received:'x',equipment:[1,'a','a']}),{bactas:null,largeBactas:0,chance:null,received:[],equipment:['a']});
assert.deepEqual(Loot.clean(undefined),Loot.fresh());
// Un autre chapitre peut ouvrir des objets, seulement par ses données
const later={...rules,items:[{id:'baton_metal',chance:.5}]};
out=win(empty(),{rules:later,random:()=>0});assert.equal(count(out,'baton_metal'),1);assert.equal(count(win(out.state,{rules:later,random:()=>0}),'baton_metal'),0,'objet unique');
assert.throws(()=>Loot.validate({x:{...rules,credits:{min:9,max:3}}}),/invalide/);assert.throws(()=>Loot.validateScripted({items:[]}),/invalide/);assert.throws(()=>Loot.validateScripted({id:'a',items:[{id:'bacta',quantity:0}]}),/invalide/);
console.log('OK butin : crédits, bactas, chance, plafond, butin scripté unique, fuite, défaite et chapitres');
