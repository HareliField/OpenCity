// Two compact lots under the live pump, market, room lighting, actor
// footprint and payment algorithms. Texture decoding and shell art are
// omitted. Fixtures retain the city scripts' support and contacts.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const THREE=require('../lib/three.min.js'),noop=()=>{},labels=[];
const source=id=>fs.readFileSync(path.join(__dirname,'../js',id+'.js'),'utf8');
const file=source('places/market-street'),off={};vm.runInNewContext(file,off);assert.equal(off.MarketStreet,undefined);
const ink=new Proxy({fillText:text=>labels.push(text),measureText:s=>({width:s.length*60}),
 createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop});
const context=vm.createContext({THREE,console,assert,noop,CompactCity:{width:448},URLSearchParams,
 location:{hostname:'127.0.0.1',search:'?city=compact&supply=review'},document:{createElement:()=>({getContext:()=>ink})}});
const run=src=>vm.runInContext(src,context);
const load=id=>run(source(id));
function part(id,a,b){
 const s=source(id),i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i);run(s.slice(i,j));
}
load('buildings/shop-geometry');load('places/supply-review');
run(`
 const V3=THREE.Vector3,scene=new THREE.Scene(),unitBox=new THREE.BoxGeometry(),m=new THREE.MeshStandardMaterial();
 const N=16,CELL=64,HALF=8,W=448,ROAD_SECTIONS={local:{parking:7}},STATIC=[],PROPS={},PROPSPOTS=[],BUILDING_FITTINGS={lamps:[]};
 const blocks=Array.from({length:N*N},(_,k)=>({i:k>>4,j:k%16,bld:[],residual:[]}));
 const state='play',shopOpen=false,robbing=false,player={pos:new V3(),cash:9,hp:80};
 const messages=[],toast=s=>messages.push(s),lin=c=>new THREE.Color(c).convertSRGBToLinear();
 const clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp,traceCove=()=>1,groundY=()=>.17;
 const weather={wetness:0,gust:3.1,windX:1,windZ:2,daylight:.88},MAT={},STREET={materials:{}},OUTDOOR_MODELS=[];
 const QUALITY={level:2},cyl=noop,facadePlane=noop,plainBox=noop,addGeo=noop,topQuad=noop,placeScenery=noop,detailFallback=noop;
 const retailPhoto=noop,framedShopPrint=noop,basketOnShelf=noop,stockCooler=noop;
`);
for(const id of ['ctex','cvs'])run(source('core').match(new RegExp('^function '+id+'\\(.*$','m'))[0]);
part('world','const SIDEANG=','const PASTEL=');
part('game','function pushOut(','function collideWorld(');
part('game','function traceBox(','const los=');
part('main','function actionCtx(','function carDoorSpot(');
part('scenery/city-detail','function dressMarketWindows(','function dressReferenceShop(');
for(const id of ['buildings/access','buildings/interiors','buildings/shop-architecture','places/waterworks',
 'city-works','city-services','scenery/city-fixtures','scenery/civic-fittings'])load(id);
run(file);
run(`
 const w=CITY_WORKS;
 w.m={marketFloor:m,soffit:m,service:m,pipe:m,iron:m,ochre:m,lamp:m,channel:m,chamber:m,panel:m,canvas:[m,m]};
 w.signs={};INTERIORS.lights=[1,2,3].map(()=>new THREE.PointLight());
 worksPlacard=worksSign=worksFurniture=buildFlats=buildLift=worksRoofTank=rememberShopGlass=noop;
 const pump=blocks[5*N+4],market=blocks[5*N+5];
 buildStation(pump);const start=pump.bld.length,first=MarketStreet.build(pump);
 buildMarket(market);const offset=market.bld.length,second=MarketStreet.build(market);
 assert(first&&second&&!MarketStreet.build(market));
 buildWorksGallery();installCityServices();indexStatic();prepareShopFields();
 const extras=pump.bld.slice(start).concat(market.bld.slice(offset));
 for(const d of ACCESS.doors){
  d.phase=1;
  for(let k=0;k<=36;k++){
   const at=doorwayPose(d,k/36);
   for(let j=-6;j<=6;j++){
    const x=at.x+Math.cos(at.yaw)*j*d.w/12,z=at.z-Math.sin(at.yaw)*j*d.w/12;
    for(const r of extras)if(r.y0<2.694&&r.h>.22&&pushOut(new V3(x,0,z),.036,r))
     assert.fail('hinge collision '+[x,z]+' '+JSON.stringify(r));
   }
  }
 }
 function path(...points){
  for(let j=1;j<points.length;j++)for(const s of [0,1]){
   const [startX,startZ]=points[j-1+s],[x,z]=points[j-s];
   assert(!sweepWalk({x,z,y:.17},.36,{startX,startZ,continuous:true},true),'blocked '+[startX,startZ]+' to '+[x,z]);
  }
 }
 path([340,375],[340,365],[342.8,365],[342.8,362.1],[352,362.1],[364,361.98]);
 path([360,375],[360,363],[364,363],[364,361.98]);
 path([329,360.5],[332.5,360.5],[332.5,349],[337,349],[337,347.8]);
 path([349,266],[349,283.4],[342.1,283.4],[342.1,281.6],[340.34,281.6]);
 path([340.74,285.45],[340.74,291.32],[356.65,291.32],[356.65,290.66]);
 path([335.7,300.76],[361.3,300.76],[364,300.76],[364,292],[362,292]);
 path([374.18,308],[374.18,266],[329.72,266],[329.72,310]);
 path([329.49,374.3],[374.71,374.3]);
 path([365.9,331.2],[374.8,331.2]);
 const dial=MarketStreet.places().find(p=>p.id==='town-water-dial');
 path([329.71,dial.z],[dial.x,dial.z]);
 const use=(x,z,label)=>{
  player.pos.set(x,.17,z);const act=actionCtx();assert.equal(act?.label,label);act.fn();
 };
 use(342.8,362.1,'BUY FRUIT · $3');use(364,361.98,'BUY BREAD · $5');
 assert.equal(player.cash,1);assert.equal(player.hp,93);
 use(342.8,362.1,'BUY FRUIT · $3');assert.equal(player.cash,1);
 assert.equal(messages.at(-1),'Insufficient cash');
 player.cash=9;w.grid=false;use(364,361.98,'BUY BREAD · $5');
 assert.equal(player.cash,9);assert.match(messages.at(-1),/Register offline/);
 const meter=first.getObjectByName('Tidewater · street pressure');
 for(const hz of [24,30,60])for(const on of [true,false]){
  w.grid=on;player.pos.set(dial.x,.15,dial.z);
  for(let i=0;i<6*hz;i++){
   updateCityWorks(1/hz,player.pos);MarketStreet.tick(1/hz,player);
   assert(Math.abs(meter.rotation.z-Math.PI*(.75-1.5*w.pressure*385/400))<.0001);
  }
  use(dial.x,dial.z,'READ PRESSURE');
  assert.equal(messages.at(-1),'Tidewater main · '+Math.round(385*w.pressure)+' kPa');
  assert(on?w.pressure>.98:w.pressure<.02);
 }
 for(const [i,o] of [first,second].entries()){
  player.pos.set(352,.15,288+i*64);MarketStreet.tick(1/30,player);
  let draws=0,triangles=0;
  o.traverseVisible(mesh=>{
   if(!mesh.isMesh)return;
   for(const attr of Object.values(mesh.geometry.attributes))assert(attr.array.every(Number.isFinite));
   draws++;triangles+=mesh.geometry.index.count/3*(mesh.count??1);
  });
  assert(draws<20&&triangles<99000);console.log(o.name,{draws,triangles});
 }
 player.pos.set(150,.15,148);MarketStreet.tick(1/30,player);assert(!first.visible&&!second.visible);
 console.log('Market doors, counters, unloading area, pump gauge, supply loss and restoration passed.');
`);
