/* Two-track coastal sliders. The structure owns the aperture, state and
 * collision compound. Only nearby rebates and fittings get a detail pass. */
globalThis.Glazing=(()=>{
 const T=THREE,worlds=new WeakSet(),repairs=new Map();
 const reflectors=[];
 // Powder coat reflects as a dielectric. Black rubber and exposed aluminium
 // need distinct values even on the shaded interior face of the reveal.
 const graphite=0x696763;
 const frame=new T.MeshStandardMaterial({color:new T.Color(graphite).convertSRGBToLinear(),metalness:.19,roughness:.44});
 const span=p=>p.side==='N'||p.side==='S'?'x':'z';
 const clock=()=>typeof time==='number'?time:0;
 let dirty=true,fittings,lastLevel=-1,lastWet=false;
 const eye=new T.Vector3(Infinity,Infinity,Infinity);
 function invalidate(){dirty=true;reflectors.length=0;}

 // Glass is transparent and is never compacted with the opaque trim in CityView.
 // Move the final live instance into the hole, including its moving-leaf handle.
 function removeLite(p){
  if(!p.draw)return;
  const {batch,i}=p.draw,panes=batch.panes,last=--batch.count;
  if(i!==last){
   batch.instanceMatrix.array.copyWithin(i*16,last*16,last*16+16);
   panes[i]=panes[last];panes[i].draw.i=i;batch.instanceMatrix.needsUpdate=true;
  }
  panes.pop();p.draw=null;
 }
 function syncProxy(holder){
  if(!holder.proxyDirty||!holder.glassProxy?.sector?.mesh)return;
  const glass=holder.glassProxy,frame=holder.frameProxy,unit=unitBox.attributes.position;
  const quads=glass.sector.mesh.geometry.attributes.position;
  const posts=frame.sector.mesh.geometry.attributes.position;
  let i=glass.vertex,j=frame.vertex;
  for(const p of holder.parts){
   if(p.role==='glass'){
    const a=span(p),reverse=p.side==='E'||p.side==='N';
    const left=p[a+'0'],right=p.damage?.missing?left:p[a+'1'];
    const set=a==='x'?'setX':'setZ';
    for(let k=0;k<4;k++)quads[set](i++,!!(k%2)===reverse?left:right);
   }else if(p.role==='frame'){
    if(p.sash){
     const a=p.sash.axis,set=a==='x'?'setX':'setZ',get=a==='x'?'getX':'getZ';
     if(frame.sector.matrices){
      // frame.vertex still denotes a vertex in the source order. The
      // active prefix may have moved when surrounding blocks streamed.
      const m=frame.sector.matrices,row=a==='x'?0:2,offset=j/unit.count*16+row;
      m[offset]=row===0?p.width:0;m[offset+4]=0;m[offset+8]=row===2?p.width:0;
      m[offset+12]=p[a+'0']+p.width*.5;
     }else for(let k=0;k<unit.count;k++)posts[set](j+k,p[a+'0']+(.5+unit[get](k))*p.width);
    }
    j+=unit.count;
   }
  }
  if(frame.sector.matrices)updateProxySector(frame.sector);
  else posts.needsUpdate=true;
  quads.needsUpdate=true;holder.proxyDirty=false;
 }
 function bind(world,shape,holder,pane){
  shape.glazingPane=pane;shape.body.windowHolder=holder;
  if(worlds.has(world))return;
  worlds.add(world);
  world.addEventListener('postStep',()=>contacts(world));
 }
 // Use solved *normal* impulses on the actual glass child, even if the other
 // body is already resting on the floor of this same compound. Cannon may swap
 // bi/bj independently of the original si/sj pair. Never infer the side by index.
 function contacts(world){
  let strikes;
  for(const c of world.contacts){
   if(!c.enabled||!c.si.glazingPane&&!c.sj.glazingPane)continue;
   const shape=c.si.glazingPane?c.si:c.sj,p=shape.glazingPane;
   const first=shape.body===c.bi,other=first?c.bj:c.bi;
   if(p.damage?.missing||other.type!==CANNON.Body.DYNAMIC||!other.collisionResponse)continue;
   const normal=Math.abs(c.ni[span(p)==='x'?'z':'x']);
   if(normal<.7)continue;
   const impulse=c.multiplier*world.dt*normal;
   if(!(impulse>0))continue;
   strikes??=new Map();
   let hit=strikes.get(shape);
   if(!hit)strikes.set(shape,hit={peak:0,load:0});
   hit.load+=impulse/Math.sqrt(Math.max(1,other.mass));
   if(impulse>hit.peak){hit.peak=impulse;hit.at=first?c.ri:c.rj;hit.other=other;}
  }
  if(!strikes)return;
  for(const [shape,{load,at,other}] of strikes){
   const p=shape.glazingPane,body=shape.body,holder=body.windowHolder,axis=span(p);
   // Artistic response bands in solver units. One pulse per pane, with a
   // short refractory interval to reject rebounds and persistent contact.
   if(load<7||world.time-(p.damage?.last??-1)<.28)continue;
   const damage={u:clamp(body.position[axis]+at[axis]-p[axis+'0'],0,p[axis+'1']-p[axis+'0']),
    v:clamp(body.position.y+at.y-p.y0,0,p.h-p.y0),last:world.time,missing:load>17||!!p.damage};
   damagePane(holder,p,shape,damage);
   if(damage.missing&&globalThis.StreetImpacts){
    const hit=new T.Vector3(body.position.x+at.x,body.position.y+at.y,body.position.z+at.z);
    StreetImpacts.fracture(p,hit,new T.Vector3(other.velocity.x,0,other.velocity.z).normalize());
   }
  }
 }
 function damagePane(holder,p,shape,damage){
   p.damage=damage;holder.modified.set(p.paneKey,damage);
   let job=repairs.get(holder);
   if(!job)repairs.set(holder,job={keys:new Set()});
   job.keys.add(p.paneKey);job.deadline=clock()+(globalThis.CompactCity?1800:360);
   if(damage.missing){
    // Preserve the indices of appliance and other moving shapes. Rays,
    // sweepRigidContacts, and the narrow phase all skip this child.
    if(shape){shape.collisionResponse=false;shape.collisionFilterMask=0;}removeLite(p);
    if(holder.glazing){
     holder.proxyDirty=true;
     if(!holder.block.partMeshes)syncProxy(holder);
    }
   }
   invalidate();
 }
 function strike(a,b){
  const d=b.clone().sub(a),length=d.length();
  if(length<.001)return false;
  const limit=Math.min(1,rayWorld(a.x,a.z,b.x,b.z,a.y,b.y)+.025/length);
  let found=null,t=limit;
  function check(h){
   for(const p of h.parts||[]){
    if(!p.paneKey||p.damage?.missing)continue;
    const at=traceBox(a,d,{x:p.x0,y:p.y0,z:p.z0},{x:p.x1,y:p.h,z:p.z1},0);
    if(at>=t||at<0)continue;
    t=at;found={p,h};
   }
  }
  nearbyConstruction(a.x,a.z,Math.min(24,length+1),block=>{
   for(const h of block.lightsGlazing||[])check(h);
   for(const s of block.structures||[])for(const h of s.levels)if(h.parts)check(h);
  });
  if(!found)return false;
  const {p,h}=found,axis=span(p),hit=a.clone().addScaledVector(d,t);
  const shape=h.body?.shapes.find(o=>o.glazingPane===p);
  damagePane(h,p,shape,{u:hit[axis]-p[axis+'0'],v:hit.y-p.y0,last:clock(),missing:true});
  globalThis.StreetImpacts?.fracture(p,hit,d.normalize());
  return hit;
 }
 // One maintenance shift before a glazier replaces the unit off site. A
 // streamed-in body (including a blocked opening) must never acquire a pane.
 function maintenance(){
  for(const [holder,{keys,deadline}] of repairs){
   if(clock()<deadline||holder.body||(holder.block||holder.owner.block).partMeshes)continue;
   for(const key of keys)holder.modified.delete(key);
   for(const p of holder.parts||[])if(p.damage)delete p.damage;
   if(holder.glazing){holder.proxyDirty=true;syncProxy(holder);}
   repairs.delete(holder);
  }
 }
 function blocked(sash,next,pos,dt){
  const axis=sash.axis,dx=(next-sash.phase)*sash.travel;
  if(!dx)return false;
  const body=sash.owner.body;
  for(const p of sash.parts){
   if(p.role==='trim'||p.damage?.missing)continue;
   const swept={x0:p.x0,x1:p.x1,z0:p.z0,z1:p.z1};
   swept[axis+(dx>0?'1':'0')]+=dx;
   const overlaps=(at,r)=>at&&at.y+1.67>p.y0&&at.y+.15<p.h&&
    rectDistance(swept,at.x,at.z)<Math.min(r,rectDistance(p,at.x,at.z))-1e-7;
   if(overlaps(pos,.35))return true;
   if(typeof peds!=='undefined')for(const ped of peds)if(!ped.dead&&overlaps(ped.pos,.30))return true;
   if(!body?.world||!p.shapeOffset||typeof contactInterval!=='function')continue;
   let part;
   for(const b of body.world.bodies){
    if(b.type!==CANNON.Body.DYNAMIC||!b.collisionResponse)continue;
    const reach=b.boundingRadius+b.velocity.length()*dt,q=b.position;
    if(q.y<p.y0-reach||q.y>p.h+reach||rectDistance(swept,q.x,q.z)>reach)continue;
    part??=contactShape(body,body.shapeOffsets.indexOf(p.shapeOffset),body.quaternion,body.position);
    const move=b.velocity.scale(-dt);move[axis]+=dx;
    for(let j=0;j<b.shapes.length;j++){
     const shape=b.shapes[j];
     if(!shape.collisionResponse||!(shape.halfExtents||shape.vertices||shape.radius))continue;
     const other=contactShape(b,j,b.quaternion,b.position);
     const hit=contactInterval(part,other,move,true);
     if(hit&&(!(hit.depth>=0)||move.dot(other.center.vsub(part.center))>0))return true;
    }
   }
  }
  return false;
 }

 // Retain the shop's shared planar reflection where available. Beads, gravity
 // streaks and deposits near the rubber cost no texture or extra reflection pass.
 // The weather cover lookup samples outside the wall, clear of its own texel.
 function surface(mat,weather){
  const city=!weather&&typeof climateUniforms!=='undefined',u=weather||(city?climateUniforms:{
   uRain:{value:0},uWetness:{value:0},uSeconds:{value:0}});
  const original=mat.onBeforeCompile;
  mat.side=T.FrontSide;mat.roughness=.11;mat.metalness=.48;mat.envMapIntensity=1.16;
  mat.customProgramCacheKey=()=>city?'coastal-shop-glass':'coastal-study-glass';
  mat.onBeforeCompile=(shader,renderer)=>{
   original.call(mat,shader,renderer);
   for(const key of ['uWetness','uRain','uSeconds'])shader.uniforms[key]=u[key];
   if(city)shader.uniforms.uCover=u.uCover;
   shader.vertexShader=shader.vertexShader.replace('#include <common>',
    '#include <common>\nvarying vec3 panePoint; varying vec4 paneUV;')
    .replace('#include <project_vertex>',`
     mat4 paneMatrix=modelMatrix;
     #ifdef USE_INSTANCING
      paneMatrix=modelMatrix*instanceMatrix;
     #endif
     panePoint=(paneMatrix*vec4(transformed,1.)).xyz;
     vec3 paneLocal=mat3(paneMatrix)*transformed;
     paneUV=vec4(uv,paneLocal.x+paneLocal.z,paneLocal.y);
     #include <project_vertex>`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
    #include <common>
    varying vec3 panePoint;varying vec4 paneUV;
    uniform float uRain,uWetness,uSeconds;
    ${city?COVER_SHADER:''}
    float paneHash(vec2 p){
     vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
     q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
    }
    vec3 paneBeads(vec2 coord,float amount){
     vec2 tile=floor(coord);
     float spin=paneHash(tile+8.);
     float radius=.043+.176*spin*spin;
     vec2 bead=fract(coord)-radius-(1.-2.*radius)*vec2(paneHash(tile),paneHash(tile+3.));
     bead.y*=.97-.28*spin;
     float cluster=paneHash(floor(coord*.153));
     float drop=(1.-smoothstep(radius*.58,radius,length(bead)))*
       step(1.-(.27+.65*cluster)*amount,paneHash(tile+5.))*amount;
     return vec3(bead/radius,1.)*drop;
    }`)
    .replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     float glint=0.;
     if(dot(vViewPosition,vViewPosition)<144.){
      vec2 st=paneUV.zw;
      vec2 edge=min(paneUV.xy,1.-paneUV.xy);
      float dust=(1.-smoothstep(.0,.065,min(edge.x,edge.y)))*paneHash(floor(st*245.));
      roughnessFactor+=.17*dust;
      glint=.055*dust;
      if(uWetness>.01||uRain>.01){
       float exposure=1.;
       ${city?`vec2 outward=inverseTransformDirection(normal,viewMatrix).xz*1.65;
       exposure=step(min(coverHeight(panePoint.xz+outward),coverHeight(panePoint.xz-outward)),panePoint.y+.15);`:''}
       float amount=exposure*max(uRain,uWetness);
       vec2 grid=vec2(st.x+.24*st.y,st.y-.18*st.x);
       vec3 bead=paneBeads(grid*vec2(54.,45.),amount);
       bead+=.62*paneBeads(vec2(st.y+.38*st.x,st.x-.22*st.y)*112.,amount);
       float lane=st.x*12.,seed=paneHash(vec2(floor(lane),4.));
       float flow=fract(st.y*(.78+.75*seed)+seed*13.+uSeconds*(.12+.2*seed));
       float bend=.023*sin(st.y*(29.+seed*41.))+.013*sin(st.y*107.+seed*7.);
       float path=fract(lane)-.11-.78*seed+bend;
       float run=(1.-smoothstep(.003,.012+.026*seed,abs(path)))*
        (1.-smoothstep(.0,.07+.53*seed,flow))*uRain*exposure;
       normal=normalize(normal+vec3(.51*bead.xy+vec2(run*.27,0.),0.));
       glint+=.20*bead.z-.11*bead.y+.085*run;
      }
     }`)
    .replace('#include <tonemapping_fragment>',`
     ${city?'':'gl_FragColor.a=.23+.57*pow(1.-abs(dot(normalize(vViewPosition),normal)),4.);'}
     gl_FragColor.rgb+=glint*min(vec3(.85),outgoingLight+.09);
     gl_FragColor.a=min(.94,gl_FragColor.a+glint);
     #include <tonemapping_fragment>`);
  };
  return mat;
 }
 // One recyclable draw for the closest details. Local coordinates are span,
 // height above the glass edge, and depth from the pane towards the interior.
 function detailBatch(capacity){
  const mat=new T.MeshStandardMaterial({roughness:.39,metalness:.23});
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),mat,capacity);
  mesh.name='Sash rebates, weather strips, rail caps and pulls';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true;
  const m=new T.Matrix4(),mount=new T.Matrix4(),size=new T.Vector3(),color=new T.Color();
  let n=0;
  function fill(panes,wet=false){
   n=0;
   for(const p of panes){
    const a=span(p),b=a==='x'?'z':'x',sign=p.side==='N'||p.side==='W'?1:-1;
    const w=p[a+'1']-p[a+'0'],h=p.h-p.y0,normal=(p[b+'0']+p[b+'1'])*.5;
    const origin=p[a+'0'];
    mount.makeRotationY(a==='x'?0:-Math.PI/2);
    mount.setPosition(a==='x'?origin:normal,p.y0,a==='x'?normal:origin);
    function box(tint,x0,x1,y0,y1,z0,z1,angle=0){
     if(n>=capacity)return;
     m.makeRotationZ(angle).scale(size.set(x1-x0,y1-y0,z1-z0))
      .setPosition((x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5*sign*(a==='x'?1:-1)).premultiply(mount);
     mesh.setMatrixAt(n,m);mesh.setColorAt(n++,color.setHex(tint).convertSRGBToLinear());
    }
    function stroke(tint,x,y,u,v,depth,thick){
     const mid=(u+x)/2,half=.5*Math.hypot(u-x,v-y),height=(v+y)/2;
     box(tint,mid-half,mid+half,height-thick/2,height+thick/2,depth-.00035,depth+.00035,Math.atan2(v-y,u-x));
    }
    const rubber=0x141718,bronze=0x605950;
    for(const d of [-1,1]){
     const z=d*.010;
     // Elastomer lip and stepped glazing bead on each face of the lite.
     for(const x of [0,w-.009])box(rubber,x,x+.009,0,h,z-.004,z+.004);
     for(const y of [0,h-.009])box(rubber,.009,w-.009,y,y+.009,z-.004,z+.004);
     // The exposed bead sits 0.8 mm proud of the powder coat, including
     // the four strips bordering the recessed pull.
     for(const x of [-.007,w])box(0x87847f,x,x+.007,0,h,.0224*d-.0004,.0224*d+.0004);
     for(const y of [-.007,h])box(0x87847f,0,w,y,y+.007,.0224*d-.0004,.0224*d+.0004);
     // Hairline mitre joints on the inside and outside of the extrusions.
     for(const x of [0,w])for(const y of [0,h])
      stroke(rubber,x,y,x+(x?.051:-.051),y+(y?.051:-.051),.0222*d,.0014);
    }
    // The two tracks stay on the perimeter, never on the travelling leaf.
    if(p.paneKey.endsWith('b')){
     const start=-w-(p.sliding?.104:.052),end=w;
     for(const offset of [0,.066]){
      box(0xa6a39b,start,end,-.055,-.051,offset-.004,offset+.004);
      box(0x101214,start,end,h+.051,h+.055,offset-.006,offset+.006);
      box(0x686760,start,end,-.055,-.048,offset-.028,offset-.025);
      box(wet?0xe1e6ed:0xb6ad9c,start,end,-.048,-.0474,offset-.028,offset-.025);
      box(0x393b3c,start,end,-.055,-.048,offset+.025,offset+.029);
      box(wet?0xdbe2e6:0x95918a,start,end,-.048,-.047,offset+.025,offset+.029);
      // Small spalls through the coating and bright wear on the running edge.
      const seed=Math.abs(Math.sin(origin*21.84+normal*52.2));
      for(let i=0;i<7;i++){
       const x=start+.015+(end-start-.055)*((seed+i*.38196)%1);
       box(i%3?bronze:0xb8af98,x,x+.005+.0017*i,-.050,-.049,offset-.0284,offset-.028);
      }
     }
    }
    if(p.sash){
     const y=p.sash.grip.y0-p.y0;
     // The solid web ends at +.009. The four face strips leave an actual
     // pocket, with a returned lining, burnished lip and two countersunk heads.
     box(graphite,-.052,0,-.051,y,.009,.022);
     box(graphite,-.052,0,y+.13,h+.051,.009,.022);
     box(graphite,-.052,-.043,y,y+.13,.009,.022);
     box(graphite,-.009,0,y,y+.13,.009,.022);
     box(0x282726,-.039,-.013,y+.006,y+.124,.009,.0096);
     for(const x of [-.043,-.013]){
      box(0x766f65,x,x+.004,y,y+.13,.009,.023);
      box(0xb2a893,x+.0008,x+.0032,y+.001,y+.129,.023,.0236);
     }
     for(const t of [y,y+.124]){
      box(0x766e66,-.039,-.013,t,t+.006,.009,.023);
      box(0xb2a893,-.039,-.013,t+.001,t+.005,.023,.0236);
     }
     for(const t of [y+.003,y+.127]){
      box(0x64635f,-.028,-.024,t-.002,t+.002,.0236,.0241);
      stroke(rubber,-.0277,t,-.0243,t,.0244,.0007);
     }
     box(0x252526,-.042,-.01,y,y+.13,-.023,-.022);
     box(0x101111,-.036,-.016,y+.008,y+.122,-.024,-.023);
     for(let i=0;i<4;i++)stroke(0x888077,-.044,y-.010-.003*i,-.034-.002*i,y-.014-.003*i,.02215,.00045);
    }
    if(p.damage){
     const {u,v,missing}=p.damage;
     let seed=1+Math.floor((u+v)*1021);
     const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
     if(missing){
      // Only remnants trapped in the lower channel survive. No invented
      // floating debris or additional active physics bodies.
      for(let i=0;i<18;i++){
       const x=rand()*(w-.022);
       box(i%3?0x9faeaa:0xdbe9e5,x,x+.009+rand()*.012,0,.011+.011*rand(),-.005,.005);
      }
     }else{
      // Crushed centre surrounded by short scallops and uneven forked tails.
      // Each branch stays in the pane coordinate system when the sash moves.
      for(let i=0;i<22;i++){
       const core=i<6,t=rand()*6.283,reach=core?.004:.002+rand()**2*.013;
       const r=core?.001:.004+rand()*.009;
       const x=clamp(u+r*Math.cos(t),0,w),y=clamp(v+r*Math.sin(t),0,h);
       const angle=t+(rand()-.5)*1.8;
       stroke(core?0x485354:i%3?0xb7c4c4:0x80908e,x,y,clamp(x+reach*Math.cos(angle),0,w),
        clamp(y+reach*Math.sin(angle),0,h),core?.002:.001,core?.003:.0007+rand()*.0015);
      }
      for(let i=0;i<10;i++){
       let t=(i+rand()*.82)*Math.PI/5;
       let x=clamp(u+.004*Math.cos(t),0,w),y=clamp(v+.004*Math.sin(t),0,h);
       const reach=Math.min(w,h)*(.12+rand()**2*.62);
       for(let k=0;k<7;k++){
        const step=reach*(k===0?.012+rand()*.033:.06+rand()*.15);
        const a=clamp(x+Math.cos(t)*step,0,w),b=clamp(y+Math.sin(t)*step,0,h);
        stroke(k<2?0xb1bfbe:0x89999e,x,y,a,b,0,.00164-k*.00017);
        if(a===0||a===w||b===0||b===h)break;
        if(k===1||k===3){
         const theta=t+(rand()>.5?1:-1)*(.42+rand()*.8);
         stroke(0xa3b1b3,a,b,clamp(a+step*Math.cos(theta),0,w),clamp(b+step*Math.sin(theta),0,h),0,.00085);
        }
        x=a;y=b;t+=(rand()-.5)*.63;
       }
      }
     }
    }
   }
   mesh.count=n;mesh.visible=n>0;
   if(n){
    mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
    mesh.instanceMatrix.updateRange.count=n*16;mesh.instanceColor.updateRange.count=n*3;
   }
  }
  return {mesh,fill};
 }
 function step(pos){
  maintenance();
  // A close camera and the walker share a bounded pool. A cutaway/debug
  // camera far outside the loaded district must not reload buildings.
  const fromEye=typeof camera!=='undefined'&&camera.position.distanceToSquared(pos)<100;
  if(fromEye)pos=camera.position;
  const viewY=pos.y+(fromEye?0:1.6);
  const level=typeof QUALITY!=='undefined'?QUALITY.level:1;
  const wet=typeof climateUniforms!=='undefined'&&climateUniforms.uWetness.value>.15;
  if(!dirty&&level===lastLevel&&wet===lastWet&&eye.distanceToSquared(pos)<1)return;
  lastWet=wet;
  eye.copy(pos);dirty=false;lastLevel=level;reflectors.length=0;
  const reach=[4.5,6,9][level],panes=[];
  function consider(holder){
   if(!holder.parts||holder.h<viewY-reach||holder.y0>viewY+reach||rectDistance(holder.rect||holder,pos.x,pos.z)>reach)return;
   const inside=!!holder.bedside&&pos.z>holder.bedside.partition&&
    withinRect(holder.rect,pos.x,pos.z)&&viewY>holder.y0&&viewY<holder.h;
   for(const p of holder.parts){
    if(!p.paneKey)continue;
    const d=Math.hypot(rectDistance(p,pos.x,pos.z),Math.max(0,p.y0-viewY,viewY-p.h));
    if(d<=reach)panes.push({p,d,inside});
   }
  }
  for(const block of CONSTRUCTION.near){
   for(const g of block.lightsGlazing||[])consider(g);
   for(const s of block.structures||[])for(const l of s.levels)consider(l);
  }
  if(!fittings&&!panes.length)return;
  if(!fittings){fittings=detailBatch(1536);scene.add(fittings.mesh);}
  panes.sort((a,b)=>a.d-b.d);
  fittings.fill(panes.slice(0,[6,10,16][level]).map(r=>r.p),wet);
  if(level!==2)return;
  // Only nominate a face for the existing shared shop capture. Keep the
  // clipping plane ahead of both tracks so the second pane cannot reflect itself.
  for(const {p,d,inside} of panes){
   if(reflectors.length===6||d>6)break;
   if(p.damage?.missing||p.mat!==CONSTRUCTION.nearPane)continue;
   const a=span(p),sign=p.side==='N'||p.side==='W'?-1:1;
   const normal=new T.Vector3(a==='z'?sign:0,0,a==='x'?sign:0);
   const center=new T.Vector3((p.x0+p.x1)/2,(p.y0+p.h)/2,(p.z0+p.z1)/2);
   // At the occupied corner, nominate the room side when looking out.
   // Clip just beyond the nearer track, whichever leaf is visible.
   if(inside)normal.negate();
   if(p.paneKey.endsWith(inside?'b':'a'))center.addScaledVector(normal,.066);
   reflectors.push({center,normal,half:(p[a+'1']-p[a+'0'])/2,y0:p.y0,h:p.h});
  }
 }

 // The Workshop borrows the real aperture and the same fitting batch. Its
 // weather and staged inspection damage never touch a live building record.
 function exhibit(){
  const root=new T.Group(),unit=new T.BoxGeometry(),weather={uWetness:{value:0},uRain:{value:0},uSeconds:{value:0}};
  const glass=surface(new T.MeshStandardMaterial({color:0xa2b3ba,transparent:true,depthWrite:false}),weather);
  glass.color.convertSRGBToLinear();
  const holder={sashes:[],modified:new Map(),parts:[]};
  addGlazing(holder,{z0:0},'N',-1.4,1.4,.36,2.56,0,true,p=>holder.parts.push(p),null,
   {frame,glass});
  const sash=holder.sashes[0],panes=holder.parts.filter(p=>p.paneKey),details=detailBatch(232);
  const nodes=holder.parts.map(p=>{
   const object=new T.Mesh(unit,p.mat);
   object.name=(p.sash?'Sliding ':'Fixed ')+p.role;
   object.castShadow=p.role!=='glass';object.receiveShadow=true;object.matrixAutoUpdate=false;
   root.add(object);return object;
  });
  root.add(details.mesh);
  function finish(name,color){
   const material=new T.MeshStandardMaterial({color,roughness:.83});
   if(typeof document!=='undefined'){
    const loader=(globalThis.CityTextures?.artwork?.()??new T.TextureLoader());
    for(const [key,suffix] of [['map','d'],['normalMap','n']]){
     const texture=loader.load('tex/'+name+'_'+suffix+'.webp');
     texture.wrapS=texture.wrapT=T.RepeatWrapping;
     if(key==='map')texture.encoding=T.sRGBEncoding;
     texture.anisotropy=4;material[key]=texture;
    }
    material.normalScale.set(.52,.52);
   }
   return material;
  }
  const stucco=finish('stucco',0xf1dfc5),stone=finish('stone_light',0xc9b7a0),floor=finish('concrete',0xc1b5a3);
  function block(name,mat,a,b,y,h,i,o){
   const g=new T.BoxGeometry(b-a,h-y,o-i),{uv,position:p,normal:n}=g.attributes;
   for(let j=0;j<p.count;j++){
    const x=p.getX(j)+(a+b)/2,z=p.getZ(j)+(i+o)/2;
    uv.setXY(j,(Math.abs(n.getX(j))>.5?z:x)/1.4,(Math.abs(n.getY(j))>.5?z:p.getY(j)+(y+h)/2)/1.4);
   }
   const m=new T.Mesh(g,mat);m.name=name;
   m.position.set((a+b)/2,(y+h)/2,(i+o)/2);m.castShadow=true;m.receiveShadow=true;root.add(m);
  }
  for(const [l,r] of [[-4,-1.4],[1.4,4]])block('Rendered reveal',stucco,l,r,.28,2.56,-.107,.205);
  block('Lintel',stucco,-4,4,2.56,3.52,-.107,.205);
  block('Sill',stone,-1.4,1.4,.28,.36,-.147,.221);
  block('Stone plinth',stone,-4,4,0,.28,-.122,.205);
  block('Paving',floor,-7,7,-.15,0,-8,6);
  let state=-1,phase=0;
  const stop=index=>index===3?1:index===7||index===10?.37:index===8||index===9?.5:0;
  const raining=index=>index===4||index===5||index===9||index===10;
  function present(selected,travel){
   weather.uRain.value=weather.uWetness.value=raining(selected)?1:0;
   sash.phase=travel*travel*(3-2*travel);
   for(const p of sash.parts)moveSashPart(p,sash.phase);
   if(selected===5||selected===6)panes[0].damage={u:.64,v:1.03,missing:selected===6};
   else delete panes[0].damage;
   for(const [i,p] of holder.parts.entries()){
    nodes[i].matrix.copy(partMatrix(p));nodes[i].matrixWorldNeedsUpdate=true;
    nodes[i].visible=!p.damage?.missing;
   }
   details.fill(panes,weather.uWetness.value>0);
  }
  root.userData.advance=(dt,selected)=>{
   const target=stop(selected),stationary=state===selected&&phase===target;
   if(stationary&&!raining(selected))return false;
   weather.uSeconds.value+=dt;
   if(stationary)return true;
   phase+=clamp(target-phase,-2*dt,2*dt);
   state=selected;present(selected,phase);return true;
  };
  // Proof views draw the end stops synchronously. The running travel and wet
  // clock remain untouched, including when an interrupted export is restored.
  root.userData.beginProof=()=>({
   show:index=>present(index,stop(index)),
   restore:()=>present(state,phase)
  });
  root.userData.advance(0,0);
  return root;
 }
 const layouts={glazing:{
  title:'Coastal shop slider',size:[2.8,2.20,.15],span:4,build:exhibit,
  views:[
   ['Outside',[1.55,1.66,-3.23],[0,1.46,.08],47],
   ['Inside',[0,1.58,3.15],[0,1.46,.08],49],
   ['Pull',[-1.02,1.37,.55],[-1.335,1.306,.13],30],
   ['Open',[-.66,1.72,3.16],[0,1.44,.08],51],
   ['Rain',[.19,1.56,-1.56],[-.62,1.44,.1],47],
   ['Fracture',[-.55,1.58,-1.05],[-.68,1.47,.1],49],
   ['Missing',[.65,1.65,-3.06],[0,1.44,.08],49],
   ['Tracks',[-.96,.79,.59],[-1.23,.407,.083],35],
   ['Half open',[.2,1.43,2.04],[0,1.45,.09],54],
   ['Wet sash',[.2,1.43,2.04],[0,1.45,.09],54],
   ['Wet tracks',[-.96,.79,.59],[-1.23,.407,.083],35]
  ],proof:[0,1,3,5],lamps:[[1.75,2.74,2.4]],
  advance:(root,dt,index)=>root.userData.advance(dt,index),
  beginProof:root=>root.userData.beginProof()
 }};
 return {strike,layouts,frame,reflectors,syncProxy,bind,removeLite,surface,blocked,step,invalidate};
})();
