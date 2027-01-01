'use strict';
// Onglet Groupe : fiches, caractéristiques, équipement, attributs et compétences.
const MEMBERS={hero:{name:()=>s.playerName||'Toi'},medic:{name:()=>'Aurek Korr'}};
const memberName=id=>MEMBERS[id].name();
const SLOT_TABS={weapon:'armes',outfit:'tenues',gear:'equipements'};
const ACTION_INFO={
 shoot:['target','Un tir simple, sans protection.'],cover_shot:['target','Protection jusqu’au prochain tour.'],burst:['target','Plusieurs tirs, un seul test de précision.'],
 staff_strike:['sword','Attaque au corps à corps.'],staff_heavy:['sword','Frappe plus forte, mais moins précise.'],
 cover:['shield','Pose un abri devant le personnage.'],heal:['heart','Rend des PV à un allié.'],shield:['shield','Réduit les dégâts reçus par un allié.']
};
const catalogItem=id=>EquipmentCatalog.items.find(item=>item.id===id)||null;
function memberUnit(id){
 const unit=id==='hero'?menuConfig.units.find(u=>u.id==='hero'):menuConfig.reinforcements.find(u=>u.id===id);
 return trainedUnit(unit)
}
// Attaque et précision : première action offensive de l'arme, avec les bonus du personnage.
function weaponValues(id,item){
 const unit=memberUnit(id),spec=item?.weapon?.actions.map(key=>menuConfig.attacks[CombatCore.actions[key]?.attack]).find(Boolean);
 if(!spec)return {attack:null,accuracy:null};
 return {attack:unit.attack??spec.damage,accuracy:unit.accuracy??Math.min(100,Math.round(spec.accuracy*100)+unit.accuracyBonus)}
}
function memberBust(id){
 const el=node('span','team-portrait '+(id==='hero'?'team-portrait-player':'team-portrait-aurek'));el.setAttribute('aria-hidden','true');
 if(id==='hero')framePlayer(el,s.gender==='fille'?'fille':'garcon','neutre');
 return el
}
function memberCards(select){
 const cards=node('div','member-cards');
 for(const id of [...Object.keys(MEMBERS),null,null]){
  if(!id){const empty=node('div','oct member vacant');empty.innerHTML=ICONS.plus+'<span>Vide</span>';cards.append(empty);continue}
  const level=simulationProgress.get(id),needed=CombatProgression.required(level.level);
  const card=btn('',()=>select(id),'oct member'),track=node('i','xp'),fill=node('i');
  fill.style.width=100*level.xp/needed+'%';track.append(fill);
  card.append(memberBust(id),node('strong','',memberName(id)),node('span','','Niv. '+level.level),node('small','',level.xp+' / '+needed+' EXP'),track);
  card.setAttribute('aria-pressed',String(id===menuMember));cards.append(card)
 }
 return cards
}
let groupView='equipement';
menuTabs.groupe=async()=>{
 const shell=gameMenu;
 try{await loadMenuConfig()}catch(error){if(gameMenu===shell)shell.page('group','Groupe',[node('p','menu-note','Groupe indisponible : '+error.message)]);return}
 if(gameMenu!==shell||shell.tab!=='groupe')return;
 let draft={};
 function render(keepScroll=false){
  const top=shell.body.scrollTop,tabs=node('div','view-tabs');
  for(const [id,label] of [['equipement','Équipement'],['competences','Compétences']]){
   const tab=btn(label,()=>{groupView=id;draft={};render()},'oct');tab.setAttribute('aria-pressed',String(groupView===id));tabs.append(tab)
  }
  const cards=memberCards(id=>{menuMember=id;draft={};render()});
  shell.page('group','Groupe',[cards,tabs,...(groupView==='equipement'?equipmentView():skillsView(draft,render))]);
  if(keepScroll)shell.body.scrollTop=top
 }
 render()
};
function equipmentView(){
 const id=menuMember,unit=memberUnit(id),weapon=weaponValues(id,catalogItem(simulationTeam.equipped(id,'weapon')));
 const percent=value=>value==null?'—':value+' %';
 const stats=node('dl','oct stat-grid');
 for(const [name,label,value] of [['heart','PV max',unit.maxHp],['sword','Attaque',weapon.attack??'—'],['shield','Défense',unit.defense],['target','Précision',percent(weapon.accuracy)],['dodge','Esquive',percent(unit.evasion)],['initiative','Initiative',unit.initiative]]){
  const cell=node('div'),term=node('dt');term.innerHTML=ICONS[name]+'<span>'+label+'</span>';cell.append(term,node('dd','',value));stats.append(cell)
 }
 const gear=node('div','gear-rows');
 for(const slot of EquipmentCatalog.slots){
  const item=catalogItem(simulationTeam.equipped(id,slot.id)),row=btn('',()=>openMenu('inventaire',{filter:SLOT_TABS[slot.id]}),'oct gear-row');
  const picture=node('span','gear-picture');
  if(item){const img=node('img');img.src=item.icon;img.alt='';picture.append(img)}else picture.innerHTML=ICONS.plus;
  const text=node('span');text.append(node('small','',slot.label),node('strong','',item?.label||'Vide'));
  row.append(picture,text);row.insertAdjacentHTML('beforeend',ICONS.next);gear.append(row)
 }
 return [sectionTitle('Caractéristiques'),stats,sectionTitle('Équipement'),gear]
}
function skillsView(draft,render){
 const id=menuMember,spent=simulationAttributes.spent(id),used=Object.values(draft).reduce((a,b)=>a+b,0),left=simulationAttributes.available(id)-used;
 const unit=memberUnit(id),table=node('div','attributes');
 for(const a of CharacterAttributes.attributes){
  const added=draft[a.id]||0,row=node('div',added?'changed':''),now=a.stat==='accuracy'?null:unit[a.stat];
  const effect=!added?a.statLabel+' +'+a.step+a.unit:now==null?a.statLabel+' +'+added*a.step+a.unit:a.statLabel+' '+now+' → '+(now+added*a.step)+a.unit,
   // Le gain de critique vient des réglages de combat, pas d'une seconde valeur ici.
   critical=a.id==='technique'&&menuConfig.critical?' · Critique\u00a0+'+Math.round(menuConfig.critical.perTechnique*100*(added||1))+'\u00a0%':'';
  const more=iconButton('plus','Ajouter un point en '+a.label,()=>{draft[a.id]=added+1;render(true);gameMenu.body.querySelector('[data-attribute='+a.id+']:enabled')?.focus({preventScroll:true})});
  more.dataset.attribute=a.id;more.disabled=left<1;
  row.append(node('strong','',a.label),node('b','',a.base+spent[a.id]+added),node('span','',effect+critical),more);table.append(row)
 }
 // Rien ne doit laisser deviner cette ligne avant que l'histoire ne renseigne s.force.
 const force=id==='hero'&&s.force,line=node('div','oct force');
 if(force){
  const meter=node('span','force-meter');meter.setAttribute('role','img');meter.setAttribute('aria-label','Progression '+force.progress+' %');
  for(let i=0;i<10;i++)meter.append(node('i',i<force.progress/10?'on':''));
  const more=iconButton('plus','Développer la Force',null);more.disabled=true;more.title='À venir';
  line.append(node('strong','','Force'),node('b','',force.level),meter,node('em','',force.progress+' %'),more)
 }
 const actions=node('div','choice-buttons'),cancel=btn('Annuler',()=>{for(const key in draft)delete draft[key];render(true)},'oct'),confirm=btn('Valider',()=>{
  simulationAttributes.spend(id,draft);for(const key in draft)delete draft[key];render(true)
 },'oct gold-button');
 cancel.disabled=confirm.disabled=!used;actions.append(cancel,confirm);
 const points=node('span','points',left+(left>1?' points disponibles':' point disponible'));
 return [sectionTitle('Attributs',points),table,...(force?[line]:[]),actions,sectionTitle('Compétences'),skillList(id)]
}
function skillList(id){
 const unit=memberUnit(id),weapon=catalogItem(simulationTeam.equipped(id,'weapon'))?.weapon;
 const keys=[...(weapon?.actions||[]),...(weapon?.id==='baton_metal'?[]:['cover']),...(unit.skills||[])];
 const list=node('div','skills'),detail=node('div','oct skill-detail');detail.hidden=true;
 for(const key of keys){
  const [name,note]=ACTION_INFO[key],action=CombatCore.actions[key],button=btn('',()=>{
   const open=button.getAttribute('aria-expanded')==='true';
   for(const other of list.children)other.setAttribute('aria-expanded','false');
   detail.hidden=open;if(open)return;button.setAttribute('aria-expanded','true');
   const spec=menuConfig.attacks[action.attack],cost=menuConfig.momentum?.costs?.[key]||0;
   const facts=key==='heal'?['+'+menuConfig.healing+' PV']:key==='shield'?['−'+Math.round(menuConfig.shieldReduction*100)+' % de dégâts']:key==='cover'?['Dure '+menuConfig.coverTurns+' actions','Absorbe '+menuConfig.coverCapacity+' dégâts']:
    [(unit.attack??spec.damage)+' dégâts','Précision '+(unit.accuracy??Math.min(100,Math.round(spec.accuracy*100)+unit.accuracyBonus))+' %'];
   if(cost)facts.push(cost+' charges');
   detail.replaceChildren(node('strong','',action.label),node('p','',note),node('p','facts',facts.join('  ·  ')));
   detail.scrollIntoView({block:'nearest'})
  },'oct');
  button.innerHTML=ICONS[name]+'<strong>'+action.label+'</strong>'+ICONS.next;button.setAttribute('aria-expanded','false');list.append(button)
 }
 const box=node('div','skill-box');box.append(list,detail);return box
}
