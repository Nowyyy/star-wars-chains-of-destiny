'use strict';
// Clavier, souris et touche d’interaction.
function use(){if(transition||paused||scene!=='walk')return;if(zone==='home'&&s.morning===0){if(corridorX<=440&&corridorY<=817){s.morning=1;save();$('#panel h2').textContent=libelle('objectifs','tenue','Monte chercher ta tenue de mineur.');flash('Tu prends ton repas.')}else flash('Approche-toi de la cuisine à gauche.');return}if(zone==='upstairs'&&s.morning===1){if(corridorX>=475&&corridorX<=865&&corridorY<845){s.morning=2;save();$('#panel h2').textContent=libelle('objectifs','sortir','Ta tenue est prête. Tu peux sortir.');flash('Tenue de mineur enfilée.')}else flash('Approche-toi de ta tenue près du lit.');return}if(zone==='home'||zone==='upstairs'){flash('Rien à utiliser ici.');return}if(zone==='corridor'){flash('Avance jusqu’à l’arche.');return}if(zone==='residential'){if(ZoneTransitions.streetEntrance(corridorX,corridorY)==='home')changeZone('home');return}
 if(zone!=='port'){flash('Rien à utiliser ici.');return}
 const distance=n=>Math.hypot(n.x-s.x,n.y-s.y);
 const n=locals.filter(n=>distance(n)<7).sort((a,b)=>distance(a)-distance(b))[0];
 if(n)return talk(n);
 flash('Touche un personnage pour lui parler.')
}
const controls={arrowup:'u',arrowdown:'d',arrowleft:'l',arrowright:'r',z:'u',w:'u',q:'l',a:'l',s:'d',d:'r'};
window.onkeydown=e=>{if(e.target?.matches?.('input,textarea'))return;if(scene==='story'){if(e.key==='Enter'&&!e.repeat&&!e.target?.closest('button')){e.preventDefault();dialogueController?.advance()}else if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();return}if(scene==='walk'&&e.key.toLowerCase()==='i'&&!e.repeat&&!e.ctrlKey&&!e.metaKey){inventory();return}if(paused||transition||scene!=='walk'||e.metaKey||e.ctrlKey)return;let k=controls[e.key.toLowerCase()];if(k){e.preventDefault();goal=null;keys[k]=true;faceDirection(k);if(!e.repeat)move(.04)}else if(e.key.toLowerCase()==='e'&&!e.repeat)use()};
window.onkeyup=e=>delete keys[controls[e.key.toLowerCase()]];window.onblur=stop;
canvas.onclick=e=>{if(paused||transition||scene!=='walk'||zone==='corridor'||zone==='residential'||zone==='mine'||zone==='home'||zone==='upstairs')return;
 let r=playfield.getBoundingClientRect(),scale=10*Math.max(r.width/517,r.height/965,Math.min(r.width/650,r.height/615,1)),x=s.x+(e.clientX-r.left-r.width/2)/scale,y=s.y+(e.clientY-r.top-r.height*.58)/scale;
 const who=locals.filter(n=>Math.abs(x-n.x)<3.8&&y>n.y-8.5&&y<n.y+1.5).sort((a,b)=>b.y-a.y)[0];
 if(who)return talk(who);
 goal=[Math.max(15,Math.min(85,x)),Math.max(49,Math.min(91,y))]};
