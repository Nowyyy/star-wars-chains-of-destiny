// Écran de fin de combat : victoire, défaite ou fuite.
const RESULTS={
 victory:{title:'Victoire',icon:'trophy',text:'La zone est sécurisée.'},
 defeat:{title:'Défaite',icon:'broken',text:'Ton groupe est hors combat.'},
 escaped:{title:'Fuite réussie',icon:'initiative',text:'Ton groupe a semé les droïdes.'}
};
function awardRow(entry,units){
 const row=node('li','oct award'),info=node('div'),up=entry.after.level>entry.before.level;
 const unit=units.find(u=>u.id===entry.id)||entry,top=node('span'),foot=node('span');
 top.append(node('strong','',entry.name),node('b','','+'+entry.gain+' EXP'));
 foot.append(node('small',up?'up':'',(up?'↑ ':'')+'Niveau '+entry.after.level),node('small','',entry.after.xp+' / '+entry.needed));
 info.append(top,gaugeBar('xp',entry.after.xp/entry.needed),foot);row.append(unitPortrait(unit),info);return row
}
function renderCombatResult(st){
 const encounter=combatView.encounter,result=RESULTS[st.result];
 if(!combatView.resultData)combatView.resultData={awards:encounter?[]:simulationProgress.award(st.units,st.result),loot:settleBattle(st)};
 const {awards,loot}=combatView.resultData;
 document.querySelector('main').classList.add('combat-result');
 title(encounter?combatView.returnState.tag:'GEBOTH  //  SIMULATION',result.title);
 const box=node('div','surface oct result '+st.result),heading=node('h2');heading.append(node('span','',result.title));
 box.append(symbol(result.icon,'oct result-icon'),heading);
 if(awards.length){const list=node('ul','awards');list.append(...awards.map(entry=>awardRow(entry,st.units)));box.append(list)}
 else box.append(node('p','',result.text));
 box.append(...lootSection(loot,!encounter));
 const controls=node('div','result-actions'),add=(label,run,cls='')=>controls.append(commandButton('',label,run,{cls}));
 if(encounter)add('Continuer',()=>leaveTestFight(),'gold-button');
 else if(st.result==='defeat'){add('Réessayer',()=>startTestFight(true),'gold-button');add('Retour au jeu',()=>leaveTestFight())}
 else{add('Continuer',()=>leaveTestFight(),'gold-button');add('Nouveau combat',()=>startTestFight(true))}
 box.append(controls);combatView.commands=[...controls.children];panel.replaceChildren(box)
}
