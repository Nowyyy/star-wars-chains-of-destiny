// Clic sur une cible et raccourcis clavier du combat.
document.querySelector('canvas')?.addEventListener('click',event=>{
 if(!testBattle||!combatView.pick||combatView.anim)return;
 const rect=event.currentTarget.getBoundingClientRect();
 const X=event.clientX-rect.left,Y=event.clientY-rect.top;
 const chosen=combatView.hitBoxes.find(({x,y,s})=>
  Math.abs(X-x)<13*s&&Y<=y+4*s&&Y>=y-40*s);
 if(chosen)selectTarget(chosen.id)
});
window.addEventListener('keydown',e=>{
 if(!testBattle||scene!=='fight'||e.repeat||document.querySelector('#lineup')?.open)return;
 if(combatView.intro){
  if(['Enter',' ','Escape'].includes(e.key)){e.preventDefault();finishIntro()}
  return
 }
 const st=testBattle.snapshot();if(st.phase!=='player'||combatView.anim)return;
 const {pick,itemsOpen}=combatView;
 if((pick||itemsOpen)&&e.key==='Escape'){e.preventDefault();cancelTarget();return}
 if(pick){
  // Un bouton qui a le focus garde son propre comportement avec Entrée.
  if(e.key==='Enter'&&!e.target?.closest?.('button')){e.preventDefault();confirmTarget()}
  const step={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
  if(step){e.preventDefault();const ids=testBattle.targets(st.current,pick);selectTarget(ids[(ids.indexOf(combatView.target)+step+ids.length)%ids.length])}
 }
 const index=Number(e.key)-1;
 if(Number.isInteger(index)&&combatView.commands[index]){e.preventDefault();combatView.commands[index].click()}
});
