// Orthographic stage. Keep the HUD and hit testing in screen space.
const BattleStage=(()=>{
 const art=new Image();art.src='port.webp';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const sat=x=>Math.min(1,Math.max(0,x));
 function ease(x){x=sat(x);return x*x*(3-2*x)}
 const mix=(a,b,t)=>a+(b-a)*t;
 let far,near;
 function layer(reverse){
  const out=document.createElement('canvas');
  out.width=800;out.height=1066;
  const g=out.getContext('2d');
  // A reduced-resolution pass keeps the depth effect on mobile without canvas filters.
  const small=document.createElement('canvas');
  small.width=reverse?150:118;small.height=Math.round(small.width*out.height/out.width);
  small.getContext('2d').drawImage(art,0,0,small.width,small.height);
  g.filter=reverse?'blur(7px)':'blur(8px) saturate(135%)';
  g.drawImage(small,-10,-12,820,1090);g.filter='none';
  const fade=g.createLinearGradient(0,0,0,out.height);
  fade.addColorStop(reverse?.84:.266,reverse?'transparent':'black');
  fade.addColorStop(reverse?.98:.435,reverse?'black':'transparent');
  g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,out.width,out.height);
  return out
 }
 function light(g,x,y,r,rgb,intensity){
  if(intensity<=0)return;
  g.save();g.globalCompositeOperation='lighter';
  const glow=g.createRadialGradient(x,y,0,x,y,r);
  glow.addColorStop(0,'rgba('+rgb+','+intensity+')');
  glow.addColorStop(.38,'rgba('+rgb+','+intensity*.36+')');
  glow.addColorStop(1,'rgba('+rgb+',0)');
  g.fillStyle=glow;g.fillRect(x-r,y-r,2*r,2*r);g.restore()
 }
 function camera(w,h,a,t,poses){
  if(!a||reduced.matches)return {zoom:1,x:0,y:0};
  const source=poses[a.actorId],target=poses[a.targetId];
  const burst=a.action==='burst',self=a.actorId===a.targetId;
  const first=a.shots?.[0]??(burst?.34:.46);
  const arrival=a.impacts?.[0]??a.impactAt;
  const follow=a.take===1?ease((t-first)/.055):ease((t-first+.07)/(arrival-first+.075));
  const weight=ease(t/.245)*(1-ease((t-.755)/.245));
  const kick=(a.hit||a.coverHit)?Math.max(0,...(a.impacts||[a.impactAt]).map(at=>
   t<at?0:(at===a.impactAt?1:.5)*Math.exp(-36*(t-at)))):0;
  const take=a.take||0;
  const power=self?.29:burst?.67:source.bot?.44:.53;
  const cross=Math.sin(follow*Math.PI);
  const lens=take===1?1.52:take===2?.32:1;
  const z=weight*(power*lens*(1-(take===0?.45:.2)*cross)+.09*kick);
  const drift=take===0?0:(take===1?1:-1)*.075*weight*(.4+cross);
  const x=mix(source.x,target.x,follow)-(target.chest-source.chest)*drift;
  const y=mix(source.chest,target.chest,follow)+(target.x-source.x)*drift;
  // Keep the focus inside the frame even on very tall screens.
  const pan=(pos,len,offset)=>Math.min(len*z,Math.max(0,pos*z+(pos-len*.5)*weight*.32+offset));
  const shake=kick*w*(a.action==='staff_heavy'?.028:a.action==='staff_strike'?.012:.012);
  return {zoom:1+z,x:-pan(x,w,shake*Math.sin(t*215)),y:-pan(y,h,shake*Math.cos(t*173))}
 }
 // Shallow orbit around the formation, followed by a pull-back into gameplay.
 // The skyline is a backdrop, not part of the rotating ground plane.
 // Mirror a clean section of the landing pad so the floor extends past every edge.
 let paving,plane,groundTile,panorama;
 function drawOrbit(g,w,h,cam){
  if(!paving){
   const tile=document.createElement('canvas');
   tile.width=1024;tile.height=720;
   const pen=tile.getContext('2d');
   for(const i of [1,-1])for(const j of [1,-1]){
    pen.setTransform(i,0,0,j,512,360);
    pen.drawImage(art,.18*art.naturalWidth,.46*art.naturalHeight,
     .64*art.naturalWidth,.34*art.naturalHeight,0,0,512,360)
   }
   plane=document.createElement('canvas');plane.width=800;plane.height=768;
   groundTile=tile;paving=plane.getContext('2d').createPattern(tile,'repeat')
  }
  if(cam.street)return drawStreet(g,w,h,cam);
  const p=plane.getContext('2d'),{matrix,blend,angle}=cam;
  p.save();p.clearRect(0,0,800,768);p.scale(800,768);
  p.transform(...matrix);p.translate(.18,.46);p.scale(.64/512,.34/360);
  p.fillStyle=paving;p.fillRect(-2400,-2400,4800,4800);p.restore();
  const mask=p.createLinearGradient(0,0,0,768);
  mask.addColorStop(.355,'transparent');mask.addColorStop(.47,'black');
  p.save();p.globalCompositeOperation='destination-in';p.fillStyle=mask;p.fillRect(0,0,800,768);p.restore();
  g.save();g.globalAlpha=blend;
  const drift=.06*Math.sin(angle);
  g.drawImage(far,w*(drift-.07),0,1.14*w,h);
  g.drawImage(plane,0,0,w,h);g.restore()
 }
 function drawStreet(g,w,h,cam){
  panorama??=(()=>{const out=document.createElement('canvas');out.width=2048;out.height=480;
   const p=out.getContext('2d');
   for(const flip of [1,-1]){p.setTransform(flip,0,0,1,1024,0);
    p.drawImage(art,0,0,art.naturalWidth,art.naturalHeight*.43,0,0,1024,480)}
   return out})();
  g.save();g.globalAlpha=cam.blend;
  const span=w*3.5,offset=((cam.angle/(2*Math.PI)+2.14)%1)*span;
  for(const x of [offset-span,offset])g.drawImage(panorama,x,0,span,h*.49);
  const horizon=.40;
  g.fillStyle='#704c66';g.fillRect(0,h*horizon,w,h*(1-horizon));
  // Map horizontal texture strips through the same perspective as the actors.
  const pen=plane.getContext('2d');pen.clearRect(0,0,800,768);
  const cs=Math.cos(cam.angle),sn=Math.sin(cam.angle);
  for(let row=312;row<768;row+=3){
   const ratio=((row+1.5)/768-horizon)/.28,z=(1-1/ratio)/.78;
   const unit=800*.94*ratio;
   const worldX=cam.cx-z*sn,worldY=cam.cy+z*cs/1.94;
   pen.save();pen.beginPath();pen.rect(0,row,800,3);pen.clip();
   // Texture plane in world units, with the local tangent across this scanline.
   pen.transform(unit*cs/800,-unit*sn/800,unit*sn*1.94/768,unit*cs*1.94/768,
    400-unit*(worldX*cs+worldY*1.94*sn),
    row-unit*(-worldX*sn+worldY*1.94*cs));
   pen.fillStyle=paving;pen.fillRect(-24000,-24000,48000,48000);pen.restore()
  }
  g.drawImage(plane,0,0,w,h);
  const haze=g.createLinearGradient(0,h*.36,0,h*.55);
  haze.addColorStop(0,'#bf819c00');haze.addColorStop(.4,'#c286a4bb');haze.addColorStop(1,'#bf819c00');
  g.fillStyle=haze;g.fillRect(0,h*.36,w,h*.2);g.restore()
 }
 function orbit(t,w,h,allies,take,slots){
  const mean=k=>allies.reduce((sum,u)=>sum+u[k],0)/allies.length;
  const cx=mean('laneX'),cy=mean('laneY');
  const blend=ease(t/.12)*ease((1-t)/.12);
  const progress=sat((t-.05)/.90);
  const turn=.58*progress+.42*ease(progress);
  let angle=(take===1||take===4?-1:1)*2*Math.PI*turn;
  let zoom=1;
  if(take===5){
   // Track one sector at a time, slowing near each surrounding opponent.
   const count=Object.keys(slots).length-allies.length;
   const phase=progress*2*Math.PI;
   angle=phase-.68*Math.sin(phase*count)/count;
   zoom+=blend*(.015+.045*Math.cos(phase*count)**2)
  }else if(take===6){
   // Reverse dolly from behind the nearest opponent to the full circle.
   angle=-2*Math.PI*ease(progress);
   zoom+=blend*.82*(1-ease((t-.18)/.55))
  }else if(take===7){
   // Two opposing arcs meet on the central party.
   angle=2.45*(ease(t/.28)-2*ease((t-.28)/.44)+ease((t-.72)/.28));
   zoom+=blend*.54*Math.sin(Math.PI*t)**4
  }else if(take===8){
   // Line formations: sweep from the allies' shoulder to the opposite flank.
   angle=1.04*blend*(1-2*ease((t-.19)/.56));
   zoom+=blend*.39*Math.cos(Math.PI*t)**2
  }
  const cos=Math.cos(angle),sin=Math.sin(angle);
  if(take>=3){
   const base=combatScale(w,h,slots);
   const project=({laneX:u,laneY:v})=>{
    const dx=u-cx,dz=(v-cy)*1.94,z=dz*cos-dx*sin;
    const ratio=1/(1-z*.78);
    return {x:w*mix(u,.5+(dx*cos+dz*sin)*.94*ratio,blend),
     y:h*mix(v,.68+.28*(ratio-1),blend),
     viewSize:mix(base,Math.min(w*.009,h*.0075)*ratio,blend)}
   };
   return {x:w*.5*(1-zoom),y:h*.56*(1-zoom),yaw:0,zoom,project,take,t,angle,blend,cx,cy,street:true}
  }
  const depth=1.94,scale=1-blend*(take===2?.095:.04);
  const a=cos*scale,b=-sin*scale/depth,c=sin*depth*scale,d=cos*scale;
  const x=mix(cx,.5,blend)-a*cx-c*cy,y=mix(cy,.61,blend)-b*cx-d*cy;
  const project=({laneX:u,laneY:v})=>({x:w*(a*u+c*v+x),y:h*(b*u+d*v+y)});
  return {x:0,y:0,yaw:0,zoom:1,project,take,t,angle,blend,matrix:[a,b,c,d,x,y]}
 }
 function opening(w,h,t,slots,take=0){
  const units=Object.values(slots);
  const allies=units.filter(u=>!u.bot),enemies=units.filter(u=>u.bot);
  if(units[0].ring??enemies.length>2)return orbit(t,w,h,allies,take,slots);
  if(take===6)return orbit(t,w,h,[{laneX:.5,laneY:.651}],8,slots);
  if(take===4||take===5){
   const size=combatScale(w,h,slots);
   const settle=1-ease((t-.68)/.24);
   const rank=(side,f)=>{
    const row=[...side].sort((a,b)=>a.laneY-b.laneY);
    const a=row[0],b=row[row.length-1];
    return {x:w*mix(a.laneX,b.laneX,f),y:h*mix(a.laneY,b.laneY,f)-17*size}
   };
   let focus,gain;
   if(take===4){
    // Track down one rank, cut and travel up the opposite rank.
    const first=t<.37,f=ease((first?t:t-.37)/.35);
    focus=rank(first?allies:enemies,first?f:1-f);
    gain=Math.min(2.85,.68*h/(38*size))*(1-.18*f)
   }else{
    // Rise from boots to face, pull wide, then push toward the opposing leader.
    const a=rank(enemies,1),b=rank(allies,0),cross=ease((t-.26)/.34);
    focus={x:mix(a.x,b.x,cross),y:mix(a.y+size*(15-22*ease(t/.26)),b.y,cross)};
    gain=mix(Math.min(3.7,.92*h/(36*size)),2.05,cross)*(1-.55*Math.sin(Math.PI*cross))
   }
   const zoom=1+Math.max(0,gain-1)*settle;
   const pan=(coord,extent)=>Math.min(0,Math.max(extent*(1-zoom),extent*.5-coord*zoom));
   return {x:pan(focus.x,w),y:pan(focus.y,h),zoom,yaw:0,take,t,
    project:u=>({x:u.laneX*w,y:u.laneY*h})}
  }
  if(take===3){
   const subject=t<.30?allies[0]:enemies[0],pull=1-ease((t-.58)/.22);
   const size=combatScale(w,h,slots),zoom=1+pull*(Math.max(1,Math.min(3.2,.72*h/(40*size)))-1);
   const pan=(coord,extent)=>-Math.max(0,Math.min(extent*(zoom-1),coord*zoom-extent*.5));
   return {x:pan(subject.laneX*w,w),y:pan(subject.laneY*h-20*size,h),zoom,yaw:0,take,t,
    project:u=>({x:u.laneX*w,y:u.laneY*h})}
  }
  const duel=allies.length===1&&enemies.length===1;
  const sweep=ease(t/.79),settle=1-ease((t-.69)/.31);
  const arc=Math.PI*sweep;
  let yaw,zoom,focusX,focusY;
  if(!duel){
   // Frame each side from its full silhouette, including the rear row.
   const size=combatScale(w,h,slots);
   function group(side){
    const xs=side.map(u=>u.laneX),ys=side.map(u=>u.laneY);
    const top=Math.min(...ys)-43*size/h,bottom=Math.max(...ys)+5*size/h;
    const left=Math.min(...xs)-23*size/w,right=Math.max(...xs)+23*size/w;
    return {x:(left+right)/2,y:(top+bottom)/2,
     gain:Math.max(0,Math.min(.73,.76/(bottom-top)-1,.9/(right-left)-1))}
   }
   const first=group(allies),second=group(enemies);
   const path=take===1?(t<.36?1:0):ease((t-.19)/.39);
   yaw=0;
   focusX=mix(first.x,second.x,path);
   focusY=mix(first.y,second.y,path)-.035;
   const gain=mix(first.gain,second.gain,path);
   zoom=1+gain*settle*(take===1?.8+.2*ease((t<.36?t:t-.36)/.33):1-.91*Math.sin(path*Math.PI))
  }else{
   const start=allies[0],end=enemies[0];
   focusX=mix(start.laneX,end.laneX,sweep);
   focusY=mix(start.laneY,end.laneY,sweep)-.108-.12*Math.sin(arc);
   yaw=settle*.18*Math.cos(arc);
   zoom=1+settle*(.47+.52*Math.cos(arc)**2);
   if(take===1){
    const reverse=t>=.36,subject=reverse?start:end;
    focusX=subject.laneX;focusY=subject.laneY-.14;
    yaw=(reverse?-.075:.075)*settle;
    zoom=1+settle*(1.04+.48*ease((reverse?t-.36:t)/.34))
   }
  }
  if(take===2){
   yaw=0;focusX=.5;focusY=.55;
   zoom=1+(duel?.14:.06)*settle*ease(t/.65)
  }
  // Bound the viewport in board space, including its rotated corners.
  const cs=Math.cos(yaw),sn=Math.sin(yaw);
  const halfX=(cs+1.45*Math.abs(sn))/(2*zoom),halfY=(cs+Math.abs(sn)/1.45)/(2*zoom);
  const focus=project({laneX:Math.max(halfX,Math.min(1-halfX,focusX)),
                       laneY:Math.max(halfY,Math.min(1-halfY,focusY))});
  const x=w/2-zoom*focus.x,y=h/2-zoom*focus.y;
  function project(slot){
   const dx=slot.laneX-.5,dz=(slot.laneY-.63)*1.45;
   const sin=Math.sin(yaw),cos=Math.cos(yaw);
   return {x:w*(.5+dx*cos+dz*sin),y:h*(.63+(dz*cos-dx*sin)/1.45)}
  }
  return {x,y,yaw,zoom,project,take,t}
 }
 function begin(g,w,h,now,a,t,poses,opening){
  const cam=opening||camera(w,h,a,t,poses);
  g.save();g.translate(cam.x,cam.y);g.scale(cam.zoom,cam.zoom);
  g.save();
  if(opening){
   const cs=Math.cos(cam.yaw),sn=Math.sin(cam.yaw);
   g.translate(.5*w,.63*h);
   g.transform(cs,-sn*h/(1.45*w),sn*1.45*w/h,cs,0,0);
   g.translate(-.5*w,-.63*h)
  }
  if(art.naturalWidth){
   far??=layer(false);near??=layer(true);
   g.drawImage(art,0,0,w,h);
   const shift=(cam.x+(cam.zoom-1)*w/2)*.12;
   g.drawImage(far,-w*.025-shift,0,w*1.05,h);
   g.drawImage(near,-w*.03+shift,0,w*1.06,h);
   if(cam.blend)drawOrbit(g,w,h,cam)
  }
  const sky=g.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#16133570');sky.addColorStop(.29,'#ffb56627');
  sky.addColorStop(.51,'#3b185018');sky.addColorStop(.85,'#0e133b45');sky.addColorStop(1,'#03081b9c');
  g.fillStyle=sky;g.fillRect(0,0,w,h);
  const clock=reduced.matches?0:now;
  light(g,w*.7,h*.226,w*.34,'255,111,39',.35+.035*Math.sin(clock/370));
  light(g,w*.15,h*.32,w*.22,'91,139,255',.24);
  light(g,w*.45,h*.64,w*.38,'255,140,68',.11);
  // Soft atmospheric halos around the skyline and reflected light on the ground.
  light(g,w*.70,h*.235,w*.26,'255,163,88',.16);
  light(g,w*.18,h*.39,w*.10,'255,188,104',.12);
  light(g,w*.84,h*.40,w*.09,'255,172,83',.12);
  light(g,w*.70,h*.72,w*.23,'255,125,94',.045);
  for(let n=0;n<38;n++){
   const v=((n*.731+clock*(.000021+n%4*.000005))%1);
   const x=w*((n*.618+.04*Math.sin(v*6+n)+1)%1),y=h*(.96-.82*v);
   g.globalAlpha=Math.sin(v*Math.PI)*(.5+.32*Math.sin(n+clock/410));
   g.fillStyle=n%5?'#ffcd72':'#fff4d8';
   const r=w*(.001+n%3*.00062);g.fillRect(x,y,r,r*1.5)
  }
  g.restore();
  if(opening?.take===2||a?.take===2){
   const f=opening?.t??t;
   g.save();g.globalAlpha=ease(f/.12)*(1-ease((f-.72)/.25));
   g.fillStyle='#00243e55';g.fillRect(0,0,w,h);
   g.strokeStyle='#67e7ff29';g.lineWidth=1;g.beginPath();
   for(let i=0;i<20;i++){
    g.moveTo(w*i/20,0);g.lineTo(w*i/20,h);
    g.moveTo(0,h*i/20);g.lineTo(w,h*i/20)
   }
   g.stroke();g.fillStyle='#80faff99';g.fillRect(0,h*f, w,2);
   for(const [id,v] of Object.entries(poses)){
    if(a&&id!==a.targetId)continue;
    g.strokeStyle=v.bot?'#ff957c':'#84efff';g.lineWidth=2;
    const r=v.size*(14+6*(1-ease(f/.38)));
    for(const i of [-1,1])for(const j of [-1,1]){
     const x=v.x+i*r,y=v.chest+j*r;
     g.beginPath();g.moveTo(x-i*r*.35,y);g.lineTo(x,y);g.lineTo(x,y-j*r*.35);g.stroke()
    }
   }
   g.restore()
  }
  if(a){
   const u=poses[a.actorId],v=poses[a.targetId];
   const pulse=1-ease(Math.abs(t-a.impactAt)/.21);
   const support=a.action==='heal'||a.action==='medpack'||a.action==='shield';
   if(a.action==='shield'){
    g.save();g.globalAlpha=Math.sin(t*Math.PI);
    g.strokeStyle='#80dfff';g.fillStyle='#449fff42';g.lineWidth=2;
    for(const scale of [1,.84]){
     g.beginPath();
     for(let i=0;i<=6;i++){
      const angle=Math.PI*i/3,r=scale*v.size*ease(t/.43);
      g.lineTo(v.x+17*r*Math.sin(angle),v.chest+24*r*Math.cos(angle))
     }
     g.fill();g.stroke()
    }
    g.restore()
   }else if(support){
    light(g,v.x,v.chest,25*v.size,'57,245,202',pulse*.6);
    for(let i=0;i<3;i++){
     const phase=sat((t-.16-i*.07)/.55);
     g.strokeStyle='rgba(137,255,234,'+Math.sin(phase*Math.PI)*.82+')';
     g.lineWidth=1.6;g.beginPath();g.ellipse(v.x,v.y-phase*32*v.size,12*v.size,3*v.size,0,0,Math.PI*2);g.stroke()
    }
   }else if(a.hit&&!a.action?.startsWith('staff_')){
    for(const at of a.impacts)if(t>=at&&t<at+.07)
     light(g,v.x,v.chest,21*v.size,'255,109,42',.58*(1-ease((t-at)/.07)))
   }
   const firstShot=a.shots?.[0]??.46;
   if(a.hit!==null&&!a.action?.startsWith('staff_'))light(g,u.x,u.chest,23*u.size,u.bot?'255,71,24':'41,203,255',.32*(1-ease(Math.abs(t-firstShot)/.15)))
  }
 }
 function end(g,w,h){
  g.restore();g.save();
  const vignette=g.createRadialGradient(w*.5,h*.53,0,w*.5,h*.53,Math.hypot(w,h)*.54);
  vignette.addColorStop(0,'transparent');vignette.addColorStop(.48,'#08062005');vignette.addColorStop(1,'#04051bd9');
  g.fillStyle=vignette;g.fillRect(0,0,w,h);g.restore()
 }
 return {begin,end,light,camera,opening}
})();
