// Ground, weather, walk and instancing check for the private Lantern Lane
// planting trial. Includes all residential frontages and both pole rows.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const script=id=>fs.readFileSync(path.join(__dirname,'../js',id+'.js'),'utf8');
const src=script('streets/lantern-gardens');
const off={};
vm.runInNewContext(src,off);assert.equal(off.LanternGardens,null);
const ctx=vm.createContext({THREE,console,assert,CompactCity:{width:448},URLSearchParams});
THREE.TextureLoader.prototype.load=function(name,done){
 assert(['tex/rose-leaf.png','tex/sycamore-spray.png'].includes(name));
 assert(fs.statSync(path.join(__dirname,'..',name)).size>2048);
 const t=new THREE.Texture();queueMicrotask(()=>done(t));return t;
};
const run=s=>vm.runInContext(s,ctx);
function take(file,from,to){
 const s=script(file),start=s.indexOf(from),end=s.indexOf(to,start);
 assert(start>=0&&end>start);run(s.slice(start,end));
}
take('core','const clamp=','const isMobile=');
take('core','const WETCODE=','const PP=');
take('core','const buckets=','function flushBuckets(');
take('game','function sweepFootprint(','function sweepWalk(');
run('const WEATHER_ORIGIN=-32,WEATHER_MAP_SIZE=1024,WEATHER_CELL=2;');
take('environment/atmosphere','const climateUniforms=','let weatherCover=');
for(const id of ['environment/microclimate','scenery/urban-planting','scenery/city-vegetation','streets/lantern-services'])run(script(id));
run(src);
// Keep the real plot subdivision and the random stream used in each house.
// Only suppress the architectural meshes and interior furniture.
run(script('buildings/shop-geometry'));
run(script('streets/lantern-lane').replace(/ function look\(\)\{[\s\S]*?(?= function house\()/,
 'const noop=()=>{},look=()=>({}),watch=noop,appliance=noop,patchGrid=noop,tag=noop,kit=()=>new Proxy({},{get:()=>noop});'));
run(`
 const noop=()=>{},CITY_WORKS={m:{}},STREET={steps:[]},INTERIORS={emitters:[]},weatherCeilings=[];
 const RoomFurniture={},RetailFixtures={},StreetFurniture={furnish:noop},worksModel=noop;
 const lotFace=()=>({matrix:new THREE.Matrix4()}),lrect=noop,registerDoor=noop,worksSign=noop,worksPlacard=noop;
 const scene=new THREE.Scene(),STATIC=[],QUALITY={level:2},WATERT={value:0},REFL={uniforms:{},waterBounds:[]};
 const keyDirection=new V3(-.76,.41,.36).normalize();
 for(const i of [2,3])LanternLane.build({i,j:4,z0:264,z1:312,bld:[]});
 const lane=LanternLane,{homes}=lane;
 assert.equal(homes.length,16);
 const before=SEED;
 LanternGardens.build(lane,homes);
 assert.equal(before,SEED,'the plant layout must not reseed traffic or furnishings');
 const old=[STATIC.length,buckets.size,CITY_FOREST.sectors.length];
 LanternGardens.build(lane,homes);
 assert.deepEqual([STATIC.length,buckets.size,CITY_FOREST.sectors.length],old);
 assert.equal(CITY_FOREST.sectors.length,6);
 const pots=STATIC.filter(r=>r.h<1),trees=STATIC.filter(r=>r.h>=1);
 console.log('Installed',pots.length,'pots and',trees.length,'trees');
 assert(pots.length>=48&&pots.length<=90&&trees.length===homes.filter(h=>h.garden).length);
 for(const o of STATIC){
  const x=(o.x0+o.x1)*.5,z=(o.z0+o.z1)*.5,s=Math.sign(z-lane.center(x));
  const h=homes.find(h=>h.x0<=x&&h.x1>=x&&h.s===s);
  assert(h&&o.y0===.15&&o.h>.3);
  assert(Math.abs(h.gate-x)>1.2+o.radius);
  for(const [px,side] of LanternServices.sites)if(side===s)
   assert(Math.hypot(px-x,lane.center(px)+s*2.36-z)>o.radius+.22);
  if(o.h<1){
   if(s>0)assert(o.x1<232.88||o.x0>235.13,'bicycle berth clear');
   const offset=Math.abs(z-lane.center(x));
   assert(offset>=2.48&&offset<=2.84&&offset-o.radius>2.30);
   assert((h.fenceZ-z)*s>o.radius+.14);
   assert(sweepFootprint(x,lane.center(x),0,s*3.1,.36+o.radius,x,z,0,0));
   for(const p of pots)if(p!==o)assert(Math.hypot((p.x0+p.x1)*.5-x,(p.z0+p.z1)*.5-z)>p.radius+o.radius+.035);
  }
  for(const gate of homes){
   const dz=gate.s*5;
   assert(!sweepFootprint(gate.gate,lane.center(gate.gate),0,dz,.36+o.radius,x,z,0,0));
  }
 }
`);
function inspect(g){
 const p=g.attributes.position;
 for(const a of Object.values(g.attributes)){
  assert(a.array.every(Number.isFinite));assert.equal(a.count,p.count);
 }
 assert(g.index.count%3===0&&g.index.array.every(i=>i<p.count));
}
function shader(mat){
 const sh={...THREE.ShaderLib[mat.isMeshDepthMaterial?'depth':'standard'],uniforms:{}};
 mat.onBeforeCompile(sh);
 assert(!/undefined|NaN/.test(sh.vertexShader+sh.fragmentShader));return sh;
}
const buckets=run('[...buckets.values()]');
assert.equal(buckets.length,2);
let fixed=0;
for(const b of buckets){
 const g=ctx.mergeGeos(b.geos);
 inspect(g);fixed+=g.index.count/3;
 if(b.mat.transparent){
  assert.equal(g.attributes.color.itemSize,4);assert(!b.mat.depthWrite);
 }else{
  assert(shader(b.mat).fragmentShader.includes('uWetness'));
  g.computeBoundingBox();assert(Math.abs(g.boundingBox.min.y-.15)<.0001);
 }
}
console.log('Static triangles',fixed);
const laneCentre=run('lane.center'),homes=run('homes');
const sectors=run('CITY_FOREST.sectors.slice()');
const p=new THREE.Vector3();
for(const s of sectors){
 const name=s.lods[0].children[0].geometry.name;
 let min=Infinity,rear=Infinity,over=0,peak=0;
 for(const tier of s.tiers){
  const [mesh]=tier.group.children;
  assert(mesh.isInstancedMesh&&mesh.receiveShadow&&mesh.customDepthMaterial);
  const g=mesh.geometry;inspect(g);
  const colour=shader(mesh.material),shadow=shader(mesh.customDepthMaterial);
  const bend=colour.vertexShader.match(/vec3 az=[\s\S]*?(?=#include <morphtarget_vertex>)/)[0].trim();
  assert(shadow.vertexShader.includes(bend));assert.equal(colour.uniforms.uWind,shadow.uniforms.uWind);
  assert(colour.fragmentShader.includes('uSnowCover'));
  for(const r of s.roots){
   const h=homes.find(h=>r.x>=h.x0&&r.x<=h.x1&&h.s===Math.sign(r.z-laneCentre(r.x)));
   const vertices=g.attributes.position;
   for(let j=0;j<vertices.count;j++){
    p.fromBufferAttribute(vertices,j).applyMatrix4(r.matrix);
    const d=(p.z-laneCentre(p.x))*h.s;
    const wall=(h.fenceZ-p.z)*h.s;
    assert(Math.abs(wall)>.115||p.y>h.height+.08,'fence and cap clear');
    if(wall>0&&wall<.45&&p.y<1.63)assert(Math.abs(p.x-h.gate)>1.12,'gate and nameplate clear');
    if(p.y<2.15)min=Math.min(min,d);
    rear=Math.min(rear,(h.front-p.z)*h.s);
    over=Math.max(over,(h.fenceZ-p.z)*h.s);
    peak=Math.max(peak,p.y);
   }
  }
 }
 console.log(name,s.roots.length,s.lods.map(g=>g.children[0].geometry.index.count/3),[min,rear,over,peak].map(a=>+a.toFixed(3)));
 assert(min>2.16&&rear>.32&&peak<4.9);
}
setImmediate(()=>{
 for(const s of sectors)for(const tier of s.tiers){
  const [m]=tier.group.children;
  assert(m.material.map&&m.material.map===m.customDepthMaterial.map);
  assert.equal(m.material.alphaTest,m.customDepthMaterial.alphaTest);
  assert(shader(m.material).fragmentShader.includes('if(vUv.y>'));
  assert(shader(m.customDepthMaterial).fragmentShader.includes('if(vUv.y>'));
 }
});
run(`
 const camera=new THREE.PerspectiveCamera(58,16/9,.05,1200);
 for(const q of [0,2]){
  QUALITY.level=q;
  let peak=0,calls=0;
  for(let x=141;x<=244;x+=2)for(const d of [-1,1]){
   camera.position.set(x,1.72,lane.center(x));
   camera.lookAt(x+d*6,1.55,lane.center(x+d*6));camera.updateMatrixWorld();
   prepareForestView(camera);
   let n=0,c=0;
   for(const s of CITY_FOREST.sectors)for(const g of s.lods)if(g.visible)
    for(const m of g.children){n+=m.count*m.geometry.index.count/3;c++;}
   peak=Math.max(n,peak);calls=Math.max(c,calls);
  }
  console.log('Level',q,'maximum plant triangles',peak,'calls',calls);
  assert(peak>0&&peak<85000&&calls<=18);
 }
 collectForest({x:300,z:60},null);
 assert(CITY_FOREST.sectors.every(s=>s.lods.every(g=>!g.visible)));
`);
// Exercise both grass generators, tree and bench spacing, all three meadow
// tiers, and the kiosk exclusion against the actual Park Street path layout.
take('world','function park(B)','function streetProps(');
run('globalThis.PlantingReview={};');
run(script('scenery/compact-foliage'));
run(`
 const b={i:4,j:4,x0:264,x1:312,z0:264,z1:312,park:true};
 const blocks=[b],TREES=[],PROPSPOTS=[],PALMS=[],GARDENS={houses:[]},cyl=noop,topQuad=noop;
 const MAT={stone:new THREE.MeshStandardMaterial()},blockOf=()=>b;
 SEED=4242+4*7381+4*7793+16*127;
 park(b);
 const beforeMeadow=SEED;
 plantVergeGrasses();
 assert.equal(SEED,beforeMeadow);
 const kiosk=LanternGardens.reserved;
 assert(kiosk(304,288)&&!kiosk(299,288));
 for(const m of scene.children.filter(m=>!m.isInstancedMesh&&m.geometry?.attributes.bladeRoot)){
  const p=m.geometry.attributes.position;
  for(let j=0;j<p.count;j++)assert(!kiosk(p.getX(j),p.getZ(j)));
 }
 const grass=CITY_FOREST.verge;
 for(const x of [300,303,306])for(const z of [282,286,290,294]){
  grass.update({x,y:.17,z});
  const a=grass.mesh.instanceMatrix.array;
  for(let i=0;i<grass.mesh.count;i++)assert(!kiosk(a[i*16+12],a[i*16+14],.24));
 }
 const meadow=CITY_FOREST.sectors.filter(s=>s.lods[0].children[0].material.name.includes('meadow and tree shade'));
 assert.equal(meadow.length,3);
`);
const runPark=run("b");
for(const s of run('meadow')){
 const parts=s.lods.map(g=>g.children[0].geometry);
 console.log(parts[0].name,s.roots.length,'groups, tier triangles',parts.map(g=>g.index.count/3));
 assert(s.roots.length>=3);
 for(const g of parts){
  inspect(g);
  const a=g.attributes.position;
  for(const root of s.roots){
   assert.equal(root.matrix.elements[13],.17);
   for(let j=0;j<a.count;j++){
    p.fromBufferAttribute(a,j).applyMatrix4(root.matrix);
    assert(!ctx.LanternGardens.reserved(p.x,p.z,.14),'kiosk protected');
    assert(ctx.CoastalGround.onVerge(runPark,p.x,p.z,.1),'keep off paving and fountain ring');
   }
  }
 }
}
setImmediate(()=>run(`
 for(const s of CITY_FOREST.sectors.slice(6))for(const p of s.roots)assert(!kiosk(p.x,p.z,.76));
 let peak=0,calls=0;
 for(const [x,z] of [[270,289],[279,272],[286,299],[295,300],[305,287]]){
  for(let j=0;j<18;j++){
   const a=j*Math.PI/9;
   camera.position.set(x,1.7,z);camera.lookAt(x+Math.cos(a),1.62,z+Math.sin(a));camera.updateMatrixWorld();
   prepareForestView(camera);
   let n=0,c=0;
   for(const s of meadow)for(const g of s.lods)if(g.visible)
    for(const m of g.children){n+=m.count*m.geometry.index.count/3;c++;}
   calls=Math.max(c,calls);peak=Math.max(peak,n);
  }
 }
 console.log('Park meadow maximum triangles',peak,'calls',calls);
 assert(peak>0&&calls<=9);
`));
