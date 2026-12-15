// Review-only Wash House. Load the actual catalog GLB and Ida's production rig.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const THREE=require('../lib/three.min.js'),V=THREE.Vector3;
const game=path.resolve(__dirname,'..'),text=f=>fs.readFileSync(path.join(game,f),'utf8');
const exercise=require('./resident-test.js');

function basket(run){
 const {root,player,basket,shop}=run(`({root:WashHouse.root,player,basket:scene.getObjectByName('Ida Mercer | Laundry basket'),shop:WashHouse})`);
 assert(root&&basket);
 const hands=['l','r'].map(s=>root.getObjectByName('hand_'+s));
 const pads=['l','r'].map(s=>root.getObjectByName('middle_02_'+s));
 const grips=['left','right'].map(s=>basket.getObjectByName('Ida basket '+s+' grip'));
 player.pos.set(4,.174,0);
 for(const hz of [24,30,60]){
  const previous=basket.position.clone(),modes=new Set();
  let peak=0,error=0,min=Infinity,max=0;
  for(let i=0;i<26*hz;i++){
   shop.tick(1/hz);
   const row=shop.record()[0];
   peak=Math.max(peak,previous.distanceTo(basket.position)*hz);
   previous.copy(basket.position);
   if(!row.basketHeld)continue;
   modes.add(row.activity);
   for(let k=0;k<2;k++){
    const d=hands[k].getWorldPosition(new V()).distanceTo(grips[k].getWorldPosition(new V()));
    min=Math.min(min,d);max=Math.max(max,d);
    const finger=basket.worldToLocal(pads[k].getWorldPosition(new V()));
    const at=grips[k].position.clone().add(new V(k?.013:-.013,0,0));
    error=Math.max(error,at.distanceTo(finger));
   }
  }
  assert(['PickUp','Carry','SetDown'].every(m=>modes.has(m)));
  assert(error<.003&&min>.14&&max<.16&&peak<2.85);
  console.log(hz,'Hz | held grip error, wrist range (m), peak basket speed (m/s)',error,min,max,peak);
 }
 for(let i=0;i<900&&shop.record()[0].activity!=='Carry';i++)shop.tick(1/30);
 assert.equal(shop.record()[0].activity,'Carry');
 player.pos.copy(root.position).add(new V(0,0,1.7));
 shop.interaction(player.pos).fn();
 assert.equal(shop.record()[0].activity,'SetDown');
 for(let i=0;i<110&&shop.record()[0].activity!=='Talk';i++)shop.tick(1/30);
 assert.equal(shop.record()[0].activity,'Talk');
 assert.equal(shop.record()[0].basketHeld,false);
}
async function verify(){
 const study=text('js/places/wash-trial.js');
 const trial='?district=verve&laundry=trial';
 for(const search of ['?district=verve','?laundry=trial','?district=shore&laundry=trial',trial]){
  const sandbox={URLSearchParams,location:{search,hostname:search===trial?'example.org':'localhost'}};
  vm.runInNewContext(study,sandbox);assert.equal(sandbox.WashTrial,null);
 }
 const context=vm.createContext({THREE,URL,TextDecoder,Blob,URLSearchParams,self:{URL},console,
  location:{hostname:'localhost',search:trial},navigator:{userAgent:'node'}});
 const run=src=>vm.runInContext(src,context);
 run(text('lib/GLTFLoader.js'));
 THREE.TextureLoader.prototype.load=function(uri,done){const t=new THREE.Texture();queueMicrotask(()=>done(t));return t;};
 const raw=fs.readFileSync(path.join(game,'models/scenery/laundry-machine.glb'));
 const {scene:model}=await new Promise((ok,no)=>new THREE.GLTFLoader().parse(
  raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'',ok,no));
 const core=text('js/core.js');
 run(core.slice(core.indexOf('function mergeGeos('),core.indexOf('function flushBuckets(')));
 run(text('js/scenery/city-fixtures.js'));
 run(study);
 for(const hz of [24,30,60]){
  const room={M:new THREE.Matrix4().makeRotationY(Math.PI/2),block:{bld:[]},u0:-21.5,u1:-9.1,depth:8};
  const panels=[],scene=new THREE.Scene();
  let powered=true,pressure=1;
  Object.assign(context,{scene,lpt:(M,u,v)=>new V(u,0,-v).applyMatrix4(M),
   addRoomCollider:(b,M,...bounds)=>b.bld.push(bounds),shadeFixture(){},
   cityPowerAt:()=>powered,pressureAtFixture:()=>pressure,worksPanel:(x,y,z,label,use)=>panels.push(use),toast(){}});
  run('CITY_MACHINES.washers.length=0');
  const row=[];
  for(let j=0;j<4;j++){
   const p=context.lpt(room.M,room.u0+1+j*1.1,room.depth-.74);
   row.push(context.placeCityMachine('laundry-machine',p.x,.172,p.z,Math.PI/2,[.96,1.12,.90]));
  }
  const other=context.placeCityMachine('laundry-machine',500,.172,400,0,[.96,1.12,.90]);
  context.WashTrial.furnish(room);
  assert(!other.laundry&&room.block.bld.length===2);
  // A machine outside this room retains the existing signed rate,
  // even with all twelve litres present on its first spin step.
  for(const [remaining,rate] of [[30,3.7],[27,-3.7],[12,16.5]]){
   Object.assign(other,{phase:0,remaining,water:12});
   context.advanceLaundry(other,1/hz);
   assert(Math.abs(other.phase*hz-rate)<1e-8);
   assert(Math.abs(other.water-(remaining===12?12-1.6/hz:12))<1e-8);
   assert(Math.abs(other.remaining-(remaining-1/hz))<1e-8);
  }
  Object.assign(other,{remaining:0,water:0,phase:0});
  const [a,b,c]=row;
  assert(!a.laundry.state.loaded&&b.laundry.state.loaded&&c.laundry.state.finished);
  const drawing=model.clone(),drum=drawing.getObjectByName('Drum'),z=drum.position.z;
  const port=drawing.getObjectByProperty('name','Frame');
  const bounds=name=>new THREE.Box3().setFromObject(port.children.find(n=>n.material.name===name));
  const glass=bounds('Clear plate glass').min.z,back=bounds('Charcoal gasket').max.z;
  context.bindCityMachine(a,drawing);
  const beside=model.clone();
  context.bindCityMachine(b,beside);
  const find=name=>drawing.getObjectByName(name),insert='Wash House | Behind glass';
  assert(!find(insert).visible&&beside.getObjectByName(insert).visible);
  assert(!beside.getObjectByName('Wash liquor').visible);
  const face=new THREE.Box3().setFromObject(drum);
  assert(face.min.z>back&&face.max.z<glass);
  const s=a.laundry.state;
  let maxOffset=0,peak=-1,returned=false,stretch=0,outer=0,speed=0,drained=0,touch=0;
  const lifted=new Set(),radius=.223;
  let minLip=1,minY=1,previousRate=0,turns=0,stoppedDrain=0;
  // Three individually closed and consistently oriented rolls. Every
  // edge of the indexed surface has one oppositely wound neighbour.
  const dry=beside.getObjectByName('Folded cotton'),edges=new Map();
  const index=dry.geometry.index.array,nv=dry.geometry.attributes.position.count;
  for(let k=0;k<index.length;k+=3)for(let j=0;j<3;j++){
   const v=index[k+j],w=index[k+(j+1)%3];
   assert.notEqual(v,w);
   assert.equal(Math.floor(v*3/nv),Math.floor(w*3/nv));
   assert(!edges.has(v*nv+w));edges.set(v*nv+w,true);
  }
  for(const key of edges.keys())assert(edges.has((key%nv)*nv+Math.floor(key/nv)));
  function measure(){
   const fabric=find('Folded cotton'),p=fabric.geometry.attributes.position;
   // These are the displayed float32 positions in the GLB's own frame.
   // Independent depth bands separate the three surfaces. Check that
   // the sections still advance monotonically along the strip chord.
   for(let k=0;k<p.count;k++){
    const x=p.getX(k),y=p.getY(k),z=p.getZ(k);
    const band=Math.floor(3*k/p.count);
    assert(z>face.max.z&&z<glass&&Math.abs(z-.424-.008*band)<.004);
    outer=Math.max(outer,x*x+y*y);
   }
   assert(outer<(radius+.000001)**2);
   // Each visible lip traverses increasing width across sixteen front
   // segments. Check projected area throughout travel, including stalls.
   for(let i=0;i<3;i++)for(let j=0;j<16;j++)for(let q=0;q<16;q++){
    const k=i*p.count/3+1+j*20+q;
    const dx=p.getX(k+20)-p.getX(k+1),dy=p.getY(k+20)-p.getY(k+1);
    minLip=Math.min(minLip,
     dx*(p.getY(k+1)-p.getY(k))-dy*(p.getX(k+1)-p.getX(k)),
     dx*(p.getY(k+21)-p.getY(k+1))-dy*(p.getX(k+21)-p.getX(k+1)));
   }
   if(!a.remaining&&s.spin===0){
    minY=1;
    for(let k=0;k<p.count;k++)minY=Math.min(minY,p.getY(k));
   }
   for(const name of ['Wash liquor','Suds','Condensation','Damp seal']){
    const part=find(name);
    if(!part.visible)continue;
    const v=part.geometry.attributes.position;
    for(let k=0;k<v.count;k++){
     assert(v.getZ(k)+part.position.z<glass);
     assert(v.getX(k)**2+v.getY(k)**2<(radius+.000001)**2);
     if(name==='Damp seal')assert(part.position.z>face.max.z&&part.position.z<.42045);
    }
   }
   if(find('Suds').visible){
    const bath=find('Wash liquor'),foam=find('Suds'),edge=bath.geometry.attributes.position;
    const bubbles=foam.geometry.attributes.position;
    assert.equal(bath.rotation.z,foam.rotation.z);
    for(let i=0;i<bubbles.count;i+=12){
     // Shared top and bottom poles bracket each compressed bubble.
     const x=bubbles.getX(i),y=(bubbles.getY(i)+bubbles.getY(i+1))/2;
     const u=.5+.5*x/edge.getX(edge.count-1),t=u*(edge.count/3-1);
     assert(t>=0&&t<edge.count/3-1);
     const j=3*Math.floor(t)+2;
     assert(Math.abs(y-edge.getY(j)-(edge.getY(j+3)-edge.getY(j))*(t%1))<.0022);
    }
   }
   for(const strip of s.strips){
    const dx=strip[4].x-strip[0].x,dy=strip[4].y-strip[0].y;
    for(let j=0;j<strip.length;j++){
     const q=strip[j];
     speed=Math.max(speed,Math.hypot(q.vx,q.vy));
     if(j){
      const x=q.x-strip[j-1].x,y=q.y-strip[j-1].y;
      assert(dx*x+dy*y>0);
      stretch=Math.max(stretch,Math.sqrt(x*x+y*y)/.041);
     }
     if(a.remaining<32&&a.remaining>12&&powered){
      peak=Math.max(peak,q.y);
      if(q.y>.05)lifted.add(q);
      if(lifted.has(q)&&q.y<-.145)returned=true;
      for(let i=0;i<6;i+=2){
       const x=q.x-s.paddles[i],y=q.y-s.paddles[i+1];
       if(q.y>-.09&&x*x+y*y<.054**2)touch++;
      }
     }
    }
   }
  }
  function tick(dt,at=a){
   const before=a.phase;
   context.updateCityMachines(dt,at);
   const rate=(a.phase-before)/dt;
   if(powered&&a.remaining>0){
    assert(Math.abs(rate-previousRate)<=21*dt+1e-7);
    if(a.water>5)assert(Math.abs(rate)<=3.700001);
    if(rate<-.1)turns++;
   }
   previousRate=rate;
   drained+=a.discharge*dt;
   if(!b.remaining)stoppedDrain+=b.discharge*dt;
   maxOffset=Math.max(Math.abs(s.wobble),maxOffset);
   assert(s.level>=-radius&&s.level<=0&&Math.abs(s.wobble)<=.00191);
   if(at===a&&a.parts&&s.loaded){
    assert.equal(drum.rotation.z,a.phase);
    measure();
   }
  }
  function advance(seconds){
   for(let i=0;i<Math.round(seconds*hz);i++)tick(1/hz);
  }
  pressure=0;panels[0]();advance(1);
  assert(!a.remaining&&!a.water&&!s.loaded);
  pressure=1;panels[0]();advance(4);
  const half=s.level;
  assert(Math.abs(a.water-6)<1e-6&&find('Wash liquor').visible&&find('Suds').visible);
  pressure=.08;advance(2);assert.equal(s.level,half);assert.equal(a.phase,0);
  pressure=1;panels[1]();advance(4);
  assert(Math.abs(a.water-12)<1e-6&&s.level>half&&s.compression>.1);
  advance(1);assert(Math.abs(b.water-7.5)<1e-6);
  assert(find('Condensation').visible&&find('Damp seal').visible);
  let bytes=0,draws=0,triangles=0;
  find(insert).traverseVisible(o=>{
   if(!o.isMesh)return;
   const g=o.geometry;
   draws++;triangles+=(g.index?.count||g.attributes.position.count)/3;
   for(const attr of Object.values(g.attributes))bytes+=attr.array.byteLength;
   bytes+=g.index?.array.byteLength||0;
  });
  assert(draws<=5&&triangles<=3448&&bytes<=108468);
  assert.equal(find('Folded cotton').material.map,dry.material.map);
  powered=false;
  const frozen=[a.phase,a.remaining,b.water];advance(2);assert.deepEqual([a.phase,a.remaining,b.water],frozen);
  assert(Math.abs(s.tumble)<.002);
  context.unbindCityMachine(a);assert.equal(drum.position.z,z);assert.equal(drum.scale.z,1);assert(!find(insert));
  powered=true;advance(4);context.bindCityMachine(a,drawing);
  assert(find('Wash liquor').visible&&a.phase!==frozen[0]);
  assert.equal(drum.rotation.z,a.phase);measure();
  const cloth=find('Folded cotton').geometry.attributes.position,upload=cloth.version;
  tick(.25,other);assert.equal(cloth.version,upload);
  tick(.125);assert(cloth.version>upload);
  panels[1]();advance(16);
  assert(a.water>5&&s.spin<.01&&turns>0);
  const midDrain=[a.water,a.phase,a.remaining,drained];
  powered=false;advance(1);
  assert.deepEqual([a.water,a.phase,a.remaining,drained],midDrain);
  assert.equal(a.discharge,0);
  powered=true;advance(6.5);
  assert(a.water===0&&!find('Wash liquor').visible&&!find('Suds').visible);
  assert(s.spin>.9&&s.compression>.28);
  const spinPhase=a.phase;
  tick(.25);assert(Math.abs(a.phase-spinPhase-16.5*.25)<1e-7);
  powered=false;advance(3);assert(!s.spin&&s.strips.every(strip=>strip.every(q=>q.y<.04)));
  powered=true;advance(15);
  assert(s.finished&&s.wet>0&&a.water===0&&!b.laundry.state.finished&&b.water===0);
  assert(Math.abs(stoppedDrain-12)<1e-7);
  assert(minLip>0&&minY<-.2,`roll inversion or air gap ${minLip}, ${minY}`);
  assert(Math.abs(drained-12)<1e-7&&maxOffset>.001&&maxOffset<.002);
  assert(!find('Wash liquor').visible&&find('Folded cotton').visible);
  assert(peak>.05&&returned&&touch>0&&stretch<1.08&&speed<4.5);
  const asleep=cloth.version;
  advance(1);assert.equal(cloth.version,asleep);
  for(const m of [a,b])context.unbindCityMachine(m);
  console.log(hz,'Hz | 12 L, pressure, power, re-entry, stalls, rest',
   {maxOffset,peak,outer:Math.sqrt(outer),minY,minLip,stretch,speed,touch,draws,triangles,bytes});
 }
 await exercise(basket);
}
verify().catch(e=>{console.error(e);process.exitCode=1;});
