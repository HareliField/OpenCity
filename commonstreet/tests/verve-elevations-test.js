// Seven live lots with real storey, opening, furniture, glazing and roof geometry.
// No renderer, ground-floor merchandising, or out-of-bounds skyline in this check.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const ctx=vm.createContext({THREE,console,assert});
const run=src=>vm.runInContext(src,ctx);
function load(name,start,end){
 const src=fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8');
 if(!start)return run(src);
 const a=src.indexOf(start),b=src.indexOf(end,a+1);
 assert(a>=0&&b>a,start);run(src.slice(a,b));
}
const file='streets/verve/elevations';
for(const revision of [null,'survey','section','markings','ground','street']){
 ctx.VerveSite=revision?{revision}:null;load(file);
 assert.equal(!!ctx.VerveElevations,['ground','street'].includes(revision));
}
load('core','const clamp=','const isMobile=');
load('core','function lin(','/* ---- renderer');
load('core','const WETCODE=','function makeWet');
load('core','const buckets=','function flushBuckets');
load('world','function plainBox','/* ---- sign atlas');
load('world','function districtOf','const PASTEL');
load('world','function roofDressing','function perimeterBand');
load('city-works','const worksRect=','function worksGroundMesh');
load('buildings/interiors','function addRoomCollider','function makeFixture');
load('buildings/interiors','function hasStockRoom','function buildInterior');
for(const file of ['access','building-construction','shop-architecture','suite-interiors','domestic-fittings'])
 load('buildings/'+file);
load('streets/streets');
load('streets/verve/parcel-plan');
const measured=run(`
 const noop=()=>{},weatherCeilings=[],buildInterior=noop,referenceFascia=noop,dressReferenceShop=noop,
  building=noop,worksModel=noop,worksRoofTank=noop,HARBOR_SUPPLY={},ATLAS={ads:[0]},signQuad=noop;
 const REFL={},climateUniforms={uWetness:{value:0}};
 const mat=()=>new THREE.MeshStandardMaterial(),MAT={fac:{brick_tan:mat()},trim:mat(),
  darkMetal:mat(),roof:mat(),stone:mat(),metal:mat()},INTERIORS={materials:{
   wood:mat(),ceiling:mat(),tile:mat(),glass:mat(),darkWood:mat(),plaster:mat()}};
 const facadeBox=noop;
 Object.assign(SHOP_ELEVATIONS,{sill:mat(),brick:mat(),stucco:mat(),sash:mat(),panes:mat()});
 for(const k of ['glass','iron','shopStone','brass','bulb','shopLight'])STREET.materials[k]=mat();
 buildPassage=noop;rememberShopGlass=noop;roomLightMaterial=m=>m;
 const rows=[3,4].map(i=>{
  const j=5,b={i,j,x0:i*CELL+HALF,x1:(i+1)*CELL-HALF,z0:j*CELL+HALF,z1:(j+1)*CELL-HALF,
   bld:[],dist:districtOf(i,j)};
  SEED=4242+i*7381+j*7793+i*j*127;
  buildAuthoredBlock(b);planUpperRooms(b);
  CONSTRUCTION.near.add(b);return b;
 });
 let bricks=0;collectNearBrickwork({x:244.25,y:.16,z:345},()=>bricks++);
 assert.equal(bricks,0);
 for(const b of rows)assert(!b.bondWalls?.length);
 let triangles=0,bytes=0;
 for(const {geos,mat} of buckets.values()){
  for(const g of geos){
   if(mat.vertexColors)assert.equal(g.attributes.color.count,g.attributes.position.count);
   for(const a of Object.values(g.attributes)){
    assert(a.array.every(Number.isFinite));bytes+=a.array.byteLength;
   }
   bytes+=g.index.array.byteLength;
   triangles+=g.index.count/3;
  }
  if(['verve-lime','verve-running-bond'].includes(mat.customProgramCacheKey())){
   const src={...THREE.ShaderLib.standard,uniforms:{}};
   mat.onBeforeCompile(src);
   assert.equal(src.uniforms.elevationWet,climateUniforms.uWetness);
   assert(src.vertexShader.includes('vCourse=')&&src.fragmentShader.includes('rainFilm'));
  }
 }
 const scene=new THREE.Scene();
 finishBuildingProxies(true);
 ({triangles,buckets:buckets.size,bytes,bricks,seed:SEED});
`);
load('buildings/glazing');
load('city-view');
load('streets/verve/shells');
const stream=run(`
 CONSTRUCTION.near.clear();
 const blocks=[];for(const b of rows)blocks[b.i*N+b.j]=b;
 const count=()=>rows.flatMap(b=>b.partMeshes||[]).reduce((n,m)=>n+m.count*m.geometry.index.count/3,0);
 constructionMeshes(253.64,339);
 const before=count();
 constructionMeshes(441,539);
 const away=count();
 constructionMeshes(253.64,339);
 ({before,away,after:count()});
`);
assert(stream.before>0&&stream.away===0&&stream.before===stream.after);
const {lots,runoff}=ctx.VerveElevations;
const rectDistance=run('rectDistance');
assert.equal(lots.size,7);
const near=(x,y)=>assert(Math.abs(x-y)<.00001,x+' != '+y);
const overlap=(a,b)=>a.x0<b.x1&&a.x1>b.x0&&a.z0<b.z1&&a.z1>b.z0;
let windows=0,screens=0;
for(const parcel of ctx.VerveParcels.parcels){
 const {s,bays,party,outlet,path}=lots.get(parcel.id);
 for(const p of s.block.bld)if(p.h>s.h&&p.y0<s.h+2.1&&overlap(p,s.core.opening))
  assert.fail(parcel.id+' blocked opening '+[p.x0,p.x1,p.z0,p.z1]);
 const barriers=s.block.bld.filter(r=>r.h>s.h+.02&&r.y0<s.h+1.92);
 const c=s.core;
 const start=ctx.suitePoint(c,c.uc+.61,c.v0-.005);
 const route=[[start.x,start.z],...path];
 for(let i=1;i<route.length;i++){
  const [x,z]=route[i-1],[a,b]=route[i];
  const steps=Math.ceil(Math.hypot(a-x,b-z)/.05);
  for(let j=0;j<=steps;j++){
   const X=x+(a-x)*j/steps,Z=z+(b-z)*j/steps;
   near(ctx.storeyGroundAt(s.block,X,Z,s.h,.16),s.h);
   for(const r of barriers)assert(rectDistance(r,X,Z)>.35,
    parcel.id+' clearance at '+[X,Z]+' obstacle '+[r.x0,r.x1,r.z0,r.z1]);
  }
 }
 for(const l of s.levels.slice(1)){
  const parts=ctx.storeyParts(l);
  assert(!parts.some(p=>p.brick||p.role==='glass'&&party.includes(p.side)));
  const n=l.sashes.length;
  ctx.releaseStoreyParts(l);ctx.storeyParts(l);assert.equal(l.sashes.length,n);
 }
 for(const b of bays){
  const plan=parcel.floors[b.j].windows.filter(w=>w.kind==='street')[b.k];
  near(b.sill,plan.sill);near(b.head,plan.head);near(b.z,plan.z);
  const bundle=s.block.lightsGlazing.find(g=>Math.abs((g.z0+g.z1)/2-b.z)<.0001&&Math.abs(g.h-b.head-.028)<.0001);
  assert(bundle&&bundle.sashes.length===1);
  const sash=bundle.sashes[0];
  if(b.screen){
   assert(b.screen.bottom>sash.grip.h);
   screens++;
  }
  for(const phase of [0,.5,1,0]){
   for(const p of sash.parts){
    ctx.moveSashPart(p,phase);
    assert(p.z0>=bundle.z0&&p.z1<=bundle.z1);
   }
   const moving=sash.parts.find(p=>p.role==='glass');
   const proxy=bundle.glassProxy;
   const position=proxy.sector.mesh.geometry.attributes.position;
   bundle.proxyDirty=true;ctx.Glazing.syncProxy(bundle);
   const ends=[position.getZ(proxy.vertex),position.getZ(proxy.vertex+1)];
   assert(Math.abs(Math.min(...ends)-moving.z0)<.00002);
   assert(Math.abs(Math.max(...ends)-moving.z1)<.00002);
  }
  windows++;
 }
 if(parcel.id==='donuts'){
  near(outlet.x,237.8);near(outlet.z,351.66);near(outlet.y,15);
  for(const [rain,flow] of [[-1,0],[0,0],[.5,3.255],[1,13.02],[3,13.02]])near(runoff(parcel.id,{rain}),flow);
 }
}
assert(screens>20&&screens<windows);
console.log('Verve elevations',measured,stream,{windows,screens});
