/* Use real solved poses, the handling fitter and the shipped GLB. This is
 * geometry and update timing only. The shared VM skips texture decoding. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {THREE:T}=require('./player-wardrobe-test.js');
const {fixture,daily}=require('./player-actions-test.js');
const ctx=vm.createContext({THREE:T});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/residents/player-tailor.js'),'utf8'),ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/residents/player-anatomy.js'),'utf8'),ctx);
const V=T.Vector3;
const world=(m,i)=>m.boneTransform(i,new V()).applyMatrix4(m.matrixWorld);

async function check(){
 const x=await fixture(),{lab}=x;
 const get=name=>lab.root.getObjectByName(name);
 const coat=get('Field'),shoe=get('Leather');
 const buffers=[...lab.actionLayers.map(({mesh})=>mesh),shoe].map(m=>m.geometry);
 const keep=buffers.map(g=>[g.index.array.slice(),g.attributes.uv.array.slice()]);
 const bare={jacket:false,shirt:false,pants:false,socks:false,shoes:false};
 const dressed={jacket:true,shirt:true,pants:true,socks:true,shoes:true};
 lab.dress(bare);
 const fit=ctx.PlayerTailor.fit(lab);
 const names=['Field seams','Field snaps','Collar binding','Jersey ribbing','Leather topstitch'];
 const pieces=names.map(get);
 try{
  assert.equal(ctx.PlayerTailor.fit(lab),fit);
  assert.equal(fit.report().draws,0);
  for(const layer of pieces){
   assert.equal(layer.skeleton,layer.parent.skeleton);
   assert.equal(layer.material.skinning,true,'Three r128 skinning shader required on '+layer.name);
   assert(!layer.visible);
   if(layer.name!=='Field snaps')assert.equal(layer.material.map,
    layer.name==='Collar binding'?coat.material.map:layer.parent.material.map);
  }
  for(let flags=0;flags<32;flags++){
   const outfit=lab.dress(Object.fromEntries(Object.keys(dressed).map((name,i)=>[name,!!(flags&(1<<i))])));
   fit.update();
   const on=pieces.filter(m=>m.visible);
   assert.deepEqual(on.map(m=>m.name),names.filter((_,i)=>i<3?outfit.jacket:
    i===3?outfit.shirt&&!outfit.jacket:outfit.shoes));
   for(const m of on){
    assert(m.parent.visible);
    const a=m.geometry.attributes;
    assert(a.position.array.every(Number.isFinite)&&a.normal.array.every(Number.isFinite));
    assert(a.normal.array.some(n=>n!==0));
   }
  }
  const full=fit.report();
  assert.equal(full.draws,4);
  assert(full.vertices<5200&&full.triangles<8800);
  const [panel,hardware,binding,,stitch]=pieces;
  const hw=hardware.geometry.attributes.position;
  const original=hw.array;
  const triangle=new T.Triangle(),closest=new V(),tmp=new V();
  const times=[];
  let worst=0,seat=0,samples=0;
  function distance(mesh,center){
   const a=mesh.geometry.attributes.position,f=mesh.geometry.index.array;
   let gap=Infinity;
   for(let j=0;j<f.length;j+=3){
    triangle.a.fromBufferAttribute(a,f[j]);
    if(triangle.a.distanceToSquared(center)>.0144)continue;
    triangle.b.fromBufferAttribute(a,f[j+1]);
    triangle.c.fromBufferAttribute(a,f[j+2]);
    triangle.closestPointToPoint(center,closest);
    gap=Math.min(gap,center.distanceTo(closest));
   }
   return gap;
  }
  // Measure attachment against actual deformed triangles, independently
  // of the pattern sampler. The base ring sits inside the raised facing.
  function contact(){
   lab.root.updateMatrixWorld(true);
   const ring=hw.count/12;
   for(let i=0;i<12;i++){
    const center=new V(),first=i*ring;
    for(let k=0;k<12;k++)center.add(tmp.fromBufferAttribute(hw,first+k));
    center.multiplyScalar(1/12);
    const radius=[.0074,.0074,.0074,.0074,.0079,.0074,.0074,.0074,.0074,.0079,.00625,.00625][i];
    for(let k=0;k<12;k++)assert(Math.abs(tmp.fromBufferAttribute(hw,first+k).distanceTo(center)-radius)<1e-6);
    const gap=distance(coat,center);
    assert(gap<.0044,'detached snap '+i+' at '+gap);
    worst=Math.max(worst,gap);
    seat=Math.max(seat,distance(panel,center));
   }
   // The first stitch starts at the actual open hem. The sneaker seam
   // uses the toe overlay on each foot, never the outsole support points.
   assert(world(panel,0).distanceTo(world(coat,0))<.00016);
   for(const [start,base] of [[0,396],[135,1074]]){
    const point=world(shoe,base+2*13).lerp(world(shoe,base+3*13),.5);
    assert(world(stitch,start).distanceTo(point)<.00023);
   }
   for(let i=0;i<=96;i+=4)assert(world(binding,97+i).distanceTo(world(get('Collar'),i))<1e-6);
   samples++;
  }
  for(const name of Object.keys(lab.clips)){
   for(const f of [0,.36,.8]){
    lab.pose(name,f*lab.clips[name].duration);
    fit.update();contact();
   }
  }
  assert(!get('Collar').material.visible&&binding.material.visible);
  assert(binding.material.roughness>=.9);
  // Compare the actual fitted run to the original collar. Measure
  // against visible neck and shirt triangles in world space, including
  // the anatomical rig's toe and jaw corrections.
  const anatomy=ctx.PlayerAnatomy.fit(lab);
  const clearance=[Infinity,Infinity],spans=[];
  try{
   for(let frame=0;frame<8;frame++){
    anatomy.restore();
    lab.pose('run',lab.clips.run.duration*frame/8);
    anatomy.update(1/60,{motion:'run'});
    fit.update();
    lab.root.updateMatrixWorld(true);
    const width=(m,row)=>world(m,row*97+4).distanceTo(world(m,row*97+92));
    const native=width(get('Collar'),18),narrow=width(binding,15);
    spans.push([native,narrow]);
    assert(narrow<native-.015&&narrow>native-.045,'collar point spacing');
    const collarPoints=[];
    for(const row of [0,1,2,6,11,15])for(let x=0;x<=96;x+=4)collarPoints.push(world(binding,row*97+x));
    for(let i=16*97;i<binding.geometry.attributes.position.count;i++)collarPoints.push(world(binding,i));
    for(const [layer,m] of [get('Body'),get('Crew')].entries()){
     const faces=m.geometry.index.array,p=m.geometry.attributes.position,points=[];
     const sample=i=>points[i]??=world(m,i);
     for(let j=0;j<faces.length;j+=3){
      const a=faces[j];
      if(!layer&&(p.getY(a)<1.39||p.getY(a)>1.645||Math.abs(p.getX(a))>.22))continue;
      triangle.set(sample(a),sample(faces[j+1]),sample(faces[j+2]));
      for(const center of collarPoints){
       if(triangle.a.distanceToSquared(center)>.01)continue;
       triangle.closestPointToPoint(center,closest);
       clearance[layer]=Math.min(clearance[layer],center.distanceTo(closest));
      }
     }
    }
    for(const [start,base] of [[0,396],[135,1074]])for(let k=0;k<13;k++){
     const point=world(shoe,base+2*13+k).lerp(world(shoe,base+3*13+k),.5);
     assert(point.distanceTo(world(stitch,start+k))<.00045,'toe flex separated seam');
    }
   }
   assert(clearance.every(m=>Number.isFinite(m)&&m>.004),'collar touches neck or shirt');
  }finally{anatomy.dispose();}
  // Perturb a solved node after the normal pose step. A rigid follower
  // attached only to the spine would fail this check.
  const pos=coat.geometry.attributes.position;
  const before=world(panel,0);
  pos.setZ(0,pos.getZ(0)+.012);
  fit.update();
  assert(world(panel,0).distanceTo(before)>.0119);
  lab.resetDrive();
  let i=0;
  for await(const frame of daily(x,24,{names:['walk','carton','gesture'],stall:true})){
   const start=performance.now();
   fit.update(frame.dt);
   times.push(performance.now()-start);
   if(i++%8===0)contact();
   assert.equal(hardware.geometry.attributes.position.array,original);
  }
  assert(seat<.0015,'snap seat more than 1.5 mm from raised facing');
  buffers.forEach((g,i)=>{
   assert.deepEqual(g.index.array,keep[i][0]);
   assert.deepEqual(g.attributes.uv.array,keep[i][1]);
  });
  let released=0;
  for(const m of pieces)m.geometry.addEventListener('dispose',()=>released++);
  hardware.material.addEventListener('dispose',()=>released++);
  binding.material.addEventListener('dispose',()=>released++);
  const shared=()=>assert.fail('shared material released');
  coat.material.addEventListener('dispose',shared);
  fit.dispose();fit.dispose();fit.update();
  assert.equal(released,pieces.length+2);
  assert(get('Collar').material.visible);
  assert(names.every(k=>!get(k)));
  // The normal wardrobe cleanup may now dispose the shared material.
  coat.material.removeEventListener('dispose',shared);
  lab.dress(dressed);
  const again=ctx.PlayerTailor.fit(lab);
  assert.notEqual(fit,again);
  assert.equal(again.report().draws,4);
  again.dispose();
  times.sort((a,b)=>a-b);
  console.log('Player tailoring',full,{samples,maxSnapBaseDistanceMM:+(1000*worst).toFixed(3),maxSeatDistanceMM:+(1000*seat).toFixed(3),
   runTipWidthsMM:spans.map(pair=>pair.map(n=>Math.round(n*1000))),neckAndShirtGapMM:clearance.map(n=>+(1000*n).toFixed(2)),
   ticks:times.length,medianMS:+times[Math.floor(times.length*.5)].toFixed(3),p95MS:+times[Math.floor(times.length*.95)].toFixed(3)});
 }finally{fit.dispose();x.dispose();}
}
check().catch(error=>{console.error(error);process.exitCode=1;});
