'use strict';
// Bandeau, joystick, bouton d’action, étiquettes et changements de scène.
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
 syncStick();syncAction();syncNameTag();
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
const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
const ICONS={
 talk:icon('M3 4h18v13H10l-5 4v-4H3zM8 10.500h.01M12 10.500h.01M16 10.500h.01'),
 hand:icon('M7 13V6a1.5 1.5 0 0 1 3 0v5-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-12 5l-5-6a1.6 1.6 0 0 1 2.4-2L7 15z'),
 door:icon('M6 21V3h12v18M3 21h18M14 12h.01'),
 bag:icon('M9 5V3h6v2M5 10a7 6 0 0 1 14 0v9q0 2-2 2H7q-2 0-2-2zM5 13h14M8 16h8'),
 group:icon('M9 11a4 4 0 1 0-.01 0M18 12a3 3 0 1 0-.01 0M2 21v-2a7 6 0 0 1 14 0v2zM17 14q6 0 5 7h-3'),
 journal:icon('M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15M5 9h4m6 0h4M5 13h4m6 0h4')
};
// The knob follows the finger, or the keyboard when nobody touches the joystick.
function syncStick(){
 if(padPointer!==null)return;
 const x=+held('r')-held('l'),y=+held('d')-held('u'),reach=Math.hypot(x,y)||1;
 setKnob(x/reach*.6,y/reach*.6)
}
function setKnob(x,y){
 const pad=$('#pad');if(!pad)return;
 pad.style.setProperty('--x',x.toFixed(2));pad.style.setProperty('--y',y.toFixed(2))
}
// The action button only exists when something can be done here.
let shownAction='';
function syncAction(){
 const button=$('#use');if(!button||paused)return;
 const action=availableAction(),key=action?action.label:'';
 if(key===shownAction&&button.hidden===!action)return;
 shownAction=key;button.hidden=!action;
 if(action)button.innerHTML=ICONS[action.icon]+'<span>'+action.label+'</span>'
}
// Name above the person within talking distance, kept inside the screen.
const nameTag=node('div','name-tag');nameTag.hidden=true;nameTag.append(node('span'));playfield.append(nameTag);
function syncNameTag(){
 const person=availableAction()?.person;
 nameTag.hidden=!person;if(!person)return;
 const w=playfield.clientWidth,h=playfield.clientHeight,camera=portCamera(w,h);
 const x=w/2+(person.x*10-camera.x)*camera.scale;
 const y=h*.58+(person.y*10-camera.y-42*ZoneTransitions.actorScale('port',person.x,person.y))*camera.scale;
 nameTag.firstChild.textContent=person.name;
 const half=nameTag.offsetWidth/2+8,left=Math.max(half,Math.min(w-half,x));
 const header=$('header'),lowest=header.offsetTop+header.offsetHeight+nameTag.offsetHeight+4;
 nameTag.style.transform='translate('+left+'px,'+Math.max(lowest,y)+'px) translate(-50%,-100%)';
 nameTag.style.setProperty('--tip',(x-left)+'px')
}
function explore(){
 init('walk');shownAction='';
 panel.innerHTML='<h2 hidden></h2><div id="pad" role="group" aria-label="Joystick de déplacement"><i></i></div><button id="use" hidden></button>';
 $('#use').onclick=use;
 const pad=$('#pad');
 function updatePad(event){
  const stick=PadDirection.stick(event.clientX,event.clientY,pad.getBoundingClientRect());
  padKeys=stick.keys;setKnob(stick.x,stick.y);
  const dx=+!!padKeys.r-+!!padKeys.l,dy=+!!padKeys.d-+!!padKeys.u;if(dx||dy)heading=movementHeading(dx,dy)
 }
 function releasePad(event){if(event.pointerId!==padPointer)return;padPointer=null;padKeys={};setKnob(0,0)}
 pad.onpointerdown=event=>{if(padPointer!==null||paused||locked||transition||scene!=='walk')return;event.preventDefault();goal=null;padPointer=event.pointerId;pad.setPointerCapture(event.pointerId);updatePad(event);move(.05)};
 pad.onpointermove=event=>{if(event.pointerId===padPointer){event.preventDefault();updatePad(event)}};
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=releasePad;
 refreshZoneControls()
}
