/* Catalogue d'essai : chaque entrée représente un objet unique du groupe. */
(function(root){
 'use strict';
 const slots=[{id:'weapon',label:'Arme'},{id:'outfit',label:'Tenue'},{id:'gear',label:'Équipement'}];
 const items=[
  {id:'fusil_test',slot:'weapon',label:'Blaster E-5',short:'Le blaster',icon:'icons/blaster-e5.webp',description:'Tir, tir à couvert et rafale.',weapon:{id:'fusil_test',actions:['shoot','cover_shot','burst']}},
  {id:'baton_metal',slot:'weapon',label:'Bâton métallique',short:'Le bâton',icon:'icons/baton-metal.webp',description:'Coup de bâton et coup puissant.',weapon:{id:'baton_metal',actions:['staff_strike','staff_heavy']}}
 ];
 root.EquipmentCatalog={slots,items};if(typeof module!=='undefined')module.exports=root.EquipmentCatalog;
})(typeof globalThis!=='undefined'?globalThis:this);
