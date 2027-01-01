// Orthographic character renderer. Local axes: right, up, forward.
const models=new Map(),W3=208,H3=196,depth=new Float32Array(W3*H3);
let heading=.45;
// Cache recurring idle frames separately so short attack sequences cannot evict them.
const idleModels=new Map();
function actor3d(id,angle,step,armed,pose=null){
 if(pose)step=0; // Combat never samples the walking cycle.
 const key=[id,angle,step,armed,pose?.key].join('/');
 const cache=pose?.loop?idleModels:models;
 if(cache.has(key))return cache.get(key);
 function remember(){
  pen.putImageData(img,0,0);
  if(cache.size>=(pose?.loop?216:100))cache.delete(cache.keys().next().value);
  cache.set(key,out);return out
 }
 const out=document.createElement('canvas');out.width=W3;out.height=H3;
 out.shift=pose?.rig?.shift||0;
 const pen=out.getContext('2d'),img=pen.createImageData(W3,H3),pixels=img.data;
 depth.fill(-999);
 const yaw=Math.sin(angle),front=Math.cos(angle),pitch=armed?.15:.34,cp=Math.cos(pitch),sp=Math.sin(pitch);
 let weapon=false,head=false;
 const spin=Math.sin(pose?.scan||0),cs=Math.cos(pose?.scan||0);
 const tilt=Math.sin(pose?.nod||0),ctilt=Math.cos(pose?.nod||0);
 let headY=23,headZ=0;
 // Combattant au bâton : squelette de combat/staff.js. « limb » dessine en coordonnées directes, ou avec sa propre transformation.
 const rig=pose?.rig,originX=104-4*(rig?.shift||0);let limb=null;
 function project(x,y,z){
  if(rig){if(limb!==true)[x,y,z]=(limb||(head?rig.head:rig.torso))([x,y,z])}
  else if(pose){
   const upper=Math.max(0,Math.min(1,(y-(id===6?12:11))/6));
   if(head){
    const Y=y-headY,Z=z-headZ;
    const f=Y*tilt+Z*ctilt;
    y=headY+Y*ctilt-Z*tilt;
    z=headZ+f*cs-x*spin;
    x=x*cs+f*spin
   }
   if(id!==6){
    const t=Math.max(0,Math.min(1,(y-3.3)/9));
    if(weapon){y+=(pose.grip||0)*(1+.045*(z-4))+pose.aim*5.2+pose.kick;z-=pose.kick*1.6}
    z+=Math.sin(t*Math.PI)*pose.duck*3-t*pose.duck*1.8;
    y-=t*(pose.duck*7+pose.fall*6)
   }
   if(pose.bodyTurn){
    const a=pose.bodyTurn*upper,co=Math.cos(a),si=Math.sin(a),X=x,Z=z;
    x=X*co+Z*si;z=Z*co-X*si
   }
   z+=upper*(pose.lean||0);
   z-=upper*(pose.kick*.72+pose.hit*(id===6?1.2:3.3));
   y+=upper*(pose.breath||0)
  }
  const d=z*front-x*yaw;
  return [originX+4*(x*front+z*yaw),165-4*(y*cp-d*sp),y*sp+d*cp]
 }
 function muzzle(...xyz){
  const [x,y]=project(...xyz);
  out.muzzle=[(x-originX)/4,(y-165)/4]
 }
 function triangle(a,b,d,col){
  let x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=d[0]-a[0],v=d[1]-a[1],w=d[2]-a[2],det=x*v-y*u;
  if(Math.abs(det)<.001)return;
  const nx=y*w-z*v,ny=z*u-x*w,len=Math.hypot(nx,ny,det)*Math.sign(det);
  const light=Math.max(0,(-.54*nx-.74*ny+.41*det)/len),rim=Math.max(0,(nx*.92-ny*.25)/len)**3;
  const f=.55+light*.61,r=(col>>16)*f+rim*70,g=((col>>8)&255)*(f-.03)+rim*34,bl=(col&255)*(.68+light*.34)+12+rim*14;
  const right=Math.min(W3-1,Math.max(a[0],b[0],d[0])),bottom=Math.min(H3-1,Math.max(a[1],b[1],d[1])),left=Math.max(0,Math.ceil(Math.min(a[0],b[0],d[0])));
  for(let j=Math.max(0,Math.ceil(Math.min(a[1],b[1],d[1])));j<=bottom;j++)for(let i=left;i<=right;i++){
   let l=((i-a[0])*v-(j-a[1])*u)/det,m=((j-a[1])*x-(i-a[0])*y)/det;
   if(l<-.00001||m<-.00001||l+m>1.00001)continue;
   let h=a[2]+l*z+m*w,k=j*W3+i;if(h<=depth[k])continue;
   depth[k]=h;k*=4;pixels[k]=r;pixels[k+1]=g;pixels[k+2]=bl;pixels[k+3]=255
  }
 }
 function solid(x,y,z,a,b,d,color,shape=0,tilt=0,roll=0){
  let prev,n=shape===2?4:12,levels=shape===0?8:3;
  const ct=Math.cos(tilt),st=Math.sin(tilt),cr=Math.cos(roll),sr=Math.sin(roll);
  for(let j=0;j<=levels;j++){
   let phi=Math.PI*(j/levels-.5),h=shape?[-1,-1,1,1][j]:Math.sin(phi),r=shape?(j===0||j===3?0:shape===2?Math.SQRT2:1):Math.cos(phi);
   let ring=[];
   for(let i=0;i<n;i++){
    let t=(i+(shape===2?.5:0))*Math.PI*2/n,X=a*r*Math.cos(t),Y=b*h,Z=d*r*Math.sin(t),yy=Y*ct-Z*st;
    ring.push(project(x+X*cr-yy*sr,y+yy*cr+X*sr,z+Z*ct+Y*st))
   }
   if(prev)for(let i=0;i<n;i++){let k=(i+1)%n;triangle(prev[i],prev[k],ring[k],color);triangle(prev[i],ring[k],ring[i],color)}
   prev=ring
  }
 }
 const e=solid,B=(...p)=>solid(...p,2),C=(...p)=>solid(...p,1);
 const black=0x171526,leather=0x633f35,steel=0x788697,gold=0xf8a13b,ice=0x56ffff,white=0xe7e6d9;
 const aurek=id===8,miner=id===0||id===7||aurek,female=id===7;
 const player=miner&&!aurek,shoulderGold=0xe59a33;
 const bot=id===2||id===3,mara=id===1,guard=id===4,boss=id===5,cloth=aurek?0x453731:player?0x593942:[0x724032,0x138f94,0xe29b54,0x547080,white,0xbe712e][id];
 const skin=boss?0xbf7852:aurek?0xd89a70:0xf5ab77,hair=mara?0x9c3025:aurek?0x322722:0x301f25,wide=boss||id===3?1.27:1;
 let lift=Math.abs(step)*.64;
 // Articulated battle droid. Local coordinates in model units.
 if(id===6){
  const bone=0xefd39a,sand=0xc4a16d,bronze=0x846548,joint=0x393133,gun=0x242330;
  function link(x,y,z,Y,Z,r,col){
   solid(x,(y+Y)/2,(z+Z)/2,r,Math.hypot(Y-y,Z-z)/2,r,col,1,Math.atan2(Z-z,Y-y))
  }
  function strut(p,q,r,color){
   const [dx,dy,dz]=q.map((v,i)=>v-p[i]),len=Math.hypot(dx,dy,dz),l=Math.hypot(dx,dz);
   const u=[dz/l,0,-dx/l],v=[-dy*dx/(l*len),l/len,-dy*dz/(l*len)];
   let prev;
   for(let i=0;i<=10;i++){
    const a=i*Math.PI/5;
    const ring=[p,q].map(pt=>project(...pt.map((n,j)=>n+r*(u[j]*Math.cos(a)+v[j]*Math.sin(a)))));
    if(prev){triangle(prev[0],prev[1],ring[0],color);triangle(prev[1],ring[1],ring[0],color)}
    prev=ring
   }
  }
  function axle(x,y,z,r){
   for(const [offset,size,col] of [[0,1,joint],[.48,.88,sand],[.78,.65,bronze],[.9,.38,joint]]){
    solid(x+Math.sign(x)*offset*r,y,z,size*r,.24*r,size*r,col,1,0,Math.PI/2)
   }
  }
  const bend=pose?.fall||0,H=12-4*bend,S=21-7*bend+lift,lean=1+3*bend-2*(pose?.hit||0);
  for(const a of [-1,1]){
   const x=a*2.65,f=-a*2.25,k=2.2+f*.72+3*bend;
   B(x,.46,f+1,1.45,.42,2.55,joint);
   e(x,1,f+.9,1.48,1.1,2.65,sand);B(x,1.4,f,.82,.6,1,bronze);
   link(x,1,f,6.6,k,.87,joint);link(x,2,f,5.9,k,1.21,sand);
   link(x,3,f+.84,5.6,k+.85,.35,bone);axle(x,1.7,f,.86);
   link(x,6.6,k,H,0,.98,bronze);link(x,7,k,H-1,0,1.28,bone);
   axle(x,6.6,k,1.41);axle(x,H,0,1.46);
  }
  B(0,H,0,2.65,1.35,1.68,sand);
  link(0,H,0,S-2,lean,1.13,joint);
  for(let a of [-1,1])link(a*.91,H,0,S-1,lean,.49,sand);
  B(0,S-1,lean-2.6,2.48,3.55,1.12,bronze);B(0,S,lean-3.5,2.2,2.2,.52,sand);
  link(1.7,S,lean-3,S+8,lean-3,.12,joint);
  e(0,S-1.6,lean,4.16,4.35,2.7,sand);
  for(let a of [-1,1])e(a*1.35,S-1,lean+.75,1.92,3.28,1.84,bone,0,-.18);
  B(0,S-.25,lean+2.42,.29,1.55,.18,bronze);
  B(0,S-2.6,lean+2.47,1.1,.39,.2,joint);
  for(const a of [-1,1]){
   B(a*2.25,S-1,lean+2,.43,1.26,.34,sand);
   B(a*2.25,S-.6,lean+2.35,.27,.39,.11,bronze);
   link(a*1.55,H+.65,0,S-4,lean-.5,.29,bronze)
  }
  const N=S+7.3-2*bend,L=lean-1+4*bend;
  link(0,S,lean,N,L,.79,bronze);
  for(const a of [-1,1])link(a*.59,S,lean+.9,N,L+.4,.34,bone);
  head=true;headY=N;headZ=L;
  // Rounded crown, sloping faceplate and narrow ceramic nose cap.
  let last;
  for(const [z,y,r,h,col] of [
   [-3.1,0,0,0,sand],[-2.65,.18,1.58,1.85,sand],[-1.55,.45,2.52,2.76,sand],
   [-1.4,.46,2.61,2.82,bronze],[0,.54,3,3.04,bone],[1.55,.19,3.01,2.98,bone],
   [3,-.67,2.72,2.76,bone],[5.7,-2.82,1.91,2.11,bone],
   [5.87,-2.95,1.86,2.05,bronze],[7.2,-4.06,1.48,1.52,sand],
   [8,-4.78,1.07,.92,bone],[8.29,-5.04,.74,.57,bronze],[8.42,-5.1,0,0,sand]
  ]){
   const ring=Array.from({length:16},(_,i)=>project(r*Math.cos(i*Math.PI/8),N+y+h*Math.sin(i*Math.PI/8),L+z));
   if(last)for(let i=0;i<16;i++){let j=(i+1)%16;triangle(last[i],last[j],ring[i],col);triangle(last[j],ring[j],ring[i],col)}
   last=ring
  }
  for(const a of [-1,1]){
   axle(a*2.33,N,L-1.6,.79);
   e(a*2.87,N+.06,L+2.06,.31,.94,1.02,black,0,.32);
   solid(a*3.13,N+.06,L+2.06,.07,.085,.94,sand,2,.32);
   e(a*1.36,N-1.56,L-2.67,.67,2.86,.89,sand,0,.11);
  }
  head=false;
  const aim=pose?.aim||0,R=pose?.kick||0,G=S-4+(pose?.grip||0)+3*aim+R-4*bend,Z=7-1.6*R;
  for(const a of [-1,1]){
   const x=a*4.05,el=S-6+aim*2,hand=a>0?Z+4:Z-.5;
   const elbow=[x+a*.8,el,2.4+aim*1.6],shoulder=[x,S,lean];
   axle(x,S,lean,1.62);strut(shoulder,elbow,.86,bronze);
   strut(shoulder,shoulder.map((v,i)=>v*.35+elbow[i]*.65),1.12,sand);
   axle(...elbow,1.02);
   for(const j of [-1,1]){
    strut([elbow[0],el+j*.44,elbow[2]],[1.9,G-1+j*.44,hand],.36,j>0?bone:bronze)
   }
   B(1.9,G-.75,hand,.86,.89,.76,joint);
   for(let i=-1;i<=1;i++)B(2.71,G-.57,hand+i*.45,.27,.66,.15,sand)
  }
  B(1.9,G,Z+1,.82,.88,4.76,gun);B(1.9,G-.95,Z,.57,1.07,.59,black);
  B(1.9,G+1,Z+2,.49,.45,2.36,steel);
  link(1.9,G,Z+5,G,Z+11,.47,gun);
  for(let j of [5,6,9,10])link(1.9,G,Z+j,G,Z+j+.56,.69,j===9?steel:black);
  muzzle(1.9,G,Z+11);
  e(1.9,G,Z+11,.34,.34,.2,0xff6532);
  return remember();
 }
 if(guard){
  const shell=0xf5f4ec,joint=0x12131a,trim=0xadb4be,visor=0x060810;
  const plate=(x,y,z,a,b,d,color)=>B(x,y+lift,z,a,b,d,color);
  const oval=(x,y,z,a,b,d,color)=>e(x,y+lift,z,a,b,d,color);
  // Lathed armour with a varying radius at each height.
  function rings(rows){
   let last;
   for(const [h,rx,rz,col] of rows){
    const ring=Array.from({length:32},(_,i)=>project(rx*Math.sin(i*Math.PI/16),h+lift,rz*Math.cos(i*Math.PI/16)));
    if(last)for(let i=0;i<32;i++){
     let j=(i+1)%32;
     triangle(last[i],last[j],ring[i],col);triangle(last[j],ring[j],ring[i],col)
    }
    last=ring
   }
  }
  for(let a of [-1,1]){
   let x=a*2.85,z=a*(step*3.2+.65),k=Math.max(0,step*a)*1.6;
   e(x,8.5+lift,z*.55,1.98,4.4,1.88,joint,0,-z*.11);
   e(x,9.7+lift,z*.4,2.13,3.05,2.09,shell,0,-z*.11);
   C(x,3.35+k,z,1.77,2.25,1.75,white);
   e(x,4+k,z,1.99,2.47,1.89,shell);
   e(x,6.1+k,z+1.6,1.51,1.62,.82,shell);
   e(x,1.26+k,z+.85,2.04,1.37,3.1,shell);
   B(x,.39+k,z+.91,1.91,.37,2.65,joint)
  }
  oval(0,13,0,4.8,3.1,3.2,joint);
  rings([[12,4,3],[14,4.5,3.15,shell],[16,4.45,3.2,trim],[17,5.3,3.75,white],[20.7,5.8,3.7,shell],[21.5,3.6,3,shell],[23,3,2.9,joint]]);
  plate(0,19,3.72,.1,1.72,.09,steel);
  for(let i=-2;i<=2;i++)plate(i*1.83,13.2,3.28-i*i*.21,.82,.86,.54,i?white:trim);
  plate(0,18,-3.45,3.8,2.8,.89,white);plate(0,18,-4.41,2,.61,.12,steel);
  for(let a of [-1,1]){
   oval(a*5.7,17.4,.15,2.1,4,2.15,joint);
   oval(a*5.94,19.65,.12,2.65,2.28,2.73,shell);
   oval(a*6.28,17,1.1,1.88,2,1.87,white);
   oval(a*6.18,15,2,1.85,1.7,1.86,joint);
   e(a*5,15+lift,3.7,1.7,1.68,2.9,shell,0,0,-a*.22);
   oval(a*3.57,15.72,5.46,1.56,1.44,1.37,joint);
   oval(a*3.9,15.24,6.29,1.18,.86,.78,white)
  }
  // Rifle lies across both palms, with a scope, receiver and barrel.
  plate(0,16.9,5.96,5.9,1.13,1.16,joint);
  plate(1,17.1,7.12,3,.43,.09,0x35384a);
  plate(-7.3,17,5.96,2.24,.75,.73,0x20232b);
  plate(-9.8,17,5.96,.79,.96,.93,joint);
  muzzle(-10.6,17+lift,5.96);
  plate(5.96,16.84,5.85,1.35,1.42,.84,0x262934);
  plate(.5,18.3,6,.86,.48,.54,steel);
  plate(.5,19,6,2.51,.64,.65,joint);
  for(let a of [-1,1])plate(.5+2*a,19,6,.4,.85,.82,0x343640);
  // Rounded crown, separate brow gasket and continuous tapered faceplate.
  rings([[22,0,0],[22.6,4.75,4.6,trim],[23.25,5.76,5.64,white],[26,5.44,5.45,shell],[29,5.88,5.72,shell],[29.21,6,5.86,joint],[29.8,6,5.86,joint],[30,5.96,5.83,shell],[31.5,5.64,5.58,shell],[33,4.77,4.7,shell],[34.1,3.32,3.3,shell],[34.73,1.8,1.8,shell],[35,0,0,shell]]);
  for(let a of [-1,1]){
   oval(a*5.7,28,0,.68,1.7,1.43,trim);
   oval(a*6.05,28,0,.48,1.23,1.05,white);
   oval(a*6.45,28,0,.16,.59,.56,steel);
  }
  function strip(rows,col){
   let prev;
   for(const [y,width,z,curve] of rows){
    let row=Array.from({length:17},(_,i)=>{let t=(i-8)/8;return project(t*width,y+lift,z-curve*t*t)});
    if(prev)for(let i=0;i<16;i++){
     triangle(prev[i],prev[i+1],row[i],col);triangle(prev[i+1],row[i+1],row[i],col)
    }
    prev=row
   }
  }
  strip([[29,5.3,6,2.73],[27.2,5.2,6.15,2.94],[25.7,4.7,6.2,2.63],[23.4,5.15,6.31,3.03],[22.55,2,6.4,.4]],shell);
  strip([[28.85,5.17,6.22,2.66],[27.62,4.85,6.38,2.22],[27.14,1.57,6.48,.13],[24.05,.82,6.59,.04]],visor);
  for(let a of [-1,1]){
   const pt=(x,y,z)=>project(a*x,y+lift,z);
   triangle(pt(1.62,26.6,6),pt(5.4,26.91,3.4),pt(4.4,23.5,4.4),trim);
   triangle(pt(1.62,26.6,6),pt(4.4,23.5,4.4),pt(1.37,23.7,6.18),0xd6d9df)
  }
  oval(0,23.15,6.2,1.63,.98,.79,white);
  for(let i=-1;i<=1;i++)plate(i*.59,23.18,6.98,.19,.53,.1,black);
 }else{
 // Segment entre deux points, plus fin vers le bout si besoin.
 function rod(a,b,r,color,end=r){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz);
  const cross=Math.hypot(dx,dz),u=cross?[dz/cross,0,-dx/cross]:[1,0,0];
  const v=[(dy*u[2]-dz*u[1])/len,(dz*u[0]-dx*u[2])/len,(dx*u[1]-dy*u[0])/len];
  let previous;
  for(let i=0;i<=10;i++){
   const t=i*Math.PI/5,ring=[[a,r],[b,end]].map(([p,w])=>project(...p.map((x,j)=>x+w*(u[j]*Math.cos(t)+v[j]*Math.sin(t)))));
   if(previous){triangle(previous[0],previous[1],ring[0],color);triangle(previous[1],ring[1],ring[0],color)}previous=ring
  }
 }
 const ball=(p,r,color)=>e(...p,r,r,r,color);
 if(rig){
  const pants=aurek?0x99876a:player?0x47313b:0x343448;
  for(const k of ['R','L']){
   const hip=rig.hips[k],knee=rig.knees[k],ankle=rig.ankles[k],f=rig.feet[k];
   limb=true;ball(hip,2.1,pants);rod(hip,knee,2.1,pants,1.8);ball(knee,1.85,black);rod(knee,ankle,1.75,black,1.7);
   const co=Math.cos(f.yaw),si=Math.sin(f.yaw),cp=Math.cos(f.pitch),sp=Math.sin(f.pitch);
   // Genouillère et botte, dans le repère du pied.
   limb=([x,y,z])=>[knee[0]+x*co+z*si,knee[1]+y,knee[2]+z*co-x*si];e(0,0,1.25,1.5,1.55,.95,leather);
   limb=([x,y,z])=>{const Y=y*cp-z*sp,Z=z*cp+y*sp;return [f.x+x*co+Z*si,f.y+Y,f.z+Z*co-x*si]};
   C(0,2.9,-.5,1.85,1.3,1.85,black);C(0,3.9,-.5,1.98,.46,1.92,leather);
   e(0,1.55,.4,2.1,1.55,3.1,black);B(0,.5,.4,1.88,.5,2.75,0x272435);limb=null
  }
 }else for(let side of [-1,1]){
  const X=side*2.35*wide,Z=side*(step*3.4+(armed?1.6:.3)),Y=Math.max(0,step*side)*1.6;
  e(X,9+lift,Z*.36,bot?1.2:2.16,4.3,1.94,bot?steel:aurek?0x99876a:player?0x47313b:0x343448,0,Z*-.11);
  e(X,6+Y,Z,1.96,2,2,black);
  e(X,6.1+Y,Z+1.35,1.6,1.6,1,bot||guard?cloth:leather);
  C(X,3.8+Y,Z,1.85,2,1.85,guard?white:black);
  C(X,4.9+Y,Z,1.98,.46,1.92,bot?cloth:leather);
  e(X,1.55+Y,Z+.82,2.1,1.55,3.1,black);B(X,.68+Y,Z+.8,1.88,.5,2.75,0x272435);
 }
 let Y=lift;
 e(0,16.3+Y,0,5.2*wide,6.5,3.7,cloth);
 C(0,12.4+Y,0,5*wide,1.05,3.6,black);B(0,12.5+Y,3.6,1.3,.77,.32,steel);
 B(-3.1,12.1+Y,3.1,1.1,1.2,.65,leather);
 B(0,17+Y,-3.65,3.55,4,1.65,0x403844);B(0,18+Y,-5.35,2.7,1.6,.24,steel);B(0,18+Y,-5.64,1.6,.36,.15,miner?0xd88431:ice);
 if(miner){
  if(aurek){B(0,16.9+Y,3.56,4.35,4.5,.36,0x443a34);B(-3.1,17.4+Y,4.05,1,1.3,.28,0x665144);B(3,17.4+Y,4.05,1,1.3,.28,0x665144);B(-4.2,19.5+Y,2.4,1.1,2.0,.4,0xc99532);B(4.2,19.5+Y,2.4,1.1,2.0,.4,0xc99532);C(3.2,17+Y,4.65,.72,1.8,.65,0xa18b69);C(3.2,17+Y,5.3,.5,.75,.22,0xc88829)}
  B(0,16.9+Y,3.55,aurek?2.1:3.3,4.2,.35,aurek?0xb7a58a:0x553540);
  for(const a of [-1,1]){B(a*2.7,17.1+Y,4.05,.48,5.1,.3,player?0x33212b:0x3e302b);B(a*4.4,19.5+Y,.1,1.25,1.2,2.4,player?shoulderGold:0x9e782e)}
  B(0,12.5+Y,3.95,1.3,.77,.26,0x8c8172);
 }
 if(rig){
  const {shoulders,elbows,hands,main,dir,normal,tip,butt,grips}=rig,at=d=>main.map((v,i)=>v+dir[i]*d);
  limb=true;
  rod(butt,tip,.62,0x899aa4);rod(at(18.2),tip,.84,0xc7c5b8);rod(butt,at(-1.9),.8,0xc7c5b8);rod(at(-1.5),at(10.5),.78,0x394756);
  for(const k of ['R','L']){
   const {at:d,side}=grips[k];
   ball(shoulders[k],2.35,player?shoulderGold:cloth);rod(shoulders[k],elbows[k],1.75,cloth,1.6);ball(elbows[k],1.65,black);
   rod(elbows[k],hands[k],1.45,black,1.2);
   // Paume d'un côté du bâton, doigts refermés autour.
   ball(hands[k].map((v,i)=>v+normal[i]*side*.35),1.25,leather);rod(at(d-.95),at(d+.95),1.18,leather)
  }
  muzzle(...tip);limb=null
 }else{
 for(let a of [-1,1]){
  const X=a*5.25*wide,t=armed?1.2:-step*a;
  e(X,17+Y,t,1.94,3.4,1.9,bot?steel:cloth,0,-t*.33);
  e(X,19.5+Y,0,2.45,2.1,2.55,player?shoulderGold:bot||guard?cloth:leather);
  weapon=!!pose;
  e(X,14.4+Y,t*2.35,1.68,2.9,1.64,black,0,armed?-1.12:-t*.28);
  e(X,armed?14.7:11.9+Y,t*3.1,1.65,1.75,1.65,leather);weapon=false;
 }
 if(armed||guard){
  weapon=true;muzzle(-5,15.2,17.1);
  if(!pose?.unarmed){
  B(-5,15,7,1.22,1.45,4.5,black);B(-5,16.7,6,.68,.42,2.7,steel);B(-5,15.2,13,.7,.74,3.4,steel);B(-5,15.2,16,1,1,1,black);B(-5,15.2,17.1,.55,.55,.15,bot?0xff492b:ice);}
  weapon=false
 }
 }
 if(bot||guard){
  if(guard){
   /* Phase-I clone helmet. The raised dome, T visor and cheek plates make the silhouette read as a clone even at phone size. */
   C(0,23,0,2.1,2.4,2,white);
   C(0,27.7,0,5.65,5.3,5.1,white);
   B(0,26.8,4.45,4.55,1.95,.28,black);
   B(0,27.1,4.7,.82,.38,.16,ice);
   B(-3.9,25.9,4.1,1.22,2.0,.62,white);B(3.9,25.9,4.1,1.22,2.0,.62,white);
   B(-2.2,30.5,3.7,1.12,1.65,.55,white);B(2.2,30.5,3.7,1.12,1.65,.55,white);
   B(0,24.1,5.0,1.7,.7,.36,black);B(-1.8,24.1,5.25,.48,.34,.12,ice);B(1.8,24.1,5.25,.48,.34,.12,ice);
   B(0,18,3.6,2.7,1.4,.42,black);B(0,18,4,1.8,.47,.2,gold)
  }else{
   C(0,23,0,2.1,2.4,2,steel);e(0,27,0,5.35,4.9,5,cloth);
   B(0,26,2,4.8,2.2,3,cloth);B(0,27,5,4.6,1.25,.48,black);B(0,27,5.5,3.85,.48,.12,0xff4626);
   B(0,24,4.6,2.4,1.3,1,steel);
   for(let k=-1;k<=1;k++)B(k,24,5.7,.26,.81,.2,black);
   C(-4,30,0,.26,4,.26,steel);e(-4,34,0,.6,.6,.6,0xff6532);B(0,18,3.6,2.7,1.4,.42,black);B(0,18,4,1.8,.47,.2,gold)
  }
 }else{
  head=true;
  for(let a of [-1,1])e(a*4.85,26+Y,0,1.1,1.52,1,skin);
  for(let i=0;i<7;i++)B(-3+i,20+Y-i,3.6,.61,.8,.41,i===3?gold:0x352a2a);
  e(0,26.8+Y,0,aurek?5.55:5.1,aurek?5.3:5.87,4.9,skin);
  e(0,25.9+Y,4.75,aurek?1.05:.71,aurek?.65:.83,.66,skin);
  B(0,24.25+Y,4.45,1.04,.17,.26,0x673439);
  for(let a of [-1,1]){
   e(a*2.06,27+Y,4.45,.84,pose?.blink?.16:1.04,.49,black);if(!pose?.blink)e(a*2.02,27.4+Y,4.92,.24,.25,.13,white);
   e(a*2.13,28.6+Y,4.29,1.43,.34,.45,boss?steel:hair,0,0,a*.17)
  }
  if(boss){
   e(0,23+Y,2,4.67,2.66,3,steel);e(0,24.55+Y,4.85,2.67,.82,1,0xc0ad98)
  }else{
   if(aurek){
    // Distinct undercut: close-cropped right side, taller swept-up hair on top.
    e(0,31.1+Y,-.4,5.05,2.5,4.85,hair);
    e(-2.2,28.5+Y,-2.1,3.25,3.4,3.5,hair);
    for(let k=-2;k<=2;k++)e(k*1.6-.6,33+Y+Math.cos(k)*.7,1.8,1.65,2.1,2.1,hair,0,-.4,-.23);
    e(4.85,29+Y,-.6,.48,1.6,2.65,0x684d3c);
    B(5.15,30.05+Y,.35,.12,.13,2.05,0xc09572);
   }else if(id===0||female){
    // Curved, tapering locks in head space, from crown to tip.
    const chestnut=0x663827,shade=0x482621,copper=0x844931;
    function lock(color,...sections){
     let prev;
     for(const [x,y,z,w,d] of sections){
      const ring=[];
      for(let i=0;i<10;i++){
       const t=i*Math.PI/5;
       ring.push(project(x+w*Math.cos(t),y+Y,z+d*Math.sin(t)));
      }
      if(prev)for(let i=0;i<10;i++){
       const j=(i+1)%10;
       triangle(prev[i],prev[j],ring[i],color);
       triangle(prev[j],ring[i],ring[j],color);
      }
      prev=ring;
     }
    }
    e(0,30+Y,-.6,5.75,4.35,5.52,chestnut);
    if(female){
     // Rounded bob with an exposed ear and a longer front panel.
     lock(shade,[0,33,-1,3,3],[0,29,-1.7,6,4.65],[0,24,-2,5.9,4.25],[0,22,-1.9,4.9,3.35],[0,21.8,-2,0,0]);
     lock(chestnut,[-1.9,34,.5,.1,.1],[1,33,1.3,4,3],[3.6,30,2,2.65,2.6],[5,26,1,1.55,3],[4.6,22.2,2.2,.05,.05]);
     lock(copper,[-1.6,34.35,.2,.1,.1],[.6,33.2,2.5,2.7,2],[2.65,31,3.9,2.25,1.25],[4.5,28.8,3.3,1,.85],[5.3,25.1,3,.05,.05]);
     lock(chestnut,[-1.6,34.25,.4,.1,.1],[-3.4,32,1,2.2,3.4],[-4.7,29,.7,1.65,3],[-5.65,27.3,-1,.86,2],[-5.1,23.2,-2,.05,.05]);
    }else{
     e(0,28+Y,-2.5,5.35,3.95,3.48,shade);
     for(const side of [-1,1]){
      lock(chestnut,[side*3,33,0,.2,.2],[side*4.65,30,.4,1.45,3.6],[side*4.8,28,2,1,1.8],[side*4.45,26,2.6,0,0]);
      lock(shade,[side*3,32,-2,1,1],[side*4,29,-3,1.9,2.1],[side*5.95,26.4,-3.1,0,0]);
     }
     for(let i=-1;i<=1;i++){
      const x=i*2.85,h=i===0?1:0;
      lock(i===0?copper:chestnut,[x+1.6,34.1+h,-1,0,0],[x-.2,33+h,.9,2.35,2.7],[x-.85,31.8,3.35,2.1,1.85],[x-.15,30.1,4.35,1.48,1.1],[x+1,28.55+h*.6,4.85,0,0]);
     }
    }
   }else{
    e(0,30+Y,-1,5.66,4.1,5.55,hair);e(0,27.4+Y,-2.16,5.38,4.4,3.94,hair);
    for(let k=-2;k<=2;k++)e(k*1.94,31+Y+Math.cos(k),2.65,1.75,2.7,2.25,hair,0,.18,-.51);
   }
   if(mara){
    e(0,31+Y,-6,3.4,3.8,3.8,hair);e(0,26+Y,-7,2.62,5.4,2.45,hair,0,.2);
    if(mara){C(0,30.4+Y,0,5.6,.93,5.25,black);
    for(let a of [-1,1]){e(a*2.45,30.75+Y,4.57,2.35,1.94,1.2,leather);e(a*2.45,30.75+Y,5.25,1.84,1.4,.96,ice)}}
   }else if(!miner){
    head=false;
    e(0,21.8+Y,0,5.8,2.15,5,0xe25021);e(0,22.7+Y,.45,5.63,1.42,4.8,0xff8a2c);
    e(-3.7,18.3+Y,-5.4-(pose?.cloth||0)*.46,1.55,5,.67,0xdb4121,0,.18+(pose?.cloth||0)*.1,-.28)
   }
  }
  if(miner){head=false;const frame=player?0xb47c70:steel;for(const a of [-1,1]){e(a*2.15,21.4+Y,4,2,1.4,.8,frame);e(a*2.15,21.4+Y,4.65,1.45,.95,.45,player?0xed8a23:0x9a6d2d)} B(0,21.4+Y,4.3,.45,.28,.32,frame)}
 }
 }
 return remember()
}
function prop3d(type,angle=0){
 const key='prop/'+type+'/'+angle;if(models.has(key))return models.get(key);
 const out=document.createElement('canvas'),pw=208,ph=150;out.width=pw;out.height=ph;
 const pen=out.getContext('2d'),im=pen.createImageData(pw,ph),pix=im.data;
 depth.fill(-999);const yaw=Math.sin(angle),front=Math.cos(angle);
 const incline=type==='barricade'?.32:.56,vertical=type==='barricade'?.947:.83;
 const project=(x,y,z)=>{let d=z*front-x*yaw;return[104+4*(x*front+z*yaw),137-4*(y*vertical-d*incline),y*incline+d*vertical]};
 function tri(a,b,d,col){
  let x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=d[0]-a[0],v=d[1]-a[1],w=d[2]-a[2],det=x*v-y*u;if(Math.abs(det)<.001)return;
  let nx=y*w-z*v,ny=z*u-x*w,len=Math.hypot(nx,ny,det)*Math.sign(det),lit=Math.max(0,(-.54*nx-.74*ny+.41*det)/len),f=.54+lit*.64;
  for(let j=Math.max(0,Math.floor(Math.min(a[1],b[1],d[1])));j<=Math.min(ph-1,Math.ceil(Math.max(a[1],b[1],d[1])));j++)for(let i=Math.max(0,Math.floor(Math.min(a[0],b[0],d[0])));i<=Math.min(pw-1,Math.ceil(Math.max(a[0],b[0],d[0])));i++){
   let l=((i-a[0])*v-(j-a[1])*u)/det,m=((j-a[1])*x-(i-a[0])*y)/det;if(l<0||m<0||l+m>1)continue;
   let h=a[2]+l*z+m*w,k=j*pw+i;if(h<=depth[k])continue;depth[k]=h;k*=4;pix[k]=Math.min(255,(col>>16)*f+17);pix[k+1]=Math.min(255,((col>>8)&255)*f+19);pix[k+2]=Math.min(255,(col&255)*f+24);pix[k+3]=255
  }
 }
 function face(points,col){let q=points.map(a=>project(...a));for(let i=1;i<q.length-1;i++)tri(q[0],q[i],q[i+1],col)}
 function block(x,y,z,a,b,d,top,frontColor,side){
  face([[x-a,y,z-d],[x+a,y,z-d],[x+a,y,z+d],[x-a,y,z+d]],frontColor);
  face([[x+a,y,z-d],[x+a,y,z+d],[x+a,y+b,z+d],[x+a,y+b,z-d]],side);
  face([[x-a,y,z+d],[x-a,y,z-d],[x-a,y+b,z-d],[x-a,y+b,z+d]],side);
  face([[x-a,y,z-d],[x+a,y,z-d],[x+a,y+b,z-d],[x-a,y+b,z-d]],frontColor);
  face([[x+a,y,z+d],[x-a,y,z+d],[x-a,y+b,z+d],[x+a,y+b,z+d]],frontColor);
  face([[x-a,y+b,z-d],[x+a,y+b,z-d],[x+a,y+b,z+d],[x-a,y+b,z+d]],top)
 }
 if(type==='barricade'){
  const frame=0x383949,rim=0x878092,plate=0x615667,black=0x1d1b2b;
  block(0,0,0,8,9.3,4.35,rim,plate,frame);
  block(0,.3,0,8.35,1,4.6,plate,black,black);
  block(0,8,0,8.5,1.3,4.7,rim,frame,frame);
  block(0,9.31,0,7.6,.24,3.8,frame,black,frame);
  for(const a of [-1,1]){
   block(a*6.4,.4,0,.92,9.5,4.9,rim,frame,black);
   block(a*6.4,2,-4.95,.42,4.65,.15,plate,black,frame);
   for(const y of [1.4,7.4])block(a*6.4,y,-5,.27,.54,.12,rim,rim,frame);
   for(const z of [-2.7,-1.7,-.7,.3,1.3,2.3])block(a*3.1,9.56,z,1.55,.14,.26,black,plate,frame)
  }
  block(0,2,-4.5,4.7,5,.24,rim,frame,black);
  block(0,2.4,-4.8,4.15,3.95,.12,plate,black,frame);
  for(const y of [3.1,4,4.9])block(0,y,-5,3.4,.38,.16,rim,plate,frame);
  block(0,4,4.52,4.75,3.2,.22,plate,frame,black);
  for(const x of [-5.8,5.8])block(x,1,4.64,.55,7.3,.22,rim,rim,frame);
  for(const y of [4.6,5.6])block(0,y,4.82,3.95,.48,.12,plate,black,frame);
  block(0,8.25,-4.85,2.2,.48,.13,0xafffff,0x49cbdc,frame);
  for(const side of [-1,1]){
   block(side*8.15,1.35,0,.2,6.35,3.8,rim,plate,frame);
   for(const z of [-3,3])block(side*8.44,1.1,z,.23,7.1,.38,rim,frame,rim);
   for(const y of [2.4,3.6,4.8])block(side*8.44,y,0,.23,.55,2.1,plate,frame,black);
   block(side*8.48,6.6,0,.22,.46,1.5,rim,plate,0x63ddec)
  }
 }else if(type==='terminal'){
  block(0,0,0,4,.9,3,0x293342,0x161e29,0x667581);
  block(0,1.1,0,1.65,7,1.6,0x52636c,0x303b48,0x1b2531);
  block(0,8.4,0,5.6,3.8,2.1,0x73818b,0x273440,0x121b25);
  block(0,11.3,2.3,4.7,.45,.28,0x17202b,0x101923,0x384a57);
  block(0,11.8,2.35,3.7,2.25,.25,0x266177,0x113246,0x102632);
  block(0,12.05,2.64,2.9,.26,.12,0x9aefff,0x63dff4,0x337488);
  block(-.6,11.35,2.62,1.3,.22,.11,0xf2b65f,0xc78544,0x583926);
  block(0,14.3,0,.7,1.5,.7,0x687983,0x384956,0x1c2831)
 }else{
  block(0,0,0,7,.8,5,0x332832,0x191b25,0x594348);
  block(0,1,0,8,7.2,6,0x8c6042,0x604238,0x3e3035);
  block(-2,8.2,0,6,.45,6,0xc39468,0x936947,0x75523f);
  block(0,7.2,0,8.4,1.3,6.3,0xa77b55,0x77513d,0x604235);
  for(const x of [-5,5])block(x,1,-6.12,.7,6.2,.22,0x967555,0x332a2a,0x554039);
  block(0,2.3,-6.2,7,.35,.2,0x957151,0x3d3030,0x554039);
  for(const x of [-4,4])block(x,7.2,-6.4,1,.65,.25,0x9b8a73,0x51483e,0x6a5949);
  block(-1,4,3.05,2,.75,.22,0x292d32,0x171e27,0x5d4939);
  block(-1,4.18,3.3,1.3,.18,.11,0xf0ad61,0xd38746,0x69402c)
 }
 pen.putImageData(im,0,0);if(models.size>120)models.delete(models.keys().next().value);models.set(key,out);return out
}
function sprite(x,y,id,scale,flip=false,walk=false,customAngle=null){
 const player=id===0;
 let angle=customAngle??(player?heading:id===4?-.36:(flip?-1:1)*.55);
 let phase=walk?Math.sin(clock/115):0;
 const model=actor3d(player&&typeof s!=='undefined'&&s.gender==='fille'?7:id,angle,phase,false);
 let breath=1+.009*Math.sin(clock/420+id);
 c.save();c.translate(x,y);c.scale(scale,scale);
 c.fillStyle='#140d2299';c.beginPath();c.ellipse(0,0,9,3.1,0,0,7);c.fill();
 c.scale(1,breath);
 c.drawImage(model,-26,-41.25,52,49);c.restore()
}
