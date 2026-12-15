/* Local trial for the two elevated streets. Route rows, traffic and the
 * streaming grid remain owned by roads.js. Dimensions are in metres. */
globalThis.RoadReview=(()=>{
 const site=globalThis.location;
 if(!site||!['localhost','127.0.0.1','[::1]'].includes(site.hostname)||
  new URLSearchParams(site.search).get('road')!=='review')return null;

 const T=THREE,V=T.Vector3,down=new V(0,-1,0);
 const ends=[-1,1],rim=.122,slab=.46,inside=-.04,outside=.24,wall=.72;
 const at=(row,u,h=0)=>row.p.clone().addScaledVector(row.side,u).addScaledVector(down,-h);

 // On the Ridge descent above the viaduct a single chord changes
 // grade by nearly six percentage points. Keep the same spline and
 // original pier stations. Only subdivide this short vertical curve.
 function refine(data,curve,points){
  const n=points.length-1,bays=points.map((_,i)=>i);
  if(data.axis==='ns')for(let i=n-1;i>=0;i--){
   if(points[i].z<697||points[i].z>=718)continue;
   const a=i+1/3,b=i+2/3;
   points.splice(i+1,0,curve.getPointAt(a/n),curve.getPointAt(b/n));
   bays.splice(i+1,0,a,b);
  }
  return bays;
 }

 // The painted stripes cross the slab diagonal. Split on that same
 // diagonal so the two halves never disappear into a twisting bend.
 function stripe(a,b,u,v,c,xyz,indices,colors,width){
  const k=xyz.length/3,r=width/2+rim;
  const l=at(b,-r),h=at(a,r);
  const cut=d=>l.clone().lerp(h,(d+r)/(2*r));
  for(const p of [at(a,u),at(a,v),cut(u),cut(v),at(b,u),at(b,v)]){
   xyz.push(p.x,p.y+.0015,p.z);colors.push(...c);
  }
  indices.push(k,k+2,k+1,k+2,k+3,k+1,k+2,k+4,k+3,k+4,k+5,k+3);
 }

 // Both road faces extrude vertically. In particular, adjacent sections
 // have the same end constraints even where pitch AND yaw change.
 function prism(a,b,c,depth,asphalt){
  const verts=[a,b,c,...[a,b,c].map(p=>p.clone().addScaledVector(down,depth))];
  const hull=[[0,1,2],[3,5,4],[1,0,3,4],[2,1,4,5],[0,2,5,3]];
  const planes=hull.map(([i,j,k])=>new T.Plane().setFromCoplanarPoints(verts[i],verts[j],verts[k]));
  const box=new T.Box3().setFromPoints(verts),{min,max}=box;
  const center=a.clone().add(b).add(c).multiplyScalar(1/3).addScaledVector(down,depth/2);
  const r={x0:min.x,x1:max.x,z0:min.z,z1:max.z,y0:min.y,h:max.y,walkIgnore:true,
   convex:{verts,hull,planes,center}};
  if(asphalt)r.asphalt=true;
  STATIC.push(r);
  return planes;
 }
 function skin(a,b,l,r,h,depth,asphalt){
  const p=at(a,l,h),q=at(a,r,h),s=at(b,l,h),t=at(b,r,h);
  return [prism(p,s,q,depth,asphalt),prism(s,t,q,depth,asphalt)];
 }
 function support(s,q,x,z,margin){
  for(const [top,,ab,bc,ca] of s.deck){
   if([ab,bc,ca].some(p=>p.normal.x*x+p.normal.z*z+p.constant>1e-7))continue;
   const n=top.normal;
   q.height=-(top.constant+n.x*x+n.z*z)/n.y;
   return true;
  }
  // Margins are also used to reserve room for trees and lamps.
  return margin>0;
 }

 // Clip out the parts above the walker's head and below step height,
 // then test the actual sloping footprint instead of its bounding box.
 function headroom(p,r,y,body){
  if(body.y0>y+1.67||body.h<y+.18)return null;
  let polygon=body.convex.verts.slice(0,3);
  for(const [limit,sign] of [[y+.18,1],[y+1.67+slab,-1]]){
   const cut=[];
   for(let j=0;j<polygon.length;j++){
    const a=polygon[j],b=polygon[(j+1)%polygon.length];
    const da=sign*(a.y-limit),db=sign*(b.y-limit);
    if(da>=0)cut.push(a);
    if(da*db<0)cut.push(a.clone().lerp(b,da/(da-db)));
   }
   if(cut.length<3)return null;
   polygon=cut;
  }
  let closest=Infinity,nx,nz,within=true;
  for(let j=0;j<polygon.length;j++){
   const a=polygon[j],b=polygon[(j+1)%polygon.length];
   const dx=b.x-a.x,dz=b.z-a.z,ux=p.x-a.x,uz=p.z-a.z;
   const d2=dx*dx+dz*dz;
   if(d2<1e-14)continue;
   if(dx*uz-dz*ux>0)within=false;
   const t=clamp((ux*dx+uz*dz)/d2,0,1),x=ux-t*dx,z=uz-t*dz;
   const d=Math.hypot(x,z);
   if(d>=closest)continue;
   closest=d;
   nx=d?x/d:-dz/Math.sqrt(d2);
   nz=d?z/d:dx/Math.sqrt(d2);
  }
  if(!Number.isFinite(closest)||!within&&closest>=r)return null;
  if(within&&closest>0){nx=-nx;nz=-nz;}
  const amount=within?r+closest:r-closest;
  p.x+=nx*amount;p.z+=nz*amount;
  return [nx,nz];
 }

 // Project against the shared mitred rail segments, including the two
 // exposed ends. Keep the level underneath the deck traversable.
 function railContact(p,r,y){
  let best=null;
  for(const s of GRADE_ROADS.grid.get(cellKey(p.x,p.z))||[]){
   if(!s.rails)continue;
   for(const [a,b,sign] of s.rails){
    const dx=b.x-a.x,dz=b.z-a.z;
    const k=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz),0,1);
    if(Math.abs(lerp(a.y,b.y,k)-y)>.39)continue;
    const x=p.x-lerp(a.x,b.x,k),z=p.z-lerp(a.z,b.z,k),d=Math.hypot(x,z);
    const overlap=r+(outside-inside)/2-d;
    if(overlap<=0||overlap<=(best?.overlap||0))continue;
    best={nx:d?x/d:-sign*s.side.x,nz:d?z/d:-sign*s.side.z,overlap};
   }
  }
  if(!best)return null;
  p.x+=best.nx*best.overlap;p.z+=best.nz*best.overlap;
  return [best.nx,best.nz];
 }

 // A run of open or closed profiles. UV coordinates are physical
 // distances, continuous along the pour and around the chamfers.
 function sweep(mat,a,b,profile,station,closed=false){
  const n=profile.length,pos=[],uv=[],idx=[];
  const length=b.p.distanceTo(a.p);
  let v=0;
  for(let j=0;j+1<n;j++){
   const [u,h]=profile[j],[w,k]=profile[j+1],next=v+Math.hypot(w-u,k-h);
   const i=pos.length/3;
   for(const row of [a,b]){
    const t=row===a?station:station+length;
    pos.push(...at(row,u,h).toArray(),...at(row,w,k).toArray());
    uv.push(t,v,t,next);
   }
   idx.push(i,i+2,i+1,i+2,i+3,i+1);v=next;
  }
  if(closed){
   for(const row of [a,b]){
    const start=pos.length/3;
    for(const [u,h] of profile){pos.push(...at(row,u,h).toArray());uv.push(u,h);}
    for(let j=1;j+1<n-1;j++){
     if(row===a)idx.push(start,start+j,start+j+1);
     else idx.push(start,start+j+1,start+j);
    }
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();addGeo(mat,g,true);
 }
 function part(mat,p,q,w,h,d,solid=false){
  orientedRoadBox(mat,p,q,w,h,d,{road:solid,visual:true});
 }

 // Each bearing carries a seat plate, a resilient core and a cap
 // plate. Set their centre on the *actual* triangular slab soffit.
 function pier(s,m,concrete,metal,rubber,harbor){
  const side=s.side,forward=new V(-side.z,0,side.x);
  const yaw=new T.Quaternion().setFromAxisAngle(new V(0,1,0),Math.atan2(forward.x,forward.z));
  const local=(u,h,d=0)=>m.clone().addScaledVector(side,u).addScaledVector(down,h).addScaledVector(forward,d);
  const beam=(mat,u,h,d,w,height,depth,solid=false)=>part(mat,local(u,h,d),yaw,w,height,depth,solid);
  const cap=slab+.235;
  beam(concrete,0,cap+.21,0,2*s.half+.14,.42,1.36,true);
  for(const sign of ends){
   const u=sign*(s.half-.86),v=local(u,0),probe={};
   support(s,probe,v.x,v.z,0);
   const top=slab+(m.y-probe.height);
   beam(metal,u,top+.012,0,.82,.064,.93);
   beam(rubber,u,(top+cap)/2,0,.68,cap-top-.068,.71,true);
   beam(metal,u,cap-.026,0,.85,.052,.97);
  }
  const feet=harbor?[new V(m.x,0,704)]:ends.map(sign=>local(sign*(s.half-.5),0));
  for(const p of feet){
   const r=harbor?.61:.45,top=m.y-cap-.42;
   cyl(concrete,p.x,.002,p.z,r,r,top,16);
   cyl(concrete,p.x,top-.34,p.z,r+.31,r,.34,16);
   cyl(concrete,p.x,.002,p.z,r+.048,r+.048,.34,16);
   STATIC.push({x0:p.x-r,x1:p.x+r,z0:p.z-r,z1:p.z+r,h:top,radius:r});
  }
  // Keep the pipe on the inspection side of the cap. The riser joins
  // the buried drain within the existing pier footprint.
  const foot=feet[0],u=(foot.x-m.x)*side.x+(foot.z-m.z)*side.z;
  const out=harbor?(u>0?1:-1):-1,grate=out*(s.half-.156);
  const p=local(grate,0,.78),probe={};
  support(s,probe,p.x,p.z,0);
  const drop=m.y-probe.height;
  globalThis.CoastalGround?.drain(p.x,p.z);
  const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(side,s.up,
   new V().crossVectors(side,s.up)));
  const mount=p.clone();mount.y=probe.height+.002;
  part(rubber,mount,q,.212,.007,.59);
  for(let k=-3;k<=3;k++)part(metal,mount.clone().addScaledVector(new V().crossVectors(side,s.up),k*.081),q,.215,.01,.029);
  const pipe=local(u,0,.78);
  cyl(metal,p.x,m.y-.82,p.z,.068,.068,.82-drop,10);
  beam(metal,(grate+u)/2,.82,.78,Math.abs(grate-u)+.12,.13,.13);
  cyl(metal,pipe.x,.002,pipe.z,.065,.065,m.y-.78,10);
  for(let y=.55;y<m.y-1;y+=1.48){
   cyl(metal,pipe.x,y,pipe.z,.082,.082,.053,10);
   beam(metal,u,m.y-y-.026,.55,.086,.054,.48);
  }
  STATIC.push({x0:pipe.x-.07,x1:pipe.x+.07,z0:pipe.z-.07,z1:pipe.z+.07,h:m.y-.78,radius:.07});
 }

 function railTop(a,b,u,t,metal,start,end,post){
  const profile=[];
  for(let j=0;j<=8;j++){
   const v=j*Math.PI/4;
   profile.push([u+.056*Math.sin(v),wall+.215+.056*Math.cos(v)]);
  }
  sweep(metal,a,b,profile,t,start||end);
  const l=at(a,u,wall+.215),r=at(b,u,wall+.215);
  const q=new T.Quaternion().setFromUnitVectors(new V(0,0,1),r.clone().sub(l).normalize());
  orientedRoadBox(metal,l.clone().lerp(r,.5),q,.10,.10,l.distanceTo(r),{road:true,visual:false});
  if(!post)return;
  for(const k of start?[.06,.94]:[.94]){
   const p=l.clone().lerp(r,k);
   part(metal,p.clone().addScaledVector(down,.112),q,.077,.216,.079);
   part(metal,p.clone().addScaledVector(down,.202),q,.169,.036,.21);
  }
 }

 function build(rows,bays,data,concrete,metal,markers){
  const harbor=data.axis==='ew';
  const rubber=new T.MeshStandardMaterial({color:lin(0x373733),roughness:.94});
  const supports=harbor?[27,47,57,77,97,117,127]:[19,30,37,47];
  let station=0;
  const half=data.width/2,guard=i=>i>=0&&i+1<rows.length&&(rows[i].p.y+rows[i+1].p.y)*.5>.55;
  return (s,i,m,q)=>{
   const a=rows[i],b=rows[i+1],t=station;
   station+=a.p.distanceTo(b.p);
   s.deck=skin(a,b,-half-rim,half+rim,0,slab,true);
   const edge=half+outside;
   sweep(concrete,a,b,[[half+rim,0],[edge,0],[edge,-slab+.045],[edge-.045,-slab],
    [-edge+.045,-slab],[-edge,-slab+.045],[-edge,0],[-half-rim,0]],t);
   if(!s.hasRails)return;
   const bay=bays[i],seat=supports.includes(bay);
   if(seat){
    pier(s,m,concrete,metal,rubber,harbor);
    // Expansion seal over the cap. Steel angles protect both lips.
    part(rubber,m,q,2*half-.1,.009,.093);
    const tangent=new V().crossVectors(s.side,s.up);
    for(const sign of ends)part(metal,m.clone().addScaledVector(tangent,sign*.061),q,2*half-.1,.009,.032);
   }
   s.rails=[];
   const start=!guard(i-1),end=!guard(i+1);
   for(const sign of ends){
    const l=half+inside,r=half+outside,u=sign*(l+r)/2;
    skin(a,b,sign===1?l:-r,sign===1?r:-l,wall,wall+.01,false);
    s.rails.push([at(a,u),at(b,u),sign]);
    const cross=[[l,0],[l,wall-.035],[l+.035,wall],[r-.026,wall],[r,wall-.026],[r,0],[l,0]];
    if(sign<0)cross.reverse();
    sweep(concrete,a,b,cross.map(([x,h])=>[sign*x,h]),t,start||end);
    railTop(a,b,u,t,metal,start,end,Number.isInteger(bays[i+1]));
    if(bay%2===0&&!start){
     const yaw=new T.Quaternion().setFromAxisAngle(new V(0,1,0),Math.atan2(-a.side.z,a.side.x));
     part(rubber,at(a,u,wall/2),yaw,outside-inside+.005,wall-.056,.022);
    }
    if(bay%5===0||start||end){
     const o=at({p:m,side:s.side},sign*(l-.02),.52);
     part(metal,o,q,.045,.112,.22);
     part(markers,o.clone().addScaledVector(s.side,-sign*.027),q,.012,.064,.163);
    }
   }
  };
 }
 // Keep the ordinary suspension ray for sloping surfaces and objects.
 // Near a raised sidewalk, also test the rolling tread against the top
 // polygons of the streamed concrete prisms. No visual or LOD inputs.
 const Kerb=(()=>{
  const C=CANNON,A=C.Vec3,query=new C.AABB(),bodies=[],cache=new WeakMap();
  const axis=new A(),forward=new A(),normal=new A(),point=new A(),velocity=new A();
  const nearby=[],pending=[],best={};
  let current;
  // Sidewalk slabs are static, world-aligned boxes or vertical extrusions.
  // Keep the original winding (upward normals) for the half-plane tests.
  function slabs(b){
   let faces=cache.get(b);
   if(faces)return faces;
   faces=[];
   for(const [i,shape] of b.shapes.entries()){
    if(!shape.collisionResponse||b.shapeOrientations[i].w!==1)continue;
    const p=b.position.vadd(b.shapeOffsets[i]),h=shape.halfExtents;
    let top,vertices;
    if(h){
     top=p.y+h.y;
     if(top<.12||top>.18||p.y-h.y>.01)continue;
     vertices=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([x,z])=>({x:p.x+x*h.x,z:p.z+z*h.z}));
    }else if(shape.type===C.Shape.types.CONVEXPOLYHEDRON&&shape.faceNormals[0].y>.999999){
     top=p.y+shape.vertices[shape.faces[0][0]].y;
     if(top<.12||top>.18||!shape.vertices.some(v=>p.y+v.y<=.01))continue;
     vertices=shape.faces[0].map(j=>shape.vertices[j].vadd(p));
    }else continue;
    const edges=vertices.map((a,j)=>{
     const v=vertices[(j+1)%vertices.length];
     return {x:a.x,z:a.z,nx:v.z-a.z,nz:a.x-v.x};
    });
    const xs=vertices.map(v=>v.x),zs=vertices.map(v=>v.z);
    faces.push({b,shape,top,edges,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)});
   }
   cache.set(b,faces);return faces;
  }
  function gather(v){
   current=v;
   bodies.length=nearby.length=0;
   const p=v.chassisBody.position;
   if(p.y>1.45||p.y<0)return;
   const r=Math.hypot(v.spec.wb,v.spec.W/2)+v.spec.wr+1;
   query.lowerBound.set(p.x-r,.118,p.z-r);query.upperBound.set(p.x+r,.182,p.z+r);
   v.world.broadphase.aabbQuery(v.world,query,bodies);
   for(const b of bodies)if(b.type===C.Body.STATIC&&b.collisionResponse&&b.material===PH.mat.concrete&&b.quaternion.w===1)
    for(const f of slabs(b))if(f.x1>=p.x-r&&f.x0<=p.x+r&&f.z1>=p.z-r&&f.z0<=p.z+r)nearby.push(f);
  }

  // In a ring's plane a level top is y = height + slope*z, with y
  // down the strut and z along the tread. Clip to the polygon, then
  // minimize y - sqrt(radius² - z²) on the remaining interval.
  function ring(face,p,d,a,r){
   const x=p.x+a*axis.x,z=p.z+a*axis.z;
   const height=(face.top-p.y-a*axis.y)/d.y,slope=-forward.y/d.y;
   const u=x+height*d.x,v=z+height*d.z;
   const dx=forward.x+slope*d.x,dz=forward.z+slope*d.z;
   let lo=-r,hi=r;
   for(const e of face.edges){
    const offset=(u-e.x)*e.nx+(v-e.z)*e.nz,rate=dx*e.nx+dz*e.nz;
    if(rate>1e-10)lo=Math.max(lo,-offset/rate);
    else if(rate< -1e-10)hi=Math.min(hi,-offset/rate);
    else if(offset<0)return;
    if(lo>hi)return;
   }
   const t=clamp(-slope*r/Math.sqrt(1+slope*slope),lo,hi);
   const span=Math.sqrt(Math.max(0,r*r-t*t)),length=height+slope*t-span;
   if(length>=best.length||span<.15*r)return;
   best.length=length;best.face=face;
   point.set(u+t*dx,face.top,v+t*dz);
   if(t>lo&&t<hi)normal.set(0,1,0);
   else{d.scale(-span/r,normal);normal.addScaledVector(-t/r,forward,normal);}
  }
  // At the end of the Coupe's travel the .393 m arch and .345 m
  // tread leave 48 mm above a loaded wheel. The estimated progressive
  // stop engages after 11 mm. Resist only the projected closing speed.
  const arm=new A(),moment=new A(),delta=new A(),future=new A();
  function stop(v,w,limit){
   if(best.length>=limit)return;
   const body=v.chassisBody;
   body.getVelocityAtWorldPoint(point,velocity);
   const closing=-velocity.dot(normal);
   if(closing<=0)return;
   const excess=(limit-best.length)*-normal.dot(w.directionWorld)/PHYS_DT;
   point.vsub(body.position,arm);arm.cross(normal,moment);
   body.invInertiaWorld.vmult(moment,delta);
   const mass=1/(body.invMass+moment.dot(delta));
   // When the same lip spans both wheels, divide the axle impulse.
   // Allow one tread block of misalignment at a polygon seam.
   const pair=v.wheelInfos[v.wheelInfos.indexOf(w)^1].chassisConnectionPointWorld;
   const p=w.chassisConnectionPointWorld,x=point.x+pair.x-p.x,z=point.z+pair.z-p.z;
   const shared=nearby.some(f=>Math.abs(f.top-best.face.top)<.002&&f.edges.every(e=>
    (x-e.x)*e.nx+(z-e.z)*e.nz>=-.04*Math.hypot(e.nx,e.nz)));
   normal.scale(Math.min(closing,excess)*mass*(shared?.5:1),delta);
   body.applyImpulse(delta,arm);
  }
  function envelope(p,d,candidates,r,a,rest){
   best.length=rest;best.face=null;
   for(const f of candidates){
    ring(f,p,d,0,r);
    ring(f,p,d,a*.61,r);
    ring(f,p,d,-a*.61,r);
    ring(f,p,d,a,r-.002);
    ring(f,p,d,-a,r-.002);
   }
  }
  function support(v,w,candidates,apply){
   const p=w.chassisConnectionPointWorld,d=w.directionWorld,hit=w.raycastResult;
   if(d.y>-.9||hit.body&&(hit.body.type!==C.Body.STATIC||hit.hitPointWorld.y>.185))return;
   axis.set(Math.sin(w.steering),0,Math.cos(w.steering));
   v.chassisBody.vectorToWorldFrame(axis,axis);d.cross(axis,forward);
   const r=w.radius,a=v.spec.type==='sport'?.077:(v.spec.tyreWidth||.65*r)*.32;
   if(apply&&v.spec.type==='sport'){
    const limit=w.suspensionRestLength-9.81/(4*w.suspensionStiffness)-.011;
    p.addScaledVector(limit,d,future);
    v.chassisBody.getVelocityAtWorldPoint(future,velocity);
    p.addScaledVector(PHYS_DT,velocity,future);
    envelope(future,d,candidates,r,a,w.suspensionRestLength);
    stop(v,w,limit);
   }
   envelope(p,d,candidates,r,a,w.suspensionRestLength);
   if(!best.face)return;
   if(hit.body&&hit.hitNormalWorld.y>.5&&hit.shape!==best.face.shape&&
      hit.distance-r<best.length-1e-5)return;
   const {shape,b}=best.face;
   w.suspensionLength=Math.max(w.suspensionRestLength-w.maxSuspensionTravel,best.length);
   w.isInContact=true;
   hit.set(p,point,normal,point,shape,b,best.length+r);hit.hasHit=true;
   const inv=1/Math.max(.35,-d.dot(normal));
   v.chassisBody.getVelocityAtWorldPoint(point,velocity);
   w.suspensionRelativeVelocity=normal.dot(velocity)*inv;
   w.clippedInvContactDotSuspension=inv;
   return hit.distance;
  }
  function cast(v,w){
   if(current!==v||v.wheelInfos[0]===w)gather(v);
   if(!nearby.length)return;
   const p=w.chassisConnectionPointWorld;
   const reach=w.radius+.65+Math.min(.5,v.chassisBody.velocity.length()*PHYS_DT);
   let faces;
   for(const f of nearby){
    if(p.x<f.x0-reach||p.x>f.x1+reach||p.z<f.z0-reach||p.z>f.z1+reach)continue;
    (faces??=[]).push(f);
   }
   if(!faces)return;
   // The lower plane is also a candidate as the last shoulder rolls
   // off the edge, including a landing between two suspension rays.
   const floor=PH.ground;
   if(floor?.world===v.world&&(!w.raycastResult.body||w.raycastResult.body===floor||
      faces.some(f=>f.shape===w.raycastResult.shape)))
    faces.push({top:floor.position.y,b:floor,shape:floor.shapes[0],edges:[]});
   const depth=support(v,w,faces,true),lower=w.raycastResult.body;
   const landing=!lower||lower!==floor&&lower.material===PH.mat.ground&&w.suspensionRelativeVelocity<-.12;
   pending.push({v,w,faces,loaded:depth!=null,landing});
   return depth;
  }
  function finish(){
   for(const {v,w,faces,loaded,landing} of pending){
    // A wheel coming down off the lip can reach a sloped carriageway
    // between ticks. Refresh that lower ray before comparing supports.
    if(landing){
     C.RaycastVehicle.prototype.castRay.call(v,w);
     support(v,w,faces);
     continue;
    }
    const contact=w.isInContact;
    v.updateWheelTransformWorld(w);
    if(support(v,w,faces)!=null)continue;
    // Only recast through the world when leaving a supporting edge.
    if(loaded)C.RaycastVehicle.prototype.castRay.call(v,w);
    else w.isInContact=contact;
   }
   pending.length=bodies.length=nearby.length=0;current=null;
  }
  return {cast,finish};
 })();
 return {Kerb,refine,build,stripe,support,railContact,headroom};
})();
