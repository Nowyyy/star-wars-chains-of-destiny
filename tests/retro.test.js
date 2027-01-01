'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('dist/retro.js','utf8');
function load({calm=false,dpr=3}={}){const context={matchMedia:()=>({matches:calm}),devicePixelRatio:dpr,console:{warn(){}}};vm.createContext(context);vm.runInContext(source,context);return [context.Retro,context]}
const [R]=load();
// Préréglages : Fort par défaut, écran cathodique coupé partout, 15 bits
assert.equal(R.choice,'fort');assert.equal(R.ui,false);assert.deepEqual([...R.CHOICES.map(c=>c[1])],['desactive','leger','fort']);
assert(Object.values(R.PRESETS.desactive).every(v=>v===0));assert(Object.values(R.PRESETS).every(p=>p.crt===0));
for(const name of ['leger','fort']){assert.equal(R.PRESETS[name].levels,32);assert(R.PRESETS[name].width>=240&&R.PRESETS[name].width<=320)}
for(const preset of Object.values(R.PRESETS))assert.deepEqual(Object.keys(preset).sort(),Object.keys(R.SLIDERS).sort(),'un curseur par effet');
// Un gros pixel couvre un nombre entier de pixels réels, autour de la largeur visée
for(const [side,dpr] of [[390,3],[430,3],[360,3],[412,2.625],[384,2.8125],[375,2],[414,2],[620,1]])for(const target of [320,240]){
 const n=R.pixelSize(side,dpr,target),width=side*dpr/n;assert(Number.isInteger(n)&&n>=1);assert(width>200&&width<=target*1.1+.01,side+'×'+dpr+' : '+width)
}
assert.equal(R.pixelSize(390,3,0),0);assert.equal(R.pixelSize(390,1,320),1,'petite fenêtre de PC : jamais moins de 200 pixels');
// Choix inconnu refusé, curseurs bornés et indépendants
assert.equal(R.choose('autre'),false);assert.equal(R.choice,'fort');
R.choose('fort');R.set('dither',99);assert.equal(R.values.dither,3);assert.equal(R.values.width,240);R.set('width',0);assert.deepEqual([R.values.width,R.values.levels],[0,32]);R.set('pirate',1);assert(!('pirate' in R.values));
R.choose('fort');assert.equal(R.values.dither,R.PRESETS.fort.dither,'préréglage intact');assert(R.snapStep()>0);
// Animations réduites : pas de tremblement
{const [calm]=load({calm:true});calm.choose('fort');assert.equal(calm.snapStep(),0)}
// Sans WebGL : la scène s'affiche quand même, sur son canvas d'origine
{const [retro,context]=load(),made=[];const el=()=>{const e={style:{},classList:{add(){},toggle(){}},setAttribute(){},after(o){made.push(o)},addEventListener(){},getContext:()=>null};return e};
 context.document={createElement:el};retro.choose('leger');const canvas=el(),view=retro.screen(canvas);
 view.fit(390,844);assert.deepEqual([canvas.width,canvas.height],[293,633],'sans WebGL : directement en basse résolution');view.present();view.present();
 assert.equal(canvas.style.opacity,'');assert.equal(canvas.style.imageRendering,'pixelated');assert.equal(made.length,1);assert.equal(made[0].style.display,'none');
 retro.choose('desactive');view.fit(390,844);view.present();assert.deepEqual([canvas.width,canvas.height,canvas.style.imageRendering],[1170,2532,''])}
// Tremblement : seulement en mouvement, et le même modèle sans effet
{const Rig=require('../dist/combat/rig.js'),Motion=require('../dist/combat/motion.js');const [retro,context]=load();
 context.document={createElement(){const c={getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:im=>c.pixels=im.data})};return c}};
 vm.runInContext(fs.readFileSync('dist/actors.js','utf8')+';globalThis.draw=actor3d',context);
 const rig=Rig.solve(Motion.pose({weapon:'gun'})),shot=moving=>Buffer.from(context.draw(0,1.2,0,true,{rig,key:'k',moving}).pixels);
 retro.choose('desactive');const plain=shot(true);retro.choose('fort');assert(shot(false).equals(plain),'immobile : aucun tremblement');assert(!shot(true).equals(plain),'en mouvement : sommets arrondis')}
// Valeurs de combat : jamais sous l'étiquette d'un adversaire
{const context={};vm.createContext(context);vm.runInContext(fs.readFileSync('dist/combat/tags.js','utf8')+';globalThis.place=(boxes,...a)=>{foeTagBoxes=boxes;return clearOfTags(...a)}',context);
 const tag={x:200,half:45,top:100,bottom:144},low={x:230,half:45,top:150,bottom:194};
 assert.equal(context.place([],200,120,30,15),120);assert.equal(context.place([tag],200,60,30,15),60);assert.equal(context.place([tag],320,120,30,15),120);
 for(const y of [90,120,150]){const at=context.place([tag],200,y,30,15);assert(at-15>=144||at+15<=100)}
 assert(context.place([low,tag],200,120,30,15)-15>=194,'deux étiquettes superposées')}
console.log('OK effet rétro : préréglages, taille des pixels, curseurs, animations réduites, sans WebGL, tremblement, valeurs au-dessus des étiquettes');
