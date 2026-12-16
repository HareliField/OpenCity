/* Animated characters have a moving skin that r128 cannot bound from
 * the rest pose. Test the whole reach in world metres for each camera.
 * No actor, vehicle or light leaves the simulation or loses a tick. */
globalThis.VerveCrowd=(()=>{
 if(!globalThis.VerveSite&&!globalThis.CityView?.full)return null;
 const T=THREE,volume=new T.Frustum(),vp=new T.Matrix4(),body=new T.Sphere(),hidden=[];
 let shadow=null;
 function check(o,p,height,r){
  if(!o?.visible||!p||!Number.isFinite(p.x+p.y+p.z+r))return;
  body.center.copy(p);body.center.y+=height;body.radius=r;
  if(volume.intersectsSphere(body)||shadow?.intersectsSphere(body))return;
  o.visible=false;hidden.push(o);
 }
 function select(scene,c,standardSun=false){
  shadow=standardSun?globalThis.CityView?.fitSun?.(true):null;
  if(standardSun&&!shadow||QUALITY.level!==2||scene.overrideMaterial)return;
  volume.setFromProjectionMatrix(vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
  if(typeof peds!=='undefined')for(const p of peds){
   if(!p.c||p.c.body||p.down>0||p.downT>0||p.c.rag)continue;
   check(p.c.root,p.c.root?.position,.95,2.15);
  }
  if(typeof cars!=='undefined')for(const car of cars){
   const ready=car.mesh?.visible,range=Math.max(3.6,car.spec?.L*.85);
   if(!ready)continue;
   // Headlight spill and detached wheels may extend beyond the chassis.
   // Their owners retain separate bounds.
   if(car.beam?.visible||car.rearGlow?.visible||car.dead||car.hero?.coastal){
    check(car.seatedDriver?.model,car.mesh.position,.95,range);
   }else check(car.mesh,car.mesh.position,.95,range);
  }
  // Laundry basket and damp-floor contact have separate transforms.
  for(const o of scene.children)if(o.userData.personId==='AH-R0001')check(o,o.position,.86,2.62);
  if(typeof ShopShifts!=='undefined')for(const row of ShopShifts.records){
   const o=row.live?.actor?.root;if(o?.parent===scene)check(o,o.position,.93,2.36);
  }
 }
 function restore(){
  for(const o of hidden)o.visible=true;
  hidden.length=0;shadow=null;
 }
 return {select,restore};
})();
