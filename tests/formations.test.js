const assert=require('node:assert/strict'),vm=require('node:vm');
const {loadCombat}=require('./helpers');
const ctx={TeamManagement:require('../dist/team-management'),CombatProgression:require('../dist/progression'),CharacterAttributes:require('../dist/attributes'),document:{querySelector:()=>null},window:{addEventListener(){}}};
vm.createContext(ctx);
loadCombat(ctx);
const cfg=require('../dist/combat-config.json');
let seed=17;
const random=()=>((seed=seed*16807%2147483647)/2147483647);
for(const units of [cfg.units,[...cfg.units,...cfg.reinforcements],[...cfg.units,...cfg.reinforcements,...cfg.flankers]]){
 const sides=new Set(), surrounded=units.length===6;
 for(let n=0;n<200;n++){
  const slots=ctx.formation(units,random);
  const players=Object.values(slots).filter(s=>!s.bot),bots=Object.values(slots).filter(s=>s.bot);
  sides.add(Math.sign(slots.hero.laneY-slots.droid.laneY));
  for(const [w,h] of [[320,330],[390,490],[620,650],[450,320]]){
   const size=Math.min(w/({2:134,4:163,6:242}[units.length]),h/({2:142,4:195,6:247}[units.length]));
   for(const u of Object.values(slots)){
    u.x=w*u.laneX;u.y=h*u.laneY;u.size=size;
    assert(u.y>.4*h&&u.y<.89*h);
   }
   for(const p of players){
    if(surrounded){
     assert.equal(bots.filter(b=>b.laneY<.45).length,1);
     assert.equal(bots.filter(b=>b.laneY>.8).length,1);
     assert.equal(bots.filter(b=>b.laneX<.2).length,1);
     assert.equal(bots.filter(b=>b.laneX>.8).length,1);
    }else assert(bots.every(b=>b.x>p.x));
    for(const b of bots){
     const d=ctx.coverPoint(p,b);
     // A 22-unit crate and a 19-unit swept weapon envelope do not intersect.
     if(!surrounded)assert(Math.abs(d.x)/size>=30);
     else assert(Math.hypot(d.x,d.y/.32)>30*size);
     assert(Math.abs(d.x)<Math.abs(b.x-p.x)/2);
     assert(Math.abs(d.x*Math.cos(d.angle)-d.y/.32*Math.sin(d.angle))<1e-6);
     const heading=ctx.battleHeading(p,b,1);
     assert.equal(Math.sign(Math.sin(heading)),Math.sign(b.x-p.x));
    }
   }
  }
 }
 assert.equal(sides.size,2)
}
console.log('OK 600 formations, 4 formats, quatre directions et dégagement du canon');
