'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(reduced=false){
 let fade=false,ready=0,delay=0,timer=null,removed=false,wakes=0,cancels=0;const classes=new Set(),handlers={};
 const nodes={};for(const key of ['.intro-title img','.intro-skip','.intro-cancel','.intro-crawl > div','.intro-world','.intro-iris'])nodes[key]={addEventListener:(name,fn)=>handlers[key]=fn,focus(){}};
 const logo={animationName:'intro-title',playbackRate:1};
 nodes['.intro-title img'].getAnimations=()=>[logo];
 const animation={animationName:'intro-crawl',playbackRate:1};
 nodes['.intro-crawl > div'].getAnimations=()=>[animation];
 const root={getAnimations:()=>[logo,animation],addEventListener:(name,fn)=>handlers[name]=fn,setPointerCapture(){},className:'',setAttribute(){},set innerHTML(value){this.html=value},classList:{add:name=>classes.add(name)},querySelector:key=>nodes[key],remove(){removed=true}};
 const context={window:{addEventListener:(name,fn)=>handlers[name]=fn,removeEventListener(){}},document:{createElement:()=>root,querySelector:()=>({append(){}})},matchMedia:()=>({matches:reduced}),setTimeout:(fn,ms)=>{delay=ms;timer=fn;return 1},clearTimeout:()=>{timer=null}};
 vm.createContext(context);vm.runInContext(fs.readFileSync('dist/intro.js','utf8'),context);context.showStoryIntro(()=>wakes++,()=>cancels++,value=>{fade=!!value;ready++});
 return {fade:()=>fade,ready:()=>ready,delay:()=>delay,expire:()=>timer(),logo,animation,nodes,classes,handlers,endLogo:()=>handlers['.intro-title img']({animationName:'intro-title'}),removed:()=>removed,wakes:()=>wakes,cancels:()=>cancels};
}
const x=setup();x.endLogo();assert(x.classes.has('crawl'));
x.handlers['.intro-world']({animationName:'intro-world'});assert(!x.classes.has('closing')); // Out-of-order events cannot skip the crawl.
const press={pointerId:1,button:0,target:{closest:()=>null}};
const held=setup();
held.handlers.pointerdown(press);assert.equal(held.logo.playbackRate,8);
held.handlers.pointerup(press);assert.equal(held.logo.playbackRate,1);
held.handlers.pointerdown(press);held.endLogo();
assert(held.classes.has('crawl'));assert.equal(held.animation.playbackRate,8);
held.handlers.pointerup(press);assert.equal(held.animation.playbackRate,1);
x.handlers.pointerdown({...press,target:{closest:()=>true}});assert.equal(x.animation.playbackRate,1);
for(const end of ['pointerup','pointercancel','lostpointercapture','blur']){
 x.handlers.pointerdown(press);
 x.handlers.pointerup({pointerId:2});assert.equal(x.animation.playbackRate,8);
 x.handlers[end](end==='blur'?{}:press);assert.equal(x.animation.playbackRate,1);
}
x.handlers.pointerdown(press);
x.handlers['.intro-crawl > div']({animationName:'intro-crawl'});
assert.equal(x.animation.playbackRate,8);x.handlers.pointerup(press);
assert.equal(x.animation.playbackRate,1);
const y=setup();y.endLogo();assert(!y.classes.has('planet'));y.handlers['.intro-crawl > div']({animationName:'unrelated'});assert(!y.classes.has('planet'));
y.handlers['.intro-crawl > div']({animationName:'intro-crawl'});assert(y.classes.has('planet'));assert.equal(y.wakes(),0);
y.handlers['.intro-world']({animationName:'intro-world'});assert(y.classes.has('closing'));assert.equal(y.wakes(),0);
y.handlers['.intro-iris']({animationName:'intro-iris-close'});assert.equal(y.wakes(),1);assert(y.classes.has('opening'));assert(!y.removed());
y.handlers['.intro-iris']({animationName:'intro-iris-open'});assert(!y.removed());assert.equal(y.ready(),0);assert.equal(y.delay(),2000);
y.expire();assert(y.fade());assert.equal(y.ready(),1);assert(y.removed());assert.equal(y.wakes(),1);
const z=setup();z.nodes['.intro-cancel'].onclick();assert(z.removed());assert.equal(z.cancels(),1);z.endLogo();assert(!z.classes.has('crawl'));
const a=setup(true);assert(a.classes.has('reduced'));a.nodes['.intro-skip'].onclick();assert.equal(a.wakes(),1);assert(a.removed());assert(!a.fade());assert.equal(a.ready(),1);
console.log('OK enchaînement du texte, planète, iris, annulation et mouvement réduit');
