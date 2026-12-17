// Ground-floor fit-out with the shipped market shell, tap, lift, context
// action and lighting field. Use the dimensioned model fallbacks in Node.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const THREE=require('../lib/three.min.js'),noop=()=>{};
const context=vm.createContext({THREE,console,assert,performance,noop,URLSearchParams,location:{},
 document:{createElement:()=>({getContext:()=>({
  measureText:s=>({width:s.length*60}),fillRect:noop,fillText:noop,strokeRect:noop,scale:noop,rotate:noop,translate:noop,save:noop,
  restore:noop,beginPath:noop,arc:noop,fill:noop,createRadialGradient:()=>({addColorStop:noop})
 })})}});
const run=src=>vm.runInContext(src,context);
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
function load(id,from,to){
 const source=read('js/'+id+'.js');
 if(!from)return run(source);
 const a=source.indexOf(from),b=source.indexOf(to,a+1);
 assert(a>=0&&b>a);run(source.slice(a,b));
}
for(const page of ['index','workshop']){
 const html=read(page+'.html'),floor=html.indexOf('js/places/market-floor.js');
 assert(html.indexOf('js/places/supply-review.js')>0&&floor>html.indexOf('js/places/supply-review.js'));
}
load('buildings/shop-geometry');
for(const [hostname,search,on] of [['example.org','?supply=review',false],['localhost','',false],
 ['127.0.0.1','?supply=off',false],['[::1]','?supply=review',true],['localhost','?supply=review',true]]){
 Object.assign(context.location,{hostname,search});
 for(const id of ['supply-review','market-frontage','market-floor'])load('places/'+id);
 assert.equal(!!context.MarketFloor,on);
}
run(`
 const V3=THREE.Vector3,scene=new THREE.Scene(),unitBox=new THREE.BoxGeometry(),m=new THREE.MeshStandardMaterial();
 const N=16,CELL=64,HALF=8,W=N*CELL,ROAD_SECTIONS={local:{parking:7}},STATIC=[],PROPSPOTS=[],BUILDING_FITTINGS={lamps:[]};
 const blocks=Array.from({length:N*N},(_,k)=>({i:k>>4,j:k%16,bld:[],residual:[]}));
 const state='play',shopOpen=false,robbing=false,player={pos:new V3(),cash:9,hp:80};
 const messages=[],toast=s=>messages.push(s),lin=c=>new THREE.Color(c).convertSRGBToLinear();
 const clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp,traceCove=()=>1,groundY=()=>.17;
 const weather={wetness:0},MAT={corrugated:m,darkMetal:m,metal:m,roof:m,whiteMetal:m,stone:m},STREET={materials:{}};
 const facadePlane=noop,STREETS_PHYS={bodies:new Map()};
`);
load('core','const buckets=new Map();','function flushBuckets(');
load('world','function plainBox(','const ATLAS=');
load('world','const SIDEANG=','const PASTEL=');
load('game','function indexStatic(','function collideWorld(');
load('game','function traceBox(','const los=');
load('main','function actionCtx(','function carDoorSpot(');
load('scenery/scenery','const OUTDOOR_MODELS=','function outdoorModelInView(');
for(const id of ['buildings/access','buildings/interiors','buildings/shop-architecture','places/waterworks',
 'city-works','city-services','scenery/city-detail','scenery/city-fixtures','scenery/civic-fittings'])load(id);
run(`
 const w=CITY_WORKS,block=blocks[5*N+5];
 w.m={damp:m,marketFloor:m,soffit:m,service:m,pipe:m,iron:m,ochre:m,lamp:m,channel:m,chamber:m,
  panel:m,canvas:[m,m],enamel:m,stone:m,brick:m,floor:m,tiled:m};
 w.signs={};INTERIORS.lights=[1,2,3].map(()=>new THREE.PointLight());
 INTERIORS.materials={darkWood:m,cream:m};CITY_DETAIL.shopFinish=m;
 worksPlacard=worksSign=worksFurniture=buildFlats=worksRoofTank=rememberShopGlass=noop;
 const build=MarketFloor;
 let bounds,ms;
 MarketFloor=(root,b,...args)=>{
  const start=performance.now(),first=b.bld.length;
  build(root,b,...args);ms=performance.now()-start;
  bounds=b.bld.slice(first);
 };
 buildMarket(block);buildStation(blocks[5*N+4]);buildWorksGallery();
 indexStatic();prepareShopFields();scene.updateMatrixWorld(true);
 const floor=scene.getObjectByName('Market work floor'),room=SHOP_ROOMS[0];
 assert(floor&&floor.parent.name==='Market Flats packing stations');
 let triangles=0,bytes=0;
 for(const mesh of floor.children){
  const g=mesh.geometry;
  for(const attr of [g.index,...Object.values(g.attributes)]){
   assert(attr.array.every(Number.isFinite));bytes+=attr.array.byteLength;
  }
  triangles+=g.index.count/3;
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  mesh.material.onBeforeCompile(shader);assert.equal(shader.uniforms.shopPower,room.uniforms.shopPower);
 }
 console.log('Market floor',floor.children.length,'meshes',triangles,'triangles',bytes,'bytes of indexed geometry',
  bounds.length,'static solids',ms.toFixed(2),'ms to build in VM');
 assert.equal(floor.children.length,3);
 assert(triangles<13000&&bytes<1000000&&bounds.length<165);
 assert(bounds.every(r=>r.compound&&r.h>r.y0&&r.x1>r.x0&&r.z1>r.z0));
 const hit=([startX,startZ],[x,z])=>sweepWalk({x,z,y:.17},.36,{startX,startZ,continuous:true},true);
 function route(...points){
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i];
   assert(!hit(a,b)&&!hit(b,a),'blocked '+a+' to '+b);
  }
 }
 for(const x of [340,360])assert(hit([x,374],[x,371]));
 route([331,372],[372,372]);
 for(const d of ACCESS.doors)d.phase=1;
 const fruit=[342.8,362.1],bread=[364,361.98];
 route([340,374],[340,365],[342.8,365],fruit,[352,362.1],bread,[364,363],[360,363],[360,374]);
 route([329,360.5],[332.5,360.5],[332.5,349],[337,349],[337,347.8],[337,346.98]);
 route([333.65,346.99],[333.65,349],[341.8,349],[341.8,344.08],[343.07,344.08]);
 route([330.9,369],[352,369],[372,369]);
 route([352,369],[352,362.1],[352,349],[352,343.2]);
 // A return from the lift can service either island without threading
 // through a shelf gap, and the far side of every fitting has an exit.
 route([341.8,345.2],[345.2,345.2],[345.2,359.9],[342.8,359.9]);
 route([345.2,345.2],[357.8,345.2],[357.8,359.9],[369,359.9]);
 route([357.8,345.2],[371.1,345.2],[371.1,349],[369,349],[369,352.5],[371.1,352.5]);
 route([345.2,345.2],[345.2,337],[370,337],[370,345.2]);
 route([345.2,352],[357.8,352],[357.8,359.9],[345.2,359.9],[345.2,352]);
 for(const x of [349.25,354.85])route([x,359.9],[x,351],[352,351]);
 route([352,359.9],[352,356],[349.3,356],[352,356],[352,359.9]);
 for(const [from,to] of [[[352,356],[346,356]],[[352,356],[358,356]],[[363,347],[363,342]],
   [[348.1,343],[348.1,340]],[[371.1,349],[371.1,352.4]]])assert(hit(from,to));
`);
run(`
 // Vertical cuts through the actual batches, in absolute metres.
 const close=(u,v)=>assert(Math.abs(u-v)<.00006,u+' vs '+v);
 function cast(x,y,z,dy){
  const hits=new THREE.Raycaster(new V3(x,y,z),new V3(0,dy,0)).intersectObject(floor,true);
  assert(hits.length,'miss at '+[x,y,z]);return hits[0].point.y;
 }
 for(const [x,z] of [[347.76,354.5],[356.13,354.4],[362,344.45]]){
  close(cast(x,0,z,1),.17);close(cast(x,1.094,z,-1),1.09);
 }
 for(const [x,z] of [[348.366,355.04],[355.73,354.928]]){
  close(cast(x,.24,z,1),.306);close(cast(x,.360,z,-1),.358);
 }
 close(cast(348.366,.99,355.04,-1),.823);
 close(cast(355.73,1,354.928,-1),.3792);
 close(cast(348,2,354.73,-1),1.386);
 close(cast(355.822,2,356.54,-1),1.252);
 close(cast(356,2,356.54,-1),1.114);
 close(cast(362.901,1.43,344.094,-1),1.24);
 close(cast(362.901,1.131,344.094,-1),1.13);
 close(cast(361,2.23,343.69,-1),2.196);
 close(cast(363.97,1.7,344.17,-1),1.1114);
 close(cast(347.8,2.6,341.25,-1),2.396);
 close(cast(371.61,1.4,351.236,-1),1.104);
 // Water has room to fall. The existing copper branch and pipe chase
 // also have clearance to the sides of their new enclosures.
 for(const [x,z,r,y] of [[371.1,351.26,.03,.99],[371.1,350.93,.045,1.24],[349.94,341.25,.18,.18]]){
  for(let i=0;i<24;i++){
   const t=i*Math.PI/12,p=new V3(x+r*Math.cos(t),y,z+r*Math.sin(t));
   assert(!new THREE.Raycaster(p,new V3(0,1,0)).intersectObject(floor,true).length);
  }
 }
 const lamps=room.lamps.filter(o=>o.colour===0xffdaaa);
 assert.equal(lamps.length,6);
 const {shopField,shopGrid,shopPower}=room.uniforms;
 const {x:nx,y:ny,z:nz}=shopGrid.value,{data}=shopField.value.image;
 const glass=SupplyReview.diffuser(room);
 for(const lamp of lamps){
  const {x,z}=lamp;
  assert(lamp.municipal&&lamp.floorY===.17);
  close(cast(x,2.71,z,1),3.052);close(cast(x,4.19,z,-1),4.087);
  const ix=Math.round(((x-room.x)/room.w+.5)*(nx-1)),iz=Math.round((room.z-z)/room.d*(nz-1));
  const k=((2*nz+iz)*nx*6+3*nx+ix)*4; // upward face at worktop height
  assert(data[k]>25&&data[k]>data[k+2],'no warm work light '+[x,z]);
 }
 function power(on){
  SupplyReview.update(w,player.pos);updateInteriors(.5,348,357.1,.17);
  assert.equal(shopPower.value,Number(on));assert.equal(glass.emissiveIntensity>0,on);
  const lamp=INTERIORS.lights[0];assert.equal(lamp.intensity>0,on);
  if(on){close(lamp.position.x,348);close(lamp.position.z,357.1);}
 }
 function use([x,z],label){
  player.pos.set(x,.17,z);assert.equal(actionCtx().label,label);useContextAction();
 }
 for(const hz of [24,30,60]){
  const pos={x:352,y:.17,z:356};
  for(let i=0;i<hz;i++){
   const startX=pos.x;
   pos.x-=5*(i===7?.173:1/hz);
   sweepWalk(pos,.36,{startX,startZ:356,continuous:true});
  }
  close(pos.x,349.04);
 }
 player.pos.set(352,.17,356);power(true);
 use([343.07,344.08],'LIFT AT THIS FLOOR');
 use(fruit,'BUY FRUIT · $3');assert.equal(player.cash,6);assert.equal(player.hp,85);
 use([339.5,297.55],'SWITCH POWER OFF');power(false);
 SupplyReview.update(w,{x:770,z:830});assert(!floor.parent.visible);
 use(bread,'BUY BREAD · $5');power(false);assert(floor.parent.visible);
 assert.match(messages.at(-1),/offline/);assert.equal(player.cash,6);
 use([339.5,297.55],'RESTORE POWER');power(true);
 use(bread,'BUY BREAD · $5');assert.equal(player.cash,1);assert.equal(player.hp,93);
 serviceSector(...bread).power=false;power(false);
 serviceSector(...bread).power=true;power(true);
 console.log('Market floor routes, support, warm field, outages, stream return and trades passed');
`);
