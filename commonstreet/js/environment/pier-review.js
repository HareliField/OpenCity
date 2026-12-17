/* Pier Beach, local swell trial only. The beach builder remains responsible
 * for every pile, rail, deck, staircase and its walkable height. */
if(globalThis.CoastalSwellReview)globalThis.PierReview=(()=>{
 const start=W+40,z0=W*.42,stations=19;
 const marks=Array.from({length:stations*2},()=>new THREE.Vector4(-1,-1,0,0));
 const samples={},towels=[];
 const view=new THREE.Frustum(),clip=new THREE.Matrix4();
 const nearLinen=p=>Math.hypot(p.x-W-27,p.z-z0)<=110;
 let installed=false,path,lastTide;
 function onDeck(x,z){return path&&x>=path.x0&&x<=path.x1&&z>=path.z0&&z<=path.z1;}
 function turnover(w,eye){
  const open=busy(w);
  if(!towels.length||towels[0].visible===open)return;
  // A distant player can still be watching through a long lens.
  if(nearLinen(eye))return;
  if(typeof camera!=='undefined'){
   if(nearLinen(camera.position))return;
   view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   if(towels.some(m=>view.intersectsSphere(m.geometry.boundingSphere)))return;
  }
  for(const cloth of towels)cloth.visible=open;
 }
 function tide(dt,w,t,eye){
  if(!installed)return;
  // Lay out or collect beach linen only out of sight. Chairs, cleanup
  // point, the crossing and their collision remain in place overnight.
  turnover(w,eye);
  if(!globalThis.CoastalSea||Math.abs(eye.z-z0)>200)return;
  // The review can leave the beach for minutes. Drain across the skipped
  // interval too, without replaying all the unseen waves on return.
  const elapsed=lastTide===undefined?dt:Math.max(dt,t-lastTide);
  lastTide=t;
  for(let i=0;i<marks.length;i++){
   const x=start+6*(i>>1),z=z0+(i%2?3.6:-3.6);
   const v=CoastalSea.sample(x,z,t,w,samples),h=v.depth>0?v.y:-1;
   const m=marks[i];
   // Immediate wetting, slow drainage of the porous concrete.
   m.set(h,Math.max(h,m.y-.032*elapsed),v.depth>0?v.slopeX:0,v.depth>0?v.slopeZ:0);
  }
 }
 function pile(mat){
  const compile=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=>'pier-porous-concrete';
  mat.onBeforeCompile=sh=>{
   compile(sh);
   const sampled=!!globalThis.CoastalSea;
   sh.uniforms.pileTide={value:marks};
   if(!sampled){
    // Older builds only expose the analytic wave in the material. Use
    // current and recent phases for discoloration, never collision.
    Object.assign(sh.uniforms,climateUniforms,{pileClock:WATERT});
    sh.fragmentShader='uniform float pileClock;\n'+shoreGLSL+`
     float tideAt(vec2 p,float t){
      float d=p.x-shoreLine(p.y,t);
      if(d<0.)return -1.;
      float rise=swell(p,t),offshore=smoothstep(7.,18.,d);
      return .057+(1.-offshore)*clamp(rise,0.,.095)+offshore*(-.30+rise)
         +(.16+.12*seaState())*breaker(p,d,t);
     }\n`+sh.fragmentShader;
   }
   sh.fragmentShader='uniform vec4 pileTide[38];\n'+sh.fragmentShader
    // Leave a pale salt deposit on dry concrete. The moving water and
    // receding damp band supply the stronger absorption and sheen.
    .replace('vec3(.39,.43,.33),waterMark','vec3(.84,.86,.78),waterMark')
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     float bay=clamp(floor((pilePoint.x-${start}.)/6.+.5),0.,18.);
     ${sampled?`
     float side=step(${z0.toFixed(2)},pilePoint.z);
     vec4 tide=pileTide[int(2.*bay+side)];
     vec2 offset=pilePoint.xz-vec2(${start}.+6.*bay,${(z0-3.6).toFixed(2)}+7.2*side);
     float skin=tide.x+dot(offset,tide.zw);
     vec2 contact=vec2(skin,max(skin,tide.y));`:`
     float now=tideAt(pilePoint.xz,pileClock);
     vec2 contact=vec2(now,max(now,max(tideAt(pilePoint.xz,pileClock-.61),tideAt(pilePoint.xz,pileClock-1.52))));`}
     float faceY=pilePoint.y+.036*(aggregate-.48);
     float damp=1.-smoothstep(contact.y-.018,contact.y+.064,faceY);
     float soaked=1.-smoothstep(contact.x-.005,contact.x+.028,faceY);
     diffuseColor.rgb*=1.-.36*damp-.23*soaked;
     roughnessFactor=mix(roughnessFactor,.26,.43*damp+.57*soaked);`);
  };
 }
 // The stock suit's midstance at .40 and .90 in anim_x/walk. These are
 // root-relative ankle frames, local toe rotations and the measured
 // ankle-to-outsole heights. Do not transfer this fit to another rig.
 const Q=THREE.Quaternion,feet=[
  ['Left',new Q(-.44233,.48942,.57386,-.48529),new Q(-.00039,.00268,-.71829,-.69574),.1171],
  ['Right',new Q(.58666,-.48551,-.42932,.48559),new Q(-.00075,.00514,.72838,.68516),.1191]
 ];
 let pose;
 function unpose(){
  if(!pose)return;
  for(const [bone,q] of pose.saved)bone.quaternion.copy(q);
  pose.model.position.y=pose.y;
  pose=null;
 }
 function footing(p){
  const c=p.c,r=c.root,{x,z}=p.pos;
  if(!path||c.name!=='Male_Adult_07'||!r.visible||!c.model.visible||c.body||p.down||
     p.car||p.hp<=0||globalThis.PlayerStudy?.info()?.loaded||globalThis.Handling?.held)return;
  const smooth=THREE.MathUtils.smoothstep,dz=Math.abs(z-z0);
  if(x<path.x0||x>start+1.36||dz>2.3)return;
  const front=new V3(Math.sin(c.yaw),0,Math.cos(c.yaw));
  const lateral=Math.abs(front.z)>.60,lip=x<path.x1-.57&&lateral;
  const entry=lateral?smooth(x,path.x1-.57,path.x1-.24):smooth(x,path.x1-1.05,path.x1-.52);
  const fit=lip?smooth(x,path.x0,path.x0+.9)*(1-smooth(x,path.x1-.80,path.x1-.57))*
    (1-smooth(Math.abs(dz-1.19),.48,.96))*smooth(Math.abs(front.z),.60,.70):
   entry*(1-smooth(x,start+.65,start+1.36))*
    (1-smooth(dz,1.94,2.28))*smooth(Math.abs(front.x),.60,.70);
  // The walk can fit one going per step. A full running stride cannot.
  const speed=Math.abs(p.pace||0),weight=fit*(1-smooth(speed,1.8,2.4));
  if(!weight)return;
  const axis=lip?'z':'x',across=lip?'x':'z';
  const edge=lip?(z<z0?path.z0:path.z1):path.x1;
  const going=(start-path.x1)/9*(lip?Math.abs(front.z):1);
  const row=(p.pos[axis]-edge)/going,index=Math.floor(row),f=row-index;
  const motion=smooth(speed,.04,.50);
  const travel=lerp(.5*(smooth(f,.04,.4)+smooth(f,.6,.96)),smooth(f,.09,.91),motion);
  pose={model:c.model,y:c.model.position.y,saved:[]};
  r.updateWorldMatrix(true,true);
  const plans=[];
  let shift=Infinity;
  for(const [i,[side,ankle,roll,lift]] of feet.entries()){
   const hip=c.bones[side+'Thigh'],knee=c.bones[side+'Calf'],foot=c.bones[side+'Foot'],toe=c.bones[side+'Toe'];
   for(const b of [hip,knee,foot,toe])pose.saved.push([b,b.quaternion.clone()]);
   // The shoe stays in one place through support. Advance the other
   // shoe by two goings, clearing both nosings before setting it down.
   const swing=(index&1)!==i;
   // On stopping, settle side by side except right over a riser, where
   // keeping one shoe on each tread avoids snapping both across the edge.
   const stride=(.5+(swing?2*travel-1:0)-f)*going;
   const goal=p.pos.clone();
   goal[axis]+=stride;
   const crossing=d=>p.pos[across]+(d*front[across]+(i?1:-1)*(lip?-1:1)*.088)/front[axis];
   goal[across]=crossing(stride);
   const floor=(j)=>{
    const a=edge+(j+.5)*going,b=crossing(a-p.pos[axis]);
    // Also test the inner edge of a shoe straddling the low path.
    return lip?groundY(b,a):groundY(a,b-Math.sign(b-z0)*.084);
   };
   const mid=floor(index),h=hip.getWorldPosition(new V3());
   // Transfer weight over the whole going. At the edge the heel is
   // still supported below, so do not pop the pelvis up to the new step.
   const a=floor(index-1),b=floor(index+1);
   const carrier=lerp(Math.min(a,mid),Math.min(b,mid),f);
   const rest=lerp(Math.min(a,mid),mid,smooth(f,0,.4))+Math.min(0,b-mid)*smooth(f,.6,1);
   shift=Math.min(shift,lerp(rest,carrier,motion)+.841-h.y);
   let support=mid;
   if(swing){
    const first=mid>a?smooth(f,0,lerp(.14,.25,motion)):smooth(f,lerp(.30,.37,motion),lerp(.4,.64,motion));
    const second=b>mid?smooth(f,lerp(.60,.36,motion),lerp(.70,.63,motion)):smooth(f,lerp(.86,.75,motion),1);
    support=lerp(a,mid,first)+(b-mid)*second;
    support+=.044*Math.sin(Math.PI*f)*motion;
   }
   goal.addScaledVector(front,-.061);
   goal.y=support+lift+.003;
   const k=knee.getWorldPosition(new V3()),tip=foot.getWorldPosition(new V3());
   const span=h.distanceTo(k)+k.distanceTo(tip)-.009;
   const vertical=Math.sqrt(Math.max(0,span*span-(goal.x-h.x)**2-(goal.z-h.z)**2));
   shift=Math.min(shift,goal.y+vertical-h.y);
   plans.push({hip,knee,foot,toe,goal,ankle,roll});
  }
  // Lower the pelvis only as far as the most extended leg requires.
  // Move the displayed model, never the capsule, root or camera.
  c.model.position.y+=clamp(shift,-.29,.14)*weight;
  c.model.updateWorldMatrix(true,true);
  for(const {hip,knee,foot,toe,goal,ankle,roll} of plans){
   const q=new Q().multiplyQuaternions(r.quaternion,ankle);
   reachDriverLimb(hip,knee,foot,goal,front.clone());
   foot.quaternion.copy(knee.getWorldQuaternion(new Q()).invert().multiply(q));
   toe.quaternion.copy(roll);
  }
  if(weight<1)for(const [b,q] of pose.saved)b.quaternion.slerp(q,1-weight);
  c.model.updateWorldMatrix(true,true);
 }
 function busy(w){return w.hour>=8&&w.hour<18.5&&w.rain<.2&&w.temperature>12;}
 // Keep the existing tubes and sleeves on the same zinc finish. The sky
 // probe follows the city's hemisphere light, including in a blackout.
 function zincFinish(mat){
  mat.customProgramCacheKey=()=>'pier-zinc';
  mat.onBeforeCompile=sh=>{
   sh.uniforms.zincWet=climateUniforms.uWetness;
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 zincPoint;')
    .replace('#include <project_vertex>',`#include <project_vertex>
     zincPoint=(modelMatrix*vec4(transformed,1.)).xyz;`);
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 zincPoint;
    uniform float zincWet;
    ${WETCODE}`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     vec2 zincUV=vec2(zincPoint.x+zincPoint.z,zincPoint.y+.33*(zincPoint.x-zincPoint.z));
     float fleckPass=1.-smoothstep(.003,.013,length(fwidth(zincUV)));
     if(zincPoint.y>1.59){
      float up=max(0.,inverseTransformDirection(normal,viewMatrix).y);
      float rub=smoothstep(2.608,2.65,zincPoint.y)*up;
      float spangle=fleckPass*(vnoise(zincUV*89.)-.5);
      float film=zincWet*(.48+.52*up);
      diffuseColor.rgb*=vec3(.99,1.015,1.12)*(1.+.46*spangle+.13*rub-.13*film);
      roughnessFactor=mix(.55-.13*rub,.29-.075*rub,film)+.11*spangle;
      metalnessFactor=mix(.53+.12*rub,.39,film);
     }`);
  };
 }
 function nosings(timber){
  // Keep the walking plane and the fitted board tops. Each projecting
  // timber edge sits under the first board with a 6 mm sloping arris.
  for(const t of STREET.steps){
   if(t.x0<path.x1||t.x0>=start||t.z0!==z0-2.30)continue;
   const g=new THREE.BoxGeometry(.006,.048,t.z1-t.z0-.004);
   const {position:p,uv}=g.attributes;
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    if(x<0&&y>0)p.setY(i,y-.006);
    uv.setXY(i,z/2.7+t.y,(y+x)/2.7);
   }
   g.computeVertexNormals();
   g.translate(t.x0-.002,t.y-.031,z0);
   addGeo(timber,g,true);
  }
  // Reuse the wet timber batch and its world coordinates. Smooth the
  // centre of each rubbing strip, leave the cut ends open and rough.
  const wet=timber.onBeforeCompile;
  timber.customProgramCacheKey=()=>'pier-tread-wear';
  timber.onBeforeCompile=sh=>{
   wet(sh);
   sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float lateral=abs(vWP.z-${z0.toFixed(2)});
    if(vWP.x>${(start-4.15).toFixed(2)} && vWP.x<${start}. && lateral<2.31){
     float board=mod(vWP.x-${(start-4.14).toFixed(2)}+.008,.46);
     float cut=smoothstep(2.285,2.30,lateral);
     float rub=1.-smoothstep(.35,1.62,lateral);
     float nose=1.-smoothstep(.010,.018,board);
     float grainWear=vnoise(vWP.zy*vec2(5.,121.)+floor(vWP.x*2.174));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.237,.161)*(.67+.56*grainWear),.62*nose);
     diffuseColor.rgb*=1.+.31*rub*nose-.16*cut;
     roughnessFactor=mix(roughnessFactor,.74-.23*rub,nose);
     roughnessFactor=mix(roughnessFactor,.96,cut);
    }`);
  };
 }
 function bathLinen(){
  const mat=new THREE.MeshStandardMaterial({name:'Pier cotton',vertexColors:true,roughness:.94,side:THREE.DoubleSide});
  mat.customProgramCacheKey=()=>'pier-linen';
  mat.onBeforeCompile=sh=>{
   sh.uniforms.uCover=climateUniforms.uCover;
   sh.uniforms.linenWet=climateUniforms.uWetness;
   const common='#include <common>\nvarying vec2 linenUV;varying vec3 linenPoint;';
   sh.vertexShader=sh.vertexShader.replace('#include <common>',common)
    .replace('#include <project_vertex>',`#include <project_vertex>
     linenUV=uv*vec2(.848,1.61);
     linenPoint=position;`);
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',common+'\nuniform float linenWet;\n'+COVER_SHADER)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     vec2 hem=min(linenUV,vec2(.848,1.61)-linenUV);
     float edge=min(hem.x,hem.y);
     float pitch=max(.0004,fwidth(hem.y));
     float stripe=1.-smoothstep(.007-pitch,.007+pitch,min(abs(hem.y-.108),abs(hem.y-.139)));
     stripe*=1.-smoothstep(.012,.056,pitch);
     diffuseColor.rgb=mix(vec3(.77,.67,.52),diffuseColor.rgb,.77*stripe);
     float thread=1.-smoothstep(.0006,.002,length(fwidth(linenUV)));
     float seam=1.-smoothstep(.001,.003,abs(edge-.012));
     float soaked=linenWet*step(coverHeight(linenPoint.xz)-.25,linenPoint.y);
     diffuseColor.rgb*=1.-.24*soaked+thread*(.083*cos(2020.*linenUV.x)*cos(2430.*linenUV.y)-.19*seam);
     roughnessFactor-=.13*soaked;`);
  };
  return mat;
 }
 function landing(timber){
  // The cut sits at .020 m. The path stands 34 mm above the sand,
  // then meets the first tread at .196 m (142 mm above the path).
  path={x0:W+15.48,x1:W+35.86,z0:z0-1.19,z1:z0+1.19,y:.054,soffit:-.019};
  registerDeckBoards(path,false);STREET.steps.push(path);
  plainBox(timber,path.x0,path.x1,path.soffit,path.y-.009,path.z0,path.z1,{uvm:2.7});
  PROPSPOTS.push({type:'bin',x:W+12.86,z:z0+4.32,ry:-Math.PI/2});
  const canvas=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,side:THREE.DoubleSide});
  const cotton=bathLinen();
  for(const [dx,offset,tint] of [[24.6,-2.94,0x4f8584],[30.8,2.84,0xb56241]]){
   const x=W+dx,z=z0+offset;
   beachUmbrella(x,z,tint);
   // A low-detail chair holds the silhouette until its canvas model loads.
   const seat=new THREE.Group(),sx=x+.83;
   seat.position.set(sx,coastalSandHeight(sx,z),z);
   const {batch}=ShopGeometry.create({blank:[0,0,1,1],stone:[0,0,1,1],width:1,height:1});
   const b=batch(seat,{metal:canvas},'Distant canvas chair');
   b.metal(tint,0,.396,.05,.536,.038,.413);
   b.metal(tint,0,.709,-.22,.536,.673,.042,[-.292,0,0]);
   for(const a of [-.296,.296])for(const s of [-1,1])
    b.metal(0x997150,a,.31933,s*.06,.039,.91,.042,[-s*.84,0,0]);
   b.finish();scene.add(seat);
   beachChair(sx,z,tint,0,seat);
   // Follow the sampled sand at every vertex, including curled hems.
   const g=new THREE.PlaneGeometry(.848,1.61,10,30).rotateX(-Math.PI/2);
   const pos=g.attributes.position,colors=[],c=lin(tint),side=Math.sign(offset);
   for(let i=0;i<pos.count;i++){
    const u=pos.getX(i),v=pos.getZ(i);
    const px=x-1.12+u+.06*v+.012*Math.sin(8*v+side),pz=z+v-.06*u+.014*Math.sin(10*u+side);
    const edge=Math.min(.424-Math.abs(u),.805-Math.abs(v));
    const fold=.014*(1+Math.sin(v*8+side*u*17))*Math.exp(-((v+side*.49)**2)*46);
    const hem=.022*Math.exp(-((u+.228)**2+(v-side*.805)**2)*74);
    const height=.0009+(.004+fold)*THREE.MathUtils.smoothstep(edge,0,.058)+hem;
    pos.setXYZ(i,px,coastalSandHeight(px,pz)+height,pz);
    colors.push(c.r,c.g,c.b);
   }
   g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();
   g.computeBoundingSphere();
   const mesh=new THREE.Mesh(g,cotton);mesh.name='Pier bathing towel';mesh.receiveShadow=true;
   mesh.visible=busy(weather);towels.push(mesh);scene.add(mesh);
  }
 }
 // Cut at the actual stringer centres, rather than three equal spans
 // ending in open air. Reuse the fitted eased boards and their screw heads.
 function boards(deck){
  STATIC.push({x0:deck.x0,x1:deck.x1,z0:deck.z0,z1:deck.z1,y0:deck.soffit,h:deck.y});
  const count=Math.ceil((deck.x1-deck.x0)/.158),width=(deck.x1-deck.x0)/count;
  const tints=[0xf4eee0,0xe4dece,0xeee1d8,0xd7ceba,0xe6dfd7],seams=[-4,-1.8,0,1.8,4];
  for(let i=0;i<count;i++){
   const x=deck.x0+(i+.5)*width;
   for(let j=0;j<4;j++){
    const a=seams[j],b=seams[j+1];
    const fresh=j===2&&x>deck.x1-6.5&&x<deck.x1-5.1;
    const tint=fresh?0xffefcc:tints[(i*17+j*7+Math.floor(i/7))%5];
    registerStreetFitting('pier-board',x,deck.soffit,z0+(a+b)*.5,
     [b-a-.004,.073,width-.006],Math.PI/2,{reach:24,highReach:12,tint});
   }
  }
 }
 function build(deck,timber){
  installed=true;
  landing(timber);
  nosings(timber);
  const {batch}=ShopGeometry.create({blank:[0,0,1,1],stone:[0,0,1,1],width:1,height:1});
  const metal=new THREE.MeshStandardMaterial({name:'Weathered zinc',vertexColors:true,metalness:.56,roughness:.48});
  zincFinish(metal);
  const wood=new THREE.MeshStandardMaterial({name:'Salt-darkened braces',vertexColors:true,roughness:.86});
  const parts=batch(scene,{metal,wood},'Pier knees and saddles'),rail=batch(scene,{metal},'Pier rail sleeves');
  const silver=0x98978b,aged=0x787568,head=0xaaa796;
  const ends=deck.x1-.06;
  // Same post pitch as pierRail, plus the two inner posts on the end.
  const pitch=Math.ceil((ends-deck.x0)/2.76);
  for(const s of [-1,1]){
   for(let k=0;k<=pitch+1;k++){
    const end=k>pitch,x=end?ends:lerp(deck.x0,ends,k/pitch),z=z0+s*(end?3.92/3:3.92);
    const zinc=k%7===4||end?aged:silver;
    rail.line(zinc,[x,1.614,z],[x,1.68,z],.052);
    rail.line(zinc,[x,2.547,z],[x,2.65,z],.046);
    rail.line(zinc,[x,2.002,z],[x,2.094,z],.041);
    // Paired faded ochre collars on the two inner return posts only.
    if(end)rail.line(0xd49c52,[x,2.21,z],[x,2.47,z],.044);
    for(const a of [-1,1])for(const c of [-1,1])
     rail.metal(head,x+a*.049,1.62,z+c*.045,.016,.012,.016,[0,k*.61+a,0]);
   }
   for(let i=0;i<stations;i++){
    const x=start+6*i,z=z0+3.6*s;
    const zinc=i%4===1?aged:silver;
    parts.line(zinc,[x,.813,z],[x,.96,z],.293);
    // Seat the cap on a projecting flange. The two through bolts bite
    // into the crossbeam, above the small overhang past the pile cap.
    parts.metal(zinc,x,.97,z,.622,.02,.606);
    parts.metal(zinc,x,1.225,z+s*.409,.185,.186,.02);
    for(const j of [-1,1]){
     parts.line(head,[x,1.225+j*.053,z+s*.417],[x,1.225+j*.053,z+s*.439],.019);
     parts.metal(zinc,x+j*.105,1.227,z,.026,.205,.46);
     for(const c of [-1,1])
      parts.line(head,[x+j*.117,1.235,z+c*.132],[x+j*.137,1.235,z+c*.132],.018);
     if(!i&&j===-1)continue;
     // Brace centreline runs from the band into the underside of the
     // longitudinal stringer. Register the same rotated box with Cannon.
     const angle=j*Math.atan2(.48,.81),w=Math.hypot(.81,.48),h=.106,d=.119;
     const p=new V3(x+j*.656,1.093,z),q=new THREE.Quaternion().setFromAxisAngle(new V3(0,0,1),angle);
     parts.box(i%5===2?0x836851:0x735c48,p.x,p.y,p.z,w,h,d,undefined,q);
     STATIC.push({x0:p.x-.434,x1:p.x+.434,z0:z-d/2,z1:z+d/2,y0:.807,h:1.38,obb:{p,q,w,h,d}});
    }
   }
  }
  for(const [b,range] of [[parts,2],[rail,3]]){
   b.finish();globalThis.CityView?.screen(b.node,new THREE.Box3().setFromObject(b.node),range);
  }
  tide(0,weather,WATERT.value,{x:start,z:z0});
 }
 // The same vertex transform is injected on both levels and their shadow
 // passes. Preserve roots and lower stem, only vary the upper growth.
 const growth=`
    if(az.x>${(W+15.49).toFixed(2)}&&az.x<${(W+16.51).toFixed(2)}&&az.z<${globalThis.CompactCity?HARBOR.basin.z0:880}.){
     float bearing=az.z*.482+az.x*.63;
     float age=.5+.5*sin(bearing);
     if(abs(az.z-${z0.toFixed(2)})<48.&&position.y<.38){
      float root=1.-smoothstep(-.05,.38,position.y);
      vec2 radial=position.xz/max(length(position.xz),.001);
      float flute=sin(5.*radial.x+bearing)*cos(5.*radial.y);
      transformed.xz*=1.+root*root*(.15+.046*flute);
     }
     float taper=smoothstep(2.55,10.24,position.y);
     vec2 east=vec2(normalize(instanceMatrix[0].xz).x,normalize(instanceMatrix[2].xz).x);
     vec2 arm=position.xz-vec2(.51,-.16);
     float crown=smoothstep(.42,2.7,length(arm))*taper;
     transformed.xz+=east*taper*(.13+.54*age);
     transformed.xz+=arm*crown*(.24*age-.13-.068*dot(arm,east));
     transformed.y-=crown*(.09+.26*age+.12*sin(bearing+arm.y));
    }`;
 function planting(p){
  const z=p[1];
  if(Math.abs(z-z0)<2.2)p[1]=z0+(z>z0?2.2:-2.2);
  p[2]=Math.max(.79,Math.min(1.31,p[2]*(.958+.157*Math.sin(.69*z))));
  // The open beach stair is wider than the path. Keep even the largest
  // root and a strip of sand beyond the last tread at x=W+15.481.
  if(z>z0-12.58&&z<z0+4.42)p[0]=Math.max(p[0],W+15.98);
 }
 function seatPalm([x,z,size]){
  if(Math.abs(x-W-16)>=.51||Math.abs(z-z0)>=48)return false;
  // The source bole starts at 249 mm. Include the low fluting and
  // match the wider axis of the growth transform in loadForestSpecies.
  const v=Math.sin(x*7.513+z*3.19),radius=.30*size*Math.max(1+.08*v,1+.06*v);
  STATIC.push({x0:x-radius,x1:x+radius,z0:z-radius,z1:z+radius,h:4.1*size,radius});
  return true;
 }
 return {build,boards,tide,pile,rail:zincFinish,growth,planting,seatPalm,onDeck,footing,unpose};
})();
