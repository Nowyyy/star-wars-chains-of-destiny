const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {loadCombat}=require('./helpers');
const context={document:{createElement(){
 const canvas={getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:im=>canvas.pixels=im.data})};
 return canvas
}}};
vm.createContext(context);
vm.runInContext(fs.readFileSync('dist/actors.js','utf8'),context);
for(const id of [0,1,6]){
 const frame=(aim,kick,hit=0)=>{
  const pose={aim,kick,duck:0,fall:0,hit,breath:.125,key:[aim,kick,hit].join(',')};
  const m=context.actor3d(id,id===6?-.77:1,0,true,pose);
  assert(m.muzzle.every(Number.isFinite));
  assert(m.pixels.some(v=>v>0));
  return m.pixels
 };
 const idle=frame(0,0);
 const feet=im=>im.slice(4*208*151);
 assert(feet(idle).some(v=>v>0));
 for(let k=0;k<=8;k++){
  for(const image of [frame(k/8,0),frame(1,k/8),frame(0,0,k/8)])assert.deepEqual(feet(image),feet(idle));
 }
 assert.notDeepEqual(frame(1,1),idle)
}
console.log('OK pieds fixes pendant la visée, le recul et les impacts des trois modèles');
context.document.querySelector=()=>null;
context.window={addEventListener(){}};
context.CombatProgression=require('../dist/progression');context.CharacterAttributes=require('../dist/attributes');
context.TeamManagement=require('../dist/team-management');
loadCombat(context);
for(const id of [0,1,6]){
 const slot={bot:id===6,back:id===1};
 const period=slot.bot?3850:3400;
 let resting,offsets=new Set();
 for(let frame=0;frame<72;frame++){
  const motion=context.idleMotion((frame+.1)*period/72,slot,1);
  const pose={...motion,aim:0,kick:0,hit:0,duck:0,fall:0,key:JSON.stringify(motion),loop:true};
  const m=context.actor3d(id,slot.bot?-.77:1,0,true,pose);
  offsets.add(m.muzzle.join('/'));
  const feet=m.pixels.slice(4*208*151);
  resting??=feet;assert.deepEqual(feet,resting)
 }
 assert(offsets.size>3)
}
for(const [w,h] of [[390,490],[620,650],[320,340]]){
 for(const team of [false,true])for(const sign of [-1,1]){
  const size=Math.min(w/(team?163:134),h/(team?195:142));
  const owner={x:w*(sign>0?.213:.787),y:.752*h,size};
  const enemy={x:w-owner.x,y:(team?.49:.70)*h};
  const d=context.coverPoint(owner,enemy);
  assert(d.x*sign>21*size&&d.x*sign<Math.abs(enemy.x-owner.x)/2);
  assert(Math.abs(d.x*(enemy.y-owner.y)-d.y*(enemy.x-owner.x))<1e-6);
 }
}
console.log('OK boucle de repos, appuis et position de la barricade en duel et en équipe');
