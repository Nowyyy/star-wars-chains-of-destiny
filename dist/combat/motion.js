/* Attente, visée, recul, coup reçu, abri et chute de tous les combattants. Calcul pur, sur le squelette de rig.js. Temps en secondes. */
(function(root){
 'use strict';
 const Rig=root.Rig||require('./rig.js'),Staff=root.Staff||require('./staff.js');
 const {clamp,smooth,blend,turn}=Rig,bell=u=>Math.sin(Math.PI*clamp(u));
 const GUARDS={
  staff:Staff.GUARD,
  gun:{hip:[0,-1.2,0],hipYaw:-.4,chestYaw:-.74,lean:.07,headYaw:-.08,nod:.03,main:[-3.1,16.2,4.5],dir:[.66,-.32,.67]},
  carbine:{hip:[0,-.9,0],hipYaw:-.3,chestYaw:-.6,lean:.03,headYaw:-.04,nod:0,main:[-2.6,16.6,4.6],dir:[.56,-.24,.79]}
 };
 const AIMS={
  gun:{hip:[0,-1.6,.5],hipYaw:-.55,chestYaw:-.88,lean:.1,headYaw:-.1,nod:.09,main:[-2.9,19.3,4.5],dir:[.77,0,.64]},
  carbine:{hip:[0,-1,.2],hipYaw:-.4,chestYaw:-.72,lean:.05,headYaw:-.03,nod:.02,main:[-2.5,19.6,4.8],dir:[.66,0,.75]}
 };
 const COVER={hip:[0,-5.4,-.5],hipYaw:-.5,chestYaw:-.66,lean:.42,headYaw:-.05,nod:-.22,main:[-2.4,14.4,4.8],dir:[.2,.93,.3]};
 const KNEES={hip:[0,-5.6,1],lean:.2,nod:.3};
 const DOWN={
  human:{hip:[0,-7,-1],hipYaw:-.2,chestYaw:-.22,lean:-1.47,headYaw:.15,nod:-.06},
  droid:{hip:[0,-8.6,-1],hipYaw:-.1,chestYaw:-.1,lean:-1.5,headYaw:.05,nod:-.05}
 };
 const LYING={L:{x:3.3,y:0,z:6.6,yaw:.35,pitch:-.5},R:{x:-3.6,y:0,z:5,yaw:-.5,pitch:-.35}};
 // Mouvement du droïde : trois élans séparés par des arrêts nets, sans saut.
 const stiff=u=>{u=clamp(u)*3;const n=Math.floor(u);return (n+smooth((u-n)*1.9))/3};
 const ease=body=>body==='droid'?stiff:smooth;
 // ---- Courbes dans le temps
 const REACTION=.62,FALL=.72;
 function hitAt(t,body='human'){
  if(t<=0||t>=REACTION)return {lean:0,back:0,lift:0};
  const e=ease(body);
  return {lean:(1-(1-clamp(t/.08))**2)*(1-e((t-.15)/.45)),back:e((t-.03)/.14)-e((t-.38)/.22),lift:bell((t-.03)/.14)+bell((t-.38)/.22)}
 }
 const flinchAt=t=>t<=0||t>=.2?0:.4*clamp(t/.04)*(1-smooth((t-.04)/.16));
 // Les genoux cèdent, puis le corps bascule, rebondit à peine et reste au sol.
 function fallAt(t){return {knees:smooth(t/.28),tip:clamp((t-.17)/.39)**2-.035*bell((t-.56)/.16)}}
 // Recul : bref à l'aller, plus lent au retour.
 function kickAt(t,body='human'){
  if(t<0)return 0;const back=body==='droid'?.13:.24;
  return t<.035?t/.035:(1-clamp((t-.035)/back))**2
 }
 // Mise en joue : hanches, buste, puis bras ; retour plus lent, dans l'ordre inverse.
 function raiseAt(t,start,end,body='human'){
  const e=ease(body),up=(at,len)=>e((t-start-at)/len),down=(at,len)=>1-e((t-end-at)/len);
  return {hips:up(0,.3)*down(.12,.5),chest:up(.05,.34)*down(.06,.5),arms:up(.12,.38)*down(0,.5),look:up(0,.2)*down(.1,.45)}
 }
 // Attente : respiration lente, décalée par « phase » ; le droïde se contente de tourner la tête.
 function idleAt(t,phase,body='human'){
  const droid=body==='droid',period=droid?4.2:3.4,u=((t/period+phase)%1+1)%1;
  if(droid){const look=(a,b)=>stiff((u-a)/.07)-stiff((u-b)/.07);return {breath:0,sway:0,look:.2*look(.12,.34)-.16*look(.56,.74),nod:.05*look(.34,.5)}}
  const wave=u*Math.PI*2;
  return {breath:.3*Math.sin(wave),sway:.018*Math.sin(wave-.5),look:.05*Math.sin(wave*.5)**2,nod:.02*Math.sin(wave-.8),blink:u>.8&&u<.84}
 }
 // Lancer de grenade et gestes de soutien, de la main libre.
 function throwAt(t){
  const back=smooth(t/.24),go=clamp((t-.27)/.16)**2,rest=smooth((t-.52)/.5);
  return {w:smooth(t/.16)*(1-rest),point:blend(blend([9.5,17,7],[9,23.5,-4.5],back),[3.5,22,9.5],go),twist:(.75*back-.95*go)*(1-rest)}
 }
 const offerAt=(t,self)=>({w:smooth((t-.1)/.3)*(1-smooth((t-1.25)/.4)),point:self?[1,17.5,6.5]:[2.5,21.5,10],twist:0});
 // ---- Pose complète
 function pose(o){
  const body=o.body||'human',kind=o.weapon||'gun',e=o.elevation||0,idle=o.idle||{},duck=o.duck||0,hit=o.hit||{lean:0,back:0,lift:0},fall=o.fall||{knees:0,tip:0},kick=o.kick||0,climb=o.climb||0;
  const p={...GUARDS[kind],body,weapon:kind,mirror:!!o.mirror},to=(target,w,names=Object.keys(target))=>{for(const n of names)p[n]=blend(p[n],target[n],w)};
  if(o.raise&&AIMS[kind]){
   const r=o.raise,a=AIMS[kind];to(a,r.hips,['hip','hipYaw']);to(a,r.chest,['chestYaw','lean']);to(a,r.look,['headYaw','nod']);to(a,r.arms,['main','dir']);
   p.aim={w:r.arms,dir:[0,e+.1*kick+climb,1]}
  }
  if(duck&&kind!=='staff'){to(COVER,duck);if(p.aim)p.aim.w*=1-duck}
  const live=1-fall.tip;
  p.breath=(idle.breath||0)*live;p.lean+=(idle.sway||0)*live;p.headYaw+=(idle.look||0)*live;p.nod+=(idle.nod||0)*live;
  // Le recul pousse l'arme dans l'épaule, puis l'épaule, le buste et le bassin.
  p.recoil=1.5*kick;p.chestYaw-=.07*kick;p.lean-=.07*kick;p.nod-=.05*kick;p.hip=[p.hip[0],p.hip[1],p.hip[2]-.4*kick];
  const droid=body==='droid';
  p.lean-=(droid?.3:.42)*hit.lean;p.nod-=.16*hit.lean;p.chestYaw-=.16*hit.lean;
  p.hip=[p.hip[0],p.hip[1]-.5*hit.back,p.hip[2]-.9*hit.lean-1.7*hit.back];
  if(o.free?.w){p.loose={w:o.free.w,point:o.free.point};p.chestYaw+=o.free.twist}
  const feet=p.feet=Rig.standing(body);
  feet.R.z-=3.3*hit.back;feet.R.y+=1.3*hit.lift;
  if(fall.knees){
   to(KNEES,fall.knees);to(DOWN[body],fall.tip);p.kneeUp=smooth(fall.tip*2);
   for(const k of ['L','R'])for(const n of ['x','z','yaw','pitch'])feet[k][n]=blend(feet[k][n],LYING[k][n],fall.tip);
   for(const k of ['L','R'])feet[k].y+=1.5*bell(fall.tip);
   if(p.aim)p.aim.w*=1-fall.knees;
   p.drop={w:fall.tip,main:kind==='staff'?[-7.5,1,-1]:[-8.2,1.5,-5],dir:kind==='staff'?[-.12,.02,1]:[-.35,.02,1]};p.loose={w:fall.tip,point:[8.4,1.3,-7]}
  }
  // Pieds verrouillés au sol quand le corps pivote : ils se replacent par un pas.
  if(o.steps)for(const k of ['L','R']){
   const f=feet[k],s=o.steps[k],r=o.mirror?-s.turn:s.turn,[x,,z]=turn([f.x,0,f.z],r);Object.assign(f,{x,z,yaw:f.yaw+r,y:f.y+s.lift})
  }
  return p
 }
 // Inclinaison de l'arme pour que le canon pointe vers la cible à l'écran.
 function elevation(angle,dx,dy){
  const s=Math.sin(angle);if(Math.abs(s)<.3||s*dx<=0)return 0;
  return clamp((Math.cos(angle)*Math.sin(Rig.PITCH)-s*dy/dx)/Math.cos(Rig.PITCH),-.55,.55)
 }
 // Suit l'orientation du corps : un pied après l'autre, dès que l'écart se voit.
 function stepFeet(memory,angle,now,name=k=>k){
  const gap=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)),turning=Math.abs(gap(angle,memory.last??angle))>.002,out={};memory.last=angle;
  for(const k of ['R','L'])memory[k]??={at:angle};
  for(const k of ['R','L']){
   const f=memory[k],other=memory[k==='R'?'L':'R'];
   if(f.start===undefined&&other.start===undefined&&Math.abs(gap(angle,f.at))>(turning?.16:.02))f.start=now;
   let lift=0,at=f.at;
   if(f.start!==undefined){
    const u=(now-f.start)/.15;
    if(u>=1){f.at=at=angle;f.start=undefined}else{at=f.at+gap(angle,f.at)*smooth(u);lift=Math.min(1.1,Math.abs(gap(angle,f.at))*4)*bell(u)}
   }
   out[name(k)]={turn:gap(at,angle),lift}
  }
  return out
 }
 root.Motion={REACTION,FALL,pose,hitAt,flinchAt,fallAt,kickAt,raiseAt,idleAt,throwAt,offerAt,elevation,stepFeet};if(typeof module!=='undefined')module.exports=root.Motion;
})(typeof globalThis!=='undefined'?globalThis:this);
