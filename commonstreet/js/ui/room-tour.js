/* Fixed inspection stations within the real measured floor plans. Drag to look
 * from each station. No second world, navigation mesh or cast is allocated. */
globalThis.RoomTour=(()=>{
 const shops={
  verve:globalThis.VerveStudio,ferris:globalThis.FerrisMarket,juniper:globalThis.JuniperTailor,
  mare:globalThis.MareCoffee,atlas:globalThis.AtlasDesk,bookseller:globalThis.Bookseller,hospital:globalThis.CivicLobby
 };
 const layouts={
  ...globalThis.VerveLab?.layouts,
  ...globalThis.ShoreShops?.layouts,
  ...globalThis.SeabrightHall?.layouts,
  ...globalThis.PalmHospitality?.layouts,
  ...globalThis.TideBench&&{tide:TideBench.layout},
  ...globalThis.Soundings&&{soundings:Soundings.layout},
  ...globalThis.UrbanPlanting?.layouts,
  ...globalThis.Glazing?.layouts,
  ...globalThis.CoastalCoupe?.layouts,
  ...Object.fromEntries(Object.entries(shops).filter(([,f])=>f).map(([id,f])=>[id,f.layout])),
  yard:RepairYard.layout,
  pump:Waterworks.layout,
  cottage:{
   title:'Ferry Street cottage',size:[7.928,4.85,11.7],span:9.4,
   build:()=>CottageFittings.exhibit({variant:3,front:'W'}),
   views:[
    ['Outside',[-13.5,2.1,-8.9],[-.4,1.96,-.1],48],
    ['Door',[-8.2,1.7,-2.5],[-3.94,1.5,-1.39],55],
    ['Living',[1.55,1.66,1.38],[1.54,1.33,-4],68],
    ['Kitchen',[1.26,1.71,-2.73],[1.64,1.53,-5.20],65],
    ['Bedroom',[1.94,1.65,1.55],[-1.32,1.20,4.15],64]
   ],
   proof:[0,2,3,4],
   lamps:[[1.4,2.46,-2.2],[0,2.35,3.1],[-1.6,1.7,-4.6]]
  },
  bank:{
   title:'Bank of the Coast',size:[38,3.245,27],span:25,
   build:()=>BankHall.exhibit({variant:0,cutaway:false}),
   views:[
    ['Entrance',[0,1.62,12.30],[0,1.42,4.55],65],
    ['Tellers',[3.65,1.59,7.25],[-.8,1.38,4.15],62],
    ['Lounge',[14.8,1.70,10.30],[.7,1.19,5.7],61],
    ['Office',[-7.50,1.62,8.65],[-13,1.26,6.8],64],
    ['Rear',[0,1.62,-11.2],[0,1.40,-1.7],62]
   ],
   proof:[0,2,3,4],
   lamps:[[0,2.78,6.7],[-11,2.65,6],[11.3,2.78,7.1],[.5,2.78,-7.6]]
  }
 };
 function load(id,scene,lights,refresh) {
  const shop=shops[id];
  const coupe=id==='coupe';
  const spec=layouts[id],bank=id==='bank',yard=id==='yard',pump=id==='pump',
   root=coupe?spec.build({variant:Number(document.getElementById('variant').value)}):spec.build();
  scene.add(root);lights.ground.visible=coupe;
  document.getElementById('stage').classList.add('room');
  root.traverse(node=>{
   if(node.isMesh&&node.material.isMeshStandardMaterial&&!node.material.transparent){
    if(!coupe)node.material.envMapIntensity=bank?.48:.46;
    node.receiveShadow=true;
   }
  });
  const portals=[],marker=new THREE.Vector3(),direction=new THREE.Vector3();
  let selected=0,powered=true,sky;
  const fixtures=spec.lamps.map(([x,y,z])=>{
   const l=new THREE.PointLight(0xffe7c7,1,bank?10:5.8,2);
   l.position.set(x,y,z);scene.add(l);return l;
  });
  function relight(){
   for(const l of fixtures)l.intensity=powered?(bank?1.8:1.0):0;
   if(bank)BankHall.setPower(root,powered);
   if(id==='seabright')SeabrightHall.setPower(root,powered);
   if(id==='arcade'||id==='diner')PalmHospitality.setPower(root,powered);
   if(id==='seabreeze'||id==='vinyl')ShoreShops.setPower(root,powered);
   if(yard)RepairYard.setPower(root,powered);
   if(pump)Waterworks.setPower(root,powered);
   const dim=!powered;
   lights.fill.intensity=(bank?.52:.62)*(dim?.34:1);
   lights.rim.intensity=(bank?.14:.25)*(dim?.20:1);
   lights.key.shadow.normalBias=.005;
   lights.key.shadow.bias=-.00012;
   lights.key.shadow.mapSize.set(1536,1536);
   Object.assign(lights.key.shadow.camera,{left:-spec.span,right:spec.span,top:spec.span,bottom:-spec.span,near:.3,far:95});
   lights.key.shadow.camera.updateProjectionMatrix();
   const skyMode=document.getElementById('light').value;
   lights.key.position.set(bank?-13:-10,skyMode==='sunset'?3:bank?12:6,bank?23:-14);
   if(yard)lights.key.position.set(13,skyMode==='sunset'?5:16,-23);
   if(pump)lights.key.position.set(-3.4,4,2.6);
   if(coupe||spec.planting){
    lights.fill.intensity=skyMode==='cloud'?1.37:skyMode==='sunset'?.64:1.02;
    lights.rim.intensity=coupe?.63:.32;
    lights.key.position.set(spec.planting?4:-3.25,skyMode==='sunset'?2:spec.planting?9:5.5,6);
    if(coupe){
     lights.ground.position.y=-.002;
     lights.key.shadow.normalBias=.0015;
     lights.key.shadow.bias=-.00005;
     lights.key.shadow.camera.far=26;
     lights.key.shadow.camera.updateProjectionMatrix();
    }
   }
   if(id==='soundings'){
    lights.key.shadow.normalBias=.00012;
    lights.key.shadow.bias=-.00001;
    lights.key.position.set(-.6,.9,.5);
    lights.key.shadow.camera.far=3;
    lights.key.shadow.camera.updateProjectionMatrix();
   }
   if(shop){
    shop.setPower(root,powered,skyMode==='sunset'?1:0);
    lights.key.position.set(-6,skyMode==='sunset'?4:10,9);
   }
   lights.key.intensity=skyMode==='cloud'?.49:skyMode==='sunset'?1.4:1.82;
   spec.relight?.(lights,skyMode);
   refresh();
  }
  const controls=document.querySelector('nav[aria-label="Camera"]');
  controls.replaceChildren();
  for(const [index,[name]] of spec.views.entries()){
   const b=document.createElement('button');
   b.textContent=coupe?name.replace('Front three-quarter','Front ¾').replace('Rear three-quarter','Rear ¾'):name;
   b.onclick=()=>{select(index);refresh(true);};
   controls.append(b);portals.push(b);
  }
  function select(index) {
   selected=index;
   spec.station?.(root,index);
   portals.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
   const b=portals[index];
   if(b&&controls.scrollWidth>controls.clientWidth)
    controls.scrollLeft=b.offsetLeft+b.offsetWidth/2-controls.clientWidth/2;
  }
  const originalClear=scene.background;
  const tex=coupe||spec.studio?null:new THREE.TextureLoader().load('tex/sky-daylight.jpg',t=>{
   t.encoding=THREE.sRGBEncoding;
   const g=new THREE.SphereGeometry(74,32,18);
   sky=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide,depthWrite:false}));
   sky.renderOrder=-100;scene.add(sky);refresh();
  });
  function cameraAt(camera,yaw,pitch,zoom){
   if(spec.cameraAt)return spec.cameraAt(root,selected,camera,yaw,pitch,zoom);
   const [,from,to,fov,follow]=spec.views[selected];
   camera.position.fromArray(from);
   direction.fromArray(to).sub(camera.position).normalize();
   if(follow&&root.userData.focus)camera.position.add(root.userData.focus);
   else if(id==='tide'&&selected===0&&root.userData.lift){
    const rise=root.userData.lift;
    camera.position.sub(marker.fromArray(to)).multiplyScalar(1+.62*rise).add(marker);
    camera.position.y+=rise;
   }
   const a=Math.atan2(direction.x,direction.z)+yaw;
   const b=Math.min(1.48,Math.max(-1.48,Math.asin(direction.y)-pitch));
   marker.set(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)).add(camera.position);
   camera.fov=Math.min(94,Math.max(25,(fov+(camera.aspect<1?14:0))*zoom));
   camera.near=.04;camera.far=120;
   camera.lookAt(marker);camera.updateProjectionMatrix();
   if(sky)sky.position.copy(camera.position);
   spec.cameraMedium?.(root,camera.position,scene,sky);
  }
  let gate=0,target=0,meterAt=0;
  const el=key=>document.getElementById(key);
  const deck=id==='vinyl'?root.userData.deck:null;
  const simulate=spec.connect?.(root,el,refresh);
  el('tideControls').hidden=id!=='tide';
  el('roomControls').hidden=!(yard||pump||shop||deck||spec.planting||simulate);
  el('plantControls').hidden=!spec.planting;
  if(spec.planting){
   el('wind').oninput=()=>el('windLabel').textContent=el('wind').value+' m/s';
   el('damp').oninput=()=>el('dampLabel').textContent=el('damp').value+'%';
  }
  el('vinylControls').hidden=!deck;
  if(deck)el('spin').onchange=()=>{
   deck.playing=powered&&el('spin').checked;
   if(deck.playing){deck.elapsed=0;deck.beat=-1;select(3);refresh(true);}
  };
  el('yardControls').hidden=!yard&&!shop;
  if(shop)el('gateLabel').textContent=shop.drawer?'Drawer travel':'Door travel';
  el('pumpControls').hidden=!pump;
  function setGate(value){
   gate=value;
   if(shop)shop.setDoor(root,gate);
   else RepairYard.setGate(root,gate);
   el('gatePhase').value=String(Math.round(gate*100));
   el('gateValue').textContent=gate===0?'Closed':gate===1?'Open':Math.round(gate*100)+'%';
   el('gateToggle').textContent=(target>.5?'Close ':'Open ')+(shop?(shop.drawer?'drawer':'door'):'gate');
   refresh();
  }
  if(yard||shop){
   setGate(0);
   el('gateToggle').onclick=()=>{target=target>.5?0:1;setGate(gate);};
   el('gatePhase').oninput=()=>setGate(target=Number(el('gatePhase').value)*.01);
  }
  if(pump)el('valve').onchange=()=>Waterworks.setValve(root,el('valve').checked);
  function update(dt) {
   if(simulate)simulate(dt);
   if(spec.advance?.(root,dt,selected))refresh();
   if(spec.planting){
    UrbanPlanting.advance(root,dt,Number(el('wind').value),Number(el('damp').value)/100,lights.key);
    refresh();
   }
   if((yard||shop)&&target!==gate) {
    const d=dt*1.87;
    setGate(gate+Math.max(-d,Math.min(d,target-gate)));
   }
   if(deck&&(deck.playing||deck.speed>.001||Math.abs(deck.arm.rotation.y)>.0001)){
    ShoreShops.advance(deck,dt,false);
    el('turns').textContent=(deck.speed*30/Math.PI).toFixed(1)+' rpm';
    el('spin').checked=deck.playing;
    el('spin').disabled=!powered||(!deck.playing&&Math.abs(deck.arm.rotation.y)>.0001);
    refresh();
   }
   if(pump) {
    const state=Waterworks.advance(root,dt);
    if((meterAt-=dt)<=0){
     meterAt=.125;
     el('inlet').textContent=state.inlet.toFixed(1)+' kPa';
     el('outlet').textContent=state.delivery.toFixed(1)+' kPa';
     el('rpm').textContent=Math.round(state.rpm)+' rpm';
     el('sampleFlow').textContent=state.flow.toFixed(2)+' L/s';
    }
    refresh();
   }
  }
  select(0);relight();
  return {root,spec,select,cameraAt,relight,update,
   get index(){return selected;},
   setPower(value){
    powered=value;relight();
    if(deck){
     el('spin').disabled=!powered||(!deck.playing&&Math.abs(deck.arm.rotation.y)>.0001);
     el('spin').checked=deck.playing;
    }
   },
   dispose(){scene.background=originalClear;tex?.dispose();sky?.geometry.dispose();sky?.material.dispose();}
  };
 }
 return {layouts,load,shops};
})();
