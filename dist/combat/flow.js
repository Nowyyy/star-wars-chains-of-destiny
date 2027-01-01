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
const simulationAttributes=CharacterAttributes.createStore(simulationStorage,id=>simulationProgress.get(id).level);
const simulationTeam=TeamManagement.createStore(simulationStorage);
// Aurek ne peut plus être retiré depuis la fiche : rétablir les anciens choix enregistrés.
if(!simulationTeam.get().includeAurek)simulationTeam.setIncluded(true);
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
function validateBattleConfig(cfg){
 const attackReady=key=>Number.isFinite(cfg.attacks[key]?.accuracy)&&Number.isFinite(cfg.attacks[key]?.damage);
 if(!Array.isArray(cfg.units)||!cfg.attacks||!cfg.units.some(u=>u.side==='player')||!cfg.units.some(u=>u.side==='enemy')||
  !Number.isFinite(cfg.coverAccuracyPenalty)||!Number.isFinite(cfg.initiativeDie)||cfg.initiativeDie<1||
  !['shoot','cover_shot','burst','enemy_shot'].every(attackReady))throw Error('Configuration de combat invalide')
}
async function loadBattleConfig(){
 const res=await fetch('combat-config.json?v=items1',{cache:'no-store'});if(!res.ok)throw Error('Configuration indisponible');
 const cfg=await res.json();validateBattleConfig(cfg);return cfg
}
function applyEncounter(cfg,encounter){
 cfg.units=encounter.units.map(u=>({...u,weapon:{...u.weapon,actions:[...(u.weapon?.actions||[])]}}));
 cfg.items=Object.fromEntries(Object.entries(encounter.items).map(([id,item])=>[id,{...item}]));
 if(encounter.escapeChance!==undefined)cfg.escapeChance=encounter.escapeChance
}
// Level, attributes, then the development overrides of the hero.
function trainedUnit(u){
 const bonus=simulationAttributes.bonus(u.id);
 return {...u,maxHp:u.maxHp+(simulationProgress.get(u.id).level-1)*5+bonus.maxHp,accuracyBonus:bonus.accuracy,
  evasion:(u.evasion??0)+bonus.evasion,defense:(u.defense??0)+bonus.defense,...(u.id==='hero'?heroTestStats:{})}
}
// Simulator only: equipment, levels and the development overrides of the hero.
function applySimulation(cfg,team){
 const originalUnits=cfg.units;
 const units=TeamManagement.apply(buildRoster(cfg,team),{...cfg,units:originalUnits},simulationTeam);
 cfg.units=units.map(u=>u.side!=='player'?u:trainedUnit(u))
}
function chooseIntro(cfg,ring,clock){
 const foes=cfg.units.filter(u=>u.side==='enemy').length;
 const key='intro/'+(cfg.units.length-foes)+'/'+foes+'/'+ring;
 // Alternate new and original shots without repeating until the cycle ends.
 const cuts=ring?[5,3,6,4,7,0,1,2]:cfg.units.length===2?[6,0,4,1,5,2]:[4,0,6,1,5,3,2];
 if(!takes.has(key))takes.set(key,cuts.length-1);
 const take=cuts[nextTake(key,cuts.length)];
 const duration=cfg.atb&&(ring?cfg.orbitMs??6800:take>=3?5200:cfg.introMs);
 return duration>0&&!matchMedia('(prefers-reduced-motion: reduce)').matches?{start:clock,duration,take}:null
}
function showBattleError(encounter,error){
 const grid=node('div','grid');
 if(encounter)grid.append(btn('Retour au jeu',()=>leaveTestFight(error),'gold'));
 else grid.append(btn('Nouvel essai',()=>startTestFight(true),'gold'),btn('Retour au jeu',()=>leaveTestFight()));
 panel.replaceChildren(node('p','','Combat indisponible.'),grid);
 console.warn('[Combat]',error)
}
async function startBattle(retry,team,encounter){
 if(combatView.loading||transition)return false;
 if(retry?!combatView.returnState:scene!=='walk'||paused||combatView.returnState)return false;
 combatView.encounter=encounter;
 if(retry){
  testBattle=null;
  for(const id of ['#tempo','#squad','#flank']){const el=$(id);if(el)el.disabled=true}
 }else combatView.returnState={scene,zone,heading,tag:$('#tag').textContent,title:$('header h1').textContent,nodes:[...panel.childNodes]};
 stop();locked=true;init('fight');
 const {classList}=document.querySelector('main');
 classList.add('test-combat');if(encounter)classList.add('narrative-combat');
 $('#menu').disabled=true;
 panel.replaceChildren(node('p','','Préparation du combat…'));combatView.loading=true;
 try{
  const cfg=await loadBattleConfig();
  if(encounter)applyEncounter(cfg,encounter);else applySimulation(cfg,team);
  if(retry&&combatView.config?.atb&&cfg.atb)cfg.atb.active=combatView.config.atb.active;
  const clock=performance.now(),slots=formation(cfg.units,Math.random,encounter?.layout??team?.layout);
  const {ring}=Object.values(slots)[0];
  Object.assign(combatView,{team,clock,slots,ring,config:cfg,intro:chooseIntro(cfg,ring,clock),
   barriers:new Map(),look:new Map(),hitBoxes:[],pick:null,itemsOpen:false,resultData:null,anim:null,enemyAt:null});
  testBattle=CombatCore.makeBattle(cfg);
  combatView.lastLog=testBattle.snapshot().phase!=='enemy'?'Jauge ATB pleine · Choix de l’action':team?'Initiative des droïdes':'Initiative du droïde';
  combatView.loading=false;syncTestBattle();return true
 }catch(error){
  testBattle=null;Object.assign(combatView,{anim:null,enemyAt:null,loading:false});
  showBattleError(encounter,error);return false
 }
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
 const {returnState:old,encounter}=combatView,result=testBattle?.snapshot();
 testBattle=null;Object.assign(combatView,{anim:null,enemyAt:null,loading:false,encounter:null,returnState:null});
 ({scene,zone,heading}=old);locked=paused=false;
 document.querySelector('main').className=old.scene;panel.replaceChildren(...old.nodes);panel.onclick=null;
 $('#tag').textContent=old.tag;$('header h1').textContent=old.title;$('#menu').disabled=false;stop();
 if(!encounter)return;
 if(result?.result)encounter.onComplete(result);else if(error)encounter.onError?.(error)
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
function impactMessage(a,impact,st){
 const attacker=st.units.find(u=>u.id===a.actorId),target=st.units.find(u=>u.id===a.targetId);
 const effect=a.action==='flee'?(impact.escaped?'Fuite réussie':'Fuite impossible · Action consommée'):(a.action==='heal'||a.action==='medpack')?'+'+a.healing+' PV':
  a.action==='shield'?'Bouclier actif':a.action==='cover'?'Abri en place':a.action==='leave_cover'?'À découvert':
  a.coverHit?'Abri −'+a.absorbed+(a.broken?' · Détruit':''):
  !a.hit?'Échec':'−'+a.damage+' PV'+(impact.shieldBlock?' · Protection active':'');
 return CombatCore.actions[a.action].label+' · '+(a.hit===false&&!a.coverHit?attacker.name:target.name)+' · '+effect
}
function applyImpact(a){
 const impact=testBattle.impact(),{hit,damage,healing,absorbed,broken}=impact;
 Object.assign(a,{hitApplied:true,hit,damage,healing,absorbed,broken});
 combatView.lastLog=impactMessage(a,impact,testBattle.snapshot());syncTestBattle()
}
function finishAction(a){
 const actor=testBattle.snapshot().units.find(u=>u.id===a.actorId);
 if(actor.coverTurns===1&&a.action!=='cover')combatView.lastLog+=' · Fin de couverture';
 combatView.anim=null;testBattle.complete();syncTestBattle()
}
function tickTestBattle(now){
 if(!testBattle||combatView.loading||document.querySelector('#lineup')?.open)return;
 if(combatView.intro){
  if(now-combatView.intro.start>=combatView.intro.duration)finishIntro();
  return
 }
 const dt=Math.max(0,Math.min(100,now-combatView.clock));
 combatView.clock=now;
 if(!combatView.anim&&!combatView.pick&&!combatView.itemsOpen&&testBattle.advance(dt))syncTestBattle();
 if(combatView.enemyAt!==null&&now>=combatView.enemyAt&&!combatView.anim){
  combatView.enemyAt=null;
  const enemy=testBattle.snapshot().current;
  testBattleAction(testBattle.available(enemy).includes('burst')?'burst':'shoot',null,true)
 }
 const a=combatView.anim;if(!a)return;
 const p=clamp01((now-a.start)/a.duration);
 if(!a.hitApplied&&p>=a.impactAt)applyImpact(a);
 if(p>=1)finishAction(a)
}
