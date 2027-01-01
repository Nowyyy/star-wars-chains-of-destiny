'use strict';
const assert=require('node:assert/strict');
const Gait=require('../dist/exploration/gait.js'),Rig=require('../dist/combat/rig.js'),B=Rig.BODIES.walker;
const len=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),near=(a,b,eps,text)=>assert(Math.abs(a-b)<eps,text+' : '+a+' / '+b);
// Fait avancer un personnage : route(t) donne sa vitesse à l'écran et son orientation.
function play({route,scale=3.3,seconds=3,fps=60,calm=false,x=500,y=600,pitch=Gait.PITCH}){
 const memory=Gait.create(),log=[];
 for(let i=0;i<=seconds*fps;i++){
  const t=i/fps,{vx=0,vy=0,heading}=route(t),moving=!!(vx||vy);x+=vx/fps;y+=vy/fps;
  const pose=Gait.update(memory,{x,y,scale,heading,moving,time:t+1,calm,pitch}),rig=Rig.solve(pose),at=p=>{const [X,Y]=Rig.screen(p,memory.angle,pitch);return [x+X*scale,y+Y*scale]};
  const feet={};for(const k of ['L','R']){const f=pose.feet[k],[X,Y]=at([f.x,f.y,f.z]);feet[k]={X,Y,down:f.planted,lift:f.y}}
  log.push({t,x,y,pose,rig,feet,memory:{...memory},points:[...['hands','elbows','knees','ankles'].flatMap(k=>[rig[k].L,rig[k].R]),rig.head([0,27,0])].map(at),moving})
 }
 return log
}
function verify(log,name,scale=3.3,top=165){
 let steps=0;
 for(let i=1;i<log.length;i++){
  const a=log[i-1],b=log[i];
  for(const k of ['L','R']){
   near(len(b.rig.hips[k],b.rig.knees[k]),B.thigh,.01,name+' cuisse');near(len(b.rig.knees[k],b.rig.ankles[k]),B.shin,.01,name+' tibia '+b.t.toFixed(2));
   near(len(b.rig.shoulders[k],b.rig.elbows[k]),B.upper,.01,name+' bras');near(len(b.rig.elbows[k],b.rig.hands[k]),B.fore,.01,name+' avant-bras');
   // Pied posé : fixe dans le décor, à la levée du talon près
   if(a.feet[k].down&&b.feet[k].down){assert(Math.abs(b.feet[k].X-a.feet[k].X)<1e-6,name+' : pied qui glisse à '+b.t.toFixed(2));assert(Math.abs(b.feet[k].Y-a.feet[k].Y)<(top>165?1.5:.7)*scale,name+' : pied qui glisse en hauteur à '+b.t.toFixed(2))}
   if(a.feet[k].down&&!b.feet[k].down)steps++
  }
  b.points.forEach((p,j)=>assert(len([p[0]-b.x,p[1]-b.y],[a.points[j][0]-a.x,a.points[j][1]-a.y])<(top*(b.t-a.t)+.1)*scale,name+' : saut du point '+j+' à '+b.t.toFixed(2)))
 }
 return steps
}
const walks={droite:[140,0],gauche:[-140,0],haut:[0,-140],bas:[0,140],diagonale:[99,99],'diagonale haute':[-99,-99]};
for(const [name,[vx,vy]] of Object.entries(walks))for(const fps of [60,30,120]){
 const heading=Math.atan2(vx,vy),log=play({fps,route:t=>t>.4&&t<2.4?{vx,vy,heading}:{heading:t<=.4?.45:heading}}),steps=verify(log,name+' '+fps+' i/s');
 assert(steps>=7&&steps<=17,name+' : '+steps+' pas en deux secondes');
 // Arrêt : les deux pieds reprennent leur place, le corps ne court plus
 const end=log.at(-1);assert(end.feet.L.down&&end.feet.R.down&&end.memory.run<.02,name+' : arrêt');
 const home=Rig.standing('walker');for(const k of ['L','R'])assert(len([end.pose.feet[k].x,end.pose.feet[k].z],[home[k].x,home[k].z])<.5,name+' : pied '+k+' au repos');
 // La tête ne sautille pas
 {const bob=log.filter(l=>l.t>1&&l.t<2.3).map(l=>l.points.at(-1)[1]-l.y),range=(Math.max(...bob)-Math.min(...bob))/3.3;assert(range>.3&&range<3.2,name+' : rebond de la tête '+range.toFixed(2))}
 // Bras opposés aux jambes
 if(fps===60){const mid=log.filter(l=>l.t>1&&l.t<2.3);const match=mid.reduce((sum,l)=>sum+(l.rig.hands.L[2]-l.rig.hands.R[2])*(l.rig.ankles.L[2]-l.rig.ankles.R[2]),0);if(name==='droite'||name==='gauche')assert(match<0,name+' : bras opposés aux jambes');assert(mid.some(l=>!l.feet.L.down)&&mid.some(l=>!l.feet.R.down))}
}
// Membres tendus : angle du genou et du coude en degrés, 180 = droit
{
 const angle=(a,b,c)=>{const u=a.map((v,i)=>v-b[i]),w=c.map((v,i)=>v-b[i]);return Math.acos(Math.max(-1,Math.min(1,u.reduce((s,v,i)=>s+v*w[i],0)/Math.hypot(...u)/Math.hypot(...w))))*180/Math.PI};
 const knee=(l,k)=>angle(l.rig.hips[k],l.rig.knees[k],l.rig.ankles[k]),elbow=(l,k)=>angle(l.rig.shoulders[k],l.rig.elbows[k],l.rig.hands[k]),mean=a=>a.reduce((s,v)=>s+v,0)/a.length,both=['L','R'];
 const rest=play({seconds:3,route:()=>({heading:.45})}).slice(30);
 assert(Math.min(...rest.flatMap(l=>both.map(k=>knee(l,k))))>158,'genoux droits à l’arrêt');assert(Math.min(...rest.flatMap(l=>both.map(k=>elbow(l,k))))>150,'bras souples mais tendus à l’arrêt');
 for(const [name,[vx,vy]] of Object.entries(walks)){
  const log=play({route:()=>({vx,vy,heading:Math.atan2(vx,vy)})}).filter(l=>l.t>1),firm=log.flatMap(l=>both.filter(k=>l.feet[k].down).map(k=>knee(l,k))),free=log.flatMap(l=>both.filter(k=>!l.feet[k].down).map(k=>knee(l,k)));
  assert(mean(firm)>(vx&&vy?140:145),name+' : jambe d’appui tendue '+mean(firm).toFixed(0));assert(Math.min(...free)<135,name+' : genou plié au passage');assert(mean(log.flatMap(l=>both.map(k=>elbow(l,k))))>145,name+' : bras tendus')
 }
}
// Le corps ne se baisse jamais d'un coup : le bassin suit sa courbe, sans être tiré par une jambe trop courte
for(const pace of [60,70,140])for(let turn=0;turn<360;turn+=15)for(const fps of [60,120]){
 const heading=turn*Math.PI/180,vx=Math.sin(heading)*pace,vy=Math.cos(heading)*pace,name='allure '+pace+' à '+turn+'° ';
 const log=play({fps,seconds:2.6,route:t=>t>.3&&t<2?{vx,vy,heading}:{heading:t<=.3?.45:heading}}),low=l=>(l.rig.hips.L[1]+l.rig.hips.R[1])/2;
 for(let i=1;i<log.length;i++){
  const l=log[i],pulled=B.hip[1]+l.pose.hip[1]-low(l),steady=l.t>.7&&l.t<2;
  assert(pulled<(steady?.02:.45),name+'bassin tiré vers le bas de '+pulled.toFixed(2)+' à '+l.t.toFixed(2));
  assert(Math.abs(low(l)-low(log[i-1]))<(steady?15:30)/fps,name+'bassin qui saute de '+(low(l)-low(log[i-1])).toFixed(2)+' à '+l.t.toFixed(2))
 }
}
// Départ progressif comme en jeu, avec ou sans recalage du personnage par le décor : il reste debout, pieds sous lui
for(const jump of [0,43])for(let turn=0;turn<360;turn+=15)for(const fps of [30,60]){
 const heading=turn*Math.PI/180,log=play({fps,seconds:2.5,route:t=>{
  if(t<=.3||t>=2)return {heading:t<=.3?.45:heading};
  const v=Math.min(140,(t-.3)*780),first=t-1/fps<=.3;return {vx:Math.sin(heading)*v,vy:Math.cos(heading)*v-(first?jump*fps:0),heading}
 }}),name='départ à '+turn+'°, recalage '+jump+' : ';
 for(const l of log){
  assert((l.rig.hips.L[1]+l.rig.hips.R[1])/2>9.5,name+'corps affaissé à '+l.t.toFixed(2));
  for(const k of ['L','R'])assert(l.pose.feet[k].y<4.2&&Math.abs(l.pose.feet[k].z)<7,name+'pied '+k+' mal placé à '+l.t.toFixed(2)+' : '+l.pose.feet[k].y.toFixed(1)+' / '+l.pose.feet[k].z.toFixed(1))
 }
}
// Salle vue de haut : pieds fixes et corps debout dans toutes les directions
for(const [name,[vx,vy]] of Object.entries(walks)){
 const heading=Math.atan2(vx,vy),log=play({pitch:.72,scale:6.5,route:t=>t>.4&&t<2.4?{vx:vx*1.3,vy:vy*.9,heading}:{heading:t<=.4?.45:heading}});
 assert(verify(log,'vue de haut, '+name,6.5)>=4,name+' : marche');for(const l of log)assert((l.rig.hips.L[1]+l.rig.hips.R[1])/2>9.4,'vue de haut, '+name+' : corps affaissé')
}
// Maison : grande échelle, allure lente ; demi-tours et virages rapides
verify(play({scale:7.9,route:t=>({vx:t%1<.9?220:0,vy:-29,heading:1.95})}),'maison',7.9);
verify(play({seconds:6,route:t=>{const a=Math.floor(t/.35)*2.1;return {vx:Math.sin(a)*140,vy:Math.cos(a)*140,heading:a}}}),'virages',3.3,230);
// Changement de lieu : aucun étirement
{const m=Gait.create();Gait.update(m,{x:0,y:0,scale:3,heading:0,moving:true,time:1});const p=Gait.update(m,{x:900,y:500,scale:8,heading:1,moving:false,time:1.02});assert(Math.abs(p.feet.L.x)<4&&Math.abs(p.feet.L.z)<4)}
// Attente : respire, varie ses gestes, pieds immobiles
{const log=play({seconds:150,fps:20,route:()=>({heading:.45})}),names=[];let last=null;
 for(const l of log){const n=l.memory.gesture?.name||null;if(n&&n!==last)names.push(n);last=n}
 assert(new Set(names).size===Object.keys(Gait.GESTURES).length,'tous les gestes');assert(names.every((n,i)=>!i||n!==names[i-1]),'jamais deux fois le même');assert(names.length>=9&&names.length<=22,names.length+' gestes');
 assert(log.every(l=>l.feet.L.down&&l.feet.R.down));assert(Math.max(...log.map(l=>l.pose.breath))>.15);verify(log,'attente')}
// Animations réduites : attente immobile, marche conservée
{const log=play({calm:true,seconds:20,fps:20,route:()=>({heading:.45})});assert.equal(new Set(log.slice(20).map(l=>JSON.stringify(l.pose))).size,1);verify(play({calm:true,route:()=>({vx:140,heading:1.57})}),'marche réduite')}
console.log('OK marche et attente : pieds fixes au sol, aucun saut, arrêts, virages, gestes variés et mouvement réduit');
