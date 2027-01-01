const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {loadCombat}=require('./helpers');
const ctx={document:{querySelector:()=>null},window:{addEventListener(){}},Image:class{},matchMedia:()=>({matches:false}),performance:{now:()=>0},TeamManagement:require('../dist/team-management'),CombatProgression:require('../dist/progression'),CharacterAttributes:require('../dist/attributes'),CombatCore:require('../dist/combat-core')};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('dist/battle-stage.js','utf8'),ctx);loadCombat(ctx);
const cfg=require('../dist/combat-config.json');
const cam=vm.runInContext('BattleStage.opening',ctx);
for(const units of [cfg.units,[...cfg.units,...cfg.reinforcements],[...cfg.units,...cfg.reinforcements,...cfg.flankers]]){
 for(const r of [.01,.49,.79,.99]){
  const slots=ctx.formation(units,()=>r);
  for(const take of [0,1,2])for(let n=0;n<=100;n++){
   const {x,y,yaw,zoom,project}=cam(390,480,n/100,slots,take);
   for(const X of [0,390])for(const Y of [0,480]){
    const dx=(X-x)/zoom/390-.5,dy=((Y-y)/zoom/480-.63)*1.45;
    const u=.5+dx*Math.cos(yaw)-dy*Math.sin(yaw);
    const v=.63+(dy*Math.cos(yaw)+dx*Math.sin(yaw))/1.45;
    assert(u>=-1e-6&&u<=1.000001&&v>=-1e-6&&v<=1.000001);
   }
   if(n===100){
    assert.equal(zoom,1);
    for(const slot of Object.values(slots)){
     assert(Math.abs(project(slot).x-slot.laneX*390)<1e-6);
     assert(Math.abs(project(slot).y-slot.laneY*480)<1e-6)
    }
   }
  }
 }
}
ctx.battle=ctx.CombatCore.makeBattle(cfg,{random:()=>0});
const run=code=>vm.runInContext(code,ctx);
run('testBattle=battle;combatView.intro={start:0,duration:4200};syncTestBattle=()=>{};battle.setActive(true)');
const before=ctx.battle.snapshot();
for(let n=0;n<4200;n+=50){ctx.tickTestBattle(n);ctx.testBattleAction('shoot')}
assert.deepEqual(ctx.battle.snapshot(),before);
ctx.tickTestBattle(4200);assert.equal(run('combatView.intro'),null);
run('combatView.intro={start:0,duration:4200};finishIntro()');
assert.equal(run('combatView.intro'),null);
console.log('OK cadrage, retour aux positions, commandes et temps suspendus, passage de l’introduction');
for(const key of ['intro/2','intro/4','intro/6','action/hero/second','action/second/hero']){
 const sequence=Array.from({length:6},()=>ctx.nextTake(key));
 assert.equal(new Set(sequence.slice(0,3)).size,3);
 assert.deepEqual(sequence.slice(0,3),sequence.slice(3))
}
// Mises en scène jouées : caméra toujours dans le décor, sans saut hors des coupes, et fin exacte sur le plan de combat
for(let players=1;players<=4;players++)for(let enemies=1;enemies<=4;enemies++)for(const layout of enemies>=3?['line','ring']:['line']){
 const slots=ctx.formation(ctx.buildRoster(cfg,{players,enemies}),()=>.36,layout);
 for(const [w,h] of [[320,390],[390,541],[620,660],[450,320]])for(const take of layout==='ring'?[12,13,14,15]:[10,11,12,13,14,15]){
  let before=null;const name=[take,players,enemies,layout,w].join(' ');
  for(let i=0;i<=200;i++){
   const t=i/200,v=cam(w,h,t,slots,take),views=v.split||[v];
   views.forEach((c,k)=>{
    assert([c.x,c.y,c.zoom].every(Number.isFinite)&&c.zoom>=1,name);
    if(!c.street)assert(c.x<=1e-6&&c.y<=1e-6&&c.x>=w*(1-c.zoom)-1e-6&&c.y>=h*(1-c.zoom)-1e-6,name+' : hors du décor à '+t);
    if(before&&!c.street&&!before[k]?.street)assert(Math.hypot(c.x-before[k].x,c.y-before[k].y)<.09*(w+h)&&Math.abs(c.zoom-before[k].zoom)<.06,name+' : caméra qui saute à '+t)
   });
   for(const u of Object.values(slots)){const q=v.project(u);assert(Number.isFinite(q.x+q.y))}
   before=views
  }
  const end=cam(w,h,1,slots,take);for(const c of end.split||[end])assert(Math.abs(c.zoom-1)<1e-9&&Math.abs(c.x)<1e-6&&Math.abs(c.y)<1e-6,name+' : plan final');
  for(const u of Object.values(slots)){const q=end.project(u);assert(Math.abs(q.x-u.laneX*w)<1e-6&&Math.abs(q.y-u.laneY*h)<1e-6,name+' : place finale')}
 }
}
// Lancement : ordre au hasard, toutes les variantes avant une répétition, jamais deux fois de suite la même
{
 const intro=(ring,units)=>ctx.chooseIntro({atb:{},introMs:4200,orbitMs:6800,units:Array.from({length:units},(_,i)=>({side:i?'enemy':'player'}))},ring,0),orders=new Set();
 for(const [ring,units,all] of [[true,6,[0,1,2,3,4,5,6,7,12,13,14,15]],[false,2,[0,1,2,4,5,6,10,11,12,13,14,15]],[false,4,[0,1,2,3,4,5,6,10,11,12,13,14,15]]]){
  let last=null;orders.clear();
  for(let round=0;round<40;round++){
   const seen=all.map(()=>intro(ring,units).take);assert.deepEqual([...seen].sort((a,b)=>a-b),all,'toutes les variantes');orders.add(seen.join());
   for(const take of seen){assert.notEqual(take,last);last=take}
  }
  assert(orders.size>20,'ordre au hasard');
 }
 let last=null;for(let i=0;i<300;i++){const {take,duration}=intro(false,i%3?4:2);assert.notEqual(take,last);assert.equal(duration,take>=10?run('Openings.LENGTH')[take]:take>=3?5200:4200);last=take}
}
assert.deepEqual(Object.values(ctx.CombatCore.actions).map(a=>a.label),['Bacta','Gros bacta','Grenade','Soin','Protection','Coup de bâton','Coup puissant','Tir','Couverture','Tir à couvert','Quitter la couverture','Rafale','Tentative de fuite'])
console.log('OK alternance des variantes et libellés des six actions');
// Each team shot must include both members. During the orbit all six stay in frame.
for(const [w,h] of [[320,340],[390,490],[620,650],[450,320]]){
 for(const r of [.01,.49,.79,.99]){
  const team=[...cfg.units,...cfg.reinforcements];
  const sides=ctx.formation(team,()=>r);
  const ring=ctx.formation([...team,...cfg.flankers],()=>r);
  for(const take of [0,1,2]){
   for(const t of [.12,.62]){
    const view=cam(w,h,t,sides,take);
    for(const slot of Object.values(sides)){
     if(take!==2&&slot.bot!==(take===1?t<.36:t>.36))continue;
     const p=view.project(slot),s=Math.min(w/163,h/195);
     const x=p.x*view.zoom+view.x,y=p.y*view.zoom+view.y;
     assert(x>15*s*view.zoom&&x<w-15*s*view.zoom);
     assert(y-41*s*view.zoom>0&&y+4*s*view.zoom<h)
    }
   }
   for(let i=0;i<=100;i++){
    const t=i/100,v=cam(w,h,t,ring,take);
    const actors=Object.values(ring),pair=actors.filter(u=>!u.bot).map(v.project);
    if(i>=12&&i<=88){
     assert(Math.abs((pair[0].x+pair[1].x)/2-w*.5)<1e-6);
     assert(Math.abs((pair[0].y+pair[1].y)/2-h*.61)<1e-6)
    }
    for(const u of actors){
     const p=v.project(u),s=Math.min(w/242,h/247);
     assert(p.x>13*s&&p.x<w-13*s&&p.y>41*s&&p.y<h-5*s)
    }
    if(i===100)assert.equal(Math.abs(v.angle),2*Math.PI)
   }
  }
 }
}
console.log('OK équipes complètes et orbite centrée sur quatre formats')
for(let players=1;players<=4;players++)for(let enemies=1;enemies<=4;enemies++){
 const units=ctx.buildRoster(cfg,{players,enemies});
 for(const layout of enemies>=3?['line','ring']:['line']){
  const slots=ctx.formation(units,()=>.36,layout);
  for(const [w,h] of [[320,390],[620,660],[450,320]]){
   const paths=new Set();
   for(const take of layout==='line'?[4,5,6]:[5,6,7]){
    const path=[];
    for(let i=0;i<=100;i++){
     const v=cam(w,h,i/100,slots,take);
     path.push([v.zoom,v.angle,v.x,v.y]);
     for(const u of Object.values(slots)){
      const pt=v.project(u),x=pt.x*v.zoom+v.x,y=pt.y*v.zoom+v.y;
      assert(Number.isFinite(x+y)&&v.zoom>=1);
      if(i===100){
       assert(Math.abs(x-w*u.laneX)<1e-6&&Math.abs(y-h*u.laneY)<1e-6);
       assert(Math.abs(Math.cos(v.angle||0)-1)<1e-6)
      }
     }
    }
    paths.add(JSON.stringify(path))
   }
   assert.equal(paths.size,3)
  }
 }
}
console.log('OK nouvelles introductions, 24 formations, 3 formats')
// The camera rotates the duel axis, not a pair of default idle angles.
for(const layout of ['line','ring']){
 const units=ctx.buildRoster(cfg,{players:2,enemies:4}).map(u=>({...u,hp:50}));
 const slots=ctx.formation(units,()=>.82,layout);
 const hero=units[0],slot=slots[hero.id],look=new Map();
 for(const take of layout==='line'?[0,1,2,3,4,5,6]:[0,1,2,3,4,5,6,7]){
  for(const t of [0,.24,.55,.81,1]){
   const v=cam(390,480,t,slots,take);
   const angle=ctx.watchOpponent(hero,units,slots,look,t*5000,v);
   const dest=slots[look.get(hero.id).target];
   const p=v.project(slot),q=v.project(dest);
   const facing=ctx.viewHeading(angle,p,v,390);
   if(!v.blend||v.blend===1)assert(Math.sin(facing)*(q.x-p.x)>=-1e-6);
  }
 }
 const before=look.get(hero.id).angle,old=look.get(hero.id).target;
 units.find(u=>u.id===old).hp=0;
 assert.equal(ctx.watchOpponent(hero,units,slots,look,6000,null),before);
 assert.notEqual(look.get(hero.id).target,old);
 const after=ctx.watchOpponent(hero,units,slots,look,6400,null);
 assert(Math.cos(after-ctx.battleHeading(slot,slots[look.get(hero.id).target],1))>.99999)
}
