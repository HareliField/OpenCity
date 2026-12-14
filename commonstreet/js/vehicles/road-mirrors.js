/* The coupe faces +Z. The driver's left is car +X. The rear camera looks
 * along -Z, so increasing its U towards car +X reverses the image on the
 * glass when seen from the seat. One wide exposure serves all three panes.
 */
globalThis.RoadMirrors=(()=>{
 const T=THREE;
 let active=null;

 // The three patches keep the same door and fascia batches, including after
 // a dent. Their UV islands start at U=2,4,6. U=8 marks the two dial pointers.
 function finish(material){
  const uniforms={rearStreet:{value:null},rearLive:{value:new T.Vector3()}};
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
       // Smaller convex door glass covers more road vertically. Both
       // overlap the centre view so a passing vehicle crosses continuously.
       vec2 span=mix(vec2(.64,.49),vec2(.45,.78),abs(side));
       vec2 at=vec2(.5+.244*side,.521)+p*span*(1.+.19*abs(side)*edge);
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
  if(globalThis.VerveSite)for(const o of VerveSite.roadMeshes())if(roads.has(o.material))streets.push(o);
  const capacity=[4,6,8][level];
  const tyres=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,10).rotateZ(Math.PI/2),wheelTire.material,4*capacity);
  tyres.frustumCulled=false;
  return {view,rear,target,uniforms,level,streets,fronts,lights,capacity,tyres,walls,finishes,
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
 function streets(s){
  const {view,frustum,level}=s;
  let remaining=[55000,78000,108000][level],draws=[30,42,56][level];
  function submit(node){
   if(!draws||!node.visible||node.frustumCulled&&!frustum.intersectsObject(node))return;
   const geo=node.geometry;
   const triangles=Math.min(geo.drawRange.count,(geo.index||geo.attributes.position).count)/3*
    (node.isInstancedMesh?node.count:1);
   if(!triangles||triangles>remaining)return;
   view.children.push(node);remaining-=triangles;draws--;
  }
  for(const road of s.streets)submit(road);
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
 function capture(s,car){
  const {view,rear,matrix,frustum,target}=s,mesh=car.mesh;
  rear.position.set(0,1.105,-.42).applyQuaternion(mesh.quaternion).add(mesh.position);
  rear.quaternion.copy(mesh.quaternion);rear.rotateX(-.026);rear.updateMatrixWorld();
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(rear.projectionMatrix,rear.matrixWorldInverse));
  view.environment=scene.environment;view.fog=scene.fog;
  // Borrow the game light set (and its shader variants) and the weather sky.
  // This is a transient render list, with no parenting or matrix updates.
  view.children.push(sky,...s.lights);
  const prev=renderer.getRenderTarget(),shadow=renderer.shadowMap.needsUpdate,wet=REFL.uniforms.reflOn;
  const planar=wet.value;
  try{
   streets(s);vehicles(s,car);
   wet.value=0;renderer.shadowMap.needsUpdate=false;
   renderer.setRenderTarget(target);renderer.render(view,rear);
  }finally{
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
   capture(s,car);s.last=t;
   uniforms.rearStreet.value=s.target.texture;
  }
  uniforms.rearLive.value.set(+attached(car,-1),1,+attached(car,1));
 }
 return {finish,update,release};
})();
