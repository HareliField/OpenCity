// Loose single-volume objects only. Cannon retains the mass, angular inertia,
// transform, gravity, seabed and every solid contact, including deck undersides.
globalThis.CoastalFloat=(()=>{
 // Effective sealed fractions of collision volume, estimated for the props.
 // The cup is open; a soaked receipt displaces little more than its fibres.
 // A 67 mm wide PET cylinder narrows at the shoulder and neck.
 const displacement={'receiving-carton':.74,'sealed-bottle':.65,barrel:.94,
  Cup:.045,Receipt:.038,ballast:1};
 const water={},q=new CANNON.Quaternion(),arm=new CV(),centre=new CV(),torque=new CV();
 function eligible(row,b){
  return !!(row&&Object.hasOwn(displacement,row.t)&&!row.held&&!row.anchored&&
   (!row.kit||row.fragment&&b.assembly?.parts[0]?.node.userData.litter)&&
   b.type===CANNON.Body.DYNAMIC&&b.mass>0&&b.collisionResponse&&!b.isTrigger&&
   b.shapes.length===1&&b.shapes[0].collisionResponse&&
   (b.shapes[0].halfExtents||b.shapes[0].radiusTop));
 }
 function passBarrier(b){return b.prop?.body===b&&eligible(b.prop,b);}
 function dry(row){
  row.inWater=false;
  if(row.sea)row.sea.fraction=0;
 }
 function apply(row,dt,t,w,onSplash){
  if(!row||!w||!Object.hasOwn(displacement,row.t))return;
  const b=row.body;
  if(!b||!eligible(row,b)||!(dt>0)||!Number.isFinite(t)){dry(row);return;}
  // Fixed solver ticks in the city. Do not integrate a whole paused frame.
  dt=Math.min(1/24,dt);
  const p=b.position,v=b.velocity,r=b.boundingRadius;
  const fall=Math.max(0,-v.y*dt);
  if(p.x+r<(p.z>=HARBOR.basin.z0?HARBOR.basin.x0:W+53)||p.y-r-fall>1.1){
   dry(row);return;
  }
  const sea=CoastalSea.sample(p.x,p.z,t,w,water);
  if(!(sea.depth>0)||p.y-r-fall>sea.y+.04){dry(row);return;}
  const shape=b.shapes[0],h=shape.halfExtents;
  const x=h?h.x:shape.radiusTop,y=h?h.y:shape.height*.5,z=h?h.z:x;
  const volume=h?8*x*y*z:Math.PI*x*x*2*y;
  const ratio=1025*volume*displacement[row.t]/b.mass;
  const sx=clamp(sea.slopeX,-.8,.8),sz=clamp(sea.slopeZ,-.8,.8);
  // Project the local box axes onto the inclined free surface. Integrate the
  // pressure in eight half-size cells, retaining the wet centre of buoyancy.
  b.quaternion.mult(b.shapeOrientations[0],q);
  b.quaternion.vmult(b.shapeOffsets[0],centre);
  arm.set(-sx,1,-sz);q.conjugate(torqueRotation).vmult(arm,arm);
  const span=Math.max(.004,x*Math.abs(arm.x)+y*Math.abs(arm.y)+z*Math.abs(arm.z));
  const immersion=sea.y-p.y-centre.y+sx*centre.x+sz*centre.z;
  const gap=-span-immersion;
  // At speed a small body can cross the surface AND the thin sand collider
  // within one tick. Integrate quadratic drag only over the wet part of its
  // travel. Keep the last fraction of bed clearance for Cannon's contact.
  if(fall>.025&&gap<fall){
   const air=Math.max(0,gap);
   const wet=Math.log1p(8*(fall-air))/8;
   const allowed=air+Math.min(wet,.80*sea.depth);
   if(gap>=0)v.y=-allowed/dt;
   else v.y=Math.max(v.y,-Math.max(.003,.8*(sea.depth+gap))/dt);
  }
  if(gap>=0){dry(row);return;}
  let fraction=0,tx=0,tz=0;
  for(let i=0;i<8;i++){
   arm.set(i&1?x*.5:-x*.5,i&2?y*.5:-y*.5,i&4?z*.5:-z*.5);
   q.vmult(arm,arm);
   const part=.125*clamp(.5+(immersion-arm.y+sx*arm.x+sz*arm.z)/span,0,1);
   fraction+=part;tx-=(arm.z+centre.z)*part;tz+=(arm.x+centre.x)*part;
  }
  if(!(fraction>0)){dry(row);return;}
  const state=row.sea??={lastSplash:-Infinity};
  const contiguous=row.inWater&&t>state.time&&t-state.time<.06&&
   Math.abs(p.x-state.x)+Math.abs(p.z-state.z)<1;
  const rise=contiguous?(sea.y-state.height-sx*(p.x-state.x)-sz*(p.z-state.z))/(t-state.time):0;
  const vy=clamp(rise,-1.4,1.4);
  if(!row.inWater&&fall>1.25*dt&&p.y+span>=sea.y-fall&&
     t-state.lastSplash>.42&&onSplash){
   onSplash(p.x,sea.y,p.z,Math.min(12,fall/dt));state.lastSplash=t;
  }
  state.height=sea.y;state.time=t;state.fraction=fraction;state.x=p.x;state.z=p.z;
  row.inWater=true;
  const load=ratio*fraction;
  // Don't reawaken a grounded, flooded load solely because a wave passes.
  const grounded=p.y-span<=sea.bed+.015;
  if(grounded&&load<.98&&b.sleepState===CANNON.Body.SLEEPING)return;
  if(!grounded||load>1.04)b.wakeUp();
  const g=9.81,wet=clamp(fraction*4,0,1);
  // Linearized wave following plus quadratic entry drag. Added mass limits
  // acceleration during a plunge, without changing equilibrium displacement.
  const lift=g*(load-1)/(1+.72*load);
  const settle=Math.min(46,1.55*Math.sqrt(g*ratio/(2*span)));
  const drag=settle*Math.min(1,load)+wet*(2+Math.abs(v.y-vy)*3.6);
  const depthFade=Math.exp(-1.8*Math.max(0,sea.y-p.y));
  const follow=depthFade*Math.min(1,ratio)*vy;
  const vertical=follow+(v.y-follow)*Math.exp(-drag*dt);
  b.force.y+=b.mass*(g+lift+(vertical-v.y)/dt);
  const windage=.022*(1-fraction)*depthFade;
  const flow=1-Math.exp(-Math.min(1,load+wet)*(2.8+2*Math.hypot(v.x,v.z))*dt);
  // The leading lip carries a shallow-water pressure gradient. Without
  // it the first rising corner rolls a grounded load away from the beach.
  // Offshore motion is already represented in the sampled orbital flow.
  const runUp=clamp(1-sea.depth/.24,0,1)*g*Math.min(1,load);
  b.force.x+=b.mass*(((sea.vx*depthFade+windage*w.windX)-v.x)*flow/dt-runUp*sx);
  b.force.z+=b.mass*(((sea.vz*depthFade+windage*w.windZ)-v.z)*flow/dt-runUp*sz);
  // Pressure moments pitch and roll an object into the wave. Bound the
  // response of very light, thin fragments and dissipate submerged spin.
  const scale=b.mass*g*ratio/(1+.72*load);
  torque.set(tx*scale,0,tz*scale);
  b.invInertiaWorld.vmult(torque,arm);
  b.torque.addScaledVector(Math.min(1,65/Math.max(1,arm.length())),torque,b.torque);
  b.angularVelocity.scale(Math.exp(-dt*9*Math.min(1,load+wet)),b.angularVelocity);
 }
 const torqueRotation=new CANNON.Quaternion();
 function splash(x,y,z,speed){
  const size=Math.min(1,speed*.16);
  if(typeof emit==='function')for(let i=0;i<8;i++){
   const a=i*2.4;
   emit(x,y+.015,z,Math.sin(a)*size,(1.35+(i%3)*.49)*size,Math.cos(a)*size,
    .21+.17*size,.04+.045*size,.013,0xd8eff4,false,9.81);
  }
  globalThis.commonstreetAgentEvent?.('splash',{x,y,z,speed});
 }
 function step(dt,t){
  if(typeof PROPS==='undefined'||!PROPS?.active||typeof player==='undefined'||!player?.pos||
     typeof weather==='undefined'||!weather)return;
  const at=player.pos;
  let nearest=null,best=12**2;
  for(const row of PROPS.active){
   const b=row.body;
   if(!b||!Object.hasOwn(displacement,row.t))continue;
   const p=b.position;
   const d2=(at.x-p.x)**2+(at.z-p.z)**2;
   if(d2>83**2){
    if(row.inWater)b.sleep();
    dry(row);continue;
   }
   apply(row,dt,t,weather,splash);
   if(d2<best&&row.inWater&&row.sea.fraction<.999&&b.shapes[0].halfExtents){
    nearest=row;best=d2;
   }
  }
  CoastalSea.cityContact().update(t,nearest);
 }
 return {passBarrier,apply,step};
})();
