/* Verve, Studio Boulevard to Foundry Street. Standalone planning data only.
 * Metres, world [x,y,z], +x east, +y up, +z south. Station zero is Studio.
 * Surveyed constraints come from street-plan, street-surface and city-services.
 * Below grade, material properties, hardware and staging are authored game
 * estimates pending reference review. No scene, simulation or service writes.
 *
 * For a section use column(x,z,stage) in ascending Y. It supplies the earth
 * and pavement envelope. Subtract the utility bores and chamber cutouts, then
 * insert their separate components. height is the top of that envelope.
 * Stations and widths are the original triangle grid. Split those triangles
 * at cuts and joints, retaining their planes. Never retriangulate a shorter
 * rectangle over a change of grade. Crossings and flares keep their owners.
 */
globalThis.VerveWorksPlan=(()=>{
 const bounds={x0:248,x1:264,z0:328,z1:376};
 const owns=(axis,line,block)=>axis==='ns'&&line===4&&block===5;
 const stations=[328,336,342,362,368,376];
 const widths=[248,248.45,248.5,249.15,256,262.85,263.5,263.55,264];
 const inside=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&
  x>=bounds.x0&&x<=bounds.x1&&z>=bounds.z0&&z<=bounds.z1;
 const strips=[
  ['west-gutter',248,248.45],['west-parking',248.45,250.65,249.4],
  ['southbound',250.65,256,253.5],['northbound',256,261.35,258.5],
  ['east-parking',261.35,263.55,262.6],['east-gutter',263.55,264]
 ].map(([id,x0,x1,center])=>({id,x0,x1,center:center??(x0+x1)/2}));
 // See buildCarriageway. The analytic crown times fade is bilinear in the
 // transitions. Wheels run on two planes split from NW to SE instead.
 function surface(x,z){
  if(!inside(x,z))return null;
  const i=widths.findIndex((a,i)=>i>0&&x<=a),j=stations.findIndex((a,j)=>j>0&&z<=a);
  const l=widths[i-1],r=widths[i],n=stations[j-1],s=stations[j];
  const u=(x-l)/(r-l),v=(z-n)/(s-n);
  const crown=a=>.02*Math.max(0,7.55-Math.abs(a-256));
  const a=n>=342&&n<=362?1:0,b=s>=342&&s<=362?1:0;
  return u>=v ? (1-u)*a*crown(l)+((u-v)*a+v*b)*crown(r) :
   ((1-v)*a+(v-u)*b)*crown(l)+u*b*crown(r);
 }

 // Physical estimates use bulk density for compacted courses. Contact names
 // are PH.mat keys. Preserve the game's weather-dependent wheel coefficients.
 const materials={};
 for(const [id,kgM3,roughness,contact] of [
  ['soil',1820,.98,'ground'],['sand',1700,.96,'sand'],['fill',1950,.96,'ground'],
  ['gravel',2110,.94,'ground'],['stone',2220,.92,'ground'],['binder',2350,.94,'ground'],
  ['asphalt',2410,.96,'ground'],['concrete',2400,.90,'concrete'],['steel',7850,.52,'concrete'],
  ['iron',7100,.76,'concrete'],['polyethylene',950,.62,'ground'],['gasket',1130,.85,'ground'],
  ['paint',1900,.66,null],['sealant',1150,.72,null]
 ])materials[id]={kgM3,roughness,contact};
 const massKg=(id,volume)=>materials[id].kgM3*volume;
 const stages=[
  ['formation','Excavation','Remove existing surfacing and trim native soil.','Close the work zone and remove old support faces.'],
  ['trench','Open trenches','Cut mains, cross services and chamber pits.','Check bed and branch depths at every crossing.'],
  ['bedding','Pipe beds','Lay sand to pipe invert.','Check continuous bearing and falls toward each outlet.'],
  ['utilities','Buried works','Seat pipes, branches, chambers and capped ends.','Match the Studio bank and isolate each service for testing.'],
  ['backfill','Trench reinstatement','Pack haunches and fill around pipe walls in lifts.','Keep chamber interiors clear.'],
  ['subgrade','Prepared subgrade','Compact selected fill across the formation.','Check continuous support across trench edges.'],
  ['subbase','Granular subbase','Place gravel to the surveyed crossfall.','Check the base and edge seat share a datum.'],
  ['base','Crushed stone base','Compact the road foundation between edge seats.','Check the asphalt allowance at the crown.'],
  ['edge','Edge beams','Cast gutter and curb support.','Match the existing ramp toes and inlet recesses.'],
  ['binder','Binder course','Place asphalt binder and bond the lift.','Check all joints and ironwork collars.'],
  ['wearing','Wearing course','Finish the crown and tie into both approaches.','Compare both transition diagonals with the existing road.'],
  ['frames','Street ironwork','Bed frames, seat covers and lock grates.','Check wheel support, clear openings and grate seats.'],
  ['markings','Road markings','Reinstate parking ticks and double yellow lines.','Verify crossing clearance, lanes and wet braking before release.']
 ].map(([id,title,work,check])=>({id,title,work,check}));
 const order=new Map(stages.map((s,i)=>[s.id,i]));
 const layers=[
  ['subgrade','fill',.180],['subbase','gravel',.180],['base','stone',.140],
  ['binder','binder',.080],['wearing','asphalt',.040]
 ].map(([id,material,thickness])=>({id,stage:id,material,thickness,kgM2:massKg(material,thickness)}));
 const total=layers.reduce((sum,l)=>sum+l.thickness,0);
 const edge={id:'edge',stage:'edge',material:'concrete',thickness:total-layers[0].thickness-layers[1].thickness};
 edge.kgM2=massKg(edge.material,edge.thickness);
 const curbJoints=Array.from({length:11},(_,i)=>332+4*i);
 const curbs=strips.filter(s=>s.id.endsWith('gutter')).map(s=>({
  ...s,course:edge.id,faceX:s.x0===248?248:264,walkTop:.15,
  // The existing sidewalk owns everything behind the face, including ramps.
  footing:{bottom:-.26,top:0},joints:curbJoints,sealWidth:.008,sealDepth:.016,
  sidewalkOwner:'buildSidewalk',extensionOwner:'buildCurbExtension'
 }));
 const joints=[
  {id:'crown',x:256,z0:328,z1:376,join:'bonded longitudinal seam',courses:['binder','wearing']},
  ...[328,376].map(z=>({id:'tie-'+z,z,x0:248,x1:264,join:'flush saw cut',courses:['binder','wearing']})),
  ...curbs.map(c=>({id:c.id+'-seal',x:c.faceX===248?248.45:263.55,z0:328,z1:376,
   join:'sealant',width:.008,depth:.016,courses:['edge','wearing']}))
 ];

 // drawServiceNetwork draws a single straight cylinder per bank. The sewer
 // interpolation must use its actual endpoint elevations, not depth(x,320).
 const sewerTee=-6.724+(-6.148+6.724)*253.1/1024;
 const mains=[],branches=[];
 function pipe(id,service,material,a,b,radius,wall,trenchWidth,from,to){
  const length=Math.hypot(...a.map((v,i)=>b[i]-v));
  const reverse=service==='sanitary'||service==='storm';
  return {id,service,material,a,b,radius,wall,trenchWidth,from,to,length,
   flow:reverse?'b-to-a':'a-to-b',
   shellKg:massKg(material,Math.PI*length*(radius**2-(radius-wall)**2))};
 }
 function main(id,x,z,y,grade,radius,wall,width,material,source){
  const end=370;
  mains.push(pipe(id,id,material,[x,y,z],[x,y+(end-z)*grade,end],radius,wall,width,source,id+'-cap'));
 }
 main('sanitary',253.1,320.48,sewerTee,.0015,.24,.024,1.16,'iron','studio-return');
 main('storm',256,328,-1.96,.004,.16,.018,.86,'concrete','storm-boundary');
 main('water',258.9,319.52,-5.53,0,.16,.015,.88,'iron','studio-water');
 main('power',261.3,320,-5.05,0,.084,.009,.68,'polyethylene','studio-duct');
 function axisY(run,t){
  const i=run.a[0]===run.b[0]?2:0;
  return run.a[1]+(run.b[1]-run.a[1])*(t-run.a[i])/(run.b[i]-run.a[i]);
 }
 // Endpoints outside bounds specify interfaces only. No excavation beyond
 // this block and no duplicate implementation of the per-lot supply graph.
 const lots=[{id:'west',i:3,j:5,x:248},{id:'east',i:4,j:5,x:264}];
 function lateral(id,service,x,z,fall,radius,wall,material,to){
  const trunk=mains.find(p=>p.id===service),at=axisY(trunk,z);
  branches.push(pipe(id,service,material,[trunk.a[0],at,z],[x,at+Math.abs(x-trunk.a[0])*fall,z],
   radius,wall,.50,trunk.id,to));
 }
 for(const lot of lots){
  lateral(lot.id+'-return','sanitary',lot.x,346,.012,.080,.009,'iron',lot.id);
  lateral(lot.id+'-feed','water',lot.x,350,0,.045,.005,'polyethylene',lot.id);
  lateral(lot.id+'-duct','power',lot.x,354,0,.040,.004,'polyethylene',lot.id);
 }
 const drains=[['east-inlet',263.72,340.6],['west-inlet',248.28,367.6]].map(([id,x,z])=>{
  lateral(id+'-out','storm',x,z,.012,.115,.012,'concrete',id);
  const outlet=branches.at(-1);
  return {id,x,z,outlet:outlet.id,stamp:'CoastalGround.drain',
   sump:{width:.54,length:1.08,wall:.075,top:-.09,bottom:outlet.b[1]-.40,material:'concrete'},
   frame:{width:.43,length:.88,bottom:-.09,rim:.04,seatDepth:.038,material:'steel',anchors:4,anchorDiameter:.012},
   grate:{count:10,pitch:.093,firstCenterZ:z-.4225,barWidth:.035,barLength:.352,depth:.038,braceWidth:.028,material:'iron'},
   seat:'flush to surface(x,z)',load:['grate','frame','sump','bedding','soil']};
 });
 const returnMain=mains[0];
 const cover={id:'municipal-cover',x:253.1,z:356,y:surface(253.1,356),connects:returnMain.id,
  chamber:{outerRadius:.58,innerRadius:.47,bottom:axisY(returnMain,356)-.37,top:-.19,material:'concrete'},
  frame:{radius:.407,seatRadius:.347,boreRadius:.31,seatDepth:.051,depth:.074,material:'steel',anchors:6,anchorDiameter:.016},
  lid:{radius:.347,depth:.047,material:'iron',gasketThickness:.004,pickSlots:2},
  collar:{outerRadius:.58,boreRadius:.31,material:'concrete',bottom:-.19,topDepth:.074},
  load:['lid','gasket','frame','collar','chamber','bedding','soil']};
 const utilities={mains,branches,lots,bedding:.15,maxFillLift:.15,stage:'utilities',
  source:'CITY_SERVICES.lots',ports:'Existing supplyAt(x,z) lot IDs. Branches stop at the curb.',
  state:{power:'sector.power controls volts',water:'CITY_WORKS.pressure and pressureAtFixture control draw',
   sanitary:'discharge accumulates toward the root',storm:'local rain, surface flow, two baskets, sump volume and outlet balance'},
  drainage:['crown','level gutter','inlet','sump','storm','storm-boundary'],
  boundary:'The modeled storm outlet ends at the work boundary. Shallow flow follows differences in water level. Overflow at the crossings leaves the test area.'};

 // Section references for the future builder. Depths track the local top
 // plane, elevations are absolute. Leave the opening empty before seating.
 // The cover and grate replace the previous decorative overlays at release.
 function opening(x,z){
  const y=surface(x,z);
  if(y===null)return null;
  const r=Math.hypot(x-cover.x,z-cover.z);
  if(r<=cover.chamber.outerRadius){
   const {chamber,frame,collar}=cover;
   return {id:cover.id,bottom:chamber.bottom,top:y,seat:y-frame.seatDepth,
    collarTop:r<=frame.radius?y-collar.topDepth:y,openBore:r<frame.boreRadius};
  }
  for(const d of drains){
   const dx=Math.abs(x-d.x),dz=Math.abs(z-d.z),f=d.frame;
   if(dx>d.sump.width/2||dz>d.sump.length/2)continue;
   const inFrame=dx<=f.width/2&&dz<=f.length/2;
   return {id:d.id,bottom:d.sump.bottom,top:inFrame?y:d.sump.top,
    seat:y-f.seatDepth,openBore:dx<f.width/2-f.rim&&dz<f.length/2-f.rim};
  }
  return null;
 }

 // The lowest cut governs where trenches meet. Higher crossing pipes still
 // need their own sand surround within the fill, listed by pipe id in beds().
 function beds(x,z){
  const cuts=[];
  for(const p of [...mains,...branches]){
   const ns=p.a[0]===p.b[0],i=ns?2:0,t=ns?z:x;
   if(Math.abs((ns?x:z)-p.a[2-i])>p.trenchWidth/2||
      t<Math.min(p.a[i],p.b[i])||t>Math.max(p.a[i],p.b[i]))continue;
   const top=axisY(p,t)-p.radius;
   cuts.push({id:p.id,top,bottom:top-utilities.bedding});
  }
  for(const d of drains)if(Math.abs(x-d.x)<=d.sump.width/2&&Math.abs(z-d.z)<=d.sump.length/2)
   cuts.push({id:d.id,top:d.sump.bottom,bottom:d.sump.bottom-utilities.bedding});
  if(Math.hypot(x-cover.x,z-cover.z)<=cover.chamber.outerRadius)
   cuts.push({id:cover.id,top:cover.chamber.bottom,bottom:cover.chamber.bottom-utilities.bedding});
  return cuts.sort((a,b)=>a.bottom-b.bottom);
 }
 const sectionFloor=-7.5;
 function column(x,z,stage='markings'){
  const finished=surface(x,z);
  if(finished===null)return [];
  if(!order.has(stage))throw RangeError('Unknown Verve work stage '+stage);
  const done=id=>order.get(stage)>=order.get(id);
  const formation=finished-total,cut=done('trench')?beds(x,z)[0]:null;
  const rows=[];
  let bottom=sectionFloor;
  function add(id,material,top){
   rows.push({id,material,bottom,top});
   bottom=top;
  }
  add('native','soil',cut?cut.bottom:formation);
  if(cut){
   if(done('bedding'))add('bedding','sand',cut.top);
   if(!done('backfill'))return rows;
   add('backfill','fill',formation);
  }
  const gutter=x<=248.45||x>=263.55;
  const courses=gutter?[layers[0],layers[1],edge]:layers;
  for(const course of courses){
   if(!done(course.stage))break;
   add(course.id,course.material,course===courses.at(-1)?finished:bottom+course.thickness);
  }
  return rows;
 }
 function height(x,z,stage){return column(x,z,stage).at(-1)?.top??null;}

 // Surface coatings are visual finishes only. Embedded parking ticks end
 // before either crossing. Keep surveyed driveway exclusions at build time.
 const markings=[];
 function mark(id,x0,x1,z0,z1,color,owner='stripeSegment'){
  markings.push({id,x0,x1,z0,z1,color,owner,material:'paint',thickness:.002});
 }
 for(const sign of [-1,1]){
  const side=sign<0?'west':'east',center=256+sign*.1275,edge=256+sign*5.48;
  mark(side+'-yellow',center-.0525,center+.0525,334.155,369.845,'yellow');
  for(const z of [341.5,348.5,355.5,362.5]){
   mark(side+'-tick-'+z,Math.min(edge,edge+sign*.78),Math.max(edge,edge+sign*.78),z-.06,z+.06,'white');
   mark(side+'-end-'+z,edge-.055,edge+.055,z-.46,z+.46,'white');
  }
 }
 for(const [id,z,count] of [['studio',332.55,3],['foundry',371.45,5]]){
  for(let k=-count;k<=count;k++){
   const x=256+1.524*k;
   mark(id+'-cross-'+k,x-.25,x+.25,z-1.525,z+1.525,'white','intersectionMarkings');
  }
 }
 mark('studio-stop',256.06,261.28,335.295,335.905,'white','intersectionMarkings');
 // No existing utilityCut(4,5). This is an optional maintenance episode.
 const repair={id:'water-reinstatement',active:false,run:'west-feed',isolate:'water',
  cut:{x0:249.5,x1:252,z0:349.5,z1:350.5},wearingOverlap:.15,sealWidth:.008,
  steps:['isolate','saw-cut','lift pavement','expose branch','replace and pressure-test',
   'repack trench','restore courses and seal edges','reopen supply','check fixture draw'],
  finalRise:0,finish:'PAVING.repair'};
 const checks={tolerance:.001,releaseStage:'markings',samples:[332.55,338,340.6,346,350,354,356,362,367.6,371.45],
  loads:{asphalt:['wearing','binder','base','subbase','subgrade','native'],
   gutter:['edge','subbase','subgrade','native']},
  response:'Fixed support. Wheel suspension supplies normal force. Wetness and snow reduce traction through StreetVehicle.updateFriction.',
  verify:['Compare mesh ray, groundY and Cannon hit on both diagonals, curb toes and frame rims.',
   'Check zero extra support in an open cut, then exactly one supporting surface after reinstatement.',
   'Test both lanes, crossing turns and parking at 24, 30 and 60 Hz, dry and wet, before and after streaming.',
   'Confirm fixture loss and recovery with feeder and pressure changes. Keep runoff out of sanitary discharge.']};
 function freeze(value){
  if(value&&typeof value==='object'&&!Object.isFrozen(value)){
   Object.values(value).forEach(freeze);Object.freeze(value);
  }
  return value;
 }
 return freeze({id:'ns:4:5',bounds,owns,stations,widths,strips,surface,sectionFloor,stages,materials,massKg,
  layers,edge,curbs,joints,utilities,drains,cover,opening,beds,column,height,markings,repair,checks});
})();
