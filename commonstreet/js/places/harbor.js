/* A small boat harbor at the southern end of the boardwalk. */
const HARBOR={
 name:'South Shore Harbor',
 centerZ:971,
 basin:{x0:W+HALF+6,x1:4096,z0:880,z1:4096,bed:-2.42},
 yard:{x0:W-122,x1:W+HALF+6,z0:W+HALF,z1:W+HALF+182,streets:[W-CELL,W],cross:[W+CELL,W+2*CELL,W+HALF+170],buildings:[]},
 approach:{x0:W+HALF+6,x1:W+53,z0:965,z1:977,y:.25},
 quay:{x0:W+53,x1:W+63,z0:945,z1:998,y:.25},
 docks:[
  {x0:W+63,x1:W+92,z0:951,z1:955,y:.25},
  {x0:W+63,x1:W+99,z0:969,z1:973,y:.25},
  {x0:W+63,x1:W+88,z0:986,z1:990,y:.25}
 ],
 breakwater:[[W+59,999],[W+96,999],[W+115,993]],
 boats:[
  {dock:0,side:1,x:W+77,length:12.6,beam:3.45,type:'fishing',color:0x1e465f},
  {dock:1,side:-1,x:W+87,length:8.2,beam:2.64,type:'launch',color:0xcc963e},
  {dock:1,side:1,x:W+86,length:10.5,beam:2.9,type:'sail',color:0x305f64},
  {dock:2,side:-1,x:W+76,length:10.1,beam:3.05,type:'work',color:0x9a4234}
 ]
};

// Translate the full fixed installation together. The four boats use
// their own dock edges, both visually and in the kinematic hull solver.
if(globalThis.CompactCity){
 const shift=W-1024;
 HARBOR.centerZ+=shift;
 HARBOR.basin.z0+=shift;
 for(const deck of [HARBOR.approach,HARBOR.quay,...HARBOR.docks]){
  deck.z0+=shift;deck.z1+=shift;
 }
 for(const point of HARBOR.breakwater)point[1]+=shift;
}

function inDockYard(x,z,r=0){
 const h=HARBOR.yard;return z>=h.z0&&x>=h.x0-r&&x<=h.x1+r;
}
function dockYardGateAt(x,r=0){return HARBOR.yard.streets.some(g=>Math.abs(x-g)<10.52-r);}

function harborWalkingLimit(z){
 const {basin,quay,docks}=HARBOR;
 if(z<basin.z0)return null;
 if(z<quay.z0||z>quay.z1)return basin.x0;
 return docks.find(d=>z>=d.z0&&z<=d.z1)?.x1??quay.x1;
}

function buildDockSeawall(){
 const {basin,approach}=HARBOR,x=basin.x0,z0=basin.z0,z1=W+HALF;
 const paving=STREET.materials.wornSlab,stone=pierPileMaterial();
 const promenade={x0:W+HALF+.5,x1:x,z0,z1,y:.25};
 STREET.steps.push(promenade);
 for(let z=z0;z<z1;z+=3.9){
  const end=Math.min(z+3.9,z1);
  plainBox(paving,promenade.x0,x-.32,.013,.25,z+.007,end-.007,{uvm:2.12});
  plainBox(stone,x-.32,x+.025,basin.bed,.249,z+.004,end-.004,{uvm:2.31});
 }
 STATIC.push({x0:x-.32,x1:x+.025,z0,z1,y0:basin.bed,h:.25,walkIgnore:true});
 plainBox(stone,x,W+64,basin.bed,.17,z0-.36,z0,{uvm:2.31});
 STATIC.push({x0:x,x1:W+64,z0:z0-.36,z1:z0,y0:basin.bed,h:.17,walkIgnore:true});
 STREET.steps.push({x0:x,x1:W+64,z0:z0-.36,z1:z0,y:.17});
 const guard=(x0,z0,x1,z1,y)=>{
  const count=Math.ceil(Math.hypot(x1-x0,z1-z0)/2.66);
  for(const height of [.47,.98]){
   worksBeam(MAT.metal,[x0,y+height,z0],[x1,y+height,z1],.022);
   STATIC.push({x0:Math.min(x0,x1)-.022,x1:Math.max(x0,x1)+.022,z0:Math.min(z0,z1)-.022,z1:Math.max(z0,z1)+.022,y0:y+height-.022,h:y+height+.022});
  }
  for(let i=0;i<=count;i++){
   const px=lerp(x0,x1,i/count),pz=lerp(z0,z1,i/count);
   cyl(MAT.metal,px,y,pz,.032,.035,1.02,10);
   plainBox(MAT.darkMetal,px-.068,px+.068,y,y+.018,pz-.068,pz+.068);
   STATIC.push({x0:px-.035,x1:px+.035,z0:pz-.035,z1:pz+.035,y0:y,h:y+1.02,radius:.035});
  }
 };
 guard(x+.06,z0-.18,W+63.9,z0-.18,.17);
 for(const z of [approach.z0+.068,approach.z1-.068])guard(x+.09,z,approach.x1-.068,z,.25);
 for(const [a,b] of [[HARBOR.quay.z0,approach.z0],[approach.z1,HARBOR.quay.z1]])
  guard(HARBOR.quay.x0+.068,a,HARBOR.quay.x0+.068,b,HARBOR.quay.y);
 // Toe protection projects from the base of the wall into the basin.
 for(let z=z0+.5;z<z1;z+=1.26){
  if(z>approach.z0-.7&&z<approach.z1+.7)continue;
  for(const line of [0,1,2]){
   const phase=z*2.49+line*1.81,w=.58+.14*Math.cos(phase),rise=.46+.14*Math.sin(phase*.67);
   const px=x+.32+line*.55,pz=z+.37*Math.sin(phase+line),py=-.27-.30*line+.09*Math.cos(phase);
   const rock=new THREE.IcosahedronGeometry(1,0);
   rock.scale(w,rise,.86+.16*Math.sin(phase));rock.rotateY(phase);rock.translate(px,py,pz);
   registerQuayRock(rock);addGeo(stone,rock,true);
  }
 }
}

function registerQuayRock(geometry){
 const p=geometry.attributes.position,verts=[],keys=new Map(),hull=[],planes=[];
 geometry.computeBoundingBox();
 const {min,max}=geometry.boundingBox,center=geometry.boundingBox.getCenter(new V3());
 for(let i=0;i<p.count;i+=3){
  const face=[];
  for(let j=i;j<i+3;j++){
   const v=new V3().fromBufferAttribute(p,j),key=v.toArray().join(',');
   if(!keys.has(key)){keys.set(key,verts.length);verts.push(v);}
   face.push(keys.get(key));
  }
  const plane=new THREE.Plane().setFromCoplanarPoints(...face.map(k=>verts[k]));
  if(plane.distanceToPoint(center)>0){face.reverse();plane.negate();}
  hull.push(face);planes.push(plane);
 }
 STATIC.push({x0:min.x,x1:max.x,z0:min.z,z1:max.z,y0:min.y,h:max.y,walkIgnore:true,convex:{verts,hull,planes,center}});
}

function buildHarbor(){
 const {approach,quay,docks,boats}=HARBOR;
 buildDockSeawall();
 const trial=globalThis.QuayReview;
 trial?.begin();
 for(const [i,d] of [approach,quay,...docks].entries()){
  STREET.steps.push(d);
  plainBox(i===0?MAT.stone:MAT.planks,d.x0,d.x1,.03,i===0?d.y:d.y-.009,d.z0,d.z1,{uvm:1.45,shadow:false});
  if(i>0)registerDeckBoards(d,i===1);
 }
 plainBox(MAT.column,quay.x1-.86,quay.x1,-1.25,quay.y-.045,quay.z0,quay.z1,{uvm:1.9});

 // Narrow timber edging reads as a toe rail and keeps the playable deck clear of the water.
 function edge(x0,x1,z0,z1){
  if(trial)trial.edge(x0,x1,z0,z1);
  else plainBox(MAT.wood,x0,x1,quay.y,.46,z0,z1,{uvm:1.2});
  STATIC.push({x0,x1,z0,z1,y0:quay.y,h:.46});
 }
 const ends=[quay.z0,...docks.flatMap(d=>[d.z0,d.z1]),quay.z1];
 for(let i=0;i<ends.length;i+=2)edge(quay.x1-.12,quay.x1,ends[i],ends[i+1]);
 for(const z of [quay.z0,quay.z1-.12])edge(quay.x0,quay.x1,z,z+.12);

 for(const [i,dock] of docks.entries()){
  const {x0,x1,z0,z1}=dock;
  edge(x0,x1,z0,z0+.12);
  edge(x0,x1,z1-.12,z1);
  edge(x1-.12,x1,z0,z1);
  if(trial)trial.piles(dock);
  else for(let x=x0+2;x<x1;x+=6.5)for(const z of [z0+.14,z1-.14]){
   cyl(MAT.wood,x,-1.05,z,.13,.16,1.74,8);
  }
  const stripe=i%2===0?MAT.whiteMetal:MAT.trim;
  for(const z of [z0+.36,z1-.36]){
   STATIC.push({x0:x1-.49,x1:x1-.27,z0:z-.11,z1:z+.11,y0:dock.y,h:dock.y+.52,radius:.11});
   cyl(MAT.darkMetal,x1-.38,dock.y,z,.065,.11,.52,8);
   cyl(stripe,x1-.38,dock.y+.43,z,.069,.07,.08,8);
  }
 }

 for(const z of [HARBOR.centerZ-22,HARBOR.centerZ-8,HARBOR.centerZ+10,HARBOR.centerZ+23]){
  STATIC.push({x0:quay.x1-.91,x1:quay.x1-.65,z0:z-.13,z1:z+.13,y0:.25,h:3.22,radius:.13});
  cyl(MAT.darkMetal,quay.x1-.78,.25,z,.075,.13,2.92,8);
  cyl(MAT.trim,quay.x1-.78,3.09,z,.16,.11,.13,8);
 }
 for(const z of [approach.z0+.95,approach.z1-.95]){
  for(const x of [approach.x0+1.4,approach.x0+4.3]){
   cyl(MAT.darkMetal,x,.25,z,.067,.095,.83,8);
   STATIC.push({x0:x-.095,x1:x+.095,z0:z-.095,z1:z+.095,h:1.08,radius:.09});
  }
 }
 const sign=atlasSlot((g,w,h)=>{
  g.fillStyle='#244d50';
  g.fillRect(0,0,w,h);
  g.strokeStyle='#c7d2bc';
  g.lineWidth=3;
  g.strokeRect(10,10,w-20,h-20);
  g.fillStyle='#f7efd5';
  g.font='700 38px Inter, Arial, sans-serif';
  g.textAlign='center';
  g.textBaseline='middle';
  g.fillText(HARBOR.name.toUpperCase(),w/2,48,w-38);
  g.font='600 25px Inter, Arial, sans-serif';
  g.fillText(globalThis.CoastTransit?'HARBOR LOOP   ·   MIDDLE DOCK':'PRIVATE MOORAGE',w/2,89,w-38);
 });
 const sx=approach.x0+1.45,sz=approach.z0+1.75;
 for(const z of [sz-1.04,sz+1.04]){
  cyl(MAT.wood,sx,.25,z,.065,.08,2.08,8);
  STATIC.push({x0:sx-.08,x1:sx+.08,z0:z-.08,z1:z+.08,h:2.33,radius:.08});
 }
 signQuad(sign,sx-.082,2.03,sz,2.65,.65,-Math.PI/2,false);

 // A returned ferry canteen bottle on the dry side of the quay toe rail.
 // It stays a single free body from pickup through a drop into the basin.
 if(globalThis.Soundings){
  const x=quay.x1-.24,y=quay.y+.001,z=HARBOR.centerZ-10.2,yaw=-Math.PI*.56;
  const bottle=Soundings.build();
  bottle.position.set(x,y,z);bottle.rotation.y=yaw;scene.add(bottle);
  registerLooseFixture(bottle,'sealed-bottle',x,y,z,yaw,Soundings.size,Soundings.mass);
 }
 buildHarborBreakwater();
 if(trial)trial.finish();
 else for(const boat of boats)buildMooredBoat(boat,docks[boat.dock]);
}

function buildHarborBreakwater(){
 const line=HARBOR.breakwater;
 for(let i=1;i<line.length;i++){
  const [ax,az]=line[i-1],[bx,bz]=line[i];
  const count=Math.ceil(Math.hypot(bx-ax,bz-az)/1.68);
  for(let n=0;n<count;n++)for(const side of [-1,1]){
   const t=(n+.38+.16*side)/count,phase=n*2.41+i*3.27+side;
   const rock=new THREE.IcosahedronGeometry(1,1);
   rock.scale(1.24+.32*Math.sin(phase),.56+.17*Math.cos(phase),1.02+.17*Math.sin(phase*2));
   rock.rotateY(phase);
   rock.translate(lerp(ax,bx,t),.02+.13*Math.sin(phase),lerp(az,bz,t)+side*.87);
   addGeo(n%4===0?MAT.column:MAT.stone,rock,true);
  }
 }
}

function buildMooredBoat(boat,dock){
 const {x,beam,length,type,color,side}=boat;
 const edgeZ=side<0?dock.z0:dock.z1;
 const z=edgeZ+side*(beam*.5+.52);
 const frame=new THREE.Matrix4().makeRotationY(Math.PI/2);
 frame.setPosition(x,0,z);
 const hullMat=new THREE.MeshStandardMaterial({color:lin(color),roughness:.58,side:THREE.DoubleSide});
 const deckMat=new THREE.MeshStandardMaterial({color:lin(0xd1c8b4),roughness:.9,side:THREE.DoubleSide});
 const stripeMat=new THREE.MeshStandardMaterial({color:lin(0xe9e6d9),roughness:.63,side:THREE.DoubleSide});
 const outline=[
  [-.35,-.5],[.35,-.5],[.48,-.35],[.49,.01],[.38,.27],[.17,.44],
  [0,.51],[-.17,.44],[-.38,.27],[-.49,.01],[-.48,-.35]
 ];
 const ring=(width,long,y)=>outline.map(([u,v])=>[u*beam*width,y+.16*Math.max(0,v*2),v*length*long]);
 const keel=ring(.38,.83,-1.02),chine=ring(.8,.95,-.56);
 const sheer=ring(1,1,.36),rim=ring(.985,1,.5);
 const q=outline.length;

 function shell(a,b,mat){
  const verts=[],indices=[];
  for(let i=0;i<q;i++){
   const n=(i+1)%q,index=verts.length/3;
   verts.push(...a[i],...a[n],...b[i],...b[n]);
   indices.push(index,index+1,index+2,index+1,index+3,index+2);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.applyMatrix4(frame);
  addGeo(mat,geo,true);
 }
 shell(keel,chine,hullMat);
 shell(chine,sheer,hullMat);
 shell(sheer,rim,stripeMat);
 const deck=new THREE.BufferGeometry(),faces=[];
 for(let i=0;i<q;i++)faces.push(q,(i+1)%q,i);
 deck.setAttribute('position',new THREE.Float32BufferAttribute([...rim.flat(),0,.5,0],3));
 deck.setIndex(faces);
 deck.computeVertexNormals();
 deck.applyMatrix4(frame);
 addGeo(deckMat,deck,true);
 const box=(mat,x0,x1,y0,y1,z0,z1)=>plainBox(mat,x0,x1,y0,y1,z0,z1,{M:frame,uvm:1.8});

 if(type==='fishing'||type==='work'){
  const w=beam*.33,c0=-length*.08,c1=length*.2,roof=type==='fishing'?2.57:2.23;
  box(MAT.whiteMetal,-w,w,.5,roof,c0,c1);
  box(MAT.glassDark,-w+.12,w-.12,roof-.75,roof-.19,c1-.01,c1+.04);
  for(const s of [-1,1]){
   box(MAT.glassDark,s*w-.025,s*w+.025,roof-.69,roof-.2,c0+.21,c1-.27);
   box(MAT.whiteMetal,s*w-.035,s*w+.035,roof-.69,roof-.2,c0+(c1-c0)*.54,c0+(c1-c0)*.54+.08);
  }
  box(hullMat,-w-.13,w+.13,roof,roof+.12,c0-.22,c1+.19);
  cyl(MAT.darkMetal,0,roof+.12,c0+.34,.026,.046,.74,8,{M:frame});
  box(MAT.wood,-beam*.27,-beam*.03,.51,.81,-length*.35,-length*.24);
 }else if(type==='sail'){
  box(MAT.whiteMetal,-beam*.3,beam*.3,.5,1.02,-length*.12,length*.19);
  box(MAT.glassDark,-.62,.62,.75,.92,length*.19-.025,length*.19+.018);
  cyl(MAT.metal,0,1.02,.56,.03,.061,6.55,8,{M:frame});
  box(MAT.whiteMetal,-.038,.038,2.11,2.19,-length*.32,.63);
 }else{
  box(MAT.whiteMetal,-beam*.3,beam*.3,.52,.94,length*.05,length*.29);
  box(MAT.glassDark,-beam*.28,beam*.28,.93,1.24,length*.07,length*.13);
  box(MAT.whiteMetal,-beam*.29,beam*.29,.52,.78,-length*.28,-length*.21);
  box(MAT.darkMetal,-.29,.29,-.26,.83,-length*.54,-length*.46);
 }

 for(const end of [-1,1]){
  const ropeStart=new V3(x+end*length*.4,.4,edgeZ-side*.16);
  const ropeEnd=new V3(x+end*length*.32,.54,z-side*beam*.42);
  const sag=ropeStart.clone().lerp(ropeEnd,.5);
  sag.y-=.22;
  const rope=new THREE.QuadraticBezierCurve3(ropeStart,sag,ropeEnd);
  addGeo(MAT.wood,new THREE.TubeGeometry(rope,6,.022,5,false),false);
  cyl(MAT.darkMetal,ropeStart.x,.25,ropeStart.z,.075,.085,.16,6);
 }
}

function drawHarborMap(g,k){
 const mapX=x=>(x+HALF)*k;
 const {basin}=HARBOR;
 g.fillStyle='#1d5866';g.fillRect(mapX(basin.x0),mapX(basin.z0),g.canvas.width-mapX(basin.x0),g.canvas.height-mapX(basin.z0));
 g.fillStyle='#b2a998';g.fillRect(mapX(W+HALF+.5),mapX(basin.z0),(basin.x0-W-HALF-.5)*k,(W+HALF-basin.z0)*k);
 for(const [i,r] of [HARBOR.approach,HARBOR.quay,...HARBOR.docks].entries()){
  g.fillStyle=i===0?'#8a8c82':'#c2a27f';
  g.fillRect(mapX(r.x0),mapX(r.z0),(r.x1-r.x0)*k,(r.z1-r.z0)*k);
 }
 g.save();
 g.lineWidth=2.4;
 g.lineJoin='round';
 g.strokeStyle='#ada89b';
 g.beginPath();
 for(const [i,[x,z]] of HARBOR.breakwater.entries()){
  if(i===0)g.moveTo(mapX(x),mapX(z));
  else g.lineTo(mapX(x),mapX(z));
 }
 g.stroke();
 g.restore();
}
