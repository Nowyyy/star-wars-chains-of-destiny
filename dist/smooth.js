/* Images sans brisures : modèles 3D tracés par la carte graphique avec anti-aliasing, et décors réduits par versions plus petites précalculées. */
(function(root){
 'use strict';
 const create=()=>document.createElement('canvas');
 // ---- Modèles : mêmes triangles et mêmes couleurs que le tracé logiciel, qui reste le secours sans WebGL
 const Mesh=(()=>{
  const VERTEX='attribute vec3 p;attribute vec3 col;uniform vec4 box;uniform vec2 deep;varying vec3 v;void main(){v=col;gl_Position=vec4((p.x-box.x)*box.z-1.,1.-(p.y-box.y)*box.w,(deep.x-p.z)*deep.y-1.,1.);}';
  const FRAGMENT='precision mediump float;varying vec3 v;void main(){gl_FragColor=vec4(v,1.);}';
  let gl=null,sheet=null,tried=false,lost=false,extra=1,box=null,deep=null,room=0,count=0,floats=null,bytes=null,low=null,high=null;
  function start(){
   tried=true;
   try{
    sheet=create();gl=sheet.getContext('webgl',{alpha:true,antialias:true,depth:true,stencil:false});if(!gl)return;
    sheet.addEventListener('webglcontextlost',()=>{lost=true});
    const program=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,VERTEX],[gl.FRAGMENT_SHADER,FRAGMENT]]){const part=gl.createShader(type);gl.shaderSource(part,source);gl.compileShader(part);gl.attachShader(program,part)}
    gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl=null;return}
    gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    for(const [name,size,type,normal,at] of [['p',3,gl.FLOAT,false,0],['col',3,gl.UNSIGNED_BYTE,true,12]]){const spot=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(spot);gl.vertexAttribPointer(spot,size,type,normal,16,at)}
    box=gl.getUniformLocation(program,'box');deep=gl.getUniformLocation(program,'deep');
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.enable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);
    // Sans anti-aliasing matériel : tracé deux fois plus grand, puis réduit.
    extra=gl.getContextAttributes().antialias?1:2;grow(4096)
   }catch(error){gl=null;console.warn('[Modèles]',error.message)}
  }
  function grow(size){const old=floats;room=size;const store=new ArrayBuffer(size*48);floats=new Float32Array(store);bytes=new Uint8ClampedArray(store);if(old)floats.set(old)}
  // Ouvre un modèle. Faux : pas de WebGL, l'appelant trace lui-même.
  function begin(){if(!tried)start();if(!gl||lost)return false;count=0;low=[1e9,1e9,1e9];high=[-1e9,-1e9,-1e9];return true}
  function tri(a,b,d,red,green,blue){
   if(count===room)grow(room*2);
   let at=count++*12;
   for(const p of [a,b,d]){
    for(let i=0;i<3;i++){const v=p[i];floats[at+i]=v;if(v<low[i])low[i]=v;if(v>high[i])high[i]=v}
    const c=at*4+12;bytes[c]=red;bytes[c+1]=green;bytes[c+2]=blue;at+=4
   }
  }
  /* Trace dans « out », recadré au plus juste. « scale » : pixels par unité de dessin. « frame » : cadre [x, y, x2, y2] à ne pas dépasser. Rend [x, y, largeur, hauteur] en unités de dessin. */
  function end(out,scale,frame=null){
   if(!count){out.width=out.height=1;return [0,0,1,1]}
   if(frame)for(const i of [0,1]){low[i]=Math.max(low[i],frame[i]);high[i]=Math.min(high[i],frame[i+2])}
   if(low[0]>=high[0]||low[1]>=high[1]){out.width=out.height=1;return [0,0,1,1]}
   const x=Math.floor(low[0])-1,y=Math.floor(low[1])-1;let w=Math.ceil(high[0])+1-x,h=Math.ceil(high[1])+1-y;
   scale=Math.min(scale,1600/Math.max(w,h)/extra);
   const W=Math.ceil(w*scale),H=Math.ceil(h*scale),SW=W*extra,SH=H*extra;w=W/scale;h=H/scale;
   if(sheet.width<SW||sheet.height<SH){sheet.width=Math.max(sheet.width,SW+63&~63);sheet.height=Math.max(sheet.height,SH+63&~63)}
   gl.viewport(0,0,SW,SH);gl.scissor(0,0,SW,SH);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform4f(box,x,y,2/w,2/h);gl.uniform2f(deep,high[2]+1,2/(high[2]-low[2]+2));
   gl.bufferData(gl.ARRAY_BUFFER,floats.subarray(0,count*12),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,count*3);
   out.width=W;out.height=H;out.getContext('2d').drawImage(sheet,0,sheet.height-SH,SW,SH,0,0,W,H);
   return [x,y,w,h]
  }
  return {begin,tri,end}
 })();
 // ---- Décors : versions deux fois plus petites, calculées une fois
 const levels=new WeakMap();
 function smaller(image,depth){
  if(!levels.has(image))levels.set(image,[image]);const list=levels.get(image);
  while(list.length<=depth){
   const from=list.at(-1),w=from.naturalWidth||from.width,h=from.naturalHeight||from.height,to=create();to.width=Math.max(1,w+1>>1);to.height=Math.max(1,h+1>>1);
   const pen=to.getContext('2d');pen.imageSmoothingEnabled=true;pen.drawImage(from,0,0,to.width,to.height);list.push(to)
  }
  return list[depth]
 }
 // Nombre de réductions à prendre pour une échelle donnée : ce qui reste à réduire ne saute aucun pixel.
 const depthFor=scale=>{let n=0;while(scale<=.55&&n<5){scale*=2;n++}return n};
 // Remplace drawImage(image, x, y, w, h) : choisit la version adaptée à la taille réelle à l'écran.
 function drawArt(g,image,x,y,w,h){
  const m=g.getTransform(),scale=Math.hypot(m.a,m.b)*Math.abs(w)/(image.naturalWidth||image.width);
  g.drawImage(scale>0?smaller(image,depthFor(scale)):image,x,y,w,h)
 }
 // ---- Sol en perspective de l'intro encerclée : chaque point lit sa propre place dans le carrelage
 const Floor=(()=>{
  const VERTEX='attribute vec2 p;varying vec2 at;void main(){at=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const FRAGMENT=`precision highp float;varying vec2 at;uniform sampler2D tile;uniform vec4 cam;
  void main(){
   float ratio=(at.y-.40)/.28;if(ratio<.02)discard;
   float z=(1.-1./ratio)/.78,a=(at.x-.5)/(.94*ratio);
   vec2 spot=vec2(cam.x-z*cam.w+a*cam.z,cam.y+(z*cam.z+a*cam.w)/1.94);
   gl_FragColor=vec4(texture2D(tile,spot*vec2(800./1024.,768./720.)).rgb,1.);
  }`;
  let gl=null,sheet=null,tried=false,lost=false,cam=null;
  function start(tile){
   tried=true;
   try{
    sheet=create();gl=sheet.getContext('webgl',{alpha:true,antialias:false,depth:false});if(!gl)return;
    sheet.addEventListener('webglcontextlost',()=>{lost=true});
    const program=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,VERTEX],[gl.FRAGMENT_SHADER,FRAGMENT]]){const part=gl.createShader(type);gl.shaderSource(part,source);gl.compileShader(part);gl.attachShader(program,part)}
    gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl=null;return}
    gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const spot=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(spot);gl.vertexAttribPointer(spot,2,gl.FLOAT,false,0,0);cam=gl.getUniformLocation(program,'cam');
    // Texture carrée : condition des mipmaps et de la répétition.
    const square=create();square.width=square.height=1024;square.getContext('2d').drawImage(tile,0,0,1024,1024);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,square);gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    const sharp=gl.getExtension('EXT_texture_filter_anisotropic');if(sharp)gl.texParameteri(gl.TEXTURE_2D,sharp.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
   }catch(error){gl=null;console.warn('[Sol]',error.message)}
  }
  // Rend un canvas W × H, ou null sans WebGL.
  return {draw(tile,W,H,{cx,cy,angle}){
   if(!tried)start(tile);if(!gl||lost)return null;
   if(sheet.width!==W||sheet.height!==H){sheet.width=W;sheet.height=H}
   gl.viewport(0,0,W,H);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform4f(cam,cx,cy,Math.cos(angle),Math.sin(angle));gl.drawArrays(gl.TRIANGLES,0,3);return sheet
  }}
 })();
 root.Mesh=Mesh;root.Floor=Floor;root.Mips={draw:drawArt,depthFor,smaller};if(typeof module!=='undefined')module.exports={Mesh,Mips:root.Mips};
})(typeof globalThis!=='undefined'?globalThis:this);
