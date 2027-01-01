'use strict';
// Flat-shaded perspective projection, local Y points towards the bow.
// « place » replaces the cinematic camera: model point to [x, y, depth] on the canvas.
function shipRenderer(canvas,[vertices,faces,engines],place=null){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const frame=ctx.createImageData(w,h),pixels=frame.data,depth=new Float32Array(w*h);
 const palette=[0x336bff,0x55bbff,0x222334,0x373846,0xb6faff,0x7d7776,0x928d89,0xb83028,0xaaa39a,0xbfb8ab,0xd1cbbb,0xe3ded1,0xffbb60];
 const model=vertices.concat(engines),points=model.map(()=>[0,0,0]);
 let mesh=false;const spare=document.createElement('canvas');
 function triangle([i,j,k,mat]){
  const [x,y,z]=points[i],b=points[j],d=points[k];
  const u=b[0]-x,v=b[1]-y,q=b[2]-z,r=d[0]-x,s=d[1]-y,t=d[2]-z;
  const det=u*s-v*r;
  if(Math.abs(det)<.01)return;
  const nx=v*t-q*s,ny=q*r-u*t;
  const light=(mat<2||mat===4||mat===12)?1:.49+.75*Math.max(0,(-.58*nx-.74*ny+.35*det)*Math.sign(det)/Math.hypot(nx,ny,det));
  const color=palette[mat],red=(color>>16)*light,green=(color>>8&255)*light,blue=(color&255)*light+9;
  if(mesh){Mesh.tri(points[i],b,d,red,green,blue);return}
  const right=Math.min(w-1,Math.max(x,b[0],d[0])),bottom=Math.min(h-1,Math.max(y,b[1],d[1]));
  const left=Math.max(0,Math.ceil(Math.min(x,b[0],d[0])));
  for(let py=Math.max(0,Math.ceil(Math.min(y,b[1],d[1])));py<=bottom;py++){
   for(let px=left;px<=right;px++){
    const a=((px-x)*s-(py-y)*r)/det,c=((py-y)*u-(px-x)*v)/det;
    if(a<0||c<0||a+c>1)continue;
    const pos=py*w+px,f=z+a*q+c*t;
    if(f<=depth[pos])continue;
    depth[pos]=f;
    const p=pos*4;pixels[p]=red;pixels[p+1]=green;pixels[p+2]=blue;pixels[p+3]=255
   }
  }
 }
 return progress=>{
  // Look straight along the flight axis. Only the framing follows Geboth.
  const seconds=14*progress,away=Math.max(0,seconds-6);
  const follow=Math.max(0,Math.min(1,(seconds-5)/6));
  const horizon=h*(.61-.17*follow*follow*(3-2*follow));
  const distance=-6+2*seconds+.32*away**3;
  const focal=Math.min(.87*h,1.65*w);
  mesh=!!globalThis.Mesh?.begin();
  if(!mesh){depth.fill(-Infinity);pixels.fill(0)}
  for(let i=0;i<model.length;i++){
   if(place){[points[i][0],points[i][1],points[i][2]]=place(model[i]);continue}
   const [x,y,z]=model[i],scale=focal/Math.max(.35,distance+y),p=points[i];
   p[0]=w*.5+x*scale;p[1]=horizon-(1.65+z)*scale;p[2]=scale*22
  }
  faces.forEach(triangle);
  if(mesh){
   const [x,y,wide,tall]=Mesh.end(spare,1,[0,0,w,h]);ctx.clearRect(0,0,w,h);ctx.drawImage(spare,x,y,wide,tall);
   ctx.save();
   for(let i=0;i<engines.length;i++){
    const [X,Y,z]=points[vertices.length+i],r=Math.max(.65,engines[i][3]*z/22);if(Y+3*r<0||!(r<1e4))continue;
    const glow=ctx.createRadialGradient(X,Y,0,X,Y,3*r);
    for(const at of [0,.1,.2,.35,.5,.7])glow.addColorStop(at,'rgba(60,135,255,'+Math.exp(-9*at*at*.65)+')');glow.addColorStop(1,'rgba(60,135,255,0)');
    ctx.globalCompositeOperation='lighter';ctx.fillStyle=glow;ctx.fillRect(X-3*r,Y-3*r,6*r,6*r);ctx.globalCompositeOperation='source-over';ctx.fillStyle='#bef4ff';ctx.beginPath();ctx.arc(X,Y,.65*r,0,7);ctx.fill()
   }
   ctx.restore();return
  }
  for(let i=0;i<engines.length;i++){
   const [x,y,z]=points[vertices.length+i],r=Math.max(.65,engines[i][3]*z/22);
   if(y+3*r<0)continue;
   for(let j=Math.max(0,Math.floor(y-3*r));j<Math.min(h,y+3*r);j++){
    for(let k=Math.max(0,Math.floor(x-3*r));k<Math.min(w,x+3*r);k++){
     const dist=((k-x)**2+(j-y)**2)/(r*r),glow=Math.exp(-dist*.65);
     if(dist>9)continue;
     const n=(j*w+k)*4;
     if(!pixels[n+3]){pixels[n]=34;pixels[n+1]=119;pixels[n+2]=255;pixels[n+3]=255*glow}
     else{pixels[n]+=glow*65;pixels[n+1]+=glow*139;pixels[n+2]+=glow*245}
     if(dist<.42){pixels[n]=190;pixels[n+1]=244;pixels[n+2]=pixels[n+3]=255}
    }
   }
  }
  ctx.putImageData(frame,0,0)
 }
}
