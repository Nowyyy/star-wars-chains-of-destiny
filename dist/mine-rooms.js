/* Salles intérieures de la mine : sol praticable, obstacles, passages et taille du personnage, en pixels des images (1536 × 1024), mesurés aux pieds. */
(function(root){
 'use strict';
 // Sol : contour que les pieds ne quittent pas. « exits » : passage pris quand on pousse contre le bord, dans la zone donnée ; « open » : dès qu'on y avance, sans attendre le bord.
 // « beacons » : gyrophares, en alerte : [x, y du support, pente du support, penché des verticales, taille] ; « lamps » : lanternes rouges peintes [x, y, rayon de la lueur].
 // « scale » : [y, taille] au fond puis devant. « front » : élément peint devant le personnage. « deep » : le sol continue sous les commandes.
 const ROOMS={
  galerie:{
   art:'mine/galerie.webp?v=1',alertArt:'mine/galerie-alerte.webp?v=1',scale:[[575,4.9],[900,6]],
   beacons:[[770,252,0,0,.95],[1373,358,.38,0,.72]],lamps:[[264,388,95],[660,366,95],[880,366,95],[1160,280,95],[1380,452,90]],
   floor:[[34,606],[160,624],[250,622],[330,606],[520,598],[612,594],[640,572],[915,572],[936,594],[1000,606],[1010,625],[1262,625],[1300,606],[1340,590],[1395,590],[1432,650],[1442,706],[1470,714],[1330,842],[196,938],[72,800]],
   // Éboulement : la sortie de gauche est bouchée.
   alertFloor:[[352,606],[520,598],[612,594],[640,572],[915,572],[936,594],[1000,606],[1010,625],[1262,625],[1300,606],[1340,590],[1395,590],[1432,650],[1442,706],[1470,714],[1330,842],[196,938],[104,830],[150,782],[222,734],[306,690],[336,640]],
   exits:[{to:'mine',area:[20,600,165,830],way:[-1,-.5],calm:true,open:true},{to:'extraction',area:[625,560,930,600],way:[0,-1]},{to:'collecte',area:[1285,580,1445,690],way:[1,-1]}]
  },
  extraction:{
   deep:true,art:'mine/extraction.webp?v=1',scale:[[545,6.5],[940,11.6]],
   floor:[[196,612],[300,578],[392,576],[560,566],[694,562],[742,546],[850,544],[905,566],[1005,592],[1130,620],[1240,652],[1372,662],[1500,676],[1500,962],[214,962],[196,900]],
   front:[[0,0],[185,0],[186,246],[142,252],[142,712],[175,735],[175,893],[40,1003],[0,1024]],
   exits:[{to:'galerie',area:[180,600,225,890],way:[-1,0]}]
  },
  collecte:{
   deep:true,alertArt:'mine/collecte-alerte.webp?v=1',scale:[[530,6.4],[940,11.6]],beacons:[[300,203,.152,0,1],[1354,235,-.155,0,.95]],lamps:[[80,300,130],[269,318,75],[191,393,45],[528,305,95],[1177,305,100]],
   floor:[[178,588],[216,532],[392,532],[412,560],[486,566],[590,574],[612,594],[1010,594],[1124,592],[1216,578],[1290,580],[1478,604],[1500,640],[1500,962],[214,962],[190,900]],
   front:[[0,0],[160,0],[160,218],[126,222],[126,372],[118,376],[118,712],[165,735],[165,905],[38,1007],[0,1024]],
   exits:[{to:'galerie',area:[190,520,405,560],way:[0,-1]},{to:'securite',area:[1250,565,1490,625],way:[0,-1]}]
  },
  securite:{
   deep:true,alertArt:'mine/securite-alerte.webp?v=1',scale:[[360,6],[960,8]],
   // Salle vue de haut : inclinaison de la caméra, et point où convergent les verticales.
   pitch:.72,plumb:[640,2250],beacons:[[226,146,-.42,-.2,.9],[1299,328,-.24,.1,.85]],lamps:[[401,146,95],[1213,304,120]],
   floor:[[40,616],[142,538],[190,496],[360,388],[446,350],[590,390],[692,416],[718,446],[1000,552],[1060,538],[1172,578],[1236,604],[1284,642],[1322,694],[1352,736],[1262,956],[138,990],[44,880]],
   exits:[{to:'collecte',area:[170,370,385,530],way:[-1,-1]},{to:'mine',area:[1180,575,1320,690],way:[1,-1]}]
  }
 };
 // Arrivées : point d'apparition, puis marche dans la salle.
 const ENTRIES={
  'mine>galerie':[[60,720],[215,752]],'extraction>galerie':[[778,560],[778,690]],'collecte>galerie':[[1392,592],[1270,700]],
  'galerie>extraction':[[150,760],[330,742]],'galerie>collecte':[[290,522],[350,662]],'securite>collecte':[[1372,584],[1330,690]],
  'collecte>securite':[[262,446],[350,540]]
 };
 const DEPARTS={'galerie>mine':[[24,null]],'galerie>extraction':[[778,560]],'galerie>collecte':[[1402,586]],'extraction>galerie':[[150,760]],'collecte>galerie':[[290,520]],'collecte>securite':[[1372,582]],'securite>collecte':[[262,442]],'securite>mine':[[1262,600]]};
 // Vue de la salle : inclinaison (.34 partout ailleurs) et penché du personnage selon sa place.
 const PITCH=.34,view=(zone,x,y)=>{const room=ROOMS[zone];return {pitch:room?.pitch??PITCH,tilt:room?.plumb?Math.atan((x-room.plumb[0])/(room.plumb[1]-y)):0}};
 const has=zone=>Object.hasOwn(ROOMS,zone);
 const floorOf=(zone,alert)=>alert&&ROOMS[zone].alertFloor||ROOMS[zone].floor;
 const artOf=(zone,alert)=>alert?ROOMS[zone].alertArt||ROOMS[zone].art:ROOMS[zone].art||ROOMS[zone].alertArt;
 function inside(points,x,y){
  let odd=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){const [a,b]=points[i],[c,d]=points[j];if(b>y!==d>y&&x<(c-a)*(y-b)/(d-b)+a)odd=!odd}
  return odd
 }
 const walkable=(zone,x,y,alert=false)=>inside(floorOf(zone,alert),x,y);
 function scale(zone,y){const [[far,small],[near,large]]=ROOMS[zone].scale;return small+(large-small)*Math.max(-.1,Math.min(1.05,(y-far)/(near-far)))}
 // Un pas de (dx, dy) pixels. Contre un bord oblique, le personnage glisse ; contre un passage, il le prend.
 function step(zone,x,y,dx,dy,alert=false){
  const length=Math.hypot(dx,dy);if(!length)return {x,y,to:null};
  const toward=({area:[a,b,c,d],way:[u,v],calm})=>!(calm&&alert)&&x>=a&&x<=c&&y>=b&&y<=d&&dx*u+dy*v>length*.3;
  const ahead=ROOMS[zone].exits.find(exit=>exit.open&&toward(exit));if(ahead)return {x,y,to:ahead.to};
  if(walkable(zone,x+dx,y+dy,alert))return {x:x+dx,y:y+dy,to:null};
  const exit=ROOMS[zone].exits.find(toward);
  if(exit)return {x,y,to:exit.to};
  const angle=Math.atan2(dy,dx);
  for(const turn of [.35,-.35,.7,-.7,1.05,-1.05,1.35,-1.35]){
   const l=length*Math.cos(turn),X=x+Math.cos(angle+turn)*l,Y=y+Math.sin(angle+turn)*l;if(walkable(zone,X,Y,alert))return {x:X,y:Y,to:null}
  }
  return {x,y,to:null}
 }
 const knows=key=>key in DEPARTS||key in ENTRIES;
 root.MineRooms={ROOMS,ENTRIES,DEPARTS,has,knows,floorOf,artOf,walkable,scale,view,step};if(typeof module!=='undefined')module.exports=root.MineRooms;
})(typeof globalThis!=='undefined'?globalThis:this);
