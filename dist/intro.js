'use strict';
// Isolated preview: no game state is changed until the wake-up callback.
function showStoryIntro(onWake,onCancel,onReady,cancelLabel='Retour à la partie'){
 const root=document.createElement('div');root.className='intro-preview';root.setAttribute('role','dialog');root.setAttribute('aria-label','Introduction');
 root.innerHTML='<div class="intro-scene"><div class="intro-opening"><p>Il y a longtemps, dans une<br>galaxie lointaine, très lointaine…</p></div><div class="intro-stars"></div><div class="intro-title"><img src="star-wars-logo.webp" alt="Star Wars"></div><div class="intro-crawl"><div><h2>CHAINS OF DESTINY</h2><p>La galaxie est en guerre. Depuis la bataille de Géonosis, les armées de la République affrontent les forces séparatistes dans un conflit qui s’étend à travers les systèmes stellaires.</p><p>Sur la planète minière de GEBOTH, la République protège d’importants gisements de gaz indispensables à son effort de guerre. Malgré la valeur de ces ressources, la population locale vit dans la pauvreté et l’épuisement.</p><p>Loin des grandes batailles qui agitent la galaxie, deux jeunes mineurs rêvent d’une existence meilleure. Prisonniers d’une vie sans avenir, ils s’apprêtent à entamer une nouvelle journée de travail, ignorant que leur destin est sur le point de changer...</p></div></div><div class="intro-planet"><div class="intro-world"></div><p>GEBOTH</p></div><div class="intro-approach" aria-hidden="true"><canvas width="320" height="224"></canvas></div></div><div class="intro-actions"><button type="button" class="intro-skip">Passer au réveil</button><button type="button" class="intro-cancel">'+cancelLabel+'</button></div><div class="intro-iris" aria-hidden="true"></div>';
 document.querySelector('main').append(root);
 let hold=null,shipFrame=0;
 function setSpeed(rate){
  for(const anim of root.getAnimations({subtree:true})){
   if(anim.animationName?.startsWith('intro-')&&anim.playState!=='finished')anim.playbackRate=rate
  }
 }
 function releaseHold(event){
  if(!hold||(event?.pointerId!=null&&event.pointerId!==hold.id))return;
  setSpeed(1);
  hold=null;
  window.removeEventListener("blur",releaseHold);
 }
 let controlsTimer=0,ended=false,woken=false,phase='logo';
 function finish(fn){if(ended)return;ended=true;if(shipFrame)cancelAnimationFrame(shipFrame);releaseHold();clearTimeout(controlsTimer);root.remove();if(fn)fn()}
 root.querySelector('.intro-skip').onclick=()=>finish(()=>{onWake();onReady?.()});root.querySelector('.intro-cancel').onclick=()=>finish(onCancel);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(reduced){root.classList.add('reduced')}else{
  function revealControls(){
   if(phase!=='crawl'&&phase!=='planet')return;
   root.classList.add('controls-visible');
   clearTimeout(controlsTimer);
   controlsTimer=setTimeout(()=>root.classList.remove('controls-visible'),2500);
  }
  const logo=root.querySelector('.intro-title img');
  const ship=root.querySelector('.intro-approach canvas');
  const model=ship?fetch('venator.json?v=130').then(r=>r.json()).then(data=>{
   const ratio=root.clientWidth/Math.max(1,root.clientHeight);
   // Deux fois plus précis quand la carte graphique trace le vaisseau.
   const fine=globalThis.Mesh?.begin()?2:1;
   ship.width=fine*Math.min(360,Math.round(560*ratio));
   ship.height=fine*Math.min(560,Math.round(360/ratio));
   return shipRenderer(ship,data)
  }).catch(()=>{
   ship.parentElement.classList.add('fallback');
   ship.replaceWith(Object.assign(new Image(),{src:'venator.webp?v=2',alt:''}))
  }):null;
  async function approach(){
   const draw=await model;
   if(!draw||ended||phase!=='planet')return;
   const flight=planet.getAnimations().find(a=>a.animationName==='intro-world');
   if(!flight)return;
   let previous=-1;
   function render(){
    if(ended||phase!=='planet')return;
    const time=flight.currentTime||0;
    if(previous<0||time-previous>=32){
     draw(Math.min(1,time/14000));previous=time
    }
    shipFrame=requestAnimationFrame(render)
   }
   render()
  }
  root.addEventListener('pointerdown',event=>{
   revealControls();
   if(phase==='room'||hold||event.button!==0||event.target.closest('button'))return;
   root.setPointerCapture(event.pointerId);
   hold={id:event.pointerId};
   setSpeed(8);
   window.addEventListener('blur',releaseHold);
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(name,releaseHold);
  root.addEventListener('pointermove',revealControls);
  const crawl=root.querySelector('.intro-crawl > div'),planet=root.querySelector('.intro-world'),iris=root.querySelector('.intro-iris');
  crawl.addEventListener('animationend',event=>{if(!ended&&phase==='crawl'&&event.animationName==='intro-crawl'){phase='planet';root.classList.add('planet');if(hold)setSpeed(8);approach()}});
  planet.addEventListener('animationend',event=>{if(!ended&&phase==='planet'&&event.animationName==='intro-world'){phase='closing';root.classList.add('closing');if(hold)setSpeed(8)}});
  iris.addEventListener('animationend',event=>{
   if(ended)return;
   if(phase==='closing'&&event.animationName==='intro-iris-close'&&!woken){woken=true;phase='opening';root.classList.add('waking');onWake();root.classList.add('opening');if(hold)setSpeed(8)}
   else if(phase==='opening'&&event.animationName==='intro-iris-open'&&woken){
    phase='room';
    releaseHold();
    setTimeout(()=>finish(()=>onReady?.(true)),2000);
   }
  });
  logo.addEventListener('animationend',event=>{
   if(ended||phase!=='logo'||event.animationName!=='intro-title')return;
   phase='crawl';
   root.classList.add('crawl');
   if(hold)setSpeed(8);
  });
 }
 root.querySelector('.intro-skip').focus();
}
