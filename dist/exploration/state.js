'use strict';
// État de la partie partagé par tous les scripts, et sauvegarde locale.
const $=s=>document.querySelector(s), panel=$('#panel'),canvas=$('canvas'),c=canvas.getContext('2d'),gameView=Retro.screen(canvas);
// Temporary mechanics-only session; the future prologue starts separately.
const FREE_EXPLORE=true;
const fresh=()=>({x:39,y:78,credits:0,chapter:'prologue',loot:Loot.fresh(),morning:2,mineAlert:false,gender:'garcon'});
let s=fresh(),scene='walk',keys={},padKeys={},padPointer=null,goal=null,walking=false,velocity={x:0,y:0},locked=false,paused=false,clock=0,stamp=0;
// Position au quai dans s.x/s.y ; dans les autres zones, dans corridorX/corridorY.
let zone='port', corridorX=100, corridorY=.80, transition=null;
const ZONES=['port','corridor','residential','mine','home','upstairs','galerie','extraction','collecte','securite'];
// Points de départ dans la maison : paillasson et tapis de la chambre.
const HOUSE_STARTS={home:[1246,737],upstairs:[650,783]};
function placeInHouse(room){zone=room;[corridorX,corridorY]=HOUSE_STARTS[room]}
// The legacy slot nerys-port-4 is intentionally left untouched.
const slot='chains-of-destiny-v1';
function save(){
 if(FREE_EXPLORE||introSession)return false;
 try{localStorage.setItem(slot,JSON.stringify({version:1,player:{...s},zone,corridorX,corridorY}));return true}catch{return false}
}
function validSave(data){
 const player=data?.player;
 return data?.version===1&&typeof player?.playerName==='string'&&!!player.playerName.trim()&&
  ['garcon','fille'].includes(player.gender)&&[0,1,2].includes(player.morning)&&ZONES.includes(data.zone)&&
  [player.x,player.y,data.corridorX,data.corridorY].every(Number.isFinite)
}
function hasSave(){try{return validSave(JSON.parse(localStorage.getItem(slot)))}catch{return false}}
function restore(){
 try{
  const data=JSON.parse(localStorage.getItem(slot));
  if(!validSave(data))return false;
  s={...fresh(),...data.player};s.loot=Loot.clean(s.loot);if(!Number.isSafeInteger(s.credits)||s.credits<0)s.credits=0;({zone,corridorX,corridorY}=data);
  // Les anciennes sauvegardes stockaient une fraction, pas des pixels, dans la maison.
  if(HOUSE_STARTS[zone]&&corridorY<=1)placeInHouse(zone);
  if(zone==='port')Object.assign(s,ZoneTransitions.portClamp(s.x,s.y));
  return true
 }catch{return false}
}
function stop(){
 goal=null;keys={};padKeys={};padPointer=null;velocity.x=velocity.y=0;walking=false;
}
