'use strict';
// Dessin des décors d’exploration.
function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function atmosphere(){
 for(let [x,y] of [[503,642],[503,873]]){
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

const town=new Image();town.src='town.webp?v=landing1';
function haze(w,h){
 let mist=c.createLinearGradient(0,0,0,h*.56);
 mist.addColorStop(0,'#c7add16b');mist.addColorStop(.65,'#bf9cca19');mist.addColorStop(1,'#cbb8ea00');box(0,0,w,h*.56,mist);
 for(let i=0;i<18;i++)box((clock*.018+i*137+w-s.x*1.6)%w,(clock*.009+i*83+h-s.y*.8)%h,2,2,'#ffe5ab96')
}
// World-space light pools move with the scene and remain behind characters.
function explorationGlow(kind){
 const lights={
  port:[[74,395,95,'255,168,75',.13],[296,386,85,'255,168,75',.11],[2,656,95,'255,165,73',.14],[769,383,90,'255,187,94',.11],[896,383,90,'255,187,94',.11],[971,546,90,'255,165,73',.13],
   [-3,860,100,'255,226,150',.13],[259,853,100,'255,226,150',.13],[751,853,100,'255,226,150',.13],[1009,860,100,'255,226,150',.13]],
  corridor:[[298,266,62,'255,157,65',.12],[1038,280,64,'255,164,76',.12],[1208,280,64,'255,164,76',.12]],
  residential:[[237,208,64,'255,166,68',.12],[852,317,68,'255,180,85',.13]],
  mine:[[245,280,130,'85,211,255',.11],[490,275,115,'255,162,72',.12],[750,275,120,'87,209,255',.10]],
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
const zoneArt={};
for(const [name,file] of Object.entries({corridor:'corridor.webp?v=alley152',home:'home.webp?v=room143',upstairs:'upstairs.webp?v=room142',
 mine:'mine.webp?v=gas-geboth-2',residential:'residential.webp?v=street150'})){zoneArt[name]=new Image();zoneArt[name].src=file}
function drawZone(w,h){
 if(zone==='port')drawPort(w,h);else if(inHouse())drawRoom(w,h);else drawStreet(w,h)
}
function drawPlayer(x,y){sprite(x,y,0,ZoneTransitions.actorScale(zone,corridorX,corridorY),false,walking)}
// Subtle dust in the lamplight, behind the character.
function alleyDust(length,height){
 for(let i=0;i<32;i++){
  const x=(i*173+clock*.009)%length,y=height*.59+(i*79+clock*.006)%(height*.30);
  c.globalAlpha=.12+.15*(.5+.5*Math.sin(i+clock/900));box(x,y,1.3,1.3,'#ffcf94');
 }
 c.globalAlpha=1
}
// Alley, street and mine: horizontal scrolling over a backdrop 563 units high.
function drawStreet(w,h){
 const alley=zone==='corridor',height=563,length=alley?ZoneTransitions.alleyWidth:zone==='residential'?ZoneTransitions.streetWidth:1000;
 const footY=height*corridorY,worldX=alley?corridorX*ZoneTransitions.alleyScale:length*(.05+corridorX*.9/850);
 const scale=Math.max(w/560,h/height),viewW=w/scale,viewH=h/scale;
 const camX=Math.max(0,Math.min(length-viewW,worldX-viewW/2));
 const camY=zone==='mine'?0:Math.max(0,Math.min(height-viewH,footY-viewH*(alley?.76:.8)));
 c.save();c.scale(scale,scale);c.translate(-camX,-camY);
 box(0,0,length,height,'#332637');
 const art=zoneArt[zone];if(art.naturalWidth)c.drawImage(art,0,0,length,height);
 if(alley&&camY<51)alleySmoke(c,clock);
 explorationGlow(zone);
 if(alley)alleyDust(length,height);
 drawPlayer(worldX,footY);c.restore()
}
function drawRoom(w,h){
 const art=zoneArt[zone],x=corridorX,y=corridorY,scale=Math.max(w/960,h/1024);
 // Keep the floor anchored vertically. Let the actor travel across the frame.
 const viewW=w/scale,viewH=h/scale;
 const camX=Math.max(0,Math.min(1536-viewW,x-viewW*(.5+.34*(x/1536-.5))));
 const camY=Math.max(0,Math.min(1024-viewH,Math.min(960-viewH,y-Math.min(310,viewH*.65))));
 box(0,0,w,canvas.clientHeight,'#000');c.save();c.scale(scale,scale);c.translate(-camX,-camY);
 if(art.naturalWidth)c.drawImage(art,0,0);
 explorationGlow(zone);drawPlayer(x,y);c.restore()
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
 const {x:left,width}=ZoneTransitions.portFrame,scale=Math.max(w/517,h/965,Math.min(w/650,h/615,1)),half=w/scale/2;
 return {scale,x:Math.max(left+half,Math.min(left+width-half,s.x*10)),y:Math.max(s.y,56)*10}
}
// Railings and floodlights between the plaza and the landing pad, in backdrop pixels.
const portForeground=new Path2D();
for(const [x,y,w,h] of [[96,670,186,7],[96,685,186,6],[95,676,5,24],[131,672,5,28],[172,672,5,28],[222,672,5,28],[278,676,5,24],
 [749,670,182,7],[749,685,182,6],[748,676,5,24],[799,672,5,28],[849,672,5,28],[890,672,5,28],[927,676,5,24],
 [82,658,11,48],[305,654,8,28],[719,654,8,28],[935,658,11,48]])portForeground.rect(x,y,w,h);
for(const points of [[[78,646],[104,641],[107,655],[84,663]],[[298,642],[323,641],[323,656],[299,657]],[[709,642],[733,641],[734,656],[711,657]],[[920,641],[947,646],[951,662],[923,655]],
 [[291,682],[322,680],[328,711],[290,707]],[[709,680],[740,682],[742,707],[704,711]]]){
 portForeground.moveTo(...points[0]);for(const point of points.slice(1))portForeground.lineTo(...point);portForeground.closePath()
}
function drawTown(foreground=false){
 if(!town.naturalWidth)return;
 const {x,y,width,height,source}=ZoneTransitions.portFrame;
 c.save();c.translate(x,y);c.scale(width/source,height/source);
 if(foreground)c.clip(portForeground);
 c.drawImage(town,0,0,source,source);c.restore()
}
function drawPort(w,h){
 const camera=portCamera(w,h),companion=companionActor();
 c.save();c.translate(w/2,h*.58);c.scale(camera.scale,camera.scale);c.translate(-camera.x,-camera.y);
 drawTown();explorationGlow('port');atmosphere();
 const actors=[{x:s.x,y:s.y,id:0,walk:walking},...locals];
 if(companion)actors.push(companion);
 for(const {x,y,id,walk=false,facing} of actors.sort((a,b)=>a.y-b.y))
  sprite(x*10,y*10,id,ZoneTransitions.actorScale('port',x,y),id===1,walk,facing);
 drawTown(true);
 c.restore();haze(w,h);
}
