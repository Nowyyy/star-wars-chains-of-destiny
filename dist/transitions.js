/* Door-to-door paths, in zone coordinates. Entrances are authored at actual passage thresholds. */
(function(root){
 'use strict';
 const Mine=root.MineRooms||require('./mine-rooms.js');
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 // Both rooms use the original 1536 × 1024 backdrop pixels, measured at the feet.
 const stairs=[[199,751],[239,806],[279,858]];
 const upperFloor=[[279,845,914],[345,839,930],[431,833,920],[492,767,913],
  [864,719,865],[982,686,850],[1050,642,841],[1200,655,821],
  [1340,740,803],[1390,739,772]];
 const groundFloor=[[188,741,765],[247,729,846],[308,721,903],[475,698,883],
  [565,723,872],[736,694,852],[896,674,834],[951,643,827],[1040,663,817],
  [1120,683,807],[1220,665,794],[1315,651,784],[1365,681,779],[1410,709,741]];
 const flight=[[1213,658],[1214,604],[1141,417]];
 const door=[[1340,626],[1294,685],[1246,737]];
 // Floor axes in backdrop pixels. Account for the actor camera's depth compression.
 function roomMotion(dx,dy,zone){
  // Long and short edges of each rug, in original image coordinates.
  const upstairs=zone==='upstairs';
  const slope=upstairs?64/429:52/395;
  const depth=upstairs?78/68:75/61;
  const x=220*dx+110*depth*dy,y=110*dy-220*slope*dx;
  return {x,y,heading:Math.atan2(x*Math.sin(.34),y)};
 }
 function floorStep(floor,x,y,dx,dy){
  const next=clamp(x+dx,floor[0][0],floor[floor.length-1][0]);
  const i=floor.findIndex((p,i)=>i>0&&next<=p[0]),a=floor[i-1],b=floor[i];
  const edge=k=>a[k]+(b[k]-a[k])*(next-a[0])/(b[0]-a[0]);
  const top=edge(1),feet=clamp(y+dy,top,edge(2));
  return {x:next,y:feet,atBack:feet<=top+2};
 }
 function homeStep(x,y,dx,dy,inputY=dy){
  // Keep the last steps on the doormat from sliding into the adjacent stairs.
  if(inputY<0&&x>=1250&&y<=740&&dx<0)dx=Math.max(dx,1250-x);
  const step=floorStep(groundFloor,x,y,dx,dy);
  if(inputY<0&&step.atBack){
   if(step.x>=1120&&step.x<=1238)step.to='upstairs';
   if(step.x>=1250)step.to='residential';
  }
  if(inputY===0&&dx>0&&step.x>=1370&&step.y<=740)step.to='residential';
  return step;
 }
 // Feet stay below the pavement edge. Route both approaches through the opening.
 const streetWidth=563*1536/723,streetScale=streetWidth*.9/850;
 const streetDoor=[622,.755],streetSteps=[[143,.53],[147,.67],[153,.807]];
 function streetEntrance(x,y){
  if(y>.86)return null;
  if(x>=99&&x<=202)return 'corridor';
  if(x>=588&&x<=672)return 'home';
  return null;
 }
 function streetStep(x,y,dx,dy){
  // Back and front edges of the crate stack and parked speeder, with foot clearance.
  y=clamp(y+dy,.83,.97);
  const t=(y-.83)/.14;
  x=clamp(x+dx,101-30*t,693-38*Math.min(1,t*1.65));
  return {x,y,to:dy<0&&y<=.831?streetEntrance(x,y):null};
 }
 function upstairsStep(x,y,dx,dy,inputY=dy){
  const step=floorStep(upperFloor,x,y,dx,dy),next=step.x;
  return {...step,descend:next<=321&&((inputY<0&&step.atBack)||(next===279&&dx<0))};
 }
 // Port plaza: the 1254 px backdrop covers this rectangle, in tenths of a coordinate.
 const portFrame={x:-115,y:-90,width:1230,height:1490,source:1254};
 const portPoint=(x,y)=>[(portFrame.x+x*portFrame.width/portFrame.source)/10,(portFrame.y+y*portFrame.height/portFrame.source)/10];
 // Floor edges in source pixels, at the feet: [y, left, right]. They clear the walls and
 // awning posts, and stop behind the railing: the landing pad below stays out of reach.
 const portFloor=[[488,222,1030],[534,200,1040],[568,152,1077],[597,111,1112],[637,60,1188],[755,46,1207]]
  .map(([y,left,right])=>[portPoint(0,y)[1],portPoint(left,y)[0],portPoint(right,y)[0]]);
 function portClamp(x,y){
  y=clamp(y,portFloor[0][0],portFloor[portFloor.length-1][0]);
  const i=Math.max(1,portFloor.findIndex(row=>y<=row[0])),a=portFloor[i-1],b=portFloor[i],t=(y-a[0])/(b[0]-a[0]);
  return {x:clamp(x,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t),y};
 }
 // Opening in the railing, in front of the landing pad: between the two lamp posts.
 const [gapLeft,gapEdge]=portPoint(484,740),[gapRight]=portPoint(770,740);
 function atPadOpening(x,y){return y>=gapEdge&&x>gapLeft&&x<gapRight;}
 // Author alley landmarks in source pixels, keeping the saved 0–850 X axis.
 const alleyWidth=563*1536/614,alleyScale=alleyWidth/850;
 const alleyPoint=(x,y)=>[x*850/1536,y/614];
 const alleySteps=[alleyPoint(1186,548),alleyPoint(1186,574),alleyPoint(1186,610)];
 const arch=alleyPoint(1216,390);
 // Mine forecourt, 1712 × 919 px backdrop: [x, back edge, front edge] of the floor at the feet.
 // Left of it stands the tanker, right of it the rock face; the front edge is the kerb,
 // so the road stays out of reach. The back edge recedes into the tunnel mouth.
 const mineWidth=563*1712/919,mineScale=mineWidth/850;
 const minePoint=(x,y)=>[x*850/1712,y/919];
 const mineFloor=[[240,636,745],[1195,636,745],[1250,606,745],[1350,606,745],[1432,606,682],[1452,606,636],[1466,606,608]];
 function mineStep(x,y,dx,dy){
  const step=floorStep(mineFloor,x*1712/850,y*919,dx*1712/850,dy*919),[nextX,nextY]=minePoint(step.x,step.y);
  // Toute la largeur du tunnel, dès qu'on passe sous la voûte.
  if(dy<0&&step.x>=1200&&step.y<=634)return {x:nextX,y:nextY,to:'galerie'};
  return {x:nextX,y:nextY,to:dy<0&&step.atBack?step.x<=340?'corridor':null:null};
 }
 // Base scale at the usual arrival point, far depth, arrival depth.
 // In the house the horizontal floor axis slopes up to the right.
 const perspective={
  port:[3.515,49,78],corridor:[3.2,390/614,.8],mine:[2.45,588/919,.77],
  residential:[3.55,.548,.898],home:[8.2,417+1141*52/395,737+1246*52/395],
  upstairs:[8.2,751+199*64/429,783+650*64/429]
 };
 function actorScale(zone,x,y){
  if(Mine.has(zone))return Mine.scale(zone,y);
  const [base,far,anchor]=perspective[zone];
  const depth=y+(zone==='home'?x*52/395:zone==='upstairs'?x*64/429:0);
  const t=clamp((anchor-depth)/(anchor-far),-.25,1);
  return base*(1-(t > 0 ? .14*t*(1.35-.35*t) : .08*t));
 }
 // Ground units per coordinate, to measure distances and headings in each zone.
 function zoneScale(zone){
  if(zone==='home'||zone==='upstairs'||Mine.has(zone))return [1,1];
  if(zone==='port')return [10,10];
  return [zone==='corridor'?alleyScale:zone==='mine'?mineScale:streetScale,563];
 }
 function alleyStep(x,y,dx,dy){
  const py=clamp((y+dy)*614,451,536);
  const px=clamp((x+dx)*1536/850,0,1410+(py-451)*.43);
  let to=null;
  if(px===0&&dx<0)to='port';
  else if(px>=1130&&px<=1244&&py>=535&&dy>0)to='residential';
  else if(px>=1108&&px<=1330&&py<=452&&dy<0)to='mine';
  const [nextX,nextY]=alleyPoint(px,py);
  return {x:nextX,y:nextY,to};
 }
 function plan(from,to,p){
  const key=from+'>'+to;let exit=[],spawn,enter=[];
  if(Mine.knows(key)){
   exit=Mine.DEPARTS[key]?.map(([x,y])=>[x,y??p.y])??[minePoint(clamp(p.x*1712/850,1262,1440),596)];
   // Sortie du poste de sécurité : retour par la route, depuis la droite de l'image, puis le héros remonte sur le trottoir.
   const points=Mine.ENTRIES[key]??(from==='securite'?[minePoint(1775,838),minePoint(1400,832),minePoint(1325,772),minePoint(1290,705)]:[minePoint(1305,596),minePoint(1290,690)]);
   return {exit,spawn:points[0],enter:points.slice(1)}
  }
  switch(key){
   case 'port>corridor':exit=[[p.x,49]];spawn=[0,.82];enter=[[65,.82]];break;
   case 'corridor>port':exit=[[0,p.y]];spawn=[50,49];enter=[[50,53]];break;
   case 'corridor>residential':exit=alleySteps.slice();spawn=streetSteps[0];enter=[streetSteps[1],streetSteps[2],[153,.903]];break;
   case 'residential>corridor':exit=streetSteps.slice().reverse();spawn=alleySteps[2];enter=[alleySteps[1],alleySteps[0],alleyPoint(1186,492)];break;
   case 'corridor>mine':exit=[alleyPoint(1216,445),arch];spawn=minePoint(280,588);enter=[minePoint(285,680)];break;
   case 'mine>corridor':exit=[minePoint(285,630),minePoint(280,588)];spawn=arch;enter=[alleyPoint(1216,490)];break;
   case 'residential>home':exit=[[622,.83],streetDoor];spawn=door[0];enter=door.slice(1);break;
   case 'home>residential':exit=[door[0]];spawn=streetDoor;enter=[[622,.898]];break;
   case 'home>upstairs':exit=flight.slice();spawn=stairs[0];enter=stairs.slice(1);break;
   case 'upstairs>home':exit=p.y<858?stairs.slice(0,2).reverse():stairs.slice().reverse();spawn=flight[2];enter=[flight[1],flight[0],[1236,724]];break;
   default:throw Error('Passage inconnu : '+key);
  }
  return {exit,spawn,enter};
 }
 // Set the facing before fade-in starts, including when a path begins with duplicate points.
 function initialHeading(spawn,waypoints,scaleX,scaleY){
  for(const [x,y] of waypoints){const dx=(x-spawn[0])*scaleX,dy=(y-spawn[1])*scaleY;if(Math.hypot(dx,dy)>.001)return Math.atan2(dx,dy)}
  return null;
 }
 // Time-based movement from the current point; no initial jump to a scripted origin.
 function advance(point,waypoints,budget,scaleX,scaleY){
  let x=point.x,y=point.y,heading=null;
  while(waypoints.length&&budget>0){const [tx,ty]=waypoints[0],dx=(tx-x)*scaleX,dy=(ty-y)*scaleY,d=Math.hypot(dx,dy);
   if(d<.001){waypoints.shift();continue}heading=Math.atan2(dx,dy);let step=Math.min(d,budget);x+=dx/d*step/scaleX;y+=dy/d*step/scaleY;budget-=step;if(step>=d-.001)waypoints.shift();
  }
  return {x,y,heading,done:waypoints.length===0};
 }
 root.ZoneTransitions={plan,advance,initialHeading,zoneScale,portFrame,portClamp,atPadOpening,alleyWidth,alleyScale,alleyStep,actorScale,mineWidth,mineScale,mineStep,streetWidth,streetScale,streetStep,streetEntrance,roomMotion,homeStep,upstairsStep};if(typeof module!=='undefined')module.exports=root.ZoneTransitions;
})(typeof globalThis!=='undefined'?globalThis:this);
