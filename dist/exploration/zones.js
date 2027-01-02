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
function refreshZoneControls(){
 const objective=libelle('objectifs','exploration_libre','Exploration libre');
 const indications={
  corridor:['couloir','Traverse le couloir. Une arche et des marches se trouvent au bout.'],
  residential:['quartier','Tu arrives au pied des marches. Remonte-les pour retourner au couloir.'],
  mine:['mine','Retourne à gauche pour rejoindre le couloir.'],
  galerie:['galerie','Galerie principale. Le tunnel mène à l’extraction, l’arche de droite à la collecte.'],
  extraction:['extraction','Salle d’extraction. Les rails ramènent à la galerie.'],
  collecte:['collecte','Point de collecte. Le tunnel ramène à la galerie, la porte mène au poste de sécurité.'],
  securite:['securite','Poste de sécurité. La porte ouverte donne dehors.'],
  home:['maison','Cuisine et salon. Les escaliers mènent à l’étage.'],
  upstairs:['etage','Chambre et salle de bain. Reprends les escaliers pour descendre.']
 };
 const task=inHouse()&&s.morning===0?libelle('objectifs','repas','Descends manger : la cuisine est à gauche.'):
  inHouse()&&s.morning===1?libelle('objectifs','billet','Remonte chercher le billet de ton père.'):
  indications[zone]?libelle('indications',...indications[zone]):objective;
 $('#panel h2').textContent=task;
 syncExplorationHeader()
}
// Walk to the threshold, fade out, swap the zone, fade in, walk inside.
function updateTransition(dt){
 if(!transition)return;
 const tr=transition;
 if(tr.phase==='fadeout'){
  tr.fade=Math.min(1,tr.fade+dt/.32);
  if(tr.fade>=1)enterZone(tr)
 }else if(tr.phase==='fadein'){
  tr.fade=Math.max(0,tr.fade-dt/.32);if(tr.fade<=0)tr.phase='enter'
 }else{
  const step=ZoneTransitions.advance(zonePosition(),tr.waypoints,(inHouse()?205:inMine()?250:135)*dt,...ZoneTransitions.zoneScale(zone));
  setZonePosition(step);faceGround(step.heading);walking=!step.done;
  if(!step.done)return;
  if(tr.phase==='exit'){tr.phase='fadeout';tr.fade=0}
  else{transition=null;stop();$('#menu').disabled=locked}
 }
}
function enterZone(tr){
 zone=tr.next;refreshZoneControls();
 setZonePosition({x:tr.spawn[0],y:tr.spawn[1]});
 faceGround(ZoneTransitions.initialHeading(tr.spawn,tr.enter,...ZoneTransitions.zoneScale(zone)));
 tr.phase='fadein';tr.waypoints=tr.enter
}
function faceGround(angle){if(angle!==null)heading=inHouse()?roomFacing(angle):angle}

// The location and current objective live in the header during exploration.
function syncExplorationHeader(){
 if(scene!=='walk'||!panel.querySelector('#pad'))return;
 const zones=planeteCourante()?.zones||{port:'Spatioport',corridor:'Allée des marchands',residential:'Quartier résidentiel',mine:'Entrée de la mine',galerie:'Galerie principale',extraction:'Salle d’extraction',collecte:'Point de collecte',securite:'Poste de sécurité',home:'Maison - RDC',upstairs:'Maison - Étage'};
 const objective=panel.querySelector('h2')?.textContent?.trim();
 $('#tag').textContent=(planeteCourante()?.nom||'Geboth')+' — '+(zones[zone]||'Spatioport');
 $('header h1').textContent=trackedObjective()||(FREE_EXPLORE?libelle('objectifs','exploration_libre','Exploration libre'):(objective||libelle('objectifs','exploration_libre','Exploration libre')));
}
const headerObserver=new MutationObserver(syncExplorationHeader);
headerObserver.observe(panel,{subtree:true,childList:true,characterData:true});
