'use strict';
const assert=require('node:assert/strict');
const Rig=require('../dist/combat/rig.js'),{upper:UPPER,fore:FORE,thigh:THIGH,shin:SHIN}=Rig.BODIES.human;
const S={...Rig,...require('../dist/combat/staff.js'),UPPER,FORE,THIGH,SHIN,STAFF:Rig.WEAPONS.staff};
const len=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),near=(a,b,text,eps=1e-6)=>assert(Math.abs(a-b)<eps,text+' : '+a+' / '+b);
const at=(s,d)=>s.main.map((v,i)=>v+s.dir[i]*d);
// Écart minimal entre le bâton, le buste et la tête.
function clearance(s){
 let body=99,head=99;
 for(let i=0;i<=50;i++){
  const p=at(s,S.STAFF.rear+(S.STAFF.front-S.STAFF.rear)*i/50);
  for(let y=11;y<=22;y++)for(let a=0;a<20;a++){const w=Math.sqrt(Math.max(0,1-((y-16.3)/6.5)**2));body=Math.min(body,len(p,s.torso([5.2*w*Math.cos(a*Math.PI/10),y,3.9*w*Math.sin(a*Math.PI/10)])))}
  head=Math.min(head,len(p,s.head([0,27.5,-.3]))-5.6)
 }
 return Math.min(body,head)-S.STAFF.radius
}
function checkPose(s,name){
 for(const k of ['L','R']){
  near(len(s.shoulders[k],s.elbows[k]),S.UPPER,name+' : bras');near(len(s.elbows[k],s.hands[k]),S.FORE,name+' : avant-bras');
  near(len(s.hips[k],s.knees[k]),S.THIGH,name+' : cuisse',.01);near(len(s.knees[k],s.ankles[k]),S.SHIN,name+' : tibia',.01);
  const {at:d,side}=s.grips[k];near(len(s.hands[k],at(s,d)),.45,name+' : main sur le bâton');
  near(s.hands[k].reduce((sum,v,i)=>sum+(v-at(s,d)[i])*s.normal[i],0),side*.45,name+' : une paume dessus, l’autre dessous')
 }
 assert(clearance(s)>0,name+' : le bâton traverse le corps')
}
// Garde
for(const mirror of [false,true]){
 const g=S.solve({mirror});checkPose(g,'garde');
 assert(len(g.hands.L,g.hands.R)>8&&len(g.hands.L,g.hands.R)<10.5,'mains à une largeur d’épaules');
 assert(g.tip[1]>24&&g.tip[1]<29,'bout avant au visage');assert(g.butt[1]>8&&g.butt[1]<12.5,'bout arrière à la hanche');
 assert(Math.abs(g.feet.L.z-g.feet.R.z)>6,'un pied devant l’autre');
 for(const k of ['L','R']){const reach=len(g.hips[k],g.ankles[k])/(S.THIGH+S.SHIN);assert(reach>.96&&reach<.995,'jambes tendues, genoux souples : '+reach)}
}
// Durées demandées
near(S.TIME.wound-S.TIME.arrive,.25,'préparation');near(S.TIME.impact-S.TIME.wound,.12,'frappe');near(S.TIME.end-S.TIME.impact,.2,'fin du geste');
assert(S.TIME.home-S.TIME.back>S.TIME.arrive-S.TIME.go,'retour plus lent que l’aller');
// Attaques, des deux côtés, de près, de loin et en diagonale
const size=2.5;
for(const action of ['staff_strike','staff_heavy'])for(const [dx,dy] of [[230,30],[230,-90],[-230,40],[60,20],[70,110],[-50,-120],[320,0]])for(const mirror of [false,true]){
 const from={x:200,y:300,sign:1},to={x:200+dx,y:300+dy},rest=Math.atan2(dx,dy/.3),name=[action,dx,dy,mirror].join(' ');
 const path=S.plan({action,from,to,size,rest,mirror});let before=null;
 for(let i=0;i<=440;i++){
  const t=i/200,f=S.frame(path,t),s=S.solve(f.pose),feet={};
  if(i%4===0)checkPose(s,name+' à '+t+' s');
  for(const k of ['L','R']){
   const foot=s.feet[k],q=S.screen([foot.x,foot.y,foot.z],f.angle);feet[k]=[f.x/size+q[0],f.y/size+q[1],foot.planted];
   assert(len(s.hips[k],s.ankles[k])<S.THIGH+S.SHIN,name+' : jambe trop tendue à '+t)
  }
  const joints=[...Object.values(s.hands),s.tip,s.head([0,27,0])].map(p=>S.screen(p,f.angle)).map(([x,y])=>[f.x/size+x,f.y/size+y]);
  if(before){
   for(const k of ['L','R'])if(before.feet[k][2]&&feet[k][2])assert(Math.hypot(feet[k][0]-before.feet[k][0],feet[k][1]-before.feet[k][1])<1e-6,name+' : pied qui glisse à '+t);
   joints.forEach((p,j)=>assert(Math.hypot(p[0]-before.joints[j][0],p[1]-before.joints[j][1])<5,name+' : saut à '+t))
  }
  // Jambe d'appui jamais accroupie, et bassin sans à-coup hors du saut
  const low=(s.hips.L[1]+s.hips.R[1])/2;
  for(const k of ['L','R'])if(s.feet[k].planted)assert(len(s.hips[k],s.ankles[k])>(S.THIGH+S.SHIN)*.76,name+' : genou trop plié à '+t);
  if(before&&action==='staff_strike')assert(Math.abs(low-before.low)<.16,name+' : bassin qui saute à '+t);
  before={feet,joints,low}
 }
 // À l'impact, le bout du bâton est sur le buste de la cible
 const f=S.frame(path,S.TIME.impact),tip=S.screen(S.solve(f.pose).tip,f.angle);
 assert(Math.abs(f.x+tip[0]*size-to.x)<4*size,name+' : touche la cible');assert(Math.abs(f.y+tip[1]*size-(to.y-18*size))<5*size,name+' : hauteur du buste '+(tip[1]));
 // Retour exact à la place et à la garde de départ
 const end=S.frame(path,S.TIME.total),guard=S.solve({mirror}),last=S.solve(end.pose);
 near(end.x,from.x,name+' : retour x',1e-3);near(end.y,from.y,name+' : retour y',1e-3);assert(len(last.tip,guard.tip)<.01&&len(last.ankles.L,guard.ankles.L)<.01,name+' : garde finale')
}
const t=S.times();assert.equal(Math.round(t.impacts[0]*t.duration),990);
console.log('OK bâton : os de longueur fixe, mains, corps non traversé, appuis, impact, durées et retour');
