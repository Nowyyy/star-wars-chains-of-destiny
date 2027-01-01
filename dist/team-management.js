/* Simulation equipment and team composition, kept separate from story saves. */
(function(root){
 'use strict';
 const KEY='chains-of-destiny-simulation-team-v1';
 const MEMBERS=['hero','medic'];
 const catalog=root.EquipmentCatalog||(typeof module!=='undefined'?require('./equipment-catalog'):null);
 const defaults=()=>({hero:'fusil_test',medic:'baton_metal',includeAurek:true});
 const validId=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,60}$/.test(x);
 // Une arme absente vaut null : le personnage est alors sans arme.
 function valid(value){return value&&[value.hero,value.medic].every(x=>x===null||validId(x))&&(value.hero===null||value.hero!==value.medic)&&typeof value.includeAurek==='boolean'}
 function createStore(storage){
  let state=defaults(),extra={hero:{},medic:{}};
  try{const data=JSON.parse(storage?.getItem(KEY)||'null');if(data?.version===1&&valid(data.team)){state={hero:data.team.hero,medic:data.team.medic,includeAurek:data.team.includeAurek};for(const id of MEMBERS){const slots=data.extra?.[id];if(slots&&typeof slots==='object')for(const [slot,item] of Object.entries(slots))if(validId(slot)&&slot!=='weapon'&&validId(item))extra[id][slot]=item}}}catch{}
  // Objets de départ du héros, aussi pour les sauvegardes antérieures à leur ajout.
  for(const [slot,item] of [['outfit','tenue_mine'],['gear','lunettes_mineur']])if(!extra.hero[slot]&&extra.medic[slot]!==item)extra.hero[slot]=item;
  function get(){return {...state}}
  function persist(){try{storage?.setItem(KEY,JSON.stringify({version:1,team:state,extra}))}catch{}}
  function equipped(id,slot){if(!MEMBERS.includes(id)||!validId(slot))return null;return slot==='weapon'?state[id]:(extra[id][slot]||null)}
  function owner(item){for(const id of MEMBERS)for(const slot of catalog.slots)if(equipped(id,slot.id)===item)return {id,slot:slot.id};return null}
  function setSlot(id,slot,value){if(slot==='weapon')state[id]=value;else if(value===null)delete extra[id][slot];else extra[id][slot]=value}
  // L'ancien porteur perd l'objet ; ce que portait le nouveau retourne dans l'inventaire.
  function equipSlot(id,slot,item){
   if(!MEMBERS.includes(id)||!catalog.slots.some(s=>s.id===slot)||!catalog.items.some(i=>i.id===item&&i.slot===slot))return false;
   if(equipped(id,slot)===item)return true;
   const previous=owner(item);if(previous&&previous.id!==id){if(previous.slot!==slot)return false;setSlot(previous.id,slot,null)}
   setSlot(id,slot,item);persist();return true;
  }
  function equip(id,weapon){return equipSlot(id,'weapon',weapon)}
  function setIncluded(value){if(typeof value!=='boolean')return false;state.includeAurek=value;persist();return true}
  return {get,equip,equipSlot,equipped,owner,setIncluded};
 }
 function apply(units,config,store){
  return units.map(u=>{if(u.side==='player'&&MEMBERS.includes(u.id)&&store.equipped(u.id,'weapon')===null)return {...u,weapon:{id:null,actions:[]}};
   const wanted=store.equipped(u.id,'weapon'),item=catalog.items.find(i=>i.id===wanted&&i.slot==='weapon'),weapon=item?.weapon;
   return u.side==='player'&&weapon?{...u,weapon:{...weapon,actions:[...weapon.actions]}}:u});
 }
 root.TeamManagement={createStore,apply,KEY};if(typeof module!=='undefined')module.exports=root.TeamManagement;
})(typeof globalThis!=='undefined'?globalThis:this);
