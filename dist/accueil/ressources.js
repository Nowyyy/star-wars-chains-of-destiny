'use strict';
// Ressources du jeu et écran de chargement. Ajouter ici une image ou un fichier utilisé en partie.
const LOADING_TIPS=['Glisse le doigt n’importe où sur la scène pour marcher.','À couvert, tu es plus difficile à toucher.','Une rafale demande deux charges.','Les bactas se trouvent dans Objets pendant un combat.','La Technique augmente la défense et les coups critiques.','Parle aux habitants de Geboth : ils ont des choses à dire.','Un toucher sur un droïde le choisit comme cible.'];
const loadedAssets=new Set();let lastTip=-1;
// Charge une image, et attend qu'elle soit prête à être dessinée.
function loadImage(image,src){
 return new Promise((done,fail)=>{image.onload=()=>image.decode?image.decode().then(done,done):done();image.onerror=()=>fail(Error('image indisponible'));image.src=src})
}
const imageTask=(src,needed=false)=>({name:src,needed,run:()=>loadImage(new Image(),src)});
function gameTasks({intro=false}={}){
 const gender=s.gender==='fille'?'fille':'garcon';
 const tasks=[
  ...sceneryImages().map(([image,src])=>({name:src,needed:true,run:()=>loadImage(image,src)})),
  {name:'port.webp',needed:true,run:()=>BattleStage.load(loadImage)},
  {name:'combat-config.json',run:loadMenuConfig},{name:'monde.json',run:rechargerDonneesMonde},{name:'dialogues',run:()=>dialogueCatalog.preload()},
  ...['faces.webp','clone-portrait.png?v=buste1','portraits/aurek-expressions.webp?v=139'].map(src=>imageTask(src)),
  ...['neutre','sourire','colere','inquietude','tristesse'].map(emotion=>imageTask('portraits/joueur/'+gender+'-'+emotion+'.webp?v=bustes137')),
  ...[...new Set([...EquipmentCatalog.items.map(item=>item.icon),...Object.values(BACTAS).map(item=>item.icon),'icons/credits.webp','icons/carte.webp'])].map(src=>imageTask(src))
 ];
 if(intro)tasks.unshift(...['star-wars-logo.webp','geboth-orbit-v3.webp','stars-far.png','stars-near.png'].map(src=>imageTask(src)));
 return tasks.filter(task=>!loadedAssets.has(task.name)).map(task=>({...task,run:async()=>{await task.run();loadedAssets.add(task.name)}}))
}
// Sans écran : pour une entrée directe dans le jeu, comme la page d'essai.
let quietLoad=null;
function ensureGameAssets(){if(!quietLoad&&!loadingScreen&&gameTasks().length)quietLoad=Loading.loadAll(gameTasks()).finally(()=>{quietLoad=null})}
let loadingScreen=null;
/* Couvre l'écran, charge, lance « next » puis s'efface. « cancel » : retour proposé si un décor manque. */
function showLoading(next,{intro=false,cancel=showTitle}={}){
 if(loadingScreen)return;
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches,ease={easing:'ease-in-out',fill:'forwards'};
 const box=node('section','loading-screen surface'),label=node('h2','','Chargement'),bar=node('div','loading-bar'),fill=node('span'),percent=node('strong','','0 %'),tip=node('p','loading-tip'),status=node('div','loading-status');
 lastTip=(lastTip+1+Math.floor(Math.random()*(LOADING_TIPS.length-1)))%LOADING_TIPS.length;tip.textContent=LOADING_TIPS[lastTip];
 bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','Chargement du jeu');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');
 bar.append(fill);const brand=node('img','loading-logo');brand.src='accueil/logo.webp?v=1';brand.alt='';
 status.append(label,percent);box.append(brand,status,bar,tip);document.querySelector('main').append(box);loadingScreen=box;
 const show=value=>{const n=Math.round(value*100);fill.style.transform='scaleX('+value+')';percent.textContent=n+' %';bar.setAttribute('aria-valuenow',n)};
 const pause=ms=>new Promise(done=>setTimeout(done,ms)),gone=()=>{box.remove();loadingScreen=null};
 async function run(){
  const tasks=gameTasks({intro}),covered=box.animate([{opacity:0},{opacity:1}],{duration:still?1:350,...ease}).finished.catch(()=>{});
  box.classList.remove('interrupted');show(0);
  // Le chargement commence une fois le menu couvert et arrêté ; l'écran reste assez longtemps pour être lu.
  await covered;titleScreen?.close();
  const [{blocked}]=await Promise.all([Loading.loadAll(tasks,{onProgress:show}),pause(tasks.length?1100:600)]);
  if(blocked.length){interrupted();return}
  show(1);await pause(still?0:220);
  next();
  box.inert=true;box.animate([{opacity:1},{opacity:0}],{duration:still?1:450,...ease}).finished.then(gone,gone)
 }
 function interrupted(){
  box.classList.add('interrupted');label.textContent='Chargement interrompu';tip.textContent='Certains décors n’ont pas pu être téléchargés. Vérifie ta connexion.';tip.setAttribute('role','alert');
  const retry=btn('Réessayer',()=>{actions.remove();label.textContent='Chargement';tip.removeAttribute('role');tip.textContent=LOADING_TIPS[lastTip];run()},'oct gold-button'),back=btn('Retour au menu',()=>{gone();cancel()},'oct title-button'),actions=node('div','loading-actions');
  actions.append(retry,back);box.append(actions);retry.focus({preventScroll:true})
 }
 run()
}
