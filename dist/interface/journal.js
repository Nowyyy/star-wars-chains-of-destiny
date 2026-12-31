'use strict';
// Journal des quêtes.
function openJournal(){
 if(locked||paused||transition||scene!=='walk')return;
 stop();paused=true;
 const {view,close}=createGameOverlay(()=>{paused=false;stop()});
 view.closest('dialog').setAttribute('aria-label','Journal des quêtes');
 view.className='stack squad journal-view';
 view.innerHTML='<h2 class="squad-title">Journal</h2><section><strong>Journal des quêtes · À venir</strong><p>Le suivi des quêtes n’est pas encore disponible. Tes quêtes en cours et terminées, leurs briefings et leurs objectifs apparaîtront ici.</p></section>';
 view.append(btn('←  Retour',close,'squad-return'))
}
