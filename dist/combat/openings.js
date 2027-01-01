// Mises en scène de lancement jouées par les personnages : caméra, gestes et effets. Les plans de caméra seuls restent dans battle-stage.js.
const Openings=(()=>{
 const RUN=10,SPLIT=11,EYE=12,WAKE=13,SKY=14,WARNING=15;
 // Durée de chacune, en millisecondes.
 const LENGTH={[RUN]:4200,[SPLIT]:4300,[EYE]:4800,[WAKE]:5000,[SKY]:5000,[WARNING]:4800};
 const sat=x=>Math.min(1,Math.max(0,x)),ease=x=>{x=sat(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
 const camps=slots=>{const all=Object.values(slots);return [all.filter(u=>!u.bot),all.filter(u=>u.bot)]};
 const middle=(units,k)=>units.reduce((sum,u)=>sum+u[k],0)/units.length;
 // Caméra centrée sur (fx, fy), placé au point (cx, cy) de l'écran, sans jamais sortir du décor.
 const aim=(w,h,fx,fy,zoom,cx=.5,cy=.5)=>({x:Math.min(0,Math.max(w*(1-zoom),cx*w-fx*zoom)),y:Math.min(0,Math.max(h*(1-zoom),cy*h-fy*zoom)),zoom,yaw:0});
 // ---- Entrée en courant
 const runStart=slot=>.035*slot.back,runEnd=slot=>.44+.045*slot.back;
 const runProgress=(slot,t)=>(t-runStart(slot))/(runEnd(slot)-runStart(slot));
 // ---- Tir de sommation, en secondes
 const SHOT=1.5;
 // Le tir part vite, ralentit devant la caméra, puis file hors de l'écran.
 function boltAt(t){const s=t*LENGTH[WARNING]/1000-SHOT;return s<0?-1:s<.18?.3*ease(s/.18):s<1.55?mix(.3,1.1,(s-.18)/1.37):1.1+((s-1.55)/.2)**1.5*.8}
 const shooters=slots=>{const [allies,enemies]=camps(slots);return [enemies[0],allies[0]]};
 function camera(w,h,t,slots,take){
  const [allies,enemies]=camps(slots),place=slot=>({x:slot.laneX*w,y:slot.laneY*h}),base={take,t,special:take,yaw:0,project:place},size=combatScale(w,h,slots);
  if(take===RUN){
   const back=ease((t-.42)/.36),zoom=mix(1.28,1,back);
   return {...base,...aim(w,h,middle(allies,'laneX')*w+.1*w,middle(allies,'laneY')*h-14*size,zoom),project(slot){
    const p=place(slot);if(slot.bot)return p;
    const side=slot.laneX<.5?-1:1,far=(side<0?slot.laneX:1-slot.laneX)*w+14*size;
    return {x:p.x+side*far*(1-sat(runProgress(slot,t)))**1.5,y:p.y}
   }}
  }
  if(take===SPLIT){
   // Chaque moitié a sa caméra ; les deux finissent sur le même plan d'ensemble, et la coupure disparaît.
   const join=ease((t-.58)/.26),slide=1-ease(t/.13),slant=.13*w,edge=[[w/2+slant,0],[w/2-slant,h]];
   const half=(units,cx,side)=>{
    // Le camp entier tient dans sa moitié, en largeur comme en hauteur.
    const span=(k,length)=>(Math.max(...units.map(u=>u[k]))-Math.min(...units.map(u=>u[k])))*length,close=Math.max(1.05,Math.min(2,.84*h/(span('laneY',h)+46*size),.44*w/(span('laneX',w)+25*size)));
    return {...base,...aim(w,h,middle(units,'laneX')*w,middle(units,'laneY')*h-17*size+side*(t-.35)*.09*h*(1-join),mix(close,1,join),mix(cx,.5,join)),clip(g){
     g.translate(side*w*slide,0);g.beginPath();g.moveTo(...edge[0]);g.lineTo(...edge[1]);g.lineTo(w/2+side*3*w,h);g.lineTo(w/2+side*3*w,0);g.closePath();g.clip()
    }}
   };
   return {...base,x:0,y:0,zoom:1,join,edge,split:[half(allies,.24,-1),half(enemies,.76,1)]}
  }
  if(take===EYE){
   if(t>=.74)return {...base,...aim(w,h,w*.5,h*.6,mix(1.22,1,ease((t-.74)/.22)))};
   const cx=middle(allies,'laneX'),cy=middle(allies,'laneY'),near=u=>Math.hypot(u.laneX-cx,(u.laneY-cy)*1.94),droid=[...enemies].sort((a,b)=>near(a)-near(b))[0];
   const angle=Math.atan2(cx-droid.laneX,(droid.laneY-cy)*1.94)+.1*Math.sin(t*7),cos=Math.cos(angle),sin=Math.sin(angle),zoom=mix(1,1.3,ease(t/.66));
   return {...base,x:w*.5*(1-zoom),y:h*.56*(1-zoom),zoom,angle,blend:1,cx,cy,street:true,hide:slot=>slot.bot,project({laneX,laneY}){
    const dx=laneX-cx,dz=(laneY-cy)*1.94,ratio=1/Math.max(.25,1-(dz*cos-dx*sin)*.78);
    return {x:w*(.5+(dx*cos+dz*sin)*.94*ratio),y:h*(.68+.28*(ratio-1)),viewSize:Math.min(w*.009,h*.0075)*ratio}
   }}
  }
  if(take===WAKE)return {...base,...aim(w,h,middle(enemies,'laneX')*w,middle(enemies,'laneY')*h-16*size,mix(enemies.length>2?1.1:1.3,1,ease((t-.52)/.42)))};
  if(take===SKY){
   // Des vaisseaux à la fumée, puis jusqu'au quai.
   const fall=ease((t-.06)/.74),zoom=mix(2.9,1,ease((t-.26)/.6));
   return {...base,...aim(w,h,w*mix(.66,.5,fall),h*mix(.02,.62,fall),zoom)}
  }
  const [from,to]=shooters(slots),e=Math.max(0,boltAt(t)),follow=ease(e/.95),home=ease((t-.74)/.22);
  const a=place(from),b=place(to),zoom=mix(mix(1.7,1.95,follow),1,home);
  return {...base,...aim(w,h,mix(a.x,b.x,follow),mix(a.y,b.y,follow)-22*size,zoom)}
 }
 // Trajet du tir : de la bouche du canon au-dessus de la tête visée.
 function boltPath(view){
  const units=Object.entries(view.poses),from=units.find(([,p])=>p.bot&&!p.back),to=units.find(([,p])=>!p.bot&&!p.back);if(!from||!to)return null;
  const [x,y]=from[1].muzzle??[from[1].x,from[1].y-18*view.scale],p=to[1],s=view.scale;return {from:from[0],to:to[0],x,y,X:p.x,Y:p.y-39*s,s}
 }
 // ---- Gestes ajoutés à l'attente
 function motion(u,view,slot,ground){
  const {opening,w,h}=view,t=opening.t;
  if(opening.special!==WARNING||slot.back)return null;
  const s=t*LENGTH[WARNING]/1000;
  if(slot.bot){
   const target=Object.values(combatView.slots).find(p=>!p.bot&&!p.back),dx=(target.laneX-slot.laneX)*w,dy=(target.laneY-slot.laneY)*h-21*view.scale;
   return {raise:Motion.raiseAt(s,.35,2.9,'droid'),elevation:Motion.elevation(ground,dx-Math.sin(ground)*13*view.scale,dy),kick:Motion.kickAt(s-SHOT,'droid')}
  }
  // Le héros se baisse un peu quand le tir passe.
  const duck=Math.sin(Math.PI*ease((t-.52)/.24));return duck>0&&t<.9?{hit:{lean:.5*duck,back:0,lift:0}}:null
 }
 const carry={gun:{main:[-3,13.4,4.6],dir:[.74,-.55,.38]},staff:{main:[-2.6,12.8,5.3],dir:[.78,.4,.46]}};
 // Course : les jambes de la marche d'exploration sous la garde de combat ; l'arme se lève au freinage.
 function pose(p,u,view,slot,home,{x,y,size,ground}){
  const {opening,now}=view;if(opening.special!==RUN||slot.bot)return;
  const u1=runProgress(slot,opening.t),run=1-ease((u1-.86)/.24),armed=1-ease((u1-.8)/.5);home.run??=Gait.create();
  const g=Gait.update(home.run,{x,y,scale:size,heading:ground,moving:u1>0&&u1<.97,time:now/1000});
  const hold=carry[p.weapon]??carry.gun;for(const k of ['main','dir'])p[k]=Rig.blend(p[k],hold[k],armed);
  if(run<=0)return;
  for(const k of ['L','R']){
   const own=p.mirror?(k==='L'?'R':'L'):k,f=p.feet[k],s=g.feet[own],way=p.mirror?-1:1;
   Object.assign(f,{x:mix(f.x,way*s.x,run),y:mix(f.y,s.y,run)+(run<1?.9*Math.sin(Math.PI*run):0),z:mix(f.z,s.z,run),yaw:mix(f.yaw,way*s.yaw,run),pitch:mix(f.pitch||0,s.pitch||0,run)})
  }
  p.lean+=.17*run;p.nod-=.08*run;p.chestYaw+=g.chestYaw*run*(p.mirror?-1:1);p.hipYaw=mix(p.hipYaw,g.hipYaw*(p.mirror?-1:1),run);
  p.hip=[p.hip[0],mix(Rig.tall(p),Math.max(-.2,g.hip[1]),run),p.hip[2]+.3*run];Rig.peel(p,p.feet)
 }
 // ---- Effets dans la scène, sous la même caméra que les personnages
 function world(view){
  const {opening:{special,t},poses}=view;
  if(special===RUN)for(const p of Object.values(poses)){
   if(p.bot)continue;const u=(runProgress(p,t)-.72)/.55;if(u<=0||u>=1)continue;
   for(let i=0;i<9;i++){const r=(1.2+i%3*.8+4*u)*p.size;c.globalAlpha=.3*(1-u);c.fillStyle=i%2?'#c9a592':'#a98778';c.beginPath();c.ellipse(p.x+(i-2)*2.6*p.size*(.4+u),p.y-u*(2+i%4)*p.size,r,r*.6,0,0,7);c.fill()}c.globalAlpha=1
  }
  if(special!==WARNING)return;
  const e=boltAt(t),path=boltPath(view);if(e<0||e>2.4||!path)return;
  const {x,y,X,Y,s}=path,at=q=>[x+(X-x)*q,y+(Y-y)*q],[bx,by]=at(e),[tx,ty]=at(Math.max(0,e-.34)),near=1+1.1*Math.sin(Math.PI*sat(e/1.3));
  const age=(t*LENGTH[WARNING]/1000-SHOT)/.16;if(age<1)BattleStage.light(c,x,y,13*s,'255,80,35',.8*(1-age));
  // Ondes laissées derrière le tir pendant le ralenti.
  for(let i=1;i<5;i++){const q=e-i*.045;if(q<.02)continue;const [ox,oy]=at(q);c.globalAlpha=.3*(1-i/5);c.strokeStyle='#ffd2b0';c.lineWidth=.35*s;c.beginPath();c.ellipse(ox,oy,(.6+.5*i)*s*near,(1.4+.9*i)*s*near,Math.atan2(Y-y,X-x),0,7);c.stroke()}c.globalAlpha=1;
  BattleStage.light(c,bx,by,9*s*near,'255,68,31',.6);beam(tx,ty,bx,by,'#ff5333',s*.5*near);beam(tx,ty,bx,by,'#fffbea',s*.2*near)
 }
 // ---- Effets sur l'écran entier, caméra retirée
 function screen(view,cams){
  const {opening,w,h,poses}=view,{special,t}=opening;
  const bars=size=>{c.fillStyle='#000';c.fillRect(0,0,w,size);c.fillRect(0,h-size,w,size+2)};
  if(special===SPLIT){
   const alpha=(1-opening.join)*ease(t/.13);if(alpha<=.01)return;
   const [[ax,ay],[bx,by]]=opening.edge;c.save();c.globalAlpha=alpha;c.lineCap='butt';
   for(const [color,width] of [['#05070f',9],['#8ff4ff',3.4],['#ffffff',1.2]]){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(ax+(ax-bx)*.05,ay+(ay-by)*.05);c.lineTo(bx+(bx-ax)*.05,by+(by-ay)*.05);c.stroke()}c.restore()
  }
  if(special===SKY&&t<.5)for(let i=0;i<7;i++){
   // Nuages traversés au début de la descente.
   const u=(t-.03-i*.045)/.2;if(u<=0||u>=1)continue;const x=w*((i*.37+.15)%1),y=h*(1.2-1.5*u),r=w*(.3+.08*(i%3)),mist=c.createRadialGradient(x,y,0,x,y,r);
   mist.addColorStop(0,'rgba(236,205,222,'+.42*Math.sin(Math.PI*u)+')');mist.addColorStop(1,'rgba(236,205,222,0)');c.fillStyle=mist;c.fillRect(x-r,y-r,2*r,2*r)
  }
  if(special===SKY||special===WARNING)bars(.075*h*ease(t/.08)*(1-ease((t-.78)/.16)));
  if(special===WAKE){
   const dark=.86*(1-ease((t-.64)/.24));if(dark>.005){c.fillStyle='rgba(5,4,16,'+dark+')';c.fillRect(0,0,w,h+2)}
   const droids=Object.values(poses).filter(p=>p.bot);
   droids.forEach((p,i)=>{
    const on=ease((t-.12-i*.36/droids.length)/.06),off=1-ease((t-.8)/.12),rig=Rig.solve(p.pose),cam=cams[0];if(on<=0||off<=0)return;
    for(const a of [-1,1]){
     const spot=rig.head([a*3.15,28.4,2.1]),depth=spot[2]*Math.cos(p.heading)-spot[0]*Math.sin(p.heading),[X,Y]=Rig.screen(spot,p.heading),[hx]=Rig.screen(rig.head([0,28.4,2.1]),p.heading);
     // L'œil caché par la tête ne brille pas.
     const mid=rig.head([0,28.4,2.1]);if(depth<mid[2]*Math.cos(p.heading)-mid[0]*Math.sin(p.heading)-.2)continue;
     const x=(p.x+X*p.size)*cam.zoom+cam.x,y=(p.y+Y*p.size)*cam.zoom+cam.y,s=p.size*cam.zoom;
     BattleStage.light(c,x,y,(8+6*(1-on))*s,'255,60,30',.75*on*off);c.globalAlpha=on*off;c.fillStyle='#ffd9b0';c.beginPath();c.ellipse(x,y,.8*s,1*s,0,0,7);c.fill();c.globalAlpha=1
    }
   })
  }
  if(special===EYE)droidSight(view,cams[0])
 }
 // Viseur du droïde : teinte rouge, cadre, cible qui passe d'un personnage à l'autre, puis écran qui s'éteint.
 function droidSight({opening:{t},w,h,poses},cam){
  if(t<.74){
   c.save();c.globalCompositeOperation='multiply';c.fillStyle='#ff6a55';c.fillRect(0,0,w,h+2);c.restore();
   const edge=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.35,w/2,h/2,Math.hypot(w,h)*.56);edge.addColorStop(0,'rgba(30,0,0,0)');edge.addColorStop(1,'rgba(30,0,0,.85)');c.fillStyle=edge;c.fillRect(0,0,w,h+2);
   c.fillStyle='rgba(60,0,0,.16)';for(let y=0;y<h;y+=6)c.fillRect(0,y,w,2);
   c.fillStyle='rgba(255,150,120,.1)';c.fillRect(0,((t*1.7)%1)*h,w,10);
   const allies=Object.values(poses).filter(p=>!p.bot).sort((a,b)=>a.x-b.x),pace=sat((t-.08)/.5)*allies.length,i=Math.min(allies.length-1,Math.floor(pace)),slide=ease((pace-i)/.35),last=allies[Math.max(0,i-1)],next=allies[i];
   const at=p=>[p.x*cam.zoom+cam.x,(p.y-17*p.size)*cam.zoom+cam.y,p.size*cam.zoom],a=i?at(last):[w/2,h*.42,next.size*cam.zoom*1.6],[x,y,s]=at(next).map((v,k)=>mix(a[k],v,slide)),lock=slide>=1?ease((pace-i-.35)/.25):0;
   c.save();c.strokeStyle='#ffb09a';c.lineWidth=2;c.beginPath();const m=14,len=26;
   for(const [X,Y,q,r] of [[m,m,1,1],[w-m,m,-1,1],[m,h-m,1,-1],[w-m,h-m,-1,-1]]){c.moveTo(X+q*len,Y);c.lineTo(X,Y);c.lineTo(X,Y+r*len)}c.stroke();
   const bx=mix(17,11,lock)*s,by=mix(25,20,lock)*s;c.strokeStyle=lock>.5?'#ffffff':'#ff9a80';c.lineWidth=2.4;c.beginPath();
   for(const q of [-1,1])for(const r of [-1,1]){c.moveTo(x+q*bx*.55,y+r*by);c.lineTo(x+q*bx,y+r*by);c.lineTo(x+q*bx,y+r*by*.65)}c.stroke();
   c.lineWidth=1;c.globalAlpha=.5;c.beginPath();c.moveTo(0,y);c.lineTo(x-bx,y);c.moveTo(x+bx,y);c.lineTo(w,y);c.stroke();c.restore();
   const [pen,density]=gameView.ink(c);pen.save();pen.setTransform(density,0,0,density,0,0);pen.globalAlpha=1-ease((t-.69)/.04);pen.shadowBlur=0;pen.fillStyle='#ffd0c2';pen.font="600 15px 'Barlow Condensed',system-ui,sans-serif";pen.textAlign='left';
   pen.fillText('UNITÉ B1 — ANALYSE',m+10,m+20);pen.fillText('CIBLES : '+Math.min(allies.length,Math.floor(pace+(pace>=allies.length?0:lock>.5?1:0)))+' / '+allies.length,m+10,m+38);
   if(lock>.3){pen.textAlign='center';pen.fillText('VERROUILLÉE',Math.max(50,Math.min(w-50,x)),Math.min(h-20,y+by+18))}pen.restore()
  }
  // Paupière mécanique : fermeture, coupe, ouverture.
  const shut=t<.74?ease((t-.69)/.05):1-ease((t-.74)/.07);if(shut>0){c.fillStyle='#050208';c.fillRect(0,0,w,h*.5*shut);c.fillRect(0,h-h*.5*shut,w,h*.5*shut+2)}
 }
 return {LENGTH,RUN,SPLIT,EYE,WAKE,SKY,WARNING,camera,motion,pose,world,screen,boltAt}
})();
