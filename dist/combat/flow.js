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
// Numéros 10 et plus : openings.js ; les autres : battle-stage.js.
// Mises en scène du lancement, tirées au hasard comme un paquet de cartes : toutes passent avant qu'une seule revienne.
const INTROS={cercle:[0,1,2,3,4,5,6,7,12,13,14,15],duel:[0,1,2,4,5,6,10,11,12,13,14,15],groupe:[0,1,2,3,4,5,6,10,11,12,13,14,15]},introDecks=new Map();
let lastIntro='';
function drawIntro(kind){
 // Jamais deux fois de suite la même, même d'un duel à un combat de groupe.
 const family=kind==='cercle'?'cercle':'face',unseen=()=>introDecks.get(kind)?.filter(take=>family+take!==lastIntro)||[];
 if(!unseen().length)introDecks.set(kind,[...INTROS[kind]]);
 const deck=introDecks.get(kind),pool=unseen();
 const take=pool[Math.floor(Math.random()*pool.length)];
 deck.splice(deck.indexOf(take),1);lastIntro=family+take;return take
}
let simulationStorage=null;try{simulationStorage=globalThis.localStorage}catch{}
const simulationProgress=CombatProgression.createStore(simulationStorage);
const simulationAttributes=CharacterAttributes.createStore(simulationStorage,id=>simulationProgress.get(id).level);
const simulationTeam=TeamManagement.createStore(simulationStorage);
// Aurek ne peut plus être retiré depuis la fiche : rétablir les anciens choix enregistrés.
if(!simulationTeam.get().includeAurek)simulationTeam.setIncluded(true);
const combatView={returnState:null,config:null,loading:false,anim:null,enemyAt:null,history:[],target:null,commands:[],encounter:null};
function startTestFight(retry=false,team=retry?combatView.team:{players:simulationTeam.get().includeAurek?2:1,enemies:1,layout:'auto'}){
 if(combatView.encounter)return;
 return startBattle(retry,team,null)
}
// A narrative encounter owns its roster and stock, and receives one terminal snapshot on exit.
// The simulation controls and arbitrary replay are deliberately not available during an encounter.
// « loot » : butin scripté, {id, credits, items:[{id,quantity}], random:false pour couper l'aléatoire}.
function startEncounter({units,items={},layout='auto',escapeChance,loot=null,onComplete,onError}={}){
 if(!Array.isArray(units)||!units.length||typeof onComplete!=='function')throw Error('Rencontre invalide');
 if(loot)checkScriptedLoot(loot);
 return startBattle(false,null,{units,items,layout,escapeChance,loot,onComplete,onError})
}
function validateBattleConfig(cfg){
 const attackReady=key=>Number.isFinite(cfg.attacks[key]?.accuracy)&&Number.isFinite(cfg.attacks[key]?.damage);
 if(!Array.isArray(cfg.units)||!cfg.attacks||!cfg.units.some(u=>u.side==='player')||!cfg.units.some(u=>u.side==='enemy')||
  !Number.isFinite(cfg.coverAccuracyPenalty)||!Number.isFinite(cfg.initiativeDie)||cfg.initiativeDie<1||
  !['shoot','cover_shot','burst','enemy_shot'].every(attackReady))throw Error('Configuration de combat invalide');
 Loot.validate(cfg.loot??{})
}
async function loadBattleConfig(){
 const res=await fetch('combat-config.json?v=butin3',{cache:'no-store'});if(!res.ok)throw Error('Configuration indisponible');
 const cfg=await res.json();validateBattleConfig(cfg);return cfg
}
function applyEncounter(cfg,encounter){
 const offered=cfg.items||{},owned=ownedBactas(cfg);
 cfg.units=encounter.units.map(u=>({...u,weapon:{...u.weapon,actions:[...(u.weapon?.actions||[])]}}));
 cfg.items=Object.fromEntries(Object.entries(encounter.items).map(([id,item])=>[id,{...item}]));
 // Les bactas du groupe, sauf si la rencontre impose son propre stock.
 for(const [key,quantity] of Object.entries(owned))if(!cfg.items[key]&&offered[key]&&quantity)cfg.items[key]={...offered[key],quantity,owned:true};
 if(encounter.escapeChance!==undefined)cfg.escapeChance=encounter.escapeChance
}
// Level, attributes, then the development overrides of the hero.
function trainedUnit(u){
 const bonus=simulationAttributes.bonus(u.id);
 return {...u,maxHp:u.maxHp+(simulationProgress.get(u.id).level-1)*5+bonus.maxHp,accuracyBonus:bonus.accuracy,technique:simulationAttributes.value(u.id,'technique'),
  evasion:(u.evasion??0)+bonus.evasion,defense:(u.defense??0)+bonus.defense,...(u.id==='hero'?heroTestStats:{})}
}
// Simulator only: equipment, levels and the development overrides of the hero.
function applySimulation(cfg,team){
 const originalUnits=cfg.units;
 const units=TeamManagement.apply(buildRoster(cfg,team),{...cfg,units:originalUnits},simulationTeam);
 cfg.units=units.map(u=>u.side!=='player'?u:trainedUnit(u))
}
function chooseIntro(cfg,ring,clock){
 const take=drawIntro(ring?'cercle':cfg.units.length===2?'duel':'groupe');
 const duration=cfg.atb&&(Openings.LENGTH[take]??(ring?cfg.orbitMs??6800:take>=3?5200:cfg.introMs));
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
  clearFoeTags()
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
   barriers:new Map(),look:new Map(),hitBoxes:[],pick:null,target:null,history:[],itemsOpen:false,resultData:null,anim:null,enemyAt:null});
  testBattle=CombatCore.makeBattle(cfg);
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
 clearFoeTags();
 const {returnState:old,encounter}=combatView,result=testBattle?.snapshot();
 testBattle=null;Object.assign(combatView,{anim:null,enemyAt:null,loading:false,encounter:null,returnState:null});
 ({scene,zone,heading}=old);locked=paused=false;
 document.querySelector('main').className=old.scene;panel.replaceChildren(...old.nodes);panel.onclick=null;
 $('#tag').textContent=old.tag;$('header h1').textContent=old.title;$('#menu').disabled=false;stop();
 if(!encounter)return;
 if(result?.result)encounter.onComplete(result);else if(error)encounter.onError?.(error)
}
// Depuis l'interface : une action dirigée passe par le choix de la cible.
function chooseAction(key){
 if(!testBattle||combatView.intro||combatView.anim||combatView.loading)return;
 const st=testBattle.snapshot();if(st.phase!=='player')return;
 const ids=testBattle.targets(st.current,key);if(!ids.length)return;
 if(CombatCore.actions[key].self){testBattleAction(key);return}
 combatView.pick=key;combatView.target=ids.includes(combatView.target)?combatView.target:ids[0];syncTestBattle()
}
function selectTarget(id){
 if(!combatView.pick||!testBattle.targets(testBattle.snapshot().current,combatView.pick).includes(id))return;
 combatView.target=id;syncTestBattle()
}
function confirmTarget(){if(combatView.pick)testBattleAction(combatView.pick,combatView.target)}
function testBattleAction(key,id,ai=false){
 if(!testBattle||combatView.intro||combatView.anim||combatView.loading)return;
 const st=testBattle.snapshot(),actor=st.units.find(u=>u.id===st.current);
 if(st.phase!==(ai?'enemy':'player'))return;
 const ids=testBattle.targets(actor.id,key);
 if(!ids.length)return;
 if(!ai&&!id&&ids.length>1){chooseAction(key);return}
 const action=testBattle.queue(actor.id,key,id??ids[ai&&ids.length>1?Math.floor(Math.random()*ids.length):0]);if(!action)return;
 combatView.pick=null;combatView.itemsOpen=false;
 const live=combatView.config.atb,staff=key.startsWith('staff_')?Staff.times():null;
 const duration=staff?staff.duration:live?combatView.config.animationMs[key]:key==='burst'?1650:key==='cover'?900:1250;
 const shots=key==='burst'?[.43,.51,.59]:staff?staff.shots:[.57];
 const impacts=staff?.impacts??shots.map(t=>t+.12);
 const impactAt=staff?impacts[0]:key==='cover'?.48:live&&CombatCore.actions[key].attack?impacts.at(-1):.62;
 combatView.enemyAt=null;combatView.anim={...action,take:nextTake('action/'+actor.id+'/'+action.targetId),start:performance.now(),duration,shots,impacts,impactAt,hitApplied:false};
 combatView.history.push(historyEntry(action,st));syncTestBattle();
}
const withArticle=name=>/^(Droïde|Clone)/.test(name)?'le '+lowerFirst(name):name;
const possessive=name=>/^(Droïde|Clone)/.test(name)?'du '+lowerFirst(name):ofName(name);
// Chaque ligne suit un personnage du groupe : ce qu'il fait ou ce qu'il subit.
function historyEntry(a,st){
 const actor=st.units.find(u=>u.id===a.actorId),target=st.units.find(u=>u.id===a.targetId),{label,self,attack}=CombatCore.actions[a.action];
 if(actor.side==='enemy')return {icon:'dodge',name:target.name,text:label+' '+possessive(actor.name),result:'…',tone:''};
 return {icon:attack?(a.action.startsWith('staff_')?'sword':'target'):CombatCore.actions[a.action].heals?'heart':a.action==='flee'?'leave':'shield',
  name:actor.name,text:label+(self||target.id===actor.id?'':' sur '+withArticle(target.name)),result:'…',tone:''}
}
function impactResult(a,impact){
 if(a.action==='flee')return impact.escaped?['Réussie','good']:['Échec',''];
 if(CombatCore.actions[a.action].heals)return ['+'+a.healing+' PV','good'];
 if(!CombatCore.actions[a.action].attack)return [a.action==='leave_cover'?'À découvert':'En place','good'];
 if(a.coverHit)return ['Abri −'+a.absorbed+(a.broken?', détruit':''),''];
 if(!a.hit)return ['Raté',''];
 return a.criticals?[criticalLabel(a)+' −'+a.damage+' PV','critical']:['−'+a.damage+' PV','bad']
}
// « Critique », ou le nombre de tirs critiques d'une rafale.
const criticalLabel=a=>'Critique'+(a.criticals>1?' × '+a.criticals:'');
function shakeScreen(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 document.querySelector('main').animate?.([0,-5,4,-3,2,0].map((x,i)=>({transform:'translate('+x+'px,'+(i%2?2:-1)*Math.abs(x)/5+'px)'})),{duration:280,easing:'ease-out'})
}
function applyImpact(a){
 const impact=testBattle.impact(),{hit,damage,healing,absorbed,broken,criticals}=impact;
 Object.assign(a,{hitApplied:true,hit,damage,healing,absorbed,broken,criticals});
 const target=testBattle.snapshot().units.find(u=>u.id===a.targetId);
 if(hit&&!target.hp)a.holdUntil=a.start+a.impactAt*a.duration+1000*Motion.DEATHS[Motion.deathStyle(target.side==='enemy'?'droid':'human',a.criticals>0)];
 const entry=combatView.history.at(-1);if(entry)[entry.result,entry.tone]=impactResult(a,impact);
 syncTestBattle();
 if(a.criticals&&a.damage)shakeScreen()
}
function finishAction(a){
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
 // Une mort se joue en entier avant la suite ; les jauges sont déjà à l'arrêt.
 if(p>=1&&now>=(a.holdUntil||0))finishAction(a)
}
