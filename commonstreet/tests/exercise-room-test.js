// Studio trial. Use real room solids, action resolver and prop footprints.
// No WebGL, canvas rasterisation, player poses or frame-rate claim here.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),base=path.join(__dirname,'..');
const src=name=>fs.readFileSync(path.join(base,'js',name+'.js'),'utf8');
const noop=()=>{};
const document={createElement:()=>({getContext:()=>new Proxy({},{get:(t,k)=>t[k]||noop})})};
const gate=src('places/exercise-room');
assert.equal(vm.runInNewContext(gate),null);
for(const [hostname,query] of [['localhost',''],['example.com','exercise=review'],['127.0.0.1','exercise=on']])
 assert.equal(vm.runInNewContext(gate,{location:{hostname},qp:new URLSearchParams(query)}),null);

const withHall=fs.existsSync(path.join(base,'js/places/seabright-hall.js'));
for(const hall of withHall?[false,true]:[false])check(hall);
function check(hall){
console.log(hall?'With the extended hall':'Standalone equipment');
const context=vm.createContext({window:{},THREE,document,console,assert,noop,location:{hostname:'127.0.0.1'},
 qp:new URLSearchParams('exercise=review')});
const run=code=>vm.runInContext(code,context);
function part(name,a,b){
 const s=src(name),start=s.indexOf(a),end=s.indexOf(b,start+1);
 assert(start>=0&&end>start);run(s.slice(start,end));
}
run(fs.readFileSync(path.join(base,'lib/cannon.js'),'utf8'));
run(`
 const CANNON=window.CANNON,CV=CANNON.Vec3,_propUp=new CV(0,1,0),_propVertical=new CV(),PROPS={active:new Set()};
 const PH={w:new CANNON.World(),mat:{concrete:new CANNON.Material()}},PHYS_GROUP={world:1};
 const V3=THREE.Vector3,N=16,CELL=64,HALF=8,W=1024,SW=4,ROAD_SECTIONS={local:{parking:4}};
 const weather={hour:10},scene=new THREE.Scene(),unitBox=new THREE.BoxGeometry(),QUALITY={level:2};
 const clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp,weatherCeilings=[],drawings=[];
 const plainBox=noop,addGeo=(m,g)=>drawings.push(g),rememberShopGlass=noop,facadePlane=noop,signQuad=noop,atlasSlot=noop,cyl=noop;
 const placeScenery=noop,detailFallback=noop,STREET={materials:{}},MAT={metal:new THREE.MeshStandardMaterial()};
 const player={pos:new V3(),c:{root:new THREE.Group()},hp:95},peds=[];
 let power=true,msg;
 const cityPowerAt=()=>power,toast=t=>msg=t,traceCove=()=>1,groundY=(x,z,y)=>worksFloorAt(x,z,y,.15);
`);
part('world','const blocks=','function districtOf(');
part('world','const SIDEANG=','const PASTEL=');
part('game','const STREETS_PHYS=','function blockOf(');
part('game','function pushOut(','function indexStatic(');
part('game','function traceBox(','const los=');
part('scenery/props','function propHull(','function pushPropHull(');
part('vehicles/phys','function physBox(','function physStep(');
for(const file of ['buildings/access','buildings/interiors','buildings/retail-fixtures','places/exercise-room',
 'places/fitness','city-works',...(hall?['places/seabright-hall']:[])])run(src(file));
run(`
 const near=(a,b,eps=.00005)=>assert(Math.abs(a-b)<eps,a+' != '+b);
 const bounds=root=>new THREE.Box3().setFromObject(root);
 const count=root=>{
  let draws=0,tris=0;
  root.traverseVisible(m=>{
   if(!m.isMesh)return;
   draws++;tris+=m.geometry.index.count/3*(m.count??1);
   assert(m.geometry.attributes.position.array.every(Number.isFinite));
  });
  return [draws,tris];
 };
 const limits=[.847-.1055,1.171+.1055],dimensions=[];
 for(const lod of [0,1,2]){
  const model=Fitness.build('press-bench',{lod}),bar=model.getObjectByName('Linear carriage');
  const rack=model.getObjectByName('Welded rack with stops surfaces');
  function hasPoint(mesh,x,y,z){
   const p=mesh.geometry.attributes.position;
   for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i)-x)<.0001&&Math.abs(p.getY(i)-y)<.0001&&Math.abs(p.getZ(i)-z)<.0001)return true;
   return false;
  }
  for(const s of [-1,1]){
   for(const y of limits)assert(hasPoint(rack,s*.515,y,-.432),'missing mechanical stop');
   const p=bar.children[0].geometry.attributes.position;
   // Both rims of every 60 mm plate terminate at exactly the adjacent land.
   for(const boundary of [.70,.76,.82,.88]){
    let samples=0;
    for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i)-s*boundary)<.0001&&Math.hypot(p.getY(i),p.getZ(i))>.19)samples++;
    assert(samples>=(boundary===.76||boundary===.82?20:10),'plate spacing');
   }
  }
  for(const [t,y] of [[0,1.171],[1,.847],[2,1.171]]){
   Fitness.preview(model,t);near(bar.position.y,y);
   const box=bounds(bar);near(box.min.x,-.975);near(box.max.x,.975);
   near(box.min.y,y-.205);near(box.max.y,y+.205);
  }
  const [calls,triangles]=count(model);
  assert.equal(calls,3);assert(triangles<[20000,5700,2500][lod]);
  dimensions.push(triangles);
 }
 console.log('Press ends ±975 mm, stops',limits.map(y=>+(y*1000).toFixed(1)), 'triangles',dimensions);
 CITY_WORKS.m={lamp:new THREE.MeshStandardMaterial(),panel:MAT.metal};
 makeFixture=()=>new THREE.Group();
 for(let i=0;i<N;i++)for(let j=0;j<N;j++)blocks.push({i,j,x0:i*CELL+HALF,x1:(i+1)*CELL-HALF,z0:j*CELL+HALF,z1:(j+1)*CELL-HALF,bld:[],residual:[]});
 const block=blocks[14*N+5];
 assert(buildWorksBlock(block));block.residual=STATIC;
 assert.equal(Fitness.sites.length,3);
 const cable=drawings.find(g=>g.name==='Treadmill flex');assert(cable);
 cable.computeBoundingBox();
 near(cable.boundingBox.min.y,.176,.0006);
 const path=cable.parameters.path;
 near(path.getPoint(0).z,334.4);near(path.getPoint(1).z,336.2665);
 const sols=[...block.bld,...STATIC].filter(s=>!s.walkIgnore&&s.y0<1.82&&s.h>.32);
 const clear=(x,z,r=.40)=>!sols.some(s=>pushOut(new V3(x,.17,z),r,s));
 const move=(x,z)=>player.pos.set(x,.176,z);
 const side=()=>move(931.83,339.45);
 side();
 const act=()=>worksAction(player.pos),tick=dt=>Fitness.step(dt,player,true);
 tick(0);
 assert.equal(act().label,'RETURN MAT');
 const corner=scene.getObjectByName('Stretch rail · mat station');
 const rack=block.bld.find(s=>Math.abs(s.x0-930.53)<.0001);
 corner.updateMatrixWorld(true);
 const locker=bounds(corner.getObjectByName('Mat locker and shelf'));
 near(locker.min.x,rack.x0);near(locker.max.x,rack.x1);near(locker.min.y,rack.y0);near(locker.max.y,rack.h);
 near(locker.min.z,rack.z0);near(locker.max.z,rack.z1);
 const [calls,triangles]=count(corner);
 assert.equal(calls,2);assert(triangles<5000);
 console.log('Mat station bounds',locker.min.toArray(),locker.max.toArray(),'draws',calls,'triangles',triangles);
 // Drop a 200 g case onto the actual box used by refreshPhysicalWorld.
 PH.w.gravity.set(0,-9.81,0);
 physBox(rack.x0,rack.x1,rack.y0,rack.h,rack.z0,rack.z1);
 const item=new CANNON.Body({mass:.2,shape:new CANNON.Box(new CV(.08,.022,.04))});
 item.position.set(930.94,1.23,339.48);PH.w.addBody(item);
 for(let i=0;i<240;i++)PH.w.step(1/120);
 near(item.position.y-.022,locker.max.y,.001);
 // Walk both directions from the lobby entry down the centre stripe and
 // along the cross-aisle to each station, rail, mat control and towel bins.
 function segment(a,b,r=.40){
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.037);
  for(let i=0;i<=n;i++){
   const x=lerp(a[0],b[0],i/n),z=lerp(a[1],b[1],i/n);
   assert(clear(x,z,r),[x,z].join(', '));
  }
 }
 for(const [x,z] of [...Fitness.sites.map(s=>[s.stance.x,s.stance.z]),[930.89,342.21],[931.83,339.45],[930.94,340.45]]){
  const path=[[938,345.5],[938,340.5],[x,340.5],[x,z]];
  for(let i=1;i<path.length;i++){segment(path[i-1],path[i]);segment(path[i],path[i-1]);}
 }
 const stretch=[[931.83,339.45],[931.94,339.05],[931.6,338.85],[931.18,338.616],[930.94,338.32]];
 for(let i=1;i<stretch.length;i++){
  segment(stretch[i-1],stretch[i],.45);segment(stretch[i],stretch[i-1],.45);
 }
 const sheet=corner.getObjectByName('Retractable warmup mat surfaces');
 const length=()=>{
  sheet.geometry.computeBoundingBox();
  return -sheet.geometry.boundingBox.min.z;
 };
 near(length(),1.84);near(groundY(930.94,338,.17),.182);
 for(const fps of [24,30,60]){
  for(const target of [.105,1.84]){
   act().fn();assert.equal(act().label,'STOP MAT');
   let t=0;
   for(let k=0;t<2.5;k++){
    const dt=k===7?.173:1/fps;
    tick(dt);t+=dt;
    const expected=target===1.84?Math.min(1.84,.105+t*.74):Math.max(.105,1.84-t*.74);
    near(length(),expected);
    const bench=Fitness.sites[2].model;
    Fitness.preview(bench,t);
    const carriage=bench.getObjectByName('Linear carriage');
    assert(carriage.position.y>=.847-1e-6&&carriage.position.y<=1.171+1e-6);
   }
   near(length(),target);near(groundY(930.94,338,.17),target===1.84?.182:.17);
  }
 }
 act().fn();tick(.3);
 const stopped=length();
 item.position.set(930.94,.204,338);item.aabbNeedsUpdate=true;
 PROPS.active.add({body:item});
 tick(.2);near(length(),stopped);assert.equal(msg,'Clear the stretch mat');
 PROPS.active.clear();tick(.2);near(length(),stopped);
 act().fn();move(930.94,338);tick(.1);near(length(),stopped);
 side();act().fn();power=false;tick(.1);near(length(),stopped);assert.equal(msg,'Mat reel offline');
 power=true;weather.hour=22;act().fn();tick(.1);near(length(),stopped);
 weather.hour=11;act().fn();tick(.3);act().fn();tick(.2);
 const paused=length();assert(paused<stopped);
 move(810,400);tick(.1);assert(!corner.parent);
 side();tick(.1);near(length(),paused);assert.equal(corner.parent,scene);
 act().fn();tick(3);near(length(),.105);
 console.log('Cable, aisle, shelf drop, floor contact, 24/30/60 Hz + 173 ms stall, obstruction, power, hours and stream passed');
`);

if(hall)run(`
 const halls=SeabrightHall.build(),tile=halls.getObjectByName('Sanded shell limestone');
 assert.equal(tile.geometry.index.count,48);
 halls.updateMatrixWorld(true);
 // No tile triangles under rubber, including grazing angles where the
 // limestone material's polygon offset previously won the depth test.
 const down=(x,z)=>new THREE.Raycaster(new V3(x,1,z),new V3(0,-1,0)).intersectObject(tile).length;
 for(let x=21.26;x<37.83;x+=.13)for(let z=.43;z<9.6;z+=.14)assert.equal(down(x,z),0);
 for(const [x,z] of [[21.24,5],[25,.41],[37.84,5],[25,9.61]])assert(down(x,z));
 const sign=halls.userData.groups.find(o=>o.name==='satin face'&&o.parent===halls);
 const region=sign.geometry.attributes.hallRegion;
 const ids=[];
 for(let i=0;i<sign.count;i++)if(Math.abs(region.getY(i)-(1-124/1024))<.0001){
  if(Math.abs(region.getX(i)-515/2048)<.0001)ids.push(i);
 }
 assert.equal(ids.length,1);
 const id=ids[0],mat=new THREE.Matrix4();
 sign.getMatrixAt(id,mat);
 near(mat.elements[14],9.155-.283);
 // Cast toward points across the entire header, just within the corners,
 // testing the real wooden stiles and front rail of the unit itself.
 const cabinet=halls.userData.groups.find(o=>o.name==='satin box'&&o.parent===halls);
 for(const eye of [[23.8,1.68,3.37],[33.6,1.65,4.71],[25.45,1.14,8.5]]){
  for(let i=0;i<=20;i++){
   const at=new V3(-.49+.98*i/20,0,0).applyMatrix4(mat),v=at.sub(new V3(...eye));
   const ray=new THREE.Raycaster(new V3(...eye),v.clone().normalize(),0,v.length());
   const hits=ray.intersectObject(cabinet).filter(h=>h.point.x>21.55&&h.point.x<23.23&&h.point.z>8.86);
   assert(!hits.length,'occluded header at '+eye+' / '+i);
  }
 }
 console.log('Limestone cut-out and towel header geometry passed');
`);
}
