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
// The knob follows the finger, or the keyboard when nobody touches the joystick.
function syncStick(){
 if(padPointer!==null)return;
 // The scene can stop every control while the finger is still down.
 if(stickOrigin)resetStick();
 const x=+held('r')-held('l'),y=+held('d')-held('u'),reach=Math.hypot(x,y)||1;
 setKnob(x/reach*.6,y/reach*.6)
}
function setKnob(x,y){
 const pad=$('#pad');if(!pad)return;
 pad.style.setProperty('--x',x.toFixed(2));pad.style.setProperty('--y',y.toFixed(2))
}
// Floating joystick: it comes under the finger, wherever the scene is touched.
// A press without sliding stays a plain tap (talk, or walk to a spot on the port).
let stickOrigin=null,stickDragged=false;
function placeStick(x,y,floating=false){
 const pad=$('#pad');if(!pad)return;
 pad.style.translate=x+'px '+y+'px';pad.classList.toggle('floating',floating)
}
function resetStick(){padPointer=null;padKeys={};stickOrigin=null;placeStick(0,0);setKnob(0,0)}
function steerStick(event){
 const stick=PadDirection.stick(event.clientX,event.clientY,stickOrigin);
 padKeys=stick.keys;setKnob(stick.x,stick.y);
 const dx=+!!padKeys.r-+!!padKeys.l,dy=+!!padKeys.d-+!!padKeys.u;
 if(dx||dy){goal=null;stickDragged=true;heading=movementHeading(dx,dy)}
}
gameRoot.addEventListener('pointerdown',event=>{
 const pad=$('#pad'),onPad=!!event.target.closest('#pad');
 if(padPointer!==null||event.button||!pad||!(onPad||event.target===canvas)||paused||locked||transition||scene!=='walk')return;
 placeStick(0,0);
 const rest=pad.getBoundingClientRect(),{width,height}=rest;
 padPointer=event.pointerId;stickDragged=false;stickOrigin=rest;
 if(onPad){event.preventDefault();steerStick(event);move(.05);return}
 const x=event.clientX-width/2,y=event.clientY-height/2;
 stickOrigin={left:x,top:y,width,height};placeStick(x-rest.left,y-rest.top,true)
});
addEventListener('pointermove',event=>{if(event.pointerId===padPointer)steerStick(event)});
for(const type of ['pointerup','pointercancel'])addEventListener(type,event=>{if(event.pointerId===padPointer)resetStick()});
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
 ensureGameAssets();
 init('walk');shownAction='';
 panel.innerHTML='<h2 hidden></h2><div id="pad" role="group" aria-label="Joystick de déplacement"><i></i></div><button id="use" hidden></button>';
 $('#use').onclick=use;
 refreshZoneControls()
}
