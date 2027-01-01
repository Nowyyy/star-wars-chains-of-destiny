/* Independent turn-based combat rules. Values may be tuned in combat-config.json. */
(function(root){
 'use strict';
 const actions={
  medpack:{label:'Bacta',ally:true,item:true,heals:true},
  medpack_large:{label:'Gros bacta',ally:true,item:true,heals:true},
  grenade:{label:'Grenade',attack:'grenade',item:true},
  heal:{label:'Soin',ally:true,heals:true},
  shield:{label:'Protection',ally:true},
  staff_strike:{label:'Coup de bâton',attack:'staff_strike',needsWeapon:true},
  staff_heavy:{label:'Coup puissant',attack:'staff_heavy',needsWeapon:true},
  shoot:{label:'Tir',attack:'shoot',needsWeapon:true},
  cover:{label:'Couverture',grantsCover:true,self:true},
  cover_shot:{label:'Tir à couvert',attack:'cover_shot',needsWeapon:true},
  leave_cover:{label:'Quitter la couverture',self:true},
  burst:{label:'Rafale',attack:'burst',needsWeapon:true,shots:3},
  flee:{label:'Tentative de fuite',self:true}
 };
 function makeBattle(config,{random=Math.random,units=null}={}){
  for(const n of [config.coverTurns,config.coverCapacity]){
   if(!Number.isInteger(n)||n<1)throw Error('Paramètres de couverture invalides')
  }
  for(const n of [config.shieldReduction,config.coverAccuracyPenalty]){
   if(!Number.isFinite(n)||n<0||n>1)throw Error('Coefficient de protection invalide');
  }
  const stock=Object.fromEntries(Object.entries(config.items||{}).map(([id,item])=>{
   if(!Number.isInteger(item.quantity)||item.quantity<0||!(item.healing>0||item.damage>0))throw Error('Objet invalide');
   return [id,item.quantity]
  }));
  if(config.escapeChance!=null&&(!Number.isFinite(config.escapeChance)||config.escapeChance<0||config.escapeChance>1))throw Error('Probabilité de fuite invalide');
  if(config.critical){
   const {baseChance,perTechnique,maxChance,enemyChance,multiplier}=config.critical;
   if(![baseChance,perTechnique,maxChance,enemyChance].every(n=>Number.isFinite(n)&&n>=0&&n<=1)||!(multiplier>=1))throw Error('Réglages de coup critique invalides')
  }
  const momentum=config.momentum||{max:2,initial:0,perAction:1,onDamage:1,costs:{}};
  if(!Number.isInteger(momentum.max)||momentum.max<1||![momentum.initial,momentum.perAction,momentum.onDamage].every(n=>Number.isInteger(n)&&n>=0)||momentum.initial>momentum.max||Object.values(momentum.costs||{}).some(n=>!Number.isInteger(n)||n<0||n>momentum.max))throw Error('Paramètres d’élan invalides');
  function clearCover(u){u.covered=false;u.coverTurns=0;u.coverHp=0}
  const roster=(units||config.units).map(u=>({...u,maxHp:u.maxHp,hp:u.maxHp,covered:false,coverTurns:0,coverHp:0,shielded:false,momentum:momentum.initial,momentumMax:u.momentumMax??momentum.max,weapon:{...u.weapon,actions:[...(u.weapon?.actions||[])]}}));
  if(roster.some(u=>!Number.isInteger(u.momentumMax)||u.momentumMax<momentum.initial||u.momentumMax<1))throw Error('Capacité invalide');
  if(!roster.length||new Set(roster.map(u=>u.id)).size!==roster.length)throw Error('Combattants invalides');
  for(const side of ['player','enemy']){
   const count=roster.filter(u=>u.side===side).length;
   if(count<1||count>4)throw Error('Effectifs hors limites')
  }
  const order=roster.map((u,i)=>({id:u.id,score:u.initiative+Math.floor(random()*config.initiativeDie)+1,index:i})).sort((a,b)=>b.score-a.score||a.index-b.index).map(x=>x.id);
  let cursor=0,turn=0,phase='idle',pending=null,result=null;
  const byId=id=>roster.find(u=>u.id===id);
  const actor=()=>byId(order[cursor]);
  function beginTurn(){if(result)return;let u=actor();if(!u||u.hp<=0){nextLiving();return}u.shielded=false;turn++;phase=u.side==='player'?'player':'enemy'}
  function nextLiving(){for(let i=0;i<order.length;i++){cursor=(cursor+1)%order.length;if(byId(order[cursor]).hp>0){beginTurn();return}}phase='finished'}
  // Initial initiative seeds the clocks. Subsequent readiness depends on speed.
  const atb=config.atb, waiting=()=>phase==='charging';
  let active=!!atb?.active;
  if(atb){
   if(!(atb.cycleMs>0))throw Error('Durée ATB invalide');
   order.forEach((id,i)=>{
    const u=byId(id);
    u.gauge=1-i/order.length;
    u.rate=(u.speed||100)/(100*atb.cycleMs);
   });
  }
  function activate(u){cursor=order.indexOf(u.id);beginTurn()}
  function advance(ms){
   if(!atb||result||pending||!(waiting()||phase==='player'&&active))return false;
   const alive=roster.filter(u=>u.hp>0);
   const candidates=alive.filter(u=>waiting()||u.side==='enemy');
   const delay=u=>Math.max(0,1-u.gauge)/u.rate;
   const next=candidates.sort((a,b)=>delay(a)-delay(b))[0];
   if(!next)return false;
   const until=delay(next),dt=Math.min(until,Math.max(0,ms));
   for(const u of alive)u.gauge=Math.min(1,u.gauge+u.rate*dt);
   if(dt<until)return false;
   next.gauge=1;activate(next);return true
  }
  function setActive(value){active=!!value}
  function upcoming(){
   if(!atb)return [...order];
   return [...order].sort((a,b)=>{
    const eta=u=>u.hp?(1-u.gauge)/u.rate:Infinity;
    return eta(byId(a))-eta(byId(b))
   })
  }
  function available(id,{includeUnaffordable=false}={}){
   const u=byId(id);
   if(!u?.hp)return [];
   return Object.keys(actions).filter(key=>{
    if(!includeUnaffordable&&(momentum.costs?.[key]||0)>u.momentum)return false;
    if(key==='flee')return u.side==='player'&&config.escapeChance!=null;
    if(actions[key].item)return u.side==='player'&&stock[key]>0;
    if(actions[key].ally)return u.skills?.includes(key);
    if(actions[key].needsWeapon&&!u.weapon.actions.includes(key))return false;
    if(key==='leave_cover'||key==='cover_shot')return u.covered;
    if(key==='cover')return !u.covered&&u.side==='player'&&u.weapon.id!=='baton_metal';
    return !u.covered
   })
  }
  function targets(id,key){
   const u=byId(id);
   if(!u?.hp||!available(id).includes(key))return [];
   return roster.filter(v=>v.hp>0&&(!(actions[key].item&&actions[key].heals)||v.hp<v.maxHp)&&(actions[key].self?v.id===id:actions[key].ally?v.side===u.side:v.side!==u.side)).map(v=>v.id)
  }
  // Chance to hit and raw damage, shared by the roll and by the preview.
  function odds(a,key,target){
   if(!actions[key].attack)return null;
   if(key==='grenade')return {accuracy:1,baseDamage:config.items.grenade.damage};
   const foe=a.side==='enemy',name=foe&&key==='shoot'?'enemy_shot':foe&&key==='burst'&&config.attacks.enemy_burst?'enemy_burst':actions[key].attack,spec=config.attacks[name];
   const aim=a.accuracy!=null?a.accuracy/100:Math.min(1,spec.accuracy+(a.accuracyBonus||0)/100);
   return {accuracy:Math.max(0,aim-(target.evasion??0)/100-(target.covered?config.coverAccuracyPenalty:0)),baseDamage:a.attack??spec.damage}
  }
  // Critical chance for either side. Grenades never crit and cover rules it out.
  function criticalChance(a,key,target){
   const rules=config.critical;
   if(!rules||!actions[key].attack||actions[key].item||target.covered)return 0;
   if(a.side==='enemy')return rules.enemyChance;
   return Math.min(rules.maxChance,rules.baseChance+rules.perTechnique*(a.technique||0)+(a.weapon.critBonus||0))
  }
  // A burst shares its damage between its shots: each critical shot only boosts its own share.
  function strike(base,target,criticals=0,shots=1){
   const factor=1+((config.critical?.multiplier??1)-1)*criticals/shots,raw=Math.round(Math.max(0,base-(target.defense??0))*factor);
   const dealt=target.shielded?Math.round(raw*(1-config.shieldReduction)):raw;
   return {dealt,blocked:raw-dealt}
  }
  function preview(id,key,targetId){
   if(!targets(id,key).includes(targetId))return null;
   const target=byId(targetId),attack=odds(byId(id),key,target);
   if(attack)return {accuracy:attack.accuracy,damage:Math.min(target.hp,strike(attack.baseDamage,target).dealt)};
   if(actions[key].heals)return {healing:Math.min(actions[key].item?config.items[key].healing:config.healing,target.maxHp-target.hp)};
   return {}
  }
  function queue(id,key,targetId){
   if(pending||result||!['player','enemy'].includes(phase)||actor().id!==id||!available(id).includes(key))return null;
   const a=actions[key],target=a.self?byId(id):byId(targetId);
   if(!target||!targets(id,key).includes(target.id))return null;
   const attack=odds(actor(),key,target),accuracy=attack?.accuracy??null;
   // One roll per attack, including bursts. The animation needs its destination now.
   const hit=attack?random()<accuracy:null;
   // Rolled only on a hit, once per shot. High rolls are critical, low rolls are hits.
   const shots=a.shots||1,chance=criticalChance(actor(),key,target);let criticals=0;
   if(hit&&chance)for(let i=0;i<shots;i++)if(random()>=1-chance)criticals++;
   pending={actorId:id,targetId:target.id,action:key,accuracy,hit,coverHit:hit===false&&target.covered,criticals,shots,
    baseDamage:attack?.baseDamage??0,damage:null,committed:false};
   actor().momentum-=momentum.costs?.[key]||0;
   phase='animating';return {...pending};
  }
  function impact(){
   if(!pending||pending.committed)return null;
   const a=byId(pending.actorId),target=byId(pending.targetId),spec=actions[pending.action];
   if(pending.action==='flee')pending.escaped=random()<config.escapeChance;
   if(spec.item)stock[pending.action]--;
   if(spec.grantsCover){
    a.covered=true;a.coverTurns=config.coverTurns;a.coverHp=config.coverCapacity
   }
   if(pending.action==='leave_cover')clearCover(a);
   if(pending.action==='shield')target.shielded=true;
   if(spec.heals){
    pending.healing=Math.min(spec.item?config.items[pending.action].healing:config.healing,target.maxHp-target.hp);
    target.hp+=pending.healing;
   }
   if(spec.attack){
    const {dealt,blocked}=pending.hit?strike(pending.baseDamage,target,pending.criticals,pending.shots):{dealt:0,blocked:0};
    // A missed shot ends at the barrier, even when it destroys it.
    pending.absorbed=pending.coverHit?Math.min(target.coverHp,pending.baseDamage):0;
    target.coverHp-=pending.absorbed;
    pending.shieldBlock=blocked;pending.damage=dealt;
    target.hp=Math.max(0,target.hp-pending.damage);
    if(pending.damage>0&&target.hp>0)target.momentum=Math.min(target.momentumMax,target.momentum+momentum.onDamage);
    pending.broken=target.covered&&target.coverHp===0;
    if(pending.broken||!target.hp)clearCover(target)
   }
   pending.committed=true;return {...pending};
  }
  function complete(){
   if(!pending||!pending.committed)return false;
   if(pending.escaped){pending=null;result='escaped';phase='finished';return true}
   // Count completed owner actions only, never the deployment or ATB interruptions.
   const owner=actor();
   if(!(momentum.costs?.[pending.action]>0))owner.momentum=Math.min(owner.momentumMax,owner.momentum+momentum.perAction);
   if(owner.covered&&pending.action!=='cover'&&--owner.coverTurns===0)clearCover(owner);
   pending=null;const playerAlive=roster.some(u=>u.side==='player'&&u.hp>0),enemyAlive=roster.some(u=>u.side==='enemy'&&u.hp>0);
   if(!playerAlive||!enemyAlive){result=playerAlive?'victory':'defeat';phase='finished';return true}
   if(atb){actor().gauge=0;phase='charging';advance(0)}
   else nextLiving();
   return true;
  }
  function snapshot(){return {inventory:{...stock},units:roster.map(u=>({...u,weapon:{...u.weapon,actions:[...u.weapon.actions]}})),order:upcoming(),active,current:waiting()?null:actor()?.id,turn,phase,result,pending:pending?{...pending}:null}}
  beginTurn();return {advance,setActive,snapshot,available,targets,preview,criticalChance:(id,key,targetId)=>targets(id,key).includes(targetId)?criticalChance(byId(id),key,byId(targetId)):0,queue,impact,complete};
 }
 root.CombatCore={makeBattle,actions};if(typeof module!=='undefined')module.exports=root.CombatCore;
})(typeof globalThis!=='undefined'?globalThis:this);
