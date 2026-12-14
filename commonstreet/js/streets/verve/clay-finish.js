/* Surface relief for the west service cut. The field remains the single
 * contact surface. The bonded aggregate is millimetre-scale roughness,
 * not separate loose bodies or part of the shovel's volume ledger. */
globalThis.VerveClayFinish=(()=>{
 const {clamp,ramp}=VerveField;
 const finishes=new WeakMap();
 function material(bed,marks){
  const earth=VerveSection.exposedEarth();
  // Share the section's aggregate and native earth, at a closer scale.
  // The clay moisture store replaces the road's broad rain film.
  const m=makeWet(new THREE.MeshStandardMaterial({
   map:earth.map,bumpMap:earth.bumpMap,bumpScale:.0027,roughness:.94,envMapIntensity:.41
  }),{wet:0});
  m.name='West cut / packed wet clay';
  const compile=m.onBeforeCompile;
  m.customProgramCacheKey=()=>'verve-clay-pockets-v2';
  m.onBeforeCompile=sh=>{
   compile.call(m,sh);
   Object.assign(sh.uniforms,marks.uniforms,{soilLoad:bed.humidity});
   sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
    attribute vec3 groundState;
    attribute vec2 bedRelief;
    varying vec3 groundChange;
    varying vec2 hollow;`)
    .replace('#include <uv_vertex>',`#include <uv_vertex>
     vUv=uv*6.8;
     groundChange=groundState;
     hollow=bedRelief;`);
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 groundChange;
    varying vec2 hollow;
    uniform float soilLoad;
    ${CoastalGround.trackGLSL}`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    vec2 site=vWP.xz-vec2(${bed.box.x0},${bed.box.z0});
    vec2 gap=min(site,vec2(${(bed.box.x1-bed.box.x0).toFixed(2)},${(bed.box.z1-bed.box.z0).toFixed(2)})-site);
    float edge=min(gap.x,gap.y);
    float grit=diffuseColor.g-.58;
    vec3 earthGrain=texture2D(bumpMap,vUv).rgb;
    // Only sloping faces need the two vertical projections. Blend the
    // grain before taking the bump gradient so the wall has no UV seam.
    vec3 axis=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));
    float wall=1.-smoothstep(.46,.89,axis.y);
    if(wall>.001){
     vec2 east=vec2(site.y,vWP.y)*1.18;
     vec2 south=vec2(site.x,vWP.y)*1.18;
     float wx=axis.x*axis.x/max(.001,dot(axis.xz,axis.xz));
     vec3 clayFace=mix(texture2D(bumpMap,south).rgb,texture2D(bumpMap,east).rgb,wx);
     float pebbles=mix(texture2D(map,south).g,texture2D(map,east).g,wx);
     earthGrain=mix(earthGrain,clayFace,wall);
     grit=mix(grit,pebbles-.58,wall);
    }
    float crumbs=vnoise((site+wall*vWP.y*vec2(.74,-.69))*22.)-.5;
    float wetClay=smoothstep(.25,.97,soilLoad+.12*groundChange.x+.13*groundChange.y);
    float trackWeight=max(1.-smoothstep(.0,.31,groundChange.x+groundChange.y),
     smoothstep(.0,.08,groundChange.z));
    vec3 tread=pressureAt(vWP.xz+.004*vec2(grit,earthGrain.g-.42))*trackWeight;
    float contact=max(tread.r,.96*groundChange.z);
    float pocket=hollow.x+.003*grit+.002*crumbs;
    float pond=smoothstep(.008,.012,pocket)*smoothstep(.69,.88,soilLoad)
     *(1.-groundChange.y)*(1.-wall)*smoothstep(.035,.071,edge);
    float exposedFace=wall*groundChange.x;
    float sheen=max(smoothstep(.001,.008,pocket+.004*contact),
     exposedFace*(.87+.36*grit))*wetClay;
    vec3 loam=mix(vec3(.222,.147,.088),vec3(.084,.056,.037),wetClay);
    float coarse=clamp(1.+1.25*grit+.68*crumbs,.34,1.86);
    float grainLight=clamp(1.+2.4*(earthGrain.g-.43),.30,1.78);
    float fresh=smoothstep(.015,.38,groundChange.y);
    float fluting=wall*groundChange.x*(.5+.5*cos(156.*vWP.y+1.78*crumbs+21.*(site.x+site.y)));
    // The broken face shows darker wet ribbons between strokes. Keep
    // the iron-rich, damp centre the same tone through the blade handoff.
    vec3 lifted=mix(loam,vec3(.060,.037,.022),.93*fresh*wetClay);
    diffuseColor.rgb=lifted*coarse*grainLight*(1.-.18*groundChange.x+.29*exposedFace-.34*fluting);
    diffuseColor.rgb*=clamp(1.-hollow.y*20.,.5,1.22)*(1.-.53*contact+.18*tread.g);
    diffuseColor.rgb=mix(vec3(.052,.046,.040)*coarse*grainLight,diffuseColor.rgb,
     smoothstep(.010,.041,edge+.011*crumbs+.008*grit));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.118,.077,.048),pond);
    roughnessFactor=mix(clamp(.94-.11*wetClay-.26*sheen-.12*contact+.14*grit
     -.13*exposedFace*wetClay,.38,.99),.18,pond);`)
    .replace('#include <normal_fragment_maps>',`
    vec2 clayGradient=vec2(dFdx(earthGrain.r),dFdy(earthGrain.r));
    normal=perturbNormalArb(-vViewPosition,normal,bumpScale*clayGradient,faceDirection);
    vec2 d=vec2(.0125,0.);
    float ax=pressureAt(vWP.xz+d).r-pressureAt(vWP.xz-d).r;
    float az=pressureAt(vWP.xz+d.yx).r-pressureAt(vWP.xz-d.yx).r;
    normal=normalize(mix(normal,normalize(vNormal),.46*contact)+mat3(viewMatrix)*vec3(ax,0.,az)*.43*trackWeight);`)
    .replace('#include <lights_physical_fragment>',`
    pud=pond*(1.-snow);
    normal=normalize(mix(normal,mat3(viewMatrix)*vec3(0.,1.,0.),.986*pud));
    #include <lights_physical_fragment>
    material.specularColor*=mix(.45,.93,max(pud,sheen));`);
  };
  return m;
 }
 // Pocket depth is a local estimate against the lower part of a 25 cm
 // ring. A flat or tilted plane cannot pond. A second, smaller stencil
 // gives the packed crevices darker occlusion even after excavation.
 function measure(g,attr){
  const {heights:h,column:c,nx,nz}=g,a=attr.array;
  for(let i=1;i<nx;i++)for(let j=1;j<nz;j++){
   const k=i*c+j;
   a[2*k+1]=(h[k-1]+h[k+1]+h[k-c]+h[k+c])*.25-h[k];
   if(i<5||j<5||i>nx-5||j>nz-5)continue;
   const l=h[k-5*c],r=h[k+5*c],u=h[k-5],v=h[k+5];
   const rim=.80*Math.min(l,r,u,v)+.05*(l+r+u+v);
   a[2*k]=clamp(rim-h[k],-.014,.014);
  }
  attr.needsUpdate=true;
 }
 // Break up the sawn inner lip and cluster earth fragments in one indexed
 // draw. Each top and buried skirt vertex follows its own field triangle.
 function fragments(bed){
  const {x0,x1,z0,z1}=bed.box;
  const pos=[],uv=[],color=[],faces=[],lift=[],pieces=[];
  let seed=41561;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function piece(x,z,r,chip){
   const count=3+Math.floor(3*rand()),first=lift.length;
   const angle=rand()*Math.PI*2,aspect=.53+.49*rand();
   const stone=chip||rand()<.19;
   // Linear reflectance before the shared aggregate map (mean ~0.6).
   // Skirts pick up clay fines even where the core is broken asphalt.
   const value=(chip?.113:stone?.172:.196)*(.68+rand()**2*.94);
   const height=chip?.004+.008*rand():r*(.33+.34*rand());
   pieces.push({x,z,chip,first,end:first+count*2});
   for(let k=0;k<count;k++){
    const t=angle+(k+.36*rand())*Math.PI*2/count;
    const dx=Math.cos(t)*r,dz=-Math.sin(t)*r*aspect;
    const a=first+k*2,b=first+((k+1)%count)*2;
    faces.push(a,b,a+1,b,b+1,a+1);
    if(k>0&&k<count-1)faces.push(first+1,a+1,b+1);
    for(let top=0;top<=1;top++){
     const scale=top?.31+.31*rand():.89+.31*rand();
     const X=clamp(x+dx*scale,x0,x1),Z=clamp(z+dz*scale,z0,z1);
     pos.push(X,0,Z);uv.push((X-x0)*4.2,(Z-z0)*4.2);
     lift.push(top?height*(.64+.36*rand()):-.002);
     const v=value*(top?1.16:.71);
     color.push(v,v*(stone?.87:.67),v*(stone?.78:.43));
    }
   }
  }
  for(let i=0;i<240;i++){
   const x=x0+.035+rand()*(x1-x0-.07),z=z0+.035+rand()*(z1-z0-.07);
   const r=.006+.018*rand()**2;
   piece(x,z,r,false);
   piece(x+.050*(rand()-.5),z+.050*(rand()-.5),r*(.30+.36*rand()),false);
  }
  // Friable clumps leave a fan of crushed grains beside the larger core.
  for(let i=0;i<13;i++){
   const {x,z}=pieces[2*Math.floor(rand()*240)];
   for(let k=0;k<4;k++)piece(x+.056*(rand()-.5),z+.045*(rand()-.5),.003+.008*rand(),false);
  }
  for(const side of [0,1]){
   for(let x=x0+.011;x<x1;x+=.018+.020*rand())
    piece(x,side?z1-.012:z0+.012,.010+.015*rand(),true);
   for(let z=z0+.011;z<z1;z+=.018+.020*rand())
    piece(side?x1-.012:x0+.012,z,.010+.015*rand(),true);
  }
  const geo=new THREE.BufferGeometry();
  const vertices=new THREE.Float32BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position',vertices);geo.setIndex(faces);
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
  const earth=VerveSection.exposedEarth();
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,map:earth.map,
   bumpMap:earth.bumpMap,bumpScale:.00049,roughness:.87,envMapIntensity:.46});
  const mesh=new THREE.Mesh(geo,mat);
  mesh.name='Bonded clay clods and fractured asphalt lip';mesh.receiveShadow=true;
  mesh.raycast=()=>{}; // The parent supplies the exact triangle for tool and sole contacts.
  function settle(g,relief){
   const p=vertices.array;
   for(const {x,z,chip,first,end} of pieces){
    const n=Math.round((x-x0)/g.spacing)*g.column+Math.round((z1-z)/g.spacing);
    const scale=chip?1:(1-ramp(.012,.24,g.state[3*n+2]))*
     (1-.87*g.state[3*n])*(1-.94*ramp(.006,.012,relief[2*n]));
    for(let k=first;k<end;k++){
     const X=p[3*k],Z=p[3*k+2],base=g.height(X,Z);
     let y=base+(lift[k]+.002)*scale-.002;
     if(chip)y=Math.min(y,g.height(X,Z,g.datum)-.0003);
     p[3*k+1]=y;
    }
   }
   vertices.needsUpdate=true;
   geo.computeVertexNormals();
   // Blend toward the local bed normal at each grain. The skirts remain
   // rounded and catch the sky, including on the moving sides of a cast.
   const normals=geo.attributes.normal.array,base=g.geo.attributes.normal.array;
   for(const {x,z,chip,first,end} of pieces){
    const n=3*(Math.round((x-x0)/g.spacing)*g.column+Math.round((z1-z)/g.spacing));
    const blend=chip?.41:.54;
    for(let k=first*3;k<end*3;k+=3){
     const a=normals[k]+blend*base[n],b=normals[k+1]+blend*base[n+1],d=normals[k+2]+blend*base[n+2];
     const length=Math.sqrt(a*a+b*b+d*d);
     normals[k]=a/length;normals[k+1]=b/length;normals[k+2]=d/length;
    }
   }
   geo.computeBoundingBox();geo.computeBoundingSphere();
  }
  return {mesh,settle};
 }
 // Leave an irregular cap where a clump has landed. The mass and most
 // of its relief already live in the contact field. Bury the tiny crown
 // when subsequent clumps cover it or a foot presses it into the pile.
 function deposits(bed){
  const {noise}=VerveField,count=256,sides=5,verts=2*sides+1;
  const g=new THREE.BufferGeometry(),pos=new THREE.BufferAttribute(new Float32Array(count*verts*3),3);
  pos.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position',pos);
  const t=new THREE.BufferAttribute(new Float32Array(count*verts*2),2),c=new THREE.BufferAttribute(new Float32Array(count*verts*3),3);
  g.setAttribute('uv',t);g.setAttribute('color',c);
  const idx=[];
  for(let i=0;i<count;i++)for(let j=0;j<sides;j++){
   const a=i*verts+2*j,b=i*verts+2*((j+1)%sides);
   idx.push(a,b,a+1,b,b+1,a+1,a+1,b+1,i*verts+2*sides);
  }
  g.setIndex(idx);g.setDrawRange(0,0);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(250.75,.04,350),1.46);
  const earth=VerveSection.exposedEarth();
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,map:earth.map,bumpMap:earth.bumpMap,
   bumpScale:.00075,roughness:.805,envMapIntensity:.30});
  const m=new THREE.Mesh(g,mat);m.name='Deposited wet clods';m.raycast=()=>{};m.receiveShadow=true;m.visible=false;
  function sync(){
   let n=0;
   const field=bed.grid;
   for(const {x,z,radius:r,level,id} of bed.clods){
    const h=field.height(x,z),k=Math.round((x-bed.box.x0)/field.spacing)*field.column+Math.round((bed.box.z1-z)/field.spacing);
    const buried=ramp(.40*r,.91*r+.017,h-level);
    if(buried>=1||h<level-.038||field.state[3*k+1]<.008)continue;
    const peak=Math.min(.015,r*.61)*(1-buried)*(1-ramp(0,.17,field.state[3*k+2]));
    if(peak<.001)continue;
    const a=noise(id,316)*6.283,b=.079+.067*noise(id,34);
    function point(dx,dz,rise,intensity){
     const X=clamp(x+dx,bed.box.x0,bed.box.x1),Z=clamp(z+dz,bed.box.z0,bed.box.z1);
     pos.setXYZ(n,X,field.height(Math.fround(X),Math.fround(Z))+rise,Z);
     t.setXY(n,X*6.32,Z*6.32);c.setXYZ(n,b*intensity,b*intensity*.64,b*intensity*.38);n++;
    }
    for(let j=0;j<sides;j++){
     const theta=a-(j+.31*noise(j,id))*6.283/sides;
     const d=r*(.65+.63*noise(2*j+1,id)),dx=Math.cos(theta)*d,dz=Math.sin(theta)*d*.82;
     point(dx,dz,-.002,.5);
     point(dx*.71,dz*.64,peak*(.46+.53*noise(j+68,id)),.89);
    }
    point(.24*r*Math.cos(a),.16*r*Math.sin(a),peak,1.04);
   }
   m.visible=n>0;g.setDrawRange(0,n/verts*sides*9);
   if(n){t.needsUpdate=pos.needsUpdate=c.needsUpdate=true;g.computeVertexNormals();}
  }
  return {m,sync};
 }
 function update(mesh,bed){
  const f=finishes.get(mesh),g=bed.grid;
  if(typeof camera!=='undefined'&&camera){
   const p=camera.position,{x0,x1,z0,z1}=bed.box;
   f.fragments.mesh.visible=(p.x-(x0+x1)*.5)**2+(p.z-(z0+z1)*.5)**2<26*26;
  }
  if(f.revision===g.revision)return;
  measure(g,f.relief);
  f.fragments.settle(g,f.relief.array);f.arrivals.sync();
  f.revision=g.revision;
 }
 function make(bed,marks){
  const g=bed.grid,relief=new THREE.BufferAttribute(new Float32Array(2*g.count),2);
  g.geo.setAttribute('bedRelief',relief.setUsage(THREE.DynamicDrawUsage));
  const mesh=new THREE.Mesh(g.geo,material(bed,marks)),bits=fragments(bed);
  mesh.name='West service bed / diggable clay';mesh.receiveShadow=true;mesh.castShadow=true;
  const arrivals=deposits(bed);
  mesh.add(bits.mesh,arrivals.m);
  finishes.set(mesh,{relief,fragments:bits,arrivals,revision:-1});update(mesh,bed);
  return mesh;
 }
 return {make,update};
})();
