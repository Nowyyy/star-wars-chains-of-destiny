'use strict';
// Dessin des décors d’exploration.
function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function atmosphere(){
 for(let [x,y] of [[503,653],[504,718]]){
  let g=c.createRadialGradient(x,y,0,x,y,88);g.addColorStop(0,'#47e5ff42');g.addColorStop(1,'#23132500');box(x-88,y-88,176,176,g);
  for(let i=0;i<15;i++){let p=(clock/2700+i/15)%1;c.globalAlpha=.17*(1-p);box(x+Math.sin(p*7+i)*5+p*8,y-12-p*89,6+p*22,6+p*16,'#cee5fc')}
  c.globalAlpha=1
 }
 for(let i=0;i<80;i++)box(100+(i*137+clock*.014)%800,435+(i*83+clock*.007)%515,2,2,'#ffd59599');
 const flightPeriod=78000,flightLength=10500,flightTime=clock%flightPeriod;
 if(flightTime<flightLength){let q=flightTime/flightLength,x=-220+q*1400,y=225-Math.sin(q*Math.PI)*120;
 c.save();c.translate(x,y);c.rotate(-.08);c.globalAlpha=.28;c.fillStyle='#090c18';c.beginPath();
 for(let [u,v] of [[-92,0],[-54,-8],[-27,-34],[-8,-27],[13,-15],[74,-8],[104,0],[71,8],[13,15],[-8,27],[-27,34],[-54,8]])c.lineTo(u,v);c.closePath();c.fill();
 c.beginPath();for(let [u,v] of [[-52,-6],[-20,-47],[2,-42],[-5,-12],[63,-6],[63,6],[-5,12],[2,42],[-20,47],[-52,6]])c.lineTo(u,v);c.closePath();c.fill();c.restore()}
}

const town=new Image();
function haze(w,h){
 let mist=c.createLinearGradient(0,0,0,h*.56);
 mist.addColorStop(0,'#c7add16b');mist.addColorStop(.65,'#bf9cca19');mist.addColorStop(1,'#cbb8ea00');box(0,0,w,h*.56,mist);
 for(let i=0;i<18;i++)box((clock*.018+i*137+w-s.x*1.6)%w,(clock*.009+i*83+h-s.y*.8)%h,2,2,'#ffe5ab96')
}
// World-space light pools move with the scene and remain behind characters.
function explorationGlow(kind){
 const lights={
  // Lanterns and railing lamps, then the landing pad beacons.
  port:[[73,402,90,'255,168,75',.12],[301,385,90,'255,168,75',.12],[349,354,85,'255,168,75',.11],[-58,552,95,'255,165,73',.13],[612,335,80,'255,187,94',.10],[660,363,85,'255,187,94',.10],[772,388,90,'255,187,94',.12],[901,403,90,'255,187,94',.12],[974,537,95,'255,165,73',.13],[345,723,75,'255,160,50',.18],[654,723,75,'255,160,50',.18],
   [499,877,40,'255,150,40',.16],[254,899,40,'255,150,40',.16],[741,899,40,'255,150,40',.16],[88,967,40,'255,150,40',.16],[908,967,40,'255,150,40',.16],[13,1072,40,'255,150,40',.16],[986,1072,40,'255,150,40',.16],[74,1197,40,'255,150,40',.16],[925,1197,40,'255,150,40',.16],[246,1280,40,'255,150,40',.16],[755,1280,40,'255,150,40',.16],[501,1309,40,'255,150,40',.16]],
  corridor:[[298,266,62,'255,157,65',.12],[1038,280,64,'255,164,76',.12],[1208,280,64,'255,164,76',.12]],
  residential:[[237,208,64,'255,166,68',.12],[852,317,68,'255,180,85',.13]],
  mine:[[143,254,58,'255,165,72',.13],[434,286,58,'255,165,72',.13],[478,184,45,'255,165,72',.11],[379,136,45,'255,165,72',.11],[761,214,62,'255,165,72',.14],[896,214,62,'255,165,72',.14],[731,270,55,'255,165,72',.12],[939,270,55,'255,165,72',.12],[654,56,45,'255,165,72',.11],[765,56,45,'255,165,72',.11],[357,320,70,'95,190,240',.08],[615,276,55,'95,190,240',.08]],
  home:[[781,297,100,'255,171,75',.11],[781,515,95,'255,166,81',.12],[1215,235,105,'255,179,93',.10]],
  upstairs:[[130,545,82,'255,169,76',.12],[866,466,110,'255,168,81',.13],[1220,244,95,'255,173,81',.11]]
 };
 const pulse=1+.045*Math.sin(clock/1100);
 for(const [x,y,r,rgb,alpha] of lights[kind]||[])BattleStage.light(c,x,y,r,rgb,alpha*pulse)
}
// Soft puffs follow the three painted chimney plumes in backdrop coordinates.
const alleyChimneys=[[570,53,60,3700],[772,54,62,4400],[1384,42,45,3300]];
let puff;
function alleySmoke(ctx,time){
 if(!puff){
  puff=document.createElement('canvas');puff.width=puff.height=64;
  const pen=puff.getContext('2d'),g=pen.createRadialGradient(32,32,1,32,32,32);
  g.addColorStop(0,'#ffecdb');g.addColorStop(.52,'#f9dfd4ba');g.addColorStop(1,'#edc9c800');
  pen.fillStyle=g;pen.fillRect(0,0,64,64);
 }
 ctx.save();ctx.scale(563/614,563/614);
 for(const [x,y,drift,period] of alleyChimneys){
  ctx.save();ctx.beginPath();ctx.rect(x-20,0,drift+60,y);ctx.clip();
  for(let i=0;i<14;i++){
   const t=(time/period+i/14+x)%1,phase=i*2.4+t*5;
   const r=(8+17*t)*(1+.18*Math.cos(phase));
   const cx=x+drift*t**1.45+Math.sin(phase)*(2+t*6),cy=y-t*(y+16);
   ctx.globalAlpha=(.23+.085*Math.sin(phase))*(1-t*t);
   ctx.drawImage(puff,cx-r,cy-r,r*2,r*2);
  }
  ctx.restore();
 }
 ctx.restore();
}
// Décors chargés par accueil/ressources.js, avant la partie.
const zoneFiles={corridor:'corridor.webp?v=alley152',home:'home.webp?v=room143',upstairs:'upstairs.webp?v=room142',mine:'mine.webp?v=road3',residential:'residential.webp?v=street150'},zoneArt={};
// Salles de la mine : une image par éclairage disponible.
for(const room of Object.values(MineRooms.ROOMS))for(const file of [room.art,room.alertArt])if(file)zoneFiles[file]=file;
for(const name in zoneFiles)zoneArt[name]=new Image();
const sceneryImages=()=>[[town,'town.webp?v=landing2'],...Object.entries(zoneFiles).map(([name,file])=>[zoneArt[name],file])];
function drawZone(w,h){
 if(zone==='port')drawPort(w,h);else if(inHouse()||inMine())drawRoom(w,h);else drawStreet(w,h)
}
function drawPlayer(x,y){drawPerson(0,x,y,ZoneTransitions.actorScale(zone,corridorX,corridorY),heading,walking)}
// Le joueur et Aurek : attente et marche articulées, une mémoire par personnage et par lieu.
const gaits=new Map(),calmWalk=matchMedia('(prefers-reduced-motion: reduce)');
function drawPerson(id,x,y,scale,facing,moving){
 const key=id+zone;if(!gaits.has(key)){for(const old of gaits.keys())if(!old.endsWith(zone))gaits.delete(old);gaits.set(key,Gait.create())}
 const {pitch,tilt}=MineRooms.view(zone,x,y),memory=gaits.get(key),still=!moving&&memory.still>.4;
 // À l'arrêt, vingt images par seconde suffisent.
 if(!still||!memory.pose||clock-memory.drawn>=48||memory.x!==x||memory.y!==y||memory.facing!==facing){
  memory.pose=Gait.update(memory,{x,y,scale,pitch,heading:facing,moving,time:clock/1000,calm:calmWalk.matches});memory.drawn=clock;memory.facing=facing;
  setModelDetail(gameView.unit(c)*scale);
  memory.model=actor3d(id===0&&s.gender==='fille'?7:id,memory.angle,0,false,{rig:Rig.solve(memory.pose),pitch,moving,unarmed:true,blink:!calmWalk.matches&&(clock/1000+id)%4.7<.13,key:JSON.stringify(memory.pose,(k,v)=>typeof v==='number'?Math.round(v*200)/200:v)+(calmWalk.matches?'':(clock/1000+id)%4.7<.13)})
 }
 const {model}=memory;
 c.save();c.translate(x,y);gameView.align(c);c.scale(scale,scale);
 c.fillStyle='#140d2299';c.beginPath();c.ellipse(0,0,9,9.3*Math.sin(pitch),0,0,7);c.fill();
 if(tilt)c.rotate(tilt);
 drawModel(c,model);c.restore()
}
// Subtle dust in the lamplight, behind the character.
function alleyDust(length,height){
 for(let i=0;i<32;i++){
  const x=(i*173+clock*.009)%length,y=height*.59+(i*79+clock*.006)%(height*.30);
  c.globalAlpha=.12+.15*(.5+.5*Math.sin(i+clock/900));box(x,y,1.3,1.3,'#ffcf94');
 }
 c.globalAlpha=1
}
// The controls float over the scene: continue the ground under them, fading to dark.
function groundBelow(art,width,height){
 c.save();c.translate(0,height*2);c.scale(1,-1);Mips.draw(c,art,0,0,width,height);c.restore();
 const shade=c.createLinearGradient(0,height,0,height*1.35);
 shade.addColorStop(0,'#0d0b1700');shade.addColorStop(.1,'#0d0b17a8');shade.addColorStop(.35,'#0d0b17ee');shade.addColorStop(1,'#0d0b17');
 box(0,height-1,width,height,shade)
}
// Alley, street and mine: horizontal scrolling over a backdrop 563 units high.
function drawStreet(w,h){
 const alley=zone==='corridor',height=563,length=alley?ZoneTransitions.alleyWidth:zone==='mine'?ZoneTransitions.mineWidth:ZoneTransitions.streetWidth;
 const footY=height*corridorY,worldX=corridorX*ZoneTransitions.zoneScale(zone)[0]+(zone==='residential'?length*.05:0);
 const scale=Math.max(w/(w>h?length:560),h/height),viewW=w/scale,viewH=h/scale;
 const camX=Math.max(0,Math.min(length-viewW,worldX-viewW/2));
 // À l'entrée de la mine, la caméra ne descend que si les pieds sortent du cadre : retour par la route, téléphone couché.
 const camY=zone==='mine'?Math.max(0,Math.min(height-viewH,footY+26-viewH)):Math.max(0,Math.min(height-viewH,footY-viewH*(alley?.76:.8)));
 c.save();c.scale(scale,scale);c.translate(-camX,-camY);gameView.align(c,true);
 box(0,0,length,height,'#332637');
 const art=zoneArt[zone];if(art.naturalWidth){Mips.draw(c,art,0,0,length,height);groundBelow(art,length,height)}
 if(alley&&camY<51)alleySmoke(c,clock);
 explorationGlow(zone);
 if(alley)alleyDust(length,height);
 drawPlayer(worldX,footY);c.restore()
}
// Gyrophares : deux faisceaux opposés balaient la salle en un tour de trois secondes, sans clignoter. Immobiles si les animations sont réduites.
const BEACON_TURN=3000;
function drawBeacons({beacons,sweep:[cx,cy,rx,ry],hull}){
 const turn=calmWalk.matches?.9:clock/BEACON_TURN*Math.PI*2;
 c.save();
 if(hull){c.beginPath();for(const point of hull)c.lineTo(...point);c.closePath();c.clip()}
 // Salle un peu plus sombre : le balayage ressort.
 c.fillStyle='rgba(14,2,14,.26)';c.fillRect(0,0,1536,1024);
 beacons.forEach(([x,y],i)=>{
  for(const half of [0,Math.PI]){
   const angle=turn*(i%2?-1:1)+half+i*1.1,near=Math.sin(angle),X=cx+rx*Math.cos(angle),Y=cy+ry*near,size=270+80*near;
   c.globalCompositeOperation='lighter';
   // Tache de lumière sur le sol ou le mur, puis faisceau qui part de la lampe.
   c.save();c.translate(X,Y);c.scale(1,.52);const spot=c.createRadialGradient(0,0,0,0,0,size);spot.addColorStop(0,'rgba(255,64,38,.62)');spot.addColorStop(.45,'rgba(255,42,28,.26)');spot.addColorStop(1,'rgba(255,30,20,0)');c.fillStyle=spot;c.fillRect(-size,-size,2*size,2*size);c.restore();
   const beam=c.createLinearGradient(x,y,X,Y);beam.addColorStop(0,'rgba(255,100,70,.15)');beam.addColorStop(1,'rgba(255,50,30,0)');
   const side=Math.atan2(Y-y,X-x)+Math.PI/2,u=Math.cos(side),v=Math.sin(side);c.fillStyle=beam;
   // Trois cônes emboîtés : bord adouci.
   for(const open of [.5,.34,.18]){const spread=size*open;c.beginPath();c.moveTo(x+5*u,y-12+5*v);c.lineTo(X+spread*u,Y+spread*v);c.lineTo(X-spread*u,Y-spread*v);c.lineTo(x-5*u,y-12-5*v);c.fill()}
  }
  // La lampe : socle, dôme rouge, réflecteur qui tourne ; plus vive quand elle regarde vers nous.
  const face=Math.abs(Math.sin(turn*(i%2?-1:1)+i*1.1)),glint=Math.cos(turn*(i%2?-1:1)+i*1.1);
  c.globalCompositeOperation='source-over';c.fillStyle='#1d1218';c.fillRect(x-27,y-5,54,12);c.fillStyle='#4a2a30';c.fillRect(x-23,y-8,46,5);
  c.fillStyle='#b3121c';c.beginPath();c.ellipse(x,y-8,19,29,0,Math.PI,0);c.fill();
  c.fillStyle='rgba(255,196,150,'+(.35+.6*face)+')';c.beginPath();c.ellipse(x+glint*10,y-19,4+6*face,11,0,0,7);c.fill();
  c.globalCompositeOperation='lighter';BattleStage.light(c,x,y-18,70+95*face,'255,74,44',.35+.5*face)
 });
 c.restore()
}
function drawRoom(w,h){
 const mine=inMine(),art=zoneArt[mine?MineRooms.artOf(zone,!!s.mineAlert):zone],x=corridorX,y=corridorY,scale=w>h?Math.max(w/1536,h/800):Math.max(w/960,h/1024);
 // Keep the floor anchored vertically. Let the actor travel across the frame.
 const viewW=w/scale,viewH=h/scale;
 const camX=Math.max(0,Math.min(1536-viewW,x-viewW*(.5+.34*(x/1536-.5))));
 const camY=Math.max(0,Math.min(1024-viewH,Math.min((mine?1024:960)-viewH,y-Math.min(310,viewH*.65))));
 box(0,0,w,canvas.clientHeight,'#000');c.save();c.scale(scale,scale);c.translate(-camX,-camY);gameView.align(c,true);
 if(art.naturalWidth)Mips.draw(c,art,0,0,art.naturalWidth,art.naturalHeight);
 if(mine&&MineRooms.ROOMS[zone].deep&&art.naturalWidth)groundBelow(art,art.naturalWidth,art.naturalHeight);
 explorationGlow(zone);drawPlayer(x,y);
 const front=mine&&MineRooms.ROOMS[zone].front;
 if(front&&art.naturalWidth){c.save();c.beginPath();for(const point of front)c.lineTo(...point);c.closePath();c.clip();Mips.draw(c,art,0,0,art.naturalWidth,art.naturalHeight);c.restore()}
 if(mine&&art===zoneArt[MineRooms.ROOMS[zone].alertArt])drawBeacons(MineRooms.ROOMS[zone]);
 c.restore()
}
// Aurek walks out of the player, stands beside the speaker, then walks back.
function companionActor(){
 if(!aurekDialogue||(scene!=='story'&&aurekDialogue.phase!=='return'))return null;
 const {started,target,phase}=aurekDialogue,t=Math.min(1,Math.max(0,(clock-started)/550)),e=CompanionPlacement.fraction(aurekDialogue,clock);
 return {x:s.x+(target.x-s.x)*e,y:s.y+(target.y-s.y)*e,id:8,walk:t<1,
  facing:phase==='return'?Math.atan2(s.x-target.x,s.y-target.y):target.heading}
}
// Camera shared by the port drawing and by clicks on its ground; never leaves the backdrop.
function portCamera(w,h){
 const {x:left,width}=ZoneTransitions.portFrame,scale=w>h?Math.max(w/width,h/560):Math.max(w/517,h/965,Math.min(w/650,h/615,1)),half=w/scale/2;
 return {scale,x:Math.max(left+half,Math.min(left+width-half,s.x*10)),y:Math.max(s.y,56)*10}
}
// Railings between the plaza and the landing pad, in backdrop pixels.
const portForeground=new Path2D();
for(const [x,y,w,h] of [[0,701,457,12],[0,727,457,10],[797,701,457,12],[797,727,457,10],
 [39,690,27,72],[198,690,26,72],[456,691,27,71],[461,673,17,20],[771,691,27,71],[776,673,17,20],[1032,690,27,72],[1190,690,28,72],
 [350,712,12,48],[893,712,12,48]])portForeground.rect(x,y,w,h);
// Base plates, bolted in perspective.
for(const points of [[[25,766],[37,753],[80,753],[68,773],[25,773]],[[185,766],[197,753],[236,753],[225,773],[185,773]],
 [[446,766],[458,752],[492,752],[487,773],[446,773]],[[763,752],[804,752],[810,773],[768,773]],
 [[1019,752],[1062,752],[1071,773],[1030,773]],[[1176,752],[1218,752],[1231,773],[1190,773]],
 [[341,769],[348,753],[370,753],[367,769]],[[885,753],[907,753],[914,769],[891,769]]]){
 portForeground.moveTo(...points[0]);for(const point of points.slice(1))portForeground.lineTo(...point);portForeground.closePath()
}
function drawTown(foreground=false){
 if(!town.naturalWidth)return;
 const {x,y,width,height,source}=ZoneTransitions.portFrame;
 c.save();c.translate(x,y);c.scale(width/source,height/source);
 if(foreground)c.clip(portForeground);
 Mips.draw(c,town,0,0,source,source);c.restore()
}
function drawPort(w,h){
 const camera=portCamera(w,h),companion=companionActor();
 c.save();c.translate(w/2,h*.58);c.scale(camera.scale,camera.scale);c.translate(-camera.x,-camera.y);gameView.align(c,true);
 drawTown();explorationGlow('port');atmosphere();
 const actors=[{x:s.x,y:s.y,id:0,walk:walking},...locals];
 if(companion)actors.push(companion);
 for(const {x,y,id,walk=false,facing} of actors.sort((a,b)=>a.y-b.y))
  if(id===0||id===8)drawPerson(id,x*10,y*10,ZoneTransitions.actorScale('port',x,y),facing??heading,walk);
  else sprite(x*10,y*10,id,ZoneTransitions.actorScale('port',x,y),id===1,walk,facing);
 drawTown(true);
 c.restore();haze(w,h);
}
