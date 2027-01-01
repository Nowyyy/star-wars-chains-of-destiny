/* Effet rétro façon PS1 : basse résolution, couleurs limitées, tramage, tremblement et écran cathodique. Réglages ici, affichage dans screen(). */
(function(root){
 'use strict';
 // ---- Réglages. 0 coupe un effet.
 // width : largeur visée en pixels ; levels : niveaux par couleur ; dither : force du tramage ; wobble : tremblement des modèles ; crt : écran cathodique.
 const PRESETS={
  desactive:{width:0,levels:0,dither:0,wobble:0,crt:0},
  leger:{width:320,levels:32,dither:.6,wobble:.4,crt:0},
  fort:{width:240,levels:32,dither:1.5,wobble:1,crt:0}
 };
 const CHOICES=[['Désactivé','desactive'],['Faible','leger'],['Fort','fort']],DEFAULT='fort';
 // Curseurs du mode test : libellé, minimum, maximum, pas, valeur affichée.
 const SLIDERS={
  width:['Résolution',0,400,20,v=>v?v+' px':'Non'],levels:['Couleurs',0,64,8,v=>v?v+' niveaux':'Non'],
  dither:['Tramage',0,3,.1,v=>v?Math.round(v*100)+' %':'Non'],wobble:['Tremblement',0,2,.1,v=>v?Math.round(v*100)+' %':'Non'],crt:['Écran cathodique',0,1,.05,v=>v?Math.round(v*100)+' %':'Non']
 };
 // Grille des sommets à 100 %, en pixels du modèle (4 par unité).
 const SNAP=2;
 /* Qualité, baissée toute seule si l'appareil ne suit pas : density, pixels par point sans effet ; smooth, taille du rendu avant réduction en gros pixels (anti-aliasing) ; detail, précision des modèles. */
 const QUALITY=[{density:3,smooth:2,detail:1},{density:2,smooth:2,detail:.75},{density:1.5,smooth:1,detail:.6}];
 let choice=DEFAULT,values={...PRESETS[DEFAULT]},includeUi=false,version=0;
 const calm=root.matchMedia?.('(prefers-reduced-motion: reduce)'),ratio=()=>root.devicePixelRatio||1;
 /* Côté d'un gros pixel, en pixels réels de l'écran : toujours entier, pour des carrés tous égaux.
    « side » : petit côté de la scène en pixels CSS, pour garder la même taille téléphone couché. */
 function pixelSize(side,dpr,target){
  if(!target)return 0;
  const device=side*dpr;let n=Math.max(1,Math.round(device/target));
  if(device/n>target*1.1&&device/(n+1)>=200)n++;
  return n
 }
 // Surveille la fluidité : une fenêtre de 45 images trop lente baisse la qualité. Si rien ne s'améliore, l'appareil est bridé ailleurs : on revient.
 const pace={level:0,locked:false,last:0,times:[],before:0};
 function watch(now){
  const gap=now-pace.last;pace.last=now;if(pace.locked||gap<=0||gap>250){if(gap>250)pace.times=[];return}
  if(pace.times.push(gap)<45)return;
  const mean=pace.times.reduce((a,b)=>a+b)/45;pace.times=[];
  if(pace.before){if(mean>pace.before*.88){pace.level--;pace.locked=true;pace.before=0;version++;return}pace.before=0}
  if(mean>23&&pace.level<QUALITY.length-1){pace.before=mean;pace.level++;version++}
 }
 const snapStep=()=>calm?.matches?0:SNAP*values.wobble;
 function changed(){version++;syncUi()}
 function choose(name){if(!PRESETS[name])return false;choice=name;values={...PRESETS[name]};changed();return true}
 function set(name,value){if(!(name in SLIDERS)||!Number.isFinite(value))return;const [,min,max]=SLIDERS[name];values[name]=Math.min(max,Math.max(min,value));changed()}
 // ---- Couleurs et tramage, sur la carte graphique
 const VERTEX='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
 const FRAGMENT=`precision highp float;uniform sampler2D scene;uniform vec2 size,anchor;uniform float levels,dither;
 float grid2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
 void main(){
  vec4 col=texture2D(scene,gl_FragCoord.xy/size);
  vec2 cell=mod(floor(vec2(gl_FragCoord.x,size.y-gl_FragCoord.y))-anchor,4.);
  float dots=(grid2(cell*.5)*.25+grid2(cell)+.03125-.5)*dither,top=levels>0.?levels-1.:31.;
  vec3 c=col.rgb+dots/top;
  if(levels>0.)c=floor(c*top+.5)/top;
  gl_FragColor=vec4(clamp(c,0.,1.),col.a);
 }`;
 function painter(out){
  const gl=out.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false});if(!gl)return null;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,VERTEX],[gl.FRAGMENT_SHADER,FRAGMENT]]){const part=gl.createShader(type);gl.shaderSource(part,source);gl.compileShader(part);gl.attachShader(program,part)}
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const at=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,0,0);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  // Lecture au centre de quatre pixels du rendu : leur moyenne exacte, c'est l'anti-aliasing avant la pixelisation.
  for(const [name,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,name,value);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  const spot=name=>gl.getUniformLocation(program,name),size=spot('size'),levels=spot('levels'),dither=spot('dither'),anchor=spot('anchor');
  return (source,W,H,still)=>{
   if(out.width!==W||out.height!==H){out.width=W;out.height=H}
   gl.viewport(0,0,out.width,out.height);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
   gl.uniform2f(size,out.width,out.height);gl.uniform1f(levels,values.levels);gl.uniform1f(dither,values.dither);gl.uniform2f(anchor,...still);gl.drawArrays(gl.TRIANGLES,0,3)
  }
 }
 /* Affichage d'un canvas de jeu. fit() fixe sa taille avant le dessin, present() le montre avec les effets.
    Le canvas d'origine garde sa place et ses touches ; les calques posés dessus les laissent passer. */
 function screen(source){
  let out=null,paint=null,broken=false,text=null,pen=null,written=false,crt=null,w=0,h=0,block=0,step=1,still=[0,0];
  const layer=(tag,after)=>{const el=document.createElement(tag);el.className='retro-layer';el.setAttribute('aria-hidden','true');after.after(el);return el};
  function prepare(){
   try{
    out=layer('canvas',source);paint=painter(out);
    out.addEventListener('webglcontextlost',()=>{broken=true});
    if(!paint)throw Error('WebGL absent')
   }catch(error){broken=true;console.warn('[Effet rétro]',error.message)}
  }
  const view={
   density:1,low:false,glow:1,
   // Pixels du canvas par unité du repère courant.
   unit(c){const m=c.getTransform();return Math.hypot(m.a,m.b)},
   fit(width,height){
    const dpr=ratio();w=width;h=height;block=pixelSize(Math.min(w,h),dpr,values.width);view.low=block>0;
    if(block&&!broken&&!paint)prepare();
    step=block&&!broken?QUALITY[pace.level].smooth:1;
    view.density=block?dpr/block*step:Math.min(QUALITY[pace.level].density,dpr);
    // Les halos se mesurent en pixels du canvas : même taille à l'écran quelle que soit la résolution.
    view.glow=view.density/Math.min(2,dpr);
    const size=n=>block?Math.ceil(n*view.density/step-.01)*step:Math.round(n*view.density),W=size(w),H=size(h),resized=source.width!==W||source.height!==H;
    if(resized){source.width=W;source.height=H}
    still=[0,0];
    if(written){pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,text.width,text.height);written=false}
    return resized
   },
   // Cale le décor sur la grille des pixels affichés : il ne scintille pas quand la caméra avance.
   // « camera » : le motif du tramage suit aussi le décor, au lieu de glisser dessus.
   align(c,camera=false){
    const m=c.getTransform();if(camera)still=[m.e,m.f].map(v=>((Math.round(v/step)%4)+4)%4);
    c.setTransform(m.a,m.b,m.c,m.d,view.round(m.e),view.round(m.f))
   },
   round:v=>Math.round(v/step)*step,
   // Calque net pour les textes de la scène, au-dessus des étiquettes. Rend le pinceau et sa densité.
   ink(c){
    const density=Math.min(3,ratio());
    if(!text){text=layer('canvas',out||source);text.classList.add('scene-ink');pen=text.getContext('2d')}
    const W=Math.round(w*density),H=Math.round(h*density);if(text.width!==W||text.height!==H){text.width=W;text.height=H}
    written=true;pen.globalAlpha=c.globalAlpha;return [pen,density]
   },
   present(now=0){
    watch(now);
    const wanted=(block>0||values.levels>0||values.dither>0)&&!broken;
    if(wanted&&!paint)prepare();
    const shown=wanted&&!broken;
    if(shown)try{paint(source,source.width/step,source.height/step,still)}catch(error){broken=true;console.warn('[Effet rétro]',error.message)}
    const over=shown&&!broken;
    source.style.imageRendering=block?'pixelated':'';source.style.opacity=over?'0':'';
    if(out){
     out.style.display=over?'':'none';out.style.imageRendering=block?'pixelated':'';
     // Chaque gros pixel couvre un nombre entier de pixels réels ; le léger dépassement est rogné.
     out.style.width=block?source.width/view.density+'px':'';out.style.height=block?source.height/view.density+'px':''
    }
    if(values.crt>0&&!includeUi){crt??=layer('i',text||out||source);crt.classList.add('retro-crt');lines(crt,block)}
    if(crt)crt.style.display=values.crt>0&&!includeUi?'':'none'
   },
   get version(){return version}
  };
  return view
 }
 // Lignes calées sur les gros pixels, ou de deux pixels réels en haute résolution.
 function lines(el,block){el.style.setProperty('--line',(block||2)/ratio()+'px');el.style.setProperty('--crt',values.crt)}
 // ---- Essai : toute l'interface passe dans un filtre équivalent
 function syncUi(){
  if(!root.document?.body)return;
  const on=includeUi&&Object.values(values).some(Boolean),html=document.documentElement;html.classList.toggle('retro-ui',on);
  let svg=document.querySelector('#retro-defs'),crt=document.querySelector('body>.retro-crt');
  if(!on){svg?.remove();crt?.remove();return}
  const main=document.querySelector('main'),dpr=ratio(),n=pixelSize(Math.min(main.clientWidth,main.clientHeight),dpr,values.width),u=1/dpr,p=Math.max(1,n)*u,f=v=>+v.toFixed(5);
  let steps='',last='SourceGraphic';
  if(n>1){
   // Un pixel réel prélevé par case, puis étalé sur toute la case par doublements.
   steps+=`<feFlood x="${f(Math.floor(n/2)*u)}" y="${f(Math.floor(n/2)*u)}" width="${f(u)}" height="${f(u)}" flood-color="#000"/><feComposite x="0" y="0" width="${f(p)}" height="${f(p)}"/><feTile result="grille"/><feComposite in="SourceGraphic" in2="grille" operator="in" result="e0"/>`;
   last='e0';let size=1,i=1;
   for(const axis of ['dx','dy']){size=1;while(size<n){const move=Math.min(size,n-size);steps+=`<feOffset in="${last}" ${axis}="${f(move*u)}" result="o"/><feMerge result="e${i}"><feMergeNode in="${last}"/><feMergeNode in="o"/></feMerge>`;last='e'+i++;size+=move}}
   steps+=`<feOffset in="${last}" dx="${f(-Math.floor(n/2)*u)}" dy="${f(-Math.floor(n/2)*u)}" result="blocs"/>`;last='blocs'
  }
  const top=(values.levels||32)-1;
  if(values.dither){
   const order=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],cells=order.map((v,i)=>`<rect x="${i%4}" y="${i>>2}" width="1" height="1" fill="rgb(${Array(3).fill(Math.round((v+.5)*16)).join()})"/>`).join('');
   const tile='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4" shape-rendering="crispEdges">${cells}</svg>`),force=values.dither/top;
   steps+=`<feImage href="${tile}" x="0" y="0" width="${f(4*p)}" height="${f(4*p)}" preserveAspectRatio="none" result="motif"/><feTile in="motif" result="trame"/><feComposite in="${last}" in2="trame" operator="arithmetic" k2="1" k3="${f(force)}" k4="${f(-force/2)}" result="points"/>`;last='points'
  }
  if(values.levels){const table=Array.from({length:values.levels},(_,i)=>f(i/top)).join(' ');steps+=`<feComponentTransfer in="${last}">${['R','G','B'].map(k=>`<feFunc${k} type="discrete" tableValues="${table}"/>`).join('')}</feComponentTransfer>`}
  if(!svg){svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.id='retro-defs';svg.setAttribute('aria-hidden','true');document.body.append(svg)}
  svg.innerHTML=`<filter id="retro-filter" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">${steps||'<feOffset/>'}</filter>`;
  if(values.crt&&!crt){crt=document.createElement('i');crt.className='retro-layer retro-crt';document.body.append(crt)}
  if(crt){crt.hidden=!values.crt;lines(crt,n)}
 }
 root.addEventListener?.('resize',()=>{if(includeUi)syncUi()});
 root.Retro={PRESETS,CHOICES,DEFAULT,SLIDERS,pixelSize,snapStep,choose,set,screen,includeUi(on){includeUi=!!on;changed()},
  get choice(){return choice},get values(){return {...values}},get ui(){return includeUi},
  get quality(){return QUALITY[pace.level]},
  // Essai et contrôles : qualité fixe, de 0 (la meilleure) à 2.
  lockQuality(level){pace.level=level;pace.locked=true;version++}};
 if(typeof module!=='undefined')module.exports=root.Retro;
})(typeof globalThis!=='undefined'?globalThis:this);
