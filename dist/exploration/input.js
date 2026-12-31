'use strict';
// Clavier, souris et touche d’interaction.
function setTask(cle,repli){$('#panel h2').textContent=libelle('objectifs',cle,repli)}
function useInHouse(){
 if(zone==='home'&&s.morning===0){
  if(corridorX>440||corridorY>817){flash('Approche-toi de la cuisine à gauche.');return}
  s.morning=1;save();setTask('tenue','Monte chercher ta tenue de mineur.');flash('Tu prends ton repas.')
 }else if(zone==='upstairs'&&s.morning===1){
  if(corridorX<475||corridorX>865||corridorY>=845){flash('Approche-toi de ta tenue près du lit.');return}
  s.morning=2;save();setTask('sortir','Ta tenue est prête. Tu peux sortir.');flash('Tenue de mineur enfilée.')
 }else flash('Rien à utiliser ici.')
}
function use(){
 if(transition||paused||scene!=='walk')return;
 if(inHouse())useInHouse();
 else if(zone==='corridor')flash('Avance jusqu’à l’arche.');
 else if(zone==='residential'){if(ZoneTransitions.streetEntrance(corridorX,corridorY)==='home')changeZone('home')}
 else if(zone!=='port')flash('Rien à utiliser ici.');
 else{
  const distance=n=>Math.hypot(n.x-s.x,n.y-s.y);
  const near=locals.filter(n=>distance(n)<7).sort((a,b)=>distance(a)-distance(b))[0];
  if(near)talk(near);else flash('Touche un personnage pour lui parler.')
 }
}
const controls={arrowup:'u',arrowdown:'d',arrowleft:'l',arrowright:'r',z:'u',w:'u',q:'l',a:'l',s:'d',d:'r'};
function dialogueKey(e){
 if(e.key==='Enter'&&!e.repeat&&!e.target?.closest('button')){e.preventDefault();dialogueController?.advance()}
 else if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault()
}
window.onkeydown=e=>{
 if(e.target?.matches?.('input,textarea'))return;
 if(scene==='story'){dialogueKey(e);return}
 const key=e.key.toLowerCase();
 if(scene!=='walk'||e.metaKey||e.ctrlKey)return;
 if(key==='i'&&!e.repeat){inventory();return}
 if(paused||transition)return;
 const direction=controls[key];
 if(direction){
  e.preventDefault();goal=null;keys[direction]=true;faceDirection(direction);
  if(!e.repeat)move(.04)
 }else if(key==='e'&&!e.repeat)use()
};
window.onkeyup=e=>delete keys[controls[e.key.toLowerCase()]];
window.onblur=stop;
canvas.onclick=e=>{
 if(paused||transition||scene!=='walk'||zone!=='port')return;
 const r=playfield.getBoundingClientRect(),camera=portCamera(r.width,r.height),scale=10*camera.scale;
 const x=camera.x/10+(e.clientX-r.left-r.width/2)/scale,y=camera.y/10+(e.clientY-r.top-r.height*.58)/scale;
 const who=locals.filter(n=>Math.abs(x-n.x)<3.8&&y>n.y-8.5&&y<n.y+1.5).sort((a,b)=>b.y-a.y)[0];
 if(who){talk(who);return}
 const target=ZoneTransitions.portClamp(x,y);goal=[target.x,target.y]
};
