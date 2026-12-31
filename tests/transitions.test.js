'use strict';
const assert=require('node:assert/strict');
const {plan,advance,initialHeading,roomMotion,homeStep,upstairsStep}=require('../dist/transitions.js');
const cases=[
 ['port','corridor',{x:45,y:49.3}],['port','corridor',{x:55,y:49.1}],
 ['corridor','port',{x:0,y:.80}],['corridor','residential',{x:640,y:.873}],['corridor','residential',{x:680,y:.873}],
 ['residential','corridor',{x:105,y:.83}],['residential','corridor',{x:185,y:.83}],
 ['corridor','mine',{x:615,y:.735}],['corridor','mine',{x:735,y:.735}],
 ['mine','corridor',{x:120,y:.693}],['mine','corridor',{x:168,y:.70}],
 ['residential','home',{x:665,y:.83}],['residential','home',{x:599,y:.83}],
 ['home','residential',{x:1315,y:651}],['home','upstairs',{x:1210,y:667}],['upstairs','home',{x:279,y:845}]
];
function follow(from,start,waypoints){let p={...start},steps=0;let points=waypoints.map(p=>p.slice());while(points.length){let q=advance(p,points,5,['upstairs','home'].includes(from)?1:from==='port'?10:900/850,['upstairs','home'].includes(from)?1:from==='port'?10:563);let d=Math.hypot((q.x-p.x)*(['upstairs','home'].includes(from)?1:from==='port'?10:900/850),(q.y-p.y)*(['upstairs','home'].includes(from)?1:from==='port'?10:563));assert(d<=5.001,'le déplacement ne doit pas sauter');p=q;if(++steps>400)throw Error('chemin bloqué');}return p}
for(const [from,to,start] of cases){const route=plan(from,to,start);const expected=advance({x:route.spawn[0],y:route.spawn[1]},route.enter.map(p=>p.slice()),1,['upstairs','home'].includes(to)?1:to==='port'?10:900/850,['upstairs','home'].includes(to)?1:to==='port'?10:563);assert.equal(initialHeading(route.spawn,route.enter,['upstairs','home'].includes(to)?1:to==='port'?10:900/850,['upstairs','home'].includes(to)?1:to==='port'?10:563),expected.heading,'orientation correcte avant apparition');const first=advance(start,route.exit.map(p=>p.slice()),0,1,1);assert.equal(first.x,start.x);assert.equal(first.y,start.y);follow(from,start,route.exit);const landed=follow(to,{x:route.spawn[0],y:route.spawn[1]},route.enter);assert(Number.isFinite(landed.x)&&Number.isFinite(landed.y));}
const {alleyStep,alleyScale}=require('../dist/transitions');
for(const px of [0,220,730,995,1080,1120,1216,1320,1335]){
 const p=alleyStep(px*850/1536,.8,0,-1);
 assert.equal(p.to,px>=1108&&px<=1330?'mine':null);
 assert.equal(Math.round(p.y*614),451);
 assert.equal(Math.round(alleyStep(p.x,p.y,0,1).y*614),536);
}
for(const dy of [-.005,0,.005]){
 assert.equal(alleyStep(800,.8,3,dy).to,null);
 assert.equal(alleyStep(656,.87,dy*500,.01).to,'residential');
 assert.equal(alleyStep(2,.8,-3,dy).to,'port');
}
assert.equal(Math.round(plan('mine','corridor',{x:55,y:.67}).spawn[0]*alleyScale*614/563),1216);
const up=plan('home','upstairs',{x:1210,y:667}),down=plan('upstairs','home',{x:279,y:858});
assert.deepEqual(down.exit,[up.spawn,...up.enter].reverse());
assert(up.enter[0][0]>up.spawn[0]&&up.enter[0][1]>up.spawn[1]);
assert.deepEqual([down.spawn,...down.enter.slice(0,2)],up.exit.slice().reverse());assert(down.enter[0][1]>down.spawn[1]);
assert(upstairsStep(279,846,0,-6).descend);
assert(!upstairsStep(650,783,0,-200).descend);
let feet={x:650,y:783};for(let i=0;i<100;i++)feet=upstairsStep(feet.x,feet.y,10,0);assert.equal(feet.x,1390);assert(feet.y>=739);
for(let i=0;i<140&&!feet.descend;i++)feet=upstairsStep(feet.x,feet.y,-10,0);assert(feet.descend);
assert.throws(()=>plan('mine','upstairs',{x:0,y:0}),/Passage inconnu/);
console.log('OK : continuité, entrées face/diagonale, trajets aller-retour et piliers de l’allée.');

for(const dx of [-5,0,5]){
 assert.equal(homeStep(1210,668,dx,-6).to,'upstairs');
 assert.equal(homeStep(1315,654,dx,-6).to,'residential');
 assert.equal(homeStep(1244,655,dx,-6).to,undefined);
}
let ground={x:1246,y:737};
for(let i=0;i<110;i++)ground=homeStep(ground.x,ground.y,-10,0);
assert.equal(ground.x,188);assert(ground.y>=741&&ground.y<=765);
for(let i=0;i<130;i++)ground=homeStep(ground.x,ground.y,10,0);
assert.equal(ground.x,1410);assert(ground.y>=709&&ground.y<=741);
for(const walk of [homeStep,upstairsStep]){
 for(const dx of [-1,0,1])for(const dy of [-1,0,1]){
  if(!dx&&!dy)continue;
  const {x,y,heading}=roomMotion(dx,dy,walk===homeStep?'home':'upstairs');
  if(!dy)assert(Math.abs(-y/x-(walk===homeStep?52/395:64/429))<1e-8);
  if(!dx)assert(Math.abs(x/y-(walk===homeStep?75/61:78/68))<1e-8);
  const p=walk(650,783,x/60,y/60);
  assert.equal(Math.sign(p.x-650),dx||dy);
  assert.equal(Math.sign(p.y-783),dy||-dx);
  assert(Math.abs(Math.atan2((p.x-650)*Math.sin(.34),p.y-783)-heading)<1e-10);
 }
}
for(const [x,y,to] of [[1210,737,'upstairs'],[1315,737,'residential'],[279,858,'home']]){
 const motion=roomMotion(0,-1,to==="home"?"upstairs":"home"),walk=to==='home'?upstairsStep:homeStep;
 let p={x,y};
 for(let i=0;i<60&&!p.to&&!p.descend;i++)p=walk(p.x,p.y,motion.x/60,motion.y/60);
 assert.equal(p.descend?'home':p.to,to)
}
const right=roomMotion(1,0);
for(const x of [1200,1310])assert.equal(homeStep(x,650,right.x/60,right.y/60,0).to,undefined);
const {streetStep,streetEntrance}=require('../dist/transitions.js');
for(const x of [1252,1315,1375,1409]){
 for(const dx of [-3,0,3])assert.equal(homeStep(x,730,dx,-100,-1).to,'residential');
}
assert.equal(homeStep(1390,727,4,-.48,0).to,'residential');
assert.equal(homeStep(1200,667,0,-5,-1).to,'upstairs');
for(const dx of [-3,0,3]){
 assert.equal(streetStep(153,.838,dx,-.01).to,'corridor');
 assert.equal(streetStep(622,.838,dx,-.01).to,'home');
}
for(const x of [220,320,480,570,800]){
 assert.equal(streetStep(x,.9,0,-1).y,.83);
 assert.equal(streetEntrance(x,.84),null);
 assert.equal(streetStep(x,.9,0,1).y,.97);
}
assert.deepEqual(plan('home','residential',{x:1400,y:714}).spawn,plan('residential','home',{x:622,y:.83}).exit.at(-1));
for(const y of [.83,.9,.97]){
 const left=streetStep(300,y,-1000,0),right=streetStep(300,y,1000,0);
 const px=p=>1536*(.05+p.x*.9/850);
 assert(px(left)>=(y===.83?238:y===.9?210:185));
 assert(px(right)<=(y===.83?1210:y===.9?1160:1150));
}
for(const [target,center] of [['home',1088],['corridor',309]]){
 const [x]=plan(target,'residential',{x:1300,y:690}).spawn;
 assert(Math.abs(1536*(.05+x*.9/850)-center)<3);
}

const {actorScale}=require('../dist/transitions');
const alleyActorScale=y=>actorScale('corridor',0,y);
for(const [zone,x,far,normal,front] of [
 ['port',39,49,78,91],['mine',142,588/919,.77,745/919],['residential',622,.548,.898,.97],
 ['corridor',670,390/614,.8,.87],['home',650,720,790,860],['upstairs',650,750,783,840]
]){
 const sizes=[far,normal,front].map(y=>actorScale(zone,x,y));
 assert(sizes[0]<sizes[1]&&sizes[1]<sizes[2]&&sizes[0]>=sizes[2]*.84);
}
for(const [zone,slope] of [['home',52/395],['upstairs',64/429]]){
 assert.equal(actorScale(zone,650,783),actorScale(zone,750,783-100*slope));
}
for(const px of [1093,1280,1410])assert.equal(alleyStep(px*850/1536,.87,0,.01).to,null);
for(let y=451;y>390;y--)assert(alleyActorScale(y/614)>alleyActorScale((y-1)/614));
assert.equal(alleyActorScale(.8),3.2);
assert.equal(alleyActorScale(plan('mine','corridor',{x:55,y:.67}).spawn[1]),3.2*.86);
assert.deepEqual(plan('residential','corridor',{x:54,y:.84}).spawn,plan('corridor','residential',{x:656,y:.87}).exit.at(-1));
assert(alleyActorScale(451/614)<3.2*.94);
assert.equal(alleyActorScale(.87),3.2*1.02);
