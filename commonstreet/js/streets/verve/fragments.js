/* Fractured, loose asphalt plates. The broken cross sections and the
 * rigid hulls share the same polygon. Tiny fines are the only particles. */
globalThis.VerveFragments=(()=>{
 const T=THREE;
 function template(k){
  // Six to eight-sided convex chips, with a thinner edge than a whole lift.
  const sides=6+k%3,r=[.136,.088,.104,.062,.071,.049][k],h=.026+r*.132;
  const ring=[],all=[],top=[],bottom=[],faces=[];
  for(let i=0;i<sides;i++){
   const a=-Math.PI*2*i/sides+.081*Math.sin(5*i+1.7*k),d=r*(.886+.113*Math.cos(1.8*i+3.6*k));
   ring.push([Math.cos(a)*d,Math.sin(a)*d*(.57+.26*(k%3)/2)]);
  }
  let area=0,x=0,z=0;
  for(let i=0;i<sides;i++){
   const [a,b]=ring[i],[c,d]=ring[(i+1)%sides],cross=a*d-b*c;
   area+=cross;x+=(a+c)*cross;z+=(b+d)*cross;
  }
  x/=3*area;z/=3*area;
  for(const y of [h/2,-h/2])for(const [a,b] of ring)all.push([a-x,y,b-z]);
  for(let i=0;i<sides;i++){top.push(i);bottom.unshift(i+sides);}
  faces.push(top,bottom);
  for(let i=0;i<sides;i++){const j=(i+1)%sides;faces.push([j,i,i+sides,j+sides]);}
  // Keep every supporting corner. Between them the torn edge wanders
  // at most 1.2 mm laterally and 1.3 mm vertically from the paired hull.
  // Separate cap and wall normals leave a crisp lip when a plate flips.
  const pos=[],rgb=[],uv=[],index=[],edge=[],salt=VerveField.noise;
  // A plate carries its own ravelled margin and split when thrown or
  // overturned. The local coordinates are independent of body rotation.
  const angle=2.4*k+.22,c=Math.cos(angle)/r,s=Math.sin(angle)/r;
  function vertex(point,u,v,tone,margin=-1){
   pos.push(...point);uv.push(u+k*.37,v+k*.23);
   rgb.push(tone,tone*.96,tone*.91);
   edge.push(point[0]*c-point[2]*s,point[0]*s+point[2]*c,margin,salt(k,12));
   return pos.length/3-1;
  }
  const crown=vertex([0,h/2,0],0,0,.076,0),sole=vertex([0,-h/2,0],0,0,.067,0);
  let run=0;
  for(let i=0;i<sides;i++){
   const [ax,,az]=all[i],[bx,,bz]=all[(i+1)%sides];
   const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
   const count=Math.ceil(length/.009);
   let previous;
   for(let j=0;j<=count;j++){
    const t=j/count,corner=j===0||j===count,band=[];
    for(let b=0;b<=4;b++){
     const n=5*j+b,grain=salt(n+9*k,i+7);
     const cap=b===0||b===4;
     const shift=corner?0:cap?-.0012*grain:.0032*(grain-.5);
     const y=(.5-b*.25)*h+(corner?0:cap?(b===0?-1:1)*.0013*salt(n,i+k):
      (salt(n,i+k)-.5)*.009);
     const p=[ax+dx*t-dz*shift/length,y,az+dz*t+dx*shift/length];
     // Exposed aggregate is brighter than the binder around each grain.
     const shade=.052+.045*grain+.142*Math.pow(grain,9);
     band[b]=vertex(p,run+length*t,y,shade);
     if(cap)band[b===0?5:6]=vertex(p,p[0],p[2],(b===0?.078:.066)*(.82+.46*grain),1);
    }
    if(previous){
     index.push(crown,previous[5],band[5],sole,band[6],previous[6]);
     for(let b=0;b<4;b++)index.push(band[b],previous[b],previous[b+1],
      band[b],previous[b+1],band[b+1]);
    }
    previous=band;
   }
   run+=length;
  }
  const geo=new T.BufferGeometry();
  for(const [name,data,size] of [['position',pos,3],['uv',uv,2],['color',rgb,3],['plateEdge',edge,4]])
   geo.setAttribute(name,new T.Float32BufferAttribute(data,size));
  geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingSphere();
  return {geo,h,r,all,faces,mass:-area*.5*h*VerveWorksPlan.materials.asphalt.kgM3};
 }
 function cloud(){
  const positions=[],phase=[],salt=VerveField.noise;
  for(let i=0;i<63;i++){
   const a=i*2.39996,d=salt(i,19);
   positions.push(Math.cos(a)*d,Math.sin(a)*d,salt(13,i));
   phase.push(salt(i,91),salt(i,45),i%8===1?1:0);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('drift',new T.Float32BufferAttribute(phase,3));
  const material=new T.ShaderMaterial({uniforms:{age:{value:0},lens:{value:620}},depthWrite:false,transparent:true,
   vertexShader:`attribute vec3 drift;
   uniform float age,lens;
   varying vec4 puff;
   void main(){
    float t=max(0.,age-drift.x*.11);
    float debris=drift.z;
    float spread=1.-exp(-3.2*t);
    vec2 wind=position.xy*(.09+spread*(.72+.46*drift.y));
    float h=.06+spread*(.27+position.z*.59)+.31*t;
    h=mix(h,.054+(.72+2.02*position.z)*t-4.905*t*t,debris);
    vec4 p=modelViewMatrix*vec4(wind.x+.24*t,h,wind.y,1.);
    gl_Position=projectionMatrix*p;
    float size=mix(.10+(.32+.83*drift.y)*spread,.012+.034*drift.y,debris);
    gl_PointSize=clamp(size*lens/max(.2,-p.z),1.,680.);
    float life=drift.y*.62+1.04;
    float alpha=smoothstep(0.,.045,t)*(1.-smoothstep(.06,life,t))*(1.-smoothstep(-.02,.07,-h));
    float light=(1.-smoothstep(.025,.19,t))*smoothstep(.42,.85,position.z);
    vec3 dust=mix(vec3(.088,.069,.056),vec3(.32,.274,.217),drift.x);
    puff=vec4(mix(dust+light*vec3(5.6,1.42,.21),vec3(.048,.042,.035),debris),alpha*mix(.34,.93,debris));
   }`,
   fragmentShader:`varying vec4 puff;
   void main(){
    vec2 p=2.*gl_PointCoord-1.;float r=dot(p,p);
    float grit=fract(72.91*fract(dot(floor(gl_FragCoord.xy),vec2(.041,.082))));
    float a=(1.-smoothstep(.02,1.,r))*(.79+.21*grit);
    gl_FragColor=vec4(puff.rgb,puff.a*a);
   }`});
  const points=new T.Points(g,material);
  points.frustumCulled=false;points.visible=false;points.name='Airborne road dust';
  points.onBeforeRender=(r,s,c)=>{
   material.uniforms.lens.value=.5*c.projectionMatrix.elements[5]*(r.getRenderTarget()?.height??r.domElement.height);
  };
  return points;
 }
 function create(root,height){
  const patterns=Array.from({length:6},(_,i)=>template(i));
  const {map,bumpMap}=VerveSection.exposedEarth();
  const mat=new T.MeshStandardMaterial({vertexColors:true,map,bumpMap,bumpScale:.0017,
   roughness:.91,envMapIntensity:.62});
  mat.customProgramCacheKey=()=>'verve-fractured-plate-v3';
  mat.onBeforeCompile=shader=>{
   // Metric UVs travel with each plate. Use the section's angular stone
   // and finer relief at different scales, tinting once in color_fragment.
   shader.vertexShader=shader.vertexShader
    .replace('#include <common>','#include <common>\nattribute vec4 plateEdge;varying vec4 margin;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nmargin=plateEdge;');
   shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>','#include <common>\nvarying vec4 margin;')
    .replace('#include <map_fragment>',`
    float fleck=texture2D(map,vUv*5.7).g;
    float powder=texture2D(bumpMap,vUv).g;
    float quartz=smoothstep(.717,.88,fleck);
    float tone=clamp(.90+2.06*(fleck-.58)+2.44*(powder-.43),.28,1.86);
    float fray=(fleck-.58)*.34+(powder-.43)*.50;
    float ragged=smoothstep(.73,.97,margin.z+fray+.15*sin(margin.x*17.+margin.w*31.));
    float crack=margin.x+.126*abs(margin.y-.14)+.24*fray+.50*margin.w-.34;
    float branch=crack-.72*max(0.,margin.y-.17);
    float split=(1.-smoothstep(.004,.026,min(abs(crack),abs(branch))))*
     smoothstep(.04,.57,margin.z)*smoothstep(.12,.48,margin.w+.24*margin.y);
    diffuseColor.rgb=(vec3(tone)+vec3(1.36,1.23,1.02)*quartz)*
     (1.-.53*ragged)*(1.-.81*split)*(1.-.19*smoothstep(.011,.075,crack));`);
  };
  const pieces=[],smoke=cloud(),reserve=patterns.map(p=>{
   const mesh=new T.Mesh(p.geo,mat);mesh.receiveShadow=mesh.castShadow=true;
   mesh.visible=false;root.add(mesh);return mesh;
  });
  root.add(smoke);
  let age=3;
  function release(x,z,seed){
   smoke.position.set(x,VerveWorksPlan.surface(x,z)+.015,z);age=0;
   smoke.visible=true;smoke.material.uniforms.age.value=0;
   if(pieces.length>=18)return;
   for(const [i,p] of patterns.entries()){
    const a=seed*.62+i*2.39996,dx=Math.cos(a),dz=Math.sin(a),d=.21+.32*VerveField.noise(i,seed+3);
    const X=x+d*dx,Z=z+d*dz;
    const hull=new CANNON.ConvexPolyhedron({vertices:p.all.map(v=>new CANNON.Vec3(...v)),faces:p.faces.map(f=>f.slice())});
    const b=physDyn(hull,p.mass,X,Math.max(VerveWorksPlan.surface(X,Z),height(X,Z))+.13+.028*i,Z);
    b.quaternion.setFromEuler(.18+i*.112,a,-.08-.056*i);
    const roll=.31+VerveField.noise(i+5,seed)*.8;
    b.velocity.set(roll*dx,.62+VerveField.noise(i,seed)*1.23,roll*dz);
    b.angularVelocity.set(5.33*dz,2.5*dx,-5.06*dx);
    b.angularDamping=.46;
    const mesh=reserve.pop()||new T.Mesh(p.geo,mat);mesh.geometry=p.geo;
    mesh.visible=mesh.receiveShadow=mesh.castShadow=true;
    mesh.name='Displaced asphalt '+(pieces.length+1);
    mesh.position.copy(b.position);mesh.quaternion.copy(b.quaternion);
    if(!mesh.parent)root.add(mesh);pieces.push({b,mesh,p});
   }
  }
  function step(dt){
   age+=dt;smoke.visible=age<1.82;smoke.material.uniforms.age.value=age;
   for(const {mesh,b} of pieces){
    mesh.position.copy(b.position);mesh.quaternion.copy(b.quaternion);
   }
  }
  function warm(){
   if(pieces.length)return;
   const p=reserve[0];
   smoke.position.set(258.4,.12,355.5);smoke.material.uniforms.age.value=.12;
   smoke.visible=p.visible=true;p.position.copy(smoke.position);
   return ()=>{p.visible=smoke.visible=false;smoke.material.uniforms.age.value=age;};
  }
  function reset(){
   for(const {mesh,b} of pieces){mesh.visible=false;reserve.push(mesh);physRemove(b);}
   pieces.length=0;age=3;smoke.visible=false;
  }
  function report(){
   const v=new T.Vector3();
   let minimum=null,asleep=0,mass=0;
   const plates=pieces.map(({p,b})=>{
    let gap=Infinity;
    for(const q of p.all){
     v.fromArray(q).applyQuaternion(b.quaternion).add(b.position);
     gap=Math.min(gap,v.y-height(v.x,v.z));
    }
    if(b.sleepState===CANNON.Body.SLEEPING)asleep++;
    minimum=Math.min(minimum??gap,gap);mass+=b.mass;
    return {x:b.position.x,y:b.position.y,z:b.position.z,gap,speed:b.velocity.length()};
   });
   return {plates,mass,minimum,asleep,age};
  }
  return {warm,step,release,reset,report,pieces,get age(){return age;}};
 }
 return {create,template};
})();
