'use strict';
const assert=require('node:assert/strict');
const {createStore,apply,KEY}=require('../dist/team-management');
const base=require('../dist/combat-config.json');let saved=null;
const storage={getItem:()=>saved,setItem:(key,value)=>{assert.equal(key,KEY);saved=value}};
const team=createStore(storage);assert.deepEqual(team.get(),{hero:'fusil_test',medic:'baton_metal',includeAurek:true});
assert(team.equip('hero','baton_metal'));assert.deepEqual(team.get(),{hero:'baton_metal',medic:null,includeAurek:true});assert(team.equip('medic','fusil_test'));
assert.equal(team.equip('hero','nonsense'),false);team.setIncluded(false);
const restored=createStore(storage);assert.equal(restored.get().includeAurek,false);assert.equal(restored.get().hero,'baton_metal');
const roster=apply([base.units[0],base.reinforcements[0],base.units[1]],base,restored);
assert.equal(roster[0].weapon.id,'baton_metal');assert(roster[0].weapon.actions.includes('staff_strike'));
assert.equal(roster[1].weapon.id,'fusil_test');assert(roster[1].weapon.actions.includes('shoot'));
assert.equal(roster[2].weapon.id,'arme_droide');assert.equal(base.units[0].weapon.id,'fusil_test');
assert.equal(createStore({getItem(){throw Error()},setItem(){throw Error()}}).equip('hero','baton_metal'),true);
let kept=null;const disk={getItem:()=>kept,setItem:(key,value)=>{kept=value}},bare=createStore(disk);
assert(bare.equip('hero','baton_metal'));assert.equal(createStore(disk).get().medic,null,'ancien porteur sans arme, choix conservé');assert.equal(bare.owner('fusil_test'),null,'arme remplacée disponible');
assert(bare.equip('medic','baton_metal'));assert.deepEqual([bare.get().hero,bare.get().medic],[null,'baton_metal']);
const unarmed=apply([base.units[0],base.reinforcements[0],base.units[1]],base,bare);
assert.deepEqual(unarmed[0].weapon,{id:null,actions:[]});assert.equal(unarmed[2].weapon.id,'arme_droide');
const fight=require('../dist/combat-core').makeBattle({...base,atb:null,units:unarmed.map(u=>({...u,initiative:u.id==='hero'?100:1}))});
assert.equal(fight.snapshot().current,'hero');assert(fight.available('hero').includes('cover'));assert(!fight.available('hero').includes('shoot'));
assert(bare.equip('hero','baton_metal'));assert.equal(createStore(disk).equipped('hero','weapon'),'baton_metal');
console.log('OK équipement partagé, transfert, effectif et sauvegarde de simulation');
// A new item type and many more entries can be added to the catalog without changing the store.
const catalog=require('../dist/equipment-catalog');
catalog.items.push({id:'extra_test',slot:'weapon',label:'Pistolet',description:'Essai',weapon:{id:'extra_test',actions:['shoot']}},{id:'outil_test',slot:'gear',label:'Outil'});
try{
 const store=createStore(null);assert.equal(store.owner('extra_test'),null);assert(store.equipSlot('hero','weapon','extra_test'));
 assert.equal(store.equipped('hero','weapon'),'extra_test');assert.equal(store.owner('fusil_test'),null);
 assert.equal(apply([base.units[0]],base,store)[0].weapon.id,'extra_test');
 assert(store.equipSlot('hero','gear','outil_test'));assert.equal(store.owner('outil_test').id,'hero');
 assert(store.equipSlot('medic','gear','outil_test'));assert.equal(store.equipped('hero','gear'),null);assert.equal(store.owner('outil_test').id,'medic');
 assert.equal(store.equipSlot('hero','outfit','outil_test'),false);
}finally{catalog.items.splice(-2)}
// Tenue et lunettes en deux exemplaires : chacun garde les siennes ; une arme reste unique.
{
 const store=createStore(null);
 for(const id of ['hero','medic'])assert.deepEqual([store.equipped(id,'outfit'),store.equipped(id,'gear')],['tenue_mine','lunettes_mineur']);
 assert.equal(store.lender('medic','tenue_mine'),null,'aucun transfert');assert(store.equipSlot('medic','outfit','tenue_mine'));assert.equal(store.equipped('hero','outfit'),'tenue_mine');
 assert.equal(store.lender('medic','fusil_test').id,'hero');
 const old=createStore({getItem:()=>JSON.stringify({version:1,team:{hero:'fusil_test',medic:'baton_metal',includeAurek:true},extra:{hero:{outfit:'tenue_mine',gear:'lunettes_mineur'},medic:{}}}),setItem(){}});
 assert.equal(old.equipped('medic','gear'),'lunettes_mineur','ancienne sauvegarde complétée');
 const swapped=createStore({getItem:()=>JSON.stringify({version:1,team:{hero:'fusil_test',medic:'baton_metal',includeAurek:true},extra:{hero:{},medic:{outfit:'tenue_mine'}}}),setItem(){}});
 assert.equal(swapped.equipped('hero','outfit'),'tenue_mine')
}
