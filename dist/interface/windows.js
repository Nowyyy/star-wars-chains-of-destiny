'use strict';
// Fenêtres superposées au terrain de jeu.
// Keep dialogs inside the playfield while the controls retain their layout.
function showGameDialog(dialog){
 function position(){const rect=$('#stage').getBoundingClientRect();dialog.style.setProperty('--game-dialog-x',(rect.left+rect.width/2)+'px');dialog.style.setProperty('--game-dialog-y',(rect.top+rect.height/2)+'px');dialog.style.setProperty('--game-dialog-width',Math.max(1,Math.min(rect.width-20,480))+'px');dialog.style.setProperty('--game-dialog-height',Math.max(1,rect.height-20)+'px')}
 position();window.addEventListener('resize',position);dialog.addEventListener('close',()=>window.removeEventListener('resize',position),{once:true});dialog.showModal();
}
function createGameOverlay(onDismiss){
 const dialog=document.createElement('dialog'),view=document.createElement('div');dialog.className='game-overlay';dialog.setAttribute('aria-label','Menu du jeu');dialog.append(view);document.body.append(dialog);
 let finished=false;
 function close(){if(finished)return;finished=true;if(scene==='walk')revealHud();if(dialog.open)dialog.close();dialog.remove();onDismiss()}
 dialog.addEventListener('cancel',event=>{event.preventDefault();close()});dialog.addEventListener('close',close);showGameDialog(dialog);
 return {view,close};
}
const normalizeItem=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
