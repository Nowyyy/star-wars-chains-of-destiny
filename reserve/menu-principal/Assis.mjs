// Orthographic character renderer. Local axes: right, up, forward.
const W3=368,H3=364,depth=new Float32Array(W3*H3)
export function actor3d(id,angle,step,armed,pose){
 function remember(){for(let i=3;i<W3*H3*4;i+=4){if(pixels[i]!==255)continue;let n=0;for(let j of [1,2,4,7])if(!pixels[i-4*(W3*j+j)])n++;let a=n*.22;if(a){pixels[i-3]+=(255-pixels[i-3])*a;pixels[i-2]+=(164-pixels[i-2])*a;pixels[i-1]+=(76-pixels[i-1])*a}}pen.putImageData(img,0,0);return out}
 const out=document.createElement('canvas');out.width=W3;out.height=H3;
 const pen=out.getContext('2d'),img=pen.createImageData(W3,H3),pixels=img.data;
 depth.fill(-999);
 const yaw=Math.sin(angle),front=Math.cos(angle),pitch=.115,cp=Math.cos(pitch),sp=Math.sin(pitch);
 let weapon=false,head=false;
 const spin=Math.sin(pose?.scan||0),cs=Math.cos(pose?.scan||0);
 const tilt=Math.sin(pose?.nod||0),ctilt=Math.cos(pose?.nod||0);
 let headY=23,headZ=0;
 function project(x,y,z){
  if(pose){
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
  return [184+11*(x*front+z*yaw),343-11*((y-8)*cp-d*sp),y*sp+d*cp]
 }
 function muzzle(...xyz){
  const [x,y]=project(...xyz);
  out.muzzle=[(x-104)/4,(y-165)/4]
 }
 function triangle(a,b,d,col){
  let x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=d[0]-a[0],v=d[1]-a[1],w=d[2]-a[2],det=x*v-y*u;
  if(Math.abs(det)<.001)return;
  const nx=y*w-z*v,ny=z*u-x*w,len=Math.hypot(nx,ny,det)*Math.sign(det);
  let X=nx/len*11,Y=ny/len*11,Z=det/len,n=Math.hypot(X,Y,Z);X/=n;Y/=n;Z/=n;
  const light=Math.max(0,-.52*X-.9*Y+.12*Z),rim=Math.max(0,-.55*X-.92*Y-.4*Z)**4;
  const f=.64+light*.61,r=(col>>16)*f+rim*175+7,g=((col>>8)&255)*(f-.11)+rim*91+2,bl=(col&255)*(.7+light*.26)+10+rim*38;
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
 {
 for(let side of [-1,1]){
 const X=side*2.43,L=side===(id?1:-1)?1:0;
 e(X,11.44+L,.95,2.69,2.19,3.55,aurek?0x746352:0x40303b);
 e(X*1.35,12.1+L*1.8,4,2.25,4.7,2.25,aurek?0x85745b:0x44313b,0,1.3-L*.39);
 e(X*1.52,13.2+L*3.55,7.3,2.12,2.02,2.24,leather)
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

 if(false){}else{
 for(let a of [-1,1]){
  const X=a*5.25,rest=a===(id?-1:1);
  e(X,19.5,0,2.45,2.1,2.55,player?shoulderGold:leather);
  e(X*1.16,17.4,rest?-.67:2.6,1.98,3.68,1.9,cloth,0,rest?.28:-.92,.26*a);
  if(rest){
  e(a*7.1,14.9,-1.7,1.7,1.75,1.66,leather)
  e(a*8.46,12.9,-2.36,1.49,3.05,1.48,black,0,.29,.58*a)
  e(a*10.34,10.65,-2.97,2.34,1,1.64,leather);
  }else{
  e(a*6.79,16.3,5,1.76,1.72,1.73,leather)
  e(a*5.02,16.6,6.6,1.47,3,1.5,black,0,1,-a*.84)
  e(a*2.8,17,7.8,1.9,1.42,1.6,leather)
  }
  B(a*3.76,12.6,-2.56,1,1.23,.84,leather);
  B(a*3.76,12.92,-3.44,1,.4,.12,0x89614a);
 }
 if(armed||guard){
  weapon=true;muzzle(-5,15.2,17.1);
  if(pose?.staff){
   const swing=pose.staffSwing||0;
   solid(-5,15,7, .65, .65, 13,0x899aa4,1,swing);
   solid(-5,15,7, .85, .85, 2,0x394756,1,swing);
  }else if(!pose?.unarmed){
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
  for(let a of [-1,1])e(a*5.15,26+Y,0,1.1,1.52,1,skin);
  for(let i=0;i<7;i++)B(-3+i,20+Y-i,3.6,.61,.8,.41,i===3?gold:0x352a2a);
  e(0,26.8+Y,0,aurek?5.16:5.1,aurek?5.3:5.87,4.9,skin);
  e(0,25.9+Y,4.75,aurek?1.05:.71,aurek?.65:.83,.66,skin);
  B(0,24.25+Y,4.45,1.04,.17,.26,0x673439);
  for(let a of [-1,1]){
   e(a*2.06,27+Y,4.45,.84,pose?.blink?.16:1.04,.49,black);if(!pose?.blink)e(a*2.02,27.4+Y,4.92,.24,.25,.13,white);
   e(a*2.13,28.6+Y,4.29,1.43,.34,.45,boss?steel:hair,0,0,a*.17)
  }
  if(boss){
   e(0,23+Y,2,4.67,2.66,3,steel);e(0,24.55+Y,4.85,2.67,.82,1,0xc0ad98)
  }else{
   if(miner){
    function wave(color,A,B,C,D,w){
     let prev;
     for(let k=0;k<=8;k++){
      const t=k/8,q=1-t,P=A.map((a,j)=>a*q*q*q+3*B[j]*t*q*q+3*C[j]*t*t*q+D[j]*t*t*t)
      const [dx,dy]=A.map((a,j)=>(B[j]-a)*q*q+2*(C[j]-B[j])*t*q+(D[j]-C[j])*t*t)
      const l=Math.hypot(dx,dy)||1,r=w*(.6+.55*Math.sin(t*Math.PI*1.35))*(1-t*t)
      let ring=[]
      for(let j=0;j<8;j++){
       const u=j*Math.PI/4,b=r*Math.cos(u)/l
       ring.push(project(P[0]-dy*b,P[1]+dx*b,P[2]+r*.82*Math.sin(u)))
      }
      if(prev)for(let j=0;j<8;j++){let h=(j+1)%8;triangle(prev[j],prev[h],ring[j],color);triangle(prev[h],ring[h],ring[j],color)}
      prev=ring
     }
    }
    const dark=0x491f20,mid=0x713326,lit=0x984331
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


export function modeleMenu(id,secondes) {
 const i=id===8?1:0, t=secondes%12, p=t-(i?0:.65), pi=Math.PI;
 const look=Math.sin(2*pi*(p-5.8)/12);
 return actor3d(id,pi+(i?.23:-.26),0,false,{scan:-.5*look+(i?.09:-.11),nod:.12+.085*Math.cos(2*pi*p/12),breath:.195*Math.sin(t*pi*(i?2/3:.5)+i),lean:.6+.14*Math.sin(t*pi/2+i),duck:0,kick:0,fall:0,hit:0,aim:0});
}
