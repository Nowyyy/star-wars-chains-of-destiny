// Dessin du combat : abris, combattants, puis effets.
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
 setModelDetail(gameView.density*BattleStage.zoom*s);
 const crate=prop3d('barricade',angle),[bx,by,bw,bh]=crate.crop,tall=17/64;
 c.drawImage(crate,(bx-104)/4*s,(3-17*open+(by-86)*tall)*s,bw/4*s,bh*tall*s);
 if(deploying||barrier.end!=null){
  c.fillStyle=a?.broken?'#ff906e':'#8afaff';
  c.fillRect(-10*s,(2-16*open)*s,20*s,s*.65)
 }
 c.restore()
}
// Glowing ring under the active fighter and the chosen target.
function drawRing(s,now){
 const r=(14+Math.sin(now/220)*.6)*s;
 c.save();c.strokeStyle='#8ff4ff';c.shadowColor='#37d8ff';c.shadowBlur=12*gameView.glow;
 c.lineWidth=2.6;c.beginPath();c.ellipse(0,0,r,r*.31,0,0,7);c.stroke();
 c.lineWidth=1;c.globalAlpha=.6;c.beginPath();c.ellipse(0,0,r*.8,r*.24,0,0,7);c.stroke();c.restore()
}
function drawBrackets(s){
 const x=13*s,top=-37*s,bottom=-4*s,arm=4*s;
 c.save();c.strokeStyle='#8ff4ff';c.lineWidth=2.2;c.shadowColor='#37d8ff';c.shadowBlur=8*gameView.glow;c.beginPath();
 for(const side of [-1,1])for(const [y,way] of [[top,1],[bottom,-1]]){c.moveTo(side*(x-arm),y);c.lineTo(side*x,y);c.lineTo(side*x,y+way*arm)}
 c.stroke();c.restore()
}
function drawUnit(u,view){
 if(view.opening?.hide?.(combatView.slots[u.id]))return;
 const {st,a,q,now,w,intro,poses,targets}=view;
 const {x,y,bot,sign,size:s,model,fall,hit,duck}=poses[u.id];
 const selectable=targets.includes(u.id);
 c.save();c.translate(x,y);if(BattleStage.zoom===1)gameView.align(c);
 c.save();c.globalAlpha=.16*(1-fall);c.scale(1,-.38);
 drawModel(c,model,s);c.restore();
 c.fillStyle='#100b20a8';c.beginPath();c.ellipse(0,0,13*s,3.8*s,0,0,7);c.fill();
 const chosen=selectable&&combatView.target===u.id;
 if(chosen||(!intro&&!st.result&&u.id===st.current&&u.hp))drawRing(s,now);
 else if(selectable){c.strokeStyle='#79f8ff99';c.lineWidth=1.5;c.beginPath();c.ellipse(0,0,13*s,4*s,0,0,7);c.stroke()}
 const cover=a?.actorId===u.id&&a.action==='cover'?easeBattle(q/.42):u.covered?1:0;
 const barrier=combatView.barriers.get(u.id);
 const behind=poses[barrier?.target??a?.targetId]?.y<y;
 if(behind)drawBarrier(u,st,poses,a,q,now,fall?0:cover);
 c.save();
 c.globalAlpha=1-.2*fall;
 c.shadowColor=hit?'#ffb24c':bot?'#ffb668aa':'#ffa95199';
 c.shadowBlur=(hit?18:5)*gameView.glow;c.shadowOffsetX=sign*1.6*gameView.glow;c.shadowOffsetY=-1.5*gameView.glow;
 drawModel(c,model,s);c.restore();
 if(!behind)drawBarrier(u,st,poses,a,q,now,fall?0:cover);
 if(selectable)combatView.hitBoxes.push({id:u.id,x,y,s});
 if(chosen)drawBrackets(s);
 c.restore()
}
function drawTestBattle(w,h,now){
 const st=testBattle.snapshot(),a=combatView.anim,intro=combatView.intro;
 paintMeters(st);
 const q=a?clamp01((now-a.start)/a.duration):1;
 const scale=combatScale(w,h,combatView.slots);
 const opening=intro?BattleStage.opening(w,h,clamp01((now-intro.start)/intro.duration),combatView.slots,intro.take):null;
 const poses={},targets=combatView.pick?testBattle.targets(st.current,combatView.pick):[];
 const view={w,h,now,st,a,q,scale,intro,opening,poses,targets,shots:a?.shots||[],
  offensive:a&&CombatCore.actions[a.action].attack,melee:a?.action?.startsWith('staff_')};
 poseUnits(view);
 combatView.hitBoxes=[];
 // Une seule caméra, ou une par moitié d'écran pendant l'écran partagé.
 const cams=opening?.split||[opening];
 if(opening?.split)box(0,0,w,h+2,'#05070f');
 for(const cam of cams){
  c.save();cam?.clip?.(c);
  BattleStage.begin(c,w,h,now,a,q,poses,cam);
  placeFoeTags(poses,w,h);
  c.save();c.imageSmoothingEnabled=true;
  for(const u of [...st.units].sort((a,b)=>poses[a.id].y-poses[b.id].y))drawUnit(u,view);
  for(const pose of Object.values(poses))if(pose.death?.style==='blast')drawBlast(pose);
  if(a)drawEffects(view);
  if(opening?.special)Openings.world(view);
  c.restore();BattleStage.end(c,w,h);c.restore()
 }
 if(opening?.special)Openings.screen(view,cams)
}
