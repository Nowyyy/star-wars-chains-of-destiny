'use strict';
// Clavier, souris et touche d’interaction.
function setTask(cle,repli){$('#panel h2').textContent=libelle('objectifs',cle,repli)}
// What the action button offers at the current position, or null.
function availableAction(){
 if(transition||scene!=='walk')return null;
 if(zone==='port'){
  const distance=n=>Math.hypot(n.x-s.x,n.y-s.y);
  const person=locals.filter(n=>distance(n)<7).sort((a,b)=>distance(a)-distance(b))[0];
  return person?{label:'Parler',icon:'talk',person,run:()=>talk(person)}:null
 }
 if(zone==='residential'&&ZoneTransitions.streetEntrance(corridorX,corridorY)==='home')return {label:'Entrer',icon:'door',run:()=>changeZone('home')};
 if(zone==='home'&&s.morning===0&&corridorX<=440&&corridorY<=817)return {label:'Manger',icon:'hand',run(){
  s.morning=1;save();setTask('billet','Remonte chercher le billet de ton père.');flash('Tu prends ton repas.')
 }};
 if(zone==='upstairs'&&s.morning===1&&corridorX>=475&&corridorX<=865&&corridorY<845)return {label:'Prendre le billet',icon:'hand',run(){
  s.morning=2;save();setTask('sortir','Tu as le billet. Tu peux sortir.');flash('Billet périmé ajouté à l’inventaire.')
 }};
 return null
}
function use(){
 if(transition||paused||scene!=='walk')return;
 const action=availableAction();
 if(action){action.run();return}
 flash(zone==='port'?'Approche-toi d’un personnage pour lui parler.':
  zone==='corridor'?'Avance jusqu’à l’arche.':
  zone==='home'&&s.morning===0?'Approche-toi de la cuisine à gauche.':
  zone==='upstairs'&&s.morning===1?'Approche-toi du billet, près du lit.':'Rien à utiliser ici.')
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
 // Fin d'un glissement du joystick : ce n'est pas un toucher.
 if(stickDragged){stickDragged=false;return}
 if(paused||transition||scene!=='walk'||zone!=='port')return;
 const r=playfield.getBoundingClientRect(),camera=portCamera(r.width,r.height),scale=10*camera.scale;
 const x=camera.x/10+(e.clientX-r.left-r.width/2)/scale,y=camera.y/10+(e.clientY-r.top-r.height*.58)/scale;
 const who=locals.filter(n=>Math.abs(x-n.x)<3.8&&y>n.y-8.5&&y<n.y+1.5).sort((a,b)=>b.y-a.y)[0];
 if(who){talk(who);return}
 const target=ZoneTransitions.portClamp(x,y);goal=[target.x,target.y]
};
