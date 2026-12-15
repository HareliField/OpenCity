// Execute the actual boot loop and street builder with counting sinks instead
// of allocating a remote district to find out it was accidentally included.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const main=read('js/main.js'),street=read('js/streets/street-surface.js'),game=read('js/game.js');
const district=read('js/ui/district-test.js');
const menu=read('workshop.html').match(/<select name="district">([\s\S]+?)<\/select>/)[1];
const choices=Array.from(menu.matchAll(/value="([a-z]+)"/g),m=>m[1]);
assert.equal(new Set(choices).size,11);
function slice(source,start,end){
 const a=source.indexOf(start),b=source.indexOf(end,a);
 assert(a>=0&&b>a);
 return source.slice(a,b);
}
// The same compass label follows the waterfront in the full city.
{
 const g=vm.createContext({W:1024,HALF:8,CELL:64});
 const harbor=read('js/places/harbor.js');
 vm.runInContext(harbor.slice(0,harbor.indexOf('function dockYardGateAt')),g);
 const keeper=read('js/places/lighthouse.js');
 vm.runInContext(slice(keeper,'const COVE=','function coveBeaconReview'),g);
 vm.runInContext(slice(main,'function locationLabel','function hud('),g);
 for(const [x,z,expected] of [[1032,838,'Street'],[1035,838.8,'Lighthouse Cove'],[1061,839,'Lighthouse Cove'],
  [1070,430,'Pier Beach'],[1087,971,'South Shore Harbor'],[1020,1090,'South Shore Harbor'],[384,1090,'Port of Asphalt']])
  assert.equal(g.locationLabel(x,z,'Street'),expected);
}
async function simulate(query){
 const hits={};
 const mark=name=>(...args)=>{(hits[name]||=[]).push(args);};
 const g={
  THREE,qp:new URLSearchParams(query),document:{getElementById(){return null;}},
  setTimeout:fn=>fn(),blocks:[],STATIC:[],LAMPS:[],PROPSPOTS:[],TREES:[],PALMS:[],
  S:1040,W:1024,HALF:8,CELL:64,N:16,ORIGINAL_GRID:8,SW:4,cityTerrainReady:false,
  HARBOR:{basin:{x0:1038,z0:880}},
  CAST:{},PH:{w:{bodies:[]}},cars:[],peds:[],STREET_TERRAIN:new Map(),
  districtOf:()=>'',worksRect:()=>({}),MAT:{},ATLAS:{mat:{map:{}}},scene:new THREE.Scene(),
  GRADE_PROFILES:[],buildWorksBlock:()=>false,buildAuthoredBlock:()=>true
 };
 for(const name of ('initAwnings initSigns initStreetMaterials initPaving initInteriors initWorksMaterials '+
  'initRetailFascias initShopArchitecture plainBox setSurfaceRepeat streetProps streetDetails '+
  'planUpperRooms installFireEscapes finishBuildingProxies flushBuckets setLoad buildWorksGallery '+
  'buildServiceGraph updateServiceGraph installCityServices sampleBeachRelief buildCityDetail buildBeachSection beach '+
  'skyline buildFreightTerminal buildDockYard installDecorations finishCityDetail buildGradeRoads '+
  'finishStreetDetails plantTrees buildTrafficLights initializeDoorMeshes surveyDriveways '+
  'buildSidewalk buildCarriageway utilityHardware stripeSegment intersectionMarkings loadCoveLayout').split(' '))g[name]=mark(name);
 g.worksGroundMesh=(rect)=>{hits.ground=rect;return new THREE.PlaneGeometry();};
 vm.createContext(g);
 vm.runInContext(district,g);
 vm.runInContext(slice(main,'async function buildCityRest','const startTime='),g);
 vm.runInContext(slice(street,'function buildStreetNetwork','function buildCurbExtension'),g);
 vm.runInContext(slice(game,'function neighbors(n)','const dist2='),g);
 const area=g.DistrictTest;
 await g.buildCityRest([],area);
 const count=area?.count||256;
 for(const name of ['streetProps','buildSidewalk','planUpperRooms','installFireEscapes']){
  assert.equal(hits[name].length,count,name);
  assert(!hits[name].some(([b])=>b.omitted));
 }
 assert.equal(g.blocks.length,256,'service and physical grid index remains stable');
 for(const [i,b] of g.blocks.entries())assert.equal(i,b.i*16+b.j);
 assert.equal(hits.buildTrafficLights[0][0],area);
 if(!area){
  assert.equal(hits.buildCarriageway.length,544);
  assert.equal(hits.intersectionMarkings.length,289);
  assert(hits.loadCoveLayout&&hits.skyline&&hits.installDecorations&&hits.buildWorksGallery);
  return;
 }
 assert(area.inside(area.start.x,area.start.z,1));
 for(const p of area.places())assert(area.inside(p.x,p.z,1),p.name);
 assert(!area.inside(area.bounds.x0-.01,area.start.z));
 assert(!area.inside(area.start.x,NaN));
 assert(area.count<=4);
 assert.equal(area.describe().built.length,count);
 if(area.coast){
  assert.equal(g.STATIC.length,area.key==='cape'?4:3);
  assert.equal(hits.buildBeachSection[0][0],area);
  assert(hits.sampleBeachRelief);
  assert.equal(hits.ground.x1,g.W+g.HALF);
  assert(!g.STATIC.some(r=>r.x0>g.W+g.HALF&&r.z1-r.z0>1),'no barrier down the shore');
  assert(!g.STATIC.some(r=>r.z0>880&&r.x1>1038),'no barrier over the inlet');
  if(area.key==='pier'){
   assert(area.inside(g.W+147,g.W*.42,1));
   assert(!area.inside(g.W+147,g.W*.42-9,1));
  }else{
   assert(area.inside(1061.23,839.32,1));
   assert(!area.inside(1050,890,.5));
  }
 }else{
  assert(!hits.buildBeachSection);
  assert.equal(g.STATIC.length,4);
 }
 assert.equal(hits.ground,area.roadBounds);
 assert.equal(!!hits.loadCoveLayout,area.key==='cape');
 assert.equal(!!hits.buildWorksGallery,area.key==='water');
 for(const omitted of ['buildCityDetail','buildGradeRoads','installCityServices',
  'beach','skyline','buildFreightTerminal','buildDockYard','installDecorations'])assert(!hits[omitted],omitted);
 const nodes=new Set(hits.intersectionMarkings.map(a=>a.join(',')));
 const roads=hits.buildCarriageway;
 for(const [axis,k,t] of roads){
  const ends=axis==='ns'?[[k,t],[k,t+1]]:[[t,k],[t+1,k]];
  for(const p of ends)assert(nodes.has(p.join(',')));
 }
 for(const p of hits.intersectionMarkings){
  const next=g.neighbors(p);
  assert(next.length>=2,'traffic must be able to exit a junction');
  for(const q of next)assert(nodes.has(q.join(',')));
 }
 assert.equal(nodes.size,count===1?4:count===2?6:9);
 assert.equal(roads.length,count===1?4:count===2?7:12);
 return area;
}
(async()=>{
 await simulate('');
 for(const key of choices)for(const value of ['quiet','walk','busy']){
  const area=await simulate('district='+key+'&activity='+value);
  assert.equal(area.key,key);assert.equal(area.meta.mode,value);
  assert.equal(area.meta.walkers,({walk:4,quiet:0,busy:12})[value]);
  assert.equal(area.meta.traffic===0,value==='quiet');
  assert(area.cast.size<=8);
 }
 assert.equal((await simulate('district=other')).key,'verve');
 console.log('All street tests, three densities, clipped routes, full-city default and unknown-district fallback passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
