// The furnished floor, an open room entrance, and a closed door on another floor.
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const run=src=>vm.runInContext(src,ctx);
const ctx=vm.createContext({THREE,assert,window:{},console});
run(read('lib/cannon.js'));
run(`
 const CANNON=window.CANNON,V3=THREE.Vector3,scene=new THREE.Scene(),unitBox=new THREE.BoxGeometry();
 const LOWSHADOW=true, QUALITY={level:0}, CELL=64,N=16,W=1024,HALF=8;
 const SIDEANG={S:0,N:Math.PI,E:Math.PI/2,W:-Math.PI/2};
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), PROPS={list:[],active:new Set()};
 let power=true;
 const cityPowerAt=()=>power;
`);
const world=read('js/world.js'),core=read('js/core.js');
run(world.slice(world.indexOf('function lrect('),world.indexOf('const PASTEL=')));
run(core.slice(core.indexOf('function mergeGeos('),core.indexOf('function flushBuckets(')));
for(const name of ['vehicles/phys','buildings/access','buildings/suite-interiors','buildings/domestic-fittings',
 'buildings/room-furniture','buildings/retail-fixtures','scenery/assemblies','scenery/street-furniture'])run(read('js/'+name+'.js'));
run(`
 physInit();
 const svc=StreetFurniture;
 const intersects=(a,b)=>Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0)>.0001&&
  Math.min(a.z1,b.z1)-Math.max(a.z0,b.z0)>.0001;
 let homes=0,offices=0,rooms=0;
 for(const alongX of [true,false])for(const width of [10.4,14.5,15.2,18,24,32])for(const depth of [6.2,9.7,10,15,18,22])for(const dist of ['oldtown','downtown']){
  const origin=50+rooms*55, trial={dist,structures:[]};
  const level={rect:{x0:origin,x1:origin+(alongX?depth:width),z0:origin,z1:origin+(alongX?width:depth)},y0:3.8,h:7.35};
  const mid=origin+width/2;
  const shell={block:trial,core:{alongX,uc:mid,u0:mid-1.305,u1:mid+1.305,v0:origin+depth*.43},levels:[level]};
  level.owner=shell;trial.structures.push(shell);planUpperRooms(trial);rooms+=level.rooms.length;
  for(const f of level.fittings.filter(f=>f.assembly)){
   const p=f.assembly;
   if(f.id==='sofa')homes++;
   if(f.id==='workstation')offices++;
   assert.equal(p.t,f.id);
   assert.equal(p.ry,f.yaw);
   assert.deepEqual(f.dims,p.dimensions);
   if(p.scale){
    const fitted=new THREE.Vector3(...p.source.items[f.id].size).multiply(p.scale);
    assert(fitted.distanceTo(new THREE.Vector3(...f.dims))<1e-6);
   }else assert.deepEqual(f.dims,p.source.items[f.id].size);
   for(const other of level.fittings)if(f!==other){
    assert(!intersects(f,other),f.id+' against '+other.id+' at '+[width,depth,dist,alongX]);
   }
   for (const room of level.rooms) for (const door of [room.door,room.bath?.door].filter(Boolean)){
    for (let i=0;i<=18;i++){
     const q=doorwayPose(door,i/18);
     const c=Math.cos(q.yaw),s=Math.sin(q.yaw);
     for(let k=-8;k<=8;k++){
      const x=q.x+c*door.w*k/16,z=q.z-s*door.w*k/16;
      const gap=Math.hypot(x-clamp(x,f.x0,f.x1),z-clamp(z,f.z0,f.z1));
      assert(gap>door.thickness/2,'door arc into '+f.id);
     }
    }
   }
  }
 }
 assert(homes>0&&offices>0);
 assert.equal(PROPS.active.size,0);
 const mounted=svc.furnish(RoomFurniture,'workstation',4,.01,5,0,{site:'test-office',variant:0});
 const upstairs=svc.furnish(RoomFurniture,'sofa',4,4.01,5,Math.PI/2,{site:'test-flat',variant:1});
 const upstairsFloor=physBox(0,9,3.90,4,1,9);
 svc.tick(.5,4,6,0);
 assert(mounted.body&&!upstairs.body);
 assert.equal(mounted.rig.main.body.mass,58);
 assert(mounted.visible.meshes.some(m=>m.material.name==='Mains supplied'));
 power=false;svc.tick(.5,4,6,0);
 assert(mounted.visible.meshes.some(m=>m.material.name==='Disconnected'));
 assert(!mounted.visible.meshes.some(m=>m.material.name==='Mains supplied'));
 power=true;svc.tick(.5,4,6,4);
 assert(!mounted.body&&upstairs.body);
 for(let k=0;k<120;k++){physStep(1/30);svc.tick(1/30,4,6,4);}
 assert(Math.abs(upstairs.renderPosition.y-4)<.02);
 assert.equal(svc.nearbyRooms().length,2);
 svc.tick(.5,32,6,4);
 assert(!mounted.body&&!upstairs.body);
 assert.equal(PROPS.active.size,0);
 svc.tick(.5,4,6,0);
 assert(mounted.powered&&mounted.visible.meshes.some(m=>m.material.name==='Mains supplied'));
 console.log(rooms+' rooms checked, '+homes+' seating groups and '+offices+' workstations. Door travel, vertical streaming and power restored.');
`);
