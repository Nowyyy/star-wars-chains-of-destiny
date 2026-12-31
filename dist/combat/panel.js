// Panneau de combat : fiches, commandes et résultat.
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
function paintMeters(st){
 for(const u of st.units){
  const level=combatView.meters.get(u.id);
  if(!level)continue;
  const charge=!u.hp||st.pending?.actorId===u.id?0:u.gauge;
  level.style.transform='scaleX('+charge+')';
  level.className=charge>=1?'ready':''
 }
}
