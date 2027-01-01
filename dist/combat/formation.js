// Effectifs, placement au sol et orientation des combattants.
function buildRoster(cfg,team){
 let units;
 if(typeof team!=='object'||!team){
  units=[...cfg.units,...(team?cfg.reinforcements:[]),...(team==='flank'?cfg.flankers:[])]
 }else{
  if(![team.players,team.enemies].every(n=>Number.isInteger(n)&&n>=1&&n<=4))throw Error("Effectifs hors limites");
  const list=[...cfg.units,...cfg.reinforcements,...(cfg.allies||[]),...cfg.flankers];units=[];
  for(const side of ['player','enemy']){
   const pool=list.filter(u=>u.side===side),count=side==='player'?team.players:team.enemies;
   for(let i=0;i<count;i++)units.push({...pool[Math.min(i,pool.length-1)],id:pool[i]?.id??side+i,name:pool[i]?.name??'Allié '+(i+1)})
  }
 }
 // Plusieurs droïdes se distinguent par une lettre.
 const foes=units.filter(u=>u.side==='enemy');
 return units.map(u=>u.side==='enemy'&&foes.length>1?{...u,name:'Droïde '+'ABCD'[foes.indexOf(u)]}:u)
}
const clamp01=n=>Math.min(1,Math.max(0,n));
const easeBattle=n=>{const t=clamp01(n);return t*t*(3-2*t)};
// Coordinates are rolled once, then projected again on viewport changes.
function formation(units,random=Math.random,layout='auto'){
 const enemies=units.filter(u=>u.side==='enemy').length,players=units.length-enemies;
 const ring=enemies>=3&&layout!=='line',slots={};
 const flip=random()<.5?-1:1,shift=Math.floor(random()*enemies);
 const slope=flip*(.025+random()*(units.length===2?.21:.067));
 let ally=0,enemy=0;
 for(const u of units){
  const bot=u.side==='enemy',back=bot?enemy++:ally++,count=bot?enemies:players;
  let laneX,laneY,rest;const sign=bot?-1:1;
  if(ring&&bot){
   const angle=(back+shift)*2*Math.PI/count;
   laneX=.5-.41*Math.sin(angle);laneY=.626-.207*Math.cos(angle);
   rest=Math.atan2(.5-laneX,(.626-laneY)*1.94)
  }else if(ring){
   const angle=(back*2*Math.PI/count+.22)*flip;
   laneX=.5+(count===1?0:count===2?.138:.19)*Math.cos(angle);
   laneY=.626+(count===1?0:count===2?.12:.092)*Math.sin(angle);
   rest=Math.atan2(Math.cos(angle),Math.sin(angle))
  }else{
   // À partir de trois, deux colonnes en quinconce : chacun garde sa place et son étiquette.
   const rows=Math.min(2,count),cols=Math.ceil(count/rows),col=Math.floor(back/rows);
   const inCol=Math.min(rows,count-col*rows),row=back%rows-(inCol-1)/2;
   laneX=(bot?.792:.208)+sign*(col-(cols-1)/2)*.185;
   laneY=count>2?.66+row*.33+(count===4?(col?.05:-.05):0):.651+flip*row*.284-sign*slope/2;
  }
  slots[u.id]={laneX:laneX+(random()-.5)*.008,laneY:laneY+(random()-.5)*.01,
   bot,back,ring,sign:ring?(laneX>.5?-1:1)*(bot?1:-1):sign,rest}
 }
 return slots
}
function combatScale(w,h,slots){
 const all=Object.values(slots),enemies=all.filter(u=>u.bot).length,players=all.length-enemies;
 if(all[0].ring)return Math.min(w/242,h/247)/Math.max(1,players/3.3,enemies/5);
 const count=Math.max(enemies,players),d=count===1?[134,142]:count===2?[163,195]:count===3?[200,259]:[257,280];
 return Math.min(w/d[0],h/d[1])
}
// Keep a world-space gaze independent of camera position and drawing order.
function watchOpponent(unit,units,slots,look,now,opening){
 const slot=slots[unit.id];
 let state=look.get(unit.id);
 const depth=slot.ring?1.94:1.45;
 if(unit.hp){
  let nearest=null,best=Infinity;
  for(const other of units){
   if(!other.hp||other.side===unit.side)continue;
   const dest=slots[other.id];
   const dist=Math.hypot(dest.laneX-slot.laneX,(dest.laneY-slot.laneY)*depth);
   if(dist<best){nearest=other.id;best=dist}
  }
  if(nearest!=null&&nearest!==state?.target){
   state={target:nearest,start:now,from:state?.angle};
   look.set(unit.id,state)
  }
 }
 if(!state)return slot.rest??slot.sign*Math.PI/2;
 const target=slots[state.target];
 const ratio=depth+(1.94-depth)*(opening?.blend||0);
 const desired=Math.atan2(target.laneX-slot.laneX,(target.laneY-slot.laneY)*ratio);
 const from=state.from??desired;
 state.angle=from+Math.atan2(Math.sin(desired-from),Math.cos(desired-from))*easeBattle((now-state.start)/340);
 return state.angle
}
function viewHeading(angle,point,opening,width){
 // Off-axis perspective changes which side of a model the camera sees.
 const parallax=opening?.street?Math.atan((point.x/width-.5)*.78/.94)*opening.blend:0;
 return angle+(opening?.angle??opening?.yaw??0)+parallax
}
function battleHeading(slot,target,progress){
 const rest=slot.rest??slot.sign*(slot.bot?.77:1);
 if(!target||!progress)return rest;
 // Recover ground depth from the projected lanes, independently of screen ratio.
 const facing=Math.atan2(target.laneX-slot.laneX,(target.laneY-slot.laneY)*(slot.ring?1.94:1.45));
 return rest+Math.atan2(Math.sin(facing-rest),Math.cos(facing-rest))*Math.round(progress*24)/24;
}
