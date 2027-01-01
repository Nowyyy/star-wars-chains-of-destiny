/* Squelette commun des combattants : calcul pur, en unités du modèle (x à gauche du personnage, y haut, z devant). */
(function(root){
 'use strict';
 const PITCH=.15;
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
 const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
 const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),sub=(a,b)=>add(a,b,-1),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
 const turn=([x,y,z],a)=>{const c=Math.cos(a),s=Math.sin(a);return [x*c+z*s,y,z*c-x*s]};
 const turnTo=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
 const blend=(a,b,t)=>Array.isArray(a)?a.map((v,i)=>mix(v,b[i],t)):mix(a,b,t);
 const BODIES={
  human:{upper:5.3,fore:5.3,thigh:5,shin:5,ankle:1.9,hip:[2.4,10.4,0],shoulder:[5.1,18.9,0],waist:11,twist:8,neck:22,
   stance:{L:{x:2.7,z:4.4,yaw:.05},R:{x:-3.1,z:-3.7,yaw:-.85}}},
  // Hors combat : jambes presque tendues au repos.
  walker:{upper:4.7,fore:4.7,thigh:4.43,shin:4.43,ankle:1.9,reach:.997,hip:[2.3,10.4,0],shoulder:[5.1,18.9,0],waist:11,twist:8,neck:22,
   stance:{L:{x:2.35,z:.9,yaw:.14},R:{x:-2.35,z:-.5,yaw:-.16}}},
  droid:{upper:6.2,fore:6.4,thigh:5.9,shin:5.9,ankle:1.7,hip:[2.65,12,0],shoulder:[4.2,20.6,1],waist:12,twist:6,neck:23,
   stance:{L:{x:2.8,z:3.1,yaw:.05},R:{x:-2.9,z:-2.8,yaw:-.4}}}
 };
 // Prises : position le long de l'arme depuis la main principale (droite), et écart sous ou sur l'arme.
 const WEAPONS={
  staff:{rear:-3.8,front:21.2,radius:.62,ref:[-.5,.6,-.6],grips:{R:{at:0,off:.45},L:{at:8.8,off:-.45}}},
  gun:{rear:-2.7,front:12.2,radius:1.2,ref:[0,.8,-.6],grips:{R:{at:0,off:-1.6},L:{at:5.6,off:-1.3}}},
  carbine:{rear:-3.8,front:11.3,radius:1,ref:[0,.8,-.6],grips:{R:{at:0,off:-1.1},L:{at:4.8,off:-.9}}}
 };
 // Articulation à deux os de longueur fixe, pliée du côté de « pole ».
 function joint(a,b,l1,l2,pole){
  const gap=sub(b,a),d=Math.min(Math.hypot(...gap),(l1+l2)*.9999),dir=norm(gap);
  const along=(l1*l1-l2*l2+d*d)/(2*d),high=Math.sqrt(Math.max(0,l1*l1-along*along));
  return add(add(a,dir,along),norm(add(pole,dir,-dot(pole,dir))),high)
 }
 const standing=(body='human')=>Object.fromEntries(Object.entries(BODIES[body].stance).map(([k,f])=>[k,{x:f.x,y:0,z:f.z,yaw:f.yaw,pitch:0}]));
 // Hauteur du bassin qui tend les jambes : la plus éloignée du corps est presque droite, genou à peine souple.
 function tall(p){
  const B=BODIES[p.body||'human'],feet=p.feet||standing(p.body),leg=(B.thigh+B.shin)*.98;
  return Math.min(...[['L',1],['R',-1]].map(([k,side])=>{
   const f=feet[k],[hx,,hz]=turn([side*B.hip[0],0,0],p.hipYaw),[ax,,az]=turn([0,0,-.5],f.yaw),x=f.x+ax-hx-p.hip[0],z=f.z+az-hz-p.hip[2];
   return f.y+B.ankle+Math.sqrt(Math.max(.4*leg*leg,leg*leg-x*x-z*z))-B.hip[1]
  }))
 }
 // Un pied trop loin se décolle, talon levé : il ne tire jamais le corps vers le bas.
 function peel(p,feet){
  const B=BODIES[p.body||'human'],leg=(B.thigh+B.shin)*.985;
  for(const [k,side] of [['L',1],['R',-1]]){
   const f=feet[k],[hx,,hz]=turn([side*B.hip[0],0,0],p.hipYaw),[ax,,az]=turn([0,0,-.5],f.yaw),x=f.x+ax-hx-p.hip[0],z=f.z+az-hz-p.hip[2],up=B.hip[1]+p.hip[1]-B.ankle-Math.sqrt(Math.max(0,leg*leg-x*x-z*z))-f.y;
   if(up>.01){f.y+=up;f.pitch=(f.pitch||0)-Math.sign(z)*Math.min(.6,up*.35);f.planted=false}
  }
 }
 // Os, mains et arme pour une pose donnée. « mirror » : gaucher, pour garder le buste visible vers la gauche.
 function solve(pose){const rig=build(pose);return pose.mirror?reflect(rig):rig}
 const flip=([x,y,z])=>[-x,y,z];
 function reflect(rig){
  const out={...rig,torso:p=>flip(rig.torso(flip(p))),head:p=>flip(rig.head(flip(p))),grips:{L:rig.grips.R,R:rig.grips.L},loose:{L:rig.loose.R,R:rig.loose.L}};
  for(const k of ['shoulders','elbows','hands','hips','knees','ankles'])out[k]={L:flip(rig[k].R),R:flip(rig[k].L)};
  for(const k of ['dir','normal','main','tip','butt'])out[k]=flip(rig[k]);
  out.side=cross(out.normal,out.dir);
  out.feet=Object.fromEntries([['L','R'],['R','L']].map(([to,from])=>{const f=rig.feet[from];return [to,{...f,x:-f.x,yaw:-f.yaw}]}));
  return out
 }
 function build(p){
  const B=BODIES[p.body||'human'],W=WEAPONS[p.weapon||'staff'],feet=p.feet||standing(p.body),breath=p.breath||0,loose={L:p.loose?.L?.w||0,R:p.loose?.R?.w||0};
  let hip=[...p.hip];
  function torso([x,y,z],k=smooth((y-B.waist)/B.twist)){
   const [X,,Z]=turn([x,0,z],mix(p.hipYaw,p.chestYaw,k)),f=p.lean*k,Y=y-B.waist;
   return [X+hip[0],B.waist+Y*Math.cos(f)-Z*Math.sin(f)+hip[1]+breath*k,Z*Math.cos(f)+Y*Math.sin(f)+hip[2]]
  }
  // Un appui éloigné fait descendre et suivre le bassin : la jambe garde sa longueur.
  const ankleOf=f=>add([f.x,f.y+B.ankle,f.z],turn([0,0,-.5],f.yaw)),leg=(B.thigh+B.shin)*(B.reach||.99),hipOf=side=>torso([side*B.hip[0],B.hip[1],0],0);
  for(let i=0;i<16;i++)for(const [k,side] of [['R',-1],['L',1]]){
   const gap=sub(ankleOf(feet[k]),hipOf(side)),d=Math.hypot(...gap);if(d>leg)hip=add(hip,gap,(1-leg/d)*.7)
  }
  const axis=v=>sub(torso([v[0],B.waist+v[1],v[2]],1),torso([0,B.waist,0],1));
  const neck=torso([0,B.neck,0]);
  function head([x,y,z]){
   const Y=y-B.neck,c=Math.cos(p.nod),s=Math.sin(p.nod);
   const [X,H,Z]=turn([x,Y*c-z*s,z*c+Y*s],p.headYaw),C=Math.cos(p.headLean||0),S=Math.sin(p.headLean||0);
   return add(neck,[X,H*C-Z*S,Z*C+H*S])
  }
  const [sx,sy,sz]=B.shoulder,shoulders={R:torso([-sx,sy,sz],1),L:torso([sx,sy,sz],1)};
  // L'arme suit le buste ; « aim » la pointe dans une direction fixe.
  let dir=norm(axis(norm(p.dir))),main=torso(p.main,1);const ref=axis(W.ref);
  if(p.aim?.w)dir=norm(blend(dir,norm(p.aim.dir),p.aim.w));
  if(p.recoil)main=add(main,dir,-p.recoil);
  const normal=norm(add(ref,dir,-dot(ref,dir))),{grips}=W,arm=(B.upper+B.fore)*(B.reach||.985);
  const grip=k=>add(add(main,dir,grips[k].at),normal,grips[k].off);
  // Les deux mains restent à portée : c'est l'arme entière qui se rapproche, jamais une main qui glisse.
  for(let i=0;i<14;i++)for(const k of ['R','L']){
   const gap=sub(shoulders[k],grip(k)),d=Math.hypot(...gap),far=(d-arm)*(1-loose[k]);if(far>0)main=add(main,gap,far/d)
  }
  const hands={R:grip('R'),L:grip('L')},elbows={},hips={},knees={},ankles={};
  // Main libre : elle quitte l'arme pour un point du sol ou du buste (« body »), sans dépasser sa portée.
  for(const k of ['L','R'])if(loose[k]){
   const {point,body,settle=1}=p.loose[k],goal=body?blend(torso(body,1),point||[0,0,0],point?settle:0):point,to=blend(hands[k],goal,loose[k]);
   if(body)to[1]=Math.max(1.1,to[1]);
   const gap=sub(to,shoulders[k]),d=Math.hypot(...gap);hands[k]=d>arm?add(shoulders[k],gap,arm/d):to
  }
  for(const [k,side] of [['R',-1],['L',1]]){
   elbows[k]=joint(shoulders[k],hands[k],B.upper,B.fore,axis(blend([side*.75,-1,-.25],p.elbow?[side*p.elbow[0],p.elbow[1],p.elbow[2]]:[side,-.35,-.7],loose[k])));
   const f=feet[k];hips[k]=hipOf(side);ankles[k]=ankleOf(f);
   knees[k]=joint(hips[k],ankles[k],B.thigh,B.shin,turn([side*.12,p.kneeY??.15,1],mix(0,f.yaw,.6)))
  }
  // Arme lâchée : elle suit sa propre trajectoire.
  let up=normal;
  if(p.toss?.w){main=blend(main,p.toss.main,p.toss.w);dir=norm(blend(dir,norm(p.toss.dir),p.toss.w));const r=blend(ref,[0,1,.01],p.toss.w);up=norm(add(r,dir,-dot(r,dir)))}
  return {weapon:p.weapon||'staff',grips:{R:{at:grips.R.at,side:Math.sign(grips.R.off)},L:{at:grips.L.at,side:Math.sign(grips.L.off)}},loose,torso,head,shoulders,elbows,hands,hips,knees,ankles,feet,
   dir,normal:up,side:cross(up,dir),main,tip:add(main,dir,W.front),butt:add(main,dir,W.rear)}
 }
 // Écran, en unités du modèle : x vers la droite, y vers le bas.
 function screen([x,y,z],angle,pitch=PITCH){
  const d=z*Math.cos(angle)-x*Math.sin(angle);
  return [x*Math.cos(angle)+z*Math.sin(angle),d*Math.sin(pitch)-y*Math.cos(pitch)]
 }
 root.Rig={PITCH,BODIES,WEAPONS,standing,solve,tall,peel,screen,clamp,mix,smooth,blend,turn,turnTo};if(typeof module!=='undefined')module.exports=root.Rig;
})(typeof globalThis!=='undefined'?globalThis:this);
