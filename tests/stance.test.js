'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const Rig=require('../dist/combat/rig.js'),Motion=require('../dist/combat/motion.js'),{loadCombat}=require('./helpers');
const len=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),near=(a,b,eps,text)=>assert(Math.abs(a-b)<eps,text+' : '+a+' / '+b);
const KINDS=[['human','gun'],['droid','carbine'],['human','staff']];
const joints=s=>[...['shoulders','elbows','hands','knees','ankles'].flatMap(k=>[s[k].L,s[k].R]),s.tip,s.head([0,27,0])];
function clearance(s){
 // Écart entre l'arme et la tête.
 const c=s.head([0,27.5,-.3]),W=Rig.WEAPONS[s.weapon];let min=99;
 for(let i=0;i<=30;i++)min=Math.min(min,len(s.main.map((v,k)=>v+s.dir[k]*(W.rear+(W.front-W.rear)*i/30)),c));
 return min-5.4
}
function check(s,body,name,{free=false,dead=false}={}){
 const B=Rig.BODIES[body];
 for(const k of ['L','R']){
  near(len(s.shoulders[k],s.elbows[k]),B.upper,.01,name+' bras');near(len(s.elbows[k],s.hands[k]),B.fore,.01,name+' avant-bras');
  near(len(s.hips[k],s.knees[k]),B.thigh,.01,name+' cuisse');near(len(s.knees[k],s.ankles[k]),B.shin,.01,name+' tibia');
  if(!dead&&(!free||k==='R'))near(len(s.hands[k],s.main.map((v,i)=>v+s.dir[i]*s.grips[k].at)),Math.abs(Rig.WEAPONS[s.weapon].grips[k].off),.01,name+' main sur l’arme')
 }
 if(!dead)assert(clearance(s)>-.05,name+' : arme dans la tête '+clearance(s))
}
const ALL={hips:1,chest:1,arms:1,look:1};
for(const [body,weapon] of KINDS){
 const pose=o=>Motion.pose({body,weapon,...o}),solve=o=>Rig.solve(pose(o)),feet=JSON.stringify(Rig.standing(body)),name=body+' '+weapon;
 // Pieds immobiles : attente, visée, recul, abri, geste de la main libre
 for(const o of [{idle:Motion.idleAt(1,.3,body)},{raise:ALL,elevation:.4},{raise:ALL,kick:1,climb:.12},{duck:1},{free:Motion.throwAt(.3)},{hit:{lean:.4,back:0,lift:0}}]){
  assert.equal(JSON.stringify(pose(o).feet),feet,name+' : pieds fixes');check(solve(o),body,name,{free:!!o.free})
 }
 // Jambes tendues en garde, en visée et pendant le recul ; pliées seulement à couvert
 {const reach=(o,k)=>{const s=solve(o);return len(s.hips[k],s.ankles[k])/(Rig.BODIES[body].thigh+Rig.BODIES[body].shin)};
  for(const k of ['L','R']){for(const o of [{},{idle:Motion.idleAt(1,.3,body)},{raise:ALL},{raise:ALL,kick:1}])assert(reach(o,k)>.94,name+' : genou plié '+k+' '+reach(o,k).toFixed(2));if(weapon!=='staff')assert(reach({duck:1},k)<.85,name+' : accroupi à couvert')}}
 // Chaque geste, toutes les 5 ms : pas de saut, os intacts
 const total=2.65,fire=[1.14,1.35,1.56],sequences={
  attente:t=>({idle:Motion.idleAt(t*2,.1,body)}),
  rafale:t=>({raise:Motion.raiseAt(t,.05,1.86,body),elevation:-.3,kick:Math.max(...fire.map(f=>Motion.kickAt(t-f,body)))}),
  touché:t=>({hit:Motion.hitAt(t-.5,body)}),
  abri:t=>({duck:Rig.smooth(t/.5)}),
  grenade:t=>({free:Motion.throwAt(t)}),soin:t=>({free:Motion.offerAt(t,false)})
 };
 for(const [label,at] of Object.entries(sequences)){
  let before=null,first=null,last;
  for(let t=0;t<=total;t+=.005){
   last=solve(at(t));const now=joints(last);first??=now;
   if(Math.round(t*200)%4===0)check(last,body,name+' '+label+' '+t.toFixed(2),{free:true});
   if(before)now.forEach((p,i)=>assert(len(p,before[i])<1.6,name+' '+label+' : saut de '+len(p,before[i]).toFixed(2)+' à '+t.toFixed(3)+' ('+i+')'));
   before=now
  }
  if(!['abri','attente'].includes(label))joints(last).forEach((p,i)=>assert(len(p,first[i])<.01,name+' '+label+' : retour en garde'));
 }
 // Touché : buste en arrière et un seul pied qui recule
 const hit=pose({hit:Motion.hitAt(.2,body)}),rest=pose({});
 assert(hit.lean<rest.lean-.2&&hit.feet.R.z<rest.feet.R.z-2&&hit.feet.L.z===rest.feet.L.z,name+' : un pas de recul');
 // Abri : plus bas, arme près du corps
 if(weapon!=='staff'){const s=solve({duck:1}),g=solve({});assert(s.head([0,27,0])[1]<g.head([0,27,0])[1]-4,name+' : baissé');assert(s.tip[2]<g.tip[2],name+' : arme ramenée')}
}
// Mort : le style dépend du coup, et le corps finit au sol, sans saut, arme lâchée
assert.deepEqual([['human',false],['human',true],['droid',false],['droid',true]].map(a=>Motion.deathStyle(...a)),['knees','thrown','topple','blast']);
for(const [body,weapon] of KINDS)for(const critical of body==='droid'?[false]:[false,true])for(const variant of [0,1]){
 const style=Motion.deathStyle(body,critical),name=[body,weapon,style,variant].join(' '),at=t=>Rig.solve(Motion.pose({body,weapon,death:{style,variant,t,distance:11}}));
 let before=null;const guard=Rig.solve(Motion.pose({body,weapon}));
 assert(joints(at(0)).every((p,i)=>len(p,joints(guard)[i])<.01),name+' : part de la garde');
 for(let t=0;t<=2.2;t+=.005){
  const s=at(t),now=joints(s);check(s,body,name+' '+t.toFixed(2),{dead:true});
  if(before)now.forEach((p,i)=>assert(len(p,before[i])<3.2,name+' : saut de '+len(p,before[i]).toFixed(2)+' à '+t.toFixed(3)+' ('+i+')'));before=now
 }
 const end=at(2.2),[,head,z]=end.head([0,27,0]);assert(head<8&&Math.max(end.shoulders.L[1],end.shoulders.R[1])<10.5,name+' : corps au sol');
 assert.equal(Math.sign(z),style==='thrown'||(style==='topple'&&!variant)?-1:1,name+' : sens de la chute');
 assert(end.main[1]<2&&Math.abs(end.dir[1])<.05,name+' : arme à plat au sol');
 assert.deepEqual(joints(at(9)).map(p=>p.map(v=>v.toFixed(3))),joints(end).map(p=>p.map(v=>v.toFixed(3))),name+' : reste au sol');
 if(style==='knees'){
  const s=at(.9);assert(Math.max(s.knees.L[1],s.knees.R[1])<4,name+' : à genoux');assert(s.main[1]<2,name+' : arme déjà lâchée');
  assert(len(s.hands.L,s.torso([-.4,16.6,4.9],1))<.3,name+' : main sur la plaie')
 }
 if(style==='thrown')assert(Motion.slideAt(.8,11)===11&&Math.min(at(.27).ankles.L[1],at(.27).ankles.R[1])>4,name+' : projeté en l’air')
}
// Explosion : beaucoup de petites pièces, dispersées, toutes au sol à la fin
{const start=Motion.debrisAt(0),end=Motion.debrisAt(1.6),wide=end.map(p=>p.at[0]);assert(end.length>45&&end.filter(p=>p.kind==='bit').length>=40);
 assert(end.every(p=>p.at[1]<2.7)&&Math.max(...wide)-Math.min(...wide)>30);assert(start.every(p=>p.at[1]>1));
 for(let t=.01;t<1.6;t+=.01){const a=Motion.debrisAt(t-.01),b=Motion.debrisAt(t);b.forEach((p,i)=>assert(len(p.at,a[i].at)<1.3,'pièce '+i+' à '+t.toFixed(2)))}}
// Canon vers la cible, à l'écran, des deux côtés
for(const [dx,dy] of [[200,0],[200,-70],[200,60],[-200,40],[-150,-60]])for(const mirror of [false,true]){
 const angle=Math.atan2(dx,dy*.9),s=Rig.solve(Motion.pose({weapon:'gun',mirror,raise:ALL,elevation:Motion.elevation(angle,dx,dy)})),a=Rig.screen(s.butt,angle),b=Rig.screen(s.tip,angle);
 near(Math.atan2(b[1]-a[1],b[0]-a[0]),Math.atan2(dy,dx),.02,'canon '+dx+' '+dy)
}
// Le droïde avance par à-coups : des arrêts nets au milieu du geste, que l'humain n'a pas
const pauses=body=>{let n=0;for(let t=.06;t<.42;t+=.005)if(Math.abs(Motion.raiseAt(t+.005,0,9,body).arms-Motion.raiseAt(t,0,9,body).arms)<1e-9&&Motion.raiseAt(t,0,9,body).arms>.1&&Motion.raiseAt(t,0,9,body).arms<.9)n++;return n};
assert(pauses('droid')>4);assert.equal(pauses('human'),0);
// Recul bref puis retour plus lent
assert(Motion.kickAt(.035)>.99&&Motion.kickAt(.1)>.3&&Motion.kickAt(.3)===0);
// Le corps pivote : un seul pied à la fois, puis les deux dans l'axe
{const memory={};let both=0;for(let t=0;t<1.5;t+=1/60){const s=Motion.stepFeet(memory,1+Math.min(1,t*2),t);if(s.L.lift>0&&s.R.lift>0)both++;if(t>1.2)assert(Math.abs(s.L.turn)<.03&&Math.abs(s.R.turn)<.03)}assert.equal(both,0)}
// Attente décalée d'un personnage à l'autre
assert(Math.abs(Motion.idleAt(1,0).breath-Motion.idleAt(1,.37).breath)>.05);
// Dessin : chaque modèle se dessine sur son squelette
const context={document:{createElement(){const canvas={getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:im=>canvas.pixels=im.data})};return canvas}}};
vm.createContext(context);vm.runInContext(fs.readFileSync('dist/actors.js','utf8'),context);
context.document.querySelector=()=>null;context.window={addEventListener(){}};
context.CombatProgression=require('../dist/progression');context.CharacterAttributes=require('../dist/attributes');context.TeamManagement=require('../dist/team-management');
loadCombat(context);
for(const [id,body,weapon] of [[0,'human','gun'],[7,'human','gun'],[1,'human','gun'],[4,'human','gun'],[8,'human','staff'],[6,'droid','carbine']])for(const [k,o] of Object.entries({garde:{},vise:{raise:ALL},mort:{death:{style:body==='droid'?'topple':'knees',variant:0,t:2}}})){
 const rig=Rig.solve(Motion.pose({body,weapon,...o})),m=context.actor3d(id,1.2,0,true,{rig,key:id+k}),drawn=m.pixels.reduce((n,v,i)=>n+(i%4===3&&v>0),0);
 assert(drawn>900,id+' '+k+' : '+drawn);assert(m.muzzle.every(Number.isFinite));near(m.muzzle[0],Rig.screen(rig.tip,1.2)[0],.3,'bouche du canon')
}
for(const [w,h] of [[390,490],[620,650],[320,340]])for(const team of [false,true])for(const sign of [-1,1]){
 const size=Math.min(w/(team?163:134),h/(team?195:142)),owner={x:w*(sign>0?.213:.787),y:.752*h,size},enemy={x:w-owner.x,y:(team?.49:.70)*h},d=context.coverPoint(owner,enemy);
 assert(d.x*sign>21*size&&d.x*sign<Math.abs(enemy.x-owner.x)/2);assert(Math.abs(d.x*(enemy.y-owner.y)-d.y*(enemy.x-owner.x))<1e-6)
}
{const rig=Rig.solve(Motion.pose({body:'droid',weapon:'carbine'})),m=context.actor3d(6,1,0,true,{rig,debris:Motion.debrisAt(.5),key:'debris'});assert(m.pixels.some(v=>v>0))}
console.log('OK postures : os et prises, pieds fixes, aucun saut, visée, recul, touché, abri, morts, droïde saccadé et barricade');
