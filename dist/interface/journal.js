'use strict';
// Onglet Journal : contenu de donnees/journal.json. Aucun déclencheur de quête n'existe encore.
let journalData=null,trackedQuest=null;
// Objectif affiché dans le bandeau quand une quête est suivie.
function trackedObjective(){return trackedQuest?.etapes?.find(step=>!step.fait)?.texte||trackedQuest?.titre||null}
menuTabs.journal=async()=>{
 const shell=gameMenu;
 try{
  if(!journalData){const response=await fetch('donnees/journal.json',{cache:'no-store'});if(!response.ok)throw Error('fichier introuvable');journalData=await response.json()}
 }catch(error){if(gameMenu===shell)shell.page('journal','Journal',[node('p','menu-note','Journal indisponible : '+error.message)]);return}
 if(gameMenu!==shell||shell.tab!=='journal')return;
 const {principale,secondaires=[],terminees=[],personnages=[],factions=[],exemple}=journalData;
 const home=()=>{
  const content=[];
  if(principale)content.push(questCard(principale));
  content.push(sectionTitle('Quêtes secondaires'));
  const list=node('div','menu-list');
  for(const quest of secondaires)list.append(menuRow('diamond',quest.titre,()=>shell.page('journal',quest.titre,[node('p','menu-note',quest.resume||'Aucun détail pour le moment.')],home),{cls:'quest-row'}));
  list.append(menuRow('check','Quêtes terminées',()=>infos('check','Quêtes terminées',terminees.map(quest=>quest.titre)),{value:String(terminees.length),cls:'quest-row done'}));
  const tiles=node('div','info-tiles');
  for(const [name,label,entries] of [['pin','Lieux',null],['group','Personnages',personnages],['flag','Factions',factions]]){
   const tile=btn('',()=>entries?infos(name,label,entries):places(),'oct');tile.innerHTML=ICONS[name]+'<span>'+label+'</span>';tiles.append(tile)
  }
  content.push(list,sectionTitle('Infos'),tiles);
  if(exemple)content.push(node('p','menu-note','Quêtes d’exemple : leur progression n’est pas encore reliée au jeu.'));
  shell.page('journal','Journal',content)
 };
 function infos(name,label,entries){
  const list=node('ul','oct info-list');for(const entry of entries)list.append(node('li','',entry));
  shell.page(name,label,[entries.length?list:node('p','menu-note','Rien à afficher pour le moment.')],home)
 }
 // Lieux de donnees/monde.json, regroupés par planète.
 function places(){
  const content=[];
  for(const [id,planet] of Object.entries(donneesMonde?.planetes||{})){
   const list=node('ul','oct info-list'),here=id===donneesMonde.planete_active;
   for(const [key,name] of Object.entries(planet.zones||{})){const line=node('li','',name);if(here&&key===zone)line.append(node('em','','Tu es ici'));list.append(line)}
   content.push(sectionTitle(planet.nom),list)
  }
  shell.page('pin','Lieux',content.length?content:[node('p','menu-note','Rien à afficher pour le moment.')],home)
 }
 home()
};
function questCard(quest){
 const card=node('article','oct quest'),head=btn('',()=>{const open=head.getAttribute('aria-expanded')!=='true';head.setAttribute('aria-expanded',String(open));more.hidden=!open},'quest-head');
 head.innerHTML=ICONS.flag+'<span>Quête principale</span>'+ICONS.down;head.setAttribute('aria-expanded','true');
 const more=node('div'),steps=node('ol');
 const current=quest.etapes.find(step=>!step.fait);
 for(const step of quest.etapes){
  const line=node('li',step.fait?'done':step===current?'current':'');line.innerHTML=ICONS[step.fait?'check':'diamond'];
  line.append(node('span','',step.texte));if(step.fait)line.setAttribute('aria-label',step.texte+', fait');steps.append(line)
 }
 const follow=btn('',()=>{trackedQuest=trackedQuest===quest?null:quest;label();syncExplorationHeader()},'oct gold-button');
 const label=()=>{follow.textContent=trackedQuest===quest?'Ne plus suivre':'Suivre'};label();
 more.append(node('p','',quest.resume),steps,follow);card.append(head,node('h3','',quest.titre),more);return card
}
