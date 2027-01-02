'use strict';
const assert=require('node:assert/strict');
const {mineStep,plan}=require('../dist/transitions.js');
const px=p=>[p.x*1712/850,p.y*919];
const walk=(p,dx,dy,n=400)=>{let to=null;for(let i=0;i<n&&!to;i++){const q=mineStep(p.x,p.y,dx,dy);to=q.to;p={x:q.x,y:q.y}}return {...p,to}};
const at=(x,y)=>({x:x*850/1712,y:y/919});
// La bordure du trottoir commence à 750 px : la route reste inaccessible partout.
for(let x=0;x<=1712;x+=20)for(const dx of [-3,0,3]){const [,y]=px(walk(at(x,700),dx,.01));assert(y<=746,'route inaccessible')}
assert(px(walk(at(600,700),-3,0))[0]>=239,'camion à gauche');
assert(px(walk(at(1200,740),3,0))[0]<=1467,'rocher à droite');
assert(px(walk(at(800,700),0,-.01))[1]>=635,'façade');
for(let x=1210;x<=1430;x+=20)for(const dx of [-.5,0,.5])assert.equal(walk(at(x,680),dx,-.01).to,'galerie','toute la largeur du tunnel, depuis '+x);
assert.equal(walk(at(285,700),0,-.01).to,'corridor');
assert.equal(walk(at(800,700),0,-.01).to,null);assert.equal(walk(at(1300,700),0,-.01).to,'galerie','tunnel vers la galerie');
const [x,y]=plan('corridor','mine',at(0,0)).enter.at(-1),stay=mineStep(x,y,0,0);
assert(Math.hypot(stay.x-x,stay.y-y)<1e-9,'arrivée sur le sol');
console.log('OK route interdite, camion, rocher, façade et arche de la mine')
