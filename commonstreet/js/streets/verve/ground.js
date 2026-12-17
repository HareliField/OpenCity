/* One in-place soil repair beside the west service branch. The same actor,
 * camera, weather and rigid contacts run during hand and recorded use.
 * The ordinary street outside this development scene has no work cut. */
globalThis.VerveGround=(()=>{
 const {clamp,ramp}=VerveField;
 const start=Object.freeze({x:250.5,z:349.20,yaw:0});
 const soil=VerveClay.box;
 function deposits(materials,marks){
  // Every stamp has a stable world centre. It survives departure from the
  // local pressure texture until rain or traffic wears it away.
  for(const m of new Set(materials)){
   const previous=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'+soil-transfer';
   m.onBeforeCompile=sh=>{
    previous.call(m,sh);
    Object.assign(sh.uniforms,marks.uniforms);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+CoastalGround.trackGLSL)
     .replace('#include <lights_physical_fragment>',`{
      if(hasTracks>.5){
      vec3 printMask=pressureAt(vWP.xz+.002*vec2(cos(vWP.z*286.),sin(vWP.x*233.)));
      float stone=vnoise(vWP.xz*166.);
      float residue=clamp(printMask.r*(1.86+1.22*stone)+printMask.g*.32,0.,.96);
      float compact=smoothstep(.08,.48,printMask.r);
      vec3 crumbs=mix(vec3(.052,.033,.018),vec3(.195,.106,.052),stone);
      vec3 sodden=diffuseColor.rgb*(.27+.23*stone)+vec3(.012,.005,.002);
      vec3 clay=mix(crumbs,sodden,compact);
      diffuseColor.rgb=mix(diffuseColor.rgb,clay,min(.96,residue+.24*printMask.g));
      // A transferred print is a film of silty particles. Its dry
      // ridges scatter light even when the shoe left a damp centre.
      roughnessFactor=mix(roughnessFactor,.78+.14*stone-.19*compact,residue);
      }
     }
     #include <lights_physical_fragment>`);
   };
  }
 }
 function create(runoff){
  const clay=VerveClay.create(),marks=CoastalGround.newImpressions();
  const mesh=VerveClayFinish.make(clay,marks),ground=clay.grid;
  runoff?.attachClay(clay);
  // The sheet model is for the intact pavement. Water in exposed,
  // permeable backfill belongs to the clay moisture store here.
  const sheet=runoff?.group.getObjectByName('Verve ponding and falling water');
  if(sheet){
   const m=sheet.material;const previous=m.onBeforeCompile;
   m.customProgramCacheKey=()=>'verve-repair-perimeter';
   m.onBeforeCompile=sh=>{
    previous.call(m,sh);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 patchXZ;')
     .replace('#include <begin_vertex>','#include <begin_vertex>\n patchXZ=position.xz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 patchXZ;')
     .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      #ifdef USE_COLOR_ALPHA
       if(vColor.a<=.0001)discard;
      #endif
      if(patchXZ.x>249.5&&patchXZ.x<252.&&patchXZ.y>349.5&&patchXZ.y<350.5)discard;`);
   };
  }
  scene.add(mesh);ground.register();
  deposits(Object.values(VervePaving.materials()),marks);
  const contact=VerveSoilContact.create();
  const road=VerveFracture.create(VervePaving.materials(),sheet);
  const height=(x,z)=>ground.height(x,z)??road.height(x,z)??builtStreetHeight(x,z);
  const tool=VerveDigMotion.create({height});
  const rack={pos:new THREE.Vector3(start.x,VerveWorksPlan.surface(start.x,start.z),start.z),yaw:start.yaw};
  tool.place(rack);
  const visited=new Set(),wheels=new WeakMap(),lastPrint=[];
  let active=null,transfers=0,imbalance=0,slips=0;
  const bed={
   rain:0,wind:0,temperature:16,height,ceiling:()=>Math.max(.16,ground.geo.boundingBox.max.y),
   sample(x,z){
    if(!Number.isFinite(x+z)||x<180||x>332||z<308||z>396)return null;
    const height=ground.height(x,z);
    if(height!==null){
     const mud=clay.mud(x,z);
     return {kind:mud>.06?'mud':'soil',height,mud,moisture:clay.wet(x,z)};
    }
    const walk=x<248.45||x>263.55;
    const moisture=runoff?.sample(x,z)?.wetness??weather.wetness;
    return {kind:walk?'concrete':'asphalt',height:builtStreetHeight(x,z),mud:0,moisture};
   },
   print(stamp){
    const {x,z,yaw,kind,amount,pressure}=stamp;
    if(![x,z,yaw,pressure,amount].every(Number.isFinite))return;
    const soft=ground.contains(x,z);
    if(soft)clay.print(stamp);
    const deposit=soft?pressure*(.38+.62*clay.mud(x,z)):amount;
    if(deposit<.006)return;
    if(!soft)transfers++;
    if(kind!=='cloth')marks.add(x,z,yaw,stamp.side||0,clamp(soft?deposit:Math.sqrt(deposit)),false,true);
    lastPrint.push({kind,x,z,deposit,soft,side:stamp.side});
    if(lastPrint.length>20)lastPrint.shift();
   }
  };
  const recovery=VerveRecovery.create(bed);
  function step(dt,w){
   road.step(dt);
   bed.rain=w.rain||0;bed.wind=w.wind??Math.hypot(w.windX||0,w.windZ||0);
   bed.temperature=w.temperature??16;
   if(!runoff)clay.weatherStep(dt,{rain:bed.rain,direct:w.direct,wind:bed.wind});
  }
  function free(p){
   return p?.c?.model?.visible&&p.c.root.visible&&!p.car&&!(p.down>0)&&!p.c.body&&p.hp>0&&
    p.c.punch<0&&!(p.c.aim>0)&&!p.c.guard&&!globalThis.Handling?.held&&
    !globalThis.Handling?.busy&&!globalThis.Fitness?.active&&!globalThis.CycleRide?.current;
  }
  function aim(p){
   if(!free(p)||!tool.canReach(p)||Math.abs(p.pace)>.13||Math.abs(p.turn||0)>.12)return null;
   const t=clay.target(p.pos,p.yaw);if(!t)return null;
   if(cars.some(c=>Math.hypot(t.x-c.pos.x,t.z-c.pos.z)<c.spec.W*.68+.26&&Math.abs(c.pos.y-p.pos.y)<1))return null;
   return t;
  }
  function startStroke(actor){
   const t=aim(actor);
   if(!t||tool.busy||!tool.start(actor,t))return false;
   active={...t,actorX:actor.pos.x,actorZ:actor.pos.z};
   actor.pace=actor.spd=actor.turn=0;
   return true;
  }
  const events={
   cut(fraction){if(active)clay.cut(active,fraction);},
   tip(fraction,arrivals){if(active)clay.tip(fraction,arrivals);}
  };
  function cancel(){
   recovery.cancel();tool.cancel();clay.tip();active=null;imbalance=0;
  }
  function slip(p,speed=0,side=0){
   if(!free(p)||tool.busy||recovery.busy||!ground.contains(p.pos.x,p.pos.z))return false;
   tool.cancel();imbalance=0;
   if(!recovery.start(p,{speed,side}))return false;
   slips++;return true;
  }
  // A brisk straight walk is stable. On wet soil a running turn or stop
  // can demand more grip than the sole can supply for several steps.
  function footing(p,dt,goal){
   const q=p.pos,v=p.pace;
   if(!(v>3.6)||!ground.contains(q.x,q.z)||!free(p)||tool.held||tool.busy){
    imbalance=0;return false;
   }
   const wet=clay.mud(q.x,q.z),demand=Math.hypot(v*p.turn,Math.abs(goal)<.16?v*1.75:0);
   const grip=9.8*(1.13-.68*wet);
   imbalance=Math.max(0,imbalance+dt*(demand-grip));
   return wet>.64&&imbalance>.13&&slip(p,v,p.turn*.18);
  }
  function unpose(){tool.unpose();recovery.unpose();}
  function actors(dt,p,people){
   road.sync();
   if(active&&(!free(p)||Math.hypot(active.actorX-p.pos.x,active.actorZ-p.pos.z)>.17))cancel();
   if(recovery.busy&&p.down<=0)recovery.cancel();
   if(!recovery.busy){
    if(free(p))recovery.ground(p,soil);
    const goal=active||aim(p);
    tool.setReady(p,!!goal,goal);tool.step(dt,p,events);
    if(!tool.busy&&active){clay.tip();active=null;}
   }
   contact.step(dt,p,bed,recovery.busy?recovery.contacts:null);
   for(const person of people){
    const pos=person.pos;
    if(!person.c?.root?.visible||!pos||Math.abs(pos.x-250.75)>8||Math.abs(pos.z-350)>8)continue;
    visited.add(person);contact.step(dt,person,bed);
   }
   for(const person of visited)if(!people.includes(person)||!person.c?.root?.visible||
    Math.abs(person.pos.x-250.75)>8||Math.abs(person.pos.z-350)>8){
    contact.release(person);visited.delete(person);
   }
   ground.flush();VerveClayFinish.update(mesh,clay,dt);
   marks.update(p.pos,dt,bed.rain);
  }
  function interaction(p){
   if(tool.busy)return {label:active?'DIGGING':tool.report().lowering?'SETTING DOWN':'PICKING UP',fn(){}};
   if(aim(p))return {label:'DIG',hot:1,fn:()=>startStroke(p)};
   if(free(p)&&Math.abs(p.pace)<.13){
    if(tool.held)return {label:'SET DOWN SPADE',hot:1,fn:()=>tool.setDown(p)};
    if(tool.parked&&tool.canReach(p))return {label:'PICK UP SPADE',hot:1,fn:()=>tool.collect(p)};
   }
   return null;
  }
  function wheel(w,p){
   if(!ground.contains(p.x,p.z)||Math.abs(p.y-ground.height(p.x,p.z))>.055){
    wheels.delete(w);return null;
   }
   const patch=bed.sample(p.x,p.z);
   const prev=wheels.get(w);
   if(!prev||Math.hypot(p.x-prev.x,p.z-prev.z)>.078){
    const yaw=prev?Math.atan2(p.x-prev.x,p.z-prev.z):0;
    if(w.suspensionForce>30)bed.print({kind:'tyre',width:.207,length:.144,amount:0,side:0,
     yaw,pressure:clamp(w.suspensionForce/3900),x:p.x,z:p.z});
    wheels.set(w,{x:p.x,z:p.z});
   }
   return {resistance:.19+.35*patch.mud,traction:.76-.25*patch.mud-.07*patch.moisture};
  }
  function pace(p){
   if(!ground.contains(p.x,p.z))return 1;
   const drop=clamp((ground.height(p.x,p.z,ground.datum)-p.y)*3.1);
   return clamp(.99-.28*clay.mud(p.x,p.z)-.35*drop,.34,1);
  }
  function reset(){
   cancel();road.reset();tool.reset();clay.reset();tool.place(rack);slips=0;VerveClayFinish.update(mesh,clay,0);
   if(typeof player!=='undefined'&&player)contact.clear(player);
   for(const p of visited)contact.clear(p);
   visited.clear();marks.marks.length=0;marks.dirty=true;marks.next=0;
   marks.uniforms.hasTracks.value=0;transfers=0;lastPrint.length=0;
  }
  function report(){
   return {bed:clay.report(),actor:typeof player!=='undefined'&&player?contact.report(player):null,
    damage:road.report(),tool:tool.report(),recovery:recovery.report(),slips,transfers,marks:marks.marks.length,recent:lastPrint.slice(-5)};
  }
  return {step,actors,interaction,startStroke,reset,report,wheel,pace,bed,mesh,clay,
   unpose,cancel,prime:contact.prime,clear(p){cancel();contact.clear(p);},footing,slip,recovery,
   get busy(){return tool.busy||recovery.busy;},
   warm(){const a=tool.warm(),b=road.warm();return ()=>{a?.();b?.();};},
   road,impact:road.impact,height:(x,z)=>ground.height(x,z)??road.height(x,z)};
 }
 return {create,start,soil};
})();
