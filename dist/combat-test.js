/* Shared encounter presentation, used for both the simulator and future narrative encounters. */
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
function buildRoster(cfg,team){
 if(typeof team!=='object'||!team){
  if(team){cfg.units[1].name='B1-01';cfg.units.push(...cfg.reinforcements)}
  if(team==='flank')cfg.units.push(...cfg.flankers);
  return cfg.units
 }
 if(![team.players,team.enemies].every(n=>Number.isInteger(n)&&n>=1&&n<=4))throw Error("Effectifs hors limites");
 const list=[...cfg.units,...cfg.reinforcements,...cfg.flankers],out=[];
 for(const side of ['player','enemy']){
  const pool=list.filter(u=>u.side===side),count=side==='player'?team.players:team.enemies;
  for(let i=0;i<count;i++)out.push({...pool[Math.min(i,pool.length-1)],
   id:pool[i]?.id??side+i,name:pool[i]?.name??(side==='player'?'Allié ':'B1-')+(i+1)})
 }
 return out
}
function editRoster(st){
 const dialog=$('#lineup'),players=$('#players'),enemies=$('#enemies'),layout=$('#layout');
 for(const select of [players,enemies]){
  select.replaceChildren();for(let n=1;n<=4;n++)select.add(new Option(String(n),String(n)))
 }
 players.value=st.units.filter(u=>u.side==='player').length;enemies.value=st.units.length-Number(players.value);
 layout.value=combatView.team?.layout??'auto';dialog.returnValue='cancel';
 $('#cancelSetup').onclick=()=>dialog.close('cancel');
 dialog.onclose=()=>{combatView.clock=performance.now();if(dialog.returnValue==='start')
  startTestFight(true,{players:+players.value,enemies:+enemies.value,layout:layout.value})};
 dialog.showModal()
}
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
function unitInfo(u){const item=document.createElement('div');item.className='unit';const name=document.createElement('strong');name.textContent=u.name;const hp=document.createElement('b');hp.textContent=u.hp+' / '+u.maxHp+' PV';const bar=document.createElement('i'),fill=document.createElement('em');fill.style.width=(100*u.hp/u.maxHp)+'%';bar.append(fill);const status=document.createElement('span');status.className='sub';status.textContent=!u.hp?'K.O.':u.covered?'Abri · '+u.coverHp+' / '+combatView.config.coverCapacity+' · '+u.coverTurns+' t.':u.shielded?'Protection':'À découvert';item.append(name,hp,bar,status);
 {
  const momentum=document.createElement('span');momentum.className='momentum';
  const max=u.momentumMax??combatView.config.momentum?.max??2;
  momentum.setAttribute('aria-label','Réserve '+u.momentum+' sur '+max);
  momentum.textContent=Array.from({length:max},(_,i)=>i<u.momentum?'●':'○').join(' ');
  status.append(momentum)
 }
 if(u.gauge!=null){
  const meter=document.createElement('i'),level=document.createElement('em');
  meter.className='atb';meter.append(level);
  combatView.meters.set(u.id,level);item.append(meter);
  item.className+=' '+u.side;
  if(u.covered||u.shielded)item.className+=' protected';
 }
 return item}
function renderCombatResult(st){
 if(!combatView.resultData)combatView.resultData={awards:combatView.encounter?[]:simulationProgress.award(st.units,st.result)};
 document.querySelector('main').classList.add('combat-result');
 const result=st.result,titleText=result==='victory'?'Victoire':result==='defeat'?'Défaite':'Fuite réussie';
 title(combatView.encounter?combatView.returnState.tag:'GEBOTH  //  SIMULATION',titleText);
 panel.replaceChildren();
 const box=document.createElement('div');box.className='result-content';
 const label=document.createElement('small');label.textContent=combatView.encounter?'FIN DU COMBAT':'SIMULATION · FIN DU COMBAT';
 const heading=document.createElement('h2');heading.textContent=titleText;
 const description=document.createElement('p');description.textContent=result==='victory'?(combatView.encounter?'Combat terminé.':'Expérience gagnée par chaque participant.'):result==='defeat'?'Ton équipe a été vaincue.':'Ton équipe a quitté le combat.';
 box.append(label,heading,description);
 if(result==='victory'&&combatView.encounter){const note=document.createElement('p');note.textContent='Gains d’expérience du mode histoire à définir.';box.append(note)}
 if(result==='victory'&&!combatView.encounter){
  const list=document.createElement('div');list.className='result-awards';
  for(const entry of combatView.resultData.awards){
   const row=document.createElement('div');row.className='result-award';
   const name=document.createElement('strong');name.textContent=entry.name;
   const level=document.createElement('span');level.textContent='Niveau '+entry.after.level+(entry.after.level>entry.before.level?' · Niveau supérieur !':'');
   const xp=document.createElement('span');xp.textContent='+'+entry.gain+' EXP · '+entry.after.xp+' / '+entry.needed+' EXP';
   const track=document.createElement('div');track.className='result-xp-track';const fill=document.createElement('div');fill.className='result-xp-fill';fill.style.width=(100*entry.after.xp/entry.needed)+'%';track.append(fill);
   row.append(name,level,xp,track);list.append(row)
  }box.append(list);
  const note=document.createElement('p');note.className='result-note';note.textContent='Progression de simulation, séparée de l’histoire.';box.append(note)
 }
 const controls=document.createElement('div');controls.className='result-actions';
 if(combatView.encounter)controls.append(btn('Continuer',()=>leaveTestFight(),'gold'));
 else controls.append(btn('Nouveau combat',()=>startTestFight(true),'gold'),btn('Retour au jeu',leaveTestFight));
 box.append(controls);panel.append(box)
}
function syncTestBattle(){
 if(!testBattle)return;const st=testBattle.snapshot(),hero=st.units.find(u=>u.side==='player');
 if(st.result){renderCombatResult(st);return}
 const active=st.units.find(u=>u.id===st.current);const moving=st.phase==='animating',charging=st.phase==='charging';
 const intro=!!combatView.intro;
 const foeCount=st.units.filter(u=>u.side==='enemy').length;
 const action=moving?CombatCore.actions[st.pending.action].label:'';
 title(combatView.encounter?combatView.returnState.tag:'GEBOTH  //  SPATIOPORT',intro?(combatView.ring?'Encerclement':'Début du combat'):st.result?(st.result==='escaped'?'Fuite réussie':st.result==='victory'?'Victoire':'Défaite'):
  moving?action:charging?'Recharge ATB':active.side==='enemy'?'Tour du droïde':active.id==='hero'?'Ton tour':'Tour de '+active.name);
 const numbers=$('#numbers');
 if(numbers){numbers.hidden=!!combatView.encounter;numbers.textContent='Effectifs '+(st.units.length-foeCount)+' × '+foeCount;
 numbers.disabled=!!combatView.encounter||intro||moving||st.phase==='enemy'||!!combatView.pick;
 numbers.onclick=()=>{if(!numbers.disabled)editRoster(st)}}
 const mode=$('#tempo');
 if(mode){
  mode.textContent=st.active?'ATB · Actif':'ATB · Attente';
  mode.disabled=intro||combatView.loading||moving||!!st.result;
  mode.onclick=()=>{combatView.config.atb.active=!st.active;testBattle.setActive(!st.active);syncTestBattle()}
 }
 const toggle=$('#squad');
 if(toggle){
  toggle.hidden=!!combatView.encounter;toggle.textContent=combatView.team===true?'Duel':'Équipe 2 × 2';
  toggle.disabled=!!combatView.encounter||intro||!!combatView.anim||st.phase==='enemy';
  toggle.onclick=()=>{if(!toggle.disabled)startTestFight(true,combatView.team!==true)}
 }
 const flank=$('#flank');
 if(flank){
  flank.hidden=!!combatView.encounter;flank.textContent=combatView.team==='flank'?'Duel':'Encerclement';
  flank.disabled=!!combatView.encounter||intro||!!combatView.anim||st.phase==='enemy';
  flank.onclick=()=>{if(!flank.disabled)startTestFight(true,combatView.team==='flank'?false:'flank')}
 }
 combatView.meters=new Map();
 panel.replaceChildren();
 const stats=document.createElement('div');stats.className='stats';
 stats.className='combat-teams';
 for(const side of ['player','enemy']){
  const section=document.createElement('section');section.className='combat-side '+side;
  section.setAttribute('aria-label',side==='player'?'Alliés':'Ennemis');
  const group=document.createElement('div');group.className='stats';
  for(const u of st.units.filter(u=>u.side===side)){
   const item=unitInfo(u);if(u.id===st.current&&!st.result)item.className+=' current';
   const selectable=st.phase==='player'&&!combatView.anim&&combatView.pick&&testBattle.targets(active.id,combatView.pick).includes(u.id);
   if(selectable){
    item.className+=' targetable';item.tabIndex=0;
    item.setAttribute('role','button');item.setAttribute('aria-label','Cibler '+u.name+' · '+u.hp+' PV');
    const choose=()=>{if(combatView.pick)testBattleAction(combatView.pick,u.id)};
    item.onclick=choose;
    item.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();choose()}}
   }else if(combatView.pick)item.className+=' unavailable';
   group.append(item)
  }
  section.append(group);stats.append(section)
 }
 panel.append(stats);paintMeters(st);
 const logNode=document.createElement('div');logNode.id='log';logNode.setAttribute('role','status');logNode.textContent=combatView.lastLog;panel.append(logNode);
 const grid=document.createElement('div');grid.className='grid';panel.append(grid);
 if(intro){
  logNode.textContent=combatView.ring?foeCount+' droïdes autour de ton équipe.':foeCount===2?'Deux droïdes en approche.':'Un droïde en approche.';
  grid.className+=' opening';
  grid.append(btn('Accès direct au combat',finishIntro));return
 }
 if(st.result){if(combatView.encounter)grid.append(btn('Continuer',()=>leaveTestFight(),'gold'));else grid.append(btn('Nouveau combat',()=>startTestFight(true),'gold'),btn('Retour au jeu',leaveTestFight));return}
 if(combatView.pick){
  const key=combatView.pick;
  logNode.textContent=CombatCore.actions[key].label+' · Choisis '+(CombatCore.actions[key].ally?'un allié':'un ennemi')+' sur sa fiche de PV';
 }
 if(combatView.itemsOpen){
  grid.className+=' items-menu';
  if(!combatView.pick)logNode.textContent='Objets · Une utilisation consomme une action';
  for(const key of ['medpack','grenade']){
   const item=combatView.config.items?.[key];if(!item)continue;
   const b=btn(item.label+' × '+st.inventory[key],()=>testBattleAction(key));
   b.setAttribute('aria-pressed',String(combatView.pick===key));
   b.disabled=st.phase!=='player'||!!combatView.anim||!testBattle.targets(active?.id,key).length;grid.append(b)
  }
  grid.append(btn('Retour',()=>{combatView.pick=null;combatView.itemsOpen=false;syncTestBattle()}));return
 }
 grid.className+=' combat-commands';
 let combatSlot=0;
 for(const key of ['shoot','cover','burst','cover_shot','leave_cover','staff_strike','staff_heavy','heal','shield']){
  const actor=active?.side==='player'?active:hero;
  if(!testBattle.available(actor.id,{includeUnaffordable:true}).includes(key))continue;
  const action=CombatCore.actions[key],b=btn(action.label,()=>testBattleAction(key));b.style.gridColumn=String(2+combatSlot%2);b.style.gridRow=String(1+Math.floor(combatSlot/2));combatSlot++;b.setAttribute('aria-pressed',String(combatView.pick===key));const cost=combatView.config.momentum?.costs?.[key]||0;
  if(cost){b.textContent=action.label+' · '+Array(cost).fill('●').join('');b.setAttribute('aria-label',action.label+' · '+cost+' pastilles');if(actor.momentum<cost)b.title='Pastilles insuffisantes';}
  b.disabled=st.phase!=='player'||!!combatView.anim||actor.momentum<cost;grid.append(b)
 }
 if(Object.keys(combatView.config.items||{}).length){
  const b=btn('Objets',()=>{combatView.pick=null;combatView.itemsOpen=true;syncTestBattle()});
  b.className='utility objects-command';b.disabled=st.phase!=='player'||!!combatView.anim;grid.append(b)
 }
 if(combatView.config.escapeChance!=null){
  const b=btn('Fuite',()=>testBattleAction('flee'),'utility flee-command');
  b.setAttribute('aria-label','Tentative de fuite');
  b.disabled=st.phase!=='player'||!!combatView.anim;grid.append(b)
 }
 if(st.phase==='enemy'&&!combatView.anim&&combatView.enemyAt===null)combatView.enemyAt=performance.now()+650;
}
function cancelTarget(){combatView.pick=null;combatView.itemsOpen=false;syncTestBattle()}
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
function paintMeters(st){
 for(const u of st.units){
  const level=combatView.meters.get(u.id);
  if(!level)continue;
  const charge=!u.hp||st.pending?.actorId===u.id?0:u.gauge;
  level.style.transform='scaleX('+charge+')';
  level.className=charge>=1?'ready':''
 }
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
const clamp01=n=>Math.min(1,Math.max(0,n));
const easeBattle=n=>{const t=clamp01(n);return t*t*(3-2*t)};
// Coordinates are rolled once, then projected again on viewport changes.
function formation(units,random=Math.random,layout='auto'){
 const enemies=units.filter(u=>u.side==='enemy').length,players=units.length-enemies;
 const ring=enemies>=3&&layout!=='line',slots={};
 const flip=random()<.5?-1:1,shift=Math.floor(random()*enemies);
 const slope=flip*(.025+random()*(units.length===2?.21:.067));
 let ally=0,enemy=0;
 for(const u of units){
  const bot=u.side==='enemy',back=bot?enemy++:ally++,count=bot?enemies:players;
  let laneX,laneY,rest;const sign=bot?-1:1;
  if(ring&&bot){
   const angle=(back+shift)*2*Math.PI/count;
   laneX=.5-.41*Math.sin(angle);laneY=.626-.207*Math.cos(angle);
   rest=Math.atan2(.5-laneX,(.626-laneY)*1.94)
  }else if(ring){
   const angle=(back*2*Math.PI/count+.22)*flip;
   laneX=.5+(count===1?0:count===2?.138:.19)*Math.cos(angle);
   laneY=.626+(count===1?0:count===2?.12:.092)*Math.sin(angle);
   rest=Math.atan2(Math.cos(angle),Math.sin(angle))
  }else{
   const rows=Math.min(3,count),cols=Math.ceil(count/rows),col=Math.floor(back/rows);
   const inCol=Math.min(rows,count-col*rows),row=back%rows-(inCol-1)/2;
   laneX=(bot?.792:.208)+sign*(col-(cols-1)/2)*.185;
   laneY=.651+flip*row*(inCol===3?.168:.284)-sign*slope/2;
  }
  slots[u.id]={laneX:laneX+(random()-.5)*.008,laneY:laneY+(random()-.5)*.01,
   bot,back,ring,sign:ring?(laneX>.5?-1:1)*(bot?1:-1):sign,rest}
 }
 return slots
}
function combatScale(w,h,slots){
 const all=Object.values(slots),enemies=all.filter(u=>u.bot).length,players=all.length-enemies;
 if(all[0].ring)return Math.min(w/242,h/247)/Math.max(1,players/3.3,enemies/5);
 const count=Math.max(enemies,players),d=count===1?[134,142]:count===2?[163,195]:count===3?[200,259]:[257,280];
 return Math.min(w/d[0],h/d[1])
}
// Keep a world-space gaze independent of camera position and drawing order.
function watchOpponent(unit,units,slots,look,now,opening){
 const slot=slots[unit.id];
 let state=look.get(unit.id);
 const depth=slot.ring?1.94:1.45;
 if(unit.hp){
  let nearest=null,best=Infinity;
  for(const other of units){
   if(!other.hp||other.side===unit.side)continue;
   const dest=slots[other.id];
   const dist=Math.hypot(dest.laneX-slot.laneX,(dest.laneY-slot.laneY)*depth);
   if(dist<best){nearest=other.id;best=dist}
  }
  if(nearest!=null&&nearest!==state?.target){
   state={target:nearest,start:now,from:state?.angle};
   look.set(unit.id,state)
  }
 }
 if(!state)return slot.rest??slot.sign*Math.PI/2;
 const target=slots[state.target];
 const ratio=depth+(1.94-depth)*(opening?.blend||0);
 const desired=Math.atan2(target.laneX-slot.laneX,(target.laneY-slot.laneY)*ratio);
 const from=state.from??desired;
 state.angle=from+Math.atan2(Math.sin(desired-from),Math.cos(desired-from))*easeBattle((now-state.start)/340);
 return state.angle
}
function viewHeading(angle,point,opening,width){
 // Off-axis perspective changes which side of a model the camera sees.
 const parallax=opening?.street?Math.atan((point.x/width-.5)*.78/.94)*opening.blend:0;
 return angle+(opening?.angle??opening?.yaw??0)+parallax
}
function battleHeading(slot,target,progress){
 const rest=slot.rest??slot.sign*(slot.bot?.77:1);
 if(!target||!progress)return rest;
 // Recover ground depth from the projected lanes, independently of screen ratio.
 const facing=Math.atan2(target.laneX-slot.laneX,(target.laneY-slot.laneY)*(slot.ring?1.94:1.45));
 return rest+Math.atan2(Math.sin(facing-rest),Math.cos(facing-rest))*Math.round(progress*24)/24;
}
// A missed shot clears the head silhouette and remains close to the target.
function missedShotEndpoint(from,to,index=0){
 const side=Math.sign(to.x-from.x)||1;
 return {x:to.x+side*(4+(index%2)*2)*to.size,y:to.top-2.5*to.size}
}
function strikeOffset(index,count){
 return count===3?[[0,1.3],[-.9,-1.2],[.6,0]][index]:[0,0]
}
function hitResponse(a,t){
 if(!a?.hit)return 0;
 return Math.max(...a.impacts.map((at,k)=>{
  const last=k===a.impacts.length-1;
  return (last?1:.64)*Math.sin(Math.PI*clamp01((t-at)/(last?.18:.071)))
 }))
}
// The idle loops share cached poses but run out of phase across the formation.
function idleMotion(now,slot,weight){
 const {bot,back}=slot;
 const period=bot?3850:3400;
 const t=(Math.floor((now/period+(back?.37:0))*72)%72)/72;
 const wave=t*Math.PI*2;
 const pulse=(a,b,c,d)=>easeBattle((t-a)/(b-a))-easeBattle((t-c)/(d-c));
 const strength=Math.round(weight*16)/16;
 if(!strength)return {};
 if(bot){
  const scan=pulse(.08,.18,.29,.4)-.64*pulse(.58,.65,.76,.87);
  const check=pulse(.43,.51,.56,.67);
  return {scan:strength*scan*.035,nod:strength*(check*.16-scan*.045),
    lean:strength*(scan*.34-check*.42),grip:strength*(.45+.84*check+.28*scan)}
 }
 const inhale=Math.sin(wave-.45);
 return {breath:strength*(.5*inhale+.08*Math.sin(2*wave)),
  lean:strength*.42*Math.sin(wave+.55),nod:strength*(.04*Math.sin(wave-.9)+.06*pulse(.51,.63,.66,.8)),
  scan:strength*.025*Math.sin(wave+.9),grip:strength*(.86+.44*Math.sin(wave-.92)+.67*pulse(.58,.7,.76,.88)),
  blink:strength>.6&&t>=.82&&t<.855,cloth:strength*(Math.sin(wave*2)+.32*Math.sin(wave*3))}
}
function coverPoint(owner,enemy){
 // Ground-space anchor, outside the body and in front of the resting muzzle.
 const dx=enemy.x-owner.x,dy=enemy.y-owner.y;
 const fraction=Math.min(.48,31*owner.size/Math.max(Math.abs(dx),Math.abs(dy)*.8));
 // The broad face is perpendicular to the shot on the projected ground plane.
 return {x:dx*fraction,y:dy*fraction,angle:Math.atan2(-dx,-dy/.32)}
}
function drawBarrier(u,st,poses,a,q,now,amount){
 const owner=poses[u.id],s=owner.size,anchors=combatView.barriers;
 const deploying=a?.actorId===u.id&&CombatCore.actions[a.action].grantsCover;
 let barrier=anchors.get(u.id);
 if(deploying&&barrier?.end!=null)barrier=null;
 if(!barrier&&amount>0){
  const enemies=st.units.filter(v=>v.side!==u.side&&v.hp>0);
  const target=enemies.find(v=>deploying&&v.id===a.targetId)||
   enemies.sort((a,b)=>{
    const score=v=>Math.abs(poses[v.id].y-owner.y)+(Math.sign(poses[v.id].x-owner.x)===owner.sign?0:owner.size*24);
    return score(a)-score(b)
   })[0];
  if(!target)return;
  barrier={target:target.id,start:now};anchors.set(u.id,barrier)
 }
 if(!barrier)return;
 if(!amount)barrier.end??=now;
 const open=barrier.end!=null?1-easeBattle((now-barrier.end)/260):
  deploying?amount:easeBattle((now-barrier.start)/280);
 if(open<=0&&barrier.end!=null){anchors.delete(u.id);return}
 const {x,y,angle}=coverPoint(owner,poses[barrier.target]);
 c.save();c.translate(x,y);
 c.fillStyle='rgba(9,8,24,'+(.66*open)+')';
 c.beginPath();c.ellipse(0,0,(7+4*Math.abs(Math.cos(angle)))*s,3*s,0,0,Math.PI*2);c.fill();
 c.beginPath();c.rect(-15*s,-22*s,30*s,25*s);c.clip();
 const crate=prop3d('barricade',angle);
 c.drawImage(crate,60,86,88,64,-11*s,(3-17*open)*s,22*s,17*s);
 if(deploying||barrier.end!=null){
  c.fillStyle=a?.broken?'#ff906e':'#8afaff';
  c.fillRect(-10*s,(2-16*open)*s,20*s,s*.65)
 }
 c.restore()
}
function drawTestBattle(w,h,now){
 const st=testBattle.snapshot(),team=st.units.length>2,a=combatView.anim;
 paintMeters(st);
 const q=a?clamp01((now-a.start)/a.duration):1;
 const scale=combatScale(w,h,combatView.slots);
 const offensive=a&&CombatCore.actions[a.action].attack;
 const shots=a?.shots||[];
 const intro=combatView.intro;
 const opening=intro?BattleStage.opening(w,h,clamp01((now-intro.start)/intro.duration),combatView.slots,intro.take):null;
 const melee=a?.action?.startsWith('staff_');
 const poses={},targets=combatView.pick?testBattle.targets(st.current,combatView.pick):[];
 const quant=n=>Math.round(n*8)/8;
 for(const u of st.units){
  const slot=combatView.slots[u.id];
  const point=opening?opening.project(slot):{x:slot.laneX*w,y:slot.laneY*h};
  poses[u.id]={...slot,...point}
 }
 if(melee&&poses[a.actorId]&&poses[a.targetId]){
  const from=poses[a.actorId],to=poses[a.targetId];
  const approach=.84*easeBattle(q/.23);
  const lunge=.16*easeBattle((q-.44)/.16);
  const advance=(approach+lunge)*(1-easeBattle((q-.69)/.25));
  const dx=to.x-from.x,dy=to.y-from.y,dist=Math.hypot(dx,dy);
  // Leave enough space for the far end of the staff to reach the target.
  const reach=Math.max(0,dist-29*scale);
  from.x+=dx/(dist||1)*reach*advance;from.y+=dy/(dist||1)*reach*advance;
 }
 for(const u of st.units){
  const slot=poses[u.id],{x,y,bot,sign,back}=slot;
  const acting=a?.actorId===u.id,taking=a?.targetId===u.id&&a.hitApplied;
  const elapsed=taking?q-a.impactAt:0;
  const hit=a?.targetId===u.id?hitResponse(a,q):0;
  const fall=u.hp?0:taking?easeBattle(elapsed/.28):1;
  const previousCover=combatView.barriers.get(u.id);
  if(previousCover&&!u.covered&&!(acting&&CombatCore.actions[a.action].grantsCover))previousCover.end??=now;
  const rising=previousCover?.end!=null?1-easeBattle((now-previousCover.end)/260):0;
  const peeking=acting&&a.action==='cover_shot';
  const duck=acting&&a.action==='cover'?easeBattle(q/.42):
   peeking?1-easeBattle((q-.17)/.23)*(1-easeBattle((q-.69)/.21)):u.covered?1:rising;
  const take=acting?a.take:0;
  const aimTime=a?.action==='cover_shot'?.41:[.26,.18,.34][take];
  const aim=acting&&offensive&&!melee&&a.action!=='grenade'?easeBattle((q-.035)/aimTime)*(1-easeBattle((q-.72)/.25)):0;
  const recoilTime=[.10,.075,.13][take];
  const kick=aim*Math.max(0,...shots.map(t=>Math.sin(Math.PI*clamp01((q-t)/recoilTime))));
  const focus=acting?easeBattle(q/.16)*(1-easeBattle((q-.8)/.2)):0;
  const idle=idleMotion(now,slot,(1-focus)*(1-hit)*(1-fall)*(1-.3*duck));
  const pose={...idle,aim:quant(aim),duck:quant(duck),kick:quant(kick),hit:quant(hit),fall:quant(fall)};
  if(aim>0){
   // Blend a level shot, forward brace or low guard into the same planted stance.
   const elevation=clamp01(.5+(slot.laneY-poses[a.targetId].laneY)*1.6)-.5;
   pose.nod=quant(aim*([.18,.82,.44][take]-elevation))*.15;
   pose.lean=quant(aim*[.15,1.15,-.47][take]);
   pose.grip=quant(aim*(elevation*2.2+[0,.46,-.74][take]));
   pose.breath=quant(aim*[0,-.55,-1.16][take])
  }
  if(u.weapon.id==='baton_metal'){
   pose.staff=true;
   if(acting&&melee){
    if(a.action==='staff_heavy'){
     // Raise both hands above the head, hold the wind-up, and strike at impact.
     const raised=easeBattle((q-.15)/.20),strike=easeBattle((q-.48)/.12),recover=easeBattle((q-.68)/.22);
     pose.staffLift=quant(19*raised-15*strike-4*recover);
     pose.staffReach=quant(-2*raised+4*strike-2*recover);
     pose.staffSwing=quant(-.5*raised+.7*strike-.2*recover);
     pose.lean=quant(-2.2*raised+6.3*strike-4.1*recover);
     pose.bodyTurn=quant(-.35*raised+.75*strike-.4*recover);
     pose.duck=quant(.12*raised-.12*strike)
    }else{
     // The distal end is extended toward the target when damage lands.
     pose.staffSwing=quant(-1.05*easeBattle((q-.18)/.18)+1.15*easeBattle((q-.39)/.21)-.10*easeBattle((q-.63)/.25));
     pose.lean=quant(-3.4*easeBattle((q-.19)/.17)+7.1*easeBattle((q-.46)/.14)-3.7*easeBattle((q-.66)/.22));
     pose.bodyTurn=quant(-.65*easeBattle((q-.19)/.16)+1.15*easeBattle((q-.46)/.14)-.5*easeBattle((q-.65)/.24));
     pose.duck=quant(.15*easeBattle((q-.20)/.16)-.15*easeBattle((q-.51)/.1))
    }
   }else pose.staffSwing=0;
  }
  pose.key=Object.values(pose).join(',');
  pose.loop=!acting&&!taking&&!fall&&!hit&&!duck;
  const size=slot.viewSize??scale;
  const height=35;
  const pivot=acting&&offensive?easeBattle(q/[.235,.17,.285][take])*(1-easeBattle((q-.775)/.225)):0;
  // Keep the entire stance turned toward the deployed cover until it retracts.
  const behind=previousCover&&(!acting||!offensive||a.action==='cover_shot');
  let hold=behind?(previousCover.end!=null?rising:easeBattle((now-previousCover.start)/300)):0;
  const gaze=watchOpponent(u,st.units,combatView.slots,combatView.look,now,opening);
  const reaction=offensive&&a.targetId===u.id?easeBattle(q/.27)*(u.hp?1-easeBattle((q-.77)/.23):1):0;
  const facing=battleHeading({...slot,rest:gaze},reaction?poses[a.actorId]:null,reaction);
  if(reaction&&!u.hp)combatView.look.get(u.id).angle=facing;
  const rest=battleHeading({...slot,rest:facing},hold?poses[previousCover.target]:null,hold);
  const heading=viewHeading(battleHeading({...slot,rest},pivot?poses[a.targetId]:null,pivot),slot,opening,w);
  const model=actor3d(bot?6:(u.appearance==='aurek'||u.id==='medic')?8:back?1:(typeof s!=='undefined'&&s.gender==='fille'?7:0),heading,0,true,pose);
  poses[u.id]={...slot,model,x,y,bot,sign,size,pose,fall,hit,duck,back,
    chest:y-(bot?19:18-duck*7)*size,top:y-height*size,
    muzzle:[x+model.muzzle[0]*size,y+model.muzzle[1]*size]};
 }
 combatView.hitBoxes=[];
 BattleStage.begin(c,w,h,now,a,q,poses,opening);
 c.save();c.imageSmoothingEnabled=false;
 for(const u of [...st.units].sort((a,b)=>poses[a.id].y-poses[b.id].y)){
  const {x,y,bot,sign,size:s,model,fall,hit,duck}=poses[u.id];
  const selectable=targets.includes(u.id);
  c.save();c.translate(x,y);
  c.save();c.globalAlpha=.16*(1-fall);c.scale(1,-.38);
  c.drawImage(model,-26*s,-41.25*s,52*s,49*s);c.restore();
  c.fillStyle='#100b20a8';c.beginPath();c.ellipse(0,0,13*s,3.8*s,0,0,7);c.fill();
  if(selectable||(!intro&&!st.result&&u.id===st.current&&u.hp&&!targets.length)){
   c.strokeStyle=selectable?'#79f8ff':'#89ebff';c.lineWidth=2;
   c.beginPath();c.ellipse(0,0,(14+Math.sin(now/220)*.6)*s,4.2*s,0,0,7);c.stroke()
  }
  const cover=a?.actorId===u.id&&a.action==='cover'?easeBattle(q/.42):u.covered?1:0;
  const barrier=combatView.barriers.get(u.id);
  const behind=poses[barrier?.target??a?.targetId]?.y<y;
  if(behind)drawBarrier(u,st,poses,a,q,now,fall?0:cover);
  c.save();
  c.rotate(-sign*fall*1.46);
  c.globalAlpha=1-.5*fall;
  c.shadowColor=hit?'#ffb24c':bot?'#ffb668aa':'#ffa95199';
  c.shadowBlur=hit?18:5;c.shadowOffsetX=sign*1.6;c.shadowOffsetY=-1.5;
  c.drawImage(model,-26*s,-41.25*s,52*s,49*s);c.restore();
  if(!behind)drawBarrier(u,st,poses,a,q,now,fall?0:cover);
  if(selectable){
   const dx=sign*Math.min(17*s,w*.12);
   combatView.hitBoxes.push({id:u.id,x,y,s,dx});
   c.fillStyle='#081829';c.fillRect(dx-30,-10,60,20);c.textAlign='center';c.fillStyle='#98f7ff';c.font='bold 12px system-ui';c.fillText(u.name,dx,4)
  }
  c.restore()
 }
 if(a){
  const from=poses[a.actorId],to=poses[a.targetId],s=to.size;
  const barrier=combatView.barriers.get(a.targetId);
  if(a.coverHit&&barrier)
   a.blockAnchor=barrier.target;
  const contact=a.hit||a.coverHit;
  const offset=a.blockAnchor&&coverPoint(to,poses[a.blockAnchor]);
  const hitX=offset?to.x+offset.x:to.x,hitY=offset?to.y+offset.y-7*s:to.chest;
  const color=from.bot?'#ff5333':'#31edff';
  function beam(x,y,X,Y,col,width){
   c.save();c.globalCompositeOperation='lighter';
   c.strokeStyle=col;c.globalAlpha=.12;c.lineWidth=width*7;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
   c.globalAlpha=.28;c.lineWidth=width*3;c.stroke();
   c.globalAlpha=1;c.lineWidth=width;c.stroke();c.restore()
  }
  c.lineCap='round';
  if(a.action==='grenade'){
   const f=clamp01((q-.18)/(a.impactAt-.18));
   if(q>=.18&&q<a.impactAt){
    const x=from.muzzle[0]+(to.x-from.muzzle[0])*f;
    const y=from.muzzle[1]+(to.chest-from.muzzle[1])*f-Math.sin(Math.PI*f)*h*.18;
    c.fillStyle='#b8f5ff';c.beginPath();c.arc(x,y,2.3*s,0,Math.PI*2);c.fill();
    BattleStage.light(c,x,y,6*s,'63,226,255',.5)
   }
   if(a.hitApplied){const f=clamp01((q-a.impactAt)/(1-a.impactAt));
    c.save();c.globalAlpha=1-f;BattleStage.light(c,to.x,to.chest,(8+27*f)*s,'255,127,45',.9);
    c.strokeStyle='#ffcb86';c.lineWidth=(3-2*f)*s;c.beginPath();c.arc(to.x,to.chest,(5+24*f)*s,0,Math.PI*2);c.stroke();c.restore()
   }
  }
  if(offensive&&a.action!=='grenade'&&!melee){
   const [x,y]=from.muzzle;
   if(a.action==='shoot'&&q<.57){
    c.save();c.globalAlpha=Math.sin(Math.PI*q/.57)*.9;
    const radius=s*(5+14*(1-easeBattle(q/.48)));
    c.strokeStyle=color;c.lineWidth=1.5;
    for(let i=0;i<4;i++){
     const angle=i*Math.PI/2+q*2;
     c.beginPath();c.arc(hitX,hitY,radius,angle,angle+.92);c.stroke()
    }
    c.restore()
   }
   const startCharge=a.action==='cover_shot'?.31:.12;
   const charge=easeBattle((q-startCharge)/(shots[0]-startCharge));
   if(q<shots[0]&&charge>0){
    const rgb=from.bot?'255,75,37':'51,216,255',r=from.size;
    BattleStage.light(c,x,y,(5+10*charge)*r,rgb,.82*charge);
    c.save();c.globalAlpha=charge;c.shadowColor=color;c.shadowBlur=10;
    for(let n=0;n<7;n++){
     const phase=(n*.37+q*3)%1,angle=n*2.4+q*4;
     const dx=Math.cos(angle)*r,dy=Math.sin(angle)*r,d=1+phase*6;
     beam(x+dx*d,y+dy*d,x+dx*(d+.8),y+dy*(d+.8),color,r*.38)
    }
    c.fillStyle='#fffbea';c.beginPath();c.arc(x,y,r*(.35+charge*1.07),0,Math.PI*2);c.fill();c.restore()
   }
   shots.forEach((start,k)=>{
    const end=a.impacts[k];
    const t=(q-start)/(end-start);
    if(t<0||t>1)return;
    // A near miss flies past the near shoulder in perspective, never toward the floor.
    const [ox,oy]=strikeOffset(k,shots.length);
    const destination=contact?{x:hitX+ox*s,y:hitY+oy*s}:missedShotEndpoint(from,to,k);
    const dx=destination.x-x,dy=destination.y-y;
    c.save();
    if(!contact)c.globalAlpha=1-easeBattle((t-.8)/.2);
    const X=x+t*dx,Y=y+t*dy;
    const rgb=from.bot?'255,68,31':'44,211,255';
    BattleStage.light(c,X,Y,3*s,rgb,.28);
    BattleStage.light(c,x,y,8*s,rgb,.55*(1-t));
    c.shadowColor=color;c.shadowBlur=3;
    if(t<.45)for(let n=0;n<8;n++){
     const angle=n*Math.PI/4,r=s*(1-t*2)*(n%2?2:4);
     beam(x,y,x+r*Math.cos(angle),y+r*Math.sin(angle),'#fff4cd',s*.69)
    }
    const tail=Math.min(t,.26);
    beam(X-dx*tail,Y-dy*tail,X,Y,color,s*.5);
    beam(X-dx*tail,Y-dy*tail,X,Y,'#fffbea',s*.22);c.restore()
   })
  }
  if(melee&&q>.46&&q<.65){
   // A brief metallic sweep follows the weapon through its acceleration.
   const f=clamp01((q-.46)/.19);
   const fromPose=poses[a.actorId],side=Math.sign(to.x-fromPose.x)||1;
   c.save();c.globalAlpha=Math.sin(Math.PI*f)*.48;c.strokeStyle='#d2ccc1';
   c.lineWidth=(a.action==='staff_heavy'?3:1.9)*fromPose.size;c.shadowBlur=0;
   c.beginPath();c.ellipse(fromPose.x+side*7*fromPose.size,fromPose.chest-(a.action==='staff_heavy'?9:0)*fromPose.size,
    20*fromPose.size,(a.action==='staff_heavy'?24:15)*fromPose.size,0,side>0?-1.35:Math.PI-.3,side>0?.35:Math.PI+1.35);
   c.stroke();c.restore()
  }
  if(melee&&contact){
   const f=(q-a.impactAt)/(a.action==='staff_heavy'?.24:.15);
   if(f>=0&&f<1){
    const heavy=a.action==='staff_heavy',n=heavy?18:10;
    c.save();c.globalAlpha=1-easeBattle(f);c.lineCap='square';
    for(let i=0;i<n;i++){
     const angle=i*2.399,dist=s*(2+Math.sqrt(f)*(heavy?13:8)*(0.55+(i%4)*.16));
     const x=hitX+Math.cos(angle)*dist,y=hitY+Math.sin(angle)*dist+f*f*7*s;
     c.fillStyle=i%3===0?'#eadfc8':i%3===1?'#a6a4a0':'#6f6a63';
     const size=s*(heavy?1.25:.85)*(1-.35*f);
     c.fillRect(x,y,size*(i%2?1.8:1),size)
    }
    if(heavy){
     c.strokeStyle='#e3d8c6';c.lineWidth=1.5*s*(1-f);
     c.beginPath();c.arc(hitX,hitY,(3+16*f)*s,0,Math.PI*2);c.stroke()
    }
    c.restore()
   }
  }
  if(offensive&&contact&&!melee){
   a.impacts.forEach((at,index)=>{
    const f=(q-at)/(index===a.impacts.length-1?.16:.072);
    if(f<0||f>=1)return;
    const [ox,oy]=strikeOffset(index,a.impacts.length);
    const x=hitX+ox*s,y=hitY+oy*s;
    c.save();c.globalAlpha=1-f;
    BattleStage.light(c,x,y,13*s,'255,140,51',.86);
    c.shadowBlur=6;c.shadowColor='#ffad3d';
    for(let n=0;n<14;n++){
     const angle=n*2.4+index*1.73,r=s*(1+Math.sqrt(f)*(4+n%7));
     const dx=Math.cos(angle),dy=Math.sin(angle);
     const X=x+dx*r,Y=y+dy*r+6*s*f*f;
     beam(X,Y,X+dx*s*(2-f),Y+dy*s*(2-f),n%3?'#fff5bf':'#ff922b',s*.46)
    }
    c.fillStyle='#fffee6';c.beginPath();c.arc(x,y,s*2.4*(1-f),0,Math.PI*2);c.fill();
    c.restore()
   })
  }
  if(a.hitApplied&&!CombatCore.actions[a.action].self){
   const f=clamp01((q-a.impactAt)/(1-a.impactAt)),support=!offensive;
   c.globalAlpha=1-easeBattle((f-.72)/.28);
   c.shadowBlur=9;c.shadowColor=support?'#48ffba':'#ff922b';
   if(support)for(let k=0;k<15;k++){
    const angle=k*2.4,r=s*(1+Math.sqrt(f)*(6+k%6));
    const X=to.x+Math.cos(angle)*r,Y=to.chest+Math.sin(angle)*r+(support?-9:9)*s*f*f;
    beam(X,Y,X+Math.cos(angle)*s,Y+Math.sin(angle)*s,support?'#88ffce':k%2?'#fffbdc':'#ffac34',s*.57)
   }
   c.textAlign='center';c.font='700 '+Math.max(15,6.6*s)+'px system-ui';
   c.shadowColor='#080c18';c.shadowBlur=4;c.fillStyle=support?'#84ffd1':a.hit?'#effcff':'#a6e9ff';
   const label=support?((a.action==='heal'||a.action==='medpack')?'+'+a.healing+' PV':'PROTÉGÉ'):a.hit?'−'+a.damage+' PV':a.coverHit?'À COUVERT':'RATÉ';
   const top=Math.max(92,to.top-(2+4*f)*s);
   c.lineWidth=3;c.strokeStyle='#151324';c.strokeText(label,to.x,top);c.fillText(label,to.x,top)
   if(a.absorbed){
    const text=a.broken?'Abri détruit −'+a.absorbed:'Abri −'+a.absorbed;
    c.font='bold '+Math.max(12,4.7*s)+'px system-ui';c.fillStyle=a.broken?'#ffb093':'#92fbff';
    c.strokeText(text,hitX,hitY-(10+5*f)*s);c.fillText(text,hitX,hitY-(10+5*f)*s)
   }
  }
 }
 c.restore();BattleStage.end(c,w,h)
}
document.querySelector('canvas')?.addEventListener('click',event=>{
 if(!testBattle||!combatView.pick||combatView.anim)return;
 const rect=event.currentTarget.getBoundingClientRect();
 const X=event.clientX-rect.left,Y=event.clientY-rect.top;
 const chosen=combatView.hitBoxes.find(({x,y,s,dx})=>
  (Math.abs(X-x)<13*s&&Y<=y+4*s&&Y>=y-40*s)||
  (Math.abs(X-x-dx)<32&&Math.abs(Y-y)<16));
 if(chosen)testBattleAction(combatView.pick,chosen.id)
});
window.addEventListener('keydown',e=>{
 if(!testBattle||scene!=='fight'||e.repeat||document.querySelector('#lineup')?.open)return;
 if(combatView.intro){
  if(['Enter',' ','Escape'].includes(e.key)){e.preventDefault();finishIntro()}
  return
 }
 if(testBattle.snapshot().phase!=='player')return;
 if(combatView.itemsOpen&&!combatView.pick&&e.key==='Escape'){e.preventDefault();combatView.itemsOpen=false;syncTestBattle();return}
 if(combatView.pick&&e.key==='Escape'){cancelTarget();return}
 const index=Number(e.key)-1;
 if(Number.isInteger(index)&&index>=0&&index<panel.children[2]?.children.length){e.preventDefault();panel.children[2]?.children[index]?.click()}
});
