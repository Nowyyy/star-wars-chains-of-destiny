// Panneau de combat : fiches des alliés, commandes, choix de la cible, historique et fin de combat.
function editRoster(st){
 const dialog=$('#lineup'),players=$('#players'),enemies=$('#enemies'),layout=$('#layout'),mode=$('#atbMode');
 for(const select of [players,enemies]){
  select.replaceChildren();for(let n=1;n<=4;n++)select.add(new Option(String(n),String(n)))
 }
 players.value=st.units.filter(u=>u.side==='player').length;enemies.value=st.units.length-Number(players.value);
 layout.value=combatView.team?.layout??'auto';dialog.returnValue='cancel';
 mode.value=st.active?'active':'wait';mode.onchange=()=>{const active=mode.value==='active';combatView.config.atb.active=active;testBattle.setActive(active)};
 $('#cancelSetup').onclick=()=>dialog.close('cancel');
 dialog.onclose=()=>{combatView.clock=performance.now();if(dialog.returnValue==='start')
  startTestFight(true,{players:+players.value,enemies:+enemies.value,layout:layout.value})};
 dialog.showModal()
}
function unitPortrait(u){
 const kind=u.id==='hero'?'player':u.appearance||(u.id==='medic'?'aurek':''),el=node('span','unit-portrait '+kind);
 el.setAttribute('aria-hidden','true');
 if(kind==='player')framePlayer(el,s.gender==='fille'?'fille':'garcon','neutre');
 else if(!['aurek','mara','clone'].includes(kind))el.textContent=u.name[0];
 return el
}
function gaugeBar(cls,ratio){const bar=node('i','bar '+cls),fill=node('em');fill.style.width=100*ratio+'%';bar.append(fill);return bar}
function chargeDots(count,max){
 const dots=node('span','charges');dots.setAttribute('role','img');dots.setAttribute('aria-label',count+' charge'+(count>1?'s':'')+' sur '+max);
 for(let i=0;i<max;i++)dots.append(node('i',i<count?'on':''));
 return dots
}
function allyCard(u,st){
 const pick=combatView.pick&&CombatCore.actions[combatView.pick].ally,selectable=pick&&testBattle.targets(st.current,combatView.pick).includes(u.id);
 const card=selectable?btn('',()=>selectTarget(u.id),'oct ally'):node('div','oct ally');
 if(u.id===st.current&&!combatView.anim)card.className+=' current';
 if(selectable)card.setAttribute('aria-pressed',String(combatView.target===u.id));
 if(!u.hp)card.className+=' down';
 const info=node('span','ally-info'),top=node('span','ally-top'),foot=node('span','ally-foot');
 top.append(node('strong','',u.name),node('b','',u.hp+'/'+u.maxHp+' PV'));info.append(top,gaugeBar('hp',u.hp/u.maxHp));
 if(u.gauge!=null){
  const atb=node('span','ally-atb'),meter=node('i','bar atb'),level=node('em');meter.append(level);combatView.meters.set(u.id,level);
  atb.append(node('small','','ATB'),meter);info.append(atb)
 }
 const state=!u.hp?'K.O.':u.covered?'À couvert · '+u.coverHp:u.shielded?'Protégé':'À découvert';
 const label=node('span','ally-state'+(u.covered||u.shielded?' safe':''));label.append(symbol(u.covered||u.shielded?'shield':'target'),node('span','',state));
 if(u.covered)label.title='Abri : '+u.coverHp+' / '+combatView.config.coverCapacity+', encore '+u.coverTurns+' action(s)';
 foot.append(label,chargeDots(u.momentum,u.momentumMax??combatView.config.momentum?.max??2));
 card.append(unitPortrait(u),info,foot);return card
}
function combatHead(text,side){const head=node('div','combat-head');head.append(node('h2','',text));if(side)head.append(side);return head}
// Bouton de commande : pictogramme, libellé et précision facultative.
function commandButton(name,label,run,{cls='',note='',disabled=false,aria=label}={}){
 const button=btn('',run,'oct command '+cls),text=node('span','command-text');
 text.append(node('strong','',label));if(note)text.append(node('small','',note));
 if(name)button.append(symbol(name));
 button.append(text);button.disabled=disabled;button.setAttribute('aria-label',aria);return button
}
const COMMAND_ICONS={shoot:'target',cover_shot:'target',burst:'target',staff_strike:'sword',staff_heavy:'sword',cover:'shield',leave_cover:'leave',heal:'heart',shield:'shield'};
function actionView(st,actor){
 const {config}=combatView,grid=node('div','combat-grid');
 const known=testBattle.available(actor.id,{includeUnaffordable:true});
 const keys=['shoot','cover_shot','staff_strike','burst','staff_heavy','cover','leave_cover','heal','shield'].filter(key=>known.includes(key));
 const main=keys.find(key=>CombatCore.actions[key].attack&&!config.momentum?.costs?.[key]);
 for(const key of keys){
  const {label}=CombatCore.actions[key],cost=config.momentum?.costs?.[key]||0,locked=actor.momentum<cost;
  const button=commandButton(locked?'lock':COMMAND_ICONS[key],label,()=>chooseAction(key),{cls:key===main?'gold-button':'',disabled:locked||!testBattle.targets(actor.id,key).length,
   note:cost?cost+' charges'+(locked?' requises':''):'',aria:label+(cost?', '+cost+' charges':'')});
  grid.append(button)
 }
 combatView.commands=[...grid.children];
 // Actions secondaires, à côté du titre : objets puis fuite.
 const extras=node('div','combat-extras');
 if(Object.keys(config.items||{}).length)extras.append(commandButton('box','Objets',()=>{combatView.itemsOpen=true;syncTestBattle()},{cls:'small'}));
 if(config.escapeChance!=null)extras.append(commandButton('leave','Fuite',()=>chooseAction('flee'),{cls:'small',aria:'Tentative de fuite'}));
 combatView.commands.push(...extras.children);
 const turn=actor.id==='hero'?'À toi de jouer':'Au tour '+possessive(actor.name);
 return [combatHead(turn,extras),grid]
}
function itemView(st){
 const grid=node('div','combat-grid');
 for(const [key,name,note] of [['medpack','cross',item=>'+'+item.healing+' PV'],['medpack_large','cross',item=>'+'+item.healing+' PV'],['grenade','target',item=>item.damage+' dégâts']]){
  const item=combatView.config.items?.[key];if(!item)continue;
  grid.append(commandButton(name,item.label+' × '+st.inventory[key],()=>chooseAction(key),{note:note(item),disabled:!testBattle.targets(st.current,key).length}))
 }
 const back=commandButton('back','Retour',cancelTarget,{cls:'small'});combatView.commands=[...grid.children,back];
 return [combatHead('Objets',back),grid]
}
function targetView(st){
 const key=combatView.pick,{label,ally}=CombatCore.actions[key],target=st.units.find(u=>u.id===combatView.target),odds=testBattle.preview(st.current,key,target.id)||{};
 const name=node('span','target-name');name.append(symbol(ally?'heart':'target'),node('span','',target.name));
 const facts=node('dl','oct odds'),fact=(term,value,extra)=>{const cell=node('div'),detail=node('dd','',value);if(extra)detail.append(node('span','crit-chance',extra));cell.append(node('dt','',term),detail);facts.append(cell)};
 if(odds.accuracy!=null){fact('Chance de toucher',Math.round(odds.accuracy*100)+' %',key==='grenade'?'':'Critique '+Math.round(testBattle.criticalChance(st.current,key,target.id)*100)+' %');fact('Dégâts estimés',String(odds.damage))}
 else if(odds.healing!=null){fact('Soin estimé','+'+odds.healing+' PV');fact('PV après soin',target.hp+odds.healing+' / '+target.maxHp)}
 else{fact('Effet','−'+Math.round(combatView.config.shieldReduction*100)+' % de dégâts');fact('Durée','Jusqu’à son tour')}
 const actions=node('div','choice-buttons'),cancel=commandButton('','Annuler',cancelTarget),confirm=commandButton('',label,confirmTarget,{cls:'gold-button'});
 actions.append(cancel,confirm);combatView.commands=[confirm,cancel];
 return [combatHead('Choisir une cible',name),facts,actions]
}
function historyView(st){
 const list=node('ul','history'),moving=!!combatView.anim,attack=moving&&CombatCore.actions[combatView.anim.action].attack;
 list.setAttribute('role','status');
 for(const entry of combatView.history.slice(-3).reverse()){
  const row=node('li');row.append(symbol(entry.icon),node('strong','',entry.name),node('span','',entry.text),node('b',entry.tone,entry.result));list.append(row)
 }
 combatView.commands=[];
 return [combatHead(attack?'Attaque en cours':moving?'Action en cours':st.phase==='enemy'?'Tour du droïde':'Recharge ATB'),list]
}
function introView(foeCount){
 const button=commandButton('','Accès direct au combat',finishIntro);combatView.commands=[button];
 const text=combatView.ring?foeCount+' droïdes vous encerclent':foeCount>1?foeCount+' droïdes en approche':'Un droïde en approche';
 return [combatHead(text),button]
}
// Rebuild the whole panel from the current battle state.
function syncTestBattle(){
 if(!testBattle)return;
 const st=testBattle.snapshot(),settings=$('#numbers');
 if(settings)settings.hidden=!!combatView.encounter||!!st.result||!!combatView.intro;
 syncFoeTags(st);
 if(st.result){renderCombatResult(st);return}
 const active=st.units.find(u=>u.id===st.current),allies=st.units.filter(u=>u.side==='player'),foeCount=st.units.length-allies.length;
 title(combatView.encounter?combatView.returnState.tag:'GEBOTH  //  SPATIOPORT','Combat');
 if(settings){settings.disabled=st.phase!=='player'||!!combatView.anim||!!combatView.pick;settings.onclick=()=>{if(!settings.disabled)editRoster(st)}}
 combatView.meters=new Map();
 const ready=st.phase==='player'&&!combatView.anim,box=node('div','surface combat-ui'),team=node('div','allies');
 team.append(...allies.map(u=>allyCard(u,st)));
 const view=combatView.intro?introView(foeCount):!ready?historyView(st):combatView.pick?targetView(st):combatView.itemsOpen?itemView(st):actionView(st,active);
 box.append(team,...view);if(allies.length>2)box.className+=' crowded';
 panel.replaceChildren(box);paintMeters(st);
 if(!combatView.intro&&st.phase==='enemy'&&!combatView.anim&&combatView.enemyAt===null)combatView.enemyAt=performance.now()+650
}
function cancelTarget(){if(combatView.pick)combatView.pick=null;else combatView.itemsOpen=false;syncTestBattle()}
function paintMeters(st){
 for(const u of st.units){
  const level=combatView.meters.get(u.id);
  if(!level)continue;
  const charge=!u.hp||st.pending?.actorId===u.id?0:u.gauge;
  level.style.transform='scaleX('+charge+')'
 }
}
