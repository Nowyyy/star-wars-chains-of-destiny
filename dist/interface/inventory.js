'use strict';
// Onglet Inventaire : objets possédés, comparaison et équipement.
const BAG_FILTERS=[['soins','Soins','cross'],['armes','Armes','sword'],['tenues','Tenues','shirt'],['equipements','Équipements','box'],['quete','Quête','flag']];
const KIND_LABELS={soins:'Soin',armes:'Arme',tenues:'Tenue',equipements:'Équipement',quete:'Quête'};
function inventory(){
 if(gameMenu?.tab==='inventaire')gameMenu.close();else openMenu('inventaire')
}
function ownedItems(){
 const stock=ownedBactas(menuConfig);
 return [
  ...Object.values(BACTAS).map(({key,icon})=>({id:key,kind:'soins',label:menuConfig.items[key].label,quantity:stock[key],icon,description:'Rend '+menuConfig.items[key].healing+' PV à un allié blessé.',note:'Utilisable pendant les combats.'})),
  // « loot » dans le catalogue : l'objet n'apparaît qu'une fois obtenu.
  ...EquipmentCatalog.items.filter(item=>!item.loot||s.loot.equipment.includes(item.id)).map(item=>({...item,kind:SLOT_TABS[item.slot],quantity:item.quantity??1})),
  // Le billet n'apparaît qu'une fois pris dans la chambre.
  ...(s.morning>=2?[{id:'billet',kind:'quete',label:'Billet périmé',quantity:1,icon:'icons/carte.webp',description:'Le seul souvenir que ton père a gardé du spatioport.',
   action:['Examiner',()=>{gameMenu.close();playDialogue('maison.billet',{actor:0})}]}]:[])
 ]
}
const BAG_COLUMNS=4,BAG_ROWS=4;
menuTabs.inventaire=async({filter=null}={})=>{
 const shell=gameMenu;
 try{await loadMenuConfig()}catch(error){if(gameMenu===shell)shell.page('box','Inventaire',[node('p','menu-note','Inventaire indisponible : '+error.message)]);return}
 if(gameMenu!==shell||shell.tab!=='inventaire')return;
 let selected=null;
 const filters=node('div','bag-filters'),grid=node('div','bag-grid');
 filters.setAttribute('role','group');filters.setAttribute('aria-label','Catégories');
 for(const [id,label,name] of BAG_FILTERS){
  const button=btn('',()=>{filter=filter===id?null:id;shell.hideSheet();render()},'oct');button.innerHTML=ICONS[name]+'<span>'+label+'</span>';button.dataset.filter=id;filters.append(button)
 }
 const credits=node('p','credits');credits.append(node('span','','Crédits républicains'),symbol('credits'),node('b','',String(s.credits||0)));
 shell.page('box','Inventaire',[filters,grid,credits]);
 // Le détail ne s'ouvre qu'en touchant un objet ; le toucher de nouveau le referme.
 function open(id){
  if(selected===id){shell.hideSheet();return}
  selected=id;refreshDetail()
 }
 function refreshDetail(){
  const entry=ownedItems().find(item=>item.id===selected);
  if(entry)shell.sheet(itemDetail(entry,refreshDetail),()=>{const last=selected;selected=null;mark();grid.querySelector('[data-item="'+last+'"]')?.focus({preventScroll:true})});
  mark()
 }
 function mark(){for(const cell of grid.querySelectorAll('button'))cell.setAttribute('aria-pressed',String(cell.dataset.item===selected))}
 // Grille de quatre par quatre, prolongée par rangées entières si les objets débordent.
 function render(){
  for(const button of filters.children)button.setAttribute('aria-pressed',String(button.dataset.filter===filter));
  const items=ownedItems().filter(entry=>entry.quantity>0&&(!filter||entry.kind===filter));grid.replaceChildren();
  for(const entry of items){
   const cell=btn('',()=>open(entry.id),'oct bag-cell'),img=node('img');cell.dataset.item=entry.id;
   img.src=entry.icon;img.alt='';cell.append(img,node('span','','× '+entry.quantity));
   cell.setAttribute('aria-label',entry.label+', quantité '+entry.quantity);grid.append(cell)
  }
  const slots=Math.max(BAG_ROWS,Math.ceil(items.length/BAG_COLUMNS))*BAG_COLUMNS;
  for(let i=items.length;i<slots;i++){const empty=node('div','oct bag-cell empty');empty.innerHTML=ICONS.diamond;grid.append(empty)}
  mark()
 }
 render()
};
function itemDetail(entry,refresh){
 const top=node('div','item-top'),img=node('img'),name=node('div'),body=node('div','item-body');
 img.src=entry.icon;img.alt='';name.append(node('small','',KIND_LABELS[entry.kind]),node('strong','',entry.label));top.append(img,name);
 body.append(node('p','',entry.description));
 if(entry.note)body.append(node('p','muted',entry.note));
 if(entry.action)body.append(btn(...entry.action,'oct gold-button'));
 if(!entry.slot)return [top,body];
 const id=menuMember,hero=id==='hero',worn=simulationTeam.equipped(id,entry.slot)===entry.id,holder=worn?null:simulationTeam.lender(id,entry.id);
 const previous=catalogItem(simulationTeam.equipped(id,entry.slot));
 if(worn)body.append(node('p','worn',hero?'Équipé sur toi.':'Équipé sur '+memberName(id)+'.'));
 else{
  if(holder)body.append(node('p','muted','Porté par '+(holder.id==='hero'&&!s.playerName?'toi':memberName(holder.id))+'.'));
  if(previous&&entry.slot==='weapon')body.append(node('p','muted',hero?'Remplace ton '+lowerFirst(previous.label)+'.':'Remplace le '+lowerFirst(previous.label)+' '+ofName(memberName(id))+'.'));
 }
 if(entry.slot==='weapon'){
  const before=weaponValues(id,previous),after=weaponValues(id,entry),table=node('div','compare');
  for(const [symbol,label,key,unit] of [['sword','Attaque','attack',''],['target','Précision','accuracy',' %']]){
   const row=node('div'),old=before[key],value=after[key],change=worn?0:value-(old??0);
   row.innerHTML=ICONS[symbol]+'<span>'+label+'</span>';
   if(!worn)row.append(node('b','',old==null?'—':old+unit),node('i','','→'));
   row.append(node('strong',change>0?'up':change<0?'down':'',value+unit+(change>0?' ↑':change<0?' ↓':'')));table.append(row)
  }
  body.append(table)
 }
 if(!worn)body.append(btn(hero?'Équiper':'Équiper sur '+memberName(id),()=>{
  const equip=()=>{simulationTeam.equipSlot(id,entry.slot,entry.id);refresh()};
  if(holder)confirmUnequip(id,entry,holder,previous,equip);else equip()
 },'oct gold-button'));
 return [top,body]
}
// Prévient que l'objet va être retiré à son porteur avant de l'équiper sur « id ».
function confirmUnequip(id,item,holder,previous,equip){
 const dialog=node('dialog','team-confirm'),title=node('h2','','Déséquiper'),frame=node('div','unequip-item'),picture=node('div','oct unequip-picture'),img=node('img'),info=node('div'),wearer=node('span','','Équipé par ');
 dialog.setAttribute('aria-labelledby','team-confirm-title');title.id='team-confirm-title';img.src=item.icon;img.alt='';picture.append(img);
 wearer.append(node('b','',memberName(holder.id)));info.append(node('strong','',item.label),wearer);frame.append(picture,info);
 const named=who=>who==='hero'&&!s.playerName?'toi':memberName(who),agree=(item.feminine||item.plural?'e':'')+(item.plural?'s':'');
 const message=item.short+(item.plural?' seront':' sera')+' déséquipé'+agree+' '+ofName(named(holder.id))+' et équipé'+agree+' sur '+named(id)+'.';
 const actions=node('div','choice-buttons'),cancel=btn('Annuler',()=>dialog.close(),'oct');
 actions.append(cancel,btn('Déséquiper',()=>{dialog.close();equip()},'oct bright'));
 dialog.append(title,frame,node('p','',message));
 if(previous)dialog.append(node('p','muted',previous.short+(previous.plural?' retourneront':' retournera')+' dans l’inventaire.'));
 dialog.append(actions);showGameDialog(dialog);cancel.focus()
}
