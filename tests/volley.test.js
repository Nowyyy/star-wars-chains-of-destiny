const assert=require('node:assert/strict'),vm=require('node:vm');
const {loadCombat}=require('./helpers');
const ctx={document:{querySelector:()=>null},window:{addEventListener(){}},performance:{now:()=>0},TeamManagement:require('../dist/team-management'),CombatProgression:require('../dist/progression'),CharacterAttributes:require('../dist/attributes'),CombatCore:require('../dist/combat-core')};
vm.createContext(ctx);
loadCombat(ctx);
const cfg=require('../dist/combat-config.json');cfg.momentum.initial=2;
for(const hit of [true,false]){
 ctx.cfg=cfg;
 ctx.battle=ctx.CombatCore.makeBattle(cfg,{random:()=>hit?0:.99});
 const a=vm.runInContext("testBattle=battle;combatView.config=cfg;syncTestBattle=()=>{};testBattleAction('burst');combatView.anim",ctx);
 assert.equal(a.impacts.length,3);
 assert.equal(a.impactAt,a.impacts[2]);
 for(const [k,t] of a.impacts.entries()){
  assert(Math.abs(t-a.shots[k]-.12)<1e-8);
  assert.equal(ctx.hitResponse(a,t+.035)>0,hit);
  ctx.tickTestBattle((t+.001)*a.duration);
  assert.equal(ctx.battle.snapshot().units[1].hp,hit&&k===2?55:95)
 }
 ctx.tickTestBattle(a.duration);
}
for(const sign of [-1,1]){
 const slot={sign,bot:sign<0,laneX:sign>0?.2:.8,laneY:.55};
 for(const laneY of [.25,.55,.85]){
  const target={laneX:1-slot.laneX,laneY};
  const angle=ctx.battleHeading(slot,target,1);
  assert(Math.abs(Math.sin(angle)*(target.laneY-slot.laneY)*1.45-Math.cos(angle)*(target.laneX-slot.laneX))<1e-9);
  assert.equal(Math.sign(Math.sin(angle)),sign)
 }
}
console.log('OK trois impacts, dégâts uniques, raté et orientation des deux camps');
for(const fromX of [30,200])for(const targetX of [30,200])if(fromX!==targetX){
 for(const size of [1,2.4])for(let i=0;i<3;i++){
  const target={x:targetX,y:180,top:180-35*size,size};
  const miss=ctx.missedShotEndpoint({x:fromX},target,i);
  assert(miss.y<target.top);
  assert.equal(Math.sign(miss.x-target.x),Math.sign(target.x-fromX));
  assert(Math.abs(miss.x-target.x)<=6*size+1e-8);
 }
}
console.log('OK tirs ratés proches au-dessus de la cible, des deux côtés');
