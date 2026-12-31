'use strict';
const $=s=>document.querySelector(s), panel=$('#panel'),canvas=$('canvas'),c=canvas.getContext('2d');
// Temporary mechanics-only session; the future prologue starts separately.
const FREE_EXPLORE=true;
const fresh=()=>({x:39,y:78,credits:0,morning:2,gender:'garcon'});
let s=fresh(),scene='walk',keys={},padKeys={},padPointer=null,goal=null,walking=false,velocity={x:0,y:0},locked=false,paused=false,clock=0,stamp=0;
let zone='port', corridorX=100, corridorY=.80, transition=null;
// Les libellés éditables sont chargés séparément des règles de jeu.
let donneesMonde=null;
function libelle(section,cle,repli){const value=donneesMonde?.[section]?.[cle];return typeof value==='string'&&value.trim()?value:repli}
function planeteCourante(){const m=donneesMonde;return m?.planetes?.[m.planete_active]||null}
function appliquerDonneesMonde(data){
 if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('Données du monde invalides');
 donneesMonde=data;
 if(scene==='walk'&&panel.querySelector('#pad'))refreshZoneControls();
}
async function rechargerDonneesMonde(){try{const response=await fetch('donnees/monde.json',{cache:'no-store'});if(!response.ok)throw new Error('Fichier indisponible');appliquerDonneesMonde(await response.json())}catch(error){console.warn('[Données du monde]',error.message)}}
rechargerDonneesMonde();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)rechargerDonneesMonde()});
function atmosphere(){
 for(let [x,y] of [[500,680],[500,810]]){
  let g=c.createRadialGradient(x,y,0,x,y,88);g.addColorStop(0,'#47e5ff42');g.addColorStop(1,'#23132500');box(x-88,y-88,176,176,g);
  for(let i=0;i<15;i++){let p=(clock/2700+i/15)%1;c.globalAlpha=.17*(1-p);box(x+Math.sin(p*7+i)*5+p*8,y-12-p*89,6+p*22,6+p*16,'#cee5fc')}
  c.globalAlpha=1
 }
 for(let i=0;i<80;i++)box(100+(i*137+clock*.014)%800,435+(i*83+clock*.007)%515,2,2,'#ffd59599');
 const flightPeriod=78000,flightLength=10500,flightTime=clock%flightPeriod;
 if(flightTime<flightLength){let q=flightTime/flightLength,x=-220+q*1400,y=225-Math.sin(q*Math.PI)*120;
 c.save();c.translate(x,y);c.rotate(-.08);c.globalAlpha=.28;c.fillStyle='#090c18';c.beginPath();
 for(let [u,v] of [[-92,0],[-54,-8],[-27,-34],[-8,-27],[13,-15],[74,-8],[104,0],[71,8],[13,15],[-8,27],[-27,34],[-54,8]])c.lineTo(u,v);c.closePath();c.fill();
 c.beginPath();for(let [u,v] of [[-52,-6],[-20,-47],[2,-42],[-5,-12],[63,-6],[63,6],[-5,12],[2,42],[-20,47],[-52,6]])c.lineTo(u,v);c.closePath();c.fill();c.restore()}
}

// The legacy slot nerys-port-4 is intentionally left untouched.
const slot='chains-of-destiny-v1';
function save(){
 if(FREE_EXPLORE||introSession)return false;
 try{localStorage.setItem(slot,JSON.stringify({version:1,player:{...s},zone,corridorX,corridorY}));return true}catch{return false}
}
function restore(){
 try{
  const data=JSON.parse(localStorage.getItem(slot));
  const player=data?.player;
  if(data?.version!==1||!player||typeof player.playerName!=='string'||!player.playerName.trim()||!['garcon','fille'].includes(player.gender)||![0,1,2].includes(player.morning)||!['port','corridor','residential','mine','home','upstairs'].includes(data.zone)||![player.x,player.y,data.corridorX,data.corridorY].every(Number.isFinite))return false;
  s={...fresh(),...player};zone=data.zone;corridorX=data.corridorX;corridorY=data.corridorY;if(zone==='home'&&corridorY<=1){corridorX=1246;corridorY=737}if(zone==='upstairs'&&corridorY<=1){corridorX=650;corridorY=783}return true
 }catch{return false}
}
let notice;
const DIALOGUE_FILES=[
 {prefix:'quai',path:'dialogues/lieux/quai.json'},
 {prefix:'maison',path:'dialogues/lieux/maison.json'},
 {prefix:'mine',path:'dialogues/lieux/mine.json'}
];
const dialogueCatalog=new DialogueCore.DialogueCatalog(DIALOGUE_FILES,url=>fetch(url));
let dialogueController=null, dialogueRequest=0;
function dialogueContext(){return {nom:s.playerName||'Toi',genre:s.gender==='fille'?'fille':'garcon',planete:planeteCourante()?.nom||'Geboth'}}

function flash(t){$('#flash').textContent=t;clearTimeout(notice);notice=setTimeout(()=>$('#flash').textContent='',1700)}
function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function stop(){goal=null;keys={};padKeys={};padPointer=null;velocity.x=velocity.y=0;walking=false;document.querySelectorAll('#pad button').forEach(button=>button.classList.remove('pad-held'))}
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
const town=new Image();town.src='town.webp';
function lamp(x,y){
 const g=c.createRadialGradient(x,y-76,2,x,y-76,74);
 g.addColorStop(0,'#ffd583b5');g.addColorStop(1,'#ffb84e00');
 box(x-12,y-8,24,10,'#19152b');box(x-6,y-19,12,16,'#453747');box(x-4,y-76,8,66,'#18182a');box(x-3,y-66,2,47,'#796160');
 box(x-12,y-85,24,21,'#2d2130');box(x-9,y-83,18,14,'#ffbb58');box(x-5,y-82,10,13,'#fff6bd');box(x-13,y-87,26,4,'#352839');box(x-7,y-91,14,4,'#684951');box(x-74,y-150,148,148,g)
}
function haze(w,h){
 let mist=c.createLinearGradient(0,0,0,h*.56);
 mist.addColorStop(0,'#c7add16b');mist.addColorStop(.65,'#bf9cca19');mist.addColorStop(1,'#cbb8ea00');box(0,0,w,h*.56,mist);
 for(let i=0;i<18;i++)box((clock*.018+i*137+w-s.x*1.6)%w,(clock*.009+i*83+h-s.y*.8)%h,2,2,'#ffe5ab96')
}
function zonePosition(){return zone==='port'?{x:s.x,y:s.y}:{x:corridorX,y:corridorY}}
function setZonePosition(pos){if(zone==='port'){s.x=pos.x;s.y=pos.y}else{corridorX=pos.x;corridorY=pos.y}}
function changeZone(next){
 if(transition||scene!=='walk')return;
 let path;try{path=ZoneTransitions.plan(zone,next,zonePosition())}catch(error){console.warn(error);return}
 stop();$('#menu').disabled=true;
 transition={next,from:zone,phase:'exit',fade:0,waypoints:path.exit.map(p=>p.slice()),spawn:path.spawn,enter:path.enter.map(p=>p.slice())};
}
function configureZone(next){
 zone=next;
 refreshZoneControls();
}
function refreshZoneControls(){
 const objective=libelle('objectifs','exploration_libre','Exploration libre');
 const indications={
  corridor:['couloir','Traverse le couloir. Une arche et des marches se trouvent au bout.'],
  residential:['quartier','Tu arrives au pied des marches. Remonte-les pour retourner au couloir.'],
  mine:['mine','Retourne à gauche pour rejoindre le couloir.'],
  home:['maison','Cuisine et salon. Les escaliers mènent à l’étage.'],
  upstairs:['etage','Chambre et salle de bain. Reprends les escaliers pour descendre.']
 };
 const morning=zone==='home'||zone==='upstairs';
 const task=morning&&s.morning===0?libelle('objectifs','repas','Prends ton repas dans la cuisine à gauche.'):
  morning&&s.morning===1?libelle('objectifs','tenue','Monte chercher ta tenue de mineur.'):
  indications[zone]?libelle('indications',...indications[zone]):objective;
 $('#panel h2').textContent=task;
 syncExplorationHeader()
}
function updateTransition(dt){
 if(!transition)return;
 const tr=transition;
 if(tr.phase==='exit'||tr.phase==='enter'){
  const room=zone==='home'||zone==='upstairs',pos=zonePosition(),port=zone==='port';
  const step=ZoneTransitions.advance(pos,tr.waypoints,(room?205:135)*dt,room?1:port?10:zone==='corridor'?ZoneTransitions.alleyScale:zone==='residential'?ZoneTransitions.streetScale:900/850,room?1:port?10:563);
  setZonePosition(step);if(step.heading!==null)heading=room?roomFacing(step.heading):step.heading;walking=!step.done;
  if(step.done){walking=false;if(tr.phase==='exit'){tr.phase='fadeout';tr.fade=0}else{transition=null;stop();$('#menu').disabled=locked;}}
 }else if(tr.phase==='fadeout'){
  tr.fade=Math.min(1,tr.fade+dt/.32);
  if(tr.fade>=1){configureZone(tr.next);setZonePosition({x:tr.spawn[0],y:tr.spawn[1]});const facing=ZoneTransitions.initialHeading(tr.spawn,tr.enter,(tr.next==='home'||tr.next==='upstairs')?1:tr.next==='port'?10:tr.next==='corridor'?ZoneTransitions.alleyScale:tr.next==='residential'?ZoneTransitions.streetScale:900/850,(tr.next==='home'||tr.next==='upstairs')?1:tr.next==='port'?10:563);if(facing!==null)heading=inHouse()?roomFacing(facing):facing;tr.phase='fadein';tr.waypoints=tr.enter;$('#menu').disabled=true}
 }else{
  tr.fade=Math.max(0,tr.fade-dt/.32);if(tr.fade<=0)tr.phase='enter';
 }
}

const corridorArt=new Image();corridorArt.src='corridor.webp?v=alley152';
// World-space light pools move with the scene and remain behind characters.
function explorationGlow(kind){
 const lights={
  port:[[140,600,115,'255,168,75',.13],[860,600,115,'255,168,75',.13],[140,890,110,'255,165,73',.14],[860,890,110,'255,165,73',.14],[420,470,95,'255,187,94',.1],[580,470,95,'255,187,94',.1]],
  corridor:[[298,266,62,'255,157,65',.12],[1038,280,64,'255,164,76',.12],[1208,280,64,'255,164,76',.12]],
  residential:[[237,208,64,'255,166,68',.12],[852,317,68,'255,180,85',.13]],
  mine:[[245,280,130,'85,211,255',.11],[490,275,115,'255,162,72',.12],[750,275,120,'87,209,255',.10]],
  home:[[781,297,100,'255,171,75',.11],[781,515,95,'255,166,81',.12],[1215,235,105,'255,179,93',.10]],
  upstairs:[[130,545,82,'255,169,76',.12],[866,466,110,'255,168,81',.13],[1220,244,95,'255,173,81',.11]]
 };
 const pulse=1+.045*Math.sin(clock/1100);
 for(const [x,y,r,rgb,alpha] of lights[kind]||[])BattleStage.light(c,x,y,r,rgb,alpha*pulse)
}
// Soft puffs follow the three painted chimney plumes in backdrop coordinates.
const alleyChimneys=[[570,53,60,3700],[772,54,62,4400],[1384,42,45,3300]];
let puff;
function alleySmoke(ctx,time){
 if(!puff){
  puff=document.createElement('canvas');puff.width=puff.height=64;
  const pen=puff.getContext('2d'),g=pen.createRadialGradient(32,32,1,32,32,32);
  g.addColorStop(0,'#ffecdb');g.addColorStop(.52,'#f9dfd4ba');g.addColorStop(1,'#edc9c800');
  pen.fillStyle=g;pen.fillRect(0,0,64,64);
 }
 ctx.save();ctx.scale(563/614,563/614);
 for(const [x,y,drift,period] of alleyChimneys){
  ctx.save();ctx.beginPath();ctx.rect(x-20,0,drift+60,y);ctx.clip();
  for(let i=0;i<14;i++){
   const t=(time/period+i/14+x)%1,phase=i*2.4+t*5;
   const r=(8+17*t)*(1+.18*Math.cos(phase));
   const cx=x+drift*t**1.45+Math.sin(phase)*(2+t*6),cy=y-t*(y+16);
   ctx.globalAlpha=(.23+.085*Math.sin(phase))*(1-t*t);
   ctx.drawImage(puff,cx-r,cy-r,r*2,r*2);
  }
  ctx.restore();
 }
 ctx.restore();
}
function corridorDraw(w,h){
 const length=ZoneTransitions.alleyWidth,height=563;
 const footY=height*corridorY,worldX=corridorX*ZoneTransitions.alleyScale;
 const scale=Math.max(w/560,h/height),viewW=w/scale,viewH=h/scale;
 const camX=Math.max(0,Math.min(length-viewW,worldX-viewW/2));
 const camY=Math.max(0,Math.min(height-viewH,footY-viewH*.76));
 c.save();c.scale(scale,scale);c.translate(-camX,-camY);
 box(0,0,length,height,'#332637');
 if(corridorArt.naturalWidth)c.drawImage(corridorArt,0,0,length,height);
 if(camY<51)alleySmoke(c,clock);
 explorationGlow('corridor');

 // Subtle dust in the lamplight, behind the character.
 for(let i=0;i<32;i++){
  const x=(i*173+clock*.009)%length,y=height*.59+(i*79+clock*.006)%(height*.30);
  c.globalAlpha=.12+.15*(.5+.5*Math.sin(i+clock/900));box(x,y,1.3,1.3,'#ffcf94');
 }
 c.globalAlpha=1;
 sprite(worldX,footY,0,ZoneTransitions.actorScale(zone,corridorX,corridorY),false,walking);
 c.restore();
}
const homeArt=new Image();homeArt.src='home.webp?v=room143';
const upstairsArt=new Image();upstairsArt.src='upstairs.webp?v=room142';
const mineArt=new Image();mineArt.src='mine.webp?v=gas-geboth-2';
const residentialArt=new Image();residentialArt.src='residential.webp?v=street150';
function residentialDraw(w,h){
 const length=zone==='residential'?ZoneTransitions.streetWidth:1000,height=563;
 const footY=height*corridorY,worldX=length*(.05+corridorX*.9/850);
 if(zone==='upstairs'||zone==='home'){
  const art=zone==='home'?homeArt:upstairsArt;
  const x=corridorX,y=corridorY,scale=Math.max(w/960,h/1024);
  // Keep the floor anchored vertically. Let the actor travel across the frame.
  const viewW=w/scale,viewH=h/scale;
  const camX=Math.max(0,Math.min(1536-viewW,x-viewW*(.5+.34*(x/1536-.5))));
  const camY=Math.max(0,Math.min(1024-viewH,Math.min(960-viewH,y-Math.min(310,viewH*.65))));
  box(0,0,w,canvas.clientHeight,'#000');c.save();c.scale(scale,scale);c.translate(-camX,-camY);
  if(art.naturalWidth)c.drawImage(art,0,0);
  explorationGlow(zone);
  sprite(x,y,0,ZoneTransitions.actorScale(zone,x,y),false,walking);
  c.restore();return;
 }
 const scale=Math.max(w/560,h/height),viewW=w/scale,viewH=h/scale;
 const camX=Math.max(0,Math.min(length-viewW,worldX-viewW/2));
 const camY=zone==='residential'?Math.max(0,Math.min(height-viewH,footY-viewH*.8)):0;
 c.save();c.scale(scale,scale);c.translate(-camX,-camY);box(0,0,length,height,'#332637');
 const art=zone==='mine'?mineArt:residentialArt;if(art.naturalWidth)c.drawImage(art,0,0,length,height);
 explorationGlow(zone);
 sprite(worldX,footY,0,ZoneTransitions.actorScale(zone,corridorX,corridorY),false,walking);c.restore();
}
function mapDraw(w,h){
 let sc=Math.max(w/517,h/965,Math.min(w/650,h/615,1));
 c.save();c.translate(w/2,h*.58);c.scale(sc,sc);c.translate(-s.x*10,-Math.max(s.y,56)*10);
 if(town.naturalWidth)c.drawImage(town,-115,-90,1230,1490);
 explorationGlow('port');

 drawProp(520,925,'crate',Math.PI);
 drawProp(870,730,'terminal',-Math.PI/2);
 atmosphere();
 let people=[[s.x,s.y,0],...locals.map(n=>[n.x,n.y,n.id])];
 if(aurekDialogue&&(scene==='story'||aurekDialogue.phase==='return')){const t=Math.min(1,Math.max(0,(clock-aurekDialogue.started)/550)),e=CompanionPlacement.fraction(aurekDialogue,clock),dest=aurekDialogue.target,facing=aurekDialogue.phase==='return'?Math.atan2(s.x-dest.x,s.y-dest.y):dest.heading;people.push([s.x+(dest.x-s.x)*e,s.y+(dest.y-s.y)*e,8,facing,t<1])}
 for(let [x,y] of [[14,60],[86,60],[14,89],[86,89],[42,47],[58,47],[42,94],[58,94]])people.push([x,y,-1]);people.sort((a,b)=>a[1]-b[1]).forEach(([x,y,id,facing,companionWalking])=>id===-1?lamp(x*10,y*10):sprite(x*10,y*10,id,ZoneTransitions.actorScale('port',x,y),id===1,id===8?companionWalking:x===s.x&&y===s.y&&walking,facing));
 c.restore();haze(w,h);
}
function drawProp(x,y,type,angle=0){
 c.fillStyle='#10101b88';c.beginPath();c.ellipse(x+3,y+1,type==='crate'?51:34,type==='crate'?14:10,0,0,7);c.fill();
 const img=prop3d(type,angle);
 const h=type==='crate'?96:108,w=type==='crate'?136:150;
 c.drawImage(img,x-w/2,y-h,w,h)
}

const playfield=canvas.parentElement,gameRoot=playfield.parentElement;
const HUD_IDLE_MS=15000;
let hudVisibleUntil=performance.now()+HUD_IDLE_MS;
function revealHud(){
 hudVisibleUntil=performance.now()+HUD_IDLE_MS;
 gameRoot.classList.remove('hud-idle')
}
function updateHud(t){
 if(scene!=='walk')return;
 if(walking||transition||paused||locked||padPointer!==null){
  hudVisibleUntil=Math.max(hudVisibleUntil,t+HUD_IDLE_MS);
  gameRoot.classList.remove('hud-idle')
 }else gameRoot.classList.toggle('hud-idle',t>=hudVisibleUntil)
}
gameRoot.addEventListener('pointerdown',event=>{
 if(scene==='walk'&&event.target.closest('header,#panel'))revealHud()
},{capture:true,passive:true});
function frame(t){
 // Extend scenery behind the controls while preserving camera and hit coordinates.
 const w=playfield.clientWidth,h=playfield.clientHeight,fullH=canvas.clientHeight,D=Math.min(2,window.devicePixelRatio||1);
 if(w&&h){
 if(canvas.width!==Math.round(w*D)||canvas.height!==Math.round(fullH*D)){canvas.width=Math.round(w*D);canvas.height=Math.round(fullH*D)}
 c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,w,fullH);clock=t;
 if(aurekDialogue?.phase==='return'&&t-aurekDialogue.started>=550){aurekDialogue=null;paused=false;$('#menu').disabled=locked;stop()}
 let px=s.x,py=s.y,dt=Math.min(.05,Math.max(0,(t-stamp)/1000));if(transition)updateTransition(dt);else move(dt);
 updateHud(t);
 if(!transition&&(px!==s.x||py!==s.y))heading=Math.round(Math.atan2(s.x-px,s.y-py)*4/Math.PI)*Math.PI/4;
 for(let i=0;i<32;i++)box((i*73+t*.009)%w,h-((i*39+t*.022)%h),2,2,i%2?'#ffbf6da1':'#ff9b635e');
 if(testBattle){tickTestBattle(t);if(testBattle)drawTestBattle(w,h,t)}
 else if(zone==='corridor')corridorDraw(w,h);else if(zone==='residential'||zone==='mine'||zone==='home'||zone==='upstairs')residentialDraw(w,h);else mapDraw(w,h);
 if(transition&&transition.fade>0)box(0,0,w,fullH,'rgba(0,0,0,'+transition.fade+')');
 }
 stamp=t;requestAnimationFrame(frame)
}
function btn(label,fn,cls=''){let b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=fn;return b}
function title(tag,name){$('#tag').textContent=tag;$('h1').textContent=name}
function init(type){
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
 if(type==='fight'||scene==='fight')$('#stage').animate([{clipPath:'inset(48% 0)',filter:'brightness(3)'},{clipPath:'inset(0)',filter:'none'}],480);
 else if(type!==scene)$('#stage').animate([{opacity:.4},{opacity:1}],300);
 panel.animate([{opacity:.4,transform:'translateY(12px)'},{opacity:1,transform:'none'}],230)
 }
 stop();scene=type;document.querySelector('main').className=type;if(type==='walk')revealHud();paused=false;panel.innerHTML='';panel.scrollTop=0;$('#menu').disabled=locked;$('#flash').textContent=''}
// Visible vertical bounds in each 320px WebP, excluding transparent padding.
function framePlayer(el,gender,emotion){
 el.style.backgroundImage='url("portraits/joueur/'+gender+'-'+emotion+'.webp?v=bustes137")';
 el.style.backgroundSize='100% 100%';
 el.style.backgroundPosition='center bottom';
}
function dialogueUI(actor=0,helmet=false){
 init('story');$('#menu').disabled=true;
 panel.innerHTML='<div class="dialogue-head"><div class="face" role="img"></div><small></small></div><p class="dialogue-copy" aria-live="polite"></p><div class="stack"></div>';
 const face=panel.querySelector('.face'),speaker=panel.querySelector('small'),copy=panel.querySelector('.dialogue-copy'),stack=panel.querySelector('.stack');
 const measure=copy.cloneNode();measure.removeAttribute('aria-live');measure.classList.add('dialogue-measure');panel.append(measure);
 const next=btn('Afficher tout',()=>dialogueController?.advance());stack.append(next);
 const emotions=['neutre','sourire','inquietude','tristesse','colere'];
 let previous;
 function portrait(state){
  const who=state.personnage,requested=String(state.emotion||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
  let emotion=emotions.includes(requested)?requested:'neutre';
  const key=JSON.stringify([who,emotion,s.gender]);if(previous===key)return;previous=key;
  face.className='face';face.removeAttribute('style');
  if(who==='joueur'){
   const gender=s.gender==='fille'?'fille':'garcon';
   framePlayer(face,gender,emotion);
   if(emotion!=='neutre'){
    const probe=new Image();
    probe.onerror=()=>{if(previous===key){framePlayer(face,gender,'neutre');face.setAttribute('aria-label',state.speaker+' · neutre')}};
    probe.src='portraits/joueur/'+gender+'-'+emotion+'.webp?v=bustes137'
   }
  }else if(/^aurek(?: korr)?$/i.test(who)){
   face.classList.add('aurek-face');face.style.setProperty('--aurek-x',emotions.indexOf(emotion)*25+'%')
  }else if(/^CT-\d+/i.test(who)||(helmet&&who!=='Mara'&&!who.startsWith('Venn'))){
   face.classList.add('clone-face');emotion='neutre'
  }else{
   const row=who==='Mara'?1:who.startsWith('Venn')?2:actor;
   const column={sourire:1,colere:2}[emotion]||0;
   if(!column)emotion='neutre';
   face.style.backgroundPosition=(column*100/3)+'% '+(row*100/3)+'%'
  }
  face.setAttribute('aria-label',state.speaker+' · '+emotion)
 }
 const ui={
  measure(text){
   measure.style.width=copy.getBoundingClientRect().width+'px';measure.textContent=text;
   return measure.scrollHeight<=copy.clientHeight
  },
  render(state){
   speaker.textContent=state.speaker;portrait(state);copy.textContent=state.text;
   const end=state.last&&!state.typing;
   next.textContent=state.typing?'Afficher tout':end?'Fermer':'Continuer';
   next.classList.toggle('dialogue-end',end)
  },
  choices(options){
   stack.replaceChildren();stack.classList.add('answers');
   for(const [label,fn] of options)stack.append(btn(label,()=>{dialogueController?.cancel();dialogueController=null;ui.close();fn()}));
   stack.scrollTop=0;stack.firstChild?.focus({preventScroll:true})
  },
  close(){panel.onclick=null;measure.remove()}
 };
 panel.onclick=e=>{if(!e.target.closest('button, input, select, a'))dialogueController?.advance()};
 return ui;
}
function showDialogueLines(lines,{onComplete=explore,choices=[],actor=0,helmet=false}={}){
 dialogueController?.cancel();const ui=dialogueUI(actor,helmet);dialogueController=new DialogueCore.DialogueController(ui,{interval:dialogueDelay});
 dialogueController.show(lines,{context:dialogueContext(),choices,onComplete:()=>{dialogueController=null;onComplete()}});
}
// Start a reusable dialogue by stable id; missing files do not trap the player.
async function playDialogue(id,{onComplete=null,choices=[],actor=0,helmet=false,fallback=null}={}){
 const previousScene=scene, previousNodes=[...panel.childNodes], previousClass=document.querySelector('main').className;
 const resumePrevious=()=>{
  const returning=!!aurekDialogue&&previousScene==='walk'&&zone==='port';
  if(returning){const now=performance.now(),from=CompanionPlacement.fraction(aurekDialogue,now);aurekDialogue={...aurekDialogue,phase:'return',started:now,from};paused=true;stop()}else aurekDialogue=null;
  scene=previousScene;document.querySelector('main').className=previousClass;revealHud();panel.replaceChildren(...previousNodes);panel.onclick=null;$('#menu').disabled=locked||returning;
 };
 onComplete=onComplete||resumePrevious;
 const request=++dialogueRequest;stop();init('story');$('#menu').disabled=true;panel.innerHTML='<p>Chargement…</p>';
 try{const lines=await dialogueCatalog.get(id);if(request!==dialogueRequest)return;showDialogueLines(lines,{onComplete,choices,actor,helmet})}
 catch(error){console.warn('[Dialogue]',error.message);if(request!==dialogueRequest)return;if(fallback)showDialogueLines(fallback,{onComplete,choices,actor,helmet});else{flash('Dialogue indisponible.');onComplete()}}
}
// Keep dialogs inside the playfield while the controls retain their layout.
function showGameDialog(dialog){
 function position(){const rect=$('#stage').getBoundingClientRect();dialog.style.setProperty('--game-dialog-x',(rect.left+rect.width/2)+'px');dialog.style.setProperty('--game-dialog-y',(rect.top+rect.height/2)+'px');dialog.style.setProperty('--game-dialog-width',Math.max(1,Math.min(rect.width-20,480))+'px');dialog.style.setProperty('--game-dialog-height',Math.max(1,rect.height-20)+'px')}
 position();window.addEventListener('resize',position);dialog.addEventListener('close',()=>window.removeEventListener('resize',position),{once:true});dialog.showModal();
}
function createGameOverlay(onDismiss){
 const dialog=document.createElement('dialog'),view=document.createElement('div');dialog.className='game-overlay';dialog.setAttribute('aria-label','Menu du jeu');dialog.append(view);document.body.append(dialog);
 let finished=false;
 function close(){if(finished)return;finished=true;if(scene==='walk')revealHud();if(dialog.open)dialog.close();dialog.remove();onDismiss()}
 dialog.addEventListener('cancel',event=>{event.preventDefault();close()});dialog.addEventListener('close',close);showGameDialog(dialog);
 return {view,close};
}
const normalizeItem=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const bag=document.createElement('dialog');
bag.id='bag';bag.className='game-overlay';bag.setAttribute('aria-label','Inventaire');document.body.append(bag);
function inventory(){
 if(bag.open){bag.close();return}
 if(paused||testBattle||combatView.loading)return;
 stop();paused=true;
 const items=[{
  name:'Billet périmé',quantity:1,category:'Quête',icon:'icons/billet.svg',
  description:'Le seul souvenir que ton père a gardé du spatioport.',
  action:'Examiner',run:()=>{bag.close();paused=false;playDialogue('maison.billet',{actor:0})}
 }];
 bag.innerHTML=`<section class="stack squad bag-view">
  <div class="bag-heading"><h2 class="squad-title">Inventaire</h2><strong></strong></div>
  <input class="team-search" type="search" aria-label="Rechercher un objet" placeholder="Rechercher un objet">
  <div class="bag-filters" role="group" aria-label="Catégories"></div>
  <div class="gear-list" tabindex="0" aria-label="Objets possédés"></div>
  <section class="bag-detail" aria-live="polite"></section>
  <button autofocus class="squad-return">←  Retour</button>
 </section>`;
 bag.querySelector('strong').textContent=(s.credits||0)+' CR';
 const search=bag.querySelector('input'),filters=bag.querySelector('.bag-filters');
 const list=bag.querySelector('.gear-list'),detail=bag.querySelector('.bag-detail');
 const owned=items.filter(item=>item.quantity>0);
 let category=null;
 function icon(item){
  const img=document.createElement('img');img.src=item.icon||'icons/objet.svg';img.alt='';return img
 }
 function select(item,row){
  for(const button of list.children)button.setAttribute('aria-pressed',String(button===row));
  detail.replaceChildren();
  if(!item)return;
  const title=document.createElement('strong'),description=document.createElement('p');
  title.textContent=item.name;description.textContent=item.description;
  detail.append(icon(item),title,description);
  if(item.action&&typeof item.run==='function')detail.append(btn(item.action,item.run,'bag-action'))
 }
 function refresh(){
  list.replaceChildren();list.scrollTop=0;
  const query=normalizeItem(search.value);
  const matches=owned.filter(item=>(!category||item.category===category)&&normalizeItem(item.name).includes(query));
  for(const item of matches){
   const row=btn('',()=>select(item,row),'bag-row');
   const name=document.createElement('strong'),count=document.createElement('span');
   name.textContent=item.name;count.textContent='×'+item.quantity;
   row.append(icon(item),name,count);list.append(row)
  }
  select(matches[0],list.firstChild);
  if(!matches.length)list.textContent=owned.length?'Aucun objet ne correspond à la recherche.':'Ton inventaire est vide.'
 }
 for(const value of [null,...new Set(owned.map(item=>item.category).filter(Boolean))]){
  const filter=btn(value||'Tous',()=>{
   category=value;
   for(const button of filters.children)button.setAttribute('aria-pressed',String(button===filter));
   refresh()
  });
  filter.setAttribute('aria-pressed',String(value===category));filters.append(filter)
 }
 search.oninput=refresh;bag.querySelector('.squad-return').onclick=()=>bag.close();
 refresh();showGameDialog(bag)
}
bag.onclose=()=>{paused=false;if(scene==='walk')revealHud()};
function use(){if(transition||paused||scene!=='walk')return;if(zone==='home'&&s.morning===0){if(corridorX<=440&&corridorY<=817){s.morning=1;save();$('#panel h2').textContent=libelle('objectifs','tenue','Monte chercher ta tenue de mineur.');flash('Tu prends ton repas.')}else flash('Approche-toi de la cuisine à gauche.');return}if(zone==='upstairs'&&s.morning===1){if(corridorX>=475&&corridorX<=865&&corridorY<845){s.morning=2;save();$('#panel h2').textContent=libelle('objectifs','sortir','Ta tenue est prête. Tu peux sortir.');flash('Tenue de mineur enfilée.')}else flash('Approche-toi de ta tenue près du lit.');return}if(zone==='home'||zone==='upstairs'){flash('Rien à utiliser ici.');return}if(zone==='corridor'){flash('Avance jusqu’à l’arche.');return}if(zone==='residential'){if(ZoneTransitions.streetEntrance(corridorX,corridorY)==='home')changeZone('home');return}
 if(zone!=='port'){flash('Rien à utiliser ici.');return}
 const distance=n=>Math.hypot(n.x-s.x,n.y-s.y);
 const n=locals.filter(n=>distance(n)<7).sort((a,b)=>distance(a)-distance(b))[0];
 if(n)return talk(n);
 flash('Touche un personnage pour lui parler.')
}
function openJournal(){
 if(locked||paused||transition||scene!=='walk')return;
 stop();paused=true;
 const {view,close}=createGameOverlay(()=>{paused=false;stop()});
 view.closest('dialog').setAttribute('aria-label','Journal des quêtes');
 view.className='stack squad journal-view';
 view.innerHTML='<h2 class="squad-title">Journal</h2><section><strong>Journal des quêtes · À venir</strong><p>Le suivi des quêtes n’est pas encore disponible. Tes quêtes en cours et terminées, leurs briefings et leurs objectifs apparaîtront ici.</p></section>';
 view.append(btn('←  Retour',close,'squad-return'))
}
function explore(){
 init('walk');
 panel.innerHTML=`<small>GEBOTH</small><h2></h2><div class="row"><div id="pad"></div><div id="move">
 <button id="use"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 13V6a1.5 1.5 0 0 1 3 0v5-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-12 5l-5-6a1.6 1.6 0 0 1 2.4-2L7 15z"/></svg>Interagir <kbd>E</kbd></button>
 <button id="inv"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5V3h6v2M5 10a7 6 0 0 1 14 0v9q0 2-2 2H7q-2 0-2-2zM5 13h14M8 16h8M3 12v6m18-6v6"/></svg>Inventaire <kbd>I</kbd></button>
 <button id="group"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="7" r="4"/><circle cx="18" cy="9" r="3"/><path d="M2 21v-2a7 6 0 0 1 14 0v2zM17 14q6 0 5 7h-3"/></svg>Groupe</button>
 <button id="journal"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15M5 9h4m6 0h4M5 13h4m6 0h4"/></svg>Journal</button>
 </div></div>`;
 $('#use').onclick=use;$('#inv').onclick=inventory;$('#group').onclick=openTeamFromExploration;$('#group').disabled=!!introSession;
 $('#journal').onclick=openJournal;
 const pad=$('#pad');
 for(let [k,label] of Object.entries({u:'▲',l:'◀',r:'▶',d:'▼'})){
  let b=btn(label,null);b.dataset.direction=k;b.setAttribute('aria-label',({l:'Gauche',r:'Droite',u:'Haut',d:'Bas'})[k]);pad.append(b)
 }
 function updatePad(event){
  padKeys=PadDirection.direction(event.clientX,event.clientY,pad.getBoundingClientRect());
  for(const button of pad.querySelectorAll('button'))button.classList.toggle('pad-held',!!padKeys[button.dataset.direction]);
  const dx=+!!padKeys.r-+!!padKeys.l,dy=+!!padKeys.d-+!!padKeys.u;if(dx||dy)heading=movementHeading(dx,dy);
 }
 function releasePad(event){if(event.pointerId!==padPointer)return;padPointer=null;padKeys={};for(const button of pad.querySelectorAll('button'))button.classList.remove('pad-held')}
 pad.onpointerdown=event=>{if(padPointer!==null||paused||locked||transition||scene!=='walk')return;event.preventDefault();goal=null;padPointer=event.pointerId;pad.setPointerCapture(event.pointerId);updatePad(event);move(.05)};
 pad.onpointermove=event=>{if(event.pointerId===padPointer){event.preventDefault();updatePad(event)}};
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=releasePad;
 refreshZoneControls()
}
function restart(){
 s=fresh();zone='port';corridorX=100;corridorY=.80;visits.clear();heading=.45;
 if(FREE_EXPLORE)explore();else characterSetup()
}
function openTeamFromExploration(){
 if(locked||paused||transition||scene!=='walk'||introSession)return;
 stop();paused=true;
 const overlay=createGameOverlay(()=>{paused=false;stop()});
 showTeamScreen(overlay.close,overlay.view);
}
function showTeamScreen(onClose,view=panel){
 view.replaceChildren();
 const screen=document.createElement('div');screen.className='stack team-screen';view.append(screen);
 const content=document.createElement('div');content.className='stack';content.textContent='Chargement…';screen.append(content);
 fetch('combat-config.json',{cache:'no-store'}).then(response=>{if(!response.ok)throw Error('Configuration indisponible');return response.json()}).then(config=>{
  if(!screen.isConnected)return;
  const roster=[config.units.find(u=>u.id==='hero'),config.reinforcements.find(u=>u.id==='medic')];
  if(roster.some(u=>!u))throw Error('Personnages indisponibles');
  const items=EquipmentCatalog.items,slots=EquipmentCatalog.slots;
  const nameOf=id=>id==='hero'?(s.playerName||'Toi'):'Aurek Korr';
  const itemById=id=>items.find(item=>item.id===id);
  function memberStats(unit,level){
   const hp=unit.maxHp+(level.level-1)*5;
   if(unit.id==="hero")unit={...unit,...heroTestStats};
   return [
    ['PV max',unit.id==='hero'?heroTestStats.maxHp??hp:hp,'M12 21 3 12C-3 5 6 0 12 7C18 0 27 5 21 12Z'],
    ['Attaque',unit.attack,'M3 21 20 4M5 13 11 19M13 8 21 3 16 11'],
    ['Défense',unit.defense,'M12 2 3 6V11Q4 18 12 22Q20 18 21 11V6Z'],
    ['Précision',unit.accuracy,'M12 4a8 8 0 1 1-.01 0M12 0V8M12 16V24M0 12H8M16 12H24'],
    ['Esquive',unit.evasion,'M2 19Q4 8 20 8M14 3 21 8 14 14'],
    ['Initiative',unit.initiative,'M3 4 11 12 3 20M12 4 20 12 12 20']
   ]
  }
  function statTerm(label,icon){
   const term=node("dt","");
    term.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icon+'"/></svg>';
   term.append(label);return term
  }
  function node(tag,cls,text){
   const el=document.createElement(tag);el.className=cls;
   if(text!=null)el.textContent=text;
   return el
  }
  function bust(id){
   const el=node('span','team-portrait '+(id==='hero'?'team-portrait-player':'team-portrait-aurek'));
   el.setAttribute('aria-hidden','true');
   if(id==='hero')framePlayer(el,s.gender==='fille'?'fille':'garcon','neutre');
   return el
  }
  function showCharacter(id){
   const dialog=view.closest('dialog');
   const scroll=dialog&&content.className.includes('squad')?dialog.scrollTop:0;
   content.replaceChildren();content.className='stack squad';
   const unit=roster.find(u=>u.id===id),level=simulationProgress.get(id);
   const layout=node('div','squad-layout'),rail=node('div','squad-rail'),sheet=node('section','squad-sheet');
   for(let i=0;i<4;i++){
    const member=roster[i];
    if(!member){
     const empty=node('div','squad-card vacant');
     empty.append(node('span','vacant-icon','+'),node('span','','Vide'));rail.append(empty);continue
    }
    const card=btn('',()=>{showCharacter(member.id);content.querySelector('.squad-card[aria-pressed=true]').focus({preventScroll:true})},'squad-card');
    card.setAttribute('aria-pressed',String(member.id===id));
    card.append(bust(member.id),node('span','',nameOf(member.id)));rail.append(card)
   }
   const stats=node('dl','squad-stats');
   for(const [label,value,icon] of memberStats(unit,level)){
    const cell=node('div','');cell.append(statTerm(label,icon),node('dd','',value==null?'—':value+(['Esquive','Précision'].includes(label)?'%':'')));stats.append(cell)
   }
   sheet.append(bust(id),node('h3','',nameOf(id)),node('div','squad-level','Niv. '+level.level+'  ·  '+level.xp+' / '+CombatProgression.required(level.level)+' EXP'),stats);
   layout.append(rail,sheet);
   const gear=node('div','squad-gear');
   for(const slot of slots){
    const item=itemById(simulationTeam.equipped(id,slot.id));
    const button=btn('',()=>showItems(id,slot.id),'squad-slot');
    button.setAttribute('aria-label',slot.label+' · '+(item?.label||'Vide'));
    if(item){const img=node('img','');img.src=item.icon||'icons/objet.svg';img.alt='';button.append(img)}
    else button.append(node('span','empty-slot','+'));
    button.append(node('span','',item?.label||slot.label));gear.append(button)
   }
   content.append(node('h2','squad-title','Groupe'),layout,node('h3','squad-section','Équipement'),gear);
   const toggle=btn('',()=>{
    simulationTeam.setIncluded(!simulationTeam.get().includeAurek);
    updateParticipation()
   },'squad-participation');
   function updateParticipation(){
    const present=simulationTeam.get().includeAurek;
    toggle.textContent=present?'Retirer Aurek des essais':'Ajouter Aurek aux essais';
    toggle.setAttribute('aria-pressed',String(present))
   }
   updateParticipation();
   content.append(toggle,btn('←  Retour',onClose,'squad-return'));
   if(dialog)dialog.scrollTop=scroll
  }
  function confirmTransfer(id,slot,item,from,refresh){
   const previous=itemById(simulationTeam.equipped(id,slot)),dialog=document.createElement('dialog');dialog.className='team-confirm';dialog.setAttribute('aria-labelledby','team-confirm-title');
   const title=document.createElement('h2');title.id='team-confirm-title';title.textContent='Transférer cet objet ?';
   const message=document.createElement('p');message.textContent=item.label+' est équipé par '+nameOf(from.id)+'. '+(previous?nameOf(from.id)+' recevra '+previous.label+' en échange.':'Il sera retiré de son équipement.');
   const actions=document.createElement('div');actions.className='team-confirm-actions';
   const cancel=btn('Annuler',()=>dialog.close());
   const confirm=btn(previous?'Confirmer l’échange':'Confirmer le transfert',()=>{simulationTeam.equipSlot(id,slot,item.id);dialog.close();refresh()},'gold');
   actions.append(cancel,confirm);dialog.append(title,message,actions);dialog.onclose=()=>dialog.remove();document.body.append(dialog);showGameDialog(dialog);cancel.focus();
  }
  function showItems(id,slotId){
   const slot=slots.find(value=>value.id===slotId);if(!slot)return showCharacter(id);
   const unit=roster.find(u=>u.id===id),level=simulationProgress.get(id);
   content.replaceChildren();content.className='stack squad arsenal';
   const title=node('h2','squad-title',slotId==='weapon'?'Armes':slotId==='outfit'?'Tenues':'Équipements');
   const banner=node('section','gear-banner'),head=node('div','gear-head'),badge=node('span','');
   head.append(node('strong','',nameOf(id)),badge);
   const stats=node('dl','gear-stats');stats.setAttribute('aria-live','polite');
   banner.append(bust(id),head,stats,node('div','gear-note','Attaque et précision de l’action de base'));
   const search=node('input','team-search');search.type='search';
   search.placeholder=slotId==='weapon'?'Rechercher une arme':'Rechercher un objet';
   search.setAttribute('aria-label',search.placeholder);
   const list=node('div','gear-list');list.tabIndex=0;
   content.append(title,banner,search,list,btn('←  Retour',()=>showCharacter(id),'squad-return'));
   const dialog=view.closest('dialog');if(dialog)dialog.scrollTop=0;
   const attackOf=key=>config.attacks[CombatCore.actions[key]?.attack];
   function values(item){
    const base=item?.weapon?.actions.map(attackOf).find(Boolean);
    return memberStats(unit,level).map(([label,value,icon])=>{
     if(label==='Attaque'&&base&&value==null)value=base.damage;
     if(label==='Précision'&&base&&value==null)value=Math.round(base.accuracy*100);
     return [label,value,icon]
    })
   }
   function preview(item){
    const current=itemById(simulationTeam.equipped(id,'weapon'));
    const before=values(current),after=values(slotId==='weapon'&&item?item:current);
    const comparing=item&&item.id!==simulationTeam.equipped(id,slotId);
    badge.textContent=comparing?'Aperçu':'Actuel';stats.replaceChildren();
    after.forEach(([label,value,icon],i)=>{
     const old=before[i][1],cell=node('div',''),dd=node('dd','');
     const format=n=>n==null?'—':n+(['Précision','Esquive'].includes(label)?'%':'');
     dd.append(format(old));
     if(comparing&&value!=null&&old!=null){
      const diff=value-old;
      dd.append(' → ',node('span',diff>0?'gain':diff<0?'loss':'',format(value)))
     }
     cell.append(statTerm(label,icon),dd);stats.append(cell)
    })
   }

   let active;
   function refresh(){
    active=null;preview(null);list.replaceChildren();list.scrollTop=0;
    const query=normalizeItem(search.value);
    const options=items.filter(item=>item.slot===slotId&&normalizeItem(item.label).includes(query));
    if(!options.length)list.append(node('p','gear-empty',query?'Aucun résultat.':'Aucun objet disponible pour cet emplacement.'));
    for(const item of options){
     const owner=simulationTeam.owner(item.id),worn=owner?.id===id;
     const row=node('div','gear-row'),choose=btn('',select,'gear-choice'),img=node('img','');
     img.src=item.icon||'icons/objet.svg';img.alt='';
     const info=node('span','');
     info.append(node('strong','',item.label),node('span',worn?'worn':'',worn?'✓ Équipé':owner?'Sur '+nameOf(owner.id):'Disponible'));
     choose.append(img,info);choose.setAttribute('aria-pressed','false');row.append(choose);list.append(row);
     function select(){
      if(active===row)return;
      if(active){
       active.firstChild.setAttribute('aria-pressed','false');
       while(active.childNodes.length>1)active.lastChild.remove()
      }
      active=row;choose.setAttribute('aria-pressed','true');preview(item);
      if(!worn)row.append(btn('Équiper',()=>{
       if(owner)confirmTransfer(id,slotId,item,owner,refresh);
       else{simulationTeam.equipSlot(id,slotId,item.id);refresh()}
      },'gear-equip'));
      const detail=node('div','gear-detail');
      for(const key of item.weapon?.actions||[]){
       const spec=attackOf(key);if(!spec)continue;
       const cost=config.momentum?.costs?.[key]||0;
       detail.append(node('div','',CombatCore.actions[key].label+' · '+spec.damage+' dégâts · '+Math.round(spec.accuracy*100)+' %'+(cost?' · '+cost+' pastilles':'')))
      }
      if(!detail.childNodes.length&&item.description)detail.append(item.description);
      if(detail.childNodes.length)row.append(detail);
      const top=row.offsetTop,bottom=top+row.offsetHeight;
      if(top<list.scrollTop||bottom>list.scrollTop+list.clientHeight)list.scrollTop=Math.min(top,Math.max(0,bottom-list.clientHeight))
     }
    }
   }
   search.oninput=refresh;refresh()
  }
  showCharacter(roster[0].id)
 }).catch(error=>{if(screen.isConnected){content.textContent='Équipe indisponible : '+error.message;content.append(btn('Retour au jeu',onClose))}});
}

let dialogueDelay=18;
function menu(){
 if(locked||paused||scene!=='walk'||transition)return;
 stop();paused=true;
 const {view,close}=createGameOverlay(()=>{paused=false;stop()});
 const dialog=view.closest('dialog');dialog.classList.add('pause-window');dialog.setAttribute('aria-label','Pause');
 view.className='pause-layout';
 view.innerHTML=`<section class="pause-card"><div class="pause-heading"><div><small>Chains of Destiny</small><h2>Pause</h2></div>
 <button aria-label="Développement" aria-expanded="false" class="pause-tool"><svg viewBox="0 0 24 24" width="23" height="23" fill="currentColor" aria-hidden="true"><path d="M22 5.3a6 6 0 0 1-7.7 7.6L6 21.2a2.5 2.5 0 1 1-3.5-3.5l8.4-8.3A6 6 0 0 1 18.6 2l-4.1 4.1 3.3 3.3Z"/></svg></button></div><div class="pause-buttons"></div></section><section class="pause-card pause-side" hidden></section>`;
 const tool=view.querySelector('.pause-tool'),list=view.querySelector('.pause-buttons'),side=view.querySelector('.pause-side');
 function hide(){
  side.hidden=true;side.replaceChildren();tool.setAttribute('aria-expanded','false');
  list.parentElement.inert=false;tool.focus()
 }
 function sync(){list.parentElement.inert=!side.hidden&&matchMedia('(max-width:740px)').matches}
 window.addEventListener('resize',sync);
 dialog.addEventListener('close',()=>window.removeEventListener('resize',sync),{once:true});
 dialog.addEventListener('cancel',e=>{if(!side.hidden){e.preventDefault();e.stopImmediatePropagation();hide()}},true);
 function open(title){
  side.hidden=false;side.scrollTop=0;sync();
  side.innerHTML='<div class="pause-heading"><h3></h3><button aria-label="Fermer le panneau">×</button></div>';
  side.querySelector('h3').textContent=title;
  const x=side.querySelector('button');x.onclick=hide;x.focus();
  tool.setAttribute('aria-expanded',String(title==='Développement'||title==='Statistiques'))
 }
 function note(text){const p=document.createElement('p');p.textContent=text;side.append(p)}
 function options(){
  open('Options');
  const speeds=[['Lent',36],['Normal',18],['Rapide',8]];
  const speed=btn('',()=>{dialogueDelay=speeds[(speeds.findIndex(a=>a[1]===dialogueDelay)+1)%speeds.length][1];label()});
  function label(){speed.textContent='Texte · '+speeds.find(a=>a[1]===dialogueDelay)[0]}
  label();side.append(speed);
  note('Flèches, ZQSD ou croix tactile pour marcher. E pour interagir, I pour l’inventaire. Entrée pour avancer dans un dialogue.');
  note('En combat, attends que ta jauge ATB soit pleine. Les pastilles permettent les attaques spéciales. La couverture réduit les chances de toucher.')
 }
 function development(){
  open('Développement');
  const gender=btn('',()=>{
   s.gender=s.gender==='fille'?'garcon':'fille';
   if(!FREE_EXPLORE&&!introSession)save();
   update()
  });
  function update(){gender.textContent='Personnage · '+(s.gender==='fille'?'Fille':'Garçon')}
  update();
  side.append(gender,btn('Revoir l’intro',()=>{close();if(introSession)returnFromIntro();startIntroPreview()}),btn('Modifier les stats',stats));
  if(!introSession)side.append(btn('Essai de combat',()=>{close();startTestFight()}))
 }
 function stats(){
  open('Statistiques');
  note('Essais de combat uniquement. Laisse un champ vide pour utiliser la valeur habituelle.');
  const form=document.createElement('form');
  const fields=[['maxHp','PV max',1,9999],['attack','Attaque',0,9999],['defense','Défense',0,9999],['accuracy','Précision %',0,100],['evasion','Esquive %',0,100],['initiative','Initiative',0,999]];
  for(const [key,name,min,max] of fields){
   const label=document.createElement('label'),input=document.createElement('input');
   Object.assign(input,{type:'number',inputMode:'numeric',name:key,min,max,placeholder:'Auto',value:heroTestStats[key]??''});
   label.append(name,input);form.append(label)
  }
  const apply=btn('Appliquer',null,'pause-apply');apply.type='submit';form.append(apply);
  form.onsubmit=e=>{
   e.preventDefault();const overrides={};
   for(const [key] of fields){const input=form.elements.namedItem(key);if(input.value!=='')overrides[key]=input.valueAsNumber}
   heroTestStats=overrides;development();note('Statistiques appliquées.')
  };
  side.append(form,btn('Réinitialiser',()=>{heroTestStats={};stats()}),btn('Retour',development))
 }
 tool.onclick=()=>tool.getAttribute('aria-expanded')==='true'?hide():development();
 const saves=btn('Sauvegarder / Charger',()=>{
  open('Partie');
  side.append(btn('Sauvegarder',()=>note(save()?'Partie sauvegardée.':'Stockage indisponible.')),btn('Charger',()=>{if(restore()){close();explore()}else note('Aucune sauvegarde disponible.')}))
 });
 if(FREE_EXPLORE||introSession){
  saves.disabled=true;const tag=document.createElement('span');tag.textContent='À venir';saves.append(tag)
 }
 list.append(btn('Reprendre',close),btn('Options',options),saves,btn('Quitter',()=>{
  open('Quitter');
  note(introSession?'Terminer l’essai et revenir à la partie ?':'Revenir à l’accueil ? La progression non sauvegardée sera perdue.');
  side.append(btn('Annuler',hide),btn('Confirmer',()=>{
   close();if(introSession){returnFromIntro();return}
   heroTestStats={};init('home');$('#menu').disabled=true;
   panel.innerHTML='<small>Chains of Destiny</small><h2>Accueil</h2><div class="stack"></div>';
   const actions=panel.querySelector('.stack');
   actions.append(btn(FREE_EXPLORE?'Explorer le spatioport':'Nouvelle partie',restart));
   if(!FREE_EXPLORE)actions.append(btn('Charger',()=>{if(restore())explore();else flash('Aucune sauvegarde disponible')}))
  }))
 }));
 list.firstChild.focus()
}
let introSession=null;
function startIntroPreview(){
 if(introSession||scene!=='walk'||transition)return;
 stop();introSession={player:{...s},zone,corridorX,corridorY,heading,visits:[...visits]};paused=true;
 showStoryIntro(()=>{paused=false;s={...s,morning:2};zone='upstairs';corridorX=650;corridorY=783;heading=0;explore();paused=true},returnFromIntro,(fadeIn=false)=>{
  paused=false;revealHud();flash('Réveil : ouvre le menu pour revenir à ta partie.')
  if(fadeIn)for(const el of gameRoot.querySelectorAll("header,#panel,#flash")){
   el.animate([{opacity:0},{opacity:1}],{duration:1000,easing:"ease-in-out"})
  }
 });
}
function returnFromIntro(){
 if(!introSession)return;
 stop();transition=null;s=introSession.player;zone=introSession.zone;corridorX=introSession.corridorX;corridorY=introSession.corridorY;heading=introSession.heading;visits.clear();for(const [key,value] of introSession.visits)visits.set(key,value);introSession=null;paused=false;explore();
}
const controls={arrowup:'u',arrowdown:'d',arrowleft:'l',arrowright:'r',z:'u',w:'u',q:'l',a:'l',s:'d',d:'r'};
window.onkeydown=e=>{if(e.target?.matches?.('input,textarea'))return;if(scene==='story'){if(e.key==='Enter'&&!e.repeat&&!e.target?.closest('button')){e.preventDefault();dialogueController?.advance()}else if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();return}if(scene==='walk'&&e.key.toLowerCase()==='i'&&!e.repeat&&!e.ctrlKey&&!e.metaKey){inventory();return}if(paused||transition||scene!=='walk'||e.metaKey||e.ctrlKey)return;let k=controls[e.key.toLowerCase()];if(k){e.preventDefault();goal=null;keys[k]=true;faceDirection(k);if(!e.repeat)move(.04)}else if(e.key.toLowerCase()==='e'&&!e.repeat)use()};
window.onkeyup=e=>delete keys[controls[e.key.toLowerCase()]];window.onblur=stop;
canvas.onclick=e=>{if(paused||transition||scene!=='walk'||zone==='corridor'||zone==='residential'||zone==='mine'||zone==='home'||zone==='upstairs')return;
 let r=playfield.getBoundingClientRect(),scale=10*Math.max(r.width/517,r.height/965,Math.min(r.width/650,r.height/615,1)),x=s.x+(e.clientX-r.left-r.width/2)/scale,y=s.y+(e.clientY-r.top-r.height*.58)/scale;
 const who=locals.filter(n=>Math.abs(x-n.x)<3.8&&y>n.y-8.5&&y<n.y+1.5).sort((a,b)=>b.y-a.y)[0];
 if(who)return talk(who);
 goal=[Math.max(15,Math.min(85,x)),Math.max(49,Math.min(91,y))]};
function characterSetup(){
 init('setup');title('GEBOTH // HABITATIONS','Ton personnage');
 panel.innerHTML='<h2>Qui es-tu ?</h2><form id="create-character"><label for="player-name">Prénom</label><input id="player-name" name="name" maxlength="24" required autocomplete="off" style="display:block;width:100%;margin:8px 0;padding:10px;font-size:16px"><label for="player-gender">Personnage</label><select id="player-gender" style="display:block;width:100%;margin:8px 0;padding:10px;font-size:16px"><option value="garcon">Garçon</option><option value="fille">Fille</option></select><button class="gold" type="submit">Commencer</button></form>';
 $('#create-character').onsubmit=e=>{e.preventDefault();const name=$('#player-name').value.trim();if(!name)return;s.playerName=name;s.gender=$('#player-gender').value;s.morning=0;zone='home';corridorX=1246;corridorY=737;save();explore()};
}
// The location and current objective live in the header during exploration.
function syncExplorationHeader(){
 if(scene!=='walk'||!panel.querySelector('#pad'))return;
 const zones=planeteCourante()?.zones||{port:'Spatioport',corridor:'Allée des marchands',residential:'Quartier résidentiel',mine:'Entrée de la mine',home:'Maison - RDC',upstairs:'Maison - Étage'};
 const objective=panel.querySelector('h2')?.textContent?.trim();
 $('#tag').textContent=(planeteCourante()?.nom||'Geboth')+' — '+(zones[zone]||'Spatioport');
 $('header h1').textContent=FREE_EXPLORE?libelle('objectifs','exploration_libre','Exploration libre'):(objective||libelle('objectifs','exploration_libre','Exploration libre'));
}
const headerObserver=new MutationObserver(syncExplorationHeader);
headerObserver.observe(panel,{subtree:true,childList:true,characterData:true});
$('#menu').onclick=menu;if(FREE_EXPLORE||restore())explore();else characterSetup();requestAnimationFrame(frame)
