const assert=require('node:assert/strict');
const {makeBattle}=require('../dist/combat-core');
const cfg=require('../dist/combat-config.json');
const init=(team=false)=>makeBattle(cfg,{random:()=>0,units:team?[...cfg.units,...cfg.reinforcements]:cfg.units});
let b=init();
const state=()=>b.snapshot();
const act=(key,target)=>{
 const u=state().current;
 assert(b.queue(u,key,target));
 assert(!b.advance(6000));
 b.impact();b.complete()
};
assert.equal(state().current,'hero');
assert(!b.advance(10000));
act('cover');
assert.equal(state().phase,'charging');
assert(!b.queue('hero','shoot','droid'));
assert(!b.advance(900));
assert(b.advance(1200));
assert.equal(state().current,'droid');
act('shoot','hero');
assert.equal(state().units[0].hp,82);
assert(b.advance(2000));
assert.equal(state().current,'hero');
assert(state().units[0].covered);
b.setActive(true);assert(b.advance(5000));
assert.equal(state().current,'droid');
act('shoot','hero');
assert.equal(state().current,'hero');
assert.equal(state().units[0].gauge,1);
for(const team of [false,true]){
 b=init(team);
 for(let i=0;i<200&&!state().result;i++){
  if(state().phase==='charging'){b.advance(4000);continue}
  const id=state().current;
  assert(state().units.find(u=>u.id===id).hp>0);
  const attack=b.available(id).includes('staff_strike')?'staff_strike':'shoot';
  act(attack,b.targets(id,attack)[0])
 }
 assert.equal(state().result,'victory');
 assert(!b.advance(5000))
}
console.log('OK ATB en duel et équipe, attente, interruption, protection et fin de partie');
b=makeBattle({...cfg,units:cfg.units.map(u=>u.id==='hero'?{...u,maxHp:5}:u)},{random:()=>0});
b.setActive(true);b.advance(6000);act('shoot','hero');
assert.equal(state().result,'defeat');
b=init();assert.equal(state().result,null);
const ctx={Image:class{},matchMedia:()=>({matches:false})};
require('node:vm').runInNewContext(require('node:fs').readFileSync('dist/battle-stage.js','utf8')+';this.cam=BattleStage.camera',ctx);
const action={actorId:'hero',targetId:'droid',action:'burst',hit:true,impactAt:.62};
for(const [w,h] of [[390,560],[620,650],[320,340]]){
 const poses={hero:{x:.24*w,chest:.62*h},droid:{x:.76*w,chest:.45*h}};
 for(let i=0;i<=100;i++){
  const t=i/100;action.hitApplied=t>=.62;
  const {zoom,x,y}=ctx.cam(w,h,action,t,poses);
  assert(x<=0&&y<=0&&x+w*zoom>=w-1e-6&&y+h*zoom>=h-1e-6);
  if(!i||i===100)assert.equal(zoom,1);
  if(i===25||i===65){
   const u=i===25?poses.hero:poses.droid;
   assert(zoom>1.3&&u.x*zoom+x>0&&u.x*zoom+x<w&&u.chest*zoom+y>0&&u.chest*zoom+y<h);
  }
 }
}
console.log('OK défaite, relance et cadrage sur trois formats');
