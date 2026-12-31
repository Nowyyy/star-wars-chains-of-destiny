'use strict';
const assert=require('node:assert/strict');
const {findPosition}=require('../dist/companion-placement.js');
const npcs=[{x:62,y:59},{x:25,y:54},{x:53,y:71}];
function clear(x,y){return x>=15&&x<=85&&y>=49&&y<=91&&!npcs.some(n=>Math.hypot(x-n.x,y-n.y)<5.3)&&!(x>48.2&&x<55.8&&y>89.7&&y<95.3)}
for(const [player,npc] of [[{x:62,y:65},npcs[0]],[{x:25,y:60},npcs[1]],[{x:53,y:77},npcs[2]],[{x:16,y:70},npcs[1]],[{x:53,y:89},npcs[2]]]){
 const p=findPosition(player,npc,clear);assert(p,'A valid position should be found');assert(Math.hypot(p.x-player.x,p.y-player.y)>=4.99);
 for(let i=1;i<=100;i++){const t=i/100;assert(clear(player.x+(p.x-player.x)*t,player.y+(p.y-player.y)*t),'The entire path must avoid obstacles and NPCs')}
 assert(Math.abs(p.heading-Math.atan2(npc.x-p.x,npc.y-p.y))<1e-10,'Companion faces the NPC');
}
assert.equal(findPosition({x:0,y:0},{x:5,y:0},()=>false),null,'No unsafe fallback when surrounded');
console.log('OK placement, trajectoire et orientation du compagnon');
const {fraction}=require('../dist/companion-placement.js');
const enter={phase:'enter',started:1000};assert.equal(fraction(enter,1000),0);assert.equal(fraction(enter,1550),1);
const interrupted=fraction(enter,1200),returning={phase:'return',started:1200,from:interrupted};
assert.equal(fraction(returning,1200),interrupted,'No jump if the dialogue is closed before the companion arrives');
assert(fraction(returning,1475)<interrupted);assert.equal(fraction(returning,1750),0);
const fullReturn={phase:'return',started:2000,from:1};assert.equal(fraction(fullReturn,2000),1);assert.equal(fraction(fullReturn,2550),0);
console.log('OK apparition, retour et interruption sans saut');
