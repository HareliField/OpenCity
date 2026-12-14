/* The stair, wall tapers and headroom use the same metric loops exported by Blender. */
const COVE={x:W+35,z:838.8,layout:null,solids:[],floor:[],display:null,optic:null,lit:[],running:true,phase:0};
// Keep the candidate out of ordinary play pending a walk and camera review.
function coveBeaconReview(){
 return typeof qp!=='undefined'&&qp.get('beacon')==='review'&&
  ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
}
function prepareCove(layout){
 COVE.layout=layout;
 const rows=layout.solids.slice();
 if(coveBeaconReview()){
  // The pedestal and moving frame have separate swept radii. Keep the
  // envelope in the same body, avatar and trace queries as the landing.
  for(const [r,lo,hi] of [[.314,0,.99],[.456,.99,2.045]]){
   const footprint=Array.from({length:20},(_,i)=>[r*Math.cos(i*Math.PI/10),-r*Math.sin(i*Math.PI/10)]);
   rows.push({kind:'wall',footprint,bottom:layout.gallery+lo,top:layout.gallery+hi});
  }
 }
 COVE.solids=rows.map(row=>{
  const lo=row.footprint,hi=row.upper||lo,n=lo.length;
  const verts=[...hi.map(p=>new V3(p[0],row.top,p[1])),...lo.map(p=>new V3(p[0],row.bottom,p[1]))];
  const top=hi.map((_,i)=>i);
  const faces=[top,top.map(i=>i+n).reverse()];
  for(let i=0;i<n;i++){const j=(i+1)%n;faces.push([j,i,i+n,j+n]);}
  const bounds=new THREE.Box3().setFromPoints(verts),center=bounds.getCenter(new V3());
  const planes=faces.map(face=>{
   const plane=new THREE.Plane().setFromCoplanarPoints(verts[face[0]],verts[face[1]],verts[face[2]]);
   if(plane.distanceToPoint(center)>0)plane.negate();
   return plane;
  });
  return {kind:row.kind,lo,hi,n,verts,faces,bounds,planes,center,bottom:row.bottom,top:row.top};
 });
 COVE.floor=COVE.solids.filter(s=>s.kind==='floor');
}
function coveFloorAt(x,z,referenceY,terrain){
 x-=COVE.x;z-=COVE.z;
 if(x< -5.19||x>3.53||Math.abs(z)>3.96)return terrain;
 const limit=(referenceY??terrain)+.38;
 for(const s of COVE.floor){
  if(s.top<=terrain||s.top>limit||x<s.bounds.min.x||x>s.bounds.max.x||z<s.bounds.min.z||z>s.bounds.max.z)continue;
  let inside=true;
  for(let i=0;i<s.n;i++){
   const a=s.hi[i],b=s.hi[(i+1)%s.n];
   if((b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])>.000013){inside=false;break;}
  }
  if(inside)terrain=s.top;
 }
 return terrain;
}
function collideCove(p,r,y){
 let x=p.x-COVE.x,z=p.z-COVE.z,hit=null;
 if(x< -5.3-r||x>3.6+r||Math.abs(z)>4+r)return null;
 for(const s of COVE.solids){
  if((s.kind==='floor'?s.top<=y+.38:s.top<=y+.14)||s.bottom>=y+1.67)continue;
  if(x<s.bounds.min.x-r||x>s.bounds.max.x+r||z<s.bounds.min.z-r||z>s.bounds.max.z+r)continue;
  const t=clamp((y+.71-s.bottom)/(s.top-s.bottom),0,1);
  let closest=Infinity,cx=0,cz=0,edge=-Infinity,nx=0,nz=0;
  for(let i=0;i<s.n;i++){
   const j=(i+1)%s.n,ax=lerp(s.lo[i][0],s.hi[i][0],t),az=lerp(s.lo[i][1],s.hi[i][1],t);
   const ex=lerp(s.lo[j][0],s.hi[j][0],t)-ax,ez=lerp(s.lo[j][1],s.hi[j][1],t)-az;
   const l2=ex*ex+ez*ez,l=Math.sqrt(l2),along=clamp(((x-ax)*ex+(z-az)*ez)/l2,0,1);
   const dx=x-ax-along*ex,dz=z-az-along*ez,d2=dx*dx+dz*dz;
   if(d2<closest){cx=dx;cz=dz;closest=d2;}
   const distance=(-(x-ax)*ez+(z-az)*ex)/l;
   if(distance>edge){edge=distance;nx=-ez/l;nz=ex/l;}
  }
  if(edge>0){
   if(closest>=r*r)continue;
   edge=Math.sqrt(closest);
   if(edge>1e-7){nx=cx/edge;nz=cz/edge;}
  }
  x+=nx*(r-edge);z+=nz*(r-edge);hit=[nx,nz];
 }
 if(hit){p.x=COVE.x+x;p.z=COVE.z+z;}
 return hit;
}
function traceCove(start,delta,padding,glass){
 const x=start.x-COVE.x,z=start.z-COVE.z;
 if(Math.min(x,x+delta.x)>3.53+padding||Math.max(x,x+delta.x)<-5.19-padding||
    Math.min(z,z+delta.z)>3.96+padding||Math.max(z,z+delta.z)<-3.96-padding)return 1;
 const local=new V3(x,start.y,z);
 let best=1;
 for(const s of COVE.solids){
  if(!glass&&s.kind==='glass'||s.kind==='guard'&&!padding)continue;
  if(traceBox(local,delta,s.bounds.min,s.bounds.max,padding)>=best)continue;
  let enter=0,leave=best;
  for(const plane of s.planes){
   const distance=plane.distanceToPoint(local)-padding,speed=plane.normal.dot(delta);
   if(Math.abs(speed)<1e-9){if(distance>0){enter=1;break;}continue;}
   const t=-distance/speed;
   if(speed<0)enter=Math.max(enter,t);else leave=Math.min(leave,t);
   if(enter>leave)break;
  }
  if(enter<=leave)best=Math.min(best,enter);
 }
 return best;
}
function coveBody(){
 const body=new CANNON.Body({mass:0,material:PH.mat.concrete,collisionFilterGroup:PHYS_GROUP.world});
 body.position.set(COVE.x,0,COVE.z);
 for(const s of COVE.solids){
  const c=s.center,vertices=s.verts.map(p=>new CV(p.x-c.x,p.y-c.y,p.z-c.z));
  body.addShape(new CANNON.ConvexPolyhedron({vertices,faces:s.faces}),new CV(c.x,c.y,c.z));
 }
 PH.w.addBody(body);
 return body;
}
function stampCoveRoof(map){
 if(!COVE.solids.length)return;
 const bounds=new THREE.Box3();
 for(const solid of COVE.solids)bounds.union(solid.bounds);
 const top=bounds.max.y+1,down=new V3(0,-top,0),start=new V3();
 map.stamp({x0:COVE.x+bounds.min.x,x1:COVE.x+bounds.max.x,z0:COVE.z+bounds.min.z,z1:COVE.z+bounds.max.z},(x,z)=>{
  return top*(1-traceCove(start.set(x,top,z),down,0,true));
 });
}
async function loadCoveLayout(){
 const response=await fetch('models/scenery/cove-layout.json');
 if(!response.ok)throw Error('Lighthouse surface data '+response.status);
 prepareCove(await response.json());
}
function covePreview(){
 const vertices=[],colors=[],palette={floor:0x77716a,wall:0xad9b83,guard:0x403f38,glass:0x718785};
 for(const s of COVE.solids){
  const c=lin(palette[s.kind]);
  for(const poly of s.faces)for(let i=1;i+1<poly.length;i++)for(const k of [poly[0],poly[i],poly[i+1]]){
   const p=s.verts[k];vertices.push(p.x,p.y,p.z);colors.push(c.r,c.g,c.b);
  }
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86}));
 mesh.position.set(COVE.x,0,COVE.z);mesh.castShadow=mesh.receiveShadow=true;
 scene.add(mesh);return mesh;
}

// Fit the keeper's existing enamel enclosure and reuse the exported spindle
// centre. The static Frame and moving LampOptic share the opal material in
// the GLB. Only the four small fuse blocks use that material in Frame.
function fitCoveBeacon(display,optic){
 const frame=display.getObjectByName('Frame');
 const fuses=frame?.children.find(m=>m.material?.name==='Beacon filament');
 if(!fuses||!optic?.children.length)return null;
 const {batch,cube,grid}=ShopGeometry.create({blank:[0,0,1,1],stone:[0,0,1,1],width:1,height:1});
 const T=THREE,H=Math.PI/2,gold=0xd3a65a,aged=0x946532,iron=0x333438,cream=0xffefd0;
 const make=(name,roughness,metalness,extra={})=>new T.MeshStandardMaterial({name,vertexColors:true,roughness,metalness,...extra});
 const m={
  metal:make('Turned brass and iron',.31,.67),
  enamel:make('Keeper enamel and Bakelite',.27,.11),
  pilot:make('Beacon supply indicator',.16,.16,{emissive:0x62efaa}),
  core:make('Beacon filament',.33,.07),
  glass:make('Pressed lamp prisms',.095,.2,{transparent:true,opacity:.106,depthWrite:false,envMapIntensity:1.4})
 };
 // A thin green tint straight through the prism, stronger reflections
 // on grazing facets. No full-screen transmission pass for one fixture.
 m.glass.onBeforeCompile=sh=>{
  sh.fragmentShader=sh.fragmentShader.replace('#include <tonemapping_fragment>',`
   float edge=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
   gl_FragColor.a+=.48*edge*edge*edge;
   #include <tonemapping_fragment>`);
 };
 const panel=batch(display,m,'Keeper switch plate');
 panel.node.position.set(3.153,1.31,.53);panel.node.rotation.y=-H;
 panel.metal(aged,0,0,.005,.387,.41,.012);
 panel.add(cube,'enamel',0x364b4e,0,0,.013,.376,.399,.007);
 for(const x of [-.166,.166])for(const y of [-.177,.177]){
  panel.line(gold,[x,y,.016],[x,y,.022],.011);
  panel.metal(iron,x,y,.022,.016,.002,.001,[0,0,x*6+y]);
 }
 // Recess with open travel for the paddle and two pivot cheeks.
 panel.metal(iron,-.072,0,.017,.114,.207,.002);
 for(const d of [-1,1]){
  panel.metal(gold,-.072+d*.047,0,.026,.01,.194,.016);
  panel.metal(gold,-.072,d*.091,.026,.084,.012,.016);
  panel.metal(aged,-.072+d*.047,0,.043,.01,.034,.019);
 }
 // Raised I and O marks stay readable when both lamps are dark.
 panel.add(cube,'enamel',cream,-.072,.135,.018,.007,.032,.004);
 panel.turn('enamel',cream,-.072,-.136,.019,[[.012,0],[.016,0],[.016,.003],[.012,.003],[.012,0]],20,[H,0,0]);
 panel.turn('metal',gold,.095,.052,.016,[[.026,0],[.049,0],[.047,.011],[.041,.015],[.032,.015],[.032,0]],24,[H,0,0]);
 panel.turn('pilot',0x448067,.095,.052,.017,[[.032,0],[.032,.018],[.024,.025],[0,.03]],24,[H,0,0]);
 for(let i=0;i<4;i++)panel.metal(iron,.095,-.054-.016*i,.018,.085,.006,.004);
 const rocker=batch(panel.node,m,'Beacon rocker');
 rocker.node.position.set(-.072,0,.053);
 rocker.line(gold,[-.052,0,0],[.052,0,0],.012);
 rocker.add(cube,'enamel',0xa13825,0,0,0,.076,.151,.027);
 for(let i=0;i<4;i++)rocker.add(cube,'enamel',0xdd6947,0,-.059+.009*i,.014,.058,.003,.003);
 rocker.finish();panel.finish();

 // Fixed lantern socket and filament inside a bearing on the old pedestal.
 const bulb=batch(display,m,'Lantern socket');
 bulb.node.position.copy(optic.position);
 bulb.turn('metal',aged,0,0,0,[[0,-.5],[.267,-.5],[.267,-.493],[.09,-.493],[.066,-.199],[.081,-.199],[.081,-.148],[0,-.148]],32);
 bulb.turn('core',cream,0,0,0,[[.056,-.148],[.092,-.119],[.112,-.062],[.112,.078],[.093,.123],[.042,.158],[0,.16]],24);
 bulb.finish();
 // Two opposed stepped bull's-eyes, side condensers and upper/lower
 // crown prisms. Their section returns along a distinct inner surface.
 const cage=batch(optic,m,'Fresnel drum'),tint=0xb3d7cc;
 const lens=[[0,-.009],[.269,-.009],[.269,.002]];
 for(let i=5;i>=1;i--)lens.push([i*.045+.043,.003],[i*.045,.019],[i*.045,.003]);
 lens.push([.044,.003],[.031,.017],[0,.023]);
 for(const sign of [-1,1]){
  const rot=[0,0,-sign*H];
  cage.turn('glass',tint,sign*.299,0,0,lens,36,rot);
  cage.turn('metal',gold,sign*.299,0,0,[[.268,-.012],[.279,-.012],[.28,.007],[.274,.011],[.268,.011],[.268,-.012]],36,rot);
  for(const d of [-1,1]){
   cage.metal(aged,sign*.299,d*.279,0,.031,.028,.603);
   cage.metal(aged,0,d*.279,sign*.299,.57,.028,.031);
   const x=d*.299,z=sign*.299;
   cage.line(gold,[x,-.299,z],[x,.299,z],.019);
   for(const y of [-.296,.296])cage.line(aged,[x,y-.018,z],[x,y+.018,z],.023);
  }
  const ribs=grid(1,24,(u,v,i,j)=>[(u-.5)*.57*sign,(v-.5)*.53,sign*(.286+.019*(j%2))]);
  cage.add(ribs,'glass',tint,0,0,0);
  for(let k=0;k<4;k++){
   const h=sign>0?.045:.04,r=.39-.04*k,level=.31+h*k;
   const section=[[r-.052,0],[r,0],[r-.003,.009],[r-.039,h],[r-.052,h],[r-.052,0]];
   cage.turn('glass',tint,0,sign*level,0,section,28,sign>0?undefined:[Math.PI,0,0]);
  }
  for(const [level,r] of [[.302,.403],[sign>0?.5:.481,.275]]){
   const y=sign*level;
   cage.turn('metal',gold,0,y,0,[[r-.042,-.012],[r,-.012],[r,.012],[r-.042,.012],[r-.042,-.012]],32);
  }
 }
 cage.finish();
 // Keep the original GLB intact outside the local trial.
 frame.remove(fuses);
 for(const old of optic.children.slice())if(old!==cage.node)optic.remove(old);
 return {rocker:rocker.node,pilot:m.pilot};
}
function lighthouse(){
 const {x,z,layout}=COVE;
 const door=layout.door,M=new THREE.Matrix4().makeRotationY(-Math.PI/2);M.setPosition(x+door.x,0,z);
 COVE.door=registerDoor(M,0,0,door.floor,door.width,door.height,'wood');
 const path={x0:W+HALF+7.48,x1:x-5.18,z0:z-1.48,z1:z+1.48,y:.15};
 topQuad(STREET.materials.wornSlab,path.x0,path.x1,path.y,path.z0,path.z1,1.8,null,false);
 STREET.steps.push(path);
 const key=cellKey(x,z);
 if(!STREET_TERRAIN.has(key))STREET_TERRAIN.set(key,[]);
 STREET_TERRAIN.get(key).push({cove:true});
 // The foyer switch is within reach of the photographed vented keeper wall's service shelf.
 worksPanel(x+2.23,door.floor,z+.52,()=>COVE.running?'SWITCH BEACON OFF':'SWITCH BEACON ON',()=>{
  COVE.running=!COVE.running;updateCoveBeacon(0);toast(COVE.running?'Lighthouse beacon enabled':'Lighthouse beacon stopped',1300);
 },1.08);
 const preview=covePreview();
 new THREE.GLTFLoader().load('models/scenery/cove-lighthouse.glb',gltf=>{
  COVE.display=gltf.scene;COVE.display.position.set(x,0,z);
  COVE.optic=COVE.display.getObjectByName('LampOptic');
  COVE.fitting=coveBeaconReview()?fitCoveBeacon(COVE.display,COVE.optic):null;
  COVE.lit.length=0;
  COVE.display.traverse(mesh=>{
   if(!mesh.isMesh)return;
   mesh.castShadow=!mesh.material.transparent;mesh.receiveShadow=true;
   if(mesh.material.name==='Beacon filament'||mesh.material.name==='Pressed lamp prisms')COVE.lit.push(mesh.material);
  });
  scene.add(COVE.display);scene.remove(preview);preview.geometry.dispose();preview.material.dispose();
  updateCoveBeacon(0);
 },undefined,e=>console.warn('Lighthouse detail',e));
}
function updateCoveBeacon(dt){
 if(!COVE.optic)return;
 const on=COVE.running&&cityPowerAt(COVE.x,COVE.z);
 if(COVE.fitting){
  COVE.fitting.rocker.rotation.x=COVE.running?-.26:.26;
  COVE.fitting.pilot.emissiveIntensity=on?1.4:0;
  if(!Number.isFinite(dt)||dt<0)dt=0;
 }
 if(on){COVE.phase=(COVE.phase+dt*.51)%(Math.PI*2);COVE.optic.rotation.y=COVE.phase;}
 for(const m of COVE.lit){
  m.emissive.setHex(0xffdf9a);
  m.emissiveIntensity=on?(m.name==='Beacon filament'?.68+3.42*weather.lamps:.035+.245*weather.lamps):0;
 }
}
