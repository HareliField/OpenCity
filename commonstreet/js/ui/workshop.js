/* A separate entry point: no world construction, audio, resident index or AI.
 * Navigation discards the previous WebGL context, so a long review never keeps
 * all inspected models, generated textures, or skeletons in a scene cache. */
(async () => {
 const $ = id => document.getElementById(id);
 const query = new URLSearchParams(location.search);
 const view = $('view'), stage = $('stage');
 if(location.hash==='#streets')$('streets').open=true;
 const T = THREE;
 const options = new Map();
 const add = (kind, id, title, source) => {
  let group = [...$('model').children].find(g => g.label === kind);
  if (!group) {
   group = document.createElement('optgroup');
   group.label = kind;
   $('model').append(group);
  }
  group.append(new Option(title,id));
  options.set(id, {kind,id,title,source});
 };
 for (const [kind,family] of [['Street furniture',globalThis.Esplanade],['Shop transport',globalThis.CycleWorks],['Homes and offices',globalThis.RoomFurniture],['Shops and dining',globalThis.RetailFixtures],['Seabright Court gym',globalThis.Fitness]]) {
  if (family) for (const [id,item] of Object.entries(family.items)) add(kind,id,item.title,family);
 }
 for(const [i,title] of ['Pier Beach','Rain-soaked verge','Dry verge'].entries()) add('Ground and water','ground-'+i,title);
 for(const [id,entry] of Object.entries(RoomTour.layouts)){
  add(entry.category||(id==='tide'?'Ground and water':entry.planting?'Living landscapes':id==='coupe'?'Vehicles':'Room inspections'),id,entry.title);
 }
 for(const row of globalThis.ShopShifts?.records||[]){
  const source=globalThis[row.factory];
  if(source)add('Work routines',row.id,row.name,source);
 }
 if(globalThis.IdaStudy&&['localhost','127.0.0.1','[::1]'].includes(location.hostname))
  add('Work routines',IdaStudy.id,IdaStudy.station.name,IdaStudy);
 add('Character study','player','Coastal player');
 const item = options.get(query.get('item')) || options.values().next().value;
 $('model').value = item.id;
 $('category').textContent = item.kind;
 stage.dataset.item=item.id;
 $('name').textContent = item.title;
 document.title = item.title + ' · Commonstreet Workshop';
 const room=Object.hasOwn(RoomTour.layouts,item.id),coupe=item.id==='coupe';
 const worker=item.kind==='Work routines';
 let shift,workplace,workerRate=1,workerPaused=false,workerCue=false;
 $('worker').hidden=!worker;
 $('detailActions').hidden=!coupe;
 let tour;
 const isPlayer = item.id === 'player', terrain = item.id.startsWith('ground-');
 const cycle = item.kind==='Shop transport', fitness=item.kind==='Seabright Court gym';
 $('driveSwitch').hidden=!fitness;
 $('powerSwitch').hidden = !RoomTour.shops[item.id]&&!['workstation','patisserie-case','coffee-counter','treadmill','bank','cottage','pump','yard','seabreeze','vinyl','seabright','diner','arcade'].includes(item.id);
 let inspection=false,distanceRolled=0,rider=null,handleYaw=0;
 async function inspectRider(){
  if(!rider&&inspection&&$('rider').checked){
   const message=$('riderState');
   message.textContent='Loading one rider…';$('rider').disabled=true;
   try{
    const loader=new T.GLTFLoader();
    const [motion,model]=await Promise.all(['anim_x','Male_Adult_07'].map(name=>loader.loadAsync('models/'+name+'.json')));
    addAnimSource('rider',motion,0,null);
    addTemplate('Male_Adult_07',model,'player','rider',{idle:'idle',walk:'walk',run:'run'});
    const actor=makeChar('Male_Adult_07',{parent:scene,shadow:true});
    rider={actor,pose:CycleRide.fitRider(actor)};
    message.textContent='';
   }catch(e){message.textContent='Rider unavailable. '+e.message;$('rider').checked=false;}
   finally{$('rider').disabled=false;}
  }
  if(!rider)return;
  rider.actor.root.visible=inspection&&$('rider').checked;
  measure();dirty=true;
 }
 $('cycle').hidden=!cycle;
 function setSelect(id, fallback) {
  const el = $(id);
  el.value = query.get(id);
  if (!el.value) el.value = fallback;
 }
 setSelect('lod','0'); setSelect('variant','0'); setSelect('light','day');
 function change() {
  const same=$('model').value===item.id;
  const params = new URLSearchParams({item:$('model').value,
   lod:same?$('lod').value:'0',variant:same?$('variant').value:'0',light:$('light').value});
  location.search = params.toString();
 }
 for (const id of ['model','lod','variant']) $(id).onchange = change;
 $('details').hidden = worker || isPlayer || terrain || room;
 $('variants').hidden = worker || isPlayer || terrain || (room&&!coupe);
 $('person').hidden = !isPlayer;
 $('rigid').hidden = worker || isPlayer || terrain || room;
 const renderer = new T.WebGLRenderer({canvas:view, antialias:true, alpha:true, powerPreference:'low-power'});
 renderer.outputEncoding = T.sRGBEncoding;
 renderer.toneMapping = T.ACESFilmicToneMapping;
 renderer.toneMappingExposure = .82;
 renderer.setPixelRatio(Math.min(Math.max(1.25,window.devicePixelRatio||1),1.5));
 renderer.shadowMap.enabled = true;
 renderer.shadowMap.type = T.PCFSoftShadowMap;
 THREE.DefaultLoadingManager.onLoad=()=>{dirty=true;};
 const contacts=WorkshopLight.create(renderer,room);
 $('aoControl').hidden=!contacts;
 $('ao').onchange=()=>{dirty=true;};
 const scene = new T.Scene(), camera = new T.PerspectiveCamera(33,1,.01,200);
 const key = new T.DirectionalLight(0xfff7ed,1.7);
 key.castShadow = true;
 key.shadow.mapSize.set(1024,1024);
 key.shadow.normalBias = .0015;
 key.shadow.bias = -.000045;
 const fill = new T.HemisphereLight(0xe0eeff,0xf0d7c1,1.05);
 const rim = new T.DirectionalLight(0xe1f1ff,.68);
 rim.position.set(1,1,-2);
 const ground = new T.Mesh(new T.PlaneGeometry(80,80),new T.ShadowMaterial({color:0x303831, opacity:.27}));
 ground.rotation.x = -Math.PI/2;
 ground.receiveShadow = true;
 scene.add(ground,key,key.target,fill,rim);
 const pmrem = new T.PMREMGenerator(renderer);
 new T.TextureLoader().load('tex/env-daylight.jpg',t => {
  t.encoding = T.sRGBEncoding;
  scene.environment = pmrem.fromEquirectangular(t).texture;
  t.dispose(); pmrem.dispose(); dirty = true;
 },undefined,()=>pmrem.dispose());
 function lighting() {
  const v = $('light').value, dusk = v==='sunset', grey = v==='cloud';
  stage.dataset.light = v;
  key.color.setHex(dusk?0xffb07e:grey?0xc6d6ea:0xfff2db);
  key.intensity = dusk?1.9:grey?.48:1.5;
  key.position.set(-3,dusk?1.55:5,3.5);
  fill.intensity = dusk?.56:grey?1.33:.93;
  rim.intensity = grey?.32:dusk?.48:.62;
  ground.material.opacity = grey?.16:.30;
  tour?.relight();
  dirty = true;
 }
 let dirty = true, yaw = .59, pitch = (worker||isPlayer)?.055:terrain?.75:.24, zoom = 1;
 let model, person, exhibit, rig, cart, impact, paused=false, slow=false, cartView, helpers=[], simTime=0, running=false;
 let poseTime=0, motion=true, factor=1, previous=0, n=0, duration=0, stable=false;
 const center = new V3(), extents = new V3();
 const box = new T.BoxGeometry(1,1,1);
 const boundsMat = new T.MeshBasicMaterial({color:0x00b59d, wireframe:true, depthTest:false, transparent:true,opacity:.81});

 $('light').onchange = lighting;
 lighting();
 function angle(name) {
  if(tour){if(name){yaw=pitch=0;}dirty=true;return;}
  [yaw,pitch] = ({front:[0,0],side:[Math.PI/2,0],back:[Math.PI,0],top:[0,Math.PI/2-.001],angled:[.59,(worker||isPlayer)?.055:terrain?.75:.24]})[name]||[yaw,pitch];
  if (cycle&&name==='angled') yaw=1.04;
  if (item.id.endsWith('-table')&&name==='angled') pitch=.44;
  if(terrain&&['front','back','side'].includes(name))pitch=.49;
  for(const button of document.querySelectorAll('[data-view]')) button.setAttribute('aria-pressed',String(button.dataset.view===name));
  dirty=true;
 }
 for (const control of document.querySelectorAll('[data-view]')) control.onclick=()=>{
  $('auto').checked=false;
  angle(control.dataset.view);
 };
 function draw(width=view.clientWidth, height=view.clientHeight) {
  if (!width || !height || !model) return;
  if (view.width !== Math.floor(width*renderer.getPixelRatio()) || view.height !== Math.floor(height*renderer.getPixelRatio()))
   renderer.setSize(width,height,false);
  camera.aspect=width/height;
  if(tour)tour.cameraAt(camera,yaw,pitch,zoom);
  else {
  const horizontal = Math.hypot(extents.x,extents.z), vertical = Math.max(extents.y,Math.min(horizontal,extents.x)*.4);
  const fit = Math.max(vertical/.69, horizontal/(camera.aspect*.80), horizontal*Math.abs(Math.sin(pitch))/.76);
  // The room keeps a wide, fixed light frustum so moving parts retain contact shadows.
  key.target.position.x=center.x;key.target.position.z=center.z;
  key.position.x=center.x-3;key.position.z=center.z+3.5;
  const distance = (.5*fit/Math.tan(camera.fov*Math.PI/360)+horizontal*.37) * zoom;
  camera.position.set(Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(distance).add(center);
  camera.lookAt(center);
  camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[9]+=.025;
  }
  if(contacts&&$('ao').checked&&!$('wire').checked){
   renderer.setClearAlpha(0);
   contacts.render(scene,camera,coupe?1.22:room?item.id==='bank'?.73:1.02:1.16,$('light').value);
  }else{
   renderer.setClearColor($('light').value==='day'?0xdfe4de:$('light').value==='cloud'?0xcbd3db:0xe8d5c5,1);
   renderer.render(scene,camera);
   renderer.setClearColor(0x000000,0);
  }
  if(item.id==='tide'||tour?.spec.liveGeometry)geometry();
  $('calls').textContent=renderer.info.render.calls.toLocaleString('en-US');
  dirty=false;
 }
 function exportSheet(sheet,filename){
  sheet.toBlob(blob=>{
   if(!blob){$('message').textContent='The view could not be saved.';return;}
   const a=document.createElement('a');
   a.href=URL.createObjectURL(blob);a.download=filename+'.jpg';a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  },'image/jpeg',.96);
 }
 function saveAngle(){
  // Force this particular frame so the browser still owns its pixels.
  draw();
  const shot=document.createElement('canvas');
  shot.width=view.width;shot.height=view.height;
  const g=shot.getContext('2d');
  g.fillStyle='#e4e6e4';g.fillRect(0,0,shot.width,shot.height);
  g.drawImage(view,0,0);
  const cameraName=tour?tour.spec.views[tour.index][0]:
   document.querySelector('[data-view][aria-pressed=true]')?.dataset.view||'orbit';
  exportSheet(shot,'commonstreet-'+item.id+'-'+cameraName.replace(/[^a-zA-Z0-9]+/g,'-').toLowerCase());
 }
 // Capture four views of the exact same simulation frame without a second GPU context.
 function saveSheet(details=false) {
  const sheet=document.createElement('canvas');
  const w=isPlayer||worker?512:room?1000:840, h=isPlayer||worker?800:room?650:580;
  sheet.width=w*2;sheet.height=h*2;
  const g=sheet.getContext('2d');
  const selected=document.querySelector('[data-view][aria-pressed=true]')?.dataset.view;
  const old=[yaw,pitch,zoom], pr=renderer.getPixelRatio(),station=tour?.index;
  const states=tour?.spec.beginProof?.(tour.root);
  renderer.setPixelRatio(1);
  try {
   const topView=terrain||item.id.endsWith('-table')||item.id==='coffee-counter';
   const proof=coupe&&details?[0,10,9,5]:tour?.spec.proof;
   const views=tour?proof.map(k=>tour.spec.views[k][0]):['angled','front','side',topView?'top':'back'];
   for (const [i,name] of views.entries()) {
    angle(name);zoom=tour?1:.89;
    if(tour){tour.select(proof[i]);states?.show(proof[i]);}
    const x=i%2*w,y=(i>>1)*h;
    draw(w,h);
    g.fillStyle='#e4e6e4';g.fillRect(x,y,w,h);
    g.drawImage(view,x,y,w,h);
    if(tour){g.fillStyle='rgba(249,249,243,.86)';g.fillRect(x+8,y+6,310,28);}
    g.fillStyle='#1c3734';g.font='500 14px system-ui';
    g.fillText(item.title+'   /   '+name+'   /   '+$('light').value,x+18,y+25);
   }
  } finally {
   if(tour){states?.restore();tour.select(station);}
   angle(selected);[yaw,pitch,zoom]=old;
   renderer.setPixelRatio(pr);
   draw();
  }
  exportSheet(sheet,'commonstreet-'+item.id+(details?'-details-':'-')+
   (isPlayer?$('clip').value:$('lod').value+'-'+$('variant').value));
 }
 function changeZoom(k) {zoom = Math.min(3.5,Math.max(.19,zoom*k));dirty=true;}
 $('closer').onclick=()=>changeZoom(.8);
 $('farther').onclick=()=>changeZoom(1.25);
 $('fit').onclick=()=>{zoom=1;angle('angled');};
 view.onwheel=e=>{e.preventDefault();changeZoom(Math.exp(e.deltaY*.0012));};
 let drag;
 view.onpointerdown=e=>{
  view.setPointerCapture(e.pointerId);
  drag=[e.clientX,e.clientY,yaw,pitch];$('auto').checked=false;
 };
 view.onlostpointercapture=()=>drag=null;
 view.onpointermove=e=>{
  if (!drag) return;
  yaw=drag[2]-(e.clientX-drag[0])*.009;
  pitch=Math.max(-1.53,Math.min(1.53,drag[3]+(e.clientY-drag[1])*.008));
  angle('');
 };
 view.onkeydown=e=>{
  const command={ArrowLeft:()=>yaw-=.1,ArrowRight:()=>yaw+=.1,ArrowUp:()=>pitch=Math.min(1.54,pitch+.1),ArrowDown:()=>pitch=Math.max(-1.54,pitch-.1),'+':()=>changeZoom(.8),'-':()=>changeZoom(1.25)}[e.key];
  if (command) {e.preventDefault();command();angle('');}
 };
 function wireframe() {
  model.traverse(node=>{
   if (node.isMesh) for (const m of [node.material].flat()) m.wireframe=$('wire').checked;
  });
  dirty=true;
 }
 $('wire').onchange=wireframe;
 $('auto').onchange=()=>{angle('');dirty=true;};
 function geometry() {
  let triangles=0;
  for(const object of [model,rider?.actor.root,workplace])object?.traverseVisible(m=>{
   if (m.isMesh) triangles+=(m.geometry.index||m.geometry.attributes.position).count/3*(m.isInstancedMesh?m.count:1);
  });
  const value=Math.round(triangles).toLocaleString('en-US');
  if($('triangles').textContent!==value)$('triangles').textContent=value;
 }
 function measure() {
  const bounds = new T.Box3().setFromObject(model);
  bounds.getCenter(center);
  bounds.getSize(extents);
  if (rider?.actor.root.visible){extents.y=2.12;center.y=1.01;}
  if (person) { center.set(0,.91,0);extents.set(.85,1.84,.52); }
  if (worker) {center.set(0,.87,0);extents.set(.90,1.79,.53);}
  const dims=bounds.getSize(new V3());
  $('size').textContent=dims.toArray().map(k=>k.toFixed(2)).join(' × ')+' m';
  const range=Math.max(extents.x,extents.z,extents.y)*1.65;
  Object.assign(key.shadow.camera,{left:-range,right:range,top:range,bottom:-range,near:.1,far:45});
  key.shadow.camera.updateProjectionMatrix();
  geometry();
 }
 function boundaries() {
  for (const m of helpers) scene.remove(m);
  helpers=[];
  if ($('colliders').checked) for (const chunk of rig.chunks) {
   for (const part of chunk.parts) for (const shape of part.boxes) {
    const m=new T.Mesh(box,boundsMat);
    m.renderOrder=10;
    m.matrixAutoUpdate=false;
    m.position.fromArray(shape.center);
    m.scale.fromArray(shape.size);
    if (shape.rotation) m.rotation.set(...shape.rotation);
    m.updateMatrix();
    m.userData.local=m.matrix.clone();
    m.userData.parent=chunk.root;
    helpers.push(m);scene.add(m);
   }
  }
  dirty=true;
 }
 function alignBounds() {
  for (const m of helpers) {
   const obj=m.userData.parent;
   obj.updateMatrix();
   m.matrix.multiplyMatrices(obj.matrix,m.userData.local);
   m.matrixWorldNeedsUpdate=true;
  }
 }
 function clear() {
  if(rig&&fitness)for(const chunk of rig.chunks)Fitness.dispose?.(chunk.root);
  rig?.dispose();
  if (cart) {physRemove(cart);scene.remove(cartView);cart=null;}
  PH.accumulator=0;
  simTime=0;running=false;paused=false;impact=null;
  $('transport').hidden=true;$('pauseTest').textContent='Pause';
  $('contactResult').textContent='';
 }
 function build() {
  clear();
  model=item.source.build(item.id,{lod:Number($('lod').value),variant:Number($('variant').value),powered:$('powered').checked});
  model.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});
  scene.add(model);
  measure();
  const parts=StreetAssembly.describe(model);
  $('parts').textContent=parts.length+' · '+parts.reduce((s,p)=>s+p.mass,0).toFixed(2)+' kg';
  rig=StreetAssembly.create(model,{resting:true,onBreak:()=>boundaries()});
  boundaries();wireframe();
 }
 function test(drop) {
  build();
  if (drop) {
   for (const {body} of rig.chunks) {
    body.position.y+=1; body.previousPosition.copy(body.position);
    body.aabbNeedsUpdate=true; body.wakeUp();
   }
   zoom=Math.max(zoom,1.5);
  } else {
   impact=WorkshopImpact.launch(extents,Number($('speed').value),rig);
   cart=impact.body;
   cartView=WorkshopImpact.display(impact.height);
   scene.add(cartView);
   zoom=Math.max(zoom,1.35);
  }
  $('transport').hidden=false;
  running=true;dirty=true;
 }
 function simulate(dt) {
  physStep(dt);
  rig.update();
  if (cart) {
   cartView.position.copy(cart.position);cartView.quaternion.copy(cart.quaternion);
  }
  simTime+=dt;
  const state=impact ? (impact.contacts?'Contact at '+impact.firstSpeed.toFixed(1)+' m/s':'No contact yet') : 'Free drop';
  $('contactResult').textContent=simTime.toFixed(2)+' s · '+state+' · '+ (rig.broken.length ? 'Detached '+rig.broken.join(', ') : 'Joints intact');
  const target=rig.main.body.position;
  center.x+=(target.x-center.x)*Math.min(1,dt*16);
  center.z+=(target.z-center.z)*Math.min(1,dt*16);
  center.y+=(Math.max(.16,target.y)-center.y)*Math.min(1,dt*10);
  if (simTime>=6 || (simTime>.5 && PH.w.bodies.every(b=>!b.mass || b.sleepState===CANNON.Body.SLEEPING))) running=false;
  if(!running)$('transport').hidden=true;
  dirty=true;
 }
 function setMotion(v) { motion=v;$('playback').textContent=v?'Pause':'Play'; }
 function pose(t) {
  const clip=$('clip').value;
  poseTime=t;
  person.pose(clip,poseTime);
  $('time').value=(poseTime/person.clips[clip].duration)%1;
  dirty=true;
 }
 if (isPlayer) {
  person=await PlayerWardrobe.preview();
  model=person.root;scene.add(model);
  for (const k of Object.keys(person.clips)) $('clip').add(new Option(k.replaceAll('_',' '),k));
  setSelect('clip','idle');
  let dial=0;
  function walk(dt){
   const speed=Number($('pace').value),sample=person.advance(dt,speed);
   if((dial-=dt)<=0){
    dial=.08;
    $('paceState').textContent=sample.motion.replaceAll('-',' ')+' · '+speed.toFixed(1)+' m/s';
   }
   dirty=true;
  }
  function advance(dt){if($('gait').checked)walk(dt);else pose(poseTime+dt);}
  person.advancePreview=advance;
  $('gait').onchange=()=>{
   const on=$('gait').checked;
   $('clip').disabled=$('time').disabled=on;$('paceControls').hidden=!on;
   if(on)walk(0);else pose(0);
   setMotion(true);
  };
  for(const btn of document.querySelectorAll('[data-gait]'))btn.onclick=()=>{
   $('pace').value=btn.dataset.gait;dial=0;setMotion(true);
  };
  $('clip').onchange=()=>{pose(0);setMotion(true);};
  $('playback').onclick=()=>setMotion(!motion);
  $('slow').onclick=()=>{factor=factor===1?.25:1;$('slow').setAttribute('aria-pressed',String(factor===.25));};
  $('nextFrame').onclick=()=>{setMotion(false);advance(1/24);};
  $('time').oninput=()=>{setMotion(false);pose(Number($('time').value)*person.clips[$('clip').value].duration);};
  for (const layer of ['jacket','shirt','pants','socks','shoes']) {
   const label=document.createElement('label'), input=document.createElement('input');
   input.type='checkbox';input.checked=true;input.id='wear-'+layer;
   label.append(input,' '+layer[0].toUpperCase()+layer.slice(1));
   if(layer==='shirt')input.disabled=true;
   input.onchange=()=>{
    const flags={[layer]:input.checked};
    if(layer==='jacket'){
     $('wear-shirt').disabled=input.checked;
     if(input.checked){$('wear-shirt').checked=true;flags.shirt=true;}
    }
    person.dress(flags);advance(0);geometry();
   };
   $('dress').append(label);
  }
  const bones=new Set();
  model.traverse(m=>{if(m.isBone)bones.add(m);});
  $('partLabel').textContent='Rig joints';
  $('parts').textContent=bones.size;
  pose(0);measure();
  $('note').textContent='Fitting study. Check the full motion and each garment layer before release.';
 } else if (worker) {
  shift=item.source.acquire();
  if(!shift||!await shift.ready)throw Error('Worker is unavailable');
  addEventListener('pagehide',event=>{if(!event.persisted)shift.release();},{once:true});
  model=shift.root;scene.add(model);
  const joints=new Set();
  model.traverse(o=>{if(o.isSkinnedMesh)for(const b of o.skeleton.bones)joints.add(b);});
  $('partLabel').textContent='Rig joints';$('parts').textContent=joints.size;
  const station=item.source.station||ShopShifts.records.find(r=>r.id===item.id);
  $('shelfSwitch').hidden=!station.inspect;
  $('showShelf').onchange=()=>{
   if($('showShelf').checked&&!workplace){
    workplace=station.inspect(station);
    scene.add(workplace);
   }
   if(workplace)workplace.visible=$('showShelf').checked;
   if(workplace?.visible){
    [yaw,pitch,zoom]=station.view;
    angle('');
   }else angle('angled');
   geometry();
  };
  $('visitorYaw').oninput=()=>$('visitorLabel').textContent=$('visitorYaw').value+'°';
  if(station.visitorAngle!=null){
   $('visitorYaw').value=station.visitorAngle;
   $('visitorYaw').oninput();
  }
  if(station.fixedAir){
   $('draft').hidden=true;
   document.querySelector('label[for="draft"]').hidden=true;
  }
  $('draft').oninput=()=>$('draftLabel').textContent=$('draft').value+' m/s';
  function pauseWorker(value){workerPaused=value;$('workerPause').textContent=value?'Play':'Pause';}
  $('workerCue').hidden=!station.reacts;
  $('workerCue').onclick=()=>{workerCue=true;if(workerPaused)updateWorker(1/60);};
  $('workerPause').onclick=()=>pauseWorker(!workerPaused);
  $('workerStep').onclick=()=>{pauseWorker(true);updateWorker(1/60);};
  $('workerSlow').onclick=()=>{
   workerRate=workerRate===1?.25:1;
   $('workerSlow').textContent=workerRate===1?'¼ speed':'Full speed';
  };
  $('note').textContent=station.fixedAir?'Fitting study · Check the grip, the sleeves and the basket landing. The jacket uses a recorded indoor take.':
   'Check a silent work cycle. Bring a visitor near and watch the response.';
  updateWorker(0);measure();
 } else if (room) {
  tour=RoomTour.load(item.id,scene,{ground,key,rim,fill},reset=>{
   if(reset){yaw=pitch=0;zoom=1;$('auto').checked=false;}
   dirty=true;
  });
  model=tour.root;
  if(tour.spec.sectionPlanes)renderer.localClippingEnabled=true;
  if(model.userData.ready)await model.userData.ready;
  geometry();
  $('size').textContent=tour.spec.size.map(v=>v.toFixed(2)).join(' × ')+' m';
  $('parts').textContent=String(model.children.length);
  $('partLabel').textContent='Model groups';
  $('note').textContent=tour.spec.note?tour.spec.note:coupe?'Compare three finishes. Motion, Service and Impact inspect the working parts.':
   tour.spec.planting?'Change the wind and surface moisture. Watch the root line as branches bend.':
   item.id==='tide'?'Drop one object over the moving water. Follow keeps it in frame. Step advances one physics tick.':
   item.id==='soundings'?'Inspect the bottle upright, then turn it on its side and check the water level.':
   item.id==='diner'?'Check the booths, kitchen and hot breakfast counter. Compare the service lamps with district power off.':
   item.id==='arcade'?'Inspect the copper espresso machine and reading tables. Check the coffee counter with and without power.':
   item.id==='seabright'?'Tour the gym, lockers, mail room and café. Try Coffee or Lockers, then compare the same view during a power cut.':
   item.id==='hospital'?'Inspect the lobby and offices. Choose Drinks to test the vending machine and printer, then switch the power off.':
   item.id==='mare'?'Select Espresso to brew. Switch views and return for another pour, or turn off power to check the gauges.':
   item.id==='atlas'?'Slide the river index drawer and check the lamp. Choose Mavis Yeo to watch the atlas in use.':
   item.id==='juniper'?'Choose Stitch for a four-second sewing test, or Fitting to draw and release the curtain. Power loss stops the needle.':
   RoomTour.shops[item.id]?'Compare the window displays with the lights on and off. Swing the door to check the full passage.':
   item.id==='vinyl'?'Inspect the shelves and switch on the turntable for a silent 12-second motion test.':
   item.id==='yard'?'Inspect the gate at any height. Inside and Bench show the working bay.':
   item.id==='pump'?'Switch off the main or electricity and watch the drive and pressure recover.':
   'Select a viewpoint and drag to look around. This room loads independently of the street.';
  $('powered').onchange=()=>tour.setPower($('powered').checked);
 } else if (terrain) {
  exhibit=CoastalGround.exhibit(Number(item.id.split('-')[1]));
  model=exhibit.root;scene.add(model);measure();center.y=0;
  $('note').textContent='Four-metre cutaway. Watch footprints, tread and wind change with surface conditions.';
  $('partLabel').textContent='Surface layers';
  $('parts').textContent=model.children.length;
 } else {
  physInit();build();
  $('pauseTest').onclick=()=>{paused=!paused;$('pauseTest').textContent=paused?'Play':'Pause';};
  $('quarterTest').onclick=()=>{slow=!slow;$('quarterTest').setAttribute('aria-pressed',String(slow));};
  $('oneTick').onclick=()=>{paused=true;$('pauseTest').textContent='Play';simulate(PHYS_DT);};
  $('reset').onclick=()=>{build();zoom=1;};
  $('drop').onclick=()=>test(true);
  $('hit').onclick=()=>test(false);
  $('speed').oninput=()=>$('speedValue').textContent=$('speed').value+' m/s';
  $('colliders').onchange=boundaries;
  $('drive').onchange=()=>{
   $('rigid').hidden=$('drive').checked;
   $('colliders').checked=false;
   build();
   if($('drive').checked)rig.suspend();
  };
  $('powered').onchange=()=>{
   if(fitness){
    if(!rig.broken.length)Fitness.preview(model,simTime,$('powered').checked);
    dirty=true;return;
   }
   for(const {root} of rig.chunks)root.traverse(n=>{
    if(n.isMesh&&n.material.userData.roomPower)
     n.material=item.source.powerMaterial(n.material,$('powered').checked);
   });
   dirty=true;
  };
  if(cycle){
   $('service').onchange=()=>{
    inspection=$('service').checked;
    $('bikeTest').hidden=!inspection;
    $('rigid').hidden=inspection;
    $('colliders').checked=false;
    build();
    if(inspection)rig.suspend();
    distanceRolled=0;
    inspectRider();
   };
   $('rider').onchange=inspectRider;
   $('travel').oninput=()=>$('roll').textContent=$('travel').value+' km/h';
   $('steer').oninput=()=>$('angle').textContent=$('steer').value+'°';
  }
  $('note').textContent='Review the assembled model with a 62 kg test cart or a one-metre drop.';
 }
 angle(query.get('view')||'angled');
 function updateWorker(dt){
  shift.update(dt,{near:$('visitor').checked,yaw:Number($('visitorYaw').value)*Math.PI/180,wind:Number($('draft').value),startle:workerCue});
  workerCue=false;
  $('workerStatus').textContent=shift.activity;dirty=true;
 }
 const capture=MotionCapture.session(view,$('saveFilm'),$('filmState'));
 $('filmTools').hidden=!capture.info().supported;
 let recording=false;
 $('beginFilm').onclick=()=>{
  function finish(){
   recording=false;dirty=true;$('beginFilm').disabled=false;
   $('contactSheet').disabled=false;$('detailSheet').disabled=false;
  }
  try{
   capture.record(6,item.id+'-motion',finish);
   recording=true;$('beginFilm').disabled=true;$('contactSheet').disabled=true;$('detailSheet').disabled=true;
  }catch(e){finish();$('filmState').textContent=e.message;}
 };
 new ResizeObserver(()=>dirty=true).observe(stage);
 function tick(now) {
  requestAnimationFrame(tick);
  const elapsed = previous?(now-previous)*.001:0;
  previous=now;
  if(document.hidden) {previous=0;return;}
  const dt=Math.min(elapsed,.066);
  if ($('auto').checked) {yaw+=dt*.44;dirty=true;}
  if(recording)dirty=true;
  if(shift&&!workerPaused)updateWorker(dt*workerRate);
  if (person&&motion)person.advancePreview(dt*factor);
  if (tour)tour.update(dt);
  if (fitness&&$('drive').checked) {
   if(item.id!=='treadmill'||$('powered').checked)simTime+=dt;
   Fitness.preview(model,simTime,$('powered').checked);dirty=true;
  }
  if (inspection) {
   distanceRolled+=Number($('travel').value)/3.6*dt;
   handleYaw+=(Number($('steer').value)*Math.PI/180-handleYaw)*(1-Math.exp(-13*dt));
   item.source.pose(model,{steer:handleYaw,distance:distanceRolled,
    crank:distanceRolled/(item.source.items[item.id].radius*2.65),fold:1,seatDrop:rider?.actor.root.visible?.052:0});
   if(rider?.actor.root.visible)rider.pose(model);
   dirty=true;
  }
  if (running && !paused) simulate(slow?dt*.25:dt);
  if (exhibit) {exhibit.update(dt);dirty=true;}
  if (!dirty) {
   if (stable) {$('fps').textContent='Resting';n=0;duration=0;}
   stable=false;return;
  }
  alignBounds();
  draw();
  if (stable&&elapsed>0) {
   duration+=elapsed;n++;
   if(duration>=1){$('fps').textContent=(n/duration).toFixed(1);n=0;duration=0;}
  }
  stable=true;
 }
 $('message').textContent='';
 $('contactSheet').disabled=false;
 $('saveAngle').disabled=false;
 $('saveAngle').onclick=saveAngle;
 $('contactSheet').onclick=()=>saveSheet();
 $('detailSheet').onclick=()=>saveSheet(true);
 requestAnimationFrame(tick);
})().catch(e=>{
 console.error(e);
 document.getElementById('message').textContent='Preview unavailable. '+e.message;
});
