// Poses et mouvements des combattants, recalculés à chaque image.
// A missed shot clears the head silhouette and remains close to the target.
function missedShotEndpoint(from,to,index=0){
 const side=Math.sign(to.x-from.x)||1;
 return {x:to.x+side*(4+(index%2)*2)*to.size,y:to.top-2.5*to.size}
}
function strikeOffset(index,count){
 return count===3?[[0,1.3],[-.9,-1.2],[.6,0]][index]:[0,0]
}
function hitResponse(a,t){
 if(!a?.hit)return 0;
 return Math.max(...a.impacts.map((at,k)=>{
  const last=k===a.impacts.length-1;
  return (last?1:.64)*Math.sin(Math.PI*clamp01((t-at)/(last?.18:.071)))
 }))
}
// Attaque au bâton : la course, la frappe et le retour sont calculés une fois, puis lus à chaque image.
function staffFrame(u,a,q,view,rest){
 const {poses,scale}=view,from=combatView.slots[u.id],base=view.base[u.id],to=poses[a.targetId];
 const key=[base.x,base.y,to.x,to.y,scale].map(Math.round).join();
 if(a.staff?.key!==key)a.staff={key,rest,plan:Staff.plan({action:a.action,from:{...base,sign:from.sign},to,size:scale,rest,mirror:from.mirror})};
 a.staff.home=rest;
 return Staff.frame(a.staff.plan,q*a.duration/1000,rest)
}
// Le modèle peut dépasser son image, bâton tendu ou corps au sol : elle se décale avec lui.
function rigFrame(pose,angle){
 const rig=Rig.solve(pose),xs=[rig.tip,rig.butt,rig.head([0,27,-5])].map(p=>Rig.screen(p,angle)[0]),far=Math.max(0,Math.max(...xs)-22)+Math.min(0,Math.min(...xs)+22);
 rig.wide=Math.max(...xs)>23&&Math.min(...xs)<-16||Math.max(...xs.map(Math.abs))>33;
 rig.shift=rig.wide?0:Math.round(Math.max(-12,Math.min(12,far)));return rig
}
const calmMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const IDLE_FRAMES=40;
// Instants de l'action en cours, en secondes, pour un personnage donné.
function actionMotion(u,view,angle){
 const {a,q,offensive,melee,shots,poses,reacting}=view,body=poses[u.id].bot?'droid':'human',out={};
 if(!a)return out;
 const total=a.duration/1000,t=q*total,at=a.impactAt*total;
 if(a.actorId===u.id&&!melee){
  if(a.action==='grenade')out.free=Motion.throwAt(t);
  else if(offensive){
   const from=poses[u.id],to=poses[a.targetId],size=view.scale,fire=shots.map(s=>s*total),last=fire.at(-1);
   const start=a.action==='cover_shot'?Math.min(.45,fire[0]*.3):.05,quickly=Math.min(1,(fire[0]-start)/.62);
   out.raise=Motion.raiseAt(start+(t-start)/(t<fire[0]?quickly:1),start,Math.max(last+.3,total-.95),body);
   // Depuis la bouche du canon, pas depuis les pieds.
   out.elevation=Motion.elevation(angle,to.x-from.x-Math.sin(angle)*13*size,to.y-from.y-((to.bot?19:18)-18)*size);
   out.kick=Math.max(...fire.map(f=>Motion.kickAt(t-f,body)));
   // En rafale, l'arme remonte un peu à chaque tir, puis redescend.
   if(fire.length>1)out.climb=fire.reduce((sum,f)=>sum+.045*easeBattle((t-f)/.06),0)*(1-easeBattle((t-last-.1)/.3))
  }else if(CombatCore.actions[a.action].ally)out.free=Motion.offerAt(t,a.targetId===u.id)
 }
 if(a.targetId===u.id&&offensive&&a.hit){
  // Une réaction complète, même si l'action se termine tôt.
  const rush=Math.max(1,Motion.REACTION/Math.max(.1,total-at));
  out.hit=Motion.hitAt((t-at)*rush,body);
  for(const k of a.impacts.slice(0,-1))out.hit.lean=Math.max(out.hit.lean,Motion.flinchAt(t-k*total));
 }
 return out
}
function weaponOf(u,bot){return u.weapon.id==='baton_metal'?'staff':bot?'carbine':'gun'}
function poseUnit(u,view){
 const {st,a,q,now,w,scale,offensive,melee,opening,poses}=view;
 const slot=poses[u.id],home=combatView.slots[u.id],{bot,sign,back}=slot,body=bot?'droid':'human';
 let {x,y}=slot;
 const acting=a?.actorId===u.id,taking=a?.targetId===u.id&&a.hitApplied;
 const hit=a?.targetId===u.id?hitResponse(a,q):0;
 const previousCover=combatView.barriers.get(u.id);
 if(previousCover&&!u.covered&&!(acting&&CombatCore.actions[a.action].grantsCover))previousCover.end??=now;
 const rising=previousCover?.end!=null?1-easeBattle((now-previousCover.end)/260):0;
 const peeking=acting&&a.action==='cover_shot';
 const duck=acting&&a.action==='cover'?easeBattle(q/.42):
  peeking?1-easeBattle((q-.13)/.16)*(1-easeBattle((q-.78)/.2)):u.covered?1:rising;
 const size=slot.viewSize??scale,height=35;
 // Orientation : vers l'adversaire le plus proche, la cible visée, l'agresseur ou l'abri.
 const total=a?a.duration/1000:1,pivot=acting&&offensive&&!melee&&a.action!=='grenade'?easeBattle(q*total/.42)*(1-easeBattle((q*total-total+.7)/.5)):0;
 const behind=previousCover&&(!acting||!offensive||a.action==='cover_shot');
 const hold=behind?(previousCover.end!=null?rising:easeBattle((now-previousCover.start)/300)):0;
 const gaze=watchOpponent(u,st.units,combatView.slots,combatView.look,now,opening);
 const reaction=offensive&&a.targetId===u.id?easeBattle(q/.27)*(u.hp?1-easeBattle((q-.77)/.23):1):0;
 const facing=battleHeading({...slot,rest:gaze},reaction?poses[a.actorId]:null,reaction);
 if(reaction&&!u.hp)combatView.look.get(u.id).angle=facing;
 const rest=battleHeading({...slot,rest:facing},hold?poses[previousCover.target]:null,hold);
 const ground=battleHeading({...slot,rest},pivot?poses[a.targetId]:null,pivot);
 // Sens de la garde choisi une fois par combat, pour ne jamais changer de mains en cours de route.
 home.mirror??=Math.sin(gaze)<0;
 const move=acting&&melee?staffFrame(u,a,q,view,ground):null,motion=move?{}:actionMotion(u,view,ground);
 const scripted=opening?.special?Openings.motion(u,view,home,ground):null,running=opening?.special===Openings.RUN&&!bot;if(scripted)Object.assign(motion,scripted);
 const heading=move?move.angle:viewHeading(ground,slot,opening,w);
 // Mort : style fixé par le coup fatal, puis joué jusqu'au bout même si l'action est finie.
 if(u.hp)home.death=null;
 else if(!home.death){
  const style=Motion.deathStyle(body,taking&&a.criticals>0),from=taking?poses[a.actorId]:null,side=Math.abs(Math.sin(ground));
  // Le corps projeté ne sort pas de l'écran.
  const room=(Math.sin(ground)>0?x:w-x)/size-21;
  home.death={style,variant:a?.variant??Math.floor(Math.random()*2),start:taking?a.start+a.impactAt*a.duration:-1e6,angle:from?ground:null,distance:Math.max(2,Math.min(13,side>.25?room/side:13))}
 }
 const {death}=home,dying=death?(now-death.start)/1000:0,fall=death?clamp01(dying/Motion.DEATHS[death.style]):0;
 if(death){motion.hit=undefined;motion.death={...death,t:dying}}
 home.steps??={};
 let steps=null;
 if(move)home.steps={last:move.angle,L:{at:ground},R:{at:ground}};
 else if(u.hp)steps=Motion.stepFeet(home.steps,ground,now,home.mirror?k=>k==='L'?'R':'L':undefined);
 const busy=!!(motion.raise||motion.free||duck||taking||hit||scripted||running||death&&fall<1);
 // Attente en images mises en cache, décalée d'un personnage à l'autre.
 const period=bot?4.2:3.4,index=st.units.indexOf(u),beat=Math.floor(now/1000/period*IDLE_FRAMES)/IDLE_FRAMES*period;
 const idle=calmMotion?.matches?{}:Motion.idleAt(beat,index*.37,body);
 const pose=move?move.pose:Motion.pose({body,weapon:weaponOf(u,bot),mirror:home.mirror,idle:death?{}:idle,duck,steps,...motion});
 if(opening?.special)Openings.pose(pose,u,view,home,home,{x,y,size,ground});
 const debris=death?.style==='blast'?Motion.debrisAt(Math.min(dying,1.6)):null;
 // Un personnage en action suit le zoom de la caméra ; les autres gardent leur précision, et leurs images en cache.
 setModelDetail(gameView.density*size*(busy||move||opening?Math.max(1,BattleStage.zoom):1));
 const model=actor3d(bot?6:{aurek:8,mara:1,clone:4}[u.appearance]??(u.id==='medic'?8:back?1:typeof s!=='undefined'&&s.gender==='fille'?7:0),heading,0,true,
  {rig:rigFrame(pose,heading),debris,unarmed:u.weapon.id===null,blink:idle.blink,loop:!busy&&!move,moving:!!move||busy&&!(death&&fall>=1)&&!(duck===1&&u.covered&&!acting&&!taking),key:JSON.stringify([debris?{debris:Math.min(dying,1.6),mirror:home.mirror}:pose,u.weapon.id,idle.blink],(k,v)=>typeof v==='number'?Math.round(v*200)/200:v)});
 // Corps projeté : il quitte sa place, à l'opposé du coup.
 if(death?.style==='thrown'){const d=Motion.slideAt(dying,death.distance)*size;x-=Math.sin(heading)*d;y-=Math.cos(heading)*Math.sin(Rig.PITCH)*d}
 const point=([X,Y])=>[x+X*size,y+Y*size];
 let muzzle=point(model.muzzle);
 if(acting&&a.action==='grenade'){
  // La grenade part de la main libre, à l'endroit où elle la lâche.
  const hand=point(Rig.screen(Rig.solve(pose).hands[home.mirror?'R':'L'],heading));
  if(q<.18)a.origin=hand;muzzle=a.origin??=hand
 }
 poses[u.id]={...slot,model,x,y,bot,sign,size,pose,heading,fall,hit,duck,back,
   chest:slot.y-(bot?19:18-duck*7)*size,top:slot.y-height*size,muzzle,death:death&&{...death,t:dying}};
}
function poseUnits(view){
 const {st,a,q,w,h,melee,opening,poses}=view;
 for(const u of st.units){
  const slot=combatView.slots[u.id];
  const point=opening?opening.project(slot):{x:slot.laneX*w,y:slot.laneY*h};
  poses[u.id]={...slot,...point}
 }
 view.reacting=a?.hitApplied;
 view.base=Object.fromEntries(Object.entries(poses).map(([id,p])=>[id,{x:p.x,y:p.y}]));
 // Seul l'attaquant se déplace ; la cible garde sa place.
 if(melee&&poses[a.actorId]&&poses[a.targetId]){
  const u=st.units.find(v=>v.id===a.actorId),look=combatView.look.get(u.id)?.angle??battleHeading(combatView.slots[u.id],null,0);
  const {x,y}=staffFrame(u,a,q,view,a.staff?.home??look);Object.assign(poses[u.id],{x,y})
 }
 for(const u of st.units)poseUnit(u,view)
}
