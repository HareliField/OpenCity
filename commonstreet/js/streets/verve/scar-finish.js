/* Pothole detail for the isolated road panels. The field owns every
 * load-bearing face. These grains are embedded in the stone bed and the
 * larger loose pieces have separate bodies in the road simulation. */
globalThis.VerveScarFinish=(()=>{
 const materials=new WeakMap();
 // The two closest stones define a shared split. Keep its width in
 // metres on the projected face. The chip and its neighbour use the
 // same torn boundary, including around a bend in the cut.
 const fractureCells=`
 vec4 brokenCell(vec2 p){
  vec2 tile=floor(p),f=fract(p),nearPt=vec2(0.),otherPt=vec2(0.);
  float firstD=10.,secondD=10.,hue=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
   vec2 k=vec2(float(i),float(j));
   float seed=hash21(tile+k);
   vec2 delta=f-k-.09-.82*vec2(seed,fract(seed*29.713));
   float d=dot(delta,delta);
   if(d<firstD){
    secondD=firstD;otherPt=nearPt;firstD=d;nearPt=delta;hue=fract(83.07*seed);
   }else if(d<secondD){secondD=d;otherPt=delta;}
  }
  return vec4(nearPt,.5*(secondD-firstD)/max(.01,length(otherPt-nearPt)),hue);
 }`;
 // Run after the road's wearing-course shader and before soil transfer.
 // Reuse its graded stone, cumulative wetness, shelter and snow values.
 const layers=`
 if(dot(abs(scarState),vec3(1.))>0.){
  float loss=scarState.x;
  float torn=scarState.y;
  float debris=scarState.z;
  vec3 facing=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));
  float side=1.-smoothstep(.51,.93,facing.y);
  float lip=max(torn,smoothstep(.001,.011,-loss));
  float detail=1.-smoothstep(.008,.031,footprint);
  float stoneTexture=texture2D(verveMix,site*1.53).g;
  // Project stone across the vertical faces of the exposed courses.
  vec4 gravel=mix(pebble,grit,.45);
  if(side>.001){
   float wx=facing.x*facing.x/max(.001,dot(facing.xz,facing.xz));
   vec2 south=vec2(site.x,vWP.y),east=vec2(site.y,vWP.y);
   vec4 a=texture2D(verveStone,south*.42);
   vec4 b=texture2D(verveStone,east*.42);
   gravel=mix(gravel,mix(a,b,wx),side);
   float wallMix=mix(texture2D(verveMix,south*1.26).g,texture2D(verveMix,east*1.26).g,wx);
   stoneTexture=mix(stoneTexture,wallMix,side);
  }
  float shard=gravel.r-.32;
  float plain=mix(gritBed-.5,gravel.a-.5,side);
  float finesTone=mix(powder,stoneTexture-.36,side);
  float grind=shard*.52+plain*.32+finesTone*.27;
  // Larger interlocking pieces at the lip, angular crushed gravel on
  // the bottom. Face coordinates follow the wall rather than its shadow.
  vec2 localFace=facing.x>facing.z?vec2(site.y,vWP.y):vec2(site.x,vWP.y);
  bool bedFloor=loss>.079;
  vec2 chipsAt=bedFloor?turn*site*vec2(26.,31.):turn*site*vec2(7.1,9.2);
  if(side>.66)chipsAt=localFace*vec2(11.5,15.);
  vec4 cell=brokenCell(chipsAt+vec2(.087*plain,.069*grind)+.042*vec2(spot,cloud));
  float strata=loss+.037*grind+.013*(spot-.5)+.024*(cell.w-.5)*lip;
  float expose=smoothstep(.004,.022,strata);
  float baseLayer=smoothstep(.062,.095,strata);
  float face=smoothstep(.024,.041,strata);
  float split=smoothstep(.43,.89,torn+.92*grind);
  float crumbs=smoothstep(.14,.56,shard+.33*plain+.13*debris);
  float sparkle=mix(quartz,smoothstep(.52,.82,gravel.r),side)*.43+crumbs*.87;
  float fractureShade=1.-.21*split*(1.-baseLayer);
  vec3 tarFace=mix(vec3(.043,.041,.040),vec3(.083,.077,.069),face);
  tarFace+=vec3(.155,.140,.112)*(sparkle+.08*debris);
  vec3 stoneBed=mix(vec3(.126,.094,.067),vec3(.160,.136,.114),
   clamp(.22+.55*debris+shard+.34*plain,0.,1.));
  // Centimetre-scale grit over compact fines. Avoid magnifying a single
  // texture pebble across the entire width of the exposed base.
  float pebbleBody=(1.-smoothstep(.24,.52,length(cell.xy)+.28*grind))*
   smoothstep(.012,.091,cell.z)*smoothstep(.25,.48,cell.w+.27*(debris-.5));
  float rock=detail*smoothstep(.079,.107,loss)*pebbleBody;
  stoneBed=mix(stoneBed,mix(vec3(.056,.054,.053),vec3(.31,.29,.254),cell.w),rock);
  stoneBed*=clamp(.85+1.34*grind+.54*sparkle+.24*finesTone-.21*pore*(1.-side)+
   2.44*verveMixReady*(stoneTexture-.36),.25,2.17);
  float mineralFace=verveMixReady*(stoneTexture-.36);
  tarFace*=clamp(.92+1.18*grind+2.86*mineralFace,.24,2.24);
  // Dark recessed bitumen between the upper layer and the stone bed.
  float joint=1.-smoothstep(.002,.014,abs(strata-.040));
  vec3 broken=mix(tarFace,stoneBed,baseLayer)*fractureShade*(1.-.64*joint);
  broken*=mix(1.,.60,damp)*mix(1.,.44,pud);
  // Abraded edges are lighter on the crown, nearly black in the seam.
  vec3 rind=diffuseColor.rgb*(1.-.23*split+.68*grind)
   +vec3(.121,.109,.089)*sparkle*lip*(1.-damp);
  vec3 courseColor=mix(mix(diffuseColor.rgb,rind,lip),broken,expose);
  float wear=detail*smoothstep(.08,.58,lip)*(1.-smoothstep(.065,.093,loss));
  float gap=1.-smoothstep(.008,.035+.018*split,cell.z);
  float bevel=smoothstep(.021,.039,cell.z)*(1.-smoothstep(.04,.089,cell.z));
  courseColor*=1.+wear*(.44*(cell.w-.5)-.83*gap+.41*bevel);
  courseColor*=1.-.31*detail*baseLayer*(1.-smoothstep(.0,.068,cell.z));
  diffuseColor.rgb=mix(courseColor,diffuseColor.rgb,snow);
  float coverage=max(lip,expose)*(1.-snow)*(1.-pud);
  roughnessFactor=mix(roughnessFactor,.969-.36*damp-.08*crumbs,coverage);
  slope*=1.-coverage*side*.88;
  slope+=coverage*(.95*(gravel.gb-.5)+.36*(grit.gb-.5)*(1.-side));
  slope+=cell.xy*turn*(rock*.79+wear*bevel*.78);
 }`;
 function material(source){
  if(materials.has(source))return materials.get(source);
  // Three r128 deep-copies userData through JSON. Live binding objects
  // can point back to the source, so copy the metadata shallowly here.
  const view=Object.create(source,{userData:{value:{}}});
  const m=view.clone();
  // MeshStandardMaterial.copy resets defines to STANDARD in this version.
  m.defines={...source.defines};
  m.userData={...source.userData};m.name='Verve road / exposed pavement courses';
  m.customProgramCacheKey=()=>source.customProgramCacheKey()+'+verve-scar-v3';
  m.onBeforeCompile=(shader,renderer)=>{
   shader.verveDamage=true;
   source.onBeforeCompile(shader,renderer);
   shader.vertexShader=shader.vertexShader
    .replace('#include <common>','#include <common>\nattribute vec3 groundState;\nvarying vec3 scarState;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nscarState=groundState;');
   shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>','#include <common>\nvarying vec3 scarState;')
    .replace('void main() {',fractureCells+'\nvoid main() {')
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+layers)
    .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
     vec3 tornFace=cross(dFdx(vViewPosition),dFdy(vViewPosition));
     if(scarState.y>.0&&dot(tornFace,tornFace)>0.)
      normal=normalize(mix(normal,normalize(tornFace),.46*scarState.y));`);
  };
  materials.set(source,m);return m;
 }
 // Repeated damage changes the vertices only. Hold both programs for
 // the life of the street so another cut cannot evict the last user of a
 // shader immediately before its replacement is drawn.
 const finishes=[];
 function binder(crack){
  const index=crack?1:0;
  return finishes[index]??=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,envMapIntensity:.40,
   polygonOffset:crack,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 }
 function relief(x,z,height,seed,sample){
  const group=new THREE.Group();
  group.name='Verve road / bonded fragments and hairlines';
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const tau=2*Math.PI;
  function batch(name,crack=false){
   const xyz=[],rgb=[],indices=[];
   function vertex(u,v,offset,color,k){
    // Query the very coordinates that reach the GPU, even on steep lips.
    u=Math.fround(u);v=Math.fround(v);
    const y=height(u,v);
    if(!Number.isFinite(y))return -1;
    xyz.push(u,y+offset,v);rgb.push(color[0]*k,color[1]*k,color[2]*k);
    return xyz.length/3-1;
   }
   function finish(){
    if(!indices.length)return;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
    const mat=binder(crack);
    const mesh=new THREE.Mesh(geo,mat);
    mesh.name=name;mesh.receiveShadow=true;
    mesh.raycast=()=>{}; // Contacts use the exact road triangles below.
    group.add(mesh);
   }
   function rollback(size){xyz.length=rgb.length=size;}
   // Check the exact breakpoints of a short line segment on the road
   // field (x, z and the shared NW-SE diagonal). Never span a folded lip.
   function seated(a,b){
    const i=a*3,j=b*3,x=xyz[i],y=xyz[i+1],z=xyz[i+2];
    const dx=xyz[j]-x,dy=xyz[j+1]-y,dz=xyz[j+2]-z;
    function crosses(start,delta){
     const boundary=Math.floor(20*Math.min(start,start+delta))+1;
     const t=(boundary*.05-start)/delta;
     if(!(t>0&&t<1))return false;
     const h=height(x+t*dx,z+t*dz);
     return !Number.isFinite(h)||Math.abs(y+t*dy-h)>.0016;
    }
    return !crosses(x,dx)&&!crosses(z,dz)&&!crosses(x-z,dx-dz);
   }
   return {vertex,indices,finish,rollback,seated,get size(){return xyz.length;}};
  }
  const grains=batch('Graded subbase and torn asphalt crumbs');
  const lines=batch('Branching cracks in wearing course',true);
  const rock=[[.272,.245,.201],[.133,.135,.141],[.338,.287,.216],[.179,.151,.124]];
  const dark=[[.051,.047,.044],[.082,.080,.077],[.036,.032,.029]];
  // Each piece has a buried skirt, chipped shoulder and an uneven cap.
  function grain(u,v,r){
   if(grains.indices.length>=4420*3)return;
   const q=sample?.(u,v);
   const depth=q?.depth??.15*(1-Math.hypot(u-x,v-z)/.68);
   const mineral=depth>.076||rand()<.15+.32*(q?.grit??.3)+.21*(q?.fracture??0);
   // Reserve larger pieces of asphalt for the separate loose bodies.
   r=Math.min(r,mineral?.011:.009);
   // Contract the sampling triangle by the radius of the buried skirt.
   // Every point of this grain then sits on ONE linear face of the 5 cm
   // field, even beside the steep cut or after an overlapping repair.
   const i0=Math.floor(20*u),j0=Math.floor(20*v),a=20*u-i0,b=20*v-j0;
   const inset=20*(1.10*r+.00004),diag=Math.SQRT2*inset,span=1-2*inset-diag;
   u=(i0+inset+a*span+(a>b?diag:0))*.05;
   v=(j0+inset+b*span+(a>b?0:diag))*.05;
   const palette=mineral?rock:dark;
   const color=palette[Math.floor(rand()*palette.length)];
   const count=3+Math.floor(rand()*2);
   const angle=rand()*tau,aspect=.57+.43*rand();
   const rise=Math.min(.00235,r*(.23+.38*rand())),tone=.64+.61*rand();
   const start=grains.size;
   let first=-1;
   for(let i=0;i<count;i++){
    const a=angle+tau*(i+.31*rand())/count;
    const dx=r*Math.cos(a),dz=-r*aspect*Math.sin(a);
    const w=.86+.24*rand(),t=.33+.37*rand();
    const lo=grains.vertex(u+w*dx,v+w*dz,-.00082,color,tone*.43);
    const hi=grains.vertex(u+t*dx,v+t*dz,rise*(.59+.41*rand()),color,tone*(.88+.45*rand()));
    if(lo<0||hi<0){grains.rollback(start);return;}
    if(i===0)first=lo;
   }
   for(let i=0;i<count;i++){
    const a=first+2*i,b=first+2*((i+1)%count);
    grains.indices.push(a,b,a+1,b,b+1,a+1);
    if(i>0&&i<count-1)grains.indices.push(first+1,a+1,b+1);
   }
  }
  const rotation=rand()*tau;
  for(let i=0;i<236;i++){
   const a=rand()*tau;
   const edge=.68+.063*Math.cos(3*a+rotation)+.051*Math.sin(5*a);
   const d=i%3?edge*Math.sqrt(rand()):edge*(.83+.29*rand());
   const u=x+d*Math.cos(a),v=z+d*Math.sin(a),q=sample?.(u,v);
   const size=q?Math.min(1,.26+.69*(q.grit??0)+.57*(q.fracture??0)):Math.min(1,.76*(edge/d));
   const r=.004+.018*size*rand()**1.24;
   // A later cut can expose another mineral or truncate a skirt. Keep
   // the random stream for distant fragments and crack paths independent.
   const next=seed;
   grain(u,v,r);
   // Short trails of smaller grains between the larger broken faces.
   const b=rand()*tau;
   grain(u+(r+.009)*Math.cos(b),v+(r+.009)*Math.sin(b),.003+.006*rand());
   seed=next;
  }
  const seam=[.017,.015,.014];
  function trace(u,v,angle,length,width,fork){
   let a=angle,prev=-1;
   const count=Math.ceil(length/.021);
   for(let i=0;i<=count;i++){
    const t=i/count;
    a+=.62*(rand()-.5)+.24*(angle-a);
    const c=Math.cos(a),s=Math.sin(a);
    const w=width*(1-.88*t)*(.61+.82*rand());
    const tone=.64+.74*rand()+t*.75;
    // Stop the strip at a later cut. A crack never bridges an excavation.
    if((sample?.(u,v)?.depth??0)>.022)prev=-1;
    else{
     const start=lines.size;
     const left=lines.vertex(u-s*w,v+c*w,.00027,seam,tone);
     const right=lines.vertex(u+s*w,v-c*w,.00027,seam,tone);
     if(left>=0&&right>=0){
      if(prev>=0&&lines.seated(prev,left)&&lines.seated(prev,right)&&
       lines.seated(prev+1,right)&&lines.seated(left,right)&&lines.seated(prev,prev+1))
       lines.indices.push(prev,left,right,prev,right,prev+1);
      prev=left;
     }else{lines.rollback(start);prev=-1;}
    }
    if(fork&&i===Math.floor(count*.46))trace(u,v,a+(rand()<.5?-.71:.74),.22+.13*rand(),width*.53,false);
    u+=c*length/count;v+=s*length/count;
   }
  }
  for(let i=0;i<5;i++){
   const a=rotation+tau*(i+.49*rand())/5;
   trace(x+.51*Math.cos(a),z+.51*Math.sin(a),a,i===0?.875:.63+.23*rand(),.003+.0016*rand(),i<3);
  }
  grains.finish();lines.finish();
  return group;
 }
 return {material,relief};
})();
