/* Attente et marche hors combat, sur le squelette de combat/rig.js. Calcul pur ; une mémoire par personnage, temps en secondes. */
(function(root){
 'use strict';
 const Rig=root.Rig||require('../combat/rig.js');
 const {clamp,mix,smooth,blend,turnTo}=Rig,TAU=Math.PI*2,B=Rig.BODIES.walker,LEG=(B.thigh+B.shin)*B.reach-.02,PITCH=.34;
 // Inclinaison de la caméra : celle du lieu, relue à chaque appel.
 let SP=Math.sin(PITCH),CP=Math.cos(PITCH);
 const bell=u=>Math.sin(Math.PI*clamp(u)),lag=(rate,dt)=>1-Math.exp(-rate*dt);
 const REST={L:{x:2.35,z:.9,yaw:.14},R:{x:-2.35,z:-.5,yaw:-.16}},SIDE={L:1,R:-1};
 // Gestes d'attente, jamais deux fois le même de suite : durée en secondes.
 const GESTURES={regard:4.6,sac:3.6,nuque:3.4,appui:4.2},PAUSE=[5,10];
 const noise=n=>{const v=Math.sin(n*91.7+4.3)*43758.5453;return v-Math.floor(v)};
 const place=(x,z,a)=>{const c=Math.cos(a),s=Math.sin(a),d=z*c-x*s;return {ox:x*c+z*s,oy:d*SP,d}};
 const create=()=>({feet:null});
 function reset(m,o){
  Object.assign(m,{x:o.x,y:o.y,time:o.time,angle:o.heading,speed:0,run:0,phase:0,ex:0,ey:1,moving:false,still:0,turn:0,gesture:null,next:PAUSE[0]+noise(o.time+1)*3,count:0,last:null,feet:{}});
  for(const k of ['L','R'])m.feet[k]=ground(o,place(REST[k].x,REST[k].z,o.heading),o.heading+REST[k].yaw)
 }
 // Pied posé : un point fixe du décor.
 const ground=(o,rel,world)=>({down:true,X:o.x+rel.ox*o.scale,Y:o.y+rel.oy*o.scale,d:rel.d,world});
 // Profondeur réelle d'un pas vu en raccourci : entière vers le haut ou le bas, réduite en diagonale pour que les pieds suivent le corps.
 const depth=m=>m.ey*mix(1,1/SP,m.ey**4);
 // Pied posé, vu du corps : sa profondeur suit l'avancée depuis la pose.
 function relative(f,o,m){
  if(!f.down)return f.rel;
  return {ox:(f.X-o.x)/o.scale,oy:(f.Y-o.y)/o.scale,d:f.d}
 }
 // Portée de l'appui et longueur d'un pas : plus l'allure est vive, plus le pas s'allonge ; plus court vers le haut ou le bas de l'écran.
 const shape=m=>{const v=Math.abs(m.ey),half=4.3*(1-.5*Math.abs(m.ex*m.ey))/Math.hypot(m.ex,m.ey/SP);return {half,step:Math.max(1.96*half,m.speed*mix(.25,.19,v))}};
 /* o : x, y (dans le décor), scale, heading, moving, time, pitch, calm (sans mouvement d'attente). */
 function update(m,o){
  SP=Math.sin(o.pitch??PITCH);CP=Math.cos(o.pitch??PITCH);
  const gap=m.feet?Math.hypot(o.x-m.x,o.y-m.y)/o.scale:0;
  // Replacé d'un coup (bord de zone, obstacle) : ce n'est pas un pas, l'animation repart d'ici.
  if(m.feet&&gap>2+90*Math.max(0,o.time-m.time)){const {angle}=m;reset(m,o);m.angle=angle}
  else if(!m.feet||o.time-m.time>.6||o.time<m.time)reset(m,o);
  else if(m.held&&o.time-m.time<.003)return m.held;
  const dt=Math.max(0,Math.min(.1,o.time-m.time)),dx=(o.x-m.x)/o.scale,dy=(o.y-m.y)/o.scale,far=Math.hypot(dx,dy);
  Object.assign(m,{x:o.x,y:o.y,time:o.time});
  // Demi-tour vif, mais jamais instantané.
  const left=()=>Math.atan2(Math.sin(o.heading-m.angle),Math.cos(o.heading-m.angle));
  m.angle+=clamp(left()*lag(15,dt),-14*dt,14*dt);m.turn=mix(m.turn,clamp(left(),-1,1),lag(10,dt));
  const going=o.moving&&far>1e-4,speed=dt?Math.min(80,far/dt):0;
  // Au départ, la cadence est tout de suite celle de la marche : pas de premier pas précipité.
  if(dt)m.speed=going&&!m.moving?Math.max(m.speed,speed):mix(m.speed,going?speed:0,lag(going?12:16,dt));
  m.run=mix(m.run,going?clamp(speed/60):0,lag(going?7:10,dt));
  if(going){const k=m.moving?lag(18,dt):1;m.ex=mix(m.ex,dx/far,k);m.ey=mix(m.ey,dy/far,k);const l=Math.hypot(m.ex,m.ey)||1;m.ex/=l;m.ey/=l;
   // Le corps avance, le pied posé reste.
   for(const k of ['L','R'])if(m.feet[k].down)m.feet[k].d-=dy*mix(1,1/SP,m.ey**4)
  }
  const {half,step}=shape(m),duty=half/step;
  if(going&&!m.moving){
   // Départ : le pied le plus en arrière part le premier ; l'autre quittera le sol une fois la jambe tendue derrière.
   const along=k=>{const r=relative(m.feet[k],o,m);return r.ox*m.ex+r.oy*m.ey},front=along('L')<along('R')?'R':'L',done=duty*clamp((half-along(front))/(2*half));m.phase=2*done+(front==='R'?1:0)
  }
  m.moving=going;
  if(going){m.phase+=far/step;m.still=0;m.gesture=null;stride(m,o,half,duty,far/step)}
  else if(dt){m.still+=dt;settle(m,o,dt)}
  idle(m,o,dt);
  // Le balancement change de cadence en douceur quand la direction change.
  m.duty=going&&m.duty!==undefined&&m.run>.1?mix(m.duty,duty,lag(7,dt)):duty;
  return m.held=pose(m,o,m.duty)
 }
 const share=(m,k)=>{const v=m.phase/2+(k==='R'?.5:0);return v-Math.floor(v)};
 // Pied posé : talon d'abord, puis à plat, puis le talon se lève. « along » : avance du pied sur le corps, de 1 à -1.
 const walking=m=>smooth(m.run*2.8);
 const roll=(along,run)=>{const heel=smooth((along-.45)/.55)*run,toe=smooth((-along-.3)/.7)*run;return {lift:.28*heel+.6*toe,pitch:.62*toe-.3*heel}};
 function stride(m,o,half,duty,moved){
  for(const k of ['L','R']){
   let f=m.feet[k];const at=share(m,k),lane=place(SIDE[k]*mix(2,1.55,m.run),0,m.angle),land={ox:lane.ox+m.ex*half,oy:lane.oy+m.ey*half,d:lane.d+half*depth(m)};
   const from=relative(f,o,m),along=(from.ox*m.ex+from.oy*m.ey)/half;
   // Il part du sol, d'un petit pas de repos interrompu ou d'un pas de rattrapage.
   const leave=extra=>{const held=f.down?roll(clamp(along,-1,1),walking(m)):{lift:f.lift||0,pitch:f.pitch||0};f=m.feet[k]={down:false,from,yaw:f.world,start:at,high0:held.lift+(f.up||0),tip0:held.pitch,...extra}};
   const swing=u=>{
    const e=smooth(u),fall=roll(1,walking(m));
    f.rel={ox:mix(f.from.ox,land.ox,e),oy:mix(f.from.oy,land.oy,e),d:mix(f.from.d,land.d,e)};
    f.lift=(.8+.9*m.run)*(1-.35*m.ey*m.ey)*bell(u**.62)+mix(f.high0,fall.lift,e);f.pitch=mix(f.tip0,fall.pitch,smooth(u/.9))+.3*m.run*bell(u/.6);f.world=turnTo(f.yaw,m.angle+.06*SIDE[k],e);f.timer=null
   };
   if(at<duty){
    // Après un virage brusque, un pied resté trop loin fait un pas de rattrapage.
    if(f.down&&(along<-1.15||f.up>.5))leave({early:0});
    if(f.early!==undefined){f.early+=moved/.6;swing(clamp(f.early))}
    if(!f.down&&!(f.early<1))m.feet[k]=ground(o,f.rel,m.angle+.06*SIDE[k])
   }else{
    if(f.down||f.timer!=null||f.early!==undefined)leave();
    swing(clamp((at-f.start)/Math.max(.05,1-f.start)))
   }
  }
 }
 // À l'arrêt : le pied en l'air se pose, puis chacun reprend sa place d'un petit pas.
 function settle(m,o,dt){
  const busy=k=>!m.feet[k].down;
  for(const k of ['R','L']){
   const f=m.feet[k],home=place(REST[k].x,REST[k].z,m.angle),face=m.angle+REST[k].yaw;
   if(f.down){
    const r=relative(f,o,m),off=Math.hypot(r.ox-home.ox,(r.oy-home.oy)*1.6),twist=Math.abs(Math.atan2(Math.sin(face-f.world),Math.cos(face-f.world)));
    const loose=Math.abs(m.turn)>.02?[1.6,.5]:[.35,.08];
    if((off>loose[0]||twist>loose[1])&&!busy(k==='R'?'L':'R'))m.feet[k]={down:false,from:r,yaw:f.world,world:f.world,rel:r,timer:0,span:.17,lift:0,pitch:0,high:Math.min(1.5,.35+off*.35)};
    continue
   }
   if(f.timer==null)Object.assign(f,{timer:0,span:.14,from:f.rel,yaw:f.world,high:0,drop:(f.lift||0)+(f.up||0),tip:f.pitch||0});
   f.timer+=dt;const u=clamp(f.timer/f.span),e=smooth(u);
   f.rel={ox:mix(f.from.ox,home.ox,e),oy:mix(f.from.oy,home.oy,e),d:mix(f.from.d,home.d,e)};f.world=turnTo(f.yaw,face,e);
   f.lift=f.high*bell(u)+(f.drop||0)*(1-e);f.pitch=(f.tip||0)*(1-e);
   if(u>=1)m.feet[k]=ground(o,home,face)
  }
 }
 function idle(m,o,dt){
  if(o.calm||m.moving){if(m.moving)m.next=Math.max(m.next,0);return}
  if(m.gesture){m.gesture.t+=dt;if(m.gesture.t>=GESTURES[m.gesture.name]){m.last=m.gesture.name;m.gesture=null;m.next=m.still+mix(...PAUSE,noise(++m.count*3.1))}}
  else if(m.still<.05)m.next=mix(...PAUSE,noise(++m.count*7.7));
  else if(m.still>=m.next){const names=Object.keys(GESTURES).filter(n=>n!==m.last);m.gesture={name:names[Math.floor(noise(++m.count*5.3)*names.length)%names.length],t:0}}
 }
 const during=(t,from,to,rise=.5,fall=.6)=>smooth((t-from)/rise)*(1-smooth((t-to)/fall));
 // Hauteur du bassin : une oscillation régulière, assez basse pour que la jambe atteigne le sol quand le pied se pose.
 function ride(m,duty){
  const {half}=shape(m),q=Math.abs(depth(m)),v=Math.abs(m.ey),down=half*(v-q*SP)/CP,reach=Math.sqrt(LEG*LEG-(half*m.ex)**2-(half*q)**2),contact=B.ankle+reach-Math.max(0,down)+.34+.12*v-.15*Math.abs(m.ex*m.ey)-B.hip[1],swing=1-Math.cos(TAU*duty),size=clamp((.24-contact)/swing,.1,.3);
  return {size,middle:Math.min(.24,contact+size*swing)-size}
 }
 function pose(m,o,duty){
  const run=m.run,t=o.time,life=o.calm?0:1,rest=(1-smooth(run*2.2)),quiet=rest*life;
  // Le bassin descend à l'appui et monte entre deux pas ; il tourne avec la jambe qui avance, le buste à l'inverse. « twist » : 1 quand la jambe gauche est devant.
  const beat=m.phase-duty,twist=-Math.sin(Math.PI*beat),sway=ride(m,duty),height=mix(.3,sway.middle+sway.size*Math.cos(TAU*beat),walking(m));
  const breath=quiet*Math.sin(t*TAU/3.6),shift=quiet*Math.sin(t*TAU/8.7);
  const p={body:'walker',weapon:'gun',hip:[.45*shift,height-.08*Math.abs(shift),.15*run],hipYaw:-.2*twist*run+.03*shift,chestYaw:.2*twist*run-.05*shift,lean:.055*run+.012*Math.sin(t*1.1)*quiet,
   headYaw:clamp(m.turn*.55,-.5,.5),nod:-.03*run+.018*breath,breath:.26*breath,main:[-4,14,4],dir:[0,0,1],elbow:[mix(.5,.28,run),-.45,-1],kneeY:0};
  const hands={};
  for(const k of ['L','R']){
   const side=SIDE[k],swing=-side*twist*1.08*smooth(run*1.35);
   // Bras presque tendus, qui balancent depuis l'épaule à l'opposé des jambes ; le coude plie à peine vers l'avant.
   const angle=.56*swing+.07,long=9.22-.5*Math.max(0,swing);
   hands[k]=[side*(6.25-.35*Math.max(0,swing)),18.9-long*Math.cos(angle)+.15*breath,long*Math.sin(angle)+.2*shift*side]
  }
  const g=quiet&&m.gesture;
  if(g){
   const s=g.t,reach=(k,point,w)=>{hands[k]=blend(hands[k],point,w*quiet)};
   if(g.name==='regard'){const look=.62*during(s,.2,1.6,.6,.7)-.55*during(s,2.3,3.7,.7,.7);p.headYaw+=look*quiet;p.chestYaw+=.16*look*quiet;p.nod-=.05*during(s,.2,3.7)*quiet}
   if(g.name==='sac'){const w=during(s,.1,2.6,.55,.7),tug=bell((s-1.1)/.5)+bell((s-1.9)/.5);for(const k of ['L','R'])reach(k,[SIDE[k]*3.2,17.4+.9*tug,5.2],w);p.breath+=.35*tug*quiet;p.lean+=.04*tug*quiet}
   if(g.name==='nuque'){const w=during(s,.1,2.3,.6,.7);reach('R',[-5.9,24.6+.35*Math.sin(s*9)*w,-2.6],w);p.nod+=.15*w*quiet;p.headYaw+=.14*w*quiet}
   if(g.name==='appui'){const w=during(s,.1,3.2,.8,.8);p.hip[0]+=.95*w*quiet;p.hip[1]-=.16*w*quiet;p.hipYaw+=.13*w*quiet;p.chestYaw-=.1*w*quiet;reach('L',[6.1,12.3,-.6],w)}
  }
  p.loose={};for(const k of ['L','R'])p.loose[k]={w:1,body:hands[k]};
  // Pieds : position à l'écran imposée par l'appui, ramenée dans le repère du corps.
  p.feet={};const c=Math.cos(m.angle),s=Math.sin(m.angle);
  for(const k of ['L','R']){
   const f=m.feet[k],r=relative(f,o,m),d=r.d,flat=f.down&&m.moving?roll(clamp((r.ox*m.ex+r.oy*m.ey)/shape(m).half,-1,1),walking(m)):{lift:f.lift||0,pitch:f.pitch||0};
   p.feet[k]={x:r.ox*c-d*s,z:r.ox*s+d*c,y:(d*SP-r.oy)/CP+flat.lift,yaw:f.world-m.angle,pitch:flat.pitch,planted:f.down};
   // Un pied trop loin se décolle : il ne tire jamais le corps vers le bas.
   {const q=p.feet[k],flatY=q.y,out=Math.hypot(q.x-SIDE[k]*B.hip[0],q.z-p.hip[2]-.5);q.y=Math.max(q.y,B.hip[1]+p.hip[1]-B.ankle-Math.sqrt(Math.max(0,LEG*LEG-out*out)));f.up=q.y-flatY}
  }
  return p
 }
 root.Gait={create,update,GESTURES,PITCH};if(typeof module!=='undefined')module.exports=root.Gait;
})(typeof globalThis!=='undefined'?globalThis:this);
