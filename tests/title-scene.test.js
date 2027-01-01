'use strict';
const assert=require('node:assert/strict');
const {createDirector,EVERY,SHIP,CUES,ACTS}=require('../dist/accueil/scene.js');
const DT=1/30;let seed=3;const random=()=>(seed=seed*16807%2147483647)/2147483647;
// Une heure devant le menu
const d=createDirector(random),ships=[],acts=[];let t=0,ship=false,act=null,before=null,seen={};
while(t<3600){
 t+=DT;const m=d.update(DT);
 if(m.ship&&!ship)ships.push(t);ship=!!m.ship;
 if(m.act&&m.act!==act)acts.push([t,m.act]);act=m.act;
 assert(!(m.ship&&m.act),'pas de geste occasionnel pendant un passage');
 for(const who of ['hero','aurek']){
  const p=m[who];for(const k of ['yaw','pitch','roll','breath','lean','sway','shrug','wind','prop','point','legs'])assert(Number.isFinite(p[k]),who+' '+k);
  // Lent et sans saut
  if(before){assert(Math.abs(p.yaw-before[who].yaw)<.065,who+' tourne trop vite : '+Math.abs(p.yaw-before[who].yaw));for(const k of ['pitch','lean','prop','point','breath'])assert(Math.abs(p[k]-before[who][k])<.05,who+' : saut de '+k)}
  for(const k of ['prop','point','legs'])if(Math.abs(p[k])>.5)seen[who+' '+k]=true
 }
 before=JSON.parse(JSON.stringify(m))
}
assert(ships[0]>=9&&ships[0]<=40,'premier vaisseau assez tôt');
const gaps=ships.slice(1).map((v,i)=>v-ships[i]);assert(gaps.length>35);
assert(gaps.every(g=>g>=EVERY[0]-.1&&g<=EVERY[1]+.1),'entre 45 et 90 secondes');assert(new Set(gaps.map(Math.round)).size>12,'intervalles variés');
assert(new Set(acts.map(a=>a[1])).size===Object.keys(ACTS).length,'tous les gestes apparaissent');assert(acts.every((a,i)=>!i||a[1]!==acts[i-1][1]),'jamais deux fois de suite le même');
assert.deepEqual(Object.keys(seen).sort(),['aurek legs','aurek point','hero prop'],'chacun garde ses gestes');
// Passage d'un vaisseau : ordre des regards
for(const right of [true,false]){
 const s=createDirector(()=>right?.3:.9);for(let i=0;i<60;i++)s.update(DT);s.call();
 const log=[];for(let i=0;i<(SHIP+3)/DT;i++)log.push({at:i*DT,m:s.update(DT)});
 const first=(test,from=0)=>log.find(({at,m})=>at>=from&&test(m))?.at??Infinity,near=(at)=>log.find(l=>l.at>=at).m;
 const aurek=first(m=>m.aurek.pitch>.15),hero=first(m=>m.hero.pitch>.15);
 assert(aurek<hero-.6,'Aurek lève la tête le premier');assert(hero<5);
 const way=right?1:-1;assert(way*(near(11).aurek.yaw-near(4.5).aurek.yaw)>.4&&way*(near(11.5).hero.yaw-near(4.5).hero.yaw)>.4,'ils suivent la trajectoire');
 const turned=first(m=>m.aurek.yaw<-.95,CUES.glance[0]),back=first(m=>m.hero.yaw>.95,CUES.glance[0]);
 assert(turned<back&&back<CUES.end,'Aurek se tourne, puis le héros lui répond');
 const end=near(SHIP+2.5);assert(Math.abs(end.aurek.yaw)<.4&&Math.abs(end.hero.yaw)<.4&&end.ship===null,'retour à l’horizon')
}
// Respirations désynchronisées
{const s=createDirector(random);let same=0,n=0;for(let i=0;i<1800;i++){const m=s.update(DT);n++;if(Math.sign(m.hero.breath)===Math.sign(m.aurek.breath))same++}assert(same/n>.3&&same/n<.7)}
console.log('OK menu principal : vaisseaux, ordre des regards, gestes variés, lents et sans saut');
