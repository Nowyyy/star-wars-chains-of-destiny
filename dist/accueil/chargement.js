/* Chargement des ressources du jeu entre le menu principal et la partie. */
(function(root){
 'use strict';
 // Peu de téléchargements à la fois ; une seconde tentative avant d'abandonner.
 const AT_ONCE=4,PATIENCE=25000;
 const patient=(run,ms)=>new Promise((done,fail)=>{const timer=setTimeout(()=>fail(Error('délai dépassé')),ms);Promise.resolve().then(run).then(done,fail).finally(()=>clearTimeout(timer))});
 // tasks : {name, run, needed}. Une ressource facultative manquante n'empêche pas de jouer.
 async function loadAll(tasks,{limit=AT_ONCE,patience=PATIENCE,onProgress=()=>{}}={}){
  const queue=[...tasks],failed=[];let done=0;
  async function worker(){
   for(let task;task=queue.shift();){
    try{await patient(task.run,patience)}catch{try{await patient(task.run,patience)}catch(error){failed.push(task);console.warn('[Chargement]',task.name,error.message)}}
    onProgress(++done/tasks.length)
   }
  }
  await Promise.all(Array.from({length:Math.min(limit,tasks.length)},worker));
  return {failed,blocked:failed.filter(task=>task.needed)}
 }
 root.Loading={loadAll,AT_ONCE};if(typeof module!=='undefined')module.exports=root.Loading;
})(typeof globalThis!=='undefined'?globalThis:this);
