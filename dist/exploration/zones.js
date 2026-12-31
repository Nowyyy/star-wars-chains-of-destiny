'use strict';
// Changements de zone et bandeau de lieu.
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
