/* An optional street-scale test using the ordinary game loader and simulation.
 * Keep the logical cell index whole for queries, but do not construct or fill
 * unselected lots. All coordinates here are unmodified world metres.
 * A new run owns its renderer. Changing districts replaces the document. */
globalThis.DistrictTest=(()=>{
 if(globalThis.CompactCity)return CompactCity.district();
 if(!qp.has('district'))return null;
 const half=Math.PI/2;
 const sites={
  verve:['Verve Street',3,4,5,globalThis.VerveReview?5:6,246.12,338,0],
  shore:['Market and record shop',15,15,9,10,970.2,608,half],
  cape:['Lighthouse Cove',15,15,12,13,1035.4,838.8,half],
  pier:['Pier Beach',15,15,6,6,1035.4,W*.42,half],
  cottages:['Ferry Street cottages',11,12,2,3,724.7,157.1,half],
  civic:['Hospital frontage',6,6,12,12,431.63,783.435,-half],
  bank:['Bank of the Coast',4,4,3,3,288,246,Math.PI],
  water:['Waterworks and market',5,5,4,5,340.34,281.6,0],
  ridge:['Coast Ridge Road',13,13,9,11,833.7,583.5,.5],
  court:['Seabright Court',14,14,5,5,935.625,371.6,Math.PI],
  quay:['South Shore Harbor',15,15,14,15,W+62.18,960.8,half],
  wharf:['Wharf garage',6,6,15,15,413,974,0],
  diner:['Palm Street and Marina Arcade',9,10,9,9,660.7,627.12,Math.PI]
 };
 // Build one inland block for the street graph. The terminal owns its
 // ground, berth, waves and service lanes south of the road grid.
 if(qp.get('freight')==='review'&&['localhost','127.0.0.1','[::1]'].includes(globalThis.location?.hostname))
  sites.freight=['Freight terminal',6,6,15,15,452.9,1222,0];
 const requested=qp.get('district'),key=Object.hasOwn(sites,requested)?requested:'verve';
 const [name,i0,i1,j0,j1,x,z,yaw]=sites[key];
 const count=(i1-i0+1)*(j1-j0+1),start=globalThis.VerveSite?.landing||{x,z,yaw};
 const bounds={x0:i0*CELL-HALF,x1:(i1+1)*CELL+HALF,z0:j0*CELL-HALF,z1:(j1+1)*CELL+HALF};
 const coast=key==='cape'||key==='pier';
 // A wide test area is not a wide road. Never extend the underlying
 // asphalt sheet into the troughs of the sea beyond the beach.
 const roadBounds=coast||key==='freight'?{...bounds}:bounds;
 if(coast)bounds.x1=key==='pier'?W+150:W+63;
 if(key==='quay')bounds.x1=W+106;
 const block=(i,j)=>i>=i0&&i<=i1&&j>=j0&&j<=j1;
 const node=(i,j)=>i>=i0&&i<=i1+1&&j>=j0&&j<=j1+1;
 const road=(axis,line,part)=>axis==='ns'?node(line,part)&&part<=j1:node(part,line)&&part<=i1;
 const inside=(x,z,pad=0)=>Number.isFinite(x)&&Number.isFinite(z)&&
  x>=bounds.x0+pad&&x<=bounds.x1-pad&&z>=bounds.z0+pad&&z<=bounds.z1-pad&&
  (key!=='cape'||z<HARBOR.basin.z0-pad||x<=HARBOR.basin.x0-pad)&&
  (key!=='pier'||x<=W+62-pad||Math.abs(z-W*.42)<=3.76-pad);
 const mode=key==='freight'||globalThis.VerveSite?.closed?'quiet':
  ['quiet','walk','busy'].includes(qp.get('activity'))?qp.get('activity'):'walk';
 const walkers=mode==='quiet'?0:mode==='busy'?12:4;
 const traffic=mode==='quiet'?0:mode==='busy'?Math.min(count*4+4,15):Math.min(count+1,4);
 const cast=new Set(['Male_Adult_07','Male_Adult_01','Female_Adult_01','Male_Adult_03']);
 if(mode==='busy')for(const n of ['Male_Adult_08','Female_Adult_03','Business_Male_01','Business_Female_01'])cast.add(n);
 const meta={key,name,mode,count,bounds,start,walkers,traffic};
 const title=document.getElementById('districtHeading');
 if(title){
  title.hidden=false;
  title.textContent='Street test  /  '+name+'  ·  '+count+(count===1?' block':' blocks');
  document.title=name+' · Commonstreet street test';
 }
 // Use the normal road and foot collision paths at every test boundary.
 // The stripes mark the edge of the available world on long straight roads.
 function rail(x0,x1,z0,z1){
  const span={x0,x1,z0,z1,h:1.09,y0:-.05};
  STATIC.push(span);
  if(globalThis.VerveSite){
   // Low open rail at the test limit rather than an opaque wall masking
   // the far blocks. Leave the real protection in place behind the sightline.
   const dx=x1-x0,dz=z1-z0,side=dx>dz,n=Math.ceil(Math.max(dx,dz)/2.6);
   const x=(x0+x1)/2,z=(z0+z1)/2;
   for(const y of [.39,.88])plainBox(MAT.metal,side?x0:x-.04,side?x1:x+.04,y,y+.085,side?z-.04:z0,side?z+.04:z1,{shadow:false});
   for(let k=0;k<=n;k++){
    const f=k/n,px=x0+dx*(side?f:.5),pz=z0+dz*(side?.5:f);
    plainBox(MAT.darkMetal,px-.06,px+.06,0,1.035,pz-.06,pz+.06,{shadow:true});
    plainBox(MAT.whiteMetal,px-.067,px+.067,.925,1.05,pz-.067,pz+.067,{shadow:false});
   }
   return;
  }
  plainBox(MAT.curb,x0,x1,.01,.92,z0,z1,{shadow:true});
  plainBox(MAT.metal,x0,x1,.92,1.09,z0,z1,{shadow:false});
  const dx=x1-x0,dz=z1-z0,side=dx>dz;
  const n=Math.floor(Math.max(dx,dz)/5);
  for(let k=0;k<n;k++){
   const a=(k+.5)/n,px=x0+dx*a,pz=z0+dz*a;
   plainBox(MAT.whiteMetal,px-(side?.53:.156),px+(side?.53:.156),.77,1.06,
    pz-(side?.156:.53),pz+(side?.156:.53),{shadow:false});
  }
 }
 function delimit(){
  if(key==='freight'){
   buildFreightTerminal();
   const {x0,x1,z0,z1,gates,gateHalf}=FREIGHT;
   Object.assign(bounds,{x0,x1,z0,z1});
   // Close only the two openings onto streets outside this test.
   for(const gate of gates)rail(gate.x-gateHalf,gate.x+gateHalf,z0+.2,z0+.5);
   return;
  }
  const {x0,x1,z0,z1}=bounds;
  if(coast){
   rail(x0-.14,x0+.14,z0,z1);
   rail(x0,W+63,z0-.14,z0+.14);
   if(key==='cape'){
    // The sand ends at the basin. Leave the sea beyond it open.
    const {x0:edge,z0:inlet}=HARBOR.basin;
    rail(x0,edge,z1-.14,z1+.14);
    rail(edge,W+63,inlet-.14,inlet+.14);
   }else rail(x0,W+63,z1-.14,z1+.14);
   return;
  }
  // At the harbor the actual guardrails and end stops bound the east.
  // Do not erect concrete test walls across the open water.
  if(key==='quay'){
   rail(x0-.14,x0+.14,z0,z1);
   for(const z of [z0,z1])rail(x0,W+HALF+6,z-.14,z+.14);
   return;
  }
  for(const x of [x0,x1])rail(x-.14,x+.14,z0,z1);
  for(const z of [z0,z1])rail(x0,x1,z-.14,z+.14);
 }
 function lots(){return blocks.filter(b=>!b.omitted);}
 function seed(){
  // Existing vehicle and pedestrian constructors, bounded before allocation.
  if(key==='verve'&&!globalThis.VerveSite?.closed){
   const estate=!!globalThis.EstateReview;
   const c=spawnCar(estate?'volvo240':'sport',CELL*4-HALF+1.9,STREET_START.z+2.75,0,null);
   paintCar(c,estate?0x0d4a30:0x711b29);c.keep=true;c.heroWanted=!estate;
   if(!estate)globalThis.CoastalCoupe?.mount(c,scene);
  }
  if(key==='ridge'){
   const c=spawnCar('sport',832.5,588.3,.49,null);
   paintCar(c,0x375551);c.keep=true;
  }
  const local=lots();
  for(let k=0;k<walkers;k++){
   const b=local[k%local.length],r=perim(b),span=2*(r.x1-r.x0+r.z1-r.z0);
   const person={c:null,pos:new V3(),mode:'walk',t:0,R:null,dir:1,spd:1.4,
    fleeT:0,fv:new V3(),downT:0,hp:60,cash:0,dead:false};
   // Avoid the player at the landing point.
   let t=(k*37+23)%span;
   for(let j=0;j<12;j++){
    const [x,z]=perimPos(r,t);
    if(Math.hypot(x-start.x,z-start.z)>2.2&&peds.every(p=>Math.hypot(p.pos.x-x,p.pos.z-z)>1))break;
    t=(t+4)%span;
   }
   peds.push(person);placePed(person,b,k%5===0,{t,visible:true});
  }
  const routeLength=Math.hypot(bounds.x1-bounds.x0,bounds.z1-bounds.z0);
  for(let i=0;i<traffic;i++)spawnTraffic(14,routeLength);
  updProps(.5,player.pos.x,player.pos.z);
  const marker=document.getElementById('districtReturn');
  if(marker){
   marker.hidden=false;
   marker.querySelector('b').textContent=name;
   marker.querySelector('span').textContent='← Workshop  ·  '+count+(count===1?' block':' blocks');
  }
 }
 // Names and coordinates are street landings, independent of the selected
 // hour. An off-shift clerk is never required for access to a shop.
 const stops={
  verve:[
   ['verve','Verve Nail Studio',245.17,335.7,-half],['books','Paper & Pine',244.74,344.975,-half],
   ['bakery','Night Shift Donuts',245.17,356.45,-half],['ferris','Ferris Market',267,337.5,half],
   ['tailor','Juniper Tailor',267,349.8,half],['cafe','Maré Coffee Co.',267,364.3,half]],
  shore:[['seabreeze','Seabreeze Market',970.2,608,half],['vinyl','Coastal Vinyl',970.2,672,half]],
  cape:[['cove','Cove boardwalk',1035.4,838.8,half],['keeper','Keeper approach',1051.6,838.8,half],
   ['cove-street','Cove apartments',1014.4,817.2,-half]],
  pier:[['beach','Pier boardwalk',1035.4,W*.42,half],['stair','Pier stair',1058,W*.42,half]],
  cottages:[['ferry','Cottage garden',736,160,-half],['east','East garden',800,160,half],
   ['south','South garden',736,224,half],['gate','Broadway gate',800,224,-half]],
  civic:[['sliding','East lobby window',431.63,783.435,-half],['front','Visitor counter',427.2,797.68,-half],
   ['drinks','Drinks machine',420.5,786.3,-half],['checkin','Check-in desk',420.5,785.1,-half]],
  water:[['pump','Tidewater pump',340.34,281.6,0],['fruit','Fresh fruit',342.8,362.1,Math.PI]],
  quay:[['bottle','Canteen bottle',start.x,start.z,half],['jetty','Middle berth',W+94,971,half],
   ['mooring','Quay entrance',W+57,971,-half]],
  freight:[['crane','Crane 3 control',452.9,1222,0],['transfer','Transfer lane',463,1219,0]],
  wharf:[['bay','Gate at Wharf 02',413,974,0],['workshop','Workshop breaker',420.7,979.56,0]],
  ridge:[['ramp','Ridge approach',833.7,583.5,.5],['below','Under the Ridge',865.7,699.2,half],
   ['return','Ridge return',891.5,757.6,-2.64]],
  court:[['marina-coffee','Marina Coffee',943.53,361.48,Math.PI],
   ['cycle','Exercise bike',935.91,337.55,-half],['treadmill','Treadmill',932.3,338.85,Math.PI],
   ['bench','Guided press',942.1,338.71,Math.PI]],
  diner:[['marina','Marina Arcade',604.315,625.18,Math.PI],['tables','Palm Street Rooms',660.7,627.12,Math.PI],
   ['breakfast','Hot breakfast',686.51,616.76,Math.PI],['coffee','Arcade espresso',623.06,615.52,Math.PI],
   ['service-tap','Diner kitchen',682.12,611.40,Math.PI],['pantry','Arcade pantry',619.25,608.59,Math.PI]]
 };
 function places(){
  return (stops[key]||[]).map(([id,name,x,z,yaw])=>({id:'test-'+id,name,x,z,yaw,kind:'site'}));
 }
 function describe(){
  const chosen=lots();
  return {...meta,built:chosen.map(b=>[b.i,b.j]),loadedTemplates:Object.keys(CAST).length,
   vehicles:cars.length,pedestrians:peds.length,streetTiles:STREET_TERRAIN.size,
   ...(globalThis.VerveSite?{revision:VerveSite.revision,closed:VerveSite.closed}:{}),
   physicalBodies:PH.w.bodies.length};
 }
 return {key,name,start,count,bounds,roadBounds,coast,meta,cast,block,node,road,inside,delimit,lots,seed,places,describe};
})();
