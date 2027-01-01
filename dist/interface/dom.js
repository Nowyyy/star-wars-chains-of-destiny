// Création d'éléments, partagée par le combat et les menus.
function node(tag,cls='',text){
 const el=document.createElement(tag);if(cls)el.className=cls;
 if(text!=null)el.textContent=text;
 return el
}
const ofName=name=>(/^[aeiouyhàâéèêëîïôœùûü]/i.test(name)?'d’':'de ')+name;
const lowerFirst=text=>text[0].toLowerCase()+text.slice(1);
