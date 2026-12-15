/* Local construction trial. The street owns the routes and playable
 * boundary. Moving hulls never move the pile-supported deck. */
globalThis.QuayReview=(()=>{
 const site=globalThis.location;
 if(!site||!['localhost','127.0.0.1','[::1]'].includes(site.hostname)||
    (!globalThis.CompactCity&&new URLSearchParams(site.search).get('quay')!=='review'))return null;
 const T=THREE,V=T.Vector3,fleet=[],sides=[-1,1],water={},point=new V();
 const oceanFrames=HARBOR.boats.map(()=>new T.Vector4()),normal=new V();
 const spacing=.336,mean=-.34;
 let landing=null;
 // Four pressure stations measure an average and two free-surface grades.
 // On builds predating the mesh sampler use the sheltered swell expression
 // from coast.js. This analytic fallback does not include triangle filtering.
 function height(x,z,t,w){
  if(globalThis.CoastalSea)return CoastalSea.sample(x,z,t,w,water).y;
  const {sin,hypot}=Math,u=w.windX+.001,v=w.windZ+.001;
  const breeze=sin((x*u+z*v)*.34/Math.max(.00001,hypot(u,v))-t*1.03);
  const rise=clamp(.43+.084*(w.gust??hypot(u,v)),.43,2.2)*(
   sin(x*.76+t*1.63+sin(z*.082+x*.033)*.86)*.13+
   sin(x*.38+z*.14+t*1.14)*.094+sin(x*.24-z*.17+t*.83)*.063+breeze*.046);
  const f=clamp((x-W-72)/71,0,1);
  return mean+.30*rise+f*f*(3-2*f)*(.04+.70*rise);
 }
 function cleatPoints(a,end,hardware){
  const {b,edge}=a,r=a.at(end<0?-.327:.281);
  const post=new V(b.x+end*b.length*.435,.46,edge-b.side*.06);
  for(let x=HARBOR.docks[b.dock].x0+2;x<HARBOR.docks[b.dock].x1;x+=6.5){
   if(Math.abs(post.x-x)<.41)post.x=x+end*.42;
  }
  QuayCraft.cleat(landing.fixed,post.x,post.y,post.z);
  STATIC.push({x0:post.x-.185,x1:post.x+.185,z0:post.z-.048,z1:post.z+.048,y0:.46,h:.58});
  const dock=QuayCraft.lead(landing.fixed,post,-end,b.side,.106);
  const seat=new V(r.x,r.y+.01,-b.side*(r.w-.12));
  const local=QuayCraft.lead(hardware,seat,end,-b.side,.192);
  const rest=dock.distanceTo(local.clone().add(a.origin))+.027;
  return {dock,local,rest,current:new V(),slack:0};
 }
 // Twin mooring warps. Both fairlead centres remain vertices of each span.
 function warps(a,hardware){
  const g=new T.BufferGeometry(),indices=[],n=6,steps=9;
  a.lines=sides.map(end=>cleatPoints(a,end,hardware));
  const circle=Array.from({length:n},(_,i)=>[.016*Math.cos(i*2*Math.PI/n),.016*Math.sin(i*2*Math.PI/n)]);
  const positions=new T.BufferAttribute(new Float32Array(n*steps*2*3),3).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',positions);
  for(let k=0;k<2;k++)for(let i=0;i<steps-1;i++)for(let j=0;j<n;j++){
   const next=(j+1)%n,base=(k*steps+i)*n;
   indices.push(base+j,base+next,base+j+n,base+next,base+next+n,base+j+n);
  }
  g.setIndex(indices);
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:lin(0xada081),roughness:.86,side:T.DoubleSide}));
  mesh.name='Head and stern warps';mesh.frustumCulled=false;mesh.castShadow=true;
  landing.root.add(mesh);
  a.warps=mesh;
  a.updateLines=()=>{
   for(const [k,l] of a.lines.entries()){
    const {dock,local,current,rest}=l;
    current.copy(local).applyQuaternion(a.root.quaternion).add(a.root.position);
    const release=a.trip?.release||0;
    if(release)current.lerp(dock,release);
    const d=current.distanceTo(dock);
    l.slack=rest*(1-release)-d;
    if(!mesh.visible)continue;
    const dx=current.x-dock.x,dz=current.z-dock.z,h=Math.hypot(dx,dz),dy=current.y-dock.y;
    // Match the length of the drawn parabola to the slack after each
    // pressure step, including a steep lead to a rising or falling hull.
    let sag=Math.sqrt(Math.max(0,.375*d*l.slack));
    for(let pass=0;pass<2&&sag>0;pass++){
     let length=0;
     for(let i=1;i<steps;i++){
      const slope=dy-4*sag*(1-(2*i-1)/(steps-1));
      length+=Math.sqrt(h*h+slope*slope)/(steps-1);
     }
     sag*=Math.sqrt(l.slack/Math.max(1e-10,length-d));
    }
    for(let i=0;i<steps;i++){
     const t=i/(steps-1);
     point.lerpVectors(dock,current,t);point.y-=4*sag*t*(1-t);
     const slope=dy-4*sag*(1-2*t),span=Math.hypot(h,slope);
     for(let j=0;j<n;j++){
      const [r,v]=circle[j],lean=v*slope/span;
      positions.setXYZ((k*steps+i)*n+j,point.x-(r*dz+lean*dx)/h,
       point.y+v*h/span,point.z+(r*dx-lean*dz)/h);
     }
    }
   }
   if(mesh.visible){positions.needsUpdate=true;g.computeVertexNormals();}
  };
 }
 function hang(a,u,ring){
  const r=a.at(u),side=-a.b.side,group=new T.Group();
  const f=new QuayCraft.Batch(group,'Moulded fender'),dia=.316;
  group.name='Compression fender';a.root.add(group);
  f.beam(0xdbd6bd,[0,-.26,0],[0,.19,0],dia/2,undefined,12);
  for(const s of sides){
   const y=s<0?-.26:.19;
   f.beam(0xd6d1bd,[0,y,0],[0,y+.105*s,0],dia/2,undefined,12,.074);
   f.beam(0x495662,[0,y+.10*s,0],[0,y+.147*s,0],.066);
  }
  f.finish();
  const link=new T.Mesh(new T.CylinderGeometry(.012,.012,1,6),new T.MeshStandardMaterial({color:lin(0x95846b)}));
  link.name='Fender lanyard';a.root.add(link);
  const eye=new V(r.x,r.y+.109,side*(r.w+.006));
  ring.box(0x485357,r.x,r.y+.022,side*(r.w-.032),.104,.024,.113,QuayCraft.alloy);
  ring.beam(0x787d78,[r.x,r.y+.025,eye.z],[r.x,r.y+.071,eye.z],.025,QuayCraft.alloy);
  ring.add(0x787d78,new T.TorusGeometry(.046,.011,5,10).translate(...eye.toArray()),QuayCraft.alloy);
  ring.beam(0x85755e,[r.x,eye.y,eye.z-side*.049],[r.x,eye.y,eye.z],.038,QuayCraft.alloy);
  // Seat the top shoulder against the actual flare below the rub rail.
  // The hanging barrel stays plumb as the hull rolls across the fixed edge.
  const shoulder=.235;
  const fixed=new V(r.x,shoulder,side*a.topsideWidth(r.x,shoulder)),axis=new V(0,1,0);
  return {group,fixed,eye,link,diameter:dia,compression:0,
   pose(gap){
    const depth=clamp(gap,.188,dia);
    this.compression=dia-depth;
    group.quaternion.copy(a.root.quaternion).invert();
    if(a.trip)group.quaternion.multiply(a.trip.heading);
    group.position.set(0,-.19,side*depth*.5).applyQuaternion(group.quaternion).add(fixed);
    group.scale.z=depth/dia;
    point.set(0,.337,0).applyQuaternion(group.quaternion).add(group.position);
    link.position.lerpVectors(point,eye,.5);
    normal.subVectors(eye,point);link.scale.y=normal.length();
    link.quaternion.setFromUnitVectors(axis,normal.normalize());
   }};
 }
 function hullBody(a){
  const body=new CANNON.Body({mass:0,type:CANNON.Body.KINEMATIC,material:PH.mat.concrete,
   collisionFilterGroup:PHYS_GROUP.world,allowSleep:false});
  const box=(x,y,z,w,h,d)=>body.addShape(new CANNON.Box(new CV(w*.5,h*.5,d*.5)),new CV(x,y,z));
  const faces=[[0,1,2,3],[4,7,6,5],[0,3,7,4],[1,5,6,2],[0,4,5,1],[3,2,6,7]];
  for(let i=0;i<a.stations.length-1;i+=3){
   const left=a.stations[i],right=a.stations[i+3];
   const cx=(left.x+right.x)*.5;
   // Each trapezoid is centred locally so Cannon's face orientation check
   // remains meaningful. A separate lower taper follows the rounded chine.
   for(const lower of [true,false]){
    const lo=lower?-1.11:-.52,hi=lower?-.52:(left.y+right.y)/2+.01;
    const cy=(lo+hi)*.5,vertices=[];
    for(const top of [false,true]){
     const y=(top?hi:lo)-cy,k=lower?(top?.88:.026):(top?1:.88);
     for(const [r,s] of [[left,-1],[right,-1],[right,1],[left,1]])vertices.push(new CV(r.x-cx,y,s*k*r.w));
    }
    body.addShape(new CANNON.ConvexPolyhedron({vertices,faces}),new CV(cx,cy,0));
   }
  }
  const c=a.cabin;
  if(c){
   const center=(c.end+c.start)/2,span=c.end-c.start,h=c.roof-c.floor;
   if(a.b.type==='sail'){
    box(center,c.floor+h/2,0,span,h,c.w*1.78);
    box(.57,4.3,0,.144,6.57,.144);box(-1.49,2.321,0,3.96,.384,.25);
   }else{
    box(center,c.roof+.062,0,span+.51,.145,c.w*2+.32);
    box(c.end-.055,c.floor+h/2,0,.11,h,c.w*2);
    for(const s of sides){
     box(center,c.floor+h/2,s*(c.w-.045),span,h,.09);
     box(c.start+.044,c.floor+h/2,s*(c.w+.356)/2,.088,h,c.w-.356);
    }
    box(a.at(-.317).x,.49,0,1.56,.14,1.26);
   }
  }else{
   box(.912,.868,0,.69,.863,1.32);box(-a.b.length*.5-.176,.49,0,.592,1.04,.556);
   if(a.pilot){
    const {seat}=a.pilot;
    box(seat.x,seat.y-.058,0,.51,.116,.56);
    box(seat.x-.248,seat.y+.222,0,.094,.49,.56);
    for(const side of sides)box(side>0?-2.96:-1.62,.645,side*.772,1.37,.405,.425);
   }
  }
  for(const f of a.fenders){
   f.index=body.shapes.length;box(f.fixed.x,.045,f.fixed.z,.28,.61,f.diameter);
  }
  body.position.copy(a.root.position);body.quaternion.copy(a.root.quaternion);
  PH.w.addBody(body);return body;
 }
 function prepare(b,i){
  const dock=HARBOR.docks[b.dock],edge=b.side<0?dock.z0:dock.z1;
  const a=QuayCraft.vessel(b);
  a.origin=new V(b.x,0,edge+b.side*(b.beam*.5+spacing));
  a.edge=edge;a.root.position.copy(a.origin);a.uniform=oceanFrames[i];
  const hardware=new QuayCraft.Batch(a.root,'Fairleads, made-fast ends and fender eyes');
  a.fenders=[hang(a,-.236,hardware),hang(a,.14,hardware)];
  a.state={heave:0,roll:0,pitch:0,yaw:0,along:0,across:0};
  a.velocity={...a.state};
  // Artistic displacement estimates (kg), not surveyed vessel data.
  a.mass={fishing:9500,launch:2450,sail:4480,work:6630}[b.type];
  warps(a,hardware);hardware.finish();landing.root.add(a.root);
  pose(a);return a;
 }
 function pose(a){
  const {root,origin,state:s,b,uniform,trip}=a;
  const angle=s.yaw+(trip?.yaw||0);
  root.position.set(origin.x+s.along+(trip?.x||0),s.heave,origin.z+s.across+(trip?.z||0));
  root.rotation.set(s.roll,angle,s.pitch,'YXZ');
  uniform.set(root.position.x,root.position.z,Math.cos(angle),Math.sin(angle));
  if(trip)trip.heading.setFromAxisAngle(THREE.Object3D.DefaultUp,angle);
  a.clearance=Infinity;
  for(const f of a.fenders){
   point.copy(f.fixed).applyQuaternion(root.quaternion).add(root.position);
   const alongside=!trip?.free||point.x<HARBOR.docks[b.dock].x1&&uniform.z>.8;
   const gap=alongside?b.side*(point.z-a.edge)/(trip?uniform.z:1):Infinity;
   f.pose(gap);a.clearance=Math.min(a.clearance,gap);
  }
  if(!trip?.free)a.updateLines();
 }
 function integrate(a,dt,t,w){
  const {b,root,state:s,velocity:v,trip}=a;
  const mass=a.mass+(trip?.load||0);
  const x=root.position.x,z=root.position.z,u=b.length*.27,k=b.beam*.358;
  // Rotate sample positions with a departing launch. The estimated waterplane
  // is 70% of its length × beam, with an extra draft for its actual rider.
  const cos=trip?Math.cos(trip.yaw):1,sin=trip?Math.sin(trip.yaw):0;
  const front=height(x+u*cos,z-u*sin,t,w),back=height(x-u*cos,z+u*sin,t,w);
  const south=height(x+k*sin,z+k*cos,t,w),north=height(x-k*sin,z-k*cos,t,w);
  const heave=(front+back+south+north)*.25-mean-(trip?.load||0)/(1025*.7*b.length*b.beam);
  const windX=w.windX*Math.abs(w.windX),windZ=w.windZ*Math.abs(w.windZ);
  // Damped heave, roll and pitch about static displacement. In plane,
  // pressure on the exposed profile works against slack lines and rubber.
  const exposure=b.type==='launch'?.82:b.type==='sail'?1.04:1.36;
  let fx=.6*windX*b.beam*exposure,fz=.6*windZ*b.length*exposure;
  let torque=-fz*.057*b.length;
  if(!trip?.free)for(const l of a.lines){
   if(l.slack>=0)continue;
   const dx=l.dock.x-l.current.x,dz=l.dock.z-l.current.z;
   const pull=Math.min(.23,-l.slack)*54000/(l.rest-l.slack);
   fx+=pull*dx;fz+=pull*dz;
   torque+=pull*((l.current.z-z)*dx-(l.current.x-x)*dz);
  }
  for(const f of a.fenders){
   const push=b.side*f.compression*39000;
   fz+=push;torque-=f.fixed.x*push;
  }
  const move=(key,target,freq,limit,external=0)=>{
   const value=s[key],speed=v[key];
   v[key]=speed+dt*(external+freq*freq*(target-value)-1.58*freq*speed);
   const next=value+dt*v[key];
   s[key]=clamp(next,-limit,limit);
   if(next!==s[key])v[key]=0;
  };
  move('heave',heave,5.9,.30);
  move('pitch',(front-back)/(2*u)+(trip?.trim||0),4.6,.067);
  move('roll',(north-south)/(2*k)-windZ*.000038+(trip?.bank||0),3.9,.067);
  if(trip?.free)fx=fz=torque=0;
  move('along',0,.89,.213,fx/mass);
  move('across',0,1.13,.088,fz/mass);
  move('yaw',0,1.17,.016,torque/(mass*(b.length*b.length+b.beam*b.beam)/12));
  pose(a);
  const body=a.body;
  // Cannon advances kinematic translation after solving. Match the drawn
  // target at the end of this tick, including a surface velocity for impacts.
  body.velocity.set((root.position.x-body.position.x)/dt,(root.position.y-body.position.y)/dt,(root.position.z-body.position.z)/dt);
  body.quaternion.copy(root.quaternion);body.aabbNeedsUpdate=true;
  for(const f of a.fenders){
   body.shapeOffsets[f.index].copy(f.group.position);
   body.shapeOrientations[f.index].copy(f.group.quaternion);
   // Match the squeeze seen by loose objects. Skip sub-millimetre
   // changes to avoid rebuilding a convex shape on every small ripple.
   const box=body.shapes[f.index],half=(f.diameter-f.compression)*.5;
   if(Math.abs(half-box.halfExtents.z)>.001){
    box.halfExtents.z=half;
    box.updateConvexPolyhedronRepresentation();box.updateBoundingSphereRadius();
   }
  }
 }
 function step(dt,t){
  if(!landing)return;
  const at=typeof camera!=='undefined'?camera.position:player.pos;
  const distance=Math.hypot(at.x-W-83,at.z-HARBOR.centerZ);
  landing.root.visible=distance<305;
  landing.detail.visible=distance<(QUALITY.level===0?21:44);
  QuayCraft.rain.value=weather.wetness??weather.rain??0;
  landing.step(dt);
  if(!landing.root.visible)return;
  for(const a of fleet){
   if(!a.body||a.body.world!==PH.w)a.body=hullBody(a);
   if(a.trip)globalThis.CoastTransit.advance(a.trip,dt);
   const atBoat=a.trip?a.root.position:a.origin;
   const distance=Math.hypot(at.x-atBoat.x,at.z-atBoat.z);
   a.detail.visible=distance<(QUALITY.level===0?16:33);
   a.warps.visible=distance<84&&!(a.trip?.release>.995);
   integrate(a,dt,t,weather);
   if(a.trip)globalThis.CoastTransit.wake(a.trip,dt);
  }
 }
 // Keep the existing top board registrations and unbroken physical edge.
 // The splice gaps belong to the cap timber and are narrower than a sole.
 function edge(x0,x1,z0,z1){
  const along=x1-x0>z1-z0,lo=along?x0:z0,hi=along?x1:z1;
  const count=Math.ceil((hi-lo)/3.35);
  for(let j=0;j<count;j++){
   const a=lo+(hi-lo)*j/count,b=lo+(hi-lo)*(j+1)/count;
   plainBox(j%5===2?MAT.planks:MAT.wood,along?a+.003:x0,along?b-.003:x1,.25,.46,
    along?z0:a+.003,along?z1:b-.003,{uvm:1.23});
  }
  landing.edges.push({along,lo,hi,x:(x0+x1)*.5,z:(z0+z1)*.5,count});
 }
 function piles(dock){
  const {x0,x1,z0,z1}=dock;
  const {fixed,fine}=landing;
  const bottom=HARBOR.basin.bed;
  for(let x=x0+2;x<x1;x+=6.5){
   plainBox(MAT.wood,x-.113,x+.113,-.245,-.095,z0,z1,{uvm:1.16});
   STATIC.push({x0:x-.113,x1:x+.113,y0:-.245,h:-.095,z0,z1,walkIgnore:true});
   for(const z of [z0+.14,z1-.14]){
    const top=.663+.037*Math.sin(x*7.16+z);
    cyl(MAT.wood,x,bottom,z,.13,.16,top-bottom,12);
    STATIC.push({x0:x-.145,x1:x+.145,z0:z-.145,z1:z+.145,y0:bottom,h:top,radius:.145});
    fixed.beam(0x3b4640,[x,bottom,z],[x,-.17+.042*Math.cos(x+z),z],.163,undefined,12,.149);
    fixed.beam(0x3e4340,[x,top-.105,z],[x,top-.046,z],.139,QuayCraft.alloy,12);
    fine.beam(0x9c9483,[x,top,z],[x,top+.015,z],.132,undefined,12,.118);
    for(const side of sides)fine.beam(0xb6b4a9,[x+.129*side,top-.071,z],[x+.145*side,top-.071,z],.017,QuayCraft.alloy,6);
   }
  }
  for(const z of [z0+.14,z0+1,z0+2,z0+3,z1-.14]){
   plainBox(MAT.wood,x0,x1,-.095,.03,z-.071,z+.071,{uvm:1.83});
   STATIC.push({x0,x1,y0:-.095,h:.03,z0:z-.071,z1:z+.071,walkIgnore:true});
  }
 }
 function begin(){
  const root=new T.Group(),detail=new T.Group();
  root.name='South Shore · private berths';detail.name='Dock hardware';
  root.add(detail);scene.add(root);
  landing={root,detail,edges:[],fixed:new QuayCraft.Batch(root,'Fixed piles and cleats'),
   fine:new QuayCraft.Batch(detail,'Splice plates, bolts and seals')};
 }
 function fasteners({along,lo,hi,x,z,count}){
  const {fine}=landing,m=QuayCraft.alloy;
  for(let j=1;j<count;j++){
   const c=lo+(hi-lo)*j/count;
   const ax=along?c:x,az=along?z:c;
   fine.box(0x65675e,ax,.357,az,along?.274:.134,.14,along?.134:.274,m);
   for(const sign of sides){
    const dx=along?.087*sign:0,dz=along?0:.087*sign;
    fine.beam(0xb8b6a4,[ax+dx-(along?0:.079),.357,az+dz-(along?.079:0)],
     [ax+dx+(along?0:.079),.357,az+dz+(along?.079:0)],.021,m,6);
    fine.beam(0x55514a,[ax+dx,.46,az+dz],[ax+dx,.465,az+dz],.014,m,6);
   }
  }
 }
 function label(root,x,y,z,text,angle,w,h){
  const slot=atlasSlot((ctx,width,height)=>{
   ctx.fillStyle='#ebe3c9';ctx.fillRect(0,0,width,height);
   ctx.fillStyle='#1c393e';ctx.font='bold 69px Arial';ctx.textAlign='center';
   ctx.fillText(text,width*.5,height*.71,width-32);
  });
  const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,slot.u0+uv.getX(i)*(slot.u1-slot.u0),slot.v0+uv.getY(i)*(slot.v1-slot.v0));
  const tag=new T.Mesh(g,ATLAS.mat);tag.name=text;tag.position.set(x,y,z);tag.rotation.y=angle;root.add(tag);
 }
 // Dawn delivery at the first berth. Two marked, strapped tubs travel as
 // one 41 kg load. Rebuild just the four wheel contacts when the prop streams.
 function trolley(){
  const root=new T.Group(),kit=new QuayCraft.Batch(root,'Cold store transfer'),metal=QuayCraft.alloy;
  const x=HARBOR.docks[0].x0+5.27,y=HARBOR.docks[0].y,z=HARBOR.docks[0].z1-.966;
  const wheels=[],casters=[],radius=.091;
  root.name='Harbor Supply · landing trolley';root.position.set(x,y,z);
  kit.box(0x245556,0,.237,0,1.39,.072,.694);
  kit.box(0x253035,0,.278,0,1.37,.012,.678);
  for(const s of sides){
   for(const end of sides){
    const cx=end*.527,cz=s*.26;
    const wheel=new T.Group();wheel.position.set(cx,radius,cz);wheel.name='Wheel';root.add(wheel);
    wheels.push(wheel);
    const hub=new QuayCraft.Batch(wheel,'Axle and tread');
    hub.beam(0x202324,[0,0,-.035],[0,0,.035],radius,undefined,32);
    hub.beam(0x9da39c,[0,0,-.041],[0,0,.041],.055,metal);
    for(const sign of sides)hub.box(0x303b39,.037,0,.042*sign,.018,.012,.007);
    hub.finish();
    // The yoke turns on its kingpin. The axle bolt stays with the yoke.
    const fork=new T.Group(),yoke=new QuayCraft.Batch(fork,'Swivel yoke');
    fork.position.copy(wheel.position);root.add(fork);
    kit.box(0x313c39,cx,.198,cz,.142,.008,.142);
    kit.beam(0x687975,[cx,.188,cz],[cx,.196,cz],.064,metal,12);
    yoke.beam(0x536260,[0,0,-.063],[0,0,.063],.019,metal,6);
    for(const sign of sides){
     yoke.box(0x7a837c,0,.044,sign*.05,.055,.118,.013,metal);
     yoke.beam(0x7a837c,[0,0,sign*.044],[0,0,sign*.057],.027,metal,12);
     for(const end of sides)kit.beam(0x90968e,[cx+.054*end,.187,cz+.054*sign],
      [cx+.054*end,.195,cz+.054*sign],.009,metal,6);
    }
    yoke.finish();
    casters.push({wheel,fork});
   }
   const x=s*.318,c=s>0?0xbac4b5:0xdcd9c3;
   kit.box(c,x,.314,0,.594,.06,.554);
   for(const d of sides){
    for(const h of [.361,.44,.519,.598,.675]){
     kit.box(c,x,h,d*.265,.597,.043,.031);
     kit.box(c,x+d*.283,h,0,.031,.043,.536);
    }
    for(let i=-3;i<=3;i++){
     kit.box(c,x+.088*i,.504,d*.265,.023,.315,.031);
     kit.box(c,x+.283*d,.504,.081*i,.031,.315,.022);
    }
    kit.box(c,x,.694,d*.271,.622,.04,.044);
    kit.box(c,x+d*.291,.694,0,.04,.04,.565);
    kit.box(0x2c5351,x,.502,d*.287,.328,.096,.013);
    label(root,x,.502,d*.296,s<0?'HARBOR SUPPLY  /  A1':'HARBOR SUPPLY  /  A2',d<0?Math.PI:0,.303,.074);
    kit.box(0x333838,x+d*.196,.723,0,.033,.018,.623);
    for(const v of sides){
     kit.box(0x333838,x+d*.196,.49,v*.309,.033,.463,.016);
     kit.box(0x77796d,x+d*.196,.43,v*.318,.048,.056,.01,metal);
     kit.box(0x2c3333,x+d*.196,.43,v*.325,.031,.03,.006);
    }
   }
   kit.box(0xcdccb4,x,.682,0,.543,.052,.501);
   kit.beam(0x989b92,[-.645,.255,s*.27],[-.756,.976,s*.27],.024,metal);
  }
  kit.beam(0x232e2e,[-.756,.976,-.29],[-.756,.976,.29],.033);
  kit.box(0x3f524f,-.739,.84,0,.036,.142,.527);
  label(root,-.759,.84,0,'ICE   •   05–08',-Math.PI/2,.496,.114);
  kit.finish();scene.add(root);
  registerLooseFixture(root,'landing-trolley',x,y,z,0,[1.39,.84,.694],41);
  const row=PROPS.list.at(-1);
  let active=null,tyre=null,world=null;
  const start=new CV(),end=new CV(),delta=new CV();
  // Use solved travel at each axle, including turns and contact impulses.
  // The small centre-pivot casters can roll either way. Choose the shorter
  // steering turn so reversing doesn't flip each fork by half a revolution.
  function roll(){
   const b=row.body;
   if(!b||b!==active||b.sleepState===CANNON.Body.SLEEPING)return;
   for(const {wheel,fork,index} of casters){
    const offset=b.shapeOffsets[index];
    b.previousQuaternion.vmult(offset,start);start.vadd(b.previousPosition,start);
    b.pointToWorldFrame(offset,end);
    const supported=HARBOR.docks.some(d=>end.x>=d.x0&&end.x<=d.x1&&end.z>=d.z0&&end.z<=d.z1&&
     Math.abs(end.y-radius-d.y)<.004)||world.contacts.some(c=>
      (c.si===b.shapes[index]||c.sj===b.shapes[index])&&Math.abs(c.ni.y)>.85);
    if(!supported)continue;
    end.vsub(start,delta);b.vectorToLocalFrame(delta,delta);
    const distance=Math.hypot(delta.x,delta.z);
    if(distance<.000002)continue;
    const old=fork.rotation.y,angle=Math.atan2(-delta.z,delta.x)-old;
    const sign=Math.cos(angle)<0?-1:1;
    // Allow a little scrub when first pushed across the axle. Without a
    // steering travel limit, solver chatter can spin the yoke at rest.
    const limit=distance/.006;
    const yaw=old+clamp(Math.atan2(sign*Math.sin(angle),sign*Math.cos(angle)),-limit,limit);
    const travel=delta.x*Math.cos(yaw)-delta.z*Math.sin(yaw);
    fork.rotation.y=yaw;
    wheel.rotation.set(0,yaw,wheel.rotation.z-travel/radius,'YXZ');
    b.shapeOrientations[index].setFromEuler(Math.PI/2,yaw,0,'YXZ');
   }
  }
  function step(dt){
   const b=row.body;
   if(!b)return;
   if(active!==b){
    active=b;
    if(world!==PH.w){
     world?.removeEventListener('postStep',roll);
     world=PH.w;world.addEventListener('postStep',roll);
     tyre=new CANNON.Material('quay wheels');
     PH.w.addContactMaterial(new CANNON.ContactMaterial(tyre,PH.mat.concrete,{friction:.000018,restitution:.012}));
    }
    b.material=tyre;b.sleepSpeedLimit=.035;
    b.removeShape(b.shapes[0]);
    const box=(x,y,z,w,h,d)=>b.addShape(new CANNON.Box(new CV(w/2,h/2,d/2)),new CV(x,y-.42,z));
    box(0,.238,0,1.39,.076,.694);box(-.705,.626,0,.098,.753,.575);
    for(const s of sides)box(s*.318,.506,0,.621,.444,.586);
    for(const caster of casters){
     const p=caster.wheel.position;
     caster.index=b.shapes.length;
     const axis=new CANNON.Quaternion().setFromEuler(Math.PI/2,caster.fork.rotation.y,0,'YXZ');
     b.addShape(new CANNON.Cylinder(radius,radius,.07,16),new CV(p.x,p.y-.42,p.z),axis);
    }
    b.aabbNeedsUpdate=true;
   }
   if(b.sleepState===CANNON.Body.SLEEPING)return;
   // Small rolling resistance on timber, identical across and along the boards.
   const v=b.velocity,speed=Math.hypot(v.x,v.z);
   const drag=Math.max(0,Math.exp(-dt*.64)-.12*dt/Math.max(.00001,speed));
   v.x*=drag;v.z*=drag;b.angularVelocity.y*=Math.exp(-dt*1.8);
  }
  return {step,row,wheels};
 }
 function finish(){
  for(const edge of landing.edges)fasteners(edge);
  for(const [i,b] of HARBOR.boats.entries())fleet.push(prepare(b,i));
  globalThis.CoastTransit?.fitLanding(landing);
  landing.fixed.finish();landing.fine.finish();
  Object.assign(landing,trolley());
 }
 // Smooth local contact shadow on the displaced water itself. Do not add
 // another sea plane, alter the lighting path, or disturb the bottle wake.
 function waterContact(sh){
  sh.uniforms.quayFrame={value:oceanFrames};
  const fields=HARBOR.boats.map((b,i)=>`{
   vec4 q=quayFrame[${i}];vec2 delta=p-q.xy;
   float u=dot(delta,vec2(q.z,-q.w))/${b.length.toFixed(3)};
   float z=abs(dot(delta,q.wz));
   float f=max(0.,(u-.15)/.35),a=max(0.,(-u-.09)/.41);
   float beam=${(.465*b.beam).toFixed(4)}*(1.-.978*pow(f,1.79)-${b.type==='sail'?'.397':'.218'}*pow(a,2.64));
   float gap=max((abs(u)-.5)*${b.length.toFixed(3)},z-beam);
   occlusion=max(occlusion,1.-smoothstep(-.03,.58,gap));
  }`).join('\n');
  const travel=globalThis.CoastTransit?25:0;
  sh.fragmentShader='uniform vec4 quayFrame[4];\n'+sh.fragmentShader.replace(
   'float sunTrail=',`if(p.y>${HARBOR.quay.z0-1-travel}.&&p.y<${HARBOR.quay.z1+1}.&&p.x>${W+61}.&&p.x<${W+101+travel}.){
     float occlusion=0.;
     ${fields}
     gl_FragColor.rgb*=1.-.48*occlusion;
    }
    float sunTrail=`);
  globalThis.CoastTransit?.waterContact(sh);
 }
 return {begin,edge,piles,finish,step,waterContact,fleet,get landing(){return landing;}};
})();
