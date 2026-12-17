/* A seven metre sample of the same sand, waves, forces and rigid solver as
 * the shore, with one body and no other part of the city. Body coordinates
 * stay in world metres. Only the inspection meshes are rebased. */
globalThis.TideBench=(()=>{
 const T=THREE;
 const samples={
  parcel:{t:'receiving-carton',dims:[.466,.315,.338],mass:4.0},
  bottle:{t:'sealed-bottle',dims:[.067,.21,.067],mass:.196},
  block:{t:'ballast',dims:[.16,.16,.16],mass:9}
 };
 const sites={open:[W+71,325],harbor:[W+76,960],beach:[W+62,325]};
 const states=new WeakMap();
 function specimen(key){
  const s=samples[key],root=new T.Group();
  const material=new T.MeshStandardMaterial({color:key==='parcel'?0xb58d5e:0x818380,roughness:.92});
  if(key==='bottle'){
   const bottle=Soundings.build();
   bottle.position.y=-s.dims[1]/2;
   root.add(bottle);return root;
  }
  const cube=new T.Mesh(new T.BoxGeometry(...s.dims),material);
  cube.castShadow=cube.receiveShadow=true;root.add(cube);
  if(key==='parcel'){
   const request=requestScenery('receiving-carton');
   if(request)root.userData.ready=request.then(template=>{
    if(!template)return;
    const node=modelInstance(template,s.dims);
    node.position.y=-s.dims[1]/2;
    cube.visible=false;root.add(node);
   });
  }else{
   // Calibration block. Two contrasting cast-in stripes make rotation visible.
   const band=new T.MeshStandardMaterial({color:0xebad32,roughness:.8});
   for(const x of [-.05,-.031]){
    const mesh=new T.Mesh(new T.BoxGeometry(.01,.1604,.1604),band);
    mesh.position.x=x;root.add(mesh);
   }
  }
  return root;
 }
 // Keep the working 7 × 6 m tank in the centre of a single visual sheet.
 // Eight progressively wider cells per side hide the cut edge at the
 // horizon without running more rigid bodies or constructing a street.
 function horizon(x,z){
  const span=164;
  const sheet=CoastalSea.patch(x,z,span,span,span/48);
  const g=sheet.bed.geometry,{position,uv}=g.attributes;
  const row=Math.sqrt(position.count);
  const distance=(i,half)=>{
   const t=Math.abs(i)-16;
   return Math.sign(i)*(t<=0?half*Math.abs(i)/16:half+(span*.5-half)*(Math.pow(1.82,t)-1)/(Math.pow(1.82,8)-1));
  };
  for(let i=0;i<position.count;i++){
   const dx=distance(i%row-24,3.5),dz=distance(Math.floor(i/row)-24,3);
   position.setXYZ(i,dx,coastalSandHeight(x+dx,z+dz),dz);
   uv.setXY(i,.5+dx/span,.5-dz/span);
  }
  position.needsUpdate=uv.needsUpdate=true;g.computeVertexNormals();
  sheet.water.frustumCulled=sheet.bed.frustumCulled=false;
  return sheet;
 }
 function make(){
  physInit();physRemove(PH.ground);
  const root=new T.Group();
  const objects={parcel:specimen('parcel'),block:specimen('block')};
  if(globalThis.Soundings)objects.bottle=specimen('bottle');
  for(const mesh of Object.values(objects))root.add(mesh);
  root.userData.ready=objects.parcel.userData.ready;
  const surfaceProbe={};
  // The observer can follow the ballast below the surface. Query the eye,
  // since a high angle can remain dry while looking at a submerged object.
  const fog=new T.FogExp2(0x90a8b6,.019),haze=new T.Color(0x90a8b6),deep=new T.Color(0x174449);
  function cameraMedium(eye,scene,sky){
   const local=CoastalSea.sample(x+eye.x,z+eye.z,time,wind,surfaceProbe);
   const wet=local.depth>0?clamp((local.y-eye.y+.021)/.085,0,1):0;
   fog.color.copy(haze).lerp(deep,wet);
   fog.density=.019+.36*wet;scene.fog=fog;
   if(sky)sky.material.color.setRGB(1-.95*wet,1-.77*wet,1-.72*wet);
  }
  const moment={},wind={windX:-4,windZ:.8,gust:4};
  const drops=new T.InstancedMesh(new T.SphereGeometry(.016,5,4),
   new T.MeshBasicMaterial({color:0xf6fbff,transparent:true,opacity:.77,depthWrite:false}),22);
  drops.frustumCulled=false;drops.count=0;root.add(drops);
  const emission=new T.Object3D(),start=new T.Vector3();
  let floor,tile,x,z,patchKey,time=0,carry=0,launch=1,body,row,key,object;
  let hold=true,paused=false,finish=false,splashAt=-9,power=0,contacts=0,releasedAt=0;
  const sample=()=>CoastalSea.sample(body.position.x,body.position.z,time,wind,moment);
  function show(dt=0){
   const p=body.position;
   object.position.set(p.x-x,p.y,p.z-z);
   object.quaternion.copy(body.quaternion);
   if(key==='bottle')Soundings.update(object.children[0],dt,body);
   root.userData.focus=object.position;
   root.userData.lift=Math.max(0,launch-1)*.53;
  }
  function setWind(value){
   wind.windX=-value*.97;wind.windZ=value*.24;wind.gust=value;
  }
  function setup(site,which,height){
   if(!Object.hasOwn(sites,site)||!Object.hasOwn(objects,which))throw Error('Unavailable water sample');
   if(patchKey!==site){
    if(tile){
     root.remove(tile.water,tile.bed);tile.dispose();physRemove(floor);
    }
    patchKey=site;[x,z]=sites[site];
    tile=horizon(x,z);
    floor=CoastalSea.floor(x,z);root.add(tile.bed,tile.water);
   }
   if(body)physRemove(body);
   hold=true;paused=false;finish=false;time=carry=contacts=0;splashAt=-9;drops.count=0;
   key=which;object=objects[key];
   for(const item of Object.values(objects))item.visible=item===object;
   const {dims,mass,t}=samples[key];
   const [w,h,d]=dims;
   launch=clamp(height,.12,2.5);
   body=physDyn(new CANNON.Box(new CV(w*.5,h*.5,d*.5)),mass,x,1,z);
   row=body.prop={body,t};
   body.quaternion.setFromEuler(-.13,.54,.085);
   lift();show();tile.update(time,wind,row);
  }
  function lift(){
   sample();
   body.position.y=Math.max(moment.bed,moment.y)+launch+samples[key].dims[1]/2;
   body.aabbNeedsUpdate=true;
  }
  function release(){
   if(!hold)return;
   // The wind control can change the crest while paused. Re-establish
   // the requested height before the first moving tick too.
   lift();show();
   releasedAt=time;hold=paused=false;
   body.angularVelocity.set(.33,.28,1.22);
   body.velocity.set(-.11,0,.08);
  }
  function spray(a,b,c,speed){
   start.set(a-x,b,c-z);splashAt=time;contacts++;
   power=Math.min(1.25,speed*.21)*Math.min(1,Math.cbrt(body.mass));
  }
  function splash(){
   const age=time-splashAt;
   if(age>.63){drops.count=0;return;}
   let index=0;
   for(let i=0;i<22;i++){
    const angle=i*2.39996;
    const r=(.362+(i%7)*.196)*age*power;
    const y=age*(1.32+.184*(i%6))*Math.sqrt(power)-4.905*age*age;
    if(y<0)continue;
    emission.position.set(start.x+Math.sin(angle)*r,start.y+y,start.z+Math.cos(angle)*r);
    emission.scale.setScalar((.37+i%5*.165)*Math.sqrt(power));
    emission.updateMatrix();drops.setMatrixAt(index++,emission.matrix);
   }
   drops.count=index;drops.instanceMatrix.needsUpdate=true;
  }
  function integrate(){
   time+=PHYS_DT;
   if(hold){lift();return;}
   CoastalFloat.apply(row,PHYS_DT,time,wind,spray);
   PH.w.step(PHYS_DT);sweepRigidContacts(PH.w.broadphase);
   const p=body.position;
   if(Math.abs(p.x-x)>3.19||Math.abs(p.z-z)>2.68)finish=true;
  }
  function advance(dt,single=false){
   if(finish||paused&&!single)return false;
   if(single){paused=true;integrate();}
   else{
    carry+=Math.min(dt,.10);
    while(carry>=PHYS_DT-1e-10&&!finish){integrate();carry-=PHYS_DT;}
   }
   show(single?PHYS_DT:dt);splash();tile.update(time,wind,row);
   return true;
  }
  function status(){
   const {y,depth,bed}=sample();
   const status=finish?'Out of frame':hold?'Ready':body.position.y-bed<samples[key].dims[1]*.54?'On bed':
    row.inWater?body.position.y<y-.25?'Submerged':'Afloat':body.position.y>y?'Falling':'Beached';
   return {status,depth,time:hold?0:time-releasedAt,mass:body.mass,speed:body.velocity.length(),immersed:row.sea?.fraction||0,contacts,
    level:body.position.y-y,held:hold,paused,finish};
  }
  function dispose(){physRemove(body);physRemove(floor);tile.dispose();}
  setup('open','parcel',1);
  states.set(root,{status,advance,release,setup,setWind,dispose,cameraMedium,get finished(){return finish;},freeze(v){paused=v;}});
  return root;
 }
 function connect(root,el,refresh){
  const test=states.get(root),select=el('payload'),wind=el('breeze'),height=el('fallHeight');
  const launch=el('releaseSample'),pause=el('tidePause');
  if(!globalThis.Soundings)select.querySelector('[value="bottle"]').remove();
  function report(){
   const v=test.status();
   el('tidePhase').textContent=v.status;
   el('tideMass').textContent=v.mass+' kg';
   el('tideDepth').textContent=Math.max(0,v.depth).toFixed(2)+' m';
   el('tideVolume').textContent=Math.round(100*v.immersed)+'%';
   el('tideSpeed').textContent=v.speed.toFixed(2)+' m/s';
   el('tideClock').textContent=v.time.toFixed(2)+' s';
   pause.textContent=v.paused?'Play':'Pause';
   launch.textContent=v.held?'Drop':'Drop again';
   pause.disabled=el('tideStep').disabled=v.finish;
  }
  function reset(){
   test.setup(el('waterSite').value,select.value,Number(height.value)*.01);
   report();refresh();
  }
  select.onchange=el('waterSite').onchange=el('liftSample').onclick=reset;
  height.oninput=()=>{el('fallLabel').textContent=(Number(height.value)*.01).toFixed(2)+' m';reset();};
  wind.oninput=()=>{el('breezeLabel').textContent=wind.value+' m/s';test.setWind(Number(wind.value));};
  launch.onclick=()=>{if(!test.status().held)reset();test.release();report();refresh();};
  pause.onclick=()=>{test.freeze(!test.status().paused);report();refresh();};
  el('tideStep').onclick=()=>{test.advance(0,true);report();refresh();};
  wind.oninput();height.oninput();
  let meter=0;
  return dt=>{
   if(!test.advance(dt))return;
   if((meter-=dt)<=0||test.finished){report();meter=.10;}
   refresh();
  };
 }
 const layout={
  title:'Shoreline drop test',span:3.8,size:[7,2.42,6],lamps:[],build:make,connect,
  cameraMedium:(root,eye,scene,sky)=>states.get(root).cameraMedium(eye,scene,sky),
  views:[
   ['Waterline',[-2.38,1.34,2.22],[0,.35,0],44],
   ['Follow',[-.97,.54,.84],[0,0,0],36,true],
   ['Side',[-1.74,.135,.13],[0,0,0],36,true],
   ['Above',[-.32,3.32,.28],[0,0,0],56]
  ],proof:[0,1,2,3]
 };
 return {layout,inspect:root=>states.get(root)};
})();
