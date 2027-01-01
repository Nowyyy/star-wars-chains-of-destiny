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
// The idle loops share cached poses but run out of phase across the formation.
function idleMotion(now,slot,weight){
 const {bot,back}=slot;
 const period=bot?3850:3400;
 const t=(Math.floor((now/period+(back?.37:0))*72)%72)/72;
 const wave=t*Math.PI*2;
 const pulse=(a,b,c,d)=>easeBattle((t-a)/(b-a))-easeBattle((t-c)/(d-c));
 const strength=Math.round(weight*16)/16;
 if(!strength)return {};
 if(bot){
  const scan=pulse(.08,.18,.29,.4)-.64*pulse(.58,.65,.76,.87);
  const check=pulse(.43,.51,.56,.67);
  return {scan:strength*scan*.035,nod:strength*(check*.16-scan*.045),
    lean:strength*(scan*.34-check*.42),grip:strength*(.45+.84*check+.28*scan)}
 }
 const inhale=Math.sin(wave-.45);
 return {breath:strength*(.5*inhale+.08*Math.sin(2*wave)),
  lean:strength*.42*Math.sin(wave+.55),nod:strength*(.04*Math.sin(wave-.9)+.06*pulse(.51,.63,.66,.8)),
  scan:strength*.025*Math.sin(wave+.9),grip:strength*(.86+.44*Math.sin(wave-.92)+.67*pulse(.58,.7,.76,.88)),
  blink:strength>.6&&t>=.82&&t<.855,cloth:strength*(Math.sin(wave*2)+.32*Math.sin(wave*3))}
}
const quant=n=>Math.round(n*8)/8;
// Raise the staff, hold the wind-up and strike when damage lands.
function applyStaffSwing(pose,a,q){
 if(a.action==='staff_heavy'){
  // Raise both hands above the head, hold the wind-up, and strike at impact.
  const raised=easeBattle((q-.15)/.20),strike=easeBattle((q-.48)/.12),recover=easeBattle((q-.68)/.22);
  pose.staffLift=quant(19*raised-15*strike-4*recover);
  pose.staffReach=quant(-2*raised+4*strike-2*recover);
  pose.staffSwing=quant(-.5*raised+.7*strike-.2*recover);
  pose.lean=quant(-2.2*raised+6.3*strike-4.1*recover);
  pose.bodyTurn=quant(-.35*raised+.75*strike-.4*recover);
  pose.duck=quant(.12*raised-.12*strike)
 }else{
  // The distal end is extended toward the target when damage lands.
  pose.staffSwing=quant(-1.05*easeBattle((q-.18)/.18)+1.15*easeBattle((q-.39)/.21)-.10*easeBattle((q-.63)/.25));
  pose.lean=quant(-3.4*easeBattle((q-.19)/.17)+7.1*easeBattle((q-.46)/.14)-3.7*easeBattle((q-.66)/.22));
  pose.bodyTurn=quant(-.65*easeBattle((q-.19)/.16)+1.15*easeBattle((q-.46)/.14)-.5*easeBattle((q-.65)/.24));
  pose.duck=quant(.15*easeBattle((q-.20)/.16)-.15*easeBattle((q-.51)/.1))
 }
}
// Move the attacker into staff range, then back to its place.
function approachTarget(from,to,q,scale){
 const approach=.84*easeBattle(q/.23);
 const lunge=.16*easeBattle((q-.44)/.16);
 const advance=(approach+lunge)*(1-easeBattle((q-.69)/.25));
 const dx=to.x-from.x,dy=to.y-from.y,dist=Math.hypot(dx,dy);
 // Leave enough space for the far end of the staff to reach the target.
 const reach=Math.max(0,dist-29*scale);
 from.x+=dx/(dist||1)*reach*advance;from.y+=dy/(dist||1)*reach*advance;
}
function poseUnit(u,view){
 const {st,a,q,now,w,scale,offensive,melee,shots,opening,poses}=view;
 const slot=poses[u.id],{x,y,bot,sign,back}=slot;
 const acting=a?.actorId===u.id,taking=a?.targetId===u.id&&a.hitApplied;
 const elapsed=taking?q-a.impactAt:0;
 const hit=a?.targetId===u.id?hitResponse(a,q):0;
 const fall=u.hp?0:taking?easeBattle(elapsed/.28):1;
 const previousCover=combatView.barriers.get(u.id);
 if(previousCover&&!u.covered&&!(acting&&CombatCore.actions[a.action].grantsCover))previousCover.end??=now;
 const rising=previousCover?.end!=null?1-easeBattle((now-previousCover.end)/260):0;
 const peeking=acting&&a.action==='cover_shot';
 const duck=acting&&a.action==='cover'?easeBattle(q/.42):
  peeking?1-easeBattle((q-.17)/.23)*(1-easeBattle((q-.69)/.21)):u.covered?1:rising;
 const take=acting?a.take:0;
 const aimTime=a?.action==='cover_shot'?.41:[.26,.18,.34][take];
 const aim=acting&&offensive&&!melee&&a.action!=='grenade'?easeBattle((q-.035)/aimTime)*(1-easeBattle((q-.72)/.25)):0;
 const recoilTime=[.10,.075,.13][take];
 const kick=aim*Math.max(0,...shots.map(t=>Math.sin(Math.PI*clamp01((q-t)/recoilTime))));
 const focus=acting?easeBattle(q/.16)*(1-easeBattle((q-.8)/.2)):0;
 const idle=idleMotion(now,slot,(1-focus)*(1-hit)*(1-fall)*(1-.3*duck));
 const pose={...idle,aim:quant(aim),duck:quant(duck),kick:quant(kick),hit:quant(hit),fall:quant(fall)};
 if(aim>0){
  // Blend a level shot, forward brace or low guard into the same planted stance.
  const elevation=clamp01(.5+(slot.laneY-poses[a.targetId].laneY)*1.6)-.5;
  pose.nod=quant(aim*([.18,.82,.44][take]-elevation))*.15;
  pose.lean=quant(aim*[.15,1.15,-.47][take]);
  pose.grip=quant(aim*(elevation*2.2+[0,.46,-.74][take]));
  pose.breath=quant(aim*[0,-.55,-1.16][take])
 }
 if(u.weapon.id===null)pose.unarmed=true;
 if(u.weapon.id==='baton_metal'){
  pose.staff=true;
  if(acting&&melee)applyStaffSwing(pose,a,q);
  else pose.staffSwing=0
 }
 pose.key=Object.values(pose).join(',');
 pose.loop=!acting&&!taking&&!fall&&!hit&&!duck;
 const size=slot.viewSize??scale;
 const height=35;
 const pivot=acting&&offensive?easeBattle(q/[.235,.17,.285][take])*(1-easeBattle((q-.775)/.225)):0;
 // Keep the entire stance turned toward the deployed cover until it retracts.
 const behind=previousCover&&(!acting||!offensive||a.action==='cover_shot');
 let hold=behind?(previousCover.end!=null?rising:easeBattle((now-previousCover.start)/300)):0;
 const gaze=watchOpponent(u,st.units,combatView.slots,combatView.look,now,opening);
 const reaction=offensive&&a.targetId===u.id?easeBattle(q/.27)*(u.hp?1-easeBattle((q-.77)/.23):1):0;
 const facing=battleHeading({...slot,rest:gaze},reaction?poses[a.actorId]:null,reaction);
 if(reaction&&!u.hp)combatView.look.get(u.id).angle=facing;
 const rest=battleHeading({...slot,rest:facing},hold?poses[previousCover.target]:null,hold);
 const heading=viewHeading(battleHeading({...slot,rest},pivot?poses[a.targetId]:null,pivot),slot,opening,w);
 const model=actor3d(bot?6:{aurek:8,mara:1,clone:4}[u.appearance]??(u.id==='medic'?8:back?1:typeof s!=='undefined'&&s.gender==='fille'?7:0),heading,0,true,pose);
 poses[u.id]={...slot,model,x,y,bot,sign,size,pose,fall,hit,duck,back,
   chest:y-(bot?19:18-duck*7)*size,top:y-height*size,
   muzzle:[x+model.muzzle[0]*size,y+model.muzzle[1]*size]};
}
function poseUnits(view){
 const {st,a,q,w,h,scale,melee,opening,poses}=view;
 for(const u of st.units){
  const slot=combatView.slots[u.id];
  const point=opening?opening.project(slot):{x:slot.laneX*w,y:slot.laneY*h};
  poses[u.id]={...slot,...point}
 }
 if(melee&&poses[a.actorId]&&poses[a.targetId])approachTarget(poses[a.actorId],poses[a.targetId],q,scale);
 for(const u of st.units)poseUnit(u,view)
}
