/* Shop-specific artwork lives in each room. This builder takes rectangles
 * measured from the top left of its atlas, in pixels. Reuse one set of unit
 * shapes across stores. Add a transformed copy before editing geometry. */
globalThis.ShopGeometry=(()=>{
 const T=THREE;
 function random(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
 // Consolidate indexed parts by finish within a single distance class.
 // Each moving assembly has its own pivot and never shares static bounds.
 const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry(),rod=new T.CylinderGeometry(1,1,1,8);
 const up=new T.Vector3(0,1,0),point=a=>new T.Vector3(...a);
 function create({blank,stone,width=1024,height=1024}){
  if(!(width>0&&height>0&&blank?.length===4&&stone?.length===4))throw Error('Missing shop atlas bounds');
  function batch(parent,m,name,range){
   const node=new T.Group(),bins=new Map(),M=new T.Matrix4(),N=new T.Matrix3(),p=new T.Vector3(),c=new T.Color();
   node.name=name;node.userData.range=range;parent.add(node);
   function add(g,mat,color,x,y,z,w=1,h=1,d=1,uv=blank,rotation=null){
    M.identity();
    if(rotation?.isQuaternion)M.makeRotationFromQuaternion(rotation);
    else if(rotation)M.makeRotationFromEuler(new T.Euler(...rotation,'YXZ'));
    M.scale(p.set(w,h,d));M.setPosition(x,y,z);N.getNormalMatrix(M);
    if(!bins.has(mat))bins.set(mat,{position:[],normal:[],color:[],uv:[],index:[]});
    const b=bins.get(mat),base=b.position.length/3,{position,normal,color:surface,uv:src}=g.attributes;
    c.setHex(color).convertSRGBToLinear();
    for(let i=0;i<position.count;i++){
     p.fromBufferAttribute(position,i).applyMatrix4(M);b.position.push(p.x,p.y,p.z);
     p.fromBufferAttribute(normal,i).applyNormalMatrix(N);b.normal.push(p.x,p.y,p.z);
     if(surface)b.color.push(c.r*surface.getX(i),c.g*surface.getY(i),c.b*surface.getZ(i));
     else b.color.push(c.r,c.g,c.b);
     b.uv.push((uv[0]+src.getX(i)*uv[2])/width,1-(uv[1]+(1-src.getY(i))*uv[3])/height);
    }
    for(const i of g.index.array)b.index.push(base+i);
   }
   function box(color,x,y,z,w,h,d,uv=stone,r){add(cube,'wood',color,x,y,z,w,h,d,uv,r);}
   function metal(color,x,y,z,w,h,d,r){add(cube,'metal',color,x,y,z,w,h,d,blank,r);}
   function line(color,a,b,r,mat='metal'){
    const v=point(b).sub(point(a)),h=v.length(),q=new T.Quaternion().setFromUnitVectors(up,v.normalize());
    add(rod,mat,color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,h,r,blank,q);
   }
   function turn(mat,color,x,y,z,profile,n=14,rotation){
    const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n);
    add(g,mat,color,x,y,z,1,1,1,blank,rotation);
   }
   function finish(){
    for(const [mat,b] of bins){
     const geo=new T.BufferGeometry();
     for(const key of ['position','normal','color','uv'])geo.setAttribute(key,new T.Float32BufferAttribute(b[key],key==='uv'?2:3));
     geo.setIndex(b.index);geo.computeBoundingSphere();
     const mesh=new T.Mesh(geo,m[mat]);mesh.name=m[mat].name;
     mesh.castShadow=['metal','fabric','wood','enamel','leaves'].includes(mat);
     mesh.receiveShadow=true;node.add(mesh);
    }
    bins.clear();return node;
   }
   return {node,box,metal,line,turn,add,finish};
  }
  // Indexed surface for wraparound upholstery, bent sheets and leaf blades.
  function grid(cols,rows,sample){
   const pos=[],uv=[],indices=[];
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows,k=pos.length/3;
    pos.push(...sample(u,v,i,j));uv.push(u,v);
    if(i&&j)indices.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
  }
  return {batch,grid,random,cube,plane,rod,point,up};
 }
 // Workshop has no city reflection pass. Coplanar faces share one planar
 // capture on a dirty draw. The oblique near plane excludes the room behind.
 // The live city uses its own quality-dependent shop capture instead.
 function mirrorStudy(node,material,z){
  const mesh=node.children.find(m=>m.material===material);
  const target=new T.WebGLRenderTarget(640,400),eye=new T.PerspectiveCamera();
  const projection=new T.Matrix4(),plane=new T.Plane(),clip=new T.Vector4(),corner=new T.Vector4();
  const normal=new T.Vector3(0,0,1),look=new T.Vector3();
  material.onBeforeCompile=sh=>{
   sh.uniforms.silver={value:target.texture};sh.uniforms.silverProject={value:projection};
   sh.vertexShader=sh.vertexShader.replace('#include <common>',
     '#include <common>\nuniform mat4 silverProject;varying vec4 projected;')
    .replace('#include <project_vertex>',
     '#include <project_vertex>\nprojected=silverProject*modelMatrix*vec4(transformed,1.);');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',
     '#include <common>\nuniform sampler2D silver;varying vec4 projected;')
    .replace('#include <tonemapping_fragment>',
     'gl_FragColor.rgb=mix(gl_FragColor.rgb,texture2D(silver,projected.xy/projected.w).rgb,.91);\n#include <tonemapping_fragment>');
  };
  mesh.onBeforeRender=(renderer,scene,camera)=>{
   if(camera.position.z<=z||camera===eye)return;
   eye.copy(camera);eye.position.z=2*z-camera.position.z;
   eye.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(normal);
   eye.lookAt(camera.getWorldDirection(look).reflect(normal).add(eye.position));
   eye.updateMatrixWorld();
   projection.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
   projection.multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
   plane.set(normal,-z-.006).applyMatrix4(eye.matrixWorldInverse);
   clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
   const e=eye.projectionMatrix.elements;
   corner.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
   const denom=clip.dot(corner);if(Math.abs(denom)<1e-6)return;
   clip.multiplyScalar(2/denom);e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;
   const prev=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate;
   mesh.visible=false;renderer.shadowMap.autoUpdate=false;
   try{renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,eye);}
   finally{renderer.setRenderTarget(prev);renderer.shadowMap.autoUpdate=auto;mesh.visible=true;}
  };
  material.addEventListener('dispose',()=>target.dispose());
 }
 return {create,mirrorStudy};
})();
