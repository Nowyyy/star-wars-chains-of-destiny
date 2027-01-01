'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {Mips,Mesh}=require('../dist/smooth.js');
// Après choix de la version réduite, il ne reste jamais plus de la moitié à réduire, et rien n'est agrandi sans raison
for(let scale=.03;scale<4;scale+=.01){const n=Mips.depthFor(scale),left=scale*2**n;assert(left>.55||n===5);if(n)assert(left<=1.1+1e-9,'échelle '+scale)}
assert.equal(Mips.depthFor(1),0);assert.equal(Mips.depthFor(.3),1);assert.equal(Mips.depthFor(.2),2);
// Sans WebGL ni document : le tracé logiciel prend le relais
{const warn=console.warn;console.warn=()=>{};assert.equal(Mesh.begin(),false);assert.equal(Mesh.begin(),false);console.warn=warn}
// Qualité : baisse si c'est lent, reste si cela aide, revient si cela n'aide pas
function load(){const context={matchMedia:()=>({matches:false}),devicePixelRatio:3,console};vm.createContext(context);vm.runInContext(fs.readFileSync('dist/retro.js','utf8'),context);
 const el=()=>({style:{},classList:{add(){},toggle(){}},setAttribute(){},after(){},addEventListener(){},getContext:()=>null});context.document={createElement:el};const R=context.Retro,canvas=el(),view=R.screen(canvas);R.choose('desactive');let now=1000;
 return {R,view,canvas,run(gap,n=45){for(let i=0;i<n;i++){now+=gap;view.fit(390,844);view.present(now)}}}}
{const g=load();g.run(16,300);assert.equal(g.R.quality.density,3,'fluide : qualité entière');
 g.run(400,20);assert.equal(g.R.quality.density,3,'une pause ne compte pas')}
{const g=load();g.run(40,46);assert.equal(g.R.quality.density,2);g.run(18,200);assert.equal(g.R.quality.density,2,'le gain est gardé');assert.equal(g.canvas.width,780)}
{const g=load();g.run(33.4,46);assert.equal(g.R.quality.density,2);g.run(33.4,46);assert.equal(g.R.quality.density,3,'appareil bridé à 30 images par seconde : qualité rendue');g.run(33.4,300);assert.equal(g.R.quality.density,3)}
{const g=load();g.run(90,46);g.run(50,45);g.run(30,45);g.run(18,90);assert.equal(g.R.quality.density,1.5,'très lent : deux paliers')}
// Le décor se cale sur la grille affichée
{const g=load();g.view.fit(390,844);let got;g.view.align({getTransform:()=>({a:3,b:0,c:0,d:3,e:10.4,f:-7.6}),setTransform:(...v)=>{got=v}});assert.deepEqual(got,[3,0,0,3,10,-8])}
console.log('OK images lisses : versions réduites, secours logiciel, qualité automatique, calage');
