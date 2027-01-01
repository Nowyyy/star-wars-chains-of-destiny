'use strict';
// Écran titre : logo du studio au lancement, puis menu principal animé.
// Logo du studio : déposer l'image dans accueil/ et l'indiquer ici ; sans image, le nom s'affiche.
const STUDIO={logo:null,name:'Nom du studio',note:'présente'};
const TITLE_ART={width:852,height:1846,wall:972,lantern:[776,1066]};
let titleScreen=null,titleAssets=null;
function loadTitleAssets(){
 if(titleAssets)return titleAssets;
 const decor=new Image();decor.src='accueil/decor.webp?v=1';
 titleAssets={decor,ship:null};
 fetch('venator.json?v=130').then(r=>r.json()).then(data=>{titleAssets.ship=renderTitleShip(data)}).catch(()=>{});
 return titleAssets
}
// Le Venator de la cinématique, vu de trois quarts, proue vers la droite.
function renderTitleShip(data){
 const sprite=node('canvas'),turn=.5,rise=.42;sprite.width=300;sprite.height=130;
 const points=data[0].concat(data[2]),flat=([x,y,z])=>[y*Math.cos(turn)+x*Math.sin(turn),z*Math.cos(rise)+(x*Math.cos(turn)-y*Math.sin(turn))*Math.sin(rise)*-1],seen=points.map(flat);
 const box=[0,1].map(i=>[Math.min(...seen.map(p=>p[i])),Math.max(...seen.map(p=>p[i]))]),k=Math.min(236/(box[0][1]-box[0][0]),100/(box[1][1]-box[1][0]));
 const middle=box.map(([a,b])=>(a+b)/2);
 shipRenderer(sprite,data,point=>{const [X,Y]=flat(point),near=-(point[0]*Math.cos(turn)-point[1]*Math.sin(turn))*Math.cos(rise)+point[2]*Math.sin(rise);return [158+(X-middle[0])*k,65-(Y-middle[1])*k,k*4+near*.4]})(0);
 return sprite
}
function showTitle({studio=false}={}){
 titleScreen?.close();
 init('title');$('#menu').disabled=true;heroTestStats={};
 const assets=loadTitleAssets(),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const root=node('section','title-screen surface'),view=node('div','title-view'),stage=node('canvas'),brand=node('h1','title-logo'),image=node('img'),actions=node('nav','title-actions');
 root.setAttribute('aria-label','Menu principal');actions.setAttribute('aria-label','Menu principal');
 image.src='accueil/logo.webp?v=1';image.alt='Star Wars : Chains of Destiny';brand.append(image);view.append(stage,brand);root.append(view,actions);
 document.querySelector('main').append(root);
 const pen=stage.getContext('2d'),director=TitleScene.createDirector();
 let running=true,before=0,drawn=-1,turn=0,mood=null;
 const button=(label,run,cls='',note='')=>{
  const b=btn('',run,'oct '+cls);b.append(node('strong','',label));if(note)b.append(node('small','',note));return b
 };
 const canContinue=FREE_EXPLORE||hasSave();
 function home(){
  const go=button('Continuer',()=>leave(()=>{if(FREE_EXPLORE||!restore())restart();else explore()}),'gold-button'),load=button('Charger une partie',null,'title-button','À venir');
  go.disabled=!canContinue;load.disabled=true;
  actions.replaceChildren(go,button('Nouvelle partie',()=>leave(startNewGame,true),'title-button'),load,button('Options',()=>openMenu('systeme'),'title-button'),button('Quitter',quit,'title-button'))
 }
 // Une page web ne peut se fermer que si elle a été ouverte par un script : sinon, on le dit.
 function quit(){
  window.close();
  const text=node('p','title-goodbye','À bientôt sur Geboth. Tu peux fermer cet onglet.');text.setAttribute('role','status');
  const back=button('Revenir au menu',()=>{home();actions.lastChild.focus({preventScroll:true})},'title-button');
  actions.replaceChildren(text,back);back.focus({preventScroll:true})
 }
 // Quitte l'écran titre : fondu vers le jeu, ou passage au noir avant la cinématique.
 function leave(next,black=false){
  if(!running)return;running=false;root.inert=true;
  if(!black)next();
  const fade=root.animate(black?[{filter:'brightness(1)'},{filter:'brightness(0)'}]:[{opacity:1},{opacity:0}],{duration:still?1:black?700:450,easing:'ease-in-out',fill:'forwards'});
  fade.onfinish=()=>{root.remove();if(titleScreen===screen)titleScreen=null;if(black)next()}
 }
 function close(){running=false;root.remove();if(titleScreen===screen)titleScreen=null}
 function paint(now){
  if(!running)return;
  requestAnimationFrame(paint);
  const w=view.clientWidth,h=view.clientHeight,dt=Math.min(.1,Math.max(0,(now-before)/1000));before=now;
  if(!w||!h||!assets.decor.naturalWidth)return;
  const density=Math.min(2,devicePixelRatio||1),W=Math.round(w*density),H=Math.round(h*density),resized=stage.width!==W||stage.height!==H;
  if(still&&mood&&!resized)return;
  if(resized){stage.width=W;stage.height=H}
  // Les amis bougent lentement : chacun est redessiné une fois sur deux, à tour de rôle.
  mood=director.update(still?0:dt);let fresh=-1;
  if(resized)fresh=2;else if(now-drawn>=30){drawn=now;fresh=turn^=1}
  drawTitleScene(pen,W,H,mood,assets,now,fresh,still,(brand.offsetTop+brand.offsetHeight)*density)
 }
 const screen=titleScreen={root,director,close,leave,home};
 home();actions.addEventListener('keydown',event=>{
  const step={ArrowDown:1,ArrowUp:-1}[event.key];if(!step)return;event.preventDefault();
  const list=[...actions.querySelectorAll('button:enabled')],i=list.indexOf(document.activeElement);list[(i+step+list.length)%list.length]?.focus()
 });
 requestAnimationFrame(now=>{before=now;paint(now)});
 if(studio)showStudio(root,still);
 return screen
}
// Logo du studio : apparition, pause, fondu. Un toucher ou une touche le passe.
function showStudio(root,still){
 const splash=node('div','studio');root.classList.add('opening');
 if(STUDIO.logo){const logo=node('img');logo.src=STUDIO.logo;logo.alt=STUDIO.name;splash.append(logo)}else splash.append(node('strong','',STUDIO.name));
 if(STUDIO.note)splash.append(node('small','',STUDIO.note));
 root.append(splash);
 let over=false;
 const end=()=>{
  if(over)return;over=true;clearTimeout(timer);removeEventListener('keydown',end,true);root.classList.remove('opening');
  const fade=splash.animate([{opacity:getComputedStyle(splash).opacity},{opacity:0}],{duration:still?1:900,easing:'ease-in-out',fill:'forwards'});fade.onfinish=()=>splash.remove()
 };
 const timer=setTimeout(end,still?2200:2900);
 splash.addEventListener('pointerdown',end);addEventListener('keydown',end,true)
}
function drawTitleScene(g,w,h,mood,{decor,ship},now,fresh,still,logoEnd){
 const {width,height,wall,lantern}=TITLE_ART,k=Math.max(w/width,h/height),ox=(w-width*k)/2,oy=Math.min(0,Math.max(h-height*k,h*(h/w>1.3?.475:.8)-wall*k));
 const at=(x,y)=>[ox+x*k,oy+y*k];
 g.globalAlpha=1;g.imageSmoothingEnabled=true;g.drawImage(decor,ox,oy,width*k,height*k);
 // Ciel assombri derrière le logo quand le cadrage y montre déjà la ville.
 if(oy<-12*k){const night=g.createLinearGradient(0,0,0,logoEnd*1.25);night.addColorStop(0,'rgba(20,16,62,.94)');night.addColorStop(.62,'rgba(38,22,84,.72)');night.addColorStop(1,'rgba(60,28,100,0)');g.fillStyle=night;g.fillRect(0,0,w,logoEnd*1.25)}
 if(!still){
  // Quelques étoiles scintillent, la lanterne vacille.
  for(let n=0;n<22;n++){const [x,y]=at((n*193.7+41)%width,(n*67.3+18)%300),r=(1+n%3*.5)*k;g.globalAlpha=.55*Math.max(0,Math.sin(now/900+n*2.3));g.fillStyle='#fff';g.fillRect(x-r/2,y-r/2,r,r)}
  const [x,y]=at(...lantern),r=170*k,glow=g.createRadialGradient(x,y,0,x,y,r),power=.13+.035*Math.sin(now/210)+.03*Math.sin(now/87+1);
  glow.addColorStop(0,'rgba(255,190,80,'+power+')');glow.addColorStop(1,'rgba(255,150,50,0)');
  g.globalAlpha=1;g.globalCompositeOperation='lighter';g.fillStyle=glow;g.fillRect(x-r,y-r,2*r,2*r);g.globalCompositeOperation='source-over'
 }
 if(mood.ship&&ship)drawTitleShip(g,w,[logoEnd,at(0,wall-250)[1]],k,mood.ship,ship,now);
 for(const [id,who,center,order] of [[0,'hero',TitleScene.SEATS.hero,0],[8,'aurek',TitleScene.SEATS.aurek,1]]){
  const canvas=SeatedFriends[fresh===2||fresh===order?'draw':'last'](id,mood[who]),size=k*.97,[x,y]=at(center*width,wall+27);
  const shade=g.createRadialGradient(x,y-14*k,0,x,y-14*k,128*k);shade.addColorStop(0,'rgba(24,10,34,.55)');shade.addColorStop(1,'rgba(24,10,34,0)');
  g.save();g.translate(x,y-14*k);g.scale(1,.16);g.translate(-x,-(y-14*k));g.globalAlpha=1;g.fillStyle=shade;g.beginPath();g.arc(x,y-14*k,128*k,0,7);g.fill();g.restore();
  g.drawImage(canvas,x-SeatedFriends.WIDTH/2*size,y-SeatedFriends.GROUND*size,SeatedFriends.WIDTH*size,SeatedFriends.HEIGHT*size)
 }
}
// Le vaisseau traverse le ciel en montant, entre le logo et les têtes.
function drawTitleShip(g,w,[above,below],k,{x,right,height,climb},sprite,now){
 if(x<-.3||x>1.3)return;
 const travel=right?x:1-x,X=x*w,room=Math.max(0,below-above),Y=above+room*(.66-.18*height-.2*climb*travel),size=(.72+.1*height)*Math.min(k,room/120)*(1-.12*travel),dir=right?1:-1;
 if(size<=0)return;
 g.save();g.translate(X,Y);g.scale(dir,1);g.rotate(-.1-.05*climb);
 const length=(170+10*Math.sin(now/70))*size,trail=g.createLinearGradient(-118*size-length,0,-96*size,0);
 trail.addColorStop(0,'rgba(50,110,255,0)');trail.addColorStop(1,'rgba(80,170,255,.8)');
 g.globalCompositeOperation='lighter';g.fillStyle=trail;
 for(const [dy,t] of [[-9,5],[3,7],[14,5]]){g.beginPath();g.moveTo(-96*size,(dy-t)*size);g.lineTo(-118*size-length*(t===7?1:.75),dy*size);g.lineTo(-96*size,(dy+t)*size);g.fill()}
 g.globalCompositeOperation='source-over';g.drawImage(sprite,-158*size,-65*size,300*size,130*size);g.restore()
}
// Nouvelle partie : la cinématique, puis le réveil dans la chambre.
function startNewGame(){
 if(!FREE_EXPLORE){restart();return}
 showStoryIntro(()=>{s=fresh();visits.clear();heroTestStats={};paused=false;placeInHouse('upstairs');heading=0;explore();paused=true},()=>showTitle(),fadeIn=>{
  paused=false;revealHud();if(fadeIn)fadeInHud()
 },'Retour au menu')
}
