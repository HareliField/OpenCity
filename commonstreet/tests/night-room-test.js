// 105 Verve E frontage. Exercise both the isolated study and the real
// access, collision, lighting materials and window streaming at the lot.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),noop=()=>{},labels=[];
const document={createElement:()=>({getContext:()=>null})};
const ctx=vm.createContext({THREE,assert,window:{},console,performance,document,noop});
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const run=(source,filename)=>vm.runInContext(source,ctx,{filename});
function region(id,a,b){
 const source=read('js/'+id+'.js');
 run(source.slice(source.indexOf(a),source.indexOf(b)),id);
}
run(read('lib/cannon.js'));
run(`
 const CANNON=window.CANNON,V3=THREE.Vector3,clamp=THREE.MathUtils.clamp,lin=c=>new THREE.Color(c).convertSRGBToLinear();
 const _v=new V3(),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),unitBox=new THREE.BoxGeometry();
 const W=1024,N=16,CELL=64,SW=4,QUALITY={level:2},groundY=()=>.174,traceCove=()=>1;
 const MAT={darkMetal:new THREE.MeshStandardMaterial(),fac:{}},blocks=[],player={pos:new V3(245.1,.174,356.45)};
 const block=blocks[3*N+5]={i:3,j:5,x0:200,x1:248,z0:328,z1:376,bld:[],residual:[]};
 const noise=noop,PoliceDepartment={touch:noop},weather={lamps:0,wetness:0};
 let time=0;
`);
region('world','const SIDEANG=','const PASTEL=');
region('core','function mergeGeos(','function flushBuckets(');
region('game','function pushOut(','function indexStatic(');
region('game','function sweepFootprint(','function collideWorld(');
region('game','function traceBox(','const los=');
for(const name of ['vehicles/phys','city-view','buildings/access','buildings/interiors','buildings/shop-architecture',
 'buildings/building-construction','buildings/glazing','buildings/shop-geometry','streets/verve/night-front',
 'streets/verve/night-cases','streets/verve/night-kitchen','streets/verve/night-room','streets/streets'])
 run(read('js/'+name+'.js'),name);
region('places/palm-corner','function payAtCounter(','function cornerCounterSale(');
run(`
 const weatherCeilings=[],panels=[],loose=[],PALM_CORNER={receipts:[]},toast=noop;
 let electricity=true;
 const cityPowerAt=()=>electricity,worksPanel=(...p)=>panels.push(p),registerLooseFixture=(...p)=>loose.push(p);
 const plainBox=noop,facadeBox=noop,roofDressing=noop;
 createStoreys=()=>({levels:[]});planStairCore=noop;buildUpperShopFront=noop;buildAccessibleShell=noop;
 physInit();player.hp=54;player.cash=250;
 INTERIORS.materials.glass=shopGlazing();INTERIORS.lights=[1,2,3].map(()=>new THREE.PointLight());
 const M=sideFrame(block,'E');
 shopFacade(block,RETAIL.donuts,M,-9.1,.2,15,false);
 const root=scene.getObjectByName('Night Shift • service room'),d=root.userData;
 const near=(a,b,e=.00001)=>assert(Math.abs(a-b)<e,a+' vs '+b);
 near(root.position.x,244);near(root.position.z,356.45);near(root.rotation.y,Math.PI/2);
 assert.equal(ACCESS.doors.length,1);assert.equal(block.lightsGlazing.length,1);
 assert.equal(SHOP_ROOMS.length,1);assert.equal(weatherCeilings.length,1);
 assert.equal(block.shopFloors[0].y,.174);assert.equal(panels.length,2);
 assert.equal(INTERIORS.fixtures.length,0);assert.equal(INTERIORS.emitters.length,7);
 assert.equal(loose.length,4);
 const solids=d.solids.slice();
 for(const [node,id,x,y,z,yaw,size,mass] of loose){
  near(y,.174);assert.equal(mass,5.4);
  const [w,h,a]=size,u=356.45-z,v=244-x;
  solids.push([u-w/2,u+w/2,v-a/2,v+a/2,y,y+h]);
 }
 // Walk from the open doorway to the till, around the counter and back
 // via the staff passage. Sweep the circular footprint every 2 cm.
 function checkRoute(points,r){
  let minimum=Infinity;
  for(let i=1;i<points.length;i++){
   const [x,v]=points[i-1],[u,w]=points[i],n=Math.ceil(Math.hypot(u-x,w-v)/.02);
   for(let k=0;k<=n;k++){
    const a=x+(u-x)*k/n,b=v+(w-v)*k/n;
    for(const [l,h,f,m,y0,y1] of solids){
     if(y0>1.844||y1<.324)continue;
     const gap=Math.hypot(Math.max(0,l-a,a-h),Math.max(0,f-b,b-m));
     minimum=Math.min(minimum,gap);
     assert(gap>=r,'blocked at '+[a,b]+' by '+[l,h,f,m]+' gap '+gap);
    }
   }
  }
  return minimum;
 }
 // Both edge rays must be inside, including asymmetric lenses.
 const other=new THREE.Group(),tree=new THREE.Group(),hidden=[],CITY_FOREST={sectors:[{lods:[tree]}]};
 scene.add(tree);
 scene.add(other);SHOP_ROOMS.push({verve:other});
 camera.position.set(242.68,1.68,356.3);camera.aspect=16/9;camera.fov=68;camera.near=.055;
 camera.updateProjectionMatrix();
 const face=(x,z)=>{camera.lookAt(x,1.56,z);camera.updateMatrixWorld(true);return NightShift.enclosed(camera);};
 assert(!face(245,356));assert(!face(240,350));assert(face(239.09,355.98));
 NightShift.cull(scene,camera,hidden);assert(!other.visible);assert(root.visible);
 assert.deepEqual(hidden,[tree,other]);other.visible=tree.visible=true;
 const room=NightShift.volume(camera);
 assert(room.containsPoint(new V3(240,1,356)));
 assert(!room.containsPoint(new V3(240,5,356)));
 assert(!room.containsPoint(new V3(250,1,356)));
 camera.setViewOffset(1920,1080,1860,0,1920,1080);assert(!face(242,355));
 camera.clearViewOffset();camera.position.set(246,1.68,356.3);assert(!face(239,356));
 SHOP_ROOMS.pop();scene.remove(other);
 const route=checkRoute([[0,0],[0,2.5],[-1.76,2.5],[-3.47,2.5],[-3.47,4.72],[3.54,4.72],
  [3.98,4.72],[3.98,2.57],[0,2.57],[0,0]],.36);
 const [till,switchAt]=panels;
 const step=t=>NightShift.step(t,weather),read=()=>NightShift.report();
 camera.position.set(241,1.73,356);step(.05);
 assert(read().near);const initial=read();assert.equal(initial.stock,104);
 assert(till[3]().includes(initial.next.price.toFixed(2)));till[4]();
 assert.equal(read().stock,103);assert.equal(read().lastSale,initial.next.id);
 near(player.cash,250-initial.next.price);assert.equal(player.hp,58);
 camera.position.set(245,1.73,335);step(.20);assert(!read().near);
 electricity=false;step(0);till[4]();switchAt[4]();step(3);
 assert.equal(read().stock,103);assert.equal(read().kitchen.watts,0);
 assert.equal(PALM_CORNER.receipts.length,1);assert(!read().kitchen.running);
 assert.equal(d.screen.emissiveIntensity,0);assert.equal(d.light.emissiveIntensity,0);
 electricity=true;step(.1);assert(!read().kitchen.running);switchAt[4]();step(.4);
 assert(read().kitchen.running&&read().kitchen.rpm>10);
 player.cash=0;till[4]();assert.equal(read().stock,103);
 camera.position.set(241,1.73,356);step(.03);assert(read().near);
 for(const hz of [24,30,60]){
  player.pos.set(241.65,.174,356.28);
  const initial=read().impacts;
  for(let j=0;j<hz;j++){
   player.pos.x=244-Math.min(2.92,2.35+j*4/hz);step(1/hz);
  }
  assert.equal(read().impacts,initial+1,'one transferred impact per approach');
  player.pos.x=200;step(.5);
 }
 const sold=new Set();player.cash=500;
 for(let i=0;i<103;i++){
  const q=read().next;till[4]();assert.equal(read().lastSale,q.id);
  assert(!sold.has(q.id));sold.add(q.id);
 }
 const final=player.cash;till[4]();assert.equal(player.cash,final);
 assert.equal(till[3](),'SOLD OUT');assert.equal(read().next,null);
 console.log('Night Shift • single frontage, checkout and supply recovery, 104 unique rings, 3 contacts, route clearance',route.toFixed(3));
`,'night-room');
