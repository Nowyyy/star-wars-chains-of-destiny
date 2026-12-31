'use strict';
// Boucle d’affichage et démarrage. À charger en dernier.
function frame(t){
 // Extend scenery behind the controls while preserving camera and hit coordinates.
 const w=playfield.clientWidth,h=playfield.clientHeight,fullH=canvas.clientHeight;
 if(w&&h){
  const density=Math.min(2,window.devicePixelRatio||1),width=Math.round(w*density),height=Math.round(fullH*density);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  c.setTransform(density,0,0,density,0,0);c.clearRect(0,0,w,fullH);clock=t;
  update(t,Math.min(.05,Math.max(0,(t-stamp)/1000)));
  for(let i=0;i<32;i++)box((i*73+t*.009)%w,h-((i*39+t*.022)%h),2,2,i%2?'#ffbf6da1':'#ff9b635e');
  if(testBattle){tickTestBattle(t);if(testBattle)drawTestBattle(w,h,t)}
  else drawZone(w,h);
  if(transition&&transition.fade>0)box(0,0,w,fullH,'rgba(0,0,0,'+transition.fade+')')
 }
 stamp=t;requestAnimationFrame(frame)
}
function update(t,dt){
 if(aurekDialogue?.phase==='return'&&t-aurekDialogue.started>=550){aurekDialogue=null;paused=false;$('#menu').disabled=locked;stop()}
 const {x,y}=s,backward=goal?.backward;
 if(transition)updateTransition(dt);else move(dt);
 updateHud(t);
 if(!transition&&!backward&&(x!==s.x||y!==s.y))heading=Math.round(Math.atan2(s.x-x,s.y-y)*4/Math.PI)*Math.PI/4
}
function restart(){
 s=fresh();zone='port';corridorX=100;corridorY=.80;visits.clear();heading=.45;
 if(FREE_EXPLORE)explore();else characterSetup()
}
function characterSetup(){
 init('setup');title('GEBOTH // HABITATIONS','Ton personnage');
 panel.innerHTML='<h2>Qui es-tu ?</h2><form id="create-character"><label for="player-name">Prénom</label><input id="player-name" name="name" maxlength="24" required autocomplete="off" style="display:block;width:100%;margin:8px 0;padding:10px;font-size:16px"><label for="player-gender">Personnage</label><select id="player-gender" style="display:block;width:100%;margin:8px 0;padding:10px;font-size:16px"><option value="garcon">Garçon</option><option value="fille">Fille</option></select><button class="gold" type="submit">Commencer</button></form>';
 $('#create-character').onsubmit=e=>{e.preventDefault();const name=$('#player-name').value.trim();if(!name)return;s.playerName=name;s.gender=$('#player-gender').value;s.morning=0;placeInHouse('home');save();explore()};
}
rechargerDonneesMonde();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)rechargerDonneesMonde()});
$('#menu').onclick=menu;
if(FREE_EXPLORE||restore())explore();else characterSetup();
requestAnimationFrame(frame)
