'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {loadAll,AT_ONCE}=require('../dist/accueil/chargement.js');
const wait=ms=>new Promise(done=>setTimeout(done,ms));
(async()=>{
 const warn=console.warn;console.warn=()=>{};
 try{
  // Jamais plus de quatre téléchargements à la fois ; progression croissante jusqu'à 1
  let now=0,most=0;const seen=[],tasks=Array.from({length:17},(_,i)=>({name:'t'+i,run:async()=>{most=Math.max(most,++now);await wait(2+i%3);now--}}));
  let out=await loadAll(tasks,{onProgress:v=>seen.push(v)});
  assert.equal(most,AT_ONCE);assert.equal(seen.length,17);assert.equal(seen.at(-1),1);assert(seen.every((v,i)=>!i||v>seen[i-1]));assert.deepEqual(out,{failed:[],blocked:[]});
  // Une erreur passagère est retentée ; une ressource facultative absente ne bloque pas
  let tries=0;out=await loadAll([{name:'instable',needed:true,run:async()=>{if(++tries<2)throw Error('coupure')}},{name:'facultative',run:async()=>{throw Error('404')}}]);
  assert.equal(tries,2);assert.deepEqual([out.failed.map(t=>t.name),out.blocked.length],[['facultative'],0]);
  // Un décor manquant bloque, et un téléchargement figé finit par être signalé
  out=await loadAll([{name:'decor',needed:true,run:()=>new Promise(()=>{})},{name:'ok',run(){}}],{patience:15});assert.deepEqual(out.blocked.map(t=>t.name),['decor']);
  assert.deepEqual(await loadAll([]),{failed:[],blocked:[]})
 }finally{console.warn=warn}
 // Chaque fichier nommé dans la liste existe, avec la version utilisée ailleurs
 const dist=path.join(__dirname,'../dist'),read=f=>fs.readFileSync(path.join(dist,f),'utf8'),list=read('accueil/ressources.js'),used=['base.css','battle.css','combat.css','intro.css','intro.js','interface/dialogues.js','interface/inventory.js','combat/rewards.js','accueil/accueil.js'].map(read).join('\n');
 const files=[...list.matchAll(/'([\w/-]+\.(?:webp|png)(?:\?v=\w+)?)'/g)].map(m=>m[1]).filter(f=>!f.startsWith('port.'));assert(files.length>=9);
 for(const file of files){assert(fs.existsSync(path.join(dist,file.split('?')[0])),file);assert(used.includes(file),file+' : adresse différente de celle du jeu')}
 // Rien du jeu n'est demandé au démarrage du menu
 for(const file of ['battle-stage.js','exploration/scenery.js'])assert(!/new Image\(\);\s*\w+(\[\w+\])?\.src=/.test(read(file)),file+' charge encore au démarrage');
 console.log('OK chargement : quatre à la fois, progression, reprise, décor manquant et liste des fichiers')
})().catch(error=>{console.error(error);process.exit(1)});
