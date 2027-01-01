(function(root){
 'use strict';
 const DEAD=.22;
 // Joystick : déplacement du bouton (rayon 1 au plus) et direction parmi huit.
 function stick(x,y,rect){
  const idle={x:0,y:0,keys:{}};
  if(!rect||rect.width<=0||rect.height<=0)return idle;
  const dx=(x-(rect.left+rect.width/2))/(rect.width/2),dy=(y-(rect.top+rect.height/2))/(rect.height/2),length=Math.hypot(dx,dy);
  const reach=Math.max(1,length),knob={x:dx/reach,y:dy/reach,keys:{}};
  if(length<DEAD)return knob;
  const sector=Math.round(Math.atan2(dy,dx)/(Math.PI/4)),ux=Math.round(Math.cos(sector*Math.PI/4)),uy=Math.round(Math.sin(sector*Math.PI/4));
  knob.keys={l:ux<0,r:ux>0,u:uy<0,d:uy>0};
  return knob
 }
 root.PadDirection={stick};if(typeof module!=='undefined')module.exports=root.PadDirection;
})(typeof globalThis!=='undefined'?globalThis:this);
