'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const M=require('../dist/mine-rooms.js'),{plan,mineStep,actorScale}=require('../dist/transitions.js');
const zones=Object.keys(M.ROOMS),ways=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const names=JSON.parse(fs.readFileSync('dist/donnees/monde.json','utf8')).planetes.geboth.zones;
// Sortie normale fermée en alerte ; les autres passages restent ouverts
const expected=(zone,alert)=>M.ROOMS[zone].exits.filter(e=>!(alert&&e.calm)).map(e=>e.to).sort();
assert.deepEqual(expected('galerie',false),['collecte','extraction','mine']);assert.deepEqual(expected('galerie',true),['collecte','extraction']);
for(const zone of zones)for(const alert of [false,true]){
 const label=zone+(alert?' en alerte':'');assert(names[zone],label+' : nom affiché');
 const art=M.artOf(zone,alert);assert(fs.existsSync('dist/'+art.split('?')[0]),art);
 const floor=M.floorOf(zone,alert);assert(floor.every(([x,y])=>x>=0&&x<=1536&&y>=300&&y<=1024));
 // Depuis chaque arrivée, toute la salle et toutes ses sorties sont accessibles, sans jamais quitter le sol
 for(const [key,points] of Object.entries(M.ENTRIES))if(key.endsWith('>'+zone)&&!(alert&&key==='mine>galerie')){
  const [x0,y0]=points.at(-1);assert(M.walkable(zone,x0,y0,alert),key+' : arrivée sur le sol'+(alert?' (alerte)':''));
  const todo=[[x0,y0]],seen=new Set(),exits=new Set();
  while(todo.length){
   const [x,y]=todo.pop();
   for(const [u,v] of ways){
    const p=M.step(zone,x,y,u*14,v*8,alert);if(p.to){exits.add(p.to);continue}
    assert(M.walkable(zone,p.x,p.y,alert),label+' : hors du sol');
    const k=Math.round(p.x/14)+','+Math.round(p.y/8);if(!seen.has(k)){seen.add(k);todo.push([p.x,p.y])}
   }
  }
  assert.deepEqual([...exits].sort(),expected(zone,alert),label+' depuis '+key);
  const box=floor.reduce((a,[x,y],i)=>{const [X,Y]=floor[(i+1)%floor.length];return a+x*Y-X*y},0);
  assert(seen.size*14*8>Math.abs(box/2)*.85,label+' : sol entièrement parcouru')
 }
 // Le personnage grandit en s'approchant
 const ys=floor.map(p=>p[1]),far=Math.min(...ys),near=Math.max(...ys);assert(actorScale(zone,0,near)>actorScale(zone,0,far));
}
// Chaque passage mène à une salle qui existe, avec sortie et arrivée définies
for(const zone of zones)for(const {to} of M.ROOMS[zone].exits){const p=plan(zone,to,{x:0,y:0});assert(p.exit.length&&p.spawn.length===2&&p.enter.length,zone+'>'+to)}
// Raccord avec l'extérieur : tunnel, et porte de service qui ressort sur le trottoir
assert(plan('mine','galerie',{x:0,y:0}).enter.length);
for(const from of ['galerie','securite']){const [x,y]=plan(from,'mine',{x:0,y:0}).enter.at(-1),stay=mineStep(x,y,0,0);assert(Math.hypot(stay.x-x,stay.y-y)<1e-9,from+' : arrivée sur le trottoir')}
// Sortie de la galerie : toute l'ouverture de gauche, en marchant vers la gauche ou vers la lumière
for(let y=630;y<=820;y+=10)for(const way of [[-8,0],[-6,-4]]){let p={x:330,y,to:null};for(let i=0;i<80&&!p.to;i++)p=M.step('galerie',p.x,p.y,...way);assert.equal(p.to,'mine','sortie depuis '+y+' vers '+way);p={x:330,y:720,to:null}}
for(const x of [60,100,140]){let p={x,y:760,to:null};for(let i=0;i<60&&!p.to;i++)p=M.step('galerie',p.x,p.y,0,-5);assert.equal(p.to,'mine','vers la lumière')}
// Le poste de sécurité est vu de plus haut ; les verticales s'écartent vers les bords
{const left=M.view('securite',200,500),right=M.view('securite',1250,500);assert(left.pitch>M.view('galerie',200,700).pitch);assert(left.tilt<-.1&&right.tilt>.1&&Math.abs(right.tilt)<.5);assert.equal(M.view('galerie',200,700).tilt,0);assert.equal(M.view('port',0,0).pitch,.34)}
// Retour du poste de sécurité : hors champ à droite, sur la route, puis le trottoir
{const {spawn,enter}=plan('securite','mine',{x:0,y:0}),px=([x,y])=>[x*1712/850,y*919];assert(px(spawn)[0]>1712+40&&px(spawn)[1]>780,'départ sur la route, hors champ');assert(px(enter[0])[1]>780,'marche sur la route');assert(px(enter.at(-1))[1]<745,'arrivée sur le trottoir');for(let i=1;i<enter.length;i++)assert(enter[i][0]<enter[i-1][0]&&enter[i][1]<enter[i-1][1])}
console.log('OK salles de la mine : sols, passages, éboulement, arrivées et raccords');
