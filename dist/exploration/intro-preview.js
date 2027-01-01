'use strict';
// Essai de l’introduction, avec restauration de la partie en cours.
let introSession=null;
// Le bandeau et les commandes réapparaissent en douceur après le réveil.
function fadeInHud(){
 for(const el of gameRoot.querySelectorAll('header,#panel,#flash'))el.animate([{opacity:0},{opacity:1}],{duration:1000,easing:'ease-in-out'})
}
function startIntroPreview(){
 if(introSession||scene!=='walk'||transition)return;
 stop();introSession={player:{...s},zone,corridorX,corridorY,heading,visits:[...visits]};paused=true;
 showStoryIntro(()=>{paused=false;s={...s,morning:2};placeInHouse('upstairs');heading=0;explore();paused=true},returnFromIntro,(fadeIn=false)=>{
  paused=false;revealHud();flash('Réveil : ouvre le menu pour revenir à ta partie.')
  if(fadeIn)fadeInHud()
 });
}
function returnFromIntro(){
 if(!introSession)return;
 stop();transition=null;s=introSession.player;zone=introSession.zone;corridorX=introSession.corridorX;corridorY=introSession.corridorY;heading=introSession.heading;visits.clear();for(const [key,value] of introSession.visits)visits.set(key,value);introSession=null;paused=false;explore();
}
