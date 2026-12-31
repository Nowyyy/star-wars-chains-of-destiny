'use strict';
const assert=require('node:assert/strict');
const {interpolate,paginate,validate,DialogueCatalog,DialogueController}=require('../dist/dialogue-engine.js');
async function main(){
 assert.equal(interpolate('Bonjour {nom}',{nom:'Alya'}),'Bonjour Alya');
 assert.equal(interpolate({garcon:'Tu es prêt, {nom}.',fille:'Tu es prête, {nom}.'},{nom:'Alya',genre:'fille'}),'Tu es prête, Alya.');
 assert.equal(interpolate({garcon:'Prêt',fille:'Prête'},{genre:'garcon'}),'Prêt');
 let long='Un texte suffisamment long pour remplir plusieurs pages sans couper les mots et garder toutes les répliques accessibles.';
 let pages=paginate(long,t=>t.length<=27);assert(pages.length>2);assert.equal(pages.join(' '),long);assert(pages.every(p=>p.length<=27));
 assert.deepEqual(paginate('Bonjour.',t=>t.length<=30),['Bonjour.']);
 assert.throws(()=>validate({'quai.ko':[{personnage:'X',texte:42}]}));
 assert.deepEqual(paginate('va ici\u00a0!',x=>x.length<=5),['va','ici\u00a0!'],'espace insécable conservée');
 let calls=0;const good={'quai.test':[{personnage:'Mara',texte:'Salut {nom}'},{personnage:'Toi',texte:{garcon:'Prêt',fille:'Prête'}}]};
 let catalog=new DialogueCatalog([{prefix:'quai',path:'x.json'}],async()=>{calls++;return {ok:true,json:async()=>good}});
 assert.equal((await catalog.get('quai.test')).length,2);await catalog.get('quai.test');assert.equal(calls,1);
 await assert.rejects(catalog.get('quai.absent'),/absent/);await assert.rejects(catalog.get('ailleurs.test'),/inconnu/);
 let bad=new DialogueCatalog([{prefix:'quai',path:'bad.json'}],async()=>({ok:true,json:async()=>{throw Error('JSON invalide')}}));await assert.rejects(bad.get('quai.x'),/JSON invalide/);
 let tick=null,complete=0,current,choiceSet;const timers={setInterval(fn){tick=fn;return 1},clearInterval(){tick=null}};
 const ui={measure:t=>t.length<=15,render:v=>{current={...v}},choices:v=>{choiceSet=v},close:()=>{}};
 let c=new DialogueController(ui,{timers});c.show([{personnage:'Mara',texte:'Salut {nom}'},{personnage:'Toi',texte:{fille:'Je suis prête',garcon:'Je suis prêt'}}],{context:{nom:'Alya',genre:'fille'},onComplete:()=>complete++});
 assert.equal(current.text,'');tick();assert.equal(current.text,'S');c.advance();assert.equal(current.text,'Salut Alya');assert.equal(current.typing,false);c.advance();assert.equal(current.speaker,'Toi');c.advance();assert.equal(current.text,'Je suis prête');c.advance();assert.equal(complete,1);c.advance();assert.equal(complete,1);
 c.show([{personnage:'Marchand',texte:'Bonjour.'},{personnage:'joueur',texte:'Je regarde.'},{personnage:'Marchand',texte:'Très bien.'},{personnage:'Allié',texte:'Allons-y.'}],{context:{nom:'Alya'},onComplete:()=>complete++});let speakers=[];while(c.active){speakers.push(current.speaker);c.advance();c.advance()}assert.deepEqual(speakers,['Marchand','Alya','Marchand','Allié']);assert.equal(complete,2);
 c.show([{personnage:'A',texte:long}],{onComplete:()=>complete++});let observed=[];while(c.active){if(current.typing)c.advance();observed.push(current.text);c.advance()}assert.equal(observed.join(' '),long);assert.equal(complete,3);
 c.show([{personnage:'joueur',emotion:'inquiétude',texte:'Un'},{personnage:'Mara',texte:'Deux'}],{context:{nom:'Alya'}});assert.equal(current.personnage,'joueur');assert.equal(current.emotion,'inquiétude');c.advance();c.advance();assert.equal(current.personnage,'Mara');assert.equal(current.emotion,undefined);c.cancel();
 const word='Geboth'.repeat(65);
 const chunks=paginate(word,t=>t.length<=23);
 assert.equal(chunks.join(''),word);assert(chunks.every(page=>page.length<=23));
 for(const count of [2,3,4]){
  const choices=Array.from({length:count},(_,i)=>['Réponse '+i,()=>{}]);
  choiceSet=null;
  c.show([{personnage:'CT-4092',texte:'Bonjour.'},{personnage:'Aurek Korr',emotion:'colère',texte:long}],{choices});
  for(let n=0;n<1000&&!choiceSet;n++){
   assert(current.typing||!current.last);
   c.advance()
  }
  assert.equal(current.speaker,'Aurek Korr');assert.equal(current.emotion,'colère');
  assert(current.last&&!current.typing);assert.deepEqual(choiceSet,choices);c.cancel()
 }
 let choiceDisplays=0;ui.choices=v=>{choiceSet=v;choiceDisplays++};
 c.show([{personnage:'A',texte:'Oui'}],{choices:[['Quitter',()=>{}]]});
 assert.equal(current.last,true);assert.equal(current.typing,true);assert.equal(choiceDisplays,0);
 c.advance();assert.equal(current.text,'Oui');assert.equal(choiceDisplays,1,'Le choix doit apparaître dès la fin du texte');
 c.advance();assert.equal(choiceDisplays,1,'Continuer ne doit pas créer une étape supplémentaire');c.cancel();assert.equal(c.active,false);
 c.show([{personnage:'A',texte:'Un'},{personnage:'B',texte:'Deux'}]);c.advance();assert.equal(current.last,false);c.advance();assert.equal(current.speaker,'B');c.advance();assert.equal(current.last,true);c.cancel();
 console.log('OK : pagination, mots, répliques, avance, avancement commun aux commandes, variables, variantes, fichiers et erreurs.');
}
main().catch(e=>{console.error(e);process.exit(1)});
