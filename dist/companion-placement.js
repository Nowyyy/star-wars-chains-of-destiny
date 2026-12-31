/* Select a clear route from the player to a position beside them. */
(function(root){
 'use strict';
 function findPosition(player,npc,isClear){
  const away=Math.atan2(player.y-npc.y,player.x-npc.x),candidates=[];
  for(const distance of [5,6,7,8])for(let i=0;i<16;i++){
   const angle=away+i*Math.PI/8,x=player.x+Math.cos(angle)*distance,y=player.y+Math.sin(angle)*distance;
   if(!isClear(x,y))continue;
   let clear=true;for(let j=1;j<=20;j++){const t=j/20;if(!isClear(player.x+(x-player.x)*t,player.y+(y-player.y)*t)){clear=false;break}}
   if(!clear)continue;
   const margin=[[.8,0],[-.8,0],[0,.8],[0,-.8]].every(([dx,dy])=>isClear(x+dx,y+dy));
   candidates.push({x,y,margin,score:distance+Math.abs(Math.hypot(x-npc.x,y-npc.y)-8)*.16});
  }
  candidates.sort((a,b)=>Number(b.margin)-Number(a.margin)||a.score-b.score);
  const target=candidates[0];if(!target)return null;
  return {x:target.x,y:target.y,heading:Math.atan2(npc.x-target.x,npc.y-target.y)};
 }
 function fraction(motion,now){
  const t=Math.max(0,Math.min(1,(now-motion.started)/550)),ease=t*t*(3-2*t);
  return motion.phase==='return'?(motion.from??1)*(1-ease):ease;
 }
 root.CompanionPlacement={findPosition,fraction};if(typeof module!=='undefined')module.exports=root.CompanionPlacement;
})(typeof globalThis!=='undefined'?globalThis:this);
