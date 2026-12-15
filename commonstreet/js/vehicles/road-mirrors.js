/* The coupe faces +Z. The driver's left is car +X. The rear camera looks
 * along -Z, so increasing its U towards car +X reverses the image on the
 * glass when seen from the seat. One wide exposure serves all three panes.
 */
globalThis.RoadMirrors=(()=>{
 const T=THREE;
 let active=null;
 // CS40. In the Verve review only, split the existing capture into three
 // scissored exposures. The centre view occupies the middle half. Door
 // glass faces outwards so a vehicle moves from one view to the next.
 const trial=()=>!!globalThis.VerveSite&&!VerveSite.closed;

 // The three patches keep the same door and fascia batches, including after
 // a dent. Their UV islands start at U=2,4,6. U=8 marks the two dial pointers.
 function finish(material){
  const uniforms={rearStreet:{value:null},rearLive:{value:new T.Vector3()}};
  const separate=trial();
  if(separate)material.customProgramCacheKey=()=>'coupe-three-reflections';
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms);
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vSilver;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvSilver=uv;');
   shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>',`#include <common>
     varying vec2 vSilver;
     uniform sampler2D rearStreet;
     uniform vec3 rearLive;`)
    .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
     bool glassFace=vSilver.x>1.5 && vSilver.x<7.5;
     if(glassFace){roughnessFactor=.09;metalnessFactor=.85;}`)
    .replace('#include <tonemapping_fragment>',`
     if(vSilver.x>7.5 && rearLive.y>.5)gl_FragColor.rgb+=vec3(.86,.112,.018);
     if(glassFace){
      float side=floor((vSilver.x-1.5)*.5)-1.;
      float enabled=side<-.5?rearLive.x:(side>.5?rearLive.z:rearLive.y);
      if(enabled>.5){
       vec2 p=vSilver-vec2(4.5+2.*side,.5);
       float edge=dot(p,p);
       ${separate?`
       vec2 span=vec2(.5-.25*abs(side),1.);
       vec2 at=vec2(.5+.375*side,.5)+span*clamp(p*(.89+.16*abs(side)*edge),vec2(-.48),vec2(.48));`:`
       vec2 span=mix(vec2(.64,.49),vec2(.45,.78),abs(side));
       vec2 at=vec2(.5+.244*side,.521)+p*span*(1.+.19*abs(side)*edge);`}
       vec3 image=texture2D(rearStreet,at).rgb;
       vec3 tint=mix(vec3(.74,.71,.63),vec3(.78,.84,.87),abs(side));
       gl_FragColor.rgb=image*tint*(1.-.52*edge)+gl_FragColor.rgb*.045;
      }
     }
     #include <tonemapping_fragment>`);
  };
  return uniforms;
 }
 function attached(car,side){
  if(car.hero.coastal.loose.has(side))return false;
  const mount=car.components?.joints.get(side>0?'DoorFrontR':'DoorFrontL');
  if(!mount||mount.state.phase>.02||!mount.part.visible)return false;
  const card=mount.part.children.find(node=>node.userData.silver!==undefined);
  if(!card?.visible)return false;
  const source=card.userData.undented,i=card.userData.silver;
  // A crush may push the mounting in even below its breakaway threshold.
  return !source||Math.abs(source.attributes.position.getX(i)-card.geometry.attributes.position.getX(i))<.012;
 }
 // The separate door eyes only have 7–14 street draws each. In scene
 // order, distant markings and warning tiles can exhaust those before
 // the wearing course under the car. Collect the review street once,
 // in support order. Keep the actual meshes and their live draw ranges.
 function reviewStreet(streets){
  const p=VervePaving.materials(),road=VerveSite.roadMeshes();
  const margins=scene.children.find(m=>m.name==='Verve • beyond the crossings');
  const buildings=[],trim=[],upper=[],backing=new Set(),finishes=new Set();
  // Same fixed shop shells as VerveOcclusion. Their first batch carries
  // the piers, sills and enclosure. Skip displays, counters and fittings.
  if(typeof SHOP_ROOMS!=='undefined')for(const room of SHOP_ROOMS){
   const root=room.verve||room.bookseller||room.ferris||room.juniper||room.mare;
   const shell=root?.children[0];
   if(!shell)continue;
   for(const m of shell.children)if(m.isMesh){
    if(m===shell.children[0])buildings.push(m);
    else trim.push(m);
   }
  }
  // Paper & Pine and Wash House use separately batched room walls.
  if(typeof ROOM_LIGHT_MATERIALS!=='undefined'&&typeof INTERIORS!=='undefined'){
   const {brick,plaster}=INTERIORS.materials;
   for(const mat of [brick,plaster])for(const variant of ROOM_LIGHT_MATERIALS.get(mat)?.values()||[])backing.add(variant);
  }
  for(const lot of globalThis.VerveElevations?.lots.values()||[])finishes.add(lot.s.levels[0].tier.finish);
  for(const m of scene.children)if(m.isMesh&&!m.isInstancedMesh){
   if(backing.has(m.material))buildings.push(m);
   else if(finishes.has(CONSTRUCTION.tintMaterials.get(m.material)))upper.push(m);
  }
  const by=mat=>streets.filter(m=>m.material===mat);
  const beyond=mat=>margins?.children.filter(m=>m.material===mat)||[];
  const main=[...new Set([
   ...road,...by(p.sidewalk),...by(p.curb),...by(p.paint),
   ...buildings,...by(MAT.asphalt),...beyond(MAT.asphalt),...beyond(MAT.fac.brick_tan),
   ...upper,...beyond(MAT.fac.panels),...beyond(MAT.sidewalk),...by(PAVING.paint),...beyond(PAVING.paint)
  ])];
  const fittings=margins?.getObjectByName('Street fittings');
  const context=margins?.children.filter(m=>m!==fittings&&!main.includes(m));
  return {main,fittings,context,detail:[...trim,...streets.filter(m=>!main.includes(m))]};
 }
 function open(uniforms,level){
  const view=new T.Scene(),rear=new T.PerspectiveCamera(35,3,.15,84);
  view.autoUpdate=false;rear.layers.enable(2);
  const h=[96,128,160][level],target=new T.WebGLRenderTarget(3*h,h,{
   type:POST?T.HalfFloatType:T.UnsignedByteType,minFilter:T.LinearFilter,magFilter:T.LinearFilter
  });
  const roads=new Set([MAT.asphalt,PAVING.paint,MAT.sidewalk,PAVING.gutter,MAT.curb,PAVING.repair]);
  if(globalThis.VerveSite)for(const mat of Object.values(VervePaving.materials()))roads.add(mat);
  const walls=new Set(Object.values(MAT.fac));
  const streets=[],fronts=[],lights=[],finishes=new Set();
  // The street batches and facade sectors are resident. Their draw ranges
  // already include nearby geometry behind the eye on every quality setting.
  for(const o of scene.children){
   if(o.isLight)lights.push(o);
   else if(o.isMesh&&!o.isInstancedMesh){
    if(roads.has(o.material))streets.push(o);
    else if(walls.has(o.material)||o.material===CONSTRUCTION.paneMaterial)fronts.push(o);
   }
  }
  const separate=trial();
  if(globalThis.VerveSite&&!separate)for(const o of VerveSite.roadMeshes())if(roads.has(o.material))streets.push(o);
  const capacity=[4,6,8][level];
  const tyres=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,10).rotateZ(Math.PI/2),wheelTire.material,4*capacity);
  tyres.frustumCulled=false;
  return {view,rear,target,uniforms,level,streets,fronts,lights,capacity,tyres,walls,finishes,separate,
   street:separate?reviewStreet(streets):null,
   last:-Infinity,traffic:[],bodies:[],frustum:new T.Frustum(),matrix:new T.Matrix4(),sphere:new T.Sphere(),blockBox:new T.Box3()};
 }
 function release(uniforms){
  if(!active||active.uniforms!==uniforms)return;
  uniforms.rearStreet.value=null;uniforms.rearLive.value.setScalar(0);
  active.target.dispose();active.tyres.dispose();active.tyres.geometry.dispose();
  active=null;
 }

 // Reuse only the nearest complete fleet shells. The main camera may have
 // hidden their roots or split them into opening panels, so read the current
 // chassis transform directly. Never move scene nodes or change visibility.
 function vehicles(s,car){
  const {traffic,bodies,rear,frustum,sphere,capacity,tyres,matrix}=s;
  traffic.length=0;
  for(const other of cars){
   if(other===car||!other.mesh||!other.body3)continue;
   sphere.center.copy(other.mesh.position);sphere.center.y+=.7;sphere.radius=other.spec.L*.6;
   if(frustum.intersectsSphere(sphere))traffic.push(other);
  }
  const eye=rear.position;
  traffic.sort((a,b)=>eye.distanceToSquared(a.mesh.position)-eye.distanceToSquared(b.mesh.position));
  tyres.count=0;
  for(let i=0;i<Math.min(capacity,traffic.length);i++){
   const c=traffic[i],spec=c.spec,geo=carGeo(c.type).geo;
   const body=bodies[i]??=new T.Mesh(geo,c.mats);
   body.geometry=geo;body.material=c.mats;
   body.matrixWorld.compose(c.mesh.position,c.mesh.quaternion,c.mesh.scale);
   s.view.children.push(body);
   for(const x of [-1,1])for(const z of [-1,1]){
    matrix.makeScale(spec.tyreWidth||.2,spec.wr,spec.wr);
    matrix.setPosition(x*(spec.W*.5-.14),spec.wr,z*spec.wb).premultiply(body.matrixWorld);
    tyres.setMatrixAt(tyres.count++,matrix);
   }
  }
  if(tyres.count){tyres.instanceMatrix.needsUpdate=true;s.view.children.push(tyres);}
  traffic.length=0;
 }
 function streets(s,share){
  const {view,frustum,level}=s;
  let remaining=[55000,78000,108000][level]*share,draws=Math.floor([30,42,56][level]*share);
  function submit(node){
   if(!draws||!node.visible||node.frustumCulled&&!frustum.intersectsObject(node))return;
   const geo=node.geometry;
   if(s.separate){
    if(!node.material.visible||!node.layers.test(s.rear.layers))return;
    for(let a=node.parent;a&&a!==scene;a=a.parent)if(!a.visible)return;
    // A long strip's sphere can touch both views even when its entire
    // pavement lies on the other side. Test the actual world bounds.
    if(!node.isInstancedMesh){
     if(!geo.boundingBox)geo.computeBoundingBox();
     if(!frustum.intersectsBox(s.blockBox.copy(geo.boundingBox).applyMatrix4(node.matrixWorld)))return;
    }
   }
   const triangles=Math.min(geo.drawRange.count,(geo.index||geo.attributes.position).count)/3*
    (node.isInstancedMesh?node.count:1);
   if(!triangles||triangles>remaining)return;
   view.children.push(node);remaining-=triangles;draws--;return true;
  }
  if(s.street){
   const {main,fittings,context,detail}=s.street;
   for(const m of main)submit(m);
   // In VerveSightlines the trunks and parked wheels share one batch.
   // Only submit the crowns and car bodies if their supports fit too.
   if(fittings&&submit(fittings))for(const m of context)submit(m);
   for(const m of detail)submit(m);
  }else{
   for(const road of s.streets)submit(road);
  }
  if(!draws)return;
  // When a building streams in, its facade proxy has been hidden. Use the
  // actual wall batches and glass but leave the rooms and fittings out.
  for(const wall of s.walls){
   const coat=CONSTRUCTION.coatings.get(wall);
   if(coat){s.finishes.add(coat);s.finishes.add(CONSTRUCTION.tintMaterials.get(coat));}
  }
  for(const block of CONSTRUCTION.near){
   s.blockBox.min.set(block.x0,0,block.z0);s.blockBox.max.set(block.x1,100,block.z1);
   if(!frustum.intersectsBox(s.blockBox))continue;
   for(const batch of block.partMeshes)if(batch.panes||s.finishes.has(batch.material))submit(batch);
  }
  for(const front of s.fronts)submit(front);
 }
 function capture(s,car,side=0){
  const {view,rear,matrix,frustum,target}=s,mesh=car.mesh;
  if(s.separate){
   if(side)rear.position.set(side*.985,.915,.463);
   else rear.position.set(.045,1.116,.023);
   // The far side of the park is 117 m behind the centre of Verve.
   // Keep the next block in the glass from both ends of the street.
   rear.far=180;
   rear.fov=side?30:17;rear.aspect=side?1.71:3.15;rear.updateProjectionMatrix();
  }else rear.position.set(0,1.105,-.42);
  rear.position.applyQuaternion(mesh.quaternion).add(mesh.position);
  rear.quaternion.copy(mesh.quaternion);rear.rotateY(-side*.53);
  rear.rotateX(side?-.071:-.026);rear.updateMatrixWorld();
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(rear.projectionMatrix,rear.matrixWorldInverse));
  view.environment=scene.environment;view.fog=scene.fog;
  // Borrow the game light set (and its shader variants) and the weather sky.
  // This is a transient render list, with no parenting or matrix updates.
  view.children.push(sky,...s.lights);
  const prev=renderer.getRenderTarget(),shadow=renderer.shadowMap.needsUpdate,wet=REFL.uniforms.reflOn;
  const planar=wet.value;
  try{
   streets(s,s.separate?(side?.25:.5):1);vehicles(s,car);
   wet.value=0;renderer.shadowMap.needsUpdate=false;
   if(s.separate){
    const w=target.width/4;
    target.viewport.set(side<0?0:side>0?3*w:w,0,side?w:2*w,target.height);
    target.scissor.copy(target.viewport);target.scissorTest=true;
   }
   renderer.setRenderTarget(target);renderer.render(view,rear);
  }finally{
   if(s.separate){
    target.viewport.set(0,0,target.width,target.height);
    target.scissor.copy(target.viewport);target.scissorTest=false;
   }
   renderer.setRenderTarget(prev);renderer.shadowMap.needsUpdate=shadow;wet.value=planar;
   view.children.length=0;
  }
 }
 function update(t,car,cockpit){
  const uniforms=cockpit&&car?.seatedDriver&&!car.dead&&!car.hero?.far&&car.hero?.coastal?.mirrors;
  if(active&&(active.uniforms!==uniforms||active.level!==QUALITY.level))release(active.uniforms);
  if(!uniforms)return;
  const s=active??=open(uniforms,QUALITY.level);
  const dt=t-s.last;
  if(dt<=0||dt>=1/[12,16,20][s.level]||car.mesh.position.distanceToSquared(s.rear.position)>16||
     Math.abs(car.mesh.quaternion.dot(s.rear.quaternion))<.997){
   if(s.separate)for(const side of [-1,1])if(attached(car,side))capture(s,car,side);
   capture(s,car);s.last=t;
   uniforms.rearStreet.value=s.target.texture;
  }
  uniforms.rearLive.value.set(+attached(car,-1),1,+attached(car,1));
 }
 return {finish,update,release};
})();
