/* Vinyl House · 3.20 × 3.30 m shaft, 2.24 m clear when open.
 * Four-stage centre opening: a single 1.12 m sliding leaf would travel
 * through the shaft wall. Fixed portals go into the city batches; the car
 * and stacked panels use the regular lift clock and collision bodies. */
globalThis.VinylLift=(()=>{
 if(typeof location==='undefined'||!['127.0.0.1','localhost','[::1]'].includes(location.hostname)||
    new URLSearchParams(location.search).get('vinyl')!=='review')return null;
 const T=THREE,n=4,depth=.017,pitch=.020;
 function floorFinish(width,length){
  // Match buildCityWalkup's shaft opening without disturbing the repeat
  // or the room-space UVs of the stone and contact map.
  const xs=[0,10,13.2,width],zs=[0,5,8.3,length];
  const g=new T.PlaneGeometry(width,length,3,3),{position,uv}=g.attributes;
  for(let j=0;j<16;j++){
   const x=xs[j%4],z=zs[Math.floor(j/4)];
   position.setXYZ(j,x-width/2,length/2-z,0);
   uv.setXY(j,x/width,1-z/length);
  }
  const faces=Array.from(g.index.array);
  faces.splice(24,6);
  g.setIndex(faces);
  return g;
 }
 function opening(lift){
  const {x0,x1}=lift.shaft;
  return {x:(x0+x1)/2,half:(x1-x0)/2-.48};
 }
 function landing(lift,level){
  const r=lift.shaft,{x,half}=opening(lift),z=r.z1,y=lift.levels[level],m=CITY_WORKS.m;
  const top=lift.levels[level+1]??(y+3.06);
  if(level===lift.levels.length-1)
   worksSolid(worksRect(r.x0-.14,r.x1+.14,r.z0-.17,z+.09),top-.16,top,m.service);
  // The pockets behind the cheeks hold all four leaves abreast.
  worksSolid(worksRect(r.x0,r.x1,z-.031,z+.09),y+2.42,top-.16,m.service);
  for(const s of [-1,1]){
   const u=x+s*half;
   worksSolid(worksRect(u+Math.min(0,.48*s),u+Math.max(0,.48*s),z+.053,z+.09),y,y+2.42,m.service);
   plainBox(m.panel,u+Math.min(0,.088*s),u+Math.max(0,.088*s),y,y+2.42,z+.09,z+.134);
   plainBox(MAT.metal,u+.043*s-.012,u+.043*s+.012,y+.03,y+2.41,z+.134,z+.137);
   for(let k=0;k<n;k++){
    const width=half/n,trackZ=z+.038-k*pitch;
    const box={x0:0,x1:0,y0:y,h:y+2.41,z0:trackZ-depth/2,z1:trackZ+depth/2,moving:true};
    STATIC.push(box);
    lift.gates.push({box,level,y,sign:s,x,width,k,trackZ});
   }
  }
  plainBox(m.panel,x-half-.088,x+half+.088,y+2.42,y+2.55,z+.09,z+.134);
  plainBox(MAT.darkMetal,x-half,x+half,y+2.41,y+2.42,z-.031,z+.09);
  // Sill and flush guide slots straddle the landing edge but stop
  // short of the moving cab floor, 32.5 mm behind that edge.
  plainBox(MAT.metal,x-half,x+half,y-.009,y+.004,z-.022,z+.145);
  for(let k=0;k<7;k++)plainBox(MAT.darkMetal,x-half,x+half,y+.004,y+.0046,z-.015+k*pitch,z-.012+k*pitch);
  const u=x+half+.19;
  plainBox(MAT.metal,u-.072,u+.072,y+.954,y+1.317,z+.09,z+.113);
  plainBox(MAT.darkMetal,u-.046,u+.046,y+1.158,y+1.271,z+.113,z+.117);
  worksBeam(MAT.darkMetal,[u,y+1.056,z+.113],[u,y+1.056,z+.124],.042);
  worksBeam(MAT.metal,[u,y+1.056,z+.124],[u,y+1.056,z+.133],.031);
  const lens=new T.Mesh(unitBox,new T.MeshStandardMaterial({color:0x251904,emissive:0xff9a26,emissiveIntensity:0}));
  lens.name='Call • '+lift.labels[level];
  lens.position.set(u,y+1.211,z+.119);lens.scale.set(.057,.019,.004);
  scene.add(lens);(lift.indicators??=[]).push(lens);
 }
 function cabin(lift){
  const {x,half}=opening(lift),r=lift.shaft,z=(r.z0+r.z1)/2;
  const m=CITY_WORKS.m,cab=lift.cab=new T.Group();
  lift.doorInset=.101+(n-1)*pitch+depth/2;
  cab.name='Vinyl House • passenger lift';cab.position.set(x,lift.y,z);scene.add(cab);
  // Use a single instanced batch per fixed finish within the cab.
  const batches=new Map();
  function trim(mat,u,v,w,a,b,c){
   if(!batches.has(mat))batches.set(mat,[]);
   batches.get(mat).push(new T.Matrix4().makeScale(a,b,c).setPosition(u,v,w));
  }
  trim(MAT.stone,0,-.08,0,r.x1-r.x0-.065,.16,r.z1-r.z0-.065);
  trim(m.panel,0,1.25,-1.51,3.08,2.5,.08);
  trim(m.enamel,0,2.53,0,3.08,.08,3.16);
  lift.light=m.lamp.clone();
  trim(MAT.metal,0,2.481,0,1.35,.018,.33);
  trim(lift.light,0,2.4545,0,1.28,.035,.27);
  trim(MAT.metal,0,.075,-1.463,2.91,.15,.014);
  trim(MAT.metal,0,.98,-1.40,2.52,.045,.045);
  trim(MAT.metal,0,.002,1.519,half*2,.004,.192);
  trim(m.enamel,0,2.433,1.415,2.91,.098,.042);
  for(const sign of [-1,1]){
   trim(m.panel,sign*1.49,1.25,0,.07,2.5,3.10);
   trim(MAT.metal,sign*1.448,.075,-.014,.014,.15,2.884);
   trim(MAT.metal,sign*1.214,.98,-1.435,.062,.062,.07);
   trim(m.enamel,sign*(half+1.455)/2,1.19,1.411,1.455-half,2.38,.03);
   for(let k=0;k<n;k++){
    const trackZ=r.z1-z-.101-k*pitch;
    lift.cabDoors.push({sign,width:half/n,k,trackZ,depth,shape:null,node:new T.Object3D()});
    if(sign===1)trim(MAT.darkMetal,0,.0043,trackZ,half*2,.0006,.004);
   }
  }
  for(const [mat,rows] of batches){
   const batch=new T.InstancedMesh(unitBox,mat,rows.length);
   rows.forEach((matrix,i)=>batch.setMatrixAt(i,matrix));
   batch.receiveShadow=true;cab.add(batch);
  }
  // Surface clearance at the edges reveals the individual jamb seams.
  // The colliders meet when shut. Z tracks and travel are in metres.
  const panels=(parent,name,count)=>{
   const mesh=new T.InstancedMesh(unitBox,m.panel,count);
   mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=true;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);parent.add(mesh);return mesh;
  };
  const doors=panels(cab,'Car leaves',lift.cabDoors.length),gates=panels(scene,'Landing leaves',lift.gates.length);
  const matrix=new T.Matrix4();
  let previous=-1,at=-2,lit=-2;
  lift.syncPanels=()=>{
   const floor=lift.levels.findIndex(h=>Math.abs(h-lift.y)<.055);
   const selected=lift.light.emissiveIntensity>.5?lift.target:-1;
   if(lit!==selected||at!==floor){
    lift.indicators.forEach((lens,i)=>lens.material.emissiveIntensity=i===selected?(floor===i?1.4:.63):0);
    lit=selected;
   }
   if(previous===lift.doors&&at===floor)return;
   at=floor;previous=lift.doors;
   const offset=(leaf,t)=>leaf.sign*leaf.width*(leaf.k+.5+(n-leaf.k)*t);
   lift.cabDoors.forEach((leaf,i)=>{
    const u=offset(leaf,lift.doors);
    leaf.node.position.set(u,1.19,leaf.trackZ);
    doors.setMatrixAt(i,matrix.makeScale(leaf.width-.002,2.370,depth).setPosition(leaf.node.position));
    if(leaf.shape!==null){
     lift.body.shapeOffsets[leaf.shape].x=u;
     lift.body.aabbNeedsUpdate=true;
    }
   });
   lift.gates.forEach((g,i)=>{
    const u=x+offset(g,g.level===floor?lift.doors:0);
    g.box.x0=u-g.width/2;g.box.x1=u+g.width/2;
    gates.setMatrixAt(i,matrix.makeScale(g.width-.002,2.400,depth).setPosition(u,g.y+1.205,g.trackZ));
    const body=STREETS_PHYS.bodies.get(g.box);
    if(body){body.position.x=u;body.aabbNeedsUpdate=true;}
   });
   gates.instanceMatrix.needsUpdate=doors.instanceMatrix.needsUpdate=true;
  };
  lift.syncPanels();
  return lift;
 }
 return {landing,cabin,floorFinish};
})();
