// Étiquettes des adversaires, posées au-dessus de leur tête et cliquables pendant le ciblage.
const foeTags=new Map();
// Rectangles occupés à l'écran, relus par les valeurs affichées.
let foeTagBoxes=[];
// Hauteur libre pour un cadre centré en (x, y) : sous l'étiquette qu'il couvrirait.
function clearOfTags(x,y,half,tall){
 for(const b of [...foeTagBoxes].sort((a,b)=>a.top-b.top))if(Math.abs(x-b.x)<half+b.half+2&&y+tall>b.top-2&&y-tall<b.bottom+2)y=b.bottom+tall+5;
 return y
}
function clearFoeTags(){for(const tag of foeTags.values())tag.remove();foeTags.clear()}
function syncFoeTags(st){
 const stage=$('#stage');if(!stage)return;
 if(combatView.intro||st.result){clearFoeTags();return}
 const pick=combatView.pick,targets=pick&&!CombatCore.actions[pick].ally?testBattle.targets(st.current,pick):[];
 for(const u of st.units.filter(u=>u.side==='enemy')){
  let tag=foeTags.get(u.id);
  if(!u.hp&&combatView.anim?.targetId!==u.id){tag?.remove();foeTags.delete(u.id);continue}
  if(!tag){tag=btn('',()=>selectTarget(u.id),'oct foe-tag');tag.append(node('strong'),node('small'),gaugeBar('hp',1));foeTags.set(u.id,tag);stage.append(tag)}
  const [name,hp,bar]=tag.children;name.textContent=u.name;hp.textContent=u.hp+' PV';bar.firstChild.style.width=100*u.hp/u.maxHp+'%';
  tag.disabled=!targets.includes(u.id);tag.setAttribute('aria-pressed',String(!!pick&&combatView.target===u.id));
  tag.setAttribute('aria-label',u.name+', '+u.hp+' PV')
 }
}
// Position à l'écran d'un point de la scène, caméra comprise.
function onScreen(x,y){const m=c.getTransform(),{density}=gameView;return {x:(m.a*x+m.c*y+m.e)/density,y:(m.b*x+m.d*y+m.f)/density}}
// Follow the models, then separate overlapping tags without leaving the scene.
function placeFoeTags(poses,w,h){
 foeTagBoxes=[];if(!foeTags.size)return;
 const width=Math.max(78,Math.min(104,w*.235)),height=44,boxes=[];
 for(const [id,tag] of foeTags){const pose=poses[id];if(!pose)continue;
  // En encerclement, le droïde de devant porte la sienne aux pieds pour ne cacher personne.
  const below=pose.ring&&pose.laneY>.72,at=onScreen(pose.x,below?pose.y:pose.top);boxes.push({tag,x:at.x,y:below?at.y+8:at.y-height-6})
 }
 const keep=box=>{box.x=Math.max(width/2+4,Math.min(w-width/2-4,box.x));box.y=Math.max(box.x+width/2>w-58?58:4,Math.min(h-height-4,box.y))};
 boxes.forEach(keep);boxes.sort((a,b)=>a.y-b.y);
 for(let pass=0;pass<4;pass++)for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
  const a=boxes[i],b=boxes[j],dx=width+4-Math.abs(a.x-b.x),dy=height+4-(b.y-a.y);
  if(dx<=0||dy<=0)continue;
  if(dx<dy){const side=a.x<=b.x?-1:1;a.x+=side*dx/2;b.x-=side*dx/2}else{a.y-=dy/2;b.y+=dy/2}
  keep(a);keep(b)
 }
 foeTagBoxes=boxes.map(({x,y})=>({x,half:width/2,top:y,bottom:y+height}));
 for(const {tag,x,y} of boxes){tag.style.width=width+'px';tag.style.transform='translate('+Math.round(x-width/2)+'px,'+Math.round(y)+'px)'}
}
