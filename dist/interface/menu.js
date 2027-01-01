'use strict';
// Menu de jeu plein écran : cadre commun aux onglets Groupe, Inventaire, Journal et Système.
const MENU_TABS=[['groupe','Groupe','group'],['inventaire','Inventaire','box'],['journal','Journal','journal'],['systeme','Système','gear']];
const menuTabs={};
let gameMenu=null,menuMember='hero';
// La configuration du simulateur fournit statistiques, dégâts et stock.
let menuConfig=null;
async function loadMenuConfig(){
 if(menuConfig)return menuConfig;
 const response=await fetch('combat-config.json',{cache:'no-store'});
 if(!response.ok)throw Error('Configuration indisponible');
 return menuConfig=await response.json()
}
function menu(){openMenu(introSession?'systeme':'groupe')}
function openMenu(tab='groupe',options={}){
 if(gameMenu){gameMenu.show(tab,options);return}
 // Depuis l'écran titre, seul l'onglet des options est proposé.
 const fromTitle=scene==='title';
 if(!fromTitle&&(locked||paused||scene!=='walk'||transition||testBattle||combatView.loading))return;
 stop();paused=true;if(!fromTitle)document.body.classList.add('menu-seen');
 const dialog=node('dialog','game-menu'),head=node('header','menu-head'),body=node('div','menu-body'),nav=node('nav','menu-nav');
 const title=node('h2'),symbol=node('span','menu-symbol'),exit=iconButton('close','Fermer le menu',()=>back());
 let parent=null,sheetClosed=null;
 head.append(symbol,title,node('i','rule'),exit);nav.setAttribute('aria-label','Menu');
 for(const [id,label,name] of MENU_TABS){
  const button=btn('',()=>gameMenu.show(id));button.innerHTML=ICONS[name]+'<span>'+label+'</span>';button.dataset.tab=id;
  button.disabled=id==='groupe'&&!!introSession;nav.append(button)
 }
 nav.hidden=fromTitle;
 const panelSheet=node('section','oct menu-sheet');panelSheet.hidden=true;panelSheet.setAttribute('aria-live','polite');
 dialog.append(head,body,panelSheet,nav);document.body.append(dialog);
 // « parent » est défini dans un sous-écran : fermer ou Échap y ramène d'abord.
 function back(){if(!panelSheet.hidden)hideSheet();else if(parent)parent();else close()}
 // Volet de détail posé sur le bas de l'écran, au-dessus du contenu.
 function sheet(content,onClose){
  sheetClosed=onClose;panelSheet.replaceChildren(iconButton('close','Fermer le détail',hideSheet),...content);panelSheet.hidden=false;panelSheet.scrollTop=0
 }
 function hideSheet(){if(panelSheet.hidden)return;panelSheet.hidden=true;panelSheet.replaceChildren();const closed=sheetClosed;sheetClosed=null;closed?.()}
 function page(name,label,content,onBack=null){
  sheetClosed=null;hideSheet();parent=onBack;symbol.innerHTML=ICONS[name];title.textContent=label;exit.innerHTML=ICONS[onBack?'back':'close'];exit.setAttribute('aria-label',onBack?'Retour':'Fermer le menu');
  body.replaceChildren(...content);body.scrollTop=0;dialog.setAttribute('aria-label',label)
 }
 function show(tab,options={}){
  gameMenu.tab=tab;
  for(const button of nav.children)button.setAttribute('aria-current',button.dataset.tab===tab?'page':'false');
  menuTabs[tab](options)
 }
 // Synchrone : une action lancée juste après trouve le jeu déjà repris.
 function close(){
  if(gameMenu?.close!==close)return;
  gameMenu=null;if(dialog.open)dialog.close();dialog.remove();paused=false;stop();if(scene==='walk')revealHud()
 }
 dialog.addEventListener('cancel',event=>{event.preventDefault();back()});
 dialog.addEventListener('close',close);
 gameMenu={show,page,sheet,hideSheet,close,body,tab};
 dialog.showModal();show(tab,options)
}
function iconButton(name,label,run){const button=btn('',run,'oct square');button.innerHTML=ICONS[name];button.setAttribute('aria-label',label);return button}
// Ligne à flèche : pictogramme, libellé et valeur facultative.
function menuRow(name,label,run,{value='',cls='',disabled=false}={}){
 const row=btn('',run,'oct menu-row '+cls);
 row.innerHTML=ICONS[name]+'<strong></strong><span></span>'+(disabled?'':ICONS.next);
 row.querySelector('strong').textContent=label;row.querySelector('span').textContent=value;row.disabled=disabled;
 return row
}
function sectionTitle(text,side){
 const head=node('div','section-title');head.append(node('h3','',text),side||node('i','rule'));return head
}
