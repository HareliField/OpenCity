/* Short errands in the local coastal grid. The cast, pedestrian sweeps,
 * crossing signals, animation mixer and bag grip all remain city-owned.
 * Routes are visits, not new biographies or additional actor instances. */
globalThis.CompactNeighbors=(()=>{
 if(!globalThis.CompactCity)return null;
 const errands=new WeakMap(),views=new WeakMap(),pauses=new WeakMap();
 const half=Math.PI/2;
 let started=false,nextCheck=0,lastFocus;
 const mark=(x,z,wait=0,yaw=0)=>({x,z,wait,yaw});
 const road=(x,offset)=>mark(x,LanternLane.center(x)+offset);
 const home=n=>LanternLane.homes.find(h=>h.number===n);
 const post=(n,wait)=>{
  const h=home(n);
  // Stand clear of the path and face the box on the latch post.
  return {...mark(h.gate-h.s*.36,h.fenceZ-h.s*.73,wait,(h.s<0?Math.PI:0)-.66),read:true};
 };
 function visit(n,wait){
  const h=home(n),x=h.gate;
  // A 1.02 m door can open while someone is waiting on the path.
  // Shallow front courts have no room for a caller past the posts.
  const yaw=h.s>0?0:Math.PI;
  return [road(x,1.35*h.s),mark(x,h.front-1.66*h.s,wait,yaw),road(x,1.36*h.s)];
 }
 function errandsForLane(){
  return [
   // Across from the service pole, past the parked car, up the path
   // to No. 12. Leave on the clear side of the car for Union Avenue.
   {from:road(232.23,-1.03),bag:true,pace:.97,dir:-1,
    path:[road(223,-1.16),road(219.4,.78),...visit(12,8.5),road(209,1.21),road(202.27,.67)]},
   {from:post(14,3.7),pace:.91,dir:1,
    path:[road(home(14).gate,1.35),road(229,.68),...visit(13,6.1),
     road(232,-1.2),road(236,-1.05),road(245.9,-.86)]},
   {from:road(220.43,1.39),pace:1,dir:-1,
    path:[road(226.9,1.28),road(232.7,1.38),post(16,4.25),road(239,1.29),road(245.93,.6)]},
   {from:road(172.68,-1.16),pace:.93,dir:1,
    path:[road(158.7,-1.22),...visit(3,5.8),road(144.6,-1.08),road(138.15,-.88)]}
  ];
 }
 // The civic square has four diagonal walks, a round fountain of radius
 // 4.47 m and benches 10 m out on the axes. Keep to its paved ring.
 function parkWalk(){
  return {from:mark(276,300),pace:.96,dir:-1,path:[
   mark(283.5,292.5),mark(287.7,294.33,3.35,Math.PI),mark(292.55,292.5),mark(306.7,306.7),mark(309,309)
  ]};
 }
 // The broad through walks are in the middle of their parcels. They are
 // not part of the pavement perimeter. Enter and rejoin at real corners
 // of the public frontage, with a pause to read a shop's display.
 const passages=[
  // parcel, centre x/z, north-south, travel sign, start, pause, glance
  [5,3,352,224,true,-1,11,5,1], [5,3,352,224,true,1,-14,-6,-1],
  [3,2,224,159.6,false,-1,5,-4,-1], [3,3,225.8,224,true,1,-11,-4,1],
  [3,2,224,182.2,false,1,-7,9,-1],
  [3,1,224,96,true,-1,13,1,-1], [2,1,160,96,false,1,-12,3,1],
  [3,4,224,288,false,1,-9,-1,-1], [4,1,288,96,false,-1,10,0,1],
  [3,2,224,182.2,false,-1,15.8,4,1], [3,2,224,159.6,false,1,-13,-6,1],
  [3,3,225.8,224,true,-1,6,-6,-1]
 ];
 function wantsPassages(){
  return !!globalThis.CompactFronts&&!globalThis.LanternLane&&weather.hour>=6&&weather.hour<22;
 }
 function crossingVisit(id,enter=false){
  const [i,j,x,z,vertical,dir,at,stop,side]=passages[id];
  const point=(u,v=.57*side)=>vertical?mark(x+v,z+u):mark(x+u,z+v);
  const from=point(enter?-21.91*dir:at);
  const pause=point(stop,side*(id===4||id===9?.41:1.01));
  // Give the visitor on the opposite side longer to read the display.
  // The two flows should not leave their passage at the same moment.
  const linger=id===1||id===10||id===11;
  Object.assign(pause,{read:true,wait:(linger?8.2:3.2)+id%3*1.3,yaw:vertical?side*half:side>0?0:Math.PI});
  const path=[];
  if(enter)path.push(point(-12*dir));
  path.push(pause,point(stop+.48*dir));
  if((13*dir-stop)*dir>4)path.push(point(13*dir));
  path.push(point(21.92*dir));
  return {from,path,dir,pace:linger?.815:.87+.045*(id%4),passage:id,parcel:blocks[i*N+j]};
 }
 // Visitors arrive after the morning restock. 20:00 is the end of
 // browsing traffic only, not a change to the market's trading rules.
 function shoppers(){
  return !!globalThis.QuayMarket&&weather.hour>=5&&weather.hour<20;
 }
 function marketTrip(i,enter){
  const goods=(x,z,wait,yaw)=>({...mark(x,z,wait,yaw),read:true});
  const fish=goods(419.92,414.91,5.7,Math.PI-.39),fruit=goods(422.08,417.09,7.1,-.35);
  const roll=goods(430.76,409.02,5.95,-half-.57);
  const west=mark(414.65,415.49),back=mark(414.73,416.55);
  // Keep the centre of the east passage free. Turn toward the stall
  // from one side of the aisle, away from the three payment positions.
  const routes=[
   [mark(425.52,415.48),fish,west,goods(409.9,415.16,6.3,Math.PI+.35),
    back,fruit,mark(429.75,416.52),roll],
   [mark(413.5,416.51),goods(416.23,416.9,6.9,-.3),fruit,
    mark(427.6,416.56),mark(433.9,416.74)],
   [mark(432.1,411.26),roll,mark(431.43,415.51),fish,west,back,mark(423.67,416.56)],
   [goods(408.56,416.84,8.3,.4),goods(414.32,417.01,6.2,-.4),
    goods(411.38,415.09,6.65,Math.PI+.21),goods(406.87,415.36,8.2,Math.PI-.2),
    goods(410.07,416.78,7.9,-.41),goods(416.18,416.94,5.7,.23),fruit,
    goods(426.18,416.79,7.6,.38),mark(433.88,416.61)]
  ];
  const path=routes[i];
  const from=enter?mark(437.9,415.46):path.shift();
  if(enter&&(i===1||i===3))path.unshift(mark(427,415.38),mark(415,415.37));
  path.push(mark(438.05,i===0?411.72:417.25));
  return {market:i,from,path,pace:[.88,.94,.99,.89][i],dir:i===0?-1:1};
 }
 // Use one of the existing pavement slots per shop. At the cart the
 // reader stands beyond the south end, clear of the purchase point at
 // (245.553,342.12). The grocer and diner both face south, two blocks
 // apart. The market by the harbour is a separate place.
 const visits=[
  {name:'books',i:3,j:5,entry:mark(246.32,350.9),dir:1,pace:.93},
  {name:'fruit',i:6,j:4,entry:mark(409.79,309.97),dir:-1,pace:.89},
  {name:'diner',i:4,j:6,entry:mark(281.83,437.72),dir:-1,pace:.92}
 ];
 function trading(shop){
  if(globalThis.LanternLane)return false;
  const h=weather.hour;
  if(shop.name==='books')return !!globalThis.VerveCommons&&h>=7&&h<21&&
    (globalThis.VerveCommons.booksLeft?.()??1)>0;
  return !!globalThis.BayVerandas&&(shop.name==='diner'||h>=7&&h<20);
 }
 function outing(shop,enter){
  const look=(x,z,wait,yaw,tilt,scan,reach)=>({
   ...mark(x,z,wait,yaw),read:true,tilt,scan,reach
  });
  let path;
  if(shop.name==='books'){
   path=[look(245.217,343.175,8.75,-2.449,.48,.21,[244.901,1.093,342.745]),
    mark(246.31,344.84),mark(246.02,350.7)];
  }else if(shop.name==='fruit'){
   // Follow the line of crates, compare two, then step back onto the walk.
   path=[look(412.97,307.89,3.86,Math.PI+.37,.314,-.39),
    mark(414.94,307.995),look(416.96,307.74,6.84,Math.PI-.19,.397,.238,[417.188,1.273,307.172]),
    mark(419.06,308.48),mark(423.051,309.87)];
  }else{
   // Look at the cup by the middle stool, then turn to the booths
   // through the glass. Join the sidewalk before the next doorway.
   path=[look(286.812,436.06,4.36,Math.PI+.27,.252,-.48),mark(289.91,436.22),
    look(293.44,435.22,6.88,Math.PI+.38,.062,-.61),mark(295.43,437.48),mark(301.76,437.97)];
  }
  const from=enter?shop.entry:path.shift();
  return {shop,from,path,pace:shop.pace,dir:shop.dir,parcel:blocks[shop.i*N+shop.j]};
 }
 function assign(p,path,pace,market,passage,shop){
  errands.set(p.c,{path,pace,market,passage,shop,next:0,speed:pace,stale:0,best:Infinity});
  if(shop)shop.next=time+11+Math.abs(p.cash%4);
  p.retryPlacementAt=time+2;
  p.pavement=null;
 }
 // The stock walk leaves the elbows quite far out on some jackets.
 // Trim just the lateral component, preserving phase and forward swing.
 // PavementPose restores the same bones before the next mixer sample.
 const load={width:.311,elbow:.08};
 function pose(p,bones,keep){
  const c=p.c,job=errands.get(c);
  if(!job||c.talk||c.residentTake||dist2(p.pos,player.pos)>21)return;
  const root=c.root,side=new V3(1,0,0).applyQuaternion(root.quaternion);
  const q=job.path[job.next];
  const still=q?.wait&&(!job.speed||q.read&&Math.hypot(q.x-p.pos.x,q.z-p.pos.z)<.35);
  if(still){
   const t=(q.until??time+q.wait)-time;
   const weight=Math.min(1,t*1.85,.45+(q.wait-t)*2);
   // Lower the gaze to the letter slit / goods, then look up before
   // turning back. Leave the player's conversation and any takes alone.
   function incline(b,angle){
    if(!b)return;
    const inv=b.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
    keep(b);
    b.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(
     side.clone().applyQuaternion(inv),angle*weight));
    b.updateWorldMatrix(false,true);
   }
   incline(bones?.spine_03||c.bones.Spine2,q.reach?.164:q.read?.094:.032);
   incline(bones?.head||c.bones.Head,(q.tilt??(q.read?.31:.105))+.038*Math.sin(t*2.2));
  }
  function relax(arm,joint){
   if(!arm||!joint)return;
   const dir=joint.getWorldPosition(new V3()).sub(arm.getWorldPosition(new V3())).normalize();
   const lateral=dir.dot(side);
   if(Math.abs(lateral)<.16)return;
   dir.addScaledVector(side,.76*(.16*Math.sign(lateral)-lateral));
   keep(arm);pointBone(arm,joint,dir);
  }
  relax(bones?.upperarm_l||c.bones.LeftArm,bones?.lowerarm_l||c.bones.LeftForeArm);
  if(!p.bag)relax(bones?.upperarm_r||c.bones.RightArm,bones?.lowerarm_r||c.bones.RightForeArm);
  if(still&&q.reach&&!p.bag&&q.until&&Math.hypot(q.x-p.pos.x,q.z-p.pos.z)<.19){
   const {smoothstep}=THREE.MathUtils;
   const age=q.wait-(q.until-time);
   const weight=smoothstep(age,1.47,2.55)*(1-smoothstep(age,3.44,4.59));
   if(weight>0)inspectGoods(c,bones,q.reach,weight,keep);
  }
  return load;
 }
 // Lift the wrist clear of the lip before reaching in. The actor looks
 // without taking stock. Restore the underlying animation on the next tick.
 function inspectGoods(c,bones,point,weight,keep){
  const arm=bones?.upperarm_r||c.bones.RightArm,elbow=bones?.lowerarm_r||c.bones.RightForeArm;
  const wrist=bones?.hand_r||c.bones.RightHand,tip=bones?.middle_01_r||c.bones.RightKnuckle;
  if(!arm||!elbow||!wrist)return;
  const forward=new V3(0,0,1).applyQuaternion(c.root.quaternion);
  const pole=new V3(-.63,-.67,-.33).applyQuaternion(c.root.quaternion);
  const target=wrist.getWorldPosition(new V3()).lerp(new V3(...point),weight);
  target.y+=.171*Math.sin(Math.PI*weight);
  keep(arm);keep(elbow);keep(wrist);
  reachDriverLimb(arm,elbow,wrist,target,pole);
  if(tip)pointBone(wrist,tip,forward.setY(-.31),weight);
 }
 function free(pos,r,actor){
  return !peds.some(q=>q!==actor&&!q.dead&&dist2(q.pos,pos)<1.4)&&
   !cars.some(c=>bodyInsideCar(c,pos,r))&&!collideWorld(pos,r);
 }
 function setOut(p,trip,reuse=false){
  const {from,path,dir,pace,bag}=trip;
  const at=new V3(from.x,groundY(from.x,from.z),from.z);
  if(dist2(at,player.pos)<1.45||!free(at,bag?.51:.39,p))return;
  if(reuse){
   // Release the previous identity just as a normal curb arrival would.
   // Never let one resident appear to cross the city in a single step.
   const block=trip.parcel||blocks[6*N+6];
   placePed(p,block,false,{t:perimT(perim(block),at.x,at.z),visible:false});
  }
  p.pos.copy(at);
  attachPed(p);p.dir=dir;p.c.talk=0;p.pavementLook=0;
  if(bag&&!p.bag)givePedestrianBag(p);
  p.c.yaw=from.wait?from.yaw:Math.atan2(path[0].x-at.x,path[0].z-at.z);
  p.c.root.position.copy(at);
  const distance=dist2(at,player.pos);
  show(p.c,shadows(p,distance),distance<84,distance);
  assign(p,from.wait?[from,...path]:path,pace,trip.market,trip.passage,trip.shop);
  // The paused controller and the first ordinary frame see the same
  // striding poses and load in the hand without advancing city time.
  updChar(p.c,from.wait?0:p.spd*pace,0,p.c.root.visible);
  if(p.c.root.visible)globalThis.PavementPose?.apply(p);
  return true;
 }
 function marketCount(){
  return globalThis.LanternLane?2:weather.hour>=7&&weather.hour<19?4:3;
 }
 function start(){
  if(started||!peds.length)return;
  started=true;lastFocus=player.pos.clone();
  const trips=[];
  if(globalThis.LanternLane?.homes.length===16)trips.push(...errandsForLane());
  if(blocks[4*N+4]?.park)trips.push(parkWalk());
  if(shoppers())for(let i=0;i<marketCount();i++)trips.push(marketTrip(i,false));
  for(const shop of visits)if(trading(shop))trips.push(outing(shop,false));
  if(wantsPassages())for(let i=0;i<passages.length;i++)trips.push(crossingVisit(i));
  const used=new Set(),pool=peds.slice();
  for(const trip of trips){
   // Prefer someone already on this block. Avoid identical temporary
   // outfits in the opening view while the fitted cast is streaming.
   if(trip.market===0||trip.passage===0)used.clear();
   const penalty=trip.shop?0:trip.market!==undefined?600:31;
   const rank=p=>dist2(p.pos,trip.from)+(used.has(p.c.name)?penalty:0)+(p.bag&&!trip.bag?32:0);
   pool.sort((a,b)=>rank(a)-rank(b));
   const p=pool.shift();if(!p)break;
   used.add(p.c.name);setOut(p,trip);
  }
  for(const p of peds)shadows(p,dist2(player.pos,p.pos));
 }
 // A glance through a shop window. Keep the actor where the sidewalk
 // planner brought them, leave the actual entrance and crossing clear.
 const windows=[
  [246,340,-half],[246,353,-half],[246,363,-half],
  [266,341,half],[266,354,half],[266,369,half],
  [347,138,0],[343,374,Math.PI],[303,438,Math.PI],
  [246,172,-half],[234,182,Math.PI],[265,168,half],[215,201,0],
  [356,246,Math.PI],[334,202,0],[246,93,-half],[278,119,Math.PI],
  [430,310,Math.PI],[426,330,0],[436,394,0]
 ];
 function browse(p){
  if(time<(pauses.get(p.c)||0)||p.cross||p.c.talk||p.c.residentTake)return;
  const {x,z}=p.pos;
  for(const [a,b,yaw] of windows){
   if(Math.abs(a-x)>1.1||Math.abs(b-z)>1.1)continue;
   pauses.set(p.c,time+87);
   if(Math.abs(x*Math.sin(yaw)+z*Math.cos(yaw)-a*Math.sin(yaw)-b*Math.cos(yaw))>.9||
      peds.some(q=>q!==p&&dist2(q.pos,p.pos)<2.25))return;
   assign(p,[mark(x,z,2.1+.14*(p.cash%18),yaw)],1);
   return;
  }
 }
 function target(p,dt){
  if(p.cross)return;
  if(!errands.has(p.c))browse(p);
  const job=errands.get(p.c);
  if(!job)return;
  const {x,z}=p.pos;
  while(job.next<job.path.length){
   const q=job.path[job.next],d=Math.hypot(q.x-x,q.z-z);
   if(d>24)break; // e.g. a driver ejection or an interrupted outing
   if(d<job.best-.1){job.best=d;job.stale=0;}
   job.stale+=dt;
   // Don't insist on the precise mark if someone is standing on it.
   if(job.shop&&q.wait&&!trading(job.shop)){job.next++;continue;}
   if(d<(q.wait?(job.shop?.116:.21):.57)||job.stale>2.8&&d<1.55||q.until){
    if(q.wait){
     if(!q.until){q.until=time+q.wait;job.speed=0;}
     if(time<q.until){
      const next=job.path[job.next+1];
      const age=q.wait-(q.until-time);
      const scan=q.scan?q.scan*THREE.MathUtils.smoothstep(age,1.04,1.92)*
       Math.cos(Math.max(0,age-3.52)*1.29):0;
      const turn=next&&q.until-time<.52?Math.atan2(next.x-x,next.z-z):q.yaw+scan;
      p.c.yaw=lerpA(p.c.yaw,turn,1-Math.exp(-5*dt));
      q.pace=0;return q;
     }
    }
    job.next++;job.stale=0;job.best=Infinity;
    continue;
   }
   if(job.stale>4.5){
    // A doorway can stay completely occupied. Pass up the visit and
    // take the next point on the return path instead of walking at a wall.
    job.next++;job.stale=0;job.best=Infinity;
    continue;
   }
   job.speed=Math.min(job.pace,job.speed+2.6*dt,q.wait?Math.max(.32,d*1.46):1);
   q.distance=d;q.pace=job.speed;return q;
  }
  errands.delete(p.c);pauses.set(p.c,time+32);
  p.pavement=null;attachPed(p);
 }
 // Shadow cost follows the body, including the original character below
 // a streamed fit. ResidentRig inherits its castShadow on subsequent swaps.
 function shadows(p,d){
  const c=p.c,on=!LOWSHADOW&&d<19;
  let v=views.get(c);
  if(!v){v={next:0};views.set(c,v);}
  if(v.shadow!==on){
   v.shadow=on;
   c.root.traverse(o=>{if(o.isSkinnedMesh)o.castShadow=on;});
  }
  return v;
 }
 function show(c,v,on,d){
  const root=c.root;
  // Three r128 updates every bone of a hidden scene child. Detach only
  // its distant render root. Actor, rig, contacts and lease remain intact.
  if(!on&&d>34&&root.parent===scene&&!c.body){
   scene.remove(root);v.detached=true;
  }else if(v.detached&&(on||d<=34||c.body)){
   if(!root.parent)scene.add(root);
   v.detached=false;
  }
  return root.visible=on;
 }
 function visible(p,d){
  // Defer the 240 m recycler while this small district schedules its
  // own off-screen arrivals. Leave interrupted and injured actors alone.
  if(!p.dead&&(p.mode==='walk'||p.mode==='stand'))p.retryPlacementAt=time+2;
  const root=p.c.root,v=shadows(p,d);
  if(d<=8||p.c.residentPriority||p.c.talk||p.c.body)return show(p.c,v,true,d);
  if(d>84)return show(p.c,v,false,d);
  // A jump updates the simulation before it moves the camera. Cull against
  // the previous view only while it still describes the rider's position.
  if(d<35&&dist2(camera.position,player.pos)>42){
   v.next=0;return show(p.c,v,true,d);
  }
  // Distant pedestrians still navigate and wait for signals. Don't
  // run a full skeleton through a row of buildings or behind the eye.
  if(time>=v.next||Math.abs(v.distance-d)>3){
   v.next=time+(d<35?.083:d<54?.16:.27);v.distance=d;
   return show(p.c,v,personInView(p.pos.x,p.pos.y,p.pos.z),d);
  }
  return root.visible;
 }
 // Recycle only out of sight, using the usual identity and street lease
 // rules. Pavement.seed can search four metres each way around a fixture.
 function arrive(far,b,t){
  const r=perim(b),[x,z]=perimPos(r,t),y=groundY(x,z);
  if(!far||dist2(player.pos,{x,z})<16||!free(new V3(x,y,z),.55,far))return false;
  for(const offset of [-5,-2.5,0,2.5,5]){
   const [a,c]=perimPos(r,t+offset);
   if(personInView(a,y,c))return false;
  }
  placePed(far,b,false,{t,visible:false});
  const distance=dist2(far.pos,player.pos);
  show(far.c,shadows(far,distance),false,distance);
  return true;
 }
 function available(p){
  return !p.dead&&!p.cross&&p.mode==='walk'&&!p.c.residentPriority&&!p.c.residentTake&&
   !errands.has(p.c)&&!streetPedReserved(p)&&!LAW.recognition.has(p.personId);
 }
 // At most one shopper at each stop. A passer can turn in directly.
 // When the frontage is in view the next visitor has to walk up the
 // pavement first. Use the same hidden slot as the market and passages.
 function shopArrival(pos,far,jump){
  for(const shop of visits){
   if(!trading(shop)||time<(shop.next||0)||
      peds.some(p=>!p.dead&&errands.get(p.c)?.shop===shop))continue;
   const trip=outing(shop,true),entry=trip.from;
   let p=peds.find(q=>!q.bag&&dist2(q.pos,entry)<1.83&&time>(pauses.get(q.c)||0)&&available(q));
   if(!p){
    if(!far)continue;
    const local=dist2(pos,entry)<84;
    if(jump||!local){
     const visit=outing(shop,false),q=visit.from;
     if(!personInView(q.x,.15,q.z)&&setOut(far,visit,true))return true;
    }
    if(!local)continue;
    // Start well before the shop and away from the checkout. This can
    // be held if that end of the block is visible or already occupied.
    const r=perim(trip.parcel),t=perimT(r,entry.x,entry.z);
    // The reader approaches from the south and returns that way to
    // leave the other end of the cart free for the customer.
    const start=shop.name==='books'?t+11:t-11*trip.dir;
    if(!arrive(far,trip.parcel,start))continue;
    trip.path.unshift(entry);p=far;
   }
   p.dir=trip.dir;assign(p,trip.path,trip.pace,undefined,undefined,shop);
   return true;
  }
  return false;
 }
 let nextLane=18;
 function laneArrival(pos,far){
  if(time<nextLane||!globalThis.LanternLane?.homes.length)return false;
  const i=pos.x>192?3:2,mid=i*CELL+32;
  if(Math.hypot(pos.x-mid,pos.z-288)>72)return false;
  const count=peds.filter(p=>!p.dead&&Math.abs(p.pos.x-mid)<23&&Math.abs(p.pos.z-288)<6).length;
  if(count>=(i===3?2:1))return false;
  const block=blocks[i*N+4],r=perim(block);
  for(const flank of [1,-1]){
   const x=flank>0?r.x1:r.x0,z=LanternLane.center(x);
   let p=peds.find(q=>available(q)&&time>(pauses.get(q.c)||0)&&Math.hypot(q.pos.x-x,q.pos.z-z)<1.6);
   if(!p){
    for(const offset of [0,-13,13])if(arrive(far,block,perimT(r,x,z+offset))){p=far;break;}
   }
   if(!p)continue;
   const path=[mark(x,z)];
   // Scuff marks lead around the occupied north shoulder. Use different
   // passing sides elsewhere, preserving space for a bike between them.
   for(let dx=16;dx>=-16;dx-=8){
    const u=mid+flank*dx;
    path.push(road(u,i===3&&u<217?.94:-flank*1.07));
   }
   path.push(road(mid-flank*22,.48));
   assign(p,path,1);
   nextLane=time+12;
   return true;
  }
  return false;
 }
 function marketArrival(pos,far,jump){
  if(!shoppers())return false;
  const active=new Set();
  let passer;
  for(const p of peds){
   if(p.dead)continue;
   const job=errands.get(p.c);
   if(job?.market!==undefined)active.add(job.market);
   if(p.pos.x>437&&p.pos.x<439.5&&Math.abs(p.pos.z-416)<1.25&&
      time>(pauses.get(p.c)||0)&&available(p))passer=p;
  }
  const target=marketCount();
  if(active.size>=target)return false;
  const id=[2,0,3,1].find(i=>i<target&&!active.has(i));
  // Maintain shoppers during the approach from other districts. While
  // the hall is watched, visitors must come through the open east gable.
  const remote=Math.hypot(pos.x-418,pos.z-416)>94;
  if(far&&!globalThis.LanternLane&&(remote||jump)){
   const trip=marketTrip(id,false),q=trip.from;
   if(!personInView(q.x,.15,q.z)&&setOut(far,trip,true))return true;
  }
  if(remote)return false;
  if(!passer){
   const block=blocks[6*N+6],r=perim(block);
   for(const z of [416,402,430])if(arrive(far,block,perimT(r,438,z))){passer=far;break;}
   if(!passer)return false;
  }
  const trip=marketTrip(id,true);
  trip.path.unshift(trip.from);
  passer.dir=trip.dir;
  assign(passer,trip.path,trip.pace,trip.market);
  return true;
 }
 let nextPassage=0;
 function passageArrival(pos,far,jump){
  if(!wantsPassages())return false;
  const busy=new Set();
  for(const p of peds){
   const id=errands.get(p.c)?.passage;
   if(!p.dead&&id!==undefined)busy.add(id);
  }
  if(busy.size>=passages.length)return false;
  for(let k=0;k<passages.length;k++){
   const id=(k+nextPassage)%passages.length;
   if(busy.has(id))continue;
   const trip=crossingVisit(id,true),{x,z}=trip.from;
   const local=peds.find(q=>available(q)&&dist2(q.pos,trip.from)<1.63);
   if(local){
    local.dir=trip.dir;
    assign(local,trip.path,trip.pace,undefined,id);
   }else{
    if(!far)continue;
    if((jump||dist2(pos,trip.from)>94)&&!personInView(x,.15,z)){
     if(!setOut(far,trip,true))continue;
    }else{
     if(!arrive(far,trip.parcel,perimT(perim(trip.parcel),x,z)))continue;
     far.dir=trip.dir;
     assign(far,[trip.from,...trip.path],trip.pace,undefined,id);
    }
   }
   nextPassage=(id+1)%passages.length;
   return true;
  }
  return false;
 }
 function tick(dt,person){
  if(!started)return;
  const pos=person.car?.pos||person.pos;
  const travel=dist2(pos,lastFocus),jump=travel>60;
  if(time<nextCheck&&!jump)return;
  nextCheck=time+1.05;
  const moved=travel>=9;
  if(jump)lastFocus.copy(pos);
  // Keep action clustered around the walk without adding more actors.
  // Reuse a distant, unseen background slot only after leaving its block.
  let far=null,range=108,near=0;
  for(const p of peds){
   if(p.dead)continue;
   const d=dist2(p.pos,pos);
   if(d<58)near++;
   if(p.streetHome||d<=range||p.bag||!available(p)||p.c.root.visible)continue;
   far=p;range=d;
  }
  if(far&&personInView(far.pos.x,far.pos.y,far.pos.z))far=null;
  if(marketArrival(pos,far,jump)||laneArrival(pos,far)||shopArrival(pos,far,jump)||
     passageArrival(pos,far,jump)||!moved)return;
  if(near>=5||!far){lastFocus.copy(pos);return;}
  const options=[];
  for(const b of blocks){
   if(b.omitted)continue;
   const r=perim(b),w=r.x1-r.x0;
   for(let k=0;k<4;k++){
    const t=(k+.5)*w,[x,z]=perimPos(r,t),d=Math.hypot(x-pos.x,z-pos.z);
    if(d<22||d>56||peds.some(p=>Math.hypot(x-p.pos.x,z-p.pos.z)<14))continue;
    options.push({b,t,score:d-(b.park||b.j===5?9:0)});
   }
  }
  for(const {b,t} of options.sort((a,b)=>a.score-b.score))if(arrive(far,b,t))return;
  lastFocus.copy(pos);
 }
 return {start,tick,target,visible,pose};
})();
