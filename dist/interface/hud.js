'use strict';
// Panneau de commandes, bandeaux et changements de scène.
let notice;
function flash(t){$('#flash').textContent=t;clearTimeout(notice);notice=setTimeout(()=>$('#flash').textContent='',1700)}
const playfield=canvas.parentElement,gameRoot=playfield.parentElement;
const HUD_IDLE_MS=15000;
let hudVisibleUntil=performance.now()+HUD_IDLE_MS;
function revealHud(){
 hudVisibleUntil=performance.now()+HUD_IDLE_MS;
 gameRoot.classList.remove('hud-idle')
}
function updateHud(t){
 if(scene!=='walk')return;
 if(walking||transition||paused||locked||padPointer!==null){
  hudVisibleUntil=Math.max(hudVisibleUntil,t+HUD_IDLE_MS);
  gameRoot.classList.remove('hud-idle')
 }else gameRoot.classList.toggle('hud-idle',t>=hudVisibleUntil)
}
gameRoot.addEventListener('pointerdown',event=>{
 if(scene==='walk'&&event.target.closest('header,#panel'))revealHud()
},{capture:true,passive:true});
function btn(label,fn,cls=''){let b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=fn;return b}
function title(tag,name){$('#tag').textContent=tag;$('h1').textContent=name}
// Switch scene: play the transition, clear the panel and release every control.
function init(type){
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  if(type==='fight'||scene==='fight')$('#stage').animate([{clipPath:'inset(48% 0)',filter:'brightness(3)'},{clipPath:'inset(0)',filter:'none'}],480);
  else if(type!==scene)$('#stage').animate([{opacity:.4},{opacity:1}],300);
  panel.animate([{opacity:.4,transform:'translateY(12px)'},{opacity:1,transform:'none'}],230)
 }
 stop();scene=type;paused=false;document.querySelector('main').className=type;
 if(type==='walk')revealHud();
 panel.innerHTML='';panel.scrollTop=0;$('#menu').disabled=locked;$('#flash').textContent=''
}
function explore(){
 init('walk');
 panel.innerHTML=`<small>GEBOTH</small><h2></h2><div class="row"><div id="pad"></div><div id="move">
 <button id="use"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 13V6a1.5 1.5 0 0 1 3 0v5-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-12 5l-5-6a1.6 1.6 0 0 1 2.4-2L7 15z"/></svg>Interagir <kbd>E</kbd></button>
 <button id="inv"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5V3h6v2M5 10a7 6 0 0 1 14 0v9q0 2-2 2H7q-2 0-2-2zM5 13h14M8 16h8M3 12v6m18-6v6"/></svg>Inventaire <kbd>I</kbd></button>
 <button id="group"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="7" r="4"/><circle cx="18" cy="9" r="3"/><path d="M2 21v-2a7 6 0 0 1 14 0v2zM17 14q6 0 5 7h-3"/></svg>Groupe</button>
 <button id="journal"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15M5 9h4m6 0h4M5 13h4m6 0h4"/></svg>Journal</button>
 </div></div>`;
 $('#use').onclick=use;$('#inv').onclick=inventory;$('#group').onclick=openTeamFromExploration;$('#group').disabled=!!introSession;
 $('#journal').onclick=openJournal;
 const pad=$('#pad');
 for(let [k,label] of Object.entries({u:'▲',l:'◀',r:'▶',d:'▼'})){
  let b=btn(label,null);b.dataset.direction=k;b.setAttribute('aria-label',({l:'Gauche',r:'Droite',u:'Haut',d:'Bas'})[k]);pad.append(b)
 }
 function updatePad(event){
  padKeys=PadDirection.direction(event.clientX,event.clientY,pad.getBoundingClientRect());
  for(const button of pad.querySelectorAll('button'))button.classList.toggle('pad-held',!!padKeys[button.dataset.direction]);
  const dx=+!!padKeys.r-+!!padKeys.l,dy=+!!padKeys.d-+!!padKeys.u;if(dx||dy)heading=movementHeading(dx,dy);
 }
 function releasePad(event){if(event.pointerId!==padPointer)return;padPointer=null;padKeys={};for(const button of pad.querySelectorAll('button'))button.classList.remove('pad-held')}
 pad.onpointerdown=event=>{if(padPointer!==null||paused||locked||transition||scene!=='walk')return;event.preventDefault();goal=null;padPointer=event.pointerId;pad.setPointerCapture(event.pointerId);updatePad(event);move(.05)};
 pad.onpointermove=event=>{if(event.pointerId===padPointer){event.preventDefault();updatePad(event)}};
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=releasePad;
 refreshZoneControls()
}
