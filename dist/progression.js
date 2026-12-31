/* Progression for the combat simulator, isolated from the story save. */
(function(root){
 'use strict';
 const KEY='chains-of-destiny-simulation-xp-v1';
 const required=level=>100+(level-1)*50;
 function clean(value){return value&&Number.isSafeInteger(value.level)&&value.level>=1&&value.level<=100&&Number.isSafeInteger(value.xp)&&value.xp>=0&&value.xp<required(value.level)?{level:value.level,xp:value.xp}:{level:1,xp:0}}
 function createStore(storage){
  let records={};try{const data=JSON.parse(storage?.getItem(KEY)||'null');if(data&&data.version===1&&data.characters&&typeof data.characters==='object')for(const [id,value] of Object.entries(data.characters))if(/^[a-zA-Z0-9_-]{1,60}$/.test(id))records[id]=clean(value)}catch{}
  function get(id){return clean(Object.hasOwn(records,id)?records[id]:null)}
  function award(units,result){
   if(result!=='victory')return [];
   const gain=units.filter(u=>u.side==='enemy'&&u.hp<=0).length*50,seen=new Set(),awards=[];
   for(const u of units){if(u.side!=='player'||typeof u.id!=='string'||!/^[a-zA-Z0-9_-]{1,60}$/.test(u.id)||seen.has(u.id))continue;seen.add(u.id);
    const before=get(u.id),after={...before};after.xp+=gain;
    while(after.level<100&&after.xp>=required(after.level)){after.xp-=required(after.level);after.level++}
    if(after.level===100)after.xp=Math.min(after.xp,required(100)-1);
    records[u.id]=after;awards.push({id:u.id,name:u.name,gain,before,after:{...after},needed:required(after.level)});
   }
   try{storage?.setItem(KEY,JSON.stringify({version:1,characters:records}))}catch{}
   return awards;
  }
  return {get,award};
 }
 root.CombatProgression={createStore,required,KEY};if(typeof module!=='undefined')module.exports=root.CombatProgression;
})(typeof globalThis!=='undefined'?globalThis:this);
