/* Squelette et gestes du combattant au bâton : calcul pur, en unités du modèle (x à gauche du personnage, y haut, z devant). */
(function(root){
 'use strict';
 const PITCH=.15,GROUND=.3;
 const UPPER=5.3,FORE=5.3,THIGH=5,SHIN=5,ANKLE=1.9;
 // Le long du bâton, depuis la main principale (droite).
 const STAFF={rear:-3.8,front:21.2,lead:8.8,radius:.62};
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
 const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
 const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),sub=(a,b)=>add(a,b,-1),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
 const turn=([x,y,z],a)=>{const c=Math.cos(a),s=Math.sin(a);return [x*c+z*s,y,z*c-x*s]};
 const turnTo=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
 // Articulation à deux os de longueur fixe, pliée du côté de « pole ».
 function joint(a,b,l1,l2,pole){
  const gap=sub(b,a),d=Math.min(Math.hypot(...gap),(l1+l2)*.9999),dir=norm(gap);
  const along=(l1*l1-l2*l2+d*d)/(2*d),high=Math.sqrt(Math.max(0,l1*l1-along*along));
  return add(add(a,dir,along),norm(add(pole,dir,-dot(pole,dir))),high)
 }
 const GUARD={hip:[0,-1.5,0],hipYaw:-.5,chestYaw:-.72,lean:.1,headYaw:-.12,nod:.02,main:[-2.2,13.9,5.2],dir:[.6,.72,.36]};
 const STANCE={L:{x:2.7,z:4.4,yaw:.05},R:{x:-3.1,z:-3.7,yaw:-.85}};
 const standing=()=>Object.fromEntries(Object.entries(STANCE).map(([k,f])=>[k,{x:f.x,y:0,z:f.z,yaw:f.yaw,pitch:0}]));
 // Os, mains et bâton pour une pose donnée.
 function solve(pose){
  const rig=build(pose);return pose.mirror?reflect(rig):rig
 }
 // Garde inversée, main gauche en arrière : le buste reste tourné vers nous quand le personnage regarde à gauche.
 const flip=([x,y,z])=>[-x,y,z];
 function reflect(rig){
  const out={...rig,torso:p=>flip(rig.torso(flip(p))),head:p=>flip(rig.head(flip(p))),grips:{L:rig.grips.R,R:rig.grips.L}};
  for(const k of ['shoulders','elbows','hands','hips','knees','ankles'])out[k]={L:flip(rig[k].R),R:flip(rig[k].L)};
  for(const k of ['dir','normal','main','tip','butt'])out[k]=flip(rig[k]);
  out.feet=Object.fromEntries([['L','R'],['R','L']].map(([to,from])=>{const f=rig.feet[from];return [to,{...f,x:-f.x,yaw:-f.yaw}]}));
  return out
 }
 function build(pose){
  const p={...GUARD,...pose},feet=p.feet||standing(),breath=p.breath||0;p.hip=[...p.hip];
  function torso([x,y,z],k=smooth((y-11)/8)){
   const [X,,Z]=turn([x,0,z],mix(p.hipYaw,p.chestYaw,k)),f=p.lean*k,Y=y-11;
   return [X+p.hip[0],11+Y*Math.cos(f)-Z*Math.sin(f)+p.hip[1]+breath*k,Z*Math.cos(f)+Y*Math.sin(f)+p.hip[2]]
  }
  // Un appui éloigné fait descendre et suivre le bassin : la jambe garde sa longueur et reste un peu pliée.
  const ankleOf=f=>add([f.x,f.y+ANKLE,f.z],turn([0,0,-.5],f.yaw)),LEG=(THIGH+SHIN)*.975;
  for(let i=0;i<16;i++)for(const [k,side] of [['R',-1],['L',1]]){
   const gap=sub(ankleOf(feet[k]),torso([side*2.4,10.4,0],0)),d=Math.hypot(...gap);if(d>LEG)p.hip=add(p.hip,gap,(1-LEG/d)*.7)
  }
  const axis=v=>sub(torso([v[0],11+v[1],v[2]],1),torso([0,11,0],1));
  const neck=torso([0,22,0]);
  function head([x,y,z]){
   const Y=y-22,c=Math.cos(p.nod),s=Math.sin(p.nod);
   return add(neck,turn([x,Y*c-z*s,z*c+Y*s],p.headYaw))
  }
  const shoulders={R:torso([-5.1,18.9,0],1),L:torso([5.1,18.9,0],1)},dir=norm(axis(norm(p.dir)));
  // Une paume dessus, l'autre dessous, toujours du même côté du bâton.
  const ref=axis([-.5,.6,-.6]),normal=norm(add(ref,dir,-dot(ref,dir)));
  let main=torso(p.main,1);
  const grip=()=>({R:add(main,normal,.45),L:add(add(main,dir,STAFF.lead),normal,-.45)});
  // Les deux mains restent à portée : c'est le bâton entier qui se rapproche, jamais une main qui glisse.
  for(let i=0;i<12;i++){
   const hands=grip();
   for(const k of ['R','L']){const gap=sub(shoulders[k],hands[k]),d=Math.hypot(...gap),far=d-(UPPER+FORE)*.985;if(far>0)main=add(main,gap,far/d)}
  }
  const hands=grip(),elbows={},hips={},knees={},ankles={};
  for(const [k,side] of [['R',-1],['L',1]]){
   elbows[k]=joint(shoulders[k],hands[k],UPPER,FORE,axis([side*.75,-1,-.25]));
   const f=feet[k];hips[k]=torso([side*2.4,10.4,0],0);ankles[k]=ankleOf(f);
   knees[k]=joint(hips[k],ankles[k],THIGH,SHIN,turn([side*.12,.15,1],mix(0,f.yaw,.6)))
  }
  return {grips:{R:{at:0,side:1},L:{at:STAFF.lead,side:-1}},torso,head,shoulders,elbows,hands,hips,knees,ankles,feet,dir,normal,main,tip:add(main,dir,STAFF.front),butt:add(main,dir,STAFF.rear)}
 }
 // Écran, en unités du modèle : x vers la droite, y vers le bas.
 function screen([x,y,z],angle){
  const d=z*Math.cos(angle)-x*Math.sin(angle);
  return [x*Math.cos(angle)+z*Math.sin(angle),d*Math.sin(PITCH)-y*Math.cos(PITCH)]
 }
 // ---- Attaque : temps en secondes
 const RUN={hip:[0,-1.6,.6],hipYaw:-.25,chestYaw:-.55,lean:.3,headYaw:-.05,nod:-.12,main:[-2.6,12.6,5.3],dir:[.78,.4,.46]};
 const MOVES={
  staff_strike:{
   wind:{hip:[-.3,-2.5,-1.6],hipYaw:-1,chestYaw:-1.5,lean:-.06,headYaw:-.3,nod:.02,main:[1.3,13.6,5.6],dir:[-.42,.9,.16]},
   hit:{hip:[.2,-2.5,2.7],hipYaw:-.45,chestYaw:-.9,lean:.24,headYaw:-.1,nod:.04,main:[-3.4,16,5.6],dir:[.9,.5,.34]},
   end:{hip:[.4,-2.7,3.2],hipYaw:-.1,chestYaw:-.32,lean:.34,headYaw:0,nod:.06,main:[-3.5,14.6,5.5],dir:[.9,-.3,.28]}},
  staff_heavy:{leap:8,hop:4.5,
   wind:{hip:[-.3,-1.2,-1.8],hipYaw:-1.05,chestYaw:-1.6,lean:-.2,headYaw:-.3,nod:-.05,main:[1.6,15.6,6.4],dir:[-.66,.74,.14]},
   hit:{hip:[.2,-3.4,2.9],hipYaw:-.4,chestYaw:-.85,lean:.38,headYaw:-.1,nod:.1,main:[-3.4,16.4,6],dir:[.9,.86,.42]},
   end:{hip:[.4,-4,3.3],hipYaw:0,chestYaw:-.25,lean:.52,headYaw:0,nod:.12,main:[-3.3,13.6,5.8],dir:[.84,-.46,.26]}}
 };
 const TIME={go:.06,arrive:.62,wound:.87,impact:.99,end:1.19,back:1.24,home:2.08,total:2.2};
 const SIDE=1.22;
 // Distance à laquelle le bout du bâton touche le buste.
 const reachOf=(action,side)=>side*screen(solve(MOVES[action].hit).tip,side*SIDE)[0]+1;
 const quick=u=>clamp(u)**2,settle=u=>1-(1-clamp(u))**3;
 const blend=(a,b,t)=>Array.isArray(a)?a.map((v,i)=>mix(v,b[i],t)):mix(a,b,t);
 function track(keys,t,name){
  let i=keys.length-1;while(i>0&&t<keys[i][0])i--;
  if(i===keys.length-1)return keys[i][1][name];
  const [from,a]=keys[i],[to,b,ease=smooth]=keys[i+1];
  return blend(a[name],b[name],ease((t-from)/(to-from)))
 }
 // Le mouvement part des hanches, puis le buste, puis les bras et le bâton.
 function gesture(action,t){
  const {wind,hit,end}=MOVES[action],T=TIME,out={};
  const keys=(wound,impact)=>[[0,GUARD],[.17,RUN],[T.arrive,RUN],[wound,wind],[T.wound+(impact-T.impact),wind],[impact,hit,quick],[T.end,end,settle],[1.46,RUN],[T.home-.12,RUN],[T.total,GUARD]];
  for(const [names,list] of [[['hip','hipYaw'],keys(T.wound-.07,T.impact-.035)],[['chestYaw','lean','headYaw','nod'],keys(T.wound-.03,T.impact-.015)],[['main','dir'],keys(T.wound,T.impact)]])
   for(const name of names)out[name]=track(list,t,name);
  return out
 }
 // Appuis : chaque pied reste à un point fixe du sol entre « on » et « off ».
 // « mirror » : tout le trajet est calculé en miroir, puis retourné.
 function plan({mirror=false,...options}){
  if(!mirror)return route(options);
  const {from,to,rest}=options,turned=p=>({...p,x:-p.x,sign:-(p.sign||1)});
  return {...route({...options,from:turned(from),to:turned(to),rest:-rest}),mirror}
 }
 function frame(path,t,home){
  if(!path.mirror)return sample(path,t,home);
  const f=sample(path,t,home===undefined?home:-home);
  return {x:-f.x,y:f.y,angle:-f.angle,pose:{...f.pose,mirror:true}}
 }
 function route({action,from,to,size,rest}){
  const T=TIME,{leap=0,hop=0}=MOVES[action],side=Math.sign(to.x-from.x)||from.sign||1,face=side*SIDE;
  const stop={x:to.x-side*reachOf(action,side)*size,y:to.y+size*.4},dx=(stop.x-from.x)/size,dy=(stop.y-from.y)/size;
  const length=Math.max(.01,Math.hypot(dx,dy/GROUND)),step=[dx/length,dy/length],runway=Math.max(0,length-leap);
  const run=length>3?Math.atan2(dx,dy/GROUND):face;
  const body=t=>t<T.back?runway*smooth((t-T.go)/(T.arrive-T.go))+(length-runway)*smooth((t-T.wound+.06)/(T.impact-T.wound+.06)):length*(1-smooth((t-T.back)/(T.home-T.back)));
  const reach=(value,a,b)=>{for(let i=0;i<22;i++){const m=(a+b)/2;if((body(m)<value)===(body(a)<body(b)))a=m;else b=m}return (a+b)/2};
  const angle=(t,home=rest)=>t<T.arrive?turnTo(turnTo(rest,run,smooth(t/.16)),face,smooth((t-T.arrive+.14)/.14)):turnTo(face,home,smooth((t-T.home+.22)/.24));
  const place=(x,z,a)=>{const [ox]=screen([x,0,z],a);return {ox,d:z*Math.cos(a)-x*Math.sin(a)}};
  const lanes={L:[],R:[]},half=4.2;
  const plant=(k,p,at,x,z,yaw,a,on,off)=>lanes[k].push({p,at,...place(x,z,a),world:a+yaw,on,off})&&lanes[k].at(-1);
  const width={L:1.9,R:-1.9},S=STANCE;
  // Aller : le pied arrière part le premier.
  plant('R',0,S.R.z,S.R.x,S.R.z,S.R.yaw,rest,-1);plant('L',0,S.L.z,S.L.x,S.L.z,S.L.yaw,rest,-1);
  const gap=runway-4.2-S.L.z,pairs=clamp(Math.round((gap/14-1)/2),0,3),n=pairs*2;
  for(let i=1;i<=n;i++){const k=i%2?'R':'L',at=S.L.z+gap*i/(n+1);plant(k,at,at,width[k],0,0,run)}
  plant('R',runway,runway-4.2,-2.8,-4.2,-.95,face);plant('L',runway,runway+2.2,2.3,2.2,.1,face);
  for(const k of ['L','R'])lanes[k].forEach((f,i,all)=>{
   if(i)f.on=reach(Math.min(f.at-half,runway-.05),T.go,T.arrive);
   if(i<all.length-1)f.off=reach(clamp(f.at+half,.05,runway-.06),T.go,T.arrive)
  });
  // Frappe : le pied avant se pose à l'instant de l'impact ; le coup puissant décolle des deux pieds.
  lanes.L.at(-1).off=T.wound-.05;plant('L',length,length+6.2,2.5,6.2,.1,face,T.impact);
  if(leap){lanes.R.at(-1).off=T.wound-.05;plant('R',length,length-4.2,-2.8,-4.2,-.95,face,T.impact)}
  // Retour à reculons, face à la cible.
  const first=lanes.L.length,firstR=lanes.R.length,last=length-4.2,room=last-S.L.z,sets=clamp(Math.round((room/12-1)/2),0,4),m=sets*2;
  for(let i=1;i<=m;i++){const k=i%2?'L':'R',at=last-room*i/(m+1);plant(k,at,at,width[k],0,k==='L'?.05:-.4,face)}
  for(const k of ['L','R'])plant(k,0,S[k].z,S[k].x,S[k].z,S[k].yaw,rest).final={x:S[k].x,z:S[k].z,yaw:S[k].yaw};
  for(const [k,begin] of [['L',first],['R',firstR]])lanes[k].forEach((f,i,all)=>{
   if(i<begin-1)return;
   if(i>=begin)f.on=reach(clamp(f.at+half,.05,length-.05),T.back,T.home);
   f.off=i===all.length-1?9:i===begin-1&&k==='L'?T.back:reach(clamp(f.at-half,.04,length-.04),T.back,T.home)
  });
  return {action,from,size,step,length,body,angle,lanes,hop,place,stride:{go:gap/(n+1),back:room/(m+1)}}
 }
 // Position, orientation et pose à l'instant t. « home » : orientation de repos actuelle, qui a pu changer pendant l'attaque.
 function sample(plan,t,home){
  const {body,step,lanes,hop}=plan,T=TIME,b=body(t),angle=plan.angle(t,home),pose=gesture(plan.action,t),feet={};
  const cos=Math.cos(angle),sin=Math.sin(angle),sp=Math.sin(PITCH),cp=Math.cos(PITCH);
  const offset=(f,at)=>[f.ox+step[0]*(f.p-at),f.d*sp+step[1]*(f.p-at),f.d];
  let air=1;
  for(const k of ['L','R']){
   const list=lanes[k];let i=0;while(i<list.length-1&&t>=list[i+1].on)i++;
   const live=f=>f?.final&&home!==undefined?{...f,...plan.place(f.final.x,f.final.z,home),world:home+f.final.yaw}:f;
   const f=live(list[i]),next=live(list[i+1]);let [ox,oy,d]=offset(f,b),lift=0,pitch=0,world=f.world;
   if(next&&t>f.off){
    const u=clamp((t-f.off)/(next.on-f.off)),e=smooth(u),a=offset(f,body(f.off)),z=offset(next,body(next.on));
    [ox,oy,d]=a.map((v,j)=>mix(v,z[j],e));world=turnTo(f.world,next.world,e);
    const far=Math.hypot(next.p-f.p,next.ox-f.ox);lift=Math.sin(Math.PI*u)*Math.min(3.2,.5+far*.2);pitch=Math.sin(Math.PI*2*u)*Math.min(.6,far*.05)
   }else air=0;
   feet[k]={x:ox*cos-d*sin,y:(d*sp-oy)/cp+lift,z:ox*sin+d*cos,yaw:world-angle,pitch,planted:!next||t<=f.off}
  }
  const leapT=clamp((t-T.wound+.05)/(T.impact-T.wound+.05)),jump=hop*Math.sin(Math.PI*leapT);
  // Le corps monte légèrement quand aucun pied ne touche le sol.
  pose.hip=[...pose.hip];
  if(air&&!jump){const on=Math.min(...['L','R'].map(k=>lanes[k].find(f=>f.on>t)?.on??9)),off=Math.max(...['L','R'].map(k=>[...lanes[k]].reverse().find(f=>f.off<t)?.off??0));pose.hip[1]+=1.1*Math.sin(Math.PI*clamp((t-off)/(on-off||1)))}
  if(jump){pose.hip[1]+=jump;for(const k of ['L','R'])feet[k].y+=jump*.8}
  return {x:plan.from.x+step[0]*b*plan.size,y:plan.from.y+step[1]*b*plan.size,angle,pose:{...pose,feet}}
 }
 const times=()=>({duration:TIME.total*1000,shots:[TIME.wound/TIME.total],impacts:[TIME.impact/TIME.total]});
 root.Staff={GUARD,STAFF,TIME,UPPER,FORE,THIGH,SHIN,solve,screen,plan,frame,times,standing};if(typeof module!=='undefined')module.exports=root.Staff;
})(typeof globalThis!=='undefined'?globalThis:this);
