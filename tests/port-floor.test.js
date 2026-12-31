'use strict';
const assert=require('node:assert/strict');
const {portClamp,atPadOpening,portFrame,plan}=require('../dist/transitions.js');
const pixelY=y=>(y*10-portFrame.y)*portFrame.source/portFrame.height;
const inside=(x,y)=>{const p=portClamp(x,y);return Math.hypot(p.x-x,p.y-y)<1e-9};
// La piste d'atterrissage commence sous le garde-corps, vers 768 px dans le décor.
for(let x=-20;x<=120;x+=.5)for(let y=30;y<=130;y+=.5){
 const p=portClamp(x,y);
 assert(pixelY(p.y)<=756,'piste inaccessible');
 assert(inside(p.x,p.y),'position corrigée stable')
}
assert(inside(39,78),'point de départ');
for(const [x,y] of [[62,59],[25,54],[60,75.5]])assert(inside(x,y),'habitants sur la place');
assert(!inside(3,55)&&!inside(97,55),'façades');
assert(inside(3,78)&&inside(97,78),'place plus large au premier plan');
for(const [x,y] of plan('corridor','port',{x:0,y:.8}).enter)assert(inside(x,y),'arrivée depuis l’allée');
assert(atPadOpening(50,80.7)&&atPadOpening(40,80),'ouverture surveillée');
assert(!atPadOpening(39,78)&&!atPadOpening(20,80.7)&&!atPadOpening(80,80.7),'ni au départ, ni derrière les barrières');
console.log('OK limites de la place, piste d’atterrissage interdite et points de passage')
