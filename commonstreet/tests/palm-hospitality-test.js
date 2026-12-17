// Real Palm shells, counter resolver and local fixtures only. No city boot,
// renderer or population. The inspection views remain the visual check.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js'),src=name=>fs.readFileSync(path.join(__dirname,'..','js',name+'.js'),'utf8');
const noop=()=>{},printed=new Set(),document={createElement:()=>({getContext:()=>new Proxy(
 {fillText:t=>printed.add(t)},{get:(m,k)=>m[k]||noop})})};
const ctx=vm.createContext({THREE,document,console,assert,noop});
const run=s=>vm.runInContext(s,ctx);
function region(file,from,to){
 const s=src(file);run(s.slice(s.indexOf(from),s.indexOf(to,s.indexOf(from)+1)));
}
run(`
 const V3=THREE.Vector3,clamp=THREE.MathUtils.clamp,scene=new THREE.Scene(),QUALITY={level:0};
 const ROAD_SECTIONS={local:{parking:1}},W=1024,CELL=64,N=16,SW=4,STATIC=[],PALMS=[],TREES=[],PROPSPOTS=[],blocks=[];
 const groundY=()=>.17,traceCove=()=>1,weatherCeilings=[],STREET={materials:{}},MAT={metal:{}};
 const plainBox=noop,facadePlane=noop,addGeo=noop,detailFallback=noop,cyl=noop;
 const placed=[],placeScenery=id=>placed.push(id),weather={hour:12};
 const player={cash:0,hp:70},time=12,toast=s=>last=s;
 const CITY_MACHINES={washers:[]},CIVIC={cisterns:[]};let last;
`);
region('world','const SIDEANG=','const PASTEL=');
region('game','function pushOut(','function indexStatic(');
region('game','function traceBox(','const los=');
for(const id of ['buildings/access','buildings/interiors','buildings/shop-architecture','buildings/retail-fixtures',
 'scenery/street-furniture','city-works','city-services','places/palm-hospitality','places/palm-corner'])run(src(id));
run(`
 PALM_CORNER.materials={walls:[]};cornerPanel=noop;worksBeam=noop;CITY_WORKS.m={};
 for(let i=0;i<N;i++)for(let j=0;j<N;j++)blocks.push({i,j,bld:[],residual:STATIC});
 buildServiceGraph();updateServiceGraph(1);
 const P=PalmHospitality;
 function measure(root){
  let triangles=0,draws=0,bytes=0;
  root.traverseVisible(m=>{
   if(!m.isMesh)return;
   const g=m.geometry;
   draws++;triangles+=g.index.count/3*(m.count||1);
   for(const a of [g.index,...Object.values(g.attributes),m.instanceMatrix,m.instanceColor]){
    if(!a)continue;
    assert(a.array.every(Number.isFinite));bytes+=a.array.byteLength;
   }
   if(m.isInstancedMesh){
    assert(m.count<=m.instanceMatrix.count);
    if(m.name==='Fixed base contact')return;
    assert(g.attributes.palmPrint.array.every(v=>v>=0&&v<=1));
    const shader={...THREE.ShaderLib.standard,uniforms:{}};
    m.material.onBeforeCompile(shader);
    assert(shader.vertexShader.includes('attribute vec4 palmPrint'));
   }
  });
  return {draws,triangles,bytes};
 }
 const overlaps=(a,b)=>a.x0<b.x1&&a.x1>b.x0&&a.z0<b.z1&&a.z1>b.z0;
 for(const kind of ['diner','arcade']){
  const diner=kind==='diner',B=blocks[(diner?10:9)*N+9],spec=CITY_WALKUPS[B.i+',9'];
  const X=diner?652.5:594.7,Z=590,y=.17,r=worksRect(X,diner?690.75:626.75,Z,diner?626:624.1);
  const world=(x,z)=>new V3(X+x,y,Z+z),face=lotFace(r,'S');
  const lit=shopLightingRoom(face.matrix,-face.width/2,face.width/2,16,y,3.92);
  for(const side of ['S','N','W','E'])cornerWall(B,r,side,y,4.09,0,spec);
  furnishCornerShop(B,r,y,spec,lit);
  const site=P.sites.find(p=>p.kind===kind);
  assert(site,'No installation for '+kind);
  const {plan,s,inlet}=site,{W,D,point,station,loose,fixed,bar,sink}=plan;
  assert(Math.abs(r.x1-X-W)<1e-7&&Math.abs(r.z1-Z-D)<1e-7);
  assert.equal(placed.at(-1),'corner-news-vendor');
  const assets=[...fixed,...loose,worksRect(1.25,7.52,4.35,12.51),worksRect(9.86,13.34,4.82,8.39)];
  for(const [i,b] of assets.entries()){
   assert(b.x0>.29&&b.z0>.29&&b.x1<W-.29&&b.z1<D-.29);
   for(const d of assets.slice(i+1))assert(!overlaps(b,d),[kind,b.kind,b.x,b.z,d.kind,d.x,d.z].join(' '));
   if(fixed.includes(b)){
    assert(B.bld.some(c=>Math.abs(c.x0-X-b.x0)<1e-6&&Math.abs(c.z1-Z-b.z1)<1e-6&&c.h>y&&Math.abs(c.y0-y)<1e-6));
   }
  }
  const solids=[...B.bld.filter(b=>b.y0<1.82&&b.h>.32),...assets.map(p=>worksRect(X+p.x0,X+p.x1,Z+p.z0,Z+p.z1))];
  const doors=ACCESS.grid.get(B.i*N+9);assert.equal(doors.length,5);
  for(const door of doors){
   assert(doorOverlap(door,0,{x:door.ox,z:door.oz},.36));
   for(let k=0;k<=40;k++){
    const p=doorwayPose(door,k/40);
    for(let j=-10;j<=10;j++){
     const x=p.x+Math.cos(p.yaw)*j*door.w/20,z=p.z-Math.sin(p.yaw)*j*door.w/20;
     assert(!solids.some(b=>pushOut({x,z},.033,b)),[kind,'door',k,j,x,z].join(' '));
    }
   }
   for(let k=-12;k<=32;k++){
    const p={x:door.ox-Math.sin(door.yaw)*k*.05,z:door.oz-Math.cos(door.yaw)*k*.05};
    assert(!doorOverlap(door,1,p,.4));assert(!solids.some(b=>pushOut({...p},.4,b)));
   }
   door.phase=door.target=1;
  }
  // Flood only the inside floor so an external detour cannot pass.
  const width=Math.ceil(W*5)+1,depth=Math.ceil(D*5)+1,grid=new Uint8Array(width*depth);
  for(const b of solids){
   const x0=Math.max(0,Math.floor(5*(b.x0-X-.45))),x1=Math.min(width-1,Math.ceil(5*(b.x1-X+.45)));
   const z0=Math.max(0,Math.floor(5*(b.z0-Z-.45))),z1=Math.min(depth-1,Math.ceil(5*(b.z1-Z+.45)));
   for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)if(pushOut(world(x*.2,z*.2),.45,b))grid[z*width+x]=1;
  }
  const index=(x,z)=>Math.round(x*5)+width*Math.round(z*5);
  for(let x=0;x<width;x++)grid[x]=grid[x+(depth-1)*width]=1;
  for(let z=0;z<depth;z++)grid[z*width]=grid[z*width+width-1]=1;
  const q=[index(diner?8.2:9.615,D-1)];
  assert.equal(grid[q[0]],0);grid[q[0]]=2;
  for(let i=0;i<q.length;i++)for(const d of [1,-1,width,-width]){
   const k=q[i]+d;if(grid[k]===0){grid[k]=2;q.push(k);}
  }
  for(const [x,z] of [[diner?30.05:22.435,D-1],diner?[1,27]:[31,19.89],[2.68,3.44],[11.6,9.24],
   [point.x,point.z],[sink.x,sink.z+1.1],[22.84,7.6],[15.4,6.36],[bar.x,bar.z-1.51],
   ...plan.doors.map(p=>[p.x,p.z-.87])])assert.equal(grid[index(x,z)],2,[kind,'route',x,z].join(' '));
  const c=world(point.x,point.z),lot=supplyAt(c.x,c.z),amount=diner?8:4;
  const move=(dt=0,pos=c)=>P.update(dt,pos);
  move();const root=site.root,d=root.userData,near=measure(root);
  // Inspect real transformed vertices. Nominal leg and cushion heights
  // alone would miss a pivot offset or a floating stool.
  function fittedBounds(name){
   const mesh=d.batches.find(b=>b.name===name&&b.parent===root),g=mesh.geometry;
   const out=[],m=new THREE.Matrix4(),v=new THREE.Vector3();
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);
    const box=new THREE.Box3(),p=g.attributes.position;
    for(let k=0;k<p.count;k++)box.expandByPoint(v.fromBufferAttribute(p,k).applyMatrix4(m));
    out.push(box);
   }
   return out;
  }
  const seats=fittedBounds('disc / wood'),pipes=fittedBounds('pipe / trim');
  const veneer=fittedBounds('seat / glaze'),chrome=fittedBounds('rod / trim'),ceramic=fittedBounds('disc / glaze');
  const close=(a,b)=>Math.abs(a-b)<.00001;
  function above(box,p){return box.min.x<p.x&&box.max.x>p.x&&box.min.z<p.z&&box.max.z>p.z;}
  for(const p of fixed){
   if(p.kind==='chair'){
    const legs=pipes.filter(b=>Math.abs(b.min.x-p.x)<.19&&Math.abs(b.min.z-p.z)<.20&&close(b.min.y,0));
    assert.equal(legs.length,4);
    assert(seats.some(b=>above(b,p)&&close(b.max.y,.479)));
   }else if(p.kind==='stool'){
    assert(chrome.some(b=>above(b,p)&&close(b.min.y,0)));
    assert(ceramic.some(b=>above(b,p)&&close(b.max.y,.75)));
   }else if(p.kind==='booth'){
    assert(veneer.some(b=>above(b,p)&&close(b.max.y,.46)));
    const table=loose.find(t=>t.kind==='diner-table'&&t.x===p.x&&Math.abs(t.z-p.z)<1);
    assert(close(Math.abs(table.z-p.z)-table.d/2-p.d/2,.0285));
   }
  }
  P.detail(root,0);const far=measure(root);

  assert(far.triangles<near.triangles*.7&&near.draws<42&&near.triangles<108000&&near.bytes<1800000);
  move();assert.equal(d.tier,2);
  const action=()=>worksAction(c);
  assert(action().label.endsWith('$'+amount));player.cash=0;action().fn();assert.equal(last,'Insufficient cash');
  assert.equal(worksAction(world(sink.x,sink.z+1.01)).label,'RUN BASIN TAP');
  assert(!worksAction(world(point.x,point.z-2.11)));
  player.cash=32;player.hp=70;lot.sector.power=false;move();action().fn();assert.equal(last,'Register offline');
  assert.equal(d.lamp.emissiveIntensity,0);assert.equal(player.cash,32);
  lot.sector.power=true;lot.pressure=0;move();
  if(!diner){action().fn();assert.equal(last,'Brewer needs water pressure');}
  lot.pressure=330;const before=PALM_CORNER.receipts.length;
  action().fn();action().fn();move(.72);
  assert.equal(player.cash,32-amount);assert.equal(player.hp,70);assert.equal(PALM_CORNER.receipts.length,before+1);
  assert(s.paid&&!s.ready&&d.tray.visible);
  if(!diner){
   assert(d.flow.visible);assert(Math.abs(d.flow.position.y+d.flow.scale.y/2-1.288)<1e-8);
   assert(Math.abs(d.flow.position.y-d.flow.scale.y/2-d.fill.position.y-1.089)<1e-8);
   lot.pressure=0;move(.51);assert.equal(s.elapsed,.72);assert(!d.flow.visible);
   lot.pressure=330;move();
   updateServiceGraph(.25);assert.equal(lot.draw,.05);assert.equal(lot.discharge,0);
  }
  lot.sector.power=false;move(.9);action().fn();assert.equal(s.elapsed,.72);
  move(.15,new V3(20,0,14));assert.equal(site.root,null);assert(!root.parent);
  lot.sector.power=true;move(.2);assert(site.root!==root);move(5);
  assert.equal(action().label,'COLLECT '+(diner?'BREAKFAST':'COFFEE'));
  if(diner)assert(Math.abs(site.root.userData.tray.position.z-station.z-.205)<1e-7);
  else assert(!site.root.userData.flow.visible);
  lot.sector.power=false;move();action().fn();action().fn();assert.equal(player.hp,diner?85:75);
  assert.equal(player.cash,32-amount);assert(!s.paid);lot.sector.power=true;
  action().fn();assert(!s.paid);move(.5);assert(action().label.startsWith('BUY'));
  assert.equal(PALM_CORNER.receipts.length,before+1);
  for(const hz of [24,30,60])for(const stall of [false,true]){
   const s=P.state();s.paid=true;
   const end=diner?5:3.6;let elapsed=0;
   for(let k=0;elapsed<end-.000001;k++){
    const dt=Math.min(end-elapsed,k===9&&stall?.22:1/hz);elapsed+=dt;
    P.advance(s,dt,kind,true,1);P.pose(site.root,s);
    assert(s.elapsed<=end&&Math.abs(s.elapsed-elapsed)<1e-7);
    const tray=site.root.userData.tray;
    assert(Number.isFinite(tray.position.z));
    if(diner){
     assert(tray.position.z-.253>station.z-.301);
     assert(tray.position.z+.253<station.z+.49);
     assert(close(tray.position.y,1.089));
    }else if(s.ready){
     const volume=Math.PI*.032**2*(site.root.userData.fill.position.y-.011);
     assert(Math.abs(1e6*volume-180)<.3);
    }
   }
   assert(s.ready);
  }
  const tour=P.layouts[kind],study=tour.build();
  assert.equal(study.userData.models.length,loose.length);P.setPower(study,false);tour.advance(study,.1,3);
  assert.equal(study.userData.demo.elapsed,0);P.setPower(study,true);tour.advance(study,.1,3);
  assert.equal(study.userData.demo.elapsed,.1);
  console.log(kind,fixed.length,'fitted,',loose.length,'retail, five clear swings, routes, stalled/24/30/60 Hz, power and collection OK.',{near,far});
 }
`);
for(const s of ['24-Hour Diner','The Coast Chronicle','Coffee','$4','$8'])assert(printed.has(s));
