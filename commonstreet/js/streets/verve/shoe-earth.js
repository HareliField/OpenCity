/* Thin wet clumps on a shoe's welt. Anchor each cluster to an existing
 * vertex of the displayed skin. Keep its four joint weights so it bends
 * with the toe roll. The pressure map owns accumulation and wear. */
globalThis.VerveShoeEarth=(()=>{
 const T=THREE;
 function rim(foot,low,across,up,forward){
  const candidates=new Map();
  for(const v of foot){
   const h=v.h-low;
   if(h<.006||h>.047)continue;
   const side=v.x>0?1:-1,slot=Math.floor(v.z/.012)*2+(side===1?0:1);
   const score=Math.abs(v.x)-.53*Math.abs(h-.017);
   if((candidates.get(slot)?.score??-Infinity)>=score)continue;
   candidates.set(slot,{v,h,score,side,across,up,forward});
  }
  for(const candidate of candidates.values()){
   const {v}=candidate;
   if(Math.abs(v.w-1)<.46&&v.u>.75&&v.u<7.1)continue;
   (v.layer.seeds??=[]).push(candidate);
  }
 }
 function make(layer,state){
  const {mesh,p,w,j,ps,ws,seeds}=layer;
  if(!seeds?.length||mesh.morphTargetInfluences?.length||!mesh.skeleton)return;
  const idx=[],xyz=[],colors=[],weights=[],joints=[],centers=[],clumps=[];
  const back=new T.Matrix3().setFromMatrix4(mesh.bindMatrix.clone().invert());
  const vtx=new T.Vector3(),origin=new T.Vector3();
  let random=1379;
  const rand=()=>((random=Math.imul(random,1664525)+1013904223>>>0)/4294967296);
  const kReads=['getX','getY','getZ','getW'];
  function cluster(s,small){
   const {v,side,h,across,up,forward}=s;
   const start=xyz.length/3;
   const length=small?.0022+.003*rand():.005+.011*rand();
   const lift=Math.min(h*.52,small?.0019+.001*rand():.003+.005*rand());
   const depth=small?.0017+.0019*rand():.0033+.0037*rand();
   const shift=(small?.75:.18)*(rand()-.5)*length;
   const color=.064+.141*rand()**2;
   origin.fromBufferAttribute(p,v.i).multiplyScalar(ps);
   function vertex(x,y,z,gain){
    vtx.copy(across).multiplyScalar(side*x).addScaledVector(up,y).addScaledVector(forward,z+shift);
    vtx.applyMatrix3(back).add(origin);
    xyz.push(vtx.x,vtx.y,vtx.z);
    centers.push(origin.x,origin.y,origin.z,0);
    colors.push(color*gain,color*.59*gain,color*.32*gain);
    for(const read of kReads){joints.push(j[read](v.i));weights.push(w[read](v.i)*ws);}
   }
   // A skirt within the leather edge and an asymmetric raised face.
   for(let i=0;i<5;i++){
    const a=(i+.33*rand())*(2*Math.PI/5),y=lift*Math.sin(a),z=length*Math.cos(a);
    vertex(-.0015,y,z,.55);
    vertex(depth*(.46+.49*rand()),y*(.61+.37*rand()),z*.83,.68+.48*rand());
   }
   vertex(depth,.22*lift,length*(rand()-.5),.95+.53*rand());
   for(let i=0;i<5;i++){
    const a=start+i*2,b=start+(i+1)%5*2;
    // Increasing angle from forward to up has inward winding on +X.
    if(side<0)idx.push(a,b,a+1,a+1,b,b+1,a+1,b+1,start+10);
    else idx.push(a,a+1,b,a+1,b+1,b,a+1,start+10,b+1);
   }
   clumps.push({start,v,wet:rand()*.23+.035});
  }
  for(const s of seeds){cluster(s,false);if(rand()>.38)cluster(s,true);}
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const mask=new T.Float32BufferAttribute(centers,4).setUsage(T.DynamicDrawUsage);
  g.setAttribute('soleOrigin',mask);g.setIndex(idx);g.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({vertexColors:true,skinning:true,roughness:.73,envMapIntensity:.38});
  mat.name='Contacted clay / shoe edges';
  mat.customProgramCacheKey=()=>'verve-welt-1';
  mat.onBeforeCompile=sh=>{
   sh.uniforms.verveWear=state.load;
   sh.vertexShader=sh.vertexShader.replace('#include <common>',
    '#include <common>\nattribute vec4 soleOrigin;uniform vec3 verveWear;')
    .replace('#include <begin_vertex>',`#include <begin_vertex>
     float carry=abs(soleOrigin.w)*(soleOrigin.w<0.?verveWear.x:verveWear.y);
     transformed=mix(soleOrigin.xyz,transformed,smoothstep(.004,.57,carry));`);
  };
  const view=new T.SkinnedMesh(g,mat);
  view.name='Adhering clay';view.frustumCulled=false;
  view.bind(mesh.skeleton,mesh.bindMatrix);view.bindMode=mesh.bindMode;
  view.layers.mask=mesh.layers.mask;view.receiveShadow=true;view.raycast=()=>{};
  mesh.add(view);
  function update(){
   let any=false;
   for(const {start,v,wet} of clumps){
    const s=state.shoes[v.side],k=Math.round(v.u)*3+Math.round(v.w);
    const exposed=Math.max(0,(s.tread[k]-wet)/(1-wet));
    any=any||exposed*s.wear>.004;
    for(let j=0;j<11;j++)mask.setW(start+j,v.side?exposed:-exposed);
   }
   mask.needsUpdate=true;view.visible=any;
  }
  function release(){mesh.remove(view);mat.dispose();g.dispose();}
  return {view,update,release};
 }
 return {rim,make};
})();
