'use strict';
// Déplacements, collisions du quai et conversations avec ses habitants.
function held(key){return !!(keys[key]||padKeys[key])}
function roomFacing(angle){return Math.atan2(Math.sin(angle)*Math.sin(.34),Math.cos(angle))}
function inHouse(){return zone==='home'||zone==='upstairs'}
function movementHeading(dx,dy){
 return inHouse()?ZoneTransitions.roomMotion(dx,dy,zone).heading:Math.atan2(dx,dy)
}
function faceDirection(k){const d={u:[0,-1],d:[0,1],l:[-1,0],r:[1,0]}[k];if(d)heading=movementHeading(...d)}
// Port lamp posts: position and collision radius.
const LAMPS=[[14,60,2.5],[86,60,2.5],[14,89,2.5],[86,89,2.5],[42,47,2.4],[58,47,2.4],[42,94,2.4],[58,94,2.4]];
// Crate and terminal: centre, half width and half height.
const OBSTACLES=[[52,92.5,3.8,2.8],[87,73,2.2,3.4]];
function free(x,y){
 return x>=15&&x<=85&&y>=49&&y<=91&&
   !locals.some(n=>Math.hypot(x-n.x,y-n.y)<5.3)&&
   !OBSTACLES.some(([u,v,w,h])=>Math.abs(x-u)<w&&Math.abs(y-v)<h)&&
   !LAMPS.some(([u,v,r])=>Math.hypot(x-u,y-v)<r)
}
const locals=[
 {x:62,y:59,id:1,name:'Mara',face:1,lines:['quai.mara.cle','quai.mara.dortoir']},
 {x:25,y:54,id:5,name:'Venn',face:2,lines:['quai.venn.horloge','quai.venn.bureau']},
 {x:53,y:71,id:4,name:'CT-4092',face:3,lines:['quai.six.surveillance','quai.six.surnom']}
];
const visits=new Map();
let aurekDialogue=null;
function talk(n){
 if(zone!=='port')return;
 if(Math.hypot(s.x-n.x,s.y-n.y)>=7)return route([n.x,n.y],()=>talk(n),7);
 const index=(visits.get(n)||0)%n.lines.length;
 visits.set(n,index+1);
 const target=(!FREE_EXPLORE||simulationTeam.get().includeAurek)?CompanionPlacement.findPosition({x:s.x,y:s.y},n,free):null;
 aurekDialogue=target?{started:performance.now(),target,phase:'enter'}:null;
 return playDialogue(n.lines[index],{actor:n.face,helmet:n.id===4});
}
// Breadth-first path to a destination, then run the arrival callback.
function route(destination,onArrival,radius=9){
 const [u,v]=destination,todo=[[s.x,s.y,null]],seen=new Set();
 for(let i=0;i<todo.length;i++){
  let n=todo[i];const [x,y]=n;
  if(Math.hypot(x-u,y-v)<radius){
   const path=[];while(n[2]){path.push(n);n=n[2]}
   goal={path,onArrival};return
  }
  for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const k=Math.round(x+a)+','+Math.round(y+b);
   if(!seen.has(k)&&free(x+a,y+b)&&free(x+a/2,y+b/2)){seen.add(k);todo.push([x+a,y+b,n])}
  }
 }
}
function move(dt){
 if(scene!=='walk'||paused||transition)return;
 if(zone==='port'){if(goal?.path)followPath(dt);else walkPort(dt);return}
 const dx=+held('r')-held('l'),dy=+held('d')-held('u');
 walking=!!(dx||dy);if(walking)heading=movementHeading(dx,dy);
 if(inHouse())walkHouse(dx,dy,dt);else walkStreet(dx,dy,dt)
}
function walkHouse(dx,dy,dt){
 const motion=ZoneTransitions.roomMotion(dx,dy,zone),mag=Math.hypot(dx,dy)||1;
 const walk=zone==='home'?ZoneTransitions.homeStep:ZoneTransitions.upstairsStep;
 const step=walk(corridorX,corridorY,motion.x*dt/mag,motion.y*dt/mag,dy);
 corridorX=step.x;corridorY=step.y;
 if(step.descend)changeZone('home');
 else if(step.to==='upstairs'&&s.morning===0)flash('Mange avant de monter.');
 else if(step.to==='residential'&&Number.isInteger(s.morning)&&s.morning<2)flash(s.morning===0?'Mange avant de sortir.':'Récupère ta tenue à l’étage.');
 else if(step.to)changeZone(step.to)
}
// Alley, street and mine share a horizontal axis from 0 to 850 and a depth from 0 to 1.
function walkStreet(dx,dy,dt){
 const mag=Math.hypot(dx,dy)||1,across=dx/mag*132*dt,deep=dy/mag*.25*dt;
 if(zone==='mine'){
  corridorX=Math.max(0,Math.min(850,corridorX+across));
  corridorY=Math.max(.67,Math.min(.89,corridorY+deep));
  if(corridorX<120&&corridorY<=.70&&dy<0)changeZone('corridor');
  return
 }
 const [walk,scale]=zone==='corridor'?[ZoneTransitions.alleyStep,ZoneTransitions.alleyScale]:[ZoneTransitions.streetStep,ZoneTransitions.streetScale];
 const step=walk(corridorX,corridorY,across*(900/850)/scale,deep);
 corridorX=step.x;corridorY=step.y;
 if(step.to)changeZone(step.to)
}
function followPath(dt){
 let budget=dt*14;
 while(goal.path.length&&budget>0){
  const [x,y]=goal.path.at(-1),d=Math.hypot(x-s.x,y-s.y);
  if(d<=budget){s.x=x;s.y=y;goal.path.pop();budget-=d}
  else{s.x+=(x-s.x)*budget/d;s.y+=(y-s.y)*budget/d;break}
 }
 walking=true;
 if(!goal.path.length){const arrive=goal.onArrival;stop();arrive()}
}
function walkPort(dt){
 let dx=+held('r')-held('l'),dy=+held('d')-held('u');
 if(goal){dx=goal[0]-s.x;dy=goal[1]-s.y;if(Math.hypot(dx,dy)<1){stop();return}}
 const l=Math.hypot(dx,dy);
 const step=Math.min(dt,.05),accel=76,targetX=l?dx/l*14:0,targetY=l?dy/l*14:0;
 const approach=(current,target)=>current+Math.max(-accel*step,Math.min(accel*step,target-current));
 velocity.x=approach(velocity.x,targetX);velocity.y=approach(velocity.y,targetY);
 walking=l>0||Math.hypot(velocity.x,velocity.y)>.15;
 if(!walking)return;
 let x=s.x+velocity.x*step,y=s.y+velocity.y*step;
 if(y<49 && x>44 && x<56 && dy<0){changeZone('corridor');return}
 // Slide along an obstacle when only one axis is blocked.
 if(!free(x,y)){if(free(x,s.y))y=s.y;else if(free(s.x,y))x=s.x;else{stop();return}}
 s.x=x;s.y=y;
}
