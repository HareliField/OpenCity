// Build street blocks with the shipped openings, levels, doors and appliances.
// GPU, asset downloads, audio and canvas paint are intentionally absent.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js'),noop=()=>{};
const read=f=>fs.readFileSync(path.join(__dirname,'../js',f+'.js'),'utf8');
const ink=new Proxy({},{get:()=>noop}),document={createElement:()=>({getContext:()=>ink})};
const ctx=vm.createContext({THREE,document,noop,assert,console});
const run=s=>vm.runInContext(s,ctx);
function part(f,start,end){
 const s=read(f),a=s.indexOf(start),b=s.indexOf(end,a+1);assert(a>=0&&b>a);run(s.slice(a,b));
}
// Proposed clearances for future household objects, in metres. No models are built.
ctx.planBounds={"alarm-clock":{"w":0.14,"d":0.07},"apple":{"w":0.085,"d":0.08},"backpack":{"w":0.32,"d":0.2},"banana":{"w":0.21,"d":0.04},"basket":{"w":0.45,"d":0.31},"book":{"w":0.16,"d":0.23},"bottle":{"w":0.08,"d":0.08},"bowl":{"w":0.19,"d":0.19},"briefcase":{"w":0.42,"d":0.11},"bucket":{"w":0.26,"d":0.25},"cactus":{"w":0.23,"d":0.2},"camera":{"w":0.14,"d":0.12},"camera-bag":{"w":0.27,"d":0.16},"candle":{"w":0.08,"d":0.08},"coffee":{"w":0.09,"d":0.09},"cooler":{"w":0.54,"d":0.34},"crate":{"w":0.56,"d":0.39},"cup":{"w":0.09,"d":0.09},"donut":{"w":0.11,"d":0.11},"flower-pot":{"w":0.2,"d":0.2},"guitar":{"w":0.39,"d":0.11},"headphones":{"w":0.2,"d":0.09},"juice":{"w":0.08,"d":0.08},"lamp":{"w":0.31,"d":0.31},"laptop":{"w":0.34,"d":0.24},"milk":{"w":0.07,"d":0.07},"mug":{"w":0.12,"d":0.09},"newspaper":{"w":0.29,"d":0.38},"orange":{"w":0.08,"d":0.08},"parcel":{"w":0.36,"d":0.28},"pear":{"w":0.07,"d":0.07},"phone":{"w":0.075,"d":0.15},"picture":{"w":0.22,"d":0.03},"plate":{"w":0.26,"d":0.26},"pot-plant":{"w":0.41,"d":0.41},"radio":{"w":0.46,"d":0.14},"shampoo":{"w":0.08,"d":0.05},"soap":{"w":0.09,"d":0.06},"speaker":{"w":0.19,"d":0.21},"stool":{"w":0.36,"d":0.36},"suitcase":{"w":0.39,"d":0.25},"tablet":{"w":0.18,"d":0.25},"teapot":{"w":0.27,"d":0.18},"teddy":{"w":0.32,"d":0.21},"tissue-box":{"w":0.23,"d":0.12},"toolbox":{"w":0.48,"d":0.24},"towel":{"w":0.36,"d":0.28},"vase":{"w":0.18,"d":0.18},"watering-can":{"w":0.49,"d":0.22}};
part('core','const rnd=','const isMobile=');
for(const f of ['lin','cvs','ctex'])run(read('core').match(new RegExp('^function '+f+'\\(.*$','m'))[0]);
part('world','function setAttrs(','function cyl(');
part('world','const SIDEANG=','function streetSides(');
part('world','const HOUSE_WALLS=','function warehouses(');
part('world','function perimeterBand(','function building(');
part('city-works','const worksRect=','function worksGroundMesh(');
part('buildings/interiors','function addRoomCollider(','function makeFixture(');
for(const name of ['access','building-construction','suite-interiors','domestic-fittings','residential'])run(read('buildings/'+name));
run(`
 const mat=new THREE.MeshStandardMaterial(),grass=mat.clone(),props=[],greens=[],counts={};
 const MAT={grass,fac:{plaster:mat},roof:mat,roofClay:mat,stone:mat,metal:mat,darkMetal:mat,
  whiteMetal:mat,planks:mat,trim:mat,sidewalk:mat};
 const m=new Proxy({book:[mat,mat,mat,mat]},{get:(o,k)=>o[k]||mat}),INTERIORS={materials:m},
  STREET={steps:[],materials:m},weatherCeilings=[],STATIC=[],PROPSPOTS=[],TREES=[];
 globalThis.CityObjects={place:p=>props.push(p)};const StreetFurniture={furnish:()=>({})},RetailFixtures={},
  RoomFurniture={items:{sofa:true,'coffee-table':true}},pbr=()=>mat,dressReferenceHouse=noop,
  groundLightMaterial=m=>m,markGroundLight=g=>g;
 function addGeo(material,g){
  assert(material);g.computeBoundingBox();
  const {min,max}=g.boundingBox;assert(Number.isFinite(min.x+min.y+min.z+max.x+max.y+max.z));
  if(material===grass)greens.push({x0:min.x,x1:max.x,z0:min.z,z1:max.z});
  counts.vertices=(counts.vertices||0)+g.attributes.position.count;
 }
 const intersects=(a,b,gap=0)=>a.x0<b.x1-gap&&a.x1>b.x0+gap&&a.z0<b.z1-gap&&a.z1>b.z0+gap;
 // Include both partial parcels left over at infrastructure boundaries and
 // the full 40 m buildable area. Opposite yards must never meet indoors.
 for(const width of [21,26,32,39,40])for(const depth of [29,35,40]){
  const R=worksRect(0,width,0,depth),lots=Residential.parcels({i:3,j:5},R);
  for(const [i,h] of lots.entries()){
   assert(h.x0>.55&&h.x1<width-.55&&h.z0>3&&h.z1<depth-3);
   assert(h.x1-h.x0>h.z1-h.z0);
   assert(!lots.slice(i+1).some(r=>intersects(h,r)));
  }
 }
 function block(i,j){
  const B={i,j,bld:[],dist:'suburb'},R=worksRect(i*64+12,i*64+52,j*64+12,j*64+52);
  greens.length=0;props.length=0;ACCESS.doors.length=0;SEED=4242+i*7381+j*7793+i*j*127;
  houses(B,R);assert.equal(B.structures.length,6);assert.equal(ACCESS.doors.length,18);
  assert.equal(B.lightsGlazing.length,48);
  for(const [n,h] of B.structures.entries()){
   const bay=Residential.bays(h),w=(h.x1-h.x0)/2;
   const {from,to}=bay(h.side,-w,-.615,h.levels[0].h);
   const index=n*8+(h.side==='N'?2:0),opening=B.lightsGlazing[index];
   assert(Math.abs((opening.x1-opening.x0)-(to-from+.058))<1e-5,'front bay mismatch');
   assert(opening.sashes.length&&opening.sashes[0].travel>.9);
  }
  planUpperRooms(B);
  for(const h of B.structures){
   counts.homes=(counts.homes||0)+1;
   const l=h.levels[0],f=l.fittings,parts=storeyParts(l);
   assert(parts.some(p=>p.role==='furniture'));
   assert(!greens.some(g=>intersects(g,h,.0001)));
   assert.equal(f.filter(x=>x.tap).length,3);assert(f.some(x=>x.cistern));assert(f.some(x=>x.leaf));
   if(h.core){assert.equal(h.levels[1].rooms.length,2);assert.equal(h.levels[1].fittings.filter(f=>f.id==='seat').length,2);counts.upper=(counts.upper||0)+2;}
   const stock=f.filter(x=>x.solidHeight>0);
   for(const [k,a] of stock.entries()){
    assert(a.x0>=h.x0+.15&&a.x1<=h.x1-.15&&a.z0>=h.z0+.15&&a.z1<=h.z1-.15,a.id);
    if(h.core)assert(!intersects(h.core.approach,a),a.id+' stair');
    for(const b of stock.slice(k+1))assert(!intersects(a,b),a.id+' overlaps '+b.id);
    for(const door of ACCESS.doors)if(door.base<1)for(let n=0;n<=8;n++){
     const p=doorwayPose(door,n/8);
     for(let step=-5;step<=5;step++){
      const x=p.x+Math.cos(p.yaw)*door.w*step/10,z=p.z-Math.sin(p.yaw)*door.w*step/10;
      assert(!withinRect(a,x,z),a.id+' swing');
     }
    }
   }
   // Sample a 72 cm body from the threshold through each open door.
   const {matrix:M,depth}=lotFace(h,h.side);
   const barriers=[...stock,...l.fittedSolids.filter(b=>b.y0<1.96)];
   if(h.core)barriers.push(h.core.opening);
   for(const door of ACCESS.doors)if(door.base<1){
    const p=doorwayPose(door,1),w=Math.abs(Math.cos(p.yaw))*door.w/2+.029,t=Math.abs(Math.sin(p.yaw))*door.w/2+.029;
    barriers.push({x0:p.x-w,x1:p.x+w,z0:p.z-t,z1:p.z+t});
   }
   for(const sign of [-1,1]){
    const path=[[0,-.48],[0,3.51],[3.67*sign,3.51],[3.67*sign,depth-1.43],[3.19*sign,depth-1.43]];
    for(let j=1;j<path.length;j++){
     const [u,v]=path[j-1],[a,b]=path[j];
     for(let step=0;step<=34;step++){
      const p=lpt(M,lerp(u,a,step/34),lerp(v,b,step/34));
      const hit=barriers.find(r=>rectDistance(r,p.x,p.z)<.36);
      if(hit)assert.fail('route '+[h.side,h.address,p.x,p.z,hit.id,hit.x0,hit.z0]);
     }
    }
   }
   const stuff=props.filter(p=>p.y<l.h&&withinRect(h,p.x,p.z));assert(stuff.length>=15);
   const bounds=[];
   for(const p of stuff){
    assert(Number.isFinite(p.x+p.y+p.z+p.yaw));
    const item=planBounds[p.kind];assert(item,p.kind);
    const c=Math.abs(Math.cos(p.yaw)),s=Math.abs(Math.sin(p.yaw));
    const w=(item.w*c+item.d*s)/2,d=(item.d*c+item.w*s)/2;
    const area={x0:p.x-w,x1:p.x+w,z0:p.z-d,z1:p.z+d};
    for(const r of bounds)assert(!intersects(area,r),p.kind+' overlaps '+r.kind);
    bounds.push({...area,kind:p.kind});
    if(p.y>.161)assert(l.fittedSolids.some(r=>r.role==='furniture'&&Math.abs(r.h-p.y)<.001&&
     r.x0<=area.x0&&r.x1>=area.x1&&r.z0<=area.z0&&r.z1>=area.z1),'support '+p.kind);
   }
  }
  counts.props=(counts.props||0)+props.length;
  CONSTRUCTION.proxyQueue.clear();
 }
 for(const [i,j] of [[1,3],[1,4],[2,4],[4,11],[13,2],[0,5]])block(i,j);
 assert(counts.upper>0);assert(counts.vertices<240000);
 console.log('Residential construction',counts);
`);
