'use strict';
// Charge les scripts d'un dossier de dist/ dans une VM, dans l'ordre réel de index.html.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const dist=path.join(__dirname,'../dist');
function loadScripts(folder,context){
 const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
 const files=[...html.matchAll(/<script src="([^"?]+)/g)].map(match=>match[1]).filter(file=>file.startsWith(folder+'/'));
 if(!files.length)throw Error('Aucun script chargé depuis '+folder);
 for(const file of files)vm.runInContext(fs.readFileSync(path.join(dist,file),'utf8'),context,{filename:file})
}
module.exports={loadScripts};
