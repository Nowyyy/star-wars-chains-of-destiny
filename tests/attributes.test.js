'use strict';
const assert=require('node:assert/strict');
const {createStore,KEY}=require('../dist/attributes.js'),{makeBattle}=require('../dist/combat-core.js');
let data=null,level=1;const storage={getItem:()=>data,setItem:(k,v)=>{assert.equal(k,KEY);data=v}};
const store=createStore(storage,()=>level);
assert.equal(store.available('hero'),0);assert.equal(store.spend('hero',{tir:1}),false);
level=2;assert.equal(store.available('hero'),2);assert.equal(store.spend('hero',{tir:3}),false,'pas plus que les points gagnés');assert.equal(store.spend('hero',{}),false);
assert(store.spend('hero',{vigueur:1,technique:1}));assert.equal(store.available('hero'),0);
const again=createStore(storage,()=>level);
assert.deepEqual(again.bonus('hero'),{maxHp:10,accuracy:0,evasion:0,defense:2});assert.equal(again.available('medic'),2);
data=JSON.stringify({version:1,characters:{hero:{tir:99}}});assert.equal(createStore(storage,()=>level).bonus('hero').accuracy,0,'répartition impossible ignorée');
data='{';assert.equal(createStore(storage,()=>level).available('hero'),2);
// Le bonus s'ajoute à la précision de chaque attaque, sans dépasser 100 %.
const cfg={...require('../dist/combat-config.json'),atb:null};
const shot=(bonus,extra={})=>{const b=makeBattle({...cfg,units:cfg.units.map(u=>u.side==='player'?{...u,initiative:100,accuracyBonus:bonus,...extra}:{...u,initiative:0})});return b.queue('hero','shoot',cfg.units.find(u=>u.side==='enemy').id).accuracy};
assert(Math.abs(shot(4)-.89)<1e-9);assert.equal(shot(90),1);assert(Math.abs(shot(0)-.85)<1e-9);assert(Math.abs(shot(4,{accuracy:50})-.5)<1e-9,'valeur de développement prioritaire');
console.log('OK attributs, points par niveau, sauvegarde et précision en combat');
