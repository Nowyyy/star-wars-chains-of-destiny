'use strict';
// Fenêtres de confirmation, centrées sur le terrain de jeu.
function showGameDialog(dialog){
 function position(){const rect=gameRoot.getBoundingClientRect();dialog.style.setProperty('--game-dialog-x',(rect.left+rect.width/2)+'px')}
 position();window.addEventListener('resize',position);
 dialog.addEventListener('close',()=>{window.removeEventListener('resize',position);dialog.remove()},{once:true});
 document.body.append(dialog);dialog.showModal()
}
