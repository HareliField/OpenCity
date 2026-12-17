/* This file is included only by tools/verve_preview.py. World metres.
 * The same camera, lighting, streamed world and drawing passes are used for
 * before and after. Survey photographs omit only the operator's avatar.
 * Always use the normal player camera as a second check for final approval. */
globalThis.VerveReview=(()=>{
 if(qp.get('district')!=='verve')throw Error('Verve inspection requires its own district');
 const stations={};
 function add(id,eye,aim,fov=54,anchor=null){
  if(!/^[a-z][a-z0-9-]*$/.test(id)||Object.hasOwn(stations,id)||
   ![eye,aim].every(p=>p.length===3&&p.every(Number.isFinite))||!(fov>=20&&fov<=85))throw Error('Invalid station '+id);
  stations[id]={id,eye,aim,fov,anchor:anchor||[eye[0],.17,eye[2]]};
 }
 add('studio-crossing',[251.8,1.73,324.1],[256.5,2.5,349],59);
 add('foundry-crossing',[261.8,1.73,379.5],[253.6,2.1,346],62);
 add('west-walk',[246.45,1.68,372.1],[245.14,2.12,349],63);
 add('east-walk',[266.25,1.68,332.4],[266.6,1.95,357],64);
 add('west-row',[267,5.7,349],[244,6.0,351],68);
 add('east-row',[245,5.7,352],[268,6.84,352],69);
 add('street-overhead',[255.8,53,356.5],[256,0,352],65,[256,.15,352]);
 add('carriageway',[253.58,1.49,336.4],[254.8,.28,354],65);
 add('utility-cover',[251.86,1.42,354.95],[253.09,.092,356],45);
 add('rain-grate',[262.94,.82,339.3],[263.71,.027,340.63],48);
 add('curb-ramp',[249.84,1.31,331.98],[246.71,.12,332.63],56);
 add('passage',[246.6,1.64,350.54],[233.96,1.65,350.52],51);
 add('passage-return',[226.86,1.67,350.23],[243.4,1.49,350.54],57);
 add('passage-cart',[232.21,1.46,349.60],[230.11,1.29,351.66],57);
 add('passage-shoe',[238.41,.64,350.66],[237.79,.335,351.6],39,[238.41,.158,350.66]);
 add('west-service',[222.62,1.7,362],[222,1.98,341],63);
 add('east-service',[288.95,1.69,340],[290,2.08,364],63);
 const fronts=[
  ['studio',335.7,0],['books',344.975,0],['donuts',356.45,0],['laundry',367.3,0],
  ['deli',337.5,1],['tailor',349.8,1],['cafe',364.3,1]
 ];
 for(const [id,z,east] of fronts){
  const dir=east?1:-1,x=east?268:244;
  add(id+'-front',[x-dir*11.25,1.66,z-dir*2.8],[x,2.87,z],54);
  add(id+'-entry',[x+dir*1.26,1.7,z],[x+dir*5.8,1.32,z],75);
  add(id+'-upper',[x-dir*14,7.1,z+dir*3.64],[x,10.7,z],60);
 }
 // Camera anchors stay in open customer or service space. Use the same
 // views on the original frontage and the bakery candidate.
 add('bakery-counter',[242.68,1.68,356.30],[239.09,1.56,355.98],68,[242.68,.174,356.30]);
 add('bakery-reverse',[239.26,1.73,356.39],[244,1.54,356.45],66,[239.26,.174,356.39]);
 add('bakery-trays',[241.79,1.48,355.68],[240.41,1.19,356.05],41,[241.79,.174,355.68]);
 add('bakery-mixer',[239.30,1.73,353.98],[237.95,1.43,352.84],53,[239.30,.174,353.98]);
 add('bakery-sign',[247.28,2.66,359.83],[244,3.69,356.63],47,[247.28,.15,359.83]);
 // Aisle-length sweep for both versions of the parked vehicle.
 for(const [name,eye,fov] of [
  ['near',[251.90,1.12,340.75],65],['curb',[246.61,1.21,340.75],58],
  ['pass',[252.96,1.31,336.62],48],['side',[257.90,1.36,340.75],39],
  ['front',[253.40,1.49,345.74],46],['row',[254.4,1.60,360.237],32],
  ['far',[254.4,1.63,385.524],25],['horizon',[254.4,1.63,389.548],25]
 ])add('wagon-'+name,eye,[249.9,.829,340.75],fov);
 const walk=[246.12,.15,338];
 add('north-ramp',[252.17,1.38,331.08],[248.9,.1,332.58],56,walk);
 add('south-ramp',[251.25,1.21,373.32],[247.91,.08,371.36],53,[245.86,.15,369.8]);
 add('section',[256,-2.35,338],[256,-3.2,351.25],54,walk);
 add('pavement-lifts',[248.8,.29,349.3],[249.55,-.29,351.25],43,walk);
 add('excavation',[255.9,1.65,325.1],[256,-.38,342],59,walk);
 add('utility-trench',[258.84,-4.98,347.65],[258.9,-5.38,349.1],51,walk);
 add('utility-bird',[255.9,12.4,336.9],[256,-1,350],55,walk);
 add('lid-service',[251.65,1.78,354.8],[253.1,.37,356],48,walk);
 add('grate-service',[262.37,1.27,339.66],[263.55,.29,340.60],50,[265.97,.15,340.6]);
 add('east-gutter',[262.41,.55,343.17],[263.59,.04,340.55],46,[266,.15,341]);
 add('west-gutter',[249.24,.71,369.37],[248.28,.042,367.62],42,[246,.15,366]);
 add('coupe-contact',[251.44,.49,337.10],[249.87,.281,339.56],46,walk);
 add('coupe-side',[252.8,.60,340.91],[249.96,.48,340.95],49,walk);
 add('market-threshold',[265.62,1.42,340.57],[267.8,1.35,336.70],64,[266,.15,341]);
 add('studio-threshold',[247.84,1.46,339.85],[244.76,1.16,335.01],60,[246,.15,338]);
 add('lit-crossing',[256,1.66,329.18],[256,1.35,351.2],62,walk);
 add('lid-side',[254.25,.56,356.63],[253.05,.05,356],43,walk);
 add('lid-close',[252.61,.64,355.49],[253.08,.09,356],55,walk);
 add('grate-lip',[263.16,.33,341.32],[263.74,.03,340.57],56,[265.8,.15,341.6]);
 add('works-reverse',[260.22,1.79,379.7],[254.55,.012,350],58,[265.5,.15,362]);
 add('trench-above',[258.4,4.28,342.2],[257.3,-1.28,351.45],58,walk);
 add('street-run',[253.58,1.61,355.6],[255,.32,371.47],62,walk);
 add('section-east',[261,-2.1,342.22],[258.72,-3.5,351.25],56,walk);
 add('west-up',[247.5,.62,356.45],[245.15,2.35,343],58,walk);
 add('east-up',[264.85,1.42,343.21],[267.16,2.8,359.9],59,[266.5,.15,344]);
 // A stationary external camera follows no one. Selecting it neither
 // teleports the player nor hides the body being tested.
 add('repair-site',[247.91,1.62,347.46],[250.66,.092,350],47,walk);
 add('repair-macro',[249.74,.64,349.05],[250.62,.012,350.08],45,walk);
 add('repair-overhead',[250.77,2.87,349.87],[250.755,.024,350.01],43,walk);
 add('spoil-rim',[250.21,.28,350.64],[250.93,.038,350.07],44,walk);
 // The asphalt can be measured at the same point before, during and
 // after material displacement. Retain the curb and parking tick.
 add('road-scar',[256.90,1.52,353.66],[258.22,.086,355.44],50,walk);
 add('road-spall',[257.49,.51,355.93],[258.47,.035,355.35],48,walk);
 add('road-plan',[258.45,3.54,355.46],[258.46,.10,355.55],54,walk);
 const tripod={
  // Keep the actual customer, finger contact and held rigid body in frame.
  'coffee-grip':{object:'counter',eye:[271.11,1.475,369.61],aim:[271.337,1.328,368.86],fov:31},
  'coffee-thumb':{object:'counter',eye:[271.84,1.607,368.73],aim:[271.366,1.345,368.864],fov:52},
  'coffee-above':{object:'counter',eye:[271.28,2.073,369.19],aim:[271.303,1.326,368.86],fov:37},
  'coffee-aisle':{object:'counter',eye:[270.12,1.64,370.31],aim:[271.028,1.34,368.79],fov:44},
  'road-reverse':{object:'excavated-lane',eye:[254.76,.49,356.31],aim:[257.91,.27,355.44],fov:46},
  'road-plates':{object:'excavated-lane',eye:[259.67,.235,355.24],aim:[258.60,.204,355.56],fov:57},
  'road-backing':{object:'excavated-lane',eye:[260.53,.525,356.25],aim:[258.18,.33,355.58],fov:55},
  'road-lip':{object:'excavated-lane',eye:[259.75,.34,356.47],aim:[258.45,.256,355.71],fov:42},
  'road-axle':{object:'excavated-lane',eye:[261.6,1.15,356.96],aim:[258.08,.49,355.48],fov:54},
  'road-event':{object:'road',eye:[256.96,1.19,351.45],aim:[258.45,.42,355.52],fov:55},
  'road-wheel':{object:'excavated-lane',eye:[260.35,.57,354.94],aim:[258.37,.367,355.51],fov:56},
  'mud-stride':{object:'earth',eye:[.31,.294,-1.59],aim:[0,.209,0],fov:42,follow:true},
  'mud-brace':{object:'earth',eye:[1.99,1.50,1.84],aim:[.34,.65,0],fov:50,follow:true},
  'mud-back':{object:'earth',eye:[249.29,1.25,353.27],aim:[250.92,.66,350],fov:46},
  'mud-sole':{object:'earth',eye:[250.92,.221,348.83],aim:[250.78,.142,350],fov:43},
  'mud-grade':{object:'earth',eye:[250.78,2.92,349.84],aim:[250.76,.016,350],fov:46},
  'mud-walk':{object:'earth',eye:[250.84,.49,347.68],aim:[250.94,.24,350],fov:46},
  'mud-shoes':{object:'earth',eye:[252.42,.32,348.95],aim:[252.17,.19,350],fov:43},
  'mud-trail':{object:'earth',eye:[251.12,3.10,347.65],aim:[251.51,.012,350],fov:52},
  'mud-fall':{object:'earth',eye:[250.24,1.22,346.86],aim:[250.72,.66,350],fov:49},
  'mud-recovery':{object:'earth',eye:[250.34,1.56,353.06],aim:[250.84,.93,350],fov:42},
  'dig':{object:'earth',eye:[252.53,1.32,351.02],aim:[250.53,.805,349.55],fov:47},
  'dig-edge':{object:'earth',eye:[251.92,.47,350.36],aim:[250.75,.134,349.94],fov:49},
  'dig-high':{object:'earth',eye:[250.60,2.92,350.61],aim:[250.77,.0,349.82],fov:43},
  'inlet-pass':{object:'east-inlet',eye:[264.94,1.14,340.55],aim:[263.69,.245,340.6],fov:62},
  'inlet-approach':{object:'east-inlet',eye:[264.98,1.04,341.92],aim:[263.64,.235,340.92],fov:57},
  'cover-pass':{object:'municipal-cover',eye:[250.58,.62,356.15],aim:[253.10,.36,356],fov:46},
  'cover-wide':{object:'municipal-cover',eye:[247.56,1.61,353.1],aim:[253.08,.45,356],fov:54},
  'crossing-pass':{object:'municipal-cover',eye:[247.18,2.02,371.36],aim:[253.9,.37,366],fov:64}
 };
 let current=null,restoreAvatar=false,track=null;
 // A moving inspection view follows the actor's actual travel. The lens
 // stays level when a foot settles in the ground. It cannot steer movement.
 function coordinates(station,key){
  const v=station?.[key];if(!v)return null;
  return station.follow?[player.pos.x+v[0],v[1],player.pos.z+v[2]]:v;
 }
 const state=()=>({id:current?.id??null,eye:coordinates(current,'eye'),aim:coordinates(current,'aim'),
  fov:current?.fov||null,operatorVisible:!current||!!current.object,revision:qp.get('revision')||'survey'});
 function select(id,jump,options={}){
  const {to,seconds}=options;
  if(to&&(!Object.hasOwn(stations,to)||!Number.isFinite(seconds)||seconds<1||seconds>8))throw Error('Invalid second camera or time');
  const open=globalThis.VerveSite&&!VerveSite.closed;
  if(id==='list')return open?[...Object.keys(stations),...Object.keys(tripod)]:Object.keys(stations);
  if(id==='status')return state();
  if(id==='clear'){
   globalThis.VerveSite?.endPass();current=null;track=null;camInit=false;
   camera.near=.12;camera.fov=innerWidth<innerHeight?68:56;camera.updateProjectionMatrix();
   moveCamera(0);
   return state();
  }
  if(Object.hasOwn(tripod,id)){
   if(!open||to||caseCamera.enabled)throw Error('Use a stationary observer on the open street');
   current={id,...tripod[id]};track=null;
   if(['earth','road','counter'].includes(current.object))VerveSite.endPass();
   else VerveSite.beginPass(id,current.object);
   return state();
  }
  if(!Object.hasOwn(stations,id))throw Error('Unknown survey station');
  if(player.car||player.down>0||globalThis.CycleRide?.current||globalThis.Fitness?.active||
   globalThis.Handling?.held||caseCamera.enabled)throw Error('Return to standing before a survey');
  const target=stations[id],a=target.anchor;
  const [x,y,z]=globalThis.VerveSite?.closed&&a[0]>=247.2&&a[0]<=264.8&&a[2]>=327.2&&a[2]<=376.8?walk:a;
  globalThis.VerveSite?.endPass();
  current=null;
  jump({x,y,z,yaw:Math.atan2(target.aim[0]-x,target.aim[2]-z)});
  current=target;track=to?{to:stations[to],seconds,start:time}:null;
  return state();
 }
 function beforeDraw(){
  if(!current){globalThis.VerveSite?.lighting();return;}
  let eye=coordinates(current,'eye'),aim=coordinates(current,'aim'),fov=current.fov;
  if(track){
   const u=Math.min(1,Math.max(0,(time-track.start)/track.seconds)),t=u*u*(3-2*u);
   const mix=(a,b)=>a+(b-a)*t;
   eye=eye.map((n,i)=>mix(n,track.to.eye[i]));
   aim=aim.map((n,i)=>mix(n,track.to.aim[i]));
   fov=mix(fov,track.to.fov);
  }
  camera.position.fromArray(eye);camera.up.set(0,1,0);
  camera.lookAt(...aim);
  if(camera.fov!==fov||camera.near!==.055){
   camera.fov=fov;camera.near=.055;camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
  sky.position.copy(camera.position);
  globalThis.VerveSite?.lighting();
  if(current.object){VerveSite.readPass();return;}
  restoreAvatar=player.c.root.visible;player.c.root.visible=false;
 }
 function afterDraw(){
  globalThis.VerveSite?.restore();
  if(current&&!current.object)player.c.root.visible=restoreAvatar;
 }
 return {stations,add,select,state,beforeDraw,afterDraw};
})();
