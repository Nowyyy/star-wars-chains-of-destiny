// Butin dans la partie : stock réel, remise du butin et lignes de l’écran de victoire.
const lootRules=cfg=>cfg?.loot?.[s.chapter||'prologue'];
const ownedBactas=cfg=>s.loot?Loot.stock(Loot.clean(s.loot),lootRules(cfg)):0;
const lootItem=id=>EquipmentCatalog.items.find(item=>item.id===id);
function checkScriptedLoot(loot){
 Loot.validateScripted(loot);
 for(const {id} of loot.items??[])if(id!=='bacta'&&!lootItem(id))throw Error('Objet de butin inconnu : '+id)
}
function keepLoot({state,credits}){
 s.loot=state;s.credits=(s.credits||0)+credits;save()
}
// Appelé une seule fois, quand le combat se termine. Un combat d'essai montre le butin sans rien garder.
function settleBattle(st){
 const {encounter,config}=combatView,state=Loot.clean(s.loot);
 if(encounter&&config.items?.medpack?.owned)state.bactas=st.inventory.medpack;
 const outcome=Loot.resolve({state,rules:lootRules(config),result:st.result,scripted:encounter?.loot,
  enemies:st.units.filter(u=>u.side==='enemy'&&u.hp<=0).length});
 // Après une défaite, le groupe retrouve ses bactas d'avant le combat.
 if(encounter&&st.result!=='defeat')keepLoot(outcome);
 return outcome.entries
}
// Butin scripté d'un événement hors combat. Renvoie false s'il a déjà été reçu.
async function giveScriptedLoot(loot){
 checkScriptedLoot(loot);
 const cfg=await loadMenuConfig(),outcome=Loot.resolve({state:s.loot,rules:lootRules(cfg),result:'victory',scripted:{...loot,random:false}});
 if(!outcome.entries.length)return false;
 keepLoot(outcome);
 flash('Obtenu : '+outcome.entries.map(e=>lootLabel(e,cfg)+(e.quantity>1?' × '+e.quantity:'')).join(', '));return true
}
const lootLabel=(entry,cfg)=>entry.id==='credits'?'Crédits républicains':entry.id==='bacta'?cfg.items?.medpack?.label||'Bacta':lootItem(entry.id).label;
function lootRow(entry){
 const row=node('li','oct loot'+(entry.scripted?' scripted':'')),info=node('div'),picture=node('div','loot-picture');
 if(entry.id==='credits')picture.append(symbol('credits'));
 else{const img=node('img');img.src=entry.id==='bacta'?'icons/bacta.webp':lootItem(entry.id).icon;img.alt='';picture.append(img)}
 info.append(node('strong','',lootLabel(entry,combatView.config)));if(entry.scripted)info.append(node('small','','Récompense'));
 row.append(picture,info,node('b','',(entry.id==='credits'?'+':'× ')+entry.quantity));return row
}
// Crédits, puis objets ; rien du tout sans butin.
function lootSection(entries,trial){
 if(!entries.length)return [];
 const order=entry=>entry.id==='credits'?0:1,list=node('ul','awards');
 list.append(...[...entries].sort((a,b)=>order(a)-order(b)).map(lootRow));
 return [node('h3','loot-title','Butin'),list,...(trial?[node('p','loot-note','Combat d’essai : butin non conservé.')]:[])]
}
