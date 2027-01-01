/* Dialogue data and controller. No quest state is stored in this module. */
(function(root){
 'use strict';
 function interpolate(value,context={}){
  let selected=value;
  if(value&&typeof value==='object')selected=value[context.genre==='fille'?'fille':'garcon']??value.garcon??value.fille??'';
  return String(selected??'').replace(/\{([\wÀ-ÿ]+)\}/g,(all,key)=>context[key]==null?all:String(context[key]));
 }
 function paginate(text,fits){
  // Les espaces insécables restent dans le mot : « ici ! » ne se coupe pas.
  const tokens=String(text).match(/[^ \t\r\n]+|\n/g)||[];let pages=[],current='';
  for(const token of tokens){const candidate=token==='\n'?current+'\n':current+(current&&!current.endsWith('\n')?' ':'')+token;
   if(fits(candidate)){current=candidate;continue}
   if(current.trim())pages.push(current.trim());current=token==='\n'?'':token;
   // Split only a word that cannot fit on a page by itself.
   if(current.trim()&&!fits(current)){
    let part='';
    for(const ch of current){
     if(part&&!fits(part+ch)){pages.push(part);part=''}
     part+=ch
    }
    current=part
   }
  }
  if(current.trim()||!pages.length)pages.push(current.trim());return pages;
 }
 function validate(doc){
  if(!doc||typeof doc!=='object'||Array.isArray(doc))throw Error('Le fichier doit contenir un objet JSON.');
  for(const [id,lines] of Object.entries(doc)){
   if(!/^[a-z0-9_]+(?:\.[a-z0-9_]+)*$/.test(id)||!Array.isArray(lines)||!lines.length)throw Error('Dialogue invalide : '+id);
   for(const line of lines){if(!line||typeof line!=='object'||typeof line.personnage!=='string'||!(typeof line.texte==='string'||(line.texte&&typeof line.texte==='object'&&!Array.isArray(line.texte)&&Object.values(line.texte).every(t=>typeof t==='string'))))throw Error('Réplique invalide : '+id)}
  }return doc;
 }
 class DialogueCatalog{
  constructor(files,fetcher){this.files=files;this.fetcher=fetcher;this.cache=new Map()}
  // Télécharge tous les fichiers d'avance ; un échec sera retenté à la demande.
  preload(){return Promise.all(this.files.map(f=>this.get(f.prefix+'.').catch(()=>{})))}
  async get(id){const match=this.files.find(f=>id.startsWith(f.prefix+'.'));if(!match)throw Error('Identifiant inconnu : '+id);
   if(!this.cache.has(match.path)){const pending=this.fetcher(match.path).then(r=>{if(!r.ok)throw Error('Fichier inaccessible : '+match.path);return r.json()}).then(validate).catch(e=>{this.cache.delete(match.path);throw e});this.cache.set(match.path,pending)}
   const doc=await this.cache.get(match.path);if(!doc[id])throw Error('Dialogue absent : '+id);return doc[id];
  }
 }
 // UI contract: ui.render({speaker,text,typing,more}); ui.measure(text); ui.choices(...); ui.close().
 class DialogueController{
  constructor(ui,{interval=18,timers=root}={}){this.ui=ui;this.interval=interval;this.timers=timers;this.active=false;this.timer=null;this.serial=0}
  show(lines,{context={},onComplete=()=>{},choices=[]}={}){
   this.cancel();this.active=true;this.lines=lines;this.context=context;this.onComplete=onComplete;this.choices=choices;this.line=0;this.completed=false;this.choicesVisible=false;this.prepareLine();return true;
  }
  prepareLine(){if(!this.active)return;const line=this.lines[this.line];this.speaker=interpolate(line.personnage==='joueur'?'{nom}':line.personnage,this.context);this.full=interpolate(line.texte,this.context);this.pages=paginate(this.full,t=>this.ui.measure(t));this.page=0;this.startPage()}
  startPage(){this.clear();this.visible=0;this.typing=true;this.current=this.pages[this.page];this.render();if(!this.current){this.typing=false;this.render();return}this.timer=this.timers.setInterval(()=>{if(!this.active)return;this.visible=Math.min(this.current.length,this.visible+1);if(this.visible>=this.current.length){this.clear();this.typing=false}this.render()},this.interval)}
  render(){const last=this.page===this.pages.length-1&&this.line===this.lines.length-1;this.ui.render({speaker:this.speaker,personnage:this.lines[this.line].personnage,emotion:this.lines[this.line].emotion,text:this.current.slice(0,this.visible),page:this.current,typing:this.typing,more:!this.typing,last,choicesVisible:this.choicesVisible});if(last&&!this.typing&&this.choices.length&&!this.choicesVisible){this.choicesVisible=true;this.ui.choices(this.choices,()=>this.finish())}}
  advance(){if(!this.active)return false;if(this.typing){this.clear();this.visible=this.current.length;this.typing=false;this.render();return true}
   if(this.page+1<this.pages.length){this.page++;this.startPage();return true}
   if(this.line+1<this.lines.length){this.line++;this.prepareLine();return true}
   if(this.choices.length){if(!this.choicesVisible){this.choicesVisible=true;this.ui.choices(this.choices,()=>this.finish())}return true}this.finish();return true;
  }
  finish(){if(!this.active||this.completed)return;this.completed=true;let done=this.onComplete;this.cancel();this.ui.close();done()}
  cancel(){this.clear();this.active=false;this.serial++}
  clear(){if(this.timer!==null){this.timers.clearInterval(this.timer);this.timer=null}}
 }
 root.DialogueCore={interpolate,paginate,validate,DialogueCatalog,DialogueController};
 if(typeof module!=='undefined')module.exports=root.DialogueCore;
})(typeof globalThis!=='undefined'?globalThis:this);
