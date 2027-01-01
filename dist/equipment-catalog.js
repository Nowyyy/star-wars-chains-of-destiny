/* Catalogue d'essai : un objet par entrée, en un seul exemplaire sauf « quantity ». */
(function(root){
 'use strict';
 const slots=[{id:'weapon',label:'Arme'},{id:'outfit',label:'Tenue'},{id:'gear',label:'Équipement'}];
 const items=[
  {id:'fusil_test',slot:'weapon',label:'Blaster E-5',short:'Le blaster',icon:'icons/blaster-e5.webp',description:'Permet de tirer à couvert.',weapon:{id:'fusil_test',actions:['shoot','cover_shot','burst']}},
  {id:'baton_metal',slot:'weapon',label:'Bâton métallique',short:'Le bâton',icon:'icons/baton-metal.webp',description:'Permet de frapper au corps à corps.',weapon:{id:'baton_metal',actions:['staff_strike','staff_heavy']}},
  {id:'tenue_mine',slot:'outfit',label:'Tenue de mine',short:'La tenue',quantity:2,feminine:true,icon:'icons/tenue-mine.webp',description:'Tenue de travail des mineurs.'},
  {id:'lunettes_mineur',slot:'gear',label:'Lunettes de mineur',short:'Les lunettes',quantity:2,plural:true,icon:'icons/lunettes-mineur.webp',description:'Protègent les yeux dans la mine.'}
 ];
 root.EquipmentCatalog={slots,items};if(typeof module!=='undefined')module.exports=root.EquipmentCatalog;
})(typeof globalThis!=='undefined'?globalThis:this);
