// One isolated Pier Beach route. Use the actual pier, foliage shaders,
// terrain, pressure tile and deck fittings without constructing city lots.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const html=read('index.html'),trial='js/environment/pier-review.js',swell='js/environment/swell-review.js';
assert(html.includes(trial)&&html.indexOf(trial)>html.indexOf(swell));
for(const [hostname,search] of [['example.org','?swell=review'],['localhost','']]){
 const obj=vm.createContext({location:{hostname,search},URLSearchParams});
 vm.runInContext(read(swell)+read(trial),obj);assert(!obj.PierReview);
}
const ctx=vm.createContext({location:{hostname:'localhost',search:'?swell=review&quay=review'},URLSearchParams,THREE,assert,console});
const run=src=>vm.runInContext(src,ctx);
run(`
 const W=1024,HALF=8,CELL=64,COVE={z:838.8},QUALITY={level:2},V3=THREE.Vector3;
 const clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp;
 const scene=new THREE.Scene(),WATERT={value:0},camera=new THREE.PerspectiveCamera(28,1.78,.12,2600);
 const STATIC=[],PROPSPOTS=[],PALMS=[],TREES=[],MAT={},STREET={materials:{},steps:[],lights:[]};
 const REFL={uniforms:{},hide:[],waterBounds:[]},TLD={load:()=>new THREE.Texture()};
 const noop=()=>{},pbr=()=>new THREE.MeshStandardMaterial(),lin=v=>new THREE.Color(v);
 const strips=[],guards=[],plainBox=noop,worksBeam=(m,a,b,r)=>guards.push({m,a,b,r}),topQuad=noop,placeScenery=noop;
 const addGeo=(m,g)=>{if(g.parameters?.width===.006)strips.push({m,g});};
 const lighthouse=noop,beachAreas=noop,offshoreCruiser=noop;
 let piles;
 const cyl=(m,x,y,z,r)=>{if(r===.256)piles=m;};
`);
const core=read('js/core.js'),world=read('js/world.js'),streets=read('js/streets/streets.js');
const sky=read('js/environment/atmosphere.js');
run(core.slice(core.indexOf('let SEED='),core.indexOf('const cityInteger=')));
run(core.slice(core.indexOf('const WETCODE='),core.indexOf('/* ---- post:')));
for(const id of ['environment/weather','environment/weather-cover','environment/microclimate','places/harbor','places/quay-review',
 'buildings/shop-geometry','buildings/suite-interiors','environment/swell-review','environment/pier-review',
 'environment/coast','scenery/city-vegetation'])run(read('js/'+id+'.js'));
run(sky.slice(sky.indexOf('const climateUniforms='),sky.indexOf('let weatherCover=')));
run('const weather=new CoastalWeather(172,12,"clear",()=>.5),weatherCover=new WeatherCoverMap();');
run(world.slice(world.indexOf('function beach(){'),world.indexOf('function beachAreas(')));
run(streets.slice(streets.indexOf('function finishStreetDetails('),streets.indexOf('function updateStreetLighting(')));
const game=read('js/game.js');
run(game.slice(0,game.indexOf('function traceBox(')));
run(`
 const cityTerrainReady=true,builtStreetHeight=()=>.15,N=16,blocks=Array.from({length:N*N},()=>({bld:[],residual:[]}));
 const cellKey=(x,z)=>Math.min(N-1,Math.floor(x/CELL))*N+Math.min(N-1,Math.floor(z/CELL));
 const inFreightPort=()=>false,freightGateAt=()=>false,forDoorsNear=noop,collideCove=noop;
 const collideProps=noop,walkVehicleParts=noop,collideGradeRails=noop,collideDoors=noop,sampleGrade=noop;
 const coveFloorAt=(x,z,y,h)=>h,storeyGroundAt=(b,x,z,y,h)=>h,truckFloorAt=(x,z,y,h)=>h,worksFloorAt=(x,z,y,h)=>h;
 const gardenRoofHeight=(x,z,y,h)=>h,mosaicFloorAt=(x,z,h)=>h;
 const pz=W*.42;
 const close=(a,b,eps=.00001)=>assert(Math.abs(a-b)<eps,a+" vs "+b);
 const oceanBuilder=buildCoastalWater;
 buildCoastalWater=()=>sampleBeachRelief();
 // In the Pier Beach district the last city lot is omitted after the
 // normal seed assignment. Run the actual 80 m section and palm pass.
 const section={bounds:{z0:376,z1:456}},i=N-1,j=N-1;
 const seed=()=>{${read('js/main.js').match(/SEED=4242\+i\*7381[^;]*;/)[0]}};
 // Check the two integration points without the local trial. No new
 // material bindings, landing path or circular tree solids in this mode.
 const active=globalThis.PierReview;
 globalThis.PierReview=null;
 seed();buildBeachSection(section);finishStreetDetails();
 assert(guards.length===6&&guards.every(g=>g.m.onBeforeCompile===THREE.Material.prototype.onBeforeCompile));
 assert(!STREET.steps.some(s=>s.x0===1039.48));
 assert(STATIC.slice(-PALMS.length).every((b,k)=>!b.radius&&Math.abs(b.x1-PALMS[k][0]-.13-PALMS[k][2]*.05)<1e-6));
 assert(!scene.getObjectByName('Pier bathing towel'));
 scene.clear();BUILDING_FITTINGS.outdoor.clear();
 for(const list of [STATIC,PALMS,STREET.lights,STREET.steps,guards])list.length=0;
 globalThis.PierReview=active;
 seed();buildBeachSection(section);
 const firstPalm=STATIC.length;
 finishStreetDetails();
 const trunks=STATIC.slice(firstPalm);
 assert.equal(trunks.length,PALMS.length);
 const stepEnd=1039.481;
 let clearance=Infinity,wood=Infinity;
 for(const [k,[x,z,size]] of PALMS.entries()){
  const base=trunks[k];
  if(Math.abs(z-pz)>=48){assert(!base.radius);continue;}
  assert(base.radius>.26*size&&base.radius<.33*size);
  close(x,(base.x0+base.x1)/2);close(z,(base.z0+base.z1)/2);
  close(groundY(x,z),coastalSandHeight(x,z));
  clearance=Math.min(clearance,Math.abs(z-pz)-1.19-base.radius);
  if(z>417.5&&z<434.5)wood=Math.min(wood,base.x0-stepEnd);
  for(const side of [-1,1]){
   const foot=new V3(x,.02,z+side*.1);
   assert(pushOut(foot,.36,base));close(Math.abs(foot.z-z),base.radius+.36);
  }
 }
 assert(clearance>.58&&wood>.06&&Number.isFinite(wood));
 console.log('Pier section nearest trunk clearance (m)',{clearance,wood});
 assert.equal(guards.length,6);
 for(const [k,{a,b,r,m}] of guards.entries()){
  assert.equal(m,guards[0].m);
  close(a[1],b[1]);close(r,k%2?.032:.023);
  if(k<4)close(b[0],guards[4].a[0]);
 }
 const route=STREET.steps.filter(q=>q.z0<pz&&q.z1>pz).sort((a,b)=>a.x0-b.x0);
 for(let i=1;i<route.length;i++){
  assert(Math.abs(route[i-1].x1-route[i].x0)<.002);
  assert(Math.abs(route[i-1].y-route[i].y)<.19);
 }
 const stairs=route.slice(6,15);
 assert.equal(strips.length,9);
 for(const [i,{g}] of strips.entries()){
  g.computeBoundingBox();
  close(g.boundingBox.min.x,stairs[i].x0-.005,.0001);
  close(g.boundingBox.max.y,stairs[i].y-.007);
 }
 close(route[5].y-coastalSandHeight(1055,pz),.034);
 close(stairs[0].y-route[5].y,.141555556);
 close(stairs[0].y-coastalSandHeight(1059.86,pz+1.6),.175555556);
 assert.equal(route.length,16);close(route.at(-1).x1,W+150);
 assert.equal(CoastalGround.ground({x:1044,z:pz,y:.054}),null);
 assert(PROPSPOTS.some(p=>p.type==='bin'&&Math.abs(p.z-pz)>3));
 assert(PALMS.every(p=>Math.abs(p[1]-pz)>=2.199&&p[2]>=.79&&p[2]<=1.31));
 const fittings=[...BUILDING_FITTINGS.outdoor.values()].flat();
 const boards=fittings.filter(f=>f.id==='pier-board'&&f.x>W+40);
 const support=STATIC.filter(q=>q.y0>=1.33&&q.y0<=1.37);
 assert.equal(boards.length,4*Math.ceil(110/.158));
 for(const b of boards){
  close(b.y+b.dims[1],1.6);
  for(const side of [-1,1]){
   const screw=b.z+side*b.dims[0]*1.25/2.7;
   assert(support.some(q=>screw>=q.z0&&screw<=q.z1),'screw over joist');
  }
 }
 const legs=fittings.filter(f=>f.id==='canvas-deckchair'&&Math.abs(f.z-pz)<4);
 assert.equal(legs.length,2);
 for(const chair of legs){
  assert(chair.farModel);
  for(const x of [-.296,.296])for(const z of [-.39,.4])
   close(chair.y,coastalSandHeight(chair.x+x,chair.z+z),.003);
 }
 const knees=STATIC.filter(s=>s.obb&&s.h===1.38),posts=STATIC.filter(s=>s.radius===.284);
 assert.equal(knees.length,74);assert.equal(posts.length,38);
 for(const p of posts)assert(p.y0<coastalSandHeight(p.x0+.284,p.z0+.284)-.35);
 // Check the actual zinc mesh. Each base plate is flush against the
 // cap. Both outer bolt axes hit the crossbeam above the lower seat.
 const zinc=scene.getObjectByName('Pier knees and saddles').children.find(m=>m.name==='Weathered zinc');
 const surface=zinc.geometry.attributes.position;
 const near=(x,y,z)=>{
  for(let i=0;i<surface.count;i++)
   if(Math.abs(surface.getX(i)-x)<.0001&&Math.abs(surface.getY(i)-y)<.0001&&Math.abs(surface.getZ(i)-z)<.0001)return true;
  return false;
 };
 for(const s of [-1,1]){
  const z=pz+3.6*s;
  assert(near(1088+.311,.98,z+s*.303)&&near(1088-.311,.96,z-s*.303));
  assert(near(1088+.0925,1.132,z+s*.399)&&near(1088-.0925,1.318,z+s*.419));
  for(const j of [-1,1])assert(near(1088+.019,1.225+j*.053,z+s*.439));
 }
 const routeSolids=STATIC.filter(r=>r.h>.23&&r.z0<pz+1.1&&r.z1>pz-1.1);
 for(let x=1037;x<1173.45;x+=.06){
  const floor=route.find(r=>r.x0<=x&&r.x1>=x);
  assert(floor);
  for(const s of routeSolids)if(!s.walkIgnore&&s.h>floor.y+(s.walkRise??.15))
   assert(x+.36<s.x0||x-.36>s.x1,'route blocked at '+x+' '+JSON.stringify(s));
 }
 indexStatic();
 const at=new V3(1037,.25,pz);
 for(const direction of [1,-1])for(let i=0;i<1700;i++){
  const motion={startX:at.x,startZ:at.z,continuous:true};
  at.x+=direction*.08;
  const hit=collideWorld(at,.36,motion);
  at.y=groundY(at.x,at.z,at.y);
  assert(!hit,'physical walk obstructed at '+at.x+' '+at.y);
 }
 close(at.x,1037);close(at.y,.25);
 for(const side of [-1,1]){
  at.set(1148,1.6,pz+side*3.84);
  assert(collideWorld(at,.36,{startX:1148,startZ:pz+side*3.22,continuous:true}));
  assert(Math.abs(at.z-pz)<3.6&&at.x>1147);
 }
 const cloth=scene.children.filter(m=>m.name==='Pier bathing towel');
 assert.equal(cloth.length,2);assert(cloth.every(m=>m.visible));
 let lo=1,hi=0;
 for(const [i,m] of cloth.entries()){
  const pts=m.geometry.attributes.position,seat=legs[i].farModel;
  const feet=new THREE.Box3().setFromObject(seat);
  close(feet.min.y,legs[i].y);
  for(let j=0;j<pts.count;j++){
   const x=pts.getX(j),z=pts.getZ(j),gap=pts.getY(j)-coastalSandHeight(x,z);
   lo=Math.min(lo,gap);hi=Math.max(hi,gap);
   assert(x<feet.min.x&&Math.abs(z-pz)>1.95);
  }
 }
 assert(lo>.0006&&lo<.001&&hi<.034&&hi>.028);
 console.log('Pier linen distance to sand (m)',{lo,hi});
 const far={x:823,z:pz},nearby={x:1043,z:pz},night={...weather,hour:22};
 const look=x=>{camera.position.set(far.x,4,pz);camera.lookAt(x,0,pz);camera.updateMatrixWorld();};
 for(const hz of [24,30,60]){
  const hold=(sky,pos,state,dt=1/hz)=>{
   PierReview.tide(dt,sky,2,pos);
   assert(cloth.every(m=>m.visible===state));
   assert(legs.every(m=>m.farModel.visible));
  };
  look(1051);
  for(let k=0;k<=hz;k++)hold({...weather,hour:18+k/hz},nearby,true);
  hold(night,far,true,.37);
  look(600);hold(night,{x:941,z:pz},true);hold(night,far,false);
  hold(night,nearby,false);hold({...weather,rain:.9},far,false);
  look(1051);hold(weather,far,false);look(600);hold(weather,far,true);
 }
 function shader(m){
  const sh={...THREE.ShaderLib.standard,uniforms:{}};
  m.onBeforeCompile(sh);assert(!sh.fragmentShader.includes('undefined'));return sh;
 }
 const edgeShader=shader(strips[0].m);
 const tube=shader(guards[0].m),sleeve=shader(scene.getObjectByName('Pier rail sleeves').children[0].material);
 const linen=shader(cloth[0].material);
 for(const sh of [tube,sleeve]){
  assert.equal(sh.uniforms.zincWet,climateUniforms.uWetness);
  assert(sh.fragmentShader.includes('fwidth(zincUV)')&&sh.fragmentShader.includes('roughnessFactor=mix('));
  assert(!sh.fragmentShader.includes('uLamp'));
 }
 assert.equal(linen.uniforms.linenWet,climateUniforms.uWetness);
 assert.equal(linen.uniforms.uCover,climateUniforms.uCover);
 assert(linen.fragmentShader.includes('coverHeight(linenPoint.xz)'));
 assert(edgeShader.fragmentShader.includes('grainWear')&&edgeShader.vertexShader.includes('vWP='));
 const pileShader=shader(piles);
 assert(pileShader.fragmentShader.includes('pileTide')&&/^#define STANDARD/m.test(pileShader.fragmentShader));
 if(globalThis.CoastalSea){
  const storm=new CoastalWeather(172,13,'storm',()=>.5),eye={x:1088,z:pz};
  const tide=pileShader.uniforms.pileTide.value;
  const local=tide[8],other=tide[9],dry=tide[2];
  assert(pileShader.fragmentShader.includes('dot(offset,tide.zw)'));
  let difference=0;
  const log=[];
  for(let i=0;i<=540;i++){
   const t=40+i/30,previous=local.y;
   PierReview.tide(1/30,storm,t,eye);
   const sea=CoastalSea.sample(1088,pz-3.6,t,storm);
   close(local.x,sea.y);close(local.z,sea.slopeX);close(local.w,sea.slopeZ);
   close(other.x,CoastalSea.sample(1088,pz+3.6,t,storm).y);
   assert.equal(dry.x,-1);assert.equal(dry.y,-1);
   difference=Math.max(difference,Math.abs(local.x-other.x));
   if(i)close(local.y,Math.max(local.x,previous-.032/30));
   if([92,180,298,540].includes(i))log.push([t,local.x,local.y].map(x=>+x.toFixed(4)));
  }
  assert(difference>.1&&log[0][1]>.35&&log[1][2]>log[1][1]+.2);
  assert(log[2][1]>.25&&log[2][1]===log[2][2]&&log[3][2]<.12);
  PierReview.tide(.03,storm,64,eye);
  PierReview.tide(.03,weather,85,{x:1088,z:50});
  PierReview.tide(.03,weather,86,eye);
  close(local.x,local.y);
  console.log('Pier time, water level and retained wet height',log);
 }else assert(pileShader.fragmentShader.includes('tideAt('));
 for(const kind of ['palm','fronds']){
  const tree=new THREE.MeshStandardMaterial(),depth=new THREE.MeshDepthMaterial();
  for(const m of [tree,depth]){
   forestSurface(m,kind);
   const sh={...THREE.ShaderLib[m===tree?'standard':'depth'],uniforms:{}};
   m.onBeforeCompile(sh);
   assert(sh.vertexShader.includes(PierReview.growth));
   assert(sh.vertexShader.includes('smoothstep(1.4,10.57,position.y)'));
   assert.equal(sh.uniforms.uWind,climateUniforms.uWind);
  }
 }
 buildSandTiles=noop;globalThis.northBeachSpit=noop;
 const water=shader(oceanBuilder().material);
 assert(water.fragmentShader.includes('quayFrame[4]'));
 for(const key of ['pileShade','pierCover','uMoonLight','fwidth(rayToSky)','inFrame'])assert(water.fragmentShader.includes(key));
 const marks=CoastalGround.newImpressions();
 const observer={x:1084,z:325},shore=(x,z)=>CoastalGround.shoreDistance(x,z,WATERT.value,3);
 const edge=1084-shore(1084,325);
 for(const x of [edge-8,edge-1.9,edge-.21])marks.add(x,325,.5,-1,.93,true);
 for(let i=0;i<350;i++){
  WATERT.value=i/60;
  marks.update(i>60?{x:810,z:420}:observer,1/60,0,shore,16);
 }
 assert.equal(marks.marks.length,2);assert(marks.marks[0].depth<marks.marks[1].depth);
 marks.update({x:edge-8,z:325},.1,0,shore,16);
 assert.equal(marks.uniforms.hasTracks.value,1);assert(marks.data.some(x=>x>10));
 marks.dispose();
 let triangles=0,draws=0;
 scene.traverse(m=>{if(m.isMesh){draws++;triangles+=m.geometry.index?m.geometry.index.count/3:m.geometry.attributes.position.count/3;}});
 assert(triangles<=71500&&draws<=36);
 console.log('Pier route, guards, supports, chairs, turnover, shadow, wave wash and substrate passed',
  {boards:boards.length,knees:knees.length,posts:posts.length,triangles,draws});
`);

// r128 reads quantized stock suit attributes as raw integers in CPU
// boneTransform. Decode a private view for measurements only.
function solePoints(c){
 let mesh;
 c.model.traverse(m=>{if(m.isSkinnedMesh&&m.material.name==='m013_body')mesh=m;});
 const attrs={...mesh.geometry.attributes},copy=Object.create(mesh);
 for(const [key,scale] of [['position',32767],['skinWeight',255]]){
  const a=attrs[key];
  if(a.normalized)attrs[key]=new THREE.Float32BufferAttribute(Array.from({length:a.count*a.itemSize},(_,i)=>
    a[['getX','getY','getZ','getW'][i%a.itemSize]](Math.floor(i/a.itemSize))/scale),a.itemSize);
 }
 copy.geometry={attributes:attrs};
 const ids=[];
 for(let i=0;i<attrs.skinIndex.count;i++){
  const name=mesh.skeleton.bones[attrs.skinIndex.getX(i)].name;
  if(/_(Foot|Toe0)$/.test(name))ids.push(i);
 }
 assert(ids.length>40);
 const point=new THREE.Vector3();
 return ()=>{
  let low=Infinity;
  for(const i of ids){
   copy.boneTransform(i,point).applyMatrix4(mesh.matrixWorld);
   low=Math.min(low,point.y-ctx.groundY(point.x,point.z));
  }
  return low;
 };
}
async function crossing(){
 require('./player-wardrobe-test.js');
 const V=THREE.Vector3,loader=new THREE.GLTFLoader(),trial=ctx.PierReview;
 const seat=(await loader.loadAsync('models/scenery/canvas-deckchair.glb')).scene;
 const bounds=new THREE.Box3().setFromObject(seat),size=bounds.getSize(new V()),centre=bounds.getCenter(new V());
 let rubber;
 seat.traverse(m=>{if(m.material?.name==='Black rubber ferrule')rubber=m;});
 assert(rubber);
 for(const f of run('legs')){
  const supports=new Set(),points=rubber.geometry.attributes.position;
  for(let i=0;i<points.count;i++){
   const p=new V().fromBufferAttribute(points,i).applyMatrix4(rubber.matrixWorld);
   if(p.y>bounds.min.y+.0001)continue;
   p.sub(centre).divide(size).multiply(new V(...f.dims));
   const y=f.y+p.y+f.dims[1]/2;
   assert(Math.abs(y-ctx.coastalSandHeight(f.x+p.x,f.z+p.z))<.001);
   supports.add([Math.sign(p.x),Math.sign(p.z)].join(','));
  }
  assert.equal(supports.size,4);
 }
 run(read('js/scenery/urban-planting.js'));
 for(const id of ['coastal-date-palm','palm-distant']){
  const palm=(await loader.loadAsync('models/scenery/'+id+'.glb')).scene;
  let bark;
  palm.traverse(m=>{if(m.material?.name==='Palm trunk scars')bark=m.geometry;});
  const points=ctx.UrbanPlanting.trunk(bark,true,id==='coastal-date-palm').attributes.position;
  for(const [k,[x,z,s]] of run('PALMS').entries()){
   const radius=run('trunks')[k].radius;
   if(!radius)continue;
   const v=Math.sin(x*7.513+z*3.19),wide=s*Math.max(1+.08*v,1+.06*v);
   let below=0;
   for(let i=0;i<points.count;i++){
    const y=points.getY(i);
    if(y>.38)continue;
    const flare=1+.196*(1-THREE.MathUtils.smoothstep(y,-.05,.38))**2;
    assert(Math.hypot(points.getX(i),points.getZ(i))*wide*flare<=radius+.005);
    if(y<-.04)below++;
   }
   assert(below>=8);
  }
 }
 ctx.anim=await loader.loadAsync('models/anim_x.json');ctx.avatar=await loader.loadAsync('models/Male_Adult_07.json');
 run('const CV=V3,LOWSHADOW=false;');run(read('js/residents/chars.js'));run(read('js/residents/player-study.js'));
 run("addAnimSource('x',anim,0,null);addTemplate('Male_Adult_07',avatar,'player','x',{idle:'idle',walk:'walk',run:'run',talk:'agree'})");
 const c=ctx.makeChar('Male_Adult_07'),gapAt=solePoints(c),pz=430.08;
 const ground=ctx.groundY,main=read('js/main.js');
 assert(main.includes('PierReview?.unpose()')&&main.includes('PierReview?.footing(player)'));
 for(const hz of [24,30,60]){
  let low=1,hi=-1,drift=0,peak=0,count=0;
  for(const [x,z,dx,dz,speed,distance] of [
   [1058,pz,1,0,1.45,7.3],[1065.3,pz,-1,0,1.45,7.3],[1058,pz-1.7,1,.32,.76,5.9],
   [1055,pz-2.2,0,1,1.24,4.5],[1055,pz+2.2,0,-1,1.24,4.5],
   [1055,pz-2.2,1,1,.76,6.4],[1055,pz+2.2,1,-1,.76,6.4]
  ]){
   const pos=new V(x,ground(x,z),z),p={pos,c,pace:speed,hp:100},dir=new V(dx,0,dz).normalize();
   c.root.position.copy(pos);c.yaw=Math.atan2(dx,dz);c.mixer.setTime(0);
   let lock,last,anchor,stalled=false;
   for(let d=0;d<distance;){
    trial.unpose();
    const dt=!stalled&&d>(dx?2.5:.93)?.124:1/hz;stalled||=dt>.11;
    const motion={startX:pos.x,startZ:pos.z,dt};
    d+=dt*speed;pos.addScaledVector(dir,speed*dt);
    assert(!ctx.collideWorld(pos,.36,motion),'blocked '+JSON.stringify(pos));
    pos.y=ground(pos.x,pos.z,pos.y);
    const r=c.root;
    r.position.set(pos.x,r.position.y+(pos.y-r.position.y)*Math.min(1,dt*12),pos.z);
    ctx.updChar(c,speed,dt,true);trial.footing(p);r.updateMatrixWorld(true);
    const lip=Math.abs(dz)===1,edge=lip?(pos.z<pz?428.89:431.27):1059.86;
    if(lip?Math.abs(pos.z-edge)>.455:pos.x<1059.35||pos.x>1064.6)continue;
    const k=Math.floor(((lip?pos.z:pos.x)-edge)/(lip?.46*Math.abs(dir.z):.46)),side=k&1?'Right':'Left';
    const tip=c.bones[side+'Foot'].getWorldPosition(new V());
    if(lock===k)drift=Math.max(drift,tip.distanceTo(anchor));
    else{anchor=tip;lock=k;}
    const base=c.bones.LeftThigh.getWorldPosition(new V()).y;
    if(last&&dt<.11)peak=Math.max(peak,Math.abs(last-base)*hz);last=base;
    const gap=gapAt();
    low=Math.min(low,gap);hi=Math.max(hi,gap);count++;
   }
   trial.unpose();assert(stalled);assert.equal(c.model.position.y,0);
  }
  console.log('Pier sole gap, stance drift, vertical speed',{hz,count,low,hi,drift,peak});
  assert(count>hz*10&&low>-.001&&hi<.006&&drift<.002&&peak<1);
 }
}
crossing().catch(e=>{console.error(e);process.exitCode=1;});
