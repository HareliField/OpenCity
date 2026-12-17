// Local review only. Exercise the live register, room, fixture and service
// graph. The renderer and the player's input devices are outside this VM.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js'),src=id=>fs.readFileSync(path.join(__dirname,'../js',id+'.js'),'utf8');
const noop=()=>{},document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>noop})})};
const ctx=vm.createContext({THREE,document,console,assert,noop,window:{},URLSearchParams,location:{hostname:'localhost',search:'?hospitality=review'}});
const run=s=>vm.runInContext(s,ctx);
function region(id,start,end){
 const s=src(id);run(s.slice(s.indexOf(start),s.indexOf(end,s.indexOf(start)+1)));
}
run(src('../lib/cannon'));
run(`
 const CANNON=window.CANNON,CV=CANNON.Vec3,PH={w:new CANNON.World()};
 const V3=THREE.Vector3,scene=new THREE.Scene(),QUALITY={level:2},clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp;
 const ROAD_SECTIONS={local:{parking:1}},W=1024,CELL=64,N=16,SW=4,STATIC=[],blocks=[];
 const groundY=()=>.17,traceCove=()=>1,weather={hour:12},updateCivicServices=noop;
 const plainBox=noop,cyl=noop,MAT={metal:{}},time=12,toast=s=>last=s;
 const CITY_MACHINES={washers:[]},CIVIC={cisterns:[]},player={cash:0,hp:50};let last;
`);
region('world','const SIDEANG=','const PASTEL=');
region('game','function pushOut(','function indexStatic(');
region('game','function traceBox(','const los=');
for(const id of ['places/hospitality-review','buildings/access','buildings/interiors','buildings/shop-architecture',
 'buildings/retail-fixtures','scenery/street-furniture','city-works','city-services','places/palm-hospitality','places/palm-corner'])run(src(id));
run(`
 worksBeam=noop;CITY_WORKS.m={channel:new THREE.MeshStandardMaterial()};
 for(let i=0;i<N;i++)for(let j=0;j<N;j++)blocks.push({i,j,bld:[],residual:STATIC});
 buildServiceGraph();updateServiceGraph(1);
 const P=PalmHospitality,install=(i,kind,x0)=>P.install(blocks[i*N+9],{x0,z0:590},.17,{kind});
 const cafe=install(9,'arcade',594.7),shop=install(10,'diner',652.5);
 const buy=new V3(623.06,.17,615.52),slot=new V3(621.47,.17,615.45),sink=new V3(682.12,.17,611.625),far=new V3(10,0,10);
 const move=(dt=0,pos=slot)=>P.update(dt,pos),use=p=>worksAction(p).fn(),lot=supplyAt(buy.x,buy.z);
 const close=(a,b)=>assert(Math.abs(a-b)<.00001,a+' expected '+b);
 for(const [block,where] of [[9,buy],[9,slot],[10,sink]])assert(!blocks[block*N+9].bld.some(b=>b.y0<1.9&&b.h>.4&&pushOut(where.clone(),.42,b)));
 const matrix=new THREE.Matrix4(),box=new THREE.Box3();
 function bounds(m,i){
  m.getMatrixAt(i,matrix);m.geometry.computeBoundingBox();return box.copy(m.geometry.boundingBox).applyMatrix4(matrix);
 }
 const rail=cafe.rail,all=rail.cups;
 function read(count){
  const {magazine,loans,sleds,forks,flow}=cafe.root.userData;
  assert.equal(cafe.stock,count);
  assert.equal(cafe.stock+cafe.returns+Number(cafe.s.paid),6);
  const stored=magazine.children[0],out=loans.children[0];
  assert.equal(stored.count,count);assert.equal(out.count,6-count);
  assert.equal(stored.visible,!!count);assert.equal(out.visible,count!==6);
  const shoes=sleds.children.find(m=>m.name==='box / trim');
  const ring=sleds.children.find(m=>m.name==='rim / glaze');
  let i=0,j=0;
  for(const [k,cup] of all.entries()){
   const m=cup.stock?stored:out,n=cup.stock?i++:j++;
   function aligned(mesh,id,dx=0,dz=0){
    const a=mesh.instanceMatrix.array,at=16*id;
    close(a[at+12],cup.x+dx);close(a[at+14],cup.z+dz);
   }
   aligned(m,n);aligned(ring,k);
   const part=k*shoes.count/6;
   aligned(shoes,part);aligned(shoes,part+1);
   const floor=magazine.position.y+bounds(m,n).min.y;
   close(floor,1.146);close(magazine.position.y+bounds(m,n).max.y,floor+.076);
   close(sleds.position.y+bounds(shoes,part+1).max.y,floor);
   close(sleds.position.y+bounds(shoes,part+2).min.y,1.132);
   const jaw=forks.children[0],q=k*4,z=cup.x===cup.home?cup.z:.328;
   close(bounds(jaw,q).min.z,.134);close(bounds(jaw,q).max.z,z+.046);
   close(bounds(jaw,q+1).min.z,z+.042);close(bounds(jaw,q+3).max.z,z-.042);
   close(bounds(jaw,q+1).min.x,cup.home-.0405);
   assert(bounds(jaw,q+2).max.z<.486);
   assert(cup.x>=.24-1e-6&&cup.x<=rail.head+1e-6&&cup.z>=.121-1e-6&&cup.z<=.434001);
   for(let h=0;h<k;h++)assert(Math.abs(cup.x-all[h].x)>.097||Math.abs(cup.z-all[h].z)>.084);
  }
  if(flow.visible){
   close(rail.serving.x,rail.head);close(rail.serving.z,.121);
   close(flow.position.y+flow.scale.y/2,1.288);
   close(flow.position.y-flow.scale.y/2,1.146+cafe.root.userData.fill.position.y);
  }
 }
 function positions(){return all.map(({x,z})=>[x,z]);}
 function sweep(duration,hz,stall=false){
  let t=0;
  while(t<duration-1e-9){
   const step=Math.min(duration-t,stall&&t>.08&&t<.13?.235:1/hz),prev=positions();
   t+=step;move(step);read(cafe.stock);
   for(const [k,{x,z}] of all.entries()){
    const [a,b]=prev[k];assert(Math.hypot(a-x,b-z)<=2.12*step+.000001);
   }
   if(stall&&t>.35&&t<.43){
    const before=positions();
    move(0,far);assert.equal(cafe.root,null);move();read(cafe.stock);assert.deepEqual(positions(),before);
   }
  }
 }
 move();assert.equal(worksAction(slot).label,'CUP RETURN');
 use(slot);move();assert.equal(last,'Collect a coffee first');read(6);
 use(buy);assert.equal(last,'Insufficient cash');read(6);
 const magazine=cafe.root.userData.magazine;
 // Check real instanced geometry in the room. This excludes pedestrians,
 // loose seating, the external shell and the player's third-person camera.
 function sight(root,from,target){
  root.updateMatrixWorld(true);
  const origin=new V3(...from),goal=new V3(...target),meshes=[];
  root.traverseVisible(o=>{if(o.isMesh)meshes.push(o);});
  const ray=new THREE.Raycaster(origin,goal.clone().sub(origin).normalize(),0,origin.distanceTo(goal)+.01);
  return ray.intersectObjects(meshes,false)[0];
 }
 for(const start of [[604.315,1.78,623.6],[598.7,1.77,608.95]]){
  const hit=sight(cafe.root,start,[599.12,2.053,607.944]);
  assert.equal(hit.object.name,'face / wood');close(hit.point.z,607.944);
 }
 assert.equal(worksAction(new V3(599.12,.17,608.95)),null);
 for(const [i,cup] of all.entries())for(const height of [1.54,1.80]){
  const target=[621-.07+cup.home,1.354,614.594];
  const hit=sight(cafe.root,[621.50,height,615.45],target);
  assert.equal(hit.object.parent.name,magazine.name);assert.equal(hit.instanceId,i);
 }
 // Conservative mesh bounds for both shoes, including the 60.5 mm
 // handle projection. Probe both skids over the measured support faces.
 const solids=[],deck=[],origin=new V3(cafe.plan.bar.x,0,cafe.plan.bar.z);
 for(const mesh of cafe.root.userData.batches){
  if(mesh.parent!==cafe.root||!mesh.visible)continue;
  for(let i=0;i<mesh.count;i++){
   const q=bounds(mesh,i).clone();q.min.sub(origin);q.max.sub(origin);
   const {min:l,max:r}=q;
   if(l.x>1.91||r.x<.18||l.z>.49||r.z<.067)continue;
   if(Math.abs(r.y-1.132)<.00001)deck.push(q);
   if(l.y<1.222&&r.y>1.134)solids.push(q);
  }
 }
 let samples=0;
 function passage(x,z){
  samples++;
  for(const {min:l,max:r} of solids){
   if(l.x>=x+.0605-.00001||r.x<=x-.045+.00001||l.z>=z+.042-.00001||r.z<=z-.042+.00001)continue;
   if(l.x>=x+.045-.00001&&(l.z>=z+.003||r.z<=z-.003||r.y<1.163||l.y>1.213))continue;
   assert.fail(JSON.stringify({x,z,l,r}));
  }
  for(const u of [x-.025,x+.025])for(const v of [z-.039,z,z+.039]){
   assert(deck.some(({min:l,max:r})=>u>l.x-.00001&&u<r.x+.00001&&v>l.z-.00001&&v<r.z+.00001));
  }
 }
 for(let i=0;i<=100;i++){
  for(const c of all)passage(c.home,.184+.25*i/100);
  passage(rail.head,.121+.207*i/100);
 }
 for(let i=0;i<=700;i++)passage(.24+(rail.head-.24)*i/700,.328);
 console.log(samples,'sampled carrier supports and clearances across six branches, transfer track and brewer');
 // The three levels and a room unload must all reconstruct the same row.
 move(0,new V3(690,.17,615.45));assert.equal(cafe.root.userData.tier,0);
 move(0,new V3(647,.17,615.45));assert.equal(cafe.root.userData.tier,1);read(6);
 move();assert.equal(cafe.root.userData.tier,2);read(6);
 const obstacle=new CANNON.Body({mass:1,shape:new CANNON.Box(new CV(.0001,.025,.023))});
 obstacle.position.set(622.1,1.35,614.738);
 player.cash=100;
 PH.w.addBody(obstacle);obstacle.aabbNeedsUpdate=true;
 use(buy);assert.equal(player.cash,100);assert.equal(last,'Clear cup track');read(6);
 PH.w.removeBody(obstacle);
 for(const hz of [24,30,60])for(const stall of [false,true]){
  const before=player.cash,start=positions();
  use(buy);use(buy);read(5);assert.deepEqual(positions(),start);
  use(slot);assert.equal(last,'Collect a coffee first');
  sweep(.3,hz);const paused=positions();lot.sector.power=false;move(.3);close(cafe.s.elapsed,.3);
  lot.sector.power=true;lot.pressure=0;move(.3);close(cafe.s.elapsed,.3);assert.deepEqual(positions(),paused);
  lot.pressure=330;PH.w.addBody(obstacle);obstacle.aabbNeedsUpdate=true;
  move(.45);assert.equal(worksAction(buy).label,'CLEAR CUP TRACK');assert.deepEqual(positions(),paused);
  PH.w.removeBody(obstacle);sweep(1.5,hz,stall);
  assert(!cafe.root.userData.flow.visible);
  sweep(.25,hz);assert(cafe.root.userData.flow.visible);
  sweep(1.55,hz);assert.equal(worksAction(buy).label,'COLLECT COFFEE');
  const full=positions();
  use(buy);use(buy);assert.equal(player.cash,before-4);assert.equal(cafe.returns,1);read(5);
  assert.deepEqual(positions(),full);assert.equal(worksAction(slot).label,'RETURN CUP');
  lot.sector.power=false;sweep(2.1,hz,stall);
  close(all[0].x,all[0].home);close(all[0].z,.434);
  const ready=positions();use(slot);move();read(6);assert.deepEqual(positions(),ready);
  use(slot);assert.equal(last,'Collect a coffee first');
  sweep(.32,hz,stall);close(all[0].z,.309);
  PH.w.addBody(obstacle);obstacle.aabbNeedsUpdate=true;
  move(.5);close(all[0].z,.309);PH.w.removeBody(obstacle);
  sweep(.32,hz);assert.deepEqual(positions(),start);
  lot.sector.power=true;QUALITY.level=QUALITY.level?0:2;
 }
 assert.equal(player.hp,80);
 // A return during a new paid cycle may not release that order's cup.
 use(buy);move(4);use(buy);move(.5);use(buy);
 const issued=rail.serving;
 use(slot);move();read(5);assert(!issued.stock);
 sweep(4,30);assert(cafe.s.ready);use(buy);use(slot);move();read(6);
 sweep(4,30,true);assert(all.every(c=>c.z===.184));
 // A reissue queued behind a spring return must wait for that same shoe.
 use(buy);move(4);use(buy);move(.5);use(slot);use(buy);
 sweep(3.6,60);assert(!cafe.s.ready);sweep(1.2,60);assert(cafe.s.ready);
 use(buy);use(slot);sweep(3,30);
 for(let n=5;n>=0;n--){use(buy);sweep(4,24);use(buy);sweep(.5,24);read(n);}
 assert.equal(worksAction(buy).label,'RETURN CUP TO LEFT');
 sweep(2.1,30);assert(all.every(c=>c.z===.434));
 const wait=positions();
 for(let n=0;n<7;n++)use(slot);
 move();read(6);assert.deepEqual(positions(),wait);
 sweep(3.84,60,true);assert(all.every(c=>c.z===.184&&c.x===c.home));
 assert.equal(rail.queue.length,0);assert.equal(rail.loans.length,0);
 console.log('Six supported shoes, 24/30/60 Hz, stalls, blockers, off-grid return, re-entry, FIFO credit, reissue and repeated rejection passed.');
 move(0,sink);
 const {tap,root}=shop;
 const drain=sight(root,[681.68,1.75,611.47],[682.12,.987,610.72]);
 assert.equal(drain.object.name,'rod / trim');close(drain.point.y,.987);
 const edge=root.userData.batches.find(m=>m.name==='nosing / trim'),nose=bounds(edge,0).clone();
 close(nose.max.z,shop.plan.bar.z+.49);close(nose.max.y,1.04);close(nose.min.y,1);
 const g=edge.geometry,a=new V3(),b=new V3(),c=new V3(),n=new V3();
 for(let i=0;i<g.index.count;i+=3){
  a.fromBufferAttribute(g.attributes.position,g.index.getX(i));
  b.fromBufferAttribute(g.attributes.position,g.index.getX(i+1));
  c.fromBufferAttribute(g.attributes.position,g.index.getX(i+2));
  n.fromBufferAttribute(g.attributes.normal,g.index.getX(i));
  assert(b.sub(a).cross(c.sub(a)).dot(n)>0,'rolled edge normals');
 }
 const metal=root.userData.batches.find(m=>m.name==='box / trim'&&m.parent===root);
 assert(Array.from({length:metal.count},(_,i)=>bounds(metal,i).clone()).some(b=>
  Math.abs(b.min.y-1.04)<1e-5&&Math.abs(b.max.y-1.098)<1e-5&&b.max.z<nose.min.z&&b.min.x>shop.plan.point.x));
 assert(!blocks[10*N+9].bld.some(b=>b.x0<tap.x&&b.x1>tap.x&&b.z0<tap.z&&b.z1>tap.z&&b.h>tap.y+.81101&&b.y0<tap.y+1.141));
 assert.equal(worksAction(sink).label,'RUN BASIN TAP');
 const source=supplyAt(tap.x,tap.z),jet=tap.stream;
 function tick(dt,pressure){
  CITY_WORKS.pressure=pressure;CITY_SERVICES.next=0;
  updateCityWorks(dt,sink);move(dt,sink);
  if(!jet.visible)return;
  assert(jet.position.y+jet.scale.y/2<=1.142001&&jet.position.y-jet.scale.y/2>=.816999);
  close(jet.position.x,shop.plan.sink.x);close(jet.position.z,shop.plan.sink.z);
 }
 tick(.01,0);use(sink);assert.equal(last,'No water pressure');
 for(const hz of [24,30,60])for(const pressure of [.16,1])for(const stall of [false,true]){
  const dt=1/hz;
  tick(dt,pressure);use(sink);tick(dt,pressure);
  assert(jet.visible&&jet.scale.y<.325&&!root.userData.wet.visible);
  close(jet.position.y+jet.scale.y/2,1.142);close(source.draw,source.discharge);
  close(source.draw,.16*pressureAtFixture(tap));
  if(pressure<1)assert(jet.scale.x<.006);else assert(jet.scale.x>.007);
  for(let k=1;k<hz;k++)tick(stall&&k===3?.23:dt,pressure);
  assert(root.userData.wet.visible);close(jet.position.y-jet.scale.y/2,.817);
  if(stall)while(tap.time>0)tick(dt,pressure);
  else tick(dt,0);
  assert(jet.visible&&jet.position.y+jet.scale.y/2<1.142);
  tick(.32,0);assert(!jet.visible&&root.userData.wet.visible);
  tick(13,0);assert(!root.userData.wet.visible);
 }
 console.log('Rolled edge, till, sink cutout, start/stop, pressure, discharge and drying passed.');
`);
