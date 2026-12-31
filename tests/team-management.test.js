'use strict';
const assert=require('node:assert/strict');
const {createStore,apply,KEY}=require('../dist/team-management');
const base=require('../dist/combat-config.json');let saved=null;
const storage={getItem:()=>saved,setItem:(key,value)=>{assert.equal(key,KEY);saved=value}};
const team=createStore(storage);assert.deepEqual(team.get(),{hero:'fusil_test',medic:'baton_metal',includeAurek:true});
assert(team.equip('hero','baton_metal'));assert.deepEqual(team.get(),{hero:'baton_metal',medic:'fusil_test',includeAurek:true});
assert.equal(team.equip('hero','nonsense'),false);team.setIncluded(false);
const restored=createStore(storage);assert.equal(restored.get().includeAurek,false);assert.equal(restored.get().hero,'baton_metal');
const roster=apply([base.units[0],base.reinforcements[0],base.units[1]],base,restored);
assert.equal(roster[0].weapon.id,'baton_metal');assert(roster[0].weapon.actions.includes('staff_strike'));
assert.equal(roster[1].weapon.id,'fusil_test');assert(roster[1].weapon.actions.includes('shoot'));
assert.equal(roster[2].weapon.id,'arme_droide');assert.equal(base.units[0].weapon.id,'fusil_test');
assert.equal(createStore({getItem(){throw Error()},setItem(){throw Error()}}).equip('hero','baton_metal'),true);
console.log('OK équipement partagé, échange, effectif et sauvegarde de simulation');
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
