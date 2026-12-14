/* Soft near-ground occlusion on the Studio–Foundry material set. This
 * approximates the part of the sky blocked by a low object even when it
 * is already inside a building's shadow. No screen-space halo, shadow quad,
 * texture readback or extra render pass. The light still comes from the sky,
 * sun and street fixtures. Spans are authored game estimates in metres. */
globalThis.VerveContact=(()=>{
 const width=512,height=1024,scale=16,left=240,north=320;
 const limit=3;
 function field(boxes,trees,palms,lamps){
  const data=new Uint8Array(width*height);
  function stamp(x,z,w,l,reach,amount,round=false){
   const x0=Math.max(0,Math.floor((x-w-reach-left)*scale));
   const z0=Math.max(0,Math.floor((z-l-reach-north)*scale));
   const x1=Math.min(width,Math.ceil((x+w+reach-left)*scale));
   const z1=Math.min(height,Math.ceil((z+l+reach-north)*scale));
   if(x1<=x0||z1<=z0)return;
   for(let j=z0;j<z1;j++){
    const dz=Math.abs(north+(j+.5)/scale-z);
    for(let i=x0;i<x1;i++){
     const dx=Math.abs(left+(i+.5)/scale-x);
     const d=round?Math.max(0,Math.sqrt(dx*dx+dz*dz)-w):
      Math.sqrt(Math.max(0,dx-w)**2+Math.max(0,dz-l)**2);
     if(d>=reach)continue;
     const t=1-d/reach,index=j*width+i;
     // Adjacent pieces of the same foundation do not cast twice.
     data[index]=Math.max(data[index],Math.round(255*amount*t*t));
    }
   }
  }
  for(const b of boxes){
   if(!(b.y0<=.23&&b.h>=.31&&b.x1>b.x0&&b.z1>b.z0)||b.walkIgnore||b.dynamic||b.door)continue;
   const w=(b.x1-b.x0)/2,l=(b.z1-b.z0)/2;
   if(Math.min(w,l)>1.6)continue;
   const reach=Math.min(1.55,.32+.42*Math.sqrt(w*l)+.065*(b.h-b.y0));
   stamp(b.x0+w,b.z0+l,w,l,reach,.67,!!b.radius);
  }
  for(const list of [trees,palms])for(const [x,z,r] of list){
   const size=Number.isFinite(r)?Math.max(.35,Math.min(2,r)):1;
   stamp(x,z,.16*size,.16*size,.64*size,.76,true);
   stamp(x,z,.32*size,.32*size,2.6*size,.17,true);
  }
  for(const p of lamps)stamp(p.x,p.z,.129,.129,.48,.73,true);
  const map=new THREE.DataTexture(data,width,height,GL2?THREE.RedFormat:THREE.LuminanceFormat);
  map.name='Verve ground occlusion';map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;return map;
 }
 // A small irradiance field for the two public sidewalks. Each texel
 // gathers light through the local shop's actual front plane, bounded by
 // the jambs, sill and lintel. Project the room's lights once and switch
 // the two supply branches separately. The opposite row is 24 m away.
 function storefronts(rooms){
  const w=128,h=256;
  const energy=new Float32Array(w*h*3);
  const count={west:0,east:0,lamps:0};
  const saturate=t=>Math.max(0,Math.min(1,t));
  for(const room of rooms){
   if(room.y>.36||room.y<-.05||Math.abs(room.n.x)<.95||
    Math.abs(Math.abs(room.x-256)-12)>.85||room.z<328||room.z>376)continue;
   const sign=Math.sign(room.n.x),half=room.w/2-.16;
   if(sign*(256-room.x)<0||half<.18)continue;
   let sources=0;
   for(const source of room.lamps){
    const behind=(room.x-source.x)*sign,dy=source.y-.15;
    if(behind<-.1||dy<=0||behind>5.7||!source.color)continue;
    const depth=Math.max(.08,behind),range=Math.min(9,(source.reach??7.4)*1.29);
    const extent=range-depth;
    if(extent<0||dy>=range)continue;
    const start=Math.max(0,Math.floor((source.z-range-north)*4));
    const stop=Math.min(h,Math.ceil((source.z+range-north)*4));
    const xFirst=Math.max(0,Math.floor((room.x+Math.min(0,sign*extent)-left)*4));
    const xEnd=Math.min(w,Math.ceil((room.x+Math.max(0,sign*extent)-left)*4));
    for(let i=xFirst;i<xEnd;i++){
     const x=left+(i+.5)/4,front=(x-room.x)*sign;
     if(front<0)continue;
     const dx=depth+front,t=depth/dx;
     const sill=saturate((source.y-t*dy-room.y-.025)/.24);
     const top=saturate((room.y+room.height-.05-source.y+t*dy)/.28);
     const spread=.15+.124*front;
     for(let j=start;j<stop;j++){
      const z=north+(j+.5)/4,dz=z-source.z;
      const r2=dx*dx+dy*dy+dz*dz;
      if(r2>=range*range)continue;
      const windowZ=source.z+t*dz;
      const jamb=saturate((half-Math.abs(windowZ-room.z)+spread*.5)/spread);
      const light=source.intensity*sill*top*jamb*(1-r2/(range*range))**2*
       (.22+.78*dy/Math.sqrt(r2))/(1.4+.245*r2);
      const index=3*(j*w+i);
      energy[index]+=light*source.color.r;
      energy[index+1]+=light*source.color.g;
      energy[index+2]+=light*source.color.b;
     }
    }
    sources++;
   }
   if(sources){count[sign>0?'west':'east']++;count.lamps+=sources;}
  }
  // Square-root packing keeps gradients legible near the curb in 8 bits.
  const packed=new Uint8Array(4*w*h);
  for(let j=0;j<w*h;j++)for(let k=0;k<3;k++)
   packed[j*4+k]=Math.round(255*Math.sqrt(saturate(energy[j*3+k]/2)));
  const map=new THREE.DataTexture(packed,w,h,THREE.RGBAFormat);
  map.minFilter=map.magFilter=THREE.LinearFilter;map.generateMipmaps=false;
  map.needsUpdate=true;map.name='Verve shop spill';
  return {map,count};
 }
 // These fields share a world origin and extent. Keep every 6.25 cm
 // foot-of-wall sample. In the unused channels put the existing 25 cm
 // coloured light, upsampled at actual texel centres with edge clamping.
 // This recovers a texture unit on GL implementations with a limit of 16.
 function pack(structure,transmitted){
  const {data:shade,width:w,height:h}=structure.image;
  const {data:spill,width:sw,height:sh}=transmitted.image;
  const rgba=new Uint8Array(w*h*4);
  const bound=(v,n)=>Math.max(0,Math.min(v,n-1));
  for(let j=0;j<h;j++){
   const y=(j+.5)*sh/h-.5,b=Math.floor(y),d=y-b;
   const u=4*sw*bound(b,sh),v=4*sw*bound(b+1,sh);
   for(let i=0;i<w;i++){
    const x=(i+.5)*sw/w-.5,a=Math.floor(x),c=x-a;
    const l=4*bound(a,sw),r=4*bound(a+1,sw),n=j*w+i;
    for(let k=0;k<3;k++)rgba[n*4+k]=Math.round(
     ((1-c)*spill[u+l+k]+c*spill[u+r+k])*(1-d)+
     ((1-c)*spill[v+l+k]+c*spill[v+r+k])*d);
    rgba[n*4+3]=shade[n];
   }
  }
  const map=new THREE.DataTexture(rgba,w,h,THREE.RGBAFormat);
  map.minFilter=structure.minFilter;map.magFilter=structure.magFilter;map.generateMipmaps=true;
  map.needsUpdate=true;map.name='Verve • shop light and ground occlusion';
  return map;
 }
 const decl=`
 uniform sampler2D verveMargins;
 uniform vec2 verveBranches;
 uniform vec4 verveCar;
 uniform vec4 verveLight;
 // Sample the headlight throw at the actual receiver, including paint,
 // iron and the joint. A horizontal sprite can cut straight through a crown.
 vec3 lampSpill(vec3 point,vec3 albedo,float grain){
  if(verveLight.z+verveLight.w<.0001||point.y>.36)return vec3(0.);
  vec2 fromCar=point.xz-verveCar.xy;
  float z=dot(fromCar,verveCar.zw);
  float x=abs(dot(fromCar,vec2(verveCar.w,-verveCar.z)));
  float along=abs(z)-verveLight.x;
  if(x>5.||along<-.35)return vec3(0.);
  // The dim end of the cone still picks up the white paint stripes.
  vec3 bounce=.24+.92*sqrt(max(vec3(0.),albedo));
  bounce*=.83+min(.4,grain*.34);
  if(z<0.){
   float fall=smoothstep(-.32,.56,along)*(1.-smoothstep(.32,4.1,along));
   float blur=.36+.17*max(0.,along);
   vec2 d=(vec2(x)-vec2(.69,-.69))/blur;
   vec2 lobes=exp(-.83*d*d);
   return bounce*vec3(1.85,.095,.038)*(lobes.x+lobes.y)*fall*verveLight.w;
  }
  float reach=verveLight.y;
  if(reach<.10||along>reach)return vec3(0.);
  float v=along/23.;
  float blur=.31+1.72*v;
  float offset=.62+.33*v;
  vec2 d=(vec2(x)-vec2(offset,-offset))/blur;
  vec2 lobes=exp(-.51*d*d);
  float fall=smoothstep(.02,2.6,along)*(1.-smoothstep(reach*.52,reach,along));
  return bounce*vec3(.82,.77,.67)*(lobes.x+lobes.y)*fall*verveLight.z;
 }
 uniform vec4 vervePose[${limit}];
 uniform vec4 verveSize[${limit}];
 uniform int verveCount;
 float beneathVehicles(vec2 pos){
  float weight=0.;
  for(int i=0;i<${limit};i++){
   if(i>=verveCount)break;
   vec4 pose=vervePose[i];
   vec2 off=pos-pose.xy;
   if(dot(off,off)>21.)continue;
   vec2 axis=abs(vec2(dot(off,vec2(pose.w,-pose.z)),dot(off,pose.zw)));
   vec4 size=verveSize[i];
   // A long, feathered chassis footprint and compact axle contact lobes.
   // The wheel renderer still owns the sharp patch at the suspension hit.
   vec2 d=max(vec2(0.),axis-size.xy+vec2(.28,.53));
   float shell=1.-smoothstep(.02,.87,length(d*vec2(1.22,.91)));
   vec2 nearTyre=(axis-vec2(size.x-.14,size.z))*vec2(1.44,.88);
   float axle=1.-smoothstep(.03,.54,length(nearTyre));
   weight=max(weight,size.w*min(.94,.81*shell+.23*axle));
  }
  return weight;
 }
 `;
 const apply=`
 #include <aomap_fragment>
 {
  vec2 xy=(vWP.xz-vec2(240.,320.))/vec2(32.,64.);
  vec4 streetLight=texture2D(verveMargins,xy);
  float structure=streetLight.a;
  if(any(lessThan(xy,vec2(0.)))||any(greaterThan(xy,vec2(1.))))structure=0.;
  float car=beneathVehicles(vWP.xz)*(1.-smoothstep(.25,.56,vWP.y));
  float cover=max(structure,car);
  vec3 transmitted=streetLight.rgb;
  float feed=mix(verveBranches.x,verveBranches.y,step(.5,xy.x));
  // A ceiling light imbues the pavement with the colour of its source.
  // Occluders in front of the glazing remove light locally at their bases.
  reflectedLight.indirectDiffuse+=2.*transmitted*transmitted*feed*
   diffuseColor.rgb*(.44+.77*uLamp)*(1.-smoothstep(.22,.45,vWP.y));
  reflectedLight.indirectDiffuse*=1.-cover;
  reflectedLight.indirectSpecular*=1.-.83*cover;
  // Direct sun still uses the directional shadow. Suppress leakage below
  // a car when a low-resolution shadow misses its bottom edge.
  reflectedLight.directDiffuse*=1.-.48*car;
  reflectedLight.directSpecular*=1.-.64*car;
  reflectedLight.directDiffuse+=lampSpill(vWP,diffuseColor.rgb,roughnessFactor);
 }
 `;
 function install(palette,iron){
  let map=null,shops=null,nearest=[];
  const vectors=()=>Array.from({length:limit},()=>new THREE.Vector4());
  const pose=vectors(),size=vectors();
  const lamps=new THREE.Vector4(0,0,0,0),lightPose=new THREE.Vector4();
  const branches=new THREE.Vector2(1,1);
  const uniforms={verveLight:{value:lamps},verveCar:{value:lightPose},
   verveBranches:{value:branches},
   verveMargins:{value:null},vervePose:{value:pose},
   verveSize:{value:size},verveCount:{value:0}};
  const materials=new Set(Object.values(palette));
  // The same throw must continue onto the junction, past the surveyed
  // pavement. Register only the existing ground receivers in this preview.
  if(typeof MAT!=='undefined')for(const m of [MAT.asphalt,MAT.sidewalk]){
   if(m?.userData?.wet)materials.add(m);
  }
  if(typeof PAVING!=='undefined')for(const m of Object.values(PAVING)){
   if(m?.userData?.wet)materials.add(m);
  }
  iron.traverse(o=>{if(o.isMesh&&o.material?.userData?.wet)materials.add(o.material);});
  for(const m of materials){
   const compose=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'-verve-contact';
   m.onBeforeCompile=shader=>{
    compose.call(m,shader);
    Object.assign(shader.uniforms,uniforms);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+decl)
     .replace('#include <aomap_fragment>',apply);
   };
  }
  // The fleet projector remains the source of switch state, beam intensity
  // and obstacle-limited distance. Suppress its old flat sprites for this
  // draw only. Restore layers in finally, even if another pass throws.
  let masked=null,frontMask=0,backMask=0;
  function restore(){
   if(!masked)return;
   masked.beam.layers.mask=frontMask;masked.rearGlow.layers.mask=backMask;masked=null;
  }
  function update(list,eye,driver){
   restore();
   lamps.set(0,0,0,0);
   if(driver&&driver.mesh.visible&&driver.upY>.72&&(driver.beam.visible||driver.rearGlow.visible)){
    const {beam,rearGlow,spec,h}=driver,p=driver.mesh.position;
    lightPose.set(p.x,p.z,Math.sin(h),Math.cos(h));
    lamps.set(spec.L/2,Math.max(0,Math.min(23,driver.headlightReach??23)),
     beam.visible?beam.material.opacity:0,rearGlow.visible?rearGlow.material.opacity:0);
    masked=driver;frontMask=beam.layers.mask;backMask=rearGlow.layers.mask;
    beam.layers.mask=rearGlow.layers.mask=0;
   }
   if(!map){
    const shade=field(STATIC,TREES,PALMS,LAMPS);
    shops=storefronts(typeof SHOP_ROOMS==='undefined'?[]:SHOP_ROOMS);
    uniforms.verveMargins.value=map=pack(shade,shops.map);
    shade.dispose();shops.map.dispose();shops.map=null;
   }
   if(typeof cityPowerAt==='function')branches.set(Number(cityPowerAt(244,350)),Number(cityPowerAt(268,350)));
   nearest.length=0;
   // Three nearest vehicles in this two-block review only. No cached
   // positions survive despawning, transfer to a driver or going airborne.
   for(const c of list){
    const p=c.mesh.position;
    if(!c.mesh.visible||c.upY<.55||p.x<239||p.x>273||p.z<323||p.z>381||
       p.y<-.35||p.y>1.16||!Number.isFinite(c.h+p.x+p.y+p.z))continue;
    const d=(eye.x-p.x)**2+(eye.z-p.z)**2;
    let i=0;while(i<nearest.length&&d>=nearest[i].d)i++;
    if(i<limit){
     nearest.splice(i,0,{c,d});if(nearest.length>limit)nearest.pop();
    }
   }
   let n=0;
   for(const {c} of nearest){
    const p=c.mesh.position,s=c.spec;
    const clearance=Math.max(0,p.y-builtStreetHeight(p.x,p.z)-.035);
    const atRoad=1-Math.min(1,clearance/.68);
    if(atRoad<=0)continue;
    pose[n].set(p.x,p.z,Math.sin(c.h),Math.cos(c.h));
    size[n].set(s.W/2,s.L/2,s.wb,atRoad*atRoad*Math.min(1,Math.max(0,(c.upY-.55)/.38)));
    n++;
   }
   uniforms.verveCount.value=n;
  }
  return {update,uniforms,restore,sources:()=>shops?.count};
 }
 return {field,storefronts,pack,install};
})();
