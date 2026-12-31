'use strict';
// Déplacements, collisions du quai et conversations avec ses habitants.
function held(key){return !!(keys[key]||padKeys[key])}
function roomFacing(angle){return Math.atan2(Math.sin(angle)*Math.sin(.34),Math.cos(angle))}
function inHouse(){return zone==='home'||zone==='upstairs'}
function movementHeading(dx,dy){
 return inHouse()?ZoneTransitions.roomMotion(dx,dy,zone).heading:Math.atan2(dx,dy)
}
function faceDirection(k){const d={u:[0,-1],d:[0,1],l:[-1,0],r:[1,0]}[k];if(d)heading=movementHeading(...d)}
function free(x,y){
 const lamps=[[14,60,2.5],[86,60,2.5],[14,89,2.5],[86,89,2.5],[42,47,2.4],[58,47,2.4],[42,94,2.4],[58,94,2.4]];
 const crates=[[52,92.5,3.8,2.8]],terminals=[[87,73,2.2,3.4]];
 const people=locals||[];
 return x>=15&&x<=85&&y>=49&&y<=91&&Math.hypot(x-62,y-59)>=5&&
   !people.some(n=>Math.hypot(x-n.x,y-n.y)<5.3)&&
   !crates.some(([u,v,w,h])=>Math.abs(x-u)<w&&Math.abs(y-v)<h)&&
   !terminals.some(([u,v,w,h])=>Math.abs(x-u)<w&&Math.abs(y-v)<h)&&
   !lamps.some(([u,v,r])=>Math.hypot(x-u,y-v)<r)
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
function route(destination,onArrival,radius=9){
 let todo=[[s.x,s.y,null]],seen=new Set();
 for(let i=0;i<todo.length;i++){
 let n=todo[i],[x,y]=n,[u,v]=destination;
 if(Math.hypot(x-u,y-v)<radius){
 let path=[];while(n[2]){path.push(n);n=n[2]}goal={path,onArrival};return}
 for(let [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
 let k=Math.round(x+a)+','+Math.round(y+b);
 if(!seen.has(k)&&free(x+a,y+b)&&free(x+a/2,y+b/2)){seen.add(k);todo.push([x+a,y+b,n])}
 }
 }
}
function move(dt){
 if(scene!=='walk'||paused||transition)return;
 if(zone==='corridor'||zone==='residential'||zone==='mine'||zone==='home'||zone==='upstairs'){
  const dx=+held('r')-held('l'),dy=+held('d')-held('u');
  const mag=Math.hypot(dx,dy)||1, speed=132;
  walking=!!(dx||dy); if(walking) heading=movementHeading(dx,dy);
  if(zone==='corridor'){
   const step=ZoneTransitions.alleyStep(corridorX,corridorY,dx/mag*speed*dt*(900/850)/ZoneTransitions.alleyScale,dy/mag*.25*dt);
   corridorX=step.x;corridorY=step.y;
   if(step.to){changeZone(step.to);return}
  }else if(zone==='mine'){
   corridorX=Math.max(0,Math.min(850,corridorX+dx/mag*speed*dt));
   corridorY=Math.max(.67,Math.min(.89,corridorY+dy/mag*.25*dt));
   if(corridorX<120&&corridorY<=.70&&dy<0){changeZone('corridor');return}
  }else if(inHouse()){
   const motion=ZoneTransitions.roomMotion(dx,dy,zone);
   const walk=zone==='home'?ZoneTransitions.homeStep:ZoneTransitions.upstairsStep;
   const step=walk(corridorX,corridorY,motion.x*dt/mag,motion.y*dt/mag,dy);
   corridorX=step.x;corridorY=step.y;
   if(step.descend){changeZone('home');return}
   if(step.to==='upstairs'){if(s.morning===0){flash('Mange avant de monter.');return}changeZone('upstairs');return}
   if(step.to==='residential'){if(Number.isInteger(s.morning)&&s.morning<2){flash(s.morning===0?'Mange avant de sortir.':'Récupère ta tenue à l’étage.');return}changeZone('residential');return}
  }else{
   const step=ZoneTransitions.streetStep(corridorX,corridorY,dx/mag*speed*dt*(900/850)/ZoneTransitions.streetScale,dy/mag*.25*dt);
   corridorX=step.x;corridorY=step.y;
   if(step.to){changeZone(step.to);return}
  }
  return
 }
 if(goal?.path){
 let budget=dt*14;
 while(goal.path.length&&budget>0){
 let [x,y]=goal.path.at(-1),d=Math.hypot(x-s.x,y-s.y);
 if(d<=budget){s.x=x;s.y=y;goal.path.pop();budget-=d}
 else{s.x+=(x-s.x)*budget/d;s.y+=(y-s.y)*budget/d;break}
 }
 walking=true;if(!goal.path.length){const arrive=goal.onArrival;stop();arrive()}return
 }
 let dx=+held('r')-held('l'),dy=+held('d')-held('u');
 if(goal){dx=goal[0]-s.x;dy=goal[1]-s.y;if(Math.hypot(dx,dy)<1){stop();return}}
 let l=Math.hypot(dx,dy);
 const step=Math.min(dt,.05),accel=76,targetX=l?dx/l*14:0,targetY=l?dy/l*14:0;
 const approach=(current,target)=>current+Math.max(-accel*step,Math.min(accel*step,target-current));
 velocity.x=approach(velocity.x,targetX);velocity.y=approach(velocity.y,targetY);
 walking=l>0||Math.hypot(velocity.x,velocity.y)>.15;
 if(!walking)return;
 let x=s.x+velocity.x*step,y=s.y+velocity.y*step;
 if(y<49 && x>44 && x<56 && dy<0){changeZone('corridor');return}
 if(!free(x,y)){if(free(x,s.y))y=s.y;else if(free(s.x,y))x=s.x;else{stop();return}}
 s.x=x;s.y=y;
}
