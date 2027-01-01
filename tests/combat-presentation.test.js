'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const {loadCombat}=require('./helpers');
const CombatCore=require('../dist/combat-core.js'),CombatProgression=require('../dist/progression.js'),TeamManagement=require('../dist/team-management.js'),base={...require('../dist/combat-config.json'),atb:null};
function element(tag='div'){
 return {tagName:tag.toUpperCase(),children:[],style:{},hidden:false,disabled:false,textContent:'',className:'',attributes:{},
  classList:{add(){}},remove(){},get firstChild(){return this.children[0]},get childNodes(){return this.children},append(...nodes){this.children.push(...nodes)},replaceChildren(...nodes){this.children=[...nodes]},
  setAttribute(k,v){this.attributes[k]=v},querySelector(selector){return this.children.find(x=>selector==='.'+x.className)||null},click(){if(!this.disabled)this.onclick?.()}};
}
// Le panneau est une boîte : groupe, titre, puis contenu.
async function main(){
 const labels=()=>Array.from(vm.runInContext('combatView.commands',context),b=>b.attributes['aria-label']);
 const command=name=>vm.runInContext('combatView.commands',context).find(b=>b.attributes['aria-label']===name);
 let now=1000,config=JSON.parse(JSON.stringify(base));config.units[0].initiative=100;config.units[1].maxHp=20;
 const panel=element('section'),tag=element(),head=element(),turn=element(),quick=element(),menu=element(),main=element('main'),handler={};
 const nodes={'#panel':panel,'#tag':tag,'header h1':head,'#turn':turn,'#quick':quick,'#menu':menu};
 const before=element('p');panel.append(before);tag.textContent='GEBOTH';head.textContent='Exploration';
 const context={CombatCore,CombatProgression,CharacterAttributes:require('../dist/attributes.js'),TeamManagement,console,Math,performance:{now:()=>now},scene:'walk',zone:'port',heading:0,paused:false,locked:false,transition:null,matchMedia:()=>({matches:true}),
  window:{addEventListener:(name,fn)=>{handler[name]=fn}},document:{createElement:element,querySelector:s=>s==='main'?main:nodes[s]},
  $:s=>nodes[s],panel,fetch:async()=>({ok:true,json:async()=>JSON.parse(JSON.stringify(config))}),
  framePlayer(){},s:{gender:'garcon'},save:()=>false,btn:(label,fn)=>{const b=element('button');b.textContent=label;b.onclick=fn;return b},stop:()=>{},title:(a,b)=>{tag.textContent=a;head.textContent=b},
  init:type=>{context.scene=type;main.className=type;panel.replaceChildren();turn.replaceChildren()}
 };
 vm.createContext(context);loadCombat(context);
 const defaultRoster=vm.runInContext("buildRoster(JSON.parse(JSON.stringify(cfg)),{players:2,enemies:1,layout:'auto'})",(context.cfg=config,context));assert.equal(defaultRoster.find(u=>u.id==='medic').name,'Aurek');
 const oldRandom=Math.random;Math.random=()=>.01;
 try{
  await vm.runInContext('startTestFight()',context);assert.equal(vm.runInContext("testBattle.snapshot().units.find(u=>u.id==='medic').name",context),'Aurek');assert.equal(vm.runInContext("testBattle.snapshot().units.filter(u=>u.side==='player').length",context),2);vm.runInContext('leaveTestFight()',context);
  await vm.runInContext('startTestFight(false,false)',context);let st=vm.runInContext('testBattle.snapshot()',context);assert.equal(st.phase,'player');
  assert.deepEqual(labels(),['Tir','Rafale, 2 charges','Couverture','Objets','Tentative de fuite']);assert(command('Rafale, 2 charges').disabled,'rafale verrouillée sans charges');
  // Simulated touchscreen click: one button action, no HP change before impact.
  const before0=command('Tir');before0.click();st=vm.runInContext('testBattle.snapshot()',context);assert.equal(st.phase,'player','la cible se confirme avant le tir');assert.deepEqual(labels(),['Tir','Annuler']);
  assert.deepEqual({...vm.runInContext("testBattle.preview('hero','shoot','droid')",context)},{accuracy:.85,damage:20},'estimation limitée aux PV restants');
  command('Annuler').click();assert.equal(vm.runInContext('combatView.pick',context),null);command('Tir').click();command('Tir').click();st=vm.runInContext('testBattle.snapshot()',context);assert.equal(st.units[1].hp,20);assert(before0.disabled===false,'previous DOM is detached');
  assert.equal(labels().length,0,'aucune commande pendant une attaque');assert.equal(vm.runInContext('combatView.history.at(-1).text',context),'Tir sur le droïde');
  now=1600;vm.runInContext('tickTestBattle(performance.now())',context);assert.equal(vm.runInContext('testBattle.snapshot().units[1].hp',context),20);
  now=1800;vm.runInContext('tickTestBattle(performance.now())',context);assert.equal(vm.runInContext('testBattle.snapshot().units[1].hp',context),0);
  now=2300;vm.runInContext('tickTestBattle(performance.now())',context);assert.equal(vm.runInContext('testBattle.snapshot().phase',context),'animating','la chute se termine avant l’écran de victoire');
  now=2700;vm.runInContext('tickTestBattle(performance.now())',context);assert.equal(vm.runInContext('testBattle.snapshot().result',context),'victory');
  assert.deepEqual(labels(),['Continuer','Nouveau combat']);
  assert.equal(vm.runInContext("simulationProgress.get('hero').xp",context),50);vm.runInContext('syncTestBattle()',context);assert.equal(vm.runInContext("simulationProgress.get('hero').xp",context),50,'reward granted once');
  now=3000;await command('Nouveau combat').onclick();assert.equal(vm.runInContext('testBattle.snapshot().units[1].hp',context),20);
  // Keyboard shortcut dispatch uses the same action path as the touch control.
  handler.keydown({key:'3',repeat:false,preventDefault(){}});assert.equal(vm.runInContext('testBattle.snapshot().phase',context),'animating');
  assert.equal(labels().length,0);
  now=3500;vm.runInContext('tickTestBattle(performance.now())',context);assert.equal(vm.runInContext('testBattle.snapshot().units[0].covered',context),true);
  now=4000;vm.runInContext('tickTestBattle(performance.now())',context);assert.equal(vm.runInContext('testBattle.snapshot().phase',context),'enemy');
  handler.keydown({key:'1',repeat:false,preventDefault(){}});assert.equal(vm.runInContext('testBattle.snapshot().phase',context),'enemy','keyboard cannot trigger enemy action');
  now=4700;vm.runInContext('tickTestBattle(performance.now())',context);assert.equal(vm.runInContext('testBattle.snapshot().phase',context),'animating');
  assert.equal(labels().length,0,'controls blocked during enemy turn');assert.equal(vm.runInContext('combatView.history.at(-1).name',context),'Toi','la ligne suit l’allié visé');
  now=5500;vm.runInContext('tickTestBattle(performance.now())',context);assert.equal(vm.runInContext('testBattle.snapshot().units[0].hp',context),82);
  now=6000;vm.runInContext('tickTestBattle(performance.now())',context);assert.equal(vm.runInContext('testBattle.snapshot().units[0].covered',context),true);assert.deepEqual(labels(),['Tir à couvert','Quitter la couverture','Objets','Tentative de fuite']);assert.match(vm.runInContext('combatView.history.at(-1).result',context),/^−18 PV$/);
  vm.runInContext('leaveTestFight()',context);assert.equal(context.scene,'walk');assert.equal(panel.children[0],before);assert.equal(head.textContent,'Exploration');
  config.units[0].initiative=0;config.units[0].maxHp=10;config.units[1].initiative=100;now=7000;
  await vm.runInContext('startTestFight(false,false)',context);assert.equal(vm.runInContext('testBattle.snapshot().phase',context),'enemy');
  now=7700;vm.runInContext('tickTestBattle(performance.now())',context);now=8500;vm.runInContext('tickTestBattle(performance.now())',context);now=10100;vm.runInContext('tickTestBattle(performance.now())',context);
  assert.equal(vm.runInContext('testBattle.snapshot().result',context),'defeat');assert.deepEqual(labels(),['Réessayer','Retour au jeu']);command('Retour au jeu').click();assert.equal(context.scene,'walk');
  now=11000;config.units[0].initiative=100;config.units[0].maxHp=100;config.units[1].initiative=0;
  await vm.runInContext('startTestFight(false,true)',context);
  vm.runInContext("testBattleAction('shoot')",context);
  assert.deepEqual(labels(),['Tir','Annuler'],'plusieurs cibles : choix obligatoire');
  assert.deepEqual(vm.runInContext("testBattle.snapshot().units.filter(u=>u.side==='enemy').map(u=>u.name)",context).join(),'Droïde A,Droïde B');
  assert.equal(vm.runInContext('testBattle.snapshot().phase',context),'player');
  vm.runInContext("selectTarget('medic')",context);assert.equal(vm.runInContext('combatView.target',context),'droid','un allié ne peut pas être visé');
  handler.keydown({key:'ArrowRight',repeat:false,preventDefault(){}});assert.equal(vm.runInContext('combatView.target',context),'second');
  handler.keydown({key:'Enter',repeat:false,preventDefault(){}});
  assert.equal(vm.runInContext('testBattle.snapshot().pending.targetId',context),'second');
  assert.equal(vm.runInContext('testBattle.snapshot().phase',context),'animating');
  // The narrative entry uses the same ATB core/animation, but not the simulator's roster, objects or replay.
  vm.runInContext('leaveTestFight()',context);
  config.atb={cycleMs:3600,active:false};
  const encounterUnits=structuredClone(config.units);
  encounterUnits[0].weapon.actions=['shoot'];
  encounterUnits[1].maxHp=20;
  const completed=[];
  context.encounterOptions={units:encounterUnits,escapeChance:null,onComplete:result=>completed.push(result)};
  now=15000;
  assert.equal(await vm.runInContext('startEncounter(encounterOptions)',context),true);
  assert.equal(vm.runInContext('testBattle.snapshot().phase',context),'player');
  assert.equal(vm.runInContext('Object.keys(testBattle.snapshot().inventory).length',context),0,'no free simulation stock');
  assert.deepEqual(labels(),['Tir','Couverture']);
  assert.equal(vm.runInContext('startTestFight(false,true)',context),undefined,'no arbitrary simulator replacement');
  assert.equal(await vm.runInContext('startEncounter(encounterOptions)',context),false,'no concurrent encounter');
  command('Tir').click();command('Tir').click();
  now=17000;vm.runInContext('tickTestBattle(performance.now())',context);
  now=18000;vm.runInContext('tickTestBattle(performance.now())',context);
  assert.equal(vm.runInContext('testBattle.snapshot().result',context),'victory');
  assert.deepEqual(labels(),['Continuer']);
  assert.equal(completed.length,0);
  const continueButton=command('Continuer');continueButton.click();continueButton.click();
  assert.equal(completed.length,1);assert.equal(completed[0].result,'victory');
  assert.equal(context.scene,'walk');assert.equal(panel.children[0],before);
  assert.equal(encounterUnits[1].maxHp,20);assert(!('hp' in encounterUnits[1]),'caller roster stays unchanged');
  assert.equal(vm.runInContext('combatView.encounter',context),null);
  assert.equal(vm.runInContext("simulationProgress.get('hero').xp",context),50,'narrative encounter must not modify simulation progression');
  vm.runInContext("simulationProgress.award([{id:'hero',name:'Toi',side:'player',hp:100},{id:'droid',side:'enemy',hp:0}],'victory')",context);
  assert.equal(vm.runInContext("simulationProgress.get('hero').level",context),2);
  config.units[0].maxHp=100;await vm.runInContext('startTestFight(false,false)',context);assert.equal(vm.runInContext("testBattle.snapshot().units.find(u=>u.id==='hero').maxHp",context),105,'level 2 grants 5 PV in simulation');vm.runInContext('leaveTestFight()',context);
  vm.runInContext("simulationTeam.equip('hero','baton_metal');simulationTeam.setIncluded(false)",context);
  await vm.runInContext('startTestFight()',context);assert.equal(vm.runInContext("testBattle.snapshot().units.find(u=>u.id==='hero').weapon.id",context),'baton_metal');assert.equal(vm.runInContext("testBattle.snapshot().units.filter(u=>u.side==='player').length",context),1);assert(vm.runInContext("testBattle.available('hero').includes('staff_strike')",context));vm.runInContext('leaveTestFight()',context);
  console.log('OK : rencontre narrative ATB, stock isolé, absence de relance et résultat transmis une seule fois après restauration.');
  console.log('OK : interface simulée, clic tactile, raccourci clavier, PV à l’impact, tour automatique, blocage, victoire, défaite, relance et retour.');
 }finally{Math.random=oldRandom}
}
main().catch(e=>{console.error(e);process.exit(1)});
