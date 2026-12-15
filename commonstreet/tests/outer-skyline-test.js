// Rebuild the exterior in isolation. Compare all planted roots and house
// plinths to the actual triangles, including the far bank's long chords.
const THREE=require('../lib/three.min.js');
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..','js',name+'.js'),'utf8');
const world=read('world'),source=read('streets/compact-plan');
const grassMap=new THREE.Texture();
const lin=hex=>new THREE.Color(hex).convertSRGBToLinear();
const ctx=vm.createContext({THREE,lin,URLSearchParams,location:{hostname:'localhost',search:'?city=compact'},
 qp:new URLSearchParams(),HARBOR:{basin:{x0:462}},MAT:{grass:{map:grassMap},curb:{},column:{},stone:{},darkMetal:{},
 fac:{brick_factory:{},concrete:{},stucco:{}}},STATIC:[],climateUniforms:{uWetness:{value:1},uSnowCover:{value:0}}});
const terrain=[],exterior=[],trees=[],tiny=1e-4;
let triangles=0;
ctx.startForestSpecies=(rows,temporary,palm)=>{
 assert(!palm&&!temporary.length);trees.push(...rows);
};
ctx.addGeo=(mat,g)=>{
 assert(mat);
 const p=g.attributes.position;
 for(const a of Object.values(g.attributes)){
  assert.equal(a.count,p.count);assert(a.array.every(Number.isFinite));
 }
 if(g.index)assert(g.index.array.every(i=>i<p.count));
 triangles+=(g.index||p).count/3;
 g.computeBoundingBox();
 if(mat.map===grassMap&&!mat.name)terrain.push(g);
 else if(mat.name||g.attributes.fac)exterior.push({mat,g});
};
vm.runInContext(world.slice(world.indexOf('function setAttrs'),world.indexOf('function cyl(')),ctx);
vm.runInContext(source,ctx);
const city=ctx.CompactCity.district();
city.delimit();
assert.equal(terrain.length,3);
assert.equal(ctx.STATIC.length,3,'same three perimeter walls');
assert(triangles<76000);
const bins=new Map();
const key=(i,j)=>i*1024+j;
for(const g of terrain){
 const ix=g.index.array,p=g.attributes.position;
 for(let j=0;j<ix.length;j+=3){
  const t=[0,1,2].map(n=>new THREE.Vector3().fromBufferAttribute(p,ix[j+n]));
  const {min,max}=new THREE.Box3().setFromPoints(t);
  for(let x=Math.floor(min.x/16);x<=Math.floor(max.x/16);x++)for(let z=Math.floor(min.z/16);z<=Math.floor(max.z/16);z++){
   const id=key(x,z);if(!bins.has(id))bins.set(id,[]);
   bins.get(id).push(t);
  }
 }
}
function height(x,z){
 const bin=bins.get(key(Math.floor(x/16),Math.floor(z/16)))||[];
 for(const [a,b,c] of bin){
  const dx=b.x-a.x,dz=b.z-a.z,ex=c.x-a.x,ez=c.z-a.z;
  const d=dx*ez-dz*ex,u=((x-a.x)*ez-(z-a.z)*ex)/d,v=(dx*(z-a.z)-dz*(x-a.x))/d;
  if(u>=-tiny&&v>=-tiny&&u+v<=1+tiny)return a.y+u*(b.y-a.y)+v*(c.y-a.y);
 }
 throw Error('Terrain edge at '+[x,z]);
}
for(const [x,z,,,y] of trees){
 const gap=height(x,z)-y;assert(gap>0&&gap<.08);
}
const granite=lin(0x8b8273);
let homes=0,shrubs=0,tallFaces=0,piles=0,lowFaces=0,ramps=0,gradeError=0;
const landings=new Set(),palette=new Set();
for(const {mat,g} of exterior){
 const {min,max}=g.boundingBox,p=g.attributes.position,c=g.attributes.color;
 const col=new THREE.Color().fromBufferAttribute(c,0);
 assert(max.x<=city.roadBounds.x0||max.z<=city.roadBounds.z0||min.z>=city.roadBounds.z1,
  'no new art inside the playable region');
 if(mat.name?.startsWith('Leeward')){
  const n=(p.count-1)/2;
  let minGap=Infinity;
  for(let j=0;j<n;j++)minGap=Math.min(minGap,p.getY(j)-height(p.getX(j),p.getZ(j)));
  assert(minGap<0);shrubs++;
 }
 if(g.attributes.fac){
  const step=g.attributes.fac.getZ(0),count=(max.y-min.y)/step;
  assert(Math.abs(count-Math.round(count))<.001);
  assert.equal(g.index.count,24);
  if(Math.round(count)>5)tallFaces+=4;
  else lowFaces+=4;
  palette.add(col.getHex());
 }
 if(Math.abs(col.r-granite.r)<tiny&&Math.abs(max.y-min.y-.71)<tiny){
  homes++;landings.add(max.y.toFixed(2));
  for(const x of [min.x,max.x])for(const z of [min.z,max.z]){
   const grade=height(x,z);
   gradeError=Math.max(gradeError,Math.abs(max.y-.39-grade));
   assert(grade>min.y&&grade<max.y,'plinth intersects grade at every corner '+[x,z,grade,min.y,max.y]);
  }
 }
 if(g.type==='BufferGeometry'&&p.count===4){
  for(let k=0;k<4;k++){
   const gap=p.getY(k)-height(p.getX(k),p.getZ(k));
   assert(Math.abs(gap-.085)<.02,'access route meets both streets');
   assert(g.attributes.normal.getY(k)>.89);
  }
  ramps++;
 }
 if(min.x>462&&min.z>456&&min.y<-1&&max.y>1.3)piles++;
}
console.log({triangles,streetTrees:trees.length,shrubs,homes,ramps,gradeError,tallFaces,lowFaces,piles,terraces:landings.size,palette:palette.size});
assert(gradeError<.01&&homes>=150&&landings.size>=5&&ramps>=30);
assert(tallFaces<=12&&lowFaces>600&&palette.size>=8&&piles===30);
assert(trees.length>=20&&shrubs>200);
