'use strict';
// État de la partie partagé par tous les scripts, et sauvegarde locale.
const $=s=>document.querySelector(s), panel=$('#panel'),canvas=$('canvas'),c=canvas.getContext('2d');
// Temporary mechanics-only session; the future prologue starts separately.
const FREE_EXPLORE=true;
const fresh=()=>({x:39,y:78,credits:0,morning:2,gender:'garcon'});
let s=fresh(),scene='walk',keys={},padKeys={},padPointer=null,goal=null,walking=false,velocity={x:0,y:0},locked=false,paused=false,clock=0,stamp=0;
let zone='port', corridorX=100, corridorY=.80, transition=null;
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
function stop(){goal=null;keys={};padKeys={};padPointer=null;velocity.x=velocity.y=0;walking=false;document.querySelectorAll('#pad button').forEach(button=>button.classList.remove('pad-held'))}
