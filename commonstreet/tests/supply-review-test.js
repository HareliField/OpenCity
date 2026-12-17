// Market Flats and Tidewater, shipped context action, service graph, room
// lighting and walking sweeps. No renderer, streamed assets or input devices.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const THREE=require('../lib/three.min.js'),noop=()=>{},labels=[],printing=[],shades=[];
const context=vm.createContext({THREE,console,assert,noop,URLSearchParams,shades,location:{hostname:'example.org',search:'?supply=review'},
 document:{createElement:()=>({getContext:()=>({
  fillText(text,x,y){labels.push(text);printing.push({text,x,y,font:this.font});},measureText:s=>({width:s.length*60}),
  createRadialGradient(x,y,r,u,v,size){shades.push({x,y,r,u,v,size});return {addColorStop:noop};},
  save:noop,restore:noop,translate:noop,scale:noop,rotate:noop,
  beginPath:noop,arc:noop,fill:noop,fillRect:noop,strokeRect:noop
 })})}});
const run=src=>vm.runInContext(src,context);
const source=id=>fs.readFileSync(path.join(__dirname,'../js',id+'.js'),'utf8');
const load=id=>run(source(id));
function part(id,a,b){
 const s=source(id),i=s.indexOf(a),j=s.indexOf(b,i+1);
 assert(i>=0&&j>i);run(s.slice(i,j));
}
load('buildings/shop-geometry');
for(const [hostname,search,on] of [['example.org','?supply=review',false],['localhost','',false],
 ['127.0.0.1','?supply=off',false],['[::1]','?supply=review',true],['localhost','?supply=review',true]]){
 Object.assign(context.location,{hostname,search});load('places/supply-review');assert.equal(!!context.SupplyReview,on);
}
run(`
 const V3=THREE.Vector3,scene=new THREE.Scene(),unitBox=new THREE.BoxGeometry(),m=new THREE.MeshStandardMaterial();
 const N=16,CELL=64,HALF=8,W=N*CELL,ROAD_SECTIONS={local:{parking:7}},STATIC=[],PROPS={},PROPSPOTS=[],BUILDING_FITTINGS={lamps:[]};
 const blocks=Array.from({length:N*N},(_,k)=>({i:k>>4,j:k%16,bld:[],residual:[]}));
 const state='play',shopOpen=false,robbing=false,player={pos:new V3(),cash:9,hp:80};
 const messages=[],toast=s=>messages.push(s),lin=c=>new THREE.Color(c).convertSRGBToLinear();
 const clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp,traceCove=()=>1,groundY=()=>.17;
 const weather={wetness:0},MAT={},STREET={materials:{}},OUTDOOR_MODELS=[],pendants=[];
 const facadePlane=noop,plainBox=noop,addGeo=noop,topQuad=noop,placeScenery=noop,detailFallback=noop;
 const retailPhoto=noop,framedShopPrint=noop,basketOnShelf=noop,stockCooler=noop;
 const cyl=(material,x,y,z)=>{if(y===3.052)pendants.push({material,x,z});};
`);
part('world','const SIDEANG=','const PASTEL=');
part('game','function indexStatic(','function collideWorld(');
part('game','function traceBox(','const los=');
part('main','function actionCtx(','function carDoorSpot(');
part('scenery/city-detail','function dressMarketWindows(','function dressReferenceShop(');
for(const id of ['buildings/access','buildings/interiors','buildings/shop-architecture','places/waterworks',
 'city-works','city-services','scenery/city-fixtures','scenery/civic-fittings'])load(id);
run(`
 const w=CITY_WORKS;
 w.m={marketFloor:m,soffit:m,service:m,pipe:m,iron:m,ochre:m,lamp:m,channel:m,chamber:m,panel:m,canvas:[m,m]};
 w.signs={};INTERIORS.lights=[1,2,3].map(()=>new THREE.PointLight());
 worksPlacard=worksSign=worksFurniture=buildFlats=buildLift=worksRoofTank=rememberShopGlass=noop;
 buildMarket(blocks[5*N+5]);buildStation(blocks[5*N+4]);buildWorksGallery();installCityServices();
 indexStatic();prepareShopFields();
 const room=SHOP_ROOMS[0],s=w.plant,units=s.units,stock=scene.getObjectByName('Market Flats packing stations');
 assert(room.municipal&&room.lamps.length===8&&pendants.length===8);
 assert(pendants.every(p=>room.lamps.some(l=>p.x===l.x&&p.z===l.z)));
 for(const x of [342.8,364])assert(pendants.some(p=>Math.hypot(p.x-x,p.z-361.7)<.2));
 assert(stock&&stock.children.length===4);
 let draws=0,triangles=0;
 const close=(a,b,eps=.0001)=>assert(Math.abs(a-b)<eps,a+' vs '+b);
 stock.traverse(o=>{
  if(!o.isMesh)return;
  draws++;triangles+=o.geometry.index.count/3;
  assert(o.material.isMeshStandardMaterial&&!o.material.emissive.getHex());
  for(const attr of Object.values(o.geometry.attributes))assert(attr.array.every(Number.isFinite));
 });
 assert(draws<=8&&triangles<12000);
 for(const station of stock.children){
  const b=new THREE.Box3().setFromObject(station);
  close(b.min.y,.17);close(b.max.x-b.min.x,station.name==='Bag station'?.98:2.55);
 }
 // Probe the batched geometry rather than a second copy of its solids.
 scene.updateMatrixWorld(true);
 const counter=stock.getObjectByName('Fruit counter');
 const atCounter=(x,y,z)=>new V3(342.8+x,.17+y,361.25+z);
 function first(root,start,direction){
  return new THREE.Raycaster(start,direction.normalize()).intersectObject(root,true)[0];
 }
 const above=(x,z)=>first(counter,atCounter(x,-.1,z),new V3(0,1,0)).point.y;
 for(const sign of [-1,1])for(const side of [-1,1]){
  close(above(sign*1.186,side*.304),.17);
  const p=atCounter(-.864+sign*.119,.982,side*.105);
  close(first(counter,p,new V3(0,-1,0)).point.y,1.15);
 }
 // Probe a complete circle from a shopper's eye. In particular the
 // bottom of the old dial cut into the casing at the four kg division.
 for(const side of [-.3,.06,.24]){
  const eye=atCounter(-.864+side,1.50,.84);
  for(let i=0;i<80;i++){
   const a=Math.PI*i/40,x=Math.sin(a)*.070,y=Math.cos(a)*.070;
   const mark=atCounter(-.864+x,1.16+y*Math.cos(.197),.141-y*Math.sin(.197));
   const hit=first(counter,eye,mark.clone().sub(eye));
   assert(hit&&hit.object.material.name==='Timber and paper','dial blocked at '+i);
   close(hit.point.distanceTo(mark),0);
   close(hit.uv.x,(864+107*x/.105)/1024);
   close(hit.uv.y,1-(366-107*y/.105)/512);
  }
 }
 // Resolve the fruit in the actual wood batch by their two peel atlas
 // regions. The first vertex of every polar fan starts a new sample.
 const timber=counter.getObjectByName('Timber and paper'),fruitSamples=[];
 const {uv,position,normal}=timber.geometry.attributes;
 const shader={...THREE.ShaderLib.standard,uniforms:{}};
 timber.material.onBeforeCompile(shader);
 assert.equal(shader.uniforms.shopPower,room.uniforms.shopPower);
 assert(shader.fragmentShader.includes('roughnessFactor = vUv.y'));
 for(let k=0;k<position.count;k++){
  const u=uv.getX(k)*1024,v=(1-uv.getY(k))*512;
  if(u>=256||v<=256)continue;
  if(u===5&&(v===264||v===417))fruitSamples.push([]);
  const sample=fruitSamples.at(-1),p=new V3().fromBufferAttribute(position,k);
  sample.push(p);
  close(new V3().fromBufferAttribute(normal,k).length(),1);
  if(u===5)sample.seam=k;
  if(u===249){
   close(p.distanceTo(new V3().fromBufferAttribute(position,sample.seam)),0);
   close(new V3().fromBufferAttribute(normal,k).distanceTo(new V3().fromBufferAttribute(normal,sample.seam)),0);
  }
 }
 assert.equal(fruitSamples.length,18);
 const cast=shades.filter(s=>s.r===0&&s.size>29&&s.size<38&&s.y>59&&s.y<253);
 assert.equal(cast.length,fruitSamples.length);
 let gap=Infinity;
 for(const [i,points] of fruitSamples.entries()){
  const bounds=new THREE.Box3().setFromPoints(points),lo=points.reduce((a,b)=>a.y<b.y?a:b);
  assert(bounds.min.x>-.001&&bounds.max.x<1.115&&bounds.min.z>-.205&&bounds.max.z<.19);
  assert(bounds.max.y<1.154);
  close(lo.y,1.018);
  close(cast[i].x,255+(lo.x-.557)*448,.001);
  close(cast[i].y,156+lo.z*448,.001);
  for(const dz of [-.003,0,.003]){
   const down=first(counter,atCounter(lo.x,lo.y+.001,lo.z+dz),new V3(0,-1,0));
   close(down.point.y,.17+lo.y);
   close(down.uv.x*1024,cast[i].x,.001);
   close((1-down.uv.y)*512,cast[i].y+dz*448,.001);
  }
  // A separating plane between every pair also excludes triangle crossings.
  points.center=bounds.getCenter(new V3());
  for(const other of fruitSamples.slice(0,i)){
   const n=points.center.clone().sub(other.center).normalize();
   gap=Math.min(gap,Math.min(...points.map(p=>p.dot(n)))-Math.max(...other.map(p=>p.dot(n))));
  }
 }
 assert(gap>.002,'crowded fruit');
 console.log('Supported samples',fruitSamples.length,'minimum separation (mm)',(1000*gap).toFixed(2));
 // The price must be on the near side of the display at eye height.
 for(const eye of [new V3(342.8,1.75,362.1),new V3(342.5,1.65,363.36)]){
  const hit=first(stock,eye,atCounter(.041,1.201,.211).sub(eye));
  close(hit.uv.x,768/1024,.001);close(hit.uv.y,1-126/512,.001);
  // The bottom of the price must stay above the spring clip even from
  // the off-axis packing aisle. Probe the actual tilted atlas plane.
  for(const dx of [-.052,0,.052]){
   const down=(198-126)/242*.138;
   const d=atCounter(.041+dx,1.201-down*Math.cos(.265),.211+down*Math.sin(.265)).sub(eye);
   const price=first(stock,eye,d);
   close(price.uv.y,1-198/512,.001);
  }
 }
 for(let i=0;i<2;i++){
  const eye=new V3(340.74,1.76,285.45),card=s.header.getObjectByName('P-0'+(i+1)+' service card');
  assert(first(s.header,eye,card.position.clone().sub(eye)).object===card);
 }
 const seat=s.header.getObjectByName('Service desk, pump seats and gallery route');
 for(const x of [339.4,343.4]){
  close(first(seat,new V3(x,.54,280.72),new V3(0,-1,0)).point.y,.513);
  close(first(seat,new V3(x,.45,280.72),new V3(0,1,0)).point.y,.48);
 }
 const additions=[seat,...s.header.children.filter(o=>/service card|Storm sump level|Yard flashing/.test(o.name))];
 assert.equal(additions.length,5);
 const addedFaces=additions.reduce((sum,o)=>sum+o.geometry.index.count/3,0);assert(addedFaces<4000);
 console.log('Service desk, route, rail and flashing',additions.length,'meshes',addedFaces,'triangles');
 console.log('Packing stations',draws,'meshes',triangles,'triangles');
 // Perimeter doors move to their fully open poses. Existing shop cases
 // and shelves use the dimensioned static fallback in this VM.
 for(const d of ACCESS.doors)d.phase=1;
 const blocked=([startX,startZ],[x,z])=>sweepWalk({x,z,y:.17},.36,{startX,startZ,continuous:true},true);
 function route(...points){
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i];
   assert(!blocked(a,b)&&!blocked(b,a),'blocked '+a+' to '+b);
  }
 }
 route([340,374],[340,365],[342.8,365],[342.8,362.1],[352,362.1],[352,367],[352,362.1],[364,361.98]);
 route([360,374],[360,363],[364,363],[364,361.98]);
 route([329,360.5],[332.5,360.5],[332.5,349],[337,349],[337,347.8]);
 route([349,275],[349,283.4],[342.1,283.4],[342.1,281.6],[340.34,281.6]);
 route([344.34,281.6],[337.35,281.6],[337.35,278.45],[349,278.45],[349,283.4],[342.1,283.4]);
 route([340.74,285.45],[340.74,291.32],[356.65,291.32],[356.65,290.66]);
 route([335.7,300.76],[361.3,300.76],[364,300.76],[364,292],[362,292]);
 assert(blocked([342.8,363],[342.8,359])&&blocked([345,361.25],[341,361.25]));
 assert(blocked([347.2,363],[347.2,365]));
 assert(blocked([341.4,278.45],[341.4,281.6]),'low header blocks the direct crossing');
 assert(blocked([345.2,283.2],[345.2,282.7]),'handwheel in reach');
 const fruit=[342.8,362.1],bread=[364,361.98],tap=[340.34,281.6],second=[344.34,281.6];
 const power=[339.5,297.55],valve=[345.2,283.2],drain=[340.74,285.45];
 function use([x,z],label){
  player.pos.set(x,.17,z);assert.equal(actionCtx().label,label);useContextAction();
 }
 use(fruit,'BUY FRUIT · $3');assert.equal(player.cash,6);assert.equal(player.hp,85);
 use(bread,'BUY BREAD · $5');assert.equal(player.cash,1);assert.equal(player.hp,93);
 use(fruit,'BUY FRUIT · $3');assert.equal(messages.at(-1),'Insufficient cash');assert.equal(player.cash,1);
 player.cash=12;
 const far=new V3(730,.17,810);
 function checkLights(on){
  updateInteriors(.5,fruit[0],fruit[1],.17);
  assert.equal(room.uniforms.shopPower.value,Number(on));
  assert.equal(pendants[0].material.emissiveIntensity>0,on);
  assert.equal(INTERIORS.lights[0].intensity>0,on);
 }
 const traces=[];
 for(const hz of [24,30,60]){
  weather.wetness=hz===30?1:0;
  function step(total,pos=player.pos){
   let t=0,n=0;
   while(t<total-1e-8){
    const dt=Math.min(n++===4?.173:1/hz,total-t),rpm=s.rpm,angle=s.angle;
    t+=dt;updateCityWorks(dt,pos);
    assert(s.pressure>=0&&s.pressure<=1&&s.rpm>=0&&s.rpm<=1440);
    if(rpm>1439.99&&s.rpm>1439.99){
     const turn=(s.angle-angle+2*Math.PI)%(2*Math.PI);
     close(turn,dt*2.4*2*Math.PI);
    }
    for(const u of units){
     if(!u.root.visible)continue;
     close(u.shaft.rotation.x,s.angle);close(u.outlet.rotation.z,(.5-s.pressure*385/500)*Math.PI*1.5);
     close(u.inlet.rotation.z,(.5-s.inlet/250)*Math.PI*1.5);
     assert.equal(u.stream.visible,u.open&&u.flow>0);assert.equal(u.splash.visible,u.stream.visible);
     close(u.stream.scale.x,Math.sqrt(u.flow/.24)*(1+.07*Math.sin(2*Math.PI*u.phase)));
     close(u.stream.position.x,u.splash.position.x);close(u.stream.position.z,u.splash.position.z);
     close(u.stream.position.y-u.stream.geometry.parameters.height/2,.458);
     close(u.stream.position.y+u.stream.geometry.parameters.height/2,.874);
    }
   }
  }
  use(tap,'OPEN TEST TAP');step(8);checkLights(true);
  close(s.skirt.roughness,weather.wetness ? .44 : .83);
  const full=units[0].flow;assert(full>.238&&!units[1].stream.visible);
  use(second,'OPEN TEST TAP');step(1);close(s.sampleFlow,units[0].flow+units[1].flow);
  close(CITY_SERVICES.root.draw,s.baseReturn+s.sampleFlow,.001);
  use(second,'CLOSE TEST TAP');step(.1);assert(!units[1].stream.visible);
  use(power,'SWITCH POWER OFF');step(1);checkLights(false);
  assert(s.rpm>0&&s.rpm<200&&units[0].flow<full&&units[0].flow>0);
  traces.push([hz,s.rpm,s.pressure*385,units[0].flow]);
  use(fruit,'BUY FRUIT · $3');assert.match(messages.at(-1),/Register offline/);assert.equal(player.cash,12);
  step(6,far);assert(!stock.visible&&!units[0].root.visible);step(.1);
  assert(stock.visible&&s.rpm===0&&!s.pressure&&!s.sampleFlow);
  use(power,'RESTORE POWER');step(7);checkLights(true);
  assert(units[0].stream.visible&&s.rpm>1439&&s.pressure>.99);
  use(valve,'CLOSE WATER MAIN');step(7);assert(!units[0].stream.visible&&!s.sampleFlow);
  use(valve,'OPEN WATER MAIN');step(7);assert(units[0].stream.visible);
  use(tap,'CLOSE TEST TAP');step(.1);assert(!units[0].stream.visible&&!s.sampleFlow);
  use(drain,'STOP DRAIN PUMP');const low=w.water;step(1);assert(w.water>low);
  use(drain,'START DRAIN PUMP');step(1);assert(w.water<=low+.0001);
 }
 for(const t of traces)for(let i=1;i<4;i++)close(t[i],traces[0][i],.02);
 console.log('One second after isolation [Hz, RPM, kPa, L/s]',traces);
 setFeederPower(serviceSector(...fruit),false);updateCityWorks(.2,player.pos);checkLights(false);
 use(bread,'BUY BREAD · $5');assert.equal(player.cash,12);assert.match(messages.at(-1),/Register offline/);
 setFeederPower(serviceSector(...fruit),true);updateCityWorks(.2,player.pos);checkLights(true);
`);
for(const stamp of ['FRESH FRUIT','$3','P-01','P-02','SUMP'])assert(labels.includes(stamp),stamp);
const price=printing.find(entry=>entry.text==='$3');
assert.equal(price.x,768);
assert(price.y+.2*Number(price.font.match(/(\d+)px/)[1])<=198,'reserve a descender above the clip');
console.log('Supply review passed');
