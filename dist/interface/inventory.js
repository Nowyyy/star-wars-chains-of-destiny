'use strict';
// Inventaire d’exploration.
const bag=document.createElement('dialog');
bag.id='bag';bag.className='game-overlay';bag.setAttribute('aria-label','Inventaire');document.body.append(bag);
function inventory(){
 if(bag.open){bag.close();return}
 if(paused||testBattle||combatView.loading)return;
 stop();paused=true;
 const items=[{
  name:'Billet périmé',quantity:1,category:'Quête',icon:'icons/billet.svg',
  description:'Le seul souvenir que ton père a gardé du spatioport.',
  action:'Examiner',run:()=>{bag.close();paused=false;playDialogue('maison.billet',{actor:0})}
 }];
 bag.innerHTML=`<section class="stack squad bag-view">
  <div class="bag-heading"><h2 class="squad-title">Inventaire</h2><strong></strong></div>
  <input class="team-search" type="search" aria-label="Rechercher un objet" placeholder="Rechercher un objet">
  <div class="bag-filters" role="group" aria-label="Catégories"></div>
  <div class="gear-list" tabindex="0" aria-label="Objets possédés"></div>
  <section class="bag-detail" aria-live="polite"></section>
  <button autofocus class="squad-return">←  Retour</button>
 </section>`;
 bag.querySelector('strong').textContent=(s.credits||0)+' CR';
 const search=bag.querySelector('input'),filters=bag.querySelector('.bag-filters');
 const list=bag.querySelector('.gear-list'),detail=bag.querySelector('.bag-detail');
 const owned=items.filter(item=>item.quantity>0);
 let category=null;
 function icon(item){
  const img=document.createElement('img');img.src=item.icon||'icons/objet.svg';img.alt='';return img
 }
 function select(item,row){
  for(const button of list.children)button.setAttribute('aria-pressed',String(button===row));
  detail.replaceChildren();
  if(!item)return;
  const title=document.createElement('strong'),description=document.createElement('p');
  title.textContent=item.name;description.textContent=item.description;
  detail.append(icon(item),title,description);
  if(item.action&&typeof item.run==='function')detail.append(btn(item.action,item.run,'bag-action'))
 }
 function refresh(){
  list.replaceChildren();list.scrollTop=0;
  const query=normalizeItem(search.value);
  const matches=owned.filter(item=>(!category||item.category===category)&&normalizeItem(item.name).includes(query));
  for(const item of matches){
   const row=btn('',()=>select(item,row),'bag-row');
   const name=document.createElement('strong'),count=document.createElement('span');
   name.textContent=item.name;count.textContent='×'+item.quantity;
   row.append(icon(item),name,count);list.append(row)
  }
  select(matches[0],list.firstChild);
  if(!matches.length)list.textContent=owned.length?'Aucun objet ne correspond à la recherche.':'Ton inventaire est vide.'
 }
 for(const value of [null,...new Set(owned.map(item=>item.category).filter(Boolean))]){
  const filter=btn(value||'Tous',()=>{
   category=value;
   for(const button of filters.children)button.setAttribute('aria-pressed',String(button===filter));
   refresh()
  });
  filter.setAttribute('aria-pressed',String(value===category));filters.append(filter)
 }
 search.oninput=refresh;bag.querySelector('.squad-return').onclick=()=>bag.close();
 refresh();showGameDialog(bag)
}
bag.onclose=()=>{paused=false;if(scene==='walk')revealHud()};
