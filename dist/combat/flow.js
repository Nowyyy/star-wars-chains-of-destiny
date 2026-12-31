// Déroulement d’un combat : lancement, actions, retour au jeu.
// Commun au simulateur et aux rencontres de l’histoire.
let heroTestStats={};
let testBattle=null;
// Each formation and each actor/target pairing has an independent cycle.
const takes=new Map();
function nextTake(key,count=3){
 const index=takes.has(key)?(takes.get(key)+1)%count:Math.floor(Math.random()*count);
 takes.set(key,index);
 return index
}
let simulationStorage=null;try{simulationStorage=globalThis.localStorage}catch{}
const simulationProgress=CombatProgression.createStore(simulationStorage);
const simulationTeam=TeamManagement.createStore(simulationStorage);
const combatView={returnState:null,config:null,loading:false,anim:null,enemyAt:null,lastLog:'',encounter:null};
function startTestFight(retry=false,team=retry?combatView.team:{players:simulationTeam.get().includeAurek?2:1,enemies:1,layout:'auto'}){
 if(combatView.encounter)return;
 return startBattle(retry,team,null)
}
// A narrative encounter owns its roster and stock, and receives one terminal snapshot on exit.
// The simulation controls and arbitrary replay are deliberately not available during an encounter.
function startEncounter({units,items={},layout='auto',escapeChance,onComplete,onError}={}){
 if(!Array.isArray(units)||!units.length||typeof onComplete!=='function')throw Error('Rencontre invalide');
 return startBattle(false,null,{units,items,layout,escapeChance,onComplete,onError})
}
async function startBattle(retry,team,encounter){
 if(combatView.loading||transition||(!retry&&(scene!=='walk'||paused||combatView.returnState))||retry&&!combatView.returnState)return false;
 combatView.encounter=encounter;
 if(retry){testBattle=null;for(const id of ['#tempo','#squad','#flank']){const el=$(id);if(el)el.disabled=true}}
 if(!retry){combatView.returnState={scene,zone,heading,tag:$('#tag').textContent,title:$('header h1').textContent,nodes:[...panel.childNodes]}}
 stop();locked=true;init('fight');document.querySelector('main').classList.add('test-combat');if(encounter)document.querySelector('main').classList.add('narrative-combat');$('#menu').disabled=true;
 panel.innerHTML='<p>Préparation du combat…</p>';combatView.loading=true;
 try{
  const res=await fetch('combat-config.json?v=items1',{cache:'no-store'});if(!res.ok)throw Error('Configuration indisponible');
  const cfg=await res.json();
  if(!Array.isArray(cfg.units)||!cfg.attacks||!cfg.units.some(u=>u.side==='player')||!cfg.units.some(u=>u.side==='enemy')||!Number.isFinite(cfg.coverAccuracyPenalty)||!Number.isFinite(cfg.initiativeDie)||cfg.initiativeDie<1||!['shoot','cover_shot','burst','enemy_shot'].every(k=>Number.isFinite(cfg.attacks[k]?.accuracy)&&Number.isFinite(cfg.attacks[k]?.damage)))throw Error('Configuration de combat invalide');
  combatView.barriers=new Map();combatView.hitBoxes=[];combatView.team=team;combatView.pick=null;combatView.itemsOpen=false;
  if(encounter){
   cfg.units=encounter.units.map(u=>({...u,weapon:{...u.weapon,actions:[...(u.weapon?.actions||[])]}}));
   cfg.items=Object.fromEntries(Object.entries(encounter.items).map(([id,item])=>[id,{...item}]));
   if(encounter.escapeChance!==undefined)cfg.escapeChance=encounter.escapeChance;
  }else{const originalUnits=cfg.units;cfg.units=TeamManagement.apply(buildRoster(cfg,team),{...cfg,units:originalUnits},simulationTeam)}
  combatView.look=new Map();
  combatView.slots=formation(cfg.units,Math.random,encounter?.layout??team?.layout);
  combatView.clock=performance.now();
  const foes=cfg.units.filter(u=>u.side==='enemy').length,ring=combatView.ring=Object.values(combatView.slots)[0].ring;
  const key='intro/'+(cfg.units.length-foes)+'/'+foes+'/'+ring;
  // Alternate new and original shots without repeating until the cycle ends.
  const cuts=ring?[5,3,6,4,7,0,1,2]:cfg.units.length===2?[6,0,4,1,5,2]:[4,0,6,1,5,3,2];
  if(!takes.has(key))takes.set(key,cuts.length-1);
  const take=cuts[nextTake(key,cuts.length)];
  const duration=cfg.atb&&(ring?cfg.orbitMs??6800:take>=3?5200:cfg.introMs);
  combatView.intro=duration>0&&!matchMedia('(prefers-reduced-motion: reduce)').matches?
   {start:combatView.clock,duration,take}:null;
  if(retry&&combatView.config?.atb&&cfg.atb)cfg.atb.active=combatView.config.atb.active;
  if(!encounter){cfg.units=cfg.units.map(u=>u.side==='player'?{...u,maxHp:u.maxHp+(simulationProgress.get(u.id).level-1)*5,...(u.id==="hero"?heroTestStats:{})}:u)}
  combatView.resultData=null;combatView.config=cfg;testBattle=CombatCore.makeBattle(cfg);combatView.anim=null;combatView.enemyAt=null;combatView.lastLog=testBattle.snapshot().phase==='enemy'?(team?'Initiative des droïdes':'Initiative du droïde'):'Jauge ATB pleine · Choix de l’action';combatView.loading=false;syncTestBattle();return true;
 }catch(error){testBattle=null;combatView.anim=null;combatView.enemyAt=null;combatView.loading=false;panel.innerHTML='<p>Combat indisponible.</p><div class="grid"></div>';const grid=panel.querySelector('.grid');if(encounter){grid.append(btn('Retour au jeu',()=>leaveTestFight(error),'gold'))}else grid.append(btn('Nouvel essai',()=>startTestFight(true),'gold'),btn('Retour au jeu',leaveTestFight));console.warn('[Combat]',error);return false}
}
function finishIntro(){
 if(!combatView.intro)return;
 combatView.intro=null;
 combatView.clock=performance.now();
 syncTestBattle()
}
function leaveTestFight(error=null){
 combatView.intro=null;
 if(!combatView.returnState)return;
 for(const id of ['#numbers','#squad','#flank']){const el=$(id);if(el)el.hidden=false}
 const old=combatView.returnState,encounter=combatView.encounter,result=testBattle?.snapshot();testBattle=null;combatView.anim=null;combatView.enemyAt=null;combatView.loading=false;combatView.encounter=null;locked=false;scene=old.scene;zone=old.zone;heading=old.heading;paused=false;document.querySelector('main').className=old.scene;panel.replaceChildren(...old.nodes);panel.onclick=null;$('#tag').textContent=old.tag;$('header h1').textContent=old.title;$('#menu').disabled=false;stop();combatView.returnState=null;
 if(encounter){if(result?.result)encounter.onComplete(result);else if(error)encounter.onError?.(error)}
}
function testBattleAction(key,id,ai=false){
 if(!testBattle||combatView.intro||combatView.anim||combatView.loading)return;
 const st=testBattle.snapshot(),actor=st.units.find(u=>u.id===st.current);
 if(st.phase!==(ai?'enemy':'player'))return;
 const ids=testBattle.targets(actor.id,key);
 if(!ids.length)return;
 if(!ai&&!id&&ids.length>1){combatView.pick=combatView.pick===key?null:key;syncTestBattle();return}
 const action=testBattle.queue(actor.id,key,id??ids[ai&&ids.length>1?Math.floor(Math.random()*ids.length):0]);if(!action)return;
 combatView.pick=null;combatView.itemsOpen=false;
 const live=combatView.config.atb;
 const duration=live||key.startsWith('staff_')?combatView.config.animationMs[key]:key==='burst'?1650:key==='cover'?900:1250;
 const shots=key==='burst'?[.43,.51,.59]:key.startsWith('staff_')?[.48]:[.57];
 const impacts=shots.map(t=>t+.12);
 const impactAt=key==='cover'?.48:live&&CombatCore.actions[key].attack?impacts.at(-1):.62;
 combatView.enemyAt=null;combatView.anim={...action,take:nextTake('action/'+actor.id+'/'+action.targetId),start:performance.now(),duration,shots,impacts,impactAt,hitApplied:false};
 combatView.lastLog=actor.name+' · '+CombatCore.actions[key].label+'…';syncTestBattle();
}
function tickTestBattle(now){
 if(!testBattle||combatView.loading||document.querySelector('#lineup')?.open)return;
 if(combatView.intro){
  const {start,duration}=combatView.intro;
  if(now-start>=duration)finishIntro();
  return
 }
 const dt=Math.max(0,Math.min(100,now-combatView.clock));
 combatView.clock=now;
 if(!combatView.anim&&!combatView.pick&&!combatView.itemsOpen&&testBattle.advance(dt))syncTestBattle();
 if(combatView.enemyAt!==null&&now>=combatView.enemyAt&&!combatView.anim){combatView.enemyAt=null;const enemy=testBattle.snapshot().current;testBattleAction(testBattle.available(enemy).includes('burst')?'burst':'shoot',null,true)}
 const a=combatView.anim;if(!a)return;const p=Math.max(0,Math.min(1,(now-a.start)/a.duration));
 if(!a.hitApplied&&p>=a.impactAt){const impact=testBattle.impact();a.hitApplied=true;a.hit=impact.hit;a.damage=impact.damage;a.healing=impact.healing;a.absorbed=impact.absorbed;a.broken=impact.broken;
  const st=testBattle.snapshot(),attacker=st.units.find(u=>u.id===a.actorId),target=st.units.find(u=>u.id===a.targetId);
  const label=CombatCore.actions[a.action].label;
  const effect=a.action==='flee'?(impact.escaped?'Fuite réussie':'Fuite impossible · Action consommée'):(a.action==='heal'||a.action==='medpack')?'+'+a.healing+' PV':
   a.action==='shield'?'Bouclier actif':a.action==='cover'?'Abri en place':a.action==='leave_cover'?'À découvert':
   a.coverHit?'Abri −'+a.absorbed+(a.broken?' · Détruit':''):
   !a.hit?'Échec':'−'+a.damage+' PV'+(impact.shieldBlock?' · Protection active':'');
  combatView.lastLog=label+' · '+(a.hit===false&&!a.coverHit?attacker.name:target.name)+' · '+effect;
  syncTestBattle();
 }
 if(p>=1){
  const before=testBattle.snapshot().units.find(u=>u.id===a.actorId);
  if(before.coverTurns===1&&a.action!=='cover')combatView.lastLog+=' · Fin de couverture';
  combatView.anim=null;testBattle.complete();const st=testBattle.snapshot();if(st.result)combatView.lastLog=st.result==='escaped'?'Ton équipe a quitté le combat.':st.result==='victory'?'Zone sécurisée.':'Équipe hors combat';syncTestBattle()}
}
