'use strict';
// Affichage des dialogues ; la logique est dans dialogue-engine.js.
const DIALOGUE_FILES=[
 {prefix:'quai',path:'dialogues/lieux/quai.json'},
 {prefix:'maison',path:'dialogues/lieux/maison.json'},
 {prefix:'mine',path:'dialogues/lieux/mine.json'}
];
const dialogueCatalog=new DialogueCore.DialogueCatalog(DIALOGUE_FILES,url=>fetch(url));
let dialogueController=null, dialogueRequest=0;
function dialogueContext(){return {nom:s.playerName||'Toi',genre:s.gender==='fille'?'fille':'garcon',planete:planeteCourante()?.nom||'Geboth'}}

// Visible vertical bounds in each 320px WebP, excluding transparent padding.
function framePlayer(el,gender,emotion){
 el.style.backgroundImage='url("portraits/joueur/'+gender+'-'+emotion+'.webp?v=bustes137")';
 el.style.backgroundSize='100% 100%';
 el.style.backgroundPosition='center bottom';
}
function dialogueUI(actor=0,helmet=false){
 init('story');$('#menu').disabled=true;
 panel.innerHTML='<div class="dialogue-head"><div class="face" role="img"></div><small></small></div><p class="dialogue-copy" aria-live="polite"></p><div class="stack"></div>';
 const face=panel.querySelector('.face'),speaker=panel.querySelector('small'),copy=panel.querySelector('.dialogue-copy'),stack=panel.querySelector('.stack');
 const measure=copy.cloneNode();measure.removeAttribute('aria-live');measure.classList.add('dialogue-measure');panel.append(measure);
 const next=btn('Afficher tout',()=>dialogueController?.advance());stack.append(next);
 const emotions=['neutre','sourire','inquietude','tristesse','colere'];
 let previous;
 function portrait(state){
  const who=state.personnage,requested=String(state.emotion||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
  let emotion=emotions.includes(requested)?requested:'neutre';
  const key=JSON.stringify([who,emotion,s.gender]);if(previous===key)return;previous=key;
  face.className='face';face.removeAttribute('style');
  if(who==='joueur'){
   const gender=s.gender==='fille'?'fille':'garcon';
   framePlayer(face,gender,emotion);
   if(emotion!=='neutre'){
    const probe=new Image();
    probe.onerror=()=>{if(previous===key){framePlayer(face,gender,'neutre');face.setAttribute('aria-label',state.speaker+' · neutre')}};
    probe.src='portraits/joueur/'+gender+'-'+emotion+'.webp?v=bustes137'
   }
  }else if(/^aurek(?: korr)?$/i.test(who)){
   face.classList.add('aurek-face');face.style.setProperty('--aurek-x',emotions.indexOf(emotion)*25+'%')
  }else if(/^CT-\d+/i.test(who)||(helmet&&who!=='Mara'&&!who.startsWith('Venn'))){
   face.classList.add('clone-face');emotion='neutre'
  }else{
   const row=who==='Mara'?1:who.startsWith('Venn')?2:actor;
   const column={sourire:1,colere:2}[emotion]||0;
   if(!column)emotion='neutre';
   face.style.backgroundPosition=(column*100/3)+'% '+(row*100/3)+'%'
  }
  face.setAttribute('aria-label',state.speaker+' · '+emotion)
 }
 const ui={
  measure(text){
   measure.style.width=copy.getBoundingClientRect().width+'px';measure.textContent=text;
   return measure.scrollHeight<=copy.clientHeight
  },
  render(state){
   speaker.textContent=state.speaker;portrait(state);copy.textContent=state.text;
   const end=state.last&&!state.typing;
   next.textContent=state.typing?'Afficher tout':end?'Fermer':'Continuer';
   next.classList.toggle('dialogue-end',end)
  },
  choices(options){
   stack.replaceChildren();stack.classList.add('answers');
   for(const [label,fn] of options)stack.append(btn(label,()=>{dialogueController?.cancel();dialogueController=null;ui.close();fn()}));
   stack.scrollTop=0;stack.firstChild?.focus({preventScroll:true})
  },
  close(){panel.onclick=null;measure.remove()}
 };
 panel.onclick=e=>{if(!e.target.closest('button, input, select, a'))dialogueController?.advance()};
 return ui;
}
function showDialogueLines(lines,{onComplete=explore,choices=[],actor=0,helmet=false}={}){
 dialogueController?.cancel();const ui=dialogueUI(actor,helmet);dialogueController=new DialogueCore.DialogueController(ui,{interval:dialogueDelay});
 dialogueController.show(lines,{context:dialogueContext(),choices,onComplete:()=>{dialogueController=null;onComplete()}});
}
// Start a reusable dialogue by stable id; missing files do not trap the player.
async function playDialogue(id,{onComplete=null,choices=[],actor=0,helmet=false,fallback=null,afterClose=null}={}){
 const previousScene=scene, previousNodes=[...panel.childNodes], previousClass=document.querySelector('main').className;
 const resumePrevious=()=>{
  const returning=!!aurekDialogue&&previousScene==='walk'&&zone==='port';
  if(returning){const now=performance.now(),from=CompanionPlacement.fraction(aurekDialogue,now);aurekDialogue={...aurekDialogue,phase:'return',started:now,from};paused=true;stop()}else aurekDialogue=null;
  scene=previousScene;document.querySelector('main').className=previousClass;revealHud();panel.replaceChildren(...previousNodes);panel.onclick=null;$('#menu').disabled=locked||returning;
 };
 onComplete=onComplete||(()=>{resumePrevious();afterClose?.()});
 const request=++dialogueRequest;stop();init('story');$('#menu').disabled=true;panel.innerHTML='<p>Chargement…</p>';
 try{const lines=await dialogueCatalog.get(id);if(request!==dialogueRequest)return;showDialogueLines(lines,{onComplete,choices,actor,helmet})}
 catch(error){console.warn('[Dialogue]',error.message);if(request!==dialogueRequest)return;if(fallback)showDialogueLines(fallback,{onComplete,choices,actor,helmet});else{flash('Dialogue indisponible.');onComplete()}}
}
