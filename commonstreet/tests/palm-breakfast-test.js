// Focused local review of the moving meal. The companion hospitality
// harness owns the shared register, utilities and live fixture contacts.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js'),source=id=>fs.readFileSync(path.join(__dirname,'../js/'+id+'.js'),'utf8');
const noop=()=>{},document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>noop})})};
const ctx=vm.createContext({THREE,document,URLSearchParams,location:{hostname:'localhost',search:'?hospitality=review'},assert,console,noop});
const run=s=>vm.runInContext(s,ctx);
run(`
 const V3=THREE.Vector3,scene=new THREE.Scene(),QUALITY={level:2},player={cash:32,hp:65};
 const StreetFurniture={furnish:(source,t,x,y,z,yaw,{variant})=>({source,t,variant,P:{}})},buildBasin=noop,registerDoor=noop,INTERIORS={emitters:[],lights:[]};
 const cityPowerAt=()=>on,panels=[],worksPanel=(x,y,z,label,fn)=>panels.push({label,fn}),time=0,toast=noop;
 const lpt=()=>new V3(671.625,0,626);let on=true;
`);
for(const id of ['places/hospitality-review','places/palm-corner','buildings/shop-architecture',
 'buildings/retail-fixtures','places/palm-hospitality'])run(source(id));
run(`
 const room=shopLightingRoom(new THREE.Matrix4(),-19.125,19.125,16,.17,3.92);
 const P=PalmHospitality,site=P.install({i:10,j:9,bld:[]},{x0:652.5,z0:590},.17,{kind:'diner'},room);
 const near=new V3(686.51,.17,616.76),far=new V3(20,0,20);
 const advance=(dt=0,pos=near)=>P.update(dt,pos);
 const action=panels.at(-1);
 advance();
 const {root,plan}=site,d=root.userData,meal=d.breakfast;
 assert(meal&&meal.parent===d.tray&&!d.tray.visible);
 const almost=(x,y)=>Math.abs(x-y)<1e-6;
 function count(){
  let draws=0,triangles=0,bytes=0;
  root.traverseVisible(o=>{
   if(!o.isMesh)return;
   draws++;triangles+=o.geometry.index.count/3*(o.count??1);
   for(const a of Object.values(o.geometry.attributes))bytes+=a.array.byteLength;
  });
  return {draws,triangles,bytes};
 }
 for(const lod of [0,1,2]){
  const row=site.bus,build=variant=>row.source.build(row.t,{variant,lod});
  const full=build(row.variant),clean=build(HospitalityReview.wiped);
  const slip=full.getObjectByName('Breakfast docket and coffee ring');
  const stock=RetailFixtures.build(row.t,{variant:row.variant,lod});
  const surface=model=>model.getObjectByName('Fluted chrome edge').children[0].material;
  assert.equal(surface(stock),surface(clean),'registered template retained');
  assert.notEqual(surface(full),surface(clean),'only one local tabletop finish');
  assert.equal(surface(full).map,surface(clean).map);
  assert.equal(full.getObjectByName('Used plate').children[0].material,surface(full));
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  surface(full).onBeforeCompile(shader);
  assert(shader.fragmentShader.includes('settingPoint')&&shader.vertexShader.includes('settingPoint=position'));
  assert(!stock.getObjectByName(slip.name));
  assert(slip.geometry.attributes.uv.getX(0)>slip.geometry.attributes.uv.getX(1),'docket text orientation');
  assert.equal(slip.parent.name,'Fluted chrome edge');
  assert(!clean.getObjectByName(slip.name));
  assert(full.getObjectByName('Used plate')&&!clean.getObjectByName('Used plate'));
  const points=slip.geometry.attributes.position;
  for(let i=0;i<points.count;i++){
   const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
   assert(y>.755&&y<.774&&Math.abs(x)<.535&&Math.abs(z)<.365);
   assert(Math.hypot(x+.29,z-.091)>.099);
  }
 }
 const idle=count();
 action.fn();action.fn();advance(.25);
 assert.equal(d.element.material,d.plateHeat.material);
 assert.equal(d.element.material.emissiveIntensity,1.8);
 assert.equal(d.indicator.material.color.getHex(),0xeb7621);
 on=false;advance(.15);assert.equal(d.element.material.emissiveIntensity,0);
 on=true;advance();assert.equal(d.element.material.emissiveIntensity,1.8);
 const serving=count();console.log('Idle and serving, room meshes',idle,serving);
 assert.equal(player.cash,24);assert.equal(site.stock,5);
 assert(d.tray.visible&&meal.visible);assert.equal(serving.draws-idle.draws,7);
 assert(serving.triangles<108000&&serving.draws<42&&serving.triangles-idle.triangles<=16128);
 const a=new V3(),b=new V3(),c=new V3(),limits=new THREE.Box3();
 let removed=0;
 for(const m of meal.children){
  const {index,attributes:{position:p,normal:n,uv,color}}=m.geometry;
  assert([p,n,uv,color].every(u=>u.array.every(Number.isFinite)));
  for(let i=0;i<n.count;i++)assert(almost(a.fromBufferAttribute(n,i).length(),1),m.name);
  for(let i=0;i<index.count;i+=3){
   a.fromBufferAttribute(p,index.getX(i));b.fromBufferAttribute(p,index.getX(i+1));c.fromBufferAttribute(p,index.getX(i+2));
   assert(b.sub(a).cross(c.sub(a)).length()>1e-12,m.name+' collapsed triangle '+i/3);
  }
  m.geometry.computeBoundingBox();m.updateMatrix();const box=m.geometry.boundingBox.clone().applyMatrix4(m.matrix);limits.union(box);
  console.log(m.name,index.count/3,box.min.toArray().map(x=>Math.round(x*1e4)/10),box.max.toArray().map(x=>Math.round(x*1e4)/10));
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  m.material.onBeforeCompile(shader);assert.equal(shader.uniforms.shopPower,room.uniforms.shopPower);
  if(m.material.roughness<.4){
   assert(shader.fragmentShader.includes('vec3 passRay='));
   assert.equal(shader.uniforms.passHeat.value,1.8);
   assert(almost(shader.uniforms.passStrip.value.z,-10.19));
  }
  m.geometry.addEventListener('dispose',()=>removed++);
  m.material.addEventListener('dispose',()=>removed++);
  m.material.map?.addEventListener('dispose',()=>removed++);
 }
 assert(limits.min.y>=0&&limits.max.y+1.089<1.29);
 assert(almost(limits.max.z,.253)&&almost(limits.min.z,-.253));
 assert(limits.max.x<=.341001&&limits.min.x>=-.341001);
 const dish=meal.getObjectByName('Ivory plate and mug'),bread=meal.getObjectByName('Toast and crumbs');
 assert(almost(dish.geometry.boundingBox.min.y,.028));
 const {data:pixels,width}=dish.material.map.image;
 const sample=(u,v)=>pixels[4*(Math.floor(width*(.5+u/.36))+width*Math.floor(width*(.5+v/.36)))+1];
 assert.equal(sample(.13,.07),255,'clear glaze');
 assert(sample(.06,.055)<55&&sample(.065,-.058)<55&&sample(-.069,.025)<55,'food contact');
 const ramp=[.105,.110,.115,.120,.125].map(x=>sample(x,-.055));
 assert(ramp[0]<75&&ramp.every((v,k)=>!k||v>ramp[k-1])&&ramp[4]>240&&ramp.some(p=>p>120&&p<240),'penumbra');
 const whites=meal.getObjectByName('Crisped whites');
 assert(whites.geometry.boundingBox.min.x>bread.geometry.boundingBox.max.x,'bread clear of whites');
 const crowns=[new THREE.Box3(),new THREE.Box3()],pos=meal.getObjectByName('Yolks').geometry.attributes.position;
 for(let j=0;j<pos.count;j++){
  if(pos.getX(j)<.1)crowns[Number(pos.getZ(j)>0)].expandByPoint(a.fromBufferAttribute(pos,j));
 }
 const [rear,front]=crowns.map(g=>g.getSize(new V3()));
 assert(front.x>rear.x+.006&&front.z<rear.z-.003&&front.y<rear.y-.002,'individual yolk profiles');
 console.log('Contact ramp, crown diameters and rise',ramp,...[rear,front].map(v=>v.toArray().map(n=>Math.round(n*1000))));

 const ray=new THREE.Raycaster();
 function below(m,x,z,y){
  ray.set(new V3(x,y,z),new V3(0,-1,0));return ray.intersectObject(m)[0]?.point.y;
 }
 for(const x of [-.081,.215])assert(almost(below(meal.children[0],x,0,.16),.028));
 const food=[meal.getObjectByName('Crisped whites'),bread];
 for(const m of food){
  const p=m.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
   if(!almost(p.getY(i),.041))continue;
   assert(almost(below(dish,p.getX(i),p.getZ(i),.08),.041),m.name+' unsupported corner');
  }
 }
 assert(almost(below(bread,-.140,-.018,.08),.077));
 // Verify the actual 64-sided revolved inside surface, including the two
 // bevels. A circle test alone misses the flatter middle of each facet.
 const spoon=meal.getObjectByName('Stainless teaspoon'),drink=meal.getObjectByName('Coffee and foam');
 const verts=spoon.geometry.attributes.position,indices=spoon.geometry.index.array;
 const water=drink.geometry.attributes.position,porcelain=dish.geometry.attributes.position;
 const axis=.215,deck=.028,step=Math.PI/32;
 function radius(x,z){
  const t=(Math.floor(Math.atan2(z,x)/step)+.5)*step;
  return (x*Math.cos(t)+z*Math.sin(t))/Math.cos(step/2);
 }
 const rings=[[.016,0],[.021,.038],[.080,.042],[.095,.042],[.098,.043],[.100,.045]];
 for(const [y,r] of rings){
  let hits=0;
  for(let j=0;j<porcelain.count;j++){
   const x=porcelain.getX(j)-axis,z=porcelain.getZ(j);
   if(almost(porcelain.getY(j)-deck,y)&&almost(Math.hypot(x,z),r))hits++;
  }
  assert.equal(hits,r?64:1,'inner profile ring '+y);
 }
 // Check both anchors of the ceramic handle. The last 25 sections are
 // seated within the shell, outside the liquid, with no open end exposed.
 for(const j of [porcelain.count-300,porcelain.count-12]){
  for(let k=j;k<j+12;k++){
   const r=radius(porcelain.getX(k)-axis,porcelain.getZ(k)),y=porcelain.getY(k)-deck;
   const outside=y<.012?.041+(y-.007)*.4:y<.021?.043+(y-.012)/9:
    y<.055?.044+(y-.021)/34:y<.083?.045+(y-.055)*3/28:.048+(y-.083)/11;
   assert(r<outside&&r>(y<.035?.039:.042),'ceramic handle seat '+[r,y,outside]);
  }
 }
 const points=Array.from({length:verts.count},()=>new V3()),cut=new V3();
 function contact(){
  spoon.updateMatrix();
  let foot=Infinity,lip=Infinity,tip=-Infinity;
  function check(q){
   const r=radius(q.x,q.z);
   tip=Math.max(tip,q.y);
   if(q.y>.1000001)return;
   const low=q.y-(.016+.005*r/.038);
   assert(low>=-1e-7,'bowl below floor');foot=Math.min(foot,low);
   const wall=q.y<=.080?.038+(q.y-.021)*4/59:q.y<=.095?.042:
    q.y<=.098?.042+(q.y-.095)/3:.043+q.y-.098;
   assert(wall-r>=-1e-7,'spoon through wall at '+[r,q.y]);
   if(almost(q.y,.098))lip=Math.min(lip,wall-r);
  }
  for(let i=0;i<verts.count;i++){
   const q=points[i].fromBufferAttribute(verts,i).applyMatrix4(spoon.matrix);
   q.x-=axis;q.y-=deck;check(q);
  }
  // Slice every triangle edge at changes of slope. The inside of
  // each layer is convex, so these cuts also bound the faces.
  for(let i=0;i<indices.length;i++){
   const u=points[indices[i]],v=points[indices[i%3===2?i-2:i+1]];
   for(const [y] of rings){
    if((u.y-y)*(v.y-y)<0)check(cut.lerpVectors(u,v,(y-u.y)/(v.y-u.y)));
   }
  }
  assert(almost(foot,0)&&lip>=-1e-7&&tip+deck+d.tray.position.y<1.29);
  assert(tip>.110&&points[0].y<.021);
  return {foot,lip,tip};
 }
 function liquid(){
  const surface=8*64+1;
  let freeboard=1;
  for(let j=0;j<water.count;j++){
   const x=water.getX(j)-axis,z=water.getZ(j),r=radius(x,z),y=water.getY(j)-deck;
   assert(r<=.0420001&&y>.080&&y<.095,'coffee outside bore');
   if(j<64)assert(almost(r,.042),'dry gap at wall');
   if(j>=surface)assert(r<.041,'foam escaped');
   freeboard=Math.min(freeboard,.100-y);
  }
  const normals=drink.geometry.attributes.normal;
  assert(normals.array.every(Number.isFinite));
  return freeboard;
 }
 // Probe the actual triangles under all 36 bubbles, omitting the foam
 // from ray hits. Each skirt must wet the coffee and each crown emerge.
 function bubbles(){
  const g=drink.geometry,top=8*64+1;
  try{
   g.setDrawRange(0,3*64*15);
   for(let i=top;i<water.count;i+=15){
    for(const j of [0,1,2,3,4,5,6,14]){
     const k=i+j,level=below(drink,water.getX(k),water.getZ(k),.16);
     assert(j===14?water.getY(k)>level:water.getY(k)<=level,'bubble detached or submerged');
    }
   }
  }finally{g.setDrawRange(0,Infinity);}
 }
 bubbles();
 const initial=contact(),flat=water.array.slice();
 assert(almost(initial.lip,0)&&liquid()>.010);
 // Drive both bounding extremes independently of the solver.
 let highest=0;
 for(let k=0;k<=24;k++){
  d.setMug({gap:k*.01,rise:k%2?.0055:-.0055,ripple:k%3?.001:-.001});
  const {tip,lip}=contact();
  assert(k===0?almost(lip,0):lip>.0008);
  highest=Math.max(highest,tip);
  assert(liquid()>.005);
  if(k<4)bubbles();
 }
 console.log('Rest contacts (m)',initial,'highest loaded tray Y',highest+deck+d.tray.position.y);
 d.setMug(site.s.mug);assert.deepEqual(water.array,flat);
 const hold=site.s.elapsed;
 advance(0,new V3(662.50,.17,623));
 assert(!meal.visible&&d.tray.visible);
 advance();assert(meal.visible&&site.s.elapsed===hold);
 for(const tier of [1,0,2]){
  P.detail(root,tier);P.pose(root,site.s);HospitalityReview.sync(site);
  assert.equal(d.tray.visible,tier>0);assert.equal(meal.visible,tier===2);
  assert(d.tray.children.filter(m=>m!==meal).every(m=>m.visible===(tier!==2)));
 }
 for(const hz of [24,30,60]){
  if(!site.s.paid)action.fn();
  let old=d.tray.position.z;
  for(let j=0;!site.s.ready&&j<6*hz;j++){
   if(j===hz*2){
    liquid();contact();
    on=false;advance(.85);assert.equal(d.tray.position.z,old);assert.equal(room.uniforms.shopPower.value,0);on=true;
   }
   advance(Math.min(5-site.s.elapsed,j===5?.21:1/hz));
   assert(d.tray.position.z>=old&&d.tray.position.z+limits.max.z<plan.bar.z+.459);old=d.tray.position.z;
  }
  assert.equal(site.s.elapsed,5);assert(almost(d.tray.position.z,25.855));assert.equal(action.label(),'COLLECT BREAKFAST');
  assert.equal(d.element.material.emissiveIntensity,0);
  assert.equal(d.indicator.material.color.getHex(),0x72b24a);
  assert(site.s.mug.rise>.004&&almost(contact().lip,0));liquid();
  const arrival=[site.s.mug.rise],cash=player.cash,remaining=site.stock;
  let rebound=0,trough=0,wake=0,opening=0;
  for(let j=1;j<=hz;j++){
   advance(1/hz);
   const {rise,ripple}=site.s.mug;
   assert(liquid()>.005);
   if(j===Math.round(.08*hz))opening=contact().lip;
   if(j===Math.round(.16*hz))contact();
   if(j===Math.round(.4*hz))contact();
   if(j===Math.round(.7*hz))contact();
   if(j>hz*.25)rebound=Math.max(rebound,rise);
   trough=Math.min(trough,rise);wake=Math.max(wake,Math.abs(ripple));
  }
  assert(opening>.006&&trough<-.0025&&rebound>.0012&&wake>.0003);
  console.log(hz+' Hz, edge at arrival / trough / rebound / ripple / rim gap near 80 ms (mm)',
   [...arrival,trough,rebound,wake,opening].map(v=>+(v*1000).toFixed(3)));
  advance(3);
  assert(almost(contact().lip,0));assert.deepEqual(water.array,flat);
  assert.equal(site.stock,remaining);assert.equal(player.cash,cash);
  action.fn();action.fn();
  assert(!d.tray.visible&&!site.s.mug&&!d.element.material.emissiveIntensity);
  assert.equal(action.label(),'COLLECTED');
  advance(.5);
 }
 assert.equal(site.stock,3);assert.equal(player.cash,8);assert.equal(player.hp,100);
 // A mid-flight collision at nearly 2.1 m/s. Use a thin obstacle in
 // the station's query. Continue damping while the actual slide stalls.
 action.fn();action.fn();advance(3.2);
 assert.equal(player.cash,0);assert.equal(site.stock,2);
 assert(site.s.mug.speed>2&&Math.abs(site.s.mug.rise)<.001);
 const stop=d.tray.position.z,probe=new V3(site.X+plan.station.x,site.y+1.19,site.Z+stop+.24);
 const thin=new V3(.02,.012,.0001);
 globalThis.PH={w:{bodies:[{mass:1,collisionResponse:true,boundingRadius:.024,position:probe,
  aabb:{lowerBound:probe.clone().sub(thin),upperBound:probe.clone().add(thin)}}]}};
 advance(.04);assert(site.blocked&&site.s.mug.rise>.003);liquid();contact();
 assert.equal(d.indicator.material.color.getHex(),0xd53c18);
 advance(.79);assert.equal(d.tray.position.z,stop);liquid();contact();
 advance(5);assert.deepEqual(water.array,flat);assert(almost(contact().lip,0));
 PH.w.bodies.length=0;advance(.04);assert(!site.blocked&&site.s.mug.rise<-.003);
 assert(d.tray.position.z>stop);liquid();contact();
 const elapsed=site.s.elapsed;
 on=false;advance(.021);liquid();contact();assert.equal(site.s.elapsed,elapsed);
 assert.equal(d.indicator.material.emissiveIntensity,0);
 on=true;advance(.23);liquid();contact();
 advance(16);liquid();assert(almost(contact().lip,0));action.fn();advance(.5);
 // Empty, replenish, then stream an active drink out and back in.
 player.cash=24;
 for(let i=1;i>=0;i--){
  action.fn();advance(8);action.fn();advance(.5);
  assert.equal(site.stock,i);assert(!d.tray.visible);
 }
 assert.equal(action.label(),'LOAD TRAYS AT PASS');
 action.fn();assert.equal(player.cash,8);assert.equal(d.indicator.material.color.getHex(),0xc83b21);
 assert(d.indicator.material.emissiveIntensity>0);
 const reload=panels.find(p=>p.label()==='LOAD BREAKFAST TRAYS');
 reload.fn();advance();assert.equal(site.stock,6);assert.equal(d.indicator.material.emissiveIntensity,0);
 action.fn();advance(5.0833333333);assert(contact().lip>.006);
 const held=water.array.slice(),mug=site.s.mug;
 let tubeDisposed=false;d.element.geometry.addEventListener('dispose',()=>tubeDisposed=true);
 advance(0,far);assert.equal(removed,17);assert(!root.parent);
 advance();assert(site.root!==root&&site.root.userData.tray.visible&&tubeDisposed);
 const again=site.root.userData,loaded=again.breakfast;
 assert.equal(loaded.children.filter(m=>m.name===spoon.name).length,1);
 assert.deepEqual(loaded.getObjectByName(drink.name).geometry.attributes.position.array,held);
 assert.equal(site.s.mug,mug);
 assert.equal(player.cash,0);assert.equal(site.stock,5);
 action.fn();assert(!again.tray.visible);advance(.5,far);advance();
 assert(!site.root.userData.tray.visible);

 console.log('Contact, timing, power, collection, detail swap and disposal passed.');
`);
