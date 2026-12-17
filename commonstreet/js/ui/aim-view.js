/* Screen-space controls shared by keyboard, mouse and touch. */
globalThis.AimView=(()=>{
 const button=document.getElementById('aimToggle'),overlay=document.getElementById('aimOverlay');
 let held=false,toggled=false,active=false,scoped=false,mode='',pointer=null;
 let holdTime=0,entering=false;
 const taps=new Set();
 function press(code){
  if(code==='KeyQ'){toggled=false;entering=false;holdTime=0}
  if(code==='KeyS'&&!active){entering=true;holdTime=0;return}
  if(['KeyW','KeyA','KeyS','KeyD'].includes(code))taps.add(code);
 }
 function down(code){return keys[code]||taps.has(code)}
 const point=new THREE.Vector3();
 function reset(){entering=false;holdTime=0;taps.clear();held=toggled=active=scoped=false;pointer=null;mode='';overlay.hidden=true;button.setAttribute('aria-pressed','false')}
 button.addEventListener('click',()=>{toggled=!toggled;canvas.focus({preventScroll:true})});
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('pointerdown',e=>{
  if(e.button===2){held=true;pointer=e.pointerId}
 });
 function release(e){if(pointer===e.pointerId){held=false;pointer=null}}
 window.addEventListener('pointerup',release);
 window.addEventListener('pointercancel',release);
 canvas.addEventListener('lostpointercapture',release);
 function tick(allowed,dt=0){
  const item=player.weapon;
  if(mode&&mode!==item)reset();
  mode=item;
  const ready=allowed&&!player.car&&!player.down&&!player.inWater&&!player.c.body&&item!=='fist'&&cameraMode!==2;
  if(button.hidden===ready)button.hidden=!ready;
  if(!ready){entering=false;taps.clear();if(active||toggled||held)reset();return}
  if(!keys.KeyS)entering=false;
  if(entering&&(holdTime+=dt)>=.24)toggled=true;
  const dx=Number(down('KeyD'))-Number(down('KeyA')),dy=Number(!entering&&down('KeyS'))-Number(down('KeyW'));
  taps.clear();

  if(keys.KeyQ)toggled=false;
  const next=!!(toggled||held||keys.KeyQ),zoom=next&&!!player.optics?.[item];
  if(active!==next||scoped!==zoom){
   active=next;scoped=zoom;
   overlay.hidden=!active;overlay.classList.toggle('scoped',scoped);
   button.setAttribute('aria-pressed',String(active));
   if(active){player.yaw+=lookYaw;camYaw=player.yaw;lookYaw=0}
  }
  const label=player.optics?.[item]?'Scope':'Aim';
  if(button.textContent!==label)button.textContent=label;
  if(active){
   player.c.aim=Math.max(player.c.aim,.2);
   if(dt&&(dx||dy)){
    const step=dt*350/Math.hypot(dx,dy);
    drag(dx*step,dy*step);
   }
  }
 }
 function drag(x,y){
  const scale=scoped?.0017:.0038;
  player.yaw-=x*scale;camYaw=player.yaw;
  lookPitch=clamp(lookPitch+y*scale,-.66,.67);
 }
 function frame(ground){
  const angle=player.yaw,s=Math.sin(angle),c=Math.cos(angle);
  const eye=ground+1.62,side=scoped?0:.48,back=scoped?-.32:1.68;
  const x=player.pos.x,z=player.pos.z,endX=x-s*back-c*side,endZ=z-c*back+s*side;
  const f=cameraClearance(x,eye,z,endX,eye,endZ);
  camera.position.set(lerp(x,endX,f),eye,lerp(z,endZ,f));
  camera.lookAt(camera.position.x+s,eye-Math.tan(lookPitch),camera.position.z+c);
  camera.updateMatrixWorld(true);
 }
 function score(x,y,z,radius){
  point.set(x,y,z).project(camera);
  if(point.z>1||point.z<0)return Infinity;
  const distance=Math.hypot(point.x*innerWidth,point.y*innerHeight)/2;
  const depth=Math.max(.1,camera.position.distanceTo(point.set(x,y,z)));
  const size=radius*innerHeight/(2*depth*Math.tan(camera.fov*Math.PI/360));
  return distance>size+5?Infinity:distance/(size+5)+depth*.004;
 }
 return {press,reset,tick,frame,drag,score,get active(){return active},get scoped(){return scoped}};
})();
