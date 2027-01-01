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
 const LYING={L:{x:3.4,y:0,z:6.6,yaw:.35,pitch:-.5},R:{x:-3.7,y:0,z:5,yaw:-.5,pitch:-.35}};
 // Mouvement du droïde : trois élans séparés par des arrêts nets, sans saut.
 const stiff=u=>{u=clamp(u)*3;const n=Math.floor(u);return (n+smooth((u-n)*1.9))/3};
 const ease=body=>body==='droid'?stiff:smooth;
 // ---- Courbes dans le temps
 const REACTION=.62;
 function hitAt(t,body='human'){
  if(t<=0||t>=REACTION)return {lean:0,back:0,lift:0};
  const e=ease(body);
  return {lean:(1-(1-clamp(t/.08))**2)*(1-e((t-.15)/.45)),back:e((t-.03)/.14)-e((t-.38)/.22),lift:bell((t-.03)/.14)+bell((t-.38)/.22)}
 }
 const flinchAt=t=>t<=0||t>=.2?0:.4*clamp(t/.04)*(1-smooth((t-.04)/.16));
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
 // ---- Mort : elle dépend du coup reçu
 // knees : coup normal, humain ; thrown : critique, humain ; topple : coup normal, droïde ; blast : critique, droïde.
 const DEATHS={knees:1.5,thrown:.8,topple:.9,blast:1.5};
 const deathStyle=(body,critical)=>body==='droid'?critical?'blast':'topple':critical?'thrown':'knees';
 const fast=u=>clamp(u)**2;
 // Suite de poses : [instant, valeurs, accélération pour y arriver].
 function sequence(p,keys,t){
  const now={...p};let from={...p},start=0;
  for(const [at,pose,e=smooth] of keys){
   const u=clamp((t-start)/(at-start));if(t>start)for(const n of Object.keys(pose))now[n]=blend(from[n]??(Array.isArray(pose[n])?pose[n].map(()=>0):0),pose[n],e(u));
   from={...from,...pose};start=at;if(t<=at)break
  }
  Object.assign(p,now)
 }
 function footwork(feet,keys,t){for(const k of ['L','R'])sequence(feet[k],keys.map(([at,f,e])=>[at,f[k],e]),t)}
 // Arme lâchée : chute libre, un petit rebond, puis à plat au sol. « slide » : recul du corps, que l'arme ne suit pas.
 function tossAt(t,kind,thrown,slide){
  const long=kind==='staff',s=long?[-4.6,12.5,2.4]:[-5.2,14.4,1.6],v=thrown?(long?[-5,13,3]:[-5,20,10]):[-5,1,3],floor=long?.9:1.3,G=78;
  const land=(v[1]+Math.sqrt(v[1]*v[1]+2*G*(s[1]-floor)))/G,u=clamp(t/land),after=clamp((t-land)/.2),far=Math.min(t,land)+.12*(1-(1-after)**2);
  const start=long?.7:-.35,pitch=thrown&&!long?start*(1-u)+Math.PI*2*u:start*(1-u*u)-(long?0:.7)*bell(u);
  return {w:smooth(t/.07),main:[s[0]+v[0]*far,u<1?s[1]+v[1]*t-G*t*t/2:floor+(long?.5:.9)*bell(after),s[2]+v[2]*far+slide],dir:[-.28*u,Math.sin(pitch),Math.cos(pitch)]}
 }
 const slideAt=(t,distance)=>distance*(1-(1-clamp((t-.03)/.7))**2);
 function die(p,{style,variant=0,t,distance=10}){
  const {feet}=p;p.aim=null;p.recoil=0;p.kneeY=.15;p.headLean=0;
  if(style==='knees'){
   // Genoux à terre, main sur la plaie, puis chute en avant ou sur le côté.
   const down=variant%2?{hip:[0,-6.9,2.4],hipYaw:-1.15,chestYaw:-1.45,lean:1.45,nod:.1,headYaw:-1.35,headLean:1.36,kneeY:-.3}:{hip:[0,-7.1,2.6],hipYaw:-.1,chestYaw:-.3,lean:1.47,nod:-.05,headYaw:.55,headLean:1.25,kneeY:-.7};
   sequence(p,[[.09,{hip:[0,-1.7,-1.1],lean:-.2,nod:-.14}],[.42,{hip:[0,-4,-1.1],hipYaw:-.2,chestYaw:-.45,lean:.17,nod:.24,headYaw:-.1,kneeY:-.7},fast],[.95,{hip:[0,-4.25,-.9],lean:.33,nod:.4}],[1.3,down,fast],[1.38,{lean:down.lean-.05}],[1.46,{lean:down.lean}]],t);
   const knee=z=>({L:{x:2.7,y:1.1,z,yaw:.05,pitch:1},R:{x:-2.9,y:1.1,z:z-.5,yaw:-.1,pitch:1}});
   footwork(feet,[[.12,{L:{},R:{}}],[.42,knee(-3.5),fast],[.95,knee(-3.5)],[1.3,knee(-4.6)]],t);
   const fallen=smooth((t-1)/.3);
   p.loose={L:{w:smooth((t-.12)/.26),body:[-.4,16.6,4.9]},R:{w:smooth((t-.08)/.2),body:[-6.9,10.2,1.6],point:[-7.6,1.3,8.5],settle:fallen}};
   p.toss=tossAt(Math.max(0,t-.1),p.weapon,false,0);if(t<=.1)p.toss=null
  }else if(style==='thrown'){
   // Projeté en arrière, bras en avant, retombe sur le dos et glisse ; l'arme s'envole.
   const back={hip:[0,-7,-1],lean:-1.49,headLean:-1.42,nod:0,headYaw:.12,hipYaw:-.2,chestYaw:-.2,kneeY:1.2};
   sequence(p,[[.07,{hip:[0,-.6,-1],lean:-.35,nod:.2}],[.27,{hip:[0,3.4,-1.6],hipYaw:-.15,chestYaw:-.2,lean:-.95,nod:.25,headYaw:0,headLean:-.5,kneeY:.8},u=>1-(1-u)**2],[.46,back,fast],[.57,{hip:[0,-6,-1],lean:-1.42}],[.68,{hip:[0,-7,-1],lean:-1.49}]],t);
   footwork(feet,[[.05,{L:{},R:{}}],[.27,{L:{x:3,y:5,z:5.6,pitch:-.5,yaw:.1},R:{x:-3.4,y:4,z:4.6,pitch:-.4,yaw:-.2}}],[.46,{L:{x:3.6,y:2.4,z:7.4,pitch:-.7},R:{x:-3.8,y:1.4,z:6,pitch:-.5}}],[.66,LYING]],t);
   const landed=smooth((t-.26)/.24),arm=(x,w)=>({w,point:blend([x*.8,20,6.5],[x*1.15,1.3,-9],landed)});
   p.loose={L:arm(9,smooth((t-.03)/.14)),R:arm(-9,smooth((t-.05)/.14))};
   p.toss=t>.05?tossAt(t-.05,p.weapon,true,slideAt(t,distance)-slideAt(.05,distance)):null
  }else if(style==='topple'){
   // Bascule d'un bloc autour des pieds, en arrière ou en avant.
   const way=variant%2?1:-1,f=clamp((t-.14)/.46)**2.3,angle=way*(1.5*f-.07*bell((t-.6)/.16)-.05*bell(t/.14)),c=Math.abs(angle);
   sequence(p,[[.1,{hipYaw:-.05,chestYaw:-.1,headYaw:0,lean:0,hip:[0,-.4,0],nod:.25*way}]],t);
   p.lean+=angle;p.headLean=angle;p.hip=[0,p.hip[1]-9.2*(1-Math.cos(c)),9.6*Math.sin(angle)];p.kneeY=.15;
   footwork(feet,[[.14,{L:{},R:{}}],[.6,{L:{x:2.8,z:way*1.6,y:.5,pitch:way*.9},R:{x:-2.9,z:way*.8,y:.5,pitch:way*.9}},fast]],t);
   const limp=smooth((t-.2)/.25);
   p.loose={L:{w:limp,body:[6.4,11.5,2]},R:{w:limp,body:[-6.4,11.5,2]}};
   p.toss=t>.24?tossAt(t-.24,p.weapon,false,way>0?0:-3*clamp((t-.24)/.3)):null
  }
 }
 // Explosion du droïde : chaque pièce a sa trajectoire, rebondit une fois et reste au sol.
 const noise=n=>{const v=Math.sin(n*127.1+11.7)*43758.5453;return v-Math.floor(v)};
 function debrisAt(t){
  const parts=[['head',[0,28,0],1],['torso',[0,20,1],.8],['gun',[-4,16,5],.9],...['limb','limb','limb','limb','limb','limb'].map((k,i)=>[k,[i%2?3:-3,i<2?17:i<4?9:5,0],1.2]),['foot',[2.8,1.5,2],.6],['foot',[-2.8,1.5,-2],.6],...Array.from({length:40},(_,i)=>['bit',[noise(i)*6-3,8+noise(i+40)*16,noise(i+80)*4-2],1.5])];
  return parts.map(([kind,from,force],i)=>{
   const a=noise(i+7)*Math.PI*2,out=(15+22*noise(i+19))*force,G=100,floor=kind==='head'?2.6:kind==='torso'?2.2:kind==='bit'?.5:1;
   const v=[Math.cos(a)*out,(kind==='foot'?14:20)+24*noise(i+31)*force,Math.sin(a)*out-6],land=(v[1]+Math.sqrt(v[1]*v[1]+2*G*Math.max(0,from[1]-floor)))/G;
   const hop=clamp((t-land)/.24),time=Math.min(t,land)+.2*(1-(1-hop)**2),turns=(noise(i+53)-.5)*16,stop=land+.16;
   const at=[from[0]+v[0]*time,t<land?from[1]+v[1]*t-G*t*t/2:floor+(1.1+1.4*noise(i+3))*bell(hop),from[2]+v[2]*time];
   return {kind,at:at.map((n,k)=>k===1?n:clamp(n,-38,38)),spin:turns*Math.min(t,stop),tilt:(kind==='head'?1.1:noise(i+61)*6.3)*clamp(t/stop),size:.6+.8*noise(i+71),tone:i%4}
  })
 }
 // ---- Pose complète
 function pose(o){
  const body=o.body||'human',kind=o.weapon||'gun',e=o.elevation||0,idle=o.idle||{},duck=o.duck||0,hit=o.hit||{lean:0,back:0,lift:0},kick=o.kick||0,climb=o.climb||0;
  const p={...GUARDS[kind],body,weapon:kind,mirror:!!o.mirror},to=(target,w,names=Object.keys(target))=>{for(const n of names)p[n]=blend(p[n],target[n],w)};
  if(o.raise&&AIMS[kind]){
   const r=o.raise,a=AIMS[kind];to(a,r.hips,['hip','hipYaw']);to(a,r.chest,['chestYaw','lean']);to(a,r.look,['headYaw','nod']);to(a,r.arms,['main','dir']);
   p.aim={w:r.arms,dir:[0,e+.1*kick+climb,1]}
  }
  if(duck&&kind!=='staff'){to(COVER,duck);if(p.aim)p.aim.w*=1-duck}
  p.breath=idle.breath||0;p.lean+=idle.sway||0;p.headYaw+=idle.look||0;p.nod+=idle.nod||0;
  // Le recul pousse l'arme dans l'épaule, puis l'épaule, le buste et le bassin.
  p.recoil=1.5*kick;p.chestYaw-=.07*kick;p.lean-=.07*kick;p.nod-=.05*kick;p.hip=[p.hip[0],p.hip[1],p.hip[2]-.4*kick];
  const droid=body==='droid';
  p.lean-=(droid?.3:.42)*hit.lean;p.nod-=.16*hit.lean;p.chestYaw-=.16*hit.lean;
  p.hip=[p.hip[0],p.hip[1],p.hip[2]-.7*hit.lean-1.1*hit.back];
  if(o.free?.w){p.loose={L:{w:o.free.w,point:o.free.point}};p.chestYaw+=o.free.twist}
  const feet=p.feet=Rig.standing(body);
  feet.R.z-=3.3*hit.back;feet.R.y+=1.3*hit.lift;
  // Pieds verrouillés au sol quand le corps pivote : ils se replacent par un pas.
  if(o.steps)for(const k of ['L','R']){
   const f=feet[k],s=o.steps[k],r=o.mirror?-s.turn:s.turn,[x,,z]=turn([f.x,0,f.z],r);Object.assign(f,{x,z,yaw:f.yaw+r,y:f.y+s.lift})
  }
  // Debout, jambes tendues ; seul l'abri garde les genoux pliés.
  const low=kind==='staff'?-1.5:GUARDS[kind].hip[1];p.hip[1]=Rig.mix(Rig.tall(p),p.hip[1],kind==='staff'?0:duck);
  // Gestes de la main libre : réglés pour une garde basse, ils montent avec le corps.
  if(p.loose&&o.free?.w)p.loose.L.point=o.free.point.map((v,i)=>i===1?v+p.hip[1]-low:v);
  if(o.death)die(p,o.death);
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
 root.Motion={REACTION,DEATHS,deathStyle,slideAt,debrisAt,pose,hitAt,flinchAt,kickAt,raiseAt,idleAt,throwAt,offerAt,elevation,stepFeet};if(typeof module!=='undefined')module.exports=root.Motion;
})(typeof globalThis!=='undefined'?globalThis:this);
