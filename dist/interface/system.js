'use strict';
// Onglet Système : sauvegarde, options, développement et sortie.
const OPTIONS_KEY='chains-of-destiny-options-v1';
const TEXT_SPEEDS=[['Lente',36],['Normale',18],['Rapide',8]],TEXT_SIZES=[['Normale','normale'],['Grande','grande']];
let dialogueDelay=18,textSize='normale';
(function restoreOptions(){
 try{
  const data=JSON.parse(localStorage.getItem(OPTIONS_KEY));
  if(TEXT_SPEEDS.some(([,ms])=>ms===data?.delay))dialogueDelay=data.delay;
  Retro.choose(data?.retro);
  if(TEXT_SIZES.some(([,size])=>size===data?.size))textSize=data.size
 }catch{}
 document.body.dataset.text=textSize
})();
function saveOptions(){
 document.body.dataset.text=textSize;
 try{localStorage.setItem(OPTIONS_KEY,JSON.stringify({delay:dialogueDelay,size:textSize,retro:Retro.choice}))}catch{}
}
menuTabs.systeme=()=>{
 const shell=gameMenu,closed=FREE_EXPLORE||!!introSession,close=()=>shell.close();
 const text=(value,cls='')=>node('p',cls,value),list=(...rows)=>{const box=node('div','menu-list');box.append(...rows);return box};
 function home(message=''){
  if(scene==='title'){shell.page('gear','Options',[list(...settings())]);return}
  const saving=list(
   menuRow('save','Sauvegarder',()=>home(save()?'Partie sauvegardée.':'Stockage indisponible.'),{cls:'big'+(closed?'':' bright'),disabled:closed,value:closed?'À venir':''}),
   menuRow('history','Charger',()=>{if(restore()){close();explore()}else home('Aucune sauvegarde disponible.')},{cls:'big',disabled:closed,value:closed?'À venir':''}));
  const status=node('p','menu-note',message);status.setAttribute('role','status');status.hidden=!message;
  const options=list(...settings(),menuRow('tool','Développement',development));
  shell.page('gear','Système',[saving,status,sectionTitle('Options'),options,node('hr'),menuRow('leave',introSession?'Terminer l’essai':'Quitter',quit,{cls:'leave'})])
 }
 // Réglages communs au jeu et à l'écran titre.
 function settings(){
  return [menuRow('sound','Son',null,{value:'À venir',disabled:true}),menuRow('text','Texte',textOptions,{value:'Taille '+textSize}),menuRow('screen','Effet rétro',retroOptions,{value:Retro.CHOICES.find(([,id])=>id===Retro.choice)[0]}),menuRow('pad','Commandes',commands,{value:'Joystick'})]
 }
 function choices(label,values,current,choose,page=textOptions){
  const group=node('div','segments');group.setAttribute('role','group');group.setAttribute('aria-label',label);
  for(const [name,value] of values){const option=btn(name,()=>{choose(value);saveOptions();page()},'oct');option.setAttribute('aria-pressed',String(value===current()));group.append(option)}
  return [sectionTitle(label),group]
 }
 function textOptions(){
  shell.page('text','Texte',[...choices('Taille des dialogues',TEXT_SIZES,()=>textSize,value=>{textSize=value}),...choices('Vitesse d’affichage',TEXT_SPEEDS,()=>dialogueDelay,value=>{dialogueDelay=value})],home)
 }
 function retroOptions(){
  shell.page('screen','Effet rétro',[...choices('Décor et personnages façon PS1',Retro.CHOICES,()=>Retro.choice,Retro.choose,retroOptions),text('Gros pixels et couleurs réduites pour la scène. L’interface et les textes restent nets.','menu-note')],home)
 }
 function commands(){
  const table=node('dl','oct keys');
  for(const [what,how] of [['Marcher','Glisser le doigt n’importe où, flèches ou ZQSD'],['Agir','Bouton doré ou touche E'],['Inventaire','Touche I'],['Dialogue','Toucher, clic ou Entrée'],['Cibler en combat','Toucher la cible ou sa fiche']])table.append(node('dt','',what),node('dd','',how));
  shell.page('pad','Commandes',[table,text('En combat, attends que ta jauge ATB soit pleine. Les charges permettent les attaques spéciales. La couverture réduit les chances de toucher.','menu-note')],home)
 }
 function development(){
  const rows=[];
  if(!introSession)rows.push(menuRow('target','Combat rapide',()=>{close();startTestFight()},{cls:'bright'}));
  rows.push(
   menuRow('group','Personnage',()=>{s.gender=s.gender==='fille'?'garcon':'fille';if(!closed)save();development()},{value:s.gender==='fille'?'Fille':'Garçon'}),
   menuRow('history','Revoir l’intro',()=>{close();if(introSession)returnFromIntro();startIntroPreview()}),
   menuRow('sword','Modifier les stats',()=>stats()),
   menuRow('pin','Mine',()=>{s.mineAlert=!s.mineAlert;if(!closed)save();development()},{value:s.mineAlert?'En alerte':'Normale'}),
   menuRow('screen','Régler l’effet rétro',()=>{close();openRetroTool()}));
  shell.page('tool','Développement',[list(...rows)],home)
 }
 function stats(message=''){
  const form=node('form','stat-form'),fields=[['maxHp','PV max',1,9999],['attack','Attaque',0,9999],['defense','Défense',0,9999],['accuracy','Précision %',0,100],['evasion','Esquive %',0,100],['initiative','Initiative',0,999]];
  for(const [key,name,min,max] of fields){
   const label=node('label','',name),input=node('input');
   Object.assign(input,{type:'number',inputMode:'numeric',name:key,min,max,placeholder:'Auto',value:heroTestStats[key]??''});label.append(input);form.append(label)
  }
  const buttons=node('div','choice-buttons'),apply=btn('Appliquer',null,'oct gold-button'),reset=btn('Réinitialiser',()=>{heroTestStats={};stats('Valeurs habituelles rétablies.')},'oct');
  apply.type='submit';reset.type='button';buttons.append(reset,apply);form.append(buttons);
  form.onsubmit=event=>{
   event.preventDefault();const overrides={};
   for(const [key] of fields){const input=form.elements.namedItem(key);if(input.value!=='')overrides[key]=input.valueAsNumber}
   heroTestStats=overrides;stats('Statistiques appliquées.')
  };
  const note=text(message||'Essais de combat uniquement. Laisse un champ vide pour utiliser la valeur habituelle.','menu-note');note.setAttribute('role','status');
  shell.page('sword','Statistiques',[note,form],development)
 }
 function quit(){
  const buttons=node('div','choice-buttons');
  buttons.append(btn('Annuler',()=>home(),'oct'),btn('Confirmer',()=>{
   close();if(introSession){returnFromIntro();return}
   showTitle()
  },'oct danger'));
  shell.page('leave','Quitter',[text(introSession?'Terminer l’essai et revenir à la partie ?':'Revenir au menu principal ? La progression non sauvegardée sera perdue.'),buttons],home)
 }
 home()
};

// Essai : un curseur par effet, par-dessus le jeu qui continue. Seul le choix d'un préréglage est conservé.
function openRetroTool(){
 document.querySelector('.retro-tool')?.remove();
 const box=node('section','retro-tool'),head=node('div','retro-head'),fold=btn('Réduire',()=>{const on=box.classList.toggle('folded');fold.textContent=on?'Ouvrir':'Réduire'}),presets=node('div','segments'),sliders=node('div');
 box.setAttribute('aria-label','Réglage de l’effet rétro');
 const shut=btn('Fermer',()=>{Retro.includeUi(false);Retro.choose(Retro.choice);box.remove()}),buttons=node('div','retro-head');buttons.append(fold,shut);
 head.append(node('strong','','Rétro'),buttons);
 function draw(){
  presets.replaceChildren(...Retro.CHOICES.map(([name,id])=>{const b=btn(name,()=>{Retro.choose(id);saveOptions();draw()});b.setAttribute('aria-pressed',String(Retro.choice===id));return b}));
  sliders.replaceChildren(...Object.entries(Retro.SLIDERS).map(([id,[name,min,max,step,show]])=>{
   const label=node('label','',name),value=node('output','',show(Retro.values[id])),input=node('input');
   Object.assign(input,{type:'range',min,max,step,value:Retro.values[id]});input.setAttribute('aria-label',name);
   input.oninput=()=>{Retro.set(id,input.valueAsNumber);value.textContent=show(Retro.values[id])};label.append(value,input);return label
  }))
 }
 const check=node('label','check'),tick=node('input');tick.type='checkbox';tick.checked=Retro.ui;tick.onchange=()=>Retro.includeUi(tick.checked);check.append(tick,node('span','','Inclure l’interface'));
 draw();box.append(head,presets,sliders,check);document.body.append(box)
}
