'use strict';
// Écran titre : logo du studio au lancement, puis menu principal animé.
// Logo du studio, animé : « lasts » est la durée de son animation, « hold » le temps où il reste ensuite, en millisecondes.
const STUDIO={logo:'accueil/studio.svg?v=2',name:'No Way Studio',lasts:5120,hold:3000};
const TITLE_ART={width:852,height:1846,wall:972,horizon:520,lantern:[776,1066]};
let titleScreen=null,titleAssets=null;
function loadTitleAssets(){
 if(titleAssets)return titleAssets;
 const decor=new Image();decor.src='accueil/decor.webp?v=1';
 titleAssets={decor,ship:null};
 fetch('venator.json?v=130').then(r=>r.json()).then(data=>{titleAssets.ship=renderTitleShip(data)}).catch(()=>{});
 return titleAssets
}
// Le Venator de la cinématique, au loin : vu de côté et légèrement par-dessous, proue vers la droite.
function renderTitleShip(data){
 const sprite=node('canvas'),turn=.34,below=.2;sprite.width=300;sprite.height=110;
 const flat=([x,y,z])=>{const side=x*Math.cos(turn)-y*Math.sin(turn);return [y*Math.cos(turn)+x*Math.sin(turn),z*Math.cos(below)+side*Math.sin(below),side*Math.cos(below)-z*Math.sin(below)]};
 const seen=data[0].concat(data[2]).map(flat),box=[0,1].map(i=>[Math.min(...seen.map(p=>p[i])),Math.max(...seen.map(p=>p[i]))]),middle=box.map(([a,b])=>(a+b)/2),k=Math.min(280/(box[0][1]-box[0][0]),96/(box[1][1]-box[1][0]));
 const place=point=>{const [X,Y,near]=flat(point);return [150+(X-middle[0])*k,55-(Y-middle[1])*k,k*3+near*.4]};
 shipRenderer(sprite,data,place)(0);
 const engines=data[2].map(place);sprite.stern=[0,1].map(i=>engines.reduce((sum,p)=>sum+p[i],0)/engines.length);
 // Voile du soir : la distance adoucit les couleurs.
 const pen=sprite.getContext('2d');pen.globalCompositeOperation='source-atop';pen.fillStyle='rgba(112,74,138,.4)';pen.fillRect(0,0,300,110);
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
 const pen=stage.getContext('2d'),director=TitleScene.createDirector(),retro=Retro.screen(stage);
 let running=true,seen=-1,before=0,drawn=-1,turn=0,mood=null;
 const button=(label,run,cls='',note='')=>{
  const b=btn('',run,'oct '+cls);b.append(node('strong','',label));if(note)b.append(node('small','',note));return b
 };
 const canContinue=FREE_EXPLORE||hasSave();
 function home(){
  const go=button('Continuer',()=>leave(()=>{if(FREE_EXPLORE||!restore())restart();else explore()}),'gold-button'),load=button('Charger une partie',()=>leave(()=>{if(restore())explore();else showTitle()}),'title-button','À venir');
  go.disabled=!canContinue;load.disabled=true;
  actions.replaceChildren(go,button('Nouvelle partie',()=>leave(startNewGame,{intro:true}),'title-button'),load,button('Options',()=>openMenu('systeme'),'title-button'),button('Quitter',quit,'title-button'))
 }
 // Une page web ne peut se fermer que si elle a été ouverte par un script : sinon, on le dit.
 function quit(){
  window.close();
  const text=node('p','title-goodbye','À bientôt sur Geboth. Tu peux fermer cet onglet.');text.setAttribute('role','status');
  const back=button('Revenir au menu',()=>{home();actions.lastChild.focus({preventScroll:true})},'title-button');
  actions.replaceChildren(text,back);back.focus({preventScroll:true})
 }
 // Toute entrée dans le jeu passe par l'écran de chargement, qui ferme celui-ci une fois couvert.
 function leave(next,options){if(running&&!root.inert){root.inert=true;showLoading(next,options)}}
 function close(){running=false;root.remove();if(titleScreen===screen)titleScreen=null}
 function paint(now){
  if(!running)return;
  requestAnimationFrame(paint);
  const w=view.clientWidth,h=view.clientHeight,dt=Math.min(.1,Math.max(0,(now-before)/1000));before=now;
  if(!w||!h||!assets.decor.naturalWidth)return;
  // Nouveau réglage rétro : à redessiner, même si l'écran est immobile.
  const resized=retro.fit(w,h)||seen!==retro.version;seen=retro.version;
  if(still&&mood&&!resized)return;
  // Les amis bougent lentement : chacun est redessiné une fois sur deux, à tour de rôle.
  mood=director.update(still?0:dt);let fresh=-1;
  if(resized)fresh=2;else if(now-drawn>=30){drawn=now;fresh=turn^=1}
  drawTitleScene(pen,stage.width,stage.height,mood,assets,now,fresh,still,(brand.offsetTop+brand.offsetHeight)*retro.density);retro.present(now)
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
// Logo du studio : son animation démarre une fois l'image reçue. Un toucher ou une touche le passe.
function showStudio(root,still){
 const splash=node('div','studio'),logo=node('img');root.classList.add('opening');
 logo.alt=STUDIO.name;splash.append(logo);root.append(splash);
 let over=false,timer=0;
 const end=()=>{
  if(over)return;over=true;clearTimeout(timer);removeEventListener('keydown',end,true);root.classList.remove('opening');
  const fade=splash.animate([{opacity:1},{opacity:0}],{duration:still?1:900,easing:'ease-in-out',fill:'forwards'});fade.onfinish=()=>splash.remove()
 };
 logo.onload=()=>{clearTimeout(timer);splash.classList.add('ready');if(!over)timer=setTimeout(end,still?STUDIO.hold:STUDIO.lasts+STUDIO.hold)};
 logo.onerror=end;
 // Connexion trop lente : le menu n'attend pas le logo indéfiniment.
 timer=setTimeout(end,9000);
 // Animations réduites : l'image finale prévue par le fichier, que les navigateurs n'appliquent pas à une image.
 if(still)fetch(STUDIO.logo).then(r=>r.text()).then(svg=>{logo.src=URL.createObjectURL(new Blob([svg.replace('@media (prefers-reduced-motion:reduce)','@media all')],{type:'image/svg+xml'}))}).catch(end);
 else logo.src=STUDIO.logo;
 splash.addEventListener('pointerdown',end);addEventListener('keydown',end,true)
}
function drawTitleScene(g,w,h,mood,{decor,ship},now,fresh,still,logoEnd){
 const {width,height,wall,lantern}=TITLE_ART,k=Math.max(w/width,h/height),ox=Math.round((w-width*k)/4)*2,oy=Math.min(0,Math.max(h-height*k,h*(h/w>1.3?.475:.8)-wall*k));
 const at=(x,y)=>[ox+x*k,oy+y*k];
 g.globalAlpha=1;g.imageSmoothingEnabled=true;Mips.draw(g,decor,ox,oy,width*k,height*k);
 // Ciel assombri derrière le logo quand le cadrage y montre déjà la ville.
 if(oy<-12*k){const night=g.createLinearGradient(0,0,0,logoEnd*1.25);night.addColorStop(0,'rgba(20,16,62,.94)');night.addColorStop(.62,'rgba(38,22,84,.72)');night.addColorStop(1,'rgba(60,28,100,0)');g.fillStyle=night;g.fillRect(0,0,w,logoEnd*1.25)}
 if(!still){
  // Quelques étoiles scintillent, la lanterne vacille.
  for(let n=0;n<22;n++){const [x,y]=at((n*193.7+41)%width,(n*67.3+18)%300),r=(1+n%3*.5)*k;g.globalAlpha=.55*Math.max(0,Math.sin(now/900+n*2.3));g.fillStyle='#fff';g.fillRect(x-r/2,y-r/2,r,r)}
  const [x,y]=at(...lantern),r=170*k,glow=g.createRadialGradient(x,y,0,x,y,r),power=.13+.035*Math.sin(now/210)+.03*Math.sin(now/87+1);
  glow.addColorStop(0,'rgba(255,190,80,'+power+')');glow.addColorStop(1,'rgba(255,150,50,0)');
  g.globalAlpha=1;g.globalCompositeOperation='lighter';g.fillStyle=glow;g.fillRect(x-r,y-r,2*r,2*r);g.globalCompositeOperation='source-over'
 }
 if(mood.ship&&ship)drawTitleShip(g,w,[logoEnd,Math.max(logoEnd+40*k,at(0,TITLE_ART.horizon)[1])],k,mood.ship,ship,now);
 for(const [id,who,center,order] of [[0,'hero',TitleScene.SEATS.hero,0],[8,'aurek',TitleScene.SEATS.aurek,1]]){
  const canvas=SeatedFriends[fresh===2||fresh===order?'draw':'last'](id,mood[who],k*.97),size=k*.97,[x,seat]=at(center*width,wall+26),y=seat+(SeatedFriends.GROUND-SeatedFriends.SEAT)*size;
  const contact=(cx,cy,rx,ry,power)=>{
   const shade=g.createRadialGradient(0,0,0,0,0,1);shade.addColorStop(0,'rgba(20,7,26,'+power+')');shade.addColorStop(.55,'rgba(20,7,26,'+power*.72+')');shade.addColorStop(1,'rgba(20,7,26,0)');
   g.save();g.translate(x+cx*k,seat+cy*k);g.scale(rx*k,ry*k);g.fillStyle=shade;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore()
  };
  // Ombre étalée vers nous, puis ombres de contact sous le corps et sous la main d'appui.
  contact(0,12,122,24,.5);contact(id?6:-6,2,74,11,.85);contact(id?106:-106,1,34,7,.7);
  const [bx,by,bw,bh]=canvas.crop;g.drawImage(canvas,x+(bx-SeatedFriends.WIDTH/2)*size,y+(by-SeatedFriends.GROUND)*size,bw*size,bh*size)
 }
}
// Le vaisseau traverse le ciel au loin, au-dessus de l'horizon, incliné comme sa trajectoire.
function drawTitleShip(g,w,[above,horizon],k,{x,right,height,climb},sprite,now){
 if(x<-.2||x>1.2)return;
 const room=Math.max(24*k,horizon-above),size=Math.min(.34*k,room/150)*(.9+.2*height),travel=right?x:1-x,rise=room*(.16+.16*climb),X=x*w,Y=above+room*(.66-.2*height)-rise*(travel-.5),dir=right?1:-1;
 g.save();g.translate(X,Y);g.scale(dir,1);g.rotate(-Math.atan2(rise,w));
 const [sx,sy]=sprite.stern,ex=(sx-150)*size,ey=(sy-55)*size,length=(150+8*Math.sin(now/80))*size,trail=g.createLinearGradient(ex-length,0,ex,0);
 trail.addColorStop(0,'rgba(90,150,255,0)');trail.addColorStop(1,'rgba(150,205,255,.7)');
 g.globalCompositeOperation='lighter';g.fillStyle=trail;g.beginPath();g.moveTo(ex,ey-7*size);g.lineTo(ex-length,ey);g.lineTo(ex,ey+7*size);g.fill();
 g.globalCompositeOperation='source-over';g.globalAlpha=.92;Mips.draw(g,sprite,-150*size,-55*size,300*size,110*size);g.restore()
}
// Nouvelle partie : la cinématique, puis le réveil dans la chambre.
function startNewGame(){
 if(!FREE_EXPLORE){restart();return}
 showStoryIntro(()=>{s=fresh();visits.clear();heroTestStats={};paused=false;placeInHouse('upstairs');heading=0;explore();paused=true},()=>showTitle(),fadeIn=>{
  paused=false;revealHud();if(fadeIn)fadeInHud()
 },'Retour au menu')
}
