/* Règles de butin : calcul pur, sans interface ni stockage. Les valeurs sont dans combat-config.json. */
(function(root){
 'use strict';
 const round=n=>Math.round(n*1e4)/1e4;
 const whole=(n,min=0)=>Number.isSafeInteger(n)&&n>=min;
 const rate=n=>Number.isFinite(n)&&n>=0&&n<=1;
 // bactas et chance restent à null tant que la partie utilise les valeurs de départ du chapitre.
 const fresh=()=>({bactas:null,largeBactas:0,chance:null,received:[],equipment:[]});
 function clean(value){
  const names=list=>Array.isArray(list)?[...new Set(list.filter(id=>typeof id==='string'&&id))]:[];
  return {bactas:whole(value?.bactas)?value.bactas:null,largeBactas:whole(value?.largeBactas)?value.largeBactas:0,chance:rate(value?.chance)?value.chance:null,
   received:names(value?.received),equipment:names(value?.equipment)}
 }
 // Une table par chapitre.
 function validate(tables){
  for(const [chapter,t] of Object.entries(tables)){
   const items=t?.items??[];
   if(!whole(t?.credits?.min)||!whole(t.credits.max,t.credits.min)||!whole(t.bacta?.start)||!whole(t.bacta.maxStock)||
    !rate(t.bacta.chance)||!rate(t.bacta.missBonus)||!Array.isArray(items)||!items.every(i=>typeof i?.id==='string'&&rate(i.chance)))
    throw Error('Table de butin invalide : '+chapter)
  }
 }
 function validateScripted(loot){
  const items=loot?.items??[];
  if(typeof loot?.id!=='string'||!loot.id||!whole(loot.credits??0)||!Array.isArray(items)||
   !items.every(i=>typeof i?.id==='string'&&i.id&&whole(i.quantity??1,1)))throw Error('Butin scripté invalide')
 }
 // Seuls les bactas s'empilent ; tout autre objet est unique.
 const stacks=id=>id==='bacta'||id==='gros_bacta';
 const stock=(state,rules)=>state.bactas??rules?.bacta.start??0;
 function add(state,rules,{id,quantity}){
  if(id==='bacta')return {...state,bactas:stock(state,rules)+quantity};
  if(id==='gros_bacta')return {...state,largeBactas:state.largeBactas+quantity};
  return state.equipment.includes(id)?state:{...state,equipment:[...state.equipment,id]}
 }
 function rollRandom(state,rules,enemies,random){
  const {credits,bacta,items=[]}=rules,entries=[];let gold=0;
  for(let i=0;i<enemies;i++)gold+=credits.min+Math.floor(random()*(credits.max-credits.min+1));
  if(gold)entries.push({id:'credits',quantity:gold});
  // Un seul tirage par combat. Stock plein : aucun tirage, la chance ne bouge pas.
  if(stock(state,rules)<bacta.maxStock){
   const chance=state.chance??bacta.chance;
   if(random()<chance){entries.push({id:'bacta',quantity:1});state={...state,chance:bacta.chance}}
   else state={...state,chance:round(Math.min(1,chance+bacta.missBonus))}
  }
  for(const {id,chance} of items)if(!state.equipment.includes(id)&&random()<chance)entries.push({id,quantity:1});
  return {state,entries}
 }
 // Garanti, mais une seule fois par identifiant.
 function rollScripted(state,loot){
  if(!loot||state.received.includes(loot.id))return {state,entries:[]};
  const entries=[];
  if(loot.credits)entries.push({id:'credits',quantity:loot.credits,scripted:true});
  for(const {id,quantity=1} of loot.items??[])entries.push({id,quantity:stacks(id)?quantity:1,scripted:true});
  return {state:{...state,received:[...state.received,loot.id]},entries}
 }
 // Ne modifie jamais « state » : renvoie le nouvel état, les crédits à ajouter et les lignes à afficher.
 function resolve({state,rules,result,enemies=0,scripted=null,random=Math.random}){
  let next=clean(state);
  if(result!=='victory')return {state:next,credits:0,entries:[]};
  const entries=[];
  if(rules&&scripted?.random!==false){const roll=rollRandom(next,rules,enemies,random);next=roll.state;entries.push(...roll.entries)}
  const gift=rollScripted(next,scripted);next=gift.state;entries.push(...gift.entries);
  let credits=0;
  for(const entry of entries)if(entry.id==='credits')credits+=entry.quantity;else next=add(next,rules,entry);
  return {state:next,credits,entries}
 }
 root.Loot={fresh,clean,validate,validateScripted,stock,resolve};if(typeof module!=='undefined')module.exports=root.Loot;
})(typeof globalThis!=='undefined'?globalThis:this);
