'use strict';
// Fiches du groupe et équipement.
function openTeamFromExploration(){
 if(locked||paused||transition||scene!=='walk'||introSession)return;
 stop();paused=true;
 const overlay=createGameOverlay(()=>{paused=false;stop()});
 showTeamScreen(overlay.close,overlay.view);
}
function showTeamScreen(onClose,view=panel){
 view.replaceChildren();
 const screen=document.createElement('div');screen.className='stack team-screen';view.append(screen);
 const content=document.createElement('div');content.className='stack';content.textContent='Chargement…';screen.append(content);
 fetch('combat-config.json',{cache:'no-store'}).then(response=>{if(!response.ok)throw Error('Configuration indisponible');return response.json()}).then(config=>{
  if(!screen.isConnected)return;
  const roster=[config.units.find(u=>u.id==='hero'),config.reinforcements.find(u=>u.id==='medic')];
  if(roster.some(u=>!u))throw Error('Personnages indisponibles');
  const items=EquipmentCatalog.items,slots=EquipmentCatalog.slots;
  const nameOf=id=>id==='hero'?(s.playerName||'Toi'):'Aurek Korr';
  const itemById=id=>items.find(item=>item.id===id);
  function memberStats(unit,level){
   const hp=unit.maxHp+(level.level-1)*5;
   if(unit.id==="hero")unit={...unit,...heroTestStats};
   return [
    ['PV max',unit.id==='hero'?heroTestStats.maxHp??hp:hp,'M12 21 3 12C-3 5 6 0 12 7C18 0 27 5 21 12Z'],
    ['Attaque',unit.attack,'M3 21 20 4M5 13 11 19M13 8 21 3 16 11'],
    ['Défense',unit.defense,'M12 2 3 6V11Q4 18 12 22Q20 18 21 11V6Z'],
    ['Précision',unit.accuracy,'M12 4a8 8 0 1 1-.01 0M12 0V8M12 16V24M0 12H8M16 12H24'],
    ['Esquive',unit.evasion,'M2 19Q4 8 20 8M14 3 21 8 14 14'],
    ['Initiative',unit.initiative,'M3 4 11 12 3 20M12 4 20 12 12 20']
   ]
  }
  function statTerm(label,icon){
   const term=node("dt","");
    term.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icon+'"/></svg>';
   term.append(label);return term
  }
  function node(tag,cls,text){
   const el=document.createElement(tag);el.className=cls;
   if(text!=null)el.textContent=text;
   return el
  }
  function bust(id){
   const el=node('span','team-portrait '+(id==='hero'?'team-portrait-player':'team-portrait-aurek'));
   el.setAttribute('aria-hidden','true');
   if(id==='hero')framePlayer(el,s.gender==='fille'?'fille':'garcon','neutre');
   return el
  }
  function showCharacter(id){
   const dialog=view.closest('dialog');
   const scroll=dialog&&content.className.includes('squad')?dialog.scrollTop:0;
   content.replaceChildren();content.className='stack squad';
   const unit=roster.find(u=>u.id===id),level=simulationProgress.get(id);
   const layout=node('div','squad-layout'),rail=node('div','squad-rail'),sheet=node('section','squad-sheet');
   for(let i=0;i<4;i++){
    const member=roster[i];
    if(!member){
     const empty=node('div','squad-card vacant');
     empty.append(node('span','vacant-icon','+'),node('span','','Vide'));rail.append(empty);continue
    }
    const card=btn('',()=>{showCharacter(member.id);content.querySelector('.squad-card[aria-pressed=true]').focus({preventScroll:true})},'squad-card');
    card.setAttribute('aria-pressed',String(member.id===id));
    card.append(bust(member.id),node('span','',nameOf(member.id)));rail.append(card)
   }
   const stats=node('dl','squad-stats');
   for(const [label,value,icon] of memberStats(unit,level)){
    const cell=node('div','');cell.append(statTerm(label,icon),node('dd','',value==null?'—':value+(['Esquive','Précision'].includes(label)?'%':'')));stats.append(cell)
   }
   sheet.append(bust(id),node('h3','',nameOf(id)),node('div','squad-level','Niv. '+level.level+'  ·  '+level.xp+' / '+CombatProgression.required(level.level)+' EXP'),stats);
   layout.append(rail,sheet);
   const gear=node('div','squad-gear');
   for(const slot of slots){
    const item=itemById(simulationTeam.equipped(id,slot.id));
    const button=btn('',()=>showItems(id,slot.id),'squad-slot');
    button.setAttribute('aria-label',slot.label+' · '+(item?.label||'Vide'));
    if(item){const img=node('img','');img.src=item.icon||'icons/objet.svg';img.alt='';button.append(img)}
    else button.append(node('span','empty-slot','+'));
    button.append(node('span','',item?.label||slot.label));gear.append(button)
   }
   content.append(node('h2','squad-title','Groupe'),layout,node('h3','squad-section','Équipement'),gear);
   const toggle=btn('',()=>{
    simulationTeam.setIncluded(!simulationTeam.get().includeAurek);
    updateParticipation()
   },'squad-participation');
   function updateParticipation(){
    const present=simulationTeam.get().includeAurek;
    toggle.textContent=present?'Retirer Aurek des essais':'Ajouter Aurek aux essais';
    toggle.setAttribute('aria-pressed',String(present))
   }
   updateParticipation();
   content.append(toggle,btn('←  Retour',onClose,'squad-return'));
   if(dialog)dialog.scrollTop=scroll
  }
  function confirmTransfer(id,slot,item,from,refresh){
   const previous=itemById(simulationTeam.equipped(id,slot)),dialog=document.createElement('dialog');dialog.className='team-confirm';dialog.setAttribute('aria-labelledby','team-confirm-title');
   const title=document.createElement('h2');title.id='team-confirm-title';title.textContent='Transférer cet objet ?';
   const message=document.createElement('p');message.textContent=item.label+' est équipé par '+nameOf(from.id)+'. '+(previous?nameOf(from.id)+' recevra '+previous.label+' en échange.':'Il sera retiré de son équipement.');
   const actions=document.createElement('div');actions.className='team-confirm-actions';
   const cancel=btn('Annuler',()=>dialog.close());
   const confirm=btn(previous?'Confirmer l’échange':'Confirmer le transfert',()=>{simulationTeam.equipSlot(id,slot,item.id);dialog.close();refresh()},'gold');
   actions.append(cancel,confirm);dialog.append(title,message,actions);dialog.onclose=()=>dialog.remove();document.body.append(dialog);showGameDialog(dialog);cancel.focus();
  }
  function showItems(id,slotId){
   const slot=slots.find(value=>value.id===slotId);if(!slot)return showCharacter(id);
   const unit=roster.find(u=>u.id===id),level=simulationProgress.get(id);
   content.replaceChildren();content.className='stack squad arsenal';
   const title=node('h2','squad-title',slotId==='weapon'?'Armes':slotId==='outfit'?'Tenues':'Équipements');
   const banner=node('section','gear-banner'),head=node('div','gear-head'),badge=node('span','');
   head.append(node('strong','',nameOf(id)),badge);
   const stats=node('dl','gear-stats');stats.setAttribute('aria-live','polite');
   banner.append(bust(id),head,stats,node('div','gear-note','Attaque et précision de l’action de base'));
   const search=node('input','team-search');search.type='search';
   search.placeholder=slotId==='weapon'?'Rechercher une arme':'Rechercher un objet';
   search.setAttribute('aria-label',search.placeholder);
   const list=node('div','gear-list');list.tabIndex=0;
   content.append(title,banner,search,list,btn('←  Retour',()=>showCharacter(id),'squad-return'));
   const dialog=view.closest('dialog');if(dialog)dialog.scrollTop=0;
   const attackOf=key=>config.attacks[CombatCore.actions[key]?.attack];
   function values(item){
    const base=item?.weapon?.actions.map(attackOf).find(Boolean);
    return memberStats(unit,level).map(([label,value,icon])=>{
     if(label==='Attaque'&&base&&value==null)value=base.damage;
     if(label==='Précision'&&base&&value==null)value=Math.round(base.accuracy*100);
     return [label,value,icon]
    })
   }
   function preview(item){
    const current=itemById(simulationTeam.equipped(id,'weapon'));
    const before=values(current),after=values(slotId==='weapon'&&item?item:current);
    const comparing=item&&item.id!==simulationTeam.equipped(id,slotId);
    badge.textContent=comparing?'Aperçu':'Actuel';stats.replaceChildren();
    after.forEach(([label,value,icon],i)=>{
     const old=before[i][1],cell=node('div',''),dd=node('dd','');
     const format=n=>n==null?'—':n+(['Précision','Esquive'].includes(label)?'%':'');
     dd.append(format(old));
     if(comparing&&value!=null&&old!=null){
      const diff=value-old;
      dd.append(' → ',node('span',diff>0?'gain':diff<0?'loss':'',format(value)))
     }
     cell.append(statTerm(label,icon),dd);stats.append(cell)
    })
   }

   let active;
   function refresh(){
    active=null;preview(null);list.replaceChildren();list.scrollTop=0;
    const query=normalizeItem(search.value);
    const options=items.filter(item=>item.slot===slotId&&normalizeItem(item.label).includes(query));
    if(!options.length)list.append(node('p','gear-empty',query?'Aucun résultat.':'Aucun objet disponible pour cet emplacement.'));
    for(const item of options){
     const owner=simulationTeam.owner(item.id),worn=owner?.id===id;
     const row=node('div','gear-row'),choose=btn('',select,'gear-choice'),img=node('img','');
     img.src=item.icon||'icons/objet.svg';img.alt='';
     const info=node('span','');
     info.append(node('strong','',item.label),node('span',worn?'worn':'',worn?'✓ Équipé':owner?'Sur '+nameOf(owner.id):'Disponible'));
     choose.append(img,info);choose.setAttribute('aria-pressed','false');row.append(choose);list.append(row);
     function select(){
      if(active===row)return;
      if(active){
       active.firstChild.setAttribute('aria-pressed','false');
       while(active.childNodes.length>1)active.lastChild.remove()
      }
      active=row;choose.setAttribute('aria-pressed','true');preview(item);
      if(!worn)row.append(btn('Équiper',()=>{
       if(owner)confirmTransfer(id,slotId,item,owner,refresh);
       else{simulationTeam.equipSlot(id,slotId,item.id);refresh()}
      },'gear-equip'));
      const detail=node('div','gear-detail');
      for(const key of item.weapon?.actions||[]){
       const spec=attackOf(key);if(!spec)continue;
       const cost=config.momentum?.costs?.[key]||0;
       detail.append(node('div','',CombatCore.actions[key].label+' · '+spec.damage+' dégâts · '+Math.round(spec.accuracy*100)+' %'+(cost?' · '+cost+' pastilles':'')))
      }
      if(!detail.childNodes.length&&item.description)detail.append(item.description);
      if(detail.childNodes.length)row.append(detail);
      const top=row.offsetTop,bottom=top+row.offsetHeight;
      if(top<list.scrollTop||bottom>list.scrollTop+list.clientHeight)list.scrollTop=Math.min(top,Math.max(0,bottom-list.clientHeight))
     }
    }
   }
   search.oninput=refresh;refresh()
  }
  showCharacter(roster[0].id)
 }).catch(error=>{if(screen.isConnected){content.textContent='Équipe indisponible : '+error.message;content.append(btn('Retour au jeu',onClose))}});
}
