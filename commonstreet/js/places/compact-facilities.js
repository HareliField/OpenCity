/* The coastal grid is a single stream, not separate test teleports.
 * Move the lot, world collision and services as one. The old walkup
 * designs operate in metres from the NW corner of each slab. */
globalThis.CompactFacilities=(()=>{
 if(!globalThis.CompactCity)return null;
 const east=Math.PI/2,west=-east,north=Math.PI;
 const corners={
  '3,6':['9,9','Bay Arcade','Marina Coffee'],
  '4,6':['10,9','Bay Avenue Rooms','24-Hour Diner'],
  '6,3':['14,5','Seabright Court','Courtside Coffee'],
  '6,4':['15,9','Seabreeze Flats','Seabreeze Market'],
  '6,5':['15,10','Vinyl House','Coastal Vinyl']
 };
 const visits=[
  ['records','Old Town · Public records',171.4,160,west],
  ['clinic','City hospital · Check in',347.55,110.9,east],
  ['bank','Bank of the Coast',288,246,north],
  ['court','Seabright Court · Fitness',423.625,243.6,north],
  ['spin','Seabright · Cycle',423.91,209.55,north],
  ['bench','Seabright · Bench press',430.1,210.71,north],
  ['treadmill','Seabright · Treadmill',420.3,210.85,north],
  ['grocer','Seabreeze Market',429.91,297.62,north],
  ['vinyl','Coastal Vinyl',429.74,342.18,.343],
  ['listen','Vinyl listening desk',400.77,358.95,0],
  ['vinyl-lift','Vinyl House · Lift',408.1,342.3,west],
  ['coffee','Bay Arcade · Espresso',239.06,423.52,north],
  ['cup','Bay Arcade · Return a cup',237.47,423.45,north],
  ['diner','24-Hour Diner · Breakfast',302.51,424.76,north],
  ['cottage','Ferry gardens · Courtyard',160,224,west],
  ['laundry','Wash House',244.82,367.30,west],
  ['garage','Market Street · Service bay',349,398,0],
  ['lane','Lantern Lane',237.2,288.51,west],
  ['boat','Harbor Loop · Middle dock',533.475,394.4,north]
 ];
 const places=()=>[...visits.filter(([id])=>id!=='lane'||globalThis.LanternLane).map(([id,name,x,z,yaw])=>({id:'town-'+id,kind:'site',name,x,z,yaw})),...(globalThis.QuayMarket?.places?.()||[]),...(globalThis.TideFlorist?.places?.()||[]),...(globalThis.ParkPavilion?.places?.()||[]),...(globalThis.FerryCourts?.places?.()||[]),...(globalThis.CivicFronts?.places?.()||[]),...(globalThis.MarketStreet?.places?.()||[]),...(globalThis.PierBeach?.places?.()||[]),...(globalThis.CompactFronts?.places?.()||[])];
 // In a shop bay search either side of the intended spot, using the
 // shared fixture installer for flatness, doors, planting and collisions.
 function cycles(){
  const parked=(id,owner,pts,ry=0,variant=0)=>['bicycle',{id,owner,keeper:null},ry,variant,pts];
  const along=(x,z)=>[0,2.3,-2.3,4.6,-4.6].map(d=>[x,z+d]);
  const across=(x,z)=>[0,2.3,-2.3,4.6,-4.6].map(d=>[x+d,z]);
  const bikes=[
   parked('SB-C01','Seabreeze Market',along(392.96,293)),
   parked('MP-C02','Quay Market',across(426,392.97),east,2),
   parked('VR-C03','Paper & Pine',along(247,346),north,1),
   parked('PK-C04','Park Street',along(265.1,301),0,2),
   parked('VP-C05','Bay Arcade',along(247,412),north,2),
   parked('CT-C06','Seabright Court',along(439,223),0,1),
   parked('TS-C07','Tide & Stem',across(341,137.18),west),
   parked('BH-C08','Bank of the Coast',along(265,236),north,1),
   ['motorcycle',{id:'CV-M01',plate:'CV M01',owner:'Coastal Vinyl',keeper:null},north,0,along(441.4,359.5)],
   ['motorcycle',{id:'SC-M02',plate:'SC M02',owner:'Service bay',keeper:null},west,1,across(349,390.60)]
  ];
  if(globalThis.LanternLane)for(const [x,id,n]of [[234.19,'LN-C09',16],[157,'LN-C10',4]]){
   const z=LanternLane.center(x);
   bikes.unshift(parked(id,'Lantern Lane '+n,[2.104,2.16,2.21].map(d=>[x,z+d]),west,1))
  }
  return bikes
 }
 // Preserve an unobstructed route from the curb to the most-used civic
 // entrances. Planting moves before pavement wells and static contacts are
 // built. The original seeded choices and number of street trees survive.
 function arrivals(B,key){
  if(typeof TREES==='undefined'||typeof PROPSPOTS==='undefined')return;
  const horizontal=key==='4,3'||key==='4,2';
  const edge=key==='5,1'?B.x0:key==='2,2'?B.x1:horizontal?B.z1:null;
  if(edge==null)return;
  const at=horizontal?(B.x0+B.x1)*.5:(B.z0+B.z1)*.5;
  const front=(x,z,pad=0)=>Math.abs((horizontal?z:x)-edge)<3.81&&Math.abs((horizontal?x:z)-at)<5.31+pad;
  for(const tree of TREES){
   if(!front(tree[0],tree[1]))continue;
   for(const shift of [-7.9,8.06,-6.79,6.85]){
    const x=horizontal?at+shift:tree[0],z=horizontal?tree[1]:at+shift;
    if(TREES.some(t=>t!==tree&&Math.hypot(x-t[0],z-t[1])<3.86)||
     LAMPS.some(t=>Math.hypot(x-t.x,z-t.z)<1.8))continue;
    tree[0]=x;tree[1]=z;break
   }
  }
  for(let j=PROPSPOTS.length-1;j>=0;j--){
   const p=PROPSPOTS[j];
   if(!p.site&&front(p.x,p.z,.4)&&['bench','bin','news','meter','mailbox'].includes(p.type))PROPSPOTS.splice(j,1)
  }
 }
 function declutter(){
  if(typeof PROPSPOTS==='undefined')return;
  const bins=[];
  for(let k=PROPSPOTS.length-1;k>=0;k--){
   const p=PROPSPOTS[k];if(p.type!=='bin'||p.site)continue;
   if(bins.some(b=>Math.hypot(b.x-p.x,b.z-p.z)<13.42))PROPSPOTS.splice(k,1);
   else bins.push(p)
  }
 }
 function build(B){
  const key=B.i+','+B.j,swap=corners[key];
  arrivals(B,key);
  if(swap){
   const [source,name,shop]=swap,spec=CITY_WALKUPS[source];
   // Do not mutate the shared plans used by the ordinary city and workshop.
   const current={...spec,name,shop};
   buildCityWalkup(B,current);
   globalThis.BayVerandas?.build?.(B,current);
   return true;
  }
  if((key==='2,4'||key==='3,4')&&globalThis.LanternLane){LanternLane.build(B);return true}
  if(key==='2,3'||key==='2,5'){buildGardenCottages(B);globalThis.FerryCourts?.build?.(B);return true}
  if((key==='5,4'||key==='5,5')&&globalThis.MarketStreet&&buildWorksBlock(B)){
   MarketStreet.build(B);return true
  }
  if(key==='5,6'){
   const r=worksRect(B.x0+SW,B.x1-SW,B.z0+SW,B.z1-SW);
   if(RepairYard.install(B,{...r,z1:r.z0+19})){
    topQuad(MAT.sidewalk,r.x0,r.x1,.151,r.z0,r.z1,3,null,false);
    globalThis.CompactFronts?.serviceYard?.(B,r);
    return true;
   }
  }
  if(key==='5,2'&&globalThis.TideFlorist){TideFlorist.build(B);return true}
  if(key==='6,2'){
   // Opposite the beach, protect the promenade with a public garden
   // rather than another service garage.
   B.park=true;park(B);return true;
  }
  if(key==='2,6'){special(B,{kind:'spray',side:'E'});return true}
  if(['2,2','4,2','4,3','5,1'].includes(key)&&globalThis.CivicFronts){
   const sp=SPECIAL[key];special(B,sp);CivicFronts.build(B,sp);return true
  }
  if(key==='6,6'&&globalThis.QuayMarket?.build){QuayMarket.build(B);return true}
  return globalThis.CompactFronts?.block?.(B)??false;
 }
 function finish(){
  declutter();
  globalThis.LanternLane?.finish();
  globalThis.PierBeach?.build?.();
  globalThis.CompactFronts?.finish?.();
  globalThis.PublicReception?.build?.()
 }
 function start(){
  globalThis.LanternLane?.start();
  globalThis.CompactNeighbors?.start();
  globalThis.CoastalDisplay?.diagnostic?.();
  globalThis.CompactGuide?.initialise?.()
 }
 function tick(dt,p){
  if(state!=='play')return;
  // A real shift runs whenever a visitor is near the public station.
  // Keep the people and the desk on the same watch clock.
  if(typeof updateStationPosts==='function'&&globalThis.PoliceDepartment){
   PoliceDepartment.clock+=dt;
   updateStationPosts(dt);
  }
  globalThis.LanternLane?.tick(dt,p);
  globalThis.TideFlorist?.tick(dt,p);
  globalThis.ParkPavilion?.tick?.(dt,p);
  globalThis.FerryCourts?.tick?.(dt,p);
  globalThis.CivicFronts?.tick?.(dt,p);
  globalThis.MarketStreet?.tick?.(dt,p);
  globalThis.PierBeach?.tick?.(dt,p);
  globalThis.BayVerandas?.tick?.(dt,p);
  globalThis.CompactNeighbors?.tick(dt,p);
  globalThis.QuayMarket?.tick?.(dt,p);
  globalThis.PublicReception?.tick?.(dt,p);
  globalThis.CompactFronts?.tick?.(dt,p);
  globalThis.CompactGuide?.tick?.(dt,p);
 }
 function interaction(p){return globalThis.TideFlorist?.interaction?.(p)||globalThis.CompactFronts?.interaction?.(p)}
 return {build,finish,start,places,tick,interaction,cycles,arrivals,declutter};
})();
