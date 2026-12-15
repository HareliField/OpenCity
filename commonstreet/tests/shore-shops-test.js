// Two walkup ground floors, their actual doors and action resolver. No
// renderer, global city population or sound context. See the Workshop for
// the corresponding west views and close-ups of the stock and mechanisms.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js'),read=name=>fs.readFileSync(path.join(__dirname,'..','js',name+'.js'),'utf8');
const noop=()=>{},printed=new Set(),document={createElement:()=>({getContext:()=>({
 fillRect:noop,stroke:noop,save:noop,restore:noop,beginPath:noop,rect:noop,translate:noop,clip:noop,
 lineTo:noop,rotate:noop,ellipse:noop,fill:noop,fillText:s=>printed.add(s)
})})};
function check(review){
const location={hostname:'127.0.0.1',search:review?'?vinyl=review':''};
const ctx=vm.createContext({THREE,console,assert,document,noop,location,URLSearchParams,review});
const run=src=>vm.runInContext(src,ctx);
const region=(name,from,to)=>{const src=read(name);run(src.slice(src.indexOf(from),src.indexOf(to)));};
run(`
 const V3=THREE.Vector3,clamp=THREE.MathUtils.clamp,scene=new THREE.Scene(),QUALITY={level:0};
 const ROAD_SECTIONS={local:{parking:1}},W=1024,CELL=64,N=16,SW=4,STATIC=[],PALMS=[],blocks=[];
 const groundY=()=>.17,traceCove=()=>1,weatherCeilings=[],STREET={materials:{}};
 const plainBox=noop,facadePlane=noop,addGeo=noop,detailFallback=noop;
 const placed=[],placeScenery=id=>placed.push(id);
 const player={cash:0,hp:87},time=12,toast=s=>last=s,cityPowerAt=()=>power;
 const master={gain:{value:0}},beep=()=>heard++;
 let last,power=true,heard=0;
`);
region('world','const SIDEANG=','const PASTEL=');
region('game','function pushOut(','function indexStatic(');
region('game','function traceBox(','const los=');
for(const f of ['buildings/access','buildings/interiors','buildings/shop-architecture','buildings/retail-fixtures',
 'buildings/room-furniture','scenery/street-furniture','city-works','places/vinyl-lift','places/shore-shops','places/palm-corner'])run(read(f));
run(`
 PALM_CORNER.materials={walls:[]};cornerPanel=noop;worksBeam=noop;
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
   assert(g.index.array.every(j=>j<g.attributes.position.count));
   if(m.isInstancedMesh){
    const uv=g.attributes.printArea;
    assert.equal(uv.count,m.count);
    assert(uv.array.every(v=>v>=0&&v<=1));
    const shader={...THREE.ShaderLib.standard,uniforms:{}};
    m.material.onBeforeCompile(shader);
    assert(shader.vertexShader.includes('attribute vec4 printArea'));
   }
  });
  return {triangles,draws,bytes};
 }
 // A full canopy on each public flank previously passed through the trunk
 // at 1.02 m. Check both sides using real weather cover geometry.
 for(const key of ['15,9','9,9']){
  const spec=CITY_WALKUPS[key],east=spec.flank==='E';
  const r=worksRect(0,38,0,36),b={i:1,j:1,bld:[]},n=weatherCeilings.length;
  cornerWall(b,r,spec.flank,.17,4.09,0,spec);
  const shade=weatherCeilings.at(-1);
  assert(weatherCeilings.length>n);
  assert(Math.abs((east?shade.x1-r.x1:r.x0-shade.x0)-.56)<1e-7);
  assert(east?shade.x1<r.x1+.6:shade.x0>r.x0-.6);
 }
 for(const vinyl of [false,true]){
  const id=vinyl?'vinyl':'seabreeze',S=ShoreShops,spec=CITY_WALKUPS[vinyl?'15,10':'15,9'];
  const j=vinyl?10:9,B={i:15,j,bld:[],residual:STATIC};blocks[15*N+j]=B;
  const x=972.5,z=vinyl?654:590,y=.17,r=worksRect(x,x+38.25,z,z+36);
  const f=lotFace(r,spec.front),lit=shopLightingRoom(f.matrix,-f.width/2,f.width/2,16,y,3.92);
  for(const side of ['S','N','W','E'])cornerWall(B,r,side,y,4.09,0,spec);
  const doors=ACCESS.grid.get(15*N+j);assert.equal(doors.length,3);
  const plan=S.layout(vinyl),solids=[...plan.fixed,...plan.loose];
  const tables=plan.fixed.filter(b=>b.kind==='pressings');
  assert.equal(tables.length,review&&vinyl?3:0);
  const start=STATIC.length;
  furnishCornerShop(B,r,y,spec,lit);
  assert.equal(STATIC.length-start,plan.fixed.length+1); // retained outdoor newspaper vendor
  assert.equal(placed.at(-1),'corner-news-vendor');
  // No floorplate intrusion into the stair flights or lift including the
  // landing call button. All obstructions have distinct, non-overlapping footprints.
  const obstacles=[...solids,worksRect(1.25,7.52,4.35,12.51),worksRect(9.86,13.34,4.82,8.39)];
  for(const [i,b] of obstacles.entries()){
   assert(b.x0>.29&&b.z0>.29&&b.x1<37.96&&b.z1<35.71);
   for(const d of obstacles.slice(i+1)){
    assert(b.x1<=d.x0||b.x0>=d.x1||b.z1<=d.z0||b.z0>=d.z1,[id,b.kind,b.x,b.z,d.kind,d.x,d.z].join(' '));
   }
  }
  for(const door of doors){
   assert(doorOverlap(door,0,{x:door.ox,z:door.oz},.36));
   for(let step=0;step<=25;step++){
    const p=doorwayPose(door,step/25);
    for(let i=-10;i<=10;i++){
     const u=p.x+Math.cos(p.yaw)*i*door.w/20-x,v=p.z-Math.sin(p.yaw)*i*door.w/20-z;
     assert(!solids.some(b=>pushOut({x:u,z:v},.039,b)));
    }
   }
   for(let m=-1;m<=2;m+=.025){
    const p={x:door.ox-Math.sin(door.yaw)*m,z:door.oz-Math.cos(door.yaw)*m};
    assert(!doorOverlap(door,1,p,.36));
    assert(!B.bld.some(b=>b.h>.33&&b.y0<1.82&&pushOut({...p},.36,b)));
   }
  }
  // Flood an 0.90 m wide walking envelope from the inside of the west door.
  // Include the movable bays at their original positions.
  const w=154,h=145,free=new Uint8Array(w*h),q=[84*w+8];
  for(let k=3;k<w-4;k++)for(let l=3;l<h-3;l++){
   if(!obstacles.some(b=>pushOut({x:k/4,z:l/4},.45,b)))free[l*w+k]=1;
  }
  for(let i=0;i<q.length;i++)for(const d of [1,-1,w,-w]){
   const n=q[i]+d;if(free[n]===1){free[n]=2;q.push(n);}
  }
  for(const [u,v] of [[8.25,vinyl?2:34],[30,vinyl?2:34],[2.75,3.5],[12.87,9],
   [34.5,vinyl?8.75:27.25],[34.5,vinyl?11:25],[5,vinyl?25:21]]){
   assert.equal(free[Math.round(v*4)*w+Math.round(u*4)],2,[id,u,v].join(' '));
  }
  for(const row of tables){
   // Both faces must have a route from the west entrance and clearance
   // for a visitor browsing the end or middle bay.
   for(const s of [-1,1])for(const i of [-1,0,1]){
    const u=row.x+s*1.17*Math.sin(row.yaw)+i*1.08*Math.cos(row.yaw);
    const v=row.z+s*1.17*Math.cos(row.yaw)-i*1.08*Math.sin(row.yaw);
    assert.equal(free[Math.round(v*4)*w+Math.round(u*4)],2,[row.x,row.z,u,v].join(' '));
   }
   assert(row.h<=1.1);
  }
  const pos=new V3(x+5,y,z+25.06);
  const move=(p=pos,dt=.05)=>S.update(dt,p);
  move();
  const root=scene.getObjectByName(spec.shop),d=root.userData,stats=measure(root);
  function supportedRegister(tier){
   const casing=root.getObjectByName('keybed/print/0'),caps=root.getObjectByName('keycap/print/1');
   if(!review){assert(!casing&&!caps);return;}
   assert(casing.visible&&casing.count===3&&caps.count===8);
   assert.equal(caps.visible,tier>0);
   // Test actual corners in the installed till frame, including both
   // opposed rotations and the shelf the clerk reaches over.
   const frame=plan.fixed.find(row=>row.kind==='till');
   const inverse=new THREE.Matrix4().makeRotationY(frame.yaw).setPosition(frame.x,0,frame.z).invert();
   const mat=new THREE.Matrix4();
   function vertices(mesh,i){
    mesh.getMatrixAt(i,mat);mat.premultiply(inverse);
    const pos=mesh.geometry.getAttribute('position'),points=[];
    for(let k=0;k<pos.count;k++)points.push(new V3().fromBufferAttribute(pos,k).applyMatrix4(mat));
    return points;
   }
   for(let j=0;j<casing.count;j++)for(const v of vertices(casing,j)){
    assert(v.y>=1.024-1e-6&&Math.abs(v.x)<.201&&v.z>-.1185&&v.z<.1825);
    assert(v.z<.0465&&v.y<1.135,'clear of the post foot and display');
   }
   // Derive the true load plane from the emitted graphics geometry.
   const bed=vertices(casing,0),top=bed.filter(p=>p.y>1.025);
   const normal=new V3(0,1,0),plane=new THREE.Plane();
   const max=new V3(-Infinity,-Infinity,-Infinity),min=new V3(Infinity,Infinity,Infinity);
   for(const v of top){max.max(v);min.min(v);}
   const a=top.find(v=>v.x===min.x&&v.z===min.z);
   const b=top.find(v=>v.x===max.x&&v.z===min.z);
   const c=top.find(v=>v.x===min.x&&v.z===max.z);
   plane.setFromCoplanarPoints(a,b,c);if(plane.normal.y<0)plane.negate();
   assert(plane.normal.dot(normal)>.95&&plane.normal.z<-.2);
   const boxes=[];
   for(let i=0;i<caps.count;i++){
    const points=vertices(caps,i),feet=points.filter(v=>Math.abs(plane.distanceToPoint(v))<.000005);
    assert.equal(new Set(feet.map(v=>[v.x,v.y,v.z].join(','))).size,4,'four seating corners per key');
    for(const v of points)assert(v.x>min.x&&v.x<max.x&&v.z>min.z&&v.z<max.z&&
     plane.distanceToPoint(v)>-.000005&&v.y<1.135,'unsupported or intersecting key');
    const box=new THREE.Box3().setFromPoints(points);
    for(const other of boxes)assert(!box.intersectsBox(other),'two caps overlap');
    boxes.push(box);
   }
  }
  supportedRegister(2);
  if(vinyl){
   const leads=root.getObjectByName('lead/print/2');
   assert.equal(leads?.count??0,review?3:0);
   assert.equal(d.stock.sleeves,review?742:700);
   // Walk from the west entrance past the browsing islands, then turn
   // south off the northern entrance aisle to the register and Ivy's stop.
   const waypoints=[[1.2,21],[2.1,21.38],[30.15,21.38],[30.15,1.9],
    [30.15,7.46],[34.56,7.46],[34.56,8.7],[33.24,8.18]];
   for(let i=1;i<waypoints.length;i++){
    const [a,b]=waypoints[i-1],[c,e]=waypoints[i];
    const steps=Math.ceil(Math.hypot(c-a,e-b)/.04);
    for(let j=0;j<=steps;j++){
     const p={x:a+(c-a)*j/steps,z:b+(e-b)*j/steps};
     assert(!obstacles.some(o=>pushOut({...p},.45,o)),JSON.stringify(p));
    }
   }
   if(leads){
    const rail=plan.fixed.find(b=>b.kind==='rail');
    assert(Math.abs(rail.x1-9.86)<1e-6&&rail.z0>4.82&&rail.z1<8.3);
    const finish=root.getObjectByName('Tessellated stone');
    const ray=new THREE.Raycaster(new V3(x+11.6,y+1,z+6.65),new V3(0,-1,0));
    finish.updateWorldMatrix(true,false);
    assert(!ray.intersectObject(finish).length,'floor finish fills lift aperture');
    ray.ray.origin.z=z+8.54;
    assert(ray.intersectObject(finish).length);
    // Check actual vertices, including the widest coil, against the swept
    // platter radius and the rear edge of the desk. Both ends are captured.
    const m=new THREE.Matrix4(),p=new V3(),attr=leads.geometry.attributes.position;
    for(let i=0;i<leads.count;i++){
     leads.getMatrixAt(i,m);
     let bottom=Infinity,top=-Infinity;
     for(let j=0;j<attr.count;j++){
      p.fromBufferAttribute(attr,j).applyMatrix4(m);
      bottom=Math.min(bottom,p.y);top=Math.max(top,p.y);
      assert(p.z<26.389&&p.z>26.15&&Math.hypot(p.x-4.964,p.z-25.878)>.18);
     }
     assert(bottom>.88&&bottom<.907&&top>1.499&&top<1.515);
    }
    // Each trestle touches the floor, and each top seats a divider at
    // the recorded collision height. Check the rendered instance transforms.
    const feet=root.getObjectByName('box/metal/1'),cards=root.getObjectByName('box/print/1');
    let jackets=0,mailers=0;
    const poses=new Set(),size=new V3(),low=[];
    for(let j=0;j<cards.count;j++){
     cards.getMatrixAt(j,m);size.setFromMatrixScale(m);p.setFromMatrixPosition(m);
     if(Math.abs(size.x-.315)<1e-6&&Math.abs(size.z-.005)<1e-6){
      const row=plan.fixed.find(b=>b.kind==='records'&&p.x>=b.x0&&p.x<=b.x1&&p.z>=b.z0&&p.z<=b.z1);
      assert(row);
      const lean=Math.acos(m.elements[5]/.315);
      poses.add(lean.toFixed(2));
      assert(Math.abs(p.y-(.1575*Math.cos(lean)+.0025*Math.sin(lean))-.812)<1e-6);
      const depth=Math.abs((p.x-row.x)*Math.sin(row.yaw)+(p.z-row.z)*Math.cos(row.yaw));
      assert(depth+.1575*Math.sin(lean)+.0025*Math.cos(lean)<.436);
      jackets++;
     }
     if(Math.abs(size.x-.338)<1e-6&&Math.abs(size.y-.0009)<1e-6){
      const u=plan.till.x-p.x,v=plan.till.z-p.z;
      assert(u-.169>.85&&Math.abs(v)+size.z/2<.456);
      low.push(p.y-size.y/2);
      mailers++;
     }
    }
    assert.equal(jackets,18*plan.fixed.filter(b=>b.kind==='records').length);
    assert(poses.size>=16);
    assert.equal(root.getObjectByName('stack/print/1').count,2*jackets);
    assert.equal(mailers,16);
    assert(Math.abs(Math.min(...low)-.95)<1e-6);
    assert.equal(root.getObjectByName('feed/print/2').count,2);
    for(const row of tables)for(const parts of [feet,cards]){
     let matches=0;
     for(let i=0;i<parts.count;i++){
      parts.getMatrixAt(i,m);p.setFromMatrixPosition(m);
      if(p.x<row.x0||p.x>row.x1||p.z<row.z0||p.z>row.z1)continue;
      if(parts===feet&&Math.abs(p.y-.5*m.elements[5])<1e-6)matches++;
      if(parts===cards&&Math.abs(p.y+.5*m.elements[5]-row.h)<1e-6)matches++;
     }
     assert.equal(matches,parts===feet?4:6);
    }
   }
  }
  assert(stats.triangles<96000&&stats.draws<45&&stats.bytes<2500000);
  assert(vinyl?d.stock.sleeves>=600:d.stock.fruit>=260&&d.stock.products>2500&&d.stock.bottles>=150);
  const panel=worksAction({x:x+34.56,y,z:z+(vinyl?8.7:27.3)}),amount=vinyl?14:5;
  assert(panel.label.endsWith('$'+amount));
  const previous=PALM_CORNER.receipts.length;
  player.cash=0;panel.fn();assert.equal(last,'Insufficient cash');
  player.cash=24;power=false;move();panel.fn();
  assert(!d.powered&&d.lens.emissiveIntensity===0);supportedRegister(2);
  if(review){
   assert(!d.readout.visible);
   move(new V3(x-60,y,z+16));assert(!d.readout.visible);
   move();assert(!d.readout.visible);
  }
  assert.equal(last,'Register offline');assert.equal(PALM_CORNER.receipts.length,previous);
  power=true;move();panel.fn();assert.equal(player.cash,24-amount);
  if(review)assert(d.readout.visible);
  assert.equal(PALM_CORNER.receipts.length,previous+1);assert.equal(player.hp,95);
  if(vinyl){
   const deck=d.deck;
   function contact(){
    const tip=deck.tip.getWorldPosition(new V3()),wheel=deck.wheel.getWorldPosition(new V3());
    const r=Math.hypot(tip.x-wheel.x,tip.z-wheel.z),lift=tip.y-wheel.y-.027;
    assert(lift>=-1e-6&&lift<.017);
    if(deck.playing&&deck.elapsed>.61){
     assert(Math.abs(lift)<1e-6);
     assert(Math.abs(r-(.144-.078*(deck.elapsed-.61)/11.39))<1e-6);
    }
    return {r,lift};
   }
   assert(contact().r>.16);
   for(const hz of [24,30,60]){
    assert.equal(worksAction(pos).label,'SAMPLE LP');worksAction(pos).fn();
    assert.equal(worksAction(pos).label,'STOP LP');
    for(let k=0;k<hz*3;k++){
     move(pos,k===5?.22:1/hz);
     assert(Number.isFinite(deck.wheel.rotation.y)&&deck.speed<=Math.PI*10/9);
     assert(deck.arm.rotation.y<=0&&deck.arm.rotation.y>-.69);contact();
    }
    assert(Math.abs(deck.speed-Math.PI*10/9)<.001);
    power=false;move();worksAction(pos).fn();assert.equal(last,'Turntable offline');
    assert(!deck.playing);
    const cut=contact();
    for(let i=0;i<hz*3;i++){
     move(pos,1/hz);const p=contact();
     if(p.r>cut.r+.001)assert(p.lift>.014);
    }
    assert(deck.speed<.001&&Math.abs(deck.arm.rotation.y)<.001);
    power=true;move();assert(!deck.playing);
   }
   assert.equal(heard,0);master.gain.value=.55;worksAction(pos).fn();
   if(review){
    const shader={...THREE.ShaderLib.standard,uniforms:{}};
    deck.wheel.getObjectByName('Salt & Brass').material.onBeforeCompile(shader);
    assert(shader.fragmentShader.includes('fwidth(radiusLP)'));
    assert(shader.vertexShader.includes('disc=position.xz;'));
    move(pos,.609);assert(heard===0&&contact().lift>0&&deck.cue.rotation.x>0);
    move(pos,.001);assert(heard===2&&Math.abs(contact().lift)<1e-6);
    const label=deck.wheel.getObjectByName('Side A'),before=label.getWorldPosition(new V3());
    for(let k=0;k<54;k++)move(pos,1/30);
    assert(label.getWorldPosition(new V3()).distanceTo(before)<1e-6);
    worksAction(pos).fn();move(pos,.025);
    assert(!deck.playing&&contact().lift>0);
    worksAction(pos).fn();assert.equal(last,'Pickup returning');
    move(pos,1);worksAction(pos).fn();assert(deck.playing);
    move(new V3(x+17,y,z+13));assert(!deck.playing);
    move(pos,1);worksAction(pos).fn();assert(deck.playing);
   }
   for(let i=0;i<13*30;i++){move(pos,1/30);contact();}
   assert(heard>30&&!deck.playing);
  }
  move(new V3(x-28,y,z+16));const mid=measure(root);supportedRegister(1);
  move(new V3(x-60,y,z+16));const far=measure(root);supportedRegister(0);
  assert(stats.triangles>mid.triangles&&mid.triangles>far.triangles&&far.triangles>0);
  const before=STATIC.length;move(new V3(10,y,10));assert(!root.parent);
  move();assert.equal(before,STATIC.length);
  assert.deepEqual(measure(scene.getObjectByName(spec.shop)),stats);
  move(new V3(10,y,10));
  const show=S.layouts[id].build(),workshop=measure(show);
  assert.deepEqual(show.userData.stock,d.stock);
  assert(workshop.triangles<115000&&workshop.draws<55);
  console.log(spec.shop,stats,'mid/far',mid.triangles,far.triangles,'Workshop',workshop,'stock',d.stock);
 }
 assert.deepEqual(placed,['corner-news-vendor','corner-news-vendor']);
`);
for(const s of ['SEABREEZE MARKET','COASTAL VINYL','Salt & Brass','CIDER','ORANGES','CARROTS','FOLK'])assert(printed.has(s));
}
check(false);
check(true);
