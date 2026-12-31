(function(root){
 'use strict';
 function direction(x,y,rect){
  if(!rect||rect.width<=0||rect.height<=0||x<rect.left||y<rect.top||x>rect.right||y>rect.bottom)return {};
  const dx=(x-(rect.left+rect.width/2))/(rect.width/2),dy=(y-(rect.top+rect.height/2))/(rect.height/2),dead=.28;
  return {l:dx< -dead,r:dx>dead,u:dy< -dead,d:dy>dead};
 }
 root.PadDirection={direction};if(typeof module!=='undefined')module.exports=root.PadDirection;
})(typeof globalThis!=='undefined'?globalThis:this);
