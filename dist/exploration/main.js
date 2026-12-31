'use strict';
// Boucle d’affichage et démarrage. À charger en dernier.
function frame(t){
 // Extend scenery behind the controls while preserving camera and hit coordinates.
 const w=playfield.clientWidth,h=playfield.clientHeight,fullH=canvas.clientHeight,D=Math.min(2,window.devicePixelRatio||1);
 if(w&&h){
 if(canvas.width!==Math.round(w*D)||canvas.height!==Math.round(fullH*D)){canvas.width=Math.round(w*D);canvas.height=Math.round(fullH*D)}
 c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,w,fullH);clock=t;
 if(aurekDialogue?.phase==='return'&&t-aurekDialogue.started>=550){aurekDialogue=null;paused=false;$('#menu').disabled=locked;stop()}
 let px=s.x,py=s.y,dt=Math.min(.05,Math.max(0,(t-stamp)/1000));if(transition)updateTransition(dt);else move(dt);
 updateHud(t);
 if(!transition&&(px!==s.x||py!==s.y))heading=Math.round(Math.atan2(s.x-px,s.y-py)*4/Math.PI)*Math.PI/4;
 for(let i=0;i<32;i++)box((i*73+t*.009)%w,h-((i*39+t*.022)%h),2,2,i%2?'#ffbf6da1':'#ff9b635e');
 if(testBattle){tickTestBattle(t);if(testBattle)drawTestBattle(w,h,t)}
 else if(zone==='corridor')corridorDraw(w,h);else if(zone==='residential'||zone==='mine'||zone==='home'||zone==='upstairs')residentialDraw(w,h);else mapDraw(w,h);
 if(transition&&transition.fade>0)box(0,0,w,fullH,'rgba(0,0,0,'+transition.fade+')');
 }
 stamp=t;requestAnimationFrame(frame)
}
function restart(){
 s=fresh();zone='port';corridorX=100;corridorY=.80;visits.clear();heading=.45;
 if(FREE_EXPLORE)explore();else characterSetup()
}
function characterSetup(){
 init('setup');title('GEBOTH // HABITATIONS','Ton personnage');
 panel.innerHTML='<h2>Qui es-tu ?</h2><form id="create-character"><label for="player-name">Prénom</label><input id="player-name" name="name" maxlength="24" required autocomplete="off" style="display:block;width:100%;margin:8px 0;padding:10px;font-size:16px"><label for="player-gender">Personnage</label><select id="player-gender" style="display:block;width:100%;margin:8px 0;padding:10px;font-size:16px"><option value="garcon">Garçon</option><option value="fille">Fille</option></select><button class="gold" type="submit">Commencer</button></form>';
 $('#create-character').onsubmit=e=>{e.preventDefault();const name=$('#player-name').value.trim();if(!name)return;s.playerName=name;s.gender=$('#player-gender').value;s.morning=0;zone='home';corridorX=1246;corridorY=737;save();explore()};
}
rechargerDonneesMonde();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)rechargerDonneesMonde()});
$('#menu').onclick=menu;if(FREE_EXPLORE||restore())explore();else characterSetup();requestAnimationFrame(frame)
