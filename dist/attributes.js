/* Attributs des personnages du simulateur, isolés de la sauvegarde de l'histoire. */
(function(root){
 'use strict';
 const KEY='chains-of-destiny-simulation-attributes-v1',POINTS_PER_LEVEL=2;
 // « step » est le gain apporté par chaque point au-dessus de la valeur de base.
 const attributes=[
  {id:'vigueur',label:'Vigueur',base:3,stat:'maxHp',statLabel:'PV max',step:10,unit:''},
  {id:'tir',label:'Tir',base:3,stat:'accuracy',statLabel:'Précision',step:2,unit:' %'},
  {id:'agilite',label:'Agilité',base:2,stat:'evasion',statLabel:'Esquive',step:1,unit:' %'},
  {id:'technique',label:'Technique',base:2,stat:'defense',statLabel:'Défense',step:2,unit:''}
 ];
 const earned=level=>Math.max(0,level-1)*POINTS_PER_LEVEL;
 const total=points=>attributes.reduce((sum,a)=>sum+(points[a.id]||0),0);
 function clean(value){
  const points={};
  for(const {id} of attributes)points[id]=Number.isSafeInteger(value?.[id])&&value[id]>0?value[id]:0;
  return points
 }
 function bonus(points){return Object.fromEntries(attributes.map(a=>[a.stat,(points[a.id]||0)*a.step]))}
 function createStore(storage,levelOf){
  let records={};
  try{const data=JSON.parse(storage?.getItem(KEY)||'null');if(data?.version===1&&data.characters&&typeof data.characters==='object')records=data.characters}catch{}
  // Une répartition supérieure aux points gagnés est ignorée.
  function spent(id){const points=clean(Object.hasOwn(records,id)?records[id]:null);return total(points)<=earned(levelOf(id))?points:clean(null)}
  function available(id){return earned(levelOf(id))-total(spent(id))}
  function spend(id,draft){
   const added=clean(draft),count=total(added);
   if(!count||count>available(id))return false;
   const points=spent(id);for(const a of attributes)points[a.id]+=added[a.id];
   records={...records,[id]:points};
   try{storage?.setItem(KEY,JSON.stringify({version:1,characters:records}))}catch{}
   return true
  }
  const value=(id,key)=>attributes.find(a=>a.id===key).base+spent(id)[key];
  return {spent,available,spend,value,bonus:id=>bonus(spent(id))}
 }
 root.CharacterAttributes={attributes,createStore,bonus,KEY};if(typeof module!=='undefined')module.exports=root.CharacterAttributes;
})(typeof globalThis!=='undefined'?globalThis:this);
