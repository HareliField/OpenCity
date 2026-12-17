/* Post-pose soil exchange for the Verve review bed. The mover and physics
 * keep ownership of the person. Thickness, print pressure, stain spread and
 * drying rates are game estimates. Positions are in metres, time in seconds. */
globalThis.VerveSoilContact=(()=>{
 const V=THREE.Vector3,M=THREE.Matrix4,unit=x=>Math.max(0,Math.min(1,x));
 const get=['getX','getY','getZ','getW'];
 const point=new V(),base=new V(),term=new V();
 // Three strips across the tread, nine stations from heel to toe. Use
 // shoe coordinates so a change of display can keep the same deposits.
 const rows=9,cells=rows*3;
 function scale(a){
  if(!a.normalized)return 1;
  const type=a.array.constructor.name;
  return 1/(type==='Int16Array'?32767:type==='Uint16Array'?65535:type==='Int8Array'?127:255);
 }
 // Match r128 skinning, including the quantized Rocketbox positions and
 // weights (boneTransform in this release reads those as raw integers).
 function vertex(layer,i){
  const {mesh,p,w,j,ps,ws,matrices}=layer,sk=mesh.skeleton;
  base.fromBufferAttribute(p,i).multiplyScalar(ps).applyMatrix4(mesh.bindMatrix);
  point.setScalar(0);
  for(const read of get){
   const weight=w[read](i)*ws;
   if(!weight)continue;
   const k=j[read](i),entry=matrices[k];
   if(entry.frame!==layer.frame){
    entry.frame=layer.frame;
    entry.matrix.multiplyMatrices(sk.bones[k].matrixWorld,sk.boneInverses[k]);
   }
   point.addScaledVector(term.copy(base).applyMatrix4(entry.matrix),weight);
  }
  return point.applyMatrix4(mesh.bindMatrixInverse).applyMatrix4(mesh.matrixWorld);
 }
 // Use the skinned normal from the contact pose. A low cuff can enclose
 // the entire wrist within a few centimetres of the ground. The exposed
 // side receives grit. The upward-facing side stays clean.
 const facing=new V(),direction=new V();
 function incidence(layer,i){
  const {mesh,w,j,ws,matrices}=layer;
  const normals=mesh.geometry.attributes.normal;
  if(!normals)return .5;
  direction.fromBufferAttribute(normals,i).transformDirection(mesh.bindMatrix);
  facing.setScalar(0);
  // vertex() has already posed these bone transforms this frame.
  for(const read of get){
   const weight=w[read](i)*ws;
   if(weight)facing.addScaledVector(term.copy(direction).transformDirection(matrices[j[read](i)].matrix),weight);
  }
  // On attached skins matrixWorld cancels bindMatrixInverse.
  if(mesh.bindMode!=='attached')facing.transformDirection(mesh.bindMatrixInverse).transformDirection(mesh.matrixWorld);
  return unit(.18-.94*facing.normalize().y);
 }
 function dominant({w,j},i){
  let k=j.getX(i),best=w.getX(i);
  if(w.getY(i)>best){best=w.getY(i);k=j.getY(i);}
  if(w.getZ(i)>best){best=w.getZ(i);k=j.getZ(i);}
  if(w.getW(i)>best)k=j.getW(i);
  return k;
 }
 function layerFor(mesh){
  const {position:p,skinWeight:w,skinIndex:j}=mesh.geometry.attributes;
  return {mesh,p,w,j,ps:scale(p),ws:scale(w),frame:0,shoes:[],key:mesh.name+'|'+p.count,
   matrices:mesh.skeleton.bones.map(()=>({frame:-1,matrix:new M()}))};
 }
 // Resolve once when the displayed outfit changes. The fitted player has a
 // moving cloth cache and separate sole, the live cast uses foot_l / ball_l,
 // and the ordinary player has a single skin spanning boots to collar.
 function fit(root){
  const layers=[];
  root.traverseVisible(m=>{
   if(m.isSkinnedMesh&&m.material.isMeshStandardMaterial&&m.geometry.attributes.skinWeight&&
    !/^(Eyes|Face|Teeth|Tongue)|groom|hair|scalp|nape/i.test(m.name)&&!/_opacity$|_head$/i.test(m.material.name))
    layers.push(layerFor(m));
  });
  const sole=layers.find(a=>a.mesh.userData.sole),dedicated=sole||layers.some(a=>/^Shoe/i.test(a.mesh.name));
  const feet=[];
  for(const [code,s] of [['L','l'],['R','r']]){
   const ankle=root.getObjectByName('Bip01_'+code+'_Foot')||root.getObjectByName('foot_'+s);
   const toe=root.getObjectByName('Bip01_'+code+'_Toe0')||root.getObjectByName('ball_'+s);
   if(!ankle||!toe)return null;
   const samples=new Map(),vertices=[];
   let low=Infinity,front=-Infinity,back=Infinity;
   for(const layer of layers){
    const {mesh,p,ps}=layer,sk=mesh.skeleton;
    if(dedicated&&!/^(Shoe|Sole|Leather|Laces|Eyelets|Socks)/i.test(mesh.name))continue;
    const bind=b=>new V().setFromMatrixPosition(sk.boneInverses[sk.bones.indexOf(b)].clone().invert());
    const pelvis=sk.bones.find(b=>/^(pelvis|Bip01_Pelvis)$/.test(b.name));
    const head=sk.bones.find(b=>/^(head|Bip01_Head)$/.test(b.name));
    if(!head||!pelvis||!sk.bones.includes(ankle)||!sk.bones.includes(toe))continue;
    const up=bind(head).sub(bind(pelvis)).normalize(),origin=bind(ankle);
    const along=bind(toe).sub(origin).projectOnPlane(up).normalize(),cross=new V().crossVectors(up,along);
    for(let i=0;i<p.count;i++){
     const name=sk.bones[dominant(layer,i)]?.name;
     if(name!==ankle.name&&name!==toe.name)continue;
     point.fromBufferAttribute(p,i).multiplyScalar(ps).applyMatrix4(mesh.bindMatrix).sub(origin);
     const h=point.dot(up),z=point.dot(along),x=point.dot(cross);
     const v={i,layer,h,z,x,side:feet.length};
     vertices.push(v);
     if(sole&&layer!==sole)continue;
     low=Math.min(low,h);front=Math.max(front,z);back=Math.min(back,z);
     // Lowest material point in each part of the tread. Retain the actual
     // vertex and its weights so toe roll and heel strike stay independent.
     const key=Math.floor(z/.045)*16+Math.round(x/.046);
     if(!samples.has(key)||samples.get(key).h>h)samples.set(key,v);
    }
   }
   if(!samples.size)return null;
   const length=Math.min(.34,Math.max(.19,front-back));
   for(const v of vertices){
    const {layer,i,h,z,x}=v;
    const u=v.u=unit((z-back)/length)*(rows-1),w=v.w=unit(.5+x/.113)*2;
    const r=Math.min(rows-2,Math.floor(u)),c=Math.min(1,Math.floor(w));
    // Dense mud in the tread, a much thinner splash up the welt. Keep
    // the centre of the vamp shielded from dirt squeezed out sideways.
    const depth=h-low,edge=unit(Math.max(Math.abs(w-1),Math.abs(2*u/(rows-1)-1)));
    const contact=unit(1.15-depth/.036),spray=unit(1-depth/.12)*(.26+.49*edge);
    if(contact||spray)layer.shoes.push({i,side:feet.length,k:r*3+c,a:u-r,b:w-c,contact,spray});
   }
   if(globalThis.VerveShoeEarth){
    const byMesh=new Map();
    for(const v of vertices){
     if(sole&&v.layer!==sole)continue;
     if(!byMesh.has(v.layer))byMesh.set(v.layer,[]);
     byMesh.get(v.layer).push(v);
    }
    for(const [layer,region]of byMesh){
     const sk=layer.mesh.skeleton;
     const bind=b=>new V().setFromMatrixPosition(sk.boneInverses[sk.bones.indexOf(b)].clone().invert());
     const up=bind(sk.bones.find(b=>/^(head|Bip01_Head)$/.test(b.name)))
      .sub(bind(sk.bones.find(b=>/^(pelvis|Bip01_Pelvis)$/.test(b.name)))).normalize();
     const forward=bind(toe).sub(bind(ankle)).projectOnPlane(up).normalize();
     VerveShoeEarth.rim(region,low,new V().crossVectors(up,forward),up,forward);
    }
   }
   const offset=(front+back)/2;
   const points=[...samples.values()].filter(v=>v.h-low<.032);
   // A probe covers neighbouring cells in a fixed area of the shoe.
   // Precompute that small footprint once for the life of this display.
   for(const v of points){
    v.patch=[];
    for(let k=0;k<cells;k++){
     const weight=unit(1.18-.32*(Math.floor(k/3)-v.u)**2-.49*(k%3-v.w)**2);
     if(weight)v.patch.push({k,weight});
    }
   }
   feet.push({ankle,toe,length,offset,points,clearance:Math.max(.126,-low*1.26),
    heel:points.filter(v=>v.z<offset),front:points.filter(v=>v.z>=offset)});
  }
  return {root,layers,feet};
 }
 // Pigment follows the original UVs even as cached cloth changes shape.
 // The mixed finish responds to the same lighting and shadows as the outfit.
 const grit=`
 varying vec3 vEarthMask;
 varying vec2 vEarthUV;
 uniform vec3 soilLoad;
 uniform vec3 soilWet;
 float earthHash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float earthNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(earthHash(i),earthHash(i+vec2(1.,0.)),f.x),
             mix(earthHash(i+vec2(0.,1.)),earthHash(i+vec2(1.)),f.x),f.y);
 }`;
 const coating=`
 vec3 soilMass=vEarthMask*soilLoad;
 float earthAmount=dot(soilMass,vec3(1.));
 if(earthAmount>.005){
  // Broken contact with a damp fringe and a denser, shinier core.
  // On the street jacket the three noise scales span ~5 cm to ~4 mm.
  float wetEarth=clamp(dot(soilMass,soilWet)/earthAmount,0.,1.);
  float smear=earthNoise(vEarthUV*vec2(.135,.23));
  float crumb=earthNoise(vEarthUV*.66+smear);
  float grit=earthNoise(vEarthUV*2.17);
  float crust=.41*smear+.34*crumb+.25*grit;
  // The raised welt holds lighter broken clods, with a darker film
  // between them. Keep the leather grain in gaps between deposits.
  float shoe=soilMass.x+soilMass.y;
  float boot=shoe/earthAmount;
  float edge=earthAmount*.70+.14*shoe+mix(1.18,.92,boot)*(crust-.51);
  float flecks=smoothstep(.64,.86,grit)*smoothstep(.34,.73,crumb);
  float weight=smoothstep(.012,mix(.17,.38,boot),earthAmount);
  float coat=max(.72*flecks*smoothstep(.035,.21,earthAmount),weight*smoothstep(.064,.57,edge));
  float film=wetEarth*smoothstep(.05,.63,earthAmount)*(.35+.65*crust);
  float moisture=clamp(wetEarth*(.38+.9*crust)+.19*coat,0.,1.);
  float flakes=smoothstep(.48,.79,crumb+.42*(grit-.5));
  vec3 silt=mix(vec3(.34,.185,.084),vec3(.116,.052,.021),moisture);
  silt+=vec3(.12,.075,.033)*flakes*(.42+.42*shoe);
  vec3 fabric=diffuseColor.rgb*(1.-.49*film);
  float fibre=clamp(dot(diffuseColor.rgb,vec3(.85,1.65,.5)),0.,.55);
  diffuseColor.rgb=mix(fabric,silt*(.46+.72*grit+.36*crumb+fibre),.87*coat);
  // Damp clay retains a broad highlight even under the direct sun.
  float earthRough=mix(.91,.61-.05*boot,moisture)+.08*(grit-.5);
  roughnessFactor=mix(roughnessFactor,earthRough,max(coat,film*.64));
  metalnessFactor*=1.-coat;
 }`;
 function coverage(map,k,a,b){
  return (1-a)*((1-b)*map[k]+b*map[k+1])+a*((1-b)*map[k+3]+b*map[k+4]);
 }
 function tread(layer,state,mask,sides=3){
  let changed=false;
  for(const {i,side,k,a,b,contact,spray} of layer.shoes){
   if(!(sides&(1<<side)))continue;
   const shoe=state.shoes[side];
   const weight=Math.max(contact*coverage(shoe.tread,k,a,b),spray*coverage(shoe.spray,k,a,b));
   const index=i*3+side,value=Math.round(weight*255);
   if(mask.array[index]!==value){mask.array[index]=value;changed=true;}
  }
  if(changed)mask.needsUpdate=true;
  layer.clods?.update();
 }
 function attach(layer,state){
  if(layer.mask)return layer.mask;
  const {mesh,p}=layer,source=mesh.geometry,original=mesh.material;
  // A private attribute on a shallow view. Neither shared geometry nor
  // textures nor the source material are modified or disposed.
  const view=new THREE.BufferGeometry();
  for(const k of ['index','groups','morphAttributes','morphTargetsRelative','drawRange','boundingSphere','boundingBox'])view[k]=source[k];
  view.attributes={...source.attributes};
  const previous=state.pigment.get(layer.key);
  const mask=new THREE.BufferAttribute(previous||new Uint8Array(p.count*3),3,true);
  tread(layer,state,mask);
  view.setAttribute('verveEarth',mask);
  const mat=original.clone(),frequency=layer.shoes.length&&p.count>1500?240:66;
  mat.onBeforeCompile=function(shader,renderer){
   original.onBeforeCompile.call(this,shader,renderer);
   shader.uniforms.soilLoad=state.load;
   shader.uniforms.soilWet=state.wet;
   shader.vertexShader='attribute vec3 verveEarth; varying vec3 vEarthMask; varying vec2 vEarthUV;\n'+
    shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vEarthMask=verveEarth; vEarthUV=uv*'+frequency+'.0;');
   shader.fragmentShader=grit+'\n'+shader.fragmentShader.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+coating);
  };
  mat.customProgramCacheKey=()=>original.customProgramCacheKey()+'|verve-soil-'+frequency;
  mesh.material=mat;mesh.geometry=view;
  layer.mask=mask;
  layer.clods=globalThis.VerveShoeEarth?.make(layer,state);
  layer.clods?.update();
  layer.restore=()=>{
   layer.clods?.release();layer.clods=null;
   if(mesh.geometry===view){
    // Wardrobe actions can toggle a glove colour attribute on the fitted
    // (unshared) scan while this material is installed.
    if(mesh.name==='Body'&&mesh.userData.bare&&view.attributes.color){
     source.setAttribute('color',view.attributes.color);
     original.vertexColors=mat.vertexColors;original.needsUpdate=true;
    }
    mesh.geometry=source;
   }
   if(mesh.material===mat)mesh.material=original;
   // r128 would delete every shared GL buffer if still present here.
   view.index=null;view.attributes={verveEarth:mask};
   view.dispose();mat.dispose();
  };
  return mask;
 }
 function detach(state){
  for(const layer of state.rig?.layers||[]){
   if(layer.stained)state.pigment.set(layer.key,layer.mask.array);
   layer.restore?.();
  }
  state.rig=null;
 }
 function earth(sample){
  return sample.kind==='mud'||sample.kind==='soil'?unit(sample.mud)*(.14+.86*unit(sample.moisture)):0;
 }
 function support(points,bed){
  // The soil has 25 mm cells. Off the repair, only the lowest probe in
  // each half of a sole needs a street query.
  const cut=globalThis.VerveWorksPlan?.repair?.cut;
  let gap=Infinity,x,z,y,terrain;
  for(const probe of points){
   const p=vertex(probe.layer,probe.i);
   terrain??=!!bed.height&&(!cut||(p.x>cut.x0-.38&&p.x<cut.x1+.38&&p.z>cut.z0-.38&&p.z<cut.z1+.38));
   const d=terrain?p.y-bed.height(p.x,p.z):p.y;
   probe.worldX=p.x;probe.y=p.y;probe.worldZ=p.z;
   probe.previous=probe.gap;probe.gap=terrain?d:undefined;
   if(d<gap){x=p.x;z=p.z;y=p.y;gap=d;}
  }
  if(!Number.isFinite(gap))return null;
  const sample=bed.sample(x,z);
  if(!terrain&&sample)for(const probe of points)probe.gap=probe.y-sample.height;
  return sample&&y>=sample.height-.16?{sample,gap:y-sample.height}:null;
 }
 // Load and transfer use the two measured supports below. Resolve the
 // visible residue separately at each posed tread point. A cell only
 // takes up pigment while pressed against wet soil. Overlapping probes
 // share pressure so a denser display cannot deposit more per second.
 const pressureMap=new Float32Array(cells),splashMap=new Float32Array(cells);
 function adhere(foot,shoe,bed,speed,dt){
  pressureMap.fill(0);splashMap.fill(0);
  for(const v of foot.points){
   if(v.gap>.014)continue;
   const sample=bed.sample(v.worldX,v.worldZ);
   if(!sample)continue;
   const gap=v.y-sample.height,pigment=earth(sample);
   if(!pigment||gap>.014||gap<-.16)continue;
   // Allow for the small ridge around a planted tread. A probe arriving
   // from above the ridge only bears weight for part of this step.
   const previous=v.previous??gap;
   const fraction=previous>.014?unit((.014-gap)/(previous-gap)):1;
   const contact=unit((.014-gap)/.011)*fraction*pigment;
   const splash=unit(sample.moisture)*unit((previous-gap)/dt*.86+speed*.75);
   for(const {k,weight} of v.patch){
    const load=contact*weight;
    if(load>pressureMap[k])pressureMap[k]=load;
    if(load*splash>splashMap[k])splashMap[k]=load*splash;
   }
  }
  // Bake any loss to rain or previous prints into the old residue before
  // adding fresh earth. A new toe strike must never brighten the heel.
  const dose=dt*shoe.last.pressure,stick=-Math.expm1(-18*dose),spray=-Math.expm1(-32*dose);
  for(let k=0;k<cells;k++){
   const old=shoe.tread[k]*shoe.wear,flecks=shoe.spray[k]*shoe.wear;
   shoe.tread[k]=old+Math.max(0,pressureMap[k]-old)*stick;
   shoe.spray[k]=flecks+Math.max(0,splashMap[k]-flecks)*spray;
  }
  shoe.wear=1;
 }
 function soleStep(foot,shoe,side,state,bed,travel,skip,falling,dt){
  // Check both ends against the shaped terrain. The recovery IK can keep
  // a skimming toe millimetres above ground for the entire forward swing.
  const heel=support(foot.heel,bed),front=support(foot.front,bed);
  const gap=Math.min(heel?.gap??Infinity,front?.gap??Infinity);
  const ankle=base.setFromMatrixPosition(foot.ankle.matrixWorld),toe=term.setFromMatrixPosition(foot.toe.matrixWorld);
  const yaw=Math.atan2(toe.x-ankle.x,toe.z-ankle.z);
  const x=ankle.x+Math.sin(yaw)*foot.offset,z=ankle.z+Math.cos(yaw)*foot.offset;
  const speed=shoe.at?Math.hypot(x-shoe.at.x,z-shoe.at.z)/dt:0;
  shoe.at={x,z};
  if(gap>.013||skip){shoe.down=false;return;}
  const sample=(heel?.gap===gap?heel:front).sample;
  const rise=ankle.y-sample.height-foot.clearance;
  if(!falling&&rise>.032&&(heel?.gap??Infinity)>.042){shoe.down=false;return;}
  if(gap>.005||!falling&&rise>0)return;
  const rear=heel?.gap<=.005?earth(heel.sample):0;
  const fore=front?.gap<=.005?earth(front.sample):0;
  const wet=Math.max(heel?.gap<=.005?heel.sample.moisture:0,front?.gap<=.005?front.sample.moisture:0);
  let plant=shoe.last,stamp;
  if(!shoe.down){
   // Delay a mark until the shoe stops swinging forward.
   if(!falling&&speed>1.32*travel+.45)return;
   if(plant&&(Math.hypot(x-plant.x,z-plant.z)<(falling?.17:.46)||
    !falling&&state.distance-plant.distance<.47))return;
   shoe.down=true;
   const pressure=unit(.65+.045*travel+Math.max(0,-gap)*2);
   const amount=shoe.load*(.18+.24*shoe.wet+.08*wet)*pressure;
   if(shoe.load)shoe.wear*=1-.32*amount/shoe.load;
   shoe.load-=amount;
   if(shoe.load<.004)shoe.load=0;
   plant=shoe.last={x,z,distance:state.distance,at:state.clock,heel:0,front:0,pressure,base:shoe.load};
   state.contacts++;
   if(amount>.001)state.transfers++;
   stamp={kind:'shoe',side,x,z,yaw,amount,pressure,length:foot.length,width:.113};
  }
  // The same plant can roll forward or settle into the clay. Only load
  // the newly contacting part, without printing again or pumping dirt.
  if(state.clock-plant.at>.43)return;
  shoe.wet=Math.max(shoe.wet,wet);
  if((rear||fore)&&Math.hypot(x-plant.x,z-plant.z)<.16){
   adhere(foot,shoe,bed,speed,dt);
   state.recoat|=side===-1?1:2;
  }
  // Read the entire patch before the stamp lowers its surface.
  if(stamp)bed.print(stamp);
  if(rear<=plant.heel&&fore<=plant.front)return;
  plant.heel=Math.max(plant.heel,rear);
  plant.front=Math.max(plant.front,fore);
  const pickup=(plant.heel+plant.front)*.5;
  shoe.load=plant.base+(1-plant.base)*pickup*(.61+.34*plant.pressure);
  shoe.rim=Math.max(shoe.rim,shoe.load);
 }
 // Cannon has forearms but no palm bodies. Under load, sample the actual
 // fingers as well as the sleeve. Only visible vertices on the ground side
 // of each supported segment can receive a stain.
 function regionOf(name){
  const side=/^Bip01_L_|_l$/.test(name)?'L_':'R_';
  if(/Finger|Hand|hand_|thumb_|index_|middle_|ring_|pinky_/.test(name))return side+'Hand';
  if(/Forearm|lowerarm_/.test(name))return side+'Forearm';
  if(/UpperArm|upperarm_/.test(name))return side+'UpperArm';
  if(/Thigh|thigh_/.test(name))return side+'Thigh';
  if(/Calf|calf_/.test(name))return side+'Calf';
  if(/Pelvis|pelvis|Spine$|spine_01/.test(name))return 'Pelvis';
  if(/Spine|spine_/.test(name))return 'Spine2';
 }
 function bodyVertices(layer){
  // Bucket by strongest influence once, outside the per-contact loop. The
  // fitted jacket uses a cloth cache with a single root influence.
  const {mesh,p}=layer,groups=new Map();
  if(/^(Crew|Field|Collar)$/.test(mesh.name)){
   groups.set('cloth',mesh.geometry.index?new Set(mesh.geometry.index.array):Array.from({length:p.count},(_,i)=>i));
   return groups;
  }
  const names=mesh.skeleton.bones.map(b=>regionOf(b.name));
  const ids=mesh.geometry.index?.array,seen=new Uint8Array(p.count);
  for(let n=0;n<(ids?ids.length:p.count);n++){
   const i=ids?ids[n]:n;
   if(seen[i])continue;
   seen[i]=1;
   const key=names[dominant(layer,i)];
   if(!key)continue;
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(i);
  }
  return groups;
 }
 function stamps(c,bed,state){
  const parts=new Map(c.rag.parts.map(part=>[part.b,part.bone.name]));
  const patches=new Map();
  for(const e of c.body.world.contacts){
   if(!e.enabled||!(e.multiplier>0))continue;
   const first=parts.has(e.bi),name=parts.get(first?e.bi:e.bj);
   if(!name||name==='Bip01_Head')continue;
   const ground=first?e.bj:e.bi,offset=first?e.rj:e.ri;
   if(ground.mass||e.ni.y*(first?-1:1)<.7)continue;
   const x=ground.position.x+offset.x,z=ground.position.z+offset.z;
   const sample=bed.sample(x,z);
   if(!sample||Math.abs(ground.position.y+offset.y-sample.height)>.035)continue;
   const key=name.replace('Bip01_',''),old=state.touches.get(key);
   if(old?.some(p=>(p.x-x)**2+(p.z-z)**2<.15**2))continue;
   const previous=patches.get(key);
   if(previous&&previous.force>e.multiplier&&(!earth(sample)||earth(previous.sample)))continue;
   const trunk=/Pelvis|Spine/.test(key);
   patches.set(key,{x,z,key,sample,force:e.multiplier,pressure:unit(.42+e.multiplier/510),
    radius:trunk?.27:.19,side:key.startsWith('R_')?1:-1});
  }
  return [...patches.values()];
 }
 function stain(state,patch,layer,region,ids,bed){
  // The compressed earth extends past the fabric's actual contact zone.
  const {x,z,sample,pigment}=patch;
  const cloth=patch.measured&&/Spine|Pelvis|Arm|Forearm/.test(region);
  const radius=(cloth?.91:.68)*patch.radius,reach=cloth?.041:.032;
  let changed=false;
  for(const i of ids){
   const p=vertex(layer,i),dy=p.y-sample.height;
   if(dy>reach||dy<-.065)continue;
   const r2=((p.x-x)**2+(p.z-z)**2)/(radius*radius);
   if(r2>=1)continue;
   // A supported sleeve can bridge the lip of a hole or the end of
   // the soil bed. Check the nearby cloth against its own ground cell.
   const tile=Math.floor((p.x-x)*40)*32+Math.floor((p.z-z)*40);
   if(!patch.cells.has(tile))patch.cells.set(tile,bed.sample(p.x,p.z));
   const local=patch.cells.get(tile);
   if(!local||p.y<local.height-.065||p.y>local.height+reach)continue;
   const pressure=unit(1.12-r2*1.2)*unit(1.08-(p.y-local.height)/reach);
   // A porous garment wicks clay into the weave around a pressure
   // point. Keep exposed skin localized to the actual facing surface.
   const coverage=pressure*incidence(layer,i);
   const strength=Math.min(pigment,earth(local))*(cloth?Math.sqrt(coverage):coverage);
   if(strength<.035)continue;
   const mask=attach(layer,state),k=i*3+2;
   mask.array[k]=Math.max(mask.array[k],Math.round(strength*255));
   changed=true;
  }
  if(changed){
   state.regions.set(region,Math.max(state.regions.get(region)||0,pigment));
   state.wet.value.z=Math.max(state.wet.value.z,sample.moisture);
   layer.stained=true;layer.mask.needsUpdate=true;
  }
 }
 function fall(c,state,bed,measured=null){
  for(const patch of measured||stamps(c,bed,state)){
   const {x,z,key,sample,pressure,side,radius}=patch;
   const prior=measured&&state.touches.get(key)?.find(o=>(o.x-x)**2+(o.z-z)**2<.104**2);
   if(prior){
    // The first millimetres of contact precede the full brace. Read
    // that settled pose once without a second print or another deposit.
    if(prior.settled||state.clock-prior.at<.085)continue;
    prior.settled=true;
   }else{
    const old=state.regions.get(key)||0,amount=.28*old*pressure;
    if(!state.touches.has(key))state.touches.set(key,[]);
    state.touches.get(key).push({x,z,at:state.clock});
    state.bodyContacts++;state.contacts++;
    if(amount>.001){state.transfers++;state.regions.set(key,old-amount);}
    bed.print({kind:'cloth',side,x,z,yaw:c.yaw||0,amount,pressure,length:radius*1.35,width:radius});
   }
   patch.measured=!!measured;
   patch.pigment=earth(sample)*(.52+.48*pressure);
   if(!patch.pigment)continue;
   patch.cells=new Map();
   for(const layer of state.rig.layers){
    const m=layer.mesh;
    if(!m.visible||/^(Sole|Shoe|Leather|Laces|Eyelets)/.test(m.name))continue;
    const leg=/Thigh|Calf/.test(key),arm=/Arm|Forearm/.test(key);
    if((leg||key==='Pelvis')&&m.userData.bare)continue;
    if(leg&&/^(Crew|Field|Collar)/.test(m.name))continue;
    if((arm||key==='Spine2')&&/^(Twill|Socks|Trouser)/.test(m.name))continue;
    layer.body??=bodyVertices(layer);
    const ids=layer.body.get(key)||layer.body.get('cloth');
    if(ids)stain(state,patch,layer,key,ids,bed);
    // The lower coat crosses the pelvis / spine skinning seam.
    // Use the same downward and terrain tests on both sides of the seam.
    if(measured&&(key==='Spine2'||key==='Pelvis')){
     const adjacent=key==='Spine2'?'Pelvis':'Spine2';
     const seam=layer.body.get(adjacent);
     if(seam)stain(state,patch,layer,adjacent,seam,bed);
    }
    if(!measured&&key.endsWith('Forearm')){
     const hand=key.slice(0,2)+'Hand',ids=layer.body.get(hand);
     if(ids)stain(state,patch,layer,hand,ids,bed);
    }
   }
  }
 }
 function fresh(identity){
  return {identity,clock:0,shoes:[0,1].map(()=>({load:0,wet:0,rim:0,down:false,wear:0,
   tread:new Float32Array(cells),spray:new Float32Array(cells)})),distance:0,
   regions:new Map(),touches:new Map(),pigment:new Map(),contacts:0,bodyContacts:0,transfers:0,
   load:{value:new V(0,0,1)},wet:{value:new V()}};
 }
 // release drops render resources, keeping the actor's dirt until reset
 // or slot reassignment. The masks are restored on the same outfit only.
 function create(){
  const states=new WeakMap();
  function release(actor){
   const state=states.get(actor);
   if(state){detach(state);state.primed=false;}
  }
  function clear(actor){
   const state=states.get(actor);
   if(!state?.primed){release(actor);states.delete(actor);return;}
   // Keep the live program, uniform references and buffers over a take
   // reset. An explicit release still restores the original resources.
   const {load,wet}=state;
   load.value.set(0,0,1);wet.value.setScalar(0);
   Object.assign(state,fresh(state.identity),{load,wet,last:null,recoat:0});
   for(const layer of state.rig.layers)layer.clods?.update();
   for(const foot of state.rig.feet)for(const v of foot.points)v.gap=undefined;
   for(const layer of state.rig.layers){
    layer.stained=false;
    layer.mask.array.fill(0);layer.mask.needsUpdate=true;
   }
  }
  function report(actor){
   const s=states.get(actor)||fresh(),[l,r]=s.shoes;
   return {left:l.load,right:r.load,wetLeft:l.wet,wetRight:r.wet,
    leftRim:l.rim,rightRim:r.rim,regions:[...s.regions.keys()],
    contacts:s.contacts,bodyContacts:s.bodyContacts,transfers:s.transfers};
  }
  function stateFor(actor,c){
   const identity=c.resident?.personId||actor.personId||c;
   let s=states.get(actor);
   if(s?.identity!==identity){
    if(s)detach(s);
    s=fresh(identity);states.set(actor,s);
   }
   return s;
  }
  function displayFor(c,s){
   const installed=s.rig?.root;
   const display=globalThis.ResidentCast?.modelRoot?.(c)||
    (c.model.visible?c.model:installed?.visible&&installed.parent===c.root?installed:
     c.root.children.find(o=>o.visible&&o.getObjectByName('Sole')));
   if(!display)return null;
   if(s.rig?.root!==display){
    detach(s);s.primed=false;s.rig=fit(display)||{root:display,layers:[]};
    for(const layer of s.rig.layers)if(s.pigment.has(layer.key))attach(layer,s);
   }
   return s.rig.feet?display:null;
  }
  // Opt in once for a known actor after fitting and before the loading
  // draw or renderer.compile(scene,camera). No physics, prints or pickup.
  function prime(actor){
   const c=actor?.c;
   if(!c?.root||!c.model||actor.car)return false;
   const s=stateFor(actor,c);
   if(!displayFor(c,s))return false;
   for(const layer of s.rig.layers){
    attach(layer,s);
    if(!/^(Sole|Shoe|Leather|Laces|Eyelets)/.test(layer.mesh.name))layer.body??=bodyVertices(layer);
   }
   s.primed=true;
   return true;
  }
  function step(dt,actor,bed,measured=null){
   const c=actor?.c;
   if(!c?.root||!(dt>0))return;
   const s=stateFor(actor,c);
   s.clock+=dt;
   const rain=unit(bed.rain||0),heat=unit(((bed.temperature??20)+10)/52);
   const dry=dt*(.007+.021*heat+.001*(bed.wind||0))*(1-rain);
   const wash=Math.exp(-dt*rain*.018);
   for(const shoe of s.shoes){
    shoe.load*=wash;shoe.rim*=wash;shoe.wear*=wash;
    shoe.wet=unit(shoe.wet-dry+dt*rain*.17);
   }
   s.wet.value.z=unit(s.wet.value.z-dry*.65+dt*rain*.13);
   if(actor.car||!c.root.visible){
    // A primed player may briefly be hidden during setup or a ride.
    // Normal crowd members still relinquish their private resources.
    if(!s.primed)release(actor);
    return;
   }
   const display=displayFor(c,s);
   if(!display){if(!s.primed&&s.rig?.feet)release(actor);return;}
   const {x,z}=c.root.position;
   const travel=s.last?Math.hypot(x-s.last.x,z-s.last.z):0;
   const skip=travel>Math.max(.75,Math.min(dt,.18)*12);
   if(!skip)s.distance+=travel;
   s.last={x,z};
   display.updateWorldMatrix(true,false);
   display.updateMatrixWorld(true);
   for(const layer of s.rig.layers)layer.frame++;
   for(let i=0;i<2;i++){
    const shoe=s.shoes[i];
    if(skip)shoe.last={x,z,distance:s.distance};
    soleStep(s.rig.feet[i],shoe,i?1:-1,s,bed,travel/dt,skip,!!(c.rag||measured),dt);
    s.load.value.setComponent(i,shoe.wear);
    s.wet.value.setComponent(i,shoe.wet);
   }
   if(s.load.value.x||s.load.value.y){
    for(const layer of s.rig.layers)if(layer.shoes.length){
     if(!layer.mask)attach(layer,s);
     else if(s.recoat)tread(layer,s,layer.mask,s.recoat);
    }
   }
   s.recoat=0;
   if(measured&&!skip)fall(c,s,bed,measured);
   else if(!c.rag)s.touches.clear();
   else if(!skip&&c.body?.world)fall(c,s,bed);
  }
  return {step,report,clear,release,prime};
 }
 return {create};
})();
