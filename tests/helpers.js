'use strict';
// Charge le combat dans une VM, avec les fichiers et l'ordre réels de index.html.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const dist=path.join(__dirname,'../dist');
function loadCombat(context){
 const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
 const files=[...html.matchAll(/<script src="([^"?]+)/g)].map(match=>match[1]).filter(file=>['interface/dom.js','interface/icons.js'].includes(file)||file.startsWith('combat/'));
 for(const file of files)vm.runInContext(fs.readFileSync(path.join(dist,file),'utf8'),context,{filename:file})
}
module.exports={loadCombat};
