/* Mise en scène du menu principal : regards, gestes et passages de vaisseaux. Calcul pur, sans affichage ; temps en secondes. */
(function(root){
 'use strict';
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
 // Position des deux amis, en fraction de la largeur.
 const SEATS={hero:.345,aurek:.645};
 const EVERY=[45,90],FIRST=[9,16],SHIP=17,ACT_EVERY=[13,26];
 // Instants d'un passage, comptés depuis l'apparition du vaisseau.
 const CUES={aurek:1.3,hero:2.5,point:[4.2,8.2],glance:[12,14.9],answer:[13,15.5],end:17};
 const ACTS={jambes:7,appui:8,regard:5.5};
 // Va vers sa cible en accélérant puis en ralentissant, sans dépasser ni s'arrêter net.
 function ease(memory,target,dt,time){
  const w=2/time,x=w*dt,k=1/(1+x+.48*x*x+.235*x*x*x),gap=memory.at-target,pull=(memory.speed+w*gap)*dt;
  memory.speed=(memory.speed-w*pull)*k;memory.at=target+(gap+pull)*k;return memory.at
 }
 const window=(t,from,to,rise,fall=rise)=>smooth((t-from)/rise)*(1-smooth((t-to)/fall));
 function createDirector(random=Math.random){
  const pick=([a,b])=>a+(b-a)*random(),memory={};
  let t=0,ship=null,nextShip=pick(FIRST),act=null,nextAct=pick(ACT_EVERY),last=null;
  const follow=(name,target,dt,time)=>ease(memory[name]??={at:target,speed:0},target,dt,time);
  function plan(){
   if(!ship&&t>=nextShip&&!act)ship={start:t,right:random()<.65,height:random(),climb:.4+.6*random(),point:random()<.5};
   if(ship&&t-ship.start>=SHIP){ship=null;nextShip=t+pick(EVERY)-SHIP;nextAct=t+pick(ACT_EVERY)}
   // Un geste à la fois, jamais deux fois le même, et jamais juste avant un vaisseau.
   if(!ship&&!act&&t>=nextAct&&nextShip-t>10){const names=Object.keys(ACTS).filter(n=>n!==last);last=names[Math.floor(random()*names.length)%names.length];act={name:last,start:t}}
   if(act&&t-act.start>=ACTS[act.name]){act=null;nextAct=t+pick(ACT_EVERY)}
  }
  function update(dt){
   t+=dt;plan();
   const since=ship?t-ship.start:-1,progress=ship?clamp(since/(CUES.glance[0]+1)):0,x=ship?(ship.right?-.16+1.34*progress:1.16-1.34*progress):.5;
   const doing=name=>act?.name===name?t-act.start:-1,out={};
   for(const [who,seat,inward,period,phase] of [['hero',SEATS.hero,1,4.9,0],['aurek',SEATS.aurek,-1,4.1,1.9]]){
    const slow=(rate,shift)=>Math.sin(t*rate+phase*1.7+shift);
    // Au repos : l'horizon, avec de lents écarts.
    let yaw=inward*.1+.1*slow(.19,0)+.05*slow(.47,2),pitch=.02+.035*slow(.23,1),time=1.15;
    const cue=CUES[who];
    if(ship&&since>=cue&&since<CUES.glance[0]+(who==='hero'?.9:0)){yaw=clamp((x-seat)*1.25,-.8,.8);pitch=.25+.1*ship.height;time=.75}
    const glance=CUES[who==='aurek'?'glance':'answer'];
    if(ship&&since>=glance[0]&&since<glance[1]||doing('regard')>=(who==='aurek'?.2:1.2)&&doing('regard')<(who==='aurek'?3.6:4)){yaw=inward*1.18;pitch=-.01;time=.95}
    const prop=who==='hero'&&doing('appui')>=0?window(doing('appui'),.3,5.2,1.6,2):0;
    const legs=who==='aurek'&&doing('jambes')>=0?window(doing('jambes'),.2,5.4,1,1.4)*Math.sin(doing('jambes')*3.1):0;
    const point=who==='aurek'&&ship?.point?window(since,CUES.point[0],CUES.point[1],1.1,1.3):0;
    const breath=Math.sin(t*2*Math.PI/period+phase),look=follow(who+'yaw',yaw,dt,time),up=follow(who+'pitch',pitch,dt,time*1.1);
    out[who]={yaw:look,pitch:up,roll:.035*slow(.31,3)-.05*look,breath:.19*breath,shrug:.1*breath+.07*slow(.27,4),
     lean:.55+.16*slow(.13,5)-.75*prop+.12*up,sway:.018*slow(.11,1)-.012*look+.012*legs,prop,legs,point,
     aim:[clamp((x-seat)*1.6,-.8,.8),.95],blink:((t+phase*2)%5.3)<.13,
     wind:.34+.26*Math.sin(t*.37+phase*.2)+.16*Math.sin(t*.9+1),gust:t*1.25+phase}
   }
   return {time:t,ship:ship?{progress:since/SHIP,x:ship.right?-.16+1.34*(since/(CUES.glance[0]+1)):1.16-1.34*(since/(CUES.glance[0]+1)),right:ship.right,height:ship.height,climb:ship.climb}:null,act:act?.name||null,...out}
  }
  return {update,next:()=>nextShip,call:()=>{if(!ship){act=null;nextShip=t}},perform(name){if(!ship&&ACTS[name]){act={name,start:t};nextShip=Math.max(nextShip,t+12)}},force(options){Object.assign(ship||{},options)}}
 }
 root.TitleScene={createDirector,SEATS,EVERY,SHIP,CUES,ACTS};if(typeof module!=='undefined')module.exports=root.TitleScene;
})(typeof globalThis!=='undefined'?globalThis:this);
