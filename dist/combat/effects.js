// Effets de l’action en cours : tirs, impacts, étincelles et valeurs affichées.
function beam(x,y,X,Y,col,width){
 c.save();c.globalCompositeOperation='lighter';
 c.strokeStyle=col;c.globalAlpha=.12;c.lineWidth=width*7;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
 c.globalAlpha=.28;c.lineWidth=width*3;c.stroke();
 c.globalAlpha=1;c.lineWidth=width;c.stroke();c.restore()
}
function drawGrenade(view,fx){
 const {a,q,h}=view,{from,to,s}=fx;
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
// Aiming ring drawn around the target before a plain shot.
function drawAim({q},{s,hitX,hitY,color}){
 c.save();c.globalAlpha=Math.sin(Math.PI*q/.57)*.9;
 const radius=s*(5+14*(1-easeBattle(q/.48)));
 c.strokeStyle=color;c.lineWidth=1.5;
 for(let i=0;i<4;i++){
  const angle=i*Math.PI/2+q*2;
  c.beginPath();c.arc(hitX,hitY,radius,angle,angle+.92);c.stroke()
 }
 c.restore()
}
function drawCharge({q},{from,color},charge){
 const [x,y]=from.muzzle;
 const rgb=from.bot?'255,75,37':'51,216,255',r=from.size;
 BattleStage.light(c,x,y,(5+10*charge)*r,rgb,.82*charge);
 c.save();c.globalAlpha=charge;c.shadowColor=color;c.shadowBlur=10*gameView.glow;
 for(let n=0;n<7;n++){
  const phase=(n*.37+q*3)%1,angle=n*2.4+q*4;
  const dx=Math.cos(angle)*r,dy=Math.sin(angle)*r,d=1+phase*6;
  beam(x+dx*d,y+dy*d,x+dx*(d+.8),y+dy*(d+.8),color,r*.38)
 }
 c.fillStyle='#fffbea';c.beginPath();c.arc(x,y,r*(.35+charge*1.07),0,Math.PI*2);c.fill();c.restore()
}
function drawProjectile(view,fx,start,k){
 const {a,q,shots}=view,{from,to,s,contact,hitX,hitY,color}=fx,[x,y]=from.muzzle;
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
 c.shadowColor=color;c.shadowBlur=3*gameView.glow;
 if(t<.45)for(let n=0;n<8;n++){
  const angle=n*Math.PI/4,r=s*(1-t*2)*(n%2?2:4);
  beam(x,y,x+r*Math.cos(angle),y+r*Math.sin(angle),'#fff4cd',s*.69)
 }
 const tail=Math.min(t,.26);
 beam(X-dx*tail,Y-dy*tail,X,Y,color,s*.5);
 beam(X-dx*tail,Y-dy*tail,X,Y,'#fffbea',s*.22);c.restore()
}
function drawShots(view,fx){
 const {a,q,shots}=view;
 if(a.action==='shoot'&&q<.57)drawAim(view,fx);
 const startCharge=a.action==='cover_shot'?.31:.12;
 const charge=easeBattle((q-startCharge)/(shots[0]-startCharge));
 if(q<shots[0]&&charge>0)drawCharge(view,fx,charge);
 shots.forEach((start,k)=>drawProjectile(view,fx,start,k))
}
// Traînée derrière le bout du bâton, le long de sa vraie trajectoire.
function drawStaffSweep({a,q},{from}){
 const {plan,home}=a.staff,T=Staff.TIME,now=q*a.duration/1000,points=[];
 if(now<T.wound||now>T.end+.06)return;
 for(let i=0;i<=12;i++){
  const t=now-i*.011;if(t<T.wound-.02)break;
  const f=Staff.frame(plan,t,home),rig=Staff.solve(f.pose),inner=rig.main.map((v,k)=>v+rig.dir[k]*13);
  points.push([rig.tip,inner].map(p=>{const [x,y]=Rig.screen(p,f.angle);return [f.x+x*plan.size,f.y+y*plan.size]}))
 }
 c.save();c.shadowBlur=0;c.fillStyle='#e9f4ff';
 for(let i=1;i<points.length;i++){
  const [a0,b0]=points[i-1],[a1,b1]=points[i];c.globalAlpha=.42*(1-i/points.length);
  c.beginPath();c.moveTo(...a0);c.lineTo(...a1);c.lineTo(...b1);c.lineTo(...b0);c.fill()
 }
 c.restore()
}
function drawStaffSparks({a,q},{s,hitX,hitY}){
 const f=(q-a.impactAt)/(a.action==='staff_heavy'?.24:.15);
 if(f<0||f>=1)return;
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
function drawImpacts({a,q},{s,hitX,hitY}){
 a.impacts.forEach((at,index)=>{
  const f=(q-at)/(index===a.impacts.length-1?.16:.072);
  if(f<0||f>=1)return;
  const [ox,oy]=strikeOffset(index,a.impacts.length);
  const x=hitX+ox*s,y=hitY+oy*s;
  c.save();c.globalAlpha=1-f;
  BattleStage.light(c,x,y,13*s,'255,140,51',.86);
  c.shadowBlur=6*gameView.glow;c.shadowColor='#ffad3d';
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
// Souffle, étincelles et fumée quand un droïde explose.
function drawBlast({x,chest,size:s,death}){
 const t=death.t;if(t<0||t>.9)return;
 const f=clamp01(t/.3),y=chest;
 c.save();c.globalCompositeOperation='lighter';BattleStage.light(c,x,y,(12+22*f)*s,'255,170,72',1-f);c.restore();
 c.save();c.globalAlpha=1-f;c.strokeStyle='#ffe2a6';c.lineWidth=(3.4-2.6*f)*s;c.beginPath();c.arc(x,y,(5+20*f)*s,0,Math.PI*2);c.stroke();c.restore();
 for(let n=0;n<16;n++){
  const u=clamp01(t/(.3+(n%5)*.06)),angle=n*2.4,r=(4+(14+n%7*2)*Math.sqrt(u))*s,X=x+Math.cos(angle)*r,Y=y+Math.sin(angle)*r*.8+14*s*u*u;
  if(u<1){c.globalAlpha=1-u;beam(X,Y,X-Math.cos(angle)*2.4*s,Y-Math.sin(angle)*2*s,n%3?'#ffd27a':'#fff7dc',s*.5)}
 }
 for(let n=0;n<9;n++){
  const u=clamp01((t-.04)/.85),angle=n*.7+.4,r=(3+11*Math.sqrt(u))*s;
  c.globalAlpha=.34*Math.sin(Math.PI*Math.min(1,u*1.05));c.fillStyle=n%2?'#5b5157':'#7c6f6c';
  c.beginPath();c.arc(x+Math.cos(angle)*r,y-6*s*u+Math.sin(angle)*r*.6,(2.5+4*u)*s,0,Math.PI*2);c.fill()
 }
 c.globalAlpha=1
}
function drawOutcome({a,q,offensive,melee,w},{from,to,s}){
 const f=clamp01((q-a.impactAt)/(1-a.impactAt)),support=!offensive;
 c.globalAlpha=1-easeBattle((f-.72)/.28);
 c.shadowBlur=9*gameView.glow;c.shadowColor=support?'#48ffba':'#ff922b';
 if(support)for(let k=0;k<15;k++){
  const angle=k*2.4,r=s*(1+Math.sqrt(f)*(6+k%6));
  const X=to.x+Math.cos(angle)*r,Y=to.chest+Math.sin(angle)*r+(support?-9:9)*s*f*f;
  beam(X,Y,X+Math.cos(angle)*s,Y+Math.sin(angle)*s,support?'#88ffce':k%2?'#fffbdc':'#ffac34',s*.57)
 }
 const text=support?(CombatCore.actions[a.action].heals?'+'+a.healing:'Protégé'):a.hit?'−'+a.damage:a.coverHit?'Abri −'+a.absorbed:'Raté';
 const color=support?'#7df2b4':a.hit?'#ffb3a8':'#ffffff';
 // Beside an opponent, whose tag already sits above the head; above an ally, or when the attacker stands beside it.
 const beside=to.bot&&!melee,side=beside?to.x+(from.x<to.x?-24:24)*s:to.x,y=beside?to.chest-10*s-4*f*s:to.top-(6+4*f)*s;
 if(a.hit&&a.criticals){
  // Près d'un droïde, le cadre s'arrête au bord du corps : l'étiquette reste lisible.
  const way=beside?(from.x<to.x?-1:1):0;drawCritical(criticalLabel(a),text,to.x+way*11*s,beside?to.chest+2*s:y-6*s,f,w,way);return}
 drawChip(text,side,y,color,a.hit?'#ff8d80':support?'#4fbf8f':'#9fc4dc',w)
}
// Larger golden label, with a short pop on impact.
function drawCritical(label,text,x,y,f,w,way=0){
 const at=onScreen(x,y),[pen,density]=gameView.ink(c),pop=matchMedia('(prefers-reduced-motion: reduce)').matches?1:1+.35*(1-easeBattle(f/.18));
 pen.save();pen.setTransform(density,0,0,density,0,0);pen.shadowBlur=0;pen.textAlign='center';
 pen.font="600 30px 'IBM Plex Sans',system-ui,sans-serif";const big=pen.measureText(text).width;
 pen.font="600 16px 'Barlow Condensed',system-ui,sans-serif";const half=Math.max(big,pen.measureText(label).width)/2+14,H=31,cut=8;
 const X=Math.max(half+4,Math.min(w-half-4,at.x+way*half));
 pen.translate(X,clearOfTags(X,Math.max(H+6,at.y),half,H));pen.scale(pop,pop);
 pen.beginPath();for(const [u,v] of [[-half+cut,-H],[half-cut,-H],[half,-H+cut],[half,H-cut],[half-cut,H],[-half+cut,H],[-half,H-cut],[-half,-H+cut]])pen.lineTo(u,v);
 pen.closePath();pen.fillStyle='#1d1405f2';pen.fill();pen.strokeStyle='#ffcf6b';pen.shadowColor='#ffb62e';pen.shadowBlur=6*density;pen.lineWidth=2;pen.stroke();pen.shadowBlur=0;
 pen.fillStyle='#ffe3a3';pen.fillText(label.toUpperCase(),0,-11);
 pen.font="600 30px 'IBM Plex Sans',system-ui,sans-serif";pen.fillStyle='#ffc94d';pen.fillText(text,0,20);pen.restore()
}
// Small cut-corner label drawn over the scene.
function drawChip(text,x,y,color,edge,w){
 // Taille constante à l'écran, quel que soit le zoom de la caméra.
 const at=onScreen(x,y),[pen,density]=gameView.ink(c);({x,y}=at);
 pen.save();pen.setTransform(density,0,0,density,0,0);pen.shadowBlur=0;pen.font="600 17px 'IBM Plex Sans',system-ui,sans-serif";pen.textAlign='center';
 const half=pen.measureText(text).width/2+13,H=15,cut=6,X=Math.max(half+4,Math.min(w-half-4,x)),Y=clearOfTags(X,Math.max(H+4,y),half,H);
 pen.beginPath();
 for(const [u,v] of [[-half+cut,-H],[half-cut,-H],[half,-H+cut],[half,H-cut],[half-cut,H],[-half+cut,H],[-half,H-cut],[-half,-H+cut]])pen.lineTo(X+u,Y+v);
 pen.closePath();pen.fillStyle='#04152af2';pen.fill();pen.strokeStyle=edge;pen.lineWidth=1.5;pen.stroke();
 pen.fillStyle=color;pen.fillText(text,X,Y+6);pen.restore()
}
function drawEffects(view){
 const {a,q,offensive,melee,poses}=view,from=poses[a.actorId],to=poses[a.targetId],s=to.size;
 const barrier=combatView.barriers.get(a.targetId);
 if(a.coverHit&&barrier)
  a.blockAnchor=barrier.target;
 const contact=a.hit||a.coverHit;
 const offset=a.blockAnchor&&coverPoint(to,poses[a.blockAnchor]);
 const hitX=offset?to.x+offset.x:to.x,hitY=offset?to.y+offset.y-7*s:to.chest;
 const color=from.bot?'#ff5333':'#31edff';
 const fx={from,to,s,contact,hitX,hitY,color};
 c.lineCap='round';
 if(a.action==='grenade')drawGrenade(view,fx);
 else if(offensive&&!melee)drawShots(view,fx);
 if(melee&&a.staff)drawStaffSweep(view,fx);
 if(melee&&contact)drawStaffSparks(view,fx);
 if(offensive&&contact&&!melee)drawImpacts(view,fx);
 if(a.hitApplied&&!CombatCore.actions[a.action].self)drawOutcome(view,fx)
}
