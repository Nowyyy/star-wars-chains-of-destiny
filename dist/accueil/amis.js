/* Le héros et Aurek assis de dos sur le muret du menu principal. Volumes et coiffures : reserve/menu-principal/Assis.mjs. */
const SeatedFriends=(()=>{
 'use strict';
 const W=368,H=364,UNIT=11,GROUND=343,SEAT=10.3,depth=new Float32Array(W*H),screens=new Map();
 const mix=(a,b,t)=>a+(b-a)*t,blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
 // Orientation du corps, en radians : chacun est tourné d'un rien vers l'autre.
 const FACING={0:.26,8:-.23};
 /* p : yaw (regard vers la droite de l'écran), pitch (vers le haut), roll, breath, lean, sway, shrug, wind, gust,
    prop (redressé, en appui sur les mains), point et aim (bras levé vers un point), legs (balancement). */
 function draw(id,p,scale=1){
  if(!screens.has(id)){const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const pen=canvas.getContext('2d');screens.set(id,{canvas,pen,img:pen.createImageData(W,H)});const s=screens.get(id);s.paint=new Uint32Array(s.img.data.buffer)}
  const mesh=!!globalThis.Mesh?.begin();
  const {canvas,pen,img,paint}=screens.get(id),pixels=img.data,aurek=id===8;
  if(!mesh){paint.fill(0);depth.fill(-999)}
  const angle=Math.PI-FACING[id],yaw=Math.sin(angle),front=Math.cos(angle),cp=Math.cos(.115),sp=Math.sin(.115);
  const scan=FACING[id]-p.yaw,spin=Math.sin(scan),cs=Math.cos(scan),tilt=Math.sin(-p.pitch),ctilt=Math.cos(p.pitch),cr=Math.cos(p.roll),sr=Math.sin(p.roll);
  const sway=Math.sin(p.sway),csway=Math.cos(p.sway);
  let head=false;
  function project(x,y,z){
   const upper=Math.max(0,Math.min(1,(y-11)/6));
   if(head){
    const Y=y-23,f=Y*tilt+z*ctilt,up=Y*ctilt-z*tilt,X=x*cs+f*spin;
    y=23+up*cr+X*sr;z=f*cs-x*spin;x=X*cr-up*sr
   }
   // Le buste penche et se balance autour du bassin.
   const lift=y-11;x=mix(x,x*csway-lift*sway,upper);y=mix(y,11+lift*csway+x*sway,upper);
   z+=upper*p.lean*(1+Math.max(0,y-17)*.045);y+=upper*(p.breath+.75*p.prop);
   // Assis : ce qui touche le muret s'y aplatit.
   if(!head&&y<SEAT)y=SEAT+(y-SEAT)*.06;
   const d=z*front-x*yaw;
   return [W/2+UNIT*(x*front+z*yaw),GROUND-UNIT*((y-8)*cp-d*sp),y*sp+d*cp]
  }
  function triangle(a,b,d,col){
   const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=d[0]-a[0],v=d[1]-a[1],w=d[2]-a[2],det=x*v-y*u;
   if(Math.abs(det)<.001)return;
   const nx=y*w-z*v,ny=z*u-x*w,len=Math.hypot(nx,ny,det)*Math.sign(det);
   let X=nx/len*UNIT,Y=ny/len*UNIT,Z=det/len;const n=Math.hypot(X,Y,Z);X/=n;Y/=n;Z/=n;
   // Lumière du couchant, de dos et de la gauche.
   const light=Math.max(0,-.52*X-.9*Y+.12*Z),rim=Math.max(0,-.55*X-.92*Y-.4*Z)**4,f=.64+light*.61;
   const r=(col>>16)*f+rim*175+7,g=((col>>8)&255)*(f-.11)+rim*91+2,bl=(col&255)*(.7+light*.26)+10+rim*38;
   if(mesh){Mesh.tri(a,b,d,r,g,bl);return}
   const color=(-16777216|(Math.min(255,bl+.5)<<16)|(Math.min(255,g+.5)<<8)|Math.min(255,r+.5))>>>0;
   const ax=a[0],ay=a[1],bx=b[0],by=b[1],dx=d[0],dy=d[1],az=a[2],low=Math.min(ax,bx,dx),far=Math.max(ax,bx,dx);
   const top=Math.max(0,Math.ceil(Math.min(ay,by,dy))),bottom=Math.min(H-1,Math.max(ay,by,dy)),left=Math.max(0,Math.ceil(low)),right=Math.min(W-1,far);
   // Poids des sommets calculés par addition d'un pixel au suivant.
   const inv=1/det,lx=v*inv,mx=-y*inv,sx=lx+mx,hx=lx*z+mx*w,E=-.00001;
   for(let j=top;j<=bottom;j++){
    const ry=j-ay,l=((left-ax)*v-ry*u)*inv,m=(ry*x-(left-ax)*y)*inv,s=l+m;
    // Portion de la ligne à l'intérieur du triangle.
    let from=0,to=right-left;
    if(lx>0)from=Math.max(from,(E-l)/lx);else if(lx<0)to=Math.min(to,(E-l)/lx);else if(l<E)continue;
    if(mx>0)from=Math.max(from,(E-m)/mx);else if(mx<0)to=Math.min(to,(E-m)/mx);else if(m<E)continue;
    if(sx>0)to=Math.min(to,(1.00001-s)/sx);else if(sx<0)from=Math.max(from,(1.00001-s)/sx);else if(s>1.00001)continue;
    from=Math.ceil(from);
    for(let n=from,k=j*W+left+from,h=az+l*z+m*w+hx*from;n<=to;n++,k++,h+=hx)if(h>depth[k]){depth[k]=h;paint[k]=color}
   }
  }
  function solid(x,y,z,a,b,d,color,shape=0,tip=0,roll=0){
   let prev;const n=shape===2?4:12,levels=shape===0?8:3,ct=Math.cos(tip),st=Math.sin(tip),c=Math.cos(roll),s=Math.sin(roll);
   for(let j=0;j<=levels;j++){
    const phi=Math.PI*(j/levels-.5),h=shape?[-1,-1,1,1][j]:Math.sin(phi),r=shape?(j===0||j===3?0:shape===2?Math.SQRT2:1):Math.cos(phi),ring=[];
    for(let i=0;i<n;i++){const t=(i+(shape===2?.5:0))*Math.PI*2/n,X=a*r*Math.cos(t),Y=b*h,Z=d*r*Math.sin(t),yy=Y*ct-Z*st;ring.push(project(x+X*c-yy*s,y+yy*c+X*s,z+Z*ct+Y*st))}
    if(prev)for(let i=0;i<n;i++){const k=(i+1)%n;triangle(prev[i],prev[k],ring[k],color);triangle(prev[i],ring[k],ring[i],color)}
    prev=ring
   }
  }
  const e=solid,B=(...q)=>solid(...q,2),C=(...q)=>solid(...q,1);
  // Membre arrondi entre deux articulations.
  function limb(a,b,r,color,over=.9){
   const v=b.map((n,i)=>n-a[i]),len=Math.hypot(...v)||1,d=v.map(n=>n/len),flat=Math.hypot(d[0],d[2]),u=flat>.01?[d[2]/flat,0,-d[0]/flat]:[1,0,0],w=[d[1]*u[2],d[2]*u[0]-d[0]*u[2],-d[1]*u[0]];
   let prev;
   for(let j=0;j<=8;j++){
    const phi=Math.PI*(j/8-.5),along=len/2+Math.sin(phi)*(len/2+over),R=r*Math.cos(phi)**.6,ring=[];
    for(let i=0;i<12;i++){const t=i*Math.PI/6;ring.push(project(...a.map((n,k)=>n+d[k]*along+R*(u[k]*Math.cos(t)+w[k]*Math.sin(t)))))}
    if(prev)for(let i=0;i<12;i++){const k=(i+1)%12;triangle(prev[i],prev[k],ring[k],color);triangle(prev[i],ring[k],ring[i],color)}
    prev=ring
   }
  }
  const black=0x171526,leather=0x633f35,steel=0x788697,gold=0xf8a13b,white=0xe7e6d9,shoulderGold=0xe59a33;
  const cloth=aurek?0x453731:0x593942,skin=aurek?0xd89a70:0xf5ab77,brow=aurek?0x322722:0x301f25;
  // Cuisses ; les mollets pendent derrière le muret, hors de vue.
  for(const side of [-1,1]){
   const X=side*2.43,L=side===(aurek?1:-1)?1:0,swing=p.legs*side;
   e(X,11.44+L,.95,2.69,2.19,3.55,aurek?0x746352:0x40303b);
   e(X*1.35,12.1+L*1.8+swing*.55,4,2.25,4.7,2.25,aurek?0x85745b:0x44313b,0,1.3-L*.39+swing*.1);
   e(X*1.52,13.2+L*3.55+swing,7.3,2.12,2.02,2.24,leather)
  }
  e(0,16.3,0,5.2,6.5,3.7,cloth);
  C(0,12.4,0,5,1.05,3.6,black);B(0,12.5,3.6,1.3,.77,.32,steel);B(-3.1,12.1,3.1,1.1,1.2,.65,leather);
  B(0,17,-3.65,3.55,4,1.65,0x403844);B(0,18,-5.35,2.7,1.6,.24,steel);B(0,18,-5.64,1.6,.36,.15,0xd88431);
  if(aurek){B(0,16.9,3.56,4.35,4.5,.36,0x443a34);B(-3.1,17.4,4.05,1,1.3,.28,0x665144);B(3,17.4,4.05,1,1.3,.28,0x665144);for(const a of [-1,1])B(a*4.2,19.5,2.4,1.1,2,.4,0xc99532);C(3.2,17,4.65,.72,1.8,.65,0xa18b69);C(3.2,17,5.3,.5,.75,.22,0xc88829)}
  B(0,16.9,3.55,aurek?2.1:3.3,4.2,.35,aurek?0xb7a58a:0x553540);
  for(const a of [-1,1]){B(a*2.7,17.1,4.05,.48,5.1,.3,aurek?0x3e302b:0x33212b);B(a*4.4,19.5,.1,1.25,1.2,2.4,aurek?0x9e782e:shoulderGold)}
  B(0,12.5,3.95,1.3,.77,.26,0x8c8172);
  // Un bras en appui derrière lui, l'autre sur les genoux, levé vers le ciel ou en appui lui aussi.
  for(const a of [-1,1]){
   const rest=a===(aurek?-1:1),up=p.shrug+.5*p.prop,shoulder=[a*5.25,19.5+up,0];
   const back={elbow:[a*7.1,14.9+.2*p.prop,-1.7],hand:[a*10.1,10.7-.75*p.prop,-2.9]};
   let {elbow,hand}=back;
   if(!rest){
    elbow=blend([a*6.79,16.3,5],back.elbow,p.prop);hand=blend([a*2.9,17,7.7],[a*9.4,9.95,-2.4],p.prop);
    if(p.point){const v=[-p.aim[0],p.aim[1],.55],l=Math.hypot(...v),d=v.map(n=>n/l),out=[a*1.1,-.35,.3];elbow=blend(elbow,shoulder.map((n,i)=>n+d[i]*5+out[i]),p.point);hand=blend(hand,shoulder.map((n,i)=>n+d[i]*10.6+out[i]*.5),p.point)}
   }
   const flat=rest?1:p.prop;
   e(shoulder[0],shoulder[1],0,2.45,2.1,2.55,aurek?leather:shoulderGold);
   limb(shoulder,elbow,1.95,cloth);e(...elbow,1.7,1.72,1.68,leather);limb(elbow,hand,1.5,black,.2);
   e(...hand,mix(1.75,2.3,flat),mix(1.45,1,flat),1.64,leather);
   // Index tendu quand il désigne un vaisseau.
   if(!rest&&p.point>.3){const d=hand.map((n,i)=>n-elbow[i]),l=Math.hypot(...d);limb(hand,hand.map((n,i)=>n+d[i]/l*2.6*p.point),.55,leather,.2)}
   B(a*3.76,12.6,-2.56,1,1.23,.84,leather);B(a*3.76,12.92,-3.44,1,.4,.12,0x89614a)
  }
  head=true;
  for(const a of [-1,1])e(a*5.15,26,0,1.1,1.52,1,skin);
  e(0,26.8,0,aurek?5.16:5.1,aurek?5.3:5.87,4.9,skin);e(0,25.9,4.75,aurek?1.05:.71,aurek?.65:.83,.66,skin);B(0,24.25,4.45,1.04,.17,.26,0x673439);
  for(const a of [-1,1]){e(a*2.06,27,4.45,.84,p.blink?.16:1.04,.49,black);if(!p.blink)e(a*2.02,27.4,4.92,.24,.25,.13,white);e(a*2.13,28.6,4.29,1.43,.34,.45,brow,0,0,a*.17)}
  // Mèche courbe de A à D. Le vent déplace surtout la pointe, chaque mèche à son rythme.
  let strand=0;
  function wave(color,A,b,c,D,w){
   const n=++strand,push=p.wind*(.55+.45*Math.sin(p.gust*1.7+n*1.3)),flutter=.35*p.wind*Math.sin(p.gust*3.1+n*2.1);let prev;
   for(let k=0;k<=8;k++){
    const t=k/8,q=1-t,P=A.map((a,j)=>a*q*q*q+3*b[j]*t*q*q+3*c[j]*t*t*q+D[j]*t*t*t),[dx,dy]=A.map((a,j)=>(b[j]-a)*q*q+2*(c[j]-b[j])*t*q+(D[j]-c[j])*t*t);
    const l=Math.hypot(dx,dy)||1,r=w*(.6+.55*Math.sin(t*Math.PI*1.35))*(1-t*t),ring=[];
    P[0]-=push*t*t;P[1]+=flutter*t*t;
    for(let j=0;j<8;j++){const u=j*Math.PI/4,g=r*Math.cos(u)/l;ring.push(project(P[0]-dy*g,P[1]+dx*g,P[2]+r*.82*Math.sin(u)))}
    if(prev)for(let j=0;j<8;j++){const h=(j+1)%8;triangle(prev[j],prev[h],ring[j],color);triangle(prev[h],ring[h],ring[j],color)}
    prev=ring
   }
  }
  const dark=0x491f20,mid=0x713326,lit=0x984331;
  if(aurek){
    e(0,27.7,-.85,5.62,4.85,4.77,0x884735)
    e(0,28.2,-2.8,4.63,5.08,3.06,dark)
    e(.1,31.25,-.2,5.73,3.18,5.24,mid)
    wave(mid,[1,28,-4],[4,32,-4],[-3,32,-5],[-3.4,35.6,-2],2.08)
    wave(lit,[3,31,-1],[3,35,-1],[-1.3,34.4,1],[-2.35,37.86,2],2.25)
    wave(mid,[0,32,1],[-2,36,1],[-4,33,3],[-5,35,3],1.68)
    wave(mid,[1,31,-2],[2,34,-2],[5,32,0],[5.3,35,1],1.62)
    wave(dark,[-1,27,-4],[-1,32,-6],[5,29,-4],[7.1,33.2,-1],1.5)
    wave(mid,[0,29,-3],[-2,33,-5],[-5,29,-4],[-7.15,32.9,-1],1.4)
    wave(lit,[-2,31,3],[-.7,34,4],[4,30,5],[2,28,5.6],1.64)
    wave(mid,[3,31,1],[5,30,2],[5.5,30,2],[6.45,31.3,2],1.2)
    wave(dark,[-2,26,-4],[0,29,-6],[2,28,-6],[4,30,-4],1.21)
  }else{
    e(0,29.3,-.56,6.03,4.95,5.65,mid)
    e(0,27,-2.32,5.39,4.52,3.76,dark)
    for(let a of [-1,1]){
     wave(mid,[a*1.5,31,-3],[a*5,33,-4],[a*5.3,28,-3],[a*7.84,30.4,-1],1.76)
     wave(dark,[a*3,29,-3],[a*6,28,-3],[a*4.4,26,-3],[a*6.37,25.9,-2],1.41)
     wave(mid,[a*1.5,29,-4],[a*4,28,-6],[a*3,25,-5],[a*5,23.5,-3],1.43)
     wave(dark,[a,26,-3.9],[a*2.7,25,-5],[a*1.7,23,-4],[a*3.2,22,-3],1.3)
     wave(mid,[a*3,32,2],[a*5,32,3],[a*4,29,4],[a*5.7,28,3],1.5)
    }
    wave(mid,[-1.3,31,-3],[.3,34,-3],[2,33,-2],[3.6,35.7,0],1.91)
    wave(lit,[1.8,31,-2],[2.5,34,-1],[-1,36,0],[-3.4,35,1],1.46)
    wave(mid,[1,30,-4],[-1,35,-4],[-5,31,-1],[-6.1,33,-.2],1.8)
    wave(lit,[1,30,-5],[4,33,-3],[4,31,-1],[6.5,32.9,0],1.32)
    wave(0x632825,[2,31,-4],[1,28,-7],[-2,30,-6],[-4,27,-5],1.56)
    wave(0x572020,[2.8,28,-4],[1,26,-7],[-1,27,-6],[-2.2,24.5,-5],1.35)
    wave(dark,[.7,26,-4],[-.9,25,-6],[.6,23,-4],[.2,21.5,-3.1],1.19)
    wave(mid,[1,32,3],[1,31,5],[-3,32,5],[-4,28,4],1.64)
  }
  head=false;
  const frame=aurek?steel:0xb47c70;
  for(let i=0;i<7;i++)B(-3+i,20-i,3.6,.61,.8,.41,i===3?gold:0x352a2a);
  for(const a of [-1,1]){e(a*2.15,21.4,4,2,1.4,.8,frame);e(a*2.15,21.4,4.65,1.45,.95,.45,aurek?0x9a6d2d:0xed8a23)}B(0,21.4,4.3,.45,.28,.32,frame);
  if(mesh){canvas.crop=Mesh.end(canvas,scale);warmEdge(canvas,pen,scale);return canvas}
  // Liseré chaud sur les bords éclairés par le ciel.
  for(let q=8*W;q<W*H;q++){
   if(!paint[q])continue;const n=!paint[q-W-1]+!paint[q-2*W-2]+!paint[q-4*W-4]+!paint[q-7*W-7];
   if(n){const i=q*4,a=n*.22;pixels[i]+=(255-pixels[i])*a;pixels[i+1]+=(164-pixels[i+1])*a;pixels[i+2]+=(76-pixels[i+2])*a}
  }
  canvas.width=W;canvas.height=H;pen.putImageData(img,0,0);canvas.crop=[0,0,W,H];return canvas
 }
 // Même liseré, par décalages de la silhouette : ce qui dépasse en haut à gauche est réchauffé.
 let rim=null,plain=null;
 function warmEdge(canvas,pen,scale){
  rim??=document.createElement('canvas');plain??=document.createElement('canvas');
  for(const c of [rim,plain]){c.width=canvas.width;c.height=canvas.height}
  plain.getContext('2d').drawImage(canvas,0,0);const g=rim.getContext('2d');
  for(const step of [1,2,4,7]){
   g.globalCompositeOperation='copy';g.drawImage(plain,0,0);g.globalCompositeOperation='destination-out';g.drawImage(plain,step*scale,step*scale);
   g.globalCompositeOperation='source-in';g.fillStyle='rgba(255,164,76,.24)';g.fillRect(0,0,rim.width,rim.height);
   pen.globalCompositeOperation='source-atop';pen.drawImage(rim,0,0)
  }
  pen.globalCompositeOperation='source-over'
 }
 // Dernière image dessinée, pour les images intermédiaires.
 const last=(id,p,scale)=>screens.get(id)?.canvas||draw(id,p,scale);
 return {draw,last,WIDTH:W,HEIGHT:H,UNIT,GROUND,SEAT:GROUND-UNIT*(SEAT-8)}
})();
