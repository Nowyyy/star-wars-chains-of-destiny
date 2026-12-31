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
function unitInfo(u){
 const item=node('div','unit'),bar=node('i'),fill=node('em');
 fill.style.width=(100*u.hp/u.maxHp)+'%';bar.append(fill);
 const status=node('span','sub',!u.hp?'K.O.':u.covered?'Abri · '+u.coverHp+' / '+combatView.config.coverCapacity+' · '+u.coverTurns+' t.':u.shielded?'Protection':'À découvert');
 item.append(node('strong','',u.name),node('b','',u.hp+' / '+u.maxHp+' PV'),bar,status);
 const max=u.momentumMax??combatView.config.momentum?.max??2;
 const momentum=node('span','momentum',Array.from({length:max},(_,i)=>i<u.momentum?'●':'○').join(' '));
 momentum.setAttribute('aria-label','Réserve '+u.momentum+' sur '+max);
 status.append(momentum);
 if(u.gauge!=null){
  const meter=node('i','atb'),level=node('em');
  meter.append(level);
  combatView.meters.set(u.id,level);item.append(meter);
  item.className+=' '+u.side;
  if(u.covered||u.shielded)item.className+=' protected';
 }
 return item
}
const RESULTS={
 victory:{title:'Victoire',text:'Expérience gagnée par chaque participant.'},
 defeat:{title:'Défaite',text:'Ton équipe a été vaincue.'},
 escaped:{title:'Fuite réussie',text:'Ton équipe a quitté le combat.'}
};
function awardRow(entry){
 const row=node('div','result-award'),track=node('div','result-xp-track'),fill=node('div','result-xp-fill');
 fill.style.width=(100*entry.after.xp/entry.needed)+'%';track.append(fill);
 row.append(node('strong','',entry.name),
  node('span','','Niveau '+entry.after.level+(entry.after.level>entry.before.level?' · Niveau supérieur !':'')),
  node('span','','+'+entry.gain+' EXP · '+entry.after.xp+' / '+entry.needed+' EXP'),track);
 return row
}
function renderCombatResult(st){
 const encounter=combatView.encounter,won=st.result==='victory',result=RESULTS[st.result];
 if(!combatView.resultData)combatView.resultData={awards:encounter?[]:simulationProgress.award(st.units,st.result)};
 document.querySelector('main').classList.add('combat-result');
 title(encounter?combatView.returnState.tag:'GEBOTH  //  SIMULATION',result.title);
 const box=node('div','result-content'),controls=node('div','result-actions');
 box.append(node('small','',encounter?'FIN DU COMBAT':'SIMULATION · FIN DU COMBAT'),node('h2','',result.title),
  node('p','',won&&encounter?'Combat terminé.':result.text));
 if(won&&encounter)box.append(node('p','','Gains d’expérience du mode histoire à définir.'));
 else if(won){
  const list=node('div','result-awards');
  list.append(...combatView.resultData.awards.map(awardRow));
  box.append(list,node('p','result-note','Progression de simulation, séparée de l’histoire.'))
 }
 if(encounter)controls.append(btn('Continuer',()=>leaveTestFight(),'gold'));
 else controls.append(btn('Nouveau combat',()=>startTestFight(true),'gold'),btn('Retour au jeu',()=>leaveTestFight()));
 box.append(controls);panel.replaceChildren(box)
}
function combatTitle(st,active){
 if(combatView.intro)return combatView.ring?'Encerclement':'Début du combat';
 if(st.phase==='animating')return CombatCore.actions[st.pending.action].label;
 if(st.phase==='charging')return 'Recharge ATB';
 if(active.side==='enemy')return 'Tour du droïde';
 return active.id==='hero'?'Ton tour':'Tour de '+active.name
}
// Buttons laid over the scene: line-up, ATB mode and quick formations.
function syncStageButtons(st,foeCount){
 const encounter=!!combatView.encounter,intro=!!combatView.intro,moving=st.phase==='animating';
 const set=(id,label,disabled,action,hidden=encounter)=>{
  const el=$(id);if(!el)return;
  el.hidden=hidden;el.textContent=label;el.disabled=disabled;
  el.onclick=()=>{if(!el.disabled)action()}
 };
 set('#numbers','Effectifs '+(st.units.length-foeCount)+' × '+foeCount,
  encounter||intro||moving||st.phase==='enemy'||!!combatView.pick,()=>editRoster(st));
 set('#tempo',st.active?'ATB · Actif':'ATB · Attente',intro||combatView.loading||moving,()=>{
  combatView.config.atb.active=!st.active;testBattle.setActive(!st.active);syncTestBattle()
 },false);
 const busy=encounter||intro||!!combatView.anim||st.phase==='enemy',team=combatView.team;
 set('#squad',team===true?'Duel':'Équipe 2 × 2',busy,()=>startTestFight(true,team!==true));
 set('#flank',team==='flank'?'Duel':'Encerclement',busy,()=>startTestFight(true,team==='flank'?false:'flank'))
}
function makeTargetable(item,u){
 item.className+=' targetable';item.tabIndex=0;
 item.setAttribute('role','button');item.setAttribute('aria-label','Cibler '+u.name+' · '+u.hp+' PV');
 const choose=()=>{if(combatView.pick)testBattleAction(combatView.pick,u.id)};
 item.onclick=choose;
 item.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();choose()}}
}
function teamCards(st){
 const teams=node('div','combat-teams'),pick=combatView.pick;
 const targets=pick&&st.phase==='player'&&!combatView.anim?testBattle.targets(st.current,pick):[];
 for(const side of ['player','enemy']){
  const section=node('section','combat-side '+side),group=node('div','stats');
  section.setAttribute('aria-label',side==='player'?'Alliés':'Ennemis');
  for(const u of st.units.filter(u=>u.side===side)){
   const item=unitInfo(u);if(u.id===st.current)item.className+=' current';
   if(targets.includes(u.id))makeTargetable(item,u);
   else if(pick)item.className+=' unavailable';
   group.append(item)
  }
  section.append(group);teams.append(section)
 }
 return teams
}
function renderItems(grid,st,ready){
 grid.className+=' items-menu';
 for(const key of ['medpack','grenade']){
  const item=combatView.config.items?.[key];if(!item)continue;
  const b=btn(item.label+' × '+st.inventory[key],()=>testBattleAction(key));
  b.setAttribute('aria-pressed',String(combatView.pick===key));
  b.disabled=!ready||!testBattle.targets(st.current,key).length;grid.append(b)
 }
 grid.append(btn('Retour',cancelTarget))
}
function renderCommands(grid,actor,ready){
 const {config}=combatView;
 grid.className+=' combat-commands';
 const known=testBattle.available(actor.id,{includeUnaffordable:true});
 const keys=['shoot','cover','burst','cover_shot','leave_cover','staff_strike','staff_heavy','heal','shield'];
 keys.filter(key=>known.includes(key)).forEach((key,index)=>{
  const {label}=CombatCore.actions[key],cost=config.momentum?.costs?.[key]||0;
  const b=btn(label+(cost?' · '+'●'.repeat(cost):''),()=>testBattleAction(key));
  b.style.gridColumn=String(2+index%2);b.style.gridRow=String(1+Math.floor(index/2));
  b.setAttribute('aria-pressed',String(combatView.pick===key));
  if(cost){
   b.setAttribute('aria-label',label+' · '+cost+' pastilles');
   if(actor.momentum<cost)b.title='Pastilles insuffisantes'
  }
  b.disabled=!ready||actor.momentum<cost;grid.append(b)
 });
 if(Object.keys(config.items||{}).length){
  const b=btn('Objets',()=>{combatView.pick=null;combatView.itemsOpen=true;syncTestBattle()},'utility objects-command');
  b.disabled=!ready;grid.append(b)
 }
 if(config.escapeChance!=null){
  const b=btn('Fuite',()=>testBattleAction('flee'),'utility flee-command');
  b.setAttribute('aria-label','Tentative de fuite');
  b.disabled=!ready;grid.append(b)
 }
}
function combatMessage(foeCount){
 const {intro,ring,pick,itemsOpen,lastLog}=combatView;
 if(intro)return ring?foeCount+' droïdes autour de ton équipe.':foeCount===2?'Deux droïdes en approche.':'Un droïde en approche.';
 if(pick)return CombatCore.actions[pick].label+' · Choisis '+(CombatCore.actions[pick].ally?'un allié':'un ennemi')+' sur sa fiche de PV';
 return itemsOpen?'Objets · Une utilisation consomme une action':lastLog
}
// Rebuild the whole panel from the current battle state.
function syncTestBattle(){
 if(!testBattle)return;
 const st=testBattle.snapshot();
 if(st.result){renderCombatResult(st);return}
 const active=st.units.find(u=>u.id===st.current),foeCount=st.units.filter(u=>u.side==='enemy').length;
 title(combatView.encounter?combatView.returnState.tag:'GEBOTH  //  SPATIOPORT',combatTitle(st,active));
 syncStageButtons(st,foeCount);
 combatView.meters=new Map();
 const log=node('div','',combatMessage(foeCount)),grid=node('div','grid');
 log.id='log';log.setAttribute('role','status');
 panel.replaceChildren(teamCards(st),log,grid);paintMeters(st);
 if(combatView.intro){
  grid.className+=' opening';
  grid.append(btn('Accès direct au combat',finishIntro));return
 }
 const ready=st.phase==='player'&&!combatView.anim;
 if(combatView.itemsOpen){renderItems(grid,st,ready);return}
 renderCommands(grid,active?.side==='player'?active:st.units.find(u=>u.side==='player'),ready);
 if(st.phase==='enemy'&&!combatView.anim&&combatView.enemyAt===null)combatView.enemyAt=performance.now()+650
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
