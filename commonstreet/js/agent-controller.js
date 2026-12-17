// One controller per opt-in game tab. Commands and observations are JSON.
(() => {
 if (qp.get('agent') !== '1') return;

 let paused = true,studying=false;
 let pauseTimer=null,film=null,program=null;
 function cue(dt){
  if(!program)return null;
  const input=program.moves[program.index]||{forward:0,turn:0,fire:false,sprint:false,looking:true};
  program.elapsed+=dt;
  if(program.elapsed+1e-9>=input.end)program.index++;
  return input;
 }
 // A timed drive can replay a film's exact input without paying for video
 // capture. Validate the entire route before changing clock or camera state.
 function movement(c,seconds){
  if(!Array.isArray(c.moves??[])||(c.moves||[]).length>16)throw Error('Use up to 16 moves');
  let end=0;
  const moves=(c.moves||[]).map(input=>{
   end+=number(input.seconds,'seconds',.1,seconds);
   if(end>seconds+.0001)throw Error('Moves exceed run time');
   return {forward:number(input.forward??0,'forward',-1,1),turn:number(input.turn??0,'turn',-1,1),
    sprint:flag(input.sprint??false,'sprint'),fire:false,looking:true,end};
  });
  const yaw=number(c.lookYaw??lookYaw,'lookYaw',-Math.PI,Math.PI);
  const pitch=number(c.lookPitch??lookPitch,'lookPitch',-.35,.6);
  return {moves,yaw,pitch};
 }
 function followRoute(route,kind){
  lookYaw=route.yaw;lookPitch=route.pitch;
  program={moves:route.moves,index:0,elapsed:0,kind};
 }
 function filmTake(c){
  playing();
  if(!paused||program)throw Error('Pause the game before recording');
  if(!film)throw Error('Video recording is unavailable');
  const seconds=number(c.seconds??6,'seconds',1,8);
  const route=movement(c,seconds);
  const id=globalThis.VerveReview?.state().id;
  const title=id?'verve-'+id:'street-'+[player.pos.x,player.pos.z].map(n=>Math.round(n*10)).join('-');
  const result=film.record(seconds,title,status=>{
   paused=true;program=null;clock.getDelta();
   window.commonstreetFrameProfile?.finish();
   record('film-end',status);
  });
  followRoute(route,'film');
  window.commonstreetFrameProfile?.restart();
  paused=false;clock.getDelta();
  record('film-start',{seconds,moves:route.moves});
  return result;
 }
 let sequence = 0;
 const history = [];
 const ids = new WeakMap();
 let serial = 0;
 const id = object => {
  if (!ids.has(object)) ids.set(object, ++serial);
  return ids.get(object);
 };
 const point = ({x,y,z}) => ({x,y:y ?? groundY(x,z),z});
 function record(type, data) {
  history.push({sequence:++sequence,time,type,...data});
  if (history.length > 512) history.shift();
 }
 globalThis.commonstreetAgentEvent = record;
 window.addEventListener('error', e => record('error',{message:e.message || 'Resource failed',source:e.filename || e.target?.src}), true);
 window.addEventListener('unhandledrejection', e => record('error',{message:String(e.reason)}));

 const groups = ['vehicles','people','helicopters','pickups','doors','props','junctions','blocks'];
 const help = {
  film:{op:'film',seconds:6,moves:[{seconds:2,forward:1},{seconds:1.5,forward:1,sprint:true}]},
  filmStatus:{op:'filmStatus'},capture:{op:'capture'},draws:{op:'draws'},profile:{op:'profile',offset:0,limit:0}, fixtures:{op:'fixtures'}, residents:{op:'residents',query:'tailor',limit:10},meet:{op:'meet',personId:'AH-R0002'},observe:{op:'observe'}, places:{op:'places'}, jump:{op:'jump',to:'start'},
  coordinates:{op:'jump',x:256,z:320,yaw:0}, world:{op:'world',group:'vehicles',radius:60,offset:0,limit:20},
  step:{op:'step',ticks:15,forward:1,turn:0,sprint:false,fire:false},
  look:{op:'step',ticks:1,lookYaw:0.5,lookPitch:0.1},
  act:{op:'act',action:'interact'}, events:{op:'events',after:0}, police:{op:'police'},
  sample:{op:'clock',paused:false,seconds:12},clock:{op:'clock',paused:true}, stats:{op:'stats',cash:1600,armor:100,wanted:0}, spawn:{op:'spawn',model:'sport'},
  environment:{op:'environment',hour:19,weather:'rain'}, weatherTypes:Object.keys(WEATHER_FRONTS),
  models:{op:'models'}, groups
 };
 const studies=qp.get('frames')==='1'&&typeof location!=='undefined'&&
  ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 let tripod=null;
 if(studies)help.tripod={op:'tripod',eye:[941,1.3,338],aim:[942.1,.95,337.2],fov:46};
 function number(value, name, min, max, integer=false) {
  if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value)))
   throw new Error(name+' must be '+(integer?'an integer':'a number')+' between '+min+' and '+max);
  return value;
 }
 function flag(value, name) {
  if (typeof value !== 'boolean') throw new Error(name+' must be true or false');
  return value;
 }
 function playing() {
  if (state !== 'play' || shopOpen || cityMap.open) throw new Error('Close any open menu and enter play first');
 }
 function setTripod(c){
  if(!studies)throw Error('Use frames=1 on the local server');
  playing();
  if(!paused||program)throw Error('Pause before changing the inspection camera');
  if(c.clear===true){tripod=null;return;}
  if(globalThis.VerveReview?.state().id)throw Error('Clear the street survey first');
  function vector(a){
   if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw Error('Expected three metre coordinates');
   const v=new THREE.Vector3(...a);
   if(v.distanceToSquared(player.pos)>144)throw Error('Stay within 12 m of the visitor');
   return v;
  }
  const eye=vector(c.eye),aim=vector(c.aim),fov=number(c.fov??48,'fov',18,82);
  if(Math.hypot(eye.x-aim.x,eye.z-aim.z)<.01)throw Error('Choose a distinct horizontal bearing');
  tripod={eye,aim,fov};
 }
 function draw() {
  if(state!=='play'&&state!=='dead')return;
  hud();drawMap();
  if(!tripod)return renderFrame(time);
  // A tripod is for paused mesh and pose checks only. Keep the operator,
  // clock, light targets, streaming origin and simulation camera intact.
  const p=camera.position.clone(),q=camera.quaternion.clone(),up=camera.up.clone();
  const {near,fov}=camera,background=sky.position.clone();
  try{
   camera.position.copy(tripod.eye);camera.up.set(0,1,0);camera.lookAt(tripod.aim);
   camera.fov=tripod.fov;camera.near=.045;
   camera.updateProjectionMatrix();camera.updateMatrixWorld();
   sky.position.copy(camera.position);
   renderFrame(time);
  }finally{
   camera.near=near;camera.fov=fov;camera.position.copy(p);camera.up.copy(up);
   camera.quaternion.copy(q);camera.updateProjectionMatrix();camera.updateMatrixWorld();
   sky.position.copy(background);
  }
 }
 function immersion(p){
  if(!p.inWater||!p.sea||!p.body)return {};
  const {x,y,z}=p.body.position;
  return {water:{center:{x,y,z},surface:p.sea.height,submerged:p.sea.fraction,mass:p.body.mass}};
 }
 function destinations() {
  return [
   globalThis.DistrictTest?{id:'start',name:DistrictTest.name,...DistrictTest.start}:{id:'start',name:'Verve Nail Studio',...STREET_START},
   ...(globalThis.DistrictTest?.places()||[]),
   ...(globalThis.WashHouse?.destination()?[WashHouse.destination()]:[]),
   ...(globalThis.Fitness?[{id:'fitness',...Fitness.destination()}]:[]),
   ...places.map((p,i)=>({id:'place-'+i,name:p.name,kind:p.kind,...point(p.road||p.interact||p.door)})),
   ...GRADE_ROADS.routes.map((r,i)=>({id:'road-'+i,name:r.name,...point(r.curve.getPointAt(.5))})),
   ...TRAFFIC_PATROL.posts.map((p,i)=>({id:'traffic-'+i,name:p.room,...point(p.point)})),
   {id:'harbor',name:HARBOR.name,x:HARBOR.quay.x0+2,z:(HARBOR.approach.z0+HARBOR.approach.z1)/2},
   ...FREIGHT.gates.map((g,i)=>({id:'gate-'+i,name:g.name,x:g.x,z:FREIGHT.z0+10}))
  ].filter(p=>!globalThis.DistrictTest||DistrictTest.inside(p.x,p.z,.5));
 }

 function entities(group) {
  switch (group) {
   case 'vehicles': return cars.map(c=>({id:id(c),position:point(c.pos),type:c.type,model:c.spec.modelName,
    plate:c.plate,driver:c.driver,officer:c.officer?.name,yaw:c.h,speed:c.speed,velocity:point(c.vel),
    health:c.hp,maxHealth:c.max,dead:c.dead,siren:c.siren,turnSignal:c.indicating||0,route:c.ai && {from:c.ai.a?.slice(),to:c.ai.b?.slice(),lane:c.ai.lane}}));
   case 'people': return [...peds,...cops,...gang,...guards,...departmentPeople].map(p=>({
    id:id(p),personId:p.personId,name:p.officer?.name||p.c?.resident?.name||p.residentName,appearance:ResidentCast.status(p.c),position:point(p.pos),team:p.team||'civilian',kind:p.kind,
    yaw:p.c?.yaw,activity:p.mode||p.officer&&PoliceDepartment.status(p.officer),health:p.hp,dead:p.dead,hostile:p.hostile})).concat(globalThis.WashHouse?.record()||[],globalThis.ShopShifts?.roster()||[]);
   case 'helicopters': return helis.map(h=>({id:id(h),position:point(h.pos),health:h.hp,dead:h.dead,spotted:h.spotted,searchlight:point(h.sp)}));
   case 'pickups': return pickups.map(p=>({id:id(p),position:point(p),kind:p.type,amount:p.amount,available:!(p.cool>0)}));
   case 'doors': return ACCESS.doors.map(d=>({id:id(d),position:{x:d.ox,y:d.base,z:d.oz},kind:d.kind,openFraction:d.phase,target:d.target}));
   case 'props': return PROPS.list.concat(globalThis.StreetFurniture?.nearbyRooms()||[]).map(p=>({id:id(p),position:point(p.renderPosition),kind:p.t,broken:p.broken,moved:p.moved,
    ...immersion(p),
    ...(p.kit?{site:p.site,finish:p.variant,yaw:p.ry,owner:p.record?.owner,plate:p.record?.plate,
     active:!!p.body,detached:p.rig?.broken.slice()||[],
     loose:p.loose?.filter(f=>f.body).map(f=>({id:id(f),kind:f.t,position:point(f.body.position),held:!!f.held,...immersion(f)}))}:{} )}));
   case 'blocks': return (globalThis.DistrictTest?.lots()||blocks).map(b=>({id:id(b),position:{x:(b.x0+b.x1)/2,y:0,z:(b.z0+b.z1)/2},
    i:b.i,j:b.j,district:b.dist,park:b.park,buildingBounds:b.bld.map(r=>({x0:r.x0,z0:r.z0,x1:r.x1,z1:r.z1,height:r.h,base:r.y0||0}))}));
   case 'junctions': {
    const rows=[];
    for(let i=0;i<=N;i++) for(let j=0;j<=N;j++) {
     if(globalThis.CompactCity&&!CompactCity.node(i,j))continue;
     const control=junctionControl(i,j);
     rows.push({id:i+','+j,position:{x:i*CELL,y:0,z:j*CELL},streets:[STREET_NAMES.ns[i],STREET_NAMES.ew[j]],
      control,signal:control==='signal'?phaseForGroup(signalGroup(i,j),time):null});
    }
    return rows;
   }
   default: throw new Error('group must be one of '+groups.join(', '));
  }
 }
 function world(c) {
  const radius=number(c.radius??2000,'radius',0,10000);
  const limit=number(c.limit??20,'limit',1,500,true);
  const offset=number(c.offset??0,'offset',0,1e7,true);
  const rows=entities(c.group).map(row=>({...row,distance:Math.hypot(row.position.x-player.pos.x,row.position.z-player.pos.z)}))
   .filter(row=>row.distance<=radius).sort((a,b)=>a.distance-b.distance);
  return {time,total:rows.length,offset,nextOffset:offset+limit<rows.length?offset+limit:null,rows:rows.slice(offset,offset+limit)};
 }

 function actions() {
  if (state==='title') return $('play').disabled?[]:['play'];
  if (state!=='play' || cityMap.open) return [];
  if (deskStation&&!policeDesk.open) return [];
  if (policeDesk.open) {
   const buttons=[...policeDesk.querySelectorAll('button')].filter(b=>(b.id||b.dataset.view)&&!b.disabled&&!b.closest('[hidden]'));
   return buttons.map(b=>b.dataset.view?'desk:'+b.dataset.view:b.id);
  }
  const residentMenu=globalThis.ResidentCast?.conversation();if(residentMenu)return residentMenu.choices.map((_,i)=>'answer:'+i);
  if(globalThis.ResidentDirectory?.isOpen())return ['closeResidents'];
  if (shopOpen && !deskStation) return ['shopX',...[...$('items').querySelectorAll('button:enabled')].map(b=>'buy:'+b.dataset.item)];
  if(caseCamera.enabled)return ['followStreetCase'];
  const result=['camera','hud','gloves','weapon','sound','residents'];
  if(canFollowStreetCase())result.push('followStreetCase');
  const action=actionCtx();
  if(action)result.push('interact');
  if(action?.carry&&globalThis.Handling?.held&&!globalThis.Handling.busy)result.push('toss');
  if(player.car) result.push('exit','signalLeft','signalRight');
  return result;
 }
 function environment() {
  const result=weather.snapshot();
  if(player && weatherCover) result.sheltered=player.pos.y+1.35<weatherCover.heightAt(player.pos.x,player.pos.z);
  return result;
 }
 function observe() {
  const base={state,time,paused,environment:environment(),sound:$('sound').textContent,actions:actions(),cursor:sequence};
  if(!player) return {...base,loading:$('load').textContent};
  const p=player,ride=globalThis.CycleRide?.current;
  return {...base,district:globalThis.DistrictTest?.describe(),handling:globalThis.Handling?.status(),cycle:ride?{site:ride.site,speed:ride.speed,steer:ride.steer,lean:ride.lean,skid:ride.skid,stopping:ride.stopping}:undefined,player:{position:point(p.car?.pos||p.pos),study:globalThis.PlayerStudy?.info(),yaw:p.car?.h??p.yaw,health:p.hp,armor:p.armor,cash:p.cash,
   weapon:p.weapon,owned:{...p.own},ammo:{...p.ammo},gloves:p.gloves,down:p.down,vehicle:p.car?id(p.car):null,speed:p.car?.speed??p.pace??0},
   camera:{mode:caseCamera.enabled?'case':globalThis.CompactCity&&camera?.userData?.pedestrianEye?'eye':['follow','low','aerial','cockpit'][cameraMode],position:point(camera.position),yaw:camYaw+lookYaw,pitch:lookPitch},
   hudVisible:!$('ui').classList.contains('cleanView'),objective:$('obj').textContent,interaction:actionCtx()?.label??null,
   law:{wanted,heat,seen:LAW.seen,evadeSeconds:evadeT,lastKnown:LAW.known?point(LAW.anchor):null,scene:LAW.scene?point(LAW.scene):null,
    checkedAreas:LAW.checked.size,reportedPlates:[...LAW.plates.keys()],
    limitKmh:TRAFFIC_PATROL.limit,outstandingTickets:PoliceDepartment.tickets.filter(t=>t.driver===p.personId && t.paid===null).length},
   robbery:robbing?{place:robbing.p.name,seconds:robbing.t,total:robbing.p.time}:null,
   outcome:state==='dead'?{kind:deadKind,respawnIn:deadT}:null,
   menu:policeDesk.open?{name:'police',tab:deskTab,station:deskStation?.name,rows:[...$('deskRows').children].map(r=>r.innerText)}:
    globalThis.ResidentCast?.conversation()|| (globalThis.ResidentDirectory?.isOpen()?{name:'residents'}:null)|| (shopOpen&&!deskStation?{name:'shop',items:[...$('items').children].map(r=>({item:r.querySelector('button').dataset.item,text:r.innerText,enabled:!r.querySelector('button').disabled}))}:null)};
 }
 function act(name) {
  if(!actions().includes(name)) throw new Error('Action unavailable. Read observe.actions');
  if(name==='interact') useContextAction();
  else if(name==='toss')useContextAction(true);
  else if(name==='weapon') cycleWeapon();
  else if(name==='gloves') toggleGloves();
  else if(name==='followStreetCase') toggleCaseCamera();
  else if(name.startsWith('answer:'))ResidentCast.answer(Number(name.slice(7)));
  else if(name==='residents')ResidentDirectory.open();
  else if(name==='closeResidents')ResidentDirectory.close();
  else {
   const buttons={camera:'viewMode',hud:'hudMode',exit:'leaveCar'};
   const el=name.startsWith('desk:')?[...policeDesk.querySelectorAll('[data-view]')].find(b=>b.dataset.view===name.slice(5)):
    name.startsWith('buy:')?[...$('items').querySelectorAll('button')].find(b=>b.dataset.item===name.slice(4)):$(buttons[name]||name);
   el.click();
  }
  record('action',{action:name});
 }

 function advance(c) {
  if(!paused || cityMap.open || !['play','dead'].includes(state)) throw new Error('Step requires a paused game after Play');
  const ticks=number(c.ticks??1,'ticks',1,120,true);
  const input={forward:number(c.forward??0,'forward',-1,1),turn:number(c.turn??0,'turn',-1,1),
   fire:flag(c.fire??false,'fire'),sprint:flag(c.sprint??false,'sprint'),looking:c.lookYaw!==undefined||c.lookPitch!==undefined};
  const yaw=number(c.lookYaw??lookYaw,'lookYaw',-Math.PI,Math.PI),pitch=number(c.lookPitch??lookPitch,'lookPitch',-.35,.6);
  lookYaw=yaw;lookPitch=pitch;
  for(let i=0;i<ticks;i++) step(1/30,input);
 }
 function jump(c) {
  playing();
  const target=c.to===undefined?c:destinations().find(p=>p.id===c.to);
  if(!target) throw new Error('Unknown destination. Use places to list IDs');
  const x=number(target.x,'x',MINX,W+150),z=number(target.z,'z',MINZ,FREIGHT.z1);
  const y=groundY(x,z,target.y===undefined?null:number(target.y,'y',-100,200));
  const yaw=number(c.yaw??target.yaw??player.yaw,'yaw',-1e6,1e6);
  const at=new V3(x,y,z),car=player.car;
  if(globalThis.DistrictTest&&!DistrictTest.inside(x,z,car?3:.6))throw Error('Outside this street test');
  if(globalThis.VerveSite?.closed&&x>=247.2&&x<=264.8&&z>=327.2&&z<=376.8)
   throw Error('Closed worksite. Use a survey camera from the sidewalk.');
  collideWorld(at,car?Math.hypot(car.spec.W,car.spec.L)/2:.36);
  if(car && cars.some(other=>other!==car && Math.abs(other.pos.y-y)<2 && dist2(other.pos,at)<(car.spec.L+other.spec.L)/2))
   throw new Error('Another vehicle occupies the landing area');
  at.y=groundY(at.x,at.z,y);
  relocatePlayer(at,yaw);
  record('jump',{to:c.to,position:point(player.pos)});
 }
 function stats(c) {
  playing();
  const caps={health:100,armor:100,cash:100000000,wanted:5};
  const changes=Object.keys(c).filter(k=>k!=='op');
  if(!changes.length) throw new Error('Specify health, armor, cash or wanted');
  for(const k of changes) {
   if(!Object.hasOwn(caps,k)) throw new Error('Unknown stat '+k);
   number(c[k],k,0,caps[k],true);
  }
  for(const k of changes) {
   if(k==='wanted') {
    resetDispatch();wanted=c.wanted;heat=TH[wanted];evadeT=0;LAW.lastLevel=wanted;
    if(wanted) {updateSearchLead(player.pos);LAW.identityUntil=time+12;LAW.dispatchAt=time;}
   } else player[k==='health'?'hp':k]=c[k];
  }
  record('stats',{changes:Object.fromEntries(changes.map(k=>[k,c[k]]))});
 }
 function spawn(model) {
  playing();
  if(!Object.hasOwn(CARSPEC,model)) throw new Error('Unknown model. Use models');
  const spot=laneSpot(6,45);
  if(!spot) throw new Error('No clear street nearby');
  const car=spawnCar(model,spot.x,spot.z,spot.h,null);
  record('spawn',{id:id(car),model,position:point(car.pos)});
 }
 function run(c) {
  if(studying&&!['help','observe','events','filmStatus','profile'].includes(c?.op))
   throw Error('Wait for the 60-frame study to finish');
  if(!c || typeof c!=='object' || Array.isArray(c)) throw new Error('Enter a JSON command object');
  if(tripod&&['clock','film','jump','meet','survey'].includes(c.op))
   throw Error('Clear the inspection camera with {"op":"tripod","clear":true} first');
  switch(c.op) {
   case 'help': return structuredClone(globalThis.VerveReview?{...help,survey:{op:'survey',station:'list'},...(globalThis.VerveSite?{works:{op:'works',action:'read',...(VerveSite.ground?{operations:['dig','slip','impact','reset-ground','rolling']}:{})}}:{})}:help);
   case 'tripod':{
    setTripod(c);draw();
    const view=tripod?{eye:tripod.eye.toArray(),aim:tripod.aim.toArray(),fov:tripod.fov}:null;
    record('tripod',{view});return {view};
   }
   case 'works': {
    if(!globalThis.VerveSite)throw Error('Open a Verve construction phase');
    playing();
    if(!paused&&c.action&&c.action!=='read')throw Error('Pause before changing a service');
    const status=VerveSite.supervise(c);
    if(c.action&&c.action!=='read'){draw();record('works',{action:c.action,id:c.id});}
    return structuredClone(status);
   }
   case 'survey': {
    if(!globalThis.VerveReview)throw Error('Use the Verve review server');
    playing();
    if(!paused||program)throw Error('Pause the game before changing stations');
    const status=VerveReview.select(c.station||'status',jump,c);
    if(!['list','status'].includes(c.station)){draw();record('survey',{station:c.station});}
    return structuredClone(status);
   }
   case 'film': return filmTake(c);
   case 'filmStatus': return film?.info()||{supported:false};
   case 'observe': return observe();
   case 'capture': {
    playing();
    draw();
    // Export from the same canvas while its frame is still valid. The DOM
    // controls, agent panel, device information and any logs are excluded.
    const {x,y,z}=player.pos;
    const label=globalThis.VerveReview?.state().id;
    const filename='commonstreet-'+(label?'verve-'+label:[x,y,z].map(n=>Math.round(n*10)).join('-'))+'.jpg';
    const canvas=renderer.domElement;
    canvas.toBlob(blob=>{
     if(!blob){record('error',{message:'Could not encode the scene'});return;}
     const a=document.createElement('a');
     const url=URL.createObjectURL(blob);
     a.href=url;a.download=filename;a.click();
     setTimeout(()=>URL.revokeObjectURL(url),60000);
    },'image/jpeg',.95);
    return {filename,width:canvas.width,height:canvas.height};
   }
   case 'residents':{const all=ResidentCast.search(c.query||'');return {total:all.length,rows:all.slice(0,number(c.limit??12,'limit',1,100,true)).map(r=>({personId:r.personId,residentId:r.residentId,name:r.name,age:r.age,occupation:r.occupation,home:r.home}))};}
   case 'meet':playing();ResidentDirectory.meet(c.personId);break;
   case 'events': {
    const after=number(c.after??0,'after',0,sequence,true),oldest=history[0]?.sequence??1;
    return {cursor:sequence,missed:Math.max(0,oldest-after-1),events:history.filter(e=>e.sequence>after).map(e=>structuredClone(e))};
   }
   case 'environment':
    if(c.hour===undefined&&c.weather===undefined)return environment();
    playing();setCityEnvironment(c.hour,c.weather);break;
   case 'clock': {
    if(program?.kind==='film')throw Error('Wait for the short film to finish');
    const target=flag(c.paused,'paused');
    const seconds=c.seconds===undefined?null:number(c.seconds,'seconds',1,60);
    if(target&&seconds!==null)throw Error('Set paused to false for a timed sample');
    const scripted=c.moves!==undefined||c.lookYaw!==undefined||c.lookPitch!==undefined;
    if(scripted&&seconds===null)throw Error('Provide a duration for a route');
    if(scripted)playing();
    const route=scripted?movement(c,seconds):null;
    if(pauseTimer!==null){clearTimeout(pauseTimer);pauseTimer=null;program=null;window.commonstreetFrameProfile?.finish();}
    paused=target;clock.getDelta();
    if(seconds!==null) {
     if(route){
      followRoute(route,'sample');
      record('sample-start',{seconds,moves:route.moves});
     }
     window.commonstreetFrameProfile?.restart();
     pauseTimer=setTimeout(()=>{
      paused=true;pauseTimer=null;program=null;clock.getDelta();
      window.commonstreetFrameProfile?.finish();
      record('sample-end',{seconds});
     },seconds*1000);
    }
    break;
   }
   case 'profile': {
    const meter=window.commonstreetFrameProfile;
    if(!meter)throw Error('Open with profile=1 and start a timed sample');
    return meter.report(number(c.offset??0,'offset',0,32768,true),number(c.limit??0,'limit',0,120,true));
   }
   case 'act': act(c.action);break;
   case 'places': case 'world': case 'police': case 'models': case 'fixtures': case 'draws':
    if(!player || state==='building') throw new Error('Wait for the city to finish loading');
    if(c.op==='places') return destinations();
    if(c.op==='fixtures') return StreetFurniture.survey();
    if(c.op==='draws') return auditSceneDraws();
    if(c.op==='world') return world(c);
    if(c.op==='models') return Object.keys(CARSPEC);
    return structuredClone({cases:PoliceDepartment.cases,tickets:PoliceDepartment.tickets,radio:PoliceDepartment.transmissions,contacts:PoliceDepartment.contacts,
     staff:PoliceDepartment.staff.map(s=>({...s,status:PoliceDepartment.status(s)}))});
   case 'step': advance(c);break;
   case 'jump': jump(c);break;
   case 'stats': stats(c);break;
   case 'spawn': spawn(c.model);break;
   default: throw new Error('Unknown operation. Use help');
  }
  record('command',{command:structuredClone(c)});
  // Resuming gameplay schedules the next draw on the browser's next
  // animation frame. Do not submit a second unchanged frame in this task.
  if(c.op!=='clock'||paused||!globalThis.VerveSite)draw();
  return observe();
 }
 window.commonstreetAgent=Object.freeze({get paused(){return paused;},run,cue});
 window.asphaltAgent=window.commonstreetAgent;

 const panel=document.createElement('details');
 panel.id='agent-controller';
 panel.innerHTML='<summary>Agent controller</summary><form><label>JSON command<textarea rows="2" spellcheck="false">{"op":"observe"}</textarea></label><div><button type="submit">Run command</button> <button type="button" id="agent-frame">Save scene</button> <button type="button" id="agent-film" hidden>Save video</button></div><span role="status" id="agent-film-status"></span></form><pre aria-label="Command result" tabindex="0"></pre>';
 const style=document.createElement('style');
 style.textContent='#agent-controller{position:fixed;z-index:1000;top:8px;left:50%;transform:translateX(-50%);width:min(26rem,90vw);background:#17202a;color:#f4f6f8;border:1px solid #607080;border-radius:6px;padding:6px 10px;font:14px system-ui;text-align:left;pointer-events:auto}#agent-controller summary{cursor:pointer}#agent-controller form{display:grid;gap:6px;margin-top:6px}#agent-controller textarea{display:block;width:100%;box-sizing:border-box;font:13px monospace}#agent-controller pre{max-height:30vh;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;user-select:text;font:12px monospace;margin:6px 0}';
 document.head.append(style);document.body.append(panel);
 const output=panel.querySelector('pre');
 if(globalThis.MotionCapture){
  const save=panel.querySelector('#agent-film');
  film=MotionCapture.session(renderer.domElement,save,panel.querySelector('#agent-film-status'));
  save.hidden=!film.info().supported;
 }
 const show=value=>{output.textContent=JSON.stringify(value,null,2);};
 for(const type of ['keydown','keyup']) panel.addEventListener(type,e=>e.stopPropagation());
 panel.querySelector('#agent-frame').onclick=()=>{
  try{show(run({op:'capture'}));}catch(error){show({error:error.message});}
 };
 // Fixed-step contact evidence is opt-in and always separate from the
 // wall-clock movie and timing report. Save only the game canvas.
 if(studies&&globalThis.MotionCapture?.sequence){
  const capture=document.createElement('button'),move=document.createElement('button'),save=document.createElement('button');
  let file=null;
  capture.type=move.type=save.type='button';capture.textContent='Record 60 frames';
  move.textContent='Record move';
  move.title='Enter {"op":"step","forward":0.586,"turn":0,"sprint":false} and choose Record move directly';
  save.textContent='Save frames';save.disabled=true;
  panel.querySelector('#agent-frame').after(capture,move,save);
  // Read the command once. Duration, camera and non-movement inputs belong
  // to the study, so reject overrides instead of passing them to run().
  function readMove(){
   const c=JSON.parse(panel.querySelector('textarea').value);
   if(c?.op!=='step'||Object.keys(c).some(k=>!['op','forward','turn','sprint'].includes(k)))
    throw Error('Use step with forward and optional turn and sprint only');
   const {forward,turn=0,sprint=false}=c;
   number(forward,'forward',-1,1);
   if(Math.abs(forward)<=.12)throw Error('Choose forward outside the walking dead zone (±0.12)');
   return {forward,turn:number(turn,'turn',-1,1),sprint:flag(sprint,'sprint')};
  }
  function checkWalker(){
   if($('sound').getAttribute('aria-pressed')!=='false')throw Error('Set Sound off before recording a move');
   if(player.car||player.down>0||globalThis.CycleRide?.current||globalThis.Fitness?.active||caseCamera.enabled||
    policeDesk.open||globalThis.ResidentCast?.conversation()||globalThis.ResidentDirectory?.isOpen())
    throw Error('Close menus and return to standing on foot');
  }
  capture.onclick=()=>study(false);
  move.onclick=()=>study(true);
  async function study(moving){
   if(studying)return;
   try{
    playing();
    if(!paused||program)throw Error('Pause after Play before recording frames');
    const input=moving?readMove():null;
    if(input)checkWalker();
    const tick=input&&{ticks:1,lookYaw,lookPitch,...input};
    if(file)URL.revokeObjectURL(file);
    file=null;save.onclick=null;studying=true;capture.disabled=move.disabled=save.disabled=true;
    const label=globalThis.VerveReview?.state().id||globalThis.DistrictTest?.key||'city';
    const canvas=renderer.domElement,start=time;
    const blob=await MotionCapture.sequence(canvas,i=>{
     playing();
     if(input)checkWalker();
     if(i)advance(tick||{ticks:1,lookYaw,lookPitch});
     draw();
     if(i%10===0)show({capturing:i+1,frames:60});
    });
    const filename='commonstreet-'+label+(input?'-move':'')+'-30hz.mjpeg';
    file=URL.createObjectURL(blob);
    save.onclick=()=>{
     const a=document.createElement('a');a.href=file;a.download=filename;a.click();
    };
    save.disabled=false;
    const result={filename,frames:60,hz:30,width:canvas.width,height:canvas.height,bytes:blob.size,start,end:time};
    if(input)result.move=input;
    record('frame-study',result);show(result);
   }catch(error){show({error:error.message});}
   finally{
    if(studying){studying=false;capture.disabled=move.disabled=false;clock.getDelta();}
   }
  }
 }
 // The street survey already provides its own extended measurements.
 // Offer the same one-click access to frame intervals in ordinary tests.
 const profile=window.commonstreetFrameProfile;
 if(profile?.exportSample&&!globalThis.VerveSite){
  const save=document.createElement('button');
  save.type='button';save.textContent='Save timings';
  panel.querySelector('#agent-frame').after(save);
  save.onclick=()=>{
   try{
    const {json,frames,truncated}=profile.exportSample();
    const a=document.createElement('a');
    a.download='commonstreet-'+(globalThis.DistrictTest?.key||'city')+'-timing-'+Date.now()+'.json';
    const url=URL.createObjectURL(new Blob([json],{type:'application/json'}));
    try{a.href=url;a.click();show({filename:a.download,frames,truncated});}
    finally{setTimeout(()=>URL.revokeObjectURL(url),10000);}
   }catch(error){show({error:error.message});}
  };
 }
 panel.querySelector('form').onsubmit=e=>{
  e.preventDefault();
  try{show(run(JSON.parse(panel.querySelector('textarea').value)));}
  catch(error){show({error:error.message});}
 };
 panel.addEventListener('toggle',()=>{if(panel.open&&!output.textContent) show(help);});
 // A modal dialog makes the rest of the page inert. Keep the controller inside its active surface.
 new MutationObserver(()=>{(policeDesk.open?policeDesk:document.body).append(panel);}).observe(policeDesk,{attributes:true,attributeFilter:['open']});
 const modelContext=document.modelContext||navigator.modelContext;
 if(modelContext?.registerTool) {
  const tool={
   name:'commonstreet',description:'Play and inspect this Commonstreet tab. Send {"op":"help"} for commands and examples.',
   inputSchema:{type:'object',properties:{command:{type:'object',properties:{op:{type:'string'}},required:['op']}},required:['command']},
   execute:({command})=>{
    try{return {content:[{type:'text',text:JSON.stringify(run(command))}]};}
    catch(error){return {isError:true,content:[{type:'text',text:error.message}]};}
   }
  };
  try {Promise.resolve(modelContext.registerTool(tool)).catch(e=>record('error',{message:String(e)}));}
  catch(e){record('error',{message:String(e)});}
 }
 $('play').addEventListener('click',()=>{if(paused&&!studying&&state==='play') {step(1/30,{forward:0,turn:0});draw();}});
})();
