// Isolate the one walk-up with its shipped shell, stairs, city actions, gym and
// door collision. UV, finite data and material presence do not grade a render.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js');
const src=id=>fs.readFileSync(path.join(__dirname,'..','js',id+'.js'),'utf8');
const noop=()=>{},printed=new Set();
const document={createElement:()=>({getContext:()=>new Proxy({fillText:t=>printed.add(t)},{get:(m,k)=>m[k]||noop})})};
const ctx=vm.createContext({THREE,document,console,assert,noop});
const run=source=>vm.runInContext(source,ctx);
const part=(name,a,b)=>{const s=src(name);run(s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+1)));};
run(`
 const V3=THREE.Vector3, N=16,CELL=64,HALF=8,W=1024,SW=4,ROAD_SECTIONS={local:{parking:4}};
 const weather={hour:10},scene=new THREE.Scene(),unitBox=new THREE.BoxGeometry(),QUALITY={level:2};
 const clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp,placed=[],weatherCeilings=[];
 const plainBox=noop,addGeo=noop,rememberShopGlass=noop,facadePlane=noop,signQuad=noop,atlasSlot=noop,cyl=noop;
 const placeScenery=id=>placed.push(id),detailFallback=noop,STREET={materials:{}},MAT={metal:new THREE.MeshStandardMaterial()};
 const player={pos:new V3(),cash:17,hp:87,c:{root:new THREE.Group()}},peds=[];
 let power=true,prop=false,msg;
 const cityPowerAt=()=>power,toast=t=>msg=t,visitPropFootprints=(x0,x1,z0,z1,y,cb)=>{if(prop)cb();};
 const traceCove=()=>1,groundY=(x,z,y)=>worksFloorAt(x,z,y,.15);
`);
part('world','const blocks=','function districtOf(');
part('world','const SIDEANG=','const PASTEL=');
part('game','const STREETS_PHYS=','function blockOf(');
part('game','function pushOut(','function indexStatic(');
part('game','function traceBox(','const los=');
for(const f of ['buildings/access','buildings/interiors','buildings/retail-fixtures','places/fitness','city-works','places/seabright-hall'])run(src(f));
run(`
 const hall=SeabrightHall;
 const plan=hall.layout(),X=908.5,Z=334,world=(x,z)=>new V3(X+x,.17,Z+z);
 const at=(x,z)=>player.pos.copy(world(x,z));
 CITY_WORKS.m={lamp:new THREE.MeshStandardMaterial(),panel:MAT.metal};
 makeFixture=()=>new THREE.Group();
 for(let i=0;i<N;i++)for(let j=0;j<N;j++)blocks.push({i,j,x0:i*CELL+HALF,x1:(i+1)*CELL-HALF,z0:j*CELL+HALF,z1:(j+1)*CELL-HALF,bld:[],residual:[]});
 const B=blocks[14*N+5];
 assert(buildWorksBlock(B)); B.residual=STATIC;
 assert.equal(Fitness.sites.length,3);
 assert.equal(ACCESS.doors.length,2);
 assert(!placed.includes('bakery-counter')&&!placed.includes('shop-register'));
 assert.equal(weatherCeilings.length,2);
 const solids=[...B.bld,...STATIC].filter(b=>!b.walkIgnore&&b.y0<1.82&&b.h>.32);
 const overlap=(a,b)=>a.x1>b.x0+.001&&a.x0<b.x1-.001&&a.z1>b.z0+.001&&a.z0<b.z1-.001;
 for(const [i,a] of plan.entries()){
  for(const b of plan.slice(i+1))assert(!overlap(a,b),[a.kind,a.x,a.z,b.kind,b.x,b.z].join(' '));
  assert(a.x0>.28&&a.x1<37.97&&a.z0>.28&&a.z1<35.72);
  assert(!overlap(a,{x0:1.25,x1:7.52,z0:4.35,z1:12.51}));
  assert(!overlap(a,{x0:9.84,x1:13.36,z0:4.8,z1:8.43}));
  const copy={x0:a.x0+X,x1:a.x1+X,z0:a.z0+Z,z1:a.z1+Z};
  assert.equal(solids.filter(b=>overlap(copy,b)).length,1,[a.kind,a.x,a.z].join('/'));
 }
 const clear=(x,z,r=.4)=>!solids.some(b=>pushOut(world(x,z),r,b));
 for(const d of ACCESS.doors){
  assert(doorOverlap(d,0,{x:d.ox,z:d.oz},.36));
  // Bound the complete continuous swing between samples. The latch corner
  // travels a circle. Beyond 90°, maximum hinge intrusion at the back edge
  // of the jamb is depth*tan(overtravel) + half-thickness/cos(overtravel).
  const jamb=solids.filter(b=>b.z0<d.oz&&b.z1>d.oz);
  const left=jamb.filter(b=>b.x1<d.ox).sort((a,b)=>b.x1-a.x1)[0];
  const right=jamb.filter(b=>b.x0>d.ox).sort((a,b)=>a.x0-b.x0)[0];
  const theta=doorwayPose(d,1).yaw-Math.PI/2;
  assert(theta>=0&&theta<.25);
  const hinge=d.x-left.x1-(d.oz-left.z0)*Math.tan(theta)-d.thickness*.5/Math.cos(theta);
  const latch=right.x0-d.x-Math.hypot(d.w,d.thickness*.5);
  assert(hinge>.005&&latch>.005);
  console.log('Entrance',d.ox,'minimum hinge/latch clearances in mm',Math.floor(hinge*1000),Math.floor(latch*1000));
  for(let j=0;j<=36;j++){
   const p=doorwayPose(d,j/36);
   for(let k=-12;k<=12;k++){
    const x=p.x+Math.cos(p.yaw)*d.w*k/24-X,z=p.z-Math.sin(p.yaw)*d.w*k/24-Z;
    assert(clear(x,z,.036),[j,k,x,z,JSON.stringify(solids.find(b=>pushOut(world(x,z),.036,b)))].join('/'));
   }
  }
  d.phase=d.target=1;
  for(let i=-40;i<=95;i++){
   const p=world(d.ox-X,36-i*.04);
   assert(!doorOverlap(d,1,p,.4));assert(clear(p.x-X,p.z-Z));
  }
 }
 // Flood an 0.9 m diameter walking envelope through all public zones.
 const width=193,depth=181,grid=new Uint8Array(width*depth);
 for(const b of solids){
  const x0=Math.max(0,Math.floor(5*(b.x0-X-.45))),x1=Math.min(width-1,Math.ceil(5*(b.x1-X+.45)));
  const z0=Math.max(0,Math.floor(5*(b.z0-Z-.45))),z1=Math.min(depth-1,Math.ceil(5*(b.z1-Z+.45)));
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)if(pushOut(world(x*.2,z*.2),.45,b))grid[z*width+x]=1;
 }
 const index=(x,z)=>Math.round(x*5)+width*Math.round(z*5);
 const queue=[index(27.125,35)];grid[queue[0]]=2;
 for(let i=0;i<queue.length;i++)for(const delta of [1,-1,width,-width]){
  const k=queue[i]+delta;if(grid[k]===0){grid[k]=2;queue.push(k);}
 }
 for(const [x,z] of [[10.125,35],[29.5,16],[11.6,9.24],[2.7,3.5],[15.64,10.73],[22.44,6.45],
   [33.355,7.81],[35.03,27.52],[2.37,19.86],[17.45,20.1],[13,31.17],[33.33,31.8],
   ...Fitness.sites.map(s=>[s.stance.x-X,s.stance.z-Z])]){
  assert(clear(x,z,.45),'blocked '+x+' '+z);
  const k=index(x,z);assert([k,k+1,k-1,k-width,k+width].some(key=>grid[key]===2),'disconnected '+x+' '+z);
 }
 for(let z=6.5;z<33;z+=.08)assert(clear(29.5,z,.45));
 for(let x=11.6;x<=29.5;x+=.08)assert(clear(x,16,.45));
 for(const p of Fitness.sites)assert(Fitness.interaction({pos:world(p.stance.x-X,p.stance.z-Z)}));
 console.log('Two entries, full door arcs, access to gym, coffee, reading tables, lockers, stairs, lift and return passed.');
 function measure(root){
  let tris=0,calls=0;
  root.traverseVisible(m=>{
   if(!m.isMesh)return;
   const g=m.geometry;
   calls++;
   tris+=g.index.count/3*(m.count||1);
   for(const attr of [...Object.values(g.attributes),m.instanceMatrix,m.instanceColor])if(attr)assert(attr.array.every(Number.isFinite));
   if(m.isInstancedMesh){
    assert(m.count<=m.instanceMatrix.count);
    const u=g.attributes.hallRegion;
    assert.equal(u.count,m.instanceMatrix.count);assert(u.array.every(v=>v>=0&&v<=1));
    const shader={...THREE.ShaderLib.standard};
    m.material.onBeforeCompile(shader);assert(shader.vertexShader.includes('attribute vec4 hallRegion'));
   }
  });
  return {tris,calls};
 }
 const tick=dt=>hall.update(dt,player.pos);
 const before=scene.children.length;
 at(33.355,7.81);tick(0);
 const live=scene.children.at(-1),d=live.userData;
 assert(d.leaf&&d.rotor&&d.flow);
 let last=Infinity;
 for(const tier of [2,1,0]){
  hall.detail(live,tier);
  const {tris,calls}=measure(live);
  console.log('Seabright tier',tier,'triangles',tris,'calls',calls);
  assert(tris<last&&tris<[34000,68000,110000][tier]&&calls<42);last=tris;
 }
 tick(0);assert.equal(d.tier,2);
 const use=t=>{
  const act=worksAction(player.pos);assert(act&&act.label.includes(t),'wanted '+t+', got '+act?.label);act.fn();
 };
 const row=plan.find(p=>p.kind==='lockers');
 for(const hz of [24,30,60]){
  let s=hall.state();s.target=1;
  const start=hall.state();
  for(let i=0;i<hz;i++){
   const dt=i===6?.134:1/hz;
   hall.advance(s,dt,true);hall.pose(live,s);live.updateMatrixWorld(true);
   const matrix=new THREE.Matrix4(),point=new V3();
   d.leaf.traverseVisible(m=>{
    if(!m.isInstancedMesh)return;
    for(let k=0;k<m.count;k++){
     m.getMatrixAt(k,matrix);matrix.premultiply(m.matrixWorld);
     for(let i=0;i<m.geometry.attributes.position.count;i++){
      point.fromBufferAttribute(m.geometry.attributes.position,i).applyMatrix4(matrix);
      assert(point.x>=X+row.x0&&point.x<=X+row.x1&&point.z>=Z+row.z0&&point.z<=Z+row.z1,'hinge outside bench '+point.toArray());
     }
    }
   });
  }
  assert.equal(s.phase,1);
  const speed=s.speed;hall.advance(s,.2,false);assert(s.speed>0&&s.speed<speed);
  s.target=0;hall.advance(s,.83,false,false);assert.equal(s.phase,1);
  hall.advance(s,.83,false,true);assert.equal(s.phase,0);hall.pose(live,start);
 }
 prop=true;use('OPEN LOCKER');assert(msg.includes('Clear'));
 prop=false;use('OPEN LOCKER');tick(.31);const partial=d.leaf.rotation.y;
 assert(partial>Math.PI&&partial<Math.PI*1.5);
 peds.push({pos:world(33.35,8.35)});tick(.82);assert.equal(d.leaf.rotation.y,partial);peds.length=0;
 tick(.94);assert.equal(d.leaf.rotation.y,Math.PI*1.5);
 use('CLOSE LOCKER');tick(.9);assert.equal(d.leaf.rotation.y,Math.PI);
 at(22.44,6.45);use('STOP FAN');tick(7);use('START FAN');
 at(15.64,10.73);use('READ COURT');assert(msg.includes('tables'));
 assert(clear(35.03,27.32,.36));at(35.03,27.32);use('BUY COFFEE');assert.equal(player.cash,13);assert.equal(player.hp,92);tick(.1);assert(d.flow.visible);
 power=false;tick(.12);assert(!d.flow.visible&&!d.powered&&!d.shop[0].userData.powered);assert.equal(d.light.emissiveIntensity,0);
 use('BUY COFFEE');assert(msg.includes('offline'));assert.equal(player.cash,13);
 at(33.355,7.81);use('OPEN LOCKER');tick(.95);assert.equal(d.leaf.rotation.y,Math.PI*1.5);
 weather.hour=22;tick(1);assert.equal(d.leaf.rotation.y,Math.PI);use('OPEN LOCKER');assert(msg.includes('06'));
 power=true;tick(.2);assert(d.powered&&!d.flow.visible);
 at(35.03,27.32);player.cash=3;use('BUY COFFEE');assert.equal(player.cash,3);assert(!d.flow.visible);
 weather.hour=12;QUALITY.level=0;at(50,26);tick(.1);assert.equal(d.tier,1);at(74,22);tick(.1);assert.equal(d.tier,0);
 at(-186,15);tick(.2);assert.equal(scene.children.length,before);
 at(33.355,7.81);tick(.1);assert.equal(scene.children.length,before+1);assert.equal(scene.children.at(-1).userData.leaf.rotation.y,Math.PI);
 at(-185,15);tick(.1);
 const spec=hall.layouts.seabright,study=spec.build();assert.equal(study.userData.exercise.length,3);
 for(const on of [false,true]){
  hall.setPower(study,on);for(const k of [0,2,6])spec.advance(study,.5,k);
  assert.equal(study.userData.powered,on);
 }
 console.log('24/30/60 Hz and stalled frames, obstruction, power cut, order, shutdown, streaming and Workshop passed.');
`);
for(const s of ['MARINA COFFEE','DAY LOCKERS','SEABRIGHT COURT','HOUSE COFFEE   $4'])assert(printed.has(s));
