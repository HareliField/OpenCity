// This specification is independent of index.html. Measure the two rows through
// the actual lot, shell, stair, shop-window and door planners, without a renderer.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const source=file=>fs.readFileSync(path.join(__dirname,'../js',file+'.js'),'utf8');
const ctx=vm.createContext({THREE,console});
const run=src=>vm.runInContext(src,ctx);
const load=file=>run(source(file));
const section=(file,start,end)=>{
 const src=source(file),a=src.indexOf(start),b=src.indexOf(end,a+1);
 assert(a>=0&&b>a,start);
 run(src.slice(a,b));
};
// No game globals are needed to read the plan.
load('streets/verve/parcel-plan');
const {parcels,passage}=ctx.VerveParcels;
const near=(a,b,id='')=>assert(Math.abs(a-b)<.000002,id+' '+a+' != '+b);
const sameBox=(a,b,id)=>{for(const key of ['x0','x1','z0','z1'])near(a[key],b[key],id);};
const covers=(a,b)=>a.x0<=b.x0&&a.x1>=b.x1&&a.z0<=b.z0&&a.z1>=b.z1;
const overlap=(a,b)=>a.x0<b.x1&&a.x1>b.x0&&a.z0<b.z1&&a.z1>b.z0;
const area=r=>(r.x1-r.x0)*(r.z1-r.z0);
const middle=r=>({x:(r.x0+r.x1)/2,z:(r.z0+r.z1)/2});
const disjoint=(list,id)=>{
 for(let i=0;i<list.length;i++)for(const b of list.slice(i+1))
  assert(!overlap(list[i],b),id+' overlap '+JSON.stringify([list[i],b]));
};
run(`
 const V3=THREE.Vector3,material=new THREE.MeshStandardMaterial();
 const MAT={fac:{brick_tan:material},darkMetal:material},INTERIORS={materials:{glass:material}},HARBOR_SUPPLY={};
 const lin=c=>new THREE.Color(c);
 const clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp;
 const noop=()=>{},weatherCeilings=[],buildInterior=noop,referenceFascia=noop,dressReferenceShop=noop,
  roofDressing=noop,facadeBox=noop,building=noop,topQuad=noop,plainBox=noop,worksModel=noop;
 const addGeo=(m,g)=>g.dispose(),subtractCityOpenings=r=>[r];
`);
section('core','const ORIGINAL_GRID',';');
section('world','function districtOf','const PASTEL');
section('buildings/interiors','function addRoomCollider','function makeFixture');
section('buildings/interiors','function hasStockRoom','function buildInterior');
for(const file of ['access','building-construction','shop-architecture','shop-geometry','verve-studio',
 'bookseller','ferris-market','mare-coffee','juniper-tailor'])load('buildings/'+file);
load('streets/streets');
const live=run(`
 // Keep door specifications from the fitted shop models. Ignore visual dressing.
 for(const shop of [VerveStudio,FerrisMarket,JuniperTailor,MareCoffee]){
  shop.place=(b,M,l,r)=>{for(const d of shop.doors)
   registerDoor(M,(l+r)/2+d.x,d.v,d.base,d.w,d.h,d.kind||'glass');};
 }
 buildBooksellerFront=(b,M,l,r,h,depth)=>{
  const d=Bookseller.door;
  registerDoor(M,(l+r)/2,d.recess,d.base,d.w,d.h,'glass');
  registerDoor(M,r-1.11,depth-.08,.172,1.10,2.19,'wood');
 };
 rememberShopGlass=noop;frontageMasonry=noop;buildPassage=noop;roomLightMaterial=noop;
 const glazing=groundGlazing;
 groundGlazing=(b,M,l,r,low,head,print)=>{
  if(print)b.panes.push({...lpt(M,(l+r)/2,0),low,head,width:r-l});
  else glazing(b,M,l,r,low,head);
 };
 [3,4].map(i=>{
  const j=5,b={i,j,x0:i*CELL+HALF,x1:(i+1)*CELL-HALF,z0:j*CELL+HALF,z1:(j+1)*CELL-HALF,
   bld:[],panes:[],dist:districtOf(i,j)};
  buildAuthoredBlock(b);
  return {b,doors:ACCESS.doors.filter(d=>cellKey(d.ox,d.oz)===i*N+j)};
 });
`);
function measured(p){
 const {b,doors}=live.find(({b})=>b.i===p.block[0]);
 const s=b.structures.find(s=>Math.abs(s.z0-p.rect.z0)<1e-5);
 assert(s,p.name);sameBox(s,p.rect,p.id);near(s.h,p.roofY);
 sameBox(p.core.opening,s.core.opening,p.id);sameBox(p.core.approach,s.core.approach,p.id);
 const walls=b.bld.filter(r=>!r.construction&&r.y0<4.1);
 assert(walls.some(r=>r.glazing)&&walls.some(r=>!r.glazing));
 for(const shaft of p.rear.risers){
  for(const r of walls)assert(!overlap(shaft,r),p.id+' shaft intersects ground shell or return glazing');
 }
 assert.equal(s.core.alongX,p.core.alongX);
 assert.equal(p.floors.length,s.levels.length-1);
 assert.equal(p.core.flights.length,s.levels.length);
 for(const l of s.levels){
  const {steps,halfRise,core}=ctx.flightMetrics(l);
  const spec=p.core.flights[l.index];
  near(spec.y,l.y0);near(spec.top,l.h);near(spec.riser,halfRise/steps);
  assert.equal(spec.stepsPerFlight,steps);near(spec.tread,core.run/steps);
  assert(spec.riser<=.18&&spec.tread>=.275);
 }
 for(const d of [p.rear.door,p.shop.door,p.shop.stockDoor].filter(Boolean)){
  const original=doors.find(o=>Math.hypot(o.ox-d.x,o.oz-d.z)<1e-5);
  assert(original,p.id+' door '+JSON.stringify(d));
  near(d.base,original.base);near(d.width,original.w);near(d.height,original.h);
  assert.equal(d.leaf,original.kind);
 }
 for(const f of p.floors){
  const l=s.levels[f.level];near(l.y0,f.y);near(l.h,f.top);
  for(const w of f.windows.filter(w=>w.kind==='street')){
   const pane=b.panes.find(q=>Math.abs(q.z-w.z)<1e-5&&Math.abs(q.head-w.head+.012)<1e-5);
   assert(pane,p.id+' '+JSON.stringify(w));
   near(pane.width,w.width-.152);near(pane.low,w.sill+.028+(w.ac?.34:0));
  }
 }
}
for(const p of parcels)measured(p);

// A conservative 0.72 m square walking envelope, doors open. A successful
// flood on the 5 cm grid demonstrates a continuous route to the target.
// The game still needs an in-person walk once an actual model exists.
function reach(rect,start,obstacles,targets,id){
 const n=Math.floor((rect.x1-rect.x0)*20)+1,m=Math.floor((rect.z1-rect.z0)*20)+1;
 const fill=new Uint8Array(n*m);
 const X=x=>Math.round((x-rect.x0)*20),Z=z=>Math.round((z-rect.z0)*20);
 const inset=.36;
 for(const b of obstacles){
  const x0=Math.max(0,Math.ceil(20*(b.x0-inset-rect.x0)));
  const x1=Math.min(n-1,Math.floor(20*(b.x1+inset-rect.x0)));
  const z0=Math.max(0,Math.ceil(20*(b.z0-inset-rect.z0)));
  const z1=Math.min(m-1,Math.floor(20*(b.z1+inset-rect.z0)));
  if(x0<=x1)for(let j=z0;j<=z1;j++)fill.fill(1,j*n+x0,j*n+x1+1);
 }
 const queue=new Int32Array(n*m);
 let count=0;
 function add(k){
  if(!fill[k]){fill[k]=2;queue[count++]=k;}
 }
 add(X(start.x)+Z(start.z)*n);
 for(let i=0;i<count;i++){
  const k=queue[i],x=k%n;
  if(x>0)add(k-1);
  if(x<n-1)add(k+1);
  if(k>=n)add(k-n);
  if(k<n*(m-1))add(k+n);
 }
 for(const [name,q] of targets){
  let ok=false;
  for(let z=Z(q.z0);z<=Z(q.z1);z++)for(let x=X(q.x0);x<=X(q.x1);x++)
   if(fill[x+z*n]===2)ok=true;
  assert(ok,id+' unreachable '+name);
 }
}
function walls(r,openings,thick=.06){
 const parts=[];
 for(const key of ['x','z']){
  const other=key==='x'?'z':'x';
  for(const v of [r[key+'0'],r[key+'1']]){
   const gap=openings.filter(o=>o.axis===other&&o[key]===v&&o[other]>r[other+'0']&&o[other]<r[other+'1']);
   let a=r[other+'0'];
   function part(b){
    assert(b>=a,'overlapping openings or broken jamb');
    parts.push({[key+'0']:v-thick,[key+'1']:v+thick,[other+'0']:a,[other+'1']:b});
   }
   for(const o of gap.sort((l,r)=>l[other]-r[other])){
    part(o[other]-o.width/2);a=o[other]+o.width/2;
   }
   part(r[other+'1']);
  }
 }
 return parts;
}
function checkPockets(u){
 const openings=u.openings.filter(o=>o.kind==='slider');
 for(const o of openings){
  const r=u.rooms.find(r=>r.id===o.to).rect;
  const id=u.id+' '+o.to;
  assert.equal(o.pockets.length,2);
  assert(o.x===r.x0||o.x===r.x1);
  for(const [i,part] of o.pockets.entries()){
   const {rect:p,closed,open,travel}=part;
   const dir=i===0?-1:1;
   near(travel,dir*(o.width/2+.01));
   near(closed.z1-closed.z0,o.width/2);
   near(i===0?closed.z1:closed.z0,o.z);
   near((p.x0+p.x1)/2,o.x);
   assert(p.x0>=o.x-.04&&p.x1<=o.x+.04,id+' wall linings');
   // Pocket must stop short of the return, including 60 mm wall lining
   // and a 40 mm end stud. No adjacent opening can enter this region.
   assert(p.z0>=r.z0+.10&&p.z1<=r.z1-.10,id+' short pocket');
   assert(covers(p,open),id+' parked leaf');
   for(const other of u.openings){
    if(other===o||other.x!==o.x)continue;
    assert(p.z1<=other.z-other.width/2-.06||p.z0>=other.z+other.width/2+.06,id+' adjacent door');
   }
   for(const k of [0,1]){
    near(closed['z'+k]+travel,open['z'+k]);
    near(closed['x'+k],open['x'+k]);
   }
   // The full linear sweep is the union of the closed and open bounds and
   // everything between. This checks every intermediate position at once.
   const sweep={...closed,z0:Math.min(closed.z0,open.z0),z1:Math.max(closed.z1,open.z1)};
   for(const b of u.rooms.flatMap(r=>r.furniture))assert(!overlap(sweep,b.rect),id+' obstructed leaf');
  }
 }
}
function checkUnit(p,f,u){
 const {id,rooms,rect,door:d}=u,openings=[...u.openings,d];
 const items=rooms.flatMap(r=>r.furniture.map(item=>item.rect));
 const direction=p.side==='W'?-1:1;
 const swing={x0:Math.min(d.x,d.x-direction*d.width),x1:Math.max(d.x,d.x-direction*d.width),
  z0:d.z-d.width/2,z1:d.z+d.width/2};
 assert(covers(p.rect,rect));assert(covers(rect,u.service.rect));
 checkPockets(u);
 disjoint([...items,u.service.rect,swing,...u.activity.map(v=>v.rect)],id);
 disjoint(rooms.map(r=>r.rect),id);
 near(rooms.reduce((sum,r)=>sum+area(r.rect),0),u.area,id);
 const inside=[];
 const beds=[];
 for(const r of rooms){
  assert(covers(rect,r.rect));assert(area(r.rect)>0);
  for(const item of r.furniture){
   assert(covers(r.rect,item.rect),id+' '+item.name);
   if(/^(Single bed|Double bed|Two bunks|Cot)$/.test(item.name)){
    const c=middle(item.rect);
    // The sleeper can stand beside the long edge of the bed, not just at
    // the threshold. The path must include the narrow twin-bed aisle.
    if(item.name==='Double bed'){
     for(const edge of ['z0','z1']){
      const z=item.rect[edge],delta=edge==='z0'?-1:1;
      assert((r.rect[edge]-z)*delta>=.78,id+' bedside clearance');
      beds.push(['bedside '+edge,{x0:c.x-.15,x1:c.x+.15,z0:Math.min(z,z+delta*.60),z1:Math.max(z,z+delta*.60)}]);
     }
    }else beds.push([item.name,{x0:c.x-.15,x1:c.x+.15,
     z0:Math.max(r.rect.z0,item.rect.z0-.61),z1:Math.min(r.rect.z1,item.rect.z1+.61)}]);
   }
  }
  if(['bed','bed2','living'].includes(r.id)){
   const hasLight=f.windows.some(w=>w.kind==='street'&&w.z-w.width/2>r.rect.z0&&w.z+w.width/2<r.rect.z1);
   assert(hasLight,id+' daylight '+r.id);
  }
  inside.push(...walls(r.rect,openings));
 }
 const sleeping=rooms.flatMap(r=>r.furniture).reduce((n,o)=>n+({'Cot':1,'Single bed':1,'Double bed':2,'Two bunks':2}[o.name]||0),0);
 assert.equal(sleeping,u.capacity,id);
 // From the staircase landing, through the unit door and on to every room.
 const beyond=d.x+direction*1.25;
 const b={...rect,x0:Math.min(rect.x0,beyond),x1:Math.max(rect.x1,beyond)};
 const landing={x:d.x+direction*.67,z:d.z};
 assert(covers(f.landing,{x0:landing.x,x1:landing.x,z0:d.z,z1:d.z}));
 const fixed=[...inside,...items,u.service.rect,...walls(b,[])];
 const occupied=[],stations=[];
 for(const op of u.operations){
  const {x,z}=op.stand;
  const box={x0:x-.36,x1:x+.36,z0:z-.36,z1:z+.36};
  const fixture=rooms.flatMap(r=>r.furniture).find(o=>o.name===op.name);
  assert(fixture,id+' '+op.name);
  const fac=fixture.rect;
  const distance=Math.hypot(Math.max(0,fac.x0-x,x-fac.x1),Math.max(0,fac.z0-z,z-fac.z1));
  assert(distance<=.78,id+' '+op.name+' out of reach');
  for(const r of fixed){
   assert(!overlap(r,box),id+' cannot stand at '+op.name+' '+JSON.stringify([r,box]));
   if(op.sweep)assert(!overlap(r,op.sweep),id+' obstructed '+op.name+' swing');
   if(op.aisle)assert(!overlap(r,op.aisle),id+' blocked '+op.name+' aisle');
  }
  if(op.sweep){
   assert(!overlap(box,op.sweep),id+' fridge hits user');
   occupied.push(op.sweep);
  }
  stations.push([op.name,{x0:x-.06,x1:x+.06,z0:z-.06,z1:z+.06}]);
 }
 const goals=[...rooms.map(r=>[r.id,{x0:r.rect.x0+.45,x1:r.rect.x1-.45,z0:r.rect.z0+.45,z1:r.rect.z1-.45}]),...beds];
 reach(b,landing,fixed,[...goals,...stations],id);
 reach(b,landing,[...fixed,...occupied,...u.activity.map(a=>a.rect)],goals,id+' in use');
}
const units=[],floors=[];
for(const p of parcels){
 const {rect,core}=p;
 for(const edge of ['N','S']){
  const iz=edge==='N'?'z0':'z1',opposite=edge==='N'?'S':'N';
  const neighbor=parcels.find(q=>q.side===p.side&&q.rect[edge==='N'?'z1':'z0']===rect[iz]);
  assert.equal(p.party[edge]?.neighbor,neighbor?.number);
  if(neighbor)assert.equal(neighbor.party[opposite].neighbor,p.number);
 }
 const rear=p.rear,sign=p.side==='W'?-1:1;
 const start={x:rear.door.x-sign*1.36,z:rear.door.z};
 const target=q=>({x0:q.x,x1:q.x,z0:q.z,z1:q.z});
 const feet=[['ascending stair',target(core.up)],['descending stair',target(core.down)]];
 for(const shaft of rear.risers)assert(covers(rear.rect,shaft),p.id+' service chase');
 disjoint([core.approach,...rear.risers,p.shop.rect,...(p.shop.stock?[p.shop.stock]:[])],p.name);
 reach(rear.rect,start,[...walls(rear.rect,[],.18),core.opening,...rear.risers],feet,p.name+' ground');
 for(const f of p.floors){
  floors.push(f);units.push(...f.units);
  for(const w of f.windows)assert(!p.party[w.side],p.id+' window on a party line');
  const shared=f.shared.map(a=>a.rect);
  disjoint([...shared,core.approach,f.landing,...f.units.map(u=>u.rect)],p.id);
  const schedule=[...shared,core.opening,f.landing,...f.circulation];
  disjoint(schedule,p.id+' common floor allocation');
  near(schedule.reduce((sum,r)=>sum+area(r),0),(rect.z1-rect.z0-.54)*(17.23-p.depth));

  const targets=[...feet],obstacles=[];
  for(const r of f.shared){
   const items=r.furniture.map(obj=>obj.rect),d=r.door;
   const swing={x0:Math.min(d.x,d.x+sign*d.width),x1:Math.max(d.x,d.x+sign*d.width),
    z0:d.z-d.width/2,z1:d.z+d.width/2};
   disjoint([swing,...items],r.name);
   assert(covers(r.rect,swing));
   for(const b of items)assert(covers(r.rect,b));
   targets.push([r.name,{x0:r.rect.x0+1.54,x1:r.rect.x1-1.54,z0:r.rect.z0+.4,z1:r.rect.z1-.4}]);
   obstacles.push(...walls(r.rect,[r.door]),...items);
  }
  for(const u of f.units){
   checkUnit(p,f,u);
   const base=p.floors[0].units.find(v=>v.label.slice(-1)===u.label.slice(-1));
   sameBox(base.service.rect,u.service.rect,u.id);
   targets.push([u.id,target({x:u.door.x+sign*.67,z:u.door.z})]);
  }
  reach(rect,core.down,[core.opening,...walls(rect,[],.24),...obstacles,
   ...f.units.map(u=>u.rect)],targets,p.id+' '+f.level);
 }
}
disjoint([...parcels.map(p=>p.rect),passage],'block');
assert.equal(new Set(units.map(u=>u.id)).size,32);
assert.equal(units.length,32);assert.equal(floors.length,27);assert.equal(parcels.length,7);
const count=floors.flatMap(f=>f.windows.filter(w=>w.kind==='street')).length;
assert.equal(count,123);assert.equal(count,live.reduce((sum,o)=>sum+o.b.panes.length,0));
const room=(id,key)=>units.find(u=>u.id===id).rooms.find(r=>r.id===key);
const fixture=(id,key,name)=>room(id,key).furniture.find(i=>i.name===name).rect;
const activity=(id,key)=>units.find(u=>u.id===id).activity.find(a=>a.name===key).rect;
const cot=fixture('101-3A','bed2','Cot');
near(cot.x1-cot.x0,1.42);near(cot.z1-cot.z0,.76);
const desk=fixture('107-3A','hall','Cork homework desk');
for(const key of ['bed','bed2']){
 const edge=room('107-3A',key).rect;
 assert(Math.min(desk.z1,edge.z1)-Math.max(desk.z0,edge.z0)>.60,'desk spans both bedrooms');
}
assert(fixture('106-5B','bed','Weather desk')&&fixture('106-5B','bed2','Illustration desk'));
assert(fixture('106-2B','living','Upright piano and stool')&&fixture('106-2B','living','Padded cello cradle'));
const chair=middle(fixture('106-2B','living','Low cello chair'));
const bow=activity('106-2B','Cello bow sweep');
assert(covers(room('106-2B','living').rect,bow));
assert(chair.z-bow.z0>=1.1&&bow.z1-chair.z>=1.1,'bow clearance on both sides');
const table=fixture('105-2A','kitchen','Dining table');
assert(table.x0-fixture('105-2A','kitchen','Sink and hob').x1>=.90);
assert(table.z0-fixture('105-2A','kitchen','Fridge').z1>=.90);
const sliders=units.flatMap(u=>u.openings).filter(o=>o.kind==='slider');
const doubles=units.flatMap(u=>u.rooms.flatMap(r=>r.furniture)).filter(b=>b.name==='Double bed');
assert.equal(sliders.length,85);assert.equal(doubles.length,25);
console.log('Verve parcel plan passed:',parcels.length,'shops,',floors.length,'upper floors,',count,
 'street windows,',units.length,'flats,',units.flatMap(u=>u.rooms).length,'rooms including halls,',
 units.reduce((n,u)=>n+u.capacity,0),'sleeping places.');
console.log(sliders.length,'paired sliders,',doubles.length,'double beds reachable from both sides,',
 floors.flatMap(f=>f.shared).length,'shared rooms,',units.flatMap(u=>u.operations).length,'operating positions.');
