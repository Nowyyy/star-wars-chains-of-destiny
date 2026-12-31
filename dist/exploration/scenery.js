'use strict';
// Dessin des décors d’exploration.
function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function atmosphere(){
 for(let [x,y] of [[500,680],[500,810]]){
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

const town=new Image();town.src='town.webp';
function lamp(x,y){
 const g=c.createRadialGradient(x,y-76,2,x,y-76,74);
 g.addColorStop(0,'#ffd583b5');g.addColorStop(1,'#ffb84e00');
 box(x-12,y-8,24,10,'#19152b');box(x-6,y-19,12,16,'#453747');box(x-4,y-76,8,66,'#18182a');box(x-3,y-66,2,47,'#796160');
 box(x-12,y-85,24,21,'#2d2130');box(x-9,y-83,18,14,'#ffbb58');box(x-5,y-82,10,13,'#fff6bd');box(x-13,y-87,26,4,'#352839');box(x-7,y-91,14,4,'#684951');box(x-74,y-150,148,148,g)
}
function haze(w,h){
 let mist=c.createLinearGradient(0,0,0,h*.56);
 mist.addColorStop(0,'#c7add16b');mist.addColorStop(.65,'#bf9cca19');mist.addColorStop(1,'#cbb8ea00');box(0,0,w,h*.56,mist);
 for(let i=0;i<18;i++)box((clock*.018+i*137+w-s.x*1.6)%w,(clock*.009+i*83+h-s.y*.8)%h,2,2,'#ffe5ab96')
}
const corridorArt=new Image();corridorArt.src='corridor.webp?v=alley152';
// World-space light pools move with the scene and remain behind characters.
function explorationGlow(kind){
 const lights={
  port:[[140,600,115,'255,168,75',.13],[860,600,115,'255,168,75',.13],[140,890,110,'255,165,73',.14],[860,890,110,'255,165,73',.14],[420,470,95,'255,187,94',.1],[580,470,95,'255,187,94',.1]],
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
function corridorDraw(w,h){
 const length=ZoneTransitions.alleyWidth,height=563;
 const footY=height*corridorY,worldX=corridorX*ZoneTransitions.alleyScale;
 const scale=Math.max(w/560,h/height),viewW=w/scale,viewH=h/scale;
 const camX=Math.max(0,Math.min(length-viewW,worldX-viewW/2));
 const camY=Math.max(0,Math.min(height-viewH,footY-viewH*.76));
 c.save();c.scale(scale,scale);c.translate(-camX,-camY);
 box(0,0,length,height,'#332637');
 if(corridorArt.naturalWidth)c.drawImage(corridorArt,0,0,length,height);
 if(camY<51)alleySmoke(c,clock);
 explorationGlow('corridor');

 // Subtle dust in the lamplight, behind the character.
 for(let i=0;i<32;i++){
  const x=(i*173+clock*.009)%length,y=height*.59+(i*79+clock*.006)%(height*.30);
  c.globalAlpha=.12+.15*(.5+.5*Math.sin(i+clock/900));box(x,y,1.3,1.3,'#ffcf94');
 }
 c.globalAlpha=1;
 sprite(worldX,footY,0,ZoneTransitions.actorScale(zone,corridorX,corridorY),false,walking);
 c.restore();
}
const homeArt=new Image();homeArt.src='home.webp?v=room143';
const upstairsArt=new Image();upstairsArt.src='upstairs.webp?v=room142';
const mineArt=new Image();mineArt.src='mine.webp?v=gas-geboth-2';
const residentialArt=new Image();residentialArt.src='residential.webp?v=street150';
function residentialDraw(w,h){
 const length=zone==='residential'?ZoneTransitions.streetWidth:1000,height=563;
 const footY=height*corridorY,worldX=length*(.05+corridorX*.9/850);
 if(zone==='upstairs'||zone==='home'){
  const art=zone==='home'?homeArt:upstairsArt;
  const x=corridorX,y=corridorY,scale=Math.max(w/960,h/1024);
  // Keep the floor anchored vertically. Let the actor travel across the frame.
  const viewW=w/scale,viewH=h/scale;
  const camX=Math.max(0,Math.min(1536-viewW,x-viewW*(.5+.34*(x/1536-.5))));
  const camY=Math.max(0,Math.min(1024-viewH,Math.min(960-viewH,y-Math.min(310,viewH*.65))));
  box(0,0,w,canvas.clientHeight,'#000');c.save();c.scale(scale,scale);c.translate(-camX,-camY);
  if(art.naturalWidth)c.drawImage(art,0,0);
  explorationGlow(zone);
  sprite(x,y,0,ZoneTransitions.actorScale(zone,x,y),false,walking);
  c.restore();return;
 }
 const scale=Math.max(w/560,h/height),viewW=w/scale,viewH=h/scale;
 const camX=Math.max(0,Math.min(length-viewW,worldX-viewW/2));
 const camY=zone==='residential'?Math.max(0,Math.min(height-viewH,footY-viewH*.8)):0;
 c.save();c.scale(scale,scale);c.translate(-camX,-camY);box(0,0,length,height,'#332637');
 const art=zone==='mine'?mineArt:residentialArt;if(art.naturalWidth)c.drawImage(art,0,0,length,height);
 explorationGlow(zone);
 sprite(worldX,footY,0,ZoneTransitions.actorScale(zone,corridorX,corridorY),false,walking);c.restore();
}
function mapDraw(w,h){
 let sc=Math.max(w/517,h/965,Math.min(w/650,h/615,1));
 c.save();c.translate(w/2,h*.58);c.scale(sc,sc);c.translate(-s.x*10,-Math.max(s.y,56)*10);
 if(town.naturalWidth)c.drawImage(town,-115,-90,1230,1490);
 explorationGlow('port');

 drawProp(520,925,'crate',Math.PI);
 drawProp(870,730,'terminal',-Math.PI/2);
 atmosphere();
 let people=[[s.x,s.y,0],...locals.map(n=>[n.x,n.y,n.id])];
 if(aurekDialogue&&(scene==='story'||aurekDialogue.phase==='return')){const t=Math.min(1,Math.max(0,(clock-aurekDialogue.started)/550)),e=CompanionPlacement.fraction(aurekDialogue,clock),dest=aurekDialogue.target,facing=aurekDialogue.phase==='return'?Math.atan2(s.x-dest.x,s.y-dest.y):dest.heading;people.push([s.x+(dest.x-s.x)*e,s.y+(dest.y-s.y)*e,8,facing,t<1])}
 for(let [x,y] of [[14,60],[86,60],[14,89],[86,89],[42,47],[58,47],[42,94],[58,94]])people.push([x,y,-1]);people.sort((a,b)=>a[1]-b[1]).forEach(([x,y,id,facing,companionWalking])=>id===-1?lamp(x*10,y*10):sprite(x*10,y*10,id,ZoneTransitions.actorScale('port',x,y),id===1,id===8?companionWalking:x===s.x&&y===s.y&&walking,facing));
 c.restore();haze(w,h);
}
function drawProp(x,y,type,angle=0){
 c.fillStyle='#10101b88';c.beginPath();c.ellipse(x+3,y+1,type==='crate'?51:34,type==='crate'?14:10,0,0,7);c.fill();
 const img=prop3d(type,angle);
 const h=type==='crate'?96:108,w=type==='crate'?136:150;
 c.drawImage(img,x-w/2,y-h,w,h)
}
