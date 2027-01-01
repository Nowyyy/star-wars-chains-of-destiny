'use strict';
// Menu Pause : options, développement, sauvegarde, sortie.
let dialogueDelay=18;
function menu(){
 if(locked||paused||scene!=='walk'||transition)return;
 stop();paused=true;document.body.classList.add('menu-seen');
 const {view,close}=createGameOverlay(()=>{paused=false;stop()});
 const dialog=view.closest('dialog');dialog.classList.add('pause-window');dialog.setAttribute('aria-label','Pause');
 view.className='pause-layout';
 view.innerHTML=`<section class="pause-card"><div class="pause-heading"><div><small>Chains of Destiny</small><h2>Pause</h2></div>
 <button aria-label="Développement" aria-expanded="false" class="pause-tool"><svg viewBox="0 0 24 24" width="23" height="23" fill="currentColor" aria-hidden="true"><path d="M22 5.3a6 6 0 0 1-7.7 7.6L6 21.2a2.5 2.5 0 1 1-3.5-3.5l8.4-8.3A6 6 0 0 1 18.6 2l-4.1 4.1 3.3 3.3Z"/></svg></button></div><div class="pause-tiles"></div><div class="pause-buttons"></div></section><section class="pause-card pause-side" hidden></section>`;
 const tool=view.querySelector('.pause-tool'),list=view.querySelector('.pause-buttons'),side=view.querySelector('.pause-side');
 function hide(){
  side.hidden=true;side.replaceChildren();tool.setAttribute('aria-expanded','false');
  list.parentElement.inert=false;tool.focus()
 }
 function sync(){list.parentElement.inert=!side.hidden&&matchMedia('(max-width:740px)').matches}
 window.addEventListener('resize',sync);
 dialog.addEventListener('close',()=>window.removeEventListener('resize',sync),{once:true});
 dialog.addEventListener('cancel',e=>{if(!side.hidden){e.preventDefault();e.stopImmediatePropagation();hide()}},true);
 function open(title){
  side.hidden=false;side.scrollTop=0;sync();
  side.innerHTML='<div class="pause-heading"><h3></h3><button aria-label="Fermer le panneau">×</button></div>';
  side.querySelector('h3').textContent=title;
  const x=side.querySelector('button');x.onclick=hide;x.focus();
  tool.setAttribute('aria-expanded',String(title==='Développement'||title==='Statistiques'))
 }
 function note(text){const p=document.createElement('p');p.textContent=text;side.append(p)}
 function options(){
  open('Options');
  const speeds=[['Lent',36],['Normal',18],['Rapide',8]];
  const speed=btn('',()=>{dialogueDelay=speeds[(speeds.findIndex(a=>a[1]===dialogueDelay)+1)%speeds.length][1];label()});
  function label(){speed.textContent='Texte · '+speeds.find(a=>a[1]===dialogueDelay)[0]}
  label();side.append(speed);
  note('Flèches, ZQSD ou joystick pour marcher. E pour interagir, I pour l’inventaire. Entrée pour avancer dans un dialogue.');
  note('En combat, attends que ta jauge ATB soit pleine. Les pastilles permettent les attaques spéciales. La couverture réduit les chances de toucher.')
 }
 function development(){
  open('Développement');
  const gender=btn('',()=>{
   s.gender=s.gender==='fille'?'garcon':'fille';
   if(!FREE_EXPLORE&&!introSession)save();
   update()
  });
  function update(){gender.textContent='Personnage · '+(s.gender==='fille'?'Fille':'Garçon')}
  update();
  if(!introSession)side.append(btn('Combat rapide',()=>{close();startTestFight()},'pause-main'));
  side.append(gender,btn('Revoir l’intro',()=>{close();if(introSession)returnFromIntro();startIntroPreview()}),btn('Modifier les stats',stats));
 }
 function stats(){
  open('Statistiques');
  note('Essais de combat uniquement. Laisse un champ vide pour utiliser la valeur habituelle.');
  const form=document.createElement('form');
  const fields=[['maxHp','PV max',1,9999],['attack','Attaque',0,9999],['defense','Défense',0,9999],['accuracy','Précision %',0,100],['evasion','Esquive %',0,100],['initiative','Initiative',0,999]];
  for(const [key,name,min,max] of fields){
   const label=document.createElement('label'),input=document.createElement('input');
   Object.assign(input,{type:'number',inputMode:'numeric',name:key,min,max,placeholder:'Auto',value:heroTestStats[key]??''});
   label.append(name,input);form.append(label)
  }
  const apply=btn('Appliquer',null,'pause-apply');apply.type='submit';form.append(apply);
  form.onsubmit=e=>{
   e.preventDefault();const overrides={};
   for(const [key] of fields){const input=form.elements.namedItem(key);if(input.value!=='')overrides[key]=input.valueAsNumber}
   heroTestStats=overrides;development();note('Statistiques appliquées.')
  };
  side.append(form,btn('Réinitialiser',()=>{heroTestStats={};stats()}),btn('Retour',development))
 }
 tool.onclick=()=>tool.getAttribute('aria-expanded')==='true'?hide():development();
 const saves=btn('Sauvegarder / Charger',()=>{
  open('Partie');
  side.append(btn('Sauvegarder',()=>note(save()?'Partie sauvegardée.':'Stockage indisponible.')),btn('Charger',()=>{if(restore()){close();explore()}else note('Aucune sauvegarde disponible.')}))
 });
 if(FREE_EXPLORE||introSession){
  saves.disabled=true;const tag=document.createElement('span');tag.textContent='À venir';saves.append(tag)
 }
 const tiles=view.querySelector('.pause-tiles');
 for(const [label,name,run] of [['Inventaire','bag',inventory],['Groupe','group',openTeamFromExploration],['Journal','journal',openJournal]]){
  const tile=btn('',()=>{close();run()});tile.innerHTML=ICONS[name]+'<span>'+label+'</span>';
  tile.disabled=name==='group'&&!!introSession;tiles.append(tile)
 }
 list.append(btn('Reprendre',close,'pause-main'),btn('Options',options),saves,btn('Quitter',()=>{
  open('Quitter');
  note(introSession?'Terminer l’essai et revenir à la partie ?':'Revenir à l’accueil ? La progression non sauvegardée sera perdue.');
  side.append(btn('Annuler',hide),btn('Confirmer',()=>{
   close();if(introSession){returnFromIntro();return}
   heroTestStats={};init('home');$('#menu').disabled=true;
   panel.innerHTML='<small>Chains of Destiny</small><h2>Accueil</h2><div class="stack"></div>';
   const actions=panel.querySelector('.stack');
   actions.append(btn(FREE_EXPLORE?'Explorer le spatioport':'Nouvelle partie',restart));
   if(!FREE_EXPLORE)actions.append(btn('Charger',()=>{if(restore())explore();else flash('Aucune sauvegarde disponible')}))
  }))
 }));
 list.firstChild.focus()
}
