// Clic sur une cible et raccourcis clavier du combat.
document.querySelector('canvas')?.addEventListener('click',event=>{
 if(!testBattle||!combatView.pick||combatView.anim)return;
 const rect=event.currentTarget.getBoundingClientRect();
 const X=event.clientX-rect.left,Y=event.clientY-rect.top;
 const chosen=combatView.hitBoxes.find(({x,y,s,dx})=>
  (Math.abs(X-x)<13*s&&Y<=y+4*s&&Y>=y-40*s)||
  (Math.abs(X-x-dx)<32&&Math.abs(Y-y)<16));
 if(chosen)testBattleAction(combatView.pick,chosen.id)
});
window.addEventListener('keydown',e=>{
 if(!testBattle||scene!=='fight'||e.repeat||document.querySelector('#lineup')?.open)return;
 if(combatView.intro){
  if(['Enter',' ','Escape'].includes(e.key)){e.preventDefault();finishIntro()}
  return
 }
 if(testBattle.snapshot().phase!=='player')return;
 if(combatView.itemsOpen&&!combatView.pick&&e.key==='Escape'){e.preventDefault();combatView.itemsOpen=false;syncTestBattle();return}
 if(combatView.pick&&e.key==='Escape'){cancelTarget();return}
 const index=Number(e.key)-1;
 if(Number.isInteger(index)&&index>=0&&index<panel.children[2]?.children.length){e.preventDefault();panel.children[2]?.children[index]?.click()}
});
