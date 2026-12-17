// South windows with the shipped market shell, room uniforms, fixed displays,
// transoms, entry doors and walking tests. No renderer or remote assets.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),noop=()=>{};
for(const page of ['index','workshop']){
 const html=fs.readFileSync(path.join(__dirname,'..',page+'.html'),'utf8');
 const supply=html.indexOf('js/places/supply-review.js');
 assert(supply>0&&html.indexOf('js/places/market-frontage.js')>supply);
}
function build(review){
 const labels=[],context=vm.createContext({THREE,console,assert,noop,URLSearchParams,labels,location:{},
  document:{createElement:()=>({getContext:()=>({
   fillText(text){labels.push(text);},fillRect:noop,strokeRect:noop,save:noop,restore:noop,
   translate:noop,rotate:noop,scale:noop,beginPath:noop,arc:noop,fill:noop,
   createRadialGradient:()=>({addColorStop:noop})
  })})}});
 const run=s=>vm.runInContext(s,context);
 function load(file,from,to){
  const s=fs.readFileSync(path.join(__dirname,'../js',file+'.js'),'utf8');
  if(!from)return run(s);
  const a=s.indexOf(from),b=s.indexOf(to,a+1);assert(a>=0&&b>a);run(s.slice(a,b));
 }
 load('buildings/shop-geometry');
 const gates=review?[['[::1]','?supply=review'],['127.0.0.1','?supply=review']]:
  [['localhost','?supply=no'],['example.org','?supply=review'],['localhost','']];
 for(const [hostname,search] of gates){
  Object.assign(context.location,{hostname,search});
  load('places/supply-review');load('places/market-frontage');assert.equal(!!context.MarketFrontage,review);
 }
 run(`
  const V3=THREE.Vector3,scene=new THREE.Scene(),m=new THREE.MeshStandardMaterial(),MAT={darkMetal:new THREE.MeshStandardMaterial(),whiteMetal:m,roof:m,stone:m,metal:m};
  const CELL=64,N=16,HALF=8,W=N*CELL,STATIC=[],ROAD_SECTIONS={local:{parking:7}},STREET={materials:{}},PROPSPOTS=[];
  const blocks=Array.from({length:256},(_,i)=>({i:i>>4,j:i%16,bld:[],residual:[]}));
  const lerp=THREE.MathUtils.lerp,clamp=THREE.MathUtils.clamp,lin=c=>new THREE.Color(c).convertSRGBToLinear(),groundY=()=>.17;
  const facadePlane=noop,caseCamera={focus:new V3(351,1,370)},QUALITY={level:2};
 `);
 load('core','const buckets=new Map();','function flushBuckets(');
 load('world','function plainBox(','const ATLAS=');
 load('world','const SIDEANG=','const PASTEL=');
 load('game','function indexStatic(','function collideWorld(');
 load('scenery/scenery','const OUTDOOR_MODELS=','function outdoorModelInView(');
 for(const id of ['city-view','buildings/access','buildings/interiors','buildings/shop-architecture',
  'scenery/city-detail','scenery/city-fixtures','city-works'])load(id);
 run(`
  const w=CITY_WORKS;
  w.signs={};w.m={stone:m,floor:m,brick:m,marketFloor:m,soffit:m,service:m,iron:m,lamp:m,canvas:[m,m]};
  INTERIORS.materials={darkWood:m,cream:m};CITY_DETAIL.shopFinish=new THREE.MeshStandardMaterial();
  worksPlacard=worksFurniture=buildFlats=buildLift=worksRoofTank=noop;
  buildMarket(blocks[5*N+5]);finishCityDetail();indexStatic();
  const crates=OUTDOOR_MODELS.filter(p=>p.id==='produce-crate');
  const crateBatch=[...CITY_DETAIL.fallbacks.values()].find(b=>b.geo.index===detailPrototype('produce-crate').index);
  const frontCrates=crates.filter(p=>p.z>370);
  assert.equal(crates.length-frontCrates.length,4);
  assert.equal(crateBatch.items.length,crates.length);
  for(const p of crates){
   assert(crateBatch.items.some(i=>i.M.elements[12]===p.x&&i.M.elements[14]===p.z));
   const n=crateBatch.mesh.count;p.fallback(false);assert.equal(crateBatch.mesh.count,n-1);
   p.fallback(true);assert.equal(crateBatch.mesh.count,n);
  }
  const goods=OUTDOOR_MODELS.filter(p=>['grocery-cooler','pantry-shelf','patisserie-case'].includes(p.id));
  assert.deepEqual([...goods.map(p=>p.id)].sort(),[
   ...Array(3).fill('grocery-cooler'),...Array(8).fill('pantry-shelf'),...Array(5).fill('patisserie-case')]);
 `);
 return run;
}
build(false)(`
 const prints=[...buckets.values()].filter(b=>b.mat===CITY_DETAIL.shopFinish).flatMap(b=>b.geos);
 assert.equal(prints.filter(g=>g.type==='PlaneGeometry').length,10);
 assert.equal(prints.filter(g=>g.type==='CylinderGeometry').length,2);
 assert(![...buckets.values()].some(b=>/^Market (enamel|window)/.test(b.mat.name)));
 assert.equal(frontCrates.length,4);
 for(const x of [334.1,346.6])for(const dx of [-.77,.27])
  assert(frontCrates.some(p=>p.x===x+dx&&p.z===370.62&&p.y===.17+.79));
`);
const run=build(true);
run(`
 assert.equal(frontCrates.length,0);
 assert(!crateBatch.items.some(i=>i.M.elements[14]>370));
 const room=SHOP_ROOMS[0],frontage=new THREE.Group(),wall=new THREE.Group();
 assert.deepEqual([...labels.slice(-4)],['TIDELINE MARKET','FRESH FRUIT','HARBOUR BAKERY','BREAD']);
 let triangles=0,bytes=0;
 for(const bucket of buckets.values()){
  const material=bucket.mat,front=/^Market (enamel|window)/.test(material.name);
  if(material===CITY_DETAIL.shopFinish)assert(bucket.geos.every(g=>g.type==='CylinderGeometry'));
  if(!front&&material!==MAT.darkMetal)continue;
  const mesh=CityView.batch(bucket,mergeGeos),geo=mesh.geometry;
  (front?frontage:wall).add(mesh);
  if(!front)continue;
  assert(bucket.geos.every(g=>g.userData.nearDetail));
  for(const attr of Object.values(geo.attributes)){
   assert(attr.array.every(Number.isFinite));bytes+=attr.array.byteLength;
  }
  bytes+=geo.index.array.byteLength;
  assert.equal(material.side,THREE.FrontSide);
  const shader={...THREE.ShaderLib.standard,uniforms:{}};material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.shopPower,room.uniforms.shopPower);
  if(material.name==='Market window joinery')assert(shader.fragmentShader.includes('roughnessFactor=.41'));
  triangles+=geo.index.count/3;
 }
 assert.equal(frontage.children.length,2);assert(triangles<14000);
 assert.equal(frontage.children[0].material.map,frontage.children[1].material.map);
 const {width,height}=frontage.children[0].material.map.image;
 assert.equal(width,512);assert.equal(height,512);
 // The two entire batches disappear and return together at each quality.
 for(const level of [0,1,2])for(const z of [369,600,376]){
  CityView.collect(new V3(346,1.6,z),level);
  for(const {visible,geometry} of frontage.children){
   assert.equal(visible,z!==600);
   assert.equal(geometry.drawRange.count,visible?geometry.index.count:0);
  }
  assert.equal(crateBatch.mesh.count,4);
 }
 const near=(a,b)=>assert(Math.abs(a-b)<.00005,a+' vs '+b);
 function hit(x,y,z,dx,dy,dz,root=frontage){
  const ray=new THREE.Raycaster(new V3(x,y,z),new V3(dx,dy,dz).normalize());
  return ray.intersectObject(root,true)[0];
 }
 for(const x of [333.918,346.082,352.175,368.361]){
  assert(blocks[5*N+5].bld.some(b=>b.x0<=x-.56&&b.x1>=x+.56&&b.z0<=372.735&&b.z1>=372.82&&
   b.y0<=2.279&&b.h>=2.979),'sign and fixings inside solid return');
  for(const s of [-1,1]){
   const view=u=>hit(x+s*u,2.435,373+s*3,0,0,-s);
   const mid=view(0);
   near(mid.point.z,372.761+s*.021);
   assert(view(-.5).uv.x<mid.uv.x&&mid.uv.x<view(.5).uv.x,'lettering runs left to right');
   assert.equal(Math.floor((1-mid.uv.y)*512/96),(x<350?0:2)+(s===1?0:1));
   assert((hit(x+s*.56,2.435,374,0,0,-1,wall)?.distance??Infinity)>1.3,'clear of mullions');
   const u=x+s*.411;
   near(hit(u,2.7,372,0,0,1).point.z,372.752);
   near(hit(u,2.955,372,0,0,1,wall).point.z,372.82);
   near(hit(u,2.955,373,0,0,-1).point.z,372.82);
   near(hit(u,2,372.761,0,1,0).point.y,2.279);
  }
 }
 for(const x of [334.1,346.6]){
  for(const s of [-1,1]){
   near(hit(x+s*1.37,0,370.62,0,1,0).point.y,.17);
   near(hit(x+s*1.37,2,370.62,0,-1,0).point.y,.96);
  }
  near(hit(x,.28,370.62,0,1,0).point.y,.292);
  near(hit(x,.6,370.62,0,-1,0).point.y,.338);
  near(hit(x,.55,369,0,0,1).point.z,370.61);
  near(hit(x+.08,.55,372,0,0,-1).point.z,371.123);
  const handed=x<340?1:-1;
  near(hit(x+handed*.69,.6,370.365,0,-1,0).point.y,.353);
  near(hit(x-handed*.75,.65,370.35,0,-1,0).point.y,.518);
 }
 // Recover the fruit from its peel UVs in the actual production buffer.
 const peel=uv=>uv.x>.39&&uv.x<.64&&uv.y<.13;
 const wood=frontage.children.find(c=>c.material.name==='Market window joinery');
 const {position,uv}=wood.geometry.attributes,fruit=[];
 for(const pane of [333.918,346.082])for(const side of [-1,1]){
  const x=pane+.285*side,z=370.62-.028*side;
  near(hit(x,1.4,z+.17,0,-1,0).point.y,1.046);
  near(hit(x,1.4,z-.17,0,-1,0).point.y,1.046);
  near(hit(x+.266,1.4,z,0,-1,0).point.y,1.08);
  near(hit(x,.97,z,0,-1,0).point.y,.96);
  for(const edge of [-1,1]){
   const u=x+.273*edge;
   assert((hit(u,1.1,374,0,0,-1,wall)?.distance??Infinity)>3,'tray behind a mullion');
   near(hit(u,1.4,z+.25,0,-1,0).point.y,.96);
  }
  for(let j=-1;j<=1;j++)for(const dx of j?[-.202,-.101,0,.101,.202]:[-.168,-.066,.048,.159]){
   const u=x+dx,v=z+.105*j,seat=j?1.014:1.07;
   const top=hit(u,1.4,v,0,-1,0);
   assert(top.point.y>seat+.06&&top.point.y<seat+.13);
   // From inside the board the first outward-facing hit is the fruit's foot.
   near(hit(u,seat-.002,v,0,1,0).point.y,seat);
   near(hit(u+.049,seat+.004,v,0,-1,0).point.y,seat);
   assert(STATIC.some(b=>b.x0<=u&&b.x1>=u&&b.z0<=v&&b.z1>=v&&
    Math.abs(b.y0-.96)<1e-6&&b.h>=seat+.07&&b.h<seat+.11));
   if(j){
    const aim=seat+.063;
    const eye=hit(u,1.6,z+6*j,0,aim-1.6,v-z-6*j);
    assert(eye&&peel(eye.uv)&&Math.abs(eye.point.z-v)<.056,'visible fruit from street and aisle');
   }
   fruit.push({u,v,x,z,seat,bounds:new THREE.Box3()});
  }
 }
 const owners=new Map();
 for(let k=0;k<uv.count;k++)if(peel(new THREE.Vector2().fromBufferAttribute(uv,k))){
  const p=new V3().fromBufferAttribute(position,k);
  const sample=fruit.find(f=>Math.abs(p.x-f.u)<.0505&&Math.abs(p.z-f.v)<.0525);
  assert(sample,'fruit outside seat');sample.bounds.expandByPoint(p);owners.set(k,sample);
 }
 const indices=wood.geometry.index.array;
 for(let k=0;k<indices.length;k+=3){
  const a=owners.get(indices[k]),b=owners.get(indices[k+1]),c=owners.get(indices[k+2]);
  assert(a===b&&a===c,'a triangle crosses seats');
 }
 for(const [i,f] of fruit.entries()){
  const {min,max}=f.bounds;
  near(min.y,f.seat);assert(max.y>f.seat+.073);
  assert(min.x>f.x-.256&&max.x<f.x+.256&&min.z>f.z-.1575&&max.z<f.z+.1575);
  for(const other of fruit.slice(i+1))assert(!f.bounds.intersectsBox(other.bounds));
 }
 const blocked=([startX,startZ],[x,z])=>sweepWalk({x,z,y:.17},.36,{startX,startZ,continuous:true},true);
 function path(...points){
  points.slice(1).forEach((b,i)=>assert(!blocked(points[i],b)&&!blocked(b,points[i]),points[i]+' to '+b));
 }
 for(const x of [340,360])assert(blocked([x,374],[x,371]));
 path([331,372],[372,372]);
 ACCESS.doors.forEach(d=>d.phase=1);
 path([340,374],[340,365],[342.8,365],[342.8,362.1],[352,362.1],[364,361.98]);
 path([360,374],[360,363],[364,363],[364,361.98]);
 path([329,360.5],[332.5,360.5],[332.5,349],[337,349],[337,347.8]);
 path([330.9,369],[352,369],[352,362.1]);
 path([352,369],[372,369]);path([331,372],[338,372]);path([341,372],[358,372]);path([361,372],[372,372]);
 for(const x of [334.1,346.6])assert(blocked([x,369],[x,371]));
 console.log('Market frontage',triangles,'triangles,',bytes,'geometry bytes, 2 batches, one 512² atlas.',
  fruit.length,'seated fruit, eight print orientations, fallback, original and routes checked.');
`);
