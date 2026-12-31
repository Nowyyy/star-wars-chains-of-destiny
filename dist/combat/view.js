// Dessin du combat.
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
function coverPoint(owner,enemy){
 // Ground-space anchor, outside the body and in front of the resting muzzle.
 const dx=enemy.x-owner.x,dy=enemy.y-owner.y;
 const fraction=Math.min(.48,31*owner.size/Math.max(Math.abs(dx),Math.abs(dy)*.8));
 // The broad face is perpendicular to the shot on the projected ground plane.
 return {x:dx*fraction,y:dy*fraction,angle:Math.atan2(-dx,-dy/.32)}
}
function drawBarrier(u,st,poses,a,q,now,amount){
 const owner=poses[u.id],s=owner.size,anchors=combatView.barriers;
 const deploying=a?.actorId===u.id&&CombatCore.actions[a.action].grantsCover;
 let barrier=anchors.get(u.id);
 if(deploying&&barrier?.end!=null)barrier=null;
 if(!barrier&&amount>0){
  const enemies=st.units.filter(v=>v.side!==u.side&&v.hp>0);
  const target=enemies.find(v=>deploying&&v.id===a.targetId)||
   enemies.sort((a,b)=>{
    const score=v=>Math.abs(poses[v.id].y-owner.y)+(Math.sign(poses[v.id].x-owner.x)===owner.sign?0:owner.size*24);
    return score(a)-score(b)
   })[0];
  if(!target)return;
  barrier={target:target.id,start:now};anchors.set(u.id,barrier)
 }
 if(!barrier)return;
 if(!amount)barrier.end??=now;
 const open=barrier.end!=null?1-easeBattle((now-barrier.end)/260):
  deploying?amount:easeBattle((now-barrier.start)/280);
 if(open<=0&&barrier.end!=null){anchors.delete(u.id);return}
 const {x,y,angle}=coverPoint(owner,poses[barrier.target]);
 c.save();c.translate(x,y);
 c.fillStyle='rgba(9,8,24,'+(.66*open)+')';
 c.beginPath();c.ellipse(0,0,(7+4*Math.abs(Math.cos(angle)))*s,3*s,0,0,Math.PI*2);c.fill();
 c.beginPath();c.rect(-15*s,-22*s,30*s,25*s);c.clip();
 const crate=prop3d('barricade',angle);
 c.drawImage(crate,60,86,88,64,-11*s,(3-17*open)*s,22*s,17*s);
 if(deploying||barrier.end!=null){
  c.fillStyle=a?.broken?'#ff906e':'#8afaff';
  c.fillRect(-10*s,(2-16*open)*s,20*s,s*.65)
 }
 c.restore()
}
function drawTestBattle(w,h,now){
 const st=testBattle.snapshot(),team=st.units.length>2,a=combatView.anim;
 paintMeters(st);
 const q=a?clamp01((now-a.start)/a.duration):1;
 const scale=combatScale(w,h,combatView.slots);
 const offensive=a&&CombatCore.actions[a.action].attack;
 const shots=a?.shots||[];
 const intro=combatView.intro;
 const opening=intro?BattleStage.opening(w,h,clamp01((now-intro.start)/intro.duration),combatView.slots,intro.take):null;
 const melee=a?.action?.startsWith('staff_');
 const poses={},targets=combatView.pick?testBattle.targets(st.current,combatView.pick):[];
 const quant=n=>Math.round(n*8)/8;
 for(const u of st.units){
  const slot=combatView.slots[u.id];
  const point=opening?opening.project(slot):{x:slot.laneX*w,y:slot.laneY*h};
  poses[u.id]={...slot,...point}
 }
 if(melee&&poses[a.actorId]&&poses[a.targetId]){
  const from=poses[a.actorId],to=poses[a.targetId];
  const approach=.84*easeBattle(q/.23);
  const lunge=.16*easeBattle((q-.44)/.16);
  const advance=(approach+lunge)*(1-easeBattle((q-.69)/.25));
  const dx=to.x-from.x,dy=to.y-from.y,dist=Math.hypot(dx,dy);
  // Leave enough space for the far end of the staff to reach the target.
  const reach=Math.max(0,dist-29*scale);
  from.x+=dx/(dist||1)*reach*advance;from.y+=dy/(dist||1)*reach*advance;
 }
 for(const u of st.units){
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
  if(u.weapon.id==='baton_metal'){
   pose.staff=true;
   if(acting&&melee){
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
   }else pose.staffSwing=0;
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
  const model=actor3d(bot?6:(u.appearance==='aurek'||u.id==='medic')?8:back?1:(typeof s!=='undefined'&&s.gender==='fille'?7:0),heading,0,true,pose);
  poses[u.id]={...slot,model,x,y,bot,sign,size,pose,fall,hit,duck,back,
    chest:y-(bot?19:18-duck*7)*size,top:y-height*size,
    muzzle:[x+model.muzzle[0]*size,y+model.muzzle[1]*size]};
 }
 combatView.hitBoxes=[];
 BattleStage.begin(c,w,h,now,a,q,poses,opening);
 c.save();c.imageSmoothingEnabled=false;
 for(const u of [...st.units].sort((a,b)=>poses[a.id].y-poses[b.id].y)){
  const {x,y,bot,sign,size:s,model,fall,hit,duck}=poses[u.id];
  const selectable=targets.includes(u.id);
  c.save();c.translate(x,y);
  c.save();c.globalAlpha=.16*(1-fall);c.scale(1,-.38);
  c.drawImage(model,-26*s,-41.25*s,52*s,49*s);c.restore();
  c.fillStyle='#100b20a8';c.beginPath();c.ellipse(0,0,13*s,3.8*s,0,0,7);c.fill();
  if(selectable||(!intro&&!st.result&&u.id===st.current&&u.hp&&!targets.length)){
   c.strokeStyle=selectable?'#79f8ff':'#89ebff';c.lineWidth=2;
   c.beginPath();c.ellipse(0,0,(14+Math.sin(now/220)*.6)*s,4.2*s,0,0,7);c.stroke()
  }
  const cover=a?.actorId===u.id&&a.action==='cover'?easeBattle(q/.42):u.covered?1:0;
  const barrier=combatView.barriers.get(u.id);
  const behind=poses[barrier?.target??a?.targetId]?.y<y;
  if(behind)drawBarrier(u,st,poses,a,q,now,fall?0:cover);
  c.save();
  c.rotate(-sign*fall*1.46);
  c.globalAlpha=1-.5*fall;
  c.shadowColor=hit?'#ffb24c':bot?'#ffb668aa':'#ffa95199';
  c.shadowBlur=hit?18:5;c.shadowOffsetX=sign*1.6;c.shadowOffsetY=-1.5;
  c.drawImage(model,-26*s,-41.25*s,52*s,49*s);c.restore();
  if(!behind)drawBarrier(u,st,poses,a,q,now,fall?0:cover);
  if(selectable){
   const dx=sign*Math.min(17*s,w*.12);
   combatView.hitBoxes.push({id:u.id,x,y,s,dx});
   c.fillStyle='#081829';c.fillRect(dx-30,-10,60,20);c.textAlign='center';c.fillStyle='#98f7ff';c.font='bold 12px system-ui';c.fillText(u.name,dx,4)
  }
  c.restore()
 }
 if(a){
  const from=poses[a.actorId],to=poses[a.targetId],s=to.size;
  const barrier=combatView.barriers.get(a.targetId);
  if(a.coverHit&&barrier)
   a.blockAnchor=barrier.target;
  const contact=a.hit||a.coverHit;
  const offset=a.blockAnchor&&coverPoint(to,poses[a.blockAnchor]);
  const hitX=offset?to.x+offset.x:to.x,hitY=offset?to.y+offset.y-7*s:to.chest;
  const color=from.bot?'#ff5333':'#31edff';
  function beam(x,y,X,Y,col,width){
   c.save();c.globalCompositeOperation='lighter';
   c.strokeStyle=col;c.globalAlpha=.12;c.lineWidth=width*7;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
   c.globalAlpha=.28;c.lineWidth=width*3;c.stroke();
   c.globalAlpha=1;c.lineWidth=width;c.stroke();c.restore()
  }
  c.lineCap='round';
  if(a.action==='grenade'){
   const f=clamp01((q-.18)/(a.impactAt-.18));
   if(q>=.18&&q<a.impactAt){
    const x=from.muzzle[0]+(to.x-from.muzzle[0])*f;
    const y=from.muzzle[1]+(to.chest-from.muzzle[1])*f-Math.sin(Math.PI*f)*h*.18;
    c.fillStyle='#b8f5ff';c.beginPath();c.arc(x,y,2.3*s,0,Math.PI*2);c.fill();
    BattleStage.light(c,x,y,6*s,'63,226,255',.5)
   }
   if(a.hitApplied){const f=clamp01((q-a.impactAt)/(1-a.impactAt));
    c.save();c.globalAlpha=1-f;BattleStage.light(c,to.x,to.chest,(8+27*f)*s,'255,127,45',.9);
    c.strokeStyle='#ffcb86';c.lineWidth=(3-2*f)*s;c.beginPath();c.arc(to.x,to.chest,(5+24*f)*s,0,Math.PI*2);c.stroke();c.restore()
   }
  }
  if(offensive&&a.action!=='grenade'&&!melee){
   const [x,y]=from.muzzle;
   if(a.action==='shoot'&&q<.57){
    c.save();c.globalAlpha=Math.sin(Math.PI*q/.57)*.9;
    const radius=s*(5+14*(1-easeBattle(q/.48)));
    c.strokeStyle=color;c.lineWidth=1.5;
    for(let i=0;i<4;i++){
     const angle=i*Math.PI/2+q*2;
     c.beginPath();c.arc(hitX,hitY,radius,angle,angle+.92);c.stroke()
    }
    c.restore()
   }
   const startCharge=a.action==='cover_shot'?.31:.12;
   const charge=easeBattle((q-startCharge)/(shots[0]-startCharge));
   if(q<shots[0]&&charge>0){
    const rgb=from.bot?'255,75,37':'51,216,255',r=from.size;
    BattleStage.light(c,x,y,(5+10*charge)*r,rgb,.82*charge);
    c.save();c.globalAlpha=charge;c.shadowColor=color;c.shadowBlur=10;
    for(let n=0;n<7;n++){
     const phase=(n*.37+q*3)%1,angle=n*2.4+q*4;
     const dx=Math.cos(angle)*r,dy=Math.sin(angle)*r,d=1+phase*6;
     beam(x+dx*d,y+dy*d,x+dx*(d+.8),y+dy*(d+.8),color,r*.38)
    }
    c.fillStyle='#fffbea';c.beginPath();c.arc(x,y,r*(.35+charge*1.07),0,Math.PI*2);c.fill();c.restore()
   }
   shots.forEach((start,k)=>{
    const end=a.impacts[k];
    const t=(q-start)/(end-start);
    if(t<0||t>1)return;
    // A near miss flies past the near shoulder in perspective, never toward the floor.
    const [ox,oy]=strikeOffset(k,shots.length);
    const destination=contact?{x:hitX+ox*s,y:hitY+oy*s}:missedShotEndpoint(from,to,k);
    const dx=destination.x-x,dy=destination.y-y;
    c.save();
    if(!contact)c.globalAlpha=1-easeBattle((t-.8)/.2);
    const X=x+t*dx,Y=y+t*dy;
    const rgb=from.bot?'255,68,31':'44,211,255';
    BattleStage.light(c,X,Y,3*s,rgb,.28);
    BattleStage.light(c,x,y,8*s,rgb,.55*(1-t));
    c.shadowColor=color;c.shadowBlur=3;
    if(t<.45)for(let n=0;n<8;n++){
     const angle=n*Math.PI/4,r=s*(1-t*2)*(n%2?2:4);
     beam(x,y,x+r*Math.cos(angle),y+r*Math.sin(angle),'#fff4cd',s*.69)
    }
    const tail=Math.min(t,.26);
    beam(X-dx*tail,Y-dy*tail,X,Y,color,s*.5);
    beam(X-dx*tail,Y-dy*tail,X,Y,'#fffbea',s*.22);c.restore()
   })
  }
  if(melee&&q>.46&&q<.65){
   // A brief metallic sweep follows the weapon through its acceleration.
   const f=clamp01((q-.46)/.19);
   const fromPose=poses[a.actorId],side=Math.sign(to.x-fromPose.x)||1;
   c.save();c.globalAlpha=Math.sin(Math.PI*f)*.48;c.strokeStyle='#d2ccc1';
   c.lineWidth=(a.action==='staff_heavy'?3:1.9)*fromPose.size;c.shadowBlur=0;
   c.beginPath();c.ellipse(fromPose.x+side*7*fromPose.size,fromPose.chest-(a.action==='staff_heavy'?9:0)*fromPose.size,
    20*fromPose.size,(a.action==='staff_heavy'?24:15)*fromPose.size,0,side>0?-1.35:Math.PI-.3,side>0?.35:Math.PI+1.35);
   c.stroke();c.restore()
  }
  if(melee&&contact){
   const f=(q-a.impactAt)/(a.action==='staff_heavy'?.24:.15);
   if(f>=0&&f<1){
    const heavy=a.action==='staff_heavy',n=heavy?18:10;
    c.save();c.globalAlpha=1-easeBattle(f);c.lineCap='square';
    for(let i=0;i<n;i++){
     const angle=i*2.399,dist=s*(2+Math.sqrt(f)*(heavy?13:8)*(0.55+(i%4)*.16));
     const x=hitX+Math.cos(angle)*dist,y=hitY+Math.sin(angle)*dist+f*f*7*s;
     c.fillStyle=i%3===0?'#eadfc8':i%3===1?'#a6a4a0':'#6f6a63';
     const size=s*(heavy?1.25:.85)*(1-.35*f);
     c.fillRect(x,y,size*(i%2?1.8:1),size)
    }
    if(heavy){
     c.strokeStyle='#e3d8c6';c.lineWidth=1.5*s*(1-f);
     c.beginPath();c.arc(hitX,hitY,(3+16*f)*s,0,Math.PI*2);c.stroke()
    }
    c.restore()
   }
  }
  if(offensive&&contact&&!melee){
   a.impacts.forEach((at,index)=>{
    const f=(q-at)/(index===a.impacts.length-1?.16:.072);
    if(f<0||f>=1)return;
    const [ox,oy]=strikeOffset(index,a.impacts.length);
    const x=hitX+ox*s,y=hitY+oy*s;
    c.save();c.globalAlpha=1-f;
    BattleStage.light(c,x,y,13*s,'255,140,51',.86);
    c.shadowBlur=6;c.shadowColor='#ffad3d';
    for(let n=0;n<14;n++){
     const angle=n*2.4+index*1.73,r=s*(1+Math.sqrt(f)*(4+n%7));
     const dx=Math.cos(angle),dy=Math.sin(angle);
     const X=x+dx*r,Y=y+dy*r+6*s*f*f;
     beam(X,Y,X+dx*s*(2-f),Y+dy*s*(2-f),n%3?'#fff5bf':'#ff922b',s*.46)
    }
    c.fillStyle='#fffee6';c.beginPath();c.arc(x,y,s*2.4*(1-f),0,Math.PI*2);c.fill();
    c.restore()
   })
  }
  if(a.hitApplied&&!CombatCore.actions[a.action].self){
   const f=clamp01((q-a.impactAt)/(1-a.impactAt)),support=!offensive;
   c.globalAlpha=1-easeBattle((f-.72)/.28);
   c.shadowBlur=9;c.shadowColor=support?'#48ffba':'#ff922b';
   if(support)for(let k=0;k<15;k++){
    const angle=k*2.4,r=s*(1+Math.sqrt(f)*(6+k%6));
    const X=to.x+Math.cos(angle)*r,Y=to.chest+Math.sin(angle)*r+(support?-9:9)*s*f*f;
    beam(X,Y,X+Math.cos(angle)*s,Y+Math.sin(angle)*s,support?'#88ffce':k%2?'#fffbdc':'#ffac34',s*.57)
   }
   c.textAlign='center';c.font='700 '+Math.max(15,6.6*s)+'px system-ui';
   c.shadowColor='#080c18';c.shadowBlur=4;c.fillStyle=support?'#84ffd1':a.hit?'#effcff':'#a6e9ff';
   const label=support?((a.action==='heal'||a.action==='medpack')?'+'+a.healing+' PV':'PROTÉGÉ'):a.hit?'−'+a.damage+' PV':a.coverHit?'À COUVERT':'RATÉ';
   const top=Math.max(92,to.top-(2+4*f)*s);
   c.lineWidth=3;c.strokeStyle='#151324';c.strokeText(label,to.x,top);c.fillText(label,to.x,top)
   if(a.absorbed){
    const text=a.broken?'Abri détruit −'+a.absorbed:'Abri −'+a.absorbed;
    c.font='bold '+Math.max(12,4.7*s)+'px system-ui';c.fillStyle=a.broken?'#ffb093':'#92fbff';
    c.strokeText(text,hitX,hitY-(10+5*f)*s);c.fillText(text,hitX,hitY-(10+5*f)*s)
   }
  }
 }
 c.restore();BattleStage.end(c,w,h)
}
